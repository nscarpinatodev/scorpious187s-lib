/**
 * Semver-aware version comparison.
 *
 * `foundry.utils.isNewerVersion` splits on "." and compares part by part, so
 * the patch part of a prerelease ("0-rc" in "0.1.0-rc.2") is compared as text
 * against "0". That ranks a release candidate above its own final release.
 * These helpers order versions by semver precedence instead, and leave
 * anything that is not semver to Foundry.
 *
 * No Foundry globals are touched unless the fallback is actually needed, so
 * this file can be imported and exercised from plain node.
 */

// major.minor.patch[-prerelease][+build]
const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const NUMERIC = /^\d+$/;

/**
 * @param {string} version
 * @returns {{core: number[], pre: string[]}|null} Parsed parts, or null when
 *   the string is not semver. `pre` is empty for a final release.
 */
export function parseSemver(version) {
  const m = SEMVER.exec(String(version ?? '').trim());
  if (!m) return null;
  return {
    core: [Number(m[1]), Number(m[2]), Number(m[3])],
    pre: m[4] ? m[4].split('.') : [],
  };
}

/** Compare two prerelease identifiers by semver rules. */
function compareIdentifiers(a, b) {
  const aNum = NUMERIC.test(a);
  const bNum = NUMERIC.test(b);
  if (aNum && bNum) return Math.sign(Number(a) - Number(b));
  if (aNum !== bNum) return aNum ? -1 : 1; // numeric sorts before alphanumeric
  return a === b ? 0 : (a < b ? -1 : 1);
}

/**
 * Semver precedence of two parsed versions; build metadata is ignored.
 * @returns {-1|0|1}
 */
function compareParsed(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a.core[i] !== b.core[i]) return a.core[i] > b.core[i] ? 1 : -1;
  }
  // Same major.minor.patch: a prerelease sorts before the final release.
  if (!a.pre.length || !b.pre.length) return Math.sign(b.pre.length - a.pre.length);
  const shared = Math.min(a.pre.length, b.pre.length);
  for (let i = 0; i < shared; i++) {
    const order = compareIdentifiers(a.pre[i], b.pre[i]);
    if (order) return order;
  }
  // All shared identifiers equal: the longer prerelease is the later one.
  return Math.sign(a.pre.length - b.pre.length);
}

/**
 * Whether `candidate` is a newer version than `reference`.
 *
 * Semver strings are ordered by semver precedence. If either string is not
 * semver, the decision is handed to `fallback` unchanged.
 *
 * @param {string} candidate
 * @param {string} reference
 * @param {(candidate: string, reference: string) => boolean} [fallback]
 *   Defaults to `foundry.utils.isNewerVersion`.
 * @returns {boolean}
 */
export function isNewerVersion(candidate, reference,
  fallback = (a, b) => foundry.utils.isNewerVersion(a, b)) {
  const a = parseSemver(candidate);
  const b = parseSemver(reference);
  if (!a || !b) return fallback(candidate, reference);
  return compareParsed(a, b) > 0;
}

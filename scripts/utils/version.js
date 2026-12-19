/**
 * Version comparison that understands semver prereleases.
 *
 * foundry.utils.isNewerVersion compares period-separated parts, numerically or
 * as strings, and has no notion of a prerelease: in "1.0.0-rc.2" the third part
 * is the string "0-rc". That misorders a release candidate against its final
 * release in both directions, so anything that can see an "-rc" version must
 * compare through here instead.
 */

const SEMVER = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/i;

function parse(version) {
  const m = SEMVER.exec(String(version ?? '').trim());
  if (!m) return null;
  return {
    core: [Number(m[1]), Number(m[2]), Number(m[3])],
    pre: m[4] ? m[4].split('.') : [],
  };
}

/** Semver §11: numeric identifiers sort numerically and before alphanumeric ones. */
function compareIdentifiers(a, b) {
  const aNum = /^\d+$/.test(a);
  const bNum = /^\d+$/.test(b);
  if (aNum && bNum) return Math.sign(Number(a) - Number(b));
  if (aNum !== bNum) return aNum ? -1 : 1;
  return a === b ? 0 : (a < b ? -1 : 1);
}

/**
 * @param {string} a
 * @param {string} b
 * @returns {-1|0|1|null} Order of a relative to b, or null when either is not
 *   semver. Build metadata is ignored.
 */
export function compareSemver(a, b) {
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) return null;

  for (let i = 0; i < 3; i++) {
    if (pa.core[i] !== pb.core[i]) return pa.core[i] > pb.core[i] ? 1 : -1;
  }

  // Same X.Y.Z: a version with a prerelease tag precedes the one without.
  if (!pa.pre.length || !pb.pre.length) return Math.sign(pb.pre.length - pa.pre.length);

  for (let i = 0; i < Math.min(pa.pre.length, pb.pre.length); i++) {
    const order = compareIdentifiers(pa.pre[i], pb.pre[i]);
    if (order !== 0) return order;
  }
  return Math.sign(pa.pre.length - pb.pre.length);
}

/**
 * Drop-in for foundry.utils.isNewerVersion. Versions that are not semver keep
 * Foundry's behaviour.
 *
 * @param {string} v1 The target version
 * @param {string} v0 The reference version
 * @returns {boolean} Whether v1 is newer than v0.
 */
export function isNewerVersion(v1, v0) {
  const order = compareSemver(v1, v0);
  return order === null ? foundry.utils.isNewerVersion(v1, v0) : order > 0;
}

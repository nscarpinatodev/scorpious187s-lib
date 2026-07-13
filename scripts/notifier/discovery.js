import { AUTHOR_PATTERN, EXPLICIT_MODULE_IDS } from '../constants.js';

/**
 * Auto-discovery: any ACTIVE module authored by Scorpious187 is a notifier
 * target — no per-module registration needed. Publishing a module with the
 * usual author metadata is enough; outliers are listed in EXPLICIT_MODULE_IDS.
 */

function isFamilyModule(mod) {
  if (EXPLICIT_MODULE_IDS.has(mod.id)) return true;
  for (const author of mod.authors ?? []) {
    const fields = [author.name, author.url, author.discord, author.email];
    if (fields.some(f => typeof f === 'string' && AUTHOR_PATTERN.test(f))) return true;
  }
  return false;
}

/** @returns {Module[]} Active family modules, the lib itself included. */
export function enumerateNotifierTargets() {
  return [...game.modules.values()].filter(mod => mod.active && isFamilyModule(mod));
}

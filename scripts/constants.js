/**
 * Dependency-free leaf module: constants only, so any file can import it
 * without creating circular-import temporal-dead-zone issues.
 */

export const MODULE_ID = 'scorpious187s-lib';
export const MODULE_TITLE = "Scorpious187's Module Library";

export const SETTINGS = Object.freeze({
  THEME:        'theme',
  CUSTOM_THEME: 'customTheme',
  MATCH_HUD:    'matchHud',
  DEBUG:        'debug',
});

/**
 * Hook fired (via Hooks.callAll) whenever the colors this user sees change: the
 * family theme, or their HUD device while matching it. Its argument is always
 * the family theme id, which is safe to save.
 */
export const HOOK_THEME_CHANGED = 's187lib.themeChanged';

// ── Update notifier ──────────────────────────────────────────────────────────

/** Raw-content base of the shared updates repo. One {moduleId}-update.json per module. */
export const UPDATES_BASE_URL =
  'https://raw.githubusercontent.com/nscarpinatodev/scorpious187-updates/main';

export const FETCH_TIMEOUT_MS = 10_000;

/**
 * A module belongs to the family when any author field matches this pattern.
 * Matches "Scorpious187" author names and nscarpinatodev GitHub URLs.
 */
export const AUTHOR_PATTERN = /scorpious187|nscarpinatodev/i;

/** Family modules whose author metadata doesn't match AUTHOR_PATTERN. */
export const EXPLICIT_MODULE_IDS = new Set([
  'mass-effect-sf2e-conversion',
  'mass-effect-actor-and-ancestry-compendium',
  // Shipped through 14.7.0 with an author of just "Nick" and no URL, so those
  // installs never match by author.
  'scorpious187s-parchment-map',
]);

/** Client settings the notifier registers on each target module's namespace. */
export const NOTIFIER_SETTING_KEYS = Object.freeze({
  DISABLE:       'disableUpdateNotification',
  SKIPPED:       'skippedUpdateVersion',
  LAST_NOTICE:   'lastSeenNoticeId',
  FORCE_RESET:   'forceResetId',
});

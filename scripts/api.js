/**
 * Scorpious187's Module Library — public import surface.
 *
 * Family modules import the library from HERE, by relative path:
 *
 *   import { makeLogger, isPrimaryGM, SYSTEM_PRESETS } from '../../scorpious187s-lib/scripts/api.js';
 *
 * Why a static import rather than `game.modules.get('scorpious187s-lib').api`:
 * that object is only published during the library's init hook, so it cannot
 * be used at module-evaluation time (a logger, a constant, a base class).
 * Importing works from the first line of a consumer's entry file.
 *
 * Why a relative path: an absolute '/modules/...' specifier ignores Foundry's
 * route prefix and 404s on servers that set one.
 *
 * Contract:
 *   - This file is the only supported entry point. Everything under scripts/
 *     may move between releases; the names exported here will not.
 *   - Nothing in this file's static import graph touches a Foundry global at
 *     import time, so it also loads in a plain browser page or under Node for
 *     tooling and tests. Anything that needs the application framework is
 *     reached through a function that imports it on first use.
 *   - It never imports lib.js (the manifest entry point), so there is exactly
 *     one copy of every piece of library state however a consumer loads it.
 *
 * The runtime object on `game.modules.get('scorpious187s-lib').api` exposes
 * the same things, for macros and for code that only runs after init.
 */

// ── Identity ─────────────────────────────────────────────────────────────────
export { MODULE_ID as LIB_ID, HOOK_THEME_CHANGED } from './constants.js';

// ── Bootstrap ────────────────────────────────────────────────────────────────
export { registerModule } from './bootstrap.js';

// ── Theming ──────────────────────────────────────────────────────────────────
export { ThemeManager } from './theming/theme-manager.js';
export { registerTheming, unregisterTheming } from './theming/theme-registry.js';
export {
  THEME_CATEGORIES, THEME_VARS, getAllThemes, getTheme, getThemeChoices,
} from './theming/theme-presets.js';

/** Open the family-wide custom theme editor. */
export async function openThemeEditor() {
  const { ThemeEditorApp } = await import('./theming/theme-editor.js');
  return new ThemeEditorApp().render({ force: true });
}

/** Open the visual theme picker. */
export async function openThemePicker() {
  const { ThemePickerApp } = await import('./theming/theme-picker.js');
  return new ThemePickerApp().render({ force: true });
}

// ── Update notifier ──────────────────────────────────────────────────────────

/** Open the update/announcement board, even when there is nothing new. */
export async function openUpdateBoard() {
  const { openBoard } = await import('./notifier/board.js');
  return openBoard();
}

// ── Game systems ─────────────────────────────────────────────────────────────
export {
  SYSTEM_PRESETS, getSystemPreset, getSystemPresetList, registerSystemPreset,
  detectSystemId, isStarfinder2e, applyCoins, applyXP, resolveHP, resolveCreatureType,
} from './systems/presets.js';
export * as currency from './systems/currency.js';
export {
  titleCase, itemTypeLabel, rawItemDescription, enrichItemDescription, itemRarity, extractItemStats,
} from './systems/item-detail.js';

// ── Utilities ────────────────────────────────────────────────────────────────
export { makeLogger } from './utils/logger.js';
export { primaryGM, isPrimaryGM, runAsPrimaryGM } from './utils/gm.js';
export { makeSocketRouter } from './utils/socket-router.js';
export * as dialogs from './utils/dialogs.js';
export { registerHelpers, preloadTemplates } from './utils/handlebars.js';
export { addTokenHudButton } from './utils/token-hud.js';
export { tokenDistance } from './utils/tokens.js';
export { runMigrations } from './utils/migrations.js';
export { compareSemver, isNewerVersion } from './utils/version.js';

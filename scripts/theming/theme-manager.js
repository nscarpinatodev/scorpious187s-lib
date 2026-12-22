import { MODULE_ID, SETTINGS, HOOK_THEME_CHANGED } from '../constants.js';
import { S187_VARS, getTheme } from './theme-presets.js';
import { allRegistrations, getRegistration } from './theme-registry.js';
import { hudOverrides, wornHudThemeId } from './hud-follow.js';

/**
 * Family-wide theme manager.
 *
 * One world-scoped theme setting (on this lib) drives every registered module.
 * Canonical --s187-* variables are set on :root; for each registration with a
 * legacy prefix the same values are mirrored under that prefix, so stylesheets
 * written against --scs-* / --sqt-* keep working unchanged.
 *
 * Foundry's stylesheet overrides window chrome with high-specificity rules;
 * we punch through with inline !important using var() refs so values track
 * :root changes live without re-application.
 *
 * Two ids are involved while a player matches the HUD (hud-follow.js). The
 * family theme id is the world's choice and is what activeThemeId() returns, so
 * a consumer can show it in a form and save it back. The theme on screen may be
 * the player's HUD device instead. Asking for the family theme, by its id or by
 * giving none, gets the one on screen; any other id is taken as asked, so a
 * shop's own theme still wins.
 */

const INLINE_INPUT_TARGETS =
  'input[type="text"], input[type="number"], input[type="search"], textarea, select';

/** Re-key a canonical var map onto a legacy prefix (--s187-bg → --scs-bg). */
function translatePrefix(vars, toPrefix) {
  const out = {};
  for (const [k, v] of Object.entries(vars ?? {})) {
    out[k.startsWith('--s187-') ? toPrefix + k.slice('--s187-'.length) : k] = v;
  }
  return out;
}

export class ThemeManager {

  /** The family theme id: the world's choice, whatever this user has on screen. */
  static activeThemeId() {
    try {
      return game.settings.get(MODULE_ID, SETTINGS.THEME) || 'fantasy-parchment';
    } catch {
      return 'fantasy-parchment';
    }
  }

  /** The id of the theme on this user's screen: their HUD's if they match it. */
  static displayedThemeId() {
    return wornHudThemeId() ?? ThemeManager.activeThemeId();
  }

  /** The theme on this user's screen (id, label, icon, noteStyle, vars). */
  static getActiveTheme() {
    return getTheme(ThemeManager.displayedThemeId());
  }

  /** The id to draw for the id a caller asked for (see the header). */
  static _resolve(themeId, exact) {
    if (exact && themeId) return themeId;
    return !themeId || themeId === ThemeManager.activeThemeId() ? ThemeManager.displayedThemeId() : themeId;
  }

  /**
   * Compose the final canonical var map for a theme id: preset vars, plus the
   * saved custom overrides when the id is 'custom', plus the player's own HUD
   * heading color and fonts when it is the HUD device they wear, plus caller
   * overrides.
   */
  static composeVars(themeId, overrides = {}) {
    const theme = getTheme(themeId);
    let custom = {};
    if (themeId === 'custom') {
      try { custom = game.settings.get(MODULE_ID, SETTINGS.CUSTOM_THEME) ?? {}; } catch {}
    }
    const hud = themeId === wornHudThemeId() ? hudOverrides(theme.vars) : {};
    return { ...theme.vars, ...custom, ...hud, ...overrides };
  }

  /**
   * Apply a theme globally: canonical vars on :root, mirrored legacy prefixes,
   * and a restyle of every open registered window.
   * @param {string} [themeId]        Defaults to the theme on this user's screen.
   * @param {object} [options]
   * @param {boolean} [options.exact] Draw this very theme, for a preview, even if it
   *                                  is the family theme and the user matches the HUD.
   * @returns The applied theme object.
   */
  static apply(themeId, { exact = false } = {}) {
    const resolved = ThemeManager._resolve(themeId, exact);
    ThemeManager._setRootVars(ThemeManager.composeVars(resolved));
    ThemeManager._restyleOpenWindows(resolved);
    return getTheme(resolved);
  }

  /**
   * Apply the active (or given) theme to a single application element.
   * @param {HTMLElement} el       The application's root element.
   * @param {string} moduleId      The registered consumer module.
   * @param {string} [themeId]     Defaults to the theme on this user's screen.
   * @param {object} [options]     As for apply().
   */
  static applyToElement(el, moduleId, themeId, { exact = false } = {}) {
    if (!el) return;
    const reg = getRegistration(moduleId);
    const resolved = ThemeManager._resolve(themeId, exact);
    ThemeManager._setRootVars(ThemeManager.composeVars(resolved));
    el.dataset.s187Theme = resolved;
    if (reg?.datasetKey) {
      el.dataset[reg.datasetKey] = resolved;
      ThemeManager._restampDataset(reg.datasetKey, resolved);
    }
    ThemeManager._styleWindow(el, reg);
  }

  /** Live-preview an arbitrary canonical var map (used by the theme editor). */
  static previewVars(vars) {
    ThemeManager._setRootVars({ ...getTheme('fantasy-parchment').vars, ...vars });
    ThemeManager._restyleOpenWindows(ThemeManager.displayedThemeId());
  }

  /** Persist a new family theme (GM only) and broadcast the change. */
  static async setTheme(themeId) {
    await game.settings.set(MODULE_ID, SETTINGS.THEME, themeId);
    // The setting's onChange fires HOOK_THEME_CHANGED on every client.
  }

  // ── Internals ──────────────────────────────────────────────────────────────

  /**
   * Set canonical vars on :root, then mirror them under every registered
   * legacy prefix. Vars a theme doesn't define are removed so they fall back
   * to the :root {} defaults in lib.css.
   */
  static _setRootVars(vars) {
    const root = document.documentElement;
    const varMaps = [{ prefix: null, vars }];
    for (const reg of allRegistrations()) {
      if (!reg.prefix) continue;
      varMaps.push({ prefix: reg.prefix, vars: translatePrefix({ ...vars, ...(reg.extraVars ?? {}) }, reg.prefix) });
    }
    for (const canonical of S187_VARS) {
      for (const { prefix, vars: map } of varMaps) {
        const key = prefix ? prefix + canonical.slice('--s187-'.length) : canonical;
        const value = prefix ? map[key] : map[canonical];
        if (value !== undefined) root.style.setProperty(key, value);
        else root.style.removeProperty(key);
      }
    }
  }

  static _restyleOpenWindows(themeId) {
    for (const reg of allRegistrations()) {
      if (reg.datasetKey) ThemeManager._restampDataset(reg.datasetKey, themeId);
      if (!reg.windowClass) continue;
      document.querySelectorAll(`.application.${reg.windowClass}`).forEach(el => {
        el.dataset.s187Theme = themeId;
        if (reg.datasetKey) el.dataset[reg.datasetKey] = themeId;
        ThemeManager._styleWindow(el, reg);
      });
    }
  }

  /** Re-stamp every element carrying a legacy theme dataset attribute. */
  static _restampDataset(datasetKey, themeId) {
    const attr = 'data-' + datasetKey.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
    document.querySelectorAll(`[${attr}]`).forEach(el => {
      el.dataset[datasetKey] = themeId;
    });
  }

  /** Inline chrome/backgrounds for one window, using the module's own prefix. */
  static _styleWindow(el, reg) {
    const p = reg?.prefix ?? '--s187-';
    const header = el.querySelector(':scope > .window-header');
    if (header) {
      header.style.setProperty('background', `var(${p}bg-header)`, 'important');
      header.style.setProperty('border-bottom', `2px solid var(${p}accent)`, 'important');
    }
    const title = el.querySelector(':scope > .window-header .window-title');
    if (title) title.style.setProperty('color', `var(${p}text-header)`, 'important');

    const targets = reg?.inlineTargets ?? [
      [`.${reg?.windowClass ?? 's187-window'}`, `var(${p}bg-primary)`, `var(${p}text-primary)`],
    ];
    for (const [selector, bg, color] of targets) {
      // querySelectorAll can't match the root element itself.
      const els = [...el.querySelectorAll(selector)];
      if (el.matches?.(selector)) els.push(el);
      for (const target of els) {
        target.style.setProperty('background', bg, 'important');
        if (color) target.style.setProperty('color', color, 'important');
      }
    }
    el.querySelectorAll(INLINE_INPUT_TARGETS).forEach(input => {
      input.style.setProperty('background', `var(${p}input-bg, var(${p}bg-item, var(${p}bg-primary)))`, 'important');
      input.style.setProperty('color', `var(${p}input-text, var(${p}text-primary))`, 'important');
      input.style.setProperty('border-color', `var(${p}input-border, var(${p}border))`, 'important');
    });
  }
}

/**
 * One-time migration: seed the family theme from Quest Tracker (else Shop)
 * the first time the lib runs in a world that already used those modules.
 * Runs on the ready hook, GM only (world settings need GM permission).
 */
export async function seedThemeFromLegacyModules() {
  if (!game.user.isGM) return;
  const current = game.settings.get(MODULE_ID, SETTINGS.THEME);
  if (current) return; // already seeded or user-chosen

  const sources = [
    { id: 'scorpious187s-quest-tracker' },
    { id: 'scorpious187s-customizable-shop' },
  ];
  let seeded = 'fantasy-parchment';
  for (const { id } of sources) {
    if (!game.modules.get(id)?.active) continue;
    try {
      const theme = game.settings.get(id, 'theme');
      if (theme) { seeded = theme; break; }
    } catch { /* setting not registered — skip */ }
  }
  await game.settings.set(MODULE_ID, SETTINGS.THEME, seeded);
  console.log(`${MODULE_ID} | Seeded family theme: ${seeded}`);
}

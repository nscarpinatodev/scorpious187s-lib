/**
 * Scorpious187's Module Library — entry point.
 * Foundry VTT v13/v14.
 */

import { MODULE_ID, SETTINGS, HOOK_THEME_CHANGED } from './constants.js';
import { THEME_CATEGORIES, THEME_VARS, getAllThemes, getTheme, getThemeChoices } from './theming/theme-presets.js';
import { ThemeManager, seedThemeFromLegacyModules } from './theming/theme-manager.js';
import { registerTheming, unregisterTheming } from './theming/theme-registry.js';
import { isHudActive, watchHud } from './theming/hud-follow.js';
import { ThemeEditorApp } from './theming/theme-editor.js';
import { ThemePickerApp } from './theming/theme-picker.js';
import { enumerateNotifierTargets } from './notifier/discovery.js';
import { registerNotifierSettings } from './notifier/settings.js';
import { NotifierBoard, openBoard, runAutoDiscovery } from './notifier/board.js';
import * as systems from './systems/presets.js';
import * as currency from './systems/currency.js';
import * as itemDetail from './systems/item-detail.js';
import { makeLogger } from './utils/logger.js';
import { primaryGM, isPrimaryGM, runAsPrimaryGM } from './utils/gm.js';
import { makeSocketRouter } from './utils/socket-router.js';
import * as dialogs from './utils/dialogs.js';
import { registerHelpers, preloadTemplates } from './utils/handlebars.js';
import { addTokenHudButton } from './utils/token-hud.js';
import { tokenDistance } from './utils/tokens.js';
import { runMigrations } from './utils/migrations.js';
import { compareSemver, isNewerVersion } from './utils/version.js';
import { registerModule } from './bootstrap.js';

const log = makeLogger(MODULE_ID);

/** Redraw in the theme this user should see, and tell the consumers. */
function refreshTheme() {
  ThemeManager.apply();
  Hooks.callAll(HOOK_THEME_CHANGED, ThemeManager.activeThemeId());
}

Hooks.once('init', () => {
  // Setting and menu names/hints are passed as i18n KEYS: translations are not
  // loaded until after the init hook, and the settings UI localizes them itself.

  // ── Family theme (world) — GM-controlled, drives every registered module ──
  game.settings.register(MODULE_ID, SETTINGS.THEME, {
    name: 'S187LIB.Settings.Theme',
    hint: 'S187LIB.Settings.ThemeHint',
    scope: 'world',
    config: true,
    type: String,
    choices: getThemeChoices(),
    default: '', // empty = not yet seeded; resolved on ready
    onChange: (value) => {
      ThemeManager.apply(value);
      Hooks.callAll(HOOK_THEME_CHANGED, value);
    },
  });

  // ── Match the HUD (user) — each player wears their own HUD device ──────────
  game.settings.register(MODULE_ID, SETTINGS.MATCH_HUD, {
    name: 'S187LIB.Settings.MatchHud',
    hint: 'S187LIB.Settings.MatchHudHint',
    scope: 'user',
    config: isHudActive(),
    type: Boolean,
    default: true,
    // Foundry runs this on every client for any user's change; refreshTheme()
    // reads this client's own value, so another player's choice changes nothing.
    onChange: () => refreshTheme(),
  });

  game.settings.register(MODULE_ID, SETTINGS.CUSTOM_THEME, {
    name: 'Custom Theme Variables',
    scope: 'world',
    config: false,
    type: Object,
    default: {},
  });

  game.settings.register(MODULE_ID, SETTINGS.DEBUG, {
    name: 'S187LIB.Settings.Debug',
    scope: 'client',
    config: true,
    type: Boolean,
    default: false,
  });

  game.settings.registerMenu(MODULE_ID, 'themePicker', {
    name: 'S187LIB.ThemePicker.Title',
    label: 'S187LIB.ThemePicker.Open',
    hint: 'S187LIB.ThemePicker.MenuHint',
    icon: 'fas fa-swatchbook',
    type: ThemePickerApp,
    restricted: true,
  });

  game.settings.registerMenu(MODULE_ID, 'themeEditor', {
    name: 'S187LIB.ThemeEditor.Title',
    label: 'S187LIB.ThemeEditor.Open',
    hint: 'S187LIB.ThemeEditor.MenuHint',
    icon: 'fas fa-palette',
    type: ThemeEditorApp,
    restricted: true,
  });

  game.settings.registerMenu(MODULE_ID, 'updateBoard', {
    name: 'S187LIB.Notifier.BoardTitle',
    label: 'S187LIB.Notifier.OpenBoard',
    hint: 'S187LIB.Notifier.MenuHint',
    icon: 'fas fa-bullhorn',
    type: NotifierBoardLauncher,
    restricted: false,
  });

  registerHelpers('s187');
  log.log('Initialized');
});

Hooks.once('ready', async () => {
  await preloadTemplates(MODULE_ID, ['notifier-board.hbs', 'theme-editor.hbs', 'theme-picker.hbs']);

  // Notifier settings live on each target module's namespace.
  for (const mod of enumerateNotifierTargets()) registerNotifierSettings(mod.id);

  await seedThemeFromLegacyModules();
  ThemeManager.apply();
  watchHud(refreshTheme);

  // Silent GM-only update check; never blocks or breaks world load.
  runAutoDiscovery().catch(err => log.warn('update check failed:', err));

  log.log('Ready');
});

// ── Settings-menu launcher for the notifier board ────────────────────────────
// registerMenu requires an Application subclass; this headless one just
// forwards to the real board instead of rendering itself.
class NotifierBoardLauncher extends foundry.applications.api.ApplicationV2 {
  async render() {
    openBoard();
    return this;
  }
}

// ── Public API ───────────────────────────────────────────────────────────────
// The runtime mirror of scripts/api.js, for macros and post-init code. Family
// modules should prefer the static import (see the header of api.js).

Hooks.once('init', () => {
  game.modules.get(MODULE_ID).api = Object.freeze({
    registerModule,
    theming: {
      ThemeManager,
      register: registerTheming,
      unregister: unregisterTheming,
      THEME_CATEGORIES,
      THEME_VARS,
      getAllThemes,
      getTheme,
      getThemeChoices,
      openEditor: () => new ThemeEditorApp().render({ force: true }),
      openPicker: () => new ThemePickerApp().render({ force: true }),
    },
    notifier: {
      openBoard,
    },
    systems: {
      SYSTEM_PRESETS: systems.SYSTEM_PRESETS,
      getSystemPreset: systems.getSystemPreset,
      getSystemPresetList: systems.getSystemPresetList,
      registerSystemPreset: systems.registerSystemPreset,
      detectSystemId: systems.detectSystemId,
      isStarfinder2e: systems.isStarfinder2e,
      applyCoins: systems.applyCoins,
      applyXP: systems.applyXP,
      resolveHP: systems.resolveHP,
      resolveCreatureType: systems.resolveCreatureType,
      currency,
      itemDetail,
    },
    utils: {
      makeLogger,
      primaryGM,
      isPrimaryGM,
      runAsPrimaryGM,
      makeSocketRouter,
      dialogs,
      registerHelpers,
      preloadTemplates,
      addTokenHudButton,
      tokenDistance,
      runMigrations,
      compareSemver,
      isNewerVersion,
    },
  });
});

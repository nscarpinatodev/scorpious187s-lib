/**
 * Scorpious187's Module Library — entry point.
 * Foundry VTT v13/v14.
 */

import { MODULE_ID, SETTINGS, HOOK_THEME_CHANGED } from './constants.js';
import { THEME_CATEGORIES, THEME_VARS, getAllThemes, getTheme, getThemeChoices } from './theming/theme-presets.js';
import { ThemeManager, seedThemeFromLegacyModules } from './theming/theme-manager.js';
import { registerTheming, unregisterTheming } from './theming/theme-registry.js';
import { ThemeEditorApp } from './theming/theme-editor.js';
import { ThemePickerApp } from './theming/theme-picker.js';
import { enumerateNotifierTargets } from './notifier/discovery.js';
import { registerNotifierSettings } from './notifier/settings.js';
import { NotifierBoard, openBoard, runAutoDiscovery } from './notifier/board.js';
import * as systems from './systems/presets.js';
import * as currency from './systems/currency.js';
import { makeLogger } from './utils/logger.js';
import { primaryGM, isPrimaryGM, runAsPrimaryGM } from './utils/gm.js';
import { makeSocketRouter } from './utils/socket-router.js';
import * as dialogs from './utils/dialogs.js';
import { registerHelpers, preloadTemplates } from './utils/handlebars.js';
import { addTokenHudButton } from './utils/token-hud.js';
import { runMigrations } from './utils/migrations.js';
import { registerModule } from './bootstrap.js';

const log = makeLogger(MODULE_ID);

Hooks.once('init', () => {
  // ── Family theme (world) — GM-controlled, drives every registered module ──
  game.settings.register(MODULE_ID, SETTINGS.THEME, {
    name: game.i18n.localize('S187LIB.Settings.Theme'),
    hint: game.i18n.localize('S187LIB.Settings.ThemeHint'),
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

  game.settings.register(MODULE_ID, SETTINGS.CUSTOM_THEME, {
    name: 'Custom Theme Variables',
    scope: 'world',
    config: false,
    type: Object,
    default: {},
  });

  game.settings.register(MODULE_ID, SETTINGS.DEBUG, {
    name: game.i18n.localize('S187LIB.Settings.Debug'),
    scope: 'client',
    config: true,
    type: Boolean,
    default: false,
  });

  game.settings.registerMenu(MODULE_ID, 'themePicker', {
    name: game.i18n.localize('S187LIB.ThemePicker.Title'),
    label: game.i18n.localize('S187LIB.ThemePicker.Open'),
    hint: game.i18n.localize('S187LIB.ThemePicker.MenuHint'),
    icon: 'fas fa-swatchbook',
    type: ThemePickerApp,
    restricted: true,
  });

  game.settings.registerMenu(MODULE_ID, 'themeEditor', {
    name: game.i18n.localize('S187LIB.ThemeEditor.Title'),
    label: game.i18n.localize('S187LIB.ThemeEditor.Open'),
    hint: game.i18n.localize('S187LIB.ThemeEditor.MenuHint'),
    icon: 'fas fa-palette',
    type: ThemeEditorApp,
    restricted: true,
  });

  game.settings.registerMenu(MODULE_ID, 'updateBoard', {
    name: game.i18n.localize('S187LIB.Notifier.BoardTitle'),
    label: game.i18n.localize('S187LIB.Notifier.OpenBoard'),
    hint: game.i18n.localize('S187LIB.Notifier.MenuHint'),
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
      openEditor: () => new ThemeEditorApp().render(true),
      openPicker: () => new ThemePickerApp().render(true),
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
      runMigrations,
    },
  });
});

import { MODULE_ID, SETTINGS } from '../constants.js';
import { THEME_VARS } from './theme-presets.js';
import { ThemeManager } from './theme-manager.js';
import { isMatchingHud } from './hud-follow.js';

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * Custom theme editor for the family-wide 'custom' theme.
 *
 * Seeds each variable from the saved custom override, falling back to the
 * currently active theme's value, so "customize what I'm looking at" is the
 * default experience. Color rows keep an <input type=color> and a hex text
 * field in sync; every change live-previews via ThemeManager.previewVars.
 */
export class ThemeEditorApp extends HandlebarsApplicationMixin(ApplicationV2) {

  static DEFAULT_OPTIONS = {
    id: 's187-theme-editor',
    classes: ['s187-window', 's187-theme-editor'],
    tag: 'form',
    window: { title: 'S187LIB.ThemeEditor.Title', icon: 'fas fa-palette', resizable: true },
    position: { width: 520, height: 640 },
    form: {
      handler: ThemeEditorApp.#onSubmit,
      submitOnChange: false,
      closeOnSubmit: true,
    },
    actions: {
      resetVars: ThemeEditorApp.#onReset,
    },
  };

  static PARTS = {
    editor: { template: `modules/${MODULE_ID}/templates/theme-editor.hbs` },
  };

  /** Vars as last saved (or seeded); mutated by input handlers for preview. */
  #working = null;

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    this.#working ??= this.#seedVars();
    return {
      ...ctx,
      vars: THEME_VARS.map(v => ({
        ...v,
        value: this.#working[v.key] ?? '',
        isColor: v.type === 'color',
      })),
    };
  }

  #seedVars() {
    const saved = game.settings.get(MODULE_ID, SETTINGS.CUSTOM_THEME) ?? {};
    const active = ThemeManager.getActiveTheme().vars;
    const out = {};
    for (const v of THEME_VARS) {
      out[v.key] = saved[v.key] ?? active[v.key] ?? '';
    }
    return out;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    ThemeManager.applyToElement(this.element, MODULE_ID);

    // Keep color picker + hex text field in sync; live-preview on any change.
    this.element.querySelectorAll('[data-var]').forEach(input => {
      input.addEventListener('input', () => {
        const key = input.dataset.var;
        this.#working[key] = input.value;
        const twin = this.element.querySelector(
          `[data-var="${key}"]:not([type="${input.type}"])`);
        if (twin && /^#[0-9a-f]{6}$/i.test(input.value)) twin.value = input.value;
        ThemeManager.previewVars(this.#working);
      });
    });
  }

  _onClose(options) {
    super._onClose(options);
    // Discard any un-saved preview.
    ThemeManager.apply();
  }

  static async #onSubmit(_event, _form, _formData) {
    await game.settings.set(MODULE_ID, SETTINGS.CUSTOM_THEME, this.#working);
    await ThemeManager.setTheme('custom');
    ui.notifications.info(game.i18n.localize(
      isMatchingHud() ? 'S187LIB.ThemeEditor.SavedMatchingHud' : 'S187LIB.ThemeEditor.Saved'));
  }

  static #onReset() {
    this.#working = null;
    this.render();
    ThemeManager.apply();
  }
}

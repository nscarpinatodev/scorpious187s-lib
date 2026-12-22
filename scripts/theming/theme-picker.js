import { MODULE_ID, SETTINGS } from '../constants.js';
import { THEME_CATEGORIES, getTheme } from './theme-presets.js';
import { ThemeManager } from './theme-manager.js';
import { ThemeEditorApp } from './theme-editor.js';
import { isMatchingHud } from './hud-follow.js';

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * Visual theme picker for the family-wide theme.
 *
 * Shows every theme as a card drawn in its own colors (header strip, body,
 * accent dots). Clicking a card live-previews it across every open family
 * window; Save persists it as the Family Theme, Cancel (or closing the
 * window) reverts to the saved theme.
 */
export class ThemePickerApp extends HandlebarsApplicationMixin(ApplicationV2) {

  static DEFAULT_OPTIONS = {
    id: 's187-theme-picker',
    classes: ['s187-window', 's187-theme-picker'],
    tag: 'div',
    window: { title: 'S187LIB.ThemePicker.Title', icon: 'fas fa-swatchbook', resizable: true },
    position: { width: 720, height: 620 },
    actions: {
      previewTheme: ThemePickerApp.#onPreviewTheme,
      saveTheme:    ThemePickerApp.#onSaveTheme,
      cancelTheme:  ThemePickerApp.#onCancel,
      openEditor:   ThemePickerApp.#onOpenEditor,
    },
  };

  static PARTS = {
    picker: { template: `modules/${MODULE_ID}/templates/theme-picker.hbs` },
  };

  /** The theme saved in settings when the picker opened (revert target). */
  #savedTheme = null;

  /** The theme currently being previewed. */
  #previewTheme = null;

  /** Whether a card has been clicked: until then the windows show what they did before. */
  #previewing = false;

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    this.#savedTheme ??= ThemeManager.activeThemeId();
    this.#previewTheme ??= this.#savedTheme;

    const categories = THEME_CATEGORIES.map(cat => ({
      id: cat.id,
      label: cat.label,
      icon: cat.icon,
      themes: cat.themes.map(t => {
        const v = t.id === 'custom'
          ? { ...getTheme('fantasy-parchment').vars, ...this.#customVars() }
          : t.vars;
        return {
          id: t.id,
          label: t.label,
          description: t.description,
          icon: t.icon,
          selected: t.id === this.#previewTheme,
          // Inline style seeds so each card renders in its own palette.
          bodyStyle: `background:${v['--s187-bg-primary'] ?? '#ddd'};color:${v['--s187-text-primary'] ?? '#222'};border-color:${v['--s187-border'] ?? '#999'};`,
          headerStyle: `background:${v['--s187-bg-header'] ?? '#bbb'};color:${v['--s187-text-header'] ?? '#111'};`,
          dots: [
            v['--s187-accent'] ?? '#888',
            v['--s187-btn-bg'] ?? '#777',
            v['--s187-badge-bg'] ?? '#666',
          ],
        };
      }),
    }));

    return {
      ...ctx,
      categories,
      previewLabel: getTheme(this.#previewTheme).label,
      dirty: this.#previewTheme !== this.#savedTheme,
      matchingHud: isMatchingHud(),
    };
  }

  #customVars() {
    try { return game.settings.get(MODULE_ID, SETTINGS.CUSTOM_THEME) ?? {}; }
    catch { return {}; }
  }

  _onRender(context, options) {
    super._onRender(context, options);
    ThemeManager.applyToElement(this.element, MODULE_ID, this.#previewTheme, { exact: this.#previewing });
  }

  _onClose(options) {
    super._onClose(options);
    // Closing without saving reverts any live preview.
    if (this.#previewing) ThemeManager.apply();
  }

  static #onPreviewTheme(_event, target) {
    const themeId = target.dataset.themeId;
    if (!themeId) return;
    this.#previewTheme = themeId;
    this.#previewing = true;
    ThemeManager.apply(themeId, { exact: true }); // live, not persisted
    this.render();
  }

  static async #onSaveTheme() {
    await game.settings.set(MODULE_ID, SETTINGS.THEME, this.#previewTheme);
    this.#savedTheme = this.#previewTheme;
    ui.notifications.info(game.i18n.format('S187LIB.ThemePicker.Saved', {
      theme: getTheme(this.#previewTheme).label,
    }));
    this.close();
  }

  static #onCancel() {
    this.close(); // _onClose reverts the preview
  }

  static #onOpenEditor() {
    new ThemeEditorApp().render(true);
  }
}

import { MODULE_ID, NOTIFIER_SETTING_KEYS as K } from '../constants.js';
import { enumerateNotifierTargets } from './discovery.js';
import { collectBoardData } from './board-data.js';
import { getSetting, setSetting } from './settings.js';
import { ThemeManager } from '../theming/theme-manager.js';

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * Aggregated update/announcement board for the whole module family.
 * One window, one card per module, per-card Skip / Disable / Dismiss actions.
 * Also lists modules whose notifications were disabled, with re-enable buttons.
 */
export class NotifierBoard extends HandlebarsApplicationMixin(ApplicationV2) {

  static DEFAULT_OPTIONS = {
    id: 's187-notifier-board',
    classes: ['s187-window', 's187-notifier-board'],
    tag: 'div',
    window: { title: 'S187LIB.Notifier.BoardTitle', icon: 'fas fa-bullhorn', resizable: true },
    position: { width: 560, height: 'auto' },
    actions: {
      skipVersion:   NotifierBoard.#onSkipVersion,
      disableModule: NotifierBoard.#onDisableModule,
      enableModule:  NotifierBoard.#onEnableModule,
      dismissNotice: NotifierBoard.#onDismissNotice,
      openNotes:     NotifierBoard.#onOpenNotes,
    },
  };

  static PARTS = {
    board: { template: `modules/${MODULE_ID}/templates/notifier-board.hbs` },
  };

  /** @type {NotifierBoard|null} */
  static #instance = null;

  #entries = [];

  /**
   * Check every family module and open the board when something needs showing.
   * @param {object} [options]
   * @param {boolean} [options.silentIfEmpty=true] Suppress the empty board.
   */
  static async showBoard({ silentIfEmpty = true } = {}) {
    const entries = await collectBoardData(enumerateNotifierTargets());
    if (!entries.length && silentIfEmpty) return null;

    const board = NotifierBoard.#instance ??= new NotifierBoard();
    board.#entries = entries;
    board.render(true);
    return board;
  }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const disabled = enumerateNotifierTargets()
      .filter(mod => getSetting(mod.id, K.DISABLE) === true)
      .map(mod => ({ moduleId: mod.id, title: mod.title }));
    return {
      ...ctx,
      entries: this.#entries,
      hasEntries: this.#entries.length > 0,
      disabled,
      hasDisabled: disabled.length > 0,
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    ThemeManager.applyToElement(this.element, MODULE_ID);
  }

  _onClose(options) {
    super._onClose(options);
    NotifierBoard.#instance = null;
  }

  #removeEntry(moduleId, { updateOnly = false, noticeOnly = false } = {}) {
    const entry = this.#entries.find(e => e.moduleId === moduleId);
    if (!entry) return;
    if (updateOnly) entry.update = null;
    else if (noticeOnly) entry.announcement = null;
    else { entry.update = null; entry.announcement = null; }
    this.#entries = this.#entries.filter(e => e.update || e.announcement);
    this.render();
  }

  static async #onSkipVersion(_event, target) {
    const { moduleId, version } = target.dataset;
    await setSetting(moduleId, K.SKIPPED, version);
    this.#removeEntry(moduleId, { updateOnly: true });
  }

  static async #onDisableModule(_event, target) {
    const { moduleId } = target.dataset;
    await setSetting(moduleId, K.DISABLE, true);
    this.#removeEntry(moduleId);
  }

  static async #onEnableModule(_event, target) {
    const { moduleId } = target.dataset;
    await setSetting(moduleId, K.DISABLE, false);
    this.render();
  }

  static async #onDismissNotice(_event, target) {
    const { moduleId, noticeId } = target.dataset;
    await setSetting(moduleId, K.LAST_NOTICE, noticeId);
    this.#removeEntry(moduleId, { noticeOnly: true });
  }

  static #onOpenNotes(_event, target) {
    const url = target.dataset.url;
    if (url) window.open(url, '_blank', 'noopener');
  }
}

/** Public API: open the board even when there is nothing new. */
export function openBoard() {
  return NotifierBoard.showBoard({ silentIfEmpty: false });
}

/** Ready-hook entry: GM-only silent check. */
export async function runAutoDiscovery() {
  if (!game.user.isGM) return;
  await NotifierBoard.showBoard({ silentIfEmpty: true });
}

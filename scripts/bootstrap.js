import { registerTheming } from './theming/theme-registry.js';
import { ThemeManager } from './theming/theme-manager.js';
import { HOOK_THEME_CHANGED } from './constants.js';
import { makeSocketRouter } from './utils/socket-router.js';
import { registerHelpers, preloadTemplates } from './utils/handlebars.js';
import { makeLogger } from './utils/logger.js';
import { runMigrations } from './utils/migrations.js';

/**
 * One-call module bootstrap for family modules.
 *
 * Folds the init/ready boilerplate every module used to hand-roll into a
 * single declarative registration:
 *
 *   const mod = libApi.registerModule({
 *     id: 'scorpious187s-customizable-shop',
 *     helpersPrefix: 'scs',
 *     templates: ['shop.hbs', 'shop-config.hbs'],
 *     settings: registerSettings,                   // called on init
 *     socket: { gm: {...}, player: {...} },         // wired on ready
 *     theme: { prefix: '--scs-', windowClass: 'scs-window' },
 *     migrations: [{ version: '1.2.0', migrate: ... }],
 *     api: () => ({ openShop, ... }),               // exposed on ready
 *     onInit: () => {},
 *     onReady: async () => {},
 *   });
 *   mod.log('hello');  mod.socket.emit('type', {...});
 *
 * @returns {{ id: string, log: object, socket: object|null }} handle populated
 *          across init/ready; `socket` is null until the ready hook fires.
 */
export function registerModule({
  id,
  helpersPrefix,
  templates,
  settings,
  socket,
  theme,
  migrations,
  api,
  onInit,
  onReady,
} = {}) {
  if (!id) throw new Error('scorpious187s-lib | registerModule: id is required');

  const handle = { id, log: makeLogger(id), socket: null };

  Hooks.once('init', () => {
    settings?.();
    if (helpersPrefix) registerHelpers(helpersPrefix);
    if (theme) registerTheming({ moduleId: id, ...theme });
    onInit?.();
    handle.log.log('Initialized');
  });

  Hooks.once('ready', async () => {
    if (templates?.length) await preloadTemplates(id, templates);
    if (socket) handle.socket = makeSocketRouter(id, socket);
    if (migrations?.length) await runMigrations(id, migrations);
    if (theme) {
      ThemeManager.apply();
      Hooks.on(HOOK_THEME_CHANGED, () => ThemeManager.apply());
    }
    if (api) {
      const mod = game.modules.get(id);
      if (mod) mod.api = { ...(mod.api ?? {}), ...api() };
    }
    await onReady?.();
    handle.log.log('Ready');
  });

  return handle;
}

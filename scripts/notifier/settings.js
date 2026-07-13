import { NOTIFIER_SETTING_KEYS } from '../constants.js';

/**
 * Notifier state lives in client-scoped settings registered on each TARGET
 * module's namespace (not the lib's), so "don't notify me about X" shows up
 * under X's own configuration section. Registering on foreign namespaces is
 * safe but must never throw for a missing module — everything is guarded.
 */

function safeRegister(moduleId, key, data) {
  const id = `${moduleId}.${key}`;
  if (game.settings.settings.has(id)) return;
  try {
    game.settings.register(moduleId, key, data);
  } catch (err) {
    console.warn(`scorpious187s-lib | could not register ${id}:`, err);
  }
}

export function getSetting(moduleId, key) {
  try {
    if (!game.settings.settings.has(`${moduleId}.${key}`)) return undefined;
    return game.settings.get(moduleId, key);
  } catch {
    return undefined;
  }
}

export async function setSetting(moduleId, key, value) {
  try {
    if (!game.settings.settings.has(`${moduleId}.${key}`)) return;
    await game.settings.set(moduleId, key, value);
  } catch (err) {
    console.warn(`scorpious187s-lib | could not set ${moduleId}.${key}:`, err);
  }
}

/** Register the four notifier settings on one target module's namespace. */
export function registerNotifierSettings(moduleId) {
  const title = game.modules.get(moduleId)?.title ?? moduleId;
  safeRegister(moduleId, NOTIFIER_SETTING_KEYS.DISABLE, {
    name: game.i18n.format('S187LIB.Notifier.DisableSetting', { title }),
    hint: game.i18n.localize('S187LIB.Notifier.DisableSettingHint'),
    scope: 'client',
    config: true,
    type: Boolean,
    default: false,
  });
  safeRegister(moduleId, NOTIFIER_SETTING_KEYS.SKIPPED, {
    name: 'Skipped Update Version',
    scope: 'client',
    config: false,
    type: String,
    default: '0.0.0',
  });
  safeRegister(moduleId, NOTIFIER_SETTING_KEYS.LAST_NOTICE, {
    name: 'Last Seen Announcement',
    scope: 'client',
    config: false,
    type: String,
    default: '',
  });
  safeRegister(moduleId, NOTIFIER_SETTING_KEYS.FORCE_RESET, {
    name: 'Last Applied Force-Reset Token',
    scope: 'client',
    config: false,
    type: String,
    default: '',
  });
}

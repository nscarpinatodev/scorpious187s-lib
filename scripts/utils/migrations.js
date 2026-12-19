import { isNewerVersion } from './version.js';

/**
 * Version-gated migration runner.
 *
 * The consumer registers (or lets this register) a hidden world setting
 * "lastMigratedVersion" on its own namespace; steps whose `version` is newer
 * than the stored value run once, in ascending order, then the marker is
 * advanced to the module's current version. GM only — world writes.
 *
 * @param {string} moduleId
 * @param {Array<{version: string, migrate: () => Promise<void>|void, label?: string}>} steps
 */
export async function runMigrations(moduleId, steps) {
  if (!game.user.isGM) return;

  const KEY = 'lastMigratedVersion';
  if (!game.settings.settings.has(`${moduleId}.${KEY}`)) {
    game.settings.register(moduleId, KEY, {
      name: 'Last Migrated Version',
      scope: 'world',
      config: false,
      type: String,
      default: '0.0.0',
    });
  }

  const current = game.modules.get(moduleId)?.version ?? '0.0.0';
  const last = game.settings.get(moduleId, KEY);
  if (!isNewerVersion(current, last)) return;

  const pending = steps
    .filter(s => isNewerVersion(s.version, last))
    .sort((a, b) => (isNewerVersion(a.version, b.version) ? 1 : -1));

  for (const step of pending) {
    console.log(`${moduleId} | Running migration ${step.version}${step.label ? ` (${step.label})` : ''}`);
    try {
      await step.migrate();
    } catch (err) {
      console.error(`${moduleId} | Migration ${step.version} failed:`, err);
      return; // leave the marker so the failed step retries next load
    }
  }
  await game.settings.set(moduleId, KEY, current);
}

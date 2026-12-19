import { UPDATES_BASE_URL, NOTIFIER_SETTING_KEYS as K } from '../constants.js';
import { fetchUpdateData } from './fetcher.js';
import { getSetting, setSetting } from './settings.js';
import { isNewerVersion } from '../utils/version.js';

/**
 * Builds the data the NotifierBoard renders.
 *
 * Remote JSON shape ({moduleId}-update.json in the updates repo):
 * {
 *   "latestVersion": "1.2.0",
 *   "notes": "<p>changelog html</p>",
 *   "notesUrl": "https://github.com/.../releases/tag/v1.2.0",   // optional
 *   "critical": false,                                          // optional
 *   "forceResetId": "",       // bump to resurface skipped versions
 *   "announcement": { "show": false, "id": "", "title": "", "content": "" }
 * }
 */

const stripV = (v) => String(v ?? '').replace(/^v/i, '');

/**
 * Collect the update/announcement entry for one module, or null when there is
 * nothing to show (no remote file, notifications disabled, version skipped,
 * announcement already seen).
 */
export async function collectModuleEntry(mod) {
  if (getSetting(mod.id, K.DISABLE) === true) return null;

  const data = await fetchUpdateData(`${UPDATES_BASE_URL}/${mod.id}-update.json`);
  if (!data) return null;

  // Author-forced re-notify: a changed forceResetId clears the local skip.
  const remoteReset = data.forceResetId ?? '';
  if (remoteReset && getSetting(mod.id, K.FORCE_RESET) !== remoteReset) {
    await setSetting(mod.id, K.SKIPPED, '0.0.0');
    await setSetting(mod.id, K.FORCE_RESET, remoteReset);
  }

  const latest = stripV(data.latestVersion);
  const installed = stripV(mod.version);
  let update = null;
  if (latest && isNewerVersion(latest, installed)) {
    const skipped = stripV(getSetting(mod.id, K.SKIPPED));
    if (latest !== skipped) {
      update = {
        latestVersion: latest,
        installedVersion: installed,
        notes: data.notes ?? '',
        notesUrl: data.notesUrl ?? '',
        critical: data.critical === true,
      };
    }
  }

  let announcement = null;
  const a = data.announcement;
  if (a?.show && a.id && a.id !== getSetting(mod.id, K.LAST_NOTICE)) {
    announcement = { id: a.id, title: a.title ?? '', content: a.content ?? '' };
  }

  if (!update && !announcement) return null;
  return { moduleId: mod.id, title: mod.title, update, announcement };
}

/**
 * Collect entries for all targets in parallel.
 * @param {Module[]} targets
 * @returns {Promise<Array>} Entries with something to show, critical first.
 */
export async function collectBoardData(targets) {
  const entries = (await Promise.all(targets.map(collectModuleEntry))).filter(Boolean);
  return entries.sort((a, b) =>
    (b.update?.critical === true) - (a.update?.critical === true)
    || a.title.localeCompare(b.title));
}

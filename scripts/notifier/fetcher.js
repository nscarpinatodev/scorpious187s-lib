import { FETCH_TIMEOUT_MS } from '../constants.js';

/**
 * Fetch a module's update JSON. Hardened for use during the ready hook:
 * a timeout via AbortController, a cache-buster so GitHub's raw CDN never
 * serves a stale changelog, and null on ANY failure — a dead network must
 * never break world load.
 *
 * @param {string} url
 * @returns {Promise<object|null>} Parsed JSON, or null.
 */
export async function fetchUpdateData(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(`${url}?t=${Date.now()}`, {
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

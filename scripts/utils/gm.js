/**
 * "Primary GM" election — the single deterministic GM client that executes
 * world-mutating work requested over sockets, so multiple connected GMs never
 * double-run a transaction. Sorted by user id so every client elects the same
 * one.
 */

/** @returns {User|null} The primary active GM user. */
export function primaryGM() {
  return game.users
    .filter(u => u.isGM && u.active)
    .sort((a, b) => a.id.localeCompare(b.id))[0] ?? null;
}

/** True when the current client is the primary active GM. */
export function isPrimaryGM() {
  return game.user.isGM && game.user.id === primaryGM()?.id;
}

/**
 * Run `fn` only on the primary GM client. Returns fn's result there,
 * undefined everywhere else. Use inside socket handlers for player-requested
 * world mutations.
 */
export async function runAsPrimaryGM(fn) {
  if (!isPrimaryGM()) return undefined;
  return fn();
}

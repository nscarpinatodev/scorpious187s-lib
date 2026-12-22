/**
 * "Primary GM" election — the single deterministic GM client that executes
 * world-mutating work requested over sockets, so multiple connected GMs never
 * double-run a transaction.
 *
 * Delegates to core's `game.users.activeGM`, which every client resolves to
 * the same user: the active GM with the highest role, ties broken by lowest
 * id. Using core's election (rather than a private sort) keeps this in step
 * with family modules that test `game.users.activeGM?.isSelf` directly.
 */

/** @returns {User|null} The primary active GM user. */
export function primaryGM() {
  return game.users?.activeGM ?? null;
}

/** True when the current client is the primary active GM. */
export function isPrimaryGM() {
  return primaryGM()?.isSelf === true;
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

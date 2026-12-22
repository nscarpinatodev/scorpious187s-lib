import { isPrimaryGM } from './gm.js';

/**
 * Socket router factory.
 *
 * Wraps the raw `module.{id}` channel with the message shape the family
 * modules already use ({ type, payload }) and routes by handler table. GM
 * handlers run ONLY on the primary active GM client, so player-requested world
 * mutations never double-run with multiple GMs.
 *
 * The `senderId` handlers receive is the id of the user the message really came
 * from: Foundry's server adds it, from the sender's own login, as the second
 * argument of the socket callback. It is safe to base permission checks on.
 * Everything in `payload` is written by the sending client and can be faked, so
 * never take a user id from there as proof of who is asking. A `senderId` inside
 * the message itself (older versions sent one) is ignored, and messages whose
 * sender is not a known user are dropped.
 *
 * The router does not check roles: any user can send any type. A `player` or
 * `any` handler for something only a GM may send has to check that itself, with
 * `game.users.get(senderId)?.isGM`.
 *
 * @param {string} moduleId
 * @param {object} handlers
 * @param {Record<string, Function>} [handlers.gm]     type → (payload, senderId); primary GM only.
 * @param {Record<string, Function>} [handlers.player] type → (payload, senderId); non-GM clients.
 * @param {Record<string, Function>} [handlers.any]    type → (payload, senderId); every client.
 * @returns {{ emit(type: string, payload?: object): void, channel: string }}
 */
export function makeSocketRouter(moduleId, { gm = {}, player = {}, any = {} } = {}) {
  const channel = `module.${moduleId}`;

  game.socket.on(channel, (data, senderId) => {
    const { type, payload } = data ?? {};
    if (!type || !game.users?.get(senderId)) return;
    try {
      any[type]?.(payload, senderId);
      if (game.user.isGM) {
        if (isPrimaryGM()) gm[type]?.(payload, senderId);
      } else {
        player[type]?.(payload, senderId);
      }
    } catch (err) {
      console.error(`${moduleId} | socket handler for "${type}" failed:`, err);
    }
  });

  return {
    channel,
    emit(type, payload = {}) {
      game.socket.emit(channel, { type, payload });
    },
  };
}

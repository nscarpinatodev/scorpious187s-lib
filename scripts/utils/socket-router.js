import { isPrimaryGM } from './gm.js';

/**
 * Socket router factory.
 *
 * Wraps the raw `module.{id}` channel with the message shape the family
 * modules already use ({ type, payload, senderId }) and routes by handler
 * table. GM handlers run ONLY on the primary active GM client, so
 * player-requested world mutations never double-run with multiple GMs.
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

  game.socket.on(channel, (data) => {
    const { type, payload, senderId } = data ?? {};
    if (!type) return;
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
      game.socket.emit(channel, { type, payload, senderId: game.user.id });
    },
  };
}

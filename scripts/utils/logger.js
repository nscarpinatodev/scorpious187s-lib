/**
 * Per-module debug logger factory.
 *
 * Convention: the consumer registers a client-scoped Boolean setting named
 * "debug" on its own namespace; debug/trace output stays silent unless it is
 * on. Reads are guarded so calls made before registration (or outside a game
 * context) simply stay silent.
 */
export function makeLogger(moduleId, prefix = `${moduleId} |`) {
  const debugEnabled = () => {
    try { return game.settings.get(moduleId, 'debug') === true; }
    catch { return false; }
  };
  return {
    isDebug: debugEnabled,
    /** Always logs — module lifecycle messages. */
    log:   (...args) => console.log(prefix, ...args),
    /** Genuine problems that should always surface. */
    warn:  (...args) => console.warn(prefix, ...args),
    error: (...args) => console.error(prefix, ...args),
    /** Verbose developer logging — silent unless the debug setting is on. */
    debug: (...args) => { if (debugEnabled()) console.log(prefix, ...args); },
    /** Collapsed group with a stack trace, for tracing third-party calls. */
    trace: (label) => {
      if (!debugEnabled()) return;
      console.groupCollapsed(`${prefix} ${label}`);
      console.trace('call stack');
      console.groupEnd();
    },
  };
}

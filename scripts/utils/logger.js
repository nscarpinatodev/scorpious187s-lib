/**
 * Per-module debug logger factory.
 *
 * Convention: the consumer registers a client-scoped Boolean setting named
 * "debug" on its own namespace; debug/trace output stays silent unless it is
 * on. Reads are guarded so calls made before registration (or outside a game
 * context) simply stay silent.
 *
 * @param {string} moduleId
 * @param {string} [prefix]              Console prefix; defaults to "<moduleId> |".
 * @param {object} [options]
 * @param {string} [options.debugSetting='debug'] Key of the module's debug setting.
 */
export function makeLogger(moduleId, prefix = `${moduleId} |`, { debugSetting = 'debug' } = {}) {
  const debugEnabled = () => {
    try { return game.settings.get(moduleId, debugSetting) === true; }
    catch { return false; }
  };
  const error = (...args) => console.error(prefix, ...args);

  /** Labels already reported by guarded(), so a per-frame failure logs once. */
  const reported = new Set();

  return {
    isDebug: debugEnabled,
    /** Always logs — module lifecycle messages. */
    log:   (...args) => console.log(prefix, ...args),
    /** Genuine problems that should always surface. */
    warn:  (...args) => console.warn(prefix, ...args),
    error,
    /** Verbose developer logging — silent unless the debug setting is on. */
    debug: (...args) => { if (debugEnabled()) console.log(prefix, ...args); },
    /** A warning that only matters while debugging. */
    debugWarn: (...args) => { if (debugEnabled()) console.warn(prefix, ...args); },
    /** Collapsed group with a stack trace, for tracing third-party calls. */
    trace: (label) => {
      if (!debugEnabled()) return;
      console.groupCollapsed(`${prefix} ${label}`);
      console.trace('call stack');
      console.groupEnd();
    },
    /**
     * Run `fn`; if it throws, log the error once per `label` and return
     * `fallback`. For cosmetic work inside core handlers (drawing, animation,
     * drag), where an exception would otherwise break the canvas.
     */
    guarded: (label, fn, fallback) => {
      try {
        return fn();
      } catch (err) {
        if (!reported.has(label)) {
          reported.add(label);
          error(`${label} failed; continuing without it`, err);
        }
        return fallback;
      }
    },
  };
}

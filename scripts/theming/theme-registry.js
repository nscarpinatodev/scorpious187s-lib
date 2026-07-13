/**
 * Registry of consumer modules that follow the family theme.
 *
 * Each registration tells the ThemeManager how to serve a module that was
 * built against its own CSS-variable prefix (--scs-*, --sqt-*, …): the
 * canonical --s187-* values are mirrored onto the legacy prefix so existing
 * stylesheets keep working without a rewrite.
 */

/**
 * @typedef {object} ThemeRegistration
 * @property {string}  moduleId      The consumer module's id.
 * @property {string}  [prefix]      Legacy CSS var prefix to mirror onto (e.g. '--scs-').
 *                                   Omit for modules that read --s187-* directly.
 * @property {string}  [windowClass] Class on the module's ApplicationV2 windows; open
 *                                   windows with this class are restyled on theme change.
 * @property {Array<[string, string, string|null]>} [inlineTargets]
 *                                   [selector, backgroundValue, colorValue] triples applied
 *                                   as inline !important styles inside each window (values
 *                                   are usually var() refs so they track :root live).
 * @property {Record<string,string>} [extraVars]
 *                                   Static var overrides merged on top of every theme
 *                                   (e.g. module-configured fonts). Keys are canonical
 *                                   --s187-* names.
 * @property {string}  [datasetKey]  Legacy dataset property (camelCase, e.g. 'sqtTheme')
 *                                   the module's templates/stylesheets key off. Every
 *                                   element carrying it is re-stamped with the active
 *                                   theme id on theme changes.
 */

const registrations = new Map();

export function registerTheming(registration) {
  if (!registration?.moduleId) {
    console.error('scorpious187s-lib | registerTheming: missing moduleId');
    return;
  }
  registrations.set(registration.moduleId, registration);
}

export function unregisterTheming(moduleId) {
  registrations.delete(moduleId);
}

export function getRegistration(moduleId) {
  return registrations.get(moduleId) ?? null;
}

export function allRegistrations() {
  return [...registrations.values()];
}

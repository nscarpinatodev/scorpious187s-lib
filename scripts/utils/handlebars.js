/**
 * Namespaced Handlebars helper registration + template preloading.
 *
 * Every family module used to ship the same eq/ne/or/and/not/gt block under
 * its own prefix. Consumers call registerHelpers('scs') to keep their
 * existing template syntax working from the shared implementation.
 */

const CORE_HELPERS = {
  eq:  (a, b) => a === b,
  ne:  (a, b) => a !== b,
  or:  (a, b) => a || b,
  and: (a, b) => a && b,
  not: (a) => !a,
  gt:  (a, b) => a > b,
  gte: (a, b) => a >= b,
  lt:  (a, b) => a < b,
  lte: (a, b) => a <= b,
  abs: (a) => Math.abs(Number(a) || 0),
  json: (v) => JSON.stringify(v),
};

/**
 * Register the standard helper set under a prefix (e.g. 's187' → 's187-eq').
 * Never overwrites an existing helper.
 */
export function registerHelpers(prefix) {
  for (const [name, fn] of Object.entries(CORE_HELPERS)) {
    const key = `${prefix}-${name}`;
    if (!Handlebars.helpers[key]) Handlebars.registerHelper(key, fn);
  }
  if (!Handlebars.helpers['concat']) {
    Handlebars.registerHelper('concat', (...args) => {
      args.pop(); // remove Handlebars options hash
      return args.join('');
    });
  }
}

/** Pre-load a module's templates (v13+ namespaced loader with fallback). */
export async function preloadTemplates(moduleId, names) {
  const paths = names.map(n => `modules/${moduleId}/templates/${n}`);
  const loader = foundry.applications?.handlebars?.loadTemplates ?? loadTemplates;
  return loader(paths);
}

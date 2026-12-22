import { MODULE_ID, SETTINGS } from '../constants.js';
import { HUD_THEME_CATEGORIES } from './hud-themes.js';

/**
 * Matching the HUD: while Scorpious187's HUD UI is active, a player's family
 * windows take the colors of the device that player is wearing.
 *
 * The device is each player's own choice, so this is resolved on each client and
 * never saved. In particular it never becomes the family theme id: consumers
 * copy that id into world settings, which would put one player's device on
 * everyone's screen.
 *
 * The HUD says what is worn on <body> (data-sfh-device, data-sfh-look,
 * data-sfh-dark), along with the player's own heading color and fonts. Reading
 * it there works with released versions of the HUD as they are.
 */

export const HUD_ID = 'scorpious187s-scifi-character-hud';

const HUD_THEME_IDS = new Set(HUD_THEME_CATEGORIES.flatMap(cat => cat.themes.map(t => t.id)));

/** The player's own HUD choices, and the variable each one replaces. */
const OVERRIDES = [
  { flag: 'sfhHeadingColor', prop: '--sfh-heading-color', key: '--s187-text-header' },
  { flag: 'sfhFontDisplay',  prop: '--sfh-font-display',  key: '--s187-font-heading', stack: true },
  { flag: 'sfhFontBody',     prop: '--sfh-font-body',     key: '--s187-font-body',    stack: true },
];

const WATCHED = [
  'data-sfh-device', 'data-sfh-look', 'data-sfh-dark',
  'data-sfh-heading-color', 'data-sfh-font-display', 'data-sfh-font-body', 'style',
];

/** Whether the HUD module is active in this world. */
export function isHudActive() {
  return !!globalThis.game?.modules?.get(HUD_ID)?.active;
}

/** Whether this user has their windows matching the HUD. */
export function isMatchingHud() {
  if (!isHudActive()) return false;
  try { return game.settings.get(MODULE_ID, SETTINGS.MATCH_HUD) === true; } catch { return false; }
}

const unknownLooks = new Set();

/**
 * The theme id of the device this user is wearing, or null when they are not
 * matching the HUD, it is not on the screen, or it is a look with no scheme here.
 */
export function wornHudThemeId() {
  if (!isMatchingHud()) return null;
  const { sfhDevice, sfhLook, sfhDark } = document.body.dataset;
  const worn = sfhLook || sfhDevice;
  if (!worn) return null;
  // the dark setting is there whatever is worn; only some looks have a dark side
  if (sfhDark === 'on' && HUD_THEME_IDS.has(`hud-${worn}-dark`)) return `hud-${worn}-dark`;
  if (HUD_THEME_IDS.has(`hud-${worn}`)) return `hud-${worn}`;
  if (!unknownLooks.has(worn)) {
    unknownLooks.add(worn);
    console.warn(`${MODULE_ID} | No color scheme for the HUD's "${worn}" (theming/hud-themes.js); using the family theme.`);
  }
  return null;
}

/** The player's own HUD heading color and fonts, as --s187-* values over `vars`. */
export function hudOverrides(vars) {
  const { dataset, style } = document.body;
  const out = {};
  for (const { flag, prop, key, stack } of OVERRIDES) {
    if (dataset[flag] === undefined) continue;
    const value = style.getPropertyValue(prop).trim();
    if (value) out[key] = stack && vars[key] ? `${value}, ${vars[key]}` : value;
  }
  return out;
}

/** Everything the HUD's colors depend on, as one comparable string. */
function snapshot() {
  const { dataset, style } = document.body;
  return JSON.stringify([
    dataset.sfhDevice, dataset.sfhLook, dataset.sfhDark,
    ...OVERRIDES.map(o => (dataset[o.flag] === undefined ? null : style.getPropertyValue(o.prop))),
  ]);
}

/** Call `onChange` whenever this user changes device, look, heading color or fonts. */
export function watchHud(onChange) {
  if (!isHudActive()) return;
  let last = snapshot();
  new MutationObserver(() => {
    const now = snapshot();
    if (now === last) return;
    last = now;
    onChange();
  }).observe(document.body, { attributes: true, attributeFilter: WATCHED });
}

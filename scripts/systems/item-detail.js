import { isStarfinder2e } from './presets.js';

/**
 * System-aware item display helpers: type label, raw and enriched description,
 * rarity, and a key-stat block (weapon damage, armor, bulk, ...).
 *
 * Shared by the Customizable Shop's item inspector and the Loot Roller's item
 * detail views, which used to carry near-identical copies. Every reader
 * accepts a live Item document or plain item data, and tolerates a missing
 * item.
 */

/** Title-case a key: "smallGuns" / "speed_penalty" → "Small Guns" / "Speed Penalty". */
export function titleCase(s) {
  if (s === undefined || s === null || s === '') return undefined;
  return String(s)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();
}

/** Localized item-type label ("Weapon"), falling back to the capitalized type key. */
export function itemTypeLabel(item) {
  const type = item?.type ?? '';
  const key = `TYPES.Item.${type}`;
  const loc = game.i18n.localize(key);
  return loc === key ? String(type).replace(/^\w/, c => c.toUpperCase()) : loc;
}

/**
 * Whether the item is unidentified and this user may not know what it really
 * is. GMs always may. Covers `system.identified` (dnd5e, D35E, PF1) and
 * `system.identification.status` (PF2e/SF2e).
 */
function isConcealed(item) {
  if (globalThis.game?.user?.isGM) return false;
  const sys = item?.system;
  return sys?.identified === false || sys?.identification?.status === 'unidentified';
}

/**
 * The item's description HTML, wherever the system keeps it. For an
 * unidentified item, players get the system's unidentified description.
 */
export function rawItemDescription(item) {
  const d = item?.system?.description;
  if (isConcealed(item)) {
    const sys = item.system;
    return sys.unidentified?.description                              // dnd5e
      ?? sys.identification?.unidentified?.data?.description?.value   // PF2e/SF2e
      ?? d?.unidentified                                              // D35E, PF1
      ?? '';
  }
  if (typeof d === 'string') return d;
  return d?.value ?? d?.full ?? d?.gm ?? '';
}

/**
 * Enrich description HTML (links, inline rolls) for display. Secrets stay
 * hidden. Falls back to the raw HTML if enrichment fails.
 * @param {string} html
 * @param {Item|object} [item] Used as the relative-UUID anchor when it is a document.
 */
export async function enrichItemDescription(html, item) {
  if (!html) return '';
  const TE = foundry.applications.ux.TextEditor.implementation;
  try {
    return await TE.enrichHTML(html, { secrets: false, relativeTo: item?.toObject ? item : null });
  } catch {
    return html;
  }
}

/**
 * Read an item's rarity from a document or plain item data (for display badges).
 * Handles PF2e/SF2e `system.traits.rarity`, `system.rarity` (dnd5e ≤5.3, Fallout,
 * and dnd5e 6 documents via its getter), and dnd5e 6 `system.rarities` on plain data.
 *
 * @param {Item|object} item
 * @returns {string|number|undefined} First rarity for multi-rarity items; "" for
 *   an unidentified item when the user is not a GM.
 */
export function itemRarity(item) {
  if (isConcealed(item)) return '';
  const sys = item?.system;
  const rarities = sys?.rarities;
  // An empty set is a mundane item — return "" (no badge) rather than falling back to "common".
  const first = (rarities instanceof Set || Array.isArray(rarities)) ? ([...rarities][0] ?? '') : undefined;
  return sys?.traits?.rarity ?? sys?.rarity ?? first ?? item?.rarity;
}

/**
 * System-aware stat extraction. Dispatches to a per-system extractor; unknown
 * systems use a generic reader. Players get no stats for an unidentified item.
 * @param {Item|object} item
 * @param {string} [systemId] Defaults to the active game system.
 * @returns {Array<{label: string, value: string}>} Empty fields are skipped.
 */
export function extractItemStats(item, systemId = game.system?.id ?? '') {
  if (isConcealed(item)) return [];
  let stats;
  if (systemId === 'dnd5e') stats = stats5e(item);
  else if (systemId === 'pf2e' || systemId === 'sf2e' || isStarfinder2e()) stats = statsPf2e(item);
  else if (systemId === 'fallout') stats = statsFallout(item);
  else stats = statsGeneric(item);
  return stats.filter(s => s.value !== undefined && s.value !== null && s.value !== '');
}

/** A getter over `item.system.*` plus a collector that skips empty values. */
function reader(item) {
  const out = [];
  return {
    out,
    get: p => foundry.utils.getProperty(item, `system.${p}`),
    push: (label, value) => {
      if (value !== undefined && value !== null && value !== '') out.push({ label, value: String(value) });
    },
  };
}

// ── D&D 5e ───────────────────────────────────────────────────────────────────

function stats5e(item) {
  const { out, get, push } = reader(item);

  // Damage — v3+ `damage.base` ({number, denomination, types}) or v2 `damage.parts`.
  const base = get('damage.base');
  if (base && (base.number != null || base.denomination != null)) {
    const die = base.denomination ? `d${base.denomination}` : '';
    const bonus = base.bonus ? ` + ${base.bonus}` : '';
    const types = base.types instanceof Set ? [...base.types]
      : Array.isArray(base.types) ? base.types : (base.type ? [base.type] : []);
    const typeStr = types.length ? ' ' + types.map(t => titleCase(t)).join('/') : '';
    push('Damage', `${base.number ?? 1}${die}${bonus}${typeStr}`.trim());
  } else {
    const parts = get('damage.parts');
    if (Array.isArray(parts) && parts.length) {
      push('Damage', parts.map(p => Array.isArray(p) ? `${p[0]}${p[1] ? ' ' + titleCase(p[1]) : ''}` : p).join(', '));
    }
  }

  const range = get('range.value');
  if (range) push('Range', `${range}${get('range.long') ? '/' + get('range.long') : ''} ${get('range.units') || 'ft'}`.trim());

  // Weapons, wands, rings and so on carry an `armor` field too (often 10 or 0),
  // so ask what the item is before believing it.
  if (isArmor5e(item)) {
    if (get('armor.value')) push('Armor Class', get('armor.value'));
    if (get('armor.dex') != null && get('type.value') !== 'shield') push('Max Dex', `+${get('armor.dex')}`);
  }

  push('Properties', dnd5eProperties(item));
  const weight = typeof get('weight') === 'object' ? get('weight.value') : get('weight');
  if (weight) push('Weight', `${weight} lb`);
  // dnd5e 6 items can carry several rarities ("Rarity Varies").
  const rarities = get('rarities');
  const rarityCount = (rarities instanceof Set) ? rarities.size : (Array.isArray(rarities) ? rarities.length : 0);
  push('Rarity', rarityCount > 1 ? 'Varies' : titleCase(itemRarity(item)));
  if (get('attunement')) push('Attunement', 'Required');
  return out;
}

/** Whether a D&D 5e item is worn armor or a shield. */
function isArmor5e(item) {
  if (item?.type !== 'equipment') return false;
  const type = item.system?.type?.value;
  // Some of the system's own magic armor (Elven Chain, Dwarven Plate) has no type set.
  if (!type) return Number(item.system?.armor?.value) > 0;
  const armorTypes = globalThis.CONFIG?.DND5E?.armorTypes
    ?? { light: true, medium: true, heavy: true, natural: true, shield: true };
  return type in armorTypes;
}

function dnd5eProperties(item) {
  const p = foundry.utils.getProperty(item, 'system.properties');
  let keys = [];
  if (p instanceof Set) keys = [...p];
  else if (Array.isArray(p)) keys = p;
  else if (p && typeof p === 'object') keys = Object.entries(p).filter(([, v]) => v === true).map(([k]) => k);
  if (!keys.length) return undefined;
  const labels = globalThis.CONFIG?.DND5E?.itemProperties ?? {};
  return keys.map(k => labels[k]?.label ?? titleCase(k)).join(', ');
}

// ── Pathfinder 2e / Starfinder 2e ────────────────────────────────────────────

function statsPf2e(item) {
  const { out, get, push } = reader(item);

  // Weapon damage: { dice, die: "d6", damageType }
  const die = get('damage.die');
  if (die) {
    const dtype = get('damage.damageType');
    push('Damage', `${get('damage.dice') ?? 1}${die}${dtype ? ' ' + titleCase(dtype) : ''}`);
  }
  if (get('range')) push('Range', `${get('range')} ft`);
  if (get('reload.value') !== undefined && get('reload.value') !== null && get('reload.value') !== '') push('Reload', get('reload.value'));

  // Armor / shield
  if (get('acBonus') != null) push('AC Bonus', get('acBonus') >= 0 ? `+${get('acBonus')}` : get('acBonus'));
  if (get('dexCap') != null) push('Dex Cap', `+${get('dexCap')}`);
  if (get('checkPenalty')) push('Check Penalty', get('checkPenalty'));
  if (get('speedPenalty')) push('Speed Penalty', get('speedPenalty'));
  if (get('hardness')) push('Hardness', get('hardness'));
  if (get('hp.max')) push('HP', get('hp.max'));

  push('Category', titleCase(get('category')));
  push('Group', titleCase(get('group')?.value ?? get('group')));

  const bulk = get('bulk.value');
  if (bulk != null) push('Bulk', bulk === 0 ? '—' : (bulk === 0.1 ? 'L' : bulk));
  if (get('level.value')) push('Level', get('level.value'));
  push('Rarity', titleCase(get('traits.rarity')));
  const traits = get('traits.value');
  if (Array.isArray(traits) && traits.length) push('Traits', traits.map(t => titleCase(t)).join(', '));
  return out;
}

// ── Fallout 2d20 ─────────────────────────────────────────────────────────────

function statsFallout(item) {
  const { out, get, push } = reader(item);

  // Weapon — damage and its nested ranked sub-objects live under `damage`.
  if (get('damage.rating') != null) push('Damage', `${get('damage.rating')} CD`);
  push('Damage Type', falloutFlags(get('damage.damageType')));
  push('Effects', falloutRanked(get('damage.damageEffect')));
  push('Qualities', falloutRanked(get('damage.weaponQuality')));
  push('Weapon Type', titleCase(get('weaponType')));
  if (get('fireRate')) push('Fire Rate', get('fireRate'));
  if (get('range')) push('Range', titleCase(typeof get('range') === 'object' ? get('range.value') : get('range')));
  if (get('ammo')) push('Ammo', typeof get('ammo') === 'object' ? get('ammo.value') : get('ammo'));
  if (get('ammoPerShot') && !get('melee')) push('Ammo / Shot', get('ammoPerShot'));

  // Armor / apparel — resistances and coverage (field shapes vary by version).
  const res = (...paths) => {
    for (const p of paths) { const v = get(p); if (v != null) return (typeof v === 'object' ? v.value : v); }
    return undefined;
  };
  const phys = res('resistance.physical', 'physicalRes.value', 'physical.value');
  const enrg = res('resistance.energy', 'energyRes.value', 'energy.value');
  const rad = res('resistance.radiation', 'radiationRes.value', 'radiation.value');
  if (phys != null) push('Physical DR', phys);
  if (enrg != null) push('Energy DR', enrg);
  if (rad != null) push('Radiation DR', rad);
  push('Covers', falloutFlags(get('location')));

  const weight = typeof get('weight') === 'object' ? get('weight.value') : get('weight');
  if (weight) push('Weight', `${weight} lbs`);
  push('Rarity', falloutRarity(get('rarity')));
  return out;
}

/** Boolean map → active keys: { physical:true, energy:false } → "Physical". */
function falloutFlags(obj) {
  if (!obj || typeof obj !== 'object') return obj ? titleCase(obj) : undefined;
  const on = Object.entries(obj).filter(([, v]) => v === true).map(([k]) => titleCase(k));
  return on.length ? on.join(', ') : undefined;
}

/** Ranked map → active entries: { piercing_x:{value:1}, inaccurate:{value:-2} } → "Piercing, Inaccurate -2". */
function falloutRanked(obj) {
  if (!obj || typeof obj !== 'object') return undefined;
  const out = [];
  for (const [key, v] of Object.entries(obj)) {
    const val = (v && typeof v === 'object') ? v.value : v;
    if (!val) continue; // 0 / null → quality not present
    const name = titleCase(key.replace(/_x$/, ''));
    out.push(val === 1 ? name : `${name} ${val}`);
  }
  return out.length ? out.join(', ') : undefined;
}

function falloutRarity(r) {
  if (r == null || r === '') return undefined;
  const labels = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
  return typeof r === 'number' ? (labels[r] ?? `Rarity ${r}`) : titleCase(r);
}

// ── Generic fallback ─────────────────────────────────────────────────────────

function statsGeneric(item) {
  const { out, get, push } = reader(item);
  const parts = get('damage.parts');
  if (Array.isArray(parts) && parts.length) push('Damage', parts.map(p => Array.isArray(p) ? p.filter(Boolean).join(' ') : p).join(', '));
  else if (get('damage.value')) push('Damage', `${get('damage.value')}${get('damage.type') ? ' ' + get('damage.type') : ''}`);
  else if (typeof get('damage') === 'string') push('Damage', get('damage'));
  push('Range', get('range.value') ?? (typeof get('range') === 'object' ? undefined : get('range')));
  push('Armor', get('armor.value') ?? get('ac.value') ?? get('acBonus'));
  const weight = typeof get('weight') === 'object' ? get('weight.value') : get('weight');
  if (weight) push('Weight', weight);
  push('Rarity', titleCase(get('rarity')));
  return out;
}

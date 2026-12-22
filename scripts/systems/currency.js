/**
 * The family's single currency engine.
 *
 * Prices flow through a "base unit" (the denomination with value 1 — gp for
 * D&D/PF, caps for Fallout, credits for SF2e). The engine reads a buyer's
 * total wealth in the smallest coin, adds/subtracts the transaction, and
 * redistributes greedily so change is made correctly across denominations.
 *
 * A system preset may override `getWealth` / `adjustWealth` for systems that
 * don't store coins as plain numbers (PF2e/SF2e keep coins as inventory items).
 *
 * The cp-based helpers at the bottom (toCP/fromCP/splitEqually/formatCoins)
 * preserve the Loot Roller's public math so it can migrate without behavior
 * changes.
 */

// ── Smallest-unit engine ─────────────────────────────────────────────────────

/** Smallest coin value (in base units) for a denomination list. */
export function smallestUnit(denoms) {
  return Math.min(...denoms.map(d => d.value));
}

/** Read an actor's total wealth, expressed in integer "smallest-coin" units. */
function readWealthSmall(actor, preset) {
  const unit = smallestUnit(preset.denominations);
  let total = 0;
  for (const d of preset.denominations) {
    const count = Number(foundry.utils.getProperty(actor, preset.path(d.key))) || 0;
    total += Math.round(count * (d.value / unit));
  }
  return total;
}

/** Denominations usable when making change (excludes e.g. electrum). */
function changeDenoms(preset) {
  const usable = preset.denominations.filter(d => d.change !== false);
  // Copy before sorting: never reorder the preset's own denomination list.
  return [...(usable.length ? usable : preset.denominations)].sort((a, b) => b.value - a.value);
}

/**
 * Split a base-unit amount into the fewest coins, largest denominations first
 * (skips non-change denominations like electrum). Returns { denomKey: count }.
 */
export function splitToCoins(preset, amountBase) {
  const unit = smallestUnit(preset.denominations);
  let remaining = Math.max(0, Math.round(amountBase / unit));
  const out = {};
  for (const d of changeDenoms(preset)) {
    const unitsPer = Math.round(d.value / unit);
    const count = Math.floor(remaining / unitsPer);
    remaining -= count * unitsPer;
    out[d.key] = count;
  }
  return out;
}

/**
 * Write a wealth total (in smallest-coin units) back, simplified into the
 * largest denominations (so 1.5 gp becomes 1 gp + 5 sp, not 150 cp).
 */
async function writeWealthSmall(actor, preset, totalSmall) {
  const coins = splitToCoins(preset, Math.max(0, Math.round(totalSmall)) * smallestUnit(preset.denominations));
  const update = {};
  // Zero out every denomination first, then set the simplified counts, so
  // leftover coins in skipped denominations (e.g. electrum) don't linger.
  for (const d of preset.denominations) update[preset.path(d.key)] = 0;
  for (const [key, count] of Object.entries(coins)) update[preset.path(key)] = count;
  await actor.update(update);
}

/** Default wealth getter — base units (may be fractional). */
export function defaultGetWealth(actor, preset) {
  return readWealthSmall(actor, preset) * smallestUnit(preset.denominations);
}

/**
 * Default wealth adjuster. `deltaBase` may be negative (a purchase).
 * Returns false (without writing) if the buyer can't cover the cost.
 */
export async function defaultAdjustWealth(actor, preset, deltaBase) {
  const unit = smallestUnit(preset.denominations);
  const deltaSmall = Math.round(deltaBase / unit);
  const current = readWealthSmall(actor, preset);
  const next = current + deltaSmall;
  if (next < 0) return false;
  await writeWealthSmall(actor, preset, next);
  return true;
}

/** Generic item base-price reader for numeric `price.value` systems. */
export function genericItemValue(item) {
  const sys = item.system ?? {};
  const candidates = [sys.price?.value, sys.price, sys.cost?.value, sys.cost];
  for (const c of candidates) {
    const n = Number(c);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

// ── Preset-aware public operations ───────────────────────────────────────────

/** Label of the base denomination (value === 1), e.g. "Gold". */
export function baseLabel(preset) {
  return (preset.denominations.find(d => d.value === 1) ?? preset.denominations[0]).label;
}

export function getItemBaseValue(preset, item) {
  return preset.getItemValue ? preset.getItemValue(item) : genericItemValue(item);
}

export function getWealth(preset, actor) {
  return preset.getWealth ? preset.getWealth(actor, preset) : defaultGetWealth(actor, preset);
}

/** Adjust wealth by `deltaBase` base units (negative = spend). Returns success. */
export function adjustWealth(preset, actor, deltaBase) {
  return preset.adjustWealth
    ? preset.adjustWealth(actor, preset, deltaBase)
    : defaultAdjustWealth(actor, preset, deltaBase);
}

// ── cp-based compatibility helpers (Loot Roller math) ────────────────────────

/** Standard 5e/PF2e conversion: 1 pp = 10 gp = 100 sp = 1000 cp (5e adds ep = 5 sp). */
export const DEFAULT_CONVERSION = { pp: 1000, gp: 100, ep: 50, sp: 10, cp: 1 };

/** Reduce a coin object to a single cp value. */
export function toCP(coins, rates = DEFAULT_CONVERSION) {
  return Object.entries(coins).reduce((total, [denom, amount]) =>
    total + (amount ?? 0) * (rates[denom] ?? 1), 0);
}

/**
 * Convert a raw cp total back to a coin object, largest denominations first.
 * Skips denominations that are not in the provided `denoms` list.
 */
export function fromCP(totalCP, denoms = ['pp', 'gp', 'sp', 'cp'], rates = DEFAULT_CONVERSION) {
  let remainder = Math.floor(totalCP);
  const result = {};
  for (const denom of denoms) {
    const rate = rates[denom] ?? 1;
    result[denom] = Math.floor(remainder / rate);
    remainder = remainder % rate;
  }
  return result;
}

/**
 * Equally split a coin object among `count` players.
 * Any remainder (from integer division) stays behind per denomination.
 */
export function splitEqually(coins, count) {
  if (count <= 0) return { perPlayer: {}, remainder: { ...coins } };
  const perPlayer = {};
  const remainder = {};
  for (const denom of Object.keys(coins)) {
    const amount = coins[denom] ?? 0;
    perPlayer[denom] = Math.floor(amount / count);
    remainder[denom] = amount % count;
  }
  return { perPlayer, remainder };
}

/** Format a coin object as a human-readable string ("12 gp, 4 sp"). */
export function formatCoins(coins) {
  if (!coins) return '0';
  if ('caps' in coins) {
    return coins.caps > 0 ? `${coins.caps} caps` : '0 caps';
  }
  if ('credits' in coins || 'upb' in coins) {
    const parts = [];
    if (coins.credits > 0) parts.push(`${coins.credits.toLocaleString()} Credits`);
    if (coins.upb > 0) parts.push(`${coins.upb.toLocaleString()} UPBs`);
    return parts.join(', ') || '0 Credits';
  }
  const order = ['pp', 'gp', 'ep', 'sp', 'cp'];
  return order
    .filter(d => coins[d] > 0)
    .map(d => `${coins[d]} ${d}`)
    .join(', ') || '0 gp';
}

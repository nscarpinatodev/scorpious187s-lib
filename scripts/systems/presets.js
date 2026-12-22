import {
  genericItemValue, defaultGetWealth, defaultAdjustWealth, splitToCoins,
} from './currency.js';

/**
 * Unified per-game-system catalog for the whole module family.
 *
 * One preset per Foundry system id, carrying every per-system fact the
 * modules used to duplicate:
 *   currency     denominations + actor read/write (Shop, Loot Roller, QT)
 *   xp           XP path + applier                (Quest Tracker)
 *   hp           HP value/max resolution          (Token Damage Effects)
 *   creatureType creature-type resolution         (Token Damage Effects, Token Library)
 *
 * A preset carries only what its system supports: `currency`, `xp`, `hp` and
 * `creatureType` are each null when unknown, so consumers filter on the facet
 * they need (see getSystemPresetList).
 *
 * Additional systems can be plugged in at runtime via registerSystemPreset()
 * — that keeps the Loot Roller's public "register your own system" promise.
 */

// ── Shared helpers ───────────────────────────────────────────────────────────

function resolveByPaths(actor, currentPath, maxPath) {
  if (!actor || !currentPath || !maxPath) return null;
  const value = Number(foundry.utils.getProperty(actor, currentPath));
  const max = Number(foundry.utils.getProperty(actor, maxPath));
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return null;
  return { value, max };
}

async function addByPath(actor, path, amount) {
  const current = foundry.utils.getProperty(actor, path) ?? 0;
  await actor.update({ [path]: current + amount });
}

// ── WFRP4e coins ─────────────────────────────────────────────────────────────
// WFRP4e has no purse field: coins are `money` items, each worth
// `system.coinValue.value` brass pennies apiece.

const coinCount = item => Number(item.system?.quantity?.value) || 0;
const coinWorth = item => Number(item.system?.coinValue?.value) || 0;
const wfrpMoney = actor => [...(actor?.items ?? [])].filter(i => i.type === 'money' && coinWorth(i) > 0);
const wfrpTotal = coins => coins.reduce((sum, i) => sum + coinCount(i) * coinWorth(i), 0);

/** The system's own name for a coin ("Gold Crown"), as its market code looks it up. */
const wfrpCoinName = denom => {
  const key = `NAME.${denom.key.toUpperCase()}`;
  const name = game.i18n.localize(key);
  return name === key ? denom.label : name;
};

/** Of the given coin items, the stack that holds a denomination: by worth, then by name. */
const wfrpStack = (coins, denom) => {
  const same = coins.filter(i => coinWorth(i) === denom.value);
  return same.find(i => i.name === wfrpCoinName(denom)) ?? same[0];
};

/** Item data for coins the actor has no stack of yet, from the system's compendium if it can. */
async function wfrpNewCoin(denom, count) {
  let source;
  try {
    source = (await game.wfrp4e?.utility?.allMoneyItems?.())?.find(i => coinWorth(i) === denom.value);
  } catch { /* no compendium to copy from */ }
  const { _id, ...data } = source ?? { name: wfrpCoinName(denom), type: 'money', system: {} };
  return {
    ...data,
    system: { ...data.system, quantity: { value: count }, coinValue: { value: denom.value } },
  };
}

/** Write coin counts: `counts` maps item id to quantity, `missing` is [denomination, count] pairs. */
async function wfrpWrite(actor, counts, missing) {
  const updates = [...counts].map(([_id, n]) => ({ _id, 'system.quantity.value': n }));
  const created = await Promise.all(missing.map(([denom, n]) => wfrpNewCoin(denom, n)));
  if (created.length) await actor.createEmbeddedDocuments('Item', created);
  if (updates.length) await actor.updateEmbeddedDocuments('Item', updates);
}

/** Add coins ({ gc, ss, bp }, negative to take away) to the actor's stacks. */
async function wfrpAddCoins(actor, preset, coins) {
  const money = wfrpMoney(actor);
  const counts = new Map();
  const missing = [];
  for (const denom of preset.currency?.denominations ?? preset.denominations) {
    const n = Number(coins[denom.key]) || 0;
    if (!n) continue;
    const stack = wfrpStack(money, denom);
    if (stack) counts.set(stack.id, coinCount(stack) + n);
    else missing.push([denom, n]);
  }
  await wfrpWrite(actor, counts, missing);
}

async function wfrpAdjustWealth(actor, preset, deltaBase) {
  const delta = Math.round(deltaBase);
  const coins = splitToCoins(preset, Math.abs(delta));
  if (delta >= 0) {
    await wfrpAddCoins(actor, preset, coins);
    return true;
  }
  const money = wfrpMoney(actor);
  if (wfrpTotal(money) < -delta) return false;

  // Pay with the exact coins when the actor has them, as the system does.
  const { denominations } = preset;
  const exact = denominations.every(d => {
    const stack = wfrpStack(money, d);
    return !coins[d.key] || (stack && coinCount(stack) >= coins[d.key]);
  });
  if (exact) {
    await wfrpAddCoins(actor, preset, Object.fromEntries(Object.entries(coins).map(([k, n]) => [k, -n])));
    return true;
  }

  // Otherwise make change. Homemade coins are only broken up if the rest won't do.
  const usual = money.filter(i => denominations.some(d => coinWorth(i) === d.value));
  const spent = wfrpTotal(usual) >= -delta ? usual : money;
  const change = splitToCoins(preset, Math.floor(wfrpTotal(spent) + delta));
  const counts = new Map(spent.map(i => [i.id, 0]));
  const missing = [];
  for (const d of denominations) {
    const stack = wfrpStack(spent, d);
    if (stack) counts.set(stack.id, change[d.key]);
    else if (change[d.key]) missing.push([d, change[d.key]]);
  }
  await wfrpWrite(actor, counts, missing);
  return true;
}

/** Default coin adder: increment each denomination's stored count. */
async function defaultApplyCoins(actor, preset, coins) {
  const update = {};
  for (const [key, amount] of Object.entries(coins)) {
    if (!amount) continue;
    const path = preset.currency.path(key);
    const current = Number(foundry.utils.getProperty(actor, path)) || 0;
    update[path] = current + amount;
  }
  if (Object.keys(update).length) await actor.update(update);
}

/** PF2e-style coin adder: coins are physical inventory items. */
async function inventoryApplyCoins(actor, preset, coins) {
  const filtered = Object.fromEntries(
    Object.entries(coins).filter(([, n]) => n));
  if (!Object.keys(filtered).length) return;
  if (typeof actor.inventory?.addCoins === 'function') {
    await actor.inventory.addCoins(filtered);
  } else {
    await defaultApplyCoins(actor, preset, filtered);
  }
}

/**
 * How many items a PF2e/SF2e price buys. Ammunition and the like are priced
 * per batch: { value: { sp: 1 }, per: 10 } is one silver for ten arrows.
 */
const pricePer = item => Math.max(1, Number(item.system?.price?.per) || 1);

const standardXP = {
  path: 'system.details.xp.value',
  apply: (actor, amount) => addByPath(actor, 'system.details.xp.value', amount),
};

const attributesHP = {
  changedPaths: ['system.attributes.hp.value', 'system.attributes.hp.max'],
  resolve: actor => resolveByPaths(actor, 'system.attributes.hp.value', 'system.attributes.hp.max'),
};

// ── The catalog ──────────────────────────────────────────────────────────────

export const SYSTEM_PRESETS = {
  custom: {
    id: 'custom',
    label: 'Custom / System Agnostic',
    currency: {
      denominations: [{ key: 'gp', label: 'Coins', value: 1 }],
      path: key => `system.currency.${key}`,
      getItemValue: genericItemValue,
    },
    xp: null,
    hp: null,
    creatureType: null,
  },

  dnd5e: {
    id: 'dnd5e',
    label: 'D&D 5th Edition',
    currency: {
      denominations: [
        { key: 'pp', label: 'Platinum', value: 10 },
        { key: 'gp', label: 'Gold',     value: 1 },
        // Electrum is counted if the player has it, but never used to make change.
        { key: 'ep', label: 'Electrum', value: 0.5, change: false },
        { key: 'sp', label: 'Silver',   value: 0.1 },
        { key: 'cp', label: 'Copper',   value: 0.01 },
      ],
      path: key => `system.currency.${key}`,
      getItemValue(item) {
        const price = item.system?.price;
        if (price && typeof price === 'object') {
          const denomValue = { pp: 10, gp: 1, ep: 0.5, sp: 0.1, cp: 0.01 }[price.denomination] ?? 1;
          return (Number(price.value) || 0) * denomValue;
        }
        return genericItemValue(item);
      },
    },
    xp: standardXP,
    hp: {
      changedPaths: ['system.attributes.hp.value', 'system.attributes.hp.max', 'system.attributes.hp.tempmax'],
      // effectiveMax includes temporary changes to the maximum (hp.tempmax), so a
      // creature whose maximum was lowered is not shown as wounded at full HP.
      resolve: actor =>
        resolveByPaths(actor, 'system.attributes.hp.value', 'system.attributes.hp.effectiveMax') ??
        resolveByPaths(actor, 'system.attributes.hp.value', 'system.attributes.hp.max'),
    },
    creatureType: actor => {
      if (actor.type === 'vehicle') return 'vehicle';
      const type = foundry.utils.getProperty(actor, 'system.details.type');
      if (typeof type === 'string') return type;
      // A "custom" type keeps its name in type.custom.
      return (type?.value === 'custom' ? type.custom : type?.value) || type?.custom || null;
    },
  },

  pf2e: {
    id: 'pf2e',
    label: 'Pathfinder 2e',
    currency: {
      denominations: [
        { key: 'pp', label: 'Platinum', value: 10 },
        { key: 'gp', label: 'Gold',     value: 1 },
        { key: 'sp', label: 'Silver',   value: 0.1 },
        { key: 'cp', label: 'Copper',   value: 0.01 },
      ],
      path: key => `system.currency.${key}.value`,
      getItemValue(item) {
        const coins = item.system?.price?.value;
        if (coins && typeof coins === 'object') {
          const v = { pp: 10, gp: 1, sp: 0.1, cp: 0.01 };
          const sum = Object.entries(coins).reduce((s, [k, n]) => s + (Number(n) || 0) * (v[k] ?? 0), 0);
          return sum / pricePer(item);
        }
        return genericItemValue(item);
      },
      // PF2e stores coins as inventory items; use the actor coin helpers when present.
      getWealth(actor, preset) {
        const coins = actor.inventory?.coins;
        if (coins) return (coins.copperValue ?? 0) / 100; // copperValue → gp
        return defaultGetWealth(actor, preset);
      },
      async adjustWealth(actor, preset, deltaBase) {
        const inv = actor.inventory;
        if (inv?.coins && typeof inv.addCoins === 'function' && typeof inv.removeCoins === 'function') {
          // Split into pp/gp/sp/cp instead of dumping the whole value into copper.
          const coinObj = splitToCoins(preset, Math.abs(deltaBase));
          if (deltaBase < 0) {
            const have = inv.coins.copperValue ?? 0;
            if (have < Math.round(Math.abs(deltaBase) * 100)) return false;
            await inv.removeCoins(coinObj); // removes by value, making change
          } else {
            await inv.addCoins(coinObj);
          }
          return true;
        }
        return defaultAdjustWealth(actor, preset, deltaBase);
      },
      applyCoins: inventoryApplyCoins,
    },
    xp: standardXP,
    hp: attributesHP,
    // Returns an array of trait strings; the consumer handles priority resolution.
    creatureType: actor =>
      foundry.utils.getProperty(actor, 'system.traits.value') ?? null,
  },

  sf2e: {
    id: 'sf2e',
    label: 'Starfinder 2e',
    currency: {
      // PF2e-based: currency is physical coin items managed via inventory.addCoins
      // with the keys { credits, upb }. 1 UPB ≈ 1 credit in value. No conversions.
      denominations: [
        { key: 'credits', label: 'Credits', value: 1 },
        { key: 'upb',     label: 'UPB',     value: 1, change: false },
      ],
      path: key => `system.currency.${key}`, // fallback only
      getItemValue(item) {
        const price = item.system?.price?.value;
        if (price && typeof price === 'object') {
          const credits = Number(price.credits) || 0;
          const upb = Number(price.upb) || 0;
          if (credits || upb) return (credits + upb) / pricePer(item);
          // Some SF2e content reuses PF2e coin keys (1 credit ≈ 1 gp).
          const v = { pp: 10, gp: 1, sp: 0.1, cp: 0.01 };
          const sum = Object.entries(price).reduce((s, [k, n]) => s + (Number(n) || 0) * (v[k] ?? 0), 0);
          if (sum) return sum / pricePer(item);
        }
        return genericItemValue(item);
      },
      getWealth(actor) {
        const c = actor.inventory?.coins;
        if (c) return (Number(c.credits) || 0) + (Number(c.upb) || 0);
        const cr  = Number(foundry.utils.getProperty(actor, 'system.currency.credits')) || 0;
        const upb = Number(foundry.utils.getProperty(actor, 'system.currency.upb')) || 0;
        return cr + upb;
      },
      async adjustWealth(actor, preset, deltaBase) {
        const inv = actor.inventory;
        if (inv && typeof inv.addCoins === 'function') {
          if (deltaBase >= 0) {
            await inv.addCoins({ credits: Math.round(deltaBase) }); // pay players in credits
            return true;
          }
          // Spending: draw from credits first, then UPB.
          const credits = Number(inv.coins?.credits) || 0;
          const upb = Number(inv.coins?.upb) || 0;
          const cost = Math.round(-deltaBase);
          if (credits + upb < cost) return false;
          if (typeof inv.removeCoins === 'function') {
            const fromCredits = Math.min(cost, credits);
            const fromUpb = cost - fromCredits;
            await inv.removeCoins({ credits: fromCredits, upb: fromUpb });
            return true;
          }
        }
        return defaultAdjustWealth(actor, preset, deltaBase);
      },
      applyCoins: inventoryApplyCoins,
    },
    xp: standardXP,
    hp: attributesHP,
    creatureType: actor =>
      foundry.utils.getProperty(actor, 'system.traits.value') ?? null,
  },

  sw5e: {
    id: 'sw5e',
    label: 'SW5e (Star Wars 5e)',
    currency: {
      denominations: [{ key: 'gc', label: 'Galactic Credits', value: 1 }],
      path: key => `system.currency.${key}`,
      getItemValue: genericItemValue,
    },
    xp: standardXP,
    hp: attributesHP,
    creatureType: actor =>
      foundry.utils.getProperty(actor, 'system.details.type.value') ?? null,
  },

  pf1: {
    id: 'pf1',
    label: 'Pathfinder 1e',
    currency: {
      denominations: [
        { key: 'pp', label: 'Platinum', value: 10 },
        { key: 'gp', label: 'Gold',     value: 1 },
        { key: 'sp', label: 'Silver',   value: 0.1 },
        { key: 'cp', label: 'Copper',   value: 0.01 },
      ],
      path: key => `system.currency.${key}`,
      getItemValue: genericItemValue,
    },
    xp: standardXP,
    hp: attributesHP,
    creatureType: actor =>
      foundry.utils.getProperty(actor, 'system.attributes.creatureType') ?? null,
  },

  wfrp4e: {
    id: 'wfrp4e',
    label: 'Warhammer Fantasy RPG 4e',
    currency: {
      denominations: [
        { key: 'gc', label: 'Gold Crowns',      value: 240 },
        { key: 'ss', label: 'Silver Shillings', value: 12 },
        { key: 'bp', label: 'Brass Pennies',    value: 1 },
      ],
      path: key => `system.currency.${key}`, // fallback only
      // Prices are { gc, ss, bp }, and add up: 1 gc 5 ss is 300 pennies.
      getItemValue(item) {
        const price = item.system?.price;
        if (price && typeof price === 'object' && ['gc', 'ss', 'bp'].some(k => k in price)) {
          return (Number(price.gc) || 0) * 240 + (Number(price.ss) || 0) * 12 + (Number(price.bp) || 0);
        }
        return genericItemValue(item);
      },
      getWealth: actor => wfrpTotal(wfrpMoney(actor)),
      adjustWealth: wfrpAdjustWealth,
      applyCoins: wfrpAddCoins,
    },
    xp: {
      path: 'system.details.experience.total',
      apply: (actor, amount) => addByPath(actor, 'system.details.experience.total', amount),
    },
    hp: null,
    creatureType: null,
  },

  fallout: {
    id: 'fallout',
    label: 'Fallout: The Roleplaying Game (2d20)',
    currency: {
      denominations: [{ key: 'caps', label: 'Caps', value: 1 }],
      path: key => `system.currency.${key}`,
      getItemValue: genericItemValue,
      async applyCoins(actor, preset, coins) {
        if (!coins.caps) return;
        const current = foundry.utils.getProperty(actor, 'system.currency.caps') ?? 0;
        await actor.update({ 'system.currency.caps': Math.round(current + coins.caps) });
      },
    },
    xp: {
      path: 'system.level.currentXP',
      apply: (actor, amount) => addByPath(actor, 'system.level.currentXP', amount),
    },
    hp: {
      changedPaths: ['system.health.value', 'system.health.max'],
      resolve: actor => resolveByPaths(actor, 'system.health.value', 'system.health.max'),
    },
    creatureType: actor => {
      // Robots and vehicles are machines, whatever their origin says.
      if (actor.type === 'robot' || actor.type === 'vehicle') return 'construct';

      const bodyType = foundry.utils.getProperty(actor, 'system.bodyType');
      if (bodyType === 'robot') return 'construct';

      const origin = foundry.utils.getProperty(actor, 'system.origin');
      if (origin && typeof origin === 'string') {
        const o = origin.toLowerCase();
        if (o.includes('robot') || o.includes('synth') || o.includes('android')) return 'construct';
        if (o.includes('alien'))                                                  return 'aberration';
        if (o.includes('ghoul'))                                                  return 'undead';
        if (o.includes('mammal') || o.includes('animal') || o.includes('insect')) return 'beast';
        if (o.includes('plant'))                                                  return 'plant';
        // "Mutated Human", "Human", "Vault Dweller", "Super Mutant" etc. → humanoid
      }
      if (bodyType === 'quadruped' || bodyType === 'flyingInsect') return 'beast';
      return 'humanoid';
    },
  },

  shadowrun5e: {
    id: 'shadowrun5e',
    label: 'Shadowrun 5e',
    currency: {
      denominations: [{ key: 'nuyen', label: 'Nuyen', value: 1 }],
      path: () => 'system.nuyen',
      // Gear costs `technology.cost`: { base, value }, or a plain number before
      // system version 0.38. `value` includes grades and other changes, but only
      // a live item keeps it current. Lifestyles have a plain `system.cost`.
      getItemValue(item) {
        const cost = item.system?.technology?.cost;
        if (cost === undefined || cost === null) return genericItemValue(item);
        if (typeof cost !== 'object') return Number(cost) || 0;
        return Number(item.toObject ? cost.value : cost.base) || 0;
      },
      async applyCoins(actor, preset, coins) {
        if (!coins.nuyen) return;
        await addByPath(actor, 'system.nuyen', coins.nuyen);
      },
    },
    xp: {
      path: 'system.karma.value',
      apply: (actor, amount) => addByPath(actor, 'system.karma.value', amount),
    },
    hp: null,
    creatureType: null,
  },

  // ── HP/creature-type-only systems (Token Damage Effects) ──────────────────

  dnd4e: {
    id: 'dnd4e',
    label: 'D&D 4e',
    currency: null,
    xp: null,
    hp: attributesHP,
    creatureType: actor =>
      foundry.utils.getProperty(actor, 'system.details.type.value') ??
      foundry.utils.getProperty(actor, 'system.details.type') ?? null,
  },

  // Keyed by the Foundry system id; 'dnd35e' is an alias.
  D35E: {
    id: 'D35E',
    label: 'D&D 3.5e',
    currency: null,
    xp: null,
    hp: attributesHP,
    // The D35E system keeps the creature type (undead, construct, magicalBeast,
    // ...) in attributes.creatureType; details.type holds only the subtypes
    // ("Evil, Extraplanar, Lawful"), or "None".
    creatureType: actor => {
      const type = foundry.utils.getProperty(actor, 'system.attributes.creatureType');
      if (typeof type !== 'string' || !type) return null;
      if (type !== 'outsider') return type;
      // Outsiders are told apart by alignment subtype: the good ones are
      // celestials, the evil ones fiends, and the rest (genies, mephits,
      // natives) are left untyped.
      const subtypes = String(foundry.utils.getProperty(actor, 'system.details.type') ?? '').toLowerCase();
      if (/\b(good|angel|archon|eladrin|guardinal)\b/.test(subtypes)) return 'celestial';
      if (/\bevil\b/.test(subtypes)) return 'fiend';
      return null;
    },
  },

  outgunned: {
    id: 'outgunned',
    label: 'Outgunned',
    currency: null,
    xp: null,
    hp: {
      // Outgunned counts damage up: grit.value is the number of Grit boxes
      // filled, out of grit.max. The system derives hp (max - filled) during
      // data preparation, but updates only ever write grit, so watch grit.
      changedPaths: ['system.grit.value', 'system.grit.max'],
      resolve: actor => {
        const filled = Number(foundry.utils.getProperty(actor, 'system.grit.value'));
        const max = Number(foundry.utils.getProperty(actor, 'system.grit.max'));
        if (!Number.isFinite(filled) || !Number.isFinite(max) || max <= 0) return null;
        return { value: Math.min(Math.max(max - filled, 0), max), max };
      },
    },
    creatureType: actor => {
      // Supporting characters can be animals, or anything named in species
      // (a drone, a robot dog); heroes and enemies are people.
      if (actor.type === 'support') {
        const species = String(foundry.utils.getProperty(actor, 'system.species') ?? '').toLowerCase();
        if (/\b(robot|android|drone|droid|machine|cyborg|bot)\b/.test(species)) return 'construct';
        if (foundry.utils.getProperty(actor, 'system.animal') === true) return 'beast';
      }
      return ['character', 'support', 'enemy'].includes(actor.type) ? 'humanoid' : null;
    },
  },

  deltagreen: {
    id: 'deltagreen',
    label: 'Delta Green',
    currency: null,
    xp: null,
    hp: {
      changedPaths: [
        'system.health.hp.value', 'system.health.hp.max',
        'system.statistics.health.value', 'system.statistics.health.max',
      ],
      resolve: actor =>
        resolveByPaths(actor, 'system.health.hp.value', 'system.health.hp.max') ??
        resolveByPaths(actor, 'system.statistics.health.value', 'system.statistics.health.max'),
    },
    creatureType: null, // Delta Green is human-focused; no creature type field
  },

  dcc: {
    id: 'dcc',
    label: 'Dungeon Crawl Classics',
    currency: null,
    xp: null,
    hp: {
      changedPaths: ['system.attributes.hp.value', 'system.attributes.hp.max', 'system.attributes.hp'],
      resolve: actor => {
        const nested = resolveByPaths(actor, 'system.attributes.hp.value', 'system.attributes.hp.max');
        if (nested) return nested;
        const hp = foundry.utils.getProperty(actor, 'system.attributes.hp');
        if (hp && Number.isFinite(Number(hp.value)) && Number.isFinite(Number(hp.max))) {
          return { value: Number(hp.value), max: Number(hp.max) };
        }
        return null;
      },
    },
    creatureType: null,
  },

  shadowdark: {
    id: 'shadowdark',
    label: 'Shadowdark',
    currency: null,
    xp: null,
    hp: {
      changedPaths: ['system.attributes.hp.value', 'system.attributes.hp.max', 'system.hp.value', 'system.hp.max'],
      resolve: actor =>
        resolveByPaths(actor, 'system.attributes.hp.value', 'system.attributes.hp.max') ??
        resolveByPaths(actor, 'system.hp.value', 'system.hp.max'),
    },
    creatureType: null,
  },

  'black-flag': {
    id: 'black-flag',
    label: 'Tales of the Valiant / Black Flag',
    currency: null,
    xp: null,
    hp: attributesHP,
    creatureType: actor =>
      foundry.utils.getProperty(actor, 'system.details.type.value') ?? null,
  },
};

/** Legacy/alternate keys that map onto a catalog entry. */
const SYSTEM_ALIASES = {
  pf1e: 'pf1',
  blackflag: 'black-flag',
  dnd35e: 'D35E',
};

// ── Detection ────────────────────────────────────────────────────────────────

/** Starfinder 2e ships under several id slugs; SF1e ('sfrpg') is excluded. */
const SF2E_IDS = new Set(['sf2e', 'starfinder2e', 'starfinder-2e', 'starfinder2', 'starfinderv2']);

/** True when the active world runs a Starfinder 2e system (not SF1e). */
export function isStarfinder2e() {
  const id = game.system?.id ?? '';
  if (id === 'sfrpg') return false;
  if (SF2E_IDS.has(id)) return true;
  const title = game.system?.title ?? '';
  return /starfinder/i.test(title) && /(2e|second|v2|two)/i.test(title);
}

/** Resolve the active world's system to a catalog key ('custom' if unknown). */
export function detectSystemId() {
  const id = game.system?.id ?? '';
  if (SYSTEM_PRESETS[id]) return id;
  if (SYSTEM_ALIASES[id]) return SYSTEM_ALIASES[id];
  if (id === 'sfrpg') return 'custom'; // Starfinder 1e — different model
  if (isStarfinder2e()) return 'sf2e';
  return 'custom';
}

// ── Access & extension ───────────────────────────────────────────────────────

export function getSystemPreset(id = detectSystemId()) {
  return SYSTEM_PRESETS[id] ?? SYSTEM_PRESETS[SYSTEM_ALIASES[id]] ?? SYSTEM_PRESETS.custom;
}

/**
 * List presets as { id, label }.
 * @param {(preset: object) => boolean} [filter] Keep only matching presets,
 *   e.g. `p => p.currency` for a currency picker or `p => p.hp` for an HP one.
 */
export function getSystemPresetList(filter) {
  const presets = Object.values(SYSTEM_PRESETS);
  return (filter ? presets.filter(filter) : presets).map(p => ({ id: p.id, label: p.label }));
}

/**
 * Plugin API: register (or extend) a system preset at runtime.
 * Merges onto any existing entry so a plugin can add just `hp` or `currency`.
 */
export function registerSystemPreset(preset) {
  if (!preset?.id) {
    console.error('scorpious187s-lib | registerSystemPreset: preset missing id');
    return;
  }
  SYSTEM_PRESETS[preset.id] = { ...SYSTEM_PRESETS[preset.id], ...preset };
  console.log(`scorpious187s-lib | Registered system preset: ${preset.id}`);
}

/** Add a coin object to an actor using the preset's writer. */
export async function applyCoins(actor, coins, preset = getSystemPreset()) {
  if (!actor || !preset.currency) return;
  const writer = preset.currency.applyCoins ?? defaultApplyCoins;
  await writer(actor, preset, coins);
}

/** Award XP to an actor when the system supports it. */
export async function applyXP(actor, amount, preset = getSystemPreset()) {
  if (!actor || !preset.xp || !amount) return;
  await preset.xp.apply(actor, amount);
}

/** Resolve {value, max} HP for an actor, or null. */
export function resolveHP(actor, preset = getSystemPreset()) {
  return preset.hp?.resolve?.(actor) ?? null;
}

/** Resolve the creature type (string or trait array), or null. */
export function resolveCreatureType(actor, preset = getSystemPreset()) {
  return preset.creatureType?.(actor) ?? null;
}

import { ITEMS } from "./data/items.js";

export function createHero() {
  return {
    name: "Heroi",
    level: 1,
    xp: 0,
    gold: 0,
    base: { hpMax: 70, mpMax: 24, atk: 12, def: 6, spd: 8, lck: 4 },
    hp: 70,
    mp: 24,
    equipment: { weapon: null, armor: null, accessory: null },
    inventory: [
      { id: "hp_potion", qty: 3 },
      { id: "mp_potion", qty: 3 }
    ]
  };
}

export function xpNeeded(level) {
  return Math.floor(50 * Math.pow(level, 1.5));
}

export function getStats(hero) {
  const stats = { ...hero.base };
  for (const itemId of Object.values(hero.equipment)) {
    if (!itemId) continue;
    const item = ITEMS[itemId];
    for (const [key, value] of Object.entries(item.stats || {})) {
      stats[key] = (stats[key] || 0) + value;
    }
  }
  return stats;
}

export function createEnemy(template, isBoss = false) {
  return {
    ...template,
    isBoss,
    hpMax: template.hp,
    mpMax: template.mp,
    turn: 0,
    atkBonus: 0
  };
}

export function levelUp(hero, rng) {
  const messages = [];
  while (hero.xp >= xpNeeded(hero.level)) {
    hero.xp -= xpNeeded(hero.level);
    hero.level += 1;
    hero.base.hpMax += 8;
    hero.base.mpMax += 4;
    hero.base.atk += 2;
    hero.base.def += 2;
    hero.base.spd += 1;
    hero.base.lck += 1;
    const keys = ["hpMax", "mpMax", "atk", "def", "spd", "lck"];
    const rolls = rng() > 0.5 ? 2 : 1;
    for (let i = 0; i < rolls; i += 1) {
      const key = keys[Math.floor(rng() * keys.length)];
      hero.base[key] += key.endsWith("Max") ? 4 : 1;
    }
    const stats = getStats(hero);
    hero.hp = stats.hpMax;
    hero.mp = stats.mpMax;
    messages.push(`Level ${hero.level}! HP e MP restaurados.`);
  }
  return messages;
}

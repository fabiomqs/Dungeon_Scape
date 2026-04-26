import { ITEMS } from "./data/items.js";
import { clamp } from "./utils.js";
import { getStats } from "./entities.js";

export const INVENTORY_LIMIT = 20;

export function addItem(hero, id, qty = 1) {
  const item = ITEMS[id];
  if (!item) return false;
  const existing = hero.inventory.find((entry) => entry.id === id);
  if (item.stackable && existing) {
    existing.qty += qty;
    return true;
  }
  const slotsUsed = hero.inventory.length;
  if (slotsUsed >= INVENTORY_LIMIT) return false;
  hero.inventory.push({ id, qty });
  return true;
}

export function removeItem(hero, id, qty = 1) {
  const entry = hero.inventory.find((slot) => slot.id === id);
  if (!entry || entry.qty < qty) return false;
  entry.qty -= qty;
  if (entry.qty <= 0) hero.inventory = hero.inventory.filter((slot) => slot !== entry);
  return true;
}

export function useItem(app, id) {
  const hero = app.hero;
  const item = ITEMS[id];
  if (!item) return "Item desconhecido.";
  if (item.type === "equipment") {
    hero.equipment[item.slot] = id;
    return `${item.name} equipado.`;
  }
  if (item.type !== "consumable") return "Este item nao pode ser usado agora.";
  const stats = getStats(hero);
  if (item.use?.hp) hero.hp = clamp(hero.hp + potionPower(hero, "hp"), 0, stats.hpMax);
  if (item.use?.mp) hero.mp = clamp(hero.mp + potionPower(hero, "mp"), 0, stats.mpMax);
  if (item.use?.retreat) {
    hero.hp = 1;
    app.player.x = app.dungeon.start.x;
    app.player.y = app.dungeon.start.y;
  }
  removeItem(hero, id, 1);
  return `${item.name} usado.`;
}

export function potionPower(hero, kind) {
  const levelBonus = Math.max(0, hero.level - 1);
  return kind === "hp" ? 35 + levelBonus * 5 : 18 + levelBonus * 3;
}

export function inventoryLabel(entry) {
  const item = ITEMS[entry.id];
  if (!item) return entry.id;
  return item.stackable ? `${item.name} x${entry.qty}` : item.name;
}

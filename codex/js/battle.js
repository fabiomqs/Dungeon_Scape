import { ITEMS } from "./data/items.js";
import { addItem, potionPower, removeItem } from "./inventory.js";
import { createEnemy, getStats, levelUp } from "./entities.js";
import { clearSave, saveGame } from "./save.js";
import { clamp, randInt } from "./utils.js";
import { removeEntity } from "./dungeon.js";

export function startBattle(app, entity) {
  app.battle = {
    sourceId: entity.id,
    enemy: createEnemy(entity.template, entity.kind === "boss"),
    log: [`${entity.template.name} apareceu!`],
    busy: false
  };
  app.setMode("BATTLE");
}

export function performBattleAction(app, action) {
  if (!app.battle || app.battle.busy) return;
  const heroStats = getStats(app.hero);
  const enemy = app.battle.enemy;
  const heroFirst = heroStats.spd >= enemy.spd;
  const queue = heroFirst ? ["hero", "enemy"] : ["enemy", "hero"];

  if (action === "flee") {
    const chance = clamp(heroStats.spd / Math.max(1, enemy.spd) * 0.45, 0.15, 0.85);
    if (app.rng() < chance) {
      app.battle.log.push("Voce fugiu.");
      app.setMode("EXPLORATION");
      return;
    }
    app.battle.log.push("A fuga falhou.");
    enemyTurn(app);
    return finishRound(app);
  }

  if (action === "item_hp" || action === "item_mp") {
    const itemId = action === "item_hp" ? "hp_potion" : "mp_potion";
    const entry = app.hero.inventory.find((slot) => slot.id === itemId);
    if (!entry || entry.qty <= 0) {
      app.battle.log.push(`Voce nao tem ${ITEMS[itemId].name}.`);
      return;
    }
    useBattleItem(app, itemId);
    enemyTurn(app);
    return finishRound(app);
  }

  for (const actor of queue) {
    if (actor === "hero") heroTurn(app, action);
    if (actor === "enemy" && enemy.hp > 0) enemyTurn(app);
    if (app.hero.hp <= 0 || enemy.hp <= 0) break;
  }
  finishRound(app);
}

function heroTurn(app, action) {
  const heroStats = getStats(app.hero);
  const enemy = app.battle.enemy;
  if (action === "skill") {
    if (app.hero.mp < 6) {
      app.battle.log.push("MP insuficiente.");
      return;
    }
    app.hero.mp -= 6;
    const dmg = damage(app, heroStats.atk + 8, enemy.def);
    enemy.hp -= dmg;
    app.battle.log.push(`Golpe arcano causa ${dmg}.`);
    return;
  }
  let dmg = damage(app, heroStats.atk, enemy.def);
  if (app.rng() < heroStats.lck / 100) {
    dmg *= 2;
    app.battle.log.push("Critico!");
  }
  enemy.hp -= dmg;
  app.battle.log.push(`Voce causa ${dmg}.`);
}

function enemyTurn(app) {
  const enemy = app.battle.enemy;
  const heroStats = getStats(app.hero);
  enemy.turn += 1;
  if (enemy.isBoss) bossMechanic(app);
  const dmg = damage(app, enemy.atk + (enemy.atkBonus || 0), heroStats.def);
  app.hero.hp -= dmg;
  app.battle.log.push(`${enemy.name} causa ${dmg}.`);
}

function bossMechanic(app) {
  const enemy = app.battle.enemy;
  if (enemy.mechanic === "regen" && enemy.turn % 3 === 0) {
    enemy.hp = clamp(enemy.hp + 12, 0, enemy.hpMax);
    app.battle.log.push("O chefe se recompõe.");
  }
  if (enemy.mechanic === "buff" && enemy.turn % 2 === 0) {
    enemy.atkBonus += 2;
    app.battle.log.push("A espada amaldiçoada brilha.");
  }
  if (enemy.mechanic === "burn") {
    app.hero.hp -= 3;
    app.battle.log.push("Chamas queimam por 3.");
  }
  if (enemy.mechanic === "finale" && enemy.hp < enemy.hpMax * 0.35) {
    enemy.atkBonus = Math.max(enemy.atkBonus, 8);
    app.battle.log.push("O Selador rompe o selo final.");
  }
}

function useBattleItem(app, id) {
  const item = ITEMS[id];
  const heroStats = getStats(app.hero);
  if (item.use?.hp) app.hero.hp = clamp(app.hero.hp + potionPower(app.hero, "hp"), 0, heroStats.hpMax);
  if (item.use?.mp) app.hero.mp = clamp(app.hero.mp + potionPower(app.hero, "mp"), 0, heroStats.mpMax);
  removeItem(app.hero, id, 1);
  app.battle.log.push(`${item.name} usado.`);
}

function finishRound(app) {
  const enemy = app.battle.enemy;
  if (app.hero.hp <= 0) {
    clearSave();
    app.setMode("GAME_OVER");
    return;
  }
  if (enemy.hp <= 0) {
    winBattle(app);
    return;
  }
}

function winBattle(app) {
  const enemy = app.battle.enemy;
  const gold = randInt(app.rng, enemy.gold[0], enemy.gold[1]);
  app.hero.xp += enemy.xp;
  app.hero.gold += gold;
  app.runStats.kills += 1;
  app.battle.log.push(`${enemy.name} caiu. +${enemy.xp} XP, +${gold} ouro.`);
  if (enemy.drops?.length && app.rng() < 0.35 + getStats(app.hero).lck / 100) {
    const drop = enemy.drops[Math.floor(app.rng() * enemy.drops.length)];
    if (addItem(app.hero, drop, 1)) app.battle.log.push(`${ITEMS[drop].name} obtido.`);
  }
  if (enemy.isBoss) {
    addItem(app.hero, enemy.seal, 1);
    addItem(app.hero, enemy.drop, 1);
    app.dungeon.bossUnlocked = true;
    app.battle.log.push("A escada responde ao artefato do chefe.");
  }
  for (const message of levelUp(app.hero, app.rng)) app.battle.log.push(message);
  removeEntity(app.dungeon, app.battle.sourceId);
  saveGame(app);
  app.setMode("EXPLORATION");
}

function damage(app, atk, def) {
  return Math.max(1, atk - def + randInt(app.rng, -2, 2));
}

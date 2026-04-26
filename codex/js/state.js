import { createDungeon, entityAt, isWalkable } from "./dungeon.js";
import { createHero, getStats } from "./entities.js";
import { updateVisibility } from "./fogOfWar.js";
import { addItem, useItem } from "./inventory.js";
import { FLOOR_INTROS } from "./data/dialogues.js";
import { ITEMS } from "./data/items.js";
import { startBattle } from "./battle.js";
import { clearOverlay, renderHud, showEnd, showInventory, showMessage, showTitle } from "./ui.js";
import { clearSave, loadGame, saveGame } from "./save.js";
import { mulberry32 } from "./utils.js";

export function createApp(nodes) {
  const app = {
    nodes,
    mode: "TITLE",
    seed: 0,
    rng: Math.random,
    floor: 1,
    hero: null,
    player: null,
    dungeon: null,
    floors: {},
    storage: [],
    battle: null,
    message: "",
    runStats: { kills: 0 },
    setMode(mode) {
      this.mode = mode;
      if (mode === "TITLE") showTitle(this);
      if (mode === "EXPLORATION") clearOverlay(this);
      if (mode === "MENU") showInventory(this);
      if (mode === "GAME_OVER") showEnd(this, false);
      if (mode === "VICTORY") showEnd(this, true);
      renderHud(this);
    },
    newGame,
    continueGame,
    move,
    interact,
    useInventoryItem
  };
  return app;
}

function newGame() {
  this.seed = Math.floor(Math.random() * 1_000_000_000);
  this.rng = mulberry32(this.seed);
  this.floor = 1;
  this.floors = {};
  this.storage = [];
  this.hero = createHero();
  this.runStats = { kills: 0 };
  enterFloor(this, 1, false);
}

function continueGame() {
  const save = loadGame();
  if (!save) return;
  this.hero = save.hero;
  this.player = save.player;
  this.floor = save.floor;
  this.seed = save.seed;
  this.rng = mulberry32(this.seed + this.floor);
  this.dungeon = save.dungeon;
  this.floors = save.floors || {};
  this.floors[this.floor] = this.dungeon;
  this.storage = save.storage || [];
  this.runStats = save.stats || { kills: 0 };
  updateVisibility(this.dungeon, this.player, visionRadius(this));
  showMessage(this, "Run carregada.");
  this.setMode("EXPLORATION");
}

function enterFloor(app, floor, autosave, arrival) {
  if (app.dungeon) app.floors[app.floor] = app.dungeon;
  app.floor = floor;
  app.rng = mulberry32(app.seed + floor * 17);
  app.dungeon = app.floors[floor] || createDungeon(floor, app.seed);
  app.floors[floor] = app.dungeon;
  app.player = arrival === "fromBelow" && app.dungeon.stairs ? { ...app.dungeon.stairs } : { ...app.dungeon.start };
  updateVisibility(app.dungeon, app.player, visionRadius(app));
  showMessage(app, FLOOR_INTROS[floor]);
  app.setMode("EXPLORATION");
  if (autosave) saveGame(app);
}

function move(dx, dy) {
  if (this.mode !== "EXPLORATION") return;
  const nx = this.player.x + dx;
  const ny = this.player.y + dy;
  if (!isWalkable(this.dungeon, nx, ny)) {
    showMessage(this, "Uma parede bloqueia o caminho.");
    return;
  }
  const entity = entityAt(this.dungeon, nx, ny);
  if (entity?.kind === "enemy" || entity?.kind === "boss") {
    startBattle(this, entity);
    return;
  }
  this.player.x = nx;
  this.player.y = ny;
  handleTile(this);
  updateVisibility(this.dungeon, this.player, visionRadius(this));
  renderHud(this);
}

function interact() {
  if (this.mode !== "EXPLORATION") return;
  const entity = entityAt(this.dungeon, this.player.x, this.player.y);
  if (!entity) {
    showMessage(this, "Nada para interagir aqui.");
    return;
  }
  if (entity.kind === "chest") openChest(this, entity);
  if (entity.kind === "shrine") {
    restoreAtShrine(this);
    saveGame(this);
    renderHud(this);
    showMessage(this, "Santuario: HP/MP restaurados e pocoes repostas.");
  }
}

function restoreAtShrine(app) {
  const stats = getStats(app.hero);
  app.hero.hp = stats.hpMax;
  app.hero.mp = stats.mpMax;
  refillPotion(app, "hp_potion", 3);
  refillPotion(app, "mp_potion", 3);
}

function refillPotion(app, id, targetQty) {
  const entry = app.hero.inventory.find((slot) => slot.id === id);
  if (entry) {
    entry.qty = Math.max(entry.qty, targetQty);
    return;
  }
  addItem(app.hero, id, targetQty);
}

function openChest(app, chest) {
  if (chest.opened) {
    showMessage(app, "O bau esta vazio.");
    return;
  }
  chest.opened = true;
  if (chest.trapped) {
    const damage = 8 + app.floor * 4;
    app.hero.hp -= damage;
    if (app.hero.hp <= 0) {
      clearSave();
      app.setMode("GAME_OVER");
      return;
    }
    showMessage(app, `Armadilha! Voce perde ${damage} HP.`);
  }
  if (addItem(app.hero, chest.loot, 1)) {
    showMessage(app, `Bau aberto: ${ITEMS[chest.loot].name}.`);
  } else {
    showMessage(app, "Inventario cheio. O loot ficou no bau.");
    chest.opened = false;
  }
  renderHud(app);
}

function handleTile(app) {
  const tile = app.dungeon.tiles[app.player.y][app.player.x];
  if (tile === "lava") {
    app.hero.hp -= 5;
    showMessage(app, "O magma queima seus pes.");
    if (app.hero.hp <= 0) {
      clearSave();
      app.setMode("GAME_OVER");
    }
  }
  if (tile === "stairs") {
    if (!app.dungeon.bossUnlocked) {
      showMessage(app, "A escada esta selada pelo chefe deste andar.");
      return;
    }
    if (app.floor === 4) {
      clearSave();
      app.setMode("VICTORY");
      return;
    }
    enterFloor(app, app.floor + 1, false, "fromAbove");
  }
  if (tile === "stairs_up" && app.floor > 1) {
    enterFloor(app, app.floor - 1, false, "fromBelow");
  }
}

function useInventoryItem(id) {
  const message = useItem(this, id);
  showMessage(this, message);
  renderHud(this);
  if (this.mode === "MENU") showInventory(this);
}

function visionRadius(app) {
  if (app.floor === 4) return 1;
  return getStats(app.hero).lck > 12 ? 3 : 2;
}

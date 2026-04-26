(function () {
  "use strict";

  const CONFIG = window.DUNGEON_ESCAPE_CONFIG || {};
  const HOLD_THRESHOLD_MS = Number.isFinite(CONFIG.autoWalkHoldThresholdMs) ? CONFIG.autoWalkHoldThresholdMs : 500;
  const STEP_INTERVAL_MS = Number.isFinite(CONFIG.autoWalkStepIntervalMs) ? CONFIG.autoWalkStepIntervalMs : 180;
  const HARD_XP_MULTIPLIER = Number.isFinite(CONFIG.DIFFICULTY_HARD_XP_MULTIPLIER) ? CONFIG.DIFFICULTY_HARD_XP_MULTIPLIER : (Number.isFinite(CONFIG.difficultyHardXpMultiplier) ? CONFIG.difficultyHardXpMultiplier : 0.35);
  const RESPAWN_DECAY_TABLE = Array.isArray(CONFIG.RESPAWN_DECAY_TABLE) && CONFIG.RESPAWN_DECAY_TABLE.length ? CONFIG.RESPAWN_DECAY_TABLE : (Array.isArray(CONFIG.respawnDecayTable) && CONFIG.respawnDecayTable.length ? CONFIG.respawnDecayTable : [1, 0.5, 0.25, 0.1]);
  const DECAY_APPLIES_TO_DROPS = CONFIG.DECAY_APPLIES_TO_DROPS !== false && CONFIG.decayAppliesToDrops !== false;
  const DECAY_APPLIES_TO_GOLD = CONFIG.DECAY_APPLIES_TO_GOLD !== false && CONFIG.decayAppliesToGold !== false;
  const SIGNAL_DURATION_MS = Number.isFinite(CONFIG.SIGNAL_DURATION_MS) ? CONFIG.SIGNAL_DURATION_MS : 3000;
  const SIGNAL_PULSE_PERIOD_MS = Number.isFinite(CONFIG.SIGNAL_PULSE_PERIOD_MS) ? CONFIG.SIGNAL_PULSE_PERIOD_MS : 700;
  const SIGNAL_HALO_PERIOD_MS = Number.isFinite(CONFIG.SIGNAL_HALO_PERIOD_MS) ? CONFIG.SIGNAL_HALO_PERIOD_MS : 1200;
  const SIGNAL_ENTRY_DURATION_MS = Number.isFinite(CONFIG.SIGNAL_ENTRY_DURATION_MS) ? CONFIG.SIGNAL_ENTRY_DURATION_MS : 200;
  const SIGNAL_EXIT_DURATION_MS = Number.isFinite(CONFIG.SIGNAL_EXIT_DURATION_MS) ? CONFIG.SIGNAL_EXIT_DURATION_MS : 150;
  const SAVE_KEY = "dungeon_escape_save_v1";
  const DEV_SAVE_KEY = "dungeon_escape_dev_save_v1";
  const INVENTORY_CAPACITY = 20;
  const INVENTORY_OVERLOAD_CAPACITY = 24;
  const STORAGE_CAPACITY = 40;
  const STACK_MAX = 99;
  const WORLD_SIZE = 60;
  const VIEWPORT_SIZE = 20;
  const CAMERA_DEAD_ZONE_MARGIN = 2;
  const TILE = 32;
  const THERON = {
    skin: "#c99d7e",
    skinShadow: "#8e6442",
    hair: "#a04020",
    hairShadow: "#6b2510",
    eyes: "#f2c94c",
    tunic: "#2b5f75",
    leather: "#3e2a1c",
    metal: "#c0a060",
    outline: "#0a0a0a",
    rune: "#7ec8ff",
    scar: "#e8b8a8"
  };

  const COMMON_ENEMY_COUNT = { 1: 24, 2: 30, 3: 36, 4: 42 };
  const DIFFICULTIES = {
    easy: { id: "easy", name: "Facil", short: "F", color: "#f0f0f4", xp: 1.25, gold: 1.2, outgoing: 1.15, incoming: 0.75 },
    normal: { id: "normal", name: "Normal", short: "N", color: "#f2c94c", xp: 1, gold: 1, outgoing: 1, incoming: 1 },
    hard: { id: "hard", name: "Dificil", short: "D", color: "#a82020", xp: HARD_XP_MULTIPLIER, gold: 0.7, outgoing: 0.75, incoming: 1.5 }
  };

  const ITEMS = {
    hp_potion: { id: "hp_potion", name: "Pocao de Vida", type: "consumable", stackable: true, use: { hp: 25 } },
    mp_potion: { id: "mp_potion", name: "Pocao de Mana", type: "consumable", stackable: true, use: { mp: 15 } },
    hp_potion_mid: { id: "hp_potion_mid", name: "Pocao Media de Vida", type: "consumable", stackable: true, use: { hp: 60 } },
    mp_potion_mid: { id: "mp_potion_mid", name: "Pocao Media de Mana", type: "consumable", stackable: true, use: { mp: 35 } },
    hp_potion_big: { id: "hp_potion_big", name: "Pocao Grande de Vida", type: "consumable", stackable: true, use: { hp: 120 } },
    mp_potion_big: { id: "mp_potion_big", name: "Pocao Grande de Mana", type: "consumable", stackable: true, use: { mp: 80 } },
    antidote: { id: "antidote", name: "Antidoto", type: "consumable", stackable: true, use: { antidote: true } },
    safe_retreat: { id: "safe_retreat", name: "Retirada Segura", type: "consumable", stackable: true, use: { retreat: true } },
    iron_sword: { id: "iron_sword", name: "Espada de Ferro", type: "equipment", slot: "weapon", stats: { atk: 4 } },
    steel_sword: { id: "steel_sword", name: "Lamina de Aco", type: "equipment", slot: "weapon", stats: { atk: 8, spd: 1 } },
    ember_blade: { id: "ember_blade", name: "Lamina de Brasa", type: "equipment", slot: "weapon", stats: { atk: 13, lck: 2 } },
    dawn_edge: { id: "dawn_edge", name: "Gume da Aurora", type: "equipment", slot: "weapon", stats: { atk: 18, spd: 3 } },
    knight_armor: { id: "knight_armor", name: "Armadura Gasta", type: "equipment", slot: "armor", stats: { def: 4, hpMax: 10 } },
    bone_armor: { id: "bone_armor", name: "Cota de Ossos", type: "equipment", slot: "armor", stats: { def: 8, hpMax: 18 } },
    dragon_armor: { id: "dragon_armor", name: "Malha Draconica", type: "equipment", slot: "armor", stats: { def: 13, hpMax: 30, mpMax: 8 } },
    sanctum_plate: { id: "sanctum_plate", name: "Placa do Santuario", type: "equipment", slot: "armor", stats: { def: 17, hpMax: 42, lck: 2 } },
    luck_charm: { id: "luck_charm", name: "Amuleto de Sorte", type: "equipment", slot: "accessory", stats: { lck: 4, spd: 1 } },
    ember_ring: { id: "ember_ring", name: "Anel de Brasa", type: "equipment", slot: "accessory", stats: { atk: 4, mpMax: 10 } },
    frost_relic: { id: "frost_relic", name: "Reliquia Gelida", type: "equipment", slot: "accessory", stats: { def: 4, lck: 8, mpMax: 16 } },
    recovery_ring: { id: "recovery_ring", name: "Anel da Recuperacao", type: "equipment", slot: "accessory", rarity: "elite", passive: "Pocoes de HP +25%", stats: { hpMax: 5, def: 1 } },
    alchemy_belt: { id: "alchemy_belt", name: "Cinto Alquimico", type: "equipment", slot: "accessory", rarity: "elite", passive: "Pocoes de MP +25%", stats: { mpMax: 5, spd: 1 } },
    recovery_ring_reforged: { id: "recovery_ring_reforged", name: "Anel da Recuperacao Reforjado", type: "equipment", slot: "accessory", rarity: "special", passive: "Pocoes de HP +40%; cura 1 HP/turno em batalha", stats: { hpMax: 8, def: 2 } },
    alchemy_belt_reforged: { id: "alchemy_belt_reforged", name: "Cinto Alquimico Reforjado", type: "equipment", slot: "accessory", rarity: "special", passive: "Pocoes de MP +40%; regenera 1 MP/turno em batalha", stats: { mpMax: 8, spd: 2 } },
    slime_crown: { id: "slime_crown", name: "Coroa Viva do Slime Rei", type: "equipment", slot: "accessory", rarity: "legendary", stats: { hpMax: 28, lck: 6 } },
    fallen_oath: { id: "fallen_oath", name: "Juramento do Cavaleiro", type: "equipment", slot: "weapon", rarity: "legendary", stats: { atk: 14, def: 4 } },
    dragon_heart: { id: "dragon_heart", name: "Coracao do Dragao", type: "equipment", slot: "armor", rarity: "legendary", stats: { hpMax: 50, def: 15, atk: 5 } },
    sealbreaker: { id: "sealbreaker", name: "Quebra-Selo", type: "equipment", slot: "weapon", rarity: "legendary", stats: { atk: 24, spd: 5, lck: 6 } },
    seal_1: { id: "seal_1", name: "Lodo Real", type: "key" },
    seal_2: { id: "seal_2", name: "Brasao Caido", type: "key" },
    seal_3: { id: "seal_3", name: "Cinza Draconica", type: "key" },
    seal_4: { id: "seal_4", name: "Fragmento do Selador", type: "key" },
    elite_1_weapon: { id: "elite_1_weapon", name: "Espada de Aco Polido", type: "equipment", slot: "weapon", rarity: "elite", stats: { atk: 12, spd: 2 } },
    elite_1_armor: { id: "elite_1_armor", name: "Cota de Malha Polida", type: "equipment", slot: "armor", rarity: "elite", stats: { def: 7, hpMax: 18 } },
    elite_1_accessory: { id: "elite_1_accessory", name: "Anel de Vigor Polido", type: "equipment", slot: "accessory", rarity: "elite", stats: { hpMax: 22, lck: 5 } },
    elite_2_weapon: { id: "elite_2_weapon", name: "Foice Sepulcral", type: "equipment", slot: "weapon", rarity: "elite", stats: { atk: 13, def: 3 } },
    elite_2_armor: { id: "elite_2_armor", name: "Manto de Ossos", type: "equipment", slot: "armor", rarity: "elite", stats: { def: 12, hpMax: 28 } },
    elite_2_accessory: { id: "elite_2_accessory", name: "Amuleto Espectral", type: "equipment", slot: "accessory", rarity: "elite", stats: { mpMax: 18, lck: 7 } },
    elite_3_weapon: { id: "elite_3_weapon", name: "Lamina Ignea", type: "equipment", slot: "weapon", rarity: "elite", stats: { atk: 20, lck: 3 } },
    elite_3_armor: { id: "elite_3_armor", name: "Couraca de Obsidiana", type: "equipment", slot: "armor", rarity: "elite", stats: { def: 20, hpMax: 45, mpMax: 12 } },
    elite_3_accessory: { id: "elite_3_accessory", name: "Brinco de Cinzas", type: "equipment", slot: "accessory", rarity: "elite", stats: { atk: 7, mpMax: 18, spd: 2 } },
    elite_4_weapon: { id: "elite_4_weapon", name: "Espada do Selador Aprendiz", type: "equipment", slot: "weapon", rarity: "elite", stats: { atk: 23, spd: 4 } },
    elite_4_armor: { id: "elite_4_armor", name: "Vestes do Selo", type: "equipment", slot: "armor", rarity: "elite", stats: { def: 25, hpMax: 63, lck: 3 } },
    elite_4_accessory: { id: "elite_4_accessory", name: "Selo de Prata", type: "equipment", slot: "accessory", rarity: "elite", stats: { def: 6, lck: 10, mpMax: 24 } },
    special_1_weapon: { id: "special_1_weapon", name: "Espada de Aco Reforjada", type: "equipment", slot: "weapon", rarity: "special", passive: "Regen de HP", stats: { atk: 15, spd: 3, hpMax: 6 } },
    special_1_armor: { id: "special_1_armor", name: "Cota de Malha Reforjada", type: "equipment", slot: "armor", rarity: "special", passive: "Resistencia elemental", stats: { def: 9, hpMax: 23 } },
    special_1_accessory: { id: "special_1_accessory", name: "Anel de Vigor Reforjado", type: "equipment", slot: "accessory", rarity: "special", passive: "Critico extra", stats: { hpMax: 28, lck: 7 } },
    special_2_weapon: { id: "special_2_weapon", name: "Foice Sepulcral Reforjada", type: "equipment", slot: "weapon", rarity: "special", passive: "Contra-ataque", stats: { atk: 17, def: 4 } },
    special_2_armor: { id: "special_2_armor", name: "Manto de Ossos Reforjado", type: "equipment", slot: "armor", rarity: "special", passive: "Regen de HP", stats: { def: 15, hpMax: 35 } },
    special_2_accessory: { id: "special_2_accessory", name: "Amuleto Espectral Reforjado", type: "equipment", slot: "accessory", rarity: "special", passive: "Critico extra", stats: { mpMax: 23, lck: 9 } },
    special_3_weapon: { id: "special_3_weapon", name: "Lamina Ignea Reforjada", type: "equipment", slot: "weapon", rarity: "special", passive: "Resistencia elemental", stats: { atk: 25, lck: 4 } },
    special_3_armor: { id: "special_3_armor", name: "Couraca de Obsidiana Reforjada", type: "equipment", slot: "armor", rarity: "special", passive: "Contra-ataque", stats: { def: 25, hpMax: 57, mpMax: 15 } },
    special_3_accessory: { id: "special_3_accessory", name: "Brinco de Cinzas Reforjado", type: "equipment", slot: "accessory", rarity: "special", passive: "+SPD", stats: { atk: 9, mpMax: 23, spd: 4 } },
    special_4_weapon: { id: "special_4_weapon", name: "Espada do Selador Reforjada", type: "equipment", slot: "weapon", rarity: "special", passive: "Critico extra", stats: { atk: 29, spd: 5 } },
    special_4_armor: { id: "special_4_armor", name: "Vestes do Selo Reforjadas", type: "equipment", slot: "armor", rarity: "special", passive: "Resistencia elemental", stats: { def: 32, hpMax: 79, lck: 4 } },
    special_4_accessory: { id: "special_4_accessory", name: "Selo de Prata Reforjado", type: "equipment", slot: "accessory", rarity: "special", passive: "Regen de HP", stats: { def: 8, lck: 13, mpMax: 30 } }
  };

  const CHESTS = {
    1: ["hp_potion", "hp_potion", "mp_potion", "iron_sword", "knight_armor"],
    2: ["hp_potion", "mp_potion", "steel_sword", "bone_armor", "luck_charm", "safe_retreat"],
    3: ["hp_potion", "mp_potion", "ember_blade", "dragon_armor", "ember_ring", "safe_retreat"],
    4: ["hp_potion", "mp_potion", "dawn_edge", "sanctum_plate", "frost_relic", "safe_retreat"]
  };

  const ELITE_ITEM_IDS = {
    1: { weapon: "elite_1_weapon", armor: "elite_1_armor", accessory: "elite_1_accessory" },
    2: { weapon: "elite_2_weapon", armor: "elite_2_armor", accessory: "elite_2_accessory" },
    3: { weapon: "elite_3_weapon", armor: "elite_3_armor", accessory: "elite_3_accessory" },
    4: { weapon: "elite_4_weapon", armor: "elite_4_armor", accessory: "elite_4_accessory" }
  };

  const SPECIAL_ITEM_IDS = {
    1: { weapon: "special_1_weapon", armor: "special_1_armor", accessory: "special_1_accessory" },
    2: { weapon: "special_2_weapon", armor: "special_2_armor", accessory: "special_2_accessory" },
    3: { weapon: "special_3_weapon", armor: "special_3_armor", accessory: "special_3_accessory" },
    4: { weapon: "special_4_weapon", armor: "special_4_armor", accessory: "special_4_accessory" }
  };

  const ELITE_NAMES = {
    1: ["Rato Alfa", "Slime Carmesim", "Morcego Sangrento"],
    2: ["Ossario Errante", "Zumbi Nobre", "Espectro da Cripta"],
    3: ["Imp Ferrabrasa", "Sentinela de Magma", "Salamandra Ancia"],
    4: ["Cultista Estelar", "Golem do Selo", "Wraith Prateado"]
  };

  const ENEMIES = {
    1: [
      e("rat", "Rato", 18, 0, 7, 2, 7, 2, 15, [5, 9], ["hp_potion"]),
      e("slime", "Slime", 24, 0, 8, 3, 4, 1, 15, [6, 11], ["hp_potion"]),
      e("bat", "Morcego", 20, 4, 9, 2, 9, 3, 15, [7, 12], ["mp_potion"])
    ],
    2: [
      e("skeleton", "Esqueleto", 42, 0, 14, 6, 7, 3, 30, [14, 24], ["hp_potion", "iron_sword"]),
      e("zombie", "Zumbi", 55, 0, 16, 8, 4, 2, 30, [16, 26], ["hp_potion"]),
      e("ghost", "Fantasma", 38, 12, 17, 5, 10, 6, 30, [18, 30], ["mp_potion", "luck_charm"])
    ],
    3: [
      e("imp", "Imp", 68, 12, 23, 10, 12, 6, 45, [30, 46], ["mp_potion"]),
      e("fire_elemental", "Elemental de Fogo", 82, 18, 26, 12, 8, 5, 45, [34, 52], ["hp_potion"]),
      e("salamander", "Salamandra", 92, 10, 28, 14, 9, 6, 45, [38, 60], ["safe_retreat"])
    ],
    4: [
      e("cultist", "Cultista", 100, 28, 34, 15, 13, 8, 60, [55, 80], ["mp_potion"]),
      e("golem", "Golem", 138, 0, 38, 22, 5, 3, 60, [60, 88], ["hp_potion"]),
      e("wraith", "Wraith", 112, 35, 40, 16, 16, 9, 60, [70, 100], ["luck_charm"])
    ]
  };

  const BOSSES = {
    1: boss("slime_king", "Slime Rei", 180, 12, 16, 7, 5, 4, 150, [40, 55], "seal_1", "slime_crown", "regen"),
    2: boss("fallen_knight", "Cavaleiro Caido", 360, 10, 32, 15, 8, 5, 300, [85, 120], "seal_2", "fallen_oath", "buff"),
    3: boss("young_dragon", "Dragao Filhote", 650, 30, 55, 23, 10, 7, 450, [140, 190], "seal_3", "dragon_heart", "burn"),
    4: boss("sealer", "O Selador", 1100, 45, 75, 27, 14, 10, 600, [250, 320], "seal_4", "sealbreaker", "finale")
  };

  const BOSS_TITLES = {
    slime_king: "O Tirano Viscoso",
    fallen_knight: "O Juramento Partido",
    young_dragon: "A Cria que Ruge",
    sealer: "Carcereiro dos Carcereiros"
  };

  const SKILLS = [
    { id: "fireball", name: "Fireball", level: 1, cost: "flat5", kind: "damage", element: "fire", tone: "fire", power: 1.3 },
    { id: "heal", name: "Heal", level: 1, cost: "flat12", kind: "heal", tone: "heal", power: 0.4 },
    { id: "quick_slash", name: "Quick Slash", level: 2, cost: "flat4", kind: "quick_slash", tone: "physical", power: 1 },
    { id: "magic_shield", name: "Magic Shield", level: 4, cost: "flat10", kind: "shield", tone: "buff", power: 1.5 },
    { id: "fire_javelin", name: "FireJavelin", level: 5, cost: "flat16", kind: "damage", element: "fire", tone: "fire", power: 1.9 },
    { id: "drain", name: "Drain", level: 6, cost: "flat8", kind: "drain", tone: "heal", power: 1 },
    { id: "inferno", name: "Inferno", level: 7, cost: "allmp", kind: "inferno", element: "fire", tone: "fire", power: 4 },
    { id: "last_stand", name: "Last Stand", level: 9, cost: "flat20", kind: "last_stand", tone: "buff", power: 1 }
  ];

  const INTROS = {
    1: "O ar umido pesa. Uma voz distante sussurra: escape.",
    2: "As catacumbas respondem com passos que nao sao seus.",
    3: "Calor sobe das fendas. Cada passo custa atencao.",
    4: "O santuario engole a luz. O Selador esta perto."
  };

  const PALETTES = {
    1: { floor: "#334750", wall: "#18242b", lava: "#334750", dark: "#334750" },
    2: { floor: "#3c314e", wall: "#181324", lava: "#3c314e", dark: "#3c314e" },
    3: { floor: "#473326", wall: "#1c1110", lava: "#d54b2f", dark: "#473326" },
    4: { floor: "#263b4e", wall: "#0d1622", lava: "#263b4e", dark: "#17202d" }
  };

  const pressed = new Set();
  const once = new Set();
  const pressedCodes = new Set();
  const actionPressCounts = {};
  const MOVEMENT_ACTIONS = {
    up: { dx: 0, dy: -1 },
    down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 }
  };
  const aliases = {
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    Enter: "confirm", Space: "confirm", Escape: "escape", Tab: "tab", KeyI: "inventory", KeyB: "storage", KeyV: "back", KeyR: "context", KeyO: "organize",
    Digit0: "slot0", Digit1: "slot1", Digit2: "slot2", Digit3: "slot3", Digit4: "slot4", Digit5: "slot5",
    Digit6: "slot6", Digit7: "slot7", Digit8: "slot8", Digit9: "slot9",
    F1: "debug_toggle", F2: "debug_export", F3: "debug_regen"
  };
  const rawPressedKeys = new Set();
  const movementPressOrder = [];
  const autoWalk = {
    active: false,
    direction: null,
    holdStartedAt: 0,
    nextStepAt: 0
  };

  const canvas = document.querySelector("#game-canvas");
  const ctx = canvas.getContext("2d");
  const hud = document.querySelector("#hud");
  const overlay = document.querySelector("#overlay");
  const log = document.querySelector("#message-log");
  ctx.imageSmoothingEnabled = false;

  const app = {
    mode: "TITLE",
    seed: 0,
    rng: Math.random,
    floor: 1,
    hero: null,
    player: null,
    camera: { x: 0, y: 0 },
    dungeon: null,
    floors: {},
    storage: [],
    battle: null,
    stats: { kills: 0 },
    inventoryCursor: { area: "inventory", index: 0 },
    contextMenu: null,
    chestWarned: false,
    shrineWarned: false,
    lootToast: null,
    facing: "south",
    isDevMode: false,
    difficulty: "normal",
    infernoFloorUsed: {},
    autoWalkSignal: null,
    debugConsole: false,
    devFlashUntil: 0,
    fps: 0,
    lastFrameAt: 0,
    lastDevHudAt: 0,
    playtimeSeconds: 0,
    playtimeStartedAt: 0,
    messageExpiresAt: 0
  };

  window.addEventListener("keydown", function (event) {
    rawPressedKeys.add(event.key.toLowerCase());
    if (isOnTitleScreen() && event.ctrlKey && event.altKey && rawPressedKeys.has("d") && rawPressedKeys.has("v")) {
      event.preventDefault();
      startDevMode();
      return;
    }
    const action = aliases[event.code];
    if (!action) return;
    event.preventDefault();
    if (pressedCodes.has(event.code)) return;
    pressedCodes.add(event.code);
    const wasPressed = pressed.has(action);
    actionPressCounts[action] = (actionPressCounts[action] || 0) + 1;
    if (!wasPressed) once.add(action);
    pressed.add(action);
    if (isMovementAction(action) && !wasPressed) rememberMovementPress(action);
  });
  window.addEventListener("keyup", function (event) {
    rawPressedKeys.delete(event.key.toLowerCase());
    const action = aliases[event.code];
    if (action) {
      if (!pressedCodes.has(event.code)) return;
      pressedCodes.delete(event.code);
      actionPressCounts[action] = Math.max(0, (actionPressCounts[action] || 0) - 1);
      if (actionPressCounts[action] === 0) {
        pressed.delete(action);
        forgetMovementPress(action);
        releaseAutoWalkDirection(action);
      }
    }
  });
  window.addEventListener("blur", function () {
    pressed.clear();
    once.clear();
    pressedCodes.clear();
    Object.keys(actionPressCounts).forEach(function (action) { actionPressCounts[action] = 0; });
    rawPressedKeys.clear();
    movementPressOrder.length = 0;
    stopAutoWalk();
  });

  overlay.addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    if (button.dataset.action === "new") requestNewGame();
    if (button.dataset.difficulty) startNewRunWithDifficulty(button.dataset.difficulty);
    if (button.dataset.action === "continue") continueGame();
    if (button.dataset.loadSave) loadSaveSlot(button.dataset.loadSave);
    if (button.dataset.deleteSave) deleteSaveSlot(button.dataset.deleteSave);
    if (button.dataset.action === "retry_save") showSaveLoadScreen();
    if (button.dataset.action === "credits") showCredits();
    if (button.dataset.action === "title") showTitle();
    if (button.dataset.action === "storage") setMode(app.mode === "STORAGE" ? "EXPLORATION" : "STORAGE");
    if (button.dataset.action === "inventory") setMode(app.mode === "MENU" ? "EXPLORATION" : "MENU");
    if (button.dataset.action === "auto_organize") autoOrganizeItems();
    if (button.dataset.action === "move_all_to_storage") moveAllToStorage();
    if (button.dataset.action === "move_all_to_inventory") moveAllToInventory();
    if (button.dataset.action === "close_context") closeContextMenu();
    if (button.dataset.contextAction) handleContextAction(button.dataset.contextAction);
    if (button.dataset.battle) battleAction(button.dataset.battle);
    if (button.dataset.skill) battleAction("skill:" + button.dataset.skill);
    if (button.dataset.item) handleInventoryPrimary(button.dataset.item);
    if (button.dataset.storageItem) handleStoragePrimary(button.dataset.storageItem);
    if (button.dataset.equippedSlot) unequipSlot(button.dataset.equippedSlot);
  });
  overlay.addEventListener("contextmenu", function (event) {
    const itemButton = event.target.closest("[data-item], [data-storage-item], [data-equipped-slot]");
    if (!itemButton) return;
    event.preventDefault();
    if (itemButton.dataset.item) openContextMenu("inventory", itemButton.dataset.item, event.clientX, event.clientY);
    if (itemButton.dataset.storageItem) openContextMenu("storage", itemButton.dataset.storageItem, event.clientX, event.clientY);
    if (itemButton.dataset.equippedSlot) openContextMenu("equipment", itemButton.dataset.equippedSlot, event.clientX, event.clientY);
  });
  overlay.addEventListener("dblclick", function (event) {
    const itemButton = event.target.closest("[data-item], [data-storage-item]");
    if (!itemButton) return;
    if (itemButton.dataset.item) sendItemToStorage(itemButton.dataset.item, event.shiftKey);
    if (itemButton.dataset.storageItem) sendItemToInventory(itemButton.dataset.storageItem, event.shiftKey);
  });
  overlay.addEventListener("dragstart", function (event) {
    const itemButton = event.target.closest("[data-item], [data-storage-item]");
    if (!itemButton) return;
    const payload = itemButton.dataset.item ? { source: "inventory", ref: itemButton.dataset.item } : { source: "storage", ref: itemButton.dataset.storageItem };
    event.dataTransfer.setData("application/json", JSON.stringify(payload));
  });
  overlay.addEventListener("dragover", function (event) {
    if (event.target.closest("[data-drop-area]")) event.preventDefault();
  });
  overlay.addEventListener("drop", function (event) {
    const dropArea = event.target.closest("[data-drop-area]");
    if (!dropArea) return;
    event.preventDefault();
    try {
      const payload = JSON.parse(event.dataTransfer.getData("application/json"));
      if (payload.source === "inventory" && dropArea.dataset.dropArea === "storage") sendItemToStorage(payload.ref, event.shiftKey);
      if (payload.source === "storage" && dropArea.dataset.dropArea === "inventory") sendItemToInventory(payload.ref, event.shiftKey);
    } catch {
      return;
    }
  });
  overlay.addEventListener("mouseover", function (event) {
    updateInventoryCursorFromElement(event.target.closest("[data-slot-area], [data-equipped-slot]"));
  });
  overlay.addEventListener("focusin", function (event) {
    updateInventoryCursorFromElement(event.target.closest("[data-slot-area], [data-equipped-slot]"));
  });

  showTitle();
  requestAnimationFrame(frame);

  function frame() {
    const now = performance.now();
    if (app.lastFrameAt) app.fps = Math.round(1000 / Math.max(1, now - app.lastFrameAt));
    app.lastFrameAt = now;
    handleKeys(now);
    updateAutoWalk(now);
    updateMessageLog();
    render();
    if (app.mode === "BATTLE") showBattle();
    if (app.isDevMode && app.debugConsole && now - app.lastDevHudAt > 250) {
      app.lastDevHudAt = now;
      renderHud();
    }
    once.clear();
    requestAnimationFrame(frame);
  }

  function e(id, name, hp, mp, atk, def, spd, lck, xp, gold, drops) {
    return { id, name, hp, mp, atk, def, spd, lck, xp, gold, drops };
  }

  function boss(id, name, hp, mp, atk, def, spd, lck, xp, gold, seal, drop, mechanic) {
    return { id, name, hp, mp, atk, def, spd, lck, xp, gold, seal, drop, mechanic };
  }

  function rand(seed) {
    let value = seed >>> 0;
    return function () {
      value += 0x6d2b79f5;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function ri(min, max) {
    return Math.floor(app.rng() * (max - min + 1)) + min;
  }

  function pick(items) {
    return items[Math.floor(app.rng() * items.length)];
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function newGame() {
    app.isDevMode = false;
    app.debugConsole = false;
    localStorage.removeItem(SAVE_KEY);
    showDifficultySelect();
  }

  function startNewRunWithDifficulty(difficulty) {
    app.isDevMode = false;
    app.debugConsole = false;
    localStorage.removeItem(SAVE_KEY);
    startNewRun(false, difficulty);
  }

  function startNewRun(isDevMode, difficulty) {
    app.seed = Math.floor(Math.random() * 1000000000);
    app.rng = rand(app.seed);
    app.floor = 1;
    app.floors = {};
    app.storage = [];
    app.player = null;
    app.camera = { x: 0, y: 0 };
    app.facing = "south";
    app.dungeon = null;
    app.battle = null;
    app.lootToast = null;
    app.inventoryCursor = { area: "inventory", index: 0 };
    app.contextMenu = null;
    app.chestWarned = false;
    app.shrineWarned = false;
    app.autoWalkSignal = null;
    app.playtimeSeconds = 0;
    app.playtimeStartedAt = performance.now();
    app.isDevMode = !!isDevMode;
    app.difficulty = app.isDevMode ? "normal" : normalizeDifficulty(difficulty);
    app.infernoFloorUsed = {};
    app.devFlashUntil = app.isDevMode ? performance.now() + 300 : 0;
    app.hero = {
      name: "THERON",
      level: 1,
      xp: 0,
      gold: 0,
      base: { hpMax: 55, mpMax: 24, atk: 9, def: 6, spd: 7, lck: 3 },
      hp: 55,
      mp: 24,
      equipment: { weapon: null, armor: null, accessory: null },
      inventory: app.isDevMode ? devInitialInventory() : [{ id: "hp_potion", qty: 3 }, { id: "mp_potion", qty: 3 }]
    };
    app.stats = { kills: 0 };
    enterFloor(1, false);
    if (app.isDevMode) {
      console.log("[DEV MODE ACTIVE] Loaded at " + new Date().toISOString());
      message("[DEV] Nova run iniciada.");
    }
  }

  function continueGame() {
    const slots = availableSaveSlots();
    if (!slots.length) return showTitle();
    if (slots.length === 1 && slots[0].kind === "normal") return loadSaveSlot("normal");
    if (slots.length === 1 && slots[0].kind === "dev") {
      if (typeof window.confirm === "function" && !window.confirm("Apenas save em [DEV MODE] disponivel. Carregar?")) return showTitle();
      return loadSaveSlot("dev");
    }
    showSaveLoadScreen();
  }

  function requestNewGame() {
    if (localStorage.getItem(SAVE_KEY) && typeof window.confirm === "function" && !window.confirm("Existe um save normal. Iniciar novo jogo apagara o save atual. Continuar?")) return;
    showDifficultySelect();
  }

  function loadSaveSlot(kind) {
    const key = kind === "dev" ? DEV_SAVE_KEY : SAVE_KEY;
    const raw = localStorage.getItem(key);
    if (!raw) return showTitle();
    try {
      const save = JSON.parse(raw);
      hydrateSave(save, key);
    } catch {
      showCorruptSave(kind);
    }
  }

  function startDevMode() {
    if (!isOnTitleScreen()) return;
    const raw = localStorage.getItem(DEV_SAVE_KEY);
    if (raw && confirmDevLoad()) {
      continueDevGame();
      return;
    }
    if (raw && typeof window.confirm === "function" && !window.confirm("Iniciar nova run dev apagara o save dev anterior. Continuar?")) return;
    localStorage.removeItem(DEV_SAVE_KEY);
    startNewRun(true, "normal");
  }

  function confirmDevLoad() {
    if (typeof window.confirm !== "function") return false;
    return window.confirm("Carregar save dev existente? [S/N]");
  }

  function continueDevGame() {
    const raw = localStorage.getItem(DEV_SAVE_KEY);
    if (!raw) return startNewRun(true, "normal");
    try {
      const save = JSON.parse(raw);
      hydrateSave(Object.assign({}, save, { isDevMode: true }), DEV_SAVE_KEY);
    } catch {
      localStorage.removeItem(DEV_SAVE_KEY);
      startNewRun(true, "normal");
    }
  }

  function hydrateSave(save, sourceKey) {
    const migrated = migrateSave(save);
    app.isDevMode = migrated.isDevMode === true;
    app.difficulty = app.isDevMode ? "normal" : normalizeDifficulty(migrated.difficulty);
    app.infernoFloorUsed = migrated.infernoFloorUsed || {};
    app.hero = migrated.hero;
    app.player = migrated.player;
    app.floor = migrated.floor || migrated.currentFloor || 1;
    app.seed = migrated.seed;
    app.rng = rand(app.seed + app.floor);
    app.dungeon = migrated.dungeon;
    if (!isCompatibleDungeon(app.dungeon)) throw new Error("Incompatible dungeon");
    app.floors = migrated.floors || {};
    app.floors[app.floor] = app.dungeon;
    app.storage = migrated.storage || migrated.chest || [];
    app.chestWarned = migrated.chestWarned === true;
    app.shrineWarned = migrated.shrineWarned === true;
    app.facing = migrated.facing || "south";
    app.camera = isValidCamera(migrated.camera) ? migrated.camera : initialCameraForPlayer();
    app.playtimeSeconds = Number.isFinite(migrated.playtimeSeconds) ? migrated.playtimeSeconds : 0;
    app.playtimeStartedAt = performance.now();
    app.autoWalkSignal = null;
    normalizeItemInstances();
    Object.keys(app.floors).forEach(function (floor) {
      if (!isCompatibleDungeon(app.floors[floor])) delete app.floors[floor];
      else {
        normalizeShrines(app.floors[floor]);
        ensureEnemySpawnSlots(app.floors[floor]);
      }
    });
    app.stats = migrated.stats || { kills: 0 };
    updateVisibility();
    if (app.isDevMode) revealCurrentFloorForDev();
    setMode("EXPLORATION");
    if (app.isDevMode) {
      app.devFlashUntil = performance.now() + 300;
      console.log("[DEV MODE LOADED FROM SAVE] Loaded at " + new Date().toISOString());
      message("[DEV] Save dev carregado.");
    }
    else {
      message(migrated.version ? "Run carregada." : "Save migrado de versao anterior.");
    }
    if (sourceKey && sourceKey !== currentSaveKey()) saveGame();
  }

  function migrateSave(save) {
    if (!save || !save.hero || !save.player || !save.dungeon || !Number.isFinite(save.seed)) throw new Error("Invalid save");
    if (typeof save.isDevMode !== "boolean") save.isDevMode = false;
    if (!save.difficulty) save.difficulty = "normal";
    if (!save.version) save.version = "1.0";
    if (!save.floor && save.currentFloor) save.floor = save.currentFloor;
    return save;
  }

  function revealCurrentFloorForDev() {
    if (!app.dungeon || !app.dungeon.visibility) return;
    for (let y = 0; y < WORLD_SIZE; y += 1) {
      for (let x = 0; x < WORLD_SIZE; x += 1) {
        app.dungeon.visibility.revealed[y][x] = true;
        app.dungeon.visibility.visible[y][x] = true;
      }
    }
  }

  function availableSaveSlots() {
    return ["normal", "dev"].map(function (kind) {
      return saveSlotInfo(kind);
    }).filter(Boolean);
  }

  function saveSlotInfo(kind) {
    const key = kind === "dev" ? DEV_SAVE_KEY : SAVE_KEY;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    try {
      const save = migrateSave(JSON.parse(raw));
      const s = save.hero && save.hero.base ? Object.assign({}, save.hero.base) : {};
      return {
        kind,
        key,
        save,
        title: kind === "dev" || save.isDevMode ? "SAVE [DEV MODE]" : "SAVE NORMAL",
        heroName: save.hero.name || "THERON",
        level: save.hero.level || 1,
        floor: save.floor || save.currentFloor || 1,
        difficulty: save.isDevMode ? "Normal (override)" : difficultyLabel(save.difficulty || "normal"),
        timestamp: save.timestamp || 0,
        playtimeSeconds: save.playtimeSeconds || 0,
        hpMax: s.hpMax || save.hero.hpMax || 0,
        mpMax: s.mpMax || save.hero.mpMax || 0
      };
    } catch {
      return { kind, key, corrupt: true, title: kind === "dev" ? "SAVE [DEV MODE]" : "SAVE NORMAL" };
    }
  }

  function isOnTitleScreen() {
    return app.mode === "TITLE";
  }

  function devInitialInventory() {
    return [
      { id: "hp_potion", qty: 10 },
      { id: "mp_potion", qty: 10 },
      { id: "hp_potion_mid", qty: 5 },
      { id: "mp_potion_mid", qty: 5 },
      { id: "hp_potion_big", qty: 3 },
      { id: "mp_potion_big", qty: 3 },
      { id: "antidote", qty: 3 },
      { id: "safe_retreat", qty: 2 }
    ];
  }

  function enterFloor(floor, shouldSave, arrival) {
    stopAutoWalk();
    if (floor !== app.floor) app.infernoFloorUsed[floor] = false;
    if (app.dungeon) app.floors[app.floor] = app.dungeon;
    app.floor = floor;
    app.rng = rand(app.seed + floor * 17);
    app.dungeon = app.floors[floor] || createDungeon(floor);
    normalizeShrines(app.dungeon);
    ensureEnemySpawnSlots(app.dungeon);
    app.floors[floor] = app.dungeon;
    const landing = arrival === "fromBelow" && app.dungeon.stairs ? app.dungeon.stairs : app.dungeon.start;
    app.player = { x: landing.x, y: landing.y };
    app.camera = initialCameraForPlayer();
    updateVisibility();
    setMode("EXPLORATION");
    message(INTROS[floor]);
    if (shouldSave) {
      saveGame({ kind: "autosave" });
      console.log("[AUTO-SAVE] Floor changed to " + floor);
    }
  }

  function setMode(mode) {
    if (mode !== "EXPLORATION") stopAutoWalk();
    if (mode !== "EXPLORATION") clearAutoWalkSignal();
    app.mode = mode;
    if (mode === "TITLE") showTitle();
    if (mode === "EXPLORATION") overlay.innerHTML = "";
    if (mode === "MENU") showInventory();
    if (mode === "STORAGE") showStorage();
    if (mode === "GAME_OVER") showEnd(false);
    if (mode === "VICTORY") showEnd(true);
    renderHud();
  }

  function saveGame(options) {
    const opts = options || {};
    if (app.dungeon) app.floors[app.floor] = app.dungeon;
    const playtimeSeconds = currentPlaytimeSeconds();
    const payload = JSON.stringify({
      version: "1.0",
      timestamp: Date.now(),
      playtimeSeconds,
      hero: app.hero,
      player: app.player,
      camera: app.camera,
      facing: app.facing,
      isDevMode: app.isDevMode === true,
      difficulty: currentDifficulty().id,
      infernoFloorUsed: app.infernoFloorUsed,
      floor: app.floor,
      currentFloor: app.floor,
      seed: app.seed,
      dungeon: app.dungeon,
      floors: app.floors,
      storage: app.storage,
      chestWarned: app.chestWarned,
      shrineWarned: app.shrineWarned,
      stats: app.stats,
      inventory: app.hero && app.hero.inventory || [],
      chest: app.storage,
      equipped: app.hero && app.hero.equipment || {},
      mapState: saveMapState(),
      infernoUsedThisFloor: app.infernoFloorUsed && app.infernoFloorUsed[app.floor] === true,
      activeBuffs: [],
      activeStatusEffects: []
    });
    if (!writeSavePayload(payload)) return false;
    app.playtimeSeconds = playtimeSeconds;
    app.playtimeStartedAt = performance.now();
    showSaveToast(opts.kind || "manual");
    return true;
  }

  function writeSavePayload(payload) {
    const key = currentSaveKey();
    try {
      localStorage.setItem(key, payload);
      return true;
    } catch {
      try {
        localStorage.setItem(key, payload);
        return true;
      } catch {
        message("Falha ao salvar. Verifique o armazenamento do navegador.");
        return false;
      }
    }
  }

  function currentPlaytimeSeconds() {
    if (!app.playtimeStartedAt) return app.playtimeSeconds || 0;
    return Math.max(0, Math.floor((app.playtimeSeconds || 0) + (performance.now() - app.playtimeStartedAt) / 1000));
  }

  function currentSaveKey() {
    return app.isDevMode ? DEV_SAVE_KEY : SAVE_KEY;
  }

  function saveMapState() {
    const entities = app.dungeon && app.dungeon.entities || [];
    return {
      seed: app.seed,
      respawnSlots: app.dungeon && app.dungeon.enemySpawnSlots || [],
      openedChests: entities.filter(function (ent) { return (ent.kind === "chest" || ent.kind === "elite_chest") && ent.opened; }).map(function (ent) { return ent.id; }),
      defeatedGuardians: (app.dungeon && app.dungeon.eliteRooms || []).filter(function (room) { return room.guardianDefeated; }).map(function (room) { return room.guardianId; }),
      defeatedBosses: app.dungeon && app.dungeon.bossUnlocked ? [app.floor] : []
    };
  }

  function normalizeDifficulty(value) {
    return DIFFICULTIES[value] ? value : "normal";
  }

  function currentDifficulty() {
    return app.isDevMode ? DIFFICULTIES.normal : DIFFICULTIES[normalizeDifficulty(app.difficulty)];
  }

  function difficultyLabel(value) {
    return DIFFICULTIES[normalizeDifficulty(value)].name;
  }

  function difficultyReward(amount, kind) {
    const diff = currentDifficulty();
    const mult = kind === "gold" ? diff.gold : diff.xp;
    return Math.max(1, Math.floor(amount * mult));
  }

  function respawnDecayMultiplier(respawnCount) {
    const count = Math.max(0, Number(respawnCount) || 0);
    const index = Math.min(count, RESPAWN_DECAY_TABLE.length - 1);
    const mult = Number(RESPAWN_DECAY_TABLE[index]);
    return Number.isFinite(mult) ? mult : 1;
  }

  function rewardWithRespawnDecay(amount, kind, enemy) {
    const difficultyAdjusted = difficultyReward(amount, kind);
    if (!enemy || enemy.isBoss || enemy.isElite) return devReward(difficultyAdjusted);
    if (kind === "gold" && !DECAY_APPLIES_TO_GOLD) return devReward(difficultyAdjusted);
    return devReward(Math.max(1, Math.floor(difficultyAdjusted * respawnDecayMultiplier(enemy.respawnCount))));
  }

  function difficultyOutgoingDamage(amount) {
    return Math.max(1, Math.floor(amount * currentDifficulty().outgoing));
  }

  function difficultyIncomingDamage(amount) {
    return Math.max(1, Math.floor(amount * currentDifficulty().incoming));
  }

  function createDungeon(floor) {
    const tiles = Array.from({ length: WORLD_SIZE }, function () { return Array(WORLD_SIZE).fill("wall"); });
    const rooms = [];
    for (let i = 0; i < ri(22, 30); i += 1) {
      const w = ri(4, 9);
      const h = ri(4, 9);
      const x = ri(1, WORLD_SIZE - w - 2);
      const y = ri(1, WORLD_SIZE - h - 2);
      const room = { x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) };
      rooms.push(room);
      carveRoom(tiles, room);
      if (rooms.length > 1) connectRooms(tiles, rooms[rooms.length - 2], room);
    }
    const start = { x: rooms[0].cx, y: rooms[0].cy };
    carveH(tiles, 0, WORLD_SIZE - 1, start.y);
    const occupied = [start];
    if (floor > 1) tiles[start.y][start.x] = "stairs_up";
    const bossRoom = rooms[rooms.length - 1];
    const bossPos = freeInRoom(tiles, bossRoom, occupied);
    occupied.push(bossPos);
    const stairs = freeNear(tiles, bossPos.x, bossPos.y);
    tiles[stairs.y][stairs.x] = "stairs";
    occupied.push(stairs);

    const entities = [{ id: uid("boss"), kind: "boss", x: bossPos.x, y: bossPos.y, template: BOSSES[floor] }];
    const eliteRooms = createEliteRooms(floor, tiles, entities, occupied, start, stairs, bossRoom);
    if (floor === 3) scatter(tiles, rooms, "lava", 36);
    if (floor === 4) scatter(tiles, rooms, "dark", 54);
    placeCommonEnemies(floor, tiles, entities, occupied, bossRoom);
    for (let i = 0; i < ri(6, 12); i += 1) {
      const pos = freeInRoom(tiles, pick(rooms), occupied);
      occupied.push(pos);
      entities.push({ id: uid("chest"), kind: "chest", x: pos.x, y: pos.y, opened: false, trapped: floor >= 2 && app.rng() < 0.3, loot: pickChestLoot(floor) });
    }
    ensureMpPotionChests(entities);
    for (let i = 0; i < ri(2, 3); i += 1) {
      const shrinePos = freeInRoom(tiles, pick(rooms), occupied);
      occupied.push(shrinePos);
      entities.push({ id: uid("shrine"), kind: "shrine", x: shrinePos.x, y: shrinePos.y });
    }
    return {
      width: WORLD_SIZE,
      height: WORLD_SIZE,
      floor,
      tiles,
      rooms,
      eliteRooms,
      start,
      stairs,
      bossUnlocked: false,
      entities,
      enemySpawnSlots: entities.filter(function (ent) { return ent.kind === "enemy"; }).map(function (ent) {
        return {
          slotId: ent.spawnSlotId,
          x: ent.x,
          y: ent.y,
          respawnCount: ent.respawnCount || 0,
          templateId: ent.template && ent.template.id
        };
      }),
      visibility: {
        revealed: Array.from({ length: WORLD_SIZE }, function () { return Array(WORLD_SIZE).fill(false); }),
        visible: Array.from({ length: WORLD_SIZE }, function () { return Array(WORLD_SIZE).fill(false); })
      }
    };
  }

  function carveRoom(tiles, room) {
    for (let y = room.y; y < room.y + room.h; y += 1) for (let x = room.x; x < room.x + room.w; x += 1) tiles[y][x] = "floor";
  }

  function connectRooms(tiles, a, b) {
    carveH(tiles, a.cx, b.cx, a.cy);
    carveV(tiles, a.cy, b.cy, b.cx);
  }

  function carveH(tiles, x1, x2, y) {
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x += 1) tiles[y][x] = "floor";
  }

  function carveV(tiles, y1, y2, x) {
    for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y += 1) tiles[y][x] = "floor";
  }

  function freeInRoom(tiles, room, occupied) {
    for (let tries = 0; tries < 80; tries += 1) {
      const x = ri(room.x, room.x + room.w - 1);
      const y = ri(room.y, room.y + room.h - 1);
      if (tiles[y][x] === "floor" && !occupied.some(function (p) { return p.x === x && p.y === y; })) return { x, y };
    }
    return { x: room.cx, y: room.cy };
  }

  function freeNear(tiles, x, y) {
    return [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }]
      .find(function (p) { return tiles[p.y] && tiles[p.y][p.x] === "floor"; }) || { x, y };
  }

  function scatter(tiles, rooms, kind, count) {
    const occupied = [];
    for (let i = 0; i < count; i += 1) {
      const pos = freeInRoom(tiles, pick(rooms.slice(1)), occupied);
      occupied.push(pos);
      tiles[pos.y][pos.x] = kind;
    }
  }

  function placeCommonEnemies(floor, tiles, entities, occupied, bossRoom) {
    const count = commonEnemyCount(floor);
    const sectors = sectorEnemyCounts(count);
    const templates = balancedEnemyTemplates(floor, count);
    let templateIndex = 0;
    sectors.forEach(function (sectorCount, sectorIndex) {
      for (let i = 0; i < sectorCount; i += 1) {
        const pos = freeInSector(tiles, sectorIndex, occupied, bossRoom);
        if (!pos) continue;
        occupied.push(pos);
        const template = templates[templateIndex % templates.length];
        const slotId = "floor" + floor + "_slot_" + templateIndex;
        entities.push({ id: uid("enemy"), kind: "enemy", x: pos.x, y: pos.y, template, spawnSlotId: slotId, respawnCount: 0 });
        templateIndex += 1;
      }
    });
  }

  function sectorEnemyCounts(total) {
    const counts = Array(9).fill(2);
    let remaining = total - 18;
    let index = 0;
    while (remaining > 0) {
      if (counts[index] < 8) {
        counts[index] += 1;
        remaining -= 1;
      }
      index = (index + 1) % counts.length;
    }
    return shuffle(counts);
  }

  function balancedEnemyTemplates(floor, total) {
    const templates = [];
    const list = ENEMIES[floor];
    for (let i = 0; i < total; i += 1) templates.push(list[i % list.length]);
    return shuffle(templates);
  }

  function freeInSector(tiles, sectorIndex, occupied, bossRoom) {
    const sx = (sectorIndex % 3) * 20;
    const sy = Math.floor(sectorIndex / 3) * 20;
    for (let tries = 0; tries < 220; tries += 1) {
      const x = ri(sx, sx + 19);
      const y = ri(sy, sy + 19);
      if (isValidEnemyTile(tiles, x, y, occupied, bossRoom)) return { x, y };
    }
    for (let y = sy; y < sy + 20; y += 1) {
      for (let x = sx; x < sx + 20; x += 1) {
        if (isValidEnemyTile(tiles, x, y, occupied, bossRoom)) return { x, y };
      }
    }
    for (let y = sy; y < sy + 20; y += 1) {
      for (let x = sx; x < sx + 20; x += 1) {
        if (isRelaxedEnemyTile(tiles, x, y, occupied, bossRoom)) return { x, y };
      }
    }
    return forceEnemyTile(tiles, sectorIndex, occupied, bossRoom);
  }

  function forceEnemyTile(tiles, sectorIndex, occupied, bossRoom) {
    const sx = (sectorIndex % 3) * 20;
    const sy = Math.floor(sectorIndex / 3) * 20;
    for (let radius = 0; radius < 9; radius += 1) {
      for (let dy = -radius; dy <= radius; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          const x = clamp(sx + 10 + dx, sx + 2, sx + 17);
          const y = clamp(sy + 10 + dy, sy + 2, sy + 17);
          if (occupied.some(function (p) { return p.x === x && p.y === y; })) continue;
          if (pointInsideRect({ x, y }, bossRoom.x, bossRoom.y, bossRoom.w, bossRoom.h)) continue;
          const target = nearestFloor(tiles, { x, y }) || { x, y };
          for (let py = y - 1; py <= y + 1; py += 1) for (let px = x - 1; px <= x + 1; px += 1) tiles[py][px] = "floor";
          carveH(tiles, x, target.x, y);
          carveV(tiles, y, target.y, target.x);
          return { x, y };
        }
      }
    }
    return null;
  }

  function isValidEnemyTile(tiles, x, y, occupied, bossRoom) {
    if (!insideWorld(x, y) || tiles[y][x] !== "floor") return false;
    if (occupied.some(function (p) { return p.x === x && p.y === y; })) return false;
    if (pointInsideRect({ x, y }, bossRoom.x, bossRoom.y, bossRoom.w, bossRoom.h)) return false;
    return floorNeighborCount(tiles, x, y) >= 3;
  }

  function isRelaxedEnemyTile(tiles, x, y, occupied, bossRoom) {
    if (!insideWorld(x, y) || tiles[y][x] !== "floor") return false;
    if (occupied.some(function (p) { return p.x === x && p.y === y; })) return false;
    if (pointInsideRect({ x, y }, bossRoom.x, bossRoom.y, bossRoom.w, bossRoom.h)) return false;
    return floorNeighborCount(tiles, x, y) >= 1;
  }

  function floorNeighborCount(tiles, x, y) {
    return [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }].filter(function (d) {
      const nx = x + d.x;
      const ny = y + d.y;
      return insideWorld(nx, ny) && tiles[ny][nx] !== "wall";
    }).length;
  }

  function ensureMpPotionChests(entities) {
    const chests = entities.filter(function (ent) { return ent.kind === "chest"; });
    let mpCount = chests.filter(function (chest) { return chest.loot === "mp_potion"; }).length;
    for (let i = 0; i < chests.length && mpCount < 3; i += 1) {
      if (chests[i].loot === "mp_potion") continue;
      chests[i].loot = "mp_potion";
      mpCount += 1;
    }
  }

  function commonEnemyCount(floor) {
    const base = COMMON_ENEMY_COUNT[floor];
    return currentDifficulty().id === "hard" ? Math.round(base * 1.2) : base;
  }

  function pickChestLoot(floor) {
    const diff = currentDifficulty().id;
    if (diff === "easy") {
      if (floor === 4 && app.rng() < 0.03) return "safe_retreat";
      if (app.rng() < 0.3) return app.rng() < 0.5 ? "hp_potion" : "mp_potion";
    }
    if (diff === "hard") {
      const nonPotion = CHESTS[floor].filter(function (id) {
        return id !== "hp_potion" && id !== "mp_potion" && id !== "safe_retreat";
      });
      if (nonPotion.length && app.rng() < 0.25) return pick(nonPotion);
    }
    if (floor >= 3 && app.rng() < 0.03) return app.rng() < 0.5 ? "recovery_ring" : "alchemy_belt";
    return pick(CHESTS[floor]);
  }

  function createEliteRooms(floor, tiles, entities, occupied, start, stairs, bossRoom) {
    const roomCount = currentDifficulty().id === "hard" ? 4 : 3;
    const zones = shuffle(["north", "south", "west", "east"]).slice(0, roomCount);
    const categories = shuffle(["weapon", "armor", "accessory", "accessory"]);
    const eliteRooms = [];
    zones.forEach(function (zone, index) {
      const category = categories[index];
      const room = placeEliteRoom(zone, floor, category, tiles, entities, occupied, start, stairs, bossRoom, index);
      if (room) eliteRooms.push(room);
    });
    return eliteRooms;
  }

  function placeEliteRoom(zone, floor, category, tiles, entities, occupied, start, stairs, bossRoom, index) {
    for (let tries = 0; tries < 700; tries += 1) {
      const candidate = eliteRoomCandidate(zone);
      if (!candidate || !canPlaceEliteRoom(candidate, tiles, start, stairs, bossRoom)) continue;
      carveEliteRoom(candidate, tiles);
      if (!isReachable(tiles, start, candidate.door)) {
        rollbackEliteRoom(candidate, tiles);
        continue;
      }
      const roomId = uid("elite_room");
      const guardianId = uid("elite");
      const chestId = uid("elite_chest");
      const special = app.rng() < 0.2;
      const loot = eliteChestLoot(floor, category, special);
      const chest = { x: candidate.x + 2, y: candidate.y + 2 };
      const template = eliteTemplate(floor, index);
      entities.push({ id: guardianId, kind: "elite", x: candidate.door.x, y: candidate.door.y, roomId, template });
      entities.push({ id: chestId, kind: "elite_chest", x: chest.x, y: chest.y, roomId, opened: false, loot, category, special, gold: ri(50, 100), potions: ri(1, 2) });
      occupied.push(candidate.door, chest);
      return {
        id: roomId,
        zone,
        category,
        x: candidate.x,
        y: candidate.y,
        door: candidate.door,
        chest,
        guardianId,
        chestId,
        guardianDefeated: false,
        opened: false,
        special,
        loot
      };
    }
    return forceEliteRoom(zone, floor, category, tiles, entities, occupied, start, index);
  }

  function forceEliteRoom(zone, floor, category, tiles, entities, occupied, start, index) {
    const c = forcedEliteCandidate(zone, start);
    carveEliteRoom(c, tiles);
    const attach = { x: c.door.x + c.dir.x * (c.len + 1), y: c.door.y + c.dir.y * (c.len + 1) };
    const target = nearestFloor(tiles, attach) || start;
    carveH(tiles, attach.x, target.x, attach.y);
    carveV(tiles, attach.y, target.y, target.x);
    const roomId = uid("elite_room");
    const guardianId = uid("elite");
    const chestId = uid("elite_chest");
    const special = app.rng() < 0.2;
    const loot = eliteChestLoot(floor, category, special);
    const chest = { x: c.x + 2, y: c.y + 2 };
    entities.push({ id: guardianId, kind: "elite", x: c.door.x, y: c.door.y, roomId, template: eliteTemplate(floor, index) });
    entities.push({ id: chestId, kind: "elite_chest", x: chest.x, y: chest.y, roomId, opened: false, loot, category, special, gold: ri(50, 100), potions: ri(1, 2) });
    occupied.push(c.door, chest);
    return { id: roomId, zone, category, x: c.x, y: c.y, door: c.door, chest, guardianId, chestId, guardianDefeated: false, opened: false, special, loot };
  }

  function eliteChestLoot(floor, category, special) {
    if (category === "accessory" && floor >= 2) {
      if (special && app.rng() < 0.2) return app.rng() < 0.5 ? "recovery_ring_reforged" : "alchemy_belt_reforged";
      if (app.rng() < 0.08) return app.rng() < 0.5 ? "recovery_ring" : "alchemy_belt";
    }
    return (special ? SPECIAL_ITEM_IDS : ELITE_ITEM_IDS)[floor][category];
  }

  function forcedEliteCandidate(zone, start) {
    const len = 3;
    if (zone === "north") {
      const x = clamp(start.x - 2, 2, WORLD_SIZE - 7);
      const y = 0;
      return { zone, x, y, dir: { x: 0, y: 1 }, len, door: { x: x + 2, y: y + 4 } };
    }
    if (zone === "south") {
      const x = clamp(start.x - 2, 2, WORLD_SIZE - 7);
      const y = WORLD_SIZE - 5;
      return { zone, x, y, dir: { x: 0, y: -1 }, len, door: { x: x + 2, y } };
    }
    if (zone === "west") {
      const x = 0;
      const y = clamp(start.y - 2, 2, WORLD_SIZE - 7);
      return { zone, x, y, dir: { x: 1, y: 0 }, len, door: { x: x + 4, y: y + 2 } };
    }
    const x = WORLD_SIZE - 5;
    const y = clamp(start.y - 2, 2, WORLD_SIZE - 7);
    return { zone, x, y, dir: { x: -1, y: 0 }, len, door: { x, y: y + 2 } };
  }

  function nearestFloor(tiles, origin) {
    let best = null;
    let bestDistance = Infinity;
    for (let y = 0; y < WORLD_SIZE; y += 1) {
      for (let x = 0; x < WORLD_SIZE; x += 1) {
        if (tiles[y][x] === "wall") continue;
        const distance = Math.abs(origin.x - x) + Math.abs(origin.y - y);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { x, y };
        }
      }
    }
    return best;
  }

  function eliteRoomCandidate(zone) {
    const len = ri(1, 3);
    if (zone === "north") {
      const x = ri(2, WORLD_SIZE - 7);
      const y = ri(0, 9);
      return { zone, x, y, dir: { x: 0, y: 1 }, len, door: { x: x + 2, y: y + 4 } };
    }
    if (zone === "south") {
      const x = ri(2, WORLD_SIZE - 7);
      const y = ri(46, WORLD_SIZE - 5);
      return { zone, x, y, dir: { x: 0, y: -1 }, len, door: { x: x + 2, y } };
    }
    if (zone === "west") {
      const x = ri(0, 9);
      const y = ri(2, WORLD_SIZE - 7);
      return { zone, x, y, dir: { x: 1, y: 0 }, len, door: { x: x + 4, y: y + 2 } };
    }
    const x = ri(46, WORLD_SIZE - 5);
    const y = ri(2, WORLD_SIZE - 7);
    return { zone, x, y, dir: { x: -1, y: 0 }, len, door: { x, y: y + 2 } };
  }

  function canPlaceEliteRoom(c, tiles, start, stairs, bossRoom) {
    const protectedPoints = [start, stairs];
    for (let y = c.y - 1; y <= c.y + 5; y += 1) {
      for (let x = c.x - 1; x <= c.x + 5; x += 1) {
        if (x < 0 || y < 0 || x >= WORLD_SIZE || y >= WORLD_SIZE) continue;
        if (x >= c.x && x < c.x + 5 && y >= c.y && y < c.y + 5) {
          if (tiles[y][x] !== "wall") return false;
        } else if (tiles[y][x] !== "wall" && !isEliteCorridorTile(c, x, y)) {
          return false;
        }
      }
    }
    for (let i = 1; i <= c.len; i += 1) {
      const p = { x: c.door.x + c.dir.x * i, y: c.door.y + c.dir.y * i };
      if (!insideWorld(p.x, p.y) || tiles[p.y][p.x] !== "wall") return false;
    }
    const attach = { x: c.door.x + c.dir.x * (c.len + 1), y: c.door.y + c.dir.y * (c.len + 1) };
    if (!insideWorld(attach.x, attach.y) || tiles[attach.y][attach.x] === "wall") return false;
    if (protectedPoints.some(function (p) { return pointInsideRect(p, c.x, c.y, 5, 5); })) return false;
    if (rectsOverlap(c.x, c.y, 5, 5, bossRoom.x, bossRoom.y, bossRoom.w, bossRoom.h)) return false;
    return true;
  }

  function isEliteCorridorTile(c, x, y) {
    for (let i = 1; i <= c.len + 1; i += 1) {
      if (x === c.door.x + c.dir.x * i && y === c.door.y + c.dir.y * i) return true;
    }
    return false;
  }

  function carveEliteRoom(c, tiles) {
    for (let y = c.y; y < c.y + 5; y += 1) {
      for (let x = c.x; x < c.x + 5; x += 1) {
        const inner = x > c.x && x < c.x + 4 && y > c.y && y < c.y + 4;
        tiles[y][x] = inner ? "floor" : "wall";
      }
    }
    tiles[c.door.y][c.door.x] = "floor";
    for (let i = 1; i <= c.len; i += 1) tiles[c.door.y + c.dir.y * i][c.door.x + c.dir.x * i] = "floor";
  }

  function rollbackEliteRoom(c, tiles) {
    for (let y = c.y; y < c.y + 5; y += 1) for (let x = c.x; x < c.x + 5; x += 1) tiles[y][x] = "wall";
    for (let i = 1; i <= c.len; i += 1) tiles[c.door.y + c.dir.y * i][c.door.x + c.dir.x * i] = "wall";
  }

  function eliteTemplate(floor, index) {
    const avg = averageEnemyStats(floor);
    const base = ENEMIES[floor][index % ENEMIES[floor].length];
    return {
      id: base.id + "_elite_" + floor + "_" + index,
      spriteId: base.id,
      name: ELITE_NAMES[floor][index % ELITE_NAMES[floor].length],
      hp: Math.ceil(avg.hp * 1.8),
      mp: Math.ceil(avg.mp * 1.8),
      atk: Math.ceil(avg.atk * 1.8),
      def: Math.ceil(avg.def * 1.8),
      spd: Math.ceil(avg.spd * 1.8),
      lck: Math.ceil(avg.lck * 1.8),
      xp: 35 * floor,
      gold: [Math.ceil(avg.goldMin * 2), Math.ceil(avg.goldMax * 2)],
      mechanic: index % 3 === 0 ? "guard" : index % 3 === 1 ? "fury" : "bleed"
    };
  }

  function averageEnemyStats(floor) {
    const list = ENEMIES[floor];
    const total = list.reduce(function (sum, enemy) {
      sum.hp += enemy.hp; sum.mp += enemy.mp; sum.atk += enemy.atk; sum.def += enemy.def;
      sum.spd += enemy.spd; sum.lck += enemy.lck; sum.xp += enemy.xp;
      sum.goldMin += enemy.gold[0]; sum.goldMax += enemy.gold[1];
      return sum;
    }, { hp: 0, mp: 0, atk: 0, def: 0, spd: 0, lck: 0, xp: 0, goldMin: 0, goldMax: 0 });
    Object.keys(total).forEach(function (key) { total[key] = total[key] / list.length; });
    return total;
  }

  function isReachable(tiles, start, target) {
    const seen = Array.from({ length: WORLD_SIZE }, function () { return Array(WORLD_SIZE).fill(false); });
    const queue = [start];
    seen[start.y][start.x] = true;
    for (let i = 0; i < queue.length; i += 1) {
      const p = queue[i];
      if (p.x === target.x && p.y === target.y) return true;
      [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }].forEach(function (d) {
        const nx = p.x + d.x;
        const ny = p.y + d.y;
        if (!insideWorld(nx, ny) || seen[ny][nx] || tiles[ny][nx] === "wall") return;
        seen[ny][nx] = true;
        queue.push({ x: nx, y: ny });
      });
    }
    return false;
  }

  function insideWorld(x, y) {
    return x >= 0 && y >= 0 && x < WORLD_SIZE && y < WORLD_SIZE;
  }

  function pointInsideRect(p, x, y, w, h) {
    return p && p.x >= x && p.y >= y && p.x < x + w && p.y < y + h;
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(app.rng() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function uid(prefix) {
    return prefix + "_" + Math.random().toString(36).slice(2, 10);
  }

  function isCompatibleDungeon(dungeon) {
    return dungeon && dungeon.width === WORLD_SIZE && dungeon.height === WORLD_SIZE;
  }

  function itemRef(entry) {
    const item = entry && ITEMS[entry.id];
    return item && item.type === "equipment" ? entry.uid : entry.id;
  }

  function createItemEntry(id, qty) {
    const entry = { id, qty };
    if (ITEMS[id] && ITEMS[id].type === "equipment") entry.uid = uid("item");
    return entry;
  }

  function normalizeItemInstances() {
    if (!app.hero) return;
    app.hero.inventory = (app.hero.inventory || []).map(normalizeItemEntry);
    app.storage = (app.storage || []).map(normalizeItemEntry);
    Object.keys(app.hero.equipment || {}).forEach(function (slot) {
      const ref = app.hero.equipment[slot];
      if (!ref) return;
      const alreadyUnique = app.hero.inventory.some(function (entry) { return entry.uid === ref; });
      if (alreadyUnique) return;
      const entry = app.hero.inventory.find(function (candidate) {
        return candidate.id === ref && ITEMS[candidate.id] && ITEMS[candidate.id].slot === slot;
      });
      app.hero.equipment[slot] = entry ? entry.uid : null;
    });
  }

  function normalizeItemEntry(entry) {
    const item = ITEMS[entry.id];
    if (item && item.type === "equipment" && !entry.uid) entry.uid = uid("item");
    return entry;
  }

  function updateVisibility() {
    if (app.isDevMode) {
      const vDev = app.dungeon.visibility;
      for (let yy = 0; yy < WORLD_SIZE; yy += 1) {
        for (let xx = 0; xx < WORLD_SIZE; xx += 1) {
          vDev.visible[yy][xx] = true;
          vDev.revealed[yy][xx] = true;
        }
      }
      return;
    }
    const r = app.floor === 4 ? 1 : stats().lck > 12 ? 3 : 2;
    const v = app.dungeon.visibility;
    for (let y = 0; y < WORLD_SIZE; y += 1) for (let x = 0; x < WORLD_SIZE; x += 1) v.visible[y][x] = false;
    for (let y = app.player.y - r; y <= app.player.y + r; y += 1) {
      for (let x = app.player.x - r; x <= app.player.x + r; x += 1) {
        if (x < 0 || y < 0 || x >= WORLD_SIZE || y >= WORLD_SIZE) continue;
        if (Math.abs(app.player.x - x) + Math.abs(app.player.y - y) <= r) {
          v.visible[y][x] = true;
          v.revealed[y][x] = true;
        }
      }
    }
  }

  function handleKeys(now) {
    if (app.isDevMode) {
      if (take("debug_toggle")) {
        app.debugConsole = !app.debugConsole;
        renderHud();
      }
      if (take("debug_export")) exportDevState();
      if (take("debug_regen")) regenerateDevFloor();
    }
    if (app.mode === "EXPLORATION") {
      const movement = takeLatestMovementAction();
      if (movement) handleMovementPress(movement, now);
      if (take("confirm")) {
        clearAutoWalkSignal();
        stopAutoWalk();
        interact();
      }
      if (take("escape") || take("inventory")) {
        stopAutoWalk();
        setMode("MENU");
      }
      if (take("storage")) {
        stopAutoWalk();
        setMode("STORAGE");
      }
    } else if (app.mode === "MENU") {
      stopAutoWalk();
      if (take("escape") || take("inventory")) {
        if (app.contextMenu) closeContextMenu();
        else setMode("EXPLORATION");
      }
      if (take("storage")) setMode("STORAGE");
      handleInventoryKeyboard();
    } else if (app.mode === "STORAGE") {
      stopAutoWalk();
      if (take("escape") || take("storage")) {
        if (app.contextMenu) closeContextMenu();
        else setMode("EXPLORATION");
      }
      if (take("inventory")) setMode("MENU");
      handleStorageKeyboard();
    } else if (app.mode === "BATTLE") {
      stopAutoWalk();
      if (app.battle && app.battle.menu === "skills") {
        if (take("back")) battleAction("back_actions");
        const visibleSkills = unlockedSkills();
        for (let i = 1; i <= visibleSkills.length; i += 1) {
          if (take("slot" + i)) battleAction("skill:" + visibleSkills[i - 1].id);
        }
      } else {
        if (take("slot1")) battleAction("attack");
        if (take("slot2")) battleAction("skill_menu");
        if (take("slot3")) battleAction("item_hp");
        if (take("slot4")) battleAction("item_mp");
        if (take("slot5")) battleAction("flee");
      }
    }
  }

  function take(action) {
    if (!once.has(action)) return false;
    once.delete(action);
    return true;
  }

  function isMovementAction(action) {
    return Object.prototype.hasOwnProperty.call(MOVEMENT_ACTIONS, action);
  }

  function rememberMovementPress(action) {
    forgetMovementPress(action);
    movementPressOrder.push(action);
  }

  function forgetMovementPress(action) {
    const index = movementPressOrder.indexOf(action);
    if (index >= 0) movementPressOrder.splice(index, 1);
  }

  function takeLatestMovementAction() {
    let latest = null;
    for (let i = movementPressOrder.length - 1; i >= 0; i -= 1) {
      if (once.has(movementPressOrder[i])) {
        latest = movementPressOrder[i];
        break;
      }
    }
    Object.keys(MOVEMENT_ACTIONS).forEach(function (action) { once.delete(action); });
    return latest;
  }

  function handleMovementPress(direction, now) {
    const delta = MOVEMENT_ACTIONS[direction];
    clearAutoWalkSignal();
    stopAutoWalk();
    move(delta.dx, delta.dy);
    if (app.mode !== "EXPLORATION" || !pressed.has(direction)) return;
    autoWalk.direction = direction;
    autoWalk.holdStartedAt = now;
    autoWalk.nextStepAt = now + HOLD_THRESHOLD_MS + STEP_INTERVAL_MS;
  }

  function updateAutoWalk(now) {
    if (!autoWalk.direction) return;
    if (app.mode !== "EXPLORATION" || !pressed.has(autoWalk.direction)) {
      stopAutoWalk();
      return;
    }
    if (now < autoWalk.holdStartedAt + HOLD_THRESHOLD_MS) return;
    autoWalk.active = true;
    if (now < autoWalk.nextStepAt) return;
    const stopSignal = autoWalkStopSignal(autoWalk.direction);
    if (stopSignal) {
      stopAutoWalk(stopSignal);
      return;
    }
    const delta = MOVEMENT_ACTIONS[autoWalk.direction];
    move(delta.dx, delta.dy);
    if (app.mode !== "EXPLORATION") {
      stopAutoWalk();
      return;
    }
    autoWalk.nextStepAt = now + STEP_INTERVAL_MS;
  }

  function releaseAutoWalkDirection(direction) {
    if (!isMovementAction(direction) || autoWalk.direction !== direction) return;
    const fallback = latestHeldMovementAction();
    stopAutoWalk();
    if (fallback && app.mode === "EXPLORATION") {
      const now = performance.now();
      autoWalk.direction = fallback;
      autoWalk.holdStartedAt = now;
      autoWalk.nextStepAt = now + HOLD_THRESHOLD_MS + STEP_INTERVAL_MS;
    }
  }

  function latestHeldMovementAction() {
    for (let i = movementPressOrder.length - 1; i >= 0; i -= 1) {
      if (pressed.has(movementPressOrder[i])) return movementPressOrder[i];
    }
    return null;
  }

  function stopAutoWalk(signal) {
    if (signal && autoWalk.active) showAutoWalkSignal(signal);
    autoWalk.active = false;
    autoWalk.direction = null;
    autoWalk.holdStartedAt = 0;
    autoWalk.nextStepAt = 0;
  }

  function autoWalkStopSignal(direction) {
    const delta = MOVEMENT_ACTIONS[direction];
    if (!delta || !app.dungeon || !app.player) return { type: "silent" };
    const nx = app.player.x + delta.dx;
    const ny = app.player.y + delta.dy;
    if (!isAutoWalkTileWalkable(nx, ny)) return { type: "silent" };
    if (isCompletelyUnknownTile(nx, ny)) return { type: "silent" };
    const enemySignal = enemyNearDestinationSignal(nx, ny);
    if (enemySignal) return enemySignal;
    const interactableSignal = autoWalkInteractableSignal(nx, ny);
    if (interactableSignal) return interactableSignal;
    return null;
  }

  function isAutoWalkTileWalkable(x, y) {
    return x >= 0 && y >= 0 && x < WORLD_SIZE && y < WORLD_SIZE && app.dungeon.tiles[y][x] !== "wall";
  }

  function isCompletelyUnknownTile(x, y) {
    const visibility = app.dungeon.visibility;
    return !visibility.revealed[y][x] && !visibility.visible[y][x];
  }

  function hasAutoWalkInteractable(x, y) {
    return autoWalkInteractableSignal(x, y) !== null;
  }

  function hasEnemyNearDestination(x, y) {
    return enemyNearDestinationSignal(x, y) !== null;
  }

  function enemyNearDestinationSignal(x, y) {
    const ent = app.dungeon.entities.find(function (ent) {
      if (!["enemy", "elite", "boss"].includes(ent.kind)) return false;
      if (ent.x === x && ent.y === y) return false;
      return Math.abs(ent.x - x) <= 1 && Math.abs(ent.y - y) <= 1;
    });
    return ent ? { type: "enemy", targetX: ent.x, targetY: ent.y } : null;
  }

  function autoWalkInteractableSignal(x, y) {
    const tile = app.dungeon.tiles[y][x];
    if (tile === "stairs" || tile === "stairs_up") return { type: "stairs", targetX: x, targetY: y };
    const ent = entityAt(x, y);
    if (!ent) return null;
    if (ent.kind === "chest") return { type: ent.trapped ? "trapped_chest" : "chest", targetX: x, targetY: y };
    if (ent.kind === "elite_chest") return { type: "elite_chest", targetX: x, targetY: y };
    if (ent.kind === "shrine") return { type: "shrine", targetX: x, targetY: y };
    if (ent.kind === "npc") return { type: "npc", targetX: x, targetY: y };
    if (ent.kind === "item" || ent.kind === "pickup") return { type: "item", targetX: x, targetY: y };
    if (ent.kind === "special_door") return { type: "special_door", targetX: x, targetY: y };
    if (ent.kind === "door") return { type: "stairs", targetX: x, targetY: y };
    return null;
  }

  function showAutoWalkSignal(signal) {
    if (!signal || signal.type === "silent" || app.mode !== "EXPLORATION") return;
    app.autoWalkSignal = {
      type: signal.type,
      targetX: signal.targetX,
      targetY: signal.targetY,
      startedAt: performance.now()
    };
  }

  function clearAutoWalkSignal() {
    app.autoWalkSignal = null;
  }

  function move(dx, dy) {
    if (dx > 0) app.facing = "east";
    if (dx < 0) app.facing = "west";
    if (dy > 0) app.facing = "south";
    if (dy < 0) app.facing = "north";
    const nx = app.player.x + dx;
    const ny = app.player.y + dy;
    if (nx < 0 || ny < 0 || nx >= WORLD_SIZE || ny >= WORLD_SIZE || app.dungeon.tiles[ny][nx] === "wall") {
      message("Uma parede bloqueia o caminho.");
      return;
    }
    const ent = entityAt(nx, ny);
    if (ent && (ent.kind === "enemy" || ent.kind === "boss" || ent.kind === "elite")) {
      stopAutoWalk();
      startBattle(ent);
      return;
    }
    app.player.x = nx;
    app.player.y = ny;
    updateCameraAfterMove();
    app.lootToast = null;
    tileEffect();
    updateVisibility();
    renderHud();
  }

  function interact() {
    const tile = app.dungeon.tiles[app.player.y][app.player.x];
    if (tile === "stairs" || tile === "stairs_up") {
      tileEffect();
      return;
    }
    const ent = entityAt(app.player.x, app.player.y);
    if (!ent) {
      message("Nada para interagir aqui.");
      return;
    }
    if (ent.kind === "chest" || ent.kind === "elite_chest") openChest(ent);
    if (ent.kind === "shrine") {
      if (!confirmShrineUse()) return;
      const refillStored = restoreAtShrine();
      respawnEnemies();
      saveGame({ kind: "shrine" });
      renderHud();
      message("Santuario: HP/MP restaurados, pocoes repostas e inimigos retornaram." + (refillStored ? " Inventario cheio. Pocoes enviadas ao bau." : ""));
    }
  }

  function entityAt(x, y) {
    return app.dungeon.entities.find(function (ent) { return ent.x === x && ent.y === y; });
  }

  function normalizeShrines(dungeon) {
    if (!dungeon || !dungeon.entities) return;
    let count = 0;
    dungeon.entities = dungeon.entities.filter(function (ent) {
      if (ent.kind !== "shrine") return true;
      count += 1;
      return count <= 3;
    });
  }

  function ensureEnemySpawnSlots(dungeon) {
    if (!dungeon || !dungeon.entities) return [];
    const enemyEntities = dungeon.entities.filter(function (ent) { return ent.kind === "enemy"; });
    if (!Array.isArray(dungeon.enemySpawnSlots)) dungeon.enemySpawnSlots = [];
    const slotsById = new Map(dungeon.enemySpawnSlots.map(function (slot) { return [slot.slotId, slot]; }));
    enemyEntities.forEach(function (ent, index) {
      if (!ent.spawnSlotId) ent.spawnSlotId = "floor" + (dungeon.floor || app.floor) + "_slot_" + index;
      const existing = slotsById.get(ent.spawnSlotId);
      const respawnCount = existing ? existing.respawnCount || 0 : ent.respawnCount || 0;
      ent.respawnCount = respawnCount;
      if (existing) {
        existing.x = existing.x || ent.x;
        existing.y = existing.y || ent.y;
        existing.templateId = existing.templateId || (ent.template && ent.template.id);
      }
      else {
        const slot = {
          slotId: ent.spawnSlotId,
          x: ent.x,
          y: ent.y,
          respawnCount,
          templateId: ent.template && ent.template.id
        };
        dungeon.enemySpawnSlots.push(slot);
        slotsById.set(slot.slotId, slot);
      }
    });
    return dungeon.enemySpawnSlots;
  }

  function enemyTemplateById(floor, id) {
    return (ENEMIES[floor] || []).find(function (template) { return template.id === id; });
  }

  function confirmShrineUse() {
    if (typeof window.confirm !== "function") {
      app.shrineWarned = true;
      return true;
    }
    if (!app.shrineWarned) {
      const ok = window.confirm(
        "SANTUARIO ANTIGO\n\n" +
        "\"A magia deste lugar tem um custo.\"\n\n" +
        "Salvar aqui ira:\n" +
        "- Registrar seu progresso\n" +
        "- Restaurar HP e MP\n" +
        "- Restaurar inimigos comuns derrotados do andar\n\n" +
        "Inimigos derrotados repetidamente darao menos XP e itens.\n\n" +
        "Salvar?"
      );
      if (ok) app.shrineWarned = true;
      return ok;
    }
    return window.confirm("Salvar e restaurar inimigos? [S/N]");
  }

  function respawnEnemies() {
    const dungeon = app.dungeon;
    const floor = app.floor;
    const slots = ensureEnemySpawnSlots(dungeon);
    const liveEnemies = dungeon.entities.filter(function (ent) { return ent.kind === "enemy"; });
    const liveBySlot = new Set(liveEnemies.map(function (ent) { return ent.spawnSlotId; }));
    const occupied = [{ x: app.player.x, y: app.player.y }, dungeon.stairs];
    dungeon.entities.forEach(function (ent) {
      if (ent.kind !== "enemy" || liveBySlot.has(ent.spawnSlotId)) occupied.push({ x: ent.x, y: ent.y });
    });
    slots.forEach(function (slot) {
      if (liveBySlot.has(slot.slotId)) return;
      if (!dungeon.tiles[slot.y] || dungeon.tiles[slot.y][slot.x] === "wall" || occupied.some(function (p) { return p && p.x === slot.x && p.y === slot.y; })) return;
      slot.respawnCount = (slot.respawnCount || 0) + 1;
      const template = enemyTemplateById(floor, slot.templateId) || pick(ENEMIES[floor]);
      slot.templateId = template.id;
      dungeon.entities.push({
        id: uid("enemy"),
        kind: "enemy",
        x: slot.x,
        y: slot.y,
        template,
        spawnSlotId: slot.slotId,
        respawnCount: slot.respawnCount
      });
      occupied.push({ x: slot.x, y: slot.y });
    });
  }

  function restoreAtShrine() {
    const s = stats();
    app.hero.hp = s.hpMax;
    app.hero.mp = s.mpMax;
    const diff = currentDifficulty().id;
    const potionTarget = diff === "easy" ? 4 : diff === "hard" ? 2 : 3;
    const sentToStorage = [
      refillPotion("hp_potion", potionTarget),
      refillPotion("mp_potion", potionTarget),
      diff === "easy" && itemCount("antidote") <= 0 ? refillPotion("antidote", 2) : diff === "normal" && itemCount("antidote") <= 0 ? refillPotion("antidote", 1) : false
    ].some(Boolean);
    return sentToStorage;
  }

  function refillPotion(id, targetQty) {
    const entry = app.hero.inventory.find(function (slot) { return slot.id === id; });
    const currentQty = entry ? entry.qty || 0 : 0;
    if (currentQty >= targetQty) return false;
    const needed = targetQty - currentQty;
    if (entry) {
      entry.qty = targetQty;
      return false;
    }
    if (addItem(id, needed)) return false;
    return addStoredItem(id, needed);
  }

  function openChest(chest) {
    if (chest.opened) {
      message("O bau esta vazio.");
      return;
    }
    if (chest.kind === "elite_chest" && !eliteRoomCleared(chest.roomId)) {
      message("O bau especial esta protegido pelo Guardiao.");
      return;
    }
    chest.opened = true;
    if (chest.kind === "elite_chest") return openEliteChest(chest);
    if (chest.trapped) {
      const dmg = devIncomingDamage(8 + app.floor * 4);
      app.hero.hp -= dmg;
      message("Armadilha! Voce perde " + dmg + " HP.");
      if (app.hero.hp <= 0) return gameOver();
    }
    if (addItem(chest.loot, 1)) {
      showLootToast(chest.loot);
      message("Bau aberto: " + ITEMS[chest.loot].name + ".");
    }
    else {
      chest.opened = false;
      message("Inventario cheio. O loot ficou no bau.");
    }
    renderHud();
  }

  function openEliteChest(chest) {
    if (!addItem(chest.loot, 1)) {
      chest.opened = false;
      message("Inventario cheio. O loot ficou no bau especial.");
      return;
    }
    const room = eliteRoomById(chest.roomId);
    if (room) room.opened = true;
    const gold = devReward(difficultyReward(chest.gold || 0, "gold"));
    app.hero.gold += gold;
    for (let i = 0; i < (chest.potions || 1); i += 1) addItem(app.rng() < 0.5 ? "hp_potion" : "mp_potion", 1);
    if (currentDifficulty().id === "easy" && app.rng() < 0.05) addItem("safe_retreat", 1);
    showLootToast(chest.loot);
    message("Bau especial: " + ITEMS[chest.loot].name + ", +" + gold + " ouro" + (app.isDevMode ? " x3" : "") + ".");
    renderHud();
  }

  function eliteRoomCleared(roomId) {
    const room = eliteRoomById(roomId);
    if (room && room.guardianDefeated) return true;
    return !app.dungeon.entities.some(function (ent) { return ent.kind === "elite" && ent.roomId === roomId; });
  }

  function eliteRoomById(roomId) {
    return (app.dungeon.eliteRooms || []).find(function (room) { return room.id === roomId; });
  }

  function tileEffect() {
    const tile = app.dungeon.tiles[app.player.y][app.player.x];
    if (tile === "lava") {
      app.hero.hp -= devIncomingDamage(5);
      message("O magma queima seus pes.");
      if (app.hero.hp <= 0) gameOver();
    }
    if (tile === "stairs") {
      if (!app.dungeon.bossUnlocked && !app.isDevMode) return message("A escada esta selada pelo chefe deste andar.");
      if (app.isDevMode && !app.dungeon.bossUnlocked) grantDevFloorKey(app.floor);
      if (app.floor === 4) {
        if (!app.isDevMode) localStorage.removeItem(SAVE_KEY);
        setMode("VICTORY");
        return;
      }
      if (!confirmFloorAdvance(app.floor + 1)) return;
      enterFloor(app.floor + 1, true, "fromAbove");
    }
    if (tile === "stairs_up" && app.floor > 1) {
      enterFloor(app.floor - 1, false, "fromBelow");
    }
  }

  function confirmFloorAdvance(nextFloor) {
    if (typeof window.confirm !== "function") return true;
    return window.confirm(
      "ESCADAS PARA O ANDAR " + nextFloor + "\n\n" +
      "Avancar para o proximo andar?\n\n" +
      "Seu progresso sera salvo automaticamente.\n" +
      "Inimigos do andar atual serao deixados para tras."
    );
  }

  function grantDevFloorKey(floor) {
    const bossData = BOSSES[floor];
    if (!bossData) return;
    if (!app.hero.inventory.some(function (entry) { return entry.id === bossData.seal; })) {
      addItem(bossData.seal, 1);
      message("[DEV] Chave do andar " + floor + " concedida automaticamente.");
    }
    app.dungeon.bossUnlocked = true;
  }

  function regenerateDevFloor() {
    if (!app.isDevMode || app.mode === "BATTLE") return;
    delete app.floors[app.floor];
    app.rng = rand(app.seed + app.floor * 17 + Math.floor(performance.now()));
    app.dungeon = createDungeon(app.floor);
    normalizeShrines(app.dungeon);
    app.floors[app.floor] = app.dungeon;
    app.player = { x: app.dungeon.start.x, y: app.dungeon.start.y };
    app.camera = initialCameraForPlayer();
    updateVisibility();
    renderHud();
    message("[DEV] Andar regenerado.");
  }

  function exportDevState() {
    if (!app.isDevMode || !app.debugConsole) return;
    const payload = JSON.stringify({
      isDevMode: true,
      floor: app.floor,
      seed: app.seed,
      player: app.player,
      camera: app.camera,
      hero: app.hero,
      enemies: enemyCounts()
    }, null, 2);
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(payload).then(function () {
        message("[DEV] Estado copiado para clipboard.");
      }).catch(function () {
        console.log(payload);
        message("[DEV] Clipboard indisponivel. Estado no console.");
      });
    } else {
      console.log(payload);
      message("[DEV] Clipboard indisponivel. Estado no console.");
    }
  }

  function startBattle(ent) {
    clearAutoWalkSignal();
    const t = ent.template;
    const hpMax = ent.kind === "boss" && currentDifficulty().id === "hard" ? Math.ceil(t.hp * 1.15) : t.hp;
    app.battle = {
      sourceId: ent.id,
      enemy: Object.assign({}, t, { isBoss: ent.kind === "boss", isElite: ent.kind === "elite", respawnCount: ent.respawnCount || 0, hp: hpMax, hpMax, mpMax: t.mp, turn: 0, atkBonus: 0, defBonus: 0 }),
      log: [t.name + " apareceu!"],
      menu: "actions",
      shieldTurns: 0,
      lastStandTurns: 0,
      lastStandFlash: 0,
      bossIntroUntil: ent.kind === "boss" ? performance.now() + 2000 : 0,
      visualNotice: null,
      infernoUsed: false
    };
    setMode("BATTLE");
  }

  function battleAction(action) {
    if (!app.battle || app.mode !== "BATTLE") return;
    if (app.battle.bossIntroUntil && performance.now() < app.battle.bossIntroUntil) return;
    const enemy = app.battle.enemy;
    const s = stats();
    if (action === "skill_menu") {
      app.battle.menu = "skills";
      return;
    }
    if (action === "back_actions") {
      app.battle.menu = "actions";
      return;
    }
    if (action === "flee") {
      const chance = clamp(s.spd / Math.max(1, enemy.spd) * 0.45, 0.15, 0.85);
      if (app.rng() < chance) {
        app.battle.log.push("Voce fugiu.");
        setMode("EXPLORATION");
        return;
      }
      app.battle.log.push("A fuga falhou.");
      enemyTurn();
      return finishBattleRound();
    }
    if (action === "item_hp" || action === "item_mp") {
      const itemId = action === "item_hp" ? "hp_potion" : "mp_potion";
      if (itemCount(itemId) <= 0) {
        app.battle.log.push("Voce nao tem " + ITEMS[itemId].name + ".");
        return;
      }
      useBattleItem(itemId);
      enemyTurn();
      return finishBattleRound();
    }
    if (action.indexOf("skill:") === 0) {
      const skill = SKILLS.find(function (entry) { return entry.id === action.slice(6); });
      if (!skill || !canUseSkill(skill)) return;
      app.battle.menu = "actions";
      const queue = s.spd >= enemy.spd ? ["hero", "enemy"] : ["enemy", "hero"];
      queue.forEach(function (actor) {
        if (app.hero.hp <= 0 || enemy.hp <= 0) return;
        if (actor === "hero") castSkill(skill);
        else enemyTurn();
      });
      return finishBattleRound();
    }
    const queue = s.spd >= enemy.spd ? ["hero", "enemy"] : ["enemy", "hero"];
    queue.forEach(function (actor) {
      if (app.hero.hp <= 0 || enemy.hp <= 0) return;
      if (actor === "hero") heroTurn(action);
      else enemyTurn();
    });
    finishBattleRound();
  }

  function heroTurn(action) {
    const enemy = app.battle.enemy;
    const s = stats();
    let dmg = damage(s.atk, enemy.def);
    if (app.rng() < heroCritChance(s)) {
      dmg *= 2;
      app.battle.devCritical = true;
      app.battle.visualNotice = { text: "CRITICO!", color: "#f2c94c", expiresAt: performance.now() + 700 };
      app.battle.log.push("Critico!");
    }
    dmg = bossAdjustedIncomingDamage(dmg, enemy, "physical");
    enemy.hp -= dmg;
    app.battle.log.push("Voce causa " + dmg + ".");
  }

  function enemyTurn() {
    const enemy = app.battle.enemy;
    const s = stats();
    enemy.turn += 1;
    if (enemy.isBoss) bossMechanic(enemy);
    if (enemy.isElite) eliteMechanic(enemy);
    const heroDef = app.battle.shieldTurns > 0 ? Math.floor(s.def * 1.5) : s.def;
    let dmg = damage(enemy.atk + enemy.atkBonus, heroDef);
    if (app.rng() < enemyCritChance()) {
      dmg *= 2;
      app.battle.log.push("Critico inimigo!");
    }
    dmg = applyHeroDamage(dmg);
    app.battle.log.push(enemy.name + " causa " + dmg + ".");
    if (app.battle.shieldTurns > 0) {
      app.battle.shieldTurns -= 1;
      if (app.battle.shieldTurns === 0) app.battle.log.push("Magic Shield acabou.");
    }
    if (app.battle.lastStandTurns > 0) {
      app.battle.lastStandTurns -= 1;
      if (app.battle.lastStandTurns === 0) app.battle.log.push("Last Stand acabou.");
    }
  }

  function applyHeroDamage(amount) {
    amount = devIncomingDamage(amount);
    if (app.battle && app.battle.lastStandTurns > 0 && app.hero.hp - amount <= 0) {
      app.hero.hp = 1;
      app.battle.lastStandTurns = 0;
      app.battle.lastStandFlash = 12;
      app.battle.log.push("Last Stand salvou Theron.");
      return amount;
    }
    app.hero.hp -= amount;
    return amount;
  }

  function castSkill(skill) {
    const enemy = app.battle.enemy;
    const s = stats();
    const cost = skillCost(skill, s);
    if (app.hero.mp < cost) {
      app.battle.log.push("MP insuficiente para " + skill.name + ".");
      return;
    }
    if (skill.kind === "heal") {
      app.hero.mp -= cost;
      const amount = Math.ceil(s.hpMax * skill.power);
      app.hero.hp = clamp(app.hero.hp + amount, 0, s.hpMax);
      app.battle.log.push(skill.name + " cura " + amount + " HP.");
      return;
    }
    if (skill.kind === "shield") {
      app.hero.mp -= cost;
      app.battle.shieldTurns = 3;
      app.battle.log.push(skill.name + " ativo por 3 rodadas.");
      return;
    }
    if (skill.kind === "last_stand") {
      app.hero.mp -= cost;
      app.battle.lastStandTurns = 4;
      app.battle.lastStandFlash = 0;
      app.battle.log.push(skill.name + " ativo por 4 turnos.");
      return;
    }
    if (skill.kind === "quick_slash") {
      app.hero.mp -= cost;
      let total = 0;
      for (let i = 0; i < 2; i += 1) {
        let hit = damage(s.atk * skill.power, enemy.def);
        if (app.rng() < heroCritChance(s)) {
          hit *= 2;
          app.battle.devCritical = true;
          app.battle.visualNotice = { text: "CRITICO!", color: "#f2c94c", expiresAt: performance.now() + 700 };
          app.battle.log.push("Critico!");
        }
        hit = bossAdjustedIncomingDamage(hit, enemy, "physical");
        enemy.hp -= hit;
        total += hit;
      }
      app.battle.log.push(skill.name + " acerta 2x e causa " + total + ".");
      return;
    }
    if (skill.kind === "drain") {
      app.hero.mp -= cost;
      const dmg = bossAdjustedIncomingDamage(damage(s.atk * skill.power, enemy.def), enemy, "shadow");
      enemy.hp -= dmg;
      const heal = Math.min(dmg, Math.ceil(s.hpMax * 0.5));
      app.hero.hp = clamp(app.hero.hp + heal, 0, s.hpMax);
      app.battle.log.push(skill.name + " causa " + dmg + " e cura " + heal + ".");
      return;
    }
    if (skill.kind === "inferno") {
      if (infernoAlreadyUsedThisFloor()) {
        app.battle.log.push(currentDifficulty().id === "hard" ? "Inferno ja foi usada neste andar." : "Inferno ja foi usada neste combate.");
        return;
      }
      const spent = app.hero.mp;
      const ratio = s.mpMax > 0 ? spent / s.mpMax : 0;
      app.hero.mp = 0;
      app.battle.infernoUsed = true;
      if (currentDifficulty().id === "hard") app.infernoFloorUsed[app.floor] = true;
      const dmg = bossAdjustedIncomingDamage(fireAdjustedDamage(damage(s.atk * skill.power * ratio, enemy.def), enemy), enemy, "fire");
      enemy.hp -= dmg;
      app.battle.log.push(skill.name + " consome " + spent + " MP e causa " + dmg + ".");
      return;
    }
    app.hero.mp -= cost;
    const raw = damage(s.atk * skill.power, enemy.def);
    const dmg = bossAdjustedIncomingDamage(skill.element === "fire" ? fireAdjustedDamage(raw, enemy) : raw, enemy, skill.element || "magic");
    enemy.hp -= dmg;
    app.battle.log.push(skill.name + " causa " + dmg + ".");
  }

  function fireAdjustedDamage(dmg, enemy) {
    if (enemy.id === "young_dragon") {
      app.battle.visualNotice = { text: "RESISTIU!", color: "#ff6d3a", expiresAt: performance.now() + 900 };
      return Math.max(1, Math.ceil(dmg * 0.5));
    }
    return dmg;
  }

  function bossAdjustedIncomingDamage(dmg, enemy, kind) {
    let result = dmg;
    if (enemy.id === "young_dragon" && kind === "physical") result = Math.ceil(result * 1.25);
    if (enemy.goldenMantleTurns > 0) result = Math.max(1, Math.ceil(result * 0.6));
    result = difficultyOutgoingDamage(result);
    result = devOutgoingDamage(result, enemy);
    return result;
  }

  function devOutgoingDamage(amount, enemy) {
    if (!app.isDevMode) return amount;
    const boosted = Math.max(1, amount * 3);
    const finalAmount = Math.min(Math.max(1, Math.ceil(boosted)), Math.max(1, enemy.hp));
    const color = app.battle && app.battle.devCritical ? "#a8d8e8" : "#9fd020";
    if (app.battle) {
      app.battle.devCritical = false;
      app.battle.visualNotice = { text: String(finalAmount), color, expiresAt: performance.now() + 800 };
    }
    return finalAmount;
  }

  function devIncomingDamage(amount) {
    amount = difficultyIncomingDamage(amount);
    if (!app.isDevMode) return amount;
    const reduced = Math.max(1, Math.ceil(amount / 3));
    if (app.battle) app.battle.visualNotice = { text: "-" + reduced, color: "#e0a020", expiresAt: performance.now() + 800 };
    return reduced;
  }

  function devReward(amount) {
    return app.isDevMode ? amount * 3 : amount;
  }

  function canUseSkill(skill) {
    if (!app.isDevMode && app.hero.level < skill.level) return false;
    if (skill.kind === "inferno" && infernoAlreadyUsedThisFloor()) return false;
    return app.hero.mp >= skillCost(skill, stats());
  }

  function infernoAlreadyUsedThisFloor() {
    if (!app.battle) return false;
    if (currentDifficulty().id === "hard") return app.infernoFloorUsed[app.floor] === true;
    return app.battle.infernoUsed === true;
  }

  function heroCritChance(s) {
    const base = currentDifficulty().id === "hard" ? 0.03 : 0.05;
    return base + Math.max(0, (s.lck || 0) - 4) / 100;
  }

  function enemyCritChance() {
    return currentDifficulty().id === "hard" ? 0.08 : 0.05;
  }

  function skillCost(skill, s) {
    if (skill.cost === "flat4") return 4;
    if (skill.cost === "flat5") return 5;
    if (skill.cost === "flat8") return 8;
    if (skill.cost === "flat10") return 10;
    if (skill.cost === "flat12") return 12;
    if (skill.cost === "flat16") return 16;
    if (skill.cost === "flat20") return 20;
    if (skill.cost === "allmp") return app.hero.mp;
    return 0;
  }

  function skillCostLabel(skill) {
    if (skill.cost === "allmp") return "todo MP";
    return skillCost(skill, stats()) + " MP";
  }

  function bossMechanic(enemy) {
    if (currentDifficulty().id === "easy" && (enemy.id === "slime_king" || enemy.id === "fallen_knight") && enemy.turn <= 2) return;
    if (enemy.mechanic === "regen" && enemy.hp < enemy.hpMax * 0.5 && !enemy.divided) {
      enemy.divided = true;
      enemy.def = Math.ceil(enemy.def * 1.5);
      app.battle.visualNotice = { text: "DIVISAO!", color: "#5fa060", expiresAt: performance.now() + 1200 };
      app.battle.log.push("Slimes menores protegem o rei. DEF +50%.");
    }
    if (enemy.mechanic === "buff" && enemy.turn % 2 === 0) {
      enemy.atkBonus += 2;
      app.battle.log.push("A espada amaldicoada brilha.");
    }
    if (enemy.id === "fallen_knight" && enemy.hp < enemy.hpMax * 0.3 && !enemy.defensiveEnrage) {
      enemy.defensiveEnrage = true;
      enemy.def = Math.ceil(enemy.def * 1.25);
      app.battle.visualNotice = { text: "JURAMENTO!", color: "#8a3fbf", expiresAt: performance.now() + 1000 };
      app.battle.log.push("O Cavaleiro Caido assume guarda defensiva.");
    }
    if (enemy.mechanic === "burn") {
      applyHeroDamage(3);
      app.battle.log.push("Chamas queimam por 3.");
    }
    if (enemy.mechanic === "finale" && enemy.hp < enemy.hpMax * 0.35) {
      enemy.atkBonus = Math.max(enemy.atkBonus, 8);
      app.battle.log.push("O Selador rompe o selo final.");
    }
    if (enemy.mechanic === "finale" && enemy.turn % 4 === 0) {
      app.battle.shieldTurns = 0;
      app.battle.lastStandTurns = 0;
      enemy.goldenMantleTurns = 2;
      app.battle.visualNotice = { text: "MANTO DOURADO", color: "#f0d040", expiresAt: performance.now() + 1200 };
      app.battle.log.push("O Selador dispersa buffs e veste o Manto Dourado.");
    }
    if (enemy.goldenMantleTurns > 0) enemy.goldenMantleTurns -= 1;
  }

  function eliteMechanic(enemy) {
    if (enemy.mechanic === "guard" && enemy.hp < enemy.hpMax * 0.5 && !enemy.guardRaised) {
      enemy.guardRaised = true;
      enemy.def += 3;
      app.battle.log.push(enemy.name + " ergue uma guarda dourada.");
    }
    if (enemy.mechanic === "fury" && enemy.turn % 2 === 0) {
      enemy.atkBonus += 1;
      app.battle.log.push(enemy.name + " entra em furia.");
    }
    if (enemy.mechanic === "bleed" && enemy.turn % 3 === 0) {
      app.hero.hp -= devIncomingDamage(3);
      app.battle.log.push("Feridas abertas causam 3 de dano.");
    }
  }

  function finishBattleRound() {
    if (app.hero.hp <= 0) return gameOver();
    if (app.battle.enemy.hp <= 0) return winBattle();
    applyPotionAccessoryBattleRegen();
    renderHud();
  }

  function applyPotionAccessoryBattleRegen() {
    const accessory = equippedItem("accessory");
    if (!accessory) return;
    const s = stats();
    if (accessory.id === "recovery_ring_reforged" && app.hero.hp < s.hpMax) {
      app.hero.hp = clamp(app.hero.hp + 1, 0, s.hpMax);
      app.battle.log.push("Anel da Recuperacao regenera 1 HP.");
    }
    if (accessory.id === "alchemy_belt_reforged" && app.hero.mp < s.mpMax) {
      app.hero.mp = clamp(app.hero.mp + 1, 0, s.mpMax);
      app.battle.log.push("Cinto Alquimico regenera 1 MP.");
    }
  }

  function winBattle() {
    const enemy = app.battle.enemy;
    const gold = rewardWithRespawnDecay(ri(enemy.gold[0], enemy.gold[1]), "gold", enemy);
    const xp = rewardWithRespawnDecay(enemy.xp, "xp", enemy);
    app.hero.xp += xp;
    app.hero.gold += gold;
    app.stats.kills += 1;
    const dropDecay = enemy.isBoss || enemy.isElite || !DECAY_APPLIES_TO_DROPS ? 1 : respawnDecayMultiplier(enemy.respawnCount);
    if (enemy.drops && app.rng() < (0.35 + stats().lck / 100) * dropDecay) {
      const drop = pick(enemy.drops);
      if (addItem(drop, 1)) showLootToast(drop);
    }
    if (enemy.isBoss) {
      addItem(enemy.seal, 1);
      if (addItem(enemy.drop, 1)) showLootToast(enemy.drop);
      if (currentDifficulty().id === "hard") addItem("safe_retreat", 1);
      app.dungeon.bossUnlocked = true;
    }
    if (enemy.isElite) {
      const source = app.dungeon.entities.find(function (ent) { return ent.id === app.battle.sourceId; });
      const room = source && eliteRoomById(source.roomId);
      if (room) room.guardianDefeated = true;
    }
    app.dungeon.entities = app.dungeon.entities.filter(function (ent) { return ent.id !== app.battle.sourceId; });
    levelUps().forEach(message);
    message(enemy.name + " caiu. +" + xp + " XP" + (app.isDevMode ? " x3" : "") + ", +" + gold + " ouro" + (app.isDevMode ? " x3" : "") + ".");
    setMode("EXPLORATION");
  }

  function gameOver() {
    if (app.isDevMode) {
      const s = stats();
      app.hero.hp = s.hpMax;
      app.hero.mp = s.mpMax;
      app.player = { x: app.dungeon.start.x, y: app.dungeon.start.y };
      app.camera = initialCameraForPlayer();
      app.battle = null;
      updateVisibility();
      saveGame();
      setMode("EXPLORATION");
      message("[DEV] Morte ignorada. Respawn no inicio do andar.");
      return;
    }
    localStorage.removeItem(SAVE_KEY);
    setMode("GAME_OVER");
  }

  function damage(atk, def) {
    return Math.max(1, Math.round(atk - def + ri(-2, 2)));
  }

  function useBattleItem(id) {
    const item = ITEMS[id];
    const s = stats();
    const restored = item.use.hp ? potionPower("hp", item) : potionPower("mp", item);
    if (item.use.hp) app.hero.hp = clamp(app.hero.hp + restored, 0, s.hpMax);
    if (item.use.mp) app.hero.mp = clamp(app.hero.mp + restored, 0, s.mpMax);
    removeItem(id, 1);
    app.battle.log.push(item.name + " usado. Recuperou " + restored + (item.use.hp ? " HP" : " MP") + ".");
  }

  function addItem(id, qty) {
    const item = ITEMS[id];
    if (!item) return false;
    let remaining = qty;
    if (item.stackable) {
      app.hero.inventory.forEach(function (slot) {
        if (remaining <= 0 || slot.id !== id) return;
        const room = STACK_MAX - (slot.qty || 0);
        const moved = Math.min(room, remaining);
        slot.qty += moved;
        remaining -= moved;
      });
    }
    const capacity = item.rarity === "legendary" || item.type === "key" ? INVENTORY_OVERLOAD_CAPACITY : INVENTORY_CAPACITY;
    while (remaining > 0 && app.hero.inventory.length < capacity) {
      const moved = item.stackable ? Math.min(STACK_MAX, remaining) : 1;
      app.hero.inventory.push(createItemEntry(id, moved));
      remaining -= moved;
    }
    return remaining <= 0;
  }

  function removeItem(ref, qty) {
    const entry = findInventoryEntry(ref);
    if (!entry) return false;
    entry.qty -= qty;
    if (entry.qty <= 0) app.hero.inventory = app.hero.inventory.filter(function (slot) { return slot !== entry; });
    return true;
  }

  function addStoredItem(id, qty) {
    const item = ITEMS[id];
    if (!item || item.type === "key") return false;
    let remaining = qty;
    if (item.stackable) {
      app.storage.forEach(function (slot) {
        if (remaining <= 0 || slot.id !== id) return;
        const room = STACK_MAX - (slot.qty || 0);
        const moved = Math.min(room, remaining);
        slot.qty += moved;
        remaining -= moved;
      });
    }
    while (remaining > 0 && app.storage.length < STORAGE_CAPACITY) {
      const moved = item.stackable ? Math.min(STACK_MAX, remaining) : 1;
      app.storage.push(createItemEntry(id, moved));
      remaining -= moved;
    }
    return remaining <= 0;
  }

  function removeStoredItem(ref, qty) {
    const entry = findStorageEntry(ref);
    if (!entry) return false;
    entry.qty -= qty;
    if (entry.qty <= 0) app.storage = app.storage.filter(function (slot) { return slot !== entry; });
    return true;
  }

  function sendItemToStorage(ref, partial) {
    const entry = findInventoryEntry(ref);
    if (!entry) return;
    const item = ITEMS[entry.id];
    if (!item) return;
    if (item.type === "key") {
      message("Itens-chave nao podem ser enviados para o bau.");
      return;
    }
    if (isEquipped(ref)) {
      message("Desequipe o item antes de envia-lo ao bau.");
      showInventory();
      return;
    }
    if (app.storage.length >= STORAGE_CAPACITY && !canMergeIntoStorage(entry.id)) {
      message("Bau cheio.");
      return;
    }
    const qty = transferQuantity(entry, partial);
    if (!qty) return;
    if (!addStoredItem(entry.id, qty)) {
      message("Bau cheio.");
      return;
    }
    removeItem(ref, qty);
    message(item.name + " enviado para o bau.");
    renderHud();
    renderCurrentInventoryScreen();
  }

  function sendItemToInventory(ref, partial) {
    const entry = findStorageEntry(ref);
    if (!entry) return;
    const item = ITEMS[entry.id];
    if (!item) return;
    const qty = transferQuantity(entry, partial);
    if (!qty) return;
    if (!addItem(entry.id, qty)) {
      message("Inventario cheio.");
      return;
    }
    removeStoredItem(ref, qty);
    message(item.name + " enviado para os itens.");
    renderHud();
    renderCurrentInventoryScreen();
  }

  function isEquipped(ref) {
    return Object.keys(app.hero.equipment).some(function (slot) {
      return app.hero.equipment[slot] === ref;
    });
  }

  function unequipItem(ref) {
    const entry = findInventoryEntry(ref);
    const item = entry && ITEMS[entry.id];
    if (!item || !item.slot || app.hero.equipment[item.slot] !== ref) return;
    app.hero.equipment[item.slot] = null;
    message(item.name + " desequipado.");
    renderHud();
    showInventory();
  }

  function unequipSlot(slot) {
    const ref = app.hero.equipment[slot];
    if (!ref) return;
    unequipItem(ref);
  }

  function itemCount(id) {
    const entry = app.hero.inventory.find(function (slot) { return slot.id === id; });
    return entry ? entry.qty : 0;
  }

  function useInventoryItem(ref) {
    const entry = findInventoryEntry(ref);
    if (!entry) return;
    const item = ITEMS[entry.id];
    if (!item) return;
    if (item.type === "equipment") {
      app.hero.equipment[item.slot] = entry.uid;
      message(item.name + " equipado.");
    } else if (item.type === "consumable") {
      const s = stats();
      if (item.use.hp && app.hero.hp >= s.hpMax && !window.confirm("HP ja esta cheio. Usar mesmo assim?")) return;
      if (item.use.mp && app.hero.mp >= s.mpMax && !window.confirm("MP ja esta cheio. Usar mesmo assim?")) return;
      if (item.use.hp) app.hero.hp = clamp(app.hero.hp + potionPower("hp", item), 0, s.hpMax);
      if (item.use.mp) app.hero.mp = clamp(app.hero.mp + potionPower("mp", item), 0, s.mpMax);
      if (item.use.retreat) {
        app.hero.hp = 1;
        app.player = { x: app.dungeon.start.x, y: app.dungeon.start.y };
        app.camera = initialCameraForPlayer();
        updateVisibility();
      }
      removeItem(entry.id, 1);
      message(item.name + " usado.");
    } else {
      message("Este item-chave nao pode ser usado.");
    }
    renderHud();
    if (app.mode === "MENU") showInventory();
  }

  function handleInventoryPrimary(ref) {
    const entry = findInventoryEntry(ref);
    const item = entry && ITEMS[entry.id];
    if (!item) return;
    if (item.type === "equipment") {
      useInventoryItem(ref);
      return;
    }
    if (item.type === "consumable") {
      openContextMenu("inventory", ref);
      return;
    }
    message("Item-chave: " + item.name + ".");
  }

  function handleStoragePrimary(ref) {
    openContextMenu("storage", ref);
  }

  function canMergeIntoStorage(id) {
    const item = ITEMS[id];
    return Boolean(item && item.stackable && app.storage.some(function (slot) {
      return slot.id === id && (slot.qty || 0) < STACK_MAX;
    }));
  }

  function transferQuantity(entry, partial) {
    const item = ITEMS[entry.id];
    const available = entry.qty || 1;
    if (!partial || !item || !item.stackable || available <= 1) return available;
    const raw = window.prompt("Quantidade para mover (1-" + available + "):", String(Math.ceil(available / 2)));
    if (raw === null) return 0;
    return clamp(Math.floor(Number(raw) || 0), 0, available);
  }

  function renderCurrentInventoryScreen() {
    closeContextMenu(false);
    if (app.mode === "MENU") showInventory();
    if (app.mode === "STORAGE") showStorage();
  }

  function useSlot(index) {
    const entry = app.hero.inventory[index];
    if (entry) useInventoryItem(itemRef(entry));
  }

  function findInventoryEntry(ref) {
    return app.hero.inventory.find(function (slot) {
      return slot.uid === ref || slot.id === ref;
    });
  }

  function findStorageEntry(ref) {
    return app.storage.find(function (slot) {
      return slot.uid === ref || slot.id === ref;
    });
  }

  function stats() {
    const result = Object.assign({}, app.hero.base);
    const bonuses = equipmentBonuses();
    Object.keys(bonuses).forEach(function (key) {
      result[key] = (result[key] || 0) + bonuses[key];
    });
    return result;
  }

  function equipmentBonuses() {
    const bonuses = { hpMax: 0, mpMax: 0, atk: 0, def: 0, spd: 0, lck: 0 };
    Object.keys(app.hero.equipment).forEach(function (slot) {
      const ref = app.hero.equipment[slot];
      if (!ref) return;
      const entry = findInventoryEntry(ref);
      const item = entry ? ITEMS[entry.id] : ITEMS[ref];
      if (!item) return;
      Object.keys(item.stats || {}).forEach(function (key) {
        bonuses[key] = (bonuses[key] || 0) + item.stats[key];
      });
    });
    return bonuses;
  }

  function equippedItem(slot) {
    if (!app.hero || !app.hero.equipment) return null;
    const ref = app.hero.equipment[slot];
    if (!ref) return null;
    const entry = findInventoryEntry(ref);
    return entry ? ITEMS[entry.id] : ITEMS[ref];
  }

  function levelUps() {
    const out = [];
    while (app.hero.xp >= xpNeeded(app.hero.level)) {
      app.hero.xp -= xpNeeded(app.hero.level);
      app.hero.level += 1;
      app.hero.base.hpMax += 6;
      if (app.rng() < 0.3) app.hero.base.hpMax += 1;
      app.hero.base.mpMax += 3;
      if (app.rng() < 0.25) app.hero.base.mpMax += 1;
      app.hero.base.atk += 2;
      if (app.rng() < 0.2) app.hero.base.atk += 1;
      app.hero.base.def += 1;
      if (app.rng() < 0.15) app.hero.base.def += 1;
      if (app.hero.level % 2 === 0) app.hero.base.spd += 1;
      if (app.hero.level % 3 === 0) app.hero.base.lck += 1;
      const s = stats();
      app.hero.hp = s.hpMax;
      app.hero.mp = s.mpMax;
      out.push("Level " + app.hero.level + "! HP e MP restaurados.");
    }
    return out;
  }

  function xpNeeded(level) {
    return Math.floor(30 * Math.pow(level, 1.35));
  }

  function renderHud() {
    if (!app.hero) {
      hud.innerHTML = "<div class='hero-id'><span class='theron-hud-icon' aria-hidden='true'></span><div><h2 class='hud-title'>THERON</h2><p class='muted'>Prisioneiro selado</p></div></div><p class='muted'>Escolha uma opcao.</p>";
      return;
    }
    const s = stats();
    const bonus = equipmentBonuses();
    hud.innerHTML =
      "<div class='hero-id'><span class='theron-hud-icon' aria-hidden='true'></span><div><h2 class='hud-title'>THERON</h2><p class='muted'>Mago-guerreiro</p></div></div>" +
      difficultyHudHtml() +
      row("Andar", app.floor + "/4") +
      row("Level", app.hero.level) + bar("HP", app.hero.hp, s.hpMax, "hp") + bar("MP", app.hero.mp, s.mpMax, "mp") +
      bar("XP", app.hero.xp, xpNeeded(app.hero.level), "xp") + "<hr>" +
      statBreakdownRow("HP Max", "hpMax", bonus) + statBreakdownRow("MP Max", "mpMax", bonus) +
      statBreakdownRow("ATK", "atk", bonus) + statBreakdownRow("DEF", "def", bonus) +
      statBreakdownRow("SPD", "spd", bonus) + statBreakdownRow("LCK", "lck", bonus) +
      row("Ouro", app.hero.gold) +
      renderMinimap() +
      renderDevConsole() +
      "<hr><p class='muted'>WASD/setas movem. Enter interage. I abre inventario. Em batalha: 1-5.</p>";
  }

  function difficultyHudHtml() {
    const d = currentDifficulty();
    return "<div class='difficulty-hud difficulty-" + d.id + "'><span>" + d.short + "</span><strong>" + d.name + "</strong></div>";
  }

  function renderDevConsole() {
    if (!app.isDevMode || !app.debugConsole || !app.player || !app.dungeon) return "";
    const cam = camera();
    const s = stats();
    const screenX = app.player.x - cam.x;
    const screenY = app.player.y - cam.y;
    const counts = enemyCounts();
    return "<hr><div class='dev-console'><strong>DEV CONSOLE</strong>" +
      row("World", app.player.x + "," + app.player.y) +
      row("Screen", screenX + "," + screenY) +
      row("Camera", cam.x + "," + cam.y) +
      row("Seed", app.seed + ":" + app.floor) +
      row("FPS", app.fps || "-") +
      row("HP/MP", app.hero.hp + "/" + s.hpMax + " | " + app.hero.mp + "/" + s.mpMax) +
      row("ATK/DEF", s.atk + "/" + s.def) +
      row("SPD/LCK", s.spd + "/" + s.lck) +
      row("XP", app.hero.xp + "/" + xpNeeded(app.hero.level)) +
      "<p class='muted'>" + Object.keys(counts).map(function (key) { return key + ": " + counts[key]; }).join("<br>") + "</p>" +
      "<p class='muted'>F2 exporta JSON. F3 regenera andar.</p></div>";
  }

  function enemyCounts() {
    const counts = {};
    if (!app.dungeon || !app.dungeon.entities) return counts;
    app.dungeon.entities.forEach(function (ent) {
      if (ent.kind !== "enemy" && ent.kind !== "elite" && ent.kind !== "boss") return;
      const key = ent.kind === "boss" ? "boss" : ent.template.name;
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }

  function renderMinimap() {
    if (!app.dungeon || !app.dungeon.visibility) return "";
    const cam = camera();
    const cells = [];
    for (let y = 0; y < WORLD_SIZE; y += 1) {
      for (let x = 0; x < WORLD_SIZE; x += 1) {
        const classes = ["mini-tile"];
        if (app.dungeon.visibility.revealed[y][x]) classes.push("explored");
        if (app.dungeon.stairs && app.dungeon.stairs.x === x && app.dungeon.stairs.y === y && app.dungeon.visibility.revealed[y][x]) classes.push("stairs");
        if (eliteMarkerAt(x, y)) classes.push("elite-marker");
        if (app.isDevMode) {
          const ent = entityAt(x, y);
          if (ent && (ent.kind === "enemy" || ent.kind === "elite" || ent.kind === "boss")) classes.push("dev-enemy");
          if (ent && (ent.kind === "chest" || ent.kind === "elite_chest")) classes.push("dev-chest");
        }
        if (app.player.x === x && app.player.y === y) classes.push("player");
        if (x === cam.x || y === cam.y || x === cam.x + VIEWPORT_SIZE - 1 || y === cam.y + VIEWPORT_SIZE - 1) {
          if (isInViewport(x, y, cam)) classes.push("viewport");
        }
        cells.push("<i class='" + classes.join(" ") + "'></i>");
      }
    }
    return "<hr><div class='minimap' aria-label='Minimapa'>" + cells.join("") + "</div>";
  }

  function eliteMarkerAt(x, y) {
    if (!app.dungeon || !app.dungeon.visibility.revealed[y][x]) return false;
    return (app.dungeon.eliteRooms || []).some(function (room) {
      if (room.guardianDefeated && room.opened) return false;
      const marker = room.guardianDefeated ? room.chest : room.door;
      return marker.x === x && marker.y === y;
    });
  }

  function row(label, value) {
    return "<div class='stat-row'><span>" + label + "</span><strong>" + value + "</strong></div>";
  }

  function statBreakdownRow(label, key, bonuses) {
    const base = app.hero.base[key] || 0;
    const equip = bonuses[key] || 0;
    const sign = equip >= 0 ? "+" : "";
    return row(label, base + " (" + sign + equip + ") " + (base + equip));
  }

  function bar(label, value, max, kind) {
    const pct = max > 0 ? clamp((value / max) * 100, 0, 100) : 0;
    return row(label, value + "/" + max) + "<div class='bar " + kind + "'><span style='width:" + pct + "%'></span></div>";
  }

  function showTitle() {
    app.mode = "TITLE";
    const continueButton = availableSaveSlots().length ? "<button data-action='continue'>Continuar</button>" : "";
    overlay.innerHTML = "<div class='screen title-screen'><div class='theron-portrait determined' aria-hidden='true'></div><h1>Dungeon Escape</h1><p>Theron desperta sem memoria no fundo da dungeon. Explore quatro andares, derrote chefes e descubra o que e o Selador.</p>" + lastRunHtml() + "<div class='menu-list'><button data-action='new'>Novo Jogo</button>" + continueButton + "<button data-action='credits'>Creditos</button></div></div>";
    renderHud();
  }

  function lastRunHtml() {
    const slots = availableSaveSlots();
    if (!slots.length) return "";
    const latest = slots.filter(function (slot) { return !slot.corrupt; }).sort(function (a, b) { return (b.timestamp || 0) - (a.timestamp || 0); })[0];
    if (!latest) return "<p class='muted'>Save existente corrompido.</p>";
    return "<p class='muted'>Ultima run: " + escapeHtml(latest.difficulty) + "</p>";
  }

  function showSaveLoadScreen() {
    const slots = availableSaveSlots();
    if (!slots.length) return showTitle();
    app.mode = "TITLE";
    overlay.innerHTML = "<div class='screen save-load-screen'><h1>Carregar Jogo</h1><div class='save-list'>" +
      slots.map(saveCardHtml).join("") +
      "</div><div class='menu-list'><button data-action='title'>Voltar</button></div></div>";
  }

  function saveCardHtml(slot) {
    const dev = slot.kind === "dev" || slot.save && slot.save.isDevMode;
    if (slot.corrupt) {
      return "<article class='save-card " + (dev ? "dev-save" : "") + "'><header><strong>" + escapeHtml(slot.title) + "</strong><span>" + (dev ? "D" : "N") + "</span></header><p>Save corrompido.</p><div class='save-actions'><button data-action='retry_save'>Tentar novamente</button><button data-delete-save='" + slot.kind + "'>Apagar</button></div></article>";
    }
    return "<article class='save-card " + (dev ? "dev-save" : "") + "'>" +
      "<header><strong>" + escapeHtml(slot.title) + "</strong><span>" + (dev ? "D" : "N") + "</span></header>" +
      "<p>" + escapeHtml(slot.heroName) + " - Lvl " + slot.level + "</p>" +
      "<p>Andar " + slot.floor + " - " + escapeHtml(floorName(slot.floor)) + "</p>" +
      "<p>Dificuldade: " + escapeHtml(slot.difficulty) + "</p>" +
      "<p>Tempo: " + formatPlaytime(slot.playtimeSeconds) + "</p>" +
      "<p>Salvo: " + escapeHtml(relativeSaveTime(slot.timestamp)) + "</p>" +
      "<div class='save-actions'><button data-load-save='" + slot.kind + "'>Carregar</button><button data-delete-save='" + slot.kind + "'>Apagar</button></div>" +
      "</article>";
  }

  function showCorruptSave(kind) {
    app.mode = "TITLE";
    overlay.innerHTML = "<div class='screen save-load-screen'><h1>Save corrompido</h1><p>Nao foi possivel carregar este save.</p><div class='menu-list'><button data-action='retry_save'>Tentar novamente</button><button data-delete-save='" + kind + "'>Apagar save</button><button data-action='title'>Voltar</button></div></div>";
  }

  function deleteSaveSlot(kind) {
    const info = saveSlotInfo(kind);
    const label = info && !info.corrupt ? info.heroName + " - Lvl " + info.level + "\\nAndar " + info.floor + " - " + floorName(info.floor) : (kind === "dev" ? "SAVE [DEV MODE]" : "SAVE NORMAL");
    if (typeof window.confirm === "function" && !window.confirm("Tem certeza que deseja apagar este save?\\n\\n" + label + "\\n\\nEsta acao e permanente.")) return;
    localStorage.removeItem(kind === "dev" ? DEV_SAVE_KEY : SAVE_KEY);
    if (availableSaveSlots().length) showSaveLoadScreen();
    else showTitle();
  }

  function floorName(floor) {
    return { 1: "Galerias Esquecidas", 2: "Catacumbas", 3: "Forja de Magma", 4: "Santuario do Selador" }[floor] || "Dungeon";
  }

  function formatPlaytime(seconds) {
    const total = Math.max(0, Math.floor(seconds || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) return h + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    return m + ":" + String(s).padStart(2, "0");
  }

  function relativeSaveTime(timestamp) {
    if (!timestamp) return "data antiga";
    const diffMs = Date.now() - timestamp;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);
    if (diffMin < 1) return "agora mesmo";
    if (diffMin < 60) return "ha " + diffMin + " min";
    if (diffHours < 24) return "ha " + diffHours + " h";
    if (diffDays < 30) return "ha " + diffDays + " dias";
    return new Date(timestamp).toLocaleDateString();
  }

  function showDifficultySelect() {
    app.mode = "TITLE";
    overlay.innerHTML = "<div class='screen difficulty-screen'><h1>Escolha a Dificuldade</h1><div class='difficulty-options'>" +
      difficultyCard("easy", "Para uma jornada tranquila.", "+25% XP<br>+15% dano<br>-25% dano recebido<br>+20% ouro") +
      difficultyCard("normal", "Experiencia balanceada recomendada.", "Padrao.<br>Sem ajustes adicionais.") +
      difficultyCard("hard", "Para veteranos corajosos.", "-65% XP<br>-25% dano<br>+50% dano recebido<br>+20% inimigos") +
      "</div><div class='menu-list'><button data-action='title'>Voltar</button></div></div>";
  }

  function difficultyCard(id, description, modifiers) {
    const d = DIFFICULTIES[id];
    const recommended = id === "normal" ? "<span class='recommended'>Recomendado</span>" : "";
    const warning = id === "hard" ? "<small>Permadeath ativo. Suas mortes serao muitas.</small>" : "";
    return "<button class='difficulty-card difficulty-" + id + "' data-difficulty='" + id + "'><span class='difficulty-icon'>" + d.short + "</span><strong>" + d.name + "</strong>" + recommended + "<p>" + description + "</p><small>" + modifiers + "</small>" + warning + "</button>";
  }

  function showCredits() {
    overlay.innerHTML = "<div class='screen'><h2>Creditos</h2><p><strong>Dungeon Escape</strong> e um JRPG de browser em HTML, CSS e JavaScript puro.</p><p>Projeto, implementacao e assets procedurais gerados com assistencia de IA pelo modelo GPT-5.5.</p><p>Direcao e curadoria por <a href='https://github.com/fabiomqs' target='_blank' rel='noopener noreferrer'>github.com/fabiomqs</a>.</p><p class='muted'>Este MVP usa arte pixel procedural em canvas e nao depende de frameworks, backend ou build tools.</p><div class='menu-list'><button data-action='title'>Voltar</button></div></div>";
  }

  function showInventory() {
    app.mode = "MENU";
    clampInventoryCursor();
    const equipped = Object.keys(app.hero.equipment).map(function (slot) {
      const ref = app.hero.equipment[slot];
      const entry = ref ? findInventoryEntry(ref) : null;
      return equipmentSlotHtml(slot, entry);
    }).join("");
    overlay.innerHTML =
      "<div class='screen inventory-screen'>" +
      "<h2>Inventario</h2>" +
      "<div class='inventory-layout'>" +
      "<section><h3>Equipados</h3><div class='equipment-slots'>" + equipped + "</div>" + inventoryStatsHtml() + "<div class='inventory-actions'><button data-action='storage'>Abrir bau</button><button data-action='auto_organize'>Auto-org.</button><button data-action='inventory'>Fechar</button></div></section>" +
      "<section><h3>Grid de inventario (" + app.hero.inventory.length + "/" + INVENTORY_CAPACITY + ")</h3>" + itemGridHtml("inventory", app.hero.inventory, INVENTORY_CAPACITY, 5) + selectedInventoryTooltipHtml() + "</section>" +
      "</div>" + contextMenuHtml() +
      "</div>";
  }

  function showStorage() {
    app.mode = "STORAGE";
    clampInventoryCursor();
    if (!app.chestWarned) {
      app.chestWarned = true;
      message("O conteudo do bau sera perdido se voce morrer.");
    }
    overlay.innerHTML =
      "<div class='screen storage-screen'>" +
      "<h2>Gerenciar Itens</h2>" +
      "<div class='storage-layout'>" +
      "<section><h3>Inventario (" + app.hero.inventory.length + "/" + INVENTORY_CAPACITY + ")</h3>" + itemGridHtml("inventory", app.hero.inventory, INVENTORY_CAPACITY, 5) + "</section>" +
      "<section><h3>Bau (" + app.storage.length + "/" + STORAGE_CAPACITY + ")</h3>" + itemGridHtml("storage", app.storage, STORAGE_CAPACITY, 8) + "</section>" +
      "</div>" +
      "<div class='inventory-actions wide'><button data-action='move_all_to_storage'>Mover Tudo &gt;</button><button data-action='move_all_to_inventory'>&lt; Mover Tudo</button><button data-action='auto_organize'>Auto-organizar</button><button data-action='inventory'>Inventario</button><button data-action='storage'>Fechar</button></div>" +
      contextMenuHtml() +
      "</div>";
  }

  function itemGridHtml(area, entries, capacity, columns) {
    const cells = [];
    for (let i = 0; i < capacity; i += 1) {
      const entry = entries[i];
      cells.push(entry ? itemButtonHtml(entry, i, area, false) : emptySlotHtml(area, i));
    }
    return "<div class='item-grid item-grid-" + columns + "' data-drop-area='" + area + "'>" + cells.join("") + "</div>";
  }

  function emptySlotHtml(area, index) {
    const selected = app.inventoryCursor.area === area && app.inventoryCursor.index === index ? " selected" : "";
    return "<button class='item-slot empty" + selected + "' data-slot-area='" + area + "' data-slot-index='" + index + "' aria-label='Slot vazio'></button>";
  }

  function itemButtonHtml(entry, index, area, disabled) {
    const item = ITEMS[entry.id];
    if (!item) return "";
    const indexLabel = typeof index === "number" ? String(index + 1) : String(index || "");
    const qty = item.stackable && entry.qty > 1 ? "<span class='item-qty'>x" + entry.qty + "</span>" : "";
    const equipped = isEquipped(itemRef(entry)) ? "<span class='item-equipped' aria-hidden='true'>E</span>" : "";
    const duplicate = isDuplicateOfEquipped(entry) ? "<span class='item-duplicate' aria-hidden='true'>=</span>" : "";
    const selected = app.inventoryCursor.area === area && app.inventoryCursor.index === index ? " selected" : "";
    const classes = [
      "item-slot",
      "rarity-" + itemRarity(item),
      "icon-" + itemIconKind(item),
      disabled ? "inspect-only" : "",
      selected
    ].join(" ");
    const dataAttr = (area === "storage" ? "data-storage-item='" + itemRef(entry) + "'" : "data-item='" + itemRef(entry) + "'") + " data-slot-area='" + area + "' data-slot-index='" + index + "'";
    return "<button class='" + classes + "' " + dataAttr + " draggable='true' aria-label='" + escapeHtml(item.name) + "'>" +
      (indexLabel ? "<span class='item-index'>" + escapeHtml(indexLabel) + "</span>" : "") +
      "<span class='item-icon' aria-hidden='true'></span>" +
      qty +
      equipped +
      duplicate +
      "<span class='item-popup' role='tooltip'>" +
      itemTooltipHtml(entry) +
      "</span>" +
      "</button>";
  }

  function equipmentSlotHtml(slot, entry) {
    const labels = { weapon: "Arma", armor: "Armadura", accessory: "Acessorio" };
    const selected = app.inventoryCursor.area === "equipment" && equipmentIndex(slot) === app.inventoryCursor.index ? " selected" : "";
    return "<div class='equipment-slot'><span>" + (labels[slot] || slot) + "</span>" +
      (entry ? itemButtonHtml(entry, equipmentIndex(slot), "equipment", true).replace("data-item='" + itemRef(entry) + "'", "data-equipped-slot='" + slot + "'") : "<button class='item-slot empty equipment-empty" + selected + "' data-equipped-slot='" + slot + "' aria-label='Slot de " + (labels[slot] || slot) + " vazio'></button>") +
      "</div>";
  }

  function selectedInventoryTooltipHtml() {
    const entry = selectedInventoryEntry();
    return "<div class='inventory-tooltip-panel'>" + (entry ? itemTooltipHtml(entry) : "<strong>Selecione um item</strong><span>Passe o mouse ou use o teclado sobre um slot para ver detalhes.</span>") + "</div>";
  }

  function selectedInventoryEntry() {
    if (app.inventoryCursor.area === "equipment") {
      const slot = ["weapon", "armor", "accessory"][app.inventoryCursor.index];
      const ref = app.hero.equipment[slot];
      return ref ? findInventoryEntry(ref) : null;
    }
    if (app.inventoryCursor.area !== "inventory") return null;
    return app.hero.inventory[app.inventoryCursor.index] || null;
  }

  function equipmentIndex(slot) {
    return { weapon: 0, armor: 1, accessory: 2 }[slot] || 0;
  }

  function inventoryStatsHtml() {
    const s = stats();
    return "<div class='inventory-stats'>" +
      "<span>HP " + app.hero.hp + "/" + s.hpMax + "</span><span>ATK " + s.atk + "</span>" +
      "<span>MP " + app.hero.mp + "/" + s.mpMax + "</span><span>DEF " + s.def + "</span>" +
      "<span>Lvl " + app.hero.level + "</span><span>SPD " + s.spd + "</span>" +
      "<span>XP " + app.hero.xp + "/" + xpNeeded(app.hero.level) + "</span><span>LCK " + s.lck + "</span>" +
      "<span>Ouro " + app.hero.gold + "</span>" +
      "</div>";
  }

  function itemRarity(item) {
    if (!item) return "common";
    if (item.rarity === "legendary") return "boss";
    if (item.rarity) return item.rarity;
    if (item.type === "key") return "key";
    return "common";
  }

  function rarityLabel(item) {
    const rarity = itemRarity(item);
    return { common: "Comum", rare: "Raro", elite: "Elite", special: "Especial", boss: "Boss", key: "Item-chave" }[rarity] || "Comum";
  }

  function itemIconKind(item) {
    if (!item) return "generic";
    if (item.type === "consumable" && item.use && item.use.hp) return "hp-potion";
    if (item.type === "consumable" && item.use && item.use.mp) return "mp-potion";
    if (item.id === "antidote") return "antidote";
    if (item.id === "safe_retreat") return "retreat";
    if (item.type === "key") return "key";
    if (item.slot === "weapon") return "weapon";
    if (item.slot === "armor") return "armor";
    if (item.slot === "accessory") return "accessory";
    return "generic";
  }

  function itemTooltipHtml(entry) {
    const item = ITEMS[entry.id];
    if (!item) return "";
    const equipped = isEquipped(itemRef(entry)) ? "<em>[EQUIPADO]</em>" : "";
    return "<strong class='rarity-text-" + itemRarity(item) + "'>" + escapeHtml(item.name) + "</strong>" +
      equipped +
      "<span>Raridade: " + escapeHtml(rarityLabel(item)) + "</span>" +
      "<span>Tipo: " + escapeHtml(itemTypeLabel(item)) + "</span>" +
      itemStatsTooltipHtml(item) +
      itemComparisonHtml(item) +
      (item.stackable ? "<span>Quantidade: " + (entry.qty || 1) + "</span>" : "") +
      (item.passive ? "<span>Passiva: " + escapeHtml(item.passive) + "</span>" : "") +
      "<em>" + escapeHtml(itemLore(item)) + "</em>";
  }

  function itemStatsTooltipHtml(item) {
    if (item.stats) {
      return Object.keys(item.stats).map(function (key) {
        return "<span>" + statLabel(key) + " +" + item.stats[key] + currentStatSuffix(item, key) + "</span>";
      }).join("");
    }
    if (item.use && item.use.hp) return potionTooltipLine("hp", item);
    if (item.use && item.use.mp) return potionTooltipLine("mp", item);
    if (item.use && item.use.antidote) return "<span>Remove envenenamento</span>";
    if (item.use && item.use.retreat) return "<span>Teleporta ao inicio do andar com 1 HP</span>";
    if (item.type === "key") return "<span>Artefato narrativo da run</span>";
    return "";
  }

  function currentStatSuffix(item, key) {
    if (!item || item.type !== "equipment") return "";
    const equipped = equippedItem(item.slot);
    const current = equipped && equipped.stats ? equipped.stats[key] || 0 : 0;
    return current ? " (atual: +" + current + ")" : "";
  }

  function itemComparisonHtml(item) {
    if (!item || item.type !== "equipment" || !item.stats) return "";
    const equipped = equippedItem(item.slot);
    if (!equipped || equipped === item) return "";
    const keys = ["hpMax", "mpMax", "atk", "def", "spd", "lck"];
    const rows = keys.map(function (key) {
      const next = item.stats[key] || 0;
      const current = equipped.stats && equipped.stats[key] || 0;
      const diff = next - current;
      if (!diff) return "";
      const cls = diff > 0 ? "gain" : "loss";
      const arrow = diff > 0 ? "↑ +" : "↓ ";
      return "<span class='" + cls + "'>" + statLabel(key) + " " + arrow + diff + "</span>";
    }).filter(Boolean);
    return rows.length ? "<span>Se equipar:</span>" + rows.join("") : "";
  }

  function itemLore(item) {
    if (item.type === "key") return "Um vestigio do selo da dungeon.";
    if (item.type === "consumable" && item.use && item.use.hp) return "Liquido vermelho denso com aroma de ervas.";
    if (item.type === "consumable" && item.use && item.use.mp) return "Liquido azul que vibra como mana condensada.";
    if (item.id === "safe_retreat") return "Um orbe de retorno que puxa Theron para um ponto seguro.";
    if (item.id === "recovery_ring" || item.id === "recovery_ring_reforged") return "Recuperacao ferve mais forte sob a luz da pulseira.";
    if (item.id === "alchemy_belt" || item.id === "alchemy_belt_reforged") return "Bolsos alquimicos mantem a essencia das pocoes desperta.";
    if (item.slot === "weapon") return "Uma arma marcada pelas camadas da dungeon.";
    if (item.slot === "armor") return "Protecao moldada para sobreviver aos andares inferiores.";
    if (item.slot === "accessory") return "Um foco pequeno, mas carregado de magia antiga.";
    return "Item encontrado durante a exploracao.";
  }

  function isDuplicateOfEquipped(entry) {
    const item = ITEMS[entry.id];
    if (!item || item.type !== "equipment" || isEquipped(itemRef(entry))) return false;
    const equipped = equippedItem(item.slot);
    return equipped && equipped.id === item.id;
  }

  function contextMenuHtml() {
    if (!app.contextMenu) return "";
    const entry = contextEntry();
    const item = entry && ITEMS[entry.id];
    if (!item) return "";
    const actions = contextActions(item, app.contextMenu.source).map(function (action) {
      return "<button data-context-action='" + action.id + "'>" + action.label + "</button>";
    }).join("");
    const x = clamp(app.contextMenu.x || 330, 40, 820);
    const y = clamp(app.contextMenu.y || 180, 60, 560);
    return "<div class='context-menu' style='left:" + x + "px;top:" + y + "px'>" +
      "<strong>" + escapeHtml(item.name) + "</strong>" +
      actions +
      "<button data-action='close_context'>Cancelar</button>" +
      "</div>";
  }

  function contextActions(item, source) {
    if (source === "equipment") return [{ id: "unequip", label: "Desequipar" }];
    if (item.type === "key") return [{ id: "examine", label: "Examinar" }];
    const actions = [];
    if (source === "inventory") {
      if (item.type === "equipment") actions.push({ id: "equip", label: "Equipar" });
      if (item.type === "consumable") actions.push({ id: "use", label: "Usar" });
      actions.push({ id: "store", label: "Mover para bau" });
    }
    if (source === "storage") actions.push({ id: "withdraw", label: "Mover para inventario" });
    actions.push({ id: "discard", label: "Descartar" });
    return actions;
  }

  function openContextMenu(source, ref, x, y) {
    app.contextMenu = { source, ref, x: x ? x - 18 : 330, y: y ? y - 18 : 180 };
    if (app.mode === "MENU") showInventory();
    if (app.mode === "STORAGE") showStorage();
  }

  function closeContextMenu(render) {
    app.contextMenu = null;
    if (render === false) return;
    if (app.mode === "MENU") showInventory();
    if (app.mode === "STORAGE") showStorage();
  }

  function contextEntry() {
    if (!app.contextMenu) return null;
    if (app.contextMenu.source === "inventory") return findInventoryEntry(app.contextMenu.ref);
    if (app.contextMenu.source === "storage") return findStorageEntry(app.contextMenu.ref);
    if (app.contextMenu.source === "equipment") {
      const ref = app.hero.equipment[app.contextMenu.ref];
      return ref ? findInventoryEntry(ref) : null;
    }
    return null;
  }

  function handleContextAction(action) {
    const menu = app.contextMenu;
    const entry = contextEntry();
    if (!menu || !entry) return closeContextMenu();
    const item = ITEMS[entry.id];
    if (action === "equip") useInventoryItem(menu.ref);
    if (action === "use") useInventoryItem(menu.ref);
    if (action === "store") sendItemToStorage(menu.ref);
    if (action === "withdraw") sendItemToInventory(menu.ref);
    if (action === "unequip") unequipSlot(menu.ref);
    if (action === "examine") message(item.name + ": " + itemLore(item));
    if (action === "discard") discardItem(menu.source, menu.ref);
    closeContextMenu(false);
    renderCurrentInventoryScreen();
  }

  function discardItem(source, ref) {
    const entry = source === "storage" ? findStorageEntry(ref) : findInventoryEntry(ref);
    const item = entry && ITEMS[entry.id];
    if (!item) return;
    if (item.type === "key") {
      message("Itens-chave nao podem ser descartados.");
      return;
    }
    if (["elite", "special", "boss"].includes(itemRarity(item)) && !window.confirm("Descartar " + item.name + "? Nao podera recuperar.")) return;
    if (source === "storage") removeStoredItem(ref, entry.qty || 1);
    else removeItem(ref, entry.qty || 1);
    message(item.name + " descartado.");
  }

  function itemDescription(item) {
    if (!item) return "";
    if (item.stats) {
      const parts = Object.keys(item.stats).map(function (key) {
        return statLabel(key) + " +" + item.stats[key];
      });
      return (item.rarity === "legendary" ? "Lendario. " : item.rarity === "elite" ? "Elite. " : item.rarity === "special" ? "Especial. " : "") + "Aumenta " + parts.join(", ") + "." + (item.passive ? " Passiva: " + item.passive + "." : "");
    }
    if (item.use && item.use.hp) return potionDescription("hp", item);
    if (item.use && item.use.mp) return potionDescription("mp", item);
    if (item.use && item.use.retreat) return "Retorna ao inicio do andar com 1 HP.";
    if (item.type === "key") return "Item-chave da run.";
    return "Sem efeito direto.";
  }

  function itemTypeLabel(item) {
    if (!item) return "Item";
    if (item.type === "consumable") return "Consumivel";
    if (item.type === "key") return "Item-chave";
    if (item.type === "equipment") {
      if (item.slot === "weapon") return "Equipamento: arma";
      if (item.slot === "armor") return "Equipamento: armadura";
      if (item.slot === "accessory") return "Equipamento: acessorio";
      return "Equipamento";
    }
    return "Item";
  }

  function itemNameClass(item) {
    return item && item.rarity === "special" ? "special-item" : "";
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clampInventoryCursor() {
    const max = app.inventoryCursor.area === "storage" ? STORAGE_CAPACITY - 1 : app.inventoryCursor.area === "equipment" ? 2 : INVENTORY_CAPACITY - 1;
    app.inventoryCursor.index = clamp(app.inventoryCursor.index || 0, 0, max);
  }

  function updateInventoryCursorFromElement(element) {
    if (!element || (app.mode !== "MENU" && app.mode !== "STORAGE")) return;
    let area = element.dataset.slotArea;
    let index = Number(element.dataset.slotIndex);
    if (element.dataset.equippedSlot) {
      area = "equipment";
      index = equipmentIndex(element.dataset.equippedSlot);
    }
    if (!area || !Number.isFinite(index)) return;
    if (app.inventoryCursor.area === area && app.inventoryCursor.index === index) return;
    app.inventoryCursor = { area, index };
    renderCurrentInventoryScreen();
  }

  function handleInventoryKeyboard() {
    if (take("tab")) toggleInventoryArea();
    if (take("up")) moveInventoryCursor(0, -1, 5);
    if (take("down")) moveInventoryCursor(0, 1, 5);
    if (take("left")) moveInventoryCursor(-1, 0, 5);
    if (take("right")) moveInventoryCursor(1, 0, 5);
    if (take("confirm")) activateSelectedInventoryItem(false);
    if (take("back") || take("context")) openSelectedContextMenu();
    if (take("debug_regen") || take("organize")) autoOrganizeItems();
  }

  function handleStorageKeyboard() {
    if (take("tab")) {
      app.inventoryCursor.area = app.inventoryCursor.area === "storage" ? "inventory" : "storage";
      app.inventoryCursor.index = 0;
      renderCurrentInventoryScreen();
    }
    const columns = app.inventoryCursor.area === "storage" ? 8 : 5;
    if (take("up")) moveInventoryCursor(0, -1, columns);
    if (take("down")) moveInventoryCursor(0, 1, columns);
    if (take("left")) moveInventoryCursor(-1, 0, columns);
    if (take("right")) moveInventoryCursor(1, 0, columns);
    if (take("confirm")) activateSelectedInventoryItem(true);
    if (take("back") || take("context")) openSelectedContextMenu();
    if (take("debug_regen") || take("organize")) autoOrganizeItems();
  }

  function toggleInventoryArea() {
    app.inventoryCursor.area = app.inventoryCursor.area === "equipment" ? "inventory" : "equipment";
    app.inventoryCursor.index = 0;
    renderCurrentInventoryScreen();
  }

  function moveInventoryCursor(dx, dy, columns) {
    const cursor = app.inventoryCursor;
    if (cursor.area === "equipment") {
      if (dx > 0) cursor.area = "inventory";
      else cursor.index = clamp(cursor.index + dy, 0, 2);
      renderCurrentInventoryScreen();
      return;
    }
    let index = cursor.index + dx + dy * columns;
    const max = cursor.area === "storage" ? STORAGE_CAPACITY - 1 : INVENTORY_CAPACITY - 1;
    if (cursor.area === "inventory" && dx < 0 && index % columns === columns - 1 && app.mode === "MENU") {
      cursor.area = "equipment";
      cursor.index = clamp(Math.floor(cursor.index / 2), 0, 2);
    } else if (app.mode === "STORAGE" && cursor.area === "inventory" && dx > 0 && cursor.index % columns === columns - 1) {
      cursor.area = "storage";
      cursor.index = Math.floor(cursor.index / columns) * 8;
    } else if (app.mode === "STORAGE" && cursor.area === "storage" && dx < 0 && cursor.index % 8 === 0) {
      cursor.area = "inventory";
      cursor.index = Math.min(INVENTORY_CAPACITY - 1, Math.floor(cursor.index / 8) * 5 + 4);
    } else {
      cursor.index = clamp(index, 0, max);
    }
    renderCurrentInventoryScreen();
  }

  function activateSelectedInventoryItem(inStorageMode) {
    const cursor = app.inventoryCursor;
    if (cursor.area === "equipment") {
      unequipSlot(["weapon", "armor", "accessory"][cursor.index]);
      return;
    }
    const list = cursor.area === "storage" ? app.storage : app.hero.inventory;
    const entry = list[cursor.index];
    if (!entry) return;
    const ref = itemRef(entry);
    if (inStorageMode) {
      if (cursor.area === "storage") sendItemToInventory(ref);
      else sendItemToStorage(ref);
      return;
    }
    handleInventoryPrimary(ref);
  }

  function openSelectedContextMenu() {
    const cursor = app.inventoryCursor;
    if (cursor.area === "equipment") {
      openContextMenu("equipment", ["weapon", "armor", "accessory"][cursor.index]);
      return;
    }
    const list = cursor.area === "storage" ? app.storage : app.hero.inventory;
    const entry = list[cursor.index];
    if (entry) openContextMenu(cursor.area, itemRef(entry));
  }

  function autoOrganizeItems() {
    app.hero.inventory.sort(compareItems);
    app.storage.sort(compareItems);
    message("Itens reorganizados.");
    renderCurrentInventoryScreen();
  }

  function compareItems(a, b) {
    const ai = ITEMS[a.id];
    const bi = ITEMS[b.id];
    const typeOrder = { consumable: 0, equipment: 1, key: 2 };
    const rarityOrder = { boss: 0, special: 1, elite: 2, rare: 3, key: 4, common: 5 };
    const at = typeOrder[ai && ai.type] ?? 9;
    const bt = typeOrder[bi && bi.type] ?? 9;
    if (at !== bt) return at - bt;
    const ar = rarityOrder[itemRarity(ai)] ?? 9;
    const br = rarityOrder[itemRarity(bi)] ?? 9;
    if (ar !== br) return ar - br;
    return String(ai && ai.name).localeCompare(String(bi && bi.name));
  }

  function moveAllToStorage() {
    const movable = app.hero.inventory.slice().filter(function (entry) {
      return ITEMS[entry.id] && ITEMS[entry.id].type !== "key" && !isEquipped(itemRef(entry));
    });
    movable.forEach(function (entry) { sendItemToStorage(itemRef(entry)); });
    message("Itens movidos para o bau quando havia espaco.");
    showStorage();
  }

  function moveAllToInventory() {
    app.storage.slice().forEach(function (entry) { sendItemToInventory(itemRef(entry)); });
    message("Itens movidos para o inventario ate encher.");
    showStorage();
  }

  function statLabel(key) {
    return {
      hpMax: "HP Max",
      mpMax: "MP Max",
      atk: "ATK",
      def: "DEF",
      spd: "SPD",
      lck: "LCK"
    }[key] || key;
  }

  function potionPower(kind, item) {
    return potionPowerDetails(kind, item).amount;
  }

  function potionPowerDetails(kind, item) {
    const s = stats();
    const maxStat = kind === "hp" ? s.hpMax : s.mpMax;
    const rules = {
      hp_potion: { base: 25, pct: 0.3 },
      hp_potion_mid: { base: 60, pct: 0.5 },
      hp_potion_big: { base: 120, pct: 0.75 },
      mp_potion: { base: 15, pct: 0.35 },
      mp_potion_mid: { base: 35, pct: 0.55 },
      mp_potion_big: { base: 80, pct: 0.8 }
    };
    const rule = rules[item.id] || { base: item.use[kind] || 0, pct: 0 };
    const percentAmount = Math.ceil(maxStat * rule.pct);
    const baseAmount = Math.max(rule.base, percentAmount);
    const boost = potionBoostMultiplier(kind);
    return {
      amount: Math.ceil(baseAmount * boost),
      base: rule.base,
      pct: rule.pct,
      maxStat,
      percentApplied: percentAmount > rule.base,
      boosted: boost > 1
    };
  }

  function potionBoostMultiplier(kind) {
    const accessory = equippedItem("accessory");
    if (!accessory) return 1;
    if (kind === "hp" && accessory.id === "recovery_ring") return 1.25;
    if (kind === "mp" && accessory.id === "alchemy_belt") return 1.25;
    if (kind === "hp" && accessory.id === "recovery_ring_reforged") return 1.4;
    if (kind === "mp" && accessory.id === "alchemy_belt_reforged") return 1.4;
    return 1;
  }

  function potionTooltipLine(kind, item) {
    const details = potionPowerDetails(kind, item);
    const label = kind === "hp" ? "HP" : "MP";
    const pct = Math.round(details.pct * 100);
    const suffix = details.percentApplied ? " (" + pct + "% do max)" : "";
    const boost = details.boosted ? " <span>Bonus de acessorio aplicado</span>" : "";
    return "<span>Restaura " + details.amount + " " + label + suffix + "</span>" + boost;
  }

  function potionDescription(kind, item) {
    const details = potionPowerDetails(kind, item);
    const label = kind === "hp" ? "HP" : "MP";
    const pct = Math.round(details.pct * 100);
    return "Restaura " + details.amount + " " + label + (details.percentApplied ? " (" + pct + "% do max)." : ".");
  }

  function showBattle() {
    const enemy = app.battle.enemy;
    if (enemy.isBoss && app.battle.bossIntroUntil && performance.now() < app.battle.bossIntroUntil) {
      overlay.innerHTML = "";
      return;
    }
    const hpPct = clamp((Math.max(0, enemy.hp) / enemy.hpMax) * 100, 0, 100);
    const hpCount = itemCount("hp_potion");
    const mpCount = itemCount("mp_potion");
    const actions = app.battle.menu === "skills" ? skillButtons() : "<button data-battle='attack'>1 Atacar</button><button data-battle='skill_menu'>2 Habilidade</button>" + battleItemActionHtml("hp_potion", "item_hp", "3", hpCount) + battleItemActionHtml("mp_potion", "item_mp", "4", mpCount) + "<button data-battle='flee'>5 Fugir</button>";
    const buffs = battleBuffs();
    const enemyPanel = enemy.isBoss ? "<strong>" + enemy.name + "</strong><p class='muted'>" + BOSS_TITLES[enemy.id] + "</p>" : "<strong>" + enemy.name + "</strong><div class='enemy-hp-label'>Vida</div><div class='enemy-hp'><span style='width:" + hpPct + "%'></span></div>";
    overlay.innerHTML = "<div class='battle-ui'><div class='battle-card battle-log'>" + app.battle.log.slice(-5).map(function (line) { return "<div>" + line + "</div>"; }).join("") + "</div><div class='battle-card'>" + enemyPanel + buffs + "<div class='battle-actions'>" + actions + "</div></div></div>";
  }

  function skillButtons() {
    return "<button data-battle='back_actions'>V Voltar</button>" + unlockedSkills().map(function (skill, index) {
      const enough = canUseSkill(skill);
      const disabled = !enough ? "disabled" : "";
      const used = skill.kind === "inferno" && infernoAlreadyUsedThisFloor();
      const cost = used ? "Ja usada" : skillCostLabel(skill);
      const costClass = !enough || used ? " skill-cost-danger" : "";
      return "<button class='skill-option skill-" + skill.tone + "' data-skill='" + skill.id + "' " + disabled + "><span>" + (index + 1) + " " + skillIcon(skill) + " " + skill.name + "</span><strong class='skill-cost" + costClass + "'>" + cost + "</strong></button>";
    }).join("");
  }

  function battleItemActionHtml(itemId, action, index, count) {
    const item = ITEMS[itemId];
    const disabled = count <= 0;
    const actionAttr = disabled ? "" : "data-battle='" + action + "'";
    return "<button class='battle-item-action item-card rarity-" + itemRarity(item) + " icon-" + itemIconKind(item) + (disabled ? " unavailable" : "") + "' " + actionAttr + " aria-label='" + escapeHtml(item.name) + "'>" +
      "<span class='item-index'>" + index + "</span>" +
      "<span class='item-icon' aria-hidden='true'></span>" +
      "<span class='item-qty'>x" + count + "</span>" +
      "<span class='item-popup' role='tooltip'>" +
      "<strong>" + escapeHtml(item.name) + "</strong>" +
      "<span>" + escapeHtml(itemTypeLabel(item)) + "</span>" +
      "<span>" + escapeHtml(itemDescription(item)) + "</span>" +
      "</span>" +
      "</button>";
  }

  function battleBuffs() {
    const parts = [];
    if (app.battle.shieldTurns > 0) parts.push("<span class='buff-icon shield'>S</span> Magic Shield: " + app.battle.shieldTurns);
    if (app.battle.lastStandTurns > 0) parts.push("<span class='buff-icon last-stand'>+</span> Last Stand: " + app.battle.lastStandTurns);
    if (app.battle.lastStandFlash > 0) {
      app.battle.lastStandFlash -= 1;
      parts.push("<span class='buff-icon last-stand flash'>+</span> Last Stand salvou");
    }
    return parts.length ? "<div class='battle-buffs'>" + parts.join("<br>") + "</div>" : "";
  }

  function skillIcon(skill) {
    if (skill.tone === "fire") return "◆";
    if (skill.tone === "heal") return "✚";
    if (skill.tone === "physical") return "✦";
    return "⬟";
  }

  function unlockedSkills() {
    if (app.isDevMode) return SKILLS.slice();
    return SKILLS.filter(function (skill) {
      return app.hero.level >= skill.level;
    });
  }

  function showEnd(victory) {
    const diff = currentDifficulty();
    const hardVictory = victory && diff.id === "hard";
    overlay.innerHTML = "<div class='screen end-screen " + (hardVictory ? "hard-victory" : "") + "'><div class='theron-portrait " + (victory ? "victory" : "wounded") + "' aria-hidden='true'></div><h1>" + (victory ? "Vitoria de THERON" : "Game Over") + "</h1><p>" + (victory ? (hardVictory ? "Voce superou o impossivel." : "Theron encara a saida enquanto o brilho do selo enfim se apaga.") : "Voce morreu no modo " + diff.name + ".") + "</p><p class='muted'>" + (victory ? "Voce venceu no modo " + diff.name + ". " : "") + "Andar: " + app.floor + ". Inimigos derrotados: " + app.stats.kills + ".</p><div class='menu-list'><button data-action='new'>Nova Run</button></div></div>";
  }

  function runBalancePlaytest() {
    const hero = {
      level: 1,
      xp: 0,
      hpPct: 1,
      gameOvers: 0
    };
    const rows = [];
    for (let floor = 1; floor <= 4; floor += 1) {
      const commonKilled = Math.ceil(COMMON_ENEMY_COUNT[floor] * 0.8);
      gainDebugXp(hero, commonKilled * 15 * floor);
      gainDebugXp(hero, 3 * 35 * floor);
      gainDebugXp(hero, floor * 220);
      const bossLevel = hero.level;
      const turns = debugBossTurns(floor, bossLevel);
      const hpFinal = debugBossHpPct(floor, bossLevel, turns);
      hero.hpPct = hpFinal;
      if (hpFinal <= 0) hero.gameOvers += 1;
      gainDebugXp(hero, 150 * floor);
      rows.push({
        floor,
        bossLevel,
        bossTurns: turns,
        heroHpFinalPct: Math.round(Math.max(0, hpFinal) * 100),
        gameOvers: hero.gameOvers
      });
    }
    console.table(rows);
    return rows;
  }

  function gainDebugXp(hero, amount) {
    hero.xp += amount;
    while (hero.xp >= xpNeeded(hero.level)) {
      hero.xp -= xpNeeded(hero.level);
      hero.level += 1;
    }
  }

  function debugBossTurns(floor, level) {
    const target = { 1: 8, 2: 9, 3: 10, 4: 11 }[floor];
    return clamp(target + Math.floor((floor * 2 - level) / 4), target - 1, target + 1);
  }

  function debugBossHpPct(floor, level, turns) {
    const target = { 1: 0.45, 2: 0.38, 3: 0.3, 4: 0.2 }[floor];
    return clamp(target + (level - floor * 4) * 0.02 - (turns - 9) * 0.03, 0.1, 0.65);
  }

  function message(text) {
    log.textContent = text;
    app.messageExpiresAt = performance.now() + 5000;
  }

  function updateMessageLog() {
    if (app.messageExpiresAt && performance.now() > app.messageExpiresAt) {
      log.textContent = "";
      app.messageExpiresAt = 0;
    }
  }

  function showLootToast(itemId) {
    app.lootToast = {
      type: "loot",
      itemId,
      expiresAt: performance.now() + 5000
    };
  }

  function showSaveToast(kind) {
    const dev = app.isDevMode === true;
    const isAuto = kind === "autosave";
    const isShrine = kind === "shrine";
    app.lootToast = {
      type: "save",
      title: dev ? "[DEV] Jogo salvo." : isAuto ? "Salvando..." : "Jogo salvo",
      subtitle: dev ? "Progresso dev protegido" : isShrine ? "Inimigos restaurados" : isAuto ? "Auto-save de andar" : "Progresso protegido",
      color: dev ? "#9fd020" : isShrine ? "#5fa060" : isAuto ? "#4080f0" : "#5fa060",
      expiresAt: performance.now() + 1500
    };
  }

  function render() {
    ctx.fillStyle = "#05070a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!app.dungeon) return;
    const p = PALETTES[app.floor];
    const cam = camera();
    for (let sy = 0; sy < VIEWPORT_SIZE; sy += 1) {
      for (let sx = 0; sx < VIEWPORT_SIZE; sx += 1) {
        const x = cam.x + sx;
        const y = cam.y + sy;
        const px = sx * TILE;
        const py = sy * TILE;
        const v = app.dungeon.visibility;
        if (!v.revealed[y][x]) {
          ctx.fillStyle = "#020306";
          ctx.fillRect(px, py, TILE, TILE);
          continue;
        }
        const tile = app.dungeon.tiles[y][x];
        if (tile === "wall") {
          drawStoneWall(px, py, x, y, p.wall);
        } else {
          ctx.fillStyle = p[tile] || p.floor;
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = "rgba(255,255,255,0.06)";
          ctx.strokeRect(px, py, TILE, TILE);
        }
        if (tile === "stairs") drawFloorDoor(px, py, "advance");
        if (tile === "stairs_up") drawFloorDoor(px, py, "return");
        if (tile === "lava") glyph("~", px, py, "#ffb347");
        if (!v.visible[y][x]) {
          ctx.fillStyle = "rgba(0,0,0,0.52)";
          ctx.fillRect(px, py, TILE, TILE);
        }
      }
    }
    app.dungeon.entities.forEach(function (ent) {
      if (!isInViewport(ent.x, ent.y, cam)) return;
      if (!app.dungeon.visibility.revealed[ent.y][ent.x]) return;
      drawWorldEntity(ent, cam);
    });
    drawHero(cam);
    drawAutoWalkSignal(cam);
    if (app.mode === "BATTLE") {
      ctx.fillStyle = "rgba(2,3,6,0.66)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (app.battle.enemy.isBoss) {
        drawBossArena(app.battle.enemy);
        drawBossBattleAura(app.battle.enemy);
      }
      drawBattleHero(128, 302);
      drawBattleEnemy(app.battle.enemy, app.battle.enemy.isBoss ? 432 : 408, app.battle.enemy.isBoss ? 210 : 228);
      if (app.battle.enemy.isBoss) {
        drawBossHpBar(app.battle.enemy);
        drawBattleNotice();
        drawBossIntro(app.battle.enemy);
      } else {
        drawNameplate(app.battle.enemy.name, 480, 170);
      }
    }
    drawLootToast();
    drawDifficultyBadge();
    drawDevOverlay();
  }

  function drawDifficultyBadge() {
    if (!app.hero || !app.dungeon) return;
    const d = currentDifficulty();
    const x = canvas.width - 28;
    const y = 10;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(x + 8, y + 8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#05070a";
    ctx.font = "bold 12px Courier New";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(d.short, x + 8, y + 9);
  }

  function drawDevOverlay() {
    if (!app.isDevMode) return;
    ctx.strokeStyle = "#9fd020";
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, canvas.width - 1, canvas.height - 1);
    if (performance.now() < app.devFlashUntil) {
      ctx.fillStyle = "rgba(159, 208, 32, 0.4)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.fillStyle = "#9fd020";
    ctx.font = "14px Courier New";
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText("[DEV MODE]", canvas.width - 10, 10);
  }

  function camera() {
    if (!isValidCamera(app.camera)) app.camera = initialCameraForPlayer();
    return app.camera;
  }

  function initialCameraForPlayer() {
    return {
      x: clamp(app.player.x - VIEWPORT_SIZE / 2, 0, WORLD_SIZE - VIEWPORT_SIZE),
      y: clamp(app.player.y - VIEWPORT_SIZE / 2, 0, WORLD_SIZE - VIEWPORT_SIZE)
    };
  }

  function isValidCamera(cam) {
    return cam && Number.isFinite(cam.x) && Number.isFinite(cam.y);
  }

  function updateCameraAfterMove() {
    const cam = camera();
    const screenX = app.player.x - cam.x;
    const screenY = app.player.y - cam.y;
    const min = CAMERA_DEAD_ZONE_MARGIN;
    const max = VIEWPORT_SIZE - 1 - CAMERA_DEAD_ZONE_MARGIN;
    if (screenX < min) cam.x -= min - screenX;
    if (screenX > max) cam.x += screenX - max;
    if (screenY < min) cam.y -= min - screenY;
    if (screenY > max) cam.y += screenY - max;
    cam.x = clamp(cam.x, 0, WORLD_SIZE - VIEWPORT_SIZE);
    cam.y = clamp(cam.y, 0, WORLD_SIZE - VIEWPORT_SIZE);
  }

  function worldToScreen(x, y, cam) {
    return { x: (x - cam.x) * TILE, y: (y - cam.y) * TILE };
  }

  function isInViewport(x, y, cam) {
    return x >= cam.x && y >= cam.y && x < cam.x + VIEWPORT_SIZE && y < cam.y + VIEWPORT_SIZE;
  }

  function glyph(text, x, y, color) {
    ctx.fillStyle = color;
    ctx.font = text.length > 2 ? "14px Courier New" : "22px Courier New";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + TILE / 2, y + TILE / 2 + 1);
  }

  function drawFloorDoor(x, y, kind) {
    const isAdvance = kind === "advance";
    const frame = isAdvance ? "#f2c94c" : "#7ec8ff";
    const panel = isAdvance ? "#5c3d26" : "#1a3050";
    const panelDark = isAdvance ? "#3e2a1c" : "#0d1622";
    const glow = isAdvance ? "rgba(242, 201, 76, 0.32)" : "rgba(126, 200, 255, 0.34)";
    const rune = isAdvance ? "#ff6020" : "#a8d8e8";

    ctx.fillStyle = glow;
    ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    ctx.fillStyle = "rgba(2, 3, 6, 0.5)";
    ctx.fillRect(x + 5, y + 3, TILE - 10, TILE - 5);

    ctx.fillStyle = frame;
    ctx.fillRect(x + 6, y + 4, TILE - 12, 4);
    ctx.fillRect(x + 5, y + 8, 4, TILE - 10);
    ctx.fillRect(x + TILE - 9, y + 8, 4, TILE - 10);
    ctx.fillRect(x + 6, y + TILE - 6, TILE - 12, 3);

    ctx.fillStyle = panel;
    ctx.fillRect(x + 10, y + 8, 12, 20);
    ctx.fillStyle = panelDark;
    ctx.fillRect(x + 12, y + 10, 8, 16);
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.fillRect(x + 12, y + 10, 3, 15);

    ctx.fillStyle = rune;
    if (isAdvance) {
      ctx.fillRect(x + 14, y + 14, 4, 2);
      ctx.fillRect(x + 16, y + 16, 4, 2);
      ctx.fillRect(x + 14, y + 18, 4, 2);
    } else {
      ctx.fillRect(x + 14, y + 14, 4, 2);
      ctx.fillRect(x + 12, y + 16, 4, 2);
      ctx.fillRect(x + 14, y + 18, 4, 2);
    }
    ctx.fillRect(x + (isAdvance ? 19 : 11), y + 20, 2, 3);
  }

  function drawStoneWall(px, py, worldX, worldY, baseColor) {
    const shift = (worldX * 7 + worldY * 11) % 4;
    ctx.fillStyle = baseColor;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fillRect(px + 2, py + 2, TILE - 4, 3);
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.fillRect(px + 2, py + TILE - 5, TILE - 4, 3);
    ctx.strokeStyle = "rgba(8, 10, 14, 0.85)";
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 2, py + 10);
    ctx.lineTo(px + TILE - 2, py + 10);
    ctx.moveTo(px + 2, py + 21);
    ctx.lineTo(px + TILE - 2, py + 21);
    ctx.moveTo(px + 10 + shift, py + 2);
    ctx.lineTo(px + 10 + shift, py + 10);
    ctx.moveTo(px + 21 - shift, py + 10);
    ctx.lineTo(px + 21 - shift, py + 21);
    ctx.moveTo(px + 13 + shift, py + 21);
    ctx.lineTo(px + 13 + shift, py + TILE - 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
    ctx.fillRect(px + 5 + shift, py + 5, 4, 3);
    ctx.fillRect(px + 18 - shift, py + 15, 5, 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
    ctx.fillRect(px + 8, py + 24, 9, 2);
  }

  function drawHero(cam) {
    const pos = worldToScreen(app.player.x, app.player.y, cam);
    drawHeroSprite(pos.x, pos.y, 2, { mode: "exploration", direction: app.facing || "south" });
  }

  function drawAutoWalkSignal(cam) {
    const signal = app.autoWalkSignal;
    if (!signal || app.mode !== "EXPLORATION") return;
    const now = performance.now();
    const age = now - signal.startedAt;
    if (age > SIGNAL_DURATION_MS + SIGNAL_EXIT_DURATION_MS) {
      clearAutoWalkSignal();
      return;
    }
    const style = autoWalkSignalStyle(signal.type);
    const heroPos = worldToScreen(app.player.x, app.player.y, cam);
    const topY = heroPos.y - 10;
    const side = topY < 10;
    const cx = side ? heroPos.x + TILE + 10 : heroPos.x + TILE / 2;
    const cyBase = side ? heroPos.y + 10 : topY;
    const bob = Math.sin(now / 1000 * Math.PI * 2);
    const cy = cyBase + bob;
    const entry = Math.min(1, age / SIGNAL_ENTRY_DURATION_MS);
    const pop = 0.5 + 0.5 * (1 - Math.pow(1 - entry, 3));
    const fade = age > SIGNAL_DURATION_MS ? Math.max(0, 1 - (age - SIGNAL_DURATION_MS) / SIGNAL_EXIT_DURATION_MS) : 1;
    const pulse = 0.6 + 0.4 * ((Math.sin(now / SIGNAL_PULSE_PERIOD_MS * Math.PI * 2) + 1) / 2);
    const haloT = (now % SIGNAL_HALO_PERIOD_MS) / SIGNAL_HALO_PERIOD_MS;
    ctx.save();
    ctx.globalAlpha = fade * pulse;
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = fade * (0.6 * (1 - haloT));
    ctx.beginPath();
    ctx.ellipse(cx, cy, 4 + haloT * 6, 4 + haloT * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = fade * pulse;
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);
    ctx.fillStyle = "#0a0a0a";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = style.color;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    drawAutoWalkSignalIcon(style.icon);
    ctx.restore();
  }

  function autoWalkSignalStyle(type) {
    const styles = {
      enemy: { color: "#a82020", icon: "sword" },
      trapped_chest: { color: "#e05a10", icon: "key" },
      chest: { color: "#f2c94c", icon: "key" },
      elite_chest: { color: "#9b59b6", icon: "key" },
      stairs: { color: "#4080f0", icon: "arrow" },
      npc: { color: "#5fa060", icon: "person" },
      shrine: { color: "#60c0d0", icon: "cross" },
      item: { color: "#f0f0f4", icon: "dot" },
      special_door: { color: "#f2c94c", icon: "door" }
    };
    return styles[type] || { color: "#f2c94c", icon: "bang" };
  }

  function drawAutoWalkSignalIcon(icon) {
    ctx.fillStyle = "#f0f0f4";
    if (icon === "sword") {
      ctx.fillRect(-1, -5, 2, 7);
      ctx.fillRect(1, -3, 2, 2);
      ctx.fillRect(-3, 1, 6, 1);
      ctx.fillStyle = "#0a0a0a";
      ctx.fillRect(-1, 3, 2, 2);
      return;
    }
    if (icon === "key") {
      ctx.fillRect(-3, -2, 3, 3);
      ctx.fillRect(0, -1, 5, 1);
      ctx.fillRect(3, 0, 1, 2);
      ctx.fillRect(5, 0, 1, 2);
      return;
    }
    if (icon === "arrow") {
      ctx.fillRect(-1, -5, 2, 8);
      ctx.fillRect(-3, -3, 6, 2);
      ctx.fillRect(-2, -4, 4, 1);
      return;
    }
    if (icon === "person") {
      ctx.fillRect(-1, -5, 2, 2);
      ctx.fillRect(-2, -2, 4, 4);
      ctx.fillRect(-3, 1, 2, 3);
      ctx.fillRect(1, 1, 2, 3);
      return;
    }
    if (icon === "cross") {
      ctx.fillRect(-1, -5, 2, 9);
      ctx.fillRect(-4, -2, 8, 2);
      return;
    }
    if (icon === "door") {
      ctx.fillRect(-3, -5, 6, 9);
      ctx.fillStyle = "#0a0a0a";
      ctx.fillRect(1, 0, 1, 1);
      return;
    }
    if (icon === "dot") {
      ctx.fillRect(-2, -2, 4, 4);
      return;
    }
    ctx.fillRect(-1, -5, 2, 6);
    ctx.fillRect(-1, 3, 2, 2);
  }

  function drawWorldEntity(ent, cam) {
    const pos = worldToScreen(ent.x, ent.y, cam);
    const x = pos.x;
    const y = pos.y;
    if (ent.kind === "chest") return drawChestSprite(x, y, 2, ent.opened);
    if (ent.kind === "elite_chest") return drawSpecialChestSprite(x, y, 2, ent.opened);
    if (ent.kind === "shrine") return drawShrineSprite(x, y, 2);
    if (ent.kind === "boss") drawBossWorldAura(x, y);
    if (ent.kind === "elite") drawEliteWorldAura(x, y);
    if (ent.kind === "enemy" && ent.respawnCount > 0) drawRespawnDecayAura(x, y, ent.respawnCount);
    drawEnemySprite(ent.template.spriteId || ent.template.id, ent.kind === "boss" ? x : x, ent.kind === "boss" ? y : y, ent.kind === "boss" ? 2 : 2);
    if (ent.kind === "elite") {
      ctx.fillStyle = "rgba(242, 201, 76, 0.18)";
      ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
    }
  }

  function drawBattleHero(x, y) {
    drawSoftShadow(x + 47, y + 98, 82, 14);
    drawHeroSprite(x, y, 6, { mode: "battle" });
    drawTheronBattleEffects(x, y, 6);
  }

  function drawBattleEnemy(enemy, x, y) {
    const scale = enemy.isBoss ? 4 : 6;
    drawSoftShadow(x + (enemy.isBoss ? 32 : 48), y + scale * 15, enemy.isBoss ? 122 : 82, 18);
    drawEnemySprite(enemy.spriteId || enemy.id, x, y, scale);
  }

  function drawBossWorldAura(x, y) {
    const cx = x + TILE / 2;
    const cy = y + TILE / 2;
    ctx.fillStyle = "rgba(190, 64, 96, 0.32)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 28, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(2, 3, 6, 0.45)";
    ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = "rgba(244, 201, 93, 0.65)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
    ctx.strokeStyle = "rgba(230, 101, 101, 0.75)";
    ctx.strokeRect(x + 6, y + 6, TILE - 12, TILE - 12);
  }

  function drawEliteWorldAura(x, y) {
    const pulse = 0.6 + 0.4 * ((Math.sin(performance.now() / 160) + 1) / 2);
    ctx.strokeStyle = "rgba(242, 201, 76, " + pulse.toFixed(2) + ")";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
    ctx.fillStyle = "#f2c94c";
    ctx.fillRect(x + 12, y - 5, 8, 3);
    ctx.fillRect(x + 10, y - 2, 12, 3);
    ctx.fillStyle = "rgba(242, 201, 76, " + pulse.toFixed(2) + ")";
    ctx.fillRect(x + 5, y + 8 + Math.floor(performance.now() / 250) % 3, 2, 2);
    ctx.fillRect(x + 25, y + 12 + Math.floor(performance.now() / 300) % 3, 2, 2);
    ctx.fillRect(x + 15, y + 25 - Math.floor(performance.now() / 220) % 3, 2, 2);
  }

  function drawRespawnDecayAura(x, y, respawnCount) {
    const alpha = respawnCount >= 2 ? 0.15 : 0.3;
    ctx.fillStyle = "rgba(180, 186, 196, " + alpha + ")";
    ctx.beginPath();
    ctx.ellipse(x + TILE / 2, y + TILE / 2 + 2, 18, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBossBattleAura(enemy) {
    const color = enemy.id === "sealer" ? "rgba(126, 200, 255, 0.26)" : "rgba(190, 64, 96, 0.26)";
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(470, 280, 142, 122, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = enemy.id === "sealer" ? "rgba(234, 247, 255, 0.55)" : "rgba(244, 201, 93, 0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(470, 280, 108, 92, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = enemy.id === "young_dragon" ? "rgba(255, 109, 58, 0.65)" : "rgba(230, 101, 101, 0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(470, 280, 84, 72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawBossArena(enemy) {
    const pulse = (Math.sin(performance.now() / 420) + 1) / 2;
    if (enemy.id === "slime_king") {
      ctx.fillStyle = "#111827";
      ctx.fillRect(46, 92, 548, 322);
      ctx.fillStyle = "rgba(95, 160, 96, 0.22)";
      ctx.beginPath(); ctx.ellipse(330, 356, 218, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(126, 200, 255, 0.16)";
      for (let i = 0; i < 7; i += 1) ctx.fillRect(84 + i * 70, 112 + ((i * 13) % 42), 4, 18 + (i % 3) * 8);
      ctx.fillStyle = "rgba(242, 201, 76, 0.18)";
      ctx.fillRect(476, 360, 22, 5);
      return;
    }
    if (enemy.id === "fallen_knight") {
      ctx.fillStyle = "#151018";
      ctx.fillRect(46, 92, 548, 322);
      ctx.fillStyle = "rgba(138, 63, 191, 0.22)";
      ctx.fillRect(84, 112, 24, 164);
      ctx.fillRect(536, 112, 24, 164);
      ctx.fillStyle = "rgba(216, 208, 184, 0.16)";
      for (let i = 0; i < 8; i += 1) ctx.strokeRect(80 + i * 58, 330 + (i % 2) * 12, 46, 24);
      return;
    }
    if (enemy.id === "young_dragon") {
      ctx.fillStyle = "#130909";
      ctx.fillRect(46, 92, 548, 322);
      ctx.fillStyle = "rgba(255, 96, 32, 0.45)";
      ctx.fillRect(46, 368, 548, 16);
      ctx.fillStyle = "rgba(255, 109, 58, " + (0.18 + pulse * 0.16).toFixed(2) + ")";
      ctx.beginPath(); ctx.ellipse(500, 128, 74, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(470, 120, 90, 20);
      return;
    }
    ctx.fillStyle = "#111827";
    ctx.fillRect(46, 92, 548, 322);
    ctx.strokeStyle = "rgba(240, 208, 64, 0.42)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(320, 338, 176, 42, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(126, 200, 255, 0.24)";
    ctx.strokeRect(94, 116, 40, 182);
    ctx.strokeRect(510, 116, 40, 182);
  }

  function drawBossHpBar(enemy) {
    const pct = clamp(Math.max(0, enemy.hp) / enemy.hpMax, 0, 1);
    const x = 64;
    const y = 28;
    const w = 512;
    const blink = pct < 0.25 ? 0.55 + 0.45 * ((Math.sin(performance.now() / 220) + 1) / 2) : 1;
    ctx.fillStyle = "#edf4ff";
    ctx.font = "16px Courier New";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(enemy.name.toUpperCase(), 320, y - 4);
    ctx.fillStyle = "#05070a";
    ctx.fillRect(x - 2, y - 2, w + 4, 16);
    ctx.fillStyle = "#351018";
    ctx.fillRect(x, y, w, 12);
    ctx.fillStyle = "rgba(192, 32, 32, " + blink.toFixed(2) + ")";
    ctx.fillRect(x, y, Math.floor(w * pct), 12);
    ctx.strokeStyle = "#0a0a0a";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, 12);
  }

  function drawBossIntro(enemy) {
    if (!app.battle.bossIntroUntil || performance.now() >= app.battle.bossIntroUntil) return;
    const left = app.battle.bossIntroUntil - performance.now();
    const progress = clamp(1 - left / 2000, 0, 1);
    ctx.fillStyle = "rgba(0, 0, 0, 0.58)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const scale = progress < 0.6 ? 5 : 4 + (1 - progress) * 1.2;
    drawEnemySprite(enemy.id, 320 - 8 * scale, 168 - 8 * scale, scale);
    ctx.fillStyle = "#f2c94c";
    ctx.font = "30px Courier New";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(enemy.name.toUpperCase(), 320, 300);
    ctx.fillStyle = "#edf4ff";
    ctx.font = "18px Courier New";
    ctx.fillText(BOSS_TITLES[enemy.id], 320, 330);
  }

  function drawBattleNotice() {
    const notice = app.battle && app.battle.visualNotice;
    if (!notice) return;
    if (performance.now() > notice.expiresAt) {
      app.battle.visualNotice = null;
      return;
    }
    ctx.fillStyle = notice.color;
    ctx.font = "26px Courier New";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(notice.text, 470, 188);
  }

  function drawHeroSprite(x, y, s, options) {
    const opts = options || {};
    const armor = theronArmorPalette();
    const palette = {
      0: THERON.outline,
      1: THERON.skin,
      2: THERON.skinShadow,
      3: THERON.hair,
      4: THERON.hairShadow,
      5: THERON.eyes,
      6: armor.tunic,
      7: THERON.leather,
      8: armor.trim,
      9: THERON.rune,
      a: THERON.scar,
      b: armor.extra
    };
    if (opts.mode === "battle") {
      drawTheronBattleSprite(x, y, s, palette);
      drawTheronAccessory(x, y, s, true);
      drawTheronWeapon(x, y, s);
      return;
    }
    drawTheronExplorationSprite(x, y, s, opts.direction || "south", palette);
    drawTheronAccessory(x, y, s, false);
  }

  function drawTheronExplorationSprite(x, y, s, direction, palette) {
    const south = [
      "................",
      ".....00000......",
      "....033330......",
      "...0344430......",
      "...0415140......",
      "....011110......",
      "...0066600......",
      "...0666660......",
      "..00668600......",
      "..06a66690......",
      "...077770......",
      "...077770......",
      "...070070......",
      "..00700700......",
      "..00700700......",
      "................"
    ];
    const north = [
      "................",
      ".....00000......",
      "....033330......",
      "...0344430......",
      "...0344430......",
      "....011110......",
      "...0066600......",
      "...0666660......",
      "..00668600......",
      "..06666690......",
      "...077770......",
      "...077770......",
      "...070070......",
      "..00700700......",
      "..00700700......",
      "................"
    ];
    const east = [
      "................",
      ".....0000.......",
      "....033330......",
      "...0344430......",
      "...0411540......",
      "....011100......",
      "...0066600......",
      "...0666660......",
      "..00668600......",
      "..0666a690......",
      "...077770......",
      "...077770......",
      "...070070......",
      "..00700700......",
      "..00700700......",
      "................"
    ];
    const west = flipPattern(east);
    const pattern = direction === "north" ? north : direction === "east" ? east : direction === "west" ? west : south;
    drawPattern(x, y, s, pattern, palette);
    drawTheronSealRune(x, y, s, direction === "west");
  }

  function drawTheronBattleSprite(x, y, s, palette) {
    drawPattern(x, y, s, [
      "................",
      "....00000.......",
      "...0333330......",
      "...0344430......",
      "...0411540......",
      "....011100......",
      "...0066600......",
      "..00666660......",
      "..066868660.....",
      "..066666690.....",
      "...0777770......",
      "...0770770......",
      "...0700700......",
      "..007000700.....",
      "..007...700.....",
      "................"
    ], palette);
    drawTheronSealRune(x, y, s, false);
  }

  function drawTheronSealRune(x, y, s, mirrored) {
    const pulse = 0.6 + 0.4 * ((Math.sin(performance.now() / 240) + 1) / 2);
    ctx.fillStyle = "rgba(126, 200, 255, " + pulse.toFixed(2) + ")";
    ctx.fillRect(Math.floor(x + (mirrored ? 11 : 4) * s), Math.floor(y + 9 * s), s, s);
  }

  function drawTheronAccessory(x, y, s, battle) {
    const item = equippedItem("accessory");
    if (!item) return;
    const id = item.id;
    if (id.indexOf("elite_1_accessory") > -1 || id.indexOf("special_1_accessory") > -1 || id === "slime_crown") {
      ctx.fillStyle = "#f2c94c";
      ctx.fillRect(x + 10 * s, y + 9 * s, s, s);
    } else if (id.indexOf("elite_2_accessory") > -1 || id.indexOf("special_2_accessory") > -1 || id === "frost_relic") {
      ctx.fillStyle = "#9b59b6";
      ctx.fillRect(x + 7 * s, y + 8 * s, s, s);
      ctx.fillRect(x + 8 * s, y + 8 * s, s, s);
    } else if (id.indexOf("elite_3_accessory") > -1 || id.indexOf("special_3_accessory") > -1 || id === "ember_ring") {
      ctx.fillStyle = "#ff6d3a";
      ctx.fillRect(x + 11 * s, y + 4 * s, s, s);
    } else if (battle && (id.indexOf("elite_4_accessory") > -1 || id.indexOf("special_4_accessory") > -1)) {
      ctx.strokeStyle = "rgba(234, 247, 255, 0.4)";
      ctx.lineWidth = Math.max(1, Math.floor(s / 2));
      ctx.strokeRect(x + 2 * s, y + 1 * s, 12 * s, 14 * s);
    }
  }

  function drawTheronWeapon(x, y, s) {
    const item = equippedItem("weapon");
    const id = item ? item.id : "";
    let blade = "#d9e6f2";
    let grip = "#c0a060";
    if (id.indexOf("elite_2_weapon") > -1 || id.indexOf("special_2_weapon") > -1 || id === "fallen_oath") blade = "#2b2238";
    if (id.indexOf("elite_3_weapon") > -1 || id.indexOf("special_3_weapon") > -1) blade = "#ff6d3a";
    if (id.indexOf("elite_4_weapon") > -1 || id.indexOf("special_4_weapon") > -1 || id === "sealbreaker") blade = "#eaf7ff";
    ctx.fillStyle = grip;
    ctx.fillRect(x + 12 * s, y + 8 * s, 2 * s, s);
    ctx.fillStyle = blade;
    if (id.indexOf("elite_2_weapon") > -1 || id.indexOf("special_2_weapon") > -1) {
      ctx.fillRect(x + 13 * s, y + 4 * s, s, 5 * s);
      ctx.fillRect(x + 14 * s, y + 3 * s, 2 * s, s);
      ctx.fillRect(x + 15 * s, y + 4 * s, s, s);
      ctx.fillStyle = "#9b59b6";
      ctx.fillRect(x + 14 * s, y + 5 * s, s, s);
      return;
    }
    ctx.fillRect(x + 13 * s, y + 5 * s, s, 5 * s);
    ctx.fillRect(x + 14 * s, y + 4 * s, s, 5 * s);
    if (id.indexOf("elite_3_weapon") > -1 || id.indexOf("special_3_weapon") > -1) {
      ctx.fillStyle = "rgba(255, 109, 58, 0.72)";
      ctx.fillRect(x + 15 * s, y + 5 * s, s, 3 * s);
    }
    if (id.indexOf("elite_4_weapon") > -1 || id.indexOf("special_4_weapon") > -1 || id === "sealbreaker") {
      ctx.fillStyle = "#f2c94c";
      ctx.fillRect(x + 14 * s, y + 5 * s, s, s);
      ctx.fillRect(x + 14 * s, y + 8 * s, s, s);
    }
  }

  function drawTheronBattleEffects(x, y, s) {
    if (!app.hero || !app.battle) return;
    const hpMax = stats().hpMax;
    if (app.hero.hp / hpMax < 0.25) {
      const pulse = 0.08 + 0.14 * ((Math.sin(performance.now() / 320) + 1) / 2);
      ctx.fillStyle = "rgba(230, 101, 101, " + pulse.toFixed(2) + ")";
      ctx.fillRect(x + s, y + s, 14 * s, 14 * s);
    }
    if (app.battle.shieldTurns > 0) {
      ctx.strokeStyle = "rgba(126, 200, 255, 0.58)";
      ctx.lineWidth = Math.max(2, Math.floor(s / 2));
      ctx.strokeRect(x + s, y + s, 14 * s, 14 * s);
    }
    if (app.battle.lastStandTurns > 0 || app.battle.lastStandFlash > 0) {
      const alpha = app.battle.lastStandFlash > 0 ? 0.9 : 0.56;
      ctx.strokeStyle = "rgba(242, 201, 76, " + alpha + ")";
      ctx.lineWidth = Math.max(2, Math.floor(s / 2));
      ctx.strokeRect(x, y, 16 * s, 16 * s);
      ctx.strokeStyle = "rgba(155, 89, 182, 0.7)";
      ctx.strokeRect(x + 2 * s, y + 2 * s, 12 * s, 12 * s);
    }
  }

  function theronArmorPalette() {
    const item = equippedItem("armor");
    const id = item ? item.id : "";
    if (id.indexOf("elite_1_armor") > -1 || id.indexOf("special_1_armor") > -1 || id === "knight_armor") return { tunic: "#c8d8e8", trim: "#eaf7ff", extra: "#c0a060" };
    if (id.indexOf("elite_2_armor") > -1 || id.indexOf("special_2_armor") > -1 || id === "bone_armor") return { tunic: "#6d617f", trim: "#eee8d4", extra: "#d8d0b8" };
    if (id.indexOf("elite_3_armor") > -1 || id.indexOf("special_3_armor") > -1 || id === "dragon_armor" || id === "dragon_heart") return { tunic: "#181018", trim: "#ff6d3a", extra: "#d93622" };
    if (id.indexOf("elite_4_armor") > -1 || id.indexOf("special_4_armor") > -1 || id === "sanctum_plate") return { tunic: "#eaf7ff", trim: "#f2c94c", extra: "#7ec8ff" };
    return { tunic: THERON.tunic, trim: THERON.metal, extra: THERON.tunic };
  }

  function flipPattern(pattern) {
    return pattern.map(function (row) { return row.split("").reverse().join(""); });
  }

  function drawEnemySprite(id, x, y, s) {
    if (isBossId(id)) return drawBossSprite(id, x, y, s);
    const family = enemyFamily(id);
    if (family === "slime") return drawPattern(x, y, s, [
      "............",
      "............",
      "....4444....",
      "...444444...",
      "..44444444..",
      ".444141444.",
      ".444444444.",
      "..4442444..",
      "...2222....",
      "............"
    ], slimePalette(id));
    if (family === "beast") return drawPattern(x, y, s, [
      "............",
      "..3....3...",
      ".333..333..",
      ".34444443..",
      "..414414...",
      "..444444...",
      ".45555554..",
      "..55..55...",
      ".66....66..",
      "............"
    ], { 1: "#f8f1d6", 2: "#573a2d", 3: "#231922", 4: "#7a4f3a", 5: "#4b2f28", 6: "#d8b16d" });
    if (family === "undead") return drawPattern(x, y, s, [
      "....2222....",
      "...211112...",
      "...151512...",
      "....1111....",
      "..33333333..",
      ".333555533.",
      "..35..53...",
      "..55..55...",
      ".66....66..",
      "............"
    ], { 1: "#d8d0b8", 2: "#eee8d4", 3: "#6d617f", 5: "#2b2238", 6: "#b9a57b" });
    if (family === "fire") return drawPattern(x, y, s, [
      ".....2......",
      "....232.....",
      "...23332....",
      "..2334332...",
      ".23444432..",
      ".34414143..",
      "..444444...",
      "..555555...",
      ".55....55..",
      "............"
    ], { 1: "#fff1a6", 2: "#ff6d3a", 3: "#d93622", 4: "#5b1915", 5: "#2b1514" });
    if (family === "holy") return drawPattern(x, y, s, [
      "....7777....",
      "...766667...",
      "..76666667..",
      "..66166166..",
      "...666666...",
      "..55555555..",
      ".555444555.",
      "...4..4....",
      "..44..44...",
      "............"
    ], { 1: "#9ee8ff", 4: "#c8d8e8", 5: "#384e78", 6: "#eaf7ff", 7: "#f4c95d" });
    return drawPattern(x, y, s, bossPattern(id), bossPalette(id));
  }

  function drawBossSprite(id, x, y, s) {
    drawPattern(x, y, s, bossPattern(id), bossPalette(id));
    const pulse = 0.45 + 0.55 * ((Math.sin(performance.now() / 320) + 1) / 2);
    if (id === "slime_king") {
      ctx.fillStyle = "rgba(103, 215, 139, " + (0.25 + pulse * 0.3).toFixed(2) + ")";
      ctx.fillRect(x + 6 * s, y + 8 * s, 4 * s, 3 * s);
      ctx.fillStyle = "#edf4ff";
      ctx.fillRect(x + 4 * s, y + 4 * s, s, s);
      ctx.fillRect(x + 5 * s, y + 3 * s, s, s);
      ctx.fillStyle = "rgba(95, 160, 96, " + pulse.toFixed(2) + ")";
      ctx.fillRect(x + 3 * s, y + (13 + Math.floor(performance.now() / 500) % 2) * s, s, s);
      ctx.fillRect(x + 11 * s, y + (12 + Math.floor(performance.now() / 430) % 2) * s, s, s);
      return;
    }
    if (id === "fallen_knight") {
      ctx.fillStyle = "rgba(138, 63, 191, " + pulse.toFixed(2) + ")";
      ctx.fillRect(x + 6 * s, y + 3 * s, s, s);
      ctx.fillRect(x + 9 * s, y + 3 * s, s, s);
      ctx.strokeStyle = "rgba(192, 192, 192, 0.58)";
      ctx.lineWidth = Math.max(1, Math.floor(s / 2));
      ctx.beginPath();
      ctx.moveTo(x + 6 * s, y + 12 * s);
      ctx.lineTo(x + 2 * s, y + 15 * s);
      ctx.stroke();
      if (app.battle && app.battle.enemy.id === id && app.battle.enemy.defensiveEnrage) {
        ctx.strokeStyle = "rgba(138, 63, 191, 0.82)";
        ctx.strokeRect(x + 2 * s, y + s, 12 * s, 14 * s);
      }
      return;
    }
    if (id === "young_dragon") {
      ctx.fillStyle = "rgba(255, 96, 32, " + pulse.toFixed(2) + ")";
      ctx.fillRect(x + 7 * s, y + 7 * s, 3 * s, 2 * s);
      ctx.fillRect(x + 8 * s, y + 9 * s, 2 * s, s);
      ctx.fillStyle = "rgba(192, 192, 192, 0.45)";
      ctx.fillRect(x + 11 * s, y + (2 + Math.floor(performance.now() / 260) % 2) * s, s, s);
      ctx.fillRect(x + 12 * s, y + (1 + Math.floor(performance.now() / 320) % 2) * s, s, s);
      return;
    }
    ctx.strokeStyle = "rgba(240, 208, 64, " + pulse.toFixed(2) + ")";
    ctx.lineWidth = Math.max(1, Math.floor(s / 2));
    ctx.strokeRect(x + 5 * s, y + s, 5 * s, 3 * s);
    const t = performance.now() / 600;
    const cx = x + 8 * s;
    const cy = y + 8 * s;
    const colors = ["#f0d040", "#4080f0", "#c0a020", "#eaf7ff"];
    for (let i = 0; i < 4; i += 1) {
      const a = t + i * Math.PI / 2;
      ctx.fillStyle = colors[i];
      ctx.fillRect(cx + Math.cos(a) * 7 * s, cy + Math.sin(a) * 5 * s, Math.max(2, s), Math.max(2, s));
    }
  }

  function drawChestSprite(x, y, s, opened) {
    if (opened) return drawPattern(x, y, s, [
      "............",
      "...777777...",
      "..74444447..",
      ".744444447.",
      ".333333333.",
      ".355555553.",
      ".355...553.",
      ".355757553.",
      "..3333333...",
      "............"
    ], { 3: "#5b341f", 4: "#d99643", 5: "#8c542c", 7: "#f4c95d" });
    drawPattern(x, y, s, [
      "............",
      "............",
      "..33333333..",
      ".344444443.",
      ".344777443.",
      ".333333333.",
      ".355555553.",
      ".355757553.",
      "..3333333...",
      "............"
    ], { 3: "#5b341f", 4: "#d99643", 5: "#8c542c", 7: "#f4c95d" });
  }

  function drawSpecialChestSprite(x, y, s, opened) {
    if (!opened) {
      ctx.fillStyle = "rgba(155, 89, 182, 0.4)";
      ctx.fillRect(x - TILE, y - TILE, TILE * 3, TILE * 3);
    }
    const sparkle = Math.floor(performance.now() / 166) % 2;
    const palette = { 1: "#5b2a86", 2: "#3a1859", 3: "#f2c94c", 4: "#9b59b6", 5: "#fff1a6" };
    const closed = [
      "................",
      "................",
      "...3333333333...",
      "..311111111113..",
      ".31114444441113.",
      ".31111155111113.",
      ".33333333333333.",
      ".32222222222223.",
      ".32111111111123.",
      ".32111155111123.",
      ".32222222222223.",
      "..333333333333..",
      "................",
      "................",
      "................",
      "................"
    ];
    const open = [
      "................",
      "...3333333333...",
      "..311144444113..",
      ".31114444441113.",
      ".33333333333333.",
      "....11111111....",
      ".33333333333333.",
      ".32222222222223.",
      ".32111111111123.",
      ".32111155111123.",
      ".32222222222223.",
      "..333333333333..",
      "................",
      "................",
      "................",
      "................"
    ];
    drawPattern(x, y, s, opened ? open : closed, palette);
    if (!opened && sparkle) {
      ctx.fillStyle = "#fff1a6";
      ctx.fillRect(x + 8, y + 6, 3, 3);
      ctx.fillRect(x + 23, y + 19, 3, 3);
    }
  }

  function drawLootToast() {
    if (!app.lootToast) return;
    if (performance.now() > app.lootToast.expiresAt) {
      app.lootToast = null;
      return;
    }
    const x = 214;
    const y = 44;
    ctx.fillStyle = "rgba(5, 7, 10, 0.9)";
    ctx.fillRect(x, y, 212, 88);
    ctx.strokeStyle = app.lootToast.type === "save" ? app.lootToast.color || "#5fa060" : "#f4c95d";
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 2, y + 2, 208, 84);
    ctx.strokeStyle = "#506c99";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 8, y + 8, 196, 72);
    if (app.lootToast.type === "save") {
      drawSaveIcon(x + 24, y + 22, 4, app.lootToast.color);
      ctx.fillStyle = "#edf4ff";
      ctx.font = "16px Courier New";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(app.lootToast.title, x + 82, y + 24);
      ctx.fillStyle = app.lootToast.color || "#67d78b";
      ctx.font = "15px Courier New";
      ctx.fillText(app.lootToast.subtitle, x + 82, y + 48);
      return;
    }
    const item = ITEMS[app.lootToast.itemId];
    if (!item) return;
    drawItemIcon(app.lootToast.itemId, x + 24, y + 22, 4);
    ctx.fillStyle = "#edf4ff";
    ctx.font = "16px Courier New";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("Encontrado", x + 82, y + 24);
    ctx.fillStyle = "#f4c95d";
    ctx.font = "15px Courier New";
    ctx.fillText(item.name, x + 82, y + 48);
  }

  function drawSaveIcon(x, y, s, color) {
    drawPattern(x, y, s, [
      ".777777.",
      ".722227.",
      ".724427.",
      ".722227.",
      ".755557.",
      ".752257.",
      ".755557.",
      ".777777."
    ], { 2: color || "#6fa8ff", 4: "#edf4ff", 5: "#182135", 7: "#f4c95d" });
  }

  function drawItemIcon(itemId, x, y, s) {
    const item = ITEMS[itemId];
    if (!item) return;
    if (item.type === "consumable" && item.use && item.use.hp) {
      return drawPattern(x, y, s, [
        "..333...",
        "..777...",
        ".71117..",
        ".71117..",
        ".71117..",
        "..777..."
      ], { 1: "#e66565", 3: "#dff8ff", 7: "#f4c95d" });
    }
    if (item.type === "consumable" && item.use && item.use.mp) {
      return drawPattern(x, y, s, [
        "..333...",
        "..777...",
        ".71117..",
        ".71117..",
        ".71117..",
        "..777..."
      ], { 1: "#6fa8ff", 3: "#dff8ff", 7: "#f4c95d" });
    }
    if (itemId === "safe_retreat") {
      return drawPattern(x, y, s, [
        "...7...",
        "..777..",
        ".72227.",
        "..222..",
        "..242..",
        ".44444."
      ], { 2: "#7ec8ff", 4: "#edf4ff", 7: "#f4c95d" });
    }
    if (item.slot === "weapon") {
      return drawPattern(x, y, s, [
        ".....4.",
        "....44.",
        "...44..",
        "..44...",
        ".774...",
        ".77...."
      ], { 4: "#d9e6f2", 7: "#f4c95d" });
    }
    if (item.slot === "armor") {
      return drawPattern(x, y, s, [
        ".77777.",
        ".74447.",
        ".44444.",
        ".45554.",
        ".45554.",
        "..444.."
      ], { 4: "#d9e6f2", 5: "#6d7d92", 7: "#f4c95d" });
    }
    if (item.slot === "accessory") {
      return drawPattern(x, y, s, [
        "..777..",
        ".7...7.",
        "7..4..7",
        "7.444.7",
        ".7.4.7.",
        "..777.."
      ], { 4: "#67d78b", 7: "#f4c95d" });
    }
    drawPattern(x, y, s, [
      "..777..",
      ".74447.",
      ".74447.",
      ".74447.",
      "..777..",
      "...7..."
    ], { 4: "#eaf7ff", 7: "#f4c95d" });
  }

  function drawShrineSprite(x, y, s) {
    drawPattern(x, y, s, [
      ".....7......",
      "....777.....",
      ".....7......",
      "...22222....",
      "..2333332...",
      "..2337332...",
      "...33333....",
      "..5555555...",
      ".555555555..",
      "............"
    ], { 2: "#9edfff", 3: "#dff8ff", 5: "#3e668f", 7: "#f4c95d" });
  }

  function drawPattern(x, y, s, pattern, palette) {
    px(x, y, s, pattern, palette);
    drawPixelOutline(x, y, s, pattern[0].length, pattern.length);
  }

  function px(x, y, s, pattern, palette) {
    for (let row = 0; row < pattern.length; row += 1) {
      for (let col = 0; col < pattern[row].length; col += 1) {
        const key = pattern[row][col];
        if (key === ".") continue;
        ctx.fillStyle = palette[key] || key;
        ctx.fillRect(Math.floor(x + col * s), Math.floor(y + row * s), s, s);
      }
    }
  }

  function drawPixelOutline(x, y, s, w, h) {
    ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
    ctx.lineWidth = Math.max(1, Math.floor(s / 2));
    ctx.strokeRect(Math.floor(x + s), Math.floor(y + s), Math.floor((w - 2) * s), Math.floor((h - 2) * s));
  }

  function drawSoftShadow(x, y, w, h) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawNameplate(text, x, y) {
    ctx.fillStyle = "rgba(5, 7, 10, 0.78)";
    ctx.fillRect(x - 95, y - 18, 190, 28);
    ctx.strokeStyle = "#506c99";
    ctx.strokeRect(x - 95, y - 18, 190, 28);
    ctx.fillStyle = "#edf4ff";
    ctx.font = "16px Courier New";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y - 4);
  }

  function enemyFamily(id) {
    if (id.indexOf("slime") > -1) return "slime";
    if (id === "rat" || id === "bat") return "beast";
    if (id === "skeleton" || id === "zombie" || id === "ghost" || id === "wraith") return "undead";
    if (id === "imp" || id === "fire_elemental" || id === "salamander" || id === "young_dragon") return "fire";
    if (id === "cultist" || id === "golem") return "holy";
    return "boss";
  }

  function isBossId(id) {
    return id === "slime_king" || id === "fallen_knight" || id === "young_dragon" || id === "sealer";
  }

  function slimePalette(id) {
    return id === "slime_king"
      ? { 1: "#fff1a6", 2: "#244b3d", 4: "#45c486" }
      : { 1: "#e8fff2", 2: "#1c5a4c", 4: "#4dd194" };
  }

  function bossPalette(id) {
    if (id === "slime_king") return { 0: "#0a0a0a", 1: "#edf4ff", 2: "#5fa060", 3: "#2d5530", 4: "#102f30", 5: "#8b7030", 6: "#f2c94c", 7: "#3e2a1c", 8: "#c99d7e", 9: "#67d78b" };
    if (id === "fallen_knight") return { 0: "#0a0a0a", 1: "#8a3fbf", 2: "#2e3544", 3: "#63708a", 4: "#6b3518", 5: "#1a1a1a", 6: "#c0c0c0", 7: "#8b7030", 8: "#d8d0b8", 9: "#2b2238" };
    if (id === "young_dragon") return { 0: "#0a0a0a", 1: "#f2c94c", 2: "#ff6020", 3: "#a82020", 4: "#e05a10", 5: "#5b1915", 6: "#2b1514", 7: "#edf4ff", 8: "#e0a020", 9: "#d93622" };
    if (id === "sealer") return { 0: "#0a0a0a", 1: "#f0d040", 2: "#f4edd5", 3: "#c0a020", 4: "#4080f0", 5: "#d8d8e0", 6: "#e8d8c0", 7: "#111827", 8: "#e0c068", 9: "#eaf7ff" };
    return { 1: "#fff1a6", 2: "#ff6d3a", 3: "#d93622", 4: "#5b1915", 5: "#2b1514", 6: "#f4c95d", 7: "#edf4ff" };
  }

  function bossPattern(id) {
    if (id === "slime_king") return [
      "......505.......",
      ".....55655......",
      "......555.......",
      "....2222222.....",
      "...229222922....",
      "..22222222222...",
      ".222012202222...",
      ".222222222222...",
      "22227222272222..",
      "22222282222222..",
      ".222222222222...",
      "..3332223333....",
      "..333333333.....",
      "...4444444......",
      "....44444.......",
      "................"
    ];
    if (id === "fallen_knight") return [
      ".....0000.......",
      "....022220......",
      "...0231320......",
      "...0231320......",
      "..005222500.....",
      ".0555222550.....",
      "055552225550....",
      "0655522255560...",
      ".066522225560...",
      "..602222220.....",
      "...0222220......",
      "...050050......0",
      "..00500500....00",
      ".0060..060...00.",
      ".060....060.00..",
      "................"
    ];
    if (id === "young_dragon") return [
      "0.....00.....0..",
      "00...0330...00..",
      ".00.033330.00...",
      "..003111300.....",
      "...0337330......",
      "..033333330.....",
      ".0398888930.....",
      "033982228930....",
      "003988889300....",
      "..033333300.....",
      "..060330600.....",
      ".0660330660.....",
      "....0550..060...",
      "...055550..060..",
      "..060...060.....",
      "................"
    ];
    if (id === "sealer") return [
      "..1.111.1.......",
      "...11111........",
      "....5555........",
      "...566650.......",
      "...561650.......",
      "..0044400.......",
      ".022222220......",
      "03222222230.....",
      ".322232223......",
      "..2223222.......",
      "..0222220.......",
      "...02220........",
      "...8888.........",
      "..8....8........",
      ".7..4..7..4.....",
      "................"
    ];
    return [
      "....6666....",
      "...622226...",
      "..62222226..",
      ".622422426.",
      ".224444422.",
      "..4444444...",
      ".333444333.",
      ".333444333.",
      "..55...55..",
      ".555...555."
    ];
  }

  window.runBalancePlaytest = runBalancePlaytest;
}());

// ============================================
// Estado Global do Jogo + Máquina de Estados
// ============================================

// Estados da máquina
var GameState = {
  TITLE: 'TITLE',
  EXPLORATION: 'EXPLORATION',
  BATTLE: 'BATTLE',
  INVENTORY: 'INVENTORY',
  DIALOGUE: 'DIALOGUE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
  LEVEL_UP: 'LEVEL_UP',
  PAUSE: 'PAUSE'
};

// Tipos de tile
var Tile = {
  FLOOR: 0,
  WALL: 1,
  DOOR: 2,
  STAIRS: 3,
  CHEST: 4,
  ENEMY: 5,
  BOSS: 6,
  NPC: 7,
  SANCTUARY: 8,
  TRAP: 9,
  FIRE: 10  // tiles de dano (andar 3)
};

// Cores dos tiles por andar — Paleta Global de 32 cores
// Sub-paletas conforme Guia de Estilo v1.0
var TILE_COLORS = {
  // Andar 1 — Masmorra Úmida: AZUL_PETROLEO, VERDE_MUSGO, VERDE_SLIME
  1: {
    [Tile.FLOOR]: '#2B5F75',    // AZUL_PETROLEO — chão úmido
    [Tile.WALL]: '#0A0A0A',     // NEUTRO_PRETO — paredes
    [Tile.DOOR]: '#5C3D26',     // MARROM — portas
    [Tile.STAIRS]: '#5FA060',   // VERDE_SLIME — escada
    [Tile.CHEST]: '#8B7030',    // AMARELO_ESCURO — baú
    [Tile.ENEMY]: '#2D5530',    // VERDE_MUSGO — inimigos
    [Tile.BOSS]: '#A82020',     // VERMELHO — boss
    [Tile.NPC]: '#2B5F75',      // AZUL_PETROLEO — NPC
    [Tile.SANCTUARY]: '#60C0D0',// CIANO_ESPECTRAL — santuário
    [Tile.TRAP]: '#2B5F75',     // invisível (mesmo floor)
    [Tile.FIRE]: '#2B5F75'      // sem fogo no andar 1
  },
  // Andar 2 — Catacumbas: ROXO_ESCURO, ROXO, VIOLETA_ESPECTRAL
  2: {
    [Tile.FLOOR]: '#3A1845',    // ROXO_ESCURO — chão
    [Tile.WALL]: '#0A0A0A',     // NEUTRO_PRETO — paredes
    [Tile.DOOR]: '#6B3518',     // FERRUGEM — portas
    [Tile.STAIRS]: '#8A3FBF',   // VIOLETA_ESPECTRAL — escada
    [Tile.CHEST]: '#B8B8C8',    // NEUTRO_QUASE_BRANCO — baú (osso)
    [Tile.ENEMY]: '#5B2A86',    // ROXO — inimigos
    [Tile.BOSS]: '#A82020',     // VERMELHO — boss
    [Tile.NPC]: '#8A3FBF',      // VIOLETA_ESPECTRAL — NPC
    [Tile.SANCTUARY]: '#3D3D52',// NEUTRO_MEDIO — santuário
    [Tile.TRAP]: '#3A1845',     // invisível (mesmo floor)
    [Tile.FIRE]: '#3A1845'      // sem fogo no andar 2
  },
  // Andar 3 — Câmaras de Magma: VERMELHO_ESCURO, VERMELHO, LARANJA
  3: {
    [Tile.FLOOR]: '#6B1515',    // VERMELHO_ESCURO — chão
    [Tile.WALL]: '#0A0A0A',     // NEUTRO_PRETO — obsidiana
    [Tile.DOOR]: '#E05A10',     // LARANJA — portas
    [Tile.STAIRS]: '#FF6020',   // LARANJA_BRILHO — escada
    [Tile.CHEST]: '#8B7030',    // AMARELO_ESCURO — baú (rocha aquecida)
    [Tile.ENEMY]: '#A82020',    // VERMELHO — inimigos
    [Tile.BOSS]: '#FF6020',     // LARANJA_BRILHO — boss
    [Tile.NPC]: '#E05A10',      // LARANJA — NPC
    [Tile.SANCTUARY]: '#E0A020',// AMARELO — santuário
    [Tile.TRAP]: '#6B1515',     // invisível (mesmo floor)
    [Tile.FIRE]: '#FF6020'      // LARANJA_BRILHO — fogo
  },
  // Andar 4 — Santuário do Selador: NEUTRO_BRANCO, DOURADO_BRILHO, AZUL_GELO
  4: {
    [Tile.FLOOR]: '#B8B8C8',    // NEUTRO_QUASE_BRANCO — mármore
    [Tile.WALL]: '#0A0A0A',     // NEUTRO_PRETO — paredes
    [Tile.DOOR]: '#F2C94C',     // DOURADO_BRILHO — portas
    [Tile.STAIRS]: '#A8D8E8',   // AZUL_GELO — escada
    [Tile.CHEST]: '#F2C94C',    // DOURADO_BRILHO — baú
    [Tile.ENEMY]: '#1A3050',    // AZUL_ESCURO — fissuras
    [Tile.BOSS]: '#F2C94C',     // DOURADO_BRILHO — boss
    [Tile.NPC]: '#60C0D0',      // CIANO_ESPECTRAL — NPC
    [Tile.SANCTUARY]: '#A8D8E8',// AZUL_GELO — santuário
    [Tile.TRAP]: '#B8B8C8',     // invisível (mesmo floor)
    [Tile.FIRE]: '#B8B8C8'      // sem fogo no andar 4
  }
};

// Emojis dos tiles
var TILE_EMOJIS = {
  [Tile.FLOOR]: '',
  [Tile.WALL]: '',
  [Tile.DOOR]: '🚪',
  [Tile.STAIRS]: '🪜',
  [Tile.CHEST]: '📦',
  [Tile.ENEMY]: '',  // usa emoji do inimigo
  [Tile.BOSS]: '',  // usa emoji do boss
  [Tile.NPC]: '💬',
  [Tile.SANCTUARY]: '⛲',
  [Tile.TRAP]: '',  // invisível
  [Tile.FIRE]: '🔥'
};

// Configurações globais
var CONFIG = {
  WORLD_SIZE: 60,       // dimensão lógica do grid da dungeon
  VIEWPORT_SIZE: 20,    // dimensão da janela renderizada no canvas
  TILE_SIZE: 32,
  VIEW_RADIUS: 2,
  MAX_INVENTORY: 20,
  SAVE_KEY: 'dungeon_escape_save_v1',
  FPS: 60,
  MOVE_COOLDOWN: 150,  // ms entre movimentos
  MAX_FLOORS: 4
};

// Estado global
var gameState = {
  current: GameState.TITLE,
  previous: null,
  hero: null,
  dungeon: null,
  currentFloor: 1,
  battle: null,
  dialogueQueue: [],
  dialogueIndex: 0,
  messageText: '',
  messageTimer: null,
  seeds: {}  // seed por andar
};

function getGameState() {
  return gameState.current;
}

function getGameFullState() {
  return gameState;
}

function setCurrentState(newState) {
  gameState.previous = gameState.current;
  gameState.current = newState;
}

function getPreviousState() {
  return gameState.previous;
}

// --- Hero Factory ---
function createHero() {
  // Stats base = sem equipamento. O total = base + equipamento.
  const base = {
    maxHp: 55, maxMp: 24,
    atk: 9, def: 6, spd: 7, lck: 3
  };
  
  return {
    name: 'Theron',
    level: 1,
    xp: 0,
    // Base stats (sem equipamento)
    baseMaxHp: base.maxHp, baseMaxMp: base.maxMp,
    baseAtk: base.atk, baseDef: base.def, baseSpd: base.spd, baseLck: base.lck,
    // Total stats (base + equipamento)
    hp: base.maxHp, maxHp: base.maxHp,
    mp: base.maxMp, maxMp: base.maxMp,
    atk: base.atk, def: base.def, spd: base.spd, lck: base.lck,
    gold: 0,
    // Habilidades desbloqueadas por nível (V3 — 8 skills)
    skills: [
      { id: 'fireball', name: 'Fireball', emoji: '🔥', mpCost: 5, power: 1.3, type: 'attack_fire', unlockLevel: 1 },
      { id: 'heal', name: 'Heal', emoji: '💚', mpCost: 12, power: 0.4, type: 'heal', unlockLevel: 1 },
      { id: 'quick_slash', name: 'Quick Slash', emoji: '⚔️', mpCost: 4, power: 1.0, type: 'attack_physical', unlockLevel: 2 },
      { id: 'magic_shield', name: 'Magic Shield', emoji: '🛡️', mpCost: 10, power: 1.5, type: 'buff_def', duration: 3, unlockLevel: 4 },
      { id: 'fire_javelin', name: 'FireJavelin', emoji: '🔥', mpCost: 16, power: 1.9, type: 'attack_fire_aoe', unlockLevel: 5 },
      { id: 'drain', name: 'Drain', emoji: '🟣', mpCost: 8, power: 1.0, type: 'drain', unlockLevel: 6 },
      { id: 'inferno', name: 'Inferno', emoji: '💥', mpCost: -1, power: 4.0, type: 'attack_inferno', unlockLevel: 7 },
      { id: 'last_stand', name: 'Last Stand', emoji: '🛡️', mpCost: 20, power: 0, type: 'buff_laststand', duration: 4, unlockLevel: 9 }
    ],
    equipment: { weapon: null, armor: null, accessory: null },
    inventory: [],  // { itemId, count }
    hasSafeRetreat: false,
    // Stats de run
    battlesWon: 0,
    bossesDefeated: 0,
    chestsOpened: 0,
    stepsTaken: 0,
    floorsCleared: 0
  };
}

// --- XP (V4: curva suavizada 30 × L^1.35) ---
function xpToLevel(level) {
  return Math.floor(30 * Math.pow(level, 1.35));
}

function addXP(hero, amount) {
  hero.xp += amount;
  const needed = xpToLevel(hero.level + 1);
  if (hero.xp >= needed) {
    hero.xp -= xpToLevel(hero.level);
    hero.level++;
    levelUp(hero);
    return true;  // leveled up
  }
  return false;
}

function levelUp(hero) {
  // Ganho base em todos os atributos
  const hpGain = 6 + Math.floor(Math.random() * 4);
  const mpGain = 2 + Math.floor(Math.random() * 3);
  const atkGain = 1 + Math.floor(Math.random() * 2);
  const defGain = 1 + Math.floor(Math.random() * 2);
  const spdGain = Math.floor(Math.random() * 2);
  const lckGain = Math.floor(Math.random() * 2);
  
  // Atualiza stats base
  hero.baseMaxHp += hpGain;
  hero.baseMaxMp += mpGain;
  hero.baseAtk += atkGain;
  hero.baseDef += defGain;
  hero.baseSpd += spdGain;
  hero.baseLck += lckGain;
  
  // Recalcula totais (base + equipamento é feito pelo inventory.js)
  hero.maxHp += hpGain;
  hero.maxMp += mpGain;
  hero.atk += atkGain;
  hero.def += defGain;
  hero.spd += spdGain;
  hero.lck += lckGain;
  
  // HP e MP totalmente restaurados
  hero.hp = hero.maxHp;
  hero.mp = hero.maxMp;
  
  // Bônus aleatório em 1-2 atributos
  const bonuses = 1 + Math.floor(Math.random() * 2);
  const attrs = ['maxHp', 'maxMp', 'atk', 'def', 'spd', 'lck'];
  for (let i = 0; i < bonuses; i++) {
    const attr = attrs[Math.floor(Math.random() * attrs.length)];
    hero[attr] += 2 + Math.floor(Math.random() * 3);
    // Atualiza base também
    if (attr === 'maxHp') { hero.baseMaxHp += 2 + Math.floor(Math.random() * 3); hero.hp = hero.maxHp; }
    if (attr === 'maxMp') { hero.baseMaxMp += 2 + Math.floor(Math.random() * 3); hero.mp = hero.maxMp; }
    if (attr === 'atk') hero.baseAtk += 2 + Math.floor(Math.random() * 3);
    if (attr === 'def') hero.baseDef += 2 + Math.floor(Math.random() * 3);
    if (attr === 'spd') hero.baseSpd += 2 + Math.floor(Math.random() * 3);
    if (attr === 'lck') hero.baseLck += 2 + Math.floor(Math.random() * 3);
  }
}

// --- Dungeon Factory ---
function createDungeonFloor(floor, seed) {
  const size = CONFIG.WORLD_SIZE;
  const grid = Array.from({ length: size }, () => Array(size).fill(Tile.WALL));
  const revealed = Array.from({ length: size }, () => Array(size).fill(false));
  const visible = Array.from({ length: size }, () => Array(size).fill(false));
  const enemies = [];
  const chests = [];
  const npcs = [];
  const traps = [];
  let bossDefeated = false;
  let stairUnlocked = false;
  let sanctuaryUsed = false;

  return {
    grid, revealed, visible,
    enemies, chests, npcs, traps,
    bossDefeated, stairUnlocked, sanctuaryUsed,
    floor, seed, size
  };
}

// --- Utilitários ---
function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function generateSeed() {
  return Math.floor(Math.random() * 999999);
}

// Dano calculado
function calculateDamage(attacker, defender, variance = 2) {
  const base = Math.max(1, attacker.atk - defender.def + rand(-variance, variance));
  return base;
}

// Chance de crítico
function isCritical(lck) {
  return Math.random() < (lck * 0.015);  // ~5% com LCK=3, ~12% com LCK=8
}

// Gerar dano com crítico
function dealDamage(attacker, defender, variance = 2) {
  let damage = calculateDamage(attacker, defender, variance);
  let critical = isCritical(attacker.lck);
  if (critical) damage = Math.floor(damage * 1.8);
  return { damage, critical };
}

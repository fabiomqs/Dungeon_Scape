// ============================================
// Sistema de Dificuldade
// ============================================

var Difficulty = {
  EASY: 'easy',
  NORMAL: 'normal',
  HARD: 'hard',
};

// Multiplicadores por dificuldade
var DIFFICULTY_MULTIPLIERS = {
  easy: {
    xp: 1.25,
    damageDealt: 1.15,
    damageReceived: 0.75,
    gold: 1.20,
    enemyDensity: 1.0,
    eliteRooms: 3,
    bossHp: 1.0,
    heroCritChance: 0.05,
    enemyCritChance: 0.05,
    infernoLimit: 'perBattle', // 1x por combate
  },
  normal: {
    xp: 1.0,
    damageDealt: 1.0,
    damageReceived: 1.0,
    gold: 1.0,
    enemyDensity: 1.0,
    eliteRooms: 3,
    bossHp: 1.0,
    heroCritChance: 0.05,
    enemyCritChance: 0.05,
    infernoLimit: 'perBattle',
  },
  hard: {
    xp: 0.35,
    damageDealt: 0.75,
    damageReceived: 1.50,
    gold: 0.70,
    enemyDensity: 1.20,
    eliteRooms: 4,
    bossHp: 1.15,
    heroCritChance: 0.03,
    enemyCritChance: 0.08,
    infernoLimit: 'perFloor', // 1x por andar no dificil
  },
};

// Cores e labels
var DIFFICULTY_INFO = {
  easy: {
    label: 'Fácil',
    icon: '⚪',
    color: '#F0F0F4',
    description: 'Para uma jornada tranquila.',
    mods: ['+25% XP', '+15% dano', '-25% recebido'],
    permadeathWarning: 'Permadeath ativo.',
  },
  normal: {
    label: 'Normal',
    icon: '🟡',
    color: '#F2C94C',
    description: 'Experiência balanceada recomendada.',
    mods: ['Padrão', 'Sem ajustes', 'adicionais.'],
    permadeathWarning: 'Permadeath ativo.',
    recommended: true,
  },
  hard: {
    label: 'Difícil',
    icon: '🔴',
    color: '#A82020',
    description: 'Para veteranos corajosos.',
    mods: ['-40% XP', '-25% dano', '+50% recebido', '+20% inim.'],
    permadeathWarning: 'Permadeath ativo. Suas mortes serão muitas.',
  },
};

// Estado global de dificuldade
var currentDifficulty = 'normal';

function getDifficulty() {
  return currentDifficulty;
}

function setDifficulty(difficulty) {
  currentDifficulty = difficulty || 'normal';
}

// Multiplicadores centralizados (usar em battle.js, save.js, etc.)
function getDifficultyMultiplier(type) {
  const m = DIFFICULTY_MULTIPLIERS[currentDifficulty];
  if (!m) return 1.0;
  return m[type] !== undefined ? m[type] : 1.0;
}

// Aplicar multiplicador de dificuldade a um valor
function applyDifficultyMultiplier(value, type) {
  return Math.floor(value * getDifficultyMultiplier(type));
}

// Verificar se é modo difícil
function isHardMode() {
  return currentDifficulty === 'hard';
}

// Verificar se é modo fácil
function isEasyMode() {
  return currentDifficulty === 'easy';
}

// Inferno: verificar se pode usar (perBattle vs perFloor)
var infernoUsedThisFloor = false;

function canUseInferno(infernoUsedThisBattle) {
  const limit = DIFFICULTY_MULTIPLIERS[currentDifficulty]?.infernoLimit || 'perBattle';
  if (limit === 'perFloor') {
    return !infernoUsedThisFloor;
  }
  return !infernoUsedThisBattle;
}

function markInfernoUsed() {
  const limit = DIFFICULTY_MULTIPLIERS[currentDifficulty]?.infernoLimit || 'perBattle';
  if (limit === 'perFloor') {
    infernoUsedThisFloor = true;
  }
}

function resetInferno() {
  // Reset ao mudar de andar
  infernoUsedThisFloor = false;
}

// Chance de crítico do herói
function getHeroCritChance(lck) {
  const base = DIFFICULTY_MULTIPLIERS[currentDifficulty]?.heroCritChance || 0.05;
  return lck * 0.015 + base;
}

// Chance de crítico do inimigo
function getEnemyCritChance(lck) {
  const base = DIFFICULTY_MULTIPLIERS[currentDifficulty]?.enemyCritChance || 0.05;
  return lck * 0.015 + base;
}

// Número de salas elite por andar
function getEliteRoomCount() {
  return DIFFICULTY_MULTIPLIERS[currentDifficulty]?.eliteRooms || 3;
}

// Multiplicador de HP do boss
function getBossHpMultiplier() {
  return DIFFICULTY_MULTIPLIERS[currentDifficulty]?.bossHp || 1.0;
}

// Multiplicador de densidade de inimigos
function getEnemyDensityMultiplier() {
  return DIFFICULTY_MULTIPLIERS[currentDifficulty]?.enemyDensity || 1.0;
}

// === Sistema de Decay de XP em Respawn ===

// Tabela de decay: [1ª morte, 2ª morte, 3ª morte, 4ª+ mortes]
var RESPAWN_DECAY_TABLE = [1.0, 0.5, 0.25, 0.1];

// Obter multiplicador de decay baseado no respawnCount do inimigo
function getRespawnDecayMultiplier(respawnCount) {
  if (respawnCount === undefined || respawnCount === null) return 1.0;
  const index = Math.min(respawnCount, RESPAWN_DECAY_TABLE.length - 1);
  return RESPAWN_DECAY_TABLE[index];
}

// Calcular XP final com dificuldade + decay
function getFinalXP(baseXP, respawnCount) {
  const diffMultiplier = getDifficultyMultiplier('xp');
  const decayMultiplier = getRespawnDecayMultiplier(respawnCount);
  return Math.floor(baseXP * diffMultiplier * decayMultiplier);
}

// Calcular ouro final com dificuldade + decay
function getFinalGold(baseGold, respawnCount) {
  const diffMultiplier = getDifficultyMultiplier('gold');
  const decayMultiplier = getRespawnDecayMultiplier(respawnCount);
  return Math.floor(baseGold * diffMultiplier * decayMultiplier);
}

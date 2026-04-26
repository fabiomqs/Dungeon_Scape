// ============================================
// Bestiário Completo (3 por andar × 4 andares = 12)
// Stats BASE — variação ±10% aplicada na geração
// REGRA: Nenhum inimigo comum ou elite se cura
// ============================================

var ENEMIES = {
  // ─── ANDAR 1 — Masmorra Úmida (lvl alvo 1-4) ───
  rat: {
    id: 'rat', name: 'Rato de Esgoto', emoji: '🐀',
    hp: 16, atk: 5, def: 2, spd: 8, lck: 2,
    xp: 15, gold: [3, 6],
    skills: [{ name: 'Mordida Rápida', type: 'attack', power: 1.2, mpCost: 0, doubleHitChance: 0.3 }],
    drops: [
      { itemId: 'potion_hp', chance: 0.2 },
      { itemId: 'rat_tail', chance: 0.05 }
    ]
  },
  slime: {
    id: 'slime', name: 'Slime Verde', emoji: '🟢',
    hp: 28, atk: 1, def: 2, spd: 3, lck: 1,
    xp: 15, gold: [4, 8],
    skills: [{ name: 'Cisão', type: 'split', power: 0, mpCost: 0 }],
    drops: [
      { itemId: 'potion_hp', chance: 0.25 },
      { itemId: 'potion_mp', chance: 0.1 },
      { itemId: 'slime_jelly', chance: 0.05 }
    ]
  },
  bat: {
    id: 'bat', name: 'Morcego de Caverna', emoji: '🦇',
    hp: 14, atk: 6, def: 1, spd: 9, lck: 4,
    xp: 15, gold: [2, 5],
    skills: [{ name: 'Voo Errático', type: 'attack', power: 1.1, mpCost: 0 }],
    evadeChance: 0.25,
    drops: [
      { itemId: 'potion_hp', chance: 0.15 },
      { itemId: 'potion_mp', chance: 0.25 },
      { itemId: 'bat_wing', chance: 0.05 }
    ]
  },

  // ─── ANDAR 2 — Catacumbas (lvl alvo 5-8) ───
  skeleton: {
    id: 'skeleton', name: 'Esqueleto Arqueiro', emoji: '💀',
    hp: 38, atk: 13, def: 5, spd: 8, lck: 3,
    xp: 30, gold: [9, 15],
    skills: [{ name: 'Tiro Certeiro', type: 'attack', power: 1.3, mpCost: 0, critChance: 0.4, critMult: 1.8 }],
    immuneTo: ['bleed'],
    drops: [
      { itemId: 'potion_hp', chance: 0.2 },
      { itemId: 'potion_mp', chance: 0.15 },
      { itemId: 'bone_blade', chance: 0.08 }
    ]
  },
  zombie: {
    id: 'zombie', name: 'Zumbi Putrefato', emoji: '🧟',
    hp: 60, atk: 11, def: 9, spd: 4, lck: 2,
    xp: 30, gold: [11, 18],
    skills: [{ name: 'Veneno Pútrido', type: 'poison', power: 1.0, mpCost: 0, poisonDmg: 4, poisonTurns: 3 }],
    drops: [
      { itemId: 'potion_hp', chance: 0.25 },
      { itemId: 'antidote', chance: 0.1 },
      { itemId: 'zombie_flesh', chance: 0.05 }
    ]
  },
  ghost: {
    id: 'ghost', name: 'Fantasma Uivante', emoji: '👻',
    hp: 32, atk: 7, def: 4, spd: 9, lck: 5,
    xp: 30, gold: [8, 14],
    skills: [
      { name: 'Uivo Mental', type: 'magic', power: 1.4, mpCost: 0, ignoreDef: true },
      { name: 'Ataque Básico', type: 'attack', power: 1.0, mpCost: 0 }
    ],
    aiWeights: { magic: 0.5, attack: 0.5 },
    drops: [
      { itemId: 'potion_mp', chance: 0.2 },
      { itemId: 'potion_hp', chance: 0.15 },
      { itemId: 'ghost_cloth', chance: 0.07 }
    ]
  },

  // ─── ANDAR 3 — Câmaras de Magma (lvl alvo 9-12) ───
  imp: {
    id: 'imp', name: 'Imp de Fogo', emoji: '👿',
    hp: 70, atk: 22, def: 10, spd: 11, lck: 4,
    xp: 45, gold: [18, 30],
    skills: [
      { name: 'Bola de Fogo', type: 'attack_fire', power: 1.5, mpCost: 0 },
      { name: 'Ataque Básico', type: 'attack', power: 1.0, mpCost: 0 }
    ],
    aiWeights: { fire: 0.4, attack: 0.6 },
    resistances: { fire: -0.5 },
    drops: [
      { itemId: 'potion_hp', chance: 0.2 },
      { itemId: 'potion_mp', chance: 0.15 },
      { itemId: 'imp_whip', chance: 0.05 }
    ]
  },
  fire_elemental: {
    id: 'fire_elemental', name: 'Elemental de Lava', emoji: '🔥',
    hp: 110, atk: 18, def: 20, spd: 5, lck: 3,
    xp: 45, gold: [22, 36],
    skills: [
      { name: 'Erupção', type: 'eruption', power: 0, mpCost: 0, reflectDmg: 4, reflectTurns: 2, interval: 3 },
      { name: 'Ataque Básico', type: 'attack', power: 1.0, mpCost: 0 }
    ],
    resistances: { fire: -0.75 },
    immuneTo: ['poison'],
    drops: [
      { itemId: 'potion_hp', chance: 0.15 },
      { itemId: 'potion_mp', chance: 0.15 },
      { itemId: 'fire_core', chance: 0.08 },
      { itemId: 'safe_retreat', chance: 0.02 }
    ]
  },
  salamander: {
    id: 'salamander', name: 'Salamandra Ígnea', emoji: '🦎',
    hp: 85, atk: 19, def: 13, spd: 9, lck: 5,
    xp: 45, gold: [16, 28],
    skills: [
      { name: 'Sopro Flamejante', type: 'attack_fire', power: 1.2, mpCost: 0, burnDmg: 6, burnTurns: 4, maxBurnStacks: 2 },
      { name: 'Ataque Básico', type: 'attack', power: 1.0, mpCost: 0 }
    ],
    aiWeights: { fire: 0.3, attack: 0.7 },
    resistances: { fire: -0.5 },
    drops: [
      { itemId: 'potion_hp', chance: 0.2 },
      { itemId: 'potion_mp', chance: 0.1 },
      { itemId: 'salamander_skin', chance: 0.05 }
    ]
  },

  // ─── ANDAR 4 — Santuário do Selador (lvl alvo 13-17) ───
  cultist: {
    id: 'cultist', name: 'Cultista do Selo', emoji: '🧙‍♂️',
    hp: 130, atk: 30, def: 20, spd: 12, lck: 5,
    xp: 60, gold: [35, 55],
    skills: [
      { name: 'Selar Habilidade', type: 'seal', power: 0, mpCost: 0, sealDuration: 3 },
      { name: 'Ataque Básico', type: 'attack', power: 1.0, mpCost: 0 }
    ],
    aiWeights: { seal: 0.3, attack: 0.7 },
    drops: [
      { itemId: 'potion_hp', chance: 0.2 },
      { itemId: 'potion_mp', chance: 0.2 },
      { itemId: 'cultist_robe', chance: 0.1 }
    ]
  },
  golem: {
    id: 'golem', name: 'Golem do Templo', emoji: '🗿',
    hp: 220, atk: 35, def: 28, spd: 4, lck: 2,
    xp: 60, gold: [45, 70],
    skills: [
      { name: 'Pisão', type: 'stomp', power: 2.0, mpCost: 0, stunChance: 0.3, cycleLength: 4 },
      { name: 'Ataque Básico', type: 'attack', power: 1.0, mpCost: 0 }
    ],
    resistances: { physical: -0.3, fire: 0.25 },
    drops: [
      { itemId: 'potion_hp', chance: 0.15 },
      { itemId: 'potion_mp', chance: 0.15 },
      { itemId: 'golem_plate', chance: 0.05 },
      { itemId: 'safe_retreat', chance: 0.05 }
    ]
  },
  wraith: {
    id: 'wraith', name: 'Wraith do Vazio', emoji: '👤',
    hp: 145, atk: 26, def: 18, spd: 13, lck: 6,
    xp: 60, gold: [30, 50],
    // "Drenagem Espectral": 40% ATK×1.3 + rouba 8 MP (Wraith NÃO se cura)
    skills: [
      { name: 'Drenagem Espectral', type: 'drain', power: 1.3, mpCost: 0, mpDrain: 8 },
      { name: 'Ataque Básico', type: 'attack', power: 1.0, mpCost: 0 }
    ],
    aiWeights: { drain: 0.4, attack: 0.6 },
    drops: [
      { itemId: 'potion_mp', chance: 0.2 },
      { itemId: 'potion_hp', chance: 0.15 },
      { itemId: 'wraith_shroud', chance: 0.05 }
    ]
  }
};

// Mapa de inimigos por andar
var FLOOR_ENEMIES = {
  1: ['rat', 'slime', 'bat'],
  2: ['skeleton', 'zombie', 'ghost'],
  3: ['imp', 'fire_elemental', 'salamander'],
  4: ['cultist', 'golem', 'wraith']
};

// ============================================
// Inimigos Elite (Guardiões das Salas de Elite)
// 3 variantes por andar, stats = média dos comuns × 1.8
// REGRA: Nenhum elite se cura (sem heal/drain)
// ============================================

var ELITE_ENEMIES = {
  // ANDAR 1 — Elites da Masmorra (V4: XP = 35 × andar)
  elite_rat_alpha: {
    id: 'elite_rat_alpha', name: 'Rato Alfa', emoji: '🐀',
    hp: 38, atk: 9, def: 5, spd: 9, lck: 4,
    xp: 35, gold: [10, 18],
    isElite: true,
    skills: [
      { name: 'Mordida Venenosa', type: 'poison', power: 1.3, mpCost: 0 },
      { name: 'Fúria', type: 'attack', power: 1.8, mpCost: 0 }
    ],
    special: { type: 'berserk', threshold: 0.5, defBonus: 3 }
  },
  elite_crimson_slime: {
    id: 'elite_crimson_slime', name: 'Slime Carmesim', emoji: '🟢',
    hp: 45, atk: 8, def: 6, spd: 5, lck: 6,
    xp: 35, gold: [12, 20],
    isElite: true,
    skills: [
      { name: 'Explosão Ácida', type: 'attack', power: 1.5, mpCost: 0 },
      { name: 'Toque Ácido', type: 'poison', power: 1.0, mpCost: 0 }
    ],
    special: { type: 'counter', chance: 0.25 }
  },
  elite_blood_bat: {
    id: 'elite_blood_bat', name: 'Morcego Sangrento', emoji: '🦇',
    hp: 32, atk: 11, def: 4, spd: 14, lck: 5,
    xp: 35, gold: [10, 16],
    isElite: true,
    skills: [
      { name: 'Mordida Sombria', type: 'attack', power: 1.4, mpCost: 0 },
      { name: 'Ultrassom Mortal', type: 'attack', power: 1.6, mpCost: 0 }
    ],
    special: { type: 'evasive', dodgeChance: 0.2 }
  },

  // ANDAR 2 — Elites das Catacumbas
  elite_bone_knight: {
    id: 'elite_bone_knight', name: 'Cavaleiro Ósseo', emoji: '💀',
    hp: 75, atk: 16, def: 12, spd: 8, lck: 5,
    xp: 70, gold: [22, 42],
    isElite: true,
    skills: [
      { name: 'Cavalaria Óssea', type: 'attack', power: 1.6, mpCost: 0 },
      { name: 'Golpe Ósseo', type: 'attack', power: 1.3, mpCost: 0 }
    ],
    special: { type: 'berserk', threshold: 0.5, defBonus: 5 }
  },
  elite_plague_bearer: {
    id: 'elite_plague_bearer', name: 'Portador da Peste', emoji: '🧟',
    hp: 100, atk: 14, def: 10, spd: 5, lck: 3,
    xp: 70, gold: [25, 45],
    isElite: true,
    skills: [
      { name: 'Peste Negra', type: 'poison', power: 1.4, mpCost: 0 },
      { name: 'Contágio', type: 'poison', power: 1.0, mpCost: 0 }
    ],
    special: { type: 'counter', chance: 0.3 }
  },
  elite_phantom: {
    id: 'elite_phantom', name: 'Fantasma Ancião', emoji: '👻',
    hp: 65, atk: 20, def: 5, spd: 14, lck: 9,
    xp: 70, gold: [20, 38],
    isElite: true,
    skills: [
      { name: 'Toque Necrótico', type: 'attack', power: 1.8, mpCost: 0 },
      { name: 'Uivo Mortal', type: 'attack', power: 1.5, mpCost: 0 }
    ],
    special: { type: 'evasive', dodgeChance: 0.3 }
  },

  // ANDAR 3 — Elites do Magma
  elite_demon_imp: {
    id: 'elite_demon_imp', name: 'Demônio Inferior', emoji: '👿',
    hp: 110, atk: 24, def: 14, spd: 15, lck: 7,
    xp: 105, gold: [42, 70],
    isElite: true,
    skills: [
      { name: 'Chicote Infernal', type: 'attack', power: 1.8, mpCost: 0 },
      { name: 'Provocação Demoniaca', type: 'debuff', power: 0.6, mpCost: 0 }
    ],
    special: { type: 'berserk', threshold: 0.5, defBonus: 6 }
  },
  elite_magma_golem: {
    id: 'elite_magma_golem', name: 'Golem de Magma', emoji: '🔥',
    hp: 140, atk: 28, def: 22, spd: 9, lck: 4,
    xp: 105, gold: [50, 80],
    isElite: true,
    skills: [
      { name: 'Erupção Ígnea', type: 'attack', power: 2.0, mpCost: 0 },
      { name: 'Martelo de Rocha', type: 'attack', power: 1.5, mpCost: 0 }
    ],
    special: { type: 'counter', chance: 0.3 }
  },
  elite_fire_salamander: {
    id: 'elite_fire_salamander', name: 'Salamandra Flamejante', emoji: '🦎',
    hp: 120, atk: 26, def: 16, spd: 13, lck: 9,
    xp: 105, gold: [45, 75],
    isElite: true,
    skills: [
      { name: 'Cauda de Lava', type: 'attack', power: 1.7, mpCost: 0 },
      { name: 'Sopro Ardente', type: 'attack', power: 1.4, mpCost: 0 }
    ],
    special: { type: 'evasive', dodgeChance: 0.25 }
  },

  // ANDAR 4 — Elites do Selador
  elite_dark_cultist: {
    id: 'elite_dark_cultist', name: 'Cultista Sombrio', emoji: '🧙‍♂️',
    hp: 150, atk: 32, def: 20, spd: 17, lck: 11,
    xp: 140, gold: [70, 110],
    isElite: true,
    skills: [
      { name: 'Raio Arcano', type: 'attack', power: 2.0, mpCost: 0 },
      { name: 'Selar', type: 'seal', power: 0, mpCost: 0, sealDuration: 3 }
    ],
    special: { type: 'berserk', threshold: 0.5, defBonus: 8 }
  },
  elite_rune_golem: {
    id: 'elite_rune_golem', name: 'Golem Rúnico', emoji: '🗿',
    hp: 240, atk: 36, def: 36, spd: 6, lck: 2,
    xp: 140, gold: [80, 120],
    isElite: true,
    skills: [
      { name: 'Martelo Rúnico', type: 'attack', power: 2.2, mpCost: 0 },
      { name: 'Endurecer', type: 'defend', power: 1.5, mpCost: 0 }
    ],
    special: { type: 'counter', chance: 0.35 }
  },
  elite_shadow_wraith: {
    id: 'elite_shadow_wraith', name: 'Wraith Sombrio', emoji: '👤',
    hp: 130, atk: 40, def: 16, spd: 24, lck: 13,
    xp: 140, gold: [75, 115],
    isElite: true,
    skills: [
      { name: 'Toque da Morte', type: 'attack', power: 2.5, mpCost: 0 },
      { name: 'Drenar MP', type: 'drain', power: 1.5, mpCost: 0, mpDrain: 5 }
    ],
    special: { type: 'evasive', dodgeChance: 0.35 }
  }
};

// Pool de elites por andar
var FLOOR_ELITE_ENEMIES = {
  1: ['elite_rat_alpha', 'elite_crimson_slime', 'elite_blood_bat'],
  2: ['elite_bone_knight', 'elite_plague_bearer', 'elite_phantom'],
  3: ['elite_demon_imp', 'elite_magma_golem', 'elite_fire_salamander'],
  4: ['elite_dark_cultist', 'elite_rune_golem', 'elite_shadow_wraith']
};

// ============================================
// Catálogo de Itens
// ============================================

// Raridade
var RARITY = {
  common:   { name: 'Comum',    color: '#6A6A80', pulse: false },
  rare:     { name: 'Raro',     color: '#4080F0', pulse: false },
  elite:    { name: 'Elite',    color: '#9B59B6', pulse: false },
  special:  { name: 'Especial', color: '#F2C94C', pulse: true },
  boss:     { name: 'Boss',     color: '#FF6020', pulse: true },
  legendary:{ name: 'Lendário', color: '#FF6020', pulse: true }, // alias para boss
};

// Helper: obter raridade (com fallback para 'common')
function getItemRarity(itemData) {
  if (!itemData) return 'common';
  const r = itemData.rarity;
  return (r && RARITY[r]) ? r : 'common';
}

// Calcular cura de poção: max(baseValue, ceil(statMax × percentOfMax))
// Se percentOfMax não existe, usa fórmula legacy (baseValue + scalePerLevel × level)
function calculatePotionHealing(itemData, hero) {
  if (!itemData || !hero) return 0;
  const effect = itemData.effect;
  if (!effect) return 0;
  
  const statMax = effect.stat === 'hp' ? hero.maxHp : hero.maxMp;
  
  // Nova fórmula: max(baseValue, ceil(statMax × percentOfMax))
  if (effect.percentOfMax !== undefined) {
    const percentHeal = Math.ceil(statMax * effect.percentOfMax);
    return Math.max(effect.baseValue, percentHeal);
  }
  
  // Legacy (backward compat): baseValue + scalePerLevel × level
  if (effect.baseValue !== undefined) {
    return effect.baseValue + (effect.scalePerLevel || 0) * (hero.level - 1);
  }
  
  return effect.value || 0;
}

// Calcular cura com bônus de equipamento (Anel da Recuperação etc.)
function calculatePotionHealingWithBonus(itemData, hero) {
  let heal = calculatePotionHealing(itemData, hero);
  // Verificar bônus de acessórios equipados
  if (hero.equipment) {
    for (const [slot, equipId] of Object.entries(hero.equipment)) {
      if (!equipId) continue;
      const equipData = ITEMS[equipId];
      if (!equipData) continue;
      // Anel da Recuperação: poções HP +25%
      if (equipData.id === 'ring_of_recovery' && itemData.effect?.stat === 'hp') {
        heal = Math.ceil(heal * 1.25);
      }
      // Anel Reforjado: poções HP +40%
      if (equipData.id === 'ring_of_recovery_special' && itemData.effect?.stat === 'hp') {
        heal = Math.ceil(heal * 1.40);
      }
      // Cinto Alquímico: poções MP +25%
      if (equipData.id === 'alchemist_belt' && itemData.effect?.stat === 'mp') {
        heal = Math.ceil(heal * 1.25);
      }
      // Cinto Reforjado: poções MP +40%
      if (equipData.id === 'alchemist_belt_special' && itemData.effect?.stat === 'mp') {
        heal = Math.ceil(heal * 1.40);
      }
    }
  }
  return heal;
}

// Texto dinâmico para tooltip de poção
function getPotionTooltipText(itemData, hero) {
  if (!itemData || !hero) return itemData?.description || '';
  const effect = itemData.effect;
  if (!effect) return itemData.description;
  
  const statMax = effect.stat === 'hp' ? hero.maxHp : hero.maxMp;
  const statLabel = effect.stat === 'hp' ? 'HP' : 'MP';
  const heal = calculatePotionHealingWithBonus(itemData, hero);
  const clampedHeal = Math.min(heal, statMax);
  
  if (effect.percentOfMax !== undefined) {
    const percentPct = Math.round(effect.percentOfMax * 100);
    // Se percentual domina (heal == percentual), mostrar ambos
    const percentHeal = Math.ceil(statMax * effect.percentOfMax);
    if (percentHeal >= effect.baseValue) {
      return `Restaura ${clampedHeal} ${statLabel} (${percentPct}% do máx)`;
    }
    return `Restaura ${clampedHeal} ${statLabel}`;
  }
  
  return `Restaura ${clampedHeal} ${statLabel}`;
}

var ITEMS = {
  // --- Consumíveis ---
  // Fórmula: cura = max(valor_fixo, ceil(stat_máx × percentual))
  potion_hp: {
    id: 'potion_hp', name: 'Poção de Vida', emoji: '🧪',
    type: 'consumable', subtype: 'heal', rarity: 'common',
    description: 'Restaura HP (escala com nível)',
    effect: { stat: 'hp', baseValue: 25, percentOfMax: 0.30 },
    stackable: true, maxStack: 99,
    value: 10
  },
  potion_hp_medium: {
    id: 'potion_hp_medium', name: 'Poção Média de Vida', emoji: '🧪',
    type: 'consumable', subtype: 'heal', rarity: 'common',
    description: 'Restaura HP (escala com nível)',
    effect: { stat: 'hp', baseValue: 60, percentOfMax: 0.50 },
    stackable: true, maxStack: 99,
    value: 20
  },
  potion_hp_large: {
    id: 'potion_hp_large', name: 'Poção Grande de Vida', emoji: '🧪✨',
    type: 'consumable', subtype: 'heal', rarity: 'common',
    description: 'Restaura HP (escala com nível)',
    effect: { stat: 'hp', baseValue: 120, percentOfMax: 0.75 },
    stackable: true, maxStack: 99,
    value: 30
  },
  potion_mp: {
    id: 'potion_mp', name: 'Poção de Mana', emoji: '🧪💙',
    type: 'consumable', subtype: 'mana', rarity: 'common',
    description: 'Restaura MP (escala com nível)',
    effect: { stat: 'mp', baseValue: 15, percentOfMax: 0.35 },
    stackable: true, maxStack: 99,
    value: 15
  },
  potion_mp_medium: {
    id: 'potion_mp_medium', name: 'Poção Média de Mana', emoji: '🧪💙',
    type: 'consumable', subtype: 'mana', rarity: 'common',
    description: 'Restaura MP (escala com nível)',
    effect: { stat: 'mp', baseValue: 35, percentOfMax: 0.55 },
    stackable: true, maxStack: 99,
    value: 25
  },
  potion_mp_large: {
    id: 'potion_mp_large', name: 'Poção Grande de Mana', emoji: '🧪💙✨',
    type: 'consumable', subtype: 'mana', rarity: 'common',
    description: 'Restaura MP (escala com nível)',
    effect: { stat: 'mp', baseValue: 80, percentOfMax: 0.80 },
    stackable: true, maxStack: 99,
    value: 40
  },
  antidote: {
    id: 'antidote', name: 'Antídoto', emoji: '💚',
    type: 'consumable', subtype: 'cure',
    description: 'Cura veneno',
    effect: { stat: 'status', value: 'poison' },
    stackable: true, maxStack: 99,
    value: 8
  },
  safe_retreat: {
    id: 'safe_retreat', name: 'Retirada Segura', emoji: '🔮',
    type: 'consumable', subtype: 'escape',
    description: 'Teleporta para o início do andar ao morrer (uso único)',
    effect: { stat: 'revive', value: 1 },
    stackable: true, maxStack: 1,
    keyItem: true,
    value: 0
  },

  // --- Equipamentos: Armas ---
  wooden_sword: {
    id: 'wooden_sword', name: 'Espada de Madeira', emoji: '🗡️',
    type: 'equipment', subtype: 'weapon', rarity: 'common',
    description: 'ATK +3',
    stats: { atk: 3 }, value: 15
  },
  iron_sword: {
    id: 'iron_sword', name: 'Espada de Ferro', emoji: '⚔️',
    type: 'equipment', subtype: 'weapon', rarity: 'common',
    description: 'ATK +7',
    stats: { atk: 7 }, value: 40
  },
  bone_blade: {
    id: 'bone_blade', name: 'Lâmina Óssea', emoji: '🦴',
    type: 'equipment', subtype: 'weapon', rarity: 'rare',
    description: 'ATK +10, SPD +2',
    stats: { atk: 10, spd: 2 }, value: 60
  },
  knight_sword: {
    id: 'knight_sword', name: 'Espada do Cavaleiro', emoji: '⚔️✨',
    type: 'equipment', subtype: 'weapon', rarity: 'rare',
    description: 'ATK +15, DEF +3',
    stats: { atk: 15, def: 3 }, value: 100
  },
  flame_blade: {
    id: 'flame_blade', name: 'Lâmina Flamejante', emoji: '🔥⚔️',
    type: 'equipment', subtype: 'weapon', rarity: 'rare',
    description: 'ATK +22, LCK +4',
    stats: { atk: 22, lck: 4 }, value: 180
  },
  holy_sword: {
    id: 'holy_sword', name: 'Espada Sagrada', emoji: '⚔️🌟',
    type: 'equipment', subtype: 'weapon', rarity: 'rare',
    description: 'ATK +30, DEF +5, SPD +3',
    stats: { atk: 30, def: 5, spd: 3 }, value: 300
  },

  // --- Equipamentos: Armaduras ---
  leather_armor: {
    id: 'leather_armor', name: 'Armadura de Couro', emoji: '🥋',
    type: 'equipment', subtype: 'armor', rarity: 'common',
    description: 'DEF +3', stats: { def: 3 }, value: 15
  },
  chain_mail: {
    id: 'chain_mail', name: 'Cota de Malha', emoji: '🛡️',
    type: 'equipment', subtype: 'armor', rarity: 'common',
    description: 'DEF +7, SPD -1', stats: { def: 7, spd: -1 }, value: 40
  },
  ghost_cloth: {
    id: 'ghost_cloth', name: 'Pano Espectral', emoji: '👻',
    type: 'equipment', subtype: 'armor', rarity: 'rare',
    description: 'DEF +5, SPD +4', stats: { def: 5, spd: 4 }, value: 55
  },
  salamander_skin: {
    id: 'salamander_skin', name: 'Pele de Salamandra', emoji: '🦎',
    type: 'equipment', subtype: 'armor', rarity: 'rare',
    description: 'DEF +12, ATK +3', stats: { def: 12, atk: 3 }, value: 90
  },
  dragon_scale: {
    id: 'dragon_scale', name: 'Escama de Dragão', emoji: '🐉',
    type: 'equipment', subtype: 'armor', rarity: 'rare',
    description: 'DEF +18, ATK +5, LCK +3', stats: { def: 18, atk: 5, lck: 3 }, value: 160
  },
  golem_plate: {
    id: 'golem_plate', name: 'Placa de Golem', emoji: '🗿',
    type: 'equipment', subtype: 'armor', rarity: 'rare',
    description: 'DEF +25, SPD -3', stats: { def: 25, spd: -3 }, value: 200
  },

  // --- Equipamentos: Acessórios Elite (bônus de poções) ---
  ring_of_recovery: {
    id: 'ring_of_recovery', name: 'Anel da Recuperação', emoji: '💍',
    type: 'equipment', subtype: 'accessory', rarity: 'elite',
    description: 'HP +5, DEF +1, poções HP +25% (Elite)',
    stats: { maxHp: 5, def: 1 },
    value: 100
  },
  alchemist_belt: {
    id: 'alchemist_belt', name: 'Cinto Alquímico', emoji: '⚗️',
    type: 'equipment', subtype: 'accessory', rarity: 'elite',
    description: 'MP +5, SPD +1, poções MP +25% (Elite)',
    stats: { maxMp: 5, spd: 1 },
    value: 100
  },
  
  // --- Equipamentos: Acessórios ---
  rat_tail: {
    id: 'rat_tail', name: 'Cauda de Rato', emoji: '🐀',
    type: 'equipment', subtype: 'accessory', rarity: 'common',
    description: 'LCK +2', stats: { lck: 2 }, value: 10
  },
  slime_jelly: {
    id: 'slime_jelly', name: 'Gelatina de Slime', emoji: '🟢',
    type: 'equipment', subtype: 'accessory', rarity: 'common',
    description: 'HP +10', stats: { maxHp: 10 }, value: 12
  },
  bat_wing: {
    id: 'bat_wing', name: 'Asa de Morcego', emoji: '🦇',
    type: 'equipment', subtype: 'accessory', rarity: 'common',
    description: 'SPD +3', stats: { spd: 3 }, value: 15
  },
  fire_core: {
    id: 'fire_core', name: 'Núcleo de Fogo', emoji: '💎🔥',
    type: 'equipment', subtype: 'accessory', rarity: 'rare',
    description: 'ATK +8, MP +10', stats: { atk: 8, maxMp: 10 }, value: 70
  },
  imp_whip: {
    id: 'imp_whip', name: 'Chicote do Imp', emoji: '👿',
    type: 'equipment', subtype: 'accessory', rarity: 'rare',
    description: 'ATK +5, SPD +4', stats: { atk: 5, spd: 4 }, value: 50
  },
  cultist_robe: {
    id: 'cultist_robe', name: 'Túnica do Cultista', emoji: '🧙‍♂️',
    type: 'equipment', subtype: 'accessory', rarity: 'rare',
    description: 'MP +20, ATK +5', stats: { maxMp: 20, atk: 5 }, value: 120
  },
  wraith_shroud: {
    id: 'wraith_shroud', name: 'Manto do Wraith', emoji: '👤',
    type: 'equipment', subtype: 'accessory', rarity: 'rare',
    description: 'SPD +6, LCK +5', stats: { spd: 6, lck: 5 }, value: 130
  },

  // --- Equipamentos Lendários (drops de boss) ---
  crown_of_slimes: {
    id: 'crown_of_slimes', name: 'Coroa dos Slimes', emoji: '👑🟢',
    type: 'equipment', subtype: 'accessory',
    rarity: 'legendary',
    description: 'ATK +8, DEF +8, HP +30 (Lendário)',
    stats: { atk: 8, def: 8, maxHp: 30 },
    value: 500
  },
  fallen_shield: {
    id: 'fallen_shield', name: 'Escudo do Cavaleiro', emoji: '🛡️⚔️',
    type: 'equipment', subtype: 'armor',
    rarity: 'legendary',
    description: 'DEF +15, ATK +5, SPD +2 (Lendário)',
    stats: { def: 15, atk: 5, spd: 2 },
    value: 600
  },
  dragon_fang: {
    id: 'dragon_fang', name: 'Presaga do Dragão', emoji: '🐉⚔️',
    type: 'equipment', subtype: 'weapon',
    rarity: 'legendary',
    description: 'ATK +25, LCK +8, HP +20 (Lendário)',
    stats: { atk: 25, lck: 8, maxHp: 20 },
    value: 800
  },
  sealer_cloak: {
    id: 'sealer_cloak', name: 'Capa do Selador', emoji: '🔮🧥',
    type: 'equipment', subtype: 'armor',
    rarity: 'legendary',
    description: 'DEF +20, ATK +10, MP +30, LCK +5 (Lendário)',
    stats: { def: 20, atk: 10, maxMp: 30, lck: 5 },
    value: 1000
  },

  // ============================================
  // Equipamentos Elite (Baús Especiais das Salas de Elite)
  // Tier: comum < raro < ELITE < boss
  // ============================================

  // --- ANDAR 1 — Aço Polido ---
  elite_steel_sword: {
    id: 'elite_steel_sword', name: 'Espada de Aço', emoji: '⚔️',
    type: 'equipment', subtype: 'weapon', rarity: 'elite',
    description: 'ATK +10, SPD +2 (Elite)',
    stats: { atk: 10, spd: 2 },
    value: 80
  },
  elite_scale_mail: {
    id: 'elite_scale_mail', name: 'Cota de Malha', emoji: '🛡️',
    type: 'equipment', subtype: 'armor', rarity: 'elite',
    description: 'DEF +9, HP +15 (Elite)',
    stats: { def: 9, maxHp: 15 },
    value: 80
  },
  elite_vigor_ring: {
    id: 'elite_vigor_ring', name: 'Anel de Vigor', emoji: '💍',
    type: 'equipment', subtype: 'accessory', rarity: 'elite',
    description: 'HP +20, ATK +4 (Elite)',
    stats: { maxHp: 20, atk: 4 },
    value: 75
  },

  // --- ANDAR 2 — Ossos Encantados ---
  elite_graveyard_scythe: {
    id: 'elite_graveyard_scythe', name: 'Foice Sepulcral', emoji: '🦴⚔️',
    type: 'equipment', subtype: 'weapon', rarity: 'elite',
    description: 'ATK +18, LCK +5 (Elite)',
    stats: { atk: 18, lck: 5 },
    value: 150
  },
  elite_bone_cloak: {
    id: 'elite_bone_cloak', name: 'Manto de Ossos', emoji: '💀🧥',
    type: 'equipment', subtype: 'armor', rarity: 'elite',
    description: 'DEF +14, SPD +3 (Elite)',
    stats: { def: 14, spd: 3 },
    value: 150
  },
  elite_spectral_amulet: {
    id: 'elite_spectral_amulet', name: 'Amuleto Espectral', emoji: '👻💎',
    type: 'equipment', subtype: 'accessory', rarity: 'elite',
    description: 'MP +25, DEF +5 (Elite)',
    stats: { maxMp: 25, def: 5 },
    value: 140
  },

  // --- ANDAR 3 — Forja de Magma ---
  elite_igneous_blade: {
    id: 'elite_igneous_blade', name: 'Lâmina Ígnea', emoji: '🔥⚔️',
    type: 'equipment', subtype: 'weapon', rarity: 'elite',
    description: 'ATK +28, HP +10 (Elite)',
    stats: { atk: 28, maxHp: 10 },
    value: 250
  },
  elite_obsidian_armor: {
    id: 'elite_obsidian_armor', name: 'Couraça de Obsidiana', emoji: '🖤🛡️',
    type: 'equipment', subtype: 'armor', rarity: 'elite',
    description: 'DEF +22, ATK +5 (Elite)',
    stats: { def: 22, atk: 5 },
    value: 250
  },
  elite_ash_earring: {
    id: 'elite_ash_earring', name: 'Brinco de Cinzas', emoji: '💎',
    type: 'equipment', subtype: 'accessory', rarity: 'elite',
    description: 'ATK +10, SPD +6, LCK +5 (Elite)',
    stats: { atk: 10, spd: 6, lck: 5 },
    value: 230
  },

  // --- ANDAR 4 — Selo Estelar ---
  elite_apprentice_sealer: {
    id: 'elite_apprentice_sealer', name: 'Espada do Selador Aprendiz', emoji: '🔮⚔️',
    type: 'equipment', subtype: 'weapon', rarity: 'elite',
    description: 'ATK +35, DEF +8 (Elite)',
    stats: { atk: 35, def: 8 },
    value: 400
  },
  elite_seal_robes: {
    id: 'elite_seal_robes', name: 'Vestes do Selo', emoji: '🔮🧥',
    type: 'equipment', subtype: 'armor', rarity: 'elite',
    description: 'DEF +28, MP +20 (Elite)',
    stats: { def: 28, maxMp: 20 },
    value: 400
  },
  elite_silver_seal: {
    id: 'elite_silver_seal', name: 'Selo de Prata', emoji: '💠',
    type: 'equipment', subtype: 'accessory', rarity: 'elite',
    description: 'HP +30, MP +20, LCK +8 (Elite)',
    stats: { maxHp: 30, maxMp: 20, lck: 8 },
    value: 380
  },

  // --- Itens-chave ---
  slime_crown: {
    id: 'slime_crown', name: 'Coroa do Slime', emoji: '👑',
    type: 'key',
    description: 'Artefato do Andar 1. Desbloqueia a escada.',
    keyItem: true,
    value: 0
  },
  knight_sword_key: {
    id: 'knight_sword_key', name: 'Espada do Cavaleiro', emoji: '⚔️✨',
    type: 'key',
    description: 'Artefato do Andar 2. Desbloqueia a escada.',
    keyItem: true,
    value: 0
  },
  dragon_scale_key: {
    id: 'dragon_scale_key', name: 'Escama de Dragão', emoji: '🐉',
    type: 'key',
    description: 'Artefato do Andar 3. Desbloqueia a escada.',
    keyItem: true,
    value: 0
  },
  sealer_artifact: {
    id: 'sealer_artifact', name: 'Artefato do Selador', emoji: '🔮',
    type: 'key',
    description: 'Artefato final. A liberdade está próxima!',
    keyItem: true,
    value: 0
  },
  dungeon_key: {
    id: 'dungeon_key', name: 'Chave de Masmorra', emoji: '🗝️',
    type: 'key',
    description: 'Abre baús trancados.',
    keyItem: true,
    value: 0
  }
};

// Tabelas de loot por andar (para baús)
var CHEST_LOOT_TABLES = {
  1: [
    { itemId: 'potion_hp', chance: 0.4, count: [1, 3] },
    { itemId: 'potion_mp', chance: 0.2, count: [1, 2] },
    { itemId: 'wooden_sword', chance: 0.15 },
    { itemId: 'leather_armor', chance: 0.15 },
    { itemId: 'antidote', chance: 0.1, count: [1, 2] },
    { itemId: 'gold', chance: 1.0, amount: [5, 20] }
  ],
  2: [
    { itemId: 'potion_hp', chance: 0.35, count: [1, 4] },
    { itemId: 'potion_mp', chance: 0.25, count: [1, 3] },
    { itemId: 'iron_sword', chance: 0.12 },
    { itemId: 'chain_mail', chance: 0.12 },
    { itemId: 'antidote', chance: 0.15, count: [1, 3] },
    { itemId: 'safe_retreat', chance: 0.05 },
    { itemId: 'gold', chance: 1.0, amount: [15, 40] }
  ],
  3: [
    { itemId: 'potion_hp_large', chance: 0.3, count: [1, 3] },
    { itemId: 'potion_mp', chance: 0.3, count: [1, 3] },
    { itemId: 'bone_blade', chance: 0.1 },
    { itemId: 'ghost_cloth', chance: 0.1 },
    { itemId: 'antidote', chance: 0.15, count: [1, 3] },
    { itemId: 'safe_retreat', chance: 0.05 },
    { itemId: 'gold', chance: 1.0, amount: [30, 60] }
  ],
  4: [
    { itemId: 'potion_hp_large', chance: 0.3, count: [2, 4] },
    { itemId: 'potion_mp', chance: 0.3, count: [2, 4] },
    { itemId: 'flame_blade', chance: 0.08 },
    { itemId: 'salamander_skin', chance: 0.08 },
    { itemId: 'antidote', chance: 0.2, count: [2, 4] },
    { itemId: 'safe_retreat', chance: 0.08 },
    { itemId: 'gold', chance: 1.0, amount: [50, 100] }
  ]
};

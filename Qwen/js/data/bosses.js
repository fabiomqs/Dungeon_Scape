// ============================================
// Dados dos Chefões (1 por andar = 4 chefões)
// Design Visual V4 — Sem auto-cura em nenhum boss
// ============================================

var BOSSES = {
  // ─── Boss 1: Slime Rei — "O Tirano Viscoso" ───
  // Visual: gota verde-musgo com coroa enferrujada, 4 olhos que seguem o herói
  // Assinatura: gotas verdes caindo, luz interna pulsante, olhos que seguem
  slime_king: {
    id: 'slime_king',
    name: 'Slime Rei',
    subtitle: 'O Tirano Viscoso',
    emoji: '👑🟢',
    floor: 1,
    hp: 180, atk: 16, def: 7, spd: 3, lck: 4,
    xp: 150, gold: [25, 40],
    skills: [
      { name: 'Bote Viscoso', type: 'attack', power: 1.5, mpCost: 0 },
      { name: 'Ataque Básico', type: 'attack', power: 1.0, mpCost: 0 }
    ],
    // Mecânica: abaixo de 50% HP pela 1ª vez → Divisão (3 Mini-Slimes)
    // Enquanto Mini-Slimes vivos: DEF +50%. NÃO regenera.
    specialMechanic: 'split_at_50hp',
    specialInterval: 0,
    drops: [
      { itemId: 'slime_crown', chance: 1.0 },
      { itemId: 'iron_sword', chance: 1.0 },
      { itemId: 'crown_of_slimes', chance: 0.3 },
      { itemId: 'potion_hp', chance: 0.5, count: 3 }
    ],
    dialogue: {
      before: 'O Slime Rei bloqueia sua passagem! "Ssslime guardião... ninguém passa!"',
      defeat: 'O Slime Rei se dissolve... Você encontrou a Coroa do Slime!'
    }
  },

  // ─── Boss 2: Cavaleiro Caído — "O Juramento Partido" ───
  // Visual: armadura enferrujada, capa rasgada, brilho violeta nos olhos vazios, corrente no tornozelo
  // Assinatura: brilho violeta pulsando, corrente chocalhando, capa ondulando
  fallen_knight: {
    id: 'fallen_knight',
    name: 'Cavaleiro Caído',
    subtitle: 'O Juramento Partido',
    emoji: '⚰️🗡️',
    floor: 2,
    hp: 360, atk: 32, def: 15, spd: 6, lck: 3,
    xp: 300, gold: [40, 60],
    skills: [
      { name: 'Corte Sepulcral', type: 'attack', power: 1.8, mpCost: 0 },
      { name: 'Escudo Mortal', type: 'defend', power: 2.0, mpCost: 0 }
    ],
    // Mecânica: abaixo de 30% HP → Enrage Defensivo (-25% dano recebido)
    specialMechanic: 'enrage_below_30hp',
    drops: [
      { itemId: 'knight_sword', chance: 1.0 },
      { itemId: 'bone_blade', chance: 1.0 },
      { itemId: 'chain_mail', chance: 1.0 },
      { itemId: 'fallen_shield', chance: 0.3 },
      { itemId: 'potion_hp', chance: 0.5, count: 3 }
    ],
    dialogue: {
      before: 'O Cavaleiro Caído se levanta! "Minha guarda... é eterna..."',
      defeat: 'O Cavaleiro desaba em pó... A Espada do Cavaleiro é sua!'
    }
  },

  // ─── Boss 3: Dragão Filhote — "A Cria que Ruge" ───
  // Visual: quadrúpede compacto, escamas vermelho-laranja, rachaduras de magma na barriga
  // Assinatura: rachaduras pulsando, fumaça nas narinas, cauda balançando
  // Resistência: -50% fogo; Vulnerabilidade: +25% físico
  baby_dragon: {
    id: 'baby_dragon',
    name: 'Dragão Filhote',
    subtitle: 'A Cria que Ruge',
    emoji: '🐉',
    floor: 3,
    hp: 650, atk: 55, def: 23, spd: 8, lck: 5,
    xp: 450, gold: [60, 90],
    skills: [
      { name: 'Sopro Incandescente', type: 'attack_fire', power: 2.2, mpCost: 0 },
      { name: 'Voo de Intimidação', type: 'debuff', power: 0.8, mpCost: 0 }
    ],
    // Mecânica: resistência a fogo (-50%), vulnerabilidade a físico (+25%)
    specialMechanic: 'fire_resistant_physical_vulnerable',
    resistances: { fire: -0.5, physical: 0.25 },
    drops: [
      { itemId: 'dragon_scale', chance: 1.0 },
      { itemId: 'flame_blade', chance: 1.0 },
      { itemId: 'salamander_skin', chance: 1.0 },
      { itemId: 'dragon_fang', chance: 0.3 },
      { itemId: 'potion_hp', chance: 0.5, count: 4 }
    ],
    dialogue: {
      before: 'Um Dragão Filhote ruge! O calor é insuportável!',
      defeat: 'O filhote se retira... Uma Escama de Dragão brilha!'
    }
  },

  // ─── Boss 4: O Selador — "Carcereiro dos Carcereiros" ───
  // Visual: figura humana flutuante, manto branco-dourado, halo quebrado, 4 artefatos orbitando
  // Assinatura: artefatos orbitando, olhos dourados sem íris, halo em 3 pedaços, manto ondulando
  // SEM cura — substituído por Manto Dourado (redução de dano 40% por 2 turnos)
  the_sealer: {
    id: 'the_sealer',
    name: 'O Selador',
    subtitle: 'Carcereiro dos Carcereiros',
    emoji: '🔮🧙',
    floor: 4,
    hp: 1100, atk: 75, def: 27, spd: 10, lck: 8,
    xp: 600, gold: [100, 150],
    skills: [
      { name: 'Raio do Selamento', type: 'attack', power: 2.5, mpCost: 0 },
      { name: 'Julgamento', type: 'attack', power: 3.0, mpCost: 0 },
      { name: 'Dispersão', type: 'dispel', power: 0, mpCost: 0 }
    ],
    // Mecânica: a cada 4 turnos → Dispersão (remove buffs) + Manto Dourado (-40% dano por 2 turnos)
    // NÃO cura mais
    specialMechanic: 'dispel_golden_mantle_every_4_turns',
    specialInterval: 4,
    drops: [
      { itemId: 'sealer_artifact', chance: 1.0 },
      { itemId: 'holy_sword', chance: 1.0 },
      { itemId: 'golem_plate', chance: 1.0 },
      { itemId: 'sealer_cloak', chance: 0.3 },
      { itemId: 'potion_hp', chance: 1.0, count: 5 }
    ],
    dialogue: {
      before: 'O Selador aparece! "Nenhuma alma escapa deste lugar!"',
      defeat: 'O Selador se desfaz... A luz da liberdade inundou a dungeon!'
    }
  }
};

var FLOOR_BOSS = {
  1: 'slime_king',
  2: 'fallen_knight',
  3: 'baby_dragon',
  4: 'the_sealer'
};

export const ITEMS = {
  hp_potion: {
    id: "hp_potion",
    name: "Pocao de Vida",
    type: "consumable",
    stackable: true,
    description: "Restaura 35 HP.",
    use: { hp: 35 }
  },
  mp_potion: {
    id: "mp_potion",
    name: "Pocao de Mana",
    type: "consumable",
    stackable: true,
    description: "Restaura 18 MP.",
    use: { mp: 18 }
  },
  safe_retreat: {
    id: "safe_retreat",
    name: "Retirada Segura",
    type: "consumable",
    stackable: false,
    description: "Teleporta ao inicio do andar com 1 HP.",
    use: { retreat: true }
  },
  iron_sword: {
    id: "iron_sword",
    name: "Espada de Ferro",
    type: "equipment",
    slot: "weapon",
    stats: { atk: 4 }
  },
  steel_sword: { id: "steel_sword", name: "Lamina de Aco", type: "equipment", slot: "weapon", stats: { atk: 8, spd: 1 } },
  ember_blade: { id: "ember_blade", name: "Lamina de Brasa", type: "equipment", slot: "weapon", stats: { atk: 13, lck: 2 } },
  dawn_edge: { id: "dawn_edge", name: "Gume da Aurora", type: "equipment", slot: "weapon", stats: { atk: 18, spd: 3 } },
  knight_armor: {
    id: "knight_armor",
    name: "Armadura Gasta",
    type: "equipment",
    slot: "armor",
    stats: { def: 4, hpMax: 10 }
  },
  bone_armor: { id: "bone_armor", name: "Cota de Ossos", type: "equipment", slot: "armor", stats: { def: 8, hpMax: 18 } },
  dragon_armor: { id: "dragon_armor", name: "Malha Draconica", type: "equipment", slot: "armor", stats: { def: 13, hpMax: 30, mpMax: 8 } },
  sanctum_plate: { id: "sanctum_plate", name: "Placa do Santuario", type: "equipment", slot: "armor", stats: { def: 17, hpMax: 42, lck: 2 } },
  luck_charm: {
    id: "luck_charm",
    name: "Amuleto de Sorte",
    type: "equipment",
    slot: "accessory",
    stats: { lck: 4, spd: 1 }
  },
  ember_ring: { id: "ember_ring", name: "Anel de Brasa", type: "equipment", slot: "accessory", stats: { atk: 4, mpMax: 10 } },
  frost_relic: { id: "frost_relic", name: "Reliquia Gelida", type: "equipment", slot: "accessory", stats: { def: 4, lck: 8, mpMax: 16 } },
  slime_crown: { id: "slime_crown", name: "Coroa Viva do Slime Rei", type: "equipment", slot: "accessory", rarity: "legendary", stats: { hpMax: 28, lck: 6 } },
  fallen_oath: { id: "fallen_oath", name: "Juramento do Cavaleiro", type: "equipment", slot: "weapon", rarity: "legendary", stats: { atk: 14, def: 4 } },
  dragon_heart: { id: "dragon_heart", name: "Coracao do Dragao", type: "equipment", slot: "armor", rarity: "legendary", stats: { hpMax: 50, def: 15, atk: 5 } },
  sealbreaker: { id: "sealbreaker", name: "Quebra-Selo", type: "equipment", slot: "weapon", rarity: "legendary", stats: { atk: 24, spd: 5, lck: 6 } },
  seal_1: { id: "seal_1", name: "Lodo Real", type: "key" },
  seal_2: { id: "seal_2", name: "Brasao Caido", type: "key" },
  seal_3: { id: "seal_3", name: "Cinza Draconica", type: "key" },
  seal_4: { id: "seal_4", name: "Fragmento do Selador", type: "key" }
};

export const CHEST_TABLES = {
  1: ["hp_potion", "hp_potion", "mp_potion", "iron_sword", "knight_armor"],
  2: ["hp_potion", "mp_potion", "steel_sword", "bone_armor", "luck_charm", "safe_retreat"],
  3: ["hp_potion", "mp_potion", "ember_blade", "dragon_armor", "ember_ring", "safe_retreat"],
  4: ["hp_potion", "mp_potion", "dawn_edge", "sanctum_plate", "frost_relic", "safe_retreat"]
};

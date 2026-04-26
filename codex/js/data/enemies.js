export const ENEMIES_BY_FLOOR = {
  1: [
    { id: "rat", name: "Rato", hp: 18, mp: 0, atk: 7, def: 2, spd: 7, lck: 2, xp: 18, gold: [5, 9], drops: ["hp_potion"] },
    { id: "slime", name: "Slime", hp: 24, mp: 0, atk: 8, def: 3, spd: 4, lck: 1, xp: 22, gold: [6, 11], drops: ["hp_potion"] },
    { id: "bat", name: "Morcego", hp: 20, mp: 4, atk: 9, def: 2, spd: 9, lck: 3, xp: 25, gold: [7, 12], drops: ["mp_potion"] }
  ],
  2: [
    { id: "skeleton", name: "Esqueleto", hp: 42, mp: 0, atk: 14, def: 6, spd: 7, lck: 3, xp: 50, gold: [14, 24], drops: ["hp_potion", "iron_sword"] },
    { id: "zombie", name: "Zumbi", hp: 55, mp: 0, atk: 16, def: 8, spd: 4, lck: 2, xp: 58, gold: [16, 26], drops: ["hp_potion"] },
    { id: "ghost", name: "Fantasma", hp: 38, mp: 12, atk: 17, def: 5, spd: 10, lck: 6, xp: 65, gold: [18, 30], drops: ["mp_potion", "luck_charm"] }
  ],
  3: [
    { id: "imp", name: "Imp", hp: 68, mp: 12, atk: 23, def: 10, spd: 12, lck: 6, xp: 95, gold: [30, 46], drops: ["mp_potion"] },
    { id: "fire_elemental", name: "Elemental de Fogo", hp: 82, mp: 18, atk: 26, def: 12, spd: 8, lck: 5, xp: 110, gold: [34, 52], drops: ["hp_potion"] },
    { id: "salamander", name: "Salamandra", hp: 92, mp: 10, atk: 28, def: 14, spd: 9, lck: 6, xp: 125, gold: [38, 60], drops: ["safe_retreat"] }
  ],
  4: [
    { id: "cultist", name: "Cultista", hp: 100, mp: 28, atk: 34, def: 15, spd: 13, lck: 8, xp: 165, gold: [55, 80], drops: ["mp_potion"] },
    { id: "golem", name: "Golem", hp: 138, mp: 0, atk: 38, def: 22, spd: 5, lck: 3, xp: 185, gold: [60, 88], drops: ["hp_potion"] },
    { id: "wraith", name: "Wraith", hp: 112, mp: 35, atk: 40, def: 16, spd: 16, lck: 9, xp: 205, gold: [70, 100], drops: ["luck_charm"] }
  ]
};

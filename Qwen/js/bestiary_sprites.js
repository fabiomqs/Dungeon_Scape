// bestiary_sprites.js
// Pixel art sprites para todos os inimigos do jogo.
// Cada sprite e um array de strings. Cada caractere e um pixel.
// Paleta de 32 cores + transparente.

var PALETTE = {
  '.': null,        // transparente
  'K': '#0A0A0A',   // preto / contornos
  'k': '#1E1E2A',   // cinza muito escuro
  'J': '#3D3D52',   // cinza escuro
  'j': '#6A6A80',   // cinza medio
  'W': '#B8B8C8',   // cinza claro
  'w': '#F0F0F4',   // branco
  'P': '#C99D7E',   // pele clara
  'p': '#8E6442',   // sombra de pele
  'R': '#6B1515',   // vermelho escuro
  'r': '#A82020',   // vermelho
  'L': '#E05A10',   // laranja
  'l': '#FF6020',   // laranja brilho
  'Y': '#8B7030',   // amarelo escuro
  'y': '#E0A020',   // amarelo medio
  'G': '#F2C94C',   // dourado brilhante
  'M': '#2D5530',   // verde musgo
  'm': '#5FA060',   // verde slime
  'T': '#9FD020',   // verde toxico
  'D': '#1A3050',   // azul escuro
  'd': '#2B5F75',   // azul petroleo
  'B': '#4080F0',   // azul medio - magia
  'b': '#A8D8E8',   // azul gelo
  'C': '#60C0D0',   // ciano espectral
  'X': '#3A1845',   // roxo escuro
  'x': '#5B2A86',   // roxo medio
  'V': '#9B59B6',   // roxo violaceo
  'v': '#8A3FBF',   // violeta espectral
  'N': '#3E2A1C',   // marrom escuro
  'n': '#5C3D26',   // marrom medio
  'E': '#8B5A2B',   // marrom claro
  'F': '#6B3518'    // ferrugem
};

var SPRITES = {
// ============================================================
// ANDAR 1 — COMUNS (16x16)
// ============================================================

  rato_de_esgoto: [
    "................",
    "................",
    "................",
    ".....KK.........",
    "....KnnK........",
    "...KnnnnK.......",
    "..KnnnnnnK......",
    ".KnnnnnnnnK.....",
    ".KnEErEEnK......",
    ".KnnnnnnnnK.....",
    ".KnnnnnnnNK.....",
    "..KnnnnnnK......",
    "...KnnKnnK......",
    "....K.K.K.......",
    "................",
    "................"
  ],

  slime_verde: [
    "................",
    "................",
    "................",
    "....KmmwK.......",
    "...KmmmmmK......",
    "..KmmmmmmmK.....",
    "..KmmmmmmmK.....",
    "..KmKmmKmmK.....",
    "..KmmmmmmmK.....",
    "..KmmmmmmmK.....",
    "..KmmmmmmMK.....",
    "...KmmmmmK......",
    "....KMMMMK......",
    "................",
    "................",
    "................"
  ],

  morcego_de_caverna: [
    "....KK....KK....",
    "....KJ....KJ....",
    ".....KJJKK......",
    "....KJrrrJK.....",
    "...KJrJJJrJK....",
    "..KJrJJJJrJK....",
    ".KjjjjjJJjjjjK..",
    "KjjjjjjJJjjjjjK.",
    ".KjjjjjJJjjjjK..",
    "..KjjjjJJjjjjK..",
    "...KjjjJJjjjK...",
    "....KjjJJjjK....",
    ".....KjjjjK.....",
    "......KKKK......",
    "................",
    "................"
  ],

// ============================================================
// ANDAR 1 — BOSS (32x32)
// Slime Rei: gota verde com coroa dourada e 4 olhos
// ============================================================

  slime_rei: [
    "................................",
    "................................",
    ".....KEEEEEEEEEEEEEEEK..........",
    "....KEEEEEEEEEEEEEEEEEK.........",
    "...KEGEGEGEGEGEGEGEGEGEK........",
    "..KGGGGGGGGGGGGGGGGGGGGGK.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..KmmKwwKmmmKmmmKwwKmmmkmk......",
    "..KmmKwwKmmmKmmmKwwKmmmkmk......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..Kmmmmmmmmmmmmmmmmmmmmmk.......",
    "..KmmmmmmmmmmmmmmmmmmmmK.......",
    "..KmmmmmmmmmmmmmmmmmmmK........",
    "..KmmmmmmmmmmmmmmmmmmK.........",
    "..KmmmmmmmmmmmmmmmmmK..........",
    "..KmmmmmmmmmmmmmmmK............",
    "..KmmmmmmmmmmmmmmK.............",
    "..KmmmmmmmmmmmmmK..............",
    "...KmmmmmmmmmmK...............",
    "....KmmmmmmmmK...............",
    ".....KnnnnnnK...............",
    "................................"
  ],

// ============================================================
// ANDAR 2 — COMUNS (16x16)
// ============================================================

  esqueleto_arqueiro: [
    "....KKKKK.......",
    "...KFFFFFK....",
    "..KWWWWWWWK...",
    "..KWKKWKKWK...",
    "..KWWWWWWWK...",
    "...KWKKKW...",
    "....KKKK....",
    "...KWWWWWK..",
    "..KWWWWWWWK.",
    "..KWWWWWWWK.",
    "...KWWWWWK..",
    "....KWKKW...",
    "...KWKKKW...",
    "..KWKKKKKW..",
    "KWKKKKKKKKW.",
    "KKKKKKKKKKKK"
  ],

  zumbi_putrefato: [
    "................",
    "................",
    "....KKKKKK......",
    "...KyyyyyK......",
    "..KyyyyyyyK.....",
    "..KyyyJyyyK.....",
    "..KyyyyyyyK.....",
    "..KyyyyyyyK.....",
    ".KMMMMMMMMMK....",
    ".KnMnMnMnMnMK...",
    ".KnMnMnMnMnMK...",
    ".KnMnMnMnMnMK...",
    "..KMMTMMTMK.....",
    "..KMMKMMK.......",
    ".KMMKKKKMMK.....",
    "KKKKKKKKKKKKKK.."
  ],

  fantasma_uivante: [
    "................",
    "................",
    ".....KbbK.......",
    "....KbbbbbK.....",
    "...KbbKbbKbbK...",
    "..KbbKbbbbKbbK..",
    "..KbbKbbbbKbbK..",
    "..KbbKbbbbKbbK..",
    "..KbbKbbbbKbbK..",
    "..KbbKbbbbKbbK..",
    "..KbbKbbbbKbbK..",
    "..KbbKbbbbKbbK..",
    "..KbbKbbbbKbbK..",
    "..KbbKbbbbKbbK..",
    "..KbbKbbbbKbbK..",
    "..KbbKbbbbKbbK.."
  ],

// ============================================================
// ANDAR 2 — BOSS (32x32)
// Cavaleiro Caido: armadura enferrujada, olhos violeta, corrente
// ============================================================

  cavaleiro_caido: [
    "................................",
    "................................",
    ".....KFFFFFFFFFFFFFK............",
    "....KFFFFFFFFFFFFFFK............",
    "...KFFFFFFFFFFFFFFFK............",
    "..KFFFFFFFFFFFFFFFFFK...........",
    "..KFVKFFFFFFFFFFFFVK............",
    "..KFVKFFFFFFFFFFFFVK............",
    "..KFFFFFFFFFFFFFFFK...........",
    "..KFFFFFFFFFFFFFFFK...........",
    "...KFFFFFFFFFFFFFFK...........",
    "....KFFKFFFFFFFFFK............",
    ".....KFFFFFFFFFK..............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    "......KFFFFFFFK............",
    ".....KFFKFFKFFKFFK...........",
    ".....KFFKFFKFFKFFK...........",
    ".....KNNKNNKNNKNNK...........",
    ".....KNNKNNKNNKNNK...........",
    "................................"
  ],

// ============================================================
// ANDAR 3 — COMUNS (16x16)
// ============================================================

  imp_de_fogo: [
    "....KKKKK.......",
    "...KrrrrrrK....",
    "..KrrrrrrrrK...",
    "..KrrKrrKrrK...",
    "..KrrrrrrrrK...",
    "..KrrrrrrrrK...",
    "..KrrrrrrrrK...",
    ".KrrrrrrrrrrK.",
    ".KrrrrrrrrrrK.",
    ".KrrrrrrrrrrK.",
    "..KrrrrrrrrK...",
    "..KrrrrrrrrK...",
    "..KrrKKKKrrK...",
    "..KrrKrrKrrK...",
    ".KrrKKKKKKrrK.",
    "KKKKKKKKKKKKKK"
  ],

  elemental_de_lava: [
    "................",
    "................",
    "....KKKKKK......",
    "...KkkkkkkK.....",
    "..KkkklylykkK...",
    "..KkkkkkkkkkK...",
    "..KkkklylykkK...",
    ".KkkkkkkkkkkkK..",
    ".KkkkkkkkkkkkK..",
    ".KkkklylylykkK..",
    ".KkkkkkkkkkkkK..",
    ".KkkkkkkkkkkkK..",
    "..KkkkkkkkkkK...",
    "..KkkkkkkkkkK...",
    "..KKKKKKKKKKK...",
    "KKKKKKKKKKKKKKK"
  ],

  salamandra_ignea: [
    "................",
    "................",
    "....KKKKKK......",
    "...KLLLLLLK.....",
    "..KLLLlyyLLK....",
    ".KLLLLLLLLLLK...",
    ".KLLLLLLLLLLK...",
    ".KLLLLLLLLLLK...",
    ".KLLLLLLLLLLK...",
    ".KLLLLLLLLLLK...",
    ".KLLLLLLLLLLK...",
    ".KLLLLLLLLLLK...",
    "..KLLLLLLLLK....",
    "..KLLKKKKLLK....",
    "..KLLKLLKLLK....",
    "KKKKKKKKKKKKKKK"
  ],

// ============================================================
// ANDAR 3 — BOSS (32x32)
// Dragao Filhote: escamas vermelhas, asas, rabo, rachaduras de magma
// ============================================================

  dragao_filhote: [
    "................................",
    "....KKKKKKKKKKKKKKKKKKK.........",
    "...KrrrrrrrrrrrrrrrrrrrrK.......",
    "..KrrrrrrrrrrrrrrrrrrrrrrK......",
    "..KrrrrrrrrrrrrrrrrrrrrrrrK.....",
    "..KrrrrKrrrrrrrrrrrrrrrrrrK.....",
    "..KrrrrKrrrrrrrrrrrrrrrrrrK.....",
    "..KrrrrrKrrrrrrrrrrrrrrrrrK.....",
    "..KrrrrrrrrrrrrrrrrrrrrrrrK.....",
    "..KrrrrrrrrrrrrrrrrrrrrrrrK.....",
    "..KrrrrrrrrKllllllllKrrrrrK.....",
    "..KrrrrrrrrKllllllllKrrrrrK.....",
    "..KrrrrrrrrKllllllllKrrrrrK.....",
    "..KrrrrrrrrKllllllllKrrrrrK.....",
    "..KrrrrrrrrKllllllllKrrrrrK.....",
    "..KrrrrrrrrrrrrrrrrrrrrrrrK.....",
    "..KrrrrrrrrrrrrrrrrrrrrrrrK.....",
    "..KrrrrKrrrrrrrrrrrrrrrrrrK.....",
    "..KrrrrKrrrrrrrrrrrrrrrrrrK.....",
    "..KrrrrrrrrrrrrrrrrrrrrrrrK.....",
    "..KrrrrrrrrrrrrrrrrrrrrrrrK.....",
    "...KrrrrrrrrrrrrrrrrrrrrrK.....",
    "....KrrrrrrrrrrrrrrrrrrrrK.....",
    ".....KrrrrrrrrrrrrrrrrrrK......",
    "......KrrrrrrrrrrrrrrrrK.......",
    ".......KrrrKrrrKrrrKrrrK.......",
    ".......KrrrKrrrKrrrKrrrK.......",
    "........KrrrK.....KrrrK........",
    "........KrrrK.....KrrrK........",
    "................................",
    "................................",
    "................................"
  ],

// ============================================================
// ANDAR 4 — COMUNS (16x16)
// ============================================================

  cultista_do_selo: [
    "................",
    "................",
    "....KKKKKK......",
    "...KwwwwwwK.....",
    "..KwwwwwwwwK....",
    "..KwwKwwKwwK....",
    "..KwwwwwwwwK....",
    "..KwwwwwwwwK....",
    ".KwwwwwwwwwwwK..",
    ".KwwwwwwwwwwwK..",
    ".KwwwwwwwwwwwK..",
    ".KwwwwwwwwwwwK..",
    ".KwwwwwwwwwwwK..",
    ".KwwwwwwwwwwwK..",
    ".KwwwwwwwwwwwK..",
    "KKKKKKKKKKKKKKK"
  ],

  golem_do_templo: [
    "................",
    "................",
    "....KKKKKK......",
    "...KWWWWWWK.....",
    "..KWWWWWBBWKK...",
    "..KWWWWWWWWK....",
    "..KWWWWWWWWK....",
    ".KWWWWWWWWWWWK..",
    ".KWWWWWWWWWWWK..",
    ".KWWWWWWWWWWWK..",
    ".KWWWWWWWWWWWK..",
    ".KWWWWWWWWWWWK..",
    ".KWWWWWWWWWWWK..",
    "..KWWWWWWWWK....",
    "..KKKKKKKKKKK...",
    "KKKKKKKKKKKKKKK"
  ],

  wraith_do_vazio: [
    "................",
    "................",
    "....KKKKKK......",
    "...KvvvvvvK.....",
    "..KvvvvvvvvK....",
    "..KvvKwwKvvK....",
    "..KvvvvvvvvK....",
    "..KvvvvvvvvK....",
    ".KvvvvvvvvvvvK..",
    ".KvvvvvvvvvvvK..",
    ".KvvvvvvvvvvvK..",
    ".KvvvvvvvvvvvK..",
    "..KvvvvvvvvK....",
    "..KvvvvvvvvK....",
    "..KvvvvvvvvK....",
    "KKKKKKKKKKKKKKK"
  ],

// ============================================================
// ANDAR 4 — BOSS (32x32)
// O Selador: manto branco-dourado, halo quebrado, olhos dourados
// ============================================================

  o_selador: [
    "................................",
    ".....KGGGGGGGGGGGGGK............",
    "....KGwwwwwwwwwwwwwwGK........",
    "...KGwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "..KGwwwwwwwwwwwwwwwwwwGK........",
    "................................"
  ]
};

// Mapeamento de IDs de inimigo para nomes de sprite
var ENEMY_SPRITE_MAP = {
  // Andar 1 - comuns
  rat: 'rato_de_esgoto',
  slime: 'slime_verde',
  bat: 'morcego_de_caverna',
  // Andar 1 - boss
  slime_king: 'slime_rei',
  // Andar 2 - comuns
  skeleton: 'esqueleto_arqueiro',
  zombie: 'zumbi_putrefato',
  ghost: 'fantasma_uivante',
  // Andar 2 - boss
  fallen_knight: 'cavaleiro_caido',
  // Andar 3 - comuns
  imp: 'imp_de_fogo',
  fire_elemental: 'elemental_de_lava',
  salamander: 'salamandra_ignea',
  // Andar 3 - boss
  baby_dragon: 'dragao_filhote',
  // Andar 4 - comuns
  cultist: 'cultista_do_selo',
  golem: 'golem_do_templo',
  wraith: 'wraith_do_vazio',
  // Andar 4 - boss
  the_sealer: 'o_selador',
  // Elite enemies - mapear para sprite base
  elite_rat_alpha: 'rato_de_esgoto',
  elite_crimson_slime: 'slime_verde',
  elite_blood_bat: 'morcego_de_caverna',
  elite_bone_knight: 'esqueleto_arqueiro',
  elite_plague_bearer: 'zumbi_putrefato',
  elite_phantom: 'fantasma_uivante',
  elite_demon_imp: 'imp_de_fogo',
  elite_magma_golem: 'elemental_de_lava',
  elite_fire_salamander: 'salamandra_ignea',
  elite_dark_cultist: 'cultista_do_selo',
  elite_rune_golem: 'golem_do_templo',
  elite_shadow_wraith: 'wraith_do_vazio'
};

/**
 * Renderiza um sprite no canvas.
 * @param {CanvasRenderingContext2D} ctx - Contexto do canvas
 * @param {string} spriteName - Nome do sprite no SPRITES
 * @param {number} x - Posicao X
 * @param {number} y - Posicao Y
 * @param {number} scale - Escala (1 = 1 pixel = 1 pixel, 2 = 2x, etc)
 */
function renderSprite(ctx, spriteName, x, y, scale = 1) {
  const sprite = SPRITES[spriteName];
  if (!sprite) {
    console.error('[Bestiary] Sprite nao encontrado:', spriteName);
    return;
  }
  for (let row = 0; row < sprite.length; row++) {
    const line = sprite[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      const color = PALETTE[ch];
      if (color === null || color === undefined) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
    }
  }
}

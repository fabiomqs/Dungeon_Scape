// ============================================
// Renderização no Canvas (com Câmera + Zona Morta)
// Mundo: 60x60 | Viewport: 20x20
// ============================================




var canvas, ctx;

// Estado da câmera
var cameraX = 0;
var cameraY = 0;

function getCamera() {
  return { x: cameraX, y: cameraY };
}

function setCamera(x, y) {
  cameraX = Math.max(0, Math.min(x, CONFIG.WORLD_SIZE - CONFIG.VIEWPORT_SIZE));
  cameraY = Math.max(0, Math.min(y, CONFIG.WORLD_SIZE - CONFIG.VIEWPORT_SIZE));
}

// Inicializar câmera para que o herói fique dentro da zona morta (2-17)
function initCamera(heroX, heroY) {
  // Tentar centralizar na zona morta: screen pos 10 (meio do viewport)
  // cameraX = heroX - 10, mas clamped
  cameraX = Math.max(0, Math.min(heroX - Math.floor(CONFIG.VIEWPORT_SIZE / 2), CONFIG.WORLD_SIZE - CONFIG.VIEWPORT_SIZE));
  cameraY = Math.max(0, Math.min(heroY - Math.floor(CONFIG.VIEWPORT_SIZE / 2), CONFIG.WORLD_SIZE - CONFIG.VIEWPORT_SIZE));
}

function updateCamera(heroX, heroY) {
  const screenX = heroX - cameraX;
  const screenY = heroY - cameraY;
  
  // Zona morta: posições 2 a 17 em cada eixo
  // Bordas de scroll: 0,1 e 18,19 (2 tiles de margem)
  
  if (screenX < 2) {
    cameraX -= (2 - screenX);
  } else if (screenX > 17) {
    cameraX += (screenX - 17);
  }
  
  if (screenY < 2) {
    cameraY -= (2 - screenY);
  } else if (screenY > 17) {
    cameraY += (screenY - 17);
  }
  
  // Clamp câmera
  cameraX = Math.max(0, Math.min(cameraX, CONFIG.WORLD_SIZE - CONFIG.VIEWPORT_SIZE));
  cameraY = Math.max(0, Math.min(cameraY, CONFIG.WORLD_SIZE - CONFIG.VIEWPORT_SIZE));
}

function initCanvas() {
  canvas = document.getElementById('game-canvas');
  ctx = canvas.getContext('2d');
  // Expor ctx para renderAutoWalkSignal
  window.__renderCtx = ctx;
  // Canvas permanece com o tamanho do viewport
  const size = CONFIG.VIEWPORT_SIZE * CONFIG.TILE_SIZE;
  canvas.width = size;
  canvas.height = size;
  ctx.imageSmoothingEnabled = false;
}

function renderDungeon(dungeon, heroX, heroY, floor) {
  if (!ctx) return;
  
  const ts = CONFIG.TILE_SIZE;
  const colors = TILE_COLORS[floor] || TILE_COLORS[1];
  
  // Limpar
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Desenhar apenas tiles dentro do viewport
  for (let vy = 0; vy < CONFIG.VIEWPORT_SIZE; vy++) {
    for (let vx = 0; vx < CONFIG.VIEWPORT_SIZE; vx++) {
      const worldX = cameraX + vx;
      const worldY = cameraY + vy;
      
      if (worldX < 0 || worldX >= dungeon.size || worldY < 0 || worldY >= dungeon.size) continue;
      
      // 0ó desenhar se visível ou revelado
      if (!isVisible(dungeon, worldX, worldY) && !isRevealed(dungeon, worldX, worldY)) {
        // Desenhar preto para áreas não exploradas
        ctx.fillStyle = '#000';
        ctx.fillRect(vx * ts, vy * ts, ts, ts);
        continue;
      }
      
      const tile = dungeon.grid[worldY][worldX];
      const px = vx * ts;
      const py = vy * ts;
      const vis = isVisible(dungeon, worldX, worldY);
      
      // Fundo do tile
      if (tile === Tile.WALL) {
        drawStoneWall(ctx, px, py, ts, colors[Tile.WALL] || '#111');
      } else {
        ctx.fillStyle = colors[tile] || colors[Tile.FLOOR] || '#222';
        ctx.fillRect(px, py, ts, ts);
        // Grid sutil
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.strokeRect(px, py, ts, ts);
      }
      
      // Escurecer tiles não visíveis mas revelados
      if (!vis && isRevealed(dungeon, worldX, worldY)) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(px, py, ts, ts);
      }
      
      // Emoji do tile (apenas se dentro do viewport)
      const emoji = getTileEmoji(dungeon, worldX, worldY, tile);
      if (emoji) {
        ctx.font = `${ts - 8}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emoji, px + ts / 2, py + ts / 2 + 2);
      }
    }
  }
  
  // Desenhar inimigos — sprites de pixel art
  for (const enemy of dungeon.enemies) {
    if (!enemy.alive) continue;
    const esx = (enemy.x - cameraX) * ts;
    const esy = (enemy.y - cameraY) * ts;
    // Verificar se está no viewport
    if (esx < -ts || esx > canvas.width || esy < -ts || esy > canvas.height) continue;
    if (!isVisible(dungeon, enemy.x, enemy.y)) continue;
    drawEnemySprite(ctx, enemy, esx, esy, ts, floor);
  }
  
  // Desenhar herói Theron — sprite de pixel art
  const heroScreenX = (heroX - cameraX) * ts;
  const heroScreenY = (heroY - cameraY) * ts;
  drawTheronSprite(ctx, heroScreenX, heroScreenY, ts);
  
  // Brilho ao redor do herói
  ctx.fillStyle = 'rgba(100, 150, 255, 0.08)';
  ctx.beginPath();
  ctx.arc(heroScreenX + ts / 2, heroScreenY + ts / 2, ts * 1.5, 0, Math.PI * 2);
  ctx.fill();
  
  // Renderizar efeitos Elite nos inimigos visíveis
  renderEliteEffects(dungeon, floor);
  
  // Renderizar sinal visual de auto-walk
  renderAutoWalkSignal(heroScreenX, heroScreenY, ts);
}

// --- Efeitos visuais dos inimigos Elite ---
var eliteAnimFrame = 0;

function renderEliteEffects(dungeon, floor) {
  const ts = CONFIG.TILE_SIZE;
  const time = Date.now();
  const pulse = 0.6 + 0.4 * Math.sin(time / 500); // alpha 60%↔100% em ~1s
  
  for (const enemy of dungeon.enemies) {
    if (!enemy.isElite || !enemy.alive) continue;
    
    // Verificar se está no viewport
    const screenX = (enemy.x - cameraX) * ts;
    const screenY = (enemy.y - cameraY) * ts;
    if (screenX < -ts || screenX > canvas.width || screenY < -ts || screenY > canvas.height) continue;
    
    // Verificar se visível
    if (!isVisible(dungeon, enemy.x, enemy.y)) continue;
    
    const cx = screenX + ts / 2;
    const cy = screenY + ts / 2;
    
    // (a) Aura dourada pulsante
    ctx.save();
    ctx.strokeStyle = `rgba(242, 201, 76, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.shadowColor = '#F2C94C';
    ctx.shadowBlur = 8 * pulse;
    ctx.strokeRect(screenX + 2, screenY + 2, ts - 4, ts - 4);
    ctx.restore();
    
    // (b) Ícone de coroa acima do sprite
    const crownY = screenY - 4;
    ctx.font = '10px serif';
    ctx.textAlign = 'center';
    ctx.fillText('👑', cx, crownY + 6);
    
    // (d) Partículas douradas flutuando (2-3 sparkles)
    for (let i = 0; i < 3; i++) {
      const angle = (time / 800) + (i * Math.PI * 2 / 3);
      const radius = ts * 0.6;
      const px = cx + Math.cos(angle) * radius;
      const py = cy + Math.sin(angle) * radius;
      const sparkleAlpha = 0.4 + 0.6 * Math.sin(time / 300 + i);
      ctx.fillStyle = `rgba(255, 223, 100, ${sparkleAlpha})`;
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }
  }
  
  // Renderizar glow roxo ao redor dos Baús Especiais fechados
  for (const chest of dungeon.chests) {
    if (!chest.isElite || chest.opened) continue;
    
    const screenX = (chest.x - cameraX) * ts;
    const screenY = (chest.y - cameraY) * ts;
    if (screenX < -ts * 2 || screenX > canvas.width + ts || screenY < -ts * 2 || screenY > canvas.height + ts) continue;
    
    if (!isVisible(dungeon, chest.x, chest.y)) continue;
    
    // Glow roxo em raio de 1 tile
    const glowAlpha = 0.15 + 0.1 * Math.sin(time / 600);
    ctx.fillStyle = `rgba(155, 89, 182, ${glowAlpha})`;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const gx = screenX + dx * ts;
        const gy = screenY + dy * ts;
        ctx.fillRect(gx, gy, ts, ts);
      }
    }
  }
}

function getTileEmoji(dungeon, x, y, tile) {
  switch (tile) {
    case Tile.DOOR: return '🚪';
    case Tile.STAIRS: return '🪜';
    case Tile.CHEST: {
      const chest = dungeon.chests.find(c => c.x === x && c.y === y);
      if (!chest) return '';
      if (chest.opened) return '📭';
      // Baú Especial (Elite) — emoji distinto
      if (chest.isElite) return '💜';
      return '📦';
    }
    case Tile.ENEMY: {
      // Inimigos agora são renderizados como pixel art, não emoji
      return '';
    }
    case Tile.BOSS: return '💀';
    case Tile.NPC: return '💬';
    case Tile.SANCTUARY: return '⛲';
    case Tile.FIRE: return '🔥';
    default: return '';
  }
}

// --- Sprite de Pixel Art do Theron ---
// Mago-guerreiro: túnica azul-petróleo, cabelo branco-prateado,
// olhos dourados, espada, calça/botas marrons.
// Grid 12x16 pixels, escalado para caber no tile (ts=32).
// Cores da paleta global de 32 cores.
function drawTheronSprite(ctx, sx, sy, ts) {
  const p = Math.floor(ts / 16); // pixel size (2 para ts=32)
  const ox = Math.floor((ts - 12 * p) / 2); // offset X centralizado
  const oy = Math.floor((ts - 16 * p) / 2); // offset Y centralizado

  // Palette shortcuts
  const OUTLINE  = '#0A0A0A';   // NEUTRO_PRETO
  const SKIN     = '#C99D7E';   // PELE_CLARA
  const SKIN_SHD = '#8E6442';   // PELE_SOMBRA
  const HAIR     = '#D8D8E0';   // cabelo branco-prateado (aprox NEUTRO_QUASE_BRANCO)
  const HAIR_DK  = '#B8B8C8';   // cabelo sombra (NEUTRO_QUASE_BRANCO)
  const TUNIC    = '#4A4A52';   // cinza escuro — túnica sombria
  const TUNIC_DK = '#2E2E36';   // cinza mais escuro (sombra túnica)
  const EYES     = '#F2C94C';   // DOURADO_BRILHO
  const PANTS    = '#3E2A1C';   // MARROM_ESCURO
  const SWORD_B  = '#B8B8C8';   // lâmina (NEUTRO_QUASE_BRANCO)
  const SWORD_G  = '#F2C94C';   // guarda (DOURADO_BRILHO)
  const SWORD_H  = '#5C3D26';   // cabo (MARROM)

  // 12x16 grid: 0=empty, 1=skin, 2=skin_shd, 3=hair, 4=hair_dk,
  // 5=tunic, 6=tunic_dk, 7=eyes, 8=pants, 9=sword_blade, 10=sword_guard, 11=sword_hilt
  const grid = [
    // y0  - hair top
    [0,0,0,3,3,3,3,3,3,0,0,0,0],
    // y1  - hair
    [0,0,3,3,3,3,3,3,3,3,0,0],
    // y2  - hair + forehead
    [0,0,3,3,1,1,1,3,3,3,0,0],
    // y3  - eyes row
    [0,0,3,1,1,7,1,1,1,3,0,0],
    // y4  - eyes row 2
    [0,0,3,1,7,1,7,1,1,3,0,0],
    // y5  - mouth/chin
    [0,0,3,1,1,2,1,1,1,3,0,0],
    // y6  - neck + hair back
    [0,0,3,3,2,2,2,3,3,3,0,0],
    // y7  - shoulders (tunic)
    [0,0,0,5,5,5,5,5,5,0,0,0],
    // y8  - tunic body + sword start
    [0,0,5,5,5,5,5,5,5,5,0,0],
    // y9  - tunic + sword blade
    [0,9,5,5,5,5,5,5,5,5,0,0],
    // y10 - tunic + sword blade
    [0,9,5,5,5,5,5,5,5,5,0,0],
    // y11 - tunic bottom + sword guard
    [0,9,5,5,5,10,5,5,5,0,0,0],
    // y12 - tunic hem + sword hilt
    [0,9,5,5,11,11,5,5,0,0,0],
    // y13 - pants/boots
    [0,0,0,8,8,8,8,8,0,0,0],
    // y14 - boots
    [0,0,0,8,8,0,8,8,0,0,0],
    // y15 - boot bottom
    [0,0,0,8,8,0,8,8,0,0,0],
  ];

  const colorMap = {
    1: SKIN, 2: SKIN_SHD, 3: HAIR, 4: HAIR_DK,
    5: TUNIC, 6: TUNIC_DK, 7: EYES,
    8: PANTS, 9: SWORD_B, 10: SWORD_G, 11: SWORD_H
  };

  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const c = grid[y][x];
      if (c === 0) continue;
      ctx.fillStyle = colorMap[c] || OUTLINE;
      ctx.fillRect(sx + ox + x * p, sy + oy + y * p, p, p);
    }
  }
}

// --- Sprites de Pixel Art dos Inimigos (Bestiario) ---
// Usa o sistema de bestiario de bestiary_sprites.js
function drawEnemySprite(ctx, enemy, sx, sy, ts, floor) {
  // Mapear ID do inimigo para nome do sprite
  const spriteName = ENEMY_SPRITE_MAP[enemy.type || enemy.id];
  if (!spriteName) return;
  
  // Calcular escala: sprite 16x16 ou 32x32 escalado para caber no tile
  const sprite = SPRITES[spriteName];
  if (!sprite) return;
  
  const spriteSize = sprite.length; // 16 ou 32
  const scale = Math.floor(ts / spriteSize); // 2 para 16x16, 1 para 32x32
  const spritePxW = sprite[0].length * scale;
  const spritePxH = sprite.length * scale;
  
  // Centralizar sprite no tile
  const offsetX = Math.floor((ts - spritePxW) / 2);
  const offsetY = Math.floor((ts - spritePxH) / 2);
  
  renderSprite(ctx, spriteName, sx + offsetX, sy + offsetY, scale);
}

// --- Sinal Visual de Auto-Walk ---
// Importar estado do sinal (acessado via main.js)
// autoWalkSignal, SIGNAL_TYPES, SIGNAL_DURATION_MS, SIGNAL_ENTRY_DURATION_MS, SIGNAL_EXIT_DURATION_MS, SIGNAL_PULSE_PERIOD_MS, SIGNAL_HALO_PERIOD_MS

function renderAutoWalkSignal(heroScreenX, heroScreenY, ts) {
  // Acessar estado do sinal via main.js
  const signal = window.__autoWalkSignal;
  if (!signal || !signal.active) return;
  
  const signalType = window.__SIGNAL_TYPES?.[signal.reason];
  if (!signalType) return;
  
  const now = Date.now();
  const elapsed = now - signal.startTime;
  const entryDuration = window.__SIGNAL_ENTRY_DURATION_MS || 200;
  const exitDuration = window.__SIGNAL_EXIT_DURATION_MS || 150;
  const duration = window.__SIGNAL_DURATION_MS || 3000;
  
  // Calcular alpha baseado na fase
  let alpha = 1.0;
  
  if (!signal.exitStarted) {
    // Entrada: fade in
    if (elapsed < entryDuration) {
      alpha = elapsed / entryDuration;
    } else {
      signal.entryDone = true;
      // Pulsação: alpha oscila entre 0.6 e 1.0
      const pulsePeriod = window.__SIGNAL_PULSE_PERIOD_MS || 700;
      const pulsePhase = (elapsed - entryDuration) / pulsePeriod;
      alpha = 0.6 + 0.4 * Math.abs(Math.sin(pulsePhase * Math.PI));
    }
  } else {
    // Saída: fade out
    const exitElapsed = elapsed - duration;
    alpha = Math.max(0, 1.0 - (exitElapsed / exitDuration));
  }
  
  // Posição do sinal: acima do sprite do herói
  const cx = heroScreenX + ts / 2;
  const baseY = heroScreenY - 4; // 4px acima do sprite
  
  // Oscilação vertical (±1 pixel)
  const bouncePeriod = 1000;
  const bounceY = Math.sin((elapsed % bouncePeriod) / bouncePeriod * Math.PI * 2) * 1;
  const signalY = baseY + bounceY;
  
  // Se o herói está no topo do palco, reposicionar para a direita
  const finalY = signalY < -8 ? heroScreenY : signalY;
  const finalX = signalY < -8 ? heroScreenX + ts + 4 : cx;
  
  const ctx = window.__renderCtx;
  if (!ctx) return;
  
  // Halo expansivo (a cada 1.2s)
  const haloPeriod = window.__SIGNAL_HALO_PERIOD_MS || 1200;
  const haloPhase = (elapsed % haloPeriod) / haloPeriod;
  if (haloPhase < 0.4 && signal.entryDone) {
    const haloRadius = 4 + haloPhase * 16;
    const haloAlpha = alpha * (1 - haloPhase / 0.4) * 0.3;
    ctx.save();
    ctx.strokeStyle = signalType.color + Math.floor(haloAlpha * 255).toString(16).padStart(2, '0');
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(finalX, finalY, haloRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  
  // Círculo do sinal (8x8 pixels)
  const radius = 6;
  ctx.save();
  ctx.globalAlpha = alpha;
  
  // Borda preta
  ctx.fillStyle = '#0A0A0A';
  ctx.beginPath();
  ctx.arc(finalX, finalY, radius + 1, 0, Math.PI * 2);
  ctx.fill();
  
  // Círculo colorido
  ctx.fillStyle = signalType.color;
  ctx.beginPath();
  ctx.arc(finalX, finalY, radius, 0, Math.PI * 2);
  ctx.fill();
  
  // Ícone no centro
  ctx.globalAlpha = alpha;
  ctx.font = '10px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F0F0F4';
  ctx.fillText(signalType.icon, finalX, finalY + 1);
  
  ctx.restore();
}

// --- Textura de pedra para paredes ---
function drawStoneWall(ctx, px, py, ts, baseColor) {
  // Fundo base
  ctx.fillStyle = baseColor;
  ctx.fillRect(px, py, ts, ts);
  
  // Padrão de tijolos de pedra
  const brickH = Math.floor(ts / 4);
  const brickW = Math.floor(ts / 2);
  
  for (let row = 0; row < 5; row++) {
    const y = py + row * brickH;
    const offset = (row % 2) * (brickW / 2);
    
    // Cor alternada para efeito de pedra
    const shade = (row + (px % 2)) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.15)';
    ctx.fillStyle = shade;
    
    for (let col = 0; col < 3; col++) {
      const x = px + col * brickW + offset;
      ctx.fillRect(x + 1, y + 1, brickW - 2, brickH - 2);
    }
  }
  
  // Borda superior clara (profundidade)
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(px, py, ts, 2);
  ctx.fillRect(px, py, 2, ts);
  
  // Borda inferior escura (sombra)
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(px, py + ts - 2, ts, 2);
  ctx.fillRect(px + ts - 2, py, 2, ts);
}

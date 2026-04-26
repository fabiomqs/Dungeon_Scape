// ============================================
// Fog of War — Visibilidade de Tiles
// ============================================



function updateVisibility(dungeon, heroX, heroY) {
  const { grid, revealed, visible, size } = dungeon;
  
  // Dev mode: revelar mapa inteiro
  if (getIsDevMode()) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        revealed[y][x] = true;
        visible[y][x] = true;
      }
    }
    return;
  }
  
  const radius = CONFIG.VIEW_RADIUS;
  
  // Reset visibilidade atual
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      visible[y][x] = false;
    }
  }
  
  // Revelar tiles no raio de visão
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const nx = heroX + dx;
      const ny = heroY + dy;
      
      if (nx < 0 || nx >= size || ny < 0 || ny >= size) continue;
      
      // Distância Manhattan (mais rápido que Euclidiana)
      const dist = Math.abs(dx) + Math.abs(dy);
      if (dist <= radius) {
        revealed[ny][nx] = true;
        visible[ny][nx] = true;
      }
    }
  }
}

function isRevealed(dungeon, x, y) {
  return dungeon.revealed[y] && dungeon.revealed[y][x];
}

function isVisible(dungeon, x, y) {
  return dungeon.visible[y] && dungeon.visible[y][x];
}

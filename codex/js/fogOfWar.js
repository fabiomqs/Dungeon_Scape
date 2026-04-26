export function createVisibility(width, height) {
  return {
    revealed: Array.from({ length: height }, () => Array(width).fill(false)),
    visible: Array.from({ length: height }, () => Array(width).fill(false))
  };
}

export function updateVisibility(dungeon, player, radius) {
  const { width, height, visibility } = dungeon;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) visibility.visible[y][x] = false;
  }
  for (let y = player.y - radius; y <= player.y + radius; y += 1) {
    for (let x = player.x - radius; x <= player.x + radius; x += 1) {
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const distance = Math.abs(player.x - x) + Math.abs(player.y - y);
      if (distance <= radius) {
        visibility.visible[y][x] = true;
        visibility.revealed[y][x] = true;
      }
    }
  }
}

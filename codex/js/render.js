const TILE = 32;

const FLOOR_COLORS = {
  1: { floor: "#334750", wall: "#18242b", lava: "#334750", dark: "#334750" },
  2: { floor: "#3c314e", wall: "#181324", lava: "#3c314e", dark: "#3c314e" },
  3: { floor: "#473326", wall: "#1c1110", lava: "#d54b2f", dark: "#473326" },
  4: { floor: "#263b4e", wall: "#0d1622", lava: "#263b4e", dark: "#17202d" }
};

export function renderGame(ctx, app) {
  if (!app.dungeon) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    return;
  }
  drawDungeon(ctx, app);
  if (app.mode === "BATTLE") drawBattleBackdrop(ctx, app);
}

function drawDungeon(ctx, app) {
  const dungeon = app.dungeon;
  const palette = FLOOR_COLORS[dungeon.floor];
  ctx.fillStyle = "#05070a";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let y = 0; y < dungeon.height; y += 1) {
    for (let x = 0; x < dungeon.width; x += 1) {
      const revealed = dungeon.visibility.revealed[y][x];
      const visible = dungeon.visibility.visible[y][x];
      if (!revealed) {
        ctx.fillStyle = "#020306";
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
        continue;
      }
      const tile = dungeon.tiles[y][x];
      if (tile === "wall") {
        drawStoneWall(ctx, x, y, palette.wall);
      } else {
        ctx.fillStyle = palette[tile] || palette.floor;
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.strokeRect(x * TILE, y * TILE, TILE, TILE);
      }
      if (tile === "stairs") drawFloorDoor(ctx, x, y, "advance");
      if (tile === "stairs_up") drawFloorDoor(ctx, x, y, "return");
      if (tile === "lava") drawGlyph(ctx, x, y, "~", "#ffb347");
      if (tile === "dark") drawGlyph(ctx, x, y, ".", "#8fb7d9");
      if (!visible) {
        ctx.fillStyle = "rgba(0,0,0,0.52)";
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      }
    }
  }
  for (const entity of dungeon.entities) {
    if (!dungeon.visibility.revealed[entity.y][entity.x]) continue;
    drawEntity(ctx, entity, dungeon.visibility.visible[entity.y][entity.x]);
  }
  drawHero(ctx, app.player.x, app.player.y);
}

function drawGlyph(ctx, x, y, glyph, color) {
  ctx.fillStyle = color;
  ctx.font = "22px Courier New";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(glyph, x * TILE + TILE / 2, y * TILE + TILE / 2 + 1);
}

function drawFloorDoor(ctx, tx, ty, kind) {
  const x = tx * TILE;
  const y = ty * TILE;
  const isAdvance = kind === "advance";
  const frame = isAdvance ? "#f2c94c" : "#7ec8ff";
  const panel = isAdvance ? "#5c3d26" : "#1a3050";
  const panelDark = isAdvance ? "#3e2a1c" : "#0d1622";
  const glow = isAdvance ? "rgba(242, 201, 76, 0.32)" : "rgba(126, 200, 255, 0.34)";
  const rune = isAdvance ? "#ff6020" : "#a8d8e8";

  ctx.fillStyle = glow;
  ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
  ctx.fillStyle = "rgba(2, 3, 6, 0.5)";
  ctx.fillRect(x + 5, y + 3, TILE - 10, TILE - 5);

  ctx.fillStyle = frame;
  ctx.fillRect(x + 6, y + 4, TILE - 12, 4);
  ctx.fillRect(x + 5, y + 8, 4, TILE - 10);
  ctx.fillRect(x + TILE - 9, y + 8, 4, TILE - 10);
  ctx.fillRect(x + 6, y + TILE - 6, TILE - 12, 3);

  ctx.fillStyle = panel;
  ctx.fillRect(x + 10, y + 8, 12, 20);
  ctx.fillStyle = panelDark;
  ctx.fillRect(x + 12, y + 10, 8, 16);
  ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
  ctx.fillRect(x + 12, y + 10, 3, 15);

  ctx.fillStyle = rune;
  if (isAdvance) {
    ctx.fillRect(x + 14, y + 14, 4, 2);
    ctx.fillRect(x + 16, y + 16, 4, 2);
    ctx.fillRect(x + 14, y + 18, 4, 2);
  } else {
    ctx.fillRect(x + 14, y + 14, 4, 2);
    ctx.fillRect(x + 12, y + 16, 4, 2);
    ctx.fillRect(x + 14, y + 18, 4, 2);
  }
  ctx.fillRect(x + (isAdvance ? 19 : 11), y + 20, 2, 3);
}

function drawStoneWall(ctx, x, y, baseColor) {
  const px = x * TILE;
  const py = y * TILE;
  const shift = (x * 7 + y * 11) % 4;
  ctx.fillStyle = baseColor;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fillRect(px + 2, py + 2, TILE - 4, 3);
  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  ctx.fillRect(px + 2, py + TILE - 5, TILE - 4, 3);
  ctx.strokeStyle = "rgba(8, 10, 14, 0.85)";
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px + 2, py + 10);
  ctx.lineTo(px + TILE - 2, py + 10);
  ctx.moveTo(px + 2, py + 21);
  ctx.lineTo(px + TILE - 2, py + 21);
  ctx.moveTo(px + 10 + shift, py + 2);
  ctx.lineTo(px + 10 + shift, py + 10);
  ctx.moveTo(px + 21 - shift, py + 10);
  ctx.lineTo(px + 21 - shift, py + 21);
  ctx.moveTo(px + 13 + shift, py + 21);
  ctx.lineTo(px + 13 + shift, py + TILE - 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
  ctx.fillRect(px + 5 + shift, py + 5, 4, 3);
  ctx.fillRect(px + 18 - shift, py + 15, 5, 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
  ctx.fillRect(px + 8, py + 24, 9, 2);
}

function drawEntity(ctx, entity, visible) {
  const colors = { enemy: "#d95f5f", boss: "#b56cff", chest: "#d99a3d", shrine: "#7ec8ff" };
  const glyphs = { enemy: "e", boss: "B", chest: "$", shrine: "S" };
  drawGlyph(ctx, entity.x, entity.y, glyphs[entity.kind], colors[entity.kind]);
  if (!visible) {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(entity.x * TILE, entity.y * TILE, TILE, TILE);
  }
}

function drawHero(ctx, x, y) {
  ctx.fillStyle = "#67d78b";
  ctx.fillRect(x * TILE + 8, y * TILE + 6, 16, 22);
  ctx.fillStyle = "#edf4ff";
  ctx.fillRect(x * TILE + 11, y * TILE + 10, 4, 4);
  ctx.fillRect(x * TILE + 18, y * TILE + 10, 4, 4);
}

function drawBattleBackdrop(ctx, app) {
  ctx.fillStyle = "rgba(2,3,6,0.66)";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = "#67d78b";
  ctx.fillRect(130, 330, 60, 88);
  ctx.fillStyle = app.battle.enemy.isBoss ? "#b56cff" : "#d95f5f";
  const size = app.battle.enemy.isBoss ? 118 : 78;
  ctx.fillRect(420, 220, size, size);
  ctx.fillStyle = "#edf4ff";
  ctx.font = "20px Courier New";
  ctx.textAlign = "center";
  ctx.fillText(app.hero.name, 160, 440);
  ctx.fillText(app.battle.enemy.name, 480, 200);
}

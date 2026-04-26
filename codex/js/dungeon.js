import { BOSSES } from "./data/bosses.js";
import { ENEMIES_BY_FLOOR } from "./data/enemies.js";
import { CHEST_TABLES } from "./data/items.js";
import { createVisibility } from "./fogOfWar.js";
import { choice, mulberry32, randInt, uid } from "./utils.js";

const W = 20;
const H = 20;

export function createDungeon(floor, seed) {
  const rng = mulberry32(seed + floor * 1009);
  const tiles = Array.from({ length: H }, () => Array(W).fill("wall"));
  const rooms = [];
  const roomCount = randInt(rng, 6, 8);

  for (let i = 0; i < roomCount; i += 1) {
    const w = randInt(rng, 4, 7);
    const h = randInt(rng, 4, 7);
    const x = randInt(rng, 1, W - w - 2);
    const y = randInt(rng, 1, H - h - 2);
    const room = { x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) };
    rooms.push(room);
    carveRoom(tiles, room);
    if (rooms.length > 1) connectRooms(tiles, rooms[rooms.length - 2], room);
  }

  const startRoom = rooms[0];
  const bossRoom = rooms[rooms.length - 1];
  const start = { x: startRoom.cx, y: startRoom.cy };
  if (floor > 1) tiles[start.y][start.x] = "stairs_up";
  const bossPos = findFreeInRoom(rng, tiles, bossRoom, []);
  const stairs = findFreeNear(tiles, bossPos.x, bossPos.y);
  tiles[stairs.y][stairs.x] = "stairs";

  if (floor === 3) scatterSpecial(rng, tiles, rooms, "lava", 8);
  if (floor === 4) scatterSpecial(rng, tiles, rooms, "dark", 12);

  const occupied = [start, bossPos, stairs];
  const entities = [];
  entities.push({ id: uid("boss"), kind: "boss", x: bossPos.x, y: bossPos.y, floor, template: BOSSES[floor] });

  const enemyCount = randInt(rng, 4 + floor, 7 + floor);
  for (let i = 0; i < enemyCount; i += 1) {
    const room = choice(rng, rooms.slice(1, -1));
    const pos = findFreeInRoom(rng, tiles, room, occupied);
    occupied.push(pos);
    entities.push({ id: uid("enemy"), kind: "enemy", x: pos.x, y: pos.y, floor, template: choice(rng, ENEMIES_BY_FLOOR[floor]) });
  }

  const chestCount = randInt(rng, 2, 5);
  for (let i = 0; i < chestCount; i += 1) {
    const room = choice(rng, rooms);
    const pos = findFreeInRoom(rng, tiles, room, occupied);
    occupied.push(pos);
    entities.push({
      id: uid("chest"),
      kind: "chest",
      x: pos.x,
      y: pos.y,
      floor,
      opened: false,
      trapped: floor >= 2 && rng() < 0.3,
      loot: choice(rng, CHEST_TABLES[floor])
    });
  }

  const shrineRoom = choice(rng, rooms);
  const shrinePos = findFreeInRoom(rng, tiles, shrineRoom, occupied);
  occupied.push(shrinePos);
  entities.push({ id: uid("shrine"), kind: "shrine", x: shrinePos.x, y: shrinePos.y, floor });

  return {
    width: W,
    height: H,
    floor,
    seed,
    tiles,
    rooms,
    start,
    stairs,
    bossUnlocked: false,
    visibility: createVisibility(W, H),
    entities
  };
}

export function isWalkable(dungeon, x, y) {
  if (x < 0 || y < 0 || x >= dungeon.width || y >= dungeon.height) return false;
  return dungeon.tiles[y][x] !== "wall";
}

export function entityAt(dungeon, x, y) {
  return dungeon.entities.find((entity) => entity.x === x && entity.y === y);
}

export function removeEntity(dungeon, id) {
  dungeon.entities = dungeon.entities.filter((entity) => entity.id !== id);
}

function carveRoom(tiles, room) {
  for (let y = room.y; y < room.y + room.h; y += 1) {
    for (let x = room.x; x < room.x + room.w; x += 1) tiles[y][x] = "floor";
  }
}

function connectRooms(tiles, a, b) {
  const firstHorizontal = (a.cx + a.cy + b.cx + b.cy) % 2 === 0;
  if (firstHorizontal) {
    carveH(tiles, a.cx, b.cx, a.cy);
    carveV(tiles, a.cy, b.cy, b.cx);
  } else {
    carveV(tiles, a.cy, b.cy, a.cx);
    carveH(tiles, a.cx, b.cx, b.cy);
  }
}

function carveH(tiles, x1, x2, y) {
  for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x += 1) tiles[y][x] = "floor";
}

function carveV(tiles, y1, y2, x) {
  for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y += 1) tiles[y][x] = "floor";
}

function findFreeInRoom(rng, tiles, room, occupied) {
  for (let tries = 0; tries < 80; tries += 1) {
    const x = randInt(rng, room.x, room.x + room.w - 1);
    const y = randInt(rng, room.y, room.y + room.h - 1);
    if (tiles[y][x] !== "floor") continue;
    if (!occupied.some((pos) => pos.x === x && pos.y === y)) return { x, y };
  }
  return { x: room.cx, y: room.cy };
}

function findFreeNear(tiles, x, y) {
  const candidates = [
    { x: x + 1, y },
    { x: x - 1, y },
    { x, y: y + 1 },
    { x, y: y - 1 }
  ];
  return candidates.find((pos) => tiles[pos.y]?.[pos.x] === "floor") || { x, y };
}

function scatterSpecial(rng, tiles, rooms, kind, count) {
  const occupied = [];
  for (let i = 0; i < count; i += 1) {
    const room = choice(rng, rooms.slice(1));
    const pos = findFreeInRoom(rng, tiles, room, occupied);
    occupied.push(pos);
    tiles[pos.y][pos.x] = kind;
  }
}

// ============================================
// Geração Procedural de Mapa (salas + corredores)
// Mundo: 60x60 tiles | Viewport: 20x20 tiles
// ============================================





// ============================================
// Salas de Elite (3 por andar, bordas do mapa)
// ============================================

// Zonas de borda para posicionar salas de elite
var ELITE_ZONES = [
  { name: 'north', minY: 1, maxY: 14, minX: 5, maxX: 54 },
  { name: 'south', minY: 45, maxY: 58, minX: 5, maxX: 54 },
  { name: 'west', minY: 5, maxY: 54, minX: 1, maxX: 14 },
  { name: 'east', minY: 5, maxY: 54, minX: 45, maxX: 54 }
];

// Equipamentos Elite por andar (arma, armadura, acessório)
var ELITE_EQUIPMENT = {
  1: { weapon: 'elite_steel_sword', armor: 'elite_scale_mail', accessory: 'elite_vigor_ring' },
  2: { weapon: 'elite_graveyard_scythe', armor: 'elite_bone_cloak', accessory: 'elite_spectral_amulet' },
  3: { weapon: 'elite_igneous_blade', armor: 'elite_obsidian_armor', accessory: 'elite_ash_earring' },
  4: { weapon: 'elite_apprentice_sealer', armor: 'elite_seal_robes', accessory: 'elite_silver_seal' }
};

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateEliteRooms(floor, grid, rooms, size, heroStart) {
  const eliteRooms = [];
  const eliteEnemies = [];
  const eliteChests = [];
  
  // Sortear 3 zonas distintas das 4 disponíveis
  const selectedZones = shuffleArray(ELITE_ZONES).slice(0, 3);
  
  // Sortear categorias para cada sala (arma, armadura, acessório)
  const categories = shuffleArray(['weapon', 'armor', 'accessory']);
  
  for (let i = 0; i < 3; i++) {
    const zone = selectedZones[i];
    const category = categories[i];
    
    // Tentar posicionar sala de elite (5x5)
    let placed = false;
    for (let tries = 0; tries < 50; tries++) {
      const roomX = rand(zone.minX, zone.maxX);
      const roomY = rand(zone.minY, zone.maxY);
      
      // Verificar se cabe (5x5)
      if (roomX + 5 > size || roomY + 5 > size) continue;
      if (roomX < 0 || roomY < 0) continue;
      
      // Verificar sobreposição com outras salas/elite rooms
      if (isOverlapping(grid, roomX, roomY, 5, 5, size)) continue;
      
      // Construir sala de elite (paredes em 5x5, chão em 3x3 interno)
      carveEliteRoom(grid, roomX, roomY, size);
      
      // Determinar entrada (lado oposto ao centro do mapa)
      const entrySide = getEntrySide(roomX + 2, roomY + 2, size / 2, size / 2);
      const entryPos = getEntryPosition(roomX, roomY, entrySide);
      
      // Abrir entrada
      grid[entryPos.y][entryPos.x] = Tile.FLOOR;
      
      // Criar corredor curto (1-3 tiles) conectando à dungeon
      const corridorLength = rand(1, 3);
      createCorridorFromEntry(grid, entryPos, entrySide, corridorLength, size);
      
      // Garantir que a sala de elite é acessível do hero start
      // Se não houver caminho, estender corredor até conectar
      ensureEliteRoomConnected(grid, entryPos, heroStart, size);
      
      // Guardião na entrada
      const eliteTypeId = FLOOR_ELITE_ENEMIES[floor][i];
      const eliteTemplate = ELITE_ENEMIES[eliteTypeId];
      const eliteEnemy = {
        x: entryPos.x,
        y: entryPos.y,
        type: eliteTypeId,
        name: eliteTemplate.name,
        emoji: eliteTemplate.emoji,
        hp: eliteTemplate.hp,
        maxHp: eliteTemplate.hp,
        atk: eliteTemplate.atk,
        def: eliteTemplate.def,
        spd: eliteTemplate.spd,
        lck: eliteTemplate.lck,
        xp: eliteTemplate.xp,
        gold: eliteTemplate.gold,
        skills: eliteTemplate.skills,
        special: eliteTemplate.special,
        isElite: true,
        isBoss: false,
        alive: true,
        respawnCount: 0,
      };
      eliteEnemies.push(eliteEnemy);
      grid[entryPos.y][entryPos.x] = Tile.ENEMY;
      
      // Baú especial no centro da sala
      const chestX = roomX + 2;
      const chestY = roomY + 2;
      
      // Determinar se é equipamento especial (20% chance) - fixar seed para persistência
      const isSpecial = Math.random() < 0.2;
      const specialRollSeed = Math.random(); // Persistir para evitar exploit
      
      // Determinar equipamento
      const baseEquipmentId = ELITE_EQUIPMENT[floor][category];
      let equipmentId = baseEquipmentId;
      
      if (isSpecial) {
        // Criar versão especial com stats × 1.25 + passiva
        const baseItem = ITEMS[baseEquipmentId];
        if (baseItem) {
          equipmentId = baseEquipmentId + '_special';
          // Criar item especial dinamicamente
          const specialStats = {};
          for (const [stat, value] of Object.entries(baseItem.stats)) {
            specialStats[stat] = Math.ceil(value * 1.25);
          }
          // Adicionar passiva
          const passives = [
            { name: 'Regeneração', stats: { regenHp: 2 } },
            { name: 'Crítico+', stats: { critChance: 0.1 } },
            { name: 'Velocidade+', stats: { spd: 3 } },
            { name: 'Contra-ataque', stats: { counterChance: 0.15 } },
            { name: 'Resistência', stats: { def: 5 } }
          ];
          const passive = passives[Math.floor(Math.random() * passives.length)];
          Object.assign(specialStats, passive.stats);
          
          // Registrar item especial
          ITEMS[equipmentId] = {
            ...baseItem,
            id: equipmentId,
            name: baseItem.name + ' Reforjada',
            rarity: 'special',
            stats: specialStats,
            description: baseItem.description + ` (+ ${passive.name})`,
            value: Math.floor(baseItem.value * 1.25)
          };
        }
      }
      
      const eliteChest = {
        x: chestX,
        y: chestY,
        opened: false,
        isElite: true,
        category,
        equipmentId,
        isSpecial,
        specialRollSeed,
        guardianIndex: eliteEnemies.length - 1
      };
      eliteChests.push(eliteChest);
      grid[chestY][chestX] = Tile.CHEST;
      
      // Registrar sala de elite
      eliteRooms.push({
        x: roomX,
        y: roomY,
        w: 5,
        h: 5,
        entryPos: { x: entryPos.x, y: entryPos.y },
        chestPos: { x: chestX, y: chestY },
        category,
        zone: zone.name
      });
      
      placed = true;
      break;
    }
    
    if (!placed) {
      console.warn(`Falha ao posicionar sala de elite ${i} no andar ${floor}`);
    }
  }
  
  return { eliteRooms, eliteEnemies, eliteChests };
}

function isOverlapping(grid, x, y, w, h, size) {
  for (let dy = 0; dy < h + 2; dy++) {
    for (let dx = 0; dx < w + 2; dx++) {
      const checkX = x + dx - 1;
      const checkY = y + dy - 1;
      if (checkX < 0 || checkX >= size || checkY < 0 || checkY >= size) continue;
      if (grid[checkY][checkX] !== Tile.WALL) return true;
    }
  }
  return false;
}

function carveEliteRoom(grid, x, y, size) {
  // Paredes em 5x5, chão em 3x3 interno
  for (let dy = 0; dy < 5; dy++) {
    for (let dx = 0; dx < 5; dx++) {
      const worldX = x + dx;
      const worldY = y + dy;
      if (worldX < 0 || worldX >= size || worldY < 0 || worldY >= size) continue;
      
      if (dx === 0 || dx === 4 || dy === 0 || dy === 4) {
        // Parede
        grid[worldY][worldX] = Tile.WALL;
      } else {
        // Chão interno
        grid[worldY][worldX] = Tile.FLOOR;
      }
    }
  }
}

function getEntrySide(roomCX, roomCY, mapCX, mapCY) {
  // Escolher lado oposto ao centro do mapa
  const dx = roomCX - mapCX;
  const dy = roomCY - mapCY;
  
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? 'east' : 'west';
  }
  return dy > 0 ? 'south' : 'north';
}

function getEntryPosition(roomX, roomY, side) {
  switch (side) {
    case 'north': return { x: roomX + 2, y: roomY + 4 };
    case 'south': return { x: roomX + 2, y: roomY };
    case 'west': return { x: roomX + 4, y: roomY + 2 };
    case 'east': return { x: roomX, y: roomY + 2 };
    default: return { x: roomX + 2, y: roomY + 4 };
  }
}

// Garante que a sala de elite é acessível do hero start
// Se não houver caminho, cria um corredor em L conectando ao hero start
function ensureEliteRoomConnected(grid, entryPos, heroStart, size) {
  // Verificar se já existe caminho
  if (hasPath(grid, heroStart.x, heroStart.y, entryPos.x, entryPos.y, size)) {
    return; // Já conectado
  }
  
  // Criar corredor em L: heroStart -> (heroStart.x, entryPos.y) -> entryPos
  let cx = heroStart.x;
  let cy = heroStart.y;
  
  // Primeiro mover no eixo Y até a linha de entryPos
  while (cy !== entryPos.y) {
    if (grid[cy][cx] === Tile.WALL) grid[cy][cx] = Tile.FLOOR;
    cy += (entryPos.y > cy) ? 1 : -1;
  }
  // Depois mover no eixo X até entryPos
  while (cx !== entryPos.x) {
    if (grid[cy][cx] === Tile.WALL) grid[cy][cx] = Tile.FLOOR;
    cx += (entryPos.x > cx) ? 1 : -1;
  }
  if (grid[cy][cx] === Tile.WALL) grid[cy][cx] = Tile.FLOOR;
}

function createCorridorFromEntry(grid, entryPos, side, length, size) {
  let cx = entryPos.x;
  let cy = entryPos.y;
  
  // Direção oposta à sala
  let dirX = 0, dirY = 0;
  switch (side) {
    case 'north': dirY = 1; break;
    case 'south': dirY = -1; break;
    case 'west': dirX = 1; break;
    case 'east': dirX = -1; break;
  }
  
  for (let i = 0; i < length; i++) {
    cx += dirX;
    cy += dirY;
    if (cx < 0 || cx >= size || cy < 0 || cy >= size) break;
    grid[cy][cx] = Tile.FLOOR;
  }
}

// Gera um andar completo (60x60)
function generateFloor(floor) {
  const size = CONFIG.WORLD_SIZE;
  const grid = Array.from({ length: size }, () => Array(size).fill(Tile.WALL));
  const rooms = [];
  
  // 1. Gerar salas (mais salas para cobrir 60x60)
  const minRoomSize = 4;
  const maxRoomSize = 10;
  const numRooms = rand(18, 28);
  
  for (let i = 0; i < numRooms * 8; i++) {
    if (rooms.length >= numRooms) break;
    const w = rand(minRoomSize, maxRoomSize);
    const h = rand(minRoomSize, maxRoomSize);
    const x = rand(1, size - w - 1);
    const y = rand(1, size - h - 1);
    
    // Verificar sobreposição
    let overlap = false;
    for (const room of rooms) {
      if (x < room.x + room.w + 1 && x + w + 1 > room.x &&
          y < room.y + room.h + 1 && y + h + 1 > room.y) {
        overlap = true;
        break;
      }
    }
    
    if (!overlap) {
      rooms.push({ x, y, w, h });
      // Carregar sala
      for (let ry = y; ry < y + h; ry++) {
        for (let rx = x; rx < x + w; rx++) {
          grid[ry][rx] = Tile.FLOOR;
        }
      }
    }
  }
  
  // 2. Conectar salas com corredores (em cadeia)
  for (let i = 1; i < rooms.length; i++) {
    const a = rooms[i - 1];
    const b = rooms[i];
    const ax = Math.floor(a.x + a.w / 2);
    const ay = Math.floor(a.y + a.h / 2);
    const bx = Math.floor(b.x + b.w / 2);
    const by = Math.floor(b.y + b.h / 2);
    
    // Corredor em L
    let cx = ax, cy = ay;
    while (cx !== bx) {
      if (grid[cy][cx] === Tile.WALL) grid[cy][cx] = Tile.FLOOR;
      cx += (bx > cx) ? 1 : -1;
    }
    while (cy !== by) {
      if (grid[cy][cx] === Tile.WALL) grid[cy][cx] = Tile.FLOOR;
      cy += (by > cy) ? 1 : -1;
    }
  }
  
  // 3. Colocar escada na última sala
  const stairRoom = rooms[rooms.length - 1];
  const stairX = Math.floor(stairRoom.x + stairRoom.w / 2);
  const stairY = Math.floor(stairRoom.y + stairRoom.h / 2);
  grid[stairY][stairX] = Tile.STAIRS;
  
  // 4. Colocar santuários (2-3 por andar)
  const sanctuaryCount = rand(2, 3);
  for (let s = 0; s < sanctuaryCount; s++) {
    const sanctuaryRoomIdx = Math.floor((rooms.length / (sanctuaryCount + 1)) * (s + 1));
    const sanctuaryRoom = rooms[Math.min(sanctuaryRoomIdx, rooms.length - 2)];
    const sancX = sanctuaryRoom.x + rand(1, Math.max(2, sanctuaryRoom.w - 2));
    const sancY = sanctuaryRoom.y + rand(1, Math.max(2, sanctuaryRoom.h - 2));
    if (grid[sancY][sancX] === Tile.FLOOR) grid[sancY][sancX] = Tile.SANCTUARY;
  }
  
  // 5. Colocar chefão em uma sala perto da escada (não a mesma)
  const bossRoomIdx = rooms.length - 2;
  const bossRoom = rooms[bossRoomIdx];
  const bossX = Math.floor(bossRoom.x + bossRoom.w / 2);
  const bossY = Math.floor(bossRoom.y + bossRoom.h / 2);
  grid[bossY][bossX] = Tile.BOSS;
  
  // 6. Colocar inimigos (V4: 24/30/36/42 por andar, distribuídos em 9 setores)
  const enemies = [];
  const enemyTypes = FLOOR_ENEMIES[floor] || FLOOR_ENEMIES[1];
  const numEnemies = [0, 24, 30, 36, 42][floor] || 24;
  
  // Dividir mapa em 9 setores (3×3 de 20×20)
  const sectorSize = 20;
  const sectorCounts = Array.from({ length: 9 }, () => 0);
  const sectorMin = 2;  // mínimo por setor
  const sectorMax = 8;  // máximo por setor
  
  // Garantir equilíbrio entre os 3 tipos (~1/3 cada, mínimo 4 de cada)
  const typeCounts = Array.from({ length: enemyTypes.length }, () => 0);
  const minPerType = Math.min(4, Math.floor(numEnemies / enemyTypes.length));
  
  function getSectorIndex(x, y) {
    const sx = Math.floor(x / sectorSize);
    const sy = Math.floor(y / sectorSize);
    return Math.min(sy * 3 + sx, 8);
  }
  
  function isOccupied(x, y) {
    return grid[y][x] !== Tile.FLOOR;
  }
  
  // Tentar colocar inimigos com distribuição balanceada
  let placed = 0;
  let attempts = 0;
  const maxAttempts = numEnemies * 100;
  
  while (placed < numEnemies && attempts < maxAttempts) {
    attempts++;
    const rx = rand(1, size - 2);
    const ry = rand(1, size - 2);
    
    if (isOccupied(rx, ry)) continue;
    
    const sector = getSectorIndex(rx, ry);
    if (sectorCounts[sector] >= sectorMax) continue;
    
    // Escolher tipo: priorizar tipos com menos unidades
    let typeIdx;
    const minCount = Math.min(...typeCounts);
    const underrepresented = typeCounts.map((c, i) => c === minCount ? i : -1).filter(i => i >= 0);
    if (underrepresented.length > 0 && minCount < minPerType) {
      typeIdx = underrepresented[rand(0, underrepresented.length - 1)];
    } else {
      typeIdx = rand(0, enemyTypes.length - 1);
    }
    
    const type = enemyTypes[typeIdx];
    const template = ENEMIES[type];
    // Escala stats com o andar
    const scale = 1 + (floor - 1) * 0.15;
    // V4: XP = 15 × andar para comuns
    const xpValue = 15 * floor;
    
    enemies.push({
      x: rx, y: ry,
      type,
      name: template.name,
      emoji: template.emoji,
      hp: Math.floor(template.hp * scale),
      maxHp: Math.floor(template.hp * scale),
      atk: Math.floor(template.atk * scale),
      def: Math.floor(template.def * scale),
      spd: Math.floor(template.spd * scale),
      lck: template.lck,
      xp: xpValue,
      gold: template.gold,
      skills: template.skills,
      drops: template.drops,
      alive: true,
      respawnCount: 0,
      isBoss: false,
      isElite: false,
    });
    grid[ry][rx] = Tile.ENEMY;
    sectorCounts[sector]++;
    typeCounts[typeIdx]++;
    placed++;
  }
  
  // 7. Colocar baús (6-12 por andar)
  const chests = [];
  const numChests = rand(6, 12);
  
  for (let i = 0; i < numChests; i++) {
    for (let tries = 0; tries < 80; tries++) {
      const rx = rand(1, size - 2);
      const ry = rand(1, size - 2);
      if (grid[ry][rx] === Tile.FLOOR) {
        const isLocked = floor >= 2 && Math.random() < 0.2;
        const isTrapped = floor >= 2 && Math.random() < 0.15;
        chests.push({
          x: rx, y: ry,
          opened: false,
          locked: isLocked,
          trapped: isTrapped
        });
        grid[ry][rx] = Tile.CHEST;
        break;
      }
    }
  }
  
  // 8. Colocar NPCs (1 por andar)
  const npcs = [];
  for (let tries = 0; tries < 80; tries++) {
    const rx = rand(1, size - 2);
    const ry = rand(1, size - 2);
    if (grid[ry][rx] === Tile.FLOOR) {
      npcs.push({ x: rx, y: ry, talked: false });
      grid[ry][rx] = Tile.NPC;
      break;
    }
  }
  
  // 8b. Gerar Salas de Elite (APÓS salas/corredores, ANTES de inimigos comuns)
  // Calcular heroStart antes para garantir conectividade
  const startRoom = rooms[0];
  const heroStartX = Math.floor(startRoom.x + startRoom.w / 2);
  const heroStartY = Math.floor(startRoom.y + startRoom.h / 2);
  const heroStart = { x: heroStartX, y: heroStartY };
  const { eliteRooms, eliteEnemies, eliteChests } = generateEliteRooms(floor, grid, rooms, size, heroStart);
  
  // Adicionar inimigos elite ao array de inimigos
  const baseEnemyCount = enemies.length;
  enemies.push(...eliteEnemies);
  // Corrigir indices dos guardiões: eram relativos a eliteEnemies[], agora precisam apontar para enemies[]
  for (const chest of eliteChests) {
    chest.guardianIndex = baseEnemyCount + chest.guardianIndex;
  }
  // Adicionar baús elite ao array de baús
  chests.push(...eliteChests);
  
  // 9. Colocar armadilhas (andar 2+)
  const traps = [];
  if (floor >= 2) {
    const numTraps = rand(4, 8);
    for (let i = 0; i < numTraps; i++) {
      for (let tries = 0; tries < 80; tries++) {
        const rx = rand(1, size - 2);
        const ry = rand(1, size - 2);
        if (grid[ry][rx] === Tile.FLOOR) {
          traps.push({ x: rx, y: ry, triggered: false });
          break;
        }
      }
    }
  }
  
  // 10. Tiles de fogo (andar 3)
  const fireTiles = [];
  if (floor === 3) {
    const numFire = rand(5, 10);
    for (let i = 0; i < numFire; i++) {
      for (let tries = 0; tries < 80; tries++) {
        const rx = rand(1, size - 2);
        const ry = rand(1, size - 2);
        if (grid[ry][rx] === Tile.FLOOR) {
          fireTiles.push({ x: rx, y: ry });
          grid[ry][rx] = Tile.FIRE;
          break;
        }
      }
    }
  }
  
  // 11. Posição inicial do herói (primeira sala)
  // startRoom já calculado acima em 8b
  const heroX = Math.floor(rooms[0].x + rooms[0].w / 2);
  const heroY = Math.floor(rooms[0].y + rooms[0].h / 2);
  
  // Fog of war arrays (60x60)
  const revealed = Array.from({ length: size }, () => Array(size).fill(false));
  const visible = Array.from({ length: size }, () => Array(size).fill(false));
  
  return {
    grid, rooms,
    revealed, visible,
    size,
    enemies, chests, npcs, traps, fireTiles,
    heroStart: { x: heroX, y: heroY },
    stairPos: { x: stairX, y: stairY },
    bossPos: { x: bossX, y: bossY },
    heroX, heroY,
    bossDefeated: false,
    stairUnlocked: false,
    sanctuaryUsed: false,
    floor
  };
}

// Verifica se há caminho válido entre dois pontos (BFS simples)
function hasPath(grid, fromX, fromY, toX, toY, size) {
  const visited = Array.from({ length: size }, () => Array(size).fill(false));
  const queue = [{ x: fromX, y: fromY }];
  visited[fromY][fromX] = true;
  
  while (queue.length > 0) {
    const { x, y } = queue.shift();
    if (x === toX && y === toY) return true;
    
    const dirs = [{ x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }];
    for (const d of dirs) {
      const nx = x + d.x;
      const ny = y + d.y;
      if (nx >= 0 && nx < size && ny >= 0 && ny < size &&
          !visited[ny][nx] && grid[ny][nx] !== Tile.WALL) {
        visited[ny][nx] = true;
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return false;
}

// Valida o mapa gerado
function validateFloor(floorData) {
  const { grid, heroStart, stairPos, size } = floorData;
  // Garantir que há caminho do início à escada
  if (!hasPath(grid, heroStart.x, heroStart.y, stairPos.x, stairPos.y, size)) {
    console.warn('Mapa inválido: sem caminho à escada! Regenerando...');
    return false;
  }
  return true;
}

// ============================================
// Save/Load via localStorage (Permadeath)
// ============================================




// Determinar chave de save com base no modo
function getSaveKey() {
  return getIsDevMode() ? getDevSaveKey() : CONFIG.SAVE_KEY;
}

function saveGame(hero, dungeon, floor) {
  try {
    const data = {
      hero: {
        ...hero,
        // Não salvar referências cíclicas
        skills: hero.skills,
        equipment: { ...hero.equipment },
        inventory: hero.inventory.map(s => ({ ...s }))
      },
      dungeon: {
        grid: dungeon.grid.map(row => [...row]),
        revealed: dungeon.revealed.map(row => [...row]),
        visible: dungeon.visible.map(row => [...row]),
        enemies: dungeon.enemies.map(e => ({ ...e, special: e.special ? { ...e.special } : undefined })),
        chests: dungeon.chests.map(c => ({ ...c })),
        npcs: dungeon.npcs.map(n => ({ ...n })),
        traps: dungeon.traps.map(t => ({ ...t })),
        fireTiles: dungeon.fireTiles ? dungeon.fireTiles.map(f => ({ ...f })) : [],
        heroX: dungeon.heroX,
        heroY: dungeon.heroY,
        bossDefeated: dungeon.bossDefeated,
        stairUnlocked: dungeon.stairUnlocked,
        sanctuaryUsed: dungeon.sanctuaryUsed
      },
      floor,
      difficulty: getDifficulty(),
      isDevMode: getIsDevMode(),
      timestamp: Date.now()
    };
    localStorage.setItem(getSaveKey(), JSON.stringify(data));
    return true;
  } catch (e) {
    console.error('Erro ao salvar:', e);
    return false;
  }
}

function loadGame() {
  try {
    const key = getSaveKey();
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data;
  } catch (e) {
    console.error('Erro ao carregar:', e);
    return null;
  }
}

function hasSave() {
  return !!localStorage.getItem(CONFIG.SAVE_KEY);
}

function hasDevSave() {
  return !!localStorage.getItem(getDevSaveKey());
}

function deleteSave() {
  localStorage.removeItem(getSaveKey());
}

// Permadeath: deletar save ao morrer (no-op em dev mode)
function permadeath() {
  if (getIsDevMode()) {
    // Dev mode: não apagar save
    return;
  }
  deleteSave();
}

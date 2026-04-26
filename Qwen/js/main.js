// ============================================
// main.js — Bootstrap e Game Loop
// ============================================
















// Estado do jogo (declarado ANTES do bootstrap para evitar TDZ)
var hero = null;
var dungeon = null;
var heroX = 0, heroY = 0;
var currentFloor = 1;
var lastMoveTime = 0;
var animFrameId = null;
var battleUpdateInterval = null;
var minimapCanvas, minimapCtx;

// --- Inicialização ---
var input = new InputHandler();
initCanvas();
initMinimap();
setupInventoryTabsMain();
initInventoryDropHandlers();
setupButtonListeners();

// --- Auto-walk stop conditions callback ---
input.setAutoWalkCheckCallback((direction) => {
  // Só funciona em estado de exploração
  if (getGameState() !== GameState.EXPLORATION) return false;
  
  const nx = heroX + direction.x;
  const ny = heroY + direction.y;
  
  // Fora do mapa
  if (nx < 0 || nx >= CONFIG.WORLD_SIZE || ny < 0 || ny >= CONFIG.WORLD_SIZE) return false;
  
  // Parede ou tile intransponível
  if (dungeon.grid[ny][nx] === Tile.WALL) return false;
  
  // Inimigo adjacente ao destino (verifica 8 tiles ao redor)
  for (const enemy of dungeon.enemies) {
    if (!enemy.alive) continue;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (enemy.x === nx + dx && enemy.y === ny + dy) {
          return { shouldStop: true, reason: 'enemy' };
        }
      }
    }
  }
  
  // Tile de interação no destino
  const nextTile = dungeon.grid[ny][nx];
  if (nextTile === Tile.CHEST) {
    const chest = dungeon.chests.find(c => c.x === nx && c.y === ny);
    if (chest && chest.isElite) return { shouldStop: true, reason: 'chest_elite' };
    if (chest && chest.trapped) return { shouldStop: true, reason: 'chest_trapped' };
    return { shouldStop: true, reason: 'chest' };
  }
  if (nextTile === Tile.STAIRS) return { shouldStop: true, reason: 'stairs' };
  if (nextTile === Tile.NPC) return { shouldStop: true, reason: 'npc' };
  if (nextTile === Tile.SANCTUARY) return { shouldStop: true, reason: 'sanctuary' };
  
  return true;
});

// --- Dev Mode Activation ---
initDevModeActivation(() => {
  setDevMode(true);
  initDebugConsole();
  console.log('[DEV] Dev mode ativado!');
  // Iniciar novo jogo diretamente sem carregar save
  startNewGame();
});

// --- Regen floor listener ---
window.addEventListener('dev-regen-floor', () => {
  if (!dungeon || getIsDevMode() === false) return;
  initFloor();
  showMessage('[DEV] Andar regenerado!', 2000);
});

// --- Sinal visual de auto-walk ---
// Configuração
var SIGNAL_DURATION_MS = 3000;
var SIGNAL_PULSE_PERIOD_MS = 700;
var SIGNAL_HALO_PERIOD_MS = 1200;
var SIGNAL_ENTRY_DURATION_MS = 200;
var SIGNAL_EXIT_DURATION_MS = 150;

// Cores e ícones por tipo de interesse
var SIGNAL_TYPES = {
  enemy:        { color: '#A82020', icon: '⚔', label: 'Inimigo' },
  chest:        { color: '#F2C94C', icon: '🔑', label: 'Baú' },
  chest_trapped:{ color: '#E05A10', icon: '⚠', label: 'Baú armadilhado' },
  chest_elite:  { color: '#9B59B6', icon: '💎', label: 'Baú Elite' },
  stairs:       { color: '#4080F0', icon: '↑', label: 'Escada' },
  npc:          { color: '#5FA060', icon: '💬', label: 'NPC' },
  sanctuary:    { color: '#60C0D0', icon: '⛲', label: 'Santuário' },
};

// Prioridade (menor = mais prioritário)
var SIGNAL_PRIORITY = {
  enemy: 1,
  chest_trapped: 2,
  chest_elite: 3,
  chest: 4,
  stairs: 5,
  npc: 6,
  sanctuary: 7,
};

// Estado do sinal (objeto mutável para que a referência window.__autoWalkSignal funcione)
var autoWalkSignal = {
  active: false,
  reason: null,       // string: 'enemy', 'chest', etc.
  startTime: 0,      // timestamp de ativação
  entryDone: false,  // animação de entrada concluída?
  exitStarted: false,
};

function clearAutoWalkSignal() {
  autoWalkSignal.active = false;
  autoWalkSignal.reason = null;
  autoWalkSignal.startTime = 0;
  autoWalkSignal.entryDone = false;
  autoWalkSignal.exitStarted = false;
}

// Expor estado do sinal para render.js (via window globals)
window.__autoWalkSignal = autoWalkSignal;
window.__SIGNAL_TYPES = SIGNAL_TYPES;
window.__SIGNAL_ENTRY_DURATION_MS = SIGNAL_ENTRY_DURATION_MS;
window.__SIGNAL_EXIT_DURATION_MS = SIGNAL_EXIT_DURATION_MS;
window.__SIGNAL_DURATION_MS = SIGNAL_DURATION_MS;
window.__SIGNAL_PULSE_PERIOD_MS = SIGNAL_PULSE_PERIOD_MS;
window.__SIGNAL_HALO_PERIOD_MS = SIGNAL_HALO_PERIOD_MS;

// Listener para quando auto-walk para por proximidade
input.onAutoWalkStop((reason) => {
  // Só ativa se estamos em exploração
  if (getGameState() !== GameState.EXPLORATION) return;
  // Só ativa se o motivo é um interesse (não parede ou fora do mapa)
  if (!SIGNAL_TYPES[reason]) return;
  
  // Se já tem sinal ativo, manter o de maior prioridade
  if (autoWalkSignal.active && !autoWalkSignal.exitStarted) {
    const currentPriority = SIGNAL_PRIORITY[autoWalkSignal.reason] || 99;
    const newPriority = SIGNAL_PRIORITY[reason] || 99;
    if (newPriority >= currentPriority) return; // mantém o atual
  }
  
  autoWalkSignal.active = true;
  autoWalkSignal.reason = reason;
  autoWalkSignal.startTime = Date.now();
  autoWalkSignal.entryDone = false;
  autoWalkSignal.exitStarted = false;
});

// --- Setup ---
// setupInventoryTabs is defined in ui.js
function setupInventoryTabsMain() {
  setupInventoryTabs();
}

function setupButtonListeners() {
  // Title screen
  document.getElementById('btn-new-game')?.addEventListener('click', () => showScreen('difficulty'));
  document.getElementById('btn-continue')?.addEventListener('click', continueGame);
  document.getElementById('btn-credits')?.addEventListener('click', () => showScreen('credits'));
  document.getElementById('btn-back-from-credits')?.addEventListener('click', () => showScreen('title'));
  
  // Difficulty selection
  document.getElementById('btn-difficulty-back')?.addEventListener('click', () => showScreen('title'));
  document.querySelectorAll('.difficulty-card').forEach(card => {
    card.addEventListener('click', () => {
      const diff = card.dataset.difficulty;
      if (diff) {
        setDifficulty(diff);
        startNewGameWithDifficulty(diff);
      }
    });
  });
  
  // Game Over / Victory
  document.getElementById('btn-restart')?.addEventListener('click', () => showScreen('difficulty'));
  document.getElementById('btn-victory-restart')?.addEventListener('click', startNewGame);
  
  // Level Up
  document.getElementById('btn-levelup-close')?.addEventListener('click', () => {
    showScreen('exploration');
    setCurrentState(GameState.EXPLORATION);
  });
  
  // Pause
  document.getElementById('btn-resume')?.addEventListener('click', () => {
    showScreen('exploration');
    setCurrentState(GameState.EXPLORATION);
  });
  document.getElementById('btn-pause-inventory')?.addEventListener('click', () => {
    showScreen('inventory');
    setCurrentState(GameState.INVENTORY);
    updateInventoryUI(hero);
  });
  
  // Inventory close
  document.getElementById('btn-inv-close')?.addEventListener('click', closeInventory);
  
  // Battle actions
  document.querySelector('[data-action="attack"]')?.addEventListener('click', () => playerAttack());
  document.querySelector('[data-action="skill"]')?.addEventListener('click', openSkillMenu);
  document.querySelector('[data-action="item"]')?.addEventListener('click', openItemMenu);
  document.querySelector('[data-action="flee"]')?.addEventListener('click', () => playerFlee());
  
  // Keyboard shortcuts (globais)
  window.addEventListener('keydown', handleKeyboardShortcuts);
  
  // Check save
  if (hasSave()) {
    const btn = document.getElementById('btn-continue');
    if (btn) btn.style.display = 'block';
  }
}

// --- Novo Jogo com dificuldade ---
function startNewGameWithDifficulty(difficulty) {
  setDifficulty(difficulty);
  // Dev mode sobrescreve para normal
  if (getIsDevMode()) setDifficulty('normal');
  startNewGame();
}

// --- Novo Jogo ---
function startNewGame() {
  deleteSave();
  hero = createHero();
  // Dar 3 poções de cada no início
  topUpPotions(hero, 3);
  
  // Dev mode: desbloquear todas as skills + poções extras
  if (getIsDevMode()) {
    hero.skills.forEach(s => s.unlockLevel = 1);
    // Poções extras
    addItem(hero, 'potion_hp', 10);
    addItem(hero, 'potion_mp', 10);
    addItem(hero, 'potion_hp_medium', 5);
    addItem(hero, 'potion_mp_medium', 5);
  }
  
  currentFloor = 1;
  initFloor();
  showScreen('exploration');
  setCurrentState(GameState.EXPLORATION);
  updateHUD(hero, currentFloor);
  
  // Diálogo de entrada
  showScreen('dialogue');
  setCurrentState(GameState.DIALOGUE);
  showDialogue(DIALOGUES[`floor${currentFloor}_entry`] || [], () => {
    hideFloorHint();
    showScreen('exploration');
    setCurrentState(GameState.EXPLORATION);
  });
  
  startGameLoop();
}

// --- Continuar Jogo ---
function continueGame() {
  const data = loadGame();
  if (!data) return;
  
  // Restaurar dificuldade do save
  if (data.difficulty) setDifficulty(data.difficulty);
  
  hero = data.hero;
  currentFloor = data.floor;
  dungeon = data.dungeon;
  heroX = dungeon.heroX;
  heroY = dungeon.heroY;
  
  updateVisibility(dungeon, heroX, heroY);
  initCamera(heroX, heroY);
  renderMinimap();
  
  showScreen('exploration');
  setCurrentState(GameState.EXPLORATION);
  updateHUD(hero, currentFloor);
  startGameLoop();
}

// --- Inicializar Andar ---
function initFloor() {
  let attempts = 0;
  do {
    const floorData = generateFloor(currentFloor);
    dungeon = floorData;
    attempts++;
  } while (!validateFloor(dungeon) && attempts < 10);
  
  heroX = dungeon.heroStart.x;
  heroY = dungeon.heroStart.y;
  dungeon.heroX = heroX;
  dungeon.heroY = heroY;
  
  updateVisibility(dungeon, heroX, heroY);
  initCamera(heroX, heroY);
  renderMinimap();
  updateHUD(hero, currentFloor);
  
  // Mostrar ícone de dica do andar
  showFloorHint();
}

// --- Ícone de Dica do Andar ---
function showFloorHint() {
  const hint = document.getElementById('floor-hint');
  if (hint) {
    hint.classList.add('visible');
  }
}

function hideFloorHint() {
  const hint = document.getElementById('floor-hint');
  if (hint) {
    hint.classList.remove('visible');
  }
}

// --- Game Loop ---
function startGameLoop() {
  if (animFrameId) cancelAnimationFrame(animFrameId);
  
  function loop(timestamp) {
    const state = getGameState();
    
    if (state === GameState.EXPLORATION) {
      updateExploration(timestamp);
      renderDungeon(dungeon, heroX, heroY, currentFloor);
    } else if (state === GameState.BATTLE) {
      updateBattleFromMain();
    }
    
    input.update();
    animFrameId = requestAnimationFrame(loop);
  }
  
  animFrameId = requestAnimationFrame(loop);
}

function updateExploration(timestamp) {
  // Skip cooldown when auto-walking (auto-walk has its own cadence)
  const isAutoWalking = input.isAutoWalking();
  if (!isAutoWalking && timestamp - lastMoveTime < CONFIG.MOVE_COOLDOWN) return;
  
  // Pause
  if (input.isPause()) {
    showScreen('pause');
    setCurrentState(GameState.PAUSE);
    return;
  }
  
  // Inventory
  if (input.isInventory()) {
    showScreen('inventory');
    setCurrentState(GameState.INVENTORY);
    updateInventoryUI(hero);
    return;
  }
  
  // Interagir (Espaço/Enter) — ativar santuário se estiver em cima
  if (input.isInteract()) {
    const tile = dungeon.grid[heroY][heroX];
    if (tile === Tile.SANCTUARY) {
      activateSanctuary();
      return;
    }
  }
  
  const dir = input.getDirection();
  if (!dir) {
    // Se não há movimento, verificar se o sinal expirou
    if (autoWalkSignal.active && autoWalkSignal.startTime > 0) {
      const elapsed = Date.now() - autoWalkSignal.startTime;
      if (elapsed >= SIGNAL_DURATION_MS && !autoWalkSignal.exitStarted) {
        autoWalkSignal.exitStarted = true;
      } else if (autoWalkSignal.exitStarted && elapsed >= SIGNAL_DURATION_MS + SIGNAL_EXIT_DURATION_MS) {
        clearAutoWalkSignal();
      }
    }
    return;
  }
  
  // Movimento: limpar sinal imediatamente
  if (autoWalkSignal.active) clearAutoWalkSignal();
  
  const nx = heroX + dir.x;
  const ny = heroY + dir.y;
  
  if (!canMove(nx, ny)) return;
  
  heroX = nx;
  heroY = ny;
  dungeon.heroX = heroX;
  dungeon.heroY = heroY;
  hero.stepsTaken++;
  lastMoveTime = timestamp;
  


  
  updateVisibility(dungeon, heroX, heroY);
  updateCamera(heroX, heroY);
  renderMinimap();
  updateHUD(hero, currentFloor);
  
  // Processar tile
  processTile(nx, ny);
  
  // Auto-save periódico (a cada 10 passos)
  if (hero.stepsTaken % 10 === 0) {
    saveGame(hero, dungeon, currentFloor);
  }
}

function canMove(x, y) {
  if (x < 0 || x >= CONFIG.WORLD_SIZE || y < 0 || y >= CONFIG.WORLD_SIZE) return false;
  const tile = dungeon.grid[y][x];
  return tile !== Tile.WALL;
}

function processTile(x, y) {
  const tile = dungeon.grid[y][x];
  
  switch (tile) {
    case Tile.ENEMY: {
      const enemy = dungeon.enemies.find(e => e.x === x && e.y === y && e.alive);
      if (enemy) startCombat(enemy, false);
      break;
    }
    case Tile.BOSS: {
      if (dungeon.bossDefeated) {
        // Boss já derrotado, tile vira chão
        dungeon.grid[y][x] = Tile.FLOOR;
      } else {
        const bossId = FLOOR_BOSS[currentFloor];
        const bossData = BOSSES[bossId];
        if (bossData) {
          // Diálogo antes do boss
          showScreen('dialogue');
          setCurrentState(GameState.DIALOGUE);
          showDialogue([
            { speaker: bossData.name, portrait: bossData.emoji, text: bossData.dialogue.before }
          ], () => {
            const bossEnemy = {
              id: bossData.id,
              name: bossData.name,
              emoji: bossData.emoji,
              hp: bossData.hp,
              maxHp: bossData.hp,
              atk: bossData.atk,
              def: bossData.def,
              spd: bossData.spd,
              lck: bossData.lck,
              xp: bossData.xp,
              gold: bossData.gold,
              skills: bossData.skills,
              drops: bossData.drops,
              x, y
            };
            startCombat(bossEnemy, true);
          });
        }
      }
      break;
    }
    case Tile.CHEST: {
      const chest = dungeon.chests.find(c => c.x === x && c.y === y);
      if (chest && !chest.opened) {
        openChest(chest);
      }
      break;
    }
    case Tile.NPC: {
      const npc = dungeon.npcs.find(n => n.x === x && n.y === y);
      if (npc && !npc.talked) {
        npc.talked = true;
        showScreen('dialogue');
        setCurrentState(GameState.DIALOGUE);
        showDialogue(DIALOGUES[`floor${currentFloor}_npc`] || [], () => {
          showScreen('exploration');
          setCurrentState(GameState.EXPLORATION);
        });
      }
      break;
    }
    case Tile.SANCTUARY: {
      showMessage('⛲ Santuário — Pressione Espaço para ativar', 3000);
      break;
    }
    case Tile.STAIRS: {
      // Dev mode: permitir subir sem derrotar boss
      if (dungeon.bossDefeated || getIsDevMode()) {
        nextFloor();
      } else {
        showMessage(EVENT_MESSAGES.stair_locked);
      }
      break;
    }
    case Tile.FIRE: {
      // Dano por fogo (andar 3)
      const dmg = rand(3, 6);
      hero.hp = Math.max(1, hero.hp - dmg);
      showMessage(`O fogo queima! -${dmg} HP`, 1500);
      updateHUD(hero, currentFloor);
      if (hero.hp <= 0) {
        handleDeath();
      }
      break;
    }
  }
  
  // Verificar armadilhas
  const trap = dungeon.traps?.find(t => t.x === x && t.y === y && !t.triggered);
  if (trap) {
    trap.triggered = true;
    const dmg = rand(5, 10) * currentFloor;
    hero.hp = Math.max(1, hero.hp - dmg);
    showMessage(`Armadilha! -${dmg} HP!`, 2000);
    updateHUD(hero, currentFloor);
    if (hero.hp <= 0) handleDeath();
  }
}

// --- Santuário ---
function activateSanctuary() {
  if (!dungeon) return;
  
  // Restaurar HP e MP
  hero.hp = hero.maxHp;
  hero.mp = hero.maxMp;
  
  // Completar poções até 3 de cada
  topUpPotions(hero, 3);
  
  // Respawn dos inimigos
  respawnEnemies();
  
  // Salvar o jogo
  saveGame(hero, dungeon, currentFloor);
  showSaveIndicator('sanctuary');
  
  showMessage('⛲ Santuário ativado! HP/MP restaurados, poções completadas. Inimigos respawnaram!', 4000);
  updateHUD(hero, currentFloor);
}

// Completar poções até um máximo baseado na dificuldade
// Fácil: até 4 | Normal: até 3 | Difícil: até 2
// Só poções pequenas. Médias/Grandes nunca são refilladas.
function topUpPotions(hero, maxCount) {
  // Determinar maxCount baseado na dificuldade
  const diffMaxCount = getSanctuaryRefillMaxCount();
  
  // Poção Pequena de Vida
  const hpSlot = hero.inventory.find(s => s.itemId === 'potion_hp');
  if (!hpSlot || hpSlot.count < diffMaxCount) {
    if (!hpSlot) {
      hero.inventory.push({ itemId: 'potion_hp', count: 0 });
    }
    const slot = hero.inventory.find(s => s.itemId === 'potion_hp');
    slot.count = diffMaxCount;
  }
  
  // Poção Pequena de Mana
  const mpSlot = hero.inventory.find(s => s.itemId === 'potion_mp');
  if (!mpSlot || mpSlot.count < diffMaxCount) {
    if (!mpSlot) {
      hero.inventory.push({ itemId: 'potion_mp', count: 0 });
    }
    const slot = hero.inventory.find(s => s.itemId === 'potion_mp');
    slot.count = diffMaxCount;
  }
  
  // Antídoto mínimo: se tem 0, ganha 1 (Fácil: até 2, Normal: até 1, Difícil: 0)
  const antidoteMaxCount = getSanctuaryAntidoteMaxCount();
  if (antidoteMaxCount > 0) {
    const antidoteSlot = hero.inventory.find(s => s.itemId === 'antidote');
    if (!antidoteSlot || antidoteSlot.count === 0) {
      if (!antidoteSlot) {
        hero.inventory.push({ itemId: 'antidote', count: 0 });
      }
      hero.inventory.find(s => s.itemId === 'antidote').count = antidoteMaxCount;
    }
  }
}

// Retorna o máximo de poções pequenas por dificuldade
function getSanctuaryRefillMaxCount() {
  const diff = getDifficulty();
  if (diff === 'easy') return 4;
  if (diff === 'hard') return 2;
  return 3; // normal
}

// Retorna o máximo de antídotos por dificuldade
function getSanctuaryAntidoteMaxCount() {
  const diff = getDifficulty();
  if (diff === 'easy') return 2;
  if (diff === 'hard') return 0;
  return 1; // normal
}

// Respawn todos os inimigos do andar atual
// --- Limpar buffs e status ao mudar de andar ---
function clearActiveBuffs() {
  // Buffs sao por batalha, entao limpam automaticamente quando a batalha termina.
  // Mas precisamos limpar o estado persistente do battleState.
  endBattle();
}

// --- Indicador visual de save ---
function showSaveIndicator(type) {
  const indicator = document.createElement("div");
  indicator.style.cssText = "position:fixed;top:16px;right:16px;z-index:9999;padding:8px 16px;border-radius:4px;font-family:var(--font-main);font-size:11px;opacity:0;transition:opacity 0.3s;";
  
  if (type === "stairs") {
    indicator.style.background = "#4080F0";
    indicator.style.color = "#fff";
    indicator.textContent = "💾 Salvando...";
  } else if (type === "sanctuary") {
    indicator.style.background = "#5FA060";
    indicator.style.color = "#fff";
    indicator.textContent = "💾 Jogo salvo. Inimigos restaurados.";
  } else if (type === "dev") {
    indicator.style.background = "#9FD020";
    indicator.style.color = "#000";
    indicator.textContent = "[DEV] Jogo salvo.";
  }
  
  document.body.appendChild(indicator);
  requestAnimationFrame(() => { indicator.style.opacity = "1"; });
  
  setTimeout(() => {
    indicator.style.opacity = "0";
    setTimeout(() => { document.body.removeChild(indicator); }, 300);
  }, 1500);
}

function respawnEnemies() {
  for (const enemy of dungeon.enemies) {
    // Bosses e guardiões de Salas Elite NÃO respawnam
    if (enemy.isBoss || enemy.isElite) continue;
    
    if (!enemy.alive) {
      enemy.alive = true;
      // Incrementar respawnCount (afeta decay de XP/drops)
      enemy.respawnCount = (enemy.respawnCount || 0) + 1;
      // Restaurar HP máximo
      enemy.hp = enemy.maxHp;
      // Colocar de volta no mapa
      if (enemy.x !== undefined && enemy.y !== undefined) {
        dungeon.grid[enemy.y][enemy.x] = Tile.ENEMY;
      }
    }
  }
  // Boss NÃO respawn (design decision)
}

// --- Combate ---
var battleResultProcessed = false;
var currentEnemyRef = null; // Referência ao inimigo combatido

function startCombat(enemy, isBoss) {
  battleResultProcessed = false;
  currentEnemyRef = enemy;
  showScreen('battle');
  setCurrentState(GameState.BATTLE);
  startBattle(hero, enemy, isBoss);
  updateBattleFromMain();
}

function updateBattleFromMain() {
  const bs = getBattleState();
  if (!bs) return;
  
  updateBattleUI(bs);
  
  // Se vitória ou derrota, processar resultado (apenas uma vez)
  if ((bs.phase === 'victory' || bs.phase === 'defeat') && !battleResultProcessed) {
    battleResultProcessed = true;
    processBattleResult(bs);
  }
}

function processBattleResult(bs) {
  try {
    // Sincronizar HP/MP do estado de batalha de volta ao herói
    // (HP/MP NÃO regeneram automaticamente — apenas no santuário, cura, poção, ou level up)
    hero.hp = bs.hero.hp;
    hero.mp = bs.hero.mp;
    
    // Preservar dados antes de limpar o estado
    const isBoss = bs.isBoss;
    const { result, xp, gold, drops } = endBattle();
    
    if (result === 'defeat') {
      handleDeath();
      return;
    }
    
    if (result === 'fled' || result === 'enemy_fled') {
      showMessage('Combate encerrado.');
      showScreen('exploration');
      setCurrentState(GameState.EXPLORATION);
      return;
    }
    
    if (result === 'victory') {
      // Remover inimigo derrotado do mapa
      if (currentEnemyRef && !isBoss) {
        currentEnemyRef.alive = false;
        dungeon.grid[currentEnemyRef.y][currentEnemyRef.x] = Tile.FLOOR;
      }
      currentEnemyRef = null;
      
      hero.battlesWon++;
      hero.gold += gold;
      
      // Adicionar drops + notificação visual
      for (const drop of drops) {
        addItem(hero, drop.itemId, drop.count);
        showLootNotification(drop.itemId, drop.count);
      }
      
      // Notificação de ouro
      if (gold > 0) {
        showLootNotification('gold', gold);
      }
      
      // XP e level up
      const leveled = addXP(hero, xp);
      
      // Se boss, marcar como derrotado
      if (isBoss) {
        dungeon.bossDefeated = true;
        dungeon.stairUnlocked = true;
        hero.bossesDefeated++;
        
        // Diálogo pós-boss
        showScreen('dialogue');
        setCurrentState(GameState.DIALOGUE);
        const bossId = FLOOR_BOSS[currentFloor];
        const bossData = BOSSES[bossId];
        const postDialogue = DIALOGUES[`floor${currentFloor}_boss_defeat`] || [];
        showDialogue(postDialogue, () => {
          if (leveled) {
            showLevelUpScreen();
          } else {
            showScreen('exploration');
            setCurrentState(GameState.EXPLORATION);
            updateHUD(hero, currentFloor);
          }
        });
      } else if (leveled) {
        showLevelUpScreen();
      } else {
        showScreen('exploration');
        setCurrentState(GameState.EXPLORATION);
        updateHUD(hero, currentFloor);
      }
      
      // Auto-save
      saveGame(hero, dungeon, currentFloor);
    } else {
      // Fallback: voltar para exploração
      showScreen('exploration');
      setCurrentState(GameState.EXPLORATION);
      updateHUD(hero, currentFloor);
    }
  } catch (err) {
    console.error('[Battle] ERROR in processBattleResult:', err);
    // Fallback seguro
    showScreen('exploration');
    setCurrentState(GameState.EXPLORATION);
    updateHUD(hero, currentFloor);
  }
}

function showLevelUpScreen() {
  showScreen('levelup');
  setCurrentState(GameState.LEVEL_UP);
  showLevelUp(hero);
}

function handleDeath() {
  // Dev mode: respawn no início do andar com HP/MP cheio
  if (getIsDevMode()) {
    hero.hp = hero.maxHp;
    hero.mp = hero.maxMp;
    heroX = dungeon.heroStart.x;
    heroY = dungeon.heroStart.y;
    dungeon.heroX = heroX;
    dungeon.heroY = heroY;
    showMessage('[DEV] Respawn! HP/MP restaurados, teleportado ao início.', 3000);
    updateVisibility(dungeon, heroX, heroY);
    showScreen('exploration');
    setCurrentState(GameState.EXPLORATION);
    updateHUD(hero, currentFloor);
    saveGame(hero, dungeon, currentFloor);
    return;
  }
  
  // Verificar Retirada Segura
  if (hasItem(hero, 'safe_retreat')) {
    removeItem(hero, 'safe_retreat');
    hero.hp = 1;
    heroX = dungeon.heroStart.x;
    heroY = dungeon.heroStart.y;
    dungeon.heroX = heroX;
    dungeon.heroY = heroY;
    showMessage('Retirada Segura ativada! Você foi teleportado.', 3000);
    updateVisibility(dungeon, heroX, heroY);
    showScreen('exploration');
    setCurrentState(GameState.EXPLORATION);
    updateHUD(hero, currentFloor);
    saveGame(hero, dungeon, currentFloor);
    return;
  }
  
  // Game Over — Permadeath
  permadeath();
  showScreen('gameover');
  setCurrentState(GameState.GAME_OVER);
  showGameOverStats(hero);
  
  // Resetar botão de continuar
  const btn = document.getElementById('btn-continue');
  if (btn) btn.style.display = 'none';
}

// --- Baús ---
function openChest(chest) {
  if (chest.opened) return;
  
  // Baú Especial (Elite) — verificar se guardião foi derrotado
  if (chest.isElite) {
    // Verificar se guardião está morto
    const guardian = dungeon.enemies[chest.guardianIndex];
    if (guardian && guardian.alive) {
      showMessage('O Baú Especial está protegido pelo Guardião!', 2000);
      return;
    }
    
    openEliteChest(chest);
    return;
  }
  
  if (chest.locked) {
    if (hasItem(hero, 'dungeon_key')) {
      removeItem(hero, 'dungeon_key');
    } else {
      showMessage(EVENT_MESSAGES.chest_locked);
      return;
    }
  }
  
  chest.opened = true;
  dungeon.grid[chest.y][chest.x] = Tile.FLOOR;
  hero.chestsOpened++;
  
  if (chest.trapped) {
    const dmg = rand(5, 15) * currentFloor;
    hero.hp = Math.max(1, hero.hp - dmg);
    showMessage(`Armadilha! -${dmg} HP!`, 2000);
    if (hero.hp <= 0) {
      handleDeath();
      return;
    }
  }
  
  // Gerar loot
  const loot = generateChestLoot(currentFloor);
  let lootMsg = 'Obteve: ';
  const lootNames = [];
  
  for (const item of loot) {
    addItem(hero, item.itemId, item.count);
    const itemData = ITEMS[item.itemId];
    if (item.itemId === 'gold') {
      lootNames.push(`${item.count} Ouro`);
      showLootNotification('gold', item.count);
    } else if (itemData) {
      lootNames.push(`${itemData.emoji} ${itemData.name}${item.count > 1 ? ` x${item.count}` : ''}`);
      showLootNotification(item.itemId, item.count);
    }
  }
  
  showMessage(lootMsg + lootNames.join(', '), 4000);
  updateHUD(hero, currentFloor);
  saveGame(hero, dungeon, currentFloor);
}

// --- Baú Especial (Elite) ---
function openEliteChest(chest) {
  if (chest.opened) return;
  
  chest.opened = true;
  dungeon.grid[chest.y][chest.x] = Tile.FLOOR;
  hero.chestsOpened++;
  
  const lootNames = [];
  
  // 1. Equipamento Elite (ou Especial com 20% de chance)
  const equipmentId = chest.equipmentId;
  const itemData = ITEMS[equipmentId];
  if (itemData) {
    addItem(hero, equipmentId, 1);
    const rarityTag = itemData.rarity === 'special' ? ' ✨' : '';
    lootNames.push(`${itemData.emoji} ${itemData.name}${rarityTag}`);
    showLootNotification(equipmentId, 1);
  }
  
  // 2. Ouro extra (50-100)
  const goldAmount = rand(50, 100);
  hero.gold += goldAmount;
  lootNames.push(`${goldAmount} Ouro`);
  showLootNotification('gold', goldAmount);
  
  // 3. 1-2 poções (HP ou MP)
  const potionCount = rand(1, 2);
  for (let i = 0; i < potionCount; i++) {
    const potionType = Math.random() < 0.5 ? 'potion_hp' : 'potion_mp';
    addItem(hero, potionType, 1);
    const potionData = ITEMS[potionType];
    if (potionData) {
      lootNames.push(`${potionData.emoji} ${potionData.name}`);
      showLootNotification(potionType, 1);
    }
  }
  
  // Mensagem especial
  const rarityMsg = itemData && itemData.rarity === 'special' ? '✨ EQUIPAMENTO ESPECIAL! ✨' : '⚡ Equipamento Elite!';
  showMessage(`${rarityMsg} ${lootNames.join(', ')}`, 5000);
  
  updateHUD(hero, currentFloor);
  saveGame(hero, dungeon, currentFloor);
}

// --- Próximo Andar ---
function nextFloor() {
  if (currentFloor >= CONFIG.MAX_FLOORS) {
    // Vitoria!
    hero.floorsCleared = CONFIG.MAX_FLOORS;
    permadeath();
    showScreen("victory");
    setCurrentState(GameState.VICTORY);
    showVictoryStats(hero);
    return;
  }

  // Limpar buffs e status negativos ao mudar de andar
  clearActiveBuffs();

  currentFloor++;
  hero.floorsCleared = currentFloor - 1;

  // Gerar novo andar
  initFloor();

  // Auto-save em mudanca de andar (sem respawn, sem refill, sem restauracao HP/MP)
  try {
    saveGame(hero, dungeon, currentFloor);
    showSaveIndicator("stairs");
  } catch (e) {
    console.error("Erro ao salvar ao mudar de andar:", e);
    showMessage("Falha ao salvar. Verifique o armazenamento do navegador.", 3000);
  }

  // Dialogo de entrada do novo andar
  showScreen("dialogue");
  setCurrentState(GameState.DIALOGUE);
  showDialogue(DIALOGUES[`floor${currentFloor}_entry`] || [], () => {
    hideFloorHint();
    showScreen("exploration");
    setCurrentState(GameState.EXPLORATION);
  });
}

// --- Inventário ---
function closeInventory() {
  showScreen('exploration');
  setCurrentState(GameState.EXPLORATION);
  updateHUD(hero, currentFloor);
}

// --- Battle Submenus ---
var activeSubmenuItems = null;
var activeSubmenuCallback = null;

function openSkillMenu() {
  const bs = getBattleState();
  if (!bs || bs.phase !== 'player_choice') return;
  
  const skills = bs.hero.skills.map((s, i) => {
    let costDisplay;
    // Inferno: ALL MP (mpCost = -1)
    if (s.type === 'attack_inferno') {
      costDisplay = 'ALL MP';
    } else if (s.mpCostPercent) {
      const costVal = Math.max(1, Math.floor(bs.hero.maxMp * (s.mpCostPercent / 100)));
      costDisplay = `${costVal} MP (${s.mpCostPercent}%)`;
    } else {
      costDisplay = `${s.mpCost || 0} MP`;
    }
    return {
      name: `${s.emoji} ${s.name}`,
      cost: costDisplay,
      index: i,
      type: s.type,
      // Inferno já usada neste combate?
      alreadyUsed: (s.type === 'attack_inferno' && bs.infernoUsed)
    };
  });
  
  if (skills.length === 0) {
    showMessage('Nenhuma habilidade disponível!');
    return;
  }
  
  showBattleSubmenu(skills, (index) => {
    const skill = bs.hero.skills[index];
    // Inferno: verifica se já foi usada (também checado dentro de playerSkill)
    if (skill.type === 'attack_inferno' && bs.infernoUsed) {
      showMessage('Inferno já foi usada neste combate!');
      return;
    }
    let mpCost;
    if (skill.type === 'attack_inferno') {
      mpCost = bs.hero.mp; // ALL MP
    } else if (skill.mpCostPercent) {
      mpCost = Math.max(1, Math.floor(bs.hero.maxMp * (skill.mpCostPercent / 100)));
    } else {
      mpCost = skill.mpCost || 0;
    }
    if (bs.hero.mp >= mpCost) {
      playerSkill(index);
    } else {
      showMessage('MP insuficiente!');
    }
  });
}

function openItemMenu() {
  if (!hero || hero.inventory.length === 0) {
    showMessage('Nenhum item no inventário!');
    return;
  }
  
  const consumables = hero.inventory.filter(slot => {
    const data = ITEMS[slot.itemId];
    return data && data.type === 'consumable';
  });
  
  if (consumables.length === 0) {
    showMessage('Nenhum consumível no inventário!');
    return;
  }
  
  // Criar cópia dos consumáveis para evitar problemas de referência
  const consumablesCopy = consumables.map(slot => ({ ...slot }));
  
  const items = consumablesCopy.map((slot, i) => {
    const data = ITEMS[slot.itemId];
    return {
      name: `${data.emoji} ${data.name}`,
      count: slot.count,
      index: i
    };
  });
  
  showBattleSubmenu(items, (index) => {
    const slot = consumablesCopy[index];
    if (slot && slot.itemId) {
      playerUseItemDirect(slot, hero);
    }
  });
}

// --- Atalhos de Teclado Globais ---
function handleKeyboardShortcuts(e) {
  const state = getGameState();
  const key = e.key.toLowerCase();
  
  // Evitar conflitos com inputs
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  
  // Atalhos em batalha (1-4)
  if (state === GameState.BATTLE) {
    const bs = getBattleState();
    if (!bs || bs.phase !== 'player_choice') return;
    
    // Verificar se submenu está aberto
    const submenu = document.getElementById('battle-submenu');
    const submenuOpen = submenu && submenu.style.display !== 'none';
    
    if (submenuOpen) {
      // Atalhos numéricos para itens do submenu (1, 2, 3...)
      const num = parseInt(key);
      if (num >= 1 && num <= submenu.querySelectorAll('.submenu-item').length) {
        const items = submenu.querySelectorAll('.submenu-item');
        const item = items[num - 1];
        if (item) {
          item.click();
          e.preventDefault();
          return;
        }
      }
      // V ou Esc para voltar
      if (key === 'v' || key === 'escape') {
        const backBtn = submenu.querySelector('[data-back]');
        if (backBtn) backBtn.click();
        e.preventDefault();
        return;
      }
      return;
    }
    
    switch (key) {
      case '1': playerAttack(); e.preventDefault(); return;
      case '2': openSkillMenu(); e.preventDefault(); return;
      case '3': openItemMenu(); e.preventDefault(); return;
      case '4': playerFlee(); e.preventDefault(); return;
    }
  }
  
  // Atalhos em exploração
  if (state === GameState.EXPLORATION) {
    switch (key) {
      case 'i':
        showScreen('inventory');
        setCurrentState(GameState.INVENTORY);
        updateInventoryUI(hero);
        e.preventDefault();
        return;
      case 'p':
        showScreen('pause');
        setCurrentState(GameState.PAUSE);
        e.preventDefault();
        return;
    }
  }
  
  // Atalhos no inventário
  if (state === GameState.INVENTORY) {
    // D para dropar item com confirmação
    if (key === 'd') {
      const hoveredId = getHoveredItemId();
      if (hoveredId) {
        const itemData = ITEMS[hoveredId];
        if (itemData && confirm('Tem certeza que deseja descartar ' + itemData.name + '?')) {
          dropItem(hero, hoveredId);
          updateInventoryUI(hero);
          showMessage('Descartou: ' + itemData.emoji + ' ' + itemData.name);
        }
      }
      e.preventDefault();
      return;
    }
    if (key === 'i' || key === 'escape') {
      closeInventory();
      e.preventDefault();
      return;
    }
  }
  
  // Atalhos na pausa
  if (state === GameState.PAUSE) {
    if (key === 'escape' || key === 'p' || key === 'r') {
      showScreen('exploration');
      setCurrentState(GameState.EXPLORATION);
      e.preventDefault();
      return;
    }
    if (key === 'i') {
      showScreen('inventory');
      setCurrentState(GameState.INVENTORY);
      updateInventoryUI(hero);
      e.preventDefault();
      return;
    }
  }
  
  // Atalhos no level up
  if (state === GameState.LEVEL_UP) {
    if (key === 'enter' || key === ' ' || key === 'escape') {
      showScreen('exploration');
      setCurrentState(GameState.EXPLORATION);
      e.preventDefault();
      return;
    }
  }
  
  // Atalhos no level up (Enter/Espaço/Esc para confirmar)
  if (state === GameState.LEVEL_UP) {
    if (key === 'enter' || key === ' ' || key === 'escape') {
      showScreen('exploration');
      setCurrentState(GameState.EXPLORATION);
      e.preventDefault();
      return;
    }
  }
  
  // Atalhos no game over / vitória
  if (state === GameState.GAME_OVER || state === GameState.VICTORY) {
    if (key === 'enter' || key === 'r') {
      startNewGame();
      e.preventDefault();
      return;
    }
  }
}

// --- Minimapa ---
function initMinimap() {
  minimapCanvas = document.getElementById('minimap-canvas');
  if (minimapCanvas) {
    minimapCtx = minimapCanvas.getContext('2d');
    minimapCtx.imageSmoothingEnabled = false;
  }
}

function renderMinimap() {
  if (!minimapCtx || !dungeon) return;
  
  const size = CONFIG.WORLD_SIZE;
  const canvasSize = 120;
  const tileSize = Math.floor(canvasSize / size); // 2px por tile
  
  minimapCtx.fillStyle = '#000';
  minimapCtx.fillRect(0, 0, canvasSize, canvasSize);
  
  // Desenhar tiles explorados
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (dungeon.revealed[y] && dungeon.revealed[y][x]) {
        const tile = dungeon.grid[y][x];
        if (tile === Tile.WALL) {
          minimapCtx.fillStyle = '#333';
        } else {
          minimapCtx.fillStyle = '#555';
        }
        minimapCtx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
      }
    }
  }
  
  // Marcadores Elite (estrela dourada) para inimigos Elite vivos e revelados
  for (const enemy of dungeon.enemies) {
    if (enemy.isElite && enemy.alive && dungeon.revealed[enemy.y] && dungeon.revealed[enemy.y][enemy.x]) {
      minimapCtx.fillStyle = '#F2C94C';
      minimapCtx.fillRect(enemy.x * tileSize - 1, enemy.y * tileSize - 1, tileSize + 2, tileSize + 2);
    }
  }
  
  // Desenhar viewport rectangle
  const cam = getCamera();
  minimapCtx.strokeStyle = '#0af';
  minimapCtx.lineWidth = 1;
  minimapCtx.strokeRect(
    cam.x * tileSize,
    cam.y * tileSize,
    CONFIG.VIEWPORT_SIZE * tileSize,
    CONFIG.VIEWPORT_SIZE * tileSize
  );
  
  // Desenhar jogador
  minimapCtx.fillStyle = '#0f0';
  minimapCtx.fillRect(heroX * tileSize, heroY * tileSize, tileSize, tileSize);
}

// --- Iniciar ---
showScreen('title');

// Log de inicialização
console.log('%c⚔️ Dungeon Escape carregado!', 'color: #5af; font-size: 16px; font-weight: bold;');
console.log('Controles: WASD/Setas = mover | Espaço/Enter = interagir | I = inventário | Esc = pausa');
console.log('Atalhos em batalha: 1=Atacar 2=Habilidade 3=Item 4=Fugir');

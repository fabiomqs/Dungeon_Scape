// ============================================
// UI — HUD, Menus, Diálogos
// ============================================





// --- Helper: Draw hero sprite on UI canvases ---
function renderHeroSpriteOnCanvas(canvasId, size) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  drawTheronSprite(ctx, 0, 0, size);
}

// --- Telas ---
function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const screen = document.getElementById(`screen-${screenId}`);
  if (screen) screen.classList.add('active');
}

// --- HUD ---
function updateHUD(hero, floor) {
  const el = (id) => document.getElementById(id);
  
  el('hud-level').textContent = `Lv.${hero.level}`;
  
  // HP bar
  const hpPct = Math.max(0, (hero.hp / hero.maxHp) * 100);
  el('bar-hp').style.width = `${hpPct}%`;
  el('bar-hp-text').textContent = `${hero.hp}/${hero.maxHp}`;
  
  // MP bar
  const mpPct = Math.max(0, (hero.mp / hero.maxMp) * 100);
  el('bar-mp').style.width = `${mpPct}%`;
  el('bar-mp-text').textContent = `${hero.mp}/${hero.maxMp}`;
  
  // XP bar
  const xpNeeded = xpToLevel(hero.level + 1);
  const xpPct = Math.min(100, (hero.xp / xpNeeded) * 100);
  el('bar-xp').style.width = `${xpPct}%`;
  el('bar-xp-text').textContent = `${hero.xp}/${xpNeeded}`;
  
  el('hud-floor').textContent = `Andar ${floor}`;
  
  // Stats
  el('hud-atk').textContent = `ATK:${hero.atk}`;
  el('hud-def').textContent = `DEF:${hero.def}`;
  el('hud-spd').textContent = `SPD:${hero.spd}`;
  el('hud-lck').textContent = `LCK:${hero.lck}`;
  el('hud-gold').textContent = `💰${hero.gold}`;
}

// --- Mensagem temporária ---
var messageTimeout = null;
function showMessage(text, duration = 3000) {
  const bar = document.getElementById('message-bar');
  if (!bar) return;
  bar.textContent = text;
  bar.classList.add('visible');
  
  if (messageTimeout) clearTimeout(messageTimeout);
  messageTimeout = setTimeout(() => {
    bar.classList.remove('visible');
  }, duration);
}

// --- Battle UI ---
function updateBattleUI(battleState) {
  if (!battleState) return;
  
  const el = (id) => document.getElementById(id);
  
  // Draw hero sprite on battle canvas
  renderHeroSpriteOnCanvas('battle-hero-canvas', 64);

  // Hero HP
  const heroHpPct = Math.max(0, (battleState.hero.hp / battleState.hero.maxHp) * 100);
  const heroHpBar = el('battle-hero-hp');
  heroHpBar.style.width = `${heroHpPct}%`;
  heroHpBar.classList.remove('low', 'critical');
  if (heroHpPct <= 20) heroHpBar.classList.add('critical');
  else if (heroHpPct <= 40) heroHpBar.classList.add('low');
  el('battle-hero-hp-text').textContent = `${battleState.hero.hp}/${battleState.hero.maxHp}`;
  
  // Hero MP
  el('battle-hero-mp').style.width = `${Math.max(0, (battleState.hero.mp / battleState.hero.maxMp) * 100)}%`;
  el('battle-hero-mp-text').textContent = `${battleState.hero.mp}/${battleState.hero.maxMp}`;
  
  // Enemy HP
  const enemyHpPct = Math.max(0, (battleState.enemy.hp / battleState.enemy.maxHp) * 100);
  const enemyHpBar = el('battle-enemy-hp');
  enemyHpBar.style.width = `${enemyHpPct}%`;
  enemyHpBar.classList.remove('low', 'critical');
  if (enemyHpPct <= 20) enemyHpBar.classList.add('critical');
  else if (enemyHpPct <= 40) enemyHpBar.classList.add('low');
  el('battle-enemy-hp-text').textContent = `${battleState.enemy.hp}/${battleState.enemy.maxHp}`;
    el("battle-enemy-name").textContent = battleState.enemy.name;
  // Render enemy sprite on battle canvas
  const enemyCanvas = document.getElementById("battle-enemy-canvas");
  if (enemyCanvas) {
    const ectx = enemyCanvas.getContext("2d");
    ectx.clearRect(0, 0, enemyCanvas.width, enemyCanvas.height);
    ectx.imageSmoothingEnabled = false;
    const enemyKey = battleState.enemy.type || battleState.enemy.id;
    const spriteName = ENEMY_SPRITE_MAP[enemyKey];
    if (spriteName) {
      const sprite = SPRITES[spriteName];
      if (sprite) {
        const spriteSize = sprite.length;
        const canvasSize = enemyCanvas.width;
        const scale = Math.floor(canvasSize / spriteSize);
        const spritePxW = sprite[0].length * scale;
        const spritePxH = sprite.length * scale;
        const offsetX = Math.floor((canvasSize - spritePxW) / 2);
        const offsetY = Math.floor((canvasSize - spritePxH) / 2);
        renderSprite(ectx, spriteName, offsetX, offsetY, scale);
      }
    }
  }

  // Battle log
  const logEl = el('battle-log');
  if (logEl) {
    logEl.innerHTML = battleState.log.map(entry =>
      `<div class="log-entry ${entry.className}">${entry.text}</div>`
    ).join('');
    logEl.scrollTop = logEl.scrollHeight;
  }
  
  // Enable/disable buttons
  const buttons = document.querySelectorAll('.action-btn');
  const canAct = battleState.phase === 'player_choice';
  buttons.forEach(btn => btn.disabled = !canAct);
  
  // Battle scene theme
  const scene = document.querySelector('.battle-scene');
  if (scene) {
    scene.className = 'battle-scene';
    // Floor theme based on enemy (approximate)
    const floor = Math.ceil((battleState.enemy.atk + battleState.enemy.def) / 10);
    if (floor >= 1) scene.classList.add(`floor-${Math.min(4, Math.max(1, floor))}`);
  }
}

function showBattleSubmenu(items, onSelect, onBack) {
  const submenu = document.getElementById('battle-submenu');
  const actions = document.getElementById('battle-actions');
  if (!submenu || !actions) return;
  
  actions.style.display = 'none';
  submenu.style.display = 'block';
  
  let html = '<h3>Escolha:</h3>';
  items.forEach((item, i) => {
    const shortcut = i + 1;
    const costText = item.cost !== undefined ? `${item.cost} MP` : item.count !== undefined ? `x${item.count}` : '';
    html += `<div class="submenu-item" data-index="${i}">
      <span class="item-name">${item.name} <kbd>${shortcut}</kbd></span>
      <span class="${item.cost !== undefined ? 'item-cost' : 'item-count'}">${costText}</span>
    </div>`;
  });
  html += '<button class="submenu-back" data-back="true">← Voltar <kbd>V</kbd></button>';
  
  submenu.innerHTML = html;
  
  submenu.querySelectorAll('.submenu-item').forEach(el => {
    el.addEventListener('click', () => {
      onSelect(parseInt(el.dataset.index));
      closeBattleSubmenu();
    });
  });
  
  const backBtn = submenu.querySelector('[data-back]');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      if (onBack) onBack();
      closeBattleSubmenu();
    });
  }
}

function closeBattleSubmenu() {
  const submenu = document.getElementById('battle-submenu');
  const actions = document.getElementById('battle-actions');
  if (submenu) submenu.style.display = 'none';
  if (actions) actions.style.display = 'grid';
}

// --- Inventory UI ---
function updateInventoryUI(hero) {
  const grid = document.getElementById('inv-grid');
  if (!grid) return;
  
  let html = '';
  for (let i = 0; i < CONFIG.MAX_INVENTORY; i++) {
    const slot = hero.inventory[i];
    if (slot) {
      const itemData = ITEMS[slot.itemId];
      html += `<div class="inv-slot" data-item-id="${slot.itemId}" data-index="${i}">
        ${itemData ? itemData.emoji : '?'}
        ${slot.count > 1 ? `<span class="stack-count">${slot.count}</span>` : ''}
      </div>`;
    } else {
      html += '<div class="inv-slot empty"></div>';
    }
  }
  grid.innerHTML = html;
  
  // Tooltip on hover + drag-to-drop
  grid.querySelectorAll('.inv-slot:not(.empty)').forEach(el => {
    el.addEventListener('mouseenter', (e) => {
      showTooltip(e, el.dataset.itemId);
      hoveredItemId = el.dataset.itemId;
    });
    el.addEventListener('mouseleave', () => {
      hideTooltip();
      hoveredItemId = null;
    });
    el.addEventListener('click', () => handleItemClick(hero, el.dataset.itemId));
    
    // Drag to drop — arrastar item para fora da grid = descartar
    el.draggable = true;
    el.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', el.dataset.itemId);
      e.dataTransfer.effectAllowed = 'move';
      el.style.opacity = '0.4';
    });
    el.addEventListener('dragend', () => {
      el.style.opacity = '1';
    });
  });
  
  // Equipment display
  updateEquipDisplay(hero);
  updateStatusDisplay(hero);
}

function showTooltip(event, itemId) {
  const itemData = ITEMS[itemId];
  if (!itemData) return;
  
  const tooltip = document.getElementById('inv-tooltip');
  if (!tooltip) return;
  
  // Mostrar stats detalhados para equipamentos
  let statsHtml = '';
  if (itemData.type === 'equipment' && itemData.stats) {
    const statNames = {
      atk: 'ATK', def: 'DEF', spd: 'SPD', lck: 'LCK',
      maxHp: 'HP', maxMp: 'MP'
    };
    statsHtml = '<div class="tooltip-stats">';
    for (const [stat, value] of Object.entries(itemData.stats)) {
      const sign = value > 0 ? '+' : '';
      statsHtml += `<div class="tooltip-stat-row">${statNames[stat] || stat}: <span style="color: ${value > 0 ? '#6f6' : '#f66'}">${sign}${value}</span></div>`;
    }
    statsHtml += '</div>';
  }
  
  tooltip.innerHTML = `
    <div class="tooltip-name">${itemData.emoji} ${itemData.name}</div>
    <div class="tooltip-type">${getTypeName(itemData.type)}${itemData.subtype ? ' (' + itemData.subtype + ')' : ''}</div>
    <div class="tooltip-desc">${itemData.description || ''}</div>
    ${statsHtml}
  `;
  
  tooltip.style.display = 'block';
  tooltip.style.left = `${event.clientX + 15}px`;
  tooltip.style.top = `${event.clientY + 15}px`;
}

function hideTooltip() {
  const tooltip = document.getElementById('inv-tooltip');
  if (tooltip) tooltip.style.display = 'none';
}

function getTypeName(type) {
  const names = { consumable: 'Consumível', equipment: 'Equipamento', key: 'Item-chave' };
  return names[type] || type;
}

function handleItemClick(hero, itemId) {
  const itemData = ITEMS[itemId];
  if (!itemData) return;
  
  if (itemData.type === 'consumable') {
    useConsumable(hero, itemId);
  } else if (itemData.type === 'equipment') {
    equipItem(hero, itemId);
    updateInventoryUI(hero);
  }
}

function getPotionValue(effect, level) {
  // Poções escaláveis: baseValue + (scalePerLevel * level)
  if (effect.baseValue !== undefined) {
    return effect.baseValue + (effect.scalePerLevel || 0) * (level - 1);
  }
  return effect.value || 0;
}

function useConsumable(hero, itemId) {
  const itemData = ITEMS[itemId];
  if (!itemData || itemData.type !== 'consumable') return;
  
  if (itemData.subtype === 'heal') {
    const value = getPotionValue(itemData.effect, hero.level);
    hero.hp = Math.min(hero.maxHp, hero.hp + value);
    showMessage(`${itemData.emoji} Usou ${itemData.name}: +${value} HP`);
  } else if (itemData.subtype === 'mana') {
    const value = getPotionValue(itemData.effect, hero.level);
    hero.mp = Math.min(hero.maxMp, hero.mp + value);
    showMessage(`${itemData.emoji} Usou ${itemData.name}: +${value} MP`);
  } else if (itemData.subtype === 'cure') {
    showMessage(`${itemData.emoji} Usou ${itemData.name}: Veneno curado!`);
  }
  
  // Remove one from inventory
  removeItem(hero, itemId);
  updateInventoryUI(hero);
}

function updateEquipDisplay(hero) {
  // Draw hero sprite on inventory canvas
  renderHeroSpriteOnCanvas('equip-hero-canvas', 64);
  
  const el = (id) => document.getElementById(id);
  const slots = ['weapon', 'armor', 'accessory'];
  const elIds = ['equip-weapon', 'equip-armor', 'equip-accessory'];
  const slotIds = ['equip-weapon-slot', 'equip-armor-slot', 'equip-accessory-slot'];
  
  slots.forEach((slot, i) => {
    const itemId = hero.equipment[slot];
    const span = el(elIds[i]);
    const slotEl = el(slotIds[i]);
    
    if (itemId) {
      const itemData = ITEMS[itemId];
      span.textContent = itemData ? itemData.emoji : '???';
      // Store item data on slot for tooltip
      slotEl.dataset.itemId = itemId;
    } else {
      span.textContent = '—';
      delete slotEl.dataset.itemId;
    }
  });
  
  // Setup tooltip listeners on equip slots
  const tooltip = document.getElementById('inv-tooltip');
  document.querySelectorAll('.equip-slot').forEach(slotEl => {
    slotEl.removeEventListener('mouseenter', equipSlotMouseEnter);
    slotEl.removeEventListener('mouseleave', equipSlotMouseLeave);
    slotEl.addEventListener('mouseenter', equipSlotMouseEnter);
    slotEl.addEventListener('mouseleave', equipSlotMouseLeave);
  });
}

function equipSlotMouseEnter(e) {
  const itemId = e.currentTarget.dataset.itemId;
  if (!itemId) return;
  showTooltip(e, itemId);
}

function equipSlotMouseLeave() {
  hideTooltip();
}

function updateStatusDisplay(hero) {
  const el = document.getElementById('status-details');
  if (!el) return;
  
  // Calcular bônus de equipamento (total - base)
  const equipHp = hero.maxHp - hero.baseMaxHp;
  const equipMp = hero.maxMp - hero.baseMaxMp;
  const equipAtk = hero.atk - hero.baseAtk;
  const equipDef = hero.def - hero.baseDef;
  const equipSpd = hero.spd - hero.baseSpd;
  const equipLck = hero.lck - hero.baseLck;
  
  const fmt = (base, equip, total) => {
    const sign = equip > 0 ? '+' : '';
    return `<span class="stat-base">${base}</span> <span class="stat-equip">(${sign}${equip})</span> = <span class="stat-total">${total}</span>`;
  };
  
  el.innerHTML = `
    <div class="stat-row"><span class="stat-label">Nível</span><span class="stat-value">${hero.level}</span></div>
    <div class="stat-row"><span class="stat-label">HP</span><span class="stat-value">${hero.hp} / ${hero.maxHp}</span></div>
    <div class="stat-row"><span class="stat-label">MP</span><span class="stat-value">${hero.mp} / ${hero.maxMp}</span></div>
    <div class="stat-row stat-detail"><span class="stat-label">HP Max</span><span class="stat-detail-value">${fmt(hero.baseMaxHp, equipHp, hero.maxHp)}</span></div>
    <div class="stat-row stat-detail"><span class="stat-label">MP Max</span><span class="stat-detail-value">${fmt(hero.baseMaxMp, equipMp, hero.maxMp)}</span></div>
    <div class="stat-row stat-detail"><span class="stat-label">ATK</span><span class="stat-detail-value">${fmt(hero.baseAtk, equipAtk, hero.atk)}</span></div>
    <div class="stat-row stat-detail"><span class="stat-label">DEF</span><span class="stat-detail-value">${fmt(hero.baseDef, equipDef, hero.def)}</span></div>
    <div class="stat-row stat-detail"><span class="stat-label">SPD</span><span class="stat-detail-value">${fmt(hero.baseSpd, equipSpd, hero.spd)}</span></div>
    <div class="stat-row stat-detail"><span class="stat-label">LCK</span><span class="stat-detail-value">${fmt(hero.baseLck, equipLck, hero.lck)}</span></div>
    <div class="stat-row"><span class="stat-label">Ouro</span><span class="stat-value">${hero.gold}</span></div>
    <div class="stat-row"><span class="stat-label">Batalhas</span><span class="stat-value">${hero.battlesWon}</span></div>
    <div class="stat-row"><span class="stat-label">Andares</span><span class="stat-value">${hero.floorsCleared}</span></div>
  `;
}

// --- Inventory tabs ---

// --- Drop Item ---
function dropItem(hero, itemId) {
  const idx = hero.inventory.findIndex(s => s.itemId === itemId);
  if (idx === -1) return false;
  hero.inventory.splice(idx, 1);
  return true;
}

// --- Init global drop handlers (once, at bootstrap) ---
function initInventoryDropHandlers() {
  document.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  });
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    var itemId = e.dataTransfer.getData('text/plain');
    if (!itemId) return;
    // Só descarta se soltou fora da grid
    if (!e.target.closest('.inv-grid')) {
      var itemData = ITEMS[itemId];
      if (!itemData) return;
      if (confirm('Tem certeza que deseja descartar ' + itemData.name + '?')) {
        dropItem(hero, itemId);
        updateInventoryUI(hero);
        showMessage('Descartou: ' + itemData.emoji + ' ' + itemData.name);
      }
    }
  });
}
function getHoveredItemId() {
  return hoveredItemId;
}
function setupInventoryTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.inv-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      const content = document.getElementById(`inv-${tab}`);
      if (content) content.classList.add('active');
    });
  });
}

// --- Dialogue ---
function showDialogue(dialogueQueue, onDone) {
  const nameEl = document.getElementById('dialogue-name');
  const textEl = document.getElementById('dialogue-text');
  const portraitEl = document.getElementById('dialogue-portrait');
  
  if (!nameEl || !textEl) return;
  
  let index = 0;
  
  function showDialogueLine() {
    if (index >= dialogueQueue.length) {
      if (onDone) onDone();
      return;
    }
    
    const line = dialogueQueue[index];
    nameEl.textContent = line.speaker || '';
    textEl.textContent = line.text || '';
    if (portraitEl) portraitEl.textContent = line.portrait || '';
  }
  
  showDialogueLine();
  
  // Handler for advancing
  const handler = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      index++;
      if (index < dialogueQueue.length) {
        showDialogueLine();
      } else {
        window.removeEventListener('keydown', handler);
        if (onDone) onDone();
      }
    }
  };
  
  window.addEventListener('keydown', handler);
}

// --- Level Up Screen ---
function showLevelUp(hero) {
  const details = document.getElementById('levelup-details');
  if (!details) return;
  
  details.innerHTML = `
    <p>Nível ${hero.level - 1} → <strong>Nível ${hero.level}</strong></p>
    <p class="stat-gain">HP: ${hero.hp} / ${hero.maxHp}</p>
    <p class="stat-gain">MP: ${hero.mp} / ${hero.maxMp}</p>
    <p>ATK: ${hero.atk} | DEF: ${hero.def} | SPD: ${hero.spd} | LCK: ${hero.lck}</p>
    <p style="margin-top:8px;color:var(--text-dim)">HP e MP totalmente restaurados!</p>
  `;
}

// --- Game Over / Victory stats ---
function showGameOverStats(hero) {
  const stats = document.getElementById('gameover-stats');
  if (!stats) return;
  stats.innerHTML = `
    <p>Nível: ${hero.level} | Ouro: ${hero.gold}</p>
    <p>Batalhas: ${hero.battlesWon} | Andares: ${hero.floorsCleared}</p>
  `;
}

function showVictoryStats(hero) {
  const stats = document.getElementById('victory-stats');
  if (!stats) return;
  stats.innerHTML = `
    <p>Nível Final: ${hero.level} | Ouro: ${hero.gold}</p>
    <p>Batalhas: ${hero.battlesWon} | Chefões: ${hero.bossesDefeated}</p>
    <p>Baús: ${hero.chestsOpened} | Passos: ${hero.stepsTaken}</p>
  `;
}

// --- Notificação de Loot ---
var lootTimers = [];

function clearLootNotifications() {
  // Limpa todos os timers pendentes
  for (const timer of lootTimers) {
    clearTimeout(timer);
  }
  lootTimers = [];
  const container = document.getElementById('loot-notification');
  if (container) container.innerHTML = '';
}

function showLootNotification(itemId, count = 1) {
  const container = document.getElementById('loot-notification');
  if (!container) return;
  
  const itemData = ITEMS[itemId];
  
  // Determinar classe CSS
  let lootClass = '';
  if (itemId === 'gold') {
    lootClass = 'gold';
  } else if (itemData) {
    lootClass = itemData.type || '';
  }
  
  // Criar elemento
  const el = document.createElement('div');
  el.className = `loot-item ${lootClass}`;
  
  const icon = itemId === 'gold' ? '💰' : (itemData ? itemData.emoji : '📦');
  const name = itemId === 'gold' ? 'Ouro' : (itemData ? itemData.name : 'Item');
  const desc = itemData ? itemData.description : '';
  
  el.innerHTML = `
    <div class="loot-item-icon">${icon}</div>
    <div class="loot-item-info">
      <div class="loot-item-name">${name}</div>
      ${desc ? `<div class="loot-item-desc">${desc}</div>` : ''}
    </div>
    ${count > 1 ? `<div class="loot-item-count">x${count}</div>` : ''}
  `;
  
  container.appendChild(el);
  
  // Remover após 5 segundos
  const timer = setTimeout(() => {
    // Remover animação de fade out antes de remover do DOM
    el.style.animation = 'loot-fade-out 0.5s ease-in forwards';
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 500);
  }, 5000);
  
  lootTimers.push(timer);
}

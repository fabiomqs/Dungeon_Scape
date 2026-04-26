// ============================================
// Inventário e Equipamento
// ============================================



function addItem(hero, itemId, count = 1) {
  const itemData = ITEMS[itemId];
  if (!itemData) return false;
  
  // Ouro é separado
  if (itemId === 'gold') {
    hero.gold += count;
    return true;
  }
  
  // Tentar stackar consumíveis
  if (itemData.stackable) {
    const existing = hero.inventory.find(slot => slot.itemId === itemId);
    if (existing) {
      const maxCount = itemData.maxStack || 99;
      const canAdd = Math.min(count, maxCount - existing.count);
      if (canAdd > 0) {
        existing.count += canAdd;
        count -= canAdd;
      }
    }
    // Se ainda sobrou, criar novo slot
    if (count > 0 && hero.inventory.length < CONFIG.MAX_INVENTORY) {
      hero.inventory.push({ itemId, count });
      return true;
    }
    return count <= 0;
  }
  
  // Itens não-stackáveis (equipamentos, chaves)
  if (hero.inventory.length < CONFIG.MAX_INVENTORY) {
    hero.inventory.push({ itemId, count: 1 });
    return true;
  }
  
  return false;
}

function removeItem(hero, itemId, count = 1) {
  const slot = hero.inventory.find(s => s.itemId === itemId);
  if (!slot) return false;
  
  slot.count -= count;
  if (slot.count <= 0) {
    hero.inventory = hero.inventory.filter(s => s.itemId !== itemId);
  }
  return true;
}

function getItemCount(hero, itemId) {
  const slot = hero.inventory.find(s => s.itemId === itemId);
  return slot ? slot.count : 0;
}

function hasItem(hero, itemId) {
  return getItemCount(hero, itemId) > 0;
}

function equipItem(hero, itemId) {
  const itemData = ITEMS[itemId];
  if (!itemData || itemData.type !== 'equipment') return false;
  
  const slot = hero.inventory.find(s => s.itemId === itemId);
  if (!slot) return false;
  
  const equipSlot = itemData.subtype; // weapon, armor, accessory
  
  // Se já tem algo equipado, trocar de volta pro inventário
  if (hero.equipment[equipSlot]) {
    const oldItem = hero.equipment[equipSlot];
    // Remover stats do antigo
    applyStatChanges(hero, oldItem, true);
    // Devolver ao inventário
    addItem(hero, oldItem);
  }
  
  // Equipar novo
  hero.equipment[equipSlot] = itemId;
  // Aplicar stats
  applyStatChanges(hero, itemId, false);
  // Remover do inventário
  removeItem(hero, itemId);
  
  return true;
}

function applyStatChanges(hero, itemId, remove) {
  const itemData = ITEMS[itemId];
  if (!itemData || !itemData.stats) return;
  
  const multiplier = remove ? -1 : 1;
  
  for (const [stat, value] of Object.entries(itemData.stats)) {
    const change = value * multiplier;
    switch (stat) {
      case 'atk': hero.atk += change; break;
      case 'def': hero.def += change; break;
      case 'spd': hero.spd += change; break;
      case 'lck': hero.lck += change; break;
      case 'maxHp':
        hero.maxHp += change;
        hero.hp = Math.min(hero.hp, hero.maxHp);
        break;
      case 'maxMp':
        hero.maxMp += change;
        hero.mp = Math.min(hero.mp, hero.maxMp);
        break;
    }
  }
}

function getEquippedStats(hero) {
  let stats = { atk: 0, def: 0, spd: 0, lck: 0, maxHp: 0, maxMp: 0 };
  for (const slot of ['weapon', 'armor', 'accessory']) {
    const itemId = hero.equipment[slot];
    if (itemId) {
      const itemData = ITEMS[itemId];
      if (itemData && itemData.stats) {
        for (const [key, val] of Object.entries(itemData.stats)) {
          stats[key] = (stats[key] || 0) + val;
        }
      }
    }
  }
  return stats;
}

// Gerar loot de baú
function generateChestLoot(floor) {
  const table = CHEST_LOOT_TABLES[floor] || CHEST_LOOT_TABLES[1];
  const loot = [];
  
  // Sempre ouro
  const goldEntry = table.find(e => e.itemId === 'gold');
  if (goldEntry) {
    loot.push({
      itemId: 'gold',
      count: rand(goldEntry.amount[0], goldEntry.amount[1])
    });
  }
  
  // Tentar outros itens
  for (const entry of table) {
    if (entry.itemId === 'gold') continue;
    if (Math.random() < entry.chance) {
      loot.push({
        itemId: entry.itemId,
        count: entry.count ? rand(entry.count[0], entry.count[1]) : 1
      });
    }
  }
  
  return loot;
}

// Verifica se pode descartar item
function canDiscard(itemId) {
  const itemData = ITEMS[itemId];
  return itemData && !itemData.keyItem;
}

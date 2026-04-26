// ============================================
// Sistema de Combate por Turnos
// ============================================






// Estado da batalha
var battleState = null;

function startBattle(hero, enemy, isBoss = false) {
  // Armazenar respawnCount para decay de XP/drops
  const enemyRespawnCount = enemy.respawnCount || 0;
  
  battleState = {
    hero: {
      level: hero.level,
      hp: hero.hp,
      maxHp: hero.maxHp,
      mp: hero.mp,
      maxMp: hero.maxMp,
      atk: hero.atk,
      def: hero.def,
      spd: hero.spd,
      lck: hero.lck,
      skills: hero.skills.filter(s => hero.level >= s.unlockLevel),
      poisoned: false,
      poisonTurns: 0,
      defending: false,
      // Magic Shield: DEF × 1.5 por N turnos
      magicShieldTurns: 0,
      magicShieldMultiplier: 1.0,
      // Last Stand: previne 1 morte por 4 turnos
      lastStandTurns: 0,
    },
    enemy: {
      ...enemy,
      poisoned: false,
      poisonTurns: 0,
      defending: false,
      specialTurnCounter: 0
    },
    isBoss,
    turn: 0,
    phase: 'player_choice', // player_choice, player_action, enemy_action, victory, defeat
    log: [],
    result: null,
    xpGained: 0,
    goldGained: 0,
    itemsDropped: [],
    leveledUp: false,
    // Inferno: 1× por combate
    infernoUsed: false,
    // Respawn count para decay
    enemyRespawnCount,
  };
  
  addBattleLog(`Um ${enemy.name} ${enemy.emoji} apareceu!`, 'log-info');
  return battleState;
}

function getBattleState() {
  return battleState;
}

function endBattle() {
  // battleState.result é uma string: 'victory', 'defeat', 'fled', 'enemy_fled'
  const result = battleState ? battleState.result : null;
  const xp = battleState ? battleState.xpGained : 0;
  const gold = battleState ? battleState.goldGained : 0;
  const drops = battleState ? [...battleState.itemsDropped] : [];
  const leveledUp = battleState ? battleState.leveledUp : false;
  battleState = null;
  return { result, xp, gold, drops, leveledUp };
}

function isBattleActive() {
  return battleState !== null;
}

// --- Ações do jogador ---
function playerAttack() {
  if (!battleState || battleState.phase !== 'player_choice') return;
  battleState.phase = 'player_action';
  battleState.hero.defending = false;
  
  let { damage, critical } = dealDamage(battleState.hero, battleState.enemy);
  damage = devDamageDealt(damage);
  battleState.enemy.hp = Math.max(0, battleState.enemy.hp - damage);
  
  let msg = `Você atacou ${battleState.enemy.name} causando ${damage} de dano!`;
  if (critical) msg += ' (CRÍTICO!)';
  if (getIsDevMode()) msg += ' [x3]';
  addBattleLog(msg, 'log-damage');
  
  if (battleState.enemy.hp <= 0) {
    victory();
  } else {
    setTimeout(() => enemyTurn(), 600);
  }
}

function playerSkill(skillIndex) {
  if (!battleState || battleState.phase !== 'player_choice') return;
  const skill = battleState.hero.skills[skillIndex];
  if (!skill) return;
  
  // Inferno: 1× por combate
  if (skill.type === 'attack_inferno' && battleState.infernoUsed) {
    addBattleLog('Inferno já foi usado neste combate!', 'log-info');
    return;
  }
  
  // Calcular custo de MP
  let mpCost;
  if (skill.type === 'attack_inferno') {
    // Inferno: ALL MP
    mpCost = battleState.hero.mp;
  } else if (skill.mpCostPercent) {
    mpCost = Math.max(1, Math.floor(battleState.hero.maxMp * (skill.mpCostPercent / 100)));
  } else {
    mpCost = skill.mpCost || 0;
  }
  
  if (battleState.hero.mp < mpCost) return;
  
  battleState.phase = 'player_action';
  battleState.hero.mp -= mpCost;
  battleState.hero.defending = false;
  
  // --- attack_fire: Fireball (ATK × 1.3, fogo, single) ---
  if (skill.type === 'attack_fire') {
    const { damage, critical } = dealDamage(battleState.hero, battleState.enemy);
    let totalDmg = devDamageDealt(Math.floor(damage * skill.power));
    battleState.enemy.hp = Math.max(0, battleState.enemy.hp - totalDmg);
    let msg = `🔥 Fireball! ${battleState.enemy.name} levou ${totalDmg} de dano!`;
    if (critical) msg += ' (CRÍTICO!)';
    if (getIsDevMode()) msg += ' [x3]';
    addBattleLog(msg, 'log-damage');
  
  // --- heal: Heal (40% HP máx) ---
  } else if (skill.type === 'heal') {
    const heal = Math.floor(battleState.hero.maxHp * skill.power);
    battleState.hero.hp = Math.min(battleState.hero.maxHp, battleState.hero.hp + heal);
    addBattleLog(`💚 Heal! Recuperou ${heal} HP!`, 'log-heal');
  
  // --- attack_physical: Quick Slash (2 hits, ATK × 1.0 cada) ---
  } else if (skill.type === 'attack_physical') {
    let totalDmg = 0;
    for (let i = 0; i < 2; i++) {
      const { damage, critical } = dealDamage(battleState.hero, battleState.enemy);
      let hitDmg = devDamageDealt(Math.floor(damage * skill.power));
      totalDmg += hitDmg;
      let msg = `⚔️ Quick Slash (hit ${i + 1})! ${hitDmg} dano!`;
      if (critical) msg += ' (CRÍTICO!)';
      if (getIsDevMode()) msg += ' [x3]';
      addBattleLog(msg, 'log-damage');
    }
    battleState.enemy.hp = Math.max(0, battleState.enemy.hp - totalDmg);
    addBattleLog(`Quick Slash total: ${totalDmg} de dano!`, 'log-damage');
  
  // --- buff_def: Magic Shield (DEF × 1.5 por 3 turnos) ---
  } else if (skill.type === 'buff_def') {
    const duration = skill.duration || 3;
    battleState.hero.magicShieldTurns = duration;
    battleState.hero.magicShieldMultiplier = skill.power; // 1.5
    addBattleLog(`🛡️ Magic Shield! DEF × ${skill.power} por ${duration} turnos!`, 'log-info');
  
  // --- attack_fire_aoe: FireJavelin (ATK × 1.9, AOE) ---
  } else if (skill.type === 'attack_fire_aoe') {
    const { damage, critical } = dealDamage(battleState.hero, battleState.enemy);
    let totalDmg = devDamageDealt(Math.floor(damage * skill.power));
    battleState.enemy.hp = Math.max(0, battleState.enemy.hp - totalDmg);
    let msg = `🔥 FireJavelin! ${battleState.enemy.name} levou ${totalDmg} de dano!`;
    if (critical) msg += ' (CRÍTICO!)';
    if (getIsDevMode()) msg += ' [x3]';
    addBattleLog(msg, 'log-damage');
  
  // --- drain: Drain (dano ATK × 1.0; cura pelo mesmo valor, cap 50% HP máx) ---
  } else if (skill.type === 'drain') {
    const { damage } = dealDamage(battleState.hero, battleState.enemy);
    let dmgDealt = devDamageDealt(Math.floor(damage * skill.power));
    battleState.enemy.hp = Math.max(0, battleState.enemy.hp - dmgDealt);
    // Cura limitada a 50% do HP máx (também ×3 em dev mode)
    let heal = devDamageDealt(Math.min(dmgDealt, Math.floor(battleState.hero.maxHp * 0.5)));
    battleState.hero.hp = Math.min(battleState.hero.maxHp, battleState.hero.hp + heal);
    let msg = `🟣 Drain! ${battleState.enemy.name} levou ${dmgDealt} de dano! Recuperou ${heal} HP!`;
    if (getIsDevMode()) msg += ' [x3]';
    addBattleLog(msg, 'log-heal');
  
  // --- attack_inferno: Inferno (ALL MP, ATK × 4 × (MP gasto / MP máx), 1×/combate) ---
  } else if (skill.type === 'attack_inferno') {
    const mpGone = mpCost;
    const ratio = mpGone / battleState.hero.maxMp;
    let totalDmg = devDamageDealt(Math.floor(battleState.hero.atk * skill.power * ratio));
    totalDmg = Math.max(1, totalDmg);
    battleState.enemy.hp = Math.max(0, battleState.enemy.hp - totalDmg);
    battleState.infernoUsed = true;
    let msg = `💥 Inferno! ${battleState.enemy.name} levou ${totalDmg} de dano!`;
    if (getIsDevMode()) msg += ' [x3]';
    addBattleLog(msg, 'log-damage');
  
  // --- buff_laststand: Last Stand (4 turnos, previne 1 morte → 1 HP) ---
  } else if (skill.type === 'buff_laststand') {
    const duration = skill.duration || 4;
    battleState.hero.lastStandTurns = duration;
    addBattleLog(`🛡️ Last Stand! Protegido por ${duration} turnos!`, 'log-info');
  }
  
  if (battleState.enemy.hp <= 0) {
    victory();
  } else {
    setTimeout(() => enemyTurn(), 600);
  }
}

function playerUseItem(itemIndex) {
  if (!battleState || battleState.phase !== 'player_choice') return;
  battleState.phase = 'player_action';
  battleState.hero.defending = false;
  setTimeout(() => enemyTurn(), 600);
}

function playerUseItemDirect(item, hero) {
  if (!battleState || battleState.phase !== 'player_choice') return;
  battleState.phase = 'player_action';
  battleState.hero.defending = false;
  
  const itemData = ITEMS[item.itemId];
  if (itemData.type === 'consumable') {
    if (itemData.subtype === 'heal') {
      const heal = calculatePotionHealing(itemData, battleState.hero);
      battleState.hero.hp = Math.min(battleState.hero.maxHp, battleState.hero.hp + heal);
      addBattleLog(`Você usou ${itemData.emoji} ${itemData.name}! Recuperou ${heal} HP!`, 'log-heal');
    } else if (itemData.subtype === 'mana') {
      const restore = calculatePotionHealing(itemData, battleState.hero);
      battleState.hero.mp = Math.min(battleState.hero.maxMp, battleState.hero.mp + restore);
      addBattleLog(`Você usou ${itemData.emoji} ${itemData.name}! Recuperou ${restore} MP!`, 'log-info');
    } else if (itemData.subtype === 'cure') {
      battleState.hero.poisoned = false;
      battleState.hero.poisonTurns = 0;
      addBattleLog(`Você usou ${itemData.emoji} ${itemData.name}! Veneno curado!`, 'log-heal');
    }
    // Remover item do inventário
    const slot = hero.inventory.find(s => s.itemId === item.itemId);
    if (slot) {
      slot.count--;
      if (slot.count <= 0) hero.inventory = hero.inventory.filter(s => s.itemId !== item.itemId);
    }
  }
  
  setTimeout(() => enemyTurn(), 600);
}

function playerFlee() {
  if (!battleState || battleState.phase !== 'player_choice') return;
  
  battleState.phase = 'player_action';
  const fleeMultiplier = battleState.isBoss ? 0.6 : 1.0;
  const chance = Math.min(0.9, 0.5 + (battleState.hero.spd / (battleState.enemy.spd + battleState.hero.spd)) * 0.4) * fleeMultiplier;
  if (Math.random() < chance) {
    addBattleLog('Você fugiu com sucesso!', 'log-info');
    battleState.phase = 'victory';
    battleState.result = 'fled';
  } else {
    addBattleLog('Falha ao fugir!', 'log-damage');
    setTimeout(() => enemyTurn(), 600);
  }
}

function playerDefend() {
  if (!battleState || battleState.phase !== 'player_choice') return;
  battleState.phase = 'player_action';
  battleState.hero.defending = true;
  addBattleLog('Você se defende!', 'log-info');
  setTimeout(() => enemyTurn(), 600);
}

// --- Turno do inimigo ---
function enemyTurn() {
  if (!battleState || battleState.enemy.hp <= 0) return;
  
  battleState.turn++;
  battleState.enemy.defending = false;
  battleState.phase = 'enemy_action';
  
  // Veneno no inimigo
  if (battleState.enemy.poisoned) {
    const poisonDmg = rand(2, 5);
    battleState.enemy.hp = Math.max(0, battleState.enemy.hp - poisonDmg);
    addBattleLog(`${battleState.enemy.name} sofreu ${poisonDmg} de dano por veneno!`, 'log-damage');
    battleState.enemy.poisonTurns--;
    if (battleState.enemy.poisonTurns <= 0) battleState.enemy.poisoned = false;
    if (battleState.enemy.hp <= 0) { victory(); return; }
  }
  
  // Veneno no herói (dano reduzido em dev mode)
  if (battleState.hero.poisoned) {
    let poisonDmg = rand(2, 5);
    poisonDmg = devDamageReceived(poisonDmg);
    battleState.hero.hp = Math.max(0, battleState.hero.hp - poisonDmg);
    addBattleLog(`Você sofreu ${poisonDmg} de dano por veneno!`, 'log-damage');
    battleState.hero.poisonTurns--;
    if (battleState.hero.poisonTurns <= 0) battleState.hero.poisoned = false;
    if (battleState.hero.hp <= 0) { defeat(); return; }
  }
  
  // Mecânica especial do boss (dano reduzido em dev mode)
  if (battleState.isBoss) {
    battleState.enemy.specialTurnCounter++;
    const bossData = BOSSES[battleState.enemy.id];
    if (bossData) {
      applyBossSpecial(bossData, battleState.enemy.specialTurnCounter);
    }
    if (battleState.hero.hp <= 0) { defeat(); return; }
  }
  
  // Escolher ação do inimigo
  const actions = battleState.enemy.skills || [{ name: 'Atacar', type: 'attack', power: 1.0 }];
  const action = actions[rand(0, actions.length - 1)];
  
  if (action.type === 'attack' || action.type === 'poison' || action.type === 'drain') {
    let { damage, critical } = dealDamage(battleState.enemy, battleState.hero);
    damage = Math.floor(damage * (action.power || 1.0));
    
    // Se herói defendendo, reduz dano pela metade
    if (battleState.hero.defending) {
      damage = Math.max(1, Math.floor(damage / 2));
    }
    
    // Magic Shield
    if (battleState.hero.magicShieldTurns > 0) {
      damage = Math.max(1, Math.floor(damage / battleState.hero.magicShieldMultiplier));
    }
    
    // Dev mode: reduzir dano recebido
    damage = devDamageReceived(damage);
    
    // Last Stand: se o dano mataria, salvar com 1 HP e consumir buff
    if (battleState.hero.lastStandTurns > 0 && damage >= battleState.hero.hp) {
      battleState.hero.hp = 1;
      battleState.hero.lastStandTurns = 0;
      addBattleLog('🛡️ Last Stand ativado! Você sobreviveu com 1 HP!', 'log-heal');
      damage = 0;
    } else {
      battleState.hero.hp = Math.max(0, battleState.hero.hp - damage);
    }
    let msg = `${battleState.enemy.name} usou ${action.name}! Você levou ${damage} de dano!`;
    if (critical) msg += ' (CRÍTICO!)';
    addBattleLog(msg, 'log-damage');
    
    // Poison envenena o herói
    if (action.type === 'poison' && !battleState.hero.poisoned && Math.random() < 0.4) {
      battleState.hero.poisoned = true;
      battleState.hero.poisonTurns = rand(2, 4);
      addBattleLog('Você foi envenenado!', 'log-damage');
    }
  } else if (action.type === 'heal') {
    const heal = Math.floor(battleState.enemy.maxHp * (action.power || 0.2));
    battleState.enemy.hp = Math.min(battleState.enemy.maxHp, battleState.enemy.hp + heal);
    addBattleLog(`${battleState.enemy.name} se curou em ${heal} HP!`, 'log-heal');
  } else if (action.type === 'defend') {
    battleState.enemy.defending = true;
    addBattleLog(`${battleState.enemy.name} se defende!`, 'log-info');
  } else if (action.type === 'flee') {
    if (Math.random() < 0.3) {
      addBattleLog(`${battleState.enemy.name} desapareceu!`, 'log-info');
      battleState.phase = 'victory';
      battleState.result = 'enemy_fled';
      return;
    }
  }
  
  if (battleState.hero.hp <= 0) {
    defeat();
    return;
  }
  
  // Voltar para escolha do jogador
  setTimeout(() => {
    battleState.phase = 'player_choice';
    battleState.hero.defending = false;
    if (battleState.hero.magicShieldTurns > 0) {
      battleState.hero.magicShieldTurns--;
      if (battleState.hero.magicShieldTurns <= 0) {
        battleState.hero.magicShieldMultiplier = 1.0;
      }
    }
    if (battleState.hero.lastStandTurns > 0) {
      battleState.hero.lastStandTurns--;
    }
  }, 400);
}

// --- Mecânicas especiais de boss (sem cura) ---
function applyBossSpecial(bossData, turnCounter) {
  if (!bossData.specialMechanic) return;
  
  if (bossData.specialMechanic === 'atk_increase_every_2_turns') {
    if (turnCounter % 2 === 0) {
      battleState.enemy.atk += 2;
      addBattleLog(`${bossData.name} aumentou seu poder de ataque!`, 'log-damage');
    }
  } else if (bossData.specialMechanic === 'fire_damage_over_time') {
    if (turnCounter % 3 === 0) {
      let fireDmg = rand(3, 7);
      fireDmg = devDamageReceived(fireDmg);
      battleState.hero.hp = Math.max(0, battleState.hero.hp - fireDmg);
      addBattleLog(`As brasas do dragão queimam! Você levou ${fireDmg} de dano!`, 'log-damage');
    }
  }
}

// --- Vitória / Derrota ---
function victory() {
  battleState.phase = 'victory';
  battleState.result = 'victory';
  
  const enemy = battleState.enemy;
  const baseXP = Math.floor((enemy.xp || 0) * 2.5);
  const baseGold = rand(enemy.gold[0], enemy.gold[1]);
  
  // Aplicar dificuldade + decay de respawn
  let xpGained = getFinalXP(baseXP, battleState.enemyRespawnCount);
  let goldGained = getFinalGold(baseGold, battleState.enemyRespawnCount);
  
  // Dev mode: multiplicar XP e ouro
  xpGained = devXP(xpGained);
  goldGained = devGold(goldGained);
  
  battleState.xpGained = xpGained;
  battleState.goldGained = goldGained;
  
  let victoryMsg = `Vitória! +${xpGained} XP, +${goldGained} Ouro!`;
  if (getIsDevMode()) victoryMsg += ' [x3]';
  addBattleLog(victoryMsg, 'log-victory');
  
  // Drops
  if (enemy.drops) {
    for (const drop of enemy.drops) {
      if (Math.random() < drop.chance) {
        battleState.itemsDropped.push({
          itemId: drop.itemId,
          count: drop.count || 1
        });
        const itemData = ITEMS[drop.itemId];
        if (itemData) {
          addBattleLog(`Obteve: ${itemData.emoji} ${itemData.name}!`, 'log-info');
        }
      }
    }
  }
}

function defeat() {
  battleState.phase = 'defeat';
  battleState.result = 'defeat';
  addBattleLog('Você foi derrotado...', 'log-damage');
}

// --- Log ---
function addBattleLog(text, className = '') {
  if (!battleState) return;
  battleState.log.push({ text, className });
  if (battleState.log.length > 20) {
    battleState.log = battleState.log.slice(-20);
  }
}

// --- Atualizar HP/MP do herói na batalha (após level up) ---
function syncHeroStats(hero) {
  if (!battleState) return;
  battleState.hero.maxHp = hero.maxHp;
  battleState.hero.maxMp = hero.maxMp;
  battleState.hero.atk = hero.atk;
  battleState.hero.def = hero.def;
  battleState.hero.spd = hero.spd;
  battleState.hero.lck = hero.lck;
}

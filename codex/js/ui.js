import { ITEMS } from "./data/items.js";
import { getStats, xpNeeded } from "./entities.js";
import { hasSave } from "./save.js";
import { inventoryLabel, potionPower } from "./inventory.js";

export function renderHud(app) {
  const hud = app.nodes.hud;
  if (!app.hero) {
    hud.innerHTML = `<h2 class="hud-title">Dungeon Escape</h2><p class="muted">Escolha uma opcao no menu.</p>`;
    return;
  }
  const stats = getStats(app.hero);
  const bonus = equipmentBonuses(app.hero);
  const xpMax = xpNeeded(app.hero.level);
  hud.innerHTML = `
    <h2 class="hud-title">Andar ${app.floor}/4</h2>
    <div class="stat-row"><span>Level</span><strong>${app.hero.level}</strong></div>
    ${bar("HP", app.hero.hp, stats.hpMax, "hp")}
    ${bar("MP", app.hero.mp, stats.mpMax, "mp")}
    ${bar("XP", app.hero.xp, xpMax, "xp")}
    <hr>
    ${statBreakdownRow(app.hero, "HP Max", "hpMax", bonus)}
    ${statBreakdownRow(app.hero, "MP Max", "mpMax", bonus)}
    ${statBreakdownRow(app.hero, "ATK", "atk", bonus)}
    ${statBreakdownRow(app.hero, "DEF", "def", bonus)}
    ${statBreakdownRow(app.hero, "SPD", "spd", bonus)}
    ${statBreakdownRow(app.hero, "LCK", "lck", bonus)}
    <div class="stat-row"><span>Ouro</span><strong>${app.hero.gold}</strong></div>
    <hr>
    <p class="muted">WASD/setas movem. Enter interage. I abre inventario.</p>
  `;
}

export function showTitle(app) {
  const canContinue = hasSave();
  app.nodes.overlay.innerHTML = `
    <div class="screen">
      <h1>Dungeon Escape</h1>
      <p>Explore quatro andares, derrote chefes e escape antes que a dungeon apague seu nome.</p>
      <div class="menu-list">
        <button data-action="new">Novo Jogo</button>
        <button data-action="continue" ${canContinue ? "" : "disabled"}>Continuar</button>
        <button data-action="credits">Creditos</button>
      </div>
    </div>
  `;
}

export function showMessage(app, message) {
  app.message = message;
  app.nodes.log.textContent = message;
}

export function clearOverlay(app) {
  app.nodes.overlay.innerHTML = "";
}

export function showInventory(app) {
  const hero = app.hero;
  const items = hero.inventory.map((entry, index) => {
    const item = ITEMS[entry.id];
    const suffix = item?.type === "equipment" ? "equipar" : item?.type === "consumable" ? "usar" : "chave";
    return `<div class="inventory-entry"><button data-item="${entry.id}"><span>${index + 1}. ${inventoryLabel(entry)} <span class="muted">(${suffix})</span></span><small class="item-desc">${itemDescription(item, hero)}</small></button>${inventorySecondaryAction(hero, entry.id, item)}</div>`;
  }).join("");
  const equipped = Object.entries(hero.equipment)
    .map(([slot, id]) => `<div class="item-row"><span>${slot}</span><strong>${id ? ITEMS[id].name : "-"}</strong></div>`)
    .join("");
  app.nodes.overlay.innerHTML = `
    <div class="screen">
      <h2>Inventario</h2>
      <p class="muted">Clique em um consumivel ou equipamento. Esc fecha.</p>
      <div>${equipped}</div>
      <div class="menu-list">${items || "<p>Inventario vazio.</p>"}</div>
    </div>
  `;
}

function inventorySecondaryAction(hero, id, item) {
  if (item?.type === "key") return "";
  if (Object.values(hero.equipment).includes(id)) return `<button data-unequip="${id}">Desequipar</button>`;
  return `<button data-store="${id}">Enviar ao bau</button>`;
}

function equipmentBonuses(hero) {
  const bonuses = { hpMax: 0, mpMax: 0, atk: 0, def: 0, spd: 0, lck: 0 };
  for (const itemId of Object.values(hero.equipment)) {
    if (!itemId) continue;
    const item = ITEMS[itemId];
    for (const [key, value] of Object.entries(item.stats || {})) {
      bonuses[key] = (bonuses[key] || 0) + value;
    }
  }
  return bonuses;
}

function statBreakdownRow(hero, label, key, bonuses) {
  const base = hero.base[key] || 0;
  const equip = bonuses[key] || 0;
  const sign = equip >= 0 ? "+" : "";
  return `<div class="stat-row"><span>${label}</span><strong>${base} (${sign}${equip}) ${base + equip}</strong></div>`;
}

function itemDescription(item, hero) {
  if (!item) return "";
  if (item.stats) {
    return `${item.rarity === "legendary" ? "Lendario. " : ""}Aumenta ${Object.entries(item.stats).map(([key, value]) => `${statLabel(key)} +${value}`).join(", ")}.`;
  }
  if (item.use?.hp) return `Restaura ${potionPower(hero, "hp")} HP no level atual.`;
  if (item.use?.mp) return `Restaura ${potionPower(hero, "mp")} MP no level atual.`;
  if (item.use?.retreat) return "Retorna ao inicio do andar com 1 HP.";
  if (item.type === "key") return "Item-chave da run.";
  return "Sem efeito direto.";
}

function statLabel(key) {
  return {
    hpMax: "HP Max",
    mpMax: "MP Max",
    atk: "ATK",
    def: "DEF",
    spd: "SPD",
    lck: "LCK"
  }[key] || key;
}

export function showBattle(app) {
  const enemy = app.battle.enemy;
  const hpPct = Math.max(0, Math.min(100, (Math.max(0, enemy.hp) / enemy.hpMax) * 100));
  const hpCount = itemCount(app, "hp_potion");
  const mpCount = itemCount(app, "mp_potion");
  app.nodes.overlay.innerHTML = `
    <div class="battle-ui">
      <div class="battle-card battle-log">${app.battle.log.slice(-5).map((line) => `<div>${line}</div>`).join("")}</div>
      <div class="battle-card">
        <strong>${enemy.name}</strong>
        <div class="enemy-hp-label">Vida</div>
        <div class="enemy-hp"><span style="width:${hpPct}%"></span></div>
        <div class="battle-actions">
          <button data-battle="attack">Atacar</button>
          <button data-battle="skill_menu">Habilidade</button>
          <button data-battle="item_hp" ${hpCount <= 0 ? "disabled" : ""}>${ITEMS.hp_potion.name} (x${hpCount})</button>
          <button data-battle="item_mp" ${mpCount <= 0 ? "disabled" : ""}>${ITEMS.mp_potion.name} (x${mpCount})</button>
          <button data-battle="flee">Fugir</button>
        </div>
      </div>
    </div>
  `;
}

function itemCount(app, id) {
  const entry = app.hero.inventory.find((slot) => slot.id === id);
  return entry ? entry.qty : 0;
}

export function showEnd(app, victory) {
  app.nodes.overlay.innerHTML = `
    <div class="screen">
      <h1>${victory ? "Vitoria" : "Game Over"}</h1>
      <p>${victory ? "O Selador caiu. A luz da saida finalmente toca seu rosto." : "A dungeon reclama mais uma run. O save foi apagado."}</p>
      <p class="muted">Andar alcancado: ${app.floor}. Inimigos derrotados: ${app.runStats.kills}. Ouro: ${app.hero?.gold || 0}.</p>
      <div class="menu-list"><button data-action="new">Nova Run</button></div>
    </div>
  `;
}

function bar(label, value, max, kind) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return `
    <div class="stat-row"><span>${label}</span><strong>${value}/${max}</strong></div>
    <div class="bar ${kind}"><span style="width:${pct}%"></span></div>
  `;
}

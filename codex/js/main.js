import { performBattleAction } from "./battle.js";
import { bindInput, consume, endInputFrame } from "./input.js";
import { renderGame } from "./render.js";
import { createApp } from "./state.js";
import { renderHud, showBattle, showMessage, showTitle } from "./ui.js";

const canvas = document.querySelector("#game-canvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const app = createApp({
  canvas,
  ctx,
  hud: document.querySelector("#hud"),
  overlay: document.querySelector("#overlay"),
  log: document.querySelector("#message-log")
});

bindInput();
wireClicks(app);
showTitle(app);
renderHud(app);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeyboard(app, dt);
  renderGame(ctx, app);
  if (app.mode === "BATTLE") showBattle(app);
  endInputFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function handleKeyboard(app) {
  if (app.mode === "EXPLORATION") {
    if (consume("up")) app.move(0, -1);
    if (consume("down")) app.move(0, 1);
    if (consume("left")) app.move(-1, 0);
    if (consume("right")) app.move(1, 0);
    if (consume("confirm")) app.interact();
    if (consume("inventory")) app.setMode("MENU");
    if (consume("escape")) {
      showMessage(app, "Pausa. Pressione I para inventario ou continue explorando.");
    }
  } else if (app.mode === "MENU") {
    if (consume("escape") || consume("inventory")) app.setMode("EXPLORATION");
    if (consume("slot1")) useInventorySlot(app, 0);
    if (consume("slot2")) useInventorySlot(app, 1);
    if (consume("slot3")) useInventorySlot(app, 2);
    if (consume("slot4")) useInventorySlot(app, 3);
  } else if (app.mode === "BATTLE") {
    if (consume("slot1")) performBattleAction(app, "attack");
    if (consume("slot2")) performBattleAction(app, "skill_menu");
    if (consume("slot3")) performBattleAction(app, "item_hp");
    if (consume("slot4")) performBattleAction(app, "item_mp");
    if (consume("slot5")) performBattleAction(app, "flee");
  }
}

function wireClicks(app) {
  app.nodes.overlay.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    if (action === "new") app.newGame();
    if (action === "continue") app.continueGame();
    if (action === "credits") {
      app.nodes.overlay.innerHTML = `
        <div class="screen">
          <h2>Creditos</h2>
          <p><strong>Dungeon Escape</strong> e um JRPG de browser em HTML, CSS e JavaScript puro.</p>
          <p>Projeto, implementacao e assets procedurais gerados com assistencia de IA pelo modelo GPT-5.5.</p>
          <p>Direcao e curadoria por <a href="https://github.com/fabiomqs" target="_blank" rel="noopener noreferrer">github.com/fabiomqs</a>.</p>
          <p class="muted">Este MVP usa arte pixel procedural em canvas e nao depende de frameworks, backend ou build tools.</p>
          <div class="menu-list"><button data-action="title">Voltar</button></div>
        </div>
      `;
    }
    if (action === "title") showTitle(app);
    const battleAction = button.dataset.battle;
    if (battleAction) performBattleAction(app, battleAction);
    const itemId = button.dataset.item;
    if (itemId) app.useInventoryItem(itemId);
  });
}

function useInventorySlot(app, index) {
  const entry = app.hero.inventory[index];
  if (entry) app.useInventoryItem(entry.id);
}

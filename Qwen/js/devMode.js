// ============================================
// Dev Mode — Internal development tool
// Activated via Ctrl+Alt+D+V on title screen
// ============================================


// --- State ---
var isDevMode = false;
var DEV_SAVE_KEY = 'dungeon_escape_dev_save_v1';

// --- Multiplier constants ---
var XP_MULTIPLIER = 3;
var DAMAGE_DEALT_MULTIPLIER = 3;
var DAMAGE_RECEIVED_DIVISOR = 3;
var GOLD_MULTIPLIER = 3;

// --- Colors ---
var DEV_COLORS = {
  banner: '#9FD020',      // Green bright
  damageDealt: '#9FD020', // Toxic green
  damageReceived: '#E0A020', // Yellow
  critical: '#A8D8E8',    // Ice blue
  flash: 'rgba(159, 208, 32, 0.4)', // Green flash overlay
};

// --- Getters ---
function getIsDevMode() {
  return isDevMode;
}

function getDevSaveKey() {
  return DEV_SAVE_KEY;
}

function setDevMode(enabled) {
  isDevMode = enabled;
  if (enabled) {
    console.log(`[DEV MODE ACTIVE] Loaded at ${new Date().toISOString()}`);
    showDevFlash();
    showDevBanner();
    enableCanvasBorder();
  } else {
    hideDevBanner();
    disableCanvasBorder();
  }
}

// --- Damage/XP/Gold helpers ---
function devDamageDealt(base) {
  if (!isDevMode) return base;
  return Math.max(1, Math.floor(base * DAMAGE_DEALT_MULTIPLIER));
}

function devDamageReceived(base) {
  if (!isDevMode) return base;
  return Math.max(1, Math.ceil(base / DAMAGE_RECEIVED_DIVISOR));
}

function devXP(base) {
  if (!isDevMode) return base;
  return Math.floor(base * XP_MULTIPLIER);
}

function devGold(base) {
  if (!isDevMode) return base;
  return Math.floor(base * GOLD_MULTIPLIER);
}

// --- Visual feedback ---
function showDevFlash() {
  const flash = document.createElement('div');
  flash.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
    background: ${DEV_COLORS.flash}; z-index: 9999; pointer-events: none;
    transition: opacity 0.3s ease-out;
  `;
  document.body.appendChild(flash);
  requestAnimationFrame(() => {
    flash.style.opacity = '0';
    setTimeout(() => flash.remove(), 300);
  });
}

function showDevBanner() {
  // Remove if exists
  hideDevBanner();
  
  const banner = document.createElement('div');
  banner.id = 'dev-mode-banner';
  banner.style.cssText = `
    position: fixed; top: 8px; right: 12px; z-index: 9000;
    color: ${DEV_COLORS.banner}; font-family: 'Press Start 2P', monospace;
    font-size: 10px; text-align: right; pointer-events: none;
    text-shadow: 0 0 8px ${DEV_COLORS.banner};
    line-height: 1.6;
  `;
  banner.innerHTML = `
    <div>[DEV MODE]</div>
    <div style="font-size:8px;opacity:0.7">x3 XP | x3 DMG | /3 DEF</div>
  `;
  document.body.appendChild(banner);
}

function hideDevBanner() {
  const banner = document.getElementById('dev-mode-banner');
  if (banner) banner.remove();
}

function enableCanvasBorder() {
  const canvas = document.getElementById('game-canvas');
  if (canvas) canvas.classList.add('dev-border');
}

function disableCanvasBorder() {
  const canvas = document.getElementById('game-canvas');
  if (canvas) canvas.classList.remove('dev-border');
}

// --- Key combo detection ---
function initDevModeActivation(onActivate) {
  const pressedKeys = new Set();

  window.addEventListener('keydown', (e) => {
    pressedKeys.add(e.key.toLowerCase());

    if (e.ctrlKey && e.altKey && pressedKeys.has('d') && pressedKeys.has('v')) {
      // Only activate on title screen
      const titleScreen = document.getElementById('screen-title');
      if (titleScreen && titleScreen.classList.contains('active')) {
        e.preventDefault();
        onActivate();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    pressedKeys.delete(e.key.toLowerCase());
  });
}

// --- Debug Console ---
var debugConsoleVisible = false;

function initDebugConsole(heroRef, dungeonRef, floorRef) {
  window.addEventListener('keydown', (e) => {
    if (!isDevMode) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.key === 'F1') {
      e.preventDefault();
      debugConsoleVisible = !debugConsoleVisible;
      if (debugConsoleVisible) {
        showDebugConsole();
      } else {
        hideDebugConsole();
      }
    }

    if (e.key === 'F2' && debugConsoleVisible) {
      e.preventDefault();
      exportStateToClipboard();
    }

    if (e.key === 'F3') {
      e.preventDefault();
      // Trigger floor regeneration — handled by main.js
      const event = new CustomEvent('dev-regen-floor');
      window.dispatchEvent(event);
    }
  });
}

function showDebugConsole() {
  hideDebugConsole();

  const console = document.createElement('div');
  console.id = 'dev-debug-console';
  console.style.cssText = `
    position: fixed; bottom: 10px; left: 10px; z-index: 9000;
    background: rgba(0,0,0,0.85); color: #9FD020;
    font-family: 'Press Start 2P', monospace; font-size: 8px;
    padding: 10px; border: 1px solid #9FD020;
    max-width: 360px; line-height: 1.8;
    user-select: text;
  `;
  document.body.appendChild(console);
  updateDebugConsole(console);
}

function hideDebugConsole() {
  const existing = document.getElementById('dev-debug-console');
  if (existing) existing.remove();
}

var lastFpsTime = performance.now();
var frameCount = 0;
var currentFPS = 60;

function updateFPS() {
  frameCount++;
  const now = performance.now();
  if (now - lastFpsTime >= 1000) {
    currentFPS = frameCount;
    frameCount = 0;
    lastFpsTime = now;
  }
}

// Expose FPS tracker for main.js to call
{ updateFPS };

// --- Debug console content update (called from main.js each frame) ---
var debugConsoleUpdateInterval = null;

function startDebugConsoleUpdates(hero, dungeon, floor) {
  if (debugConsoleUpdateInterval) clearInterval(debugConsoleUpdateInterval);
  debugConsoleUpdateInterval = setInterval(() => {
    const console = document.getElementById('dev-debug-console');
    if (!console) return;
    updateDebugConsole(console, hero, dungeon, floor);
  }, 500);
}

function stopDebugConsoleUpdates() {
  if (debugConsoleUpdateInterval) {
    clearInterval(debugConsoleUpdateInterval);
    debugConsoleUpdateInterval = null;
  }
}

function updateDebugConsole(consoleEl, hero, dungeon, floor) {
  if (!hero || !dungeon) return;

  // Count alive enemies by type
  const enemyCounts = {};
  for (const e of dungeon.enemies) {
    if (e.alive) {
      enemyCounts[e.type] = (enemyCounts[e.type] || 0) + 1;
    }
  }
  const totalAlive = Object.values(enemyCounts).reduce((a, b) => a + b, 0);

  const enemySummary = Object.entries(enemyCounts)
    .map(([t, c]) => `${t}:${c}`)
    .join(' ');

  consoleEl.innerHTML = `
    <div style="border-bottom:1px solid #9FD020;margin-bottom:6px;padding-bottom:4px">DEBUG CONSOLE [F1]</div>
    <div>Pos: ${dungeon.heroX}, ${dungeon.heroY}</div>
    <div>Floor: ${floor}</div>
    <div>HP: ${hero.hp}/${hero.maxHp} | MP: ${hero.mp}/${hero.maxMp}</div>
    <div>ATK: ${hero.atk} | DEF: ${hero.def} | SPD: ${hero.spd} | LCK: ${hero.lck}</div>
    <div>XP: ${hero.xp} | Lv: ${hero.level}</div>
    <div>Gold: ${hero.gold}</div>
    <div>Enemies: ${totalAlive} alive ${enemySummary ? '(' + enemySummary + ')' : ''}</div>
    <div>FPS: ${currentFPS}</div>
    <div style="opacity:0.5;margin-top:4px">F2=Export JSON | F3=Regen Floor</div>
  `;
}

function exportStateToClipboard() {
  const console = document.getElementById('dev-debug-console');
  if (!console) return;

  // Read text content for clipboard
  const text = console.innerText;
  navigator.clipboard.writeText(text).then(() => {
    // Brief visual feedback
    console.style.borderColor = '#fff';
    setTimeout(() => { console.style.borderColor = '#9FD020'; }, 300);
  }).catch(() => {
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  });
}

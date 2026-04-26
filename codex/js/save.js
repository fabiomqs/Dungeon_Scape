export const SAVE_KEY = "dungeon_escape_save_v1";

export function hasSave() {
  return Boolean(localStorage.getItem(SAVE_KEY));
}

export function saveGame(app) {
  const payload = {
    hero: app.hero,
    player: app.player,
    floor: app.floor,
    seed: app.seed,
    dungeon: app.dungeon,
    floors: app.floors,
    storage: app.storage,
    stats: app.runStats
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
}

export function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem(SAVE_KEY);
    return null;
  }
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
}

const pressed = new Set();
const once = new Set();

const ALIASES = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  Enter: "confirm",
  Space: "confirm",
  Escape: "escape",
  KeyI: "inventory",
  KeyB: "storage",
  KeyV: "back",
  Digit0: "slot0",
  Digit1: "slot1",
  Digit2: "slot2",
  Digit3: "slot3",
  Digit4: "slot4",
  Digit5: "slot5",
  Digit6: "slot6",
  Digit7: "slot7",
  Digit8: "slot8",
  Digit9: "slot9"
};

export function bindInput() {
  window.addEventListener("keydown", (event) => {
    const action = ALIASES[event.code];
    if (!action) return;
    event.preventDefault();
    if (!pressed.has(action)) once.add(action);
    pressed.add(action);
  });
  window.addEventListener("keyup", (event) => {
    const action = ALIASES[event.code];
    if (!action) return;
    pressed.delete(action);
  });
}

export function consume(action) {
  if (!once.has(action)) return false;
  once.delete(action);
  return true;
}

export function endInputFrame() {
  once.clear();
}

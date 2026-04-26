// ============================================
// Input Handler — Teclado (com Auto-Walk)
// ============================================

var HOLD_THRESHOLD_MS = 500;
var STEP_INTERVAL_MS = 180;

var MOVEMENT_KEYS = ['w', 'arrowup', 's', 'arrowdown', 'a', 'arrowleft', 'd', 'arrowright'];

var KEY_TO_DIR = {
  'w': { x: 0, y: -1 }, 'arrowup': { x: 0, y: -1 },
  's': { x: 0, y: 1 }, 'arrowdown': { x: 0, y: 1 },
  'a': { x: -1, y: 0 }, 'arrowleft': { x: -1, y: 0 },
  'd': { x: 1, y: 0 }, 'arrowright': { x: 1, y: 0 },
};

var InputHandler = class {
  constructor() {
    this.keys = {};
    this.justPressed = {};
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
    
    // Auto-walk state
    this.autoWalkActive = false;
    this.autoWalkDirection = null;  // { x, y }
    this.autoWalkHoldTimer = null;
    this.lastStepTime = 0;
    this.autoWalkCheckCallback = null;
    
    this._init();
  }

  _init() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  _onKeyDown(e) {
    const key = e.key.toLowerCase();
    
    // Track justPressed only on initial press (not autorepeat)
    if (!this.keys[key] && !e.repeat) {
      this.justPressed[key] = true;
    }
    this.keys[key] = true;
    
    // Auto-walk: start hold timer on initial press of movement key
    if (KEY_TO_DIR[key] && !e.repeat) {
      this._startHoldTimer(KEY_TO_DIR[key]);
    }
    
    e.preventDefault();
  }

  _onKeyUp(e) {
    const key = e.key.toLowerCase();
    this.keys[key] = false;
    
    // Stop auto-walk when any movement key is released
    if (KEY_TO_DIR[key]) {
      this._stopAutoWalk();
    }
  }

  _onBlur() {
    if (this.autoWalkActive) {
      this._stopAutoWalk();
    }
  }

  // --- Auto-walk internals ---

  _startHoldTimer(direction) {
    // Cancel existing timer
    this._cancelHoldTimer();
    
    // If already auto-walking in same direction, do nothing
    if (this.autoWalkActive && this.autoWalkDirection?.x === direction.x && this.autoWalkDirection?.y === direction.y) {
      return;
    }
    
    // Start hold timer
    this.autoWalkHoldTimer = setTimeout(() => {
      this.autoWalkActive = true;
      this.autoWalkDirection = direction;
      this.lastStepTime = performance.now();
    }, HOLD_THRESHOLD_MS);
  }

  _cancelHoldTimer() {
    if (this.autoWalkHoldTimer) {
      clearTimeout(this.autoWalkHoldTimer);
      this.autoWalkHoldTimer = null;
    }
  }

  _stopAutoWalk() {
    this._cancelHoldTimer();
    this.autoWalkActive = false;
    this.autoWalkDirection = null;
  }

  // --- Public API ---

  setAutoWalkCheckCallback(callback) {
    this.autoWalkCheckCallback = callback;
  }

  onAutoWalkStop(callback) {
    this._onAutoWalkStop = callback;
  }

  stopAutoWalk() {
    this._stopAutoWalk();
  }

  isAutoWalking() {
    return this.autoWalkActive;
  }

  isDown(key) {
    return !!this.keys[key.toLowerCase()];
  }

  isPressed(key) {
    return !!this.justPressed[key.toLowerCase()];
  }

  /**
   * Called every frame by the game loop.
   * Returns direction to move, or null.
   * Uses performance.now() for consistent timing.
   */
  getDirection() {
    const now = performance.now();
    
    // Auto-walk step check
    if (this.autoWalkActive && this.autoWalkDirection) {
      // Check if enough time has passed since last step
      if (now - this.lastStepTime >= STEP_INTERVAL_MS) {
        // Check stop conditions (callback returns true to continue, or {shouldStop: true, reason} to stop)
        const result = this.autoWalkCheckCallback ? this.autoWalkCheckCallback(this.autoWalkDirection) : true;
        if (result === true) {
          this.lastStepTime = now;
          return this.autoWalkDirection;
        } else if (result === false) {
          this._stopAutoWalk();
        } else if (typeof result === 'object' && result.shouldStop) {
          this._stopAutoWalk();
          // Notify listeners of the stop reason
          if (this._onAutoWalkStop) {
            this._onAutoWalkStop(result.reason, result);
          }
        }
      }
      return null;
    }
    
    // Regular key press
    if (this.isPressed('w') || this.isPressed('arrowup')) return { x: 0, y: -1 };
    if (this.isPressed('s') || this.isPressed('arrowdown')) return { x: 0, y: 1 };
    if (this.isPressed('a') || this.isPressed('arrowleft')) return { x: -1, y: 0 };
    if (this.isPressed('d') || this.isPressed('arrowright')) return { x: 1, y: 0 };
    
    return null;
  }

  isInteract() {
    return this.isPressed(' ') || this.isPressed('enter');
  }

  isInventory() {
    return this.isPressed('i');
  }

  isPause() {
    return this.isPressed('p');
  }

  update() {
    this.justPressed = {};
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this._stopAutoWalk();
  }
}

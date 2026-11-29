// Full PlayStation (DualShock 3/4/DualSense) & Standard Gamepad Controller Manager
export class GamepadManager {
  constructor(onStatusChange) {
    this.onStatusChange = onStatusChange;
    this.connected = false;
    this.activeIndex = null;
    this.name = '';
    this.prevButtons = [];
    this.deadzone = 0.16;

    window.addEventListener('gamepadconnected', (e) => {
      this.connected = true;
      this.activeIndex = e.gamepad.index;
      this.name = e.gamepad.id || 'PlayStation Controller';
      this.prevButtons = e.gamepad.buttons.map((b) => b.pressed);
      if (this.onStatusChange) this.onStatusChange(true, this.getFriendlyName());
    });

    window.addEventListener('gamepaddisconnected', (e) => {
      if (e.gamepad.index === this.activeIndex) {
        this.connected = false;
        this.activeIndex = null;
        this.name = '';
        this.prevButtons = [];
        if (this.onStatusChange) this.onStatusChange(false, '');
      }
    });
  }

  getFriendlyName() {
    const id = (this.name || '').toLowerCase();
    if (id.includes('dualsense') || id.includes('054c') && id.includes('0ce6')) return 'DualSense (PS5)';
    if (id.includes('dualshock') || id.includes('wireless controller') || id.includes('054c') || id.includes('playstation') || id.includes('sony')) {
      return 'ذراع سوني (PlayStation)';
    }
    if (id.includes('xbox') || id.includes('xinput')) return 'ذراع Xbox / PC';
    return 'ذراع تحكم متصل';
  }

  _getPad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    if (this.activeIndex !== null && pads[this.activeIndex]) {
      return pads[this.activeIndex];
    }
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) {
        this.activeIndex = i;
        if (!this.connected) {
          this.connected = true;
          this.name = pads[i].id || 'Controller';
          if (this.onStatusChange) this.onStatusChange(true, this.getFriendlyName());
        }
        return pads[i];
      }
    }
    return null;
  }

  _applyDeadzone(val) {
    if (Math.abs(val) < this.deadzone) return 0;
    const sign = Math.sign(val);
    const norm = (Math.abs(val) - this.deadzone) / (1 - this.deadzone);
    return sign * norm;
  }

  rumble(durationMs = 90, weak = 0.35, strong = 0.6) {
    const pad = this._getPad();
    if (!pad) return;
    try {
      if (pad.vibrationActuator && pad.vibrationActuator.playEffect) {
        pad.vibrationActuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: durationMs,
          weakMagnitude: Math.min(1, weak),
          strongMagnitude: Math.min(1, strong)
        });
      }
    } catch (_) {}
  }

  poll() {
    const pad = this._getPad();
    if (!pad) return null;

    const b = pad.buttons;
    const pressed = (idx) => !!(b[idx] && (b[idx].pressed || b[idx].value > 0.35));
    const justPressed = (idx) => pressed(idx) && !this.prevButtons[idx];

    // Standard PlayStation / W3C Gamepad Axis Layout
    const moveX = this._applyDeadzone(pad.axes[0] || 0);
    const moveY = this._applyDeadzone(pad.axes[1] || 0);
    const rawLookX = this._applyDeadzone(pad.axes[2] || 0);
    const rawLookY = this._applyDeadzone(pad.axes[3] || 0);

    // Quadratic response curve on Right Stick for ultra-precise aiming + fast turning!
    const lookX = Math.sign(rawLookX) * rawLookX * rawLookX;
    const lookY = Math.sign(rawLookY) * rawLookY * rawLookY;

    const state = {
      moveX,
      moveY,
      lookX,
      lookY,
      fire: pressed(7),               // R2
      ads: pressed(6),                // L2
      sprint: pressed(10),            // L3
      jump: justPressed(0),           // Cross (✕)
      crouch: justPressed(1),         // Circle (○)
      reloadOrUse: justPressed(2),    // Square (□)
      swapWeapon: justPressed(3),     // Triangle (△)
      dash: justPressed(4),           // L1
      grenade: justPressed(5),        // R1
      heal: justPressed(12),          // D-Pad Up
      flashlight: justPressed(13),    // D-Pad Down
      dpadLeft: justPressed(14),      // D-Pad Left
      dpadRight: justPressed(15),     // D-Pad Right
      shopToggle: justPressed(9) || justPressed(8) || justPressed(17), // Options / Share / Touchpad
      confirm: justPressed(0),        // Cross (✕) in menus
      back: justPressed(1)            // Circle (○) in menus
    };

    this.prevButtons = b.map((btn) => !!(btn && (btn.pressed || btn.value > 0.35)));
    return state;
  }
}

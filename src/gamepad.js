// GTA V PlayStation Controller Engine (PS3 / PS4 / PS5 / DirectInput USB / Xbox)
// Includes Auto-Calibration & Trigger-Axis Rejection to permanently fix the camera stuck looking up!

const PAD_PREFS_KEY = 'echoes_khartoum_pad_prefs_v3';

export class GamepadManager {
  constructor(onStatusChange) {
    this.onStatusChange = onStatusChange;
    this.connected = false;
    this.activeIndex = null;
    this.name = '';
    this.mapping = '';
    this.prevButtons = [];
    this.prevHat = { up: false, down: false, left: false, right: false };
    this.restAxes = null;
    this.resolvedRightAxes = [2, 3];
    this.isDirectInputSony = false;

    this.prefs = this._loadPrefs();

    window.addEventListener('gamepadconnected', (e) => {
      this._attachPad(e.gamepad);
    });

    window.addEventListener('gamepaddisconnected', (e) => {
      if (e.gamepad.index === this.activeIndex) {
        this.connected = false;
        this.activeIndex = null;
        this.name = '';
        this.restAxes = null;
        this.prevButtons = [];
        if (this.onStatusChange) this.onStatusChange(false, '');
      }
    });
  }

  _loadPrefs() {
    const defaults = {
      triggerMode: 'ps4',   // 'ps4' (L2/R2 Aim/Shoot) | 'ps3' (L1/R1 Aim/Shoot like GTA V PS3)
      axisMode: 'auto',     // 'auto' | '2_3' | '2_5' | '3_4'
      invertY: false,
      aimAssist: true,      // GTA V L2 Lock-On Assist
      sensitivity: 1.0,
      deadzone: 0.2
    };
    try {
      return { ...defaults, ...(JSON.parse(localStorage.getItem(PAD_PREFS_KEY)) || {}) };
    } catch (_) {
      return defaults;
    }
  }

  savePrefs(partial) {
    this.prefs = { ...this.prefs, ...partial };
    try { localStorage.setItem(PAD_PREFS_KEY, JSON.stringify(this.prefs)); } catch (_) {}
    const pad = this._getPad();
    if (pad) this._detectRightStickAxes(pad);
  }

  _attachPad(pad) {
    this.connected = true;
    this.activeIndex = pad.index;
    this.name = pad.id || 'PlayStation Controller';
    this.mapping = pad.mapping || '';
    const idLow = this.name.toLowerCase();
    this.isDirectInputSony =
      this.mapping !== 'standard' &&
      (idLow.includes('054c') || idLow.includes('sony') || idLow.includes('playstation') ||
       idLow.includes('wireless controller') || idLow.includes('dualshock') || idLow.includes('twin usb'));

    this.prevButtons = pad.buttons.map((b) => !!(b && (b.pressed || b.value > 0.45)));
    this.recenter(pad);
    if (this.onStatusChange) this.onStatusChange(true, this.getFriendlyName());
  }

  // Samples resting position of every axis and rejects trigger axes resting at -1 / +1!
  recenter(explicitPad = null) {
    const pad = explicitPad || this._getPad();
    if (!pad) return false;
    this.restAxes = Array.from(pad.axes, (v) => (Number.isFinite(v) ? v : 0));
    this._detectRightStickAxes(pad);
    return true;
  }

  _detectRightStickAxes(pad) {
    if (this.prefs.axisMode === '2_3') { this.resolvedRightAxes = [2, 3]; return; }
    if (this.prefs.axisMode === '2_5') { this.resolvedRightAxes = [2, 5]; return; }
    if (this.prefs.axisMode === '3_4') { this.resolvedRightAxes = [3, 4]; return; }

    const rest = this.restAxes || Array.from(pad.axes);
    const n = pad.axes.length;

    // A true analog stick axis rests near 0.0 (within +/- 0.55).
    // DirectInput L2/R2 triggers rest at -1.0 (or +1.0) — NEVER treat them as camera look!
    const isCenteredStick = (idx) => idx < n && Math.abs(rest[idx] || 0) < 0.55;

    if (pad.mapping === 'standard' && isCenteredStick(2) && isCenteredStick(3)) {
      this.resolvedRightAxes = [2, 3];
      return;
    }

    // Common Sony DirectInput (PS4/PS3/USB) right-stick layouts on Windows:
    // Priority 1: [2, 5] (DualShock 4 DirectInput: axes 3 & 4 are L2/R2 resting at -1.0!)
    // Priority 2: [2, 3] (DualShock 3 / Standard / Generic USB)
    // Priority 3: [3, 4] (Some USB adapters where axis 2 is throttle/trigger)
    const candidates = [[2, 5], [2, 3], [3, 4], [4, 5]];
    for (const [axX, axY] of candidates) {
      if (isCenteredStick(axX) && isCenteredStick(axY)) {
        this.resolvedRightAxes = [axX, axY];
        return;
      }
    }

    // Fallback: pick any two centered axes after 0 & 1
    const centered = [];
    for (let i = 2; i < n; i++) {
      if (isCenteredStick(i)) centered.push(i);
    }
    if (centered.length >= 2) {
      this.resolvedRightAxes = [centered[0], centered[1]];
    } else {
      // Safe fallback: disable broken trigger axis so camera NEVER pins to sky!
      this.resolvedRightAxes = [isCenteredStick(2) ? 2 : -1, isCenteredStick(3) ? 3 : -1];
    }
  }

  getFriendlyName() {
    const id = (this.name || '').toLowerCase();
    if (id.includes('dualsense') || (id.includes('054c') && id.includes('0ce6'))) return 'ذراع سوني PS5';
    if (id.includes('054c') || id.includes('dualshock') || id.includes('wireless controller') || id.includes('playstation') || id.includes('sony')) {
      return 'ذراع سوني (PlayStation)';
    }
    if (id.includes('xbox') || id.includes('xinput')) return 'ذراع Xbox / PC';
    return 'ذراع تحكم متصل';
  }

  _getPad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    if (this.activeIndex !== null && pads[this.activeIndex] && pads[this.activeIndex].connected) {
      return pads[this.activeIndex];
    }
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) {
        this._attachPad(pads[i]);
        return pads[i];
      }
    }
    return null;
  }

  _readStickAxis(pad, idx) {
    if (idx < 0 || idx >= pad.axes.length) return 0;
    const raw = pad.axes[idx] || 0;
    const base = (this.restAxes && idx < this.restAxes.length) ? this.restAxes[idx] : 0;

    // Reject uncentered trigger axes even if manually selected only when obviously pinned
    if (this.prefs.axisMode === 'auto' && Math.abs(base) >= 0.65) return 0;

    const delta = Math.max(-1, Math.min(1, raw - base));
    const dz = this.prefs.deadzone;
    if (Math.abs(delta) < dz) return 0;
    const sign = Math.sign(delta);
    const norm = (Math.abs(delta) - dz) / (1 - dz);
    return sign * Math.min(1, norm);
  }

  _readTriggerAxis(pad, axisIdx) {
    if (axisIdx < 0 || axisIdx >= pad.axes.length || !this.restAxes) return false;
    const base = this.restAxes[axisIdx] || 0;
    if (base < -0.65) {
      // Trigger rests at -1 and moves toward +1 when pressed
      return (pad.axes[axisIdx] || -1) > -0.25;
    }
    return false;
  }

  _readHatSwitch(pad) {
    // DirectInput DS4/PS3 POV Hat on axis 9 (values -1..+1, resting > 1.1 or 3.28)
    const out = { up: false, down: false, left: false, right: false };
    if (pad.mapping === 'standard' || pad.axes.length < 10) return out;
    const h = pad.axes[9];
    if (h === undefined || h > 1.15) return out;
    if (h < -0.85 || h > 0.85) out.up = true;
    else if (h > -0.65 && h < -0.2) out.right = true;
    else if (h > -0.1 && h < 0.3) out.down = true;
    else if (h > 0.45 && h < 0.85) out.left = true;
    return out;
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

  getDebugInfo() {
    const pad = this._getPad();
    if (!pad) return null;
    return {
      name: this.getFriendlyName(),
      mapping: pad.mapping || 'DirectInput',
      rightAxes: this.resolvedRightAxes,
      axes: Array.from(pad.axes, (v) => Number(v.toFixed(2)))
    };
  }

  poll() {
    const pad = this._getPad();
    if (!pad) return null;

    if (!this.restAxes || this.restAxes.length !== pad.axes.length) {
      this.recenter(pad);
    }

    const b = pad.buttons;
    const pressed = (idx) => !!(b[idx] && (b[idx].pressed || b[idx].value > 0.4));
    const justPressed = (idx) => pressed(idx) && !this.prevButtons[idx];

    // Face buttons (handle both Standard W3C AND DirectInput Sony mapping!)
    let btnCross, btnCircle, btnSquare, btnTriangle;
    let jpCross, jpCircle, jpSquare, jpTriangle;
    if (this.isDirectInputSony) {
      // DirectInput Sony (PS3/PS4): 0=Square, 1=Cross, 2=Circle, 3=Triangle
      btnSquare = pressed(0);   jpSquare = justPressed(0);
      btnCross = pressed(1);    jpCross = justPressed(1);
      btnCircle = pressed(2);   jpCircle = justPressed(2);
      btnTriangle = pressed(3); jpTriangle = justPressed(3);
    } else {
      // Standard W3C: 0=Cross, 1=Circle, 2=Square, 3=Triangle
      btnCross = pressed(0);    jpCross = justPressed(0);
      btnCircle = pressed(1);   jpCircle = justPressed(1);
      btnSquare = pressed(2);   jpSquare = justPressed(2);
      btnTriangle = pressed(3); jpTriangle = justPressed(3);
    }

    const l1 = pressed(4),  jpL1 = justPressed(4);
    const r1 = pressed(5),  jpR1 = justPressed(5);
    const l2 = pressed(6) || (this.isDirectInputSony && this._readTriggerAxis(pad, 3));
    const r2 = pressed(7) || (this.isDirectInputSony && this._readTriggerAxis(pad, 4));
    const jpL2 = justPressed(6);
    const jpR2 = justPressed(7);

    // D-Pad (standard buttons 12-15 OR DirectInput Hat axis 9)
    const hat = this._readHatSwitch(pad);
    const dUp    = justPressed(12) || (hat.up && !this.prevHat.up);
    const dDown  = justPressed(13) || (hat.down && !this.prevHat.down);
    const dLeft  = justPressed(14) || (hat.left && !this.prevHat.left);
    const dRight = justPressed(15) || (hat.right && !this.prevHat.right);
    this.prevHat = hat;

    // Sticks
    const moveX = this._readStickAxis(pad, 0);
    const moveY = this._readStickAxis(pad, 1);

    const [rxIdx, ryIdx] = this.resolvedRightAxes;
    const rawLookX = this._readStickAxis(pad, rxIdx);
    const rawLookY = this._readStickAxis(pad, ryIdx);

    // Smooth GTA V style acceleration curve on Right Stick
    const sens = this.prefs.sensitivity;
    const lookX = Math.sign(rawLookX) * (rawLookX * rawLookX * 0.75 + Math.abs(rawLookX) * 0.25) * sens;
    let lookY = Math.sign(rawLookY) * (rawLookY * rawLookY * 0.75 + Math.abs(rawLookY) * 0.25) * sens;
    if (this.prefs.invertY) lookY = -lookY;

    // GTA V Trigger Layout:
    // 'ps4' (Default): L2 Aim, R2 Shoot, L1 Switch Weapon, R1 Tactical Dash
    // 'ps3' (Classic PS3 GTA V): L1 Aim, R1 Shoot, L2 Switch Weapon, R2 Tactical Dash
    const isPS3Mode = this.prefs.triggerMode === 'ps3';
    const adsHeld = isPS3Mode ? l1 : l2;
    const fireHeld = isPS3Mode ? r1 : r2;
    const swapWpn = isPS3Mode ? jpL2 : jpL1;
    const dashBtn = isPS3Mode ? jpR2 : jpR1;

    const out = {
      moveX,
      moveY,
      lookX,
      lookY,
      // GTA V PlayStation Controls
      ads: adsHeld,
      fire: fireHeld,
      sprint: btnCross,             // ✕ (Hold to Sprint — exact GTA V!)
      jump: jpSquare,               // □ (Jump — exact GTA V!)
      reload: jpCircle,             // ○ (Reload — exact GTA V!)
      interact: jpTriangle,         // △ (Interact / Pickup — exact GTA V!)
      swapWeapon: swapWpn,          // L1 (or L2 in PS3 mode) Switch Weapon
      dash: dashBtn,                // R1 (or R2 in PS3 mode) Tactical Dash / Cover Dodge
      crouch: justPressed(10),      // L3 (Click Left Stick = Stealth / Crouch — exact GTA V!)
      centerCam: justPressed(11),   // R3 (Click Right Stick = Recenter Horizon!)
      grenade: dLeft,               // D-Pad Left ⬅ (Throw Grenade — exact GTA V!)
      flashlight: dRight,           // D-Pad Right ➡ (Weapon Flashlight — exact GTA V!)
      heal: dUp,                    // D-Pad Up ⬆ (Medkit)
      dpadDown: dDown,
      dpadLeft: dLeft,
      dpadRight: dRight,
      shopToggle: justPressed(9) || justPressed(8) || justPressed(17), // Options / Start / Touchpad
      confirm: jpCross,             // ✕ Confirm in menus & shop
      back: jpCircle                // ○ Back / Close in menus & shop
    };

    this.prevButtons = b.map((btn) => !!(btn && (btn.pressed || btn.value > 0.4)));
    return out;
  }
}

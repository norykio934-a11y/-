// src/pcControls.js
export class PCControlsManager {
  constructor({
    canvas,
    camera,
    onRotateCamera,
    onAimChange,
    onFireStart,
    onFireEnd,
    onWeaponCycle,
    onInteract,
    onReload,
    onTogglePhone,
    onTogglePause,
    onEchoPulse
  }) {
    this.canvas = canvas;
    this.camera = camera;
    this.callbacks = {
      onRotateCamera,
      onAimChange,
      onFireStart,
      onFireEnd,
      onWeaponCycle,
      onInteract,
      onReload,
      onTogglePhone,
      onTogglePause,
      onEchoPulse
    };

    this.isLocked = false;
    this.isAiming = false;
    this.phoneOpen = false;
    this.sensitivity = 0.0022;
    this.invertY = false;
    this.activeInputMode = 'kbm'; // 'kbm' | 'gamepad' | 'touch'
    this.defaultFov = camera ? camera.fov : 70;
    this.aimFov = 46;

    this._createCrosshair();
    this._bindEvents();
  }

  _createCrosshair() {
    if (document.getElementById('pc-crosshair')) return;
    const ch = document.createElement('div');
    ch.id = 'pc-crosshair';
    ch.style.cssText = `
      position: fixed; top: 50%; left: 50%;
      width: 18px; height: 18px;
      transform: translate(-50%, -50%);
      pointer-events: none; z-index: 900;
      display: none; transition: transform 0.12s ease;
    `;
    ch.innerHTML = `
      <span style="position:absolute;top:8px;left:0;width:6px;height:2px;background:#fff;box-shadow:0 0 4px #000;"></span>
      <span style="position:absolute;top:8px;right:0;width:6px;height:2px;background:#fff;box-shadow:0 0 4px #000;"></span>
      <span style="position:absolute;left:8px;top:0;width:2px;height:6px;background:#fff;box-shadow:0 0 4px #000;"></span>
      <span style="position:absolute;left:8px;bottom:0;width:2px;height:6px;background:#fff;box-shadow:0 0 4px #000;"></span>
      <span style="position:absolute;left:8px;top:8px;width:2px;height:2px;background:#f59e0b;border-radius:50%;"></span>
    `;
    document.body.appendChild(ch);
    this.crosshairEl = ch;
  }

  _setInputMode(mode) {
    if (this.activeInputMode === mode) return;
    this.activeInputMode = mode;
    document.documentElement.dataset.inputMode = mode;
    // تحديث التلميحات التلقائية في الواجهة إذا وُجدت عناصر تحمل data-hint-kbm / data-hint-ps
    document.querySelectorAll('[data-hint-kbm]').forEach((el) => {
      el.textContent = mode === 'gamepad'
        ? (el.dataset.hintPs || el.dataset.hintKbm)
        : el.dataset.hintKbm;
    });
  }

  lockPointer() {
    if (this.phoneOpen || !this.canvas) return;
    if (document.pointerLockElement !== this.canvas && this.canvas.requestPointerLock) {
      this.canvas.requestPointerLock();
    }
  }

  unlockPointer() {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  setPhoneOpen(isOpen) {
    this.phoneOpen = isOpen;
    if (isOpen) {
      this.setAiming(false);
      this.unlockPointer();
    }
  }

  setAiming(state) {
    if (this.isAiming === state) return;
    this.isAiming = state;
    if (this.crosshairEl) {
      this.crosshairEl.style.transform = state
        ? 'translate(-50%, -50%) scale(0.72)'
        : 'translate(-50%, -50%) scale(1)';
    }
    this.callbacks.onAimChange?.(state);
  }

  update(dt = 0.016) {
    // تنعيم انتقال زاوية الرؤية عند التصويب بالماوس
    if (this.camera) {
      const targetFov = this.isAiming ? this.aimFov : this.defaultFov;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 12);
        this.camera.updateProjectionMatrix();
      }
    }
  }

  _bindEvents() {
    // النقر داخل اللعبة يقفل الماوس للالتفات الحر
    this.canvas?.addEventListener('click', () => {
      this._setInputMode('kbm');
      if (!this.phoneOpen && !this.isLocked) {
        this.lockPointer();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === this.canvas;
      if (this.crosshairEl) {
        this.crosshairEl.style.display = this.isLocked && !this.phoneOpen ? 'block' : 'none';
      }
      if (!this.isLocked) {
        this.setAiming(false);
        this.callbacks.onFireEnd?.();
      }
    });

    // تحريك الكاميرا بالماوس
    window.addEventListener('mousemove', (e) => {
      this._setInputMode('kbm');
      if (!this.isLocked || this.phoneOpen) return;
      const dx = e.movementX * this.sensitivity;
      const dy = e.movementY * this.sensitivity * (this.invertY ? -1 : 1);
      this.callbacks.onRotateCamera?.(dx, dy);
    });

    // منع قائمة المتصفح عند التصويب بالزر الأيمن
    this.canvas?.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('mousedown', (e) => {
      if (!this.isLocked || this.phoneOpen) return;
      if (e.button === 0) this.callbacks.onFireStart?.();
      if (e.button === 2) this.setAiming(true);
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.callbacks.onFireEnd?.();
      if (e.button === 2) this.setAiming(false);
    });

    // عجلة الماوس لتبديل السلاح
    window.addEventListener('wheel', (e) => {
      if (!this.isLocked || this.phoneOpen) return;
      this.callbacks.onWeaponCycle?.(e.deltaY > 0 ? 1 : -1);
    }, { passive: true });

    // اختصارات الكيبورد
    window.addEventListener('keydown', (e) => {
      this._setInputMode('kbm');
      if (e.repeat) return;
      switch (e.code) {
        case 'KeyE':
          if (!this.phoneOpen) this.callbacks.onInteract?.();
          break;
        case 'KeyR':
          if (!this.phoneOpen) this.callbacks.onReload?.();
          break;
        case 'KeyP':
        case 'Tab':
          e.preventDefault();
          this.callbacks.onTogglePhone?.();
          break;
        case 'KeyQ':
          if (!this.phoneOpen) this.callbacks.onEchoPulse?.();
          break;
        case 'Escape':
          if (this.phoneOpen) {
            this.callbacks.onTogglePhone?.(false);
          } else {
            this.callbacks.onTogglePause?.();
          }
          break;
      }
    });

    window.addEventListener('gamepadconnected', () => this._setInputMode('gamepad'));
  }
}

export class PCControlsManager {
  constructor({
    canvas,
    isTouchDevice = false,
    isGameplayActive,
    onRotateCameraFallback,
    onWeaponCycle,
    onTogglePhone
  }) {
    this.canvas = canvas;
    this.isTouchDevice = !!isTouchDevice;
    this.isGameplayActive = isGameplayActive || (() => false);
    this.callbacks = {
      onRotateCameraFallback,
      onWeaponCycle,
      onTogglePhone
    };

    this.isLocked = false;
    this.phoneOpen = false;
    this.isDraggingLook = false;
    this._lastDragX = 0;
    this._lastDragY = 0;
    this.activeInputMode = 'kbm';

    this._createHintBanner();
    this._bindEvents();
  }

  _createHintBanner() {
    document.getElementById('pc-lock-hint')?.remove();
    const el = document.createElement('div');
    el.id = 'pc-lock-hint';
    el.style.cssText = `
      position: fixed;
      bottom: 18px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 960;
      background: rgba(10, 15, 28, 0.86);
      color: #f8fafc;
      border: 1px solid rgba(251, 191, 36, 0.55);
      border-radius: 12px;
      padding: 7px 14px;
      font-size: 12px;
      font-weight: 700;
      direction: rtl;
      pointer-events: none;
      display: none;
      white-space: nowrap;
      backdrop-filter: blur(6px);
    `;
    el.textContent = '🖱️ اضغط داخل الشاشة للالتفات والتصويب بالماوس • كليك يمين: منظار • عجلة الماوس: سلاح • N: تلفون • P: منظور';
    document.body.appendChild(el);
    this.hintEl = el;
  }

  setPhoneOpen(isOpen) {
    this.phoneOpen = !!isOpen;
    if (this.phoneOpen && document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
    this._refreshHint();
  }

  _refreshHint() {
    if (!this.hintEl) return;
    const show = !this.isTouchDevice && this.activeInputMode === 'kbm' && this.isGameplayActive() && !this.isLocked && !this.phoneOpen;
    this.hintEl.style.display = show ? 'block' : 'none';
  }

  update() {
    this._refreshHint();
  }

  _bindEvents() {
    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === this.canvas;
      if (this.isLocked) this.isDraggingLook = false;
      this._refreshHint();
    });

    // Mouse-drag fallback when Pointer Lock is blocked by browser or iframe
    this.canvas?.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      this.activeInputMode = 'kbm';
      if (!this.isGameplayActive() || this.phoneOpen) return;
      if (document.pointerLockElement !== this.canvas) {
        try { this.canvas.requestPointerLock?.(); } catch (_) {}
        if (e.button === 0 || e.button === 2) {
          this.isDraggingLook = true;
          this._lastDragX = e.clientX;
          this._lastDragY = e.clientY;
        }
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      this.activeInputMode = 'kbm';
      if (this.isLocked || !this.isDraggingLook || this.phoneOpen || !this.isGameplayActive()) return;
      const dx = (e.clientX - this._lastDragX) * 0.0042;
      const dy = (e.clientY - this._lastDragY) * 0.0042;
      this._lastDragX = e.clientX;
      this._lastDragY = e.clientY;
      this.callbacks.onRotateCameraFallback?.(dx, dy);
    });

    window.addEventListener('pointerup', () => {
      this.isDraggingLook = false;
    });

    // Mouse wheel weapon cycling
    window.addEventListener('wheel', (e) => {
      if (this.phoneOpen || !this.isGameplayActive()) return;
      if (!this.isLocked && e.target !== this.canvas) return;
      this.callbacks.onWeaponCycle?.(e.deltaY > 0 ? 1 : -1);
    }, { passive: true });

    // KeyN toggles Echo Phone; Escape closes phone before pause menu (capture phase)
    window.addEventListener('keydown', (e) => {
      this.activeInputMode = 'kbm';
      if (e.repeat) return;
      if (e.code === 'KeyN' && (this.isGameplayActive() || this.phoneOpen)) {
        e.preventDefault();
        this.callbacks.onTogglePhone?.();
      } else if (e.code === 'Escape' && this.phoneOpen) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.callbacks.onTogglePhone?.(false);
      }
    }, true);

    window.addEventListener('gamepadconnected', () => {
      this.activeInputMode = 'gamepad';
      this._refreshHint();
    });
  }
}

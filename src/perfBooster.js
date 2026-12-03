// src/perfBooster.js
export class PerformanceBooster {
  constructor(renderer, scene) {
    this.renderer = renderer;
    this.scene = scene;
    this.fps = 60;
    this._frames = 0;
    this._lastTime = performance.now();
    this.debugVisible = false;

    this.applySmartGraphicsDefaults();
    this._createDebugOverlay();
  }

  applySmartGraphicsDefaults() {
    if (!this.renderer) return;
    // سقف دقة العرض يمنع استنزاف كرت الشاشة على الشاشات عالية الكثافة
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));

    // تخفيف الظلال عن الأضواء الثانوية وإبقاء ضوء الشمس الرئيسي فقط
    if (this.scene) {
      let mainLightFound = false;
      this.scene.traverse((obj) => {
        if (obj.isLight && obj.castShadow) {
          if (obj.isDirectionalLight && !mainLightFound) {
            mainLightFound = true;
            obj.shadow.mapSize.set(1024, 1024);
          } else {
            obj.castShadow = false;
          }
        }
        // تعطيل تحديث المصفوفات التلقائي للمباني الثابتة
        if (obj.isMesh && obj.userData.isStaticBuilding) {
          obj.matrixAutoUpdate = false;
          obj.updateMatrix();
        }
      });
    }
  }

  _createDebugOverlay() {
    const el = document.createElement('div');
    el.id = 'echoes-perf-hud';
    el.style.cssText = `
      position: fixed; top: 10px; left: 10px; z-index: 1200;
      background: rgba(10, 14, 22, 0.84); color: #34d399;
      font-family: monospace; font-size: 12px; line-height: 1.5;
      padding: 8px 12px; border-radius: 8px; border: 1px solid #1f2937;
      display: none; pointer-events: none;
    `;
    document.body.appendChild(el);
    this.debugEl = el;

    window.addEventListener('keydown', (e) => {
      if (e.code === 'F3') {
        e.preventDefault();
        this.debugVisible = !this.debugVisible;
        this.debugEl.style.display = this.debugVisible ? 'block' : 'none';
      }
    });
  }

  update(playerPosition) {
    this._frames++;
    const now = performance.now();
    if (now - this._lastTime >= 500) {
      this.fps = Math.round((this._frames * 1000) / (now - this._lastTime));
      this._frames = 0;
      this._lastTime = now;

      if (this.debugVisible && this.renderer) {
        const info = this.renderer.info.render;
        const pos = playerPosition
          ? `X:${playerPosition.x.toFixed(1)} Y:${playerPosition.y.toFixed(1)} Z:${playerPosition.z.toFixed(1)}`
          : 'N/A';
        this.debugEl.innerHTML = `
          FPS: <b>${this.fps}</b> | DrawCalls: <b>${info.calls}</b> | Tris: ${info.triangles}<br/>
          POS: ${pos}
        `;
      }
    }
  }
}

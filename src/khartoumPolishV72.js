import * as THREE from 'three';
import { makeArabicSignTexture } from './khartoumRealism.js';

// ==================== V72: KHARTOUM REALISM POLISH (ZERO LAG!) ====================
// 1. Turn Signals (Left / Right / Hazard Flashers) + WebAudio Relay Tick-Tock Sound
// 2. Cockpit Windshield Rain & Haboob Dust Overlay + Animated Wiper Blades
// 3. Vehicle Dust Accumulation + 2 Dedicated Drive-In Khartoum Car Wash Bays (30 CP Bankak)
// 4. Khartoum Camera Photo Mode (Hide HUD + Official Watermark + Instant PNG Download!)

export const KHARTOUM_CAR_WASHES = [
  {
    id: 'cw_alnasr',
    name: 'مغسلة حي النصر — غسيل بالبخار',
    sub: 'تلميع وغسيل فوري • 30 CP عبر بنكك',
    x: 249, z: -66, rotY: -Math.PI / 2
  },
  {
    id: 'cw_souq',
    name: 'مغسلة السوق العربي — وسط الخرطوم',
    sub: 'إزالة غبار الهبوب وتلميع • 30 CP',
    x: 49, z: -38, rotY: -Math.PI / 2
  }
];

export class KhartoumPolishV72 {
  constructor(scene, { renderer, gfx, vehicles, weather, vfx, audio, sudanWorld, physics, callbacks = {} }) {
    this.scene = scene;
    this.renderer = renderer;
    this.gfx = gfx;
    this.vehicles = vehicles;
    this.weather = weather;
    this.vfx = vfx;
    this.audio = audio;
    this.sudanWorld = sudanWorld;
    this.physics = physics;
    this.cb = callbacks;

    this.root = new THREE.Group();
    this.root.name = 'KhartoumCarWashRootV72';
    this.root.userData.noMerge = true;
    this.root.userData.neverCull = true;
    this.root.userData.isDynamicEntity = true;
    this.scene.add(this.root);

    // 1. Turn Signals & Hazard Flashers State
    this.signalMode = 'off'; // 'off' | 'left' | 'right' | 'hazard'
    this._blinkPhase = 0;
    this._blinkLit = false;
    this._autoHazardActive = false;

    // 2. Car Wash Bays & Dust State
    this.washes = [];
    this.nearbyWash = null;
    this._dustColor = new THREE.Color(0xc2a378);
    this._tmpBaseColor = new THREE.Color();
    this._washSprayTimer = 0;
    this._washTargetVeh = null;

    // 3. Cockpit Wiper State
    this._wiperOverlay = null;
    this._wiperVisible = false;

    // 4. Camera Photo Mode State
    this.photoMode = false;
    this._photoUi = null;
    this._savedHiddenEls = [];

    this._injectStyles();
    this._buildWiperOverlay();
    this._buildPhotoModeUI();
    this._buildCarWashes();
  }

  _injectStyles() {
    document.getElementById('v72-polish-styles')?.remove();
    const st = document.createElement('style');
    st.id = 'v72-polish-styles';
    st.textContent = `
      #v72-cockpit-wiper {
        position: fixed; inset: 0; z-index: 15; pointer-events: none; display: none; overflow: hidden;
      }
      .v72-glass-tint {
        position: absolute; inset: 0; opacity: 0; transition: opacity 0.35s;
      }
      .v72-glass-tint.rain {
        background: radial-gradient(circle at 20% 25%, rgba(186,230,253,0.18) 2px, transparent 3px),
                    radial-gradient(circle at 75% 40%, rgba(186,230,253,0.16) 2px, transparent 3px),
                    radial-gradient(circle at 45% 65%, rgba(186,230,253,0.15) 2px, transparent 3px),
                    linear-gradient(180deg, rgba(14, 116, 144, 0.14), rgba(15, 23, 42, 0.08));
        background-size: 90px 90px, 130px 130px, 110px 110px, 100% 100%;
      }
      .v72-glass-tint.dust {
        background: linear-gradient(180deg, rgba(180, 83, 9, 0.24), rgba(217, 119, 6, 0.14));
      }
      .v72-wiper-blade {
        position: absolute; bottom: -8%; width: 7px; height: 62vh;
        background: linear-gradient(90deg, #090d16, #334155, #090d16);
        border-radius: 4px; transform-origin: bottom center;
        opacity: 0.78;
        animation: v72WipeSweep 1.65s ease-in-out infinite alternate;
      }
      .v72-wiper-blade.left { left: 32%; }
      .v72-wiper-blade.right { left: 68%; }
      @keyframes v72WipeSweep {
        0%   { transform: rotate(-52deg); }
        100% { transform: rotate(52deg); }
      }

      .sig-btn {
        min-width: 28px; padding: 3px 7px !important; font-size: 0.7rem !important;
      }
      .sig-btn.lit {
        background: #22c55e !important; color: #052e16 !important;
        box-shadow: 0 0 10px rgba(34, 197, 94, 0.85);
      }
      .sig-btn.lit-haz {
        background: #f59e0b !important; color: #1c1917 !important;
        box-shadow: 0 0 10px rgba(245, 158, 11, 0.9);
      }

      #v72-photo-bar {
        position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%);
        z-index: 1250; display: none; align-items: center; gap: 10px;
        background: rgba(9, 14, 24, 0.9); border: 1.5px solid rgba(250, 204, 21, 0.75);
        border-radius: 999px; padding: 8px 14px; direction: rtl; font-family: inherit;
        box-shadow: 0 12px 32px rgba(0,0,0,0.65);
      }
      #v72-photo-bar button {
        border: none; border-radius: 999px; padding: 8px 16px; cursor: pointer;
        font-family: inherit; font-size: 13px; font-weight: 800;
      }
      #v72-btn-snap { background: #f59e0b; color: #090d16; }
      #v72-btn-exit-photo { background: #1e293b; color: #f8fafc; border: 1px solid #475569 !important; }
      #v72-photo-frame {
        position: fixed; inset: 14px; z-index: 1240; pointer-events: none; display: none;
        border: 1.5px solid rgba(250, 204, 21, 0.35); border-radius: 12px;
      }
      #v72-photo-badge {
        position: absolute; top: 10px; right: 14px;
        background: rgba(9, 14, 24, 0.72); color: #fde047;
        padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 800;
      }
    `;
    document.head.appendChild(st);
  }

  _buildWiperOverlay() {
    document.getElementById('v72-cockpit-wiper')?.remove();
    const wrap = document.createElement('div');
    wrap.id = 'v72-cockpit-wiper';
    wrap.innerHTML = `
      <div class="v72-glass-tint" id="v72-glass-tint"></div>
      <div class="v72-wiper-blade left"></div>
      <div class="v72-wiper-blade right"></div>
    `;
    document.body.appendChild(wrap);
    this._wiperOverlay = wrap;
    this._glassTintEl = wrap.querySelector('#v72-glass-tint');
  }

  _buildPhotoModeUI() {
    document.getElementById('v72-photo-bar')?.remove();
    document.getElementById('v72-photo-frame')?.remove();

    const frame = document.createElement('div');
    frame.id = 'v72-photo-frame';
    frame.innerHTML = `<div id="v72-photo-badge">📷 وضع تصوير الخرطوم — حرّك الكاميرا والتقط صورتك</div>`;
    document.body.appendChild(frame);
    this._photoFrame = frame;

    const bar = document.createElement('div');
    bar.id = 'v72-photo-bar';
    bar.innerHTML = `
      <button type="button" id="v72-btn-snap">📸 التقاط وحفظ الصورة</button>
      <button type="button" id="v72-btn-exit-photo">خروج</button>
    `;
    document.body.appendChild(bar);
    this._photoUi = bar;

    bar.querySelector('#v72-btn-snap').onclick = () => this.capturePhoto();
    bar.querySelector('#v72-btn-exit-photo').onclick = () => this.exitPhotoMode();
  }

  // ==================== 2 DEDICATED DRIVE-IN CAR WASH BAYS ====================
  _buildCarWashes() {
    const padMat = new THREE.MeshLambertMaterial({
      color: 0x334155, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
    const archMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
    const foamMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const poleMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const ringGeo = new THREE.RingGeometry(2.3, 2.85, 22);
    ringGeo.rotateX(-Math.PI / 2);

    for (const cw of KHARTOUM_CAR_WASHES) {
      const g = new THREE.Group();
      g.position.set(cw.x, 0, cw.z);
      g.rotation.y = cw.rotY;
      g.userData.noMerge = true;
      g.userData.neverCull = true;

      // Clean wet concrete pad
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 16), padMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0.025;

      // Wide Drive-Through Wash Arch (8.4m clear opening!)
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.4, 1.2), poleMat); pL.position.set(-4.5, 2.2, 0);
      const pR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.4, 1.2), poleMat); pR.position.set( 4.5, 2.2, 0);
      const top = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.1, 2.2), archMat); top.position.set(0, 4.65, 0);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.16, 2.25), foamMat); strip.position.set(0, 4.15, 0);

      const signTex = makeArabicSignTexture(cw.name, cw.sub, { bg: '#0c4a6e', border: '#38bdf8', w: 512, h: 128 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.75), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
      sign.position.set(0, 4.75, 1.18);

      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false
      }));
      ring.position.set(0, 0.055, 0.5);

      g.add(floor, pL, pR, top, strip, sign, ring);
      g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
      this.root.add(g);

      this.washes.push({ ...cw, mesh: g, ring, pos: new THREE.Vector3(cw.x, 0, cw.z) });
    }
  }

  // ==================== TURN SIGNALS & RELAY TICK-TOCK ====================
  _playRelayTick(high) {
    const ctx = this.audio?.ctx;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(high ? 920 : 680, t);
      g.gain.setValueAtTime(0.045, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
      o.connect(g);
      g.connect(this.audio.master || ctx.destination);
      o.start(t);
      o.stop(t + 0.036);
    } catch (_) {}
  }

  toggleSignal(mode) {
    if (this.signalMode === mode) {
      this.signalMode = 'off';
    } else {
      this.signalMode = mode;
      this._blinkPhase = 0;
      this._blinkLit = true;
      this._playRelayTick(true);
    }
    this._autoHazardActive = false;
    this._syncSignalButtons();
  }

  getSignalVisualState() {
    if (this.signalMode === 'off' || !this._blinkLit) return { left: false, right: false };
    return {
      left: this.signalMode === 'left' || this.signalMode === 'hazard',
      right: this.signalMode === 'right' || this.signalMode === 'hazard'
    };
  }

  _syncSignalButtons() {
    const st = this.getSignalVisualState();
    const isHaz = this.signalMode === 'hazard';
    const bL = document.getElementById('btn-sig-left');
    const bR = document.getElementById('btn-sig-right');
    const bH = document.getElementById('btn-sig-haz');
    const cbH = document.getElementById('cb-sig-haz');
    if (bL) bL.classList.toggle('lit', st.left && !isHaz);
    if (bR) bR.classList.toggle('lit', st.right && !isHaz);
    if (bH) bH.classList.toggle('lit-haz', isHaz && this._blinkLit);
    if (cbH) cbH.classList.toggle('lit-haz', isHaz && this._blinkLit);
  }

  // ==================== CAR WASH ACTION ====================
  washVehicle(veh = null) {
    const v = veh || this.vehicles?.activeVehicle || this.vehicles?.lastDrivenVehicle;
    if (!v) return false;
    const cost = 30;
    const bal = this.cb.getCash ? this.cb.getCash() : 0;
    if (bal >= cost) {
      this.cb.spendCash?.(cost);
      this.sudanWorld?.logTransaction?.('غسيل وتلميع — مغسلة الخرطوم', -cost);
    }
    v.dirt = 0;
    this._applyDirtTint(v);
    this._washSprayTimer = 1.6;
    this._washTargetVeh = v;
    this.audio?.play('perk_drink', { volume: 0.85 });
    this.audio?.play('cash', { volume: 0.72 });
    this.cb.showToast?.('🚿 تمت النظافة والتلميع في مغسلة الخرطوم! عربيتك رجعت جديدة ✨', '#38bdf8');
    return true;
  }

  _applyDirtTint(v) {
    if (!v || !v.paintMat) return;
    const baseHex = typeof v.tuning?.colorHex === 'number' ? v.tuning.colorHex : (v.baseColorHex || 0xe2e6ec);
    const dirtRatio = Math.max(0, Math.min(1, (v.dirt || 0) / 100));
    this._tmpBaseColor.setHex(baseHex);
    if (dirtRatio > 0.04) {
      this._tmpBaseColor.lerp(this._dustColor, dirtRatio * 0.42);
    }
    v.paintMat.color.copy(this._tmpBaseColor);
  }

  // ==================== KHARTOUM CAMERA PHOTO MODE ====================
  enterPhotoMode() {
    if (this.photoMode) return;
    this.photoMode = true;
    this._savedHiddenEls = [];
    const idsToHide = [
      'hud', 'crosshair-wrap', 'touch-controls', 'veh-hud', 'cockpit-mini-bar',
      'drive-touch', 'sudan-ow-banner', 'sudan-vitals-pill', 'echo-phone-trigger',
      'sudan-adhan-banner', 'subtitle-box'
    ];
    for (const id of idsToHide) {
      const el = document.getElementById(id);
      if (el && el.style.display !== 'none') {
        this._savedHiddenEls.push({ el, prev: el.style.display });
        el.style.display = 'none';
      }
    }
    if (this._photoFrame) this._photoFrame.style.display = 'block';
    if (this._photoUi) this._photoUi.style.display = 'flex';
    this.audio?.playClick?.();
  }

  exitPhotoMode() {
    if (!this.photoMode) return;
    this.photoMode = false;
    for (const item of this._savedHiddenEls) {
      item.el.style.display = item.prev;
    }
    this._savedHiddenEls = [];
    if (this._photoFrame) this._photoFrame.style.display = 'none';
    if (this._photoUi) this._photoUi.style.display = 'none';
    this.audio?.playClick?.();
  }

  capturePhoto() {
    try {
      // Force fresh synchronous render right before grabbing the WebGL canvas!
      if (this.gfx?.render) this.gfx.render();
      const glCanvas = this.renderer?.domElement;
      if (!glCanvas) return;

      const out = document.createElement('canvas');
      out.width = glCanvas.width;
      out.height = glCanvas.height;
      const ctx = out.getContext('2d');
      ctx.drawImage(glCanvas, 0, 0);

      // Sleek Official Watermark Banner in bottom corner
      const pad = Math.round(out.width * 0.02);
      const bh = Math.max(46, Math.round(out.height * 0.075));
      const bw = Math.min(out.width - pad * 2, Math.max(300, Math.round(out.width * 0.38)));
      const bx = out.width - bw - pad;
      const by = out.height - bh - pad;

      ctx.fillStyle = 'rgba(7, 11, 20, 0.76)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(bx + bw - 5, by, 5, bh);

      const fsMain = Math.max(15, Math.round(bh * 0.38));
      const fsSub = Math.max(11, Math.round(bh * 0.25));
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fde047';
      ctx.font = `900 ${fsMain}px system-ui, sans-serif`;
      ctx.fillText('الأصداء: الخرطوم 00:00', bx + bw - 14, by + bh * 0.36);

      const pos = this.vehicles?.activeVehicle ? this.vehicles.activeVehicle.mesh.position : this.cb.getPlayerPos?.();
      const distName = (pos && this.physics?.getDistrictName) ? this.physics.getDistrictName(pos.x, pos.z) : 'الخرطوم الكبرى';
      const clk = this.weather?.getFormattedClock ? this.weather.getFormattedClock() : '12:00';
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `700 ${fsSub}px system-ui, sans-serif`;
      ctx.fillText(`${distName}  •  ${clk}`, bx + bw - 14, by + bh * 0.74);

      const dataUrl = out.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `echoes-khartoum-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();

      // Quick shutter sound & white flash
      this.audio?.play('radio_beep', { volume: 0.75, rate: 1.5 });
      this.cb.showToast?.('📸 تم حفظ الصورة بختم الخرطوم في جهازك!', '#4ade80');
      this.exitPhotoMode();
    } catch (_) {
      this.cb.showToast?.('تعذّر حفظ الصورة على هذا المتصفح — يمكنك أخذ لقطة شاشة والواجهة مخفية!', '#fde047');
    }
  }

  // ==================== FRAME UPDATE ====================
  update(dt, elapsed, { active = true, activeVeh = null, cockpitMode = false, nearFuelStation = false, tirhalWaiting = false, focusPos = null } = {}) {
    const fp = focusPos || (activeVeh ? activeVeh.mesh.position : null);
    const cullSq = this._cullDistSq || (105 * 105);
    for (let i = 0; i < this.washes.length; i++) {
      const w = this.washes[i];
      const vis = !fp || (((fp.x - w.pos.x) ** 2 + (fp.z - w.pos.z) ** 2) <= cullSq);
      if (w.mesh.visible !== vis) w.mesh.visible = vis;
      if (vis) w.ring.rotation.z = elapsed * 0.75;
    }

    // Water foam spray effect right after washing
    if (this._washSprayTimer > 0 && this._washTargetVeh && this.vfx?.spawnTireDust) {
      this._washSprayTimer -= dt;
      const p = this._washTargetVeh.mesh.position;
      this.vfx.spawnTireDust(new THREE.Vector3(p.x + (Math.random() - 0.5) * 2.2, 0.9, p.z + (Math.random() - 0.5) * 2.2), 0.9, true);
    }

    if (!active) {
      if (this._wiperVisible) {
        this._wiperVisible = false;
        if (this._wiperOverlay) this._wiperOverlay.style.display = 'none';
      }
      return;
    }

    // 1. Auto-Hazard when parked at Fuel Station or picking up Tirhal passenger
    if (activeVeh) {
      const stopped = Math.abs(activeVeh.speed || 0) < 1.2;
      if ((nearFuelStation || tirhalWaiting) && stopped) {
        if (this.signalMode === 'off') {
          this.signalMode = 'hazard';
          this._autoHazardActive = true;
        }
      } else if (this._autoHazardActive && Math.abs(activeVeh.speed || 0) > 4.0) {
        this.signalMode = 'off';
        this._autoHazardActive = false;
        this._syncSignalButtons();
      }
    } else if (this.signalMode !== 'off') {
      this.signalMode = 'off';
      this._autoHazardActive = false;
      this._syncSignalButtons();
    }

    // Step turn signal blinker cadence (0.42s on / 0.42s off)
    if (this.signalMode !== 'off' && activeVeh) {
      this._blinkPhase += dt;
      if (this._blinkPhase >= 0.42) {
        this._blinkPhase -= 0.42;
        this._blinkLit = !this._blinkLit;
        this._playRelayTick(this._blinkLit);
        this._syncSignalButtons();
      }
    }

    // 2. Cockpit Windshield Wiper & Weather Tint (ONLY inside Cockpit Mode during Rain or Haboob!)
    const rainLvl = this.weather?.rainLevel || 0;
    const haboobLvl = this.weather?.haboobLevel || 0;
    const showWipers = !!(activeVeh && cockpitMode && (rainLvl > 0.25 || haboobLvl > 0.35));
    if (showWipers !== this._wiperVisible) {
      this._wiperVisible = showWipers;
      if (this._wiperOverlay) this._wiperOverlay.style.display = showWipers ? 'block' : 'none';
    }
    if (showWipers && this._glassTintEl) {
      const isRain = rainLvl >= haboobLvl;
      this._glassTintEl.className = 'v72-glass-tint ' + (isRain ? 'rain' : 'dust');
      this._glassTintEl.style.opacity = String(Math.min(0.85, Math.max(rainLvl, haboobLvl)));
    }

    // 3. Vehicle Dust Accumulation & Nearby Car Wash Bay Detection
    if (activeVeh) {
      if (typeof activeVeh.dirt !== 'number') activeVeh.dirt = 0;
      const spd = Math.abs(activeVeh.speed || 0);
      if (rainLvl > 0.3) {
        activeVeh.dirt = Math.max(0, activeVeh.dirt - dt * 3.5 * rainLvl);
      } else if (spd > 1.5) {
        const rate = haboobLvl > 0.25 ? 2.4 : 0.28;
        activeVeh.dirt = Math.min(100, activeVeh.dirt + dt * rate);
      }
      if (Math.floor(elapsed * 2) !== this._lastDirtTick) {
        this._lastDirtTick = Math.floor(elapsed * 2);
        this._applyDirtTint(activeVeh);
      }

      this.nearbyWash = null;
      const vp = activeVeh.mesh.position;
      for (let i = 0; i < this.washes.length; i++) {
        if (Math.hypot(vp.x - this.washes[i].pos.x, vp.z - this.washes[i].pos.z) <= 10.5) {
          this.nearbyWash = this.washes[i];
          break;
        }
      }
    } else {
      this.nearbyWash = null;
    }

    const wBtn1 = document.getElementById('btn-car-wash');
    const wBtn2 = document.getElementById('cb-wash');
    const showWash = !!(this.nearbyWash && activeVeh);
    if (wBtn1) wBtn1.style.display = showWash ? 'inline-block' : 'none';
    if (wBtn2) wBtn2.style.display = showWash ? 'inline-block' : 'none';
  }
}

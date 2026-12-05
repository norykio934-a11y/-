import * as THREE from 'three';

// ==================== V70: KHARTOUM CULTURE PACK ====================
// 1. Al-Nasr Interactive 3D Davori Pitch & 5-Kick Penalty Shootout Mini-Game
// 2. 3 Working 3D Traffic Lights + 3 Speed Radar Cameras + EchoPhone/Bankak Fines (Police RP Exempt!)
// 3. Live Sudanese Traffic & Weather Radio Bulletins

const DAVORI_KEY = 'echoes_khartoum_davori_v70';

const TRAFFIC_LIGHTS = [
  { id: 'tl_nile',  name: 'تقاطع شارع النيل والمنشية', x: 8.8,   z: 16.5,  rotY: Math.PI,     axis: 'z', phaseOffset: 0 },
  { id: 'tl_nasr',  name: 'تقاطع حي النصر والفيحاء',    x: 236.5, z: 16.5,  rotY: Math.PI,     axis: 'z', phaseOffset: 9 },
  { id: 'tl_souq',  name: 'تقاطع السوق العربي',         x: 42.5,  z: -86.0, rotY: Math.PI,     axis: 'z', phaseOffset: 17 }
];

const SPEED_RADARS = [
  { id: 'rad_nile',    name: 'رادار شارع النيل',       x: 9.2,   z: -110, limitKmh: 95 },
  { id: 'rad_airport', name: 'رادار شارع المطار',      x: 68.0,  z: 196,  limitKmh: 105 },
  { id: 'rad_105',     name: 'رادار شارع 105 حي النصر', x: 237.2, z: -48,  limitKmh: 90 }
];

const RADIO_TRAFFIC_TIPS = [
  'نشرة المرور: رادار السرعة في شارع النيل شغّال الآن (الحد الأقصى 95 كم/س) — خفف السرعة!',
  'نشرة الشارع: تحدي الدافوري شغّال العصر في ميدان حي النصر مربع 26 — تعال جرّب تسديداتك!',
  'نشرة السوق: ورشة التعديل أضافت عبارات سودانية ولوحات خرطوم («خ») وإضاءة ليد سفلية للركشات والبوكسات!',
  'نشرة المرور: إشارات تقاطع المنشية والسوق العربي وحي النصر مفعّلة بالكاميرات — احذر قطع الإشارة الحمراء!'
];

export class KhartoumCulturePack {
  constructor(scene, { vehicles, weather, audio, carRadio, sudanWorld, streetLife, echoPhone, callbacks = {} }) {
    this.scene = scene;
    this.vehicles = vehicles;
    this.weather = weather;
    this.audio = audio;
    this.carRadio = carRadio;
    this.sudanWorld = sudanWorld;
    this.streetLife = streetLife;
    this.echoPhone = echoPhone;
    this.cb = callbacks;

    this.root = new THREE.Group();
    this.root.name = 'KhartoumCulturePackRoot';
    this.root.userData.noMerge = true;
    this.root.userData.neverCull = true;
    this.root.userData.isDynamicEntity = true;
    this.scene.add(this.root);

    // Davori Penalty Shootout State (Pitch center is at 164, 0, -46)
    this.pitchCenter = new THREE.Vector3(164, 0, -46);
    this.penaltySpot = new THREE.Vector3(169.5, 0.22, -46);
    this.goalX = 179.4;
    this.davori = {
      active: false,
      kicksLeft: 5,
      goals: 0,
      aim: 0, // -1 left (z-2.3), 0 center, +1 right (z+2.3)
      ballFlying: false,
      flightT: 0,
      flightDur: 0.72,
      startPos: new THREE.Vector3(),
      targetPos: new THREE.Vector3(),
      gkZ: -46,
      gkTargetZ: -46,
      gkDive: 0,
      pendingOutcome: null,
      bestScore: 0,
      totalGoals: 0
    };
    this._loadDavoriStats();

    // Traffic Lights & Speed Radars
    this.trafficLights = [];
    this.radars = [];
    this._fineCooldown = 0;
    this._radioBulletinCd = 55;

    this._buildFlashOverlay();
    this._buildDavoriPitch();
    this._buildDavoriUI();
    this._buildTrafficLights();
    this._buildSpeedRadars();
  }

  _loadDavoriStats() {
    try {
      const raw = localStorage.getItem(DAVORI_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      this.davori.bestScore = Number(d.bestScore) || 0;
      this.davori.totalGoals = Number(d.totalGoals) || 0;
    } catch (_) {}
  }

  _saveDavoriStats() {
    try {
      localStorage.setItem(DAVORI_KEY, JSON.stringify({
        bestScore: this.davori.bestScore,
        totalGoals: this.davori.totalGoals
      }));
    } catch (_) {}
  }

  _buildFlashOverlay() {
    document.getElementById('radar-flash-fx')?.remove();
    const el = document.createElement('div');
    el.id = 'radar-flash-fx';
    el.style.cssText = `
      position: fixed; inset: 0; z-index: 900; pointer-events: none;
      background: rgba(255, 255, 255, 0.85); opacity: 0; transition: opacity 0.24s ease-out;
    `;
    document.body.appendChild(el);
    this._flashEl = el;
  }

  _triggerCameraFlash() {
    if (!this._flashEl) return;
    this._flashEl.style.transition = 'none';
    this._flashEl.style.opacity = '0.88';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this._flashEl.style.transition = 'opacity 0.35s ease-out';
        this._flashEl.style.opacity = '0';
      });
    });
  }

  // ==================== 1. AL-NASR 3D DAVORI PITCH ====================
  _buildDavoriPitch() {
    const g = new THREE.Group();
    g.position.set(164, 0, -46);
    g.userData.noMerge = true;
    g.userData.neverCull = true;

    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const postMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
    const netMat  = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.28, side: THREE.DoubleSide });

    // Touchlines & Center Line
    const addLine = (x, z, w, d) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.045, z);
      g.add(m);
    };
    addLine(0, -11.4, 32, 0.22);
    addLine(0,  11.4, 32, 0.22);
    addLine(-16, 0, 0.22, 23);
    addLine( 16, 0, 0.22, 23);
    addLine(  0, 0, 0.22, 23);
    // East Penalty Box
    addLine(10.5, 0, 0.2, 11);
    addLine(13.25, -5.5, 5.5, 0.2);
    addLine(13.25,  5.5, 5.5, 0.2);

    const circle = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.82, 24), lineMat);
    circle.rotation.x = -Math.PI / 2;
    circle.position.set(0, 0.046, 0);
    g.add(circle);

    // Two 3D Goals (West at x=-15.6, East main goal at x=+15.6)
    const buildGoal = (gx, dir) => {
      const gg = new THREE.Group();
      gg.position.set(gx, 0, 0);
      const pGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8);
      const pL = new THREE.Mesh(pGeo, postMat); pL.position.set(0, 1.25, -3.1);
      const pR = new THREE.Mesh(pGeo, postMat); pR.position.set(0, 1.25,  3.1);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.3, 8), postMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(0, 2.5, 0);

      const backNet = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.5), netMat);
      backNet.rotation.y = Math.PI / 2;
      backNet.position.set(dir * 1.4, 1.25, 0);
      const topNet = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 6.2), netMat);
      topNet.rotation.x = Math.PI / 2;
      topNet.position.set(dir * 0.7, 2.5, 0);
      const sideL = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.5), netMat);
      sideL.position.set(dir * 0.7, 1.25, -3.1);
      const sideR = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.5), netMat);
      sideR.position.set(dir * 0.7, 1.25,  3.1);

      gg.add(pL, pR, bar, backNet, topNet, sideL, sideR);
      g.add(gg);
    };
    buildGoal(-15.5, -1);
    buildGoal( 15.5,  1);

    // Glowing interactive ring around penalty spot (world 169.5, -46 -> local +5.5, 0)
    const pRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 20),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
    );
    pRing.rotation.x = -Math.PI / 2;
    pRing.position.set(5.5, 0.06, 0);
    g.add(pRing);
    this._davoriRing = pRing;

    g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
    this.root.add(g);
    this._davoriGroup = g;

    // 3D Football (world space for smooth parabolic kicks!)
    const ball = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.22, 1),
      new THREE.MeshLambertMaterial({ color: 0xffffff })
    );
    ball.position.copy(this.penaltySpot);
    ball.userData.noMerge = true;
    ball.userData.neverCull = true;
    this.root.add(ball);
    this._ballMesh = ball;

    // 3D Animated Goalkeeper at East Goal (world x=178.9, z=-46)
    const gk = new THREE.Group();
    gk.position.set(178.8, 0, -46);
    gk.rotation.y = -Math.PI / 2;
    const jerseyMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const shortsMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const skinMat   = new THREE.MeshLambertMaterial({ color: 0x6b3f20 });
    const gloveMat  = new THREE.MeshLambertMaterial({ color: 0x22c55e });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.28), jerseyMat); torso.position.y = 1.15;
    const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.35, 0.26), shortsMat); shorts.position.y = 0.65;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.16), skinMat); legL.position.set(-0.14, 0.28, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.16), skinMat); legR.position.set( 0.14, 0.28, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), skinMat); head.position.y = 1.68;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.14), jerseyMat); armL.position.set(-0.38, 1.24, 0); armL.rotation.z = 0.55;
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.14), jerseyMat); armR.position.set( 0.38, 1.24, 0); armR.rotation.z = -0.55;
    const gL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), gloveMat); gL.position.set(-0.55, 1.44, 0);
    const gR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), gloveMat); gR.position.set( 0.55, 1.44, 0);

    gk.add(torso, shorts, legL, legR, head, armL, armR, gL, gR);
    gk.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
    this.root.add(gk);
    this._gkMesh = gk;
  }

  _buildDavoriUI() {
    document.getElementById('davori-hud')?.remove();
    const wrap = document.createElement('div');
    wrap.id = 'davori-hud';
    wrap.style.cssText = `
      position: fixed; bottom: 84px; left: 50%; transform: translateX(-50%);
      z-index: 960; display: none; flex-direction: column; align-items: center; gap: 6px;
      background: rgba(9, 14, 24, 0.92); color: #f8fafc;
      border: 1.5px solid rgba(74, 222, 128, 0.8); border-radius: 16px;
      padding: 10px 14px; direction: rtl; font-family: inherit;
      width: min(330px, 92vw); box-shadow: 0 12px 30px rgba(0,0,0,0.65);
    `;
    wrap.innerHTML = `
      <div style="display:flex;justify-content:space-between;width:100%;align-items:center;font-size:12px;font-weight:800;">
        <span style="color:#4ade80;">⚽ دافوري حي النصر</span>
        <span id="dav-score" style="color:#fde047;">الأهداف: 0 • متبقي: 5</span>
      </div>
      <div style="display:flex;gap:6px;width:100%;">
        <button type="button" data-aim="-1" class="dav-aim" style="flex:1;padding:7px;border-radius:9px;border:1px solid #475569;background:#1e293b;color:#fff;font-weight:800;cursor:pointer;">⬅️ يسار [1]</button>
        <button type="button" data-aim="0"  class="dav-aim" style="flex:1;padding:7px;border-radius:9px;border:1px solid #4ade80;background:#14532d;color:#fff;font-weight:800;cursor:pointer;">⬆️ وسط [2]</button>
        <button type="button" data-aim="1"  class="dav-aim" style="flex:1;padding:7px;border-radius:9px;border:1px solid #475569;background:#1e293b;color:#fff;font-weight:800;cursor:pointer;">➡️ يمين [3]</button>
      </div>
      <div style="display:flex;gap:6px;width:100%;">
        <button type="button" id="dav-shoot" style="flex:2;padding:9px;border-radius:10px;border:none;background:#16a34a;color:#fff;font-weight:900;font-size:13px;cursor:pointer;">⚽ شوت الكورة! [Space]</button>
        <button type="button" id="dav-quit" style="flex:1;padding:9px;border-radius:10px;border:1px solid #475569;background:#334155;color:#e2e8f0;font-weight:700;font-size:12px;cursor:pointer;">خروج</button>
      </div>
    `;
    document.body.appendChild(wrap);
    this._davoriEl = wrap;

    wrap.querySelectorAll('.dav-aim').forEach((btn) => {
      btn.onclick = () => this.setDavoriAim(Number(btn.dataset.aim));
    });
    wrap.querySelector('#dav-shoot').onclick = () => this.shootPenalty();
    wrap.querySelector('#dav-quit').onclick = () => this.stopDavori();
  }

  setDavoriAim(dir) {
    this.davori.aim = Math.max(-1, Math.min(1, dir));
    if (!this._davoriEl) return;
    this._davoriEl.querySelectorAll('.dav-aim').forEach((b) => {
      const sel = Number(b.dataset.aim) === this.davori.aim;
      b.style.background = sel ? '#14532d' : '#1e293b';
      b.style.borderColor = sel ? '#4ade80' : '#475569';
    });
  }

  startDavori() {
    this.davori.active = true;
    this.davori.kicksLeft = 5;
    this.davori.goals = 0;
    this.davori.ballFlying = false;
    this.davori.gkDive = 0;
    this.setDavoriAim(0);
    this._ballMesh.position.copy(this.penaltySpot);
    this._gkMesh.position.set(178.8, 0, -46);
    this._gkMesh.rotation.z = 0;
    this._updateDavoriHud();
    if (this._davoriEl) this._davoriEl.style.display = 'flex';
    this.audio?.play('radio_beep', { volume: 0.7 });
    this.cb.showSub?.('⚽ تحدي الدافوري — حي النصر', 'اختر الزاوية (يسار / وسط / يمين) واضغط «شوت الكورة»! كل هدف = +50 CP، و4 أهداف أو أكثر تمنحك كأس الحي (+180 CP)!', 5200, false);
  }

  stopDavori() {
    this.davori.active = false;
    this.davori.ballFlying = false;
    this._ballMesh.position.copy(this.penaltySpot);
    this._gkMesh.rotation.z = 0;
    if (this._davoriEl) this._davoriEl.style.display = 'none';
  }

  _updateDavoriHud() {
    const sc = this._davoriEl?.querySelector('#dav-score');
    if (sc) sc.textContent = `الأهداف: ${this.davori.goals}/5 • متبقي: ${this.davori.kicksLeft}`;
  }

  shootPenalty() {
    const d = this.davori;
    if (!d.active || d.ballFlying || d.kicksLeft <= 0) return;

    d.kicksLeft--;
    d.ballFlying = true;
    d.flightT = 0;
    d.startPos.copy(this.penaltySpot);

    // Goalkeeper guesses a zone (-1, 0, +1)
    const gkChoice = [-1, 0, 1][Math.floor(Math.random() * 3)];
    const isSaved = (gkChoice === d.aim && Math.random() < 0.72);
    const targetZ = -46 + d.aim * 2.25;
    const targetY = isSaved ? 1.15 : (0.55 + Math.random() * 1.45);
    d.targetPos.set(isSaved ? 178.6 : 180.3, targetY, targetZ);
    d.gkTargetZ = -46 + gkChoice * 2.15;
    d.gkDive = gkChoice;
    d.pendingOutcome = isSaved ? 'saved' : 'goal';

    this.audio?.play('hit', { volume: 0.9, rate: 0.78 });
    this._updateDavoriHud();
  }

  handleKeyDown(code) {
    if (!this.davori.active) return false;
    if (code === 'Digit1') { this.setDavoriAim(-1); return true; }
    if (code === 'Digit2') { this.setDavoriAim(0); return true; }
    if (code === 'Digit3') { this.setDavoriAim(1); return true; }
    if (code === 'Space') { this.shootPenalty(); return true; }
    if (code === 'Escape') { this.stopDavori(); return true; }
    return false;
  }

  handleGamepad(pad) {
    if (!this.davori.active || !pad) return false;
    if (pad.back) { this.stopDavori(); return true; }
    if (pad.dpadLeft || pad.moveX < -0.55) this.setDavoriAim(-1);
    else if (pad.dpadRight || pad.moveX > 0.55) this.setDavoriAim(1);
    else if (pad.dpadUp || pad.dpadDown) this.setDavoriAim(0);
    if (pad.confirm || pad.jump || pad.fire) {
      this.shootPenalty();
    }
    return true;
  }

  // ==================== 2. 3D TRAFFIC LIGHTS & SPEED RADARS ====================
  _buildTrafficLights() {
    const poleMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const boxMat  = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.16, 6.2, 6);
    const armGeo  = new THREE.BoxGeometry(5.6, 0.18, 0.18);
    const housingGeo = new THREE.BoxGeometry(0.45, 1.28, 0.35);
    const bulbGeo = new THREE.SphereGeometry(0.13, 8, 6);

    for (const tl of TRAFFIC_LIGHTS) {
      const g = new THREE.Group();
      g.position.set(tl.x, 0, tl.z);
      g.rotation.y = tl.rotY;
      g.userData.noMerge = true;
      g.userData.neverCull = true;

      const pole = new THREE.Mesh(poleGeo, poleMat); pole.position.set(0, 3.1, 0);
      const arm  = new THREE.Mesh(armGeo, poleMat);  arm.position.set(-2.6, 5.9, 0);
      const box  = new THREE.Mesh(housingGeo, boxMat); box.position.set(-4.2, 5.5, 0);

      const redMat = new THREE.MeshBasicMaterial({ color: 0x3f0a0a });
      const yelMat = new THREE.MeshBasicMaterial({ color: 0x423005 });
      const grnMat = new THREE.MeshBasicMaterial({ color: 0x052e16 });

      const rBulb = new THREE.Mesh(bulbGeo, redMat); rBulb.position.set(-4.2, 5.88, 0.18);
      const yBulb = new THREE.Mesh(bulbGeo, yelMat); yBulb.position.set(-4.2, 5.50, 0.18);
      const gBulb = new THREE.Mesh(bulbGeo, grnMat); gBulb.position.set(-4.2, 5.12, 0.18);

      // Rear-facing bulbs too so drivers from both directions see the signal!
      const rBulb2 = new THREE.Mesh(bulbGeo, redMat); rBulb2.position.set(-4.2, 5.88, -0.18);
      const yBulb2 = new THREE.Mesh(bulbGeo, yelMat); yBulb2.position.set(-4.2, 5.50, -0.18);
      const gBulb2 = new THREE.Mesh(bulbGeo, grnMat); gBulb2.position.set(-4.2, 5.12, -0.18);

      g.add(pole, arm, box, rBulb, yBulb, gBulb, rBulb2, yBulb2, gBulb2);
      g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
      this.root.add(g);

      this.trafficLights.push({
        ...tl,
        mesh: g,
        redMat, yelMat, grnMat,
        state: 'green',
        checkX: tl.x - 8.2,
        checkZ: tl.z
      });
    }
  }

  _buildSpeedRadars() {
    const poleMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
    const camMat  = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    const poleGeo = new THREE.CylinderGeometry(0.11, 0.13, 3.6, 6);
    const camGeo  = new THREE.BoxGeometry(0.55, 0.72, 0.45);
    const lensGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.12, 8);
    lensGeo.rotateX(Math.PI / 2);

    for (const r of SPEED_RADARS) {
      const g = new THREE.Group();
      g.position.set(r.x, 0, r.z);
      g.userData.noMerge = true;
      g.userData.neverCull = true;

      const pole = new THREE.Mesh(poleGeo, poleMat); pole.position.y = 1.8;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.45, 6), stripeMat); stripe.position.y = 2.6;
      const box = new THREE.Mesh(camGeo, camMat); box.position.set(0, 3.75, 0);
      const lens = new THREE.Mesh(lensGeo, lensMat); lens.position.set(0, 3.82, 0.24);

      g.add(pole, stripe, box, lens);
      g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
      this.root.add(g);

      this.radars.push({ ...r, mesh: g, cd: 0 });
    }
  }

  _issueTrafficFine(reason, _amount, placeName) {
    // V72: ZERO cash fines & ZERO annoying police tickets — cool speed camera flash readout only!
    this._fineCooldown = 18;
    this._triggerCameraFlash();
    this.audio?.play('radio_beep', { volume: 0.45, rate: 1.35 });
    this.cb.showToast?.(`📸 ${placeName}: ${reason} (تسجيل سرعة بدون خصم قروش)`, '#bae6fd');
  }

  // ==================== INTERACTIONS ====================
  findNearbyAction(playerPos) {
    if (!playerPos || this.davori.active) return null;
    if (Math.hypot(playerPos.x - this.penaltySpot.x, playerPos.z - this.penaltySpot.z) < 4.5) {
      return {
        type: 'davori_start',
        label: `⚽ بدء تحدي الدافوري — حي النصر (أعلى نتيجة: ${this.davori.bestScore}/5)`
      };
    }
    return null;
  }

  handleInteract(act) {
    if (!act) return false;
    if (act.type === 'davori_start') {
      this.startDavori();
      return true;
    }
    return false;
  }

  // ==================== FRAME UPDATE ====================
  update(dt, elapsed, focusPos, { active = true, activeVeh = null, kmh = 0 } = {}) {
    if (!active || !focusPos) {
      if (this.davori.active) this.stopDavori();
      return;
    }

    if (this._fineCooldown > 0) this._fineCooldown -= dt;
    // V78 Distance-Cull Davori Pitch, Traffic Lights & Radars (saves 75+ Draw Calls!)
    const cpCullSq = this._cullDistSq || (105 * 105);
    const davVis = this.davori.active || (((focusPos.x - 164) ** 2 + (focusPos.z + 46) ** 2) <= cpCullSq);
    if (this._davoriGroup && this._davoriGroup.visible !== davVis) this._davoriGroup.visible = davVis;
    if (this._ballMesh && this._ballMesh.visible !== davVis) this._ballMesh.visible = davVis;
    if (this._gkMesh && this._gkMesh.visible !== davVis) this._gkMesh.visible = davVis;
    if (davVis && this._davoriRing) this._davoriRing.rotation.z = elapsed * 0.8;

    // 1. Update Davori Penalty Mini-game
    if (this.davori.active) {
      // Auto-close if player walks far away or enters a vehicle
      if (activeVeh || Math.hypot(focusPos.x - this.penaltySpot.x, focusPos.z - this.penaltySpot.z) > 18) {
        this.stopDavori();
      } else {
        const d = this.davori;
        if (d.ballFlying) {
          d.flightT += dt;
          const p = Math.min(1, d.flightT / d.flightDur);
          this._ballMesh.position.lerpVectors(d.startPos, d.targetPos, p);
          this._ballMesh.position.y += Math.sin(p * Math.PI) * 1.45;
          this._ballMesh.rotation.x += dt * 14;
          this._ballMesh.rotation.z += dt * 9;

          // Goalkeeper dives toward guessed side
          this._gkMesh.position.z = THREE.MathUtils.lerp(this._gkMesh.position.z, d.gkTargetZ, Math.min(1, dt * 8));
          this._gkMesh.rotation.z = THREE.MathUtils.lerp(this._gkMesh.rotation.z, -d.gkDive * 0.85, Math.min(1, dt * 9));

          if (p >= 1) {
            d.ballFlying = false;
            if (d.pendingOutcome === 'goal') {
              d.goals++;
              d.totalGoals++;
              this.audio?.play('mission_complete', { volume: 0.8 });
              this.cb.addCash?.(50, '⚽ قوووول عالمي في الدافوري!');
              this.sudanWorld?.logTransaction?.('هدف في دافوري حي النصر', 50);
            } else {
              this.audio?.play('crash', { volume: 0.45, rate: 1.4 });
              this.cb.showToast?.('🧤 الحارس صدّاها! جرّب زاوية تانية!', '#fbbf24');
            }
            this._updateDavoriHud();

            if (d.kicksLeft <= 0) {
              const wonCup = d.goals >= 4;
              if (d.goals > d.bestScore) d.bestScore = d.goals;
              this._saveDavoriStats();
              if (wonCup) {
                this.cb.addCash?.(180, '🏆 بطل دافوري حي النصر!');
                this.sudanWorld?.logTransaction?.('جائزة بطولة دافوري حي النصر', 180);
                this.cb.showSub?.('🏆 بطل دافوري حي النصر!', `سجّلت ${d.goals} من 5 أهداف! كسبت جائزة الحي (+180 CP) وسط تصفيق الشباب!`, 5800, false);
              } else {
                this.cb.showToast?.(`⚽ انتهت الجولة: ${d.goals}/5 أهداف (أفضل نتيجة: ${d.bestScore}/5)`, '#86efac');
              }
              setTimeout(() => this.stopDavori(), 900);
            } else {
              setTimeout(() => {
                if (this.davori.active && !this.davori.ballFlying) {
                  this._ballMesh.position.copy(this.penaltySpot);
                  this._gkMesh.rotation.z = 0;
                }
              }, 650);
            }
          }
        } else {
          // Idle goalkeeper bouncing ready on the line
          this._gkMesh.position.z = -46 + Math.sin(elapsed * 2.6) * 1.65;
          this._gkMesh.rotation.z = THREE.MathUtils.lerp(this._gkMesh.rotation.z, 0, Math.min(1, dt * 8));
        }
      }
    } else {
      this._gkMesh.position.z = -46 + Math.sin(elapsed * 1.4) * 1.1;
    }

    // 2. Update 3D Traffic Lights (27s cycle: 14s Green, 3s Yellow, 10s Red)
    const cycle = 27.0;
    for (let i = 0; i < this.trafficLights.length; i++) {
      const tl = this.trafficLights[i];
      const tlVis = ((focusPos.x - tl.x) ** 2 + (focusPos.z - tl.z) ** 2) <= cpCullSq;
      if (tl.mesh.visible !== tlVis) tl.mesh.visible = tlVis;
      if (!tlVis) continue;
      const t = (elapsed + tl.phaseOffset) % cycle;
      const st = t < 14 ? 'green' : (t < 17 ? 'yellow' : 'red');
      if (st !== tl.state) {
        tl.state = st;
        tl.redMat.color.setHex(st === 'red' ? 0xff2222 : 0x3f0a0a);
        tl.yelMat.color.setHex(st === 'yellow' ? 0xfacc15 : 0x423005);
        tl.grnMat.color.setHex(st === 'green' ? 0x22c55e : 0x052e16);
      }

      // V72: Traffic lights glow realistically without deducting any fines!
    }

    // 3. Distance-Cull & Check Speed Radar Cameras!
    for (let i = 0; i < this.radars.length; i++) {
      const r = this.radars[i];
      const rVis = ((focusPos.x - r.x) ** 2 + (focusPos.z - r.z) ** 2) <= cpCullSq;
      if (r.mesh.visible !== rVis) r.mesh.visible = rVis;
      if (r.cd > 0) r.cd -= dt;
      if (activeVeh && rVis && r.cd <= 0 && this._fineCooldown <= 0 && kmh > r.limitKmh) {
        const vp = activeVeh.mesh.position;
        if (Math.hypot(vp.x - r.x, vp.z - r.z) < 12.5) {
          r.cd = 30;
          this._issueTrafficFine(`تجاوز السرعة (${kmh} كم/س)`, 85, r.name);
        }
      }
    }

    // 4. Live Sudanese Traffic & Weather Radio Bulletins (while driving with radio ON and no Adhan playing)
    if (activeVeh && this.carRadio?.playing && !this.streetLife?.adhanPlaying) {
      this._radioBulletinCd -= dt;
      if (this._radioBulletinCd <= 0) {
        this._radioBulletinCd = 78 + Math.random() * 28;
        let msg = RADIO_TRAFFIC_TIPS[Math.floor(Math.random() * RADIO_TRAFFIC_TIPS.length)];
        if (this.weather?.mode === 'haboob') {
          msg = 'عاجل من إذاعة الخرطوم: عاصفة هبوب رملي نشطة الآن! خفّف السرعة وشغّل الكشافات!';
        } else if (this.weather?.mode === 'storm') {
          msg = 'نشرة الطقس: أمطار غزيرة على شارع النيل والكباري — احذر الانزلاق أثناء الفرملة!';
        }
        this.cb.showSub?.('📻 نشرة مرور وطقس الخرطوم', msg, 5400, false);
      }
    }
  }
}

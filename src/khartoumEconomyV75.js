import * as THREE from 'three';
import { makeArabicSignTexture } from './khartoumRealism.js';

// ==================== V75: KHARTOUM LAUNCH EDITION ====================
// 1. Sudanese Car Dealership & Fleet Progression (دلالة ومعرض سيارات الخرطوم — 2 Open-Air 3D Showrooms + Phone App)
// 2. Sudanese Commuter Bus Route System (خط المواصلات السوداني بحافلة ناغويا والهايس — 2 Multi-Stop Lines + 3D Waving Commuters)
// 3. First-60-Seconds New Player Quick-Guide Card (shown once per device, supports Touch, Keyboard & PlayStation!)

const OWNED_CARS_KEY = 'echoes_khartoum_owned_cars_v75';
const WELCOME_SEEN_KEY = 'echoes_khartoum_welcome_seen_v75';

export const DEALERSHIP_CATALOG = [
  {
    kind: 'raksha',
    ico: '🛺',
    name: 'ركشة باجاج سودانية',
    price: 0,
    perk: 'مركبتك الأولى مجاناً • اقتصادية في البنزين'
  },
  {
    kind: 'taxi',
    ico: '🚕',
    name: 'تاكسي كورولا الخرطوم',
    price: 650,
    perk: '+20% أرباح ترحال + استدعاء مجاني في أي مكان'
  },
  {
    kind: 'bus',
    ico: '🚌',
    name: 'حافلة مواصلات ناغويا / هايس',
    price: 1100,
    perk: '+30% أرباح خط المواصلات + استدعاء فوري'
  },
  {
    kind: 'hilux',
    ico: '🛻',
    name: 'بوكس هايلوكس 1983 (4x4)',
    price: 1800,
    perk: 'سرعة +15% + صدام قوي + استدعاء فوري'
  },
  {
    kind: 'cruiser',
    ico: '🚙',
    name: 'لاندكروزر V8 مدرّع',
    price: 3200,
    perk: 'هيبة الخرطوم + قوة تحمل مضاعفة + استدعاء فوري'
  },
  {
    kind: 'gt',
    ico: '🏎️',
    name: 'سيارة سباق GT الخرطوم',
    price: 4800,
    perk: 'أسرع سيارة في العاصمة + تيربو مفتوح'
  }
];

export const SHOWROOM_LOCATIONS = [
  {
    id: 'dl_alnasr',
    name: 'دلالة ومعرض حي النصر للسيارات',
    sub: 'بيع وشراء وتقسيط عبر بنكك • مفتوح 24 ساعة',
    x: 254, z: -12, rotY: -Math.PI / 2
  },
  {
    id: 'dl_africa',
    name: 'معرض ودلالة شارع أفريقيا والرياض',
    sub: 'بوكس 83 • كورولا • ناغويا • لاندكروزر',
    x: -28, z: 128, rotY: Math.PI / 2
  }
];

export const BUS_ROUTES = [
  {
    id: 'line_nasr_saha',
    name: 'خط 1: حي النصر ⇄ السوق العربي ⇄ الساحة الخضراء',
    short: 'حي النصر ← السوق ← الساحة',
    bonusCp: 450,
    stops: [
      { name: 'موقف حي النصر — شارع 105',    x: 228, z:  22, fare: 140, callout: '«حي النصر.. المنشية.. السوق العربي سيدة! اركب يا زول طوالي!»' },
      { name: 'مدخل كبري المنشية — الفيحاء',  x: 168, z:   9, fare: 150, callout: '«الفيحاء.. الكبري فاضي.. جاكسون والجامعة! فاضل نفرين بس!»' },
      { name: 'موقف جاكسون — السوق العربي',   x:  34, z: -64, fare: 180, callout: '«السوق العربي.. جاكسون.. انزل يا خال وافتح الباب للركاب!»' },
      { name: 'كورنيش النيل — جامعة الخرطوم', x:   0, z:  46, fare: 160, callout: '«جامعة الخرطوم.. شارع النيل.. الساحة الخضراء آخر محطة!»' },
      { name: 'الساحة الخضراء — شارع أفريقيا', x:  0, z: 236, fare: 200, callout: '«وصلنا الساحة الخضراء بالسلامة! حمداً لله على السلامة يا جماعة!»' }
    ]
  },
  {
    id: 'line_bahri_airport',
    name: 'خط 2: بحري كوبر ⇄ سوق ستة ⇄ المطار ⇄ السوق العربي',
    short: 'بحري ← سوق ستة ← المطار',
    bonusCp: 520,
    stops: [
      { name: 'موقف كوبر — الخرطوم بحري',     x: 202, z: -162, fare: 150, callout: '«بحري.. كوبر.. سوق ستة الحاج يوسف! سريع يا شباب!»' },
      { name: 'تقاطع سوق ستة الحاج يوسف',     x: 228, z:  -78, fare: 165, callout: '«سوق ستة.. حي النصر.. شارع واحد يا طيب!»' },
      { name: 'موقف حي النصر — شارع 105',     x: 228, z:   22, fare: 170, callout: '«حي النصر.. مطار الخرطوم الدولي.. اركب سريع!»' },
      { name: 'مطار الخرطوم الدولي',           x:  56, z:  206, fare: 190, callout: '«مطار الخرطوم.. صالة الوصول.. فاضل محطة السوق العربي!»' },
      { name: 'موقف جاكسون — السوق العربي',   x:  34, z:  -64, fare: 210, callout: '«موقف جاكسون السوق العربي — اكتمل خط بحري والمطار بنجاح!»' }
    ]
  }
];

export class KhartoumEconomyV75 {
  constructor(scene, { vehicles, audio, sudanWorld, echoPhone, callbacks = {} }) {
    this.scene = scene;
    this.vehicles = vehicles;
    this.audio = audio;
    this.sudanWorld = sudanWorld;
    this.echoPhone = echoPhone;
    this.cb = callbacks;

    this.root = new THREE.Group();
    this.root.name = 'KhartoumEconomyV75Root';
    this.root.userData.noMerge = true;
    this.root.userData.neverCull = true;
    this.root.userData.isDynamicEntity = true;
    this.scene.add(this.root);

    // 1. Dealership Ownership State
    this.ownedKinds = new Set(['raksha']);
    this.routesCompleted = 0;
    this._loadProgress();
    this.showrooms = [];

    // 2. Commuter Bus Route State
    this.activeRoute = null; // { route, stopIdx, earnedTotal, boardingLock }
    this._busBannerEl = null;
    this._lastBusBannerTxt = '';
    this._busBeacon = null;
    this._commuters = [];

    // 3. First-60s Welcome Quick-Guide Card State
    this.welcomeOpen = false;
    this._welcomeEl = null;
    this._welcomeTriggered = false;

    this._buildShowrooms();
    this._buildBusStopVisuals();
    this._buildBusHudBanner();
    this._buildWelcomeCard();
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(OWNED_CARS_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (Array.isArray(d.owned)) {
        d.owned.forEach((k) => this.ownedKinds.add(k));
      }
      this.routesCompleted = Number(d.routesCompleted) || 0;
    } catch (_) {}
  }

  _saveProgress() {
    try {
      localStorage.setItem(OWNED_CARS_KEY, JSON.stringify({
        owned: Array.from(this.ownedKinds),
        routesCompleted: this.routesCompleted
      }));
    } catch (_) {}
  }

  ownsVehicle(kind) {
    return this.ownedKinds.has(kind);
  }

  // ==================== 1. 3D OPEN-AIR CAR DEALERSHIP SHOWROOMS (دلالة الخرطوم) ====================
  _buildShowrooms() {
    const padMat = new THREE.MeshLambertMaterial({
      color: 0x334155, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
    const canopyMat = new THREE.MeshLambertMaterial({ color: 0x1e3a8a });
    const trimMat   = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const poleMat   = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const flagCols  = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8];
    const ringGeo   = new THREE.RingGeometry(2.6, 3.15, 24);
    ringGeo.rotateX(-Math.PI / 2);

    for (const sh of SHOWROOM_LOCATIONS) {
      const g = new THREE.Group();
      g.position.set(sh.x, 0, sh.z);
      g.rotation.y = sh.rotY;
      g.userData.noMerge = true;
      g.userData.neverCull = true;

      // Paved showroom lot
      const lot = new THREE.Mesh(new THREE.PlaneGeometry(14, 18), padMat);
      lot.rotation.x = -Math.PI / 2;
      lot.position.y = 0.025;

      // Open shade canopy with 4 corner poles (wide drive-in center!)
      const roof = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.55, 11.5), canopyMat);
      roof.position.set(0, 4.9, -1.0);
      const border = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.22, 11.8), trimMat);
      border.position.set(0, 4.55, -1.0);

      const pGeo = new THREE.CylinderGeometry(0.18, 0.2, 4.7, 6);
      [[-5.2, -6.2], [5.2, -6.2], [-5.2, 4.2], [5.2, 4.2]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(pGeo, poleMat);
        p.position.set(px, 2.35, pz);
        g.add(p);
      });

      // Decorative Sudanese dealership colorful pennants along front edge!
      for (let f = 0; f < 6; f++) {
        const flag = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, 0.65, 3),
          new THREE.MeshBasicMaterial({ color: flagCols[f % flagCols.length] })
        );
        flag.rotation.x = Math.PI;
        flag.position.set(-4.5 + f * 1.8, 4.25, 4.8);
        g.add(flag);
      }

      // Arabic Dealership Signboard facing the main street
      const sTex = makeArabicSignTexture(sh.name, sh.sub, { bg: '#1e3a8a', border: '#fde047', w: 512, h: 128 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.9), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
      sign.position.set(0, 5.2, 4.95);

      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
        color: 0xfacc15, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false
      }));
      ring.position.set(0, 0.055, 1.2);

      g.add(lot, roof, border, sign, ring);
      g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
      this.root.add(g);

      this.showrooms.push({ ...sh, mesh: g, ring, pos: new THREE.Vector3(sh.x, 0, sh.z) });
    }
  }

  buyOrSummonVehicle(kind, playerPos, playerYaw) {
    const item = DEALERSHIP_CATALOG.find((c) => c.kind === kind);
    if (!item) return { ok: false, msg: 'مركبة غير موجودة' };

    if (!this.ownedKinds.has(kind)) {
      const bal = this.cb.getCash ? this.cb.getCash() : 0;
      if (bal < item.price) {
        this.cb.showToast?.(`تحتاج ${item.price} CP لشراء ${item.name} (رصيدك ${bal} CP)`, '#fca5a5');
        return { ok: false, msg: `تحتاج ${item.price} CP (رصيدك ${bal} CP)` };
      }
      this.cb.spendCash?.(item.price);
      this.ownedKinds.add(kind);
      this._saveProgress();
      this.sudanWorld?.logTransaction?.(`شراء من دلالة الخرطوم: ${item.name}`, -item.price);
      this.audio?.play('mission_complete', { volume: 0.9 });
      this.audio?.play('cash', { volume: 0.85 });

      const veh = this.vehicles?.summonVehicleInFront?.(kind, playerPos, playerYaw, kind === 'gt' || kind === 'hilux');
      if (veh) {
        veh.fuel = 100;
        veh.engineHp = 100;
        veh.nitro = 100;
      }
      this.cb.showSub?.(
        `🎉 مبروك! امتلكت ${item.name}`,
        `أصبحت المركبة ملكك الدائم في أسطولك ويمكنك استدعاؤها مجاناً في أي وقت من تطبيق «🚘 الدلالة»!`,
        5600,
        false
      );
      return { ok: true, msg: `مبروك! تم شراء واستدعاء ${item.name}` };
    }

    // Already owned -> Summon instantly for free with full fuel & tune boost!
    const veh = this.vehicles?.summonVehicleInFront?.(kind, playerPos, playerYaw, kind === 'gt' || kind === 'hilux');
    if (veh) {
      veh.fuel = 100;
      veh.engineHp = 100;
      veh.nitro = 100;
    }
    this.audio?.play('radio_beep', { volume: 0.72 });
    this.cb.showToast?.(`🚘 تم استدعاء مركبتك (${item.name}) أمامك مجاناً!`, '#4ade80');
    return { ok: true, msg: `تم استدعاء ${item.name}` };
  }

  // ==================== 2. SUDANESE COMMUTER BUS LINE (خط المواصلات) ====================
  _buildBusStopVisuals() {
    const grp = new THREE.Group();
    grp.visible = false;
    grp.userData.noMerge = true;
    grp.userData.neverCull = true;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 4.0, 26), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.14;

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.24, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.5, 42, 10, 1, true), beamMat);
    beam.position.y = 21;

    // 3 Waiting Sudanese Commuters standing beside the bus stop waving!
    const skinMat = new THREE.MeshLambertMaterial({ color: 0x6b3f20 });
    const robeCols = [0xf8fafc, 0x0f766e, 0xd97706];
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Group();
      c.position.set(4.6, 0, -1.5 + i * 1.5);
      const rMat = new THREE.MeshLambertMaterial({ color: robeCols[i] });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.27, 1.3, 7), rMat);
      body.position.y = 0.70;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), skinMat);
      head.position.y = 1.52;
      const armPiv = new THREE.Group();
      armPiv.position.set(0.25, 1.28, 0);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.1), rMat);
      arm.position.y = -0.22;
      armPiv.add(arm);
      c.add(body, head, armPiv);
      grp.add(c);
      this._commuters.push({ root: c, armPiv, phase: i * 1.4 });
    }

    grp.add(ring, beam);
    grp.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
    this.root.add(grp);
    this._busBeacon = grp;
    this._busRing = ring;
  }

  _buildBusHudBanner() {
    document.getElementById('v75-bus-banner')?.remove();
    const el = document.createElement('div');
    el.id = 'v75-bus-banner';
    el.style.cssText = `
      position: fixed; top: 96px; left: 50%; transform: translateX(-50%);
      z-index: 41; display: none; padding: 6px 14px; border-radius: 999px;
      background: rgba(8, 22, 42, 0.9); color: #e0f2fe;
      border: 1.5px solid rgba(56, 189, 248, 0.85);
      font-family: inherit; font-size: 12px; font-weight: 800;
      direction: rtl; pointer-events: none; white-space: nowrap;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.45);
    `;
    document.body.appendChild(el);
    this._busBannerEl = el;
  }

  _setBusBanner(txt) {
    if (!this._busBannerEl || txt === this._lastBusBannerTxt) return;
    this._lastBusBannerTxt = txt;
    if (!txt) {
      this._busBannerEl.style.display = 'none';
      return;
    }
    this._busBannerEl.textContent = txt;
    this._busBannerEl.style.display = 'inline-block';
  }

  startBusRoute(routeId, playerPos, playerYaw) {
    const route = BUS_ROUTES.find((r) => r.id === routeId) || BUS_ROUTES[0];
    this.activeRoute = {
      route,
      stopIdx: 0,
      earnedTotal: 0,
      waitTimer: 0
    };
    const first = route.stops[0];
    if (this._busBeacon) {
      this._busBeacon.visible = true;
      this._busBeacon.position.set(first.x, 0, first.z);
    }

    // If player is NOT currently driving a bus, summon a Nagoya city bus right in front of them!
    const inBus = !!(this.vehicles?.activeVehicle && this.vehicles.activeVehicle.kind === 'bus');
    if (!inBus && playerPos) {
      const bus = this.vehicles?.summonVehicleInFront?.('bus', playerPos, playerYaw, false);
      if (bus) { bus.fuel = 100; bus.engineHp = 100; }
    }

    this.audio?.play('radio_beep', { volume: 0.65 });
    this.cb.onBusStopVoice?.(first.name);
    this.cb.showSub?.(
      `🚌 بدأ ${route.short}`,
      inBus
        ? `توجّه للمحطة 1/5 (${first.name}) وقِف أو اضرب بوري [H / L3] لركوب المسافرين وتحصيل الأجرة!`
        : `تم تجهيز حافلة ناغويا أمامك! اركبها وتوجّه للمحطة 1/5 (${first.name}).`,
      5800,
      false
    );
    return true;
  }

  cancelBusRoute() {
    this.activeRoute = null;
    if (this._busBeacon) this._busBeacon.visible = false;
    this._setBusBanner('');
    this.cb.showToast?.('تم إنهاء خط المواصلات', '#cbd5e1');
  }

  _completeCurrentBusStop() {
    const ar = this.activeRoute;
    if (!ar) return;
    const stop = ar.route.stops[ar.stopIdx];
    const ownerMult = this.ownedKinds.has('bus') ? 1.3 : 1.0;
    const fare = Math.round(stop.fare * ownerMult);
    ar.earnedTotal += fare;

    this.audio?.play('horn', { volume: 0.42, rate: 0.9 });
    this.audio?.play('cash', { volume: 0.78 });
    this.cb.addCash?.(fare, `🚌 أجرة ${stop.name}`);
    this.sudanWorld?.logTransaction?.(`خط المواصلات: ${stop.name}`, fare);
    this.cb.onBusStopVoice?.(stop.name);
    this.cb.showSub?.(`🚌 كمساري الحافلة — ${stop.name}`, stop.callout, 4600, false);

    ar.stopIdx++;
    if (ar.stopIdx >= ar.route.stops.length) {
      const bonus = Math.round(ar.route.bonusCp * ownerMult);
      this.routesCompleted++;
      this._saveProgress();
      this.activeRoute = null;
      if (this._busBeacon) this._busBeacon.visible = false;
      this._setBusBanner('');
      this.cb.addCash?.(bonus, `🏆 مكافأة إتمام خط المواصلات!`);
      this.sudanWorld?.logTransaction?.(`مكافأة إتمام ${ar.route.short}`, bonus);
      this.audio?.play('mission_complete', { volume: 0.92 });
      this.cb.showSub?.(
        '🏆 اكتمل خط المواصلات بنجاح!',
        `أوصلت جميع الركاب في الـ 5 محطات! إجمالي أرباح الخط: ${ar.earnedTotal + bonus} CP في حسابك ببنكك.`,
        6000,
        false
      );
    } else {
      const nxt = ar.route.stops[ar.stopIdx];
      if (this._busBeacon) this._busBeacon.position.set(nxt.x, 0, nxt.z);
    }
  }

  onBusHonk(veh) {
    if (!this.activeRoute || !veh) return;
    const stop = this.activeRoute.route.stops[this.activeRoute.stopIdx];
    if (!stop) return;
    const d = Math.hypot(veh.mesh.position.x - stop.x, veh.mesh.position.z - stop.z);
    if (d < 16.5) {
      this._completeCurrentBusStop();
    }
  }

  // ==================== 3. FIRST-60-SECONDS QUICK-GUIDE WELCOME CARD ====================
  _buildWelcomeCard() {
    document.getElementById('v75-welcome-card')?.remove();
    const el = document.createElement('div');
    el.id = 'v75-welcome-card';
    el.style.cssText = `
      position: fixed; inset: 0; z-index: 1180; display: none;
      align-items: center; justify-content: center; padding: 16px;
      background: rgba(4, 8, 18, 0.72); backdrop-filter: blur(4px);
      direction: rtl; font-family: inherit;
    `;
    el.innerHTML = `
      <div style="width:min(450px,95vw);background:linear-gradient(160deg,#0f172a,#090d16);border:1.5px solid rgba(250,204,21,0.75);border-radius:18px;padding:18px 20px;color:#f8fafc;box-shadow:0 24px 60px rgba(0,0,0,0.85);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <div style="font-size:1.05rem;font-weight:900;color:#fde047;">🇸🇩 مرحباً بك في الأصداء: الخرطوم 00:00</div>
          <span style="font-size:11px;background:rgba(250,204,21,0.16);color:#fde047;padding:2px 8px;border-radius:999px;font-weight:800;">دليل سريع</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:9px;font-size:0.82rem;line-height:1.55;color:#e2e8f0;margin-bottom:14px;">
          <div style="background:rgba(30,41,59,0.7);padding:8px 10px;border-radius:10px;border-right:3px solid #38bdf8;">
            <b style="color:#7dd3fc;">1. افتح تلفون الخرطوم [N] أو [↑]:</b><br/>
            لتشغيل <b>الأذان</b>، مشاوير <b>ترحال</b>، <b>بنكك</b>، شراء سيارات من <b>الدلالة</b>، بدء <b>خط المواصلات</b>، و<b>كاميرا التصوير</b>.
          </div>
          <div style="background:rgba(30,41,59,0.7);padding:8px 10px;border-radius:10px;border-right:3px solid #f59e0b;">
            <b style="color:#fde047;">2. الورشة والطلمبات والمغسلة:</b><br/>
            ادخل ورشة التعديل لكتابة <b>عبارتك السودانية</b> ولوحة <b>«خ»</b> على الركشة والبوكس، وفوّل واغسل عربيتك في الشارع.
          </div>
          <div style="background:rgba(30,41,59,0.7);padding:8px 10px;border-radius:10px;border-right:3px solid #4ade80;">
            <b style="color:#86efac;">3. دافوري حي النصر وساعة الصفر 00:00:</b><br/>
            العب بلنتيات العصر في ميدان حي النصر، واستعد لكنوز الصدع المضاعفة بعد منتصف الليل!
          </div>
        </div>
        <button id="v75-welcome-ok" type="button" style="width:100%;padding:11px;border:none;border-radius:12px;background:linear-gradient(135deg,#d97706,#f59e0b);color:#090d16;font-family:inherit;font-size:0.92rem;font-weight:900;cursor:pointer;">
          فهمت — ابدأ اللعب الآن ✓ [✕ / Space]
        </button>
      </div>
    `;
    document.body.appendChild(el);
    this._welcomeEl = el;
    el.querySelector('#v75-welcome-ok').onclick = () => this.dismissWelcome();
  }

  maybeShowFirstTimeWelcome() {
    if (this._welcomeTriggered) return;
    this._welcomeTriggered = true;
    try {
      if (localStorage.getItem(WELCOME_SEEN_KEY) === '1') return;
    } catch (_) {}
    setTimeout(() => {
      if (!this._welcomeEl) return;
      this.welcomeOpen = true;
      this._welcomeEl.style.display = 'flex';
      document.exitPointerLock?.();
    }, 1500);
  }

  dismissWelcome() {
    this.welcomeOpen = false;
    if (this._welcomeEl) this._welcomeEl.style.display = 'none';
    try { localStorage.setItem(WELCOME_SEEN_KEY, '1'); } catch (_) {}
    this.audio?.playClick?.();
  }

  // ==================== PHONE SNAPSHOT & WORLD INTERACTIONS ====================
  getPhoneSnapshot() {
    return {
      catalog: DEALERSHIP_CATALOG.map((c) => ({
        ...c,
        owned: this.ownedKinds.has(c.kind)
      })),
      ownedCount: this.ownedKinds.size,
      totalCount: DEALERSHIP_CATALOG.length,
      busRoutes: BUS_ROUTES,
      activeRoute: this.activeRoute ? {
        id: this.activeRoute.route.id,
        name: this.activeRoute.route.short,
        stopIdx: this.activeRoute.stopIdx,
        totalStops: this.activeRoute.route.stops.length,
        stopName: this.activeRoute.route.stops[this.activeRoute.stopIdx]?.name || '',
        earnedTotal: this.activeRoute.earnedTotal
      } : null,
      routesCompleted: this.routesCompleted
    };
  }

  findNearbyAction(playerPos) {
    if (!playerPos) return null;
    for (let i = 0; i < this.showrooms.length; i++) {
      const sh = this.showrooms[i];
      if (Math.hypot(playerPos.x - sh.pos.x, playerPos.z - sh.pos.z) < 8.5) {
        return { type: 'dealership', ref: sh, label: `🚘 دخول ${sh.name} (شراء واستدعاء سيارات)` };
      }
    }
    return null;
  }

  handleInteract(act) {
    if (!act) return false;
    if (act.type === 'dealership') {
      this.echoPhone?.toggle(true);
      this.echoPhone?.openApp('rides');
      return true;
    }
    return false;
  }

  // ==================== FRAME UPDATE ====================
  update(dt, elapsed, focusPos, { active = true, activeVeh = null } = {}) {
    const cullSq = this._cullDistSq || (110 * 110);
    for (let i = 0; i < this.showrooms.length; i++) {
      const sh = this.showrooms[i];
      const vis = !focusPos || (((focusPos.x - sh.pos.x) ** 2 + (focusPos.z - sh.pos.z) ** 2) <= cullSq);
      if (sh.mesh.visible !== vis) sh.mesh.visible = vis;
      if (vis) sh.ring.rotation.z = elapsed * 0.55;
    }

    // Show quick "🚌 خط المواصلات" button in Vehicle HUD when driving any Bus!
    const busBtn = document.getElementById('btn-start-busline');
    if (busBtn) {
      const showBtn = !!(active && activeVeh && activeVeh.kind === 'bus');
      busBtn.style.display = showBtn ? 'inline-block' : 'none';
      if (showBtn) {
        busBtn.textContent = this.activeRoute ? '🚌 إنهاء الخط' : '🚌 خط المواصلات';
      }
    }

    if (!active || !focusPos) {
      this._setBusBanner('');
      return;
    }

    // Active Commuter Bus Route tracking!
    if (this.activeRoute) {
      const ar = this.activeRoute;
      const stop = ar.route.stops[ar.stopIdx];
      if (!stop) return;

      const dist = Math.hypot(focusPos.x - stop.x, focusPos.z - stop.z);
      if (this._busBeacon) {
        this._busBeacon.visible = true;
        this._busBeacon.position.set(stop.x, 0, stop.z);
        this._busRing.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.08);
        for (let i = 0; i < this._commuters.length; i++) {
          const cm = this._commuters[i];
          cm.root.lookAt(focusPos.x, 0, focusPos.z);
          cm.armPiv.rotation.z = -2.55 + Math.sin(elapsed * (dist < 28 ? 10 : 5) + cm.phase) * 0.4;
        }
      }

      const inBus = !!(activeVeh && activeVeh.kind === 'bus');
      const kmh = activeVeh ? Math.round(Math.abs(activeVeh.speed || 0) * 4.2) : 0;
      const stepTxt = `${ar.stopIdx + 1}/${ar.route.stops.length}`;

      if (!inBus) {
        this._setBusBanner(`🚌 اركب حافلة المواصلات وتوجّه إلى: ${stop.name} (${stepTxt}) • ${Math.round(dist)}م`);
      } else if (dist < 11.5) {
        if (kmh < 20) {
          this._completeCurrentBusStop();
        } else {
          this._setBusBanner(`🚌 خفف السرعة أو اضرب بوري [H / L3] لتحميل الركاب في ${stop.name}!`);
        }
      } else {
        this._setBusBanner(`🚌 خط المواصلات (${stepTxt}): ${stop.name} • المسافة ${Math.round(dist)}م`);
      }
    } else {
      if (this._busBeacon) this._busBeacon.visible = false;
      this._setBusBanner('');
    }
  }
}

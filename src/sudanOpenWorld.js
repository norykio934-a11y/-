import * as THREE from 'three';

// ==================== V67: SUDAN OPEN WORLD — TIRHAL, BANKAK, TEA STALLS, RP ROLES & HOUR ZERO 00:00 ====================
// Lightweight, mobile-safe Three.js module (zero shadows, low-poly Lambert geometry, noMerge dynamic root).

const STORAGE_KEY = 'echoes_khartoum_sudan_rp_v67';

export const KHARTOUM_STOPS = [
  { id: 'alnasr',   name: 'حي النصر مربع 26',     x: 228,  z: 10 },
  { id: 'souq6',    name: 'سوق ستة الحاج يوسف',    x: 228,  z: -76 },
  { id: 'easthosp', name: 'مستشفى شرق النيل',      x: 162,  z: -12 },
  { id: 'souq',     name: 'السوق العربي',          x: 34,   z: -86 },
  { id: 'nilest',   name: 'شارع النيل (الكورنيش)', x: 0,    z: -45 },
  { id: 'uni',      name: 'جامعة الخرطوم',         x: 36,   z: 56 },
  { id: 'museum',   name: 'المتحف القومي',         x: 32,   z: -162 },
  { id: 'mugran',   name: 'المقرن — برج الفاتح',   x: -16,  z: -216 },
  { id: 'tuti',     name: 'جزيرة توتي',            x: -124, z: -148 },
  { id: 'omdurman', name: 'أم درمان القديمة',      x: -252, z: -146 },
  { id: 'airport',  name: 'مطار الخرطوم الدولي',   x: 84,   z: 198 },
  { id: 'saha',     name: 'الساحة الخضراء',        x: 0,    z: 274 }
];

export const RP_ROLES = {
  driver: {
    id: 'driver',
    icon: '🚕',
    name: 'كابتن ترحال',
    shortDesc: '+35% أرباح مشاوير ترحال وتعبئة نيترو أسرع',
    actionLabel: '⚡ تفعيل تيربو التوصيل'
  },
  police: {
    id: 'police',
    icon: '🚓',
    name: 'شرطي مرور الخرطوم',
    shortDesc: 'سفتي شرطة 3D فوق مركبتك + دوريات ومخالفات RP',
    actionLabel: '🚨 تشغيل السفتي / مخالفة دورية'
  },
  mechanic: {
    id: 'mechanic',
    icon: '🔧',
    name: 'ميكانيكي المنطقة الصناعية',
    shortDesc: 'صيانة ميدانية وتعبئة نيترو 100% لك ولصديقك أونلاين',
    actionLabel: '🔧 صيانة فورية وتعبئة نيترو'
  },
  merchant: {
    id: 'merchant',
    icon: '🏪',
    name: 'تاجر السوق العربي',
    shortDesc: 'دخل تلقائي مضاعف من الدكاكين + 50% زيادة بغنائم 00:00',
    actionLabel: '📦 جرد أرباح السوق الفوري'
  }
};

const PASSENGER_GREETINGS = [
  'سلام عليكم يا كابتن! ودّينا سريع الله يديك العافية.',
  'أهلين يا زول، الطريق الليلة رايق — خلينا نمشي طوالي.',
  'الله يبارك فيك جيت سريع! عندي مشوار مهم هناك.',
  'مساء النور يا معلم، بس خفّف في المطبات!'
];

const TEA_GOSSIP_LINES = [
  'سمعت الشمار؟ في زبون مستعجل طالب مشوار ترحال بأجر مضاعف (2x) في التلفون الآن!',
  'الناس بتتكلم عن طرد ثمين وقع قريب من هنا — افتح عينك للعمود السماوي!',
  'قالوا بعد الساعة 00:00 بتظهر آثار كوشية نادرة في المقرن وتوتي بأسعار خيالية!',
  'دكاكين السوق العربي اليوم شغالة تمام — لو استثمرت من تطبيق بنكك الدخل ما بيقيف!'
];

export class SudanOpenWorldManager {
  constructor(scene, { weather, vehicles, monsters, safeHouse, audio, coop, echoPhone, callbacks = {} }) {
    this.scene = scene;
    this.weather = weather;
    this.vehicles = vehicles;
    this.monsters = monsters;
    this.safeHouse = safeHouse;
    this.audio = audio;
    this.coop = coop;
    this.echoPhone = echoPhone;
    this.cb = callbacks;

    this.root = new THREE.Group();
    this.root.name = 'SudanOpenWorldRoot';
    this.root.userData.noMerge = true;
    this.root.userData.neverCull = true;
    this.root.userData.isDynamicEntity = true;
    this.scene.add(this.root);

    this.peacefulDayActive = false;
    this.hourZeroState = 'day'; // 'day' | 'warning' | 'active'
    this.survivedMidnightOutside = false;

    // Persistent Sudan Life state
    this.role = 'driver';
    this.solarInstalled = false;
    this.souqShopLevel = 0; // 0..3
    this.ridesCompleted = 0;
    this.surgeActive = false;
    this.transactions = [
      { title: 'فتح حساب بنكك — الخرطوم', amount: 0, time: 'البداية' }
    ];
    this._loadProgress();

    // Active Tirhal ride
    this.availableRides = [];
    this.activeRide = null; // { id, from, to, fare, stage: 'pickup'|'dropoff', timer, surge }
    this._rideRefreshCd = 0;

    // Role cooldown & police siren state
    this._roleAbilityCd = 0;
    this.sirenOn = false;
    this._sirenFlashT = 0;
    this._sirenBar = null;
    this._sirenMountedVeh = null;

    // Passive income timer
    this._incomeAcc = 0;

    // Tea stalls & Midnight Stashes
    this.teaStalls = [];
    this.midnightStashes = [];
    this.gossipStash = null;
    this._hudEl = null;
    this._lastHudTxt = '';
    this._lastPhoneClockMin = -1;

    this._buildHudBanner();
    this._buildBeaconVisual();
    this._buildTirhalPassenger();
    this._buildTeaStalls();
    this._buildPoliceLightbar();
    this.refreshRides();
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.role && RP_ROLES[d.role]) this.role = d.role;
      this.solarInstalled = !!d.solarInstalled;
      this.souqShopLevel = Math.max(0, Math.min(3, Number(d.souqShopLevel) || 0));
      this.ridesCompleted = Math.max(0, Number(d.ridesCompleted) || 0);
    } catch (_) {}
  }

  _saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        role: this.role,
        solarInstalled: this.solarInstalled,
        souqShopLevel: this.souqShopLevel,
        ridesCompleted: this.ridesCompleted
      }));
    } catch (_) {}
  }

  logTransaction(title, amount) {
    const h = this.weather ? this.weather.timeHours : 12;
    const hh = String(Math.floor(h) % 24).padStart(2, '0');
    const mm = String(Math.floor((h % 1) * 60)).padStart(2, '0');
    this.transactions.unshift({ title, amount, time: `${hh}:${mm}` });
    if (this.transactions.length > 10) this.transactions.length = 10;
  }

  _buildHudBanner() {
    document.getElementById('sudan-ow-banner')?.remove();
    const el = document.createElement('div');
    el.id = 'sudan-ow-banner';
    el.style.cssText = `
      position: fixed; top: 54px; left: 50%; transform: translateX(-50%);
      z-index: 42; display: none; align-items: center; gap: 8px;
      padding: 6px 14px; border-radius: 999px;
      background: rgba(9, 14, 24, 0.88); color: #f8fafc;
      border: 1.5px solid rgba(34, 197, 94, 0.78);
      font-family: inherit; font-size: 0.76rem; font-weight: 800;
      direction: rtl; pointer-events: none; white-space: nowrap;
      max-width: min(92vw, 480px); overflow: hidden; text-overflow: ellipsis;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
    `;
    document.body.appendChild(el);
    this._hudEl = el;
  }

  _setBanner(text, borderHex = '#22c55e') {
    if (!this._hudEl) return;
    if (!text) {
      if (this._lastHudTxt !== '') {
        this._lastHudTxt = '';
        this._hudEl.style.display = 'none';
      }
      return;
    }
    if (text !== this._lastHudTxt) {
      this._lastHudTxt = text;
      this._hudEl.textContent = text;
      this._hudEl.style.borderColor = borderHex;
      this._hudEl.style.display = 'inline-flex';
    }
  }

  _buildBeaconVisual() {
    const grp = new THREE.Group();
    grp.visible = false;
    grp.userData.noMerge = true;
    grp.userData.neverCull = true;

    const ringGeo = new THREE.RingGeometry(2.4, 3.3, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this._beaconRingMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeo, this._beaconRingMat);
    ring.position.y = 0.14;
    ring.frustumCulled = false;

    const beamGeo = new THREE.CylinderGeometry(0.42, 1.15, 42, 10, 1, true);
    this._beaconBeamMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const beam = new THREE.Mesh(beamGeo, this._beaconBeamMat);
    beam.position.y = 21;
    beam.frustumCulled = false;

    grp.add(ring, beam);
    this.root.add(grp);
    this._beaconGroup = grp;
    this._beaconRing = ring;
  }

  // V69: Animated 3D Sudanese Tirhal Passenger standing on the sidewalk & waving for a ride!
  _buildTirhalPassenger() {
    const g = new THREE.Group();
    g.visible = false;
    g.userData.noMerge = true;
    g.userData.neverCull = true;

    const jalaMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const vestMat = new THREE.MeshLambertMaterial({ color: 0x1e3a8a });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0x6b3f20 });
    const emmaMat = new THREE.MeshLambertMaterial({ color: 0xffffff });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 1.32, 8), jalaMat);
    body.position.y = 0.72;
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.44, 8), vestMat);
    vest.position.y = 1.08;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), skinMat);
    head.position.y = 1.56;
    const emma = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.20, 0.14, 8), emmaMat);
    emma.position.y = 1.68;

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.11), jalaMat);
    armL.position.set(-0.29, 1.06, 0);

    const armRPivot = new THREE.Group();
    armRPivot.position.set(0.28, 1.32, 0);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.58, 0.11), jalaMat);
    armR.position.set(0, -0.24, 0);
    const handR = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), skinMat);
    handR.position.set(0, -0.54, 0);
    armRPivot.add(armR, handR);

    g.add(body, vest, head, emma, armL, armRPivot);
    g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
    this.root.add(g);

    this._passenger = {
      root: g,
      armRPivot,
      body,
      departTimer: 0
    };
  }

  onPlayerHonk(vehPos) {
    if (!this.activeRide || this.activeRide.stage !== 'pickup' || !vehPos) return;
    const pPos = this._passenger?.root?.position;
    if (!pPos) return;
    const d = Math.hypot(vehPos.x - pPos.x, vehPos.z - pPos.z);
    if (d < 22) {
      this.activeRide.stage = 'boarding';
      this.cb.showToast?.('👋 الراكب سمع البوري وجاي يركب معاك الآن!', '#4ade80');
    }
  }

  _buildTeaStalls() {
    const spots = [
      { id: 'tea_nile',  name: 'قعدة ست الشاي — شارع النيل',   x: -8.5,  z: -24, rotY: Math.PI / 2 },
      { id: 'tea_souq',  name: 'قعدة الجبنة — السوق العربي',   x: 21.5,  z: -76, rotY: Math.PI / 2 },
      { id: 'tea_nasr',  name: 'قعدة ست الشاي — حي النصر',     x: 235.5, z: -18, rotY: -Math.PI / 2 }
    ];

    const woodMat   = new THREE.MeshLambertMaterial({ color: 0x7c4a24 });
    const canopyMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
    const poleMat   = new THREE.MeshLambertMaterial({ color: 0x475569 });
    const clayMat   = new THREE.MeshLambertMaterial({ color: 0x9a3412 });
    const glowMat   = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    const poleGeo   = new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6);
    const canopyGeo = new THREE.ConeGeometry(2.05, 0.72, 7);
    const tableGeo  = new THREE.BoxGeometry(1.5, 0.76, 0.85);
    const stoolGeo  = new THREE.BoxGeometry(0.46, 0.42, 0.46);
    const potGeo    = new THREE.SphereGeometry(0.14, 8, 6);
    const ringGeo   = new THREE.RingGeometry(1.6, 1.95, 20);
    ringGeo.rotateX(-Math.PI / 2);

    for (const s of spots) {
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z);
      g.rotation.y = s.rotY;
      g.userData.noMerge = true;
      g.userData.neverCull = true;

      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(0, 1.25, 0);
      const canopy = new THREE.Mesh(canopyGeo, canopyMat);
      canopy.position.set(0, 2.58, 0);
      const table = new THREE.Mesh(tableGeo, woodMat);
      table.position.set(0, 0.38, 0.35);
      const pot = new THREE.Mesh(potGeo, clayMat);
      pot.position.set(0.22, 0.88, 0.35);
      const coal = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.28), glowMat);
      coal.position.set(-0.25, 0.82, 0.35);

      const s1 = new THREE.Mesh(stoolGeo, woodMat); s1.position.set(-0.95, 0.21, 1.15);
      const s2 = new THREE.Mesh(stoolGeo, woodMat); s2.position.set(0.95, 0.21, 1.15);

      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
        color: 0xf59e0b, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false
      }));
      ring.position.y = 0.08;

      g.add(pole, canopy, table, pot, coal, s1, s2, ring);
      g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
      this.root.add(g);

      this.teaStalls.push({ ...s, mesh: g, pos: new THREE.Vector3(s.x, 0, s.z), ring, cd: 0 });
    }
  }

  _buildPoliceLightbar() {
    const bar = new THREE.Group();
    bar.visible = false;
    bar.userData.noMerge = true;
    bar.userData.neverCull = true;

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.08, 0.22),
      new THREE.MeshLambertMaterial({ color: 0x1e293b })
    );
    this._policeRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    this._policeBlueMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
    const leftLamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.2), this._policeRedMat);
    leftLamp.position.set(-0.24, 0.08, 0);
    const rightLamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.2), this._policeBlueMat);
    rightLamp.position.set(0.24, 0.08, 0);

    bar.add(base, leftLamp, rightLamp);
    bar.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
    this._sirenBar = bar;
  }

  _syncPoliceLightbar() {
    if (!this._sirenBar) return;
    const activeVeh = this.vehicles?.activeVehicle || null;
    const shouldMount = (this.role === 'police' && !!activeVeh);

    if (!shouldMount) {
      if (this._sirenBar.parent) this._sirenBar.parent.remove(this._sirenBar);
      this._sirenBar.visible = false;
      this._sirenMountedVeh = null;
      return;
    }

    if (this._sirenMountedVeh !== activeVeh) {
      if (this._sirenBar.parent) this._sirenBar.parent.remove(this._sirenBar);
      const yOff = activeVeh.kind === 'raksha' ? 1.88 : (activeVeh.kind === 'bus' ? 2.85 : (activeVeh.kind === 'taxi' || activeVeh.kind === 'gt' ? 1.56 : 1.98));
      this._sirenBar.position.set(0, yOff, 0.12);
      activeVeh.mesh.add(this._sirenBar);
      this._sirenMountedVeh = activeVeh;
    }
    this._sirenBar.visible = true;
  }

  onEnterGameMode(mode) {
    this.peacefulDayActive = (mode === 'freeroam');
    this.hourZeroState = 'day';
    this.survivedMidnightOutside = false;
    this._clearMidnightStashes();
    if (this.peacefulDayActive) {
      // Start Freeroam in peaceful sunny Khartoum morning with ZERO monsters!
      if (this.weather) this.weather.setTime(8.5);
      if (this.monsters) this.monsters.clearAll();
      this.refreshRides();
      if (this.echoPhone) {
        this.echoPhone.pushMessage(
          'ترحال وبنكك — الخرطوم',
          'مرحباً بك في نهار الخرطوم السلمي! الشوارع آمنة 100% حتى 23:30. افتح تطبيق ترحال للشغل أو اختر دورك في Sudan RP، وجرّب قعدة ست الشاي!'
        );
      }
    }
  }

  // ==================== TIRHAL RIDE-HAILING ====================
  refreshRides() {
    const rides = [];
    for (let i = 0; i < 3; i++) {
      const a = KHARTOUM_STOPS[Math.floor(Math.random() * KHARTOUM_STOPS.length)];
      let b = KHARTOUM_STOPS[Math.floor(Math.random() * KHARTOUM_STOPS.length)];
      let guard = 0;
      while ((b.id === a.id || Math.hypot(b.x - a.x, b.z - a.z) < 75) && guard++ < 15) {
        b = KHARTOUM_STOPS[Math.floor(Math.random() * KHARTOUM_STOPS.length)];
      }
      const dist = Math.round(Math.hypot(b.x - a.x, b.z - a.z));
      const isSurge = (i === 0 && this.surgeActive);
      const baseFare = Math.max(95, Math.round((dist * 0.55 + 65) * (isSurge ? 2.0 : 1.0)));
      rides.push({
        id: `ride_${Date.now()}_${i}`,
        from: a,
        to: b,
        dist,
        fare: baseFare,
        surge: isSurge
      });
    }
    this.availableRides = rides;
    if (this.surgeActive) this.surgeActive = false;
  }

  acceptRide(rideId) {
    const r = this.availableRides.find((x) => x.id === rideId) || this.availableRides[0];
    if (!r) return false;
    this.activeRide = {
      ...r,
      stage: 'pickup',
      startedAt: performance.now()
    };
    this._beaconGroup.visible = true;
    this._beaconGroup.position.set(r.from.x, 0, r.from.z);
    this._beaconRingMat.color.setHex(0x22c55e);
    this._beaconBeamMat.color.setHex(0x22c55e);
    if (this._passenger) {
      this._passenger.root.visible = true;
      this._passenger.root.position.set(r.from.x + 2.4, 0, r.from.z + 1.8);
      this._passenger.departTimer = 0;
    }
    this.audio?.play('radio_beep', { volume: 0.7 });
    this.cb.showToast?.(`🚕 تم قبول مشوار ترحال! الراكب بيلوّح ليك في ${r.from.name} (اضرب بوري [H] عند الوصول)`, '#4ade80');
    return true;
  }

  cancelRide() {
    this.activeRide = null;
    if (this._beaconGroup) this._beaconGroup.visible = false;
    if (this._passenger) {
      this._passenger.root.visible = false;
      this._passenger.departTimer = 0;
    }
    this._setBanner('');
    this.cb.showToast?.('تم إلغاء مشوار ترحال', '#cbd5e1');
  }

  // ==================== BANKAK WALLET & ONLINE TRANSFERS ====================
  transferToFriend(amount) {
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) return { ok: false, msg: 'مبلغ غير صالح' };
    if (!this.coop?.connected) {
      return { ok: false, msg: 'يجب أن تكون متصلاً مع صديقك أونلاين لتحويل القروش!' };
    }
    const bal = this.cb.getCash ? this.cb.getCash() : 0;
    if (bal < amt) {
      return { ok: false, msg: `رصيدك غير كافٍ (المتوفر ${bal} CP)` };
    }
    this.cb.spendCash?.(amt);
    const friendName = this.coop.friendStats?.name || 'صديقك';
    this.logTransaction(`تحويل بنكك إلى ${friendName}`, -amt);
    this.audio?.play('cash', { volume: 0.85 });
    this.cb.broadcastEvent?.({
      type: 'bankak_transfer',
      amount: amt,
      from: this.cb.getPlayerName ? this.cb.getPlayerName() : 'صديقك'
    });
    this.cb.showToast?.(`💳 تم تحويل ${amt} CP إلى ${friendName} عبر بنكك!`, '#4ade80');
    return { ok: true, msg: `تم التحويل بنجاح (${amt} CP)` };
  }

  buyBankakService(serviceId) {
    const discount = this.role === 'merchant' ? 0.8 : 1.0;
    const bal = this.cb.getCash ? this.cb.getCash() : 0;

    if (serviceId === 'solar') {
      if (this.solarInstalled) return { ok: false, msg: 'منظومة الطاقة الشمسية مركّبة بالفعل!' };
      const cost = Math.round(450 * discount);
      if (bal < cost) return { ok: false, msg: `تحتاج ${cost} CP لتركيب الطاقة الشمسية` };
      this.cb.spendCash?.(cost);
      this.solarInstalled = true;
      this.safeHouse?.setGeneratorFueled?.(true);
      this.logTransaction('تركيب منظومة طاقة شمسية للحوش', -cost);
      this._saveProgress();
      this.audio?.play('mission_complete', { volume: 0.85 });
      this.cb.showToast?.('☀️ تم تركيب الطاقة الشمسية في الحوش! توفير ودخل تلقائي مستمر.', '#fde047');
      return { ok: true, msg: 'تم تركيب الطاقة الشمسية!' };
    }

    if (serviceId === 'shop') {
      if (this.souqShopLevel >= 3) return { ok: false, msg: 'دكاكينك في السوق العربي بالمستوى الأقصى (3/3)!' };
      const cost = Math.round((350 + this.souqShopLevel * 220) * discount);
      if (bal < cost) return { ok: false, msg: `تحتاج ${cost} CP لتوسيع استثمار السوق العربي` };
      this.cb.spendCash?.(cost);
      this.souqShopLevel++;
      this.logTransaction(`استثمار دكان السوق العربي (مستوى ${this.souqShopLevel})`, -cost);
      this._saveProgress();
      this.audio?.play('cash', { volume: 0.9 });
      this.cb.showToast?.(`🏪 تم فتح دكان السوق العربي (المستوى ${this.souqShopLevel}/3)! دخل دوري نشط.`, '#4ade80');
      return { ok: true, msg: `المستوى ${this.souqShopLevel}/3 نشط!` };
    }

    if (serviceId === 'fuel_nitro') {
      const cost = Math.round(60 * discount);
      if (bal < cost) return { ok: false, msg: `تحتاج ${cost} CP للتعبئة السريعة` };
      this.cb.spendCash?.(cost);
      if (this.vehicles?.refuelAndRepairAll) {
        this.vehicles.refuelAndRepairAll(100, 100);
      } else if (this.vehicles?.vehicles) {
        for (const v of this.vehicles.vehicles) { v.fuel = 100; v.engineHp = 100; v.nitro = 100; }
      }
      this.logTransaction('تفويل طارئ وصيانة مكنة 100% (بنكك)', -cost);
      this.audio?.play('perk_drink', { volume: 0.8 });
      this.cb.showToast?.('⛽ تم تفويل البنزين + صيانة المكنة + نيترو 100% لجميع مركباتك!', '#38bdf8');
      return { ok: true, msg: 'تم التفويل والصيانة 100%!' };
    }
    return { ok: false, msg: 'خدمة غير معروفة' };
  }

  // ==================== SUDAN RP ROLES ====================
  setRole(roleId) {
    if (!RP_ROLES[roleId]) return;
    this.role = roleId;
    this.sirenOn = (roleId === 'police');
    this._saveProgress();
    this._syncPoliceLightbar();
    const r = RP_ROLES[roleId];
    this.audio?.play('radio_beep', { volume: 0.7 });
    this.cb.showToast?.(`${r.icon} تم اختيار دور: ${r.name}`, '#fbbf24');
    this.cb.broadcastEvent?.({
      type: 'rp_role',
      roleId,
      roleName: r.name,
      by: this.cb.getPlayerName ? this.cb.getPlayerName() : 'لاعب'
    });
  }

  triggerRoleAbility() {
    if (this._roleAbilityCd > 0) {
      this.cb.showToast?.(`⏳ انتظر ${Math.ceil(this._roleAbilityCd)} ثانية قبل استخدام مهارة الدور`, '#facc15');
      return;
    }

    if (this.role === 'police') {
      this.sirenOn = !this.sirenOn;
      this.audio?.play('siren', { volume: 0.75 });
      this._roleAbilityCd = 18;
      this.cb.addCash?.(95, '🚓 دورية مرور الخرطوم');
      this.logTransaction('مكافأة دورية مرور الخرطوم', 95);
      if (this.coop?.connected) {
        this.cb.broadcastEvent?.({
          type: 'rp_police_alert',
          by: this.cb.getPlayerName ? this.cb.getPlayerName() : 'شرطي المرور'
        });
      }
      this.cb.showToast?.(this.sirenOn ? '🚨 سفتي الشرطة نشط! أفسحوا الطريق!' : '🚓 تم تسجيل نقطة دورية مرورية (+95 CP)', '#60a5fa');
    } else if (this.role === 'mechanic') {
      this._roleAbilityCd = 20;
      if (this.vehicles?.vehicles) {
        for (const v of this.vehicles.vehicles) {
          v.engineHp = 100;
          v.fuel = Math.min(100, (v.fuel ?? 100) + 45);
          v.nitro = 100;
        }
      }
      this.cb.healPlayer?.(35, 25);
      this.cb.addCash?.(75, '🔧 خدمة صيانة ميدانية');
      this.logTransaction('أجر صيانة ميكانيكي', 75);
      this.audio?.play('reload', { volume: 0.85 });
      if (this.coop?.connected) {
        this.cb.broadcastEvent?.({
          type: 'rp_mechanic_repair',
          by: this.cb.getPlayerName ? this.cb.getPlayerName() : 'الميكانيكي'
        });
      }
      this.cb.showToast?.('🔧 صيانة ميكانيكي كاملة! المكنة 100% + بنزين +45% + نيترو 100%!', '#4ade80');
    } else if (this.role === 'driver') {
      this._roleAbilityCd = 16;
      if (this.vehicles?.activeVehicle) {
        this.vehicles.activeVehicle.nitro = 100;
        this.audio?.play('dash', { volume: 0.8 });
        this.cb.showToast?.('🚕 تيربو كابتن ترحال جاهز (نيترو 100%)!', '#fde047');
      } else {
        this.cb.showToast?.('🚕 اركب أي مركبة لتفعيل تيربو التوصيل السريع!', '#facc15');
        this._roleAbilityCd = 2;
      }
    } else if (this.role === 'merchant') {
      this._roleAbilityCd = 35;
      const bonus = 85 + this.souqShopLevel * 60;
      this.cb.addCash?.(bonus, '🏪 جرد أرباح السوق العربي');
      this.logTransaction('جرد أرباح تاجر السوق', bonus);
      this.audio?.play('cash', { volume: 0.85 });
    }
  }

  jumpToPhase(target) {
    if (!this.weather) return;
    if (target === 'morning') {
      this.weather.setTime(8.5);
      if (this.peacefulDayActive && this.monsters) {
        this.monsters.clearAll();
      }
      this._clearMidnightStashes();
      this.hourZeroState = 'day';
      this.audio?.play('sleep_chime', { volume: 0.7 });
      this.cb.showToast?.('☀️ صباح الخرطوم 08:30 — الشوارع آمنة للشغل والتجوال!', '#fde047');
    } else if (target === 'midnight') {
      this.weather.setTime(23.55);
      this.hourZeroState = 'day';
      this.audio?.play('siren', { volume: 0.55 });
      this.cb.showToast?.('🕛 اقتربت ساعة الصفر 00:00 — استعد للمغامرة والغنائم المضاعفة!', '#f87171');
    }
  }

  // ==================== ONLINE RP EVENT HANDLER ====================
  handleRemoteEvent(ev) {
    if (!ev || !ev.type) return false;
    if (ev.type === 'bankak_transfer') {
      const amt = Math.max(0, Math.round(Number(ev.amount) || 0));
      if (amt > 0) {
        this.cb.addCash?.(amt, `💳 تحويل بنكك من ${ev.from || 'صديقك'}`);
        this.logTransaction(`استلام بنكك من ${ev.from || 'صديقك'}`, amt);
        this.audio?.play('cash', { volume: 0.9 });
        this.echoPhone?.pushMessage('تطبيق بنكك', `تم إيداع ${amt} CP في حسابك من ${ev.from || 'صديقك'} بنجاح!`);
      }
      return true;
    }
    if (ev.type === 'rp_role') {
      this.cb.showToast?.(`🎭 اختار ${ev.by || 'صديقك'} دور: ${ev.roleName}`, '#fbbf24');
      return true;
    }
    if (ev.type === 'rp_police_alert') {
      this.audio?.play('siren', { volume: 0.6 });
      this.cb.showToast?.(`🚨 تنبيه مرور من ${ev.by || 'الشرطي'}: خفف السرعة وافتح الطريق!`, '#60a5fa');
      return true;
    }
    if (ev.type === 'rp_mechanic_repair') {
      if (this.vehicles?.vehicles) {
        for (const v of this.vehicles.vehicles) {
          v.engineHp = 100;
          v.fuel = Math.min(100, (v.fuel ?? 100) + 45);
          v.nitro = 100;
        }
      }
      this.audio?.play('reload', { volume: 0.75 });
      this.cb.showToast?.(`🔧 الميكانيكي ${ev.by || 'صديقك'} صلّح مكنة مركباتك (+100%) وزوّد البنزين!`, '#4ade80');
      return true;
    }
    return false;
  }

  // ==================== HOUR ZERO 00:00 MIDNIGHT STASHES ====================
  _createStashMesh(x, z, colorHex, reward, title) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.userData.noMerge = true;
    g.userData.neverCull = true;

    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.78, 1.05),
      new THREE.MeshLambertMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.4 })
    );
    crate.position.y = 0.55;

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.55, 28, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: colorHex, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
      })
    );
    beam.position.y = 14;
    beam.frustumCulled = false;

    g.add(crate, beam);
    g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
    this.root.add(g);
    return { mesh: g, crate, pos: new THREE.Vector3(x, 0, z), reward, title, collected: false };
  }

  _spawnMidnightStashes(isWeakMobile) {
    this._clearMidnightStashes();
    const spots = [
      { x: -16,  z: -216, reward: 420, title: 'كنز الصدع — المقرن (2.5x)' },
      { x: -124, z: -148, reward: 480, title: 'صندوق آثار توتي (2.5x)' },
      { x: 34,   z: -94,  reward: 360, title: 'غنيمة منتصف الليل — السوق العربي' }
    ];
    for (const s of spots) {
      this.midnightStashes.push(this._createStashMesh(s.x, s.z, 0xfacc15, s.reward, s.title));
    }
    // Spawn controlled rift guardians (only if Host or Solo)
    if (this.monsters && (!this.coop?.connected || this.coop.isHost)) {
      const cap = isWeakMobile ? 4 : 6;
      const guards = [
        ['stalker', -12, -206],
        ['mimic',   34,  -88],
        ['stalker', -116, -142],
        ['stalker', 180, -10],
        ['mimic',   -22, -222],
        ['stalker', 24,  -72]
      ];
      for (let i = 0; i < Math.min(cap, guards.length); i++) {
        if (this.monsters.monsters.length < cap) {
          this.monsters.spawn(guards[i][0], guards[i][1], guards[i][2]);
        }
      }
    }
  }

  _clearMidnightStashes() {
    for (const s of this.midnightStashes) {
      if (s.mesh) this.root.remove(s.mesh);
    }
    this.midnightStashes = [];
  }

  // ==================== INTERACTIONS (TEA STALLS & STASHES) ====================
  findNearbyAction(playerPos) {
    if (!playerPos) return null;
    for (const st of this.midnightStashes) {
      if (!st.collected && Math.hypot(playerPos.x - st.pos.x, playerPos.z - st.pos.z) < 4.2) {
        return { type: 'midnight_stash', ref: st, label: `فتح ${st.title}` };
      }
    }
    if (this.gossipStash && !this.gossipStash.collected) {
      if (Math.hypot(playerPos.x - this.gossipStash.pos.x, playerPos.z - this.gossipStash.pos.z) < 4.2) {
        return { type: 'gossip_stash', ref: this.gossipStash, label: `التقاط ${this.gossipStash.title}` };
      }
    }
    for (const t of this.teaStalls) {
      if (Math.hypot(playerPos.x - t.pos.x, playerPos.z - t.pos.z) < 4.3) {
        return { type: 'tea_stall', ref: t, label: `${t.name} — شاي وجبنة + شمار الشارع (25 CP)` };
      }
    }
    return null;
  }

  handleInteract(act) {
    if (!act) return false;
    if (act.type === 'tea_stall') {
      const stall = act.ref;
      if (stall.cd > 0) {
        this.cb.showToast?.(`☕ لسه شارب شاي قبل شوية! ارجع بعد ${Math.ceil(stall.cd)}ث`, '#fde047');
        return true;
      }
      stall.cd = 35;
      const bal = this.cb.getCash ? this.cb.getCash() : 0;
      if (bal >= 25) {
        this.cb.spendCash?.(25);
        this.logTransaction('شاي بالنعناع وجبنة — ست الشاي', -25);
      } else {
        this.cb.showToast?.('☕ ولا يهمك يا ولدي، كباية الشاي دي ضيافة مننا!', '#fde047');
      }
      this.cb.healPlayer?.(100, 45);
      this.cb.onDrinkTea?.();
      this.audio?.play('perk_drink', { volume: 0.9 });

      // Trigger Street Gossip ("Shamar")!
      if (Math.random() < 0.55) {
        this.surgeActive = true;
        this.refreshRides();
        this.cb.showSub?.(
          stall.name,
          'صحة وعافية! ' + TEA_GOSSIP_LINES[0],
          5800
        );
        this.echoPhone?.pushMessage('شمار ست الشاي ☕', 'في مشوار ترحال VIP بأجر مضاعف (2x) وصل في تطبيق ترحال الآن — الحق اقبله!');
      } else {
        if (this.gossipStash?.mesh) this.root.remove(this.gossipStash.mesh);
        const angle = Math.random() * Math.PI * 2;
        const gx = stall.pos.x + Math.cos(angle) * 32;
        const gz = stall.pos.z + Math.sin(angle) * 32;
        this.gossipStash = this._createStashMesh(gx, gz, 0x22d3ee, 220, 'طرد مفقود من شمار الشارع');
        this.cb.showSub?.(
          stall.name,
          'صحة وعافية! ' + TEA_GOSSIP_LINES[1],
          5800
        );
      }
      return true;
    }

    if (act.type === 'midnight_stash' || act.type === 'gossip_stash') {
      const st = act.ref;
      if (st.collected) return true;
      st.collected = true;
      if (st.mesh) this.root.remove(st.mesh);
      const mult = (act.type === 'midnight_stash' && this.role === 'merchant') ? 1.5 : 1.0;
      const reward = Math.round(st.reward * mult);
      this.cb.addCash?.(reward, `💎 ${st.title}`);
      this.logTransaction(st.title, reward);
      this.audio?.play('mission_complete', { volume: 0.9 });
      return true;
    }
    return false;
  }

  getPhoneSnapshot() {
    const h = this.weather ? this.weather.timeHours : 12;
    const hh = String(Math.floor(h) % 24).padStart(2, '0');
    const mm = String(Math.floor((h % 1) * 60)).padStart(2, '0');
    return {
      cash: this.cb.getCash ? this.cb.getCash() : 0,
      role: this.role,
      roleInfo: RP_ROLES[this.role],
      roleCd: Math.ceil(this._roleAbilityCd),
      solarInstalled: this.solarInstalled,
      souqShopLevel: this.souqShopLevel,
      ridesCompleted: this.ridesCompleted,
      availableRides: this.availableRides,
      activeRide: this.activeRide,
      transactions: this.transactions,
      coopConnected: !!(this.coop && this.coop.connected),
      friendName: this.coop?.friendStats?.name || 'صديقك',
      clockText: `${hh}:${mm}`,
      hourZeroState: this.hourZeroState,
      peacefulDayActive: this.peacefulDayActive
    };
  }

  // ==================== MAIN UPDATE TICK ====================
  update(dt, elapsed, focusPos, { isWeakMobile = false } = {}) {
    if (!focusPos) return;

    if (this._roleAbilityCd > 0) this._roleAbilityCd = Math.max(0, this._roleAbilityCd - dt);
    const tsCullSq = this._cullDistSq || (95 * 95);
    for (let i = 0; i < this.teaStalls.length; i++) {
      const t = this.teaStalls[i];
      if (t.cd > 0) t.cd = Math.max(0, t.cd - dt);
      const vis = ((focusPos.x - t.pos.x) ** 2 + (focusPos.z - t.pos.z) ** 2) <= tsCullSq;
      if (t.mesh.visible !== vis) t.mesh.visible = vis;
      if (vis) t.ring.rotation.z = elapsed * 0.7;
    }

    // Rotate stashes
    for (const s of this.midnightStashes) {
      if (!s.collected && s.crate) s.crate.rotation.y = elapsed * 1.8;
    }
    if (this.gossipStash && !this.gossipStash.collected && this.gossipStash.crate) {
      this.gossipStash.crate.rotation.y = elapsed * 2.1;
    }

    // Police lightbar sync & flash
    this._syncPoliceLightbar();
    if (this._sirenBar && this._sirenBar.visible) {
      this._sirenFlashT += dt * (this.sirenOn ? 9.5 : 2.5);
      const flip = Math.sin(this._sirenFlashT) > 0;
      this._policeRedMat.color.setHex(flip ? 0xff1e2d : 0x3f0a0f);
      this._policeBlueMat.color.setHex(flip ? 0x0b1f4a : 0x38bdf8);
    }

    // Driver role faster nitro recharge
    if (this.role === 'driver' && this.vehicles?.activeVehicle) {
      const v = this.vehicles.activeVehicle;
      if (v.nitro < 100 && !v.nitroActive) {
        v.nitro = Math.min(100, v.nitro + dt * 10.5);
      }
    }

    // Sync Khartoum 24h clock to EchoPhone status bar
    if (this.weather && this.echoPhone?.setGameClock) {
      const h = this.weather.timeHours;
      const totalMin = Math.floor(h * 60);
      if (totalMin !== this._lastPhoneClockMin) {
        this._lastPhoneClockMin = totalMin;
        const hh = String(Math.floor(h) % 24).padStart(2, '0');
        const mm = String(Math.floor((h % 1) * 60)).padStart(2, '0');
        const tag = this.hourZeroState === 'active' ? 'ساعة الصفر' : (this.hourZeroState === 'warning' ? 'إنذار 00:00' : 'الخرطوم');
        this.echoPhone.setGameClock(`${hh}:${mm}`, tag);
      }
    }

    // Passive Income (Solar + Souq Shops)
    if (this.solarInstalled || this.souqShopLevel > 0) {
      this._incomeAcc += dt;
      if (this._incomeAcc >= 38) {
        this._incomeAcc = 0;
        const solarGain = this.solarInstalled ? 45 : 0;
        const shopBase = this.souqShopLevel * 55;
        const shopGain = this.role === 'merchant' ? Math.round(shopBase * 1.5) : shopBase;
        const total = solarGain + shopGain;
        if (total > 0) {
          this.cb.addCash?.(total, '💳 دخل تلقائي (الطاقة الشمسية / السوق)');
          this.logTransaction('عائد تلقائي (السوق والطاقة)', total);
        }
      }
    }

    // Peaceful Day <-> Hour Zero 00:00 Cycle (in Freeroam!)
    if (this.peacefulDayActive && this.weather) {
      const h = this.weather.timeHours;
      const inWarning = (h >= 23.4 && h < 24.0);
      const inHourZero = (h >= 0.0 && h < 5.0);

      if (inWarning && this.hourZeroState === 'day') {
        this.hourZeroState = 'warning';
        this.audio?.play('siren', { volume: 0.72 });
        this.cb.showSub?.(
          '⚠️ إنذار ساعة الصفر 00:00',
          'بقيت لحظات على منتصف الليل! ارجع حوشك الآمن ونُم للصباح لتواصل بسلام، أو اسهر برة لاصطياد كنوز الصدع المضاعفة (2.5x CP)!',
          7500,
          true
        );
      } else if (inHourZero && this.hourZeroState !== 'active') {
        this.hourZeroState = 'active';
        this.survivedMidnightOutside = false;
        this._spawnMidnightStashes(isWeakMobile);
        this.audio?.play('wave_horn', { volume: 0.8 });
        this.cb.showSub?.(
          '🕛 بدأت ساعة الصفر 00:00!',
          'ظهرت 3 كنوز كوشية ذهبية في المقرن وتوتي والسوق العربي — اصطدها وارجع لحوشك قبل الفجر (05:00)!',
          7000,
          true
        );
      } else if (!inWarning && !inHourZero && this.hourZeroState !== 'day') {
        const wasActive = (this.hourZeroState === 'active');
        this.hourZeroState = 'day';
        this._clearMidnightStashes();
        if (this.monsters) this.monsters.clearAll();
        if (wasActive) {
          this.cb.addCash?.(250, '🌅 صمود حتى فجر الخرطوم');
          this.logTransaction('مكافأة الصمود حتى الفجر', 250);
          this.audio?.play('mission_complete', { volume: 0.85 });
          this.cb.showSub?.('☀️ طلع الفجر — الخرطوم آمنة مجدداً', 'اختفت الأصداء وعادت الحياة لشوارع الخرطوم! واصل شغلك وتجوالك بسلام.', 6000);
        }
      }
    }

    // Animate departing passenger waving goodbye for 5 seconds after dropoff
    if (this._passenger && this._passenger.departTimer > 0) {
      this._passenger.departTimer -= dt;
      this._passenger.root.visible = true;
      this._passenger.armRPivot.rotation.z = -2.65 + Math.sin(elapsed * 9.5) * 0.38;
      this._passenger.root.lookAt(focusPos.x, 0, focusPos.z);
      if (this._passenger.departTimer <= 0 && !this.activeRide) {
        this._passenger.root.visible = false;
      }
    }

    // Active Tirhal Ride tracking + 3D Waving Passenger Boarding!
    if (this.activeRide) {
      const r = this.activeRide;
      const target = (r.stage === 'dropoff') ? r.to : r.from;
      const dist = Math.hypot(focusPos.x - target.x, focusPos.z - target.z);
      this._beaconGroup.visible = true;
      this._beaconGroup.position.set(target.x, 0, target.z);
      this._beaconRing.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.08);

      if (r.stage === 'pickup') {
        if (this._passenger) {
          this._passenger.root.visible = true;
          this._passenger.root.lookAt(focusPos.x, 0, focusPos.z);
          // Enthusiastic wave when driver approaches!
          const waveSpeed = dist < 24 ? 11.0 : 5.5;
          this._passenger.armRPivot.rotation.z = -2.6 + Math.sin(elapsed * waveSpeed) * 0.42;
        }
        const hint = dist < 20 ? ' • اضرب بوري [H] أو قِف جنبه!' : '';
        this._setBanner(`🚕 ترحال: الراكب بيلوّح في ${r.from.name} (${Math.round(dist)}م)${hint}`, '#22c55e');
        if (dist < 10.5) {
          r.stage = 'boarding';
        }
      } else if (r.stage === 'boarding') {
        this._setBanner(`🚶 الراكب يتجه نحو مركبتك الآن — انتظر لحظة...`, '#4ade80');
        if (this._passenger) {
          this._passenger.root.visible = true;
          const pp = this._passenger.root.position;
          const dx = focusPos.x - pp.x;
          const dz = focusPos.z - pp.z;
          const pDist = Math.hypot(dx, dz);
          if (pDist > 2.4 && pDist < 28) {
            const step = Math.min(pDist, 5.4 * dt);
            pp.x += (dx / pDist) * step;
            pp.z += (dz / pDist) * step;
            this._passenger.root.lookAt(focusPos.x, 0, focusPos.z);
            this._passenger.armRPivot.rotation.z = Math.sin(elapsed * 12) * 0.35;
            this._passenger.body.position.y = 0.72 + Math.abs(Math.sin(elapsed * 12)) * 0.06;
          } else {
            this._passenger.root.visible = false;
            r.stage = 'dropoff';
            this._beaconRingMat.color.setHex(0xf59e0b);
            this._beaconBeamMat.color.setHex(0xf59e0b);
            this.audio?.play('horn', { volume: 0.45 });
            this.cb.onTirhalVoice?.('board');
            this.cb.showSub?.(`🚕 راكب ترحال ← ${r.to.name}`, '«السلام عليكم يا كابتن، كيف الأحوال؟ بالله على الوجهة سريع لو سمحت.»', 4800);
          }
        } else {
          r.stage = 'dropoff';
        }
      } else {
        this._setBanner(`🏁 ترحال: وصّل الراكب إلى ${r.to.name} • ${Math.round(dist)}م (${r.fare} CP)`, '#f59e0b');
        if (dist < 10.5) {
          const roleMult = (this.role === 'driver') ? 1.35 : 1.0;
          const totalFare = Math.round(r.fare * roleMult);
          this.ridesCompleted++;
          this._saveProgress();
          if (this._passenger) {
            this._passenger.root.position.set(r.to.x + 2.6, 0, r.to.z + 1.8);
            this._passenger.root.visible = true;
            this._passenger.departTimer = 5.0;
          }
          this.activeRide = null;
          this._beaconGroup.visible = false;
          this._setBanner('');
          this.cb.addCash?.(totalFare, `🚕 اكتمل مشوار ${r.to.name}`);
          this.logTransaction(`مشوار ترحال: ${r.from.name} ← ${r.to.name}`, totalFare);
          this.audio?.play('cash', { volume: 0.85 });
          this.cb.onTirhalVoice?.('arrive');
          this.cb.showSub?.(`🚕 راكب ترحال — وصلنا ${r.to.name}`, '«تسلم يا أصلي، سواقتك رايقة والله! حوّلت ليك القروش في بنكك.»', 4800);
          this.refreshRides();
        }
      }
    } else if (this.hourZeroState === 'warning') {
      this._setBanner('⚠️ إنذار ساعة الصفر 00:00 — ارجع الحوش أو استعد للغنائم!', '#f59e0b');
    } else if (this.hourZeroState === 'active') {
      const rem = this.midnightStashes.filter((s) => !s.collected).length;
      this._setBanner(`🕛 ساعة الصفر 00:00 نشطة • كنوز متبقية: ${rem}/3 (2.5x CP)`, '#ef4444');
    } else {
      this._setBanner('');
    }
  }
}

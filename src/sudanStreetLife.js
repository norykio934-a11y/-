import * as THREE from 'three';

// ==================== V68: SUDAN STREET LIFE, AUTHENTIC ADHAN SYSTEM, SABEEL, FOUL CARTS & AMBIENCE ====================
// Zero-lag mobile design: low-poly Lambert meshes, no shadow casting, no fake robotic Adhan!

const ADHAN_PREF_KEY = 'echoes_khartoum_adhan_pref_v68';
const IDB_NAME = 'EchoesKhartoumAdhanDB';
const IDB_STORE = 'audioBlobs';

export const KHARTOUM_PRAYERS = [
  { id: 'fajr',    name: 'الفجر',   hour: 5.00,  label: '05:00' },
  { id: 'dhuhr',   name: 'الظهر',   hour: 12.25, label: '12:15' },
  { id: 'asr',     name: 'العصر',   hour: 15.50, label: '15:30' },
  { id: 'maghrib', name: 'المغرب',  hour: 18.17, label: '18:10' },
  { id: 'isha',    name: 'العشاء',  hour: 19.50, label: '19:30' }
];

export const KHARTOUM_MOSQUES = [
  { name: 'مسجد حي النصر الكبير',    x: 204,  z: -10 },
  { name: 'المسجد الكبير — السوق',    x: 34,   z: -86 },
  { name: 'مسجد المعمورة',            x: 272,  z: 272 },
  { name: 'مسجد الفتيحاب الكبير',     x: -316, z: 148 },
  { name: 'مسجد النيلين — أم درمان',  x: -252, z: -146 }
];

const CONDUCTOR_STOPS = [
  {
    name: 'كمساري موقف السوق العربي',
    x: 26, z: -86,
    lines: [
      '«السوق العربي.. بحري سيدة.. فاضل نفرين بس اركب يا زول!»',
      '«جاكسون.. العمارات.. شارع عبيد ختم.. سريع يا جماعة!»',
      '«أم درمان الشهداء.. الكبري فاضي الليلة.. يلا طوالي!»'
    ]
  },
  {
    name: 'كمساري حي النصر وسوق ستة',
    x: 228, z: -45,
    lines: [
      '«حي النصر.. سوق ستة الحاج يوسف.. شارع واحد!»',
      '«كبري المنشية.. الخرطوم بحري.. اركب سريع يا طيب!»'
    ]
  },
  {
    name: 'كمساري أم درمان',
    x: -250, z: -146,
    lines: [
      '«الموردة.. الفتيحاب.. السوق الشعبي.. يلا يا جماعة!»',
      '«المقرن.. شارع النيل.. السوق العربي.. فاضل كرسي واحد!»'
    ]
  }
];

// Lightweight IndexedDB helper so player can attach a verified local Adhan MP3 directly inside the game phone!
function openAdhanDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('no idb')); return; }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveAdhanBlob(key, blob, fileName) {
  const db = await openAdhanDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put({ blob, fileName, savedAt: Date.now() }, key);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function loadAdhanBlob(key) {
  try {
    const db = await openAdhanDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch (_) {
    return null;
  }
}

export class SudanStreetLifeManager {
  constructor(scene, { weather, audio, carRadio, safeHouse, horrorAtmo, cityDensity, sudanWorld, echoPhone, callbacks = {} }) {
    this.scene = scene;
    this.weather = weather;
    this.audio = audio;
    this.carRadio = carRadio;
    this.safeHouse = safeHouse;
    this.horrorAtmo = horrorAtmo;
    this.cityDensity = cityDensity;
    this.sudanWorld = sudanWorld;
    this.echoPhone = echoPhone;
    this.cb = callbacks;

    this.root = new THREE.Group();
    this.root.name = 'SudanStreetLifeRoot';
    this.root.userData.noMerge = true;
    this.root.userData.neverCull = true;
    this.root.userData.isDynamicEntity = true;
    this.scene.add(this.root);

    // 1. Adhan State (100% Authentic Audio Only — NEVER robotic TTS!)
    this.adhanEnabled = true;
    this.adhanVolume = 0.85;
    this._loadPrefs();
    this._bundledAdhanOk = true;      // Embedded authentic Makkah Adhan (src/adhanAudioData.js + /audio/adhan.mp3)
    this._bundledFajrOk = false;
    this._customAdhanUrl = null;
    this._customAdhanName = '';
    this._embeddedBlobUrl = null;
    this._embeddedBytes = null;
    this._embeddedLoadPromise = null;
    // Persistent reusable HTML5 Audio element (stays unlocked across sessions on Android/iOS/PC!)
    this._adhanAudioEl = typeof Audio !== 'undefined' ? new Audio() : null;
    if (this._adhanAudioEl) {
      this._adhanAudioEl.preload = 'auto';
      this._adhanAudioEl.playsInline = true;
    }
    this._adhanBufCache = new Map();
    this._adhanSrcNode = null;
    this._adhanGainNode = null;
    this._pendingTapPrayer = null;
    this._pendingTapFocus = null;
    this.adhanPlaying = false;
    this.activePrayerName = '';
    this._wasRadioPlayingBeforeAdhan = false;
    this._lastTriggeredPrayerDayKey = '';
    this._lastClockHour = null;
    this._dayCounter = 0;

    // 2. Khartoum Street Vitals (Heat / Thirst / Fullness)
    this.thirst = 100;
    this.fullness = 100;
    this.temperatureC = 34;
    this._thirstWarnCd = 0;
    this._hungerWarnCd = 0;
    this._vitalsUiTick = 0;
    this._lastVitalsHtml = '';

    // 3. Interactive Street Props
    this.sabeels = [];
    this.foulCarts = [];

    // 4. Street Ambience & Bus Conductors & Evening Blackouts
    this._ambNodes = null;
    this._conductorCd = 18;
    this._blackoutCd = 95;

    this._buildVitalsHud();
    this._buildAdhanBanner();
    this._buildWaterSabeels();
    this._buildFoulCarts();
    this._probeAdhanSources();
    setTimeout(() => this.preloadAdhan(), 900);
  }

  _loadPrefs() {
    try {
      const raw = localStorage.getItem(ADHAN_PREF_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.enabled === 'boolean') this.adhanEnabled = d.enabled;
      if (typeof d.volume === 'number') this.adhanVolume = Math.max(0.15, Math.min(1.0, d.volume));
    } catch (_) {}
  }

  _savePrefs() {
    try {
      localStorage.setItem(ADHAN_PREF_KEY, JSON.stringify({
        enabled: this.adhanEnabled,
        volume: this.adhanVolume
      }));
    } catch (_) {}
  }

  async _probeAdhanSources() {
    // Check if player saved a verified MP3 in IndexedDB
    const saved = await loadAdhanBlob('main_adhan');
    if (saved && saved.blob) {
      if (this._customAdhanUrl) URL.revokeObjectURL(this._customAdhanUrl);
      this._customAdhanUrl = URL.createObjectURL(saved.blob);
      this._customAdhanName = saved.fileName || 'ملف أذان محفوظ';
    }
    // Bundled public/audio/adhan.mp3 is included in V68; optionally probe adhan_fajr.mp3
    this._bundledAdhanOk = true;
    try {
      const r2 = await fetch('/audio/adhan_fajr.mp3', { method: 'HEAD' });
      const ct2 = (r2.headers.get('content-type') || '').toLowerCase();
      this._bundledFajrOk = r2.ok && (ct2.includes('audio') || ct2.includes('octet-stream') || Number(r2.headers.get('content-length') || 0) > 8000);
    } catch (_) {
      this._bundledFajrOk = false;
    }
  }

  async attachLocalAdhanFile(file) {
    if (!file) return { ok: false, msg: 'لم يتم اختيار ملف' };
    this._adhanBufCache.clear();
    try {
      await saveAdhanBlob('main_adhan', file, file.name);
      if (this._customAdhanUrl) URL.revokeObjectURL(this._customAdhanUrl);
      this._customAdhanUrl = URL.createObjectURL(file);
      this._customAdhanName = file.name;
      this.cb.showToast?.(`🕌 تم حفظ صوت الأذان (${file.name}) بنجاح!`, '#4ade80');
      return { ok: true, msg: `تم الحفظ: ${file.name}` };
    } catch (_) {
      if (this._customAdhanUrl) URL.revokeObjectURL(this._customAdhanUrl);
      this._customAdhanUrl = URL.createObjectURL(file);
      this._customAdhanName = file.name;
      return { ok: true, msg: `تم التحميل للجلسة: ${file.name}` };
    }
  }

  async _ensureEmbeddedReady() {
    if (this._embeddedBlobUrl && this._embeddedBytes) return this._embeddedBlobUrl;
    if (this._embeddedLoadPromise) return this._embeddedLoadPromise;
    this._embeddedLoadPromise = (async () => {
      try {
        const mod = await import('./adhanAudioData.js');
        const bytes = mod.decodeEmbeddedAdhanBytes();
        this._embeddedBytes = bytes;
        const blob = new Blob([bytes], { type: 'audio/mpeg' });
        this._embeddedBlobUrl = URL.createObjectURL(blob);
        if (this._adhanAudioEl && !this._adhanAudioEl.src) {
          this._adhanAudioEl.src = this._embeddedBlobUrl;
          this._adhanAudioEl.load();
        }
        return this._embeddedBlobUrl;
      } catch (_) {
        return '/audio/adhan.mp3';
      }
    })();
    return this._embeddedLoadPromise;
  }

  preloadAdhan() {
    // Load embedded Makkah Adhan chunk immediately on game start (fast local blob URL + optional WebAudio buffer!)
    this._ensureEmbeddedReady().then((url) => {
      if (url && !this._adhanBufCache.has(url)) {
        this._decodeBufferNonBlocking(url);
      }
    }).catch(() => {});
  }

  async _decodeBufferNonBlocking(url) {
    if (this._adhanBufCache.has(url)) return this._adhanBufCache.get(url);
    try {
      const ctx = this.audio?.ctx;
      if (!ctx) return null;
      let arr = null;
      if (url === this._embeddedBlobUrl && this._embeddedBytes) {
        arr = this._embeddedBytes.buffer.slice(0);
      } else {
        const resp = await fetch(url);
        if (!resp.ok) return null;
        const ct = (resp.headers.get('content-type') || '').toLowerCase();
        if (ct.includes('text/html')) return null;
        arr = await resp.arrayBuffer();
      }
      if (!arr || arr.byteLength < 2048) return null;
      const decoded = await ctx.decodeAudioData(arr);
      this._adhanBufCache.set(url, decoded);
      return decoded;
    } catch (_) {
      return null;
    }
  }

  hasAuthenticAdhanAudio() {
    return true;
  }

  _pickAdhanUrl(prayerId) {
    if (this._customAdhanUrl) return this._customAdhanUrl;
    if (prayerId === 'fajr' && this._bundledFajrOk) return '/audio/adhan_fajr.mp3';
    if (this._embeddedBlobUrl) return this._embeddedBlobUrl;
    return '/audio/adhan.mp3';
  }

  _nearestMosque(pos) {
    let best = KHARTOUM_MOSQUES[0];
    let bestDist = Infinity;
    if (!pos) return { mosque: best, dist: 120 };
    for (let i = 0; i < KHARTOUM_MOSQUES.length; i++) {
      const m = KHARTOUM_MOSQUES[i];
      const d = Math.hypot(pos.x - m.x, pos.z - m.z);
      if (d < bestDist) { bestDist = d; best = m; }
    }
    return { mosque: best, dist: bestDist };
  }

  // ==================== UI: VITALS PILL & ADHAN BANNER ====================
  _buildVitalsHud() {
    document.getElementById('sudan-vitals-pill')?.remove();
    const el = document.createElement('div');
    el.id = 'sudan-vitals-pill';
    el.style.cssText = `
      position: fixed; top: 90px; left: 12px; z-index: 36;
      display: none; align-items: center; gap: 8px;
      padding: 4px 10px; border-radius: 10px;
      background: rgba(9, 14, 24, 0.78); color: #e2e8f0;
      border: 1px solid rgba(148, 163, 184, 0.28);
      font-family: inherit; font-size: 11px; font-weight: 700;
      direction: rtl; pointer-events: none;
    `;
    document.body.appendChild(el);
    this._vitalsEl = el;
  }

  _buildAdhanBanner() {
    document.getElementById('sudan-adhan-banner')?.remove();
    const el = document.createElement('div');
    el.id = 'sudan-adhan-banner';
    el.style.cssText = `
      position: fixed; top: 14px; left: 50%; transform: translateX(-50%);
      z-index: 65; display: none; align-items: center; gap: 10px;
      padding: 7px 16px; border-radius: 999px;
      background: linear-gradient(90deg, rgba(6, 78, 59, 0.94), rgba(15, 23, 42, 0.94));
      color: #ecfdf5; border: 1.5px solid rgba(52, 211, 153, 0.8);
      font-family: inherit; font-size: 12.5px; font-weight: 800;
      direction: rtl; pointer-events: none; cursor: default;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
    `;
    el.onclick = () => {
      if (this._pendingTapPrayer) {
        const p = this._pendingTapPrayer;
        const f = this._pendingTapFocus;
        this._pendingTapPrayer = null;
        this._pendingTapFocus = null;
        this.triggerAdhan(p, f, true);
      }
    };
    document.body.appendChild(el);
    this._adhanBannerEl = el;
  }

  _showAdhanBanner(text, autoHideMs = 0, clickable = false) {
    if (!this._adhanBannerEl) return;
    clearTimeout(this._adhanBannerTimer);
    if (!text) {
      this._adhanBannerEl.style.display = 'none';
      this._adhanBannerEl.style.pointerEvents = 'none';
      this._adhanBannerEl.style.cursor = 'default';
      return;
    }
    this._adhanBannerEl.textContent = text;
    this._adhanBannerEl.style.display = 'inline-flex';
    this._adhanBannerEl.style.pointerEvents = clickable ? 'auto' : 'none';
    this._adhanBannerEl.style.cursor = clickable ? 'pointer' : 'default';
    if (autoHideMs > 0) {
      this._adhanBannerTimer = setTimeout(() => {
        if (!this.adhanPlaying && this._adhanBannerEl) {
          this._adhanBannerEl.style.display = 'none';
          this._adhanBannerEl.style.pointerEvents = 'none';
        }
      }, autoHideMs);
    }
  }

  // ==================== 3D WATER SABEELS (أزيار السبيل) ====================
  _buildWaterSabeels() {
    const spots = [
      { id: 'sab_nasr',   name: 'سبيل مسجد حي النصر (مجاني)',   x: 212.5, z: -10 },
      { id: 'sab_nile',   name: 'سبيل شارع النيل (مجاني)',       x: -6.8,  z: -52 },
      { id: 'sab_souq',   name: 'سبيل السوق العربي (مجاني)',     x: 22.8,  z: -92 },
      { id: 'sab_uni',    name: 'سبيل جامعة الخرطوم (مجاني)',    x: 28.0,  z: 52 },
      { id: 'sab_omd',    name: 'سبيل أم درمان القديمة (مجاني)', x: -246,  z: -142 }
    ];

    const clayMat  = new THREE.MeshLambertMaterial({ color: 0xb45309 });
    const standMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const lidMat   = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
    const shadeMat = new THREE.MeshLambertMaterial({ color: 0x0f766e });

    const standGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.65, 8);
    const zeerGeo  = new THREE.SphereGeometry(0.34, 10, 8);
    const lidGeo   = new THREE.CylinderGeometry(0.24, 0.24, 0.06, 8);
    const postGeo  = new THREE.CylinderGeometry(0.035, 0.035, 2.1, 6);
    const roofGeo  = new THREE.BoxGeometry(1.35, 0.08, 1.15);
    const ringGeo  = new THREE.RingGeometry(1.25, 1.5, 18);
    ringGeo.rotateX(-Math.PI / 2);

    for (const s of spots) {
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z);
      g.userData.noMerge = true;
      g.userData.neverCull = true;

      const stand = new THREE.Mesh(standGeo, standMat); stand.position.set(0, 0.32, 0);
      const zeer = new THREE.Mesh(zeerGeo, clayMat);    zeer.position.set(0, 0.88, 0); zeer.scale.set(1, 1.25, 1);
      const lid = new THREE.Mesh(lidGeo, lidMat);       lid.position.set(0, 1.32, 0);

      const p1 = new THREE.Mesh(postGeo, standMat);     p1.position.set(-0.55, 1.05, -0.42);
      const p2 = new THREE.Mesh(postGeo, standMat);     p2.position.set(0.55, 1.05, -0.42);
      const roof = new THREE.Mesh(roofGeo, shadeMat);   roof.position.set(0, 2.12, -0.05); roof.rotation.x = 0.1;

      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false
      }));
      ring.position.y = 0.07;

      g.add(stand, zeer, lid, p1, p2, roof, ring);
      g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
      this.root.add(g);

      this.sabeels.push({ ...s, mesh: g, pos: new THREE.Vector3(s.x, 0, s.z), ring, cd: 0 });
    }
  }

  // ==================== 3D FOUL & TA'AMIYA CARTS (عربات الفول والطعمية) ====================
  _buildFoulCarts() {
    const spots = [
      { id: 'foul_nasr', name: 'عربة فول وطعمية العم بابكر — حي النصر', x: 223.5, z: -26, rotY: Math.PI / 2 },
      { id: 'foul_souq', name: 'عربة فول مصلّح وطعمية — السوق العربي',  x: 44.5,  z: -74, rotY: -Math.PI / 2 },
      { id: 'foul_nile', name: 'عربة فول الكورنيش — شارع النيل',         x: -8.5,  z: -66, rotY: Math.PI / 2 }
    ];

    const bodyMat   = new THREE.MeshLambertMaterial({ color: 0x15803d });
    const trimMat   = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const steelMat  = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
    const wheelMat  = new THREE.MeshLambertMaterial({ color: 0x1e293b });

    const bodyGeo   = new THREE.BoxGeometry(1.75, 0.95, 0.95);
    const potGeo    = new THREE.CylinderGeometry(0.22, 0.18, 0.36, 10);
    const panGeo    = new THREE.CylinderGeometry(0.24, 0.22, 0.1, 10);
    const roofGeo   = new THREE.BoxGeometry(2.05, 0.1, 1.35);
    const poleGeo   = new THREE.CylinderGeometry(0.035, 0.035, 1.35, 6);
    const wheelGeo  = new THREE.CylinderGeometry(0.26, 0.26, 0.1, 10);
    wheelGeo.rotateX(Math.PI / 2);
    const ringGeo   = new THREE.RingGeometry(1.5, 1.82, 20);
    ringGeo.rotateX(-Math.PI / 2);

    for (const s of spots) {
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z);
      g.rotation.y = s.rotY;
      g.userData.noMerge = true;
      g.userData.neverCull = true;

      const body = new THREE.Mesh(bodyGeo, bodyMat);   body.position.set(0, 0.72, 0);
      const pot = new THREE.Mesh(potGeo, steelMat);    pot.position.set(-0.42, 1.36, 0);
      const pan = new THREE.Mesh(panGeo, wheelMat);    pan.position.set(0.42, 1.24, 0);
      const roof = new THREE.Mesh(roofGeo, trimMat);   roof.position.set(0, 2.48, 0);

      const p1 = new THREE.Mesh(poleGeo, steelMat); p1.position.set(-0.82, 1.8, -0.42);
      const p2 = new THREE.Mesh(poleGeo, steelMat); p2.position.set(0.82, 1.8, -0.42);
      const p3 = new THREE.Mesh(poleGeo, steelMat); p3.position.set(-0.82, 1.8, 0.42);
      const p4 = new THREE.Mesh(poleGeo, steelMat); p4.position.set(0.82, 1.8, 0.42);

      const w1 = new THREE.Mesh(wheelGeo, wheelMat); w1.position.set(-0.62, 0.26, 0.5);
      const w2 = new THREE.Mesh(wheelGeo, wheelMat); w2.position.set(0.62, 0.26, 0.5);

      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
        color: 0x4ade80, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false
      }));
      ring.position.y = 0.08;

      g.add(body, pot, pan, roof, p1, p2, p3, p4, w1, w2, ring);
      g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
      this.root.add(g);

      this.foulCarts.push({ ...s, mesh: g, pos: new THREE.Vector3(s.x, 0, s.z), ring, cd: 0 });
    }
  }

  // ==================== V74.1 UNBREAKABLE ADHAN ENGINE (EMBEDDED BLOB HTML5 + DIRECT WEBAUDIO) ====================
  _playViaWebAudioBuffer(buf, targetVol) {
    const ctx = this.audio?.ctx;
    if (!ctx || !buf) return false;
    try {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(targetVol, ctx.currentTime);
      src.connect(gain);
      // Connect directly to ctx.destination so compressor/master ducking never mutes the Adhan!
      gain.connect(ctx.destination);
      src.onended = () => {
        if (this._adhanSrcNode === src) this.stopAdhan(true);
      };
      this._adhanSrcNode = src;
      this._adhanGainNode = gain;
      src.start(0);
      return true;
    } catch (_) {
      return false;
    }
  }

  triggerAdhan(prayer, focusPos, isManualTest = false) {
    if (!prayer) prayer = KHARTOUM_PRAYERS[3]; // default Maghrib for test
    const { mosque, dist } = this._nearestMosque(focusPos);

    this.activePrayerName = prayer.name;
    this.stopAdhan(false);
    this._pendingTapPrayer = null;
    this._pendingTapFocus = null;

    // Pause car radio out of respect while Adhan is playing
    this._wasRadioPlayingBeforeAdhan = !!(this.carRadio && this.carRadio.playing);
    if (this._wasRadioPlayingBeforeAdhan) this.carRadio.stop();

    const distFactor = Math.max(0.62, Math.min(1.0, 1.0 - (dist / 480) * 0.38));
    const targetVol = Math.max(0.35, Math.min(1.0, this.adhanVolume * distFactor));

    this.adhanPlaying = true;
    this._showAdhanBanner(`🕌 يرفع الآن أذان ${prayer.name} — ${mosque.name}`, 0, false);

    // Ensure WebAudio context is awake (non-blocking — never await _preloadAll!)
    if (this.audio?.ctx && this.audio.ctx.state === 'suspended') {
      this.audio.ctx.resume().catch(() => {});
    }

    const startPlaybackWithUrl = (url) => {
      if (!this.adhanPlaying) return;

      // Engine 1: Persistent HTML5 <audio> (100% native MPEG-2 16kHz MP3 support, preserves click gesture synchronously!)
      const el = this._adhanAudioEl || (typeof Audio !== 'undefined' ? new Audio() : null);
      if (el) {
        this._adhanAudioEl = el;
        el.onended = () => this.stopAdhan(true);
        el.onerror = null;
        if (el.src !== url && !el.src.endsWith(url)) {
          el.src = url;
        }
        try { el.currentTime = 0; } catch (_) {}
        el.volume = targetVol;

        const playPromise = el.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise.then(() => {
            // Playing cleanly via HTML5 Audio!
          }).catch(async () => {
            // Engine 2: Fall back to unlocked WebAudio AudioContext
            const buf = await this._decodeBufferNonBlocking(url);
            if (buf && this.adhanPlaying && this._playViaWebAudioBuffer(buf, targetVol)) return;
            // Engine 3: Tap-to-play banner if browser strictly blocked automatic playback
            this.stopAdhan(false);
            this._pendingTapPrayer = prayer;
            this._pendingTapFocus = focusPos;
            this._showAdhanBanner(`🕌 حان أذان ${prayer.name} — اضغط هنا لتشغيل صوت الأذان 🔊`, 18000, true);
          });
        }
        return;
      }

      // If HTML5 Audio unavailable, use WebAudio directly
      this._decodeBufferNonBlocking(url).then((buf) => {
        if (!buf || !this.adhanPlaying || !this._playViaWebAudioBuffer(buf, targetVol)) {
          this.stopAdhan(false);
        }
      });
    };

    // Fast path: if custom file or embedded Blob URL is ALREADY ready, call el.play() SYNCHRONOUSLY inside click gesture!
    if (this._customAdhanUrl) {
      startPlaybackWithUrl(this._customAdhanUrl);
      return true;
    }
    if (prayer.id === 'fajr' && this._bundledFajrOk) {
      startPlaybackWithUrl('/audio/adhan_fajr.mp3');
      return true;
    }
    if (this._embeddedBlobUrl) {
      startPlaybackWithUrl(this._embeddedBlobUrl);
      return true;
    }

    // Lazy path (only if user clicks before preload finishes): load embedded chunk (~20ms) then play immediately!
    this._ensureEmbeddedReady().then((blobUrl) => {
      startPlaybackWithUrl(blobUrl || '/audio/adhan.mp3');
    });
    return true;
  }

  stopAdhan(resumeRadio = true) {
    if (this._adhanSrcNode) {
      try { this._adhanSrcNode.onended = null; this._adhanSrcNode.stop(); } catch (_) {}
      this._adhanSrcNode = null;
    }
    if (this._adhanGainNode) {
      try { this._adhanGainNode.disconnect(); } catch (_) {}
      this._adhanGainNode = null;
    }
    if (this._adhanAudioEl) {
      try {
        this._adhanAudioEl.onended = null;
        this._adhanAudioEl.pause();
        this._adhanAudioEl.currentTime = 0;
      } catch (_) {}
    }
    const wasPlaying = this.adhanPlaying;
    this.adhanPlaying = false;
    if (wasPlaying) this._showAdhanBanner('');
    if (resumeRadio && this._wasRadioPlayingBeforeAdhan && this.carRadio) {
      this._wasRadioPlayingBeforeAdhan = false;
      try { this.carRadio.start(); } catch (_) {}
    } else if (!resumeRadio) {
      this._wasRadioPlayingBeforeAdhan = false;
    }
  }

  setAdhanEnabled(on) {
    this.adhanEnabled = !!on;
    if (!this.adhanEnabled) this.stopAdhan(true);
    this._savePrefs();
  }

  setAdhanVolume(vol) {
    this.adhanVolume = Math.max(0.2, Math.min(1.0, Number(vol) || 0.85));
    if (this._adhanAudioEl && this.adhanPlaying) {
      this._adhanAudioEl.volume = this.adhanVolume;
    }
    if (this._adhanGainNode && this.audio?.ctx) {
      this._adhanGainNode.gain.setTargetAtTime(this.adhanVolume, this.audio.ctx.currentTime, 0.1);
    }
    this._savePrefs();
  }

  // ==================== LIGHTWEIGHT WEBAUDIO STREET AMBIENCE ====================
  _ensureAmbienceNodes() {
    if (this._ambNodes || !this.audio || !this.audio.ctx || this.audio.ctx.state !== 'running') return;
    try {
      const ctx = this.audio.ctx;
      const master = this.audio.master || ctx.destination;

      // Create 2-second soft pink-ish noise buffer once for Nile breeze & Souq murmur
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.015) * 0.65;
      }

      // 1. Nile gentle waves (lowpass 380Hz)
      const nileSrc = ctx.createBufferSource();
      nileSrc.buffer = buf; nileSrc.loop = true;
      const nileFilter = ctx.createBiquadFilter();
      nileFilter.type = 'lowpass'; nileFilter.frequency.value = 380;
      const nileGain = ctx.createGain(); nileGain.gain.value = 0.0001;
      nileSrc.connect(nileFilter); nileFilter.connect(nileGain); nileGain.connect(master);
      nileSrc.start();

      // 2. Souq Al-Arabi daytime bustle (bandpass 680Hz)
      const souqSrc = ctx.createBufferSource();
      souqSrc.buffer = buf; souqSrc.loop = true;
      const souqFilter = ctx.createBiquadFilter();
      souqFilter.type = 'bandpass'; souqFilter.frequency.value = 680; souqFilter.Q.value = 1.4;
      const souqGain = ctx.createGain(); souqGain.gain.value = 0.0001;
      souqSrc.connect(souqFilter); souqFilter.connect(souqGain); souqGain.connect(master);
      souqSrc.start();

      // 3. Home generator hum (52Hz sawtooth -> lowpass 140Hz)
      const genOsc = ctx.createOscillator();
      genOsc.type = 'sawtooth'; genOsc.frequency.value = 52;
      const genFilter = ctx.createBiquadFilter();
      genFilter.type = 'lowpass'; genFilter.frequency.value = 135;
      const genGain = ctx.createGain(); genGain.gain.value = 0.0001;
      genOsc.connect(genFilter); genFilter.connect(genGain); genGain.connect(master);
      genOsc.start();

      this._ambNodes = { nileGain, souqGain, genGain, ctx };
    } catch (_) {}
  }

  // ==================== INTERACTIONS (SABEEL & FOUL CARTS) ====================
  findNearbyAction(playerPos) {
    if (!playerPos) return null;
    for (const s of this.sabeels) {
      if (Math.hypot(playerPos.x - s.pos.x, playerPos.z - s.pos.z) < 4.0) {
        return { type: 'sabeel', ref: s, label: `💧 الشرب من ${s.name}` };
      }
    }
    for (const c of this.foulCarts) {
      if (Math.hypot(playerPos.x - c.pos.x, playerPos.z - c.pos.z) < 4.2) {
        const price = (this.sudanWorld && this.sudanWorld.role === 'merchant') ? 25 : 35;
        return { type: 'foul_cart', ref: c, label: `🍽️ وجبة فول وطعمية — ${c.name} (${price} CP)` };
      }
    }
    return null;
  }

  handleInteract(act) {
    if (!act) return false;
    if (act.type === 'sabeel') {
      this.thirst = 100;
      this.cb.healPlayer?.(12, 0);
      this.audio?.play('perk_drink', { volume: 0.85 });
      this.cb.showToast?.('💧 موية سبيل باردة — الله يرحم من سقى! (ارتواء 100%)', '#38bdf8');
      return true;
    }
    if (act.type === 'foul_cart') {
      const price = (this.sudanWorld && this.sudanWorld.role === 'merchant') ? 25 : 35;
      const bal = this.cb.getCash ? this.cb.getCash() : 0;
      if (bal < price) {
        this.cb.showToast?.(`تحتاج ${price} CP لوجبة الفول والطعمية`, '#fca5a5');
        return true;
      }
      this.cb.spendCash?.(price);
      this.sudanWorld?.logTransaction?.('فطور فول مصلّح وطعمية', -price);
      this.fullness = 100;
      this.thirst = Math.min(100, this.thirst + 22);
      this.cb.healPlayer?.(45, 25);
      this.audio?.play('perk_drink', { volume: 0.9 });
      this.cb.showSub?.(act.ref.name, 'بالهناء والشفاء! فول مصلّح بزيت السمسم وجبنة وطعمية ساخنة رجّعت نشاطك وصحتك 100%!', 4600, false);
      return true;
    }
    return false;
  }

  onDrinkTea() {
    this.thirst = Math.min(100, this.thirst + 48);
    this.fullness = Math.min(100, this.fullness + 22);
  }

  getNextPrayerInfo() {
    const h = this.weather ? this.weather.timeHours : 12;
    let next = KHARTOUM_PRAYERS[0];
    let diff = 24;
    for (let i = 0; i < KHARTOUM_PRAYERS.length; i++) {
      const p = KHARTOUM_PRAYERS[i];
      if (p.hour > h) {
        next = p;
        diff = p.hour - h;
        break;
      }
    }
    if (diff === 24) {
      diff = (24 - h) + KHARTOUM_PRAYERS[0].hour;
    }
    const hrs = Math.floor(diff);
    const mins = Math.floor((diff - hrs) * 60);
    return { next, remainText: hrs > 0 ? `${hrs}س ${mins}د` : `${mins} دقيقة` };
  }

  getPhoneSnapshot(focusPos) {
    const { next, remainText } = this.getNextPrayerInfo();
    const { mosque } = this._nearestMosque(focusPos);
    return {
      prayers: KHARTOUM_PRAYERS,
      nextPrayer: next,
      remainText,
      nearestMosque: mosque.name,
      adhanEnabled: this.adhanEnabled,
      adhanVolume: Math.round(this.adhanVolume * 100),
      adhanPlaying: this.adhanPlaying,
      activePrayerName: this.activePrayerName,
      hasAudio: this.hasAuthenticAdhanAudio(),
      audioSourceName: this._customAdhanName
        ? `ملفك المخصص: ${this._customAdhanName}`
        : 'أذان الحرم المكي — الشيخ علي أحمد ملا (مدمج ✓)',
      tempC: Math.round(this.temperatureC),
      thirst: Math.round(this.thirst),
      fullness: Math.round(this.fullness)
    };
  }

  jumpToPrayer(prayerId, focusPos = null) {
    if (!this.weather) return;
    const p = KHARTOUM_PRAYERS.find((x) => x.id === prayerId) || KHARTOUM_PRAYERS[3];
    this.weather.setTime(p.hour);
    this._lastClockHour = p.hour;
    this._lastTriggeredPrayerDayKey = `${this._dayCounter}_${p.id}`;
    this.cb.showToast?.(`🕌 حان الآن وقت أذان ${p.name} (${p.label}) بتوقيت الخرطوم`, '#34d399');
    this.triggerAdhan(p, focusPos, true);
  }

  // ==================== MAIN FRAME UPDATE ====================
  update(dt, elapsed, focusPos, { active = true, inVehicle = false, sprinting = false, gameMode = 'story' } = {}) {
    if (this._vitalsEl) {
      this._vitalsEl.style.display = active ? 'inline-flex' : 'none';
    }
    if (!active || !focusPos || !this.weather) return;

    const h = this.weather.timeHours;
    const isNight = this.weather.isNight ? this.weather.isNight() : (h >= 19 || h < 5.5);

    // 1. V78 Distance-Cull & Animate Sabeel & Foul Carts (saves 30+ Draw Calls on Mobile!)
    const slCullSq = (this._cullDistSq || (95 * 95));
    for (let i = 0; i < this.sabeels.length; i++) {
      const s = this.sabeels[i];
      const vis = ((focusPos.x - s.pos.x) ** 2 + (focusPos.z - s.pos.z) ** 2) <= slCullSq;
      if (s.mesh.visible !== vis) s.mesh.visible = vis;
      if (vis) s.ring.rotation.z = elapsed * 0.65;
    }
    for (let i = 0; i < this.foulCarts.length; i++) {
      const c = this.foulCarts[i];
      const vis = ((focusPos.x - c.pos.x) ** 2 + (focusPos.z - c.pos.z) ** 2) <= slCullSq;
      if (c.mesh.visible !== vis) c.mesh.visible = vis;
      if (vis) c.ring.rotation.z = -elapsed * 0.65;
    }

    // 2. Real Khartoum Temperature Curve & Gentle Thirst/Fullness Mechanics
    // Peaks ~43C at 14:30, cools to ~24C at 05:00, -4.5C during rain
    const heatWave = Math.sin(((h - 8.5) / 24) * Math.PI * 2);
    const rainCool = (this.weather.rainLevel || 0) * 4.5;
    this.temperatureC = Math.max(21, Math.min(45, 33.5 + heatWave * 9.5 - rainCool));

    const inSafe = !!(this.safeHouse && this.safeHouse.isInsideSafeZone(focusPos.x, focusPos.z));
    const heatMult = this.temperatureC >= 39 ? 1.55 : (this.temperatureC >= 35 ? 1.15 : 0.72);
    const thirstDrain = (inSafe ? 0.04 : (inVehicle ? 0.14 : (sprinting ? 0.55 : 0.24))) * heatMult;
    const hungerDrain = inSafe ? 0.03 : (sprinting ? 0.28 : 0.12);

    this.thirst = Math.max(0, this.thirst - thirstDrain * dt);
    this.fullness = Math.max(0, this.fullness - hungerDrain * dt);

    if (this._thirstWarnCd > 0) this._thirstWarnCd -= dt;
    if (this._hungerWarnCd > 0) this._hungerWarnCd -= dt;
    if (this.thirst <= 22 && this._thirstWarnCd <= 0) {
      this._thirstWarnCd = 38;
      this.cb.showToast?.('🥵 شمس الخرطوم حارة! اشرب موية باردة مجاناً من أقرب زير سبيل', '#38bdf8');
    }
    if (this.fullness <= 20 && this._hungerWarnCd <= 0) {
      this._hungerWarnCd = 45;
      this.cb.showToast?.('🍽️ جوعان! مرّ على عربة الفول والطعمية في الشارع أو السوق العربي', '#4ade80');
    }

    // Throttled Vitals Pill Update (~2 Hz)
    this._vitalsUiTick += dt;
    if (this._vitalsUiTick >= 0.5 && this._vitalsEl) {
      this._vitalsUiTick = 0;
      const tCol = this.thirst <= 25 ? '#38bdf8' : '#e2e8f0';
      const fCol = this.fullness <= 25 ? '#fbbf24' : '#e2e8f0';
      const html = `🌡️ ${Math.round(this.temperatureC)}° &nbsp;•&nbsp; <span style="color:${tCol}">💧 ${Math.round(this.thirst)}%</span> &nbsp;•&nbsp; <span style="color:${fCol}">🍽️ ${Math.round(this.fullness)}%</span>`;
      if (html !== this._lastVitalsHtml) {
        this._lastVitalsHtml = html;
        this._vitalsEl.innerHTML = html;
      }
    }

    // 3. Exact 5 Khartoum Prayer Times Trigger
    if (this._lastClockHour !== null) {
      if (h < this._lastClockHour - 12) this._dayCounter++;
      if (this.adhanEnabled && !this.adhanPlaying) {
        for (let i = 0; i < KHARTOUM_PRAYERS.length; i++) {
          const p = KHARTOUM_PRAYERS[i];
          const crossed = (this._lastClockHour < p.hour && h >= p.hour && (h - this._lastClockHour) < 0.8);
          const dayKey = `${this._dayCounter}_${p.id}`;
          if (crossed && this._lastTriggeredPrayerDayKey !== dayKey) {
            this._lastTriggeredPrayerDayKey = dayKey;
            this.triggerAdhan(p, focusPos, false);
            break;
          }
        }
      }
    }
    this._lastClockHour = h;

    // Update live spatial mosque volume while Adhan plays
    if (this.adhanPlaying && (this._adhanAudioEl || this._adhanGainNode)) {
      const { dist } = this._nearestMosque(focusPos);
      const distFactor = Math.max(0.55, Math.min(1.0, 1.0 - (dist / 480) * 0.45));
      const vol = Math.max(0.25, Math.min(1.0, this.adhanVolume * distFactor));
      if (this._adhanAudioEl) this._adhanAudioEl.volume = vol;
      if (this._adhanGainNode && this.audio?.ctx) {
        this._adhanGainNode.gain.setTargetAtTime(vol, this.audio.ctx.currentTime, 0.25);
      }
    }

    // 4. WebAudio Living Street Ambience (Nile waves, Souq bustle, Generator hum) — ducked during Adhan
    this._ensureAmbienceNodes();
    if (this._ambNodes) {
      const { nileGain, souqGain, genGain, ctx } = this._ambNodes;
      const now = ctx.currentTime;
      const adhanDuck = this.adhanPlaying ? 0.12 : 1.0;

      // Nile Street / Tuti proximity
      const nearNile = (Math.abs(focusPos.x) < 30 && focusPos.z > -230 && focusPos.z < 70) ||
                       (Math.hypot(focusPos.x + 124, focusPos.z + 148) < 65);
      const waveLfo = 0.72 + Math.sin(elapsed * 0.75) * 0.28;
      nileGain.gain.setTargetAtTime(nearNile ? 0.042 * waveLfo * adhanDuck : 0.0001, now, 0.45);

      // Souq Al-Arabi daytime bustle
      const souqDist = Math.hypot(focusPos.x - 34, focusPos.z + 86);
      const souqLevel = (!isNight && souqDist < 55) ? (1 - souqDist / 55) * 0.055 * adhanDuck : 0.0001;
      souqGain.gain.setTargetAtTime(Math.max(0.0001, souqLevel), now, 0.45);

      // Safe House Generator Hum (runs at night / during blackout UNLESS Solar is installed!)
      const shPos = this.safeHouse?.getCourtyardPos?.();
      const shDist = shPos ? Math.hypot(focusPos.x - shPos.x, focusPos.z - shPos.z) : 999;
      const solarOn = !!(this.sudanWorld && this.sudanWorld.solarInstalled);
      const blackoutNow = !!(this.horrorAtmo && this.horrorAtmo.blackout && this.horrorAtmo.blackout.active);
      const genActive = !solarOn && (isNight || blackoutNow) && shDist < 36;
      genGain.gain.setTargetAtTime(genActive ? (1 - shDist / 36) * 0.038 * adhanDuck : 0.0001, now, 0.45);
    }

    // 5. Sudanese Bus Conductor Callouts (Daytime near Bus Stops, never during Adhan)
    if (!isNight && !this.adhanPlaying) {
      this._conductorCd -= dt;
      if (this._conductorCd <= 0) {
        for (let i = 0; i < CONDUCTOR_STOPS.length; i++) {
          const st = CONDUCTOR_STOPS[i];
          if (Math.hypot(focusPos.x - st.x, focusPos.z - st.z) < 28) {
            this._conductorCd = 38 + Math.random() * 18;
            const line = st.lines[Math.floor(Math.random() * st.lines.length)];
            this.audio?.play('horn', { volume: 0.18, rate: 0.92 });
            this.cb.onStreetConductorVoice?.(st.name);
            this.cb.showSub?.(`🚌 ${st.name}`, line, 4400, false);
            break;
          }
        }
      }
    }

    // 6. Realistic Random Evening Neighborhood Blackouts in Peaceful Freeroam (19:45 - 23:10)
    if (gameMode === 'freeroam' && h >= 19.75 && h < 23.15 && !this.adhanPlaying) {
      this._blackoutCd -= dt;
      if (this._blackoutCd <= 0) {
        this._blackoutCd = 135 + Math.random() * 45;
        if (this.horrorAtmo && !this.horrorAtmo.blackout?.active) {
          this.horrorAtmo.triggerBlackout(focusPos, 22, this.cityDensity);
          if (this.sudanWorld?.solarInstalled) {
            this.cb.showToast?.('⚡ قطعت كهرباء الحي! وحوشك منوّر بالطاقة الشمسية ☀️', '#fde047');
          } else {
            this.cb.showSub?.(
              '⚡ قطوعة كهرباء في الحي',
              'طفت أعمدة الشارع واشتغلت مولّدات الحوش! تقدر تركّب منظومة الطاقة الشمسية من تطبيق بنكك في التلفون [N].',
              5600,
              false
            );
          }
        }
      }
    }
  }
}

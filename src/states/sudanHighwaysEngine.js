import * as THREE from 'three';

// ==================== V83: SUDAN 18-STATE NATIONAL HIGHWAYS & STREAMING ENGINE ====================
// Modular architecture built to scale smoothly from State #1 (Al-Jazirah) all the way to all 18 Sudanese States
// without hurting mobile FPS (distance-streamed chunks + dynamic physics zones + GPS integration + Intercity Trips!)

export const SUDAN_STATES_CATALOG = [
  { id: 'khartoum_c',     num: 1,  name: 'محلية الخرطوم (المركز والمطار)', capital: 'وسط الخرطوم', corridor: 'خريطة 1:8 الأصلية', status: 'open', x: -51,  z: -193 },
  { id: 'omdurman_c',     num: 2,  name: 'محلية أم درمان والموردة',       capital: 'أم درمان',     corridor: 'خريطة 1:8 الأصلية', status: 'open', x: -633, z: -735 },
  { id: 'bahri_c',        num: 3,  name: 'محلية الخرطوم بحري والحلفايا',  capital: 'بحري',         corridor: 'خريطة 1:8 الأصلية', status: 'open', x: -5,   z: -735 },
  { id: 'east_nile_c',    num: 4,  name: 'محلية شرق النيل (النصر والحاج يوسف)', capital: 'شرق النيل', corridor: 'خريطة 1:8 الأصلية', status: 'open', x: 856, z: 22 },
  { id: 'jabal_awlia_c',  num: 5,  name: 'محلية جبل أولياء (الكلاكلة وجبرة)', capital: 'الكلاكلة',  corridor: 'خريطة 1:8 الأصلية', status: 'open', x: -670, z: 1586 },
  { id: 'tuti_c',         num: 6,  name: 'جزيرة توتي وملتقى النيلين',     capital: 'توتي',         corridor: 'خريطة 1:8 الأصلية', status: 'open', x: -395, z: -369 },
  { id: 'soba_c',         num: 7,  name: 'سوبا غرب وطريق مدني',           capital: 'سوبا',         corridor: 'خريطة 1:8 الأصلية', status: 'open', x: 1476, z: 1284 },
  { id: 'jazirah',        num: 8,  name: 'ولاية الجزيرة (توسعة لاحقة)',   capital: 'ود مدني',      corridor: 'طريق مدني',         status: 'upcoming' },
  { id: 'sennar',         num: 9,  name: 'ولاية سنار (توسعة لاحقة)',      capital: 'سنجة وسنار',   corridor: 'طريق الشرق',        status: 'upcoming' },
  { id: 'blue_nile',      num: 3,  name: 'ولاية النيل الأزرق',  capital: 'الدمازين',   corridor: 'طريق مدني والشرق', status: 'upcoming' },
  { id: 'gedaref',        num: 4,  name: 'ولاية القضارف',       capital: 'القضارف',    corridor: 'طريق الشرق',       status: 'upcoming' },
  { id: 'kassala',        num: 5,  name: 'ولاية كسلا',          capital: 'كسلا',       corridor: 'طريق الشرق',       status: 'upcoming' },
  { id: 'red_sea',        num: 6,  name: 'ولاية البحر الأحمر',  capital: 'بورتسودان',  corridor: 'طريق الشرق',       status: 'upcoming' },
  { id: 'river_nile',     num: 10, name: 'ولاية نهر النيل (توسعة لاحقة)', capital: 'عطبرة وشندي',  corridor: 'طريق التحدي',       status: 'upcoming' },
  { id: 'northern',       num: 11, name: 'الولاية الشمالية (توسعة لاحقة)',capital: 'دنقلا وكريمة', corridor: 'شريان الشمال',      status: 'upcoming' },
  { id: 'white_nile',     num: 9,  name: 'ولاية النيل الأبيض',  capital: 'كوستي وربك', corridor: 'طريق النيل الأبيض', status: 'upcoming' },
  { id: 'north_kordofan', num: 10, name: 'شمال كردفان',         capital: 'الأبيض',     corridor: 'طريق الصادرات',    status: 'upcoming' },
  { id: 'west_kordofan',  num: 11, name: 'غرب كردفان',          capital: 'الفولة والنهود', corridor: 'طريق الصادرات', status: 'upcoming' },
  { id: 'south_kordofan', num: 12, name: 'جنوب كردفان',         capital: 'كادقلي',     corridor: 'طريق الغرب',       status: 'upcoming' },
  { id: 'north_darfur',   num: 13, name: 'شمال دارفور',         capital: 'الفاشر',     corridor: 'طريق دارفور',      status: 'upcoming' },
  { id: 'south_darfur',   num: 14, name: 'جنوب دارفور',         capital: 'نيالا',      corridor: 'طريق دارفور',      status: 'upcoming' },
  { id: 'east_darfur',    num: 15, name: 'شرق دارفور',          capital: 'الضعين',     corridor: 'طريق دارفور',      status: 'upcoming' },
  { id: 'central_darfur', num: 16, name: 'وسط دارفور',          capital: 'زالنجي',     corridor: 'طريق دارفور',      status: 'upcoming' },
  { id: 'west_darfur',    num: 17, name: 'غرب دارفور',          capital: 'الجنينة',    corridor: 'طريق دارفور',      status: 'upcoming' }
];

export class SudanHighwaysEngine {
  constructor(scene, { physics, textures, vehicles, audio, isMobile = false, isWeakMobile = false, callbacks = {} }) {
    this.scene = scene;
    this.physics = physics;
    this.tex = textures;
    this.vehicles = vehicles;
    this.audio = audio;
    this.isMobile = !!isMobile;
    this.isWeakMobile = !!isWeakMobile;
    this.cb = callbacks;

    this.root = new THREE.Group();
    this.root.name = 'SudanNationalHighwaysRoot';
    this.root.userData.noMerge = true;
    this.root.userData.neverCull = true;
    this.scene.add(this.root);

    this.chunks = [];        // { group, cx, cz, radius }
    this.restStops = [];     // { id, name, x, z, radius, cooldown }
    this.highwayTrips = [];  // Intercity bus/car routes
    this.fastPoints = [];    // { id, name, sub, x, z, rotY }
    this.animWaterMeshes = [];

    this.activeTrip = null;  // { route, stopIdx, earned }
    this.completedTrips = 0;
    this._streamAcc = 0;
    this._beaconMesh = null;
    this._beaconRing = null;

    this._injectStyles();
    this._buildHud();
    this._buildCheckpointBeacon();
  }

  _injectStyles() {
    if (document.getElementById('v83-highway-css')) return;
    const st = document.createElement('style');
    st.id = 'v83-highway-css';
    st.textContent = `
      #v83-highway-hud {
        position: fixed;
        top: max(46px, calc(env(safe-area-inset-top) + 38px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 45;
        display: none;
        align-items: center;
        gap: 10px;
        padding: 6px 14px;
        border-radius: 14px;
        background: rgba(6, 28, 22, 0.88);
        border: 1.5px solid rgba(52, 211, 153, 0.72);
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.55);
        color: #ecfdf5;
        font-family: 'Cairo', system-ui, sans-serif;
        font-size: 11.5px;
        font-weight: 800;
        direction: rtl;
        pointer-events: none;
        max-width: min(92vw, 520px);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      #v83-highway-hud.show { display: flex; }
      #v83-highway-hud .hw-stop { color: #fde047; }
      #v83-highway-hud .hw-dist { color: #6ee7b7; font-family: monospace; font-size: 12px; }
    `;
    document.head.appendChild(st);
  }

  _buildHud() {
    document.getElementById('v83-highway-hud')?.remove();
    const el = document.createElement('div');
    el.id = 'v83-highway-hud';
    el.innerHTML = `<span>🚌</span><span id="v83-hw-txt"></span><span class="hw-dist" id="v83-hw-dist"></span>`;
    document.body.appendChild(el);
    this._hudEl = el;
    this._hudTxt = el.querySelector('#v83-hw-txt');
    this._hudDist = el.querySelector('#v83-hw-dist');
  }

  _buildCheckpointBeacon() {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.4, 24),
      new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.24;

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 2.2, 58, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 29;
    g.add(ring, beam);
    g.visible = false;
    g.userData.noMerge = true;
    g.userData.neverCull = true;
    this.root.add(g);
    this._beaconMesh = g;
    this._beaconRing = ring;
  }

  registerChunk(group, cx, cz, radius = 260) {
    group.userData.noMerge = true;
    group.userData.neverCull = true;
    this.root.add(group);
    this.chunks.push({ group, cx, cz, radius });
  }

  registerRestStop(stop) {
    this.restStops.push({ ...stop, cooldown: 0 });
  }

  registerHighwayTrip(trip) {
    this.highwayTrips.push(trip);
  }

  registerFastPoint(pt) {
    this.fastPoints.push(pt);
  }

  registerWaterMesh(mesh) {
    this.animWaterMeshes.push(mesh);
  }

  mountState(builderFn) {
    if (typeof builderFn !== 'function') return;
    builderFn(this);
  }

  startHighwayTrip(tripId) {
    const route = this.highwayTrips.find((r) => r.id === tripId) || this.highwayTrips[0];
    if (!route) return false;
    this.activeTrip = { route, stopIdx: 0, earned: 0 };
    const st0 = route.stops[0];
    this._syncBeacon();
    this.cb.setWaypoint?.(st0.x, st0.z, st0.name);
    this.audio?.play?.('radio_beep', { volume: 0.45 });
    this.cb.showSub?.(
      `🚌 ${route.name}`,
      `انطلقت الرحلة السفرية! اتجه نحو المحطة الأولى: ${st0.name} (اتبع مسار الـ GPS الأزرق).`,
      6200,
      false
    );
    return true;
  }

  cancelHighwayTrip() {
    if (!this.activeTrip) return;
    this.activeTrip = null;
    this._syncBeacon();
    if (this._hudEl) this._hudEl.classList.remove('show');
    this.cb.showToast?.('تم إلغاء الرحلة السفرية الحالية', '#cbd5e1');
  }

  _syncBeacon() {
    if (!this._beaconMesh) return;
    if (!this.activeTrip) {
      this._beaconMesh.visible = false;
      return;
    }
    const stop = this.activeTrip.route.stops[this.activeTrip.stopIdx];
    if (!stop) {
      this._beaconMesh.visible = false;
      return;
    }
    this._beaconMesh.position.set(stop.x, 0, stop.z);
    this._beaconMesh.visible = true;
  }

  getActiveObjectivePos() {
    if (!this.activeTrip) return null;
    const stop = this.activeTrip.route.stops[this.activeTrip.stopIdx];
    return stop ? { x: stop.x, z: stop.z } : null;
  }

  teleportToFastPoint(pointId) {
    const pt = this.fastPoints.find((p) => p.id === pointId);
    if (!pt) return false;
    this.cb.teleportPlayerOrVehicle?.(pt.x, pt.z, pt.rotY || 0, pt.name);
    // Force immediate chunk stream update around destination!
    this._updateStreaming({ x: pt.x, z: pt.z });
    this.cb.showToast?.(`🛣️ وصلت إلى: ${pt.name}`, '#6ee7b7');
    return true;
  }

  setGpsToPoint(pointId) {
    const pt = this.fastPoints.find((p) => p.id === pointId);
    if (!pt) return false;
    this.cb.setWaypoint?.(pt.x, pt.z, pt.name);
    this.cb.showToast?.(`📍 تم ضبط الـ GPS نحو: ${pt.name}`, '#38bdf8');
    return true;
  }

  getPhoneSnapshot() {
    const openCount = SUDAN_STATES_CATALOG.filter((s) => s.status === 'open').length;
    const activeStop = this.activeTrip ? this.activeTrip.route.stops[this.activeTrip.stopIdx] : null;
    return {
      openCount,
      totalStates: SUDAN_STATES_CATALOG.length,
      states: SUDAN_STATES_CATALOG,
      trips: this.highwayTrips.map((r) => ({
        id: r.id,
        name: r.name,
        short: r.short,
        totalReward: r.totalReward,
        stopsCount: r.stops.length
      })),
      fastPoints: this.fastPoints,
      activeTrip: this.activeTrip ? {
        id: this.activeTrip.route.id,
        name: this.activeTrip.route.short,
        stopIdx: this.activeTrip.stopIdx + 1,
        stopsCount: this.activeTrip.route.stops.length,
        stopName: activeStop ? activeStop.name : ''
      } : null,
      completedTrips: this.completedTrips
    };
  }

  _updateStreaming(focusPos) {
    const radiusBoost = this.isWeakMobile ? 0.78 : (this.isMobile ? 0.92 : 1.35);
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      const r = c.radius * radiusBoost;
      const dx = focusPos.x - c.cx;
      const dz = focusPos.z - c.cz;
      const vis = (dx * dx + dz * dz) <= (r * r);
      if (c.group.visible !== vis) c.group.visible = vis;
    }
  }

  update(dt, elapsed, focusPos, { active = true, activeVeh = null } = {}) {
    if (!focusPos) return;

    // 1. Distance-Based State Chunk Streaming (every 0.35s -> 0 FPS overhead!)
    this._streamAcc += dt;
    if (this._streamAcc >= 0.35) {
      this._streamAcc = 0;
      this._updateStreaming(focusPos);
    }

    // 2. Subtle Blue Nile water shimmer on Hantoub / Wad Madani section
    for (let i = 0; i < this.animWaterMeshes.length; i++) {
      const wm = this.animWaterMeshes[i];
      if (wm.parent?.visible && wm.material?.emissiveIntensity !== undefined) {
        wm.material.emissiveIntensity = 0.14 + Math.sin(elapsed * 1.4 + i) * 0.05;
      }
    }

    if (!active) {
      if (this._hudEl) this._hudEl.classList.remove('show');
      return;
    }

    // 3. Highway Rest Stops (Auto-Refuel, Repair & Tea Refresh!)
    for (let i = 0; i < this.restStops.length; i++) {
      const rs = this.restStops[i];
      if (rs.cooldown > 0) {
        rs.cooldown -= dt;
        continue;
      }
      const d = Math.hypot(focusPos.x - rs.x, focusPos.z - rs.z);
      if (d <= rs.radius) {
        rs.cooldown = 18;
        if (activeVeh) {
          activeVeh.fuel = 100;
          activeVeh.engineHp = 100;
          activeVeh.nitro = Math.min(100, (activeVeh.nitro || 0) + 50);
        }
        this.cb.healPlayerFull?.();
        this.audio?.play?.('perk_drink', { volume: 0.55 });
        this.cb.showToast?.(`⛽☕ ${rs.name}: تم تفويل المركبة وصيانتها واستعادة طاقتك مجاناً!`, '#4ade80');
      }
    }

    // 4. Active Intercity Highway Trip Progress
    if (this.activeTrip) {
      const stop = this.activeTrip.route.stops[this.activeTrip.stopIdx];
      if (stop) {
        const d = Math.hypot(focusPos.x - stop.x, focusPos.z - stop.z);
        if (this._beaconRing) {
          const pulse = 1 + Math.sin(elapsed * 4.5) * 0.12;
          this._beaconRing.scale.set(pulse, pulse, 1);
        }
        if (this._hudEl) {
          this._hudEl.classList.add('show');
          const idxNum = this.activeTrip.stopIdx + 1;
          const totalNum = this.activeTrip.route.stops.length;
          this._hudTxt.innerHTML = `محطة ${idxNum}/${totalNum}: <span class="hw-stop">${stop.name}</span>`;
          this._hudDist.textContent = `${Math.round(d)}م`;
        }

        if (d <= (stop.radius || 18)) {
          const reward = stop.reward || 200;
          this.activeTrip.earned += reward;
          this.cb.addCash?.(reward, stop.name);
          this.audio?.play?.('cash', { volume: 0.65 });
          if (stop.refuel && activeVeh) {
            activeVeh.fuel = 100;
            activeVeh.engineHp = 100;
          }
          if (stop.callout) {
            this.cb.showSub?.(`🛣️ ${stop.name}`, stop.callout, 4800, false);
          }

          this.activeTrip.stopIdx++;
          if (this.activeTrip.stopIdx >= this.activeTrip.route.stops.length) {
            const bonus = this.activeTrip.route.finishBonus || 350;
            const grandTotal = this.activeTrip.earned + bonus;
            this.completedTrips++;
            this.cb.addCash?.(bonus, 'مكافأة إتمام الرحلة السفرية');
            this.audio?.play?.('mission_complete', { volume: 0.85 });
            this.cb.showSub?.(
              `🎉 اكتملت الرحلة السفرية بنجاح!`,
              `حمداً لله على السلامة! إجمالي أرباح رحلة «${this.activeTrip.route.short}»: +${grandTotal} CP.`,
              6500,
              false
            );
            this.activeTrip = null;
            this._syncBeacon();
            if (this._hudEl) this._hudEl.classList.remove('show');
          } else {
            const nxt = this.activeTrip.route.stops[this.activeTrip.stopIdx];
            this._syncBeacon();
            this.cb.setWaypoint?.(nxt.x, nxt.z, nxt.name);
          }
        }
      }
    } else if (this._hudEl) {
      this._hudEl.classList.remove('show');
    }
  }
}

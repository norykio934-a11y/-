import * as THREE from 'three';

// ==================== V69: KHARTOUM REALISTIC DRIVING PACK ====================
// 1. 4 Interactive Drive-In Khartoum Fuel & Service Stations (Bashair, Nile, Souq Al-Arabi, Omdurman)
// 2. Fuel Consumption, Engine Damage & Black Hood Smoke Controller
// 3. Speed Bump High-Speed Impact Feedback + Bankak Transaction Logging

export const KHARTOUM_FUEL_STATIONS = [
  {
    id: 'st_bashair',
    name: 'طلمبة بشائر — الجريف شرق / أم دوم',
    x: 202, z: 86, rotY: Math.PI / 2,
    hasExistingCanopy: true,
    accentHex: 0xdc2626
  },
  {
    id: 'st_nile',
    name: 'طلمبة النيل — شارع النيل',
    x: -14, z: -18, rotY: Math.PI / 2,
    hasExistingCanopy: false,
    accentHex: 0x0284c7
  },
  {
    id: 'st_souq',
    name: 'طلمبة السوق العربي — وسط الخرطوم',
    x: 49, z: -116, rotY: -Math.PI / 2,
    hasExistingCanopy: false,
    accentHex: 0xd97706
  },
  {
    id: 'st_omdurman',
    name: 'طلمبة النيلين — أم درمان القديمة',
    x: -238, z: -158, rotY: -Math.PI / 2,
    hasExistingCanopy: false,
    accentHex: 0x16a34a
  }
];

export class RealisticDrivingManager {
  constructor(scene, { vehicles, vfx, audio, sudanWorld, callbacks = {} }) {
    this.scene = scene;
    this.vehicles = vehicles;
    this.vfx = vfx;
    this.audio = audio;
    this.sudanWorld = sudanWorld;
    this.cb = callbacks;

    this.root = new THREE.Group();
    this.root.name = 'KhartoumFuelStationsRoot';
    this.root.userData.noMerge = true;
    this.root.userData.neverCull = true;
    this.root.userData.isDynamicEntity = true;
    this.scene.add(this.root);

    this.stations = [];
    this.nearbyStation = null;
    this._lowFuelWarnCd = 0;
    this._engineWarnCd = 0;
    this._bumpWarnCd = 0;
    this._smokeAcc = 0;

    this._buildFuelStations();
  }

  _buildFuelStations() {
    const pillarMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const islandMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    const pumpBodyMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

    const pillarGeo = new THREE.CylinderGeometry(0.22, 0.24, 4.8, 8);
    const roofGeo = new THREE.BoxGeometry(9.2, 0.55, 11.2);
    const islandGeo = new THREE.BoxGeometry(1.5, 0.24, 5.4);
    const pumpGeo = new THREE.BoxGeometry(0.68, 1.55, 0.58);
    const screenGeo = new THREE.BoxGeometry(0.71, 0.34, 0.38);
    const padGeo = new THREE.RingGeometry(3.2, 3.8, 24);
    padGeo.rotateX(-Math.PI / 2);

    for (const s of KHARTOUM_FUEL_STATIONS) {
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z);
      g.rotation.y = s.rotY;
      g.userData.noMerge = true;
      g.userData.neverCull = true;

      const accentMat = new THREE.MeshLambertMaterial({ color: s.accentHex });

      if (!s.hasExistingCanopy) {
        const roof = new THREE.Mesh(roofGeo, accentMat);
        roof.position.set(0, 4.95, 0);
        const p1 = new THREE.Mesh(pillarGeo, pillarMat); p1.position.set(-3.4, 2.4, -3.8);
        const p2 = new THREE.Mesh(pillarGeo, pillarMat); p2.position.set(3.4, 2.4, -3.8);
        const p3 = new THREE.Mesh(pillarGeo, pillarMat); p3.position.set(-3.4, 2.4, 3.8);
        const p4 = new THREE.Mesh(pillarGeo, pillarMat); p4.position.set(3.4, 2.4, 3.8);
        g.add(roof, p1, p2, p3, p4);
      }

      // Pump island + 2 fuel dispensers (placed slightly off-center so cars drive cleanly alongside!)
      const island = new THREE.Mesh(islandGeo, islandMat);
      island.position.set(-2.6, 0.12, 0);
      const pump1 = new THREE.Mesh(pumpGeo, pumpBodyMat); pump1.position.set(-2.6, 0.96, -1.4);
      const cap1 = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.22, 0.62), accentMat); cap1.position.set(-2.6, 1.82, -1.4);
      const scr1 = new THREE.Mesh(screenGeo, screenMat); scr1.position.set(-2.6, 1.32, -1.4);

      const pump2 = new THREE.Mesh(pumpGeo, pumpBodyMat); pump2.position.set(-2.6, 0.96, 1.4);
      const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.22, 0.62), accentMat); cap2.position.set(-2.6, 1.82, 1.4);
      const scr2 = new THREE.Mesh(screenGeo, screenMat); scr2.position.set(-2.6, 1.32, 1.4);

      // Drive-in glowing service bay ring
      const pad = new THREE.Mesh(padGeo, new THREE.MeshBasicMaterial({
        color: 0x22c55e, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false
      }));
      pad.position.set(1.6, 0.08, 0);

      g.add(island, pump1, cap1, scr1, pump2, cap2, scr2, pad);
      g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
      this.root.add(g);

      this.stations.push({
        ...s,
        mesh: g,
        pad,
        pos: new THREE.Vector3(s.x, 0, s.z)
      });
    }
  }

  getServiceQuote(v) {
    if (!v) return { fuelNeed: 0, hpNeed: 0, cost: 0 };
    const fuelNeed = Math.max(0, 100 - (v.fuel ?? 100));
    const hpNeed = Math.max(0, 100 - (v.engineHp ?? 100));
    const discount = (this.sudanWorld && this.sudanWorld.role === 'merchant') ? 0.8 : 1.0;
    const rawCost = Math.round((fuelNeed * 0.5 + hpNeed * 0.7) * discount);
    const cost = (fuelNeed < 3 && hpNeed < 3) ? 0 : Math.max(20, rawCost);
    return { fuelNeed: Math.round(fuelNeed), hpNeed: Math.round(hpNeed), cost };
  }

  findNearbyStation(pos, maxDist = 13.5) {
    if (!pos) return null;
    for (let i = 0; i < this.stations.length; i++) {
      const s = this.stations[i];
      if (Math.hypot(pos.x - s.pos.x, pos.z - s.pos.z) <= maxDist) return s;
    }
    return null;
  }

  // On-foot interaction prompt when walking near a fuel station with a vehicle nearby
  findNearbyFootAction(playerPos) {
    const st = this.findNearbyStation(playerPos, 8.5);
    if (!st) return null;
    const targetVeh = this.vehicles?.lastDrivenVehicle || this.vehicles?.findNearest?.(playerPos, 18);
    if (!targetVeh) return null;
    const q = this.getServiceQuote(targetVeh);
    if (q.cost <= 0) {
      return { type: 'fuel_station', ref: { station: st, veh: targetVeh }, label: `⛽ ${st.name} (الخزان والمكنة 100%)` };
    }
    return {
      type: 'fuel_station',
      ref: { station: st, veh: targetVeh },
      label: `⛽ تفويل وصيانة في ${st.name} (${q.cost} CP بـ بنكك)`
    };
  }

  serviceVehicleAtStation(veh, station = null) {
    const v = veh || this.vehicles?.activeVehicle || this.vehicles?.lastDrivenVehicle;
    if (!v) return false;
    const st = station || this.nearbyStation || this.stations[0];
    const q = this.getServiceQuote(v);
    if (q.cost <= 0) {
      v.fuel = 100;
      v.engineHp = 100;
      v.nitro = 100;
      this.cb.showToast?.('⛽ المركبة فل بنزين والمكنة 100% بالفعل!', '#4ade80');
      return true;
    }

    const bal = this.cb.getCash ? this.cb.getCash() : 0;
    if (bal < q.cost) {
      // Never soft-lock a broke driver: grant emergency 35% fuel & 40% engine patch!
      v.fuel = Math.max(v.fuel ?? 0, 35);
      v.engineHp = Math.max(v.engineHp ?? 0, 45);
      this.audio?.play('perk_drink', { volume: 0.8 });
      this.cb.showToast?.(`⛽ رصيدك (${bal} CP) أقل من ${q.cost} CP — تم تزويدك ببنزين طوارئ 35% لتكمل شغلك!`, '#fde047');
      return true;
    }

    this.cb.spendCash?.(q.cost);
    this.vehicles?.refuelVehicle?.(v, 100);
    this.vehicles?.repairVehicle?.(v, 100);
    v.nitro = 100;
    this.sudanWorld?.logTransaction?.(`طلمبة وقود وصيانة (${st.name.split('—')[0].trim()})`, -q.cost);
    this.audio?.play('cash', { volume: 0.88 });
    this.audio?.play('perk_drink', { volume: 0.72 });
    this.cb.showToast?.(`⛽ تم التفويل 100% وصيانة المكنة في ${st.name} (-${q.cost} CP بنكك)`, '#4ade80');
    return true;
  }

  onSpeedBumpHit(kmh, veh) {
    if (!veh || kmh < 46) return;
    const severity = Math.min(1.0, (kmh - 42) / 55);
    this.cb.triggerShake?.(0.03 + severity * 0.045);
    const dmg = Math.round(1.5 + severity * 4.5);
    veh.engineHp = Math.max(5, (veh.engineHp ?? 100) - dmg);
    if (this._bumpWarnCd <= 0) {
      this._bumpWarnCd = 12;
      this.cb.showToast?.(`⚠️ مطب قوي بسرعة ${kmh} كم/س! خفف قبل المطبات للحفاظ على المكنة`, '#fbbf24');
    }
  }

  update(dt, elapsed, activeVeh) {
    if (this._lowFuelWarnCd > 0) this._lowFuelWarnCd -= dt;
    if (this._engineWarnCd > 0) this._engineWarnCd -= dt;
    if (this._bumpWarnCd > 0) this._bumpWarnCd -= dt;

    for (let i = 0; i < this.stations.length; i++) {
      this.stations[i].pad.rotation.z = elapsed * 0.6;
    }

    // Spawn hood smoke on any damaged nearby/active vehicle
    if (activeVeh && this.vfx?.spawnHoodSmoke) {
      const hp = activeVeh.engineHp ?? 100;
      if (hp < 58) {
        this._smokeAcc += dt;
        const interval = hp < 28 ? 0.14 : 0.28;
        if (this._smokeAcc >= interval) {
          this._smokeAcc = 0;
          const ry = activeVeh.mesh.rotation.y;
          const hoodDist = activeVeh.kind === 'raksha' ? 0.9 : (activeVeh.halfL ? activeVeh.halfL * 0.78 : 1.7);
          const hx = activeVeh.mesh.position.x + Math.sin(ry) * hoodDist;
          const hz = activeVeh.mesh.position.z + Math.cos(ry) * hoodDist;
          const hy = activeVeh.kind === 'raksha' ? 0.95 : 1.25;
          this.vfx.spawnHoodSmoke(new THREE.Vector3(hx, hy, hz), hp < 28 ? 1.0 : 0.45);
        }
      }
    }

    // Drive-in fuel station proximity + low fuel / damaged engine warnings
    if (activeVeh) {
      this.nearbyStation = this.findNearbyStation(activeVeh.mesh.position, 13.5);
      const fuel = activeVeh.fuel ?? 100;
      const hp = activeVeh.engineHp ?? 100;

      if (fuel <= 16 && fuel > 0 && this._lowFuelWarnCd <= 0) {
        this._lowFuelWarnCd = 28;
        this.cb.showToast?.('⛽ تنبيه: البنزين على وشك الانتهاء! مرّ على أقرب طلمبة أو فوّل من بنكك [N]', '#f97316');
      } else if (fuel <= 0 && this._lowFuelWarnCd <= 0) {
        this._lowFuelWarnCd = 18;
        this.cb.showToast?.('⛽ خلص البنزين! افتح تطبيق بنكك في التلفون [N] لتفويل طارئ أو اطلب ميكانيكي', '#ef4444');
      }

      if (hp <= 28 && this._engineWarnCd <= 0) {
        this._engineWarnCd = 26;
        this.cb.showToast?.('💨 المكنة بتدخّن وضعفت السرعة! صلّحها في أقرب طلمبة أو ورشة أو بدور الميكانيكي', '#f87171');
      }
    } else {
      this.nearbyStation = null;
    }

    // Update Drive-In Fuel/Repair buttons in Vehicle HUD & Cockpit Mini-Bar
    const btn1 = document.getElementById('btn-car-fuel');
    const btn2 = document.getElementById('cb-fuel');
    if (this.nearbyStation && activeVeh) {
      const q = this.getServiceQuote(activeVeh);
      const lbl = q.cost > 0 ? `⛽ تفويل/صيانة (${q.cost} CP)` : '⛽ الطلمبة (100%)';
      if (btn1) { btn1.style.display = 'inline-block'; btn1.textContent = lbl; }
      if (btn2) { btn2.style.display = 'inline-block'; btn2.textContent = q.cost > 0 ? `⛽ ${q.cost}CP` : '⛽ 100%'; }
    } else {
      if (btn1) btn1.style.display = 'none';
      if (btn2) btn2.style.display = 'none';
    }
  }
}

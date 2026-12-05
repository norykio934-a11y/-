import * as THREE from 'three';
import { makeArabicSignTexture } from './khartoumRealism.js';

// ==================== V71: PROFESSIONAL KHARTOUM FUEL STATIONS & REALISTIC DRIVING ====================
// 5 Dedicated Drive-In Forecourts (100% strictly inside playable land & physics zones — ZERO invisible walls!)
// Every station has: concrete forecourt apron, drive-in & drive-out lanes, 4-pillar canopy, Arabic signboard,
// 2 fuel pump dispensers, rear mini-market booth, and glowing service bay!

export const KHARTOUM_FUEL_STATIONS = [
  {
    id: 'st_bashair',
    name: 'طلمبة بشائر — حي النصر / أم دوم',
    sub: 'بنزين • جاز • صيانة سريعة • دفع بنكك',
    x: 206, z: 86, rotY: Math.PI / 2,   // Faces East directly onto Share'a 105 (x=220..236)
    apronW: 26, apronD: 22,
    accentHex: 0xdc2626, signBg: '#991b1b'
  },
  {
    id: 'st_nile',
    name: 'طلمبة النيل والوسط — شارع النيل',
    sub: 'مدخل من شارع النيل والسوق العربي 24 ساعة',
    x: 18, z: -37, rotY: -Math.PI / 2,  // Open block connecting Nile St (x=8) <-> Souq St (x=28)!
    apronW: 20, apronD: 20,
    accentHex: 0x0284c7, signBg: '#0c4a6e'
  },
  {
    id: 'st_airport',
    name: 'طلمبة المطار — جنوب الخرطوم',
    sub: 'بنزين ممتاز • نيترو • خدمة 24 ساعة',
    x: 40, z: 186, rotY: 0,             // Faces South directly onto Airport Blvd (z=196..216)
    apronW: 24, apronD: 22,
    accentHex: 0xd97706, signBg: '#92400e'
  },
  {
    id: 'st_bahri',
    name: 'طلمبة بحري — شارع المعونة',
    sub: 'الخرطوم بحري • تفويل وصيانة فورية',
    x: 223, z: -240, rotY: -Math.PI / 2, // Faces West directly onto Bahri Arterial (x=194..210)
    apronW: 24, apronD: 22,
    accentHex: 0x16a34a, signBg: '#14532d'
  },
  {
    id: 'st_omdurman',
    name: 'طلمبة النيلين — أم درمان',
    sub: 'الشارع الرئيسي • بنزين وصيانة مكنة',
    x: -235, z: -244, rotY: -Math.PI / 2, // Faces West directly onto Omdurman Arterial (x=-262..-246)
    apronW: 22, apronD: 22,
    accentHex: 0x15803d, signBg: '#064e3b'
  }
];

export class RealisticDrivingManager {
  constructor(scene, { physics, vehicles, vfx, audio, sudanWorld, callbacks = {} }) {
    this.scene = scene;
    this.physics = physics;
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
    const concreteMat = new THREE.MeshLambertMaterial({
      color: 0x525866, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
    const curbMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const pillarMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const islandMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const pumpBodyMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const boothMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const underLightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

    const pillarGeo = new THREE.CylinderGeometry(0.24, 0.26, 4.9, 8);
    const roofGeo = new THREE.BoxGeometry(11.6, 0.72, 10.4);
    const islandGeo = new THREE.BoxGeometry(5.6, 0.26, 1.5);
    const pumpGeo = new THREE.BoxGeometry(0.66, 1.6, 0.62);
    const screenGeo = new THREE.BoxGeometry(0.42, 0.34, 0.66);
    const padGeo = new THREE.RingGeometry(2.6, 3.2, 24);
    padGeo.rotateX(-Math.PI / 2);

    for (const s of KHARTOUM_FUEL_STATIONS) {
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z);
      g.rotation.y = s.rotY;
      g.userData.noMerge = true;
      g.userData.neverCull = true;

      const accentMat = new THREE.MeshLambertMaterial({ color: s.accentHex });

      // 1. Clean Dedicated Concrete Forecourt Apron (sits smoothly at y=0.024 above land, under road edge)
      const apron = new THREE.Mesh(new THREE.PlaneGeometry(s.apronD, s.apronW), concreteMat);
      apron.rotation.x = -Math.PI / 2;
      apron.position.y = 0.024;
      g.add(apron);

      // Painted yellow entry/exit lane guide stripes on forecourt
      const stripeGeo = new THREE.PlaneGeometry(0.28, s.apronW - 2);
      const stL = new THREE.Mesh(stripeGeo, curbMat); stL.rotation.x = -Math.PI / 2; stL.position.set(-s.apronD * 0.46, 0.032, 0);
      const stR = new THREE.Mesh(stripeGeo, curbMat); stR.rotation.x = -Math.PI / 2; stR.position.set( s.apronD * 0.46, 0.032, 0);
      g.add(stL, stR);

      // 2. Illuminated Overhead Canopy + 4 Pillars (placed around pump island at local Z = +1.0, leaving huge drive bay at Z = +5.2!)
      const canopyZ = 0.4;
      const roof = new THREE.Mesh(roofGeo, accentMat);
      roof.position.set(0, 5.05, canopyZ);
      const ceilingGlow = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 9.0), underLightMat);
      ceilingGlow.rotation.x = Math.PI / 2;
      ceilingGlow.position.set(0, 4.66, canopyZ);

      const p1 = new THREE.Mesh(pillarGeo, pillarMat); p1.position.set(-4.6, 2.45, canopyZ - 3.6);
      const p2 = new THREE.Mesh(pillarGeo, pillarMat); p2.position.set( 4.6, 2.45, canopyZ - 3.6);
      const p3 = new THREE.Mesh(pillarGeo, pillarMat); p3.position.set(-4.6, 2.45, canopyZ + 3.6);
      const p4 = new THREE.Mesh(pillarGeo, pillarMat); p4.position.set( 4.6, 2.45, canopyZ + 3.6);

      // Arabic Station Signboard facing the main road (+Z in local frame!)
      const signTex = makeArabicSignTexture(s.name, s.sub, { bg: s.signBg, border: '#fde047', w: 512, h: 128 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.9), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
      sign.position.set(0, 5.25, canopyZ + 5.28);

      // 3. Center Pump Island + 2 Fuel Dispensers (at local Z = canopyZ)
      const island = new THREE.Mesh(islandGeo, islandMat);
      island.position.set(0, 0.13, canopyZ);
      const pump1 = new THREE.Mesh(pumpGeo, pumpBodyMat); pump1.position.set(-1.55, 1.0, canopyZ);
      const cap1 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.68), accentMat); cap1.position.set(-1.55, 1.88, canopyZ);
      const scr1 = new THREE.Mesh(screenGeo, screenMat); scr1.position.set(-1.55, 1.36, canopyZ);

      const pump2 = new THREE.Mesh(pumpGeo, pumpBodyMat); pump2.position.set(1.55, 1.0, canopyZ);
      const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.68), accentMat); cap2.position.set(1.55, 1.88, canopyZ);
      const scr2 = new THREE.Mesh(screenGeo, screenMat); scr2.position.set(1.55, 1.36, canopyZ);

      // 4. Rear Mini-Market & Cashier Booth (at local Z = -7.2, well behind the drive-through bay!)
      const boothZ = -7.0;
      const booth = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.3, 3.6), boothMat);
      booth.position.set(0, 1.65, boothZ);
      const boothTrim = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.48, 3.8), accentMat);
      boothTrim.position.set(0, 3.45, boothZ);
      const boothGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.55), glassMat);
      boothGlass.position.set(0, 1.55, boothZ + 1.84);

      // 5. Wide Glowing Green Drive-In Refuel Pad (at local Z = +4.4, right in front of the pumps!)
      const pad = new THREE.Mesh(padGeo, new THREE.MeshBasicMaterial({
        color: 0x22c55e, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false
      }));
      pad.position.set(0, 0.055, 4.4);

      g.add(roof, ceilingGlow, p1, p2, p3, p4, sign, island, pump1, cap1, scr1, pump2, cap2, scr2, booth, boothTrim, boothGlass, pad);
      g.traverse((o) => { o.userData.noMerge = true; o.userData.neverCull = true; });
      this.root.add(g);

      // Register compact physics colliders ONLY for the rear booth (never blocking the wide drive-in lanes!)
      if (this.physics?.addBox) {
        const cosR = Math.cos(s.rotY);
        const sinR = Math.sin(s.rotY);
        const bwX = s.x + sinR * boothZ;
        const bwZ = s.z + cosR * boothZ;
        const rot90 = Math.abs(sinR) > 0.5;
        this.physics.addBox(bwX, bwZ, rot90 ? 3.8 : 8.8, rot90 ? 8.8 : 3.8);
      }

      // Compute world center of the drive-in service bay for smooth detection
      const bayX = s.x + Math.sin(s.rotY) * 3.8;
      const bayZ = s.z + Math.cos(s.rotY) * 3.8;

      this.stations.push({
        ...s,
        mesh: g,
        pad,
        pos: new THREE.Vector3(bayX, 0, bayZ),
        centerPos: new THREE.Vector3(s.x, 0, s.z)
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

  findNearbyStation(pos, maxDist = 14.0) {
    if (!pos) return null;
    for (let i = 0; i < this.stations.length; i++) {
      const s = this.stations[i];
      if (Math.hypot(pos.x - s.centerPos.x, pos.z - s.centerPos.z) <= maxDist) return s;
    }
    return null;
  }

  findNearbyFootAction(playerPos) {
    const st = this.findNearbyStation(playerPos, 11.5);
    if (!st) return null;
    const targetVeh = this.vehicles?.lastDrivenVehicle || this.vehicles?.findNearest?.(playerPos, 20);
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
    // V77: Realistic suspension bounce + authentic Sudanese passenger voice reaction (#06) — ZERO damage/fines!
    if (!veh || kmh < 38) return;
    const severity = Math.min(1.0, (kmh - 36) / 60);
    this.cb.triggerShake?.(0.018 + severity * 0.025);
    const hasPassenger = !!(this.sudanWorld && this.sudanWorld.activeRide && this.sudanWorld.activeRide.stage === 'dropoff');
    if (hasPassenger || kmh >= 50) {
      this.cb.onSpeedBumpVoice?.(hasPassenger);
    }
  }

  update(dt, elapsed, activeVeh, focusPos = null) {
    if (this._lowFuelWarnCd > 0) this._lowFuelWarnCd -= dt;
    if (this._engineWarnCd > 0) this._engineWarnCd -= dt;
    if (this._bumpWarnCd > 0) this._bumpWarnCd -= dt;

    const fp = focusPos || (activeVeh ? activeVeh.mesh.position : null);
    const cullSq = this._cullDistSq || (110 * 110);
    for (let i = 0; i < this.stations.length; i++) {
      const st = this.stations[i];
      const vis = !fp || (((fp.x - st.centerPos.x) ** 2 + (fp.z - st.centerPos.z) ** 2) <= cullSq);
      if (st.mesh.visible !== vis) st.mesh.visible = vis;
      if (vis) st.pad.rotation.z = elapsed * 0.6;
    }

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

    if (activeVeh) {
      this.nearbyStation = this.findNearbyStation(activeVeh.mesh.position, 14.5);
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

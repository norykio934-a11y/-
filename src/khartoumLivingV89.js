import * as THREE from 'three';
import { KHARTOUM_REAL_DATA_V88 } from './khartoumRealDataV88.js';

// ==================== V89: REAL KHARTOUM LIVING TRAFFIC & STREET LIFE ENGINE ====================
// Dynamically populates EVERY street around the player with:
// 1. Live Sudanese AI Traffic (Hiace Minibuses, Hilux Pickups, Yellow/Red Rakshas, Yellow Taxis, SUVs, Sedans)
//    driving smoothly in right-hand lanes across all 1,194 real OSM road nodes & 9 Nile Bridges!
// 2. Live Animated Sudanese Pedestrians (Jalabiya + Emama, Colorful Thobe, Modern Casual) walking along sidewalks!
// 3. Interactive Refuel + Repair Service at all 6 verified Bashair & Nile Petroleum Fuel Stations!
// Zero-GC object pooling keeps mobile FPS locked at 45-60 FPS!

export class KhartoumLivingEngineV89 {
  constructor(scene, { physics, audio, vehicles, isMobile = false, isWeakMobile = false, callbacks = {} } = {}) {
    this.scene = scene;
    this.physics = physics;
    this.audio = audio;
    this.vehicles = vehicles;
    this.isMobile = !!isMobile;
    this.isWeakMobile = !!isWeakMobile;
    this.cb = callbacks;

    this.root = new THREE.Group();
    this.root.name = 'KhartoumLivingV89';
    this.root.userData.noMerge = true;
    this.root.userData.neverCull = true;
    this.scene.add(this.root);

    this.D = KHARTOUM_REAL_DATA_V88;
    this.nodes = this.D.gpsNodes;
    this.nodeCount = Math.floor(this.nodes.length / 2);
    this.adj = Array.from({ length: this.nodeCount }, () => []);
    this.edgeList = [];

    const edges = this.D.gpsEdges;
    for (let i = 0; i + 1 < edges.length; i += 2) {
      const a = edges[i], b = edges[i + 1];
      const ax = this.nodes[a * 2], az = this.nodes[a * 2 + 1];
      const bx = this.nodes[b * 2], bz = this.nodes[b * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 4) continue;
      this.adj[a].push(b);
      this.adj[b].push(a);
      this.edgeList.push({ a, b, mx: (ax + bx) * 0.5, mz: (az + bz) * 0.5, len });
    }

    // Shared materials (minimal GPU state switches!)
    this.mats = {
      white:   new THREE.MeshLambertMaterial({ color: 0xf8fafc }),
      silver:  new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }),
      dark:    new THREE.MeshLambertMaterial({ color: 0x1e293b }),
      tire:    new THREE.MeshLambertMaterial({ color: 0x111827 }),
      glass:   new THREE.MeshLambertMaterial({ color: 0x334155 }),
      taxiYel: new THREE.MeshLambertMaterial({ color: 0xfacc15 }),
      rakRed:  new THREE.MeshLambertMaterial({ color: 0xdc2626 }),
      hiaceGrn:new THREE.MeshLambertMaterial({ color: 0x15803d }),
      blueCar: new THREE.MeshLambertMaterial({ color: 0x2563eb }),
      maroon:  new THREE.MeshLambertMaterial({ color: 0x7f1d1d }),
      sandCar: new THREE.MeshLambertMaterial({ color: 0xb89c72 }),
      headLit: new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
      tailLit: new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      // Pedestrian Sudanese clothing palettes
      skin1:   new THREE.MeshLambertMaterial({ color: 0x6b4226 }),
      skin2:   new THREE.MeshLambertMaterial({ color: 0x4e2d18 }),
      jalab:   new THREE.MeshLambertMaterial({ color: 0xfaf7f0 }),
      thobe1:  new THREE.MeshLambertMaterial({ color: 0xe11d48 }),
      thobe2:  new THREE.MeshLambertMaterial({ color: 0x0284c7 }),
      thobe3:  new THREE.MeshLambertMaterial({ color: 0xd97706 }),
      thobe4:  new THREE.MeshLambertMaterial({ color: 0x7c3aed }),
      jeans:   new THREE.MeshLambertMaterial({ color: 0x1e3a5f })
    };

    this.cars = [];
    this.peds = [];
    this.fuelCooldown = 0;
    this.hornCooldown = 0;

    const carCount = this.isWeakMobile ? 16 : (this.isMobile ? 22 : 30);
    const pedCount = this.isWeakMobile ? 18 : (this.isMobile ? 26 : 38);

    const carKinds = ['hiace', 'hilux', 'raksha', 'taxi', 'suv', 'sedan', 'hiace', 'raksha', 'taxi', 'sedan'];
    for (let i = 0; i < carCount; i++) {
      this._spawnCar(carKinds[i % carKinds.length], i);
    }
    for (let i = 0; i < pedCount; i++) {
      this._spawnPed(i);
    }
  }

  _buildCarMesh(kind, idx) {
    const g = new THREE.Group();
    const m = this.mats;
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 7);
    wheelGeo.rotateZ(Math.PI / 2);

    const addWheels = (wx, fz, rz) => {
      [[-wx, fz], [wx, fz], [-wx, rz], [wx, rz]].forEach(([x, z]) => {
        const w = new THREE.Mesh(wheelGeo, m.tire);
        w.position.set(x, 0.36, z);
        g.add(w);
      });
    };

    if (kind === 'raksha') {
      // Iconic Sudanese 3-Wheel Raksha (ركشة صفراء/حمراء!)
      const col = idx % 2 === 0 ? m.taxiYel : m.rakRed;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.85, 2.35), col); body.position.y = 0.72;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.82, 1.95), m.dark); canopy.position.set(0, 1.48, -0.15);
      const front = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.6, 0.16), m.glass); front.position.set(0, 1.38, 0.92);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.12), m.headLit); hl.position.set(0, 0.72, 1.18);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.1), m.tailLit); tl.position.set(0, 0.72, -1.18);
      const fw = new THREE.Mesh(wheelGeo, m.tire); fw.scale.set(0.75, 0.75, 0.75); fw.position.set(0, 0.28, 0.98);
      const rwL = fw.clone(); rwL.position.set(-0.68, 0.28, -0.82);
      const rwR = fw.clone(); rwR.position.set(0.68, 0.28, -0.82);
      g.add(body, canopy, front, hl, tl, fw, rwL, rwR);
      return { mesh: g, halfL: 1.3, speed: 9.5 + (idx % 4) * 1.1 };
    }

    if (kind === 'hiace') {
      // Iconic Sudanese Hiace Minibus (حافلة هايس بيضاء بشريط أخضر/أحمر!)
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.75, 4.95), m.white); body.position.y = 1.24;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.28, 4.98), idx % 2 === 0 ? m.hiaceGrn : m.rakRed); stripe.position.y = 1.08;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.62, 4.35), m.glass); win.position.set(0, 1.65, 0.1);
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 3.2), m.dark); rack.position.set(0, 2.18, -0.35);
      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.1), m.headLit); hlL.position.set(-0.66, 0.86, 2.48);
      const hlR = hlL.clone(); hlR.position.x = 0.66;
      const tl = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.22, 0.1), m.tailLit); tl.position.set(0, 0.92, -2.48);
      addWheels(0.96, 1.55, -1.55);
      g.add(body, stripe, win, rack, hlL, hlR, tl);
      return { mesh: g, halfL: 2.6, speed: 12.2 + (idx % 4) * 1.4 };
    }

    if (kind === 'hilux') {
      // Sudanese Hilux Pickup (بوكس هايلكس أبيض!)
      const col = idx % 3 === 0 ? m.silver : m.white;
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.82, 4.85), col); chassis.position.y = 0.84;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.78, 2.05), col); cab.position.set(0, 1.58, 0.35);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.81, 0.56, 1.75), m.glass); win.position.set(0, 1.58, 0.38);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.12, 1.85), m.dark); bed.position.set(0, 1.26, -1.42);
      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.1), m.headLit); hlL.position.set(-0.65, 0.92, 2.43);
      const hlR = hlL.clone(); hlR.position.x = 0.65;
      const tl = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.22, 0.1), m.tailLit); tl.position.set(0, 0.95, -2.43);
      addWheels(0.95, 1.52, -1.48);
      g.add(chassis, cab, win, bed, hlL, hlR, tl);
      return { mesh: g, halfL: 2.5, speed: 13.8 + (idx % 4) * 1.5 };
    }

    if (kind === 'suv') {
      const col = [m.white, m.dark, m.sandCar, m.silver][idx % 4];
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.95, 4.7), col); body.position.y = 0.92;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.78, 2.95), col); cab.position.set(0, 1.72, -0.22);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.87, 0.56, 2.65), m.glass); win.position.set(0, 1.72, -0.2);
      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.1), m.headLit); hlL.position.set(-0.68, 0.96, 2.36);
      const hlR = hlL.clone(); hlR.position.x = 0.68;
      const tl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 0.1), m.tailLit); tl.position.set(0, 0.98, -2.36);
      addWheels(0.98, 1.48, -1.45);
      g.add(body, cab, win, hlL, hlR, tl);
      return { mesh: g, halfL: 2.45, speed: 14.5 + (idx % 4) * 1.6 };
    }

    // Yellow Taxi or Modern Sedan (تاكسي أصفر / ملاكي)
    const isTaxi = kind === 'taxi';
    const col = isTaxi ? m.taxiYel : [m.white, m.silver, m.blueCar, m.maroon, m.dark][idx % 5];
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.72, 4.25), col); body.position.y = 0.74;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.64, 2.15), col); cab.position.set(0, 1.38, -0.15);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.48, 1.88), m.glass); win.position.set(0, 1.38, -0.15);
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.1), m.headLit); hlL.position.set(-0.62, 0.78, 2.13);
    const hlR = hlL.clone(); hlR.position.x = 0.62;
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.2, 0.1), m.tailLit); tl.position.set(0, 0.82, -2.13);
    if (isTaxi) {
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 0.26), m.white);
      sign.position.set(0, 1.8, -0.05);
      g.add(sign);
    }
    addWheels(0.88, 1.32, -1.32);
    g.add(body, cab, win, hlL, hlR, tl);
    return { mesh: g, halfL: 2.2, speed: 13.0 + (idx % 5) * 1.3 };
  }

  _spawnCar(kind, idx) {
    const built = this._buildCarMesh(kind, idx);
    built.mesh.userData.noMerge = true;
    built.mesh.userData.neverCull = true;
    this.root.add(built.mesh);
    const car = {
      kind,
      mesh: built.mesh,
      halfL: built.halfL,
      baseSpeed: built.speed,
      curSpeed: built.speed,
      from: 0,
      to: 1,
      t: Math.random(),
      segLen: 40,
      laneOff: 2.95, // Clean right-hand lane driving!
      x: 0,
      z: 0,
      yaw: 0
    };
    this._relocateCarNear(car, { x: this.D.safeHouse.x, z: this.D.safeHouse.z }, true);
    this.cars.push(car);
  }

  _pickNearbyEdge(focusPos, minDist, maxDist) {
    const min2 = minDist * minDist;
    const max2 = maxDist * maxDist;
    const list = this.edgeList;
    const total = list.length;
    // Fast random probing first (O(1)!)
    for (let k = 0; k < 28; k++) {
      const e = list[Math.floor(Math.random() * total)];
      const dx = e.mx - focusPos.x;
      const dz = e.mz - focusPos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min2 && d2 <= max2) return e;
    }
    // Deterministic scan fallback if needed
    let best = list[0], bestD2 = Infinity;
    for (let i = 0; i < total; i += 3) {
      const e = list[i];
      const dx = e.mx - focusPos.x;
      const dz = e.mz - focusPos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min2 && d2 <= max2) return e;
      if (d2 < bestD2 && d2 > 400) { bestD2 = d2; best = e; }
    }
    return best;
  }

  _relocateCarNear(car, focusPos, initial = false) {
    const e = this._pickNearbyEdge(focusPos, initial ? 28 : 95, initial ? 240 : 275);
    if (!e) return;
    const rev = Math.random() < 0.5;
    car.from = rev ? e.b : e.a;
    car.to = rev ? e.a : e.b;
    car.segLen = Math.max(6, e.len);
    car.t = initial ? Math.random() : 0.05;
    car.curSpeed = car.baseSpeed;
    this._syncCarTransform(car);
  }

  _syncCarTransform(car) {
    const ax = this.nodes[car.from * 2], az = this.nodes[car.from * 2 + 1];
    const bx = this.nodes[car.to * 2], bz = this.nodes[car.to * 2 + 1];
    const dx = bx - ax, dz = bz - az;
    const len = Math.max(1, Math.hypot(dx, dz));
    // Right-hand side normal vector: for forward (ux, uz), right is (-uz, ux)
    const rx = -dz / len, rz = dx / len;
    car.x = ax + dx * car.t + rx * car.laneOff;
    car.z = az + dz * car.t + rz * car.laneOff;
    car.yaw = Math.atan2(dx, dz);
    car.mesh.position.set(car.x, 0.08, car.z);
    car.mesh.rotation.y = car.yaw;
  }

  _spawnPed(idx) {
    const m = this.mats;
    const g = new THREE.Group();
    const style = idx % 3; // 0 = Jalabiya + Emama, 1 = Colorful Sudanese Thobe, 2 = Casual
    const skin = idx % 2 === 0 ? m.skin1 : m.skin2;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), skin);
    head.position.y = 1.56;
    g.add(head);

    let legL, legR;
    if (style === 0) {
      // Classic White Jalabiya + Emama (جلابية بيضاء وعمة سودانية)
      const emama = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.20, 0.16, 8), m.jalab); emama.position.y = 1.69;
      const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 1.06, 7), m.jalab); robe.position.y = 0.88;
      legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.14), m.dark); legL.position.set(-0.09, 0.21, 0);
      legR = legL.clone(); legR.position.x = 0.09;
      g.add(emama, robe, legL, legR);
    } else if (style === 1) {
      // Colorful Sudanese Thobe (ثوب سوداني)
      const thMat = [m.thobe1, m.thobe2, m.thobe3, m.thobe4][idx % 4];
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.21, 7, 6), thMat); hood.position.set(0, 1.59, -0.03);
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.12, 7), thMat); wrap.position.y = 0.88;
      legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.14), m.dark); legL.position.set(-0.08, 0.18, 0);
      legR = legL.clone(); legR.position.x = 0.08;
      g.add(hood, wrap, legL, legR);
    } else {
      // Casual Khartoum Shirt & Trousers
      const shirtMat = [m.blueCar, m.white, m.hiaceGrn, m.sandCar][idx % 4];
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.24), shirtMat); torso.position.y = 1.06;
      legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.16), m.jeans); legL.position.set(-0.11, 0.36, 0);
      legR = legL.clone(); legR.position.x = 0.11;
      g.add(torso, legL, legR);
    }

    g.userData.noMerge = true;
    g.userData.neverCull = true;
    this.root.add(g);

    const ped = {
      mesh: g,
      legL,
      legR,
      from: 0,
      to: 1,
      t: Math.random(),
      segLen: 40,
      sideOff: (idx % 2 === 0 ? 1 : -1) * (6.8 + (idx % 3) * 0.6),
      speed: 1.55 + (idx % 4) * 0.22,
      phase: Math.random() * Math.PI * 2,
      x: 0,
      z: 0
    };
    this._relocatePedNear(ped, { x: this.D.safeHouse.x, z: this.D.safeHouse.z }, true);
    this.peds.push(ped);
  }

  _relocatePedNear(ped, focusPos, initial = false) {
    const e = this._pickNearbyEdge(focusPos, initial ? 16 : 65, initial ? 145 : 175);
    if (!e) return;
    const rev = Math.random() < 0.5;
    ped.from = rev ? e.b : e.a;
    ped.to = rev ? e.a : e.b;
    ped.segLen = Math.max(6, e.len);
    ped.t = Math.random();
    this._syncPedTransform(ped, 0);
  }

  _syncPedTransform(ped, animT) {
    const ax = this.nodes[ped.from * 2], az = this.nodes[ped.from * 2 + 1];
    const bx = this.nodes[ped.to * 2], bz = this.nodes[ped.to * 2 + 1];
    const dx = bx - ax, dz = bz - az;
    const len = Math.max(1, Math.hypot(dx, dz));
    const rx = -dz / len, rz = dx / len;
    ped.x = ax + dx * ped.t + rx * ped.sideOff;
    ped.z = az + dz * ped.t + rz * ped.sideOff;
    ped.mesh.position.set(ped.x, 0.05, ped.z);
    ped.mesh.rotation.y = Math.atan2(dx, dz);
    const swing = Math.sin(animT * 7.2 + ped.phase) * 0.45;
    ped.legL.rotation.x = swing;
    ped.legR.rotation.x = -swing;
  }

  update(dt, elapsed, focusPos, { active = true, isNight = false, activeVeh = null } = {}) {
    if (!focusPos) return;
    const cdt = Math.min(dt, 0.05);
    if (this.fuelCooldown > 0) this.fuelCooldown -= cdt;
    if (this.hornCooldown > 0) this.hornCooldown -= cdt;

    // 1. Update Live Sudanese AI Traffic on Real OSM Khartoum Streets!
    const px = focusPos.x, pz = focusPos.z;
    for (let i = 0; i < this.cars.length; i++) {
      const car = this.cars[i];
      const dFocus2 = (car.x - px) * (car.x - px) + (car.z - pz) * (car.z - pz);
      if (dFocus2 > 315 * 315) {
        this._relocateCarNear(car, focusPos, false);
        continue;
      }

      // Smart braking if player or another AI car is directly ahead!
      let wantSpeed = car.baseSpeed;
      const fwdX = Math.sin(car.yaw);
      const fwdZ = Math.cos(car.yaw);

      // Check player / player's vehicle ahead
      const toPx = px - car.x;
      const toPz = pz - car.z;
      const aheadP = toPx * fwdX + toPz * fwdZ;
      const sideP = Math.abs(toPx * fwdZ - toPz * fwdX);
      if (aheadP > 1.5 && aheadP < 14.5 && sideP < 2.8) {
        wantSpeed = 0;
        if (active && aheadP < 9.5 && this.hornCooldown <= 0) {
          this.hornCooldown = 3.2;
          this.audio?.play?.('horn', { volume: 0.28, pitchVar: 0.14 });
        }
      }

      // Check other AI cars ahead in same lane
      if (wantSpeed > 0) {
        for (let j = 0; j < this.cars.length; j++) {
          if (i === j) continue;
          const o = this.cars[j];
          const ox = o.x - car.x, oz = o.z - car.z;
          const d2 = ox * ox + oz * oz;
          if (d2 > 144) continue;
          const aheadO = ox * fwdX + oz * fwdZ;
          const sideO = Math.abs(ox * fwdZ - oz * fwdX);
          if (aheadO > 1.0 && aheadO < 11.5 && sideO < 2.3) {
            wantSpeed = Math.min(wantSpeed, o.curSpeed * 0.85);
            if (aheadO < 6.5) wantSpeed = 0;
          }
        }
      }

      car.curSpeed += (wantSpeed - car.curSpeed) * Math.min(1, cdt * 5.0);
      car.t += (car.curSpeed * cdt) / car.segLen;

      if (car.t >= 1.0) {
        // Choose next connected road intersection (prefer continuing straight, avoid U-turn!)
        const curNode = car.to;
        const prevNode = car.from;
        const nbrs = this.adj[curNode];
        if (!nbrs || nbrs.length === 0) {
          this._relocateCarNear(car, focusPos, false);
          continue;
        }
        const cx = this.nodes[curNode * 2], cz = this.nodes[curNode * 2 + 1];
        let nextNode = prevNode;
        const choices = nbrs.filter((n) => n !== prevNode);
        if (choices.length === 1) {
          nextNode = choices[0];
        } else if (choices.length > 1) {
          // 65% pick straightest continuation, 35% turn for organic Khartoum traffic!
          if (Math.random() < 0.65) {
            let bestDot = -2;
            for (let k = 0; k < choices.length; k++) {
              const nid = choices[k];
              const ndx = this.nodes[nid * 2] - cx;
              const ndz = this.nodes[nid * 2 + 1] - cz;
              const nl = Math.max(1, Math.hypot(ndx, ndz));
              const dot = (ndx / nl) * fwdX + (ndz / nl) * fwdZ;
              if (dot > bestDot) { bestDot = dot; nextNode = nid; }
            }
          } else {
            nextNode = choices[Math.floor(Math.random() * choices.length)];
          }
        }
        car.from = curNode;
        car.to = nextNode;
        car.t = 0.0;
        car.segLen = Math.max(6, Math.hypot(
          this.nodes[nextNode * 2] - cx,
          this.nodes[nextNode * 2 + 1] - cz
        ));
      }

      this._syncCarTransform(car);

      // Gentle player-vehicle bump push if player slams into AI car
      if (active && activeVeh && activeVeh.mesh) {
        const vx = activeVeh.mesh.position.x - car.x;
        const vz = activeVeh.mesh.position.z - car.z;
        const dist = Math.hypot(vx, vz);
        const minD = car.halfL + 1.45;
        if (dist > 0.01 && dist < minD) {
          const push = (minD - dist) * 0.55;
          activeVeh.mesh.position.x += (vx / dist) * push;
          activeVeh.mesh.position.z += (vz / dist) * push;
          activeVeh.speed *= 0.62;
          car.curSpeed = 0;
        }
      }
    }

    // 2. Update Live Animated Sudanese Pedestrians on Real Sidewalks!
    for (let i = 0; i < this.peds.length; i++) {
      const ped = this.peds[i];
      const d2 = (ped.x - px) * (ped.x - px) + (ped.z - pz) * (ped.z - pz);
      if (d2 > 185 * 185) {
        this._relocatePedNear(ped, focusPos, false);
        continue;
      }
      ped.t += (ped.speed * cdt) / ped.segLen;
      if (ped.t >= 1.0) {
        const curNode = ped.to;
        const prevNode = ped.from;
        const nbrs = this.adj[curNode];
        const choices = nbrs ? nbrs.filter((n) => n !== prevNode) : [];
        const nextNode = choices.length ? choices[Math.floor(Math.random() * choices.length)] : prevNode;
        ped.from = curNode;
        ped.to = nextNode;
        ped.t = 0;
        ped.segLen = Math.max(6, Math.hypot(
          this.nodes[nextNode * 2] - this.nodes[curNode * 2],
          this.nodes[nextNode * 2 + 1] - this.nodes[curNode * 2 + 1]
        ));
      }
      this._syncPedTransform(ped, elapsed);
    }

    // 3. Interactive Refuel & Repair at the 6 Verified V89 Fuel Stations!
    if (active && this.fuelCooldown <= 0 && this.D.fuelStations) {
      for (let i = 0; i < this.D.fuelStations.length; i++) {
        const fs = this.D.fuelStations[i];
        const d2 = (px - fs.x) * (px - fs.x) + (pz - fs.z) * (pz - fs.z);
        if (d2 <= 14 * 14) {
          this.fuelCooldown = 14.0;
          if (activeVeh) {
            if (typeof activeVeh.fuel === 'number') activeVeh.fuel = 100;
            if (typeof activeVeh.hp === 'number') activeVeh.hp = activeVeh.maxHp || 100;
          }
          this.cb.healPlayerFull?.();
          this.audio?.play?.('pickup', { volume: 0.65 });
          this.cb.showToast?.(`⛽ ${fs.n}: تم تفويل المركبة وصيانتها بالكامل مجاناً!`, '#4ade80');
          break;
        }
      }
    }
  }
}

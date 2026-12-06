import * as THREE from 'three';
import { KHARTOUM_REAL_DATA_V88 } from './khartoumRealDataV88.js';

// ==================== V90: 100%-ON-ASPHALT LIVING KHARTOUM TRAFFIC & STREET LIFE ====================
// Reads the EXACT SAME Single-Source-of-Truth `graphNodes` & `graphEdges` that render the 3D asphalt!
// - Mathematically IMPOSSIBLE for AI cars to leave the asphalt or cut across dirt!
// - Dynamic per-tier right-hand lane offset (Secondary 2.1m, Primary 2.7m, Trunk 3.4m)
// - Smooth angular steering around corners & wide polite player braking cone (ZERO ramming into player!)
// - Pedestrians walk strictly along concrete sidewalks (never on asphalt or river bridges!)

function lerpAngle(cur, target, t) {
  let diff = target - cur;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return cur + diff * t;
}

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
    this.root.name = 'KhartoumLivingV90';
    this.root.userData.noMerge = true;
    this.root.userData.neverCull = true;
    this.scene.add(this.root);

    this.D = KHARTOUM_REAL_DATA_V88;
    this.nodes = this.D.graphNodes || this.D.gpsNodes;
    this.nodeCount = Math.floor(this.nodes.length / 2);
    this.adj = Array.from({ length: this.nodeCount }, () => []);
    this.edgeList = [];
    this.walkEdgeList = [];

    const gEdges = this.D.graphEdges;
    for (let i = 0; i + 3 < gEdges.length; i += 4) {
      const a = gEdges[i], b = gEdges[i + 1], tier = gEdges[i + 2], isBr = gEdges[i + 3];
      if (isBr === 2) continue; // Never send public AI traffic into the player's private SafeHouse driveway!
      const ax = this.nodes[a * 2], az = this.nodes[a * 2 + 1];
      const bx = this.nodes[b * 2], bz = this.nodes[b * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 4) continue;
      const laneOff = tier === 3 ? 3.4 : (tier === 2 ? 2.7 : 2.1);
      const sideOff = tier === 3 ? 8.8 : (tier === 2 ? 7.4 : 6.0);
      this.adj[a].push({ to: b, tier, isBr, len, laneOff, sideOff });
      this.adj[b].push({ to: a, tier, isBr, len, laneOff, sideOff });
      const rec = { a, b, tier, isBr, mx: (ax + bx) * 0.5, mz: (az + bz) * 0.5, len, laneOff, sideOff };
      this.edgeList.push(rec);
      if (isBr === 0) this.walkEdgeList.push(rec);
    }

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
    const pedCount = this.isWeakMobile ? 18 : (this.isMobile ? 26 : 36);

    const carKinds = ['hiace', 'hilux', 'raksha', 'taxi', 'suv', 'sedan', 'hiace', 'raksha', 'taxi', 'sedan'];
    for (let i = 0; i < carCount; i++) this._spawnCar(carKinds[i % carKinds.length], i);
    for (let i = 0; i < pedCount; i++) this._spawnPed(i);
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
      return { mesh: g, halfL: 1.3, speed: 9.0 + (idx % 4) * 1.0 };
    }

    if (kind === 'hiace') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.75, 4.95), m.white); body.position.y = 1.24;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.28, 4.98), idx % 2 === 0 ? m.hiaceGrn : m.rakRed); stripe.position.y = 1.08;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.62, 4.35), m.glass); win.position.set(0, 1.65, 0.1);
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 3.2), m.dark); rack.position.set(0, 2.18, -0.35);
      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.1), m.headLit); hlL.position.set(-0.66, 0.86, 2.48);
      const hlR = hlL.clone(); hlR.position.x = 0.66;
      const tl = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.22, 0.1), m.tailLit); tl.position.set(0, 0.92, -2.48);
      addWheels(0.96, 1.55, -1.55);
      g.add(body, stripe, win, rack, hlL, hlR, tl);
      return { mesh: g, halfL: 2.6, speed: 11.5 + (idx % 4) * 1.2 };
    }

    if (kind === 'hilux') {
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
      return { mesh: g, halfL: 2.5, speed: 13.0 + (idx % 4) * 1.3 };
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
      return { mesh: g, halfL: 2.45, speed: 13.5 + (idx % 4) * 1.4 };
    }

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
    return { mesh: g, halfL: 2.2, speed: 12.2 + (idx % 5) * 1.1 };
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
      laneOff: 2.6,
      x: 0,
      z: 0,
      yaw: 0,
      targetYaw: 0
    };
    this._relocateCarNear(car, { x: this.D.safeHouse.x, z: this.D.safeHouse.z }, true);
    this.cars.push(car);
  }

  _pickNearbyEdge(list, focusPos, minDist, maxDist) {
    const min2 = minDist * minDist;
    const max2 = maxDist * maxDist;
    const shX = this.D.safeHouse.x + 22;
    const shZ = this.D.safeHouse.z + 10;
    const total = list.length;
    for (let k = 0; k < 34; k++) {
      const e = list[Math.floor(Math.random() * total)];
      const dx = e.mx - focusPos.x;
      const dz = e.mz - focusPos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min2 && d2 <= max2) {
        if ((e.mx - shX) * (e.mx - shX) + (e.mz - shZ) * (e.mz - shZ) < 55 * 55) continue;
        return e;
      }
    }
    let best = list[0], bestD2 = Infinity;
    for (let i = 0; i < total; i += 2) {
      const e = list[i];
      const dx = e.mx - focusPos.x;
      const dz = e.mz - focusPos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min2 && d2 <= max2) return e;
      if (d2 < bestD2 && d2 > 4900) { bestD2 = d2; best = e; }
    }
    return best;
  }

  _relocateCarNear(car, focusPos, initial = false) {
    const e = this._pickNearbyEdge(this.edgeList, focusPos, initial ? 72 : 110, initial ? 260 : 290);
    if (!e) return;
    const rev = Math.random() < 0.5;
    car.from = rev ? e.b : e.a;
    car.to = rev ? e.a : e.b;
    car.segLen = Math.max(6, e.len);
    car.laneOff = e.laneOff;
    car.t = initial ? Math.random() : 0.05;
    car.curSpeed = car.baseSpeed * 0.7;
    this._syncCarTransform(car, true);
  }

  _syncCarTransform(car, snapYaw = false, dt = 0.016) {
    const ax = this.nodes[car.from * 2], az = this.nodes[car.from * 2 + 1];
    const bx = this.nodes[car.to * 2], bz = this.nodes[car.to * 2 + 1];
    const dx = bx - ax, dz = bz - az;
    const len = Math.max(1, Math.hypot(dx, dz));
    // Right-hand lane normal strictly inside rendered asphalt width!
    const rx = -dz / len, rz = dx / len;
    car.x = ax + dx * car.t + rx * car.laneOff;
    car.z = az + dz * car.t + rz * car.laneOff;
    car.targetYaw = Math.atan2(dx, dz);
    car.yaw = snapYaw ? car.targetYaw : lerpAngle(car.yaw, car.targetYaw, Math.min(1, dt * 9.5));
    car.mesh.position.set(car.x, 0.11, car.z);
    car.mesh.rotation.y = car.yaw;
  }

  _spawnPed(idx) {
    const m = this.mats;
    const g = new THREE.Group();
    const style = idx % 3;
    const skin = idx % 2 === 0 ? m.skin1 : m.skin2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), skin);
    head.position.y = 1.56;
    g.add(head);

    let legL, legR;
    if (style === 0) {
      const emama = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.20, 0.16, 8), m.jalab); emama.position.y = 1.69;
      const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 1.06, 7), m.jalab); robe.position.y = 0.88;
      legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.14), m.dark); legL.position.set(-0.09, 0.21, 0);
      legR = legL.clone(); legR.position.x = 0.09;
      g.add(emama, robe, legL, legR);
    } else if (style === 1) {
      const thMat = [m.thobe1, m.thobe2, m.thobe3, m.thobe4][idx % 4];
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.21, 7, 6), thMat); hood.position.set(0, 1.59, -0.03);
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.12, 7), thMat); wrap.position.y = 0.88;
      legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.14), m.dark); legL.position.set(-0.08, 0.18, 0);
      legR = legL.clone(); legR.position.x = 0.08;
      g.add(hood, wrap, legL, legR);
    } else {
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
      sideSign: idx % 2 === 0 ? 1 : -1,
      sideOff: 7.4,
      speed: 1.5 + (idx % 4) * 0.2,
      phase: Math.random() * Math.PI * 2,
      x: 0,
      z: 0
    };
    this._relocatePedNear(ped, { x: this.D.safeHouse.x, z: this.D.safeHouse.z }, true);
    this.peds.push(ped);
  }

  _relocatePedNear(ped, focusPos, initial = false) {
    const e = this._pickNearbyEdge(this.walkEdgeList, focusPos, initial ? 32 : 70, initial ? 155 : 185);
    if (!e) return;
    const rev = Math.random() < 0.5;
    ped.from = rev ? e.b : e.a;
    ped.to = rev ? e.a : e.b;
    ped.segLen = Math.max(6, e.len);
    ped.sideOff = e.sideOff;
    ped.t = Math.random();
    this._syncPedTransform(ped, 0);
  }

  _syncPedTransform(ped, animT) {
    const ax = this.nodes[ped.from * 2], az = this.nodes[ped.from * 2 + 1];
    const bx = this.nodes[ped.to * 2], bz = this.nodes[ped.to * 2 + 1];
    const dx = bx - ax, dz = bz - az;
    const len = Math.max(1, Math.hypot(dx, dz));
    const rx = -dz / len, rz = dx / len;
    ped.x = ax + dx * ped.t + rx * ped.sideOff * ped.sideSign;
    ped.z = az + dz * ped.t + rz * ped.sideOff * ped.sideSign;
    ped.mesh.position.set(ped.x, 0.0, ped.z);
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

    const px = focusPos.x, pz = focusPos.z;
    for (let i = 0; i < this.cars.length; i++) {
      const car = this.cars[i];
      const dFocus2 = (car.x - px) * (car.x - px) + (car.z - pz) * (car.z - pz);
      if (dFocus2 > 325 * 325) {
        this._relocateCarNear(car, focusPos, false);
        continue;
      }

      let wantSpeed = car.baseSpeed;
      const fwdX = Math.sin(car.targetYaw);
      const fwdZ = Math.cos(car.targetYaw);

      // Wide polite braking cone for player & player's vehicle -> ZERO crashing into you!
      const toPx = px - car.x;
      const toPz = pz - car.z;
      const aheadP = toPx * fwdX + toPz * fwdZ;
      const sideP = Math.abs(toPx * fwdZ - toPz * fwdX);
      if (aheadP > -1.0 && aheadP < 22.0 && sideP < 3.8) {
        wantSpeed = aheadP < 12.5 ? 0 : car.baseSpeed * 0.35;
        if (active && aheadP > 1.0 && aheadP < 12.0 && this.hornCooldown <= 0) {
          this.hornCooldown = 3.5;
          this.audio?.play?.('horn', { volume: 0.25, pitchVar: 0.12 });
        }
      }

      // Check other AI cars ahead in same lane
      if (wantSpeed > 0) {
        for (let j = 0; j < this.cars.length; j++) {
          if (i === j) continue;
          const o = this.cars[j];
          const ox = o.x - car.x, oz = o.z - car.z;
          const d2 = ox * ox + oz * oz;
          if (d2 > 225) continue;
          const aheadO = ox * fwdX + oz * fwdZ;
          const sideO = Math.abs(ox * fwdZ - oz * fwdX);
          if (aheadO > 0.5 && aheadO < 14.0 && sideO < 2.5) {
            wantSpeed = Math.min(wantSpeed, o.curSpeed * 0.8);
            if (aheadO < 7.5) wantSpeed = 0;
          }
        }
      }

      const rate = wantSpeed < car.curSpeed ? 8.5 : 4.2;
      car.curSpeed += (wantSpeed - car.curSpeed) * Math.min(1, cdt * rate);
      car.t += (car.curSpeed * cdt) / car.segLen;

      if (car.t >= 1.0) {
        const curNode = car.to;
        const prevNode = car.from;
        const nbrs = this.adj[curNode];
        if (!nbrs || nbrs.length === 0) {
          this._relocateCarNear(car, focusPos, false);
          continue;
        }
        const cx = this.nodes[curNode * 2], cz = this.nodes[curNode * 2 + 1];
        const choices = nbrs.filter((n) => n.to !== prevNode);
        let picked = nbrs[0];
        if (choices.length === 1) {
          picked = choices[0];
        } else if (choices.length > 1) {
          if (Math.random() < 0.72) {
            let bestDot = -2;
            for (let k = 0; k < choices.length; k++) {
              const c = choices[k];
              const ndx = this.nodes[c.to * 2] - cx;
              const ndz = this.nodes[c.to * 2 + 1] - cz;
              const nl = Math.max(1, Math.hypot(ndx, ndz));
              const dot = (ndx / nl) * fwdX + (ndz / nl) * fwdZ;
              if (dot > bestDot) { bestDot = dot; picked = c; }
            }
          } else {
            picked = choices[Math.floor(Math.random() * choices.length)];
          }
        }
        car.from = curNode;
        car.to = picked.to;
        car.t = 0.0;
        car.segLen = Math.max(6, picked.len);
        car.laneOff = picked.laneOff;
      }

      this._syncCarTransform(car, false, cdt);

      // Gentle player vehicle bumper bump if player drives into a stopped AI car
      if (active && activeVeh && activeVeh.mesh) {
        const vx = activeVeh.mesh.position.x - car.x;
        const vz = activeVeh.mesh.position.z - car.z;
        const dist = Math.hypot(vx, vz);
        const minD = car.halfL + 1.45;
        if (dist > 0.01 && dist < minD) {
          const push = (minD - dist) * 0.55;
          activeVeh.mesh.position.x += (vx / dist) * push;
          activeVeh.mesh.position.z += (vz / dist) * push;
          activeVeh.speed *= 0.65;
          car.curSpeed = 0;
        }
      }
    }

    // 2. Update Pedestrians on Sidewalks (strictly non-bridge edges!)
    for (let i = 0; i < this.peds.length; i++) {
      const ped = this.peds[i];
      const d2 = (ped.x - px) * (ped.x - px) + (ped.z - pz) * (ped.z - pz);
      if (d2 > 195 * 195) {
        this._relocatePedNear(ped, focusPos, false);
        continue;
      }
      ped.t += (ped.speed * cdt) / ped.segLen;
      if (ped.t >= 1.0) {
        const curNode = ped.to;
        const prevNode = ped.from;
        const nbrs = this.adj[curNode];
        const choices = nbrs ? nbrs.filter((n) => n.to !== prevNode && n.isBr === 0) : [];
        const picked = choices.length ? choices[Math.floor(Math.random() * choices.length)] : (nbrs && nbrs.find((n) => n.isBr === 0));
        if (!picked) {
          this._relocatePedNear(ped, focusPos, false);
          continue;
        }
        ped.from = curNode;
        ped.to = picked.to;
        ped.t = 0;
        ped.segLen = Math.max(6, picked.len);
        ped.sideOff = picked.sideOff;
      }
      this._syncPedTransform(ped, elapsed);
    }

    // 3. Interactive Refuel & Repair at the 6 Verified V90 Fuel Stations!
    if (active && this.fuelCooldown <= 0 && this.D.fuelStations) {
      for (let i = 0; i < this.D.fuelStations.length; i++) {
        const fs = this.D.fuelStations[i];
        const d2 = (px - fs.x) * (px - fs.x) + (pz - fs.z) * (pz - fs.z);
        if (d2 <= 15 * 15) {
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

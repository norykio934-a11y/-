import * as THREE from 'three';

export class PhysicsWorld {
  constructor(scene, glowRedTex) {
    this.scene = scene;
    this.glowRedTex = glowRedTex;
    this.colliders = [];
    this.gridCellSize = 24;
    this.colliderGrid = new Map();
    this.shells = [];
    this.particles = [];
    this.tracers = [];
    this.grenades = [];
    this.shockwaves = [];
    this.speedBumps = [];

    this.mugranUnlocked = false;    // Unlocks Mission 5 (Al-Mugran, Burj Al-Fateh & Mak Nimr Bridge)
    this.bridgeUnlocked = false;    // Unlocks Mission 6 (Tuti Suspension Bridge & Tuti Island)
    this.omdurmanUnlocked = false;  // Unlocks Mission 7 (Old Omdurman, Shambat Bridge & Omdurman North)
    this.safeGateClosed = false;

    // V58 Revolution: Real Al-Nasr Block 26 (East Nile) — Clean Planned Sector 01!
    this.zones = {
      alnasr_block26: { minX: -190.0, maxX: 190.0, minZ: -170.0, maxZ: 170.0 }
    };

    this.safeGateBox = { minX: 245.75, maxX: 246.65, minZ: 5.6, maxZ: 14.4 };

    this.shellGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.034, 6);
    this.shellMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.92, roughness: 0.22 });
    this.sparkGeo = new THREE.BoxGeometry(0.075, 0.075, 0.075);
    this.nadeGeo = new THREE.SphereGeometry(0.11, 10, 10);
    this.nadeMat = new THREE.MeshStandardMaterial({ color: 0x263422, metalness: 0.5, roughness: 0.45 });
    this.shockGeo = new THREE.SphereGeometry(1, 16, 12);
    this.sparkMats = new Map();
    this.lineMats = new Map();
  }

  setMugranUnlocked(open) { this.mugranUnlocked = !!open; }
  setBridgeUnlocked(open) { this.bridgeUnlocked = !!open; }
  setOmdurmanUnlocked(open) { this.omdurmanUnlocked = !!open; }
  setSafeGateClosed(closed) { this.safeGateClosed = !!closed; }
  setSafeGateBox(box) { this.safeGateBox = box; }
  setSpeedBumps(list) { this.speedBumps = Array.isArray(list) ? list : []; }

  addBox(cx, cz, w, d) {
    const b = {
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5
    };
    this.colliders.push(b);
    const cs = this.gridCellSize;
    const gx0 = Math.floor(b.minX / cs);
    const gx1 = Math.floor(b.maxX / cs);
    const gz0 = Math.floor(b.minZ / cs);
    const gz1 = Math.floor(b.maxZ / cs);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = `${gx},${gz}`;
        let cell = this.colliderGrid.get(k);
        if (!cell) { cell = []; this.colliderGrid.set(k, cell); }
        cell.push(b);
      }
    }
  }

  hasBoxOverlap(cx, cz, w, d, margin = 1.6) {
    const minX = cx - w * 0.5 - margin;
    const maxX = cx + w * 0.5 + margin;
    const minZ = cz - d * 0.5 - margin;
    const maxZ = cz + d * 0.5 + margin;
    const cs = this.gridCellSize;
    const gx0 = Math.floor(minX / cs);
    const gx1 = Math.floor(maxX / cs);
    const gz0 = Math.floor(minZ / cs);
    const gz1 = Math.floor(maxZ / cs);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const cell = this.colliderGrid.get(`${gx},${gz}`);
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const b = cell[i];
          if (maxX > b.minX && minX < b.maxX && maxZ > b.minZ && minZ < b.maxZ) return true;
        }
      }
    }
    return false;
  }

  _getActiveZones() {
    return [this.zones.alnasr_block26];
  }

  _pushOutOfBox(rx, rz, b, radius) {
    if (rx + radius < b.minX || rx - radius > b.maxX || rz + radius < b.minZ || rz - radius > b.maxZ) {
      return { x: rx, z: rz };
    }
    const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
    const dx = rx - closestX;
    const dz = rz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 1e-5) {
        const push = radius - dist;
        return { x: rx + (dx / dist) * push, z: rz + (dz / dist) * push };
      }
      const dl = Math.abs(rx - b.minX);
      const dr = Math.abs(b.maxX - rx);
      const dt = Math.abs(rz - b.minZ);
      const db = Math.abs(b.maxZ - rz);
      const m = Math.min(dl, dr, dt, db);
      if (m === dl) return { x: b.minX - radius, z: rz };
      if (m === dr) return { x: b.maxX + radius, z: rz };
      if (m === dt) return { x: rx, z: b.minZ - radius };
      return { x: rx, z: b.maxZ + radius };
    }
    return { x: rx, z: rz };
  }

  resolveHorizontal(x, z, radius = 0.52, ignoreObstacles = false) {
    let rx = x;
    let rz = z;

    const activeZones = this._getActiveZones();
    let insideAny = false;
    let bestX = rx;
    let bestZ = rz;
    let bestDistSq = Infinity;

    for (let i = 0; i < activeZones.length; i++) {
      const zn = activeZones[i];
      const cx = Math.max(zn.minX + radius, Math.min(zn.maxX - radius, rx));
      const cz = Math.max(zn.minZ + radius, Math.min(zn.maxZ - radius, rz));
      const dx = rx - cx;
      const dz = rz - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq <= 1e-6) {
        insideAny = true;
        break;
      }
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestX = cx;
        bestZ = cz;
      }
    }
    if (!insideAny) {
      rx = bestX;
      rz = bestZ;
    }

    if (!ignoreObstacles) {
      const cs = this.gridCellSize;
      for (let pass = 0; pass < 2; pass++) {
        const gx0 = Math.floor((rx - radius) / cs);
        const gx1 = Math.floor((rx + radius) / cs);
        const gz0 = Math.floor((rz - radius) / cs);
        const gz1 = Math.floor((rz + radius) / cs);
        for (let gx = gx0; gx <= gx1; gx++) {
          for (let gz = gz0; gz <= gz1; gz++) {
            const cell = this.colliderGrid.get(`${gx},${gz}`);
            if (!cell) continue;
            for (let i = 0; i < cell.length; i++) {
              const b = cell[i];
              if (rx + radius < b.minX || rx - radius > b.maxX || rz + radius < b.minZ || rz - radius > b.maxZ) continue;
              const out = this._pushOutOfBox(rx, rz, b, radius);
              rx = out.x;
              rz = out.z;
            }
          }
        }
        if (this.safeGateClosed) {
          const out = this._pushOutOfBox(rx, rz, this.safeGateBox, radius);
          rx = out.x;
          rz = out.z;
        }
      }
    }
    return { x: rx, z: rz };
  }

  getDistrictName(x, z) {
    if (x >= 74 && x <= 104 && z >= -13 && z <= 13) return 'المنزل الآمن • حي النصر مربع 26';
    if (x <= -162 && z >= 60 && z <= 96) return 'محطة وقود بشائر • حي النصر مربع 26';
    if (x <= -138 && x >= -162) return 'شارع 105 الرئيسي • حي النصر';
    if (x <= -162) return 'السوق التجاري • شارع 105 حي النصر';
    if (z >= 128) return 'شارع الفيحاء – النصر • مدخل مربع 26';
    if (z <= -130) return 'الشارع الشمالي • حدود مربع 25 و 26';
    if (x >= -64 && x <= -4 && z >= -60 && z <= -4) return 'مسجد حي النصر الكبير • مربع 26';
    if (x >= -64 && x <= -4 && z >= 4 && z <= 62) return 'مدرسة حي النصر الأساسية • مربع 26';
    if (x >= 4 && x <= 64 && z >= 4 && z <= 62) return 'ميدان الدافوري • حي النصر مربع 26';
    if (x >= 4 && x <= 64 && z >= -60 && z <= -4) return 'بقالة النصر وست الشاي • مربع 26';
    return 'حي النصر مربع 26 • شرق النيل';
  }

  isBlockedPoint(x, z, r = 0.25) {
    const res = this.resolveHorizontal(x, z, r);
    return Math.hypot(res.x - x, res.z - z) > 0.025;
  }

  _getSparkMat(hex) {
    if (!this.sparkMats.has(hex)) this.sparkMats.set(hex, new THREE.MeshBasicMaterial({ color: hex }));
    return this.sparkMats.get(hex);
  }

  _getLineMat(hex) {
    if (!this.lineMats.has(hex)) this.lineMats.set(hex, new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.9 }));
    return this.lineMats.get(hex);
  }

  spawnShell(worldPos, rightVec) {
    if (this.shells.length >= 16) return;
    const m = new THREE.Mesh(this.shellGeo, this.shellMat);
    m.position.copy(worldPos);
    const vel = rightVec.clone().multiplyScalar(2.4 + Math.random() * 1.1);
    vel.y += 1.4 + Math.random() * 0.7;
    this.scene.add(m);
    this.shells.push({ mesh: m, vel, life: 1.4 });
  }

  spawnTracer(start, end, hex = 0xffcf6e) {
    if (this.tracers.length >= 18) return;
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const line = new THREE.Line(geo, this._getLineMat(hex));
    this.scene.add(line);
    this.tracers.push({ line, life: 0.065 });
  }

  spawnBurst(pos, hex, count = 8, speed = 6.5) {
    const mat = this._getSparkMat(hex);
    const addN = Math.min(count, 42 - this.particles.length);
    for (let i = 0; i < addN; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.copy(pos);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * speed,
        1.0 + Math.random() * (speed * 0.65),
        (Math.random() - 0.5) * speed
      );
      this.scene.add(m);
      this.particles.push({ mesh: m, vel, life: 0.35 + Math.random() * 0.25 });
    }
  }

  spawnGrenade(origin, dir, onExplode) {
    const m = new THREE.Mesh(this.nadeGeo, this.nadeMat);
    m.position.copy(origin);
    this.scene.add(m);
    const vel = dir.clone().multiplyScalar(17.5);
    vel.y += 4.6;
    this.grenades.push({ mesh: m, vel, fuse: 1.45, onExplode });
  }

  spawnShockwave(pos) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff7b29,
      transparent: true,
      opacity: 0.78,
      wireframe: false,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sphere = new THREE.Mesh(this.shockGeo, mat);
    sphere.position.copy(pos);
    sphere.scale.setScalar(0.5);
    this.scene.add(sphere);
    this.shockwaves.push({ mesh: sphere, mat, life: 0.38, maxLife: 0.38 });
  }

  update(dt) {
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= dt;
      s.vel.y -= 14 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += 12 * dt;
      s.mesh.rotation.z += 9 * dt;
      if (s.mesh.position.y < 0.04) {
        s.mesh.position.y = 0.04;
        s.vel.y *= -0.35;
        s.vel.x *= 0.65;
        s.vel.z *= 0.65;
      }
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.shells.splice(i, 1);
      }
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 15 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.setScalar(Math.max(0.01, p.life * 2.2));
      if (p.mesh.position.y < 0.04) {
        p.mesh.position.y = 0.04;
        p.vel.y *= -0.3;
      }
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vel.y -= 18 * dt;
      const nx = g.mesh.position.x + g.vel.x * dt;
      const nz = g.mesh.position.z + g.vel.z * dt;
      const resolved = this.resolveHorizontal(nx, nz, 0.2);
      if (Math.abs(resolved.x - nx) > 0.02) g.vel.x *= -0.5;
      if (Math.abs(resolved.z - nz) > 0.02) g.vel.z *= -0.5;
      g.mesh.position.x = resolved.x;
      g.mesh.position.z = resolved.z;
      g.mesh.position.y += g.vel.y * dt;
      if (g.mesh.position.y < 0.14) {
        g.mesh.position.y = 0.14;
        g.vel.y *= -0.45;
        g.vel.x *= 0.72;
        g.vel.z *= 0.72;
      }
      if (g.fuse <= 0) {
        const blastPos = g.mesh.position.clone();
        this.scene.remove(g.mesh);
        this.grenades.splice(i, 1);
        this.spawnShockwave(blastPos);
        if (g.onExplode) g.onExplode(blastPos);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const prog = 1 - sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(0.5 + prog * 8.5);
      sw.mat.opacity = Math.max(0, (1 - prog) * 0.75);
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
      }
    }
  }
}

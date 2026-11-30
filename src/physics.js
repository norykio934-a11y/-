import * as THREE from 'three';

export class PhysicsWorld {
  constructor(scene, glowRedTex) {
    this.scene = scene;
    this.glowRedTex = glowRedTex;
    this.colliders = [];
    this.shells = [];
    this.particles = [];
    this.tracers = [];
    this.grenades = [];
    this.shockwaves = [];

    this.mugranUnlocked = false;    // Unlocks Mission 5 (Al-Mugran & Burj Al-Fateh Grand Plaza)
    this.bridgeUnlocked = false;    // Unlocks Mission 6 (Tuti Suspension Bridge & Tuti Island)
    this.omdurmanUnlocked = false;  // Unlocks Mission 7 (Old Omdurman Bridge & Historic Souq)
    this.safeGateClosed = false;

    // 7 Connected Sudanese Districts + 2 Driveable Bridges
    // Every single junction overlaps by >= 8.0m so Hilux (r=1.65) & Raksha (r=1.15) NEVER snag!
    this.zones = {
      nile:            { minX: -12.0,  maxX: 12.0,   minZ: -206.0, maxZ: 94.0 },
      manshiya_road:   { minX: 4.0,    maxX: 68.0,   minZ: -1.0,   maxZ: 19.0 },
      manshiya_bridge: { minX: 58.0,   maxX: 142.0,  minZ: 1.0,    maxZ: 17.0 },
      fayhaa:          { minX: 132.0,  maxX: 198.0,  minZ: -26.0,  maxZ: 44.0 },
      alnasr:          { minX: 186.0,  maxX: 274.0,  minZ: -34.0,  maxZ: 56.0 },
      souq6:           { minX: 192.0,  maxX: 268.0,  minZ: -112.0, maxZ: -24.0 },
      umdom:           { minX: 182.0,  maxX: 266.0,  minZ: 46.0,   maxZ: 126.0 },
      university:      { minX: 4.0,    maxX: 56.0,   minZ: 30.0,   maxZ: 92.0 },
      souq:            { minX: 4.0,    maxX: 52.5,   minZ: -122.0, maxZ: -50.0 },
      museum:          { minX: 4.0,    maxX: 48.0,   minZ: -196.0, maxZ: -142.0 },
      mugran:          { minX: -56.0,  maxX: 16.0,   minZ: -268.0, maxZ: -194.0 },
      bridge:          { minX: -116.0, maxX: -4.0,   minZ: -158.0, maxZ: -142.0 },
      tuti:            { minX: -162.0, maxX: -102.0, minZ: -184.0, maxZ: -116.0 },
      omd_bridge:      { minX: -234.0, maxX: -152.0, minZ: -158.0, maxZ: -142.0 },
      omdurman:        { minX: -286.0, maxX: -222.0, minZ: -186.0, maxZ: -114.0 }
    };

    // Dynamic collider for Safe House sliding iron gate when closed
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

  addBox(cx, cz, w, d) {
    this.colliders.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5
    });
  }

  _getActiveZones() {
    const list = [this.zones.nile, this.zones.manshiya_road, this.zones.manshiya_bridge, this.zones.fayhaa, this.zones.alnasr, this.zones.souq6, this.zones.umdom, this.zones.university, this.zones.souq, this.zones.museum];
    if (this.mugranUnlocked) list.push(this.zones.mugran);
    if (this.bridgeUnlocked) list.push(this.zones.bridge, this.zones.tuti);
    if (this.omdurmanUnlocked) list.push(this.zones.omd_bridge, this.zones.omdurman);
    return list;
  }

  _pushOutOfBox(rx, rz, b, radius) {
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
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < this.colliders.length; i++) {
          const out = this._pushOutOfBox(rx, rz, this.colliders[i], radius);
          rx = out.x;
          rz = out.z;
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
    if (x >= 245.8 && x <= 274 && z >= -2 && z <= 22) return 'المنزل الآمن • حي النصر مربع 26';
    if (x >= 186 && z <= -30) return 'سوق ستة الحاج يوسف • شرق النيل';
    if (x >= 182 && z >= 52) return 'أم دوم • حي الهدى • الجريف شرق';
    if (x >= 190) return 'حي النصر مربع 26 • شرق النيل';
    if (x >= 134) return 'شارع الفيحاء • مستشفى شرق النيل';
    if (x >= 60 && z >= -2 && z <= 20) return 'كبري المنشية • النيل الأزرق';
    if (x >= 12 && z >= -2 && z <= 20) return 'شارع المنشية الشرقي';
    if (x < -224) return 'أم درمان القديمة • السوق والبوابة';
    if (x < -160) return 'كبري أم درمان القديم';
    if (x < -108) return 'جزيرة توتي • محطة الإرسال';
    if (x < -12 && z > -162 && z < -138) return 'كبري توتي المعلّق';
    if (z < -196) return 'ساحة المقرن • برج الفاتح';
    if (x > 11 && z >= 28) return 'جامعة الخرطوم • كلية العلوم';
    if (x > 11 && z < -138) return 'ساحة المتحف القومي السوداني';
    if (x > 11 && z > -126 && z < -46) return 'ساحة السوق العربي';
    return 'شارع النيل • الخرطوم';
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

  spawnBurst(pos, hex = 0xffaa33, count = 8, speed = 6.5) {
    const mat = this._getSparkMat(hex);
    const allowed = Math.min(count, Math.max(0, 48 - this.particles.length));
    for (let i = 0; i < allowed; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.copy(pos);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * speed, 1.4 + Math.random() * speed * 0.75, (Math.random() - 0.5) * speed),
        life: 0.34 + Math.random() * 0.24
      });
    }
  }

  spawnGrenade(origin, dir, onExplode) {
    const g = new THREE.Group();
    g.position.copy(origin);
    g.add(new THREE.Mesh(this.nadeGeo, this.nadeMat));
    if (this.glowRedTex) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.glowRedTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      sp.scale.set(0.85, 0.85, 1);
      sp.position.y = 0.08;
      g.add(sp);
    }
    this.scene.add(g);
    this.grenades.push({
      mesh: g,
      vel: dir.clone().multiplyScalar(15.5).add(new THREE.Vector3(0, 4.6, 0)),
      timer: 1.45,
      onExplode
    });
  }

  spawnShockwave(pos) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff7b1a, transparent: true, opacity: 0.65,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(this.shockGeo, mat);
    m.position.copy(pos);
    m.scale.setScalar(0.5);
    this.scene.add(m);
    this.shockwaves.push({ mesh: m, mat, life: 0.32, maxLife: 0.32 });
  }

  update(dt) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      this.tracers[i].life -= dt;
      if (this.tracers[i].life <= 0) {
        this.scene.remove(this.tracers[i].line);
        this.tracers[i].line.geometry.dispose();
        this.tracers.splice(i, 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 14 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.05) { p.mesh.position.y = 0.05; p.vel.y *= -0.35; p.vel.x *= 0.6; p.vel.z *= 0.6; }
      if (p.life <= 0) { this.scene.remove(p.mesh); this.particles.splice(i, 1); }
    }
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= dt;
      s.vel.y -= 15.5 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += 18 * dt;
      s.mesh.rotation.z += 14 * dt;
      if (s.mesh.position.y < 0.025) { s.mesh.position.y = 0.025; s.vel.y *= -0.42; s.vel.x *= 0.62; s.vel.z *= 0.62; }
      if (s.life <= 0) { this.scene.remove(s.mesh); this.shells.splice(i, 1); }
    }
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const gr = this.grenades[i];
      gr.timer -= dt;
      gr.vel.y -= 17.5 * dt;
      const nx = gr.mesh.position.x + gr.vel.x * dt;
      const nz = gr.mesh.position.z + gr.vel.z * dt;
      if (!this.isBlockedPoint(nx, nz, 0.2)) { gr.mesh.position.x = nx; gr.mesh.position.z = nz; }
      else { gr.vel.x *= -0.45; gr.vel.z *= -0.45; }
      gr.mesh.position.y += gr.vel.y * dt;
      if (gr.mesh.position.y < 0.12) { gr.mesh.position.y = 0.12; gr.vel.y *= -0.38; gr.vel.x *= 0.72; gr.vel.z *= 0.72; }
      gr.mesh.rotation.x += 8 * dt;
      if (gr.timer <= 0) {
        const pos = gr.mesh.position.clone();
        this.scene.remove(gr.mesh);
        this.grenades.splice(i, 1);
        this.spawnShockwave(pos);
        if (gr.onExplode) gr.onExplode(pos);
      }
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const p = 1 - sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(0.5 + p * 8.5);
      sw.mat.opacity = (1 - p) * 0.6;
      if (sw.life <= 0) { this.scene.remove(sw.mesh); sw.mat.dispose(); this.shockwaves.splice(i, 1); }
    }
  }
}

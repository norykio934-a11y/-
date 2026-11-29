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

    // Shared geometries & materials for zero memory leak at 60 FPS
    this.shellGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.034, 6);
    this.shellMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.92, roughness: 0.22 });
    this.sparkGeo = new THREE.BoxGeometry(0.075, 0.075, 0.075);
    this.nadeGeo = new THREE.SphereGeometry(0.11, 10, 10);
    this.nadeMat = new THREE.MeshStandardMaterial({ color: 0x263422, metalness: 0.5, roughness: 0.45 });
    this.shockGeo = new THREE.SphereGeometry(1, 16, 12);
    this.sparkMats = new Map();
    this.lineMats = new Map();
  }

  addBox(cx, cz, w, d) {
    this.colliders.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5
    });
  }

  // Smooth Circle-vs-AABB sliding collision inside Khartoum Arena (Nile Street + Souq Al-Arabi)
  resolveHorizontal(x, z, radius = 0.52) {
    let rx = x;
    let rz = z;

    // Arena boundary clamping: Nile Street OR East Souq Al-Arabi Plaza
    const inSouqZ = rz <= -50 && rz >= -118;
    const minX = -11.6 + radius;
    const maxX = (inSouqZ ? 42.5 : 11.7) - radius;
    const minZ = -166 + radius;
    const maxZ = 16.5 - radius;

    rx = Math.max(minX, Math.min(maxX, rx));
    rz = Math.max(minZ, Math.min(maxZ, rz));

    // Resolve against every AABB collider via closest-point pushout
    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 1e-5) {
          const push = radius - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        } else {
          // Center inside box fallback
          const dl = Math.abs(rx - b.minX);
          const dr = Math.abs(b.maxX - rx);
          const dt = Math.abs(rz - b.minZ);
          const db = Math.abs(b.maxZ - rz);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) rx = b.minX - radius;
          else if (m === dr) rx = b.maxX + radius;
          else if (m === dt) rz = b.minZ - radius;
          else rz = b.maxZ + radius;
        }
      }
    }
    return { x: rx, z: rz };
  }

  isBlockedPoint(x, z, r = 0.25) {
    const res = this.resolveHorizontal(x, z, r);
    return Math.hypot(res.x - x, res.z - z) > 0.02;
  }

  _getSparkMat(hex) {
    if (!this.sparkMats.has(hex)) {
      this.sparkMats.set(hex, new THREE.MeshBasicMaterial({ color: hex }));
    }
    return this.sparkMats.get(hex);
  }

  _getLineMat(hex) {
    if (!this.lineMats.has(hex)) {
      this.lineMats.set(hex, new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.9 }));
    }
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
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed,
          1.4 + Math.random() * speed * 0.75,
          (Math.random() - 0.5) * speed
        ),
        life: 0.34 + Math.random() * 0.24
      });
    }
  }

  spawnGrenade(origin, dir, onExplode) {
    const g = new THREE.Group();
    g.position.copy(origin);
    const body = new THREE.Mesh(this.nadeGeo, this.nadeMat);
    g.add(body);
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
    // Tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      this.tracers[i].life -= dt;
      if (this.tracers[i].life <= 0) {
        this.scene.remove(this.tracers[i].line);
        this.tracers[i].line.geometry.dispose();
        this.tracers.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 14 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.05) {
        p.mesh.position.y = 0.05;
        p.vel.y *= -0.35;
        p.vel.x *= 0.6;
        p.vel.z *= 0.6;
      }
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Ejected Brass Shell Casings (with gravity & asphalt bounce)
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= dt;
      s.vel.y -= 15.5 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += 18 * dt;
      s.mesh.rotation.z += 14 * dt;
      if (s.mesh.position.y < 0.025) {
        s.mesh.position.y = 0.025;
        s.vel.y *= -0.42;
        s.vel.x *= 0.62;
        s.vel.z *= 0.62;
      }
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.shells.splice(i, 1);
      }
    }

    // Grenades with wall & floor bounce physics
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const gr = this.grenades[i];
      gr.timer -= dt;
      gr.vel.y -= 17.5 * dt;
      const nx = gr.mesh.position.x + gr.vel.x * dt;
      const nz = gr.mesh.position.z + gr.vel.z * dt;
      if (!this.isBlockedPoint(nx, nz, 0.2)) {
        gr.mesh.position.x = nx;
        gr.mesh.position.z = nz;
      } else {
        gr.vel.x *= -0.45;
        gr.vel.z *= -0.45;
      }
      gr.mesh.position.y += gr.vel.y * dt;
      if (gr.mesh.position.y < 0.12) {
        gr.mesh.position.y = 0.12;
        gr.vel.y *= -0.38;
        gr.vel.x *= 0.72;
        gr.vel.z *= 0.72;
      }
      gr.mesh.rotation.x += 8 * dt;
      if (gr.timer <= 0) {
        const pos = gr.mesh.position.clone();
        this.scene.remove(gr.mesh);
        this.grenades.splice(i, 1);
        this.spawnShockwave(pos);
        if (gr.onExplode) gr.onExplode(pos);
      }
    }

    // Explosion Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const p = 1 - sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(0.5 + p * 8.5);
      sw.mat.opacity = (1 - p) * 0.6;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
      }
    }
  }
}

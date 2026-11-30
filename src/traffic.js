import * as THREE from 'three';
import { addGlowSprite } from './world.js';
import { createContactShadowTexture } from './khartoumRealism.js';

// Living Daytime Street AI Traffic across East Nile (Share'a 105), Al-Manshiya Bridge & Nile Street!
// Builds Sudanese HiAce Minibuses (حافلات), Amjad Vans (أمجد), Sedans & Rakshas that yield politely for the player!

export class TrafficManager {
  constructor(scene, tex, audio) {
    this.scene = scene;
    this.tex = tex;
    this.audio = audio;
    this.cars = [];

    this._spawnCityRoutes();
  }

  _buildTrafficMesh(kind, colorHex) {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.55 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0b1626, roughness: 0.08, metalness: 0.92 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x16181f, roughness: 0.85 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.92 });

    const wheels = [];
    const lights = [];

    if (kind === 'minibus') {
      // Classic Sudanese HiAce Minibus (حافلة المواصلات)
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.45, 5.1), paint);
      body.position.y = 1.15; body.castShadow = true; body.receiveShadow = true; g.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.2, 5.12), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }));
      stripe.position.y = 0.88; g.add(stripe);
      const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.72), glass);
      windF.position.set(0, 1.45, 2.57); g.add(windF);
      [-1.04, 1.04].forEach((sx) => {
        const sw = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.56), glass);
        sw.position.set(sx, 1.45, -0.15); sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        g.add(sw);
      });
      [[-0.98, 1.55], [0.98, 1.55], [-0.98, -1.55], [0.98, -1.55]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 10), tireMat);
        w.rotation.z = Math.PI / 2; w.position.set(wx, 0.38, wz); g.add(w); wheels.push(w);
      });
      [-0.72, 0.72].forEach((lx) => {
        lights.push(addGlowSprite(g, this.tex.glowGold, 2.3, lx, 0.82, 2.62));
        addGlowSprite(g, this.tex.glowRed, 1.35, lx, 0.82, -2.6);
      });
    } else if (kind === 'amjad') {
      // Iconic Sudanese White Amjad Microvan (أمجد)
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.34, 3.65), paint);
      body.position.y = 1.02; body.castShadow = true; g.add(body);
      const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.6), glass);
      wind.position.set(0, 1.32, 1.84); g.add(wind);
      [[-0.74, 1.15], [0.74, 1.15], [-0.74, -1.15], [0.74, -1.15]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 10), tireMat);
        w.rotation.z = Math.PI / 2; w.position.set(wx, 0.31, wz); g.add(w); wheels.push(w);
      });
      [-0.52, 0.52].forEach((lx) => {
        lights.push(addGlowSprite(g, this.tex.glowGold, 2.0, lx, 0.72, 1.88));
        addGlowSprite(g, this.tex.glowRed, 1.2, lx, 0.72, -1.86);
      });
    } else {
      // Commuter Sedan (Click / Accent)
      const low = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.62, 4.35), paint);
      low.position.y = 0.65; low.castShadow = true; g.add(low);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.6, 2.15), paint);
      cab.position.set(0, 1.24, -0.1); g.add(cab);
      const wf = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.54), glass);
      wf.position.set(0, 1.24, 1.0); wf.rotation.x = -0.32; g.add(wf);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.22, 0.18), dark);
      bumper.position.set(0, 0.44, 2.2); g.add(bumper);
      [[-0.88, 1.32], [0.88, 1.32], [-0.88, -1.32], [0.88, -1.32]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10), tireMat);
        w.rotation.z = Math.PI / 2; w.position.set(wx, 0.34, wz); g.add(w); wheels.push(w);
      });
      [-0.64, 0.64].forEach((lx) => {
        lights.push(addGlowSprite(g, this.tex.glowGold, 2.1, lx, 0.72, 2.26));
        addGlowSprite(g, this.tex.glowRed, 1.25, lx, 0.72, -2.24);
      });
    }

    const tsW = kind === 'minibus' ? 3.1 : (kind === 'amjad' ? 2.4 : 2.8);
    const tsL = kind === 'minibus' ? 6.2 : (kind === 'amjad' ? 4.6 : 5.4);
    const tShad = new THREE.Mesh(
      new THREE.PlaneGeometry(tsW, tsL),
      new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.68, depthWrite: false })
    );
    tShad.rotation.x = -Math.PI / 2;
    tShad.position.y = 0.04;
    g.add(tShad);

    this.scene.add(g);
    return { mesh: g, wheels, lights };
  }

  _spawnCityRoutes() {
    const specs = [
      // 1. Share'a 105 Northbound (Um Dom -> Al-Nasr Block 26 -> Souq 6 Haj Yousif)
      { kind: 'minibus', color: 0xe6e8ec, laneX: 232.2, axis: 'z', min: -96, max: 112, dir: -1, speed: 9.2, nightActive: false },
      // 2. Share'a 105 Southbound (Souq 6 -> Al-Nasr -> Um Dom)
      { kind: 'amjad',   color: 0xf4f4f6, laneX: 223.8, axis: 'z', min: -96, max: 112, dir: 1,  speed: 10.4, nightActive: true },
      // 3. Al-Manshiya Bridge & Al-Fayhaa Eastbound (Nile St -> Manshiya Bridge -> Al-Nasr)
      { kind: 'sedan',   color: 0x3b4d66, laneZ: 12.6,  axis: 'x', min: 14,  max: 218, dir: 1,  speed: 11.2, nightActive: true },
      // 4. Al-Manshiya Bridge Westbound (Al-Nasr -> East Nile Hospital -> Manshiya Bridge -> Khartoum)
      { kind: 'minibus', color: 0xdedbd2, laneZ: 5.4,   axis: 'x', min: 14,  max: 218, dir: -1, speed: 8.8,  nightActive: false },
      // 5. Nile Street Khartoum Northbound (University -> Souq Al-Arabi -> Museum)
      { kind: 'amjad',   color: 0xeceef2, laneX: 3.4,   axis: 'z', min: -184, max: 82, dir: -1, speed: 10.6, nightActive: true },
      // 6. Nile Street Khartoum Southbound (Museum -> Souq -> University)
      { kind: 'sedan',   color: 0x7c2d12, laneX: -3.4,  axis: 'z', min: -184, max: 82, dir: 1,  speed: 9.8,  nightActive: false },
      { kind: 'amjad',   color: 0xf1f5f9, laneX: 4.5,   axis: 'z', min: 92,   max: 230, dir: 1,  speed: 11.4, nightActive: true },
      { kind: 'sedan',   color: 0x1e3a5f, laneX: -4.5,  axis: 'z', min: 92,   max: 230, dir: -1, speed: 12.2, nightActive: false },
      { kind: 'minibus', color: 0xe5e7eb, laneX: 206.0, axis: 'z', min: -375, max: -118, dir: -1, speed: 10.2, nightActive: true },
      { kind: 'sedan',   color: 0xb45309, laneZ: 56.5,  axis: 'x', min: 266,  max: 416, dir: 1,  speed: 11.0, nightActive: false },
      // V22 New Arterial Traffic (Share'a Al-Sitteen, Obeid Khatim & Mamoura-Soba Ring!)
      { kind: 'sedan',   color: 0x0f172a, laneX: 184.0, axis: 'z', min: 162,  max: 274, dir: 1,  speed: 12.6, nightActive: true },
      { kind: 'amjad',   color: 0xf8fafc, laneZ: 247.0, axis: 'x', min: -118, max: 146, dir: 1,  speed: 11.4, nightActive: true },
      { kind: 'minibus', color: 0xe2e8f0, laneX: 324.0, axis: 'z', min: 138,  max: 282, dir: -1, speed: 10.6, nightActive: false }
    ];

    specs.forEach((sp, idx) => {
      const rig = this._buildTrafficMesh(sp.kind, sp.color);
      const span = sp.max - sp.min;
      const startCoord = sp.min + ((idx * 0.37 + 0.18) % 0.85) * span;
      if (sp.axis === 'z') {
        rig.mesh.position.set(sp.laneX, 0, startCoord);
        rig.mesh.rotation.y = sp.dir > 0 ? 0 : Math.PI;
      } else {
        rig.mesh.position.set(startCoord, 0, sp.laneZ);
        rig.mesh.rotation.y = sp.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      this.cars.push({
        ...sp,
        ...rig,
        curSpeed: sp.speed,
        honkCd: 0
      });
    });
  }

  update(dt, playerPos, playerVehicles, isNight) {
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      if (c.honkCd > 0) c.honkCd -= dt;

      // Thin out traffic during late-night curfew (only nightActive vehicles remain cruising with bright headlights!)
      const visible = !isNight || c.nightActive;
      c.mesh.visible = visible;
      if (!visible) continue;

      for (const l of c.lights) l.visible = isNight;

      // Forward unit vector
      const fx = c.axis === 'x' ? c.dir : 0;
      const fz = c.axis === 'z' ? c.dir : 0;

      // Check if player or any player vehicle is directly ahead in our lane
      let blocked = false;
      const checkObstacle = (ox, oz, margin) => {
        const dx = ox - c.mesh.position.x;
        const dz = oz - c.mesh.position.z;
        const ahead = dx * fx + dz * fz;
        const lateral = Math.abs(dx * (-fz) + dz * fx);
        if (ahead > 0.5 && ahead < margin && lateral < 3.4) {
          blocked = true;
        }
      };

      checkObstacle(playerPos.x, playerPos.z, 11.0);
      if (playerVehicles) {
        for (let v = 0; v < playerVehicles.length; v++) {
          const pv = playerVehicles[v].mesh.position;
          checkObstacle(pv.x, pv.z, 12.5);
        }
      }

      if (blocked) {
        c.curSpeed = THREE.MathUtils.lerp(c.curSpeed, 0, dt * 7.5);
        const distP = Math.hypot(playerPos.x - c.mesh.position.x, playerPos.z - c.mesh.position.z);
        if (c.honkCd <= 0 && distP < 18) {
          c.honkCd = 3.8 + Math.random() * 2;
          this.audio.playSpatial('horn', distP, 26, 0.55);
        }
      } else {
        c.curSpeed = THREE.MathUtils.lerp(c.curSpeed, c.speed, dt * 3.5);
      }

      // Advance smoothly along route & loop cleanly
      if (c.axis === 'z') {
        c.mesh.position.z += c.dir * c.curSpeed * dt;
        if (c.dir > 0 && c.mesh.position.z > c.max) c.mesh.position.z = c.min;
        if (c.dir < 0 && c.mesh.position.z < c.min) c.mesh.position.z = c.max;
      } else {
        c.mesh.position.x += c.dir * c.curSpeed * dt;
        if (c.dir > 0 && c.mesh.position.x > c.max) c.mesh.position.x = c.min;
        if (c.dir < 0 && c.mesh.position.x < c.min) c.mesh.position.x = c.max;
      }

      // Spin wheels proportionally
      for (const w of c.wheels) w.rotation.x += c.curSpeed * dt * 2.2;
    }
  }
}

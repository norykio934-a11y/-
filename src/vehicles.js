import * as THREE from 'three';
import { addGlowSprite } from './world.js';
import { createContactShadowTexture } from './khartoumRealism.js';

export class VehicleManager {
  constructor(scene, physics, tex, audio) {
    this.scene = scene;
    this.physics = physics;
    this.tex = tex;
    this.audio = audio;
    this.vehicles = [];
    this.activeVehicle = null;
    this.gunnerVehicle = null;
    this.hornCd = 0;
    this.tuning = { colorHex: 0xe2e6ec, turbo: false, armorRam: false };

    this.headlight = new THREE.SpotLight(0xfff4d6, 0, 82, Math.PI / 3.3, 0.48, 1.2);
    this.headTarget = new THREE.Object3D();
    scene.add(this.headlight, this.headTarget);
    this.headlight.target = this.headTarget;

    this._spawnInitialFleet();
  }

  _spawnInitialFleet() {
    this.spawnVehicle('hilux',   'بوكس هايلوكس — حي النصر (4x4)',     235.5, -2.5,   -Math.PI / 2, 0xe2e6ec);
    this.spawnVehicle('raksha',  'ركشة سوق ستة الحاج يوسف',            224.0, -56.0,  0,            0xdc2626);
    this.spawnVehicle('hilux',   'بوكس طوارئ مستشفى شرق النيل',        162.0, 22.0,   -Math.PI / 2, 0xdce4ec);
    this.spawnVehicle('hilux',   'بوكس شارع النيل',                    3.6,   -16.0,  Math.PI,      0xcbd5e1);
    this.spawnVehicle('raksha',  'ركشة السوق العربي',                  -3.6,  -46.0,  Math.PI - 0.15, 0xdc2626);
    this.spawnVehicle('hilux',   'بوكس طوارئ كبري توتي',               3.4,   -144.0, Math.PI + 0.1, 0x475569);
    this.spawnVehicle('hilux',   'بوكس جامعة الخرطوم',                 20.0,  56.0,   -Math.PI / 2, 0x1e3a5f);
    this.spawnVehicle('hilux',   'بوكس دورية أم درمان',                -240.0,-142.0, Math.PI / 2,  0xb89f78);
    this.spawnVehicle('gt',      'سيارة سباق GT — حي النصر',           222.0, 20.0,   -Math.PI / 2, 0xe11d48);
    this.spawnVehicle('gt',      'سيارة سباق GT — مطار الخرطوم',       26.0,  218.0,  Math.PI / 2,  0xf59e0b);
    this.spawnVehicle('gt',      'سيارة سباق GT — حي الرياض',          -60.0, 174.0,  0,            0x2563eb);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 مدرّع — الساحة الخضراء', 18.0, 266.0,  Math.PI,      0x18181b);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 مدرّع — سوبا شرق',       348.0, 62.0,  0,            0x3f4e3c);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — الخرطوم بحري',         202.0,-156.0, Math.PI,      0xe2e8f0);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — إستاد أم درمان',      -268.0,-288.0, -Math.PI / 2, 0x7c2d12);
    // V22 Phase 2 Fleet (Share'a Al-Sitteen, Al-Mamoura, Safia/Kafouri, Mohandeseen)
    this.spawnVehicle('gt',      'سيارة سباق GT — شارع الستين',         184.0, 224.0,  0,            0x0ea5e9);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — حي المعمورة',          258.0, 304.0,  Math.PI / 2,  0xf8fafc);
    this.spawnVehicle('gt',      'سيارة سباق GT — الصافية وكافوري',     328.0,-268.0,  Math.PI,      0x10b981);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — حي المهندسين',         -266.0,-72.0,  0,            0xe2e6ec);
  }

  spawnVehicle(kind, name, x, z, rotY, colorHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    // Separate Suspension Body Group so the chassis pitches/rolls realistically on springs!
    const bodyGroup = new THREE.Group();
    g.add(bodyGroup);

    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a1628, roughness: 0.06, metalness: 0.96, envMapIntensity: 1.9 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xb4b8c2, metalness: 0.9, roughness: 0.2 });
    const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.24, metalness: 0.62, envMapIntensity: 1.45 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x16181f, roughness: 0.78, metalness: 0.2 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd4d8e0, metalness: 0.95, roughness: 0.15 });

    const wheels = [];
    const frontSteerPivots = [];
    const brakeLights = [];
    let armorRamMesh = null;
    const isHilux = kind === 'hilux';
    const isCruiser = kind === 'cruiser';
    const isGT = kind === 'gt';

    if (isGT) {
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.44, 4.65), paint);
      chassis.position.y = 0.52; bodyGroup.add(chassis);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.52, 2.05), glassMat);
      cabin.position.set(0, 0.96, -0.15); bodyGroup.add(cabin);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.08, 0.42), darkMat);
      wing.position.set(0, 1.08, -2.18); bodyGroup.add(wing);
      [-0.86, 0.86].forEach((sx) => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.14), darkMat);
        st.position.set(sx, 0.88, -2.18); bodyGroup.add(st);
      });
      [[-1.02, 1.44, true], [1.02, 1.44, true], [-1.02, -1.42, false], [1.02, -1.42, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group();
        steerPivot.position.set(wx, 0.36, wz);
        const wSpin = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.32, 12), tireMat); tire.rotation.z = Math.PI / 2;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 8), chromeMat); rim.rotation.z = Math.PI / 2;
        wSpin.add(tire, rim); steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });
      [-0.74, 0.74].forEach((lx) => {
        addGlowSprite(bodyGroup, this.tex.glowCyan, 2.4, lx, 0.56, 2.38);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.75, lx, 0.62, -2.36));
      });
    } else if (isHilux || isCruiser) {
      // Sculpted Multi-Part Sudanese Toyota Hilux 4x4 Body
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.56, 4.92), paint);
      lowerBody.position.y = 0.68; lowerBody.castShadow = true; lowerBody.receiveShadow = true; bodyGroup.add(lowerBody);

      // Sloped Engine Hood + Front Fender Flairs
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.24, 1.52), paint);
      hood.position.set(0, 1.02, 1.66); hood.rotation.x = 0.08; hood.castShadow = true; bodyGroup.add(hood);

      // Side Step Rails & Heavy Bullbar Bumper
      [-1.04, 1.04].forEach((sx) => {
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 2.2), darkMat);
        step.position.set(sx, 0.38, 0.15); bodyGroup.add(step);
      });
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.3, 0.3), darkMat);
      bumper.position.set(0, 0.5, 2.5); bodyGroup.add(bumper);
      const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 0.08), chromeMat);
      bullbar.position.set(0, 0.84, 2.62); bodyGroup.add(bullbar);

      // Heavy Armored Steel Ram Guard (unlocked in Al-Nasr Garage Workshop!)
      armorRamMesh = new THREE.Group();
      const ramPl = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.56, 0.34), darkMat);
      ramPl.position.set(0, 0.62, 2.72);
      const ramBarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), chromeMat);
      ramBarTop.rotation.z = Math.PI / 2;
      ramBarTop.position.set(0, 1.02, 2.74);
      armorRamMesh.add(ramPl, ramBarTop);
      armorRamMesh.visible = false;
      bodyGroup.add(armorRamMesh);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.34, 0.08), darkMat);
      grille.position.set(0, 0.88, 2.47); bodyGroup.add(grille);

      // Cabin, Sloped Windshield, Side Windows, Mirrors & Roof Rack
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.82, 1.88), paint);
      cabin.position.set(0, 1.48, 0.28); cabin.castShadow = true; bodyGroup.add(cabin);
      const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 0.68), glassMat);
      windF.position.set(0, 1.5, 1.24); windF.rotation.x = -0.28; bodyGroup.add(windF);
      const windB = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.56), glassMat);
      windB.position.set(0, 1.5, -0.67); windB.rotation.y = Math.PI; bodyGroup.add(windB);
      [-0.94, 0.94].forEach((mx) => {
        const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.52), glassMat);
        sideWin.position.set(mx, 1.52, 0.26); sideWin.rotation.y = mx > 0 ? Math.PI / 2 : -Math.PI / 2;
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.12), darkMat);
        mirror.position.set(mx + (mx > 0 ? 0.1 : -0.1), 1.24, 0.95);
        bodyGroup.add(sideWin, mirror);
      });

      // Pickup Bed, Steel Rollbar & Spare Tire inside Bed!
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 1.95), darkMat);
      bed.position.set(0, 0.98, -1.42); bodyGroup.add(bed);
      const rollbar = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 6, 14, Math.PI), chromeMat);
      rollbar.position.set(0, 1.06, -0.58); bodyGroup.add(rollbar);
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12), tireMat);
      spare.position.set(0, 1.18, -1.55); bodyGroup.add(spare);

      // 4 Wheels with Real Front Steering Pivots!
      [[-1.0, 1.52, true], [1.0, 1.52, true], [-1.0, -1.42, false], [1.0, -1.42, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group();
        steerPivot.position.set(wx, 0.42, wz);
        const wSpin = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 14), tireMat);
        tire.rotation.z = Math.PI / 2;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 8), rimMat);
        rim.rotation.z = Math.PI / 2;
        wSpin.add(tire, rim);
        steerPivot.add(wSpin);
        g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

      [-0.74, 0.74].forEach((lx) => {
        addGlowSprite(bodyGroup, this.tex.glowGold, 2.6, lx, 0.86, 2.58);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.6, lx, 0.84, -2.52));
      });
    } else {
      // Detailed Sudanese 3-Wheel Raksha with Steering Front Fork
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.72, 2.35), paint);
      base.position.y = 0.68; base.castShadow = true; bodyGroup.add(base);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.98, 0.62), paint);
      nose.position.set(0, 0.9, 1.18); bodyGroup.add(nose);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.16, 2.18), darkMat);
      roof.position.set(0, 1.92, -0.05); bodyGroup.add(roof);
      const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.58), glassMat);
      wind.position.set(0, 1.54, 1.14); wind.rotation.x = -0.18; bodyGroup.add(wind);

      [[-0.62, 0.82], [0.62, 0.82], [-0.62, -0.98], [0.62, -0.98]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.96, 6), darkMat);
        p.position.set(px, 1.44, pz); bodyGroup.add(p);
      });

      [[0, 1.18, true], [-0.66, -0.82, false], [0.66, -0.82, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group();
        steerPivot.position.set(wx, 0.28, wz);
        const wSpin = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12), tireMat);
        tire.rotation.z = Math.PI / 2;
        wSpin.add(tire);
        steerPivot.add(wSpin);
        g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

      addGlowSprite(bodyGroup, this.tex.glowGold, 2.2, 0, 0.88, 1.56);
      [-0.48, 0.48].forEach((lx) => {
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.35, lx, 0.68, -1.24));
      });
    }

    // Zero-FPS-Cost Grounded Baked Contact Shadow underneath every Vehicle!
    const shadW = isGT ? 3.1 : (isHilux || isCruiser ? 3.2 : 2.1);
    const shadL = isGT ? 5.6 : (isHilux || isCruiser ? 6.0 : 3.2);
    const cShad = new THREE.Mesh(
      new THREE.PlaneGeometry(shadW, shadL),
      new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.72, depthWrite: false })
    );
    cShad.rotation.x = -Math.PI / 2;
    cShad.position.y = 0.045;
    g.add(cShad);

    this.scene.add(g);
    const v = {
      id: this.vehicles.length,
      kind,
      name,
      mesh: g,
      bodyGroup,
      wheels,
      frontSteerPivots,
      brakeLights,
      speed: 0,
      prevSpeed: 0,
      steerVisual: 0,
      suspRoll: 0,
      suspPitch: 0,
      paintMat: paint,
      armorRamMesh,
      baseMaxSpeed: isGT ? 32.0 : (isCruiser ? 26.8 : (isHilux ? 23.5 : 17.5)),
      baseAccel: isGT ? 22.5 : (isCruiser ? 17.2 : (isHilux ? 14.8 : 13.2)),
      maxSpeed: isGT ? 32.0 : (isCruiser ? 26.8 : (isHilux ? 23.5 : 17.5)),
      maxReverse: isGT ? -10.5 : (isCruiser ? -9.5 : (isHilux ? -8.5 : -6.5)),
      accel: isGT ? 22.5 : (isCruiser ? 17.2 : (isHilux ? 14.8 : 13.2)),
      turnRate: isGT ? 2.25 : (isCruiser ? 1.95 : (isHilux ? 1.88 : 2.55)),
      radius: isGT ? 1.55 : (isCruiser ? 1.72 : (isHilux ? 1.65 : 1.15)),
      camDist: isGT ? 6.8 : (isCruiser ? 8.0 : (isHilux ? 7.6 : 5.6)),
      camHeight: isGT ? 2.55 : (isCruiser ? 3.4 : (isHilux ? 3.2 : 2.5)),
      ramCooldown: 0,
      netTarget: null
    };
    this.vehicles.push(v);
    return v;
  }

  applyCustomModel(kind, glbScene, modelLib) {
    for (const v of this.vehicles) {
      if (v.kind !== kind) continue;
      const targetH = kind === 'hilux' ? 2.0 : 1.95;
      const fitted = modelLib.fitModelToSize(glbScene.clone(true), targetH, true, 0);
      v.bodyGroup.children.forEach((ch) => { if (!ch.isSprite) ch.visible = false; });
      v.bodyGroup.add(fitted);
    }
  }

  applyTuning(partial) {
    this.tuning = { ...this.tuning, ...partial };
    for (const v of this.vehicles) {
      if (v.kind === 'hilux') {
        if (this.tuning.colorHex && v.paintMat && v.id === 0) {
          v.paintMat.color.setHex(this.tuning.colorHex);
        }
        if (v.armorRamMesh) v.armorRamMesh.visible = !!this.tuning.armorRam;
      }
      v.maxSpeed = v.baseMaxSpeed * (this.tuning.turbo ? 1.25 : 1.0);
      v.accel = v.baseAccel * (this.tuning.turbo ? 1.28 : 1.0);
    }
  }

  getBedWorldPosition(v) {
    if (!v) return new THREE.Vector3();
    // Standing right behind the steel rollbar in the Hilux cargo bed!
    return new THREE.Vector3(0, 2.32, -1.22).applyMatrix4(v.mesh.matrixWorld);
  }

  findNearest(pos, maxDist = 4.6) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const d = Math.hypot(v.mesh.position.x - pos.x, v.mesh.position.z - pos.z);
      if (d < bestD) { bestD = d; best = v; }
    }
    return best;
  }

  enter(vehicle) {
    this.activeVehicle = vehicle;
    this.headlight.intensity = 118;
    this.audio.play('horn', { volume: 0.45, rate: vehicle.kind === 'raksha' ? 1.35 : 1.0 });
  }

  exit(playerPos) {
    if (!this.activeVehicle) return null;
    const v = this.activeVehicle;
    this.activeVehicle = null;
    this.headlight.intensity = 0;
    this.audio.setEngineState(false, 0);

    const dist = v.radius + 1.05;
    const offsets = [Math.PI / 2, -Math.PI / 2, Math.PI, 0];
    let chosen = null;
    for (const off of offsets) {
      const ang = v.mesh.rotation.y + off;
      const tx = v.mesh.position.x + Math.sin(ang) * dist;
      const tz = v.mesh.position.z + Math.cos(ang) * dist;
      const safe = this.physics.resolveHorizontal(tx, tz, 0.55);
      if (Math.hypot(safe.x - tx, safe.z - tz) < 0.25) { chosen = safe; break; }
    }
    if (!chosen) chosen = this.physics.resolveHorizontal(v.mesh.position.x, v.mesh.position.z, 0.55);
    playerPos.set(chosen.x, 1.72, chosen.z);
    return v;
  }

  honk() {
    if (!this.activeVehicle || this.hornCd > 0) return;
    this.hornCd = 0.55;
    this.audio.play('horn', { volume: 0.72, rate: this.activeVehicle.kind === 'raksha' ? 1.38 : 1.0 });
  }

  applyRemoteTransform(id, x, z, rotY, speed = 0, steer = 0) {
    const v = this.vehicles[id];
    if (!v || v === this.activeVehicle) return;
    const now = performance.now();
    if (!v.netTarget) {
      v.mesh.position.x = x;
      v.mesh.position.z = z;
      v.mesh.rotation.y = rotY;
    }
    v.netTarget = { x, z, ry: rotY, spd: speed || 0, steer: steer || 0, rxTime: now };
  }

  // Smooth 60fps velocity dead-reckoning & damping for remote vehicles (zero truck-bed lag!)
  updateRemoteVehicles(dt) {
    const now = performance.now();
    for (const v of this.vehicles) {
      if (v === this.activeVehicle || !v.netTarget) continue;
      const nt = v.netTarget;
      const ageSec = (now - nt.rxTime) * 0.001;
      if (ageSec > 1.5) {
        v.netTarget = null;
        continue;
      }

      // Advance dead-reckoning target along vehicle velocity between network packets
      const extrap = Math.min(ageSec, 0.16);
      const predX = nt.x + Math.sin(nt.ry) * nt.spd * extrap;
      const predZ = nt.z + Math.cos(nt.ry) * nt.spd * extrap;

      const k = 1 - Math.exp(-16 * dt);
      const distErr = Math.hypot(predX - v.mesh.position.x, predZ - v.mesh.position.z);
      if (distErr > 22) {
        v.mesh.position.x = predX;
        v.mesh.position.z = predZ;
      } else {
        v.mesh.position.x += (predX - v.mesh.position.x) * k;
        v.mesh.position.z += (predZ - v.mesh.position.z) * k;
      }

      let yd = nt.ry - v.mesh.rotation.y;
      while (yd > Math.PI) yd -= Math.PI * 2;
      while (yd < -Math.PI) yd += Math.PI * 2;
      v.mesh.rotation.y += yd * k;

      v.speed = THREE.MathUtils.lerp(v.speed, nt.spd, k);
      for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.15;
      v.steerVisual = THREE.MathUtils.lerp(v.steerVisual, -nt.steer * 0.44, dt * 11);
      for (const piv of v.frontSteerPivots) piv.rotation.y = v.steerVisual;
      v.mesh.updateMatrixWorld(true);
    }
  }

  // Generic per-vehicle driver update (used for Player 2 in Split-Screen!)
  updateDriverVehicle(v, dt, controls, camera, monsters, onRamMonster, onCrashImpact) {
    if (!v) return null;
    if (v.ramCooldown > 0) v.ramCooldown -= dt;
    const { throttle = 0, brake = 0, steer = 0, handbrake = false, camYawOffset = 0 } = controls;
    v.prevSpeed = v.speed;

    if (throttle > 0.05) v.speed += v.accel * throttle * dt;
    else if (brake > 0.05) {
      if (v.speed > 0.8) v.speed -= v.accel * 2.2 * brake * dt;
      else v.speed -= v.accel * 0.85 * brake * dt;
    } else {
      v.speed *= Math.pow(0.28, dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }
    if (handbrake) v.speed *= Math.pow(0.06, dt);
    v.speed = Math.max(v.maxReverse, Math.min(v.maxSpeed, v.speed));

    const speedFactor = Math.min(1, Math.abs(v.speed) / 4.2);
    const revSign = v.speed >= 0 ? 1 : -1;
    const driftBoost = handbrake ? 1.45 : 1.0;
    if (Math.abs(steer) > 0.04 && speedFactor > 0.04) {
      v.mesh.rotation.y -= steer * v.turnRate * speedFactor * revSign * driftBoost * dt;
    }

    const accelDelta = (v.speed - v.prevSpeed) / Math.max(dt, 0.008);
    v.suspPitch = THREE.MathUtils.lerp(v.suspPitch, THREE.MathUtils.clamp(-accelDelta * 0.0038, -0.065, 0.075), dt * 8);
    v.suspRoll = THREE.MathUtils.lerp(v.suspRoll, THREE.MathUtils.clamp(-steer * speedFactor * (handbrake ? 0.12 : 0.075) * revSign, -0.14, 0.14), dt * 8);
    v.bodyGroup.rotation.x = v.suspPitch;
    v.bodyGroup.rotation.z = v.suspRoll;
    v.bodyGroup.position.y = Math.sin(performance.now() * 0.028) * (0.004 + speedFactor * 0.012);

    v.steerVisual = THREE.MathUtils.lerp(v.steerVisual, -steer * 0.44, dt * 11);
    for (const piv of v.frontSteerPivots) piv.rotation.y = v.steerVisual;

    const fwdX = Math.sin(v.mesh.rotation.y);
    const fwdZ = Math.cos(v.mesh.rotation.y);
    const targetX = v.mesh.position.x + fwdX * v.speed * dt;
    const targetZ = v.mesh.position.z + fwdZ * v.speed * dt;
    const res = this.physics.resolveHorizontal(targetX, targetZ, v.radius);
    if (Math.hypot(res.x - targetX, res.z - targetZ) > 0.08 && Math.abs(v.speed) > 6.5) {
      this.audio.play('crash', { volume: Math.min(0.75, Math.abs(v.speed) / 22) });
      if (onCrashImpact) onCrashImpact(Math.abs(v.speed));
      v.speed *= 0.35;
    }
    v.mesh.position.x = res.x;
    v.mesh.position.z = res.z;
    v.mesh.updateMatrixWorld(true);

    for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.15;
    const brakingNow = brake > 0.1 || handbrake;
    for (const bl of v.brakeLights) bl.scale.setScalar(brakingNow ? 2.5 : 1.45);

    if (Math.abs(v.speed) > 4.2 && v.ramCooldown <= 0) {
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.mesh.position.x - v.mesh.position.x, m.mesh.position.z - v.mesh.position.z);
        if (d < v.radius + 1.15 * m.scale) {
          v.ramCooldown = 0.22;
          const ramMult = this.tuning.armorRam ? 1.6 : 1.0;
          const ramDmg = (m.kind === 'boss' ? 115 : 165) * Math.max(0.45, Math.abs(v.speed) / v.maxSpeed) * ramMult;
          this.audio.play('crash', { volume: 0.85 });
          if (onRamMonster) onRamMonster(m, ramDmg, v.mesh.position);
          v.speed *= m.kind === 'boss' ? 0.35 : 0.78;
          break;
        }
      }
    }

    if (camera) {
      const camAngle = v.mesh.rotation.y + camYawOffset;
      const backX = -Math.sin(camAngle);
      const backZ = -Math.cos(camAngle);
      const dynamicDist = v.camDist + speedFactor * 0.85;
      let safeDist = dynamicDist;
      for (let step = 2.0; step <= dynamicDist; step += 0.9) {
        if (this.physics.isBlockedPoint(v.mesh.position.x + backX * step, v.mesh.position.z + backZ * step, 0.45)) {
          safeDist = Math.max(2.2, step - 0.6);
          break;
        }
      }
      camera.position.lerp(
        new THREE.Vector3(v.mesh.position.x + backX * safeDist, v.mesh.position.y + (safeDist < 4.5 ? v.camHeight * 0.85 : v.camHeight), v.mesh.position.z + backZ * safeDist),
        Math.min(1, dt * 9.5)
      );
      camera.lookAt(v.mesh.position.x + Math.sin(v.mesh.rotation.y) * 5.8, v.mesh.position.y + 1.55, v.mesh.position.z + Math.cos(v.mesh.rotation.y) * 5.8);
    }

    return { pos: v.mesh.position, rotY: v.mesh.rotation.y, speed: v.speed, steer, kmh: Math.round(Math.abs(v.speed) * 4.2), id: v.id };
  }

  update(dt, controls, camera, monsters, onRamMonster, onCrashImpact) {
    if (this.hornCd > 0) this.hornCd -= dt;

    this.updateRemoteVehicles(dt);
    for (const v of this.vehicles) {
      if (v !== this.activeVehicle && !v.netTarget) {
        if (Math.abs(v.speed) > 0.05) {
          v.speed *= Math.pow(0.08, dt);
          const fwdX = Math.sin(v.mesh.rotation.y);
          const fwdZ = Math.cos(v.mesh.rotation.y);
          const res = this.physics.resolveHorizontal(v.mesh.position.x + fwdX * v.speed * dt, v.mesh.position.z + fwdZ * v.speed * dt, v.radius);
          v.mesh.position.x = res.x;
          v.mesh.position.z = res.z;
        }
        v.bodyGroup.rotation.x = THREE.MathUtils.lerp(v.bodyGroup.rotation.x, 0, dt * 6);
        v.bodyGroup.rotation.z = THREE.MathUtils.lerp(v.bodyGroup.rotation.z, 0, dt * 6);
        v.bodyGroup.position.y = THREE.MathUtils.lerp(v.bodyGroup.position.y, 0, dt * 8);
      }
    }

    const v = this.activeVehicle;
    if (!v) return null;
    if (v.ramCooldown > 0) v.ramCooldown -= dt;

    const { throttle = 0, brake = 0, steer = 0, handbrake = false, camYawOffset = 0 } = controls;
    v.prevSpeed = v.speed;

    if (throttle > 0.05) {
      v.speed += v.accel * throttle * dt;
    } else if (brake > 0.05) {
      if (v.speed > 0.8) v.speed -= v.accel * 2.2 * brake * dt;
      else v.speed -= v.accel * 0.85 * brake * dt;
    } else {
      v.speed *= Math.pow(0.28, dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }

    if (handbrake) v.speed *= Math.pow(0.06, dt);
    v.speed = Math.max(v.maxReverse, Math.min(v.maxSpeed, v.speed));

    const speedFactor = Math.min(1, Math.abs(v.speed) / 4.2);
    const revSign = v.speed >= 0 ? 1 : -1;
    const driftBoost = handbrake ? 1.45 : 1.0;
    if (Math.abs(steer) > 0.04 && speedFactor > 0.04) {
      v.mesh.rotation.y -= steer * v.turnRate * speedFactor * revSign * driftBoost * dt;
    }

    // REAL SUSPENSION PHYSICS: Acceleration Squat, Braking Nose-Dive, Cornering Body-Roll & Engine Rumble!
    const accelDelta = (v.speed - v.prevSpeed) / Math.max(dt, 0.008);
    const targetPitch = THREE.MathUtils.clamp(-accelDelta * 0.0038, -0.065, 0.075);
    const targetRoll = THREE.MathUtils.clamp(-steer * speedFactor * (handbrake ? 0.12 : 0.075) * revSign, -0.14, 0.14);
    v.suspPitch = THREE.MathUtils.lerp(v.suspPitch, targetPitch, dt * 8);
    v.suspRoll = THREE.MathUtils.lerp(v.suspRoll, targetRoll, dt * 8);
    const roadJitter = Math.sin(performance.now() * 0.028) * (0.004 + speedFactor * 0.012);
    v.bodyGroup.rotation.x = v.suspPitch;
    v.bodyGroup.rotation.z = v.suspRoll;
    v.bodyGroup.position.y = roadJitter;

    // Front Wheel Visual Steering Angle
    v.steerVisual = THREE.MathUtils.lerp(v.steerVisual, -steer * 0.44, dt * 11);
    for (const piv of v.frontSteerPivots) piv.rotation.y = v.steerVisual;

    const fwdX = Math.sin(v.mesh.rotation.y);
    const fwdZ = Math.cos(v.mesh.rotation.y);
    const targetX = v.mesh.position.x + fwdX * v.speed * dt;
    const targetZ = v.mesh.position.z + fwdZ * v.speed * dt;
    const res = this.physics.resolveHorizontal(targetX, targetZ, v.radius);

    const wallImpact = Math.hypot(res.x - targetX, res.z - targetZ);
    if (wallImpact > 0.08 && Math.abs(v.speed) > 6.5) {
      this.audio.play('crash', { volume: Math.min(0.85, Math.abs(v.speed) / 22) });
      this.physics.spawnBurst(new THREE.Vector3(res.x + fwdX * 1.5, 0.8, res.z + fwdZ * 1.5), 0xffcc55, 8, 7);
      if (onCrashImpact) onCrashImpact(Math.abs(v.speed));
      v.speed *= 0.35;
    }

    let finalX = res.x;
    let finalZ = res.z;
    for (let i = 0; i < this.vehicles.length; i++) {
      const other = this.vehicles[i];
      if (other === v) continue;
      const ox = finalX - other.mesh.position.x;
      const oz = finalZ - other.mesh.position.z;
      const dist = Math.hypot(ox, oz);
      const minD = v.radius + other.radius;
      if (dist > 1e-4 && dist < minD) {
        const push = minD - dist;
        finalX += (ox / dist) * push * 0.75;
        finalZ += (oz / dist) * push * 0.75;
        const pushedOther = this.physics.resolveHorizontal(
          other.mesh.position.x - (ox / dist) * push * 0.25,
          other.mesh.position.z - (oz / dist) * push * 0.25,
          other.radius
        );
        other.mesh.position.x = pushedOther.x;
        other.mesh.position.z = pushedOther.z;
        v.speed *= 0.65;
      }
    }
    v.mesh.position.x = finalX;
    v.mesh.position.z = finalZ;
    v.mesh.updateMatrixWorld(true);

    for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.15;
    const brakingNow = brake > 0.1 || handbrake;
    for (const bl of v.brakeLights) bl.scale.setScalar(brakingNow ? 2.5 : 1.45);

    const headPos = new THREE.Vector3(0, 1.1, v.kind === 'hilux' ? 2.55 : 1.55).applyMatrix4(v.mesh.matrixWorld);
    const headAim = new THREE.Vector3(0, 0.3, 24).applyMatrix4(v.mesh.matrixWorld);
    this.headlight.position.copy(headPos);
    this.headTarget.position.copy(headAim);

    this.audio.setEngineState(true, Math.abs(v.speed) / v.maxSpeed, v.kind === 'raksha');

    if (Math.abs(v.speed) > 4.2 && v.ramCooldown <= 0) {
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.mesh.position.x - v.mesh.position.x, m.mesh.position.z - v.mesh.position.z);
        if (d < v.radius + 1.15 * m.scale) {
          v.ramCooldown = 0.22;
          const speedRatio = Math.abs(v.speed) / v.maxSpeed;
          const ramMult = this.tuning.armorRam ? 1.6 : 1.0;
          const ramDmg = (m.kind === 'boss' ? 115 : 165) * Math.max(0.45, speedRatio) * ramMult;
          this.audio.play('crash', { volume: 0.9 });
          if (onRamMonster) onRamMonster(m, ramDmg, v.mesh.position);
          v.speed *= m.kind === 'boss' ? 0.35 : 0.78;
          break;
        }
      }
    }

    // Smooth GTA V Chase Camera with Wall-Avoidance + Speed Pull-back!
    const camAngle = v.mesh.rotation.y + camYawOffset;
    const backX = -Math.sin(camAngle);
    const backZ = -Math.cos(camAngle);
    const dynamicDist = v.camDist + speedFactor * 0.85;
    let safeDist = dynamicDist;
    for (let step = 2.0; step <= dynamicDist; step += 0.9) {
      const cx = v.mesh.position.x + backX * step;
      const cz = v.mesh.position.z + backZ * step;
      if (this.physics.isBlockedPoint(cx, cz, 0.45)) {
        safeDist = Math.max(2.2, step - 0.6);
        break;
      }
    }
    const desiredCamPos = new THREE.Vector3(
      v.mesh.position.x + backX * safeDist,
      v.mesh.position.y + (safeDist < 4.5 ? v.camHeight * 0.85 : v.camHeight),
      v.mesh.position.z + backZ * safeDist
    );
    camera.position.lerp(desiredCamPos, Math.min(1, dt * 9.5));
    const lookTarget = new THREE.Vector3(
      v.mesh.position.x + Math.sin(v.mesh.rotation.y) * 5.8,
      v.mesh.position.y + 1.55,
      v.mesh.position.z + Math.cos(v.mesh.rotation.y) * 5.8
    );
    camera.lookAt(lookTarget);

    return {
      pos: v.mesh.position,
      rotY: v.mesh.rotation.y,
      speed: v.speed,
      steer,
      kmh: Math.round(Math.abs(v.speed) * 4.2),
      id: v.id
    };
  }
}

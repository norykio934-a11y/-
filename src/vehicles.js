import * as THREE from 'three';
import { addGlowSprite } from './world.js';

export class VehicleManager {
  constructor(scene, physics, tex, audio) {
    this.scene = scene;
    this.physics = physics;
    this.tex = tex;
    this.audio = audio;
    this.vehicles = [];
    this.activeVehicle = null;
    this.hornCd = 0;

    // Shared Vehicle Headlight SpotLight (attached dynamically to whichever vehicle you drive!)
    this.headlight = new THREE.SpotLight(0xfff4d6, 0, 78, Math.PI / 3.4, 0.5, 1.25);
    this.headTarget = new THREE.Object3D();
    scene.add(this.headlight, this.headTarget);
    this.headlight.target = this.headTarget;

    this._spawnInitialFleet();
  }

  _spawnInitialFleet() {
    // 1. Your White Toyota Hilux 4x4 parked right outside your Al-Nasr Block 26 Safe House!
    this.spawnVehicle('hilux', 'بوكس هايلوكس — حي النصر (4x4)', 235.5, -2.5, -Math.PI / 2, 0xe2e6ec);
    // 2. Red Sudanese Raksha in Souq 6 Haj Yousif
    this.spawnVehicle('raksha', 'ركشة سوق ستة الحاج يوسف', 224.0, -56.0, 0, 0xdc2626);
    // 3. East Nile Hospital Emergency Hilux (Al-Fayhaa)
    this.spawnVehicle('hilux', 'بوكس طوارئ مستشفى شرق النيل', 162.0, 22.0, -Math.PI / 2, 0xdce4ec);
    // 4. Nile Street Khartoum Pickup
    this.spawnVehicle('hilux', 'بوكس شارع النيل', 3.6, -16.0, Math.PI, 0xcbd5e1);
    // 5. Souq Al-Arabi Red Raksha
    this.spawnVehicle('raksha', 'ركشة السوق العربي', -3.6, -46.0, Math.PI - 0.15, 0xdc2626);
    // 6. Museum & Tuti Bridge Grey Hilux
    this.spawnVehicle('hilux', 'بوكس طوارئ كبري توتي', 3.4, -144.0, Math.PI + 0.1, 0x475569);
    // 7. University of Khartoum Navy Hilux
    this.spawnVehicle('hilux', 'بوكس جامعة الخرطوم', 20.0, 56.0, -Math.PI / 2, 0x1e3a5f);
    // 8. Old Omdurman Sand Desert Patrol Hilux (Ready for Mission 9 Return Race!)
    this.spawnVehicle('hilux', 'بوكس دورية أم درمان', -240.0, -142.0, Math.PI / 2, 0xb89f78);
  }

  spawnVehicle(kind, name, x, z, rotY, colorHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a1628, roughness: 0.08, metalness: 0.94, envMapIntensity: 1.7 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0e0f13, roughness: 0.92 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, metalness: 0.88, roughness: 0.22 });
    const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.58, envMapIntensity: 1.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x16181f, roughness: 0.8 });

    const wheels = [];
    const brakeLights = [];
    const isHilux = kind === 'hilux';

    if (isHilux) {
      // Detailed Sudanese Hilux Pickup (Forward is +Z in local space!)
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 4.9), paint);
      chassis.position.y = 0.78; chassis.castShadow = true; chassis.receiveShadow = true; g.add(chassis);

      // Recessed cargo bed floor & rollbar
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.2, 2.0), darkMat);
      bed.position.set(0, 1.08, -1.25); g.add(bed);
      const rollbar = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.05, 6, 12, Math.PI), darkMat);
      rollbar.position.set(0, 1.18, -0.38); g.add(rollbar);

      // Cabin, Windshield & Roof Beacon
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.82, 1.92), paint);
      cabin.position.set(0, 1.52, 0.36); cabin.castShadow = true; g.add(cabin);
      const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 0.66), glassMat);
      windF.position.set(0, 1.52, 1.34); windF.rotation.x = -0.22; g.add(windF);
      const windB = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.56), glassMat);
      windB.position.set(0, 1.52, -0.61); windB.rotation.y = Math.PI; g.add(windB);

      // Front chrome grille & bumper
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 0.26), darkMat);
      bumper.position.set(0, 0.52, 2.48); g.add(bumper);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.08), rimMat);
      grille.position.set(0, 0.88, 2.46); g.add(grille);

      // 4 Wheels
      [[-0.98, 1.5], [0.98, 1.5], [-0.98, -1.4], [0.98, -1.4]].forEach(([wx, wz]) => {
        const wGrp = new THREE.Group();
        wGrp.position.set(wx, 0.4, wz);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 12), tireMat);
        tire.rotation.z = Math.PI / 2;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 8), rimMat);
        rim.rotation.z = Math.PI / 2;
        wGrp.add(tire, rim);
        g.add(wGrp);
        wheels.push(wGrp);
      });

      // Headlights & Taillights
      [-0.72, 0.72].forEach((lx) => {
        addGlowSprite(g, this.tex.glowGold, 2.5, lx, 0.88, 2.54);
        const tl = addGlowSprite(g, this.tex.glowRed, 1.6, lx, 0.84, -2.52);
        brakeLights.push(tl);
      });
    } else {
      // Authentic Sudanese 3-Wheel Red Raksha (ركشة سودانية!)
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.72, 2.35), paint);
      base.position.y = 0.68; base.castShadow = true; g.add(base);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.96, 0.58), paint);
      nose.position.set(0, 0.9, 1.18); g.add(nose);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.16, 2.15), darkMat);
      roof.position.set(0, 1.9, -0.05); g.add(roof);
      const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.56), glassMat);
      wind.position.set(0, 1.52, 1.12); wind.rotation.x = -0.18; g.add(wind);

      [[-0.62, 0.82], [0.62, 0.82], [-0.62, -0.98], [0.62, -0.98]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.95, 6), darkMat);
        p.position.set(px, 1.44, pz); g.add(p);
      });

      [[0, 1.18], [-0.66, -0.82], [0.66, -0.82]].forEach(([wx, wz]) => {
        const wGrp = new THREE.Group();
        wGrp.position.set(wx, 0.28, wz);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10), tireMat);
        tire.rotation.z = Math.PI / 2;
        wGrp.add(tire);
        g.add(wGrp);
        wheels.push(wGrp);
      });

      addGlowSprite(g, this.tex.glowGold, 2.1, 0, 0.86, 1.54);
      [-0.48, 0.48].forEach((lx) => {
        brakeLights.push(addGlowSprite(g, this.tex.glowRed, 1.3, lx, 0.68, -1.24));
      });
    }

    this.scene.add(g);
    const v = {
      id: this.vehicles.length,
      kind,
      name,
      mesh: g,
      wheels,
      brakeLights,
      speed: 0,
      maxSpeed: isHilux ? 23.5 : 17.5,
      maxReverse: isHilux ? -8.5 : -6.5,
      accel: isHilux ? 14.5 : 13.0,
      turnRate: isHilux ? 1.85 : 2.55,
      radius: isHilux ? 1.65 : 1.15,
      camDist: isHilux ? 7.6 : 5.6,
      camHeight: isHilux ? 3.2 : 2.5,
      ramCooldown: 0
    };
    this.vehicles.push(v);
    return v;
  }

  applyCustomModel(kind, glbScene, modelLib) {
    for (const v of this.vehicles) {
      if (v.kind !== kind) continue;
      const targetH = kind === 'hilux' ? 2.0 : 1.95;
      const fitted = modelLib.fitModelToSize(glbScene.clone(true), targetH, true, 0);
      // Hide procedural box chassis while keeping headlight/taillight sprites & collision intact!
      v.mesh.children.forEach((ch) => { if (!ch.isSprite) ch.visible = false; });
      v.mesh.add(fitted);
    }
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
    this.headlight.intensity = 115;
    this.audio.play('horn', { volume: 0.45, rate: vehicle.kind === 'raksha' ? 1.35 : 1.0 });
  }

  exit(playerPos) {
    if (!this.activeVehicle) return null;
    const v = this.activeVehicle;
    this.activeVehicle = null;
    this.headlight.intensity = 0;
    this.audio.setEngineState(false, 0);

    // Test 4 clean exit positions (left door, right door, rear, front) so player NEVER spawns inside a wall!
    const dist = v.radius + 1.05;
    const offsets = [Math.PI / 2, -Math.PI / 2, Math.PI, 0];
    let chosen = null;
    for (const off of offsets) {
      const ang = v.mesh.rotation.y + off;
      const tx = v.mesh.position.x + Math.sin(ang) * dist;
      const tz = v.mesh.position.z + Math.cos(ang) * dist;
      const safe = this.physics.resolveHorizontal(tx, tz, 0.55);
      if (Math.hypot(safe.x - tx, safe.z - tz) < 0.25) {
        chosen = safe;
        break;
      }
    }
    if (!chosen) {
      chosen = this.physics.resolveHorizontal(v.mesh.position.x, v.mesh.position.z, 0.55);
    }
    playerPos.set(chosen.x, 1.72, chosen.z);
    return v;
  }

  honk() {
    if (!this.activeVehicle || this.hornCd > 0) return;
    this.hornCd = 0.55;
    this.audio.play('horn', { volume: 0.72, rate: this.activeVehicle.kind === 'raksha' ? 1.38 : 1.0 });
  }

  applyRemoteTransform(id, x, z, rotY) {
    const v = this.vehicles[id];
    if (!v || v === this.activeVehicle) return;
    v.mesh.position.x = THREE.MathUtils.lerp(v.mesh.position.x, x, 0.35);
    v.mesh.position.z = THREE.MathUtils.lerp(v.mesh.position.z, z, 0.35);
    v.mesh.rotation.y = rotY;
  }

  update(dt, controls, camera, monsters, onRamMonster, onCrashImpact) {
    if (this.hornCd > 0) this.hornCd -= dt;

    // Gentle coasting deceleration for unoccupied vehicles
    for (const v of this.vehicles) {
      if (v !== this.activeVehicle && Math.abs(v.speed) > 0.05) {
        v.speed *= Math.pow(0.08, dt);
        const fwdX = Math.sin(v.mesh.rotation.y);
        const fwdZ = Math.cos(v.mesh.rotation.y);
        const res = this.physics.resolveHorizontal(v.mesh.position.x + fwdX * v.speed * dt, v.mesh.position.z + fwdZ * v.speed * dt, v.radius);
        v.mesh.position.x = res.x;
        v.mesh.position.z = res.z;
      }
    }

    const v = this.activeVehicle;
    if (!v) return null;

    if (v.ramCooldown > 0) v.ramCooldown -= dt;

    const { throttle = 0, brake = 0, steer = 0, handbrake = false, camYawOffset = 0 } = controls;

    // GTA V Style Responsive Acceleration, Braking & Reverse
    if (throttle > 0.05) {
      v.speed += v.accel * throttle * dt;
    } else if (brake > 0.05) {
      if (v.speed > 0.8) v.speed -= v.accel * 2.2 * brake * dt;
      else v.speed -= v.accel * 0.85 * brake * dt;
    } else {
      // Natural engine rolling drag
      v.speed *= Math.pow(0.28, dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }

    if (handbrake) {
      v.speed *= Math.pow(0.06, dt);
    }
    v.speed = Math.max(v.maxReverse, Math.min(v.maxSpeed, v.speed));

    // Steering scales smoothly with speed (and flips cleanly when reversing!)
    const speedFactor = Math.min(1, Math.abs(v.speed) / 4.2);
    const revSign = v.speed >= 0 ? 1 : -1;
    const driftBoost = handbrake ? 1.45 : 1.0;
    if (Math.abs(steer) > 0.04 && speedFactor > 0.04) {
      v.mesh.rotation.y -= steer * v.turnRate * speedFactor * revSign * driftBoost * dt;
    }

    // Move & resolve against expanded Khartoum walls/curbs/barriers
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

    // Vehicle-vs-Vehicle soft push collision so trucks & rakshas never phase through each other!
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
        const push = (minD - dist);
        finalX += (ox / dist) * push * 0.75;
        finalZ += (oz / dist) * push * 0.75;
        // Gently nudge parked vehicle too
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

    // Spin wheels & brighten brake lights
    for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.1;
    const brakingNow = brake > 0.1 || handbrake;
    for (const bl of v.brakeLights) bl.scale.setScalar(brakingNow ? 2.4 : 1.45);

    // Update Headlight Beam ahead of vehicle
    const headPos = new THREE.Vector3(0, 1.1, v.kind === 'hilux' ? 2.5 : 1.5).applyMatrix4(v.mesh.matrixWorld);
    const headAim = new THREE.Vector3(0, 0.3, 24).applyMatrix4(v.mesh.matrixWorld);
    this.headlight.position.copy(headPos);
    this.headTarget.position.copy(headAim);

    // Update Dynamic Engine RPM Audio
    this.audio.setEngineState(true, Math.abs(v.speed) / v.maxSpeed, v.kind === 'raksha');

    // MONSTER RAMMING PHYSICS! (GTA V Roadkill Crunch!)
    if (Math.abs(v.speed) > 4.2 && v.ramCooldown <= 0) {
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.mesh.position.x - v.mesh.position.x, m.mesh.position.z - v.mesh.position.z);
        if (d < v.radius + 1.15 * m.scale) {
          v.ramCooldown = 0.22;
          const speedRatio = Math.abs(v.speed) / v.maxSpeed;
          const ramDmg = (m.kind === 'boss' ? 115 : 165) * Math.max(0.45, speedRatio);
          this.audio.play('crash', { volume: 0.9 });
          if (onRamMonster) onRamMonster(m, ramDmg, v.mesh.position);
          v.speed *= m.kind === 'boss' ? 0.35 : 0.78;
          break;
        }
      }
    }

    // Smooth GTA V 3rd-Person Chase Camera with automatic wall-clipping avoidance!
    const camAngle = v.mesh.rotation.y + camYawOffset;
    const backX = -Math.sin(camAngle);
    const backZ = -Math.cos(camAngle);
    let safeDist = v.camDist;
    for (let step = 2.0; step <= v.camDist; step += 0.9) {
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
      v.mesh.position.x + Math.sin(v.mesh.rotation.y) * 5.5,
      v.mesh.position.y + 1.55,
      v.mesh.position.z + Math.cos(v.mesh.rotation.y) * 5.5
    );
    camera.lookAt(lookTarget);

    return {
      pos: v.mesh.position,
      rotY: v.mesh.rotation.y,
      kmh: Math.round(Math.abs(v.speed) * 4.2),
      id: v.id
    };
  }
}

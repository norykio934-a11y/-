import * as THREE from 'three';

const STREET_CHATTER = [
  'العم عثمان: الشارع هادئ الآن، لكن لا تتأخر خارج البيت بعد الغروب.',
  'العم عثمان: تركنا جوالين جازولين داخل السوق العربي شرقاً لتشغيل المولّد.',
  'د. طارق: الصيدلية تحتاج إمدادات طبية عاجلة قبل ما يظلم الجو.',
  'مواطن: سمعنا أصوات غريبة تحت كبري توتي الليلة الماضية… احذر!'
];

export class CitizenManager {
  constructor(scene, physics, audio) {
    this.scene = scene;
    this.physics = physics;
    this.audio = audio;
    this.citizens = [];
    this.rescueTarget = null; // Salem — trapped survivor in Mission 2!
    this.panicTimer = 0;

    this._buildStreetPopulation();
  }

  _createHumanMesh({ robe = false, shirtColor = 0x3b4d63, pantsColor = 0x1e2028, skinColor = 0x7a4928, markerColor = null }) {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.78 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.85 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.88 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x121216, roughness: 0.92 });

    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.88;
    root.add(bodyPivot);

    if (robe) {
      // Traditional Sudanese Jalabiya + Taqiyah / Emama
      const jala = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.31, 1.38, 10), shirtMat);
      jala.position.y = 0.04;
      jala.castShadow = true;
      bodyPivot.add(jala);
    } else {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.68, 10), shirtMat);
      torso.position.y = 0.34;
      torso.castShadow = true;
      bodyPivot.add(torso);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), skinMat);
    head.position.y = 0.82;
    bodyPivot.add(head);

    if (robe) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.17, 0.11, 10), new THREE.MeshStandardMaterial({ color: 0xe6e0d2, roughness: 0.9 }));
      cap.position.y = 0.93;
      bodyPivot.add(cap);
    } else {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.176, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
      hair.position.y = 0.84;
      bodyPivot.add(hair);
    }

    const mkArm = (side) => {
      const a = new THREE.Group();
      a.position.set(side * 0.28, 0.58, 0);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.54, 7), shirtMat);
      m.position.y = -0.25;
      a.add(m);
      bodyPivot.add(a);
      return a;
    };
    const armL = mkArm(-1);
    const armR = mkArm(1);

    const mkLeg = (side) => {
      const l = new THREE.Group();
      l.position.set(side * 0.12, 0.88, 0);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.86, 7), robe ? shirtMat : pantsMat);
      m.position.y = -0.43;
      l.add(m);
      root.add(l);
      return l;
    };
    const legL = mkLeg(-1);
    const legR = mkLeg(1);

    let marker = null;
    if (markerColor) {
      marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshBasicMaterial({ color: markerColor })
      );
      marker.position.y = 2.25;
      root.add(marker);
    }

    this.scene.add(root);
    return { root, bodyPivot, armL, armR, legL, legR, marker };
  }

  _buildStreetPopulation() {
    // 1. Named Interactive NPCs (Clean Sudanese Dialogue & Side Missions)
    const namedSpecs = [
      {
        id: 'osman', name: 'العم عثمان (بقالة النيل)', x: 9.8, z: -12, robe: true,
        shirtColor: 0xd9d2c3, dialogue: 'العم عثمان: جوالين الجازولين لمولّد بيتك موجودة داخل السوق العربي شرقاً. حاول ترجع قبل ما تغيب الشمس!',
        markerColor: 0xd4a853
      },
      {
        id: 'tariq', name: 'د. طارق (صيدلية النيلين)', x: 9.8, z: -130, robe: false,
        shirtColor: 0xdde3ea, pantsColor: 0x262c38, dialogue: 'د. طارق: أحتاج إمدادات طبية عاجلة من بقالة النيل. يمكنك قبول مهمة التوصيل من طاولة منزلك أو مني مباشرة.',
        markerColor: 0x4ade80
      }
    ];
    for (const sp of namedSpecs) {
      const rig = this._createHumanMesh(sp);
      rig.root.position.set(sp.x, 0, sp.z);
      rig.root.rotation.y = -Math.PI / 2;
      this.citizens.push({
        ...sp, rig, isNamed: true, isRescue: false,
        homeX: sp.x, homeZ: sp.z, speed: 0, walkPhase: 0, state: 'idle'
      });
    }

    // 2. Ambient Living Street Pedestrians patrolling Nile Street & Souq Al-Arabi during Daytime!
    const walkers = [
      { p1: [-8.6, 8],   p2: [-8.6, -72],  robe: true,  shirtColor: 0xe2dcd0 },
      { p1: [-9.2, -55], p2: [-9.2, -134], robe: false, shirtColor: 0x4b5b6e },
      { p1: [8.4, -18],  p2: [8.4, -44],   robe: true,  shirtColor: 0xcfc4b0 },
      { p1: [16, -64],   p2: [44, -64],    robe: false, shirtColor: 0x6b4c3b },
      { p1: [18, -108],  p2: [46, -108],   robe: true,  shirtColor: 0xdad4c8 },
      { p1: [24, -150],  p2: [42, -180],   robe: false, shirtColor: 0x3b4d42 },
      { p1: [-8.8, -10], p2: [-8.8, -110], robe: false, shirtColor: 0x5c4738 }
    ];
    walkers.forEach((w, idx) => {
      const rig = this._createHumanMesh({ robe: w.robe, shirtColor: w.shirtColor, pantsColor: 0x1e222b });
      rig.root.position.set(w.p1[0], 0, w.p1[1]);
      this.citizens.push({
        id: `walker_${idx}`,
        name: 'مواطن من الخرطوم',
        rig,
        isNamed: false,
        isRescue: false,
        p1: new THREE.Vector3(w.p1[0], 0, w.p1[1]),
        p2: new THREE.Vector3(w.p2[0], 0, w.p2[1]),
        goingToP2: true,
        speed: 1.65 + (idx % 3) * 0.28,
        walkPhase: idx * 1.1,
        dialogue: STREET_CHATTER[idx % STREET_CHATTER.length],
        state: 'walk'
      });
    });

    // 3. Mission 2 Rescue Survivor ("سالم") — spawns at National Museum when Mission 2 starts!
    const salemRig = this._createHumanMesh({ robe: false, shirtColor: 0x2f5d62, pantsColor: 0x1c2128, markerColor: 0x38bdf8 });
    salemRig.root.position.set(34, 0, -176);
    salemRig.root.visible = false;
    this.rescueTarget = {
      id: 'salem',
      name: 'الناجي سالم',
      rig: salemRig,
      active: false,
      following: false,
      rescued: false,
      walkPhase: 0
    };
  }

  activateRescueSurvivor(x = 34, z = -176) {
    if (!this.rescueTarget) return;
    this.rescueTarget.active = true;
    this.rescueTarget.following = false;
    this.rescueTarget.rescued = false;
    this.rescueTarget.rig.root.position.set(x, 0, z);
    this.rescueTarget.rig.root.visible = true;
  }

  triggerGunfirePanic(originPos) {
    this.panicTimer = 9.0;
    let alerted = false;
    for (const c of this.citizens) {
      if (c.isNamed || !c.rig.root.visible) continue;
      const d = Math.hypot(c.rig.root.position.x - originPos.x, c.rig.root.position.z - originPos.z);
      if (d < 28) {
        c.state = 'panic';
        alerted = true;
      }
    }
    if (alerted) {
      this.audio.play('citizen_panic', { volume: 0.45 });
    }
  }

  findNearbyInteractable(pos, maxDist = 3.8) {
    // Prioritize Rescue Target Salem when active and not yet following!
    if (this.rescueTarget && this.rescueTarget.active && !this.rescueTarget.following && !this.rescueTarget.rescued) {
      const d = Math.hypot(pos.x - this.rescueTarget.rig.root.position.x, pos.z - this.rescueTarget.rig.root.position.z);
      if (d < 4.5) {
        return { type: 'npc_rescue', ref: this.rescueTarget, label: 'مرافقة الناجي سالم إلى المنزل الآمن' };
      }
    }
    for (const c of this.citizens) {
      if (!c.rig.root.visible) continue;
      const d = Math.hypot(pos.x - c.rig.root.position.x, pos.z - c.rig.root.position.z);
      if (d < maxDist && c.isNamed) {
        return { type: 'npc_talk', ref: c, label: `التحدث مع ${c.name}` };
      }
    }
    return null;
  }

  update(dt, elapsed, playerPos, isNight, inVehicle, safeHouse, onSalemDelivered) {
    if (this.panicTimer > 0) this.panicTimer -= dt;

    for (const c of this.citizens) {
      if (c.rig.marker) {
        c.rig.marker.rotation.y = elapsed * 2.4;
        c.rig.marker.position.y = 2.25 + Math.sin(elapsed * 3.5) * 0.08;
      }

      // During Nightfall (after 19:00), ordinary street citizens shelter indoors!
      if (!c.isNamed) {
        c.rig.root.visible = !isNight;
        if (isNight) continue;
      }

      if (c.isNamed) {
        const d = Math.hypot(playerPos.x - c.rig.root.position.x, playerPos.z - c.rig.root.position.z);
        if (d < 9) c.rig.root.lookAt(playerPos.x, 0, playerPos.z);
        continue;
      }

      // Pedestrian movement (calm walk vs flee panic)
      const pos = c.rig.root.position;
      const distP = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
      if (this.panicTimer <= 0 && c.state === 'panic') c.state = 'walk';

      if (c.state === 'panic') {
        const dx = pos.x - playerPos.x;
        const dz = pos.z - playerPos.z;
        const l = Math.max(0.1, Math.hypot(dx, dz));
        const nx = pos.x + (dx / l) * 5.2 * dt;
        const nz = pos.z + (dz / l) * 5.2 * dt;
        const res = this.physics.resolveHorizontal(nx, nz, 0.45);
        pos.x = res.x;
        pos.z = res.z;
        c.rig.root.lookAt(pos.x + dx, 0, pos.z + dz);
        c.walkPhase += dt * 13;
      } else {
        // Stop politely if player stands right in front
        if (distP < 2.4) {
          c.rig.legL.rotation.x *= 0.85;
          c.rig.legR.rotation.x *= 0.85;
          continue;
        }
        const target = c.goingToP2 ? c.p2 : c.p1;
        const dx = target.x - pos.x;
        const dz = target.z - pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.2) {
          c.goingToP2 = !c.goingToP2;
        } else {
          const res = this.physics.resolveHorizontal(pos.x + (dx / d) * c.speed * dt, pos.z + (dz / d) * c.speed * dt, 0.45);
          pos.x = res.x;
          pos.z = res.z;
          c.rig.root.lookAt(target.x, 0, target.z);
          c.walkPhase += dt * c.speed * 3.8;
        }
      }

      const sw = Math.sin(c.walkPhase);
      c.rig.legL.rotation.x = sw * 0.55;
      c.rig.legR.rotation.x = -sw * 0.55;
      c.rig.armL.rotation.x = -sw * 0.4;
      c.rig.armR.rotation.x = sw * 0.4;
    }

    // Update Rescue Target (Salem) Escort AI!
    const s = this.rescueTarget;
    if (s && s.active && !s.rescued) {
      if (s.rig.marker) s.rig.marker.rotation.y = elapsed * 2.5;
      if (s.following) {
        if (inVehicle) {
          // Riding safely inside the player's Hilux/Raksha!
          s.rig.root.visible = false;
          s.rig.root.position.set(playerPos.x, 0, playerPos.z);
        } else {
          s.rig.root.visible = true;
          const pos = s.rig.root.position;
          const dx = playerPos.x - pos.x;
          const dz = playerPos.z - pos.z;
          const d = Math.hypot(dx, dz);
          if (d > 2.6) {
            const spd = d > 10 ? 7.8 : 5.4;
            const res = this.physics.resolveHorizontal(pos.x + (dx / d) * spd * dt, pos.z + (dz / d) * spd * dt, 0.48);
            pos.x = res.x;
            pos.z = res.z;
            s.rig.root.lookAt(playerPos.x, 0, playerPos.z);
            s.walkPhase += dt * spd * 2.2;
            const sw = Math.sin(s.walkPhase);
            s.rig.legL.rotation.x = sw * 0.65;
            s.rig.legR.rotation.x = -sw * 0.65;
          }
        }
        // Check if Salem reached the Safe House Courtyard!
        if (safeHouse.isInsideSafeZone(s.rig.root.position.x, s.rig.root.position.z)) {
          s.rescued = true;
          s.following = false;
          s.active = false;
          s.rig.root.visible = true;
          s.rig.root.position.set(22.0, 0, 8.0); // Stays safely inside your courtyard!
          if (s.rig.marker) s.rig.marker.visible = false;
          if (onSalemDelivered) onSalemDelivered();
        }
      }
    }
  }
}

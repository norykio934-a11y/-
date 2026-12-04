import * as THREE from 'three';

// Mathematically solved tactical combat stances for QuickRigCharacter3 (+X Right, +Y Up, -Z Forward)
const STANCE_POSES = {
  rifle: {
    spineY: -0.34, lShY: -0.40,
    rArm: [0.514, 0.300, -0.350], rFore: [1.207, 0.750, -0.719],
    lArm: [0.832, -0.366, 0.134], lFore: [0.445, -0.217, -0.161]
  },
  heavy: {
    spineY: -0.28, lShY: -0.40,
    rArm: [0.310, 0.237, -0.301], rFore: [0.922, 0.648, -0.577],
    lArm: [0.854, -0.436, 0.153], lFore: [0.044, 0.024, -0.088]
  },
  pistol: {
    spineY: -0.15, lShY: -0.065,
    rArm: [0.991, 0.499, -0.311], rFore: [0.399, 0.329, -0.184],
    lArm: [0.925, -0.480, 0.414], lFore: [0.495, -0.332, 0.084]
  },
  launcher: {
    spineY: -0.30, lShY: -0.40,
    rArm: [1.107, 0.356, -0.097], rFore: [1.190, 0.714, -0.667],
    lArm: [1.351, -0.364, 0.224], lFore: [0.154, -0.079, -0.049]
  },
  sprint: {
    spineY: -0.12, lShY: -0.016,
    rArm: [0.276, 0.163, -0.294], rFore: [0.974, 0.642, -0.558],
    lArm: [0.644, -0.375, 0.380], lFore: [0.626, -0.426, 0.210]
  }
};

// Grip offsets so every weapon's pistol grip sits squarely in the soldier's right hand
const WEAPON_MOUNT_CFG = {
  akm:     { stance: 'rifle',    pos: [-0.01, 0.08, -0.13], rot: [0, 0, 0], scale: 1.05 },
  deagle:  { stance: 'pistol',   pos: [-0.01, 0.07, -0.03], rot: [0, 0, 0], scale: 1.05 },
  mp5:     { stance: 'rifle',    pos: [-0.01, 0.08, -0.11], rot: [0, 0, 0], scale: 1.05 },
  shotgun: { stance: 'rifle',    pos: [-0.01, 0.08, -0.15], rot: [0, 0, 0], scale: 1.06 },
  pkm:     { stance: 'heavy',    pos: [-0.01, 0.09, -0.16], rot: [0, 0, 0], scale: 1.04 },
  sniper:  { stance: 'rifle',    pos: [-0.01, 0.08, -0.15], rot: [0, 0, 0], scale: 1.06 },
  rpg:     { stance: 'launcher', pos: [0.02,  0.07,  0.06], rot: [0, 0, 0], scale: 1.05 }
};

export class PlayerAvatar {
  constructor(scene, tex) {
    this.scene = scene;
    this.tex = tex;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.root.userData.noMerge = true;
    this.root.userData.isDynamicEntity = true;

    this.jacketMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.15 });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.56, metalness: 0.34 });
    this.pantsMat = new THREE.MeshStandardMaterial({ color: 0x262420, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x7b4a26, roughness: 0.75 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.8 });
    const trimMat = new THREE.MeshBasicMaterial({ color: 0xd4a853 });

    // Third-person weapon materials
    this.gunMat = new THREE.MeshStandardMaterial({ map: tex?.gunMetal || null, color: 0xd8dce3, metalness: 0.86, roughness: 0.28 });
    this.steelMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.82, roughness: 0.32 });
    this.chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.92, roughness: 0.18 });
    this.woodMat = new THREE.MeshStandardMaterial({ map: tex?.gunWood || null, color: 0xa46d3d, roughness: 0.78 });
    this.gripMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.88 });
    this.oliveMat = new THREE.MeshStandardMaterial({ color: 0x354a2b, roughness: 0.65, metalness: 0.25 });
    this.goldGlow = new THREE.MeshBasicMaterial({ color: 0xffc44d });
    this.cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // Fallback procedural avatar (shown briefly only while soldier.glb streams in)
    this.bodyPivot = new THREE.Group();
    this.bodyPivot.position.y = 0.92;
    this.root.add(this.bodyPivot);

    this.torsoGrp = new THREE.Group();
    this.bodyPivot.add(this.torsoGrp);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.66, 12), this.jacketMat);
    torso.position.y = 0.34; torso.castShadow = true;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.33), vestMat);
    vest.position.y = 0.38; vest.castShadow = true;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.18), vestMat);
    pack.position.set(0, 0.38, 0.23);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.4, 6), trimMat);
    ant.position.set(0.11, 0.73, 0.25);
    this.torsoGrp.add(torso, vest, pack, ant);

    this.head = new THREE.Group();
    this.head.position.set(0, 0.78, 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 14), skinMat);
    skull.position.y = 0.08;
    const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.062, 0.1), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    goggles.position.set(0, 0.11, -0.14);
    this.head.add(skull, goggles);
    this.torsoGrp.add(this.head);

    const buildArm = (side) => {
      const sh = new THREE.Group();
      sh.position.set(side * 0.3, 0.6, 0);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.066, 0.3, 8), this.jacketMat);
      upper.position.y = -0.15;
      const elbow = new THREE.Group();
      elbow.position.set(0, -0.29, 0);
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.054, 0.28, 8), this.jacketMat);
      fore.position.y = -0.14;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.07), gloveMat);
      hand.position.y = -0.29;
      elbow.add(fore, hand);
      sh.add(upper, elbow);
      this.torsoGrp.add(sh);
      return { sh, elbow };
    };
    this.armL = buildArm(-1);
    this.armR = buildArm(1);

    const buildLeg = (xOff) => {
      const hip = new THREE.Group();
      hip.position.set(xOff, 0.92, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.088, 0.46, 9), this.pantsMat);
      thigh.position.y = -0.23; thigh.castShadow = true;
      const knee = new THREE.Group();
      knee.position.set(0, -0.45, 0);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.44, 9), this.pantsMat);
      shin.position.y = -0.22; shin.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.26), vestMat);
      boot.position.set(0, -0.44, -0.05);
      knee.add(shin, boot);
      hip.add(thigh, knee);
      this.root.add(hip);
      return { hip, knee };
    };
    this.legL = buildLeg(-0.14);
    this.legR = buildLeg(0.14);

    // Third-person weapon rack containing all 7 game weapons
    this.currentWeaponId = 'akm';
    this.weaponMount = new THREE.Group();
    this.weaponRack = this._buildThirdPersonWeapons();
    this.weaponMount.add(this.weaponRack.root);
    this.weaponMount.position.set(-0.02, -0.30, -0.08);
    this.armR.elbow.add(this.weaponMount);

    // V74 GTA Grounded Contact Shadow Disc under player (always sharp even in fast mode with shadows OFF!)
    if (tex?.contactShadow) {
      const pShad = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, 1.18),
        new THREE.MeshBasicMaterial({ map: tex.contactShadow, transparent: true, opacity: 0.62, depthWrite: false })
      );
      pShad.rotation.x = -Math.PI / 2;
      pShad.position.y = 0.095;
      pShad.userData.noMerge = true;
      this.root.add(pShad);
      this._contactShadow = pShad;
    }

    // V74 3rd-Person GTA Muzzle Flash Glow Sprite attached to weapon barrel!
    if (tex?.glowGold) {
      const mf = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex.glowGold,
          color: 0xffd166,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      mf.scale.set(0.62, 0.62, 1);
      mf.position.set(0, 0.04, -0.68);
      mf.visible = false;
      this.weaponMount.add(mf);
      this._tpMuzzleFlash = mf;
      this._tpFlashTimer = 0;
    }

    this.setWeapon('akm');

    scene.add(this.root);

    this.walkPhase = 0;
    this.recoilKick = 0;
    this.mixer = null;
    this.clips = {};
    this.activeAction = null;

    this.customWrapper = null;
    this.bones = null;
    this._poseState = {
      spineY: -0.34, lShY: -0.40,
      rArm: [0.514, 0.300, -0.350], rFore: [1.207, 0.750, -0.719],
      lArm: [0.832, -0.366, 0.134], lFore: [0.445, -0.217, -0.161],
      legL: 0, kneeL: 0, legR: 0, kneeR: 0,
      hipsY: 0, torsoPitch: 0, headPitch: 0,
      wpnRotX: 0, wpnRotY: 0, wpnRotZ: 0
    };
    this._tmpQ1 = new THREE.Quaternion();
    this._tmpQ2 = new THREE.Quaternion();
    this._tmpQ3 = new THREE.Quaternion();
    this._tmpQ4 = new THREE.Quaternion();
    this._tmpE = new THREE.Euler(0, 0, 0, 'YXZ');
  }

  _buildThirdPersonWeapons() {
    const root = new THREE.Group();
    const byId = {};

    // 1. AKM Khartoum
    {
      const g = new THREE.Group();
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.085, 0.40), this.gunMat);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.088, 0.24), this.woodMat);
      stock.position.set(0, -0.022, 0.29); stock.rotation.x = 0.08;
      const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.068, 0.24), this.woodMat);
      handguard.position.set(0, -0.004, -0.30);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.48, 8), this.steelMat);
      barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.014, -0.46);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.20, 0.064), this.gunMat);
      mag.position.set(0, -0.13, -0.10); mag.rotation.x = 0.28;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.05), this.woodMat);
      grip.position.set(0, -0.09, 0.13); grip.rotation.x = -0.25;
      g.add(rec, stock, handguard, barrel, mag, grip);
      byId.akm = g; root.add(g);
    }

    // 2. Desert Eagle .50
    {
      const g = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.042, 0.27), this.gunMat);
      frame.position.set(0, -0.01, -0.10);
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.044, 0.26), this.chromeMat);
      slide.position.set(0, 0.025, -0.10);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.125, 0.06), this.gripMat);
      handle.position.set(0, -0.082, 0.025); handle.rotation.x = -0.24;
      const sight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, 0.014), this.goldGlow);
      sight.position.set(0, 0.052, -0.21);
      g.add(frame, slide, handle, sight);
      byId.deagle = g; root.add(g);
    }

    // 3. MP5 Tactical SMG
    {
      const g = new THREE.Group();
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.082, 0.34), this.gripMat);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, 0.18), this.steelMat);
      stock.position.set(0, -0.01, 0.24);
      const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.24, 8), this.steelMat);
      brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.012, -0.26);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.17, 0.045), this.gunMat);
      mag.position.set(0, -0.11, -0.07); mag.rotation.x = 0.22;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.11, 0.048), this.gripMat);
      grip.position.set(0, -0.085, 0.11); grip.rotation.x = -0.22;
      const sight = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.048), this.cyanGlow);
      sight.position.set(0, 0.06, 0.02);
      g.add(rec, stock, brl, mag, grip, sight);
      byId.mp5 = g; root.add(g);
    }

    // 4. Shotgun Al-Mugran M870
    {
      const g = new THREE.Group();
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.092, 0.36), this.gunMat);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.095, 0.25), this.woodMat);
      stock.position.set(0, -0.03, 0.28); stock.rotation.x = 0.12;
      const topBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.62, 10), this.steelMat);
      topBarrel.rotation.x = Math.PI / 2; topBarrel.position.set(0, 0.026, -0.46);
      const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.50, 8), this.gunMat);
      magTube.rotation.x = Math.PI / 2; magTube.position.set(0, -0.022, -0.40);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.066, 0.24), this.woodMat);
      pump.position.set(0, -0.025, -0.37);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.014, 0.22), this.goldGlow);
      rail.position.set(0, 0.054, -0.04);
      g.add(rec, stock, topBarrel, magTube, pump, rail);
      byId.shotgun = g; root.add(g);
    }

    // 5. PKM Heavy Machine Gun
    {
      const g = new THREE.Group();
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.105, 0.50), this.gunMat);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.10, 0.24), this.woodMat);
      stock.position.set(0, -0.02, 0.34);
      const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.58, 8), this.steelMat);
      brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.018, -0.52);
      const boxMag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.16), this.oliveMat);
      boxMag.position.set(0.02, -0.11, -0.06);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.06, 0.12), this.woodMat);
      handle.position.set(0, 0.08, -0.26);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.12, 0.052), this.gripMat);
      grip.position.set(0, -0.09, 0.16); grip.rotation.x = -0.22;
      g.add(rec, stock, brl, boxMag, handle, grip);
      byId.pkm = g; root.add(g);
    }

    // 6. Kushite Rail Sniper
    {
      const g = new THREE.Group();
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.098, 0.46), this.gunMat);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.095, 0.26), this.gripMat);
      stock.position.set(0, -0.02, 0.33);
      const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.022, 0.76, 10), this.steelMat);
      brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.018, -0.60);
      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.044, 0.09), this.gripMat);
      brake.position.set(0, 0.018, -0.98);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.023, 0.34, 10), this.gripMat);
      scope.rotation.x = Math.PI / 2; scope.position.set(0, 0.092, -0.05);
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.38), this.cyanGlow);
      railL.position.set(-0.042, 0.02, -0.22);
      const railR = railL.clone(); railR.position.x = 0.042;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.05), this.gripMat);
      grip.position.set(0, -0.09, 0.15); grip.rotation.x = -0.22;
      g.add(rec, stock, brl, brake, scope, railL, railR, grip);
      byId.sniper = g; root.add(g);
    }

    // 7. RPG-7 Launcher
    {
      const g = new THREE.Group();
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 1.05, 10), this.gunMat);
      tube.rotation.x = Math.PI / 2; tube.position.set(0, 0.03, -0.12);
      const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.36, 10), this.woodMat);
      heatShield.rotation.x = Math.PI / 2; heatShield.position.set(0, 0.03, -0.18);
      const rearCone = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.056, 0.18, 10), this.steelMat);
      rearCone.rotation.x = Math.PI / 2; rearCone.position.set(0, 0.03, 0.46);
      const whStem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.24, 8), this.steelMat);
      whStem.rotation.x = Math.PI / 2; whStem.position.set(0, 0.03, -0.76);
      const whCone = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.20, 10), this.oliveMat);
      whCone.rotation.x = -Math.PI / 2; whCone.position.set(0, 0.03, -0.92);
      const gripF = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.045), this.woodMat);
      gripF.position.set(0, -0.055, -0.34);
      const gripR = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.045), this.gripMat);
      gripR.position.set(0, -0.055, -0.06);
      g.add(tube, heatShield, rearCone, whStem, whCone, gripF, gripR);
      byId.rpg = g; root.add(g);
    }

    Object.values(byId).forEach((m) => {
      m.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.frustumCulled = false;
        }
      });
    });

    return { root, byId };
  }

  setWeapon(id) {
    if (!WEAPON_MOUNT_CFG[id]) return;
    this.currentWeaponId = id;
    const cfg = WEAPON_MOUNT_CFG[id];
    for (const [k, mesh] of Object.entries(this.weaponRack.byId)) {
      mesh.visible = (k === id);
    }
    this.weaponRack.root.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    this.weaponRack.root.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
    this.weaponRack.root.scale.setScalar(cfg.scale);
  }

  applyCustomWeaponModel(wKey, glbScene, modelLib) {
    const grp = this.weaponRack?.byId?.[wKey];
    if (!grp || !glbScene) return;
    const cfgMap = {
      akm:     { height: 0.25, rotY: Math.PI,     pos: [0, 0.0,  -0.14] },
      shotgun: { height: 0.17, rotY: Math.PI / 2, pos: [0, 0.0,  -0.18] },
      sniper:  { height: 0.27, rotY: 0,           pos: [0, 0.02, -0.24] }
    };
    const cfg = cfgMap[wKey] || { height: 0.24, rotY: Math.PI, pos: [0, 0, -0.15] };
    const clone = glbScene.clone(true);
    clone.traverse((o) => {
      o.userData.noMerge = true;
      o.userData.isDynamicEntity = true;
      if (o.isMesh) {
        o.castShadow = true;
        o.frustumCulled = false;
      }
      if (wKey === 'shotgun' && (o.name === '12x70 n1_2' || o.name === '1270n1_3')) {
        o.visible = false;
      }
    });
    const fitted = modelLib.fitModelToSize(clone, cfg.height, false, cfg.rotY);
    fitted.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    grp.children.forEach((ch) => { ch.visible = false; });
    grp.add(fitted);
  }

  triggerRecoil() {
    this.recoilKick = 0.24;
    if (this._tpMuzzleFlash) {
      this._tpMuzzleFlash.visible = true;
      this._tpMuzzleFlash.scale.setScalar(0.54 + Math.random() * 0.24);
      this._tpFlashTimer = 0.055;
    }
  }

  applyMixamoModel(glbScene, animations, modelLib) {
    const fitted = modelLib.fitModelToSize(glbScene, 1.78, true, Math.PI);
    fitted.userData.noMerge = true;
    fitted.userData.isDynamicEntity = true;

    this.bodyPivot.visible = false;
    this.legL.hip.visible = false;
    this.legR.hip.visible = false;
    this.customWrapper = fitted;
    this.root.add(fitted);

    fitted.traverse((obj) => {
      obj.userData.noMerge = true;
      obj.userData.isDynamicEntity = true;
      if (obj.isSkinnedMesh || obj.isMesh) {
        obj.frustumCulled = false;
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    this.root.updateMatrixWorld(true);
    const invWrapperQ = fitted.getWorldQuaternion(new THREE.Quaternion()).invert();

    const found = {};
    const matchBone = (name, bone) => {
      const n = name.toLowerCase();
      if (n.includes('hips')) found.hips = bone;
      else if (n.includes('spine2')) found.spine2 = bone;
      else if (n.includes('spine1')) found.spine1 = bone;
      else if (n.includes('spine') && !found.spine) found.spine = bone;
      else if (n.includes('neck')) found.neck = bone;
      else if (n.includes('head')) found.head = bone;
      else if (n.includes('leftshoulder')) found.leftShoulder = bone;
      else if (n.includes('leftarm') && !n.includes('fore')) found.leftArm = bone;
      else if (n.includes('leftforearm')) found.leftForeArm = bone;
      else if (n.includes('lefthand')) found.leftHand = bone;
      else if (n.includes('rightshoulder')) found.rightShoulder = bone;
      else if (n.includes('rightarm') && !n.includes('fore')) found.rightArm = bone;
      else if (n.includes('rightforearm')) found.rightForeArm = bone;
      else if (n.includes('righthand')) found.rightHand = bone;
      else if (n.includes('leftupleg')) found.leftUpLeg = bone;
      else if (n.includes('leftleg') && !n.includes('up')) found.leftLeg = bone;
      else if (n.includes('leftfoot')) found.leftFoot = bone;
      else if (n.includes('rightupleg')) found.rightUpLeg = bone;
      else if (n.includes('rightleg') && !n.includes('up')) found.rightLeg = bone;
      else if (n.includes('rightfoot')) found.rightFoot = bone;
    };

    fitted.traverse((obj) => {
      if (obj.isBone || (obj.name && obj.name.includes('QuickRigCharacter'))) {
        matchBone(obj.name, obj);
      }
    });

    Object.values(found).forEach((bone) => {
      if (!bone || !bone.parent) return;
      const parentWorldQ = bone.parent.getWorldQuaternion(new THREE.Quaternion());
      const restParentQ = invWrapperQ.clone().multiply(parentWorldQ);
      bone.userData.restQuat = bone.quaternion.clone();
      bone.userData.restPos = bone.position.clone();
      bone.userData.restParentQ = restParentQ;
      bone.userData.restParentQInv = restParentQ.clone().invert();
    });

    this.bones = found;

    if (found.rightHand) {
      const handWorldScale = new THREE.Vector3();
      found.rightHand.getWorldScale(handWorldScale);
      const rawScale = handWorldScale.x > 0.0001 ? handWorldScale.x : (glbScene.scale.x || 0.00913);
      const invS = 1 / rawScale;

      this.weaponMount.removeFromParent();
      this.weaponMount.position.set(0, 0, 0);
      this.weaponMount.rotation.set(0, 0, 0);
      this.weaponMount.scale.setScalar(invS);
      found.rightHand.add(this.weaponMount);
      this.setWeapon(this.currentWeaponId);
    }

    if (animations && animations.length > 0) {
      this.mixer = new THREE.AnimationMixer(fitted);
      for (const clip of animations) {
        const n = (clip.name || '').toLowerCase();
        if (n.includes('run') || n.includes('sprint')) this.clips.run = this.mixer.clipAction(clip);
        else if (n.includes('walk')) this.clips.walk = this.mixer.clipAction(clip);
        else if (n.includes('idle')) this.clips.idle = this.mixer.clipAction(clip);
      }
      if (!this.clips.idle) this.clips.idle = this.mixer.clipAction(animations[0]);
      this.activeAction = this.clips.idle;
      this.activeAction.play();
    }
  }

  _applyWorldDelta(bone, rx, ry, rz) {
    if (!bone || !bone.userData.restQuat) return;
    this._tmpE.set(rx, ry, rz, 'YXZ');
    this._tmpQ1.setFromEuler(this._tmpE);
    this._tmpQ2
      .copy(bone.userData.restParentQInv)
      .multiply(this._tmpQ1)
      .multiply(bone.userData.restParentQ)
      .multiply(bone.userData.restQuat);
    bone.quaternion.copy(this._tmpQ2);
  }

  setOutfit(idx) {
    const palettes = [
      { name: 'الزي التكتيكي الكحلي', jacket: 0x1e293b, pants: 0x262420 },
      { name: 'زي الصحراء الرملي',    jacket: 0x7c6a52, pants: 0x3b352c },
      { name: 'زي الشارع الأسود',      jacket: 0x18181b, pants: 0x1f242e }
    ];
    const p = palettes[idx % palettes.length];
    this.jacketMat.color.setHex(p.jacket);
    this.pantsMat.color.setHex(p.pants);
    return p.name;
  }

  setGoldSkin(enabled, goldTex) {
    if (enabled && goldTex) {
      this.gunMat.map = goldTex;
      this.gunMat.color.setHex(0xffe082);
      this.gunMat.metalness = 0.94;
      this.gunMat.roughness = 0.18;
      this.gunMat.needsUpdate = true;
      this.steelMat.color.setHex(0xf5b942);
      this.steelMat.needsUpdate = true;
      this.chromeMat.color.setHex(0xffdf80);
      this.chromeMat.needsUpdate = true;
    }
  }

  _updateCustomSkeleton(dt, { pitch, moving, sprinting, crouch, ads, onGround, elapsed }) {
    const b = this.bones;
    const ps = this._poseState;
    const lerp = THREE.MathUtils.lerp;
    const rate = Math.min(1, dt * 13);

    const wpnCfg = WEAPON_MOUNT_CFG[this.currentWeaponId] || WEAPON_MOUNT_CFG.akm;
    const useSprintCarry = moving && sprinting && !ads && this.recoilKick < 0.04;
    const targetPose = useSprintCarry ? STANCE_POSES.sprint : STANCE_POSES[wpnCfg.stance];

    ps.spineY = lerp(ps.spineY, targetPose.spineY, rate);
    ps.lShY = lerp(ps.lShY, targetPose.lShY, rate);
    for (let i = 0; i < 3; i++) {
      ps.rArm[i] = lerp(ps.rArm[i], targetPose.rArm[i], rate);
      ps.rFore[i] = lerp(ps.rFore[i], targetPose.rFore[i], rate);
      ps.lArm[i] = lerp(ps.lArm[i], targetPose.lArm[i], rate);
      ps.lFore[i] = lerp(ps.lFore[i], targetPose.lFore[i], rate);
    }

    let tgtLegL = 0, tgtKneeL = 0, tgtLegR = 0, tgtKneeR = 0, tgtHipsY = 0, tgtTorsoPitch = 0;
    if (!onGround) {
      tgtLegL = 0.58;  tgtKneeL = -0.92;
      tgtLegR = -0.32; tgtKneeR = -0.62;
      tgtHipsY = 0.04; tgtTorsoPitch = -0.10;
    } else if (moving) {
      this.walkPhase += dt * (sprinting ? 14.2 : (crouch ? 7.4 : 10.0));
      const sw = Math.sin(this.walkPhase);
      const cw = Math.cos(this.walkPhase);
      const stride = sprinting ? 0.72 : (crouch ? 0.40 : 0.52);

      tgtLegL = sw * stride;
      tgtLegR = -sw * stride;
      tgtKneeL = -Math.max(0, cw) * (sprinting ? 1.08 : 0.72) - (crouch ? 0.55 : 0.08);
      tgtKneeR = -Math.max(0, -cw) * (sprinting ? 1.08 : 0.72) - (crouch ? 0.55 : 0.08);
      tgtHipsY = (crouch ? -0.26 : 0) + Math.abs(sw) * (sprinting ? 0.055 : 0.028);
      tgtTorsoPitch = sprinting ? -0.18 : (crouch ? -0.16 : -0.06);
    } else {
      const breath = Math.sin(elapsed * 2.2) * 0.01;
      tgtLegL = crouch ? 0.45 : 0.03;
      tgtLegR = crouch ? 0.38 : -0.03;
      tgtKneeL = crouch ? -0.85 : -0.04;
      tgtKneeR = crouch ? -0.78 : -0.04;
      tgtHipsY = (crouch ? -0.26 : 0) + breath;
      tgtTorsoPitch = crouch ? -0.15 : 0;
    }

    ps.legL = lerp(ps.legL, tgtLegL, rate);
    ps.kneeL = lerp(ps.kneeL, tgtKneeL, rate);
    ps.legR = lerp(ps.legR, tgtLegR, rate);
    ps.kneeR = lerp(ps.kneeR, tgtKneeR, rate);
    ps.hipsY = lerp(ps.hipsY, tgtHipsY, rate);
    ps.torsoPitch = lerp(ps.torsoPitch, tgtTorsoPitch, rate);
    ps.headPitch = lerp(ps.headPitch, pitch * 0.55, rate);

    if (b.hips && b.hips.userData.restPos) {
      b.hips.position.copy(b.hips.userData.restPos);
      b.hips.position.y += ps.hipsY * 109.0;
    }
    this._applyWorldDelta(b.leftUpLeg,  ps.legL,  0, 0);
    this._applyWorldDelta(b.leftLeg,    ps.kneeL, 0, 0);
    this._applyWorldDelta(b.rightUpLeg, ps.legR,  0, 0);
    this._applyWorldDelta(b.rightLeg,   ps.kneeR, 0, 0);

    const aimPitch = pitch * 0.58 + this.recoilKick * 0.7;
    this._applyWorldDelta(b.spine,  ps.torsoPitch + aimPitch * 0.25, ps.spineY, 0);
    this._applyWorldDelta(b.spine2, aimPitch * 0.25, 0, 0);
    this._applyWorldDelta(b.head,   ps.headPitch, -ps.spineY * 0.7, 0);

    this._applyWorldDelta(b.leftShoulder, 0, ps.lShY, 0);
    this._applyWorldDelta(b.rightArm,     ps.rArm[0] + aimPitch * 0.5, ps.rArm[1], ps.rArm[2]);
    this._applyWorldDelta(b.rightForeArm, ps.rFore[0], ps.rFore[1], ps.rFore[2]);
    this._applyWorldDelta(b.leftArm,      ps.lArm[0] + aimPitch * 0.45, ps.lArm[1], ps.lArm[2]);
    this._applyWorldDelta(b.leftForeArm,  ps.lFore[0], ps.lFore[1], ps.lFore[2]);

    if (b.rightHand && this.customWrapper) {
      this.root.updateMatrixWorld(true);
      const tgtWpnX = useSprintCarry ? -0.22 : (pitch + this.recoilKick * 0.85);
      const tgtWpnY = useSprintCarry ? 0.68 : 0.0;
      const tgtWpnZ = useSprintCarry ? 0.24 : 0.0;

      ps.wpnRotX = lerp(ps.wpnRotX, tgtWpnX, Math.min(1, dt * 18));
      ps.wpnRotY = lerp(ps.wpnRotY, tgtWpnY, Math.min(1, dt * 14));
      ps.wpnRotZ = lerp(ps.wpnRotZ, tgtWpnZ, Math.min(1, dt * 14));

      const rootWorldQ = this.root.getWorldQuaternion(this._tmpQ1);
      const handWorldQ = b.rightHand.getWorldQuaternion(this._tmpQ2);
      this._tmpE.set(ps.wpnRotX, ps.wpnRotY, ps.wpnRotZ, 'YXZ');
      this._tmpQ4.setFromEuler(this._tmpE);
      const desiredWorldQ = this._tmpQ3.copy(rootWorldQ).multiply(this._tmpQ4);
      this.weaponMount.quaternion.copy(handWorldQ).invert().multiply(desiredWorldQ);
    }
  }

  update(dt, { visible, pos, yaw, pitch, moving, sprinting, crouch, ads, onGround = true, elapsed = 0, weaponId = null }) {
    this.root.visible = visible;
    if (weaponId && weaponId !== this.currentWeaponId) {
      this.setWeapon(weaponId);
    }
    if (!visible) return;

    const groundOff = Math.max(0, pos.y - (crouch ? 1.12 : 1.72));
    this.root.position.set(pos.x, groundOff, pos.z);
    this.root.rotation.y = yaw;
    if (this._contactShadow) {
      this._contactShadow.position.y = Math.max(0.05, 0.095 - groundOff);
      const jumpFade = Math.max(0.25, 1.0 - groundOff * 0.35);
      this._contactShadow.material.opacity = 0.62 * jumpFade;
    }
    if (this._tpFlashTimer > 0) {
      this._tpFlashTimer -= dt;
      if (this._tpFlashTimer <= 0 && this._tpMuzzleFlash) this._tpMuzzleFlash.visible = false;
    }
    this.recoilKick = THREE.MathUtils.lerp(this.recoilKick, 0, Math.min(1, dt * 14));

    if (this.mixer) {
      const want = moving ? (sprinting && this.clips.run ? this.clips.run : (this.clips.walk || this.clips.run || this.clips.idle)) : this.clips.idle;
      if (want && want !== this.activeAction) {
        want.reset().fadeIn(0.18).play();
        if (this.activeAction) this.activeAction.fadeOut(0.18);
        this.activeAction = want;
      }
      this.mixer.update(dt);
      return;
    }

    if (this.bones && this.bones.rightHand) {
      this._updateCustomSkeleton(dt, { pitch, moving, sprinting, crouch, ads, onGround, elapsed });
      return;
    }

    const breath = Math.sin(elapsed * 2.4) * 0.014;
    if (!onGround) {
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, 0.96, dt * 10);
      this.legL.hip.rotation.x = THREE.MathUtils.lerp(this.legL.hip.rotation.x, 0.65, dt * 10);
      this.legL.knee.rotation.x = THREE.MathUtils.lerp(this.legL.knee.rotation.x, -0.95, dt * 10);
      this.legR.hip.rotation.x = THREE.MathUtils.lerp(this.legR.hip.rotation.x, -0.35, dt * 10);
      this.legR.knee.rotation.x = THREE.MathUtils.lerp(this.legR.knee.rotation.x, -0.65, dt * 10);
    } else if (moving) {
      this.walkPhase += dt * (sprinting ? 14.5 : (crouch ? 7.2 : 10.2));
      const sw = Math.sin(this.walkPhase);
      const cw = Math.cos(this.walkPhase);
      const stride = sprinting ? 0.78 : (crouch ? 0.42 : 0.56);
      this.legL.hip.rotation.x = sw * stride;
      this.legR.hip.rotation.x = -sw * stride;
      this.legL.knee.rotation.x = -Math.max(0, cw) * (sprinting ? 1.15 : 0.75) - (crouch ? 0.55 : 0.08);
      this.legR.knee.rotation.x = -Math.max(0, -cw) * (sprinting ? 1.15 : 0.75) - (crouch ? 0.55 : 0.08);
      const baseY = crouch ? 0.66 : 0.92;
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, baseY + Math.abs(sw) * (sprinting ? 0.07 : 0.035), dt * 14);
      this.torsoGrp.rotation.x = THREE.MathUtils.lerp(this.torsoGrp.rotation.x, sprinting ? -0.22 : (crouch ? -0.18 : -0.06), dt * 10);
      this.torsoGrp.rotation.y = THREE.MathUtils.lerp(this.torsoGrp.rotation.y, sw * (sprinting ? 0.14 : 0.06), dt * 10);
    } else {
      const baseY = crouch ? 0.66 : 0.92;
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, baseY + breath, dt * 10);
      this.legL.hip.rotation.x = THREE.MathUtils.lerp(this.legL.hip.rotation.x, crouch ? 0.45 : 0.04, dt * 10);
      this.legR.hip.rotation.x = THREE.MathUtils.lerp(this.legR.hip.rotation.x, crouch ? 0.38 : -0.04, dt * 10);
      this.legL.knee.rotation.x = THREE.MathUtils.lerp(this.legL.knee.rotation.x, crouch ? -0.88 : -0.05, dt * 10);
      this.legR.knee.rotation.x = THREE.MathUtils.lerp(this.legR.knee.rotation.x, crouch ? -0.8 : -0.05, dt * 10);
      this.torsoGrp.rotation.x = THREE.MathUtils.lerp(this.torsoGrp.rotation.x, crouch ? -0.18 : 0, dt * 10);
      this.torsoGrp.rotation.y = THREE.MathUtils.lerp(this.torsoGrp.rotation.y, ads ? 0.18 : 0, dt * 10);
    }

    this.head.rotation.x = THREE.MathUtils.lerp(this.head.rotation.x, pitch * 0.6, dt * 14);
    this.armR.sh.rotation.x = THREE.MathUtils.lerp(this.armR.sh.rotation.x, 1.08 + pitch * 0.65 + this.recoilKick, dt * 16);
    this.armR.elbow.rotation.x = THREE.MathUtils.lerp(this.armR.elbow.rotation.x, 0.42 + (ads ? 0.18 : 0), dt * 14);
    this.armL.sh.rotation.x = THREE.MathUtils.lerp(this.armL.sh.rotation.x, 0.95 + pitch * 0.55 + this.recoilKick * 0.6, dt * 16);
    this.armL.sh.rotation.z = THREE.MathUtils.lerp(this.armL.sh.rotation.z, -0.35, dt * 12);
    this.armL.elbow.rotation.x = THREE.MathUtils.lerp(this.armL.elbow.rotation.x, 0.52, dt * 14);
  }
}

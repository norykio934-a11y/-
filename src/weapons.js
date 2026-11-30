import * as THREE from 'three';
import { addGlowSprite } from './world.js';

export function createWeaponsCatalog() {
  return {
    akm: {
      id: 'akm', name: 'AKM الخرطوم', cost: 0, owned: true,
      dmg: 28, headMult: 2.35, rate: 0.115, magSize: 30, mag: 30, reserve: 120,
      pellets: 1, spread: 0.011, adsFov: 56, recoilAmt: 0.9, auto: true, pierce: false
    },
    shotgun: {
      id: 'shotgun', name: 'شوتقن المقرن', cost: 220, owned: false,
      dmg: 25, headMult: 1.8, rate: 0.72, magSize: 8, mag: 8, reserve: 32,
      pellets: 6, spread: 0.068, adsFov: 60, recoilAmt: 1.8, auto: false, pierce: false
    },
    mp5: {
      id: 'mp5', name: 'MP5 تكتيكي سريع', cost: 240, owned: false,
      dmg: 21, headMult: 2.1, rate: 0.072, magSize: 40, mag: 40, reserve: 160,
      pellets: 1, spread: 0.018, adsFov: 60, recoilAmt: 0.6, auto: true, pierce: false
    },
    pkm: {
      id: 'pkm', name: 'رشاش PKM الثقيل', cost: 480, owned: false,
      dmg: 36, headMult: 2.2, rate: 0.095, magSize: 75, mag: 75, reserve: 225,
      pellets: 1, spread: 0.022, adsFov: 54, recoilAmt: 1.15, auto: true, pierce: true
    },
    sniper: {
      id: 'sniper', name: 'قناصة كوش', cost: 380, owned: false,
      dmg: 130, headMult: 2.8, rate: 0.94, magSize: 5, mag: 5, reserve: 25,
      pellets: 1, spread: 0.001, adsFov: 26, recoilAmt: 2.1, auto: false, pierce: true
    }
  };
}

export function buildWeaponRig(camera, tex) {
  const rig = new THREE.Group();
  rig.position.set(0.25, -0.22, -0.44);
  camera.add(rig);

  const metalMat = new THREE.MeshStandardMaterial({
    map: tex.gunMetal, metalness: 0.88, roughness: 0.24, envMapIntensity: 1.5
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x525c6b, metalness: 0.92, roughness: 0.2, envMapIntensity: 1.6
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.gunWood, roughness: 0.56, metalness: 0.08
  });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.88 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x1b2434, roughness: 0.82 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.75, metalness: 0.12 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x7b4a26, roughness: 0.76 });
  const goldGlow = new THREE.MeshBasicMaterial({ color: 0xffc44d });
  const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // Helper: Build realistic First-Person Tactical Sleeve + Forearm + Gloved Hand
  function createFPArm(isLeft) {
    const grp = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.056, 0.088), gloveMat);
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.024), gripMat);
    knuckle.position.set(0, 0.024, -0.022);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.055), gloveMat);
    thumb.position.set(isLeft ? 0.036 : -0.036, 0.015, -0.02);
    thumb.rotation.y = isLeft ? -0.35 : 0.35;
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.06, 8), skinMat);
    wrist.rotation.x = Math.PI / 2;
    wrist.position.set(0, -0.01, 0.065);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.054, 0.34, 10), sleeveMat);
    sleeve.rotation.x = Math.PI / 2 + 0.16;
    sleeve.rotation.z = isLeft ? -0.22 : 0.14;
    sleeve.position.set(isLeft ? -0.045 : 0.035, -0.055, 0.24);
    grp.add(palm, knuckle, thumb, wrist, sleeve);
    return grp;
  }

  const meshes = {};

  // ==================== 1. AKM KHARTOUM (Moving Bolt + Removable Magazine + FP Hands!) ====================
  {
    const g = new THREE.Group();
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.42), metalMat);
    const dustCover = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.033, 0.36, 10), metalMat);
    dustCover.rotation.x = Math.PI / 2; dustCover.position.set(0, 0.044, 0.01);
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.022, 0.095), steelMat);
    bolt.position.set(0.038, 0.026, -0.03);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.072, 0.25), woodMat);
    handguard.position.set(0, -0.004, -0.32);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.48, 10), steelMat);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.014, -0.47);
    const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.015, 0.06, 8), gripMat);
    muzzleBrake.rotation.x = Math.PI / 2; muzzleBrake.position.set(0, 0.014, -0.71);
    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 8), metalMat);
    gasTube.rotation.x = Math.PI / 2; gasTube.position.set(0, 0.044, -0.33);
    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.04, 0.018), metalMat);
    frontPost.position.set(0, 0.038, -0.65);

    // Removable Curved Magazine Group
    const magGrp = new THREE.Group();
    magGrp.position.set(0, -0.115, -0.09);
    const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.11, 0.066), metalMat);
    magTop.rotation.x = 0.2;
    const magBot = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.1, 0.064), metalMat);
    magBot.position.set(0, -0.085, -0.024); magBot.rotation.x = 0.42;
    magGrp.add(magTop, magBot);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.125, 0.052), woodMat);
    grip.position.set(0, -0.09, 0.13); grip.rotation.x = -0.25;
    const sightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.036, 0.058), gripMat);
    sightFrame.position.set(0, 0.074, 0.01);
    const redDot = new THREE.Mesh(new THREE.PlaneGeometry(0.011, 0.011), goldGlow);
    redDot.position.set(0, 0.076, 0.04);

    // First-Person Gloved Hands gripping AKM
    const leftHand = createFPArm(true);
    leftHand.position.set(-0.038, -0.048, -0.31);
    const rightHand = createFPArm(false);
    rightHand.position.set(0.02, -0.095, 0.15);

    const flash = addGlowSprite(g, tex.glowGold, 0.58, 0, 0.014, -0.75);
    flash.visible = false;
    g.add(rec, dustCover, bolt, handguard, barrel, muzzleBrake, gasTube, frontPost, magGrp, grip, sightFrame, redDot, leftHand, rightHand);
    g.userData = { flash, bolt, mag: magGrp, leftHand, rightHand, baseMagPos: magGrp.position.clone(), baseLHPos: leftHand.position.clone() };
    rig.add(g);
    meshes.akm = g;
  }

  // ==================== 2. SHOTGUN AL-MUGRAN M870 (Animated Pump Action + Left Hand!) ====================
  {
    const g = new THREE.Group();
    g.visible = false;
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.096, 0.38), metalMat);
    const topBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 12), steelMat);
    topBarrel.rotation.x = Math.PI / 2; topBarrel.position.set(0, 0.026, -0.47);
    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 10), metalMat);
    magTube.rotation.x = Math.PI / 2; magTube.position.set(0, -0.022, -0.41);

    const pumpGrp = new THREE.Group();
    pumpGrp.position.set(0, -0.025, -0.38);
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.068, 0.24), woodMat);
    const leftHand = createFPArm(true);
    leftHand.position.set(-0.032, -0.038, 0.02);
    pumpGrp.add(pump, leftHand);

    const rightHand = createFPArm(false);
    rightHand.position.set(0.022, -0.085, 0.16);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.24), goldGlow);
    rail.position.set(0, 0.056, -0.04);

    const flash = addGlowSprite(g, tex.glowGold, 0.88, 0, 0.026, -0.8);
    flash.visible = false;
    g.add(rec, topBarrel, magTube, pumpGrp, rightHand, rail);
    g.userData = { flash, pump: pumpGrp, leftHand, rightHand, basePumpZ: -0.38 };
    rig.add(g);
    meshes.shotgun = g;
  }

  // ==================== 3. KUSHITE RAIL SNIPER (Animated Bolt Cycle + Glowing Coils + FP Hands!) ====================
  {
    const g = new THREE.Group();
    g.visible = false;
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.104, 0.48), metalMat);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.023, 0.78, 12), steelMat);
    brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.018, -0.61);
    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.046, 0.095), gripMat);
    brake.position.set(0, 0.018, -1.0);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.075, 8), steelMat);
    bolt.rotation.z = Math.PI / 2; bolt.position.set(0.052, 0.026, 0.02);
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.34, 12), gripMat);
    scopeTube.rotation.x = Math.PI / 2; scopeTube.position.set(0, 0.095, -0.05);
    const scopeLens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), cyanGlow);
    scopeLens.position.set(0, 0.095, 0.122);
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.4), cyanGlow);
    railL.position.set(-0.044, 0.02, -0.22);
    const railR = railL.clone(); railR.position.x = 0.044;

    const leftHand = createFPArm(true);
    leftHand.position.set(-0.042, -0.052, -0.32);
    const rightHand = createFPArm(false);
    rightHand.position.set(0.024, -0.092, 0.16);

    const flash = addGlowSprite(g, tex.glowCyan, 0.8, 0, 0.018, -1.06);
    flash.visible = false;
    g.add(rec, brl, brake, bolt, scopeTube, scopeLens, railL, railR, leftHand, rightHand);
    g.userData = { flash, bolt, leftHand, rightHand, baseLHPos: leftHand.position.clone() };
    rig.add(g);
    meshes.sniper = g;
  }

  // ==================== 4. MP5 TACTICAL SMG ====================
  {
    const g = new THREE.Group();
    g.visible = false;
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.085, 0.34), gripMat);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.24, 8), steelMat);
    brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.012, -0.26);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.045), metalMat);
    mag.position.set(0, -0.10, -0.07); mag.rotation.x = 0.22;
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.05), cyanGlow);
    sight.position.set(0, 0.062, 0.02);
    const leftHand = createFPArm(true); leftHand.position.set(-0.04, -0.045, -0.22);
    const rightHand = createFPArm(false); rightHand.position.set(0.02, -0.085, 0.12);
    const flash = addGlowSprite(g, tex.glowGold, 0.52, 0, 0.014, -0.42); flash.visible = false;
    g.add(rec, brl, mag, sight, leftHand, rightHand);
    g.userData = { flash, mag, leftHand, rightHand, baseMagPos: mag.position.clone(), baseLHPos: leftHand.position.clone() };
    rig.add(g);
    meshes.mp5 = g;
  }

  // ==================== 5. PKM HEAVY MACHINE GUN ====================
  {
    const g = new THREE.Group();
    g.visible = false;
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.11, 0.52), metalMat);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.58, 8), steelMat);
    brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.018, -0.52);
    const boxMag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.16), new THREE.MeshStandardMaterial({ color: 0x2f4428, roughness: 0.72 }));
    boxMag.position.set(0.02, -0.11, -0.06);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.06, 0.12), woodMat);
    handle.position.set(0, 0.08, -0.26);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.018, 0.24), goldGlow);
    rail.position.set(0, 0.068, 0.04);
    const leftHand = createFPArm(true); leftHand.position.set(-0.055, -0.065, -0.28);
    const rightHand = createFPArm(false); rightHand.position.set(0.024, -0.092, 0.18);
    const flash = addGlowSprite(g, tex.glowGold, 0.92, 0, 0.02, -0.86); flash.visible = false;
    g.add(rec, brl, boxMag, handle, rail, leftHand, rightHand);
    g.userData = { flash, mag: boxMag, leftHand, rightHand, baseMagPos: boxMag.position.clone(), baseLHPos: leftHand.position.clone() };
    rig.add(g);
    meshes.pkm = g;
  }

  // Rely on HemisphereLight + PMREM environment map for crisp metallic gun shading without an extra global PointLight!

  // Fluid Procedural Weapon Animation State (Spring Physics, Equip Draw, Pump Cycle, 3-Stage Reload!)
  const animState = {
    equipProgress: 1.0,
    shotAnimTime: 1.0,
    landingDip: 0.0,
    strafeTilt: 0.0,
    recoilPosZ: 0.0,
    recoilVelZ: 0.0,
    recoilPitch: 0.0
  };

  const triggerEquip = () => { animState.equipProgress = 0.0; };
  const triggerShotAnim = (recoilAmt = 1.0) => {
    animState.shotAnimTime = 0.0;
    animState.recoilVelZ += 0.95 * recoilAmt;
    animState.recoilPitch += 0.16 * recoilAmt;
  };
  const triggerLandingDip = (strength = 0.065) => {
    animState.landingDip = Math.min(0.11, animState.landingDip + strength);
  };

  const updateRig = (dt, elapsed, { wpnId, ads, moving, sprinting, strafeInput, reloading, reloadProgress, swayX, swayY, bob }) => {
    const m = meshes[wpnId];
    if (!m) return;

    // 1. Equip / Draw smooth spring-out curve
    if (animState.equipProgress < 1.0) {
      animState.equipProgress = Math.min(1.0, animState.equipProgress + dt * 3.8);
    }
    const drawDrop = Math.pow(1 - animState.equipProgress, 2) * 0.28;
    const drawRot = Math.pow(1 - animState.equipProgress, 2) * -0.55;

    // 2. Critically damped Recoil Spring (snappy punch + smooth return!)
    const k = 155, damp = 20;
    const acc = -k * animState.recoilPosZ - damp * animState.recoilVelZ;
    animState.recoilVelZ += acc * dt;
    animState.recoilPosZ = THREE.MathUtils.clamp(animState.recoilPosZ + animState.recoilVelZ * dt, -0.02, 0.14);
    animState.recoilPitch = THREE.MathUtils.lerp(animState.recoilPitch, 0, dt * 13);
    animState.landingDip = THREE.MathUtils.lerp(animState.landingDip, 0, dt * 10);
    animState.strafeTilt = THREE.MathUtils.lerp(animState.strafeTilt, -strafeInput * (ads ? 0.015 : 0.065), dt * 9);
    animState.shotAnimTime += dt;

    // 3. Mechanical Moving Parts (AKM Bolt, Shotgun Pump Cycle, Sniper Bolt!)
    if (wpnId === 'akm' && m.userData.bolt) {
      const boltKick = animState.shotAnimTime < 0.09 ? Math.sin((animState.shotAnimTime / 0.09) * Math.PI) * 0.09 : 0;
      m.userData.bolt.position.z = -0.03 + boltKick;
    }
    if (wpnId === 'shotgun' && m.userData.pump) {
      // Pump cycle runs from 0.22s to 0.56s after firing (synced with shotgun chk-chk WAV!)
      let pOff = 0;
      if (animState.shotAnimTime > 0.2 && animState.shotAnimTime < 0.56) {
        pOff = Math.sin(((animState.shotAnimTime - 0.2) / 0.36) * Math.PI) * 0.13;
      }
      m.userData.pump.position.z = m.userData.basePumpZ + pOff;
    }
    if (wpnId === 'sniper' && m.userData.bolt) {
      let bOff = 0;
      let bRot = Math.PI / 2;
      if (animState.shotAnimTime > 0.32 && animState.shotAnimTime < 0.72) {
        const cy = Math.sin(((animState.shotAnimTime - 0.32) / 0.4) * Math.PI);
        bOff = cy * 0.085;
        bRot = Math.PI / 2 - cy * 0.7;
      }
      m.userData.bolt.position.z = 0.02 + bOff;
      m.userData.bolt.rotation.z = bRot;
    }

    // 4. Multi-Stage Tactical Reload Animation (Mag Drop -> Insert -> Bolt Rack!)
    if (reloading) {
      const p = Math.max(0, Math.min(1, reloadProgress));
      const tilt = Math.sin(p * Math.PI);
      rig.position.set(
        THREE.MathUtils.lerp(rig.position.x, 0.16, dt * 10),
        THREE.MathUtils.lerp(rig.position.y, -0.27 - tilt * 0.05, dt * 10),
        THREE.MathUtils.lerp(rig.position.z, -0.4, dt * 10)
      );
      rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, -0.32 * tilt + 0.12, dt * 12);
      rig.rotation.y = THREE.MathUtils.lerp(rig.rotation.y, 0.35 * tilt, dt * 12);
      rig.rotation.z = THREE.MathUtils.lerp(rig.rotation.z, 0.45 * tilt, dt * 12);

      if (m.userData.mag && m.userData.baseMagPos) {
        // Stage 1 (0..0.4): mag drops out; Stage 2 (0.4..0.75): fresh mag slams in!
        let magDrop = 0;
        if (p < 0.45) magDrop = (p / 0.45) * 0.24;
        else if (p < 0.78) magDrop = (1 - (p - 0.45) / 0.33) * 0.24;
        m.userData.mag.position.y = m.userData.baseMagPos.y - magDrop;
        if (m.userData.leftHand && m.userData.baseLHPos) {
          m.userData.leftHand.position.y = m.userData.baseLHPos.y - magDrop * 0.65;
          m.userData.leftHand.position.z = m.userData.baseLHPos.z + (p > 0.78 ? Math.sin(((p - 0.78) / 0.22) * Math.PI) * 0.18 : 0);
        }
      }
      return;
    } else if (m.userData.mag && m.userData.baseMagPos) {
      m.userData.mag.position.y = THREE.MathUtils.lerp(m.userData.mag.position.y, m.userData.baseMagPos.y, dt * 18);
      if (m.userData.leftHand && m.userData.baseLHPos) {
        m.userData.leftHand.position.lerp(m.userData.baseLHPos, dt * 16);
      }
    }

    // 5. Figure-8 Natural Walk/Sprint Bob + COD Tactical Sprint Diagonal Pose + ADS Centering!
    const bobX = moving && !ads ? Math.cos(bob * 0.5) * (sprinting ? 0.024 : 0.014) : Math.sin(elapsed * 1.4) * 0.0025;
    const bobY = moving && !ads ? Math.abs(Math.sin(bob)) * (sprinting ? -0.026 : -0.015) : Math.sin(elapsed * 2.1) * 0.0038;

    const tx = ads ? 0.0 : (sprinting ? 0.19 : 0.25);
    const ty = (ads ? -0.142 : (sprinting ? -0.25 : -0.22)) - drawDrop - animState.landingDip;
    const tz = (ads ? -0.34 : -0.44) + animState.recoilPosZ;

    rig.position.set(
      THREE.MathUtils.lerp(rig.position.x, tx + swayX + bobX, dt * 16),
      THREE.MathUtils.lerp(rig.position.y, ty + swayY + bobY, dt * 16),
      THREE.MathUtils.lerp(rig.position.z, tz, dt * 20)
    );

    const tgtRotX = (sprinting && !ads ? -0.24 : 0) + animState.recoilPitch + drawRot;
    const tgtRotY = sprinting && !ads ? 0.42 : 0;
    const tgtRotZ = (sprinting && !ads ? 0.28 : 0) + animState.strafeTilt;

    rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, tgtRotX, dt * 14);
    rig.rotation.y = THREE.MathUtils.lerp(rig.rotation.y, tgtRotY, dt * 12);
    rig.rotation.z = THREE.MathUtils.lerp(rig.rotation.z, tgtRotZ, dt * 12);
  };

  const applyGoldSkin = () => {
    metalMat.map = tex.gunKushGold;
    metalMat.color.setHex(0xffdf80);
    metalMat.metalness = 0.94;
    metalMat.roughness = 0.18;
    metalMat.needsUpdate = true;
    steelMat.color.setHex(0xf5b942);
    steelMat.needsUpdate = true;
  };
  const applyCustomWeaponModel = (wKey, glbScene, modelLib) => {
    const grp = meshes[wKey];
    if (!grp) return;
    const fitted = modelLib.fitModelToSize(glbScene.clone(true), 0.24, false, Math.PI);
    fitted.position.set(0, 0, -0.28);
    grp.children.forEach((ch) => { if (!ch.isSprite) ch.visible = false; });
    grp.add(fitted);
  };

  return {
    rig,
    meshes,
    applyGoldSkin,
    applyCustomWeaponModel,
    triggerEquip,
    triggerShotAnim,
    triggerLandingDip,
    updateRig
  };
}

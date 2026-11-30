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
    sniper: {
      id: 'sniper', name: 'قناصة كوش', cost: 380, owned: false,
      dmg: 130, headMult: 2.8, rate: 0.94, magSize: 5, mag: 5, reserve: 25,
      pellets: 1, spread: 0.001, adsFov: 26, recoilAmt: 2.1, auto: false, pierce: true
    }
  };
}

export function buildWeaponRig(camera, tex) {
  const rig = new THREE.Group();
  rig.position.set(0.26, -0.23, -0.44);
  camera.add(rig);

  const metalMat = new THREE.MeshStandardMaterial({
    map: tex.gunMetal, metalness: 0.85, roughness: 0.28, envMapIntensity: 1.4
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563, metalness: 0.9, roughness: 0.22, envMapIntensity: 1.5
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.gunWood, roughness: 0.62, metalness: 0.08
  });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.9 });
  const goldGlow = new THREE.MeshBasicMaterial({ color: 0xffc44d });
  const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const meshes = {};

  // 1. AKM KHARTOUM (Detailed Steel Receiver, Oiled Walnut Handguard, Banana Mag, Red Dot)
  {
    const g = new THREE.Group();
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.092, 0.42), metalMat);
    const dustCover = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.36, 8), metalMat);
    dustCover.rotation.x = Math.PI / 2; dustCover.position.set(0, 0.044, 0.01);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.07, 0.25), woodMat);
    handguard.position.set(0, -0.004, -0.32);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.46, 10), steelMat);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.014, -0.46);
    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 8), metalMat);
    gasTube.rotation.x = Math.PI / 2; gasTube.position.set(0, 0.044, -0.33);
    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.038, 0.016), metalMat);
    frontPost.position.set(0, 0.038, -0.64);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.18, 0.068), metalMat);
    mag.position.set(0, -0.115, -0.09); mag.rotation.x = 0.28;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.12, 0.052), woodMat);
    grip.position.set(0, -0.09, 0.13); grip.rotation.x = -0.25;
    const sightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.034, 0.055), gripMat);
    sightFrame.position.set(0, 0.074, 0.01);
    const redDot = new THREE.Mesh(new THREE.PlaneGeometry(0.011, 0.011), goldGlow);
    redDot.position.set(0, 0.076, 0.039);

    const flash = addGlowSprite(g, tex.glowGold, 0.56, 0, 0.014, -0.72);
    flash.visible = false;
    g.add(rec, dustCover, handguard, barrel, gasTube, frontPost, mag, grip, sightFrame, redDot);
    g.userData.flash = flash;
    rig.add(g);
    meshes.akm = g;
  }

  // 2. SHOTGUN AL-MUGRAN M870 (Heavy Dual Tubes, Ribbed Walnut Pump, Tactical Rail)
  {
    const g = new THREE.Group();
    g.visible = false;
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.098, 0.38), metalMat);
    const topBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.6, 12), steelMat);
    topBarrel.rotation.x = Math.PI / 2; topBarrel.position.set(0, 0.026, -0.46);
    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 10), metalMat);
    magTube.rotation.x = Math.PI / 2; magTube.position.set(0, -0.022, -0.4);
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.068, 0.23), woodMat);
    pump.position.set(0, -0.025, -0.38);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 0.24), goldGlow);
    rail.position.set(0, 0.056, -0.04);

    const flash = addGlowSprite(g, tex.glowGold, 0.85, 0, 0.026, -0.78);
    flash.visible = false;
    g.add(rec, topBarrel, magTube, pump, rail);
    g.userData.flash = flash;
    g.userData.pump = pump;
    rig.add(g);
    meshes.shotgun = g;
  }

  // 3. KUSHITE RAIL SNIPER (Long Fluted Barrel, Muzzle Brake, High-Magnification Scope, Cyan Rails)
  {
    const g = new THREE.Group();
    g.visible = false;
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.106, 0.48), metalMat);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.023, 0.76, 12), steelMat);
    brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.018, -0.6);
    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.046, 0.095), gripMat);
    brake.position.set(0, 0.018, -0.98);
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.32, 12), gripMat);
    scopeTube.rotation.x = Math.PI / 2; scopeTube.position.set(0, 0.095, -0.05);
    const scopeLens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), cyanGlow);
    scopeLens.position.set(0, 0.095, 0.112);
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.38), cyanGlow);
    railL.position.set(-0.044, 0.02, -0.22);
    const railR = railL.clone(); railR.position.x = 0.044;

    const flash = addGlowSprite(g, tex.glowCyan, 0.78, 0, 0.018, -1.04);
    flash.visible = false;
    g.add(rec, brl, brake, scopeTube, scopeLens, railL, railR);
    g.userData.flash = flash;
    rig.add(g);
    meshes.sniper = g;
  }

  // Subtle weapon rim-light so gunmetal & wood grain shine realistically even in deep shadow
  const gunFill = new THREE.PointLight(0x4b6390, 0.55, 1.5);
  gunFill.position.set(-0.1, 0.1, -0.2);
  camera.add(gunFill);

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
  return { rig, meshes, applyGoldSkin, applyCustomWeaponModel };
}

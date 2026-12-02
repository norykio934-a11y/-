import * as THREE from 'three';
import { makeArabicSignTexture } from './khartoumRealism.js';

let _mobileTexMode = false;
function loadTex(loader, path, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = loader.load(path);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function loadAllTextures(isLightGpu = false) {
  _mobileTexMode = !!isLightGpu;
  const loader = new THREE.TextureLoader();
  return {
    asphaltAlbedo: loadTex(loader, '/textures/asphalt_albedo.jpg', { repeatX: 1, repeatY: 24, srgb: true }),
    asphaltNormal: loadTex(loader, '/textures/asphalt_normal.png', { repeatX: 1, repeatY: 24, srgb: false }),
    asphaltRough:  loadTex(loader, '/textures/asphalt_roughness.jpg', { repeatX: 1, repeatY: 24, srgb: false }),
    bridgeAlbedo:  loadTex(loader, '/textures/asphalt_albedo.jpg', { repeatX: 1, repeatY: 10, srgb: true }),
    sandGround:    loadTex(loader, '/textures/sand_ground.jpg', { repeatX: 48, repeatY: 48, srgb: true }),
    kushStone:     loadTex(loader, '/textures/kush_stone.jpg', { repeatX: 1, repeatY: 3, srgb: true }),
    omdurmanClay:  loadTex(loader, '/textures/omdurman_clay.jpg', { repeatX: 3, repeatY: 2, srgb: true }),
    uniFacade:     loadTex(loader, '/textures/university_facade.jpg', { repeatX: 3, repeatY: 1, srgb: true }),
    curbAlbedo:    loadTex(loader, '/textures/curb_albedo.jpg', { repeatX: 40, repeatY: 1, srgb: true }),
    bldg1Albedo:   loadTex(loader, '/textures/building_albedo_1.jpg', { srgb: true }),
    bldg1Emissive: loadTex(loader, '/textures/building_emissive_1.jpg', { srgb: true }),
    bldg2Albedo:   loadTex(loader, '/textures/building_albedo_2.jpg', { srgb: true }),
    bldg2Emissive: loadTex(loader, '/textures/building_emissive_2.jpg', { srgb: true }),
    bldgNormal:    loadTex(loader, '/textures/building_normal.png', { srgb: false }),
    signBaqala:    loadTex(loader, '/textures/sign_baqala.jpg', { srgb: true }),
    signSouq:      loadTex(loader, '/textures/sign_souq.jpg', { srgb: true }),
    signMugran:    loadTex(loader, '/textures/sign_mugran.jpg', { srgb: true }),
    signPharmacy:  loadTex(loader, '/textures/sign_pharmacy.jpg', { srgb: true }),
    signTuti:      loadTex(loader, '/textures/sign_tuti.jpg', { srgb: true }),
    signMuseum:    loadTex(loader, '/textures/sign_museum.jpg', { srgb: true }),
    signTutiIsl:   loadTex(loader, '/textures/sign_tuti_island.jpg', { srgb: true }),
    signUniversity:loadTex(loader, '/textures/sign_university.jpg', { srgb: true }),
    signBurjPlaza: loadTex(loader, '/textures/sign_burj_plaza.jpg', { srgb: true }),
    signOmdurman:  loadTex(loader, '/textures/sign_omdurman.jpg', { srgb: true }),
    signManshiya:  loadTex(loader, '/textures/sign_manshiya.jpg', { srgb: true }),
    signEastHosp:  loadTex(loader, '/textures/sign_east_hosp.jpg', { srgb: true }),
    signAlnasr:    loadTex(loader, '/textures/sign_alnasr.jpg', { srgb: true }),
    signSouq6:     loadTex(loader, '/textures/sign_souq6.jpg', { srgb: true }),
    signUmdom:     loadTex(loader, '/textures/sign_umdom.jpg', { srgb: true }),
    burjAlbedo:    loadTex(loader, '/textures/burj_albedo.jpg', { repeatX: 3, repeatY: 4, srgb: true }),
    burjEmissive:  loadTex(loader, '/textures/burj_emissive.jpg', { repeatX: 3, repeatY: 4, srgb: true }),
    nileNormal:    loadTex(loader, '/textures/nile_normal.png', { repeatX: 28, repeatY: 36, srgb: false }),
    monsterAlbedo: loadTex(loader, '/textures/monster_flesh_albedo.jpg', { srgb: true }),
    monsterNormal: loadTex(loader, '/textures/monster_flesh_normal.png', { srgb: false }),
    bossAlbedo:    loadTex(loader, '/textures/boss_albedo.jpg', { srgb: true }),
    bossEmissive:  loadTex(loader, '/textures/boss_emissive.jpg', { srgb: true }),
    gunMetal:      loadTex(loader, '/textures/gun_metal.jpg', { srgb: true }),
    gunWood:       loadTex(loader, '/textures/gun_wood.jpg', { srgb: true }),
    gunKushGold:   loadTex(loader, '/textures/gun_kush_gold.jpg', { srgb: true }),
    signJabana:    loadTex(loader, '/textures/sign_jabana.jpg', { srgb: true }),
    signShai:      loadTex(loader, '/textures/sign_shai.jpg', { srgb: true }),
    courtyardTile: loadTex(loader, '/textures/courtyard_tile.jpg', { repeatX: 6, repeatY: 6, srgb: true }),
    housePlaster:  loadTex(loader, '/textures/house_plaster.jpg', { repeatX: 2, repeatY: 1, srgb: true }),
    rugSudan:      loadTex(loader, '/textures/rug_sudan.jpg', { srgb: true }),
    signSafehouse: loadTex(loader, '/textures/sign_safehouse.jpg', { srgb: true }),
    glowGold:      loadTex(loader, '/textures/glow_gold.png', { srgb: true }),
    glowRed:       loadTex(loader, '/textures/glow_red.png', { srgb: true }),
    glowCyan:      loadTex(loader, '/textures/glow_cyan.png', { srgb: true }),
    glowGreen:     loadTex(loader, '/textures/glow_green.png', { srgb: true }),
    smokePuff:     loadTex(loader, '/textures/smoke_puff.png', { srgb: true }),
    bulletHole:    loadTex(loader, '/textures/bullet_hole.png', { srgb: true }),
    contactShadow: loadTex(loader, '/textures/contact_shadow.png', { srgb: true })
  };
}

export function applyKhartoumEnvironment(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0d172a);
  const sunStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe4b5, side: THREE.DoubleSide })
  );
  sunStrip.position.set(14, 18, -16);
  sunStrip.lookAt(0, 0, 0);
  envScene.add(sunStrip);
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();
}

export function addGlowSprite(parent, tex, scale, x, y, z) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  sp.scale.set(scale, scale, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
}

function makeDummyTerminal(id, label, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.visible = false;
  return {
    id,
    type: id,
    label,
    pos: new THREE.Vector3(x, 1.0, z),
    mesh: g,
    orb: { material: { color: new THREE.Color(0x4ade80) } },
    orbGlow: { material: { map: null, needsUpdate: false } },
    collected: true
  };
}

// ==================== V58 REVOLUTION: REAL AL-NASR BLOCK 26 (حي النصر مربع 26 — شرق النيل) ====================
// Clean, 100% Grounded Planned Sudanese Neighborhood Sector (400m x 360m) — ZERO old map artifacts!
export function buildKhartoumWorld(scene, physics, tex, isMobile = false) {
  const animRefs = {
    riftGroup: new THREE.Group(),
    dustPoints: null,
    nileNormal: tex.nileNormal,
    nileUniforms: null,
    worldHitMeshes: [],
    starsPoints: null,
    allLamps: [],
    flickerLamps: [],
    mugranGate: null,
    bridgeGate: null,
    omdGate: null,
    makNimrGate: null,
    shambatGate: null,
    waypointBeam: null,
    skyBeam: new THREE.Group(),
    omdSkyBeam: new THREE.Group(),
    sahaSkyBeam: new THREE.Group(),
    stadiumSkyBeam: new THREE.Group(),
    beacon: makeDummyTerminal('beacon', 'محطة إرسال', 0, 0),
    omdBeacon: makeDummyTerminal('omdBeacon', 'منارة', 0, 0),
    mugranTerminal: makeDummyTerminal('mugranTerminal', 'محطة', 0, 0),
    airportRadar: makeDummyTerminal('airportRadar', 'رادار', 0, 0),
    sobaConsole: makeDummyTerminal('sobaConsole', 'توربين', 0, 0),
    bahriCore: makeDummyTerminal('bahriCore', 'نواة', 0, 0),
    sahaBeacon: makeDummyTerminal('sahaBeacon', 'منارة', 0, 0),
    stadiumBeacon: makeDummyTerminal('stadiumBeacon', 'رنّان', 0, 0),
    roadMat: null,
    poolInst: null
  };

  // Waypoint vertical beam (used by GPS/missions)
  const wpBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 42, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
  );
  wpBeam.position.set(0, 21, 0);
  wpBeam.visible = false;
  scene.add(wpBeam);
  animRefs.waypointBeam = wpBeam;

  // 1. Khartoum East Nile Earth Ground Plane (Warm Sudanese sandy red-ochre earth)
  const earthMat = new THREE.MeshStandardMaterial({
    map: tex.sandGround,
    color: 0xd9bfa0,
    roughness: 0.94,
    metalness: 0.02
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), earthMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);
  animRefs.worldHitMeshes.push(ground);

  // 2. Asphalt Material for Major Border Avenues + Compacted Residential Street Material
  const roadMat = new THREE.MeshStandardMaterial({
    map: tex.asphaltAlbedo,
    normalMap: tex.asphaltNormal,
    roughnessMap: tex.asphaltRough,
    roughness: 0.84,
    metalness: 0.10
  });
  roadMat.userData = { keepGlossy: true };
  animRefs.roadMat = roadMat;

  const innerRoadMat = new THREE.MeshStandardMaterial({
    map: tex.asphaltAlbedo,
    color: 0x9e9282, // Dusty Khartoum residential neighborhood street
    roughness: 0.92,
    metalness: 0.04
  });

  const curbMat = new THREE.MeshStandardMaterial({ map: tex.curbAlbedo, roughness: 0.78 });
  const medianMat = new THREE.MeshStandardMaterial({ color: 0xc2b29b, roughness: 0.9 });
  const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  const addRoad = (cx, cz, w, d, y = 0.02, mat = roadMat) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, y, cz);
    m.receiveShadow = true;
    scene.add(m);
    animRefs.worldHitMeshes.push(m);
    return m;
  };

  // ==================== MAJOR BORDERING AVENUES OF AL-NASR BLOCK 26 ====================
  // West: Share'a 105 / Al-Nasr Main Dual Carriageway (X = -150, width 20m)
  addRoad(-150, 0, 20, 380, 0.03, roadMat);
  // South: Share'a Al-Fayhaa – Al-Nasr Dual Carriageway (Z = +140, width 18m, leads West to Al-Manshiya Bridge)
  addRoad(0, 140, 380, 18, 0.032, roadMat);
  // North: Block 25 / 26 Collector Avenue (Z = -140, width 14m)
  addRoad(0, -140, 340, 14, 0.028, roadMat);
  // East: Block 26 East Collector Avenue (X = +150, width 14m)
  addRoad(150, 0, 14, 310, 0.028, roadMat);

  // Concrete Central Median Islands on Share'a 105 & Share'a Al-Fayhaa (leaving clean intersection gaps!)
  const addMedian = (cx, cz, w, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), curbMat);
    m.position.set(cx, 0.11, cz);
    m.receiveShadow = true;
    scene.add(m);
  };
  addMedian(-150, -105, 1.4, 48);
  addMedian(-150, -35,  1.4, 48);
  addMedian(-150,  35,  1.4, 48);
  addMedian(-150,  96,  1.4, 34);
  addMedian(-106, 140,  42, 1.4);
  addMedian( -37, 140,  52, 1.4);
  addMedian(  37, 140,  52, 1.4);
  addMedian( 112, 140,  52, 1.4);

  // Corner Roundabout at Share'a 105 x Share'a Al-Fayhaa (-150, +140)
  const rbOuter = new THREE.Mesh(new THREE.CircleGeometry(15.5, 28), roadMat);
  rbOuter.rotation.x = -Math.PI / 2; rbOuter.position.set(-150, 0.036, 140);
  const rbIsland = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.36, 24), curbMat);
  rbIsland.position.set(-150, 0.18, 140);
  const rbGrass = new THREE.Mesh(new THREE.CircleGeometry(5.2, 20), new THREE.MeshLambertMaterial({ color: 0x3f6212 }));
  rbGrass.rotation.x = -Math.PI / 2; rbGrass.position.set(-150, 0.37, 140);
  const rbMon = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 5.8, 6), new THREE.MeshStandardMaterial({ color: 0xe6d7bf, roughness: 0.7 }));
  rbMon.position.set(-150, 3.2, 140);
  scene.add(rbOuter, rbIsland, rbGrass, rbMon);
  physics.addBox(-150, 140, 7.6, 7.6);

  // ==================== INTERNAL PLANNED SUDANESE GRID OF BLOCK 26 ====================
  // 3 North-South internal neighborhood streets (X = -75, 0, +75) — 12m wide
  [-75, 0, 75].forEach((sx) => addRoad(sx, 0, 12, 286, 0.018, innerRoadMat));
  // 3 East-West internal neighborhood streets (Z = -70, 0, +70) — 12m wide
  [-70, 0, 70].forEach((sz) => addRoad(0, sz, 304, 12, 0.019, innerRoadMat));

  // Crisp White Dashed Lane Markings on the 4 Main Border Avenues (1 InstancedMesh Draw Call!)
  const dashCoords = [];
  for (let z = -165; z <= 118; z += 11) {
    dashCoords.push([-155, z, 0], [-145, z, 0], [150, z, 0]);
  }
  for (let x = -125; x <= 145; x += 11) {
    dashCoords.push([x, 135.5, Math.PI / 2], [x, 144.5, Math.PI / 2], [x, -140, Math.PI / 2]);
  }
  const dashInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.32, 4.2), whiteLineMat, dashCoords.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < dashCoords.length; i++) {
    dummy.position.set(dashCoords[i][0], 0.044, dashCoords[i][1]);
    dummy.rotation.set(-Math.PI / 2, 0, dashCoords[i][2]);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dashInst.setMatrixAt(i, dummy.matrix);
  }
  dashInst.instanceMatrix.needsUpdate = true;
  scene.add(dashInst);

  // Subtle Black-Yellow Speed Bumps on Main Approaches
  const bumpCoords = [[-150, -35, 0], [-150, 45, 0], [-40, 140, Math.PI / 2], [40, 140, Math.PI / 2]];
  const bumpMat = new THREE.MeshStandardMaterial({ map: tex.curbAlbedo, color: 0xfacc15, roughness: 0.72 });
  const bumpInst = new THREE.InstancedMesh(new THREE.BoxGeometry(17.5, 0.055, 0.55), bumpMat, bumpCoords.length);
  bumpCoords.forEach(([bx, bz, ry], i) => {
    dummy.position.set(bx, 0.052, bz);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bumpInst.setMatrixAt(i, dummy.matrix);
  });
  bumpInst.instanceMatrix.needsUpdate = true;
  scene.add(bumpInst);
  if (physics.setSpeedBumps) physics.setSpeedBumps(bumpCoords);

  // ==================== HEART OF BLOCK 26: MOSQUE, SCHOOL, FOOTBALL PITCH & BAQALA ====================
  const creamMat = new THREE.MeshStandardMaterial({ map: tex.housePlaster, color: 0xf6efe4, roughness: 0.82 });
  const ochreMat = new THREE.MeshStandardMaterial({ map: tex.housePlaster, color: 0xdfb889, roughness: 0.86 });
  const greenDomeMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.42, metalness: 0.18 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.3, metalness: 0.85 });

  // A) مسجد حي النصر — مربع 26 (Center-NW Quadrant: X=-36, Z=-32)
  {
    const mg = new THREE.Group();
    mg.position.set(-36, 0, -32);
    const yard = new THREE.Mesh(new THREE.BoxGeometry(36, 0.16, 30), new THREE.MeshStandardMaterial({ map: tex.courtyardTile, roughness: 0.8 }));
    yard.position.y = 0.06; yard.receiveShadow = true;
    const hall = new THREE.Mesh(new THREE.BoxGeometry(22, 6.2, 18), creamMat);
    hall.position.set(-2, 3.1, -2); hall.castShadow = true; hall.receiveShadow = true;
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.75, 18.6), ochreMat);
    parapet.position.set(-2, 6.45, -2);
    const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 1.4, 16), creamMat);
    domeBase.position.set(-2, 7.1, -2);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4.3, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), greenDomeMat);
    dome.position.set(-2, 7.6, -2);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 2.2, 8), goldMat);
    spire.position.set(-2, 12.2, -2);
    // Tall Sudanese Mosque Minaret (22m)
    const minBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.5, 3.2), creamMat);
    minBase.position.set(11.5, 3.75, -9.5); minBase.castShadow = true;
    const minShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 11.5, 12), creamMat);
    minShaft.position.set(11.5, 12.8, -9.5); minShaft.castShadow = true;
    const minBalc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.45, 0.7, 12), greenDomeMat);
    minBalc.position.set(11.5, 15.8, -9.5);
    const minCap = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.2, 12), greenDomeMat);
    minCap.position.set(11.5, 20.1, -9.5);
    const minSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.6, 6), goldMat);
    minSpire.position.set(11.5, 22.3, -9.5);
    const minBulb = addGlowSprite(mg, tex.glowGreen, 5.2, 11.5, 22.8, -9.5);
    animRefs.allLamps.push({ bulb: minBulb });

    const signTex = makeArabicSignTexture('مسجد حي النصر الكبير', 'مربع 26 • شرق النيل', { bg: '#064e3b', border: '#fde047', w: 512, h: 128 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.8), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
    sign.position.set(0, 5.0, 7.2);
    mg.add(yard, hall, parapet, domeBase, dome, spire, minBase, minShaft, minBalc, minCap, minSpire, sign);
    scene.add(mg);
    animRefs.worldHitMeshes.push(hall);
    physics.addBox(-38, -34, 24, 20);
    physics.addBox(-24.5, -41.5, 3.8, 3.8);
  }

  // B) مدرسة حي النصر الأساسية — مربع 26 (Center-SW Quadrant: X=-36, Z=+34)
  {
    const sg = new THREE.Group();
    sg.position.set(-36, 0, 34);
    const mainWing = new THREE.Mesh(new THREE.BoxGeometry(28, 4.4, 9.5), ochreMat);
    mainWing.position.set(0, 2.2, 6.5); mainWing.castShadow = true; mainWing.receiveShadow = true;
    const sideWing = new THREE.Mesh(new THREE.BoxGeometry(9.0, 4.4, 22), ochreMat);
    sideWing.position.set(-10.5, 2.2, -3.5); sideWing.castShadow = true; sideWing.receiveShadow = true;
    const veranda = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.35, 3.2), creamMat);
    veranda.position.set(0, 4.2, 1.2);
    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 8.5, 6), darkMetalMat);
    flagPole.position.set(6, 4.25, -4);
    const signTex = makeArabicSignTexture('مدرسة حي النصر الأساسية', 'مربع 26 • شرق النيل', { bg: '#1e3a8a', border: '#f8fafc', w: 512, h: 128 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 1.8), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
    sign.position.set(2, 4.9, 1.6);
    sg.add(mainWing, sideWing, veranda, flagPole, sign);
    scene.add(sg);
    physics.addBox(-36, 40.5, 28.5, 10.0);
    physics.addBox(-46.5, 30.5, 9.5, 22.5);
  }

  // C) ميدان الدافوري الشعبي — مربع 26 (Center-SE Quadrant: X=+36, Z=+34)
  {
    const pg = new THREE.Group();
    pg.position.set(36, 0, 34);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(46, 34), new THREE.MeshLambertMaterial({ color: 0xcba678 }));
    pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0.03; pitch.receiveShadow = true;
    const midL = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 32), whiteLineMat);
    midL.rotation.x = -Math.PI / 2; midL.position.y = 0.04;
    const midC = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.5, 20), whiteLineMat);
    midC.rotation.x = -Math.PI / 2; midC.position.y = 0.04;
    pg.add(pitch, midL, midC);
    // Two Sudanese metal football goalposts (قوائم دافوري)
    [-21, 21].forEach((gx) => {
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6), whiteLineMat); p1.position.set(gx, 1.15, -2.8);
      const p2 = p1.clone(); p2.position.z = 2.8;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.7, 6), whiteLineMat); bar.rotation.x = Math.PI / 2; bar.position.set(gx, 2.3, 0);
      pg.add(p1, p2, bar);
    });
    scene.add(pg);
  }

  // D) بقالة النصر وست الشاي (Center-NE Quadrant: X=+32, Z=-34)
  {
    const bg = new THREE.Group();
    bg.position.set(32, 0, -34);
    const shop = new THREE.Mesh(new THREE.BoxGeometry(12, 3.8, 9), creamMat);
    shop.position.y = 1.9; shop.castShadow = true; shop.receiveShadow = true;
    const awn = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.18, 3.4), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 }));
    awn.position.set(0, 3.1, 5.8); awn.rotation.x = 0.16;
    const signTex = makeArabicSignTexture('بقالة ومخبز حي النصر', 'مربع 26 • مفتوح 24 ساعة', { bg: '#7c2d12', border: '#fde047', w: 512, h: 128 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.6), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
    sign.position.set(0, 4.3, 4.6);
    bg.add(shop, awn, sign);
    scene.add(bg);
    physics.addBox(32, -34, 12.4, 9.4);
  }

  // ==================== COMMERCIAL STRIP ALONG SHARE'A 105 (WEST EDGE X = -172) ====================
  // 1. محطة وقود بشائر — حي النصر (X = -174, Z = +78)
  {
    const fg = new THREE.Group();
    fg.position.set(-174, 0, 78);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(20, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 }));
    pad.position.y = 0.05;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(14, 0.7, 18), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
    roof.position.set(1.5, 5.4, 0); roof.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(14.3, 0.25, 18.3), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    trim.position.set(1.5, 5.1, 0);
    [[-3, -5], [6, -5], [-3, 5], [6, 5]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 5.2, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
      col.position.set(px, 2.6, pz); fg.add(col);
    });
    const office = new THREE.Mesh(new THREE.BoxGeometry(6, 3.6, 12), creamMat);
    office.position.set(-7, 1.8, 0);
    const signTex = makeArabicSignTexture('محطة وقود بشائر • حي النصر', 'بنزين • جازولين • غسيل سيارات', { bg: '#991b1b', border: '#fde047', w: 512, h: 128 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.8), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
    sign.rotation.y = Math.PI / 2; sign.position.set(8.8, 5.5, 0);
    const fGlow = addGlowSprite(fg, tex.glowGold, 7.0, 1.5, 4.9, 0);
    animRefs.allLamps.push({ bulb: fGlow });
    fg.add(pad, roof, trim, office, sign);
    scene.add(fg);
    physics.addBox(-181, 78, 6.5, 12.5);
  }

  // 2. محلات الشارع التجاري 105 (صيدلية، مطعم فول وطعمية، ورشة سيارات، سوبرماركت)
  const commercialShops = [
    { z: -95, title: 'سوبرماركت حي النصر', sub: 'شارع 105 • مربع 26', bg: '#0c4a6e' },
    { z: -48, title: 'صيدلية النصر المركزية', sub: 'أدوية ومستلزمات طبية • 24 ساعة', bg: '#065f46' },
    { z:   4, title: 'مطعم وكافتيريا النيلين', sub: 'فول • طعمية • شية • عصائر طازجة', bg: '#9a3412' },
    { z:  34, title: 'ورشة وبنشرجي حي النصر', sub: 'ميكانيكا • كهرباء • إطارات', bg: '#1e293b' }
  ];
  commercialShops.forEach((sh) => {
    const sg = new THREE.Group();
    sg.position.set(-174, 0, sh.z);
    const b = new THREE.Mesh(new THREE.BoxGeometry(16, 4.8, 22), creamMat);
    b.position.y = 2.4; b.castShadow = true; b.receiveShadow = true;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(15.2, 3.6, 20), ochreMat);
    upper.position.y = 6.4; upper.castShadow = true;
    const st = makeArabicSignTexture(sh.title, sh.sub, { bg: sh.bg, border: '#fde047', w: 512, h: 128 });
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 2.2), new THREE.MeshBasicMaterial({ map: st, side: THREE.DoubleSide }));
    sb.rotation.y = Math.PI / 2; sb.position.set(8.2, 4.5, 0);
    sg.add(b, upper, sb);
    scene.add(sg);
    physics.addBox(-174, sh.z, 16.5, 22.5);
  });

  // ==================== AUTHENTIC SUDANESE RESIDENTIAL HOUSES (أحواش مربع 26) — INSTANCED FOR 60 FPS! ====================
  // Planned sub-block centers around the central square (skipping the Safe House plot at X:[75..102], Z:[-12..+12])
  const housePlots = [];
  const subBlockCols = [-112.5, -37.5, 37.5, 112.5];
  const subBlockRows = [-105, -35, 35, 105];

  for (let r = 0; r < subBlockRows.length; r++) {
    for (let c = 0; c < subBlockCols.length; c++) {
      const bcx = subBlockCols[c];
      const bcz = subBlockRows[r];
      // Skip the 4 central square quadrants (Mosque, School, Pitch, Baqala)
      if ((c === 1 || c === 2) && (r === 1 || r === 2)) continue;
      // Each sub-block (~62m x 56m) holds 4 authentic Sudanese courtyard plots (2x2)
      const offsets = [[-14.5, -13.5], [14.5, -13.5], [-14.5, 13.5], [14.5, 13.5]];
      for (let k = 0; k < offsets.length; k++) {
        const px = bcx + offsets[k][0];
        const pz = bcz + offsets[k][1];
        // Leave clean space for the Player's Safe House Compound (X: 74..102, Z: -13..+13)
        if (px > 70 && px < 115 && pz > -24 && pz < 24) continue;
        // Leave clean space for the Al-Nasr Bus Stop on the west edge of Share'a 105 (X: -140..-120, Z: -40..-8)
        if (px < -118 && pz > -45 && pz < -6) continue;

        const seed = Math.abs(Math.sin(px * 12.9898 + pz * 78.233) * 43758.5453) % 1;
        housePlots.push({
          x: px,
          z: pz,
          w: 23.5,
          d: 22.0,
          twoStory: seed > 0.56,
          wallColor: [0xe8d9c5, 0xf2ebe1, 0xdcc3a1, 0xd8b496, 0xe4ddd3][Math.floor(seed * 5) % 5],
          houseColor: [0xf7f2ea, 0xe7cfb0, 0xded6cc, 0xd4b595, 0xf0e6d8][Math.floor((seed * 13) % 5)],
          gateColor: [0x14532d, 0x1e3a5f, 0x334155, 0x451a03][Math.floor((seed * 7) % 4)],
          rotY: (k % 2 === 0 ? 0 : Math.PI)
        });
      }
    }
  }

  const nHouses = housePlots.length;
  const wallMat = new THREE.MeshStandardMaterial({ map: tex.housePlaster, color: 0xffffff, roughness: 0.88 });
  const houseMat = new THREE.MeshStandardMaterial({ map: tex.bldg1Albedo, color: 0xffffff, roughness: 0.80 });
  const gateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.55 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.35 });

  const wallInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 2.35, 1), wallMat, nHouses);
  const houseInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), houseMat, nHouses);
  const gateInst = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 2.3, 0.25), gateMat, nHouses);
  const tankInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.65, 0.68, 1.3, 8), tankMat, nHouses);

  wallInst.receiveShadow = true;
  houseInst.castShadow = !isMobile;
  houseInst.receiveShadow = true;

  const tmpCol = new THREE.Color();
  for (let i = 0; i < nHouses; i++) {
    const h = housePlots[i];
    // 1. Courtyard Perimeter Enclosure (Hosh)
    dummy.position.set(h.x, 1.18, h.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(h.w, 1, h.d);
    dummy.updateMatrix();
    wallInst.setMatrixAt(i, dummy.matrix);
    wallInst.setColorAt(i, tmpCol.setHex(h.wallColor));

    // 2. Main Sudanese Flat-Roof House inside the Hosh
    const hh = h.twoStory ? 7.2 : 3.9;
    dummy.position.set(h.x - 1.5, hh * 0.5, h.z - 1.2);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(h.w * 0.64, hh, h.d * 0.62);
    dummy.updateMatrix();
    houseInst.setMatrixAt(i, dummy.matrix);
    houseInst.setColorAt(i, tmpCol.setHex(h.houseColor));

    // 3. Metal Street Gate on outer wall
    const gz = h.z + (h.rotY === 0 ? h.d * 0.5 + 0.08 : -(h.d * 0.5 + 0.08));
    dummy.position.set(h.x + 4.5, 1.15, gz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    gateInst.setMatrixAt(i, dummy.matrix);
    gateInst.setColorAt(i, tmpCol.setHex(h.gateColor));

    // 4. Rooftop Water Tank
    dummy.position.set(h.x - 4.2, hh + 0.68, h.z - 3.0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tankInst.setMatrixAt(i, dummy.matrix);

    // Accurate Hosh Collider
    physics.addBox(h.x, h.z, h.w + 0.2, h.d + 0.2);
  }
  [wallInst, houseInst, gateInst, tankInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    scene.add(inst);
  });
  animRefs.worldHitMeshes.push(wallInst, houseInst);

  // ==================== NEEM SHADE TREES (أشجار النيم) & STREETLAMPS (1 DRAW CALL EACH!) ====================
  const treeSpots = [];
  // Along Share'a 105 median & edges
  for (let z = -125; z <= 115; z += 26) {
    treeSpots.push([-150, z], [-138.5, z + 10], [141, z]);
  }
  // Along Share'a Al-Fayhaa median & North Avenue
  for (let x = -115; x <= 130; x += 28) {
    treeSpots.push([x, 140], [x, -131]);
  }
  // Around Central Square (Mosque, School & Football Pitch)
  [[-12, -14], [-12, 14], [12, -14], [12, 14], [14, 48], [58, 16], [58, 48], [-58, -14], [-58, 16], [16, -46]].forEach((p) => treeSpots.push(p));

  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.28, 3.4, 6),
    new THREE.MeshLambertMaterial({ color: 0x5c4033 }),
    treeSpots.length
  );
  const canopyInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(2.45, 1),
    new THREE.MeshLambertMaterial({ color: 0x2d6a36 }),
    treeSpots.length
  );
  for (let i = 0; i < treeSpots.length; i++) {
    const [tx, tz] = treeSpots[i];
    const sc = 0.85 + ((i * 37) % 35) * 0.01;
    dummy.position.set(tx, 1.7 * sc, tz);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 4.1 * sc, tz);
    dummy.scale.set(sc * 1.1, sc * 0.85, sc * 1.1);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(i, dummy.matrix);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  scene.add(trunkInst, canopyInst);

  // Streetlamps along Main Avenues & Internal Crossings
  const lampCoords = [];
  for (let z = -120; z <= 115; z += 34) {
    lampCoords.push([-139, z], [142, z]);
  }
  for (let x = -110; x <= 125; x += 38) {
    lampCoords.push([x, 129], [x, -132]);
  }
  [[-68, -62], [8, -62], [68, -62], [-68, 8], [8, 8], [68, 8], [-68, 62], [8, 62], [68, 62]].forEach((p) => lampCoords.push(p));

  const poleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.09, 0.14, 7.6, 6),
    darkMetalMat,
    lampCoords.length
  );
  const poolInst = new THREE.InstancedMesh(
    new THREE.CircleGeometry(6.8, 12),
    new THREE.MeshBasicMaterial({ map: tex.glowGold, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
    lampCoords.length
  );
  for (let i = 0; i < lampCoords.length; i++) {
    const [lx, lz] = lampCoords[i];
    dummy.position.set(lx, 3.8, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, 0.06, lz);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    poolInst.setMatrixAt(i, dummy.matrix);

    const bulb = addGlowSprite(scene, tex.glowGold, 4.8, lx, 7.6, lz);
    animRefs.allLamps.push({ bulb });
  }
  poleInst.instanceMatrix.needsUpdate = true;
  poolInst.instanceMatrix.needsUpdate = true;
  poolInst.visible = false;
  scene.add(poleInst, poolInst);
  animRefs.poolInst = poolInst;

  // Night Starfield
  const starN = isMobile ? 220 : 480;
  const starPos = new Float32Array(starN * 3);
  for (let i = 0; i < starN; i++) {
    const th = Math.random() * Math.PI * 2;
    const ph = Math.random() * Math.PI * 0.44;
    const r = 420;
    starPos[i * 3] = Math.cos(th) * Math.sin(ph) * r;
    starPos[i * 3 + 1] = Math.cos(ph) * r + 35;
    starPos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xf8fafc, size: 1.5, transparent: true, opacity: 0.85 }));
  stars.visible = false;
  scene.add(stars);
  animRefs.starsPoints = stars;

  return animRefs;
}

export function updateWorldAmbience(animRefs, elapsed, isNight = true, weather = null, scene = null) {
  if (animRefs.starsPoints) animRefs.starsPoints.visible = isNight;
  if (animRefs.waypointBeam && animRefs.waypointBeam.visible) {
    animRefs.waypointBeam.rotation.y = elapsed * 1.4;
    animRefs.waypointBeam.material.opacity = 0.18 + Math.sin(elapsed * 4) * 0.08;
  }
  if (animRefs._lastNight !== isNight) {
    animRefs._lastNight = isNight;
    if (animRefs.poolInst) animRefs.poolInst.visible = isNight;
    if (animRefs.roadMat) {
      const wet = weather ? (weather.wetness || 0) : 0;
      const baseR = isNight ? 0.36 : 0.86;
      if ('roughness' in animRefs.roadMat) animRefs.roadMat.roughness = THREE.MathUtils.lerp(baseR, 0.14, wet);
      if ('metalness' in animRefs.roadMat) animRefs.roadMat.metalness = THREE.MathUtils.lerp(0.10, 0.48, wet);
    }
    for (let i = 0; i < animRefs.allLamps.length; i++) {
      animRefs.allLamps[i].bulb.visible = isNight;
    }
  }
  if (animRefs.roadMat && weather) {
    const wet = weather.wetness || 0;
    if (Math.abs((animRefs._lastWet ?? -1) - wet) > 0.03) {
      animRefs._lastWet = wet;
      const baseR = isNight ? 0.36 : 0.86;
      if ('roughness' in animRefs.roadMat) animRefs.roadMat.roughness = THREE.MathUtils.lerp(baseR, 0.14, wet);
      if ('metalness' in animRefs.roadMat) animRefs.roadMat.metalness = THREE.MathUtils.lerp(0.10, 0.48, wet);
      if ('envMapIntensity' in animRefs.roadMat) animRefs.roadMat.envMapIntensity = 1.0 + wet * 1.35;
    }
  }
}

import * as THREE from 'three';
import { createNileWaterMaterial } from './graphics.js';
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
  tex.anisotropy = _mobileTexMode ? 1 : 4;
  return tex;
}

export function loadAllTextures(isLightGpu = false) {
  _mobileTexMode = !!isLightGpu;
  const loader = new THREE.TextureLoader();
  return {
    asphaltAlbedo: loadTex(loader, '/textures/asphalt_albedo.jpg', { repeatX: 1, repeatY: 28, srgb: true }),
    asphaltNormal: isLightGpu ? null : loadTex(loader, '/textures/asphalt_normal.png', { repeatX: 1, repeatY: 28, srgb: false }),
    asphaltRough:  isLightGpu ? null : loadTex(loader, '/textures/asphalt_roughness.jpg', { repeatX: 1, repeatY: 28, srgb: false }),
    bridgeAlbedo:  loadTex(loader, '/textures/asphalt_albedo.jpg', { repeatX: 1, repeatY: 12, srgb: true }),
    sandGround:    loadTex(loader, '/textures/sand_ground.jpg', { repeatX: 22, repeatY: 22, srgb: true }),
    kushStone:     loadTex(loader, '/textures/kush_stone.jpg', { repeatX: 1, repeatY: 3, srgb: true }),
    omdurmanClay:  loadTex(loader, '/textures/omdurman_clay.jpg', { repeatX: 3, repeatY: 2, srgb: true }),
    uniFacade:     loadTex(loader, '/textures/university_facade.jpg', { repeatX: 3, repeatY: 1, srgb: true }),
    curbAlbedo:    loadTex(loader, '/textures/curb_albedo.jpg', { repeatX: 40, repeatY: 1, srgb: true }),
    bldg1Albedo:   loadTex(loader, '/textures/building_albedo_1.jpg', { srgb: true }),
    bldg1Emissive: loadTex(loader, '/textures/building_emissive_1.jpg', { srgb: true }),
    bldg2Albedo:   loadTex(loader, '/textures/building_albedo_2.jpg', { srgb: true }),
    bldg2Emissive: loadTex(loader, '/textures/building_emissive_2.jpg', { srgb: true }),
    bldgNormal:    isLightGpu ? null : loadTex(loader, '/textures/building_normal.png', { srgb: false }),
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
    nileNormal:    isLightGpu ? null : loadTex(loader, '/textures/nile_normal.png', { repeatX: 28, repeatY: 36, srgb: false }),
    monsterAlbedo: loadTex(loader, '/textures/monster_flesh_albedo.jpg', { srgb: true }),
    monsterNormal: isLightGpu ? null : loadTex(loader, '/textures/monster_flesh_normal.png', { srgb: false }),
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
  envScene.background = new THREE.Color(0x0b1326);
  const sunStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd79a, side: THREE.DoubleSide })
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

// ==================== V59 REVOLUTION: CLEAN GREATER KHARTOUM MISSION NETWORK ====================
// Built from scratch on Google-Maps-inspired Nile geography with ZERO old overlapping clutter!
// Connects Al-Nasr Block 26 to ALL 15 Main Mission Districts & 5 Driveable Bridges at locked 60 FPS!
export function buildKhartoumWorld(scene, physics, tex, isMobile = false) {
  const animRefs = {
    riftGroup: null,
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
    beacon: null,
    skyBeam: null,
    omdBeacon: null,
    omdSkyBeam: null,
    mugranTerminal: null,
    airportRadar: null,
    airportRadarDish: null,
    sobaConsole: null,
    bahriCore: null,
    sahaBeacon: null,
    sahaSkyBeam: null,
    stadiumBeacon: null,
    stadiumSkyBeam: null,
    roadMat: null,
    poolInst: null,
    bldgMat: null
  };

  // V81 Bulletproof Anti-Z-Fighting Materials (Push Sand Back + Pull Roads Forward + Subdivided Slabs!)
  const earthMat = isMobile
    ? new THREE.MeshLambertMaterial({ map: tex.sandGround, color: 0xd8be9f, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 })
    : new THREE.MeshStandardMaterial({ map: tex.sandGround, color: 0xd8be9f, roughness: 0.94, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  const roadMat = isMobile
    ? new THREE.MeshLambertMaterial({ map: tex.asphaltAlbedo, color: 0xdcdcdc, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    : new THREE.MeshStandardMaterial({
        map: tex.asphaltAlbedo, normalMap: tex.asphaltNormal, roughnessMap: tex.asphaltRough,
        roughness: 0.84, metalness: 0.10, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
      });
  roadMat.userData = { keepGlossy: !isMobile };
  animRefs.roadMat = roadMat;

  const bridgeMat = isMobile
    ? new THREE.MeshLambertMaterial({ map: tex.bridgeAlbedo, color: 0xcbd5e1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
    : new THREE.MeshStandardMaterial({ map: tex.bridgeAlbedo, roughness: 0.65, metalness: 0.16, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const innerRoadMat = new THREE.MeshLambertMaterial({
    map: tex.asphaltAlbedo, color: 0x9b8f7e, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  const curbMat = new THREE.MeshLambertMaterial({ map: tex.curbAlbedo });
  const creamMat = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xf6efe4 });
  const ochreMat = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xdfb889 });
  const clayMat = new THREE.MeshLambertMaterial({ map: tex.omdurmanClay });
  const steelMat = isMobile
    ? new THREE.MeshLambertMaterial({ color: 0x475569 })
    : new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.72 });
  const goldMat = isMobile
    ? new THREE.MeshLambertMaterial({ color: 0xeab308 })
    : new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.32, metalness: 0.82 });
  const greenDomeMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const glassBlueMat = isMobile
    ? new THREE.MeshLambertMaterial({ color: 0x1e3a5f })
    : new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.14, metalness: 0.85 });
  const whiteLineMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8
  });
  const grassMat = new THREE.MeshLambertMaterial({ color: 0x2e6f34 });

  // Waypoint vertical beam
  const wpBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 42, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
  );
  wpBeam.position.set(0, 21, 0);
  wpBeam.visible = false;
  scene.add(wpBeam);
  animRefs.waypointBeam = wpBeam;

  // ==================== 1. REAL NILE RIVERS WATER BASE (V71 DEEP WATER — ZERO STREET BLEED!) ====================
  const nileWater = createNileWaterMaterial(isMobile);
  animRefs.nileUniforms = nileWater.uniforms;
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600, 16, 16), nileWater.material);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.set(20, -2.15, -40);
  waterPlane.userData.noMerge = true;
  waterPlane.userData.neverCull = true;
  scene.add(waterPlane);

  // Helper: Subdivided Thick Land Platform (recessed below roads for ZERO mobile depth z-fighting!)
  const addLand = (cx, cz, w, d, topY = -0.06, mat = earthMat) => {
    const sx = Math.max(1, Math.min(8, Math.round(w / 45)));
    const sz = Math.max(1, Math.min(8, Math.round(d / 45)));
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, d, sx, 1, sz), mat);
    m.position.set(cx, topY - 1.24, cz);
    m.receiveShadow = !isMobile;
    m.userData.noMerge = true;
    m.userData.neverCull = true;
    scene.add(m);
    animRefs.worldHitMeshes.push(m);
    return m;
  };

  // Helper: Subdivided Non-Flickering Road Ribbon (accurate mobile depth interpolation!)
  const addRoad = (cx, cz, w, d, y = 0.08, mat = roadMat) => {
    const sx = Math.max(1, Math.min(10, Math.round(w / 32)));
    const sy = Math.max(1, Math.min(14, Math.round(d / 32)));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d, sx, sy), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, y, cz);
    m.receiveShadow = !isMobile;
    m.userData.noMerge = true;
    m.userData.neverCull = true;
    scene.add(m);
    animRefs.worldHitMeshes.push(m);
    return m;
  };

  // Helper: Clean Driveable Bridge Deck + Side Guardrails (flush at y = 0.11 with arterials!)
  const addBridge = (cx, cz, len, width, railColor = steelMat) => {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(len, 0.48, width), bridgeMat);
    deck.position.set(cx, -0.13, cz);
    deck.receiveShadow = true;
    scene.add(deck);
    animRefs.worldHitMeshes.push(deck);
    [-width * 0.5 + 0.3, width * 0.5 - 0.3].forEach((oz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len - 2, 1.15, 0.42), railColor);
      rail.position.set(cx, 0.58, cz + oz);
      scene.add(rail);
    });
    return deck;
  };

  // Helper: Unlockable Laser Checkpoint Gate
  const makeGate = (x, z, width, rotY, signTex = null) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.6, 0.75), steelMat); p1.position.set(-width * 0.5, 2.3, 0);
    const p2 = p1.clone(); p2.position.x = width * 0.5;
    const bar = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 0.5, 3.6),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    bar.position.set(0, 2.0, 0);
    g.add(p1, p2, bar);
    if (signTex) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.8), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
      s.position.set(0, 4.8, 0.3);
      g.add(s);
    }
    scene.add(g);
    return g;
  };

  // Helper: Interactive Mission Terminal
  const makeTerminal = (type, x, z, label, hex, glowTex) => {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 1.3, 10), steelMat);
    base.position.y = 0.65;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), new THREE.MeshBasicMaterial({ color: hex }));
    orb.position.y = 2.05;
    const orbGlow = addGlowSprite(tg, glowTex, 5.2, 0, 2.05, 0);
    tg.add(base, orb);
    scene.add(tg);
    physics.addBox(x, z, 2.4, 2.4);
    return { type, pos: new THREE.Vector3(x, 1.4, z), orb, orbGlow, label, mesh: tg, collected: false };
  };

  // Helper: Tall Relay Beacon with Sky Beam
  const buildBeacon = (type, bx, bz, label) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 1.6, 10), steelMat); base.position.y = 0.8;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 7.5, 8), steelMat); mast.position.y = 4.9;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 })); orb.position.y = 8.9;
    const orbGlow = addGlowSprite(bg, tex.glowRed, 10.5, 0, 8.9, 0);
    const skyBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 1.8, 165, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffcf6e, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    skyBeam.position.y = 86; skyBeam.visible = false;
    bg.add(base, mast, orb, skyBeam);
    scene.add(bg);
    physics.addBox(bx, bz, 3.2, 3.2);
    return {
      beacon: { type, pos: new THREE.Vector3(bx, 1.5, bz), orb, orbGlow, label, mesh: bg, collected: false },
      skyBeam
    };
  };

  // ==================== 2. LANDMASSES (V71 STAGGERED ELEVATIONS — ZERO Z-FIGHTING!) ====================
  // A) East Nile & Soba East (Al-Fayhaa, Al-Nasr Block 26, Souq 6, Um Dom, Soba Power Plant)
  addLand(205, 8,    150, 265, -0.02); // Al-Fayhaa + Al-Nasr Block 26 + Souq 6 + Um Dom
  addLand(368, 46,   146, 195, -0.02); // Soba East Power Plant
  addLand(288, 57,    24,  26, -0.05); // Soba Road corridor (cleanly recessed under abutting slabs)
  // B) Khartoum North / Bahri & Shambat (North of Souq 6, East of Blue/Main Nile)
  addLand(202, -260, 152, 276, -0.05);
  // C) Central & South Khartoum (Nile St, University, Souq, Museum, Al-Mugran, Africa St, Airport, Riyadh, Green Square)
  addLand(25,  -55,   82, 315, -0.02); // Nile St + Downtown + University + Souq + Museum
  addLand(-20, -231,  74,  76, -0.05); // Al-Mugran Peninsula & Burj Al-Fateh
  addLand(20,  218,  296, 236, -0.06); // Africa St + Khartoum Airport + Al-Riyadh + Green Square
  // D) Tuti Island (Center of the Confluence!)
  addLand(-134, -150, 62,  72, -0.02);
  // E) Old Omdurman & Omdurman North (West of White & Main Nile)
  addLand(-254, -150, 66,  76, -0.02); // Old Omdurman Plaza
  addLand(-310, -286, 178, 224, -0.05); // Omdurman North + Al-Thawra + Stadium

  // ==================== 3. FIVE DRIVEABLE NILE BRIDGES + UNLOCKABLE CHECKPOINT GATES ====================
  // 1) Al-Manshiya Bridge (East Nile <-> Khartoum, Z = 9)
  addBridge(100, 9, 86, 16.5);
  [-1, 1].forEach((s) => {
    [72, 100, 128].forEach((px) => {
      const py = new THREE.Mesh(new THREE.BoxGeometry(1.0, 9.5, 1.0), creamMat);
      py.position.set(px, 4.75, 9 + s * 8.1);
      scene.add(py);
    });
  });

  // 2) Mak Nimr Bridge (Bahri <-> Al-Mugran, Z = -219)
  addBridge(73, -219, 134, 17.5);
  [36, 73, 110].forEach((px) => {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.55, 6, 16, Math.PI), goldMat);
    arch.position.set(px, 0.8, -219); arch.rotation.y = Math.PI / 2;
    scene.add(arch);
  });
  animRefs.makNimrGate = makeGate(126, -219, 17.5, Math.PI / 2);

  // 3) Tuti Suspension Bridge (Nile St <-> Tuti Island, Z = -150)
  addBridge(-60, -150, 106, 16.5);
  [-86, -34].forEach((px) => {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 18, 1.4), creamMat); p1.position.set(px, 9, -158);
    const p2 = p1.clone(); p2.position.z = -142;
    const tb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 17.5), goldMat); tb.position.set(px, 16.5, -150);
    scene.add(p1, p2, tb);
  });
  animRefs.bridgeGate = makeGate(-10.5, -150, 16.0, Math.PI / 2, tex.signTuti);

  // 4) Old Omdurman Steel Truss Bridge (Tuti <-> Old Omdurman, Z = -150)
  addBridge(-193, -150, 78, 16.5);
  [-158.0, -142.0].forEach((bz) => {
    for (let tx = -222; tx <= -166; tx += 14) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.0, 0.55), steelMat);
      post.position.set(tx, 3.0, bz); scene.add(post);
    }
    const topB = new THREE.Mesh(new THREE.BoxGeometry(70, 0.5, 0.55), steelMat);
    topB.position.set(-193, 6.0, bz); scene.add(topB);
  });
  animRefs.omdGate = makeGate(-160.5, -150, 16.0, Math.PI / 2);

  // 5) Shambat Bridge (Bahri North <-> Omdurman North, Z = -339)
  addBridge(-51, -339, 386, 17.5);
  [-180, -90, 0, 80].forEach((px) => {
    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 16, 1.4), steelMat); pL.position.set(px, 8, -347.2);
    const pR = pL.clone(); pR.position.z = -330.8;
    const topB = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 17.8), goldMat); topB.position.set(px, 15.8, -339);
    scene.add(pL, pR, topB);
  });
  animRefs.shambatGate = makeGate(126, -339, 17.5, Math.PI / 2);

  // North Gate to Al-Mugran & Burj Al-Fateh (Z = -196.5)
  animRefs.mugranGate = makeGate(0, -196.5, 20.5, 0, tex.signBurjPlaza);

  // ==================== 4. V81 LAYERED ARTERIAL ROADS (ZERO SAND BLEED ON MOBILE!) ====================
  // Layer 1 (y = 0.05): Inner neighborhood & secondary streets
  addRoad(200, -28,  40,  10, 0.05, innerRoadMat);
  addRoad(200,  36,  40,  10, 0.05, innerRoadMat);
  addRoad(254, -26,  44,  10, 0.05, innerRoadMat);
  addRoad(254,  34,  44,  10, 0.05, innerRoadMat);
  addRoad(34,  -86,  12, 146, 0.05, innerRoadMat);
  addRoad(28,   61,  42,  14, 0.05, innerRoadMat);
  addRoad(-282, -292, 62, 14, 0.05, innerRoadMat); // Omdurman Stadium Access
  // Layer 2 (y = 0.09): Major North-South Arterials
  addRoad(228,   6,  16, 240, 0.09, roadMat); // Share'a 105 (Souq 6 <-> Al-Nasr Block 26 <-> Um Dom)
  addRoad(202, -250, 16, 290, 0.09, roadMat); // Khartoum North / Bahri Arterial
  addRoad(0,    20,  16, 466, 0.09, roadMat); // Unified Nile St + Africa St
  addRoad(-58, 178,  14, 118, 0.09, roadMat); // Al-Riyadh Street
  addRoad(-254, -265, 16, 245, 0.09, roadMat); // Old Omdurman -> Al-Thawra -> Shambat Bridge
  // Layer 3 (y = 0.13): Major East-West Arterials & Cross-Avenues
  addRoad(184,   9,  96,  16, 0.13, roadMat); // Share'a Al-Fayhaa – Al-Nasr
  addRoad(36,    9,  58,  16, 0.13, roadMat); // Al-Manshiya Western Approach
  addRoad(284,  57, 120,  14, 0.13, roadMat); // Soba East Highway
  addRoad(215, -112, 42,  14, 0.13, roadMat); // Bahri Souq 6 Connector
  addRoad(82,  206, 156,  20, 0.13, roadMat); // Unified Airport Boulevard & Tarmac Runway
  addRoad(-24, 240, 140,  14, 0.13, roadMat); // Obeid Khatim / Green Square Link

  // Crisp White Road Center Dashes (1 single InstancedMesh draw call for the whole city!)
  const dashes = [];
  for (let z = -190; z <= 232; z += 12) dashes.push([0, z, 0]);
  for (let z = -104; z <= 116; z += 12) dashes.push([228, z, 0]);
  for (let z = -384; z <= -118; z += 12) dashes.push([202, z, 0]);
  for (let z = -376; z <= -156; z += 12) dashes.push([-254, z, 0]);
  for (let x = 16; x <= 216; x += 12) dashes.push([x, 9, Math.PI / 2]);
  for (let x = 238; x <= 340; x += 12) dashes.push([x, 57, Math.PI / 2]);
  for (let x = 16; x <= 130; x += 12) dashes.push([x, -219, Math.PI / 2]);
  for (let x = -226; x <= 126; x += 14) dashes.push([x, -339, Math.PI / 2]);
  for (let x = -104; x <= -16; x += 12) dashes.push([x, -150, Math.PI / 2]);
  for (let x = -222; x <= -164; x += 12) dashes.push([x, -150, Math.PI / 2]);

  const dummy = new THREE.Object3D();
  const dashInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.36, 4.4), whiteLineMat, dashes.length);
  for (let i = 0; i < dashes.length; i++) {
    dummy.position.set(dashes[i][0], 0.175, dashes[i][1]);
    dummy.rotation.set(-Math.PI / 2, 0, dashes[i][2]);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dashInst.setMatrixAt(i, dummy.matrix);
  }
  dashInst.instanceMatrix.needsUpdate = true;
  scene.add(dashInst);

  // V69 Expanded Black-Yellow Khartoum Speed Bumps across Key Avenues (1 InstancedMesh draw call!)
  const bumpCoords = [
    [228, -32, 0], [228, 36, 0], [228, -62, 0],
    [182, 9, Math.PI / 2], [150, 9, Math.PI / 2],
    [0, 32, 0], [0, -76, 0], [0, -142, 0], [0, 128, 0],
    [72, 206, Math.PI / 2],
    [-254, -172, 0]
  ];
  const bumpMat = new THREE.MeshLambertMaterial({ map: tex.curbAlbedo, color: 0xfacc15 });
  const bumpInst = new THREE.InstancedMesh(new THREE.BoxGeometry(15.2, 0.065, 0.54), bumpMat, bumpCoords.length);
  bumpCoords.forEach(([bx, bz, ry], i) => {
    dummy.position.set(bx, 0.165, bz);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bumpInst.setMatrixAt(i, dummy.matrix);
  });
  bumpInst.instanceMatrix.needsUpdate = true;
  scene.add(bumpInst);
  if (physics.setSpeedBumps) physics.setSpeedBumps(bumpCoords);

  // ==================== 5. SECTOR 01: REAL AL-NASR BLOCK 26, SOUQ 6 & BASHAIR (MISSION 1) ====================
  // A) Al-Nasr Block 26 Mosque (West of Share'a 105: X = 204, Z = -10)
  {
    const mg = new THREE.Group();
    mg.position.set(200, 0, -10);
    const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 5.8, 14), creamMat);
    hall.position.y = 2.9; hall.castShadow = true; hall.receiveShadow = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.8, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), greenDomeMat);
    dome.position.y = 6.0;
    const min = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 16, 10), creamMat); min.position.set(10.5, 8, -7);
    const minCap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.8, 10), greenDomeMat); minCap.position.set(10.5, 17.4, -7);
    const sTex = makeArabicSignTexture('مسجد حي النصر الكبير', 'مربع 26 • شرق النيل', { bg: '#064e3b', border: '#fde047', w: 512, h: 128 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 1.7), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
    sign.rotation.y = Math.PI / 2; sign.position.set(9.4, 4.6, 0);
    mg.add(hall, dome, min, minCap, sign);
    scene.add(mg);
    physics.addBox(200, -10, 16.6, 14.6);
  }

  // B) Al-Nasr Football Pitch (دافوري مربع 26 — X = 254, Z = -48)
  {
    const pg = new THREE.Group();
    pg.position.set(164, 0, -46);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), new THREE.MeshLambertMaterial({ color: 0xcba678 }));
    pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0.03;
    pg.add(pitch);
    scene.add(pg);
  }

  // C) Bashair Fuel Station — Dedicated V71 Forecourt now built cleanly by RealisticDrivingManager at (206, 86)!

  // D) Souq 6 Haj Yousif Sign & Market Canopy (X = 228, Z = -76 — Mission 1 Fuel #1!)
  {
    const sTex = makeArabicSignTexture('سوق ستة الحاج يوسف', 'شرق النيل • طريق بحري', { bg: '#7c2d12', border: '#fde047', w: 512, h: 128 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 2.2), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
    sign.position.set(228, 6.2, -62);
    scene.add(sign);
  }

  // E) East Nile Hospital — Al-Fayhaa (X = 164, Z = -14)
  {
    const hg = new THREE.Group();
    hg.position.set(164, 0, -14);
    const b = new THREE.Mesh(new THREE.BoxGeometry(28, 9.5, 16), creamMat); b.position.y = 4.75;
    const sTex = makeArabicSignTexture('مستشفى شرق النيل التخصصي', 'شارع الفيحاء • الطوارئ 24 ساعة', { bg: '#0c4a6e', border: '#38bdf8', w: 512, h: 128 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 2.2), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
    sign.position.set(0, 8.2, 8.4);
    hg.add(b, sign);
    scene.add(hg);
    physics.addBox(164, -14, 28.5, 16.5);
  }

  // ==================== 6. CENTRAL KHARTOUM LANDMARKS (MISSIONS 2, 3, 4, 5, 14, 15) ====================
  // A) University of Khartoum — Faculty of Science (X = 35, Z = 61 — Mission 2!)
  {
    const ug = new THREE.Group();
    const uniMat = new THREE.MeshStandardMaterial({ map: tex.uniFacade, roughness: 0.8 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(10, 11, 52), uniMat); back.position.set(57, 5.5, 61);
    const nWing = new THREE.Mesh(new THREE.BoxGeometry(40, 9.5, 8), uniMat); nWing.position.set(35, 4.75, 30);
    const sWing = new THREE.Mesh(new THREE.BoxGeometry(40, 9.5, 8), uniMat); sWing.position.set(35, 4.75, 92);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 2.2), new THREE.MeshBasicMaterial({ map: tex.signUniversity, side: THREE.DoubleSide }));
    sign.rotation.y = -Math.PI / 2; sign.position.set(14.5, 5.5, 61);
    ug.add(back, nWing, sWing, sign);
    scene.add(ug);
    physics.addBox(57, 61, 10.5, 52.5);
    physics.addBox(35, 30, 40.5, 8.5);
    physics.addBox(35, 92, 40.5, 8.5);
  }

  // B) National Museum & Kushite Obelisk (X = 36, Z = -170 — Missions 3 & 4!)
  {
    const mg = new THREE.Group();
    const hall = new THREE.Mesh(new THREE.BoxGeometry(12, 8.5, 36), creamMat); hall.position.set(50, 4.25, -170);
    const obBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.4, 3.8), new THREE.MeshStandardMaterial({ map: tex.kushStone, roughness: 0.78 }));
    obBase.position.set(36, 0.7, -170);
    const obShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.25, 12.5, 4), new THREE.MeshStandardMaterial({ map: tex.kushStone, roughness: 0.75 }));
    obShaft.position.set(36, 7.6, -170);
    const obCap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.8, 4), goldMat);
    obCap.position.set(36, 14.7, -170);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 2.0), new THREE.MeshBasicMaterial({ map: tex.signMuseum, side: THREE.DoubleSide }));
    sign.rotation.y = -Math.PI / 2; sign.position.set(14.5, 5.2, -170);
    mg.add(hall, obBase, obShaft, obCap, sign);
    scene.add(mg);
    physics.addBox(50, -170, 12.5, 36.5);
    physics.addBox(36, -170, 4.2, 4.2);
  }

  // C) Al-Mugran Plaza, Burj Al-Fateh & Final Closing Terminal (Missions 5, 14 & 15!)
  {
    const burjMat = new THREE.MeshStandardMaterial({
      map: tex.burjAlbedo, emissiveMap: tex.burjEmissive, emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 0.85,
      roughness: 0.18, metalness: 0.85
    });
    const burj = new THREE.Group();
    burj.position.set(-34, 0, -256);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 11.5, 58, 16), burjMat);
    tower.position.y = 29; tower.scale.set(1.25, 1, 0.72);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.9, 14, 8), goldMat);
    spire.position.y = 65;
    burj.add(tower, spire);
    scene.add(burj);
    physics.addBox(-34, -256, 24, 16);

    // Rift in the sky above Burj Al-Fateh
    const riftGroup = new THREE.Group();
    riftGroup.position.set(-34, 82, -256);
    const riftCore = new THREE.Mesh(
      new THREE.TorusGeometry(14, 1.4, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.78 })
    );
    riftCore.rotation.x = Math.PI / 2;
    riftGroup.add(riftCore);
    addGlowSprite(riftGroup, tex.glowRed, 48, 0, 0, 0);
    scene.add(riftGroup);
    animRefs.riftGroup = riftGroup;

    animRefs.mugranTerminal = makeTerminal('mugran_terminal', -20, -222, 'إطلاق نبضة إغلاق الصدع (المقرن)', 0x38bdf8, tex.glowCyan);
  }

  // ==================== 7. TUTI ISLAND & OLD OMDURMAN (MISSIONS 6, 7, 8) ====================
  const tutiB = buildBeacon('beacon', -138, -132, 'تفعيل محطة إرسال جزيرة توتي');
  animRefs.beacon = tutiB.beacon;
  animRefs.skyBeam = tutiB.skyBeam;

  // Old Omdurman Gate & Market Stalls + Western Beacon (-274, -150)
  [[-246, -126], [-246, -174], [-264, -132], [-264, -168]].forEach(([sx, sz]) => {
    const stall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 4.4), clayMat);
    stall.position.set(sx, 1.6, sz);
    scene.add(stall);
    physics.addBox(sx, sz, 5.4, 4.6);
  });
  const omdSign = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 2.2), new THREE.MeshBasicMaterial({ map: tex.signOmdurman, side: THREE.DoubleSide }));
  omdSign.rotation.y = Math.PI / 2; omdSign.position.set(-228, 6.2, -150);
  scene.add(omdSign);
  const omdB = buildBeacon('omd_beacon', -274, -150, 'تفعيل منارة أم درمان القديمة');
  animRefs.omdBeacon = omdB.beacon;
  animRefs.omdSkyBeam = omdB.skyBeam;

  // ==================== 8. SOUTH KHARTOUM: AIRPORT & GREEN SQUARE (MISSIONS 9 & 12) ====================
  // A) Khartoum International Airport — Runway, Cargo Jet & Radar Tower (Mission 9!)
  {
    // Runway cleanly merged with Airport Blvd at y=0.085 (zero Z-fighting!)
    const towerGrp = new THREE.Group();
    towerGrp.position.set(132, 0, 166);
    const tShaft = new THREE.Mesh(new THREE.BoxGeometry(8, 22, 8), creamMat); tShaft.position.y = 11;
    const tDeck = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 5.2, 4.4, 8), glassBlueMat); tDeck.position.y = 24;
    const radarDish = new THREE.Group(); radarDish.position.y = 28;
    radarDish.add(new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.1, 0.6), goldMat));
    towerGrp.add(tShaft, tDeck, radarDish);
    addGlowSprite(towerGrp, tex.glowRed, 8, 0, 29.5, 0);
    scene.add(towerGrp);
    physics.addBox(132, 166, 9, 9);
    animRefs.airportRadarDish = radarDish;
    animRefs.airportRadar = makeTerminal('airport_radar', 120, 174, 'تفعيل رادار برج مراقبة مطار الخرطوم', 0x38bdf8, tex.glowCyan);

    // Parked Cargo Jet on Tarmac
    const jet = new THREE.Group();
    jet.position.set(84, 0, 174); jet.rotation.y = Math.PI / 2;
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.1, 32, 10), creamMat); fus.rotation.x = Math.PI / 2; fus.position.y = 3.8;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(30, 0.5, 5.5), steelMat); wings.position.set(0, 3.2, 2);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.0, 4.8), greenDomeMat); tail.position.set(0, 7.8, -13.5);
    jet.add(fus, wings, tail);
    scene.add(jet);
    physics.addBox(84, 174, 32, 10);
  }

  // B) Green Square (الساحة الخضراء — Mission 12!)
  {
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(34, 24), grassMat);
    plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.03, 284);
    scene.add(plaza);
    const arch = new THREE.Group(); arch.position.set(0, 0, 314);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 3.2), creamMat); p1.position.set(-14, 8, 0);
    const p2 = p1.clone(); p2.position.x = 14;
    const top = new THREE.Mesh(new THREE.BoxGeometry(33, 2.6, 3.6), goldMat); top.position.set(0, 16.5, 0);
    arch.add(p1, p2, top);
    scene.add(arch);
    physics.addBox(-14, 314, 3.6, 3.6);
    physics.addBox(14, 314, 3.6, 3.6);
    const sahaB = buildBeacon('saha_beacon', 0, 284, 'تفعيل منارة إجلاء الساحة الخضراء');
    animRefs.sahaBeacon = sahaB.beacon;
    animRefs.sahaSkyBeam = sahaB.skyBeam;
  }

  // ==================== 9. SOBA EAST, BAHRI INDUSTRIAL & OMDURMAN STADIUM (MISSIONS 10, 11, 13) ====================
  // A) Soba East Power Plant (Mission 10!)
  [[352, 6], [386, 6]].forEach(([tx, tz]) => {
    const turb = new THREE.Group(); turb.position.set(tx, 0, tz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7.0, 18, 12), steelMat); body.position.y = 9;
    const coil = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.5, 8, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    coil.rotation.x = Math.PI / 2; coil.position.y = 14;
    turb.add(body, coil);
    addGlowSprite(turb, tex.glowCyan, 12, 0, 19, 0);
    scene.add(turb);
    physics.addBox(tx, tz, 13, 13);
  });
  animRefs.sobaConsole = makeTerminal('soba_console', 369, 24, 'تشغيل توربينات محطة كهرباء سوبا شرق', 0x38bdf8, tex.glowCyan);

  // B) Khartoum North / Bahri Kober Industrial Area (Mission 11!)
  [[174, -172], [232, -172], [174, -212], [232, -212]].forEach(([wx, wz]) => {
    const wh = new THREE.Mesh(new THREE.BoxGeometry(22, 8.5, 16), steelMat);
    wh.position.set(wx, 4.25, wz);
    scene.add(wh);
    physics.addBox(wx, wz, 22.5, 16.5);
  });
  animRefs.bahriCore = makeTerminal('bahri_core', 202, -190, 'استرجاع نواة الاستقرار الكوشية (مصنع كوبر)', 0xf59e0b, tex.glowGold);

  // C) Omdurman Stadium (إستاد أم درمان — Mission 13!)
  {
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(66, 46), grassMat);
    pitch.rotation.x = -Math.PI / 2; pitch.position.set(-308, 0.04, -292);
    scene.add(pitch);
    const standN = new THREE.Mesh(new THREE.BoxGeometry(72, 9.5, 8), creamMat); standN.position.set(-308, 4.75, -322);
    const standS = new THREE.Mesh(new THREE.BoxGeometry(72, 9.5, 8), creamMat); standS.position.set(-308, 4.75, -262);
    const standW = new THREE.Mesh(new THREE.BoxGeometry(8, 9.5, 54), creamMat); standW.position.set(-348, 4.75, -292);
    scene.add(standN, standS, standW);
    physics.addBox(-308, -322, 72.5, 8.5);
    physics.addBox(-308, -262, 72.5, 8.5);
    physics.addBox(-348, -292, 8.5, 54.5);
    [[-342, -324], [-274, -324], [-342, -260], [-274, -260]].forEach(([fx, fz]) => {
      const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 24, 6), steelMat);
      ft.position.set(fx, 12, fz); scene.add(ft);
      const b = addGlowSprite(scene, tex.glowGold, 14, fx, 24.5, fz);
      animRefs.allLamps.push({ bulb: b });
    });
    const stadB = buildBeacon('stadium_beacon', -308, -292, 'تفعيل الرنّان الشمالي — إستاد أم درمان');
    animRefs.stadiumBeacon = stadB.beacon;
    animRefs.stadiumSkyBeam = stadB.skyBeam;
  }

  // ==================== 10. INSTANCED SUDANESE HOUSES & BUILDINGS ACROSS DISTRICTS (3 DRAW CALLS TOTAL!) ====================
  const bldgPlots = [
    // Al-Nasr Block 26 Planned Sudanese Courtyard Houses (100% clear of Share'a 105, Soba Hwy & Internal Lanes!)
    [256, -84, 22, 18, 4.2, 0xe8d9c5], [256, -48, 22, 16, 7.2, 0xf2ebe1],
    [256,  84, 22, 18, 4.2, 0xdcc3a1], [256, 108, 22, 16, 7.2, 0xf7f2ea],
    [200, -52, 20, 16, 4.2, 0xe4ddd3], [200, -82, 20, 16, 7.2, 0xf2ebe1],
    [200,  58, 18, 16, 4.2, 0xd8b496], [256, -106, 20, 16, 4.5, 0xe8d9c5],
    // Al-Fayhaa Residential & Commercial (South of Share'a Al-Fayhaa Z=9)
    [164,  34, 22, 14, 7.5, 0xf2ebe1], [142,  34, 16, 14, 4.5, 0xdcc3a1],
    // Souq Al-Arabi & Central Khartoum Blocks (Cleanly flanking West X=18 & East X=50 of Inner St X=34!)
    [18,  -68, 11, 14, 11.0, 0xe2e8f0], [50,  -68, 12, 14, 13.5, 0xd8d0c5],
    [18, -104, 11, 14, 10.5, 0xf1f5f9], [50, -104, 12, 14, 14.0, 0xe8d9c5],
    [18,  -14, 11, 14, 12.0, 0xf8fafc], [50,  -14, 12, 14, 16.0, 0xcbd5e1],
    // Al-Riyadh Modern Villas (Flanking Riyadh Street X=-58)
    [-34, 152, 18, 16, 7.5, 0xf8fafc], [-86, 152, 18, 16, 7.5, 0xe8d9c5],
    [-34, 196, 18, 16, 7.5, 0xf2ebe1], [-86, 196, 18, 16, 7.5, 0xdcc3a1],
    // Bahri & Shambat Buildings (Flanking Bahri Maouna Ave X=202)
    [170, -268, 20, 18, 8.0, 0xe8d9c5], [234, -268, 20, 18, 8.0, 0xf2ebe1],
    [170, -312, 20, 18, 7.2, 0xdcc3a1], [234, -312, 20, 18, 9.0, 0xe2e8f0],
    // Omdurman Al-Thawra Traditional Houses (Flanking Omdurman North Ave X=-254)
    [-286, -214, 18, 16, 4.2, 0xd8b496], [-324, -214, 18, 16, 4.2, 0xdcc3a1],
    [-286, -356, 18, 16, 4.2, 0xe8d9c5], [-324, -356, 18, 16, 4.2, 0xd8b496]
  ];
  const bldgMat = isMobile
    ? new THREE.MeshLambertMaterial({ map: tex.bldg1Albedo, emissiveMap: tex.bldg1Emissive, emissive: new THREE.Color(0xffd27d), emissiveIntensity: 0.0 })
    : new THREE.MeshStandardMaterial({ map: tex.bldg1Albedo, emissiveMap: tex.bldg1Emissive, emissive: new THREE.Color(0xffd27d), emissiveIntensity: 0.0, roughness: 0.82 });
  animRefs.bldgMat = bldgMat;
  const bInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bldgMat, bldgPlots.length);
  const tmpCol = new THREE.Color();
  bldgPlots.forEach(([bx, bz, bw, bd, bh, hex], i) => {
    dummy.position.set(bx, bh * 0.5, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(bw, bh, bd);
    dummy.updateMatrix();
    bInst.setMatrixAt(i, dummy.matrix);
    bInst.setColorAt(i, tmpCol.setHex(hex));
    physics.addBox(bx, bz, bw + 0.3, bd + 0.3);
  });
  bInst.instanceMatrix.needsUpdate = true;
  if (bInst.instanceColor) bInst.instanceColor.needsUpdate = true;
  bInst.receiveShadow = true;
  scene.add(bInst);
  animRefs.worldHitMeshes.push(bInst);

  // ==================== 11. INSTANCED NEEM TREES & STREETLAMPS ACROSS GREATER KHARTOUM ====================
  const treeSpots = [
    [217, -28], [217, 24], [217, 62], [239, 32], [239, -36], [178, 22], [150, 22],
    [-11, -120], [-11, -60], [-11, 0], [-11, 60], [-11, 120], [11, 120],
    [-28, 260], [28, 260], [-28, 306], [28, 306], [-122, -138], [-122, -162],
    [190, -142], [190, -242], [-242, -210], [-242, -270], [336, 44], [398, 44]
  ];
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 3.4, 6), new THREE.MeshLambertMaterial({ color: 0x5c4033 }), treeSpots.length);
  const canopyInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.4, 1), grassMat, treeSpots.length);
  treeSpots.forEach(([tx, tz], i) => {
    dummy.position.set(tx, 1.7, tz); dummy.rotation.set(0, i, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 4.1, tz); dummy.scale.set(1.1, 0.85, 1.1); dummy.updateMatrix();
    canopyInst.setMatrixAt(i, dummy.matrix);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  scene.add(trunkInst, canopyInst);

  const lampCoords = [
    [218, -80], [218, -20], [218, 30], [218, 80], [164, 18], [100, 18],
    [-10, -170], [-10, -110], [-10, -50], [-10, 10], [-10, 70], [-10, 140], [-10, 210],
    [0, 260], [100, 190], [202, -150], [202, -240], [202, -320],
    [-134, -140], [-254, -140], [-254, -240], [-254, -320], [350, 46]
  ];
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.14, 7.6, 6), steelMat, lampCoords.length);
  const poolInst = new THREE.InstancedMesh(
    new THREE.CircleGeometry(6.8, 12),
    new THREE.MeshBasicMaterial({ map: tex.glowGold, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
    lampCoords.length
  );
  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 3.8, lz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, 0.122, lz); dummy.rotation.set(-Math.PI / 2, 0, 0); dummy.updateMatrix();
    poolInst.setMatrixAt(i, dummy.matrix);
    const bulb = addGlowSprite(scene, tex.glowGold, 4.8, lx, 7.6, lz);
    animRefs.allLamps.push({ bulb });
  });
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
    const r = 560;
    starPos[i * 3] = Math.cos(th) * Math.sin(ph) * r;
    starPos[i * 3 + 1] = Math.cos(ph) * r + 35;
    starPos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xf8fafc, size: 1.6, transparent: true, opacity: 0.85 }));
  stars.visible = false;
  scene.add(stars);
  animRefs.starsPoints = stars;

  return animRefs;
}

export function updateWorldAmbience(animRefs, elapsed, isNight = true, weather = null, scene = null) {
  if (animRefs.airportRadarDish) animRefs.airportRadarDish.rotation.y = elapsed * 1.15;
  if (animRefs.nileUniforms) {
    animRefs.nileUniforms.uTime.value = elapsed;
    if (weather) {
      animRefs.nileUniforms.uSunDir.value.copy(weather.getSunDirection());
      animRefs.nileUniforms.uSunColor.value.setHex(isNight ? 0xffb84d : 0xfff1cc);
      animRefs.nileUniforms.uSkyColor.value.setHex(isNight ? 0x101c34 : 0x628fb8);
      animRefs.nileUniforms.uDeepColor.value.setHex(isNight ? 0x040c18 : 0x103248);
    }
    if (scene && scene.fog) {
      animRefs.nileUniforms.uFogColor.value.copy(scene.fog.color);
      animRefs.nileUniforms.uFogDensity.value = scene.fog.density;
    }
  }
  if (animRefs.nileNormal) {
    animRefs.nileNormal.offset.y = elapsed * 0.032;
    animRefs.nileNormal.offset.x = Math.sin(elapsed * 0.35) * 0.03;
  }
  if (animRefs.starsPoints) animRefs.starsPoints.visible = isNight;
  if (animRefs.riftGroup) {
    animRefs.riftGroup.visible = isNight;
    if (isNight) animRefs.riftGroup.scale.y = 1 + Math.sin(elapsed * 2.4) * 0.1;
  }
  if (animRefs.waypointBeam && animRefs.waypointBeam.visible) {
    animRefs.waypointBeam.rotation.y = elapsed * 1.4;
    animRefs.waypointBeam.material.opacity = 0.18 + Math.sin(elapsed * 4) * 0.08;
  }
  if (animRefs._lastNight !== isNight) {
    animRefs._lastNight = isNight;
    if (animRefs.poolInst) animRefs.poolInst.visible = isNight;
    if (animRefs.bldgMat) animRefs.bldgMat.emissiveIntensity = isNight ? 0.92 : 0.0;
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

import { createNileWaterMaterial } from './graphics.js';
import * as THREE from 'three';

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

export function loadAllTextures() {
  const loader = new THREE.TextureLoader();
  return {
    asphaltAlbedo: loadTex(loader, '/textures/asphalt_albedo.jpg', { repeatX: 1, repeatY: 26, srgb: true }),
    asphaltNormal: loadTex(loader, '/textures/asphalt_normal.png', { repeatX: 1, repeatY: 26, srgb: false }),
    asphaltRough:  loadTex(loader, '/textures/asphalt_roughness.jpg', { repeatX: 1, repeatY: 26, srgb: false }),
    bridgeAlbedo:  loadTex(loader, '/textures/asphalt_albedo.jpg', { repeatX: 1, repeatY: 12, srgb: true }),
    sandGround:    loadTex(loader, '/textures/sand_ground.jpg', { repeatX: 6, repeatY: 6, srgb: true }),
    kushStone:     loadTex(loader, '/textures/kush_stone.jpg', { repeatX: 1, repeatY: 3, srgb: true }),
    curbAlbedo:    loadTex(loader, '/textures/curb_albedo.jpg', { repeatX: 48, repeatY: 1, srgb: true }),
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
    burjAlbedo:    loadTex(loader, '/textures/burj_albedo.jpg', { repeatX: 3, repeatY: 4, srgb: true }),
    burjEmissive:  loadTex(loader, '/textures/burj_emissive.jpg', { repeatX: 3, repeatY: 4, srgb: true }),
    nileNormal:    loadTex(loader, '/textures/nile_normal.png', { repeatX: 24, repeatY: 32, srgb: false }),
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
    bulletHole:    loadTex(loader, '/textures/bullet_hole.png', { srgb: true })
  };
}

export function applyKhartoumEnvironment(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x091022);

  const riftStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 6),
    new THREE.MeshBasicMaterial({ color: 0xffb84d, side: THREE.DoubleSide })
  );
  riftStrip.position.set(-10, 14, -22);
  riftStrip.lookAt(0, 0, 0);
  envScene.add(riftStrip);

  const moonFill = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 12), new THREE.MeshBasicMaterial({ color: 0x3b5998 }));
  moonFill.position.set(16, 20, 14);
  envScene.add(moonFill);

  const lampMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  [[-12, 4, -8], [12, 4, -8], [-12, 4, 8], [12, 4, 8]].forEach(([x, y, z]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 8), lampMat);
    s.position.set(x, y, z);
    envScene.add(s);
  });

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

export function buildKhartoumWorld(scene, physics, tex) {
  const animRefs = {
    riftGroup: null,
    dustPoints: null,
    nileNormal: tex.nileNormal,
    nileUniforms: null,
    worldHitMeshes: [],
    starsPoints: null,
    allLamps: [],
    flickerLamps: [],
    bridgeGate: null,
    waypointBeam: null,
    beacon: null,
    skyBeam: null
  };

  // ==================== 1. STARS & GOLDEN DIMENSIONAL RIFT OVER BURJ AL-FATEH ====================
  const starGeo = new THREE.BufferGeometry();
  const starArr = new Float32Array(1100 * 3);
  for (let i = 0; i < 1100; i++) {
    starArr[i * 3] = -60 + (Math.random() - 0.5) * 560;
    starArr[i * 3 + 1] = 30 + Math.random() * 165;
    starArr[i * 3 + 2] = -90 + (Math.random() - 0.5) * 560;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starArr, 3));
  const starsPts = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffebd0, size: 0.9, transparent: true, opacity: 0.85 }));
  scene.add(starsPts);
  animRefs.starsPoints = starsPts;

  // Positioned prominently over Burj Al-Fateh visible from Nile St, Bridge, AND Tuti Island!
  const rift = new THREE.Group();
  rift.position.set(-72, 72, -248);
  const coreTear = new THREE.Mesh(new THREE.PlaneGeometry(88, 2.8), new THREE.MeshBasicMaterial({ color: 0xfff9e2 }));
  coreTear.rotation.z = 0.2;
  rift.add(coreTear);
  addGlowSprite(rift, tex.glowGold, 130, 0, 0, -1);
  addGlowSprite(rift, tex.glowGold, 72, -30, -6, -1);
  addGlowSprite(rift, tex.glowGold, 72, 30, 6, -1);
  scene.add(rift);
  animRefs.riftGroup = rift;

  // ==================== 2. DISTRICT A: EXPANDED NILE STREET (x: -12..12, z: 22..-198) ====================
  const roadMat = new THREE.MeshStandardMaterial({
    map: tex.asphaltAlbedo,
    normalMap: tex.asphaltNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: tex.asphaltRough,
    roughness: 1.0,
    metalness: 0.28,
    envMapIntensity: 1.4
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(16, 232), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -88);
  road.receiveShadow = true;
  scene.add(road);
  animRefs.worldHitMeshes.push(road);

  const walkMat = new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.86 });
  const curbMat = new THREE.MeshStandardMaterial({ map: tex.curbAlbedo, roughness: 0.72 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x303440, roughness: 0.88 });

  // Corniche Sidewalk & Wall split into 2 segments to leave clean 16m opening for Tuti Bridge at z: -158..-142!
  const addCornicheSegment = (zStart, zEnd) => {
    const len = Math.abs(zEnd - zStart);
    const cz = (zStart + zEnd) * 0.5;
    const walk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, len), walkMat);
    walk.position.set(-10.2, 0.12, cz);
    walk.receiveShadow = true;
    scene.add(walk);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, len), curbMat);
    curb.position.set(-7.6, 0.13, cz);
    scene.add(curb);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.05, len), wallMat);
    wall.position.set(-12.6, 0.55, cz);
    scene.add(wall);
  };
  addCornicheSegment(24, -141);
  addCornicheSegment(-159, -204);

  // ==================== 3. SHIMMERING FROZEN NILE RIVER (Surrounding Bridge & Tuti Island!) ====================
  const nileWater = createNileWaterMaterial();
  animRefs.nileUniforms = nileWater.uniforms;
  const nile = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 480),
    nileWater.material
  );
  nile.rotation.x = -Math.PI / 2;
  nile.position.set(-150, -1.25, -110);
  scene.add(nile);

  // ==================== 4. DISTRICT B: EXPANDED SOUQ AL-ARABI PLAZA (x: 10..53, z: -50..-122) ====================
  const souqFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 78),
    new THREE.MeshStandardMaterial({ map: tex.asphaltAlbedo, normalMap: tex.asphaltNormal, roughness: 0.8, metalness: 0.12 })
  );
  souqFloor.rotation.x = -Math.PI / 2;
  souqFloor.position.set(31, 0.02, -86);
  souqFloor.receiveShadow = true;
  scene.add(souqFloor);

  // ==================== 5. DISTRICT C: NATIONAL MUSEUM COURTYARD & KUSHITE OBELISK (x: 10..48, z: -142..-196) ====================
  const museumFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 60),
    new THREE.MeshStandardMaterial({ map: tex.sandGround, roughness: 0.88, metalness: 0.05 })
  );
  museumFloor.rotation.x = -Math.PI / 2;
  museumFloor.position.set(29, 0.03, -169);
  museumFloor.receiveShadow = true;
  scene.add(museumFloor);

  const kushMat = new THREE.MeshStandardMaterial({ map: tex.kushStone, roughness: 0.78, metalness: 0.08 });
  // Ancient Kushite Obelisk Monument (مسلة كوش في ساحة المتحف)
  const obelisk = new THREE.Group();
  obelisk.position.set(36, 0, -170);
  const obBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 4.2), kushMat); obBase.position.y = 0.7;
  const obShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.25, 13.5, 4), kushMat); obShaft.position.y = 8.1; obShaft.rotation.y = Math.PI / 4;
  const obTip = new THREE.Mesh(new THREE.ConeGeometry(0.92, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0xf5b942, metalness: 0.85, roughness: 0.25 }));
  obTip.position.y = 15.9; obTip.rotation.y = Math.PI / 4;
  obelisk.add(obBase, obShaft, obTip);
  addGlowSprite(obelisk, tex.glowGold, 8.5, 0, 16.5, 0);
  scene.add(obelisk);
  physics.addBox(36, -170, 4.2, 4.2);

  // 4 Ancient Sandstone Columns framing the Museum Courtyard
  [[20, -152], [20, -186], [42, -152], [42, -186]].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 8.5, 10), kushMat);
    col.position.set(cx, 4.25, cz);
    scene.add(col);
    physics.addBox(cx, cz, 1.6, 1.6);
  });

  // National Museum Signboard at entrance
  const musSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.2), new THREE.MeshBasicMaterial({ map: tex.signMuseum }));
  musSign.rotation.y = -Math.PI / 2;
  musSign.position.set(12.2, 5.2, -169);
  scene.add(musSign);

  // ==================== 6. DISTRICT D: DRIVEABLE TUTI SUSPENSION BRIDGE & TUTI ISLAND ====================
  // Wide Driveable Bridge Road Deck spanning x: -12 to -108 at z: -150
  const bridgeMat = new THREE.MeshStandardMaterial({ map: tex.bridgeAlbedo, roughness: 0.55, metalness: 0.22 });
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(102, 0.4, 16.6), bridgeMat);
  bridgeDeck.position.set(-60, -0.19, -150);
  bridgeDeck.receiveShadow = true;
  scene.add(bridgeDeck);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x454e5e, roughness: 0.42, metalness: 0.72 });
  const glowCableMat = new THREE.MeshBasicMaterial({ color: 0xffbc4c });

  // Bridge Guardrails (North & South edges of Tuti Bridge)
  [-158.2, -141.8].forEach((bz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(100, 1.25, 0.55), steelMat);
    rail.position.set(-60, 0.65, bz);
    scene.add(rail);
  });

  // Twin Suspension Pylons + Real Parabolic Glowing Cables across the Nile!
  [-38, -82].forEach((px) => {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 29, 2.0), steelMat); p1.position.set(px, 14.5, -158.4);
    const p2 = p1.clone(); p2.position.z = -141.6;
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 18.4), steelMat); bar1.position.set(px, 27, -150);
    const bar2 = bar1.clone(); bar2.position.y = 17.5;
    scene.add(p1, p2, bar1, bar2);
    addGlowSprite(scene, tex.glowGold, 9.5, px, 29.5, -150);
  });

  [-158.4, -141.6].forEach((cz) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const x = -108 + (i / 24) * 96;
      let y;
      if (x < -82) y = 3.5 + Math.pow((x + 108) / 26, 1.7) * 24;
      else if (x > -38) y = 3.5 + Math.pow((-12 - x) / 26, 1.7) * 24;
      else y = 7.5 + Math.pow((x + 60) / 22, 2) * 20;
      pts.push(new THREE.Vector3(x, y, cz));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.25, 6, false), glowCableMat));
  });

  // Unlockable Checkpoint Laser Gate at Tuti Bridge Entrance (x = -12.2, z = -150)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(-12.2, 0, -150);
  const gPost1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.6, 0.8), steelMat); gPost1.position.set(0, 2.3, -7.8);
  const gPost2 = gPost1.clone(); gPost2.position.z = 7.8;
  const gBarrier = new THREE.Mesh(
    new THREE.PlaneGeometry(15.2, 3.6),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  gBarrier.rotation.y = Math.PI / 2;
  gBarrier.position.set(0, 2.1, 0);
  const gSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.7), new THREE.MeshBasicMaterial({ map: tex.signTuti }));
  gSign.rotation.y = Math.PI / 2;
  gSign.position.set(0.5, 4.6, 0);
  gateGroup.add(gPost1, gPost2, gBarrier, gSign);
  scene.add(gateGroup);
  animRefs.bridgeGate = gateGroup;

  // TUTI ISLAND PLAZA ARENA (x: -162..-108, z: -184..-116)
  const tutiGround = new THREE.Mesh(
    new THREE.BoxGeometry(58, 1.6, 74),
    new THREE.MeshStandardMaterial({ map: tex.sandGround, roughness: 0.9, metalness: 0.04 })
  );
  tutiGround.position.set(-136, -0.82, -150);
  tutiGround.receiveShadow = true;
  scene.add(tutiGround);

  // Tuti Island Perimeter Stone Wall & Welcome Arch Sign
  const tutiSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.2), new THREE.MeshBasicMaterial({ map: tex.signTutiIsl }));
  tutiSign.rotation.y = Math.PI / 2;
  tutiSign.position.set(-108.5, 5.2, -150);
  scene.add(tutiSign);

  // Low tactical cover walls on Tuti Island for the Siege & Boss Battle
  [[-124, -134], [-124, -166], [-146, -138], [-146, -162]].forEach(([bx, bz]) => {
    const cover = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.3, 1.0), wallMat);
    cover.position.set(bx, 0.65, bz);
    scene.add(cover);
    physics.addBox(bx, bz, 3.6, 1.1);
  });

  // ==================== 7. ICONIC BURJ AL-FATEH (Visible Across the Nile!) ====================
  const burj = new THREE.Group();
  burj.position.set(-72, 0, -248);
  const burjBody = new THREE.Mesh(
    new THREE.SphereGeometry(17.5, 28, 22),
    new THREE.MeshStandardMaterial({
      map: tex.burjAlbedo,
      emissiveMap: tex.burjEmissive,
      emissive: new THREE.Color(0xffbe4d),
      emissiveIntensity: 1.15,
      roughness: 0.14,
      metalness: 0.9,
      envMapIntensity: 1.6
    })
  );
  burjBody.scale.set(1.06, 3.3, 0.56);
  burjBody.position.y = 35;
  burj.add(burjBody);

  const ribMat = new THREE.MeshBasicMaterial({ color: 0xffc452 });
  for (let y = 12; y <= 76; y += 7.5) {
    const rf = Math.sin(((y + 10) / 104) * Math.PI);
    if (rf < 0.2) continue;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(17.8 * rf, 0.28, 8, 28), ribMat);
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(1.06, 0.56, 1);
    ring.position.y = y;
    burj.add(ring);
  }
  addGlowSprite(burj, tex.glowGold, 26, 0, 92, 0);
  scene.add(burj);

  // ==================== 8. KHARTOUM ARCHITECTURE & SOUQ STALLS ====================
  const bMat1 = new THREE.MeshStandardMaterial({
    map: tex.bldg1Albedo, normalMap: tex.bldgNormal, normalScale: new THREE.Vector2(0.7, 0.7),
    emissiveMap: tex.bldg1Emissive, emissive: new THREE.Color(0xffbe55), emissiveIntensity: 0.9, roughness: 0.85
  });
  const bMat2 = new THREE.MeshStandardMaterial({
    map: tex.bldg2Albedo, normalMap: tex.bldgNormal, normalScale: new THREE.Vector2(0.7, 0.7),
    emissiveMap: tex.bldg2Emissive, emissive: new THREE.Color(0xffbe55), emissiveIntensity: 0.9, roughness: 0.85
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.88 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });

  const signTextures = [tex.signBaqala, tex.signMugran, tex.signSouq, tex.signPharmacy];
  const bldgSlots = [
    // East Side of South Nile Street
    [17.5, -12, 10, 18, 1, 0],
    [17.5, -36, 10, 22, 0, 2],
    // Souq Al-Arabi Outer Walls (x: 10..53, z: -50..-122)
    [35, -45, 38, 10, 1, -1],
    [57, -86, 10, 82, 0, -1],
    [34, -132, 43, 18, 1, 3], // Divides Souq (-122) from Museum (-142) — West face flush at x=12.5!
    // National Museum Outer Walls (x: 10..48, z: -142..-196)
    [53, -170, 10, 62, 0, -1],
    [30, -201, 44, 10, 1, -1]
  ];

  bldgSlots.forEach(([x, z, w, d, mIdx, signIdx], idx) => {
    const h = 12 + (idx % 3) * 4;
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mIdx === 0 ? bMat1 : bMat2);
    mesh.position.y = h * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grp.add(mesh);

    animRefs.worldHitMeshes.push(mesh);
    if (x < 25) {
      const acMat = new THREE.MeshStandardMaterial({ color: 0x8b909a, roughness: 0.65, metalness: 0.35 });
      const fanMat = new THREE.MeshBasicMaterial({ color: 0x16181e });
      for (let by = 5.0; by < h - 1.5; by += 4.2) {
        const balc = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, d * 0.7), trimMat);
        balc.position.set(-w * 0.5 - 0.5, by, 0);
        balc.castShadow = true;
        grp.add(balc);
        // 3D External Split-AC Condenser Box on Khartoum facade
        const ac = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.78), acMat);
        ac.position.set(-w * 0.5 - 0.22, by + 1.15, (idx % 2 === 0 ? 3.8 : -3.8));
        const fan = new THREE.Mesh(new THREE.CircleGeometry(0.2, 8), fanMat);
        fan.rotation.y = -Math.PI / 2;
        fan.position.set(-w * 0.5 - 0.44, by + 1.15, (idx % 2 === 0 ? 3.8 : -3.8));
        grp.add(ac, fan);
      }
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 1.9, 10), tankMat);
      tank.position.set(-2.2, h + 0.95, -2.5);
      grp.add(tank);
    }

    if (signIdx >= 0 && signTextures[signIdx]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.0), new THREE.MeshBasicMaterial({ map: signTextures[signIdx] }));
      sign.rotation.y = -Math.PI / 2;
      sign.position.set(-w * 0.5 - 0.14, 3.85, 0);
      grp.add(sign);
    }
    scene.add(grp);
    physics.addBox(x, z, w + 0.5, d);
  });

  // Souq Al-Arabi Central Bazaar Kiosks (Great gunfight alleys!)
  [[28, -72], [38, -100]].forEach(([kx, kz]) => {
    const k = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.6, 7.2), bMat2);
    k.position.set(kx, 1.8, kz);
    k.castShadow = true;
    k.receiveShadow = true;
    scene.add(k);
    physics.addBox(kx, kz, 5.5, 7.2);
  });

  // ==================== 9. INSTANCED STREETLAMPS & PALM GROVES ====================
  const lampCoords = [];
  for (let z = 14; z >= -190; z -= 26) {
    if (z < -138 && z > -162) continue; // Keep Bridge entrance wide open for Hilux!
    lampCoords.push([(Math.abs(z) % 52 < 26) ? -7.9 : 7.9, z]);
  }
  // Souq, Museum, Bridge & Tuti Island Streetlamps
  lampCoords.push(
    [22, -62], [44, -62], [22, -108], [44, -108],
    [24, -158], [24, -184],
    [-32, -157], [-60, -157], [-88, -157],
    [-118, -134], [-118, -166], [-150, -134], [-150, -166]
  );

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b313e, metalness: 0.78, roughness: 0.35 });
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.16, 7.5, 7), poleMat, lampCoords.length);
  const dummy = new THREE.Object3D();
  const poolMat = new THREE.MeshBasicMaterial({ map: tex.glowGold, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });

  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 3.75, lz);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);
    const bulb = addGlowSprite(scene, tex.glowGold, 5.6, lx, 7.45, lz);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(lx, 0.05, lz);
    scene.add(pool);
    animRefs.allLamps.push({ bulb, pool });
    if (i % 4 === 1) animRefs.flickerLamps.push({ bulb, pool, phase: i * 2.1 });
  });
  poleInst.instanceMatrix.needsUpdate = true;
  scene.add(poleInst);

  // Nile Corniche & Tuti Island Palm Trees
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x332418, roughness: 0.94 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x102a1b, roughness: 0.82, side: THREE.DoubleSide });
  const palmSpots = [];
  for (let z = 14; z >= -190; z -= 22) {
    if (z < -136 && z > -164) continue;
    palmSpots.push([-11.3, z]);
  }
  palmSpots.push([-114, -122], [-134, -120], [-156, -124], [-114, -178], [-134, -180], [-156, -176]);

  palmSpots.forEach(([px, pz]) => {
    const palm = new THREE.Group();
    palm.position.set(px, 0.2, pz);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.25, 3.4, 0.15),
      new THREE.Vector3(-0.75, 6.8, 0.25)
    ]);
    palm.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 7, 0.2, 6, false), trunkMat));
    for (let k = 0; k < 7; k++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.5, 4), leafMat);
      frond.position.set(-0.75, 6.75, 0.25);
      frond.rotation.y = (k / 7) * Math.PI * 2;
      frond.rotation.x = 1.08 + (k % 2) * 0.2;
      frond.translateY(1.3);
      palm.add(frond);
    }
    scene.add(palm);
  });

  // ==================== 10. TUTI ISLAND MAIN SIGNAL BEACON TOWER & 3D OBJECTIVE WAYPOINT ====================
  const bPos = new THREE.Vector3(-148, 0, -150);
  const bg = new THREE.Group();
  bg.position.copy(bPos);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 1.6, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.28 }));
  base.position.y = 0.8;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 7.5, 8), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 }));
  mast.position.y = 4.9;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  orb.position.y = 8.9;
  const orbGlow = addGlowSprite(bg, tex.glowRed, 10.5, 0, 8.9, 0);

  const skyBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 1.8, 165, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffcf6e, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
  );
  skyBeam.position.y = 86;
  skyBeam.visible = false;
  bg.add(base, mast, orb, skyBeam);
  scene.add(bg);
  physics.addBox(bPos.x, bPos.z, 3.2, 3.2);

  animRefs.beacon = {
    type: 'beacon',
    pos: new THREE.Vector3(bPos.x, 1.5, bPos.z),
    orb,
    orbGlow,
    label: 'تفعيل محطة إرسال جزيرة توتي',
    collected: false
  };
  animRefs.skyBeam = skyBeam;

  // Dynamic 3D Translucent Waypoint Beam so player NEVER gets lost on the expanded Khartoum map!
  const wpBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.65, 42, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  wpBeam.position.set(0, 21, -30);
  scene.add(wpBeam);
  animRefs.waypointBeam = wpBeam;

  // Floating Golden Rift Ash Particles
  const dGeo = new THREE.BufferGeometry();
  const dArr = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) {
    dArr[i * 3] = -50 + (Math.random() - 0.5) * 240;
    dArr[i * 3 + 1] = 0.4 + Math.random() * 9.5;
    dArr[i * 3 + 2] = -85 + (Math.random() - 0.5) * 240;
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dArr, 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xffcf77, size: 0.14, transparent: true, opacity: 0.48 }));
  scene.add(dust);
  animRefs.dustPoints = dust;


  // ==================== 11. REALISTIC KHARTOUM WORLD DRESSING ====================
  // A) Overhead Sagging Power Lines spanning Nile Street lamps!
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x161922 });
  for (let i = 0; i < 6; i++) {
    const z1 = 14 - i * 26;
    const z2 = z1 - 26;
    if (z2 < -136) break;
    const x1 = (Math.abs(z1) % 52 < 26) ? -7.9 : 7.9;
    const x2 = (Math.abs(z2) % 52 < 26) ? -7.9 : 7.9;
    const mid = new THREE.Vector3((x1 + x2) * 0.5, 6.25, (z1 + z2) * 0.5);
    const wireCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x1, 7.25, z1),
      mid,
      new THREE.Vector3(x2, 7.25, z2)
    );
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 10, 0.032, 4, false), wireMat));
  }

  // B) Authentic Sudanese Nile Corniche Tea-Lady Seating (ست الشاي — بنابر + طاولة + ترمس)
  const woodPropMat = new THREE.MeshStandardMaterial({ map: tex.gunWood, roughness: 0.78 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x2f3b4a, metalness: 0.65, roughness: 0.45 });
  const rustBarrelMat = new THREE.MeshStandardMaterial({ color: 0x6b3224, metalness: 0.5, roughness: 0.65 });

  [[-9.8, -18], [-9.8, -76]].forEach(([tx, tz]) => {
    const teaGrp = new THREE.Group();
    teaGrp.position.set(tx, 0.24, tz);
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.75), woodPropMat);
    tbl.position.y = 0.68;
    const tLeg = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.66, 0.6), woodPropMat);
    tLeg.position.y = 0.33;
    const thermos = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.34, 8), new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.5, roughness: 0.3 }));
    thermos.position.set(0.2, 0.88, 0);
    teaGrp.add(tbl, tLeg, thermos);
    // 3 Small wooden Banabir stools around the table
    [[-0.8, -0.45], [-0.8, 0.45], [0.85, 0.1]].forEach(([sx, sz]) => {
      const stool = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.42), woodPropMat);
      stool.position.set(sx, 0.19, sz);
      teaGrp.add(stool);
    });
    scene.add(teaGrp);
  });

  // C) Street Oil Barrels & Wooden Crates along Souq Al-Arabi & Nile Street Corners
  const barrelSpots = [[11.2, -26], [11.2, -52], [22.0, -54], [46.0, -78], [22.5, -116], [-115, -142]];
  barrelSpots.forEach(([bx, bz], i) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.05, 10), i % 2 === 0 ? barrelMat : rustBarrelMat);
    b.position.set(bx, 0.52, bz);
    b.castShadow = true;
    b.receiveShadow = true;
    scene.add(b);
    animRefs.worldHitMeshes.push(b);
  });
  [[24.5, -72], [34.5, -101], [11.0, -144]].forEach(([cx, cz]) => {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 1.1), woodPropMat);
    cr.position.set(cx, 0.48, cz);
    cr.rotation.y = 0.25;
    cr.castShadow = true;
    cr.receiveShadow = true;
    scene.add(cr);
    animRefs.worldHitMeshes.push(cr);
  });

  return animRefs;
}

export function updateWorldAmbience(animRefs, elapsed, isNight = true, weather = null, scene = null) {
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
  if (animRefs.starsPoints) {
    animRefs.starsPoints.visible = isNight;
  }
  if (animRefs.riftGroup) {
    animRefs.riftGroup.visible = isNight;
    if (isNight) animRefs.riftGroup.scale.y = 1 + Math.sin(elapsed * 2.4) * 0.1;
  }
  if (animRefs.dustPoints) {
    animRefs.dustPoints.position.y = Math.sin(elapsed * 0.55) * 0.45;
  }
  if (animRefs.waypointBeam && animRefs.waypointBeam.visible) {
    animRefs.waypointBeam.rotation.y = elapsed * 1.4;
    animRefs.waypointBeam.material.opacity = 0.18 + Math.sin(elapsed * 4) * 0.08;
  }
  for (let i = 0; i < animRefs.allLamps.length; i++) {
    animRefs.allLamps[i].bulb.visible = isNight;
    animRefs.allLamps[i].pool.visible = isNight;
  }
  if (isNight) {
    for (let i = 0; i < animRefs.flickerLamps.length; i++) {
      const l = animRefs.flickerLamps[i];
      const on = Math.sin(elapsed * 14 + l.phase) > -0.82;
      l.bulb.visible = on;
      l.pool.visible = on;
    }
  }
}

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
    asphaltAlbedo: loadTex(loader, '/textures/asphalt_albedo.jpg', { repeatX: 1, repeatY: 22, srgb: true }),
    asphaltNormal: loadTex(loader, '/textures/asphalt_normal.png', { repeatX: 1, repeatY: 22, srgb: false }),
    asphaltRough:  loadTex(loader, '/textures/asphalt_roughness.jpg', { repeatX: 1, repeatY: 22, srgb: false }),
    curbAlbedo:    loadTex(loader, '/textures/curb_albedo.jpg', { repeatX: 44, repeatY: 1, srgb: true }),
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
    burjAlbedo:    loadTex(loader, '/textures/burj_albedo.jpg', { repeatX: 3, repeatY: 4, srgb: true }),
    burjEmissive:  loadTex(loader, '/textures/burj_emissive.jpg', { repeatX: 3, repeatY: 4, srgb: true }),
    nileNormal:    loadTex(loader, '/textures/nile_normal.png', { repeatX: 18, repeatY: 28, srgb: false }),
    monsterAlbedo: loadTex(loader, '/textures/monster_flesh_albedo.jpg', { srgb: true }),
    monsterNormal: loadTex(loader, '/textures/monster_flesh_normal.png', { srgb: false }),
    bossAlbedo:    loadTex(loader, '/textures/boss_albedo.jpg', { srgb: true }),
    bossEmissive:  loadTex(loader, '/textures/boss_emissive.jpg', { srgb: true }),
    gunMetal:      loadTex(loader, '/textures/gun_metal.jpg', { srgb: true }),
    gunWood:       loadTex(loader, '/textures/gun_wood.jpg', { srgb: true }),
    glowGold:      loadTex(loader, '/textures/glow_gold.png', { srgb: true }),
    glowRed:       loadTex(loader, '/textures/glow_red.png', { srgb: true }),
    glowCyan:      loadTex(loader, '/textures/glow_cyan.png', { srgb: true }),
    glowGreen:     loadTex(loader, '/textures/glow_green.png', { srgb: true })
  };
}

// Bake a custom Khartoum Night + Golden Rift PMREM Cubemap for realistic PBR reflections!
export function applyKhartoumEnvironment(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x091022);

  // Warm golden rift band in sky
  const riftStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 6),
    new THREE.MeshBasicMaterial({ color: 0xffb84d, side: THREE.DoubleSide })
  );
  riftStrip.position.set(-10, 14, -22);
  riftStrip.lookAt(0, 0, 0);
  envScene.add(riftStrip);

  // Cool blue night zenith fill
  const moonFill = new THREE.Mesh(
    new THREE.SphereGeometry(6, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x3b5998 })
  );
  moonFill.position.set(16, 20, 14);
  envScene.add(moonFill);

  // Warm streetlamp bounce spheres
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
    flickerLamps: [],
    beacon: null,
    skyBeam: null
  };

  // 1. Stars & Volumetric Golden Dimensional Rift above Burj Al-Fateh
  const starGeo = new THREE.BufferGeometry();
  const starArr = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    starArr[i * 3] = (Math.random() - 0.5) * 440;
    starArr[i * 3 + 1] = 28 + Math.random() * 145;
    starArr[i * 3 + 2] = -25 + (Math.random() - 0.5) * 440;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starArr, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffebd0, size: 0.85, transparent: true, opacity: 0.85 })));

  const rift = new THREE.Group();
  rift.position.set(-46, 62, -196);
  const coreTear = new THREE.Mesh(new THREE.PlaneGeometry(72, 2.5), new THREE.MeshBasicMaterial({ color: 0xfff9e2 }));
  coreTear.rotation.z = 0.22;
  rift.add(coreTear);
  addGlowSprite(rift, tex.glowGold, 110, 0, 0, -1);
  addGlowSprite(rift, tex.glowGold, 62, -24, -5, -1);
  addGlowSprite(rift, tex.glowGold, 62, 24, 5, -1);
  scene.add(rift);
  animRefs.riftGroup = rift;

  // 2. Wet PBR Nile Street Asphalt + Sidewalks + Sudanese Curbs + Corniche Parapet
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 220),
    new THREE.MeshStandardMaterial({
      map: tex.asphaltAlbedo,
      normalMap: tex.asphaltNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: tex.asphaltRough,
      roughness: 1.0,
      metalness: 0.28,
      envMapIntensity: 1.4
    })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -82);
  road.receiveShadow = true;
  scene.add(road);

  // East Souq Al-Arabi Plaza Floor
  const souqFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 86),
    new THREE.MeshStandardMaterial({
      map: tex.asphaltAlbedo,
      normalMap: tex.asphaltNormal,
      roughness: 0.78,
      metalness: 0.12
    })
  );
  souqFloor.rotation.x = -Math.PI / 2;
  souqFloor.position.set(28, 0.02, -84);
  souqFloor.receiveShadow = true;
  scene.add(souqFloor);

  const walkMat = new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.86 });
  const curbMat = new THREE.MeshStandardMaterial({ map: tex.curbAlbedo, roughness: 0.72 });

  const leftWalk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.26, 220), walkMat);
  leftWalk.position.set(-10.3, 0.13, -82);
  leftWalk.receiveShadow = true;
  scene.add(leftWalk);

  const leftCurb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 220), curbMat);
  leftCurb.position.set(-7.5, 0.14, -82);
  scene.add(leftCurb);

  // Corniche Low Stone Wall & Pillars overlooking the Nile
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x303440, roughness: 0.88 });
  const corniche = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.0, 220), wallMat);
  corniche.position.set(-12.9, 0.56, -82);
  corniche.receiveShadow = true;
  scene.add(corniche);

  const pilInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.88, 1.38, 0.88), wallMat, 20);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 20; i++) {
    dummy.position.set(-12.9, 0.76, 16 - i * 10);
    dummy.updateMatrix();
    pilInst.setMatrixAt(i, dummy.matrix);
  }
  pilInst.instanceMatrix.needsUpdate = true;
  scene.add(pilInst);

  // 3. PBR Reflective Shimmering Nile River (Scrolling Normal Map!)
  const nile = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 380),
    new THREE.MeshStandardMaterial({
      color: 0x061024,
      normalMap: tex.nileNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.14,
      metalness: 0.92,
      envMapIntensity: 1.85
    })
  );
  nile.rotation.x = -Math.PI / 2;
  nile.position.set(-123, -1.15, -96);
  scene.add(nile);

  // 4. ICONIC BURJ AL-FATEH (برج الفاتح - Reflective Curtain Wall + Golden Ribs)
  const burj = new THREE.Group();
  burj.position.set(-46, 0, -196);
  const burjBody = new THREE.Mesh(
    new THREE.SphereGeometry(15.5, 30, 22),
    new THREE.MeshStandardMaterial({
      map: tex.burjAlbedo,
      emissiveMap: tex.burjEmissive,
      emissive: new THREE.Color(0xffbe4d),
      emissiveIntensity: 1.1,
      roughness: 0.14,
      metalness: 0.9,
      envMapIntensity: 1.6
    })
  );
  burjBody.scale.set(1.06, 3.2, 0.55);
  burjBody.position.y = 32;
  burj.add(burjBody);

  const ribMat = new THREE.MeshBasicMaterial({ color: 0xffc452 });
  for (let y = 11; y <= 67; y += 7) {
    const rf = Math.sin(((y + 10) / 94) * Math.PI);
    if (rf < 0.2) continue;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(15.7 * rf, 0.26, 8, 30), ribMat);
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(1.06, 0.55, 1);
    ring.position.y = y;
    burj.add(ring);
  }
  addGlowSprite(burj, tex.glowGold, 22, 0, 82, 0);
  scene.add(burj);

  // 5. ICONIC TUTI SUSPENSION BRIDGE (كبري توتي with Real Parabolic Cables)
  const bridge = new THREE.Group();
  bridge.position.set(-56, 0, -150);
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x454e5e, roughness: 0.42, metalness: 0.72 });
  const glowCableMat = new THREE.MeshBasicMaterial({ color: 0xffbc4c });

  [-22, 22].forEach((px) => {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 28, 1.8), steelMat); p1.position.set(px, 14, -4.4);
    const p2 = p1.clone(); p2.position.z = 4.4;
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 10), steelMat); c1.position.set(px, 26, 0);
    const c2 = c1.clone(); c2.position.y = 16;
    bridge.add(p1, p2, c1, c2);
    addGlowSprite(bridge, tex.glowGold, 9, px, 28.5, 0);
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(108, 1.4, 9.4), steelMat);
  deck.position.set(0, 4.4, 0);
  bridge.add(deck);

  [-4.4, 4.4].forEach((cz) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const x = -50 + (i / 24) * 100;
      let y;
      if (x < -22) y = 4.5 + Math.pow((x + 50) / 28, 1.8) * 22.5;
      else if (x > 22) y = 4.5 + Math.pow((50 - x) / 28, 1.8) * 22.5;
      else y = 7.5 + Math.pow(x / 22, 2) * 19.5;
      pts.push(new THREE.Vector3(x, y, cz));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    bridge.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.24, 6, false), glowCableMat));
  });
  scene.add(bridge);

  // 6. Detailed PBR Khartoum Buildings (Balconies, AC Units, Water Tanks, Authentic Arabic Shop Signs)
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

  const signTextures = [tex.signBaqala, tex.signSouq, tex.signMugran, tex.signPharmacy, tex.signTuti];
  const bldgSlots = [
    [17.5, 6, 10, 16, 0, 0],
    [17.5, -14, 10, 18, 1, 2],
    [17.5, -36, 10, 20, 0, 1],
    // East Souq Al-Arabi Plaza Walls
    [34, -45, 26, 10, 1, -1],
    [48, -84, 10, 76, 0, -1],
    [34, -123, 26, 10, 1, -1],
    // North Nile Street toward Tuti Bridge
    [17.5, -135, 10, 18, 0, 3],
    [17.5, -157, 10, 20, 1, 4]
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

    // Protruding concrete balconies + rooftop water tank
    if (x < 25) {
      for (let by = 5.0; by < h - 1.5; by += 4.2) {
        const balc = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, d * 0.7), trimMat);
        balc.position.set(-w * 0.5 - 0.5, by, 0);
        grp.add(balc);
      }
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 1.9, 10), tankMat);
      tank.position.set(-2.2, h + 0.95, -2.5);
      grp.add(tank);
    }

    // Crisp Arabic Khartoum Neon Sign
    if (signIdx >= 0 && signTextures[signIdx]) {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(6.6, 2.0),
        new THREE.MeshBasicMaterial({ map: signTextures[signIdx] })
      );
      sign.rotation.y = -Math.PI / 2;
      sign.position.set(-w * 0.5 - 0.14, 3.85, 0);
      grp.add(sign);
    }

    scene.add(grp);
    physics.addBox(x, z, w + 0.6, d);
  });

  // Central Souq Al-Arabi Kiosk (Tactical Cover for Gunfights!)
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 7.2), bMat2);
  kiosk.position.set(28, 1.8, -84);
  kiosk.castShadow = true;
  kiosk.receiveShadow = true;
  scene.add(kiosk);
  physics.addBox(28, -84, 5.2, 7.2);

  // 7. Instanced Streetlamps + Volumetric Cones + Ground Light Pools (Zero FPS Hit!)
  const lampCoords = [];
  for (let z = 6; z >= -160; z -= 24) lampCoords.push([(Math.abs(z) % 48 === 6) ? -7.9 : 7.9, z]);
  lampCoords.push([21, -64], [36, -64], [21, -104], [36, -104]);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b313e, metalness: 0.78, roughness: 0.35 });
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.16, 7.5, 8), poleMat, lampCoords.length);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffb347, transparent: true, opacity: 0.055,
    side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const poolMat = new THREE.MeshBasicMaterial({
    map: tex.glowGold, transparent: true, opacity: 0.3,
    blending: THREE.AdditiveBlending, depthWrite: false
  });

  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 3.75, lz);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);
    const bulb = addGlowSprite(scene, tex.glowGold, 5.8, lx, 7.45, lz);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.4, 7.4, 14, 1, true), coneMat);
    cone.position.set(lx, 3.7, lz);
    scene.add(cone);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(lx, 0.04, lz);
    scene.add(pool);

    if (i % 3 === 1) animRefs.flickerLamps.push({ bulb, cone, pool, phase: i * 2.3 });
  });
  poleInst.instanceMatrix.needsUpdate = true;
  scene.add(poleInst);

  // 8. Curved Nile Palm Trees along the Corniche
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x332418, roughness: 0.94 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x102a1b, roughness: 0.82, side: THREE.DoubleSide });
  for (let z = 4; z >= -160; z -= 18) {
    const palm = new THREE.Group();
    palm.position.set(-11.4, 0.25, z);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.3, 3.4, 0.15),
      new THREE.Vector3(-0.85, 6.8, 0.25)
    ]);
    palm.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.2, 6, false), trunkMat));
    for (let k = 0; k < 8; k++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.5, 4), leafMat);
      frond.position.set(-0.85, 6.75, 0.25);
      frond.rotation.y = (k / 8) * Math.PI * 2;
      frond.rotation.x = 1.08 + (k % 2) * 0.2;
      frond.translateY(1.3);
      palm.add(frond);
    }
    scene.add(palm);
  }

  // 9. Detailed PBR Sudanese Pickup Trucks (بوكس هايلوكس) + Rakshas + Road Barriers
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a1628, roughness: 0.08, metalness: 0.95, envMapIntensity: 1.8 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0d0e12, roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, metalness: 0.88, roughness: 0.22 });

  function addPickup(x, z, ry, colHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    const paint = new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.28, metalness: 0.6, envMapIntensity: 1.3 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.72, 4.75), paint);
    chassis.position.y = 0.76; chassis.castShadow = true; chassis.receiveShadow = true; g.add(chassis);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.78, 1.88), paint);
    cabin.position.set(0, 1.48, 0.35); cabin.castShadow = true; g.add(cabin);
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.62), glassMat);
    wind.position.set(0, 1.48, 1.31); wind.rotation.x = -0.22; g.add(wind);

    [[-0.94, 1.45], [0.94, 1.45], [-0.94, -1.35], [0.94, -1.35]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 12), tireMat);
      w.rotation.z = Math.PI / 2; w.position.set(wx, 0.38, wz); g.add(w);
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 8), rimMat);
      r.rotation.z = Math.PI / 2; r.position.set(wx, 0.38, wz); g.add(r);
    });
    addGlowSprite(g, tex.glowGold, 2.3, -0.66, 0.84, 2.42);
    addGlowSprite(g, tex.glowGold, 2.3, 0.66, 0.84, 2.42);
    addGlowSprite(g, tex.glowRed, 1.5, -0.66, 0.82, -2.42);
    addGlowSprite(g, tex.glowRed, 1.5, 0.66, 0.82, -2.42);

    scene.add(g);
    physics.addBox(x, z, 2.3, 4.9);
  }

  function addRaksha(x, z, ry, colHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    const bodyM = new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.32, metalness: 0.48 });
    const darkM = new THREE.MeshStandardMaterial({ color: 0x13141a, roughness: 0.85 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.72, 2.2), bodyM); base.position.y = 0.66; base.castShadow = true; g.add(base);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.96, 0.56), bodyM); nose.position.set(0, 0.88, 1.12); g.add(nose);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.16, 2.0), darkM); roof.position.set(0, 1.86, -0.04); g.add(roof);
    [[-0.58, 0.8], [0.58, 0.8], [-0.58, -0.92], [0.58, -0.92]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.9, 6), darkM); p.position.set(px, 1.4, pz); g.add(p);
    });
    [[0, 1.12], [-0.62, -0.74], [0.62, -0.74]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.18, 10), tireMat); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.27, wz); g.add(w);
    });
    addGlowSprite(g, tex.glowGold, 1.9, 0, 0.84, 1.45);
    scene.add(g);
    physics.addBox(x, z, 1.75, 2.45);
  }

  addPickup(3.6, -17, -2.88, 0xd8dce3);
  addRaksha(-3.6, -44, 0.42, 0xdc2626);
  addPickup(20, -70, 1.42, 0x3b4252);
  addRaksha(35, -96, -0.72, 0xd97706);
  addPickup(-3.2, -112, 0.2, 0x9ca3af);
  addRaksha(3.9, -138, -2.55, 0x2563eb);

  // Road barriers
  const barMat = new THREE.MeshStandardMaterial({ color: 0x3f434f, roughness: 0.9 });
  [[-4.8, -64], [4.6, -66], [-1.2, -142]].forEach(([bx, bz]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 0.65), barMat);
    b.position.set(bx, 0.48, bz);
    b.castShadow = true;
    scene.add(b);
    physics.addBox(bx, bz, 2.6, 0.75);
  });

  // 10. Floating Golden Rift Ash Particles
  const dGeo = new THREE.BufferGeometry();
  const dArr = new Float32Array(480 * 3);
  for (let i = 0; i < 480; i++) {
    dArr[i * 3] = (Math.random() - 0.5) * 48;
    dArr[i * 3 + 1] = 0.3 + Math.random() * 8.5;
    dArr[i * 3 + 2] = 16 - Math.random() * 190;
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dArr, 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xffcf77, size: 0.14, transparent: true, opacity: 0.55 }));
  scene.add(dust);
  animRefs.dustPoints = dust;

  // 11. Tuti Bridge Signal Beacon Terminal + Sky Laser Beam
  const bPos = new THREE.Vector3(-7.6, 0, -158);
  const bg = new THREE.Group();
  bg.position.copy(bPos);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.45, 1.35, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.28 }));
  base.position.y = 0.68;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 5.5, 8), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 }));
  mast.position.y = 3.65;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  orb.position.y = 6.55;
  const orbGlow = addGlowSprite(bg, tex.glowRed, 8.2, 0, 6.55, 0);

  const skyBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.6, 155, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffcf6e, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
  );
  skyBeam.position.y = 80;
  skyBeam.visible = false;
  bg.add(base, mast, orb, skyBeam);
  scene.add(bg);

  animRefs.beacon = {
    type: 'beacon',
    pos: new THREE.Vector3(bPos.x, 1.5, bPos.z),
    orb,
    orbGlow,
    label: 'تفعيل منارة كبري توتي 📡',
    collected: false
  };
  animRefs.skyBeam = skyBeam;

  return animRefs;
}

export function updateWorldAmbience(animRefs, elapsed) {
  if (animRefs.nileNormal) {
    animRefs.nileNormal.offset.y = elapsed * 0.032;
    animRefs.nileNormal.offset.x = Math.sin(elapsed * 0.35) * 0.03;
  }
  if (animRefs.riftGroup) {
    animRefs.riftGroup.scale.y = 1 + Math.sin(elapsed * 2.4) * 0.1;
  }
  if (animRefs.dustPoints) {
    animRefs.dustPoints.position.y = Math.sin(elapsed * 0.55) * 0.45;
  }
  for (let i = 0; i < animRefs.flickerLamps.length; i++) {
    const l = animRefs.flickerLamps[i];
    const on = Math.sin(elapsed * 14 + l.phase) > -0.82;
    l.bulb.visible = on;
    l.cone.visible = on;
    l.pool.visible = on;
  }
}

import * as THREE from 'three';
import { makeArabicSignTexture } from '../khartoumRealism.js';
import { registerHighwayMapData } from '../worldMap.js';

// ==================== STATE #3 (NORTH CORRIDOR): RIVER NILE STATE (ولاية نهر النيل — طريق التحدي القومي) ====================
// Connects seamlessly north of Bahri (x=202, z=-384) along Al-Tahaddi Highway:
// - Al-Jaily Refinery & River Nile Welcome Arch (بوابة الجيلي وطريق التحدي, z = -510)
// - Shendi City & Travel Rest Stop (شندي ودار الجعليين, z = -720)
// - Iconic Meroë / Bagrawiya Kushite Pyramids (أهرامات البجراوية — التراث العالمي, z = -965)
// - Al-Damer City — Capital of River Nile State (الدامر, z = -1195)
// - Atbara River Steel Bridge (كبري نهر عطبرة, z = -1350)
// - Atbara City — City of Iron & Fire (الميناء البري، محطة السكة حديد، نصب القاطرة البخارية، السوق، الإستاد، ومخرج الشمالية وبورتسودان!)
// 100% Mobile Anti-Z-Fighting Safe + Distance-Streamed Chunks (0 FPS drop!)

export function buildState03RiverNile(engine) {
  const { physics, tex } = engine;

  // Mobile-Safe Anti-Z-Fighting Materials
  const desertSandMat = new THREE.MeshLambertMaterial({
    map: tex.sandGround, color: 0xdfb987, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
  });
  const oasisGreenMat = new THREE.MeshLambertMaterial({
    color: 0x2e6f31, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
  });
  const roadMat = new THREE.MeshLambertMaterial({
    map: tex.asphaltAlbedo, color: 0xd8d8d8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
  });
  const bridgeMat = new THREE.MeshLambertMaterial({
    map: tex.bridgeAlbedo || tex.asphaltAlbedo, color: 0xcbd5e1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
  });
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8
  });
  const shoulderMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7
  });
  const sandstoneMat = new THREE.MeshLambertMaterial({ map: tex.sandGround, color: 0xc79252 });
  const sandstoneDarkMat = new THREE.MeshLambertMaterial({ color: 0xa4713a });
  const creamMat = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xf6eee2 });
  const ochreMat = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xdcb07d });
  const ironDarkMat = new THREE.MeshLambertMaterial({ color: 0x1e2430 });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const railwayRedMat = new THREE.MeshLambertMaterial({ color: 0x991b1b });
  const domeGreenMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xeab308 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8c1a });
  const palmTrunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4c30 });
  const palmLeafMat = new THREE.MeshLambertMaterial({ color: 0x236b2c });
  const riverMat = new THREE.MeshLambertMaterial({
    color: 0x165c8c, emissive: 0x0a3250, emissiveIntensity: 0.16
  });

  const addLand = (parent, cx, cz, w, d, topY = -0.09, mat = desertSandMat) => {
    const sx = Math.max(1, Math.min(8, Math.round(w / 45)));
    const sz = Math.max(1, Math.min(8, Math.round(d / 45)));
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, d, sx, 1, sz), mat);
    m.position.set(cx, topY - 1.2, cz);
    parent.add(m);
    return m;
  };

  const addRoad = (parent, cx, cz, w, d, y = 0.11, mat = roadMat) => {
    const sx = Math.max(1, Math.min(8, Math.round(w / 30)));
    const sy = Math.max(1, Math.min(12, Math.round(d / 30)));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d, sx, sy), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, y, cz);
    parent.add(m);
    return m;
  };

  const addSignboard = (parent, x, y, z, w, h, title, sub, bg, border, rotY = 0) => {
    const t = makeArabicSignTexture(title, sub, { bg, border, w: 512, h: 128 });
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    parent.add(m);
    return m;
  };

  const addMosque = (parent, x, z, title, sub) => {
    const mg = new THREE.Group();
    mg.position.set(x, 0, z);
    const hall = new THREE.Mesh(new THREE.BoxGeometry(15, 5.5, 13), creamMat); hall.position.y = 2.75;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), domeGreenMat); dome.position.y = 5.5;
    const min = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 15.5, 8), creamMat); min.position.set(8.5, 7.75, -5);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.5, 8), domeGreenMat); cap.position.set(8.5, 16.6, -5);
    mg.add(hall, dome, min, cap);
    if (title) addSignboard(mg, 0, 4.3, 6.8, 6.8, 1.6, title, sub, '#064e3b', '#fde047', 0);
    parent.add(mg);
    physics.addBox(x, z, 15.8, 13.8);
  };

  // Instanced Tall Northern Sudan Date Palm Cluster (2 draw calls per chunk!)
  const addPalmCluster = (parent, coords) => {
    if (!coords.length) return;
    const trInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.36, 6.4, 6), palmTrunkMat, coords.length);
    const lfInst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 2.2, 7), palmLeafMat, coords.length);
    const d = new THREE.Object3D();
    for (let i = 0; i < coords.length; i++) {
      const [tx, tz, sc = 1] = coords[i];
      d.position.set(tx, 3.2 * sc, tz); d.scale.set(sc, sc, sc); d.rotation.set(0, 0, 0); d.updateMatrix();
      trInst.setMatrixAt(i, d.matrix);
      d.position.set(tx, 6.7 * sc, tz); d.scale.set(sc * 1.15, sc, sc * 1.15); d.rotation.set(Math.PI, i * 0.7, 0); d.updateMatrix();
      lfInst.setMatrixAt(i, d.matrix);
    }
    trInst.instanceMatrix.needsUpdate = true;
    lfInst.instanceMatrix.needsUpdate = true;
    parent.add(trInst, lfInst);
  };

  const addHighwayMarkingsZ = (parent, cx, zMin, zMax) => {
    const dashes = [];
    for (let z = zMin; z <= zMax; z += 14) dashes.push(z);
    if (dashes.length) {
      const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 5.2), dashMat, dashes.length);
      const d = new THREE.Object3D();
      for (let i = 0; i < dashes.length; i++) {
        d.position.set(cx, 0.175, dashes[i]);
        d.rotation.set(-Math.PI / 2, 0, 0);
        d.scale.set(1, 1, 1);
        d.updateMatrix();
        inst.setMatrixAt(i, d.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      parent.add(inst);
    }
    const len = zMax - zMin + 10;
    const midZ = (zMin + zMax) * 0.5;
    [-8.2, 8.2].forEach((ox) => {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.28, len), shoulderMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(cx + ox, 0.165, midZ);
      parent.add(line);
    });
  };

  // ==================== CHUNK 0: AL-JAILY REFINERY & AL-TAHADDI WELCOME GATE (الجيلي ومدخل طريق التحدي) ====================
  {
    const g = new THREE.Group();
    // Connects seamlessly north of Bahri North (z = -396) -> z = -620 along x = 202
    addLand(g, 202, -505, 230, 236, -0.09);
    addRoad(g, 202, -505, 18, 240, 0.11);
    addHighwayMarkingsZ(g, 202, -616, -396);

    // Directional Sign right at Bahri North Exit (z = -402)
    addSignboard(g, 222, 4.8, -402, 10.0, 2.2, '▲ طريق التحدي وولاية نهر النيل', 'الجيلي • شندي • البجراوية • الدامر • عطبرة', '#78350f', '#fde047', 0);

    // Al-Jaily Oil Refinery Complex (East side x = 264, z = -465)
    [[256, -455], [274, -455], [256, -475], [274, -475]].forEach(([tx, tz]) => {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 8.2, 12), creamMat);
      tank.position.set(tx, 4.1, tz);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(5.75, 5.75, 1.0, 12), railwayRedMat);
      rim.position.set(tx, 7.6, tz);
      g.add(tank, rim);
      physics.addBox(tx, tz, 11.6, 11.6);
    });
    const flareTower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.2, 26, 8), steelMat);
    flareTower.position.set(244, 13, -468);
    const flareFlame = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.8, 7), flameMat);
    flareFlame.position.set(244, 27.5, -468);
    g.add(flareTower, flareFlame);
    physics.addBox(244, -468, 3.0, 3.0);
    addSignboard(g, 236, 5.4, -465, 11.5, 2.1, 'مصفاة الخرطوم — منطقة الجيلي', 'طريق التحدي القومي • شمال بحري', '#1e293b', '#fde047', -Math.PI / 2);

    // Monumental River Nile State Welcome Arch (z = -515)
    const pL = new THREE.Mesh(new THREE.BoxGeometry(2.3, 10.8, 2.3), sandstoneMat); pL.position.set(190, 5.4, -515);
    const pR = pL.clone(); pR.position.x = 214;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(27.2, 2.6, 2.8), sandstoneDarkMat); beam.position.set(202, 10.4, -515);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(27.6, 0.5, 3.0), goldMat); goldBand.position.set(202, 9.0, -515);
    g.add(pL, pR, beam, goldBand);
    // Facing South (0) for players driving North (-Z) into River Nile State!
    addSignboard(g, 202, 10.4, -513.5, 19.2, 2.5, 'مرحباً بكم في ولاية نهر النيل', 'طريق التحدي • شندي ← أهرامات البجراوية ← الدامر ← عطبرة', '#78350f', '#fde047', 0);
    addSignboard(g, 202, 10.4, -516.5, 19.2, 2.5, 'وداعاً ولاية نهر النيل • نحو الخرطوم وبحري', 'رافقتكم السلامة • الجيلي أمامك', '#064e3b', '#fde047', Math.PI);
    physics.addBox(190, -515, 2.7, 2.7);
    physics.addBox(214, -515, 2.7, 2.7);

    const booth = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.4, 5.4), creamMat); booth.position.set(185, 1.7, -520);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.4, 6.2), sandstoneDarkMat); roof.position.set(185, 3.6, -520);
    g.add(booth, roof);
    physics.addBox(185, -520, 5.2, 5.8);

    const palms = [];
    for (let z = -605; z <= -415; z += 30) {
      if (Math.abs(z + 515) > 16) palms.push([180, z, 1.05], [224, z + 10, 1.1]);
    }
    addPalmCluster(g, palms);
    engine.registerChunk(g, 202, -505, 300);
  }

  // ==================== CHUNK 1: SHENDI CITY & TRAVEL REST STOP (مدينة شندي — دار الجعليين) ====================
  {
    const g = new THREE.Group();
    addLand(g, 202, -735, 240, 246, -0.09);
    addRoad(g, 202, -735, 18, 248, 0.11);
    addHighwayMarkingsZ(g, 202, -848, -622);

    // Lush Nile Date-Palm Farms West of Shendi
    const farmW = new THREE.Mesh(new THREE.PlaneGeometry(76, 185, 3, 4), oasisGreenMat);
    farmW.rotation.x = -Math.PI / 2; farmW.position.set(138, -0.01, -735);
    g.add(farmW);

    // Shendi Fuel & Travel Rest Stop (East side x = 236, z = -720)
    addRoad(g, 232, -720, 46, 54, 0.105);
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(20, 0.7, 26), sandstoneDarkMat); canopyRoof.position.set(236, 6.2, -720);
    const canopyBand = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.5, 26.4), goldMat); canopyBand.position.set(236, 5.7, -720);
    g.add(canopyRoof, canopyBand);
    [[228, -710], [244, -710], [228, -730], [244, -730]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 6.0, 8), creamMat); col.position.set(px, 3.0, pz);
      g.add(col);
      physics.addBox(px, pz, 1.1, 1.1);
    });
    [[236, -714], [236, -726]].forEach(([px, pz]) => {
      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.8), goldMat); pump.position.set(px, 0.9, pz);
      g.add(pump);
    });
    const restHall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.6, 24), creamMat); restHall.position.set(254, 2.3, -720);
    g.add(restHall);
    physics.addBox(254, -720, 10.6, 24.6);
    addSignboard(g, 225.5, 6.1, -720, 14.0, 2.2, '⛽ استراحة وطلمبة شندي السفرية', 'دار الجعليين • تفويل وصيانة وشاي مجاني', '#78350f', '#fde047', -Math.PI / 2);

    const sRing = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 5.4, 24),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.82, depthWrite: false })
    );
    sRing.rotation.x = -Math.PI / 2;
    sRing.position.set(226, 0.21, -720);
    g.add(sRing);

    // Shendi Grand Mosque & Traditional Houses (West side)
    addMosque(g, 168, -722, 'مسجد شندي العتيق', 'مدينة شندي • ولاية نهر النيل');
    [[170, -686, 15, 5.0, 12], [170, -758, 16, 4.8, 13], [236, -772, 16, 5.2, 12]].forEach(([bx, bz, bw, bh, bd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), ochreMat);
      m.position.set(bx, bh * 0.5, bz);
      g.add(m);
      physics.addBox(bx, bz, bw + 0.6, bd + 0.6);
    });
    addSignboard(g, 184, 4.8, -698, 9.5, 2.0, 'سوق شندي • ولاية نهر النيل', 'أهرامات البجراوية 45 كم شمالاً ▲', '#7c2d12', '#fde047', Math.PI / 2);

    const palms = [];
    for (let z = -830; z <= -640; z += 22) {
      palms.push([150, z, 1.15], [184, z + 8, 1.05]);
      if (Math.abs(z + 720) > 34) palms.push([222, z, 1.1]);
    }
    addPalmCluster(g, palms);
    engine.registerChunk(g, 202, -735, 300);
  }

  // ==================== CHUNK 2: ICONIC BAGRAWIYA / MEROE KUSHITE PYRAMIDS (أهرامات البجراوية — مملكة كوش) ====================
  {
    const g = new THREE.Group();
    addLand(g, 224, -970, 290, 246, -0.09);
    addRoad(g, 202, -970, 18, 248, 0.11);
    addHighwayMarkingsZ(g, 202, -1084, -856);

    // Roadside Tourist Pull-Off Plaza (East side x = 228, z = -965)
    addRoad(g, 226, -965, 36, 48, 0.105);
    addSignboard(g, 226, 5.4, -942, 15.0, 2.3, '🏛️ أهرامات البجراوية — مملكة مروي الكوشية', 'موقع التراث العالمي • ولاية نهر النيل — السودان', '#78350f', '#fde047', 0);

    // 7 Authentic Steep-Angle Kushite Pyramids + Entrance Chapel Pylons on Golden Sandstone Ridge!
    const pyramids = [
      [274, -965, 16.5, 26.0],
      [296, -942, 13.5, 21.5],
      [298, -988, 14.5, 23.0],
      [268, -932, 11.0, 17.5],
      [270, -1002, 12.0, 19.0],
      [320, -962, 15.0, 24.5],
      [318, -922, 10.5, 16.0]
    ];
    pyramids.forEach(([px, pz, baseR, height], idx) => {
      const pGrp = new THREE.Group();
      pGrp.position.set(px, 0, pz);
      // Steep 4-sided Nubian/Kushite pyramid silhouette
      const pyr = new THREE.Mesh(
        new THREE.ConeGeometry(baseR, height, 4),
        idx % 2 === 0 ? sandstoneMat : sandstoneDarkMat
      );
      pyr.rotation.y = Math.PI / 4;
      pyr.position.y = height * 0.5;
      // Signature Kushite entrance mortuary chapel pylon facing the highway (-X)
      const chapel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.6, 5.2), sandstoneDarkMat);
      chapel.position.set(-baseR * 0.62, 2.3, 0);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.7, 5.6), goldMat);
      lintel.position.set(-baseR * 0.62, 4.8, 0);
      pGrp.add(pyr, chapel, lintel);
      g.add(pGrp);
      physics.addBox(px, pz, baseR * 1.45, baseR * 1.45);
    });

    // West Nile Oasis Strip
    const oasis = new THREE.Mesh(new THREE.PlaneGeometry(78, 210, 3, 4), oasisGreenMat);
    oasis.rotation.x = -Math.PI / 2; oasis.position.set(138, -0.01, -970);
    g.add(oasis);

    const palms = [];
    for (let z = -1065; z <= -875; z += 26) {
      palms.push([156, z, 1.2], [182, z + 12, 1.05]);
    }
    addPalmCluster(g, palms);
    engine.registerChunk(g, 224, -970, 320);
  }

  // ==================== CHUNK 3: AL-DAMER CITY — CAPITAL OF RIVER NILE STATE (مدينة الدامر) ====================
  {
    const g = new THREE.Group();
    addLand(g, 202, -1190, 235, 216, -0.09);
    addRoad(g, 202, -1190, 18, 218, 0.11);
    addHighwayMarkingsZ(g, 202, -1288, -1092);

    // Cross Avenue inside Al-Damer (z = -1195)
    addRoad(g, 202, -1195, 165, 14, 0.13);

    // Al-Damer Grand Mosque & Administrative / Market Buildings
    addMosque(g, 164, -1165, 'جامع الدامر العتيق', 'مدينة الدامر • عاصمة ولاية نهر النيل');
    [
      [238, -1168, 20, 6.2, 15, creamMat],
      [238, -1224, 22, 7.0, 16, ochreMat],
      [164, -1228, 22, 6.0, 16, creamMat],
      [134, -1165, 16, 5.2, 14, ochreMat]
    ].forEach(([bx, bz, bw, bh, bd, mat]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
      m.position.set(bx, bh * 0.5, bz);
      g.add(m);
      physics.addBox(bx, bz, bw + 0.6, bd + 0.6);
    });
    addSignboard(g, 222, 5.2, -1180, 13.5, 2.2, 'مدينة الدامر • ◀ غرباً: خزان مروي والبركل ودنقلا', 'شمالاً ▲: كبري نهر عطبرة ومدينة عطبرة', '#065f46', '#fde047', -Math.PI / 2);

    const palms = [];
    for (let z = -1275; z <= -1105; z += 24) {
      if (Math.abs(z + 1195) > 16) palms.push([184, z, 1.15], [220, z + 8, 1.15]);
    }
    addPalmCluster(g, palms);
    engine.registerChunk(g, 202, -1190, 290);
  }

  // ==================== CHUNK 4: ATBARA RIVER BRIDGE (كبري نهر عطبرة) ====================
  {
    const g = new THREE.Group();
    const river = new THREE.Mesh(new THREE.PlaneGeometry(540, 146, 10, 4), riverMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(202, -2.10, -1355);
    g.add(river);
    engine.registerWaterMesh(river);

    // Steel Truss Bridge Deck (z = -1288 -> -1422, flush at y = 0.11!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.52, 138), bridgeMat);
    deck.position.set(202, -0.15, -1355);
    g.add(deck);
    addHighwayMarkingsZ(g, 202, -1418, -1292);

    [-9.2, 9.2].forEach((ox) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.35, 136), ironDarkMat);
      rail.position.set(202 + ox, 0.72, -1355);
      g.add(rail);
      for (let pz = -1410; pz <= -1300; pz += 18) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.0, 0.6), steelMat);
        post.position.set(202 + ox, 3.0, pz);
        g.add(post);
      }
      const topChord = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 112), steelMat);
      topChord.position.set(202 + ox, 6.0, -1355);
      g.add(topChord);
    });
    for (let pz = -1410; pz <= -1300; pz += 18) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.55, 0.55), railwayRedMat);
      cross.position.set(202, 6.0, pz);
      g.add(cross);
    }
    [-1320, -1355, -1390].forEach((pz) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(20, 4.2, 3.2), creamMat);
      pier.position.set(202, -2.2, pz);
      g.add(pier);
    });

    addSignboard(g, 202, 7.4, -1302, 15.5, 2.0, 'كبري نهر عطبرة — مدخل مدينة الحديد والنار', 'أهلاً بكم في عطبرة • ولاية نهر النيل', '#7f1d1d', '#fde047', 0);
    addSignboard(g, 202, 7.4, -1408, 15.5, 2.0, 'كبري نهر عطبرة • نحو الدامر وشندي والخرطوم', 'طريق التحدي القومي • رافقتكم السلامة', '#064e3b', '#fde047', Math.PI);

    engine.registerChunk(g, 202, -1355, 290);
  }

  // ==================== CHUNK 5: ATBARA CITY — CITY OF IRON & FIRE (مدينة عطبرة — الحديد والنار) ====================
  {
    const g = new THREE.Group();
    // Wide Atbara City Platform (x=72..332, z=-1725..-1418)
    addLand(g, 202, -1572, 265, 312, -0.09);

    // Main Atbara Boulevards:
    addRoad(g, 202, -1572, 18, 306, 0.11);
    addHighwayMarkingsZ(g, 202, -1716, -1426);
    // Atbara River Corniche (z = -1440)
    addRoad(g, 202, -1440, 220, 15, 0.13);
    // Central Railway & Market Cross Avenue (z = -1568)
    addRoad(g, 202, -1568, 224, 16, 0.13);

    // A) Atbara Intercity Land Port (الميناء البري — عطبرة, East side x=244, z=-1498)
    addRoad(g, 238, -1498, 56, 46, 0.105);
    const termMain = new THREE.Mesh(new THREE.BoxGeometry(16, 6.4, 34), creamMat); termMain.position.set(262, 3.2, -1498);
    const termRoof = new THREE.Mesh(new THREE.BoxGeometry(24, 0.7, 38), railwayRedMat); termRoof.position.set(252, 6.6, -1498);
    const termBand = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.5, 38.4), goldMat); termBand.position.set(252, 6.1, -1498);
    g.add(termMain, termRoof, termBand);
    physics.addBox(262, -1498, 16.8, 34.8);
    addSignboard(g, 239.5, 6.4, -1498, 16.5, 2.4, '🚌 الميناء البري — عطبرة', 'سفريات الخرطوم • بورتسودان • كريمة • دنقلا', '#7f1d1d', '#fde047', -Math.PI / 2);

    // Parked Intercity Buses
    [-1484, -1512].forEach((bz, i) => {
      const bus = new THREE.Group();
      bus.position.set(246, 0, bz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.1, 2.8), i === 0 ? creamMat : railwayRedMat); body.position.y = 1.9;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 2.85), goldMat); stripe.position.y = 1.65;
      bus.add(body, stripe);
      g.add(bus);
      physics.addBox(246, bz, 11.0, 3.2);
    });

    const lpRing = new THREE.Mesh(
      new THREE.RingGeometry(4.8, 5.8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
    );
    lpRing.rotation.x = -Math.PI / 2;
    lpRing.position.set(224, 0.21, -1498);
    g.add(lpRing);

    // B) Iconic Atbara Steam Locomotive Monument Roundabout (صينية القاطرة — مدينة الحديد والنار, x=202, z=-1568)
    const rBase = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.8, 0.5, 20), oasisGreenMat); rBase.position.set(202, 0.25, -1568);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.0, 3.2), sandstoneMat); plinth.position.set(202, 1.0, -1568);
    // Historic Steam Locomotive Sculpture!
    const locoGrp = new THREE.Group();
    locoGrp.position.set(202, 1.5, -1568);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 5.0, 12), ironDarkMat);
    boiler.rotation.z = Math.PI / 2; boiler.position.set(0.6, 1.35, 0);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 2.2), railwayRedMat);
    cab.position.set(-2.4, 1.75, 0);
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 1.2, 8), goldMat);
    chimney.position.set(2.4, 2.5, 0);
    const cowcatcher = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.1, 4), goldMat);
    cowcatcher.rotation.z = -Math.PI / 2; cowcatcher.position.set(3.4, 0.65, 0);
    locoGrp.add(boiler, cab, chimney, cowcatcher);
    g.add(rBase, plinth, locoGrp);
    physics.addBox(202, -1568, 8.5, 6.5);

    // C) Sudan Railways HQ Station (محطة سكة حديد عطبرة القومية — West side x=142, z=-1530)
    const stMain = new THREE.Mesh(new THREE.BoxGeometry(36, 7.8, 18), creamMat); stMain.position.set(142, 3.9, -1530);
    const stRoof = new THREE.Mesh(new THREE.BoxGeometry(38, 0.8, 20), railwayRedMat); stRoof.position.set(142, 8.2, -1530);
    const clockTw = new THREE.Mesh(new THREE.BoxGeometry(5.5, 13.5, 5.5), creamMat); clockTw.position.set(142, 6.75, -1522);
    const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.3, 12), goldMat);
    clockFace.rotation.x = Math.PI / 2; clockFace.position.set(142, 11.4, -1519.1);
    g.add(stMain, stRoof, clockTw, clockFace);
    physics.addBox(142, -1530, 37, 19);
    addSignboard(g, 142, 6.4, -1519, 16.0, 2.2, '🚂 رئاسة ومحطة سكة حديد السودان — عطبرة', 'مدينة الحديد والنار • تأسست 1898م', '#7f1d1d', '#fde047', 0);

    // D) Atbara Grand Mosque, Market & Stadium
    addMosque(g, 144, -1620, 'مسجد عطبرة الكبير', 'وسط مدينة عطبرة • نهر النيل');
    [
      [116, -1596, 22, 6.2, 16, ochreMat],
      [256, -1596, 22, 6.8, 16, creamMat],
      [252, -1664, 24, 6.0, 18, ochreMat],
      [146, -1668, 24, 6.2, 18, creamMat]
    ].forEach(([bx, bz, bw, bh, bd, mat]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
      m.position.set(bx, bh * 0.5, bz);
      g.add(m);
      physics.addBox(bx, bz, bw + 0.6, bd + 0.6);
    });
    addSignboard(g, 256, 6.2, -1586, 11.5, 2.2, 'سوق عطبرة الكبير', 'قلب مدينة الحديد والنار', '#7c2d12', '#fde047', 0);

    // Atbara Stadium (East side x=284, z=-1625)
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(40, 28), oasisGreenMat);
    pitch.rotation.x = -Math.PI / 2; pitch.position.set(284, 0.04, -1625);
    const stS = new THREE.Mesh(new THREE.BoxGeometry(44, 7.0, 6), creamMat); stS.position.set(284, 3.5, -1607);
    const stN = new THREE.Mesh(new THREE.BoxGeometry(44, 7.0, 6), creamMat); stN.position.set(284, 3.5, -1643);
    g.add(pitch, stS, stN);
    physics.addBox(284, -1607, 44.5, 6.5);
    physics.addBox(284, -1643, 44.5, 6.5);

    // E) Northern Exit Arch Ready for Northern State (كريمة ومروي ودنقلا) & Port Sudan Highway!
    const exL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 8.8, 1.8), steelMat); exL.position.set(191, 4.4, -1712);
    const exR = exL.clone(); exR.position.x = 213;
    const exTop = new THREE.Mesh(new THREE.BoxGeometry(24, 2.2, 2.0), railwayRedMat); exTop.position.set(202, 8.4, -1712);
    g.add(exL, exR, exTop);
    addSignboard(g, 202, 8.4, -1710.8, 18.2, 2.2, '▲ طريق الولاية الشمالية (مروي ودنقلا) • وطريق بورتسودان', 'التوسعة الشمالية والشرقية القادمة • قريباً!', '#1e3a8a', '#fde047', 0);
    physics.addBox(191, -1712, 2.2, 2.2);
    physics.addBox(213, -1712, 2.2, 2.2);

    const palms = [];
    for (let x = 96; x <= 306; x += 22) {
      if (Math.abs(x - 202) > 14) palms.push([x, -1426, 1.25]);
    }
    for (let z = -1700; z <= -1460; z += 36) {
      palms.push([184, z, 1.1], [220, z, 1.1]);
    }
    addPalmCluster(g, palms);
    engine.registerChunk(g, 202, -1572, 350);
  }

  // ==================== 2. REGISTER PHYSICS WALKABLE/DRIVEABLE ZONES ====================
  physics.addDynamicZone('rn_jaily_gate', { minX: 120, maxX: 292, minZ: -626,  maxZ: -384  }, 'بوابة الجيلي وطريق التحدي • ولاية نهر النيل');
  physics.addDynamicZone('rn_shendi',     { minX: 112, maxX: 292, minZ: -856,  maxZ: -618  }, 'مدينة شندي ودار الجعليين • ولاية نهر النيل');
  physics.addDynamicZone('rn_bagrawiya',  { minX: 112, maxX: 342, minZ: -1092, maxZ: -848  }, 'أهرامات البجراوية (مملكة مروي) • نهر النيل');
  physics.addDynamicZone('rn_damer',      { minX: 112, maxX: 292, minZ: -1294, maxZ: -1084 }, 'مدينة الدامر • عاصمة ولاية نهر النيل');
  physics.addDynamicZone('rn_atbara_br',  { minX: 193, maxX: 211, minZ: -1424, maxZ: -1286 }, 'كبري نهر عطبرة • مدخل عطبرة');
  physics.addDynamicZone('rn_atbara',     { minX: 82,  maxX: 322, minZ: -1722, maxZ: -1416 }, 'مدينة عطبرة • مدينة الحديد والنار');

  // ==================== 3. REGISTER GPS NODES, EDGES & TACTICAL MAP DATA ====================
  registerHighwayMapData({
    nodes: [
      { id: 'rn_jaily',     x: 202, z: -515  },
      { id: 'rn_shendi',    x: 202, z: -720  },
      { id: 'rn_bagrawiya', x: 202, z: -965  },
      { id: 'rn_damer',     x: 202, z: -1195 },
      { id: 'rn_bridge',    x: 202, z: -1355 },
      { id: 'rn_atbara_s',  x: 202, z: -1498 },
      { id: 'rn_atbara_c',  x: 202, z: -1568 },
      { id: 'rn_atbara_n',  x: 202, z: -1705 }
    ],
    edges: [
      ['bahri_shamb', 'rn_jaily'],
      ['rn_jaily', 'rn_shendi'],
      ['rn_shendi', 'rn_bagrawiya'],
      ['rn_bagrawiya', 'rn_damer'],
      ['rn_damer', 'rn_bridge'],
      ['rn_bridge', 'rn_atbara_s'],
      ['rn_atbara_s', 'rn_atbara_c'],
      ['rn_atbara_c', 'rn_atbara_n']
    ],
    lands: [
      { x: 202, z: -840,  w: 235, d: 900, color: '#3b2d1d' },
      { x: 202, z: -1572, w: 265, d: 312, color: '#362721' }
    ],
    labels: [
      { x: 202, z: -515,  text: 'بوابة الجيلي (طريق التحدي)', col: '#fbbf24' },
      { x: 202, z: -720,  text: '🌴 شندي • استراحة سفرية',    col: '#4ade80' },
      { x: 256, z: -965,  text: '🏛️ أهرامات البجراوية',       col: '#fde047' },
      { x: 202, z: -1195, text: 'الدامر (عاصمة الولاية)',     col: '#fdba74' },
      { x: 202, z: -1355, text: 'كبري نهر عطبرة',             col: '#7dd3fc' },
      { x: 202, z: -1510, text: '🚌 الميناء البري عطبرة',     col: '#fde047' },
      { x: 202, z: -1590, text: '🚂 عطبرة (الحديد والنار)',   col: '#fca5a5' }
    ],
    bounds: { minZ: -1770 }
  });

  // ==================== 4. REGISTER REST STOPS, FAST POINTS & INTERCITY TRIPS ====================
  engine.registerRestStop({
    id: 'rest_shendi',
    name: 'استراحة وطلمبة شندي السفرية',
    x: 226, z: -720, radius: 15
  });
  engine.registerRestStop({
    id: 'rest_atbara_port',
    name: 'الميناء البري — مدينة عطبرة',
    x: 224, z: -1498, radius: 16
  });

  engine.registerFastPoint({
    id: 'fp_shendi_rest',
    name: 'استراحة وطلمبة شندي السفرية',
    sub: 'ولاية نهر النيل • دار الجعليين + تفويل مجاني',
    x: 202, z: -712, rotY: Math.PI
  });
  engine.registerFastPoint({
    id: 'fp_bagrawiya',
    name: 'أهرامات البجراوية — مملكة مروي',
    sub: 'طريق التحدي القومي • أهرامات كوش التاريخية',
    x: 202, z: -955, rotY: Math.PI
  });
  engine.registerFastPoint({
    id: 'fp_atbara_port',
    name: 'الميناء البري — عطبرة (الحديد والنار)',
    sub: 'سكة حديد السودان • كبري نهر عطبرة',
    x: 202, z: -1492, rotY: Math.PI
  });

  engine.registerHighwayTrip({
    id: 'trip_krt_atbara',
    name: 'رحلة التحدي السفرية: الخرطوم ⇄ شندي ⇄ البجراوية ⇄ عطبرة',
    short: 'طريق التحدي: الخرطوم ← عطبرة',
    totalReward: 1950,
    finishBonus: 450,
    stops: [
      {
        name: 'بوابة الجيلي — مدخل ولاية نهر النيل',
        x: 202, z: -515, radius: 20, reward: 220,
        callout: '«انطلقت رحلة طريق التحدي! عبرنا مصفاة الجيلي ودخلنا ولاية نهر النيل.»'
      },
      {
        name: 'استراحة وطلمبة شندي السفرية',
        x: 202, z: -720, radius: 22, reward: 280, refuel: true,
        callout: '«وصلنا شندي — دار الجعليين! تم التفويل والصيانة.. أمامك أهرامات البجراوية!»'
      },
      {
        name: 'أهرامات البجراوية — مملكة مروي الكوشية',
        x: 202, z: -965, radius: 24, reward: 300,
        callout: '«أهرامات البجراوية على يمينك! تاريخ حضارة كوش العظيمة على طريق التحدي.»'
      },
      {
        name: 'مدينة الدامر — عاصمة ولاية نهر النيل',
        x: 202, z: -1195, radius: 22, reward: 300,
        callout: '«الدامر عاصمة الولاية! فاضل عبور كبري نهر عطبرة وندخل مدينة الحديد والنار!»'
      },
      {
        name: 'الميناء البري — مدينة عطبرة',
        x: 202, z: -1498, radius: 24, reward: 400, refuel: true,
        callout: '«وصلنا الميناء البري في عطبرة بالسلامة! مرحباً بكم في مدينة الحديد والنار!»'
      }
    ]
  });

  engine.registerHighwayTrip({
    id: 'trip_atbara_krt',
    name: 'رحلة العودة السفرية: عطبرة ⇄ شندي ⇄ الخرطوم',
    short: 'عودة التحدي: عطبرة ← الخرطوم',
    totalReward: 1950,
    finishBonus: 450,
    stops: [
      {
        name: 'عبور كبري نهر عطبرة — جنوباً نحو الدامر',
        x: 202, z: -1355, radius: 22, reward: 240,
        callout: '«غادرنا عطبرة عبر كبري نهر عطبرة راجعين للعاصمة.. رافقتكم السلامة!»'
      },
      {
        name: 'أهرامات البجراوية — استراحة سريعة',
        x: 202, z: -965, radius: 24, reward: 280,
        callout: '«مرّينا بأهرامات البجراوية ومواصلين جنوباً نحو شندي.»'
      },
      {
        name: 'استراحة وطلمبة شندي السفرية',
        x: 202, z: -720, radius: 22, reward: 280, refuel: true,
        callout: '«شندي.. تفويل مجاني واستعد للوصول لبوابة الجيلي وبحري!»'
      },
      {
        name: 'بوابة الجيلي — العودة لولاية الخرطوم',
        x: 202, z: -515, radius: 20, reward: 300,
        callout: '«رجعنا ولاية الخرطوم! واصل جنوباً عبر بحري كوبر نحو حي النصر.»'
      },
      {
        name: 'موقف كوبر — الخرطوم بحري',
        x: 202, z: -162, radius: 24, reward: 400,
        callout: '«وصلنا بحري كوبر بالسلامة بعد رحلة ناجحة على طريق التحدي!»'
      }
    ]
  });
}

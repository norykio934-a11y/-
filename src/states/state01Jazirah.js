import * as THREE from 'three';
import { makeArabicSignTexture } from '../khartoumRealism.js';
import { registerHighwayMapData } from '../worldMap.js';

// ==================== STATE #1: AL-JAZIRAH STATE (ولاية الجزيرة — طريق الخرطوم ⇄ ود مدني القومي) ====================
// Connects seamlessly at Soba East (x=369, z=57) -> Al-Baqir Gate (490, 57) -> Al-Masid (490, 280)
// -> Al-Kamlin (490, 480) -> Al-Hasahisa Travel Rest Stop (490, 680) -> Hantoub Bridge over Blue Nile (490, 890)
// -> Wad Madani City (Land Port, Corniche, Central Roundabout, Souq, Grand Mosque, Stadium & Sennar Exit!)
// 100% V81 Mobile Anti-Z-Fighting Safe (subdivided slabs, polygonOffset, Lambert/Phong materials, distance-streamed chunks!)

export function buildState01Jazirah(engine) {
  const { physics, tex } = engine;

  // Shared Mobile-Safe Anti-Z-Fighting Materials
  const sandMat = new THREE.MeshLambertMaterial({
    map: tex.sandGround, color: 0xd9be9a, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
  });
  const farmGreenMat = new THREE.MeshLambertMaterial({
    color: 0x3b7a38, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
  });
  const farmDarkMat = new THREE.MeshLambertMaterial({
    color: 0x2c612a, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
  });
  const canalMat = new THREE.MeshLambertMaterial({
    color: 0x1d6a96, emissive: 0x0a2e45, emissiveIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 0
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
  const creamMat = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xf5ede0 });
  const ochreMat = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xdfb482 });
  const brickMat = new THREE.MeshLambertMaterial({ color: 0xa14d38 });
  const domeGreenMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xeab308 });
  const blueTrimMat = new THREE.MeshLambertMaterial({ color: 0x0369a1 });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c4028 });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x22682f });
  const blueNileMat = new THREE.MeshLambertMaterial({
    color: 0x165b8a, emissive: 0x0c3454, emissiveIntensity: 0.16
  });

  // Helper: Subdivided anti-Z-fighting land slab
  const addLand = (parent, cx, cz, w, d, topY = -0.09, mat = sandMat) => {
    const sx = Math.max(1, Math.min(8, Math.round(w / 45)));
    const sz = Math.max(1, Math.min(8, Math.round(d / 45)));
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, d, sx, 1, sz), mat);
    m.position.set(cx, topY - 1.2, cz);
    parent.add(m);
    return m;
  };

  // Helper: Subdivided highway ribbon
  const addRoad = (parent, cx, cz, w, d, y = 0.11, mat = roadMat) => {
    const sx = Math.max(1, Math.min(8, Math.round(w / 30)));
    const sy = Math.max(1, Math.min(12, Math.round(d / 30)));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d, sx, sy), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, y, cz);
    parent.add(m);
    return m;
  };

  // Helper: Highway Sign Arch or Roadside Sign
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

  // Helper: Quick Sudanese Mosque
  const addMosque = (parent, x, z, title, sub) => {
    const mg = new THREE.Group();
    mg.position.set(x, 0, z);
    const hall = new THREE.Mesh(new THREE.BoxGeometry(15, 5.4, 13), creamMat); hall.position.y = 2.7;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), domeGreenMat); dome.position.y = 5.4;
    const min = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 15, 8), creamMat); min.position.set(8.5, 7.5, -5);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.5, 8), domeGreenMat); cap.position.set(8.5, 16.2, -5);
    mg.add(hall, dome, min, cap);
    if (title) addSignboard(mg, 0, 4.3, 6.8, 6.5, 1.6, title, sub, '#064e3b', '#fde047', 0);
    parent.add(mg);
    physics.addBox(x, z, 15.8, 13.8);
  };

  // Helper: Instanced Tree Cluster (2 draw calls per chunk!)
  const addTreeCluster = (parent, coords) => {
    if (!coords.length) return;
    const trInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 3.8, 6), trunkMat, coords.length);
    const lfInst = new THREE.InstancedMesh(new THREE.SphereGeometry(2.3, 7, 6), leafMat, coords.length);
    const d = new THREE.Object3D();
    for (let i = 0; i < coords.length; i++) {
      const [tx, tz, sc = 1] = coords[i];
      d.position.set(tx, 1.9 * sc, tz); d.scale.set(sc, sc, sc); d.rotation.set(0, 0, 0); d.updateMatrix();
      trInst.setMatrixAt(i, d.matrix);
      d.position.set(tx, 4.4 * sc, tz); d.scale.set(sc * 1.15, sc * 0.85, sc * 1.15); d.updateMatrix();
      lfInst.setMatrixAt(i, d.matrix);
    }
    trInst.instanceMatrix.needsUpdate = true;
    lfInst.instanceMatrix.needsUpdate = true;
    parent.add(trInst, lfInst);
  };

  // Helper: Highway center dashes & yellow edge lines along Z segment
  const addHighwayMarkingsZ = (parent, cx, zStart, zEnd) => {
    const dashes = [];
    for (let z = zStart; z <= zEnd; z += 14) dashes.push(z);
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
    const len = zEnd - zStart + 10;
    const midZ = (zStart + zEnd) * 0.5;
    [-8.2, 8.2].forEach((ox) => {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.28, len), shoulderMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(cx + ox, 0.165, midZ);
      parent.add(line);
    });
  };

  // ==================== CHUNK 0: SOBA EAST -> AL-BAQIR GATE (مدخل ولاية الجزيرة) ====================
  {
    const g = new THREE.Group();
    // Land bridge seamlessly connecting Soba East (maxX=436) to Al-Baqir Highway (x=490)
    addLand(g, 475, 65, 110, 120, -0.09);
    // Connector road flush with Soba East road (z=57, y=0.13)
    addRoad(g, 434, 57, 134, 16, 0.13);
    // Corner junction apron at (490, 57)
    addRoad(g, 490, 88, 18, 78, 0.11);

    // Monumental Al-Baqir Welcome Arch across the Highway at (490, 74)
    const pL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 10.5, 2.2), creamMat); pL.position.set(478, 5.25, 74);
    const pR = pL.clone(); pR.position.x = 502;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(27, 2.4, 2.6), domeGreenMat); beam.position.set(490, 10.2, 74);
    const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(27.4, 0.45, 2.8), goldMat); goldTrim.position.set(490, 8.9, 74);
    g.add(pL, pR, beam, goldTrim);
    addSignboard(g, 490, 10.2, 72.5, 18.5, 2.4, 'مرحباً بكم في ولاية الجزيرة', 'طريق الخرطوم – ود مدني القومي • الباقير', '#064e3b', '#fde047', Math.PI);
    addSignboard(g, 490, 10.2, 75.5, 18.5, 2.4, 'وداعاً ولاية الجزيرة • الخرطوم 186 كم', 'رافقتكم السلامة • طريق سوبا – حي النصر', '#0c4a6e', '#38bdf8', 0);
    physics.addBox(478, 74, 2.6, 2.6);
    physics.addBox(502, 74, 2.6, 2.6);

    // Checkpoint booth & roadside directional sign at Soba turnoff
    const booth = new THREE.Mesh(new THREE.BoxGeometry(4.5, 3.4, 5.2), creamMat); booth.position.set(473, 1.7, 79);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.4, 6.0), blueTrimMat); roof.position.set(473, 3.6, 79);
    g.add(booth, roof);
    physics.addBox(473, 79, 5.0, 5.6);

    addSignboard(g, 412, 4.6, 46, 8.2, 2.1, '◀ طريق مدني وولاية الجزيرة', 'الباقير • الكاملين • الحصاحيصا • ود مدني', '#065f46', '#fde047', 0);

    addTreeCluster(g, [
      [464, 34, 1.1], [472, 98, 1.0], [512, 42, 1.2], [516, 94, 1.0], [450, 78, 0.9]
    ]);
    engine.registerChunk(g, 475, 65, 280);
  }

  // ==================== CHUNK 1: AL-MASID & AL-JAZIRAH AGRICULTURAL SCHEME (المسيد ومشروع الجزيرة) ====================
  {
    const g = new THREE.Group();
    addLand(g, 490, 250, 220, 265, -0.09);
    addRoad(g, 490, 250, 18, 266, 0.11);
    addHighwayMarkingsZ(g, 490, 128, 376);

    // Lush Green Al-Jazirah Scheme Farms + Irrigation Canals (الترع) on both sides!
    [180, 250, 320].forEach((fz, idx) => {
      const fL = new THREE.Mesh(new THREE.PlaneGeometry(78, 56, 3, 2), idx % 2 === 0 ? farmGreenMat : farmDarkMat);
      fL.rotation.x = -Math.PI / 2; fL.position.set(434, -0.01, fz);
      const fR = new THREE.Mesh(new THREE.PlaneGeometry(78, 56, 3, 2), idx % 2 === 1 ? farmGreenMat : farmDarkMat);
      fR.rotation.x = -Math.PI / 2; fR.position.set(546, -0.01, fz);
      g.add(fL, fR);
    });
    // Irrigation Canal parallel to the highway
    const canal = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 250, 1, 6), canalMat);
    canal.rotation.x = -Math.PI / 2; canal.position.set(473, 0.01, 250);
    g.add(canal);

    // Al-Masid Village Mosque & Roadside Houses (z = 280)
    addMosque(g, 522, 276, 'مسجد المسيد العتيق', 'ولاية الجزيرة • طريق مدني');
    [[518, 248, 12, 4.4, 10], [520, 306, 14, 4.8, 11], [456, 284, 12, 4.2, 10]].forEach(([bx, bz, bw, bh, bd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), ochreMat);
      m.position.set(bx, bh * 0.5, bz);
      g.add(m);
      physics.addBox(bx, bz, bw + 0.6, bd + 0.6);
    });
    addSignboard(g, 504, 4.2, 266, 7.6, 1.9, 'منطقة المسيد — ولاية الجزيرة', 'ود مدني 135 كم • خفّف السرعة', '#064e3b', '#fde047', -Math.PI / 2);

    const trees = [];
    for (let z = 140; z <= 360; z += 26) {
      trees.push([466, z, 1.05], [508, z + 10, 1.1]);
    }
    addTreeCluster(g, trees);
    engine.registerChunk(g, 490, 250, 280);
  }

  // ==================== CHUNK 2: AL-KAMLIN HIGHWAY TOWN (الكاملين وسوق الطريق) ====================
  {
    const g = new THREE.Group();
    addLand(g, 490, 480, 220, 205, -0.09);
    addRoad(g, 490, 480, 18, 206, 0.11);
    addHighwayMarkingsZ(g, 490, 384, 578);

    // Agricultural Scheme Plots
    [430, 530].forEach((fz, idx) => {
      const fL = new THREE.Mesh(new THREE.PlaneGeometry(76, 72, 3, 2), idx === 0 ? farmDarkMat : farmGreenMat);
      fL.rotation.x = -Math.PI / 2; fL.position.set(432, -0.01, fz);
      const fR = new THREE.Mesh(new THREE.PlaneGeometry(76, 72, 3, 2), idx === 1 ? farmDarkMat : farmGreenMat);
      fR.rotation.x = -Math.PI / 2; fR.position.set(548, -0.01, fz);
      g.add(fL, fR);
    });

    // Al-Kamlin Market Stalls & Tea Rest Shade (z = 480)
    [[464, 466, 14, 4.8, 12], [464, 494, 14, 5.2, 12], [518, 474, 15, 5.0, 14], [520, 502, 13, 4.4, 10]].forEach(([bx, bz, bw, bh, bd], idx) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), idx % 2 === 0 ? creamMat : ochreMat);
      b.position.set(bx, bh * 0.5, bz);
      g.add(b);
      physics.addBox(bx, bz, bw + 0.6, bd + 0.6);
    });
    addSignboard(g, 474, 5.4, 480, 8.2, 2.0, 'سوق الكاملين — ولاية الجزيرة', 'محطة ركاب وشاي الطريق القومي', '#7c2d12', '#fde047', Math.PI / 2);
    addSignboard(g, 504, 4.2, 460, 7.6, 1.9, 'الكاملين • ود مدني 90 كم', 'الحصاحيصا ← كبري حنتوب ← مدني', '#065f46', '#fde047', -Math.PI / 2);

    const trees = [];
    for (let z = 395; z <= 565; z += 28) {
      trees.push([472, z, 1.0], [508, z + 12, 1.15]);
    }
    addTreeCluster(g, trees);
    engine.registerChunk(g, 490, 480, 280);
  }

  // ==================== CHUNK 3: AL-HASAHISA TRAVEL REST STOP & FUEL STATION (الحصاحيصا) ====================
  {
    const g = new THREE.Group();
    addLand(g, 490, 695, 220, 235, -0.09);
    addRoad(g, 490, 695, 18, 236, 0.11);
    addHighwayMarkingsZ(g, 490, 586, 804);

    // Wide Paved Service Apron for Al-Hasahisa Fuel & Travel Rest Stop (East side x=518, z=680)
    addRoad(g, 520, 680, 44, 52, 0.105);
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(20, 0.7, 26), domeGreenMat); canopyRoof.position.set(524, 6.2, 680);
    const canopyBand = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.5, 26.4), goldMat); canopyBand.position.set(524, 5.7, 680);
    g.add(canopyRoof, canopyBand);
    [[516, 670], [532, 670], [516, 690], [532, 690]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 6.0, 8), creamMat);
      col.position.set(px, 3.0, pz);
      g.add(col);
      physics.addBox(px, pz, 1.1, 1.1);
    });
    // Fuel pumps & travel restaurant
    [[524, 674], [524, 686]].forEach(([px, pz]) => {
      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.8), goldMat); pump.position.set(px, 0.9, pz);
      g.add(pump);
    });
    const restBldg = new THREE.Mesh(new THREE.BoxGeometry(10, 4.6, 22), creamMat); restBldg.position.set(542, 2.3, 680);
    g.add(restBldg);
    physics.addBox(542, 680, 10.6, 22.6);
    addSignboard(g, 513.5, 6.1, 680, 13.5, 2.2, '⛽ استراحة وطلمبة الحصاحيصا السفرية', 'تفويل وصيانة مجانية + شاي وجبنة للمسافرين', '#064e3b', '#fde047', -Math.PI / 2);

    // Glowing Green Rest/Refuel Floor Marker
    const serviceRing = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 5.4, 24),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false })
    );
    serviceRing.rotation.x = -Math.PI / 2;
    serviceRing.position.set(514, 0.21, 680);
    g.add(serviceRing);

    // West side Mosque & Hasahisa Town Houses
    addMosque(g, 456, 682, 'مسجد الحصاحيصا الكبير', 'محلية الحصاحيصا • ولاية الجزيرة');
    [[458, 646, 14, 5.2, 12], [458, 720, 15, 4.8, 12]].forEach(([bx, bz, bw, bh, bd]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), ochreMat);
      b.position.set(bx, bh * 0.5, bz);
      g.add(b);
      physics.addBox(bx, bz, bw + 0.6, bd + 0.6);
    });

    addTreeCluster(g, [
      [472, 616, 1.1], [472, 748, 1.1], [508, 624, 1.15], [508, 738, 1.1], [536, 646, 1.0], [536, 714, 1.0]
    ]);
    engine.registerChunk(g, 490, 695, 290);
  }

  // ==================== CHUNK 4: HANTOUB BRIDGE OVER BLUE NILE (كبري حنتوب • النيل الأزرق) ====================
  {
    const g = new THREE.Group();
    // Dedicated shimmering Blue Nile River Basin between Hasahisa (z=812) and Wad Madani (z=962)
    const river = new THREE.Mesh(new THREE.PlaneGeometry(540, 162, 10, 4), blueNileMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(490, -2.10, 887);
    g.add(river);
    engine.registerWaterMesh(river);

    // Iconic Hantoub Bridge Deck (z = 808 -> 966, flush at y = 0.11!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.52, 160), bridgeMat);
    deck.position.set(490, -0.15, 887);
    g.add(deck);
    addHighwayMarkingsZ(g, 490, 816, 956);

    // Steel Side Guardrails + Overhead Steel Truss Arches (signature look of Hantoub Bridge!)
    [-9.2, 9.2].forEach((ox) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 158), steelMat);
      rail.position.set(490 + ox, 0.72, 887);
      g.add(rail);
      for (let pz = 824; pz <= 950; pz += 18) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.2, 0.6), steelMat);
        post.position.set(490 + ox, 3.1, pz);
        g.add(post);
      }
      const topChord = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 128), steelMat);
      topChord.position.set(490 + ox, 6.2, 887);
      g.add(topChord);
    });
    // Cross-bracing overhead beams & Bridge Entrance Sign
    for (let pz = 824; pz <= 950; pz += 18) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.55, 0.55), goldMat);
      cross.position.set(490, 6.2, pz);
      g.add(cross);
    }
    // Concrete River Piers
    [840, 887, 934].forEach((pz) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(20, 4.2, 3.2), creamMat);
      pier.position.set(490, -2.2, pz);
      g.add(pier);
    });
    addSignboard(g, 490, 7.6, 824, 15.0, 2.0, 'كبري حنتوب — النيل الأزرق', 'مدخل مدينة ود مدني • حاضرة ولاية الجزيرة', '#0c4a6e', '#fde047', Math.PI);
    addSignboard(g, 490, 7.6, 950, 15.0, 2.0, 'كبري حنتوب • طريق الخرطوم القومي', 'الحصاحيصا ← الكاملين ← الخرطوم', '#064e3b', '#fde047', 0);

    engine.registerChunk(g, 490, 887, 290);
  }

  // ==================== CHUNK 5: WAD MADANI CITY — CAPITAL OF AL-JAZIRAH (مدينة ود مدني) ====================
  {
    const g = new THREE.Group();
    // Wide Wad Madani City Land Platform (x=365..615, z=960..1250)
    addLand(g, 490, 1105, 260, 292, -0.09);

    // Main Wad Madani Avenues:
    // 1. North-South Main Boulevard (Hantoub Bridge -> Land Port -> Roundabout -> Sennar Exit)
    addRoad(g, 490, 1105, 18, 286, 0.11);
    addHighwayMarkingsZ(g, 490, 968, 1236);
    // 2. Wad Madani Nile Corniche Boulevard (z = 982)
    addRoad(g, 490, 982, 220, 15, 0.13);
    // 3. Central Wad Madani Cross Avenue (Souq <-> Roundabout <-> Stadium, z = 1110)
    addRoad(g, 490, 1110, 220, 16, 0.13);

    // A) Wad Madani Intercity Land Port (الميناء البري — ود مدني, East of Main Blvd at x=532, z=1022)
    addRoad(g, 526, 1022, 56, 46, 0.105);
    const termMain = new THREE.Mesh(new THREE.BoxGeometry(16, 6.4, 34), creamMat); termMain.position.set(550, 3.2, 1022);
    const termRoof = new THREE.Mesh(new THREE.BoxGeometry(24, 0.7, 38), blueTrimMat); termRoof.position.set(540, 6.6, 1022);
    const termBand = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.5, 38.4), goldMat); termBand.position.set(540, 6.1, 1022);
    g.add(termMain, termRoof, termBand);
    physics.addBox(550, 1022, 16.8, 34.8);
    addSignboard(g, 527.5, 6.4, 1022, 16.5, 2.4, '🚌 الميناء البري — ود مدني', 'سفريات الخرطوم • سنار • القضارف • بورتسودان', '#0c4a6e', '#fde047', -Math.PI / 2);

    // Parked Intercity Travel Bus Props inside Land Port
    [1008, 1036].forEach((bz, i) => {
      const bus = new THREE.Group();
      bus.position.set(534, 0, bz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.1, 2.8), i === 0 ? creamMat : blueTrimMat); body.position.y = 1.9;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 2.85), goldMat); stripe.position.y = 1.65;
      bus.add(body, stripe);
      g.add(bus);
      physics.addBox(534, bz, 11.0, 3.2);
    });

    // Rest/Refuel Ring at Wad Madani Land Port
    const lpRing = new THREE.Mesh(
      new THREE.RingGeometry(4.8, 5.8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.82, depthWrite: false })
    );
    lpRing.rotation.x = -Math.PI / 2;
    lpRing.position.set(512, 0.21, 1022);
    g.add(lpRing);

    // B) Central Al-Jazirah Monument Roundabout (صينية ود مدني — x=490, z=1110)
    const rBase = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.8, 0.45, 20), farmGreenMat); rBase.position.set(490, 0.22, 1110);
    const rPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.2, 3.2, 12), creamMat); rPlinth.position.set(490, 1.8, 1110);
    const rOrb = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 0), goldMat); rOrb.position.set(490, 5.4, 1110);
    g.add(rBase, rPlinth, rOrb);
    physics.addBox(490, 1110, 6.2, 6.2);

    // C) Wad Madani Grand Mosque & Historic Market (سوق ود مدني والجامع العتيق — West side x=426, z=1076..1150)
    addMosque(g, 434, 1072, 'جامع ود مدني العتيق', 'قلب مدينة ود مدني • ولاية الجزيرة');
    [
      [410, 1138, 24, 6.5, 16, creamMat],
      [444, 1140, 22, 7.5, 16, ochreMat],
      [412, 1028, 22, 6.0, 18, brickMat],
      [448, 1026, 20, 7.8, 16, creamMat],
      [548, 1076, 20, 7.2, 16, ochreMat],
      [536, 1192, 24, 6.4, 18, creamMat],
      [436, 1192, 24, 6.2, 18, ochreMat]
    ].forEach(([bx, bz, bw, bh, bd, mat]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
      m.position.set(bx, bh * 0.5, bz);
      g.add(m);
      physics.addBox(bx, bz, bw + 0.6, bd + 0.6);
    });
    addSignboard(g, 428, 6.2, 1126, 11.0, 2.2, 'سوق ود مدني الكبير', 'وسط المدينة • شارع الجمهورية', '#7c2d12', '#fde047', 0);

    // D) Wad Madani Stadium (إستاد ود مدني — East side x=562, z=1148)
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(42, 30), farmGreenMat);
    pitch.rotation.x = -Math.PI / 2; pitch.position.set(568, 0.04, 1152);
    const stN = new THREE.Mesh(new THREE.BoxGeometry(46, 7.5, 6), creamMat); stN.position.set(568, 3.75, 1133);
    const stS = new THREE.Mesh(new THREE.BoxGeometry(46, 7.5, 6), creamMat); stS.position.set(568, 3.75, 1171);
    const stE = new THREE.Mesh(new THREE.BoxGeometry(6, 7.5, 36), creamMat); stE.position.set(594, 3.75, 1152);
    g.add(pitch, stN, stS, stE);
    physics.addBox(568, 1133, 46.5, 6.5);
    physics.addBox(568, 1171, 46.5, 6.5);
    physics.addBox(594, 1152, 6.5, 36.5);
    addSignboard(g, 546, 6.5, 1130, 10.5, 2.1, 'إستاد ود مدني الرياضي', 'حاضرة ولاية الجزيرة', '#14532d', '#fde047', -Math.PI / 2);

    // E) Southern Highway Exit Gate (Ready for State #2: Sennar & Gedaref!)
    const exL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 8.8, 1.8), steelMat); exL.position.set(479, 4.4, 1236);
    const exR = exL.clone(); exR.position.x = 501;
    const exTop = new THREE.Mesh(new THREE.BoxGeometry(24, 2.2, 2.0), blueTrimMat); exTop.position.set(490, 8.4, 1236);
    g.add(exL, exR, exTop);
    addSignboard(g, 490, 8.4, 1234.8, 17.5, 2.2, '◀ طريق ولاية سنار القومي (مفتوح الآن!)', 'الحاج عبد الله • مصنع سكر سنار • خزان سنار • سنجة', '#065f46', '#fde047', Math.PI);
    physics.addBox(479, 1236, 2.2, 2.2);
    physics.addBox(501, 1236, 2.2, 2.2);

    // Corniche Palms & City Shade Trees
    const trees = [];
    for (let x = 392; x <= 588; x += 22) {
      if (Math.abs(x - 490) > 14) trees.push([x, 968, 1.2]);
    }
    for (let z = 1004; z <= 1220; z += 36) {
      trees.push([474, z, 1.05], [506, z, 1.05]);
    }
    addTreeCluster(g, trees);
    engine.registerChunk(g, 490, 1105, 340);
  }

  // ==================== 2. REGISTER PHYSICS WALKABLE/DRIVEABLE ZONES ====================
  physics.addDynamicZone('jazirah_connector', { minX: 360, maxX: 520, minZ: 44,  maxZ: 120  }, 'بوابة الباقير • مدخل ولاية الجزيرة');
  physics.addDynamicZone('jazirah_masid',     { minX: 400, maxX: 580, minZ: 112, maxZ: 382  }, 'المسيد ومشروع الجزيرة • طريق مدني القومي');
  physics.addDynamicZone('jazirah_kamlin',    { minX: 400, maxX: 580, minZ: 374, maxZ: 584  }, 'سوق الكاملين • ولاية الجزيرة');
  physics.addDynamicZone('jazirah_hasahisa',  { minX: 400, maxX: 580, minZ: 576, maxZ: 814  }, 'الحصاحيصا • استراحة الطريق القومي');
  physics.addDynamicZone('hantoub_bridge',    { minX: 481, maxX: 499, minZ: 806, maxZ: 968  }, 'كبري حنتوب • النيل الأزرق — ود مدني');
  physics.addDynamicZone('wad_madani_city',   { minX: 372, maxX: 608, minZ: 960, maxZ: 1244 }, 'مدينة ود مدني • عاصمة ولاية الجزيرة');

  // ==================== 3. REGISTER GPS NODES, EDGES & TACTICAL MAP DATA ====================
  registerHighwayMapData({
    nodes: [
      { id: 'jz_baqir',    x: 490, z: 57   },
      { id: 'jz_masid',    x: 490, z: 280  },
      { id: 'jz_kamlin',   x: 490, z: 480  },
      { id: 'jz_hasahisa', x: 490, z: 680  },
      { id: 'jz_hantoub',  x: 490, z: 887  },
      { id: 'jz_madani_n', x: 490, z: 1022 },
      { id: 'jz_madani_c', x: 490, z: 1110 },
      { id: 'jz_madani_s', x: 490, z: 1228 }
    ],
    edges: [
      ['soba_plant', 'jz_baqir'],
      ['jz_baqir', 'jz_masid'],
      ['jz_masid', 'jz_kamlin'],
      ['jz_kamlin', 'jz_hasahisa'],
      ['jz_hasahisa', 'jz_hantoub'],
      ['jz_hantoub', 'jz_madani_n'],
      ['jz_madani_n', 'jz_madani_c'],
      ['jz_madani_c', 'jz_madani_s']
    ],
    lands: [
      { x: 490, z: 440,  w: 220, d: 740, color: '#1b3b2c' },
      { x: 490, z: 1105, w: 260, d: 292, color: '#1e2f29' }
    ],
    labels: [
      { x: 490, z: 74,   text: 'بوابة الباقير (الجزيرة)', col: '#4ade80' },
      { x: 490, z: 280,  text: 'المسيد',                  col: '#86efac' },
      { x: 490, z: 480,  text: 'الكاملين',                col: '#fde047' },
      { x: 490, z: 680,  text: '⛽ استراحة الحصاحيصا',    col: '#4ade80' },
      { x: 490, z: 887,  text: 'كبري حنتوب',              col: '#7dd3fc' },
      { x: 490, z: 1022, text: '🚌 الميناء البري ود مدني', col: '#fde047' },
      { x: 490, z: 1120, text: '🏙️ مدينة ود مدني',        col: '#4ade80' }
    ],
    bounds: { maxX: 660, maxZ: 1290 }
  });

  // ==================== 4. REGISTER REST STOPS, FAST POINTS & INTERCITY TRIPS ====================
  engine.registerRestStop({
    id: 'rest_hasahisa',
    name: 'استراحة وطلمبة الحصاحيصا السفرية',
    x: 514, z: 680, radius: 14
  });
  engine.registerRestStop({
    id: 'rest_madani_port',
    name: 'الميناء البري — ود مدني',
    x: 512, z: 1022, radius: 15
  });

  engine.registerFastPoint({
    id: 'fp_baqir_gate',
    name: 'بوابة الباقير — مدخل طريق مدني',
    sub: 'بداية طريق الخرطوم – ود مدني القومي',
    x: 490, z: 62, rotY: 0
  });
  engine.registerFastPoint({
    id: 'fp_hasahisa_rest',
    name: 'استراحة وطلمبة الحصاحيصا السفرية',
    sub: 'منتصف طريق الجزيرة + تفويل مجاني',
    x: 490, z: 672, rotY: 0
  });
  engine.registerFastPoint({
    id: 'fp_wad_madani',
    name: 'الميناء البري — مدينة ود مدني',
    sub: 'عاصمة ولاية الجزيرة • بعد كبري حنتوب',
    x: 490, z: 1018, rotY: 0
  });

  engine.registerHighwayTrip({
    id: 'trip_krt_madani',
    name: 'رحلة سفرية: الخرطوم ⇄ ود مدني (ولاية الجزيرة)',
    short: 'الخرطوم ← ود مدني',
    totalReward: 1650,
    finishBonus: 350,
    stops: [
      {
        name: 'بوابة الباقير — مدخل ولاية الجزيرة',
        x: 490, z: 74, radius: 18, reward: 200,
        callout: '«وصلنا بوابة الباقير.. حمداً لله على السلامة ودخلنا ولاية الجزيرة! الطريق قدامك مفتوح للمسيد.»'
      },
      {
        name: 'محطة المسيد — مشروع الجزيرة',
        x: 490, z: 280, radius: 18, reward: 220,
        callout: '«المسيد ومزارع مشروع الجزيرة! واصل سيدة نحو سوق الكاملين.»'
      },
      {
        name: 'سوق الكاملين — الطريق القومي',
        x: 490, z: 480, radius: 18, reward: 240,
        callout: '«محطة الكاملين! نزلوا الركاب وشيلوا ناس الحصاحيصا وود مدني.»'
      },
      {
        name: 'استراحة وطلمبة الحصاحيصا السفرية',
        x: 490, z: 680, radius: 22, reward: 260, refuel: true,
        callout: '«استراحة الحصاحيصا! تم تفويل البص وتظبيط الماكينة.. فاضل كبري حنتوب وندخل ود مدني!»'
      },
      {
        name: 'الميناء البري — مدينة ود مدني',
        x: 490, z: 1022, radius: 22, reward: 380, refuel: true,
        callout: '«وصلنا الميناء البري في ود مدني بالسلامة! أهلاً بكم في حاضرة ولاية الجزيرة!»'
      }
    ]
  });

  engine.registerHighwayTrip({
    id: 'trip_madani_krt',
    name: 'رحلة العودة السفرية: ود مدني ⇄ الخرطوم',
    short: 'ود مدني ← الخرطوم',
    totalReward: 1650,
    finishBonus: 350,
    stops: [
      {
        name: 'عبور كبري حنتوب — النيل الأزرق',
        x: 490, z: 887, radius: 20, reward: 220,
        callout: '«عبرنا كبري حنتوب الجميل راجعين للخرطوم.. رافقتكم السلامة!»'
      },
      {
        name: 'استراحة وطلمبة الحصاحيصا السفرية',
        x: 490, z: 680, radius: 22, reward: 240, refuel: true,
        callout: '«الحصاحيصا.. تفويل سريع وواصلين نحو الكاملين والباقير!»'
      },
      {
        name: 'سوق الكاملين — طريق العودة',
        x: 490, z: 480, radius: 18, reward: 240,
        callout: '«الكاملين.. الطريق مفتوح قدامك لحد بوابة الباقير وسوبا شرق!»'
      },
      {
        name: 'بوابة الباقير — العودة لولاية الخرطوم',
        x: 490, z: 74, radius: 20, reward: 260,
        callout: '«رجعنا حدود ولاية الخرطوم! اتجه غرباً عبر سوبا شرق نحو حي النصر.»'
      },
      {
        name: 'موقف حي النصر — شارع 105 (الخرطوم)',
        x: 228, z: 22, radius: 22, reward: 340,
        callout: '«وصلنا حي النصر بالسلامة بعد رحلة سفرية ناجحة من ود مدني!»'
      }
    ]
  });
}

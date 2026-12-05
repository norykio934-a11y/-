import * as THREE from 'three';
import { makeArabicSignTexture } from '../khartoumRealism.js';
import { registerHighwayMapData } from '../worldMap.js';

// ==================== STATE #2: SENNAR STATE (ولاية سنار — طريق مدني ⇄ الحاج عبد الله ⇄ سنار ⇄ خزان سنار ⇄ سنجة) ====================
// Connects seamlessly at Wad Madani Southern Exit (x=490, z=1244):
// - Al-Hajj Abdallah & Sennar Welcome Gate (z = 1295)
// - Sugarcane Plantations & Sennar Sugar Factory (مصنع سكر سنار, z = 1555)
// - Sennar Junction Travel Rest Stop & Railway Crossing (استراحة سنار التقاطع, z = 1620)
// - Historic Sennar Dam (1925) over Blue Nile Reservoir & Spillway Arches (خزان سنار, z = 1820)
// - Singa City — Capital of Sennar State (الميناء البري، صينية السلطنة الزرقاء، جنائن المانجو، السوق، الإستاد، ومخرج الدمازين!)
// 100% Mobile Anti-Z-Fighting Safe + Distance-Streamed Chunks (0 FPS drop!)

export function buildState02Sennar(engine) {
  const { physics, tex } = engine;

  // Mobile-Safe Anti-Z-Fighting Materials (Lambert + PolygonOffset)
  const earthMat = new THREE.MeshLambertMaterial({
    map: tex.sandGround, color: 0xc8ae84, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
  });
  const caneGreenMat = new THREE.MeshLambertMaterial({
    color: 0x2f7d32, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
  });
  const orchardMat = new THREE.MeshLambertMaterial({
    color: 0x1f6128, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
  });
  const roadMat = new THREE.MeshLambertMaterial({
    map: tex.asphaltAlbedo, color: 0xd6d6d6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
  });
  const damStoneMat = new THREE.MeshLambertMaterial({
    map: tex.bridgeAlbedo || tex.asphaltAlbedo, color: 0x9ca3af, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  const damRoadMat = new THREE.MeshLambertMaterial({
    map: tex.asphaltAlbedo, color: 0xcbd5e1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
  });
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8
  });
  const shoulderMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7
  });
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe, transparent: true, opacity: 0.72
  });
  const creamMat = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xf4ece0 });
  const ochreMat = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xd9ad7c });
  const brickMat = new THREE.MeshLambertMaterial({ color: 0x9a4834 });
  const funjBlueMat = new THREE.MeshLambertMaterial({ color: 0x0e4d82 }); // السلطنة الزرقاء
  const domeGreenMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xeab308 });
  const redStripeMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x523722 });
  const mangoLeafMat = new THREE.MeshLambertMaterial({ color: 0x1b5e20 });
  const blueNileMat = new THREE.MeshLambertMaterial({
    color: 0x11527d, emissive: 0x082a45, emissiveIntensity: 0.16
  });

  const addLand = (parent, cx, cz, w, d, topY = -0.09, mat = earthMat) => {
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

  const addTreeCluster = (parent, coords) => {
    if (!coords.length) return;
    const trInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.46, 4.0, 6), trunkMat, coords.length);
    const lfInst = new THREE.InstancedMesh(new THREE.SphereGeometry(2.6, 7, 6), mangoLeafMat, coords.length);
    const d = new THREE.Object3D();
    for (let i = 0; i < coords.length; i++) {
      const [tx, tz, sc = 1] = coords[i];
      d.position.set(tx, 2.0 * sc, tz); d.scale.set(sc, sc, sc); d.rotation.set(0, 0, 0); d.updateMatrix();
      trInst.setMatrixAt(i, d.matrix);
      d.position.set(tx, 4.7 * sc, tz); d.scale.set(sc * 1.25, sc * 0.9, sc * 1.25); d.updateMatrix();
      lfInst.setMatrixAt(i, d.matrix);
    }
    trInst.instanceMatrix.needsUpdate = true;
    lfInst.instanceMatrix.needsUpdate = true;
    parent.add(trInst, lfInst);
  };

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

  // ==================== CHUNK 0: SENNAR WELCOME GATE & AL-HAJJ ABDALLAH (بوابة ولاية سنار • الحاج عبد الله) ====================
  {
    const g = new THREE.Group();
    addLand(g, 490, 1365, 225, 245, -0.09);
    addRoad(g, 490, 1365, 18, 248, 0.11);
    addHighwayMarkingsZ(g, 490, 1248, 1480);

    // Monumental Sennar State Welcome Arch (السلطنة الزرقاء) at z = 1295
    const pL = new THREE.Mesh(new THREE.BoxGeometry(2.3, 10.8, 2.3), creamMat); pL.position.set(478, 5.4, 1295);
    const pR = pL.clone(); pR.position.x = 502;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(27.2, 2.6, 2.8), funjBlueMat); beam.position.set(490, 10.4, 1295);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(27.6, 0.5, 3.0), goldMat); goldBand.position.set(490, 9.0, 1295);
    g.add(pL, pR, beam, goldBand);
    addSignboard(g, 490, 10.4, 1293.5, 19.0, 2.5, 'مرحباً بكم في ولاية سنار', 'أرض السلطنة الزرقاء • الحاج عبد الله ← سنار ← سنجة', '#0c4a6e', '#fde047', Math.PI);
    addSignboard(g, 490, 10.4, 1296.5, 19.0, 2.5, 'وداعاً ولاية سنار • نحو ود مدني والخرطوم', 'رافقتكم السلامة • ولاية الجزيرة أمامك', '#064e3b', '#fde047', 0);
    physics.addBox(478, 1295, 2.7, 2.7);
    physics.addBox(502, 1295, 2.7, 2.7);

    // Border Booth
    const booth = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.4, 5.4), creamMat); booth.position.set(507, 1.7, 1300);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.4, 6.2), funjBlueMat); roof.position.set(507, 3.6, 1300);
    g.add(booth, roof);
    physics.addBox(507, 1300, 5.2, 5.8);

    // Sugarcane Plantations & Al-Hajj Abdallah Roadside Village (z = 1395)
    [1350, 1435].forEach((fz, idx) => {
      const fL = new THREE.Mesh(new THREE.PlaneGeometry(78, 66, 3, 2), idx % 2 === 0 ? caneGreenMat : orchardMat);
      fL.rotation.x = -Math.PI / 2; fL.position.set(434, -0.01, fz);
      const fR = new THREE.Mesh(new THREE.PlaneGeometry(78, 66, 3, 2), idx % 2 === 1 ? caneGreenMat : orchardMat);
      fR.rotation.x = -Math.PI / 2; fR.position.set(546, -0.01, fz);
      g.add(fL, fR);
    });
    addMosque(g, 456, 1398, 'مسجد الحاج عبد الله', 'طريق ود مدني – سنار القومي');
    [[518, 1388, 14, 4.6, 11], [520, 1418, 13, 4.4, 11]].forEach(([bx, bz, bw, bh, bd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), ochreMat);
      m.position.set(bx, bh * 0.5, bz);
      g.add(m);
      physics.addBox(bx, bz, bw + 0.6, bd + 0.6);
    });

    const trees = [];
    for (let z = 1265; z <= 1470; z += 26) {
      if (Math.abs(z - 1295) > 16) trees.push([470, z, 1.1], [510, z + 10, 1.15]);
    }
    addTreeCluster(g, trees);
    engine.registerChunk(g, 490, 1365, 290);
  }

  // ==================== CHUNK 1: SENNAR SUGAR FACTORY & SENNAR JUNCTION REST STOP (مصنع سكر سنار والتقاطع) ====================
  {
    const g = new THREE.Group();
    addLand(g, 490, 1605, 235, 245, -0.09);
    addRoad(g, 490, 1605, 18, 248, 0.11);
    addHighwayMarkingsZ(g, 490, 1490, 1718);

    // A) Sennar Sugar Factory Complex (West side x=428, z=1555)
    const millHall = new THREE.Mesh(new THREE.BoxGeometry(36, 11.5, 44), steelMat); millHall.position.set(428, 5.75, 1555);
    const millRoof = new THREE.Mesh(new THREE.BoxGeometry(38, 0.9, 46), funjBlueMat); millRoof.position.set(428, 11.9, 1555);
    g.add(millHall, millRoof);
    physics.addBox(428, 1555, 37, 45);
    // Iconic Twin Smokestacks + Sugar Silos
    [[416, 1540], [416, 1570]].forEach(([sx, sz]) => {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 26, 10), creamMat); stack.position.set(sx, 13, sz);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.65, 3.2, 10), redStripeMat); band.position.set(sx, 22.5, sz);
      g.add(stack, band);
    });
    [[454, 1542], [454, 1558], [454, 1574]].forEach(([sx, sz]) => {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 13, 12), creamMat); silo.position.set(sx, 6.5, sz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.6, 12), steelMat); cap.position.set(sx, 14.3, sz);
      g.add(silo, cap);
      physics.addBox(sx, sz, 9.2, 9.2);
    });
    addSignboard(g, 464, 7.2, 1555, 15.0, 2.3, 'مصنع سكر سنار القومي', 'إنتاج السكر والطاقة • ولاية سنار', '#1e3a8a', '#fde047', Math.PI / 2);

    // B) Sennar Junction Travel Rest Stop & Fuel Station (East side x=524, z=1620)
    addRoad(g, 520, 1620, 46, 54, 0.105);
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(20, 0.7, 26), funjBlueMat); canopyRoof.position.set(524, 6.2, 1620);
    const canopyBand = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.5, 26.4), goldMat); canopyBand.position.set(524, 5.7, 1620);
    g.add(canopyRoof, canopyBand);
    [[516, 1610], [532, 1610], [516, 1630], [532, 1630]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 6.0, 8), creamMat); col.position.set(px, 3.0, pz);
      g.add(col);
      physics.addBox(px, pz, 1.1, 1.1);
    });
    [[524, 1614], [524, 1626]].forEach(([px, pz]) => {
      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.8), goldMat); pump.position.set(px, 0.9, pz);
      g.add(pump);
    });
    const restHall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.6, 24), creamMat); restHall.position.set(542, 2.3, 1620);
    g.add(restHall);
    physics.addBox(542, 1620, 10.6, 24.6);
    addSignboard(g, 513.5, 6.1, 1620, 14.0, 2.2, '⛽ استراحة وطلمبة سنار التقاطع', 'تفويل وصيانة مجانية + قهوة وشاي سنار', '#0c4a6e', '#fde047', -Math.PI / 2);

    // Rest/Refuel Glow Ring
    const sRing = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 5.4, 24),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false })
    );
    sRing.rotation.x = -Math.PI / 2;
    sRing.position.set(514, 0.21, 1620);
    g.add(sRing);

    // C) Historic Sennar Railway Crossing Strip & Westward Spur Sign (z = 1682)
    [-0.9, 0.9].forEach((rz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(180, 0.14, 0.24), steelMat);
      rail.position.set(490, 0.16, 1682 + rz);
      g.add(rail);
    });
    addSignboard(g, 474, 4.8, 1682, 10.5, 2.1, '🚂 تقاطع سكة حديد سنار — كوستي', 'انتبه! أمامك خزان سنار التاريخي', '#7c2d12', '#fde047', Math.PI / 2);

    addTreeCluster(g, [
      [512, 1525, 1.15], [516, 1562, 1.2], [510, 1670, 1.1], [468, 1646, 1.15], [468, 1704, 1.1]
    ]);
    engine.registerChunk(g, 490, 1605, 300);
  }

  // ==================== CHUNK 2: HISTORIC SENNAR DAM OVER BLUE NILE (خزان سنار التاريخي — 1925م) ====================
  {
    const g = new THREE.Group();
    // Expansive Blue Nile Reservoir & Downstream River Basin (z = 1720..1920)
    const river = new THREE.Mesh(new THREE.PlaneGeometry(580, 206, 12, 4), blueNileMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(490, -2.15, 1820);
    g.add(river);
    engine.registerWaterMesh(river);

    // Massive Granite Masonry Dam Crest & Driveable Roadway (z = 1720 -> 1922, width 20.5m, y = 0.11!)
    const damBody = new THREE.Mesh(new THREE.BoxGeometry(23.0, 3.6, 202), damStoneMat);
    damBody.position.set(490, -1.72, 1821);
    g.add(damBody);
    addRoad(g, 490, 1821, 18.5, 204, 0.11, damRoadMat);
    addHighwayMarkingsZ(g, 490, 1728, 1912);

    // Iconic Sennar Dam Sluice Gate Piers, Parapet Walls & Foaming Whitewater Spillways!
    [-9.8, 9.8].forEach((ox, sideIdx) => {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 200), damStoneMat);
      parapet.position.set(490 + ox, 0.72, 1821);
      g.add(parapet);

      for (let pz = 1742; pz <= 1900; pz += 18) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.2, 2.4), damStoneMat);
        pier.position.set(490 + ox * 1.12, -0.4, pz);
        g.add(pier);

        // Lamp post atop every other dam pier
        if (((pz - 1742) / 18) % 2 === 0) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.4, 6), steelMat);
          post.position.set(490 + ox, 3.4, pz);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), goldMat);
          bulb.position.set(490 + ox, 5.65, pz);
          g.add(post, bulb);
        }

        // Downstream whitewater spillway foam plume (West side = downstream)
        if (sideIdx === 0) {
          const foam = new THREE.Mesh(new THREE.PlaneGeometry(14, 11), foamMat);
          foam.rotation.x = -Math.PI / 2;
          foam.position.set(472, -2.02, pz + 9);
          g.add(foam);
        }
      }
    });

    // Twin Historic Masonry Control Towers at Dam Midpoint (z = 1820)
    [-11.8, 11.8].forEach((ox) => {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.6, 5.5), creamMat);
      tw.position.set(490 + ox, 3.8, 1820);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.7, 6.1), funjBlueMat);
      cap.position.set(490 + ox, 7.9, 1820);
      g.add(tw, cap);
    });
    const damArch = new THREE.Mesh(new THREE.BoxGeometry(27.5, 1.8, 2.2), funjBlueMat);
    damArch.position.set(490, 7.2, 1820);
    g.add(damArch);
    addSignboard(g, 490, 7.2, 1818.8, 18.0, 2.1, 'خزان سنار التاريخي — 1925م', 'النيل الأزرق • معلم ولاية سنار العريق', '#0c4a6e', '#fde047', Math.PI);
    addSignboard(g, 490, 7.2, 1821.2, 18.0, 2.1, 'خزان سنار • طريق العودة لمدني والخرطوم', 'النيل الأزرق • رافقتكم السلامة', '#064e3b', '#fde047', 0);

    engine.registerChunk(g, 490, 1820, 310);
  }

  // ==================== CHUNK 3: SINGA CITY — CAPITAL OF SENNAR STATE (مدينة سنجة — عاصمة ولاية سنار) ====================
  {
    const g = new THREE.Group();
    // Wide Singa City Land Platform (x=360..620, z=1918..2232)
    addLand(g, 490, 2075, 265, 316, -0.09);

    // Main Singa Boulevards:
    addRoad(g, 490, 2075, 18, 310, 0.11);
    addHighwayMarkingsZ(g, 490, 1924, 2220);
    // Singa Blue Nile Mango Corniche (z = 1940)
    addRoad(g, 490, 1940, 220, 15, 0.13);
    // Central Singa Cross Boulevard (Souq <-> Funj Roundabout <-> Stadium, z = 2072)
    addRoad(g, 490, 2072, 224, 16, 0.13);

    // Lush Singa Mango Orchards along the Blue Nile Bank (جنائن سنجة!)
    [422, 558].forEach((ox) => {
      const orch = new THREE.Mesh(new THREE.PlaneGeometry(86, 32, 3, 2), orchardMat);
      orch.rotation.x = -Math.PI / 2;
      orch.position.set(ox, -0.01, 1968);
      g.add(orch);
    });

    // A) Singa Intercity Land Port (الميناء البري — سنجة وسنار, East side x=534, z=1998)
    addRoad(g, 526, 1998, 56, 46, 0.105);
    const termMain = new THREE.Mesh(new THREE.BoxGeometry(16, 6.4, 34), creamMat); termMain.position.set(550, 3.2, 1998);
    const termRoof = new THREE.Mesh(new THREE.BoxGeometry(24, 0.7, 38), funjBlueMat); termRoof.position.set(540, 6.6, 1998);
    const termBand = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.5, 38.4), goldMat); termBand.position.set(540, 6.1, 1998);
    g.add(termMain, termRoof, termBand);
    physics.addBox(550, 1998, 16.8, 34.8);
    addSignboard(g, 527.5, 6.4, 1998, 16.5, 2.4, '🚌 الميناء البري — سنجة وسنار', 'سفريات الخرطوم • ود مدني • الدمازين • كوستي', '#0c4a6e', '#fde047', -Math.PI / 2);

    // Parked Travel Buses
    [1984, 2012].forEach((bz, i) => {
      const bus = new THREE.Group();
      bus.position.set(534, 0, bz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.1, 2.8), i === 0 ? creamMat : funjBlueMat); body.position.y = 1.9;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 2.85), goldMat); stripe.position.y = 1.65;
      bus.add(body, stripe);
      g.add(bus);
      physics.addBox(534, bz, 11.0, 3.2);
    });

    // Free Refuel/Repair Ring at Singa Land Port
    const lpRing = new THREE.Mesh(
      new THREE.RingGeometry(4.8, 5.8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
    );
    lpRing.rotation.x = -Math.PI / 2;
    lpRing.position.set(512, 0.21, 1998);
    g.add(lpRing);

    // B) Historic Blue Sultanate Roundabout (صينية السلطنة الزرقاء — 1504م, x=490, z=2072)
    const rBase = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 8.2, 0.45, 20), orchardMat); rBase.position.set(490, 0.22, 2072);
    const rPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.5, 3.4, 12), funjBlueMat); rPlinth.position.set(490, 1.9, 2072);
    const rCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3, 0), goldMat); rCrown.position.set(490, 5.8, 2072);
    g.add(rBase, rPlinth, rCrown);
    physics.addBox(490, 2072, 6.4, 6.4);

    // C) Singa Grand Mosque & Market District (West side x=428, z=2030..2135)
    addMosque(g, 434, 2036, 'جامع سنجة العتيق', 'حاضرة ولاية سنار • السلطنة الزرقاء');
    [
      [408, 2106, 24, 6.2, 16, creamMat],
      [444, 2108, 22, 7.2, 16, ochreMat],
      [414, 2158, 22, 5.8, 16, brickMat],
      [448, 2158, 20, 6.8, 16, creamMat],
      [548, 2042, 20, 6.8, 16, ochreMat],
      [538, 2178, 24, 6.0, 18, creamMat]
    ].forEach(([bx, bz, bw, bh, bd, mat]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
      m.position.set(bx, bh * 0.5, bz);
      g.add(m);
      physics.addBox(bx, bz, bw + 0.6, bd + 0.6);
    });
    addSignboard(g, 428, 6.2, 2092, 11.5, 2.2, 'سوق سنجة الكبير', 'فاكهة المانجو والمحاصيل • ولاية سنار', '#7c2d12', '#fde047', 0);

    // D) Singa Sports Stadium (إستاد سنجة — East side x=568, z=2116)
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(42, 30), caneGreenMat);
    pitch.rotation.x = -Math.PI / 2; pitch.position.set(568, 0.04, 2116);
    const stN = new THREE.Mesh(new THREE.BoxGeometry(46, 7.2, 6), creamMat); stN.position.set(568, 3.6, 2097);
    const stS = new THREE.Mesh(new THREE.BoxGeometry(46, 7.2, 6), creamMat); stS.position.set(568, 3.6, 2135);
    const stE = new THREE.Mesh(new THREE.BoxGeometry(6, 7.2, 36), creamMat); stE.position.set(594, 3.6, 2116);
    g.add(pitch, stN, stS, stE);
    physics.addBox(568, 2097, 46.5, 6.5);
    physics.addBox(568, 2135, 46.5, 6.5);
    physics.addBox(594, 2116, 6.5, 36.5);
    addSignboard(g, 546, 6.5, 2094, 10.5, 2.1, 'إستاد سنجة والسلطنة الزرقاء', 'ولاية سنار', '#0c4a6e', '#fde047', -Math.PI / 2);

    // E) Southern Exit Arch Ready for State #3: Blue Nile State (الدمازين والروصيرص!)
    const exL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 8.8, 1.8), steelMat); exL.position.set(479, 4.4, 2218);
    const exR = exL.clone(); exR.position.x = 501;
    const exTop = new THREE.Mesh(new THREE.BoxGeometry(24, 2.2, 2.0), funjBlueMat); exTop.position.set(490, 8.4, 2218);
    g.add(exL, exR, exTop);
    addSignboard(g, 490, 8.4, 2216.8, 18.0, 2.2, 'طريق ولاية النيل الأزرق • الدمازين والروصيرص', 'التوسعة القادمة (الولاية #3) • قريباً!', '#1e3a8a', '#fde047', Math.PI);
    physics.addBox(479, 2218, 2.2, 2.2);
    physics.addBox(501, 2218, 2.2, 2.2);

    // Singa Lush Mango Trees along Corniche & Boulevard
    const trees = [];
    for (let x = 388; x <= 592; x += 18) {
      if (Math.abs(x - 490) > 14) {
        trees.push([x, 1928, 1.25], [x + 6, 1966, 1.15]);
      }
    }
    for (let z = 1990; z <= 2205; z += 34) {
      trees.push([474, z, 1.1], [506, z, 1.1]);
    }
    addTreeCluster(g, trees);
    engine.registerChunk(g, 490, 2075, 350);
  }

  // ==================== 2. REGISTER PHYSICS WALKABLE/DRIVEABLE ZONES ====================
  physics.addDynamicZone('sennar_gate',     { minX: 400, maxX: 580, minZ: 1236, maxZ: 1488 }, 'بوابة ولاية سنار • الحاج عبد الله');
  physics.addDynamicZone('sennar_junction', { minX: 395, maxX: 585, minZ: 1480, maxZ: 1726 }, 'مصنع سكر سنار • استراحة سنار التقاطع');
  physics.addDynamicZone('sennar_dam',      { minX: 480, maxX: 500, minZ: 1718, maxZ: 1924 }, 'خزان سنار التاريخي (1925م) • النيل الأزرق');
  physics.addDynamicZone('singa_city',      { minX: 370, maxX: 610, minZ: 1916, maxZ: 2228 }, 'مدينة سنجة • عاصمة ولاية سنار');

  // ==================== 3. REGISTER GPS NODES, EDGES & TACTICAL MAP DATA ====================
  registerHighwayMapData({
    nodes: [
      { id: 'sn_gate',     x: 490, z: 1295 },
      { id: 'sn_abdallah', x: 490, z: 1400 },
      { id: 'sn_sugar',    x: 490, z: 1555 },
      { id: 'sn_junction', x: 490, z: 1620 },
      { id: 'sn_dam',      x: 490, z: 1820 },
      { id: 'sn_singa_n',  x: 490, z: 1998 },
      { id: 'sn_singa_c',  x: 490, z: 2072 },
      { id: 'sn_singa_s',  x: 490, z: 2210 }
    ],
    edges: [
      ['jz_madani_s', 'sn_gate'],
      ['sn_gate', 'sn_abdallah'],
      ['sn_abdallah', 'sn_sugar'],
      ['sn_sugar', 'sn_junction'],
      ['sn_junction', 'sn_dam'],
      ['sn_dam', 'sn_singa_n'],
      ['sn_singa_n', 'sn_singa_c'],
      ['sn_singa_c', 'sn_singa_s']
    ],
    lands: [
      { x: 490, z: 1485, w: 230, d: 480, color: '#1b3838' },
      { x: 490, z: 2075, w: 265, d: 316, color: '#16362c' }
    ],
    labels: [
      { x: 490, z: 1295, text: 'بوابة ولاية سنار',       col: '#38bdf8' },
      { x: 490, z: 1555, text: '🏭 مصنع سكر سنار',        col: '#fde047' },
      { x: 490, z: 1630, text: '⛽ استراحة سنار التقاطع', col: '#4ade80' },
      { x: 490, z: 1820, text: '🌊 خزان سنار التاريخي',   col: '#7dd3fc' },
      { x: 490, z: 1998, text: '🚌 الميناء البري سنجة',   col: '#fde047' },
      { x: 490, z: 2090, text: '🏙️ مدينة سنجة (سنار)',    col: '#38bdf8' }
    ],
    bounds: { maxX: 660, maxZ: 2290 }
  });

  // ==================== 4. REGISTER REST STOPS, FAST POINTS & INTERCITY TRIPS ====================
  engine.registerRestStop({
    id: 'rest_sennar_junction',
    name: 'استراحة وطلمبة سنار التقاطع السفرية',
    x: 514, z: 1620, radius: 15
  });
  engine.registerRestStop({
    id: 'rest_singa_port',
    name: 'الميناء البري — سنجة وسنار',
    x: 512, z: 1998, radius: 16
  });

  engine.registerFastPoint({
    id: 'fp_sennar_junction',
    name: 'استراحة سنار التقاطع ومصنع السكر',
    sub: 'ولاية سنار • قبل خزان سنار + تفويل مجاني',
    x: 490, z: 1612, rotY: 0
  });
  engine.registerFastPoint({
    id: 'fp_sennar_dam',
    name: 'خزان سنار التاريخي (1925م)',
    sub: 'إطلالة النيل الأزرق ومدخل مدينة سنجة',
    x: 490, z: 1812, rotY: 0
  });
  engine.registerFastPoint({
    id: 'fp_singa_port',
    name: 'الميناء البري — مدينة سنجة (سنار)',
    sub: 'عاصمة ولاية سنار • السلطنة الزرقاء وجنائن المانجو',
    x: 490, z: 1994, rotY: 0
  });

  engine.registerHighwayTrip({
    id: 'trip_madani_sennar',
    name: 'رحلة سفرية: ود مدني ⇄ خزان سنار ⇄ سنجة',
    short: 'ود مدني ← سنار وسنجة',
    totalReward: 1900,
    finishBonus: 420,
    stops: [
      {
        name: 'بوابة ولاية سنار — الحاج عبد الله',
        x: 490, z: 1295, radius: 20, reward: 220,
        callout: '«دخلنا ولاية سنار — أرض السلطنة الزرقاء! مزارع قصب السكر قدامك على اليمين واليسار.»'
      },
      {
        name: 'مصنع سكر سنار القومي',
        x: 490, z: 1555, radius: 20, reward: 260,
        callout: '«مرّينا بمصنع سكر سنار! قرّبنا من استراحة سنار التقاطع للتفويل.»'
      },
      {
        name: 'استراحة وطلمبة سنار التقاطع',
        x: 490, z: 1620, radius: 22, reward: 280, refuel: true,
        callout: '«تم تفويل المركبة وصيانتها في سنار التقاطع! استعد لعبور خزان سنار التاريخي.»'
      },
      {
        name: 'عبور خزان سنار التاريخي — النيل الأزرق',
        x: 490, z: 1820, radius: 20, reward: 320,
        callout: '«أنت الآن فوق خزان سنار العريق (1925م)! مناظر النيل الأزرق وجنائن سنجة أمامك مباشرة.»'
      },
      {
        name: 'الميناء البري — مدينة سنجة (عاصمة سنار)',
        x: 490, z: 1998, radius: 22, reward: 400, refuel: true,
        callout: '«وصلنا الميناء البري في سنجة بالسلامة! مرحباً بكم في حاضرة ولاية سنار!»'
      }
    ]
  });

  engine.registerHighwayTrip({
    id: 'trip_krt_sennar_express',
    name: 'الرحلة القومية الكبرى: الخرطوم ⇄ ود مدني ⇄ سنجة',
    short: 'إكسبريس: الخرطوم ← مدني ← سنجة',
    totalReward: 2650,
    finishBonus: 650,
    stops: [
      {
        name: 'بوابة الباقير — ولاية الجزيرة',
        x: 490, z: 74, radius: 20, reward: 240,
        callout: '«انطلقت الرحلة القومية الكبرى من الخرطوم! عبَرنا بوابة الباقير نحو الجزيرة.»'
      },
      {
        name: 'استراحة وطلمبة الحصاحيصا',
        x: 490, z: 680, radius: 22, reward: 300, refuel: true,
        callout: '«استراحة الحصاحيصا.. تفويل سريع وواصلين نحو كبري حنتوب وود مدني!»'
      },
      {
        name: 'الميناء البري — ود مدني',
        x: 490, z: 1022, radius: 22, reward: 360, refuel: true,
        callout: '«ود مدني! نزلنا ركاب الجزيرة وطلعنا جنوباً نحو ولاية سنار!»'
      },
      {
        name: 'استراحة سنار التقاطع ومصنع السكر',
        x: 490, z: 1620, radius: 22, reward: 360, refuel: true,
        callout: '«سنار التقاطع! فاضل عبور خزان سنار والوصول لمدينة سنجة!»'
      },
      {
        name: 'خزان سنار التاريخي (1925م)',
        x: 490, z: 1820, radius: 20, reward: 340,
        callout: '«عبور خزان سنار التاريخي فوق النيل الأزرق — آخر محطة الميناء البري سنجة!»'
      },
      {
        name: 'الميناء البري — سنجة (نهاية الخط القومي)',
        x: 490, z: 1998, radius: 24, reward: 400, refuel: true,
        callout: '«أكملت رحلة الـ 3 ولايات بنجاح من الخرطوم إلى سنجة! إنجاز سائق سفريات محترف!»'
      }
    ]
  });
}

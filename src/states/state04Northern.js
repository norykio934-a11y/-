import * as THREE from 'three';
import { makeArabicSignTexture } from '../khartoumRealism.js';
import { registerHighwayMapData } from '../worldMap.js';

// ==================== STATE #4: NORTHERN STATE (الولاية الشمالية — طريق شريان الشمال القومي) ====================
// Full Realistic Northern Artery Highway Network:
// 1. Shiryān Al-Shamāl (x = -254, heading North from Omdurman North / Karari z = -396):
//    - Karari & Shiryān Al-Shamāl Welcome Arch (بوابة شريان الشمال, z = -515)
//    - Um Al-Hassan Famous Bayuda Desert Travel Rest Stop (استراحة وطلمبة أم الحسن, z = -780)
//    - Al-Multaqa Highway Interchange (تقاطع الملتقى, z = -1195)
//    - Al-Dabba Town & Nile Bridge (الدبة وكبري الدبة على النيل, z = -1425)
//    - Dongola City — Capital of Northern State (الميناء البري، كورنيش النخيل، صينية الحضارة النوبية، السوق، الإستاد، ومخرج حلفا!)
// 2. East-West Merowe & Karima Branch (z = -1195, connecting Al-Multaqa x=-254 <-> Al-Damer / Atbara x=+202!):
//    - Iconic Jebel Barkal Sacred Sandstone Mountain + Barkal Pyramids + Karima/Merowe Rest Stop (x = -88, z = -1195)
//    - Grand Merowe Dam Hydroelectric Crossing over the Nile (خزان مروي العظيم, x = +32, z = -1195) -> links directly to River Nile State!
// 100% Mobile Anti-Z-Fighting Safe + Distance-Streamed Chunks (0 FPS drop!)

export function buildState04Northern(engine) {
  const { physics, tex } = engine;

  // Mobile-Safe Anti-Z-Fighting Materials
  const bayudaSandMat = new THREE.MeshLambertMaterial({
    map: tex.sandGround, color: 0xe6c18b, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
  });
  const duneMat = new THREE.MeshLambertMaterial({
    map: tex.sandGround, color: 0xdcb072
  });
  const nubianGreenMat = new THREE.MeshLambertMaterial({
    color: 0x2b6e30, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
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
  const barkalRockMat = new THREE.MeshLambertMaterial({ map: tex.sandGround, color: 0xb86b3a });
  const barkalCliffMat = new THREE.MeshLambertMaterial({ color: 0x8f4e28 });
  const nubianWhiteMat = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xfaf5ec });
  const nubianBlueMat = new THREE.MeshLambertMaterial({ color: 0x1d6ea8 });
  const ochreMat = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xdcb27c });
  const domeGreenMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const damConcreteMat = new THREE.MeshLambertMaterial({ color: 0xa8b0ba });
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xeab308 });
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 });
  const palmTrunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4c30 });
  const palmLeafMat = new THREE.MeshLambertMaterial({ color: 0x1e6b29 });
  const nileMat = new THREE.MeshLambertMaterial({
    color: 0x145a8a, emissive: 0x09304d, emissiveIntensity: 0.16
  });

  const addLand = (parent, cx, cz, w, d, topY = -0.09, mat = bayudaSandMat) => {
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
    const hall = new THREE.Mesh(new THREE.BoxGeometry(15, 5.5, 13), nubianWhiteMat); hall.position.y = 2.75;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), domeGreenMat); dome.position.y = 5.5;
    const min = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 15.5, 8), nubianWhiteMat); min.position.set(8.5, 7.75, -5);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.5, 8), domeGreenMat); cap.position.set(8.5, 16.6, -5);
    mg.add(hall, dome, min, cap);
    if (title) addSignboard(mg, 0, 4.3, 6.8, 6.8, 1.6, title, sub, '#064e3b', '#fde047', 0);
    parent.add(mg);
    physics.addBox(x, z, 15.8, 13.8);
  };

  // Authentic Nubian House with White-Washed Walls & Blue Geometric Trim
  const addNubianHouse = (parent, x, z, w, h, d) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), nubianWhiteMat); body.position.y = h * 0.5;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.55, d + 0.16), nubianBlueMat); trim.position.y = h - 0.45;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.28, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), nubianWhiteMat);
    dome.position.y = h;
    g.add(body, trim, dome);
    parent.add(g);
    physics.addBox(x, z, w + 0.6, d + 0.6);
  };

  // Instanced Tall Dongola Date Palms (2 draw calls per chunk!)
  const addPalmCluster = (parent, coords) => {
    if (!coords.length) return;
    const trInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.36, 6.8, 6), palmTrunkMat, coords.length);
    const lfInst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.7, 2.3, 7), palmLeafMat, coords.length);
    const d = new THREE.Object3D();
    for (let i = 0; i < coords.length; i++) {
      const [tx, tz, sc = 1] = coords[i];
      d.position.set(tx, 3.4 * sc, tz); d.scale.set(sc, sc, sc); d.rotation.set(0, 0, 0); d.updateMatrix();
      trInst.setMatrixAt(i, d.matrix);
      d.position.set(tx, 7.1 * sc, tz); d.scale.set(sc * 1.15, sc, sc * 1.15); d.rotation.set(Math.PI, i * 0.7, 0); d.updateMatrix();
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

  const addHighwayMarkingsX = (parent, cz, xMin, xMax) => {
    const dashes = [];
    for (let x = xMin; x <= xMax; x += 14) dashes.push(x);
    if (dashes.length) {
      const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(5.2, 0.42), dashMat, dashes.length);
      const d = new THREE.Object3D();
      for (let i = 0; i < dashes.length; i++) {
        d.position.set(dashes[i], 0.185, cz);
        d.rotation.set(-Math.PI / 2, 0, 0);
        d.scale.set(1, 1, 1);
        d.updateMatrix();
        inst.setMatrixAt(i, d.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      parent.add(inst);
    }
    const len = xMax - xMin + 10;
    const midX = (xMin + xMax) * 0.5;
    [-7.6, 7.6].forEach((oz) => {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.28), shoulderMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(midX, 0.175, cz + oz);
      parent.add(line);
    });
  };

  // ==================== CHUNK 0: KARARI EXIT & SHIRYĀN AL-SHAMĀL WELCOME GATE (بوابة شريان الشمال) ====================
  {
    const g = new THREE.Group();
    // Seamlessly extends North from Omdurman North (z = -396) along x = -254
    addLand(g, -254, -518, 232, 248, -0.09);
    addRoad(g, -254, -518, 18, 252, 0.11);
    addHighwayMarkingsZ(g, -254, -634, -396);

    // Directional Sign at Omdurman North Exit
    addSignboard(g, -234, 4.8, -404, 10.5, 2.2, '▲ طريق شريان الشمال القومي', 'أم الحسن • الملتقى • مروي وكريمة • الدبة • دنقلا', '#0c4a6e', '#fde047', 0);

    // Monumental Shiryān Al-Shamāl Desert Gate (z = -515)
    const pL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 11.0, 2.4), nubianWhiteMat); pL.position.set(-266, 5.5, -515);
    const pR = pL.clone(); pR.position.x = -242;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(27.4, 2.6, 2.8), nubianBlueMat); beam.position.set(-254, 10.6, -515);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(27.8, 0.5, 3.0), goldMat); goldBand.position.set(-254, 9.2, -515);
    g.add(pL, pR, beam, goldBand);
    addSignboard(g, -254, 10.6, -513.5, 19.6, 2.5, 'طريق شريان الشمال • مرحباً بكم في الولاية الشمالية', 'استراحة أم الحسن ← الملتقى ← مروي ودنقلا', '#0c4a6e', '#fde047', 0);
    addSignboard(g, -254, 10.6, -516.5, 19.6, 2.5, 'وداعاً الولاية الشمالية • نحو أم درمان والخرطوم', 'بوابة كرري أمامك • رافقتكم السلامة', '#064e3b', '#fde047', Math.PI);
    physics.addBox(-266, -515, 2.8, 2.8);
    physics.addBox(-242, -515, 2.8, 2.8);

    // Desert Checkpoint Station
    const booth = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.4, 5.4), nubianWhiteMat); booth.position.set(-236, 1.7, -521);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, 6.2), nubianBlueMat); roof.position.set(-236, 3.6, -521);
    g.add(booth, roof);
    physics.addBox(-236, -521, 5.4, 6.0);

    // Rolling Bayuda Golden Sand Dunes
    [[-318, -460, 24, 6.5], [-192, -565, 26, 7.2], [-320, -585, 22, 6.0]].forEach(([dx, dz, dr, dh]) => {
      const dune = new THREE.Mesh(new THREE.ConeGeometry(dr, dh, 7), duneMat);
      dune.position.set(dx, dh * 0.42, dz);
      g.add(dune);
    });

    engine.registerChunk(g, -254, -518, 300);
  }

  // ==================== CHUNK 1: UM AL-HASSAN FAMOUS DESERT REST STOP (استراحة أم الحسن — صحراء بيوضة) ====================
  {
    const g = new THREE.Group();
    addLand(g, -254, -780, 240, 282, -0.09);
    addRoad(g, -254, -780, 18, 286, 0.11);
    addHighwayMarkingsZ(g, -254, -912, -646);

    // Iconic Bayuda Desert Sand Dunes flanking the highway
    [[-324, -695, 28, 8.2], [-182, -690, 24, 7.0], [-328, -855, 26, 7.8], [-180, -865, 28, 8.5]].forEach(([dx, dz, dr, dh]) => {
      const dune = new THREE.Mesh(new THREE.ConeGeometry(dr, dh, 7), duneMat);
      dune.position.set(dx, dh * 0.42, dz);
      g.add(dune);
    });

    // Um Al-Hassan Travel Rest Stop, Fuel Station & Desert Restaurant (East side x = -220, z = -780)
    addRoad(g, -222, -780, 48, 58, 0.105);
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(20, 0.7, 28), nubianBlueMat); canopyRoof.position.set(-218, 6.2, -780);
    const canopyBand = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.5, 28.4), goldMat); canopyBand.position.set(-218, 5.7, -780);
    g.add(canopyRoof, canopyBand);
    [[-226, -769], [-210, -769], [-226, -791], [-210, -791]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 6.0, 8), nubianWhiteMat); col.position.set(px, 3.0, pz);
      g.add(col);
      physics.addBox(px, pz, 1.1, 1.1);
    });
    [[-218, -774], [-218, -786]].forEach(([px, pz]) => {
      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.8), goldMat); pump.position.set(px, 0.9, pz);
      g.add(pump);
    });
    const restHall = new THREE.Mesh(new THREE.BoxGeometry(11, 4.6, 26), nubianWhiteMat); restHall.position.set(-200, 2.3, -780);
    g.add(restHall);
    physics.addBox(-200, -780, 11.6, 26.6);
    addSignboard(g, -228.5, 6.1, -780, 15.0, 2.3, '⛽☕ استراحة وطلمبة أم الحسن (شريان الشمال)', 'أشهر استراحة في الصحراء • تفويل وصيانة وشاي مجاني', '#0c4a6e', '#fde047', -Math.PI / 2);

    // Free Refuel/Repair Floor Ring
    const sRing = new THREE.Mesh(
      new THREE.RingGeometry(4.6, 5.5, 24),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.84, depthWrite: false })
    );
    sRing.rotation.x = -Math.PI / 2;
    sRing.position.set(-230, 0.21, -780);
    g.add(sRing);

    // Desert Travelers' Mosque (West side x = -286, z = -780)
    addMosque(g, -286, -780, 'مسجد استراحة أم الحسن', 'شريان الشمال • منتصف صحراء بيوضة');

    // Parked Long-Haul Bus at Um Al-Hassan
    const bus = new THREE.Group();
    bus.position.set(-212, 0, -756);
    const bBody = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.1, 2.8), nubianWhiteMat); bBody.position.y = 1.9;
    const bStripe = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 2.85), nubianBlueMat); bStripe.position.y = 1.65;
    bus.add(bBody, bStripe);
    g.add(bus);
    physics.addBox(-212, -756, 11.0, 3.2);

    addPalmCluster(g, [[-272, -754, 1.05], [-272, -804, 1.05], [-234, -746, 1.1], [-234, -816, 1.1]]);
    engine.registerChunk(g, -254, -780, 310);
  }

  // ==================== CHUNK 2: AL-MULTAQA INTERCHANGE (تقاطع الملتقى — مفترق دنقلا ومروي) ====================
  {
    const g = new THREE.Group();
    addLand(g, -254, -1080, 236, 322, -0.09);
    // Main Shiryān Al-Shamāl North-South Road (z = -1240..-920)
    addRoad(g, -254, -1080, 18, 326, 0.11);
    addHighwayMarkingsZ(g, -254, -1234, -926);
    // Eastbound Merowe & Karima Branch starting right at Al-Multaqa (z = -1195, x = -254..-136)
    addRoad(g, -195, -1195, 120, 16, 0.13);
    addHighwayMarkingsX(g, -1195, -240, -142);

    // Overhead Highway Interchange Gantry right before Al-Multaqa (z = -1172)
    const gL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.2, 1.4), steelMat); gL.position.set(-265, 4.6, -1172);
    const gR = gL.clone(); gR.position.x = -243;
    const gBar = new THREE.Mesh(new THREE.BoxGeometry(24.5, 2.2, 1.6), nubianBlueMat); gBar.position.set(-254, 8.6, -1172);
    g.add(gL, gR, gBar);
    addSignboard(g, -254, 8.6, -1171.0, 21.0, 2.4, '▲ الدبة ودنقلا  |  تقاطع الملتقى  |  مروي وكريمة وعطبرة ▶', 'مفترق الطرق القومي للولاية الشمالية', '#0c4a6e', '#fde047', 0);
    physics.addBox(-265, -1172, 1.8, 1.8);
    physics.addBox(-243, -1172, 1.8, 1.8);

    // Al-Multaqa Market & Oasis Buildings
    addNubianHouse(g, -286, -1195, 18, 5.4, 16);
    addNubianHouse(g, -286, -1222, 16, 4.8, 14);
    addNubianHouse(g, -214, -1158, 16, 5.0, 14);
    addSignboard(g, -276, 5.2, -1195, 10.5, 2.0, 'سوق ومحطة الملتقى', 'قلب طريق شريان الشمال', '#7c2d12', '#fde047', Math.PI / 2);

    const palms = [];
    for (let z = -1230; z <= -1110; z += 26) {
      if (Math.abs(z + 1195) > 18) palms.push([-272, z, 1.15], [-234, z + 8, 1.1]);
    }
    addPalmCluster(g, palms);
    engine.registerChunk(g, -254, -1080, 320);
  }

  // ==================== CHUNK 3: AL-DABBA TOWN & NILE BRIDGE (مدينة الدبة وكبري الدبة على النيل) ====================
  {
    const g = new THREE.Group();
    // South bank town of Al-Dabba (z = -1355..-1240)
    addLand(g, -254, -1298, 240, 120, -0.09);
    addRoad(g, -254, -1298, 18, 124, 0.11);
    addHighwayMarkingsZ(g, -254, -1350, -1246);

    // Al-Dabba Date-Palm Groves & Nubian Market
    const grove = new THREE.Mesh(new THREE.PlaneGeometry(78, 92, 3, 2), nubianGreenMat);
    grove.rotation.x = -Math.PI / 2; grove.position.set(-314, -0.01, -1298);
    g.add(grove);
    addMosque(g, -290, -1296, 'مسجد الدبة العتيق', 'محلية الدبة • الولاية الشمالية');
    addNubianHouse(g, -218, -1288, 16, 5.2, 14);
    addNubianHouse(g, -218, -1318, 18, 5.0, 14);
    addSignboard(g, -234, 4.8, -1275, 10.5, 2.0, 'مدينة الدبة — النيل والنخيل', 'أمامك كبري الدبة نحو القولد ودنقلا ▲', '#065f46', '#fde047', -Math.PI / 2);

    // Nile River Curve & Iconic Al-Dabba Bridge (z = -1495..-1355)
    const river = new THREE.Mesh(new THREE.PlaneGeometry(540, 148, 10, 4), nileMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(-254, -2.10, -1425);
    g.add(river);
    engine.registerWaterMesh(river);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.52, 144), bridgeMat);
    deck.position.set(-254, -0.15, -1425);
    g.add(deck);
    addHighwayMarkingsZ(g, -254, -1488, -1362);

    [-9.2, 9.2].forEach((ox) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 142), nubianBlueMat);
      rail.position.set(-254 + ox, 0.72, -1425);
      g.add(rail);
      for (let pz = -1480; pz <= -1370; pz += 22) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.2, 0.55), nubianWhiteMat);
        post.position.set(-254 + ox, 2.6, pz);
        g.add(post);
      }
    });
    [-1390, -1425, -1460].forEach((pz) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(20, 4.2, 3.2), damConcreteMat);
      pier.position.set(-254, -2.2, pz);
      g.add(pier);
    });
    addSignboard(g, -254, 6.6, -1370, 15.0, 2.0, 'كبري الدبة — نهر النيل العظيم', 'نحو القولد ومدينة دنقلا ▲', '#0c4a6e', '#fde047', 0);

    const palms = [];
    for (let z = -1345; z <= -1255; z += 22) {
      palms.push([-304, z, 1.2], [-272, z + 6, 1.1], [-234, z, 1.15]);
    }
    addPalmCluster(g, palms);
    engine.registerChunk(g, -254, -1370, 320);
  }

  // ==================== CHUNK 4: DONGOLA CITY — CAPITAL OF NORTHERN STATE (مدينة دنقلا) ====================
  {
    const g = new THREE.Group();
    // Wide Dongola City Platform (x=-386..-122, z=-1875..-1495)
    addLand(g, -254, -1685, 266, 382, -0.09);

    // Main Dongola Boulevards:
    addRoad(g, -254, -1685, 18, 376, 0.11);
    addHighwayMarkingsZ(g, -254, -1865, -1502);
    // Dongola Palm Nile Corniche (z = -1520)
    addRoad(g, -254, -1520, 224, 15, 0.13);
    // Central Dongola Nubian Avenue (z = -1675)
    addRoad(g, -254, -1675, 228, 16, 0.13);

    // Lush Dongola Date-Palm Groves along the Nile Bank
    [-322, -186].forEach((ox) => {
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(92, 36, 3, 2), nubianGreenMat);
      gr.rotation.x = -Math.PI / 2; gr.position.set(ox, -0.01, -1548);
      g.add(gr);
    });

    // A) Dongola Intercity Land Port (الميناء البري — دنقلا, East side x = -210, z = -1598)
    addRoad(g, -218, -1598, 56, 48, 0.105);
    const termMain = new THREE.Mesh(new THREE.BoxGeometry(16, 6.4, 36), nubianWhiteMat); termMain.position.set(-194, 3.2, -1598);
    const termRoof = new THREE.Mesh(new THREE.BoxGeometry(24, 0.7, 40), nubianBlueMat); termRoof.position.set(-204, 6.6, -1598);
    const termBand = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.5, 40.4), goldMat); termBand.position.set(-204, 6.1, -1598);
    g.add(termMain, termRoof, termBand);
    physics.addBox(-194, -1598, 16.8, 36.8);
    addSignboard(g, -216.5, 6.4, -1598, 17.0, 2.4, '🚌 الميناء البري — مدينة دنقلا', 'سفريات أم درمان والخرطوم • كريمة ومروي • حلفا', '#0c4a6e', '#fde047', -Math.PI / 2);

    // Parked Travel Buses
    [-1584, -1612].forEach((bz, i) => {
      const bus = new THREE.Group();
      bus.position.set(-210, 0, bz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.1, 2.8), i === 0 ? nubianWhiteMat : nubianBlueMat); body.position.y = 1.9;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 2.85), goldMat); stripe.position.y = 1.65;
      bus.add(body, stripe);
      g.add(bus);
      physics.addBox(-210, bz, 11.0, 3.2);
    });

    const lpRing = new THREE.Mesh(
      new THREE.RingGeometry(4.8, 5.8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
    );
    lpRing.rotation.x = -Math.PI / 2;
    lpRing.position.set(-232, 0.21, -1598);
    g.add(lpRing);

    // B) Nubian Civilization Monument Roundabout (صينية الحضارة النوبية — مملكة المقرة, x = -254, z = -1675)
    const rBase = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.8, 0.45, 20), nubianGreenMat); rBase.position.set(-254, 0.22, -1675);
    const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.6, 11.5, 4), barkalRockMat);
    obelisk.rotation.y = Math.PI / 4; obelisk.position.set(-254, 6.0, -1675);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.0, 4), goldMat);
    tip.rotation.y = Math.PI / 4; tip.position.set(-254, 12.7, -1675);
    g.add(rBase, obelisk, tip);
    physics.addBox(-254, -1675, 6.8, 6.8);

    // C) Dongola Grand Mosque & Authentic Nubian White-and-Blue Architecture (West & South)
    addMosque(g, -310, -1638, 'مسجد دنقلا العتيق', 'عاصمة الولاية الشمالية • النوبة');
    addNubianHouse(g, -342, -1712, 24, 6.4, 18);
    addNubianHouse(g, -306, -1712, 22, 7.2, 16);
    addNubianHouse(g, -310, -1775, 24, 6.0, 18);
    addNubianHouse(g, -200, -1710, 22, 6.6, 16);
    addNubianHouse(g, -204, -1780, 24, 6.2, 18);
    addSignboard(g, -318, 6.2, -1696, 12.0, 2.2, 'سوق دنقلا الكبير — التمور والنوبة', 'عاصمة الولاية الشمالية • أهلاً بكم', '#0c4a6e', '#fde047', 0);

    // D) Dongola Stadium (East side x = -172, z = -1742)
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(40, 28), nubianGreenMat);
    pitch.rotation.x = -Math.PI / 2; pitch.position.set(-172, 0.04, -1742);
    const stS = new THREE.Mesh(new THREE.BoxGeometry(44, 7.0, 6), nubianWhiteMat); stS.position.set(-172, 3.5, -1724);
    const stN = new THREE.Mesh(new THREE.BoxGeometry(44, 7.0, 6), nubianWhiteMat); stN.position.set(-172, 3.5, -1760);
    g.add(pitch, stS, stN);
    physics.addBox(-172, -1724, 44.5, 6.5);
    physics.addBox(-172, -1760, 44.5, 6.5);

    // E) Northernmost Exit Gate (عبري • وادي حلفا • معبر أرقين)
    const exL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 8.8, 1.8), nubianWhiteMat); exL.position.set(-265, 4.4, -1864);
    const exR = exL.clone(); exR.position.x = -243;
    const exTop = new THREE.Mesh(new THREE.BoxGeometry(24, 2.2, 2.0), nubianBlueMat); exTop.position.set(-254, 8.4, -1864);
    g.add(exL, exR, exTop);
    addSignboard(g, -254, 8.4, -1862.8, 18.0, 2.2, '▲ طريق عبري • وادي حلفا • معبر أرقين الحدودي', 'نهاية شريان الشمال — الولاية الشمالية', '#1e3a8a', '#fde047', 0);
    physics.addBox(-265, -1864, 2.2, 2.2);
    physics.addBox(-243, -1864, 2.2, 2.2);

    // Rich Dongola Date Palm Avenues
    const palms = [];
    for (let x = -362; x <= -146; x += 18) {
      if (Math.abs(x + 254) > 14) palms.push([x, -1506, 1.25], [x + 6, -1546, 1.15]);
    }
    for (let z = -1850; z <= -1575; z += 34) {
      palms.push([-272, z, 1.15], [-236, z, 1.15]);
    }
    addPalmCluster(g, palms);
    engine.registerChunk(g, -254, -1685, 360);
  }

  // ==================== CHUNK 5: JEBEL BARKAL, KARIMA & MEROWE (جبل البركل وكريمة ومروي — z = -1195) ====================
  {
    const g = new THREE.Group();
    // Connects East of Al-Multaqa (x = -137) -> Merowe Dam West Bank (x = -23)
    addLand(g, -80, -1195, 118, 240, -0.09);
    addRoad(g, -80, -1195, 120, 16, 0.13);
    addHighwayMarkingsX(g, -1195, -136, -26);

    // ICONIC JEBEL BARKAL (جبل البركل المهيب — Flat-Topped Sacred Red Sandstone Mesa + Cobra Pinnacle!)
    const jGrp = new THREE.Group();
    jGrp.position.set(-84, 0, -1258);
    // Massive Flat-Topped Table Mountain Mesa
    const mesaMain = new THREE.Mesh(new THREE.CylinderGeometry(24, 34, 36, 9), barkalRockMat);
    mesaMain.scale.set(1.35, 1.0, 0.85);
    mesaMain.position.y = 18;
    const mesaWing = new THREE.Mesh(new THREE.CylinderGeometry(14, 21, 28, 7), barkalCliffMat);
    mesaWing.position.set(22, 14, 6);
    // Iconic Detached Cobra / Uraeus Pinnacle Spire on the cliff face!
    const pinnacle = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4.4, 32, 7), barkalCliffMat);
    pinnacle.position.set(-24, 16, 16);
    jGrp.add(mesaMain, mesaWing, pinnacle);
    g.add(jGrp);
    physics.addBox(-84, -1258, 66, 46);

    // 3 Royal Napatan Pyramids at the foot of Jebel Barkal!
    [[-122, -1228, 8.0, 13.5], [-104, -1224, 6.8, 11.5], [-52, -1225, 7.5, 12.5]].forEach(([px, pz, r, h]) => {
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), barkalRockMat);
      pyr.rotation.y = Math.PI / 4;
      pyr.position.set(px, h * 0.5, pz);
      g.add(pyr);
      physics.addBox(px, pz, r * 1.4, r * 1.4);
    });
    addSignboard(g, -84, 6.2, -1214, 17.0, 2.3, '🏔️ جبل البركل وأهرامات نبتة — كريمة ومروي', 'أعرق معالم الولاية الشمالية ومملكة كوش', '#78350f', '#fde047', 0);

    // Karima & Merowe Travel Rest Stop & Fuel Station (South side of road x = -80, z = -1160)
    addRoad(g, -80, -1164, 48, 38, 0.125);
    const cRoof = new THREE.Mesh(new THREE.BoxGeometry(24, 0.7, 16), nubianBlueMat); cRoof.position.set(-80, 6.2, -1160);
    const cBand = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.5, 16.4), goldMat); cBand.position.set(-80, 5.7, -1160);
    g.add(cRoof, cBand);
    [[-90, -1166], [-70, -1166], [-90, -1154], [-70, -1154]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 6.0, 8), nubianWhiteMat); col.position.set(px, 3.0, pz);
      g.add(col);
      physics.addBox(px, pz, 1.1, 1.1);
    });
    const restRing = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 5.4, 24),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.84, depthWrite: false })
    );
    restRing.rotation.x = -Math.PI / 2;
    restRing.position.set(-80, 0.22, -1174);
    g.add(restRing);
    addSignboard(g, -80, 6.1, -1170, 15.0, 2.2, '⛽ استراحة كريمة ومروي — جبل البركل', 'تفويل وصيانة مجانية • طريق خزان مروي ← عطبرة', '#0c4a6e', '#fde047', Math.PI);

    addNubianHouse(g, -118, -1155, 16, 5.2, 14);
    addNubianHouse(g, -44, -1155, 16, 5.2, 14);

    addPalmCluster(g, [
      [-126, -1176, 1.2], [-108, -1176, 1.15], [-54, -1176, 1.2], [-36, -1176, 1.15],
      [-126, -1210, 1.1], [-36, -1210, 1.1]
    ]);
    engine.registerChunk(g, -80, -1195, 310);
  }

  // ==================== CHUNK 6: GRAND MEROWE DAM CROSSING -> AL-DAMER / ATBARA (خزان مروي العظيم) ====================
  {
    const g = new THREE.Group();
    // Nile Reservoir & Spillway Basin between Merowe (x = -23) and Al-Damer West Bank (x = +85)
    const reservoir = new THREE.Mesh(new THREE.PlaneGeometry(114, 240, 6, 6), nileMat);
    reservoir.rotation.x = -Math.PI / 2;
    reservoir.position.set(32, -2.12, -1195);
    g.add(reservoir);
    engine.registerWaterMesh(reservoir);

    // Massive Hydroelectric Merowe Dam Crest & Roadway linking x = -24 straight into Al-Damer's x = +122 avenue!
    const damCore = new THREE.Mesh(new THREE.BoxGeometry(112, 3.8, 22), damConcreteMat);
    damCore.position.set(32, -1.78, -1195);
    g.add(damCore);
    addRoad(g, 49, -1195, 150, 16, 0.13, bridgeMat);
    addHighwayMarkingsX(g, -1195, -20, 118);

    // Concrete Spillway Walls, Power Transmission Pylons & Foaming Turbines!
    [-8.6, 8.6].forEach((oz, sideIdx) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(112, 1.4, 0.9), damConcreteMat);
      wall.position.set(32, 0.72, -1195 + oz);
      g.add(wall);
      for (let px = -14; px <= 78; px += 23) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7.2, 1.6), steelMat);
        pylon.position.set(px, 3.6, -1195 + oz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 6), goldMat);
        cap.position.set(px, 7.4, -1195 + oz);
        g.add(pylon, cap);
        if (sideIdx === 0) {
          const foam = new THREE.Mesh(new THREE.PlaneGeometry(16, 13), foamMat);
          foam.rotation.x = -Math.PI / 2;
          foam.position.set(px + 10, -2.0, -1212);
          g.add(foam);
        }
      }
    });

    // Merowe Dam Arch Gantry at Midpoint (x = 32, z = -1195)
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 22), nubianBlueMat);
    archTop.position.set(32, 7.6, -1195);
    g.add(archTop);
    addSignboard(g, 30.7, 7.6, -1195, 17.5, 2.2, '🌊⚡ خزان مروي العظيم — نهر النيل', 'يربط الولاية الشمالية بطريق التحدي وعطبرة', '#0c4a6e', '#fde047', -Math.PI / 2);
    addSignboard(g, 33.3, 7.6, -1195, 17.5, 2.2, '🌊⚡ خزان مروي — نحو جبل البركل ودنقلا', 'مدخل كريمة ومروي وشريان الشمال', '#78350f', '#fde047', Math.PI / 2);

    engine.registerChunk(g, 32, -1195, 300);
  }

  // ==================== 2. REGISTER PHYSICS WALKABLE/DRIVEABLE ZONES ====================
  physics.addDynamicZone('ns_shiry_gate',  { minX: -368, maxX: -140, minZ: -644,  maxZ: -384  }, 'بوابة شريان الشمال • شمال أم درمان');
  physics.addDynamicZone('ns_um_hassan',   { minX: -370, maxX: -138, minZ: -924,  maxZ: -636  }, 'استراحة أم الحسن • صحراء بيوضة — شريان الشمال');
  physics.addDynamicZone('ns_multaqa',     { minX: -370, maxX: -136, minZ: -1244, maxZ: -916  }, 'تقاطع الملتقى • مفترق دنقلا ومروي');
  physics.addDynamicZone('ns_dabba_town',  { minX: -370, maxX: -138, minZ: -1360, maxZ: -1236 }, 'مدينة الدبة • الولاية الشمالية');
  physics.addDynamicZone('ns_dabba_br',    { minX: -263, maxX: -245, minZ: -1500, maxZ: -1352 }, 'كبري الدبة • نهر النيل العظيم');
  physics.addDynamicZone('ns_dongola',     { minX: -382, maxX: -126, minZ: -1872, maxZ: -1492 }, 'مدينة دنقلا • عاصمة الولاية الشمالية');
  physics.addDynamicZone('ns_barkal',      { minX: -142, maxX: -20,  minZ: -1308, maxZ: -1082 }, 'جبل البركل وكريمة ومروي • الولاية الشمالية');
  physics.addDynamicZone('ns_merowe_dam',  { minX: -26,  maxX: 126,  minZ: -1204, maxZ: -1186 }, 'خزان مروي العظيم • طريق الدامر وعطبرة');

  // ==================== 3. REGISTER GPS NODES, EDGES & TACTICAL MAP DATA ====================
  registerHighwayMapData({
    nodes: [
      { id: 'ns_gate',      x: -254, z: -515  },
      { id: 'ns_um_hassan', x: -254, z: -780  },
      { id: 'ns_multaqa',   x: -254, z: -1195 },
      { id: 'ns_dabba',     x: -254, z: -1298 },
      { id: 'ns_dabba_br',  x: -254, z: -1425 },
      { id: 'ns_dongola_s', x: -254, z: -1598 },
      { id: 'ns_dongola_c', x: -254, z: -1675 },
      { id: 'ns_dongola_n', x: -254, z: -1856 },
      { id: 'ns_barkal',    x: -80,  z: -1195 },
      { id: 'ns_merowe_dam',x: 32,   z: -1195 }
    ],
    edges: [
      ['omd_shamb', 'ns_gate'],
      ['ns_gate', 'ns_um_hassan'],
      ['ns_um_hassan', 'ns_multaqa'],
      ['ns_multaqa', 'ns_dabba'],
      ['ns_dabba', 'ns_dabba_br'],
      ['ns_dabba_br', 'ns_dongola_s'],
      ['ns_dongola_s', 'ns_dongola_c'],
      ['ns_dongola_c', 'ns_dongola_n'],
      // Connected Grand Northern Loop: Al-Multaqa <-> Jebel Barkal / Karima <-> Merowe Dam <-> Al-Damer (River Nile State)!
      ['ns_multaqa', 'ns_barkal'],
      ['ns_barkal', 'ns_merowe_dam'],
      ['ns_merowe_dam', 'rn_damer']
    ],
    lands: [
      { x: -254, z: -870,  w: 235, d: 970, color: '#45341f' },
      { x: -254, z: -1685, w: 266, d: 382, color: '#243b2c' },
      { x: -80,  z: -1195, w: 120, d: 240, color: '#4a311e' }
    ],
    labels: [
      { x: -254, z: -515,  text: 'بوابة شريان الشمال',         col: '#38bdf8' },
      { x: -254, z: -780,  text: '⛽ استراحة أم الحسن',         col: '#4ade80' },
      { x: -254, z: -1195, text: 'تقاطع الملتقى',              col: '#fde047' },
      { x: -80,  z: -1245, text: '🏔️ جبل البركل وكريمة',       col: '#fdba74' },
      { x: 32,   z: -1195, text: '🌊 خزان مروي',               col: '#7dd3fc' },
      { x: -254, z: -1425, text: 'كبري الدبة',                 col: '#7dd3fc' },
      { x: -254, z: -1610, text: '🚌 الميناء البري دنقلا',     col: '#fde047' },
      { x: -254, z: -1700, text: '🌴 مدينة دنقلا (الشمالية)',  col: '#4ade80' }
    ],
    bounds: { minX: -430, minZ: -1930 }
  });

  // ==================== 4. REGISTER REST STOPS, FAST POINTS & INTERCITY TRIPS ====================
  engine.registerRestStop({
    id: 'rest_um_hassan',
    name: 'استراحة وطلمبة أم الحسن السفرية (شريان الشمال)',
    x: -230, z: -780, radius: 16
  });
  engine.registerRestStop({
    id: 'rest_karima_barkal',
    name: 'استراحة كريمة ومروي — جبل البركل',
    x: -80, z: -1174, radius: 15
  });
  engine.registerRestStop({
    id: 'rest_dongola_port',
    name: 'الميناء البري — مدينة دنقلا',
    x: -232, z: -1598, radius: 16
  });

  engine.registerFastPoint({
    id: 'fp_um_hassan',
    name: 'استراحة أم الحسن — شريان الشمال',
    sub: 'منتصف صحراء بيوضة • تفويل وشاي مجاني',
    x: -254, z: -772, rotY: Math.PI
  });
  engine.registerFastPoint({
    id: 'fp_jebel_barkal',
    name: 'جبل البركل وكريمة وخزان مروي',
    sub: 'الولاية الشمالية • يربط شريان الشمال بطريق التحدي!',
    x: -80, z: -1195, rotY: Math.PI / 2
  });
  engine.registerFastPoint({
    id: 'fp_dongola_port',
    name: 'الميناء البري — مدينة دنقلا',
    sub: 'عاصمة الولاية الشمالية • النخيل والحضارة النوبية',
    x: -254, z: -1592, rotY: Math.PI
  });

  engine.registerHighwayTrip({
    id: 'trip_shiryan_dongola',
    name: 'رحلة شريان الشمال: أم درمان ⇄ أم الحسن ⇄ الملتقى ⇄ الدبة ⇄ دنقلا',
    short: 'شريان الشمال: أم درمان ← دنقلا',
    totalReward: 2250,
    finishBonus: 550,
    stops: [
      {
        name: 'بوابة شريان الشمال — شمال أم درمان',
        x: -254, z: -515, radius: 20, reward: 240,
        callout: '«انطلقت رحلة شريان الشمال! عبرنا بوابة كرري ودخلنا طريق الصحراء المفتوح نحو أم الحسن.»'
      },
      {
        name: 'استراحة وطلمبة أم الحسن (صحراء بيوضة)',
        x: -254, z: -780, radius: 24, reward: 320, refuel: true,
        callout: '«استراحة أم الحسن الشهيرة! تم تفويل المركبة وشربنا القهوة.. واصل سيدة نحو تقاطع الملتقى!»'
      },
      {
        name: 'تقاطع الملتقى — قلب شريان الشمال',
        x: -254, z: -1195, radius: 22, reward: 320,
        callout: '«وصلنا تقاطع الملتقى! اتجه شمالاً نحو الدبة (أو شرقاً مستقبلاً لجبل البركل وعطبرة).»'
      },
      {
        name: 'عبور كبري الدبة — نهر النيل',
        x: -254, z: -1425, radius: 22, reward: 340,
        callout: '«عبرنا كبري الدبة وسط غابات النخيل! فاضل خطوات وندخل عاصمة الشمالية دنقلا!»'
      },
      {
        name: 'الميناء البري — مدينة دنقلا (الولاية الشمالية)',
        x: -254, z: -1598, radius: 24, reward: 480, refuel: true,
        callout: '«وصلنا الميناء البري في دنقلا بالسلامة! أهلاً بكم في دار النوبة وعاصمة الولاية الشمالية!»'
      }
    ]
  });

  engine.registerHighwayTrip({
    id: 'trip_grand_north_loop',
    name: 'دورة الشمال الكبرى: دنقلا ⇄ جبل البركل ⇄ خزان مروي ⇄ عطبرة',
    short: 'دورة الشمال: دنقلا ← البركل ← عطبرة',
    totalReward: 2550,
    finishBonus: 650,
    stops: [
      {
        name: 'تقاطع الملتقى — الانعطاف شرقاً نحو مروي',
        x: -254, z: -1195, radius: 22, reward: 300,
        callout: '«وصلنا تقاطع الملتقى! لفّ يساراً (شرقاً) نحو كريمة وجبل البركل العظيم.»'
      },
      {
        name: 'جبل البركل وكريمة — استراحة المسافرين',
        x: -80, z: -1195, radius: 24, reward: 380, refuel: true,
        callout: '«جبل البركل وأهرامات نبتة أمامك! تم التفويل المجاني.. استعد لعبور خزان مروي العظيم!»'
      },
      {
        name: 'عبور خزان مروي العظيم — نهر النيل',
        x: 32, z: -1195, radius: 22, reward: 380,
        callout: '«أنت الآن فوق خزان مروي العظيم! واصل شرقاً مباشرة نحو مدينة الدامر وولاية نهر النيل!»'
      },
      {
        name: 'مدينة الدامر — التقاء بطريق التحدي',
        x: 202, z: -1195, radius: 22, reward: 360,
        callout: '«التقينا بطريق التحدي في الدامر! اتجه شمالاً عبر كبري نهر عطبرة للمحطة الأخيرة.»'
      },
      {
        name: 'الميناء البري — مدينة عطبرة (نهاية دورة الشمال)',
        x: 202, z: -1498, radius: 24, reward: 480, refuel: true,
        callout: '«إنجاز أسطوري! أكملت دورة الشمال الكبرى من دنقلا عبر جبل البركل وخزان مروي إلى عطبرة!»'
      }
    ]
  });
}

import * as THREE from 'three';
import { KHARTOUM_REAL_DATA_V88 } from './khartoumRealDataV88.js';
import { addGlowSprite } from './world.js';
import { makeArabicSignTexture } from './khartoumRealism.js';

// ==================== V88: REAL GREATER KHARTOUM 1:8 MAIN WORLD ENGINE ====================
// Built directly from real OpenStreetMap Greater Khartoum coordinates (15.46..15.70N, 32.43..32.66E)
// Scaled at 1:8 (3.1 km x 3.35 km) with 1:1 drivable road widths, all 9 real Nile bridges,
// real Blue Nile / White Nile / Tuti Island geometry, 2,662 collision-free aligned buildings,
// 911 date palms & shade trees, 20 iconic Khartoum landmarks, and 420m spatial Chunk Streaming!

function buildRibbonGeometry(segments, yLevel, widthFn) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vBase = 0;

  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const dx = s.bx - s.ax;
    const dz = s.bz - s.az;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;
    const ux = dx / len;
    const uz = dz / len;
    const nx = -uz;
    const nz = ux;
    const hw = widthFn(s) * 0.5;
    // Slight longitudinal overlap (0.45 * hw) seals every curve corner cleanly with zero gaps!
    const ext = Math.min(hw * 0.48, 3.8);
    const ax = s.ax - ux * ext;
    const az = s.az - uz * ext;
    const bx = s.bx + ux * ext;
    const bz = s.bz + uz * ext;
    const vLen = (len + ext * 2) * 0.08;

    positions.push(
      ax - nx * hw, yLevel, az - nz * hw,
      ax + nx * hw, yLevel, az + nz * hw,
      bx + nx * hw, yLevel, bz + nz * hw,
      bx - nx * hw, yLevel, bz - nz * hw
    );
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    uvs.push(0, 0, 1, 0, 1, vLen, 0, vLen);
    indices.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
    vBase += 4;
  }

  if (vBase === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function buildDashesGeometry(segments, yLevel) {
  const positions = [];
  const normals = [];
  const indices = [];
  let vBase = 0;

  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    if (s.tier < 2) continue;
    const dx = s.bx - s.ax;
    const dz = s.bz - s.az;
    const len = Math.hypot(dx, dz);
    if (len < 10) continue;
    const ux = dx / len;
    const uz = dz / len;
    const nx = -uz * 0.18;
    const nz = ux * 0.18;
    for (let d = 3; d + 4.5 < len; d += 12) {
      const x0 = s.ax + ux * d;
      const z0 = s.az + uz * d;
      const x1 = s.ax + ux * (d + 4.5);
      const z1 = s.az + uz * (d + 4.5);
      positions.push(
        x0 - nx, yLevel, z0 - nz,
        x0 + nx, yLevel, z0 + nz,
        x1 + nx, yLevel, z1 + nz,
        x1 - nx, yLevel, z1 - nz
      );
      normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
      indices.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
      vBase += 4;
    }
  }

  if (vBase === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

function makeMissionBeacon(scene, x, z, colorHex, glowTex, label, type) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.35, 1.2, 12),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  ped.position.y = 0.6;
  const orbMat = new THREE.MeshBasicMaterial({ color: colorHex });
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), orbMat);
  orb.position.y = 2.05;
  const orbGlow = addGlowSprite(g, glowTex, 4.2, 0, 2.05, 0);
  g.add(ped, orb);
  g.userData.noMerge = true;
  g.userData.neverCull = true;
  scene.add(g);
  return {
    type,
    label,
    pos: new THREE.Vector3(x, 1.2, z),
    mesh: g,
    orb,
    orbGlow,
    collected: false
  };
}

function makeSkyBeam(scene, x, z, colorHex) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 2.6, 180, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  m.position.set(x, 90, z);
  m.visible = false;
  m.userData.noMerge = true;
  m.userData.neverCull = true;
  scene.add(m);
  return m;
}

export function buildRealKhartoumWorldV88(scene, physics, tex, isLightGpu = false) {
  const D = KHARTOUM_REAL_DATA_V88;
  const root = new THREE.Group();
  root.name = 'RealKhartoumWorldV88';
  root.userData.noMerge = true;
  root.userData.neverCull = true;
  scene.add(root);

  // Enable Real Khartoum 1:8 Physics (Real curved Nile blocking + 9 real Bridges pass-through + real District lookup!)
  if (physics && typeof physics.enableRealKhartoumMode === 'function') {
    physics.enableRealKhartoumMode({
      bounds: D.bounds,
      rivers: D.rivers,
      bridges: D.bridges,
      districts: D.districts
    });
  }

  // ==================== MOBILE-SAFE ANTI-Z-FIGHTING MATERIALS ====================
  const terrainMat = new THREE.MeshLambertMaterial({
    map: tex.sandGround,
    color: 0xd6bc92,
    polygonOffset: true,
    polygonOffsetFactor: 3,
    polygonOffsetUnits: 3
  });
  if (tex.sandGround) {
    tex.sandGround.wrapS = THREE.RepeatWrapping;
    tex.sandGround.wrapT = THREE.RepeatWrapping;
    tex.sandGround.repeat.set(90, 90);
  }

  const bankMat = new THREE.MeshLambertMaterial({
    color: 0xb99d72,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1
  });
  const waterMat = new THREE.MeshLambertMaterial({
    color: 0x0f5685,
    emissive: 0x072945,
    emissiveIntensity: 0.22,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const tutiGreenMat = new THREE.MeshLambertMaterial({
    color: 0x2d6e32,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  if (tex.asphaltAlbedo) {
    tex.asphaltAlbedo.wrapS = THREE.RepeatWrapping;
    tex.asphaltAlbedo.wrapT = THREE.RepeatWrapping;
  }
  if (tex.bridgeAlbedo) {
    tex.bridgeAlbedo.wrapS = THREE.RepeatWrapping;
    tex.bridgeAlbedo.wrapT = THREE.RepeatWrapping;
  }
  const roadMat = new THREE.MeshLambertMaterial({
    map: tex.asphaltAlbedo,
    color: 0xcfd4dc,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5
  });
  const bridgeDeckMat = new THREE.MeshLambertMaterial({
    map: tex.bridgeAlbedo || tex.asphaltAlbedo,
    color: 0xdbe2ea,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6
  });
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    polygonOffset: true,
    polygonOffsetFactor: -8,
    polygonOffsetUnits: -8
  });

  // Architectural Building Materials
  const glassTowerMat = new THREE.MeshLambertMaterial({ map: tex.facadeDark || tex.housePlaster, color: 0x7da2c2 });
  const creamAptMat   = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xf1e7d7 });
  const omdOchreMat   = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xd5a574 });
  const whiteMat      = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xfaf7f0 });
  const brickMat      = new THREE.MeshLambertMaterial({ color: 0xa24634 });
  const steelMat      = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const goldMat       = new THREE.MeshLambertMaterial({ color: 0xeab308 });
  const blueTrimMat   = new THREE.MeshLambertMaterial({ color: 0x0e4d82 });
  const greenDomeMat  = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const redStandMat   = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const blueStandMat  = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const silverDomeMat = new THREE.MeshLambertMaterial({ color: 0xdbeafe });
  const trunkMat      = new THREE.MeshLambertMaterial({ color: 0x5c3e26 });
  const leafMat       = new THREE.MeshLambertMaterial({ color: 0x1e6928 });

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

  // ==================== 1. GLOBAL KHARTOUM LANDMASS GROUND SLAB ====================
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4600, 4800, 16, 16), terrainMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(130, -0.14, 200);
  root.add(ground);

  // ==================== 2. REAL CURVED BLUE NILE, WHITE NILE, MAIN NILE & TUTI ISLAND ====================
  const waterMeshes = [];
  const riverSegs = [];
  for (let i = 0; i < D.rivers.length; i++) {
    const rv = D.rivers[i];
    const pts = rv.p;
    for (let j = 0; j + 3 < pts.length; j += 2) {
      riverSegs.push({ ax: pts[j], az: pts[j + 1], bx: pts[j + 2], bz: pts[j + 3], w: rv.w });
    }
  }
  const bankGeo = buildRibbonGeometry(riverSegs, -0.07, (s) => s.w + 14);
  if (bankGeo) {
    const bankMesh = new THREE.Mesh(bankGeo, bankMat);
    root.add(bankMesh);
  }
  const waterGeo = buildRibbonGeometry(riverSegs, -0.03, (s) => s.w);
  if (waterGeo) {
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    root.add(waterMesh);
    waterMeshes.push(waterMesh);
  }

  // Real Tuti Island Lush Green Polygon!
  if (D.tuti && D.tuti.length >= 6) {
    const shape = new THREE.Shape();
    shape.moveTo(D.tuti[0], -D.tuti[1]);
    for (let i = 2; i + 1 < D.tuti.length; i += 2) {
      shape.lineTo(D.tuti[i], -D.tuti[i + 1]);
    }
    shape.closePath();
    const tGeo = new THREE.ShapeGeometry(shape);
    tGeo.rotateX(-Math.PI / 2);
    const tutiMesh = new THREE.Mesh(tGeo, tutiGreenMat);
    tutiMesh.position.y = 0.015;
    root.add(tutiMesh);
  }

  // ==================== 3. SPATIAL CHUNK STREAMING ENGINE (420m x 420m CELLS) ====================
  const CHUNK_SIZE = 420;
  const chunkMap = new Map();
  const getChunkBucket = (x, z) => {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const key = `${cx},${cz}`;
    let b = chunkMap.get(key);
    if (!b) {
      b = {
        key,
        cx: (cx + 0.5) * CHUNK_SIZE,
        cz: (cz + 0.5) * CHUNK_SIZE,
        roads: [],
        b0: [],
        b1: [],
        b2: [],
        trees: [],
        group: new THREE.Group()
      };
      b.group.userData.noMerge = true;
      b.group.userData.neverCull = true;
      chunkMap.set(key, b);
    }
    return b;
  };

  // Partition ALL real OSM road segments into chunks!
  for (let r = 0; r < D.roads.length; r++) {
    const [tier, isBridge, pts] = D.roads[r];
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3];
      const mx = (ax + bx) * 0.5;
      const mz = (az + bz) * 0.5;
      const bucket = getChunkBucket(mx, mz);
      bucket.roads.push({ ax, az, bx, bz, tier, isBridge });
    }
  }

  // Partition ALL 2,662 collision-free aligned buildings into chunks & register physics boxes!
  const B = D.buildings;
  for (let i = 0; i + 6 < B.length; i += 7) {
    const bx = B[i], bz = B[i + 1], rot = B[i + 2] * 0.01;
    const bw = B[i + 3], bh = B[i + 4], bd = B[i + 5], style = B[i + 6];
    const bucket = getChunkBucket(bx, bz);
    const rec = [bx, bz, rot, bw, bh, bd];
    if (style === 0) bucket.b0.push(rec);
    else if (style === 1) bucket.b1.push(rec);
    else bucket.b2.push(rec);

    // Axis-aligned collision approximation slightly inset so angled buildings never clip roads
    const cosA = Math.abs(Math.cos(rot));
    const sinA = Math.abs(Math.sin(rot));
    const effW = (bw * cosA + bd * sinA) * 0.88;
    const effD = (bw * sinA + bd * cosA) * 0.88;
    physics.addBox(bx, bz, effW, effD);
  }

  // Partition ALL 911 trees into chunks!
  const T = D.trees;
  for (let i = 0; i + 2 < T.length; i += 3) {
    const tx = T[i], tz = T[i + 1], sc = T[i + 2] * 0.1;
    getChunkBucket(tx, tz).trees.push([tx, tz, sc]);
  }

  // Shared unit geometries for ultra-fast GPU instancing
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const palmTrunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 6.4, 6);
  const palmLeafGeo = new THREE.ConeGeometry(2.6, 2.2, 7);
  const dummy = new THREE.Object3D();

  const buildInstancedBuildings = (group, list, mat) => {
    if (!list.length) return;
    const inst = new THREE.InstancedMesh(unitBoxGeo, mat, list.length);
    for (let i = 0; i < list.length; i++) {
      const [bx, bz, rot, bw, bh, bd] = list[i];
      dummy.position.set(bx, bh * 0.5, bz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(bw, bh, bd);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  };

  const chunks = [];
  for (const b of chunkMap.values()) {
    // 1. Merged Road Asphalt Ribbon
    const rGeo = buildRibbonGeometry(b.roads, 0.09, (s) => (s.tier === 3 ? 16.5 : s.tier === 2 ? 13.5 : 10.5));
    if (rGeo) b.group.add(new THREE.Mesh(rGeo, roadMat));

    // 2. Merged Center Lane Dashes
    const dGeo = buildDashesGeometry(b.roads, 0.14);
    if (dGeo) b.group.add(new THREE.Mesh(dGeo, dashMat));

    // 3. Instanced Buildings (3 draw calls max per chunk!)
    buildInstancedBuildings(b.group, b.b0, glassTowerMat);
    buildInstancedBuildings(b.group, b.b1, creamAptMat);
    buildInstancedBuildings(b.group, b.b2, omdOchreMat);

    // 4. Instanced Date Palms / Shade Trees (2 draw calls per chunk!)
    if (b.trees.length) {
      const trInst = new THREE.InstancedMesh(palmTrunkGeo, trunkMat, b.trees.length);
      const lfInst = new THREE.InstancedMesh(palmLeafGeo, leafMat, b.trees.length);
      for (let i = 0; i < b.trees.length; i++) {
        const [tx, tz, sc] = b.trees[i];
        dummy.position.set(tx, 3.2 * sc, tz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        trInst.setMatrixAt(i, dummy.matrix);
        dummy.position.set(tx, 6.6 * sc, tz);
        dummy.rotation.set(Math.PI, i * 0.7, 0);
        dummy.scale.set(sc * 1.15, sc, sc * 1.15);
        dummy.updateMatrix();
        lfInst.setMatrixAt(i, dummy.matrix);
      }
      trInst.instanceMatrix.needsUpdate = true;
      lfInst.instanceMatrix.needsUpdate = true;
      b.group.add(trInst, lfInst);
    }

    root.add(b.group);
    chunks.push({ group: b.group, cx: b.cx, cz: b.cz, radius: 520 });
  }

  // ==================== 4. ALL 9 REAL KHARTOUM RIVER BRIDGES (3D SUPERSTRUCTURES) ====================
  for (let i = 0; i < D.bridges.length; i++) {
    const br = D.bridges[i];
    const bg = new THREE.Group();
    bg.userData.noMerge = true;
    bg.userData.neverCull = true;
    const dx = br.x2 - br.x1;
    const dz = br.z2 - br.z1;
    const len = Math.hypot(dx, dz);
    const mx = (br.x1 + br.x2) * 0.5;
    const mz = (br.z1 + br.z2) * 0.5;
    const yaw = Math.atan2(dx, dz);

    bg.position.set(mx, 0, mz);
    bg.rotation.y = yaw;

    // Flush Drivable Bridge Deck (y = 0.13 -> 100% smooth crossing over Nile water!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(br.w, 0.45, len + 10), bridgeDeckMat);
    deck.position.y = -0.095;
    bg.add(deck);

    // Side Guardrails
    const railH = 1.35;
    const hw = br.w * 0.5 - 0.5;
    [-hw, hw].forEach((ox) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.5, railH, len + 4), steelMat);
      rail.position.set(ox, railH * 0.5 + 0.1, 0);
      bg.add(rail);
    });

    // Architectural Bridge Signature Superstructure!
    if (br.style === 'cable' || br.style === 'suspension') {
      const pCount = br.style === 'suspension' ? 2 : 2;
      const pOffsets = [-len * 0.24, len * 0.24];
      const towerH = br.style === 'suspension' ? 28 : 24;
      pOffsets.forEach((pz) => {
        [-hw, hw].forEach((ox) => {
          const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.5, towerH, 1.8), whiteMat);
          pylon.position.set(ox, towerH * 0.5, pz);
          bg.add(pylon);
        });
        const topBeam = new THREE.Mesh(new THREE.BoxGeometry(br.w + 1.2, 1.8, 1.6), br.style === 'suspension' ? goldMat : blueTrimMat);
        topBeam.position.set(0, towerH - 1.5, pz);
        bg.add(topBeam);
      });
      // Stay Cables
      [-hw, hw].forEach((ox) => {
        const cable = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, len * 0.82), goldMat);
        cable.position.set(ox, towerH * 0.62, 0);
        bg.add(cable);
      });
    } else if (br.style === 'truss') {
      // Historic Steel Truss Arch (Blue Nile Bridge & White Nile Omdurman Bridge)
      [-hw, hw].forEach((ox) => {
        for (let pz = -len * 0.44; pz <= len * 0.44; pz += 18) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.2, 0.6), steelMat);
          post.position.set(ox, 3.1, pz);
          bg.add(post);
        }
        const topChord = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, len * 0.88), steelMat);
        topChord.position.set(ox, 6.2, 0);
        bg.add(topChord);
      });
      for (let pz = -len * 0.42; pz <= len * 0.42; pz += 22) {
        const cross = new THREE.Mesh(new THREE.BoxGeometry(br.w, 0.5, 0.5), goldMat);
        cross.position.set(0, 6.2, pz);
        bg.add(cross);
      }
    } else {
      // Modern Beam Viaduct Streetlamp Columns
      for (let pz = -len * 0.42; pz <= len * 0.42; pz += 24) {
        [-hw, hw].forEach((ox) => {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.4, 6), steelMat);
          pole.position.set(ox, 2.7, pz);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), goldMat);
          bulb.position.set(ox, 5.5, pz);
          bg.add(pole, bulb);
        });
      }
    }

    // Bridge Name Signboard Overhead
    addSignboard(bg, 0, 7.6, -len * 0.36, 15.0, 2.0, br.n, 'ولاية الخرطوم • الخريطة الأصلية', '#0c4a6e', '#fde047', 0);
    root.add(bg);
    chunks.push({ group: bg, cx: mx, cz: mz, radius: 780 });
  }

  // ==================== 5. ICONIC 3D KHARTOUM LANDMARKS AT EXACT REAL 1:8 COORDINATES ====================
  const landmarksGroup = new THREE.Group();
  landmarksGroup.userData.noMerge = true;
  landmarksGroup.userData.neverCull = true;
  root.add(landmarksGroup);

  const addLandmarkChunk = (cx, cz, fn, radius = 680) => {
    const lg = new THREE.Group();
    lg.userData.noMerge = true;
    lg.userData.neverCull = true;
    fn(lg);
    root.add(lg);
    chunks.push({ group: lg, cx, cz, radius });
  };

  // A) Burj Al-Fateh (Egg Tower) & Al-Mugran Confluence (-367, -235)
  const riftGroup = new THREE.Group();
  riftGroup.position.set(-367, 86, -235);
  {
    const rRing = new THREE.Mesh(
      new THREE.TorusGeometry(20, 2.2, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55 })
    );
    rRing.rotation.x = Math.PI * 0.42;
    const rCore = new THREE.Mesh(
      new THREE.SphereGeometry(9, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0x450a0a })
    );
    riftGroup.add(rRing, rCore);
    riftGroup.userData.noMerge = true;
    riftGroup.userData.neverCull = true;
    root.add(riftGroup);
  }

  addLandmarkChunk(-367, -235, (g) => {
    // Signature Egg-Shaped Burj Al-Fateh!
    const base = new THREE.Mesh(new THREE.CylinderGeometry(14, 16, 6, 16), whiteMat);
    base.position.set(-367, 3, -235);
    const egg = new THREE.Mesh(new THREE.SphereGeometry(14, 18, 14), glassTowerMat);
    egg.scale.set(0.95, 2.95, 0.72);
    egg.position.set(-367, 35, -235);
    const goldSpine = new THREE.Mesh(new THREE.TorusGeometry(14.3, 0.75, 8, 24), goldMat);
    goldSpine.scale.set(0.95, 2.95, 0.72);
    goldSpine.position.set(-367, 35, -235);
    g.add(base, egg, goldSpine);
    physics.addBox(-367, -235, 28, 24);
    addSignboard(g, -367, 10.5, -218, 16, 2.4, 'برج الفاتح — المقرن', 'ملتقى النيلين الأزرق والأبيض', '#0c4a6e', '#fde047', 0);
  }, 1150);

  // B) Republican Palace (-51, -193)
  addLandmarkChunk(-51, -193, (g) => {
    const main = new THREE.Mesh(new THREE.BoxGeometry(36, 11, 20), whiteMat); main.position.set(-51, 5.5, -193);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), goldMat); dome.position.set(-51, 11, -193);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(10, 9, 26), whiteMat); wingL.position.set(-72, 4.5, -193);
    const wingR = wingL.clone(); wingR.position.x = -30;
    g.add(main, dome, wingL, wingR);
    physics.addBox(-51, -193, 52, 26);
    addSignboard(g, -51, 13.5, -181, 16, 2.4, 'القصر الجمهوري — الخرطوم', 'شارع النيل • وسط الخرطوم', '#064e3b', '#fde047', 0);
  }, 820);

  // C) University of Khartoum (114, -239)
  addLandmarkChunk(114, -239, (g) => {
    const quad = new THREE.Mesh(new THREE.BoxGeometry(38, 10, 22), brickMat); quad.position.set(114, 5, -239);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(40, 1.2, 24), creamAptMat); roof.position.set(114, 10.5, -239);
    const clockTw = new THREE.Mesh(new THREE.BoxGeometry(6, 18, 6), brickMat); clockTw.position.set(114, 9, -239);
    g.add(quad, roof, clockTw);
    physics.addBox(114, -239, 40, 24);
    addSignboard(g, 114, 12.5, -225, 15, 2.3, 'جامعة الخرطوم — 1902م', 'شارع الجامعة والنيل', '#7f1d1d', '#fde047', 0);
  }, 750);

  // D) Souq Al-Arabi & Grand Mosque (-118, -90)
  addLandmarkChunk(-118, -90, (g) => {
    const hall = new THREE.Mesh(new THREE.BoxGeometry(24, 8, 20), creamAptMat); hall.position.set(-118, 4, -90);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), greenDomeMat); dome.position.set(-118, 8, -90);
    const min1 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 24, 8), creamAptMat); min1.position.set(-103, 12, -98);
    const min2 = min1.clone(); min2.position.set(-133, 12, -98);
    g.add(hall, dome, min1, min2);
    physics.addBox(-118, -90, 26, 22);
    addSignboard(g, -118, 10.5, -78, 15, 2.3, 'السوق العربي والمسجد الكبير', 'قلب العاصمة الخرطوم', '#065f46', '#fde047', 0);
  }, 750);

  // E) Khartoum International Airport (244, 76)
  addLandmarkChunk(244, 76, (g) => {
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(24, 165), roadMat);
    runway.rotation.x = -Math.PI / 2; runway.rotation.z = -0.18;
    runway.position.set(270, 0.08, 76);
    const term = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 44), whiteMat); term.position.set(222, 4.5, 76);
    const atc = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.6, 24, 10), whiteMat); atc.position.set(224, 12, 46);
    const atcTop = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 3.4, 4.2, 10), glassTowerMat); atcTop.position.set(224, 25, 46);
    // Parked Jetliner
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 22, 10), whiteMat);
    fuse.rotation.x = Math.PI / 2; fuse.position.set(248, 3.2, 74);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(22, 0.45, 4.2), silverDomeMat); wing.position.set(248, 2.8, 74);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 3.5), blueTrimMat); tail.position.set(248, 5.4, 83);
    g.add(runway, term, atc, atcTop, fuse, wing, tail);
    physics.addBox(222, 76, 25, 46);
    physics.addBox(224, 46, 8, 8);
    addSignboard(g, 208, 10.5, 76, 17, 2.5, '✈️ مطار الخرطوم الدولي', 'شارع إفريقيا • صالة المغادرة', '#0c4a6e', '#fde047', -Math.PI / 2);
  }, 900);

  // F) Green Square (255, 369)
  addLandmarkChunk(255, 369, (g) => {
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(110, 90), tutiGreenMat);
    lawn.rotation.x = -Math.PI / 2; lawn.position.set(255, 0.04, 369);
    const mon = new THREE.Mesh(new THREE.ConeGeometry(4.5, 16, 6), goldMat); mon.position.set(255, 8, 369);
    g.add(lawn, mon);
    physics.addBox(255, 369, 9, 9);
    addSignboard(g, 255, 7.5, 326, 15, 2.3, '🌳 الساحة الخضراء — الخرطوم', 'متنفس العاصمة • شارع إفريقيا', '#14532d', '#fde047', 0);
  }, 750);

  // G) Khartoum Land Port (107, 654)
  addLandmarkChunk(107, 654, (g) => {
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(36, 7.5, 22), creamAptMat); bldg.position.set(107, 3.75, 654);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(44, 0.8, 28), blueTrimMat); canopy.position.set(107, 7.8, 654);
    g.add(bldg, canopy);
    physics.addBox(107, 654, 38, 24);
    addSignboard(g, 107, 9.5, 639, 17, 2.4, '🚌 الميناء البري — الخرطوم', 'الصحافة • سفريات الولايات', '#0c4a6e', '#fde047', 0);
  }, 750);

  // H) Omdurman Mahdi Dome (-633, -735)
  addLandmarkChunk(-633, -735, (g) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(18, 8, 18), whiteMat); base.position.set(-633, 4, -735);
    const dome = new THREE.Mesh(new THREE.ConeGeometry(7.2, 16, 12), silverDomeMat); dome.position.set(-633, 16, -735);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3.5, 6), goldMat); spire.position.set(-633, 25.5, -735);
    g.add(base, dome, spire);
    physics.addBox(-633, -735, 19, 19);
    addSignboard(g, -633, 10, -722, 16, 2.4, 'قبة الإمام المهدي — أم درمان', 'البقعة العتيقة • أم درمان', '#064e3b', '#fde047', 0);
  }, 850);

  // I) Al-Merrikh Stadium (-757, -615) & Al-Hilal Stadium (-793, -772)
  const buildStadium = (cx, cz, standMat, title, sub, bgHex) => {
    addLandmarkChunk(cx, cz, (g) => {
      const pitch = new THREE.Mesh(new THREE.PlaneGeometry(54, 36), tutiGreenMat);
      pitch.rotation.x = -Math.PI / 2; pitch.position.set(cx, 0.05, cz);
      const n = new THREE.Mesh(new THREE.BoxGeometry(58, 9.5, 7), standMat); n.position.set(cx, 4.75, cz - 22);
      const s = n.clone(); s.position.z = cz + 22;
      const w = new THREE.Mesh(new THREE.BoxGeometry(7, 9.5, 46), standMat); w.position.set(cx - 31, 4.75, cz);
      const e = w.clone(); e.position.x = cx + 31;
      g.add(pitch, n, s, w, e);
      physics.addBox(cx, cz - 22, 58, 7.5);
      physics.addBox(cx, cz + 22, 58, 7.5);
      physics.addBox(cx - 31, cz, 7.5, 46);
      physics.addBox(cx + 31, cz, 7.5, 46);
      addSignboard(g, cx, 11.5, cz + 26, 17, 2.4, title, sub, bgHex, '#fde047', 0);
    }, 850);
  };
  buildStadium(-757, -615, redStandMat, '⚽ إستاد المريخ — القلعة الحمراء', 'شارع العرضة • أم درمان', '#7f1d1d');
  buildStadium(-793, -772, blueStandMat, '⚽ إستاد الهلال — الجوهرة الزرقاء', 'شارع العرضة شمال • أم درمان', '#1e3a8a');

  // J) SafeHouse Welcome Plaza & Driveway Pad in East Nile (840, 12)
  addLandmarkChunk(D.safeHouse.x, D.safeHouse.z, (g) => {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(54, 46), roadMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(D.safeHouse.x + 8, 0.06, D.safeHouse.z + 6);
    g.add(pad);
    addSignboard(g, D.safeHouse.x + 26, 5.2, D.safeHouse.z - 14, 13.5, 2.2, '🏠 حي النصر — شرق النيل', 'منزلك الآمن • مدخل كبري المنشية', '#065f46', '#fde047', 0);
  }, 750);

  // ==================== 6. COMPATIBLE STORY BEACONS, SKY BEAMS & GATES ====================
  const beacon         = makeMissionBeacon(scene, -395, -369, 0x38bdf8, tex.glowCyan,  'تشغيل منارة جزيرة توتي', 'tuti_beacon');
  const omdBeacon      = makeMissionBeacon(scene, -633, -720, 0xf59e0b, tex.glowGold,  'تشغيل منارة أم درمان', 'omd_beacon');
  const mugranTerminal = makeMissionBeacon(scene, -352, -220, 0xef4444, tex.glowRed,   'وحدة إغلاق الصدع — المقرن', 'mugran_terminal');
  const airportRadar   = makeMissionBeacon(scene, 232,  56,   0x38bdf8, tex.glowCyan,  'رادار مطار الخرطوم الدولي', 'airport_radar');
  const sobaConsole    = makeMissionBeacon(scene, 1462, 1272, 0x4ade80, tex.glowGreen, 'لوحة تحكم محطة سوبا', 'soba_console');
  const bahriCore      = makeMissionBeacon(scene, -5,   -725, 0xfacc15, tex.glowGold,  'قلب شبكة الخرطوم بحري', 'bahri_core');
  const sahaBeacon     = makeMissionBeacon(scene, 255,  352,  0x4ade80, tex.glowGreen, 'منارة الساحة الخضراء', 'saha_beacon');
  const stadiumBeacon  = makeMissionBeacon(scene, -757, -582, 0xef4444, tex.glowRed,   'منارة إستاد المريخ', 'stadium_beacon');

  const skyBeam        = makeSkyBeam(scene, -395, -369, 0x38bdf8);
  const omdSkyBeam     = makeSkyBeam(scene, -633, -720, 0xf59e0b);
  const sahaSkyBeam    = makeSkyBeam(scene, 255,  352,  0x4ade80);
  const stadiumSkyBeam = makeSkyBeam(scene, -757, -582, 0xef4444);

  const waypointBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 2.2, 140, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })
  );
  waypointBeam.visible = false;
  waypointBeam.userData.noMerge = true;
  waypointBeam.userData.neverCull = true;
  scene.add(waypointBeam);

  // Invisible compatibility gate stubs (open world Khartoum!)
  const makeStubGate = () => { const g = new THREE.Group(); g.visible = false; return g; };

  const worldRefs = {
    isRealKhartoumV88: true,
    root,
    chunks,
    waterMeshes,
    lampBulbs: [],
    lampHalos: [],
    worldHitMeshes: [],
    riftGroup,
    waypointBeam,
    beacon,
    omdBeacon,
    mugranTerminal,
    airportRadar,
    sobaConsole,
    bahriCore,
    sahaBeacon,
    stadiumBeacon,
    skyBeam,
    omdSkyBeam,
    sahaSkyBeam,
    stadiumSkyBeam,
    mugranGate: makeStubGate(),
    makNimrGate: makeStubGate(),
    bridgeGate: makeStubGate(),
    omdGate: makeStubGate(),
    shambatGate: makeStubGate(),
    _lastStreamT: -1,
    updateStreaming(focusPos, isWeakMobile = false, isMobile = false) {
      if (!focusPos) return;
      const mult = isWeakMobile ? 0.92 : (isMobile ? 1.18 : 1.75);
      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i];
        const r = c.radius * mult;
        const dx = focusPos.x - c.cx;
        const dz = focusPos.z - c.cz;
        const vis = (dx * dx + dz * dz) <= (r * r);
        if (c.group.visible !== vis) c.group.visible = vis;
      }
    }
  };

  // Initial stream around Al-Mugran & SafeHouse
  worldRefs.updateStreaming({ x: D.safeHouse.x, z: D.safeHouse.z }, isLightGpu, isLightGpu);
  return worldRefs;
}

export function updateRealKhartoumWorldV88(worldRefs, elapsed, focusPos, isNight, weather, scene, { isWeakMobile = false, isMobile = false } = {}) {
  if (!worldRefs) return;
  if (elapsed - worldRefs._lastStreamT >= 0.25) {
    worldRefs._lastStreamT = elapsed;
    worldRefs.updateStreaming(focusPos, isWeakMobile, isMobile);
  }
  // Subtle Nile water shimmer
  for (let i = 0; i < worldRefs.waterMeshes.length; i++) {
    const m = worldRefs.waterMeshes[i];
    if (m.material && m.material.emissiveIntensity !== undefined) {
      m.material.emissiveIntensity = (isNight ? 0.28 : 0.16) + Math.sin(elapsed * 1.4 + i) * 0.04;
    }
  }
  // Rotate Blood Rift over Burj Al-Fateh
  if (worldRefs.riftGroup) {
    worldRefs.riftGroup.rotation.y = elapsed * 0.45;
  }
}

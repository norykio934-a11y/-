import * as THREE from 'three';
import { addGlowSprite } from './world.js';
import { createContactShadowTexture } from './khartoumRealism.js';

// ==================== REALISTIC SCULPTED BEVELED CAR GEOMETRY HELPERS ====================
function makeExtrudedProfile(pts2D, width, bevel = 0.1) {
  const sh = new THREE.Shape();
  sh.moveTo(pts2D[0][0], pts2D[0][1]);
  for (let i = 1; i < pts2D.length; i++) sh.lineTo(pts2D[i][0], pts2D[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: Math.max(0.1, width - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6
  });
  // ExtrudeGeometry extrudes along +Z from 2D (X=carLength, Y=carHeight).
  // Center along extrusion depth and rotate Y by -PI/2 so car nose (+X in 2D) points along +Z!
  geo.translate(0, 0, -(width - bevel * 2) * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

let _plateCache = null;
function getSudanPlateTexture() {
  if (_plateCache) return _plateCache;
  const c = document.createElement('canvas');
  c.width = 160; c.height = 56;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 160, 56);
  ctx.fillStyle = '#1d4ed8'; ctx.fillRect(0, 0, 160, 16);
  ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 156, 52);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SUDAN  •  الخرطوم', 80, 12);
  ctx.fillStyle = '#0f172a'; ctx.font = '900 24px monospace';
  ctx.fillText('KH 4026', 80, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _plateCache = tex;
  return tex;
}

let _alloyRimTex = null;
function getAlloyRimTexture() {
  if (_alloyRimTex) return _alloyRimTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181c24'; ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#d4dce8'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(64, 64, 54, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); ctx.stroke();
  }
  ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(64, 64, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(64, 64, 7, 0, Math.PI * 2); ctx.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  _alloyRimTex = tex;
  return tex;
}

// 2-Mesh Optimized Alloy Wheel (replaces 9 separate meshes per wheel -> saves ~980 draw calls across 35 cars!)
function buildDetailedWheel(radius, width, tireMat, rimMat) {
  const spin = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 12), tireMat);
  tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, width + 0.03, 10), rimMat);
  rim.rotation.z = Math.PI / 2;
  spin.add(tire, rim);
  return spin;
}

export class VehicleManager {
  constructor(scene, physics, tex, audio) {
    this.scene = scene;
    this.physics = physics;
    this.tex = tex;
    this.audio = audio;
    this.vehicles = [];
    this.activeVehicle = null;
    this.gunnerVehicle = null;
    this.hornCd = 0;
    this.tuning = { colorHex: 0xe2e6ec, turbo: false, armorRam: false };

    this.headlight = new THREE.SpotLight(0xfff4d6, 0, 82, Math.PI / 3.3, 0.48, 1.2);
    this.headTarget = new THREE.Object3D();
    scene.add(this.headlight, this.headTarget);
    this.headlight.target = this.headTarget;

    // Shared sculpted geometries (fast memory & GPU batching!)
    this._geos = {
      gtBody: makeExtrudedProfile([
        [-2.35, 0.28], [2.32, 0.26], [2.42, 0.46], [2.15, 0.68], [1.22, 0.78],
        [0.45, 1.18], [-0.85, 1.16], [-1.72, 0.84], [-2.32, 0.78], [-2.40, 0.48]
      ], 2.04, 0.12),
      cruiserBody: makeExtrudedProfile([
        [-2.42, 0.42], [2.42, 0.42], [2.46, 0.78], [2.25, 1.14], [1.25, 1.22],
        [0.82, 1.92], [-1.95, 1.90], [-2.38, 1.22], [-2.44, 0.78]
      ], 2.04, 0.11),
      hiluxBody: makeExtrudedProfile([
        [-2.48, 0.42], [2.46, 0.42], [2.50, 0.74], [2.28, 1.10], [1.28, 1.16],
        [0.78, 1.84], [-0.42, 1.84], [-0.52, 1.18], [-2.42, 1.16], [-2.50, 0.76]
      ], 2.02, 0.10),
      rakshaNose: makeExtrudedProfile([
        [-1.18, 0.32], [1.22, 0.34], [1.46, 0.74], [1.24, 1.28], [0.76, 1.32],
        [0.52, 0.86], [-1.14, 0.86]
      ], 1.28, 0.08)
    };

    this._spawnInitialFleet();
  }

  _spawnInitialFleet() {
    this.spawnVehicle('hilux',   'بوكس هايلوكس — حي النصر (4x4)',     235.5, -2.5,   -Math.PI / 2, 0xe2e6ec);
    this.spawnVehicle('raksha',  'ركشة سوق ستة الحاج يوسف',            224.0, -56.0,  0,            0xdc2626);
    this.spawnVehicle('hilux',   'بوكس طوارئ مستشفى شرق النيل',        162.0, 22.0,   -Math.PI / 2, 0xdce4ec);
    this.spawnVehicle('hilux',   'بوكس شارع النيل',                    3.6,   -16.0,  Math.PI,      0xcbd5e1);
    this.spawnVehicle('raksha',  'ركشة السوق العربي',                  -3.6,  -46.0,  Math.PI - 0.15, 0xdc2626);
    this.spawnVehicle('hilux',   'بوكس طوارئ كبري توتي',               3.4,   -144.0, Math.PI + 0.1, 0x475569);
    this.spawnVehicle('hilux',   'بوكس جامعة الخرطوم',                 20.0,  56.0,   -Math.PI / 2, 0x1e3a5f);
    this.spawnVehicle('hilux',   'بوكس دورية أم درمان',                -240.0,-142.0, Math.PI / 2,  0xb89f78);
    this.spawnVehicle('gt',      'سيارة سباق GT — حي النصر',           222.0, 20.0,   -Math.PI / 2, 0xe11d48);
    this.spawnVehicle('gt',      'سيارة سباق GT — مطار الخرطوم',       26.0,  218.0,  Math.PI / 2,  0xf59e0b);
    this.spawnVehicle('gt',      'سيارة سباق GT — حي الرياض',          -60.0, 174.0,  0,            0x2563eb);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 مدرّع — الساحة الخضراء', 18.0, 266.0,  Math.PI,      0x18181b);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 مدرّع — سوبا شرق',       348.0, 62.0,  0,            0x3f4e3c);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — الخرطوم بحري',         202.0,-156.0, Math.PI,      0xe2e8f0);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — إستاد أم درمان',      -268.0,-288.0, -Math.PI / 2, 0x7c2d12);
    this.spawnVehicle('gt',      'سيارة سباق GT — شارع الستين',         184.0, 224.0,  0,            0x0ea5e9);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — حي المعمورة',          258.0, 304.0,  Math.PI / 2,  0xf8fafc);
    this.spawnVehicle('gt',      'سيارة سباق GT — الصافية وكافوري',     328.0,-268.0,  Math.PI,      0x10b981);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — حي المهندسين',         -266.0,-72.0,  0,            0xe2e6ec);
    // V27 Complete Khartoum Fleet (Amarat, Kalakla, Fitaihab, Al-Merrikh, Halfaya, Karari)
    this.spawnVehicle('gt',      'سيارة سباق GT — العمارات ش15',        -120.0, 290.0,  0,            0xf43f5e);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — الكلاكلة اللفة',        16.0,  406.0,  Math.PI,      0xf8fafc);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — حي الفتيحاب',          -254.0, 210.0,  Math.PI,      0x1e293b);
    this.spawnVehicle('gt',      'سيارة سباق GT — إستاد المريخ',        -434.0,-236.0,  Math.PI / 2,  0xdc2626);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — حلفاية الملوك',         202.0,-432.0,  0,            0xe2e8f0);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — كرري والثورات',        -254.0,-430.0,  0,            0xb89f78);
    // V29 Extra City Fleet (Total 35 Sculpted Driveable Cars across ALL Districts!)
    this.spawnVehicle('gt',      'سيارة سباق GT — ساحة القصر والواحة',   36.0,  -26.0,  0,            0xf59e0b);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — السوق العربي',          18.0,  -88.0,  Math.PI,      0x0f172a);
    this.spawnVehicle('raksha',  'ركشة حي النصر مربع 26',                240.0, 18.0,   -Math.PI / 2, 0xeab308);
    this.spawnVehicle('gt',      'سيارة سباق GT — شارع الفيحاء',         152.0, 2.0,    Math.PI / 2,  0x8b5cf6);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — حي بري والمعرض',        74.0,  126.0,  Math.PI / 2,  0xdce4ec);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — حي أم دوم والهدى',      218.0, 86.0,   0,            0x3f4e3c);
    this.spawnVehicle('gt',      'سيارة سباق GT — بحري شمبات',           212.0,-326.0,  Math.PI,      0xef4444);
    this.spawnVehicle('raksha',  'ركشة الكلاكلة اللفة',                  -18.0, 398.0,  Math.PI / 2,  0x22c55e);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — كافوري والحديقة',       344.0,-288.0,  -Math.PI / 2, 0xf8fafc);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — جزيرة توتي',            -134.0,-138.0, Math.PI / 2,  0xe2e6ec);
  }

  spawnVehicle(kind, name, x, z, rotY, colorHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const bodyGroup = new THREE.Group();
    g.add(bodyGroup);

    if (!this._sharedMats) {
      this._sharedMats = {
        glassMat:   new THREE.MeshStandardMaterial({ color: 0x071322, roughness: 0.05, metalness: 0.98, envMapIntensity: 2.0 }),
        tireMat:    new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.92 }),
        rimMat:     new THREE.MeshStandardMaterial({ map: getAlloyRimTexture(), metalness: 0.85, roughness: 0.22 }),
        darkMat:    new THREE.MeshStandardMaterial({ color: 0x171a22, roughness: 0.72, metalness: 0.25 }),
        chromeMat:  new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.96, roughness: 0.12 }),
        ledWhite:   new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
        ledRed:     new THREE.MeshBasicMaterial({ color: 0xff2233 }),
        plateMat:   new THREE.MeshBasicMaterial({ map: getSudanPlateTexture() }),
        shadowMat:  shadowMat
      };
    }
    const { glassMat, tireMat, rimMat, darkMat, chromeMat, ledWhite, ledRed, plateMat, shadowMat } = this._sharedMats;
    const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.18, metalness: 0.72, envMapIntensity: 1.65 });

    const wheels = [];
    const frontSteerPivots = [];
    const brakeLights = [];
    let armorRamMesh = null;
    const isHilux = kind === 'hilux';
    const isCruiser = kind === 'cruiser';
    const isGT = kind === 'gt';

    if (isGT) {
      // ==================== SCULPTED AERODYNAMIC GT SUPERCAR ====================
      const hull = new THREE.Mesh(this._geos.gtBody, paint);
      hull.castShadow = true; hull.receiveShadow = true;
      bodyGroup.add(hull);

      // Sloped Smoked Glass Canopy + Side Windows
      const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.92), glassMat);
      windF.position.set(0, 0.99, 0.85); windF.rotation.x = -1.04;
      const windR = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.88), glassMat);
      windR.position.set(0, 1.0, -1.25); windR.rotation.x = 1.15; windR.rotation.y = Math.PI;
      [-1.01, 1.01].forEach((sx) => {
        const sWin = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.36), glassMat);
        sWin.position.set(sx, 0.96, -0.15); sWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        const intake = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.72), darkMat);
        intake.position.set(sx * 0.99, 0.56, -0.82);
        const mir = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.16), paint);
        mir.position.set(sx + (sx > 0 ? 0.1 : -0.1), 0.88, 0.52);
        bodyGroup.add(sWin, intake, mir);
      });

      // Front Carbon Splitter, Aggressive Grille, Rear Diffuser, Quad Exhausts & Swan-Neck GT Wing!
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 0.48), darkMat); splitter.position.set(0, 0.22, 2.34);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, 0.12), darkMat); grille.position.set(0, 0.42, 2.41);
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 0.26), darkMat); diffuser.position.set(0, 0.30, -2.36);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.07, 0.38), darkMat); wing.position.set(0, 1.14, -2.18);
      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.1, 0.08), ledRed); tailBar.position.set(0, 0.68, -2.41);
      const plateR = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat); plateR.position.set(0, 0.46, -2.42); plateR.rotation.y = Math.PI;
      bodyGroup.add(windF, windR, splitter, grille, diffuser, wing, tailBar, plateR);

      [-0.74, 0.74].forEach((sx) => {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.18), darkMat); pylon.position.set(sx, 0.96, -2.18);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.14), ledWhite); hl.position.set(sx, 0.58, 2.34);
        const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.25, 8), chromeMat); ex.rotation.x = Math.PI / 2; ex.position.set(sx * 0.72, 0.30, -2.44);
        bodyGroup.add(pylon, hl, ex);
        addGlowSprite(bodyGroup, this.tex.glowCyan, 2.5, sx, 0.58, 2.46);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.8, sx, 0.68, -2.46));
      });

      [[-1.04, 1.46, true], [1.04, 1.46, true], [-1.04, -1.42, false], [1.04, -1.42, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group();
        steerPivot.position.set(wx, 0.37, wz);
        const wSpin = buildDetailedWheel(0.37, 0.34, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

    } else if (isCruiser) {
      // ==================== SCULPTED TOYOTA LAND CRUISER V8 4x4 ====================
      const hull = new THREE.Mesh(this._geos.cruiserBody, paint);
      hull.castShadow = true; hull.receiveShadow = true;
      bodyGroup.add(hull);

      // Sloped Windshield, Full Side Greenhouse Windows & Rear Glass
      const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.78), glassMat);
      windF.position.set(0, 1.56, 1.05); windF.rotation.x = -0.56;
      const windB = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 0.68), glassMat);
      windB.position.set(0, 1.54, -2.18); windB.rotation.x = 0.52; windB.rotation.y = Math.PI;
      [-1.02, 1.02].forEach((sx) => {
        const sWin = new THREE.Mesh(new THREE.PlaneGeometry(2.68, 0.56), glassMat);
        sWin.position.set(sx, 1.56, -0.55); sWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 2.65), darkMat); step.position.set(sx * 1.02, 0.42, -0.1);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.55), chromeMat); rail.position.set(sx * 0.76, 1.98, -0.56);
        const mir = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.16), paint); mir.position.set(sx + (sx > 0 ? 0.12 : -0.12), 1.32, 0.85);
        bodyGroup.add(sWin, step, rail, mir);
      });

      // Bold Horizontal Chrome Land Cruiser Grille + Bullbar + Rear Spare Tire Cover
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.48, 0.14), chromeMat); grille.position.set(0, 0.90, 2.46);
      const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.32, 0.28), darkMat); bumperF.position.set(0, 0.52, 2.48);
      const bumperR = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.30, 0.26), darkMat); bumperR.position.set(0, 0.52, -2.44);
      const rearSpare = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 14), paint);
      rearSpare.rotation.x = Math.PI / 2; rearSpare.position.set(0, 1.08, -2.50);
      const plateF = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat); plateF.position.set(0, 0.52, 2.63);
      const plateR = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat); plateR.position.set(0, 0.54, -2.58); plateR.rotation.y = Math.PI;
      bodyGroup.add(windF, windB, grille, bumperF, bumperR, rearSpare, plateF, plateR);

      [-0.78, 0.78].forEach((sx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.12), ledWhite); hl.position.set(sx, 0.94, 2.45);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.12), ledRed); tl.position.set(sx, 0.98, -2.44);
        bodyGroup.add(hl, tl);
        addGlowSprite(bodyGroup, this.tex.glowGold, 2.7, sx, 0.94, 2.58);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.7, sx, 0.98, -2.56));
      });

      [[-1.06, 1.54, true], [1.06, 1.54, true], [-1.06, -1.44, false], [1.06, -1.44, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group();
        steerPivot.position.set(wx, 0.46, wz);
        const wSpin = buildDetailedWheel(0.46, 0.36, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

    } else if (isHilux) {
      // ==================== SCULPTED SUDANESE TOYOTA HILUX 4x4 PICKUP ====================
      const hull = new THREE.Mesh(this._geos.hiluxBody, paint);
      hull.castShadow = true; hull.receiveShadow = true;
      bodyGroup.add(hull);

      // Sloped Windshield, Rear Cabin Glass, Side Windows & Mirrors
      const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.70, 0.74), glassMat);
      windF.position.set(0, 1.50, 1.04); windF.rotation.x = -0.60;
      const windB = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 0.56), glassMat);
      windB.position.set(0, 1.50, -0.50); windB.rotation.y = Math.PI;
      [-1.01, 1.01].forEach((sx) => {
        const sWin = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.50), glassMat);
        sWin.position.set(sx, 1.50, 0.18); sWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 2.2), darkMat); step.position.set(sx * 1.02, 0.40, 0.15);
        const mir = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.15, 0.14), darkMat); mir.position.set(sx + (sx > 0 ? 0.1 : -0.1), 1.28, 0.88);
        bodyGroup.add(sWin, step, mir);
      });

      // Front Chrome Grille, Bullbar, Recessed Bed Liner, Chrome Rollbar & Spare Tire
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.38, 0.12), chromeMat); grille.position.set(0, 0.88, 2.48);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.30, 0.28), darkMat); bumper.position.set(0, 0.50, 2.52);
      const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.42, 0.08), chromeMat); bullbar.position.set(0, 0.84, 2.64);
      const bedLiner = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.08, 1.88), darkMat); bedLiner.position.set(0, 1.18, -1.48);
      const rollbar = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.055, 6, 14, Math.PI), chromeMat); rollbar.position.set(0, 1.16, -0.62);
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12), tireMat); spare.position.set(0, 1.32, -1.62);
      const plateF = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat); plateF.position.set(0, 0.50, 2.67);
      const plateR = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat); plateR.position.set(0, 0.62, -2.53); plateR.rotation.y = Math.PI;
      bodyGroup.add(windF, windB, grille, bumper, bullbar, bedLiner, rollbar, spare, plateF, plateR);

      // Heavy Armored Steel Ram Guard (unlocked in Garage Workshop!)
      armorRamMesh = new THREE.Group();
      const ramPl = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.56, 0.34), darkMat); ramPl.position.set(0, 0.62, 2.74);
      const ramBarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), chromeMat);
      ramBarTop.rotation.z = Math.PI / 2; ramBarTop.position.set(0, 1.02, 2.76);
      armorRamMesh.add(ramPl, ramBarTop);
      armorRamMesh.visible = false;
      bodyGroup.add(armorRamMesh);

      [-0.76, 0.76].forEach((sx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.12), ledWhite); hl.position.set(sx, 0.90, 2.47);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.12), ledRed); tl.position.set(sx, 0.88, -2.50);
        bodyGroup.add(hl, tl);
        addGlowSprite(bodyGroup, this.tex.glowGold, 2.6, sx, 0.90, 2.60);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.6, sx, 0.88, -2.58));
      });

      [[-1.04, 1.54, true], [1.04, 1.54, true], [-1.04, -1.44, false], [1.04, -1.44, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group();
        steerPivot.position.set(wx, 0.43, wz);
        const wSpin = buildDetailedWheel(0.43, 0.33, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

    } else {
      // ==================== SCULPTED SUDANESE RAKSHA (TUK-TUK) ====================
      const hull = new THREE.Mesh(this._geos.rakshaNose, paint);
      hull.castShadow = true;
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 1.95, 10, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.82 }));
      canopy.rotation.z = Math.PI / 2; canopy.rotation.y = Math.PI / 2;
      canopy.scale.set(1.0, 0.55, 1.0);
      canopy.position.set(0, 1.82, -0.15);
      const rWind = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.56), glassMat);
      rWind.position.set(0, 1.46, 1.08); rWind.rotation.x = -0.25;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.34, 0.62), darkMat); bench.position.set(0, 0.82, -0.62);
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10), ledWhite); hl.rotation.x = Math.PI / 2; hl.position.set(0, 0.88, 1.48);
      bodyGroup.add(hull, canopy, rWind, bench, hl);

      [[-0.60, 0.82], [0.60, 0.82], [-0.60, -0.98], [0.60, -0.98]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.96, 6), darkMat);
        p.position.set(px, 1.36, pz); bodyGroup.add(p);
      });

      [[0, 1.20, true], [-0.66, -0.82, false], [0.66, -0.82, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group();
        steerPivot.position.set(wx, 0.29, wz);
        const wSpin = buildDetailedWheel(0.29, 0.22, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

      addGlowSprite(bodyGroup, this.tex.glowGold, 2.2, 0, 0.88, 1.56);
      [-0.48, 0.48].forEach((lx) => {
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.35, lx, 0.68, -1.24));
      });
    }

    // Zero-FPS-Cost Grounded Baked Contact Shadow underneath every Vehicle!
    const shadW = isGT ? 3.1 : (isHilux || isCruiser ? 3.2 : 2.1);
    const shadL = isGT ? 5.6 : (isHilux || isCruiser ? 6.0 : 3.2);
    const cShad = new THREE.Mesh(
      new THREE.PlaneGeometry(shadW, shadL),
      new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.72, depthWrite: false })
    );
    cShad.rotation.x = -Math.PI / 2;
    cShad.position.y = 0.045;
    g.add(cShad);

    this.scene.add(g);
    const v = {
      id: this.vehicles.length,
      kind,
      name,
      mesh: g,
      bodyGroup,
      wheels,
      frontSteerPivots,
      brakeLights,
      speed: 0,
      prevSpeed: 0,
      steerVisual: 0,
      suspRoll: 0,
      suspPitch: 0,
      paintMat: paint,
      armorRamMesh,
      baseMaxSpeed: isGT ? 32.0 : (isCruiser ? 26.8 : (isHilux ? 23.5 : 17.5)),
      baseAccel: isGT ? 22.5 : (isCruiser ? 17.2 : (isHilux ? 14.8 : 13.2)),
      maxSpeed: isGT ? 32.0 : (isCruiser ? 26.8 : (isHilux ? 23.5 : 17.5)),
      maxReverse: isGT ? -10.5 : (isCruiser ? -9.5 : (isHilux ? -8.5 : -6.5)),
      accel: isGT ? 22.5 : (isCruiser ? 17.2 : (isHilux ? 14.8 : 13.2)),
      turnRate: isGT ? 2.25 : (isCruiser ? 1.95 : (isHilux ? 1.88 : 2.55)),
      radius: isGT ? 1.55 : (isCruiser ? 1.72 : (isHilux ? 1.65 : 1.15)),
      camDist: isGT ? 6.8 : (isCruiser ? 8.0 : (isHilux ? 7.6 : 5.6)),
      camHeight: isGT ? 2.55 : (isCruiser ? 3.4 : (isHilux ? 3.2 : 2.5)),
      ramCooldown: 0,
      netTarget: null
    };
    this.vehicles.push(v);
    return v;
  }

  applyCustomModel(kind, glbScene, modelLib) {
    for (const v of this.vehicles) {
      if (v.kind !== kind) continue;
      const targetH = kind === 'hilux' ? 2.0 : 1.95;
      const fitted = modelLib.fitModelToSize(glbScene.clone(true), targetH, true, 0);
      v.bodyGroup.children.forEach((ch) => { if (!ch.isSprite) ch.visible = false; });
      v.bodyGroup.add(fitted);
    }
  }

  applyTuning(partial) {
    this.tuning = { ...this.tuning, ...partial };
    for (const v of this.vehicles) {
      if (v.kind === 'hilux') {
        if (this.tuning.colorHex && v.paintMat && v.id === 0) {
          v.paintMat.color.setHex(this.tuning.colorHex);
        }
        if (v.armorRamMesh) v.armorRamMesh.visible = !!this.tuning.armorRam;
      }
      v.maxSpeed = v.baseMaxSpeed * (this.tuning.turbo ? 1.25 : 1.0);
      v.accel = v.baseAccel * (this.tuning.turbo ? 1.28 : 1.0);
    }
  }

  getBedWorldPosition(v) {
    if (!v) return new THREE.Vector3();
    v.mesh.updateMatrixWorld(true);
    return new THREE.Vector3(0, 2.38, -1.45).applyMatrix4(v.mesh.matrixWorld);
  }

  updateVisibility(focusPos, isMobile = false) {
    const maxD = isMobile ? 135 : 320;
    const maxSq = maxD * maxD;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v === this.activeVehicle || v === this.gunnerVehicle || v.netTarget) {
        v.mesh.visible = true;
        continue;
      }
      const dx = focusPos.x - v.mesh.position.x;
      const dz = focusPos.z - v.mesh.position.z;
      v.mesh.visible = (dx * dx + dz * dz) <= maxSq;
    }
  }

  findNearest(pos, maxDist = 4.6) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const d = Math.hypot(pos.x - v.mesh.position.x, pos.z - v.mesh.position.z);
      if (d < bestD) { bestD = d; best = v; }
    }
    return best;
  }

  enter(v) {
    this.activeVehicle = v;
    v.netTarget = null;
    this.headlight.intensity = 95;
    if (this.audio.playCarEnter) this.audio.playCarEnter(v.kind);
    this.audio.setEngineState(true, 0.05, v.kind, 0.25, 0, this.tuning.turbo);
  }

  exit(playerPos) {
    const v = this.activeVehicle;
    if (!v) return null;
    this.activeVehicle = null;
    this.headlight.intensity = 0;
    if (this.audio.playCarExit) this.audio.playCarExit();
    this.audio.setEngineState(false, 0, v.kind, 0, 0, false);

    const dist = v.radius + 1.05;
    const offsets = [Math.PI / 2, -Math.PI / 2, Math.PI, 0];
    let chosen = null;
    for (const off of offsets) {
      const ang = v.mesh.rotation.y + off;
      const tx = v.mesh.position.x + Math.sin(ang) * dist;
      const tz = v.mesh.position.z + Math.cos(ang) * dist;
      const safe = this.physics.resolveHorizontal(tx, tz, 0.55);
      if (Math.hypot(safe.x - tx, safe.z - tz) < 0.25) { chosen = safe; break; }
    }
    if (!chosen) chosen = this.physics.resolveHorizontal(v.mesh.position.x, v.mesh.position.z, 0.55);
    playerPos.set(chosen.x, 1.72, chosen.z);
    return v;
  }

  honk() {
    if (!this.activeVehicle || this.hornCd > 0) return;
    this.hornCd = 0.55;
    const rate = this.activeVehicle.kind === 'raksha' ? 1.38 : (this.activeVehicle.kind === 'cruiser' ? 0.85 : 1.0);
    this.audio.play('horn', { volume: 0.72, rate });
  }

  applyRemoteTransform(id, x, z, rotY, speed = 0, steer = 0) {
    const v = this.vehicles[id];
    if (!v || v === this.activeVehicle) return;
    const now = performance.now();
    if (!v.netTarget) {
      v.mesh.position.x = x;
      v.mesh.position.z = z;
      v.mesh.rotation.y = rotY;
    }
    v.netTarget = { x, z, ry: rotY, spd: speed || 0, steer: steer || 0, rxTime: now };
  }

  updateRemoteVehicles(dt) {
    const now = performance.now();
    for (const v of this.vehicles) {
      if (v === this.activeVehicle || !v.netTarget) continue;
      const nt = v.netTarget;
      const ageSec = (now - nt.rxTime) * 0.001;
      if (ageSec > 1.5) { v.netTarget = null; continue; }

      const extrap = Math.min(ageSec, 0.16);
      const predX = nt.x + Math.sin(nt.ry) * nt.spd * extrap;
      const predZ = nt.z + Math.cos(nt.ry) * nt.spd * extrap;

      const k = 1 - Math.exp(-16 * dt);
      const distErr = Math.hypot(predX - v.mesh.position.x, predZ - v.mesh.position.z);
      if (distErr > 22) { v.mesh.position.x = predX; v.mesh.position.z = predZ; }
      else { v.mesh.position.x += (predX - v.mesh.position.x) * k; v.mesh.position.z += (predZ - v.mesh.position.z) * k; }

      let yd = nt.ry - v.mesh.rotation.y;
      while (yd > Math.PI) yd -= Math.PI * 2;
      while (yd < -Math.PI) yd += Math.PI * 2;
      v.mesh.rotation.y += yd * k;

      v.speed = THREE.MathUtils.lerp(v.speed, nt.spd, k);
      for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.15;
      v.steerVisual = THREE.MathUtils.lerp(v.steerVisual, -nt.steer * 0.44, dt * 11);
      for (const piv of v.frontSteerPivots) piv.rotation.y = v.steerVisual;
      v.mesh.updateMatrixWorld(true);
    }
  }

  updateDriverVehicle(v, dt, controls, camera, monsters, onRamMonster, onCrashImpact) {
    if (!v) return null;
    if (v.ramCooldown > 0) v.ramCooldown -= dt;
    const { throttle = 0, brake = 0, steer = 0, handbrake = false, camYawOffset = 0 } = controls;
    v.prevSpeed = v.speed;

    if (throttle > 0.05) v.speed += v.accel * throttle * dt;
    else if (brake > 0.05) {
      if (v.speed > 0.8) v.speed -= v.accel * 2.2 * brake * dt;
      else v.speed -= v.accel * 0.85 * brake * dt;
    } else {
      v.speed *= Math.pow(0.28, dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }
    if (handbrake) v.speed *= Math.pow(0.06, dt);
    v.speed = Math.max(v.maxReverse, Math.min(v.maxSpeed, v.speed));

    const speedFactor = Math.min(1, Math.abs(v.speed) / 4.2);
    const revSign = v.speed >= 0 ? 1 : -1;
    const driftBoost = handbrake ? 1.45 : 1.0;
    if (Math.abs(steer) > 0.04 && speedFactor > 0.04) {
      v.mesh.rotation.y -= steer * v.turnRate * speedFactor * revSign * driftBoost * dt;
    }

    const accelDelta = (v.speed - v.prevSpeed) / Math.max(dt, 0.008);
    v.suspPitch = THREE.MathUtils.lerp(v.suspPitch, THREE.MathUtils.clamp(-accelDelta * 0.0038, -0.065, 0.075), dt * 8);
    v.suspRoll = THREE.MathUtils.lerp(v.suspRoll, THREE.MathUtils.clamp(-steer * speedFactor * (handbrake ? 0.12 : 0.075) * revSign, -0.14, 0.14), dt * 8);
    v.bodyGroup.rotation.x = v.suspPitch;
    v.bodyGroup.rotation.z = v.suspRoll;
    v.bodyGroup.position.y = Math.sin(performance.now() * 0.028) * (0.004 + speedFactor * 0.012);

    v.steerVisual = THREE.MathUtils.lerp(v.steerVisual, -steer * 0.44, dt * 11);
    for (const piv of v.frontSteerPivots) piv.rotation.y = v.steerVisual;

    const fwdX = Math.sin(v.mesh.rotation.y);
    const fwdZ = Math.cos(v.mesh.rotation.y);
    const targetX = v.mesh.position.x + fwdX * v.speed * dt;
    const targetZ = v.mesh.position.z + fwdZ * v.speed * dt;
    const res = this.physics.resolveHorizontal(targetX, targetZ, v.radius);
    if (Math.hypot(res.x - targetX, res.z - targetZ) > 0.08 && Math.abs(v.speed) > 6.5) {
      this.audio.play('crash', { volume: Math.min(0.85, Math.abs(v.speed) / 22) });
      this.physics.spawnBurst(new THREE.Vector3(res.x + fwdX * 1.5, 0.8, res.z + fwdZ * 1.5), 0xffcc55, 8, 7);
      if (onCrashImpact) onCrashImpact(Math.abs(v.speed));
      v.speed *= 0.35;
    }
    v.mesh.position.x = res.x;
    v.mesh.position.z = res.z;
    v.mesh.updateMatrixWorld(true);

    for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.15;
    const brakingNow = brake > 0.1 || handbrake;
    for (const bl of v.brakeLights) bl.scale.setScalar(brakingNow ? 2.5 : 1.45);

    if (Math.abs(v.speed) > 4.2 && v.ramCooldown <= 0) {
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.mesh.position.x - v.mesh.position.x, m.mesh.position.z - v.mesh.position.z);
        if (d < v.radius + 1.15 * m.scale) {
          v.ramCooldown = 0.22;
          const ramMult = this.tuning.armorRam ? 1.6 : 1.0;
          const ramDmg = (m.kind === 'boss' ? 115 : 165) * Math.max(0.45, Math.abs(v.speed) / v.maxSpeed) * ramMult;
          this.audio.play('crash', { volume: 0.85 });
          if (onRamMonster) onRamMonster(m, ramDmg, v.mesh.position);
          v.speed *= m.kind === 'boss' ? 0.35 : 0.78;
          break;
        }
      }
    }

    if (camera) {
      const camAngle = v.mesh.rotation.y + camYawOffset;
      const backX = -Math.sin(camAngle);
      const backZ = -Math.cos(camAngle);
      const dynamicDist = v.camDist + speedFactor * 0.85;
      let safeDist = dynamicDist;
      for (let step = 2.0; step <= dynamicDist; step += 0.9) {
        if (this.physics.isBlockedPoint(v.mesh.position.x + backX * step, v.mesh.position.z + backZ * step, 0.45)) {
          safeDist = Math.max(2.2, step - 0.6);
          break;
        }
      }
      camera.position.lerp(
        new THREE.Vector3(v.mesh.position.x + backX * safeDist, v.mesh.position.y + (safeDist < 4.5 ? v.camHeight * 0.85 : v.camHeight), v.mesh.position.z + backZ * safeDist),
        Math.min(1, dt * 9.5)
      );
      camera.lookAt(v.mesh.position.x + Math.sin(v.mesh.rotation.y) * 5.8, v.mesh.position.y + 1.55, v.mesh.position.z + Math.cos(v.mesh.rotation.y) * 5.8);
    }

    return { pos: v.mesh.position, rotY: v.mesh.rotation.y, speed: v.speed, steer, kmh: Math.round(Math.abs(v.speed) * 4.2), id: v.id };
  }

  update(dt, controls, camera, monsters, onRamMonster, onCrashImpact) {
    if (this.hornCd > 0) this.hornCd -= dt;

    this.updateRemoteVehicles(dt);
    for (const v of this.vehicles) {
      if (v !== this.activeVehicle && !v.netTarget) {
        if (Math.abs(v.speed) > 0.05) {
          v.speed *= Math.pow(0.08, dt);
          const fwdX = Math.sin(v.mesh.rotation.y);
          const fwdZ = Math.cos(v.mesh.rotation.y);
          const res = this.physics.resolveHorizontal(v.mesh.position.x + fwdX * v.speed * dt, v.mesh.position.z + fwdZ * v.speed * dt, v.radius);
          v.mesh.position.x = res.x;
          v.mesh.position.z = res.z;
        }
        v.bodyGroup.rotation.x = THREE.MathUtils.lerp(v.bodyGroup.rotation.x, 0, dt * 6);
        v.bodyGroup.rotation.z = THREE.MathUtils.lerp(v.bodyGroup.rotation.z, 0, dt * 6);
        v.bodyGroup.position.y = THREE.MathUtils.lerp(v.bodyGroup.position.y, 0, dt * 8);
      }
    }

    const v = this.activeVehicle;
    if (!v) return null;
    if (v.ramCooldown > 0) v.ramCooldown -= dt;

    const { throttle = 0, brake = 0, steer = 0, handbrake = false, camYawOffset = 0 } = controls;
    v.prevSpeed = v.speed;

    if (throttle > 0.05) v.speed += v.accel * throttle * dt;
    else if (brake > 0.05) {
      if (v.speed > 0.8) v.speed -= v.accel * 2.2 * brake * dt;
      else v.speed -= v.accel * 0.85 * brake * dt;
    } else {
      v.speed *= Math.pow(0.28, dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }

    if (handbrake) v.speed *= Math.pow(0.06, dt);
    v.speed = Math.max(v.maxReverse, Math.min(v.maxSpeed, v.speed));

    const speedFactor = Math.min(1, Math.abs(v.speed) / 4.2);
    const revSign = v.speed >= 0 ? 1 : -1;
    const driftBoost = handbrake ? 1.45 : 1.0;
    if (Math.abs(steer) > 0.04 && speedFactor > 0.04) {
      v.mesh.rotation.y -= steer * v.turnRate * speedFactor * revSign * driftBoost * dt;
    }

    const accelDelta = (v.speed - v.prevSpeed) / Math.max(dt, 0.008);
    const targetPitch = THREE.MathUtils.clamp(-accelDelta * 0.0038, -0.065, 0.075);
    const targetRoll = THREE.MathUtils.clamp(-steer * speedFactor * (handbrake ? 0.12 : 0.075) * revSign, -0.14, 0.14);
    v.suspPitch = THREE.MathUtils.lerp(v.suspPitch, targetPitch, dt * 8);
    v.suspRoll = THREE.MathUtils.lerp(v.suspRoll, targetRoll, dt * 8);
    const roadJitter = Math.sin(performance.now() * 0.028) * (0.004 + speedFactor * 0.012);
    v.bodyGroup.rotation.x = v.suspPitch;
    v.bodyGroup.rotation.z = v.suspRoll;
    v.bodyGroup.position.y = roadJitter;

    v.steerVisual = THREE.MathUtils.lerp(v.steerVisual, -steer * 0.44, dt * 11);
    for (const piv of v.frontSteerPivots) piv.rotation.y = v.steerVisual;

    const fwdX = Math.sin(v.mesh.rotation.y);
    const fwdZ = Math.cos(v.mesh.rotation.y);
    const targetX = v.mesh.position.x + fwdX * v.speed * dt;
    const targetZ = v.mesh.position.z + fwdZ * v.speed * dt;
    const res = this.physics.resolveHorizontal(targetX, targetZ, v.radius);

    const wallImpact = Math.hypot(res.x - targetX, res.z - targetZ);
    if (wallImpact > 0.08 && Math.abs(v.speed) > 6.5) {
      this.audio.play('crash', { volume: Math.min(0.85, Math.abs(v.speed) / 22) });
      this.physics.spawnBurst(new THREE.Vector3(res.x + fwdX * 1.5, 0.8, res.z + fwdZ * 1.5), 0xffcc55, 8, 7);
      if (onCrashImpact) onCrashImpact(Math.abs(v.speed));
      v.speed *= 0.35;
    }

    let finalX = res.x;
    let finalZ = res.z;
    for (let i = 0; i < this.vehicles.length; i++) {
      const other = this.vehicles[i];
      if (other === v) continue;
      const ox = finalX - other.mesh.position.x;
      const oz = finalZ - other.mesh.position.z;
      const dist = Math.hypot(ox, oz);
      const minD = v.radius + other.radius;
      if (dist > 1e-4 && dist < minD) {
        const push = minD - dist;
        finalX += (ox / dist) * push * 0.75;
        finalZ += (oz / dist) * push * 0.75;
        v.speed *= 0.65;
      }
    }
    const safeFinal = this.physics.resolveHorizontal(finalX, finalZ, v.radius);
    v.mesh.position.x = safeFinal.x;
    v.mesh.position.z = safeFinal.z;
    v.mesh.updateMatrixWorld(true);

    for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.15;
    const brakingNow = brake > 0.1 || handbrake;
    for (const bl of v.brakeLights) bl.scale.setScalar(brakingNow ? 2.5 : 1.45);

    this.headlight.position.set(v.mesh.position.x + fwdX * 2.1, 1.35, v.mesh.position.z + fwdZ * 2.1);
    this.headTarget.position.set(v.mesh.position.x + fwdX * 28, 0.4, v.mesh.position.z + fwdZ * 28);

    // Realistic Multi-Layer Audio Feedback (5-Speed RPM + Turbo + Tire Drift Screech + Wind Rush!)
    const spdRatio = Math.abs(v.speed) / v.maxSpeed;
    const driftAmt = (handbrake && spdRatio > 0.22)
      ? Math.min(1, spdRatio * 1.15)
      : (Math.abs(steer) > 0.65 && spdRatio > 0.62 ? (spdRatio - 0.55) * 1.1 : 0);
    this.audio.setEngineState(true, spdRatio, v.kind, throttle, driftAmt, this.tuning.turbo);

    if (Math.abs(v.speed) > 4.2 && v.ramCooldown <= 0) {
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.mesh.position.x - v.mesh.position.x, m.mesh.position.z - v.mesh.position.z);
        if (d < v.radius + 1.15 * m.scale) {
          v.ramCooldown = 0.22;
          const speedRatio = Math.abs(v.speed) / v.maxSpeed;
          const ramMult = this.tuning.armorRam ? 1.6 : 1.0;
          const ramDmg = (m.kind === 'boss' ? 115 : 165) * Math.max(0.45, speedRatio) * ramMult;
          this.audio.play('crash', { volume: 0.9 });
          if (onRamMonster) onRamMonster(m, ramDmg, v.mesh.position);
          v.speed *= m.kind === 'boss' ? 0.35 : 0.78;
          break;
        }
      }
    }

    const camAngle = v.mesh.rotation.y + camYawOffset;
    const backX = -Math.sin(camAngle);
    const backZ = -Math.cos(camAngle);
    const dynamicDist = v.camDist + speedFactor * 0.85;
    let safeDist = dynamicDist;
    for (let step = 2.0; step <= dynamicDist; step += 0.9) {
      const cx = v.mesh.position.x + backX * step;
      const cz = v.mesh.position.z + backZ * step;
      if (this.physics.isBlockedPoint(cx, cz, 0.45)) {
        safeDist = Math.max(2.2, step - 0.6);
        break;
      }
    }
    const desiredCamPos = new THREE.Vector3(
      v.mesh.position.x + backX * safeDist,
      v.mesh.position.y + (safeDist < 4.5 ? v.camHeight * 0.85 : v.camHeight),
      v.mesh.position.z + backZ * safeDist
    );
    camera.position.lerp(desiredCamPos, Math.min(1, dt * 9.5));
    const lookTarget = new THREE.Vector3(
      v.mesh.position.x + Math.sin(v.mesh.rotation.y) * 5.8,
      v.mesh.position.y + 1.55,
      v.mesh.position.z + Math.cos(v.mesh.rotation.y) * 5.8
    );
    camera.lookAt(lookTarget);

    return {
      pos: v.mesh.position,
      rotY: v.mesh.rotation.y,
      speed: v.speed,
      steer,
      kmh: Math.round(Math.abs(v.speed) * 4.2),
      id: v.id
    };
  }
}

import * as THREE from 'three';
import { addGlowSprite } from './world.js';
import { createContactShadowTexture } from './khartoumRealism.js';

// ==================== V33 AUTOMOTIVE REVOLUTION: HOLLOW CABINS, TRANSPARENT GLASS, HINGED DOORS & COCKPIT VIEW ====================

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

let _infotainmentTex = null;
function getInfotainmentTexture() {
  if (_infotainmentTex) return _infotainmentTex;
  const c = document.createElement('canvas'); c.width = 192; c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#091322'; ctx.fillRect(0, 0, 192, 112);
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.strokeRect(3, 3, 186, 106);
  // Mini GPS grid & Khartoum Nile curve graphic
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)'; ctx.lineWidth = 1.5;
  for (let x = 24; x < 180; x += 28) { ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x, 102); ctx.stroke(); }
  for (let y = 24; y < 100; y += 24) { ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(182, y); ctx.stroke(); }
  ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(32, 92); ctx.lineTo(86, 62); ctx.lineTo(148, 28); ctx.stroke();
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('KHARTOUM GPS • 102.1 FM', 96, 22);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  _infotainmentTex = tex;
  return tex;
}

// 2-Mesh Optimized Alloy Wheel (preserves 60 FPS on mobile across 35 cars!)
function buildDetailedWheel(radius, width, tireMat, rimMat) {
  const spin = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 12), tireMat);
  tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, width + 0.03, 10), rimMat);
  rim.rotation.z = Math.PI / 2;
  spin.add(tire, rim);
  return spin;
}

// Helper: Slanted Structural Pillar connecting bottom point A to top point B
function buildSlantedPillar(x1, y1, z1, x2, y2, z2, thick, mat) {
  const p1 = new THREE.Vector3(x1, y1, z1);
  const p2 = new THREE.Vector3(x2, y2, z2);
  const len = p1.distanceTo(p2);
  const m = new THREE.Mesh(new THREE.BoxGeometry(thick, len, thick), mat);
  m.position.copy(p1).add(p2).multiplyScalar(0.5);
  const dir = p2.clone().sub(p1).normalize();
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return m;
}

// Helper: Hinged Realistic Car Door with Exterior Paint, Interior Card, Handle, Side Mirror & Transparent Glass!
function buildHingedDoor({ sideSign, hingeX, sillY, frontZ, length, bodyH, winH, paintMat, leatherMat, chromeMat, glassMat, darkMat, frameless = false }) {
  // sideSign: +1 = Left/Driver (+X), -1 = Right/Passenger (-X)
  const pivot = new THREE.Group();
  pivot.position.set(hingeX, sillY, frontZ);

  const panelT = 0.09;
  const midZ = -length * 0.5;

  // Lower solid painted exterior panel
  const extPanel = new THREE.Mesh(new THREE.BoxGeometry(panelT, bodyH, length), paintMat);
  extPanel.position.set(-sideSign * panelT * 0.45, bodyH * 0.5, midZ);
  extPanel.castShadow = true;
  pivot.add(extPanel);

  // Inner leather door trim card & armrest (visible from Cockpit View!)
  const innerCard = new THREE.Mesh(new THREE.BoxGeometry(0.05, bodyH * 0.84, length * 0.9), leatherMat);
  innerCard.position.set(-sideSign * (panelT + 0.015), bodyH * 0.48, midZ);
  const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, length * 0.48), darkMat);
  armrest.position.set(-sideSign * (panelT + 0.06), bodyH * 0.54, midZ - 0.04);
  pivot.add(innerCard, armrest);

  // Chrome Exterior Door Handle
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.22), chromeMat);
  handle.position.set(sideSign * 0.03, bodyH * 0.78, -length * 0.78);
  pivot.add(handle);

  // Door-Mounted Wing Side Mirror (moves with door & visible from Cockpit!)
  const mirArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.08), darkMat);
  mirArm.position.set(sideSign * 0.08, bodyH + 0.04, -0.14);
  const mirShell = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.13, 0.12), paintMat);
  mirShell.position.set(sideSign * 0.19, bodyH + 0.06, -0.16);
  const mirGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.09), chromeMat);
  mirGlass.position.set(sideSign * 0.19, bodyH + 0.06, -0.225);
  mirGlass.rotation.y = Math.PI;
  pivot.add(mirArm, mirShell, mirGlass);

  // Crystal-Clear Transparent Door Window Glass!
  const winMesh = new THREE.Mesh(new THREE.PlaneGeometry(length * 0.88, winH), glassMat);
  winMesh.position.set(-sideSign * 0.03, bodyH + winH * 0.5, midZ);
  winMesh.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
  winMesh.renderOrder = 2;
  pivot.add(winMesh);

  if (!frameless) {
    // Thin top & rear door window frame bars
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, length * 0.92), paintMat);
    topBar.position.set(-sideSign * 0.03, bodyH + winH, midZ);
    const rearBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, winH, 0.06), paintMat);
    rearBar.position.set(-sideSign * 0.03, bodyH + winH * 0.5, -length + 0.03);
    pivot.add(topBar, rearBar);
  }

  return pivot;
}

// Helper: Detailed Cockpit Interior (Dashboard, Live Speedo/RPM Cluster, Rotating Steering Wheel, Seats, Shifter, Mirror!)
function buildVehicleInterior({ kind, dashZ, dashY, seatY, seatZ, driverX, cabinW, dashMat, leatherMat, trimMat, chromeMat, darkMat, screenMat, infoMat, isSport = false }) {
  const grp = new THREE.Group();

  // 1. Sculpted Dashboard & Gauge Hood
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(cabinW, 0.34, 0.44), dashMat);
  dashBody.position.set(0, dashY, dashZ);
  const binnacle = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.28), darkMat);
  binnacle.position.set(driverX, dashY + 0.19, dashZ - 0.06);
  // Live Illuminated Instrument Cluster Screen facing Driver (-Z)!
  const gaugeScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.16), screenMat);
  gaugeScreen.position.set(driverX, dashY + 0.18, dashZ - 0.205);
  gaugeScreen.rotation.y = Math.PI;
  grp.add(dashBody, binnacle, gaugeScreen);

  // Center Infotainment GPS Screen & Console + Gear Shifter
  const infoScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.19), infoMat);
  infoScreen.position.set(0, dashY + 0.14, dashZ - 0.225);
  infoScreen.rotation.y = Math.PI;
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.28, 1.15), dashMat);
  consoleBox.position.set(0, seatY + 0.14, dashZ - 0.68);
  const shifterStick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.24, 6), chromeMat);
  shifterStick.position.set(0, seatY + 0.36, dashZ - 0.42);
  shifterStick.rotation.x = -0.18;
  const shifterKnob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), trimMat);
  shifterKnob.position.set(0, seatY + 0.48, dashZ - 0.45);
  grp.add(infoScreen, consoleBox, shifterStick, shifterKnob);

  // 2. Rotating Steering Wheel & Column (rotates live with steering!)
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(driverX, dashY + 0.11, dashZ - 0.34);
  wheelPivot.rotation.x = 0.26; // Natural ergonomic tilt toward driver!
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(isSport ? 0.165 : 0.185, 0.022, 8, 18), darkMat);
  const wheelBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), trimMat);
  wheelBoss.rotation.x = Math.PI / 2;
  const spokeH = new THREE.Mesh(new THREE.BoxGeometry(isSport ? 0.30 : 0.34, 0.032, 0.02), chromeMat);
  const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.035, isSport ? 0.15 : 0.17, 0.02), chromeMat);
  spokeV.position.y = -0.075;
  // Red/Gold Top-Center Racing Stripe on Steering Wheel so rotation is unmistakably clear!
  const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.035, 0.046), new THREE.MeshBasicMaterial({ color: isSport ? 0xef4444 : 0xf5b942 }));
  topMark.position.y = isSport ? 0.165 : 0.185;
  wheelPivot.add(wheelRim, wheelBoss, spokeH, spokeV, topMark);
  const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.26, 8), darkMat);
  colShaft.rotation.x = Math.PI / 2 + 0.26;
  colShaft.position.set(driverX, dashY + 0.08, dashZ - 0.22);
  grp.add(wheelPivot, colShaft);

  // 3. Front Bucket Seats (Driver + Passenger) with Angled Backrests & Headrests
  const buildSeat = (sx, sz) => {
    const sg = new THREE.Group();
    sg.position.set(sx, seatY, sz);
    const cush = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.54), leatherMat); cush.position.set(0, 0.06, 0.05);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.62, 0.12), leatherMat); back.position.set(0, 0.39, -0.22); back.rotation.x = -0.18;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.10), trimMat); head.position.set(0, 0.76, -0.29);
    sg.add(cush, back, head);
    return sg;
  };
  grp.add(buildSeat(driverX, seatZ), buildSeat(-driverX, seatZ));

  // Rear bench seat for SUV / Double-Cab Hilux
  if (kind === 'cruiser' || kind === 'hilux') {
    const rCush = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.9, 0.14, 0.48), leatherMat);
    rCush.position.set(0, seatY + 0.08, seatZ - 0.85);
    const rBack = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.9, 0.58, 0.12), leatherMat);
    rBack.position.set(0, seatY + 0.40, seatZ - 1.08);
    grp.add(rCush, rBack);
  }

  // 4. Interior Rearview Mirror hanging from upper windshield
  const rvmStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), darkMat);
  rvmStem.position.set(0, dashY + (isSport ? 0.46 : 0.66), dashZ - 0.08);
  const rvmBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.035), darkMat);
  rvmBox.position.set(0, dashY + (isSport ? 0.39 : 0.59), dashZ - 0.09);
  grp.add(rvmStem, rvmBox);

  return { group: grp, steeringWheel: wheelPivot };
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
    this.cockpitMode = false; // Toggleable First-Person Cockpit View [P / Select / Button]!
    this.hornCd = 0;
    this.tuning = { colorHex: 0xe2e6ec, turbo: false, armorRam: false };

    this.headlight = new THREE.SpotLight(0xfff4d6, 0, 82, Math.PI / 3.3, 0.48, 1.2);
    this.headTarget = new THREE.Object3D();
    scene.add(this.headlight, this.headTarget);
    this.headlight.target = this.headTarget;

    // Shared Live Cockpit Instrument Cluster Canvas (1 single lightweight canvas updated ONLY for active vehicle!)
    this._dashCanvas = document.createElement('canvas');
    this._dashCanvas.width = 256;
    this._dashCanvas.height = 96;
    this._dashCtx = this._dashCanvas.getContext('2d');
    this._dashTex = new THREE.CanvasTexture(this._dashCanvas);
    this._dashTex.colorSpace = THREE.SRGBColorSpace;
    this._lastDashDraw = 0;
    this._renderDashCanvas(0, 0.15, 'P', false);

    // Scratch vectors for zero-GC cockpit camera transform
    this._tmpCamPos = new THREE.Vector3();
    this._tmpLookAt = new THREE.Vector3();

    this._spawnInitialFleet();
  }

  _renderDashCanvas(kmh, rpmRatio, gearStr, turboOn) {
    const ctx = this._dashCtx;
    const W = 256, H = 96;
    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    // Animated RPM Bar across top
    const bars = 18;
    const lit = Math.round(Math.max(0, Math.min(1, rpmRatio)) * bars);
    for (let i = 0; i < bars; i++) {
      ctx.fillStyle = i < lit
        ? (i >= 14 ? '#ef4444' : (i >= 10 ? '#f59e0b' : '#22c55e'))
        : 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(14 + i * 12.6, 10, 9.5, 14);
    }

    // Crisp Glowing Digital Speedometer
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 42px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(kmh).padStart(2, '0'), 118, 56);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('KM/H', 118, 82);

    // Gear Indicator Badge (Left)
    ctx.fillStyle = 'rgba(245, 185, 66, 0.2)';
    ctx.fillRect(14, 34, 42, 48);
    ctx.strokeStyle = '#f5b942';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 34, 42, 48);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 28px monospace';
    ctx.fillText(gearStr, 35, 59);

    // Right Telemetry (Turbo / Headlights)
    ctx.fillStyle = turboOn ? '#38bdf8' : '#4ade80';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(turboOn ? 'TURBO ON' : '4x4 ECO', 242, 48);
    ctx.fillStyle = '#e879f9';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('KRT-00:00', 242, 72);

    this._dashTex.needsUpdate = true;
  }

  _getSharedMaterials() {
    if (!this._sharedMats) {
      this._sharedMats = {
        // REAL CRYSTAL-CLEAR TRANSPARENT AUTOMOTIVE GLASS!
        glassMat:   new THREE.MeshStandardMaterial({
          color: 0x8cc5e8, roughness: 0.06, metalness: 0.28,
          transparent: true, opacity: 0.30, side: THREE.DoubleSide, depthWrite: false
        }),
        tireMat:    new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.92 }),
        rimMat:     new THREE.MeshStandardMaterial({ map: getAlloyRimTexture(), metalness: 0.85, roughness: 0.22 }),
        darkMat:    new THREE.MeshStandardMaterial({ color: 0x171a22, roughness: 0.72, metalness: 0.25 }),
        dashMat:    new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.78, metalness: 0.14 }),
        leatherMat: new THREE.MeshStandardMaterial({ color: 0x2b231e, roughness: 0.84, metalness: 0.08 }),
        trimMat:    new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.65, metalness: 0.2 }),
        chromeMat:  new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.14 }),
        ledWhite:   new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
        ledRed:     new THREE.MeshBasicMaterial({ color: 0xff2233 }),
        plateMat:   new THREE.MeshBasicMaterial({ map: getSudanPlateTexture() }),
        dashScrMat: new THREE.MeshBasicMaterial({ map: this._dashTex }),
        infoScrMat: new THREE.MeshBasicMaterial({ map: getInfotainmentTexture() }),
        shadowMat:  new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.72, depthWrite: false })
      };
    }
    return this._sharedMats;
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
    this.spawnVehicle('gt',      'سيارة سباق GT — العمارات ش15',        -120.0, 290.0,  0,            0xf43f5e);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — الكلاكلة اللفة',        16.0,  406.0,  Math.PI,      0xf8fafc);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — حي الفتيحاب',          -254.0, 210.0,  Math.PI,      0x1e293b);
    this.spawnVehicle('gt',      'سيارة سباق GT — إستاد المريخ',        -434.0,-236.0,  Math.PI / 2,  0xdc2626);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — حلفاية الملوك',         202.0,-432.0,  0,            0xe2e8f0);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — كرري والثورات',        -254.0,-430.0,  0,            0xb89f78);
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

    const { glassMat, tireMat, rimMat, darkMat, dashMat, leatherMat, trimMat, chromeMat, ledWhite, ledRed, plateMat, dashScrMat, infoScrMat, shadowMat } = this._getSharedMaterials();
    const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.18, metalness: 0.72, envMapIntensity: 1.65 });

    const wheels = [];
    const frontSteerPivots = [];
    const brakeLights = [];
    let armorRamMesh = null;
    let doorPivotL = null;
    let doorPivotR = null;
    let steeringWheel = null;
    let interiorGroup = null;
    let cockpitEye = new THREE.Vector3(0.44, 1.52, 0.10);

    const isHilux = kind === 'hilux';
    const isCruiser = kind === 'cruiser';
    const isGT = kind === 'gt';

    if (isGT) {
      // ==================== HOLLOWED-OUT GT SUPERCAR WITH TRANSPARENT GLASS & HINGED DOORS ====================
      cockpitEye.set(0.42, 1.00, -0.22);

      // Chassis Floor Pan + Sloped Front Hood + Rear Engine Deck
      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.12, 4.56), darkMat); floor.position.set(0, 0.28, 0);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.44, 1.56), paint); hood.position.set(0, 0.54, 1.54); hood.rotation.x = 0.08;
      const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.56, 1.48), paint); rearDeck.position.set(0, 0.62, -1.58);
      const rearBulk = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.48, 0.12), darkMat); rearBulk.position.set(0, 0.88, -0.90);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.07, 1.24), paint); roof.position.set(0, 1.24, -0.22);
      const headliner = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 1.18), dashMat); headliner.rotation.x = Math.PI / 2; headliner.position.set(0, 1.20, -0.22);
      bodyGroup.add(floor, hood, rearDeck, rearBulk, roof, headliner);

      // Slanted A-Pillars & C-Pillars framing the Transparent Glass!
      [-0.86, 0.86].forEach((sx) => {
        bodyGroup.add(buildSlantedPillar(sx, 0.74, 0.84, sx * 0.86, 1.23, 0.36, 0.065, paint));
        bodyGroup.add(buildSlantedPillar(sx * 0.86, 1.23, -0.82, sx, 0.84, -1.52, 0.09, paint));
        const sill = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, 1.80), darkMat); sill.position.set(sx * 1.08, 0.34, -0.05);
        const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.30, 0.72), darkMat); intake.position.set(sx * 1.09, 0.60, -1.16);
        bodyGroup.add(sill, intake);
      });

      // Crystal-Clear Transparent Windshield & Rear Engine Window!
      const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.76), glassMat);
      windF.position.set(0, 0.99, 0.60); windF.rotation.x = -0.84; windF.renderOrder = 2;
      const windR = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.84), glassMat);
      windR.position.set(0, 1.04, -1.18); windR.rotation.x = 1.06; windR.rotation.y = Math.PI; windR.renderOrder = 2;
      bodyGroup.add(windF, windR);

      // Hinged Left & Right Frameless Supercar Doors!
      doorPivotL = buildHingedDoor({ sideSign: 1,  hingeX: 0.97,  sillY: 0.34, frontZ: 0.76, length: 1.56, bodyH: 0.44, winH: 0.42, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat, frameless: true });
      doorPivotR = buildHingedDoor({ sideSign: -1, hingeX: -0.97, sillY: 0.34, frontZ: 0.76, length: 1.56, bodyH: 0.44, winH: 0.42, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat, frameless: true });
      bodyGroup.add(doorPivotL, doorPivotR);

      // Detailed GT Cockpit Interior (Dashboard, Glowing Cluster, Rotating Steering Wheel, Sport Seats)
      const intr = buildVehicleInterior({ kind: 'gt', dashZ: 0.66, dashY: 0.68, seatY: 0.36, seatZ: -0.22, driverX: 0.42, cabinW: 1.72, dashMat, leatherMat, trimMat, chromeMat, darkMat, screenMat: dashScrMat, infoMat: infoScrMat, isSport: true });
      interiorGroup = intr.group; steeringWheel = intr.steeringWheel;
      bodyGroup.add(interiorGroup);

      // Front Splitter, Grille, Rear Diffuser, GT Wing & Lights
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.08, 0.48), darkMat); splitter.position.set(0, 0.22, 2.28);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, 0.12), darkMat); grille.position.set(0, 0.42, 2.34);
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 0.26), darkMat); diffuser.position.set(0, 0.30, -2.30);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.07, 0.38), darkMat); wing.position.set(0, 1.14, -2.14);
      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.1, 0.08), ledRed); tailBar.position.set(0, 0.68, -2.34);
      const plateR = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat); plateR.position.set(0, 0.46, -2.35); plateR.rotation.y = Math.PI;
      bodyGroup.add(splitter, grille, diffuser, wing, tailBar, plateR);

      [-0.74, 0.74].forEach((sx) => {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.18), darkMat); pylon.position.set(sx, 0.96, -2.14);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.14), ledWhite); hl.position.set(sx, 0.56, 2.28);
        const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.25, 8), chromeMat); ex.rotation.x = Math.PI / 2; ex.position.set(sx * 0.72, 0.30, -2.38);
        bodyGroup.add(pylon, hl, ex);
        addGlowSprite(bodyGroup, this.tex.glowCyan, 2.4, sx, 0.56, 2.40);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.8, sx, 0.68, -2.42));
      });

      [[-1.02, 1.44, true], [1.02, 1.44, true], [-1.02, -1.40, false], [1.02, -1.40, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group(); steerPivot.position.set(wx, 0.37, wz);
        const wSpin = buildDetailedWheel(0.37, 0.34, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

    } else if (isCruiser) {
      // ==================== HOLLOWED-OUT TOYOTA LAND CRUISER V8 WITH TRANSPARENT GLASS & HINGED DOORS ====================
      cockpitEye.set(0.46, 1.56, 0.04);

      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.14, 4.74), darkMat); floor.position.set(0, 0.44, 0);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(2.00, 0.72, 1.38), paint); hood.position.set(0, 0.84, 1.72);
      const rearLower = new THREE.Mesh(new THREE.BoxGeometry(2.00, 0.72, 1.46), paint); rearLower.position.set(0, 0.84, -1.66);
      const rearTailgate = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.76, 0.14), paint); rearTailgate.position.set(0, 0.86, -2.35);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.10, 3.06), paint); roof.position.set(0, 1.94, -0.58);
      const headliner = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 2.94), dashMat); headliner.rotation.x = Math.PI / 2; headliner.position.set(0, 1.885, -0.58);
      bodyGroup.add(floor, hood, rearLower, rearTailgate, roof, headliner);

      // A, B, C Pillars + Rear Side Transparent Windows + Side Steps + Chrome Roof Rails
      [-0.94, 0.94].forEach((sx) => {
        bodyGroup.add(buildSlantedPillar(sx, 1.18, 1.06, sx * 0.94, 1.92, 0.84, 0.075, paint));
        bodyGroup.add(buildSlantedPillar(sx, 1.18, -0.40, sx * 0.94, 1.92, -0.44, 0.08, paint));
        bodyGroup.add(buildSlantedPillar(sx, 1.18, -2.14, sx * 0.94, 1.92, -2.02, 0.12, paint));
        // Rear quarter transparent glass behind doors
        const qWin = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.66), glassMat);
        qWin.position.set(sx * 0.99, 1.54, -1.26); qWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; qWin.renderOrder = 2;
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 2.65), darkMat); step.position.set(sx * 1.08, 0.42, -0.1);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.55), chromeMat); rail.position.set(sx * 0.78, 2.02, -0.58);
        bodyGroup.add(qWin, step, rail);
      });

      // Crystal-Clear Transparent Windshield & Rear Glass
      const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.82), glassMat);
      windF.position.set(0, 1.56, 0.96); windF.rotation.x = -0.30; windF.renderOrder = 2;
      const windB = new THREE.Mesh(new THREE.PlaneGeometry(1.70, 0.68), glassMat);
      windB.position.set(0, 1.56, -2.12); windB.rotation.x = 0.22; windB.rotation.y = Math.PI; windB.renderOrder = 2;
      bodyGroup.add(windF, windB);

      // Hinged Front Driver & Passenger Doors!
      doorPivotL = buildHingedDoor({ sideSign: 1,  hingeX: 0.98,  sillY: 0.48, frontZ: 1.04, length: 1.42, bodyH: 0.72, winH: 0.68, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      doorPivotR = buildHingedDoor({ sideSign: -1, hingeX: -0.98, sillY: 0.48, frontZ: 1.04, length: 1.42, bodyH: 0.72, winH: 0.68, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      bodyGroup.add(doorPivotL, doorPivotR);

      // Detailed Land Cruiser V8 Luxury Cockpit Interior
      const intr = buildVehicleInterior({ kind: 'cruiser', dashZ: 0.92, dashY: 1.12, seatY: 0.68, seatZ: 0.02, driverX: 0.46, cabinW: 1.78, dashMat, leatherMat, trimMat, chromeMat, darkMat, screenMat: dashScrMat, infoMat: infoScrMat, isSport: false });
      interiorGroup = intr.group; steeringWheel = intr.steeringWheel;
      bodyGroup.add(interiorGroup);

      // Bold Chrome Land Cruiser Grille, Bumpers, Rear Spare Cover & Lights
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.48, 0.14), chromeMat); grille.position.set(0, 0.90, 2.42);
      const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.32, 0.28), darkMat); bumperF.position.set(0, 0.52, 2.46);
      const bumperR = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.30, 0.26), darkMat); bumperR.position.set(0, 0.52, -2.42);
      const rearSpare = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 14), paint);
      rearSpare.rotation.x = Math.PI / 2; rearSpare.position.set(0, 1.08, -2.48);
      const plateF = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat); plateF.position.set(0, 0.52, 2.61);
      const plateR = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat); plateR.position.set(0, 0.54, -2.56); plateR.rotation.y = Math.PI;
      bodyGroup.add(grille, bumperF, bumperR, rearSpare, plateF, plateR);

      [-0.78, 0.78].forEach((sx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.12), ledWhite); hl.position.set(sx, 0.94, 2.42);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.12), ledRed); tl.position.set(sx, 0.98, -2.42);
        bodyGroup.add(hl, tl);
        addGlowSprite(bodyGroup, this.tex.glowGold, 2.6, sx, 0.94, 2.55);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.7, sx, 0.98, -2.54));
      });

      [[-1.04, 1.54, true], [1.04, 1.54, true], [-1.04, -1.44, false], [1.04, -1.44, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group(); steerPivot.position.set(wx, 0.46, wz);
        const wSpin = buildDetailedWheel(0.46, 0.36, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

    } else if (isHilux) {
      // ==================== HOLLOWED-OUT SUDANESE TOYOTA HILUX 4x4 PICKUP ====================
      cockpitEye.set(0.44, 1.50, 0.10);

      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 4.86), darkMat); floor.position.set(0, 0.42, 0);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.68, 1.42), paint); hood.position.set(0, 0.80, 1.76);
      const cabinBack = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.72, 0.12), paint); cabinBack.position.set(0, 0.82, -0.52);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.09, 1.38), paint); roof.position.set(0, 1.86, 0.16);
      const headliner = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.28), dashMat); headliner.rotation.x = Math.PI / 2; headliner.position.set(0, 1.81, 0.16);
      // Hollow Rear Pickup Cargo Bed (Left Wall, Right Wall, Tailgate & Bed Liner!)
      const bedL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 1.92), paint); bedL.position.set(0.91, 0.80, -1.52);
      const bedR = bedL.clone(); bedR.position.x = -0.91;
      const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.68, 0.14), paint); tailgate.position.set(0, 0.80, -2.44);
      const bedLiner = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 1.84), darkMat); bedLiner.position.set(0, 0.52, -1.52);
      bodyGroup.add(floor, hood, cabinBack, roof, headliner, bedL, bedR, tailgate, bedLiner);

      // Slanted A-Pillars & Vertical Rear Cabin Pillars + Side Steps
      [-0.92, 0.92].forEach((sx) => {
        bodyGroup.add(buildSlantedPillar(sx, 1.14, 1.06, sx * 0.94, 1.84, 0.78, 0.07, paint));
        bodyGroup.add(buildSlantedPillar(sx, 1.14, -0.48, sx * 0.94, 1.84, -0.48, 0.08, paint));
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 1.9), darkMat); step.position.set(sx * 1.08, 0.40, 0.24);
        bodyGroup.add(step);
      });

      // Crystal-Clear Transparent Windshield & Rear Cabin Window!
      const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.70, 0.78), glassMat);
      windF.position.set(0, 1.50, 0.93); windF.rotation.x = -0.38; windF.renderOrder = 2;
      const windB = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.62), glassMat);
      windB.position.set(0, 1.48, -0.50); windB.rotation.y = Math.PI; windB.renderOrder = 2;
      bodyGroup.add(windF, windB);

      // Hinged Driver & Passenger Hilux Doors!
      doorPivotL = buildHingedDoor({ sideSign: 1,  hingeX: 0.96,  sillY: 0.46, frontZ: 1.04, length: 1.48, bodyH: 0.68, winH: 0.64, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      doorPivotR = buildHingedDoor({ sideSign: -1, hingeX: -0.96, sillY: 0.46, frontZ: 1.04, length: 1.48, bodyH: 0.68, winH: 0.64, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      bodyGroup.add(doorPivotL, doorPivotR);

      // Detailed Sudanese Hilux Cockpit Interior
      const intr = buildVehicleInterior({ kind: 'hilux', dashZ: 0.92, dashY: 1.08, seatY: 0.64, seatZ: 0.08, driverX: 0.44, cabinW: 1.74, dashMat, leatherMat, trimMat, chromeMat, darkMat, screenMat: dashScrMat, infoMat: infoScrMat, isSport: false });
      interiorGroup = intr.group; steeringWheel = intr.steeringWheel;
      bodyGroup.add(interiorGroup);

      // Chrome Grille, Bullbar, Rollbar, Spare Tire & Plates
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.38, 0.12), chromeMat); grille.position.set(0, 0.86, 2.48);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.30, 0.28), darkMat); bumper.position.set(0, 0.50, 2.52);
      const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.42, 0.08), chromeMat); bullbar.position.set(0, 0.84, 2.64);
      const rollbar = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.055, 6, 14, Math.PI), chromeMat); rollbar.position.set(0, 1.14, -0.66);
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12), tireMat); spare.position.set(0, 0.68, -1.62);
      const plateF = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat); plateF.position.set(0, 0.50, 2.67);
      const plateR = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat); plateR.position.set(0, 0.62, -2.52); plateR.rotation.y = Math.PI;
      bodyGroup.add(grille, bumper, bullbar, rollbar, spare, plateF, plateR);

      armorRamMesh = new THREE.Group();
      const ramPl = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.56, 0.34), darkMat); ramPl.position.set(0, 0.62, 2.74);
      const ramBarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.18, 8), chromeMat);
      ramBarTop.rotation.z = Math.PI / 2; ramBarTop.position.set(0, 1.02, 2.76);
      armorRamMesh.add(ramPl, ramBarTop);
      armorRamMesh.visible = false;
      bodyGroup.add(armorRamMesh);

      [-0.76, 0.76].forEach((sx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.12), ledWhite); hl.position.set(sx, 0.90, 2.47);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.12), ledRed); tl.position.set(sx, 0.86, -2.51);
        bodyGroup.add(hl, tl);
        addGlowSprite(bodyGroup, this.tex.glowGold, 2.6, sx, 0.90, 2.60);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.6, sx, 0.86, -2.58));
      });

      [[-1.02, 1.54, true], [1.02, 1.54, true], [-1.02, -1.44, false], [1.02, -1.44, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group(); steerPivot.position.set(wx, 0.43, wz);
        const wSpin = buildDetailedWheel(0.43, 0.33, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

    } else {
      // ==================== HOLLOWED-OUT SUDANESE RAKSHA (TUK-TUK) WITH TRANSPARENT WINDSHIELD & HANDLEBARS ====================
      cockpitEye.set(0, 1.40, 0.22);

      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.10, 2.36), darkMat); floor.position.set(0, 0.34, 0.04);
      const frontCowl = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.78, 0.56), paint); frontCowl.position.set(0, 0.72, 1.06);
      const rearBox = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.56, 0.92), paint); rearBox.position.set(0, 0.64, -0.74);
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 1.98, 10, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.82 }));
      canopy.rotation.z = Math.PI / 2; canopy.rotation.y = Math.PI / 2; canopy.scale.set(1.0, 0.52, 1.0);
      canopy.position.set(0, 1.84, -0.10);
      const rWind = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.64), glassMat);
      rWind.position.set(0, 1.44, 1.12); rWind.rotation.x = -0.22; rWind.renderOrder = 2;
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10), ledWhite); hl.rotation.x = Math.PI / 2; hl.position.set(0, 0.88, 1.36);
      bodyGroup.add(floor, frontCowl, rearBox, canopy, rWind, hl);

      [[-0.60, 0.92], [0.60, 0.92], [-0.60, -0.98], [0.60, -0.98]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.10, 6), darkMat);
        p.position.set(px, 1.32, pz); bodyGroup.add(p);
      });

      // Raksha Cockpit: Driver Seat, Passenger Bench, Rotating Handlebars & Mini Speedo!
      interiorGroup = new THREE.Group();
      const dSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.42), leatherMat); dSeat.position.set(0, 0.74, 0.24);
      const pBench = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.34, 0.54), leatherMat); pBench.position.set(0, 0.82, -0.66);
      const rGauge = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.13), dashScrMat); rGauge.position.set(0, 1.06, 0.78); rGauge.rotation.y = Math.PI;
      const hBar = new THREE.Group(); hBar.position.set(0, 0.98, 0.74);
      const barCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 6), chromeMat); barCyl.rotation.z = Math.PI / 2;
      const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 6), darkMat); gripL.rotation.z = Math.PI / 2; gripL.position.x = 0.26;
      const gripR = gripL.clone(); gripR.position.x = -0.26;
      hBar.add(barCyl, gripL, gripR);
      steeringWheel = hBar;
      interiorGroup.add(dSeat, pBench, rGauge, hBar);
      bodyGroup.add(interiorGroup);

      [[0, 1.18, true], [-0.66, -0.82, false], [0.66, -0.82, false]].forEach(([wx, wz, isFront]) => {
        const steerPivot = new THREE.Group(); steerPivot.position.set(wx, 0.29, wz);
        const wSpin = buildDetailedWheel(0.29, 0.22, tireMat, rimMat);
        steerPivot.add(wSpin); g.add(steerPivot);
        wheels.push(wSpin);
        if (isFront) frontSteerPivots.push(steerPivot);
      });

      addGlowSprite(bodyGroup, this.tex.glowGold, 2.2, 0, 0.88, 1.46);
      [-0.48, 0.48].forEach((lx) => {
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.35, lx, 0.68, -1.24));
      });
    }

    // Zero-FPS-Cost Grounded Baked Contact Shadow underneath every Vehicle!
    const shadW = isGT ? 3.1 : (isHilux || isCruiser ? 3.2 : 2.1);
    const shadL = isGT ? 5.6 : (isHilux || isCruiser ? 6.0 : 3.2);
    const cShad = new THREE.Mesh(new THREE.PlaneGeometry(shadW, shadL), shadowMat);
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
      interiorGroup,
      doorPivotL,
      doorPivotR,
      steeringWheel,
      cockpitEye,
      doorOpenL: false,
      doorOpenR: false,
      doorAngleL: 0,
      doorAngleR: 0,
      doorAutoCloseTimer: 0,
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

  toggleDoors(v = this.activeVehicle) {
    if (!v || (!v.doorPivotL && !v.doorPivotR)) return false;
    const opening = !(v.doorOpenL || v.doorOpenR);
    v.doorOpenL = opening;
    v.doorOpenR = opening;
    v.doorAutoCloseTimer = 0;
    if (opening && this.audio.playDoorOpen) this.audio.playDoorOpen();
    else if (!opening && this.audio.playDoorClose) this.audio.playDoorClose();
    return opening;
  }

  toggleCockpitView() {
    this.cockpitMode = !this.cockpitMode;
    this.audio.playClick();
    return this.cockpitMode;
  }

  _animateVehicleDoors(v, dt) {
    if (!v.doorPivotL && !v.doorPivotR) return;
    if (v.doorAutoCloseTimer > 0) {
      v.doorAutoCloseTimer -= dt;
      if (v.doorAutoCloseTimer <= 0) {
        if (v.doorOpenL || v.doorOpenR) {
          v.doorOpenL = false;
          v.doorOpenR = false;
          if (this.audio.playDoorClose) this.audio.playDoorClose();
        }
      }
    }
    // Auto-close open doors if player accelerates past 12 km/h!
    if ((v.doorOpenL || v.doorOpenR) && Math.abs(v.speed) > 3.2 && v.doorAutoCloseTimer <= 0) {
      v.doorOpenL = false;
      v.doorOpenR = false;
      if (this.audio.playDoorClose) this.audio.playDoorClose();
    }
    const tgtL = v.doorOpenL ? -1.10 : 0; // Left/Driver door swings outward (+X)
    const tgtR = v.doorOpenR ?  1.10 : 0; // Right/Passenger door swings outward (-X)
    const k = Math.min(1, dt * 8.5);
    v.doorAngleL += (tgtL - v.doorAngleL) * k;
    v.doorAngleR += (tgtR - v.doorAngleR) * k;
    if (v.doorPivotL) v.doorPivotL.rotation.y = v.doorAngleL;
    if (v.doorPivotR) v.doorPivotR.rotation.y = v.doorAngleR;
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

  // Distance Culling + Interior LOD (Hides detailed cockpit internals on far vehicles for 60 FPS mobile!)
  updateVisibility(focusPos, isMobile = false) {
    const maxD = isMobile ? 135 : 320;
    const maxSq = maxD * maxD;
    const intSq = (isMobile ? 22 : 46) ** 2;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v === this.activeVehicle || v === this.gunnerVehicle || v.netTarget) {
        v.mesh.visible = true;
        if (v.interiorGroup) v.interiorGroup.visible = true;
        continue;
      }
      const dx = focusPos.x - v.mesh.position.x;
      const dz = focusPos.z - v.mesh.position.z;
      const dSq = dx * dx + dz * dz;
      v.mesh.visible = dSq <= maxSq;
      if (v.interiorGroup) v.interiorGroup.visible = dSq <= intSq;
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
    if (v.interiorGroup) v.interiorGroup.visible = true;
    // Swing driver door smoothly open & auto-close once seated!
    if (v.doorPivotL) {
      v.doorOpenL = true;
      v.doorAutoCloseTimer = 0.85;
      if (this.audio.playDoorOpen) this.audio.playDoorOpen();
    }
    this.headlight.intensity = 95;
    if (this.audio.playCarEnter) this.audio.playCarEnter(v.kind);
    this.audio.setEngineState(true, 0.05, v.kind, 0.25, 0, this.tuning.turbo);
  }

  exit(playerPos) {
    const v = this.activeVehicle;
    if (!v) return null;
    this.activeVehicle = null;
    this.headlight.intensity = 0;
    // Swing driver door open on exit, then gently close after 1.6s!
    if (v.doorPivotL) {
      v.doorOpenL = true;
      v.doorAutoCloseTimer = 1.6;
      if (this.audio.playDoorOpen) this.audio.playDoorOpen();
    }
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
    this._animateVehicleDoors(v, dt);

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
    if (v.steeringWheel) {
      if (v.kind === 'raksha') v.steeringWheel.rotation.y = v.steerVisual;
      else v.steeringWheel.rotation.z = -v.steerVisual * 3.8;
    }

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
      if (v !== this.activeVehicle) this._animateVehicleDoors(v, dt);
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
    this._animateVehicleDoors(v, dt);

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

    // Live Front Wheels + Rotating Steering Wheel inside Cockpit!
    v.steerVisual = THREE.MathUtils.lerp(v.steerVisual, -steer * 0.44, dt * 11);
    for (const piv of v.frontSteerPivots) piv.rotation.y = v.steerVisual;
    if (v.steeringWheel) {
      if (v.kind === 'raksha') v.steeringWheel.rotation.y = v.steerVisual;
      else v.steeringWheel.rotation.z = -v.steerVisual * 3.8;
    }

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

    // Live Instrument Cluster Speedometer + RPM Canvas Refresh (~12 Hz, zero mobile lag!)
    const kmh = Math.round(Math.abs(v.speed) * 4.2);
    const spdRatio = Math.abs(v.speed) / v.maxSpeed;
    const nowMs = performance.now();
    if (this.cockpitMode && nowMs - this._lastDashDraw > 85) {
      this._lastDashDraw = nowMs;
      const gearStr = v.speed < -0.3 ? 'R' : (kmh < 2 ? 'P' : String(Math.min(5, 1 + Math.floor(spdRatio * 4.6))));
      const gearRpm = v.speed < 0.2 ? 0.16 : (0.28 + ((spdRatio * 4.6) % 1) * 0.72);
      this._renderDashCanvas(kmh, Math.min(1, gearRpm + throttle * 0.12), gearStr, this.tuning.turbo || v.kind === 'gt');
    }

    // Realistic Multi-Layer Audio Feedback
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
          const ramMult = this.tuning.armorRam ? 1.6 : 1.0;
          const ramDmg = (m.kind === 'boss' ? 115 : 165) * Math.max(0.45, spdRatio) * ramMult;
          this.audio.play('crash', { volume: 0.9 });
          if (onRamMonster) onRamMonster(m, ramDmg, v.mesh.position);
          v.speed *= m.kind === 'boss' ? 0.35 : 0.78;
          break;
        }
      }
    }

    // ==================== CAMERA: FIRST-PERSON COCKPIT vs EXTERNAL CHASE CAM ====================
    if (this.cockpitMode) {
      // Exact Driver-Seat Cockpit Position moving with suspension pitch & roll!
      v.bodyGroup.updateMatrixWorld(true);
      this._tmpCamPos.copy(v.cockpitEye).applyMatrix4(v.bodyGroup.matrixWorld);
      camera.position.copy(this._tmpCamPos);

      // Look forward through windshield with free left/right look-around (±75°)!
      const lookYaw = THREE.MathUtils.clamp(camYawOffset, -1.25, 1.25);
      const localTarget = new THREE.Vector3(
        v.cockpitEye.x + Math.sin(lookYaw) * 14,
        v.cockpitEye.y - 0.14,
        v.cockpitEye.z + Math.cos(lookYaw) * 14
      );
      this._tmpLookAt.copy(localTarget).applyMatrix4(v.bodyGroup.matrixWorld);
      camera.lookAt(this._tmpLookAt);
    } else {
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
    }

    return {
      pos: v.mesh.position,
      rotY: v.mesh.rotation.y,
      speed: v.speed,
      steer,
      kmh,
      id: v.id
    };
  }
}

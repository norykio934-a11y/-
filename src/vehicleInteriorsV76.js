import * as THREE from 'three';

// ==================== V76: KHARTOUM INTERIOR REVOLUTION (HILUX '83, RAKSHA, BUS, TAXI, CRUISER, GT) ====================
// Zero-lag shared-pool detailed 3D cockpits with authentic Sudanese touches:
// - Bajaj RE Raksha: Curved yellow metal cowl, chrome handlebars, grips, levers, ignition key,
//   USB/FM player, «بسم الله • يا مسهّل» sticker, swinging colorful tassel, tubular frame & side mirrors!
// - Toyota Hilux 1983: Plush Sudanese dashboard mat («فروة الطبلون»), retro boxy 80s woodgrain dash,
//   classic 3-spoke deep-dish wheel, dual 5-speed + 4x4 transfer shifters, swinging Amber Misbaha,
//   chrome 80s wing mirrors, door panels & visible boxy painted hood!
// - Nagoya Bus: Elevated panoramic cab, wide bus wheel, fare/coin box, overhead Khartoum route strip!

const _vGeoCache = new Map();
function gBox(w, h, d) {
  const k = `b_${w}_${h}_${d}`;
  if (!_vGeoCache.has(k)) _vGeoCache.set(k, new THREE.BoxGeometry(w, h, d));
  return _vGeoCache.get(k);
}
function gCyl(rt, rb, h, seg = 8) {
  const k = `c_${rt}_${rb}_${h}_${seg}`;
  if (!_vGeoCache.has(k)) _vGeoCache.set(k, new THREE.CylinderGeometry(rt, rb, h, seg));
  return _vGeoCache.get(k);
}
function gSph(r, ws = 8, hs = 6) {
  const k = `s_${r}_${ws}_${hs}`;
  if (!_vGeoCache.has(k)) _vGeoCache.set(k, new THREE.SphereGeometry(r, ws, hs));
  return _vGeoCache.get(k);
}
function gPlane(w, h) {
  const k = `p_${w}_${h}`;
  if (!_vGeoCache.has(k)) _vGeoCache.set(k, new THREE.PlaneGeometry(w, h));
  return _vGeoCache.get(k);
}
function gTorus(r, t, rs = 8, ts = 22) {
  const k = `t_${r}_${t}_${rs}_${ts}`;
  if (!_vGeoCache.has(k)) _vGeoCache.set(k, new THREE.TorusGeometry(r, t, rs, ts));
  return _vGeoCache.get(k);
}

// Procedural Canvas Textures for Authentic Sudanese Interior Details (cached once!)
let _sudanInteriorTexCache = null;
function getSudanInteriorTextures() {
  if (_sudanInteriorTexCache) return _sudanInteriorTexCache;

  // 1. Sudanese Plush Velvet Dashboard Carpet («فروة الطبلون» for Hilux 83)
  const plushCv = document.createElement('canvas');
  plushCv.width = 256; plushCv.height = 128;
  const pCtx = plushCv.getContext('2d');
  pCtx.fillStyle = '#5c1f24'; // Rich Sudanese burgundy velvet
  pCtx.fillRect(0, 0, 256, 128);
  pCtx.strokeStyle = 'rgba(217, 165, 76, 0.28)';
  pCtx.lineWidth = 2;
  for (let x = -128; x < 384; x += 24) {
    pCtx.beginPath(); pCtx.moveTo(x, 0); pCtx.lineTo(x + 128, 128); pCtx.stroke();
    pCtx.beginPath(); pCtx.moveTo(x + 128, 0); pCtx.lineTo(x, 128); pCtx.stroke();
  }
  pCtx.fillStyle = '#d4a33a';
  pCtx.fillRect(0, 0, 256, 8);
  pCtx.fillRect(0, 120, 256, 8);
  const plushTex = new THREE.CanvasTexture(plushCv);
  plushTex.colorSpace = THREE.SRGBColorSpace;

  // 2. Authentic Raksha Interior Blessing Sticker («بسم الله • يا مسهّل»)
  const rkStickCv = document.createElement('canvas');
  rkStickCv.width = 256; rkStickCv.height = 64;
  const rCtx = rkStickCv.getContext('2d');
  rCtx.fillStyle = '#064e3b';
  rCtx.fillRect(0, 0, 256, 64);
  rCtx.strokeStyle = '#facc15';
  rCtx.lineWidth = 5;
  rCtx.strokeRect(3, 3, 250, 58);
  rCtx.fillStyle = '#fef08a';
  rCtx.font = 'bold 26px system-ui, sans-serif';
  rCtx.textAlign = 'center';
  rCtx.textBaseline = 'middle';
  rCtx.fillText('بسم الله  •  يا مسهّل', 128, 34);
  const rakshaStickerTex = new THREE.CanvasTexture(rkStickCv);
  rakshaStickerTex.colorSpace = THREE.SRGBColorSpace;

  // 3. Bus Overhead Route Banner («مواصلات الخرطوم • حي النصر ⇄ السوق العربي»)
  const busCv = document.createElement('canvas');
  busCv.width = 512; busCv.height = 80;
  const bCtx = busCv.getContext('2d');
  bCtx.fillStyle = '#0c4a6e';
  bCtx.fillRect(0, 0, 512, 80);
  bCtx.strokeStyle = '#38bdf8';
  bCtx.lineWidth = 5;
  bCtx.strokeRect(3, 3, 506, 74);
  bCtx.fillStyle = '#fde047';
  bCtx.font = 'bold 30px system-ui, sans-serif';
  bCtx.textAlign = 'center';
  bCtx.textBaseline = 'middle';
  bCtx.fillText('مواصلات الخرطوم • حي النصر ⇄ السوق العربي', 256, 42);
  const busStripTex = new THREE.CanvasTexture(busCv);
  busStripTex.colorSpace = THREE.SRGBColorSpace;

  // 4. Mirror Sky/Road Reflection Texture (realistic rearview & wing mirrors with 0 extra render passes!)
  const mirCv = document.createElement('canvas');
  mirCv.width = 128; mirCv.height = 64;
  const mCtx = mirCv.getContext('2d');
  const mGrad = mCtx.createLinearGradient(0, 0, 0, 64);
  mGrad.addColorStop(0, '#60a5fa');
  mGrad.addColorStop(0.48, '#bae6fd');
  mGrad.addColorStop(0.52, '#475569');
  mGrad.addColorStop(1, '#1e293b');
  mCtx.fillStyle = mGrad;
  mCtx.fillRect(0, 0, 128, 64);
  mCtx.strokeStyle = 'rgba(255,255,255,0.45)';
  mCtx.lineWidth = 2;
  mCtx.beginPath(); mCtx.moveTo(64, 34); mCtx.lineTo(54, 64); mCtx.moveTo(64, 34); mCtx.lineTo(74, 64); mCtx.stroke();
  const mirrorTex = new THREE.CanvasTexture(mirCv);
  mirrorTex.colorSpace = THREE.SRGBColorSpace;

  _sudanInteriorTexCache = { plushTex, rakshaStickerTex, busStripTex, mirrorTex };
  return _sudanInteriorTexCache;
}

// Reusable Swinging Sudanese Amber Misbaha (سبحة كهرمان) or Raksha Colorful Tassel
function buildHangingCharm({ isTassel = false, beadHex = 0xd97706, stringMat }) {
  const pivot = new THREE.Group();
  const beadMat = new THREE.MeshLambertMaterial({ color: beadHex });
  const accentMat = new THREE.MeshBasicMaterial({ color: isTassel ? 0xef4444 : 0xfde047 });

  if (isTassel) {
    const cord = new THREE.Mesh(gCyl(0.004, 0.004, 0.09, 5), stringMat);
    cord.position.y = -0.045;
    const knot = new THREE.Mesh(gSph(0.016, 6, 6), accentMat);
    knot.position.y = -0.095;
    const skirt = new THREE.Mesh(gCyl(0.008, 0.026, 0.085, 7), beadMat);
    skirt.position.y = -0.145;
    const tip = new THREE.Mesh(gSph(0.012, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    tip.position.y = -0.19;
    pivot.add(cord, knot, skirt, tip);
  } else {
    const loopPts = [
      [-0.018, -0.025], [-0.026, -0.055], [-0.024, -0.088], [-0.014, -0.116],
      [ 0.000, -0.128], [ 0.014, -0.116], [ 0.024, -0.088], [ 0.026, -0.055], [ 0.018, -0.025]
    ];
    for (let i = 0; i < loopPts.length; i++) {
      const b = new THREE.Mesh(gSph(0.009, 6, 5), i === 4 ? accentMat : beadMat);
      b.position.set(loopPts[i][0], loopPts[i][1], 0);
      pivot.add(b);
    }
    const tassel = new THREE.Mesh(gCyl(0.005, 0.012, 0.055, 6), accentMat);
    tassel.position.set(0, -0.162, 0);
    pivot.add(tassel);
  }
  return pivot;
}

function _finalizeInteriorGroup(grp) {
  grp.userData.noMerge = true;
  grp.userData.neverCull = true;
  grp.traverse((ch) => {
    ch.userData.noMerge = true;
    ch.userData.neverCull = true;
    if (ch.isMesh && ch.material) {
      const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
      for (const m of mats) {
        if (!m.transparent) {
          m.depthWrite = true;
          m.depthTest = true;
        }
      }
    }
  });
}

// ==================== 1. REVOLUTIONARY SUDANESE BAJAJ RE RAKSHA COCKPIT ====================
export function buildRakshaProCockpit({ mats, buildHandsRig }) {
  const grp = new THREE.Group();
  const sTex = getSudanInteriorTextures();

  const yellowPaint = new THREE.MeshLambertMaterial({ color: 0xeab308 });
  const yellowDark  = new THREE.MeshLambertMaterial({ color: 0xca8a04 });
  const canopyMat   = new THREE.MeshLambertMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
  const blackMetal  = new THREE.MeshLambertMaterial({ color: 0x181b22 });
  const rubberMat   = new THREE.MeshLambertMaterial({ color: 0x262930 });
  const seatQuilt   = new THREE.MeshLambertMaterial({ color: 0x3b2418 });
  const mirrorMat   = new THREE.MeshBasicMaterial({ map: sTex.mirrorTex });
  const stickerMat  = new THREE.MeshBasicMaterial({ map: sTex.rakshaStickerTex, side: THREE.DoubleSide });

  // 1. Curved Yellow Front Metal Shield, Lower Leg Apron & Nose Fender peeking ahead!
  const frontShield = new THREE.Mesh(gBox(1.16, 0.64, 0.08), yellowPaint);
  frontShield.position.set(0, 0.80, 0.96);
  frontShield.rotation.x = -0.16;

  const dashTopShelf = new THREE.Mesh(gBox(1.14, 0.07, 0.24), blackMetal);
  dashTopShelf.position.set(0, 1.12, 0.89);

  const frontNose = new THREE.Mesh(gBox(0.86, 0.14, 0.42), yellowPaint);
  frontNose.position.set(0, 0.96, 1.16);
  frontNose.rotation.x = 0.24;

  const floor = new THREE.Mesh(gBox(1.18, 0.06, 1.95), rubberMat);
  floor.position.set(0, 0.36, 0.04);
  const pedalStem = new THREE.Mesh(gBox(0.04, 0.22, 0.04), mats.chromeMat);
  pedalStem.position.set(-0.22, 0.48, 0.82); pedalStem.rotation.x = -0.45;
  const pedalPad = new THREE.Mesh(gBox(0.11, 0.03, 0.09), blackMetal);
  pedalPad.position.set(-0.22, 0.56, 0.76);

  const sideL = new THREE.Mesh(gBox(0.06, 0.44, 0.56), yellowDark); sideL.position.set( 0.58, 0.62, 0.68);
  const sideR = sideL.clone(); sideR.position.x = -0.58;
  grp.add(frontShield, dashTopShelf, frontNose, floor, pedalStem, pedalPad, sideL, sideR);

  // 2. Authentic Bajaj Instrument Pod, Live Speedometer, Indicator LEDs, USB MP3 Player & Blessing Sticker!
  const podBox = new THREE.Mesh(gBox(0.42, 0.17, 0.14), blackMetal);
  podBox.position.set(0, 1.18, 0.86);
  podBox.rotation.x = -0.26;
  const gaugeScr = new THREE.Mesh(gPlane(0.36, 0.13), mats.dashScrMat);
  gaugeScr.position.set(0, 1.185, 0.785);
  gaugeScr.rotation.y = Math.PI;
  gaugeScr.rotation.x = 0.26;

  const mp3Box = new THREE.Mesh(gBox(0.24, 0.10, 0.08), blackMetal);
  mp3Box.position.set(0.36, 1.07, 0.86);
  const mp3Scr = new THREE.Mesh(gPlane(0.20, 0.075), mats.infoScrMat);
  mp3Scr.position.set(0.36, 1.07, 0.818);
  mp3Scr.rotation.y = Math.PI;

  const ledG = new THREE.Mesh(gSph(0.012, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e })); ledG.position.set(-0.26, 1.08, 0.85);
  const ledA = new THREE.Mesh(gSph(0.012, 6, 6), new THREE.MeshBasicMaterial({ color: 0xf59e0b })); ledA.position.set(-0.31, 1.08, 0.85);
  const ledB = new THREE.Mesh(gSph(0.012, 6, 6), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); ledB.position.set(-0.36, 1.08, 0.85);

  const ignCyl = new THREE.Mesh(gCyl(0.018, 0.018, 0.04, 8), mats.chromeMat);
  ignCyl.rotation.x = Math.PI / 2; ignCyl.position.set(-0.18, 0.96, 0.87);
  const keyFob = new THREE.Mesh(gBox(0.025, 0.055, 0.008), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
  keyFob.position.set(-0.18, 0.92, 0.84);

  const sticker = new THREE.Mesh(gPlane(0.42, 0.095), stickerMat);
  sticker.position.set(0, 1.00, 0.895);
  sticker.rotation.y = Math.PI;
  grp.add(podBox, gaugeScr, mp3Box, mp3Scr, ledG, ledA, ledB, ignCyl, keyFob, sticker);

  // 3. Detailed Steering Handlebar Assembly (rotates smoothly with steerVisual!)
  const barCenter = new THREE.Vector3(0, 1.05, 0.66);
  const hBarPivot = new THREE.Group();
  hBarPivot.position.copy(barCenter);

  const stemPost = new THREE.Mesh(gCyl(0.026, 0.032, 0.44, 8), blackMetal);
  stemPost.position.set(0, -0.20, 0.08); stemPost.rotation.x = 0.25;
  const stemClamp = new THREE.Mesh(gBox(0.11, 0.06, 0.07), mats.chromeMat);
  const barTube = new THREE.Mesh(gCyl(0.017, 0.017, 0.64, 8), mats.chromeMat);
  barTube.rotation.z = Math.PI / 2;

  const gripL = new THREE.Mesh(gCyl(0.027, 0.027, 0.16, 8), rubberMat);
  gripL.rotation.z = Math.PI / 2; gripL.position.set(0.26, 0, -0.02);
  const gripR = gripL.clone(); gripR.position.set(-0.26, 0, -0.02);
  const leverL = new THREE.Mesh(gBox(0.13, 0.014, 0.022), mats.chromeMat);
  leverL.position.set(0.24, -0.01, 0.045); leverL.rotation.y = -0.18;
  const leverR = new THREE.Mesh(gBox(0.13, 0.014, 0.022), mats.chromeMat);
  leverR.position.set(-0.24, -0.01, 0.045); leverR.rotation.y = 0.18;
  const hornBtn = new THREE.Mesh(gCyl(0.016, 0.016, 0.018, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  hornBtn.position.set(-0.14, 0.024, 0);

  hBarPivot.add(stemPost, stemClamp, barTube, gripL, gripR, leverL, leverR, hornBtn);
  grp.add(hBarPivot);

  // 4. Full Black Windshield Frame, Curved Yellow Canopy Roof, Wiper & Side Stalk Mirrors!
  const frameL = new THREE.Mesh(gCyl(0.024, 0.028, 0.72, 7), blackMetal);
  frameL.position.set( 0.56, 1.44, 0.94); frameL.rotation.x = -0.18;
  const frameR = frameL.clone(); frameR.position.x = -0.56;
  const frameTop = new THREE.Mesh(gBox(1.18, 0.065, 0.07), blackMetal);
  frameTop.position.set(0, 1.77, 0.88);
  const rearBarL = new THREE.Mesh(gCyl(0.022, 0.024, 1.15, 6), blackMetal);
  rearBarL.position.set( 0.58, 1.24, -0.62);
  const rearBarR = rearBarL.clone(); rearBarR.position.x = -0.58;

  const roofCanopy = new THREE.Mesh(gBox(1.22, 0.05, 1.78), canopyMat);
  roofCanopy.position.set(0, 1.81, 0.04);
  const roofRib1 = new THREE.Mesh(gBox(1.16, 0.03, 0.04), blackMetal); roofRib1.position.set(0, 1.78, 0.35);
  const roofRib2 = roofRib1.clone(); roofRib2.position.z = -0.25;

  [-1, 1].forEach((sx) => {
    const stalk = new THREE.Mesh(gCyl(0.008, 0.008, 0.16, 6), blackMetal);
    stalk.rotation.z = sx * 1.1; stalk.position.set(sx * 0.63, 1.38, 0.94);
    const mBack = new THREE.Mesh(gCyl(0.068, 0.062, 0.025, 10), blackMetal);
    mBack.rotation.x = Math.PI / 2; mBack.position.set(sx * 0.70, 1.42, 0.94);
    const mFace = new THREE.Mesh(gPlane(0.11, 0.11), mirrorMat);
    mFace.position.set(sx * 0.70, 1.42, 0.922); mFace.rotation.y = Math.PI;
    grp.add(stalk, mBack, mFace);
  });

  const wiperArm = new THREE.Mesh(gBox(0.018, 0.34, 0.015), blackMetal);
  wiperArm.position.set(-0.08, 1.27, 0.97); wiperArm.rotation.z = 0.55;

  const pendulumPivot = buildHangingCharm({ isTassel: true, beadHex: 0xf59e0b, stringMat: blackMetal });
  pendulumPivot.position.set(0.24, 1.74, 0.87);

  const dSeat = new THREE.Mesh(gBox(0.48, 0.12, 0.44), seatQuilt); dSeat.position.set(0, 0.74, 0.16);
  const dBack = new THREE.Mesh(gBox(0.46, 0.42, 0.10), seatQuilt); dBack.position.set(0, 0.98, -0.04);
  const pBench = new THREE.Mesh(gBox(1.12, 0.28, 0.50), seatQuilt); pBench.position.set(0, 0.80, -0.68);
  const pBack = new THREE.Mesh(gBox(1.12, 0.52, 0.12), seatQuilt); pBack.position.set(0, 1.14, -0.92);

  const rainGlass = new THREE.Mesh(gPlane(1.08, 0.58), mats.rainMat);
  rainGlass.position.set(0, 1.44, 0.93);
  rainGlass.rotation.x = -0.18;
  rainGlass.visible = false;
  rainGlass.renderOrder = 3;

  const ambientLed = new THREE.Mesh(gBox(0.84, 0.012, 0.014), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  ambientLed.position.set(0, 1.11, 0.78);

  const handsRig = buildHandsRig({ skinMat: mats.skinMat, sleeveMat: mats.sleeveMat, watchMat: mats.watchMat, isRaksha: true });
  grp.add(frameL, frameR, frameTop, rearBarL, rearBarR, roofCanopy, roofRib1, roofRib2, wiperArm, pendulumPivot, dSeat, dBack, pBench, pBack, rainGlass, ambientLed, handsRig.root);

  _finalizeInteriorGroup(grp);

  return {
    group: grp,
    steeringWheel: hBarPivot,
    shifterPivot: null,
    pendulumPivot,
    ambientLed,
    rainGlass,
    handsRig,
    cockpitHoodMat: yellowPaint,
    targets: {
      shoulderL: new THREE.Vector3(0.24, 1.06, 0.10),
      shoulderR: new THREE.Vector3(-0.24, 1.06, 0.10),
      barCenter,
      hornPos: new THREE.Vector3(-0.14, 1.07, 0.66),
      radioPos: new THREE.Vector3(0.34, 1.07, 0.80)
    }
  };
}

// ==================== 2. REVOLUTIONARY TOYOTA HILUX 1983 4x4 COCKPIT ====================
export function buildHilux83ProCockpit({ mats, buildHandsRig }) {
  const grp = new THREE.Group();
  const sTex = getSudanInteriorTextures();

  const dashZ = 0.92;
  const dashY = 1.06;
  const seatY = 0.64;
  const seatZ = 0.06;
  const driverX = 0.44;
  const cabinW = 1.76;

  const plushMat     = new THREE.MeshLambertMaterial({ map: sTex.plushTex });
  const retroVinyl   = new THREE.MeshLambertMaterial({ color: 0x272320 });
  const doorTanMat   = new THREE.MeshLambertMaterial({ color: 0x4b3b2e });
  const headlinerMat = new THREE.MeshLambertMaterial({ color: 0xd6cfc2, side: THREE.DoubleSide });
  const mirrorMat    = new THREE.MeshBasicMaterial({ map: sTex.mirrorTex });
  const hoodPaint    = new THREE.MeshPhongMaterial({ color: 0xe2e6ec, specular: new THREE.Color(0xcbd5e1), shininess: 55 });

  // 1. Boxy 1983 Hilux Dashboard + Iconic Sudanese Plush Dash Carpet («فروة الطبلون»)
  const dashMain = new THREE.Mesh(gBox(cabinW, 0.34, 0.44), retroVinyl);
  dashMain.position.set(0, dashY, dashZ);

  const dashCarpet = new THREE.Mesh(gBox(cabinW * 0.96, 0.032, 0.34), plushMat);
  dashCarpet.position.set(0, dashY + 0.182, dashZ + 0.01);

  const woodStrip = new THREE.Mesh(gBox(cabinW * 0.94, 0.11, 0.03), mats.woodMat);
  woodStrip.position.set(0, dashY + 0.05, dashZ - 0.215);

  const ambientLed = new THREE.Mesh(gBox(cabinW * 0.90, 0.012, 0.015), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  ambientLed.position.set(0, dashY - 0.02, dashZ - 0.23);

  const binnacle = new THREE.Mesh(gBox(0.58, 0.21, 0.30), retroVinyl);
  binnacle.position.set(driverX, dashY + 0.20, dashZ - 0.07);
  const binnacleRim = new THREE.Mesh(gBox(0.54, 0.18, 0.02), mats.chromeMat);
  binnacleRim.position.set(driverX, dashY + 0.195, dashZ - 0.216);
  const gaugeScreen = new THREE.Mesh(gPlane(0.50, 0.165), mats.dashScrMat);
  gaugeScreen.position.set(driverX, dashY + 0.195, dashZ - 0.228);
  gaugeScreen.rotation.y = Math.PI;

  [-0.70, -0.22, 0.16, 0.72].forEach((vx) => {
    const vBoxMesh = new THREE.Mesh(gBox(0.12, 0.075, 0.03), mats.darkMat);
    vBoxMesh.position.set(vx, dashY + 0.08, dashZ - 0.225);
    const vSlat = new THREE.Mesh(gBox(0.11, 0.010, 0.034), mats.chromeMat);
    vSlat.position.set(vx, dashY + 0.08, dashZ - 0.228);
    grp.add(vBoxMesh, vSlat);
  });

  const radioBezel = new THREE.Mesh(gBox(0.36, 0.17, 0.045), mats.darkMat);
  radioBezel.position.set(-0.02, dashY + 0.09, dashZ - 0.218);
  const infoScreen = new THREE.Mesh(gPlane(0.32, 0.135), mats.infoScrMat);
  infoScreen.position.set(-0.02, dashY + 0.09, dashZ - 0.242);
  infoScreen.rotation.y = Math.PI;

  [-0.12, -0.02, 0.08].forEach((kx) => {
    const knob = new THREE.Mesh(gCyl(0.022, 0.024, 0.026, 8), mats.chromeMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, dashY - 0.04, dashZ - 0.232);
    grp.add(knob);
  });

  const gloveDoor = new THREE.Mesh(gBox(0.52, 0.18, 0.03), doorTanMat);
  gloveDoor.position.set(-0.48, dashY - 0.02, dashZ - 0.22);
  const gloveLatch = new THREE.Mesh(gBox(0.09, 0.022, 0.04), mats.chromeMat);
  gloveLatch.position.set(-0.48, dashY + 0.04, dashZ - 0.23);
  const grabBar = new THREE.Mesh(gCyl(0.018, 0.018, 0.42, 7), mats.darkMat);
  grabBar.rotation.z = Math.PI / 2;
  grabBar.position.set(-0.48, dashY + 0.14, dashZ - 0.26);

  grp.add(dashMain, dashCarpet, woodStrip, ambientLed, binnacle, binnacleRim, gaugeScreen, radioBezel, infoScreen, gloveDoor, gloveLatch, grabBar);

  // 2. Classic 1983 Deep-Dish 3-Spoke Hilux Steering Wheel + Turn/Wiper Stalks!
  const wheelR = 0.19;
  const wheelCenter = new THREE.Vector3(driverX, dashY + 0.14, dashZ - 0.36);
  const wheelPivot = new THREE.Group();
  wheelPivot.position.copy(wheelCenter);
  wheelPivot.rotation.x = 0.28;

  const rim = new THREE.Mesh(gTorus(wheelR, 0.022, 8, 22), mats.darkMat);
  const hornPad = new THREE.Mesh(gBox(0.14, 0.09, 0.048), retroVinyl);
  const badge = new THREE.Mesh(gBox(0.07, 0.022, 0.052), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  const spokeL = new THREE.Mesh(gBox(0.16, 0.034, 0.018), mats.chromeMat); spokeL.position.set( 0.10, -0.01, -0.01);
  const spokeR = new THREE.Mesh(gBox(0.16, 0.034, 0.018), mats.chromeMat); spokeR.position.set(-0.10, -0.01, -0.01);
  const spokeB = new THREE.Mesh(gBox(0.038, 0.16, 0.018), mats.chromeMat); spokeB.position.set(0, -0.10, -0.01);
  const topMark = new THREE.Mesh(gBox(0.028, 0.028, 0.046), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  topMark.position.y = wheelR;
  wheelPivot.add(rim, hornPad, badge, spokeL, spokeR, spokeB, topMark);

  const colShaft = new THREE.Mesh(gCyl(0.042, 0.050, 0.28, 8), retroVinyl);
  colShaft.rotation.x = Math.PI / 2 + 0.28;
  colShaft.position.set(driverX, dashY + 0.10, dashZ - 0.23);

  const stalkL = new THREE.Mesh(gCyl(0.007, 0.008, 0.15, 6), mats.darkMat);
  stalkL.rotation.z = 1.3; stalkL.position.set(driverX + 0.11, dashY + 0.13, dashZ - 0.29);
  const stalkR = new THREE.Mesh(gCyl(0.007, 0.008, 0.15, 6), mats.darkMat);
  stalkR.rotation.z = -1.3; stalkR.position.set(driverX - 0.11, dashY + 0.13, dashZ - 0.29);
  grp.add(wheelPivot, colShaft, stalkL, stalkR);

  // 3. Authentic Dual Floor Shifters (5-Speed Tall Manual + 4x4 Transfer Case Lever «الدبل»!)
  const tunnel = new THREE.Mesh(gBox(0.34, 0.22, 1.15), retroVinyl);
  tunnel.position.set(0, seatY + 0.09, dashZ - 0.65);

  const shifterPivot = new THREE.Group();
  shifterPivot.position.set(0.06, seatY + 0.20, dashZ - 0.42);
  const sBoot = new THREE.Mesh(gCyl(0.036, 0.072, 0.09, 8), mats.darkMat); sBoot.position.y = 0.045;
  const sRod = new THREE.Mesh(gCyl(0.012, 0.015, 0.30, 6), mats.chromeMat); sRod.position.set(0, 0.18, -0.02); sRod.rotation.x = -0.14;
  const sKnob = new THREE.Mesh(gSph(0.036, 8, 6), mats.darkMat); sKnob.position.set(0, 0.33, -0.04);
  shifterPivot.add(sBoot, sRod, sKnob);

  const transferBoot = new THREE.Mesh(gCyl(0.028, 0.055, 0.07, 7), mats.darkMat);
  transferBoot.position.set(-0.08, seatY + 0.23, dashZ - 0.46);
  const transferStick = new THREE.Mesh(gCyl(0.010, 0.012, 0.20, 6), mats.darkMat);
  transferStick.position.set(-0.08, seatY + 0.32, dashZ - 0.46); transferStick.rotation.z = 0.12;
  const transferKnob = new THREE.Mesh(gSph(0.028, 7, 6), mats.woodMat);
  transferKnob.position.set(-0.09, seatY + 0.42, dashZ - 0.46);
  grp.add(tunnel, shifterPivot, transferBoot, transferStick, transferKnob);

  // 4. Full Cabin Framing, Chrome 80s Wing Mirrors, Swinging Misbaha & Painted Boxy Hood!
  const headerBar = new THREE.Mesh(gBox(cabinW, 0.09, 0.16), headlinerMat);
  headerBar.position.set(0, dashY + 0.72, dashZ - 0.12);
  const roofLiner = new THREE.Mesh(gPlane(cabinW - 0.06, 1.35), headlinerMat);
  roofLiner.rotation.x = Math.PI / 2;
  roofLiner.position.set(0, dashY + 0.75, dashZ - 0.76);

  [-1, 1].forEach((sx) => {
    const ap = new THREE.Mesh(gBox(0.075, 0.74, 0.09), doorTanMat);
    ap.position.set(sx * (cabinW * 0.49), dashY + 0.42, dashZ - 0.04);
    ap.rotation.x = -0.34;
    const doorCard = new THREE.Mesh(gBox(0.07, 0.56, 1.25), doorTanMat);
    doorCard.position.set(sx * (cabinW * 0.50), dashY - 0.16, dashZ - 0.64);
    const armRest = new THREE.Mesh(gBox(0.11, 0.065, 0.48), retroVinyl);
    armRest.position.set(sx * (cabinW * 0.46), dashY - 0.08, dashZ - 0.68);
    const mirArm = new THREE.Mesh(gBox(0.12, 0.025, 0.025), mats.chromeMat);
    mirArm.position.set(sx * (cabinW * 0.54), dashY + 0.24, dashZ - 0.14);
    const mirHousing = new THREE.Mesh(gBox(0.13, 0.17, 0.045), mats.chromeMat);
    mirHousing.position.set(sx * (cabinW * 0.61), dashY + 0.28, dashZ - 0.14);
    const mirFace = new THREE.Mesh(gPlane(0.11, 0.15), mirrorMat);
    mirFace.position.set(sx * (cabinW * 0.61), dashY + 0.28, dashZ - 0.165);
    mirFace.rotation.y = Math.PI;
    grp.add(ap, doorCard, armRest, mirArm, mirHousing, mirFace);
  });

  const rvmStem = new THREE.Mesh(gCyl(0.010, 0.010, 0.12, 6), mats.darkMat);
  rvmStem.position.set(0, dashY + 0.68, dashZ - 0.10);
  const rvmBox = new THREE.Mesh(gBox(0.24, 0.065, 0.032), mats.darkMat);
  rvmBox.position.set(0, dashY + 0.62, dashZ - 0.11);
  const rvmGlass = new THREE.Mesh(gPlane(0.22, 0.054), mirrorMat);
  rvmGlass.position.set(0, dashY + 0.62, dashZ - 0.128); rvmGlass.rotation.y = Math.PI;

  const visorL = new THREE.Mesh(gBox(0.42, 0.024, 0.15), doorTanMat);
  visorL.position.set(driverX, dashY + 0.69, dashZ - 0.15); visorL.rotation.x = 0.2;
  const visorR = visorL.clone(); visorR.position.x = -driverX;

  const pendulumPivot = buildHangingCharm({ isTassel: false, beadHex: 0xd97706, stringMat: mats.darkMat });
  pendulumPivot.position.set(0, dashY + 0.59, dashZ - 0.11);

  const hoodGroup = new THREE.Group();
  hoodGroup.userData.isCockpitHood = true;
  const hoodDeck = new THREE.Mesh(gBox(1.74, 0.08, 1.38), hoodPaint);
  hoodDeck.position.set(0, dashY + 0.07, dashZ + 0.90);
  hoodDeck.rotation.x = 0.04;
  const hoodRidge = new THREE.Mesh(gBox(0.68, 0.045, 1.28), hoodPaint);
  hoodRidge.position.set(0, dashY + 0.12, dashZ + 0.90);
  hoodRidge.rotation.x = 0.04;
  hoodGroup.add(hoodDeck, hoodRidge);

  const benchBase = new THREE.Mesh(gBox(cabinW * 0.90, 0.14, 0.54), doorTanMat);
  benchBase.position.set(0, seatY + 0.07, seatZ);
  const benchBack = new THREE.Mesh(gBox(cabinW * 0.90, 0.60, 0.13), doorTanMat);
  benchBack.position.set(0, seatY + 0.40, seatZ - 0.25);
  const headL = new THREE.Mesh(gBox(0.25, 0.17, 0.09), retroVinyl); headL.position.set(driverX, seatY + 0.76, seatZ - 0.26);
  const headR = headL.clone(); headR.position.x = -driverX;

  const rainGlass = new THREE.Mesh(gPlane(cabinW * 0.94, 0.72), mats.rainMat);
  rainGlass.position.set(0, dashY + 0.42, dashZ - 0.02);
  rainGlass.rotation.x = -0.32;
  rainGlass.visible = false;
  rainGlass.renderOrder = 3;

  const handsRig = buildHandsRig({ skinMat: mats.skinMat, sleeveMat: mats.sleeveMat, watchMat: mats.watchMat, isRaksha: false });
  grp.add(headerBar, roofLiner, rvmStem, rvmBox, rvmGlass, visorL, visorR, pendulumPivot, hoodGroup, benchBase, benchBack, headL, headR, rainGlass, handsRig.root);

  _finalizeInteriorGroup(grp);

  return {
    group: grp,
    steeringWheel: wheelPivot,
    shifterPivot,
    pendulumPivot,
    ambientLed,
    rainGlass,
    handsRig,
    cockpitHoodMat: hoodPaint,
    targets: {
      wheelCenter,
      wheelR,
      wheelTilt: 0.28,
      shoulderL: new THREE.Vector3(driverX + 0.25, 1.24, 0.02),
      shoulderR: new THREE.Vector3(driverX - 0.25, 1.24, 0.02),
      hornPos: new THREE.Vector3(driverX, dashY + 0.14, dashZ - 0.37),
      radioPos: new THREE.Vector3(0.02, dashY + 0.09, dashZ - 0.27),
      doorClosedPos: new THREE.Vector3(driverX + 0.43, dashY - 0.06, dashZ - 0.48),
      doorOpenPos: new THREE.Vector3(driverX + 0.58, dashY - 0.05, dashZ - 0.54)
    }
  };
}

// ==================== 3. DEDICATED NAGOYA CITY BUS COCKPIT ====================
export function buildBusProCockpit({ mats, buildHandsRig }) {
  const grp = new THREE.Group();
  const sTex = getSudanInteriorTextures();

  const dashZ = 2.85;
  const dashY = 1.44;
  const driverX = 0.62;
  const cabinW = 2.18;

  const busVinyl = new THREE.MeshLambertMaterial({ color: 0x1e2530 });
  const trimBlue = new THREE.MeshLambertMaterial({ color: 0x0369a1 });
  const mirrorMat = new THREE.MeshBasicMaterial({ map: sTex.mirrorTex });
  const bannerMat = new THREE.MeshBasicMaterial({ map: sTex.busStripTex, side: THREE.DoubleSide });

  const dash = new THREE.Mesh(gBox(cabinW, 0.38, 0.52), busVinyl);
  dash.position.set(0, dashY, dashZ);
  const binnacle = new THREE.Mesh(gBox(0.62, 0.20, 0.30), mats.darkMat);
  binnacle.position.set(driverX, dashY + 0.22, dashZ - 0.08);
  const gaugeScr = new THREE.Mesh(gPlane(0.54, 0.165), mats.dashScrMat);
  gaugeScr.position.set(driverX, dashY + 0.22, dashZ - 0.235); gaugeScr.rotation.y = Math.PI;

  const radioScr = new THREE.Mesh(gPlane(0.32, 0.16), mats.infoScrMat);
  radioScr.position.set(0.05, dashY + 0.14, dashZ - 0.265); radioScr.rotation.y = Math.PI;

  const coinBox = new THREE.Mesh(gBox(0.28, 0.14, 0.34), trimBlue);
  coinBox.position.set(0.14, dashY + 0.05, dashZ - 0.42);

  const wheelR = 0.23;
  const wheelCenter = new THREE.Vector3(driverX, dashY + 0.16, dashZ - 0.40);
  const wheelPivot = new THREE.Group();
  wheelPivot.position.copy(wheelCenter);
  wheelPivot.rotation.x = 0.62;
  const rim = new THREE.Mesh(gTorus(wheelR, 0.025, 8, 22), mats.darkMat);
  const hub = new THREE.Mesh(gCyl(0.068, 0.068, 0.045, 10), busVinyl); hub.rotation.x = Math.PI / 2;
  const spH = new THREE.Mesh(gBox(0.42, 0.036, 0.02), mats.chromeMat);
  const spV = new THREE.Mesh(gBox(0.038, 0.20, 0.02), mats.chromeMat); spV.position.y = -0.10;
  wheelPivot.add(rim, hub, spH, spV);

  const col = new THREE.Mesh(gCyl(0.045, 0.052, 0.45, 8), busVinyl);
  col.position.set(driverX, dashY - 0.04, dashZ - 0.36); col.rotation.x = 0.25;

  const shifterPivot = new THREE.Group();
  shifterPivot.position.set(0.22, dashY - 0.36, dashZ - 0.56);
  const sRod = new THREE.Mesh(gCyl(0.014, 0.016, 0.55, 6), mats.chromeMat); sRod.position.y = 0.28;
  const sKnob = new THREE.Mesh(gSph(0.04, 8, 6), mats.darkMat); sKnob.position.y = 0.56;
  shifterPivot.add(sRod, sKnob);

  const header = new THREE.Mesh(gBox(cabinW + 0.08, 0.22, 0.24), busVinyl);
  header.position.set(0, dashY + 0.96, dashZ - 0.04);
  const routeSign = new THREE.Mesh(gPlane(1.72, 0.22), bannerMat);
  routeSign.position.set(0, dashY + 0.95, dashZ - 0.165); routeSign.rotation.y = Math.PI;

  [-1, 1].forEach((sx) => {
    const p = new THREE.Mesh(gBox(0.09, 1.0, 0.10), busVinyl);
    p.position.set(sx * (cabinW * 0.49), dashY + 0.48, dashZ - 0.02);
    const mBox = new THREE.Mesh(gBox(0.16, 0.32, 0.05), mats.darkMat);
    mBox.position.set(sx * (cabinW * 0.58), dashY + 0.44, dashZ + 0.12);
    const mFace = new THREE.Mesh(gPlane(0.14, 0.29), mirrorMat);
    mFace.position.set(sx * (cabinW * 0.58), dashY + 0.44, dashZ + 0.092); mFace.rotation.y = Math.PI;
    grp.add(p, mBox, mFace);
  });

  const pendulumPivot = buildHangingCharm({ isTassel: true, beadHex: 0x38bdf8, stringMat: mats.darkMat });
  pendulumPivot.position.set(0, dashY + 0.84, dashZ - 0.14);

  const ambientLed = new THREE.Mesh(gBox(cabinW * 0.88, 0.014, 0.016), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  ambientLed.position.set(0, dashY + 0.04, dashZ - 0.265);

  const rainGlass = new THREE.Mesh(gPlane(cabinW * 0.94, 0.88), mats.rainMat);
  rainGlass.position.set(0, dashY + 0.50, dashZ + 0.04);
  rainGlass.visible = false; rainGlass.renderOrder = 3;

  const handsRig = buildHandsRig({ skinMat: mats.skinMat, sleeveMat: mats.sleeveMat, watchMat: mats.watchMat, isRaksha: false });
  grp.add(dash, binnacle, gaugeScr, radioScr, coinBox, wheelPivot, col, shifterPivot, header, routeSign, pendulumPivot, ambientLed, rainGlass, handsRig.root);

  _finalizeInteriorGroup(grp);

  return {
    group: grp,
    steeringWheel: wheelPivot,
    shifterPivot,
    pendulumPivot,
    ambientLed,
    rainGlass,
    handsRig,
    cockpitHoodMat: null,
    targets: {
      wheelCenter,
      wheelR,
      wheelTilt: 0.62,
      shoulderL: new THREE.Vector3(driverX + 0.26, 1.66, dashZ - 0.82),
      shoulderR: new THREE.Vector3(driverX - 0.26, 1.66, dashZ - 0.82),
      hornPos: new THREE.Vector3(driverX, dashY + 0.16, dashZ - 0.41),
      radioPos: new THREE.Vector3(0.06, dashY + 0.14, dashZ - 0.30),
      doorClosedPos: new THREE.Vector3(driverX + 0.42, dashY, dashZ - 0.56),
      doorOpenPos: new THREE.Vector3(driverX + 0.56, dashY, dashZ - 0.62)
    }
  };
}

// ==================== 4. ENHANCED CAR COCKPIT DECOR (TAXI / CRUISER / GT) ====================
export function enhanceStandardCarInterior(entry, { kind, dashZ, dashY, cabinW, isSport, mats }) {
  if (!entry || !entry.group) return entry;
  const sTex = getSudanInteriorTextures();
  const mirrorMat = new THREE.MeshBasicMaterial({ map: sTex.mirrorTex });
  const hoodPaint = new THREE.MeshPhongMaterial({ color: 0xe2e6ec, specular: new THREE.Color(0xcbd5e1), shininess: 60 });
  const headMat = new THREE.MeshLambertMaterial({ color: isSport ? 0x161920 : 0xd1cbc0, side: THREE.DoubleSide });

  const header = new THREE.Mesh(gBox(cabinW, 0.08, 0.16), headMat);
  header.position.set(0, dashY + (isSport ? 0.47 : 0.66), dashZ - 0.11);
  const roofLiner = new THREE.Mesh(gPlane(cabinW - 0.08, 1.25), headMat);
  roofLiner.rotation.x = Math.PI / 2;
  roofLiner.position.set(0, dashY + (isSport ? 0.49 : 0.68), dashZ - 0.72);

  [-1, 1].forEach((sx) => {
    const dPanel = new THREE.Mesh(gBox(0.065, 0.48, 1.22), mats.leatherMat);
    dPanel.position.set(sx * (cabinW * 0.50), dashY - 0.16, dashZ - 0.62);
    const mFace = new THREE.Mesh(gPlane(0.12, 0.08), mirrorMat);
    mFace.position.set(sx * (cabinW * 0.55), dashY + 0.16, dashZ - 0.152);
    mFace.rotation.y = Math.PI;
    entry.group.add(dPanel, mFace);
  });

  const hood = new THREE.Mesh(gBox(cabinW * 0.95, 0.08, isSport ? 1.48 : 1.32), hoodPaint);
  hood.position.set(0, dashY + (isSport ? 0.03 : 0.07), dashZ + 0.88);
  hood.rotation.x = isSport ? 0.09 : 0.04;
  hood.userData.isCockpitHood = true;
  entry.group.add(header, roofLiner, hood);

  if (!isSport) {
    const pend = buildHangingCharm({ isTassel: false, beadHex: kind === 'cruiser' ? 0xf59e0b : 0x22c55e, stringMat: mats.darkMat });
    pend.position.set(0, dashY + 0.53, dashZ - 0.09);
    entry.group.add(pend);
    entry.pendulumPivot = pend;
  }

  entry.cockpitHoodMat = hoodPaint;
  _finalizeInteriorGroup(entry.group);
  return entry;
}

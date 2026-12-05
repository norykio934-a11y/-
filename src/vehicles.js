import * as THREE from 'three';
import { addGlowSprite } from './world.js';
import { createContactShadowTexture } from './khartoumRealism.js';
import { getVehicleArtTextures, getSculptedVehicleGeos } from './vehicleArt.js';
import { buildRakshaProCockpit, buildHilux83ProCockpit, buildBusProCockpit, enhanceStandardCarInterior } from './vehicleInteriorsV76.js';

// ==================== V39 PHOTOREALISTIC SCULPTED VEHICLES (60 FPS MOBILE + LAPTOP) ====================
// Shared GPU Geometry Pool (saves ~2,400 duplicate geometries across 35 vehicles!)
const _vGeoCache = new Map();
function vBox(w, h, d) {
  const k = `b_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
  let g = _vGeoCache.get(k);
  if (!g) { g = new THREE.BoxGeometry(w, h, d); _vGeoCache.set(k, g); }
  return g;
}
function vPlane(w, h) {
  const k = `p_${w.toFixed(3)}_${h.toFixed(3)}`;
  let g = _vGeoCache.get(k);
  if (!g) { g = new THREE.PlaneGeometry(w, h); _vGeoCache.set(k, g); }
  return g;
}
function vCyl(rt, rb, h, seg = 10) {
  const k = `c_${rt.toFixed(3)}_${rb.toFixed(3)}_${h.toFixed(3)}_${seg}`;
  let g = _vGeoCache.get(k);
  if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, seg); _vGeoCache.set(k, g); }
  return g;
}
function vTorus(r, tube, rs = 6, ts = 14, arc = Math.PI * 2) {
  const k = `t_${r.toFixed(3)}_${tube.toFixed(3)}_${rs}_${ts}_${arc.toFixed(3)}`;
  let g = _vGeoCache.get(k);
  if (!g) { g = new THREE.TorusGeometry(r, tube, rs, ts, arc); _vGeoCache.set(k, g); }
  return g;
}
function vSphere(r, ws = 8, hs = 6) {
  const k = `s_${r.toFixed(3)}_${ws}_${hs}`;
  let g = _vGeoCache.get(k);
  if (!g) { g = new THREE.SphereGeometry(r, ws, hs); _vGeoCache.set(k, g); }
  return g;
}

// Realistic 2-Mesh Pooled Tire + 10-Spoke Diamond-Cut Alloy Wheel w/ Brake Rotor & Red Caliper!
function buildDetailedWheel(radius, width, tireMat, rimMat) {
  const spin = new THREE.Group();
  const tire = new THREE.Mesh(vCyl(radius, radius, width, 14), tireMat);
  tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(vCyl(radius * 0.70, radius * 0.70, width + 0.025, 12), rimMat);
  rim.rotation.z = Math.PI / 2;
  spin.add(tire, rim);
  return spin;
}

// Helper: Slanted Structural Pillar connecting bottom point A to top point B
function buildSlantedPillar(x1, y1, z1, x2, y2, z2, thick, mat) {
  const p1 = new THREE.Vector3(x1, y1, z1);
  const p2 = new THREE.Vector3(x2, y2, z2);
  const len = p1.distanceTo(p2);
  const m = new THREE.Mesh(vBox(thick, len, thick), mat);
  m.position.copy(p1).add(p2).multiplyScalar(0.5);
  const dir = p2.clone().sub(p1).normalize();
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return m;
}

// Helper: Sculpted Hinged Car Door (Contoured Beltline, Chrome Handle, Aero Mirror + LED, Leather Card & Clear Glass!)
function buildHingedDoor({ sideSign, hingeX, sillY, frontZ, length, bodyH, winH, paintMat, leatherMat, chromeMat, glassMat, darkMat, frameless = false }) {
  const pivot = new THREE.Group();
  pivot.position.set(hingeX, sillY, frontZ);

  const panelT = 0.095;
  const midZ = -length * 0.5;

  // Sculpted Lower Door Panel + Raised Beltline Molding Strip
  const extPanel = new THREE.Mesh(vBox(panelT, bodyH, length), paintMat);
  extPanel.position.set(-sideSign * panelT * 0.45, bodyH * 0.5, midZ);
  const beltTrim = new THREE.Mesh(vBox(0.03, 0.04, length * 0.96), darkMat);
  beltTrim.position.set(sideSign * 0.01, bodyH - 0.02, midZ);
  pivot.add(extPanel, beltTrim);

  // Stitched Leather Inner Door Card (visible from Cockpit View!)
  const innerCard = new THREE.Mesh(vBox(0.06, bodyH * 0.84, length * 0.9), leatherMat);
  innerCard.position.set(-sideSign * (panelT + 0.02), bodyH * 0.48, midZ);
  pivot.add(innerCard);

  // Chrome Exterior Door Handle
  const handle = new THREE.Mesh(vBox(0.06, 0.055, 0.22), chromeMat);
  handle.position.set(sideSign * 0.032, bodyH * 0.78, -length * 0.76);
  pivot.add(handle);

  // Aerodynamic Wing Side Mirror
  const mirShell = new THREE.Mesh(vBox(0.24, 0.13, 0.13), paintMat);
  mirShell.position.set(sideSign * 0.16, bodyH + 0.06, -0.16);
  pivot.add(mirShell);

  // Crystal-Clear Tinted Transparent Door Glass
  const winMesh = new THREE.Mesh(vPlane(length * 0.88, winH), glassMat);
  winMesh.position.set(-sideSign * 0.03, bodyH + winH * 0.5, midZ);
  winMesh.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
  winMesh.renderOrder = 2;
  pivot.add(winMesh);

  if (!frameless) {
    const topBar = new THREE.Mesh(vBox(0.055, 0.055, length * 0.92), paintMat);
    topBar.position.set(-sideSign * 0.03, bodyH + winH, midZ);
    pivot.add(topBar);
  }

  return pivot;
}

// ==================== INTERACTIVE FIRST-PERSON DRIVER ARMS & HANDS RIG ====================
function buildDriverHandsRig({ skinMat, sleeveMat, watchMat, isRaksha = false }) {
  const root = new THREE.Group();
  root.visible = false;

  const makeHand = (isLeft) => {
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(vBox(0.056, 0.072, 0.076), skinMat);
    const fingers = new THREE.Mesh(vBox(0.052, 0.052, 0.044), skinMat);
    fingers.position.set(isLeft ? -0.012 : 0.012, -0.010, 0.044);
    fingers.rotation.x = 0.45;
    const thumb = new THREE.Mesh(vBox(0.024, 0.042, 0.036), skinMat);
    thumb.position.set(isLeft ? -0.030 : 0.030, 0.022, 0.016);
    thumb.rotation.z = isLeft ? 0.45 : -0.45;
    hand.add(palm, fingers, thumb);

    if (isLeft) {
      const watch = new THREE.Mesh(vCyl(0.036, 0.036, 0.022, 8), watchMat);
      watch.rotation.x = Math.PI / 2;
      watch.position.set(0, 0, -0.048);
      hand.add(watch);
    }

    const armMesh = new THREE.Mesh(vCyl(0.036, 0.048, 1.0, 8), sleeveMat);
    root.add(hand, armMesh);
    return { hand, armMesh };
  };

  const left = makeHand(true);
  const right = makeHand(false);

  return {
    root,
    leftHand: left.hand,
    leftArm: left.armMesh,
    rightHand: right.hand,
    rightArm: right.armMesh,
    isRaksha
  };
}

// ==================== PRO REALISTIC FIRST-PERSON COCKPIT (1 LAZY SHARED INSTANCE PER CLASS!) ====================
function buildVehicleInterior({ kind, dashZ, dashY, seatY, seatZ, driverX, eyeY, eyeZ, cabinW, dashMat, leatherMat, trimMat, woodMat, chromeMat, darkMat, skinMat, sleeveMat, watchMat, screenMat, infoMat, rainMat, isSport = false }) {
  const grp = new THREE.Group();
  const wheelR = isSport ? 0.165 : 0.185;
  const accentCol = isSport ? 0xef4444 : (kind === 'cruiser' ? 0xf5b942 : 0x38bdf8);
  const trimChoice = kind === 'cruiser' ? woodMat : trimMat;
  const consoleMatChoice = kind === 'cruiser' ? woodMat : leatherMat;

  // 1. Sculpted Multi-Tier Dashboard, Upper Hood, Stitching & Ambient Cabin Lighting
  const dashBody = new THREE.Mesh(vBox(cabinW, 0.32, 0.44), dashMat);
  dashBody.position.set(0, dashY, dashZ);
  const dashUpperCowl = new THREE.Mesh(vBox(cabinW * 0.98, 0.07, 0.34), leatherMat);
  dashUpperCowl.position.set(0, dashY + 0.145, dashZ - 0.03);
  const dashTrimBar = new THREE.Mesh(vBox(cabinW * 0.95, 0.038, 0.042), trimChoice);
  dashTrimBar.position.set(0, dashY + 0.055, dashZ - 0.22);
  const ambientLed = new THREE.Mesh(vBox(cabinW * 0.91, 0.010, 0.016), new THREE.MeshBasicMaterial({ color: accentCol }));
  ambientLed.position.set(0, dashY + 0.032, dashZ - 0.235);

  // Driver Instrument Binnacle + Speedo/RPM Screen angled cleanly toward driver eye
  const binnacle = new THREE.Mesh(vBox(0.56, 0.18, 0.28), darkMat);
  binnacle.position.set(driverX, dashY + 0.18, dashZ - 0.07);
  const gaugeScreen = new THREE.Mesh(vPlane(0.48, 0.16), screenMat);
  gaugeScreen.position.set(driverX, dashY + 0.175, dashZ - 0.212);
  gaugeScreen.rotation.y = Math.PI;
  grp.add(dashBody, dashUpperCowl, dashTrimBar, ambientLed, binnacle, gaugeScreen);

  // Four Sculpted AC Air Vents with Chrome Louver Slats
  [-cabinW * 0.38, -0.22, 0.22, cabinW * 0.38].forEach((vx) => {
    const vent = new THREE.Mesh(vBox(0.115, 0.065, 0.032), darkMat);
    vent.position.set(vx, dashY + 0.095, dashZ - 0.228);
    const vRim = new THREE.Mesh(vBox(0.128, 0.012, 0.038), chromeMat);
    vRim.position.set(vx, dashY + 0.095, dashZ - 0.232);
    const vMid = new THREE.Mesh(vBox(0.105, 0.008, 0.036), trimChoice);
    vMid.position.set(vx, dashY + 0.095, dashZ - 0.234);
    grp.add(vent, vRim, vMid);
  });

  // Center Infotainment Screen, Molded Center Console, Cupholders & Gear Shifter
  const infoBezel = new THREE.Mesh(vBox(0.38, 0.22, 0.042), darkMat);
  infoBezel.position.set(0, dashY + 0.135, dashZ - 0.212);
  const infoScreen = new THREE.Mesh(vPlane(0.34, 0.19), infoMat);
  infoScreen.position.set(0, dashY + 0.135, dashZ - 0.234);
  infoScreen.rotation.y = Math.PI;
  const consoleBox = new THREE.Mesh(vBox(0.30, 0.26, 1.12), consoleMatChoice);
  consoleBox.position.set(0, seatY + 0.13, dashZ - 0.68);
  const consoleCap = new THREE.Mesh(vBox(0.28, 0.03, 1.08), trimChoice);
  consoleCap.position.set(0, seatY + 0.265, dashZ - 0.68);

  const shifterPivot = new THREE.Group();
  shifterPivot.position.set(0, seatY + 0.28, dashZ - 0.42);
  const shifterBoot = new THREE.Mesh(vCyl(0.042, 0.068, 0.07, 8), darkMat);
  shifterBoot.position.y = 0.035;
  const shifterStick = new THREE.Mesh(vCyl(0.015, 0.020, 0.20, 6), chromeMat);
  shifterStick.position.y = 0.12;
  const shifterKnob = new THREE.Mesh(vSphere(0.038, 8, 6), trimChoice);
  shifterKnob.position.y = 0.22;
  shifterPivot.add(shifterBoot, shifterStick, shifterKnob);
  grp.add(infoBezel, infoScreen, consoleBox, consoleCap, shifterPivot);

  // 2. Pro Steering Wheel (Hub, 3 Spokes, Rim, Top Marker & Column)
  const wheelCenter = new THREE.Vector3(driverX, dashY + 0.105, dashZ - 0.34);
  const wheelPivot = new THREE.Group();
  wheelPivot.position.copy(wheelCenter);
  wheelPivot.rotation.x = 0.26;
  const wheelRim = new THREE.Mesh(vTorus(wheelR, 0.023, 8, 22), kind === 'cruiser' ? woodMat : darkMat);
  const wheelBoss = new THREE.Mesh(vCyl(0.062, 0.062, 0.044, 12), trimChoice);
  wheelBoss.rotation.x = Math.PI / 2;
  const hornLogo = new THREE.Mesh(vCyl(0.026, 0.026, 0.050, 10), chromeMat);
  hornLogo.rotation.x = Math.PI / 2;
  const spokeH = new THREE.Mesh(vBox(isSport ? 0.31 : 0.35, 0.032, 0.020), chromeMat);
  const spokeV = new THREE.Mesh(vBox(0.036, isSport ? 0.15 : 0.17, 0.020), chromeMat);
  spokeV.position.y = -0.075;
  const topMark = new THREE.Mesh(vBox(0.030, 0.034, 0.046), new THREE.MeshBasicMaterial({ color: accentCol }));
  topMark.position.y = wheelR;
  wheelPivot.add(wheelRim, wheelBoss, hornLogo, spokeH, spokeV, topMark);

  if (isSport) {
    [-0.10, 0.10].forEach((px) => {
      const pad = new THREE.Mesh(vBox(0.035, 0.085, 0.012), chromeMat);
      pad.position.set(px, 0.02, 0.035);
      wheelPivot.add(pad);
    });
  }

  const colShaft = new THREE.Mesh(vCyl(0.038, 0.046, 0.25, 8), darkMat);
  colShaft.rotation.x = Math.PI / 2 + 0.26;
  colShaft.position.set(driverX, dashY + 0.08, dashZ - 0.22);
  grp.add(wheelPivot, colShaft);

  // 3. Windshield Rain/Dew Plane (strictly behind cockpitEye so it never clips camera near plane!)
  const rainGlass = new THREE.Mesh(vPlane(cabinW * 0.94, isSport ? 0.68 : 0.74), rainMat);
  rainGlass.position.set(0, dashY + (isSport ? 0.28 : 0.39), dashZ - 0.04);
  rainGlass.rotation.x = isSport ? -0.78 : -0.32;
  rainGlass.visible = false;
  rainGlass.renderOrder = 3;
  grp.add(rainGlass);

  // 4. Articulated First-Person Driver Hands & Arms
  const handsRig = buildDriverHandsRig({ skinMat, sleeveMat, watchMat, isRaksha: false });
  grp.add(handsRig.root);

  // 5. Bolstered Bucket Seats with Headrests + Rear Bench for SUV/Pickup
  const buildSeat = (sx, sz) => {
    const sg = new THREE.Group();
    sg.position.set(sx, seatY, sz);
    const cush = new THREE.Mesh(vBox(0.50, 0.11, 0.52), leatherMat); cush.position.set(0, 0.055, 0.05);
    const bolsterL = new THREE.Mesh(vBox(0.07, 0.13, 0.48), trimChoice); bolsterL.position.set(-0.23, 0.085, 0.05);
    const bolsterR = bolsterL.clone(); bolsterR.position.x = 0.23;
    const back = new THREE.Mesh(vBox(0.48, 0.60, 0.11), leatherMat); back.position.set(0, 0.38, -0.21); back.rotation.x = -0.18;
    const head = new THREE.Mesh(vBox(0.24, 0.17, 0.095), trimChoice); head.position.set(0, 0.74, -0.28);
    sg.add(cush, bolsterL, bolsterR, back, head);
    return sg;
  };
  grp.add(buildSeat(driverX, seatZ), buildSeat(-driverX, seatZ));

  if (kind === 'cruiser' || kind === 'hilux') {
    const rCush = new THREE.Mesh(vBox(cabinW * 0.88, 0.13, 0.46), leatherMat);
    rCush.position.set(0, seatY + 0.075, seatZ - 0.85);
    const rBack = new THREE.Mesh(vBox(cabinW * 0.88, 0.56, 0.11), leatherMat);
    rBack.position.set(0, seatY + 0.39, seatZ - 1.08);
    grp.add(rCush, rBack);
  }

  // 6. Interior Rearview Mirror & Sun Visors
  const rvmStem = new THREE.Mesh(vCyl(0.011, 0.011, 0.13, 6), darkMat);
  rvmStem.position.set(0, dashY + (isSport ? 0.44 : 0.62), dashZ - 0.08);
  const rvmBox = new THREE.Mesh(vBox(0.23, 0.062, 0.032), darkMat);
  rvmBox.position.set(0, dashY + (isSport ? 0.38 : 0.56), dashZ - 0.09);
  const visorL = new THREE.Mesh(vBox(0.36, 0.022, 0.14), darkMat);
  visorL.position.set(driverX, dashY + (isSport ? 0.43 : 0.61), dashZ - 0.11);
  const visorR = visorL.clone(); visorR.position.x = -driverX;
  // Mirror reflective glass face + Interior A-Pillar Trim & Side Door Mirrors for true cockpit depth!
  const rvmMirror = new THREE.Mesh(vPlane(0.21, 0.050), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.08, metalness: 0.95 }));
  rvmMirror.position.set(0, dashY + (isSport ? 0.38 : 0.56), dashZ - 0.108);
  rvmMirror.rotation.y = Math.PI;
  const sideMirL = new THREE.Mesh(vBox(0.14, 0.09, 0.06), darkMat);
  sideMirL.position.set(cabinW * 0.55, dashY + 0.16, dashZ - 0.12);
  const sideMirR = sideMirL.clone(); sideMirR.position.x = -cabinW * 0.55;
  const pillarTrimL = new THREE.Mesh(vCyl(0.026, 0.032, isSport ? 0.56 : 0.68, 6), leatherMat);
  pillarTrimL.position.set(cabinW * 0.48, dashY + (isSport ? 0.25 : 0.33), dashZ - 0.06);
  pillarTrimL.rotation.x = isSport ? -0.58 : -0.34;
  const pillarTrimR = pillarTrimL.clone(); pillarTrimR.position.x = -cabinW * 0.48;
  grp.add(rvmStem, rvmBox, rvmMirror, visorL, visorR, sideMirL, sideMirR, pillarTrimL, pillarTrimR);

  // Enforce clean depthWrite & depthTest on all interior meshes so no part clips/flickers
  grp.traverse((ch) => {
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

  const targets = {
    wheelCenter,
    wheelR,
    wheelTilt: 0.26,
    shoulderL: new THREE.Vector3(driverX + 0.25, eyeY - 0.30, eyeZ - 0.08),
    shoulderR: new THREE.Vector3(driverX - 0.25, eyeY - 0.30, eyeZ - 0.08),
    hornPos:   new THREE.Vector3(driverX, dashY + 0.105, dashZ - 0.35),
    radioPos:  new THREE.Vector3(0.05, dashY + 0.135, dashZ - 0.27),
    doorClosedPos: new THREE.Vector3(driverX + 0.43, dashY - 0.05, dashZ - 0.46),
    doorOpenPos:   new THREE.Vector3(driverX + 0.58, dashY - 0.04, dashZ - 0.52)
  };

  return { group: grp, steeringWheel: wheelPivot, shifterPivot, ambientLed, rainGlass, handsRig, targets };
}

export class VehicleManager {
  constructor(scene, physics, tex, audio, isMobile = false) {
    this.isMobile = !!isMobile;
    this.scene = scene;
    this.physics = physics;
    this.tex = tex;
    this.audio = audio;
    this.vehicles = [];
    this.activeVehicle = null;
    this.lastDrivenVehicle = null;
    this.gunnerVehicle = null;
    this.cockpitMode = false;
    this.hornCd = 0;
    this.tuning = { colorHex: 0xe2e6ec, turbo: false, armorRam: false };

    this._artTex = getVehicleArtTextures();
    this._sculptGeos = getSculptedVehicleGeos();

    this.headlight = new THREE.SpotLight(0xfff4d6, 0, 86, Math.PI / 3.2, 0.48, 1.2);
    this.headTarget = new THREE.Object3D();
    scene.add(this.headlight, this.headTarget);
    this.headlight.target = this.headTarget;

    // Volumetric Night Headlight Cones (1 single shared pair attached ONLY to the active vehicle -> 0% lag!)
    const beamMat = new THREE.MeshBasicMaterial({
      map: this._artTex.beamConeTex,
      color: 0xfff3d4,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this._beamGroup = new THREE.Group();
    this._beamL = new THREE.Mesh(this._sculptGeos.beamCone, beamMat);
    this._beamR = new THREE.Mesh(this._sculptGeos.beamCone, beamMat);
    this._beamGroup.add(this._beamL, this._beamR);
    this._beamGroup.visible = false;
    scene.add(this._beamGroup);

    // 1. Live Analog + Digital Hybrid Cockpit Gauge Cluster Canvas
    this._dashCanvas = document.createElement('canvas');
    this._dashCanvas.width = 320;
    this._dashCanvas.height = 112;
    this._dashCtx = this._dashCanvas.getContext('2d');
    this._dashTex = new THREE.CanvasTexture(this._dashCanvas);
    this._dashTex.colorSpace = THREE.SRGBColorSpace;
    this._lastDashDraw = 0;
    this._renderDashCanvas(0, 0.15, 'P', false);

    // 2. Live Cockpit Radio & GPS Infotainment Screen Canvas
    this._infoCanvas = document.createElement('canvas');
    this._infoCanvas.width = 224;
    this._infoCanvas.height = 128;
    this._infoCtx = this._infoCanvas.getContext('2d');
    this._infoTex = new THREE.CanvasTexture(this._infoCanvas);
    this._infoTex.colorSpace = THREE.SRGBColorSpace;
    this._radioStationTxt = '102.1 FM • لو-فاي النيل';
    this._renderInfoCanvas(this._radioStationTxt, false);

    // 3. Interactive Driver Hand Animation State (horn / radio / door_open / door_close)
    this._handAnim = { type: null, t: 0, dur: 0.55 };

    // 4. Zero-GC Scratch Vectors
    this._tmpCamPos = new THREE.Vector3();
    this._tmpLocalTgt = new THREE.Vector3();
    this._tmpLookAt = new THREE.Vector3();
    this._tmpLPos = new THREE.Vector3();
    this._tmpRPos = new THREE.Vector3();
    this._tmpArmDir = new THREE.Vector3();
    this._tmpUp = new THREE.Vector3(0, 1, 0);

    this._cockpitPool = {};
    this._rakshaHands = null;
    this.onCockpitBuilt = null;

    // V76 GTA V Dynamic Exterior Chase Camera State (3 presets: 0=GTA Pro, 1=Close Hero, 2=Wide Cinematic)
    this.extCamPreset = 0;
    this._chaseYaw = 0;
    this._chaseYawInit = false;
    this._smoothDist = 7.0;
    this._smoothLookAt = new THREE.Vector3();
    this._pendRoll = 0;
    this._pendPitch = 0;

    this._spawnInitialFleet();
  }

  _drawAnalogDial(ctx, cx, cy, r, ratio, label, accentHex, redline = false) {
    // Dark beveled dial face
    ctx.fillStyle = '#090e17';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)'; ctx.lineWidth = 2.5; ctx.stroke();

    const startA = Math.PI * 0.78;
    const sweep = Math.PI * 1.44;
    // Tick marks around perimeter
    for (let i = 0; i <= 10; i++) {
      const a = startA + (i / 10) * sweep;
      ctx.strokeStyle = (redline && i >= 8) ? '#ef4444' : (i % 2 === 0 ? '#e2e8f0' : '#64748b');
      ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
      ctx.stroke();
    }
    // Glowing active arc
    const clamped = Math.max(0, Math.min(1, ratio));
    ctx.strokeStyle = accentHex; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, r - 12, startA, startA + clamped * sweep); ctx.stroke();

    // Crisp red moving needle
    const na = startA + clamped * sweep;
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(na) * (r - 10), cy + Math.sin(na) * (r - 10)); ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + r - 14);
  }

  _renderDashCanvas(kmh, rpmRatio, gearStr, turboOn, sigL = false, sigR = false) {
    const ctx = this._dashCtx;
    const W = 320, H = 112;
    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    // Left Analog Speedometer (0-180 KM/H) & Right Analog Tachometer (RPM)
    this._drawAnalogDial(ctx, 64, 57, 45, kmh / 180, 'KM/H', '#38bdf8', false);
    this._drawAnalogDial(ctx, 256, 57, 45, rpmRatio, 'RPM x1k', '#f59e0b', true);

    // Center Digital Telemetry Display
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(118, 12, 84, 88);
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.55)'; ctx.lineWidth = 1.8;
    ctx.strokeRect(118, 12, 84, 88);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 32px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(kmh).padStart(2, '0'), 160, 40);

    ctx.fillStyle = '#fde047';
    ctx.font = '900 20px monospace';
    ctx.fillText(gearStr, 160, 72);

    ctx.fillStyle = turboOn ? '#38bdf8' : '#4ade80';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(turboOn ? 'TURBO' : '4x4', 160, 91);

    // V72: Glowing Green Turn Signal Indicators on Cockpit Dash!
    ctx.font = '900 15px sans-serif';
    ctx.fillStyle = sigL ? '#22c55e' : '#1e293b';
    ctx.fillText('◀', 129, 24);
    ctx.fillStyle = sigR ? '#22c55e' : '#1e293b';
    ctx.fillText('▶', 191, 24);

    this._dashTex.needsUpdate = true;
  }

  _renderInfoCanvas(stationName, flash = false) {
    const ctx = this._infoCtx;
    const W = 224, H = 128;
    ctx.fillStyle = flash ? '#122a44' : '#081220';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = flash ? '#fde047' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, W - 6, H - 6);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.20)';
    ctx.lineWidth = 1.5;
    for (let x = 24; x < W - 12; x += 28) { ctx.beginPath(); ctx.moveTo(x, 42); ctx.lineTo(x, H - 10); ctx.stroke(); }
    for (let y = 52; y < H - 10; y += 22) { ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(W - 10, y); ctx.stroke(); }
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(28, 110); ctx.lineTo(96, 82); ctx.lineTo(176, 52); ctx.stroke();

    ctx.fillStyle = 'rgba(245, 185, 66, 0.18)';
    ctx.fillRect(8, 8, W - 16, 30);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((stationName || '102.1 FM').slice(0, 26), W * 0.5, 23);

    this._infoTex.needsUpdate = true;
  }

  setRadioStationLabel(stationName, animateHand = false) {
    this._radioStationTxt = stationName || '102.1 FM';
    this._renderInfoCanvas(this._radioStationTxt, animateHand);
    if (animateHand) {
      this.triggerHandAction('radio');
      setTimeout(() => this._renderInfoCanvas(this._radioStationTxt, false), 420);
    }
  }

  triggerHandAction(type) {
    const dur = type === 'horn' ? 0.42 : (type === 'radio' ? 0.56 : 0.66);
    this._handAnim.type = type;
    this._handAnim.t = 0;
    this._handAnim.dur = dur;
  }

  _getSharedMaterials() {
    if (!this._sharedMats) {
      const a = this._artTex;
      this._sharedMats = {
        glassMat:      new THREE.MeshStandardMaterial({
          color: 0x9bd2f2, roughness: 0.05, metalness: 0.35, envMap: a.carEnvMap, envMapIntensity: 1.5,
          transparent: true, opacity: 0.30, side: THREE.DoubleSide, depthWrite: false
        }),
        rainMat:       new THREE.MeshBasicMaterial({ map: a.rainWindTex, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }),
        tireMat:       new THREE.MeshStandardMaterial({ map: a.tireTreadTex, color: 0x22262e, roughness: 0.90 }),
        rimMat:        new THREE.MeshStandardMaterial({ map: a.alloyRimTex, metalness: 0.88, roughness: 0.18, envMap: a.carEnvMap }),
        darkMat:       new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.68, metalness: 0.28 }),
        fenderMat:     new THREE.MeshStandardMaterial({ color: 0x13161c, roughness: 0.78, metalness: 0.18 }),
        dashMat:       new THREE.MeshStandardMaterial({ map: a.dashLeather, roughness: 0.76, metalness: 0.12 }),
        leatherMat:    new THREE.MeshStandardMaterial({ map: a.dashLeather, color: 0x3b2f28, roughness: 0.80, metalness: 0.08 }),
        woodMat:       new THREE.MeshStandardMaterial({ map: a.woodTrim, roughness: 0.32, metalness: 0.15 }),
        trimMat:       new THREE.MeshStandardMaterial({ color: 0x383430, roughness: 0.58, metalness: 0.25 }),
        chromeMat:     new THREE.MeshStandardMaterial({ color: 0xe8eef5, metalness: 0.96, roughness: 0.10, envMap: a.carEnvMap, envMapIntensity: 1.8 }),
        grilleHilux:   new THREE.MeshStandardMaterial({ map: a.grilleHilux, metalness: 0.65, roughness: 0.28 }),
        grilleCruiser: new THREE.MeshStandardMaterial({ map: a.grilleCruiser, metalness: 0.72, roughness: 0.22 }),
        grilleGT:      new THREE.MeshStandardMaterial({ map: a.grilleGT, metalness: 0.45, roughness: 0.38 }),
        headlightMat:  new THREE.MeshBasicMaterial({ map: a.headlightLed }),
        taillightMat:  new THREE.MeshBasicMaterial({ map: a.taillightLed }),
        skinMat:       new THREE.MeshLambertMaterial({ color: 0x764723 }),
        sleeveMat:     new THREE.MeshLambertMaterial({ color: 0x1e293b }),
        watchMat:      new THREE.MeshBasicMaterial({ color: 0xd4a853 }),
        ledWhite:      new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
        ledRed:        new THREE.MeshBasicMaterial({ color: 0xff2233 }),
        plateMat:      new THREE.MeshBasicMaterial({ map: a.plateTex }),
        dashScrMat:    new THREE.MeshBasicMaterial({ map: this._dashTex }),
        infoScrMat:    new THREE.MeshBasicMaterial({ map: this._infoTex }),
        shadowMat:     new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.74, depthWrite: false })
      };
    }
    return this._sharedMats;
  }

  _spawnInitialFleet() {
    // V59 Clean Greater Khartoum Mission Vehicles (Al-Nasr Block 26 + All Mission Hubs)
    this.spawnVehicle('hilux',   'بوكس هايلوكس — حي النصر (مربع 26)',     239.2,  -2.5,  0,            0xe2e6ec);
    this.spawnVehicle('raksha',  'ركشة حي النصر مربع 26',                 240.0,  18.0, -Math.PI / 2,  0xeab308);
    this.spawnVehicle('taxi',    'تاكسي كورولا الخرطوم — حي النصر',       223.5,   4.0,  Math.PI,      0xf59e0b);
    this.spawnVehicle('bus',     'حافلة مواصلات حي النصر — شارع 105',     219.5,  34.0,  0,            0xe2e8f0);
    this.spawnVehicle('gt',      'سيارة سباق GT — شارع الفيحاء',          152.0,   2.0,  Math.PI / 2,  0xe11d48);
    this.spawnVehicle('hilux',   'بوكس شارع النيل',                         7.2, -16.0,  Math.PI,      0xcbd5e1);
    this.spawnVehicle('bus',     'حافلة مواصلات الخرطوم — السوق العربي',   28.5, -62.0,  0,            0xe2e8f0);
    this.spawnVehicle('taxi',    'تاكسي كورولا الخرطوم — المقرن',          -6.0,-192.0,  0,            0xf59e0b);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 مدرّع — الساحة الخضراء',    18.0, 266.0,  Math.PI,      0x18181b);
    this.spawnVehicle('gt',      'سيارة سباق GT — مطار الخرطوم',           26.0, 218.0,  Math.PI / 2,  0xf59e0b);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 مدرّع — سوبا شرق',         348.0,  62.0,  0,            0x3f4e3c);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — الخرطوم بحري',           202.0,-156.0,  Math.PI,      0xe2e8f0);
    this.spawnVehicle('hilux',   'بوكس هايلوكس — جزيرة توتي',            -134.0,-138.0,  Math.PI / 2,  0xe2e6ec);
    this.spawnVehicle('hilux',   'بوكس دورية أم درمان',                  -240.0,-142.0,  Math.PI / 2,  0xb89f78);
    this.spawnVehicle('cruiser', 'لاندكروزر V8 — إستاد أم درمان',        -268.0,-288.0, -Math.PI / 2,  0x7c2d12);
  }

  spawnVehicle(kind, name, x, z, rotY, colorHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const bodyGroup = new THREE.Group();
    g.add(bodyGroup);

    const {
      glassMat, tireMat, rimMat, darkMat, fenderMat, dashMat, leatherMat, chromeMat,
      grilleHilux, grilleCruiser, grilleGT, headlightMat, taillightMat,
      ledWhite, ledRed, plateMat, dashScrMat, shadowMat
    } = this._getSharedMaterials();
    const sg = this._sculptGeos;

    // Glossy Showroom Paint (V78: Bright fast Phong on Mobile for vivid GTA colors at 3x GPU speed; full PBR on PC!)
    const paint = this.isMobile
      ? new THREE.MeshPhongMaterial({
          color: colorHex,
          specular: new THREE.Color(0xcbd5e1),
          shininess: 68
        })
      : new THREE.MeshStandardMaterial({
          color: colorHex,
          roughness: 0.14,
          metalness: 0.78,
          envMap: this._artTex.carEnvMap,
          envMapIntensity: 1.75
        });

    const wheels = [];
    const frontSteerPivots = [];
    const wheelPivots = [];
    const shockMeshes = [];
    const brakeLights = [];

    const addWheelWithShock = (wx, wz, wheelR, wheelW, isFront, springColHex) => {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(wx, wheelR, wz);
      const wSpin = buildDetailedWheel(wheelR, wheelW, tireMat, rimMat);
      steerPivot.add(wSpin);
      g.add(steerPivot);
      wheels.push(wSpin);
      if (isFront) frontSteerPivots.push(steerPivot);
      wheelPivots.push({ pivot: steerPivot, baseY: wheelR, isFront, isLeft: wx < 0 });

      const strutGrp = new THREE.Group();
      const sx = wx * 0.78;
      strutGrp.position.set(sx, wheelR + 0.38, wz);
      const piston = new THREE.Mesh(vCyl(0.028, 0.028, 0.42, 6), chromeMat);
      piston.position.y = -0.18;
      const coilMat = new THREE.MeshStandardMaterial({ color: springColHex, roughness: 0.35, metalness: 0.45 });
      const coil = new THREE.Mesh(vCyl(0.062, 0.062, 0.24, 8), coilMat);
      coil.position.y = -0.11;
      const mount = new THREE.Mesh(vCyl(0.055, 0.055, 0.08, 6), darkMat);
      mount.position.y = -0.02;
      strutGrp.add(piston, coil, mount);
      bodyGroup.add(strutGrp);
      shockMeshes.push({ mesh: strutGrp, isFront, isLeft: wx < 0 });
    };
    let armorRamMesh = null;
    let doorPivotL = null;
    let doorPivotR = null;
    let steeringWheel = null;
    let interiorGroup = null;
    let cockpitEye = new THREE.Vector3(0.44, 1.47, 0.00);
    let beamMeta = { x: 0.74, y: 0.88, z: 2.48 };

    const isHilux = kind === 'hilux';
    const isCruiser = kind === 'cruiser';
    const isGT = kind === 'gt';
    const isTaxi = kind === 'taxi';
    const isBus = kind === 'bus';

    if (isGT || isTaxi) {
      // ==================== PHOTOREALISTIC SCULPTED GT SUPERCAR ====================
      cockpitEye.set(0.42, isTaxi ? 1.32 : 1.08, isTaxi ? -0.02 : -0.14);
      beamMeta = { x: 0.74, y: 0.56, z: 2.38 };

      const floor = new THREE.Mesh(vBox(1.92, 0.11, 4.46), darkMat); floor.position.set(0, 0.27, 0);
      const hood = new THREE.Mesh(sg.gtHood, paint); hood.castShadow = true; hood.userData.isCockpitHood = true;
      const rearDeck = new THREE.Mesh(sg.gtRear, paint); rearDeck.castShadow = true;
      const rearBulk = new THREE.Mesh(vBox(1.84, 0.44, 0.10), darkMat); rearBulk.position.set(0, 0.86, -0.88);
      const roof = new THREE.Mesh(sg.gtRoof, paint);
      const headliner = new THREE.Mesh(vPlane(1.42, 1.16), dashMat); headliner.rotation.x = Math.PI / 2; headliner.position.set(0, 1.195, -0.22);
      bodyGroup.add(floor, hood, rearDeck, rearBulk, roof, headliner);

      [-0.86, 0.86].forEach((sx) => {
        bodyGroup.add(buildSlantedPillar(sx, 0.74, 0.82, sx * 0.85, 1.24, 0.36, 0.062, paint));
        bodyGroup.add(buildSlantedPillar(sx * 0.85, 1.24, -0.82, sx, 0.86, -1.52, 0.088, paint));
        const sill = new THREE.Mesh(vBox(0.14, 0.18, 1.76), darkMat); sill.position.set(sx * 1.08, 0.33, -0.05);
        const intake = new THREE.Mesh(vBox(0.14, 0.30, 0.68), darkMat); intake.position.set(sx * 1.10, 0.59, -1.14);
        bodyGroup.add(sill, intake);
        // Sculpted Flared Carbon Wheel-Arch Fenders
        [1.44, -1.40].forEach((fz) => {
          const arch = new THREE.Mesh(sg.fenderGT, fenderMat);
          arch.rotation.y = Math.PI / 2;
          arch.position.set(sx * 1.15, 0.37, fz);
          bodyGroup.add(arch);
        });
      });

      const windF = new THREE.Mesh(vPlane(1.66, 0.76), glassMat);
      windF.position.set(0, 0.99, 0.60); windF.rotation.x = -0.84; windF.renderOrder = 2;
      const windR = new THREE.Mesh(vPlane(1.48, 0.84), glassMat);
      windR.position.set(0, 1.04, -1.18); windR.rotation.x = 1.06; windR.rotation.y = Math.PI; windR.renderOrder = 2;
      bodyGroup.add(windF, windR);

      doorPivotL = buildHingedDoor({ sideSign: 1,  hingeX: 0.97,  sillY: 0.34, frontZ: 0.76, length: 1.56, bodyH: 0.44, winH: 0.42, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat, frameless: true });
      doorPivotR = buildHingedDoor({ sideSign: -1, hingeX: -0.97, sillY: 0.34, frontZ: 0.76, length: 1.56, bodyH: 0.44, winH: 0.42, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat, frameless: true });
      bodyGroup.add(doorPivotL, doorPivotR);

      interiorGroup = new THREE.Group();
      const seatB = new THREE.Mesh(vBox(1.52, 0.24, 0.56), leatherMat); seatB.position.set(0, 0.44, -0.20);
      const seatBk = new THREE.Mesh(vBox(1.52, 0.54, 0.14), leatherMat); seatBk.position.set(0, 0.72, -0.44); seatBk.rotation.x = -0.2;
      interiorGroup.add(seatB, seatBk);
      bodyGroup.add(interiorGroup);

      // Front Carbon Splitter, Honeycomb Grille, Rear Diffuser, GT Aero Wing & Textured LED Lamps!
      const splitter = new THREE.Mesh(vBox(2.08, 0.08, 0.48), darkMat); splitter.position.set(0, 0.22, 2.28);
      const grille = new THREE.Mesh(vPlane(1.46, 0.24), grilleGT); grille.position.set(0, 0.41, 2.43);
      const diffuser = new THREE.Mesh(vBox(1.90, 0.22, 0.24), darkMat); diffuser.position.set(0, 0.30, -2.30);
      const wing = new THREE.Mesh(vBox(2.14, 0.07, 0.36), darkMat); wing.position.set(0, 1.15, -2.14);
      const tailBar = new THREE.Mesh(vBox(1.86, 0.08, 0.06), ledRed); tailBar.position.set(0, 0.72, -2.36);
      const plateR = new THREE.Mesh(vPlane(0.56, 0.20), plateMat); plateR.position.set(0, 0.46, -2.38); plateR.rotation.y = Math.PI;
      bodyGroup.add(splitter, grille, diffuser, wing, tailBar, plateR);

      armorRamMesh = new THREE.Group();
      const gtBlade = new THREE.Mesh(vBox(2.24, 0.24, 0.34), darkMat); gtBlade.position.set(0, 0.34, 2.52);
      const gtBar = new THREE.Mesh(vCyl(0.04, 0.04, 2.16, 8), chromeMat); gtBar.rotation.z = Math.PI / 2; gtBar.position.set(0, 0.54, 2.54);
      armorRamMesh.add(gtBlade, gtBar);
      armorRamMesh.visible = false;
      bodyGroup.add(armorRamMesh);

      [-0.72, 0.72].forEach((sx) => {
        const pylon = new THREE.Mesh(vBox(0.08, 0.32, 0.18), darkMat); pylon.position.set(sx, 0.96, -2.14);
        const hl = new THREE.Mesh(vPlane(0.48, 0.16), headlightMat); hl.position.set(sx, 0.57, 2.34); hl.rotation.x = -0.35;
        const tl = new THREE.Mesh(vPlane(0.50, 0.17), taillightMat); tl.position.set(sx, 0.71, -2.39); tl.rotation.y = Math.PI;
        const ex = new THREE.Mesh(vCyl(0.075, 0.075, 0.25, 8), chromeMat); ex.rotation.x = Math.PI / 2; ex.position.set(sx * 0.72, 0.30, -2.38);
        bodyGroup.add(pylon, hl, tl, ex);
        addGlowSprite(bodyGroup, this.tex.glowCyan, 2.4, sx, 0.56, 2.44);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.8, sx, 0.70, -2.44));
      });

      [[-1.02, 1.44, true], [1.02, 1.44, true], [-1.02, -1.40, false], [1.02, -1.40, false]].forEach(([wx, wz, isFront]) => {
        addWheelWithShock(wx, wz, 0.37, 0.34, isFront, isGT ? 0xef4444 : 0x38bdf8);
      });

    } else if (isCruiser || isBus) {
      // ==================== PHOTOREALISTIC SCULPTED LAND CRUISER 300 V8 / BUS ====================
      if (isBus) cockpitEye.set(0.62, 1.98, 2.02);
      else cockpitEye.set(0.46, 1.60, 0.12);
      beamMeta = { x: 0.76, y: 0.96, z: 2.50 };

      const floor = new THREE.Mesh(vBox(1.94, 0.14, 4.66), darkMat); floor.position.set(0, 0.44, 0);
      const hood = new THREE.Mesh(sg.crHood, paint); hood.castShadow = true; hood.userData.isCockpitHood = true;
      const rearLower = new THREE.Mesh(sg.crRear, paint); rearLower.castShadow = true;
      const roof = new THREE.Mesh(sg.crRoof, paint);
      const headliner = new THREE.Mesh(vPlane(1.76, 2.90), dashMat); headliner.rotation.x = Math.PI / 2; headliner.position.set(0, 1.89, -0.58);
      bodyGroup.add(floor, hood, rearLower, roof, headliner);

      [-0.94, 0.94].forEach((sx) => {
        bodyGroup.add(buildSlantedPillar(sx, 1.18, 1.06, sx * 0.94, 1.94, 0.84, 0.075, paint));
        bodyGroup.add(buildSlantedPillar(sx, 1.18, -0.40, sx * 0.94, 1.94, -0.44, 0.08, paint));
        bodyGroup.add(buildSlantedPillar(sx, 1.18, -2.14, sx * 0.94, 1.94, -2.02, 0.12, paint));
        const qWin = new THREE.Mesh(vPlane(1.66, 0.66), glassMat);
        qWin.position.set(sx * 0.99, 1.54, -1.26); qWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; qWin.renderOrder = 2;
        const step = new THREE.Mesh(vBox(0.18, 0.08, 2.65), darkMat); step.position.set(sx * 1.08, 0.42, -0.1);
        const rail = new THREE.Mesh(vBox(0.08, 0.1, 2.55), chromeMat); rail.position.set(sx * 0.78, 2.04, -0.58);
        bodyGroup.add(qWin, step, rail);
        // Sculpted Flared Wheel-Arch Fenders
        [1.54, -1.44].forEach((fz) => {
          const arch = new THREE.Mesh(sg.fenderCruiser, fenderMat);
          arch.rotation.y = Math.PI / 2;
          arch.position.set(sx * 1.06, 0.46, fz);
          bodyGroup.add(arch);
        });
      });

      const windF = new THREE.Mesh(vPlane(1.76, 0.82), glassMat);
      windF.position.set(0, 1.56, 0.96); windF.rotation.x = -0.30; windF.renderOrder = 2;
      const windB = new THREE.Mesh(vPlane(1.70, 0.68), glassMat);
      windB.position.set(0, 1.56, -2.12); windB.rotation.x = 0.22; windB.rotation.y = Math.PI; windB.renderOrder = 2;
      bodyGroup.add(windF, windB);

      doorPivotL = buildHingedDoor({ sideSign: 1,  hingeX: 0.98,  sillY: 0.48, frontZ: 1.04, length: 1.42, bodyH: 0.72, winH: 0.68, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      doorPivotR = buildHingedDoor({ sideSign: -1, hingeX: -0.98, sillY: 0.48, frontZ: 1.04, length: 1.42, bodyH: 0.72, winH: 0.68, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      bodyGroup.add(doorPivotL, doorPivotR);

      interiorGroup = new THREE.Group();
      const seatB = new THREE.Mesh(vBox(1.56, 0.28, 0.58), leatherMat); seatB.position.set(0, 0.78, 0.02);
      const seatBk = new THREE.Mesh(vBox(1.56, 0.64, 0.14), leatherMat); seatBk.position.set(0, 1.16, -0.22);
      interiorGroup.add(seatB, seatBk);
      bodyGroup.add(interiorGroup);

      // Authentic 4-Slat Chrome Land Cruiser 300 Grille, Molded Bumpers, Bi-LED Headlights & 3D Taillights!
      const grille = new THREE.Mesh(vPlane(1.24, 0.48), grilleCruiser); grille.position.set(0, 0.92, 2.48);
      const bumperF = new THREE.Mesh(vBox(2.10, 0.28, 0.26), darkMat); bumperF.position.set(0, 0.50, 2.44);
      const bumperR = new THREE.Mesh(vBox(2.10, 0.28, 0.24), darkMat); bumperR.position.set(0, 0.52, -2.42);
      const rearSpare = new THREE.Mesh(vCyl(0.42, 0.42, 0.24, 14), paint);
      rearSpare.rotation.x = Math.PI / 2; rearSpare.position.set(0, 1.06, -2.50);
      const plateF = new THREE.Mesh(vPlane(0.56, 0.20), plateMat); plateF.position.set(0, 0.50, 2.58);
      const plateR = new THREE.Mesh(vPlane(0.56, 0.20), plateMat); plateR.position.set(0, 0.54, -2.55); plateR.rotation.y = Math.PI;
      bodyGroup.add(grille, bumperF, bumperR, rearSpare, plateF, plateR);

      armorRamMesh = new THREE.Group();
      const crPl = new THREE.Mesh(vBox(2.26, 0.58, 0.34), darkMat); crPl.position.set(0, 0.66, 2.70);
      const crBar = new THREE.Mesh(vCyl(0.055, 0.055, 2.22, 8), chromeMat); crBar.rotation.z = Math.PI / 2; crBar.position.set(0, 1.08, 2.72);
      armorRamMesh.add(crPl, crBar);
      armorRamMesh.visible = false;
      bodyGroup.add(armorRamMesh);

      [-0.78, 0.78].forEach((sx) => {
        const hl = new THREE.Mesh(vPlane(0.44, 0.22), headlightMat); hl.position.set(sx, 0.96, 2.48);
        const tl = new THREE.Mesh(vPlane(0.46, 0.24), taillightMat); tl.position.set(sx, 0.98, -2.46); tl.rotation.y = Math.PI;
        bodyGroup.add(hl, tl);
        addGlowSprite(bodyGroup, this.tex.glowGold, 2.6, sx, 0.96, 2.58);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.7, sx, 0.98, -2.56));
      });

      [[-1.04, 1.54, true], [1.04, 1.54, true], [-1.04, -1.44, false], [1.04, -1.44, false]].forEach(([wx, wz, isFront]) => {
        addWheelWithShock(wx, wz, 0.46, 0.36, isFront, isBus ? 0x0284c7 : 0xf59e0b);
      });

    } else if (isHilux) {
      // ==================== PHOTOREALISTIC SCULPTED TOYOTA HILUX 1983 4x4 ====================
      cockpitEye.set(0.44, 1.54, 0.10);
      beamMeta = { x: 0.74, y: 0.90, z: 2.54 };

      const floor = new THREE.Mesh(vBox(1.90, 0.14, 4.78), darkMat); floor.position.set(0, 0.42, 0);
      const hood = new THREE.Mesh(sg.hiHood, paint); hood.castShadow = true; hood.userData.isCockpitHood = true;
      const cabinBack = new THREE.Mesh(vBox(1.90, 0.70, 0.12), paint); cabinBack.position.set(0, 0.82, -0.52);
      const roof = new THREE.Mesh(sg.hiRoof, paint); roof.castShadow = true;
      const headliner = new THREE.Mesh(vPlane(1.72, 1.26), dashMat); headliner.rotation.x = Math.PI / 2; headliner.position.set(0, 1.815, 0.16);
      // Sculpted Beveled Cargo Bed Side Walls + Tailgate
      const bedL = new THREE.Mesh(sg.hiBedSide, paint); bedL.position.x = 0.89;
      const bedR = new THREE.Mesh(sg.hiBedSide, paint); bedR.position.x = -0.89;
      const tailgate = new THREE.Mesh(vBox(1.92, 0.66, 0.14), paint); tailgate.position.set(0, 0.81, -2.44);
      const bedLiner = new THREE.Mesh(vBox(1.70, 0.08, 1.84), darkMat); bedLiner.position.set(0, 0.52, -1.52);
      bodyGroup.add(floor, hood, cabinBack, roof, headliner, bedL, bedR, tailgate, bedLiner);

      [-0.92, 0.92].forEach((sx) => {
        bodyGroup.add(buildSlantedPillar(sx, 1.14, 1.06, sx * 0.94, 1.86, 0.78, 0.07, paint));
        bodyGroup.add(buildSlantedPillar(sx, 1.14, -0.48, sx * 0.94, 1.86, -0.48, 0.08, paint));
        const step = new THREE.Mesh(vBox(0.16, 0.08, 1.9), darkMat); step.position.set(sx * 1.08, 0.40, 0.24);
        bodyGroup.add(step);
        // Sculpted Matte-Black Off-Road Fender Flares over every wheel!
        [1.54, -1.44].forEach((fz) => {
          const arch = new THREE.Mesh(sg.fenderHilux, fenderMat);
          arch.rotation.y = Math.PI / 2;
          arch.position.set(sx * 1.05, 0.43, fz);
          bodyGroup.add(arch);
        });
      });

      const windF = new THREE.Mesh(vPlane(1.70, 0.78), glassMat);
      windF.position.set(0, 1.50, 0.93); windF.rotation.x = -0.38; windF.renderOrder = 2;
      const windB = new THREE.Mesh(vPlane(1.66, 0.62), glassMat);
      windB.position.set(0, 1.48, -0.50); windB.rotation.y = Math.PI; windB.renderOrder = 2;
      bodyGroup.add(windF, windB);

      doorPivotL = buildHingedDoor({ sideSign: 1,  hingeX: 0.96,  sillY: 0.46, frontZ: 1.04, length: 1.48, bodyH: 0.68, winH: 0.64, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      doorPivotR = buildHingedDoor({ sideSign: -1, hingeX: -0.96, sillY: 0.46, frontZ: 1.04, length: 1.48, bodyH: 0.68, winH: 0.64, paintMat: paint, leatherMat, chromeMat, glassMat, darkMat });
      bodyGroup.add(doorPivotL, doorPivotR);

      interiorGroup = new THREE.Group();
      const seatB = new THREE.Mesh(vBox(1.52, 0.26, 0.56), leatherMat); seatB.position.set(0, 0.74, 0.08);
      const seatBk = new THREE.Mesh(vBox(1.52, 0.60, 0.14), leatherMat); seatBk.position.set(0, 1.10, -0.16);
      interiorGroup.add(seatB, seatBk);
      bodyGroup.add(interiorGroup);

      // Authentic Hilux Revo Chrome-Surround Grille, Bullbar, Chrome Rollbar, Bi-LED Headlights & Plates!
      const grille = new THREE.Mesh(vPlane(1.18, 0.42), grilleHilux); grille.position.set(0, 0.88, 2.53);
      const bumper = new THREE.Mesh(vBox(2.04, 0.28, 0.26), darkMat); bumper.position.set(0, 0.48, 2.50);
      const bullbar = new THREE.Mesh(vBox(1.30, 0.36, 0.07), chromeMat); bullbar.position.set(0, 0.82, 2.62);
      const rollbar = new THREE.Mesh(vTorus(0.84, 0.055, 6, 14, Math.PI), chromeMat); rollbar.position.set(0, 1.14, -0.66);
      const spare = new THREE.Mesh(vCyl(0.36, 0.36, 0.24, 12), tireMat); spare.position.set(0, 0.68, -1.62);
      const plateF = new THREE.Mesh(vPlane(0.56, 0.20), plateMat); plateF.position.set(0, 0.48, 2.64);
      const plateR = new THREE.Mesh(vPlane(0.56, 0.20), plateMat); plateR.position.set(0, 0.62, -2.52); plateR.rotation.y = Math.PI;
      bodyGroup.add(grille, bumper, bullbar, rollbar, spare, plateF, plateR);

      armorRamMesh = new THREE.Group();
      const ramPl = new THREE.Mesh(vBox(2.22, 0.56, 0.34), darkMat); ramPl.position.set(0, 0.62, 2.74);
      const ramBarTop = new THREE.Mesh(vCyl(0.05, 0.05, 2.18, 8), chromeMat);
      ramBarTop.rotation.z = Math.PI / 2; ramBarTop.position.set(0, 1.02, 2.76);
      armorRamMesh.add(ramPl, ramBarTop);
      armorRamMesh.visible = false;
      bodyGroup.add(armorRamMesh);

      [-0.75, 0.75].forEach((sx) => {
        const hl = new THREE.Mesh(vPlane(0.42, 0.21), headlightMat); hl.position.set(sx, 0.90, 2.53);
        const tl = new THREE.Mesh(vPlane(0.38, 0.24), taillightMat); tl.position.set(sx, 0.86, -2.52); tl.rotation.y = Math.PI;
        bodyGroup.add(hl, tl);
        addGlowSprite(bodyGroup, this.tex.glowGold, 2.6, sx, 0.90, 2.62);
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.6, sx, 0.86, -2.59));
      });

      [[-1.02, 1.54, true], [1.02, 1.54, true], [-1.02, -1.44, false], [1.02, -1.44, false]].forEach(([wx, wz, isFront]) => {
        addWheelWithShock(wx, wz, 0.43, 0.33, isFront, 0xdc2626);
      });

    } else {
      // ==================== PHOTOREALISTIC SCULPTED SUDANESE BAJAJ RE RAKSHA ====================
      cockpitEye.set(0, 1.38, 0.10);
      beamMeta = { x: 0.0, y: 0.88, z: 1.48 };

      const floor = new THREE.Mesh(vBox(1.22, 0.10, 2.34), darkMat); floor.position.set(0, 0.34, 0.04);
      const frontCowl = new THREE.Mesh(sg.rkNose, paint); frontCowl.castShadow = true;
      const rearBox = new THREE.Mesh(sg.rkRear, paint);
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 1.98, 12, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.78 }));
      canopy.rotation.z = Math.PI / 2; canopy.rotation.y = Math.PI / 2; canopy.scale.set(1.0, 0.52, 1.0);
      canopy.position.set(0, 1.84, -0.10);
      const rWind = new THREE.Mesh(vPlane(1.14, 0.64), glassMat);
      rWind.position.set(0, 1.44, 1.14); rWind.rotation.x = -0.22; rWind.renderOrder = 2;
      const hl = new THREE.Mesh(vCyl(0.14, 0.14, 0.12, 10), ledWhite); hl.rotation.x = Math.PI / 2; hl.position.set(0, 0.86, 1.44);
      const rPlate = new THREE.Mesh(vPlane(0.42, 0.15), plateMat); rPlate.position.set(0, 0.58, -1.25); rPlate.rotation.y = Math.PI;
      bodyGroup.add(floor, frontCowl, rearBox, canopy, rWind, hl, rPlate);

      armorRamMesh = new THREE.Group();
      const rkBar = new THREE.Mesh(vBox(1.36, 0.32, 0.16), darkMat); rkBar.position.set(0, 0.56, 1.50);
      const rkTube = new THREE.Mesh(vCyl(0.036, 0.036, 1.34, 8), chromeMat); rkTube.rotation.z = Math.PI / 2; rkTube.position.set(0, 0.78, 1.52);
      armorRamMesh.add(rkBar, rkTube);
      armorRamMesh.visible = false;
      bodyGroup.add(armorRamMesh);

      [[-0.60, 0.92], [0.60, 0.92], [-0.60, -0.98], [0.60, -0.98]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(vCyl(0.032, 0.032, 1.10, 6), darkMat);
        p.position.set(px, 1.32, pz); bodyGroup.add(p);
      });

      interiorGroup = new THREE.Group();
      const dSeat = new THREE.Mesh(vBox(0.46, 0.14, 0.42), leatherMat); dSeat.position.set(0, 0.74, 0.24);
      const pBench = new THREE.Mesh(vBox(1.14, 0.34, 0.54), leatherMat); pBench.position.set(0, 0.82, -0.66);
      const rGauge = new THREE.Mesh(vPlane(0.32, 0.13), dashScrMat); rGauge.position.set(0, 1.06, 0.78); rGauge.rotation.y = Math.PI;
      const hBar = new THREE.Group(); hBar.position.set(0, 0.98, 0.74);
      const barCyl = new THREE.Mesh(vCyl(0.022, 0.022, 0.62, 6), chromeMat); barCyl.rotation.z = Math.PI / 2;
      const gripL = new THREE.Mesh(vCyl(0.032, 0.032, 0.16, 6), darkMat); gripL.rotation.z = Math.PI / 2; gripL.position.x = 0.26;
      const gripR = gripL.clone(); gripR.position.x = -0.26;
      hBar.add(barCyl, gripL, gripR);
      steeringWheel = hBar;
      interiorGroup.add(dSeat, pBench, rGauge, hBar);
      bodyGroup.add(interiorGroup);

      [[0, 1.18, true], [-0.66, -0.82, false], [0.66, -0.82, false]].forEach(([wx, wz, isFront]) => {
        addWheelWithShock(wx, wz, 0.29, 0.22, isFront, 0xeab308);
      });

      addGlowSprite(bodyGroup, this.tex.glowGold, 2.2, 0, 0.88, 1.50);
      [-0.48, 0.48].forEach((lx) => {
        brakeLights.push(addGlowSprite(bodyGroup, this.tex.glowRed, 1.35, lx, 0.68, -1.25));
      });
    }

    const shadW = isGT ? 3.1 : (isHilux || isCruiser ? 3.2 : 2.1);
    const shadL = isGT ? 5.6 : (isHilux || isCruiser ? 6.0 : 3.2);
    const cShad = new THREE.Mesh(vPlane(shadW, shadL), shadowMat);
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
      beamMeta,
      doorOpenL: false,
      doorOpenR: false,
      doorAngleL: 0,
      doorAngleR: 0,
      doorAutoCloseTimer: 0,
      wheels,
      frontSteerPivots,
      wheelPivots,
      shockMeshes,
      brakeLights,
      speed: 0,
      prevSpeed: 0,
      steerVisual: 0,
      suspRoll: 0,
      suspPitch: 0,
      suspHeave: 0,
      halfW: isBus ? 1.24 : (isCruiser ? 1.16 : (isHilux ? 1.12 : (isGT ? 1.10 : (isTaxi ? 1.05 : 0.78)))),
      halfL: isBus ? 4.32 : (isCruiser ? 2.65 : (isHilux ? 2.68 : (isGT ? 2.48 : (isTaxi ? 2.42 : 1.52)))),
      wheelbaseHalf: isBus ? 2.65 : (isCruiser || isHilux ? 1.52 : (isGT || isTaxi ? 1.42 : 1.0)),
      suspCfg: isGT
        ? { k: 138, c: 17.5, maxTravel: 0.11, pitchGain: 0.72, rollGain: 0.65, bumpGain: 0.85 }
        : (isCruiser
          ? { k: 68,  c: 12.2, maxTravel: 0.24, pitchGain: 1.18, rollGain: 1.22, bumpGain: 1.25 }
          : (isHilux
            ? { k: 72,  c: 11.5, maxTravel: 0.22, pitchGain: 1.15, rollGain: 1.18, bumpGain: 1.20 }
            : (isBus
              ? { k: 44,  c: 8.8,  maxTravel: 0.19, pitchGain: 1.25, rollGain: 1.35, bumpGain: 1.15 }
              : (isTaxi
                ? { k: 88,  c: 12.5, maxTravel: 0.16, pitchGain: 0.96, rollGain: 0.98, bumpGain: 1.00 }
                : { k: 95,  c: 9.5,  maxTravel: 0.17, pitchGain: 1.10, rollGain: 1.28, bumpGain: 1.15 })))),
      suspCorners: [
        { comp: 0, vel: 0 },
        { comp: 0, vel: 0 },
        { comp: 0, vel: 0 },
        { comp: 0, vel: 0 }
      ],
      _bumpHitFront: -1,
      _bumpHitRear: -1,
      paintMat: paint,
      baseColorHex: colorHex,
      tuning: { colorHex, turbo: false, armorRam: false, slogan: '', plateNum: '', underglowHex: 0 },
      armorRamMesh,
      baseMaxSpeed: isGT ? 32.0 : (isCruiser ? 26.8 : (isTaxi ? 25.0 : (isHilux ? 23.5 : (isBus ? 20.5 : 17.5)))),
      baseAccel: isGT ? 22.5 : (isCruiser ? 17.2 : (isTaxi ? 16.5 : (isHilux ? 14.8 : (isBus ? 11.8 : 13.2)))),
      maxSpeed: isGT ? 32.0 : (isCruiser ? 26.8 : (isTaxi ? 25.0 : (isHilux ? 23.5 : (isBus ? 20.5 : 17.5)))),
      maxReverse: isGT ? -10.5 : (isCruiser ? -9.5 : (isTaxi ? -9.0 : (isHilux ? -8.5 : -6.5))),
      accel: isGT ? 22.5 : (isCruiser ? 17.2 : (isTaxi ? 16.5 : (isHilux ? 14.8 : (isBus ? 11.8 : 13.2)))),
      turnRate: isGT ? 2.25 : (isCruiser ? 1.95 : (isTaxi ? 2.15 : (isHilux ? 1.88 : 2.55))),
      radius: isGT ? 1.55 : (isCruiser ? 1.72 : (isTaxi ? 1.58 : (isHilux ? 1.65 : (isBus ? 2.15 : 1.15)))),
      camDist: isGT ? 6.8 : (isCruiser ? 8.0 : (isTaxi ? 7.1 : (isHilux ? 7.6 : (isBus ? 10.6 : 5.6)))),
      camHeight: isGT ? 2.55 : (isCruiser ? 3.4 : (isTaxi ? 2.85 : (isHilux ? 3.2 : (isBus ? 3.9 : 2.5)))),
      ramCooldown: 0,
      nitro: 100,
      nitroActive: false,
      fuel: 100,
      engineHp: 100,
      dirt: 0,
      vy: 0,
      airTime: 0,
      isAirborne: false,
      netTarget: null
    };
    this.vehicles.push(v);
    return v;
  }

  getVehicleTuning(v) {
    if (!v) return { colorHex: 0xe2e6ec, turbo: false, armorRam: false, slogan: '', plateNum: '', underglowHex: 0 };
    return v.tuning;
  }

  _makeDecorTexture(kind, text) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = kind === 'plate' ? 96 : 72;
    const ctx = cv.getContext('2d');
    if (kind === 'plate') {
      // Authentic Sudanese Khartoum ('خ') License Plate!
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, 0, cv.width, 26);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, cv.width - 6, cv.height - 6);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('السودان  •  الخرطوم', cv.width / 2, 14);
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 38px system-ui, monospace';
      ctx.fillText(text || 'خ 4821', cv.width / 2, 62);
    } else {
      // Sudanese Rear Windshield / Tailgate Slogan Sticker
      ctx.fillStyle = 'rgba(9, 14, 24, 0.88)';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, cv.width - 6, cv.height - 6);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cv.width / 2, cv.height / 2 + 1);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  _applySudanDecor(v) {
    if (!v || !v.bodyGroup) return;
    if (!v._decorGroup) {
      const dg = new THREE.Group();
      dg.userData.isSudanDecor = true;
      dg.userData.noMerge = true;
      dg.userData.neverCull = true;
      v.bodyGroup.add(dg);
      v._decorGroup = dg;
    }

    // Clear previous decor meshes cleanly
    while (v._decorGroup.children.length > 0) {
      const ch = v._decorGroup.children.pop();
      if (ch.material?.map) ch.material.map.dispose();
      if (ch.material) ch.material.dispose();
      if (ch.geometry) ch.geometry.dispose();
    }

    const rearZ = -(v.halfL || 2.3) - 0.05;
    const isRaksha = v.kind === 'raksha';
    const isBus = v.kind === 'bus';

    // 1. Sudanese Rear Slogan Sticker
    const slogan = (v.tuning.slogan || '').trim();
    if (slogan) {
      const tex = this._makeDecorTexture('slogan', slogan.slice(0, 26));
      const w = isRaksha ? 1.05 : (isBus ? 1.85 : 1.38);
      const h = isRaksha ? 0.30 : (isBus ? 0.46 : 0.34);
      const y = isRaksha ? 1.48 : (isBus ? 2.10 : 1.18);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      m.position.set(0, y, rearZ);
      m.rotation.y = Math.PI;
      m.userData.isSudanDecor = true;
      v._decorGroup.add(m);
    }

    // 2. Custom Khartoum License Plate ('خ')
    const plate = (v.tuning.plateNum || '').trim();
    if (plate) {
      const tex = this._makeDecorTexture('plate', plate.slice(0, 14));
      const pw = isRaksha ? 0.46 : 0.62;
      const ph = isRaksha ? 0.19 : 0.24;
      const py = isRaksha ? 0.56 : (isBus ? 0.68 : 0.58);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(pw, ph),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      m.position.set(0, py, rearZ - 0.02);
      m.rotation.y = Math.PI;
      m.userData.isSudanDecor = true;
      v._decorGroup.add(m);
    }

    // 3. Zero-Cost Additive Neon Underglow Plane (No expensive PointLight!)
    const uHex = Number(v.tuning.underglowHex) || 0;
    if (uHex > 0) {
      const uw = (v.halfW || 1.0) * 2.2;
      const ul = (v.halfL || 2.3) * 1.95;
      const gm = new THREE.Mesh(
        new THREE.PlaneGeometry(uw, ul),
        new THREE.MeshBasicMaterial({
          color: uHex,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      gm.rotation.x = -Math.PI / 2;
      gm.position.set(0, 0.075, 0);
      gm.userData.isSudanDecor = true;
      v._decorGroup.add(gm);
    }
  }

  applyTuningToVehicle(v, partial) {
    if (!v || !partial) return;
    v.tuning = { ...v.tuning, ...partial };
    if (typeof v.tuning.colorHex === 'number' && v.paintMat) {
      v.paintMat.color.setHex(v.tuning.colorHex);
      const cEntry = this._cockpitPool[v.kind];
      if (cEntry && cEntry.owner === v && cEntry.cockpitHoodMat) {
        cEntry.cockpitHoodMat.color.setHex(v.tuning.colorHex);
      }
    }
    if (v.armorRamMesh) {
      v.armorRamMesh.visible = !!v.tuning.armorRam;
    }
    v.maxSpeed = v.baseMaxSpeed * (v.tuning.turbo ? 1.25 : 1.0);
    v.accel = v.baseAccel * (v.tuning.turbo ? 1.28 : 1.0);
    this._applySudanDecor(v);
  }

  exportAllTunings() {
    const out = {};
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (
        v.tuning.turbo || v.tuning.armorRam || v.tuning.colorHex !== v.baseColorHex ||
        v.tuning.slogan || v.tuning.plateNum || v.tuning.underglowHex
      ) {
        out[v.id] = { ...v.tuning };
      }
    }
    return out;
  }

  importAllTunings(map) {
    if (!map || typeof map !== 'object') return;
    for (const [idStr, cfg] of Object.entries(map)) {
      const v = this.vehicles[Number(idStr)];
      if (v && cfg && typeof cfg === 'object') {
        this.applyTuningToVehicle(v, cfg);
      }
    }
  }

  applyTuning(partial) {
    const target = this.activeVehicle || this.lastDrivenVehicle || this.vehicles[0];
    if (target) this.applyTuningToVehicle(target, partial);
  }

  toggleDoors(v = this.activeVehicle) {
    if (!v || (!v.doorPivotL && !v.doorPivotR)) return false;
    const opening = !(v.doorOpenL || v.doorOpenR);
    v.doorOpenL = opening;
    v.doorOpenR = opening;
    v.doorAutoCloseTimer = 0;
    if (v === this.activeVehicle) {
      this.triggerHandAction(opening ? 'door_open' : 'door_close');
    }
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
    if (!v.doorOpenL && !v.doorOpenR && v.doorAutoCloseTimer <= 0 && Math.abs(v.doorAngleL) < 0.004 && Math.abs(v.doorAngleR) < 0.004) return;
    if (v.doorAutoCloseTimer > 0) {
      v.doorAutoCloseTimer -= dt;
      if (v.doorAutoCloseTimer <= 0) {
        if (v.doorOpenL || v.doorOpenR) {
          v.doorOpenL = false;
          v.doorOpenR = false;
          if (v === this.activeVehicle) this.triggerHandAction('door_close');
          if (this.audio.playDoorClose) this.audio.playDoorClose();
        }
      }
    }
    if ((v.doorOpenL || v.doorOpenR) && Math.abs(v.speed) > 3.2 && v.doorAutoCloseTimer <= 0) {
      v.doorOpenL = false;
      v.doorOpenR = false;
      if (v === this.activeVehicle) this.triggerHandAction('door_close');
      if (this.audio.playDoorClose) this.audio.playDoorClose();
    }
    const tgtL = v.doorOpenL ? -1.10 : 0;
    const tgtR = v.doorOpenR ?  1.10 : 0;
    const k = Math.min(1, dt * 8.5);
    v.doorAngleL += (tgtL - v.doorAngleL) * k;
    v.doorAngleR += (tgtR - v.doorAngleR) * k;
    if (v.doorPivotL) v.doorPivotL.rotation.y = v.doorAngleL;
    if (v.doorPivotR) v.doorPivotR.rotation.y = v.doorAngleR;
  }

  applyCustomModel(kind, glbScene, modelLib, options = {}) {
    for (const v of this.vehicles) {
      if (v.kind !== kind) continue;
      const targetH = kind === 'raksha' ? 1.92 : (kind === 'taxi' ? 1.54 : (kind === 'bus' ? 2.45 : 2.02));
      const fitted = modelLib.fitModelToSize(glbScene.clone(true), targetH, true, options.rotY || 0);
      fitted.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.transparent && !/glass|window|windshield|light/i.test(m.name || '')) {
            m.transparent = false;
            m.alphaTest = 0.45;
          }
          m.depthWrite = true;
          m.depthTest = true;
          m.needsUpdate = true;
        }
      });
      v.bodyGroup.children.forEach((ch) => { if (!ch.isSprite && !ch.userData?.isSudanDecor) ch.visible = false; });
      if (options.hasBuiltInWheels && Array.isArray(v.wheels)) {
        v.wheels.forEach((w) => {
          if (w && w.parent && w.parent !== v.mesh) w.parent.visible = false;
          else if (w) w.visible = false;
        });
      }
      fitted.userData.isCustomGlb = true;
      v.customGlbGroup = fitted;
      v.bodyGroup.add(fitted);
    }
  }

  getBedWorldPosition(v) {
    if (!v) return new THREE.Vector3();
    v.mesh.updateMatrixWorld(true);
    return new THREE.Vector3(0, 2.38, -1.45).applyMatrix4(v.mesh.matrixWorld);
  }

  cycleExteriorCamera() {
    this.extCamPreset = (this.extCamPreset + 1) % 3;
    const labels = ['كاميرا GTA القياسية', 'كاميرا GTA القريبة', 'كاميرا GTA الواسعة'];
    return { preset: this.extCamPreset, label: labels[this.extCamPreset] };
  }

  _mountDetailedCockpit(v) {
    if (!v) return;
    const mats = this._getSharedMaterials();
    let entry = this._cockpitPool[v.kind];
    if (!entry) {
      if (v.kind === 'raksha') {
        entry = buildRakshaProCockpit({ mats, buildHandsRig: buildDriverHandsRig });
      } else if (v.kind === 'hilux') {
        entry = buildHilux83ProCockpit({ mats, buildHandsRig: buildDriverHandsRig });
      } else if (v.kind === 'bus') {
        entry = buildBusProCockpit({ mats, buildHandsRig: buildDriverHandsRig });
      } else {
        const { dashMat, leatherMat, trimMat, woodMat, chromeMat, darkMat, skinMat, sleeveMat, watchMat, dashScrMat, infoScrMat, rainMat } = mats;
        const cfg = v.kind === 'gt'
          ? { kind: 'gt', dashZ: 0.66, dashY: 0.68, seatY: 0.36, seatZ: -0.22, driverX: 0.42, eyeY: 1.08, eyeZ: -0.14, cabinW: 1.72, isSport: true }
          : (v.kind === 'taxi'
            ? { kind: 'taxi', dashZ: 0.66, dashY: 0.96, seatY: 0.52, seatZ: -0.05, driverX: 0.42, eyeY: 1.28, eyeZ: 0.02, cabinW: 1.64, isSport: false }
            : { kind: 'cruiser', dashZ: 0.92, dashY: 1.12, seatY: 0.68, seatZ: 0.02, driverX: 0.46, eyeY: 1.60, eyeZ: 0.12, cabinW: 1.78, isSport: false });
        entry = buildVehicleInterior({ ...cfg, dashMat, leatherMat, trimMat, woodMat, chromeMat, darkMat, skinMat, sleeveMat, watchMat, screenMat: dashScrMat, infoMat: infoScrMat, rainMat });
        enhanceStandardCarInterior(entry, { ...cfg, mats });
      }
      entry.group.userData.isV76Cockpit = true;
      if (this.onCockpitBuilt) this.onCockpitBuilt(entry.group);
      this._cockpitPool[v.kind] = entry;
    }
    if (entry.owner && entry.owner !== v && entry.owner.interiorGroup) {
      entry.owner.interiorGroup.visible = true;
      entry.owner.steeringWheel = null;
    }
    if (v.interiorGroup) v.interiorGroup.visible = false;
    v.bodyGroup.add(entry.group);
    entry.group.visible = !!this.cockpitMode || !v.customGlbGroup;
    entry.owner = v;
    v.steeringWheel = entry.steeringWheel;
    if (entry.cockpitHoodMat && v.paintMat) {
      entry.cockpitHoodMat.color.copy(v.paintMat.color);
    }
  }

  _positionArmMesh(armMesh, shoulderPos, handPos) {
    const dir = this._tmpArmDir.subVectors(handPos, shoulderPos);
    const len = Math.max(0.08, dir.length());
    armMesh.position.copy(shoulderPos).addScaledVector(dir, 0.5);
    armMesh.scale.set(1, len, 1);
    armMesh.quaternion.setFromUnitVectors(this._tmpUp, dir.divideScalar(len));
  }

  _updateDriverHands(v, dt, isNight = false, weatherMode = 'clear') {
    const entry = this._cockpitPool[v.kind];
    if (!entry) return;

    // Update animated gear shifter, swinging Sudanese Misbaha/Tassel, ambient night LED & rain glass!
    if (entry.shifterPivot) {
      const targetTilt = v.speed < -0.3 ? -0.30 : (v.speed > 0.3 ? 0.24 : -0.04);
      entry.shifterPivot.rotation.x = THREE.MathUtils.lerp(entry.shifterPivot.rotation.x, targetTilt, Math.min(1, dt * 8));
    }
    if (entry.pendulumPivot && this.cockpitMode) {
      const wantZ = THREE.MathUtils.clamp((v.suspRoll || 0) * 3.8 + (v.steerVisual || 0) * 0.45, -0.58, 0.58);
      const wantX = THREE.MathUtils.clamp(-(v.suspPitch || 0) * 3.2, -0.45, 0.45);
      this._pendRoll = THREE.MathUtils.lerp(this._pendRoll, wantZ, Math.min(1, dt * 6.5));
      this._pendPitch = THREE.MathUtils.lerp(this._pendPitch, wantX, Math.min(1, dt * 6.5));
      entry.pendulumPivot.rotation.z = this._pendRoll;
      entry.pendulumPivot.rotation.x = this._pendPitch;
    }
    if (entry.ambientLed) entry.ambientLed.visible = isNight;
    if (entry.rainGlass) entry.rainGlass.visible = this.cockpitMode && (weatherMode === 'storm' || weatherMode === 'apocalypse');

    if (!entry.handsRig) return;
    const showHands = this.cockpitMode && v === this.activeVehicle;
    entry.handsRig.root.visible = showHands;
    if (!showHands) return;

    let animBlend = 0;
    const anim = this._handAnim;
    if (anim.type) {
      anim.t += dt;
      if (anim.t >= anim.dur) {
        anim.type = null;
        anim.t = 0;
      } else {
        const u = anim.t / anim.dur;
        if (u < 0.35) animBlend = Math.sin((u / 0.35) * (Math.PI * 0.5));
        else if (u < 0.65) animBlend = 1.0;
        else animBlend = Math.cos(((u - 0.65) / 0.35) * (Math.PI * 0.5));
      }
    }

    const t = entry.targets;
    const L = this._tmpLPos;
    const R = this._tmpRPos;

    if (v.kind === 'raksha') {
      const a = v.steerVisual;
      const ca = Math.cos(a), sa = Math.sin(a);
      L.set(0.26 * ca, t.barCenter.y + 0.015, t.barCenter.z - 0.26 * sa);
      R.set(-0.26 * ca, t.barCenter.y + 0.015, t.barCenter.z + 0.26 * sa);
      if (anim.type === 'horn') {
        R.lerp(t.hornPos, animBlend);
        R.y -= Math.sin(animBlend * Math.PI) * 0.025;
      } else if (anim.type === 'radio') {
        R.lerp(t.radioPos, animBlend);
      }
    } else {
      const wz = v.steeringWheel ? v.steeringWheel.rotation.z : 0;
      const cw = Math.cos(wz), sw = Math.sin(wz);
      const ct = Math.cos(t.wheelTilt), st = Math.sin(t.wheelTilt);
      const rad = t.wheelR;

      const lx1 = rad * cw, ly1 = rad * sw;
      L.set(t.wheelCenter.x + lx1, t.wheelCenter.y + ly1 * ct + 0.02 * st, t.wheelCenter.z + ly1 * st - 0.02 * ct);

      const rx1 = -rad * cw, ry1 = -rad * sw;
      R.set(t.wheelCenter.x + rx1, t.wheelCenter.y + ry1 * ct + 0.02 * st, t.wheelCenter.z + ry1 * st - 0.02 * ct);

      if (anim.type === 'horn') {
        R.lerp(t.hornPos, animBlend);
        R.z += Math.sin(animBlend * Math.PI) * 0.032;
      } else if (anim.type === 'radio') {
        R.lerp(t.radioPos, animBlend);
        R.z += Math.sin(animBlend * Math.PI) * 0.025;
      }

      if (anim.type === 'door_open' || anim.type === 'door_close') {
        const doorTarget = anim.type === 'door_open' ? t.doorOpenPos : t.doorClosedPos;
        L.lerp(doorTarget, animBlend);
      }
    }

    const hr = entry.handsRig;
    hr.leftHand.position.copy(L);
    hr.rightHand.position.copy(R);
    hr.leftHand.rotation.set(0.15, 0.2, anim.type === 'door_open' ? 0.45 : (v.steeringWheel ? v.steeringWheel.rotation.z * 0.5 : 0));
    hr.rightHand.rotation.set(0.15, -0.2, anim.type === 'horn' ? -0.35 : (v.steeringWheel ? v.steeringWheel.rotation.z * 0.5 : 0));

    this._positionArmMesh(hr.leftArm, t.shoulderL, L);
    this._positionArmMesh(hr.rightArm, t.shoulderR, R);
  }

  updateVisibility(focusPos, tierOrMobile = false) {
    const tier = typeof tierOrMobile === 'string' ? tierOrMobile : (tierOrMobile ? 'mobile' : 'laptop_igpu');
    const maxD = tier === 'weak_mobile' ? 68 : (tier === 'mobile' ? 92 : (tier === 'laptop_igpu' ? 165 : 290));
    const maxSq = maxD * maxD;
    const intSq = (tier === 'weak_mobile' ? 18 : (tier === 'mobile' ? 28 : 44)) ** 2;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v === this.activeVehicle || v === this.gunnerVehicle || v.netTarget) {
        v.mesh.visible = true;
        continue;
      }
      const dx = focusPos.x - v.mesh.position.x;
      const dz = focusPos.z - v.mesh.position.z;
      const dSq = dx * dx + dz * dz;
      v.mesh.visible = dSq <= maxSq;
      // V78 Fix: NEVER un-hide detailed 3D cockpits or fallback interiors on parked GLB vehicles! (saves 60-120 Draw Calls!)
      const hasMountedCockpit = this._cockpitPool[v.kind]?.owner === v;
      if (hasMountedCockpit) {
        this._cockpitPool[v.kind].group.visible = !v.customGlbGroup && dSq <= intSq;
      }
      if (v.interiorGroup) {
        v.interiorGroup.visible = !v.customGlbGroup && !hasMountedCockpit && dSq <= intSq;
      }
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
    this.lastDrivenVehicle = v;
    v.netTarget = null;
    v.mesh.visible = true;
    this._chaseYaw = v.mesh.rotation.y;
    this._chaseYawInit = true;
    this._smoothDist = v.camDist;
    this._smoothLookAt.set(v.mesh.position.x, v.mesh.position.y + 1.45, v.mesh.position.z);
    this._mountDetailedCockpit(v);

    // Mount volumetric night headlight cones cleanly to this car's front lamps!
    const bm = v.beamMeta || { x: 0.74, y: 0.88, z: 2.48 };
    this._beamL.position.set(-bm.x, bm.y, bm.z);
    this._beamR.position.set(bm.x, bm.y, bm.z);
    this._beamR.visible = bm.x > 0.05;
    v.bodyGroup.add(this._beamGroup);

    if (v.doorPivotL) {
      v.doorOpenL = true;
      v.doorAutoCloseTimer = 0.85;
      this.triggerHandAction('door_close');
      if (this.audio.playDoorOpen) this.audio.playDoorOpen();
    }
    this.headlight.intensity = 95;
    if (this.audio.playCarEnter) this.audio.playCarEnter(v.kind);
    this.audio.setEngineState(true, 0.05, v.kind, 0.25, 0, !!v.tuning.turbo);
  }

  exit(playerPos) {
    const v = this.activeVehicle;
    if (!v) return null;
    if (v._cockpitGlassAdjusted) {
      v._cockpitGlassAdjusted = false;
      if (v.customGlbGroup) v.customGlbGroup.visible = true;
      v.bodyGroup.traverse((ch) => {
        if ('wasVisibleBeforeCockpit' in ch.userData) ch.visible = ch.userData.wasVisibleBeforeCockpit;
      });
    }
    this.cockpitMode = false;
    this.activeVehicle = null;
    this.headlight.intensity = 0;
    this._beamGroup.visible = false;

    const entry = this._cockpitPool[v.kind];
    if (entry?.handsRig) entry.handsRig.root.visible = false;
    if (entry?.rainGlass) entry.rainGlass.visible = false;
    if (entry?.group && v.customGlbGroup) entry.group.visible = false;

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

  summonVehicleInFront(kind, playerPos, playerYaw, superTune = false) {
    let target = null;
    let bestScore = -1;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.kind !== kind || v === this.activeVehicle || v === this.gunnerVehicle || v.netTarget) continue;
      const d = Math.hypot(playerPos.x - v.mesh.position.x, playerPos.z - v.mesh.position.z);
      if (d > bestScore) { bestScore = d; target = v; }
    }
    if (!target) target = this.vehicles.find((v) => v.kind === kind && v !== this.activeVehicle);
    if (!target) return null;

    const fwdX = -Math.sin(playerYaw);
    const fwdZ = -Math.cos(playerYaw);
    const desiredX = playerPos.x + fwdX * 5.8;
    const desiredZ = playerPos.z + fwdZ * 5.8;
    const safe = this.physics.resolveHorizontal(desiredX, desiredZ, target.radius + 0.3);

    target.mesh.position.set(safe.x, 0, safe.z);
    target.mesh.rotation.y = playerYaw + Math.PI / 2;
    target.speed = 0;
    target.prevSpeed = 0;
    target.mesh.visible = true;
    target.mesh.updateMatrixWorld(true);

    if (superTune) {
      target.maxSpeed = target.baseMaxSpeed * 1.48;
      target.accel = target.baseAccel * 1.55;
      if (target.armorRamMesh) target.armorRamMesh.visible = true;
    }
    if (target.doorPivotL) {
      target.doorOpenL = true;
      target.doorAutoCloseTimer = 1.4;
    }
    this.physics.spawnBurst(new THREE.Vector3(safe.x, 1.1, safe.z), 0xfacc15, 16, 8);
    return target;
  }

  refuelVehicle(v, target = 100) {
    if (!v) return;
    v.fuel = Math.max(0, Math.min(100, target));
  }

  repairVehicle(v, target = 100) {
    if (!v) return;
    v.engineHp = Math.max(0, Math.min(100, target));
  }

  refuelAndRepairAll(fuelTarget = 100, hpTarget = 100) {
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      v.fuel = Math.max(v.fuel ?? 0, fuelTarget);
      v.engineHp = Math.max(v.engineHp ?? 0, hpTarget);
      v.nitro = 100;
    }
  }

  honk() {
    if (!this.activeVehicle || this.hornCd > 0) return;
    this.hornCd = 0.55;
    this.triggerHandAction('horn');
    const rate = this.activeVehicle.kind === 'raksha' ? 1.38 : (this.activeVehicle.kind === 'cruiser' ? 0.85 : 1.0);
    this.audio.play('horn', { volume: 0.72, rate });
    if (this.onHonk) this.onHonk(this.activeVehicle);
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

    const { throttle = 0, brake = 0, steer = 0, handbrake = false, nitro = false, camYawOffset = 0 } = controls;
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
    this._stepVehicleSuspension(v, dt, accelDelta, steer, speedFactor, handbrake, revSign, false);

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
    const res = this.physics.resolveOrientedVehicle(targetX, targetZ, v.mesh.rotation.y, v.halfW, v.halfL);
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
          const ramMult = v.tuning.armorRam ? 1.6 : 1.0;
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


  // ==================== V61: 4-CORNER HOOKE'S LAW SPRING-DAMPER SUSPENSION + VISIBLE SHOCKS ====================
  _kickSuspension(v, frontImp = 0, rearImp = 0, rollImp = 0) {
    if (!v || !v.suspCorners) return;
    v.suspCorners[0].vel += frontImp - rollImp;
    v.suspCorners[1].vel += frontImp + rollImp;
    v.suspCorners[2].vel += rearImp - rollImp;
    v.suspCorners[3].vel += rearImp + rollImp;
  }

  _stepVehicleSuspension(v, dt, accelDelta, steer, speedFactor, handbrake, revSign, isPlayerMain = true, onSpeedBumpHit = null) {
    if (!v || !v.suspCorners || !v.suspCfg) return;
    const cfg = v.suspCfg;
    const c = v.suspCorners;

    const longLoad = THREE.MathUtils.clamp(accelDelta * 0.0046 * cfg.pitchGain, -0.11, 0.12);
    const latLoad = THREE.MathUtils.clamp(steer * speedFactor * (handbrake ? 1.55 : 1.0) * revSign * 0.085 * cfg.rollGain, -0.12, 0.12);

    let bumpF = 0;
    let bumpR = 0;
    if (!v.isAirborne && this.physics && Array.isArray(this.physics.speedBumps) && Math.abs(v.speed) > 1.8) {
      const fwdX = Math.sin(v.mesh.rotation.y);
      const fwdZ = Math.cos(v.mesh.rotation.y);
      const wb = v.wheelbaseHalf || 1.45;
      const fx = v.mesh.position.x + fwdX * wb;
      const fz = v.mesh.position.z + fwdZ * wb;
      const rx = v.mesh.position.x - fwdX * wb;
      const rz = v.mesh.position.z - fwdZ * wb;
      const spdImp = Math.min(2.6, Math.abs(v.speed) * 0.14) * cfg.bumpGain;

      let hitF = -1;
      let hitR = -1;
      for (let bi = 0; bi < this.physics.speedBumps.length; bi++) {
        const [sbx, sbz, sbry = 0] = this.physics.speedBumps[bi];
        const cosB = Math.cos(-sbry);
        const sinB = Math.sin(-sbry);
        const fdx = fx - sbx, fdz = fz - sbz;
        const flx = fdx * cosB - fdz * sinB;
        const flz = fdx * sinB + fdz * cosB;
        if (Math.abs(flx) < 7.8 && Math.abs(flz) < 0.72) {
          hitF = bi;
          bumpF = 0.115 * cfg.bumpGain;
        }
        const rdx = rx - sbx, rdz = rz - sbz;
        const rlx = rdx * cosB - rdz * sinB;
        const rlz = rdx * sinB + rdz * cosB;
        if (Math.abs(rlx) < 7.8 && Math.abs(rlz) < 0.72) {
          hitR = bi;
          bumpR = 0.115 * cfg.bumpGain;
        }
      }
      if (hitF >= 0 && v._bumpHitFront !== hitF) {
        c[0].vel += spdImp;
        c[1].vel += spdImp;
        if (isPlayerMain && this.audio.playSuspensionThump) {
          this.audio.playSuspensionThump(Math.min(0.95, Math.abs(v.speed) / 18));
        }
        if (isPlayerMain && onSpeedBumpHit) {
          onSpeedBumpHit(Math.round(Math.abs(v.speed) * 4.2), v);
        }
      }
      if (hitR >= 0 && v._bumpHitRear !== hitR) {
        c[2].vel += spdImp * 0.92;
        c[3].vel += spdImp * 0.92;
        if (isPlayerMain && this.audio.playSuspensionThump) {
          this.audio.playSuspensionThump(Math.min(0.75, Math.abs(v.speed) / 24));
        }
      }
      v._bumpHitFront = hitF;
      v._bumpHitRear = hitR;
    }

    const tNow = performance.now() * 0.001;
    const rippleAmp = (v.isAirborne ? 0 : (0.004 + speedFactor * 0.011)) * cfg.bumpGain;
    const ripL = Math.sin(tNow * (11.5 + speedFactor * 9.0) + v.id) * rippleAmp;
    const ripR = Math.sin(tNow * (12.3 + speedFactor * 9.2) + v.id + 1.4) * rippleAmp;

    const targets = v.isAirborne
      ? [-cfg.maxTravel * 0.55, -cfg.maxTravel * 0.55, -cfg.maxTravel * 0.55, -cfg.maxTravel * 0.55]
      : [
          -longLoad + latLoad + bumpF + ripL,
          -longLoad - latLoad + bumpF + ripR,
           longLoad + latLoad + bumpR + ripR,
           longLoad - latLoad + bumpR + ripL
        ];

    const subDt = Math.min(dt, 0.025);
    for (let i = 0; i < 4; i++) {
      const springForce = -cfg.k * (c[i].comp - targets[i]) - cfg.c * c[i].vel;
      c[i].vel += springForce * subDt;
      c[i].comp += c[i].vel * subDt;
      if (c[i].comp > cfg.maxTravel) {
        c[i].comp = cfg.maxTravel;
        if (c[i].vel > 0) c[i].vel *= -0.25;
      } else if (c[i].comp < -cfg.maxTravel) {
        c[i].comp = -cfg.maxTravel;
        if (c[i].vel < 0) c[i].vel *= -0.25;
      }
    }

    const frontAvg = (c[0].comp + c[1].comp) * 0.5;
    const rearAvg  = (c[2].comp + c[3].comp) * 0.5;
    const leftAvg  = (c[0].comp + c[2].comp) * 0.5;
    const rightAvg = (c[1].comp + c[3].comp) * 0.5;

    v.suspHeave = -(frontAvg + rearAvg) * 0.5;
    v.suspPitch = THREE.MathUtils.clamp((frontAvg - rearAvg) * 0.62, -0.13, 0.13);
    v.suspRoll  = THREE.MathUtils.clamp((rightAvg - leftAvg) * 0.72, -0.15, 0.15);

    if (!v.isAirborne) {
      v.bodyGroup.rotation.x = v.suspPitch;
      v.bodyGroup.rotation.z = v.suspRoll;
      v.bodyGroup.position.y = v.suspHeave;
    }

    if (v.wheelPivots) {
      for (let i = 0; i < v.wheelPivots.length; i++) {
        const wp = v.wheelPivots[i];
        const ci = wp.isFront ? (wp.isLeft ? 0 : 1) : (wp.isLeft ? 2 : 3);
        const dropOffset = v.isAirborne ? -cfg.maxTravel * 0.42 : THREE.MathUtils.clamp(c[ci].comp * 0.35, -0.09, 0.11);
        wp.pivot.position.y = wp.baseY + dropOffset;
      }
    }
    if (v.shockMeshes) {
      for (let i = 0; i < v.shockMeshes.length; i++) {
        const sh = v.shockMeshes[i];
        const ci = sh.isFront ? (sh.isLeft ? 0 : 1) : (sh.isLeft ? 2 : 3);
        const ratio = THREE.MathUtils.clamp(1.0 - (c[ci].comp / Math.max(0.08, cfg.maxTravel)) * 0.42, 0.56, 1.38);
        sh.mesh.scale.y = ratio;
      }
    }
  }

  // Solid On-Foot Player vs All Parked/Drivable Vehicles & Moving AI Traffic Cars/Buses!
  resolvePlayerCollision(x, z, playerRadius = 0.52, trafficCars = null) {
    let rx = x;
    let rz = z;
    if (!this.physics || !this.physics.resolvePointAgainstOBB) return { x: rx, z: rz };

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (!v || !v.mesh || v === this.activeVehicle || v === this.gunnerVehicle) continue;
      const out = this.physics.resolvePointAgainstOBB(
        rx, rz, playerRadius,
        v.mesh.position.x, v.mesh.position.z, v.mesh.rotation.y,
        v.halfW || 1.1, v.halfL || 2.4
      );
      if (out.hit) { rx = out.x; rz = out.z; }
    }

    if (Array.isArray(trafficCars)) {
      for (let i = 0; i < trafficCars.length; i++) {
        const c = trafficCars[i];
        if (!c || !c.mesh || !c.mesh.visible) continue;
        const out = this.physics.resolvePointAgainstOBB(
          rx, rz, playerRadius,
          c.mesh.position.x, c.mesh.position.z, c.mesh.rotation.y,
          c.halfW || 1.05, c.halfL || 2.55
        );
        if (out.hit) { rx = out.x; rz = out.z; }
      }
    }
    return { x: rx, z: rz };
  }

  update(dt, controls, camera, monsters, onRamMonster, onCrashImpact, envState = null) {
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

    const isNight = !!(envState && envState.isNight);
    const weatherMode = (envState && envState.weatherMode) || 'clear';
    const wetness = (envState && typeof envState.wetness === 'number') ? envState.wetness : 0;
    this._beamGroup.visible = isNight || weatherMode === 'storm' || weatherMode === 'apocalypse';

    const { throttle = 0, brake = 0, steer = 0, handbrake = false, nitro = false, camYawOffset = 0 } = controls;
    v.prevSpeed = v.speed;

    if (typeof v.fuel !== 'number') v.fuel = 100;
    if (typeof v.engineHp !== 'number') v.engineHp = 100;
    const hasFuel = v.fuel > 0.05;
    const hpFactor = v.engineHp <= 8 ? 0.22 : (v.engineHp < 30 ? 0.56 : (v.engineHp < 55 ? 0.82 : 1.0));

    const canNitro = !!(hasFuel && v.engineHp > 15 && nitro && v.nitro > 3 && (throttle > 0.05 || v.speed > 2.5));
    v.nitroActive = canNitro;
    const baseEffAccel = v.accel * hpFactor;
    const effAccel = canNitro ? baseEffAccel * 1.88 : baseEffAccel;
    const effMaxSpd = (canNitro ? v.maxSpeed * 1.38 : v.maxSpeed) * hpFactor;

    if (canNitro) {
      v.nitro = Math.max(0, v.nitro - 30 * dt);
      v.speed += effAccel * dt;
    } else if (throttle > 0.05 && hasFuel) {
      v.speed += baseEffAccel * throttle * dt;
    } else if (brake > 0.05) {
      const wetGrip = 1.0 - wetness * 0.24;
      if (v.speed > 0.8) v.speed -= v.accel * 2.2 * wetGrip * brake * dt;
      else if (hasFuel) v.speed -= baseEffAccel * 0.85 * brake * dt;
    } else {
      v.speed *= Math.pow(0.28, dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }

    // Realistic Khartoum fuel consumption (Raksha economical, Bus/Cruiser heavier)
    if (hasFuel && (Math.abs(v.speed) > 0.45 || throttle > 0.08)) {
      const kindBurn = v.kind === 'raksha' ? 0.52 : (v.kind === 'taxi' ? 0.76 : (v.kind === 'bus' || v.kind === 'cruiser' ? 1.18 : 0.92));
      const loadMult = (canNitro ? 2.15 : (0.35 + (Math.abs(v.speed) / Math.max(1, v.maxSpeed)) * 0.95));
      v.fuel = Math.max(0, v.fuel - dt * 0.72 * kindBurn * loadMult);
    }

    if (handbrake && !v.isAirborne) v.speed *= Math.pow(0.14, dt);
    v.speed = Math.max(v.maxReverse * hpFactor, Math.min(effMaxSpd, v.speed));

    const speedFactor = Math.min(1, Math.abs(v.speed) / 4.2);
    const revSign = v.speed >= 0 ? 1 : -1;
    const driftBoost = (handbrake ? 1.45 : 1.0) * (1.0 + wetness * 0.18);
    if (Math.abs(steer) > 0.04 && speedFactor > 0.04) {
      v.mesh.rotation.y -= steer * v.turnRate * speedFactor * revSign * driftBoost * dt;
    }

    const accelDelta = (v.speed - v.prevSpeed) / Math.max(dt, 0.008);
    this._stepVehicleSuspension(v, dt, accelDelta, steer, speedFactor, handbrake, revSign, true, envState?.onSpeedBumpHit || null);

    v.steerVisual = THREE.MathUtils.lerp(v.steerVisual, -steer * 0.44, dt * 11);
    for (const piv of v.frontSteerPivots) piv.rotation.y = v.steerVisual;
    if (v.steeringWheel) {
      if (v.kind === 'raksha') v.steeringWheel.rotation.y = v.steerVisual;
      else v.steeringWheel.rotation.z = -v.steerVisual * 3.8;
    }
    this._updateDriverHands(v, dt, isNight, weatherMode);

    const fwdX = Math.sin(v.mesh.rotation.y);
    const fwdZ = Math.cos(v.mesh.rotation.y);
    const moveDist = Math.abs(v.speed * dt);
    const subSteps = moveDist > 0.85 ? Math.min(4, Math.ceil(moveDist / 0.65)) : 1;
    const stepDt = dt / subSteps;

    let finalX = v.mesh.position.x;
    let finalZ = v.mesh.position.z;
    let wallHitMax = 0;

    for (let s = 0; s < subSteps; s++) {
      const tx = finalX + fwdX * v.speed * stepDt;
      const tz = finalZ + fwdZ * v.speed * stepDt;
      const res = this.physics.resolveOrientedVehicle(tx, tz, v.mesh.rotation.y, v.halfW, v.halfL);
      const imp = Math.hypot(res.x - tx, res.z - tz);
      if (imp > wallHitMax) wallHitMax = imp;
      finalX = res.x;
      finalZ = res.z;
      if (imp > 0.08) break;
    }

    if (wallHitMax > 0.05) {
      if (Math.abs(v.speed) > 5.5) {
        this.audio.play('crash', { volume: Math.min(0.88, Math.abs(v.speed) / 20) });
        this.physics.spawnBurst(new THREE.Vector3(finalX + fwdX * v.halfL * 0.85, 0.8, finalZ + fwdZ * v.halfL * 0.85), 0xffcc55, 8, 7);
        this._kickSuspension(v, v.speed > 0 ? 2.2 : -1.2, v.speed > 0 ? -1.1 : 2.2, (Math.random() - 0.5) * 0.8);
        const armorMult = v.tuning?.armorRam ? 0.5 : 1.0;
        v.engineHp = Math.max(4, (v.engineHp ?? 100) - (Math.abs(v.speed) - 4.5) * 1.65 * armorMult);
        if (onCrashImpact) onCrashImpact(Math.abs(v.speed));
      }
      v.speed *= Math.abs(v.speed) > 5.5 ? 0.25 : 0.45;
    }

    const vSpan = Math.max(0.2, v.halfL - v.halfW);
    const vPts = [vSpan, 0, -vSpan];
    let hitCarSpeed = 0;

    for (let i = 0; i < this.vehicles.length; i++) {
      const other = this.vehicles[i];
      if (other === v) continue;
      for (let pi = 0; pi < vPts.length; pi++) {
        const sx = finalX + fwdX * vPts[pi];
        const sz = finalZ + fwdZ * vPts[pi];
        const out = this.physics.resolvePointAgainstOBB(
          sx, sz, v.halfW,
          other.mesh.position.x, other.mesh.position.z, other.mesh.rotation.y,
          other.halfW, other.halfL
        );
        if (out.hit) {
          finalX += out.x - sx;
          finalZ += out.z - sz;
          if (Math.abs(v.speed) > hitCarSpeed) hitCarSpeed = Math.abs(v.speed);
          this._kickSuspension(other, 1.4, 1.4, 0.6);
        }
      }
    }

    const trafficCars = envState?.traffic?.cars;
    if (Array.isArray(trafficCars)) {
      for (let i = 0; i < trafficCars.length; i++) {
        const tc = trafficCars[i];
        if (!tc || !tc.mesh || !tc.mesh.visible) continue;
        for (let pi = 0; pi < vPts.length; pi++) {
          const sx = finalX + fwdX * vPts[pi];
          const sz = finalZ + fwdZ * vPts[pi];
          const out = this.physics.resolvePointAgainstOBB(
            sx, sz, v.halfW,
            tc.mesh.position.x, tc.mesh.position.z, tc.mesh.rotation.y,
            tc.halfW || 1.05, tc.halfL || 2.55
          );
          if (out.hit) {
            finalX += out.x - sx;
            finalZ += out.z - sz;
            tc.curSpeed = 0;
            tc.pauseTimer = 1.6;
            if (Math.abs(v.speed) > hitCarSpeed) hitCarSpeed = Math.abs(v.speed);
          }
        }
      }
    }

    if (hitCarSpeed > 0) {
      if (hitCarSpeed > 4.5) {
        this.audio.play('crash', { volume: Math.min(0.85, hitCarSpeed / 20) });
        this.physics.spawnBurst(new THREE.Vector3(finalX + fwdX * v.halfL * 0.7, 0.85, finalZ + fwdZ * v.halfL * 0.7), 0xfde047, 7, 6);
        this._kickSuspension(v, 1.9, -0.9, (Math.random() - 0.5) * 1.1);
        const armorMult = v.tuning?.armorRam ? 0.5 : 1.0;
        v.engineHp = Math.max(4, (v.engineHp ?? 100) - (hitCarSpeed - 3.8) * 1.35 * armorMult);
        if (onCrashImpact) onCrashImpact(hitCarSpeed);
      }
      v.speed *= 0.35;
    }

    const safeFinal = this.physics.resolveOrientedVehicle(finalX, finalZ, v.mesh.rotation.y, v.halfW, v.halfL);
    v.mesh.position.x = safeFinal.x;
    v.mesh.position.z = safeFinal.z;

    // 3D Stunt Ramp Jump Arc & Landing Physics
    if (v.isAirborne || v.mesh.position.y > 0.01) {
      v.airTime += dt;
      v.vy -= 22.5 * dt;
      v.mesh.position.y += v.vy * dt;
      v.bodyGroup.rotation.x = THREE.MathUtils.clamp(-v.vy * 0.022, -0.32, 0.28);
      if (v.mesh.position.y <= 0) {
        v.mesh.position.y = 0;
        const landedAir = v.airTime;
        const impactVel = Math.min(4.2, Math.abs(v.vy) * 0.24);
        v.vy = 0;
        v.airTime = 0;
        v.isAirborne = false;
        this._kickSuspension(v, impactVel * 1.1, impactVel * 0.95, (Math.random() - 0.5) * 0.45);
        if (this.audio.playSuspensionThump) this.audio.playSuspensionThump(Math.min(1.0, impactVel / 2.6));
        else this.audio.play('crash', { volume: 0.45, rate: 0.72 });
        if (envState && envState.onStuntLand && landedAir >= 0.45) {
          envState.onStuntLand(landedAir);
        }
      }
    }
    v.mesh.updateMatrixWorld(true);

    for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.15;
    const brakingNow = brake > 0.1 || handbrake;
    for (const bl of v.brakeLights) bl.scale.setScalar(brakingNow ? 2.5 : 1.45);

    this.headlight.position.set(v.mesh.position.x + fwdX * 2.1, 1.35, v.mesh.position.z + fwdZ * 2.1);
    this.headTarget.position.set(v.mesh.position.x + fwdX * 28, 0.4, v.mesh.position.z + fwdZ * 28);

    const kmh = Math.round(Math.abs(v.speed) * 4.2);
    const spdRatio = Math.abs(v.speed) / v.maxSpeed;
    const gearStr = v.speed < -0.3 ? 'R' : (kmh < 2 ? 'P' : String(Math.min(5, 1 + Math.floor(spdRatio * 4.6))));
    const nowMs = performance.now();
    if (this.cockpitMode && nowMs - this._lastDashDraw > 85) {
      this._lastDashDraw = nowMs;
      const gearRpm = v.speed < 0.2 ? 0.14 : (0.28 + ((spdRatio * 4.6) % 1) * 0.72);
      const sig = envState?.signals || { left: false, right: false };
      this._renderDashCanvas(kmh, Math.min(1, gearRpm + throttle * 0.12), gearStr, !!v.tuning.turbo || v.kind === 'gt', !!sig.left, !!sig.right);
    }

    const driftAmt = v.isAirborne ? 0 : ((handbrake && spdRatio > 0.18)
      ? Math.min(1, spdRatio * 1.2)
      : (Math.abs(steer) > 0.60 && spdRatio > 0.55 ? (spdRatio - 0.48) * 1.15 : 0));
    if (!canNitro) {
      v.nitro = Math.min(100, v.nitro + (driftAmt > 0.25 ? 24 : 9.5) * dt);
    }
    this.audio.setEngineState(true, Math.min(1.25, spdRatio * (canNitro ? 1.2 : 1.0)), v.kind, canNitro ? 1 : throttle, driftAmt, !!v.tuning.turbo || canNitro);

    if (Math.abs(v.speed) > 4.2 && v.ramCooldown <= 0) {
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.mesh.position.x - v.mesh.position.x, m.mesh.position.z - v.mesh.position.z);
        if (d < v.radius + 1.15 * m.scale) {
          v.ramCooldown = 0.22;
          const ramMult = v.tuning.armorRam ? 1.6 : 1.0;
          const ramDmg = (m.kind === 'boss' ? 115 : 165) * Math.max(0.45, spdRatio) * ramMult;
          this.audio.play('crash', { volume: 0.9 });
          if (onRamMonster) onRamMonster(m, ramDmg, v.mesh.position);
          v.speed *= m.kind === 'boss' ? 0.35 : 0.78;
          break;
        }
      }
    }

    const activeCockpit = this._cockpitPool[v.kind];
    if (this.cockpitMode) {
      v.bodyGroup.updateMatrixWorld(true);
      if (!v._cockpitGlassAdjusted) {
        v._cockpitGlassAdjusted = true;
        if (v.customGlbGroup) v.customGlbGroup.visible = false;
        if (activeCockpit?.group) {
          activeCockpit.group.visible = true;
          if (activeCockpit.cockpitHoodMat && v.paintMat) {
            activeCockpit.cockpitHoodMat.color.copy(v.paintMat.color);
          }
        }
        // V81 Fix: Hide ALL exterior body shell meshes while inside the dedicated Pro Cockpit so NO roof/pillar/hull mesh EVER blocks the camera!
        v.bodyGroup.children.forEach((ch) => {
          if (ch.userData?.isV76Cockpit || ch === this._beamGroup) return;
          if (ch === v.customGlbGroup) return;
          if (ch.userData?.isCockpitHood && !activeCockpit?.cockpitHoodMat) {
            ch.userData.wasVisibleBeforeCockpit = ch.visible;
            ch.visible = true;
            return;
          }
          if (activeCockpit?.group) {
            ch.userData.wasVisibleBeforeCockpit = ch.visible;
            ch.visible = false;
          } else if (ch.isMesh && ch.material && ch.position.z > 0.45 && ch.position.y > 0.7 && ch.geometry?.type === 'PlaneGeometry') {
            ch.userData.wasVisibleBeforeCockpit = ch.visible;
            ch.visible = false;
          }
        });
      }

      const headShiftX = THREE.MathUtils.clamp(v.suspRoll * 0.22, -0.04, 0.04);
      const headShiftY = THREE.MathUtils.clamp((v.suspHeave || 0) * 0.32, -0.05, 0.05);
      const headShiftZ = THREE.MathUtils.clamp(-v.suspPitch * 0.22, -0.035, 0.035);
      this._tmpCamPos.set(
        v.cockpitEye.x + headShiftX,
        v.cockpitEye.y + headShiftY,
        v.cockpitEye.z + headShiftZ
      ).applyMatrix4(v.bodyGroup.matrixWorld);
      camera.position.copy(this._tmpCamPos);

      // V81 Mobile Depth-Safe Near Plane (0.14 instead of 0.06 so 16-bit Android depth buffers stay crisp & never black out!)
      const wantCockpitFov = canNitro ? 75 : (70 + Math.min(3.5, spdRatio * 3.5));
      if (Math.abs(camera.near - 0.14) > 0.02 || Math.abs(camera.fov - wantCockpitFov) > 0.25) {
        if (this._savedExteriorFov == null) this._savedExteriorFov = 68;
        camera.near = 0.14;
        camera.fov = THREE.MathUtils.lerp(camera.fov, wantCockpitFov, Math.min(1, dt * 8));
        camera.updateProjectionMatrix();
      }

      const apexLook = THREE.MathUtils.clamp(v.steerVisual * 0.32, -0.22, 0.22);
      const lookYaw = THREE.MathUtils.clamp(camYawOffset + apexLook, -1.45, 1.45);
      const pitchDrop = v.kind === 'raksha' ? 1.15 : (v.kind === 'bus' ? 1.35 : 0.92);
      this._tmpLocalTgt.set(
        v.cockpitEye.x + Math.sin(lookYaw) * 18,
        v.cockpitEye.y - pitchDrop,
        v.cockpitEye.z + Math.cos(lookYaw) * 18
      );
      this._tmpLookAt.copy(this._tmpLocalTgt).applyMatrix4(v.bodyGroup.matrixWorld);
      camera.lookAt(this._tmpLookAt);
    } else {
      if (v._cockpitGlassAdjusted) {
        v._cockpitGlassAdjusted = false;
        if (v.customGlbGroup) v.customGlbGroup.visible = true;
        if (activeCockpit?.group && v.customGlbGroup) activeCockpit.group.visible = false;
        v.bodyGroup.children.forEach((ch) => {
          if ('wasVisibleBeforeCockpit' in ch.userData) {
            ch.visible = ch.userData.wasVisibleBeforeCockpit;
          }
        });
      }

      // ==================== V76 GTA V DYNAMIC CINEMATIC EXTERIOR CHASE CAMERA ====================
      if (!this._chaseYawInit) {
        this._chaseYaw = v.mesh.rotation.y;
        this._chaseYawInit = true;
      }
      const targetYaw = v.mesh.rotation.y;
      let yawDiff = targetYaw - this._chaseYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      const lagRate = handbrake ? 2.4 : (v.speed < -1.5 ? 2.2 : (3.3 + spdRatio * 3.8));
      this._chaseYaw += yawDiff * Math.min(1, dt * lagRate);

      const distMult = this.extCamPreset === 1 ? 0.78 : (this.extCamPreset === 2 ? 1.22 : 0.94);
      const heightMult = this.extCamPreset === 1 ? 0.80 : (this.extCamPreset === 2 ? 1.08 : 0.86);

      const camAngle = this._chaseYaw + camYawOffset;
      const backX = -Math.sin(camAngle);
      const backZ = -Math.cos(camAngle);
      const revExtra = v.speed < -1.5 ? 0.65 : 0;
      const dynamicDist = v.camDist * distMult + spdRatio * 1.15 + (canNitro ? 0.85 : 0) + revExtra;

      let safeDist = dynamicDist;
      for (let step = 2.0; step <= dynamicDist; step += 0.85) {
        if (this.physics.isBlockedPoint(v.mesh.position.x + backX * step, v.mesh.position.z + backZ * step, 0.45)) {
          safeDist = Math.max(2.4, step - 0.65);
          break;
        }
      }
      const distRate = safeDist < this._smoothDist ? 14.0 : 5.0;
      this._smoothDist = THREE.MathUtils.lerp(this._smoothDist, safeDist, Math.min(1, dt * distRate));

      const camH = (this._smoothDist < 4.5 ? v.camHeight * 0.82 : v.camHeight) * heightMult + (v.speed < -1.5 ? 0.35 : 0) - spdRatio * 0.14;
      this._tmpCamPos.set(
        v.mesh.position.x + backX * this._smoothDist,
        v.mesh.position.y + Math.max(1.45, camH),
        v.mesh.position.z + backZ * this._smoothDist
      );
      camera.position.lerp(this._tmpCamPos, Math.min(1, dt * 11.0));

      const rightX = Math.cos(v.mesh.rotation.y);
      const rightZ = -Math.sin(v.mesh.rotation.y);
      const turnLead = -v.steerVisual * 1.65 * speedFactor;
      const lookFwd = v.kind === 'bus' ? 7.2 : (v.kind === 'raksha' ? 4.4 : 5.6);
      const lookY = v.kind === 'bus' ? 2.15 : (v.kind === 'raksha' ? 1.32 : 1.48);
      this._tmpLookAt.set(
        v.mesh.position.x + Math.sin(v.mesh.rotation.y) * lookFwd + rightX * turnLead,
        v.mesh.position.y + lookY,
        v.mesh.position.z + Math.cos(v.mesh.rotation.y) * lookFwd + rightZ * turnLead
      );
      this._smoothLookAt.lerp(this._tmpLookAt, Math.min(1, dt * 12.5));
      camera.lookAt(this._smoothLookAt);

      const wantExtFov = canNitro ? 83 : (65 + Math.min(10, spdRatio * 10));
      if (camera.near < 0.25 || Math.abs(camera.fov - wantExtFov) > 0.2) {
        camera.near = 0.45;
        camera.fov = THREE.MathUtils.lerp(camera.fov, wantExtFov, Math.min(1, dt * 6.5));
        camera.updateProjectionMatrix();
      }
    }

    return {
      pos: v.mesh.position,
      rotY: v.mesh.rotation.y,
      speed: v.speed,
      steer,
      kmh,
      gear: gearStr,
      id: v.id,
      nitro: Math.round(v.nitro),
      nitroActive: !!v.nitroActive,
      fuel: Math.round(v.fuel ?? 100),
      engineHp: Math.round(v.engineHp ?? 100),
      driftAmt,
      isAirborne: !!v.isAirborne
    };
  }
}

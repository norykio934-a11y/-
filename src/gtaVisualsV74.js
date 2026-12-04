import * as THREE from 'three';

// ==================== V74: GTA V VISUAL & ATMOSPHERE OVERHAUL (ZERO-LAG EDITION) ====================
// Adds ONLY 7 InstancedMesh draw calls for the ENTIRE city -> massive GTA visual jump at 0 FPS loss!
// 1. 3D Raised Curbs & Concrete Sidewalks along Khartoum's Major Boulevards
// 2. 42 Khartoum Royal Corniche Palm Trees (Nile St, Burj Al-Fateh, Al-Nasr, Manshiya, Airport, Green Sq)
// 3. Rooftop Architectural Parapets/Tanks + Nightlife Glowing Neon Facade Strips on 28 City Buildings
// 4. Crisp Zebra Crosswalks at Key Intersections
// 5. Golden GTA Sun Lens-Flare Halo Sprite
// 6. GTA V District Arrival Nameplate + Floating Cash Ticker + High-Speed Nitro Vignette

const BLDG_PLOTS = [
  [256, -84, 22, 18, 4.2], [256, -48, 22, 16, 7.2],
  [256,  84, 22, 18, 4.2], [256, 108, 22, 16, 7.2],
  [200, -52, 20, 16, 4.2], [200, -82, 20, 16, 7.2],
  [200,  58, 18, 16, 4.2], [256, -106, 20, 16, 4.5],
  [164,  34, 22, 14, 7.5], [142,  34, 16, 14, 4.5],
  [18,  -68, 11, 14, 11.0], [50,  -68, 12, 14, 13.5],
  [18, -104, 11, 14, 10.5], [50, -104, 12, 14, 14.0],
  [18,  -14, 11, 14, 12.0], [50,  -14, 12, 14, 16.0],
  [-34, 152, 18, 16, 7.5], [-86, 152, 18, 16, 7.5],
  [-34, 196, 18, 16, 7.5], [-86, 196, 18, 16, 7.5],
  [170, -268, 20, 18, 8.0], [234, -268, 20, 18, 8.0],
  [170, -312, 20, 18, 7.2], [234, -312, 20, 18, 9.0],
  [-286, -214, 18, 16, 4.2], [-324, -214, 18, 16, 4.2],
  [-286, -356, 18, 16, 4.2], [-324, -356, 18, 16, 4.2]
];

export class GtaVisualsV74 {
  constructor(scene, { tex, physics, weather, camera, isWeakMobile = false }) {
    this.scene = scene;
    this.tex = tex;
    this.physics = physics;
    this.weather = weather;
    this.camera = camera;
    this.isWeakMobile = !!isWeakMobile;

    this.root = new THREE.Group();
    this.root.name = 'KhartoumGtaVisualsV74';
    this.root.userData.noMerge = true;
    this.root.userData.neverCull = true;
    this.root.userData.isDynamicEntity = true;
    this.scene.add(this.root);

    this._neonInst = null;
    this._sunFlare = null;
    this._lastDistrict = '';
    this._districtTimer = 0;
    this._districtCheckAcc = 0;
    this._lastNightState = null;

    this._injectStyles();
    this._buildHudOverlays();
    this._buildCurbsAndSidewalks();
    this._buildZebraCrosswalks();
    this._buildRoyalPalms();
    this._buildRooftopsAndNightNeon();
    this._buildSunLensFlare();
  }

  _injectStyles() {
    document.getElementById('v74-gta-styles')?.remove();
    const st = document.createElement('style');
    st.id = 'v74-gta-styles';
    st.textContent = `
      /* GTA V District Arrival Nameplate */
      #v74-district-banner {
        position: fixed;
        bottom: max(84px, calc(env(safe-area-inset-bottom) + 74px));
        right: max(18px, env(safe-area-inset-right));
        z-index: 44;
        pointer-events: none;
        direction: rtl;
        text-align: right;
        opacity: 0;
        transform: translateX(26px);
        transition: opacity 0.45s cubic-bezier(.22,1,.36,1), transform 0.45s cubic-bezier(.22,1,.36,1);
      }
      #v74-district-banner.show {
        opacity: 1;
        transform: translateX(0);
      }
      .v74-dist-main {
        font-size: clamp(1.1rem, 2.6vw, 1.65rem);
        font-weight: 900;
        color: #f8fafc;
        text-shadow: 0 3px 16px rgba(0, 0, 0, 0.95), 0 0 2px rgba(0, 0, 0, 0.95);
        letter-spacing: 0.3px;
        line-height: 1.2;
      }
      .v74-dist-sub {
        display: inline-block;
        margin-top: 3px;
        padding: 2px 10px;
        border-radius: 4px;
        background: rgba(15, 23, 42, 0.78);
        border-right: 3px solid #f59e0b;
        color: #fde047;
        font-size: 0.74rem;
        font-weight: 800;
      }

      /* GTA V Floating Cash Ticker (+CP / -CP) */
      #v74-cash-pop-wrap {
        position: fixed;
        top: max(54px, calc(env(safe-area-inset-top) + 46px));
        right: max(18px, env(safe-area-inset-right));
        z-index: 46;
        pointer-events: none;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 3px;
        direction: ltr;
      }
      .v74-cash-pop {
        font-family: 'Cairo', system-ui, monospace;
        font-size: 0.95rem;
        font-weight: 900;
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.95);
        animation: v74CashFloat 1.55s ease-out forwards;
      }
      .v74-cash-pop.plus { color: #4ade80; }
      .v74-cash-pop.minus { color: #f87171; }
      @keyframes v74CashFloat {
        0%   { opacity: 0; transform: translateY(8px) scale(0.92); }
        16%  { opacity: 1; transform: translateY(0) scale(1.06); }
        75%  { opacity: 1; transform: translateY(-10px) scale(1.0); }
        100% { opacity: 0; transform: translateY(-20px) scale(0.96); }
      }

      /* High-Speed GTA Driving & Nitro Edge Vignette (Zero GPU Shader Cost!) */
      #v74-speed-fx {
        position: fixed;
        inset: 0;
        z-index: 11;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.2s ease-out;
        background: radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 56%, rgba(56,189,248,0.16) 84%, rgba(2,6,23,0.48) 100%);
      }
      #v74-speed-fx.nitro {
        background: radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 50%, rgba(250,204,21,0.18) 80%, rgba(56,189,248,0.34) 100%);
      }

      /* Crisp GTA Minimap & HUD Contrast Polish */
      #minimap-wrap {
        border: 2px solid rgba(250, 204, 21, 0.58) !important;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.62) !important;
      }
    `;
    document.head.appendChild(st);
  }

  _buildHudOverlays() {
    document.getElementById('v74-district-banner')?.remove();
    document.getElementById('v74-cash-pop-wrap')?.remove();
    document.getElementById('v74-speed-fx')?.remove();

    const db = document.createElement('div');
    db.id = 'v74-district-banner';
    db.innerHTML = `<div class="v74-dist-main" id="v74-dist-main"></div><div class="v74-dist-sub" id="v74-dist-sub">الخرطوم الكبرى • السودان</div>`;
    document.body.appendChild(db);
    this._distEl = db;
    this._distMain = db.querySelector('#v74-dist-main');
    this._distSub = db.querySelector('#v74-dist-sub');

    const cp = document.createElement('div');
    cp.id = 'v74-cash-pop-wrap';
    document.body.appendChild(cp);
    this._cashPopWrap = cp;

    const sp = document.createElement('div');
    sp.id = 'v74-speed-fx';
    document.body.appendChild(sp);
    this._speedFxEl = sp;
  }

  // ==================== 1. 3D RAISED CURBS & CONCRETE SIDEWALKS (2 DRAW CALLS TOTAL!) ====================
  _buildCurbsAndSidewalks() {
    const curbSegs = []; // { x, z, len, rotY }
    const walkSegs = []; // { x, z, len, w, rotY }

    // Helper: add raised curb + concrete sidewalk along a N-S road segment (road spans [x-8..x+8])
    const addNS = (roadX, z0, z1, side = 0, walkW = 3.2) => {
      const len = Math.abs(z1 - z0);
      if (len < 6) return;
      const cz = (z0 + z1) * 0.5;
      const sides = side === 0 ? [-1, 1] : [side];
      for (const s of sides) {
        curbSegs.push({ x: roadX + s * 8.35, z: cz, len, rotY: 0 });
        walkSegs.push({ x: roadX + s * (8.55 + walkW * 0.5), z: cz, len, w: walkW, rotY: 0 });
      }
    };

    // Helper: add raised curb + sidewalk along an E-W road segment (road spans [z-8..z+8])
    const addEW = (roadZ, x0, x1, side = 0, walkW = 3.0) => {
      const len = Math.abs(x1 - x0);
      if (len < 6) return;
      const cx = (x0 + x1) * 0.5;
      const sides = side === 0 ? [-1, 1] : [side];
      for (const s of sides) {
        curbSegs.push({ x: cx, z: roadZ + s * 8.35, len, rotY: Math.PI / 2 });
        walkSegs.push({ x: cx, z: roadZ + s * (8.55 + walkW * 0.5), len, w: walkW, rotY: Math.PI / 2 });
      }
    };

    // A) Share'a 105 (Al-Nasr Block 26 / Souq 6 / Um Dom — leaving clean driveways at junctions, Bashair, Car Wash & Safe House!)
    addNS(228, -104, -76, 0);
    addNS(228, -56,  -34, 0);
    addNS(228, -22,   -2, -1); // West side by Mosque
    addNS(228, -22,   -4,  1); // East side north of Safe House
    addNS(228,  20,   30,  1); // East side south of Safe House
    addNS(228,  42,   50,  0);
    addNS(228,  66,   72, -1); // North of Bashair forecourt
    addNS(228, 100,  120, -1); // South of Bashair forecourt
    addNS(228,  66,  120,  1); // East side Um Dom

    // B) Share'a Al-Fayhaa & Manshiya Approaches (z = 9)
    addEW(9, 144, 218, 0);
    addEW(9,  12,  56, 0);

    // C) Nile Street Corniche & Africa Street (x = 0 — leaving clean gaps at Tuti Bridge, Nile Fuel Station, Manshiya, Uni, Airport!)
    addNS(0, -196, -162, 0, 3.6);
    addNS(0, -138,  -50, 0, 3.6);
    addNS(0,  -22,   -2, 0, 3.6);
    addNS(0,   20,   52, 0, 3.6);
    addNS(0,   72,  194, 0, 3.6);
    addNS(0,  218,  232, 0, 3.6);

    // D) Souq Al-Arabi Commercial Street (x = 34, road width 12 -> half = 6)
    for (const [z0, z1] of [[-152, -124], [-112, -52], [-24, -14]]) {
      const len = Math.abs(z1 - z0);
      const cz = (z0 + z1) * 0.5;
      curbSegs.push({ x: 27.6, z: cz, len, rotY: 0 });
      curbSegs.push({ x: 40.4, z: cz, len, rotY: 0 });
      walkSegs.push({ x: 25.8, z: cz, len, w: 3.0, rotY: 0 });
      walkSegs.push({ x: 42.2, z: cz, len, w: 3.0, rotY: 0 });
    }

    // E) Bahri Maouna Ave (x = 202) & Omdurman North Arterial (x = -254)
    addNS(202, -370, -256, 0);
    addNS(202, -224, -124, 0);
    addNS(-254, -370, -260, 0);
    addNS(-254, -228, -164, 0);

    // F) Airport Blvd (z = 206, road width 20 -> half = 10)
    for (const [x0, x1] of [[54, 152]]) {
      const len = Math.abs(x1 - x0);
      const cx = (x0 + x1) * 0.5;
      curbSegs.push({ x: cx, z: 195.6, len, rotY: Math.PI / 2 });
      curbSegs.push({ x: cx, z: 216.4, len, rotY: Math.PI / 2 });
    }

    const dummy = new THREE.Object3D();

    // Build InstancedMesh #1: Striped Khartoum Curbs
    const curbMat = new THREE.MeshLambertMaterial({
      map: this.tex?.curbAlbedo || null,
      color: 0xece8df
    });
    const curbInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.19, 1.0), curbMat, curbSegs.length);
    for (let i = 0; i < curbSegs.length; i++) {
      const c = curbSegs[i];
      dummy.position.set(c.x, 0.095, c.z);
      dummy.rotation.set(0, c.rotY, 0);
      dummy.scale.set(1, 1, c.len);
      dummy.updateMatrix();
      curbInst.setMatrixAt(i, dummy.matrix);
    }
    curbInst.instanceMatrix.needsUpdate = true;
    curbInst.userData.noMerge = true;
    curbInst.userData.neverCull = true;

    // Build InstancedMesh #2: Crisp Concrete Sidewalks
    const walkMat = new THREE.MeshLambertMaterial({
      map: this.tex?.courtyardTile || null,
      color: 0xd4cfc6,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const walkInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 0.13, 1.0), walkMat, walkSegs.length);
    for (let i = 0; i < walkSegs.length; i++) {
      const w = walkSegs[i];
      dummy.position.set(w.x, 0.065, w.z);
      dummy.rotation.set(0, w.rotY, 0);
      dummy.scale.set(w.w, 1, w.len);
      dummy.updateMatrix();
      walkInst.setMatrixAt(i, dummy.matrix);
    }
    walkInst.instanceMatrix.needsUpdate = true;
    walkInst.userData.noMerge = true;
    walkInst.userData.neverCull = true;

    this.root.add(curbInst, walkInst);
  }

  // ==================== 2. ZEBRA CROSSWALKS AT INTERSECTIONS (1 DRAW CALL TOTAL!) ====================
  _buildZebraCrosswalks() {
    const crossings = [
      { x: 0,    z: 19,   rotY: 0 },      // Nile St / Manshiya
      { x: 0,    z: -1,   rotY: 0 },      // Nile St / Manshiya North
      { x: 228,  z: 19,   rotY: 0 },      // Share'a 105 / Al-Fayhaa South
      { x: 228,  z: -1,   rotY: 0 },      // Share'a 105 / Al-Fayhaa North
      { x: 34,   z: -86,  rotY: 0 },      // Souq Al-Arabi Center
      { x: 0,    z: 194,  rotY: 0 },      // Africa St / Airport Blvd
      { x: 202,  z: -124, rotY: 0 },      // Bahri Entrance
      { x: -254, z: -162, rotY: 0 }       // Old Omdurman Junction
    ];

    const stripesPerCross = 6;
    const total = crossings.length * stripesPerCross;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 3.2), mat, total);
    const dummy = new THREE.Object3D();
    let idx = 0;

    for (let c = 0; c < crossings.length; c++) {
      const cr = crossings[c];
      for (let s = 0; s < stripesPerCross; s++) {
        const off = (s - (stripesPerCross - 1) * 0.5) * 2.15;
        dummy.position.set(cr.x + off, 0.118, cr.z);
        dummy.rotation.set(-Math.PI / 2, 0, cr.rotY);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.userData.noMerge = true;
    inst.userData.neverCull = true;
    this.root.add(inst);
  }

  // ==================== 3. KHARTOUM ROYAL CORNICHE PALM TREES (2 DRAW CALLS TOTAL!) ====================
  _buildRoyalPalms() {
    const palms = [
      // Nile Street Corniche & Burj Al-Fateh (Iconic GTA Vice City / Nile Look!)
      [-11.8, -190], [11.8, -190], [-11.8, -168], [11.8, -168],
      [-11.8, -126], [11.8, -126], [-11.8, -94],  [11.8, -94],
      [-11.8, -58],  [11.8, -58],  [-11.8, -18],  [11.8, -18],
      [-11.8,  26],  [11.8,  26],  [-11.8,  84],  [11.8,  84],
      [-11.8, 152],  [11.8, 152],  [-11.8, 184],  [11.8, 184],
      // Al-Mugran Burj Plaza
      [-12, -238], [-50, -238], [-12, -264], [-50, -264],
      // Al-Nasr Block 26 & Manshiya Approach
      [216.8, -92], [239.2, -92], [216.8, -42], [239.2, -42],
      [216.8,  46], [239.2,  46], [216.8, 108], [239.2, 108],
      [158, 20.5],  [192, 20.5],  [26, 20.5],   [48, 20.5],
      // Green Square, Airport, Bahri & Omdurman
      [-22, 272], [22, 272], [68, 193], [112, 193],
      [190.5, -200], [213.5, -200], [-242.5, -195], [-265.5, -195]
    ];

    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.34, 8.6, 6);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x7c5c3e });
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palms.length);

    // 2-tier lush starburst palm crown using 1 single InstancedMesh (3 instances per palm = 1 draw call!)
    const frondGeo = new THREE.ConeGeometry(3.2, 1.35, 7);
    const frondMat = new THREE.MeshLambertMaterial({ color: 0x227a34 });
    const crownInst = new THREE.InstancedMesh(frondGeo, frondMat, palms.length * 2);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < palms.length; i++) {
      const [px, pz] = palms[i];
      const hScale = 0.86 + ((i * 37) % 30) * 0.012;
      const leanX = (((i * 19) % 10) - 5) * 0.012;
      const leanZ = (((i * 23) % 10) - 5) * 0.012;

      dummy.position.set(px, 4.3 * hScale, pz);
      dummy.rotation.set(leanX, i * 0.9, leanZ);
      dummy.scale.set(1, hScale, 1);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      // Lower spreading palm canopy
      const topY = 8.45 * hScale;
      dummy.position.set(px + leanZ * 3.0, topY, pz - leanX * 3.0);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(1.05, 0.85, 1.05);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i * 2, dummy.matrix);

      // Upper peaked palm crown rotated 25° for realistic multi-frond silhouette
      dummy.position.set(px + leanZ * 3.2, topY + 0.75, pz - leanX * 3.2);
      dummy.rotation.set(0, i * 0.7 + 0.45, 0);
      dummy.scale.set(0.76, 0.95, 0.76);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i * 2 + 1, dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    trunkInst.userData.noMerge = true;
    crownInst.userData.noMerge = true;

    this.root.add(trunkInst, crownInst);
  }

  // ==================== 4. ROOFTOP PARAPETS/TANKS + NIGHT NEON COMMERCIAL STRIPS (2 DRAW CALLS!) ====================
  _buildRooftopsAndNightNeon() {
    const dummy = new THREE.Object3D();

    // Rooftop details: parapet cap + water tank/AC box per building (2 instances per building = 1 Draw Call!)
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
    const roofInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), roofMat, BLDG_PLOTS.length * 2);

    // Nightlife Neon Facade Strips (emissive basic strips that pop dramatically at sunset & night!)
    const neonMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const neonInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.34, 0.24), neonMat, BLDG_PLOTS.length);
    const neonColors = [0x38bdf8, 0xfacc15, 0x4ade80, 0xf97316, 0xf472b6];
    const tmpCol = new THREE.Color();

    for (let i = 0; i < BLDG_PLOTS.length; i++) {
      const [bx, bz, bw, bd, bh] = BLDG_PLOTS[i];

      // Roof parapet rim
      dummy.position.set(bx, bh + 0.28, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(bw + 0.45, 0.56, bd + 0.45);
      dummy.updateMatrix();
      roofInst.setMatrixAt(i * 2, dummy.matrix);

      // Rooftop Sudanese water tank / AC unit penthouse
      dummy.position.set(bx + bw * 0.16, bh + 1.05, bz - bd * 0.14);
      dummy.scale.set(Math.min(4.2, bw * 0.25), 1.35, Math.min(3.6, bd * 0.24));
      dummy.updateMatrix();
      roofInst.setMatrixAt(i * 2 + 1, dummy.matrix);

      // Glowing storefront/skyline neon strip on road-facing facade
      const onWest = (bx === 50 || bx === 256 || bx === 234 || bx === -286);
      const faceX = onWest ? (bx - bw * 0.5 - 0.12) : (bx + bw * 0.5 + 0.12);
      dummy.position.set(faceX, Math.min(bh - 0.8, 3.85), bz);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.scale.set(bd * 0.72, 1, 1);
      dummy.updateMatrix();
      neonInst.setMatrixAt(i, dummy.matrix);
      neonInst.setColorAt(i, tmpCol.setHex(neonColors[i % neonColors.length]));
    }
    roofInst.instanceMatrix.needsUpdate = true;
    neonInst.instanceMatrix.needsUpdate = true;
    if (neonInst.instanceColor) neonInst.instanceColor.needsUpdate = true;
    neonInst.visible = false;

    roofInst.userData.noMerge = true;
    neonInst.userData.noMerge = true;
    this.root.add(roofInst, neonInst);
    this._neonInst = neonInst;
  }

  // ==================== 5. GOLDEN SUN LENS-FLARE HALO (1 SPRITE — ZERO SHADER COST!) ====================
  _buildSunLensFlare() {
    if (!this.tex?.glowGold) return;
    const mat = new THREE.SpriteMaterial({
      map: this.tex.glowGold,
      color: 0xffe4a0,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(52, 52, 1);
    sp.userData.noMerge = true;
    sp.userData.neverCull = true;
    this.root.add(sp);
    this._sunFlare = sp;
  }

  // ==================== 6. GTA FLOATING CASH POPUP & DISTRICT ARRIVAL BANNER ====================
  notifyCashDelta(delta) {
    const amt = Math.round(Number(delta) || 0);
    if (!amt || !this._cashPopWrap) return;
    const el = document.createElement('div');
    el.className = 'v74-cash-pop ' + (amt > 0 ? 'plus' : 'minus');
    el.textContent = (amt > 0 ? '+' : '-') + Math.abs(amt) + ' CP';
    this._cashPopWrap.appendChild(el);
    setTimeout(() => el.remove(), 1600);
  }

  _showDistrictBanner(name) {
    if (!this._distEl || !name) return;
    const parts = name.split('•');
    const main = parts[0].trim();
    const sub = parts[1] ? parts[1].trim() : 'الخرطوم الكبرى • السودان';
    if (this._distMain) this._distMain.textContent = main;
    if (this._distSub) this._distSub.textContent = sub;
    this._distEl.classList.add('show');
    this._districtTimer = 3.2;
  }

  update(dt, elapsed, focusPos, { active = true, isNight = false, kmh = 0, nitroActive = false, renderer = null } = {}) {
    // 1. Toggle Nightlife Neon Strips at Dusk & Night (17:45 .. 05:30)
    const h = this.weather ? this.weather.timeHours : 12;
    const neonOn = isNight || h >= 17.6 || h < 5.4;
    if (this._neonInst && this._lastNightState !== neonOn) {
      this._lastNightState = neonOn;
      this._neonInst.visible = neonOn;
    }

    // 2. Dynamic Sun Lens-Flare tracking
    if (this._sunFlare && this.weather && focusPos) {
      const showSun = !isNight && (this.weather.haboobLevel || 0) < 0.55 && (this.weather.rainLevel || 0) < 0.55;
      this._sunFlare.visible = showSun;
      if (showSun) {
        const sunDir = this.weather.getSunDirection();
        const dist = this.isWeakMobile ? 118 : 165;
        this._sunFlare.position.set(
          focusPos.x + sunDir.x * dist,
          Math.max(14, sunDir.y * dist),
          focusPos.z + sunDir.z * dist
        );
        const isGolden = (h >= 16.0 && h < 19.2) || (h >= 5.2 && h < 7.5);
        this._sunFlare.material.color.setHex(isGolden ? 0xff9f45 : 0xfff0c2);
        this._sunFlare.material.opacity = isGolden ? 0.68 : 0.42;
        const sz = isGolden ? 68 : 48;
        this._sunFlare.scale.set(sz, sz, 1);
      }
    }

    // 3. Adaptive Tone-Mapping Exposure for GTA Day / Golden Sunset / Night Clarity
    if (renderer) {
      const wantExp = isNight ? 1.30 : ((h >= 16.2 && h < 19.0) ? 1.24 : 1.26);
      if (Math.abs((renderer.toneMappingExposure || 1.2) - wantExp) > 0.01) {
        renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, wantExp, Math.min(1, dt * 1.8));
      }
    }

    // 4. High-Speed GTA Driving & Nitro Edge Vignette
    if (this._speedFxEl) {
      if (active && (nitroActive || kmh >= 88)) {
        const op = nitroActive ? 0.92 : Math.min(0.75, (kmh - 85) / 55);
        this._speedFxEl.style.opacity = op.toFixed(2);
        this._speedFxEl.classList.toggle('nitro', !!nitroActive);
      } else if (this._speedFxEl.style.opacity !== '0') {
        this._speedFxEl.style.opacity = '0';
        this._speedFxEl.classList.remove('nitro');
      }
    }

    // 5. GTA District Arrival Nameplate (checks every 0.65s)
    if (this._districtTimer > 0) {
      this._districtTimer -= dt;
      if (this._districtTimer <= 0 && this._distEl) {
        this._distEl.classList.remove('show');
      }
    }
    if (active && focusPos && this.physics?.getDistrictName) {
      this._districtCheckAcc += dt;
      if (this._districtCheckAcc >= 0.65) {
        this._districtCheckAcc = 0;
        const distName = this.physics.getDistrictName(focusPos.x, focusPos.z);
        if (distName && distName !== this._lastDistrict) {
          const hadPrev = this._lastDistrict !== '';
          this._lastDistrict = distName;
          if (hadPrev) this._showDistrictBanner(distName);
        }
      }
    } else if (!active && this._distEl) {
      this._distEl.classList.remove('show');
    }
  }
}

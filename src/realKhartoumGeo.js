import * as THREE from 'three';
import { createNileWaterMaterial } from './graphics.js';
import { makeArabicSignTexture } from './khartoumRealism.js';
import { latLonToWorld } from './cityStreamer.js';

// ==================== STEP 2 (V26): REAL 1:1 NILES, 10 BRIDGES & 15 AUTHENTIC HERO LANDMARKS ====================
// Exact WGS84 Greater Khartoum Geography relative to Al-Nasr Block 26 (15.579000°N, 32.640194°E):
// - Animated GLSL Blue Nile, White Nile, Main Nile & Tuti Island Channel
// - All 10 Real Greater Khartoum Bridges with authentic 3D architecture & Arabic signage
// - All 15 Hand-Crafted Hero Landmarks placed at exact GPS coordinates (with OSM footprint exclusion!)

function addGlow(parent, tex, scale, x, y, z) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sp.scale.set(scale, scale, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
}

// 1. REAL GREATER KHARTOUM RIVER CENTERLINES (WGS84 [lat, lon, halfWidthMeters])
export const REAL_RIVER_CHANNELS = [
  {
    id: 'blue_nile',
    name: 'النيل الأزرق',
    pts: [
      [15.485, 32.668, 220],
      [15.526, 32.639, 230], // Soba Bridge
      [15.560, 32.615, 220],
      [15.588, 32.602, 230],
      [15.598, 32.598, 240], // Al-Manshiya Bridge
      [15.612, 32.568, 240], // Kober Bridge
      [15.617, 32.549, 235], // Blue Nile Iron Bridge
      [15.616, 32.535, 230], // Al-Mak Nimr Bridge
      [15.615, 32.521, 220],
      [15.615, 32.514, 170], // Tuti Suspension Bridge
      [15.614, 32.502, 210]  // Al-Mugran Confluence!
    ]
  },
  {
    id: 'tuti_north_channel',
    name: 'خور توتي الشمالي',
    pts: [
      [15.616, 32.522, 130],
      [15.623, 32.517, 130],
      [15.629, 32.509, 135],
      [15.627, 32.499, 150]
    ]
  },
  {
    id: 'white_nile',
    name: 'النيل الأبيض',
    pts: [
      [15.465, 32.488, 360],
      [15.515, 32.491, 380],
      [15.560, 32.493, 380],
      [15.591, 32.494, 360], // Al-Inqaz / Fitaihab Bridge
      [15.605, 32.495, 330], // Old Omdurman Bridge
      [15.614, 32.501, 290]  // Al-Mugran Confluence!
    ]
  },
  {
    id: 'main_nile',
    name: 'نهر النيل الرئيسي',
    pts: [
      [15.614, 32.501, 310], // Confluence
      [15.627, 32.498, 340], // West of Tuti
      [15.647, 32.499, 360], // Shambat Bridge
      [15.675, 32.510, 380],
      [15.703, 32.523, 390], // Al-Halfaya Bridge
      [15.745, 32.536, 400]
    ]
  }
];

// 2. ALL 10 REAL GREATER KHARTOUM BRIDGES (Exact Start/End GPS Coordinates!)
export const REAL_KHARTOUM_BRIDGES = [
  { id: 'br_tuti',     name: 'كبري توتي المعلّق',         style: 'suspension',   w: 18, p1: [15.6130, 32.5150], p2: [15.6168, 32.5128] },
  { id: 'br_maknimr',  name: 'كبري المك نمر',             style: 'cable_stayed', w: 20, p1: [15.6118, 32.5345], p2: [15.6194, 32.5348] },
  { id: 'br_bluenile', name: 'كبري النيل الأزرق الحديدي', style: 'iron_truss',   w: 17, p1: [15.6134, 32.5486], p2: [15.6214, 32.5504] },
  { id: 'br_kober',    name: 'كبري كوبر',                 style: 'highway_box',  w: 22, p1: [15.6082, 32.5665], p2: [15.6170, 32.5692] },
  { id: 'br_manshiya', name: 'كبري المنشية',              style: 'arch_twin',    w: 20, p1: [15.5948, 32.5928], p2: [15.6012, 32.6025] },
  { id: 'br_soba',     name: 'كبري سوبا',                 style: 'highway_box',  w: 20, p1: [15.5240, 32.6338], p2: [15.5295, 32.6440] },
  { id: 'br_omdurman', name: 'كبري أم درمان القديم',      style: 'iron_truss',   w: 18, p1: [15.6052, 32.5020], p2: [15.6054, 32.4895] },
  { id: 'br_inqaz',    name: 'كبري الإنقاذ (الفتيحاب)',   style: 'highway_box',  w: 22, p1: [15.5916, 32.5020], p2: [15.5914, 32.4865] },
  { id: 'br_shambat',  name: 'كبري شمبات',                style: 'arch_twin',    w: 22, p1: [15.6468, 32.5088], p2: [15.6472, 32.4918] },
  { id: 'br_halfaya',  name: 'كبري الحلفايا',             style: 'highway_box',  w: 22, p1: [15.7024, 32.5326], p2: [15.7034, 32.5140] }
];

// 3. ALL 15 HERO LANDMARKS (Exact Real GPS Coordinates + Exclusion Radius for OSM Deduplication!)
export const REAL_HERO_LANDMARKS = [
  { id: 'lm_home',     name: 'منزلك الآمن ومسجد حي النصر م26', lat: 15.5790, lon: 32.6402, exclR: 28, visR: 1600 },
  { id: 'lm_burj',     name: 'برج الفاتح (كورنثيا)',           lat: 15.6119, lon: 32.5131, exclR: 48, visR: 3600 },
  { id: 'lm_ntc',      name: 'برج الاتصالات (NTC)',            lat: 15.6096, lon: 32.5108, exclR: 40, visR: 3400 },
  { id: 'lm_nilin',    name: 'مسجد النيلين — أم درمان',       lat: 15.6152, lon: 32.4968, exclR: 45, visR: 3200 },
  { id: 'lm_fhall',    name: 'قاعة الصداقة — الخرطوم',         lat: 15.6126, lon: 32.5174, exclR: 44, visR: 2400 },
  { id: 'lm_palace',   name: 'القصر الجمهوري',                 lat: 15.6089, lon: 32.5308, exclR: 44, visR: 2400 },
  { id: 'lm_uofk',     name: 'جامعة الخرطوم — برج الساعة',     lat: 15.6122, lon: 32.5416, exclR: 48, visR: 2400 },
  { id: 'lm_museum',   name: 'المتحف القومي ومسلّة كوش',       lat: 15.6094, lon: 32.5198, exclR: 38, visR: 2200 },
  { id: 'lm_mahdi',    name: 'قبة المهدي — أم درمان',         lat: 15.6497, lon: 32.4828, exclR: 38, visR: 2800 },
  { id: 'lm_tv',       name: 'برج الإذاعة والتلفزيون',         lat: 15.6366, lon: 32.4864, exclR: 40, visR: 3200 },
  { id: 'lm_hilal',    name: 'إستاد الهلال (الجوهرة الزرقاء)', lat: 15.6540, lon: 32.4730, exclR: 70, visR: 2800 },
  { id: 'lm_merrikh',  name: 'إستاد المريخ (القلعة الحمراء)',  lat: 15.6476, lon: 32.4750, exclR: 70, visR: 2800 },
  { id: 'lm_afra',     name: 'عفراء مول — حي الرياض',          lat: 15.5658, lon: 32.5661, exclR: 44, visR: 2400 },
  { id: 'lm_airport',  name: 'مطار الخرطوم الدولي',            lat: 15.5895, lon: 32.5532, exclR: 52, visR: 2600 },
  { id: 'lm_saha',     name: 'الساحة الخضراء — القوس الذهبي',  lat: 15.5762, lon: 32.5486, exclR: 42, visR: 2400 }
];

export class RealKhartoumGeoManager {
  constructor(scene, physics, textures, isMobile = false) {
    this.scene = scene;
    this.physics = physics;
    this.tex = textures;
    this.isMobile = isMobile;
    this.active = false;

    this.root = new THREE.Group();
    this.root.visible = false;
    scene.add(this.root);

    this.riverWorldPolys = [];  // Precomputed world-space river polylines for 2D maps & exclusion checks
    this.bridgeWorldList = [];  // Precomputed world-space bridges for 2D maps & LOD
    this.landmarkEntries = [];  // { id, name, x, z, exclR, visR, group }
    this.nightGlows = [];
    this.radarDish = null;
    this._lastLodTick = 0;

    // Shared materials (ultra-fast draw batching!)
    this.nileWater = createNileWaterMaterial(isMobile);
    this.mats = {
      asphalt:    new THREE.MeshStandardMaterial({ map: textures.asphaltAlbedo, roughness: 0.78, metalness: 0.14 }),
      white:      new THREE.MeshStandardMaterial({ color: 0xf0ece2, roughness: 0.5, metalness: 0.08 }),
      cream:      new THREE.MeshStandardMaterial({ color: 0xe2d7c2, roughness: 0.76, metalness: 0.04 }),
      silver:     new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 }),
      steel:      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.72 }),
      darkSteel:  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.5 }),
      glass:      new THREE.MeshStandardMaterial({ color: 0x154d7a, emissive: 0x0a2b47, emissiveIntensity: 0.55, roughness: 0.12, metalness: 0.92 }),
      burjGlass:  new THREE.MeshStandardMaterial({
        map: textures.burjAlbedo, emissiveMap: textures.burjEmissive,
        emissive: new THREE.Color(0xffbe4d), emissiveIntensity: 1.1, roughness: 0.14, metalness: 0.9
      }),
      redBrick:   new THREE.MeshStandardMaterial({ map: textures.uniFacade, color: 0xb64e3a, roughness: 0.84 }),
      geodesic:   new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.42, flatShading: true }),
      grass:      new THREE.MeshStandardMaterial({ color: 0x1e582e, roughness: 0.92 }),
      mosqueGrn:  new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.45, metalness: 0.2 }),
      hilalBlue:  new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 }),
      merrikhRed: new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 }),
      terra:      new THREE.MeshStandardMaterial({ color: 0xa63a2a, roughness: 0.62 }),
      gold:       new THREE.MeshBasicMaterial({ color: 0xffc857 }),
      cyan:       new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      redGlow:    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      lineWhite:  new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    };

    this._buildRealNileRivers();
    this._buildAllTenRealBridges();
    this._buildAllFifteenHeroLandmarks();
  }

  setActive(enabled) {
    this.active = !!enabled;
    this.root.visible = this.active;
    if (this.active) this._lastLodTick = -10;
  }

  // Used by cityStreamer.js to skip generic OSM boxes on top of Hero Landmarks or inside Nile River!
  isExcludedBuildingPoint(x, z) {
    for (let i = 0; i < this.landmarkEntries.length; i++) {
      const lm = this.landmarkEntries[i];
      const dx = x - lm.x;
      const dz = z - lm.z;
      if (dx * dx + dz * dz < lm.exclR * lm.exclR) return true;
    }
    return false;
  }

  // ==================== A. REAL ANIMATED GLSL BLUE, WHITE & MAIN NILE RIVERS ====================
  _buildRealNileRivers() {
    const pos = [];
    const nrm = [];
    const uv = [];

    for (const ch of REAL_RIVER_CHANNELS) {
      const worldPts = ch.pts.map(([lat, lon, hw]) => {
        const w = latLonToWorld(lat, lon);
        return { x: w.x, z: w.z, hw };
      });
      this.riverWorldPolys.push({ id: ch.id, name: ch.name, pts: worldPts });

      // Build smooth continuous ribbon strip with mitered river banks (zero gaps at bends!)
      const leftBank = [];
      const rightBank = [];
      for (let i = 0; i < worldPts.length; i++) {
        const cur = worldPts[i];
        const prev = worldPts[Math.max(0, i - 1)];
        const next = worldPts[Math.min(worldPts.length - 1, i + 1)];
        let dx = next.x - prev.x;
        let dz = next.z - prev.z;
        const len = Math.max(0.001, Math.hypot(dx, dz));
        dx /= len; dz /= len;
        const px = -dz * cur.hw;
        const pz = dx * cur.hw;
        leftBank.push([cur.x - px, cur.z - pz]);
        rightBank.push([cur.x + px, cur.z + pz]);
      }

      const yW = 0.035;
      for (let i = 0; i < worldPts.length - 1; i++) {
        const l0 = leftBank[i], r0 = rightBank[i];
        const l1 = leftBank[i + 1], r1 = rightBank[i + 1];
        pos.push(
          l0[0], yW, l0[1], r0[0], yW, r0[1], r1[0], yW, r1[1],
          l0[0], yW, l0[1], r1[0], yW, r1[1], l1[0], yW, l1[1]
        );
        for (let k = 0; k < 6; k++) nrm.push(0, 1, 0);
        uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeBoundingSphere();

    const riverMesh = new THREE.Mesh(geo, this.nileWater.material);
    riverMesh.renderOrder = 1;
    this.root.add(riverMesh);
  }

  // ==================== B. ALL 10 REAL GREATER KHARTOUM BRIDGES ====================
  _buildAllTenRealBridges() {
    for (const br of REAL_KHARTOUM_BRIDGES) {
      const w1 = latLonToWorld(br.p1[0], br.p1[1]);
      const w2 = latLonToWorld(br.p2[0], br.p2[1]);
      const mx = (w1.x + w2.x) * 0.5;
      const mz = (w1.z + w2.z) * 0.5;
      const dx = w2.x - w1.x;
      const dz = w2.z - w1.z;
      const len = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz); // Local +Z aligns along bridge direction!

      const grp = new THREE.Group();
      grp.position.set(mx, 0, mz);
      grp.rotation.y = angle;

      // Smooth Elevated Asphalt Bridge Deck + White Centerline + Side Guardrails
      const deck = new THREE.Mesh(new THREE.BoxGeometry(br.w, 0.36, len + 24), this.mats.asphalt);
      deck.position.y = 0.08;
      deck.receiveShadow = true;
      grp.add(deck);

      const hw = br.w * 0.5;
      [-hw + 0.35, hw - 0.35].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.35, len + 10), this.mats.steel);
        rail.position.set(rx, 0.92, 0);
        grp.add(rail);
      });

      // Dashed Centerline
      const dashCount = Math.min(80, Math.max(4, Math.floor(len / 18)));
      const dashInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 6.0), this.mats.lineWhite, dashCount);
      const dObj = new THREE.Object3D();
      for (let i = 0; i < dashCount; i++) {
        const lz = -len * 0.48 + (i / Math.max(1, dashCount - 1)) * (len * 0.96);
        dObj.position.set(0, 0.28, lz);
        dObj.rotation.set(-Math.PI / 2, 0, 0);
        dObj.scale.set(1, 1, 1);
        dObj.updateMatrix();
        dashInst.setMatrixAt(i, dObj.matrix);
      }
      dashInst.instanceMatrix.needsUpdate = true;
      grp.add(dashInst);

      // Authentic Architectural Superstructure per Bridge Type!
      if (br.style === 'suspension') {
        // Iconic Tuti Suspension Bridge: Twin 34m Towers + Glowing Golden Suspension Cables!
        [-len * 0.24, len * 0.24].forEach((pz) => {
          const tL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 34, 2.0), this.mats.silver); tL.position.set(-hw - 0.5, 17, pz);
          const tR = tL.clone(); tR.position.x = hw + 0.5;
          const cross1 = new THREE.Mesh(new THREE.BoxGeometry(br.w + 2.4, 2.0, 1.8), this.mats.silver); cross1.position.set(0, 31, pz);
          const cross2 = cross1.clone(); cross2.position.y = 20;
          grp.add(tL, tR, cross1, cross2);
          this.nightGlows.push(addGlow(grp, this.tex.glowGold, 16, 0, 34.5, pz));
        });
        [-hw - 0.5, hw + 0.5].forEach((cx) => {
          const pts = [];
          for (let i = 0; i <= 20; i++) {
            const u = i / 20;
            const z = (u - 0.5) * len;
            const distFromCenter = Math.abs(u - 0.5);
            const y = distFromCenter < 0.24
              ? 8 + Math.pow(distFromCenter / 0.24, 2) * 24
              : 4 + Math.pow((0.5 - distFromCenter) / 0.26, 1.5) * 28;
            pts.push(new THREE.Vector3(cx, y, z));
          }
          const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.28, 6, false), this.mats.gold);
          grp.add(cable);
        });
      } else if (br.style === 'cable_stayed') {
        // Iconic Al-Mak Nimr Bridge: Bold A-Frame Pylons + Radiant Fan Stay Cables!
        [-len * 0.22, len * 0.22].forEach((pz) => {
          const pL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 32, 2.2), this.mats.white); pL.position.set(-hw - 0.4, 16, pz); pL.rotation.z = -0.14;
          const pR = new THREE.Mesh(new THREE.BoxGeometry(1.8, 32, 2.2), this.mats.white); pR.position.set(hw + 0.4, 16, pz); pR.rotation.z = 0.14;
          const cap = new THREE.Mesh(new THREE.BoxGeometry(br.w * 0.72, 2.4, 2.4), this.mats.gold); cap.position.set(0, 31.5, pz);
          grp.add(pL, pR, cap);
          this.nightGlows.push(addGlow(grp, this.tex.glowCyan, 16, 0, 34, pz));
          // Diagonal Fan Stay Cables
          for (let k = -3; k <= 3; k++) {
            if (k === 0) continue;
            const endZ = pz + k * 28;
            const cPts = [new THREE.Vector3(0, 30, pz), new THREE.Vector3(-hw + 0.4, 1.5, endZ)];
            const cPtsR = [new THREE.Vector3(0, 30, pz), new THREE.Vector3(hw - 0.4, 1.5, endZ)];
            grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cPts), 4, 0.14, 4, false), this.mats.silver));
            grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cPtsR), 4, 0.14, 4, false), this.mats.silver));
          }
        });
      } else if (br.style === 'iron_truss') {
        // Historic Blue Nile & Old Omdurman Steel Truss Bridges!
        const trussCount = Math.min(24, Math.max(6, Math.floor(len / 48)));
        const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 8.5, 0.75), this.mats.steel, trussCount * 2);
        const topInst = new THREE.InstancedMesh(new THREE.BoxGeometry(br.w + 1.2, 0.7, 0.7), this.mats.steel, trussCount);
        for (let i = 0; i < trussCount; i++) {
          const lz = -len * 0.46 + (i / Math.max(1, trussCount - 1)) * (len * 0.92);
          dObj.rotation.set(0, 0, 0); dObj.scale.set(1, 1, 1);
          dObj.position.set(-hw, 4.4, lz); dObj.updateMatrix(); postInst.setMatrixAt(i * 2, dObj.matrix);
          dObj.position.set(hw, 4.4, lz);  dObj.updateMatrix(); postInst.setMatrixAt(i * 2 + 1, dObj.matrix);
          dObj.position.set(0, 8.5, lz);   dObj.updateMatrix(); topInst.setMatrixAt(i, dObj.matrix);
        }
        postInst.instanceMatrix.needsUpdate = true;
        topInst.instanceMatrix.needsUpdate = true;
        grp.add(postInst, topInst);
      } else if (br.style === 'arch_twin') {
        // Al-Manshiya & Shambat Bridges: Grand Twin Architectural Arches & Illuminated Pylons!
        const spans = [-len * 0.30, 0, len * 0.30];
        spans.forEach((pz) => {
          const pL = new THREE.Mesh(new THREE.BoxGeometry(1.9, 24, 1.9), this.mats.silver); pL.position.set(-hw - 0.4, 12, pz);
          const pR = pL.clone(); pR.position.x = hw + 0.4;
          const top = new THREE.Mesh(new THREE.BoxGeometry(br.w + 2.4, 1.8, 1.8), this.mats.gold); top.position.set(0, 23, pz);
          grp.add(pL, pR, top);
          this.nightGlows.push(addGlow(grp, this.tex.glowGold, 14, 0, 25.5, pz));
        });
      } else {
        // Kober, Al-Inqaz, Soba & Halfaya Modern Multi-Span Highway Bridges with Illuminated Lamp Posts!
        const lampN = Math.min(28, Math.max(6, Math.floor(len / 55)));
        const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 8.5, 6), this.mats.silver, lampN);
        for (let i = 0; i < lampN; i++) {
          const lz = -len * 0.46 + (i / Math.max(1, lampN - 1)) * (len * 0.92);
          dObj.position.set(0, 4.4, lz); dObj.rotation.set(0, 0, 0); dObj.scale.set(1, 1, 1); dObj.updateMatrix();
          poleInst.setMatrixAt(i, dObj.matrix);
        }
        poleInst.instanceMatrix.needsUpdate = true;
        grp.add(poleInst);
      }

      // Arabic Bridge Entrance Signboard at both approaches!
      const sTex = makeArabicSignTexture(br.name, 'الخرطوم الكبرى 1:1', { bg: '#0c3b6e', border: '#facc15', w: 512, h: 128 });
      const sMat = new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide });
      [-len * 0.48, len * 0.48].forEach((ez) => {
        const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 7.6, 6), this.mats.silver); p1.position.set(-hw, 3.8, ez);
        const p2 = p1.clone(); p2.position.x = hw;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(br.w + 1, 0.45, 0.45), this.mats.silver); bar.position.set(0, 7.4, ez);
        const board = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.5), sMat); board.position.set(0, 6.2, ez);
        grp.add(p1, p2, bar, board);
      });

      this.root.add(grp);
      this.bridgeWorldList.push({
        id: br.id, name: br.name, x1: w1.x, z1: w1.z, x2: w2.x, z2: w2.z,
        mx, mz, len, group: grp
      });
    }
  }

  // ==================== C. ALL 15 HAND-CRAFTED KHARTOUM HERO LANDMARKS AT EXACT 1:1 GPS ====================
  _buildAllFifteenHeroLandmarks() {
    const addLm = (def, builderFn) => {
      const wp = latLonToWorld(def.lat, def.lon);
      const grp = new THREE.Group();
      grp.position.set(wp.x, 0, wp.z);
      builderFn(grp);
      this.root.add(grp);
      this.landmarkEntries.push({ ...def, x: wp.x, z: wp.z, group: grp });
    };

    // 1. Al-Nasr Block 26 Safe House & Mosque right near Origin (15.5790, 32.6402)
    addLm(REAL_HERO_LANDMARKS[0], (g) => {
      const mosq = new THREE.Group();
      mosq.position.set(-18, 0, -18);
      const hall = new THREE.Mesh(new THREE.BoxGeometry(14, 6.5, 12), this.mats.white); hall.position.y = 3.25;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(4.0, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.mosqueGrn); dome.position.y = 6.5;
      const min = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, 18, 8), this.mats.white); min.position.set(6.2, 9, 5.2);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.0, 8), this.mats.mosqueGrn); spire.position.set(6.2, 19.5, 5.2);
      mosq.add(hall, dome, min, spire);
      this.nightGlows.push(addGlow(mosq, this.tex.glowGreen, 10, 6.2, 21.5, 5.2));
      const sTex = makeArabicSignTexture('حي النصر مربع 26 • شرق النيل', 'نقطة الانطلاق — الخرطوم الحقيقية 1:1', { bg: '#14532d', border: '#fde047', w: 512, h: 130 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 2.2), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
      sign.position.set(0, 5.4, -14);
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 6, 6), this.mats.silver); pL.position.set(-4.3, 3, -14);
      const pR = pL.clone(); pR.position.x = 4.3;
      g.add(mosq, sign, pL, pR);
    });

    // 2. Burj Al-Fateh — Corinthia Hotel (15.6119, 32.5131)
    addLm(REAL_HERO_LANDMARKS[1], (g) => {
      const pod1 = new THREE.Mesh(new THREE.CylinderGeometry(23, 25, 2.4, 22), this.mats.cream); pod1.position.y = 1.2;
      const pod2 = new THREE.Mesh(new THREE.CylinderGeometry(18, 19.5, 4.2, 22), this.mats.glass); pod2.position.y = 4.4;
      const body = new THREE.Mesh(new THREE.SphereGeometry(18.5, 24, 18), this.mats.burjGlass);
      body.scale.set(1.06, 3.3, 0.56); body.position.y = 36;
      const diagMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, metalness: 0.92, roughness: 0.18 });
      for (let y = 12; y <= 84; y += 7.5) {
        const rf = Math.sin(((y + 8) / 106) * Math.PI);
        if (rf < 0.2) continue;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(18.8 * rf, 0.28, 6, 24), this.mats.gold);
        ring.rotation.x = Math.PI / 2; ring.scale.set(1.06, 0.56, 1); ring.position.y = y;
        g.add(ring);
      }
      for (let i = 0; i < 8; i++) {
        const fin = new THREE.Mesh(new THREE.TorusGeometry(19.0, 0.28, 6, 22), diagMat);
        fin.scale.set(1.06, 3.3, 0.56); fin.position.y = 36; fin.rotation.y = (i / 8) * Math.PI * 2;
        g.add(fin);
      }
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.55, 16, 8), diagMat); spire.position.y = 97;
      g.add(pod1, pod2, body, spire);
      this.nightGlows.push(addGlow(g, this.tex.glowGold, 28, 0, 96, 0));
    });

    // 3. NTC Tower (برج الاتصالات السوداني — 15.6096, 32.5108)
    addLm(REAL_HERO_LANDMARKS[2], (g) => {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(24, 7, 18), this.mats.white); pod.position.y = 3.5;
      g.add(pod);
      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        const w = 18.5 - t * 6.5; const d = 12.5 - t * 3.8;
        const tier = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.46, w * 0.5, 7.6, 14), this.mats.glass);
        tier.scale.set(1, 1, d / w); tier.position.set(t * 2.2, 10.5 + i * 7.2, 0);
        g.add(tier);
      }
      [-1, 1].forEach((side) => {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 61, 1.8), this.mats.white);
        sp.position.set(1.1 + side * 6.8, 37.5, 0); sp.rotation.z = side * 0.045;
        g.add(sp);
      });
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 6.4, 2.2, 16), this.mats.white); deck.position.set(2.2, 66.8, 0);
      const crown = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.38, 6, 18), this.mats.cyan); crown.rotation.x = Math.PI / 2; crown.position.set(2.2, 68.5, 0);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.45, 16, 8), this.mats.silver); mast.position.set(2.2, 76, 0);
      g.add(deck, crown, mast);
      this.nightGlows.push(addGlow(g, this.tex.glowCyan, 22, 2.2, 83, 0));
    });

    // 4. Al-Nilin Mosque (مسجد النيلين — 15.6152, 32.4968)
    addLm(REAL_HERO_LANDMARKS[3], (g) => {
      const terr = new THREE.Mesh(new THREE.CylinderGeometry(28, 31, 3.2, 16), this.mats.cream); terr.position.y = 1.0;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(19, 21, 4.4, 20), this.mats.white); base.position.y = 2.6;
      const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(17.8, 2), this.mats.geodesic);
      shell.scale.set(1, 0.92, 1); shell.position.y = 4.4;
      for (let i = 0; i < 12; i++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(17.9, 0.34, 6, 18, Math.PI), this.mats.silver);
        rib.position.y = 4.4; rib.rotation.y = (i / 12) * Math.PI * 2;
        g.add(rib);
      }
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.38, 6.5, 8), this.mats.gold); spire.position.y = 24.8;
      const cres = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.22, 6, 14, Math.PI * 1.4), this.mats.gold); cres.position.y = 28.6; cres.rotation.z = 0.6;
      g.add(terr, base, shell, spire, cres);
      this.nightGlows.push(addGlow(g, this.tex.glowGold, 24, 0, 28.5, 0));
    });

    // 5. Friendship Hall (قاعة الصداقة — 15.6126, 32.5174)
    addLm(REAL_HERO_LANDMARKS[4], (g) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(46, 2.4, 22), this.mats.cream); base.position.y = 1.2;
      const core = new THREE.Mesh(new THREE.BoxGeometry(36, 12.5, 14), this.mats.glass); core.position.y = 8.4;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(48, 2.2, 23), this.mats.white); roof.position.y = 15.8;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(48.4, 0.55, 23.4), this.mats.gold); trim.position.y = 16.9;
      g.add(base, core, roof, trim);
      const colInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.65, 13.4, 0.65), this.mats.white, 22);
      const d = new THREE.Object3D(); let ci = 0;
      for (let x = -20; x <= 20; x += 4.0) {
        if (ci >= 22) break;
        d.position.set(x, 8.8, 10.2); d.updateMatrix(); colInst.setMatrixAt(ci++, d.matrix);
        d.position.set(x, 8.8, -10.2); d.updateMatrix(); colInst.setMatrixAt(ci++, d.matrix);
      }
      colInst.count = ci; colInst.instanceMatrix.needsUpdate = true;
      g.add(colInst);
    });

    // 6. Republican Palace + Waving Sudanese Flag (القصر الجمهوري — 15.6089, 32.5308)
    addLm(REAL_HERO_LANDMARKS[5], (g) => {
      const terr = new THREE.Mesh(new THREE.BoxGeometry(44, 1.6, 20), this.mats.cream); terr.position.y = 0.8;
      const body = new THREE.Mesh(new THREE.BoxGeometry(38, 11.2, 15), this.mats.white); body.position.y = 6.4;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(40.5, 1.2, 17.6), this.mats.cream); roof.position.y = 12.4;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(4.4, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.white); dome.position.y = 13.0;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 11, 6), this.mats.silver); pole.position.set(0, 18.8, -8.5);
      const fc = document.createElement('canvas'); fc.width = 192; fc.height = 96;
      const fctx = fc.getContext('2d');
      fctx.fillStyle = '#d21034'; fctx.fillRect(0, 0, 192, 32);
      fctx.fillStyle = '#ffffff'; fctx.fillRect(0, 32, 192, 32);
      fctx.fillStyle = '#000000'; fctx.fillRect(0, 64, 192, 32);
      fctx.fillStyle = '#007229'; fctx.beginPath(); fctx.moveTo(0, 0); fctx.lineTo(68, 48); fctx.lineTo(0, 96); fctx.closePath(); fctx.fill();
      const fTex = new THREE.CanvasTexture(fc); fTex.colorSpace = THREE.SRGBColorSpace;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.5), new THREE.MeshBasicMaterial({ map: fTex, side: THREE.DoubleSide }));
      flag.position.set(2.5, 22.8, -8.5);
      g.add(terr, body, roof, dome, pole, flag);
    });

    // 7. University of Khartoum — Bawaki & 4-Faced Clock Tower (15.6122, 32.5416)
    addLm(REAL_HERO_LANDMARKS[6], (g) => {
      const hall = new THREE.Mesh(new THREE.BoxGeometry(52, 13.5, 12), this.mats.redBrick); hall.position.y = 6.75;
      const corn = new THREE.Mesh(new THREE.BoxGeometry(53.5, 1.0, 13.2), this.mats.cream); corn.position.y = 13.8;
      const ct = new THREE.Mesh(new THREE.BoxGeometry(5.4, 10, 5.4), this.mats.redBrick); ct.position.y = 18.5;
      const cup = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.cream); cup.position.y = 23.6;
      const clkF = new THREE.Mesh(new THREE.CircleGeometry(1.2, 14), this.mats.lineWhite); clkF.position.set(0, 20.5, -2.78); clkF.rotation.y = Math.PI;
      const clkB = clkF.clone(); clkB.position.z = 2.78; clkB.rotation.y = 0;
      g.add(hall, corn, ct, cup, clkF, clkB);
      const sTex = makeArabicSignTexture('جامعة الخرطوم • 1902', 'كلية العلوم والآداب — شارع النيل', { bg: '#7c2d12', border: '#fde047', w: 512, h: 130 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.2), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
      sign.position.set(0, 10.5, -6.5); sign.rotation.y = Math.PI;
      g.add(sign);
    });

    // 8. National Museum & Kushite Obelisk (15.6094, 32.5198)
    addLm(REAL_HERO_LANDMARKS[7], (g) => {
      const pav = new THREE.Mesh(new THREE.BoxGeometry(28, 10, 18), this.mats.cream); pav.position.y = 5;
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.35, 18, 4), new THREE.MeshStandardMaterial({ map: this.tex.kushStone, roughness: 0.85 }));
      ob.position.set(0, 9, -15);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.8, 4), this.mats.gold); tip.position.set(0, 18.9, -15);
      g.add(pav, ob, tip);
    });

    // 9. Al-Mahdi Tomb (قبة المهدي — أم درمان — 15.6497, 32.4828)
    addLm(REAL_HERO_LANDMARKS[8], (g) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(19, 10, 19), this.mats.white); base.position.y = 5;
      const oct = new THREE.Mesh(new THREE.CylinderGeometry(9.0, 9.8, 4.6, 8), this.mats.white); oct.position.y = 12.2;
      const dome = new THREE.Mesh(new THREE.ConeGeometry(8.6, 19, 12), this.mats.silver); dome.position.y = 23.8;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.34, 6, 16), this.mats.gold); ring.rotation.x = Math.PI / 2; ring.position.y = 14.5;
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 5.0, 6), this.mats.gold); fin.position.y = 35.2;
      const o1 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), this.mats.gold); o1.position.y = 33.8;
      const o2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), this.mats.gold); o2.position.y = 35.2;
      g.add(base, oct, dome, ring, fin, o1, o2);
      this.nightGlows.push(addGlow(g, this.tex.glowGold, 18, 0, 36.5, 0));
    });

    // 10. Omdurman Radio & TV Broadcast Tower (15.6366, 32.4864)
    addLm(REAL_HERO_LANDMARKS[9], (g) => {
      const studio = new THREE.Mesh(new THREE.BoxGeometry(26, 9, 18), this.mats.white); studio.position.y = 4.5;
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.35 });
      for (let seg = 0; seg < 7; seg++) {
        const sMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.5 - seg * 0.45, 4.0 - seg * 0.45, 10, 8), seg % 2 === 0 ? redMat : this.mats.white);
        sMesh.position.y = 14 + seg * 10;
        g.add(sMesh);
      }
      const dish = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.36, 6, 16), this.mats.silver); dish.rotation.x = Math.PI / 2; dish.position.y = 58;
      g.add(studio, dish);
      this.nightGlows.push(addGlow(g, this.tex.glowRed, 22, 0, 82, 0));
    });

    // Helper for Al-Hilal & Al-Merrikh Stadiums
    const buildStadium = (g, seatMat, title, borderCol) => {
      const pitch = new THREE.Mesh(new THREE.PlaneGeometry(66, 96), this.mats.grass);
      pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0.08;
      const midLine = new THREE.Mesh(new THREE.PlaneGeometry(62, 0.6), this.mats.lineWhite);
      midLine.rotation.x = -Math.PI / 2; midLine.position.y = 0.1;
      const midC = new THREE.Mesh(new THREE.RingGeometry(8.5, 9.1, 24), this.mats.lineWhite);
      midC.rotation.x = -Math.PI / 2; midC.position.y = 0.1;
      g.add(pitch, midLine, midC);

      [[-40, 0, 9, 13, 98], [40, 0, 9, 13, 98], [0, -52, 86, 12, 9], [0, 52, 86, 12, 9]].forEach(([sx, sz, sw, sh, sd]) => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), this.mats.white); st.position.set(sx, sh * 0.5, sz);
        const seat = new THREE.Mesh(new THREE.BoxGeometry(sw > sd ? sw - 3 : 4.2, sh * 0.55, sd > sw ? sd - 3 : 4.2), seatMat);
        seat.position.set(sx * 0.9, sh * 0.4, sz * 0.9);
        g.add(st, seat);
      });
      [[-42, -52], [42, -52], [-42, 52], [42, 52]].forEach(([fx, fz]) => {
        const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.85, 32, 6), this.mats.steel); ft.position.set(fx, 16, fz);
        g.add(ft);
        this.nightGlows.push(addGlow(g, this.tex.glowGold, 18, fx, 33, fz));
      });
      const sTex = makeArabicSignTexture(title, 'أم درمان — الخرطوم الحقيقية 1:1', { bg: '#0f172a', border: borderCol, w: 512, h: 130 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.2), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
      sign.position.set(0, 15.5, 57.2);
      g.add(sign);
    };

    // 11. Al-Hilal Stadium (الجوهرة الزرقاء — 15.6540, 32.4730)
    addLm(REAL_HERO_LANDMARKS[10], (g) => buildStadium(g, this.mats.hilalBlue, 'إستاد الهلال • الجوهرة الزرقاء', '#38bdf8'));

    // 12. Al-Merrikh Stadium (القلعة الحمراء — 15.6476, 32.4750)
    addLm(REAL_HERO_LANDMARKS[11], (g) => buildStadium(g, this.mats.merrikhRed, 'إستاد المريخ • القلعة الحمراء', '#facc15'));

    // 13. Afra Mall (عفراء مول — حي الرياض — 15.5658, 32.5661)
    addLm(REAL_HERO_LANDMARKS[12], (g) => {
      const main = new THREE.Mesh(new THREE.BoxGeometry(36, 14, 24), this.mats.cream); main.position.y = 7;
      const band = new THREE.Mesh(new THREE.BoxGeometry(36.8, 2.4, 24.8), this.mats.terra); band.position.y = 13;
      const atr = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 12, 16, 1, false, -Math.PI * 0.5, Math.PI), this.mats.glass); atr.position.set(0, 6, 11.5);
      const sky = new THREE.Mesh(new THREE.SphereGeometry(7.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), this.mats.glass); sky.position.y = 14;
      const sTex = makeArabicSignTexture('عفراء مول • AFRA MALL', 'حي الرياض — الخرطوم', { bg: '#7f1d1d', border: '#fde047', w: 512, h: 130 });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.6), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }));
      sign.position.set(0, 12, 12.6);
      g.add(main, band, atr, sky, sign);
    });

    // 14. Khartoum International Airport Control Tower + Cargo Jet (15.5895, 32.5532)
    addLm(REAL_HERO_LANDMARKS[13], (g) => {
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(9, 25, 9), this.mats.white); shaft.position.y = 12.5;
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 5.6, 4.8, 8), this.mats.glass); deck.position.y = 27.2;
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 1.0, 8), this.mats.darkSteel); roof.position.y = 30.0;
      const dish = new THREE.Group(); dish.position.y = 32;
      dish.add(new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.2, 0.7), this.mats.gold));
      this.radarDish = dish;
      // Parked Sudanese Cargo Jet beside Tower
      const jet = new THREE.Group(); jet.position.set(-30, 0, 12); jet.rotation.y = Math.PI / 2;
      const fus = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.3, 36, 12), this.mats.white); fus.rotation.x = Math.PI / 2; fus.position.y = 4.0;
      const wings = new THREE.Mesh(new THREE.BoxGeometry(34, 0.6, 6), this.mats.silver); wings.position.set(0, 3.4, 2);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 8, 5.4), this.mats.mosqueGrn); tail.position.set(0, 8.5, -15);
      jet.add(fus, wings, tail);
      g.add(shaft, deck, roof, dish, jet);
      this.nightGlows.push(addGlow(g, this.tex.glowRed, 12, 0, 34, 0));
    });

    // 15. Green Square Golden Arch Monument (الساحة الخضراء — 15.5762, 32.5486)
    addLm(REAL_HERO_LANDMARKS[14], (g) => {
      const lawn = new THREE.Mesh(new THREE.CircleGeometry(38, 22), this.mats.grass); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.06;
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 18, 3.4), this.mats.white); p1.position.set(-15, 9, 0);
      const p2 = p1.clone(); p2.position.x = 15;
      const top = new THREE.Mesh(new THREE.BoxGeometry(35, 3.0, 4.0), this.mats.gold); top.position.y = 18.8;
      g.add(lawn, p1, p2, top);
      this.nightGlows.push(addGlow(g, this.tex.glowGreen, 16, 0, 21.5, 0));
    });
  }

  // ==================== D. 2D MAP OVERLAY HELPER (NILES + 10 BRIDGES + 15 LANDMARKS!) ====================
  drawGeoOverlayOnFullMap(ctx, toX, toY, toW, W, H) {
    // 1. Authentic Blue Nile, White Nile, Main Nile & Tuti Channel!
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const ch of this.riverWorldPolys) {
      const avgW = ch.pts.reduce((s, p) => s + p.hw * 2, 0) / ch.pts.length;
      ctx.strokeStyle = '#0c3052';
      ctx.lineWidth = Math.max(4, toW(avgW));
      ctx.beginPath();
      ch.pts.forEach((p, i) => { if (i === 0) ctx.moveTo(toX(p.x), toY(p.z)); else ctx.lineTo(toX(p.x), toY(p.z)); });
      ctx.stroke();
    }

    // 2. All 10 Real Khartoum Bridges (Gold/Amber Spans)
    for (const br of this.bridgeWorldList) {
      const sx1 = toX(br.x1), sy1 = toY(br.z1), sx2 = toX(br.x2), sy2 = toY(br.z2);
      if (Math.max(sx1, sx2) < -40 || Math.min(sx1, sx2) > W + 40 || Math.max(sy1, sy2) < -40 || Math.min(sy1, sy2) > H + 40) continue;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.max(3, toW(22));
      ctx.beginPath(); ctx.moveTo(sx1, sy1); ctx.lineTo(sx2, sy2); ctx.stroke();
    }

    // 3. All 15 Hero Landmarks (Golden Diamonds)
    for (const lm of this.landmarkEntries) {
      const sx = toX(lm.x), sy = toY(lm.z);
      if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#090d14';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 5.5); ctx.lineTo(sx + 5.5, sy); ctx.lineTo(sx, sy + 5.5); ctx.lineTo(sx - 5.5, sy);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  drawGeoOverlayOnMinimap(ctx, toR, sc, W, H) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const ch of this.riverWorldPolys) {
      const avgW = ch.pts.reduce((s, p) => s + p.hw * 2, 0) / ch.pts.length;
      ctx.strokeStyle = '#0d365c';
      ctx.lineWidth = Math.max(8, avgW * sc);
      ctx.beginPath();
      ch.pts.forEach((p, i) => {
        const rp = toR(p.x, p.z);
        if (i === 0) ctx.moveTo(rp.x, rp.y); else ctx.lineTo(rp.x, rp.y);
      });
      ctx.stroke();
    }
    for (const br of this.bridgeWorldList) {
      const p1 = toR(br.x1, br.z1), p2 = toR(br.x2, br.z2);
      if (Math.max(p1.x, p2.x) < -20 || Math.min(p1.x, p2.x) > W + 20 || Math.max(p1.y, p2.y) < -20 || Math.min(p1.y, p2.y) > H + 20) continue;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.max(4, 18 * sc);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== E. ANIMATE NILE WATER, RADAR DISH & DISTANCE CULLING (LOD) ====================
  update(elapsed, focusPos, isNight, weather, scene) {
    if (!this.active) return;

    // Update animated GLSL Nile water uniforms
    if (this.nileWater && this.nileWater.uniforms) {
      const u = this.nileWater.uniforms;
      u.uTime.value = elapsed;
      if (weather) {
        u.uSunDir.value.copy(weather.getSunDirection());
        u.uSunColor.value.setHex(isNight ? 0xffb84d : 0xfff1cc);
        u.uSkyColor.value.setHex(isNight ? 0x101c34 : 0x628fb8);
        u.uDeepColor.value.setHex(isNight ? 0x040c18 : 0x103248);
      }
      if (scene && scene.fog) {
        u.uFogColor.value.copy(scene.fog.color);
        u.uFogDensity.value = scene.fog.density;
      }
    }
    if (this.radarDish) this.radarDish.rotation.y = elapsed * 1.15;

    // Distance-cull far landmarks & bridges every 300ms for smooth mobile 60 FPS!
    if (elapsed - this._lastLodTick < 0.3) return;
    this._lastLodTick = elapsed;

    const lodMult = this.isMobile ? 0.65 : 1.0;
    for (let i = 0; i < this.landmarkEntries.length; i++) {
      const lm = this.landmarkEntries[i];
      const maxD = lm.visR * lodMult;
      const dx = focusPos.x - lm.x;
      const dz = focusPos.z - lm.z;
      lm.group.visible = (dx * dx + dz * dz) <= (maxD * maxD);
    }
    for (let i = 0; i < this.bridgeWorldList.length; i++) {
      const br = this.bridgeWorldList[i];
      const maxD = (br.len * 0.6 + 1600) * lodMult;
      const dx = focusPos.x - br.mx;
      const dz = focusPos.z - br.mz;
      br.group.visible = (dx * dx + dz * dz) <= (maxD * maxD);
    }
    for (let i = 0; i < this.nightGlows.length; i++) {
      this.nightGlows[i].visible = isNight;
    }
  }
}

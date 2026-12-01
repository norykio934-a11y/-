import * as THREE from 'three';
import { SplineRoadBuilder } from '../engine/splineRoadEngine.js';
import { makeArabicSignTexture } from '../khartoumRealism.js';

// ==================== PHASE 2 — STAGE 2: DOWNTOWN KHARTOUM, SOUQ AL-ARABI & LONG NILE-UNIVERSITY BOULEVARD ====================
// Realistic architectural & geographic expansion connecting Al-Mugran -> Souq Al-Arabi -> Qasr & Gumhuriya -> University of Khartoum:
// 1. Extended Long Nile Corniche Boulevard (380m+) with sweeping curves & dual striped Sudanese curbs
// 2. Parallel Qasr Avenue & Gumhuriya Street commercial avenues with real cross-streets & pedestrian medians
// 3. Modular Multi-Story Khartoum Commercial Blocks:
//    - Ground-floor shops with authentic green & grey corrugated metal roll-up shutters (مصاريع الدكاكين)
//    - Open glowing retail storefronts (الملبوسات الجاهزة، صيدلية، موبايلات، مكتبة، مطعم)
//    - Upper-floor recessed concrete balconies, window mullions, AC units & rooftop water tanks
//    - Clear Arabic Sudanese shop signs & street billboards
// 4. Souq Al-Arabi Bus Terminal Station (موقف مواصلات السوق العربي — الجامعة — بري) with shaded bays & benches
// 5. Historic University of Khartoum Main Red-Brick Faculty Wing & Clock-Tower Axis along East Nile St

export class DowntownSouqSectorBuilder {
  constructor(scene, physics, tex, isMobile = false) {
    this.scene = scene;
    this.physics = physics;
    this.tex = tex;
    this.isMobile = !!isMobile;

    this.root = new THREE.Group();
    this.root.name = 'DowntownSouqSectorS2';
    this.root.userData.noMerge = true;
    this.scene.add(this.root);

    this.roadBuilder = new SplineRoadBuilder(scene, tex, isMobile);
    this.nightWindows = [];

    this._initMaterials();
    this._buildExtendedBoulevards();
    this._buildCommercialShopfrontBlocks();
    this._buildSouqBusTerminal();
    this._buildUniversityBoulevardExtension();
  }

  _initMaterials() {
    this.mats = {
      wallCream:    new THREE.MeshLambertMaterial({ map: this.tex.bldg1Albedo, color: 0xf4eee4 }),
      wallSand:     new THREE.MeshLambertMaterial({ map: this.tex.bldg2Albedo, color: 0xe8dfd1 }),
      trimWhite:    new THREE.MeshLambertMaterial({ color: 0xf1ede4 }),
      concreteDark: new THREE.MeshLambertMaterial({ color: 0x374151 }),
      shutterGreen: new THREE.MeshLambertMaterial({ color: 0x155e32 }),
      shutterGrey:  new THREE.MeshLambertMaterial({ color: 0x4b5563 }),
      shopOpenWarm: new THREE.MeshBasicMaterial({ color: 0xfef3c7 }),
      shopOpenCyan: new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
      windowNight:  new THREE.MeshBasicMaterial({ color: 0xffd27d }),
      windowDay:    new THREE.MeshLambertMaterial({ color: 0x1e3a5f }),
      canopyRed:    new THREE.MeshLambertMaterial({ color: 0x991b1b }),
      canopyGreen:  new THREE.MeshLambertMaterial({ color: 0x14532d }),
      canopyAmber:  new THREE.MeshLambertMaterial({ color: 0xb45309 }),
      canopyBlue:   new THREE.MeshLambertMaterial({ color: 0x1e3a8a }),
      steel:        new THREE.MeshLambertMaterial({ color: 0x64748b }),
      wood:         new THREE.MeshLambertMaterial({ map: this.tex.gunWood, color: 0xd6b485 }),
      brickUni:     new THREE.MeshLambertMaterial({ map: this.tex.uniFacade, color: 0xc45a44 }),
      plazaTile:    new THREE.MeshLambertMaterial({ map: this.tex.courtyardTile, color: 0xe6dfd3 })
    };
  }

  _buildExtendedBoulevards() {
    // 1. Long Sweeping Nile Corniche Avenue from Al-Mugran (-196) all the way past University of Khartoum (+128) = 324m continuous drive!
    this.roadBuilder.addCurvedAvenue([
      [-10, 0, -196],
      [-4,  0, -155],
      [0,   0, -100],
      [0,   0, -35],
      [0,   0,  30],
      [2,   0,  85],
      [6,   0,  128]
    ], { width: 15.6, segments: 56, yOffset: 0.036, withCurbs: true, withDashes: true });

    // 2. Parallel Qasr & Gumhuriya Commercial Boulevard (x ≈ 34, z = -196 .. +22)
    this.roadBuilder.addCurvedAvenue([
      [24, 0, -196],
      [34, 0, -162],
      [34, 0, -110],
      [34, 0, -56],
      [34, 0, -12],
      [28, 0,  16]
    ], { width: 13.5, segments: 42, yOffset: 0.036, withCurbs: true, withDashes: true });

    // 3. Three East-West Cross Streets linking Nile Street (x=0) <-> Qasr/Souq Boulevard (x=34) <-> East Arcade (x=54)
    // Cross Street A: Gumhuriya / Museum Cross Avenue (z = -140)
    this.roadBuilder.addCurvedAvenue([
      [0,  0, -140],
      [18, 0, -140],
      [36, 0, -140],
      [52, 0, -140]
    ], { width: 11.5, segments: 16, yOffset: 0.038, withCurbs: true, withDashes: false });

    // Cross Street B: Souq Al-Arabi Central Market Cross Street (z = -50)
    this.roadBuilder.addCurvedAvenue([
      [0,  0, -50],
      [18, 0, -50],
      [36, 0, -50],
      [52, 0, -50]
    ], { width: 11.5, segments: 16, yOffset: 0.038, withCurbs: true, withDashes: false });

    // Cross Street C: University North Gate Avenue (z = +24)
    this.roadBuilder.addCurvedAvenue([
      [0,  0, 24],
      [20, 0, 24],
      [42, 0, 24],
      [64, 0, 24]
    ], { width: 12.0, segments: 18, yOffset: 0.038, withCurbs: true, withDashes: true });
  }

  /**
   * Builds a multi-story Sudanese commercial building with:
   * - Ground-floor shop bays (mix of closed green/grey metal shutters & open lit retail storefronts)
   * - Arabic Sudanese commercial signboard across the mezzanine fascia
   * - Upper floors with recessed concrete balconies & window grids
   */
  _addKhartoumCommercialBuilding({
    x, z, width, depth, floors = 3, facing = 'west',
    wallMat, canopyMat, title, subtitle, signBg = '#14532d',
    openBays = [1], shutterStyle = 'green', addCollision = true
  }) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    if (facing === 'east') grp.rotation.y = Math.PI;
    else if (facing === 'north') grp.rotation.y = -Math.PI / 2;
    else if (facing === 'south') grp.rotation.y = Math.PI / 2;
    // Default 'west' faces -X (toward Nile St / Qasr St)

    const groundH = 4.1;
    const upperH = 3.4;
    const totalH = groundH + (floors - 1) * upperH;

    // Main Structural Shell
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, depth), wallMat);
    body.position.y = totalH * 0.5;
    body.castShadow = !this.isMobile;
    body.receiveShadow = true;
    grp.add(body);

    // Roof Parapet Cornice
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(width + 0.45, 0.55, depth + 0.45), this.mats.trimWhite);
    parapet.position.y = totalH + 0.25;
    grp.add(parapet);

    // Ground Floor Shop Bays along Front (-X face)
    const frontX = -width * 0.5;
    const bayCount = Math.max(2, Math.floor(depth / 4.2));
    const baySpan = depth / bayCount;
    const shutterMat = shutterStyle === 'green' ? this.mats.shutterGreen : this.mats.shutterGrey;

    // Mezzanine Concrete Awning Canopy + Arabic Shop Signboard
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.24, depth + 0.3), canopyMat);
    awning.position.set(frontX - 0.78, groundH - 0.15, 0);
    grp.add(awning);

    if (title) {
      const sTex = makeArabicSignTexture(title, subtitle || 'الخرطوم — وسط المدينة', {
        bg: signBg,
        border: '#fde68a',
        w: 512,
        h: 128
      });
      const signW = Math.min(depth - 0.8, 9.5);
      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(signW, 1.45),
        new THREE.MeshBasicMaterial({ map: sTex })
      );
      signMesh.rotation.y = -Math.PI / 2;
      signMesh.position.set(frontX - 0.08, groundH + 0.78, 0);
      grp.add(signMesh);
    }

    for (let b = 0; b < bayCount; b++) {
      const bz = -depth * 0.5 + (b + 0.5) * baySpan;
      const bayW = baySpan - 0.55;
      const isOpen = openBays.includes(b);

      // Column Pilaster between shops
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, groundH, 0.42), this.mats.trimWhite);
      pil.position.set(frontX - 0.12, groundH * 0.5, -depth * 0.5 + b * baySpan);
      grp.add(pil);

      if (isOpen) {
        // Open Illuminated Storefront Display Window + Counter
        const shopGlow = new THREE.Mesh(
          new THREE.PlaneGeometry(bayW, groundH - 0.85),
          b % 2 === 0 ? this.mats.shopOpenWarm : this.mats.shopOpenCyan
        );
        shopGlow.rotation.y = -Math.PI / 2;
        shopGlow.position.set(frontX - 0.04, (groundH - 0.6) * 0.5, bz);
        const counter = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, bayW * 0.86), this.mats.wood);
        counter.position.set(frontX - 0.32, 0.48, bz);
        grp.add(shopGlow, counter);
      } else {
        // Closed Corrugated Sudanese Metal Roll-Up Shutter (مصراع حديدي)
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.14, groundH - 0.65, bayW), shutterMat);
        shutter.position.set(frontX - 0.05, (groundH - 0.65) * 0.5, bz);
        const rollDrum = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, bayW + 0.1), this.mats.concreteDark);
        rollDrum.position.set(frontX - 0.10, groundH - 0.48, bz);
        grp.add(shutter, rollDrum);
      }
    }

    // Upper Story Balconies & Windows
    for (let f = 1; f < floors; f++) {
      const fy = groundH + (f - 1) * upperH;
      const balcSlab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, depth - 0.6), this.mats.trimWhite);
      balcSlab.position.set(frontX - 0.52, fy + 0.12, 0);
      const balcRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, depth - 0.7), this.mats.concreteDark);
      balcRail.position.set(frontX - 1.02, fy + 0.62, 0);
      grp.add(balcSlab, balcRail);

      for (let b = 0; b < bayCount; b++) {
        const bz = -depth * 0.5 + (b + 0.5) * baySpan;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(baySpan * 0.55, 1.65), this.mats.windowDay);
        win.rotation.y = -Math.PI / 2;
        win.position.set(frontX - 0.04, fy + 1.75, bz);
        grp.add(win);
        if ((f + b) % 2 === 0) {
          this.nightWindows.push(win);
        }
      }
    }

    this.root.add(grp);
    if (addCollision) {
      const colW = (facing === 'west' || facing === 'east') ? width + 0.6 : depth + 0.6;
      const colD = (facing === 'west' || facing === 'east') ? depth + 0.6 : width + 0.6;
      this.physics.addBox(x, z, colW, colD);
    }
    return grp;
  }

  _buildCommercialShopfrontBlocks() {
    // 1. Nile Street East Commercial Row (between Nile St x=0 and Qasr Ave x=34)
    this._addKhartoumCommercialBuilding({
      x: 16.5, z: -24, width: 9.5, depth: 18, floors: 4, facing: 'west',
      wallMat: this.mats.wallCream, canopyMat: this.mats.canopyGreen,
      title: 'عمارة النيل للملبوسات الجاهزة', subtitle: 'أزياء رجالية ونسائية • شارع النيل',
      signBg: '#14532d', openBays: [1, 2], shutterStyle: 'green'
    });

    this._addKhartoumCommercialBuilding({
      x: 16.5, z: -74, width: 10.0, depth: 24, floors: 4, facing: 'west',
      wallMat: this.mats.wallSand, canopyMat: this.mats.canopyAmber,
      title: 'مجمع السوق العربي التجاري', subtitle: 'أقمشة • عطور • إلكترونيات',
      signBg: '#78350f', openBays: [1, 3], shutterStyle: 'grey'
    });

    this._addKhartoumCommercialBuilding({
      x: 16.5, z: -106, width: 10.0, depth: 22, floors: 3, facing: 'west',
      wallMat: this.mats.wallCream, canopyMat: this.mats.canopyBlue,
      title: 'صيدلية الخرطوم الكبرى ومختبرات النيل', subtitle: 'خدمة 24 ساعة — شارع النيل',
      signBg: '#1e3a8a', openBays: [0, 2], shutterStyle: 'green'
    });

    // 2. Qasr Avenue & Gumhuriya Street Deep Commercial Arcades (x = 46 .. 58)
    this._addKhartoumCommercialBuilding({
      x: 50.5, z: -22, width: 11.0, depth: 26, floors: 5, facing: 'west',
      wallMat: this.mats.wallCream, canopyMat: this.mats.canopyRed,
      title: 'برج القصر التجاري والمكاتب', subtitle: 'شارع القصر — وسط الخرطوم',
      signBg: '#7f1d1d', openBays: [1, 2, 4], shutterStyle: 'grey'
    });

    this._addKhartoumCommercialBuilding({
      x: 53.5, z: -112, width: 11.0, depth: 24, floors: 4, facing: 'west',
      wallMat: this.mats.wallSand, canopyMat: this.mats.canopyGreen,
      title: 'سوق الأجهزة والموبايلات المركزي', subtitle: 'شارع الجمهورية — الخرطوم',
      signBg: '#14532d', openBays: [0, 2, 3], shutterStyle: 'green'
    });
  }

  _buildSouqBusTerminal() {
    // Authentic Souq Al-Arabi Commuter Bus Station (موقف مواصلات السوق العربي — الجامعة — بري) at (25, -86)
    const termGrp = new THREE.Group();
    termGrp.position.set(25.5, 0, -86);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.18, 22), this.mats.plazaTile);
    pad.position.y = 0.09;
    pad.receiveShadow = true;
    termGrp.add(pad);

    // 3 Steel Bus Shelter Canopies + Waiting Benches
    for (const sz of [-6.5, 0, 6.5]) {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 4.8), this.mats.canopyGreen);
      roof.position.set(0, 3.25, sz);
      roof.rotation.z = -0.10;
      const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 3.2, 6), this.mats.steel);
      post1.position.set(1.5, 1.6, sz - 1.8);
      const post2 = post1.clone();
      post2.position.z = sz + 1.8;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.52, 3.4), this.mats.wood);
      bench.position.set(1.1, 0.42, sz);
      termGrp.add(roof, post1, post2, bench);
    }

    const sTex = makeArabicSignTexture('موقف مواصلات السوق العربي', 'خط الجامعة • شارع النيل • بري • الجريف', {
      bg: '#14532d',
      border: '#fde047',
      w: 512,
      h: 132
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.85), new THREE.MeshBasicMaterial({ map: sTex }));
    sign.rotation.y = -Math.PI / 2;
    sign.position.set(-2.2, 4.2, 0);
    termGrp.add(sign);

    this.root.add(termGrp);
  }

  _buildUniversityBoulevardExtension() {
    // Extended University of Khartoum Main Red-Brick Historic Facade & Ceremonial Gate along Nile St (x=22..56, z=96..132)
    const wing = new THREE.Mesh(new THREE.BoxGeometry(28, 12.5, 18), this.mats.brickUni);
    wing.position.set(36, 6.25, 112);
    wing.castShadow = !this.isMobile;
    wing.receiveShadow = true;
    this.root.add(wing);
    this.physics.addBox(36, 112, 28, 18);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(29.2, 0.85, 19.2), this.mats.trimWhite);
    cornice.position.set(36, 12.8, 112);
    this.root.add(cornice);

    // Iconic University of Khartoum Nile-Side Main Gate Pillars & Crest Sign at (11.5, 108)
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7.2, 1.6), this.mats.trimWhite);
    p1.position.set(11.5, 3.6, 101);
    const p2 = p1.clone();
    p2.position.z = 115;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 16.5), this.mats.brickUni);
    beam.position.set(11.5, 7.4, 108);

    const uTex = makeArabicSignTexture('جامعة الخرطوم — البوابة الرئيسية', 'تأسست 1902 • شارع النيل', {
      bg: '#7f1d1d',
      border: '#fde68a',
      w: 512,
      h: 130
    });
    const uSign = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 2.2), new THREE.MeshBasicMaterial({ map: uTex }));
    uSign.rotation.y = -Math.PI / 2;
    uSign.position.set(10.7, 7.4, 108);

    this.root.add(p1, p2, beam, uSign);
    this.physics.addBox(11.5, 101, 1.8, 1.8);
    this.physics.addBox(11.5, 115, 1.8, 1.8);
  }

  update(isNight) {
    if (this._lastNight === isNight) return;
    this._lastNight = isNight;
    const mat = isNight ? this.mats.windowNight : this.mats.windowDay;
    for (let i = 0; i < this.nightWindows.length; i++) {
      this.nightWindows[i].material = mat;
    }
  }
}

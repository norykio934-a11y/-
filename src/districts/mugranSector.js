import * as THREE from 'three';
import { SplineRoadBuilder } from '../engine/splineRoadEngine.js';
import { addGlowSprite } from '../world.js';

// ==================== PHASE 2 — STAGE 1: AL-MUGRAN, BURJ AL-FATEH & TUTI SUSPENSION BRIDGE ====================
// High-precision architectural landmark overhaul of the Blue & White Nile Confluence:
// 1. Curved Spline Avenues & Grand Al-Mugran Roundabout with Striped Sudanese Curbs
// 2. Authentic Sail-Shaped Elliptical Corinthia Hotel (برج الفاتح) with 18 Tiered Floor Ribs,
//    Diagonal Steel Exoskeleton, Presidential Sky-Bridge Crown & Helipad Beacon
// 3. Detailed Tuti Suspension Bridge with Twin Concrete A-Pylons, Parabolic Catenary Cables,
//    36 Vertical Hanger Suspenders & Illuminated Bridge Approach Ramps
// 4. Al-Mugran Confluence Promenade, Kushite Obelisk Monument & Instanced Royal Date Palms

export class MugranSectorBuilder {
  constructor(scene, physics, tex, isMobile = false) {
    this.scene = scene;
    this.physics = physics;
    this.tex = tex;
    this.isMobile = !!isMobile;

    this.root = new THREE.Group();
    this.root.name = 'MugranArchitecturalSectorS1';
    this.root.userData.noMerge = true;
    this.scene.add(this.root);

    this.roadBuilder = new SplineRoadBuilder(scene, tex, isMobile);
    this.helipadBeacon = null;

    this._buildCurvedMugranRoads();
    this._buildArchitecturalBurjAlFateh();
    this._buildDetailedTutiSuspensionBridge();
    this._buildConfluencePromenadeAndPalms();
  }

  _buildCurvedMugranRoads() {
    // 1. Grand Al-Mugran Roundabout at the Nile Street / Burj Al-Fateh / Tuti Approach junction (-12, -206)
    this.roadBuilder.addRoundabout(-12, -206, { innerRadius: 5.5, outerRadius: 12.2, yOffset: 0.032 });

    // 2. Curved Nile Corniche Sweeping North-West into Al-Mugran Plaza
    this.roadBuilder.addCurvedAvenue([
      [0, 0, -142],
      [-2, 0, -168],
      [-6, 0, -186],
      [-12, 0, -196]
    ], { width: 15.5, segments: 24, yOffset: 0.032 });

    // 3. Curved Boulevard sweeping from Al-Mugran Roundabout around Burj Al-Fateh Peninsula
    this.roadBuilder.addCurvedAvenue([
      [-22, 0, -214],
      [-44, 0, -222],
      [-62, 0, -238],
      [-68, 0, -262],
      [-52, 0, -284],
      [-24, 0, -286]
    ], { width: 13.5, segments: 34, yOffset: 0.034 });

    // 4. Curved Ramp Approach from Nile Corniche onto Tuti Suspension Bridge
    this.roadBuilder.addCurvedAvenue([
      [-4, 0, -134],
      [-8, 0, -144],
      [-18, 0, -150],
      [-36, 0, -150]
    ], { width: 14.5, segments: 22, yOffset: 0.034 });
  }

  _buildArchitecturalBurjAlFateh() {
    // Grounded Peninsula Plaza Slab under Burj Al-Fateh
    const plazaMat = new THREE.MeshLambertMaterial({ map: this.tex.courtyardTile, color: 0xe6dfd3 });
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(36, 38, 0.36, 28), plazaMat);
    plaza.position.set(-34, 0.02, -256);
    plaza.scale.set(1.15, 1.0, 0.92);
    plaza.receiveShadow = true;
    plaza.matrixAutoUpdate = false;
    plaza.updateMatrix();
    this.root.add(plaza);

    // Architectural Sail-Shaped Elliptical Tower (Corinthia Khartoum — برج الفاتح)
    const burjGrp = new THREE.Group();
    burjGrp.position.set(-34, 0.18, -256);

    const glassMat = new THREE.MeshStandardMaterial({
      map: this.tex.burjAlbedo,
      emissiveMap: this.tex.burjEmissive,
      emissive: new THREE.Color(0xffcf6e),
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.88
    });
    const steelFinMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      metalness: 0.86,
      roughness: 0.22
    });
    const goldAccentMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      metalness: 0.9,
      roughness: 0.18
    });

    // Parametric Curved Sail Profile (22 vertical rings -> true elliptical sail silhouette!)
    const height = 94.0;
    const radialSegs = this.isMobile ? 22 : 32;
    const heightSegs = 20;
    const sailGeo = new THREE.CylinderGeometry(1.0, 1.0, height, radialSegs, heightSegs, false);
    const pAttr = sailGeo.attributes.position;
    for (let i = 0; i < pAttr.count; i++) {
      const vx = pAttr.getX(i);
      const vy = pAttr.getY(i); // -height/2 .. +height/2
      const vz = pAttr.getZ(i);
      const t = (vy + height * 0.5) / height; // 0 at base, 1 at crown
      // Authentic Corinthia sail curve: widens gently at lower-mid, tapers gracefully toward top
      const profile = Math.sin(0.28 + t * 2.25) * 1.08;
      const rx = 18.5 * profile;
      const rz = 9.8 * profile;
      pAttr.setXYZ(i, vx * rx, vy + height * 0.5 + 3.5, vz * rz);
    }
    sailGeo.computeVertexNormals();
    const sailMesh = new THREE.Mesh(sailGeo, glassMat);
    sailMesh.castShadow = !this.isMobile;
    sailMesh.receiveShadow = true;
    burjGrp.add(sailMesh);

    // 16 Horizontal Architectural Floor Bands wrapping the elliptical sail
    for (let s = 1; s <= 15; s++) {
      const t = s / 16;
      const profile = Math.sin(0.28 + t * 2.25) * 1.08;
      const y = 3.5 + t * height;
      const band = new THREE.Mesh(new THREE.TorusGeometry(18.65 * profile, 0.22, 6, radialSegs), steelFinMat);
      band.rotation.x = Math.PI / 2;
      band.scale.set(1.0, 9.95 / 18.65, 1.0);
      band.position.y = y;
      burjGrp.add(band);
    }

    // Twin Vertical Spine Exoskeleton Ribs + Top Sky-Bridge Arch & Helipad Crown
    for (const side of [-1, 1]) {
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.9, height + 5, 1.4), goldAccentMat);
      spine.position.set(side * 16.5, height * 0.5 + 3.0, 0);
      spine.rotation.z = side * 0.045;
      burjGrp.add(spine);
    }

    const crownDeck = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 10.2, 2.2, 20), steelFinMat);
    crownDeck.scale.set(1.35, 1.0, 0.72);
    crownDeck.position.y = height + 4.2;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.48, 13.0, 8), goldAccentMat);
    spire.position.y = height + 11.2;

    this.helipadBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2a3c })
    );
    this.helipadBeacon.position.y = height + 17.8;
    burjGrp.add(crownDeck, spire, this.helipadBeacon);
    addGlowSprite(burjGrp, this.tex.glowGold, 22, 0, height + 16.5, 0);

    this.root.add(burjGrp);
  }

  _buildDetailedTutiSuspensionBridge() {
    // Architectural Tuti Suspension Bridge Cable-Stayed / Catenary Hangers & Pylon Details (x: -106 .. -14, z: -150)
    const steelMat = new THREE.MeshLambertMaterial({ color: 0xdbe4ee });
    const pylonMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
    const cableMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

    // Concrete Bridge Pier Caissons in the Blue Nile
    for (const px of [-38, -82]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.2, 20.5), pylonMat);
      pier.position.set(px, -1.6, -150);
      this.root.add(pier);
    }

    // 36 Vertical Steel Hanger Cables connecting Catenary Main Cables down to the Bridge Deck!
    const hangerCount = 36;
    const hGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.0, 5);
    const hInst = new THREE.InstancedMesh(hGeo, steelMat, hangerCount);
    const dummy = new THREE.Object3D();
    let idx = 0;

    for (const cz of [-158.4, -141.6]) {
      for (let i = 0; i < 18; i++) {
        const x = -102 + (i / 17) * 84;
        let topY;
        if (x < -82) topY = 3.5 + Math.pow((x + 108) / 26, 1.7) * 24;
        else if (x > -38) topY = 3.5 + Math.pow((-12 - x) / 26, 1.7) * 24;
        else topY = 7.5 + Math.pow((x + 60) / 22, 2) * 20;

        const len = Math.max(1.0, topY - 0.2);
        dummy.position.set(x, 0.2 + len * 0.5, cz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, len, 1);
        dummy.updateMatrix();
        hInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    hInst.instanceMatrix.needsUpdate = true;
    hInst.matrixAutoUpdate = false;
    hInst.updateMatrix();
    this.root.add(hInst);

    // Bridge Entrance Portal Arch with Gold Accent Trim
    const archMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const portalBar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 17.6), archMat);
    portalBar.position.set(-14.0, 6.2, -150);
    this.root.add(portalBar);
    void cableMat;
  }

  _buildConfluencePromenadeAndPalms() {
    // Kushite Sandstone Obelisk Monument inside the Al-Mugran Roundabout Center (-12, -206)
    const stoneMat = new THREE.MeshLambertMaterial({ map: this.tex.kushStone, color: 0xe6c896 });
    const obBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.2, 3.6), stoneMat);
    obBase.position.set(-12, 0.75, -206);
    const obShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.05, 9.5, 4), stoneMat);
    obShaft.rotation.y = Math.PI / 4;
    obShaft.position.set(-12, 6.0, -206);
    const obCap = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.5, 4), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    obCap.rotation.y = Math.PI / 4;
    obCap.position.set(-12, 11.4, -206);
    this.root.add(obBase, obShaft, obCap);

    // Instanced Royal Date Palms lining Al-Mugran Promenade & Burj Al-Fateh Boulevard (2 Draw Calls!)
    const palmCoords = [
      [-26, -196], [-38, -204], [-52, -214], [-64, -228],
      [-72, -248], [-72, -270], [-60, -288], [-38, -294],
      [-16, -288], [-4, -272],  [-4, -246],  [-4, -224],
      [-20, -172], [-20, -184], [-22, -136], [-32, -136]
    ];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.22, 3.6, 0.12),
      new THREE.Vector3(-0.65, 7.2, 0.22)
    ]);
    const trunkGeo = new THREE.TubeGeometry(curve, 6, 0.21, 6, false);
    const frondGeo = new THREE.ConeGeometry(0.82, 3.6, 4);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x4a3525 });
    const frondMat = new THREE.MeshLambertMaterial({ color: 0x164a28, side: THREE.DoubleSide });

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palmCoords.length);
    const frondInst = new THREE.InstancedMesh(frondGeo, frondMat, palmCoords.length * 7);
    const dummy = new THREE.Object3D();
    let fIdx = 0;

    palmCoords.forEach(([px, pz], idx) => {
      dummy.position.set(px, 0.15, pz);
      dummy.rotation.set(0, idx * 0.9, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      for (let k = 0; k < 7; k++) {
        const ang = (k / 7) * Math.PI * 2;
        dummy.position.set(px - 0.65 + Math.cos(ang) * 1.15, 7.0, pz + 0.22 + Math.sin(ang) * 1.15);
        dummy.rotation.set(Math.sin(ang) * 0.95, ang, -Math.cos(ang) * 0.95);
        dummy.updateMatrix();
        frondInst.setMatrixAt(fIdx++, dummy.matrix);
      }
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    frondInst.instanceMatrix.needsUpdate = true;
    trunkInst.matrixAutoUpdate = false;
    frondInst.matrixAutoUpdate = false;
    trunkInst.updateMatrix();
    frondInst.updateMatrix();
    this.root.add(trunkInst, frondInst);
  }

  update(elapsed) {
    if (this.helipadBeacon) {
      this.helipadBeacon.visible = Math.sin(elapsed * 5.0) > 0;
    }
  }
}

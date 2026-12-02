import * as THREE from 'three';

// ==================== PHASE 2: SPLINE CURVED ROAD & SUDANESE CURB ENGINE ====================
// Builds real curved avenues, roundabouts, bridge approaches, striped Sudanese curbs
// (black/white & black/yellow), dashed centerlines & Instanced palm medians!

export class SplineRoadBuilder {
  constructor(scene, tex, isMobile = false) {
    this.scene = scene;
    this.tex = tex;
    this.isMobile = !!isMobile;

    this.root = new THREE.Group();
    this.root.name = 'KhartoumSplineRoadsRoot';
    this.root.userData.noMerge = true;
    this.scene.add(this.root);

    this.asphaltMat = new THREE.MeshStandardMaterial({
      map: tex.asphaltAlbedo,
      normalMap: tex.asphaltNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: tex.asphaltRough,
      roughness: 0.92,
      metalness: 0.22
    });
    this.asphaltMat.userData = { keepGlossy: true };

    this.curbMat = new THREE.MeshLambertMaterial({
      map: tex.curbAlbedo,
      color: 0xf4f4f6
    });

    this.dashMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });

    this.medianGrassMat = new THREE.MeshLambertMaterial({
      color: 0x1e5c2b
    });
  }

  /**
   * Builds a smooth curved road ribbon + dual Sudanese striped curbs + center dashed markings
   * points: Array of [x, y, z]
   */
  addCurvedAvenue(points, {
    width = 14.0,
    segments = 44,
    yOffset = 0.032,
    withCurbs = true,
    withDashes = true,
    medianWidth = 0.0
  } = {}) {
    const vecs = points.map((p) => new THREE.Vector3(p[0], p[1] + yOffset, p[2]));
    const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.45);
    const totalLen = curve.getLength();
    const segs = this.isMobile ? Math.max(16, Math.round(segments * 0.72)) : segments;

    const halfW = width * 0.5;
    const pos = [];
    const nrm = [];
    const uvs = [];
    const idx = [];

    const curbPos = [];
    const curbNrm = [];
    const curbUvs = [];
    const curbIdx = [];

    const up = new THREE.Vector3(0, 1, 0);
    const pt = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const right = new THREE.Vector3();

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      curve.getPointAt(t, pt);
      curve.getTangentAt(t, tan).normalize();
      right.crossVectors(tan, up).normalize();

      const distAlong = t * totalLen;
      const vCoord = distAlong * 0.14;

      const lx = pt.x - right.x * halfW;
      const lz = pt.z - right.z * halfW;
      const rx = pt.x + right.x * halfW;
      const rz = pt.z + right.z * halfW;

      pos.push(lx, pt.y, lz, rx, pt.y, rz);
      nrm.push(0, 1, 0, 0, 1, 0);
      uvs.push(0, vCoord, 1, vCoord);

      if (i < segs) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }

      if (withCurbs) {
        const cW = 0.48;
        const cH = 0.22;
        const cUv = distAlong * 0.45;
        // Left & Right raised Sudanese striped curbs
        for (const side of [-1, 1]) {
          const inner = side * halfW;
          const outer = side * (halfW + cW);
          const ix = pt.x + right.x * inner;
          const iz = pt.z + right.z * inner;
          const ox = pt.x + right.x * outer;
          const oz = pt.z + right.z * outer;

          const cBase = curbPos.length / 3;
          curbPos.push(
            ix, pt.y, iz,
            ix, pt.y + cH, iz,
            ox, pt.y + cH, oz,
            ox, pt.y, oz
          );
          curbNrm.push(
            -side * right.x, 0.2, -side * right.z,
            0, 1, 0,
            0, 1, 0,
            side * right.x, 0.2, side * right.z
          );
          curbUvs.push(0, cUv, 0.35, cUv, 0.7, cUv, 1.0, cUv);

          if (i < segs) {
            const nxt = cBase + 4;
            for (let k = 0; k < 3; k++) {
              curbIdx.push(cBase + k, cBase + k + 1, nxt + k, cBase + k + 1, nxt + k + 1, nxt + k);
            }
          }
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    const roadMesh = new THREE.Mesh(geo, this.asphaltMat);
    roadMesh.receiveShadow = true;
    roadMesh.matrixAutoUpdate = false;
    roadMesh.updateMatrix();
    this.root.add(roadMesh);

    if (withCurbs && curbPos.length > 0) {
      const cGeo = new THREE.BufferGeometry();
      cGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
      cGeo.setAttribute('normal', new THREE.Float32BufferAttribute(curbNrm, 3));
      cGeo.setAttribute('uv', new THREE.Float32BufferAttribute(curbUvs, 2));
      cGeo.setIndex(curbIdx);
      const cMesh = new THREE.Mesh(cGeo, this.curbMat);
      cMesh.matrixAutoUpdate = false;
      cMesh.updateMatrix();
      this.root.add(cMesh);
    }

    // Batched Center Dashed Lane Markings (1 InstancedMesh Draw Call per avenue!)
    if (withDashes && totalLen > 12) {
      const dashCount = Math.max(2, Math.floor(totalLen / 8.5));
      const dGeo = new THREE.PlaneGeometry(0.34, 3.6);
      dGeo.rotateX(-Math.PI / 2);
      const dInst = new THREE.InstancedMesh(dGeo, this.dashMat, dashCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < dashCount; i++) {
        const u = (i + 0.5) / dashCount;
        curve.getPointAt(u, pt);
        curve.getTangentAt(u, tan).normalize();
        dummy.position.set(pt.x, pt.y + 0.016, pt.z);
        dummy.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dInst.setMatrixAt(i, dummy.matrix);
      }
      dInst.instanceMatrix.needsUpdate = true;
      dInst.matrixAutoUpdate = false;
      dInst.updateMatrix();
      this.root.add(dInst);
    }

    return curve;
  }

  /**
   * Builds a sculpted Roundabout / Intersection Ring with a landscaped Khartoum central island
   */
  addRoundabout(cx, cz, { innerRadius = 11.5, outerRadius = 21.5, yOffset = 0.032 } = {}) {
    const segs = this.isMobile ? 28 : 40;
    const ringGeo = new THREE.RingGeometry(innerRadius, outerRadius, segs);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, this.asphaltMat);
    ringMesh.position.set(cx, yOffset, cz);
    ringMesh.receiveShadow = true;
    ringMesh.matrixAutoUpdate = false;
    ringMesh.updateMatrix();
    this.root.add(ringMesh);

    const outerCurb = new THREE.RingGeometry(outerRadius, outerRadius + 0.55, segs);
    outerCurb.rotateX(-Math.PI / 2);
    const ocMesh = new THREE.Mesh(outerCurb, this.curbMat);
    ocMesh.position.set(cx, yOffset + 0.06, cz);
    ocMesh.matrixAutoUpdate = false;
    ocMesh.updateMatrix();
    this.root.add(ocMesh);

    const innerCurb = new THREE.RingGeometry(innerRadius - 0.55, innerRadius, segs);
    innerCurb.rotateX(-Math.PI / 2);
    const icMesh = new THREE.Mesh(innerCurb, this.curbMat);
    icMesh.position.set(cx, yOffset + 0.08, cz);
    icMesh.matrixAutoUpdate = false;
    icMesh.updateMatrix();
    this.root.add(icMesh);

    const islandGeo = new THREE.CircleGeometry(innerRadius - 0.5, segs);
    islandGeo.rotateX(-Math.PI / 2);
    const islandMesh = new THREE.Mesh(islandGeo, this.medianGrassMat);
    islandMesh.position.set(cx, yOffset + 0.05, cz);
    islandMesh.matrixAutoUpdate = false;
    islandMesh.updateMatrix();
    this.root.add(islandMesh);
  }
}

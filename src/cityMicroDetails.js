import * as THREE from 'three';

// ==================== V49 KHARTOUM INSTANCED STREET MICRO-DETAILS ====================
// Adds rich, grounded open-world details across Al-Nasr, Share'a 105, Nile St, Souq,
// University, Manshiya Bridge & Omdurman using ONLY 6 GPU InstancedMesh draw calls total!
// Zero performance hit even on budget Android phones (Redmi A3x / Mali / PowerVR)!

export class KhartoumMicroDetails {
  constructor(scene, tex, isMobile = false) {
    this.scene = scene;
    this.tex = tex;
    this.isMobile = !!isMobile;

    this.root = new THREE.Group();
    this.root.name = 'KhartoumMicroDetailsRoot';
    this.root.userData.noMerge = true;
    this.scene.add(this.root);

    this.nightLanternInst = null;
    this.nightLanternMat = null;

    this._buildAllInstancedProps();
  }

  _buildAllInstancedProps() {
    const dummy = new THREE.Object3D();

    // 1. Concrete Khartoum Road Barriers
    const barrierCoords = [
      [219.8, 22, 0], [219.8, 25.5, 0], [236.2, -16, 0], [236.2, -19.5, 0],
      [219.8, -56, 0], [236.2, 48, 0], [206, 1.8, Math.PI / 2], [202.5, 1.8, Math.PI / 2],
      [138, 1.6, Math.PI / 2], [134.5, 1.6, Math.PI / 2], [138, 18.4, Math.PI / 2], [134.5, 18.4, Math.PI / 2],
      [62, 1.6, Math.PI / 2], [62, 18.4, Math.PI / 2],
      [-8.5, -18, 0], [-8.5, -21.5, 0], [8.5, -52, 0], [8.5, -55.5, 0],
      [-8.5, -118, 0], [8.5, -162, 0], [-8.5, 48, 0], [8.5, 86, 0],
      [-239.5, -134, 0], [-256.5, -166, 0], [193.5, -206, 0], [210.5, -230, 0]
    ];
    const barGeo = new THREE.BoxGeometry(0.55, 0.92, 2.8);
    const barMat = new THREE.MeshLambertMaterial({ map: this.tex.curbAlbedo, color: 0xe6e0d4 });
    const barInst = new THREE.InstancedMesh(barGeo, barMat, barrierCoords.length);
    for (let i = 0; i < barrierCoords.length; i++) {
      const [x, z, ry] = barrierCoords[i];
      dummy.position.set(x, 0.46, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      barInst.setMatrixAt(i, dummy.matrix);
    }
    barInst.instanceMatrix.needsUpdate = true;
    barInst.matrixAutoUpdate = false;
    barInst.updateMatrix();
    this.root.add(barInst);

    // 2. Sidewalk Benches
    const benchSpots = [];
    for (let z = -70; z <= 90; z += 24) {
      benchSpots.push([217.4, z, Math.PI / 2]);
      benchSpots.push([238.6, z + 10, -Math.PI / 2]);
    }
    for (let z = -150; z <= 120; z += 28) {
      benchSpots.push([-10.4, z, Math.PI / 2]);
      benchSpots.push([10.4, z + 12, -Math.PI / 2]);
    }
    const benchGeo = new THREE.BoxGeometry(0.62, 0.56, 2.2);
    const benchMat = new THREE.MeshLambertMaterial({ map: this.tex.gunWood, color: 0xd8b88c });
    const benchInst = new THREE.InstancedMesh(benchGeo, benchMat, benchSpots.length);
    for (let i = 0; i < benchSpots.length; i++) {
      const [x, z, ry] = benchSpots[i];
      dummy.position.set(x, 0.34, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      benchInst.setMatrixAt(i, dummy.matrix);
    }
    benchInst.instanceMatrix.needsUpdate = true;
    benchInst.matrixAutoUpdate = false;
    benchInst.updateMatrix();
    this.root.add(benchInst);

    // 3. Roadside Bollards
    const bollardSpots = [];
    for (let z = -40; z <= 50; z += 9) {
      bollardSpots.push([219.2, z]);
      bollardSpots.push([236.8, z]);
    }
    for (let z = -130; z <= 70; z += 14) {
      bollardSpots.push([-8.8, z]);
      bollardSpots.push([8.8, z]);
    }
    const bolGeo = new THREE.CylinderGeometry(0.10, 0.12, 0.88, 6);
    const bolMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b });
    const bolInst = new THREE.InstancedMesh(bolGeo, bolMat, bollardSpots.length);
    for (let i = 0; i < bollardSpots.length; i++) {
      dummy.position.set(bollardSpots[i][0], 0.44, bollardSpots[i][1]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bolInst.setMatrixAt(i, dummy.matrix);
    }
    bolInst.instanceMatrix.needsUpdate = true;
    bolInst.matrixAutoUpdate = false;
    bolInst.updateMatrix();
    this.root.add(bolInst);

    // 4. Rooftop Water Tanks
    const acSpots = [
      [216.8, 4.2, 28], [216.8, 7.6, 36], [216.8, 4.2, 42],
      [236.2, 4.6, -28], [236.2, 8.2, -38], [236.2, 5.0, 48],
      [15.6, 5.2, -22], [15.6, 9.8, -32], [15.6, 6.2, -78], [15.6, 11.4, -92],
      [-15.6, 5.8, -56], [-15.6, 10.2, -70], [15.6, 6.0, -138], [15.6, 12.0, -152],
      [263.5, 4.9, 6.0], [268.0, 4.9, 14.5]
    ];
    const tankGeo = new THREE.CylinderGeometry(0.68, 0.72, 1.35, 8);
    const tankMat = new THREE.MeshLambertMaterial({ color: 0xdbe4ee });
    const tankInst = new THREE.InstancedMesh(tankGeo, tankMat, acSpots.length);
    for (let i = 0; i < acSpots.length; i++) {
      const [x, y, z] = acSpots[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tankInst.setMatrixAt(i, dummy.matrix);
    }
    tankInst.instanceMatrix.needsUpdate = true;
    tankInst.matrixAutoUpdate = false;
    tankInst.updateMatrix();
    this.root.add(tankInst);

    // 5. Sudanese Market Shade Awnings
    const awningSpots = [
      [217.0, 3.6, 30, 0xb91c1c], [217.0, 3.6, 38, 0x0f766e],
      [239.0, 3.6, -32, 0xd97706], [239.0, 3.6, -40, 0x1d4ed8],
      [16.2, 3.6, -78, 0xb91c1c], [16.2, 3.6, -86, 0x15803d], [16.2, 3.6, -94, 0xd97706],
      [-16.2, 3.6, -60, 0x0f766e], [-16.2, 3.6, -68, 0xb45309],
      [-239.0, 3.6, -142, 0xb91c1c], [-239.0, 3.6, -152, 0x15803d]
    ];
    const awnGeo = new THREE.BoxGeometry(2.6, 0.14, 5.8);
    const awnMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const awnInst = new THREE.InstancedMesh(awnGeo, awnMat, awningSpots.length);
    const tmpCol = new THREE.Color();
    for (let i = 0; i < awningSpots.length; i++) {
      const [x, y, z, hex] = awningSpots[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, x > 0 ? 0.22 : -0.22);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      awnInst.setMatrixAt(i, dummy.matrix);
      awnInst.setColorAt(i, tmpCol.setHex(hex));
    }
    awnInst.instanceMatrix.needsUpdate = true;
    if (awnInst.instanceColor) awnInst.instanceColor.needsUpdate = true;
    awnInst.matrixAutoUpdate = false;
    awnInst.updateMatrix();
    this.root.add(awnInst);

    // 6. Night-Only Warm Market & Safe House Festoon Lanterns
    const lanternSpots = [];
    for (let z = 4; z <= 16; z += 2.4) lanternSpots.push([245.5, 4.35, z]);
    for (let z = -44; z <= 44; z += 5.5) {
      lanternSpots.push([219.4, 4.4, z]);
      lanternSpots.push([236.6, 4.4, z]);
    }
    for (let z = -104; z <= -54; z += 6.0) {
      lanternSpots.push([14.5, 4.5, z]);
      lanternSpots.push([-14.5, 4.5, z]);
    }
    const lanGeo = new THREE.SphereGeometry(0.18, 6, 6);
    this.nightLanternMat = new THREE.MeshBasicMaterial({ color: 0xffcf6e });
    this.nightLanternInst = new THREE.InstancedMesh(lanGeo, this.nightLanternMat, lanternSpots.length);
    for (let i = 0; i < lanternSpots.length; i++) {
      dummy.position.set(lanternSpots[i][0], lanternSpots[i][1], lanternSpots[i][2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      this.nightLanternInst.setMatrixAt(i, dummy.matrix);
    }
    this.nightLanternInst.instanceMatrix.needsUpdate = true;
    this.nightLanternInst.visible = false;
    this.nightLanternInst.matrixAutoUpdate = false;
    this.nightLanternInst.updateMatrix();
    this.root.add(this.nightLanternInst);
  }

  update(isNight, blackoutActive = false) {
    if (this.nightLanternInst) {
      this.nightLanternInst.visible = !!(isNight && !blackoutActive);
    }
  }
}

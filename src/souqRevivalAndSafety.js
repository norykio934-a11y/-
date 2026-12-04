import * as THREE from 'three';

export class SouqRevivalAndSafety {
  constructor(scene, options = {}) {
    this.scene = scene;
    // Real Souq Al-Arabi central coordinates (x: 4..55, z: -124..-48)
    this.souqCenter = options.souqCenter || new THREE.Vector3(34, 0, -86);
    this.groundY = options.groundY ?? 0;

    this.lastSafePosition = new THREE.Vector3(246, 1.72, 10);
    this.pedestrians = [];
    this._warningEl = this._createBoundaryWarning();

    this._buildSafetyFloor();
    this._buildLivingSouq();
  }

  _createBoundaryWarning() {
    document.getElementById('world-boundary-toast')?.remove();
    const el = document.createElement('div');
    el.id = 'world-boundary-toast';
    el.style.cssText = `
      position: fixed; top: 84px; left: 50%; transform: translateX(-50%);
      background: rgba(185, 28, 28, 0.9); color: #fff; padding: 8px 16px;
      border-radius: 10px; font-family: inherit; font-weight: 700; font-size: 13px;
      z-index: 950; opacity: 0; pointer-events: none; transition: opacity 0.25s;
      border: 1px solid rgba(255,255,255,0.25); direction: rtl;
    `;
    document.body.appendChild(el);
    return el;
  }

  _showToast(msg) {
    this._warningEl.textContent = msg;
    this._warningEl.style.opacity = '1';
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this._warningEl.style.opacity = '0';
    }, 2400);
  }

  _buildSafetyFloor() {
    const floorGeo = new THREE.PlaneGeometry(90, 120);
    const floorMat = new THREE.MeshLambertMaterial({ color: 0x3b362f });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(this.souqCenter.x, this.groundY - 0.06, this.souqCenter.z);
    floor.receiveShadow = true;
    floor.name = 'souq_unified_safety_floor';
    floor.userData.noMerge = true;
    this.scene.add(floor);
  }

  _buildLivingSouq() {
    const loader = new THREE.TextureLoader();
    const rugTex = loader.load('/textures/rug_sudan.jpg');
    const souqSignTex = loader.load('/textures/sign_souq.jpg');
    const shaiSignTex = loader.load('/textures/sign_shai.jpg');
    const jabanaSignTex = loader.load('/textures/sign_jabana.jpg');

    const root = new THREE.Group();
    root.name = 'SouqAlArabiLivingStalls';
    root.userData.noMerge = true;
    this.scene.add(root);

    // Open pedestrian market arcades flanking Qasr Blvd (road is x=27.2..40.8, shops at x=51.6 & x=16.5)
    const stallPositions = [
      // East Souq walkway (x=43.8 facing west toward road)
      { x: 43.8, z: -62,  rotY: -Math.PI / 2 },
      { x: 43.8, z: -70,  rotY: -Math.PI / 2 },
      { x: 43.8, z: -78,  rotY: -Math.PI / 2 },
      { x: 43.8, z: -86,  rotY: -Math.PI / 2 },
      { x: 43.8, z: -94,  rotY: -Math.PI / 2 },
      { x: 43.8, z: -102, rotY: -Math.PI / 2 },
      { x: 43.8, z: -110, rotY: -Math.PI / 2 },
      // West Souq walkway (avoiding bus terminal at x=25.5, z=-86)
      { x: 23.6, z: -62,  rotY: Math.PI / 2 },
      { x: 23.6, z: -69,  rotY: Math.PI / 2 },
      { x: 23.6, z: -102, rotY: Math.PI / 2 },
      { x: 23.6, z: -110, rotY: Math.PI / 2 }
    ];

    const count = stallPositions.length;
    const dummy = new THREE.Object3D();

    const tables = new THREE.InstancedMesh(
      new THREE.BoxGeometry(3.6, 0.95, 1.6),
      new THREE.MeshLambertMaterial({ color: 0x7c5332 }),
      count
    );
    const canopies = new THREE.InstancedMesh(
      new THREE.BoxGeometry(4.0, 0.14, 2.3),
      new THREE.MeshLambertMaterial({ map: rugTex }),
      count
    );
    const poles = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.055, 0.055, 2.7, 6),
      new THREE.MeshLambertMaterial({ color: 0x4b5563 }),
      count * 2
    );
    const crates = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.68, 0.6, 0.68),
      new THREE.MeshLambertMaterial({ color: 0xb45309 }),
      count
    );

    const signTextures = [souqSignTex, shaiSignTex, jabanaSignTex];

    stallPositions.forEach((pos, idx) => {
      dummy.position.set(pos.x, this.groundY + 0.48, pos.z);
      dummy.rotation.set(0, pos.rotY, 0);
      dummy.updateMatrix();
      tables.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(pos.x, this.groundY + 2.75, pos.z);
      dummy.rotation.set(0.14, pos.rotY, 0);
      dummy.updateMatrix();
      canopies.setMatrixAt(idx, dummy.matrix);

      const frontDir = pos.rotY > 0 ? 1 : -1;
      dummy.position.set(pos.x + frontDir * 1.15, this.groundY + 0.30, pos.z + 1.2);
      dummy.rotation.set(0, idx * 0.6, 0);
      dummy.updateMatrix();
      crates.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(pos.x, this.groundY + 1.35, pos.z - 1.6);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      poles.setMatrixAt(idx * 2, dummy.matrix);

      dummy.position.set(pos.x, this.groundY + 1.35, pos.z + 1.6);
      dummy.updateMatrix();
      poles.setMatrixAt(idx * 2 + 1, dummy.matrix);

      if (idx % 3 === 0) {
        const signMat = new THREE.MeshBasicMaterial({ map: signTextures[idx % signTextures.length] });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.8), signMat);
        sign.position.set(pos.x + frontDir * 0.95, this.groundY + 2.38, pos.z);
        sign.rotation.y = pos.rotY;
        root.add(sign);
      }
    });

    root.add(tables, canopies, poles, crates);

    // Shoppers & vendors strolling along open Souq walkways (x=47.5 east arcade & x=26.2 west sidewalk)
    const bodyGeo = new THREE.CapsuleGeometry(0.26, 0.92, 4, 8);
    const headGeo = new THREE.SphereGeometry(0.20, 8, 8);
    const colors = [0xf8fafc, 0xe2e8f0, 0xd97706, 0x0f766e, 0x1d4ed8, 0x991b1b];

    for (let i = 0; i < 14; i++) {
      const npc = new THREE.Group();
      npc.userData.noMerge = true;
      npc.userData.isDynamicEntity = true;
      const body = new THREE.Mesh(bodyGeo, new THREE.MeshLambertMaterial({ color: colors[i % colors.length] }));
      body.position.y = 0.84;
      const head = new THREE.Mesh(headGeo, new THREE.MeshLambertMaterial({ color: 0x5c3a21 }));
      head.position.y = 1.56;
      npc.add(body, head);

      const isEast = i < 9;
      const laneX = isEast ? (47.2 + (i % 3) * 1.1) : (26.2 + (i % 2) * 1.0);
      const startZ = -114 + (i * 4.1) % 54;
      npc.position.set(laneX, this.groundY, startZ);
      root.add(npc);

      this.pedestrians.push({
        mesh: npc,
        speed: 1.2 + (i % 4) * 0.25,
        dir: i % 2 === 0 ? 1 : -1,
        minZ: -116,
        maxZ: -58,
        phase: i * 0.7
      });
    }
  }

  update(dt, playerPosition) {
    if (playerPosition) {
      if (isFinite(playerPosition.x) && isFinite(playerPosition.y) && isFinite(playerPosition.z)) {
        if (playerPosition.y >= this.groundY && playerPosition.y < 60) {
          this.lastSafePosition.copy(playerPosition);
        }
        // Safe-ground recovery if player ever glitches below ground
        if (playerPosition.y < this.groundY - 3.5) {
          playerPosition.copy(this.lastSafePosition);
          playerPosition.y = Math.max(1.72, this.lastSafePosition.y);
          this._showToast('تمت إعادتك تلقائياً إلى أرض آمنة');
        }
      }
    }

    // Distance throttle for high FPS when away from Souq Al-Arabi
    if (playerPosition && playerPosition.distanceToSquared(this.souqCenter) > 190 * 190) return;

    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      p.mesh.position.z += p.dir * p.speed * dt;
      p.phase += dt * 6.5;
      p.mesh.position.y = this.groundY + Math.abs(Math.sin(p.phase)) * 0.055;
      p.mesh.rotation.y = p.dir > 0 ? 0 : Math.PI;
      if (p.mesh.position.z > p.maxZ) p.dir = -1;
      if (p.mesh.position.z < p.minZ) p.dir = 1;
    }
  }
}

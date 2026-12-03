// src/souqRevivalAndSafety.js
import * as THREE from 'three';

export class SouqRevivalAndSafety {
  constructor(scene, options = {}) {
    this.scene = scene;
    // اضبط مركز وحدود السوق العربي حسب إحداثيات downtownSouqSector.js في عالمك
    this.souqCenter = options.souqCenter || new THREE.Vector3(0, 0, -140);
    this.worldBounds = options.worldBounds || { minX: -520, maxX: 520, minZ: -520, maxZ: 520 };
    this.groundY = options.groundY ?? 0;

    this.lastSafePosition = new THREE.Vector3(0, this.groundY + 1.2, 0);
    this.pedestrians = [];
    this._warningEl = this._createBoundaryWarning();

    this._buildSafetyFloor();
    this._buildLivingSouq();
  }

  _createBoundaryWarning() {
    const el = document.createElement('div');
    el.id = 'world-boundary-toast';
    el.style.cssText = `
      position: fixed; top: 84px; left: 50%; transform: translateX(-50%);
      background: rgba(185, 28, 28, 0.9); color: #fff; padding: 10px 18px;
      border-radius: 10px; font-family: inherit; font-weight: 700; font-size: 14px;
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

  // 1) أرضية تصادم موحدة تحت السوق العربي تمنع أي فجوة بين القطاعات
  _buildSafetyFloor() {
    const floorGeo = new THREE.PlaneGeometry(320, 320);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x3b362f,
      roughness: 0.95,
      metalness: 0.0
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(this.souqCenter.x, this.groundY - 0.04, this.souqCenter.z);
    floor.receiveShadow = true;
    floor.name = 'souq_unified_safety_floor';
    floor.userData.isWalkable = true;
    this.scene.add(floor);
  }

  // 2) بناء أكشاك، طبالي، مظلات ملونة، ومشاة في السوق العربي بـ InstancedMesh خفيف
  _buildLivingSouq() {
    const loader = new THREE.TextureLoader();
    const rugTex = loader.load('/textures/rug_sudan.jpg');
    const souqSignTex = loader.load('/textures/sign_souq.jpg');
    const shaiSignTex = loader.load('/textures/sign_shai.jpg');
    const jabanaSignTex = loader.load('/textures/sign_jabana.jpg');

    const stallPositions = [];
    // صفان من الأكشاك يشكلان شارع سوق عربي حقيقي
    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue; // ممر عرضي مفتوح
      stallPositions.push({ x: this.souqCenter.x - 14, z: this.souqCenter.z + i * 11, rotY: Math.PI / 2 });
      stallPositions.push({ x: this.souqCenter.x + 14, z: this.souqCenter.z + i * 11, rotY: -Math.PI / 2 });
    }

    const count = stallPositions.length;
    const dummy = new THREE.Object3D();

    // طاولة/طبلية الكشك (Draw Call واحد)
    const tableGeo = new THREE.BoxGeometry(4.2, 1.0, 2.0);
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x7c5332, roughness: 0.9 });
    const tables = new THREE.InstancedMesh(tableGeo, tableMat, count);

    // مظلة الكشك القماشية (Draw Call واحد)
    const canopyGeo = new THREE.BoxGeometry(4.6, 0.16, 2.8);
    const canopyMat = new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.85 });
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, count);

    // أعمدة المظلة
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.5 });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, count * 2);

    // صناديق بضائع
    const crateGeo = new THREE.BoxGeometry(0.75, 0.65, 0.75);
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
    const crates = new THREE.InstancedMesh(crateGeo, crateMat, count);

    const signTextures = [souqSignTex, shaiSignTex, jabanaSignTex];

    stallPositions.forEach((pos, idx) => {
      dummy.position.set(pos.x, this.groundY + 0.5, pos.z);
      dummy.rotation.set(0, pos.rotY, 0);
      dummy.updateMatrix();
      tables.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(pos.x, this.groundY + 2.85, pos.z);
      dummy.rotation.set(0.14, pos.rotY, 0);
      dummy.updateMatrix();
      canopies.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(pos.x + (pos.rotY > 0 ? 1.5 : -1.5), this.groundY + 0.33, pos.z + 1.4);
      dummy.rotation.set(0, idx * 0.6, 0);
      dummy.updateMatrix();
      crates.setMatrixAt(idx, dummy.matrix);

      // عمودان لكل كشك
      const offsetZ = 1.9;
      dummy.position.set(pos.x, this.groundY + 1.4, pos.z - offsetZ);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      poles.setMatrixAt(idx * 2, dummy.matrix);

      dummy.position.set(pos.x, this.groundY + 1.4, pos.z + offsetZ);
      dummy.updateMatrix();
      poles.setMatrixAt(idx * 2 + 1, dummy.matrix);

      // لوحة محل سودانية (شاي / جبنة / السوق) على بعض الأكشاك
      if (idx % 3 === 0) {
        const signMat = new THREE.MeshBasicMaterial({ map: signTextures[idx % signTextures.length] });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), signMat);
        sign.position.set(pos.x + (pos.rotY > 0 ? 1.1 : -1.1), this.groundY + 2.45, pos.z);
        sign.rotation.y = pos.rotY;
        this.scene.add(sign);
      }
    });

    this.scene.add(tables, canopies, poles, crates);

    // 3) إضافة متسوقين وباعة بمسارات خفيفة تعطي السوق حياة
    const bodyGeo = new THREE.CapsuleGeometry(0.28, 0.95, 4, 8);
    const headGeo = new THREE.SphereGeometry(0.22, 8, 8);
    const colors = [0xf8fafc, 0xe2e8f0, 0xd97706, 0x0f766e, 0x1d4ed8, 0x991b1b];

    for (let i = 0; i < 14; i++) {
      const npc = new THREE.Group();
      const body = new THREE.Mesh(
        bodyGeo,
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.9 })
      );
      body.position.y = 0.85;
      const head = new THREE.Mesh(
        headGeo,
        new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 })
      );
      head.position.y = 1.6;
      npc.add(body, head);

      const laneX = this.souqCenter.x + (i % 2 === 0 ? -6.5 : 6.5) + (Math.random() - 0.5) * 3;
      const startZ = this.souqCenter.z - 48 + Math.random() * 96;
      npc.position.set(laneX, this.groundY, startZ);
      this.scene.add(npc);

      this.pedestrians.push({
        mesh: npc,
        speed: 1.4 + Math.random() * 1.1,
        dir: i % 2 === 0 ? 1 : -1,
        minZ: this.souqCenter.z - 54,
        maxZ: this.souqCenter.z + 54,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  // يُستدعى في كل Frame داخل حلقة اللعب
  update(dt, playerPosition, playerVelocity) {
    if (playerPosition) {
      // حفظ آخر نقطة آمنة طالما اللاعب فوق الأرض وداخل الحدود
      const insideBounds =
        playerPosition.x > this.worldBounds.minX + 5 &&
        playerPosition.x < this.worldBounds.maxX - 5 &&
        playerPosition.z > this.worldBounds.minZ + 5 &&
        playerPosition.z < this.worldBounds.maxZ - 5;

      if (insideBounds && playerPosition.y >= this.groundY - 0.5 && playerPosition.y < 80) {
        this.lastSafePosition.copy(playerPosition);
      }

      // منع الخروج من حدود العالم بحاجز ناعم مع تنبيه
      let hitEdge = false;
      if (playerPosition.x < this.worldBounds.minX) { playerPosition.x = this.worldBounds.minX; hitEdge = true; }
      if (playerPosition.x > this.worldBounds.maxX) { playerPosition.x = this.worldBounds.maxX; hitEdge = true; }
      if (playerPosition.z < this.worldBounds.minZ) { playerPosition.z = this.worldBounds.minZ; hitEdge = true; }
      if (playerPosition.z > this.worldBounds.maxZ) { playerPosition.z = this.worldBounds.maxZ; hitEdge = true; }
      if (hitEdge) this._showToast('وصلت إلى حدود المنطقة المتاحة في الخرطوم');

      // نظام الإنقاذ الذكي: إذا سقط اللاعب في أي ثغرة، أعده لآخر نقطة آمنة بدل الموت
      if (playerPosition.y < this.groundY - 6) {
        playerPosition.copy(this.lastSafePosition);
        playerPosition.y = Math.max(this.groundY + 1.4, this.lastSafePosition.y + 1.0);
        if (playerVelocity) playerVelocity.set(0, 0, 0);
        this._showToast('تمت إعادتك تلقائياً إلى أرض آمنة');
      }
    }

    // تحريك المارة في السوق العربي فقط إذا كان اللاعب قريباً (توفير أداء)
    if (playerPosition && playerPosition.distanceToSquared(this.souqCenter) > 180 * 180) return;

    for (const p of this.pedestrians) {
      p.mesh.position.z += p.dir * p.speed * dt;
      p.phase += dt * 7;
      p.mesh.position.y = this.groundY + Math.abs(Math.sin(p.phase)) * 0.06;
      p.mesh.rotation.y = p.dir > 0 ? 0 : Math.PI;
      if (p.mesh.position.z > p.maxZ) p.dir = -1;
      if (p.mesh.position.z < p.minZ) p.dir = 1;
    }
  }
}

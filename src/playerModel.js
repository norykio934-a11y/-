import * as THREE from 'three';

export class PlayerAvatar {
  constructor(scene, tex) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.visible = false;

    this.jacketMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.15 });
    const jacketMat = this.jacketMat;
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.58, metalness: 0.3 });
    this.pantsMat = new THREE.MeshStandardMaterial({ color: 0x262420, roughness: 0.85 });
    const pantsMat = this.pantsMat;
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x7b4a26, roughness: 0.75 });
    const trimMat = new THREE.MeshBasicMaterial({ color: 0xf5b942 });
    this.gunMat = new THREE.MeshStandardMaterial({ map: tex.gunMetal, metalness: 0.85, roughness: 0.28 });

    // Body Pivot (drops smoothly when crouching!)
    this.bodyPivot = new THREE.Group();
    this.bodyPivot.position.y = 0.9;
    this.root.add(this.bodyPivot);

    // Torso + Tactical Sudanese Survivor Vest + Radio Backpack
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.68, 10), jacketMat);
    torso.position.y = 0.34;
    torso.castShadow = true;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.32), vestMat);
    vest.position.y = 0.38;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.18), vestMat);
    pack.position.set(0, 0.38, 0.22);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.38, 6), trimMat);
    ant.position.set(0.11, 0.72, 0.24);
    this.bodyPivot.add(torso, vest, pack, ant);

    // Head + Hair + Tactical Goggles
    this.head = new THREE.Group();
    this.head.position.set(0, 0.82, 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), skinMat);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.186, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.9 }));
    hair.position.y = 0.02;
    const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.1), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    goggles.position.set(0, 0.03, -0.14);
    this.head.add(skull, hair, goggles);
    this.bodyPivot.add(this.head);

    // Arms + Rifle in Right Hand (Forward is -Z to match player yaw!)
    this.armL = new THREE.Group();
    this.armL.position.set(-0.31, 0.58, 0);
    const aLM = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.54, 8), jacketMat);
    aLM.position.set(0.06, -0.22, -0.14);
    aLM.rotation.x = 0.75;
    this.armL.add(aLM);
    this.bodyPivot.add(this.armL);

    this.armR = new THREE.Group();
    this.armR.position.set(0.31, 0.58, 0);
    const aRM = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.54, 8), jacketMat);
    aRM.position.set(-0.04, -0.2, -0.16);
    aRM.rotation.x = 1.05;
    this.heldGun = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.72), this.gunMat);
    this.heldGun.position.set(-0.04, -0.26, -0.46);
    this.armR.add(aRM, this.heldGun);
    this.bodyPivot.add(this.armR);

    // Legs
    const mkLeg = (xOff) => {
      const hip = new THREE.Group();
      hip.position.set(xOff, 0.9, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.88, 8), pantsMat);
      leg.position.y = -0.44;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.24), vestMat);
      boot.position.set(0, -0.84, -0.04);
      hip.add(leg, boot);
      this.root.add(hip);
      return hip;
    };
    this.legL = mkLeg(-0.14);
    this.legR = mkLeg(0.14);

    scene.add(this.root);
    this.walkPhase = 0;
    this.mixer = null;
    this.clips = {};
    this.activeAction = null;
  }

  applyMixamoModel(glbScene, animations, modelLib) {
    const fitted = modelLib.fitModelToSize(glbScene, 1.78, true, Math.PI);
    // Hide procedural avatar limbs
    this.bodyPivot.visible = false;
    this.legL.visible = false;
    this.legR.visible = false;
    this.root.add(fitted);

    if (animations && animations.length > 0) {
      this.mixer = new THREE.AnimationMixer(fitted);
      for (const clip of animations) {
        const n = (clip.name || '').toLowerCase();
        if (n.includes('run') || n.includes('sprint')) this.clips.run = this.mixer.clipAction(clip);
        else if (n.includes('walk')) this.clips.walk = this.mixer.clipAction(clip);
        else if (n.includes('idle')) this.clips.idle = this.mixer.clipAction(clip);
      }
      if (!this.clips.idle) this.clips.idle = this.mixer.clipAction(animations[0]);
      this.activeAction = this.clips.idle;
      this.activeAction.play();
    }
  }

  setOutfit(idx) {
    const palettes = [
      { name: 'الزي التكتيكي الكحلي', jacket: 0x1e293b, pants: 0x262420 },
      { name: 'زي الصحراء الرملي',    jacket: 0x7c6a52, pants: 0x3b352c },
      { name: 'زي الشارع الأسود',      jacket: 0x18181b, pants: 0x1f242e }
    ];
    const p = palettes[idx % palettes.length];
    this.jacketMat.color.setHex(p.jacket);
    this.pantsMat.color.setHex(p.pants);
    return p.name;
  }

  setGoldSkin(enabled, goldTex) {
    if (enabled && goldTex) {
      this.gunMat.map = goldTex;
      this.gunMat.color.setHex(0xffe082);
      this.gunMat.needsUpdate = true;
    }
  }

  update(dt, { visible, pos, yaw, pitch, moving, sprinting, crouch, ads }) {
    this.root.visible = visible;
    if (!visible) return;

    this.root.position.set(pos.x, Math.max(0, pos.y - (crouch ? 1.12 : 1.72)), pos.z);
    this.root.rotation.y = yaw;

    const targetBodyY = crouch ? 0.62 : 0.9;
    this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, targetBodyY, dt * 12);
    this.head.rotation.x = pitch * 0.55;
    this.armR.rotation.x = pitch * 0.65 + (ads ? 0.15 : 0);

    if (this.mixer) {
      const want = moving ? (sprinting && this.clips.run ? this.clips.run : (this.clips.walk || this.clips.run || this.clips.idle)) : this.clips.idle;
      if (want && want !== this.activeAction) {
        want.reset().fadeIn(0.18).play();
        if (this.activeAction) this.activeAction.fadeOut(0.18);
        this.activeAction = want;
      }
      this.mixer.update(dt);
      return;
    }
    if (moving) {
      this.walkPhase += dt * (sprinting ? 14 : (crouch ? 7 : 10));
      const sw = Math.sin(this.walkPhase);
      this.legL.rotation.x = sw * (sprinting ? 0.72 : 0.5);
      this.legR.rotation.x = -sw * (sprinting ? 0.72 : 0.5);
    } else {
      this.legL.rotation.x = THREE.MathUtils.lerp(this.legL.rotation.x, 0, dt * 10);
      this.legR.rotation.x = THREE.MathUtils.lerp(this.legR.rotation.x, 0, dt * 10);
    }
  }
}

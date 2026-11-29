import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export class ModelLibrary {
  constructor() {
    this.loader = new GLTFLoader();
    this.cache = new Map();
  }

  async loadGLB(url) {
    if (this.cache.has(url)) {
      return this.cache.get(url).clone(true);
    }
    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => {
          const root = gltf.scene || new THREE.Group();
          root.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
          this.cache.set(url, root);
          resolve(root.clone(true));
        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  // Loads our bundled real binary Kushite Relic .GLB model into the Museum & Secret Time-Shift spots!
  async spawnKushiteRelics(scene, timeShift, glowGoldTex) {
    try {
      const baseModel = await this.loadGLB('/models/kush_relic.glb');

      // 1) Monumental Sacred Kushite Relic displayed at the National Museum Obelisk!
      const museumRelic = baseModel.clone(true);
      museumRelic.scale.setScalar(1.35);
      museumRelic.position.set(36, 1.45, -165.5);
      scene.add(museumRelic);

      // 2) Three Hidden Time-Shift Golden Relics across Khartoum (only visible in Time-Shift dimension!)
      const secretSpots = [
        new THREE.Vector3(-4.5, 0.35, -30),
        new THREE.Vector3(34.0, 0.35, -84),
        new THREE.Vector3(-135.0, 0.35, -142)
      ];
      secretSpots.forEach((pos, idx) => {
        const g = new THREE.Group();
        g.position.copy(pos);
        const clone = baseModel.clone(true);
        clone.scale.setScalar(0.85);
        g.add(clone);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowGoldTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
        }));
        halo.scale.set(3.8, 3.8, 1);
        halo.position.y = 1.1;
        g.add(halo);
        scene.add(g);
        timeShift.registerSecretRelic(g, pos, idx);
      });

      return museumRelic;
    } catch (_) {
      return null;
    }
  }
}

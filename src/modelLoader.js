import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

// Universal Draco-Compressed .GLB + Mixamo Skeletal Animation + .HDR Environment Loader!
// Drop real 3D models into public/models/ and enable them in public/models/models.json for instant AAA visuals!

export class ModelLibrary {
  constructor() {
    this.gltfLoader = new GLTFLoader();
    this.dracoLoader = new DRACOLoader();
    // Standard Google/Three.js Draco WASM decoder (automatically decodes compressed .glb files!)
    this.dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.gltfLoader.setDRACOLoader(this.dracoLoader);

    this.rgbeLoader = new RGBELoader();
    this.cache = new Map();
    this.manifest = null;
    this.loadedCustomSlots = [];
  }

  async loadManifest() {
    try {
      const resp = await fetch('/models/models.json?v=' + Date.now(), { cache: 'no-store' });
      if (resp.ok) this.manifest = await resp.json();
    } catch (_) {
      this.manifest = {};
    }
    return this.manifest;
  }

  async loadGLTF(url) {
    if (this.cache.has(url)) {
      const cached = this.cache.get(url);
      return {
        scene: SkeletonUtils.clone(cached.scene),
        animations: cached.animations || []
      };
    }
    return new Promise((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          const root = gltf.scene || new THREE.Group();
          root.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = !this._weakMobile;
              obj.receiveShadow = !this._weakMobile;
              if (this._weakMobile && obj.material) {
                // V78 Mobile Graphics Rescue: Convert dark/heavy PBR MeshStandardMaterial into CRISP BRIGHT Phong/Lambert (3x faster + vivid colors without envMap!)
                const toFastBright = (m) => {
                  if (!m || !m.isMeshStandardMaterial) return m;
                  if (m.map) m.map.anisotropy = 1;
                  const col = m.color ? m.color.clone() : new THREE.Color(0xffffff);
                  // Prevent dark metallic-paint blackouts when envMap is disabled on weak phones!
                  if ((m.metalness || 0) > 0.45 && !m.map) col.lerp(new THREE.Color(0xdbe4f0), 0.25);
                  const glossy = (m.roughness ?? 1) < 0.48 || !!m.transparent;
                  const fastM = glossy
                    ? new THREE.MeshPhongMaterial({
                        color: col,
                        map: m.map || null,
                        emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
                        emissiveMap: m.emissiveMap || null,
                        emissiveIntensity: m.emissiveIntensity ?? 1.0,
                        specular: new THREE.Color(0x94a3b8),
                        shininess: 52,
                        transparent: !!m.transparent,
                        opacity: m.opacity ?? 1.0,
                        side: m.side,
                        depthWrite: m.depthWrite
                      })
                    : new THREE.MeshLambertMaterial({
                        color: col,
                        map: m.map || null,
                        emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
                        emissiveMap: m.emissiveMap || null,
                        emissiveIntensity: m.emissiveIntensity ?? 1.0,
                        transparent: !!m.transparent,
                        opacity: m.opacity ?? 1.0,
                        side: m.side,
                        depthWrite: m.depthWrite
                      });
                  fastM.name = m.name || '';
                  return fastM;
                };
                if (Array.isArray(obj.material)) obj.material = obj.material.map(toFastBright);
                else obj.material = toFastBright(obj.material);
              }
            }
          });
          root.updateMatrixWorld(true);
          this.cache.set(url, { scene: root, animations: gltf.animations || [] });
          resolve({
            scene: SkeletonUtils.clone(root),
            animations: gltf.animations || []
          });
        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  // Normalize any dropped-in .GLB model (including SkinnedMesh rigs) to target height and rest its feet on y=0!
  fitModelToSize(root, targetHeight, alignBottom = true, rotY = 0) {
    const wrapper = new THREE.Group();
    root.rotation.y = rotY;
    wrapper.add(root);

    const computeSafeBox = (obj) => {
      obj.updateMatrixWorld(true);
      obj.traverse((c) => {
        if (c.isSkinnedMesh && c.skeleton) c.skeleton.update();
      });
      const b = new THREE.Box3().setFromObject(obj);
      if (b.isEmpty() || !isFinite(b.min.y) || (b.max.y - b.min.y) < 0.001) {
        b.makeEmpty();
        obj.traverse((c) => {
          if (c.isMesh && c.geometry) {
            c.geometry.computeBoundingBox();
            if (c.geometry.boundingBox) {
              b.union(c.geometry.boundingBox.clone().applyMatrix4(c.matrixWorld));
            }
          }
        });
      }
      return b;
    };

    const box = computeSafeBox(root);
    const size = new THREE.Vector3();
    box.getSize(size);

    const maxDim = Math.max(size.y, 0.001);
    const scale = targetHeight / maxDim;
    root.scale.multiplyScalar(scale);

    const box2 = computeSafeBox(root);
    const c2 = new THREE.Vector3();
    box2.getCenter(c2);
    root.position.x -= c2.x;
    root.position.z -= c2.z;
    if (alignBottom) root.position.y -= box2.min.y;
    else root.position.y -= c2.y;

    wrapper.updateMatrixWorld(true);
    return wrapper;
  }

  // Optional Photorealistic HDRI Environment Sky (.hdr from Poly Haven)
  async applyOptionalHDRI(renderer, scene, url) {
    if (!url) return false;
    return new Promise((resolve) => {
      this.rgbeLoader.load(
        url,
        (hdrTex) => {
          hdrTex.mapping = THREE.EquirectangularReflectionMapping;
          const pmrem = new THREE.PMREMGenerator(renderer);
          const envRT = pmrem.fromEquirectangular(hdrTex);
          scene.environment = envRT.texture;
          hdrTex.dispose();
          pmrem.dispose();
          this.loadedCustomSlots.push('HDRI');
          resolve(true);
        },
        undefined,
        () => resolve(false)
      );
    });
  }

  // Loads bundled kush_relic.glb + any user-dropped custom Draco/Mixamo .GLB slots seamlessly!
  async loadAllConfiguredAssets({ renderer, scene, timeShift, glowGoldTex, vehicles, traffic, livingCity, weapons, playerAvatar, monsters, coop, hwInfo = null }) {
    this._weakMobile = !!(hwInfo && hwInfo.isWeakMobile);
    const cfg = await this.loadManifest();

    // 1. Always load bundled Kushite Relic .GLB
    await this.spawnKushiteRelics(scene, timeShift, glowGoldTex);

    if (!cfg || !cfg.slots) return this.loadedCustomSlots;

    // 2. Optional HDRI Sky Environment (skipped on weak mobile GPUs to save VRAM & fragment bandwidth)
    if (cfg.slots.sky_hdr && !this._weakMobile) {
      await this.applyOptionalHDRI(renderer, scene, cfg.slots.sky_hdr);
    }

    // 3. Optional Custom Vehicle Models (Hilux / Raksha)
    if (cfg.slots.hilux && vehicles?.applyCustomModel) {
      try {
        const gltf = await this.loadGLTF(cfg.slots.hilux);
        vehicles.applyCustomModel('hilux', gltf.scene, this, { hasBuiltInWheels: true });
        this.loadedCustomSlots.push('Hilux GLB');
      } catch (_) {}
    }
    if (cfg.slots.raksha && vehicles?.applyCustomModel) {
      try {
        const gltf = await this.loadGLTF(cfg.slots.raksha);
        vehicles.applyCustomModel('raksha', gltf.scene, this);
        this.loadedCustomSlots.push('Raksha GLB');
      } catch (_) {}
    }
    if (cfg.slots.taxi && vehicles?.applyCustomModel) {
      try {
        const gltf = await this.loadGLTF(cfg.slots.taxi);
        vehicles.applyCustomModel('taxi', gltf.scene, this);
        this.loadedCustomSlots.push('Corolla Taxi GLB');
      } catch (_) {}
    }
    if (cfg.slots.bus) {
      try {
        const gltf = await this.loadGLTF(cfg.slots.bus);
        if (vehicles?.applyCustomModel) {
          vehicles.applyCustomModel('bus', gltf.scene, this, { hasBuiltInWheels: true, rotY: Math.PI / 2 });
        }
        if (traffic?.applyCustomBusModel) {
          traffic.applyCustomBusModel(gltf.scene, this);
        }
        if (livingCity?.applyCustomBusModel) {
          livingCity.applyCustomBusModel(gltf.scene, this);
        }
        this.loadedCustomSlots.push('Nagoya City Bus GLB');
      } catch (_) {}
    }

    // V78 Weak-Mobile Frame Rescue: Keep iconic Sudanese Vehicle GLBs (Hilux, Raksha, Taxi, Bus),
    // but skip ultra-heavy 15k-35k vertex Weapon/Soldier/Zombie GLBs so clean lightweight procedural models run at locked 30-45 FPS!
    if (this._weakMobile) {
      return this.loadedCustomSlots;
    }

    // 4. Optional Custom First-Person & Third-Person Weapon Models (AKM / Shotgun / Sniper)
    if (weapons?.applyCustomWeaponModel || playerAvatar?.applyCustomWeaponModel) {
      for (const wKey of ['akm', 'shotgun', 'sniper']) {
        if (cfg.slots[wKey]) {
          try {
            const gltf = await this.loadGLTF(cfg.slots[wKey]);
            if (weapons?.applyCustomWeaponModel) {
              weapons.applyCustomWeaponModel(wKey, gltf.scene, this);
            }
            if (playerAvatar?.applyCustomWeaponModel) {
              playerAvatar.applyCustomWeaponModel(wKey, gltf.scene, this);
            }
            this.loadedCustomSlots.push(`${wKey.toUpperCase()} GLB`);
          } catch (_) {}
        }
      }
    }

    // 5. Optional Mixamo/QuickRig Skeletal Survivor Model (for 3rd-Person Player + Online Co-op Teammate!)
    if (cfg.slots.survivor) {
      try {
        const gltf = await this.loadGLTF(cfg.slots.survivor);
        if (playerAvatar?.applyMixamoModel) {
          playerAvatar.applyMixamoModel(gltf.scene, gltf.animations, this);
        }
        if (coop?.setCustomFriendAsset) {
          const gltf2 = await this.loadGLTF(cfg.slots.survivor);
          coop.setCustomFriendAsset(gltf2.scene, gltf2.animations, this);
        }
        this.loadedCustomSlots.push('Survivor 3D');
        console.log('Loaded 3D survivor model:', cfg.slots.survivor);
      } catch (err) {
        console.error('Failed to load 3D survivor model:', cfg.slots.survivor, err);
      }
    }

    // 6. Optional Mixamo Skeletal Monster & Boss Models
    if (cfg.slots.monster && monsters?.registerCustomModel) {
      try {
        await this.loadGLTF(cfg.slots.monster);
        monsters.registerCustomModel('monster', cfg.slots.monster, this);
        this.loadedCustomSlots.push('Monster Mixamo');
      } catch (_) {}
    }
    if (cfg.slots.boss && monsters?.registerCustomModel) {
      try {
        await this.loadGLTF(cfg.slots.boss);
        monsters.registerCustomModel('boss', cfg.slots.boss, this);
        this.loadedCustomSlots.push('Boss Mixamo');
      } catch (_) {}
    }

    return this.loadedCustomSlots;
  }

  async spawnKushiteRelics(scene, timeShift, glowGoldTex) {
    try {
      const { scene: baseModel } = await this.loadGLTF('/models/kush_relic.glb');

      const museumRelic = baseModel.clone(true);
      museumRelic.scale.setScalar(1.35);
      museumRelic.position.set(36, 1.45, -165.5);
      scene.add(museumRelic);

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

import * as THREE from 'three';

// ==================== V36 UNIVERSAL 60 FPS PERFORMANCE ENGINE (MOBILE + LAPTOP iGPU + DESKTOP) ====================
// Automatically detects device hardware tier (mobile / laptop_igpu / desktop_dgpu) and applies:
// 1. Fast Lambert/Phong material conversion on Mobile & Integrated Laptop GPUs (3x-4x shader speed, preserves night emissiveMaps & glass!)
// 2. Recursive Spatial Distance Culling on ALL tiers (including decomposing wide city groups into per-building cullables!)
// 3. Static Matrix Freezing (matrixAutoUpdate = false) across ALL tiers -> cuts CPU scene traversal by ~60%!
// 4. Smart Dynamic Light Culling (disables inactive lights & out-of-range Safe House lights)

export function detectHardwareTier(renderer, isTouch) {
  let gpuName = '';
  try {
    const gl = renderer.getContext();
    const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) gpuName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
  } catch (_) {}

  const low = gpuName.toLowerCase();
  const isSoftware = /swiftshader|llvmpipe|software|basic render|mesa offscreen/.test(low);
  const isMobileGpu = /mali|adreno|powervr|immortalis|xclipse|tegra|apple gpu/.test(low);
  const isIntegrated = /intel|uhd|iris|hd graphics|vega|radeon\(tm\) graphics|radeon graphics|ryzen/.test(low);
  const isDedicated = /nvidia|geforce|rtx|gtx|quadro|radeon rx|radeon pro|arc a\d/.test(low);

  const cores = navigator.hardwareConcurrency || 4;
  const memGb = navigator.deviceMemory || 4;

  let tier = 'laptop_igpu';
  if (isTouch || isMobileGpu) {
    tier = 'mobile';
  } else if (isDedicated && !isSoftware) {
    tier = 'desktop_dgpu';
  } else if (isIntegrated || isSoftware || cores <= 8 || memGb <= 8) {
    tier = 'laptop_igpu';
  } else {
    tier = 'desktop_dgpu';
  }

  return {
    tier,
    gpuName: gpuName || (isTouch ? 'Mobile GPU' : 'Integrated GPU'),
    isMobile: tier === 'mobile',
    isLightGpu: tier !== 'desktop_dgpu',
    isSoftware
  };
}

export class MobilePerformanceEngine {
  constructor(scene, hwInfo, { safeHouse, vehicles, skyDome, weaponRig, playerAvatar, monsters, coop, weather }) {
    this.scene = scene;
    // Support both boolean isMobile (legacy) and full hwInfo object
    if (typeof hwInfo === 'boolean') {
      this.tier = hwInfo ? 'mobile' : 'laptop_igpu';
      this.isMobile = hwInfo;
      this.isLightGpu = true;
      this.gpuName = '';
    } else {
      this.tier = hwInfo?.tier || 'laptop_igpu';
      this.isMobile = this.tier === 'mobile';
      this.isLightGpu = this.tier !== 'desktop_dgpu';
      this.gpuName = hwInfo?.gpuName || '';
    }

    this.safeHouse = safeHouse;
    this.vehicles = vehicles;
    this.skyDome = skyDome;
    this.weaponRig = weaponRig;
    this.playerAvatar = playerAvatar;
    this.monsters = monsters;
    this.coop = coop;
    this.weather = weather;

    this.cullables = []; // { obj, cx, cz, maxDistSq }
    this._matCache = new Map();
    this._lastTick = -10;
    this.convertedCount = 0;
    this.frozenCount = 0;

    // Collect roots that move dynamically and MUST NEVER be frozen or statically culled
    this._dynamicRoots = new Set();
    if (skyDome?.mesh) this._dynamicRoots.add(skyDome.mesh);
    if (weaponRig) this._dynamicRoots.add(weaponRig);
    if (playerAvatar?.root) this._dynamicRoots.add(playerAvatar.root);
    if (weather?.sandPoints) this._dynamicRoots.add(weather.sandPoints);
    if (weather?.boltLine) this._dynamicRoots.add(weather.boltLine);
    if (vehicles?.vehicles) {
      for (const v of vehicles.vehicles) this._dynamicRoots.add(v.mesh);
    }
    if (vehicles?._beamGroup) this._dynamicRoots.add(vehicles._beamGroup);
  }

  _isInsideDynamicRoot(obj) {
    let cur = obj;
    while (cur) {
      if (this._dynamicRoots.has(cur)) return true;
      if (cur.isCamera || cur.isLight) return true;
      cur = cur.parent;
    }
    return false;
  }

  _hasDynamicDescendant(obj) {
    if (this._dynamicRoots.has(obj) || obj.isCamera || obj.isLight) return true;
    const ch = obj.children;
    if (!ch || ch.length === 0) return false;
    for (let i = 0; i < ch.length; i++) {
      if (this._hasDynamicDescendant(ch[i])) return true;
    }
    return false;
  }

  _convertStandardMaterialFast(oldMat) {
    if (!oldMat || !oldMat.isMeshStandardMaterial) return oldMat;
    if (this._matCache.has(oldMat)) return this._matCache.get(oldMat);

    // Phones use ultra-fast pure MeshLambertMaterial (zero envMap/specular GPU stalls); Laptop iGPU keeps crisp Phong!
    const isGlossy = !this.isMobile && ((oldMat.metalness >= 0.45) || (oldMat.roughness < 0.38) || !!oldMat.transparent || !!oldMat.userData?.keepGlossy);
    let nextMat;
    if (isGlossy) {
      nextMat = new THREE.MeshPhongMaterial({
        color: oldMat.color ? oldMat.color.clone() : new THREE.Color(0xffffff),
        map: oldMat.map || null,
        envMap: oldMat.envMap || null,
        reflectivity: oldMat.envMap ? (oldMat.metalness >= 0.7 ? 0.42 : 0.28) : 0.0,
        combine: THREE.MixOperation,
        emissive: oldMat.emissive ? oldMat.emissive.clone() : new THREE.Color(0x000000),
        emissiveMap: oldMat.emissiveMap || null,
        emissiveIntensity: oldMat.emissiveIntensity ?? 1.0,
        specular: new THREE.Color(oldMat.metalness >= 0.6 ? 0xe2e8f0 : 0x64748b),
        shininess: oldMat.roughness < 0.2 ? 115 : 52,
        transparent: !!oldMat.transparent,
        opacity: oldMat.opacity ?? 1.0,
        side: oldMat.side,
        depthWrite: oldMat.depthWrite,
        flatShading: !!oldMat.flatShading
      });
    } else {
      nextMat = new THREE.MeshLambertMaterial({
        color: oldMat.color ? oldMat.color.clone() : new THREE.Color(0xffffff),
        map: oldMat.map || null,
        emissive: oldMat.emissive ? oldMat.emissive.clone() : new THREE.Color(0x000000),
        emissiveMap: oldMat.emissiveMap || null,
        emissiveIntensity: oldMat.emissiveIntensity ?? 1.0,
        transparent: !!oldMat.transparent,
        opacity: oldMat.opacity ?? 1.0,
        side: oldMat.side,
        depthWrite: oldMat.depthWrite,
        flatShading: !!oldMat.flatShading
      });
    }

    this._matCache.set(oldMat, nextMat);
    this.convertedCount++;
    return nextMat;
  }

  convertObjectMaterialsIfLightGpu(root) {
    if (!this.isLightGpu || !root) return;
    root.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material = obj.material.map((m) => this._convertStandardMaterialFast(m));
        } else if (obj.material.isMeshStandardMaterial) {
          obj.material = this._convertStandardMaterialFast(obj.material);
        }
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
  }

  _collectCullables(node, depth, tmpBox, tmpSize, tmpCenter, detailDist, skylineDist) {
    if (!node || !node.visible) return;
    if (this._isInsideDynamicRoot(node)) return;
    if (node.userData?.neverCull) return;
    if (node.isInstancedMesh || node.isPoints || node.isLine) return;

    // If a container has dynamic children (like SafeHouse or Airport Tower with radar dish), recurse into children instead of culling whole parent
    if (this._hasDynamicDescendant(node)) {
      if (depth < 2 && node.children) {
        for (let i = 0; i < node.children.length; i++) {
          this._collectCullables(node.children[i], depth + 1, tmpBox, tmpSize, tmpCenter, detailDist, skylineDist);
        }
      }
      return;
    }

    tmpBox.setFromObject(node);
    if (tmpBox.isEmpty()) return;
    tmpBox.getSize(tmpSize);
    tmpBox.getCenter(tmpCenter);

    const horizSpan = Math.max(tmpSize.x, tmpSize.z);
    // NEVER distance-cull flat ground slabs, asphalt roads, sidewalks, or bridge decks (prevents ground disappearing into water!)
    if (node.isMesh && tmpSize.y <= 3.2 && horizSpan >= 24 && tmpCenter.y < 1.2) {
      node.updateMatrix();
      node.matrixAutoUpdate = false;
      this.frozenCount++;
      return;
    }
    // If a group spans > 165m (e.g. compGroup spanning multiple districts), split it into its children for tight culling!
    if (horizSpan > 165) {
      if (depth < 2 && node.isGroup && node.children && node.children.length > 1) {
        for (let i = 0; i < node.children.length; i++) {
          this._collectCullables(node.children[i], depth + 1, tmpBox, tmpSize, tmpCenter, detailDist, skylineDist);
        }
      }
      return;
    }

    const isSkyline = tmpSize.y > 22 || horizSpan > 78;
    const maxDist = isSkyline ? skylineDist : detailDist;
    this.cullables.push({
      obj: node,
      cx: tmpCenter.x,
      cz: tmpCenter.z,
      maxDistSq: maxDist * maxDist
    });

    // Freeze static child matrices on ALL hardware tiers -> massive CPU boost!
    node.traverse((sub) => {
      if (sub.isMesh && !this._isInsideDynamicRoot(sub)) {
        sub.updateMatrix();
        sub.matrixAutoUpdate = false;
        this.frozenCount++;
      }
    });
  }

  // Call ONCE right after the entire world, vehicles, traffic & NPCs have been built!
  bakeScene({ traffic, citizens, livingCity, cityDensity, downtown, interiors, completeExp, horrorAtmo, storyDrama, pickups, worldRefs }) {
    // Register all animated/dynamic roots so they are NEVER frozen or wrongly culled!
    if (traffic?.cars) for (const c of traffic.cars) this._dynamicRoots.add(c.mesh);
    if (citizens?.citizens) for (const c of citizens.citizens) if (c.rig?.root) this._dynamicRoots.add(c.rig.root);
    if (citizens?.rescueTarget?.rig?.root) this._dynamicRoots.add(citizens.rescueTarget.rig.root);
    if (citizens?.salmaTarget?.rig?.root) this._dynamicRoots.add(citizens.salmaTarget.rig.root);
    if (livingCity?.peds) for (const p of livingCity.peds) this._dynamicRoots.add(p.root);
    if (livingCity?.checkpoints) for (const cp of livingCity.checkpoints) this._dynamicRoots.add(cp.group);
    if (cityDensity?.pedestrians) for (const p of cityDensity.pedestrians) this._dynamicRoots.add(p.root);
    if (cityDensity?.aviationBeacons) for (const b of cityDensity.aviationBeacons) this._dynamicRoots.add(b.mesh);
    if (cityDensity?.eventVisual?.grp) this._dynamicRoots.add(cityDensity.eventVisual.grp);
    if (horrorAtmo?.ghostBus?.root) this._dynamicRoots.add(horrorAtmo.ghostBus.root);
    if (horrorAtmo?.mimicDecoys) for (const d of horrorAtmo.mimicDecoys) this._dynamicRoots.add(d.root);
    if (horrorAtmo?.abandonedCars) for (const a of horrorAtmo.abandonedCars) this._dynamicRoots.add(a.root);
    if (horrorAtmo?.kushSigils) for (const s of horrorAtmo.kushSigils) this._dynamicRoots.add(s.root);
    if (storyDrama?.campGroup) this._dynamicRoots.add(storyDrama.campGroup);
    if (downtown?.boats) for (const b of downtown.boats) this._dynamicRoots.add(b.mesh);
    if (downtown?.fountainJets) for (const j of downtown.fountainJets) this._dynamicRoots.add(j);
    if (interiors?.interiors) for (const it of interiors.interiors) if (it.ringMesh) this._dynamicRoots.add(it.ringMesh);
    if (completeExp?.interiors) for (const it of completeExp.interiors) if (it.ringMesh) this._dynamicRoots.add(it.ringMesh);
    if (worldRefs?.airportRadarDish) this._dynamicRoots.add(worldRefs.airportRadarDish);
    if (pickups) for (const p of pickups) if (p?.mesh) this._dynamicRoots.add(p.mesh);
    if (worldRefs?.waypointBeam) this._dynamicRoots.add(worldRefs.waypointBeam);
    if (worldRefs?.riftGroup) this._dynamicRoots.add(worldRefs.riftGroup);
    if (worldRefs?.dustPoints) this._dynamicRoots.add(worldRefs.dustPoints);
    if (worldRefs?.starsPoints) this._dynamicRoots.add(worldRefs.starsPoints);
    if (worldRefs?.mugranGate) this._dynamicRoots.add(worldRefs.mugranGate);
    if (worldRefs?.makNimrGate) this._dynamicRoots.add(worldRefs.makNimrGate);
    if (worldRefs?.bridgeGate) this._dynamicRoots.add(worldRefs.bridgeGate);
    if (worldRefs?.omdGate) this._dynamicRoots.add(worldRefs.omdGate);
    if (worldRefs?.shambatGate) this._dynamicRoots.add(worldRefs.shambatGate);
    if (worldRefs?.skyBeam) this._dynamicRoots.add(worldRefs.skyBeam);
    if (worldRefs?.omdSkyBeam) this._dynamicRoots.add(worldRefs.omdSkyBeam);
    if (worldRefs?.sahaSkyBeam) this._dynamicRoots.add(worldRefs.sahaSkyBeam);
    if (worldRefs?.stadiumSkyBeam) this._dynamicRoots.add(worldRefs.stadiumSkyBeam);
    if (completeExp?.gates) {
      Object.values(completeExp.gates).forEach((gt) => { if (gt) this._dynamicRoots.add(gt); });
    }
    if (this.safeHouse?.gateMesh) this._dynamicRoots.add(this.safeHouse.gateMesh);

    // 1. Convert heavy PBR MeshStandardMaterials -> fast Lambert/Phong on BOTH Mobile AND Integrated Laptop GPUs!
    if (this.isLightGpu) {
      this.scene.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          let inWeapon = false;
          for (let p = obj; p; p = p.parent) { if (p === this.weaponRig) { inWeapon = true; break; } }
          if (inWeapon) return;
          if (Array.isArray(obj.material)) {
            obj.material = obj.material.map((m) => this._convertStandardMaterialFast(m));
          } else if (obj.material.isMeshStandardMaterial) {
            obj.material = this._convertStandardMaterialFast(obj.material);
          }
          obj.castShadow = false;
          obj.receiveShadow = false;
        }
      });

      if (cityDensity && Array.isArray(cityDensity.nightMaterials)) {
        cityDensity.nightMaterials = cityDensity.nightMaterials.map((m) => this._matCache.get(m) || m);
      }
      if (this.vehicles?.vehicles) {
        for (const v of this.vehicles.vehicles) {
          if (v.paintMat && this._matCache.has(v.paintMat)) {
            v.paintMat = this._matCache.get(v.paintMat);
          }
        }
      }
      if (worldRefs && worldRefs.roadMat && this._matCache.has(worldRefs.roadMat)) {
        worldRefs.roadMat = this._matCache.get(worldRefs.roadMat);
      }
      // Also attach material hook on VehicleManager so lazily built cockpits convert cleanly on mobile/iGPU!
      if (this.vehicles) {
        this.vehicles.onCockpitBuilt = (cockpitGrp) => this.convertObjectMaterialsIfLightGpu(cockpitGrp);
      }
    }

    // 2. Build Recursive Spatial Distance Cull List & Freeze Static Matrices on ALL TIERS (Mobile + Laptop + Desktop!)
    const detailDist  = this.tier === 'mobile' ? 76 : (this.tier === 'laptop_igpu' ? 195 : 300);
    const skylineDist = this.tier === 'mobile' ? 140 : (this.tier === 'laptop_igpu' ? 360 : 520);

    const tmpBox = new THREE.Box3();
    const tmpSize = new THREE.Vector3();
    const tmpCenter = new THREE.Vector3();

    this.scene.updateMatrixWorld(true);
    for (let i = 0; i < this.scene.children.length; i++) {
      this._collectCullables(this.scene.children[i], 0, tmpBox, tmpSize, tmpCenter, detailDist, skylineDist);
    }
  }

  // Call every frame inside animate() — throttled internally to run every 160ms!
  update(elapsed, focusPos, { flashlight, headlight, fxLight, worldRefs, isNight = false, blackoutActive = false }) {
    // 1. Toggle zero-intensity dynamic lights off so shaders skip inactive lights
    if (flashlight) flashlight.visible = flashlight.intensity > 0.01;
    if (headlight) headlight.visible = headlight.intensity > 0.01;
    if (fxLight) fxLight.visible = fxLight.intensity > 0.01;

    // 2. SafeHouse PointLights only active when player is within 52m of Safe House!
    if (this.safeHouse && focusPos) {
      const shPos = this.safeHouse.getCourtyardPos();
      const nearHome = ((focusPos.x - shPos.x) ** 2 + (focusPos.z - shPos.z) ** 2) < (52 * 52);
      if (this.safeHouse.roomLight) this.safeHouse.roomLight.visible = nearHome;
      if (this.safeHouse.floodLights) {
        for (let i = 0; i < this.safeHouse.floodLights.length; i++) {
          this.safeHouse.floodLights[i].visible = nearHome;
        }
      }
    }

    if (elapsed - this._lastTick < 0.16) return;
    this._lastTick = elapsed;
    if (!focusPos) return;

    // 3. Distance-cull parked vehicles across ALL tiers!
    if (this.vehicles && this.vehicles.updateVisibility) {
      this.vehicles.updateVisibility(focusPos, this.tier);
    }

    // 4. Spatial distance culling for static world groups/meshes across ALL tiers!
    const fx = focusPos.x;
    const fz = focusPos.z;
    for (let i = 0; i < this.cullables.length; i++) {
      const c = this.cullables[i];
      const dx = fx - c.cx;
      const dz = fz - c.cz;
      c.obj.visible = (dx * dx + dz * dz) <= c.maxDistSq;
    }

    // 5. Distance-cull streetlamp glow sprites across ALL tiers!
    if (worldRefs && worldRefs.allLamps) {
      const lampR = this.tier === 'mobile' ? 62 : (this.tier === 'laptop_igpu' ? 165 : 240);
      const lampMaxSq = lampR * lampR;
      for (let i = 0; i < worldRefs.allLamps.length; i++) {
        const bulb = worldRefs.allLamps[i].bulb;
        if (!bulb) continue;
        if (!isNight || blackoutActive) {
          bulb.visible = false;
        } else {
          const dx = fx - bulb.position.x;
          const dz = fz - bulb.position.z;
          bulb.visible = (dx * dx + dz * dz) <= lampMaxSq;
        }
      }
    }
  }
}

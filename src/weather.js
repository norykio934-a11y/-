import * as THREE from 'three';

const NIGHT_BG  = new THREE.Color(0x040712);
const NIGHT_FOG = new THREE.Color(0x060a16);
const HABOOB_BG = new THREE.Color(0x2c170b);
const HABOOB_FOG = new THREE.Color(0x472612);
const RAGE_FOG  = new THREE.Color(0x28080a);
const FLASH_BG  = new THREE.Color(0x7c96c2);

export class WeatherSystem {
  constructor(scene, hemiLight, dirLight, audio, onWeatherChange) {
    this.scene = scene;
    this.hemiLight = hemiLight;
    this.dirLight = dirLight;
    this.audio = audio;
    this.onWeatherChange = onWeatherChange;

    // Modes: 'clear' | 'haboob' | 'storm' | 'apocalypse' (boss enrage)
    this.mode = 'clear';
    this.haboobLevel = 0;      // 0..1 smooth blend
    this.lightningFlash = 0;   // 0..1 transient bolt illumination
    this.nextBoltTimer = 8.0;
    this.thunderDelay = -1;

    // Dedicated Lightning Directional Flash Light
    this.boltLight = new THREE.DirectionalLight(0xdbeafe, 0);
    this.boltLight.position.set(35, 95, -90);
    scene.add(this.boltLight);

    // High-speed swirling Haboob Sandstorm Particle Field (follows player!)
    const count = 650;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = 0.2 + Math.random() * 11;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    this.sandGeo = new THREE.BufferGeometry();
    this.sandGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.sandMat = new THREE.PointsMaterial({
      color: 0xd99652,
      size: 0.22,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.sandPoints = new THREE.Points(this.sandGeo, this.sandMat);
    scene.add(this.sandPoints);

    // Visual Sky Lightning Bolt Mesh
    const boltPts = [
      new THREE.Vector3(-42, 120, -210),
      new THREE.Vector3(-34, 88, -205),
      new THREE.Vector3(-49, 64, -200),
      new THREE.Vector3(-38, 36, -196),
      new THREE.Vector3(-46, 5, -194)
    ];
    this.boltLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(boltPts),
      new THREE.LineBasicMaterial({ color: 0xeef6ff, transparent: true, opacity: 0 })
    );
    scene.add(this.boltLine);
  }

  setMode(newMode, announce = true) {
    if (this.mode === newMode) return;
    this.mode = newMode;
    if (newMode === 'storm' || newMode === 'apocalypse') {
      this.nextBoltTimer = 1.6;
    }
    if (announce && this.onWeatherChange) {
      this.onWeatherChange(newMode);
    }
  }

  triggerLightning(positionHint = null) {
    this.lightningFlash = 1.0;
    this.thunderDelay = 0.35 + Math.random() * 0.45;
    if (positionHint) {
      const ox = positionHint.x + (Math.random() - 0.5) * 90;
      const oz = positionHint.z - 55 - Math.random() * 65;
      this.boltLine.position.set(ox + 42, 0, oz + 200);
    }
  }

  update(dt, elapsed, focusPos, active = true) {
    if (!active) {
      this.audio.setHaboobVolume(0);
      return;
    }

    const targetHaboob = (this.mode === 'haboob') ? 1.0 : (this.mode === 'apocalypse' ? 0.72 : 0.0);
    this.haboobLevel = THREE.MathUtils.lerp(this.haboobLevel, targetHaboob, dt * 0.65);
    this.audio.setHaboobVolume(this.haboobLevel);

    // Lightning scheduling during Storm / Apocalypse / occasional distant flashes in Haboob
    if (this.mode === 'storm' || this.mode === 'apocalypse' || this.mode === 'haboob') {
      this.nextBoltTimer -= dt;
      if (this.nextBoltTimer <= 0) {
        this.triggerLightning(focusPos);
        this.nextBoltTimer = this.mode === 'apocalypse'
          ? (4.2 + Math.random() * 4.5)
          : (this.mode === 'storm' ? (6.0 + Math.random() * 6.5) : (13.0 + Math.random() * 9.0));
      }
    }

    // Delayed Thunderclap Audio
    if (this.thunderDelay > 0) {
      this.thunderDelay -= dt;
      if (this.thunderDelay <= 0) {
        this.audio.play('thunder', { volume: this.mode === 'haboob' ? 0.55 : 0.92, pitchVar: 0.08 });
      }
    }

    // Decay Lightning Double-Flash
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
    }
    const flicker = this.lightningFlash > 0 ? (Math.sin(elapsed * 55) > -0.35 ? this.lightningFlash : this.lightningFlash * 0.25) : 0;

    // Blend Sky & Fog Density + Colors seamlessly!
    const baseBg = NIGHT_BG.clone().lerp(HABOOB_BG, this.haboobLevel);
    const baseFog = NIGHT_FOG.clone().lerp(HABOOB_FOG, this.haboobLevel);
    if (this.mode === 'apocalypse') {
      baseFog.lerp(RAGE_FOG, 0.55);
    }
    if (flicker > 0.05) {
      baseBg.lerp(FLASH_BG, flicker * 0.52);
      baseFog.lerp(FLASH_BG, flicker * 0.28);
    }

    this.scene.background.copy(baseBg);
    this.scene.fog.color.copy(baseFog);
    const targetDensity = 0.0135 + this.haboobLevel * 0.032 + (this.mode === 'storm' ? 0.0045 : 0);
    this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, targetDensity, dt * 1.4);

    // Dynamic Bolt Lighting & Visual Sky Crack
    this.boltLight.intensity = flicker * 4.5;
    this.boltLine.material.opacity = flicker * 0.95;
    this.hemiLight.intensity = 1.05 + flicker * 1.65 - this.haboobLevel * 0.22;
    this.dirLight.intensity = 1.35 + flicker * 1.2 - this.haboobLevel * 0.45;

    // Animate Swirling Haboob Dust Particles around the player/vehicle
    this.sandMat.opacity = this.haboobLevel * 0.72;
    this.sandPoints.visible = this.haboobLevel > 0.03;
    if (this.sandPoints.visible) {
      this.sandPoints.position.set(focusPos.x, 0, focusPos.z);
      const arr = this.sandGeo.attributes.position.array;
      const windSpeed = 24 * this.haboobLevel;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += windSpeed * dt;
        arr[i + 1] += Math.sin(elapsed * 4 + i) * 0.6 * dt;
        arr[i + 2] += windSpeed * 0.35 * dt;
        if (arr[i] > 22) arr[i] = -22;
        if (arr[i + 2] > 22) arr[i + 2] = -22;
        if (arr[i + 1] < 0.2 || arr[i + 1] > 11) arr[i + 1] = 0.5 + Math.random() * 9;
      }
      this.sandGeo.attributes.position.needsUpdate = true;
    }
  }
}

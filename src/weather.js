import * as THREE from 'three';

const MORNING_BG  = new THREE.Color(0x527aa3);
const MORNING_FOG = new THREE.Color(0x7898b8);
const DAY_BG      = new THREE.Color(0x6c96c2);
const DAY_FOG     = new THREE.Color(0x95b2cc);
const SUNSET_BG   = new THREE.Color(0x8a4524);
const SUNSET_FOG  = new THREE.Color(0xb06234);
const NIGHT_BG    = new THREE.Color(0x040712);
const NIGHT_FOG   = new THREE.Color(0x060a16);
const HABOOB_BG   = new THREE.Color(0x3b2010);
const HABOOB_FOG  = new THREE.Color(0x593118);
const RAGE_FOG    = new THREE.Color(0x28080a);
const FLASH_BG    = new THREE.Color(0x8ba6d4);

export class WeatherSystem {
  constructor(scene, hemiLight, dirLight, audio, onWeatherChange, isMobile = false) {
    this.isMobile = isMobile;
    this._tmpBg = new THREE.Color();
    this._tmpFog = new THREE.Color();
    this._tmpSunDir = new THREE.Vector3();
    this.scene = scene;
    this.hemiLight = hemiLight;
    this.dirLight = dirLight;
    this.audio = audio;
    this.onWeatherChange = onWeatherChange;

    // Real 24-Hour Khartoum Day/Night Clock (Starts at 15:30 Golden Afternoon!)
    this.timeHours = 15.5;
    this.hoursPerRealMinute = 1.65; // ~1 full day cycle every 14.5 minutes
    this.timeFrozenAtNight = false;

    this.mode = 'clear'; // 'clear' | 'haboob' | 'storm' | 'apocalypse'
    this.haboobLevel = 0;
    this.lightningFlash = 0;
    this.nextBoltTimer = 8.0;
    this.thunderDelay = -1;

    // Lightning flash boosts dirLight & hemiLight directly (avoids compiling a 2nd DirectionalLight into every shader!)
    this.boltLight = { intensity: 0 };

    const count = isMobile ? 180 : 650;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = 0.2 + Math.random() * 11;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    this.sandGeo = new THREE.BufferGeometry();
    this.sandGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.sandMat = new THREE.PointsMaterial({ color: 0xd99652, size: 0.22, transparent: true, opacity: 0.0, depthWrite: false });
    this.sandPoints = new THREE.Points(this.sandGeo, this.sandMat);
    scene.add(this.sandPoints);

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

  getSunDirection() {
    if (!this.isNight()) {
      const sunAngle = ((this.timeHours - 6) / 12) * Math.PI;
      return this._tmpSunDir.set(Math.cos(sunAngle), Math.max(0.14, Math.sin(sunAngle)), -0.62).normalize();
    }
    return this._tmpSunDir.set(-0.35, 0.34, -0.88).normalize();
  }

  isNight() {
    return this.timeHours >= 19.0 || this.timeHours < 5.75;
  }

  getFormattedClock() {
    const h = Math.floor(this.timeHours) % 24;
    const m = Math.floor((this.timeHours - Math.floor(this.timeHours)) * 60);
    const pad = (n) => (n < 10 ? '0' + n : String(n));
    const phase = h >= 6 && h < 12 ? 'صباحاً' : (h >= 12 && h < 17 ? 'عصراً' : (h >= 17 && h < 19 ? 'غروب' : 'ليلاً'));
    return `${pad(h)}:${pad(m)} ${phase}`;
  }

  setTime(hours) {
    this.timeHours = ((hours % 24) + 24) % 24;
  }

  setMode(newMode, announce = true) {
    if (this.mode === newMode) return;
    this.mode = newMode;
    if (newMode === 'storm' || newMode === 'apocalypse') this.nextBoltTimer = 1.6;
    if (announce && this.onWeatherChange) this.onWeatherChange(newMode);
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

  _computeSkyForHour(h) {
    const bg = this._tmpBg;
    const fog = this._tmpFog;
    let hemiInt = 1.05;
    let dirInt = 1.35;
    let sunAngle = ((h - 6) / 12) * Math.PI; // 0 at 6am, PI/2 at noon, PI at 6pm

    if (h >= 6 && h < 9) {
      const t = (h - 6) / 3;
      bg.lerpColors(SUNSET_BG, MORNING_BG, t);
      fog.lerpColors(SUNSET_FOG, MORNING_FOG, t);
      hemiInt = THREE.MathUtils.lerp(1.4, 2.0, t);
      dirInt = THREE.MathUtils.lerp(1.8, 2.5, t);
    } else if (h >= 9 && h < 16.5) {
      const t = Math.min(1, (h - 9) / 2);
      bg.lerpColors(MORNING_BG, DAY_BG, t);
      fog.lerpColors(MORNING_FOG, DAY_FOG, t);
      hemiInt = 2.15;
      dirInt = 2.65;
    } else if (h >= 16.5 && h < 18.75) {
      const t = (h - 16.5) / 2.25;
      bg.lerpColors(DAY_BG, SUNSET_BG, t);
      fog.lerpColors(DAY_FOG, SUNSET_FOG, t);
      hemiInt = THREE.MathUtils.lerp(2.15, 1.35, t);
      dirInt = THREE.MathUtils.lerp(2.65, 1.9, t);
    } else if (h >= 18.75 && h < 20.0) {
      const t = (h - 18.75) / 1.25;
      bg.lerpColors(SUNSET_BG, NIGHT_BG, t);
      fog.lerpColors(SUNSET_FOG, NIGHT_FOG, t);
      hemiInt = THREE.MathUtils.lerp(1.35, 1.0, t);
      dirInt = THREE.MathUtils.lerp(1.9, 1.25, t);
    } else if (h >= 4.75 && h < 6.0) {
      const t = (h - 4.75) / 1.25;
      bg.lerpColors(NIGHT_BG, SUNSET_BG, t);
      fog.lerpColors(NIGHT_FOG, SUNSET_FOG, t);
      hemiInt = THREE.MathUtils.lerp(1.0, 1.4, t);
      dirInt = THREE.MathUtils.lerp(1.25, 1.8, t);
    } else {
      bg.copy(NIGHT_BG);
      fog.copy(NIGHT_FOG);
      hemiInt = 1.0;
      dirInt = 1.25;
    }
    return { bg, fog, hemiInt, dirInt, sunAngle };
  }

  update(dt, elapsed, focusPos, active = true) {
    if (!active) {
      this.audio.setHaboobVolume(0);
      return;
    }

    // Advance 24h Khartoum clock smoothly
    if (!this.timeFrozenAtNight) {
      this.timeHours = (this.timeHours + (this.hoursPerRealMinute / 60) * dt) % 24;
    }

    const sky = this._computeSkyForHour(this.timeHours);
    const nightNow = this.isNight();

    // Update Sun / Rift Directional Light Position
    if (!nightNow) {
      this.dirLight.position.set(Math.cos(sky.sunAngle) * 120, Math.max(18, Math.sin(sky.sunAngle) * 110), -110);
      this.dirLight.color.setHex(this.timeHours > 16.5 ? 0xffa44d : 0xfff3d8);
    } else {
      this.dirLight.position.set(-72, 85, -248);
      this.dirLight.color.setHex(0xffb857);
    }

    const targetHaboob = (this.mode === 'haboob') ? 1.0 : (this.mode === 'apocalypse' ? 0.72 : 0.0);
    this.haboobLevel = THREE.MathUtils.lerp(this.haboobLevel, targetHaboob, dt * 0.65);
    this.audio.setHaboobVolume(this.haboobLevel);

    if (this.mode === 'storm' || this.mode === 'apocalypse' || this.mode === 'haboob') {
      this.nextBoltTimer -= dt;
      if (this.nextBoltTimer <= 0) {
        this.triggerLightning(focusPos);
        this.nextBoltTimer = this.mode === 'apocalypse'
          ? (4.2 + Math.random() * 4.5)
          : (this.mode === 'storm' ? (6.0 + Math.random() * 6.5) : (13.0 + Math.random() * 9.0));
      }
    }

    if (this.thunderDelay > 0) {
      this.thunderDelay -= dt;
      if (this.thunderDelay <= 0) {
        this.audio.play('thunder', { volume: this.mode === 'haboob' ? 0.55 : 0.92, pitchVar: 0.08 });
      }
    }

    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
    }
    const flicker = this.lightningFlash > 0 ? (Math.sin(elapsed * 55) > -0.35 ? this.lightningFlash : this.lightningFlash * 0.25) : 0;

    const baseBg = sky.bg.lerp(HABOOB_BG, this.haboobLevel);
    const baseFog = sky.fog.lerp(HABOOB_FOG, this.haboobLevel);
    if (this.mode === 'apocalypse') baseFog.lerp(RAGE_FOG, 0.55);
    if (flicker > 0.05) {
      baseBg.lerp(FLASH_BG, flicker * 0.52);
      baseFog.lerp(FLASH_BG, flicker * 0.28);
    }

    this.scene.background.copy(baseBg);
    this.scene.fog.color.copy(baseFog);
    const baseDensity = nightNow ? 0.0135 : 0.0055;
    const targetDensity = baseDensity + this.haboobLevel * 0.032 + (this.mode === 'storm' ? 0.004 : 0);
    this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, targetDensity, dt * 1.4);

    this.boltLight.intensity = flicker * 4.5;
    this.boltLine.material.opacity = flicker * 0.95;
    this.hemiLight.intensity = sky.hemiInt + flicker * 2.2 - this.haboobLevel * 0.22;
    this.dirLight.intensity = sky.dirInt + flicker * 2.4 - this.haboobLevel * 0.45;

    // Swirling Haboob Dust Field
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

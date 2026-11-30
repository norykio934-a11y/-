// Studio WebAudio Engine V24: Multi-Layer 5-Speed Realistic Car Engines (V8/Diesel/Turbo GT/2-Stroke Raksha),
// Dynamic Tire Drift Screech, High-Speed Wind Rush, Car Ignition/Door Thud, Master Compressor & Punchy Weapons!

const SOUND_FILES = {
  akm: '/audio/akm.wav',
  shotgun: '/audio/shotgun.wav',
  sniper: '/audio/sniper.wav',
  reload: '/audio/reload.wav',
  explosion: '/audio/explosion.wav',
  growl: '/audio/growl.wav',
  boss_roar: '/audio/boss_roar.wav',
  hit: '/audio/hit.wav',
  headshot: '/audio/headshot.wav',
  cash: '/audio/cash.wav',
  step: '/audio/step.wav',
  hurt: '/audio/hurt.wav',
  dash: '/audio/dash.wav',
  ambient: '/audio/ambient.wav',
  engine: '/audio/engine.wav',
  horn: '/audio/horn.wav',
  crash: '/audio/crash.wav',
  thunder: '/audio/thunder.wav',
  haboob: '/audio/haboob.wav',
  timeshift: '/audio/timeshift.wav',
  perk_drink: '/audio/perk_drink.wav',
  siren: '/audio/siren.wav',
  radio_beep: '/audio/radio_beep.wav',
  wave_horn: '/audio/wave_horn.wav',
  gate_metal: '/audio/gate_metal.wav',
  sleep_chime: '/audio/sleep_chime.wav',
  mission_complete: '/audio/mission_complete.wav',
  citizen_panic: '/audio/citizen_panic.wav'
};

function makeDistortionCurve(amount = 28) {
  const n = 256;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.buffers = new Map();
    this.master = null;
    this.compressor = null;
    this.noiseBuffer = null;

    this.ambientSrc = null;
    this.engineSrc = null;
    this.engineGain = null;
    this.haboobSrc = null;
    this.haboobGain = null;

    // Multi-Layer Realistic Vehicle Synth Nodes
    this.vSynth = null;
    this.prevGear = 1;
    this.prevThrottle = 0;
    this.lastBovTime = 0;

    this.loadingPromise = null;
    this.lastStepTime = 0;
  }

  async init() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.16;

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch (_) {}
    }
    if (!this.loadingPromise) {
      this.loadingPromise = this._preloadAll();
    }
    await this.loadingPromise;
    this._startLoops();
  }

  _createNoiseBuffer() {
    if (!this.ctx || this.noiseBuffer) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
  }

  async _preloadAll() {
    const entries = Object.entries(SOUND_FILES);
    await Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const resp = await fetch(url);
          if (!resp.ok) return;
          const arr = await resp.arrayBuffer();
          const buf = await this.ctx.decodeAudioData(arr);
          this.buffers.set(key, buf);
        } catch (_) {}
      })
    );
  }

  _startLoops() {
    if (!this.ctx) return;

    // Night Ambience
    if (!this.ambientSrc && this.buffers.has('ambient')) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.buffers.get('ambient');
        src.loop = true;
        const g = this.ctx.createGain();
        g.gain.value = 0.24;
        src.connect(g);
        g.connect(this.master);
        src.start(0);
        this.ambientSrc = src;
      } catch (_) {}
    }

    // WAV Engine Layer (subtle realistic mechanical texture blended with synthesized multi-cylinder exhaust!)
    if (!this.engineSrc && this.buffers.has('engine')) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.buffers.get('engine');
        src.loop = true;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 950;
        const g = this.ctx.createGain();
        g.gain.value = 0.0001;
        src.connect(lp);
        lp.connect(g);
        g.connect(this.master);
        src.start(0);
        this.engineSrc = src;
        this.engineGain = g;
      } catch (_) {}
    }

    // Multi-Cylinder Realistic Vehicle Exhaust, Turbo Whine, Tire Screech & Wind Rush Synth!
    if (!this.vSynth && this.noiseBuffer) {
      try {
        const ctx = this.ctx;

        // 1) Engine Exhaust Bus: Sub + Main Cylinder Saw + Harmonic Growl -> Soft Saturation -> Dynamic Lowpass
        const engOut = ctx.createGain();
        engOut.gain.value = 0.0001;

        const engFilter = ctx.createBiquadFilter();
        engFilter.type = 'lowpass';
        engFilter.frequency.value = 260;
        engFilter.Q.value = 2.4;

        const shaper = ctx.createWaveShaper();
        shaper.curve = makeDistortionCurve(24);
        shaper.oversample = '2x';

        const oscSub = ctx.createOscillator();
        oscSub.type = 'triangle';
        oscSub.frequency.value = 42;
        const subGain = ctx.createGain();
        subGain.gain.value = 0.55;

        const oscMain = ctx.createOscillator();
        oscMain.type = 'sawtooth';
        oscMain.frequency.value = 84;
        const mainGain = ctx.createGain();
        mainGain.gain.value = 0.34;

        const oscHarm = ctx.createOscillator();
        oscHarm.type = 'sawtooth';
        oscHarm.frequency.value = 126;
        const harmGain = ctx.createGain();
        harmGain.gain.value = 0.16;

        // Turbocharger Whine Oscillator (for GT & Turbo Hilux)
        const oscTurbo = ctx.createOscillator();
        oscTurbo.type = 'sine';
        oscTurbo.frequency.value = 1400;
        const turboGain = ctx.createGain();
        turboGain.gain.value = 0.0001;

        oscSub.connect(subGain); subGain.connect(shaper);
        oscMain.connect(mainGain); mainGain.connect(shaper);
        oscHarm.connect(harmGain); harmGain.connect(shaper);
        shaper.connect(engFilter);
        engFilter.connect(engOut);
        engOut.connect(this.master);

        oscTurbo.connect(turboGain);
        turboGain.connect(this.master);

        oscSub.start(0);
        oscMain.start(0);
        oscHarm.start(0);
        oscTurbo.start(0);

        // 2) Tire Screech / Drift Squeal Loop (Bandpass Resonant Noise!)
        const screechSrc = ctx.createBufferSource();
        screechSrc.buffer = this.noiseBuffer;
        screechSrc.loop = true;
        const screechBp = ctx.createBiquadFilter();
        screechBp.type = 'bandpass';
        screechBp.frequency.value = 1350;
        screechBp.Q.value = 7.5;
        const screechGain = ctx.createGain();
        screechGain.gain.value = 0.0001;
        screechSrc.connect(screechBp);
        screechBp.connect(screechGain);
        screechGain.connect(this.master);
        screechSrc.start(0);

        // 3) High-Speed Wind Rush Loop
        const windSrc = ctx.createBufferSource();
        windSrc.buffer = this.noiseBuffer;
        windSrc.loop = true;
        const windLp = ctx.createBiquadFilter();
        windLp.type = 'bandpass';
        windLp.frequency.value = 320;
        windLp.Q.value = 0.9;
        const windGain = ctx.createGain();
        windGain.gain.value = 0.0001;
        windSrc.connect(windLp);
        windLp.connect(windGain);
        windGain.connect(this.master);
        windSrc.start(0);

        this.vSynth = {
          oscSub, oscMain, oscHarm, oscTurbo,
          engFilter, engOut, turboGain,
          screechBp, screechGain, windLp, windGain
        };
      } catch (_) {}
    }

    // Haboob Dust Storm Roar Loop
    if (!this.haboobSrc && this.buffers.has('haboob')) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.buffers.get('haboob');
        src.loop = true;
        const g = this.ctx.createGain();
        g.gain.value = 0.0001;
        src.connect(g);
        g.connect(this.master);
        src.start(0);
        this.haboobSrc = src;
        this.haboobGain = g;
      } catch (_) {}
    }
  }

  // Authentic Car Door Slam + Starter Crank + Engine Ignition Fire-Up!
  playCarEnter(kind = 'hilux') {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      // 1. Solid metallic car door thud
      const doorOsc = this.ctx.createOscillator();
      const doorG = this.ctx.createGain();
      doorOsc.type = 'sine';
      doorOsc.frequency.setValueAtTime(145, t);
      doorOsc.frequency.exponentialRampToValueAtTime(38, t + 0.11);
      doorG.gain.setValueAtTime(0.45, t);
      doorG.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      doorOsc.connect(doorG); doorG.connect(this.master);
      doorOsc.start(t); doorOsc.stop(t + 0.14);

      // 2. Engine starter crank & flare-up roar
      const startOsc = this.ctx.createOscillator();
      const startG = this.ctx.createGain();
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = kind === 'gt' ? 900 : 520;
      startOsc.type = 'sawtooth';
      const baseHz = kind === 'gt' ? 92 : (kind === 'cruiser' ? 54 : (kind === 'raksha' ? 118 : 66));
      startOsc.frequency.setValueAtTime(baseHz * 0.65, t + 0.12);
      startOsc.frequency.linearRampToValueAtTime(baseHz * 1.9, t + 0.34);
      startOsc.frequency.exponentialRampToValueAtTime(baseHz, t + 0.62);
      startG.gain.setValueAtTime(0.001, t + 0.11);
      startG.gain.linearRampToValueAtTime(0.24, t + 0.28);
      startG.gain.exponentialRampToValueAtTime(0.001, t + 0.66);
      startOsc.connect(lp); lp.connect(startG); startG.connect(this.master);
      startOsc.start(t + 0.11); startOsc.stop(t + 0.68);
    } catch (_) {}
  }

  playCarExit() {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.09);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 0.11);
    } catch (_) {}
  }

  // Turbo Blow-Off Valve ("Pshhh!") + Exhaust Pop on High-RPM Upshift
  _playTurboFlutter(isGT = false) {
    if (!this.ctx || !this.noiseBuffer || !this.master) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBovTime < 0.65) return;
    this.lastBovTime = now;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isGT ? 3200 : 2400, now);
      bp.frequency.exponentialRampToValueAtTime(1100, now + 0.18);
      bp.Q.value = 3.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(isGT ? 0.16 : 0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      src.connect(bp); bp.connect(g); g.connect(this.master);
      src.start(now); src.stop(now + 0.22);
    } catch (_) {}
  }

  // Rich Realistic 5-Speed Vehicle Audio Update (Backward-compatible with old 3-arg call too!)
  setEngineState(active, speedRatio = 0, kindOrRaksha = false, throttle = 0, driftRatio = 0, hasTurbo = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const kind = typeof kindOrRaksha === 'string' ? kindOrRaksha : (kindOrRaksha ? 'raksha' : 'hilux');
    const spd = Math.max(0, Math.min(1.25, speedRatio));
    const thr = Math.max(0, Math.min(1, throttle));

    // 5-Speed Automatic Gearbox RPM curve!
    let gear = 1;
    let gearRpm = 0.15;
    if (kind === 'raksha') {
      gear = spd < 0.45 ? 1 : 2;
      gearRpm = 0.2 + (spd / 1.0) * 0.8;
    } else {
      const edges = [0, 0.20, 0.40, 0.62, 0.84, 1.3];
      for (let gIdx = 1; gIdx <= 5; gIdx++) {
        if (spd <= edges[gIdx]) {
          gear = gIdx;
          const span = Math.max(0.05, edges[gIdx] - edges[gIdx - 1]);
          const local = (spd - edges[gIdx - 1]) / span;
          gearRpm = (gIdx === 1 ? 0.14 : 0.36) + local * (gIdx === 1 ? 0.86 : 0.64);
          break;
        }
      }
    }
    const rpm = Math.min(1.08, gearRpm + thr * 0.12);

    // Trigger turbo blow-off valve on upshift or sudden throttle lift at high speed!
    if (active && (kind === 'gt' || hasTurbo)) {
      if (gear > this.prevGear && spd > 0.22) this._playTurboFlutter(kind === 'gt');
      else if (this.prevThrottle > 0.6 && thr < 0.1 && spd > 0.45) this._playTurboFlutter(kind === 'gt');
    }
    this.prevGear = gear;
    this.prevThrottle = thr;

    // 1. Blended Studio WAV Texture Layer
    if (this.engineGain && this.engineSrc) {
      const wavGain = active ? (0.14 + rpm * 0.14 + thr * 0.06) : 0.0001;
      const baseP = kind === 'raksha' ? 1.52 : (kind === 'gt' ? 1.08 : (kind === 'cruiser' ? 0.72 : 0.86));
      const wavRate = baseP + rpm * (kind === 'gt' ? 1.15 : 0.82);
      this.engineGain.gain.setTargetAtTime(wavGain, t, 0.06);
      this.engineSrc.playbackRate.setTargetAtTime(wavRate, t, 0.06);
    }

    // 2. Multi-Cylinder Synthesized Exhaust + Turbo + Tire Drift Screech + Wind Rush
    if (this.vSynth) {
      const s = this.vSynth;
      const profile = kind === 'gt'
        ? { f0: 56, fSpan: 138, harm: 1.5, filtMin: 340, filtSpan: 1750, vol: 0.26, turbo: true }
        : (kind === 'cruiser'
          ? { f0: 34, fSpan: 76,  harm: 1.5, filtMin: 210, filtSpan: 920,  vol: 0.28, turbo: hasTurbo }
          : (kind === 'raksha'
            ? { f0: 76, fSpan: 145, harm: 2.0, filtMin: 520, filtSpan: 1400, vol: 0.19, turbo: false }
            : { f0: 42, fSpan: 92,  harm: 1.48,filtMin: 260, filtSpan: 1120, vol: 0.25, turbo: hasTurbo }));

      const freq = profile.f0 + rpm * profile.fSpan;
      s.oscSub.frequency.setTargetAtTime(freq * 0.5, t, 0.05);
      s.oscMain.frequency.setTargetAtTime(freq, t, 0.05);
      s.oscHarm.frequency.setTargetAtTime(freq * profile.harm, t, 0.05);

      const cutoff = profile.filtMin + rpm * profile.filtSpan + thr * 480;
      s.engFilter.frequency.setTargetAtTime(cutoff, t, 0.06);
      s.engOut.gain.setTargetAtTime(active ? (profile.vol * (0.55 + thr * 0.35 + rpm * 0.25)) : 0.0001, t, 0.06);

      // Turbocharger spool whine
      const wantTurbo = active && profile.turbo && rpm > 0.38;
      s.oscTurbo.frequency.setTargetAtTime(1250 + rpm * 2200, t, 0.08);
      s.turboGain.gain.setTargetAtTime(wantTurbo ? ((rpm - 0.35) * (kind === 'gt' ? 0.048 : 0.025)) : 0.0001, t, 0.08);

      // Tire Drift Screech
      const dr = active ? Math.max(0, Math.min(1, driftRatio)) : 0;
      s.screechBp.frequency.setTargetAtTime(1180 + dr * 520 + spd * 240, t, 0.05);
      s.screechGain.gain.setTargetAtTime(dr > 0.08 ? (dr * 0.22) : 0.0001, t, 0.05);

      // High-Speed Aerodynamic Wind Rush
      const windLvl = active && spd > 0.45 ? ((spd - 0.45) * 0.16) : 0.0001;
      s.windLp.frequency.setTargetAtTime(280 + spd * 620, t, 0.1);
      s.windGain.gain.setTargetAtTime(windLvl, t, 0.12);
    }
  }

  setHaboobVolume(intensity) {
    if (!this.ctx || !this.haboobGain) return;
    const target = Math.max(0.0001, Math.min(0.65, intensity * 0.58));
    this.haboobGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  // Enhanced Weapon Fire Layer (adds low-end punch + crisp mechanical snap on top of WAV!)
  playWeaponShot(wpnId, volume = 0.92, pitchVar = 0.035) {
    if (wpnId === 'mp5') this.play('akm', { volume: volume * 0.78, rate: 1.38, pitchVar });
    else if (wpnId === 'pkm') this.play('akm', { volume: Math.min(1.0, volume * 1.05), rate: 0.76, pitchVar });
    else this.play(wpnId === 'shotgun' || wpnId === 'sniper' ? wpnId : 'akm', { volume, pitchVar });

    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      const punch = this.ctx.createOscillator();
      const pg = this.ctx.createGain();
      punch.type = 'sine';
      const startHz = wpnId === 'sniper' ? 190 : (wpnId === 'shotgun' ? 160 : (wpnId === 'pkm' ? 140 : 125));
      punch.frequency.setValueAtTime(startHz, t);
      punch.frequency.exponentialRampToValueAtTime(34, t + (wpnId === 'sniper' ? 0.18 : 0.09));
      pg.gain.setValueAtTime((wpnId === 'sniper' || wpnId === 'shotgun' ? 0.32 : 0.18) * volume, t);
      pg.gain.exponentialRampToValueAtTime(0.001, t + (wpnId === 'sniper' ? 0.2 : 0.1));
      punch.connect(pg); pg.connect(this.master);
      punch.start(t); punch.stop(t + 0.21);
    } catch (_) {}
  }

  play(key, { volume = 0.8, pitchVar = 0.04, rate = 1.0 } = {}) {
    if (!this.ctx || !this.master) return;
    const buf = this.buffers.get(key);
    if (!buf) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate + (Math.random() - 0.5) * pitchVar * 2;
      const g = this.ctx.createGain();
      g.gain.value = Math.max(0.01, Math.min(1.5, volume));
      src.connect(g);
      g.connect(this.master);
      src.start(0);
    } catch (_) {}
  }

  playSpatial(key, dist, maxDist = 42, baseVol = 0.85) {
    if (dist > maxDist) return;
    const atten = Math.max(0.08, 1 - dist / maxDist);
    this.play(key, { volume: baseVol * atten * atten, pitchVar: 0.07 });
  }

  playFootstep(sprinting, crouching) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const interval = sprinting ? 0.29 : (crouching ? 0.58 : 0.43);
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;
    this.play('step', {
      volume: sprinting ? 0.42 : (crouching ? 0.14 : 0.26),
      pitchVar: 0.1,
      rate: sprinting ? 1.15 : 0.95
    });
  }

  playClick() {
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(1600, t);
      o.frequency.exponentialRampToValueAtTime(420, t + 0.03);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.04);
    } catch (_) {}
  }
}

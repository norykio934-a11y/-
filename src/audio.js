// Studio WAV Audio Manager with Zero-Lag WebAudio Playback + Dynamic Engine RPM & Haboob Loops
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

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.buffers = new Map();
    this.master = null;
    this.ambientSrc = null;
    this.engineSrc = null;
    this.engineGain = null;
    this.haboobSrc = null;
    this.haboobGain = null;
    this.loadingPromise = null;
    this.lastStepTime = 0;
  }

  async init() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.86;
      this.master.connect(this.ctx.destination);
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
        g.gain.value = 0.3;
        src.connect(g);
        g.connect(this.master);
        src.start(0);
        this.ambientSrc = src;
      } catch (_) {}
    }

    // Vehicle Engine Loop (starts muted until player enters Hilux/Raksha)
    if (!this.engineSrc && this.buffers.has('engine')) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.buffers.get('engine');
        src.loop = true;
        const g = this.ctx.createGain();
        g.gain.value = 0.0001;
        src.connect(g);
        g.connect(this.master);
        src.start(0);
        this.engineSrc = src;
        this.engineGain = g;
      } catch (_) {}
    }

    // Haboob Dust Storm Roar Loop (volume controlled by WeatherSystem)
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

  setEngineState(active, speedRatio = 0, isRaksha = false) {
    if (!this.ctx || !this.engineGain || !this.engineSrc) return;
    const t = this.ctx.currentTime;
    const targetGain = active ? (0.28 + Math.min(1, speedRatio) * 0.22) : 0.0001;
    const basePitch = isRaksha ? 1.48 : 0.88;
    const targetRate = basePitch + Math.min(1.2, speedRatio) * (isRaksha ? 1.05 : 0.92);
    this.engineGain.gain.setTargetAtTime(targetGain, t, 0.08);
    this.engineSrc.playbackRate.setTargetAtTime(targetRate, t, 0.08);
  }

  setHaboobVolume(intensity) {
    if (!this.ctx || !this.haboobGain) return;
    const target = Math.max(0.0001, Math.min(0.65, intensity * 0.58));
    this.haboobGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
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

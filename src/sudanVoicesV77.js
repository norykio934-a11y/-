// ==================== V77: SUDAN STUDIO VOICE ENGINE (WEBAUDIO PRO MASTERING!) ====================
// Transforms mobile voice recordings into clean, distinct GTA-style Khartoum character voices:
// - Broadcast Cleanup: Highpass (115Hz) + Presence Clarity EQ (2.6kHz) + Smooth Lowpass + Dynamics Compressor
// - Character Identity: Distinct natural pitch & acoustic profile per character:
//     * Bus Conductors (01, 02, 03): Slightly deeper/projected street timbre + subtle outdoor slapback echo
//     * Tirhal Passengers (04, 05, 06): Warm close-cabin interior acoustics + subtle varied passenger pitch
// - Zero-404 Embedded Lazy Chunk + Automatic HTML5 Fallback + Full Adhan Respect!

export const SUDAN_VOICE_PROFILES = {
  v01_nasr: {
    label: '🚌 كمساري حي النصر والمنشية',
    text: '«حي النصر.. المنشية.. السوق العربي سيدة! اركب يا زول طوالي!»',
    role: 'conductor',
    rate: 0.94,
    gain: 1.18
  },
  v02_jackson: {
    label: '🚌 كمساري موقف جاكسون والسوق',
    text: '«جاكسون.. السوق العربي! انزل يا خال وافتح الباب للركاب!»',
    role: 'conductor',
    rate: 0.91,
    gain: 1.22
  },
  v03_bahri: {
    label: '🚌 كمساري بحري وكوبر وسوق ستة',
    text: '«بحري.. كوبر.. سوق ستة الحاج يوسف.. فاضل نفرين ونحرّك!»',
    role: 'conductor',
    rate: 0.96,
    gain: 1.18
  },
  v04_greet: {
    label: '🚕 راكب ترحال (عند الركوب)',
    text: '«السلام عليكم يا كابتن، كيف الأحوال؟ بالله على الوجهة سريع لو سمحت.»',
    role: 'passenger',
    rate: 1.03,
    gain: 1.15
  },
  v05_thanks: {
    label: '🚕 راكب ترحال (عند الوصول)',
    text: '«تسلم يا أصلي، سواقتك رايقة والله! حوّلت ليك القروش في بنكك.»',
    role: 'passenger',
    rate: 0.97,
    gain: 1.18
  },
  v06_bump: {
    label: '🚕 راكب ترحال (عند المطبات)',
    text: '«يا كابتن بالله خفّف شوية قدام المطبات دي!»',
    role: 'passenger',
    rate: 1.05,
    gain: 1.20
  }
};

export class SudanVoiceManagerV77 {
  constructor({ audio, streetLife, carRadio, callbacks = {} }) {
    this.audio = audio;
    this.streetLife = streetLife;
    this.carRadio = carRadio;
    this.cb = callbacks;

    this.enabled = true;
    this._modPromise = null;
    this._mod = null;
    this._bufCache = new Map();
    this._blobCache = new Map();
    this._activeSrc = null;
    this._activeEl = typeof Audio !== 'undefined' ? new Audio() : null;
    if (this._activeEl) {
      this._activeEl.preload = 'auto';
      this._activeEl.playsInline = true;
    }

    this._lastPlayedAt = 0;
    this._lastBumpVoiceAt = 0;
    this._chainsReady = false;
    this._conductorIn = null;
    this._passengerIn = null;
  }

  async _ensureModule() {
    if (this._mod) return this._mod;
    if (!this._modPromise) {
      this._modPromise = import('./sudanVoiceData.js').then((m) => {
        this._mod = m;
        return m;
      }).catch(() => null);
    }
    return this._modPromise;
  }

  // Build reusable Zero-GC WebAudio Studio Mastering FX Chains (Conductor Outdoor + Passenger Cabin)
  _ensureStudioChains() {
    const ctx = this.audio?.ctx;
    if (!ctx || this._chainsReady) return this._chainsReady;
    try {
      // Master Studio Compressor + Limiter for crisp, confident broadcast-level speech
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-20, ctx.currentTime);
      comp.knee.setValueAtTime(14, ctx.currentTime);
      comp.ratio.setValueAtTime(6.0, ctx.currentTime);
      comp.attack.setValueAtTime(0.004, ctx.currentTime);
      comp.release.setValueAtTime(0.14, ctx.currentTime);

      const outGain = ctx.createGain();
      outGain.gain.setValueAtTime(1.15, ctx.currentTime);
      comp.connect(outGain);
      outGain.connect(ctx.destination);

      // --- CHAIN A: OUTDOOR BUS CONDUCTOR (Clean Highpass + Street Projection + Subtle Open-Air Echo) ---
      const cHp = ctx.createBiquadFilter();
      cHp.type = 'highpass';
      cHp.frequency.setValueAtTime(145, ctx.currentTime);
      cHp.Q.setValueAtTime(0.8, ctx.currentTime);

      const cProj = ctx.createBiquadFilter();
      cProj.type = 'peaking';
      cProj.frequency.setValueAtTime(1750, ctx.currentTime);
      cProj.Q.setValueAtTime(1.0, ctx.currentTime);
      cProj.gain.setValueAtTime(4.2, ctx.currentTime);

      const cAir = ctx.createBiquadFilter();
      cAir.type = 'lowpass';
      cAir.frequency.setValueAtTime(5600, ctx.currentTime);

      // Subtle 46ms outdoor street slapback reflection (sounds like open Khartoum terminal, never muddy!)
      const cDelay = ctx.createDelay(0.2);
      cDelay.delayTime.setValueAtTime(0.046, ctx.currentTime);
      const cWet = ctx.createGain();
      cWet.gain.setValueAtTime(0.14, ctx.currentTime);
      const cWetLp = ctx.createBiquadFilter();
      cWetLp.type = 'lowpass';
      cWetLp.frequency.setValueAtTime(2100, ctx.currentTime);

      cHp.connect(cProj);
      cProj.connect(cAir);
      cAir.connect(comp);
      cAir.connect(cDelay);
      cDelay.connect(cWetLp);
      cWetLp.connect(cWet);
      cWet.connect(comp);
      this._conductorIn = cHp;

      // --- CHAIN B: IN-CAR TIRHAL PASSENGER (Clean Highpass + Warm Cabin Body + Crisp Vocal Presence) ---
      const pHp = ctx.createBiquadFilter();
      pHp.type = 'highpass';
      pHp.frequency.setValueAtTime(115, ctx.currentTime);
      pHp.Q.setValueAtTime(0.75, ctx.currentTime);

      const pWarm = ctx.createBiquadFilter();
      pWarm.type = 'lowshelf';
      pWarm.frequency.setValueAtTime(260, ctx.currentTime);
      pWarm.gain.setValueAtTime(2.6, ctx.currentTime);

      const pPres = ctx.createBiquadFilter();
      pPres.type = 'peaking';
      pPres.frequency.setValueAtTime(2750, ctx.currentTime);
      pPres.Q.setValueAtTime(1.1, ctx.currentTime);
      pPres.gain.setValueAtTime(3.4, ctx.currentTime);

      const pSmooth = ctx.createBiquadFilter();
      pSmooth.type = 'lowpass';
      pSmooth.frequency.setValueAtTime(6200, ctx.currentTime);

      pHp.connect(pWarm);
      pWarm.connect(pPres);
      pPres.connect(pSmooth);
      pSmooth.connect(comp);
      this._passengerIn = pHp;

      this._chainsReady = true;
      return true;
    } catch (_) {
      return false;
    }
  }

  preloadAll() {
    this._ensureModule().then(async (mod) => {
      if (!mod) return;
      for (const key of Object.keys(SUDAN_VOICE_PROFILES)) {
        this._getBlobUrl(key, mod);
        if (this.audio?.ctx) {
          await this._decodeKey(key, mod);
        }
      }
    }).catch(() => {});
  }

  _getBlobUrl(key, mod) {
    if (this._blobCache.has(key)) return this._blobCache.get(key);
    const bytes = mod?.decodeSudanVoiceBytes?.(key);
    if (!bytes) return null;
    const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mp4' }));
    this._blobCache.set(key, url);
    return url;
  }

  async _decodeKey(key, mod) {
    if (this._bufCache.has(key)) return this._bufCache.get(key);
    const ctx = this.audio?.ctx;
    if (!ctx) return null;
    try {
      const bytes = mod?.decodeSudanVoiceBytes?.(key);
      if (!bytes) return null;
      const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
      this._bufCache.set(key, decoded);
      return decoded;
    } catch (_) {
      return null;
    }
  }

  stop() {
    if (this._activeSrc) {
      try { this._activeSrc.onended = null; this._activeSrc.stop(); } catch (_) {}
      this._activeSrc = null;
    }
    if (this._activeEl) {
      try { this._activeEl.pause(); this._activeEl.currentTime = 0; } catch (_) {}
    }
  }

  async play(key, { volume = 1.0, showSub = false, force = false } = {}) {
    if (!this.enabled) return false;
    // Always respect Adhan!
    if (this.streetLife?.adhanPlaying && !force) return false;

    const prof = SUDAN_VOICE_PROFILES[key];
    if (!prof) return false;

    const now = performance.now();
    if (!force && now - this._lastPlayedAt < 1400) return false;
    this._lastPlayedAt = now;

    if (showSub) {
      this.cb.showSub?.(prof.label, prof.text, 4400, false);
    }

    const mod = await this._ensureModule();
    if (!mod) return false;

    this.stop();

    // Engine 1 (Preferred): WebAudio Studio FX Mastering Chain (clean EQ + compression + character timbre!)
    try {
      const ctx = this.audio?.ctx;
      if (ctx) {
        if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
        const buf = await this._decodeKey(key, mod);
        if (buf && this._ensureStudioChains()) {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.playbackRate.setValueAtTime(prof.rate, ctx.currentTime);

          const clipGain = ctx.createGain();
          clipGain.gain.setValueAtTime(Math.min(1.6, prof.gain * volume), ctx.currentTime);

          const chainIn = prof.role === 'conductor' ? this._conductorIn : this._passengerIn;
          src.connect(clipGain);
          clipGain.connect(chainIn);
          src.onended = () => {
            if (this._activeSrc === src) this._activeSrc = null;
          };
          this._activeSrc = src;
          src.start(0);
          return true;
        }
      }
    } catch (_) {}

    // Engine 2 (Fallback): Persistent HTML5 Audio with MP4 Blob URL
    try {
      const url = this._getBlobUrl(key, mod);
      if (url && this._activeEl) {
        this._activeEl.src = url;
        this._activeEl.playbackRate = prof.rate;
        this._activeEl.volume = Math.max(0.2, Math.min(1.0, volume));
        await this._activeEl.play();
        return true;
      }
    } catch (_) {}

    return false;
  }

  // Contextual helpers wired into gameplay!
  playConductorForStop(stopName = '', vol = 1.0) {
    const s = String(stopName || '');
    if (s.includes('جاكسون') || s.includes('السوق العربي') || s.includes('الجامعة')) {
      return this.play('v02_jackson', { volume: vol });
    }
    if (s.includes('بحري') || s.includes('كوبر') || s.includes('سوق ستة') || s.includes('أم درمان')) {
      return this.play('v03_bahri', { volume: vol });
    }
    return this.play('v01_nasr', { volume: vol });
  }

  playTirhalBoard() {
    return this.play('v04_greet', { volume: 1.05 });
  }

  playTirhalArrive() {
    return this.play('v05_thanks', { volume: 1.05 });
  }

  playSpeedBumpReaction(hasPassenger = false) {
    const now = performance.now();
    const cd = hasPassenger ? 11000 : 24000;
    if (now - this._lastBumpVoiceAt < cd) return false;
    this._lastBumpVoiceAt = now;
    return this.play('v06_bump', { volume: 1.05, showSub: true });
  }

  getTestList() {
    return Object.entries(SUDAN_VOICE_PROFILES).map(([key, p]) => ({
      key,
      label: p.label,
      text: p.text,
      role: p.role
    }));
  }
}

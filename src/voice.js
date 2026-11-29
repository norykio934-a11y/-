// Spatial Proximity WebRTC Voice Chat + Walkie-Talkie Bandpass + Echo Voice Mimicry!
export class VoiceManager {
  constructor(audioManager, onStatusChange) {
    this.audio = audioManager;
    this.onStatusChange = onStatusChange;
    this.localStream = null;
    this.remoteStream = null;
    this.micEnabled = false;
    this.voiceOverEnabled = true;

    // WebAudio spatial/walkie-talkie chain for remote teammate voice
    this.remoteSrc = null;
    this.walkieFilter = null;
    this.remoteGain = null;
    this.panner = null;

    // Echo Voice Theft circular buffer (stores up to 4 short 2.3s voice snippets!)
    this.stolenClips = [];
    this.recorder = null;
    this.captureInterval = null;
    this.lastEchoPlayback = 0;
  }

  async toggleMic(peer, remotePeerId = null) {
    if (this.micEnabled) {
      this.disableMic();
      return false;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.onStatusChange?.('unsupported');
      return false;
    }
    try {
      await this.audio.init();
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      });
      this.micEnabled = true;
      this.onStatusChange?.('active');

      // Start Echo Voice Theft recorder (captures short clips from local mic in Solo, or remote voice in Co-op!)
      this._startVoiceTheftSampler(this.remoteStream || this.localStream);

      if (peer && remotePeerId) {
        this.callPeer(peer, remotePeerId);
      }
      return true;
    } catch (_) {
      this.onStatusChange?.('denied');
      return false;
    }
  }

  disableMic() {
    this.micEnabled = false;
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    this._stopVoiceTheftSampler();
    this.onStatusChange?.('muted');
  }

  callPeer(peer, remotePeerId) {
    if (!peer || !remotePeerId || !this.localStream) return;
    try {
      const call = peer.call(remotePeerId, this.localStream);
      if (call) {
        call.on('stream', (stream) => this.attachRemoteStream(stream));
      }
    } catch (_) {}
  }

  answerIncomingCall(call) {
    try {
      call.answer(this.localStream || undefined);
      call.on('stream', (stream) => this.attachRemoteStream(stream));
    } catch (_) {}
  }

  attachRemoteStream(stream) {
    this.remoteStream = stream;
    // Play muted HTMLAudioElement fallback so Chrome activates WebRTC audio decoding
    const hiddenEl = document.createElement('audio');
    hiddenEl.srcObject = stream;
    hiddenEl.muted = true;
    hiddenEl.play().catch(() => {});

    const ctx = this.audio.ctx;
    if (!ctx) return;
    try {
      if (this.remoteSrc) this.remoteSrc.disconnect();
      this.remoteSrc = ctx.createMediaStreamSource(stream);
      this.walkieFilter = ctx.createBiquadFilter();
      this.walkieFilter.type = 'bandpass';
      this.walkieFilter.frequency.value = 1800;
      this.walkieFilter.Q.value = 0.25; // Open/clear when close, tight radio when far!

      this.remoteGain = ctx.createGain();
      this.remoteGain.gain.value = 0.9;

      if (ctx.createStereoPanner) {
        this.panner = ctx.createStereoPanner();
        this.remoteSrc.connect(this.walkieFilter);
        this.walkieFilter.connect(this.remoteGain);
        this.remoteGain.connect(this.panner);
        this.panner.connect(ctx.destination);
      } else {
        this.remoteSrc.connect(this.walkieFilter);
        this.walkieFilter.connect(this.remoteGain);
        this.remoteGain.connect(ctx.destination);
      }

      // Prioritize stealing the REMOTE teammate's voice so the Impostor Echo mimics your friend!
      this._startVoiceTheftSampler(stream);
      this.onStatusChange?.('remote_connected');
    } catch (_) {}
  }

  // Update Spatial Stereo Panning + Walkie-Talkie Radio Filter based on distance to teammate
  updateSpatial(playerPos, playerYaw, friendPos) {
    if (!this.remoteGain || !this.walkieFilter || !friendPos || !this.audio.ctx) return;
    const dx = friendPos.x - playerPos.x;
    const dz = friendPos.z - playerPos.z;
    const dist = Math.hypot(dx, dz);
    const t = this.audio.ctx.currentTime;

    // Close (< 22m): Natural crisp proximity voice; Far (>= 22m): Walkie-Talkie bandpass filter!
    if (dist < 22) {
      const vol = Math.max(0.32, 1.0 - (dist / 24) * 0.65);
      this.remoteGain.gain.setTargetAtTime(vol, t, 0.12);
      this.walkieFilter.Q.setTargetAtTime(0.2, t, 0.15);
      this.walkieFilter.frequency.setTargetAtTime(2200, t, 0.15);
    } else {
      // Walkie-Talkie radio mode so teammates can still coordinate across Khartoum & Tuti!
      this.remoteGain.gain.setTargetAtTime(0.55, t, 0.12);
      this.walkieFilter.Q.setTargetAtTime(2.4, t, 0.15);
      this.walkieFilter.frequency.setTargetAtTime(1450, t, 0.15);
    }

    if (this.panner) {
      const rightX = Math.cos(playerYaw);
      const rightZ = -Math.sin(playerYaw);
      const pan = dist > 0.5 ? Math.max(-0.9, Math.min(0.9, (dx * rightX + dz * rightZ) / dist)) : 0;
      this.panner.pan.setTargetAtTime(pan, t, 0.1);
    }
  }

  _startVoiceTheftSampler(stream) {
    this._stopVoiceTheftSampler();
    if (!stream || typeof MediaRecorder === 'undefined') return;
    const captureOnce = () => {
      if (!stream.active) return;
      try {
        const chunks = [];
        const rec = new MediaRecorder(stream);
        rec.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = async () => {
          if (!chunks.length || !this.audio.ctx) return;
          try {
            const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
            const arr = await blob.arrayBuffer();
            const decoded = await this.audio.ctx.decodeAudioData(arr);
            // Only keep clips that actually have audible speech!
            const ch0 = decoded.getChannelData(0);
            let peak = 0;
            for (let i = 0; i < ch0.length; i += 32) peak = Math.max(peak, Math.abs(ch0[i]));
            if (peak > 0.035) {
              this.stolenClips.push(decoded);
              if (this.stolenClips.length > 4) this.stolenClips.shift();
            }
          } catch (_) {}
        };
        rec.start();
        setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, 2200);
        this.recorder = rec;
      } catch (_) {}
    };
    captureOnce();
    this.captureInterval = setInterval(captureOnce, 9500);
  }

  _stopVoiceTheftSampler() {
    if (this.captureInterval) { clearInterval(this.captureInterval); this.captureInterval = null; }
    if (this.recorder && this.recorder.state === 'recording') {
      try { this.recorder.stop(); } catch (_) {}
    }
    this.recorder = null;
  }

  // Plays back a stolen human voice snippet with creepy pitch-down + cave echo when Echo stalks!
  playStolenVoiceEcho(dist = 12) {
    if (!this.audio.ctx || this.stolenClips.length === 0) return false;
    const now = performance.now();
    if (now - this.lastEchoPlayback < 11000) return false;
    this.lastEchoPlayback = now;

    try {
      const ctx = this.audio.ctx;
      const buf = this.stolenClips[Math.floor(Math.random() * this.stolenClips.length)];
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.86; // Unsettling slightly pitched-down uncanny mimicry!

      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 1150;
      filt.Q.value = 1.4;

      const delay = ctx.createDelay(0.5);
      delay.delayTime.value = 0.19;
      const fb = ctx.createGain();
      fb.gain.value = 0.42;

      const gain = ctx.createGain();
      const atten = Math.max(0.25, Math.min(0.95, 1.15 - dist / 26));
      gain.gain.value = atten;

      src.connect(filt);
      filt.connect(gain);
      filt.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      return true;
    } catch (_) {
      return false;
    }
  }

  // Optional Arabic Radio Drama Voiceover via Browser SpeechSynthesis (speaks Dr. Salma's transmissions!)
  speakArabicRadio(text) {
    if (!this.voiceOverEnabled || typeof window.speechSynthesis === 'undefined') return;
    try {
      const clean = text.replace(/[📡🌪️⚡🌉🔥⚠️🌅🤝👤☕🍵]/g, '').trim();
      if (!clean) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = 'ar-SA';
      u.rate = 1.06;
      u.pitch = 1.0;
      u.volume = 0.72;
      const voices = window.speechSynthesis.getVoices();
      const arVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ar'));
      if (arVoice) u.voice = arVoice;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }
}

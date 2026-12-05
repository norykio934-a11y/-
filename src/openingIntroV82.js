import * as THREE from 'three';

// ==================== V82: CINEMATIC KHARTOUM OPENING INTRO (GTA V DROP-IN SEQUENCE) ====================
// Plays a smooth 7.8s aerial camera swoop over Al-Nasr Block 26 & Share'a 105 straight behind the player,
// with Sudanese live morning / emergency broadcast captions, cinematic WebAudio swell, and instant Skip!

const MODE_SCRIPTS = {
  freeroam: {
    badge: '☀️ 08:30 صباحاً • حي النصر مربع 26 — الخرطوم',
    badgeColor: '#fde047',
    dotColor: '#4ade80',
    title: 'الأصداء: الخرطوم 00:00',
    subTitle: 'حياة الخرطوم • عالم مفتوح',
    lines: [
      {
        at: 0.35,
        speaker: '📻 إذاعة صباح الخرطوم',
        text: '«صباح الخير يا زول.. شوارع الخرطوم صاحية ورايقة، والبوكس والركشة قدام الحوش جاهزين للشغل!»'
      },
      {
        at: 3.95,
        speaker: '☀️ نهار آمن • حذر عند منتصف الليل',
        text: '«عيش يومك في ترحال والمواصلات وبنكك.. لكن اعمل حسابك لما الساعة تقرّب من 00:00!»'
      }
    ],
    mood: 'warm'
  },
  story: {
    badge: '🔴 بث طوارئ الخرطوم • 15:30 — شرق النيل',
    badgeColor: '#fca5a5',
    dotColor: '#ef4444',
    title: 'الأصداء: الخرطوم 00:00',
    subTitle: 'الفصل الأول • قبل منتصف الليل',
    lines: [
      {
        at: 0.35,
        speaker: '📻 عاجل — إذاعة طوارئ الخرطوم 98.4 FM',
        text: '«نداء عاجل.. رصدنا شق غريب فوق المقرن، والكهرباء بدأت تقطع في الأحياء!»'
      },
      {
        at: 3.95,
        speaker: '🎙️ د. سلمى — حي النصر',
        text: '«أهلك وجيرانك في مربع 26 معتمدين عليك.. جهّز سلاحك والبوكس قبل ما تدق الساعة 00:00!»'
      }
    ],
    mood: 'tense'
  },
  endless: {
    badge: '⚠️ إنذار ساعة الصفر • 00:00 — الخرطوم',
    badgeColor: '#f87171',
    dotColor: '#ef4444',
    title: 'ساعة الصفر 00:00',
    subTitle: 'طور البقاء اللانهائي',
    lines: [
      {
        at: 0.35,
        speaker: '⚠️ إنذار الصدع — الخرطوم',
        text: '«انقطعت الكهرباء عن العاصمة بالكامل.. الأصداء انتشرت في كل الشوارع!»'
      },
      {
        at: 3.95,
        speaker: '🔥 ابقَ حياً حتى الفجر',
        text: '«جهّز سلاحك وكشافك.. صمودك الليلة هو فرصتك الوحيدة للنجاة!»'
      }
    ],
    mood: 'tense'
  }
};

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function cubicBezierVec3(out, p0, p1, p2, p3, t) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  out.set(
    uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
    uuu * p0.z + 3 * uu * t * p1.z + 3 * u * tt * p2.z + ttt * p3.z
  );
  return out;
}

export class OpeningIntroV82 {
  constructor({ audio, callbacks = {} } = {}) {
    this.audio = audio;
    this.cb = callbacks;

    this.active = false;
    this.elapsed = 0;
    this.duration = 7.8;
    this.mode = 'freeroam';
    this._lineIdx = -1;
    this._audioNodes = [];

    // Zero-GC camera path vectors
    this._p0 = new THREE.Vector3();
    this._p1 = new THREE.Vector3();
    this._p2 = new THREE.Vector3();
    this._p3 = new THREE.Vector3();
    this._l0 = new THREE.Vector3();
    this._l1 = new THREE.Vector3();
    this._l2 = new THREE.Vector3();
    this._l3 = new THREE.Vector3();
    this._tmpPos = new THREE.Vector3();
    this._tmpLook = new THREE.Vector3();
    this._padSkipGuard = 0.65;

    this._injectStyles();
    this._buildUI();
    this._bindSkipKeys();
  }

  _injectStyles() {
    if (document.getElementById('v82-intro-css')) return;
    const st = document.createElement('style');
    st.id = 'v82-intro-css';
    st.textContent = `
      body.v82-intro-active #hud,
      body.v82-intro-active #touch-controls,
      body.v82-intro-active #crosshair-wrap,
      body.v82-intro-active #echo-phone-trigger,
      body.v82-intro-active #sudan-vitals-pill,
      body.v82-intro-active #v74-district-banner,
      body.v82-intro-active #interact-prompt {
        opacity: 0 !important;
        pointer-events: none !important;
        transition: opacity 0.35s ease;
      }

      #v82-intro-layer {
        position: fixed;
        inset: 0;
        z-index: 1050;
        display: none;
        pointer-events: none;
        direction: rtl;
        font-family: 'Cairo', system-ui, sans-serif;
      }
      #v82-intro-layer.show {
        display: block;
      }
      .v82-bar {
        position: fixed;
        left: 0;
        right: 0;
        height: 10.5vh;
        min-height: 36px;
        max-height: 78px;
        background: linear-gradient(180deg, rgba(4, 6, 12, 0.98), rgba(4, 6, 12, 0.92));
        z-index: 1051;
        transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #v82-bar-top {
        top: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 max(18px, env(safe-area-inset-right)) 0 max(18px, env(safe-area-inset-left));
        border-bottom: 1px solid rgba(250, 204, 21, 0.22);
      }
      #v82-bar-bottom {
        bottom: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 max(18px, env(safe-area-inset-right)) 0 max(18px, env(safe-area-inset-left));
        border-top: 1px solid rgba(250, 204, 21, 0.22);
      }
      #v82-intro-layer.fading #v82-bar-top { transform: translateY(-100%); }
      #v82-intro-layer.fading #v82-bar-bottom { transform: translateY(100%); }

      .v82-live-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: clamp(11px, 1.55vw, 13.5px);
        font-weight: 800;
        color: #fde047;
        letter-spacing: 0.2px;
      }
      .v82-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #4ade80;
        box-shadow: 0 0 10px currentColor;
        animation: v82Pulse 1.1s ease-in-out infinite;
      }
      @keyframes v82Pulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.35; transform: scale(0.75); }
      }

      .v82-center-title {
        position: fixed;
        top: 22%;
        left: 50%;
        transform: translate(-50%, -8px);
        text-align: center;
        opacity: 0;
        transition: opacity 0.8s ease, transform 0.8s ease;
        text-shadow: 0 6px 26px rgba(0, 0, 0, 0.85);
        z-index: 1052;
        width: min(90vw, 520px);
      }
      .v82-center-title.visible {
        opacity: 1;
        transform: translate(-50%, 0);
      }
      .v82-title-main {
        font-size: clamp(1.55rem, 4.4vw, 2.65rem);
        font-weight: 900;
        color: #fde047;
        line-height: 1.15;
      }
      .v82-title-sub {
        font-size: clamp(0.82rem, 1.8vw, 1.05rem);
        font-weight: 700;
        color: #e2e8f0;
        margin-top: 4px;
        letter-spacing: 0.6px;
      }

      .v82-caption-box {
        position: fixed;
        bottom: calc(max(36px, 10.5vh) + 12px);
        left: 50%;
        transform: translateX(-50%);
        width: min(88vw, 590px);
        background: rgba(7, 11, 20, 0.82);
        border: 1px solid rgba(250, 204, 21, 0.42);
        border-right: 4px solid #f59e0b;
        border-radius: 14px;
        padding: 10px 16px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
        opacity: 0;
        transition: opacity 0.45s ease;
        z-index: 1052;
      }
      .v82-caption-box.visible {
        opacity: 1;
      }
      .v82-cap-speaker {
        font-size: clamp(10.5px, 1.45vw, 12.5px);
        font-weight: 900;
        color: #fbbf24;
        margin-bottom: 3px;
      }
      .v82-cap-text {
        font-size: clamp(12px, 1.75vw, 15px);
        font-weight: 700;
        color: #f8fafc;
        line-height: 1.5;
      }

      #v82-skip-btn {
        pointer-events: auto;
        cursor: pointer;
        border: 1px solid rgba(250, 204, 21, 0.55);
        background: rgba(15, 23, 42, 0.85);
        color: #fef08a;
        font-family: inherit;
        font-size: 12px;
        font-weight: 800;
        padding: 5px 14px;
        border-radius: 999px;
        touch-action: manipulation;
        transition: background 0.15s, transform 0.15s;
      }
      #v82-skip-btn:active {
        transform: scale(0.95);
        background: rgba(245, 158, 11, 0.35);
      }

      .v82-prog-track {
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        height: 3px;
        background: rgba(255, 255, 255, 0.1);
        z-index: 1055;
      }
      #v82-prog-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #f59e0b, #fde047);
      }

      .v82-fade-curtain {
        position: fixed;
        inset: 0;
        background: #04060d;
        opacity: 0;
        pointer-events: none;
        z-index: 1054;
        transition: opacity 0.65s ease;
      }
      .v82-fade-curtain.dark {
        opacity: 1;
      }

      @media (max-height: 460px) {
        .v82-bar { height: 9.5vh; min-height: 30px; }
        .v82-center-title { top: 17%; }
        .v82-caption-box { padding: 7px 12px; bottom: calc(max(30px, 9.5vh) + 8px); }
      }
    `;
    document.head.appendChild(st);
  }

  _buildUI() {
    document.getElementById('v82-intro-layer')?.remove();
    const wrap = document.createElement('div');
    wrap.id = 'v82-intro-layer';
    wrap.innerHTML = `
      <div class="v82-fade-curtain" id="v82-curtain"></div>
      <div class="v82-bar" id="v82-bar-top">
        <div class="v82-live-pill">
          <span class="v82-dot" id="v82-dot"></span>
          <span id="v82-badge-txt"></span>
        </div>
        <div style="font-size:11px;font-weight:700;color:#94a3b8;letter-spacing:1.2px;">ECHOES: KHARTOUM</div>
      </div>

      <div class="v82-center-title" id="v82-title-wrap">
        <div class="v82-title-main" id="v82-title-main"></div>
        <div class="v82-title-sub" id="v82-title-sub"></div>
      </div>

      <div class="v82-caption-box" id="v82-caption-box">
        <div class="v82-cap-speaker" id="v82-cap-speaker"></div>
        <div class="v82-cap-text" id="v82-cap-text"></div>
      </div>

      <div class="v82-bar" id="v82-bar-bottom">
        <div style="font-size:11px;color:#cbd5e1;font-weight:700;" id="v82-loc-foot">الخرطوم الكبرى • 15°34'N 32°38'E</div>
        <button type="button" id="v82-skip-btn">تخطي ⏭</button>
      </div>
      <div class="v82-prog-track"><div id="v82-prog-fill"></div></div>
    `;
    document.body.appendChild(wrap);

    this._layer = wrap;
    this._curtain = wrap.querySelector('#v82-curtain');
    this._dot = wrap.querySelector('#v82-dot');
    this._badgeTxt = wrap.querySelector('#v82-badge-txt');
    this._titleWrap = wrap.querySelector('#v82-title-wrap');
    this._titleMain = wrap.querySelector('#v82-title-main');
    this._titleSub = wrap.querySelector('#v82-title-sub');
    this._capBox = wrap.querySelector('#v82-caption-box');
    this._capSpeaker = wrap.querySelector('#v82-cap-speaker');
    this._capText = wrap.querySelector('#v82-cap-text');
    this._progFill = wrap.querySelector('#v82-prog-fill');
    this._skipBtn = wrap.querySelector('#v82-skip-btn');

    const doSkip = (e) => {
      if (e) { e.preventDefault?.(); e.stopPropagation?.(); }
      this.skip();
    };
    this._skipBtn.addEventListener('click', doSkip);
    this._skipBtn.addEventListener('touchend', doSkip, { passive: false });
  }

  _bindSkipKeys() {
    window.addEventListener('keydown', (e) => {
      if (!this.active || this.elapsed < 0.45) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        this.skip();
      }
    });
  }

  _playCinematicSwell(mood = 'warm') {
    this._stopCinematicAudio();
    const ctx = this.audio?.ctx;
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(mood === 'warm' ? 0.085 : 0.095, now + 1.1);
      master.gain.setValueAtTime(mood === 'warm' ? 0.085 : 0.095, now + 5.0);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 7.6);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(mood === 'warm' ? 420 : 280, now);
      filter.frequency.linearRampToValueAtTime(mood === 'warm' ? 920 : 540, now + 3.2);
      filter.frequency.linearRampToValueAtTime(300, now + 7.5);

      filter.connect(master);
      master.connect(ctx.destination);

      const freqs = mood === 'warm' ? [110.0, 164.81, 220.0, 293.66] : [73.42, 110.0, 116.54, 146.83];
      for (let i = 0; i < freqs.length; i++) {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? 'sine' : (mood === 'warm' ? 'triangle' : 'sawtooth');
        osc.frequency.setValueAtTime(freqs[i], now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(i === 0 ? 0.45 : 0.18, now);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + 7.8);
        this._audioNodes.push(osc);
      }
      this._audioNodes.push(master);
    } catch (_) {}
  }

  _stopCinematicAudio() {
    for (let i = 0; i < this._audioNodes.length; i++) {
      const n = this._audioNodes[i];
      try {
        if (typeof n.stop === 'function') n.stop();
        if (typeof n.disconnect === 'function') n.disconnect();
      } catch (_) {}
    }
    this._audioNodes.length = 0;
  }

  start({ mode = 'freeroam', playerPos, playerYaw = Math.PI / 2, thirdPerson = true, physics = null }) {
    this.mode = MODE_SCRIPTS[mode] ? mode : 'freeroam';
    const sc = MODE_SCRIPTS[this.mode];

    this.active = true;
    this.elapsed = 0;
    this._lineIdx = -1;
    this._padSkipGuard = 0.65;

    // Compute exact handover gameplay camera pose (matches main.js updatePlayer millimeter-for-millimeter!)
    const sY = Math.sin(playerYaw);
    const cY = Math.cos(playerYaw);
    let endCamX = playerPos.x;
    let endCamY = playerPos.y;
    let endCamZ = playerPos.z;
    if (thirdPerson) {
      const rawX = playerPos.x + sY * 3.1 + cY * 0.62;
      const rawZ = playerPos.z + cY * 3.1 - sY * 0.62;
      const safe = physics?.resolveHorizontal ? physics.resolveHorizontal(rawX, rawZ, 0.45) : { x: rawX, z: rawZ };
      endCamX = safe.x;
      endCamY = playerPos.y + 0.42;
      endCamZ = safe.z;
    }

    // Heroic 3-point Khartoum aerial swoop:
    // From high above Al-Nasr Mosque & Share'a 105 -> swooping past the Safe House & cars -> right behind player's shoulder!
    this._p0.set(playerPos.x - 46, 23.5, playerPos.z - 34);
    this._p1.set(playerPos.x - 24, 13.0, playerPos.z - 6);
    this._p2.set(endCamX - 2.0,    5.2,  endCamZ + 9.5);
    this._p3.set(endCamX,          endCamY, endCamZ);

    // Smooth look-at sweep: Mosque & Share'a 105 -> Safe House & Cars -> Player -> Straight ahead down the street!
    this._l0.set(playerPos.x - 28, 4.5, playerPos.z - 12);
    this._l1.set(playerPos.x - 8,  3.2, playerPos.z + 1);
    this._l2.set(playerPos.x - 2,  1.9, playerPos.z);
    this._l3.set(playerPos.x - sY * 18, playerPos.y - 0.1, playerPos.z - cY * 18);

    // Populate cinematic HUD overlays
    this._badgeTxt.textContent = sc.badge;
    this._badgeTxt.style.color = sc.badgeColor;
    this._dot.style.background = sc.dotColor;
    this._dot.style.color = sc.dotColor;
    this._titleMain.textContent = sc.title;
    this._titleSub.textContent = sc.subTitle;
    this._progFill.style.width = '0%';
    this._capBox.classList.remove('visible');
    this._titleWrap.classList.remove('visible');
    this._layer.classList.remove('fading');
    this._layer.classList.add('show');
    this._curtain.classList.add('dark');
    document.body.classList.add('v82-intro-active');

    // Reveal from cinema black fade smoothly on next animation frame
    requestAnimationFrame(() => {
      if (this.active && this._curtain) this._curtain.classList.remove('dark');
    });

    this._playCinematicSwell(sc.mood);
    this.audio?.play?.('radio_beep', { volume: 0.42 });
  }

  skip() {
    if (!this.active) return;
    this._finish(true);
  }

  _finish(wasSkipped = false) {
    if (!this.active) return;
    this.active = false;
    this._stopCinematicAudio();
    this._layer.classList.add('fading');
    this._capBox.classList.remove('visible');
    this._titleWrap.classList.remove('visible');
    document.body.classList.remove('v82-intro-active');

    if (wasSkipped) {
      this._layer.classList.remove('show', 'fading');
    } else {
      setTimeout(() => {
        if (!this.active) this._layer.classList.remove('show', 'fading');
      }, 650);
    }

    this.cb.onComplete?.(this.mode, wasSkipped);
  }

  update(dt, camera, pad = null) {
    if (!this.active) return false;

    this.elapsed += dt;
    if (this._padSkipGuard > 0) this._padSkipGuard -= dt;
    else if (pad && (pad.confirm || pad.back || pad.jump)) {
      this.skip();
      return false;
    }

    const rawP = Math.min(1, this.elapsed / this.duration);
    const t = easeInOutCubic(rawP);

    cubicBezierVec3(this._tmpPos, this._p0, this._p1, this._p2, this._p3, t);
    cubicBezierVec3(this._tmpLook, this._l0, this._l1, this._l2, this._l3, t);

    camera.position.copy(this._tmpPos);
    camera.lookAt(this._tmpLook);

    // Subtle cinematic FOV ease from wide 76° aerial into normal 72° gameplay
    const wantFov = THREE.MathUtils.lerp(76, 72, t);
    if (Math.abs(camera.fov - wantFov) > 0.1) {
      camera.fov = wantFov;
      camera.updateProjectionMatrix();
    }

    // Center title card timing (0.45s -> 3.35s)
    const showTitle = this.elapsed >= 0.45 && this.elapsed <= 3.35;
    this._titleWrap.classList.toggle('visible', showTitle);

    // Broadcast caption line transitions
    const sc = MODE_SCRIPTS[this.mode];
    let wantIdx = -1;
    for (let i = sc.lines.length - 1; i >= 0; i--) {
      if (this.elapsed >= sc.lines[i].at) {
        wantIdx = i;
        break;
      }
    }
    if (wantIdx !== this._lineIdx && wantIdx >= 0) {
      this._lineIdx = wantIdx;
      const ln = sc.lines[wantIdx];
      this._capSpeaker.textContent = ln.speaker;
      this._capText.textContent = ln.text;
      this._capBox.classList.add('visible');
      if (wantIdx > 0) this.audio?.play?.('radio_beep', { volume: 0.35 });
    }

    this._progFill.style.width = `${Math.round(rawP * 100)}%`;

    if (rawP >= 1) {
      this._finish(false);
    }
    return true;
  }
}

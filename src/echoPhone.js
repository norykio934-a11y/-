export class EchoPhone {
  constructor({
    onOpenChange,
    onSpawnVehicle,
    onToggleRadio,
    onToggleFlashlight,
    onToggleEchoScanner,
    onCheatCode,
    getSudanState,
    onAcceptRide,
    onCancelRide,
    onRefreshRides,
    onTransferFriend,
    onBuyService,
    onSelectRole,
    onTriggerRoleAbility,
    onJumpTime,
    getStreetLifeState,
    onToggleAdhan,
    onSetAdhanVolume,
    onTestAdhan,
    onStopAdhan,
    onAttachAdhanFile,
    onJumpToPrayer,
    getRadioState,
    onAddRadioTracks,
    onNextRadioStation,
    onNextRadioTrack,
    onOpenCamera,
    getEconomyState,
    onDealershipAction,
    onStartBusRoute,
    onCancelBusRoute,
    getVoiceTestList,
    onTestSudanVoice,
    onTuneQuranRadio,
    getHighwaysState,
    onStartHighwayTrip,
    onCancelHighwayTrip,
    onHighwayFastTravel,
    onHighwaySetGps
  } = {}) {
    this.callbacks = {
      onOpenChange,
      onSpawnVehicle,
      onToggleRadio,
      onToggleFlashlight,
      onToggleEchoScanner,
      onCheatCode,
      getSudanState,
      onAcceptRide,
      onCancelRide,
      onRefreshRides,
      onTransferFriend,
      onBuyService,
      onSelectRole,
      onTriggerRoleAbility,
      onJumpTime,
      getStreetLifeState,
      onToggleAdhan,
      onSetAdhanVolume,
      onTestAdhan,
      onStopAdhan,
      onAttachAdhanFile,
      onJumpToPrayer,
      getRadioState,
      onAddRadioTracks,
      onNextRadioStation,
      onNextRadioTrack,
      onOpenCamera,
      getEconomyState,
      onDealershipAction,
      onStartBusRoute,
      onCancelBusRoute,
      getVoiceTestList,
      onTestSudanVoice,
      onTuneQuranRadio,
      getHighwaysState,
      onStartHighwayTrip,
      onCancelHighwayTrip,
      onHighwayFastTravel,
      onHighwaySetGps
    };

    this.isOpen = false;
    this._visible = false;
    this.currentApp = 'home';
    this.flashlightOn = false;
    this.radioOn = false;
    this.scannerOn = false;
    this.dialBuffer = '';
    this._bankakFeedback = '';
    this._customClock = false;
    this.messages = [
      {
        sender: 'د. سلمى (الإذاعة)',
        time: 'الآن',
        text: 'سامعني؟ جرّب تطبيقات ترحال وبنكك وأدوار السودان RP الجديدة في التلفون — ولو احتجت عربية اطلبها طوالي!'
      },
      {
        sender: 'قروب حي النصر',
        time: 'قبل 4 د',
        text: 'تنبيه: قعدة ست الشاي في شارع النيل والسوق العربي وحي النصر بتديك طاقة كاملة وشمار مشاوير 2x!'
      }
    ];

    this._injectStyles();
    this._buildUI();
    this._startClock();
  }

  _injectStyles() {
    const old = document.getElementById('echo-phone-styles');
    if (old) old.remove();
    const style = document.createElement('style');
    style.id = 'echo-phone-styles';
    style.textContent = `
      #echo-phone-trigger {
        position: fixed;
        left: 12px;
        top: 50%;
        transform: translateY(-50%);
        z-index: 980;
        display: none;
        align-items: center;
        gap: 6px;
        background: rgba(15, 23, 42, 0.88);
        color: #f8fafc;
        border: 1px solid rgba(245, 158, 11, 0.78);
        border-radius: 12px;
        padding: 7px 11px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        direction: rtl;
        user-select: none;
        touch-action: manipulation;
        transition: transform 0.15s, border-color 0.15s;
      }
      #echo-phone-trigger:hover {
        transform: translateY(calc(-50% - 2px));
        border-color: #fbbf24;
      }
      .ep-key-hint { opacity: 0.7; font-size: 11px; }
      @media (pointer: coarse) {
        .ep-key-hint { display: none; }
      }
      @media (max-height: 520px) and (orientation: landscape), (pointer: coarse) and (orientation: landscape) {
        #echo-phone-trigger {
          top: max(82px, calc(env(safe-area-inset-top) + 74px));
          left: max(14px, env(safe-area-inset-left));
          transform: none;
          padding: 6px 10px;
          font-size: 11.5px;
          border-radius: 10px;
        }
        #echo-phone-trigger:hover { transform: none; }
        #echo-phone-shell {
          right: max(14px, env(safe-area-inset-right));
          width: min(312px, calc(100vw - 28px));
          height: calc(100dvh - 14px);
          border-radius: 18px;
        }
        .ep-status { padding: 5px 11px 4px; font-size: 10px; }
        .ep-screen { padding: 7px 9px; }
        .ep-grid { gap: 5px; }
        .ep-app-btn { padding: 7px 4px; font-size: 10.5px; border-radius: 10px; }
        .ep-app-btn .ico { font-size: 16px; }
        .ep-nav { padding: 5px 8px; }
        .ep-nav button { padding: 5px; font-size: 11px; }
      }

      #echo-phone-shell {
        position: fixed;
        top: 50%;
        right: 12px;
        width: min(308px, calc(100vw - 20px));
        height: min(525px, calc(100dvh - 14px));
        max-height: calc(100vh - 14px);
        background: linear-gradient(160deg, #0b1120 0%, #111827 100%);
        border: 2px solid #334155;
        border-radius: 24px;
        z-index: 1100;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.75), inset 0 0 0 1px rgba(255, 255, 255, 0.08);
        color: #f8fafc;
        font-family: system-ui, sans-serif;
        direction: rtl;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        transform: translate(120%, -50%);
        opacity: 0;
        pointer-events: none;
        transition: transform 0.25s cubic-bezier(.22, 1, .36, 1), opacity 0.2s;
      }
      #echo-phone-shell.open {
        transform: translate(0, -50%);
        opacity: 1;
        pointer-events: auto;
      }
      #echo-phone-shell.glitch {
        animation: phoneGlitch 0.18s infinite;
        border-color: #ef4444;
      }
      @keyframes phoneGlitch {
        0% { transform: translate(0, -50%); }
        50% { transform: translate(-2px, calc(-50% + 1px)); }
        100% { transform: translate(2px, calc(-50% - 1px)); }
      }

      .ep-status {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 9px 14px 6px;
        font-size: 11px;
        color: #cbd5e1;
        background: rgba(0, 0, 0, 0.35);
        flex-shrink: 0;
      }
      .ep-bars { display: inline-flex; gap: 2px; align-items: flex-end; height: 11px; }
      .ep-bars i { width: 3px; background: #22c55e; border-radius: 1px; display: block; }
      .ep-bars.danger i { background: #ef4444; }

      .ep-screen {
        flex: 1;
        min-height: 0;
        padding: 11px;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }
      .ep-title-box { text-align: center; margin-bottom: 8px; }
      .ep-title-main { font-size: 14px; font-weight: 800; color: #fbbf24; }
      .ep-title-sub { font-size: 11px; color: #94a3b8; }

      .ep-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 7px;
      }
      .ep-app-btn {
        background: rgba(30, 41, 59, 0.85);
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 13px;
        padding: 10px 5px;
        color: #f8fafc;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        font-size: 11px;
        font-weight: 700;
        text-align: center;
        transition: background 0.15s, border-color 0.15s;
      }
      .ep-app-btn.featured {
        background: linear-gradient(155deg, rgba(245, 158, 11, 0.22), rgba(30, 41, 59, 0.92));
        border-color: rgba(251, 191, 36, 0.52);
      }
      .ep-app-btn:hover { background: rgba(51, 65, 85, 0.95); border-color: #f59e0b; }
      .ep-pad-focus {
        outline: 2.5px solid #fde047 !important;
        box-shadow: 0 0 14px rgba(250, 204, 21, 0.72) !important;
        transform: scale(1.03);
      }
      .ep-app-btn .ico { font-size: 19px; line-height: 1; }

      .ep-card {
        background: rgba(30, 41, 59, 0.82);
        border: 1px solid rgba(148, 163, 184, 0.18);
        border-radius: 12px;
        padding: 9px 10px;
        margin-bottom: 8px;
        font-size: 11.5px;
      }
      .ep-card.active-role {
        border-color: #fbbf24;
        background: rgba(245, 158, 11, 0.14);
      }
      .ep-action-btn {
        width: 100%;
        padding: 8px 10px;
        border-radius: 10px;
        border: none;
        cursor: pointer;
        background: #d97706;
        color: #fff;
        font-weight: 700;
        font-size: 12px;
        margin-top: 6px;
      }
      .ep-action-btn:hover { background: #f59e0b; }
      .ep-row { display: flex; gap: 6px; margin-top: 6px; }
      .ep-row .ep-action-btn { margin-top: 0; flex: 1; font-size: 11px; padding: 7px 6px; }

      .ep-badge {
        display: inline-block;
        padding: 2px 7px;
        border-radius: 999px;
        font-size: 10px;
        font-weight: 800;
        background: rgba(34, 197, 94, 0.2);
        color: #4ade80;
        border: 1px solid rgba(34, 197, 94, 0.45);
      }
      .ep-badge.surge {
        background: rgba(239, 68, 68, 0.24);
        color: #fca5a5;
        border-color: rgba(239, 68, 68, 0.6);
      }

      .ep-nav {
        display: flex;
        justify-content: space-around;
        padding: 8px;
        background: rgba(2, 6, 23, 0.85);
        border-top: 1px solid rgba(148, 163, 184, 0.15);
        flex-shrink: 0;
      }
      .ep-nav button {
        background: none;
        border: none;
        color: #cbd5e1;
        cursor: pointer;
        font-size: 12px;
        font-weight: 700;
        padding: 2px 10px;
      }
      .ep-nav button:hover { color: #fbbf24; }

      .ep-keypad {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
        margin-top: 8px;
      }
      .ep-keypad button {
        padding: 9px;
        border-radius: 10px;
        border: 1px solid #334155;
        background: #1e293b;
        color: #fff;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
      }

      @media (max-height: 500px) {
        #echo-phone-shell {
          width: min(345px, calc(100vw - 18px));
          height: calc(100dvh - 12px);
          max-height: calc(100vh - 12px);
          border-radius: 18px;
        }
        .ep-status { padding: 5px 12px; font-size: 10px; }
        .ep-screen { padding: 7px 9px; }
        .ep-title-box { margin-bottom: 5px; }
        .ep-app-btn { padding: 7px 4px; border-radius: 10px; font-size: 10.5px; }
        .ep-app-btn .ico { font-size: 16px; }
      }

      #echo-scanner-overlay {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 880;
        display: none;
        background: radial-gradient(circle, rgba(6, 182, 212, 0.06) 35%, rgba(8, 47, 73, 0.52) 100%);
        border: 3px solid rgba(34, 211, 238, 0.45);
      }
    `;
    document.head.appendChild(style);
  }

  _buildUI() {
    document.getElementById('echo-phone-trigger')?.remove();
    document.getElementById('echo-scanner-overlay')?.remove();
    document.getElementById('echo-phone-shell')?.remove();

    this.triggerBtn = document.createElement('button');
    this.triggerBtn.id = 'echo-phone-trigger';
    this.triggerBtn.innerHTML = '📱 التلفون <span class="ep-key-hint">[N / ↑]</span>';
    this._padFocusIdx = 0;
    this._padStickCd = 0;
    this.triggerBtn.onclick = () => this.toggle();
    document.body.appendChild(this.triggerBtn);

    this.scannerOverlay = document.createElement('div');
    this.scannerOverlay.id = 'echo-scanner-overlay';
    this.scannerOverlay.innerHTML = `
      <div style="position:absolute;top:16px;right:18px;color:#22d3ee;font-family:monospace;font-weight:700;font-size:12px;">
        ● ECHO SCANNER ACTIVE — كاشف الأصداء
      </div>
    `;
    document.body.appendChild(this.scannerOverlay);

    this.shell = document.createElement('div');
    this.shell.id = 'echo-phone-shell';
    this.shell.innerHTML = `
      <div class="ep-status">
        <span id="ep-clock">08:30</span>
        <span id="ep-net-label">SUDAN-NET</span>
        <span class="ep-bars" id="ep-signal">
          <i style="height:4px"></i><i style="height:6px"></i><i style="height:9px"></i><i style="height:11px"></i>
        </span>
      </div>
      <div class="ep-screen" id="ep-screen"></div>
      <div class="ep-nav">
        <button id="ep-btn-home">الرئيسية [○]</button>
        <button id="ep-btn-close">إغلاق <span class="ep-key-hint">[ESC / △]</span></button>
      </div>
    `;
    document.body.appendChild(this.shell);

    this.screenEl = this.shell.querySelector('#ep-screen');
    this.signalEl = this.shell.querySelector('#ep-signal');
    this.clockEl = this.shell.querySelector('#ep-clock');
    this.netLabelEl = this.shell.querySelector('#ep-net-label');

    this.shell.querySelector('#ep-btn-home').onclick = () => this.openApp('home');
    this.shell.querySelector('#ep-btn-close').onclick = () => this.toggle(false);

    this.openApp('home');
  }

  _startClock() {
    const tick = () => {
      if (this._customClock) return;
      const d = new Date();
      this.clockEl.textContent = d.toLocaleTimeString('ar-SD', { hour: '2-digit', minute: '2-digit' });
    };
    tick();
    setInterval(tick, 15000);
  }

  setGameClock(hhmm, tag = 'الخرطوم') {
    this._customClock = true;
    if (this.clockEl) this.clockEl.textContent = hhmm;
    if (this.netLabelEl) this.netLabelEl.textContent = tag;
  }

  setVisible(visible) {
    const next = Boolean(visible);
    if (this._visible === next) return;
    this._visible = next;
    if (!next) {
      if (this.isOpen) this.toggle(false);
      this.triggerBtn.style.display = 'none';
    } else {
      this.triggerBtn.style.display = this.isOpen ? 'none' : 'flex';
    }
  }

  toggle(forceState) {
    if (!this._visible && forceState !== false) return;
    this.isOpen = typeof forceState === 'boolean' ? forceState : !this.isOpen;
    this.shell.classList.toggle('open', this.isOpen);
    this.triggerBtn.style.display = (this._visible && !this.isOpen) ? 'flex' : 'none';
    if (this.isOpen) this.openApp(this.currentApp || 'home');
    this.callbacks.onOpenChange?.(this.isOpen);
  }

  pushMessage(sender, text) {
    this.messages.unshift({ sender, time: 'الآن', text });
    if (this.messages.length > 20) this.messages.length = 20;
    if (this.currentApp === 'messages') this.openApp('messages');
    this.triggerBtn.innerHTML = '📱 رسالة جديدة! <span class="ep-key-hint">[N]</span>';
  }

  setDangerLevel(level = 0) {
    const bars = this.signalEl.querySelectorAll('i');
    const activeCount = Math.max(1, 4 - Math.floor(level * 3.5));
    bars.forEach((b, i) => { b.style.opacity = i < activeCount ? '1' : '0.2'; });
    this.signalEl.classList.toggle('danger', level > 0.65);
    this.shell.classList.toggle('glitch', this.isOpen && level > 0.78);
  }

  _syncPadFocus() {
    if (!this.screenEl) return [];
    const btns = Array.from(this.screenEl.querySelectorAll('button')).filter((b) => b.offsetParent !== null && !b.disabled);
    btns.forEach((b) => b.classList.remove('ep-pad-focus'));
    if (!btns.length) return btns;
    this._padFocusIdx = ((this._padFocusIdx % btns.length) + btns.length) % btns.length;
    const cur = btns[this._padFocusIdx];
    cur.classList.add('ep-pad-focus');
    try { cur.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_) {}
    return btns;
  }

  handleGamepad(pad, dt = 0.016) {
    if (!this.isOpen || !pad) return false;
    if (this._padStickCd > 0) this._padStickCd -= dt;

    if (pad.interact) {
      this.toggle(false);
      return true;
    }
    if (pad.back) {
      if (this.currentApp !== 'home') this.openApp('home');
      else this.toggle(false);
      return true;
    }

    const btns = Array.from(this.screenEl.querySelectorAll('button')).filter((b) => b.offsetParent !== null && !b.disabled);
    if (!btns.length) return true;

    const cols = this.currentApp === 'home' || this.currentApp === 'dialer' ? 3 : 1;
    let moved = false;
    const stickUp = this._padStickCd <= 0 && pad.moveY < -0.58;
    const stickDown = this._padStickCd <= 0 && pad.moveY > 0.58;
    const stickLeft = this._padStickCd <= 0 && pad.moveX < -0.58;
    const stickRight = this._padStickCd <= 0 && pad.moveX > 0.58;

    if (pad.dpadRight || stickRight) {
      // RTL grid: right moves backward visually or +1
      this._padFocusIdx = (this._padFocusIdx - 1 + btns.length) % btns.length;
      moved = true;
    } else if (pad.dpadLeft || stickLeft) {
      this._padFocusIdx = (this._padFocusIdx + 1) % btns.length;
      moved = true;
    } else if (pad.dpadDown || stickDown) {
      this._padFocusIdx = (this._padFocusIdx + cols) % btns.length;
      moved = true;
    } else if (pad.dpadUp || stickUp) {
      this._padFocusIdx = (this._padFocusIdx - cols + btns.length) % btns.length;
      moved = true;
    }

    if (moved) {
      this._padStickCd = 0.18;
      this._syncPadFocus();
    } else if (!this.screenEl.querySelector('.ep-pad-focus')) {
      this._syncPadFocus();
    }

    if (pad.confirm) {
      const target = btns[this._padFocusIdx];
      if (target) target.click();
    }
    return true;
  }

  openApp(app) {
    this.currentApp = app;
    this._padFocusIdx = 0;
    const sw = this.callbacks.getSudanState ? this.callbacks.getSudanState() : null;

    if (app === 'home') {
      const roleTag = sw?.roleInfo ? `${sw.roleInfo.icon} ${sw.roleInfo.name}` : 'الخرطوم • شبكة الطوارئ';
      const balTxt = sw ? ` • ${sw.cash} CP` : '';
      this.screenEl.innerHTML = `
        <div class="ep-title-box">
          <div class="ep-title-main">تلفون الخرطوم الذكي</div>
          <div class="ep-title-sub">${roleTag}${balTxt}</div>
        </div>
        <div class="ep-grid">
          <button class="ep-app-btn featured" data-app="adhan"><span class="ico">🕌</span>الأذان</button>
          <button class="ep-app-btn featured" data-app="tirhal"><span class="ico">🚕</span>ترحال</button>
          <button class="ep-app-btn featured" data-app="bankak"><span class="ico">💳</span>بنكك</button>
          <button class="ep-app-btn featured" data-app="rides"><span class="ico">🚘</span>الدلالة</button>
          <button class="ep-app-btn featured" data-app="busline"><span class="ico">🚌</span>المواصلات</button>
          <button class="ep-app-btn featured" data-app="highways"><span class="ico">🛣️</span>الولايات</button>
          <button class="ep-app-btn featured" data-app="roles"><span class="ico">🎭</span>أدوار RP</button>
          <button class="ep-app-btn featured" data-app="camera"><span class="ico">📷</span>كاميرا</button>
          <button class="ep-app-btn" data-app="messages"><span class="ico">💬</span>الرسائل (${this.messages.length})</button>
          <button class="ep-app-btn" data-app="radio"><span class="ico">📻</span>راديو سلمى</button>
          <button class="ep-app-btn featured" data-app="voices"><span class="ico">🎙️</span>الأصوات</button>
          <button class="ep-app-btn" data-app="scanner"><span class="ico">👁️</span>كاشف الأصداء</button>
          <button class="ep-app-btn" data-app="torch"><span class="ico">🔦</span>كشاف: ${this.flashlightOn ? 'شغال' : 'مطفي'}</button>
          <button class="ep-app-btn" data-app="dialer"><span class="ico">📞</span>الشفرات</button>
        </div>
      `;
      this.screenEl.querySelectorAll('[data-app]').forEach((btn) => {
        btn.onclick = () => {
          const target = btn.dataset.app;
          if (target === 'torch') {
            this.flashlightOn = !this.flashlightOn;
            this.callbacks.onToggleFlashlight?.(this.flashlightOn);
            this.openApp('home');
          } else if (target === 'camera') {
            this.toggle(false);
            this.callbacks.onOpenCamera?.();
          } else {
            this.openApp(target);
          }
        };
      });
    } else if (app === 'adhan') {
      const sl = this.callbacks.getStreetLifeState ? this.callbacks.getStreetLifeState() : null;
      if (!sl) {
        this.screenEl.innerHTML = `<div class="ep-card">نظام الأذان غير متصل حالياً.</div>`;
        return;
      }
      const rows = sl.prayers.map((p) => {
        const isNext = sl.nextPrayer && sl.nextPrayer.id === p.id;
        return `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 6px;border-radius:7px;${isNext ? 'background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.55);' : ''}">
            <span style="font-weight:${isNext ? '800' : '600'};color:${isNext ? '#6ee7b7' : '#e2e8f0'};">🕌 ${p.name}${isNext ? ' (القادم)' : ''}</span>
            <span style="font-family:monospace;color:#fde047;">${p.label}</span>
          </div>
        `;
      }).join('');

      this.screenEl.innerHTML = `
        <div class="ep-card" style="background:linear-gradient(135deg,#064e3b,#0f172a);border-color:#34d399;text-align:center;">
          <div style="font-size:11px;color:#a7f3d0;">مواقيت الصلاة — بتوقيت الخرطوم</div>
          <div style="font-size:15px;font-weight:900;color:#fff;margin:2px 0;">
            ${sl.adhanPlaying ? `🕌 يرفع الآن أذان ${sl.activePrayerName}` : `القادم: ${sl.nextPrayer.name} (${sl.remainText})`}
          </div>
          <div style="font-size:10.5px;color:#cbd5e1;">أقرب مسجد: ${sl.nearestMosque}</div>
        </div>
        <div class="ep-card">
          ${rows}
        </div>
        <div class="ep-card">
          <div style="font-weight:700;color:#6ee7b7;margin-bottom:4px;">🔊 صوت الأذان الحقيقي</div>
          <div style="font-size:10.5px;color:${sl.hasAudio ? '#86efac' : '#fde047'};margin-bottom:6px;">
            الحالة: ${sl.audioSourceName}
          </div>
          <input type="file" id="ep-adhan-file" accept="audio/*" style="display:none;" />
          <button class="ep-action-btn" id="ep-pick-adhan" style="background:#059669;">📂 اختر ملف أذان (MP3) من جهازك</button>
          <div class="ep-row">
            <button class="ep-action-btn" id="ep-test-adhan" style="background:#0284c7;">▶ تجربة الأذان</button>
            ${sl.adhanPlaying
              ? '<button class="ep-action-btn" id="ep-stop-adhan" style="background:#dc2626;">⏹ إيقاف</button>'
              : `<button class="ep-action-btn" id="ep-toggle-adhan" style="background:${sl.adhanEnabled ? '#334155' : '#16a34a'};">${sl.adhanEnabled ? 'كتم تلقائي' : 'تفعيل الأذان'}</button>`
            }
          </div>
          <div class="ep-row">
            <button class="ep-action-btn" id="ep-jump-fajr" style="background:#1e3a8a;">🌅 الفجر 05:00</button>
            <button class="ep-action-btn" id="ep-jump-maghrib" style="background:#9a3412;">🌇 المغرب 18:10</button>
          </div>
        </div>
        <div class="ep-card" style="font-size:11px;color:#cbd5e1;">
          <b>حياة الشارع الآن:</b> 🌡️ ${sl.tempC}° • 💧 ارتواء ${sl.thirst}% • 🍽️ شبع ${sl.fullness}%<br/>
          <span style="color:#94a3b8;font-size:10px;">اشرب مجاناً من أزيار السبيل أو افطر من عربات الفول!</span>
        </div>
      `;

      const fileInp = this.screenEl.querySelector('#ep-adhan-file');
      this.screenEl.querySelector('#ep-pick-adhan').onclick = () => fileInp.click();
      fileInp.onchange = async () => {
        const f = fileInp.files && fileInp.files[0];
        if (!f) return;
        await this.callbacks.onAttachAdhanFile?.(f);
        this.openApp('adhan');
      };
      this.screenEl.querySelector('#ep-test-adhan').onclick = () => {
        this.callbacks.onTestAdhan?.();
        setTimeout(() => { if (this.currentApp === 'adhan') this.openApp('adhan'); }, 250);
      };
      const stopBtn = this.screenEl.querySelector('#ep-stop-adhan');
      if (stopBtn) {
        stopBtn.onclick = () => {
          this.callbacks.onStopAdhan?.();
          this.openApp('adhan');
        };
      }
      const togBtn = this.screenEl.querySelector('#ep-toggle-adhan');
      if (togBtn) {
        togBtn.onclick = () => {
          this.callbacks.onToggleAdhan?.(!sl.adhanEnabled);
          this.openApp('adhan');
        };
      }
      this.screenEl.querySelector('#ep-jump-fajr').onclick = () => {
        this.callbacks.onJumpToPrayer?.('fajr');
        this.toggle(false);
      };
      this.screenEl.querySelector('#ep-jump-maghrib').onclick = () => {
        this.callbacks.onJumpToPrayer?.('maghrib');
        this.toggle(false);
      };
    } else if (app === 'tirhal') {
      if (!sw) {
        this.screenEl.innerHTML = `<div class="ep-card">تطبيق ترحال غير متصل حالياً.</div>`;
        return;
      }
      if (sw.activeRide) {
        const r = sw.activeRide;
        this.screenEl.innerHTML = `
          <div class="ep-card active-role">
            <div style="font-weight:800;color:#4ade80;margin-bottom:4px;">🚕 مشوار ترحال نشط الآن</div>
            <div><b>الانطلاق:</b> ${r.from.name}</div>
            <div><b>الوجهة:</b> ${r.to.name}</div>
            <div><b>الحالة:</b> ${r.stage === 'pickup' ? 'توجه للعمود الأخضر لالتقاط الراكب' : 'الراكب معاك — توجه للعمود الذهبي!'}</div>
            <div style="margin-top:4px;color:#fde047;font-weight:800;">الأجرة: ${r.fare} CP ${sw.role === 'driver' ? '(+35% كابتن)' : ''}</div>
            <button class="ep-action-btn" id="ep-cancel-ride" style="background:#dc2626;">إلغاء المشوار</button>
          </div>
        `;
        this.screenEl.querySelector('#ep-cancel-ride').onclick = () => {
          this.callbacks.onCancelRide?.();
          this.openApp('tirhal');
        };
      } else {
        const listHtml = (sw.availableRides || []).map((r) => `
          <div class="ep-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <span style="font-weight:800;color:#fbbf24;">${r.from.name} ← ${r.to.name}</span>
              ${r.surge ? '<span class="ep-badge surge">2x VIP</span>' : `<span class="ep-badge">${r.dist}م</span>`}
            </div>
            <div style="color:#cbd5e1;font-size:11px;">الأجرة المتوقعة: <b style="color:#4ade80;">${r.fare} CP</b></div>
            <button class="ep-action-btn" data-accept="${r.id}" style="background:#16a34a;">قبول المشوار</button>
          </div>
        `).join('');
        this.screenEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <b style="color:#fbbf24;font-size:12.5px;">🚕 طلبات ترحال (${sw.ridesCompleted} مكتمل)</b>
            <button id="ep-refresh-rides" style="background:#1e293b;border:1px solid #475569;color:#e2e8f0;border-radius:8px;padding:3px 8px;font-size:11px;cursor:pointer;">تحديث</button>
          </div>
          ${listHtml}
        `;
        this.screenEl.querySelector('#ep-refresh-rides').onclick = () => {
          this.callbacks.onRefreshRides?.();
          this.openApp('tirhal');
        };
        this.screenEl.querySelectorAll('[data-accept]').forEach((b) => {
          b.onclick = () => {
            this.callbacks.onAcceptRide?.(b.dataset.accept);
            this.toggle(false);
          };
        });
      }
    } else if (app === 'bankak') {
      if (!sw) return;
      const discount = sw.role === 'merchant' ? 0.8 : 1.0;
      const solarCost = Math.round(450 * discount);
      const shopCost = Math.round((350 + sw.souqShopLevel * 220) * discount);
      const fuelCost = Math.round(60 * discount);
      const txHtml = (sw.transactions || []).slice(0, 5).map((t) => `
        <div style="display:flex;justify-content:space-between;padding:3px 0;border-bottom:1px solid rgba(148,163,184,0.12);font-size:10.5px;">
          <span>${t.title}</span>
          <b style="color:${t.amount >= 0 ? '#4ade80' : '#fca5a5'};">${t.amount >= 0 ? '+' : ''}${t.amount}</b>
        </div>
      `).join('');

      this.screenEl.innerHTML = `
        <div class="ep-card" style="background:linear-gradient(135deg,#7f1d1d,#991b1b);border-color:#f87171;text-align:center;">
          <div style="font-size:10.5px;color:#fecaca;">تطبيق بنكك — رصيدك الحالي</div>
          <div style="font-size:21px;font-weight:900;color:#fff;margin:2px 0;">${sw.cash} CP</div>
          ${this._bankakFeedback ? `<div style="font-size:10.5px;color:#fde047;margin-top:3px;">${this._bankakFeedback}</div>` : ''}
        </div>
        <div class="ep-card">
          <b>💸 تحويل فوري لصديقك أونلاين (${sw.coopConnected ? sw.friendName : 'غير متصل'})</b>
          <div class="ep-row">
            <button class="ep-action-btn" data-xfer="100" style="background:#0284c7;">100 CP</button>
            <button class="ep-action-btn" data-xfer="250" style="background:#0284c7;">250 CP</button>
            <button class="ep-action-btn" data-xfer="500" style="background:#0284c7;">500 CP</button>
          </div>
        </div>
        <div class="ep-card">
          <b>🏗️ استثمارات وخدمات الخرطوم</b>
          <button class="ep-action-btn" data-srv="fuel_nitro" style="background:#0f766e;">⛽ تفويل بنزين ونيترو 100% (${fuelCost} CP)</button>
          <button class="ep-action-btn" data-srv="solar" style="background:${sw.solarInstalled ? '#334155' : '#ca8a04'};">
            ${sw.solarInstalled ? '☀️ الطاقة الشمسية للحوش (مفعّلة ✓)' : `☀️ تركيب طاقة شمسية للحوش (${solarCost} CP)`}
          </button>
          <button class="ep-action-btn" data-srv="shop" style="background:${sw.souqShopLevel >= 3 ? '#334155' : '#15803d'};">
            ${sw.souqShopLevel >= 3 ? '🏪 دكاكين السوق العربي (3/3 أقصى مستوى ✓)' : `🏪 استثمار دكان بالسوق (${sw.souqShopLevel}/3 • ${shopCost} CP)`}
          </button>
        </div>
        <div class="ep-card">
          <div style="font-weight:700;color:#fbbf24;margin-bottom:4px;">آخر العمليات</div>
          ${txHtml}
        </div>
      `;
      this.screenEl.querySelectorAll('[data-xfer]').forEach((b) => {
        b.onclick = () => {
          const res = this.callbacks.onTransferFriend?.(Number(b.dataset.xfer));
          this._bankakFeedback = res?.msg || '';
          this.openApp('bankak');
        };
      });
      this.screenEl.querySelectorAll('[data-srv]').forEach((b) => {
        b.onclick = () => {
          const res = this.callbacks.onBuyService?.(b.dataset.srv);
          this._bankakFeedback = res?.msg || '';
          this.openApp('bankak');
        };
      });
    } else if (app === 'roles') {
      if (!sw) return;
      const roleDefs = [
        { id: 'driver',   ico: '🚕', name: 'كابتن ترحال',      desc: '+35% أرباح ترحال + شحن نيترو أسرع' },
        { id: 'police',   ico: '🚓', name: 'شرطي مرور الخرطوم', desc: 'سفتي 3D فوق مركبتك + دوريات ومخالفات' },
        { id: 'mechanic', ico: '🔧', name: 'ميكانيكي صناعية',  desc: 'صيانة وتعبئة نيترو 100% لك ولصديقك' },
        { id: 'merchant', ico: '🏪', name: 'تاجر السوق العربي', desc: 'دخل سوق مضاعف + 50% زيادة بغنائم 00:00' }
      ];
      const cards = roleDefs.map((r) => `
        <div class="ep-card ${sw.role === r.id ? 'active-role' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <b>${r.ico} ${r.name}</b>
            ${sw.role === r.id ? '<span class="ep-badge">دورك الحالي</span>' : ''}
          </div>
          <div style="color:#cbd5e1;font-size:10.5px;margin-top:3px;">${r.desc}</div>
          ${sw.role !== r.id ? `<button class="ep-action-btn" data-role="${r.id}">اختيار الدور</button>` : ''}
        </div>
      `).join('');

      this.screenEl.innerHTML = `
        <div class="ep-card" style="text-align:center;">
          <div style="font-weight:800;color:#fbbf24;">🎭 مهارة دورك السريعة</div>
          <button class="ep-action-btn" id="ep-role-act" style="background:#2563eb;">
            ${sw.roleInfo?.actionLabel || 'تفعيل المهارة'}${sw.roleCd > 0 ? ` (${sw.roleCd}ث)` : ''}
          </button>
          <div class="ep-row">
            <button class="ep-action-btn" id="ep-jump-day" style="background:#0f766e;">☀️ نهار سلمي</button>
            <button class="ep-action-btn" id="ep-jump-mid" style="background:#b91c1c;">🕛 ساعة الصفر</button>
          </div>
        </div>
        ${cards}
      `;
      this.screenEl.querySelector('#ep-role-act').onclick = () => {
        this.callbacks.onTriggerRoleAbility?.();
        this.toggle(false);
      };
      this.screenEl.querySelector('#ep-jump-day').onclick = () => {
        this.callbacks.onJumpTime?.('morning');
        this.toggle(false);
      };
      this.screenEl.querySelector('#ep-jump-mid').onclick = () => {
        this.callbacks.onJumpTime?.('midnight');
        this.toggle(false);
      };
      this.screenEl.querySelectorAll('[data-role]').forEach((b) => {
        b.onclick = () => {
          this.callbacks.onSelectRole?.(b.dataset.role);
          this.openApp('roles');
        };
      });
    } else if (app === 'messages') {
      this.triggerBtn.innerHTML = '📱 التلفون <span class="ep-key-hint">[N]</span>';
      this.screenEl.innerHTML = this.messages.map((m) => `
        <div class="ep-card">
          <div style="display:flex;justify-content:space-between;color:#fbbf24;font-weight:700;margin-bottom:4px;">
            <span>${m.sender}</span><span style="color:#94a3b8;font-size:10px;">${m.time}</span>
          </div>
          <div style="line-height:1.45;color:#e2e8f0;">${m.text}</div>
        </div>
      `).join('');
    } else if (app === 'rides') {
      const ec = this.callbacks.getEconomyState ? this.callbacks.getEconomyState() : null;
      const bal = sw ? sw.cash : 0;
      if (!ec) {
        this.screenEl.innerHTML = `<div class="ep-card">دلالة السيارات غير متصلة حالياً.</div>`;
        return;
      }
      const itemsHtml = ec.catalog.map((c) => {
        const btnLabel = c.owned ? '🚗 استدعاء لأسطولك (مجاناً)' : `💳 شراء (${c.price} CP بنكك)`;
        const btnStyle = c.owned
          ? 'background:#16a34a;'
          : (bal >= c.price ? 'background:#d97706;' : 'background:#334155;color:#cbd5e1;');
        return `
          <div class="ep-card ${c.owned ? 'active-role' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <b>${c.ico} ${c.name}</b>
              ${c.owned ? '<span class="ep-badge">ملكك ✓</span>' : `<span style="color:#fde047;font-weight:800;">${c.price} CP</span>`}
            </div>
            <div style="color:#cbd5e1;font-size:10.5px;margin-top:3px;">${c.perk}</div>
            <button class="ep-action-btn" data-deal="${c.kind}" style="${btnStyle}">${btnLabel}</button>
          </div>
        `;
      }).join('');

      this.screenEl.innerHTML = `
        <div class="ep-card" style="background:linear-gradient(135deg,#1e3a8a,#0f172a);border-color:#60a5fa;text-align:center;">
          <div style="font-size:11px;color:#bfdbfe;">🚘 دلالة ومعرض سيارات الخرطوم</div>
          <div style="font-size:15px;font-weight:900;color:#fff;margin:2px 0;">أسطولك: ${ec.ownedCount} / ${ec.totalCount} مركبة</div>
          <div style="font-size:10.5px;color:#fde047;">رصيدك في بنكك: ${bal} CP</div>
        </div>
        ${itemsHtml}
      `;
      this.screenEl.querySelectorAll('[data-deal]').forEach((b) => {
        b.onclick = () => {
          const res = this.callbacks.onDealershipAction?.(b.dataset.deal);
          if (res?.ok) this.toggle(false);
          else this.openApp('rides');
        };
      });
    } else if (app === 'busline') {
      const ec = this.callbacks.getEconomyState ? this.callbacks.getEconomyState() : null;
      if (!ec) {
        this.screenEl.innerHTML = `<div class="ep-card">نظام خط المواصلات غير متصل حالياً.</div>`;
        return;
      }
      if (ec.activeRoute) {
        const ar = ec.activeRoute;
        this.screenEl.innerHTML = `
          <div class="ep-card active-role" style="text-align:center;">
            <div style="font-weight:900;color:#38bdf8;font-size:13px;">🚌 خط المواصلات قيد التشغيل</div>
            <div style="color:#fff;font-weight:800;margin:4px 0;">${ar.name}</div>
            <div style="color:#fde047;font-size:11.5px;">المحطة الحالية (${ar.stopIdx + 1}/${ar.totalStops}): ${ar.stopName}</div>
            <div style="color:#86efac;font-size:11px;margin-top:4px;">إجمالي الأجرة المحصّلة: ${ar.earnedTotal} CP</div>
            <button class="ep-action-btn" id="ep-cancel-bus" style="background:#dc2626;">إنهاء الخط</button>
          </div>
          <div class="ep-card" style="font-size:10.5px;color:#cbd5e1;">
            توجّه للعمود الأزرق السماوي وقِف أو اضرب بوري <b>[H / L3]</b> لركوب المسافرين وتحصيل الأجرة!
          </div>
        `;
        this.screenEl.querySelector('#ep-cancel-bus').onclick = () => {
          this.callbacks.onCancelBusRoute?.();
          this.openApp('busline');
        };
      } else {
        const linesHtml = ec.busRoutes.map((rt) => `
          <div class="ep-card">
            <div style="font-weight:800;color:#7dd3fc;">🚌 ${rt.short}</div>
            <div style="color:#cbd5e1;font-size:10.5px;margin:3px 0;">5 محطات متتالية • مكافأة ختامية +${rt.bonusCp} CP</div>
            <button class="ep-action-btn" data-busline="${rt.id}" style="background:#0284c7;">بدء الخط بحافلة ناغويا</button>
          </div>
        `).join('');
        this.screenEl.innerHTML = `
          <div class="ep-card" style="background:linear-gradient(135deg,#0c4a6e,#0f172a);border-color:#38bdf8;text-align:center;">
            <div style="font-size:14px;font-weight:900;color:#fff;">🚌 خطوط مواصلات الخرطوم</div>
            <div style="font-size:10.5px;color:#bae6fd;">الخطوط المكتملة: ${ec.routesCompleted} • امتلك الحافلة في الدلالة لـ +30% أرباح!</div>
          </div>
          ${linesHtml}
        `;
        this.screenEl.querySelectorAll('[data-busline]').forEach((b) => {
          b.onclick = () => {
            this.callbacks.onStartBusRoute?.(b.dataset.busline);
            this.toggle(false);
          };
        });
      }
    } else if (app === 'radio') {
      const rs = this.callbacks.getRadioState ? this.callbacks.getRadioState() : null;
      const isPlaying = rs ? rs.playing : this.radioOn;
      this.radioOn = isPlaying;
      const isQuranOn = !!(rs && rs.playing && rs.stationIdx === 6);
      this.screenEl.innerHTML = `
        <div class="ep-card" style="background:linear-gradient(135deg,#064e3b,#0f172a);border-color:#34d399;text-align:center;">
          <div style="font-size:12.5px;font-weight:900;color:#6ee7b7;">📖 99.0 FM • إذاعة القرآن الكريم — الخرطوم</div>
          <div style="font-size:11px;color:#fef08a;margin:3px 0;">الشيخ نورين محمد صديق رحمه الله • أواخر سورة البقرة</div>
          <button class="ep-action-btn" id="ep-quran-btn" style="background:${isQuranOn ? '#dc2626' : '#059669'};">
            ${isQuranOn ? '⏹ إيقاف التلاوة' : '▶ استماع لتلاوة الشيخ نورين'}
          </button>
          <div style="font-size:9.5px;color:#a7f3d0;margin-top:4px;">تتوقف تلقائياً احتراماً عند الأذان وساعة الصفر 00:00 والقتال.</div>
        </div>
        <div class="ep-card" style="text-align:center;">
          <div style="font-size:20px;">📻</div>
          <div style="font-weight:800;color:#fbbf24;margin:2px 0;">راديو الخرطوم وأغانيك السودانية</div>
          <div style="font-size:11px;color:#cbd5e1;margin-bottom:4px;">${rs ? rs.stationName : '102.1 FM • لو-فاي النيل'}</div>
          <div class="ep-row">
            <button class="ep-action-btn" id="ep-radio-toggle">${isPlaying ? 'إيقاف الراديو' : '▶ تشغيل الراديو'}</button>
            <button class="ep-action-btn" id="ep-radio-next-st" style="background:#0284c7;">تبديل المحطة</button>
          </div>
        </div>
        <div class="ep-card">
          <div style="font-weight:800;color:#4ade80;margin-bottom:4px;">🎵 108.5 FM — أغانيك السودانية (MP3)</div>
          <div style="font-size:10.5px;color:#cbd5e1;margin-bottom:6px;">
            الأغاني المحفوظة: <b>${rs ? rs.count : 0}</b>${rs?.currentName ? ` • الآن: ${rs.currentName}` : ''}
          </div>
          <input type="file" id="ep-radio-files" accept="audio/*" multiple style="display:none;" />
          <button class="ep-action-btn" id="ep-pick-songs" style="background:#16a34a;">📂 إضافة أغاني سودانية (MP3) من جهازك</button>
          ${rs && rs.count > 1 ? '<button class="ep-action-btn" id="ep-next-song" style="background:#334155;">⏭ الأغنية التالية</button>' : ''}
          <div style="font-size:10px;color:#94a3b8;margin-top:5px;">تتوقف الموسيقى تلقائياً عند رفع الأذان وتعود بعد انتهائه.</div>
        </div>
      `;
      this.screenEl.querySelector('#ep-quran-btn').onclick = () => {
        if (isQuranOn) {
          this.radioOn = false;
          this.callbacks.onToggleRadio?.(false);
        } else {
          this.radioOn = true;
          this.callbacks.onTuneQuranRadio?.();
        }
        this.openApp('radio');
      };
      this.screenEl.querySelector('#ep-radio-toggle').onclick = () => {
        this.radioOn = !this.radioOn;
        this.callbacks.onToggleRadio?.(this.radioOn);
        this.openApp('radio');
      };
      this.screenEl.querySelector('#ep-radio-next-st').onclick = () => {
        this.callbacks.onNextRadioStation?.();
        this.openApp('radio');
      };
      const songInp = this.screenEl.querySelector('#ep-radio-files');
      this.screenEl.querySelector('#ep-pick-songs').onclick = () => songInp.click();
      songInp.onchange = async () => {
        if (!songInp.files || !songInp.files.length) return;
        await this.callbacks.onAddRadioTracks?.(songInp.files);
        this.openApp('radio');
      };
      const nxtBtn = this.screenEl.querySelector('#ep-next-song');
      if (nxtBtn) {
        nxtBtn.onclick = () => {
          this.callbacks.onNextRadioTrack?.();
          this.openApp('radio');
        };
      }
    } else if (app === 'highways') {
      const hw = this.callbacks.getHighwaysState ? this.callbacks.getHighwaysState() : null;
      if (!hw) {
        this.screenEl.innerHTML = `<div class="ep-card">شبكة الطرق القومية غير متصلة حالياً.</div>`;
        return;
      }
      const activeBox = hw.activeTrip ? `
        <div class="ep-card" style="background:linear-gradient(135deg,#064e3b,#0f172a);border-color:#34d399;">
          <div style="font-weight:900;color:#6ee7b7;font-size:12px;">🚌 رحلة سفرية نشطة (${hw.activeTrip.stopIdx}/${hw.activeTrip.stopsCount})</div>
          <div style="font-size:11px;color:#fef08a;margin:3px 0;">المحطة القادمة: ${hw.activeTrip.stopName}</div>
          <button class="ep-action-btn" id="ep-hw-cancel" style="background:#dc2626;">إلغاء الرحلة السفرية</button>
        </div>
      ` : '';

      const tripCards = hw.trips.map((t) => `
        <div class="ep-card" style="padding:7px 9px;">
          <div style="font-weight:800;color:#fde047;font-size:11.5px;">🚌 ${t.short}</div>
          <div style="font-size:10px;color:#cbd5e1;margin:2px 0 5px;">${t.stopsCount} محطات سفرية • الأرباح: <b style="color:#4ade80;">+${t.totalReward} CP</b></div>
          <button class="ep-action-btn" data-hw-trip="${t.id}" style="background:#059669;">▶ ابدأ الرحلة السفرية الآن</button>
        </div>
      `).join('');

      const fpCards = hw.fastPoints.map((fp) => `
        <div class="ep-card" style="padding:7px 9px;">
          <div style="font-weight:800;color:#7dd3fc;font-size:11px;">📍 ${fp.name}</div>
          <div style="font-size:10px;color:#94a3b8;margin-bottom:5px;">${fp.sub}</div>
          <div class="ep-row">
            <button class="ep-action-btn" data-hw-gps="${fp.id}" style="background:#0284c7;">مسار GPS</button>
            <button class="ep-action-btn" data-hw-go="${fp.id}" style="background:#d97706;">انطلاق سريع 🚗</button>
          </div>
        </div>
      `).join('');

      const stRows = hw.states.map((s) => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:3px 6px;border-radius:6px;font-size:10.5px;${s.status === 'open' ? 'background:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.45);' : 'opacity:0.65;'}">
          <span style="color:${s.status === 'open' ? '#6ee7b7' : '#cbd5e1'};font-weight:${s.status === 'open' ? '800' : '600'};">${s.status === 'open' ? '✅' : '🔒'} ${s.name} (${s.capital})</span>
          <span style="font-size:9.5px;color:${s.status === 'open' ? '#fde047' : '#94a3b8'};">${s.status === 'open' ? 'مفتوحة' : 'قريباً'}</span>
        </div>
      `).join('');

      this.screenEl.innerHTML = `
        <div class="ep-card" style="background:linear-gradient(135deg,#0c4a6e,#0f172a);border-color:#38bdf8;text-align:center;">
          <div style="font-weight:900;color:#7dd3fc;font-size:12.5px;">🛣️ طرق السودان القومية والولايات</div>
          <div style="font-size:10.5px;color:#fde047;margin-top:2px;">المفتوح حالياً: ${hw.openCount} / ${hw.totalStates} ولاية • ${hw.states.filter((s) => s.status === 'open').map((s) => s.capital).join(' + ')}</div>
        </div>
        ${activeBox}
        ${tripCards}
        <div class="ep-card" style="padding:7px 9px;">
          <div style="font-weight:800;color:#fbbf24;font-size:11px;margin-bottom:5px;">⚡ الوصول السريع للولايات والطرق القومية</div>
          ${fpCards}
        </div>
        <div class="ep-card" style="padding:7px 9px;">
          <div style="font-weight:800;color:#e2e8f0;font-size:11px;margin-bottom:5px;">🇸🇩 خارطة الـ 18 ولاية</div>
          <div style="display:flex;flex-direction:column;gap:3px;">${stRows}</div>
        </div>
      `;

      const cBtn = this.screenEl.querySelector('#ep-hw-cancel');
      if (cBtn) cBtn.onclick = () => { this.callbacks.onCancelHighwayTrip?.(); this.openApp('highways'); };
      this.screenEl.querySelectorAll('[data-hw-trip]').forEach((b) => {
        b.onclick = () => {
          this.callbacks.onStartHighwayTrip?.(b.dataset.hwTrip);
          this.toggle(false);
        };
      });
      this.screenEl.querySelectorAll('[data-hw-gps]').forEach((b) => {
        b.onclick = () => {
          this.callbacks.onHighwaySetGps?.(b.dataset.hwGps);
          this.toggle(false);
        };
      });
      this.screenEl.querySelectorAll('[data-hw-go]').forEach((b) => {
        b.onclick = () => {
          this.callbacks.onHighwayFastTravel?.(b.dataset.hwGo);
          this.toggle(false);
        };
      });
    } else if (app === 'voices') {
      const list = this.callbacks.getVoiceTestList ? this.callbacks.getVoiceTestList() : [];
      const cards = list.map((v) => `
        <div class="ep-card" style="padding:7px 9px;">
          <div style="font-weight:800;color:${v.role === 'conductor' ? '#7dd3fc' : '#86efac'};font-size:11.5px;">${v.label}</div>
          <div style="color:#cbd5e1;font-size:10.5px;margin:2px 0 5px;">${v.text}</div>
          <button class="ep-action-btn" data-vtest="${v.key}" style="background:${v.role === 'conductor' ? '#0284c7' : '#16a34a'};margin-top:2px;">▶ استمع بالمعالجة الاحترافية</button>
        </div>
      `).join('');
      this.screenEl.innerHTML = `
        <div class="ep-card" style="background:linear-gradient(135deg,#1e1b4b,#0f172a);border-color:#a78bfa;text-align:center;">
          <div style="font-size:13.5px;font-weight:900;color:#fff;">🎙️ استوديو الأصوات السودانية (V77)</div>
          <div style="font-size:10.5px;color:#c4b5fd;">معالجة EQ + ضغط صوت + طابع كل شخصية تلقائياً!</div>
        </div>
        ${cards}
      `;
      this.screenEl.querySelectorAll('[data-vtest]').forEach((b) => {
        b.onclick = () => {
          this.callbacks.onTestSudanVoice?.(b.dataset.vtest);
        };
      });
    } else if (app === 'scanner') {
      this.screenEl.innerHTML = `
        <div class="ep-card" style="text-align:center;">
          <div style="font-size:24px;">👁️</div>
          <div style="font-weight:800;color:#22d3ee;margin:4px 0;">كاشف الأصداء والآثار</div>
          <p style="font-size:11.5px;color:#cbd5e1;margin:4px 0;">يكشف مواقع الآثار الكوشية والخيوط المخفية في الظلام.</p>
          <button class="ep-action-btn" id="ep-scan-toggle" style="background:#0891b2;">
            ${this.scannerOn ? 'إيقاف الكاشف' : 'تفعيل كاشف الأصداء'}
          </button>
        </div>
      `;
      this.screenEl.querySelector('#ep-scan-toggle').onclick = () => {
        this.scannerOn = !this.scannerOn;
        this.scannerOverlay.style.display = this.scannerOn ? 'block' : 'none';
        this.callbacks.onToggleEchoScanner?.(this.scannerOn);
        if (this.scannerOn) this.toggle(false);
        else this.openApp('scanner');
      };
    } else if (app === 'dialer') {
      this.screenEl.innerHTML = `
        <div class="ep-card" style="text-align:center;font-family:monospace;font-size:16px;letter-spacing:2px;" id="ep-dial-display">
          ${this.dialBuffer || '---'}
        </div>
        <div class="ep-keypad">
          ${['1','2','3','4','5','6','7','8','9','*','0','#'].map((k) => `<button data-key="${k}">${k}</button>`).join('')}
        </div>
        <button class="ep-action-btn" id="ep-call-btn" style="background:#16a34a;">اتصال / تفعيل الشفرة</button>
      `;
      this.screenEl.querySelectorAll('[data-key]').forEach((b) => {
        b.onclick = () => {
          this.dialBuffer = (this.dialBuffer + b.dataset.key).slice(0, 10);
          this.screenEl.querySelector('#ep-dial-display').textContent = this.dialBuffer;
        };
      });
      this.screenEl.querySelector('#ep-call-btn').onclick = () => {
        if (this.dialBuffer) {
          this.callbacks.onCheatCode?.(this.dialBuffer);
          this.dialBuffer = '';
          this.openApp('dialer');
        }
      };
    }
  }
}

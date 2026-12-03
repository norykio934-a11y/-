// src/echoPhone.js
export class EchoPhone {
  constructor({
    onOpenChange,
    onSpawnVehicle,
    onToggleRadio,
    onToggleFlashlight,
    onToggleEchoScanner,
    onCheatCode
  } = {}) {
    this.callbacks = {
      onOpenChange,
      onSpawnVehicle,
      onToggleRadio,
      onToggleFlashlight,
      onToggleEchoScanner,
      onCheatCode
    };

    this.isOpen = false;
    this._visible = false; // مخفي افتراضياً حتى يبدأ اللعب الفعلي
    this.currentApp = 'home';
    this.flashlightOn = false;
    this.radioOn = false;
    this.scannerOn = false;
    this.dialBuffer = '';
    this.messages = [
      {
        sender: 'د. سلمى (الإذاعة)',
        time: 'الآن',
        text: 'سامعني؟ السوق العربي فيهو حركة غريبة الليلة، خليك حذر ولو احتجت عربية اطلبها من التلفون.'
      },
      {
        sender: 'قروب حي النصر',
        time: 'قبل 4 د',
        text: 'تنبيه: كشاف التلفون وكاشف الأصداء شغالين — جربهم جنب شارع النيل!'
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
        background: rgba(15, 23, 42, 0.86);
        color: #f8fafc;
        border: 1px solid rgba(245, 158, 11, 0.72);
        border-radius: 12px;
        padding: 7px 11px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        backdrop-filter: blur(8px);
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

      #echo-phone-shell {
        position: fixed;
        top: 50%;
        right: 12px;
        width: min(295px, calc(100vw - 24px));
        height: min(500px, calc(100dvh - 16px));
        max-height: calc(100vh - 16px);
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
        padding: 12px;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }
      .ep-title-box { text-align: center; margin-bottom: 8px; }
      .ep-title-main { font-size: 14px; font-weight: 800; color: #fbbf24; }
      .ep-title-sub { font-size: 11px; color: #94a3b8; }

      .ep-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 9px;
      }
      .ep-app-btn {
        background: rgba(30, 41, 59, 0.85);
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-radius: 14px;
        padding: 12px 8px;
        color: #f8fafc;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        font-size: 12px;
        font-weight: 600;
        transition: background 0.15s, border-color 0.15s;
      }
      .ep-app-btn:hover { background: rgba(51, 65, 85, 0.95); border-color: #f59e0b; }
      .ep-app-btn .ico { font-size: 20px; line-height: 1; }

      .ep-card {
        background: rgba(30, 41, 59, 0.8);
        border: 1px solid rgba(148, 163, 184, 0.18);
        border-radius: 12px;
        padding: 9px 11px;
        margin-bottom: 8px;
        font-size: 12px;
      }
      .ep-action-btn {
        width: 100%;
        padding: 9px;
        border-radius: 10px;
        border: none;
        cursor: pointer;
        background: #d97706;
        color: #fff;
        font-weight: 700;
        font-size: 12.5px;
        margin-top: 6px;
      }
      .ep-action-btn:hover { background: #f59e0b; }

      .ep-nav {
        display: flex;
        justify-content: space-around;
        padding: 9px;
        background: rgba(2, 6, 23, 0.82);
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
        gap: 7px;
        margin-top: 8px;
      }
      .ep-keypad button {
        padding: 10px;
        border-radius: 10px;
        border: 1px solid #334155;
        background: #1e293b;
        color: #fff;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
      }

      /* ضبط خاص لشاشات الموبايل بالوضع الأفقي ليظهر التلفون بالكامل بدون قص */
      @media (max-height: 500px) {
        #echo-phone-shell {
          width: min(335px, calc(100vw - 20px));
          height: calc(100dvh - 14px);
          max-height: calc(100vh - 14px);
          border-radius: 18px;
        }
        .ep-status { padding: 5px 12px; font-size: 10px; }
        .ep-screen { padding: 8px 10px; }
        .ep-title-box { margin-bottom: 6px; }
        .ep-title-main { font-size: 13px; }
        .ep-title-sub { font-size: 10px; }
        .ep-grid { grid-template-columns: repeat(3, 1fr); gap: 6px; }
        .ep-app-btn { padding: 8px 4px; border-radius: 11px; font-size: 11px; gap: 3px; }
        .ep-app-btn .ico { font-size: 17px; }
        .ep-nav { padding: 6px 10px; }
        .ep-keypad { gap: 4px; margin-top: 5px; }
        .ep-keypad button { padding: 6px; font-size: 12.5px; }
        .ep-action-btn { padding: 7px; font-size: 12px; }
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
    this.triggerBtn.innerHTML = '📱 التلفون <span class="ep-key-hint">[N]</span>';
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
        <span id="ep-clock">00:00</span>
        <span>SUDAN-NET</span>
        <span class="ep-bars" id="ep-signal">
          <i style="height:4px"></i><i style="height:6px"></i><i style="height:9px"></i><i style="height:11px"></i>
        </span>
      </div>
      <div class="ep-screen" id="ep-screen"></div>
      <div class="ep-nav">
        <button id="ep-btn-home">الرئيسية</button>
        <button id="ep-btn-close">إغلاق <span class="ep-key-hint">[ESC]</span></button>
      </div>
    `;
    document.body.appendChild(this.shell);

    this.screenEl = this.shell.querySelector('#ep-screen');
    this.signalEl = this.shell.querySelector('#ep-signal');
    this.clockEl = this.shell.querySelector('#ep-clock');

    this.shell.querySelector('#ep-btn-home').onclick = () => this.openApp('home');
    this.shell.querySelector('#ep-btn-close').onclick = () => this.toggle(false);

    this.openApp('home');
  }

  _startClock() {
    const tick = () => {
      const d = new Date();
      this.clockEl.textContent = d.toLocaleTimeString('ar-SD', { hour: '2-digit', minute: '2-digit' });
    };
    tick();
    setInterval(tick, 15000);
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
    this.callbacks.onOpenChange?.(this.isOpen);
  }

  pushMessage(sender, text) {
    this.messages.unshift({ sender, time: 'الآن', text });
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

  openApp(app) {
    this.currentApp = app;
    if (app === 'home') {
      this.screenEl.innerHTML = `
        <div class="ep-title-box">
          <div class="ep-title-main">تلفون الأصداء</div>
          <div class="ep-title-sub">الخرطوم • شبكة الطوارئ</div>
        </div>
        <div class="ep-grid">
          <button class="ep-app-btn" data-app="messages"><span class="ico">💬</span>الرسائل (${this.messages.length})</button>
          <button class="ep-app-btn" data-app="rides"><span class="ico">🚗</span>طلب عربية</button>
          <button class="ep-app-btn" data-app="radio"><span class="ico">📻</span>راديو سلمى</button>
          <button class="ep-app-btn" data-app="scanner"><span class="ico">👁️</span>كاشف الأصداء</button>
          <button class="ep-app-btn" data-app="torch"><span class="ico">🔦</span>كشاف: ${this.flashlightOn ? 'شغال' : 'مطفي'}</button>
          <button class="ep-app-btn" data-app="dialer"><span class="ico">📞</span>لوحة الشفرات</button>
        </div>
      `;
      this.screenEl.querySelectorAll('[data-app]').forEach((btn) => {
        btn.onclick = () => {
          const target = btn.dataset.app;
          if (target === 'torch') {
            this.flashlightOn = !this.flashlightOn;
            this.callbacks.onToggleFlashlight?.(this.flashlightOn);
            this.openApp('home');
          } else {
            this.openApp(target);
          }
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
      this.screenEl.innerHTML = `
        <div class="ep-card">
          <b>اطلب مركبة لموقعك الحالي</b>
          <p style="color:#94a3b8;margin:4px 0 6px;">تصلك على أقرب شارع أمامك فوراً.</p>
          <button class="ep-action-btn" data-veh="hilux">🛻 تويوتا هايلوكس 83</button>
          <button class="ep-action-btn" data-veh="raksha">🛺 ركشة سودانية</button>
          <button class="ep-action-btn" data-veh="taxi">🚕 تاكسي كورولا</button>
        </div>
      `;
      this.screenEl.querySelectorAll('[data-veh]').forEach((b) => {
        b.onclick = () => {
          this.callbacks.onSpawnVehicle?.(b.dataset.veh);
          this.toggle(false);
        };
      });
    } else if (app === 'radio') {
      this.screenEl.innerHTML = `
        <div class="ep-card" style="text-align:center;">
          <div style="font-size:24px;">📻</div>
          <div style="font-weight:800;color:#fbbf24;margin:4px 0;">إذاعة الأصداء — د. سلمى</div>
          <div style="font-size:11px;color:#94a3b8;">الحالة: ${this.radioOn ? 'قيد البث' : 'متوقف'}</div>
          <button class="ep-action-btn" id="ep-radio-toggle">${this.radioOn ? 'إيقاف الإذاعة' : 'تشغيل الإذاعة'}</button>
        </div>
      `;
      this.screenEl.querySelector('#ep-radio-toggle').onclick = () => {
        this.radioOn = !this.radioOn;
        this.callbacks.onToggleRadio?.(this.radioOn);
        this.openApp('radio');
      };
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

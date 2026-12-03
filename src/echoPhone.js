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
    if (document.getElementById('echo-phone-styles')) return;
    const style = document.createElement('style');
    style.id = 'echo-phone-styles';
    style.textContent = `
      #echo-phone-trigger {
        position: fixed; bottom: 20px; right: 20px; z-index: 980;
        background: rgba(15, 23, 42, 0.88); color: #f8fafc;
        border: 1px solid rgba(245, 158, 11, 0.6); border-radius: 14px;
        padding: 9px 14px; font-size: 13px; font-weight: 700; cursor: pointer;
        backdrop-filter: blur(8px); direction: rtl; transition: transform 0.15s;
      }
      #echo-phone-trigger:hover { transform: translateY(-2px); border-color: #fbbf24; }
      #echo-phone-shell {
        position: fixed; bottom: 22px; right: 22px; width: 295px; height: 530px;
        background: linear-gradient(160deg, #0b1120 0%, #111827 100%);
        border: 3px solid #334155; border-radius: 30px; z-index: 1100;
        box-shadow: 0 24px 60px rgba(0,0,0,0.72), inset 0 0 0 1px rgba(255,255,255,0.08);
        color: #f8fafc; font-family: system-ui, sans-serif; direction: rtl;
        display: flex; flex-direction: column; overflow: hidden;
        transform: translateY(120%); opacity: 0; pointer-events: none;
        transition: transform 0.28s cubic-bezier(.22,1,.36,1), opacity 0.22s;
      }
      #echo-phone-shell.open { transform: translateY(0); opacity: 1; pointer-events: auto; }
      #echo-phone-shell.glitch { animation: phoneGlitch 0.18s infinite; border-color: #ef4444; }
      @keyframes phoneGlitch {
        0% { transform: translate(0, 0); }
        50% { transform: translate(-2px, 1px); }
        100% { transform: translate(2px, -1px); }
      }
      .ep-status {
        display: flex; justify-content: space-between; align-items: center;
        padding: 10px 16px 6px; font-size: 11px; color: #cbd5e1;
        background: rgba(0,0,0,0.35);
      }
      .ep-bars { display: inline-flex; gap: 2px; align-items: flex-end; height: 11px; }
      .ep-bars i { width: 3px; background: #22c55e; border-radius: 1px; display: block; }
      .ep-bars.danger i { background: #ef4444; }
      .ep-screen { flex: 1; padding: 14px; overflow-y: auto; }
      .ep-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 8px; }
      .ep-app-btn {
        background: rgba(30, 41, 59, 0.85); border: 1px solid rgba(148,163,184,0.2);
        border-radius: 16px; padding: 14px 10px; color: #f8fafc; cursor: pointer;
        display: flex; flex-direction: column; align-items: center; gap: 6px;
        font-size: 13px; font-weight: 600; transition: background 0.15s, border-color 0.15s;
      }
      .ep-app-btn:hover { background: rgba(51, 65, 85, 0.95); border-color: #f59e0b; }
      .ep-app-btn .ico { font-size: 22px; }
      .ep-card {
        background: rgba(30, 41, 59, 0.8); border: 1px solid rgba(148,163,184,0.18);
        border-radius: 12px; padding: 10px 12px; margin-bottom: 9px; font-size: 12.5px;
      }
      .ep-action-btn {
        width: 100%; padding: 10px; border-radius: 10px; border: none; cursor: pointer;
        background: #d97706; color: #fff; font-weight: 700; margin-top: 6px;
      }
      .ep-action-btn:hover { background: #f59e0b; }
      .ep-nav {
        display: flex; justify-content: space-around; padding: 10px;
        background: rgba(2, 6, 23, 0.75); border-top: 1px solid rgba(148,163,184,0.15);
      }
      .ep-nav button {
        background: none; border: none; color: #cbd5e1; cursor: pointer; font-size: 12px; font-weight: 700;
      }
      .ep-nav button:hover { color: #fbbf24; }
      .ep-keypad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
      .ep-keypad button {
        padding: 12px; border-radius: 10px; border: 1px solid #334155;
        background: #1e293b; color: #fff; font-size: 15px; font-weight: 700; cursor: pointer;
      }
      #echo-scanner-overlay {
        position: fixed; inset: 0; pointer-events: none; z-index: 880; display: none;
        background: radial-gradient(circle, rgba(6,182,212,0.06) 35%, rgba(8,47,73,0.52) 100%);
        border: 3px solid rgba(34,211,238,0.45);
      }
    `;
    document.head.appendChild(style);
  }

  _buildUI() {
    // زر الفتح السريع
    this.triggerBtn = document.createElement('button');
    this.triggerBtn.id = 'echo-phone-trigger';
    this.triggerBtn.innerHTML = '📱 التلفون <span style="opacity:.7">[P]</span>';
    this.triggerBtn.onclick = () => this.toggle();
    document.body.appendChild(this.triggerBtn);

    // طبقة كاشف الأصداء
    this.scannerOverlay = document.createElement('div');
    this.scannerOverlay.id = 'echo-scanner-overlay';
    this.scannerOverlay.innerHTML = `
      <div style="position:absolute;top:18px;right:20px;color:#22d3ee;font-family:monospace;font-weight:700;">
        ● ECHO SCANNER ACTIVE — كاشف الأصداء
      </div>
    `;
    document.body.appendChild(this.scannerOverlay);

    // هيكل التلفون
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
        <button id="ep-btn-close">إغلاق [ESC]</button>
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

  toggle(forceState) {
    this.isOpen = typeof forceState === 'boolean' ? forceState : !this.isOpen;
    this.shell.classList.toggle('open', this.isOpen);
    this.triggerBtn.style.display = this.isOpen ? 'none' : 'block';
    this.callbacks.onOpenChange?.(this.isOpen);
  }

  pushMessage(sender, text) {
    this.messages.unshift({ sender, time: 'الآن', text });
    if (this.currentApp === 'messages') this.openApp('messages');
    this.triggerBtn.innerHTML = '📱 رسالة جديدة! <span style="opacity:.7">[P]</span>';
  }

  // استدعها عند اقتراب اللاعب من وحش زعيم أو منطقة خطرة (0 آمن -> 1 خطر شديد)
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
        <div style="text-align:center;margin-bottom:10px;">
          <div style="font-size:15px;font-weight:800;color:#fbbf24;">تلفون الأصداء</div>
          <div style="font-size:11px;color:#94a3b8;">الخرطوم • شبكة الطوارئ</div>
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
      this.triggerBtn.innerHTML = '📱 التلفون <span style="opacity:.7">[P]</span>';
      this.screenEl.innerHTML = this.messages.map((m) => `
        <div class="ep-card">
          <div style="display:flex;justify-content:space-between;color:#fbbf24;font-weight:700;margin-bottom:4px;">
            <span>${m.sender}</span><span style="color:#94a3b8;font-size:11px;">${m.time}</span>
          </div>
          <div style="line-height:1.5;color:#e2e8f0;">${m.text}</div>
        </div>
      `).join('');
    } else if (app === 'rides') {
      this.screenEl.innerHTML = `
        <div class="ep-card">
          <b>اطلب مركبة لموقعك الحالي</b>
          <p style="color:#94a3b8;margin:4px 0 8px;">تصلك على أقرب شارع أمامك فوراً.</p>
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
          <div style="font-size:28px;">📻</div>
          <div style="font-weight:800;color:#fbbf24;margin:6px 0;">إذاعة الأصداء — د. سلمى</div>
          <div style="font-size:12px;color:#94a3b8;">الحالة: ${this.radioOn ? 'قيد البث' : 'متوقف'}</div>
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
          <div style="font-size:28px;">👁️</div>
          <div style="font-weight:800;color:#22d3ee;margin:6px 0;">كاشف الأصداء والآثار</div>
          <p style="font-size:12px;color:#cbd5e1;">يكشف مواقع الآثار الكوشية والخيوط المخفية في الظلام.</p>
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
        <div class="ep-card" style="text-align:center;font-family:monospace;font-size:18px;letter-spacing:2px;" id="ep-dial-display">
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

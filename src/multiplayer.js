import * as THREE from 'three';
import { Peer } from 'peerjs';

// Robust STUN + Free OpenRelay TURN servers so connections succeed even across
// strict mobile carrier NATs (Zain, Sudani, MTN, 4G/5G, and different WiFi networks)!
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:global.stun.twilio.com:3478' },
  {
    urls: 'turn:openrelay.metered.ca:80',
    username: 'openrelayproject',
    credential: 'openrelayproject'
  },
  {
    urls: 'turn:openrelay.metered.ca:443',
    username: 'openrelayproject',
    credential: 'openrelayproject'
  },
  {
    urls: 'turn:openrelay.metered.ca:443?transport=tcp',
    username: 'openrelayproject',
    credential: 'openrelayproject'
  }
];

function makeNameTagTexture(nameText, hpRatio = 1) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 76;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 76);

  // Clean dark tactical pill
  ctx.fillStyle = 'rgba(8, 12, 18, 0.86)';
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(10, 8, 236, 58, 12);
  ctx.fill();
  ctx.stroke();

  // Player Name
  ctx.fillStyle = '#ecfdf5';
  ctx.font = 'bold 24px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nameText || 'شريكك', 128, 30);

  // Teammate HP Bar inside nameplate
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(28, 49, 200, 8);
  ctx.fillStyle = hpRatio > 0.35 ? '#4ade80' : '#ef4444';
  ctx.fillRect(28, 49, Math.max(4, Math.round(200 * Math.max(0, Math.min(1, hpRatio)))), 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CoopManager {
  constructor(scene, textures, handlers) {
    this.scene = scene;
    this.textures = textures;
    this.handlers = handlers;
    this.peer = null;
    this.conn = null;
    this.isOnline = false;
    this.isHost = false;
    this.connected = false;
    this.roomCode = '';

    // Full articulated 3D Teammate Avatar + smooth network interpolation
    this.friendMesh = null;
    this.friendParts = null;
    this.friendFlash = null;
    this.nameSprite = null;
    this.beaconBeam = null;
    this.lastNameRendered = '';
    this.lastHpBucket = -1;

    this.livePos = new THREE.Vector3(8.0, 0, 10.0);
    this.targetPos = new THREE.Vector3(8.0, 0, 10.0);
    this.targetYaw = 0;
    this.friendInVeh = false;
    this.friendCrouch = false;
    this.friendMoving = false;
    this.walkPhase = 0;

    this.friendStats = { name: 'شريكك', hp: 100, maxHp: 100, kills: 0, cash: 0, downed: false, sleeping: false };
    this.lastSend = 0;
    this.voice = null;
    this.remotePeerId = null;
    this.joinTimeout = null;
  }

  _destroyOldPeer() {
    if (this.joinTimeout) { clearTimeout(this.joinTimeout); this.joinTimeout = null; }
    try { if (this.conn) this.conn.close(); } catch (_) {}
    try { if (this.peer) this.peer.destroy(); } catch (_) {}
    this.conn = null;
    this.peer = null;
    this.connected = false;
  }

  _ensureFriendMesh() {
    if (this.friendMesh) return;
    const root = new THREE.Group();

    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.7, metalness: 0.15 });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.58, metalness: 0.3 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x262420, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.75 });
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x2a303c, metalness: 0.85, roughness: 0.28 });

    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.9;
    root.add(bodyPivot);

    // Torso, Vest & Backpack
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.68, 10), jacketMat);
    torso.position.y = 0.34;
    torso.castShadow = true;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.45, 0.33), vestMat);
    chest.position.y = 0.38;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.18), vestMat);
    pack.position.set(0, 0.38, 0.22);
    bodyPivot.add(torso, chest, pack);

    // Head, Hair & Tactical Visor
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 12), skinMat);
    head.position.y = 0.82;
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.196, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.92 })
    );
    hair.position.y = 0.84;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.1), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
    visor.position.set(0, 0.84, -0.14);
    bodyPivot.add(head, hair, visor);

    // Articulated Arms + Rifle
    const armL = new THREE.Group();
    armL.position.set(-0.32, 0.58, 0);
    const aLM = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.54, 8), jacketMat);
    aLM.position.set(0.06, -0.22, -0.14);
    aLM.rotation.x = 0.75;
    armL.add(aLM);
    bodyPivot.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.32, 0.58, 0);
    const aRM = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.54, 8), jacketMat);
    aRM.position.set(-0.04, -0.2, -0.16);
    aRM.rotation.x = 1.05;
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.74), gunMat);
    gun.position.set(-0.04, -0.26, -0.46);
    armR.add(aRM, gun);
    bodyPivot.add(armR);

    // Articulated Legs
    const mkLeg = (xOff) => {
      const hip = new THREE.Group();
      hip.position.set(xOff, 0.9, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.88, 8), pantsMat);
      leg.position.y = -0.44;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.25), vestMat);
      boot.position.set(0, -0.84, -0.04);
      hip.add(leg, boot);
      root.add(hip);
      return hip;
    };
    const legL = mkLeg(-0.14);
    const legR = mkLeg(0.14);

    // Crisp Floating Nameplate + HP Bar above Friend's Head
    const nameMat = new THREE.SpriteMaterial({ map: makeNameTagTexture('شريكك', 1), transparent: true, depthTest: false });
    const nameSprite = new THREE.Sprite(nameMat);
    nameSprite.scale.set(1.75, 0.52, 1);
    nameSprite.position.set(0, 2.38, 0);
    nameSprite.renderOrder = 20;
    root.add(nameSprite);

    // Subtle Green Distance Locator Pillar (helps spot teammate anywhere in Khartoum!)
    const beaconBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.16, 26, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x4ade80, transparent: true, opacity: 0.16,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
      })
    );
    beaconBeam.position.y = 14.5;
    root.add(beaconBeam);

    // Friend's Tactical Flashlight Glow
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.textures.glowGold, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    flash.scale.set(1.9, 1.9, 1);
    flash.position.set(0.26, 1.32, -0.88);
    root.add(flash);

    // Start at valid street coordinates (NOT 0,0,0 inside a wall)
    root.position.copy(this.livePos);
    root.visible = false;
    this.scene.add(root);

    this.friendMesh = root;
    this.friendParts = { bodyPivot, armL, armR, legL, legR };
    this.friendFlash = flash;
    this.nameSprite = nameSprite;
    this.beaconBeam = beaconBeam;
  }

  _refreshNameTag(name, hp, maxHp) {
    if (!this.nameSprite) return;
    const ratio = maxHp > 0 ? hp / maxHp : 1;
    const bucket = Math.round(ratio * 10);
    if (name === this.lastNameRendered && bucket === this.lastHpBucket) return;
    this.lastNameRendered = name;
    this.lastHpBucket = bucket;
    const oldMap = this.nameSprite.material.map;
    this.nameSprite.material.map = makeNameTagTexture(name, ratio);
    this.nameSprite.material.needsUpdate = true;
    if (oldMap) oldMap.dispose();
  }

  _bindConnection(conn, code, onConnectedOnce = null) {
    this.conn = conn;
    this.remotePeerId = conn.peer || null;
    this.roomCode = code;
    this._ensureFriendMesh();

    let handledOpen = false;
    const handleOpen = () => {
      if (handledOpen) return;
      handledOpen = true;
      if (this.joinTimeout) { clearTimeout(this.joinTimeout); this.joinTimeout = null; }
      this.connected = true;
      this.isOnline = true;
      this.friendMesh.visible = true;
      this.handlers.onStatus?.('connected', code);
      if (onConnectedOnce) onConnectedOnce(code);
      if (this.voice && this.voice.micEnabled && this.peer && this.remotePeerId) {
        this.voice.callPeer(this.peer, this.remotePeerId);
      }
    };

    conn.on('open', handleOpen);
    // Guard against PeerJS race where conn.open is already true before listener binds!
    if (conn.open) handleOpen();

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      // Ensure connected flag flips true if data arrives even slightly ahead of open
      if (!this.connected) handleOpen();

      if (msg.t === 'p' && this.friendMesh) {
        const dx = msg.x - this.targetPos.x;
        const dz = msg.z - this.targetPos.z;
        this.friendMoving = Math.hypot(dx, dz) > 0.03;
        this.targetPos.set(msg.x, Math.max(0, (msg.y ?? 1.72) - (msg.cr ? 1.12 : 1.72)), msg.z);
        this.targetYaw = msg.yaw ?? 0;
        this.friendInVeh = !!msg.inVeh;
        this.friendCrouch = !!msg.cr;
        this.friendMesh.visible = !this.friendInVeh;
        this.friendFlash.visible = !!msg.fl;
        this.friendStats.hp = msg.hp ?? 100;
        this.friendStats.maxHp = msg.mhp ?? 100;
        this.friendStats.kills = msg.k ?? 0;
        this.friendStats.cash = msg.c ?? 0;
        this.friendStats.downed = !!msg.dn;
        if (msg.nm) this.friendStats.name = msg.nm;
        this._refreshNameTag(this.friendStats.name, this.friendStats.hp, this.friendStats.maxHp);

        // Snap immediately on first large teleport so friend doesn't slide across whole city
        if (this.livePos.distanceTo(this.targetPos) > 14) {
          this.livePos.copy(this.targetPos);
          this.friendMesh.position.copy(this.livePos);
        }
      } else if (msg.t === 'veh') {
        this.handlers.onVehicleSync?.(msg.id, msg.x, msg.z, msg.ry);
      } else if (msg.t === 'shot') {
        this.handlers.onShot?.(msg.w || 'akm');
      } else if (msg.t === 'chapter') {
        this.handlers.onChapterSync?.(msg.ch, msg.charge || 0, msg.siegeStarted || false);
      } else if (msg.t === 'boss_dmg') {
        this.handlers.onBossDmg?.(msg.dmg);
      } else if (msg.t === 'boss_hp') {
        this.handlers.onBossHp?.(msg.hp, msg.maxHp);
      } else if (msg.t === 'sleep') {
        this.friendStats.sleeping = !!msg.ready;
        this.handlers.onSleepSync?.(!!msg.ready, msg.wakeMorning || false);
      } else if (msg.t === 'fuel') {
        this.handlers.onFuelSync?.(msg.idx);
      } else if (msg.t === 'gate') {
        this.handlers.onGateSync?.(!!msg.open);
      } else if (msg.t === 'time') {
        this.handlers.onTimeSync?.(msg.hours);
      } else if (msg.t === 'victory') {
        this.handlers.onVictory?.();
      }
    });

    conn.on('error', () => {
      this.handlers.onStatus?.('error', code, 'فشل فتح قناة الاتصال — تأكد من الشبكة وحاول مجدداً.');
    });

    conn.on('close', () => {
      this.connected = false;
      if (this.friendMesh) this.friendMesh.visible = false;
      this.handlers.onStatus?.('disconnected', code);
    });
  }

  host(onReady) {
    this._destroyOldPeer();
    const code = String(1000 + Math.floor(Math.random() * 9000));
    this.isHost = true;
    this.isOnline = true;
    this.roomCode = code;
    this.handlers.onStatus?.('connecting', code);

    try {
      this.peer = new Peer(`echoes-krt-v8-${code}`, {
        config: { iceServers: ICE_SERVERS },
        debug: 0
      });
      this.peer.on('open', () => {
        this.handlers.onStatus?.('hosting', code);
        if (onReady) onReady(code);
      });
      this.peer.on('connection', (c) => this._bindConnection(c, code));
      this.peer.on('call', (call) => { if (this.voice) this.voice.answerIncomingCall(call); });
      this.peer.on('error', (err) => {
        const reason = err?.type === 'unavailable-id'
          ? 'الكود مستخدم حالياً — اضغط إنشاء غرفة مجدداً.'
          : 'تعذر الاتصال بخادم الأونلاين — تحقق من الإنترنت.';
        this.handlers.onStatus?.('error', code, reason);
      });
    } catch (_) {
      this.handlers.onStatus?.('error', code, 'تعذر تهيئة اتصال WebRTC في هذا المتصفح.');
    }
  }

  join(code, onConnected) {
    this._destroyOldPeer();
    this.isHost = false;
    this.isOnline = true;
    this.roomCode = code;
    this.handlers.onStatus?.('connecting', code);

    try {
      this.peer = new Peer({
        config: { iceServers: ICE_SERVERS },
        debug: 0
      });

      // 14-second real connection timeout so Guest NEVER silently enters a solo world!
      this.joinTimeout = setTimeout(() => {
        if (!this.connected) {
          this._destroyOldPeer();
          this.handlers.onStatus?.(
            'error',
            code,
            `انتهت مهلة الاتصال بالغرفة ${code} — تأكد أن صديقك داخل الغرفة وأن الشبكة لا تحجب WebRTC.`
          );
        }
      }, 14000);

      this.peer.on('open', () => {
        this.peer.on('call', (call) => { if (this.voice) this.voice.answerIncomingCall(call); });
        this.handlers.onStatus?.('handshaking', code);
        const c = this.peer.connect(`echoes-krt-v8-${code}`, {
          reliable: true,
          serialization: 'json'
        });
        this._bindConnection(c, code, onConnected);
      });

      this.peer.on('error', (err) => {
        if (this.joinTimeout) { clearTimeout(this.joinTimeout); this.joinTimeout = null; }
        const reason = err?.type === 'peer-unavailable'
          ? `لم يتم العثور على الغرفة (${code}) — تأكد من الكود وأن صديقك أنشأ الغرفة أولاً.`
          : 'تعذر الاتصال بالغرفة — تحقق من الإنترنت أو جرّب إنشاء الغرفة من الجهاز الآخر.';
        this.handlers.onStatus?.('error', code, reason);
      });
    } catch (_) {
      this.handlers.onStatus?.('error', code, 'تعذر تهيئة اتصال الأونلاين.');
    }
  }

  update(dt, localPlayerPos) {
    if (!this.connected || !this.friendMesh) return;

    // Smoothly interpolate friend's live position & rotation at 60 FPS!
    const lerpF = Math.min(1, dt * 14);
    this.livePos.lerp(this.targetPos, lerpF);
    this.friendMesh.position.copy(this.livePos);

    let yawDiff = this.targetYaw - this.friendMesh.rotation.y;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.friendMesh.rotation.y += yawDiff * lerpF;

    if (this.friendParts && this.friendMesh.visible) {
      const targetBodyY = this.friendCrouch ? 0.62 : 0.9;
      this.friendParts.bodyPivot.position.y = THREE.MathUtils.lerp(this.friendParts.bodyPivot.position.y, targetBodyY, dt * 12);

      if (this.friendMoving) {
        this.walkPhase += dt * 11;
        const sw = Math.sin(this.walkPhase);
        this.friendParts.legL.rotation.x = sw * 0.6;
        this.friendParts.legR.rotation.x = -sw * 0.6;
      } else {
        this.friendParts.legL.rotation.x = THREE.MathUtils.lerp(this.friendParts.legL.rotation.x, 0, dt * 10);
        this.friendParts.legR.rotation.x = THREE.MathUtils.lerp(this.friendParts.legR.rotation.x, 0, dt * 10);
      }
    }

    // Show subtle green sky locator beam only when friend is more than 16m away
    if (this.beaconBeam && localPlayerPos) {
      const d = Math.hypot(localPlayerPos.x - this.livePos.x, localPlayerPos.z - this.livePos.z);
      this.beaconBeam.visible = d > 16;
    }
  }

  send(payload) {
    if (this.conn && this.conn.open) {
      try { this.conn.send(payload); } catch (_) {}
    }
  }

  sendTransform(elapsed, pos, yaw, flashOn, hp, maxHp, kills, cash, downed, inVeh = false, crouch = false, name = '') {
    if (!this.conn || !this.conn.open || elapsed - this.lastSend < 0.05) return;
    this.lastSend = elapsed;
    this.send({
      t: 'p',
      x: pos.x,
      y: pos.y,
      z: pos.z,
      yaw,
      fl: flashOn,
      hp,
      mhp: maxHp,
      k: kills,
      c: cash,
      dn: downed,
      inVeh,
      cr: crouch,
      nm: name
    });
  }

  sendVehicle(id, x, z, ry) { this.send({ t: 'veh', id, x, z, ry }); }
  sendShot(wpnId) { this.send({ t: 'shot', w: wpnId }); }
  sendChapter(ch, charge = 0, siegeStarted = false) { this.send({ t: 'chapter', ch, charge, siegeStarted }); }
  sendBossDamage(dmg) { this.send({ t: 'boss_dmg', dmg }); }
  sendBossHp(hp, maxHp) { this.send({ t: 'boss_hp', hp, maxHp }); }
  sendSleep(ready, wakeMorning = false) { this.send({ t: 'sleep', ready, wakeMorning }); }
  sendFuel(idx) { this.send({ t: 'fuel', idx }); }
  sendGate(open) { this.send({ t: 'gate', open }); }
  sendTime(hours) { this.send({ t: 'time', hours }); }
  sendVictory() { this.send({ t: 'victory' }); }

  attachVoice(voiceManager) { this.voice = voiceManager; }

  // ALWAYS returns live friend position when connected (even while driving a vehicle!)
  getFriendPos() {
    if (this.connected) return this.livePos;
    return null;
  }
}

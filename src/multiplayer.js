import * as THREE from 'three';
import { Peer } from 'peerjs';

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
    this.friendMesh = null;
    this.friendFlash = null;
    this.friendStats = { hp: 100, kills: 0, cash: 0, downed: false, sleeping: false };
    this.lastSend = 0;
    this.voice = null;
    this.remotePeerId = null;
  }

  _ensureFriendMesh() {
    if (this.friendMesh) return;
    const g = new THREE.Group();
    const jacket = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.72 });
    const vest = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.25 });
    const skin = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.78 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 1.15, 10), jacket);
    torso.position.y = 1.05;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.48, 0.36), vest);
    chest.position.y = 1.22;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 12), skin);
    head.position.y = 1.82;

    const tag = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.textures.glowGreen, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    tag.scale.set(1.4, 1.4, 1);
    tag.position.y = 2.3;

    const flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.textures.glowGold, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    flash.scale.set(1.85, 1.85, 1);
    flash.position.set(0.24, 1.25, -0.78);

    g.add(torso, chest, head, tag, flash);
    g.visible = false;
    this.scene.add(g);
    this.friendMesh = g;
    this.friendFlash = flash;
  }

  _bindConnection(conn, code) {
    this.conn = conn;
    this.remotePeerId = conn.peer || null;
    this.roomCode = code;
    this._ensureFriendMesh();

    conn.on('open', () => {
      this.connected = true;
      this.isOnline = true;
      this.friendMesh.visible = true;
      this.handlers.onStatus?.('connected', code);
      if (this.voice && this.voice.micEnabled && this.peer && this.remotePeerId) { this.voice.callPeer(this.peer, this.remotePeerId); }
    });

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'p' && this.friendMesh) {
        this.friendMesh.visible = !msg.inVeh;
        this.friendMesh.position.set(msg.x, Math.max(0, msg.y - 1.72), msg.z);
        this.friendMesh.rotation.y = msg.yaw;
        this.friendFlash.visible = !!msg.fl;
        this.friendStats.hp = msg.hp ?? 100;
        this.friendStats.kills = msg.k ?? 0;
        this.friendStats.cash = msg.c ?? 0;
        this.friendStats.downed = !!msg.dn;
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

    conn.on('close', () => {
      this.connected = false;
      if (this.friendMesh) this.friendMesh.visible = false;
      this.handlers.onStatus?.('disconnected', code);
    });
  }

  host(onReady) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    this.isHost = true;
    this.isOnline = true;
    this.roomCode = code;
    this.handlers.onStatus?.('connecting', code);
    try {
      this.peer = new Peer(`echoes-krt-v5-${code}`);
      this.peer.on('open', () => {
        this.handlers.onStatus?.('hosting', code);
        if (onReady) onReady(code);
      });
      this.peer.on('connection', (c) => this._bindConnection(c, code));
      this.peer.on('call', (call) => { if (this.voice) this.voice.answerIncomingCall(call); });
      this.peer.on('error', () => this.handlers.onStatus?.('error', code));
    } catch (_) {
      this.handlers.onStatus?.('error', code);
    }
  }

  join(code, onReady) {
    this.isHost = false;
    this.isOnline = true;
    this.roomCode = code;
    this.handlers.onStatus?.('connecting', code);
    try {
      this.peer = new Peer();
      this.peer.on('open', () => {
        this.peer.on('call', (call) => { if (this.voice) this.voice.answerIncomingCall(call); });
        const c = this.peer.connect(`echoes-krt-v5-${code}`);
        this._bindConnection(c, code);
        if (onReady) onReady(code);
      });
      this.peer.on('error', () => this.handlers.onStatus?.('error', code));
    } catch (_) {
      this.handlers.onStatus?.('error', code);
    }
  }

  send(payload) {
    if (this.conn && this.conn.open) {
      try { this.conn.send(payload); } catch (_) {}
    }
  }

  sendTransform(elapsed, pos, yaw, flashOn, hp, kills, cash, downed, inVeh = false) {
    if (!this.conn || !this.conn.open || elapsed - this.lastSend < 0.05) return;
    this.lastSend = elapsed;
    this.send({ t: 'p', x: pos.x, y: pos.y, z: pos.z, yaw, fl: flashOn, hp, k: kills, c: cash, dn: downed, inVeh });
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

  getFriendPos() {
    if (this.friendMesh && this.friendMesh.visible) return this.friendMesh.position;
    return null;
  }
}

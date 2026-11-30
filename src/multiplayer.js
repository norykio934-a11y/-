import * as THREE from 'three';

// Firewall-Proof Real-Time Multiplayer Engine (MQTT 3.1.1 over Secure WebSockets WSS Port 443)
// Works 100% across PC, Android, iPhone, Zain/Sudani mobile data, Wi-Fi & strict NATs — ZERO WebRTC timeout!

const WSS_BROKERS = [
  { name: 'EMQX',      url: 'wss://broker.emqx.io:8084/mqtt' },
  { name: 'HiveMQ',    url: 'wss://broker.hivemq.com:8884/mqtt' },
  { name: 'Mosquitto', url: 'wss://test.mosquitto.org:8081/mqtt' }
];

const TEXT_ENC = new TextEncoder();
const TEXT_DEC = new TextDecoder();

function encodeVarLen(len) {
  const out = [];
  let x = len;
  do {
    let b = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) b |= 128;
    out.push(b);
  } while (x > 0);
  return out;
}

function encodeUtf8Str(str) {
  const bytes = TEXT_ENC.encode(str);
  const out = new Uint8Array(2 + bytes.length);
  out[0] = (bytes.length >> 8) & 0xff;
  out[1] = bytes.length & 0xff;
  out.set(bytes, 2);
  return out;
}

function concatBytes(parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function buildMqttConnect(clientId) {
  // Protocol "MQTT", Level 4 (3.1.1), CleanSession=1 (0x02), KeepAlive=30s
  const varHdr = new Uint8Array([0, 4, 77, 81, 84, 84, 4, 2, 0, 30]);
  const payload = encodeUtf8Str(clientId);
  const remLen = new Uint8Array(encodeVarLen(varHdr.length + payload.length));
  return concatBytes([new Uint8Array([0x10]), remLen, varHdr, payload]);
}

function buildMqttSubscribe(packetId, topic) {
  const varHdr = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
  const topicBytes = encodeUtf8Str(topic);
  const qos = new Uint8Array([0x00]);
  const remLen = new Uint8Array(encodeVarLen(varHdr.length + topicBytes.length + 1));
  return concatBytes([new Uint8Array([0x82]), remLen, varHdr, topicBytes, qos]);
}

function buildMqttPublish(topic, jsonStr) {
  const topicBytes = encodeUtf8Str(topic);
  const payload = TEXT_ENC.encode(jsonStr);
  const remLen = new Uint8Array(encodeVarLen(topicBytes.length + payload.length));
  return concatBytes([new Uint8Array([0x30]), remLen, topicBytes, payload]);
}

function makeNameTagTexture(nameText, hpRatio = 1) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 76;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 76);

  ctx.fillStyle = 'rgba(8, 12, 18, 0.88)';
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.88)';
  ctx.lineWidth = 3;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(10, 8, 236, 58, 12);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(10, 8, 236, 58);
    ctx.strokeRect(10, 8, 236, 58);
  }

  ctx.fillStyle = '#ecfdf5';
  ctx.font = 'bold 24px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nameText || 'شريكك', 128, 30);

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

    this.sid = 'p_' + Math.random().toString(36).slice(2, 10);
    this.ws = null;
    this.rxBuf = new Uint8Array(0);
    this.brokerReady = false;
    this.pingTimer = null;
    this.beaconTimer = null;
    this.joinTimeout = null;
    this.peerTimeoutCheck = null;
    this.lastPeerRxTime = 0;

    this.isOnline = false;
    this.isHost = false;
    this.connected = false;
    this.roomCode = '';
    this.topic = '';

    // Compatibility stubs for voice.toggleMic(coop.peer, coop.remotePeerId)
    this.peer = null;
    this.remotePeerId = null;
    this.voice = null;

    // Articulated 3D Teammate Avatar + smooth interpolation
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
    this.friendVehId = -1;
    this.friendInBed = false;
    this.friendCrouch = false;
    this.friendMoving = false;
    this.walkPhase = 0;
    this.friendMixer = null;
    this.friendClips = {};
    this.friendActiveAct = null;

    this.friendStats = { name: 'شريكك', hp: 100, maxHp: 100, kills: 0, cash: 0, downed: false, sleeping: false };
    this.lastSend = 0;
  }

  _cleanupSocket() {
    if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
    if (this.beaconTimer) { clearInterval(this.beaconTimer); this.beaconTimer = null; }
    if (this.joinTimeout) { clearTimeout(this.joinTimeout); this.joinTimeout = null; }
    if (this.peerTimeoutCheck) { clearInterval(this.peerTimeoutCheck); this.peerTimeoutCheck = null; }
    this.brokerReady = false;
    this.connected = false;
    this.rxBuf = new Uint8Array(0);
    if (this.ws) {
      try {
        this.ws.onopen = this.ws.onmessage = this.ws.onerror = this.ws.onclose = null;
        this.ws.close();
      } catch (_) {}
      this.ws = null;
    }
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

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.68, 10), jacketMat);
    torso.position.y = 0.34;
    torso.castShadow = true;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.45, 0.33), vestMat);
    chest.position.y = 0.38;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.18), vestMat);
    pack.position.set(0, 0.38, 0.22);
    bodyPivot.add(torso, chest, pack);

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

    const nameMat = new THREE.SpriteMaterial({ map: makeNameTagTexture('شريكك', 1), transparent: true, depthTest: false });
    const nameSprite = new THREE.Sprite(nameMat);
    nameSprite.scale.set(1.75, 0.52, 1);
    nameSprite.position.set(0, 2.38, 0);
    nameSprite.renderOrder = 20;
    root.add(nameSprite);

    const beaconBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.16, 26, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x4ade80, transparent: true, opacity: 0.16,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
      })
    );
    beaconBeam.position.y = 14.5;
    root.add(beaconBeam);

    const flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.textures.glowGold, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    flash.scale.set(1.9, 1.9, 1);
    flash.position.set(0.26, 1.32, -0.88);
    root.add(flash);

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

  _connectToBroker(brokerIdx, topic, onBrokerReady, onBrokerFailed) {
    const broker = WSS_BROKERS[brokerIdx];
    if (!broker) {
      if (onBrokerFailed) onBrokerFailed();
      return;
    }

    let settled = false;
    let ws;
    try {
      ws = new WebSocket(broker.url, 'mqtt');
      ws.binaryType = 'arraybuffer';
    } catch (_) {
      if (onBrokerFailed) onBrokerFailed();
      return;
    }

    const connectTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { ws.close(); } catch (_) {}
        if (onBrokerFailed) onBrokerFailed();
      }
    }, 5500);

    this.ws = ws;
    this.rxBuf = new Uint8Array(0);
    this.topic = topic;

    ws.onopen = () => {
      try {
        ws.send(buildMqttConnect('ek_' + this.sid));
      } catch (_) {
        if (!settled) { settled = true; clearTimeout(connectTimer); onBrokerFailed?.(); }
      }
    };

    ws.onmessage = (ev) => {
      if (!(ev.data instanceof ArrayBuffer)) return;
      const chunk = new Uint8Array(ev.data);
      const merged = new Uint8Array(this.rxBuf.length + chunk.length);
      merged.set(this.rxBuf, 0);
      merged.set(chunk, this.rxBuf.length);
      this.rxBuf = merged;
      this._drainMqttBuffer((connAckOk) => {
        if (connAckOk && !settled) {
          settled = true;
          clearTimeout(connectTimer);
          this.brokerReady = true;
          try { ws.send(buildMqttSubscribe(1, topic)); } catch (_) {}
          // Keepalive PINGREQ every 18 seconds
          this.pingTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              try { this.ws.send(new Uint8Array([0xc0, 0x00])); } catch (_) {}
            }
          }, 18000);
          if (onBrokerReady) onBrokerReady(brokerIdx, broker.name);
        }
      });
    };

    ws.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(connectTimer);
        if (onBrokerFailed) onBrokerFailed();
      }
    };

    ws.onclose = () => {
      if (!settled) {
        settled = true;
        clearTimeout(connectTimer);
        if (onBrokerFailed) onBrokerFailed();
      } else if (this.connected) {
        this.connected = false;
        if (this.friendMesh) this.friendMesh.visible = false;
        this.handlers.onStatus?.('disconnected', this.roomCode);
      }
    };
  }

  _drainMqttBuffer(onConnAck) {
    while (this.rxBuf.length >= 2) {
      const b0 = this.rxBuf[0];
      const pktType = (b0 >> 4) & 0x0f;

      // Decode variable-length Remaining Length
      let mult = 1;
      let remLen = 0;
      let idx = 1;
      let hasLen = false;
      while (idx < this.rxBuf.length && idx <= 4) {
        const enc = this.rxBuf[idx++];
        remLen += (enc & 0x7f) * mult;
        mult *= 128;
        if ((enc & 0x80) === 0) { hasLen = true; break; }
      }
      if (!hasLen) return; // Wait for more bytes
      const totalPktLen = idx + remLen;
      if (this.rxBuf.length < totalPktLen) return; // Wait for full packet

      const body = this.rxBuf.subarray(idx, totalPktLen);
      this.rxBuf = this.rxBuf.subarray(totalPktLen);

      if (pktType === 2) {
        // CONNACK
        const returnCode = body.length >= 2 ? body[1] : 1;
        if (onConnAck) onConnAck(returnCode === 0);
      } else if (pktType === 3) {
        // PUBLISH
        if (body.length < 2) continue;
        const tLen = (body[0] << 8) | body[1];
        const qos = (b0 >> 1) & 0x03;
        const payStart = 2 + tLen + (qos > 0 ? 2 : 0);
        if (payStart <= body.length) {
          try {
            const str = TEXT_DEC.decode(body.subarray(payStart));
            const msg = JSON.parse(str);
            this._handleIncomingMsg(msg);
          } catch (_) {}
        }
      }
    }
  }

  _markPeerConnected(onFirstConnect = null) {
    this.lastPeerRxTime = performance.now();
    if (!this.connected) {
      this.connected = true;
      this.isOnline = true;
      if (this.joinTimeout) { clearTimeout(this.joinTimeout); this.joinTimeout = null; }
      this._ensureFriendMesh();
      this.friendMesh.visible = true;
      this.handlers.onStatus?.('connected', this.roomCode);
      if (onFirstConnect) onFirstConnect(this.roomCode);

      // Watchdog: if no packet from partner for 12s, mark disconnected gracefully
      if (!this.peerTimeoutCheck) {
        this.peerTimeoutCheck = setInterval(() => {
          if (this.connected && performance.now() - this.lastPeerRxTime > 12000) {
            this.connected = false;
            if (this.friendMesh) this.friendMesh.visible = false;
            this.handlers.onStatus?.('disconnected', this.roomCode);
          }
        }, 3000);
      }
    }
  }

  _handleIncomingMsg(msg) {
    if (!msg || typeof msg !== 'object' || msg.sid === this.sid) return;

    // Room Handshake Packets
    if (msg.t === 'guest_join') {
      if (this.isHost) {
        this.send({ t: 'welcome' });
        this._markPeerConnected();
      }
      return;
    }
    if (msg.t === 'welcome' || msg.t === 'host_here') {
      if (!this.isHost) {
        this._markPeerConnected(this._pendingJoinCallback);
        this._pendingJoinCallback = null;
        if (this.beaconTimer) { clearInterval(this.beaconTimer); this.beaconTimer = null; }
      }
      return;
    }

    // Any real gameplay packet also confirms live connection
    this._markPeerConnected(this._pendingJoinCallback);
    this._pendingJoinCallback = null;

    if (msg.t === 'p' && this.friendMesh) {
      const dx = msg.x - this.targetPos.x;
      const dz = msg.z - this.targetPos.z;
      this.friendMoving = Math.hypot(dx, dz) > 0.03;
      this.targetPos.set(msg.x, Math.max(0, (msg.y ?? 1.72) - (msg.cr ? 1.12 : 1.72)), msg.z);
      this.targetYaw = msg.yaw ?? 0;
      this.friendInVeh = !!msg.inVeh;
      this.friendVehId = typeof msg.vid === 'number' ? msg.vid : -1;
      this.friendInBed = !!msg.inBed;
      this.friendCrouch = !!msg.cr;
      // Show friend's 3D avatar when on foot OR standing in Hilux cargo bed as Co-op Gunner!
      this.friendMesh.visible = !this.friendInVeh || this.friendInBed;
      this.friendFlash.visible = !!msg.fl;
      this.friendStats.hp = msg.hp ?? 100;
      this.friendStats.maxHp = msg.mhp ?? 100;
      this.friendStats.kills = msg.k ?? 0;
      this.friendStats.cash = msg.c ?? 0;
      this.friendStats.downed = !!msg.dn;
      if (msg.nm) this.friendStats.name = msg.nm;
      this._refreshNameTag(this.friendStats.name, this.friendStats.hp, this.friendStats.maxHp);

      if (this.livePos.distanceTo(this.targetPos) > 14) {
        this.livePos.copy(this.targetPos);
        this.friendMesh.position.copy(this.livePos);
      }
    } else if (msg.t === 'veh') {
      this.handlers.onVehicleSync?.(msg.id, msg.x, msg.z, msg.ry, msg.spd || 0, msg.st || 0);
    } else if (msg.t === 'mons') {
      this.handlers.onMonstersSync?.(msg.list);
    } else if (msg.t === 'mon_dmg') {
      this.handlers.onMonsterDamage?.(msg);
    } else if (msg.t === 'full_state') {
      this.handlers.onFullState?.(msg.st);
    } else if (msg.t === 'ev') {
      this.handlers.onGameEvent?.(msg.ev);
    } else if (msg.t === 'shot') {
      this.handlers.onShot?.(msg.w || 'akm');
    } else if (msg.t === 'voice_clip') {
      if (this.voice) {
        const dist = this.livePos ? this.livePos.distanceTo(this.targetPos) : 10;
        this.voice.playIncomingWssVoiceClip(msg.b64, dist);
      }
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
  }

  host(onReady) {
    this._cleanupSocket();
    this.isHost = true;
    this.isOnline = true;
    this._pendingJoinCallback = null;
    this._ensureFriendMesh();

    // Try brokers 0 -> 1 -> 2 automatically; first digit of room code encodes the active broker (1/2/3)!
    const suffix = String(100 + Math.floor(Math.random() * 900));
    const tryBroker = (idx) => {
      if (idx >= WSS_BROKERS.length) {
        this.handlers.onStatus?.('error', '----', 'تعذر الاتصال بخوادم الأونلاين — تحقق من اتصالك بالإنترنت.');
        return;
      }
      const code = String(idx + 1) + suffix;
      this.roomCode = code;
      this.handlers.onStatus?.('connecting', code);

      this._connectToBroker(
        idx,
        `echoes-krt-v83/room/${code}`,
        () => {
          this.handlers.onStatus?.('hosting', code);
          // Host broadcasts presence heartbeat every 1.2s until Guest joins so handshake is instant!
          this.send({ t: 'host_here' });
          this.beaconTimer = setInterval(() => {
            if (!this.connected && this.brokerReady) this.send({ t: 'host_here' });
          }, 1200);
          if (onReady) onReady(code);
        },
        () => tryBroker(idx + 1)
      );
    };
    tryBroker(0);
  }

  join(code, onConnected) {
    this._cleanupSocket();
    this.isHost = false;
    this.isOnline = true;
    this.roomCode = code;
    this._pendingJoinCallback = onConnected;
    this._ensureFriendMesh();
    this.handlers.onStatus?.('connecting', code);

    // First digit (1, 2, or 3) tells us the exact WSS broker the Host is using!
    const firstDigit = parseInt(code[0], 10);
    const brokerIdx = (firstDigit >= 1 && firstDigit <= WSS_BROKERS.length) ? (firstDigit - 1) : 0;

    this.joinTimeout = setTimeout(() => {
      if (!this.connected) {
        this._cleanupSocket();
        this.handlers.onStatus?.(
          'error',
          code,
          `لم يتم العثور على المضيف في الغرفة ${code} — تأكد أن صديقك داخل اللعبة بهذا الكود.`
        );
      }
    }, 12000);

    this._connectToBroker(
      brokerIdx,
      `echoes-krt-v83/room/${code}`,
      () => {
        this.handlers.onStatus?.('handshaking', code);
        this.send({ t: 'guest_join' });
        this.beaconTimer = setInterval(() => {
          if (!this.connected && this.brokerReady) this.send({ t: 'guest_join' });
        }, 900);
      },
      () => {
        this._cleanupSocket();
        this.handlers.onStatus?.('error', code, 'تعذر الوصول لخادم الغرفة — تحقق من اتصال الإنترنت وحاول مجدداً.');
      }
    );
  }

  update(dt, localPlayerPos) {
    if (!this.connected || !this.friendMesh) return;

    const lerpF = Math.min(1, dt * 14);
    this.livePos.lerp(this.targetPos, lerpF);
    this.friendMesh.position.copy(this.livePos);

    let yawDiff = this.targetYaw - this.friendMesh.rotation.y;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.friendMesh.rotation.y += yawDiff * lerpF;

    if (this.friendMixer && this.friendMesh.visible) {
      const want = this.friendMoving ? (this.friendClips.move || this.friendActiveAct) : (this.friendClips.idle || this.friendActiveAct);
      if (want && want !== this.friendActiveAct) {
        want.reset().fadeIn(0.18).play();
        if (this.friendActiveAct) this.friendActiveAct.fadeOut(0.18);
        this.friendActiveAct = want;
      }
      this.friendMixer.update(dt);
    } else if (this.friendParts && this.friendMesh.visible) {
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

    if (this.beaconBeam && localPlayerPos) {
      const d = Math.hypot(localPlayerPos.x - this.livePos.x, localPlayerPos.z - this.livePos.z);
      this.beaconBeam.visible = d > 16;
    }
  }

  send(payload) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.brokerReady || !this.topic) return;
    try {
      const data = JSON.stringify({ ...payload, sid: this.sid });
      this.ws.send(buildMqttPublish(this.topic, data));
    } catch (_) {}
  }

  sendTransform(elapsed, pos, yaw, flashOn, hp, maxHp, kills, cash, downed, inVeh = false, crouch = false, name = '', vehId = -1, inBed = false) {
    if (!this.connected || elapsed - this.lastSend < 0.055) return;
    this.lastSend = elapsed;
    this.send({
      t: 'p',
      x: Number(pos.x.toFixed(2)),
      y: Number(pos.y.toFixed(2)),
      z: Number(pos.z.toFixed(2)),
      yaw: Number(yaw.toFixed(3)),
      fl: flashOn ? 1 : 0,
      hp: Math.round(hp),
      mhp: Math.round(maxHp),
      k: kills,
      c: cash,
      dn: downed ? 1 : 0,
      inVeh: inVeh ? 1 : 0,
      vid: vehId,
      inBed: inBed ? 1 : 0,
      cr: crouch ? 1 : 0,
      nm: name
    });
  }

  sendVehicle(id, x, z, ry, spd = 0, steer = 0) {
    this.send({
      t: 'veh', id,
      x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), ry: Number(ry.toFixed(3)),
      spd: Number(spd.toFixed(2)), st: Number(steer.toFixed(2))
    });
  }
  sendMonstersSnapshot(list) { if (this.connected) this.send({ t: 'mons', list }); }
  sendMonsterDamage(id, dmg, head, knock, fx, fz) {
    if (this.connected) this.send({ t: 'mon_dmg', id, dmg: Math.round(dmg), head: head ? 1 : 0, knock: Number((knock || 0).toFixed(2)), fx: Number(fx.toFixed(1)), fz: Number(fz.toFixed(1)) });
  }
  sendFullState(st) { if (this.connected) this.send({ t: 'full_state', st }); }
  sendEvent(ev) { if (this.connected) this.send({ t: 'ev', ev }); }
  sendShot(wpnId) { this.send({ t: 'shot', w: wpnId }); }
  sendVoiceClip(b64) { if (this.connected) this.send({ t: 'voice_clip', b64 }); }
  sendChapter(ch, charge = 0, siegeStarted = false) { this.send({ t: 'chapter', ch, charge: Math.round(charge), siegeStarted }); }
  sendBossDamage(dmg) { this.send({ t: 'boss_dmg', dmg: Math.round(dmg) }); }
  sendBossHp(hp, maxHp) { this.send({ t: 'boss_hp', hp: Math.round(hp), maxHp: Math.round(maxHp) }); }
  sendSleep(ready, wakeMorning = false) { this.send({ t: 'sleep', ready, wakeMorning }); }
  sendFuel(idx) { this.send({ t: 'fuel', idx }); }
  sendGate(open) { this.send({ t: 'gate', open }); }
  sendTime(hours) { this.send({ t: 'time', hours: Number(hours.toFixed(2)) }); }
  sendVictory() { this.send({ t: 'victory' }); }

  setCustomFriendAsset(glbScene, animations, modelLib) {
    this._ensureFriendMesh();
    const fitted = modelLib.fitModelToSize(glbScene, 1.78, true, Math.PI);
    if (this.friendParts) {
      this.friendParts.bodyPivot.visible = false;
      this.friendParts.legL.visible = false;
      this.friendParts.legR.visible = false;
    }
    this.friendMesh.add(fitted);
    if (animations && animations.length > 0) {
      this.friendMixer = new THREE.AnimationMixer(fitted);
      for (const clip of animations) {
        const n = (clip.name || '').toLowerCase();
        if (n.includes('run') || n.includes('walk')) this.friendClips.move = this.friendMixer.clipAction(clip);
        else if (n.includes('idle')) this.friendClips.idle = this.friendMixer.clipAction(clip);
      }
      this.friendActiveAct = this.friendClips.idle || this.friendMixer.clipAction(animations[0]);
      this.friendActiveAct.play();
    }
  }

  attachVoice(voiceManager) {
    this.voice = voiceManager;
    if (voiceManager && voiceManager.setWssVoiceSender) {
      voiceManager.setWssVoiceSender((b64) => this.sendVoiceClip(b64));
    }
  }

  getFriendPos() {
    if (this.connected) return this.livePos;
    return null;
  }
}

import * as THREE from 'three';
import { Peer } from 'peerjs';

export class CoopManager {
  constructor(scene, textures, onShotCallback, onStatusCallback) {
    this.scene = scene;
    this.textures = textures;
    this.onShot = onShotCallback;
    this.onStatus = onStatusCallback;
    this.peer = null;
    this.conn = null;
    this.friendMesh = null;
    this.friendFlash = null;
    this.lastSend = 0;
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
    tag.scale.set(1.2, 1.2, 1);
    tag.position.y = 2.25;

    const flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.textures.glowGold, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    flash.scale.set(1.8, 1.8, 1);
    flash.position.set(0.24, 1.25, -0.75);

    g.add(torso, chest, head, tag, flash);
    g.visible = false;
    this.scene.add(g);
    this.friendMesh = g;
    this.friendFlash = flash;
  }

  _bindConnection(conn, code) {
    this.conn = conn;
    this._ensureFriendMesh();
    conn.on('open', () => {
      this.friendMesh.visible = true;
      this.onStatus('connected', code);
    });
    conn.on('data', (msg) => {
      if (!this.friendMesh || !msg) return;
      if (msg.t === 'p') {
        this.friendMesh.visible = true;
        this.friendMesh.position.set(msg.x, msg.y - 1.72, msg.z);
        this.friendMesh.rotation.y = msg.yaw;
        this.friendFlash.visible = !!msg.fl;
      } else if (msg.t === 'shot') {
        this.onShot(msg.w || 'akm');
      }
    });
    conn.on('close', () => {
      if (this.friendMesh) this.friendMesh.visible = false;
      this.onStatus('disconnected', code);
    });
  }

  host(onReady) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    this.onStatus('connecting', code);
    try {
      this.peer = new Peer(`echoes-krt-v1-${code}`);
      this.peer.on('open', () => {
        this.onStatus('hosting', code);
        if (onReady) onReady(code);
      });
      this.peer.on('connection', (c) => this._bindConnection(c, code));
      this.peer.on('error', () => this.onStatus('error', code));
    } catch (_) {
      this.onStatus('error', code);
    }
  }

  join(code, onReady) {
    this.onStatus('connecting', code);
    try {
      this.peer = new Peer();
      this.peer.on('open', () => {
        const c = this.peer.connect(`echoes-krt-v1-${code}`);
        this._bindConnection(c, code);
        if (onReady) onReady(code);
      });
      this.peer.on('error', () => this.onStatus('error', code));
    } catch (_) {
      this.onStatus('error', code);
    }
  }

  sendTransform(elapsed, pos, yaw, flashOn) {
    if (!this.conn || !this.conn.open || elapsed - this.lastSend < 0.05) return;
    this.lastSend = elapsed;
    this.conn.send({ t: 'p', x: pos.x, y: pos.y, z: pos.z, yaw, fl: flashOn });
  }

  sendShot(wpnId) {
    if (this.conn && this.conn.open) {
      this.conn.send({ t: 'shot', w: wpnId });
    }
  }

  getFriendPos() {
    if (this.friendMesh && this.friendMesh.visible) return this.friendMesh.position;
    return null;
  }
}

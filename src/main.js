import './style.css';
import * as THREE from 'three';
import { AudioManager } from './audio.js';
import { PhysicsWorld } from './physics.js';
import {
  loadAllTextures,
  applyKhartoumEnvironment,
  addGlowSprite,
  buildKhartoumWorld,
  updateWorldAmbience
} from './world.js';
import { createWeaponsCatalog, buildWeaponRig } from './weapons.js';
import { MonsterManager } from './monsters.js';
import { CoopManager } from './multiplayer.js';

// ==================== PWA SERVICE WORKER & INSTALL ICON ====================
let deferredInstallPrompt = null;
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const btn = document.getElementById('btn-install');
  if (btn) btn.textContent = '📲 تثبيت أيقونة اللعبة الآن (بنقرة واحدة)';
});

document.getElementById('btn-install').addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    try { await deferredInstallPrompt.userChoice; } catch (_) {}
    deferredInstallPrompt = null;
  } else {
    document.getElementById('install-modal').style.display = 'flex';
  }
});
document.getElementById('close-install-modal').addEventListener('click', () => {
  document.getElementById('install-modal').style.display = 'none';
});
document.getElementById('dismiss-rot-btn').addEventListener('click', () => {
  document.body.classList.add('hide-rot-bar');
});

// ==================== CAREER PERSISTENCE ====================
const STORAGE_KEY = 'echoes_khartoum_career_v1';
function loadCareer() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { bestCp: 0, totalKills: 0, wins: 0 };
  } catch (_) {
    return { bestCp: 0, totalKills: 0, wins: 0 };
  }
}
function saveCareer(cp, kills, won) {
  const c = loadCareer();
  c.bestCp = Math.max(c.bestCp, cp);
  c.totalKills += kills;
  if (won) c.wins += 1;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch (_) {}
  updateCareerBanner(c);
}
function updateCareerBanner(c) {
  const el = document.getElementById('career-strip');
  if (el) el.textContent = `🏆 أعلى رصيد: ${c.bestCp} CP • إجمالي الوحوش: ${c.totalKills} • انتصارات: ${c.wins}`;
}
updateCareerBanner(loadCareer());

// ==================== RENDERER, SCENE & LIGHTING ====================
const canvas = document.getElementById('game-canvas');
const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isTouch,
  powerPreference: 'high-performance',
  stencil: false
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.15 : 1.45));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040712);
scene.fog = new THREE.FogExp2(0x060a16, 0.016);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 420);
camera.rotation.order = 'YXZ';
scene.add(camera);

// Bake Khartoum Night Golden-Rift PMREM reflections
applyKhartoumEnvironment(renderer, scene);

// Balanced High-Contrast Lighting (3 permanent lights + 1 transient combat light)
scene.add(new THREE.HemisphereLight(0x3a5282, 0x1d160e, 1.05));
const riftDir = new THREE.DirectionalLight(0xffb857, 1.35);
riftDir.position.set(-46, 78, -185);
scene.add(riftDir);

// Tactical Weapon-Mounted Flashlight (Optional Soft Shadows in Ultra mode)
const flashlight = new THREE.SpotLight(0xfff2d8, 68, 56, Math.PI / 4.0, 0.55, 1.35);
flashlight.position.set(0.2, -0.14, -0.2);
flashlight.castShadow = false;
flashlight.shadow.mapSize.set(1024, 1024);
flashlight.shadow.camera.near = 0.5;
flashlight.shadow.camera.far = 52;
flashlight.shadow.bias = -0.0006;
const fTgt = new THREE.Object3D();
fTgt.position.set(0, -0.05, -16);
camera.add(flashlight, fTgt);
flashlight.target = fTgt;

const fxLight = new THREE.PointLight(0xffb84d, 0, 24, 1.4);
scene.add(fxLight);

// ==================== SYSTEMS INITIALIZATION ====================
const audio = new AudioManager();
const textures = loadAllTextures();
const physics = new PhysicsWorld(scene, textures.glowRed);
const worldRefs = buildKhartoumWorld(scene, physics, textures);
const monsters = new MonsterManager(scene, physics, textures, audio);
const weapons = createWeaponsCatalog();
const wpnOrder = ['akm', 'shotgun', 'sniper'];
let currentWpn = weapons.akm;
const { rig: weaponRig, meshes: wpnMeshes } = buildWeaponRig(camera, textures);

// ==================== PICKUPS ====================
const pickups = [worldRefs.beacon];
function spawnPickup(type, pos) {
  const g = new THREE.Group();
  g.position.copy(pos);
  let label = '';
  if (type === 'cell') {
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.54, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.4, metalness: 0.5, roughness: 0.2 })
    );
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.028, 8, 20), new THREE.MeshBasicMaterial({ color: 0xbae6fd }));
    g.add(core, ring);
    addGlowSprite(g, textures.glowCyan, 3.2, 0, 0, 0);
    label = 'التقاط خلية طاقة (+150 CP) ⚡';
  } else if (type === 'ammo') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.28, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x4d5d2b, roughness: 0.7, metalness: 0.25 })
    );
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.06, 0.33), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    g.add(box, stripe);
    addGlowSprite(g, textures.glowGold, 2.2, 0, 0.1, 0);
    label = 'صندوق ذخيرة 🔫';
  } else if (type === 'med') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.24, 0.38),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 })
    );
    const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.07), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.22), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    g.add(box, cross1, cross2);
    addGlowSprite(g, textures.glowGreen, 2.2, 0, 0.1, 0);
    label = 'حقيبة إسعاف ➕';
  }
  scene.add(g);
  pickups.push({ type, mesh: g, pos: pos.clone(), label, collected: false });
}

function initWorldItemsAndMonsters() {
  // 3 Energy Cells: Nile St, Souq Al-Arabi, North Checkpoint
  spawnPickup('cell', new THREE.Vector3(6.2, 0.85, -28));
  spawnPickup('cell', new THREE.Vector3(36, 0.85, -84));
  spawnPickup('cell', new THREE.Vector3(5.8, 0.85, -134));
  // Supplies
  spawnPickup('ammo', new THREE.Vector3(-6, 0.42, -18));
  spawnPickup('ammo', new THREE.Vector3(24, 0.42, -62));
  spawnPickup('ammo', new THREE.Vector3(-5, 0.42, -104));
  spawnPickup('med', new THREE.Vector3(28, 0.42, -106));
  spawnPickup('med', new THREE.Vector3(-6, 0.42, -142));

  // Initial Khartoum Monster Patrols
  monsters.spawn('stalker', -2.5, -36);
  monsters.spawn('stalker', 5.2, -58);
  monsters.spawn('mimic', 24, -76);
  monsters.spawn('stalker', 35, -96);
  monsters.spawn('mimic', -3.5, -118);
  monsters.spawn('stalker', 4.5, -138);
}

// ==================== GAME STATE ====================
let running = false;
let shopOpen = false;
let lastScoped = false;

const state = {
  pos: new THREE.Vector3(0, 1.72, 12),
  velY: 0,
  onGround: true,
  eyeH: 1.72,
  crouch: false,
  yaw: 0,
  pitch: 0,
  hp: 100,
  maxHp: 100,
  armor: 50,
  maxArmor: 100,
  cash: 150,
  dmgMult: 1.0,
  dmgLevel: 1,
  nades: 2,
  meds: 2,
  cells: 0,
  kills: 0,
  reloading: false,
  reloadTimer: 0,
  fireCd: 0,
  dashCd: 0,
  dashVel: new THREE.Vector3(),
  ads: false,
  flashOn: true,
  bob: 0,
  recoil: 0,
  swayX: 0,
  swayY: 0,
  shake: 0,
  bossActive: false
};

const keys = {};
let mouseDown = false;
let touchFiring = false;
const joy = { x: 0, y: 0 };

// ==================== ONLINE CO-OP (BUNDLED PEERJS) ====================
const coop = new CoopManager(
  scene,
  textures,
  (wpnId) => audio.play(wpnId, { volume: 0.45 }),
  (status, code) => {
    const msg = document.getElementById('coop-msg');
    const tag = document.getElementById('room-tag');
    if (status === 'connecting') msg.textContent = `جاري الاتصال بالغرفة ${code}...`;
    else if (status === 'hosting') {
      tag.style.display = 'inline';
      tag.textContent = `🌐 ${code}`;
      showSub('🌐 غرفة أونلاين مفتوحة', `أرسل الكود (${code}) لصديقك ليدخل معك نفس شارع الخرطوم مباشرة!`, 6500);
    } else if (status === 'connected') {
      tag.style.display = 'inline';
      tag.textContent = `🌐 ${code}`;
      showSub('🌐 انضم صديقك!', 'فريق الخرطوم اكتمل — يمكنك رؤية صديقك وكشافه وموقعه على الرادار!');
    } else if (status === 'disconnected') {
      showSub('🌐 تنبيه', 'انفصل صديقك عن الغرفة.', 3200);
    } else if (status === 'error') {
      msg.textContent = 'تعذر الاتصال بالغرفة — تأكد من الكود أو العب فردياً.';
    }
  }
);

// ==================== UI HELPERS ====================
function updateHUD() {
  document.getElementById('cash-val').textContent = state.cash;
  document.getElementById('c-cells').textContent = `${state.cells}/3`;
  document.getElementById('c-kills').textContent = state.kills;
  document.getElementById('c-nades').textContent = state.nades;
  document.getElementById('c-meds').textContent = state.meds;
  document.getElementById('hp-bar').style.width = `${(state.hp / state.maxHp) * 100}%`;
  document.getElementById('arm-bar').style.width = `${(state.armor / state.maxArmor) * 100}%`;
  document.getElementById('ammo-txt').textContent = `${currentWpn.mag} / ${currentWpn.reserve}`;
  if (!state.reloading) document.getElementById('wpn-name').textContent = currentWpn.name;
}

let toastTimer = null;
function showToast(txt, col = '#fde047') {
  const el = document.getElementById('combat-toast');
  el.textContent = txt;
  el.style.color = col;
  el.style.opacity = '1';
  el.style.transform = 'translate(-50%, -8px)';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translate(-50%, 0)';
  }, 980);
}

function flashScreen(rgba) {
  const el = document.getElementById('fx-overlay');
  el.style.background = `radial-gradient(circle, transparent 40%, ${rgba} 100%)`;
  el.style.opacity = '1';
  setTimeout(() => { el.style.opacity = '0'; }, 165);
}

function showHitmarker(crit) {
  const hm = document.getElementById('hitmarker');
  hm.classList.toggle('crit', !!crit);
  hm.classList.add('show');
  setTimeout(() => hm.classList.remove('show'), 110);
}

let subTimer = null;
function showSub(speaker, text, dur = 4800) {
  const box = document.getElementById('subtitle-box');
  document.getElementById('sub-sp').textContent = speaker;
  document.getElementById('sub-tx').textContent = text;
  box.style.opacity = '1';
  clearTimeout(subTimer);
  subTimer = setTimeout(() => { box.style.opacity = '0'; }, dur);
}

function addCash(amount, reason = '') {
  state.cash += amount;
  updateHUD();
  if (reason) showToast(`${reason}  +${amount} CP 💰`, '#fde047');
}

// ==================== WEAPON ACTIONS & COMBAT ====================
const raycaster = new THREE.Raycaster();

function selectWeapon(id) {
  if (!weapons[id] || !weapons[id].owned) return;
  currentWpn = weapons[id];
  state.reloading = false;
  for (const k of wpnOrder) wpnMeshes[k].visible = (k === id);
  audio.playClick();
  updateHUD();
}

function cycleWeapon() {
  const owned = wpnOrder.filter((k) => weapons[k].owned);
  if (owned.length <= 1) return;
  selectWeapon(owned[(owned.indexOf(currentWpn.id) + 1) % owned.length]);
  showToast(`🔫 ${currentWpn.name}`, '#ffcf6e');
}

function startReload() {
  if (state.reloading || currentWpn.mag === currentWpn.magSize || currentWpn.reserve <= 0) return;
  state.reloading = true;
  state.reloadTimer = 1.22;
  state.ads = false;
  audio.play('reload', { volume: 0.85, pitchVar: 0.02 });
  document.getElementById('wpn-name').textContent = 'جاري التعمير...';
}

function useMedkit() {
  if (state.meds <= 0 || state.hp >= state.maxHp) return;
  state.meds--;
  state.hp = Math.min(state.maxHp, state.hp + 55);
  audio.play('cash', { volume: 0.7 });
  flashScreen('rgba(34, 197, 94, 0.45)');
  showToast('➕ إسعاف (+55 صحة)', '#4ade80');
  updateHUD();
}

function triggerJump() {
  if (!state.onGround) return;
  state.velY = 6.4;
  state.onGround = false;
  state.crouch = false;
  audio.playFootstep(true, false);
}

function triggerDash() {
  if (state.dashCd > 0) return;
  state.dashCd = 1.2;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0;
  dir.normalize();
  state.dashVel.copy(dir).multiplyScalar(18);
  audio.play('dash', { volume: 0.75 });
}

function throwGrenade() {
  if (!running || shopOpen || state.nades <= 0) return;
  state.nades--;
  updateHUD();
  audio.play('dash', { volume: 0.65 });

  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const origin = state.pos.clone().addScaledVector(dir, 0.65);

  physics.spawnGrenade(origin, dir, (blastPos) => {
    audio.play('explosion', { volume: 1.0, pitchVar: 0.05 });
    state.shake = 0.11;
    fxLight.color.setHex(0xff5a00);
    fxLight.position.copy(blastPos).add(new THREE.Vector3(0, 1.2, 0));
    fxLight.intensity = 65;
    setTimeout(() => { fxLight.intensity = 0; }, 170);
    physics.spawnBurst(blastPos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xff6b00, 22, 11);

    for (const m of monsters.monsters) {
      if (m.dead) continue;
      const d = m.mesh.position.distanceTo(blastPos);
      if (d < 9.5) {
        const res = monsters.damage(
          m,
          210 * (1 - d / 11),
          false,
          m.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)),
          blastPos,
          1.4
        );
        handleMonsterDamageUI(m, res.killed, false);
      }
    }
  });
}

function handleMonsterDamageUI(monster, killed, isHead) {
  if (monster.kind === 'boss') {
    document.getElementById('boss-fill').style.width = `${Math.max(0, (monster.hp / monster.maxHp) * 100)}%`;
  }
  if (!killed) return;

  state.kills++;
  const bonus = isHead ? 40 : 0;
  audio.play('cash', { volume: 0.72 });
  addCash(monster.cashReward + bonus, isHead ? '💀 إصابة رأس قاتلة!' : '👹 سقط الوحش!');

  if (monster.kind !== 'boss' && Math.random() < 0.52) {
    spawnPickup(Math.random() < 0.72 ? 'ammo' : 'med', new THREE.Vector3(monster.mesh.position.x, 0.42, monster.mesh.position.z));
  }
  if (monster.kind === 'boss') {
    document.getElementById('boss-wrap').style.display = 'none';
    setTimeout(() => triggerEnd(true), 900);
  }
}

function fireWeapon() {
  if (!running || shopOpen || state.reloading || state.fireCd > 0) return;
  if (currentWpn.mag <= 0) {
    audio.playClick();
    startReload();
    return;
  }

  currentWpn.mag--;
  state.fireCd = currentWpn.rate;
  state.recoil = currentWpn.recoilAmt;
  state.shake = 0.017 * currentWpn.recoilAmt;
  audio.play(currentWpn.id, { volume: 0.92, pitchVar: 0.035 });
  updateHUD();

  // Eject physical bouncing brass shell casing
  const ejectPos = new THREE.Vector3(0.32, -0.17, -0.34).applyMatrix4(camera.matrixWorld);
  const rightVec = new THREE.Vector3(1, 0.25, -0.1).applyQuaternion(camera.quaternion);
  physics.spawnShell(ejectPos, rightVec);

  // Muzzle Flash & Transient Light
  const mFlash = wpnMeshes[currentWpn.id].userData.flash;
  mFlash.visible = true;
  const muzzlePos = new THREE.Vector3();
  mFlash.getWorldPosition(muzzlePos);
  fxLight.color.setHex(currentWpn.id === 'sniper' ? 0x38bdf8 : 0xffb84d);
  fxLight.position.copy(muzzlePos);
  fxLight.intensity = 32;
  setTimeout(() => { mFlash.visible = false; fxLight.intensity = 0; }, 48);

  const ch = document.getElementById('crosshair-wrap');
  ch.classList.add('spread');
  setTimeout(() => ch.classList.remove('spread'), 85);

  const spreadScale = state.ads ? 0.26 : 1.0;
  let anyHit = false;
  let anyCrit = false;

  for (let p = 0; p < currentWpn.pellets; p++) {
    const sx = (Math.random() - 0.5) * currentWpn.spread * spreadScale;
    const sy = (Math.random() - 0.5) * currentWpn.spread * spreadScale;
    raycaster.setFromCamera(new THREE.Vector2(sx, sy), camera);

    const hits = raycaster.intersectObjects(monsters.hitboxes, false);
    let hitHandled = false;

    if (hits.length > 0 && hits[0].distance < 98) {
      const hitList = currentWpn.pierce ? hits.slice(0, 3) : [hits[0]];
      const seen = new Set();
      for (const h of hitList) {
        const m = h.object.userData.monster;
        if (!m || m.dead || seen.has(m)) continue;
        seen.add(m);
        hitHandled = true;
        anyHit = true;
        const isHead = h.object.userData.isHead;
        if (isHead) anyCrit = true;

        const dmg = currentWpn.dmg * state.dmgMult * (isHead ? currentWpn.headMult : 1.0);
        const knock = currentWpn.id === 'shotgun' ? 0.85 : 0;
        const res = monsters.damage(m, dmg, isHead, h.point, state.pos, knock);
        handleMonsterDamageUI(m, res.killed, isHead);
        physics.spawnTracer(muzzlePos, h.point, isHead ? 0xff4444 : (currentWpn.id === 'sniper' ? 0x38bdf8 : 0xffcf6e));
      }
    }

    // Gentle mobile aim-assist cone for ergonomic touch play
    if (!hitHandled && isTouch && p === 0) {
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      let bestDot = 0.974;
      let bestM = null;
      for (const m of monsters.monsters) {
        if (m.dead) continue;
        const mp = m.mesh.position.clone().add(new THREE.Vector3(0, 1.35 * m.scale, 0));
        const toM = mp.clone().sub(camera.position);
        if (toM.length() > 56) continue;
        const dot = camDir.dot(toM.normalize());
        if (dot > bestDot) { bestDot = dot; bestM = m; }
      }
      if (bestM) {
        anyHit = true;
        const pt = bestM.mesh.position.clone().add(new THREE.Vector3(0, 1.35 * bestM.scale, 0));
        const res = monsters.damage(bestM, currentWpn.dmg * state.dmgMult, false, pt, state.pos, currentWpn.id === 'shotgun' ? 0.7 : 0);
        handleMonsterDamageUI(bestM, res.killed, false);
        physics.spawnTracer(muzzlePos, pt, 0xffcf6e);
        hitHandled = true;
      }
    }

    if (!hitHandled && p < 3) {
      const endPt = camera.position.clone().add(raycaster.ray.direction.clone().multiplyScalar(72));
      physics.spawnTracer(muzzlePos, endPt, currentWpn.id === 'sniper' ? 0x38bdf8 : 0xffcf6e);
    }
  }

  if (anyHit) {
    audio.play(anyCrit ? 'headshot' : 'hit', { volume: anyCrit ? 0.9 : 0.65 });
    showHitmarker(anyCrit);
    addCash(5);
  }
  coop.sendShot(currentWpn.id);
  if (currentWpn.mag === 0 && currentWpn.reserve > 0) startReload();
}

// ==================== CASHPOINT TACTICAL SHOP ====================
function renderShop() {
  document.getElementById('shop-cash').textContent = state.cash;
  const grid = document.getElementById('shop-grid');
  const catalog = [
    {
      name: '🔫 شوتقن المقرن (M870)', desc: '6 شظايا مدمّرة قريبة المدى مع دفع قوي للوحوش',
      cost: weapons.shotgun.cost, owned: weapons.shotgun.owned, active: currentWpn.id === 'shotgun',
      action: () => {
        if (weapons.shotgun.owned) { selectWeapon('shotgun'); renderShop(); return; }
        if (state.cash >= weapons.shotgun.cost) {
          state.cash -= weapons.shotgun.cost; weapons.shotgun.owned = true;
          selectWeapon('shotgun'); audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: '🎯 قناصة كوش (منظار x2.5)', desc: 'اختراق الوحوش + ضرر رأس أسطوري على الزعيم',
      cost: weapons.sniper.cost, owned: weapons.sniper.owned, active: currentWpn.id === 'sniper',
      action: () => {
        if (weapons.sniper.owned) { selectWeapon('sniper'); renderShop(); return; }
        if (state.cash >= weapons.sniper.cost) {
          state.cash -= weapons.sniper.cost; weapons.sniper.owned = true;
          selectWeapon('sniper'); audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: `⚡ تطوير الضرر (مستوى ${state.dmgLevel})`, desc: 'يزيد قوة طلقات جميع أسلحتك بنسبة +25%',
      cost: 180 * state.dmgLevel, owned: state.dmgLevel >= 4, isUpgrade: true,
      action: () => {
        const c = 180 * state.dmgLevel;
        if (state.dmgLevel < 4 && state.cash >= c) {
          state.cash -= c; state.dmgLevel++; state.dmgMult += 0.25;
          audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: '🛡️ درع تكتيكي (+50)', desc: 'يمتص 65% من ضربات مخالب الوحوش قبل صحتك',
      cost: 90, owned: state.armor >= state.maxArmor, isUpgrade: true,
      action: () => {
        if (state.cash >= 90 && state.armor < state.maxArmor) {
          state.cash -= 90; state.armor = Math.min(state.maxArmor, state.armor + 50);
          audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: '📦 ذخيرة كاملة للكل', desc: 'تعبئة احتياطي جميع أسلحتك فوراً',
      cost: 75, owned: false,
      action: () => {
        if (state.cash >= 75) {
          state.cash -= 75;
          weapons.akm.reserve += 90; weapons.shotgun.reserve += 24; weapons.sniper.reserve += 15;
          audio.play('reload'); renderShop();
        }
      }
    },
    {
      name: '💣 حزمة قتال (+2 قنبلة +1 علاج)', desc: 'قنابل شظايا للتجمعات وحقيبة إسعاف',
      cost: 95, owned: false,
      action: () => {
        if (state.cash >= 95) {
          state.cash -= 95; state.nades += 2; state.meds += 1;
          audio.play('cash'); renderShop();
        }
      }
    }
  ];

  grid.innerHTML = '';
  catalog.forEach((it) => {
    const card = document.createElement('div');
    card.className = 's-item' + (it.owned ? ' owned' : '');
    const done = it.owned && it.isUpgrade;
    const label = it.active ? 'مُجهّز حالياً ✓' : (it.owned ? (done ? 'مكتمل ✓' : 'تجهيز السلاح') : `شراء (${it.cost} CP)`);
    const disabled = it.active || done || (!it.owned && state.cash < it.cost);
    card.innerHTML = `<div><div class="s-name">${it.name}</div><div class="s-desc">${it.desc}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 's-buy' + (it.owned ? ' equip' : '');
    btn.textContent = label;
    btn.disabled = disabled;
    btn.addEventListener('click', () => { it.action(); updateHUD(); });
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

function toggleShop(force) {
  if (!running) return;
  shopOpen = (typeof force === 'boolean') ? force : !shopOpen;
  document.getElementById('shop-modal').style.display = shopOpen ? 'flex' : 'none';
  if (shopOpen) {
    mouseDown = false; touchFiring = false; state.ads = false;
    document.exitPointerLock?.();
    renderShop();
  } else if (!isTouch) {
    canvas.requestPointerLock?.();
  }
}

// ==================== PICKUPS & BOSS SEQUENCE ====================
let activePickup = null;
let lastPromptText = '';

function checkPickups() {
  activePickup = null;
  let best = 3.9;
  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    if (p.collected) continue;
    const d = Math.hypot(state.pos.x - p.pos.x, state.pos.z - p.pos.z);
    if ((p.type === 'ammo' || p.type === 'med') && d < 2.2) {
      collectPickup(p);
      continue;
    }
    if (d < best) { best = d; activePickup = p; }
  }
  const txt = activePickup ? (isTouch ? activePickup.label : `[E] ${activePickup.label}`) : '';
  if (txt !== lastPromptText) {
    lastPromptText = txt;
    const pr = document.getElementById('interact-prompt');
    const ti = document.getElementById('t-interact');
    if (txt) { pr.textContent = txt; pr.style.display = 'block'; ti.style.display = 'flex'; }
    else { pr.style.display = 'none'; ti.style.display = 'none'; }
  }
}

function collectPickup(p) {
  if (p.type === 'ammo') {
    p.collected = true; p.mesh.visible = false;
    weapons.akm.reserve += 36; weapons.shotgun.reserve += 8; weapons.sniper.reserve += 6;
    audio.play('reload', { volume: 0.7 });
    showToast('🔫 ذخيرة إضافية لجميع الأسلحة', '#ffcf6e');
    updateHUD();
  } else if (p.type === 'med') {
    p.collected = true; p.mesh.visible = false;
    state.meds++;
    audio.play('cash', { volume: 0.7 });
    showToast('➕ حقيبة إسعاف جديدة', '#4ade80');
    updateHUD();
  } else if (p.type === 'cell') {
    p.collected = true; p.mesh.visible = false;
    state.cells++;
    audio.play('cash', { volume: 0.85 });
    addCash(150, '⚡ خلية طاقة!');
    if (state.cells < 3) {
      showSub('📡 برج الفاتح', `رائع! باقي ${3 - state.cells} خلية طاقة. افتح المتجر [B] لتطوير سلاحك بالكاش بوينت!`);
      monsters.spawn('mimic', state.pos.x + (Math.random() > 0.5 ? 9 : -8), Math.max(-150, state.pos.z - 22));
      monsters.spawn('stalker', state.pos.x - 4, Math.max(-150, state.pos.z - 18));
    } else {
      worldRefs.beacon.orb.material.color.setHex(0x4ade80);
      worldRefs.beacon.orbGlow.material.map = textures.glowGreen;
      document.getElementById('obj-text').textContent = 'اذهب لمنارة كبري توتي شمال الشارع وفعّلها للزعيم!';
      showSub('📡 برج الفاتح', 'الخلايا اكتملت! جهّز ترسانتك من المتجر وتوجّه إلى منارة كبري توتي!');
    }
  } else if (p.type === 'beacon') {
    if (state.cells < 3) {
      audio.playClick();
      showSub('📡 منارة كبري توتي', `تحتاج 3 خلايا طاقة لتشغيل المنارة (معك ${state.cells}/3).`, 3400);
    } else if (!state.bossActive) {
      state.bossActive = true;
      p.collected = true;
      worldRefs.skyBeam.visible = true;
      audio.play('boss_roar', { volume: 1.0 });
      state.shake = 0.095;
      document.getElementById('boss-wrap').style.display = 'block';
      document.getElementById('obj-text').textContent = 'اقضِ على ملِك الصدع الكوشي لتحرير الخرطوم!';
      monsters.spawn('boss', 0, -126);
      monsters.spawn('stalker', -7, -120);
      monsters.spawn('mimic', 7, -120);
      showSub('⚠️ إنذار الصدع', 'انطلق الشعاع نحو برج الفاتح وخرج «ملِك الصدع الكوشي»! استخدم القنابل والقناصة وصوّب على رأسه!', 6800);
    }
  }
}

// ==================== PLAYER MOVEMENT & PHYSICS ====================
function updatePlayer(dt, elapsed) {
  let fwd = 0;
  let str = 0;
  if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
  if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
  if (keys['KeyA'] || keys['ArrowLeft']) str -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) str += 1;
  if (Math.abs(joy.y) > 0.06) fwd -= joy.y;
  if (Math.abs(joy.x) > 0.06) str += joy.x;

  const mag = Math.hypot(fwd, str);
  const moving = mag > 0.08;
  const sprinting = !state.ads && !state.crouch && (keys['ShiftLeft'] || keys['ShiftRight'] || (isTouch && joy.y < -0.78)) && moving;
  const spd = state.ads ? 3.4 : (state.crouch ? 2.8 : (sprinting ? 8.3 : 5.5));

  if (moving) {
    fwd /= mag;
    str /= mag;
    const sY = Math.sin(state.yaw);
    const cY = Math.cos(state.yaw);
    const nx = state.pos.x + (-sY * fwd + cY * str) * spd * dt;
    const nz = state.pos.z + (-cY * fwd - sY * str) * spd * dt;
    const resolved = physics.resolveHorizontal(nx, nz, 0.52);
    state.pos.x = resolved.x;
    state.pos.z = resolved.z;

    if (state.onGround) {
      state.bob += dt * (sprinting ? 13.2 : (state.crouch ? 6.5 : 9.4));
      audio.playFootstep(sprinting, state.crouch);
    }
  }

  // Dash Impulse
  if (state.dashVel.lengthSq() > 0.2) {
    const resolved = physics.resolveHorizontal(
      state.pos.x + state.dashVel.x * dt,
      state.pos.z + state.dashVel.z * dt,
      0.52
    );
    state.pos.x = resolved.x;
    state.pos.z = resolved.z;
    state.dashVel.multiplyScalar(Math.pow(0.04, dt));
  }

  // Vertical Gravity & Jump Physics
  const baseEye = state.crouch ? 1.12 : 1.72;
  state.eyeH = THREE.MathUtils.lerp(state.eyeH, baseEye, dt * 11);
  state.velY -= 17.5 * dt;
  state.pos.y += state.velY * dt;
  if (state.pos.y <= state.eyeH) {
    state.pos.y = state.eyeH;
    state.velY = 0;
    state.onGround = true;
  }

  if (state.fireCd > 0) state.fireCd -= dt;
  if (state.dashCd > 0) state.dashCd -= dt;

  // ADS Zoom & Scope
  const targetFov = state.ads ? currentWpn.adsFov : (sprinting ? 77 : 72);
  if (Math.abs(camera.fov - targetFov) > 0.15) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 14);
    camera.updateProjectionMatrix();
  }
  const scoped = state.ads && currentWpn.id === 'sniper';
  if (scoped !== lastScoped) {
    lastScoped = scoped;
    document.getElementById('scope-overlay').style.display = scoped ? 'block' : 'none';
    document.getElementById('crosshair-wrap').style.display = scoped ? 'none' : 'block';
    weaponRig.visible = !scoped;
  }

  // Procedural Spring-Damper Weapon Sway, Recoil & Reload Animation
  state.swayX = THREE.MathUtils.lerp(state.swayX, 0, dt * 8);
  state.swayY = THREE.MathUtils.lerp(state.swayY, 0, dt * 8);

  if (state.reloading) {
    state.reloadTimer -= dt;
    weaponRig.rotation.x = THREE.MathUtils.lerp(weaponRig.rotation.x, -0.6, dt * 10);
    weaponRig.rotation.z = THREE.MathUtils.lerp(weaponRig.rotation.z, 0.36, dt * 10);
    if (state.reloadTimer <= 0) {
      const take = Math.min(currentWpn.magSize - currentWpn.mag, currentWpn.reserve);
      currentWpn.mag += take;
      currentWpn.reserve -= take;
      state.reloading = false;
      updateHUD();
    }
  } else {
    state.recoil = THREE.MathUtils.lerp(state.recoil, 0, dt * 14);
    const tx = state.ads ? 0 : 0.26;
    const ty = state.ads ? -0.142 : -0.23;
    const tz = (state.ads ? -0.34 : -0.44) + state.recoil * 0.088;
    weaponRig.position.set(
      THREE.MathUtils.lerp(weaponRig.position.x, tx + state.swayX + (moving && !state.ads ? Math.cos(state.bob * 0.5) * 0.015 : 0), dt * 16),
      THREE.MathUtils.lerp(weaponRig.position.y, ty + state.swayY + (moving && !state.ads ? Math.abs(Math.sin(state.bob)) * -0.018 : Math.sin(elapsed * 2) * 0.004), dt * 16),
      THREE.MathUtils.lerp(weaponRig.position.z, tz, dt * 18)
    );
    weaponRig.rotation.x = THREE.MathUtils.lerp(weaponRig.rotation.x, state.recoil * 0.17, dt * 16);
    weaponRig.rotation.z = THREE.MathUtils.lerp(weaponRig.rotation.z, sprinting ? 0.15 : 0, dt * 10);
  }

  if ((mouseDown || touchFiring) && (currentWpn.auto || state.fireCd <= 0)) fireWeapon();

  state.shake = Math.max(0, state.shake - dt * 0.26);
  camera.position.set(
    state.pos.x + (Math.random() - 0.5) * state.shake,
    state.pos.y + (moving && state.onGround ? Math.sin(state.bob) * 0.045 : 0) + (Math.random() - 0.5) * state.shake,
    state.pos.z
  );
  camera.rotation.set(state.pitch + state.recoil * 0.022, state.yaw, 0, 'YXZ');
  flashlight.intensity = state.flashOn ? 68 : 0;

  coop.sendTransform(elapsed, state.pos, state.yaw, state.flashOn);
}

// ==================== RADAR MINIMAP (10Hz) ====================
const mapC = document.getElementById('minimap');
const mapCtx = mapC.getContext('2d');
let lastMap = 0;

function drawMinimap(elapsed) {
  if (elapsed - lastMap < 0.1) return;
  lastMap = elapsed;
  mapCtx.clearRect(0, 0, 96, 96);
  mapCtx.fillStyle = 'rgba(4, 14, 12, 0.92)';
  mapCtx.fillRect(0, 0, 96, 96);
  mapCtx.strokeStyle = 'rgba(245, 185, 66, 0.28)';
  mapCtx.lineWidth = 1;
  mapCtx.beginPath();
  mapCtx.arc(48, 48, 22, 0, Math.PI * 2);
  mapCtx.arc(48, 48, 42, 0, Math.PI * 2);
  mapCtx.stroke();

  const sY = Math.sin(state.yaw);
  const cY = Math.cos(state.yaw);
  const sc = 1.05;
  const dot = (wx, wz, col, r) => {
    const dx = wx - state.pos.x;
    const dz = wz - state.pos.z;
    const px = 48 + (dx * cY - dz * sY) * sc;
    const py = 48 + (dx * sY + dz * cY) * sc;
    if (Math.hypot(px - 48, py - 48) > 43) return;
    mapCtx.fillStyle = col;
    mapCtx.beginPath();
    mapCtx.arc(px, py, r, 0, Math.PI * 2);
    mapCtx.fill();
  };

  for (const p of pickups) {
    if (p.collected) continue;
    if (p.type === 'cell') dot(p.pos.x, p.pos.z, '#38bdf8', 3.5);
    else if (p.type === 'beacon') dot(p.pos.x, p.pos.z, '#facc15', 4.5);
  }
  const fPos = coop.getFriendPos();
  if (fPos) dot(fPos.x, fPos.z, '#4ade80', 3.6);
  for (const m of monsters.monsters) {
    if (!m.dead) dot(m.mesh.position.x, m.mesh.position.z, m.kind === 'boss' ? '#ff0044' : '#ef4444', m.kind === 'boss' ? 4.8 : 2.8);
  }
  mapCtx.fillStyle = '#fff';
  mapCtx.beginPath();
  mapCtx.moveTo(48, 43);
  mapCtx.lineTo(44, 51);
  mapCtx.lineTo(52, 51);
  mapCtx.closePath();
  mapCtx.fill();
}

// ==================== QUALITY PRESETS & LIFECYCLE ====================
function setQuality(mode) {
  document.getElementById('q-fast').classList.toggle('sel', mode === 'fast');
  document.getElementById('q-high').classList.toggle('sel', mode === 'high');
  document.getElementById('q-ultra').classList.toggle('sel', mode === 'ultra');
  if (mode === 'fast') {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 0.95));
    renderer.shadowMap.enabled = false;
    flashlight.castShadow = false;
  } else if (mode === 'high') {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.shadowMap.enabled = false;
    flashlight.castShadow = false;
  } else {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.shadowMap.enabled = true;
    flashlight.castShadow = true;
  }
}

document.getElementById('q-fast').onclick = () => setQuality('fast');
document.getElementById('q-high').onclick = () => setQuality('high');
document.getElementById('q-ultra').onclick = () => setQuality('ultra');

function startGame() {
  audio.init();
  document.getElementById('start-screen').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  document.getElementById('crosshair-wrap').style.display = 'block';
  if (isTouch) document.getElementById('touch-controls').style.display = 'block';
  else canvas.requestPointerLock?.();

  running = true;
  weaponRig.visible = true;
  updateHUD();
  showSub('📡 برج الفاتح', 'بندقية AKM الخرطوم جاهزة! اقتل الوحوش لجمع الكاش بوينت (CP) واشترِ الشوتقن والقناصة من المتجر [B]!', 6000);
}

function triggerEnd(win) {
  running = false;
  mouseDown = false;
  touchFiring = false;
  state.ads = false;
  document.exitPointerLock?.();
  saveCareer(state.cash, state.kills, win);

  document.getElementById('hud').style.display = 'none';
  document.getElementById('touch-controls').style.display = 'none';
  document.getElementById('crosshair-wrap').style.display = 'none';
  document.getElementById('scope-overlay').style.display = 'none';
  document.getElementById('interact-prompt').style.display = 'none';
  document.getElementById('shop-modal').style.display = 'none';
  document.getElementById('end-screen').style.display = 'flex';

  if (win) {
    audio.play('cash', { volume: 1.0 });
    document.getElementById('end-badge').textContent = `🏆 نصر أسطوري • الرصيد: ${state.cash} CP`;
    document.getElementById('end-title').textContent = 'أُغلق الصدع فوق الخرطوم!';
    document.getElementById('end-desc').textContent = `قضيت على ملِك الصدع الكوشي ودمّرت ${state.kills} وحشاً في شارع النيل والسوق العربي! عاد النيل للجريان وتحركت الساعة مجدداً.`;
  } else {
    document.getElementById('end-badge').textContent = `💀 00:00 • قتلت ${state.kills} وحش`;
    document.getElementById('end-title').textContent = 'سقطت في شارع النيل';
    document.getElementById('end-desc').textContent = 'استخدم الكاش بوينت في المتجر [B] لشراء الشوتقن والدرع، وارمِ القنابل [G] على تجمعات الوحوش!';
  }
}

// ==================== BUTTONS & INPUT LISTENERS ====================
document.getElementById('btn-play').onclick = startGame;
document.getElementById('btn-retry').onclick = () => location.reload();
document.getElementById('open-shop-btn').onclick = () => toggleShop(true);
document.getElementById('close-shop-btn').onclick = () => toggleShop(false);

document.getElementById('btn-host').onclick = () => coop.host(() => startGame());
document.getElementById('btn-join').onclick = () => {
  const code = document.getElementById('join-code').value.trim();
  if (code.length !== 4) {
    document.getElementById('coop-msg').textContent = 'أدخل كود الغرفة المكوّن من 4 أرقام.';
    return;
  }
  coop.join(code, () => startGame());
};

document.getElementById('fs-btn').onclick = () => {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().then(() => {
        screen.orientation?.lock?.('landscape').catch(() => {});
      }).catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  } catch (_) {}
};

// PC Keyboard & Mouse
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (!running) return;
  if (e.code === 'KeyB') { toggleShop(); return; }
  if (shopOpen) return;
  if (e.code === 'KeyR') startReload();
  if (e.code === 'KeyQ') useMedkit();
  if (e.code === 'KeyG') throwGrenade();
  if (e.code === 'KeyF') { state.flashOn = !state.flashOn; audio.playClick(); }
  if (e.code === 'KeyC') { state.crouch = !state.crouch; }
  if (e.code === 'KeyV') triggerDash();
  if (e.code === 'Space') { e.preventDefault(); triggerJump(); }
  if (e.code === 'KeyE' && activePickup) collectPickup(activePickup);
  if (e.code === 'Digit1') selectWeapon('akm');
  if (e.code === 'Digit2') selectWeapon('shotgun');
  if (e.code === 'Digit3') selectWeapon('sniper');
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  if (!running || shopOpen || isTouch) return;
  if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
  if (e.button === 0) { mouseDown = true; fireWeapon(); }
  if (e.button === 2) state.ads = true;
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseDown = false;
  if (e.button === 2) state.ads = false;
});
window.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === canvas && running && !shopOpen) {
    const sens = state.ads ? 0.0011 : 0.0022;
    state.yaw -= e.movementX * sens;
    state.pitch = Math.max(-1.28, Math.min(1.28, state.pitch - e.movementY * sens));
    state.swayX = THREE.MathUtils.clamp(state.swayX - e.movementX * 0.0004, -0.04, 0.04);
    state.swayY = THREE.MathUtils.clamp(state.swayY + e.movementY * 0.0004, -0.03, 0.03);
  }
});

// Mobile Multi-Touch Controls
const jZ = document.getElementById('joy-zone');
const jK = document.getElementById('joy-knob');
const lZ = document.getElementById('look-zone');
let jId = null, lId = null, lx = 0, ly = 0;

function setJoy(t) {
  const r = jZ.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  let dx = t.clientX - cx;
  let dy = t.clientY - cy;
  const maxR = r.width * 0.4;
  const d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  jK.style.transform = `translate(${dx}px, ${dy}px)`;
  joy.x = dx / maxR;
  joy.y = dy / maxR;
}

jZ.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; jId = t.identifier; setJoy(t); }, { passive: true });
jZ.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === jId) setJoy(t); }, { passive: true });
const clrJoy = (e) => { for (const t of e.changedTouches) if (t.identifier === jId) { jId = null; joy.x = joy.y = 0; jK.style.transform = 'translate(0,0)'; } };
jZ.addEventListener('touchend', clrJoy);
jZ.addEventListener('touchcancel', clrJoy);

lZ.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; lId = t.identifier; lx = t.clientX; ly = t.clientY; }, { passive: true });
lZ.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === lId && running && !shopOpen) {
      const sens = state.ads ? 0.0026 : 0.0052;
      state.yaw -= (t.clientX - lx) * sens;
      state.pitch = Math.max(-1.28, Math.min(1.28, state.pitch - (t.clientY - ly) * (sens * 0.85)));
      lx = t.clientX; ly = t.clientY;
    }
  }
}, { passive: true });
lZ.addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === lId) lId = null; });

const fireBtn = document.getElementById('t-fire');
fireBtn.addEventListener('touchstart', (e) => { e.preventDefault(); touchFiring = true; fireWeapon(); });
fireBtn.addEventListener('touchend', () => { touchFiring = false; });
fireBtn.addEventListener('touchcancel', () => { touchFiring = false; });
document.getElementById('t-ads').onclick = (e) => { state.ads = !state.ads; e.currentTarget.classList.toggle('on', state.ads); };
document.getElementById('t-reload').onclick = startReload;
document.getElementById('t-heal').onclick = useMedkit;
document.getElementById('t-jump').onclick = triggerJump;
document.getElementById('t-dash').onclick = triggerDash;
document.getElementById('t-nade').onclick = throwGrenade;
document.getElementById('t-swap').onclick = cycleWeapon;
document.getElementById('t-interact').onclick = () => { if (activePickup) collectPickup(activePickup); };

// ==================== MAIN 60 FPS ANIMATION LOOP ====================
initWorldItemsAndMonsters();
const clock = new THREE.Clock();
let fpsF = 0;
let fpsT = performance.now();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // Live FPS monitor
  fpsF++;
  const now = performance.now();
  if (now - fpsT >= 500) {
    const fps = Math.round((fpsF * 1000) / (now - fpsT));
    const el = document.getElementById('fps-badge');
    el.textContent = `${fps} FPS`;
    el.style.color = fps >= 48 ? '#4ade80' : (fps >= 30 ? '#facc15' : '#ef4444');
    fpsF = 0;
    fpsT = now;
  }

  updateWorldAmbience(worldRefs, elapsed);

  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    if (!p.collected && p.mesh) {
      p.mesh.rotation.y = elapsed * 2.1;
      p.mesh.position.y = p.pos.y + Math.sin(elapsed * 3.2 + p.pos.z) * 0.1;
    }
  }

  physics.update(dt);

  if (running && !shopOpen) {
    updatePlayer(dt, elapsed);
    checkPickups();
    monsters.update(
      dt,
      elapsed,
      state.pos,
      camera,
      (dmg, isBoss) => {
        audio.play('hurt', { volume: 0.9 });
        if (isBoss) audio.play('boss_roar', { volume: 0.85 });
        state.shake = isBoss ? 0.095 : 0.065;
        flashScreen('rgba(220, 38, 38, 0.75)');
        let rem = dmg;
        if (state.armor > 0) {
          const abs = Math.min(state.armor, rem * 0.65);
          state.armor -= abs;
          rem -= abs;
        }
        state.hp = Math.max(0, state.hp - rem);
        updateHUD();
        if (state.hp <= 0) triggerEnd(false);
      },
      (whisper) => showSub('👤 الصدى الخاطف', whisper, 3000)
    );
    drawMinimap(elapsed);
  } else if (!running) {
    weaponRig.visible = false;
    flashlight.intensity = 0;
    camera.position.set(-4 + Math.sin(elapsed * 0.18) * 5.5, 5.4, 11);
    camera.lookAt(-30, 18, -168);
  }

  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

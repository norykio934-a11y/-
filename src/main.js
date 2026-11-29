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
import { GamepadManager, ACTION_DEFS } from './gamepad.js';
import { WeatherSystem } from './weather.js';
import { VehicleManager } from './vehicles.js';
import { VoiceManager } from './voice.js';
import { PlayerAvatar } from './playerModel.js';
import { TimeShiftManager } from './timeshift.js';
import { ModelLibrary } from './modelLoader.js';
import { SudanesePerksManager } from './perks.js';
import { LeaderboardManager } from './leaderboard.js';
import { STORY_CHAPTERS, STORY_CASSETTES, buildEndingContent } from './story.js';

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
  if (btn) btn.textContent = '📲 تثبيت الآن';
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

// ==================== CAREER, PLAYER NAME & LEADERBOARD ====================
const STORAGE_KEY = 'echoes_khartoum_career_v6';
const NAME_KEY = 'echoes_khartoum_player_name';
const leaderboard = new LeaderboardManager();

const nameInput = document.getElementById('player-name-input');
try {
  const savedName = localStorage.getItem(NAME_KEY);
  if (savedName) nameInput.value = savedName;
} catch (_) {}
nameInput.addEventListener('input', () => {
  try { localStorage.setItem(NAME_KEY, nameInput.value.trim()); } catch (_) {}
});

function getPlayerName() {
  return (nameInput.value || '').trim() || 'ناجٍ سوداني';
}

function loadCareer() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { bestCp: 0, totalKills: 0, wins: 0, bestWave: 0 };
  } catch (_) {
    return { bestCp: 0, totalKills: 0, wins: 0, bestWave: 0 };
  }
}
function saveCareer(cp, kills, won, wave = 0) {
  const c = loadCareer();
  c.bestCp = Math.max(c.bestCp, cp);
  c.totalKills += kills;
  if (won) c.wins += 1;
  c.bestWave = Math.max(c.bestWave || 0, wave);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch (_) {}
  updateCareerBanner(c);
}
function updateCareerBanner(c) {
  const el = document.getElementById('career-strip');
  if (el) el.textContent = `🏆 أعلى رصيد: ${c.bestCp} CP • الوحوش: ${c.totalKills} • انتصارات: ${c.wins} • أعلى موجة: ${c.bestWave || 0}`;
}
updateCareerBanner(loadCareer());

async function openLeaderboard() {
  document.getElementById('leaderboard-modal').style.display = 'flex';
  const listEl = document.getElementById('lb-list');
  const lblEl = document.getElementById('lb-mode-label');
  listEl.innerHTML = '<div style="text-align:center;color:#9ca3af;padding:18px;">جاري تحميل الأبطال...</div>';
  const res = await leaderboard.fetchTopScores();
  lblEl.textContent = res.isGlobal ? '🌐 لوحة أبطال الخرطوم العالمية (Firebase)' : '🏆 لوحة أبطال الخرطوم (محلية — جاهزة لربط Firebase)';
  listEl.innerHTML = '';
  res.scores.forEach((row, idx) => {
    const div = document.createElement('div');
    div.className = 'lb-row' + (idx === 0 ? ' top1' : '');
    const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
    div.innerHTML = `
      <span class="lb-rank">${medal}</span>
      <div><span class="lb-name">${row.name}</span><span class="lb-meta">${row.mode} • موجة/فصل ${row.wave}</span></div>
      <span class="lb-kills">👹 ${row.kills}</span>
      <span class="lb-score">💰 ${row.score} CP</span>
    `;
    listEl.appendChild(div);
  });
}
document.getElementById('btn-leaderboard').onclick = openLeaderboard;
document.getElementById('close-lb-modal').onclick = () => {
  document.getElementById('leaderboard-modal').style.display = 'none';
};

// ==================== PLAYSTATION / GAMEPAD CONTROLLER (V4 ENGINE) ====================
let padModalOpen = false;
let listeningKey = null;
let wizardQueue = [];
let captureCooldownUntil = 0;

function stopListening() {
  listeningKey = null;
  wizardQueue = [];
  const b = document.getElementById('pad-listen-banner');
  if (b) b.style.display = 'none';
  renderRemapGrid();
}
function openPadModal() {
  padModalOpen = true;
  mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false;
  document.exitPointerLock?.();
  syncPadSettingsUI();
  document.getElementById('gamepad-modal').style.display = 'flex';
}
function closePadModal() {
  stopListening();
  padModalOpen = false;
  document.getElementById('gamepad-modal').style.display = 'none';
  if (phase === 'play' && !shopOpen && !noteOpen && !isTouch && !gamepad.connected) {
    canvas.requestPointerLock?.();
  }
}

document.getElementById('btn-pad-guide').addEventListener('click', openPadModal);
document.getElementById('pad-hud-badge').addEventListener('click', openPadModal);
document.getElementById('close-pad-modal').addEventListener('click', closePadModal);

const gamepad = new GamepadManager((connected, label) => {
  const menuSt = document.getElementById('pad-menu-status');
  const hudPill = document.getElementById('pad-hud-badge');
  if (connected) {
    menuSt.textContent = `✅ ${label} متصل`;
    menuSt.classList.add('connected');
    hudPill.style.display = 'inline-block';
    hudPill.textContent = `🎮 ${label}`;
    showToast(`🎮 تم توصيل ${label}`, '#93c5fd');
  } else {
    menuSt.textContent = '🎮 وصّل ذراع سوني واضغط أي زر';
    menuSt.classList.remove('connected');
    hudPill.style.display = 'none';
  }
});

function startListeningFor(actionKey) {
  listeningKey = actionKey;
  captureCooldownUntil = performance.now() + 260;
  const def = ACTION_DEFS.find((d) => d.key === actionKey);
  const banner = document.getElementById('pad-listen-banner');
  const txt = document.getElementById('pad-listen-text');
  if (banner && txt && def) {
    banner.style.display = 'flex';
    const stepInfo = wizardQueue.length > 0 ? ` (متبقي ${wizardQueue.length})` : '';
    txt.textContent = `اضغط الزر المطلوب لـ «${def.label}» في الذراع الآن${stepInfo}...`;
  }
  renderRemapGrid();
}

function renderRemapGrid() {
  const grid = document.getElementById('pad-remap-grid');
  if (!grid) return;
  grid.innerHTML = '';
  for (const def of ACTION_DEFS) {
    const isL = listeningKey === def.key;
    const row = document.createElement('div');
    row.className = 'remap-row' + (isL ? ' listening' : '');
    const curLbl = gamepad.getBindingLabel(def.key);
    row.innerHTML = `<div class="remap-info"><span class="remap-lbl">${def.label}</span><span class="remap-sub">GTA V: ${def.gtaHint} • الحالي: ${curLbl}</span></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'remap-btn';
    btn.textContent = isL ? '⏳ اضغط الزر...' : 'تعيين';
    btn.onclick = () => { wizardQueue = []; startListeningFor(def.key); };
    row.appendChild(btn);
    grid.appendChild(row);
  }
}

function syncPadSettingsUI() {
  const p = gamepad.prefs;
  document.getElementById('pad-prof-auto').classList.toggle('sel', p.profileMode === 'auto');
  document.getElementById('pad-prof-ps3').classList.toggle('sel', p.profileMode === 'ps3_raw');
  document.getElementById('pad-prof-std').classList.toggle('sel', p.profileMode === 'standard');
  document.getElementById('pad-prof-ds4').classList.toggle('sel', p.profileMode === 'ds4_raw');
  document.getElementById('pad-prof-usb').classList.toggle('sel', p.profileMode === 'usb_generic');
  document.getElementById('pad-trig-ps4').classList.toggle('sel', p.triggerMode === 'ps4');
  document.getElementById('pad-trig-ps3').classList.toggle('sel', p.triggerMode === 'ps3');
  document.getElementById('pad-ax-auto').classList.toggle('sel', p.axisMode === 'auto');
  document.getElementById('pad-ax-23').classList.toggle('sel', p.axisMode === '2_3');
  document.getElementById('pad-ax-25').classList.toggle('sel', p.axisMode === '2_5');
  document.getElementById('pad-ax-34').classList.toggle('sel', p.axisMode === '3_4');

  const assistBtn = document.getElementById('pad-assist-btn');
  assistBtn.classList.toggle('sel', p.aimAssist);
  assistBtn.textContent = p.aimAssist ? '✅ Lock-On' : '❌ يدوي';
  const invBtn = document.getElementById('pad-invert-btn');
  invBtn.classList.toggle('sel', p.invertY);
  invBtn.textContent = p.invertY ? '🔄 معكوس Y' : 'عادي Y';
  document.getElementById('pad-sens-slider').value = String(p.sensitivity);
  document.getElementById('pad-sens-val').textContent = p.sensitivity.toFixed(1);
  renderRemapGrid();
}

document.getElementById('pad-prof-auto').onclick = () => { gamepad.savePrefs({ profileMode: 'auto' }); syncPadSettingsUI(); };
document.getElementById('pad-prof-ps3').onclick  = () => { gamepad.savePrefs({ profileMode: 'ps3_raw' }); syncPadSettingsUI(); };
document.getElementById('pad-prof-std').onclick  = () => { gamepad.savePrefs({ profileMode: 'standard' }); syncPadSettingsUI(); };
document.getElementById('pad-prof-ds4').onclick  = () => { gamepad.savePrefs({ profileMode: 'ds4_raw' }); syncPadSettingsUI(); };
document.getElementById('pad-prof-usb').onclick  = () => { gamepad.savePrefs({ profileMode: 'usb_generic' }); syncPadSettingsUI(); };
document.getElementById('pad-trig-ps4').onclick  = () => { gamepad.savePrefs({ triggerMode: 'ps4' }); syncPadSettingsUI(); };
document.getElementById('pad-trig-ps3').onclick  = () => { gamepad.savePrefs({ triggerMode: 'ps3' }); syncPadSettingsUI(); };
document.getElementById('pad-ax-auto').onclick   = () => { gamepad.savePrefs({ axisMode: 'auto' }); syncPadSettingsUI(); };
document.getElementById('pad-ax-23').onclick     = () => { gamepad.savePrefs({ axisMode: '2_3' }); syncPadSettingsUI(); };
document.getElementById('pad-ax-25').onclick     = () => { gamepad.savePrefs({ axisMode: '2_5' }); syncPadSettingsUI(); };
document.getElementById('pad-ax-34').onclick     = () => { gamepad.savePrefs({ axisMode: '3_4' }); syncPadSettingsUI(); };
document.getElementById('pad-assist-btn').onclick = () => { gamepad.savePrefs({ aimAssist: !gamepad.prefs.aimAssist }); syncPadSettingsUI(); };
document.getElementById('pad-invert-btn').onclick = () => { gamepad.savePrefs({ invertY: !gamepad.prefs.invertY }); syncPadSettingsUI(); };
document.getElementById('pad-sens-slider').addEventListener('input', (e) => {
  gamepad.savePrefs({ sensitivity: parseFloat(e.target.value) || 1.0 });
  syncPadSettingsUI();
});
document.getElementById('pad-recenter-btn').onclick = () => {
  const ok = gamepad.recenter();
  state.pitch = 0;
  showToast(ok ? '✅ تم تصفير ومعايرة العصا بنجاح!' : '⚠️ وصّل الذراع واضغط أي زر أولاً', ok ? '#4ade80' : '#facc15');
  syncPadSettingsUI();
};
document.getElementById('pad-reset-binds').onclick = () => {
  stopListening();
  gamepad.resetCustomBindings();
  showToast('↺ تم إرجاع أزرار GTA V الافتراضية', '#93c5fd');
  syncPadSettingsUI();
};
document.getElementById('pad-wizard-btn').onclick = () => {
  wizardQueue = ACTION_DEFS.filter((d) => d.wizard).map((d) => d.key);
  const first = wizardQueue.shift();
  if (first) startListeningFor(first);
};
document.getElementById('pad-cancel-listen').onclick = stopListening;
syncPadSettingsUI();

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
renderer.toneMappingExposure = 1.22;
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const NIGHT_BG = new THREE.Color(0x040712);
const NIGHT_FOG = new THREE.Color(0x060a16);
const DAWN_BG = new THREE.Color(0x3a2418);
const DAWN_FOG = new THREE.Color(0x6b3e24);

const scene = new THREE.Scene();
scene.background = NIGHT_BG.clone();
scene.fog = new THREE.FogExp2(NIGHT_FOG.getHex(), 0.0135);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 480);
camera.rotation.order = 'YXZ';
scene.add(camera);

applyKhartoumEnvironment(renderer, scene);

const hemiLight = new THREE.HemisphereLight(0x3a5282, 0x1d160e, 1.05);
scene.add(hemiLight);
const riftDir = new THREE.DirectionalLight(0xffb857, 1.35);
riftDir.position.set(-72, 85, -248);
scene.add(riftDir);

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

// ==================== CORE SYSTEMS ====================
const audio = new AudioManager();
const textures = loadAllTextures();
const physics = new PhysicsWorld(scene, textures.glowRed);
const worldRefs = buildKhartoumWorld(scene, physics, textures);
const perks = new SudanesePerksManager(scene, physics, textures);
const playerAvatar = new PlayerAvatar(scene, textures);
const modelLib = new ModelLibrary();

const timeShift = new TimeShiftManager(scene, audio, (active) => {
  document.body.classList.toggle('timeshift-on', active);
  document.getElementById('ts-hud-btn').classList.toggle('ts-active', active);
  if (active) {
    showToast('⏳ دخلت بُعد كوش الذهبي — تباطؤ الزمن + كنوز مخفية!', '#fde047');
    gamepad.rumble(180, 0.4, 0.6);
  }
});

// Load real binary GLB Kushite Relic into Museum & Hidden Time-Shift Spots!
modelLib.spawnKushiteRelics(scene, timeShift, textures.glowGold);

const weather = new WeatherSystem(scene, hemiLight, riftDir, audio, (mode) => {
  const wb = document.getElementById('weather-badge');
  if (!wb) return;
  if (mode === 'haboob') { wb.textContent = '🌪️ عاصفة هبوب'; showToast('🌪️ عاصفة هبوب تضرب الخرطوم!', '#fdba74'); }
  else if (mode === 'storm') { wb.textContent = '⚡ برق ورعد'; showToast('⚡ عاصفة رعدية فوق المقرن!', '#93c5fd'); }
  else if (mode === 'apocalypse') { wb.textContent = '🔥 عاصفة الصدع'; }
  else { wb.textContent = '🌙 ليل هادئ'; }
});

const voice = new VoiceManager(audio, (st) => {
  const btn = document.getElementById('mic-hud-btn');
  if (st === 'active') {
    btn.classList.add('on-pill');
    btn.textContent = '🎙️ شغال';
    showToast('🎙️ المايك المكاني مفعّل — احذر أن يسرق الصدى صوتك!', '#86efac');
  } else if (st === 'muted') {
    btn.classList.remove('on-pill');
    btn.textContent = '🎙️ مايك';
  } else if (st === 'remote_connected') {
    showToast('🔊 تم ربط الصوت المكاني واللاسلكي مع صديقك!', '#86efac');
  } else if (st === 'denied') {
    showToast('⚠️ لم يتم السماح بالمايكروفون في المتصفح', '#fca5a5');
  }
});

const vehicles = new VehicleManager(scene, physics, textures, audio);
const monsters = new MonsterManager(scene, physics, textures, audio);
const weapons = createWeaponsCatalog();
const wpnOrder = ['akm', 'shotgun', 'sniper'];
let currentWpn = weapons.akm;
const { rig: weaponRig, meshes: wpnMeshes, applyGoldSkin } = buildWeaponRig(camera, textures);

// ==================== PICKUPS & LORE CASSETTES ====================
const pickups = [worldRefs.beacon];

function spawnPickup(type, pos, { idx = 0, chapterReq = 1, customLabel = '' } = {}) {
  const g = new THREE.Group();
  g.position.copy(pos);
  let label = customLabel;
  if (type === 'cell') {
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.56, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.5, metalness: 0.5, roughness: 0.2 })
    );
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 20), new THREE.MeshBasicMaterial({ color: 0xbae6fd }));
    g.add(core, ring);
    addGlowSprite(g, textures.glowCyan, 3.6, 0, 0, 0);
    if (!label) label = `التقاط خلية طاقة #${idx + 1} (+150 CP) ⚡`;
  } else if (type === 'note') {
    const tape = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.08, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.9, roughness: 0.35 })
    );
    g.add(tape);
    addGlowSprite(g, textures.glowGold, 2.5, 0, 0.1, 0);
    label = `تشغيل شريط قصة #${idx + 1} 📼`;
  } else if (type === 'ammo') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.32), new THREE.MeshStandardMaterial({ color: 0x4d5d2b, roughness: 0.7, metalness: 0.25 }));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.06, 0.33), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    g.add(box, stripe);
    addGlowSprite(g, textures.glowGold, 2.2, 0, 0.1, 0);
    label = 'صندوق ذخيرة 🔫';
  } else if (type === 'med') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.38), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }));
    const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.07), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.22), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    g.add(box, cross1, cross2);
    addGlowSprite(g, textures.glowGreen, 2.2, 0, 0.1, 0);
    label = 'حقيبة إسعاف ➕';
  }
  g.visible = (type !== 'cell' || chapterReq <= 1);
  scene.add(g);
  pickups.push({ type, mesh: g, pos: pos.clone(), label, collected: false, idx, chapterReq });
}

function initWorldEntities() {
  spawnPickup('cell', new THREE.Vector3(5.6, 0.88, -32),   { idx: 0, chapterReq: 1, customLabel: 'خلية الطاقة #1 + جهاز التشفير (+150 CP) ⚡' });
  spawnPickup('cell', new THREE.Vector3(44.0, 0.88, -86),  { idx: 1, chapterReq: 2, customLabel: 'خلية الطاقة #2 — السوق العربي (+180 CP) ⚡' });
  spawnPickup('cell', new THREE.Vector3(36.0, 0.88, -163), { idx: 2, chapterReq: 3, customLabel: 'خلية #3 + مفتاح كبري توتي (+220 CP) 🗝️' });

  spawnPickup('note', new THREE.Vector3(-6.0, 0.65, -8),    { idx: 0 });
  spawnPickup('note', new THREE.Vector3(24.0, 0.65, -88),   { idx: 1 });
  spawnPickup('note', new THREE.Vector3(22.0, 0.65, -168),  { idx: 2 });
  spawnPickup('note', new THREE.Vector3(-124.0, 0.65, -148),{ idx: 3 });

  spawnPickup('ammo', new THREE.Vector3(-6, 0.42, -16));
  spawnPickup('ammo', new THREE.Vector3(26, 0.42, -62));
  spawnPickup('ammo', new THREE.Vector3(26, 0.42, -154));
  spawnPickup('ammo', new THREE.Vector3(-130, 0.42, -138));
  spawnPickup('med',  new THREE.Vector3(32, 0.42, -108));
  spawnPickup('med',  new THREE.Vector3(42, 0.42, -182));
  spawnPickup('med',  new THREE.Vector3(-130, 0.42, -162));

  monsters.spawn('stalker', -2.5, -24);
  monsters.spawn('stalker', 5.2, -40);
  monsters.spawn('mimic', 24, -76);
  monsters.spawn('stalker', 38, -94);
}

// ==================== GAME STATE (STORY & ENDLESS MODES + FPS/TPS + PERKS) ====================
let phase = 'menu'; // 'menu' | 'play' | 'cutscene' | 'end'
let gameMode = 'story'; // 'story' | 'endless'
let shopOpen = false;
let noteOpen = false;
let shopFocusIdx = 0;
let shopCatalogActions = [];
let lastScoped = false;

const state = {
  pos: new THREE.Vector3(0, 1.72, 14),
  velY: 0,
  onGround: true,
  eyeH: 1.72,
  crouch: false,
  yaw: 0,
  pitch: 0,
  thirdPerson: false,    // FPS ⇄ TPS Camera Mode!
  goldSkin: false,       // Kushite Gold Weapon Skin (+15% fire rate!)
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
  notes: 0,
  kills: 0,
  chapter: 1,
  endlessWave: 1,
  endlessSpawnLeft: 0,
  endlessTimer: 0,
  siegeStarted: false,
  beaconCharge: 0,
  waveTimer: 0,
  impostorSpawned: false,
  bossActive: false,
  bossEnraged: false,
  downed: false,
  respawnTimer: 0,
  cutsceneTimer: 0,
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
  driveCamOffset: 0
};

const keys = {};
let mouseDown = false;
let mouseAds = false;
let touchAds = false;
let touchFiring = false;
const joy = { x: 0, y: 0 };
const driveTouch = { left: false, right: false, gas: false, brake: false };

// ==================== ONLINE CO-OP + WEBRTC VOICE ====================
let lastVehNet = 0;
const coop = new CoopManager(scene, textures, {
  onShot: (wpnId) => audio.play(wpnId, { volume: 0.45 }),
  onVehicleSync: (id, x, z, ry) => vehicles.applyRemoteTransform(id, x, z, ry),
  onStatus: (status, code) => {
    const msg = document.getElementById('coop-msg');
    const tag = document.getElementById('room-tag');
    if (status === 'connecting') msg.textContent = `جاري الاتصال بالغرفة ${code}...`;
    else if (status === 'hosting') {
      tag.style.display = 'inline';
      tag.textContent = `🌐 ${code}`;
      showSub('🌐 غرفة أونلاين جاهزة', `أرسل الكود (${code}) لصديقك وفعّلوا زر المايك 🎙️ للدردشة المكانية!`, 6800);
    } else if (status === 'connected') {
      tag.style.display = 'inline';
      tag.textContent = `🌐 ${code} (متصل)`;
      updateChapterHUD();
      showSub('🌐 انضم صديقك للمعركة!', STORY_CHAPTERS[state.chapter].introCoop, 6500);
      if (coop.isHost && gameMode === 'story') {
        coop.sendChapter(state.chapter, state.beaconCharge, state.siegeStarted);
      }
    } else if (status === 'disconnected') {
      tag.textContent = `🌐 ${code} (منفصل)`;
      showSub('🌐 تنبيه', 'انفصل صديقك — يمكنك إكمال اللعب وحدك.', 3500);
    } else if (status === 'error') {
      msg.textContent = 'تعذر الاتصال بالغرفة — تأكد من الكود أو العب فردياً.';
    }
  },
  onChapterSync: (ch, charge, siegeStarted) => {
    if (gameMode !== 'story') return;
    if (ch > state.chapter) advanceToChapter(ch, false);
    if (ch === 4 && siegeStarted && !state.siegeStarted) startTutiSiege(false);
    if (ch === 4 && siegeStarted) {
      state.beaconCharge = Math.max(state.beaconCharge, charge || 0);
      updateChargeBarUI();
    }
  },
  onBossDmg: (dmg) => {
    const boss = monsters.getBoss();
    if (!boss || !coop.isHost) return;
    const res = monsters.damage(boss, dmg, false, boss.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0)), state.pos, 0);
    coop.sendBossHp(Math.max(0, boss.hp), boss.maxHp);
    handleMonsterDamageUI(boss, res.killed, false, res.enragedNow);
  },
  onBossHp: (hp, maxHp) => {
    const boss = monsters.getBoss();
    if (boss) boss.hp = hp;
    document.getElementById('boss-fill').style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;
  },
  onVictory: () => {
    if (phase === 'play' && gameMode === 'story') startDawnCutscene(false);
  }
});
coop.attachVoice(voice);

// ==================== ENDLESS SURVIVAL MODE (موجات المقرن اللانهائية) ====================
function startEndlessWave(waveNum) {
  state.endlessWave = waveNum;
  state.endlessSpawnLeft = 4 + waveNum * 2;
  state.endlessTimer = 1.5;
  audio.play('wave_horn', { volume: 0.9 });
  gamepad.rumble(260, 0.5, 0.8);

  // Cycle Khartoum Dynamic Weather every 2 waves!
  const modes = ['clear', 'haboob', 'storm', 'apocalypse'];
  weather.setMode(modes[Math.floor((waveNum - 1) / 2) % modes.length], true);

  document.getElementById('chapter-badge').textContent = `♾️ موجة المقرن #${waveNum}`;
  document.getElementById('obj-text').textContent = waveNum % 5 === 0
    ? `موجة الزعيم #${waveNum}! اقضِ على ملِك الصدع وأتباعه عبر الخرطوم وتوتي!`
    : `اصمد واقضِ على وحوش الموجة #${waveNum} — استخدم البوكس وأكشاك القهوة والشاي!`;

  showSub(`♾️ بدأت الموجة #${waveNum}`, `استعد! وحوش جديدة تندفع في شارع النيل والسوق وجزيرة توتي. مكافأة البقاء +${waveNum * 75} CP!`, 4800);

  if (waveNum > 1) {
    addCash(waveNum * 75, `🏆 نجوت من الموجة #${waveNum - 1}!`);
  }
  // Spawn a Boss every 5th wave!
  if (waveNum % 5 === 0) {
    document.getElementById('boss-wrap').style.display = 'block';
    document.getElementById('boss-fill').style.width = '100%';
    monsters.spawn('boss', state.pos.x, Math.max(-165, state.pos.z - 28));
  }
}

function updateEndlessMode(dt) {
  if (gameMode !== 'endless') return;
  const alive = monsters.monsters.filter((m) => !m.dead).length;

  if (state.endlessSpawnLeft > 0) {
    state.endlessTimer -= dt;
    if (state.endlessTimer <= 0 && alive < 9) {
      state.endlessTimer = Math.max(1.2, 3.2 - state.endlessWave * 0.15);
      state.endlessSpawnLeft--;
      const angle = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * 14;
      const focus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
      const spot = physics.resolveHorizontal(focus.x + Math.cos(angle) * dist, focus.z + Math.sin(angle) * dist, 0.6);
      const roll = Math.random();
      const kind = roll < 0.22 && state.endlessWave >= 2 ? 'impostor' : (roll < 0.55 ? 'mimic' : 'stalker');
      monsters.spawn(kind, spot.x, spot.z);
    }
  } else if (alive === 0) {
    document.getElementById('boss-wrap').style.display = 'none';
    startEndlessWave(state.endlessWave + 1);
  }
}

// ==================== SEQUENTIAL 5-CHAPTER STORY ENGINE & 3D WAYPOINT ====================
function getActiveObjectivePosition() {
  if (gameMode === 'endless') {
    const alive = monsters.monsters.find((m) => !m.dead);
    return alive ? alive.mesh.position : null;
  }
  if (state.chapter === 1) return pickups.find((p) => p.type === 'cell' && p.idx === 0)?.pos || null;
  if (state.chapter === 2) return pickups.find((p) => p.type === 'cell' && p.idx === 1)?.pos || null;
  if (state.chapter === 3) return pickups.find((p) => p.type === 'cell' && p.idx === 2)?.pos || null;
  if (state.chapter === 4) return worldRefs.beacon.pos;
  if (state.chapter === 5) {
    const b = monsters.getBoss();
    return b ? b.mesh.position : worldRefs.beacon.pos;
  }
  return null;
}

function updateWaypointAndLocation() {
  const focusPos = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  const distName = physics.getDistrictName(focusPos.x, focusPos.z);
  document.getElementById('loc-badge').textContent = `📍 ${distName}`;

  const wp = getActiveObjectivePosition();
  if (wp && worldRefs.waypointBeam) {
    const showBeam = gameMode === 'story' && state.chapter <= 4 && !state.siegeStarted;
    worldRefs.waypointBeam.visible = showBeam;
    if (showBeam) {
      worldRefs.waypointBeam.position.set(wp.x, 21, wp.z);
      worldRefs.waypointBeam.material.color.setHex(state.chapter === 4 ? 0x4ade80 : 0x38bdf8);
    }
    const distM = Math.round(Math.hypot(wp.x - focusPos.x, wp.z - focusPos.z));
    document.getElementById('dist-badge').textContent = gameMode === 'endless'
      ? `👹 أقرب وحش: ${distM}م`
      : (state.chapter === 5 ? `👹 الزعيم: ${distM}م` : `🎯 الهدف: ${distM}م`);
  }
}

function updateChapterHUD() {
  if (gameMode === 'endless') return;
  const ch = STORY_CHAPTERS[state.chapter];
  if (!ch) return;
  document.getElementById('chapter-badge').textContent = `⚡ ${ch.badge}`;
  const isCoop = coop.isOnline && coop.connected;
  document.getElementById('obj-text').textContent = isCoop ? ch.objectiveCoop : ch.objectiveSolo;
}

function updateChargeBarUI() {
  const pct = Math.min(100, Math.floor(state.beaconCharge));
  document.getElementById('charge-pct').textContent = `${pct}%`;
  document.getElementById('charge-fill').style.width = `${pct}%`;
}

function advanceToChapter(newChapter, broadcast = true) {
  if (gameMode !== 'story' || newChapter <= state.chapter) return;
  state.chapter = newChapter;
  const ch = STORY_CHAPTERS[newChapter];
  const isCoop = coop.isOnline && coop.connected;

  for (const p of pickups) {
    if (p.type === 'cell') {
      if (p.chapterReq < newChapter && !p.collected) { p.collected = true; p.mesh.visible = false; }
      else if (p.chapterReq === newChapter && !p.collected) { p.mesh.visible = true; }
    }
  }
  state.cells = Math.min(3, newChapter - 1);
  weather.setMode(ch.weather, true);
  updateChapterHUD();
  updateHUD();

  if (newChapter === 2) {
    audio.play('siren', { volume: 0.65 });
    monsters.spawn('mimic', 32, -72);
    monsters.spawn('stalker', 42, -96);
    monsters.spawn('stalker', 22, -98);
  } else if (newChapter === 3) {
    monsters.spawn('mimic', 28, -160);
    monsters.spawn('stalker', 40, -176);
    monsters.spawn('stalker', 22, -178);
  } else if (newChapter === 4) {
    physics.setBridgeUnlocked(true);
    if (worldRefs.bridgeGate) worldRefs.bridgeGate.visible = false;
    worldRefs.beacon.orb.material.color.setHex(0x4ade80);
    worldRefs.beacon.orbGlow.material.map = textures.glowGreen;
    audio.play('thunder', { volume: 0.9 });
    gamepad.rumble(300, 0.6, 0.8);
    monsters.spawn('stalker', -34, -150);
    monsters.spawn('mimic', -64, -148);
    monsters.spawn('stalker', -90, -152);
    monsters.spawn('stalker', -126, -146);
  } else if (newChapter === 5) {
    state.siegeStarted = false;
    state.beaconCharge = 100;
    state.bossActive = true;
    worldRefs.skyBeam.visible = true;
    document.getElementById('charge-wrap').style.display = 'none';
    document.getElementById('boss-wrap').style.display = 'block';
    document.getElementById('boss-fill').style.width = '100%';
    audio.play('boss_roar', { volume: 1.0 });
    gamepad.rumble(450, 0.85, 1.0);
    state.shake = 0.11;
    monsters.spawn('boss', -122, -150);
    monsters.spawn('stalker', -128, -138);
    monsters.spawn('mimic', -128, -162);
  }

  const line = isCoop ? ch.introCoop : ch.introSolo;
  showSub(ch.introSpeaker, line, 7200, true);
  if (broadcast) coop.sendChapter(newChapter, state.beaconCharge, state.siegeStarted);
}

function startTutiSiege(broadcast = true) {
  if (gameMode !== 'story' || state.siegeStarted || state.chapter !== 4) return;
  state.siegeStarted = true;
  state.beaconCharge = 0;
  state.waveTimer = 2.0;
  worldRefs.beacon.collected = true;
  worldRefs.beacon.orb.material.color.setHex(0x38bdf8);
  worldRefs.beacon.orbGlow.material.map = textures.glowCyan;

  document.getElementById('charge-wrap').style.display = 'block';
  updateChargeBarUI();
  audio.play('siren', { volume: 0.72 });
  gamepad.rumble(250, 0.5, 0.75);

  const isCoop = coop.isOnline && coop.connected;
  showSub(
    '📡 حصار جزيرة توتي!',
    isCoop
      ? 'المحطة بدأت تشحن! تحذير: رصدنا «صدى مقلّد» نسخ لبس وصوت صديقك على الجزيرة — دافعوا عن المحطة!'
      : 'المحطة بدأت تشحن (0% → 100%)! الأصداء بتهجم من كبري توتي — اصمد 35 ثانية!',
    6500,
    true
  );

  monsters.spawn('stalker', -120, -144);
  monsters.spawn('stalker', -120, -156);
  if (isCoop && !state.impostorSpawned) {
    state.impostorSpawned = true;
    monsters.spawn('impostor', -116, -150);
  } else {
    monsters.spawn('mimic', -116, -150);
  }
  if (broadcast) coop.sendChapter(4, 0, true);
}

function startDawnCutscene(broadcast = true) {
  if (phase === 'cutscene' || phase === 'end') return;
  if (vehicles.activeVehicle) exitActiveVehicle();
  if (timeShift.active) timeShift.toggle();
  phase = 'cutscene';
  state.cutsceneTimer = 0;
  mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
  shopOpen = false; noteOpen = false;
  document.exitPointerLock?.();

  weather.setMode('clear', false);
  audio.setHaboobVolume(0);
  document.body.classList.add('cutscene');
  document.getElementById('boss-wrap').style.display = 'none';
  document.getElementById('charge-wrap').style.display = 'none';
  document.getElementById('crosshair-wrap').style.display = 'none';
  document.getElementById('scope-overlay').style.display = 'none';
  document.getElementById('touch-controls').style.display = 'none';
  document.getElementById('interact-prompt').style.display = 'none';
  document.getElementById('shop-modal').style.display = 'none';
  weaponRig.visible = false;
  playerAvatar.root.visible = false;

  audio.play('cash', { volume: 1.0 });
  gamepad.rumble(500, 0.5, 0.8);
  showSub('🌅 فجر الخرطوم وتوتي — 05:30', 'انغلق الصدع فوق برج الفاتح! تحركت الساعة بعد 00:00 وعاد النيل يجري من جديد!', 5600, true);
  if (broadcast) coop.sendVictory();
}

// ==================== PERSPECTIVE TOGGLE (1ST PERSON ⇄ 3RD PERSON) ====================
function toggleCameraPerspective() {
  if (vehicles.activeVehicle) return;
  state.thirdPerson = !state.thirdPerson;
  audio.playClick();
  const btn = document.getElementById('cam-hud-btn');
  btn.textContent = state.thirdPerson ? '🎥 منظور 3rd' : '🎥 منظور 1st';
  btn.classList.toggle('on-pill', state.thirdPerson);
  showToast(state.thirdPerson ? '🎥 منظور الشخص الثالث (GTA V)' : '🎥 منظور الشخص الأول (FPS)', '#93c5fd');
}

// ==================== VEHICLE ENTER / EXIT ====================
function enterVehicle(v) {
  if (!v || vehicles.activeVehicle) return;
  vehicles.enter(v);
  state.ads = false; mouseAds = false; touchAds = false;
  state.driveCamOffset = 0;
  weaponRig.visible = false;
  playerAvatar.root.visible = false;
  flashlight.intensity = 0;
  document.getElementById('crosshair-wrap').style.display = 'none';
  document.getElementById('scope-overlay').style.display = 'none';
  document.getElementById('veh-hud').style.display = 'block';
  document.getElementById('veh-name').textContent = v.kind === 'hilux' ? `🛻 ${v.name}` : `🛺 ${v.name}`;
  if (isTouch) {
    document.getElementById('touch-controls').style.display = 'none';
    document.getElementById('drive-touch').style.display = 'block';
  }
  showToast(`🔑 ركبت ${v.name} — ادهس الوحوش!`, '#ffcf6e');
}

function exitActiveVehicle() {
  if (!vehicles.activeVehicle) return;
  const v = vehicles.exit(state.pos);
  state.yaw = v.mesh.rotation.y + Math.PI;
  state.pitch = 0;
  weaponRig.visible = !state.thirdPerson;
  document.getElementById('veh-hud').style.display = 'none';
  document.getElementById('crosshair-wrap').style.display = 'block';
  if (isTouch) {
    document.getElementById('drive-touch').style.display = 'none';
    document.getElementById('touch-controls').style.display = 'block';
  }
  showToast('🚶 نزلت من المركبة', '#93c5fd');
}

// ==================== UI HELPERS ====================
function updatePerkBadgesUI() {
  const el = document.getElementById('perk-pills');
  if (!el) return;
  let htmlStr = '';
  if (perks.hasJabana) htmlStr += '<span class="perk-tag">☕ قهوة جبنة</span>';
  if (perks.hasShai) htmlStr += '<span class="perk-tag shai">🍵 شاي مقنّن</span>';
  if (state.goldSkin) htmlStr += '<span class="perk-tag">✨ سكن كوش</span>';
  el.innerHTML = htmlStr;
}

function updateHUD() {
  document.getElementById('cash-val').textContent = state.cash;
  document.getElementById('c-cells').textContent = `${state.cells}/3`;
  document.getElementById('c-notes').textContent = `${state.notes}/4`;
  document.getElementById('c-kills').textContent = state.kills;
  document.getElementById('c-nades').textContent = state.nades;
  document.getElementById('c-meds').textContent = state.meds;
  document.getElementById('hp-bar').style.width = `${(state.hp / state.maxHp) * 100}%`;
  document.getElementById('arm-bar').style.width = `${(state.armor / state.maxArmor) * 100}%`;
  document.getElementById('ts-bar').style.width = `${timeShift.energy}%`;
  document.getElementById('ammo-txt').textContent = `${currentWpn.mag} / ${currentWpn.reserve}`;
  if (!state.reloading) document.getElementById('wpn-name').textContent = currentWpn.name;
  updatePerkBadgesUI();
}

let toastTimer = null;
function showToast(txt, col = '#fde047') {
  const el = document.getElementById('combat-toast');
  el.textContent = txt;
  el.style.color = col;
  el.style.opacity = '1';
  el.style.transform = 'translate(-50%, -8px)';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translate(-50%, 0)'; }, 1100);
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
function showSub(speaker, text, dur = 5200, speakRadio = false) {
  const box = document.getElementById('subtitle-box');
  document.getElementById('sub-sp').textContent = speaker;
  document.getElementById('sub-tx').textContent = text;
  box.style.opacity = '1';
  clearTimeout(subTimer);
  subTimer = setTimeout(() => { box.style.opacity = '0'; }, dur);
  if (speakRadio) {
    audio.play('radio_beep', { volume: 0.45 });
    voice.speakArabicRadio(text);
  }
}

function addCash(amount, reason = '') {
  state.cash += amount;
  updateHUD();
  if (reason) showToast(`${reason}  +${amount} CP 💰`, '#fde047');
}

// ==================== WEAPONS & COMBAT ====================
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
  if (vehicles.activeVehicle || state.reloading || currentWpn.mag === currentWpn.magSize || currentWpn.reserve <= 0) return;
  state.reloading = true;
  // Sudanese Jabana Coffee Perk makes reload 50% faster!
  state.reloadTimer = perks.hasJabana ? 0.62 : 1.22;
  state.ads = false;
  audio.play('reload', { volume: 0.85, rate: perks.hasJabana ? 1.45 : 1.0 });
  document.getElementById('wpn-name').textContent = perks.hasJabana ? '☕ تعمير فائق...' : 'جاري التعمير...';
}

function useMedkit() {
  if (state.meds <= 0 || state.hp >= state.maxHp) return;
  state.meds--;
  state.hp = Math.min(state.maxHp, state.hp + (perks.hasShai ? 90 : 55));
  audio.play('cash', { volume: 0.7 });
  flashScreen('rgba(34, 197, 94, 0.45)');
  showToast('➕ تم استخدام الإسعاف!', '#4ade80');
  updateHUD();
}

function triggerJump() {
  if (vehicles.activeVehicle || !state.onGround) return;
  state.velY = 6.5;
  state.onGround = false;
  state.crouch = false;
  audio.playFootstep(true, false);
}

function triggerDash() {
  if (vehicles.activeVehicle || state.dashCd > 0) return;
  state.dashCd = perks.hasJabana ? 0.85 : 1.2;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0;
  dir.normalize();
  state.dashVel.copy(dir).multiplyScalar(18.5);
  audio.play('dash', { volume: 0.75 });
  gamepad.rumble(70, 0.25, 0.3);
}

function throwGrenade() {
  if (phase !== 'play' || shopOpen || noteOpen || state.downed || vehicles.activeVehicle || state.nades <= 0) return;
  state.nades--;
  updateHUD();
  audio.play('dash', { volume: 0.65 });

  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const origin = state.pos.clone().addScaledVector(dir, 0.65);

  physics.spawnGrenade(origin, dir, (blastPos) => {
    audio.play('explosion', { volume: 1.0, pitchVar: 0.05 });
    gamepad.rumble(320, 0.75, 1.0);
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
        const dmgVal = 215 * (1 - d / 11);
        const res = monsters.damage(m, dmgVal, false, m.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)), blastPos, 1.4);
        if (m.kind === 'boss') syncBossHealth(m, dmgVal);
        handleMonsterDamageUI(m, res.killed, false, res.enragedNow);
      }
    }
  });
}

function syncBossHealth(boss, dmgDealt) {
  if (!coop.connected) return;
  if (coop.isHost) coop.sendBossHp(Math.max(0, boss.hp), boss.maxHp);
  else coop.sendBossDamage(dmgDealt);
}

function handleMonsterDamageUI(monster, killed, isHead, enragedNow = false, wasRoadkill = false) {
  if (monster.kind === 'boss') {
    document.getElementById('boss-fill').style.width = `${Math.max(0, (monster.hp / monster.maxHp) * 100)}%`;
    if (enragedNow && !state.bossEnraged) {
      state.bossEnraged = true;
      weather.setMode('apocalypse', true);
      weather.triggerLightning(state.pos);
      audio.play('boss_roar', { volume: 1.0 });
      gamepad.rumble(420, 0.8, 1.0);
      state.shake = 0.1;
      showSub('🔥 غضب ملِك الصدع!', 'استعرّت عاصفة الصدع الحمراء وتضاعفت سرعة الزعيم!', 5500, true);
      monsters.spawn('mimic', -128, -138);
      monsters.spawn('mimic', -128, -162);
    }
  }
  if (!killed) return;

  state.kills++;
  const bonus = isHead ? 40 : (wasRoadkill ? 30 : 0);
  audio.play('cash', { volume: 0.72 });
  const msg = wasRoadkill
    ? '🛻 دهس أسطوري بالمركبة!'
    : (monster.kind === 'impostor' ? '👤 كشفت ودمّرت الصدى المقلّد!' : (isHead ? '💀 إصابة رأس قاتلة!' : '👹 سقط الوحش!'));
  addCash(monster.cashReward + bonus, msg);

  if (monster.kind !== 'boss' && Math.random() < 0.5) {
    spawnPickup(Math.random() < 0.72 ? 'ammo' : 'med', new THREE.Vector3(monster.mesh.position.x, 0.42, monster.mesh.position.z));
  }
  if (monster.kind === 'boss') {
    document.getElementById('boss-wrap').style.display = 'none';
    if (gameMode === 'story') startDawnCutscene(true);
    else showToast('🏆 تم إسقاط زعيم الموجة! (+500 CP)', '#4ade80');
  }
}

function fireWeapon() {
  if (phase !== 'play' || shopOpen || noteOpen || state.downed || vehicles.activeVehicle || state.reloading || state.fireCd > 0) return;
  if (currentWpn.mag <= 0) { audio.playClick(); startReload(); return; }

  currentWpn.mag--;
  state.fireCd = currentWpn.rate * (state.goldSkin ? 0.85 : 1.0);
  state.recoil = currentWpn.recoilAmt;
  state.shake = 0.017 * currentWpn.recoilAmt;
  audio.play(currentWpn.id, { volume: 0.92, pitchVar: 0.035 });
  gamepad.rumble(currentWpn.id === 'akm' ? 65 : 150, 0.35, currentWpn.id === 'akm' ? 0.4 : 0.85);
  updateHUD();

  const ejectPos = new THREE.Vector3(0.32, -0.17, -0.34).applyMatrix4(camera.matrixWorld);
  const rightVec = new THREE.Vector3(1, 0.25, -0.1).applyQuaternion(camera.quaternion);
  physics.spawnShell(ejectPos, rightVec);

  const mFlash = wpnMeshes[currentWpn.id].userData.flash;
  mFlash.visible = !state.thirdPerson;
  const muzzlePos = new THREE.Vector3();
  if (state.thirdPerson) {
    muzzlePos.copy(state.pos).add(new THREE.Vector3(0, -0.15, 0));
  } else {
    mFlash.getWorldPosition(muzzlePos);
  }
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
        if (m.kind === 'boss') syncBossHealth(m, dmg);
        handleMonsterDamageUI(m, res.killed, isHead, res.enragedNow);
        physics.spawnTracer(muzzlePos, h.point, isHead ? 0xff4444 : (currentWpn.id === 'sniper' ? 0x38bdf8 : 0xffcf6e));
      }
    }

    if (!hitHandled && (isTouch || gamepad.connected) && p === 0) {
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      let bestDot = 0.976;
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
        const dmg = currentWpn.dmg * state.dmgMult;
        const res = monsters.damage(bestM, dmg, false, pt, state.pos, currentWpn.id === 'shotgun' ? 0.7 : 0);
        if (bestM.kind === 'boss') syncBossHealth(bestM, dmg);
        handleMonsterDamageUI(bestM, res.killed, false, res.enragedNow);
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

// ==================== CASHPOINT SHOP (WITH KUSHITE GOLD WEAPON SKIN!) ====================
function renderShop() {
  document.getElementById('shop-cash').textContent = state.cash;
  const grid = document.getElementById('shop-grid');
  const catalog = [
    {
      name: '🔫 شوتقن المقرن (M870)', desc: '6 شظايا مدمّرة قريبة المدى ودفع للوحوش',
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
      name: '✨ سكن كوش الذهبي', desc: 'يطلي جميع أسلحتك بذهب كوش المنقوش +15% سرعة إطلاق',
      cost: 350, owned: state.goldSkin, isUpgrade: true,
      action: () => {
        if (!state.goldSkin && state.cash >= 350) {
          state.cash -= 350;
          state.goldSkin = true;
          applyGoldSkin();
          playerAvatar.setGoldSkin(true, textures.gunKushGold);
          audio.play('perk_drink');
          showToast('✨ تم تجهيز سكن كوش الذهبي لجميع الأسلحة!', '#fde047');
          renderShop();
        }
      }
    },
    {
      name: `⚡ تطوير الضرر (م${state.dmgLevel})`, desc: 'يزيد قوة طلقات جميع أسلحتك +25%',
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
      name: '📦 ذخيرة + قنابل + علاج', desc: 'تعبئة كاملة للذخيرة + 2 قنبلة + 1 إسعاف',
      cost: 120, owned: false,
      action: () => {
        if (state.cash >= 120) {
          state.cash -= 120;
          weapons.akm.reserve += 90; weapons.shotgun.reserve += 24; weapons.sniper.reserve += 15;
          state.nades += 2; state.meds += 1;
          audio.play('reload'); renderShop();
        }
      }
    }
  ];

  grid.innerHTML = '';
  shopCatalogActions = [];
  catalog.forEach((it, idx) => {
    const card = document.createElement('div');
    card.className = 's-item' + (it.owned ? ' owned' : '') + (gamepad.connected && idx === shopFocusIdx ? ' pad-focus' : '');
    const done = it.owned && it.isUpgrade;
    const label = it.active ? 'مُجهّز حالياً ✓' : (it.owned ? (done ? 'مكتمل ✓' : 'تجهيز السلاح') : `شراء (${it.cost} CP)`);
    const disabled = it.active || done || (!it.owned && state.cash < it.cost);
    card.innerHTML = `<div><div class="s-name">${it.name}</div><div class="s-desc">${it.desc}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 's-buy' + (it.owned ? ' equip' : '');
    btn.textContent = label;
    btn.disabled = disabled;
    const runBuy = () => { if (!disabled) { it.action(); updateHUD(); } };
    btn.addEventListener('click', runBuy);
    shopCatalogActions.push(runBuy);
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

function toggleShop(force) {
  if (phase !== 'play' || noteOpen) return;
  shopOpen = (typeof force === 'boolean') ? force : !shopOpen;
  document.getElementById('shop-modal').style.display = shopOpen ? 'flex' : 'none';
  if (shopOpen) {
    mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
    document.exitPointerLock?.();
    renderShop();
  } else if (!isTouch && !gamepad.connected) {
    canvas.requestPointerLock?.();
  }
}

function closeLoreNote() {
  noteOpen = false;
  document.getElementById('note-modal').style.display = 'none';
  if (!isTouch && !gamepad.connected) canvas.requestPointerLock?.();
}
document.getElementById('close-note-btn').onclick = closeLoreNote;

// ==================== INTERACTIONS (PICKUPS, PERK KIOSKS, CASSETTES, BEACON & VEHICLES) ====================
let activePickup = null;
let nearPerk = null;
let nearVehicle = null;
let lastPromptText = '';

function checkInteractables() {
  if (vehicles.activeVehicle) {
    activePickup = null; nearPerk = null; nearVehicle = null;
    if (lastPromptText !== '') {
      lastPromptText = '';
      document.getElementById('interact-prompt').style.display = 'none';
      document.getElementById('t-interact').style.display = 'none';
    }
    return;
  }

  activePickup = null;
  let best = 4.2;
  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    if (p.collected) continue;
    if (p.type === 'cell' && (gameMode === 'endless' || p.chapterReq > state.chapter)) continue;
    if (p.type === 'beacon' && gameMode === 'endless') continue;
    const d = Math.hypot(state.pos.x - p.pos.x, state.pos.z - p.pos.z);
    if ((p.type === 'ammo' || p.type === 'med') && d < 2.2) {
      collectPickup(p);
      continue;
    }
    if (d < best) { best = d; activePickup = p; }
  }

  nearPerk = !activePickup ? perks.findNearby(state.pos, 4.2) : null;
  nearVehicle = (!activePickup && !nearPerk) ? vehicles.findNearest(state.pos, 4.6) : null;

  const keyHint = isTouch ? '' : (gamepad.connected ? '[△] ' : '[E] ');
  let txt = '';
  if (activePickup) txt = `${keyHint}${activePickup.label}`;
  else if (nearPerk) txt = `${keyHint}${nearPerk.label}`;
  else if (nearVehicle) txt = `${keyHint}قيادة ${nearVehicle.name} 🛻`;

  if (txt !== lastPromptText) {
    lastPromptText = txt;
    const pr = document.getElementById('interact-prompt');
    const ti = document.getElementById('t-interact');
    if (txt) {
      pr.textContent = txt;
      pr.style.display = 'block';
      ti.textContent = nearVehicle ? 'قيادة 🛻' : (nearPerk ? 'شراء ☕' : 'التقاط');
      ti.style.display = 'flex';
    } else {
      pr.style.display = 'none';
      ti.style.display = 'none';
    }
  }
}

function handleContextInteract() {
  if (vehicles.activeVehicle) { exitActiveVehicle(); return; }
  if (activePickup) { collectPickup(activePickup); return; }
  if (nearPerk) {
    if (state.cash < nearPerk.cost) {
      audio.playClick();
      showToast(`⚠️ تحتاج ${nearPerk.cost} CP لشراء هذه التقوية!`, '#fca5a5');
      return;
    }
    state.cash -= nearPerk.cost;
    audio.play('perk_drink', { volume: 0.95 });
    gamepad.rumble(140, 0.3, 0.5);
    if (nearPerk.perkId === 'jabana') {
      perks.hasJabana = true;
      showSub('☕ قهوة جبنة سودانية أصيلة!', 'نشاط خارق! زادت سرعتك +25% وسرعة التعمير +50% طوال المعركة!', 4800);
    } else {
      perks.hasShai = true;
      state.maxHp = 200;
      state.hp = 200;
      showSub('🍵 شاي مقنّن بالنعناع!', 'تضاعفت صحتك القصوى إلى 200 مع تجدد ذاتي مستمر للصحة!', 4800);
    }
    updateHUD();
    return;
  }
  if (nearVehicle) enterVehicle(nearVehicle);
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
  } else if (p.type === 'note') {
    p.collected = true; p.mesh.visible = false;
    state.notes++;
    addCash(75, '📼 شريط قصة!');
    const lore = STORY_CASSETTES[p.idx];
    if (lore) {
      document.getElementById('note-tag').textContent = lore.tag;
      document.getElementById('note-title').textContent = lore.title;
      document.getElementById('note-body').textContent = lore.body;
      document.getElementById('note-modal').style.display = 'flex';
      noteOpen = true;
      mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
      document.exitPointerLock?.();
    }
  } else if (p.type === 'cell') {
    if (gameMode !== 'story' || p.chapterReq > state.chapter) return;
    p.collected = true; p.mesh.visible = false;
    audio.play('cash', { volume: 0.9 });
    const reward = p.idx === 0 ? 150 : (p.idx === 1 ? 180 : 220);
    addCash(reward, p.idx === 2 ? '🗝️ مفتاح كبري توتي + خلية #3!' : `⚡ خلية طاقة #${p.idx + 1}!`);
    advanceToChapter(state.chapter + 1, true);
  } else if (p.type === 'beacon') {
    if (gameMode !== 'story') return;
    if (state.chapter < 4) {
      audio.playClick();
      showSub('📡 محطة إرسال توتي', 'أكمل فصول القصة أولاً لتشغيل المحطة!', 3200);
    } else if (state.chapter === 4 && !state.siegeStarted) {
      startTutiSiege(true);
    }
  }
}

// ==================== CHAPTER 4 TUTI ISLAND SIEGE UPDATER ====================
let lastChargeNet = 0;
function updateChapter4Siege(dt, elapsed) {
  if (gameMode !== 'story' || state.chapter !== 4 || !state.siegeStarted) return;

  const focusPos = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  const distToBeacon = Math.hypot(focusPos.x - worldRefs.beacon.pos.x, focusPos.z - worldRefs.beacon.pos.z);
  const chargeRate = distToBeacon < 34 ? (100 / 35) : (100 / 48);

  if (!coop.connected || coop.isHost) {
    state.beaconCharge = Math.min(100, state.beaconCharge + chargeRate * dt);
    updateChargeBarUI();

    if (coop.connected && elapsed - lastChargeNet > 0.35) {
      lastChargeNet = elapsed;
      coop.sendChapter(4, state.beaconCharge, true);
    }

    state.waveTimer -= dt;
    if (state.waveTimer <= 0 && monsters.monsters.length < 7) {
      state.waveTimer = 9.0;
      const sz = -150 + (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 10);
      monsters.spawn(Math.random() < 0.45 ? 'mimic' : 'stalker', -114, sz);
    }

    if (state.beaconCharge >= 100) {
      advanceToChapter(5, true);
    }
  }
}

// ==================== DRIVING & ON-FOOT PLAYER UPDATE (FPS + TPS!) ====================
function updateDriving(dt, elapsed, pad) {
  let throttle = (keys['KeyW'] || keys['ArrowUp'] || driveTouch.gas) ? 1 : 0;
  let brake    = (keys['KeyS'] || keys['ArrowDown'] || driveTouch.brake) ? 1 : 0;
  let steer    = 0;
  if (keys['KeyA'] || keys['ArrowLeft'] || driveTouch.left) steer -= 1;
  if (keys['KeyD'] || keys['ArrowRight'] || driveTouch.right) steer += 1;
  let handbrake = !!keys['Space'];

  if (pad) {
    if (pad.fire) throttle = 1;
    if (pad.ads) brake = 1;
    if (Math.abs(pad.moveX) > 0.05) steer = pad.moveX;
    if (pad.jump) handbrake = true;
    if (pad.crouch) vehicles.honk();
    if (pad.timeshift) timeShift.toggle();
    if (pad.lookX !== 0) state.driveCamOffset -= pad.lookX * 1.9 * dt;
    else state.driveCamOffset = THREE.MathUtils.lerp(state.driveCamOffset, 0, dt * 3.5);
    if (pad.interact) { exitActiveVehicle(); return; }
  } else {
    state.driveCamOffset = THREE.MathUtils.lerp(state.driveCamOffset, 0, dt * 3.5);
  }

  const vehState = vehicles.update(
    dt,
    { throttle, brake, steer, handbrake, camYawOffset: state.driveCamOffset },
    camera,
    monsters,
    (m, ramDmg, vehPos) => {
      gamepad.rumble(220, 0.75, 0.95);
      showHitmarker(true);
      const res = monsters.damage(m, ramDmg, false, m.mesh.position.clone().add(new THREE.Vector3(0, 1.1, 0)), vehPos, 3.2);
      if (m.kind === 'boss') syncBossHealth(m, ramDmg);
      handleMonsterDamageUI(m, res.killed, false, res.enragedNow, true);
    },
    (impactSpd) => {
      gamepad.rumble(180, 0.5, Math.min(1, impactSpd / 18));
      state.shake = 0.06;
    }
  );

  if (vehState) {
    state.pos.set(vehState.pos.x, 1.72, vehState.pos.z);
    state.yaw = vehState.rotY + Math.PI;
    document.getElementById('veh-kmh').textContent = String(vehState.kmh);

    for (const p of pickups) {
      if (p.collected) continue;
      if (p.type === 'cell' && (gameMode === 'endless' || p.chapterReq > state.chapter)) continue;
      const d = Math.hypot(vehState.pos.x - p.pos.x, vehState.pos.z - p.pos.z);
      if (d < 3.6 && p.type !== 'note') {
        if (p.type === 'beacon') {
          if (gameMode === 'story' && state.chapter === 4 && !state.siegeStarted) startTutiSiege(true);
        } else {
          collectPickup(p);
        }
      }
    }

    if (coop.connected && elapsed - lastVehNet > 0.05) {
      lastVehNet = elapsed;
      coop.sendVehicle(vehState.id, vehState.pos.x, vehState.pos.z, vehState.rotY);
    }
    coop.sendTransform(elapsed, state.pos, state.yaw, true, state.hp, state.kills, state.cash, false, true);
  }
}

function updatePlayer(dt, elapsed, pad) {
  // Shai Muqannan Perk passive HP regeneration (+3.5 HP/sec!)
  if (perks.hasShai && !state.downed && state.hp > 0 && state.hp < state.maxHp) {
    state.hp = Math.min(state.maxHp, state.hp + 3.5 * dt);
    document.getElementById('hp-bar').style.width = `${(state.hp / state.maxHp) * 100}%`;
  }

  if (vehicles.activeVehicle) {
    playerAvatar.root.visible = false;
    updateDriving(dt, elapsed, pad);
    return;
  }

  if (state.downed) {
    state.respawnTimer -= dt;
    if (state.respawnTimer <= 0) {
      state.downed = false;
      state.hp = Math.round(state.maxHp * 0.75);
      state.armor = 30;
      const fPos = coop.getFriendPos();
      if (fPos) {
        const res = physics.resolveHorizontal(fPos.x + 1.4, fPos.z + 1.4, 0.55);
        state.pos.set(res.x, 1.72, res.z);
      }
      flashScreen('rgba(34, 197, 94, 0.55)');
      showToast('⚡ عُدت إلى المعركة بجانب صديقك!', '#4ade80');
      updateHUD();
    }
    coop.sendTransform(elapsed, state.pos, state.yaw, false, 0, state.kills, state.cash, true, false);
    return;
  }

  let fwd = 0;
  let str = 0;
  if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
  if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
  if (keys['KeyA'] || keys['ArrowLeft']) str -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) str += 1;
  if (Math.abs(joy.y) > 0.06) fwd -= joy.y;
  if (Math.abs(joy.x) > 0.06) str += joy.x;

  let padFire = false;
  let padAds = false;
  let padSprint = false;
  if (pad) {
    if (Math.abs(pad.moveY) > 0.05) fwd -= pad.moveY;
    if (Math.abs(pad.moveX) > 0.05) str += pad.moveX;

    const lookSens = state.ads ? 1.55 : 2.85;
    if (pad.lookX !== 0) state.yaw -= pad.lookX * lookSens * dt;
    if (pad.lookY !== 0) state.pitch = Math.max(-1.18, Math.min(1.18, state.pitch - pad.lookY * lookSens * 0.72 * dt));

    padFire = pad.fire;
    padAds = pad.ads;
    padSprint = pad.sprint;

    if (padAds && gamepad.prefs.aimAssist && Math.abs(pad.lookX) < 0.35 && Math.abs(pad.lookY) < 0.35) {
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      let bestDot = 0.84;
      let targetPos = null;
      for (let i = 0; i < monsters.monsters.length; i++) {
        const m = monsters.monsters[i];
        if (m.dead) continue;
        const tp = new THREE.Vector3(m.mesh.position.x, 1.38 * m.scale, m.mesh.position.z);
        const diff = tp.clone().sub(camera.position);
        const dist = diff.length();
        if (dist > 46 || dist < 1.2) continue;
        const dot = camDir.dot(diff.normalize());
        if (dot > bestDot) { bestDot = dot; targetPos = tp; }
      }
      if (targetPos) {
        const dx = targetPos.x - state.pos.x;
        const dy = targetPos.y - state.pos.y;
        const dz = targetPos.z - state.pos.z;
        const desiredYaw = Math.atan2(-dx, -dz);
        const horiz = Math.hypot(dx, dz);
        const desiredPitch = Math.max(-1.1, Math.min(1.1, Math.atan2(dy, horiz)));
        let yawDiff = desiredYaw - state.yaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        state.yaw += yawDiff * Math.min(1, dt * 11.5);
        state.pitch = THREE.MathUtils.lerp(state.pitch, desiredPitch, Math.min(1, dt * 11.5));
      }
    }

    if (pad.jump) triggerJump();
    if (pad.reload) startReload();
    if (pad.interact) handleContextInteract();
    if (pad.swapWeapon) cycleWeapon();
    if (pad.dash) triggerDash();
    if (pad.crouch) state.crouch = !state.crouch;
    if (pad.centerCam) { state.pitch = 0; gamepad.recenter(); showToast('🎯 تم تصفير مستوى النظر للأمام', '#93c5fd'); }
    if (pad.grenade) throwGrenade();
    if (pad.flashlight) { state.flashOn = !state.flashOn; audio.playClick(); }
    if (pad.heal) useMedkit();
    if (pad.timeshift) timeShift.toggle();
    if (pad.camToggle) toggleCameraPerspective();
  }

  state.ads = mouseAds || touchAds || padAds;

  const mag = Math.hypot(fwd, str);
  const moving = mag > 0.08;
  const sprinting = !state.ads && !state.crouch && (keys['ShiftLeft'] || keys['ShiftRight'] || padSprint || (isTouch && joy.y < -0.78)) && moving;

  // Apply Sudanese Jabana Coffee (+25%) & Kushite Time-Shift (+24%) speed boosts!
  const speedMult = (perks.hasJabana ? 1.25 : 1.0) * timeShift.getPlayerSpeedBoost();
  const spd = (state.ads ? 3.4 : (state.crouch ? 2.8 : (sprinting ? 8.3 : 5.5))) * speedMult;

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

  if (state.dashVel.lengthSq() > 0.2) {
    const resolved = physics.resolveHorizontal(state.pos.x + state.dashVel.x * dt, state.pos.z + state.dashVel.z * dt, 0.52);
    state.pos.x = resolved.x;
    state.pos.z = resolved.z;
    state.dashVel.multiplyScalar(Math.pow(0.04, dt));
  }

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

  const targetFov = state.ads ? currentWpn.adsFov : (timeShift.active ? 80 : (sprinting ? 77 : 72));
  if (Math.abs(camera.fov - targetFov) > 0.15) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 14);
    camera.updateProjectionMatrix();
  }
  const scoped = state.ads && currentWpn.id === 'sniper';
  if (scoped !== lastScoped) {
    lastScoped = scoped;
    document.getElementById('scope-overlay').style.display = scoped ? 'block' : 'none';
    document.getElementById('crosshair-wrap').style.display = scoped ? 'none' : 'block';
  }
  weaponRig.visible = !scoped && !state.thirdPerson;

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

  if ((mouseDown || touchFiring || padFire) && (currentWpn.auto || state.fireCd <= 0)) fireWeapon();

  state.shake = Math.max(0, state.shake - dt * 0.26);
  const shX = (Math.random() - 0.5) * state.shake;
  const shY = (Math.random() - 0.5) * state.shake;

  // Position Camera in 1st-Person OR Over-the-Shoulder 3rd-Person (TPS)!
  if (state.thirdPerson && !scoped) {
    const camBack = state.ads ? 1.85 : 3.1;
    const camRight = 0.62;
    const sY = Math.sin(state.yaw);
    const cY = Math.cos(state.yaw);
    const rawCamX = state.pos.x + sY * camBack + cY * camRight;
    const rawCamZ = state.pos.z + cY * camBack - sY * camRight;
    const safeCam = physics.resolveHorizontal(rawCamX, rawCamZ, 0.45);
    camera.position.set(safeCam.x + shX, state.pos.y + 0.42 - Math.sin(state.pitch) * 1.1 + shY, safeCam.z);
    camera.rotation.set(state.pitch + state.recoil * 0.018, state.yaw, 0, 'YXZ');
  } else {
    camera.position.set(
      state.pos.x + shX,
      state.pos.y + (moving && state.onGround ? Math.sin(state.bob) * 0.045 : 0) + shY,
      state.pos.z
    );
    camera.rotation.set(state.pitch + state.recoil * 0.022, state.yaw, 0, 'YXZ');
  }

  playerAvatar.update(dt, {
    visible: state.thirdPerson && !scoped,
    pos: state.pos,
    yaw: state.yaw,
    pitch: state.pitch,
    moving,
    sprinting,
    crouch: state.crouch,
    ads: state.ads
  });

  flashlight.intensity = state.flashOn ? 68 : 0;
  coop.sendTransform(elapsed, state.pos, state.yaw, state.flashOn, state.hp, state.kills, state.cash, state.downed, false);
}

// ==================== RADAR MINIMAP ====================
const mapC = document.getElementById('minimap');
const mapCtx = mapC.getContext('2d');
let lastMap = 0;

function drawMinimap(elapsed) {
  if (elapsed - lastMap < 0.1) return;
  lastMap = elapsed;
  mapCtx.clearRect(0, 0, 96, 96);
  mapCtx.fillStyle = timeShift.active ? 'rgba(32, 22, 4, 0.92)' : 'rgba(4, 14, 12, 0.92)';
  mapCtx.fillRect(0, 0, 96, 96);
  mapCtx.strokeStyle = 'rgba(245, 185, 66, 0.3)';
  mapCtx.lineWidth = 1;
  mapCtx.beginPath();
  mapCtx.arc(48, 48, 22, 0, Math.PI * 2);
  mapCtx.arc(48, 48, 42, 0, Math.PI * 2);
  mapCtx.stroke();

  const sY = Math.sin(state.yaw);
  const cY = Math.cos(state.yaw);
  const sc = 0.72;
  const toRadar = (wx, wz) => {
    const dx = wx - state.pos.x;
    const dz = wz - state.pos.z;
    return { x: 48 + (dx * cY - dz * sY) * sc, y: 48 + (dx * sY + dz * cY) * sc };
  };
  const dot = (wx, wz, col, r, clampEdge = false) => {
    const p = toRadar(wx, wz);
    const d = Math.hypot(p.x - 48, p.y - 48);
    if (d > 42) {
      if (!clampEdge) return;
      p.x = 48 + ((p.x - 48) / d) * 41;
      p.y = 48 + ((p.y - 48) / d) * 41;
    }
    mapCtx.fillStyle = col;
    mapCtx.beginPath();
    mapCtx.arc(p.x, p.y, r, 0, Math.PI * 2);
    mapCtx.fill();
  };

  for (const v of vehicles.vehicles) {
    if (v === vehicles.activeVehicle) continue;
    const p = toRadar(v.mesh.position.x, v.mesh.position.z);
    if (Math.hypot(p.x - 48, p.y - 48) <= 42) {
      mapCtx.fillStyle = '#fde047';
      mapCtx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
    }
  }
  for (const k of perks.kiosks) dot(k.pos.x, k.pos.z, '#a855f7', 2.8, false);

  const wp = getActiveObjectivePosition();
  if (wp) dot(wp.x, wp.z, gameMode === 'endless' ? '#ef4444' : (state.chapter === 4 ? '#4ade80' : '#38bdf8'), 4.6, true);

  const fPos = coop.getFriendPos();
  if (fPos) dot(fPos.x, fPos.z, '#4ade80', 3.8, true);

  for (const m of monsters.monsters) {
    if (!m.dead) dot(m.mesh.position.x, m.mesh.position.z, m.kind === 'boss' ? '#ff0044' : (m.kind === 'impostor' ? '#f59e0b' : '#ef4444'), m.kind === 'boss' ? 4.8 : 2.6, false);
  }
  mapCtx.fillStyle = '#fff';
  mapCtx.beginPath();
  mapCtx.moveTo(48, 43);
  mapCtx.lineTo(44, 51);
  mapCtx.lineTo(52, 51);
  mapCtx.closePath();
  mapCtx.fill();
}

// ==================== QUALITY, START & END ====================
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

function startGame(mode = 'story') {
  gameMode = mode;
  audio.init();
  document.getElementById('start-screen').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  document.getElementById('crosshair-wrap').style.display = 'block';
  if (isTouch) document.getElementById('touch-controls').style.display = 'block';
  else if (!gamepad.connected) canvas.requestPointerLock?.();

  phase = 'play';
  weaponRig.visible = !state.thirdPerson;

  if (gameMode === 'endless') {
    // Unlock ALL 4 Districts + Tuti Bridge immediately for Endless Survival!
    physics.setBridgeUnlocked(true);
    if (worldRefs.bridgeGate) worldRefs.bridgeGate.visible = false;
    for (const p of pickups) {
      if (p.type === 'cell') { p.collected = true; p.mesh.visible = false; }
    }
    state.cash = 250;
    startEndlessWave(1);
  } else {
    updateChapterHUD();
    const ch1 = STORY_CHAPTERS[1];
    const isCoop = coop.isOnline && coop.connected;
    showSub(ch1.introSpeaker, isCoop ? ch1.introCoop : ch1.introSolo, 7200, true);
  }
  updateHUD();
}

function triggerEnd(win) {
  if (vehicles.activeVehicle) exitActiveVehicle();
  if (timeShift.active) timeShift.toggle();
  phase = 'end';
  mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
  audio.setHaboobVolume(0);
  document.body.classList.remove('cutscene');
  document.exitPointerLock?.();

  const modeLabel = gameMode === 'endless'
    ? 'موجات لانهائية'
    : (coop.isOnline ? 'أونلاين Co-op' : 'القصة (5 فصول)');
  const waveOrCh = gameMode === 'endless' ? state.endlessWave : state.chapter;

  saveCareer(state.cash, state.kills, win, gameMode === 'endless' ? state.endlessWave : 0);
  leaderboard.submitScore({
    name: getPlayerName(),
    mode: modeLabel,
    score: state.cash,
    kills: state.kills,
    wave: waveOrCh
  });

  document.getElementById('hud').style.display = 'none';
  document.getElementById('veh-hud').style.display = 'none';
  document.getElementById('drive-touch').style.display = 'none';
  document.getElementById('touch-controls').style.display = 'none';
  document.getElementById('crosshair-wrap').style.display = 'none';
  document.getElementById('scope-overlay').style.display = 'none';
  document.getElementById('interact-prompt').style.display = 'none';
  document.getElementById('shop-modal').style.display = 'none';
  document.getElementById('note-modal').style.display = 'none';
  document.getElementById('end-screen').style.display = 'flex';

  if (gameMode === 'endless') {
    document.getElementById('end-badge').textContent = `♾️ وصلت إلى الموجة #${state.endlessWave} • رصيدك: ${state.cash} CP`;
    document.getElementById('end-title').textContent = 'انتهت ملحمة البقاء!';
    document.getElementById('end-desc').textContent = `تم تسجيل اسمك (${getPlayerName()}) في لوحة أبطال الخرطوم! قضيت على ${state.kills} وحشاً عبر شوارع الخرطوم وتوتي.`;
  } else {
    const ending = buildEndingContent({
      win,
      isOnline: coop.isOnline,
      kills: state.kills,
      cash: state.cash,
      friendKills: coop.friendStats.kills,
      cassettesFound: state.notes
    });
    document.getElementById('end-badge').textContent = ending.badge;
    document.getElementById('end-title').textContent = ending.title;
    document.getElementById('end-desc').textContent = ending.desc;
  }
}

// ==================== HUD & MENU BUTTON LISTENERS ====================
document.getElementById('btn-play').onclick = () => startGame('story');
document.getElementById('btn-endless').onclick = () => startGame('endless');
document.getElementById('btn-retry').onclick = () => location.reload();
document.getElementById('open-shop-btn').onclick = () => toggleShop(true);
document.getElementById('close-shop-btn').onclick = () => toggleShop(false);
document.getElementById('ts-hud-btn').onclick = () => timeShift.toggle();
document.getElementById('cam-hud-btn').onclick = toggleCameraPerspective;
document.getElementById('mic-hud-btn').onclick = () => voice.toggleMic(coop.peer, coop.remotePeerId);
document.getElementById('vo-hud-btn').onclick = (e) => {
  voice.voiceOverEnabled = !voice.voiceOverEnabled;
  e.currentTarget.classList.toggle('on-pill', voice.voiceOverEnabled);
  if (!voice.voiceOverEnabled && window.speechSynthesis) window.speechSynthesis.cancel();
  showToast(voice.voiceOverEnabled ? '🗣️ صوت الراديو العربي مفعّل' : '🔇 تم كتم صوت الراديو', '#cbd5e1');
};

document.getElementById('btn-host').onclick = () => coop.host(() => startGame('story'));
document.getElementById('btn-join').onclick = () => {
  const code = document.getElementById('join-code').value.trim();
  if (code.length !== 4) {
    document.getElementById('coop-msg').textContent = 'أدخل كود الغرفة المكوّن من 4 أرقام.';
    return;
  }
  coop.join(code, () => startGame('story'));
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
  if (phase !== 'play' || padModalOpen) return;
  if (noteOpen) {
    if (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'Space') closeLoreNote();
    return;
  }
  if (e.code === 'KeyB') { toggleShop(); return; }
  if (shopOpen) { if (e.code === 'Escape') toggleShop(false); return; }
  if (e.code === 'KeyT') { timeShift.toggle(); return; }
  if (e.code === 'KeyP') { toggleCameraPerspective(); return; }
  if (e.code === 'KeyE') { handleContextInteract(); return; }
  if (e.code === 'KeyH' && vehicles.activeVehicle) { vehicles.honk(); return; }
  if (vehicles.activeVehicle) return;

  if (e.code === 'KeyR') startReload();
  if (e.code === 'KeyQ') useMedkit();
  if (e.code === 'KeyG') throwGrenade();
  if (e.code === 'KeyF') { state.flashOn = !state.flashOn; audio.playClick(); }
  if (e.code === 'KeyC') { state.crouch = !state.crouch; }
  if (e.code === 'KeyV') triggerDash();
  if (e.code === 'Space') { e.preventDefault(); triggerJump(); }
  if (e.code === 'Digit1') selectWeapon('akm');
  if (e.code === 'Digit2') selectWeapon('shotgun');
  if (e.code === 'Digit3') selectWeapon('sniper');
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  if (phase !== 'play' || shopOpen || noteOpen || padModalOpen || isTouch) return;
  if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
  if (vehicles.activeVehicle) return;
  if (e.button === 0) { mouseDown = true; fireWeapon(); }
  if (e.button === 2) { mouseAds = true; state.ads = true; }
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseDown = false;
  if (e.button === 2) { mouseAds = false; state.ads = touchAds; }
});
window.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === canvas && phase === 'play' && !shopOpen && !noteOpen && !padModalOpen) {
    if (vehicles.activeVehicle) {
      state.driveCamOffset = THREE.MathUtils.clamp(state.driveCamOffset - e.movementX * 0.0025, -1.2, 1.2);
      return;
    }
    const sens = state.ads ? 0.0011 : 0.0022;
    state.yaw -= e.movementX * sens;
    state.pitch = Math.max(-1.28, Math.min(1.28, state.pitch - e.movementY * sens));
    state.swayX = THREE.MathUtils.clamp(state.swayX - e.movementX * 0.0004, -0.04, 0.04);
    state.swayY = THREE.MathUtils.clamp(state.swayY + e.movementY * 0.0004, -0.03, 0.03);
  }
});

// Mobile Multi-Touch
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
    if (t.identifier === lId && phase === 'play' && !shopOpen && !noteOpen && !padModalOpen) {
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
document.getElementById('t-ads').onclick = (e) => { touchAds = !touchAds; state.ads = touchAds; e.currentTarget.classList.toggle('on', touchAds); };
document.getElementById('t-reload').onclick = startReload;
document.getElementById('t-heal').onclick = useMedkit;
document.getElementById('t-jump').onclick = triggerJump;
document.getElementById('t-dash').onclick = triggerDash;
document.getElementById('t-nade').onclick = throwGrenade;
document.getElementById('t-swap').onclick = cycleWeapon;
document.getElementById('t-ts').onclick = () => timeShift.toggle();
document.getElementById('t-cam').onclick = toggleCameraPerspective;
document.getElementById('t-interact').onclick = handleContextInteract;

function bindHoldBtn(id, prop) {
  const el = document.getElementById(id);
  el.addEventListener('touchstart', (e) => { e.preventDefault(); driveTouch[prop] = true; });
  el.addEventListener('touchend', () => { driveTouch[prop] = false; });
  el.addEventListener('touchcancel', () => { driveTouch[prop] = false; });
  el.addEventListener('mousedown', () => { driveTouch[prop] = true; });
  el.addEventListener('mouseup', () => { driveTouch[prop] = false; });
}
bindHoldBtn('dt-left', 'left');
bindHoldBtn('dt-right', 'right');
bindHoldBtn('dt-gas', 'gas');
bindHoldBtn('dt-brake', 'brake');
document.getElementById('dt-exit').onclick = exitActiveVehicle;
document.getElementById('dt-horn').onclick = () => vehicles.honk();

// ==================== MAIN 60 FPS ANIMATION LOOP ====================
initWorldEntities();
const clock = new THREE.Clock();
let fpsF = 0;
let fpsT = performance.now();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  let pad = null;
  if (padModalOpen) {
    const dbg = gamepad.getDebugInfo();
    const dbgEl = document.getElementById('pad-debug-line');
    if (dbgEl) {
      dbgEl.textContent = dbg
        ? `✅ ${dbg.name} • النمط: ${dbg.profileLabel} | الأزرار المضغوطة: [${dbg.pressedBtns.join(', ')}] | محور النظر: [${dbg.rightAxes.join(', ')}]`
        : '⚠️ لم يتم رصد ذراع بعد — وصّل الذراع واضغط أي زر';
    }
    if (listeningKey) {
      if (performance.now() >= captureCooldownUntil) {
        const cap = gamepad.captureNextInput();
        if (cap) {
          gamepad.setCustomBinding(listeningKey, cap);
          audio.playClick();
          gamepad.rumble(80, 0.3, 0.4);
          if (wizardQueue.length > 0) startListeningFor(wizardQueue.shift());
          else { stopListening(); showToast('✅ تم حفظ وتوظيف أزرار الذراع بنجاح!', '#4ade80'); }
          syncPadSettingsUI();
        }
      }
    } else {
      pad = gamepad.poll();
      if (pad && pad.back) closePadModal();
    }
  } else {
    pad = gamepad.poll();
  }

  if (!padModalOpen && pad) {
    if (phase === 'menu' && pad.confirm) startGame('story');
    else if (phase === 'end' && pad.confirm) location.reload();
    else if (phase === 'play') {
      if (noteOpen && (pad.confirm || pad.back)) closeLoreNote();
      else if (pad.shopToggle) toggleShop();
      else if (shopOpen) {
        if (pad.back) toggleShop(false);
        else if (pad.dpadRight || pad.dash) { shopFocusIdx = (shopFocusIdx + 1) % 6; renderShop(); }
        else if (pad.dpadLeft || pad.swapWeapon) { shopFocusIdx = (shopFocusIdx + 5) % 6; renderShop(); }
        else if (pad.confirm && shopCatalogActions[shopFocusIdx]) shopCatalogActions[shopFocusIdx]();
      }
    }
  }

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
    if (!p.collected && p.mesh && p.mesh.visible) {
      p.mesh.rotation.y = elapsed * 2.1;
      p.mesh.position.y = p.pos.y + Math.sin(elapsed * 3.2 + p.pos.z) * 0.1;
    }
  }

  physics.update(dt);

  if (phase === 'play' && !shopOpen && !noteOpen && !padModalOpen) {
    const focusPos = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
    weather.update(dt, elapsed, focusPos, true);

    // Time-Shift Dimension & Hidden Kushite GLB Relics!
    timeShift.update(dt, elapsed, focusPos, () => {
      audio.play('perk_drink', { volume: 0.95 });
      addCash(250, '🏛️ عثرت على أثر كوشي ذهبي مخفي!');
    });
    document.getElementById('ts-bar').style.width = `${timeShift.energy}%`;

    // Spatial Proximity Voice Chat + Walkie-Talkie attenuation
    const friendPos = coop.getFriendPos();
    if (friendPos) voice.updateSpatial(focusPos, state.yaw, friendPos);

    updatePlayer(dt, elapsed, pad);
    checkInteractables();
    if (gameMode === 'story') updateChapter4Siege(dt, elapsed);
    else updateEndlessMode(dt);
    updateWaypointAndLocation();

    monsters.update(
      dt,
      elapsed,
      focusPos,
      camera,
      (dmg, isBoss) => {
        if (state.downed) return;
        const finalDmg = vehicles.activeVehicle ? dmg * 0.4 : dmg;
        audio.play(vehicles.activeVehicle ? 'crash' : 'hurt', { volume: 0.88 });
        if (isBoss) audio.play('boss_roar', { volume: 0.85 });
        gamepad.rumble(isBoss ? 280 : 140, 0.7, 0.95);
        state.shake = isBoss ? 0.095 : 0.06;
        flashScreen('rgba(220, 38, 38, 0.72)');
        let rem = finalDmg;
        if (state.armor > 0) {
          const abs = Math.min(state.armor, rem * 0.65);
          state.armor -= abs;
          rem -= abs;
        }
        state.hp = Math.max(0, state.hp - rem);
        updateHUD();

        if (state.hp <= 0) {
          if (vehicles.activeVehicle) exitActiveVehicle();
          if (coop.connected && !coop.friendStats.downed) {
            state.downed = true;
            state.respawnTimer = 5.0;
            showSub('🤝 إسعاف الفريق الأونلاين', 'سقطت في المعركة! ستعود للقتال بجانب صديقك خلال 5 ثوانٍ!', 4800);
          } else {
            triggerEnd(false);
          }
        }
      },
      (speaker, whisper) => showSub(speaker, whisper, 3200),
      timeShift.getMonsterTimeScale(),
      (dist) => voice.playStolenVoiceEcho(dist)
    );
    drawMinimap(elapsed);
  } else if (phase === 'cutscene') {
    state.cutsceneTimer += dt;
    const p = Math.min(1, state.cutsceneTimer / 5.5);
    scene.background.lerpColors(NIGHT_BG, DAWN_BG, p);
    scene.fog.color.lerpColors(NIGHT_FOG, DAWN_FOG, p);
    scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, 0.0085, dt * 1.5);
    hemiLight.intensity = THREE.MathUtils.lerp(1.05, 2.3, p);
    riftDir.intensity = THREE.MathUtils.lerp(1.35, 2.9, p);
    if (worldRefs.riftGroup) {
      const s = Math.max(0.001, 1 - p * 1.15);
      worldRefs.riftGroup.scale.set(s, s, s);
    }
    const clk = document.getElementById('hud-clock');
    if (p < 0.35) clk.textContent = '00:01';
    else if (p < 0.7) clk.textContent = '04:15';
    else clk.textContent = '05:30 الفجر';

    camera.position.set(
      THREE.MathUtils.lerp(state.pos.x, -95, p * 0.65),
      THREE.MathUtils.lerp(state.pos.y, 20, p),
      THREE.MathUtils.lerp(state.pos.z, -140, p * 0.65)
    );
    camera.lookAt(-72, 38, -248);
    if (p >= 1) triggerEnd(true);
  } else if (phase === 'menu') {
    weaponRig.visible = false;
    playerAvatar.root.visible = false;
    flashlight.intensity = 0;
    camera.position.set(-4 + Math.sin(elapsed * 0.18) * 6, 5.8, 13);
    camera.lookAt(-48, 22, -210);
  }

  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

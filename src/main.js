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
import { GamepadManager, ACTION_DEFS, getConnectedGamepadsList } from './gamepad.js';
import { WeatherSystem } from './weather.js';
import { VehicleManager } from './vehicles.js';
import { VoiceManager } from './voice.js';
import { PlayerAvatar } from './playerModel.js';
import { TimeShiftManager } from './timeshift.js';
import { ModelLibrary } from './modelLoader.js';
import { VolumetricSkyDome, CinematicPipeline } from './graphics.js';
import { CombatVFX } from './vfx.js';
import { drawFullCityMap, mapCanvasPointToWorld } from './worldMap.js';
import { TrafficManager } from './traffic.js';
import { CarRadio } from './carRadio.js';
import { SplitScreenPlayer2 } from './splitscreen.js';
import { SudanesePerksManager } from './perks.js';
import { LeaderboardManager } from './leaderboard.js';
import { SafeHouseManager } from './safehouse.js';
import { CitizenManager } from './npcs.js';
import { MAIN_MISSIONS, SIDE_MISSIONS, HOUSE_UPGRADES } from './missions.js';
import { STORY_CASSETTES, buildEndingContent } from './story.js';

// ==================== PWA SERVICE WORKER & INSTALL ====================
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
  if (btn) btn.textContent = 'تثبيت الأيقونة الآن';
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
const STORAGE_KEY = 'echoes_khartoum_career_v7';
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
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { bestCp: 0, totalKills: 0, wins: 0, bestWave: 0, houseLevel: 1 };
  } catch (_) {
    return { bestCp: 0, totalKills: 0, wins: 0, bestWave: 0, houseLevel: 1 };
  }
}
function saveCareer(cp, kills, won, wave = 0, houseLvl = 1) {
  const c = loadCareer();
  c.bestCp = Math.max(c.bestCp, cp);
  c.totalKills += kills;
  if (won) c.wins += 1;
  c.bestWave = Math.max(c.bestWave || 0, wave);
  c.houseLevel = Math.max(c.houseLevel || 1, houseLvl);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch (_) {}
  updateCareerBanner(c);
}
function updateCareerBanner(c) {
  const el = document.getElementById('career-strip');
  if (el) el.textContent = `أعلى رصيد: ${c.bestCp} CP • الأصداء: ${c.totalKills} • انتصارات: ${c.wins} • مستوى المنزل: ${c.houseLevel || 1}`;
}
updateCareerBanner(loadCareer());

const CAMPAIGN_SAVE_KEY = 'echoes_khartoum_story_save_v11';
function loadStorySave() {
  try {
    const s = JSON.parse(localStorage.getItem(CAMPAIGN_SAVE_KEY));
    if (s && s.mission >= 2 && s.mission <= 10) return s;
  } catch (_) {}
  return null;
}
function saveStoryProgress() {
  if (gameMode !== 'story' || phase !== 'play') return;
  try {
    localStorage.setItem(CAMPAIGN_SAVE_KEY, JSON.stringify({
      mission: state.mission,
      cash: state.cash,
      dmgLevel: state.dmgLevel,
      dmgMult: state.dmgMult,
      goldSkin: state.goldSkin,
      houseLevel: safeHouse.houseLevel,
      hasShotgun: weapons.shotgun.owned,
      hasSniper: weapons.sniper.owned,
      hasJabana: perks.hasJabana,
      hasShai: perks.hasShai,
      notes: state.notes
    }));
  } catch (_) {}
}
function clearStorySave() {
  try { localStorage.removeItem(CAMPAIGN_SAVE_KEY); } catch (_) {}
}
const existingSave = loadStorySave();
if (existingSave) {
  const rBtn = document.getElementById('btn-resume');
  if (rBtn) {
    rBtn.style.display = 'block';
    rBtn.textContent = `متابعة القصة المحفوظة (المهمة ${existingSave.mission}/10 — ${MAIN_MISSIONS[existingSave.mission]?.title || ''})`;
  }
}

async function openLeaderboard() {
  document.getElementById('leaderboard-modal').style.display = 'flex';
  const listEl = document.getElementById('lb-list');
  const lblEl = document.getElementById('lb-mode-label');
  listEl.innerHTML = '<div style="text-align:center;color:#9ca3af;padding:18px;">جاري تحميل القائمة...</div>';
  const res = await leaderboard.fetchTopScores();
  lblEl.textContent = res.isGlobal ? 'لوحة أبطال الخرطوم العالمية (Firebase)' : 'لوحة أبطال الخرطوم (محلية — جاهزة للربط بـ Firebase)';
  listEl.innerHTML = '';
  res.scores.forEach((row, idx) => {
    const div = document.createElement('div');
    div.className = 'lb-row' + (idx === 0 ? ' top1' : '');
    div.innerHTML = `
      <span class="lb-rank">#${idx + 1}</span>
      <div><span class="lb-name">${row.name}</span><span class="lb-meta">${row.mode} • مرحلة ${row.wave}</span></div>
      <span class="lb-kills">${row.kills} قتيل</span>
      <span class="lb-score">${row.score} CP</span>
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
let player2 = null;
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
  if (phase === 'play' && !shopOpen && !noteOpen && !missionModalOpen && !isTouch && !gamepad.connected) {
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
    menuSt.textContent = `متصل: ${label}`;
    menuSt.classList.add('connected');
    hudPill.style.display = 'inline-block';
    hudPill.textContent = label;
    showToast(`تم توصيل ${label}`, '#93c5fd');
  } else {
    menuSt.textContent = 'P1: وصّل ذراع سوني #1 أو كيبورد';
    menuSt.classList.remove('connected');
    hudPill.style.display = 'none';
  }
}, 0);

function startListeningFor(actionKey) {
  listeningKey = actionKey;
  captureCooldownUntil = performance.now() + 260;
  const def = ACTION_DEFS.find((d) => d.key === actionKey);
  const banner = document.getElementById('pad-listen-banner');
  const txt = document.getElementById('pad-listen-text');
  if (banner && txt && def) {
    banner.style.display = 'flex';
    const stepInfo = wizardQueue.length > 0 ? ` (متبقي ${wizardQueue.length})` : '';
    txt.textContent = `اضغط الزر المطلوب لوظيفة «${def.label}» في الذراع الآن${stepInfo}...`;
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
    btn.textContent = isL ? 'اضغط الزر...' : 'تعيين';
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
  assistBtn.textContent = p.aimAssist ? 'Lock-On مفعّل' : 'تصويب يدوي';
  const invBtn = document.getElementById('pad-invert-btn');
  invBtn.classList.toggle('sel', p.invertY);
  invBtn.textContent = p.invertY ? 'معكوس Y' : 'عادي Y';
  document.getElementById('pad-sens-slider').value = String(p.sensitivity);
  document.getElementById('pad-sens-val').textContent = p.sensitivity.toFixed(1);
  if (player2) player2.gamepad.reloadPrefs();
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
  showToast(ok ? 'تم تصفير ومعايرة العصا بنجاح' : 'وصّل الذراع واضغط أي زر أولاً', ok ? '#4ade80' : '#facc15');
  syncPadSettingsUI();
};
document.getElementById('pad-reset-binds').onclick = () => {
  stopListening();
  gamepad.resetCustomBindings();
  showToast('تم إرجاع أزرار GTA V الافتراضية', '#93c5fd');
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
  powerPreference: isTouch ? 'low-power' : 'high-performance',
  precision: isTouch ? 'mediump' : 'highp',
  stencil: false
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 0.72 : 1.45));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const NIGHT_BG = new THREE.Color(0x040712);
const NIGHT_FOG = new THREE.Color(0x060a16);
const DAWN_BG = new THREE.Color(0x523420);
const DAWN_FOG = new THREE.Color(0x8a5634);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6c96c2);
scene.fog = new THREE.FogExp2(0x95b2cc, 0.0055);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, isTouch ? 195 : 480);
camera.rotation.order = 'YXZ';
scene.add(camera);

if (!isTouch) applyKhartoumEnvironment(renderer, scene);

const hemiLight = new THREE.HemisphereLight(0x8cb4e0, 0x3b2e20, 2.0);
scene.add(hemiLight);
const riftDir = new THREE.DirectionalLight(0xfff1d4, 2.4);
riftDir.position.set(60, 88, -110);
scene.add(riftDir);

const flashlight = new THREE.SpotLight(0xfff2d8, 0, 56, Math.PI / 4.0, 0.55, 1.35);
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

// ==================== CORE REALISM SYSTEMS ====================
const audio = new AudioManager();
const textures = loadAllTextures(isTouch);
const physics = new PhysicsWorld(scene, textures.glowRed);
const worldRefs = buildKhartoumWorld(scene, physics, textures, isTouch);
const safeHouse = new SafeHouseManager(scene, physics, textures, audio);
const citizens = new CitizenManager(scene, physics, audio);
const perks = new SudanesePerksManager(scene, physics, textures);
const playerAvatar = new PlayerAvatar(scene, textures);
const modelLib = new ModelLibrary();
const skyDome = new VolumetricSkyDome(scene, isTouch);
const gfx = new CinematicPipeline(renderer, scene, camera, riftDir, isTouch);
const vfx = new CombatVFX(scene, textures);

// Restore saved Safe House level
safeHouse.setHouseLevel(loadCareer().houseLevel || 1);

const timeShift = new TimeShiftManager(scene, audio, (active) => {
  document.body.classList.toggle('timeshift-on', active);
  document.getElementById('ts-hud-btn').classList.toggle('ts-active', active);
  if (active) {
    showToast('بُعد كوش الذهبي نشط — تباطؤ الزمن وظهور الآثار المخفية', '#e5c37e');
    gamepad.rumble(180, 0.4, 0.6);
  }
});

// Deferred to full Draco/Mixamo loadAllConfiguredAssets below

const weather = new WeatherSystem(scene, hemiLight, riftDir, audio, (mode) => {
  const wb = document.getElementById('weather-badge');
  if (!wb) return;
  if (mode === 'haboob') { wb.textContent = 'عاصفة هبوب'; showToast('عاصفة هبوب كثيفة تضرب الخرطوم', '#fdba74'); }
  else if (mode === 'storm') { wb.textContent = 'عاصفة رعدية'; showToast('بروق ورعود فوق المقرن', '#93c5fd'); }
  else if (mode === 'apocalypse') { wb.textContent = 'عاصفة الصدع'; }
  else { wb.textContent = 'سماء صافية'; }
}, isTouch);

const voice = new VoiceManager(audio, (st) => {
  const btn = document.getElementById('mic-hud-btn');
  if (st === 'active') {
    btn.classList.add('on-pill');
    btn.textContent = 'الصوت: نشط';
    showToast('الدردشة الصوتية المكانية مفعّلة', '#86efac');
  } else if (st === 'muted') {
    btn.classList.remove('on-pill');
    btn.textContent = 'الصوت';
  } else if (st === 'remote_connected') {
    showToast('تم ربط الصوت المكاني واللاسلكي مع شريكك', '#86efac');
  } else if (st === 'denied') {
    showToast('لم يتم السماح بالمايكروفون في المتصفح', '#fca5a5');
  }
});

const vehicles = new VehicleManager(scene, physics, textures, audio);
const traffic = new TrafficManager(scene, textures, audio);
const carRadio = new CarRadio(audio);

const TUNING_KEY = 'echoes_khartoum_tuning_v13';
function loadTuning() {
  try { return JSON.parse(localStorage.getItem(TUNING_KEY)) || { colorHex: 0xe2e6ec, turbo: false, armorRam: false }; }
  catch (_) { return { colorHex: 0xe2e6ec, turbo: false, armorRam: false }; }
}
function saveTuning() {
  try { localStorage.setItem(TUNING_KEY, JSON.stringify(vehicles.tuning)); } catch (_) {}
}
vehicles.applyTuning(loadTuning());
const monsters = new MonsterManager(scene, physics, textures, audio);
const weapons = createWeaponsCatalog();
const wpnOrder = ['akm', 'shotgun', 'sniper'];
let currentWpn = weapons.akm;
const { rig: weaponRig, meshes: wpnMeshes, applyGoldSkin, applyCustomWeaponModel, triggerEquip, triggerShotAnim, triggerLandingDip, updateRig } = buildWeaponRig(camera, textures);

// ==================== MISSION OBJECTS, FUEL CANISTERS & CASSETTES ====================
const pickups = [worldRefs.beacon, worldRefs.omdBeacon, worldRefs.mugranTerminal];

function spawnPickup(type, pos, { idx = 0, visibleInit = true, customLabel = '' } = {}) {
  const g = new THREE.Group();
  g.position.copy(pos);
  let label = customLabel;

  if (type === 'fuel') {
    // Realistic Red Diesel Jerrycan for Mission 1!
    const can = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.52, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.35 })
    );
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0x18181b }));
    cap.position.set(0.1, 0.3, 0);
    g.add(can, cap);
    addGlowSprite(g, textures.glowGold, 2.4, 0, 0.1, 0);
    label = label || 'التقاط جالون وقود للمولّد';
  } else if (type === 'intel') {
    // Mission 3 Encrypted Kushite Research Case & Tuti Bridge Key
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.54, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.4, metalness: 0.5, roughness: 0.2 })
    );
    g.add(core);
    addGlowSprite(g, textures.glowCyan, 3.4, 0, 0, 0);
    label = label || 'التقاط ملفات كوش ومفتاح كبري توتي';
  } else if (type === 'uni_decoder') {
    const dev = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.24, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.72, roughness: 0.28 })
    );
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    led.position.set(0, 0.14, 0);
    g.add(dev, led);
    addGlowSprite(g, textures.glowCyan, 3.2, 0, 0.12, 0);
    label = label || 'التقاط جهاز فك تشفير الصدع (مختبر الجامعة)';
  } else if (type === 'east_hosp_crate') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.4), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }));
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.08), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    g.add(box, mark);
    addGlowSprite(g, textures.glowGreen, 2.8, 0, 0.15, 0);
    label = 'التقاط صندوق إمدادات مستشفى شرق النيل (سوق ستة)';
  } else if (type === 'omd_supply') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.42), new THREE.MeshStandardMaterial({ color: 0x785a3a, roughness: 0.7 }));
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.44), new THREE.MeshBasicMaterial({ color: 0xe5c37e }));
    g.add(box, band);
    addGlowSprite(g, textures.glowGold, 2.8, 0, 0.15, 0);
    label = 'التقاط حقيبة إمدادات أم درمان';
  } else if (type === 'med_crate') {
    // Side Mission Medical Supply Box
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.38), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 }));
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.08), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    g.add(box, mark);
    addGlowSprite(g, textures.glowGreen, 2.6, 0, 0.1, 0);
    label = 'التقاط صندوق الأدوية الطارئة (توصيل للدكتور طارق)';
  } else if (type === 'note') {
    const tape = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xc89a49, emissive: 0x855c18, emissiveIntensity: 0.7, roughness: 0.35 })
    );
    g.add(tape);
    addGlowSprite(g, textures.glowGold, 2.2, 0, 0.1, 0);
    label = `تشغيل تسجيل صوتي رقم ${idx + 1}`;
  } else if (type === 'ammo') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.32), new THREE.MeshStandardMaterial({ color: 0x4d5d2b, roughness: 0.7, metalness: 0.25 }));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.06, 0.33), new THREE.MeshBasicMaterial({ color: 0xd4a853 }));
    g.add(box, stripe);
    label = 'صندوق ذخيرة';
  } else if (type === 'med') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.38), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }));
    const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.07), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.22), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    g.add(box, cross1, cross2);
    label = 'حقيبة إسعاف';
  }

  g.visible = visibleInit;
  scene.add(g);
  const entry = { type, mesh: g, pos: pos.clone(), label, collected: !visibleInit, idx };
  pickups.push(entry);
  return entry;
}

let medDeliveryCrate = null;
let omdSupplyCrate = null;
let eastHospCrate = null;
let uniDecoderItem = null;

function initWorldEntities() {
  // Mission 1: 2 Fuel Canisters around your Al-Nasr Block 26 home (Souq 6 Haj Yousif & Bashair Station Al-Huda!)
  spawnPickup('fuel', new THREE.Vector3(228.0, 0.5, -76.0), { idx: 0, visibleInit: true, customLabel: 'جالون وقود (1/2) — سوق ستة الحاج يوسف' });
  spawnPickup('fuel', new THREE.Vector3(210.0, 0.5, 86.0),  { idx: 1, visibleInit: true, customLabel: 'جالون وقود (2/2) — محطة بشائر (الجريف شرق)' });

  // Mission 2: Rift Frequency Decoder in University of Khartoum Science Campus!
  uniDecoderItem = spawnPickup('uni_decoder', new THREE.Vector3(44.0, 0.72, 61.0), { idx: 0, visibleInit: false });

  // Mission 4: Kushite Intel & Gate Keys under Museum Obelisk
  spawnPickup('intel', new THREE.Vector3(36.0, 0.85, -163), { idx: 0, visibleInit: false });

  // Side Mission Crates
  medDeliveryCrate = spawnPickup('med_crate', new THREE.Vector3(8.5, 0.45, -15), { idx: 0, visibleInit: false });
  omdSupplyCrate   = spawnPickup('omd_supply', new THREE.Vector3(8.5, 0.45, -10), { idx: 0, visibleInit: false });
  eastHospCrate    = spawnPickup('east_hosp_crate', new THREE.Vector3(228.0, 0.45, -60.0), { idx: 0, visibleInit: false });

  // 6 Story Lore Cassettes across all 7 Districts!
  spawnPickup('note', new THREE.Vector3(-6.0, 0.65, -8),      { idx: 0 }); // Nile St
  spawnPickup('note', new THREE.Vector3(28.0, 0.65, 50.0),    { idx: 1 }); // University of Khartoum
  spawnPickup('note', new THREE.Vector3(24.0, 0.65, -88),     { idx: 2 }); // Souq Al-Arabi
  spawnPickup('note', new THREE.Vector3(22.0, 0.65, -168),    { idx: 3 }); // National Museum
  spawnPickup('note', new THREE.Vector3(-12.0, 0.65, -230),   { idx: 4 }); // Burj Al-Fateh Plaza
  spawnPickup('note', new THREE.Vector3(-254.0, 0.65, -142),  { idx: 5 }); // Old Omdurman
  spawnPickup('note', new THREE.Vector3(220.0, 0.65, -12.0),  { idx: 6 }); // Al-Nasr Block 26 Mosque
  spawnPickup('note', new THREE.Vector3(156.0, 0.65, -12.0),  { idx: 7 }); // East Nile Hospital

  // East Nile Supplies (Al-Nasr, Souq 6, Al-Fayhaa, Um Dom)
  spawnPickup('ammo', new THREE.Vector3(238, 0.42, -16));
  spawnPickup('ammo', new THREE.Vector3(226, 0.42, -84));
  spawnPickup('ammo', new THREE.Vector3(174, 0.42, 18));
  spawnPickup('med',  new THREE.Vector3(158, 0.42, -10));
  spawnPickup('med',  new THREE.Vector3(220, 0.42, 92));

  // Supplies across all 7 Districts
  spawnPickup('ammo', new THREE.Vector3(-6, 0.42, -16));
  spawnPickup('ammo', new THREE.Vector3(26, 0.42, 74));
  spawnPickup('ammo', new THREE.Vector3(26, 0.42, -62));
  spawnPickup('ammo', new THREE.Vector3(26, 0.42, -154));
  spawnPickup('ammo', new THREE.Vector3(-18, 0.42, -214));
  spawnPickup('ammo', new THREE.Vector3(-130, 0.42, -138));
  spawnPickup('ammo', new THREE.Vector3(-252, 0.42, -132));
  spawnPickup('med',  new THREE.Vector3(44, 0.42, 46));
  spawnPickup('med',  new THREE.Vector3(32, 0.42, -108));
  spawnPickup('med',  new THREE.Vector3(42, 0.42, -182));
  spawnPickup('med',  new THREE.Vector3(-34, 0.42, -218));
  spawnPickup('med',  new THREE.Vector3(-130, 0.42, -162));
  spawnPickup('med',  new THREE.Vector3(-252, 0.42, -168));

  // Initial Outskirt Threats
  monsters.spawn('stalker', 228, -82);
  monsters.spawn('mimic', 242, -96);
  monsters.spawn('stalker', 220, 96);
  monsters.spawn('stalker', 34, -84);
  monsters.spawn('mimic', 46, -102);
  monsters.spawn('stalker', -3, -120);
}

// ==================== GAME & REAL MISSION STATE ====================
let phase = 'menu'; // 'menu' | 'play' | 'cutscene' | 'end'
let gameMode = 'story'; // 'story' | 'endless'
let shopOpen = false;
let noteOpen = false;
let missionModalOpen = false;
let mapModalOpen = false;
let garageModalOpen = false;
let splitScreen = false;
let shopFocusIdx = 0;
let shopCatalogActions = [];
let lastScoped = false;

const state = {
  // Spawn right outside your relocated Safe House Gate in Al-Nasr Block 26 (15°34'44.4"N 32°38'24.7"E)!
  pos: safeHouse.getSpawnPos(),
  velY: 0,
  onGround: true,
  eyeH: 1.72,
  crouch: false,
  yaw: Math.PI / 2,
  pitch: 0,
  thirdPerson: false,
  goldSkin: false,
  hp: 100,
  maxHp: 100,
  armor: 50,
  maxArmor: 100,
  cash: 150,
  dmgMult: 1.0,
  dmgLevel: 1,
  nades: 2,
  meds: 2,
  fuelCans: 0,
  notes: 0,
  kills: 0,
  mission: 1,             // Main Story Missions 1..5
  activeSide: null,       // { id, timer, progress, hasCrate }
  sleeping: false,
  sleepAnimTimer: 0,
  endlessWave: 1,
  endlessSpawnLeft: 0,
  endlessTimer: 0,
  siegeStarted: false,
  beaconCharge: 0,
  waveTimer: 0,
  impostorSpawned: false,
  bossActive: false,
  bossEnraged: false,
  wardenDefeated: false,
  raceTimer: 0,
  downed: false,
  respawnTimer: 0,
  cutsceneTimer: 0,
  reloading: false,
  reloadTimer: 0,
  reloadDuration: 1.22,
  customWaypoint: null,
  camRoll: 0,
  fireCd: 0,
  dashCd: 0,
  dashVel: new THREE.Vector3(),
  ads: false,
  flashOn: false,         // Starts OFF in daytime afternoon! Auto-suggested at night.
  bob: 0,
  recoil: 0,
  swayX: 0,
  swayY: 0,
  shake: 0,
  driveCamOffset: 0,
  wasNight: false
};

const keys = {};
let mouseDown = false;
let mouseAds = false;
let touchAds = false;
let touchFiring = false;
const joy = { x: 0, y: 0 };
const driveTouch = { left: false, right: false, gas: false, brake: false };

// ==================== ONLINE CO-OP (MISSIONS, SLEEP, GATE, VEHICLES & VOICE!) ====================
let lastVehNet = 0;
let lastTimeNet = 0;
let lastMonNet = 0;

function sendFullCoopState() {
  if (!coop.connected || !coop.isHost) return;
  const fuelTaken = pickups.filter((p) => p.type === 'fuel' && p.collected).map((p) => p.idx);
  const vehs = vehicles.vehicles.map((v) => [
    v.id,
    Number(v.mesh.position.x.toFixed(2)),
    Number(v.mesh.position.z.toFixed(2)),
    Number(v.mesh.rotation.y.toFixed(3))
  ]);
  coop.sendFullState({
    mission: state.mission,
    fuelCans: state.fuelCans,
    fuelTaken,
    genFueled: safeHouse.generatorFueled,
    gateOpen: safeHouse.gateOpen,
    wardenDefeated: state.wardenDefeated,
    siegeStarted: state.siegeStarted,
    beaconCharge: Math.round(state.beaconCharge),
    raceTimer: Math.round(state.raceTimer),
    timeHours: Number(weather.timeHours.toFixed(2)),
    weatherMode: weather.mode,
    salem: citizens.rescueTarget ? {
      a: citizens.rescueTarget.active,
      f: citizens.rescueTarget.following,
      r: citizens.rescueTarget.rescued
    } : null,
    salma: citizens.salmaTarget ? {
      a: citizens.salmaTarget.active,
      f: citizens.salmaTarget.following,
      r: citizens.salmaTarget.rescued
    } : null,
    activeSide: state.activeSide ? { ...state.activeSide } : null,
    houseLevel: safeHouse.houseLevel,
    vehs
  });
  coop.sendMonstersSnapshot(monsters.serializeSnapshot());
}

function broadcastStoryEvent(ev) {
  if (coop.connected) coop.sendEvent(ev);
}

const coop = new CoopManager(scene, textures, {
  onShot: (wpnId) => audio.play(wpnId, { volume: 0.45 }),
  onVehicleSync: (id, x, z, ry, spd, steer) => vehicles.applyRemoteTransform(id, x, z, ry, spd, steer),
  onStateRequested: () => {
    if (coop.isHost) sendFullCoopState();
  },
  onMonstersSync: (list) => {
    if (coop.isHost) return;
    monsters.isRemoteControlled = true;
    monsters.applyRemoteSnapshot(list, (kind, hp, maxHp) => {
      const bw = document.getElementById('boss-wrap');
      if (!kind) {
        if (state.mission !== 8 && state.mission !== 10) bw.style.display = 'none';
        else if (state.wardenDefeated && state.mission === 8) bw.style.display = 'none';
        return;
      }
      bw.style.display = 'block';
      document.getElementById('boss-name').textContent = kind === 'boss' ? 'ملِك الصدع الكوشي — المواجهة الأخيرة' : 'حارس أم درمان المقلّد';
      document.getElementById('boss-fill').style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;
    });
  },
  onMonsterDamage: (msg) => {
    // Host authoritatively applies damage dealt by Guest!
    if (!coop.isHost) return;
    const m = monsters.findById(msg.id);
    if (!m || m.dead) return;
    const hitPt = m.mesh.position.clone().add(new THREE.Vector3(0, 1.3 * m.scale, 0));
    const fromPos = new THREE.Vector3(msg.fx || 0, 0, msg.fz || 0);
    const res = monsters.damage(m, msg.dmg || 25, !!msg.head, hitPt, fromPos, msg.knock || 0);
    handleMonsterDamageUI(m, res.killed, !!msg.head, res.enragedNow, false);
    if (res.killed) {
      broadcastStoryEvent({ type: 'shared_cp', amount: m.cashReward, msg: 'شريكك قضى على هدف!' });
    }
    coop.sendMonstersSnapshot(monsters.serializeSnapshot());
  },
  onFullState: (st) => {
    if (coop.isHost || !st) return;
    monsters.isRemoteControlled = true;
    monsters.clearAll();
    safeHouse.setGateOpen(!!st.gateOpen, false);
    safeHouse.setGeneratorFueled(!!st.genFueled);
    state.fuelCans = st.fuelCans || 0;
    if (Array.isArray(st.fuelTaken)) {
      for (const idx of st.fuelTaken) {
        const fp = pickups.find((p) => p.type === 'fuel' && p.idx === idx);
        if (fp) { fp.collected = true; fp.mesh.visible = false; }
      }
    }
    if (typeof st.timeHours === 'number') weather.setTime(st.timeHours);
    if (st.weatherMode) weather.setMode(st.weatherMode, false);
    if (st.mission && st.mission > state.mission) {
      advanceToMission(st.mission, false, true);
    } else {
      unlockDistrictsForMission(st.mission || state.mission);
      updateMissionHUD();
    }
    state.wardenDefeated = !!st.wardenDefeated;
    if (st.siegeStarted && !state.siegeStarted) {
      state.siegeStarted = true;
      state.beaconCharge = st.beaconCharge || 0;
      document.getElementById('charge-wrap').style.display = 'block';
      updateChargeBarUI();
    }
    if (st.salem && citizens.rescueTarget) {
      citizens.rescueTarget.active = !!st.salem.a;
      citizens.rescueTarget.following = !!st.salem.f;
      citizens.rescueTarget.remoteEscort = !!st.salem.f;
      citizens.rescueTarget.rescued = !!st.salem.r;
      citizens.rescueTarget.rig.root.visible = !!((st.salem.a && !st.salem.f) || st.salem.r);
      if (st.salem.r) citizens.rescueTarget.rig.root.position.copy(safeHouse.getRescueRestPos(0));
    }
    if (st.salma && citizens.salmaTarget) {
      citizens.salmaTarget.active = !!st.salma.a;
      citizens.salmaTarget.following = !!st.salma.f;
      citizens.salmaTarget.remoteEscort = !!st.salma.f;
      citizens.salmaTarget.rescued = !!st.salma.r;
      citizens.salmaTarget.rig.root.visible = !!((st.salma.a && !st.salma.f) || st.salma.r);
      if (st.salma.r) citizens.salmaTarget.rig.root.position.copy(safeHouse.getRescueRestPos(1));
    }
    if (st.houseLevel && st.houseLevel > safeHouse.houseLevel) {
      safeHouse.setHouseLevel(st.houseLevel);
    }
    if (st.mission === 9 && st.raceTimer > 0) {
      state.raceTimer = st.raceTimer;
      document.getElementById('race-pill').style.display = 'block';
    }
    if (st.activeSide) {
      state.activeSide = { ...st.activeSide };
      if (medDeliveryCrate) {
        const show = st.activeSide.id === 'side_med_delivery' && !st.activeSide.hasCrate;
        medDeliveryCrate.collected = !show; medDeliveryCrate.mesh.visible = show;
      }
      if (omdSupplyCrate) {
        const show = st.activeSide.id === 'side_omd_supply' && !st.activeSide.hasCrate;
        omdSupplyCrate.collected = !show; omdSupplyCrate.mesh.visible = show;
      }
      if (eastHospCrate) {
        const show = st.activeSide.id === 'side_east_hosp' && !st.activeSide.hasCrate;
        eastHospCrate.collected = !show; eastHospCrate.mesh.visible = show;
      }
    } else {
      state.activeSide = null;
    }
    updateSideMissionPill();
    if (Array.isArray(st.vehs)) {
      for (const [vid, vx, vz, vry] of st.vehs) {
        vehicles.applyRemoteTransform(vid, vx, vz, vry, 0, 0);
      }
    }
    updateMissionHUD();
    updateHUD();
  },
  onGameEvent: (ev) => {
    if (!ev || !ev.type) return;
    const actor = ev.by || coop.friendStats.name || 'شريكك';
    if (ev.type === 'gen_fueled') {
      safeHouse.setGeneratorFueled(true);
      audio.play('mission_complete', { volume: 0.85 });
      if (gameMode === 'story' && state.mission === 1) advanceToMission(2, false, false, actor);
    } else if (ev.type === 'uni_decoder') {
      if (uniDecoderItem) { uniDecoderItem.collected = true; uniDecoderItem.mesh.visible = false; }
      audio.play('mission_complete', { volume: 0.85 });
      if (gameMode === 'story' && state.mission === 2) advanceToMission(3, false, false, actor);
    } else if (ev.type === 'salem_follow') {
      if (citizens.rescueTarget) {
        citizens.rescueTarget.following = true;
        citizens.rescueTarget.remoteEscort = true;
        citizens.rescueTarget.rig.root.visible = false;
      }
      updateMissionHUD();
      showToast(`رافق ${actor} المهندس سالم نحو المنزل الآمن!`, '#86efac');
    } else if (ev.type === 'salem_saved') {
      if (citizens.rescueTarget) {
        citizens.rescueTarget.rescued = true;
        citizens.rescueTarget.following = false;
        citizens.rescueTarget.remoteEscort = false;
        citizens.rescueTarget.active = false;
        citizens.rescueTarget.rig.root.visible = true;
        citizens.rescueTarget.rig.root.position.copy(safeHouse.getRescueRestPos(0));
      }
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 3) advanceToMission(4, false, false, actor);
    } else if (ev.type === 'intel') {
      const intel = pickups.find((p) => p.type === 'intel');
      if (intel) { intel.collected = true; intel.mesh.visible = false; }
      audio.play('mission_complete', { volume: 0.85 });
      if (gameMode === 'story' && state.mission === 4) advanceToMission(5, false, false, actor);
    } else if (ev.type === 'salma_follow') {
      if (citizens.salmaTarget) {
        citizens.salmaTarget.following = true;
        citizens.salmaTarget.remoteEscort = true;
        citizens.salmaTarget.rig.root.visible = false;
      }
      updateMissionHUD();
      showToast(`رافق ${actor} د. سلمى نحو المنزل الآمن!`, '#86efac');
    } else if (ev.type === 'salma_saved') {
      if (citizens.salmaTarget) {
        citizens.salmaTarget.rescued = true;
        citizens.salmaTarget.following = false;
        citizens.salmaTarget.remoteEscort = false;
        citizens.salmaTarget.active = false;
        citizens.salmaTarget.rig.root.visible = true;
        citizens.salmaTarget.rig.root.position.copy(safeHouse.getRescueRestPos(1));
      }
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 5) advanceToMission(6, false, false, actor);
    } else if (ev.type === 'warden_dead') {
      state.wardenDefeated = true;
      document.getElementById('boss-wrap').style.display = 'none';
      updateMissionHUD();
      showToast('سقط حارس أم درمان — فعّلا المنارة الغربية!', '#86efac');
    } else if (ev.type === 'omd_beacon') {
      worldRefs.omdBeacon.collected = true;
      worldRefs.omdSkyBeam.visible = true;
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 8) advanceToMission(9, false, false, actor);
    } else if (ev.type === 'mugran_terminal') {
      worldRefs.mugranTerminal.collected = true;
      audio.play('mission_complete', { volume: 0.9 });
      if (gameMode === 'story' && state.mission === 9) advanceToMission(10, false, false, actor);
    } else if (ev.type === 'mission_sync') {
      if (gameMode === 'story' && ev.to > state.mission) {
        audio.play('mission_complete', { volume: 0.9 });
        advanceToMission(ev.to, false, false, actor);
      }
    } else if (ev.type === 'side_start') {
      if (!state.activeSide) {
        startSideMission(ev.sideId, false);
        showToast(`بدأ ${actor} مهمة جانبية للغرفة!`, '#7dd3fc');
      }
    } else if (ev.type === 'side_crate') {
      if (state.activeSide && state.activeSide.id === ev.sideId && !state.activeSide.hasCrate) {
        state.activeSide.hasCrate = true;
        if (ev.sideId === 'side_med_delivery' && medDeliveryCrate) { medDeliveryCrate.collected = true; medDeliveryCrate.mesh.visible = false; }
        if (ev.sideId === 'side_omd_supply' && omdSupplyCrate) { omdSupplyCrate.collected = true; omdSupplyCrate.mesh.visible = false; }
        if (ev.sideId === 'side_east_hosp' && eastHospCrate) { eastHospCrate.collected = true; eastHospCrate.mesh.visible = false; }
        audio.play('cash', { volume: 0.75 });
        showToast(`التقط ${actor} شحنة المهمة الجانبية!`, '#86efac');
        updateSideMissionPill();
      }
    } else if (ev.type === 'side_progress') {
      if (state.activeSide && state.activeSide.id === ev.sideId) {
        state.activeSide.kills = Math.max(state.activeSide.kills || 0, ev.kills || 0);
        updateSideMissionPill();
      }
    } else if (ev.type === 'side_complete') {
      if (state.activeSide) {
        completeSideMission(ev.rewardCp, `${ev.title} (بواسطة ${actor})`, false);
      }
    } else if (ev.type === 'side_fail') {
      if (state.activeSide) {
        state.activeSide = null;
        if (medDeliveryCrate) { medDeliveryCrate.collected = true; medDeliveryCrate.mesh.visible = false; }
        if (omdSupplyCrate) { omdSupplyCrate.collected = true; omdSupplyCrate.mesh.visible = false; }
        if (eastHospCrate) { eastHospCrate.collected = true; eastHospCrate.mesh.visible = false; }
        updateSideMissionPill();
        showToast('انتهى وقت المهمة الجانبية للغرفة', '#fca5a5');
      }
    } else if (ev.type === 'house_upgrade') {
      if (ev.level && ev.level > safeHouse.houseLevel) {
        safeHouse.setHouseLevel(ev.level);
        audio.play('mission_complete', { volume: 0.8 });
        showToast(`رقّى ${actor} المنزل الآمن للمستوى ${ev.level}!`, '#4ade80');
      }
    } else if (ev.type === 'shared_cp') {
      addCash(ev.amount || 50, ev.msg || 'مكافأة الفريق');
    } else if (ev.type === 'hit_guest' && !coop.isHost) {
      if (!ev.toSid || ev.toSid === coop.sid) {
        applyLocalPlayerDamage(ev.dmg || 14, !!ev.isBoss);
      }
    }
  },
  onFuelSync: (idx, byName = '') => {
    const fItem = pickups.find((p) => p.type === 'fuel' && p.idx === idx);
    if (fItem && !fItem.collected) {
      fItem.collected = true;
      fItem.mesh.visible = false;
      state.fuelCans = Math.min(2, state.fuelCans + 1);
      audio.play('cash', { volume: 0.75 });
      addCash(75, `التقط ${byName || coop.friendStats.name} جالون وقود (${state.fuelCans}/2)`);
      updateMissionHUD();
    }
  },
  onGateSync: (open) => {
    safeHouse.setGateOpen(open, true);
  },
  onTimeSync: (hours) => {
    if (!coop.isHost) weather.setTime(hours);
  },
  onSleepSync: (friendReady, wakeMorning) => {
    if (wakeMorning) {
      executeMorningWakeup(false);
    } else if (friendReady) {
      if (state.sleeping) executeMorningWakeup(true);
      else showSub('المنزل الآمن — النوم الجماعي', 'شريكك مستعد للنوم في المنزل (1/2) — توجه إلى السرير الثاني لتقديم الوقت للصباح.', 5500);
    }
  },
  onStatus: (status, code, reason = '') => {
    const msg = document.getElementById('coop-msg');
    const tag = document.getElementById('room-tag');
    if (status === 'connecting') {
      msg.style.color = '#fde047';
      msg.textContent = `جاري الاتصال بخادم الغرف (${code})...`;
    } else if (status === 'handshaking') {
      msg.style.color = '#7dd3fc';
      msg.textContent = `جاري ربط الاتصال المباشر مع الغرفة ${code} (انتظر ثوانٍ)...`;
    } else if (status === 'hosting') {
      msg.style.color = '#86efac';
      msg.textContent = `تم فتح الغرفة ${code} — في انتظار شريكك`;
      tag.style.display = 'inline';
      tag.textContent = `غرفة ${code} • بانتظار شريكك`;
      showSub('اللعب الجماعي أونلاين', `أرسل الكود (${code}) لصديقك — ستلعبان نفس القصة ونفس الوحوش في نفس الوقت!`, 7000);
    } else if (status === 'connected') {
      msg.style.color = '#86efac';
      msg.textContent = `تم الاتصال بالغرفة ${code} بنجاح!`;
      tag.style.display = 'inline';
      tag.textContent = `غرفة ${code} • متصل`;
      showSub('انضم شريكك!', 'تزامن كامل نشط: نفس القصة، نفس الوحوش، ونفس المركبات بدون أي تأخير!', 6200);
      coop.lastSend = -1;
      coop.sendTransform(
        0, state.pos, state.yaw, state.flashOn, state.hp, state.maxHp,
        state.kills, state.cash, state.downed, !!vehicles.activeVehicle, state.crouch, getPlayerName(),
        vehicles.activeVehicle ? vehicles.activeVehicle.id : -1, !!vehicles.gunnerVehicle
      );
      if (coop.isHost) {
        monsters.isRemoteControlled = false;
        sendFullCoopState();
      } else {
        monsters.isRemoteControlled = true;
        monsters.clearAll();
      }
    } else if (status === 'disconnected') {
      monsters.isRemoteControlled = false;
      tag.textContent = `غرفة ${code} • منفصل`;
      showSub('تنبيه الشبكة', 'انفصل شريكك عن الغرفة — يمكنك إكمال اللعب وحدك.', 3500);
    } else if (status === 'error') {
      msg.style.color = '#fca5a5';
      msg.textContent = reason || 'تعذر الاتصال بالغرفة — تأكد من الكود وحاول مجدداً.';
    }
  },
  onChapterSync: (ch, charge, siegeStarted, byName = '') => {
    if (gameMode !== 'story') return;
    if (ch > state.mission) advanceToMission(ch, false, false, byName || coop.friendStats.name);
    if (ch === 6 && siegeStarted && !state.siegeStarted) startTutiSiege(false);
    if (ch === 6 && siegeStarted) {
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

// ==================== LOCAL PC 2-PLAYER SPLIT-SCREEN MANAGER ====================
player2 = new SplitScreenPlayer2({
  scene,
  physics,
  textures,
  audio,
  vehicles,
  monsters,
  safeHouse,
  citizens,
  perks,
  vfx,
  p1Weapons: weapons,
  getSharedState: () => state,
  callbacks: {
    showToast,
    addSharedCash: (amt) => addCash(amt),
    onMonsterDamaged: (m, killed, isHead, enragedNow, wasRoadkill) => handleMonsterDamageUI(m, killed, isHead, enragedNow, wasRoadkill),
    onP2Pickup: (p) => collectPickup(p),
    onP2Npc: (act) => {
      if (act.type === 'npc_rescue') {
        act.ref.following = true; audio.play('radio_beep', { volume: 0.65 }); updateMissionHUD();
        showSub('المهندس سالم', 'سأتبعكم نحو المنزل الآمن بحي النصر!', 5200, true);
      } else if (act.type === 'npc_salma') {
        act.ref.following = true; audio.play('radio_beep', { volume: 0.65 }); updateMissionHUD();
        showSub('د. سلمى', 'سأتبعكم نحو المنزل الآمن بحي النصر!', 5200, true);
      } else if (act.type === 'npc_talk') {
        showSub(act.ref.name, act.ref.dialogue, 5000);
      }
    },
    onP2House: (h) => {
      if (h.type === 'house_gate') {
        const isOpen = safeHouse.toggleGate();
        showToast(isOpen ? 'فتح اللاعب 2 بوابة الحوش' : 'أغلق اللاعب 2 بوابة الحوش', '#e5c37e');
      } else if (h.type === 'house_bed') {
        executeMorningWakeup(false);
        player2.state.hp = player2.state.maxHp;
        player2.state.armor = Math.min(player2.state.maxArmor, player2.state.armor + 50);
        player2.updateHUD();
      } else if (h.type === 'house_gen') {
        if (!safeHouse.generatorFueled && state.fuelCans >= 2) {
          safeHouse.setGeneratorFueled(true);
          audio.play('mission_complete', { volume: 0.95 });
          addCash(MAIN_MISSIONS[1].rewardCp, 'شغّل اللاعب 2 مولّد المنزل الآمن!');
          if (gameMode === 'story' && state.mission === 1) advanceToMission(2, true);
        }
      }
    }
  }
});

// Load bundled Kushite Relic .GLB + any dropped-in Draco/Mixamo .GLB & .HDR assets!
modelLib.loadAllConfiguredAssets({
  renderer,
  scene,
  timeShift,
  glowGoldTex: textures.glowGold,
  vehicles,
  weapons: { applyCustomWeaponModel },
  playerAvatar,
  monsters,
  coop
});

// Strip expensive shadow flags on mobile meshes for locked FPS
if (isTouch) {
  scene.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = false;
      obj.receiveShadow = false;
    }
  });
}

// Initialize default quality preset (High on PC, Fast on Mobile for locked 60 FPS)
gfx.setQuality(isTouch ? 'fast' : 'high', flashlight);
if (isTouch) {
  document.getElementById('q-fast').classList.add('sel');
  document.getElementById('q-high').classList.remove('sel');
}

// ==================== SAFE HOUSE SLEEP (SOLO & CO-OP!) ====================
function beginSleepAttempt() {
  if (state.sleeping) return;
  state.sleeping = true;
  mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
  document.exitPointerLock?.();

  const overlay = document.getElementById('sleep-overlay');
  const title = document.getElementById('sleep-title');
  const sub = document.getElementById('sleep-sub');
  const cancelBtn = document.getElementById('cancel-sleep-btn');
  overlay.style.display = 'flex';

  if (coop.connected) {
    if (coop.friendStats.sleeping) {
      executeMorningWakeup(true);
    } else {
      title.textContent = 'في انتظار شريكك للنوم في المنزل (1/2)';
      sub.textContent = 'أخبر صديقك بالتوجه إلى السرير الثاني داخل الغرفة لتقديم الزمن إلى الساعة 07:00 صباحاً.';
      cancelBtn.style.display = 'inline-block';
      coop.sendSleep(true, false);
    }
  } else {
    title.textContent = 'جاري الراحة في المنزل الآمن...';
    sub.textContent = 'استعادة الصحة، حفظ التقدم، وتقديم الزمن إلى 07:00 صباحاً.';
    cancelBtn.style.display = 'none';
    audio.play('sleep_chime', { volume: 0.85 });
    state.sleepAnimTimer = 2.0;
  }
}

function cancelSleep() {
  state.sleeping = false;
  state.sleepAnimTimer = 0;
  document.getElementById('sleep-overlay').style.display = 'none';
  if (coop.connected) coop.sendSleep(false, false);
  if (!isTouch && !gamepad.connected) canvas.requestPointerLock?.();
}
document.getElementById('cancel-sleep-btn').onclick = cancelSleep;

function executeMorningWakeup(broadcast = false) {
  state.sleeping = false;
  state.sleepAnimTimer = 0;
  coop.friendStats.sleeping = false;
  if (broadcast) coop.sendSleep(false, true);

  audio.play('sleep_chime', { volume: 0.9 });
  document.getElementById('sleep-overlay').style.display = 'none';

  // Advance Khartoum Clock to Crisp 07:00 Morning, Heal & Save!
  weather.setTime(7.0);
  if (weather.mode === 'haboob') weather.setMode('clear', false);
  state.hp = state.maxHp;
  if (safeHouse.houseLevel >= 2) state.armor = Math.min(state.maxArmor, state.armor + 50);
  state.flashOn = false;
  saveCareer(state.cash, state.kills, false, gameMode === 'endless' ? state.endlessWave : 0, safeHouse.houseLevel);

  showSub('صباح جديد — 07:00', 'استعدت صحتك بالكامل وحُفظ تقدمك في المنزل الآمن. الشوارع آمنة والمواطنون عادوا لشارع النيل.', 5200, true);
  updateHUD();
  if (!isTouch && !gamepad.connected) canvas.requestPointerLock?.();
}

// ==================== FULL CITY MAP & GTA-STYLE MISSION PASSED BANNER ====================
let bannerTimer = null;
function showMissionPassedBanner(title, rewardCp) {
  const el = document.getElementById('mission-banner');
  document.getElementById('mb-title').textContent = title;
  document.getElementById('mb-reward').textContent = rewardCp ? `المكافأة: +${rewardCp} CP • تم حفظ تقدم القصة` : 'تم حفظ تقدم القصة';
  el.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('show'), 4200);
}

function redrawOpenMap() {
  const mapCanvas = document.getElementById('full-map-canvas');
  if (!mapCanvas) return;
  const focus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  drawFullCityMap(mapCanvas, {
    playerPos: focus,
    playerYaw: state.yaw,
    friendPos: coop.getFriendPos(),
    vehicles: vehicles.vehicles,
    objectivePos: getActiveObjectivePosition(),
    customWaypoint: state.customWaypoint,
    physics,
    monsters: monsters.monsters
  });
}

function toggleMapModal(force) {
  if (phase !== 'play' || noteOpen || state.sleeping) return;
  mapModalOpen = (typeof force === 'boolean') ? force : !mapModalOpen;
  if (mapModalOpen) {
    shopOpen = false;
    missionModalOpen = false;
    document.getElementById('shop-modal').style.display = 'none';
    document.getElementById('mission-modal').style.display = 'none';
    document.getElementById('map-modal').style.display = 'flex';
    mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
    document.exitPointerLock?.();
    redrawOpenMap();
  } else {
    document.getElementById('map-modal').style.display = 'none';
    if (!isTouch && !gamepad.connected) canvas.requestPointerLock?.();
  }
}

document.getElementById('open-map-btn').onclick = () => toggleMapModal();
document.getElementById('close-map-modal').onclick = () => toggleMapModal(false);
document.getElementById('map-modal').addEventListener('click', (e) => {
  if (e.target && e.target.id === 'map-modal') toggleMapModal(false);
});
document.getElementById('full-map-canvas').addEventListener('click', (e) => {
  const pt = mapCanvasPointToWorld(e.currentTarget, e.clientX, e.clientY);
  state.customWaypoint = new THREE.Vector3(pt.x, 1.0, pt.z);
  audio.playClick();
  showToast('تم تثبيت علامة GPS على الخريطة', '#fde047');
  redrawOpenMap();
});
document.getElementById('btn-clear-pin').onclick = () => {
  state.customWaypoint = null;
  audio.playClick();
  redrawOpenMap();
};
document.getElementById('btn-fast-travel-home').onclick = () => {
  if (vehicles.activeVehicle) exitActiveVehicle();
  if (vehicles.gunnerVehicle) exitTruckBed();
  state.pos.copy(safeHouse.getSpawnPos());
  state.yaw = Math.PI / 2;
  state.pitch = 0;
  toggleMapModal(false);
  audio.play('sleep_chime', { volume: 0.55 });
  showToast('تم الانتقال السريع إلى منزلك الآمن بحي النصر (مربع 26)', '#86efac');
};

// ==================== FULL 10-MISSION STORY CAMPAIGN + 4 SIDE MISSIONS ====================
function getActiveObjectivePosition() {
  if (gameMode === 'endless') {
    const alive = monsters.monsters.find((m) => !m.dead);
    return alive ? alive.mesh.position : null;
  }
  if (state.mission === 1) {
    if (state.fuelCans < 2) {
      const nextFuel = pickups.find((p) => p.type === 'fuel' && !p.collected);
      return nextFuel ? nextFuel.pos : null;
    }
    return safeHouse.getGeneratorPos();
  }
  if (state.mission === 2) {
    return uniDecoderItem ? uniDecoderItem.pos : new THREE.Vector3(44, 0.8, 61);
  }
  if (state.mission === 3) {
    if (citizens.rescueTarget && citizens.rescueTarget.following) return safeHouse.getCourtyardPos();
    return citizens.rescueTarget ? citizens.rescueTarget.rig.root.position : new THREE.Vector3(34, 0, -176);
  }
  if (state.mission === 4) {
    const intel = pickups.find((p) => p.type === 'intel' && !p.collected);
    return intel ? intel.pos : new THREE.Vector3(36, 0.85, -163);
  }
  if (state.mission === 5) {
    if (citizens.salmaTarget && citizens.salmaTarget.following) return safeHouse.getCourtyardPos();
    return citizens.salmaTarget ? citizens.salmaTarget.rig.root.position : new THREE.Vector3(-28, 0, -234);
  }
  if (state.mission === 6) return worldRefs.beacon.pos;
  if (state.mission === 7) return new THREE.Vector3(-238, 1.0, -150);
  if (state.mission === 8) {
    const w = monsters.getWarden();
    return w ? w.mesh.position : worldRefs.omdBeacon.pos;
  }
  if (state.mission === 9) return worldRefs.mugranTerminal.pos;
  if (state.mission === 10) {
    const b = monsters.getBoss();
    return b ? b.mesh.position : worldRefs.mugranTerminal.pos;
  }
  return null;
}

function updateMissionHUD() {
  if (gameMode === 'endless') return;
  const m = MAIN_MISSIONS[state.mission];
  if (!m) return;
  document.getElementById('chapter-badge').textContent = `${m.code} • ${m.act}`;

  if (state.mission === 1) {
    document.getElementById('obj-text').textContent = state.fuelCans < 2
      ? `أحضر جالوني الوقود من سوق ستة الحاج يوسف ومحطة بشائر (${state.fuelCans}/2)`
      : 'عُد إلى حوش منزلك الآمن وشغّل مولّد الكهرباء';
  } else if (state.mission === 3) {
    document.getElementById('obj-text').textContent = (citizens.rescueTarget && citizens.rescueTarget.following)
      ? 'المهندس سالم معك — أوصله داخل بوابة منزلك الآمن بحي النصر (مربع 26)'
      : 'توجه إلى ساحة المتحف القومي شمال شرق وأنقذ المهندس سالم وسط الهبوب';
  } else if (state.mission === 5) {
    document.getElementById('obj-text').textContent = (citizens.salmaTarget && citizens.salmaTarget.following)
      ? 'د. سلمى معك — أوصلها سريعاً إلى منزلك الآمن بحي النصر (مربع 26)'
      : 'اقتحم ساحة برج الفاتح شمالاً وأنقذ د. سلمى من أمام مدخل البرج';
  } else if (state.mission === 8) {
    document.getElementById('obj-text').textContent = state.wardenDefeated
      ? 'سقط حارس أم درمان — اضغط لتفعيل منارة أم درمان القديمة!'
      : 'اقضِ على «حارس أم درمان المقلّد» داخل الساحة ثم فعّل المنارة الغربية';
  } else {
    document.getElementById('obj-text').textContent = m.desc;
  }
}

function unlockDistrictsForMission(mNum) {
  if (mNum >= 5) {
    physics.setMugranUnlocked(true);
    if (worldRefs.mugranGate) worldRefs.mugranGate.visible = false;
  }
  if (mNum >= 6) {
    physics.setBridgeUnlocked(true);
    if (worldRefs.bridgeGate) worldRefs.bridgeGate.visible = false;
    worldRefs.beacon.orb.material.color.setHex(0x4ade80);
    worldRefs.beacon.orbGlow.material.map = textures.glowGreen;
    worldRefs.beacon.orbGlow.material.needsUpdate = true;
  }
  if (mNum >= 7) {
    physics.setOmdurmanUnlocked(true);
    if (worldRefs.omdGate) worldRefs.omdGate.visible = false;
    worldRefs.skyBeam.visible = true;
    worldRefs.beacon.collected = true;
    worldRefs.omdBeacon.orb.material.color.setHex(0x4ade80);
    worldRefs.omdBeacon.orbGlow.material.map = textures.glowGreen;
    worldRefs.omdBeacon.orbGlow.material.needsUpdate = true;
  }
  if (mNum >= 9) {
    worldRefs.omdSkyBeam.visible = true;
    worldRefs.omdBeacon.collected = true;
  }
}

function advanceToMission(newMission, broadcast = true, silentResume = false, completedBy = '') {
  if (gameMode !== 'story' || (newMission <= state.mission && !silentResume)) return;
  const prevMission = state.mission;
  state.mission = newMission;
  const m = MAIN_MISSIONS[newMission];
  if (!m) return;

  unlockDistrictsForMission(newMission);
  if (!silentResume && prevMission < newMission) {
    const prevM = MAIN_MISSIONS[prevMission];
    if (prevM) {
      showMissionPassedBanner(prevM.title, prevM.rewardCp);
      // When a teammate completes the mission, credit CP reward & progress to everyone in the room!
      if (!broadcast && completedBy) {
        addCash(prevM.rewardCp, `أنجز ${completedBy}: ${prevM.title}`);
      }
    }
  }

  weather.setMode(m.weather, !silentResume);
  updateMissionHUD();
  updateHUD();
  saveStoryProgress();

  // Hide earlier mission items when skipping ahead on Resume
  if (newMission >= 2) {
    safeHouse.setGeneratorFueled(true);
    for (const p of pickups) if (p.type === 'fuel') { p.collected = true; p.mesh.visible = false; }
  }
  if (newMission >= 3 && uniDecoderItem) { uniDecoderItem.collected = true; uniDecoderItem.mesh.visible = false; }
  if (newMission >= 5) {
    for (const p of pickups) if (p.type === 'intel') { p.collected = true; p.mesh.visible = false; }
  }

  const isAuthHost = !coop.connected || coop.isHost;
  // Spawn Mission-Specific Objectives & Encounters (ONLY Authoritative Host spawns monsters!)
  if (newMission === 2) {
    if (uniDecoderItem) { uniDecoderItem.collected = false; uniDecoderItem.mesh.visible = true; }
    if (isAuthHost) { monsters.spawn('stalker', 28, 52); monsters.spawn('stalker', 38, 70); monsters.spawn('mimic', 46, 56); }
  } else if (newMission === 3) {
    citizens.activateRescueSurvivor(34, -176);
    if (isAuthHost) { monsters.spawn('stalker', 26, -166); monsters.spawn('mimic', 38, -170); monsters.spawn('stalker', 28, -182); }
  } else if (newMission === 4) {
    const intel = pickups.find((p) => p.type === 'intel');
    if (intel) { intel.collected = false; intel.mesh.visible = true; }
    if (isAuthHost) { monsters.spawn('mimic', 32, -158); monsters.spawn('stalker', 40, -170); }
  } else if (newMission === 5) {
    weather.setTime(19.5);
    citizens.activateSalmaRescue(-28, -234);
    if (isAuthHost) { monsters.spawn('stalker', -16, -216); monsters.spawn('mimic', -34, -222); monsters.spawn('stalker', -20, -236); }
  } else if (newMission === 6) {
    weather.setTime(21.5);
    audio.play('thunder', { volume: 0.9 });
    gamepad.rumble(280, 0.6, 0.8);
    if (isAuthHost) { monsters.spawn('stalker', -34, -150); monsters.spawn('mimic', -64, -148); monsters.spawn('stalker', -90, -152); monsters.spawn('stalker', -126, -146); }
  } else if (newMission === 7) {
    document.getElementById('charge-wrap').style.display = 'none';
    if (isAuthHost) { monsters.spawn('stalker', -182, -150); monsters.spawn('mimic', -208, -148); }
  } else if (newMission === 8) {
    state.wardenDefeated = false;
    document.getElementById('boss-wrap').style.display = 'block';
    document.getElementById('boss-name').textContent = 'حارس أم درمان المقلّد';
    document.getElementById('boss-fill').style.width = '100%';
    audio.play('boss_roar', { volume: 0.9 });
    if (isAuthHost) { monsters.spawn('warden', -256, -150); monsters.spawn('stalker', -246, -138); monsters.spawn('mimic', -246, -162); }
  } else if (newMission === 9) {
    document.getElementById('boss-wrap').style.display = 'none';
    state.raceTimer = 95.0;
    document.getElementById('race-pill').style.display = 'block';
    audio.play('siren', { volume: 0.85 });
    worldRefs.mugranTerminal.collected = false;
    worldRefs.mugranTerminal.orb.material.color.setHex(0x4ade80);
    worldRefs.mugranTerminal.orbGlow.material.map = textures.glowGreen;
    worldRefs.mugranTerminal.orbGlow.material.needsUpdate = true;
    if (isAuthHost) { monsters.spawn('stalker', -185, -150); monsters.spawn('mimic', -65, -150); }
  } else if (newMission === 10) {
    state.raceTimer = 0;
    document.getElementById('race-pill').style.display = 'none';
    state.bossActive = true;
    document.getElementById('boss-wrap').style.display = 'block';
    document.getElementById('boss-name').textContent = 'ملِك الصدع الكوشي — المواجهة الأخيرة';
    document.getElementById('boss-fill').style.width = '100%';
    audio.play('boss_roar', { volume: 1.0 });
    gamepad.rumble(450, 0.85, 1.0);
    state.shake = 0.12;
    if (isAuthHost) { monsters.spawn('boss', -28, -238); monsters.spawn('stalker', -12, -230); monsters.spawn('mimic', -42, -230); }
  }
  if (coop.connected && coop.isHost) coop.sendMonstersSnapshot(monsters.serializeSnapshot());

  showSub(m.speaker, m.brief, 7200, true);
  if (broadcast && coop.connected) {
    const byName = getPlayerName();
    coop.sendChapter(newMission, state.beaconCharge, state.siegeStarted, byName);
    broadcastStoryEvent({ type: 'mission_sync', to: newMission, by: byName });
  }
}

// 4 Repeatable Side Missions Logic
function startSideMission(sideId, broadcast = true) {
  if (state.activeSide) {
    if (broadcast) showToast('لديكم مهمة جانبية نشطة بالفعل', '#facc15');
    return;
  }
  if (sideId === 'side_omd_supply' && !physics.omdurmanUnlocked) {
    if (broadcast) showToast('تتطلب فتح كبري أم درمان (المهمة 7) أولاً', '#facc15');
    return;
  }
  const isAuthHost = !coop.connected || coop.isHost;

  if (sideId === 'side_med_delivery') {
    state.activeSide = { id: sideId, timer: 75.0, hasCrate: false };
    if (medDeliveryCrate) { medDeliveryCrate.collected = false; medDeliveryCrate.mesh.visible = true; }
    showSub('مهمة جانبية — د. طارق', 'التقط صندوق الأدوية من أمام بقالة النيل وأوصله للدكتور طارق عند الصيدلية خلال 75 ثانية.', 5500, true);
  } else if (sideId === 'side_clear_souq') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 5 };
    if (isAuthHost) {
      monsters.spawn('stalker', 26, -70); monsters.spawn('stalker', 36, -86);
      monsters.spawn('mimic', 44, -98);   monsters.spawn('stalker', 30, -108);
      monsters.spawn('stalker', 42, -74);
    }
    showSub('مهمة جانبية — السوق العربي', 'اقضوا على 5 من الأصداء داخل ساحة السوق العربي.', 5200);
  } else if (sideId === 'side_clear_uni') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 6 };
    if (isAuthHost) {
      monsters.spawn('stalker', 24, 46); monsters.spawn('stalker', 42, 48);
      monsters.spawn('mimic', 36, 68);   monsters.spawn('stalker', 24, 76);
      monsters.spawn('mimic', 46, 76);   monsters.spawn('stalker', 32, 54);
    }
    showSub('مهمة جانبية — جامعة الخرطوم', 'اقضوا على 6 من الأصداء التي تهاجم ساحة كلية العلوم بجامعة الخرطوم جنوباً.', 5500, true);
  } else if (sideId === 'side_omd_supply') {
    state.activeSide = { id: sideId, timer: 110.0, hasCrate: false };
    if (omdSupplyCrate) { omdSupplyCrate.collected = false; omdSupplyCrate.mesh.visible = true; }
    showSub('مهمة جانبية — إمدادات أم درمان', 'التقط حقيبة الإمدادات من أمام بقالة النيل وأوصلها للشيخ إبراهيم في أم درمان القديمة.', 5800, true);
  } else if (sideId === 'side_east_hosp') {
    state.activeSide = { id: sideId, timer: 80.0, hasCrate: false };
    if (eastHospCrate) { eastHospCrate.collected = false; eastHospCrate.mesh.visible = true; }
    showSub('مهمة جانبية — مستشفى شرق النيل', 'التقط صندوق الإمدادات من سوق ستة الحاج يوسف وأوصله للدكتورة نوال في مستشفى شرق النيل خلال 80 ثانية!', 5800, true);
  } else if (sideId === 'side_clear_umdom') {
    state.activeSide = { id: sideId, timer: 0, kills: 0, goal: 6 };
    if (isAuthHost) {
      monsters.spawn('stalker', 214, 72); monsters.spawn('stalker', 236, 78);
      monsters.spawn('mimic', 206, 96);   monsters.spawn('stalker', 238, 104);
      monsters.spawn('mimic', 222, 112);  monsters.spawn('stalker', 196, 86);
    }
    showSub('مهمة جانبية — أم دوم وحي الهدى', 'اقضوا على 6 من الأصداء حول محطة بشائر وطريق أم دوم جنوب حي النصر.', 5500, true);
  }
  if (coop.connected && coop.isHost) coop.sendMonstersSnapshot(monsters.serializeSnapshot());
  if (broadcast) broadcastStoryEvent({ type: 'side_start', sideId, by: getPlayerName() });
  updateSideMissionPill();
  if (missionModalOpen) toggleMissionModal(false);
}

function updateSideMissionPill() {
  const pill = document.getElementById('side-mission-pill');
  if (!state.activeSide) { pill.style.display = 'none'; return; }
  pill.style.display = 'block';
  if (state.activeSide.id === 'side_med_delivery') {
    const step = state.activeSide.hasCrate ? 'أوصل الصندوق للدكتور طارق' : 'التقط الصندوق من بقالة النيل';
    pill.textContent = `مهمة جانبية: ${step} (${Math.ceil(state.activeSide.timer)}ث)`;
  } else if (state.activeSide.id === 'side_omd_supply') {
    const step = state.activeSide.hasCrate ? 'أوصل الحقيبة للشيخ إبراهيم بأم درمان' : 'التقط الحقيبة من بقالة النيل';
    pill.textContent = `مهمة جانبية: ${step} (${Math.ceil(state.activeSide.timer)}ث)`;
  } else if (state.activeSide.id === 'side_clear_souq') {
    pill.textContent = `تطهير السوق العربي: ${state.activeSide.kills}/${state.activeSide.goal}`;
  } else if (state.activeSide.id === 'side_clear_uni') {
    pill.textContent = `تأمين جامعة الخرطوم: ${state.activeSide.kills}/${state.activeSide.goal}`;
  } else if (state.activeSide.id === 'side_east_hosp') {
    const step = state.activeSide.hasCrate ? 'أوصل الإمدادات للدكتورة نوال (مستشفى شرق النيل)' : 'التقط الإمدادات من سوق ستة الحاج يوسف';
    pill.textContent = `مهمة جانبية: ${step} (${Math.ceil(state.activeSide.timer)}ث)`;
  } else if (state.activeSide.id === 'side_clear_umdom') {
    pill.textContent = `دورية أم دوم والهدى: ${state.activeSide.kills}/${state.activeSide.goal}`;
  }
}

function completeSideMission(rewardCp, title, broadcast = true) {
  state.activeSide = null;
  updateSideMissionPill();
  audio.play('mission_complete', { volume: 0.9 });
  addCash(rewardCp, `اكتملت المهمة: ${title}`);
  saveStoryProgress();
  if (broadcast) {
    broadcastStoryEvent({ type: 'side_complete', rewardCp, title, by: getPlayerName() });
  }
}

function renderMissionModal() {
  document.getElementById('mis-cash').textContent = state.cash;
  const mainCard = document.getElementById('main-mission-card');
  const m = MAIN_MISSIONS[state.mission];
  mainCard.innerHTML = m
    ? `<div style="font-weight:900;color:#e5c37e;margin-bottom:3px;">${m.code} — ${m.title}</div><div>${m.desc}</div><div style="font-size:0.72rem;color:#86efac;margin-top:4px;">المكافأة: +${m.rewardCp} CP</div>`
    : 'وضع البقاء اللانهائي نشط.';

  const sideGrid = document.getElementById('side-missions-grid');
  sideGrid.innerHTML = '';
  SIDE_MISSIONS.forEach((sm) => {
    const isAct = state.activeSide && state.activeSide.id === sm.id;
    const div = document.createElement('div');
    div.className = 's-item' + (isAct ? ' owned' : '');
    div.innerHTML = `<div><div class="s-name">${sm.title}</div><div class="s-desc">${sm.desc}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 's-buy' + (isAct ? ' equip' : '');
    btn.textContent = isAct ? 'نشطة حالياً' : `قبول (+${sm.rewardCp} CP)`;
    btn.disabled = !!state.activeSide;
    btn.onclick = () => startSideMission(sm.id);
    div.appendChild(btn);
    sideGrid.appendChild(div);
  });

  const houseGrid = document.getElementById('house-upgrades-grid');
  houseGrid.innerHTML = '';
  HOUSE_UPGRADES.forEach((up) => {
    const owned = safeHouse.houseLevel >= up.level;
    const div = document.createElement('div');
    div.className = 's-item' + (owned ? ' owned' : '');
    div.innerHTML = `<div><div class="s-name">${up.title}</div><div class="s-desc">${up.desc}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 's-buy' + (owned ? ' equip' : '');
    btn.textContent = owned ? 'مُثبّت في المنزل' : `تطوير (${up.cost} CP)`;
    btn.disabled = owned || state.cash < up.cost || safeHouse.houseLevel < up.level - 1;
    btn.onclick = () => {
      if (state.cash >= up.cost && safeHouse.houseLevel < up.level) {
        state.cash -= up.cost;
        safeHouse.setHouseLevel(up.level);
        saveCareer(state.cash, state.kills, false, 0, safeHouse.houseLevel);
        broadcastStoryEvent({ type: 'house_upgrade', level: up.level, by: getPlayerName() });
        audio.play('mission_complete', { volume: 0.85 });
        showToast(`تم ترقية المنزل الآمن إلى المستوى ${up.level}`, '#4ade80');
        updateHUD();
        renderMissionModal();
      }
    };
    div.appendChild(btn);
    houseGrid.appendChild(div);
  });
}

function toggleMissionModal(force) {
  if (phase !== 'play' || noteOpen || state.sleeping) return;
  missionModalOpen = (typeof force === 'boolean') ? force : !missionModalOpen;
  document.getElementById('mission-modal').style.display = missionModalOpen ? 'flex' : 'none';
  if (missionModalOpen) {
    shopOpen = false;
    document.getElementById('shop-modal').style.display = 'none';
    mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
    document.exitPointerLock?.();
    renderMissionModal();
  } else if (!isTouch && !gamepad.connected) {
    canvas.requestPointerLock?.();
  }
}

// ==================== ENDLESS MODE & TUTI SIEGE ====================
function startEndlessWave(waveNum) {
  state.endlessWave = waveNum;
  state.endlessSpawnLeft = 4 + waveNum * 2;
  state.endlessTimer = 1.5;
  audio.play('wave_horn', { volume: 0.9 });
  gamepad.rumble(260, 0.5, 0.8);
  const modes = ['clear', 'haboob', 'storm', 'apocalypse'];
  weather.setMode(modes[Math.floor((waveNum - 1) / 2) % modes.length], true);
  document.getElementById('chapter-badge').textContent = `موجة المقرن #${waveNum}`;
  document.getElementById('obj-text').textContent = `اصمد واقضِ على وحوش الموجة #${waveNum} — منزلك الآمن مفتوح للراحة والتجهيز`;
  showSub(`الموجة #${waveNum}`, `استعد! وحوش جديدة تندفع في شوارع الخرطوم وتوتي.`, 4600);
  if (waveNum > 1) addCash(waveNum * 75, `نجوت من الموجة #${waveNum - 1}`);
  if (waveNum % 5 === 0) {
    document.getElementById('boss-wrap').style.display = 'block';
    document.getElementById('boss-fill').style.width = '100%';
    monsters.spawn('boss', -2, -65);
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
      const spot = physics.resolveHorizontal(-4 + (Math.random() - 0.5) * 20, -35 - Math.random() * 90, 0.6);
      const roll = Math.random();
      monsters.spawn(roll < 0.22 && state.endlessWave >= 2 ? 'impostor' : (roll < 0.55 ? 'mimic' : 'stalker'), spot.x, spot.z);
    }
  } else if (alive === 0) {
    document.getElementById('boss-wrap').style.display = 'none';
    startEndlessWave(state.endlessWave + 1);
  }
}

function updateChargeBarUI() {
  const pct = Math.min(100, Math.floor(state.beaconCharge));
  const pctEl = document.getElementById('charge-pct');
  const fillEl = document.getElementById('charge-fill');
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (fillEl) fillEl.style.width = `${pct}%`;
}

function startTutiSiege(broadcast = true) {
  if (gameMode !== 'story' || state.siegeStarted || state.mission !== 6) return;
  state.siegeStarted = true;
  state.beaconCharge = 0;
  state.waveTimer = 2.0;
  worldRefs.beacon.collected = true;
  worldRefs.beacon.orb.material.color.setHex(0x38bdf8);
  worldRefs.beacon.orbGlow.material.map = textures.glowCyan;
  worldRefs.beacon.orbGlow.material.needsUpdate = true;
  document.getElementById('charge-wrap').style.display = 'block';
  updateChargeBarUI();
  audio.play('siren', { volume: 0.72 });
  gamepad.rumble(250, 0.5, 0.75);
  const isCoop = coop.isOnline && coop.connected;
  showSub('حصار محطة جزيرة توتي', isCoop ? 'المحطة تشحن (0% إلى 100%) — احذر الصدى المقلّد لشكل وصوت شريكك!' : 'المحطة تشحن (0% إلى 100%) — دافع عن البرج لمدة 35 ثانية!', 6500, true);
  if (!coop.connected || coop.isHost) {
    monsters.spawn('stalker', -120, -144);
    monsters.spawn('stalker', -120, -156);
    if (isCoop && !state.impostorSpawned) { state.impostorSpawned = true; monsters.spawn('impostor', -116, -150); }
    else monsters.spawn('mimic', -116, -150);
    if (coop.connected) coop.sendMonstersSnapshot(monsters.serializeSnapshot());
  }
  if (broadcast) coop.sendChapter(6, 0, true);
}

let lastChargeNet = 0;
function updateChapter4Siege(dt, elapsed) {
  if (gameMode !== 'story' || state.mission !== 6 || !state.siegeStarted) return;
  const focusPos = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  let distToBeacon = Math.hypot(focusPos.x - worldRefs.beacon.pos.x, focusPos.z - worldRefs.beacon.pos.z);
  if (coop.connected) {
    for (const fp of coop.getAllFriendPositions()) {
      const df = Math.hypot(fp.pos.x - worldRefs.beacon.pos.x, fp.pos.z - worldRefs.beacon.pos.z);
      if (df < distToBeacon) distToBeacon = df;
    }
  }
  const chargeRate = distToBeacon < 34 ? (100 / 35) : (100 / 48);

  if (!coop.connected || coop.isHost) {
    state.beaconCharge = Math.min(100, state.beaconCharge + chargeRate * dt);
    updateChargeBarUI();
    if (coop.connected && elapsed - lastChargeNet > 0.35) {
      lastChargeNet = elapsed;
      coop.sendChapter(6, state.beaconCharge, true);
    }
    state.waveTimer -= dt;
    if (state.waveTimer <= 0 && monsters.monsters.length < 7) {
      state.waveTimer = 9.0;
      const sz = -150 + (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 10);
      monsters.spawn(Math.random() < 0.45 ? 'mimic' : 'stalker', -114, sz);
    }
    if (state.beaconCharge >= 100) {
      audio.play('mission_complete', { volume: 0.9 });
      addCash(MAIN_MISSIONS[6].rewardCp, 'اكتمل شحن محطة توتي');
      advanceToMission(7, true);
    }
  }
}

function startDawnCutscene(broadcast = true) {
  if (phase === 'cutscene' || phase === 'end') return;
  if (vehicles.activeVehicle) exitActiveVehicle();
  if (vehicles.gunnerVehicle) exitTruckBed();
  if (timeShift.active) timeShift.toggle();
  phase = 'cutscene';
  state.cutsceneTimer = 0;
  mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
  shopOpen = false; noteOpen = false; missionModalOpen = false;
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
  document.getElementById('mission-modal').style.display = 'none';
  document.getElementById('map-modal').style.display = 'none';
  document.getElementById('garage-modal').style.display = 'none';
  document.getElementById('bed-hud').style.display = 'none';
  document.getElementById('race-pill').style.display = 'none';
  weaponRig.visible = false;
  playerAvatar.root.visible = false;

  audio.play('mission_complete', { volume: 1.0 });
  gamepad.rumble(500, 0.5, 0.8);
  showSub('فجر الخرطوم — 05:30', 'انغلق الصدع فوق برج الفاتح، وعادت مياه النيل للجريان تحت شمس الصباح.', 5600, true);
  if (broadcast) coop.sendVictory();
}

// ==================== CAMERA PERSPECTIVE & VEHICLES ====================
function toggleCameraPerspective() {
  if (vehicles.activeVehicle) return;
  state.thirdPerson = !state.thirdPerson;
  audio.playClick();
  const btn = document.getElementById('cam-hud-btn');
  btn.textContent = state.thirdPerson ? 'منظور 3rd' : '1st / 3rd';
  btn.classList.toggle('on-pill', state.thirdPerson);
  showToast(state.thirdPerson ? 'منظور الشخص الثالث' : 'منظور الشخص الأول', '#93c5fd');
}

// ==================== GARAGE TUNING WORKSHOP (AL-NASR BLOCK 26) ====================
function renderGarageModal() {
  document.getElementById('gar-cash').textContent = state.cash;
  const t = vehicles.tuning;
  document.querySelectorAll('#garage-paints .q-btn').forEach((btn) => {
    const hex = parseInt(btn.dataset.hex, 16);
    btn.classList.toggle('sel', t.colorHex === hex);
  });

  const grid = document.getElementById('garage-upgrades-grid');
  grid.innerHTML = '';
  const items = [
    {
      name: 'ترقية المحرك والتيربو (+25% سرعة)',
      desc: 'يزيد السرعة القصوى والتسارع للبوكس والركشة في الشوارع والكباري.',
      cost: 220,
      owned: !!t.turbo,
      action: () => {
        if (!t.turbo && state.cash >= 220) {
          state.cash -= 220;
          vehicles.applyTuning({ turbo: true });
          saveTuning();
          audio.play('mission_complete', { volume: 0.85 });
          showToast('تم تركيب تيربو المحرك بنجاح', '#86efac');
          updateHUD(); renderGarageModal();
        }
      }
    },
    {
      name: 'صدام فولاذي مصفّح للدهس (+60% ضرر)',
      desc: 'يركّب صداماً فولاذياً أمام البوكس، يرفع ضرر الدهس +60% ويقلل الضرر عليك إلى 20%.',
      cost: 260,
      owned: !!t.armorRam,
      action: () => {
        if (!t.armorRam && state.cash >= 260) {
          state.cash -= 260;
          vehicles.applyTuning({ armorRam: true });
          saveTuning();
          audio.play('mission_complete', { volume: 0.85 });
          showToast('تم تركيب الصدام الفولاذي المصفّح', '#86efac');
          updateHUD(); renderGarageModal();
        }
      }
    }
  ];
  items.forEach((it) => {
    const card = document.createElement('div');
    card.className = 's-item' + (it.owned ? ' owned' : '');
    card.innerHTML = `<div><div class="s-name">${it.name}</div><div class="s-desc">${it.desc}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 's-buy' + (it.owned ? ' equip' : '');
    btn.textContent = it.owned ? 'مُثبّت في المركبة' : `تركيب (${it.cost} CP)`;
    btn.disabled = it.owned || state.cash < it.cost;
    btn.onclick = it.action;
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

function toggleGarageModal(force) {
  if (phase !== 'play' || noteOpen || state.sleeping) return;
  garageModalOpen = (typeof force === 'boolean') ? force : !garageModalOpen;
  document.getElementById('garage-modal').style.display = garageModalOpen ? 'flex' : 'none';
  if (garageModalOpen) {
    shopOpen = false; missionModalOpen = false; mapModalOpen = false;
    document.getElementById('shop-modal').style.display = 'none';
    document.getElementById('mission-modal').style.display = 'none';
    document.getElementById('map-modal').style.display = 'none';
    mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
    document.exitPointerLock?.();
    renderGarageModal();
  } else if (!isTouch && !gamepad.connected) {
    canvas.requestPointerLock?.();
  }
}

document.getElementById('close-garage-modal').onclick = () => toggleGarageModal(false);
document.querySelectorAll('#garage-paints .q-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const hex = parseInt(btn.dataset.hex, 16);
    vehicles.applyTuning({ colorHex: hex });
    saveTuning();
    audio.playClick();
    showToast(`تم تغيير طلاء البوكس إلى: ${btn.textContent}`, '#e5c37e');
    renderGarageModal();
  });
});

// ==================== CO-OP & SOLO PICKUP TRUCK BED GUNNER ====================
function enterTruckBed(v) {
  if (!v || v.kind !== 'hilux') return;
  if (vehicles.activeVehicle) exitActiveVehicle();
  if (vehicles.gunnerVehicle) exitTruckBed();
  vehicles.gunnerVehicle = v;
  state.crouch = false;
  weaponRig.visible = !state.thirdPerson;
  document.getElementById('veh-hud').style.display = 'none';
  document.getElementById('bed-hud').style.display = 'block';
  document.getElementById('crosshair-wrap').style.display = 'block';
  if (isTouch) {
    document.getElementById('drive-touch').style.display = 'none';
    document.getElementById('touch-controls').style.display = 'block';
  }
  carRadio.start();
  audio.playClick();
  showToast('ركبت في صندوق البوكس الخلفي — صوّب وأطلق النار بحرية!', '#86efac');
}

function exitTruckBed() {
  if (!vehicles.gunnerVehicle) return;
  const v = vehicles.gunnerVehicle;
  vehicles.gunnerVehicle = null;
  carRadio.stop();
  document.getElementById('bed-hud').style.display = 'none';
  const sideAng = v.mesh.rotation.y + Math.PI / 2;
  const tx = v.mesh.position.x + Math.sin(sideAng) * (v.radius + 1.15);
  const tz = v.mesh.position.z + Math.cos(sideAng) * (v.radius + 1.15);
  const safe = physics.resolveHorizontal(tx, tz, 0.55);
  state.pos.set(safe.x, 1.72, safe.z);
  showToast('نزلت من صندوق البوكس', '#93c5fd');
}

function switchDriverAndBed() {
  if (vehicles.activeVehicle && vehicles.activeVehicle.kind === 'hilux') {
    const v = vehicles.activeVehicle;
    enterTruckBed(v);
  } else if (vehicles.gunnerVehicle) {
    const v = vehicles.gunnerVehicle;
    if (coop.connected && coop.friendVehId === v.id) {
      showToast('شريكك يقود البوكس حالياً — غطّه بالسلاح من الصندوق!', '#facc15');
      return;
    }
    exitTruckBed();
    enterVehicle(v);
  }
}

document.getElementById('btn-car-radio').onclick = () => {
  const st = carRadio.nextStation();
  document.getElementById('veh-radio-lbl').textContent = st.name;
  showToast(st.name, '#7dd3fc');
};
document.getElementById('btn-to-bed').onclick = switchDriverAndBed;
document.getElementById('btn-bed-to-driver').onclick = switchDriverAndBed;
document.getElementById('btn-bed-exit').onclick = exitTruckBed;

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
  document.getElementById('veh-name').textContent = v.name;
  if (isTouch) {
    document.getElementById('touch-controls').style.display = 'none';
    document.getElementById('drive-touch').style.display = 'block';
  }
  document.getElementById('btn-to-bed').style.display = v.kind === 'hilux' ? 'inline-block' : 'none';
  carRadio.start();
  document.getElementById('veh-radio-lbl').textContent = carRadio.getStationName();
  showToast(`ركبت ${v.name} — اضغط [J] لتغيير محطة الراديو`, '#e5c37e');
}

function exitActiveVehicle() {
  if (!vehicles.activeVehicle) return;
  const v = vehicles.exit(state.pos);
  state.yaw = v.mesh.rotation.y + Math.PI;
  state.pitch = 0;
  weaponRig.visible = !state.thirdPerson;
  document.getElementById('veh-hud').style.display = 'none';
  document.getElementById('crosshair-wrap').style.display = 'block';
  carRadio.stop();
  if (isTouch) {
    document.getElementById('drive-touch').style.display = 'none';
    document.getElementById('touch-controls').style.display = 'block';
  }
}

// ==================== UI HELPERS ====================
let lastBridgeWarn = 0;
let _lastLocName = '';
let _lastSafeTag = null;
let _lastDistTxt = '';
function updateWaypointAndLocation() {
  const focusPos = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  const locName = physics.getDistrictName(focusPos.x, focusPos.z);
  if (locName !== _lastLocName) {
    _lastLocName = locName;
    document.getElementById('loc-badge').textContent = locName;
  }
  const nowMs = performance.now();
  if (!physics.mugranUnlocked && focusPos.z < -191 && focusPos.x > -12 && focusPos.x < 12) {
    if (nowMs - lastBridgeWarn > 4200) {
      lastBridgeWarn = nowMs;
      showToast('بوابة ساحة المقرن مغلقة — أكمل المهمة 4 (مفاتيح المسلّة) لفتحها', '#facc15');
    }
  } else if (!physics.bridgeUnlocked && focusPos.x < -8.2 && focusPos.z < -140 && focusPos.z > -160) {
    if (nowMs - lastBridgeWarn > 4200) {
      lastBridgeWarn = nowMs;
      showToast('بوابة كبري توتي مغلقة — أنقذ د. سلمى في المهمة 5 لفتح الكبري', '#facc15');
    }
  } else if (!physics.omdurmanUnlocked && focusPos.x < -154 && focusPos.z < -140 && focusPos.z > -160) {
    if (nowMs - lastBridgeWarn > 4200) {
      lastBridgeWarn = nowMs;
      showToast('بوابة كبري أم درمان مغلقة — أكمل شحن محطة توتي (المهمة 6) أولاً', '#facc15');
    }
  }
  // Mission 7 Arrival Trigger: Crossing Omdurman Bridge into Old Omdurman Plaza!
  if (gameMode === 'story' && state.mission === 7 && focusPos.x < -226) {
    audio.play('mission_complete', { volume: 0.9 });
    addCash(MAIN_MISSIONS[7].rewardCp, 'وصلت إلى أم درمان القديمة!');
    advanceToMission(8, true);
  }
  const inHome = safeHouse.isInsideSafeZone(focusPos.x, focusPos.z);
  if (inHome !== _lastSafeTag) {
    _lastSafeTag = inHome;
    document.getElementById('safezone-tag').style.display = inHome ? 'inline-block' : 'none';
  }

  if (state.customWaypoint && Math.hypot(state.customWaypoint.x - focusPos.x, state.customWaypoint.z - focusPos.z) < 7.0) {
    state.customWaypoint = null;
    showToast('وصلت إلى علامة GPS المحددة', '#86efac');
  }
  const wp = state.customWaypoint || getActiveObjectivePosition();
  if (wp && worldRefs.waypointBeam) {
    const showBeam = gameMode === 'story' && state.mission <= 9 && !state.siegeStarted;
    worldRefs.waypointBeam.visible = showBeam;
    if (showBeam) {
      worldRefs.waypointBeam.position.set(wp.x, 21, wp.z);
      worldRefs.waypointBeam.material.color.setHex(state.mission === 4 ? 0x4ade80 : 0x38bdf8);
    }
    const distM = Math.round(Math.hypot(wp.x - focusPos.x, wp.z - focusPos.z));
    const distTxt = `الهدف: ${distM}م`;
    if (distTxt !== _lastDistTxt) {
      _lastDistTxt = distTxt;
      document.getElementById('dist-badge').textContent = distTxt;
    }
  }
}

function updatePerkBadgesUI() {
  const el = document.getElementById('perk-pills');
  if (!el) return;
  let htmlStr = '';
  if (perks.hasJabana) htmlStr += '<span class="perk-tag">قهوة جبنة</span>';
  if (perks.hasShai) htmlStr += '<span class="perk-tag shai">شاي مقنّن</span>';
  if (state.goldSkin) htmlStr += '<span class="perk-tag">سكن كوش</span>';
  el.innerHTML = htmlStr;
}

function updateHUD() {
  document.getElementById('cash-val').textContent = state.cash;
  document.getElementById('c-notes').textContent = `${state.notes}/8`;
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
function showToast(txt, col = '#e5c37e') {
  const el = document.getElementById('combat-toast');
  el.textContent = txt;
  el.style.color = col;
  el.style.opacity = '1';
  el.style.transform = 'translate(-50%, -8px)';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translate(-50%, 0)'; }, 1150);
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
  if (reason) showToast(`${reason}  +${amount} CP`, '#e5c37e');
}

// ==================== WEAPONS & COMBAT ====================
const raycaster = new THREE.Raycaster();

function selectWeapon(id) {
  if (!weapons[id] || !weapons[id].owned) return;
  currentWpn = weapons[id];
  state.reloading = false;
  for (const k of wpnOrder) wpnMeshes[k].visible = (k === id);
  triggerEquip();
  audio.playClick();
  updateHUD();
}

function cycleWeapon() {
  const owned = wpnOrder.filter((k) => weapons[k].owned);
  if (owned.length <= 1) return;
  selectWeapon(owned[(owned.indexOf(currentWpn.id) + 1) % owned.length]);
  showToast(currentWpn.name, '#e5c37e');
}

function startReload() {
  if (vehicles.activeVehicle || state.reloading || currentWpn.mag === currentWpn.magSize || currentWpn.reserve <= 0) return;
  state.reloading = true;
  state.reloadDuration = perks.hasJabana ? 0.62 : 1.22;
  state.reloadTimer = state.reloadDuration;
  state.ads = false;
  audio.play('reload', { volume: 0.85, rate: perks.hasJabana ? 1.45 : 1.0 });
  document.getElementById('wpn-name').textContent = 'جاري التعمير...';
}

function useMedkit() {
  if (state.meds <= 0 || state.hp >= state.maxHp) return;
  state.meds--;
  state.hp = Math.min(state.maxHp, state.hp + (perks.hasShai ? 90 : 55));
  audio.play('cash', { volume: 0.7 });
  flashScreen('rgba(34, 197, 94, 0.45)');
  showToast('تم استخدام حقيبة الإسعاف', '#86efac');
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
  if (phase !== 'play' || shopOpen || noteOpen || missionModalOpen || state.downed || vehicles.activeVehicle || state.nades <= 0) return;
  state.nades--;
  updateHUD();
  audio.play('dash', { volume: 0.65 });

  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const origin = state.pos.clone().addScaledVector(dir, 0.65);

  physics.spawnGrenade(origin, dir, (blastPos) => {
    audio.play('explosion', { volume: 1.0, pitchVar: 0.05 });
    citizens.triggerGunfirePanic(blastPos);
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
        if (coop.connected && !coop.isHost) {
          coop.sendMonsterDamage(m.id, dmgVal, false, 1.4, blastPos.x, blastPos.z);
        } else {
          const res = monsters.damage(m, dmgVal, false, m.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)), blastPos, 1.4);
          handleMonsterDamageUI(m, res.killed, false, res.enragedNow);
        }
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
  if (monster.kind === 'warden') {
    document.getElementById('boss-fill').style.width = `${Math.max(0, (monster.hp / monster.maxHp) * 100)}%`;
  }
  if (monster.kind === 'boss') {
    document.getElementById('boss-fill').style.width = `${Math.max(0, (monster.hp / monster.maxHp) * 100)}%`;
    if (enragedNow && !state.bossEnraged) {
      state.bossEnraged = true;
      weather.setMode('apocalypse', true);
      weather.triggerLightning(state.pos);
      audio.play('boss_roar', { volume: 1.0 });
      gamepad.rumble(420, 0.8, 1.0);
      state.shake = 0.1;
      showSub('تحذير المقرن', 'اشتدت عاصفة الصدع وتضاعفت سرعة ملِك الصدع الكوشي!', 5500, true);
      monsters.spawn('mimic', -128, -138);
      monsters.spawn('mimic', -128, -162);
    }
  }
  if (!killed) return;

  state.kills++;
  const bonus = isHead ? 40 : (wasRoadkill ? 30 : 0);
  audio.play('cash', { volume: 0.72 });
  const msg = wasRoadkill ? 'قضاء بالمركبة' : (monster.kind === 'impostor' ? 'تدمير الصدى المقلّد' : (isHead ? 'إصابة رأس قاتلة' : 'تم القضاء على الهدف'));
  addCash(monster.cashReward + bonus, msg);

  // Side Missions: Clear Souq, University & Um Dom shared progress!
  if (state.activeSide && (state.activeSide.id === 'side_clear_souq' || state.activeSide.id === 'side_clear_uni' || state.activeSide.id === 'side_clear_umdom')) {
    state.activeSide.kills++;
    updateSideMissionPill();
    broadcastStoryEvent({ type: 'side_progress', sideId: state.activeSide.id, kills: state.activeSide.kills });
    if (state.activeSide.kills >= state.activeSide.goal) {
      const rw = state.activeSide.id === 'side_clear_umdom' ? 320 : (state.activeSide.id === 'side_clear_uni' ? 300 : 240);
      const ttl = state.activeSide.id === 'side_clear_umdom' ? 'دورية أم دوم وحي الهدى' : (state.activeSide.id === 'side_clear_uni' ? 'تأمين حرم جامعة الخرطوم' : 'تطهير زقاق السوق العربي');
      completeSideMission(rw, ttl);
    }
  }

  // Mission 8 Mini-Boss Defeated -> Allow Activating Old Omdurman Beacon!
  if (monster.kind === 'warden') {
    state.wardenDefeated = true;
    broadcastStoryEvent({ type: 'warden_dead' });
    document.getElementById('boss-wrap').style.display = 'none';
    audio.play('mission_complete', { volume: 0.9 });
    updateMissionHUD();
    showSub('الشيخ إبراهيم — أم درمان', 'أحسنت! سقط حارس أم درمان — توجه الآن لتفعيل منارة أم درمان القديمة في غرب الساحة!', 6200, true);
  }

  if (monster.kind !== 'boss' && Math.random() < 0.5) {
    spawnPickup(Math.random() < 0.72 ? 'ammo' : 'med', new THREE.Vector3(monster.mesh.position.x, 0.42, monster.mesh.position.z));
  }
  if (monster.kind === 'boss') {
    document.getElementById('boss-wrap').style.display = 'none';
    if (gameMode === 'story') startDawnCutscene(true);
    else showToast('تم إسقاط زعيم الموجة (+500 CP)', '#86efac');
  }
}

function fireWeapon() {
  if (phase !== 'play' || shopOpen || noteOpen || missionModalOpen || state.downed || vehicles.activeVehicle || state.reloading || state.fireCd > 0) return;
  if (currentWpn.mag <= 0) { audio.playClick(); startReload(); return; }

  currentWpn.mag--;
  state.fireCd = currentWpn.rate * (state.goldSkin ? 0.85 : 1.0);
  state.recoil = currentWpn.recoilAmt;
  triggerShotAnim(currentWpn.recoilAmt);
  playerAvatar.triggerRecoil();
  state.shake = 0.017 * currentWpn.recoilAmt;
  audio.play(currentWpn.id, { volume: 0.92, pitchVar: 0.035 });
  citizens.triggerGunfirePanic(state.pos);
  gamepad.rumble(currentWpn.id === 'akm' ? 65 : 150, 0.35, currentWpn.id === 'akm' ? 0.4 : 0.85);
  updateHUD();

  const ejectPos = new THREE.Vector3(0.32, -0.17, -0.34).applyMatrix4(camera.matrixWorld);
  const rightVec = new THREE.Vector3(1, 0.25, -0.1).applyQuaternion(camera.quaternion);
  physics.spawnShell(ejectPos, rightVec);

  const mFlash = wpnMeshes[currentWpn.id].userData.flash;
  mFlash.visible = !state.thirdPerson;
  const muzzlePos = new THREE.Vector3();
  if (state.thirdPerson) muzzlePos.copy(state.pos).add(new THREE.Vector3(0, -0.15, 0));
  else mFlash.getWorldPosition(muzzlePos);

  fxLight.color.setHex(currentWpn.id === 'sniper' ? 0x38bdf8 : 0xffb84d);
  fxLight.position.copy(muzzlePos);
  fxLight.intensity = 32;
  setTimeout(() => { mFlash.visible = false; fxLight.intensity = 0; }, 48);

  // Volumetric Gunsmoke Puff from Barrel!
  const smokeDir = new THREE.Vector3();
  camera.getWorldDirection(smokeDir);
  vfx.spawnMuzzleSmoke(muzzlePos, smokeDir, currentWpn.id === 'shotgun' ? 3 : 1);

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

    const rawHits = raycaster.intersectObjects(monsters.hitboxes, false);
    // In 3rd-Person, ignore hits behind the player's avatar (between chase camera and player)!
    const minHitDist = (state.thirdPerson && !(state.ads && currentWpn.id === 'sniper')) ? 2.1 : 0.1;
    const hits = rawHits.filter((h) => h.distance >= minHitDist && h.distance < 98);
    let hitHandled = false;

    if (hits.length > 0) {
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
        if (coop.connected && !coop.isHost) {
          physics.spawnBurst(h.point, isHead ? 0xff2e2e : 0xffa62b, isHead ? 7 : 4, 5.5);
          coop.sendMonsterDamage(m.id, dmg, isHead, knock, state.pos.x, state.pos.z);
        } else {
          const res = monsters.damage(m, dmg, isHead, h.point, state.pos, knock);
          handleMonsterDamageUI(m, res.killed, isHead, res.enragedNow);
        }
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
        const knock = currentWpn.id === 'shotgun' ? 0.7 : 0;
        if (coop.connected && !coop.isHost) {
          physics.spawnBurst(pt, 0xffa62b, 4, 5.5);
          coop.sendMonsterDamage(bestM.id, dmg, false, knock, state.pos.x, state.pos.z);
        } else {
          const res = monsters.damage(bestM, dmg, false, pt, state.pos, knock);
          if (bestM.kind === 'boss') syncBossHealth(bestM, dmg);
          handleMonsterDamageUI(bestM, res.killed, false, res.enragedNow);
        }
        physics.spawnTracer(muzzlePos, pt, 0xffcf6e);
        hitHandled = true;
      }
    }

    if (!hitHandled && p < 3) {
      let endPt = camera.position.clone().add(raycaster.ray.direction.clone().multiplyScalar(72));
      if (p === 0 && worldRefs.worldHitMeshes && worldRefs.worldHitMeshes.length > 0) {
        const wHits = raycaster.intersectObjects(worldRefs.worldHitMeshes, false);
        if (wHits.length > 0 && wHits[0].distance < 78) {
          endPt = wHits[0].point.clone();
          const nrm = wHits[0].face
            ? wHits[0].face.normal.clone().transformDirection(wHits[0].object.matrixWorld).normalize()
            : new THREE.Vector3(0, 1, 0);
          vfx.spawnSurfaceImpact(endPt, nrm, Math.abs(nrm.y) > 0.7);
          physics.spawnBurst(endPt, 0xd8c8a8, 3, 4.2);
        }
      }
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

// ==================== ARMORY SHOP (CLEAN AAA LABELS) ====================
function renderShop() {
  document.getElementById('shop-cash').textContent = state.cash;
  const grid = document.getElementById('shop-grid');
  const catalog = [
    {
      name: 'شوتقن المقرن (M870)', desc: '6 شظايا قريبة المدى بضرر مرتفع ودفع قوي للخصم',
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
      name: 'قناصة كوش (منظار 2.5x)', desc: 'اختراق الأهداف مع ضرر رأس مضاعف للزعيم',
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
      name: 'طلاء كوش الذهبي', desc: 'طلاء ذهبي منقوش لجميع الأسلحة مع زيادة +15% في سرعة الإطلاق',
      cost: 350, owned: state.goldSkin, isUpgrade: true,
      action: () => {
        if (!state.goldSkin && state.cash >= 350) {
          state.cash -= 350; state.goldSkin = true;
          applyGoldSkin(); playerAvatar.setGoldSkin(true, textures.gunKushGold);
          audio.play('perk_drink'); showToast('تم تجهيز طلاء كوش الذهبي', '#e5c37e'); renderShop();
        }
      }
    },
    {
      name: `تطوير الضرر (المستوى ${state.dmgLevel})`, desc: 'يرفع قوة الطلقات لجميع الأسلحة بنسبة +25%',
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
      name: 'درع تكتيكي (+50)', desc: 'يمتص 65% من أضرار الهجمات قبل الصحة',
      cost: 90, owned: state.armor >= state.maxArmor, isUpgrade: true,
      action: () => {
        if (state.cash >= 90 && state.armor < state.maxArmor) {
          state.cash -= 90; state.armor = Math.min(state.maxArmor, state.armor + 50);
          audio.play('cash'); renderShop();
        }
      }
    },
    {
      name: 'حزمة إمدادات كاملة', desc: 'تعبئة احتياطي الذخيرة + 2 قنبلة شظايا + حقيبة إسعاف',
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
    const label = it.active ? 'مُجهّز حالياً' : (it.owned ? (done ? 'مكتمل' : 'تجهيز السلاح') : `شراء (${it.cost} CP)`);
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
  if (phase !== 'play' || noteOpen || state.sleeping) return;
  shopOpen = (typeof force === 'boolean') ? force : !shopOpen;
  document.getElementById('shop-modal').style.display = shopOpen ? 'flex' : 'none';
  if (shopOpen) {
    missionModalOpen = false;
    mapModalOpen = false;
    document.getElementById('mission-modal').style.display = 'none';
    document.getElementById('map-modal').style.display = 'none';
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

// ==================== UNIFIED CONTEXT INTERACTION (SAFE HOUSE, NPCs, PICKUPS, PERKS, VEHICLES) ====================
let activeAction = null;
let lastPromptText = '';

function checkInteractables() {
  if (vehicles.activeVehicle) {
    activeAction = null;
    if (lastPromptText !== '') {
      lastPromptText = '';
      document.getElementById('interact-prompt').style.display = 'none';
      document.getElementById('t-interact').style.display = 'none';
    }
    return;
  }

  activeAction = null;

  // 1. Check Pickups & Auto-collect Supplies
  let bestPickup = null;
  let bestDist = 4.2;
  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    if (p.collected || (p.mesh && !p.mesh.visible)) continue;
    if (p.type === 'beacon' && (gameMode === 'endless' || state.mission !== 6)) continue;
    if (p.type === 'omd_beacon' && (gameMode === 'endless' || state.mission !== 8)) continue;
    if (p.type === 'mugran_terminal' && (gameMode === 'endless' || state.mission !== 9)) continue;
    const d = Math.hypot(state.pos.x - p.pos.x, state.pos.z - p.pos.z);
    if ((p.type === 'ammo' || p.type === 'med') && d < 2.2) {
      collectPickup(p);
      continue;
    }
    if (d < bestDist) { bestDist = d; bestPickup = p; }
  }

  if (bestPickup) {
    activeAction = { kind: 'pickup', ref: bestPickup, label: bestPickup.label };
  } else {
    // 2. Check Safe House Interactive Stations (Beds, Gate, Generator, Mission Desk, Wardrobe)
    const houseAct = safeHouse.findNearbyAction(state.pos);
    if (houseAct) {
      let lbl = houseAct.label;
      if (houseAct.type === 'house_gate') lbl = safeHouse.gateOpen ? 'إغلاق بوابة الحوش الحديدية' : 'فتح بوابة الحوش الحديدية';
      else if (houseAct.type === 'house_gen') lbl = safeHouse.generatorFueled ? 'مولّد المنزل يعمل بكفاءة' : `تزويد المولّد بالوقود (${state.fuelCans}/2 جالون)`;
      activeAction = { kind: 'house', ref: houseAct, label: lbl };
    }
    // 3. Check Street NPCs & Rescue Target Salem
    if (!activeAction) {
      const npcAct = citizens.findNearbyInteractable(state.pos, 4.0);
      if (npcAct) activeAction = { kind: 'npc', ref: npcAct, label: npcAct.label };
    }
    // 4. Check Sudanese Perk Kiosks
    if (!activeAction) {
      const perkAct = perks.findNearby(state.pos, 4.2);
      if (perkAct) activeAction = { kind: 'perk', ref: perkAct, label: perkAct.label };
    }
    // 5. Check Drivable Vehicles (Hilux / Raksha)
    if (!activeAction) {
      const veh = vehicles.findNearest(state.pos, 4.6);
      if (veh) {
        const p2DrivingIt = splitScreen && player2.activeVehicle === veh;
        const peerDriver = coop.connected ? coop.getDriverForVehicle(veh.id) : null;
        const friendDrivingIt = (p2DrivingIt || !!peerDriver) && veh.kind === 'hilux';
        const driverName = peerDriver ? peerDriver.stats.name : (p2DrivingIt ? 'اللاعب 2' : coop.friendStats.name);
        activeAction = {
          kind: friendDrivingIt ? 'vehicle_bed' : 'vehicle',
          ref: veh,
          label: friendDrivingIt ? `الركوب في صندوق البوكس مع ${driverName} (قناص خلفي)` : `قيادة ${veh.name}`
        };
      }
    }
  }

  const keyHint = isTouch ? '' : (gamepad.connected ? '[△] ' : '[E] ');
  const txt = activeAction ? `${keyHint}${activeAction.label}` : '';
  if (txt !== lastPromptText) {
    lastPromptText = txt;
    const pr = document.getElementById('interact-prompt');
    const ti = document.getElementById('t-interact');
    if (txt) { pr.textContent = txt; pr.style.display = 'block'; ti.style.display = 'flex'; }
    else { pr.style.display = 'none'; ti.style.display = 'none'; }
  }
}

function handleContextInteract() {
  if (vehicles.activeVehicle) { exitActiveVehicle(); return; }
  if (vehicles.gunnerVehicle) { exitTruckBed(); return; }
  if (!activeAction) return;

  if (activeAction.kind === 'pickup') {
    collectPickup(activeAction.ref);
  } else if (activeAction.kind === 'house') {
    const h = activeAction.ref;
    if (h.type === 'house_gate') {
      const isOpen = safeHouse.toggleGate();
      if (!isOpen) {
        const res = physics.resolveHorizontal(state.pos.x, state.pos.z, 0.52);
        state.pos.x = res.x; state.pos.z = res.z;
      }
      coop.sendGate(isOpen);
      showToast(isOpen ? 'تم فتح بوابة الحوش' : 'تم تأمين وإغلاق بوابة الحوش', '#e5c37e');
    } else if (h.type === 'house_bed') {
      beginSleepAttempt();
    } else if (h.type === 'house_desk') {
      toggleMissionModal(true);
    } else if (h.type === 'house_armory') {
      safeHouse.outfitIndex = (safeHouse.outfitIndex + 1) % 3;
      const outfitName = playerAvatar.setOutfit(safeHouse.outfitIndex);
      if (safeHouse.houseLevel >= 3) {
        weapons.akm.reserve = Math.max(weapons.akm.reserve, 150);
        weapons.shotgun.reserve = Math.max(weapons.shotgun.reserve, 36);
        weapons.sniper.reserve = Math.max(weapons.sniper.reserve, 25);
        audio.play('reload', { volume: 0.75 });
        showToast(`تم تغيير الزي إلى «${outfitName}» وتعبئة الذخيرة مجاناً`, '#86efac');
      } else {
        audio.playClick();
        showToast(`تم تغيير الزي إلى «${outfitName}» (اضغط P للشخص الثالث)`, '#93c5fd');
      }
      updateHUD();
    } else if (h.type === 'house_garage') {
      toggleGarageModal(true);
    } else if (h.type === 'house_gen') {
      if (safeHouse.generatorFueled) {
        showToast('المولّد يعمل بالفعل ويضيء الحوش', '#86efac');
      } else if (state.fuelCans >= 2) {
        safeHouse.setGeneratorFueled(true);
        audio.play('mission_complete', { volume: 0.95 });
        addCash(MAIN_MISSIONS[1].rewardCp, 'تم تشغيل مولّد المنزل الآمن');
        broadcastStoryEvent({ type: 'gen_fueled', by: getPlayerName() });
        if (gameMode === 'story' && state.mission === 1) advanceToMission(2, true);
      } else {
        audio.playClick();
        showToast(`تحتاج إلى جالوني وقود من السوق العربي (معك ${state.fuelCans}/2)`, '#facc15');
      }
    }
  } else if (activeAction.kind === 'npc') {
    const act = activeAction.ref;
    if (act.type === 'npc_rescue') {
      act.ref.following = true;
      act.ref.remoteEscort = false;
      broadcastStoryEvent({ type: 'salem_follow', by: getPlayerName() });
      audio.play('radio_beep', { volume: 0.65 });
      updateMissionHUD();
      showSub('المهندس سالم', 'شكراً لوصولك! سأتبعك الآن — أركبني في البوكس أو تحرك أمامي نحو منزلك الآمن في شارع النيل!', 5800, true);
    } else if (act.type === 'npc_salma') {
      act.ref.following = true;
      act.ref.remoteEscort = false;
      broadcastStoryEvent({ type: 'salma_follow', by: getPlayerName() });
      audio.play('radio_beep', { volume: 0.65 });
      updateMissionHUD();
      showSub('د. سلمى', 'أخيراً وصلت! سأتبعك الآن — انطلق بنا نحو منزلك الآمن بحي النصر (مربع 26)!', 5800, true);
    } else if (act.type === 'npc_talk') {
      const c = act.ref;
      if (c.id === 'tariq' && state.activeSide && state.activeSide.id === 'side_med_delivery' && state.activeSide.hasCrate) {
        completeSideMission(260, 'توصيل الأدوية للدكتور طارق');
        showSub('د. طارق', 'وصلت في الوقت المناسب! هذه مكافأتك بالكاش بوينت.', 4500);
      } else if (c.id === 'tariq' && !state.activeSide) {
        startSideMission('side_med_delivery');
      } else if (c.id === 'ibrahim' && state.activeSide && state.activeSide.id === 'side_omd_supply' && state.activeSide.hasCrate) {
        completeSideMission(400, 'إمدادات أم درمان العاجلة');
        showSub('الشيخ إبراهيم', 'بارك الله فيك! وصلت الإمدادات لأهالي أم درمان في وقتها.', 4800, true);
      } else if (c.id === 'nawal' && state.activeSide && state.activeSide.id === 'side_east_hosp' && state.activeSide.hasCrate) {
        completeSideMission(280, 'إمدادات مستشفى شرق النيل');
        showSub('د. نوال', 'شكراً لوصولك السريع! هذه الإمدادات ستنقذ الكثيرين في شرق النيل.', 4800, true);
      } else if (c.id === 'nawal' && !state.activeSide) {
        startSideMission('side_east_hosp');
      } else {
        showSub(c.name, c.dialogue, 5200);
      }
    }
  } else if (activeAction.kind === 'perk') {
    const pk = activeAction.ref;
    if (state.cash < pk.cost) { showToast(`تحتاج ${pk.cost} CP لشراء هذه التقوية`, '#fca5a5'); return; }
    state.cash -= pk.cost;
    audio.play('perk_drink', { volume: 0.95 });
    gamepad.rumble(140, 0.3, 0.5);
    if (pk.perkId === 'jabana') {
      perks.hasJabana = true;
      showSub('قهوة جبنة سودانية', 'زادت سرعتك +25% وسرعة التعمير +50% طوال الجلسة.', 4500);
    } else {
      perks.hasShai = true;
      state.maxHp = 200;
      state.hp = 200;
      showSub('شاي مقنّن بالنعناع', 'تضاعفت صحتك القصوى إلى 200 مع تجدد ذاتي مستمر.', 4500);
    }
    updateHUD();
  } else if (activeAction.kind === 'vehicle_bed') {
    enterTruckBed(activeAction.ref);
  } else if (activeAction.kind === 'vehicle') {
    enterVehicle(activeAction.ref);
  }
}

function collectPickup(p) {
  if (p.type === 'ammo') {
    p.collected = true; p.mesh.visible = false;
    weapons.akm.reserve += 36; weapons.shotgun.reserve += 8; weapons.sniper.reserve += 6;
    audio.play('reload', { volume: 0.7 });
    showToast('ذخيرة إضافية لجميع الأسلحة', '#e5c37e');
    updateHUD();
  } else if (p.type === 'med') {
    p.collected = true; p.mesh.visible = false;
    state.meds++;
    audio.play('cash', { volume: 0.7 });
    showToast('حقيبة إسعاف جديدة', '#86efac');
    updateHUD();
  } else if (p.type === 'fuel') {
    p.collected = true; p.mesh.visible = false;
    state.fuelCans++;
    coop.sendFuel(p.idx, getPlayerName());
    audio.play('cash', { volume: 0.85 });
    addCash(75, `جالون وقود (${state.fuelCans}/2)`);
    updateMissionHUD();
    if (state.fuelCans >= 2) {
      showSub('الراديو المحلي', 'جمعت جالوني الوقود! عُد الآن إلى حوش منزلك الآمن وشغّل المولّد قبل الغروب.', 5500, true);
    }
  } else if (p.type === 'med_crate') {
    p.collected = true; p.mesh.visible = false;
    if (state.activeSide && state.activeSide.id === 'side_med_delivery') {
      state.activeSide.hasCrate = true;
      broadcastStoryEvent({ type: 'side_crate', sideId: 'side_med_delivery', by: getPlayerName() });
      audio.play('cash', { volume: 0.75 });
      showToast('التقطت صندوق الأدوية — أسرع للدكتور طارق عند الصيدلية!', '#86efac');
      updateSideMissionPill();
    }
  } else if (p.type === 'uni_decoder') {
    p.collected = true; p.mesh.visible = false;
    audio.play('mission_complete', { volume: 0.95 });
    addCash(MAIN_MISSIONS[2].rewardCp, 'تم استرجاع جهاز فك تشفير الصدع');
    broadcastStoryEvent({ type: 'uni_decoder', by: getPlayerName() });
    if (gameMode === 'story' && state.mission === 2) advanceToMission(3, true);
  } else if (p.type === 'east_hosp_crate') {
    p.collected = true; p.mesh.visible = false;
    if (state.activeSide && state.activeSide.id === 'side_east_hosp') {
      state.activeSide.hasCrate = true;
      broadcastStoryEvent({ type: 'side_crate', sideId: 'side_east_hosp', by: getPlayerName() });
      audio.play('cash', { volume: 0.75 });
      showToast('التقطت صندوق الإمدادات — أسرع إلى د. نوال في مستشفى شرق النيل!', '#86efac');
      updateSideMissionPill();
    }
  } else if (p.type === 'omd_supply') {
    p.collected = true; p.mesh.visible = false;
    if (state.activeSide && state.activeSide.id === 'side_omd_supply') {
      state.activeSide.hasCrate = true;
      broadcastStoryEvent({ type: 'side_crate', sideId: 'side_omd_supply', by: getPlayerName() });
      audio.play('cash', { volume: 0.75 });
      showToast('التقطت حقيبة الإمدادات — انطلق إلى الشيخ إبراهيم بأم درمان!', '#e5c37e');
      updateSideMissionPill();
    }
  } else if (p.type === 'intel') {
    p.collected = true; p.mesh.visible = false;
    audio.play('mission_complete', { volume: 0.95 });
    addCash(MAIN_MISSIONS[4].rewardCp, 'تم استرجاع ملفات كوش ومفاتيح البوابات');
    broadcastStoryEvent({ type: 'intel', by: getPlayerName() });
    if (gameMode === 'story' && state.mission === 4) advanceToMission(5, true);
  } else if (p.type === 'note') {
    p.collected = true; p.mesh.visible = false;
    state.notes++;
    addCash(75, 'تسجيل صوتي');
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
  } else if (p.type === 'beacon') {
    if (gameMode === 'story' && state.mission === 6 && !state.siegeStarted) {
      startTutiSiege(true);
    }
  } else if (p.type === 'omd_beacon') {
    if (gameMode === 'story' && state.mission === 8) {
      if (!state.wardenDefeated && monsters.getWarden()) {
        showToast('اقضِ على حارس أم درمان المقلّد أولاً لتفعيل المنارة!', '#facc15');
      } else {
        p.collected = true;
        worldRefs.omdSkyBeam.visible = true;
        audio.play('mission_complete', { volume: 1.0 });
        addCash(MAIN_MISSIONS[8].rewardCp, 'أضاءت منارة أم درمان القديمة!');
        broadcastStoryEvent({ type: 'omd_beacon', by: getPlayerName() });
        advanceToMission(9, true);
      }
    }
  } else if (p.type === 'mugran_terminal') {
    if (gameMode === 'story' && state.mission === 9) {
      p.collected = true;
      audio.play('mission_complete', { volume: 1.0 });
      addCash(MAIN_MISSIONS[9].rewardCp, 'انطلقت نبضة المقرن!');
      broadcastStoryEvent({ type: 'mugran_terminal', by: getPlayerName() });
      advanceToMission(10, true);
    }
  }
}

// ==================== DRIVING & ON-FOOT UPDATE ====================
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
    if (pad.handbrakeHeld) handbrake = true;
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
      if (coop.connected && !coop.isHost) {
        coop.sendMonsterDamage(m.id, ramDmg, false, 3.2, vehPos.x, vehPos.z);
      } else {
        const res = monsters.damage(m, ramDmg, false, m.mesh.position.clone().add(new THREE.Vector3(0, 1.1, 0)), vehPos, 3.2);
        handleMonsterDamageUI(m, res.killed, false, res.enragedNow, true);
      }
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
    if (vehState.kmh > 18 || handbrake) {
      const rearX = vehState.pos.x - Math.sin(vehState.rotY) * 2.1;
      const rearZ = vehState.pos.z - Math.cos(vehState.rotY) * 2.1;
      vfx.spawnTireDust(new THREE.Vector3(rearX, 0.2, rearZ), Math.min(1, vehState.kmh / 70));
    }

    // Safe House Garage Auto-Repair when parked in courtyard at Level >= 2!
    if (safeHouse.houseLevel >= 2 && safeHouse.isInsideSafeZone(vehState.pos.x, vehState.pos.z) && state.hp < state.maxHp) {
      state.hp = Math.min(state.maxHp, state.hp + 12 * dt);
      document.getElementById('hp-bar').style.width = `${(state.hp / state.maxHp) * 100}%`;
    }

    // Auto-board Rescue Target Salem when pulling up beside him in Mission 2!
    if (citizens.rescueTarget && citizens.rescueTarget.active && !citizens.rescueTarget.following && !citizens.rescueTarget.rescued) {
      const ds = Math.hypot(vehState.pos.x - citizens.rescueTarget.rig.root.position.x, vehState.pos.z - citizens.rescueTarget.rig.root.position.z);
      if (ds < 6.5) {
        citizens.rescueTarget.following = true;
        citizens.rescueTarget.remoteEscort = false;
        broadcastStoryEvent({ type: 'salem_follow', by: getPlayerName() });
        audio.play('radio_beep', { volume: 0.65 });
        updateMissionHUD();
        showSub('المهندس سالم', 'ركبت معك في المركبة — انطلق سريعاً نحو بوابة منزلك الآمن في شارع النيل!', 5800, true);
      }
    }
    // Auto-board Dr. Salma when pulling up to Burj Al-Fateh Lobby in Mission 5!
    if (citizens.salmaTarget && citizens.salmaTarget.active && !citizens.salmaTarget.following && !citizens.salmaTarget.rescued) {
      const dsm = Math.hypot(vehState.pos.x - citizens.salmaTarget.rig.root.position.x, vehState.pos.z - citizens.salmaTarget.rig.root.position.z);
      if (dsm < 6.8) {
        citizens.salmaTarget.following = true;
        citizens.salmaTarget.remoteEscort = false;
        broadcastStoryEvent({ type: 'salma_follow', by: getPlayerName() });
        audio.play('radio_beep', { volume: 0.65 });
        updateMissionHUD();
        showSub('د. سلمى', 'ركبت معك في المركبة — انطلق بنا إلى حوش منزلك الآمن في شارع النيل!', 5800, true);
      }
    }
    // Auto-deliver Sheikh Ibrahim Omdurman supplies while driving!
    if (state.activeSide && state.activeSide.id === 'side_omd_supply' && state.activeSide.hasCrate) {
      if (Math.hypot(vehState.pos.x - (-248), vehState.pos.z - (-162)) < 7.0) {
        completeSideMission(400, 'إمدادات أم درمان العاجلة');
        showSub('الشيخ إبراهيم', 'وصلت الإمدادات إلى أم درمان — جزاك الله خيراً.', 4500, true);
      }
    }
    if (state.activeSide && state.activeSide.id === 'side_east_hosp' && state.activeSide.hasCrate) {
      if (Math.hypot(vehState.pos.x - 164.0, vehState.pos.z - (-12.5)) < 7.5) {
        completeSideMission(280, 'إمدادات مستشفى شرق النيل');
        showSub('د. نوال', 'وصلت الإمدادات إلى مستشفى شرق النيل في وقتها — شكراً لك!', 4500, true);
      }
    }
    // Auto-deliver Dr. Tariq medical crate when pulling up to Pharmacy!
    if (state.activeSide && state.activeSide.id === 'side_med_delivery' && state.activeSide.hasCrate) {
      const dtariq = Math.hypot(vehState.pos.x - 9.8, vehState.pos.z - (-130));
      if (dtariq < 6.5) {
        completeSideMission(260, 'توصيل الأدوية للدكتور طارق');
        showSub('د. طارق', 'وصلت الإمدادات الطبية في الوقت المناسب — تم تحويل مكافأتك.', 4500);
      }
    }

    // Auto-collect mission items when driving close
    for (const p of pickups) {
      if (p.collected || (p.mesh && !p.mesh.visible)) continue;
      const d = Math.hypot(vehState.pos.x - p.pos.x, vehState.pos.z - p.pos.z);
      const triggerR = (p.type === 'beacon' || p.type === 'omd_beacon' || p.type === 'mugran_terminal') ? 5.5 : 3.8;
      if (d < triggerR && p.type !== 'note') {
        if (p.type === 'beacon') {
          if (gameMode === 'story' && state.mission === 6 && !state.siegeStarted) startTutiSiege(true);
        } else {
          collectPickup(p);
        }
      }
    }

    if (coop.connected && elapsed - lastVehNet > 0.07) {
      lastVehNet = elapsed;
      coop.sendVehicle(vehState.id, vehState.pos.x, vehState.pos.z, vehState.rotY, vehState.speed, vehState.steer);
    }
    coop.sendTransform(elapsed, state.pos, state.yaw, true, state.hp, state.maxHp, state.kills, state.cash, false, true, false, getPlayerName(), vehState.id, false);
  }
}

function applyLocalPlayerDamage(dmg, isBoss) {
  if (state.downed) return;
  const finalDmg = vehicles.activeVehicle ? dmg * (vehicles.tuning.armorRam ? 0.2 : 0.4) : (vehicles.gunnerVehicle ? dmg * 0.6 : dmg);
  audio.play(vehicles.activeVehicle ? 'crash' : 'hurt', { volume: 0.88 });
  if (isBoss) audio.play('boss_roar', { volume: 0.85 });
  gamepad.rumble(isBoss ? 280 : 140, 0.7, 0.95);
  state.shake = isBoss ? 0.095 : 0.06;
  flashScreen('rgba(220, 38, 38, 0.72)');
  gfx.pulseDamage(isBoss ? 1.0 : 0.7);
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
    if (vehicles.gunnerVehicle) exitTruckBed();
    const partnerAlive = (coop.connected && coop.isAnyPeerAlive()) || (splitScreen && !player2.state.downed);
    if (partnerAlive) {
      state.downed = true;
      state.respawnTimer = 5.0;
      showSub('إسعاف الفريق', 'سقطت في المعركة — ستعود للقتال بجانب شريكك خلال 5 ثوانٍ.', 4800);
    } else {
      triggerEnd(false);
    }
  }
}

function updatePlayer(dt, elapsed, pad) {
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
      showToast('عدت إلى المعركة بجانب شريكك', '#86efac');
      updateHUD();
    }
    coop.sendTransform(elapsed, state.pos, state.yaw, false, 0, state.maxHp, state.kills, state.cash, true, false, false, getPlayerName());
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
    if (pad.centerCam) { state.pitch = 0; gamepad.recenter(); showToast('تم تصفير مستوى النظر للأمام', '#93c5fd'); }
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
  const speedMult = (perks.hasJabana ? 1.25 : 1.0) * timeShift.getPlayerSpeedBoost();
  const spd = (state.ads ? 3.4 : (state.crouch ? 2.8 : (sprinting ? 8.3 : 5.5))) * speedMult;

  if (vehicles.gunnerVehicle) {
    const bedPos = vehicles.getBedWorldPosition(vehicles.gunnerVehicle);
    state.pos.copy(bedPos);
    state.onGround = true;
    state.velY = 0;
  } else if (moving) {
    fwd /= mag; str /= mag;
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

  if (!vehicles.gunnerVehicle) {
    const baseEye = state.crouch ? 1.12 : 1.72;
    state.eyeH = THREE.MathUtils.lerp(state.eyeH, baseEye, dt * 11);
    state.velY -= 17.5 * dt;
    state.pos.y += state.velY * dt;
    if (state.pos.y <= state.eyeH) {
      if (!state.onGround && state.velY < -3.0) {
        triggerLandingDip(Math.min(0.1, Math.abs(state.velY) * 0.01));
      }
      state.pos.y = state.eyeH;
      state.velY = 0;
      state.onGround = true;
    }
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
    if (state.reloadTimer <= 0) {
      const take = Math.min(currentWpn.magSize - currentWpn.mag, currentWpn.reserve);
      currentWpn.mag += take;
      currentWpn.reserve -= take;
      state.reloading = false;
      updateHUD();
    }
  } else {
    state.recoil = THREE.MathUtils.lerp(state.recoil, 0, dt * 14);
  }

  const relProg = state.reloading ? (1 - Math.max(0, state.reloadTimer) / Math.max(0.1, state.reloadDuration)) : 0;
  updateRig(dt, elapsed, {
    wpnId: currentWpn.id,
    ads: state.ads,
    moving,
    sprinting,
    strafeInput: str,
    reloading: state.reloading,
    reloadProgress: relProg,
    swayX: state.swayX,
    swayY: state.swayY,
    bob: state.bob
  });

  // Subtle AAA Camera Bank/Roll on Strafing for Fluid Weighted Motion
  state.camRoll = THREE.MathUtils.lerp(state.camRoll, -str * (state.ads ? 0.005 : 0.022), dt * 9);

  if ((mouseDown || touchFiring || padFire) && (currentWpn.auto || state.fireCd <= 0)) fireWeapon();

  state.shake = Math.max(0, state.shake - dt * 0.26);
  const shX = (Math.random() - 0.5) * state.shake;
  const shY = (Math.random() - 0.5) * state.shake;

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
    camera.rotation.set(state.pitch + state.recoil * 0.022, state.yaw, state.camRoll, 'YXZ');
  }

  playerAvatar.update(dt, {
    visible: (state.thirdPerson && !scoped) || splitScreen,
    pos: state.pos,
    yaw: state.yaw,
    pitch: state.pitch,
    moving,
    sprinting,
    crouch: state.crouch,
    ads: state.ads,
    onGround: state.onGround,
    elapsed
  });

  flashlight.intensity = state.flashOn ? 68 : 0;
  coop.sendTransform(elapsed, state.pos, state.yaw, state.flashOn, state.hp, state.maxHp, state.kills, state.cash, state.downed, !!vehicles.gunnerVehicle, state.crouch, getPlayerName(), vehicles.gunnerVehicle ? vehicles.gunnerVehicle.id : -1, !!vehicles.gunnerVehicle);
}

// ==================== RADAR MINIMAP ====================
const mapC = document.getElementById('minimap');
const mapCtx = mapC.getContext('2d');
let lastMap = 0;

function drawMinimap(elapsed) {
  if (elapsed - lastMap < (isTouch ? 0.22 : 0.1)) return;
  lastMap = elapsed;
  mapCtx.clearRect(0, 0, 96, 96);
  mapCtx.fillStyle = timeShift.active ? 'rgba(32, 22, 4, 0.92)' : 'rgba(8, 12, 16, 0.92)';
  mapCtx.fillRect(0, 0, 96, 96);
  mapCtx.strokeStyle = 'rgba(200, 154, 73, 0.3)';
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

  // Safe House Marker (Green Home Square)
  const shP = safeHouse.getCourtyardPos();
  const hp = toRadar(shP.x, shP.z);
  if (Math.hypot(hp.x - 48, hp.y - 48) <= 42) {
    mapCtx.fillStyle = '#22c55e';
    mapCtx.fillRect(hp.x - 3.5, hp.y - 3.5, 7, 7);
  }

  for (const v of vehicles.vehicles) {
    if (v === vehicles.activeVehicle) continue;
    const p = toRadar(v.mesh.position.x, v.mesh.position.z);
    if (Math.hypot(p.x - 48, p.y - 48) <= 42) {
      mapCtx.fillStyle = '#e5c37e';
      mapCtx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
    }
  }

  const wp = getActiveObjectivePosition();
  if (wp) dot(wp.x, wp.z, '#38bdf8', 4.6, true);

  if (coop.connected) {
    for (const fp of coop.getAllFriendPositions()) {
      dot(fp.pos.x, fp.pos.z, '#4ade80', 3.8, true);
    }
  }

  for (const m of monsters.monsters) {
    if (!m.dead) dot(m.mesh.position.x, m.mesh.position.z, m.kind === 'boss' ? '#ff0044' : '#ef4444', m.kind === 'boss' ? 4.8 : 2.5, false);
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
  gfx.setQuality(mode, flashlight);
}

document.getElementById('q-fast').onclick = () => setQuality('fast');
document.getElementById('q-high').onclick = () => setQuality('high');
document.getElementById('q-ultra').onclick = () => setQuality('ultra');

function startGame(mode = 'story', enableSplit = false) {
  gameMode = mode;
  splitScreen = !!enableSplit;
  gamepad.yieldSinglePadToP2 = splitScreen;
  if (splitScreen) {
    player2.enable(safeHouse.getGuestSpawnPos());
    const padCount = getConnectedGamepadsList().length;
    showSub(
      'الشاشة المقسومة — لاعبان على نفس الجهاز',
      padCount >= 2
        ? 'تم تفعيل ذراعي السوني: الذراع #1 للاعب اليسار (P1) والذراع #2 للاعب اليمين (P2)!'
        : 'تم تفعيل الشاشة المقسومة: اللاعب 1 (يسار) بالكيبورد والماوس أو ذراع #1، واللاعب 2 (يمين) بذراع السوني!',
      6800
    );
  } else {
    player2.disable();
  }
  audio.init();
  document.getElementById('start-screen').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  document.getElementById('crosshair-wrap').style.display = 'block';
  if (isTouch) document.getElementById('touch-controls').style.display = 'block';
  else if (!gamepad.connected) canvas.requestPointerLock?.();

  phase = 'play';
  weaponRig.visible = !state.thirdPerson;

  if (gameMode === 'endless') {
    weather.setTime(22.0);
    physics.setMugranUnlocked(true);
    physics.setBridgeUnlocked(true);
    physics.setOmdurmanUnlocked(true);
    if (worldRefs.mugranGate) worldRefs.mugranGate.visible = false;
    if (worldRefs.bridgeGate) worldRefs.bridgeGate.visible = false;
    if (worldRefs.omdGate) worldRefs.omdGate.visible = false;
    safeHouse.setGeneratorFueled(true);
    for (const p of pickups) {
      if (p.type === 'fuel' || p.type === 'intel') { p.collected = true; p.mesh.visible = false; }
    }
    state.cash = 250;
    startEndlessWave(1);
  } else {
    weather.setTime(15.5); // Start at Golden Khartoum Afternoon (15:30)!
    updateMissionHUD();
    const m1 = MAIN_MISSIONS[1];
    showSub(m1.speaker, m1.brief, 7200, true);
  }
  updateHUD();
}

function triggerEnd(win) {
  if (vehicles.activeVehicle) exitActiveVehicle();
  if (vehicles.gunnerVehicle) exitTruckBed();
  if (timeShift.active) timeShift.toggle();
  phase = 'end';
  mouseDown = false; mouseAds = false; touchAds = false; touchFiring = false; state.ads = false;
  audio.setHaboobVolume(0);
  document.body.classList.remove('cutscene');
  if (splitScreen) player2.disable();
  document.exitPointerLock?.();

  const modeLabel = gameMode === 'endless' ? 'موجات لانهائية' : (coop.isOnline ? 'أونلاين Co-op' : 'الحملة الواقعية');
  const waveOrCh = gameMode === 'endless' ? state.endlessWave : state.mission;

  if (win && gameMode === 'story') clearStorySave();
  else saveStoryProgress();
  saveCareer(state.cash, state.kills, win, gameMode === 'endless' ? state.endlessWave : 0, safeHouse.houseLevel);
  leaderboard.submitScore({ name: getPlayerName(), mode: modeLabel, score: state.cash, kills: state.kills, wave: waveOrCh });

  document.getElementById('hud').style.display = 'none';
  document.getElementById('veh-hud').style.display = 'none';
  document.getElementById('drive-touch').style.display = 'none';
  document.getElementById('touch-controls').style.display = 'none';
  document.getElementById('crosshair-wrap').style.display = 'none';
  document.getElementById('scope-overlay').style.display = 'none';
  document.getElementById('interact-prompt').style.display = 'none';
  document.getElementById('shop-modal').style.display = 'none';
  document.getElementById('mission-modal').style.display = 'none';
  document.getElementById('map-modal').style.display = 'none';
  document.getElementById('garage-modal').style.display = 'none';
  document.getElementById('bed-hud').style.display = 'none';
  document.getElementById('race-pill').style.display = 'none';
  document.getElementById('note-modal').style.display = 'none';
  document.getElementById('end-screen').style.display = 'flex';

  if (gameMode === 'endless') {
    document.getElementById('end-badge').textContent = `وصلت إلى الموجة #${state.endlessWave} • رصيدك: ${state.cash} CP`;
    document.getElementById('end-title').textContent = 'انتهت جولة البقاء';
    document.getElementById('end-desc').textContent = `تم تسجيل اسمك (${getPlayerName()}) في لوحة أبطال الخرطوم. قضيت على ${state.kills} هدفاً.`;
  } else {
    const ending = buildEndingContent({
      win, isOnline: coop.isOnline, kills: state.kills, cash: state.cash,
      friendKills: coop.getTotalFriendKills(), cassettesFound: state.notes
    });
    document.getElementById('end-badge').textContent = ending.badge;
    document.getElementById('end-title').textContent = ending.title;
    document.getElementById('end-desc').textContent = ending.desc;
  }
}

// ==================== BUTTON LISTENERS ====================
document.getElementById('btn-resume').onclick = () => {
  const sv = loadStorySave();
  startGame('story');
  if (sv) {
    state.cash = Math.max(state.cash, sv.cash || 150);
    state.dmgLevel = sv.dmgLevel || 1;
    state.dmgMult = sv.dmgMult || 1.0;
    state.notes = sv.notes || 0;
    if (sv.hasShotgun) weapons.shotgun.owned = true;
    if (sv.hasSniper) weapons.sniper.owned = true;
    if (sv.goldSkin) { state.goldSkin = true; applyGoldSkin(); playerAvatar.setGoldSkin(true, textures.gunKushGold); }
    if (sv.hasJabana) perks.hasJabana = true;
    if (sv.hasShai) { perks.hasShai = true; state.maxHp = 200; state.hp = 200; }
    if (sv.houseLevel) safeHouse.setHouseLevel(sv.houseLevel);
    advanceToMission(sv.mission, false, true);
    showToast(`تم استئناف القصة من المهمة ${sv.mission}/10`, '#86efac');
  }
};
document.getElementById('btn-play').onclick = () => { clearStorySave(); startGame('story'); };
document.getElementById('btn-splitscreen').onclick = () => { clearStorySave(); startGame('story', true); };
document.getElementById('btn-endless').onclick = () => startGame('endless', false);
document.getElementById('btn-retry').onclick = () => location.reload();
document.getElementById('open-shop-btn').onclick = () => toggleShop(true);
document.getElementById('close-shop-btn').onclick = () => toggleShop(false);
document.getElementById('open-missions-btn').onclick = () => toggleMissionModal(true);
document.getElementById('close-mission-modal').onclick = () => toggleMissionModal(false);
document.getElementById('ts-hud-btn').onclick = () => timeShift.toggle();
document.getElementById('cam-hud-btn').onclick = toggleCameraPerspective;
document.getElementById('mic-hud-btn').onclick = () => voice.toggleMic(coop.peer, coop.remotePeerId);
document.getElementById('vo-hud-btn').onclick = (e) => {
  voice.voiceOverEnabled = !voice.voiceOverEnabled;
  e.currentTarget.classList.toggle('on-pill', voice.voiceOverEnabled);
  if (!voice.voiceOverEnabled) voice.stopRadioVoice();
  showToast(voice.voiceOverEnabled ? 'صوت الراديو العربي مفعّل' : 'تم كتم صوت الراديو', '#cbd5e1');
};

document.getElementById('btn-host').onclick = () => coop.host(() => startGame('story'));
document.getElementById('btn-join').onclick = () => {
  const code = document.getElementById('join-code').value.trim();
  if (code.length !== 4) { document.getElementById('coop-msg').textContent = 'أدخل كود الغرفة المكوّن من 4 أرقام.'; return; }
  coop.join(code, () => {
    // Spawn Guest facing Host right outside the Safe House so both see each other immediately!
    state.pos.copy(safeHouse.getGuestSpawnPos());
    state.yaw = -Math.PI / 2;
    state.pitch = 0;
    startGame('story');
    coop.lastSend = -1;
    coop.sendTransform(0, state.pos, state.yaw, state.flashOn, state.hp, state.maxHp, state.kills, state.cash, false, false, false, getPlayerName());
    coop.requestFullState();
  });
};

document.getElementById('fs-btn').onclick = () => {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().then(() => {
        screen.orientation?.lock?.('landscape').catch(() => {});
      }).catch(() => {});
    } else if (document.exitFullscreen) document.exitFullscreen();
  } catch (_) {}
};

// PC Keyboard & Mouse
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (phase !== 'play' || padModalOpen || state.sleeping) return;
  if (noteOpen) { if (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'Space') closeLoreNote(); return; }
  if (e.code === 'Tab') { e.preventDefault(); toggleMapModal(); return; }
  if (mapModalOpen) { if (e.code === 'Escape') toggleMapModal(false); return; }
  if (e.code === 'KeyM') { toggleMissionModal(); return; }
  if (missionModalOpen) { if (e.code === 'Escape') toggleMissionModal(false); return; }
  if (e.code === 'KeyB') { toggleShop(); return; }
  if (shopOpen) { if (e.code === 'Escape') toggleShop(false); return; }
  if (e.code === 'KeyT') { timeShift.toggle(); return; }
  if (e.code === 'KeyP') { toggleCameraPerspective(); return; }
  if (garageModalOpen) { if (e.code === 'Escape') toggleGarageModal(false); return; }
  if (e.code === 'KeyE') { handleContextInteract(); return; }
  if (e.code === 'KeyU' && (vehicles.activeVehicle || vehicles.gunnerVehicle)) { switchDriverAndBed(); return; }
  if (e.code === 'KeyJ' && (vehicles.activeVehicle || vehicles.gunnerVehicle)) {
    const st = carRadio.nextStation();
    document.getElementById('veh-radio-lbl').textContent = st.name;
    showToast(st.name, '#7dd3fc');
    return;
  }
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
  if (phase !== 'play' || shopOpen || noteOpen || missionModalOpen || mapModalOpen || garageModalOpen || padModalOpen || state.sleeping || isTouch) return;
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
  if (document.pointerLockElement === canvas && phase === 'play' && !shopOpen && !noteOpen && !missionModalOpen && !mapModalOpen && !garageModalOpen && !padModalOpen && !state.sleeping) {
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
    if (t.identifier === lId && phase === 'play' && !shopOpen && !noteOpen && !missionModalOpen && !padModalOpen) {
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
const MENU_FOCUS_POS = new THREE.Vector3(242, 0, 10);
let fpsF = 0;
let fpsT = performance.now();
let lastHudUiTick = 0;
let lastCompassDeg = -1;
let lastTsPct = -1;
let lastRaceSec = -1;
let lastSideSec = -1;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // Gamepad polling & remapper
  let pad = null;
  if (padModalOpen) {
    const dbg = gamepad.getDebugInfo();
    const dbgEl = document.getElementById('pad-debug-line');
    if (dbgEl) {
      dbgEl.textContent = dbg
        ? `${dbg.name} • النمط: ${dbg.profileLabel} | الأزرار المضغوطة: [${dbg.pressedBtns.join(', ')}] | محور النظر: [${dbg.rightAxes.join(', ')}]`
        : 'لم يتم رصد ذراع بعد — وصّل الذراع واضغط أي زر';
    }
    if (listeningKey) {
      if (performance.now() >= captureCooldownUntil) {
        const cap = gamepad.captureNextInput();
        if (cap) {
          gamepad.setCustomBinding(listeningKey, cap);
          audio.playClick();
          gamepad.rumble(80, 0.3, 0.4);
          if (wizardQueue.length > 0) startListeningFor(wizardQueue.shift());
          else { stopListening(); showToast('تم حفظ وتوظيف أزرار الذراع بنجاح', '#86efac'); }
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
      if (state.sleeping && pad.back) cancelSleep();
      else if (noteOpen && (pad.confirm || pad.back)) closeLoreNote();
      else if (garageModalOpen && pad.back) toggleGarageModal(false);
      else if (mapModalOpen && pad.back) toggleMapModal(false);
      else if (missionModalOpen && pad.back) toggleMissionModal(false);
      else if (pad.shopToggle) toggleShop();
      else if (shopOpen) {
        if (pad.back) toggleShop(false);
        else if (pad.dpadRight || pad.dash) { shopFocusIdx = (shopFocusIdx + 1) % 6; renderShop(); }
        else if (pad.dpadLeft || pad.swapWeapon) { shopFocusIdx = (shopFocusIdx + 5) % 6; renderShop(); }
        else if (pad.confirm && shopCatalogActions[shopFocusIdx]) shopCatalogActions[shopFocusIdx]();
      }
    }
  }

  // FPS & Live 24h Clock display
  fpsF++;
  const now = performance.now();
  if (now - fpsT >= 500) {
    const fps = Math.round((fpsF * 1000) / (now - fpsT));
    const el = document.getElementById('fps-badge');
    el.textContent = `${fps} FPS`;
    el.style.color = fps >= 48 ? '#4ade80' : (fps >= 30 ? '#facc15' : '#ef4444');
    if (phase === 'play') gfx.adaptMobileResolution(fps);
    fpsF = 0;
    fpsT = now;
    if (phase === 'play') {
      document.getElementById('hud-clock').textContent = weather.getFormattedClock();
      if (coop.connected) {
        const pCount = coop.getPeerCount();
        const fp = coop.getFriendPos();
        const lp = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
        const fd = fp ? Math.round(Math.hypot(fp.x - lp.x, fp.z - lp.z)) : 0;
        const tagEl = document.getElementById('room-tag');
        if (tagEl) {
          tagEl.style.display = 'inline';
          tagEl.textContent = pCount > 1
            ? `غرفة ${coop.roomCode} • ${pCount + 1} لاعبين متصلين`
            : `غرفة ${coop.roomCode} • ${coop.friendStats.name} (${fd}م)`;
        }
      }
    }
  }

  const isNightNow = weather.isNight();
  const focusNow = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
  skyDome.update(elapsed, phase === 'menu' ? camera.position : focusNow, weather);
  updateWorldAmbience(worldRefs, elapsed, isNightNow, weather, scene);
  vfx.update(dt);
  gfx.updateShadowsAndGrade(dt, elapsed, phase === 'menu' ? MENU_FOCUS_POS : focusNow, weather, timeShift.blend);
  safeHouse.update(dt);
  if (phase === 'play' && coop.connected) {
    const fFocus = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
    coop.update(dt, fFocus);
    // Keep sending position heartbeat even while modals are open!
    if (shopOpen || noteOpen || missionModalOpen || mapModalOpen || garageModalOpen || padModalOpen || state.sleeping) {
      const activeV = vehicles.activeVehicle || vehicles.gunnerVehicle;
      coop.sendTransform(elapsed, state.pos, state.yaw, state.flashOn, state.hp, state.maxHp, state.kills, state.cash, state.downed, !!activeV, state.crouch, getPlayerName(), activeV ? activeV.id : -1, !!vehicles.gunnerVehicle);
    }
  }

  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    if (!p.collected && p.mesh && p.mesh.visible) {
      p.mesh.rotation.y = elapsed * 2.0;
      p.mesh.position.y = p.pos.y + Math.sin(elapsed * 3.0 + p.pos.z) * 0.08;
    }
  }

  physics.update(dt);

  // Solo sleep countdown transition
  if (phase === 'play' && state.sleeping && !coop.connected) {
    state.sleepAnimTimer -= dt;
    if (state.sleepAnimTimer <= 0) executeMorningWakeup(false);
  }

  if (phase === 'play' && !shopOpen && !noteOpen && !missionModalOpen && !mapModalOpen && !garageModalOpen && !padModalOpen && !state.sleeping) {
    // 1. Always update remote vehicles FIRST (even if local player drives another car!)
    vehicles.updateRemoteVehicles(dt);

    const focusPos = vehicles.activeVehicle ? vehicles.activeVehicle.mesh.position : state.pos;
    weather.update(dt, elapsed, focusPos, true);

    // Nightfall Alert Transition (Citizens shelter + flashlight auto-on!)
    if (isNightNow && !state.wasNight) {
      state.wasNight = true;
      state.flashOn = true;
      audio.play('siren', { volume: 0.55 });
      showSub('إنذار الغروب — 19:00', 'حلّ الليل فوق الخرطوم! اختبأ المواطنون وبدأت الأصداء تنتشر في الشوارع. يمكنك النوم في منزلك الآمن لتقديم الوقت للصباح.', 6500, true);
    } else if (!isNightNow && state.wasNight) {
      state.wasNight = false;
    }

    // Host periodically syncs 24h Day/Night clock to Co-op partner
    if (coop.connected && coop.isHost && elapsed - lastTimeNet > 3.0) {
      lastTimeNet = elapsed;
      coop.sendTime(weather.timeHours);
    }

    // Side Mission Timed Delivery Countdowns (throttled DOM updates + room sync!)
    if (state.activeSide && (state.activeSide.id === 'side_med_delivery' || state.activeSide.id === 'side_omd_supply' || state.activeSide.id === 'side_east_hosp')) {
      state.activeSide.timer -= dt;
      const sSec = Math.ceil(state.activeSide.timer);
      if (sSec !== lastSideSec) {
        lastSideSec = sSec;
        updateSideMissionPill();
      }
      if (state.activeSide.timer <= 0 && (!coop.connected || coop.isHost)) {
        state.activeSide = null;
        if (medDeliveryCrate) { medDeliveryCrate.collected = true; medDeliveryCrate.mesh.visible = false; }
        if (omdSupplyCrate) { omdSupplyCrate.collected = true; omdSupplyCrate.mesh.visible = false; }
        if (eastHospCrate) { eastHospCrate.collected = true; eastHospCrate.mesh.visible = false; }
        updateSideMissionPill();
        broadcastStoryEvent({ type: 'side_fail' });
        showToast('انتهى وقت مهمة التوصيل — يمكنكم إعادتها من لوحة المهمات', '#fca5a5');
      }
    }

    // Time-Shift Dimension & Hidden GLB Relics
    timeShift.update(dt, elapsed, focusPos, () => {
      audio.play('perk_drink', { volume: 0.95 });
      addCash(250, 'عثرت على أثر كوشي مخفي');
    });
    const tsPct = Math.round(timeShift.energy);
    if (tsPct !== lastTsPct) {
      lastTsPct = tsPct;
      document.getElementById('ts-bar').style.width = `${tsPct}%`;
    }

    const friendPos = coop.getFriendPos();
    if (friendPos) voice.updateSpatial(focusPos, state.yaw, friendPos);

    updatePlayer(dt, elapsed, pad);
    checkInteractables();

    // Update Living Street Citizens + Mission 2 Rescue Escort (Salem)!
    // Mission 9 Return Race Countdown (95s across both bridges to Al-Mugran!)
    if (gameMode === 'story' && state.mission === 9 && state.raceTimer > 0) {
      state.raceTimer -= dt;
      const rSec = Math.max(0, Math.ceil(state.raceTimer));
      if (rSec !== lastRaceSec) {
        lastRaceSec = rSec;
        const rp = document.getElementById('race-pill');
        if (rp) rp.textContent = `سباق العودة إلى برج الفاتح: ${rSec} ثانية`;
      }
      if (state.raceTimer <= 0) {
        // Give player a clean retry of the race from Omdurman without wiping campaign!
        state.raceTimer = 95.0;
        showSub('تحذير الصدع', 'تأخرت عن النبضة! أعدنا ضبط موجة التزامن — انطلق بالبوكس بأقصى سرعة نحو ساحة برج الفاتح!', 5200, true);
      }
    }

    traffic.update(dt, focusPos, vehicles.vehicles, isNightNow);
    if (splitScreen) {
      player2.update(dt, elapsed, focusPos, pickups, isNightNow);
    }

    citizens.update(
      dt, elapsed, focusPos, isNightNow, !!vehicles.activeVehicle, safeHouse,
      () => {
        audio.play('mission_complete', { volume: 0.95 });
        addCash(MAIN_MISSIONS[3].rewardCp, 'تم إنقاذ المهندس سالم وإيصاله للمنزل الآمن');
        broadcastStoryEvent({ type: 'salem_saved', by: getPlayerName() });
        if (gameMode === 'story' && state.mission === 3) advanceToMission(4, true);
      },
      () => {
        audio.play('mission_complete', { volume: 0.95 });
        addCash(MAIN_MISSIONS[5].rewardCp, 'تم إنقاذ د. سلمى وإيصالها للمنزل الآمن');
        broadcastStoryEvent({ type: 'salma_saved', by: getPlayerName() });
        if (gameMode === 'story' && state.mission === 5) advanceToMission(6, true);
      }
    );

    if (gameMode === 'story') updateChapter4Siege(dt, elapsed);
    else updateEndlessMode(dt);
    updateWaypointAndLocation();

    // Authoritative Monster Sync: Guest smoothly renders Host's monsters; Host/Solo/Split-Screen runs AI!
    if (coop.connected && !coop.isHost) {
      monsters.updateRemote(dt, elapsed, camera);
    } else {
      const targetList = [{ pos: focusPos, idx: 0 }];
      const peerTargetMap = new Map();
      if (splitScreen && !player2.state.downed) {
        targetList.push({ pos: player2.getFocusPos(), idx: 1 });
      } else if (coop.connected) {
        let pIdx = 2;
        for (const fp of coop.getAllFriendPositions()) {
          if (!fp.downed) {
            targetList.push({ pos: fp.pos, idx: pIdx });
            peerTargetMap.set(pIdx, fp.sid);
            pIdx++;
          }
        }
      }

      monsters.update(
        dt, elapsed, targetList, camera,
        (dmg, isBoss, targetIdx) => {
          if (targetIdx === 1 && splitScreen) {
            player2.takeDamage(dmg, isBoss);
            return;
          }
          if (targetIdx >= 2 && coop.connected && coop.isHost) {
            const toSid = peerTargetMap.get(targetIdx) || '';
            broadcastStoryEvent({ type: 'hit_guest', dmg, isBoss, toSid });
            return;
          }
          applyLocalPlayerDamage(dmg, isBoss);
        },
        (speaker, whisper) => showSub(speaker, whisper, 3200),
        timeShift.getMonsterTimeScale(),
        (dist) => voice.playStolenVoiceEcho(dist),
        safeHouse
      );

      // Host broadcasts authoritative monster snapshot to Guests every 120ms (smooth & mobile-friendly!)
      if (coop.connected && coop.isHost && elapsed - lastMonNet > 0.12) {
        lastMonNet = elapsed;
        coop.sendMonstersSnapshot(monsters.serializeSnapshot());
      }
    }
    drawMinimap(elapsed);
    // Live AAA Tactical Compass Bearing (throttled to avoid mobile DOM layout thrashing!)
    if (elapsed - lastHudUiTick > (isTouch ? 0.15 : 0.08)) {
      lastHudUiTick = elapsed;
      const deg = (((Math.round((-state.yaw * 180) / Math.PI) % 360) + 360) % 360);
      if (deg !== lastCompassDeg) {
        lastCompassDeg = deg;
        const dirs = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
        const dIdx = Math.round(deg / 45) % 8;
        const cDirEl = document.getElementById('compass-dir');
        const cScEl = document.getElementById('compass-scale');
        if (cDirEl && cScEl) {
          cDirEl.textContent = `${dirs[dIdx]} • ${String(deg).padStart(3, '0')}°`;
          cScEl.innerHTML = `${dirs[(dIdx + 6) % 8]} • ${dirs[(dIdx + 7) % 8]} • <b>${dirs[dIdx]}</b> • ${dirs[(dIdx + 1) % 8]} • ${dirs[(dIdx + 2) % 8]}`;
        }
      }
    }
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
    camera.lookAt(-32, 38, -256);
    if (p >= 1) triggerEnd(true);
  } else if (phase === 'menu') {
    if (player2) player2.gamepad.poll();
    weaponRig.visible = false;
    playerAvatar.root.visible = false;
    flashlight.intensity = 0;
    camera.position.set(224 + Math.sin(elapsed * 0.16) * 6, 7.2, 22);
    camera.lookAt(246, 3.8, 6);
  }

  if (splitScreen && phase === 'play') {
    const p1Scoped = state.ads && currentWpn.id === 'sniper';
    const p2Scoped = player2.state.ads && player2.currentWpn.id === 'sniper';
    gfx.renderSplitScreen(
      camera,
      player2.camera,
      () => {
        // Viewport 1 (Player 1 Left Half)
        weaponRig.visible = !vehicles.activeVehicle && !p1Scoped && !state.thirdPerson;
        playerAvatar.root.visible = !vehicles.activeVehicle && state.thirdPerson && !p1Scoped;
        player2.weaponRig.visible = false;
        player2.avatar.root.visible = !player2.activeVehicle;
      },
      () => {
        // Viewport 2 (Player 2 Right Half)
        weaponRig.visible = false;
        playerAvatar.root.visible = !vehicles.activeVehicle;
        player2.weaponRig.visible = !player2.activeVehicle && !p2Scoped && !player2.state.thirdPerson;
        player2.avatar.root.visible = !player2.activeVehicle && player2.state.thirdPerson && !p2Scoped;
      }
    );
  } else {
    gfx.render();
  }
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  gfx.resize(window.innerWidth, window.innerHeight);
});

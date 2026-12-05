// V59 Clean Greater Khartoum Tactical Map, Real Road-Network GPS Pathfinding & Rotating Radar Minimap

export const MAP_BOUNDS = { minX: -410, spanX: 860, minZ: -410, spanZ: 760 };

const ROAD_NODES = [
  { id: 'nasr_home',   x: 242,  z: 10   },
  { id: 'nasr_105',    x: 228,  z: 9    },
  { id: 'souq6',       x: 228,  z: -76  },
  { id: 'souq6_n',     x: 228,  z: -112 },
  { id: 'umdom',       x: 228,  z: 86   },
  { id: 'nasr_soba',   x: 228,  z: 57   },
  { id: 'soba_plant',  x: 369,  z: 57   },
  { id: 'fayhaa',      x: 164,  z: 9    },
  { id: 'mansh_mid',   x: 100,  z: 9    },
  { id: 'nile_mansh',  x: 0,    z: 9    },
  { id: 'nile_uni',    x: 0,    z: 61   },
  { id: 'uni_in',      x: 36,   z: 61   },
  { id: 'nile_souq',   x: 0,    z: -86  },
  { id: 'souq_in',     x: 34,   z: -86  },
  { id: 'nile_tuti',   x: 0,    z: -150 },
  { id: 'nile_museum', x: 0,    z: -170 },
  { id: 'museum_in',   x: 34,   z: -170 },
  { id: 'nile_mugran', x: 0,    z: -219, req: 'mugran' },
  { id: 'mugran',      x: -20,  z: -222, req: 'mugran' },
  { id: 'africa_air',  x: 0,    z: 206  },
  { id: 'airport_twr', x: 120,  z: 174  },
  { id: 'riyadh',      x: -58,  z: 180  },
  { id: 'saha',        x: 0,    z: 284  },
  { id: 'bahri_s',     x: 202,  z: -112 },
  { id: 'bahri_core',  x: 202,  z: -190 },
  { id: 'bahri_mak',   x: 202,  z: -219 },
  { id: 'bahri_shamb', x: 202,  z: -339 },
  { id: 'tuti',        x: -134, z: -150, req: 'bridge' },
  { id: 'omd_old',     x: -254, z: -150, req: 'omd' },
  { id: 'omd_stad_e',  x: -254, z: -292, req: 'omd' },
  { id: 'omd_stad',    x: -308, z: -292, req: 'omd' },
  { id: 'omd_shamb',   x: -254, z: -339, req: 'omd' }
];

const ROAD_EDGES = [
  ['nasr_home', 'nasr_105'],
  ['nasr_105', 'souq6'], ['souq6', 'souq6_n'], ['souq6_n', 'bahri_s'],
  ['nasr_105', 'nasr_soba'], ['nasr_soba', 'umdom'], ['nasr_soba', 'soba_plant'],
  ['nasr_105', 'fayhaa'], ['fayhaa', 'mansh_mid'], ['mansh_mid', 'nile_mansh'],
  ['nile_mansh', 'nile_uni'], ['nile_uni', 'uni_in'],
  ['nile_mansh', 'nile_souq'], ['nile_souq', 'souq_in'],
  ['nile_souq', 'nile_tuti'], ['nile_tuti', 'nile_museum'], ['nile_museum', 'museum_in'],
  ['nile_museum', 'nile_mugran', 'mugran'], ['nile_mugran', 'mugran', 'mugran'],
  ['nile_uni', 'africa_air'], ['africa_air', 'airport_twr'], ['africa_air', 'riyadh'], ['africa_air', 'saha'],
  ['bahri_s', 'bahri_core'], ['bahri_core', 'bahri_mak'], ['bahri_mak', 'bahri_shamb'],
  ['bahri_mak', 'nile_mugran', 'mugran'],
  ['nile_tuti', 'tuti', 'bridge'],
  ['tuti', 'omd_old', 'omd'],
  ['omd_old', 'omd_stad_e', 'omd'], ['omd_stad_e', 'omd_stad', 'omd'],
  ['omd_stad_e', 'omd_shamb', 'omd'], ['omd_shamb', 'bahri_shamb', 'omd']
];

const NODE_MAP = new Map(ROAD_NODES.map((n) => [n.id, n]));
const ADJ = new Map();
const EXTRA_LANDS = [];
const EXTRA_LABELS = [];
const WORLD_CLAMP = { minX: -410, maxX: 450, minZ: -410, maxZ: 350 };

function linkRoadEdge(a, b, req) {
  const na = NODE_MAP.get(a);
  const nb = NODE_MAP.get(b);
  if (!na || !nb) return;
  const w = Math.hypot(na.x - nb.x, na.z - nb.z);
  if (!ADJ.has(a)) ADJ.set(a, []);
  if (!ADJ.has(b)) ADJ.set(b, []);
  ADJ.get(a).push({ to: b, w, req: req || null });
  ADJ.get(b).push({ to: a, w, req: req || null });
}

ROAD_NODES.forEach((n) => ADJ.set(n.id, []));
ROAD_EDGES.forEach(([a, b, req]) => linkRoadEdge(a, b, req));

export function registerHighwayMapData({ nodes = [], edges = [], lands = [], labels = [], bounds = null } = {}) {
  for (const n of nodes) {
    if (!n || !n.id || NODE_MAP.has(n.id)) continue;
    ROAD_NODES.push(n);
    NODE_MAP.set(n.id, n);
    ADJ.set(n.id, []);
  }
  for (const e of edges) {
    if (!Array.isArray(e) || e.length < 2) continue;
    ROAD_EDGES.push(e);
    linkRoadEdge(e[0], e[1], e[2]);
  }
  for (const l of lands) EXTRA_LANDS.push(l);
  for (const lb of labels) EXTRA_LABELS.push(lb);
  if (bounds) {
    if (typeof bounds.minX === 'number') WORLD_CLAMP.minX = Math.min(WORLD_CLAMP.minX, bounds.minX);
    if (typeof bounds.maxX === 'number') WORLD_CLAMP.maxX = Math.max(WORLD_CLAMP.maxX, bounds.maxX);
    if (typeof bounds.minZ === 'number') WORLD_CLAMP.minZ = Math.min(WORLD_CLAMP.minZ, bounds.minZ);
    if (typeof bounds.maxZ === 'number') WORLD_CLAMP.maxZ = Math.max(WORLD_CLAMP.maxZ, bounds.maxZ);
    MAP_BOUNDS.minX = WORLD_CLAMP.minX;
    MAP_BOUNDS.spanX = WORLD_CLAMP.maxX - WORLD_CLAMP.minX;
    MAP_BOUNDS.minZ = WORLD_CLAMP.minZ;
    MAP_BOUNDS.spanZ = WORLD_CLAMP.maxZ - WORLD_CLAMP.minZ;
  }
}

function isUnlocked(req, physics) {
  if (!req || !physics) return true;
  if (req === 'mugran') return !!physics.mugranUnlocked;
  if (req === 'bridge') return !!physics.bridgeUnlocked;
  if (req === 'omd') return !!physics.omdurmanUnlocked;
  return true;
}

function nearestNode(x, z, physics) {
  let best = ROAD_NODES[0];
  let bestD = Infinity;
  for (const n of ROAD_NODES) {
    if (!isUnlocked(n.req, physics)) continue;
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function computeGpsRoute(startPos, endPos, physics) {
  if (!startPos || !endPos) return { points: [], distance: 0 };
  const direct = Math.hypot(endPos.x - startPos.x, endPos.z - startPos.z);
  if (direct < 26) {
    return { points: [{ x: startPos.x, z: startPos.z }, { x: endPos.x, z: endPos.z }], distance: Math.round(direct) };
  }
  const sNode = nearestNode(startPos.x, startPos.z, physics);
  const eNode = nearestNode(endPos.x, endPos.z, physics);

  const dist = new Map();
  const prev = new Map();
  const visited = new Set();
  ROAD_NODES.forEach((n) => dist.set(n.id, Infinity));
  dist.set(sNode.id, 0);

  while (visited.size < ROAD_NODES.length) {
    let cur = null;
    let curD = Infinity;
    for (const [id, d] of dist) {
      if (!visited.has(id) && d < curD) { curD = d; cur = id; }
    }
    if (!cur || cur === eNode.id) break;
    visited.add(cur);
    for (const edge of ADJ.get(cur) || []) {
      if (!isUnlocked(edge.req, physics)) continue;
      const nd = curD + edge.w;
      if (nd < dist.get(edge.to)) {
        dist.set(edge.to, nd);
        prev.set(edge.to, cur);
      }
    }
  }

  const pts = [{ x: startPos.x, z: startPos.z }];
  const chain = [];
  let k = eNode.id;
  while (k) {
    const nd = NODE_MAP.get(k);
    if (nd) chain.push({ x: nd.x, z: nd.z });
    k = prev.get(k);
  }
  chain.reverse();
  pts.push(...chain, { x: endPos.x, z: endPos.z });

  let totalLen = 0;
  for (let i = 1; i < pts.length; i++) {
    totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  }
  return { points: pts, distance: Math.round(totalLen) };
}

function getViewRect(view) {
  const zoom = view ? Math.max(0.75, Math.min(3.5, view.zoom || 1)) : 1;
  const cx = view && typeof view.camX === 'number' ? view.camX : 20;
  const cz = view && typeof view.camZ === 'number' ? view.camZ : -25;
  const spanX = MAP_BOUNDS.spanX / zoom;
  const spanZ = MAP_BOUNDS.spanZ / zoom;
  return { minX: cx - spanX * 0.5, spanX, minZ: cz - spanZ * 0.5, spanZ, zoom };
}

export function mapCanvasPointToWorld(canvas, clientX, clientY, view = null) {
  const rect = canvas.getBoundingClientRect();
  const nx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
  const ny = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
  const vr = getViewRect(view);
  return {
    x: Math.max(WORLD_CLAMP.minX + 10, Math.min(WORLD_CLAMP.maxX - 10, vr.minX + nx * vr.spanX)),
    z: Math.max(WORLD_CLAMP.minZ + 10, Math.min(WORLD_CLAMP.maxZ - 10, vr.minZ + ny * vr.spanZ))
  };
}

export function drawFullCityMap(canvas, {
  playerPos,
  playerYaw = 0,
  friendPos = null,
  objectivePos = null,
  customWaypoint = null,
  gpsRoute = null,
  vehicles = [],
  monsters = [],
  safeHousePos = { x: 253, z: 10 },
  view = null,
  cursorPos = null
} = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const vr = getViewRect(view);
  const toX = (wx) => ((wx - vr.minX) / vr.spanX) * W;
  const toY = (wz) => ((wz - vr.minZ) / vr.spanZ) * H;
  const scX = W / vr.spanX;
  const scY = H / vr.spanZ;

  // Real Nile Water Background
  ctx.fillStyle = '#0c2340';
  ctx.fillRect(0, 0, W, H);

  // Landmasses
  const land = (x, z, w, d) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(toX(x - w * 0.5), toY(z - d * 0.5), w * scX, d * scY);
  };
  land(205, 8, 150, 265);
  land(368, 46, 146, 195);
  land(202, -250, 152, 296);
  land(25, -55, 82, 315);
  land(-20, -231, 74, 76);
  land(20, 218, 296, 236);
  land(-134, -150, 62, 72);
  land(-254, -150, 66, 76);
  land(-310, -286, 178, 224);
  for (const l of EXTRA_LANDS) {
    ctx.fillStyle = l.color || '#1b3b2c';
    ctx.fillRect(toX(l.x - l.w * 0.5), toY(l.z - l.d * 0.5), l.w * scX, l.d * scY);
  }

  // Draw Roads & National Highways
  ctx.strokeStyle = '#64748b';
  ctx.lineCap = 'round';
  for (const [a, b] of ROAD_EDGES) {
    const na = NODE_MAP.get(a), nb = NODE_MAP.get(b);
    if (!na || !nb) continue;
    ctx.lineWidth = Math.max(3, 12 * scX);
    ctx.beginPath(); ctx.moveTo(toX(na.x), toY(na.z)); ctx.lineTo(toX(nb.x), toY(nb.z)); ctx.stroke();
  }

  // Labels
  const lbl = (x, z, text, col = '#e2e8f0') => {
    ctx.fillStyle = col;
    ctx.font = 'bold 10.5px Cairo, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, toX(x), toY(z));
  };
  lbl(242, 10, '🏠 حي النصر م26', '#4ade80');
  lbl(228, -76, 'سوق ستة', '#fdba74');
  lbl(228, 92, 'أم دوم / بشائر', '#fca5a5');
  lbl(369, 30, '⚡ كهرباء سوبا', '#38bdf8');
  lbl(202, -190, 'بحري كوبر', '#fde047');
  lbl(34, 61, 'جامعة الخرطوم', '#93c5fd');
  lbl(34, -86, 'السوق العربي', '#e2e8f0');
  lbl(34, -170, 'المتحف القومي', '#e2e8f0');
  lbl(-28, -242, 'برج الفاتح • المقرن', '#facc15');
  lbl(112, 192, '✈ مطار الخرطوم', '#7dd3fc');
  lbl(0, 284, 'الساحة الخضراء', '#86efac');
  lbl(-134, -150, 'توتي', '#86efac');
  lbl(-254, -150, 'أم درمان القديمة', '#fdba74');
  lbl(-308, -292, 'إستاد أم درمان', '#f87171');
  for (const lb of EXTRA_LABELS) {
    lbl(lb.x, lb.z, lb.text, lb.col || '#86efac');
  }

  if (gpsRoute && gpsRoute.points && gpsRoute.points.length >= 2) {
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.5;
    ctx.beginPath();
    gpsRoute.points.forEach((p, i) => { if (i === 0) ctx.moveTo(toX(p.x), toY(p.z)); else ctx.lineTo(toX(p.x), toY(p.z)); });
    ctx.stroke();
  }

  for (const v of vehicles) {
    if (!v?.mesh) continue;
    ctx.fillStyle = v.kind === 'bus' ? '#38bdf8' : '#facc15';
    ctx.beginPath(); ctx.arc(toX(v.mesh.position.x), toY(v.mesh.position.z), 3.2, 0, Math.PI * 2); ctx.fill();
  }
  for (const m of monsters) {
    if (!m || m.dead || !m.mesh) continue;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(toX(m.mesh.position.x), toY(m.mesh.position.z), 2.8, 0, Math.PI * 2); ctx.fill();
  }
  if (customWaypoint) {
    ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(toX(customWaypoint.x), toY(customWaypoint.z), 7, 0, Math.PI * 2); ctx.stroke();
  }
  if (objectivePos) {
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(toX(objectivePos.x), toY(objectivePos.z), 8, 0, Math.PI * 2); ctx.stroke();
  }
  if (friendPos) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(toX(friendPos.x), toY(friendPos.z), 4.5, 0, Math.PI * 2); ctx.fill();
  }
  if (playerPos) {
    ctx.save();
    ctx.translate(toX(playerPos.x), toY(playerPos.z));
    ctx.rotate(-playerYaw);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#090d14'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(-6, 6.5); ctx.lineTo(0, 3.2); ctx.lineTo(6, 6.5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (cursorPos) {
    const kx = toX(cursorPos.x), ky = toY(cursorPos.z);
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(kx - 12, ky); ctx.lineTo(kx + 12, ky); ctx.moveTo(kx, ky - 12); ctx.lineTo(kx, ky + 12); ctx.stroke();
  }
}

export function drawGtaMinimap(canvas, {
  playerPos,
  playerYaw = 0,
  friendPos = null,
  objectivePos = null,
  customWaypoint = null,
  gpsRoute = null,
  vehicles = [],
  monsters = [],
  safeHousePos = { x: 253, z: 10 }
} = {}) {
  if (!canvas || !playerPos) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width, H = canvas.height;
  const cx = W * 0.5, cy = H * 0.5;
  const scale = 0.55;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0c2340';
  ctx.fillRect(0, 0, W, H);

  const cos = Math.cos(playerYaw), sin = Math.sin(playerYaw);
  const toMini = (wx, wz) => {
    const dx = wx - playerPos.x, dz = wz - playerPos.z;
    return { x: cx + (dx * cos - dz * sin) * scale, y: cy + (dx * sin + dz * cos) * scale };
  };

  ctx.strokeStyle = '#64748b'; ctx.lineCap = 'round';
  for (const [a, b] of ROAD_EDGES) {
    const na = NODE_MAP.get(a), nb = NODE_MAP.get(b);
    if (!na || !nb) continue;
    const p1 = toMini(na.x, na.z), p2 = toMini(nb.x, nb.z);
    ctx.lineWidth = Math.max(3, 12 * scale);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  }

  if (gpsRoute && gpsRoute.points && gpsRoute.points.length >= 2) {
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.2;
    ctx.beginPath();
    gpsRoute.points.forEach((pt, idx) => {
      const m = toMini(pt.x, pt.z);
      if (idx === 0) ctx.moveTo(m.x, m.y); else ctx.lineTo(m.x, m.y);
    });
    ctx.stroke();
  }

  const dot = (wx, wz, col, r = 3.2) => {
    const p = toMini(wx, wz);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  };
  dot(safeHousePos.x, safeHousePos.z, '#4ade80', 4.5);
  for (const v of vehicles) if (v?.mesh) dot(v.mesh.position.x, v.mesh.position.z, v.kind === 'bus' ? '#38bdf8' : '#facc15', 2.6);
  for (const m of monsters) if (m && !m.dead && m.mesh) dot(m.mesh.position.x, m.mesh.position.z, '#ef4444', 3.0);
  if (friendPos) dot(friendPos.x, friendPos.z, '#38bdf8', 4.0);
  if (customWaypoint) dot(customWaypoint.x, customWaypoint.z, '#e879f9', 4.5);
  if (objectivePos) dot(objectivePos.x, objectivePos.z, '#facc15', 4.5);

  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#090d14'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(cx, cy - 6.5); ctx.lineTo(cx - 4.8, cy + 5); ctx.lineTo(cx, cy + 2.5); ctx.lineTo(cx + 4.8, cy + 5); ctx.closePath();
  ctx.fill(); ctx.stroke();
}

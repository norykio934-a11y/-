// V58 Tactical Map, Real Road-Network GPS Pathfinding & Rotating Radar Minimap — Al-Nasr Block 26 (East Nile)

export const MAP_BOUNDS = { minX: -200, spanX: 400, minZ: -180, spanZ: 360 };

const ROAD_NODES = [
  { id: 's105_n',  x: -150, z: -140 },
  { id: 's105_m1', x: -150, z: -70  },
  { id: 's105_0',  x: -150, z: 0    },
  { id: 's105_m2', x: -150, z: 70   },
  { id: 'rb_sw',   x: -150, z: 140  },

  { id: 'w_n',     x: -75,  z: -140 },
  { id: 'w_m1',    x: -75,  z: -70  },
  { id: 'w_0',     x: -75,  z: 0    },
  { id: 'w_m2',    x: -75,  z: 70   },
  { id: 'w_s',     x: -75,  z: 140  },

  { id: 'c_n',     x: 0,    z: -140 },
  { id: 'c_m1',    x: 0,    z: -70  },
  { id: 'c_0',     x: 0,    z: 0    },
  { id: 'c_m2',    x: 0,    z: 70   },
  { id: 'c_s',     x: 0,    z: 140  },

  { id: 'e_n',     x: 75,   z: -140 },
  { id: 'e_m1',    x: 75,   z: -70  },
  { id: 'e_0',     x: 75,   z: 0    },
  { id: 'e_m2',    x: 75,   z: 70   },
  { id: 'e_s',     x: 75,   z: 140  },

  { id: 'far_n',   x: 150,  z: -140 },
  { id: 'far_m1',  x: 150,  z: -70  },
  { id: 'far_0',   x: 150,  z: 0    },
  { id: 'far_m2',  x: 150,  z: 70   },
  { id: 'far_s',   x: 150,  z: 140  }
];

const ROAD_EDGES = [
  ['s105_n','s105_m1'], ['s105_m1','s105_0'], ['s105_0','s105_m2'], ['s105_m2','rb_sw'],
  ['w_n','w_m1'], ['w_m1','w_0'], ['w_0','w_m2'], ['w_m2','w_s'],
  ['c_n','c_m1'], ['c_m1','c_0'], ['c_0','c_m2'], ['c_m2','c_s'],
  ['e_n','e_m1'], ['e_m1','e_0'], ['e_0','e_m2'], ['e_m2','e_s'],
  ['far_n','far_m1'], ['far_m1','far_0'], ['far_0','far_m2'], ['far_m2','far_s'],

  ['s105_n','w_n'], ['w_n','c_n'], ['c_n','e_n'], ['e_n','far_n'],
  ['s105_m1','w_m1'], ['w_m1','c_m1'], ['c_m1','e_m1'], ['e_m1','far_m1'],
  ['s105_0','w_0'], ['w_0','c_0'], ['c_0','e_0'], ['e_0','far_0'],
  ['s105_m2','w_m2'], ['w_m2','c_m2'], ['c_m2','e_m2'], ['e_m2','far_m2'],
  ['rb_sw','w_s'], ['w_s','c_s'], ['c_s','e_s'], ['e_s','far_s']
];

const NODE_MAP = new Map(ROAD_NODES.map((n) => [n.id, n]));
const ADJ = new Map();
ROAD_NODES.forEach((n) => ADJ.set(n.id, []));
ROAD_EDGES.forEach(([a, b]) => {
  const na = NODE_MAP.get(a);
  const nb = NODE_MAP.get(b);
  if (!na || !nb) return;
  const w = Math.hypot(na.x - nb.x, na.z - nb.z);
  ADJ.get(a).push({ to: b, w });
  ADJ.get(b).push({ to: a, w });
});

function nearestNode(x, z) {
  let best = ROAD_NODES[0];
  let bestD = Infinity;
  for (const n of ROAD_NODES) {
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function computeGpsRoute(startPos, endPos) {
  if (!startPos || !endPos) return { points: [], distance: 0 };
  const direct = Math.hypot(endPos.x - startPos.x, endPos.z - startPos.z);
  if (direct < 24) {
    return { points: [{ x: startPos.x, z: startPos.z }, { x: endPos.x, z: endPos.z }], distance: Math.round(direct) };
  }
  const sNode = nearestNode(startPos.x, startPos.z);
  const eNode = nearestNode(endPos.x, endPos.z);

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
  const cx = view && typeof view.camX === 'number' ? view.camX : 0;
  const cz = view && typeof view.camZ === 'number' ? view.camZ : 0;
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
    x: Math.max(-190, Math.min(190, vr.minX + nx * vr.spanX)),
    z: Math.max(-170, Math.min(170, vr.minZ + ny * vr.spanZ))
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
  safeHousePos = { x: 85, z: 0 },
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

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);

  // Al-Nasr Block 26 Footprint
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(toX(-190), toY(-170), 380 * scX, 340 * scY);

  // Central Square (Mosque, School, Pitch, Baqala)
  ctx.fillStyle = 'rgba(34, 197, 94, 0.14)';
  ctx.fillRect(toX(-68), toY(-62), 136 * scX, 124 * scY);

  // Football Pitch highlight
  ctx.fillStyle = 'rgba(234, 179, 8, 0.22)';
  ctx.fillRect(toX(13), toY(17), 46 * scX, 34 * scY);

  // Roads
  const drawRoadLine = (x1, z1, x2, z2, widthM, col) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(3, widthM * scX);
    ctx.beginPath();
    ctx.moveTo(toX(x1), toY(z1));
    ctx.lineTo(toX(x2), toY(z2));
    ctx.stroke();
  };
  // Internal neighborhood grid
  [-75, 0, 75].forEach((x) => drawRoadLine(x, -140, x, 140, 10, '#334155'));
  [-70, 0, 70].forEach((z) => drawRoadLine(-150, z, 150, z, 10, '#334155'));
  // Main Asphalt Border Avenues
  drawRoadLine(-150, -170, -150, 170, 16, '#475569');
  drawRoadLine(-185, 140, 185, 140, 15, '#475569');
  drawRoadLine(-170, -140, 170, -140, 12, '#475569');
  drawRoadLine(150, -155, 150, 155, 12, '#475569');

  // Roundabout
  ctx.fillStyle = '#475569';
  ctx.beginPath(); ctx.arc(toX(-150), toY(140), 13 * scX, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#15803d';
  ctx.beginPath(); ctx.arc(toX(-150), toY(140), 5.5 * scX, 0, Math.PI * 2); ctx.fill();

  // Landmarks
  const drawLabel = (x, z, text, col = '#e2e8f0') => {
    ctx.fillStyle = col;
    ctx.font = 'bold 11px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, toX(x), toY(z));
  };
  drawLabel(-36, -32, '🕌 مسجد مربع 26', '#86efac');
  drawLabel(-36,  34, '🏫 مدرسة النصر', '#93c5fd');
  drawLabel( 36,  34, '⚽ ميدان الدافوري', '#fde047');
  drawLabel( 32, -34, '🏪 بقالة النصر', '#fdba74');
  drawLabel(-174, 78, '⛽ بشائر', '#fca5a5');
  drawLabel(-133, -24, '🚌 موقف 105', '#7dd3fc');
  drawLabel(85, 0, '🏠 منزلك الآمن', '#4ade80');
  drawLabel(-150, -108, 'شارع 105', '#cbd5e1');
  drawLabel(0, 154, 'شارع الفيحاء – النصر', '#cbd5e1');

  // GPS Route
  if (gpsRoute && gpsRoute.points && gpsRoute.points.length >= 2) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    gpsRoute.points.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(toX(p.x), toY(p.z));
      else ctx.lineTo(toX(p.x), toY(p.z));
    });
    ctx.stroke();
  }

  // Vehicles
  for (const v of vehicles) {
    if (!v || !v.mesh) continue;
    ctx.fillStyle = v.kind === 'bus' ? '#38bdf8' : '#facc15';
    ctx.beginPath();
    ctx.arc(toX(v.mesh.position.x), toY(v.mesh.position.z), 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Monsters
  for (const m of monsters) {
    if (!m || m.dead || !m.mesh) continue;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(toX(m.mesh.position.x), toY(m.mesh.position.z), 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Custom Waypoint
  if (customWaypoint) {
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(toX(customWaypoint.x), toY(customWaypoint.z), 7, 0, Math.PI * 2); ctx.stroke();
  }

  // Objective
  if (objectivePos) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(toX(objectivePos.x), toY(objectivePos.z), 8, 0, Math.PI * 2); ctx.stroke();
  }

  // Friend
  if (friendPos) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(toX(friendPos.x), toY(friendPos.z), 5, 0, Math.PI * 2); ctx.fill();
  }

  // Player Arrow
  if (playerPos) {
    ctx.save();
    ctx.translate(toX(playerPos.x), toY(playerPos.z));
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(-6, 6.5); ctx.lineTo(0, 3.2); ctx.lineTo(6, 6.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  if (cursorPos) {
    const kx = toX(cursorPos.x), ky = toY(cursorPos.z);
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(kx - 12, ky); ctx.lineTo(kx + 12, ky);
    ctx.moveTo(kx, ky - 12); ctx.lineTo(kx, ky + 12);
    ctx.stroke();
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
  safeHousePos = { x: 85, z: 0 }
} = {}) {
  if (!canvas || !playerPos) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const cx = W * 0.5;
  const cy = H * 0.5;
  const scale = 0.72; // crisp local neighborhood zoom

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);

  const cos = Math.cos(playerYaw);
  const sin = Math.sin(playerYaw);
  const toMini = (wx, wz) => {
    const dx = wx - playerPos.x;
    const dz = wz - playerPos.z;
    const rx = -dx * cos + dz * sin;
    const ry = dx * sin + dz * cos;
    return { x: cx + rx * scale, y: cy + ry * scale };
  };

  // Draw streets in rotating radar
  const drawSeg = (x1, z1, x2, z2, w, col) => {
    const p1 = toMini(x1, z1);
    const p2 = toMini(x2, z2);
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2.5, w * scale);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  };
  [-75, 0, 75].forEach((x) => drawSeg(x, -140, x, 140, 10, '#334155'));
  [-70, 0, 70].forEach((z) => drawSeg(-150, z, 150, z, 10, '#334155'));
  drawSeg(-150, -170, -150, 170, 16, '#64748b');
  drawSeg(-185, 140, 185, 140, 15, '#64748b');
  drawSeg(-170, -140, 170, -140, 12, '#64748b');
  drawSeg(150, -155, 150, 155, 12, '#64748b');

  if (gpsRoute && gpsRoute.points && gpsRoute.points.length >= 2) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.2;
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
  dot(-36, -32, '#86efac', 3.8);
  for (const v of vehicles) {
    if (v?.mesh) dot(v.mesh.position.x, v.mesh.position.z, v.kind === 'bus' ? '#38bdf8' : '#facc15', 2.8);
  }
  for (const m of monsters) {
    if (m && !m.dead && m.mesh) dot(m.mesh.position.x, m.mesh.position.z, '#ef4444', 3.0);
  }
  if (friendPos) dot(friendPos.x, friendPos.z, '#38bdf8', 4.0);
  if (customWaypoint) dot(customWaypoint.x, customWaypoint.z, '#e879f9', 4.5);
  if (objectivePos) dot(objectivePos.x, objectivePos.z, '#facc15', 4.5);

  // Center player arrow
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#090d14';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 6.5); ctx.lineTo(cx - 4.8, cy + 5); ctx.lineTo(cx, cy + 2.5); ctx.lineTo(cx + 4.8, cy + 5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

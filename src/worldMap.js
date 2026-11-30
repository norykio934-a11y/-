// AAA Metropolitan Tactical GPS Map (11 Districts + 3 Bridges + Curved White & Blue Nile Confluence + Interactive Click Waypoint!)

const MAP_BOUNDS = { minX: -300, spanX: 590, minZ: -280, spanZ: 420 };

export function mapCanvasPointToWorld(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const u = (clientX - rect.left) / Math.max(1, rect.width);
  const v = (clientY - rect.top) / Math.max(1, rect.height);
  return {
    x: MAP_BOUNDS.minX + u * MAP_BOUNDS.spanX,
    z: MAP_BOUNDS.minZ + v * MAP_BOUNDS.spanZ
  };
}

export function drawFullCityMap(canvas, {
  playerPos,
  playerYaw,
  friendPos,
  vehicles,
  objectivePos,
  customWaypoint = null,
  physics,
  monsters
}) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const { minX, spanX, minZ, spanZ } = MAP_BOUNDS;
  const toX = (wx) => ((wx - minX) / spanX) * W;
  const toY = (wz) => ((wz - minZ) / spanZ) * H;
  const toW = (dw) => (dw / spanX) * W;
  const toH = (dh) => (dh / spanZ) * H;

  // 1. Rich Dark Satellite Terrain Base
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0a0f18');
  bg.addColorStop(0.5, '#0c1420');
  bg.addColorStop(1, '#10151c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Authentic Blue Nile & White Nile River Channels meeting at Al-Mugran!
  ctx.save();
  ctx.fillStyle = '#09213c';
  // White Nile (West of Khartoum / around Tuti & Omdurman)
  ctx.fillRect(toX(-230), 0, toW(220), H);
  // Blue Nile (Between Central Khartoum & East Nile under Manshiya Bridge)
  ctx.fillRect(toX(56), 0, toW(82), H);
  ctx.restore();

  // 3. Tactical Coordinate Grid
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 42) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
  for (let gy = 0; gy < H; gy += 42) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

  const drawDistrict = (x0, x1, z0, z1, fill, stroke, label = '', locked = false) => {
    const rx = toX(x0), ry = toY(z0), rw = toW(x1 - x0), rh = toH(z1 - z0);
    ctx.fillStyle = fill;
    ctx.fillRect(rx, ry, rw, rh);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(rx, ry, rw, rh);
    }
    if (label) {
      ctx.fillStyle = locked ? 'rgba(248, 113, 113, 0.85)' : 'rgba(244, 240, 232, 0.95)';
      ctx.font = 'bold 11px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rx + rw * 0.5, ry + rh * 0.5);
    }
  };

  // === CENTRAL KHARTOUM ===
  drawDistrict(-12, 12, -206, 94, '#1d222e', '#475569', 'شارع النيل');
  drawDistrict(12, 56, 30, 92, '#1b283b', '#60a5fa', 'جامعة الخرطوم');
  drawDistrict(12, 53, -122, -50, '#2a2219', '#c89a49', 'السوق العربي');
  drawDistrict(12, 48, -196, -142, '#2c251c', '#d4a853', 'المتحف القومي');
  drawDistrict(-56, 16, -268, -196,
    physics.mugranUnlocked ? '#2b2316' : '#171214',
    physics.mugranUnlocked ? '#f5b942' : '#7f1d1d',
    physics.mugranUnlocked ? 'المقرن وبرج الفاتح' : 'المقرن (مغلق)',
    !physics.mugranUnlocked
  );

  // === EAST NILE SECTOR (YOUR HOME AT AL-NASR BLOCK 26!) ===
  drawDistrict(12, 64, -1, 19, '#232836', '#64748b', '');
  drawDistrict(64, 136, 1, 17, '#334155', '#f5b942', 'كبري المنشية');
  drawDistrict(134, 196, -26, 44, '#182b24', '#4ade80', 'الفيحاء / المستشفى');
  drawDistrict(190, 274, -34, 56, '#2b2217', '#f5b942', 'حي النصر م26');
  drawDistrict(246, 272, -2, 22, '#14532d', '#4ade80', 'منزلك');
  drawDistrict(192, 268, -112, -30, '#241f2d', '#60a5fa', 'سوق ستة الحاج يوسف');
  drawDistrict(182, 266, 50, 126, '#2d2318', '#e59f56', 'أم دوم / الهدى');

  // === TUTI & OMDURMAN ===
  drawDistrict(-110, -12, -158, -142,
    physics.bridgeUnlocked ? '#334155' : '#1b1617',
    physics.bridgeUnlocked ? '#f5b942' : '#7f1d1d',
    'كبري توتي', !physics.bridgeUnlocked
  );
  drawDistrict(-162, -108, -184, -116,
    physics.bridgeUnlocked ? '#1d2d22' : '#14171a',
    physics.bridgeUnlocked ? '#4ade80' : '#475569',
    physics.bridgeUnlocked ? 'جزيرة توتي' : 'توتي', !physics.bridgeUnlocked
  );
  drawDistrict(-228, -160, -158, -142,
    physics.omdurmanUnlocked ? '#334155' : '#1b1617',
    physics.omdurmanUnlocked ? '#f5b942' : '#7f1d1d',
    'كبري أم درمان', !physics.omdurmanUnlocked
  );
  drawDistrict(-286, -224, -186, -114,
    physics.omdurmanUnlocked ? '#362519' : '#171314',
    physics.omdurmanUnlocked ? '#e59f56' : '#475569',
    physics.omdurmanUnlocked ? 'أم درمان القديمة' : 'أم درمان', !physics.omdurmanUnlocked
  );

  // Dashed Main Highway Arteries
  ctx.save();
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.35)';
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(toX(0), toY(-200)); ctx.lineTo(toX(0), toY(90));
  ctx.moveTo(toX(0), toY(9));    ctx.lineTo(toX(246), toY(9));
  ctx.moveTo(toX(228), toY(-108)); ctx.lineTo(toX(228), toY(120));
  ctx.stroke();
  ctx.restore();

  // Vehicles (Gold Diamonds)
  for (const v of vehicles) {
    const vx = toX(v.mesh.position.x), vy = toY(v.mesh.position.z);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(vx - 3.5, vy - 3.5, 7, 7);
  }

  // Monsters (Red Dots)
  for (const m of monsters) {
    if (m.dead) continue;
    const mx = toX(m.mesh.position.x), my = toY(m.mesh.position.z);
    ctx.fillStyle = (m.kind === 'boss' || m.kind === 'warden') ? '#ff2a55' : 'rgba(239, 68, 68, 0.85)';
    ctx.beginPath();
    ctx.arc(mx, my, (m.kind === 'boss' || m.kind === 'warden') ? 6 : 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Active Story Objective (Glowing Cyan Target)
  if (objectivePos) {
    const ox = toX(objectivePos.x), oy = toY(objectivePos.z);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(ox, oy, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(ox, oy, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // Custom Player GPS Pin (Amber Ring)
  if (customWaypoint) {
    const cx = toX(customWaypoint.x), cy = toY(customWaypoint.z);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
  }

  // Online Teammate Marker (Green)
  if (friendPos) {
    const fx = toX(friendPos.x), fy = toY(friendPos.z);
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.arc(fx, fy, 5.5, 0, Math.PI * 2); ctx.fill();
  }

  // Player Directional Arrow (White)
  const px = toX(playerPos.x), py = toY(playerPos.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-playerYaw);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -8.5);
  ctx.lineTo(-5.5, 6);
  ctx.lineTo(5.5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Coordinates Watermark at bottom-left
  ctx.fillStyle = 'rgba(212, 168, 83, 0.72)';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('GPS: 15°34\'44.4"N 32°38\'24.7"E  •  GREATER KHARTOUM SECTOR', 12, H - 12);
}

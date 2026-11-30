// AAA Greater Khartoum Tactical GPS Map (27 Districts + 5 Bridges + 5 Walk-In Interiors + Races + Airdrops!)

const MAP_BOUNDS = { minX: -415, spanX: 870, minZ: -415, spanZ: 815 };

export function mapCanvasPointToWorld(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const u = (clientX - rect.left) / Math.max(1, rect.width);
  const v = (clientY - rect.top) / Math.max(1, rect.height);
  return { x: MAP_BOUNDS.minX + u * MAP_BOUNDS.spanX, z: MAP_BOUNDS.minZ + v * MAP_BOUNDS.spanZ };
}

export function drawFullCityMap(canvas, {
  playerPos, playerYaw, friendPos, allFriends = [], vehicles, objectivePos, customWaypoint = null, physics, monsters, activities = null, interiors = null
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

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#090e17'); bg.addColorStop(0.5, '#0c1522'); bg.addColorStop(1, '#10151d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.fillStyle = '#092340';
  ctx.fillRect(toX(-232), 0, toW(222), toY(118));
  ctx.fillRect(toX(54), toY(-260), toW(78), toH(370));
  ctx.fillRect(toX(-232), 0, toW(366), toY(-250));
  ctx.restore();

  ctx.strokeStyle = 'rgba(212, 168, 83, 0.055)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
  for (let gy = 0; gy < H; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

  const drawDistrict = (x0, x1, z0, z1, fill, stroke, label = '', locked = false) => {
    const rx = toX(x0), ry = toY(z0), rw = toW(x1 - x0), rh = toH(z1 - z0);
    ctx.fillStyle = fill; ctx.fillRect(rx, ry, rw, rh);
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.3; ctx.strokeRect(rx, ry, rw, rh); }
    if (label) {
      ctx.fillStyle = locked ? 'rgba(248, 113, 113, 0.85)' : 'rgba(244, 240, 232, 0.94)';
      ctx.font = 'bold 9.5px Cairo, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, rx + rw * 0.5, ry + rh * 0.5);
    }
  };

  // Central Khartoum
  drawDistrict(-12, 12, -206, 94, '#1d222e', '#475569', 'النيل');
  drawDistrict(12, 56, 30, 92, '#1b283b', '#60a5fa', 'الجامعة');
  drawDistrict(12, 53, -122, -50, '#2a2219', '#c89a49', 'السوق العربي');
  drawDistrict(12, 48, -196, -142, '#2c251c', '#d4a853', 'المتحف');
  drawDistrict(-56, 16, -268, -196, physics.mugranUnlocked ? '#2b2316' : '#171214', physics.mugranUnlocked ? '#f5b942' : '#7f1d1d', physics.mugranUnlocked ? 'المقرن / برج الفاتح' : 'المقرن (مغلق)', !physics.mugranUnlocked);

  // South Khartoum + V22 Burri, Share'a 60, Obeid Khatim, Mamoura & Soba Ring Link!
  drawDistrict(-14, 14, 90, 236, '#1f2633', '#64748b', '');
  drawDistrict(10, 162, 102, 156, '#1e2c3a', '#38bdf8', 'حي بري / المعرض');
  drawDistrict(12, 160, 152, 238, '#1c2636', '#60a5fa', 'مطار الخرطوم الدولي');
  drawDistrict(-126, -12, 118, 236, '#262134', '#a78bfa', 'حي الرياض / عفراء');
  drawDistrict(-136, 164, 232, 260, '#242b38', '#94a3b8', 'شارع عبيد ختم');
  drawDistrict(-78, 78, 256, 336, '#163024', '#4ade80', 'الساحة الخضراء');
  drawDistrict(154, 214, 148, 376, '#1c2f3f', '#22d3ee', 'شارع الستين');
  drawDistrict(208, 348, 232, 376, '#2d251b', '#f59e0b', 'المعمورة / أركويت');
  drawDistrict(300, 346, 130, 238, '#282624', '#94a3b8', '');

  // East Nile & Soba East
  drawDistrict(12, 64, -1, 19, '#232836', '#64748b', '');
  drawDistrict(64, 136, 1, 17, '#334155', '#f5b942', 'كبري المنشية');
  drawDistrict(134, 196, -26, 44, '#182b24', '#4ade80', 'الفيحاء');
  drawDistrict(190, 274, -34, 56, '#2b2217', '#f5b942', 'حي النصر م26');
  drawDistrict(246, 272, -2, 22, '#14532d', '#4ade80', 'منزلك');
  drawDistrict(192, 268, -116, -30, '#241f2d', '#60a5fa', 'سوق ستة');
  drawDistrict(182, 266, 50, 126, '#2d2318', '#e59f56', 'أم دوم');
  drawDistrict(260, 308, 46, 68, '#2b2620', '#94a3b8', '');
  drawDistrict(300, 436, -48, 140, '#362717', '#f59e0b', 'سوبا شرق / المحطة');

  // Bahri, Shambat, Safia & Kafouri
  drawDistrict(128, 272, -264, -108, '#232536', '#818cf8', 'بحري / كوبر');
  drawDistrict(128, 272, -396, -260, '#1c2b28', '#34d399', 'شمبات / حلفاية');
  drawDistrict(268, 424, -396, -218, '#1b302a', '#2dd4bf', 'الصافية وكافوري');
  drawDistrict(14, 132, -228, -210, physics.mugranUnlocked ? '#334155' : '#1b1617', physics.mugranUnlocked ? '#f5b942' : '#7f1d1d', 'كبري المك نمر', !physics.mugranUnlocked);
  drawDistrict(-236, 132, -348, -330, physics.omdurmanUnlocked ? '#334155' : '#1b1617', physics.omdurmanUnlocked ? '#f5b942' : '#7f1d1d', 'كبري شمبات', !physics.omdurmanUnlocked);

  // Tuti & Greater Omdurman (Old, Thawra Stadium, Mohandeseen)
  drawDistrict(-110, -12, -158, -142, physics.bridgeUnlocked ? '#334155' : '#1b1617', physics.bridgeUnlocked ? '#f5b942' : '#7f1d1d', 'كبري توتي', !physics.bridgeUnlocked);
  drawDistrict(-162, -108, -184, -116, physics.bridgeUnlocked ? '#1d2d22' : '#14171a', physics.bridgeUnlocked ? '#4ade80' : '#475569', physics.bridgeUnlocked ? 'توتي' : 'توتي', !physics.bridgeUnlocked);
  drawDistrict(-228, -160, -158, -142, physics.omdurmanUnlocked ? '#334155' : '#1b1617', physics.omdurmanUnlocked ? '#f5b942' : '#7f1d1d', 'كبري أم درمان', !physics.omdurmanUnlocked);
  drawDistrict(-286, -224, -186, -114, physics.omdurmanUnlocked ? '#362519' : '#171314', physics.omdurmanUnlocked ? '#e59f56' : '#475569', physics.omdurmanUnlocked ? 'أم درمان القديمة' : 'أم درمان', !physics.omdurmanUnlocked);
  drawDistrict(-396, -224, -396, -184, physics.omdurmanUnlocked ? '#38221f' : '#171314', physics.omdurmanUnlocked ? '#fb7185' : '#475569', physics.omdurmanUnlocked ? 'الثورة / الإستاد' : 'شمال أم درمان', !physics.omdurmanUnlocked);
  drawDistrict(-392, -224, -116, 36, physics.omdurmanUnlocked ? '#33222b' : '#171314', physics.omdurmanUnlocked ? '#f472b6' : '#475569', physics.omdurmanUnlocked ? 'المهندسين / الإذاعة' : 'المهندسين', !physics.omdurmanUnlocked);

  // Walk-In Open Interiors (Teal House Squares!)
  if (interiors && interiors.interiors) {
    for (const it of interiors.interiors) {
      const ix = toX(it.cx), iy = toY(it.cz);
      ctx.fillStyle = '#2dd4bf';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.fillRect(ix - 4, iy - 4, 8, 8);
      ctx.strokeRect(ix - 4, iy - 4, 8, 8);
    }
  }

  // Open-World Activities
  if (activities) {
    for (const r of (activities.raceDefinitions || [])) {
      const rx = toX(r.start.x), ry = toY(r.start.z);
      ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(rx, ry, 5.2, 0, Math.PI * 2); ctx.stroke();
    }
    if (activities.airdrop && activities.airdrop.active) {
      const ax = toX(activities.airdrop.pos.x), ay = toY(activities.airdrop.pos.z);
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(ax, ay, 8.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#facc15'; ctx.fillRect(ax - 3.5, ay - 3.5, 7, 7);
    }
    const actTarget = activities.getActiveWaypoint?.();
    if (actTarget) {
      const tx = toX(actTarget.x), ty = toY(actTarget.z);
      ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(tx, ty, 10, 0, Math.PI * 2); ctx.stroke();
    }
  }

  for (const v of vehicles) {
    const vx = toX(v.mesh.position.x), vy = toY(v.mesh.position.z);
    ctx.fillStyle = v.kind === 'gt' ? '#f472b6' : (v.kind === 'cruiser' ? '#38bdf8' : '#fde047');
    ctx.fillRect(vx - 2.8, vy - 2.8, 5.6, 5.6);
  }
  for (const m of monsters) {
    if (m.dead) continue;
    const mx = toX(m.mesh.position.x), my = toY(m.mesh.position.z);
    ctx.fillStyle = (m.kind === 'boss' || m.kind === 'warden') ? '#ff2a55' : 'rgba(239, 68, 68, 0.85)';
    ctx.beginPath(); ctx.arc(mx, my, (m.kind === 'boss' || m.kind === 'warden') ? 5.2 : 2.2, 0, Math.PI * 2); ctx.fill();
  }
  if (objectivePos) {
    const ox = toX(objectivePos.x), oy = toY(objectivePos.z);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(ox, oy, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(ox, oy, 4, 0, Math.PI * 2); ctx.fill();
  }
  if (customWaypoint) {
    const cx = toX(customWaypoint.x), cy = toY(customWaypoint.z);
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy, 8.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
  }
  if (allFriends && allFriends.length > 0) {
    for (const fp of allFriends) {
      const fx = toX(fp.pos.x), fy = toY(fp.pos.z);
      ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(fx, fy, 5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (friendPos) {
    const fx = toX(friendPos.x), fy = toY(friendPos.z);
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(fx, fy, 5, 0, Math.PI * 2); ctx.fill();
  }

  const px = toX(playerPos.x), py = toY(playerPos.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(-playerYaw);
  ctx.fillStyle = '#ffffff'; ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(-5, 5.5); ctx.lineTo(5, 5.5); ctx.closePath(); ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(212, 168, 83, 0.8)';
  ctx.font = 'bold 10px monospace'; ctx.textAlign = 'left';
  ctx.fillText('GREATER KHARTOUM V22 • 27 DISTRICTS • 5 BRIDGES • 5 WALK-IN INTERIORS (TEAL)', 12, H - 10);
}

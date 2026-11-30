// Clean AAA Metropolitan Tactical Map (11 Districts + 3 Bridges: Omdurman <-> Tuti <-> Khartoum <-> East Nile / Al-Nasr!)

export function drawFullCityMap(canvas, {
  playerPos,
  playerYaw,
  friendPos,
  vehicles,
  objectivePos,
  physics,
  monsters
}) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  // Full Greater Khartoum + East Nile Bounds: X in [-300 .. +290] (590m), Z in [-280 .. +140] (420m)
  const minX = -300, spanX = 590;
  const minZ = -280, spanZ = 420;
  const toX = (wx) => ((wx - minX) / spanX) * W;
  const toY = (wz) => ((wz - minZ) / spanZ) * H;
  const toW = (dw) => (dw / spanX) * W;
  const toH = (dh) => (dh / spanZ) * H;

  // White Nile & Blue Nile Backdrop
  ctx.fillStyle = '#071426';
  ctx.fillRect(0, 0, W, H);

  // Tactical Grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
  for (let gy = 0; gy < H; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

  const drawRect = (x0, x1, z0, z1, fill, stroke, label = '') => {
    const rx = toX(x0), ry = toY(z0), rw = toW(x1 - x0), rh = toH(z1 - z0);
    ctx.fillStyle = fill;
    ctx.fillRect(rx, ry, rw, rh);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(rx, ry, rw, rh);
    }
    if (label) {
      ctx.fillStyle = 'rgba(244, 240, 232, 0.92)';
      ctx.font = 'bold 10.5px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rx + rw * 0.5, ry + rh * 0.5);
    }
  };

  // === CENTRAL KHARTOUM ===
  drawRect(-12, 12, -206, 94, '#1f2430', '#475569', 'شارع النيل');
  drawRect(12, 56, 30, 92, '#1d2b3f', '#60a5fa', 'جامعة الخرطوم');
  drawRect(12, 53, -122, -50, '#2c251d', '#c89a49', 'السوق العربي');
  drawRect(12, 48, -196, -142, '#2d261e', '#d4a853', 'المتحف القومي');

  drawRect(-56, 16, -268, -196,
    physics.mugranUnlocked ? '#2b2418' : '#181414',
    physics.mugranUnlocked ? '#f5b942' : '#7f1d1d',
    physics.mugranUnlocked ? 'برج الفاتح' : 'المقرن (مغلق)'
  );

  // === EAST NILE SECTOR (YOUR NEW HOME!) ===
  drawRect(12, 64, -1, 19, '#242936', '#64748b', '');
  drawRect(64, 136, 1, 17, '#334155', '#fbbf24', 'كبري المنشية');
  drawRect(134, 196, -26, 44, '#1b2c26', '#4ade80', 'الفيحاء / المستشفى');
  drawRect(190, 274, -34, 56, '#2b2318', '#f5b942', 'حي النصر م26');
  drawRect(246, 272, -2, 22, '#164e2e', '#4ade80', 'منزلك');
  drawRect(192, 268, -112, -30, '#27222d', '#60a5fa', 'سوق ستة الحاج يوسف');
  drawRect(182, 266, 50, 126, '#2d2419', '#e59f56', 'أم دوم / الهدى');

  // === TUTI & OMDURMAN ===
  drawRect(-110, -12, -158, -142,
    physics.bridgeUnlocked ? '#334155' : '#1b1718',
    physics.bridgeUnlocked ? '#fbbf24' : '#7f1d1d',
    'كبري توتي'
  );
  drawRect(-162, -108, -184, -116,
    physics.bridgeUnlocked ? '#1e2c22' : '#14181a',
    physics.bridgeUnlocked ? '#4ade80' : '#475569',
    physics.bridgeUnlocked ? 'جزيرة توتي' : 'توتي'
  );
  drawRect(-228, -160, -158, -142,
    physics.omdurmanUnlocked ? '#334155' : '#1b1718',
    physics.omdurmanUnlocked ? '#fbbf24' : '#7f1d1d',
    'كبري أم درمان'
  );
  drawRect(-286, -224, -186, -114,
    physics.omdurmanUnlocked ? '#38271b' : '#181414',
    physics.omdurmanUnlocked ? '#e59f56' : '#475569',
    physics.omdurmanUnlocked ? 'أم درمان القديمة' : 'أم درمان'
  );

  // Vehicles (Gold Squares)
  for (const v of vehicles) {
    const vx = toX(v.mesh.position.x), vy = toY(v.mesh.position.z);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(vx - 3, vy - 3, 6, 6);
  }

  // Monsters (Red Dots)
  for (const m of monsters) {
    if (m.dead) continue;
    const mx = toX(m.mesh.position.x), my = toY(m.mesh.position.z);
    ctx.fillStyle = (m.kind === 'boss' || m.kind === 'warden') ? '#ff2a55' : 'rgba(239, 68, 68, 0.8)';
    ctx.beginPath();
    ctx.arc(mx, my, (m.kind === 'boss' || m.kind === 'warden') ? 5.5 : 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Active Objective Pulse Ring
  if (objectivePos) {
    const ox = toX(objectivePos.x), oy = toY(objectivePos.z);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(ox, oy, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(ox, oy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Teammate Marker
  if (friendPos) {
    const fx = toX(friendPos.x), fy = toY(friendPos.z);
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(fx, fy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player Directional Arrow
  const px = toX(playerPos.x), py = toY(playerPos.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-playerYaw);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -7.5);
  ctx.lineTo(-5, 5.5);
  ctx.lineTo(5, 5.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

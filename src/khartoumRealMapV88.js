import * as THREE from 'three';
import { KHARTOUM_REAL_DATA_V88 } from './khartoumRealDataV88.js';
import { addGlowSprite } from './world.js';
import { makeArabicSignTexture } from './khartoumRealism.js';

// ==================== V89: REAL GREATER KHARTOUM 1:8 AAA LIVING CITY WORLD ====================
// - Deduplicated zero-overlap OSM streets with strict height layering + urban sidewalks + intersection pads
// - 6 Procedural Canvas Architectural Atlases (Glass Towers, Sudanese Shops+Balconies Apartments, Omdurman Houses, Roofs, Asphalt)
// - 3,781 tightly packed buildings with concrete roofs, parapet trim & rooftop water tanks (ZERO boxes in streets/bridges!)
// - 430 Boulevard Streetlights (glowing at night), 486 Trees, 64 Tea Lady Stalls & Bus Shelters, 6 Verified Fuel Stations
// - All 9 Real Nile Bridges + 20 Iconic Khartoum Landmarks + Spatial 420m Chunk Streaming!

function makeProceduralFacadeTextures() {
  const mkTex = (w, h, drawFn, repeatX = 1, repeatY = 1) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };

  // 1. Modern Khartoum Glass Tower (Al-Mugran / Downtown / Riyadh / Manshiya)
  const towerTex = mkTex(512, 512, (ctx, W, H) => {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1e3a5f');
    bg.addColorStop(0.5, '#2b5580');
    bg.addColorStop(1, '#1a2e45');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Concrete horizontal floor slabs & alucobond bands
    const floors = 10;
    const fh = H / floors;
    const cols = 8;
    const cw = W / cols;

    for (let r = 0; r < floors; r++) {
      const y = r * fh;
      // Floor spandrel panel
      ctx.fillStyle = r === 0 ? '#cbd5e1' : '#334155';
      ctx.fillRect(0, y, W, fh * 0.24);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(0, y, W, 2);

      for (let k = 0; k < cols; k++) {
        const x = k * cw;
        // Reflective glass pane with varied interior lighting
        const lit = ((r * 7 + k * 13) % 5 === 0);
        const g = ctx.createLinearGradient(x, y + fh * 0.24, x + cw, y + fh);
        if (r === floors - 1) {
          // Ground floor modern showroom glass
          g.addColorStop(0, '#0f172a');
          g.addColorStop(1, '#38bdf8');
        } else if (lit) {
          g.addColorStop(0, '#fef08a');
          g.addColorStop(1, '#ca8a04');
        } else {
          g.addColorStop(0, '#60a5fa');
          g.addColorStop(0.45, '#1d4ed8');
          g.addColorStop(1, '#0f172a');
        }
        ctx.fillStyle = g;
        ctx.fillRect(x + 4, y + fh * 0.25, cw - 8, fh * 0.71);
        // Subtle diagonal sky reflection glint
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.moveTo(x + 6, y + fh * 0.27);
        ctx.lineTo(x + cw * 0.55, y + fh * 0.27);
        ctx.lineTo(x + 6, y + fh * 0.72);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Ground floor commercial gold fascia banner
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, H - fh - 10, W, 14);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, H - fh - 10, W, 3);
  });

  // 2. Authentic Khartoum Commercial & Residential Apartment (Balconies + AC Units + Ground-Floor Shops!)
  const aptTex = mkTex(512, 512, (ctx, W, H) => {
    // Warm Khartoum sandstone / cream plaster wall
    ctx.fillStyle = '#e7d7bf';
    ctx.fillRect(0, 0, W, H);
    // Subtle plaster weathering grain
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(130,100,65,0.06)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect((i * 73) % W, (i * 139) % H, 28, 12);
    }

    const floors = 5;
    const fh = H / floors;
    const cols = 4;
    const cw = W / cols;

    // Top 4 residential floors: Balconies, windows, AC units!
    for (let r = 0; r < floors - 1; r++) {
      const y = r * fh;
      // Floor concrete ledge trim
      ctx.fillStyle = '#c5ae8d';
      ctx.fillRect(0, y, W, 8);
      ctx.fillStyle = '#a38967';
      ctx.fillRect(0, y + 8, W, 3);

      for (let k = 0; k < cols; k++) {
        const x = k * cw;
        const isBalcony = (k === 1 || k === 2);
        if (isBalcony) {
          // Recessed shaded balcony niche
          ctx.fillStyle = '#473d33';
          ctx.fillRect(x + 12, y + 18, cw - 24, fh - 26);
          // Balcony glass door
          ctx.fillStyle = ((r + k) % 3 === 0) ? '#f5c76b' : '#26384d';
          ctx.fillRect(x + 22, y + 24, cw - 44, fh - 40);
          // Balcony concrete parapet & metal railing bars
          ctx.fillStyle = '#dfd0b8';
          ctx.fillRect(x + 10, y + fh - 28, cw - 20, 20);
          ctx.fillStyle = '#334155';
          ctx.fillRect(x + 10, y + fh - 32, cw - 20, 4);
        } else {
          // Framed Sudanese window with shutters
          ctx.fillStyle = '#92795a';
          ctx.fillRect(x + 20, y + 22, cw - 40, fh * 0.48);
          ctx.fillStyle = ((r * 3 + k) % 4 === 0) ? '#fde68a' : '#1e293b';
          ctx.fillRect(x + 25, y + 27, cw - 50, fh * 0.38);
          // Window sill
          ctx.fillStyle = '#f5ede0';
          ctx.fillRect(x + 16, y + 22 + fh * 0.48, cw - 32, 5);
          // Split AC outdoor unit next to window!
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(x + cw - 26, y + 48, 16, 14);
          ctx.fillStyle = '#475569';
          ctx.beginPath(); ctx.arc(x + cw - 19, y + 55, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Ground Floor: Bustling Khartoum Shops Strip (دكاكين وبقالات ومطاعم!)
    const gy = (floors - 1) * fh;
    ctx.fillStyle = '#bfa686';
    ctx.fillRect(0, gy, W, fh);
    const shopCols = ['#0f766e', '#b91c1c', '#1d4ed8', '#b45309'];
    const shopNames = ['بقالة النيل', 'صيدلية', 'كافتيريا', 'سوبرماركت'];
    for (let k = 0; k < cols; k++) {
      const x = k * cw;
      // Colored Arabic Shop Signboard Header
      ctx.fillStyle = shopCols[k];
      ctx.fillRect(x + 6, gy + 6, cw - 12, 22);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 7, gy + 7, cw - 14, 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(shopNames[k], x + cw * 0.5, gy + 17);

      // Shop entrance / metal rolling shutter or warm lit glass display
      if (k % 2 === 0) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x + 10, gy + 32, cw - 20, fh - 34);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
        ctx.fillRect(x + 14, gy + 36, cw - 28, fh - 44);
      } else {
        // Metal corrugated shutter (باب صاج)
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x + 10, gy + 32, cw - 20, fh - 34);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        for (let sy = gy + 38; sy < H - 4; sy += 7) {
          ctx.fillRect(x + 10, sy, cw - 20, 2);
        }
      }
      // Concrete pillar between shops
      ctx.fillStyle = '#d6c4a8';
      ctx.fillRect(x, gy, 6, fh);
    }
  });

  // 3. Traditional Omdurman / Red-Brick & Ochre Sudanese Neighborhood House
  const omdTex = mkTex(512, 512, (ctx, W, H) => {
    ctx.fillStyle = '#c98e5b';
    ctx.fillRect(0, 0, W, H);
    // Red-brick & mud-plaster horizontal courses
    for (let y = 0; y < H; y += 16) {
      ctx.fillStyle = (y % 32 === 0) ? 'rgba(138, 62, 38, 0.14)' : 'rgba(255, 232, 200, 0.08)';
      ctx.fillRect(0, y, W, 14);
    }
    // Decorative white Sudanese upper cornice band
    ctx.fillStyle = '#f5eee2';
    ctx.fillRect(0, 0, W, 22);
    ctx.fillStyle = '#8b4528';
    for (let x = 8; x < W; x += 28) ctx.fillRect(x, 6, 14, 10);

    // Traditional shuttered windows (2 rows)
    const cols = 4;
    const cw = W / cols;
    [76, 230].forEach((wy) => {
      for (let k = 0; k < cols; k++) {
        const x = k * cw + 26;
        ctx.fillStyle = '#f8f2e8';
        ctx.fillRect(x - 5, wy - 5, cw - 42, 74);
        ctx.fillStyle = '#3b2416';
        ctx.fillRect(x, wy, cw - 52, 64);
        // Wooden cross bars
        ctx.fillStyle = '#7c4a2d';
        ctx.fillRect(x + (cw - 52) * 0.5 - 2, wy, 4, 64);
        ctx.fillRect(x, wy + 30, cw - 52, 4);
      }
    });

    // Ground-level courtyard wall + iconic Sudanese green/blue iron gate (باب حوش!)
    ctx.fillStyle = '#b47849';
    ctx.fillRect(0, 350, W, H - 350);
    ctx.fillStyle = '#e6d3b7';
    ctx.fillRect(0, 344, W, 8);
    // Iron Courtyard Gate in center
    ctx.fillStyle = '#14532d';
    ctx.fillRect(W * 0.34, 372, W * 0.32, H - 372);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.strokeRect(W * 0.35, 376, W * 0.30, H - 380);
    ctx.beginPath();
    ctx.moveTo(W * 0.50, 376);
    ctx.lineTo(W * 0.50, H);
    ctx.stroke();
  });

  // 4. Concrete Rooftop Texture (NEVER shows windows on roofs!)
  const roofTex = mkTex(256, 256, (ctx, W, H) => {
    ctx.fillStyle = '#9e9589';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#c8bfb2';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, W - 14, H - 14);
    ctx.fillStyle = 'rgba(60, 52, 44, 0.14)';
    ctx.fillRect(28, 28, W - 56, H - 56);
    // Rooftop stairwell hatch
    ctx.fillStyle = '#b8afa2';
    ctx.fillRect(W * 0.58, H * 0.22, 46, 36);
  });

  // 4b. Busy Sudanese Souq / Market Arcade Texture (Style 3: Open Ground Shops, Awnings & Arabic Signs!)
  const marketTex = mkTex(512, 512, (ctx, W, H) => {
    ctx.fillStyle = '#dfd1bc';
    ctx.fillRect(0, 0, W, H);
    // Upper commercial floors with classic Sudanese arched windows & AC units
    const cols = 4;
    const cw = W / cols;
    [34, 166].forEach((wy, row) => {
      ctx.fillStyle = '#c4b195';
      ctx.fillRect(0, wy - 14, W, 8);
      for (let k = 0; k < cols; k++) {
        const x = k * cw;
        // Arched window recess
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(x + cw * 0.5, wy + 28, 22, Math.PI, 0);
        ctx.lineTo(x + cw * 0.5 + 22, wy + 82);
        ctx.lineTo(x + cw * 0.5 - 22, wy + 82);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f5efe4';
        ctx.lineWidth = 4;
        ctx.stroke();
        // Split AC box
        if ((row + k) % 2 === 0) {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(x + cw - 24, wy + 44, 18, 16);
          ctx.fillStyle = '#475569';
          ctx.beginPath(); ctx.arc(x + cw - 15, wy + 52, 5, 0, Math.PI * 2); ctx.fill();
        }
      }
    });
    // Ground-floor continuous Sudanese Market Shop Arcade (دكاكين ومظلات ويفط السوق!)
    const gy = 296;
    ctx.fillStyle = '#cbb99e';
    ctx.fillRect(0, gy, W, H - gy);
    const sCols = ['#0e4d82', '#991b1b', '#065f46', '#b45309'];
    const sTxt  = ['إلكترونيات النيل', 'مطعم وكافتيريا', 'ملبوسات الخرطوم', 'صيدلية السوق'];
    const awnC  = ['#1d4ed8', '#dc2626', '#15803d', '#d97706'];
    for (let k = 0; k < cols; k++) {
      const x = k * cw;
      // Vibrant Arabic Shop Signboard
      ctx.fillStyle = sCols[k];
      ctx.fillRect(x + 4, gy + 6, cw - 8, 34);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 5, gy + 7, cw - 10, 32);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sTxt[k], x + cw * 0.5, gy + 23);
      // Striped Fabric Awning (مظلة دكان!)
      for (let s = 0; s < 6; s++) {
        ctx.fillStyle = s % 2 === 0 ? awnC[k] : '#f8fafc';
        ctx.fillRect(x + 4 + s * ((cw - 8) / 6), gy + 42, (cw - 8) / 6, 20);
      }
      // Open Lit Shop Front with Goods Display!
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 8, gy + 64, cw - 16, H - gy - 68);
      ctx.fillStyle = k % 2 === 0 ? 'rgba(253, 224, 71, 0.34)' : 'rgba(186, 230, 253, 0.28)';
      ctx.fillRect(x + 12, gy + 68, cw - 24, H - gy - 78);
      // Shelf lines inside shop
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let sy = gy + 94; sy < H - 16; sy += 26) ctx.fillRect(x + 16, sy, cw - 32, 4);
      // Arcade Column Pillar
      ctx.fillStyle = '#efe5d6';
      ctx.fillRect(x, gy, 7, H - gy);
    }
  });

  // 4c. Kafouri / Riyadh / Bahri White-Walled Sudanese Courtyard Villa (Style 4!)
  const villaTex = mkTex(512, 512, (ctx, W, H) => {
    // Upper villa in warm cream & Shambat red-brick accents
    ctx.fillStyle = '#f2ece1';
    ctx.fillRect(0, 0, W, 310);
    ctx.fillStyle = '#a34d39';
    ctx.fillRect(0, 0, W, 24);
    ctx.fillRect(0, 152, W, 12);
    // Arched villa windows & balcony
    for (let k = 0; k < 4; k++) {
      const x = k * 128 + 26;
      ctx.fillStyle = '#2b3d52';
      ctx.beginPath();
      ctx.arc(x + 38, 72, 24, Math.PI, 0);
      ctx.lineTo(x + 62, 134);
      ctx.lineTo(x + 14, 134);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d6c5ae';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = k === 1 || k === 2 ? '#fef08a' : '#26384d';
      ctx.fillRect(x + 14, 190, 48, 86);
      ctx.strokeStyle = '#a34d39';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 14, 190, 48, 86);
    }
    // Iconic White Sudanese Compound Perimeter Wall (سور حوش أبيض وبوابة خضراء!)
    ctx.fillStyle = '#f8f5ef';
    ctx.fillRect(0, 310, W, H - 310);
    ctx.fillStyle = '#cbbca5';
    ctx.fillRect(0, 304, W, 10);
    // Wall pillars
    for (let x = 0; x < W; x += 128) {
      ctx.fillStyle = '#e5dccb';
      ctx.fillRect(x, 304, 14, H - 304);
    }
    // Ornate Green & Gold Iron Villa Gate
    ctx.fillStyle = '#14532d';
    ctx.fillRect(W * 0.30, 342, W * 0.40, H - 342);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    ctx.strokeRect(W * 0.31, 346, W * 0.38, H - 350);
    ctx.beginPath(); ctx.moveTo(W * 0.50, 346); ctx.lineTo(W * 0.50, H); ctx.stroke();
  });

  // 4d. Arched Colonnade Atlases for Landmarks (Palace White, UofK Shambat Red Brick, Central Station Yellow Sandstone!)
  const makeArchTex = (wallCol, trimCol, recessCol) => mkTex(512, 256, (ctx, W, H) => {
    ctx.fillStyle = wallCol;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = trimCol;
    ctx.fillRect(0, 0, W, 18);
    ctx.fillRect(0, H * 0.48, W, 12);
    const n = 6, cw = W / n;
    [34, 146].forEach((ay) => {
      for (let k = 0; k < n; k++) {
        const cx = k * cw + cw * 0.5;
        ctx.fillStyle = recessCol;
        ctx.beginPath();
        ctx.arc(cx, ay + 24, cw * 0.31, Math.PI, 0);
        ctx.lineTo(cx + cw * 0.31, ay + 84);
        ctx.lineTo(cx - cw * 0.31, ay + 84);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = trimCol;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    });
  });
  const whiteArchTex  = makeArchTex('#f4efe6', '#d4c3a3', '#2d3748');
  const redArchTex    = makeArchTex('#9c4432', '#e8d7be', '#291c18');
  const yellowArchTex = makeArchTex('#d9b675', '#f6ead2', '#3d2e1e');

  // 5. V93 Dusty Matte Khartoum Asphalt Texture (Weathered Grey + Warm Sandy Shoulder Dust!)
  const asphaltTex = mkTex(256, 256, (ctx, W, H) => {
    ctx.fillStyle = '#4c4d4f';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 800; i++) {
      const gx = (i * 97) % W;
      const gy = (i * 53) % H;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(225, 208, 180, 0.08)' : (i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)');
      ctx.fillRect(gx, gy, 3, 3);
    }
    // Tire wear tracks
    ctx.fillStyle = 'rgba(25, 27, 30, 0.16)';
    ctx.fillRect(W * 0.17, 0, W * 0.18, H);
    ctx.fillRect(W * 0.65, 0, W * 0.18, H);
    // Warm Khartoum sand dust gradient along both outer shoulders!
    const dustL = ctx.createLinearGradient(0, 0, 22, 0);
    dustL.addColorStop(0, 'rgba(196, 168, 128, 0.55)');
    dustL.addColorStop(1, 'rgba(196, 168, 128, 0)');
    ctx.fillStyle = dustL;
    ctx.fillRect(0, 0, 22, H);
    const dustR = ctx.createLinearGradient(W, 0, W - 22, 0);
    dustR.addColorStop(0, 'rgba(196, 168, 128, 0.55)');
    dustR.addColorStop(1, 'rgba(196, 168, 128, 0)');
    ctx.fillStyle = dustR;
    ctx.fillRect(W - 22, 0, 22, H);
    // Weathered white shoulder line
    ctx.fillStyle = 'rgba(241, 245, 249, 0.45)';
    ctx.fillRect(10, 0, 3, H);
    ctx.fillRect(W - 13, 0, 3, H);
  });

  // 6. V93 Iconic Sudanese Sidewalk + Alternating BLACK-AND-WHITE Painted Curbs (بردورات أبيض وأسود!)
  const sidewalkTex = mkTex(256, 256, (ctx, W, H) => {
    ctx.fillStyle = '#c9bca6';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(84, 72, 58, 0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= W; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(W, i); ctx.stroke();
    }
    // Bold Black-and-White Painted Sudanese Curb Stripes along both sidewalk edges!
    const stripeH = 32;
    for (let y = 0; y < H; y += stripeH) {
      const col = ((y / stripeH) % 2 === 0) ? '#f8fafc' : '#1e293b';
      ctx.fillStyle = col;
      ctx.fillRect(0, y, 22, stripeH);
      ctx.fillRect(W - 22, y, 22, stripeH);
      // Inner curb border line
      ctx.fillRect(W * 0.14, y, 10, stripeH);
      ctx.fillRect(W * 0.86 - 10, y, 10, stripeH);
    }
  });

  // 7. V93 Black-and-White Striped Sudanese Median Divider Texture (جزيرة وسطية مخططة أبيض وأسود!)
  const medianTex = mkTex(64, 256, (ctx, W, H) => {
    const sh = 32;
    for (let y = 0; y < H; y += sh) {
      ctx.fillStyle = ((y / sh) % 2 === 0) ? '#f8fafc' : '#18181b';
      ctx.fillRect(0, y, W, sh);
    }
    ctx.fillStyle = '#b9ad99';
    ctx.fillRect(14, 0, W - 28, H);
  });

  return {
    towerTex, aptTex, omdTex, marketTex, villaTex,
    whiteArchTex, redArchTex, yellowArchTex,
    roofTex, asphaltTex, sidewalkTex, medianTex
  };
}

function buildRibbonGeometry(segments, yLevel, widthFn) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vBase = 0;

  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const dx = s.bx - s.ax;
    const dz = s.bz - s.az;
    const len = Math.hypot(dx, dz);
    if (len < 0.25) continue;
    const ux = dx / len;
    const uz = dz / len;
    const nx = -uz;
    const nz = ux;
    const hw = widthFn(s) * 0.5;
    // Slight cap extension seals bends seamlessly
    const ext = Math.min(hw * 0.38, 2.8);
    const ax = s.ax - ux * ext;
    const az = s.az - uz * ext;
    const bx = s.bx + ux * ext;
    const bz = s.bz + uz * ext;
    const vLen = (len + ext * 2) * 0.085;

    positions.push(
      ax - nx * hw, yLevel, az - nz * hw,
      ax + nx * hw, yLevel, az + nz * hw,
      bx + nx * hw, yLevel, bz + nz * hw,
      bx - nx * hw, yLevel, bz - nz * hw
    );
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    uvs.push(0, 0, 1, 0, 1, vLen, 0, vLen);
    indices.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
    vBase += 4;
  }

  if (vBase === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function buildDashesGeometry(segments, yLevel, isYellowDouble = false) {
  const positions = [];
  const normals = [];
  const indices = [];
  let vBase = 0;

  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const dx = s.bx - s.ax;
    const dz = s.bz - s.az;
    const len = Math.hypot(dx, dz);
    if (len < 8) continue;
    const ux = dx / len;
    const uz = dz / len;
    const nx = -uz;
    const nz = ux;
    if (isYellowDouble) {
      // Continuous double-yellow center divider on Trunk Highways!
      [-0.26, 0.26].forEach((off) => {
        const hw = 0.12;
        const x0 = s.ax + nx * off, z0 = s.az + nz * off;
        const x1 = s.bx + nx * off, z1 = s.bz + nz * off;
        positions.push(
          x0 - nx * hw, yLevel, z0 - nz * hw,
          x0 + nx * hw, yLevel, z0 + nz * hw,
          x1 + nx * hw, yLevel, z1 + nz * hw,
          x1 - nx * hw, yLevel, z1 - nz * hw
        );
        normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
        indices.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
        vBase += 4;
      });
    } else {
      // Crisp white dashed centerline on Primary & Secondary streets
      const hw = 0.15;
      for (let d = 2.5; d + 4.0 < len; d += 10.5) {
        const x0 = s.ax + ux * d, z0 = s.az + uz * d;
        const x1 = s.ax + ux * (d + 4.0), z1 = s.az + uz * (d + 4.0);
        positions.push(
          x0 - nx * hw, yLevel, z0 - nz * hw,
          x0 + nx * hw, yLevel, z0 + nz * hw,
          x1 + nx * hw, yLevel, z1 + nz * hw,
          x1 - nx * hw, yLevel, z1 - nz * hw
        );
        normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
        indices.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
        vBase += 4;
      }
    }
  }

  if (vBase === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

function makeMissionBeacon(scene, x, z, colorHex, glowTex, label, type) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.35, 1.2, 12),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  ped.position.y = 0.6;
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), new THREE.MeshBasicMaterial({ color: colorHex }));
  orb.position.y = 2.05;
  const orbGlow = addGlowSprite(g, glowTex, 4.2, 0, 2.05, 0);
  g.add(ped, orb);
  g.userData.noMerge = true;
  g.userData.neverCull = true;
  scene.add(g);
  return { type, label, pos: new THREE.Vector3(x, 1.2, z), mesh: g, orb, orbGlow, collected: false };
}

function makeSkyBeam(scene, x, z, colorHex) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 2.6, 180, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
  );
  m.position.set(x, 90, z);
  m.visible = false;
  m.userData.noMerge = true;
  m.userData.neverCull = true;
  scene.add(m);
  return m;
}

export function buildRealKhartoumWorldV88(scene, physics, tex, isLightGpu = false) {
  const D = KHARTOUM_REAL_DATA_V88;
  const root = new THREE.Group();
  root.name = 'RealKhartoumWorldV89';
  root.userData.noMerge = true;
  root.userData.neverCull = true;
  scene.add(root);

  if (physics && typeof physics.enableRealKhartoumMode === 'function') {
    physics.enableRealKhartoumMode({
      bounds: D.bounds,
      rivers: D.rivers,
      bridges: D.bridges,
      districts: D.districts
    });
  }

  // Generate Rich Khartoum Procedural Architectural Atlases
  const pTex = makeProceduralFacadeTextures();

  // ==================== STRICT LAYERED ANTI-Z-FIGHTING MATERIALS ====================
  if (tex.sandGround) {
    tex.sandGround.wrapS = THREE.RepeatWrapping;
    tex.sandGround.wrapT = THREE.RepeatWrapping;
    tex.sandGround.repeat.set(95, 95);
  }
  const terrainMat = new THREE.MeshLambertMaterial({
    map: tex.sandGround, color: 0xcbb28b, polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 6
  });
  const urbanPlazaMat = new THREE.MeshLambertMaterial({
    color: 0xb8aa94, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
  });
  const medianMat = new THREE.MeshLambertMaterial({
    map: pTex.medianTex, color: 0xf8fafc, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10
  });
  const bankMat = new THREE.MeshLambertMaterial({
    color: 0xb19266, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4
  });
  const waterMat = new THREE.MeshLambertMaterial({
    color: 0x0e598c, emissive: 0x072b47, emissiveIntensity: 0.22, polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 3
  });
  const tutiGreenMat = new THREE.MeshLambertMaterial({
    color: 0x2c6e31, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
  });
  const sidewalkMat = new THREE.MeshLambertMaterial({
    map: pTex.sidewalkTex, color: 0xd6cab7, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
  });
  // V90: Strictly layered, seamless mobile-safe asphalt materials (16-bit depth buffer proof!)
  const roadMatSec = new THREE.MeshLambertMaterial({
    map: pTex.asphaltTex, color: 0xc6cdd6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  const roadMatPri = new THREE.MeshLambertMaterial({
    map: pTex.asphaltTex, color: 0xd4dae2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
  });
  const roadMatTrk = new THREE.MeshLambertMaterial({
    map: pTex.asphaltTex, color: 0xe2e7ee, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6
  });
  const roadCapSecMat = new THREE.MeshLambertMaterial({ color: 0x2a3038, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const roadCapPriMat = new THREE.MeshLambertMaterial({ color: 0x2e343d, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const roadCapTrkMat = new THREE.MeshLambertMaterial({ color: 0x323942, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  const bridgeDeckMat = new THREE.MeshLambertMaterial({
    map: pTex.asphaltTex, color: 0xe8edf3, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8
  });
  const whiteDashMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -12
  });
  const yellowLineMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -12
  });

  // Multi-Face Building Materials ([+X, -X, +Y roof, -Y, +Z, -Z]) -> 5 Authentic Khartoum Architectural Styles!
  const roofMat       = new THREE.MeshLambertMaterial({ map: pTex.roofTex, color: 0xd2c9bc });
  const towerSideMat  = new THREE.MeshLambertMaterial({ map: pTex.towerTex, color: 0xf4f7fa });
  const aptSideMat    = new THREE.MeshLambertMaterial({ map: pTex.aptTex, color: 0xfaf2e4 });
  const omdSideMat    = new THREE.MeshLambertMaterial({ map: pTex.omdTex, color: 0xf5e8d6 });
  const marketSideMat = new THREE.MeshLambertMaterial({ map: pTex.marketTex, color: 0xfaf2e6 });
  const villaSideMat  = new THREE.MeshLambertMaterial({ map: pTex.villaTex, color: 0xfcf9f2 });
  const towerMats  = [towerSideMat,  towerSideMat,  roofMat, roofMat, towerSideMat,  towerSideMat];
  const aptMats    = [aptSideMat,    aptSideMat,    roofMat, roofMat, aptSideMat,    aptSideMat];
  const omdMats    = [omdSideMat,    omdSideMat,    roofMat, roofMat, omdSideMat,    omdSideMat];
  const marketMats = [marketSideMat, marketSideMat, roofMat, roofMat, marketSideMat, marketSideMat];
  const villaMats  = [villaSideMat,  villaSideMat,  roofMat, roofMat, villaSideMat,  villaSideMat];

  // Authentic Sudanese Arched Colonnade Materials for Landmarks
  const whiteArchMat  = new THREE.MeshLambertMaterial({ map: pTex.whiteArchTex, color: 0xfdfbf7 });
  const redArchMat    = new THREE.MeshLambertMaterial({ map: pTex.redArchTex, color: 0xf6ece4 });
  const yellowArchMat = new THREE.MeshLambertMaterial({ map: pTex.yellowArchTex, color: 0xfcf5e6 });
  const oliveDomeMat  = new THREE.MeshLambertMaterial({ color: 0x2d6a4f });
  const floodLitMat   = new THREE.MeshBasicMaterial({ color: 0xfffbeb });

  // Detail & Landmark Materials
  const whiteMat      = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xfaf7f0 });
  const creamMat      = new THREE.MeshLambertMaterial({ map: tex.housePlaster, color: 0xf0e4d0 });
  const brickMat      = new THREE.MeshLambertMaterial({ color: 0xa24634 });
  const steelMat      = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const darkMetalMat  = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const goldMat       = new THREE.MeshLambertMaterial({ color: 0xeab308 });
  const blueTrimMat   = new THREE.MeshLambertMaterial({ color: 0x0e4d82 });
  const greenDomeMat  = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const redStandMat   = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const blueStandMat  = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const silverDomeMat = new THREE.MeshLambertMaterial({ color: 0xdbeafe });
  const tankBlueMat   = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
  const lampBulbMat   = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const trunkMat      = new THREE.MeshLambertMaterial({ color: 0x5c3e26 });
  const leafMat       = new THREE.MeshLambertMaterial({ color: 0x1e6928 });
  const umbrellaMat   = new THREE.MeshLambertMaterial({ color: 0xdc2626 });

  const addSignboard = (parent, x, y, z, w, h, title, sub, bg, border, rotY = 0) => {
    const t = makeArabicSignTexture(title, sub, { bg, border, w: 512, h: 128 });
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    parent.add(m);
    return m;
  };

  // ==================== 1. GLOBAL KHARTOUM LANDMASS GROUND ====================
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4600, 4800, 16, 16), terrainMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(130, -0.36, 200);
  root.add(ground);

  // V93: Continuous Urban Paving Plazas under Dense Khartoum/Bahri/Omdurman Cores (kills desert sand gaps between alleys!)
  [
    [-90, -110, 320, 260],  // Souq Al-Arabi & Downtown Khartoum
    [158, -151, 220, 190],  // University of Khartoum
    [ -4, -736, 300, 260],  // Bahri Center & Central Station Market
    [-641, -735, 300, 270], // Old Omdurman Souq & Mahdi Dome
    [107,  654, 240, 200],  // Land Port & Sahafa
    [508,  452, 240, 200],  // Riyadh & Afra Mall
  ].forEach(([px, pz, pw, pd]) => {
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), urbanPlazaMat);
    pm.rotation.x = -Math.PI / 2;
    pm.position.set(px, -0.25, pz);
    root.add(pm);
  });

  // ==================== 2. REAL CURVED BLUE NILE, WHITE NILE, MAIN NILE & TUTI ISLAND ====================
  const waterMeshes = [];
  const riverSegs = [];
  for (let i = 0; i < D.rivers.length; i++) {
    const rv = D.rivers[i];
    const pts = rv.p;
    for (let j = 0; j + 3 < pts.length; j += 2) {
      riverSegs.push({ ax: pts[j], az: pts[j + 1], bx: pts[j + 2], bz: pts[j + 3], w: rv.w });
    }
  }
  const bankGeo = buildRibbonGeometry(riverSegs, -0.28, (s) => s.w + 16);
  if (bankGeo) root.add(new THREE.Mesh(bankGeo, bankMat));
  const waterGeo = buildRibbonGeometry(riverSegs, -0.22, (s) => s.w);
  if (waterGeo) {
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    root.add(waterMesh);
    waterMeshes.push(waterMesh);
  }

  if (D.tuti && D.tuti.length >= 6) {
    const shape = new THREE.Shape();
    shape.moveTo(D.tuti[0], -D.tuti[1]);
    for (let i = 2; i + 1 < D.tuti.length; i += 2) shape.lineTo(D.tuti[i], -D.tuti[i + 1]);
    shape.closePath();
    const tGeo = new THREE.ShapeGeometry(shape);
    tGeo.rotateX(-Math.PI / 2);
    const tutiMesh = new THREE.Mesh(tGeo, tutiGreenMat);
    tutiMesh.position.y = -0.14;
    root.add(tutiMesh);
  }

  // ==================== 3. SPATIAL CHUNK STREAMING ENGINE (420m x 420m CELLS) ====================
  const CHUNK_SIZE = 420;
  const chunkMap = new Map();
  const getChunkBucket = (x, z) => {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const key = `${cx},${cz}`;
    let b = chunkMap.get(key);
    if (!b) {
      b = {
        key,
        cx: (cx + 0.5) * CHUNK_SIZE,
        cz: (cz + 0.5) * CHUNK_SIZE,
        roadsSec: [],
        roadsPri: [],
        roadsTrk: [],
        jSec: [],
        jPri: [],
        jTrk: [],
        b0: [],
        b1: [],
        b2: [],
        b3: [],
        b4: [],
        parked: [],
        neemTrees: [],
        palmTrees: [],
        lamps: [],
        stalls: [],
        group: new THREE.Group()
      };
      b.group.userData.noMerge = true;
      b.group.userData.neverCull = true;
      chunkMap.set(key, b);
    }
    return b;
  };

  // V90 SINGLE SOURCE OF TRUTH: Partition ALL 812 Unified Graph Edges & 744 Junction Discs!
  const gN = D.graphNodes;
  const gE = D.graphEdges;
  const nodeMaxTier = new Uint8Array(Math.floor(gN.length / 2));
  const nodeOnBridge = new Uint8Array(Math.floor(gN.length / 2));
  for (let i = 0; i + 3 < gE.length; i += 4) {
    const a = gE[i], b = gE[i + 1], tier = gE[i + 2], isBridge = gE[i + 3];
    if (tier > nodeMaxTier[a]) nodeMaxTier[a] = tier;
    if (tier > nodeMaxTier[b]) nodeMaxTier[b] = tier;
    if (isBridge === 1) { nodeOnBridge[a] = 1; nodeOnBridge[b] = 1; }
    const ax = gN[a * 2], az = gN[a * 2 + 1], bx = gN[b * 2], bz = gN[b * 2 + 1];
    const bucket = getChunkBucket((ax + bx) * 0.5, (az + bz) * 0.5);
    const seg = { ax, az, bx, bz, tier, isBridge };
    if (tier === 3) bucket.roadsTrk.push(seg);
    else if (tier === 2) bucket.roadsPri.push(seg);
    else bucket.roadsSec.push(seg);
  }
  for (let u = 0; u < nodeMaxTier.length; u++) {
    const t = nodeMaxTier[u];
    if (!t || nodeOnBridge[u]) continue;
    const ux = gN[u * 2], uz = gN[u * 2 + 1];
    const bucket = getChunkBucket(ux, uz);
    if (t === 3) bucket.jTrk.push([ux, uz]);
    else if (t === 2) bucket.jPri.push([ux, uz]);
    else bucket.jSec.push([ux, uz]);
  }

  // Partition ALL 3,781 dense Khartoum buildings + register physics colliders
  const B = D.buildings;
  for (let i = 0; i + 6 < B.length; i += 7) {
    const bx = B[i], bz = B[i + 1], rot = B[i + 2] * 0.01;
    const bw = B[i + 3], bh = B[i + 4], bd = B[i + 5], style = B[i + 6];
    const bucket = getChunkBucket(bx, bz);
    const rec = [bx, bz, rot, bw, bh, bd];
    if (style === 0) bucket.b0.push(rec);
    else if (style === 1) bucket.b1.push(rec);
    else if (style === 2) bucket.b2.push(rec);
    else if (style === 3) bucket.b3.push(rec);
    else bucket.b4.push(rec);

    const cosA = Math.abs(Math.cos(rot));
    const sinA = Math.abs(Math.sin(rot));
    physics.addBox(bx, bz, (bw * cosA + bd * sinA) * 0.86, (bw * sinA + bd * cosA) * 0.86);
  }

  // V92: Partition organized Boulevard Neem Shade Trees (kind=0) & Nile/Tuti Date Palms (kind=1)
  const T = D.trees || [];
  for (let i = 0; i + 3 < T.length; i += 4) {
    const b = getChunkBucket(T[i], T[i + 1]);
    if (T[i + 3] === 1) b.palmTrees.push([T[i], T[i + 1], T[i + 2] * 0.1]);
    else b.neemTrees.push([T[i], T[i + 1], T[i + 2] * 0.1]);
  }
  const L = D.lamps || [];
  for (let i = 0; i + 2 < L.length; i += 3) {
    getChunkBucket(L[i], L[i + 1]).lamps.push([L[i], L[i + 1], L[i + 2] * 0.01]);
  }
  const S = D.stalls || [];
  for (let i = 0; i + 3 < S.length; i += 4) {
    getChunkBucket(S[i], S[i + 1]).stalls.push([S[i], S[i + 1], S[i + 2] * 0.01, S[i + 3]]);
  }
  const PK = D.parkedCars || [];
  for (let i = 0; i + 3 < PK.length; i += 4) {
    getChunkBucket(PK[i], PK[i + 1]).parked.push([PK[i], PK[i + 1], PK[i + 2] * 0.01, PK[i + 3]]);
  }

  // Shared GPU-instanced geometries
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const tankGeo = new THREE.CylinderGeometry(0.75, 0.75, 1.45, 7);
  // V92 Realistic Organized Sudanese Trees (Compact crowns — NEVER overhang asphalt!)
  const planterGeo   = new THREE.CylinderGeometry(0.85, 0.95, 0.28, 8);
  const neemTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 3.2, 6);
  const neemCrownGeo = new THREE.DodecahedronGeometry(1.85, 1);
  const palmTrunkGeo = new THREE.CylinderGeometry(0.18, 0.30, 6.2, 6);
  const palmLeafGeo  = new THREE.ConeGeometry(2.05, 1.55, 7);
  const poleGeo = new THREE.CylinderGeometry(0.14, 0.2, 7.2, 6);
  const bulbGeo = new THREE.SphereGeometry(0.36, 6, 5);
  const discGeo = new THREE.CircleGeometry(1, 12);
  discGeo.rotateX(-Math.PI / 2);
  const dummy = new THREE.Object3D();
  const addJunctionDiscs = (group, coords, radius, yLevel, mat) => {
    if (!coords.length) return;
    const inst = new THREE.InstancedMesh(discGeo, mat, coords.length);
    for (let i = 0; i < coords.length; i++) {
      dummy.position.set(coords[i][0], yLevel, coords[i][1]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(radius, 1, radius);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  };

  const lampBulbMeshes = [];
  const buildInstancedBuildingsWithRoofs = (group, list, mats, addTanks = true) => {
    if (!list.length) return;
    const inst = new THREE.InstancedMesh(unitBoxGeo, mats, list.length);
    for (let i = 0; i < list.length; i++) {
      const [bx, bz, rot, bw, bh, bd] = list[i];
      dummy.position.set(bx, bh * 0.5, bz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(bw, bh, bd);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);

    // Authentic Sudanese Rooftop Blue Water Tanks (خزانات موية على الأسطح!)
    if (addTanks) {
      const tankCount = Math.ceil(list.length * 0.5);
      const tInst = new THREE.InstancedMesh(tankGeo, tankBlueMat, tankCount);
      let ti = 0;
      for (let i = 0; i < list.length && ti < tankCount; i += 2) {
        const [bx, bz, rot, bw, bh, bd] = list[i];
        const off = Math.min(bw, bd) * 0.22;
        dummy.position.set(bx + Math.cos(rot) * off, bh + 0.72, bz - Math.sin(rot) * off);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tInst.setMatrixAt(ti++, dummy.matrix);
      }
      tInst.instanceMatrix.needsUpdate = true;
      group.add(tInst);
    }
  };

  const chunks = [];
  for (const b of chunkMap.values()) {
    // 1. Continuous Sidewalk Curbs well below road asphalt (y = -0.02 -> ZERO Z-fighting!)
    const nonBridgeRoads = b.roadsTrk.concat(b.roadsPri, b.roadsSec).filter((s) => s.isBridge === 0);
    if (nonBridgeRoads.length) {
      const swGeo = buildRibbonGeometry(nonBridgeRoads, -0.02, (s) => (s.tier === 3 ? 20.0 : s.tier === 2 ? 17.0 : 14.0));
      if (swGeo) b.group.add(new THREE.Mesh(swGeo, sidewalkMat));
    }

    // 2. Strictly Layered Continuous Zero-Cut Roads + Seamless Circular Junction Discs!
    if (b.roadsSec.length) {
      const gSec = buildRibbonGeometry(b.roadsSec, 0.05, () => 10.0);
      if (gSec) b.group.add(new THREE.Mesh(gSec, roadMatSec));
      const dSec = buildDashesGeometry(b.roadsSec, 0.072, false);
      if (dSec) b.group.add(new THREE.Mesh(dSec, whiteDashMat));
    }
    addJunctionDiscs(b.group, b.jSec, 5.05, 0.048, roadCapSecMat);

    if (b.roadsPri.length) {
      const gPri = buildRibbonGeometry(b.roadsPri, 0.08, () => 12.6);
      if (gPri) b.group.add(new THREE.Mesh(gPri, roadMatPri));
      const dPri = buildDashesGeometry(b.roadsPri, 0.102, false);
      if (dPri) b.group.add(new THREE.Mesh(dPri, whiteDashMat));
    }
    addJunctionDiscs(b.group, b.jPri, 6.35, 0.078, roadCapPriMat);

    if (b.roadsTrk.length) {
      const gTrk = buildRibbonGeometry(b.roadsTrk, 0.11, () => 15.2);
      if (gTrk) b.group.add(new THREE.Mesh(gTrk, roadMatTrk));
      // V93: Iconic Sudanese Black-and-White Painted Median Strip along Trunk Boulevards!
      const mTrk = buildRibbonGeometry(b.roadsTrk.filter((s) => s.isBridge === 0), 0.138, () => 1.05);
      if (mTrk) b.group.add(new THREE.Mesh(mTrk, medianMat));
    }
    addJunctionDiscs(b.group, b.jTrk, 7.65, 0.108, roadCapTrkMat);

    // 3. Detailed Multi-Face Instanced Buildings (All 5 Sudanese Architectural Styles!) + Rooftop Water Tanks
    buildInstancedBuildingsWithRoofs(b.group, b.b0, towerMats, false);
    buildInstancedBuildingsWithRoofs(b.group, b.b1, aptMats, true);
    buildInstancedBuildingsWithRoofs(b.group, b.b2, omdMats, true);
    buildInstancedBuildingsWithRoofs(b.group, b.b3, marketMats, true);
    buildInstancedBuildingsWithRoofs(b.group, b.b4, villaMats, true);

    // 3b. V93 Instanced Parked Market Cars along Bustling Souq Curbs (2 draw calls total!)
    if (b.parked.length) {
      const pkBody = new THREE.InstancedMesh(unitBoxGeo, whiteMat, b.parked.length);
      const pkCab  = new THREE.InstancedMesh(unitBoxGeo, darkMetalMat, b.parked.length);
      for (let i = 0; i < b.parked.length; i++) {
        const [px, pz, prot, pkind] = b.parked[i];
        const isRak = pkind === 3;
        const cw = isRak ? 1.35 : 1.82;
        const cl = isRak ? 2.3 : (pkind === 1 ? 4.6 : 4.1);
        const ch = isRak ? 1.15 : 0.78;
        dummy.position.set(px, ch * 0.5 + 0.18, pz);
        dummy.rotation.set(0, prot, 0);
        dummy.scale.set(cw, ch, cl);
        dummy.updateMatrix();
        pkBody.setMatrixAt(i, dummy.matrix);
        dummy.position.set(px, ch + 0.44, pz);
        dummy.scale.set(cw * 0.88, 0.56, cl * 0.56);
        dummy.updateMatrix();
        pkCab.setMatrixAt(i, dummy.matrix);
      }
      pkBody.instanceMatrix.needsUpdate = true;
      pkCab.instanceMatrix.needsUpdate = true;
      b.group.add(pkBody, pkCab);
    }

    // 4. Instanced Boulevard Streetlights (أعمدة إنارة)
    if (b.lamps.length) {
      const pInst = new THREE.InstancedMesh(poleGeo, darkMetalMat, b.lamps.length);
      const bInst = new THREE.InstancedMesh(bulbGeo, lampBulbMat, b.lamps.length);
      for (let i = 0; i < b.lamps.length; i++) {
        const [lx, lz] = b.lamps[i];
        dummy.position.set(lx, 3.6, lz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        pInst.setMatrixAt(i, dummy.matrix);
        dummy.position.set(lx, 7.25, lz); dummy.updateMatrix();
        bInst.setMatrixAt(i, dummy.matrix);
      }
      pInst.instanceMatrix.needsUpdate = true;
      bInst.instanceMatrix.needsUpdate = true;
      b.group.add(pInst, bInst);
      lampBulbMeshes.push(bInst);
    }

    // 5A. Organized Boulevard Neem Shade Trees (with sidewalk planter base!)
    if (b.neemTrees.length) {
      const plInst = new THREE.InstancedMesh(planterGeo, sidewalkMat, b.neemTrees.length);
      const trInst = new THREE.InstancedMesh(neemTrunkGeo, trunkMat, b.neemTrees.length);
      const crInst = new THREE.InstancedMesh(neemCrownGeo, leafMat, b.neemTrees.length);
      for (let i = 0; i < b.neemTrees.length; i++) {
        const [tx, tz, sc] = b.neemTrees[i];
        dummy.position.set(tx, 0.14, tz); dummy.rotation.set(0, 0, 0); dummy.scale.set(sc, 1, sc); dummy.updateMatrix();
        plInst.setMatrixAt(i, dummy.matrix);
        dummy.position.set(tx, 1.6 * sc, tz); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
        trInst.setMatrixAt(i, dummy.matrix);
        dummy.position.set(tx, 4.15 * sc, tz); dummy.rotation.set(0, i * 0.9, 0); dummy.scale.set(sc * 1.05, sc * 0.85, sc * 1.05); dummy.updateMatrix();
        crInst.setMatrixAt(i, dummy.matrix);
      }
      plInst.instanceMatrix.needsUpdate = true;
      trInst.instanceMatrix.needsUpdate = true;
      crInst.instanceMatrix.needsUpdate = true;
      b.group.add(plInst, trInst, crInst);
    }

    // 5B. Organized Nile Corniche & Tuti Island Date Palms (double frond crown!)
    if (b.palmTrees.length) {
      const trInst = new THREE.InstancedMesh(palmTrunkGeo, trunkMat, b.palmTrees.length);
      const lf1Inst = new THREE.InstancedMesh(palmLeafGeo, leafMat, b.palmTrees.length);
      const lf2Inst = new THREE.InstancedMesh(palmLeafGeo, tutiGreenMat, b.palmTrees.length);
      for (let i = 0; i < b.palmTrees.length; i++) {
        const [tx, tz, sc] = b.palmTrees[i];
        dummy.position.set(tx, 3.1 * sc, tz); dummy.rotation.set(0, 0, 0); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
        trInst.setMatrixAt(i, dummy.matrix);
        dummy.position.set(tx, 6.2 * sc, tz); dummy.rotation.set(Math.PI, i * 0.5, 0); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
        lf1Inst.setMatrixAt(i, dummy.matrix);
        dummy.position.set(tx, 6.85 * sc, tz); dummy.rotation.set(0, i * 0.5 + 0.45, 0); dummy.scale.set(sc * 0.72, sc * 0.8, sc * 0.72); dummy.updateMatrix();
        lf2Inst.setMatrixAt(i, dummy.matrix);
      }
      trInst.instanceMatrix.needsUpdate = true;
      lf1Inst.instanceMatrix.needsUpdate = true;
      lf2Inst.instanceMatrix.needsUpdate = true;
      b.group.add(trInst, lf1Inst, lf2Inst);
    }

    // 6. Authentic Sudanese Sidewalk Tea Lady Stalls (ستات شاي) & Bus Shelters (مواقف مواصلات)
    for (let i = 0; i < b.stalls.length; i++) {
      const [sx, sz, srot, kind] = b.stalls[i];
      const sg = new THREE.Group();
      sg.position.set(sx, 0, sz);
      sg.rotation.y = srot;
      if (kind === 0) {
        // Tea Lady Stall (ست شاي): Shade umbrella + table + 3 red plastic stools!
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 5), steelMat); pole.position.y = 1.25;
        const umb = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.65, 7), umbrellaMat); umb.position.y = 2.55;
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.7), creamMat); tbl.position.set(0.35, 0.38, 0);
        const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.42), redStandMat); s1.position.set(-0.6, 0.22, 0.55);
        const s2 = s1.clone(); s2.position.set(-0.6, 0.22, -0.55);
        sg.add(pole, umb, tbl, s1, s2);
      } else {
        // Sudanese Bus Stop Shelter (موقف مواصلات)
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 4.4), blueTrimMat); back.position.set(-0.8, 1.25, 0);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 4.8), goldMat); roof.position.set(0, 2.55, 0);
        const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 3.6), creamMat); bench.position.set(-0.4, 0.25, 0);
        sg.add(back, roof, bench);
      }
      b.group.add(sg);
    }

    root.add(b.group);
    chunks.push({ group: b.group, cx: b.cx, cz: b.cz, radius: 520 });
  }

  // ==================== 4. ALL 9 REAL KHARTOUM RIVER BRIDGES (ZERO OVERLAP FLUSH DECKS) ====================
  for (let i = 0; i < D.bridges.length; i++) {
    const br = D.bridges[i];
    const bg = new THREE.Group();
    bg.userData.noMerge = true;
    bg.userData.neverCull = true;
    const dx = br.x2 - br.x1;
    const dz = br.z2 - br.z1;
    const len = Math.hypot(dx, dz);
    const mx = (br.x1 + br.x2) * 0.5;
    const mz = (br.z1 + br.z2) * 0.5;
    const yaw = Math.atan2(dx, dz);

    bg.position.set(mx, 0, mz);
    bg.rotation.y = yaw;

    // Flush Drivable Bridge Deck (top at y = 0.145 -> smooth seamless ramp over all road tiers!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(br.w, 0.50, len + 16), bridgeDeckMat);
    deck.position.y = -0.105;
    bg.add(deck);

    // V93: Sudanese Black-and-White Striped Median Strip along Bridge Centerline!
    const bLine = new THREE.Mesh(new THREE.PlaneGeometry(0.95, len + 8), medianMat);
    bLine.rotation.x = -Math.PI / 2;
    bLine.position.y = 0.165;
    bg.add(bLine);

    const railH = 1.35;
    const hw = br.w * 0.5 - 0.5;
    [-hw, hw].forEach((ox) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.5, railH, len + 6), steelMat);
      rail.position.set(ox, railH * 0.5 + 0.12, 0);
      bg.add(rail);
    });

    if (br.style === 'cable' || br.style === 'suspension') {
      const towerH = br.style === 'suspension' ? 28 : 24;
      [-len * 0.24, len * 0.24].forEach((pz) => {
        [-hw, hw].forEach((ox) => {
          const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.5, towerH, 1.8), whiteMat);
          pylon.position.set(ox, towerH * 0.5, pz);
          bg.add(pylon);
        });
        const topBeam = new THREE.Mesh(new THREE.BoxGeometry(br.w + 1.2, 1.8, 1.6), br.style === 'suspension' ? goldMat : blueTrimMat);
        topBeam.position.set(0, towerH - 1.5, pz);
        bg.add(topBeam);
      });
      [-hw, hw].forEach((ox) => {
        const cable = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, len * 0.82), goldMat);
        cable.position.set(ox, towerH * 0.62, 0);
        bg.add(cable);
      });
    } else if (br.style === 'truss') {
      [-hw, hw].forEach((ox) => {
        for (let pz = -len * 0.44; pz <= len * 0.44; pz += 18) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.2, 0.6), steelMat);
          post.position.set(ox, 3.1, pz);
          bg.add(post);
        }
        const topChord = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, len * 0.88), steelMat);
        topChord.position.set(ox, 6.2, 0);
        bg.add(topChord);
      });
      for (let pz = -len * 0.42; pz <= len * 0.42; pz += 22) {
        const cross = new THREE.Mesh(new THREE.BoxGeometry(br.w, 0.5, 0.5), goldMat);
        cross.position.set(0, 6.2, pz);
        bg.add(cross);
      }
    } else {
      for (let pz = -len * 0.42; pz <= len * 0.42; pz += 24) {
        [-hw, hw].forEach((ox) => {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.4, 6), steelMat);
          pole.position.set(ox, 2.7, pz);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), lampBulbMat);
          bulb.position.set(ox, 5.5, pz);
          bg.add(pole, bulb);
        });
      }
    }

    addSignboard(bg, 0, 7.6, -len * 0.36, 15.0, 2.0, br.n, 'ولاية الخرطوم • الخريطة الأصلية', '#0c4a6e', '#fde047', 0);
    root.add(bg);
    chunks.push({ group: bg, cx: mx, cz: mz, radius: 780 });
  }

  // ==================== 5. 6 VERIFIED ZERO-OVERLAP SUDANESE FUEL STATIONS (النيل للبترول / بشائر) ====================
  const fuelStations = D.fuelStations || [];
  for (let i = 0; i < fuelStations.length; i++) {
    const fs = fuelStations[i];
    const fg = new THREE.Group();
    fg.userData.noMerge = true;
    fg.userData.neverCull = true;
    fg.position.set(fs.x, 0, fs.z);
    fg.rotation.y = fs.r || 0;

    const isBashair = fs.b === 'bashair';
    const brandMat = isBashair ? greenDomeMat : blueTrimMat;
    const accentMat = isBashair ? goldMat : redStandMat;

    // Clean Concrete Forecourt Pad
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(24, 28), sidewalkMat);
    pad.rotation.x = -Math.PI / 2; pad.position.y = 0.04;
    // Canopy Roof + Brand Fascia
    const roof = new THREE.Mesh(new THREE.BoxGeometry(14, 0.75, 18), brandMat); roof.position.set(0, 5.8, 0);
    const band = new THREE.Mesh(new THREE.BoxGeometry(14.3, 0.45, 18.3), accentMat); band.position.set(0, 5.3, 0);
    fg.add(pad, roof, band);

    // 4 Canopy Pillars + 2 Fuel Pumps
    [[-5.5, -6.5], [5.5, -6.5], [-5.5, 6.5], [5.5, 6.5]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 5.6, 8), whiteMat);
      col.position.set(px, 2.8, pz);
      fg.add(col);
    });
    [[0, -4], [0, 4]].forEach(([px, pz]) => {
      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.85), accentMat);
      pump.position.set(px, 0.95, pz);
      fg.add(pump);
    });
    // Mini-mart Kiosk behind pumps
    const shop = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.0, 14), whiteMat); shop.position.set(-8.5, 2.0, 0);
    fg.add(shop);

    // Glowing Green Refuel/Repair Floor Ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.8, 4.6, 22),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.set(4.5, 0.16, 0);
    fg.add(ring);

    addSignboard(fg, 0, 6.6, 9.2, 13.5, 2.0, `⛽ ${fs.n}`, 'تفويل وصيانة فورية مجانية', isBashair ? '#065f46' : '#1e3a8a', '#fde047', 0);
    root.add(fg);
    chunks.push({ group: fg, cx: fs.x, cz: fs.z, radius: 560 });
  }

  // ==================== 6. 20 ICONIC 3D KHARTOUM LANDMARKS ====================
  const addLandmarkChunk = (cx, cz, fn, radius = 760) => {
    const lg = new THREE.Group();
    lg.userData.noMerge = true;
    lg.userData.neverCull = true;
    fn(lg);
    root.add(lg);
    chunks.push({ group: lg, cx, cz, radius });
  };

  // Blood Rift over Burj Al-Fateh
  const riftGroup = new THREE.Group();
  riftGroup.position.set(-367, 86, -235);
  {
    const rRing = new THREE.Mesh(
      new THREE.TorusGeometry(20, 2.2, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55 })
    );
    rRing.rotation.x = Math.PI * 0.42;
    const rCore = new THREE.Mesh(new THREE.SphereGeometry(9, 14, 10), new THREE.MeshBasicMaterial({ color: 0x450a0a }));
    riftGroup.add(rRing, rCore);
    riftGroup.userData.noMerge = true;
    riftGroup.userData.neverCull = true;
    root.add(riftGroup);
  }

  // Burj Al-Fateh (Egg Tower) & Al-Mugran
  addLandmarkChunk(-367, -235, (g) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(14, 16, 6, 16), whiteMat); base.position.set(-367, 3, -235);
    const egg = new THREE.Mesh(new THREE.SphereGeometry(14, 18, 14), towerSideMat);
    egg.scale.set(0.95, 2.95, 0.72); egg.position.set(-367, 35, -235);
    const goldSpine = new THREE.Mesh(new THREE.TorusGeometry(14.3, 0.75, 8, 24), goldMat);
    goldSpine.scale.set(0.95, 2.95, 0.72); goldSpine.position.set(-367, 35, -235);
    g.add(base, egg, goldSpine);
    physics.addBox(-367, -235, 28, 24);
    addSignboard(g, -367, 10.5, -218, 16, 2.4, 'برج الفاتح — المقرن', 'ملتقى النيلين الأزرق والأبيض', '#0c4a6e', '#fde047', 0);
  }, 1250);

  // Republican Palace (Colonial White Arched Colonnade + Golden Dome + Flagpoles!)
  addLandmarkChunk(-51, -121, (g) => {
    const main = new THREE.Mesh(new THREE.BoxGeometry(36, 12, 20), whiteArchMat); main.position.set(-51, 6, -121);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(38, 1.0, 22), whiteMat); roof.position.set(-51, 12.4, -121);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.8, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), goldMat); dome.position.set(-51, 12.6, -121);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 26), whiteArchMat); wingL.position.set(-71, 5, -121);
    const wingR = wingL.clone(); wingR.position.x = -31;
    const pole1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 15, 6), whiteMat); pole1.position.set(-60, 7.5, -108);
    const pole2 = pole1.clone(); pole2.position.x = -42;
    g.add(main, roof, dome, wingL, wingR, pole1, pole2);
    physics.addBox(-51, -121, 52, 26);
    addSignboard(g, -51, 14.5, -108, 16, 2.4, 'القصر الجمهوري — الخرطوم', 'وسط الخرطوم • شارع القصر', '#064e3b', '#fde047', 0);
  }, 850);

  // University of Khartoum (Authentic Red-Brick Arched Facade & Clock Tower!)
  addLandmarkChunk(158, -151, (g) => {
    const quad = new THREE.Mesh(new THREE.BoxGeometry(38, 11, 22), redArchMat); quad.position.set(158, 5.5, -151);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(40, 1.2, 24), creamMat); roof.position.set(158, 11.4, -151);
    const clockTw = new THREE.Mesh(new THREE.BoxGeometry(6.4, 21, 6.4), redArchMat); clockTw.position.set(158, 10.5, -151);
    const clockCap = new THREE.Mesh(new THREE.ConeGeometry(4.6, 4.2, 4), goldMat); clockCap.rotation.y = Math.PI * 0.25; clockCap.position.set(158, 23.0, -151);
    g.add(quad, roof, clockTw, clockCap);
    physics.addBox(158, -151, 40, 24);
    addSignboard(g, 158, 13.5, -137, 15, 2.3, 'جامعة الخرطوم — 1902م', 'المباني التاريخية • شارع الجامعة', '#7f1d1d', '#fde047', 0);
  }, 800);

  // Souq Al-Arabi & Khartoum Grand Mosque (Arched Stone + Olive Dome + 4 Corner Domes + Twin Minarets!)
  addLandmarkChunk(-118, -90, (g) => {
    const hall = new THREE.Mesh(new THREE.BoxGeometry(26, 9, 22), whiteArchMat); hall.position.set(-118, 4.5, -90);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), oliveDomeMat); dome.position.set(-118, 9, -90);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.2, 6), goldMat); spire.position.set(-118, 16.5, -90);
    [[-109, -98], [-127, -98], [-109, -82], [-127, -82]].forEach(([dx, dz]) => {
      const sd = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), oliveDomeMat);
      sd.position.set(dx, 9, dz);
      g.add(sd);
    });
    const min1 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 27, 8), creamMat); min1.position.set(-103, 13.5, -99);
    const min1Top = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.4, 8), oliveDomeMat); min1Top.position.set(-103, 28.5, -99);
    const min2 = min1.clone(); min2.position.set(-133, 13.5, -99);
    const min2Top = min1Top.clone(); min2Top.position.set(-133, 28.5, -99);
    g.add(hall, dome, spire, min1, min1Top, min2, min2Top);
    physics.addBox(-118, -90, 28, 24);
    addSignboard(g, -118, 11.5, -77, 15.5, 2.3, 'السوق العربي والمسجد الكبير', 'قلب العاصمة الخرطوم', '#065f46', '#fde047', 0);
  }, 850);

  // V93 NEW: Bahri Grand Mosque & Central Station Arches (جامع بحري الكبير والمحطة الوسطى!)
  addLandmarkChunk(-4, -736, (g) => {
    // Grand Bahri Mosque (East half)
    const hall = new THREE.Mesh(new THREE.BoxGeometry(22, 9.5, 24), whiteArchMat); hall.position.set(7, 4.75, -736);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), oliveDomeMat); dome.position.set(7, 9.5, -736);
    const min1 = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, 26, 8), whiteMat); min1.position.set(18, 13, -746);
    const min1Cap = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.2, 8), oliveDomeMat); min1Cap.position.set(18, 27.5, -746);
    const min2 = min1.clone(); min2.position.set(18, 13, -726);
    const min2Cap = min1Cap.clone(); min2Cap.position.set(18, 27.5, -726);
    // Iconic Bahri Central Station Yellow-Sandstone Arched Arcade (أقواس المحطة الوسطى بحري!)
    const arcade = new THREE.Mesh(new THREE.BoxGeometry(20, 7.5, 26), yellowArchMat); arcade.position.set(-16, 3.75, -736);
    const arcRoof = new THREE.Mesh(new THREE.BoxGeometry(21, 0.9, 27), creamMat); arcRoof.position.set(-16, 7.8, -736);
    g.add(hall, dome, min1, min1Cap, min2, min2Cap, arcade, arcRoof);
    physics.addBox(-4, -736, 46, 28);
    addSignboard(g, -4, 12.2, -720, 17, 2.4, '🕌 جامع بحري الكبير والمحطة الوسطى', 'الخرطوم بحري • شارع المعونة', '#064e3b', '#fde047', 0);
  }, 900);

  // V93 NEW: Afra Mall & Riyadh Plaza (عفراء مول — الرياض وشارع الستين!)
  addLandmarkChunk(508, 452, (g) => {
    const mall = new THREE.Mesh(new THREE.BoxGeometry(40, 14, 24), towerSideMat); mall.position.set(508, 7, 452);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(42, 2.2, 26), yellowArchMat); frame.position.set(508, 14.5, 452);
    const entrance = new THREE.Mesh(new THREE.BoxGeometry(16, 8.5, 6), whiteArchMat); entrance.position.set(508, 4.25, 466);
    g.add(mall, frame, entrance);
    physics.addBox(508, 452, 42, 28);
    addSignboard(g, 508, 16.5, 468, 16, 2.4, '🛍️ عفراء مول — حي الرياض', 'شارع الستين • الخرطوم', '#1e3a8a', '#fde047', 0);
  }, 850);

  // Khartoum International Airport
  addLandmarkChunk(244, 76, (g) => {
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(24, 165), roadMatTrk);
    runway.rotation.x = -Math.PI / 2; runway.rotation.z = -0.18; runway.position.set(270, 0.08, 76);
    const term = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 44), whiteMat); term.position.set(222, 4.5, 76);
    const atc = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.6, 24, 10), whiteMat); atc.position.set(224, 12, 46);
    const atcTop = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 3.4, 4.2, 10), towerSideMat); atcTop.position.set(224, 25, 46);
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 22, 10), whiteMat);
    fuse.rotation.x = Math.PI / 2; fuse.position.set(248, 3.2, 74);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(22, 0.45, 4.2), silverDomeMat); wing.position.set(248, 2.8, 74);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 3.5), blueTrimMat); tail.position.set(248, 5.4, 83);
    g.add(runway, term, atc, atcTop, fuse, wing, tail);
    physics.addBox(222, 76, 25, 46);
    physics.addBox(224, 46, 8, 8);
    addSignboard(g, 208, 10.5, 76, 17, 2.5, '✈️ مطار الخرطوم الدولي', 'شارع إفريقيا • صالة المغادرة', '#0c4a6e', '#fde047', -Math.PI / 2);
  }, 950);

  // Green Square (Verified 100% clear of Africa St!)
  addLandmarkChunk(252, 390, (g) => {
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(86, 72), tutiGreenMat);
    lawn.rotation.x = -Math.PI / 2; lawn.position.set(252, 0.02, 390);
    const mon = new THREE.Mesh(new THREE.ConeGeometry(4.5, 16, 6), goldMat); mon.position.set(252, 8, 390);
    g.add(lawn, mon);
    physics.addBox(252, 390, 9, 9);
    addSignboard(g, 252, 7.5, 354, 15, 2.3, '🌳 الساحة الخضراء — الخرطوم', 'متنفس العاصمة • شارع إفريقيا', '#14532d', '#fde047', 0);
  }, 800);

  // Khartoum Land Port
  addLandmarkChunk(107, 654, (g) => {
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(36, 7.5, 22), creamMat); bldg.position.set(107, 3.75, 654);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(44, 0.8, 28), blueTrimMat); canopy.position.set(107, 7.8, 654);
    g.add(bldg, canopy);
    physics.addBox(107, 654, 38, 24);
    addSignboard(g, 107, 9.5, 639, 17, 2.4, '🚌 الميناء البري — الخرطوم', 'الصحافة • سفريات الولايات', '#0c4a6e', '#fde047', 0);
  }, 800);

  // Omdurman Mahdi Dome (Verified 9.4m clear of roads!)
  addLandmarkChunk(-641, -735, (g) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(18, 8, 18), whiteMat); base.position.set(-641, 4, -735);
    const dome = new THREE.Mesh(new THREE.ConeGeometry(7.2, 16, 12), silverDomeMat); dome.position.set(-641, 16, -735);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3.5, 6), goldMat); spire.position.set(-641, 25.5, -735);
    g.add(base, dome, spire);
    physics.addBox(-641, -735, 19, 19);
    addSignboard(g, -641, 10, -722, 16, 2.4, 'قبة الإمام المهدي — أم درمان', 'البقعة العتيقة • أم درمان', '#064e3b', '#fde047', 0);
  }, 900);

  // V93 Upgraded Al-Merrikh & Al-Hilal Stadiums (with 4 Iconic Towering Floodlight Pylons!)
  const buildStadium = (cx, cz, standMat, title, sub, bgHex) => {
    addLandmarkChunk(cx, cz, (g) => {
      const pitch = new THREE.Mesh(new THREE.PlaneGeometry(54, 36), tutiGreenMat);
      pitch.rotation.x = -Math.PI / 2; pitch.position.set(cx, 0.05, cz);
      const n = new THREE.Mesh(new THREE.BoxGeometry(58, 10.5, 7), standMat); n.position.set(cx, 5.25, cz - 22);
      const s = n.clone(); s.position.z = cz + 22;
      const w = new THREE.Mesh(new THREE.BoxGeometry(7, 10.5, 46), standMat); w.position.set(cx - 31, 5.25, cz);
      const e = w.clone(); e.position.x = cx + 31;
      g.add(pitch, n, s, w, e);
      // 4 Towering Corner Floodlight Pylons (أبراج كشافات الإستاد!)
      [[-31, -22], [31, -22], [-31, 22], [31, 22]].forEach(([ox, oz]) => {
        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 28, 6), steelMat);
        pylon.position.set(cx + ox, 14, cz + oz);
        const head = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.8, 1.2), floodLitMat);
        head.position.set(cx + ox * 0.94, 28.2, cz + oz * 0.94);
        head.lookAt(cx, 2, cz);
        g.add(pylon, head);
      });
      physics.addBox(cx, cz - 22, 58, 7.5);
      physics.addBox(cx, cz + 22, 58, 7.5);
      physics.addBox(cx - 31, cz, 7.5, 46);
      physics.addBox(cx + 31, cz, 7.5, 46);
      addSignboard(g, cx, 12.5, cz + 26, 17, 2.4, title, sub, bgHex, '#fde047', 0);
    }, 950);
  };
  buildStadium(-761, -599, redStandMat, '⚽ إستاد المريخ — القلعة الحمراء', 'شارع العرضة • أم درمان', '#7f1d1d');
  buildStadium(-793, -772, blueStandMat, '⚽ إستاد الهلال — الجوهرة الزرقاء', 'شارع العرضة شمال • أم درمان', '#1e3a8a');

  // SafeHouse Entrance Sign OUTSIDE West Gate (ZERO asphalt or concrete pad inside house!)
  addLandmarkChunk(D.safeHouse.x, D.safeHouse.z, (g) => {
    addSignboard(g, D.safeHouse.x - 10, 4.8, D.safeHouse.z - 8, 13.5, 2.2, '🏠 حي النصر — شرق النيل', 'منزلك الآمن • مدخل كبري المنشية', '#065f46', '#fde047', 0);
  }, 760);

  // ==================== 7. STORY BEACONS & SKY BEAMS ====================
  const beacon         = makeMissionBeacon(scene, -395, -369, 0x38bdf8, tex.glowCyan,  'تشغيل منارة جزيرة توتي', 'tuti_beacon');
  const omdBeacon      = makeMissionBeacon(scene, -641, -718, 0xf59e0b, tex.glowGold,  'تشغيل منارة أم درمان', 'omd_beacon');
  const mugranTerminal = makeMissionBeacon(scene, -352, -220, 0xef4444, tex.glowRed,   'وحدة إغلاق الصدع — المقرن', 'mugran_terminal');
  const airportRadar   = makeMissionBeacon(scene, 232,  56,   0x38bdf8, tex.glowCyan,  'رادار مطار الخرطوم الدولي', 'airport_radar');
  const sobaConsole    = makeMissionBeacon(scene, 1462, 1272, 0x4ade80, tex.glowGreen, 'لوحة تحكم محطة سوبا', 'soba_console');
  const bahriCore      = makeMissionBeacon(scene, -5,   -725, 0xfacc15, tex.glowGold,  'قلب شبكة الخرطوم بحري', 'bahri_core');
  const sahaBeacon     = makeMissionBeacon(scene, 252,  372,  0x4ade80, tex.glowGreen, 'منارة الساحة الخضراء', 'saha_beacon');
  const stadiumBeacon  = makeMissionBeacon(scene, -761, -562, 0xef4444, tex.glowRed,   'منارة إستاد المريخ', 'stadium_beacon');

  const skyBeam        = makeSkyBeam(scene, -395, -369, 0x38bdf8);
  const omdSkyBeam     = makeSkyBeam(scene, -633, -720, 0xf59e0b);
  const sahaSkyBeam    = makeSkyBeam(scene, 252,  372,  0x4ade80);
  const stadiumSkyBeam = makeSkyBeam(scene, -757, -582, 0xef4444);

  const waypointBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 2.2, 140, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })
  );
  waypointBeam.visible = false;
  waypointBeam.userData.noMerge = true;
  waypointBeam.userData.neverCull = true;
  scene.add(waypointBeam);

  const makeStubGate = () => { const g = new THREE.Group(); g.visible = false; return g; };

  const worldRefs = {
    isRealKhartoumV88: true,
    isRealKhartoumV89: true,
    root,
    chunks,
    waterMeshes,
    lampBulbs: lampBulbMeshes,
    lampBulbMat,
    lampHalos: [],
    worldHitMeshes: [],
    riftGroup,
    waypointBeam,
    beacon,
    omdBeacon,
    mugranTerminal,
    airportRadar,
    sobaConsole,
    bahriCore,
    sahaBeacon,
    stadiumBeacon,
    skyBeam,
    omdSkyBeam,
    sahaSkyBeam,
    stadiumSkyBeam,
    mugranGate: makeStubGate(),
    makNimrGate: makeStubGate(),
    bridgeGate: makeStubGate(),
    omdGate: makeStubGate(),
    shambatGate: makeStubGate(),
    _lastStreamT: -1,
    updateStreaming(focusPos, isWeakMobile = false, isMobile = false) {
      if (!focusPos) return;
      const mult = isWeakMobile ? 0.94 : (isMobile ? 1.22 : 1.75);
      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i];
        const r = c.radius * mult;
        const dx = focusPos.x - c.cx;
        const dz = focusPos.z - c.cz;
        const vis = (dx * dx + dz * dz) <= (r * r);
        if (c.group.visible !== vis) c.group.visible = vis;
      }
    }
  };

  worldRefs.updateStreaming({ x: D.safeHouse.x, z: D.safeHouse.z }, isLightGpu, isLightGpu);
  return worldRefs;
}

export function updateRealKhartoumWorldV88(worldRefs, elapsed, focusPos, isNight, weather, scene, { isWeakMobile = false, isMobile = false } = {}) {
  if (!worldRefs) return;
  if (elapsed - worldRefs._lastStreamT >= 0.22) {
    worldRefs._lastStreamT = elapsed;
    worldRefs.updateStreaming(focusPos, isWeakMobile, isMobile);
  }
  for (let i = 0; i < worldRefs.waterMeshes.length; i++) {
    const m = worldRefs.waterMeshes[i];
    if (m.material && m.material.emissiveIntensity !== undefined) {
      m.material.emissiveIntensity = (isNight ? 0.28 : 0.16) + Math.sin(elapsed * 1.4 + i) * 0.04;
    }
  }
  if (worldRefs.lampBulbMat) {
    worldRefs.lampBulbMat.color.setHex(isNight ? 0xfef08a : 0x94a3b8);
  }
  if (worldRefs.riftGroup) {
    worldRefs.riftGroup.rotation.y = elapsed * 0.45;
  }
  // V93: Warm Sudanese Dust Haze during daytime (softly melts distant buildings into golden Khartoum horizon!)
  if (scene && scene.fog && !isNight && weather && weather.mode !== 'storm') {
    if (!worldRefs._dayDustCol) worldRefs._dayDustCol = new THREE.Color(0xd9c7a8);
    scene.fog.color.lerp(worldRefs._dayDustCol, 0.08);
    const wantDens = isWeakMobile ? 0.0029 : 0.0021;
    scene.fog.density += (wantDens - scene.fog.density) * 0.08;
  }
}

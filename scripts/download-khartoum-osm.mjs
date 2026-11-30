#!/usr/bin/env node
// Optional Offline Prefetch Tool for Echoes: Khartoum 00:00 (V25)
// Downloads real OpenStreetMap 400m x 400m chunks around any Khartoum district into public/osm-cache/
// Usage: node scripts/download-khartoum-osm.mjs --cx=0 --cz=0 --radius=2

import fs from 'node:fs';
import path from 'node:path';

const ORIGIN_LAT = 15.579000;
const ORIGIN_LON = 32.640194;
const CHUNK_SIZE = 400;
const M_PER_DEG_LAT = 111320;
const M_PER_DEG_LON = 111320 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const centerX = parseInt(args.cx ?? '0', 10);
const centerZ = parseInt(args.cz ?? '0', 10);
const radius  = Math.min(5, Math.max(0, parseInt(args.radius ?? '1', 10)));

const outDir = path.resolve('public/osm-cache');
fs.mkdirSync(outDir, { recursive: true });

async function fetchChunk(cx, cz) {
  const pad = 18;
  const south = ORIGIN_LAT - ((cz + 1) * CHUNK_SIZE + pad) / M_PER_DEG_LAT;
  const north = ORIGIN_LAT - (cz * CHUNK_SIZE - pad) / M_PER_DEG_LAT;
  const west  = ORIGIN_LON + (cx * CHUNK_SIZE - pad) / M_PER_DEG_LON;
  const east  = ORIGIN_LON + ((cx + 1) * CHUNK_SIZE + pad) / M_PER_DEG_LON;
  const bbox = `${south.toFixed(6)},${west.toFixed(6)},${north.toFixed(6)},${east.toFixed(6)}`;
  const ql = `[out:json][timeout:15];(way["highway"](${bbox});way["building"](${bbox});way["natural"="water"](${bbox});way["leisure"~"park|pitch|garden"](${bbox});node["place"](${bbox}););out body;>;out skel qt;`;

  const resp = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(ql)
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return await resp.json();
}

for (let dx = -radius; dx <= radius; dx++) {
  for (let dz = -radius; dz <= radius; dz++) {
    const cx = centerX + dx;
    const cz = centerZ + dz;
    const outFile = path.join(outDir, `chunk_${cx}_${cz}.json`);
    if (fs.existsSync(outFile)) { console.log(`Skip cached ${cx},${cz}`); continue; }
    console.log(`Downloading Khartoum OSM chunk (${cx}, ${cz})...`);
    try {
      const raw = await fetchChunk(cx, cz);
      fs.writeFileSync(outFile, JSON.stringify(raw));
      console.log(`  Saved ${outFile} (${(raw.elements || []).length} elements)`);
    } catch (err) {
      console.error(`  Failed (${cx},${cz}):`, err.message);
    }
    await new Promise((r) => setTimeout(r, 1200));
  }
}
console.log('Done! Static offline OSM chunks saved to public/osm-cache/.');

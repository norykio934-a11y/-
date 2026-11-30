// Vercel Serverless Function: Real 1:1 Greater Khartoum OpenStreetMap Chunk Fetcher (/api/osm-chunk?cx=0&cz=0)
// Origin (0, 0) = Al-Nasr Block 26, East Nile, Khartoum (15.579000°N, 32.640194°E)
// Chunk Size = 400m x 400m — Cached at Vercel Edge CDN for 30 days so every visited block loads instantaneously!

const ORIGIN_LAT = 15.579000;
const ORIGIN_LON = 32.640194;
const CHUNK_SIZE = 400;
const M_PER_DEG_LAT = 111320;
const M_PER_DEG_LON = 111320 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter'
];

function latLonToWorld(lat, lon) {
  return [
    Number(((lon - ORIGIN_LON) * M_PER_DEG_LON).toFixed(1)),
    Number((-(lat - ORIGIN_LAT) * M_PER_DEG_LAT).toFixed(1))
  ];
}

function getHighwayWidth(hw, lanesStr) {
  const lanes = parseInt(lanesStr || '0', 10);
  if (lanes >= 2 && lanes <= 8) return Math.min(22, lanes * 3.4 + 1.8);
  switch (hw) {
    case 'motorway':
    case 'trunk': return 15.5;
    case 'primary': return 12.5;
    case 'secondary': return 10.5;
    case 'tertiary': return 8.5;
    case 'residential':
    case 'unclassified': return 6.6;
    case 'living_street':
    case 'service': return 4.6;
    case 'track': return 4.2;
    default: return 6.0;
  }
}

function parseOsmElements(elements) {
  const nodes = new Map();
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    if (el.type === 'node') nodes.set(el.id, [el.lat, el.lon]);
  }

  const roads = [];
  const buildings = [];
  const water = [];
  const parks = [];
  const places = [];

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const tags = el.tags || {};

    if (el.type === 'node' && tags.place && (tags['name:ar'] || tags.name)) {
      const [wx, wz] = latLonToWorld(el.lat, el.lon);
      places.push({ x: wx, z: wz, name: tags['name:ar'] || tags.name });
      continue;
    }

    if (el.type !== 'way' || !Array.isArray(el.nodes) || el.nodes.length < 2) continue;

    const pts = [];
    for (let k = 0; k < el.nodes.length; k++) {
      const nd = nodes.get(el.nodes[k]);
      if (nd) pts.push(latLonToWorld(nd[0], nd[1]));
    }
    if (pts.length < 2) continue;

    if (tags.highway && !['footway', 'path', 'steps', 'cycleway', 'pedestrian', 'proposed', 'construction'].includes(tags.highway)) {
      roads.push({
        t: tags.highway,
        w: getHighwayWidth(tags.highway, tags.lanes),
        br: (tags.bridge && tags.bridge !== 'no') ? 1 : 0,
        n: tags['name:ar'] || tags.name || '',
        p: pts
      });
    } else if (tags.building && pts.length >= 4) {
      // Remove duplicate closing point if present
      const poly = pts.slice(0, pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1] ? -1 : pts.length);
      if (poly.length < 3 || poly.length > 28) continue;

      let h = 0;
      if (tags.height) {
        const parsed = parseFloat(String(tags.height).replace(/[^\d.]/g, ''));
        if (Number.isFinite(parsed) && parsed > 2.5) h = Math.min(95, parsed);
      }
      if (!h && tags['building:levels']) {
        const lv = parseFloat(tags['building:levels']);
        if (Number.isFinite(lv) && lv >= 1) h = Math.min(95, lv * 3.3 + 0.8);
      }
      if (!h) {
        const bt = tags.building;
        if (bt === 'mosque' || tags.amenity === 'place_of_worship') h = 8.5;
        else if (bt === 'commercial' || bt === 'office' || bt === 'hotel' || bt === 'hospital' || bt === 'university') h = 13.5;
        else if (bt === 'apartments') h = 12.0;
        else if (bt === 'industrial' || bt === 'warehouse') h = 7.5;
        else {
          // Deterministic realistic Sudanese 1-to-3 story residential variation
          const seed = Math.abs(Math.round(poly[0][0] * 7 + poly[0][1] * 13)) % 10;
          h = seed < 5 ? 4.4 : (seed < 8 ? 7.6 : 10.8);
        }
      }

      const style = (tags.building === 'commercial' || tags.building === 'office' || tags.building === 'hotel' || h >= 15)
        ? 2 // modern glass/commercial
        : ((tags.building === 'mosque' || tags.amenity === 'place_of_worship') ? 3 : ((Math.abs(Math.round(poly[0][0] + poly[0][1])) % 2) === 0 ? 0 : 1));

      buildings.push({ h: Number(h.toFixed(1)), s: style, p: poly });
    } else if ((tags.natural === 'water' || tags.waterway === 'riverbank' || tags.water) && pts.length >= 4) {
      water.push(pts.slice(0, -1));
    } else if ((tags.leisure === 'park' || tags.leisure === 'pitch' || tags.leisure === 'garden' || tags.landuse === 'grass' || tags.landuse === 'recreation_ground') && pts.length >= 4) {
      parks.push(pts.slice(0, -1));
    }
  }

  return { roads, buildings, water, parks, places };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const cx = parseInt(req.query?.cx, 10);
  const cz = parseInt(req.query?.cz, 10);
  if (!Number.isFinite(cx) || !Number.isFinite(cz) || Math.abs(cx) > 120 || Math.abs(cz) > 120) {
    res.status(400).json({ error: 'Invalid chunk coordinates (cx, cz)' });
    return;
  }

  // World meter bounds for chunk (cx, cz) with 18m overlap margin so roads connect seamlessly across boundaries
  const pad = 18;
  const xMin = cx * CHUNK_SIZE - pad;
  const xMax = (cx + 1) * CHUNK_SIZE + pad;
  const zMin = cz * CHUNK_SIZE - pad;
  const zMax = (cz + 1) * CHUNK_SIZE + pad;

  // Convert back to WGS84 (Note: North is -Z, South is +Z)
  const south = ORIGIN_LAT - zMax / M_PER_DEG_LAT;
  const north = ORIGIN_LAT - zMin / M_PER_DEG_LAT;
  const west  = ORIGIN_LON + xMin / M_PER_DEG_LON;
  const east  = ORIGIN_LON + xMax / M_PER_DEG_LON;
  const bbox = `${south.toFixed(6)},${west.toFixed(6)},${north.toFixed(6)},${east.toFixed(6)}`;

  const ql = `[out:json][timeout:10];(way["highway"](${bbox});way["building"](${bbox});way["natural"="water"](${bbox});way["waterway"="riverbank"](${bbox});way["leisure"~"park|pitch|garden"](${bbox});node["place"](${bbox}););out body;>;out skel qt;`;

  for (let mIdx = 0; mIdx < OVERPASS_MIRRORS.length; mIdx++) {
    const endpoint = OVERPASS_MIRRORS[mIdx];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8500);
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': 'EchoesKhartoum3D/25.0 (Educational Sudanese 3D Game)'
        },
        body: 'data=' + encodeURIComponent(ql),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!resp.ok) continue;

      const json = await resp.json();
      const parsed = parseOsmElements(json.elements || []);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400');
      res.status(200).json({
        cx,
        cz,
        source: 'osm',
        ...parsed
      });
      return;
    } catch (_) {
      clearTimeout(timer);
    }
  }

  // Graceful 200 fallback payload if all Overpass mirrors are momentarily rate-limiting
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.status(200).json({ cx, cz, source: 'fallback', roads: [], buildings: [], water: [], parks: [], places: [] });
}

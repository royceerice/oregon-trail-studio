import {placeTowns,compileNativeMap,mapEditorData,LAYOUT,BACKGROUND,MARKERS} from './native-map.mjs';
import {markerArt} from './map-marker.mjs';
import {BASE_LAYOUT} from './map-curves.mjs';
import {compileBranch} from './native-branch.mjs';
import {compileCampaign,campaignCatalog} from './native-campaign.mjs';
import {itemLooks} from './own-items.mjs';
import {stagePictures} from './stage-sprites.mjs';
import {PROPS} from './public/stage-rules.mjs';
let itemPictures=null; // where the game's item pictures are, read once
import {ROADS,TOWNS} from './scenery.mjs';
import {compileCampaignStory,installStoryQuest,registerFacts} from './campaign-story.mjs';
import {campaignPreview} from './campaign-preview.mjs';
import {importStory,listScripts} from './story-import.mjs';
import {journeyMenu} from './journey-menu.mjs';
import {labRender} from './lab-render.mjs';
import {compileCampaignAssets,campaignArtCatalog,validateCampaignArt,checkPinSpacing} from './native-campaign-assets.mjs';
import {compileTrailEvents,validateTrailEvents} from './trail-events.mjs';
import {gameTrail} from './game-trail.mjs';
import {createHash} from 'node:crypto';
import {plan,buildAtlas} from './atlas.mjs';
import {activities} from './places.mjs';
import {layout,nativeBuild} from './native.mjs';
import {installFamilyQuest} from './family-quest.mjs';
import {isolateState} from './save-state.mjs';
import {campaign,distances,routeConditions,writeMap} from './trail.mjs';
import {selected,validate,compileJourney} from './journeys.mjs';
import http from 'http';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { execFile, spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { parseLocres, patchLocres } from './locres.mjs';
import { familyLocations, RELATIONSHIP_TYPES, BACKSTORY_HOOKS, DEFAULT_REL_CONFIG, compileRelationshipsToStaging, buildStoryNodeGraphs } from './relationships.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3477);
const GAME_DIR = process.env.GAME_DIR || 'E:\\Game Installs\\The Oregon Trail';
const GAME_EXE = path.join(GAME_DIR, 'TheOregonTrail.exe');
const PAK_PATH = path.join(GAME_DIR, 'TheOregonTrail', 'Content', 'Paks', 'pakchunk0-WindowsNoEditor.pak');
const MODS_DIR = path.join(GAME_DIR, 'TheOregonTrail', 'Content', 'Paks', '~mods');
const MOD_PAK_NAME = 'OregonTrailCustomCharacters_P.pak';
const REPAK_EXE = path.join(__dirname, 'tools', 'repak.exe');
const CACHE_DIR = path.join(__dirname, 'cache', 'extracted');
const SCENERY_DIR = path.join(__dirname, 'cache', 'scenery');
const STAGE_DIR = path.join(__dirname, 'cache', 'stage');
let stageArt = null; // people and objects for the stage editor (stage-sprites.mjs)
const WORKSPACE_DIR = process.env.STUDIO_WORKSPACE || path.join(__dirname, 'workspace');
const SCRIPTS_DIR = path.join(__dirname, 'docs', 'stories');
const PROFILES_DIR = path.join(WORKSPACE_DIR, 'profiles');
const ACTIVE_PROFILE_FILE = path.join(WORKSPACE_DIR, 'active_profile.txt');

fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.mkdirSync(PROFILES_DIR, { recursive: true });

// Migrate legacy flat workspace/staging into workspace/profiles/Default once
const defaultProfileDir = path.join(PROFILES_DIR, 'Default');
if (!fs.existsSync(defaultProfileDir)) {
  fs.mkdirSync(path.join(defaultProfileDir, 'staging'), { recursive: true });
  fs.mkdirSync(path.join(defaultProfileDir, 'overrides_png'), { recursive: true });
  const oldStaging = path.join(WORKSPACE_DIR, 'staging');
  const oldPng = path.join(WORKSPACE_DIR, 'overrides_png');
  const oldLocres = path.join(WORKSPACE_DIR, 'locres_edits.json');
  if (fs.existsSync(oldStaging)) fs.cpSync(oldStaging, path.join(defaultProfileDir, 'staging'), { recursive: true });
  if (fs.existsSync(oldPng)) fs.cpSync(oldPng, path.join(defaultProfileDir, 'overrides_png'), { recursive: true });
  if (fs.existsSync(oldLocres)) fs.copyFileSync(oldLocres, path.join(defaultProfileDir, 'locres_edits.json'));
}

let activeProfile = 'Default';
if (fs.existsSync(ACTIVE_PROFILE_FILE)) {
  const saved = fs.readFileSync(ACTIVE_PROFILE_FILE, 'utf8').trim();
  if (saved && fs.existsSync(path.join(PROFILES_DIR, saved))) activeProfile = saved;
}

function getProfilePaths(name = activeProfile) {
  const base = path.join(PROFILES_DIR, name);
  const staging = path.join(base, 'staging');
  const overridesPng = path.join(base, 'overrides_png');
  const locresEdits = path.join(base, 'locres_edits.json');
  fs.mkdirSync(staging, { recursive: true });
  fs.mkdirSync(overridesPng, { recursive: true });
  return { base, staging, overridesPng, locresEdits };
}
function STAGING_DIR() { return getProfilePaths().staging; }
function OVERRIDES_PNG_DIR() { return getProfilePaths().overridesPng; }
function LOCRES_EDITS_FILE() { return getProfilePaths().locresEdits; }
function REL_CONFIG_FILE() { return path.join(getProfilePaths().base, 'relationships.json'); }

function loadRelConfig() {
  const f = REL_CONFIG_FILE();
  if (!fs.existsSync(f)) return structuredClone(DEFAULT_REL_CONFIG);
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    return {
      ...structuredClone(DEFAULT_REL_CONFIG),
      ...j,
      personalities: Array.isArray(j.personalities) && j.personalities.length === 4
        ? j.personalities.map((p, idx) => ({ ...DEFAULT_REL_CONFIG.personalities[idx], ...p }))
        : structuredClone(DEFAULT_REL_CONFIG.personalities),
      slotCharacters: Array.isArray(j.slotCharacters) && j.slotCharacters.length === 4
        ? j.slotCharacters
        : structuredClone(DEFAULT_REL_CONFIG.slotCharacters),
      sideActivities: { ...DEFAULT_REL_CONFIG.sideActivities, ...(j.sideActivities || {}) },
      customStrings: { ...(j.customStrings || {}) },
      pairs: { ...DEFAULT_REL_CONFIG.pairs, ...(j.pairs || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_REL_CONFIG);
  }
}

async function ensureRelationshipBaseFiles() {
  const needed = [...familyLocations,
    'TheOregonTrail/Content/Events/Trigger/E_StartDay.json',
    'TheOregonTrail/Content/Events/E_Breakdown_00_NewDaily.json',
    'TheOregonTrail/Content/Events/TravelDialog/E_ExampleDialog.json',
    'TheOregonTrail/Content/Events/Trigger/E_Character_Death.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_Hunting.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_Fishing.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_Camp_Rest.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_Gather.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_CT_Gold.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_Trade.json',
    'TheOregonTrail/Content/StringTables/Events/ST_Events.csv'
  ];
  if (needed.every(r => fs.existsSync(path.join(CACHE_DIR, r)))) return;
  const args = ['unpack'];
  for (const rel of needed) args.push('--include', `**/${path.basename(rel)}`);
  args.push('--output', CACHE_DIR, PAK_PATH);
  await runRepak(args);
}

const LOCRES_FILES = {
  events: {
    id: 'events',
    label: 'Event Dialogue & Choices',
    relPath: 'TheOregonTrail/Content/Localization/Events/en/Events.locres'
  },
  game: {
    id: 'game',
    label: 'UI, Shop & Character Text',
    relPath: 'TheOregonTrail/Content/Localization/Game/en/Game.locres'
  }
};

const CATEGORIES = [
  {
    id: 'ui_screens',
    label: 'UI & Screens',
    description: 'User interface, shop screens, wagons, dialog boxes, menus, and screen backgrounds (no characters).',
    match: f => f.startsWith('TheOregonTrail/Content/UI/') &&
      !f.includes('/Characters/') &&
      !f.startsWith('TheOregonTrail/Content/UI/Map/') &&
      !f.startsWith('TheOregonTrail/Content/UI/StartMap/') &&
      !f.startsWith('TheOregonTrail/Content/UI/Waypoints/') &&
      !f.startsWith('TheOregonTrail/Content/UI/Leg/') &&
      /\/T_[^/]+\.uasset$/.test(f)
  },
  {
    id: 'map',
    label: 'Map & Waypoints',
    description: 'Trail map images, start map, waypoints, and route icons.',
    match: f => (
      f.startsWith('TheOregonTrail/Content/UI/Map/') ||
      f.startsWith('TheOregonTrail/Content/UI/StartMap/') ||
      f.startsWith('TheOregonTrail/Content/UI/Waypoints/') ||
      f.startsWith('TheOregonTrail/Content/UI/Leg/')
    ) && /\/T_[^/]+\.uasset$/.test(f)
  },
  {
    id: 'scenery',
    label: 'Trail Scenery & Props',
    description: 'Sidescrolling trail backgrounds, mountains, sky, clouds, trees, ground, buildings, wagons, ferries, and props.',
    match: f => (
      f.startsWith('TheOregonTrail/Content/Textures/') ||
      f.startsWith('TheOregonTrail/Content/Vehicles/') ||
      f.startsWith('TheOregonTrail/Content/Objects/') ||
      f.startsWith('TheOregonTrail/Content/Blueprints/Atmosphere/') ||
      f.startsWith('TheOregonTrail/Content/Environments/') ||
      f.startsWith('TheOregonTrail/Content/Props/') ||
      f.startsWith('TheOregonTrail/Content/Foliage/') ||
      f.startsWith('TheOregonTrail/Content/MiniGames/') ||
      f.startsWith('TheOregonTrail/Content/VFX/') ||
      f.startsWith('TheOregonTrail/Content/Materials/')
    ) && /\/T_[^/]+\.uasset$/.test(f)
  },
  {
    id: 'animals',
    label: 'Animals',
    description: 'Animal sprite sheets and textures (bears, bison, oxen, horses, etc.).',
    match: f => f.startsWith('TheOregonTrail/Content/Animals/') && /\/T_[^/]+\.uasset$/.test(f)
  },
  {
    id: 'all',
    label: 'All Textures',
    description: 'Every texture (T_*) in the entire game.',
    match: f => f.startsWith('TheOregonTrail/Content/') && /\/T_[^/]+\.uasset$/.test(f)
  }
];

// --- Pure JS PNG encoder (RGBA -> PNG) ---
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crcBuf]);
}
function encodePNG(rgba, width, height) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 3 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

// --- Pure JS DXT1 / DXT5 (BC1 / BC3) Decoder & Encoder ---
function rgb565ToRgb(c) {
  return [
    ((c >> 11) & 31) * 255 / 31 | 0,
    ((c >> 5) & 63) * 255 / 63 | 0,
    (c & 31) * 255 / 31 | 0
  ];
}
function rgbTo565(r, g, b) {
  return ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
}

function decodeDXT(buf, width, height, isDXT5) {
  const out = Buffer.alloc(width * height * 4);
  const bw = Math.max(1, (width + 3) >> 2);
  const bh = Math.max(1, (height + 3) >> 2);
  let pos = 0;
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      let alphas = null;
      let aBits = 0n;
      if (isDXT5) {
        const a0 = buf[pos], a1 = buf[pos + 1];
        aBits = BigInt(buf[pos + 2]) | (BigInt(buf[pos + 3]) << 8n) | (BigInt(buf[pos + 4]) << 16n) |
                (BigInt(buf[pos + 5]) << 24n) | (BigInt(buf[pos + 6]) << 32n) | (BigInt(buf[pos + 7]) << 40n);
        pos += 8;
        alphas = [a0, a1, 0, 0, 0, 0, 0, 0];
        if (a0 > a1) {
          for (let i = 1; i <= 6; i++) alphas[i + 1] = ((7 - i) * a0 + i * a1) / 7 | 0;
        } else {
          for (let i = 1; i <= 4; i++) alphas[i + 1] = ((5 - i) * a0 + i * a1) / 5 | 0;
          alphas[6] = 0; alphas[7] = 255;
        }
      }
      const c0 = buf.readUInt16LE(pos), c1 = buf.readUInt16LE(pos + 2);
      const bits = buf.readUInt32LE(pos + 4);
      pos += 8;
      const col = [rgb565ToRgb(c0), rgb565ToRgb(c1), [0, 0, 0], [0, 0, 0]];
      const hasAlpha1 = !isDXT5 && c0 <= c1;
      if (isDXT5 || c0 > c1) {
        for (let k = 0; k < 3; k++) {
          col[2][k] = (2 * col[0][k] + col[1][k]) / 3 | 0;
          col[3][k] = (col[0][k] + 2 * col[1][k]) / 3 | 0;
        }
      } else {
        for (let k = 0; k < 3; k++) col[2][k] = (col[0][k] + col[1][k]) >> 1;
      }
      for (let py = 0; py < 4; py++) {
        const y = by * 4 + py;
        if (y >= height) continue;
        for (let px = 0; px < 4; px++) {
          const x = bx * 4 + px;
          if (x >= width) continue;
          const idx = py * 4 + px;
          const ci = (bits >>> (idx * 2)) & 3;
          const dst = (y * width + x) * 4;
          out[dst] = col[ci][0];
          out[dst + 1] = col[ci][1];
          out[dst + 2] = col[ci][2];
          if (isDXT5) {
            const ai = Number((aBits >> BigInt(idx * 3)) & 7n);
            out[dst + 3] = alphas[ai];
          } else {
            out[dst + 3] = (hasAlpha1 && ci === 3) ? 0 : 255;
          }
        }
      }
    }
  }
  return out;
}

function encodeDXT(rgba, width, height, isDXT5) {
  const bw = Math.max(1, (width + 3) >> 2);
  const bh = Math.max(1, (height + 3) >> 2);
  const out = Buffer.alloc(bw * bh * (isDXT5 ? 16 : 8));
  let pos = 0;
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      // Gather 16 pixels
      const pixels = [];
      let minR = 255, minG = 255, minB = 255, maxR = 0, maxG = 0, maxB = 0;
      let minA = 255, maxA = 0;
      for (let py = 0; py < 4; py++) {
        const y = Math.min(height - 1, by * 4 + py);
        for (let px = 0; px < 4; px++) {
          const x = Math.min(width - 1, bx * 4 + px);
          const s = (y * width + x) * 4;
          const r = rgba[s], g = rgba[s + 1], b = rgba[s + 2], a = rgba[s + 3];
          pixels.push([r, g, b, a]);
          if (a > 0 || !isDXT5) {
            if (r < minR) minR = r; if (r > maxR) maxR = r;
            if (g < minG) minG = g; if (g > maxG) maxG = g;
            if (b < minB) minB = b; if (b > maxB) maxB = b;
          }
          if (a < minA) minA = a; if (a > maxA) maxA = a;
        }
      }
      if (minR > maxR) { minR = maxR = minG = maxG = minB = maxB = 0; }

      if (isDXT5) {
        const a0 = maxA, a1 = minA;
        out[pos] = a0; out[pos + 1] = a1;
        const pal = [a0, a1, 0, 0, 0, 0, 0, 0];
        if (a0 > a1) {
          for (let i = 1; i <= 6; i++) pal[i + 1] = ((7 - i) * a0 + i * a1) / 7 | 0;
        } else {
          for (let i = 1; i <= 4; i++) pal[i + 1] = ((5 - i) * a0 + i * a1) / 5 | 0;
          pal[6] = 0; pal[7] = 255;
        }
        let aBits = 0n;
        for (let i = 0; i < 16; i++) {
          const a = pixels[i][3];
          let best = 0, bestD = 9999;
          for (let k = 0; k < 8; k++) {
            const d = Math.abs(a - pal[k]);
            if (d < bestD) { bestD = d; best = k; }
          }
          aBits |= BigInt(best) << BigInt(i * 3);
        }
        for (let b = 0; b < 6; b++) out[pos + 2 + b] = Number((aBits >> BigInt(b * 8)) & 0xffn);
        pos += 8;
      }

      let c0 = rgbTo565(maxR, maxG, maxB);
      let c1 = rgbTo565(minR, minG, minB);
      if (c0 < c1) { const t = c0; c0 = c1; c1 = t; }
      const col = [rgb565ToRgb(c0), rgb565ToRgb(c1), [0, 0, 0], [0, 0, 0]];
      if (c0 === c1) {
        col[2] = col[0]; col[3] = col[0];
      } else {
        for (let k = 0; k < 3; k++) {
          col[2][k] = (2 * col[0][k] + col[1][k]) / 3 | 0;
          col[3][k] = (col[0][k] + 2 * col[1][k]) / 3 | 0;
        }
      }
      let bits = 0;
      for (let i = 0; i < 16; i++) {
        const [r, g, b] = pixels[i];
        let best = 0, bestD = 1e9;
        for (let k = 0; k < 4; k++) {
          const dr = r - col[k][0], dg = g - col[k][1], db = b - col[k][2];
          const d = dr * dr + dg * dg + db * db;
          if (d < bestD) { bestD = d; best = k; }
        }
        bits |= (best << (i * 2));
      }
      out.writeUInt16LE(c0, pos);
      out.writeUInt16LE(c1, pos + 2);
      out.writeUInt32LE(bits >>> 0, pos + 4);
      pos += 8;
    }
  }
  return out;
}

function downsampleRGBA(src, w, h, nw, nh) {
  const dst = Buffer.alloc(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    const sy = Math.min(h - 1, Math.floor((y + 0.5) * h / nh));
    for (let x = 0; x < nw; x++) {
      const sx = Math.min(w - 1, Math.floor((x + 0.5) * w / nw));
      const si = (sy * w + sx) * 4;
      const di = (y * nw + x) * 4;
      dst[di] = src[si]; dst[di + 1] = src[si + 1]; dst[di + 2] = src[si + 2]; dst[di + 3] = src[si + 3];
    }
  }
  return dst;
}

// --- UE4 Pak v11 Index Reader ---
let cachedPakFiles = null;
function listPakFiles() {
  if (cachedPakFiles) return cachedPakFiles;
  if (!fs.existsSync(PAK_PATH)) return [];
  const fd = fs.openSync(PAK_PATH, 'r');
  try {
    const fileSize = fs.fstatSync(fd).size;
    const footer = Buffer.alloc(221);
    fs.readSync(fd, footer, 0, 221, fileSize - 221);
    const indexOffset = Number(footer.readBigInt64LE(25));
    const indexSize = Number(footer.readBigInt64LE(33));
    const indexBuf = Buffer.alloc(indexSize);
    fs.readSync(fd, indexBuf, 0, indexSize, indexOffset);

    function readFString(buf, o) {
      const len = buf.readInt32LE(o.p); o.p += 4;
      if (len === 0) return '';
      if (len > 0) { const s = buf.toString('utf8', o.p, o.p + len - 1); o.p += len; return s; }
      const u = -len; const s = buf.toString('utf16le', o.p, o.p + (u - 1) * 2); o.p += u * 2; return s;
    }

    const o = { p: 0 };
    readFString(indexBuf, o);
    o.p += 4 + 8;
    if (indexBuf.readInt32LE(o.p)) o.p += 4 + 8 + 8 + 20; else o.p += 4;
    let fullDirOffset = 0, fullDirSize = 0;
    if (indexBuf.readInt32LE(o.p)) {
      o.p += 4;
      fullDirOffset = Number(indexBuf.readBigInt64LE(o.p)); o.p += 8;
      fullDirSize = Number(indexBuf.readBigInt64LE(o.p)); o.p += 8;
    }
    const dirBuf = Buffer.alloc(fullDirSize);
    fs.readSync(fd, dirBuf, 0, fullDirSize, fullDirOffset);
    const d = { p: 0 };
    const numDirs = dirBuf.readInt32LE(d.p); d.p += 4;
    const files = [];
    for (let i = 0; i < numDirs; i++) {
      const dirName = readFString(dirBuf, d);
      const numFiles = dirBuf.readInt32LE(d.p); d.p += 4;
      for (let j = 0; j < numFiles; j++) {
        const fileName = readFString(dirBuf, d);
        d.p += 4;
        files.push(dirName + fileName);
      }
    }
    cachedPakFiles = files;
    return files;
  } finally {
    fs.closeSync(fd);
  }
}

function runRepak(args) {
  return new Promise((resolve, reject) => {
    execFile(REPAK_EXE, args, { maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || stdout || err.message));
      resolve({ stdout, stderr });
    });
  });
}

// --- Texture2D .uexp parser (PF_B8G8R8A8, PF_DXT5, PF_DXT1, PF_G8, multi-mip) ---
function parseUexpTexture(uexpBuf) {
  const m = uexpBuf.toString('latin1').match(/PF_(B8G8R8A8|DXT5|DXT1|G8)\0/);
  if (!m) {
    const anyPf = uexpBuf.toString('latin1').match(/PF_[A-Za-z0-9_]+/);
    throw new Error(`Unsupported pixel format: ${anyPf ? anyPf[0] : 'unknown'}`);
  }
  const format = 'PF_' + m[1];
  const pfIdx = uexpBuf.indexOf(format + '\0');
  let pos = pfIdx + format.length + 1;
  pos += 4; // FirstMipToSerialize
  const numMips = uexpBuf.readInt32LE(pos); pos += 4;
  if (numMips < 1 || numMips > 16) throw new Error(`Unexpected mip count: ${numMips}`);

  const mips = [];
  for (let i = 0; i < numMips; i++) {
    pos += 4; // bCooked
    const bulkFlags = uexpBuf.readUInt32LE(pos); pos += 4;
    const elemCount = uexpBuf.readInt32LE(pos); pos += 4;
    const sizeOnDisk = uexpBuf.readInt32LE(pos); pos += 4;
    const offsetInFile = Number(uexpBuf.readBigInt64LE(pos)); pos += 8;
    const isInline = (bulkFlags & 0x40) !== 0;
    const isExternal = (bulkFlags & 0x100) !== 0;
    const dataOffset = pos;
    if (isInline) pos += elemCount;
    const width = uexpBuf.readInt32LE(pos); pos += 4;
    const height = uexpBuf.readInt32LE(pos); pos += 4;
    pos += 4; // SizeZ
    mips.push({ width, height, dataOffset, offsetInFile, elemCount, sizeOnDisk, isInline, isExternal });
  }
  return { format, mips, width: mips[0].width, height: mips[0].height };
}

function decodeUexpToPng(uexpPath, ubulkPath) {
  const uexpBuf = fs.readFileSync(uexpPath);
  const ubulkBuf = ubulkPath && fs.existsSync(ubulkPath) ? fs.readFileSync(ubulkPath) : null;
  const { format, mips, width, height } = parseUexpTexture(uexpBuf);
  const mip0 = mips[0];
  let rawData;
  if (mip0.isInline) {
    rawData = uexpBuf.subarray(mip0.dataOffset, mip0.dataOffset + mip0.elemCount);
  } else if (ubulkBuf && mip0.offsetInFile + mip0.elemCount <= ubulkBuf.length) {
    rawData = ubulkBuf.subarray(mip0.offsetInFile, mip0.offsetInFile + mip0.elemCount);
  } else {
    throw new Error('Texture mip 0 data not found in .uexp or .ubulk');
  }

  let rgba;
  if (format === 'PF_B8G8R8A8') {
    rgba = Buffer.alloc(mip0.elemCount);
    for (let i = 0; i < mip0.elemCount; i += 4) {
      rgba[i] = rawData[i + 2];
      rgba[i + 1] = rawData[i + 1];
      rgba[i + 2] = rawData[i];
      rgba[i + 3] = rawData[i + 3];
    }
  } else if (format === 'PF_DXT5') {
    rgba = decodeDXT(rawData, width, height, true);
  } else if (format === 'PF_DXT1') {
    rgba = decodeDXT(rawData, width, height, false);
  } else if (format === 'PF_G8') {
    rgba = Buffer.alloc(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      const v = rawData[i];
      rgba[i * 4] = v; rgba[i * 4 + 1] = v; rgba[i * 4 + 2] = v; rgba[i * 4 + 3] = 255;
    }
  }
  return { png: encodePNG(rgba, width, height), width, height, format };
}

function buildCharacterGroups() {
  const files = listPakFiles();
  const chars = new Map();

  function getOrCreate(id) {
    if (!chars.has(id)) {
      chars.set(id, {
        id,
        displayName: id.replace(/_/g, ' '),
        previewPath: null,
        portraits: [],
        sprites: [],
        textures3d: []
      });
    }
    return chars.get(id);
  }

  const portraitRules = [
    { prefix: 'TheOregonTrail/Content/UI/Common/Characters/T_Common_Character_', slot: 'Selection Screen Portrait', priority: 1 },
    { prefix: 'TheOregonTrail/Content/UI/Common/Characters/T_Common_ButtonIcon_', slot: 'Button Icon', priority: 2 },
    { prefix: 'TheOregonTrail/Content/UI/Dialog/Characters/T_Dialog_Character_', slot: 'Dialog Portrait', priority: 3 },
    { prefix: 'TheOregonTrail/Content/UI/HUD/Characters/T_HUD_Character_', slot: 'HUD Portrait', priority: 4 },
    { prefix: 'TheOregonTrail/Content/UI/Pause/TravelParty/Characters/T_TravelParty_Character_', slot: 'Travel Party Portrait', priority: 5 }
  ];

  for (const f of files) {
    if (!f.endsWith('.uasset')) continue;
    const relNoExt = f.slice(0, -'.uasset'.length);
    let matched = false;
    for (const rule of portraitRules) {
      if (f.startsWith(rule.prefix)) {
        const charId = relNoExt.slice(rule.prefix.length);
        const c = getOrCreate(charId);
        const modified = fs.existsSync(path.join(STAGING_DIR(), relNoExt + '.uexp'));
        c.portraits.push({
          assetPath: relNoExt,
          name: path.basename(relNoExt),
          displayName: rule.slot,
          folder: path.dirname(relNoExt).replace('TheOregonTrail/Content/', ''),
          priority: rule.priority,
          modified
        });
        if (!c.previewPath || rule.priority === 1) c.previewPath = relNoExt;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // Character animation sprites & 3D textures under TheOregonTrail/Content/Characters/<Folder>/
    if (f.startsWith('TheOregonTrail/Content/Characters/') && /\/T_[^/]+\.uasset$/.test(f)) {
      const parts = relNoExt.split('/');
      const folderChar = parts[3]; // e.g. Banker_Female or Banker_Female_02
      // Match to existing portrait charId (e.g. Banker_Female -> Banker_Female_01 if it exists)
      let targetId = folderChar;
      if (!chars.has(folderChar) && chars.has(folderChar + '_01')) targetId = folderChar + '_01';
      const c = getOrCreate(targetId);
      const modified = fs.existsSync(path.join(STAGING_DIR(), relNoExt + '.uexp'));
      const baseName = path.basename(relNoExt);
      const entry = {
        assetPath: relNoExt,
        name: baseName,
        displayName: baseName.replace(/^T_/, '').replace(/_/g, ' '),
        folder: path.dirname(relNoExt).replace('TheOregonTrail/Content/', ''),
        modified
      };
      if (relNoExt.includes('/Animation_Sprite/')) {
        c.sprites.push(entry);
      } else {
        c.textures3d.push(entry);
      }
      if (!c.previewPath) c.previewPath = relNoExt;
    }
  }

  return [...chars.values()].map(c => {
    c.portraits.sort((a, b) => a.priority - b.priority);
    c.sprites.sort((a, b) => a.displayName.localeCompare(b.displayName));
    c.textures3d.sort((a, b) => a.displayName.localeCompare(b.displayName));
    const allAssets = [...c.portraits, ...c.sprites, ...c.textures3d];
    const modifiedCount = allAssets.filter(a => a.modified).length;
    const previewAsset = c.portraits[0] || c.sprites[0] || c.textures3d[0];
    return {
      ...c,
      previewPath: previewAsset ? previewAsset.assetPath : null,
      previewModified: previewAsset ? previewAsset.modified : false,
      modifiedCount,
      totalAssets: allAssets.length
    };
  }).sort((a, b) => {
    // Sort playable characters with Selection Portrait first
    const aHasSel = a.portraits.some(p => p.priority === 1) ? 0 : 1;
    const bHasSel = b.portraits.some(p => p.priority === 1) ? 0 : 1;
    if (aHasSel !== bHasSel) return aHasSel - bHasSel;
    return a.displayName.localeCompare(b.displayName);
  });
}

function safeAssetPath(relPath) {
  if (!relPath || typeof relPath !== 'string') return null;
  if (!relPath.startsWith('TheOregonTrail/Content/')) return null;
  if (relPath.includes('..') || relPath.includes('\\')) return null;
  return relPath.replace(/\.uasset$/, '');
}

function overridePngPath(relNoExt) {
  const safe = relNoExt.replace(/[^A-Za-z0-9_]/g, '_');
  return path.join(OVERRIDES_PNG_DIR(), safe + '.png');
}

async function ensureExtracted(relNoExt) {
  const uassetPath = path.join(CACHE_DIR, relNoExt + '.uasset');
  const uexpPath = path.join(CACHE_DIR, relNoExt + '.uexp');
  const ubulkPath = path.join(CACHE_DIR, relNoExt + '.ubulk');
  if (!fs.existsSync(uassetPath) || !fs.existsSync(uexpPath)) {
    const baseName = path.basename(relNoExt);
    await runRepak(['unpack', '--include', `**/${baseName}.*`, '--output', CACHE_DIR, PAK_PATH]);
  }
  return { uassetPath, uexpPath, ubulkPath: fs.existsSync(ubulkPath) ? ubulkPath : null };
}

const parsedLocresCache = {};

async function ensureLocresParsed(fileId) {
  const info = LOCRES_FILES[fileId];
  if (!info) throw new Error('Unknown locres file');
  const fullPath = path.join(CACHE_DIR, info.relPath);
  if (!fs.existsSync(fullPath)) {
    await runRepak(['unpack', '--include', `**/${path.basename(info.relPath)}`, '--output', CACHE_DIR, PAK_PATH]);
  }
  if (!parsedLocresCache[fileId]) {
    const buf = fs.readFileSync(fullPath);
    parsedLocresCache[fileId] = { buf, parsed: parseLocres(buf) };
  }
  return parsedLocresCache[fileId];
}

function loadLocresEdits() {
  const file = LOCRES_EDITS_FILE();
  if (!fs.existsSync(file)) return { events: {}, game: {} };
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { events: data.events || {}, game: data.game || {} };
  } catch { return { events: {}, game: {} }; }
}

async function saveLocresEdits(allEdits) {
  fs.writeFileSync(LOCRES_EDITS_FILE(), JSON.stringify(allEdits, null, 2));
  for (const fileId of Object.keys(LOCRES_FILES)) {
    const info = LOCRES_FILES[fileId];
    const edits = allEdits[fileId] || {};
    const outPath = path.join(STAGING_DIR(), info.relPath);
    if (Object.keys(edits).length === 0) {
      if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
    } else {
      const { buf } = await ensureLocresParsed(fileId);
      const patched = patchLocres(buf, edits);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, patched);
    }
  }
}

function countStagedOverrides() {
  let count = 0;
  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.name.endsWith('.uexp')) count++;
    }
  }
  walk(STAGING_DIR());
  const edits = loadLocresEdits();
  count += Object.keys(edits.events).length + Object.keys(edits.game).length;
  const relCfg = loadRelConfig();
  if (relCfg.enabled && fs.existsSync(path.join(STAGING_DIR(), 'TheOregonTrail/Content/Events/Trigger/E_StartDay.json'))) {
    const pairCount = Object.values(relCfg.pairs || {}).filter(v => v && v !== 'none').length;
    count += Math.max(1, pairCount);
  }
  const base=getProfilePaths().base;
  return count + Number(!!mainJourney(base)) + stagedCampaigns(base).length;
}

// Validation shared by Stage and the editor's check: art, then a dry run of the database compiler.
function checkCampaign(project){
  validateCampaignArt(project,{cache:CACHE_DIR,pak:PAK_PATH,markers:mapEditorData(CACHE_DIR,PAK_PATH).markers});
  const camp=compileCampaign(project,null,CACHE_DIR,path.join(getProfilePaths().base,'native-ids'));
  checkPinSpacing(project,camp.legs,id=>(project.trail||[]).find(t=>t.id===id)?.name||id);
  compileCampaignStory(project,null,CACHE_DIR,camp);
  return camp;
}
// Refuse to build when another installed pack ships any file this build writes.
async function packConflicts(files,outPak,what){
  if(!fs.existsSync(MODS_DIR))return;
  const mine=new Set(files.map(f=>f.replace(/\\/g,'/').toLowerCase()));
  for(const entry of fs.readdirSync(MODS_DIR,{recursive:true})){
    const file=path.join(MODS_DIR,entry);
    if(!/\.pak$/i.test(entry)||file.toLowerCase()===outPak.toLowerCase())continue;
    const {stdout}=await runRepak(['list',file]);
    const hit=stdout.split(/\r?\n/).map(l=>l.trim().replace(/\\/g,'/')).find(l=>{const k=l.toLowerCase();return mine.has(k)||[...mine].some(m=>k.endsWith('/'+m))});
    if(hit)throw Error(what+' conflict with '+entry+' ('+hit.split('/').pop()+'). Disable the overlapping pack before building.');
  }
}
// Campaigns are staged alongside the main journey (active-journey.json), up to CAMPAIGN_SLOTS of them,
// in <profile>/active-campaigns.json. One build packs the main journey (a branch or any other mode)
// and every staged campaign together. Before this, a campaign took the main slot: such a staged
// campaign still counts as a staged campaign.
const CAMPAIGN_SLOTS=8;
function stagedCampaigns(base){
  const file=path.join(base,'active-campaigns.json');
  const list=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[];
  const main=selected(base);
  if(main?.mode==='campaign'&&!list.some(c=>c.id===main.id))list.unshift(main);
  return list;
}
function mainJourney(base){const p=selected(base);return p?.mode==='campaign'?null:p;}
function writeStagedCampaigns(base,list){
  const file=path.join(base,'active-campaigns.json');
  if(!list.length)return fs.rmSync(file,{force:true});
  fs.writeFileSync(file+'.tmp',JSON.stringify(list));fs.renameSync(file+'.tmp',file);
}

async function packProfile(outPak){
  const {base,staging}=getProfilePaths();
  const p=mainJourney(base), campaigns=stagedCampaigns(base);
  const temp=fs.mkdtempSync(path.join(base,'build-'));
  try{
    fs.cpSync(staging,temp,{recursive:true,filter:file=>{
      if(/^GameDB.*\.json$/i.test(path.basename(file))) throw Error('GameDB overrides are blocked.');
      return true;
    }});
    // Refresh legacy family staging in the disposable build before merging a journey.
    const familyConfig=loadRelConfig();
    if(familyConfig.enabled && fs.existsSync(path.join(temp,'TheOregonTrail/Content/Events/Trigger/E_StartDay.json')) && fs.existsSync(path.join(base,'relationships.json'))){
      await ensureRelationshipBaseFiles();
      compileRelationshipsToStaging({config:familyConfig,cacheDir:CACHE_DIR,stagingDir:temp});
    }
    let branch;
    if(p?.mode==='branch'){
      for(const entry of fs.readdirSync(MODS_DIR,{recursive:true})){
        const file=path.join(MODS_DIR,entry);
        if(!/\.pak$/i.test(entry)||file.toLowerCase()===outPak.toLowerCase())continue;
        const {stdout}=await runRepak(['list',file]);
        if(stdout.split(/\r?\n/).some(line=>[LAYOUT,BACKGROUND,...(Object.values(p.nativeMap?.towns||{}).some(t=>t.art)?[MARKERS]:[]),...(Object.values(p.nativeMap?.towns||{}).some(t=>t.bend)?[BASE_LAYOUT]:[])].some(asset=>line.toLowerCase().endsWith(asset.toLowerCase()+'.uexp')||line.toLowerCase().endsWith(asset.toLowerCase()+'.uasset'))))throw Error('Native map conflict with '+entry+'. Disable the overlapping pack before building.');
        if(/(GameDB.*\.json|ST_Database\.csv)$/im.test(stdout))throw Error('Native database conflict with '+entry+'. Disable the overlapping pack before building.');
      }
      branch=compileBranch(p,temp,CACHE_DIR,path.join(base,'native-ids'));
      branch.map=compileNativeMap(p,temp,CACHE_DIR,branch.ids,{pak:PAK_PATH});
    }else if(p){
      await ensureRelationshipBaseFiles();
      if(p.mode==='independent')compileTrailEvents(p,temp,CACHE_DIR);
      else if(p.mode==='atlas')buildAtlas(p,temp,CACHE_DIR);
      else if(p.mode==='native')nativeBuild(p,temp,CACHE_DIR);
      else compileJourney(campaign(p),temp,CACHE_DIR);
      if(p.mode!=='independent')writeMap(p,temp,CACHE_DIR,parseUexpTexture);
    }
    // Staged campaigns, in staging order, each appended to the database and shared tables the
    // branch (if any) and the earlier campaigns staged (native-campaign*.mjs).
    const built=[];
    for(const c of campaigns){
      const camp=compileCampaign(c,temp,CACHE_DIR,path.join(base,'native-ids'));
      const assets=compileCampaignAssets(c,camp,temp,CACHE_DIR,{pak:PAK_PATH});
      // Story scenes (campaign-story.mjs) join the morning event behind this campaign's own switch.
      const story=compileCampaignStory(c,temp,CACHE_DIR,camp);
      built.push({title:c.title,camp,files:[...camp.files,...assets.files,...(story?.files||[])],summary:{scenario:camp.scenario,scenes:story?.scenes||0,legs:assets.summary.legs.map(l=>({key:l.key,towns:l.order,curved:l.curved}))}});
    }
    const native=branch||built.length?{
      files:[...new Set([...(branch?[branch.dbfile,branch.csv,...branch.map.files]:[]),...built.flatMap(b=>b.files)])],
      commits:[branch?.commit,...built.map(b=>b.camp.commit)].filter(Boolean),
      result:{files:[],warnings:[],...(branch?.map||{}),campaigns:built.map(b=>({title:b.title,...b.summary}))},
    }:null;
    if(native)native.result.files=native.files;
    if(built.length)await packConflicts(native.files,outPak,built.length>1||branch?'Combined':'Campaign');
    isolateState(temp,CACHE_DIR,p?.mode==='independent');
    const family=installFamilyQuest(temp,CACHE_DIR);
    // Scene journeys, story trails and campaign scenes play on the morning event, which needs a quest of
    // its own to run outside Winter Migration (campaign-story.mjs). A staged family quest already is one.
    const story=installStoryQuest(temp,CACHE_DIR);
    registerFacts(temp);
    // Both add rows to the game database, and two packs with a database cannot be stacked.
    if((family||story)&&!native&&fs.existsSync(MODS_DIR)){
      for(const entry of fs.readdirSync(MODS_DIR,{recursive:true})){
        const file=path.join(MODS_DIR,entry);
        if(!/\.pak$/i.test(entry)||file.toLowerCase()===outPak.toLowerCase())continue;
        const {stdout}=await runRepak(['list',file]);
        if(/GameDB.*\.json$/im.test(stdout))throw Error(family?'Family quest database conflict with '+entry+'. Build the trail and family together in one profile.':'Journey database conflict with '+entry+'. Disable the overlapping pack, or build both together in one profile.');
      }
    }
    const trial=path.join(MODS_DIR,'NativeRoad_P.pak');
    const replaceTrial=p&&['atlas','native'].includes(p.mode)&&fs.existsSync(trial);
    if(replaceTrial&&createHash('sha256').update(fs.readFileSync(trial)).digest('hex')!=='38771cb8c57ad3d790a36c80cce3185b3aa682d8e73f2f12c56ac27a5b9ffca0')
      throw Error('An unknown NativeRoad_P.pak is installed. Resolve that overlapping map before building.');
    if(native){
      const testFile=outPak+'.'+path.basename(temp)+'.tmp';
      try{
        await runRepak(['pack','--version','V11',temp,testFile]);
        const verify=path.join(temp,'verified');
        await runRepak(['unpack','--output',verify,...native.files.flatMap(rel=>['--include',rel]),testFile]);
        for(const rel of native.files){
          if(!fs.readFileSync(path.join(verify,rel)).equals(fs.readFileSync(path.join(temp,rel))))throw Error('Native pack verification failed.');
        }
        for(const commit of native.commits)commit();
        fs.renameSync(testFile,outPak);
        return native.result;
      }finally{fs.rmSync(testFile,{force:true})}
    }else await runRepak(['pack','--version','V11',temp,outPak]);
    if(replaceTrial)fs.renameSync(trial,trial+'.'+Date.now()+'.disabled');
  } finally {fs.rmSync(temp,{recursive:true,force:true})}
}

function listProfiles() {
  return fs.readdirSync(PROFILES_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort((a, b) => (a === 'Default' ? -1 : b === 'Default' ? 1 : a.localeCompare(b)));
}

function normalizeStudioProject(input) {
  const obj = input && typeof input === 'object' ? input : {};
  const list = (v, max=300) => Array.isArray(v) ? v.slice(0,max).filter(x => x && typeof x === 'object') : [];
  return { schemaVersion: 8, nativeMap:obj.mode==='branch'?obj.nativeMap:undefined, campaign:obj.mode==='campaign'&&obj.campaign&&typeof obj.campaign==='object'?obj.campaign:undefined, legs:obj.mode==='campaign'?list(obj.legs,8):undefined, items:obj.mode==='campaign'&&Array.isArray(obj.items)&&obj.items.length?list(obj.items,40):undefined, cast:obj.mode==='campaign'&&Array.isArray(obj.cast)&&obj.cast.length?list(obj.cast,60):undefined, entryMiles:obj.entryMiles,exitMiles:obj.exitMiles,entryName:obj.entryName,exitName:obj.exitName,geometry:obj.geometry, places:list(obj.places), layout:obj.layout,road:obj.road, routes:list(obj.routes,1200), mode: ['trail','miles','routes','native','atlas','independent','branch','campaign'].includes(obj.mode)?obj.mode:'daily', title: String(obj.title || 'Untitled Journey').slice(0,120), description: String(obj.description || '').slice(0,2000), start: String(obj.start || 'Independence, Missouri').slice(0,120), destination: String(obj.destination || 'Oregon City').slice(0,120), story: list(obj.story), trail: list(obj.trail), scenes: list(obj.scenes), facts:Array.isArray(obj.facts)?list(obj.facts,60):undefined, map: obj.map && typeof obj.map === 'object' ? obj.map : { width: 800, height: 480, points: [] } };
}
function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const APP_MODE = process.argv.includes('--app');
let activeClients = 0;
let shutdownTimer = null;

function scheduleShutdownIfIdle() {
  if (!APP_MODE) return;
  clearTimeout(shutdownTimer);
  if (activeClients <= 0) {
    shutdownTimer = setTimeout(() => {
      if (activeClients <= 0) {
        console.log('App window closed — shutting down server.');
        process.exit(0);
      }
    }, 3000);
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = url.pathname;

    if (pathname === '/api/lifecycle') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      });
      res.write(':\n\n');
      activeClients++;
      clearTimeout(shutdownTimer);
      req.on('close', () => {
        activeClients = Math.max(0, activeClients - 1);
        scheduleShutdownIfIdle();
      });
      return;
    }

    if(pathname==='/api/native-map'&&req.method==='GET')return sendJson(res,200,mapEditorData(CACHE_DIR,PAK_PATH));
    if(pathname==='/api/campaign-catalog'&&req.method==='GET'){
      const info=mapEditorData(CACHE_DIR,PAK_PATH);
      const shotsIn=dir=>fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>f.endsWith('.jpg')).map(f=>f.slice(0,-4)):[];
      const pictures=shotsIn(SCENERY_DIR),backdrops=shotsIn(path.join(SCENERY_DIR,'empty'));
      itemPictures??=itemLooks(JSON.parse(fs.readFileSync(path.join(CACHE_DIR,'TheOregonTrail/Content/DB/GameDB.json'),'utf8')),CACHE_DIR,PAK_PATH);
      return sendJson(res,200,{...campaignCatalog(CACHE_DIR),looks:itemPictures,pictures,backdrops,...campaignArtCatalog(CACHE_DIR,PAK_PATH),markers:info.markers,node:{canvas:info.canvas,depart:info.custom.WagonDepartPoint,arrive:info.custom.WagonArrivePoint,half:info.half}});
    }
    // Pictures of road and town looks, taken in the lab (work/scenery-tour.mjs). They stay on this computer.
    if(pathname==='/api/scenery'&&req.method==='GET'){
      const kind=url.searchParams.get('kind'),id=url.searchParams.get('id'),empty=url.searchParams.has('empty')?'empty':''; // without the party: the stage editor's
      const list=kind==='road'?ROADS:kind==='town'?TOWNS:null;
      const file=list&&Object.hasOwn(list,id)?path.join(SCENERY_DIR,empty,kind+'-'+id+'.jpg'):null;
      if(!file||!fs.existsSync(file))return sendJson(res,404,{error:'No picture of this look yet.'});
      res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'no-cache'});
      return res.end(fs.readFileSync(file));
    }
    // People and objects for the stage editor: who there is with which poses, the frames of one pose, and its
    // sheet. Taken from the owner's own game files when first asked for; they stay on this computer.
    if(pathname.startsWith('/api/stage-')&&req.method==='GET'){
      stageArt??=stagePictures({cache:CACHE_DIR,pak:PAK_PATH,dir:STAGE_DIR,decode:decodeUexpToPng,props:PROPS});
      if(pathname==='/api/stage-looks')return sendJson(res,200,{looks:stageArt.looks(JSON.parse(fs.readFileSync(path.join(CACHE_DIR,'TheOregonTrail/Content/DB/GameDB.json'),'utf8')))});
      const what={look:url.searchParams.get('look'),pose:url.searchParams.get('pose'),prop:url.searchParams.get('prop')};
      if(pathname==='/api/stage-picture'){
        const art=stageArt.picture(what);
        return art?sendJson(res,200,{...art,sheets:art.sheets.length}):sendJson(res,404,{error:'No such picture.'});
      }
      const file=pathname==='/api/stage-sheet'?stageArt.sheet(what,Number(url.searchParams.get('n'))||0):null;
      if(!file)return sendJson(res,404,{error:'No such picture.'});
      res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'max-age=86400'});
      return res.end(fs.readFileSync(file));
    }
    if(pathname==='/api/campaign-check'&&req.method==='POST'){
      // Dry run of the campaign compiler: leg membership, or the first problem found.
      const incoming=JSON.parse((await readBody(req)).toString('utf8'));
      try{
        const camp=checkCampaign({...normalizeStudioProject({...incoming,mode:'campaign'}),id:String(incoming.id||'check')});
        return sendJson(res,200,{ok:true,legs:camp.legs.map(l=>({id:l.id,name:l.name||'',start:l.start,end:l.end,members:l.members,roads:l.routes.map(r=>r.id)}))});
      }catch(e){return sendJson(res,200,{ok:false,error:e.message})}
    }
    // Story scripts (story-import.mjs): the ones that come with the Studio, and reading one into a campaign
    // project. Nothing is saved here; the page adds the project as an unsaved draft.
    if(pathname==='/api/story-scripts'&&req.method==='GET')return sendJson(res,200,{scripts:listScripts(SCRIPTS_DIR)});
    if(pathname==='/api/story-import'&&req.method==='POST'){
      const {file,name,text}=JSON.parse((await readBody(req)).toString('utf8'));
      if(file&&!listScripts(SCRIPTS_DIR).some(s=>s.file===file))return sendJson(res,404,{error:'There is no script '+file+'.'});
      const script=file?fs.readFileSync(path.join(SCRIPTS_DIR,file),'utf8'):String(text||'');
      return sendJson(res,200,importStory(script,{cache:CACHE_DIR,file:file||String(name||''),check:p=>checkCampaign({...normalizeStudioProject(p),id:p.id})}));
    }
    // "In game" previews for the campaign editor (public/game-screens.js): the stock Journeys -> Travel
    // list, and a disposable real compile of a campaign's leg maps and card (campaign-preview.mjs).
    if(pathname==='/api/journey-menu'&&req.method==='GET'){
      try{return sendJson(res,200,journeyMenu(CACHE_DIR))}catch(e){return sendJson(res,500,{error:e.message})}
    }
    if(pathname==='/api/campaign-preview'&&req.method==='POST'){
      const incoming=JSON.parse((await readBody(req)).toString('utf8'));
      try{
        const project={...normalizeStudioProject({...incoming,mode:'campaign'}),id:String(incoming.id||'preview')};
        const tmp=path.join(getProfilePaths().base,'previews');fs.mkdirSync(tmp,{recursive:true});
        return sendJson(res,200,{ok:true,...campaignPreview(project,{cache:CACHE_DIR,pak:PAK_PATH,tmp,decode:decodeUexpToPng})});
      }catch(e){return sendJson(res,200,{ok:false,error:e.message})}
    }
    // Render in game (lab-render.mjs): the isolated lab plays the campaign with offscreen rendering.
    if(pathname==='/api/render-in-game'&&req.method==='GET'){
      const id=url.searchParams.get('id');
      if(id){const j=labRender.job(id);if(!j)return sendJson(res,404,{error:'No such render'});const {dir,...rest}=j;return sendJson(res,200,{...rest,elapsed:Math.round((Date.now()-j.started)/1000)})}
      return sendJson(res,200,{available:labRender.available(),busy:labRender.busy()});
    }
    if(pathname==='/api/render-in-game'&&req.method==='POST'){
      const incoming=JSON.parse((await readBody(req)).toString('utf8'));
      try{
        const project={...normalizeStudioProject({...incoming,mode:'campaign'}),id:String(incoming.id||'render')};
        checkCampaign(project);
        const job=labRender.start(project,path.join(getProfilePaths().base,'renders'));
        return sendJson(res,200,{ok:true,id:job.id});
      }catch(e){return sendJson(res,200,{ok:false,error:e.message})}
    }
    if(pathname==='/api/render-frame'&&req.method==='GET'){
      const file=labRender.frame(url.searchParams.get('id'),url.searchParams.get('name')||'');
      if(!file||!fs.existsSync(file))return sendJson(res,404,{error:'No such frame'});
      res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'max-age=3600'});return res.end(fs.readFileSync(file));
    }
    if(pathname==='/api/game-trail'&&req.method==='POST'){
      try{
        const input=JSON.parse((await readBody(req)).toString('utf8'));
        if(input.profile!==activeProfile)throw Error('Reload the active profile.');
        const file=path.join(process.env.STUDIO_WORKSPACE?WORKSPACE_DIR:path.join(__dirname,'work'),'game-trail.txt');
        fs.writeFileSync(file+'.tmp',gameTrail(input));
        fs.renameSync(file+'.tmp',file);
        return sendJson(res,200,{ok:true});
      }catch(e){return sendJson(res,400,{error:e.message})}
    }
    if(pathname==='/api/trail-meter' && req.method==='POST'){
      const dir=process.env.STUDIO_WORKSPACE?WORKSPACE_DIR:path.join(__dirname,'work');
      fs.writeFileSync(path.join(dir,'meter-request.txt'),String(Math.floor(Date.now()/1000)+6));
      const file=path.join(dir,'meter-output.txt');
      const stamp=fs.statSync(file,{throwIfNoEntry:false})?.mtimeMs;
      if(stamp && Date.now()-stamp<3000){
        const match=/^(\d+) (\d+(?:\.\d+)?)\s*$/.exec(fs.readFileSync(file,'utf8'));
        if(match)return sendJson(res,200,{session:match[1],miles:Number(match[2]),stamp});
      }
      return sendJson(res,200,null);
    }
    if(pathname==='/api/atlas'&&req.method==='POST'){
      const data=JSON.parse((await readBody(req)).toString('utf8'));
      try{return sendJson(res,200,plan(data,CACHE_DIR))}
      catch(error){return sendJson(res,400,{error:error.message})}
    }
    if(pathname==='/api/route-templates'){
      const db=JSON.parse(fs.readFileSync(path.join(CACHE_DIR,'TheOregonTrail/Content/DB/GameDB.json'),'utf8'));
      const templates=Object.entries(db.WaypointMaps).map(([id,map])=>({
        id,visual:map.VisualLink,
        links:Object.keys(db.WaypointConnections).filter(k=>k.startsWith(id+'#')).map(k=>k.split('#').slice(1)),
        roads:Object.keys(db.RouteWaypointMaps).filter(k=>k.split('#')[1]===id).map(k=>k.split('#')[0])
      })).filter(t=>t.links.length);
      for(const t of templates){
        try{
          t.positions=layout(CACHE_DIR,t.visual).points;
          t.details=t.roads.map(id=>({id,...db.Routes[id],activities:Object.keys(activities(db,id,CACHE_DIR))}));
        }catch{t.positions=null}
      }
      return sendJson(res,200,templates);
    }
    if(['/family-state.mjs','/family-dashboard.mjs','/scene-rules.mjs','/table-games.mjs','/item-rules.mjs','/stage-rules.mjs'].includes(pathname)){
      res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});
      return res.end(fs.readFileSync(path.join(__dirname,pathname==='/family-state.mjs'?'':'public',pathname.slice(1))));
    }
    if(pathname==='/api/relationships/readings'&&req.method==='GET'){
      try{
        const file=path.join(__dirname,'cache','family-live.json');
        const time=fs.statSync(file).mtimeMs;
        const values=JSON.parse(fs.readFileSync(file,'utf8'));
        if(Date.now()-time<8000&&Array.isArray(values)&&values.length===6&&values.every(Number.isSafeInteger))
          return sendJson(res,200,{time,values});
      }catch{}
      return sendJson(res,200,null);
    }
    // The game's own fonts for in-game previews, read from the player's install into the cache.
    if(pathname==='/api/game-font'&&req.method==='GET'){
      const file={Exo2:'FF_Exo2_Bold',PressStart2P:'FF_PressStart2P_Condensed'}[url.searchParams.get('name')];
      if(!file)return sendJson(res,404,{error:'Unknown font'});
      const rel='TheOregonTrail/Content/Fonts/'+file+'.ufont',local=path.join(CACHE_DIR,rel);
      if(!fs.existsSync(local)){
        if(!fs.existsSync(PAK_PATH))return sendJson(res,404,{error:'Game pak not found'});
        await runRepak(['unpack','-q','-f','-o',CACHE_DIR,'-i',rel,PAK_PATH]);
      }
      res.writeHead(200,{'Content-Type':'font/ttf','Cache-Control':'public, max-age=86400'});
      return res.end(fs.readFileSync(local));
    }
    if(pathname==='/workshop.js'||pathname==='/routes.js'||pathname==='/campaign-editor.js'||pathname==='/items-editor.js'||pathname==='/story-board.js'||pathname==='/game-screens.js'||pathname==='/route-board.js'||pathname==='/choice-panel.js'||pathname==='/story-play.js'||pathname==='/stage-editor.js'||pathname==='/story-import.js'){
      res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});
      return res.end(fs.readFileSync(path.join(__dirname,'public',pathname.slice(1))));
    }
    if (pathname === '/' || pathname === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(fs.readFileSync(path.join(__dirname, 'public', 'index.html')));
    }

    if (pathname === '/api/studio-projects' && req.method === 'GET') {
      const dir = path.join(getProfilePaths().base, 'studio-projects');
      fs.mkdirSync(dir, { recursive: true });
      const projects = fs.readdirSync(dir, { withFileTypes: true }).filter(x => x.isFile() && x.name.endsWith('.json')).map(x => {
        try { const data = JSON.parse(fs.readFileSync(path.join(dir, x.name), 'utf8')); return { id: path.basename(x.name, '.json'), ...data }; } catch { return null; }
      }).filter(Boolean).sort((a,b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      const base = getProfilePaths().base;
      const main = mainJourney(base);
      // stagedJourney: the staged copy, so the story map can show what changed since staging.
      return sendJson(res, 200, { projects, profile:activeProfile, staged:main?.id ?? null, campaigns:stagedCampaigns(base).map(c=>c.id), stagedJourney:main });
    }

    if (pathname === '/api/studio-projects' && req.method === 'POST') {
      const incoming = JSON.parse((await readBody(req)).toString('utf8'));
      if(incoming.profile!==activeProfile) throw Error('Reload the active profile.');
      const snapshot=path.join(getProfilePaths().base,'active-journey.json');
      const base=getProfilePaths().base;
      const stagedState=()=>({staged:mainJourney(base)?.id??null,campaigns:stagedCampaigns(base).map(c=>c.id)});
      if(incoming.action==='unstage'){
        // A staged campaign leaves the campaign list; anything else clears the main journey.
        const uid=String(incoming.id||'').trim().toLowerCase().replace(/[^a-z0-9_-]/g,'-').replace(/-+/g,'-').slice(0,64);
        const list=stagedCampaigns(base);
        if(list.some(c=>c.id===uid)){
          writeStagedCampaigns(base,list.filter(c=>c.id!==uid));
          if(selected(base)?.id===uid)fs.rmSync(snapshot,{force:true});
        }else fs.rmSync(snapshot,{force:true});
        return sendJson(res,200,{ok:true,...stagedState()});
      }
      for(const k of ['story','trail','scenes']) if(!Array.isArray(incoming[k])||incoming[k].length>300) throw Error('Up to 300 entries per section.');
      const clean = String(incoming.id || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-').slice(0,64);
      if (!clean) return sendJson(res, 400, { error: 'Project id is required' });
      if(incoming.title?.length>120||incoming.description?.length>2000||incoming.start?.length>120||incoming.destination?.length>120) throw Error('Use up to 120 characters for names and 2000 for the premise.');
      if(incoming.routes?.length>1200)throw Error('Maximum 1200 roads.');
      const project = normalizeStudioProject(incoming);
      if(incoming.action==='stage'){
        if(project.mode==='branch'){
          project.map.slot='';
          const catalog=mapEditorData(CACHE_DIR,PAK_PATH);
          for(const pin of Object.values(project.nativeMap?.towns||{})){
            if(pin.marker&&!catalog.markers.includes(pin.marker))throw Error('Unknown map marker '+pin.marker);
            if(pin.art)markerArt(pin.art);
            if(pin.bend&&![pin.bend.x,pin.bend.y].every(v=>Number.isFinite(v)&&v>=0&&v<=100))throw Error('Road bends must be inside the map.');
          }
          if(project.nativeMap?.pixels&&Buffer.from(project.nativeMap.pixels,'base64').length!==1024*668*4)throw Error('Invalid map background.');
          placeTowns(project);
          compileBranch({...project,id:clean},null,CACHE_DIR,path.join(getProfilePaths().base,'native-ids'));
        }else if(project.mode==='campaign'){project.map.slot='';checkCampaign({...project,id:clean});
        }else if(project.mode==='independent'){validateTrailEvents(project);project.map.slot='';}else{
        const game=campaign(project);
        if(game.mode==='atlas')plan(game,CACHE_DIR);
        else if(game.mode==='native')nativeBuild(game,null,CACHE_DIR);else validate(game);
        if(game.mode==='miles'||game.mode==='trail'){
          const check=routeConditions(CACHE_DIR), stops=distances(game);
          for(const scene of game.scenes){
            if(scene.stop&&!stops.has(scene.stop))throw Error('Missing stop for '+scene.title);
            check(stops.get(scene.stop)||0);
          }
        }
        if(project.map.slot&&incoming.pixels?.length!==Math.ceil(1024*668*4/3)*4)throw Error('Render map again before staging.');
        }
      }
      project.id = clean; project.updatedAt = new Date().toISOString();
      const dir = path.join(getProfilePaths().base, 'studio-projects'); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${clean}.json`), JSON.stringify(project, null, 2));
      if(incoming.action==='stage'&&project.mode==='campaign'){
        // Campaigns join the campaign list (same place when restaged), next to the main journey.
        const list=stagedCampaigns(base), at=list.findIndex(c=>c.id===clean);
        if(at<0&&list.length>=CAMPAIGN_SLOTS)throw Error('Up to '+CAMPAIGN_SLOTS+' campaigns can be staged together. Unstage one first.');
        if(at<0)list.push(project);else list[at]=project;
        writeStagedCampaigns(base,list);
        if(selected(base)?.id===clean)fs.rmSync(snapshot,{force:true});
      }else if(incoming.action==='stage') fs.writeFileSync(snapshot,JSON.stringify({...project,pixels:incoming.pixels}));
      return sendJson(res, 200, { ok: true, project, ...stagedState() });
    }
    if (pathname === '/api/config' && req.method === 'GET') {
      const modPakPath = path.join(MODS_DIR, MOD_PAK_NAME);
      return sendJson(res, 200, {
        gameDir: GAME_DIR,
        gameExeExists: fs.existsSync(GAME_EXE),
        pakExists: fs.existsSync(PAK_PATH),
        repakExists: fs.existsSync(REPAK_EXE),
        modInstalled: fs.existsSync(modPakPath),
        modPakPath,
        activeProfile,
        profiles: listProfiles(),
        stagedCount: countStagedOverrides(),
        categories: CATEGORIES.map(({ id, label, description }) => ({ id, label, description }))
      });
    }

    if (pathname === '/api/profiles' && req.method === 'POST') {
      const { name, cloneFrom } = JSON.parse((await readBody(req)).toString('utf8'));
      const clean = (name || '').trim().replace(/[^A-Za-z0-9 _-]/g, '');
      if (!clean) return sendJson(res, 400, { error: 'Invalid profile name' });
      const dest = path.join(PROFILES_DIR, clean);
      if (fs.existsSync(dest)) return sendJson(res, 400, { error: 'Profile already exists' });
      getProfilePaths(clean);
      if (cloneFrom && fs.existsSync(path.join(PROFILES_DIR, cloneFrom))) {
        fs.cpSync(path.join(PROFILES_DIR, cloneFrom), dest, { recursive: true });
      }
      activeProfile = clean;
      fs.writeFileSync(ACTIVE_PROFILE_FILE, activeProfile);
      return sendJson(res, 200, { ok: true, activeProfile, profiles: listProfiles() });
    }

    if (pathname === '/api/profiles/select' && req.method === 'POST') {
      const { name } = JSON.parse((await readBody(req)).toString('utf8'));
      if (!name || !fs.existsSync(path.join(PROFILES_DIR, name))) {
        return sendJson(res, 400, { error: 'Profile not found' });
      }
      activeProfile = name;
      fs.writeFileSync(ACTIVE_PROFILE_FILE, activeProfile);
      return sendJson(res, 200, { ok: true, activeProfile, stagedCount: countStagedOverrides() });
    }

    if (pathname === '/api/profiles' && req.method === 'DELETE') {
      const name = url.searchParams.get('name');
      if (!name || name === 'Default' || name === activeProfile) {
        return sendJson(res, 400, { error: 'Cannot delete Default or active profile' });
      }
      const p = path.join(PROFILES_DIR, name);
      if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
      return sendJson(res, 200, { ok: true, profiles: listProfiles() });
    }

    if (pathname === '/api/changes' && req.method === 'GET') {
      const textures = [];
      const root = STAGING_DIR();
      function walk(dir) {
        if (!fs.existsSync(dir)) return;
        for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, ent.name);
          if (ent.isDirectory()) walk(full);
          else if (ent.name.endsWith('.uexp')) {
            const relNoExt = path.relative(root, full).replace(/\\/g, '/').slice(0, -'.uexp'.length);
            textures.push({
              assetPath: relNoExt,
              name: path.basename(relNoExt),
              displayName: path.basename(relNoExt).replace(/^T_/, '').replace(/_/g, ' '),
              folder: path.dirname(relNoExt).replace('TheOregonTrail/Content/', '')
            });
          }
        }
      }
      walk(root);
      const edits = loadLocresEdits();
      const textEdits = [];
      for (const fileId of ['events', 'game']) {
        const fileEdits = edits[fileId] || {};
        if (Object.keys(fileEdits).length === 0) continue;
        const { parsed } = await ensureLocresParsed(fileId);
        for (const [idxStr, newText] of Object.entries(fileEdits)) {
          const idx = Number(idxStr);
          const entry = parsed.entries.find(e => e.index === idx);
          textEdits.push({
            fileId,
            index: idx,
            key: entry ? entry.key : `#${idx}`,
            original: parsed.strings[idx]?.text ?? '',
            current: newText
          });
        }
      }
      const relCfg = loadRelConfig();
      const relationships = relCfg.enabled
        ? Object.entries(relCfg.pairs || {})
            .filter(([, v]) => v && v !== 'none' && RELATIONSHIP_TYPES[v])
            .map(([k, v]) => {
              const [a, b] = k.split('_').map(Number);
              return {
                pairKey: k,
                type: v,
                label: `${relCfg.slotLabels?.[a] || 'Slot ' + (a + 1)} ↔ ${relCfg.slotLabels?.[b] || 'Slot ' + (b + 1)}: ${RELATIONSHIP_TYPES[v].icon} ${RELATIONSHIP_TYPES[v].label}`
              };
            })
        : [];
      return sendJson(res, 200, { activeProfile, textures, textEdits, relationships, journey:selected(getProfilePaths().base)?.title });
    }

    if (pathname === '/api/relationships' && req.method === 'GET') {
      const livePath = path.join(__dirname, 'cache', 'live_screen.json');
      let liveGame = { connected: false, partyActors: [] };
      if (fs.existsSync(livePath)) {
        try {
          const ld = JSON.parse(fs.readFileSync(livePath, 'utf8'));
          liveGame = {
            connected: (Date.now() - (ld.timestamp || 0)) < 8000,
            partyActors: ld.partyActors || []
          };
        } catch {}
      }
      return sendJson(res, 200, {
        types: Object.values(RELATIONSHIP_TYPES),
        backstories: BACKSTORY_HOOKS,
        config: loadRelConfig(),
        liveGame
      });
    }

    if (pathname === '/api/relationships/graph' && req.method === 'GET') {
      return sendJson(res, 200, buildStoryNodeGraphs(loadRelConfig()));
    }

    if (pathname === '/api/relationships/node-text' && req.method === 'POST') {
      const { stringKey, text } = JSON.parse((await readBody(req)).toString('utf8'));
      if (!stringKey || typeof stringKey !== 'string') {
        return sendJson(res, 400, { error: 'Missing stringKey' });
      }
      const cur = loadRelConfig();
      cur.enabled = true;
      cur.customStrings = cur.customStrings || {};
      if (!text || !text.trim()) delete cur.customStrings[stringKey];
      else cur.customStrings[stringKey] = text;
      fs.writeFileSync(REL_CONFIG_FILE(), JSON.stringify(cur, null, 2));
      await ensureRelationshipBaseFiles();
      const result = compileRelationshipsToStaging({
        config: cur,
        cacheDir: CACHE_DIR,
        stagingDir: STAGING_DIR()
      });
      return sendJson(res, 200, {
        ok: true,
        result,
        graph: buildStoryNodeGraphs(cur),
        stagedCount: countStagedOverrides()
      });
    }

    if (pathname === '/api/relationships' && req.method === 'POST') {
      const incoming = JSON.parse((await readBody(req)).toString('utf8'));
      const base = structuredClone(DEFAULT_REL_CONFIG);
      const prev = loadRelConfig();
      const merged = {
        ...base,
        ...incoming,
        customStrings: { ...(prev.customStrings || {}), ...(incoming.customStrings || {}) },
        personalities: Array.isArray(incoming.personalities) && incoming.personalities.length === 4
          ? incoming.personalities.map((p, idx) => ({ ...base.personalities[idx], ...p }))
          : base.personalities,
        slotCharacters: Array.isArray(incoming.slotCharacters) && incoming.slotCharacters.length === 4
          ? incoming.slotCharacters
          : (prev.slotCharacters || base.slotCharacters),
        sideActivities: { ...base.sideActivities, ...(incoming.sideActivities || {}) },
        pairs: { ...base.pairs, ...(incoming.pairs || {}) }
      };
      fs.writeFileSync(REL_CONFIG_FILE(), JSON.stringify(merged, null, 2));
      await ensureRelationshipBaseFiles();
      const result = compileRelationshipsToStaging({
        config: merged,
        cacheDir: CACHE_DIR,
        stagingDir: STAGING_DIR()
      });
      return sendJson(res, 200, { ok: true, result, stagedCount: countStagedOverrides() });
    }

    if (pathname === '/api/relationships' && req.method === 'DELETE') {
      const clean = { ...structuredClone(DEFAULT_REL_CONFIG), enabled: false };
      fs.writeFileSync(REL_CONFIG_FILE(), JSON.stringify(clean, null, 2));
      compileRelationshipsToStaging({ config: clean, cacheDir: CACHE_DIR, stagingDir: STAGING_DIR() });
      return sendJson(res, 200, { ok: true, stagedCount: countStagedOverrides() });
    }

    if (pathname === '/api/live-screen' && req.method === 'GET') {
      const livePath = path.join(__dirname, 'cache', 'live_screen.json');
      if (!fs.existsSync(livePath)) {
        return sendJson(res, 200, { connected: false, timestamp: 0, items: [], meshes: [] });
      }
      let data;
      try {
        data = JSON.parse(fs.readFileSync(livePath, 'utf8'));
      } catch {
        return sendJson(res, 200, { connected: false, timestamp: 0, items: [], meshes: [] });
      }
      const ageMs = Date.now() - (data.timestamp || 0);
      const connected = ageMs < 8000;
      const texNames = new Set(data.textures || []);
      const files = listPakFiles();
      const matched = [];
      const seen = new Set();

      for (const f of files) {
        if (!f.endsWith('.uasset') || !f.startsWith('TheOregonTrail/Content/')) continue;
        const relNoExt = f.slice(0, -'.uasset'.length);
        const baseName = path.basename(relNoExt);
        if (texNames.has(baseName) && !seen.has(relNoExt)) {
          seen.add(relNoExt);
          const folder = path.dirname(relNoExt).replace('TheOregonTrail/Content/', '');
          matched.push({
            assetPath: relNoExt,
            name: baseName,
            displayName: baseName.replace(/^T_/, '').replace(/_/g, ' '),
            folder,
            modified: fs.existsSync(path.join(STAGING_DIR(), relNoExt + '.uexp'))
          });
        }
      }
      matched.sort((a, b) => a.folder.localeCompare(b.folder) || a.displayName.localeCompare(b.displayName));
      return sendJson(res, 200, {
        connected,
        ageMs,
        timestamp: data.timestamp || 0,
        items: matched,
        meshes: (data.meshes || []).sort()
      });
    }

    if (pathname === '/api/characters' && req.method === 'GET') {
      const chars = buildCharacterGroups();
      return sendJson(res, 200, { characters: chars });
    }

    if (pathname === '/api/assets' && req.method === 'GET') {
      const catId = url.searchParams.get('category') || 'selection';
      const cat = CATEGORIES.find(c => c.id === catId) || CATEGORIES[0];
      const files = listPakFiles();
      const items = files
        .filter(f => f.endsWith('.uasset') && cat.match(f))
        .map(f => {
          const relNoExt = f.slice(0, -'.uasset'.length);
          const baseName = path.basename(relNoExt);
          const folder = path.dirname(relNoExt).replace('TheOregonTrail/Content/', '');
          const stagedUexp = path.join(STAGING_DIR(), relNoExt + '.uexp');
          return {
            assetPath: relNoExt,
            name: baseName,
            displayName: baseName.replace(/^T_(Common_Character_|Common_ButtonIcon_|Dialog_Character_|HUD_Character_|TravelParty_Character_)?/, '').replace(/_/g, ' '),
            folder,
            modified: fs.existsSync(stagedUexp)
          };
        })
        .sort((a, b) => a.displayName.localeCompare(b.displayName));
      const folders = [...new Set(items.map(i => i.folder))].sort();
      return sendJson(res, 200, { category: { id: cat.id, label: cat.label, description: cat.description }, folders, items });
    }

    if (pathname === '/api/texture' && req.method === 'GET') {
      const relNoExt = safeAssetPath(url.searchParams.get('path'));
      if (!relNoExt) return sendJson(res, 400, { error: 'Invalid asset path' });

      const { uexpPath, ubulkPath } = await ensureExtracted(relNoExt);
      const { png, width, height, format } = decodeUexpToPng(uexpPath, ubulkPath);
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'X-Texture-Width': String(width),
        'X-Texture-Height': String(height),
        'X-Texture-Format': format,
        'Cache-Control': 'public, max-age=3600'
      });
      return res.end(png);
    }

    if (pathname === '/api/override' && req.method === 'GET') {
      const relNoExt = safeAssetPath(url.searchParams.get('path'));
      if (!relNoExt) return sendJson(res, 400, { error: 'Invalid asset path' });
      const p = overridePngPath(relNoExt);
      if (fs.existsSync(p)) {
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
        return res.end(fs.readFileSync(p));
      }
      // Fallback: decode staged .uexp/.ubulk directly so modified images NEVER show a broken icon
      const stagedUexp = path.join(STAGING_DIR(), relNoExt + '.uexp');
      const stagedUbulk = path.join(STAGING_DIR(), relNoExt + '.ubulk');
      if (fs.existsSync(stagedUexp)) {
        const { png } = decodeUexpToPng(stagedUexp, stagedUbulk);
        fs.writeFileSync(p, png);
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
        return res.end(png);
      }
      res.writeHead(404);
      return res.end();
    }

    if (pathname === '/api/override' && req.method === 'POST') {
      const relNoExt = safeAssetPath(url.searchParams.get('path'));
      if (!relNoExt) return sendJson(res, 400, { error: 'Invalid asset path' });

      const rgba = await readBody(req);
      const { uassetPath, uexpPath, ubulkPath } = await ensureExtracted(relNoExt);
      const uexpBuf = Buffer.from(fs.readFileSync(uexpPath));
      const ubulkBuf = ubulkPath ? Buffer.from(fs.readFileSync(ubulkPath)) : null;
      const { format, mips, width, height } = parseUexpTexture(uexpBuf);

      if (rgba.length !== width * height * 4) {
        return sendJson(res, 400, { error: `Expected ${width * height * 4} RGBA bytes (${width}x${height}), got ${rgba.length}` });
      }

      for (const mip of mips) {
        if (!mip.isInline && !ubulkBuf) continue;
        const mipRgba = (mip.width === width && mip.height === height)
          ? rgba
          : downsampleRGBA(rgba, width, height, mip.width, mip.height);

        let encoded;
        if (format === 'PF_B8G8R8A8') {
          encoded = Buffer.alloc(mip.elemCount);
          for (let i = 0; i < mip.elemCount; i += 4) {
            encoded[i] = mipRgba[i + 2];
            encoded[i + 1] = mipRgba[i + 1];
            encoded[i + 2] = mipRgba[i];
            encoded[i + 3] = mipRgba[i + 3];
          }
        } else if (format === 'PF_DXT5') {
          encoded = encodeDXT(mipRgba, mip.width, mip.height, true);
        } else if (format === 'PF_DXT1') {
          encoded = encodeDXT(mipRgba, mip.width, mip.height, false);
        } else if (format === 'PF_G8') {
          encoded = Buffer.alloc(mip.width * mip.height);
          for (let i = 0; i < encoded.length; i++) {
            encoded[i] = Math.round(0.299 * mipRgba[i * 4] + 0.587 * mipRgba[i * 4 + 1] + 0.114 * mipRgba[i * 4 + 2]);
          }
        }
        if (encoded.length !== mip.elemCount) {
          throw new Error(`Encoded mip size mismatch (${encoded.length} != ${mip.elemCount})`);
        }
        if (mip.isInline) {
          encoded.copy(uexpBuf, mip.dataOffset);
        } else if (ubulkBuf && mip.offsetInFile + mip.elemCount <= ubulkBuf.length) {
          encoded.copy(ubulkBuf, mip.offsetInFile);
        }
      }

      const outUasset = path.join(STAGING_DIR(), relNoExt + '.uasset');
      const outUexp = path.join(STAGING_DIR(), relNoExt + '.uexp');
      const outUbulk = path.join(STAGING_DIR(), relNoExt + '.ubulk');
      fs.mkdirSync(path.dirname(outUasset), { recursive: true });
      fs.copyFileSync(uassetPath, outUasset);
      fs.writeFileSync(outUexp, uexpBuf);
      if (ubulkBuf) fs.writeFileSync(outUbulk, ubulkBuf);

      fs.writeFileSync(overridePngPath(relNoExt), encodePNG(rgba, width, height));
      return sendJson(res, 200, { ok: true, width, height, format, stagedCount: countStagedOverrides() });
    }

    if (pathname === '/api/override' && req.method === 'DELETE') {
      const relNoExt = safeAssetPath(url.searchParams.get('path'));
      if (!relNoExt) return sendJson(res, 400, { error: 'Invalid asset path' });
      for (const p of [
        path.join(STAGING_DIR(), relNoExt + '.uasset'),
        path.join(STAGING_DIR(), relNoExt + '.uexp'),
        path.join(STAGING_DIR(), relNoExt + '.ubulk'),
        overridePngPath(relNoExt)
      ]) {
        if (fs.existsSync(p)) fs.unlinkSync(p);
      }
      return sendJson(res, 200, { ok: true, stagedCount: countStagedOverrides() });
    }

    if (pathname === '/api/locres' && req.method === 'GET') {
      const fileId = url.searchParams.get('file') || 'events';
      const q = (url.searchParams.get('q') || '').trim().toLowerCase();
      const modOnly = url.searchParams.get('modified') === '1';
      const offset = Number(url.searchParams.get('offset') || 0);
      const limit = Math.min(200, Number(url.searchParams.get('limit') || 80));

      const { parsed } = await ensureLocresParsed(fileId);
      const edits = loadLocresEdits()[fileId] || {};

      let list = parsed.entries;
      if (modOnly) {
        list = list.filter(e => Object.prototype.hasOwnProperty.call(edits, e.index));
      }
      if (q) {
        list = list.filter(e => {
          const cur = Object.prototype.hasOwnProperty.call(edits, e.index) ? edits[e.index] : e.text;
          return cur.toLowerCase().includes(q) || e.text.toLowerCase().includes(q) ||
                 e.key.toLowerCase().includes(q) || e.ns.toLowerCase().includes(q);
        });
      }

      const slice = list.slice(offset, offset + limit).map(e => {
        const modified = Object.prototype.hasOwnProperty.call(edits, e.index);
        return {
          ns: e.ns,
          key: e.key,
          index: e.index,
          original: e.text,
          current: modified ? edits[e.index] : e.text,
          modified
        };
      });
      return sendJson(res, 200, {
        fileId,
        total: list.length,
        modifiedCount: Object.keys(edits).length,
        items: slice
      });
    }

    if (pathname === '/api/locres/edit' && req.method === 'POST') {
      const body = JSON.parse((await readBody(req)).toString('utf8'));
      const { fileId, index, text } = body;
      if (!LOCRES_FILES[fileId] || typeof index !== 'number' || typeof text !== 'string') {
        return sendJson(res, 400, { error: 'Invalid locres edit payload' });
      }
      const { parsed } = await ensureLocresParsed(fileId);
      const allEdits = loadLocresEdits();
      const orig = parsed.strings[index]?.text ?? '';
      if (text === orig) delete allEdits[fileId][index];
      else allEdits[fileId][index] = text;
      await saveLocresEdits(allEdits);
      return sendJson(res, 200, { ok: true, stagedCount: countStagedOverrides() });
    }

    if (pathname === '/api/locres/edit' && req.method === 'DELETE') {
      const fileId = url.searchParams.get('file');
      const index = Number(url.searchParams.get('index'));
      if (!LOCRES_FILES[fileId]) return sendJson(res, 400, { error: 'Invalid file' });
      const allEdits = loadLocresEdits();
      delete allEdits[fileId][index];
      await saveLocresEdits(allEdits);
      return sendJson(res, 200, { ok: true, stagedCount: countStagedOverrides() });
    }

    if (pathname === '/api/locres/tree' && req.method === 'GET') {
      const q = (url.searchParams.get('q') || '').trim().toLowerCase();
      const catFilter = url.searchParams.get('cat') || 'all';
      const modOnly = url.searchParams.get('modified') === '1';

      const { parsed } = await ensureLocresParsed('events');
      const edits = loadLocresEdits().events || {};

      // Smart Event ID extraction so E_General_17_S_Heroic1 and E_General_17_Title stay in the same event!
      function extractEventId(key) {
        const clean = key.replace(/_S_[^_]+$/, '');
        const m = clean.match(/^(E_(?:Q|S|CT|Way|Loc)_[A-Za-z0-9]+(?:_[0-9]+)?)/);
        if (m) return m[1];
        const m2 = clean.match(/^(E_[A-Za-z0-9]+_[0-9]+)/);
        if (m2) return m2[1];
        const parts = clean.split('_');
        return parts.length > 2 ? parts.slice(0, -1).join('_') : clean;
      }

      function getEventCategory(id) {
        if (/^E_General/i.test(id)) return 'general';
        if (/^E_Q_/i.test(id)) return 'quest';
        if (/^E_(Way|Loc)_/i.test(id)) return 'waypoint';
        if (/^E_S_/i.test(id)) return 'story';
        return 'other';
      }

      function getBranchName(nodeKey) {
        if (/^ResultFight/i.test(nodeKey)) return 'Fight Branch';
        if (/^ResultTalkDown/i.test(nodeKey)) return 'Talk Down / Negotiate Branch';
        if (/^ResultShot/i.test(nodeKey)) return 'Shot / Combat Branch';
        if (/^ResultPoor/i.test(nodeKey)) return 'Low Funds Branch';
        if (/^ResultSkill/i.test(nodeKey)) return 'Skill Check Branch';
        if (/SkillSuccess|EventSuccess|Success/i.test(nodeKey)) return 'Success Outcome';
        if (/SkillFail|EventFail|Fail/i.test(nodeKey)) return 'Failure Outcome';
        if (/^Leave/i.test(nodeKey)) return 'Leave / Decline Branch';
        const m = nodeKey.match(/^(Result[A-Za-z]+?)\d/);
        if (m && m[1] !== 'Result') return m[1].replace(/^Result/, '') + ' Branch';
        return 'General Outcome';
      }

      const groups = new Map();
      for (const e of parsed.entries) {
        const groupId = extractEventId(e.key);
        const nodeKey = e.key.startsWith(groupId + '_') ? e.key.slice(groupId.length + 1) : e.key;
        const modified = Object.prototype.hasOwnProperty.call(edits, e.index);
        const current = modified ? edits[e.index] : e.text;
        const node = { key: e.key, nodeKey, index: e.index, original: e.text, current, modified };

        if (!groups.has(groupId)) {
          groups.set(groupId, {
            id: groupId,
            category: getEventCategory(groupId),
            titleNode: null,
            cast: [],
            opening: [],
            prompts: [],
            choices: [],
            outcomes: [],
            bubbles: [],
            hasModified: false,
            totalNodes: 0
          });
        }
        const g = groups.get(groupId);
        if (modified) g.hasModified = true;
        g.totalNodes++;

        if (/^Title$/i.test(nodeKey)) {
          g.titleNode = node;
        } else if (/^(NPC|Name)\d*$/i.test(nodeKey) || /^NPCName/i.test(nodeKey)) {
          g.cast.push(node);
        } else if (/^S_|Bubble|Surprise/i.test(nodeKey)) {
          g.bubbles.push(node);
        } else if (/MenuOption|^Option|Choice|Btn|Button/i.test(nodeKey)) {
          g.choices.push(node);
        } else if (/^Menu/i.test(nodeKey)) {
          g.prompts.push(node);
        } else if (/Result|Success|Fail|Leave|End|Reward/i.test(nodeKey)) {
          g.outcomes.push({ ...node, branch: getBranchName(nodeKey) });
        } else {
          g.opening.push(node);
        }
      }

      const naturalSort = (a, b) => a.nodeKey.localeCompare(b.nodeKey, undefined, { numeric: true });
      let list = [...groups.values()].map(g => {
        g.cast.sort(naturalSort);
        g.opening.sort(naturalSort);
        g.prompts.sort(naturalSort);
        g.choices.sort(naturalSort);
        g.outcomes.sort(naturalSort);
        g.bubbles.sort(naturalSort);
        const branchMap = new Map();
        for (const o of g.outcomes) {
          if (!branchMap.has(o.branch)) branchMap.set(o.branch, []);
          branchMap.get(o.branch).push(o);
        }
        const branches = [...branchMap.entries()].map(([name, nodes]) => ({ name, nodes }));
        return {
          id: g.id,
          category: g.category,
          title: g.titleNode ? g.titleNode.current : g.id.replace(/^E_/, '').replace(/_/g, ' '),
          titleNode: g.titleNode,
          cast: g.cast,
          opening: g.opening,
          prompts: g.prompts,
          choices: g.choices,
          branches,
          bubbles: g.bubbles,
          hasModified: g.hasModified,
          totalNodes: g.totalNodes
        };
      });

      if (catFilter !== 'all') list = list.filter(g => g.category === catFilter);
      if (modOnly) list = list.filter(g => g.hasModified);
      if (q) {
        list = list.filter(g => {
          if (g.title.toLowerCase().includes(q) || g.id.toLowerCase().includes(q)) return true;
          const all = [g.titleNode, ...g.cast, ...g.opening, ...g.prompts, ...g.choices, ...g.bubbles, ...g.branches.flatMap(b => b.nodes)].filter(Boolean);
          return all.some(n => n.current.toLowerCase().includes(q) || n.original.toLowerCase().includes(q));
        });
      }

      // Sort events with titles and choices first so the list is immediately useful
      list.sort((a, b) => {
        const aScore = (a.titleNode ? 0 : 2) + (a.choices.length > 0 ? 0 : 1);
        const bScore = (b.titleNode ? 0 : 2) + (b.choices.length > 0 ? 0 : 1);
        if (aScore !== bScore) return aScore - bScore;
        return a.title.localeCompare(b.title);
      });

      return sendJson(res, 200, {
        totalEvents: list.length,
        modifiedCount: Object.keys(edits).length,
        events: list
      });
    }

    if (pathname === '/api/locres/replace-all' && req.method === 'POST') {
      const body = JSON.parse((await readBody(req)).toString('utf8'));
      const { find, replace, scope = 'both', wholeWord = true, caseSensitive = false, dryRun = false } = body;
      if (!find || typeof find !== 'string') return sendJson(res, 400, { error: 'Missing find text' });

      const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = wholeWord ? `\\b${escaped}\\b` : escaped;
      const re = new RegExp(pattern, caseSensitive ? 'g' : 'gi');

      const targetFiles = scope === 'both' ? ['events', 'game'] : [scope];
      const allEdits = loadLocresEdits();
      let matchedStrings = 0;

      for (const fileId of targetFiles) {
        const { parsed } = await ensureLocresParsed(fileId);
        const edits = allEdits[fileId] || {};
        for (let i = 0; i < parsed.strings.length; i++) {
          const cur = Object.prototype.hasOwnProperty.call(edits, i) ? edits[i] : parsed.strings[i].text;
          if (!cur || !re.test(cur)) continue;
          re.lastIndex = 0;
          matchedStrings++;
          if (!dryRun) {
            const updated = cur.replace(re, replace ?? '');
            if (updated === parsed.strings[i].text) delete edits[i];
            else edits[i] = updated;
          }
        }
        allEdits[fileId] = edits;
      }

      if (!dryRun && matchedStrings > 0) {
        await saveLocresEdits(allEdits);
      }
      return sendJson(res, 200, { ok: true, matchedStrings, dryRun, stagedCount: countStagedOverrides() });
    }

    if (pathname === '/api/locres/names' && req.method === 'GET') {
      const { parsed } = await ensureLocresParsed('events');
      const edits = loadLocresEdits().events || {};
      const nameCounts = new Map();
      for (const e of parsed.entries) {
        if (/_(NPC|NPCName|Name)\d*$/i.test(e.key)) {
          const val = (Object.prototype.hasOwnProperty.call(edits, e.index) ? edits[e.index] : e.text).trim();
          if (val && val.length >= 2 && val.length <= 32 && !val.includes('{')) {
            nameCounts.set(val, (nameCounts.get(val) || 0) + 1);
          }
        }
      }
      const names = [...nameCounts.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
      return sendJson(res, 200, { names });
    }

    if (pathname === '/api/build-mod' && req.method === 'POST') {
      const staged = countStagedOverrides();
      if (staged === 0) return sendJson(res, 400, { error: 'No modified assets to pack yet.' });
      fs.mkdirSync(MODS_DIR, { recursive: true });
      const outPak = path.join(MODS_DIR, MOD_PAK_NAME);
      const nativeMap=await packProfile(outPak);
      const size = fs.statSync(outPak).size;
      return sendJson(res, 200, { ok: true, outPak, size, stagedCount: staged, nativeMap });
    }

    if (pathname === '/api/launch-game' && req.method === 'POST') {
      if (!fs.existsSync(GAME_EXE)) return sendJson(res, 400, { error: `Game executable not found: ${GAME_EXE}` });
      const staged = countStagedOverrides();
      let nativeMap;
      if (staged > 0) {
        fs.mkdirSync(MODS_DIR, { recursive: true });
        const outPak = path.join(MODS_DIR, MOD_PAK_NAME);
        nativeMap=await packProfile(outPak);
      }
      const child = spawn(GAME_EXE, [], { cwd: GAME_DIR, detached: true, stdio: 'ignore' });
      child.unref();
      return sendJson(res, 200, { ok: true, launched: GAME_EXE, built: staged > 0, nativeMap });
    }

    if (pathname === '/api/uninstall-mod' && req.method === 'DELETE') {
      const outPak = path.join(MODS_DIR, MOD_PAK_NAME);
      if (fs.existsSync(outPak)) fs.unlinkSync(outPak);
      return sendJson(res, 200, { ok: true, modInstalled: false });
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    console.error(err);
    sendJson(res, 500, { error: err.message });
  }
});

server.on('error', err => {
  if (err.code === 'EADDRINUSE' && APP_MODE) {
    process.exit(0);
  }
  throw err;
});

server.listen(PORT, () => {
  console.log(`Oregon Trail Mod Studio running at http://localhost:${PORT}`);
  if (APP_MODE) {
    shutdownTimer = setTimeout(() => {
      if (activeClients <= 0) process.exit(0);
    }, 15000);
  }
});

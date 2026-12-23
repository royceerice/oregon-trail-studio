// Probe expectations shared by the lab builds (native-map-lab.mjs, native-campaign-lab.mjs and
// native-combined-lab.mjs), so a combined pack is checked exactly like each build on its own.
import fs from 'node:fs';
import path from 'node:path';
import {readPackage, dataTableRows, simplify} from '../map-asset.mjs';
import {demoCardArt, demoMarkerArt} from './campaign-card-demo.mjs';
import {downstream} from '../campaign-story.mjs';
import {artSize} from '../public/item-rules.mjs';

const STOCK_DB = 'cache/extracted/TheOregonTrail/Content/DB/GameDB.json';
const MARKER_TABLE = 'TheOregonTrail/Content/DataTables/DT_LegLocationVisuals';

// --- native branch (work/test-map.ps1, map-verify.mjs) -----------------------------------------
// Generated demo pin: a 72x96 teardrop with a white centre and transparent surroundings.
export function demoPin(w = 72, h = 96) {
  const px = Buffer.alloc(w * h * 4), r = w / 2 - 3, cx = w / 2, cy = r + 3;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x + .5 - cx, dy = y + .5 - cy, d = Math.hypot(dx, dy), below = y + .5 > cy;
    const half = below ? r * Math.max(0, 1 - (y + .5 - cy) / (h - 2 - cy)) : r;
    if (below ? Math.abs(dx) > half : d > r) continue;
    const edge = below ? half - Math.abs(dx) < 3 : r - d < 3;
    px.set(d < r * .4 ? [250, 245, 230, 255] : edge ? [60, 20, 10, 255] : [190, 40, 30, 255], (y * w + x) * 4);
  }
  return {width: w, height: h, pixels: px.toString('base64')};
}
// Demo map options (in memory only) for the Ash Ford branch: an explicit position with a shipped
// marker, generated pin art, and bends on the roads into Ash Ford and Cedar Camp, both driven by the probe.
export const demoMapOptions = () => ({towns: {ash: {x: 52, y: 70, marker: 'Leg1_KansasRiverCrossing', bend: {x: 65.6, y: 83.7}}, cedar: {art: demoPin(), bend: {x: 84.2, y: 71.7}}}});

// Expectations for the headless map probe. Node labels come from the game's own text widgets.
// The departures and stops are those of the Ash Ford branch (towns cedar, ash, ridge).
export function mapExpect(project, branch, map, pack) {
  const lines = [], patterns = [];
  for (const o of map.order) if (o.label) patterns.push(`node ${o.index} ${o.node} .*label=${o.label}\\| pos=${o.pos.x.toFixed(1)},${o.pos.y.toFixed(1)}`);
  patterns.push(`map arrive@0 nodes ${map.order.length}`);
  // Pin art as drawn by WBP_Map_Node.Draw: generated textures at their own size, shipped rows by texture name.
  for (const [id, t] of Object.entries(project.nativeMap.towns || {})) {
    const o = map.order.find(x => x.loc === branch.ids.get(id));
    if (t.art) patterns.push(`pin ${o.index} size ${t.art.width.toFixed(1)},${t.art.height.toFixed(1)} tex=T_StudioMarker_${o.loc}$`);
    else if (t.marker) patterns.push(`pin ${o.index} size .* tex=T_Map_Location_${t.marker.replace(/^Leg\d_/, '')}$`);
  }
  const stop = (miles, loc) => { const o = map.order.find(x => x.loc === loc); patterns.push(`wagon arrive@${miles} ${(o.pos.x + o.depart.x).toFixed(1)},${(o.pos.y + o.depart.y).toFixed(1)} `); };
  const idx = loc => map.order.find(x => x.loc === loc).index;
  const departs = {};
  const dests = (miles, locs) => { departs[miles] = locs.map(idx).sort((a, b) => a - b); };
  dests(0, ['KansasRiverCrossing', branch.ids.get('cedar')]); dests(10, [branch.ids.get('ash'), branch.ids.get('ridge')]);
  stop(0, 'Independence'); stop(10, branch.ids.get('cedar')); stop(17, branch.ids.get('ash'));
  return {pack, order: map.order, roads: map.roads, lines, patterns, departs, wagonHalf: {x: 50, y: 15}};
}

// --- native campaign (work/test-campaign.ps1, campaign-verify.mjs) -----------------------------
// A demo picture for an own item: a striped tag that fills its place in the bag, a colour per item.
export function demoItemArt(it) {
  const {width: w, height: h} = artSize(it.shape), px = Buffer.alloc(w * h * 4), hue = [...it.id].reduce((n, c) => n * 31 + c.charCodeAt(0) >>> 0, 7);
  const main = [[220, 60, 40], [40, 130, 220], [240, 180, 40], [60, 170, 90]][hue % 4];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
    if (edge < 6) continue;
    px.set([...(edge < 10 ? [40, 25, 20] : (x + y >> 4) % 2 ? main : [250, 245, 230]), 255], (y * w + x) * 4);
  }
  return {width: w, height: h, pixels: px.toString('base64')};
}
// Swap the lab-only "demo" picture placeholders for generated pictures.
export function prepareCampaign(project) {
  if (project.campaign.cardArt === 'demo') project.campaign.cardArt = demoCardArt();
  for (const it of project.items || []) if (it.art === 'demo') it.art = demoItemArt(it);
  for (const leg of project.legs) for (const pin of Object.values(leg.map?.towns || {})) if (pin.art === 'demo') pin.art = demoMarkerArt();
  return project;
}

// What the campaign probe should find. stage: the build folder (for the marker table it shipped).
export function campaignExpect(project, camp, assets, stage) {
  const town = id => project.trail.find(t => t.id === id);
  const c = project.campaign;
  const leg2 = camp.legs[1] ?? camp.legs[0];
  const saveTown = leg2.members.find(m => m !== leg2.start && m !== leg2.end) ?? leg2.end;
  // A fixed party's classes bring their own items (ClassItems, e.g. Banker#Money 50) on top of the
  // configured money and supplies.
  const classItems = JSON.parse(fs.readFileSync(STOCK_DB, 'utf8')).ClassItems;
  const bonus = item => (c.party || []).reduce((n, p) => n + (classItems[p.class + '#' + item]?.Amount || 0), 0);
  const expect = {
    scenario: camp.scenario, year: c.year, day: c.day, month: c.month, hour: c.hour, oxen: c.oxen, money: +c.money + bonus('Money'),
    start: town(c.start).name, finish: town(c.finish).name, startkey: camp.ids.get(c.start), finishkey: camp.ids.get(c.finish),
    savetown: town(saveTown).name, savekey: camp.ids.get(saveTown), prefer: camp.routeIds.get(project.routes[0].id),
    // Roads into the save town: the probe travels them at normal speed, because at 10x a fast tick can
    // carry the wagon past the arrival step, where the game saves.
    saveroads: project.routes.filter(r => r.to === saveTown).map(r => camp.routeIds.get(r.id)).join(','),
    legs: camp.legs.map(l => l.key).join(','), legvisuals: camp.legs.map(l => project.legs[l.index].visual || l.key).join(','),
    party: (c.party || []).map(p => p.name).join(','), supplies: (c.supplies || []).map(s => (camp.items.get(s.item) || s.item) + ':' + (+s.count + bonus(s.item))).join(','),
    wagon: c.wagon, title: project.title, towns: project.trail.map(t => camp.ids.get(t.id) + ':' + t.name).join(';'), maps: assets ? 'yes' : 'no',
    ...(assets ? {legtowns: assets.summary.legs.map(x => x.order.join('|')).join(';'), curved: assets.summary.legs.flatMap(x => x.curved).join(','), card: c.cardArt ? 'S_StudioCard_' + camp.scenario : c.card || '', portraits: (c.party || []).map(p => 'S_Common_ButtonIcon_' + p.class + '_' + (p.gender === 'F' ? 'Female' : 'Male') + '_01').join(',')} : {}),
  };
  // Story scenes (campaign-story.mjs): the scenes met by always taking the first choice, each with the
  // towns where it may show (its town and every town after it; '*' for any) and 'now' if it comes on the same morning.
  if (project.scenes?.length) {
    const path0 = [], seen = new Set();
    for (let s = project.scenes[0]; s && !seen.has(s.id); s = project.scenes.find(x => x.id === s.options[0]?.to)) {
      seen.add(s.id);
      path0.push(s.title + '|' + (project.scenes.indexOf(s) + 1) + '|' + (s.stop ? downstream(project, s.stop).towns.map(id => town(id).name).join(',') : '*') + (s.now ? '|now' : ''));
    }
    expect.story = path0.join(';');
    expect.storyheld = project.scenes.filter(s => s.stop).map(s => s.title + '|' + town(s.stop).name).join(';');
  }
  // Pin pictures each leg map should draw: the town's marker row in that leg, as texture names.
  if (assets) {
    const dt = path.join(stage, MARKER_TABLE);
    const src = fs.existsSync(dt + '.uasset') ? dt : path.join('cache/extracted', MARKER_TABLE);
    const images = new Map(dataTableRows(readPackage(src + '.uasset', src + '.uexp')).rows.map(r => [r.name, Object.entries(simplify(r.props)).find(([k]) => k.startsWith('Image'))[1].split('.').pop()]));
    expect.pins = camp.legs.map(l => [...new Set(l.members.map(id => {
      const pin = project.legs[l.index].map?.towns?.[id] || {};
      return images.get(pin.art ? 'Studio' + camp.ids.get(id) : pin.marker || 'Leg1_FortKearny').replace(/^S_/, 'T_');
    }))].sort().join(',')).join(';');
  }
  return expect;
}
export const expectText = expect => Object.entries(expect).map(([k, v]) => k + '=' + v).join('\n') + '\n';

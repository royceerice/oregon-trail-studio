// "In game" previews for the campaign editor: what the game will draw for a campaign, taken from a
// real compile (native-campaign.mjs + native-campaign-assets.mjs) into a disposable folder.
//   campaignPreview(project, {cache, pak, tmp, decode}) -> {scenario, card, legs:[{key, name, base,
//     background, pins:[{id, name, x, y, marker, art}]}]}
// background / card / art are PNG data URLs decoded from the built textures (the leg background with its
// painted roads, the custom card picture, custom pin pictures). marker is the stock pin texture path
// (for /api/texture) when the town uses a stock marker. Nothing is kept: the ID ledger is a fresh one in
// the temporary folder, so the preview never touches the profile's native-ids.
import fs from 'node:fs';
import path from 'node:path';
import {compileCampaign} from './native-campaign.mjs';
import {compileCampaignAssets} from './native-campaign-assets.mjs';
import {readPackage, dataTableRows, simplify} from './map-asset.mjs';

const MARKER_TABLE = 'TheOregonTrail/Content/DataTables/DT_LegLocationVisuals';
const STOCK_PINS = 'UI/Map/Map_Atlas_01/'; // texture path under Content, for /api/texture
const STUDIO = 'TheOregonTrail/Content/Studio/Map/';

export function campaignPreview(project, {cache, pak, tmp, decode}) {
  const dir = fs.mkdtempSync(path.join(tmp, 'preview-'));
  try {
    const stage = path.join(dir, 'stage');
    const camp = compileCampaign(project, stage, cache, path.join(dir, 'ledger'));
    compileCampaignAssets(project, camp, stage, cache, {pak});
    const png = rel => {
      const f = path.join(stage, rel);
      if (!fs.existsSync(f + '.uexp')) return null;
      return 'data:image/png;base64,' + decode(f + '.uexp', f + '.ubulk').png.toString('base64');
    };
    const table = fs.existsSync(path.join(stage, MARKER_TABLE + '.uasset')) ? path.join(stage, MARKER_TABLE) : path.join(cache, MARKER_TABLE);
    const images = new Map(dataTableRows(readPackage(table + '.uasset', table + '.uexp')).rows.map(r => [r.name, Object.entries(simplify(r.props)).find(([k]) => k.startsWith('Image'))[1].split('.').pop().replace(/^S_/, 'T_')]));
    const town = id => project.trail.find(t => t.id === id);
    return {
      scenario: camp.scenario,
      card: project.campaign?.cardArt ? png(STUDIO + 'T_StudioCard_' + camp.scenario) : null,
      legs: camp.legs.map(l => {
        const leg = project.legs[l.index], pins = leg.map?.towns || {};
        return {
          key: l.key, name: leg.name || 'Leg ' + (l.index + 1), base: leg.map?.base || 'LegS01',
          background: png(STUDIO + 'T_Studio' + l.key),
          pins: l.members.map(id => {
            const pin = pins[id] || {}, key = camp.ids.get(id);
            const image = images.get(pin.art ? 'Studio' + key : pin.marker || 'Leg1_FortKearny');
            return {id, name: town(id)?.name || id, x: +pin.x, y: +pin.y, start: id === l.start, end: id === l.end,
              marker: pin.art ? null : STOCK_PINS + image, art: pin.art ? png(STUDIO + image) : null};
          }),
        };
      }),
    };
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
}

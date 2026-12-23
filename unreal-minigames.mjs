// The minigames made in Unreal (unreal/games/studio.mjs) as files for a pack. work/unreal-games.mjs builds them once on
// a computer with Unreal Engine 4.27 into cache/unreal-games; from there every story that plays one gets a copy. All of
// them share one Blueprint, BP_StudioGames, which the morning event names (scene-effects.mjs, made).
import fs from 'node:fs';
import path from 'node:path';
import {GAMES} from './public/table-games.mjs';

export const plays = project => (project.scenes || []).some(s => s.options.some(o => o.chance?.kind === 'game' && GAMES[o.chance.game]?.made));
// STUDIO_GAMES=won-lost takes another build, for the lab.
export const gamesFolder = cache => path.join(cache, '..', 'unreal-games', process.env.STUDIO_GAMES || 'studio');

// Returns [file, data] pairs. stage: an earlier story of the same pack may have brought the same files.
export function compileMadeGames(project, stage, cache) {
  if (!plays(project)) return [];
  const root = gamesFolder(cache), content = path.join(root, 'TheOregonTrail');
  if (!fs.existsSync(content)) throw Error('The minigames made in Unreal are not built on this computer yet. Build them once: node work/unreal-games.mjs studio');
  const files = fs.readdirSync(content, {recursive: true, withFileTypes: true}).filter(f => f.isFile()).map(f => path.relative(root, path.join(f.parentPath, f.name)).replaceAll('\\', '/'));
  if (!files.some(f => f.endsWith('/BP_StudioGames.uasset'))) throw Error('The minigames made in Unreal are not complete. Build them again: node work/unreal-games.mjs studio');
  return files.map(f => [f, fs.readFileSync(path.join(root, f))]).filter(([f, data]) => !fs.existsSync(path.join(stage, f)) || !fs.readFileSync(path.join(stage, f)).equals(data));
}

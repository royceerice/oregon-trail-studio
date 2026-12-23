// The minigames of the Studio, all in one build: node work/unreal-games.mjs studio. unreal-minigames.mjs puts the result
// into the pack of every story that plays one. The story starts a game by the name of its function (public/table-games.mjs, made).
import fs from 'node:fs';
import path from 'node:path';
import {games, standins} from '../forge.mjs';
import * as chase from './chase.mjs';
export default out => {
  const folder = path.resolve(out, 'pictures'), write = (name, data) => { fs.mkdirSync(folder, {recursive: true}); fs.writeFileSync(path.join(folder, name), data); return path.join(folder, name).replaceAll('\\', '/'); };
  return {
    standins, textures: chase.textures(write),
    blueprints: [chase.page(), games(Object.fromEntries(chase.LEVELS.map((_, i) => ['PlayChase' + (i + 1), {page: chase.PAGE, before: {Level: i + 1}}])))],
  };
};

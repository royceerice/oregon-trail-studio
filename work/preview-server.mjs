// Studio server for UI previews: port 3499 (tests own 3498), GAME_DIR and STUDIO_WORKSPACE in work/trial/preview
// (a copy of the studio projects), never the live install or the real workspace.
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url));
process.chdir(root);
process.env.PORT = '3499';
process.env.GAME_DIR = path.join(root, 'work/trial/preview');
process.env.STUDIO_WORKSPACE = path.join(root, 'work/trial/preview/workspace');
await import('../server.mjs');

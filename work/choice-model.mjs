// What a journey's choices should do, worked out from the project alone, to check the compiled event
// (scene-effects-test.mjs) and the real game's save (choices-verify.mjs). The model itself is in
// public/scene-rules.mjs, because the Story map's play-through uses the same one.
// page: a StudioCampaignScene number of a result page tells which choice was taken and how it went.
export {world, meets as test, allowed as open, apply} from '../public/scene-rules.mjs';
export const decodePage = n => n < 10000 ? {scene: n} : {scene: n % 5000, choice: Math.floor(n / 10000) - 1, failed: n % 10000 >= 5000};

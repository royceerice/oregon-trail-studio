// What a journey's choices should do, worked out from the project alone, to check the compiled event
// (scene-effects-test.mjs) and the real game's save (choices-verify.mjs). The model itself is in
// public/scene-rules.mjs, because the Story map's play-through uses the same one.
// page: a StudioCampaignScene number of a result page tells which choice was taken and how it went.
export {world, meets as test, allowed as open, apply} from '../public/scene-rules.mjs';
// A page of a minigame also tells which page of that game it is, from 1. During a hunt: hunt.
export const decodePage = n => n >= 1.5e9 ? {...decodePage(n - 1.5e9), made: true} : n >= 1e9 ? {...decodePage(n - 1e9), hunt: true} : n < 10000 ? {scene: n} : n >= 100000 ? {...decodePage(n % 100000), game: Math.floor(n / 100000)} : {scene: n % 5000, choice: Math.floor(n / 10000) - 1, failed: n % 10000 >= 5000};

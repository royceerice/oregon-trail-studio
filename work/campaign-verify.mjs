// Checks the campaign probe logs (work/native-lab/campaign-<phase>.log) and saves against
// campaign-expect.txt (written by work/native-campaign-lab.mjs).
//   node work/campaign-verify.mjs <campaign-expect.txt> <labdir> menu,travel,reload,stock
import {slots,unpack} from '../family-state.mjs';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [expectFile, dir, phaseList] = process.argv.slice(2);
const E = Object.fromEntries(fs.readFileSync(expectFile, 'utf8').split(/\r?\n/).filter(Boolean).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const errors = [];
const need = (ok, msg) => { if (!ok) errors.push(msg); else console.log('ok  ' + msg); };
const read = p => fs.readFileSync(path.join(dir, 'campaign-' + p + '.log'), 'utf8').replace(/\r/g, '');
const legs = E.legs.split(','), names = Object.fromEntries(E.towns.split(';').map(x => x.split(':')));
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function startSeconds(year, month, day, hour) {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31].slice(0, MONTH.indexOf(month)).reduce((a, b) => a + b, 0) + day - 1;
  return days * 86400 + hour * 3600;
}
for (const phase of phaseList.split(',')) {
  const log = read(phase);
  if (phase === 'menu') {
    need(/db scenarios \d+ campaign true/.test(log), 'campaign is listed by OTGameInstance.GetDBScenarios');
    need(new RegExp(`campaign row year=${E.year} `).test(log), 'campaign scenario row loads with its start year');
    if (E.maps === 'yes' && E.card) need(new RegExp('^card brushes .*GameImage=PaperSprite:' + E.card + '(,|$)', 'm').test(log), 'journey list card draws image ' + E.card);
    if (E.maps === 'yes' && E.card) need(new RegExp('^(card|info) images .*' + E.card, 'm').test(log), 'journey card shows image ' + E.card);
    if (E.maps === 'yes' && E.portraits) for (const p of E.portraits.split(',')) need(new RegExp('^info images .*' + p, 'm').test(log), 'info screen shows party portrait ' + p);
    if (E.maps === 'yes') need(log.toUpperCase().includes('CAMPAIGN CARD *') && /^campaign card .*$/m.test(log) && log.match(/^campaign card .*$/m)[0].toUpperCase().includes(E.title.toUpperCase()), 'journey menu card shows the campaign title ' + E.title);
  }
  if (phase === 'play') {
    need(/^play clicked$/m.test(log), 'START JOURNEY clicked on the native info screen');
    need(/^travel reached from START JOURNEY$/m.test(log), 'START JOURNEY loaded the travel game mode');
    const at = log.match(/^at (.+) leg=(\S+) options (.*)$/m);
    need(at && at[2] === legs[0] && at[3].split(',').every(o => o.startsWith('ZZStudioRoad')), 'journey started in leg 1 on the campaign roads (' + (at ? at[3] : 'none') + ')');
    if (E.party) need(log.includes('party ' + E.party), 'play: fixed party ' + E.party);
    // No fixed party: the probe made one in the real party selection and rename screens, and the
    // chosen classes bring their items (a Banker's $50) on top of the campaign's money.
    let money = +E.money;
    if (!E.party) {
      const made = log.match(/^party made in game (\d+) (.*) money=(\d+)$/m);
      need(/^party selection open: /m.test(log) && /^party confirmed true$/m.test(log), 'play: party selection and rename screens driven after START JOURNEY');
      need(made && +made[1] === 4, 'play: a party of four made in game (' + (made ? made[2] : 'none') + ')');
      const classItems = JSON.parse(fs.readFileSync('cache/extracted/TheOregonTrail/Content/DB/GameDB.json', 'utf8')).ClassItems;
      // Classes from the run's own save (the probe keeps the last one; Lua cannot read the class struct).
      const lastFile = path.join(dir, 'campaign-report.txt.lastsave');
      const run = fs.existsSync(lastFile) ? JSON.parse(fs.readFileSync(lastFile, 'utf8')).TrailRun?.[E.scenario] : null;
      const classes = (run?.Characters || []).map(c => c.Class);
      need(classes.length === 4 && classes.every(c => Object.keys(classItems).some(k => k.startsWith(c + '#'))), 'play: the save holds the four travellers (' + (run?.Characters || []).map(c => (c.Name || '(unnamed)') + '/' + c.Class).join(', ') + ')');
      need(run?.Inventory?.find(i => i.Item === 'Money')?.Count === +E.money + classes.reduce((n, c) => n + (classItems[c + '#Money']?.Amount || 0), 0), 'play: the save has the same money');
      money += classes.reduce((n, c) => n + (classItems[c + '#Money']?.Amount || 0), 0);
      // The campaign's money is there before the party joins; the party's class items come with it.
      need(log.includes('travel start money=' + E.money + ' '), 'play: starts with $' + E.money + ' before the party');
      need(made && +made[3] === money, 'play: $' + (made ? made[3] : '?') + ' with the party (expected $' + money + ': $' + E.money + ' plus the classes\' money)');
    } else
    // START JOURNEY's arrival adds to the profile's lifetime miles, so check the run's own save.
    need(log.includes('travel start money=' + money + ' '), 'play: starts with $' + money);
    need(/^play run progress=0 route=0 /m.test(log), 'play: the run starts with no journey or road progress');
  }
  if (phase === 'travel' || phase === 'reload') {
    const at = [...log.matchAll(/^at (.+) leg=(\S+) options (.*)$/gm)].map(m => ({town: m[1], leg: m[2], options: m[3]}));
    if (E.party) need(log.includes('party ' + E.party), phase + ': fixed party ' + E.party);
    if (E.maps === 'yes') {
      // Native leg maps: the game picked each leg's own layout and shows exactly that leg's towns.
      const maps = [...log.matchAll(/^map (.+?) layout (\S+) nodes (\d+) labels (.*?) title/gm)].map(m => ({tag: m[1], layout: m[2], labels: m[4]}));
      const want = E.legtowns.split(';');
      for (const m of maps.filter(x => !x.tag.startsWith('depart'))) {
        const i = legs.findIndex(l => m.layout === 'WBP_Studio' + l + '_C');
        need(i >= 0 && m.labels === want[i], phase + ': map at ' + m.tag + ' uses ' + m.layout + ' showing ' + m.labels);
      }
      need(maps.length > 0, phase + ': native leg map opened');
      // Town pins: each leg map draws exactly the pictures chosen for that leg's towns.
      if (E.pins) for (const m of [...log.matchAll(/^map pins (.+?) layout (\S+) (.*)$/gm)].filter(x => !x[1].startsWith('depart'))) {
        const i = legs.findIndex(l => m[2] === 'WBP_Studio' + l + '_C');
        need(i >= 0 && m[3] === E.pins.split(';')[i], phase + ': map at ' + m[1] + ' draws pins ' + m[3]);
      }
      for (const m of [...log.matchAll(/^wagon path (\S+) (.*)$/gm)]) {
        const pts = m[2].split(' ').map(p => p.split(',').map(Number));
        const [a, b] = [pts[0], pts.at(-1)];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const off = Math.max(...pts.map(([x, y]) => Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / len));
        const curved = E.curved.split(',').includes(m[1]);
        need(pts.length >= 8 && (curved ? off > 25 : off < 8), phase + ': wagon on ' + m[1] + ' moved ' + (curved ? 'along a curve' : 'straight') + ' (max offset ' + off.toFixed(0) + ', ' + pts.length + ' samples)');
      }
    }
    if (phase === 'travel') {
      need(log.includes(`travel start money=${E.money} miles=0`), 'starts with $' + E.money + ' at mile 0');
      need(at[0] && at[0].town === '?' && at[0].options.split(',').length >= 1, 'first location offers the custom roads ' + (at[0]?.options ?? ''));
      need(at.some(a => a.leg === legs[0]) && at.some(a => a.leg === legs[1]), 'crossed from leg 1 into leg 2: ' + at.map(a => a.town + '@' + (legs.indexOf(a.leg) + 1)).join(' > '));
      need(log.includes('campaign saved'), 'saved in leg 2 at ' + E.savetown);
      const save = JSON.parse(fs.readFileSync(path.join(dir, 'campaign-report.txt.save'), 'utf8'));
      const run = save.TrailRun?.[E.scenario];
      need(run && run.Location === E.savekey, 'save slot TrailRun.' + E.scenario + ' at ' + names[run?.Location]);
      need(run && run.StartTime?.[0] === +E.year && run.StartTime[1] === startSeconds(+E.year, E.month, +E.day, +E.hour), `start date ${E.month} ${E.day}, ${E.year} ${E.hour}:00 (${run?.StartTime})`);
      need(run && run.CompletedLegs?.length === 1 && save.Profile.LeastDaysForEachLeg?.[legs[0]] !== undefined, 'leg 1 recorded as completed');
      // Expected money and supplies already include a fixed party's class items (ClassItems). A party the
      // player makes (here: random travellers) brings its classes' items on top, read from the save.
      const classItems = JSON.parse(fs.readFileSync('cache/extracted/TheOregonTrail/Content/DB/GameDB.json', 'utf8')).ClassItems;
      const extra = item => E.party ? 0 : (run?.Characters || []).reduce((n, ch) => n + (classItems[ch.Class + '#' + item]?.Amount || 0), 0);
      if (run && E.supplies) for (const s of E.supplies.split(',')) { const [item, count] = s.split(':'); const inv = run.Inventory.find(i => i.Item === item); need(inv && inv.Count >= 1 && inv.Count <= +count + extra(item), 'inventory ' + item + ' ' + (inv?.Count ?? 0) + ' (started ' + (+count + extra(item)) + ')'); }
      const money = +E.money + extra('Money');
      need(run && run.Inventory.find(i => i.Item === 'Money')?.Count === money, 'money ' + money + ' kept' + (money !== +E.money ? ' ($' + E.money + ' + $' + (money - E.money) + ' from the party\'s classes: ' + run.Characters.map(ch => ch.Class).join(', ') + ')' : ''));
      need(run && run.Wagon === E.wagon && run.OxenCount === +E.oxen, 'wagon ' + E.wagon + ' with ' + E.oxen + ' oxen');
      if (E.party) need(run && run.Characters.map(c => c.Name).join(',') === E.party, 'party saved ' + run?.Characters.map(c => c.Name + '/' + c.Class).join(','));
      need(Object.keys(save.TrailRun).join() === E.scenario, 'save holds only the campaign run');
    } else {
      need(/^fed \d+ at /m.test(log), 'save fed to a fresh process');
      need(at[0] && at[0].town === E.savetown && at[0].leg === legs[1], 'reload resumes at ' + E.savetown + ' in leg 2 (' + (at[0] ? at[0].town + '@' + at[0].leg : 'none') + ')');
      need(!at.some(a => a.leg === legs[0]), 'no leg-1 town after reload');
      need(/^reached finish via /m.test(log), 'reached ' + E.finish + ' and finished the journey');
      const last = JSON.parse(fs.readFileSync(path.join(dir, 'campaign-report.txt.lastsave'), 'utf8'));
      need(last.Profile.ScenarioTypesComplete?.includes(E.scenario), 'profile lists the campaign as complete');
      need(legs.every(l => l in (last.Profile.LeastDaysForEachLeg || {})), 'profile records every campaign leg');
      need(last.Profile.ScenarioStats?.[E.scenario]?.SuccessfulAttemptCount >= 1, 'campaign high score saved');
      need(!(E.scenario in (last.TrailRun || {})), 'finished run removed from the save');
    }
  }
  if (phase === 'story') {
    // Each scene on the first-choice path shows once, in order, only at its own town or after it, and
    // with the right number of choices; the journey still reaches the finish.
    const want = (E.story || '').split(';').filter(Boolean).map(x => ({title: x.split('|')[0], towns: x.split('|')[2], now: x.split('|')[3] === 'now'}));
    // "story page N <title> at <town> day D ...": a title may itself contain " at ", so take the
    // longest expected title the line starts with (else the text up to the last " at ").
    const pages = [...log.matchAll(/^story page (\d+) (.+) day (\d+) options (\d+) text (.*)$/gm)].map(m => {
      const t = want.map(w => w.title).filter(t => m[2].startsWith(t + ' at ')).sort((a, b) => b.length - a.length)[0] ?? m[2].slice(0, m[2].lastIndexOf(' at '));
      return {title: t, at: m[2].slice(t.length + 4), day: +m[3], options: +m[4], text: m[5]};
    }).filter(p => !/^(scene \d{5}|page \d+ of the game in .*)$/.test(p.title)); // pages of a minigame and the pages after a choice (choices-verify.mjs)
    const picks = Object.fromEntries((E.picks || '').split(';').filter(Boolean).map(x => [x.slice(0, x.lastIndexOf(':')), x.slice(x.lastIndexOf(':') + 1)]));
    const over = log.match(/^story over on day (\d+) after (\d+) miles, last scene day (\S+)$/m);
    const save = () => JSON.parse(fs.readFileSync(path.join(dir, 'campaign-report.txt.lastsave'), 'utf8')).TrailRun?.[E.scenario];
    if (E.cargoreload) {
      const run = raw=>JSON.parse(raw).TrailRun[E.scenario];
      const original=run(fs.readFileSync(path.join(dir,'campaign-report.txt.cargo-save'),'utf8'));
      const displaced=original.Inventory.filter(i=>i.Position.some(x=>x<0));
      const saves=fs.readFileSync(path.join(dir,'campaign-report.txt.saves'),'utf8').split(/\r?\n/)
        .filter(l=>l.startsWith('save ')).map(l=>run(l.slice(5)));
      need(displaced.length>0 && /^repacked .*unplaced=false/m.test(log) &&
        saves.some(r=>displaced.every(i=>r.Inventory.some(j=>j.Item===i.Item && j.Count===i.Count && j.Position.every(x=>x>=0)))),
        'displaced items saved back on the wagon');
      need(over && +over[2]>0, 'wagon advanced after cargo recovery');
    }
    if (E.familyreload) {
      const before=JSON.parse(fs.readFileSync(path.join(dir,'campaign-report.txt.family-save'),'utf8')).TrailRun[E.scenario].Quests[E.storyquest].Variables;
      const after=save()?.Quests?.[E.storyquest]?.Variables;
      const facts=Object.keys(before).filter(k=>k.startsWith('StudioFact'));
      need(/^fed /m.test(log) && /^save /m.test(log) && facts.length>=2 && after && facts.every(k=>after[k]===before[k]) && (E.resumeScene ? after.SearchCount!==before.SearchCount : after.SearchCount===before.SearchCount) && slots.every(k=>unpack(after[k])), 'reload retained facts and six pairs with expected story progress');
      need(/^family hub day /m.test(log) && over && over[3]!=='nil' && +over[1]>=+over[3]+2, 'family menu continued for two days after reload or last scene');
      if(!E.resumeScene){
        need(!pages.length,'finished story did not repeat on reload');
        continue;
      }
    } else if (E.familyhub) {
      const days = new Set([...log.matchAll(/^family hub day (\d+) /gm)].map(m=>Number(m[1])));
      need(pages.length>0 && pages.every(p=>days.has(p.day)), 'family hub following each scene on days '+[...days].join(', '));
      const trace = path.join(dir,'campaign-report.txt.saves');
      execFileSync(process.execPath,['work/choices-verify.mjs',expectFile.replace(/-expect\.txt$/,'.json'),trace],{stdio:'inherit'});
      // Replay from the first native save after the final choice, before any subsequent morning.
      const lines = fs.readFileSync(trace,'utf8').split(/\r?\n/);
      const lastPick = lines.findLastIndex(line=>line.startsWith('pick '));
      const checkpoint = lines.slice(lastPick+1).find(line=>line.startsWith('save '));
      need(lastPick>=0 && !!checkpoint,'post-choice reload checkpoint');
      if(checkpoint && !errors.length)fs.writeFileSync(path.join(dir,'campaign-report.txt.family-save'),checkpoint.slice(5));
    }
    if (E.storynone) {
      // Controls (work/journey-server-test.mjs --keep): the same journey on quest S01_Winter, and the stock trail.
      need(!pages.length && over, 'control (' + E.storynone + '): no scene in ' + (over ? over[1] : '?') + ' days');
      need(!save()?.Quests?.[E.storyquest], 'control: no ' + E.storyquest + ' progress in the save');
      continue;
    }
    need(pages.length === want.length && want.every((w, i) => pages[i]?.title === w.title), 'story scenes show in order: ' + pages.map(p => p.title).join(' > '));
    for (const [i, w] of want.entries()) {
      const p = pages[i];
      if (!p) continue;
      if (w.towns !== '*') need(w.towns.split(',').includes(p.at), w.title + ' waits for its town (shown at ' + p.at + ')');
      need(i === want.length - 1 || log.includes('story chose ' + (picks[w.title] || 1) + ' in ' + w.title), w.title + ': choice ' + (picks[w.title] || 1) + ' taken');
      // Whether the page's widgets were on screen is reported, not required: in the lab the travel
      // screen is sometimes hidden after the probe drives a town (WBP_Stage only), whatever the event
      // does; e.g. the same opening scene drew after a departure through the map and not after SetRoute.
      const shown = log.match(new RegExp('^story chose \\d in ' + w.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\(page on screen (\\d+) ticks\\)$', 'm'));
      console.log('note ' + w.title + ': page on screen ' + (shown ? shown[1] : '?') + ' ticks' + (shown && +shown[1] === 0 ? ' (the lab had the travel screen hidden)' : ''));
    }
    const days = 'days ' + pages.map(p => p.day).join(',');
    if (E.storymulti) need(pages.every((p, i) => i === 0 || p.day >= pages[i - 1].day), 'story trail pages in day order (' + days + ')');
    else need(pages.every((p, i) => i === 0 || (want[i]?.now ? p.day === pages[i - 1].day : p.day > pages[i - 1].day)), (want.some(w => w.now) ? 'a new morning for every scene, except those that come right away (' : 'one story scene per morning (') + days + ')');
    if (E.storymiles) {
      // Scenes that wait for a mile: the miles travelled when each page opened.
      const miles = [...log.matchAll(/^story page miles (\d+)$/gm)].map(m => +m[1]);
      for (const x of E.storymiles.split(';')) { const [t, m] = x.split('|'), i = pages.findIndex(p => p.title === t); need(i >= 0 && miles[i] >= +m - 1, t + ' waits for mile ' + m + ' (shown at ' + miles[i] + ')'); }
    }
    if (E.storystock) {
      need(over && over[3] !== 'nil' && +over[1] >= +over[3] + 2, 'no scene repeats in the two days after the last one (day ' + over?.[3] + ' to ' + over?.[1] + ')');
      const kept = save()?.Quests?.[E.storyquest]?.Variables?.SearchCount;
      if (E.storyend) need(kept === +E.storyend, 'the save holds the finished journey (' + E.storyquest + ' SearchCount ' + kept + ')');
    } else need(/^story done$/m.test(log) && /^reached finish/m.test(log) && !/^final state \d+ complete=false/m.test(log), 'story run reached ' + E.finish);
  }
  if (phase === 'stock') {
    const start = (log.match(/^stock start.*$/m) || [''])[0];
    need(/ options (.*,)?Route01\(78\.0\)(,|$)/.test(start), 'default journey still offers the stock Independence road');
    const sold = (log.match(/^stock shop (\d+) (.*)$/m) || ['', '0', '']);
    need(+sold[1] > 0 && !/ZZStudio/.test(sold[2]), 'the first shop of the original trail sells its own ' + sold[1] + ' goods and nothing from the studio');
    // With a branch in the same pack (branchroads=), the default journey also offers the branch's own
    // entry road, and nothing else from the studio.
    const allowed = (E.branchroads || '').split(',').filter(Boolean), studio = [...start.matchAll(/(ZZStudio\w+)\(/g)].map(m => m[1]);
    need(studio.every(r => allowed.includes(r)), 'default journey shows no campaign roads' + (studio.length ? ' (' + studio.join(',') + ')' : ''));
    if (allowed.length) need(allowed.every(r => studio.includes(r)), 'default journey offers the branch road ' + allowed.join(','));
  }
}
if (errors.length) { console.error('FAILED:\n  ' + errors.join('\n  ')); process.exit(1); }
console.log('campaign verification passed ' + phaseList);

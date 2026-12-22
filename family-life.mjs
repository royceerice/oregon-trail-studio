import {pack,seed,unit} from './family-state.mjs';

const eq=(a,b)=>['Equal',a,b], ge=(a,b)=>['GreaterOrEqual',a,b], lt=(a,b)=>['Less',a,b];
const and=(...xs)=>xs.reduce((a,b)=>['And',a,b]), or=(...xs)=>xs.reduce((a,b)=>['Or',a,b]);
const add=(a,b)=>['Add',a,b], mul=(a,b)=>['Mul',a,b], div=(a,b)=>['Div',a,b];
const mod=(a,b)=>['Sub',a,mul(div(a,b),b)];
const A='$LifeA', B='$LifeB', both=['GroupAdd',A,B], party=['GroupAlive'];
const stage='$LifeStage', bond='$LifeBond', tension='$LifeTension', spark='$LifeSpark';
const ordinary=eq('$LifeKin',0), parent=eq('$LifeKin',1), siblings=eq('$LifeKin',2);
const is=(...ns)=>or(...ns.map(n=>eq(stage,n)));
const love=and(ordinary,is(2,3,4,5)), has=(item,n=1)=>ge(['CountItem',item],n);
const slot=i=>'$FamSlot'+i;
const alive=p=>and(ge(['CountGroup','$FamOGParty'],Math.max(p.a,p.b)+1),['IsCharacterAlive',slot(p.a)],['IsCharacterAlive',slot(p.b)]);
const kin=p=>p.type==='parent_child'?1:p.type==='siblings'?2:0;
const value=p=>['GetQuestValue','TheBand',p.qv];

export function familyLife({sd,config:c,pairs,nextId,makeMenu,makeStat,makePage,makeBubble,makeInv,makeQV,exit}){
 const node=(kind,data)=>{const id=nextId(kind);sd.Nodes[id]={EditorPosition:[0,0],...data};return id};
 const gate=(Condition,SuccessNext,Next)=>node('IfElse',{Condition,SuccessNext,Next});
 const set=(name,Value,Next)=>{
  const VariableName=name.slice(1);
  sd.Locals[VariableName]??=0;
  return node('SetLocal',{VariableName,Value,Next});
 };
 const assign=(fields,next)=>Object.entries(fields).reverse().reduce((n,[k,v])=>set('$Life'+k,v,n),next);
 const skill=(StatToCheck,Next,OnFailed,PartyMember=A)=>node('SkillCheck',{StatToCheck,PartyMember,Difficulty:'Default',ImproveStat:false,RevealTiming:'None',Next,OnFailed});
 const opt=(label,nextNode,condition)=>({label,nextNode,condition});
 const menu=(id,promptTxt,options)=>makeMenu({charA:A,charB:B,promptKey:'E_Life_'+id,promptTxt,options:options.filter(Boolean)});
 const dynamic=c.dynamicProgression!==false, quests=dynamic&&c.questsEnabled!==false;
 const gain=Math.max(1,Number(c.benefitScale)||1), loss=Math.max(1,Number(c.conScale)||1);
 const stat=(target,key,v,n)=>makeStat(target,key,v*(v>0?gain:loss),n);
 const resume=node('DevRerouteNode',{}), picker=node('DevRerouteNode',{}), root=node('DevRerouteNode',{});
 const encoded=add(mul(stage,unit),add(mul(spark,10201),add(mul(tension,101),bond)));
 let write=pairs.reduceRight((n,p,i)=>gate(eq('$LifeIndex',i),makeQV(p.qv,encoded,false,set('$LifePair'+i,encoded,resume)),n),resume);
 for(const v of [bond,tension,spark])write=gate(lt(v,0),set(v,0,write),gate(ge(v,101),set(v,100,write),write));
 const commit=dynamic?write:resume;
 const adjust=(b,t,f,s,n=commit)=>{
  if(s)n=set(stage,s,n);
  for(const [v,x] of [[bond,b],[tension,t],[spark,f]])if(x)n=set(v,add(v,x),n);
  return n;
 };
 // Every outcome shares the same clamp and write path, including old dialogue.
 function result(id,txt,b=0,t=0,f=0,s=0,effects={},next=commit){
  const key=id.startsWith('E_Fam_')?id:'E_Life_'+id;
  const automatic=c.spendNightMode==='auto'&&key.startsWith('E_Fam_Night_');
  let n=automatic?(c.speechBubbles===false?next:makeBubble({key,txt,speaker:A,other:B,next})):makePage({key,txt,charA:A,charB:B,next});
  for(const [k,v] of Object.entries(effects)){
   if(k.startsWith('item'))n=makeInv(k.slice(4),v,n);
   else n=stat(k[0]==='a'?A:k[0]==='b'?B:k[0]==='p'?party:both,k.replace(/^[abp]/,''),v,n);
  }
  return adjust(b,t,f,s,n);
 }
 const back=opt('Back to the fire',root);
 const night=(good=50,funny=30)=>set('$LifeRoll',['RandomInt',1,100],
  gate(lt('$LifeRoll',good+1),result('E_Fam_Night_Res1','They wake to the sound of rain on canvas. For once, both feel rested.',12,-5,6,0,{Morale:2,Health:1}),
   gate(lt('$LifeRoll',good+funny+1),result('E_Fam_Night_Res2','One quilt. Two determined thieves. At breakfast the whole wagon knows who won.',5,3,0,0,{Morale:1,Stamina:-1}),
    result('E_Fam_Night_Res3','An icy foot meets a startled elbow. Neither gets back to sleep.',-3,12,0,0,{aHealth:-1,Morale:-1}))));
 const manual=c.spendNightMode==='manual'&&menu('Night','The last lantern goes out. How will they spend the evening?',[
  opt('Count shooting stars',stat(both,'Stamina',-1,adjust(5,0,5,0,night(75,15)))),
  opt('Start a pillow fight',adjust(3,3,0,0,night(15,70))),
  opt('Curl up under a quilt',night()),opt('Just sleep',stat(both,'Stamina',1,exit)),back]);
 const confess=menu('Stars','Under the stars, {CharacterName} has something to say.',[
  opt('Say it plainly',result('Yes','A hand slips into theirs. They walk back as sweethearts.',15,-10,15,2,{Morale:2})),
  opt('Try a poem',result('Poem','Nothing rhymes with oxen. The kiss saves the poem.',10,0,10,2,{Morale:1})),
  opt('Keep the friendship',result('Friends','They agree to leave romance out of it.',8,-8,-100)),back]);
 const snore=menu('Snore','The oxen have stopped chewing to listen to the snoring.',[
  opt('A gentle nudge',result('Nudge','The noise stops. For three minutes.',1,8,0,0,{Stamina:-1})),
  opt('Cotton in both ears',result('Cotton','Blessed quiet until the breakfast bell.',5,-4)),
  opt('Send them to sleep beside the oxen',result('Exile','In the morning even the oxen look tired.',-8,30,0,0,{Morale:-1})),back]);
 const rows=[];
 const row=(label,target,test)=>rows.push(opt(label,target,test));
 if(quests){
  row('Trail Wedding / Propose',result('Ring','A brass curtain ring glints in the firelight. They say yes. Tomorrow they need a feast.',10,-5,10,3),is(2));
  row('Trail Wedding / Prepare the feast',skill('Wit',result('Feast','One skillet, six biscuits and a cake that stands upright. The guests gather.',8,0,5,4),
   result('Burn','The cake could stop a bullet. Try another batch tomorrow.',0,6,0,0,{Stamina:-1})),is(3));
  row('Trail Wedding / Exchange vows',result('Vows','With the wagon train as witness, they promise to share the road wherever it leads.',20,-40,20,5,{pMorale:3}),is(4));
  for(const [initial,jealous,trust] of [[2,11,12],[5,13,14]]){
   row('Too Flirty / Charm the shopkeeper',result('Glance'+initial,'The shopkeeper slips them four dollars. Their partner sees the wink.',0,14,0,jealous,{itemMoney:4}),and(is(initial),ge('$LifeFlirt',7)));
   row('Too Flirty / A public scene',menu('Jealous'+initial,'Everyone heard about the wink. What now?',[
    opt('Trust them',result('Believe'+initial,'A quiet word buys time for an honest answer.',6,-10,0,trust)),
    opt('Demand an explanation',result('Fight'+initial,'Even the cook stops stirring. They agree to talk in private.',-5,18,0,trust)),
    opt('Sleep under the wagon',result('Rain'+initial,'Rain drums on the floorboards. Tomorrow they must decide.',-8,25,0,trust,{Stamina:-1})),back]),is(jealous));
   row('Too Flirty / Test of trust',menu('Test'+initial,'A second invitation arrives. Who gets to read it?',[
    opt('Read it together',result('Promise'+initial,'They write a polite refusal together.',15,-35,5,initial,{Morale:2})),
    opt('Hide it',result('Lie'+initial,'A corner of the letter sticks out of a boot. Trust breaks.',-20,60,-30,initial===5?5:1,{Morale:-2})),back]),is(trust));
  }
 }
 row('Speak under the stars',confess,and(is(1),ge(spark,40),lt(tension,50)));
 row('Pick wildflowers',result('Flowers','A little bunch of prairie flowers finds its way into a hatband.',5,-3,16),is(1,2,3,4,5));
 row('Try a pickup line',gate(ge('$LifeFlirt',7),result('Boot','Is that a star in your eye? No, it is mud from your boot.',4,0,20,0,{pMorale:1,aComposure:-1}),
  result('Ox','A heroic stride ends in a puddle behind an ox.',2,0,10,0,{aHygiene:-1,bMorale:1})),is(1));
 row('Give them your coat',result('Coat','Two shoulders fit under one coat if they walk close enough.',8,-6,4,0,{bHealth:1,aStamina:-1}),love);
 if(manual)row('Spend the night together',manual,love);
 row('The snoring war',snore,is(5));
 row('Argue over the last turn',result('Turn','We missed the turn forty miles ago! The map is upside down.',-10,32,0,0,{Morale:-1}),is(5));
 row('Make or break',menu('Cold','Neither has spoken since breakfast.',[
  opt('Start again',result('Reconcile','They unfold the map and plan the next leg together.',15,-100,10,5,{Morale:3})),
  opt('Let pride win',result('Separate','Separate bedrolls. Separate plans.',-30,35,-50,6,{Morale:-2})),back]),or(is(6),and(is(5),ge(tension,60))));
 if(dynamic)row('Two suitors / Choose a future',menu('Triangle','Two invitations for the same walk. The whole camp waits.',[
  opt('Choose this companion',result('Chosen','They take the long path home together. The other invitation goes unanswered.',10,8,10,2)),
  opt('Step aside',result('Aside','The truth hurts, but nobody is left wondering.',-8,14,-100,1)),
  opt('Ask for time',result('Time','They take the walk alone.',0,5)),back]),and(is(1),ge(spark,40),eq('$LifeTriangle',1)));
 row('Carve a heart at the overlook',result('Misspelled','The carved heart is perfect. The name inside it has one letter too many.',6,3,5,0,{Morale:1}),love);
 row('Insist on sharing chores',result('SlowRepair','Four hands compete for one hammer. They finish the repair well after dark.',5,4,3,0,{Stamina:-1}),love);
 row('The third wheel',menu('WheelLove','One more chorus of Snookums of the Prairie and the rest of the wagon threatens to walk.',[
  opt('Offer coffee / 1 coffee',result('Bribe','The singing continues. At least everyone has coffee.',6,-3,4,0,{itemItemCoffee:-1,pMorale:1}),has('ItemCoffee')),
  opt('Sing a duet anyway',result('Duet','They harmonize all the way to dusk. The others beg for rain.',6,0,5,0,{pMorale:-1,Morale:2})),back]),and(love,ge(['CountGroup',party],3)));
 row('The accidental matchmaker',menu('Match','A wagonmate spots the wildflowers before the intended recipient.',[
  opt('Ask for an introduction',result('Intro','Two places are mysteriously left open by the fire.',8,0,15)),
  opt('Tease them about the flowers',result('Tease','The bouquet lands in the cookpot.',-3,12,3,0,{pMorale:1})),
  opt('Take their watch',result('Watch','One keeps an eye on the oxen. The other gets a full night of sleep.',10,-4,7,0,{aStamina:-1,bStamina:2})),back]),and(is(1),ge(spark,20),ge(['CountGroup',party],3)));
 row('Lost in thought',result('Distracted','One dream of a homestead later, the hardtack is charcoal.',1,5,3,0,{aStamina:-1}),and(is(1),ge(spark,20)));
 row('Share the last ration',gate(ge('$LifeLoyal',7),result('Ration','Half a portion slides across the fire.',9,-5,0,0,{aStamina:-1,bHealth:1}),result('RationFight','They count every mouthful until both lose their appetites.',-4,15,0,0,{Morale:-1})),and(love,lt(['CountItem','Meat'],5)));
 const romance=menu('Love','Matters of the heart',rows.concat(back));
 const family=[];
 if(quests)for(const [i,lesson,test,story] of [
  [1,'Foraging','Medical','Under the cottonwood, the child finds the right leaves for a poultice.'],
  [2,'Navigation','Wayfinding','The child spots a cut in the ridge that the adults missed.'],
  [3,'Courage','Composure','Coming of age. The child steadies the team through thunder. The parent hands over the reins.']
 ])family.push(opt('Passing the Torch / '+lesson,skill(test,result('Lesson'+i,story,15,-8,0,i+1,{Morale:i===3?3:2}),
 result('Practice'+i,'They mark the mistake in the journal. Tomorrow is another chance.',3,3,0,0,{bStamina:-1}),B),and(parent,is(i))));
 family.push(
  opt('Give up the wagon seat',result('Seat','A dry seat for the child and another mile on foot for the parent.',8,-5,0,0,{aStamina:-1,bHealth:1,bHygiene:1}),parent),
  opt('The pocket frog',menu('Pocket','A muddy frog blinks up from the best Sunday coat.',[
   opt('Keep it until morning',result('Frog','The frog spends one glorious day as captain of the water bucket.',8,2,0,0,{Hygiene:-1,Morale:2})),
   opt('Return it to the creek',result('Release','The child names the creek for their small friend.',4,-3)),
   opt('Make them wash the coat',result('Wash','A clean coat and a very muddy look.',-2,7,0,0,{bHygiene:1,bStamina:-1})),back]),parent),
  opt('Are we there yet?',menu('Hill','For the forty-seventh time, is that hill Oregon?',[
   opt('Tell a tall tale',result('Tale','Oregon moves west every time someone asks. They watch the hill closely.',6,-5,0,0,{Morale:1})),
   opt('Give them the mile tally',result('Tally','Counting wheel turns keeps the child busy until supper.',4,0,0,0,{bStamina:1})),
   opt('Groan loudly',result('Groan','An echo answers from the hill. Now there are two of them.',-3,9,0,0,{aStamina:-1})),back]),parent),
  opt('Let the child lead the crossing?',menu('Storm','Thunder rolls. The child wants to take the team across.',[
   opt('Trust them',skill('Wayfinding',result('Proud','They find solid ground. The parent beams.',25,-10,0,0,{Morale:2}),result('Slip','One slip on the bank leaves a bruised knee.',4,6,0,0,{bHealth:-1}),B)),
   opt('Forbid it',result('No','The crossing is safe. Supper is silent.',-4,18,0,0,{bMorale:-1})),back]),parent),
  opt('Start a mud war',result('Mud','Burrs in the boots. A hat in the creek. Somebody is telling Ma.',8,4,0,0,{Hygiene:-1,Morale:2}),siblings),
  opt('Dare them to jump the creek',skill('Composure',result('Jump','They land laughing on the other side.',10,-2,0,0,{Morale:1}),result('Sprain','An ankle gives way on the landing.',-4,10,0,0,{bHealth:-1}),B),siblings),
  opt('The missing heirloom',menu('Secret','After all these years, the lost silver locket turns up in a sewing kit.',[
   opt('Bury the grudge',result('Unbreakable','They split the two portraits inside. Nothing will part these siblings.',30,-100,0,2,{Morale:2})),
   opt('Bring up old favorites',result('Favorite','The argument lasts two miles.',-12,25,0,0,{Morale:-1})),back]),and(siblings,is(1))),back);
 family.splice(-1,0,
  opt('Discipline after a dare',gate(lt('$LifeCare',4),result('Strict','A stern lesson and a morning spent hauling water.',-3,12,0,0,{bMorale:-1,bStamina:1}),result('Kind','They practice the safe way to ford a creek.',8,-6,0,0,{bMorale:1})),parent),
  opt('The last dry blanket',menu('Blanket','Both insist they got the wet side last night.',[
   opt('Trade halfway through the night',result('Half','They wake at midnight to swap places.',9,-12,0,0,{Stamina:-1})),
   opt('Tell the leader',result('Tell','The leader takes the blanket. Both sulk.',-6,18,0,0,{Morale:-1})),back]),siblings),
  opt('Flush game together',result('Flush','One whistles, the other waits by the rabbit run.',8,-4,0,0,{itemMeat:4}),siblings));
 for(const [job,test] of [['Hunting','Shooting'],['Fishing','Wayfinding'],['Repair','Carpentry']]){
  family.splice(-1,0,opt(job+' lesson',skill(test,
   result(job+'Pride','The child finishes without help. Their proud teacher tells everyone twice.',14,-8,0,0,{Morale:2,...(job==='Hunting'?{itemMeat:4}:{})}),
   result(job+'Panic','A small scrape sends the parent running. The child insists on another try.',2,8,0,0,{aMorale:-2,bHealth:-1}),B),parent));
 }
 const familyMenu=menu('Blood','Family ties',family);
 const fight=result('Brawl','Fists fly. The cook separates them with a ladle. Sworn enemies.',-30,100,-50,1,{Health:-2,Hygiene:-1});
 const feud=menu('Feud','The tools have gone missing again.',[
  quests&&opt('Burying the Hatchet / Sabotage',result('Blame','A snapped axle pin looks filed down. Now both must repair it.',-5,15,0,9),and(ordinary,is(1),ge(tension,50))),
  quests&&opt('Burying the Hatchet / Brace the axle',skill('Carpentry',result('Axle','They lift together and find the missing pin under the wagon.',20,-10,0,10,{Stamina:-1}),
   result('Brace','The brace breaks. They will need another try.',0,5,0,0,{Stamina:-1})),and(ordinary,is(9))),
  quests&&opt('Burying the Hatchet / Decide the truce',menu('Truce','The pin was worn through. Nobody filed it.',[
   opt('Shake hands',result('Allies','The fiercest rivals make unlikely allies.',35,-100,0,8,{Stamina:2,Morale:1})),opt('Swing first',fight),back]),and(ordinary,is(10))),
  quests&&opt('Investigate the missing supplies',menu('Suspect','Someone moved the tools. One traveler insists it was sabotage.',[
   opt('Examine the tracks',skill('Wit',result('Clue','The tracks lead to a pack rat nest. They agree to mend the damage.',12,-12,0,9),result('Wrong','They mistake boot prints for evidence.',-8,18,0,9))),
   opt('Take a side',result('Judge','A verdict without evidence makes an enemy.',-20,30,0,9)),
   opt('Order a joint repair',result('Order','They take opposite ends of the broken axle.',0,3,0,9)),back]),and(ordinary,is(1),ge(tension,50))),
  opt('Caught between friends',menu('Middle','Both want a witness to settle the argument. A friend has to choose.',[
   opt('Hear them separately',result('Listen','Under the anger, both are afraid of the same thing.',10,-22,0,0,{Morale:1})),
   opt('Side with the louder voice',result('Louder','One is vindicated. The other leaves the fire.',-10,18,0,0,{bMorale:-1})),
   opt('Take both watches',result('Watches','The argument dies out while a friend stands guard.',8,-15,0,0,{aStamina:-2,bStamina:1})),back]),and(ge(tension,25),ge(['CountGroup',party],3))),
  opt('Refuse to share the medicine',menu('Refuse','The medicine chest has a new padlock.',[
   opt('Have the leader intervene',result('Unlock','The lock comes off. Everyone gets a fair share.',6,-14)),
   opt('Let the feud simmer',result('Lock','The key disappears into a pocket.',-7,17,0,0,{Morale:-1})),back]),ge(tension,50)),
  opt('Issue an ultimatum',menu('Final','One more insult and someone will swing.',[opt('Fight',fight),opt('Separate their duties',result('Split','One takes dawn watch, the other takes dusk.',0,-30)),back]),and(ordinary,is(1),ge(tension,75))),
  opt('Ask a peacemaker to step in',gate(eq('$LifeCalm',1),result('Mediator','The quietest voice gets everyone to listen.',12,-35,0,0,{pMorale:1}),result('Sides','Choosing sides only makes things worse.',-4,8)),ge(['CountGroup',party],3)),
  opt('One-up them with a wagon wheel',result('Wheel','One wheel was impressive. Two was a mistake.',-8,22,0,0,{pMorale:1,aStamina:-1})),
  opt('Heart-to-heart',result('Peace','An apology offered in private is easier to accept.',10,-24,0,0,{Morale:1})),back]);
 const rescueOptions=[
  opt('Stand your ground',skill('Shooting',result('E_Fam_Bear_Pass','They drive off the bear and bring their game home.',25,-10,0,0,{itemMeat:5,Morale:2}),
   result('E_Fam_Bear_Fail','A claw rakes the rescuer across the shoulder.',4,5,0,0,{aHealth:-2}))),
  opt('Warning shot / 1 ammo',result('Shot','A shot over the bear sends it running.',15,0,0,0,{itemItemAmmo:-1}),has('ItemAmmo')),
  opt('Patch the ankle / 1 herbal remedy',result('Patch','They bind the ankle behind a fallen tree.',20,0,0,0,{itemItemMedHerbal:-1,bHealth:1}),has('ItemMedHerbal')),
  opt('No one left behind',result('Hero','They carry their friend all the way back. They are family now.',35,-100,0,7,{aStamina:-2,bHealth:1}),and(ordinary,is(1,7),ge(bond,65),lt(tension,25)))];
 const rescue=set('$LifeBeast',['RandomInt',1,3],gate(eq('$LifeBeast',1),menu('Rescue','A grizzly charges as {CharacterName1} twists an ankle!',rescueOptions),
  gate(eq('$LifeBeast',2),menu('Cat','A cougar is stalking the injured hunter.',rescueOptions),menu('Snake','A rattler coils beside a twisted ankle.',rescueOptions))));
 // Group subtraction identifies an affected traveler, even at full Health.
 const maladies=['Cholera','Dysentery','Fever','Measles','Typhoid','Infection'];
 const ill=who=>or(lt(['GetCharacterStat','Health',who],3),...maladies.map(name=>eq(['CountGroup',['GroupSubtract',who,['GroupWithStatus',name]]],0)));
 const nursing=(patient,helper,key)=>menu('Nurse'+key,'A companion needs help before the next leg. Who takes the watch?',[
  opt('Take the night watch',stat(helper,'Stamina',-1,stat(patient,'Health',1,result('Vigil'+key,'A damp cloth, a clean cup, and someone there at sunrise.',12,-8)))),
  opt('Prepare a poultice / 1 herbal remedy',makeInv('ItemMedHerbal',-1,skill('Medical',stat(patient,'Health',2,result('Salve'+key,'The patient manages breakfast. The fever still needs watching.',18,-10)),stat(patient,'Health',1,result('Spill'+key,'Half the poultice spills, but the rest brings some relief.',6,-3)),helper)),has('ItemMedHerbal')),
  opt('Shoulder their chores',stat(helper,'Stamina',-1,stat(patient,'Stamina',2,result('Share'+key,'One pack is heavier. The other traveler can finally rest.',10,-4)))),back]);
 const regions=[
  ['Mountains','Snow closes the pass.','Share a buffalo robe','Stamp a path through the drift','Health','Stamina'],
  ['Desert','Heat shimmers over the wagon ruts.','Divide the last canteen','Stretch canvas for shade','Stamina','Hygiene'],
  ['Forest','A fallen pine blocks the trail.','Saw through the trunk','Find a path among the roots','Stamina','Morale'],
  ['Water','The raft turns broadside in the current.','Throw a safety line','Pull together on the oars','Health','Stamina'],
  ['HillyPrairies','The loaded wagon rolls backward.','Chock the wheel','Lead the oxen up the grade','Morale','Stamina'],
  ['Prairies','Grass bends in the wind. A wolf circles the herd.','Guard the oxen','Light a second watch fire','Morale','Health']
 ];
 const terrain=regions.reduceRight((next,[region,prompt,help,job,first,second])=>gate(['IsRegion',region],menu(region,prompt,[
  opt(help,result(region+'Help','They reach shelter together. One takes the hard shift so the other can recover.',12,-6,0,0,{aStamina:-1,['b'+first]:1})),
  opt(job,skill(region==='Water'?'Composure':'Wayfinding',result(region+'Pass','They read the danger in time. Others follow their lead.',16,-8,0,0,{[second]:1,Morale:1}),result(region+'Miss','They double back after a close call.',-3,8,0,0,{Stamina:-1}))),
  opt('No one left behind',result(region+'Save','They go back for their friend. The party waits until everyone is accounted for.',25,-35,0,7,{aStamina:-2,bHealth:1,pMorale:2}),and(ordinary,is(1,7),ge(bond,65),lt(tension,25))),
  opt('Earn respect in a crisis',result(region+'Respect','When the team bolts, both grab the reins. Neither lets go until the wagon stops.',30,-100,0,8,{Stamina:2,Morale:1}),and(ordinary,is(1),ge(tension,50))),back]),next),root);
 const work=menu('Work','Two sets of hands',[
  opt('Hunt together',rescue),
  opt('Face the terrain together',terrain,or(...regions.map(([r])=>['IsRegion',r]))),
  opt('Care for {CharacterName}',nursing(A,B,'First'),ill(A)),
  opt('Care for {CharacterName1}',nursing(B,A,'Second'),ill(B)),
  opt('Stand guard against wolves',skill('Shooting',result('Pack','A shot rings out. The herd settles and nobody loses an ox.',10,-4,0,0,{Morale:1,itemItemAmmo:-1}),result('Scare','The shot scatters the pack, but the frightened oxen keep them up all night.',4,6,0,0,{Stamina:-1,itemItemAmmo:-1})),has('ItemAmmo')),
  opt('Midnight axle repair',result('Midnight','Rain runs down their collars until the last peg goes in.',14,-4,0,0,{Stamina:-1,Hygiene:-1})),
  opt('Foraging wager',skill('Wayfinding',result('Win','A rabbit trail leads straight to supper.',8,-3,0,0,{itemMeat:5}),result('Lose','A long walk for a handful of thistles.',-3,10,0,0,{Stamina:-1}))),
  opt('Wagon chores showdown',gate(ge('$LifeTemper',7),result('Chores','They spend more time arguing than scrubbing.',-3,16,0,0,{Morale:-1}),result('Clean','The kettle shines for the first time since Missouri.',8,-6,0,0,{Hygiene:1}))),
  opt('Win a hunting wager',skill('Shooting',result('Prize','The rival counts the birds twice. Four portions and the purse are yours.',6,-4,0,0,{itemMeat:4,itemMoney:3}),result('WagerLoss','The prize goes to the rival. They carry the game back in silence.',-4,12,0,0,{aStamina:-1})),or(ge(tension,50),ge('$LifeTemper',7))),
  opt('Back each other against bandits',skill('Composure',result('Bandits','One keeps talking while the other brings the wagon around. Both escape with the supplies.',18,-8,0,0,{Morale:2}),result('Robbed','They get away, leaving a portion of meat on the trail.',4,5,0,0,{itemMeat:-1})),and(ge(bond,30),has('Meat'))),
  opt('Carry their pack',result('Load','A burden shared feels lighter.',10,-5,0,0,{aStamina:-1,bStamina:2})),back]);
 const gifts=menu('Gifts','Choose something from the wagon.',[
  ...[['ItemCoffee','Coffee','Stamina'],['ItemClothes','Clothes','Hygiene'],['Meat','Meat','Health']].map(([item,label,k])=>opt('Give 1 '+label,result('Gift'+item,'A small gift. A long silence finally broken.',12,-18,0,0,{['item'+item]:-1,[k]:1}),has(item))),back]);
 const jokes=[
  ['Thermostat','Someone has adjusted the wagon thermostat again. Close the flap.'],
  ['Jerky','A name written on a strip of jerky does not make it private property.'],
  ['Ghosting','You have been ghosting me for miles. I was walking behind you.'],
  ['Influencer','Hold that pose. My three sketchbook followers need to see this.'],
  ['Road rage','The oxen refuse to merge. Nobody used a turn signal.'],
  ['Therapy','The flour sack is listening. Tell it how that made you feel.']
 ];
 const punchlines=[
  menu('Flap',jokes[0][1],[opt('Keep it open',result('ColdFlap','Everyone wakes with frost on their eyebrows.',-3,12,0,0,{Stamina:-1})),opt('Split the difference',result('Fold','The half-open flap pleases both camps.',6,-6,0,0,{Morale:1})),back]),
  menu('Crime',jokes[1][1],[opt('Accuse a rival',result('Accuse','The accused produces a perfectly labeled alibi.',-5,17)),opt('Blame a child',result('Crumbs','The crumbs are in your own whiskers.',-6,10,0,0,{aMorale:-1}),parent),opt('Confess',result('Confess','They split the last strip.',8,-10)),back]),
  gate(lt('$LifeJoke',4),result('Silent','Fourteen miles of silence.',-4,8,0,0,{Morale:-1,aComposure:1}),result('Ghost',jokes[2][1],8,-3,0,0,{Morale:2})),
  result('Sketch',jokes[3][1],8,0,0,0,{Stamina:-1,Morale:2}),
  gate(ge('$LifeTemper',7),result('Glare','The ox stares back. Nobody blinks.',-3,10),result('Lantern',jokes[4][1],4,0,0,0,{Morale:1})),
  result('Therapy',jokes[5][1],5,-18,0,0,{Morale:1})
 ];
 const camp=menu('Camp','A spare hour before lights out',[
  opt('Give a gift',gifts),
  opt('Truth or dare',gate(ge('$LifeJoke',7),result('Dare','They dare the cook to eat his own stew.',10,4,0,0,{pMorale:1}),result('Truth','A story from home brings the fire circle closer.',8,-8))),
  opt('Try frontier stew',gate(lt(['RandomInt',1,100],51),result('Chef','The taste is awful. Neither can stop laughing.',10,0,0,0,{Morale:2}),result('Sick','They bury the recipe.',-2,6,0,0,{Hygiene:-1}))),
  opt('Sketch a family portrait',result('Portrait','In the journal everyone is smiling. Even the oxen.',8,-6,0,0,{pMorale:1})),
  opt('Carve initials in a walking stick',result('Carve','One name is spelled wrong. They keep it that way.',6,0)),
  c.modernHumor!==false&&opt('Modern frontier comedy',menu('Modern','Pick a running joke.',jokes.map(([label,text],i)=>opt(label,punchlines[i],i===5?eq('$LifeCalm',1):undefined)).concat(back))),back]);
 const entries=[
  [and(parent,is(1)),'Passing the Torch / Gather plants with your child. Medical knowledge helps.'],
  [and(parent,is(2)),'Passing the Torch / Let your child find a route through the hills.'],
  [and(parent,is(3)),'Passing the Torch / Trust your child with the reins in a storm.'],
  [parent,'Coming of age / These travelers now share responsibility for the wagon.'],
  [and(siblings,is(2)),'Unbreakable siblings / A hard day is easier when they work together.'],
  [siblings,'Siblings / Ask about the missing locket before another fight breaks out.'],
  [is(11,13),'Too Flirty / Face the rumors together.'],
  [is(12,14),'Too Flirty / A second invitation will put trust to the test.'],
  [is(2),'Sweethearts / Propose under the stars to start planning a wedding.'],
  [is(3),'Engaged / Prepare the feast. A little wit goes a long way.'],
  [is(4),'The feast is ready / Exchange vows before the party.'],
  [and(is(5),ge(tension,60)),'Strained marriage / Try a heart-to-heart or bring a gift.'],
  [is(5),'Devoted spouses / Watch over each other through illness and hard travel.'],
  [is(6),'Estranged / A sincere apology can open the way back.'],
  [is(7),'Found family / The hardest crossings bring out the best in this pair.'],
  [is(8),'Unlikely allies / Their rivalry has turned into mutual respect.'],
  [is(9),'Burying the Hatchet / Repair the axle together.'],
  [is(10),'Burying the Hatchet / Settle the grudge before it comes to blows.'],
  [ge(tension,75),'Sworn enemies / Defuse the ultimatum before someone gets hurt.'],
  [ge(tension,50),'Bitter rivals / Investigate the missing supplies or prove yourself in a crisis.'],
  [ge(tension,25),'Annoyed / A private talk could put this right.'],
  [ge(spark,40),'Ready to confess / Speak under the stars.'],
  [ge(spark,20),'Awkward crush / Wildflowers might help.'],
  [ge(bond,65),'Best friends / A heroic rescue can turn friendship into found family.'],
  [ge(bond,30),'Campfire buddies / Carry a pack or share a watch.'],
  [ge(bond,1),'Trail acquaintances / A shared task will help build trust.']
 ];
 const journal=entries.reduceRight((next,[condition,txt],i)=>gate(condition,makePage({key:'E_Life_Status'+i,txt,charA:A,charB:B,next:root}),next),
  makePage({key:'E_Life_Strangers',txt:'Strangers / Tell a story from home to break the ice.',charA:A,charB:B,next:root}));
 const talk=node('DevRerouteNode',{});
 const main=menu('Main','{CharacterName} and {CharacterName1}    Bond {Num0}    Tension {Num1}    Spark {Num2}',[
  c.talkSystemEnabled!==false&&opt('Talk about the trail',talk),
  opt('Courtship and marriage',romance,and(ordinary,is(1,2,3,4,5,6,11,12,13,14))),
  opt('Family ties',familyMenu,ge('$LifeKin',1)),
  opt('Grudges and forgiveness',feud),
  c.coOpQuests!==false&&opt('Work and hunt together',work),
  c.campfireActivities!==false&&opt('Around the campfire',camp),
  opt('Choose someone else',picker),opt('Hit the trail',exit),opt('Read the relationship journal',journal)]);
 sd.Nodes[main].Text.push(['Num0',bond],['Num1',tension],['Num2',spark]);
 sd.Nodes[root].Next=main;
 const raw='$LifeRaw';
 const decode=assign({Stage:div(raw,unit),Spark:mod(div(raw,10201),101),Tension:mod(div(raw,101),101),Bond:mod(raw,101)},gate(eq('$LifeAuto',1),night(),root));
 // Snapshot only the six registered integers for the UE4SS reader.
 const choices=[];
 let dawn=node('DevRerouteNode',{});
 const endDawn=dawn;
 const auto=[];
 for(const [i,p] of pairs.entries()){
  const {a,b}=p, x=slot(a),y=slot(b), group=['GroupAdd',x,y], v=value(p);
  const stats=[a,b].map(j=>c.personalities?.[j]||{});
  const high=k=>Math.max(...stats.map(s=>Number(s[k]??5)));
  const calm=[0,1,2,3].filter(j=>j!==a&&j!==b&&c.personalities?.[j]?.temper<=3);
  const others=pairs.filter(q=>q!==p&&!kin(q)&&[q.a,q.b].some(j=>j===a||j===b));
  const triangle=others.length?gate(or(...others.map(q=>and(alive(q),ge(mod(div(value(q),10201),101),40),lt(div(value(q),unit),6)))),set('$LifeTriangle',1,decode),decode):decode;
  const start=assign({A:x,B:y,Index:i,Raw:v,Kin:kin(p),Care:Number(stats[0].nurturing??5),Loyal:Number(stats[0].loyalty??5),Temper:high('temper'),Joke:high('mischief'),Flirt:c.backstoryHook==='too_flirty'?10:high('flirtiness'),
   Triangle:0,Calm:0},calm.length?gate(or(...calm.map(j=>['IsCharacterAlive',slot(j)])),set('$LifeCalm',1,triangle),triangle):triangle);
  choices.push({label:'{CharacterName} & {CharacterName1}',nextNode:set('$LifeAuto',0,start),condition:alive(p)});
  const s=div(v,unit), t=mod(div(v,101),101), f=mod(div(v,10201),101), bnd=mod(v,101);
  const next=dawn;
  let n=next;
  if(!kin(p)){
   if(c.spendNightMode==='auto')auto.push([and(alive(p),ge(s,2),lt(s,6),lt(t,60)),start]);
   const care=(patient,helper,n)=>gate(ill(patient),
    stat(helper,'Morale',-1,stat(patient,'Health',1,n)),n);
   const weather=gate(or(['IsRegion','Water'],['IsRegion','Mountains']),stat(group,'Morale',2,next),next);
   let spouse=care(x,y,care(y,x,weather));
   if(high('loyalty')>=7)spouse=gate(lt(['CountItem','Meat'],5),stat(x,'Stamina',-1,stat(y,'Health',1,spouse)),spouse);
   const closeFriends=gate(ill(x),stat(y,'Stamina',-1,stat(x,'Stamina',1,next)),gate(ill(y),stat(x,'Stamina',-1,stat(y,'Stamina',1,next)),stat(group,'Stamina',1,next)));
   n=gate(eq(s,5),gate(ge(t,60),stat(group,'Morale',-1,next),spouse),
    gate(eq(s,6),stat(group,'Morale',-1,next),
    gate(eq(s,8),stat(group,'Stamina',2,stat(group,'Morale',1,next)),
    gate(eq(s,7),gate(or(['IsBrokenDown'],['IsRegion','Mountains'],['IsRegion','Water']),stat(group,'Morale',2,next),stat(group,'Morale',1,next)),
    gate(and(ge(s,2),lt(s,5)),stat(group,'Morale',2,next),
    gate(ge(t,50),stat(group,'Stamina',1,stat(group,'Morale',-1,next)),
    gate(ge(f,20),stat(group,'Morale',1,next),
    gate(ge(bnd,65),closeFriends,gate(ge(bnd,30),stat(group,'Morale',1,next),next)))))))));
  }else if(kin(p)===2)n=gate(or(eq(s,2),lt(['GetCharacterStat','Morale',x],3),lt(['GetCharacterStat','Morale',y],3)),stat(group,'Morale',1,next),next);
  else if(stats[0].nurturing>=7)n=gate(ill(y),stat(y,'Health',1,stat(y,'Hygiene',1,next)),next);
  if(kin(p)===1)n=gate(or(['IsRegion','Mountains'],['IsRegion','Desert']),stat(x,'Stamina',-1,n),n);
  const initial=pack(seed(c,p.canonKey));
  dawn=gate(alive(p),gate(or(lt(v,unit),ge(v,16*unit)),makeQV(p.qv,initial,false,n),n),next);
 }
 const pick=makeMenu({charA:'$FamLive0',charB:'$FamLive1',promptKey:'E_Life_Pick',promptTxt:'Who will spend time together today?',options:choices.concat(opt('Hit the trail',exit))});
 pairs.forEach(({a,b},i)=>sd.Nodes[pick].MenuOptions[i].Text.splice(1,2,['Character',slot(a)],['Character1',slot(b)]));
 sd.Nodes[picker].Next=pick;
 function fallout(pair,open,next){
  if(!dynamic)return next;
  const v=value(pair),married=eq(div(v,unit),5);
  // A public split ends courtship. A confession leaves room for repair.
  const rewrite=(state,friction)=>makeQV(pair.qv,add(mul(state,unit),add(mul(mod(div(v,10201),101),10201),add(friction*101,mod(v,101)))),false,next);
  return gate(married,rewrite(open?6:5,open?95:70),rewrite(1,open?80:55));
 }
 return {picker,dawn,adjust,commit,fallout,finish(talkMenu,hub){
  sd.Nodes[talk].Next=talkMenu;
  sd.Nodes[resume].Next=gate(eq('$LifeAuto',1),hub,exit);
  const afterSnapshot=auto.reduceRight((n,[cond,start])=>gate(and(cond,lt(['RandomInt',1,100],26)),set('$LifeAuto',1,start),n),hub);
  sd.Nodes[endDawn].Next=pairs.reduceRight((n,p,i)=>set('$LifePair'+i,value(p),n),afterSnapshot);
 }};
}

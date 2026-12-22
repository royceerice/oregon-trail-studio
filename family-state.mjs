// One registered integer per pair. Every valid value fits exactly in 24 bits.
export const keys=['0_1','0_2','0_3','1_2','1_3','2_3'];
export const slots=['Char1','Char2','Char3','Char4','Char2Found','Char3Found'];
export const unit=101**3;
export const clamp=x=>Math.min(100,Math.max(0,Math.round(Number(x)||0)));
export function pack({stage,bond,tension,spark}){
 return stage*unit+clamp(spark)*10201+clamp(tension)*101+clamp(bond);
}
export function unpack(n){
 if(!Number.isInteger(n)||n<unit||n>=16*unit)return null;
 return {stage:Math.floor(n/unit),bond:n%101,tension:Math.floor(n/101)%101,spark:Math.floor(n/10201)%101};
}
export function seed(c,key){
 const type=c.pairs?.[key]||'none', kin=['parent_child','child_parent','siblings'].includes(type);
 let [stage,bond,tension,spark]=({
  buddies:[1,35,0,0],best_friends:[1,70,0,0],rivals:[1,5,55,0],crush:[1,20,5,32],
  sweethearts:[2,55,5,60],spouses:[5,80,5,75],strained_spouses:[5,50,65,50],
  affair_lovers:c.cheatingEnabled===false?[1,20,0,0]:[2,45,30,60],
  parent_child:[1,60,5,0],child_parent:[1,60,5,0],siblings:[1,55,15,0]
 })[type]||[1,0,0,0];
 if(key==='0_1'&&!kin){
  if(c.backstoryHook==='eloped') [stage,bond,tension,spark]=[5,85,25,75];
  if(c.backstoryHook==='secret_crush') [stage,bond,tension,spark]=[1,25,5,40];
  if(c.backstoryHook==='old_grudge') [stage,bond,tension,spark]=[1,5,65,0];
 }
 if(!kin&&c.backstoryHook==='love_triangle'&&['0_1','0_2'].includes(key)) [stage,bond,tension,spark]=[1,35,20,55];
 const v=c.startMeters?.[key];
 return {stage,bond:clamp(v?.bond??bond),tension:clamp(v?.tension??tension),spark:kin?0:clamp(v?.spark??spark)};
}
export function describe(type,{stage:s,bond:b,tension:t,spark:f}){
 if(type==='siblings')return s===2?'Unbreakable siblings':'Siblings';
 if(['parent_child','child_parent'].includes(type))return ['','Passing the Torch / Foraging','Passing the Torch / Navigation','Passing the Torch / Courage','Coming of age'][s]||'Parent and child';
 if(s>=11)return 'Too Flirty / '+(s%2?'Jealousy':'Trust test');
 if(s!==1)return ['', '', 'Sweethearts','Wedding / Prepare the feast','Wedding / Ceremony',t>=60?'Strained marriage':'Devoted spouses','Estranged','Found family','Unlikely allies','Hatchet / Teamwork','Hatchet / Reckoning'][s];
 return t>=75?'Sworn enemies':t>=50?'Bitter rivals':t>=25?'Annoyed':f>=20?'Awkward crush':b>=65?'Best friends':b>=30?'Campfire buddies':b?'Acquaintances':'Strangers';
}

import {layout,nativeBuild} from '../native.mjs';
import fs from 'node:fs';
const cache='cache/extracted', db=JSON.parse(fs.readFileSync(cache+'/TheOregonTrail/Content/DB/GameDB.json'));
const id='Map_2_05_Default';
const {points}=layout(cache,db.WaypointMaps[id].VisualLink);
console.log(points);
const xy={Node_LocStart:[86,58],Node0:[79,65],Node1a:[65,29],Node1b:[57,77],Node2a:[43,19],Node2b:[34,43],Node2c:[29,79],Node_LocEnd:[14,49]};
const p={id:'ash-ford-native',title:'Ash Ford · Native crossing',start:'Cedar Camp',destination:'Ash Ford',mode:'native',road:'Route01',layout:id,story:[],scenes:[],map:{},trail:Object.keys(xy).map(k=>({id:k,nativeNode:k,name:k==='Node_LocStart'?'Cedar Camp':k==='Node_LocEnd'?'Ash Ford':k,x:xy[k][0],y:xy[k][1]})),routes:Object.keys(db.WaypointConnections).filter(k=>k.startsWith(id+'#')).map(k=>{const [,from,to]=k.split('#');return {from,to,miles:10}})};
nativeBuild(p,'work/native-test',cache);
fs.writeFileSync('work/native-test.json',JSON.stringify(p,null,2))

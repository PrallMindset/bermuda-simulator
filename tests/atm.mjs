// Verify both sides of the actual street sign and exercise the real cash UI
// without a renderer or a live save file.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {z as rapier} from '../assets/rapier-DF-pmKUu.js';
await rapier.init();
const asset=path=>readFileSync(new URL('../assets/'+path,import.meta.url));
const game=asset('bermuda-game.js').toString();
const start=game.indexOf('const BermudaMotion');
const end=game.indexOf('const Vf=new URLSearchParams(location.search)');
assert(start>=0&&end>start);
const source=game.slice(start,end).replace('import{z as Yi}from"./rapier-DF-pmKUu.js";','');
const element=()=>({style:{},relList:{supports:()=>true},addEventListener(){},appendChild(){},append(){},
  classList:{add(){},remove(){},toggle(){}},querySelector:element});
const document={createElement:element,querySelectorAll:()=>[],getElementById:element,querySelector:element,
  body:element(),addEventListener(){}};
const storage={getItem:()=>null,setItem(){}};
const win={innerWidth:1280,innerHeight:720,addEventListener(){},location:{search:'',href:'https://example.test/'}};
const load=Function('Yi','window','self','document','location','localStorage','sessionStorage','createImageBitmap',
  source+';return {T:K7,facade:FG,Atms:lV,Game:wu,Cash:aV,config:ks,project:gk,Loader:$7,decoder:jT}');
const {T,facade,Atms,Game,Cash,config,project,Loader,decoder}=
  load(rapier,win,globalThis,document,win.location,storage,storage,async()=>({width:1,height:1,close(){}}));
const bank=facade(),sign=bank.getObjectByName('ATM');
assert(sign&&sign.children.length===2);
bank.updateMatrixWorld(true);
// Rays at the middle of the T must strike the lettering first, including
// the face that used to be obstructed by the sign bracket.
for(const text of sign.children){
  assert.equal(text.material.color.getHex(),0xffffff);
  const local=new T.Vector3(-.03,0,0);
  const target=text.localToWorld(local);
  const normal=text.getWorldDirection(new T.Vector3());
  const ray=new T.Raycaster(target.clone().addScaledVector(normal,2),normal.negate());
  const hit=ray.intersectObject(bank,true)[0];
  assert(hit?.object===text,'wall or mounting arm hides the ATM sign');
}
const entries=project(JSON.parse(asset('world/atms.json')).atms,'pos');
const data=asset('props/atm.glb');
const model=(await new Loader().setMeshoptDecoder(decoder).parseAsync(
  data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')).scene;
for(const mesh of [model,null]){
  const boxes=[];
  const atms=new Atms(entries,()=>.15,(...box)=>boxes.push(box));
  atms.setModel(mesh);
  assert.equal(atms.group.children.length,entries.length);
  atms.group.traverse(m=>assert(!m.isSprite,'unexpected overhead label'));
  assert.equal(boxes.length,entries.length);
  let menu;
  const state={
    atms,cash:new Cash(),mode:'playing',opts:{test:true},atmOpen:-1,
    ui:{showAtm(data){menu=data},toast(){}},wallet:{money:0,deposit(n){this.money+=n}}
  };
  for(const name of ['openAtm','showAtm','atmPick','atmConfirm','closeAtm'])state[name]=Game.prototype[name];
  for(const [i,{front,meta}] of atms.list.entries()){
    const [x,,z]=boxes[i];
    assert(Math.abs(Math.hypot(x-front.x,z-front.z)-config.depth/2-.55)<1e-6);
    assert.equal(atms.spotAt(front.x,front.y,front.z),i);
    assert.equal(atms.spotAt(front.x,front.y+5,front.z),-1);
    state.openAtm(i);
    assert.equal(menu.name,meta.name);
    assert.deepEqual(menu.choices,config.amounts);
    const balance=state.wallet.money;
    state.atmPick(1);
    state.atmConfirm();
    assert.equal(state.wallet.money,balance+config.amounts[1]);
    assert.equal(menu,null);
  }
}
console.log('ATM sign clear on both faces. All street machines support interaction and withdrawals with or without the GLB.');

// Run from the repository root with Node 24, after build-game.mjs.
// Use the actual game, physics, taxi and controller without starting the browser loop.
import {registerHooks} from 'node:module';
registerHooks({load(url,ctx,next){
  if(!url.endsWith('/assets/bermuda-game.js'))return next(url,ctx);
  const src=String(next(url,ctx).source);
  const start=src.indexOf('const Vf=new URLSearchParams(location.search),SX=');
  if(start<0)throw Error('Game entry changed');
  return {format:'module',shortCircuit:true,source:src.slice(0,start)+';export {K7 as T,Kj,Xj,uY,nX,i6,wu,Bravo,Gx,bd,bm,xo,nh,zb,vn,n6,$7,Ow,Qw,Uw,z0,jT}'};
}});
const noop=()=>{},el=()=>({children:[],dataset:{},style:{},relList:{supports:()=>true},addEventListener:noop,append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},remove:noop,classList:{toggle:noop,remove:noop,add:noop},getContext:()=>new Proxy({measureText:()=>({width:75}),createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop})});
const ids={};globalThis.document={body:el(),createElement:el,getElementById:k=>ids[k]??=el(),addEventListener:noop,querySelectorAll:()=>[]};
globalThis.Image=class {async decode(){} addEventListener(){}};
globalThis.window=globalThis;globalThis.location=new URL('http://localhost/');globalThis.addEventListener=noop;globalThis.self=globalThis;
const {T,Kj,Xj,uY,nX,i6,wu,Bravo,Gx,bd,bm,xo,nh,zb,vn,n6,$7,Ow,Qw,Uw,z0,jT}=await import('../assets/bermuda-game.js');
await Kj();const physics=new Xj();const player=new uY(physics);const taxi=new i6(physics);
console.log('READY',taxi.group.children.length)
import assert from 'node:assert/strict';
document.querySelector=()=>null;
document.createElementNS=el;
const scene=new T.Scene();scene.add(taxi.group);
const dispatch=new nX(),g=Object.assign(Object.create(wu.prototype),{doorT:-1,pcGame:{},pong:{},inv:{stash:{}},physics,player,taxi,scene,dispatch,avatar:{root:new T.Group()},cam:{camera:new T.PerspectiveCamera(),snap:noop},input:{holdA:noop},ui:{toast:console.log,showTaxi:noop},renderer:{render(){scene.updateMatrixWorld()}},sound:{voice:noop,play:noop},opts:{test:true},mode:'playing',spawn:{x:0,z:0},ride:{car:-1},duel:{fighter:{}},inside:-1,asking:-1,atmOpen:-1,casinoOpen:-1});
physics.addBox(0,-.5,0,50,.5,50);player.teleport(1.64,.05,-.55,false);
dispatch.start({x:0,z:0,dx:0,dz:1,travel:24});dispatch.step(16);taxi.sync(dispatch);
for(let round=0;round<2;round++){
 g.enterTaxi(0);assert.equal(g.taxiOpen,true);
 console.log(ids['cab-routes'].children.map(x=>x.textContent));
 if(!round){Bravo.key(g,'PadUp');Bravo.key(g,'PadY')}else ids['cab-routes'].children[0].onclick();
 assert.ok(g.cabTrip);
 for(let i=0;i<345&&g.cabTrip;i++){
  g.stepBar();physics.step();if(g.cabTrip&&i%5===0)Bravo.draw(g);
 }
 assert.equal(g.cabTrip,null);assert.equal(taxi.group.visible,false);assert.equal(dispatch.target,null);assert.equal(g.taxiOpen,false);assert.equal(taxi.collider.translation().y,-500);
 for(let j=0;j<90;j++){player.step(Gx(),0);physics.step()}
 console.log(player.pos,player.grounded,g.busy);
 assert.equal(Bravo.here(player.pos),!round);assert.ok(player.grounded);
 if(!round){
   taxi.loadModels=noop;g.callDriver();assert.ok(dispatch.arriving);
   dispatch.step(16);taxi.sync(dispatch);console.log('Door',g.taxiDoorNear());assert.ok(g.taxiDoorNear()>=0);
 }
}
for(const [x,z,dx,dz,n] of [[1.57,1.9,0,-1,133],[-1.95,-1.57,1,0,133],[2,-3.64,1,0,345],[9,-3.64,0,-1,55]]){
 player.teleport(1607+x,.18,1593+z,false);physics.step();
 const inp=Gx();for(let i=0;i<15;i++){player.step(inp,0);physics.step()}
 inp.moveX=dx;inp.moveY=-dz;
 for(let i=0;i<n;i++){player.step(inp,0);physics.step();Bravo.update(g,1/60)}
 assert.ok(player.grounded);
 if(z>0)assert.ok(player.pos.z<1592,'front entrance');
 if(x<0)assert.ok(player.pos.x>1608,'side entrance');
 if(x===2)assert.ok(player.pos.x>1618,'central aisle');
 if(x===9)assert.ok(player.pos.z>1588.2&&player.pos.z<1588.5,'bar collision');
}

// Use actual skinned meshes and motion clips. Skip image decoding in Node.
import {readFileSync} from 'node:fs';
globalThis.createImageBitmap=async()=>({width:2,height:2,close:noop});
globalThis.ProgressEvent=class {};
const loader=new $7();loader.setMeshoptDecoder(jT);
async function read(path){
 const data=readFileSync(path);
 return loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
}
assert.equal(bd().filter(k=>k==='marlon').length,1);
assert.ok(nh('marlon'));assert.equal(xo('marlon'),'Marlon');assert.equal(zb('marlon'),1.85);
assert.ok(bm('marlon').endsWith('marlon.jpg'));
Ow.set('josh',read('assets/characters/josh.glb'));
Qw.set('marlon',read('assets/npcs/marlon.glb'));
Uw.set('swani',Promise.resolve(null));
g.avatar=new vn();await g.avatar.load('marlon',true);
assert.equal(g.avatar.current,'marlon');
const rig=g.avatar.rigs.get('marlon');
console.log('Marlon',g.avatar.modelHeight(),[...rig.actions.keys()]);
assert.ok(Math.abs(g.avatar.modelHeight()-1.85)<.05);
g.duel.shown=[];g.npcByKey=new Map();g.npcTargets=[];
const step=()=>Bravo.marlon(g,1/60,n6,z0);
step();
const actor=g.grandeRegular;
assert.ok(!actor.group.visible);
await g.avatar.setCharacter('josh');step();await actor.loading;step();
assert.ok(actor.group.visible);assert.equal(actor.avatar.current,'marlon');
for(const state of ['idle','walk','run','jump']){
 const action=rig.actions.get(state);assert.ok(action);
 action.reset().play();rig.mixer.update(.19);rig.model.updateMatrixWorld(true);
 assert.ok(rig.head.matrixWorld.elements.every(Number.isFinite));
 action.stop();
}
g.duel.shown.push({foe:{wanted:'marlon'}});step();assert.equal(actor.group.visible,false);
g.duel.shown.length=0;step();assert.equal(actor.group.visible,true);
await g.avatar.setCharacter('marlon');step();assert.equal(actor.group.visible,false);
await g.avatar.setCharacter('josh');step();assert.equal(actor.group.visible,true);
assert.equal(g.npcTargets.length,1);
player.teleport(0,.1,0,false);step();assert.equal(actor.group.visible,false);
console.log('Marlon selection, rig, NPC and co-op visibility passed');

// The Grande is a walk-in building, not a separate interior scene.
let plays=0;
globalThis.Audio=class {
 currentTime=0;paused=true;
 async play(){this.paused=false;plays++}
 pause(){this.paused=true}
};
g.sound.bus={music:{}};
g.sound.ctx={
 createGain:()=>({gain:{},connect:dest=>assert.equal(dest,g.sound.bus.music)}),
 createMediaElementSource:()=>({connect:node=>node})
};
function musicAt(x,z){
 player.teleport(1607+x,.14,1593+z,false);Bravo.clubMusic(g);
}
musicAt(1.57,.1);assert.equal(plays,0);
musicAt(1.57,-.6);
const audio=g.grandeMusic.audio;
assert.ok(audio.loop&&audio.src.endsWith('/audio/bravo-grande-loop.mp3'));
assert.equal(plays,1);
audio.currentTime=66;
musicAt(7,-3.6);assert.equal(plays,1);
g.mode='paused';Bravo.clubMusic(g);assert.ok(audio.paused);
g.mode='playing';Bravo.clubMusic(g);assert.equal(audio.currentTime,66);
assert.equal(plays,2);
musicAt(-.1,-1.57);assert.ok(audio.paused);assert.equal(audio.currentTime,0);
musicAt(.5,-1.57);assert.equal(plays,3);
musicAt(1.57,1);assert.ok(audio.paused);
console.log('Bravo Grande music: both doors, pause, restart and loop passed');

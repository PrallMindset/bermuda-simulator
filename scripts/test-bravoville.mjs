// Run from the repository root with Node 24, after build-game.mjs.
// Use the actual game, physics, taxi and controller without starting the browser loop.
import {registerHooks} from 'node:module';
registerHooks({load(url,ctx,next){
  if(!url.endsWith('/assets/bermuda-game.js'))return next(url,ctx);
  const src=String(next(url,ctx).source);
  const start=src.indexOf('const Vf=new URLSearchParams(location.search),SX=');
  if(start<0)throw Error('Game entry changed');
  return {format:'module',shortCircuit:true,source:src.slice(0,start)+';export {K7 as T,Kj,Xj,uY,nX,i6,wu,kY,FK,lV,aV,xY,Bravo,Gx,bd,bm,xo,nh,zb,vn,n6,ip,$7,Ow,Qw,Uw,z0,jT,ns,pr,u6,nd,Gs,Xf,Tm}'};
}});
const noop=()=>{},el=()=>({children:[],dataset:{},style:{},relList:{supports:()=>true},addEventListener:noop,append(...x){this.children.push(...x)},insertAdjacentHTML:noop,replaceChildren(){this.children=[]},remove:noop,classList:{toggle:noop,remove:noop,add:noop},getContext:()=>new Proxy({measureText:()=>({width:75}),createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop})});
const ids={};globalThis.document={body:el(),createElement:el,getElementById:k=>ids[k]??=el(),addEventListener:noop,querySelectorAll:()=>[]};
globalThis.Image=class {async decode(){} addEventListener(){}};
globalThis.window=globalThis;globalThis.location=new URL('http://localhost/');globalThis.addEventListener=noop;globalThis.self=globalThis;
const {T,Kj,Xj,uY,nX,i6,wu,kY,FK,lV,aV,xY,Bravo,Gx,bd,bm,xo,nh,zb,vn,n6,ip,$7,Ow,Qw,Uw,z0,jT,ns,pr,u6,nd,Gs,Xf,Tm}=await import('../assets/bermuda-game.js');
await Kj();const physics=new Xj();const player=new uY(physics);const taxi=new i6(physics);
console.log('READY',taxi.group.children.length)
import assert from 'node:assert/strict';
document.querySelector=()=>null;
document.createElementNS=el;
const scene=new T.Scene();scene.add(taxi.group);
const dispatch=new nX(),g=Object.assign(Object.create(wu.prototype),{doorT:-1,pcGame:{},pong:{},inv:{stash:{}},physics,player,taxi,scene,dispatch,avatar:{root:new T.Group()},cam:{camera:new T.PerspectiveCamera(60,16/9,.05,600),snap:noop},input:{holdA:noop},ui:{toast:console.log,showTaxi:noop},renderer:{render(){scene.updateMatrixWorld()}},sound:{voice:noop,play:noop},opts:{test:true},mode:'playing',spawn:{x:0,z:0},ride:{car:-1},duel:{fighter:{}},inside:-1,asking:-1,atmOpen:-1,casinoOpen:-1});
g.atms=new lV([{id:'city',pos:[20,20],facing:0}],()=>0,noop);
Bravo.addAtm(g,lV,null);
scene.add(g.atms.group);
assert.equal(g.atms.spotAt(20,0,20.9),0);
assert.equal(g.atms.spotAt(1609.95,.12,1592.6),-1);
assert.equal(g.atms.spotAt(1608.57,.12,1593.9),-1);
assert.equal(g.atms.spotAt(1609.95,.12,1594.05),1);
g.cash=new aV();g.wallet=new xY(0);
let screen;
g.ui.showAtm=data=>screen=data;
g.openAtm(1);
assert.match(screen.name,/Bravoville/);
assert.deepEqual(screen.choices,[100,200,500,1000]);
g.atmPick(1);g.atmConfirm();g.atmConfirm();
assert.equal(g.wallet.money,200);assert.equal(g.atmOpen,-1);
physics.addBox(0,-.5,0,50,.5,50);player.teleport(1.64,.05,-.55,false);
dispatch.start({x:0,z:0,dx:0,dz:1,travel:24});dispatch.step(16);taxi.sync(dispatch);
for(let round=0;round<2;round++){
 g.enterTaxi(0);assert.equal(g.taxiOpen,true);
 console.log(ids['cab-routes'].children.map(x=>x.textContent));
 if(!round){Bravo.key(g,'PadUp');Bravo.key(g,'PadY')}else ids['cab-routes'].children[0].onclick();
 assert.ok(g.cabTrip);
 let seen=false,exited=false,arrivalTime=0;
 for(let i=0;i<(round?415:580)&&g.cabTrip;i++){
  g.stepBar();physics.step();arrivalTime+=1/60;
  if(g.cabTrip&&i%5===0)Bravo.draw(g);
  if(!round&&i===134){
   assert.equal(Number(g.cabTrip.title.style.opacity),0);
   const face=g.bravoBlock.getObjectByName('Welcome to Bravoville').children[1];
   face.updateWorldMatrix(true,false);
   const cam=new T.PerspectiveCamera(60,16/9,.05,600);
   cam.position.copy(g.cam.fixed.pos);cam.lookAt(g.cam.fixed.look);cam.updateMatrixWorld();
   const pos=face.geometry.attributes.position;
   let width=0;
   for(let j=0;j<pos.count;j++){
    const p=new T.Vector3().fromBufferAttribute(pos,j).applyMatrix4(face.matrixWorld).project(cam);
    assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z<1&&p.z>-1,'full sign in shot');
    width=Math.max(width,Math.abs(p.x));
   }
   assert.ok(width>.6&&taxi.speed>0&&!g.cabDoor.visible);
   seen=true;
  }
  if(g.cabDoor.visible){assert.equal(taxi.speed,0);exited=true}
 }
 assert.ok(exited&&(round?arrivalTime<6.9:seen&&arrivalTime>9));
 assert.equal(Bravo.here(player.safe),!round);
 assert.equal(g.cabTrip,null);assert.equal(taxi.group.visible,false);assert.equal(dispatch.target,null);assert.equal(g.taxiOpen,false);assert.equal(taxi.collider.translation().y,-500);
 for(let j=0;j<90;j++){player.step(Gx(),0);physics.step()}
 console.log(player.pos,player.grounded,g.busy);
 assert.equal(Bravo.here(player.pos),!round);assert.ok(player.grounded);
 if(!round){
   taxi.loadModels=noop;g.callDriver();assert.ok(dispatch.arriving);
   dispatch.step(16);taxi.sync(dispatch);console.log('Door',g.taxiDoorNear());assert.ok(g.taxiDoorNear()>=0);
 }
}
// Fields are visible across the T but unreachable, even at sprint speed.
const sign=scene.getObjectByName('Welcome to Bravoville');
assert.ok(scene.getObjectByName('Bravoville · Wiesen'));
assert.ok(sign&&sign.position.x<-6&&Math.abs(sign.position.z)<.1);
for(const [x,z,dx,dz,limit] of [
 [0,23,0,1,28],[0,-23,0,-1,28],[36,0,1,0,41],[-2,1,-1,0,6.2],
 [3,20,1,0,7],[3,-20,1,0,7],[35,2,0,1,7],[35,-2,0,-1,7],
 [15,1,0,1,7]
]){
 player.teleport(1600+x,.16,1600+z);physics.step();
 const inp=Gx();inp.moveX=dx;inp.moveY=-dz;inp.sprint=true;
 for(let i=0;i<130;i++){player.step(inp,0);physics.step()}
 const actual=dx*(player.pos.x-1600)+dz*(player.pos.z-1600);
 assert.ok(Bravo.here(player.pos)&&actual<limit&&actual>=limit-.95,'edge '+[x,z,limit,actual]);
}
const address=g.cabHome={x:22,z:5,dx:1,dz:0,travel:28},originalSpawn=g.spawn;
g.gifts=[];g.avatar.resetVodka=noop;g.duel.fighter.reset=noop;g.ui.setKo=noop;
g.pong.stop=g.pcGame.stop=g.closeAsk=g.closeCode=g.stopFly=noop;
Bravo.respawn(g);physics.step();
assert.ok(Bravo.here(player.pos)&&Bravo.here(player.safe));
assert.equal(g.cabHome,address);assert.equal(g.spawn,originalSpawn);
Object.assign(g,{ponyPhase:'tunnel',ponyT:2,ponyFrom:new T.Vector3(),ponyUp:new T.Vector3(),ponyAt:new T.Vector3(),groundAt:()=>0});
g.stepPony(1/60);
assert.equal(g.ponyPhase,'drop');assert.ok(Bravo.here(player.pos));
g.ponyPhase='';
console.log('PASS three road ends, field edges, opposite house, local knockout and pony landing');

// Test the actual weather generator, including wind, both doors and the street.
const weather=g.weatherFx=new FK({sky:{setWeather:noop},sunLight:new T.DirectionalLight(),ambient:new T.HemisphereLight(),fog:new T.Fog(0xddddff,56,180)});
for(const kind of ['rain','storm','snow']){
 for(const [x,z] of [[1614,1589],[1608.5,1593.3],[1606.8,1591.5],[1602,1598],[1623.5,1613],[1623.5,1609.2]]){
  const pos=new T.Vector3(x,1.8,z);
  for(let i=0;i<8;i++){
   weather.update({kind,cloud:100,strength:1,wind:40},pos,true,i===0?4:1/60);
   Bravo.shelter(g);
   const mesh=kind==='snow'?weather.snow:weather.rain;
   const {count}=mesh.geometry.drawRange,xyz=mesh.geometry.attributes.position.array;
   assert.ok(count>100,'weather still visible outside');
   for(let j=0;j<count*3;j+=3){
    assert.ok(xyz[j]<1607||xyz[j]>1625||xyz[j+2]<1583||xyz[j+2]>1593||xyz[j+1]>=17.72,'precipitation beneath Grande roof');
    assert.ok(xyz[j]<1616.25||xyz[j]>1630.75||xyz[j+2]<1609.35||xyz[j+2]>1617.05||xyz[j+1]>=4.8,'precipitation beneath Centro roof');
   }
  }
 }
}
console.log('PASS dry Grande and Centro, wet street in rain, wind, thunderstorm and snow');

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

player.teleport(1609.95,.18,1595.3,false);physics.step();
const toward=Gx();toward.moveY=1;
for(let i=0;i<100;i++){player.step(toward,0);physics.step()}
assert.ok(player.grounded&&player.pos.z>1593.46&&player.pos.z<1594.1);
assert.equal(g.atms.spotAt(player.pos.x,player.feetY,player.pos.z),1);
console.log('PASS Bravoville ATM, sidewalk collision, entry clearance and withdrawal');
// Use actual skinned meshes and motion clips. Skip image decoding in Node.
import {readFileSync} from 'node:fs';
globalThis.createImageBitmap=async()=>({width:2,height:2,close:noop});
globalThis.ProgressEvent=class {};
const loader=new $7();loader.setMeshoptDecoder(jT);
async function read(path){
 const data=readFileSync(path);
 return loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
}
const atmModel=(await read('assets/props/atm.glb')).scene;
const bank={physics:{addBox:noop},atms:new lV([],()=>0,noop)};
Bravo.addAtm(bank,lV,atmModel);
const bounds=new T.Box3().setFromObject(bank.atms.group);
assert.ok(bounds.min.x>1609.35&&bounds.max.x<1610.55);
assert.ok(bounds.min.z>1593.08&&bounds.max.z<1593.47);
assert.ok(Math.abs(bounds.min.y-.12)<.001);
assert.equal(bd().filter(k=>k==='marlon').length,1);
assert.ok(nh('marlon'));assert.equal(xo('marlon'),'Marlon');assert.equal(zb('marlon'),2);assert.equal(zb('rene'),1.75);
assert.ok(bm('marlon').endsWith('marlon.jpg'));
Ow.set('josh',read('assets/characters/josh.glb'));
Qw.set('marlon',read('assets/npcs/marlon.glb'));
Uw.set('swani',Promise.resolve(null));
g.avatar=new vn();await g.avatar.load('marlon',true);
assert.equal(g.avatar.current,'marlon');
const rig=g.avatar.rigs.get('marlon');
console.log('Marlon',g.avatar.modelHeight(),[...rig.actions.keys()]);
assert.ok(Math.abs(g.avatar.modelHeight()-2)<.01);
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
Ow.set('thorsten',read('assets/characters/thorsten.glb'));
const women=ns.browsing.customers.filter(([id])=>pr(id)).map(([id])=>id);
assert.deepEqual(women,['alina','wera','darja']);
for(const k of [...bd(),...women]){
 if(!Ow.has(k)&&!Qw.has(k))Qw.set(k,read('assets/npcs/'+k+'.glb'));
}
const staffCast=[
 ['maxBravo','Max',1.90,'max-bravo.glb'],
 ['louisBravo','Louis',1.60,'louis-bravo.glb']
];
for(const id of ['lisa','elena','nia','aisha'])Qw.set(id,read('assets/npcs/'+id+'.glb'));
const allStaff=[...staffCast,['stabo','Stabo',1.80,'stabo.glb']];
for(const [id,name,height,file] of allStaff){
 assert.equal(xo(id),name);assert.equal(zb(id),height);
 assert.ok(!nh(id)&&!bd().includes(id),'Staff-only character '+id);
 Qw.set(id,read('assets/npcs/'+file));
}
assert.ok(bd().includes('max')&&bd().length===23);
let balance=49,units=0;
g.wallet={pay(n){if(n>balance)return false;balance-=n;return true},refund(n){balance+=n}};
g.alcohol={shot(n){units+=n},full:false};
function advance(count){
 for(let j=0;j<count;j++){
  g.drinkLock=Math.max(0,(g.drinkLock||0)-.05);
  g.avatar.update(player,1,.05);Bravo.marlon(g,.05,n6,z0);Bravo.service(g,.05,n6,z0,T,ip,bd,ns.browsing.customers,pr);
 }
}
const grandeSpots=[[5.46,-4.34],[11.12,-4.48]];
musicAt(...grandeSpots[0]);advance(1);
const party=g.grandeParty,staff=party.staff;
assert.equal(staff.length,3);
assert.equal(Bravo.station(g),'','No orders while the staff rigs load');
await Promise.all([...g.grandePair,...staff.map(m=>m.actor)].map(a=>a.loading));advance(15);
function checkStaff(){
 for(const [id,name,height] of allStaff){
  const member=staff.find(m=>m.actor.model===id),a=member?.actor;
  assert.ok(a?.ready&&a.group.visible&&!a.avatar.sitting&&a.avatar.current===id,name);
  assert.ok(Math.abs(a.avatar.modelHeight()-height)<.01,name+' height');
  assert.ok(g.npcByKey.get('bravo:'+id)?.here,name+' NPC');
  assert.ok(!party.list.includes(member)&&!party.walkers.includes(member));
 }
}
checkStaff();
assert.equal(Bravo.station(g),'bar');
for(const a of g.grandePair){
 assert.ok(a.group.visible&&a.avatar.sitting&&a.avatar.barProps.get(1).visible);
 assert.ok(clearance(a.avatar,1)>0);
}
// An old touch button must not be able to order remotely or from a new server.
function talkAtBar(name,touch=false){
 const before=balance;
 assert.equal(g.grandePanel.children.length,1);
 assert.ok(g.grandePanel.children[0].textContent.includes('Mit '+name+' reden'));
 if(touch)g.grandePanel.children[0].onclick();else Bravo.interact(g);
 assert.equal(g.grandePanel.children.length,6);
 assert.ok(g.grandePanel.innerHTML.includes(name));
 assert.equal(balance,before);assert.ok(!g.serving);
}
Bravo.order(g,0);assert.equal(balance,49);assert.ok(!g.serving);
talkAtBar('Max',true);
const stale=g.grandePanel.children[0];
musicAt(7,-4.2);advance(1);assert.equal(Bravo.station(g),'');
assert.ok(!g.grandePanel);
stale.onclick();Bravo.order(g,0);assert.ok(!g.serving);assert.equal(balance,49);
musicAt(...grandeSpots[1]);advance(1);
stale.onclick();assert.ok(!g.serving);assert.equal(balance,49);
for(const [i,[id]] of staffCast.entries()){
 musicAt(...grandeSpots[i]);advance(1);
 assert.equal(Bravo.station(g),'bar');
 const target=g.npcByKey.get('bravo:'+id),a=staff.find(m=>m.actor.model===id).actor;
 assert.ok(target.hit(0,0,false,false)&&target.down);
 assert.equal(Bravo.station(g),'');Bravo.order(g,1);
 assert.equal(balance,49);assert.ok(!g.serving);
 a.knock.reset();advance(1);assert.equal(Bravo.station(g),'bar');
}
talkAtBar('Louis');g.smokes={smoking:true};Bravo.order(g,1);g.smokes.smoking=false;
g.avatar.armed=true;Bravo.order(g,1);g.avatar.armed=false;
g.player.skating=true;Bravo.order(g,1);g.player.skating=false;
g.mode='paused';Bravo.order(g,1);g.mode='playing';
for(const bad of [-1,6,0.5,'1',NaN])Bravo.order(g,bad);
assert.equal(balance,49);assert.ok(!g.serving);
// Losing the staff member or leaving the counter before the glass arrives
// cancels the payment once, without affecting alcohol or a subsequent order.
for(const interrupted of ['left','down']){
 musicAt(...grandeSpots[0]);advance(1);talkAtBar('Max');Bravo.order(g,1);advance(12);
 assert.ok(g.serving);assert.equal(balance,37);
 const waiter=g.serving.server.actor;
 if(interrupted==='left')musicAt(7,-2);
 else assert.ok(waiter.hit(0,0,false,false));
 advance(3);assert.ok(!g.serving);assert.equal(g.drinkLock,0);
 assert.equal(balance,49);assert.equal(units,0);
 waiter.knock.reset();
}
const prices=[8,12,3,10,5,11];
for(const [i,price] of prices.entries()){
 const index=i%2;
 musicAt(...grandeSpots[index]);advance(1);
 const before=balance,level=units;g.selectionGrande=i;talkAtBar(staffCast[index][1]);
 assert.equal(g.grandePanel.children.length,6);
 if(i===1)g.grandePanel.children[i].onclick();else Bravo.order(g);
 const order=g.serving;
 assert.equal(order?.server?.actor.model,staffCast[index][0]);
 assert.equal(order.i,i);assert.equal(g.drinkLock,order.len+1.5);
 Bravo.order(g);assert.equal(g.serving,order);assert.equal(balance,before-price);
 advance(29);
 assert.equal(units,level);assert.ok(!g.avatar.barProps?.get(i)?.visible);
 const glass=order.server.actor.avatar.barProps.get(i);
 assert.ok(glass.visible);
 const last=glass.getWorldPosition(new T.Vector3());
 advance(1);assert.ok(!glass.visible&&g.avatar.barProps.get(i).visible);
 const received=g.avatar.barProps.get(i).getWorldPosition(new T.Vector3());
 assert.ok(last.distanceTo(received)<.05,'Glass jumps on receipt '+i+' '+last.distanceTo(received));
 advance(2);
 advance(82);assert.ok(!g.serving);
}
assert.equal(balance,0);assert.equal(units,21);talkAtBar('Louis');Bravo.order(g);assert.ok(!g.serving);
const mp=actor.src.pos;
g.cam.yaw=0;player.teleport(mp.x,.14,mp.z+1.10,false);advance(1);assert.equal(Bravo.station(g),'marlon');
assert.match(g.grandePanel.children[0].textContent,/Mit Marlon reden/);
Bravo.order(g,1);assert.ok(!g.serving);
g.grandePanel.children[0].onclick();
assert.ok(g.serving.free&&g.serving.i===0);assert.equal(balance,0);assert.equal(g.drinkLock,5.7);
const first=g.serving;
advance(18);Bravo.interact(g);assert.equal(g.serving,first);
assert.ok(actor.avatar.barProps.get('stream').visible);
const fill=actor.avatar.barProps.get(0).fill.scale.y;
advance(6);
assert.ok(actor.avatar.barProps.get(0).fill.scale.y>fill);
assert.ok(clearance(actor.avatar,'bottle',true)>0);
assert.ok(clearance(actor.avatar,0)>0);
advance(25);
const passing=actor.avatar.barProps.get(0).getWorldPosition(new T.Vector3());
advance(2);
const received=g.avatar.barProps.get(0).getWorldPosition(new T.Vector3());
assert.ok(passing.distanceTo(received)<.025,'Wine jumps at handover');
assert.ok(!actor.avatar.barProps.get('stream').visible);
advance(73);assert.equal(balance,0);assert.equal(units,24);assert.ok(!g.serving);
// Leaving mid-pour must not award a sip or refund a paid drink.
Bravo.interact(g);advance(16);assert.ok(g.serving?.free);
musicAt(6,-2);advance(2);assert.ok(!g.serving);assert.equal(g.drinkLock,0);
assert.equal(balance,0);assert.equal(units,24);assert.ok(!actor.avatar.barProps.get('stream').visible);
await g.avatar.setCharacter('marlon');advance(1);
assert.ok(g.avatar.barProps.get('bottle').visible&&!actor.group.visible);
g.cam.yaw=0;musicAt(5.15,1.95);advance(2);
const stabo=staff.find(m=>m.actor.model==='stabo').actor.avatar;
await Promise.all(party.friends.slice(0,2).map(m=>m.actor.loading));advance(2);
const suit=stabo.staboOutfit;
assert.equal(suit.body.material,suit.brown);
const duo=()=>party.friends.filter(m=>m.actor.group.visible).map(m=>m.id);
assert.deepEqual(duo(),['lisa','elena']);
party.patioTime=119.9;advance(1);
await Promise.all(party.friends.map(m=>m.actor.loading));
assert.deepEqual(duo(),['lisa','elena']);advance(1);assert.deepEqual(duo(),['nia','aisha']);
assert.ok(stabo.barProps.get(1).visible&&stabo.barProps.get('cigarette').visible);
assert.ok(stabo.rigs.get('stabo').patioHands.Left);
{
 const pos=b=>b.getWorldPosition(new T.Vector3());
 const hands=stabo.rigs.get('stabo').patioHands;
 const glass=stabo.barProps.get(1),cig=stabo.barProps.get('cigarette');
 for(let i=0;i<148;i++){
  advance(1);
  for(const {chain,fingers} of Object.values(hands)){
   const w=pos(chain[2]);
   const angle=w.clone().sub(pos(chain[1])).angleTo(pos(fingers[1][0]).sub(w));
   assert.ok(angle<Math.PI/4,'Stabo wrist bend');
  }
  const [index,middle]=hands.Right.fingers;
  assert.ok(pos(cig).distanceTo(pos(index[1]).lerp(pos(middle[1]),.5))<.002);
  const local=b=>glass.worldToLocal(pos(b));
  const thumb=local(hands.Left.fingers[4][2]),finger=local(hands.Left.fingers[1][2]);
  assert.ok(thumb.dot(finger)<0,'Thumb and fingers must oppose each other');
  for(const v of [thumb,finger])assert.ok(Math.abs(Math.hypot(v.x,v.z)-.05)<.014);
 }
 console.log('PASS Stabo wrists, cigarette and Negroni over 148 frames');
}
for(const m of party.friends.filter(m=>m.actor.group.visible))assert.ok(Math.abs(m.actor.pos[1]-.14)<.001);
assert.match(g.grandePanel.children[0].textContent,/Stabo/);
Bravo.interact(g);assert.ok(g.serving?.house);advance(6);
musicAt(6,-2);advance(2);assert.ok(!g.serving);assert.equal(balance,0);assert.equal(units,24);
g.cam.yaw=0;musicAt(5.15,1.95);advance(2);Bravo.interact(g);advance(100);
assert.ok(!g.serving);assert.equal(balance,0);assert.equal(units,27);
console.log('PASS Grande staff, stale buttons, downed staff, six purchases, empty wallet, complimentary wine, interrupted pour');
// Evaluate the actual skinned meshes in vessel space, including handles.
function clearance(avatar,id,left=false){
 const rig=avatar.rigs.get(avatar.current),hand=left?rig.barLeft[2]:rig.hand;
 const vessel=avatar.barProps.get(id);
 assert.ok(vessel.visible);
 avatar.root.updateWorldMatrix(true,true);
 const shapes=vessel.children.map(o=>({inv:o.matrixWorld.clone().invert(),type:o.geometry.type,p:o.geometry.parameters}));
 let gap=Infinity;
 const point=new T.Vector3(),v=new T.Vector3();
 function measure(world){
  for(const {inv,type,p} of shapes){
   v.copy(world).applyMatrix4(inv);
   const r=Math.hypot(v.x,v.z);
   if(type==='CylinderGeometry'){
    const f=Math.min(1,Math.max(0,.5+v.y/p.height));
    gap=Math.min(gap,Math.max(Math.abs(v.y)-p.height/2,r-p.radiusTop*f-p.radiusBottom*(1-f)));
   }else if(type==='TorusGeometry'){
    gap=Math.min(gap,Math.hypot(Math.hypot(v.x,v.y)-p.radius,v.z)-p.tube);
   }else if(type==='BoxGeometry'){
    gap=Math.min(gap,Math.max(Math.abs(v.x)-p.width/2,Math.abs(v.y)-p.height/2,Math.abs(v.z)-p.depth/2));
   }
  }
 }
 rig.model.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  const ix=o.skeleton.bones.indexOf(hand);
  if(ix<0)return;
  const {skinIndex:S,skinWeight:W,position:P}=o.geometry.attributes;
  const points=new Map();
  for(let n=0;n<P.count;n++){
   let weight=0;
   for(let j=0;j<4;j++)if(S.getComponent(n,j)===ix)weight+=W.getComponent(n,j);
   if(weight<.4)continue;
   o.applyBoneTransform(n,point.fromBufferAttribute(P,n)).applyMatrix4(o.matrixWorld);
   points.set(n,point.clone());measure(point);
  }
  const index=o.geometry.index;
  for(let j=0;j<(index?.count??P.count);j+=3){
   const a=points.get(index?index.getX(j):j),b=points.get(index?index.getX(j+1):j+1),c=points.get(index?index.getX(j+2):j+2);
   if(!a||!b||!c)continue;
   measure(point.copy(a).add(b).add(c).multiplyScalar(1/3));
   measure(point.lerpVectors(a,b,.5));measure(point.lerpVectors(b,c,.5));measure(point.lerpVectors(a,c,.5));
  }
 });
 return gap;
}
musicAt(7,-4.2);
for(const id of ['josh','marlon','rene','bernie']){
 await g.avatar.setCharacter(id);advance(2);
 for(let i=0;i<6;i++){
  const distances=[];
  for(const progress of [.05,.25,.5,.75,.95]){
   g.serving={time:progress*3-.05,len:3,i};advance(1);
   distances.push(clearance(g.avatar,i));
  }
  assert.ok(distances.every(d=>d>=0&&d<.01),id+' / '+i+' / '+distances);
 }
 if(id==='marlon')assert.ok(clearance(g.avatar,'bottle',true)>0);
 g.serving=null;advance(2);assert.ok(!g.avatar.rigs.get(id).curlR);
}
console.log('PASS 120 hand and vessel samples, Marlon bottle, release');

// Populate the entire room, allowing the bounded loader to finish each wave.
musicAt(4.5,-3.18);g.serving=null;g.drinkLock=0;
await g.avatar.setCharacter('josh');
const count=()=>party.list.filter(m=>m.actor.group.visible).length;
async function populate(){
 for(let n=0;n<28;n++){
  advance(1);
  await Promise.all(party.list.map(m=>m.actor.loading).filter(Boolean));
  if(!party.loading&&party.list.every(m=>m.actor.ready||m.actor.model===g.avatar.current))break;
 }
 advance(10);
}
await populate();
assert.equal(count(),23);
assert.equal(new Set(party.list.map(m=>m.actor.model)).size,24);
assert.equal(g.npcTargets.length,32);
assert.ok(!g.npcByKey.has('bravo:max'),'Max no longer duplicates himself as a guest');
for(const id of [...bd(),...women]){
 if(id==='max')continue;
 const copies=g.npcTargets.filter(n=>n.key==='bravo:'+id&&n.here).length+(g.avatar.current===id?1:0);
 assert.equal(copies,1,id+' missing or duplicated');
}
for(const [id,name,h] of ns.browsing.customers.filter(([id])=>pr(id))){
 assert.equal(xo(id),name.split(' ')[0]);assert.equal(zb(id),h);
}
assert.equal(party.list.filter(m=>m.on&&m.actor.avatar.sitting).length,15);
assert.ok(party.list.some(m=>m.on&&m.speaks&&m.peer));
// Even in a view down the full length of the room, no two names overlap.
const camera=g.cam.camera;
camera.aspect=16/9;camera.fov=65;camera.updateProjectionMatrix();
for(const [x,z,tx,tz] of [[.65,-2,10,-4],[8,-.4,8,-6],[17.1,-3,1,-4]]){
 camera.position.set(1607+x,1.9,1593+z);camera.lookAt(1607+tx,1.35,1593+tz);
 Bravo.update(g,.05);
 const tags=[actor,...[...staff,...party.list].map(m=>m.actor)].filter(a=>a.group.visible&&a.avatar.nameTag?.visible);
 assert.ok(tags.length>0&&tags.length<=6);
 const boxes=[];
 for(const a of tags){
  const tag=a.avatar.nameTag;
  const point=tag.getWorldPosition(new T.Vector3()).applyMatrix4(camera.matrixWorldInverse);
  const w=-tag.scale.x*camera.projectionMatrix.elements[0]/(2*point.z);
  const h=-tag.scale.y*camera.projectionMatrix.elements[5]/(2*point.z);
  point.applyMatrix4(camera.projectionMatrix);
  for(const b of boxes)assert.ok(Math.abs(point.x-b.x)>w+b.w||Math.abs(point.y-b.y)>h+b.h);
  boxes.push({x:point.x,y:point.y,w,h});
 }
}
console.log('PASS unobstructed name tags from three camera angles');
g.duel.shown=[{foe:{wanted:'darja'}},{foe:{wanted:'rene'}},{foe:{wanted:'max'},feet:{x:1,z:2}}];
advance(2);assert.equal(count(),21);checkStaff();
g.duel.shown=[];advance(2);assert.equal(count(),23);
function observe(){
 const moneyBefore=balance,unitsBefore=units;
 const served=new Set(),lines=new Set();
 let steps=0,returned=0,previous;
 for(let j=0;j<1750;j++){
  advance(1);
  const v=party.visit;
  if(party.caption?.visible)lines.add(party.line);
  if(!v&&previous){
   const {actor:a,home}=previous.guest;
   assert.ok(Math.hypot(a.src.pos.x-home.x,a.src.pos.z-home.z)<.01);
   returned++;
  }
  previous=v;
  if(returned>=2&&lines.size>=2)break;
  if(!v)continue;
  const a=v.guest.actor;
  assert.ok(staff.some(m=>m.actor.avatar===v.host),'Guests must visit the staff');
  assert.notEqual(a.model,g.avatar.current);
  if(a.src.state==='walk'){
   steps++;
   for(const [x,z,w,d] of (party.centro?g.centro:g.grande).obstacles){
    assert.ok(Math.abs(a.src.pos.x-x)>w+.24||Math.abs(a.src.pos.z-z)>d+.24,'Guest crosses furniture: '+a.model);
   }
  }
  if(v.phase==='pour'&&v.t>=1.5&&!served.has(a.model)){
   const glass=a.avatar.barProps.get(v.guest.drink);
   assert.ok(v.guest.served&&glass.visible);
   const point=glass.getWorldPosition(new T.Vector3());
   assert.ok(point.distanceTo(a.avatar.root.getWorldPosition(new T.Vector3()))<2,'Guest reaches glass');
   served.add(a.model);
  }
 }
 assert.ok(steps&&lines.size>=2&&served.size>=2&&returned>=2,'Two staff handovers and returns with conversation');
 assert.equal(balance,moneyBefore);assert.equal(units,unitsBefore);
 console.log('PASS',g.avatar.current,'observes', [...served],lines.size,'conversation lines');
}
function leave(){
 player.teleport(0,.14,0,false);advance(2);
 assert.equal(count(),0);assert.ok(!party.visit&&!party.caption?.visible);
 assert.ok(staff.every(m=>!m.actor.group.visible)&&!g.grandePanel);
}
leave();musicAt(4.5,-3.18);advance(3);
observe();
leave();await g.avatar.setCharacter('marlon');
musicAt(2.56,-5.65);player.facing=0;await populate();
assert.equal(count(),24);assert.equal(actor.group.visible,false);
observe();
leave();
assert.equal(g.npcTargets.length,32);
console.log('PASS roster, seating, drinks, paths, dialogue, return, co-op and repeat visits');

// The first full meter is enough, even on entry. The final sip still finishes.
g.alcohol=new kY();
g.casinoGames=[];g.casinoT=0;
scene.add(g.avatar.root);
await g.avatar.setCharacter('josh');
musicAt(...grandeSpots[0]);await populate();
const messages=[],sounds=[];
g.ui.toast=line=>messages.push(line);
g.sound.play=id=>sounds.push(id);
g.alcohol.shot(29);assert.equal(g.stepBar(),false);
assert.ok(!g.grandeKick&&!g.alcohol.full);
g.duel.noteAction=noop;g.duel.fighter.hp=100;
g.inv={snacks:{vodka:1,gurke:1},takeSnack(id){this.snacks[id]--}};
g.eatSnack('gurke');g.stepBar();advance(34);
assert.equal(g.alcohol.level,0);
balance=72;
for(let i=0;i<5;i++){
 Bravo.interact(g);Bravo.order(g,1);advance(92);assert.equal(g.stepBar(),false);
}
Bravo.interact(g);Bravo.order(g,1);
assert.ok(g.serving);
advance(56);assert.ok(g.alcohol.full);assert.equal(balance,0);
assert.ok(g.stepBar()&&g.busy&&g.grandeKick);
for(let i=0;i<30;i++)assert.ok(g.stepBar());
assert.ok(g.serving&&g.grandeKick&&!g.grandeKick.ready);
advance(36);assert.ok(!g.serving);
console.log('PASS Grande below threshold, ejection on the first full meter and final Negroni');

// Snapshot before each cinematic frame. The cutscene borrows live actors and
// the follow camera, including the bartender's props and the seated guest.
function snapshot(k){
 const state=[];
 for(const a of [camera,g.avatar.root,...k.actors.map(x=>x.group)]){
  // The support joints derive their rotations lazily in updateMatrix.
  a.updateMatrixWorld(true);
  a.traverse(o=>state.push(o.visible,...o.position,...o.quaternion));
 }
 return state;
}
const world=bone=>bone.getWorldPosition(new T.Vector3());
function impact(k){
 assert.deepEqual(k.actors.map(a=>a.model),['marlon','rene']);
 const [hero,first,second]=k.rigs.map(r=>r.bones);
 const hips=world(hero.Hips);
 assert.ok(hips.y<.5&&world(hero.Head).y<.6);
 for(const foot of [first.LeftFoot,second.RightFoot]){
  assert.ok(world(foot).distanceTo(hips)<.55,'both kicks reach the grounded player');
 }
 assert.ok(!actor.avatar.barProps.get('bottle').visible);
}
let kicked=false;
sounds.length=0;
for(let i=0;g.grandeKick&&i<600;i++){
 assert.ok(g.stepBar());
 physics.step();
 if(i%3===0)advance(1);
 const k=g.grandeKick;
 if(!k?.ready)continue;
 const strike=sounds.filter(s=>s==='hit').length===2&&!kicked;
 if(!strike&&i%60)continue;
 const before=snapshot(k);
 g.renderer.render=()=>{
  scene.updateMatrixWorld();
  if(strike){impact(k);kicked=true}
 };
 Bravo.Eject.draw(g,T);
 assert.deepEqual(snapshot(k),before);
 if(strike){
  const time=k.time;
  g.mode='paused';g.stepBar();assert.equal(k.time,time);g.mode='playing';
  g.renderer.render=()=>{throw Error('interrupted frame')};
  assert.throws(()=>Bravo.Eject.draw(g,T),/interrupted frame/);
  assert.deepEqual(snapshot(k),before);
 }
}
assert.ok(kicked&&!g.grandeKick&&!g.busy);
assert.deepEqual(sounds.filter(s=>s==='hit'||s==='land'),['hit','land','hit']);
assert.ok(Bravo.here(player.pos)&&!Bravo.inGrande(g)&&player.pos.x<1607&&g.alcohol.full);
assert.equal(g.stepBar(),false,'no repeat on the sidewalk');
const from=player.pos.x;
const move=Gx();move.moveX=-1;
for(let i=0;i<15;i++){player.step(move,0);physics.step()}
assert.ok(player.grounded&&player.pos.x<from);
console.log('PASS throw, landing, simultaneous kick, restored camera and actors, sidewalk movement');

for(const id of bd()){
 await g.avatar.setCharacter(id);
 assert.equal(g.avatar.current,id);
 musicAt(4.5,-3.18);await populate();
 assert.ok(g.alcohol.full&&g.stepBar()&&g.grandeKick,'re-entering full as '+id);
 for(let i=0;i<30&&!g.grandeKick?.ready;i++)g.stepBar();
 const k=g.grandeKick;
 assert.ok(k?.ready,id);
 const escorts=k.actors.map(a=>a.model);
 assert.equal(new Set([id,...escorts]).size,3);
 if(id!=='marlon')assert.ok(escorts.includes('marlon'));
 if(id!=='rene')assert.ok(escorts.includes('rene'));
 g.renderer.render=()=>{
  scene.updateMatrixWorld();
  for(const {bones} of k.rigs)assert.ok(world(bones.Head).toArray().every(Number.isFinite),id);
 };
 for(const t of [.5,2.4,4.4,6.6,8.2]){k.time=t;Bravo.Eject.draw(g,T)}
 k.time=8.45;g.stepBar();
}
console.log('PASS full ejection cast and poses for all',bd().length,'playable characters');

// At full meter the shared bar update must still route to the right venue.
g.basket=[];
g.bars={show:noop,list:['other','fox'].map(id=>({meta:{id},outside:{x:1,y:.14,z:0,facing:0}}))};
g.setInside(0);
assert.ok(g.alcohol.full&&!g.stepBar()&&!g.foxKick&&!g.grandeKick);
g.alcohol.sober();g.setInside(1);
g.drinkVodka();
assert.ok(g.alcohol.full&&g.stepBar()&&g.foxKick&&!g.grandeKick);
assert.ok(!messages.some(line=>line.includes('1/2')),'no first-drink warning');
console.log('PASS first full meter dispatch for Fox and exclusion of other venues');

// Use the real Grande seating plan and controller route. A guest without
// recordings must never play the voice of someone at the next table.
g.foxKick=null;g.setInside(-1);g.alcohol.sober();g.avatar.resetVodka();
Object.assign(g,{spot:null,atmSpot:-1,cigSpot:-1,taxiSpot:-1,carSpot:-1,
 guests:[],tmpGuest:new T.Vector3(),drinkLock:0,clock:0});
leave();await g.avatar.setCharacter('josh');musicAt(6.96,-2.9);await populate();
const voices=[];
let prompt;
g.sound.voice=key=>voices.push(key);
g.ui.setPrompt=(_,parts)=>prompt=parts.join(' ');
for(const [id,dx,dz] of [['maxBravo',1.32,1.95],['bianca',-1.72,0],['wera',0,-2.05],['alina',0,.9]]){
 const target=g.npcByKey.get('bravo:'+id),name=xo(id);
 assert.ok(target.here);
 const p=target.feet(new T.Vector3());
 player.teleport(p.x+dx,.14,p.z+dz,false);
 player.facing=Math.atan2(-dx,-dz);g.cam.yaw=player.facing+Math.PI;
 camera.position.set(p.x+dx,1.7,p.z+dz);camera.lookAt(p.x,1.7,p.z);
 camera.updateMatrixWorld();
 g.clock+=3;advance(1);
 if(id==='maxBravo'){
  assert.equal(Bravo.station(g),'bar');
  assert.match(g.grandePanel.children[0].textContent,/Mit Max reden/);
  voices.length=0;balance=12;
  g.onKey('PadY');assert.ok(g.grandePanel.innerHTML.includes(name));assert.equal(balance,12);
  assert.ok(Object.values(u6.Max).includes(voices[0]));
  g.selectionGrande=1;g.onKey('PadY');assert.equal(g.serving?.server?.actor.model,id);
  advance(96);assert.equal(balance,0);assert.ok(!g.serving);
  g.alcohol.sober();continue;
 }
 assert.equal(Bravo.station(g),'');
 assert.equal(g.guestNear()?.name,name);
 prompt='';g.updatePrompt();
 assert.ok(prompt.includes(name)&&prompt.includes('Y'),prompt);
 voices.length=messages.length=0;
 if(id==='bianca')g.use();else g.onKey('PadY');
 if(id==='bianca'){
  assert.equal(voices.length,1,name);
  g.clock+=3;g.onKey('PadY');
  assert.equal(voices.length,2,name);
  assert.ok(voices.every(key=>Object.values(u6[name]).includes(key)),name);
  assert.notEqual(voices[1],voices[0],name+' varies replies');
 }else{
  assert.deepEqual(voices,[]);
  assert.ok(messages.some(text=>text.includes(name)),name);
 }
 assert.ok(!g.serving);
}
console.log('PASS Grande diagonal order with Max, Y conversations with Bianca, Wera and Alina');

// Walk to Centro across the road. Only the bartender should get the suit.
// Node does not have a DOM image decoder, so simulate a late TextureLoader callback.
const facade=scene.getObjectByName('Bravo Centro · Farnetani');
assert.equal(facade,g.centro.room);
const body=actor.avatar.model.getObjectByName('geometry_0'),grandeMaterial=body.material;
const wardrobe=T.TextureLoader.prototype.load;
let textureReady,textureURL;
T.TextureLoader.prototype.load=function(url,ready){textureURL=url;textureReady=ready;return new T.Texture()};
const initial=party.list.map(m=>[m.actor.model,m.home.x,m.home.z,m.actor.src.pos.y]);
const centroAt=(x,z)=>{musicAt(9.25+x,16.35+z);advance(2);Bravo.update(g,.05)};
g.clock+=3;g.cam.yaw=Math.PI;g.serving=null;g.drinkLock=0;
centroAt(7.25,-2.8);
assert.ok(!Bravo.inCentro(g)&&party.centro&&actor.centro);
assert.match(textureURL,/marlon-centro[.]jpg/);
assert.equal(body.material,grandeMaterial);
assert.ok(readFileSync('assets/npcs/marlon-centro.jpg').readUInt16BE()===0xffd8);
const emerald=new T.Texture();
textureReady(emerald);T.TextureLoader.prototype.load=wardrobe;
const south=Gx();south.moveY=-1;
for(let i=0;i<365;i++){player.step(south,0);physics.step();if(i%3===0)advance(1)}
assert.ok(player.grounded&&Bravo.inCentro(g)&&player.pos.z>1614.61&&player.pos.z<1614.96,'Centro pass '+player.pos.z);
assert.equal(Bravo.station(g),'bar');
assert.equal(body.material.map,emerald);
function checkCentroMiddle(){
 const {x,z}=actor.src.pos;
 assert.ok(Math.abs(x-1623.5)<.01&&Math.abs(z-1613.2)<.01,'Marlon in the middle of Centro');
 assert.equal(actor.src.speed,0);
}
checkCentroMiddle();
assert.ok(emerald.colorSpace===T.SRGBColorSpace&&!emerald.flipY);
checkStaff();
assert.equal(count(),23);
assert.equal(g.npcTargets.filter(n=>n.here).length,29);
for(const {actor:a} of staff){
 const {x,z}=a.src.pos;
 if(a.model==='stabo'){assert.ok(z<1609.35);continue}
 assert.ok(z>1609.35+6.07&&z<1609.35+7.5,'Staff behind Centro counter');
 for(const [ox,oz,w,d] of g.centro.obstacles){
  assert.ok(Math.abs(x-ox)>w+.2||Math.abs(z-oz)>d+.2,'Centro staff clear of furniture '+a.model);
 }
}
assert.equal(party.list.filter(m=>m.on&&m.actor.avatar.sitting&&m.high).length,15);
assert.ok(g.centro.lights.every(l=>l.visible)&&g.grande.lights.every(l=>!l.visible));
for(const [x,z,w,d] of g.centro.obstacles){
 for(const m of party.list)assert.ok(Math.abs(m.home.x-x)>w+.2||Math.abs(m.home.z-z)>d+.2,'Centro seat '+m.actor.model);
}
console.log('PASS Centro entrance, counter collision, Marlon suit, 15 stools, same cast');
centroAt(7.25,2.85);assert.equal(Bravo.station(g),'marlon');
const drinkBefore=g.alcohol.level;
balance=12;g.onKey('PadY');assert.ok(g.serving?.free);advance(22);checkCentroMiddle();
assert.ok(actor.avatar.barProps.get('stream').visible);
advance(102);checkCentroMiddle();
assert.ok(!g.serving);assert.equal(balance,12);assert.equal(g.alcohol.level,drinkBefore+3/30);
g.onKey('KeyY');assert.ok(g.serving?.free);advance(10);
actor.hit(0,0,false,false);advance(2);assert.ok(!g.serving);assert.equal(balance,12);
assert.equal(g.alcohol.level,drinkBefore+3/30);actor.knock.reset();
centroAt(3.64,4.22);assert.equal(Bravo.station(g),'');
assert.ok(!g.grandePanel);Bravo.order(g,1);assert.equal(balance,12);assert.ok(!g.serving);
// Actual keyboard and gamepad inputs must buy from the selected waiter,
// including while looking directly at a staff member who can also reply.
// The same spot can face Marlon or the counter. Changing partners must
// dismiss the old selection, including any queued touch on the previous menu.
g.cam.yaw=Math.PI;centroAt(7.25,4.92);
assert.equal(Bravo.station(g),'bar');
g.onKey('KeyY');const oldWine=g.grandePanel.children[0];
assert.ok(g.barTalk?.server);assert.equal(balance,12);
g.cam.yaw=0;advance(2);assert.equal(Bravo.station(g),'marlon');
assert.ok(!g.barTalk);oldWine.onclick();assert.ok(!g.serving);assert.equal(balance,12);
g.cam.yaw=Math.PI;centroAt(6.73,4.98);g.onKey('PadY');
const oldMax=g.grandePanel.children[1];
centroAt(7.81,4.98);oldMax.onclick();assert.ok(!g.serving);assert.equal(balance,12);
assert.ok(!g.barTalk);assert.match(g.grandePanel.children[0].textContent,/Louis/);
g.selectionGrande=0;balance=12+3*3;
for(const [i,key] of ['PadY','KeyY','KeyE','KeyZ'].entries()){
 const index=i%2;
 centroAt(index?7.81:6.73,4.98);g.cam.yaw=Math.PI;player.facing=0;
 assert.equal(Bravo.station(g),'bar');
 const before=balance;
 assert.ok(g.grandePanel.children[0].textContent.includes(staffCast[index][1]));
 g.onKey(key);assert.ok(!g.serving);assert.equal(balance,before);
 assert.match(g.grandePanel.innerHTML,/BRAVO CENTRO/);
 assert.ok(g.grandePanel.innerHTML.includes(staffCast[index][1]));
 if(i===0)g.onKey('PadX');
 if(i===1)g.onKey('KeyQ');
 assert.equal(g.selectionGrande,i?2:1);
 const voiceCount=voices.length;
 g.onKey(key);
 assert.equal(g.serving?.server?.actor.model,staffCast[index][0],key+' selects staff');
 assert.equal(voices.length,voiceCount);
 assert.equal(balance,(3-i)*3);
 advance(94);assert.ok(!g.serving);
}
assert.ok(g.alcohol.level>drinkBefore);
centroAt(4.25,-1.89);g.cam.yaw=Math.PI;advance(2);
assert.equal(suit.body.material,suit.black);
assert.equal(suit.black.map,suit.brown.map);
const beforeStabo=g.alcohol.level;g.onKey("PadY");assert.ok(g.serving?.house);advance(100);
assert.ok(!g.serving);assert.equal(balance,0);assert.ok(g.alcohol.level>beforeStabo);
centroAt(6.6,2.38);assert.equal(Bravo.station(g),'');
const levelBefore=g.alcohol.level;
g.clock+=3;observe();
checkCentroMiddle();
assert.equal(g.alcohol.level,levelBefore);assert.equal(balance,0);
console.log('PASS Centro staff sales via controller and keyboard, Marlon pours in place, guest handovers');
party.next=Infinity;
for(const m of party.list){
 if(!m.on)continue;
 const {x,z}=m.home;
 let found=false;
 for(const d of [.92,1.3,1.57]){
  for(let i=0;i<16&&!found;i++){
   const yaw=i*Math.PI/8,px=x-d*Math.sin(yaw),pz=z-d*Math.cos(yaw);
   if(px<1616.75||px>1630.25||pz<1609.92||pz>1616.55)continue;
   if(g.centro.obstacles.some(([a,b,w,h])=>Math.abs(a-px)<w+.32&&Math.abs(b-pz)<h+.32))continue;
   if(party.list.some(other=>other.on&&Math.hypot(other.home.x-px,other.home.z-pz)<.5))continue;
   player.teleport(px,.14,pz,false);g.cam.yaw=yaw+Math.PI;
   found=g.guestNear()?.key==='bravo:'+m.actor.model;
  }
  if(found)break;
 }
 assert.ok(found,'Y unreachable in Centro: '+m.actor.model);
 g.clock+=3;voices.length=messages.length=0;g.onKey('PadY');
 const name=xo(m.actor.model);
 if(u6[name])assert.ok(typeof u6[name]==='string'?u6[name]===voices[0]:Object.values(u6[name]).includes(voices[0]),name);
 else assert.ok(!voices.length&&messages.some(t=>t.includes(name)),name);
}
console.log('PASS Y interaction with all visible Centro guests');
centroAt(7.25,2.55);g.alcohol.shot(30);assert.ok(g.stepBar());
for(let i=0;i<30&&!g.grandeKick?.ready;i++)g.stepBar();
assert.ok(g.grandeKick?.ready&&g.grandeKick.centro);
assert.deepEqual(g.grandeKick.actors.map(a=>a.model),['marlon','rene']);
g.renderer.render=()=>{scene.updateMatrixWorld();assert.ok(camera.position.toArray().every(Number.isFinite))};
for(const t of [.5,2.4,4.4,6.6,8.2]){g.grandeKick.time=t;Bravo.Eject.draw(g,T)}
g.grandeKick.time=8.45;g.stepBar();
assert.ok(!Bravo.inGrande(g)&&!g.busy&&Math.abs(player.pos.x-1623.5)<.01&&Math.abs(player.pos.z-1606.94)<.01);
g.alcohol.sober();musicAt(4.5,-3.18);advance(3);
assert.ok(!party.centro&&Bravo.inGrande(g)&&!Bravo.inCentro(g));
assert.equal(suit.body.material,suit.brown);assert.equal(body.material,grandeMaterial);assert.equal(g.npcTargets.length,32);checkStaff();
for(const [i,m] of party.list.entries()){
 const [id,x,z,y]=initial[i];
 assert.ok(m.actor.model===id&&x===m.home.x&&z===m.home.z&&Math.abs(m.actor.src.pos.y-y)<.001,id);
}
console.log('PASS Centro ejection onto south sidewalk, Grande outfit and original seating restored');

// Actual Fox door offsets. Aim at each speaker, then at the entrance between them.
const streetCast=g.npcTargets;
player.teleport(0,.14,1.42,false);g.spot={kind:'enter',bar:1};
g.npcTargets=['door:1','vice-door:1'].map((key,i)=>({
 key,here:true,down:false,root:new T.Group(),
 feet:v=>v.set(i?1.15:-1.15,.14,.55)
}));
for(const [i,name] of ['Michi','Vizebürgermeister'].entries()){
 g.cam.yaw=Math.atan2(i?1.15:-1.15,.55-1.42)+Math.PI;
 assert.equal(g.guestNear()?.name,name);
 voices.length=0;
 for(const key of ['PadY','KeyY','KeyZ']){g.clock+=3;g.onKey(key)}
 assert.equal(voices.length,3);
 if(i){
  assert.ok(voices.every(key=>/^voiceVice[1-4]$/.test(key)));
  assert.ok(voices[0]!==voices[1]&&voices[1]!==voices[2]);
 }else assert.ok(voices.every(key=>key==='voiceMayorEntry'));
}
g.cam.yaw=0;assert.equal(g.guestNear(),undefined);
g.npcTargets=streetCast;g.spot=null;
console.log('PASS Fox entrance and both doormen, controller and keyboard Y, no voice crossover');

// Inventory, actual controller dispatch, rig, scenery raycasts and co-op events.
g.inv=new nd();g.counts={};g.smokes={cigs:0};g.duel.connected=true;
const packets=[];g.duel.sendEvent=p=>packets.push(p);
for(const id of bd()){
 const counts=wu.prototype.itemCounts.call({...g,avatar:{current:id}});
 assert.equal(g.inv.available(counts).includes('spray'),id==='rene',id);
}
assert.equal(Gs.names.spray,'Spraydose');assert.match(Xf('spray'),/^data:image\/svg/);
assert.ok(!g.inv.available(g.itemCounts()).includes('spray'));
Bravo.Reno.use(g,T);assert.ok(!g.reno);
await g.avatar.setCharacter('rene');
assert.equal(g.avatar.current,'rene');
assert.ok(Math.abs(g.avatar.modelHeight()-1.75)<.01);
g.onKey('PadRB');g.onKey('PadRB');
assert.equal(g.inv.selected,'spray');assert.equal(nd.label('spray',g.itemCounts()),'∞');
function sprayAt(x,z,yaw,pitch=.2,y=.14){
 player.teleport(x,y,z,false);player.facing=yaw+Math.PI;
 g.cam.yaw=yaw;g.cam.pitch=pitch;physics.step();Bravo.update(g,.05);
}
function sprayFrames(n){
 for(let f=0;f<n;f++){
  g.avatar.update(player,1,1/60);
  Bravo.Reno.update(g,1/60,T,ip,Bravo.arm);
 }
}
sprayAt(1605.95,1585.25,-Math.PI/2);sprayFrames(2);
const can=g.avatar.root.getObjectByName('René · Spraydose');
assert.ok(can?.visible);
g.onKey('PadB');g.onKey('PadB');g.onKey('KeyR');
assert.ok(g.reno.local);assert.equal(g.inv.selected,'spray');
assert.equal(packets.length,1);
const wall=g.reno.local;
assert.ok(wall.n.x<-.99&&wall.w>2.4&&Math.abs(wall.point.x-1606.97)<.01,'Grande wall');
sprayFrames(47);
assert.ok(g.reno.cloud.visible&&Array.from(g.reno.cloud.geometry.attributes.position.array).every(Number.isFinite));
assert.ok(wall.mesh.visible&&wall.mesh.scale.x>0&&wall.mesh.scale.x<wall.w);
assert.ok(wall.mesh.geometry.attributes.uv.getX(1)<1);
const frozen=wall.time;g.mode='paused';sprayFrames(5);assert.equal(wall.time,frozen);
g.mode='playing';sprayFrames(58);
assert.ok(!g.reno.local&&!g.reno.cloud.visible);
assert.equal(wall.mesh.scale.x,wall.w);assert.equal(wall.mesh.geometry.attributes.uv.getX(1),1);
assert.ok(wall.mesh.visible&&wall.mesh.position.x<1606.97&&wall.right.z>.99);
sprayAt(1617.9,1608.17,Math.PI/2);
const corner=Bravo.Reno.findSurface(g,T);
assert.ok(corner?.n.x>.99&&corner.point.z+corner.w*.48<1609.35,'House return: '+JSON.stringify(corner));
sprayAt(1617,1601,0);g.onKey('KeyF');sprayFrames(104);
const road=g.reno.paint.at(-1);
assert.ok(road.n.y>.99&&road.point.z<1601&&road.point.y<.1&&road.right.x>.99,'Pavement');
assert.ok(wall.mesh.visible&&road.mesh.visible&&packets.length===2);
g.onKey('KeyT');sprayFrames(1);assert.ok(!can.visible);
g.onKey('KeyR');sprayFrames(2);assert.ok(can.visible);
console.log('PASS René-only UI and input, hand, spray mist, progressive tag, pause, street, wall and corner');

const room=new T.Group();room.position.set(45,400,23);room.rotation.y=Math.PI/4;
const panel=new T.Mesh(new T.BoxGeometry(6,3,.1),new T.MeshStandardMaterial());
panel.position.set(0,1.5,-1.7);room.add(panel);g.bars.list[0].room=room;scene.add(room);
g.inside=0;sprayAt(45,23,Math.PI/4,.2,400.02);
g.onKey('Mouse0');sprayFrames(110);
const inside=g.reno.paint.at(-1);
assert.ok(!wall.mesh.visible&&!road.mesh.visible&&inside.mesh.visible&&inside.inside===0);
assert.ok(inside.n.x>.7&&inside.n.z>.7&&Math.abs(inside.n.dot(inside.right))<.001);
g.inside=-1;sprayAt(1605.95,1585.25,-Math.PI/2);sprayFrames(2);
assert.ok(!inside.mesh.visible&&road.mesh.visible&&wall.mesh.visible);
await g.avatar.setCharacter('josh');sprayFrames(1);
assert.notEqual(g.inv.ensure(g.itemCounts()),'spray');assert.ok(!can.visible);
const msg=JSON.parse(JSON.stringify(packets[0]));
assert.ok(Tm(msg));assert.ok(!Tm({...msg,w:200})&&!Tm({...msg,p:[1,NaN,2]})&&!Tm({...msg,d:[0,0,0]}));
const peer={foe:{wanted:'josh'},standing:true,gotState:true,target:{x:1605.95,y:1,z:1585.25}};
g.onNetEvent(msg,peer);assert.equal(g.reno.remote.size,0);
peer.foe.wanted='rene';g.onNetEvent({...msg,p:[0,1,0]},peer);
assert.equal(g.reno.remote.size,0);
g.onNetEvent(msg,peer);g.onNetEvent(msg,peer);
assert.equal(g.reno.remote.size,1);sprayFrames(110);
assert.equal(g.reno.remote.size,0);assert.equal(g.reno.paint.length,3);
assert.ok(g.reno.paint.at(-1).mesh.visible);assert.equal(packets.length,3);
const decals=g.reno.root;Bravo.Reno.clear(g);assert.ok(!g.reno&&!decals.parent);
console.log('PASS indoor rotated wall, character swap, co-op tag, validation, deduplication and cleanup');

// Both original GLB panels must clear the opening and return to it after latching.
const testCab=new i6(physics);
testCab.setCarModel((await read('assets/props/taxicar.glb')).scene);
testCab.place(0,0,0,0);
for(const side of [-1,1]){
 const ray=new T.Raycaster(new T.Vector3(side*3,.72,-.74),new T.Vector3(-side,0,0),0,2.25);
 for(const t of [-1,1.3,2.7]){
  Bravo.Cab.door(T,testCab,side,t);
  testCab.group.updateMatrixWorld(true);
  const meshes=[];
  testCab.group.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
  assert.equal(ray.intersectObjects(meshes,false).length>0,t!==1.3,'door '+side+' at '+t);
 }
 const state=Bravo.Cab.state({cabTrip:{side,elapsed:-1.375}});
 assert.deepEqual(Bravo.Cab.decode(state),{side,t:-1.375});
}
for(const bad of [null,[],['1',0],[0,0],[1,1.1],[1,4000]])assert.equal(Bravo.Cab.decode(bad),undefined);
const rider=new vn();await rider.load('josh',true);
for(const id of bd()){
 await rider.setCharacter(id);
 rider.update(player,1,1/60);
 const root=rider.root,orig=root.position.clone(),orientation=root.quaternion.clone();
 if(id==='marlon'||id==='rene')assert.ok(Math.abs(rider.modelHeight()-zb(id))<.01,id);
 root.visible=false;
 for(const side of [-1,1])for(const t of [-.5,.58,1.35,2,2.35,3.55]){
  const undo=[];
  Bravo.Cab.pose(T,rider,testCab,side,t,new T.Vector3(),undo);
  const hip=rider.rigs.get(id).hips.getWorldPosition(new T.Vector3());
  assert.ok(root.visible&&hip.toArray().every(Number.isFinite),id);
  if(t<0)assert.ok(Math.abs(hip.x*side-.415)<.01&&Math.abs(hip.z+.93)<.01,id);
  if(t>=2)assert.ok(hip.x*side>1.5,id);
  for(const fn of undo)fn();
  assert.ok(!root.visible&&root.position.equals(orig)&&root.quaternion.equals(orientation),id);
 }
}
console.log('PASS hinged doors, state, seating, exit and pose restoration for',bd().length,'characters on both sides');

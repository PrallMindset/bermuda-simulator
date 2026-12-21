// Test the shipped GLB, real mixer and skinned soles without a browser/GPU.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {z as rapier} from '../assets/rapier-DF-pmKUu.js';
await rapier.init();
const asset = path => readFileSync(new URL('../assets/'+path, import.meta.url));
const game = asset('bermuda-game.js').toString();
const start = game.indexOf('const BermudaMotion');
const end = game.indexOf('const Vf=new URLSearchParams(location.search)');
assert(start>=0 && end>start);
const source = game.slice(start,end).replace('import{z as Yi}from"./rapier-DF-pmKUu.js";','');
const element = () => ({style:{},relList:{supports:()=>true},addEventListener(){},appendChild(){},append(){},
  classList:{add(){},remove(){},toggle(){}},querySelector:element,
  getContext(){return {
    createRadialGradient(){return {addColorStop(){}}},beginPath(){},roundRect(){},fill(){},stroke(){},
    fillRect(){},clearRect(){},fillText(){},strokeText(){},measureText(){return {width:50}}
  }}
});
const document = {createElement:element,querySelectorAll:()=>[],getElementById:element,querySelector:element,
  body:element(),addEventListener(){}};
const storage = {getItem:()=>null,setItem(){}};
const win = {innerWidth:1024,innerHeight:640,addEventListener(){},location:{search:'',href:'https://example.test/'}};
const controller = game.indexOf('this.player.walkPace=');
const step = game.indexOf('this.player.step(this.inState,this.cam.yaw)',controller);
assert(controller>0 && step>controller);
const walkStep = game.slice(controller,step+'this.player.step(this.inState,this.cam.yaw)'.length);
const load = Function('Yi','window','self','document','location','localStorage','sessionStorage','createImageBitmap',
  source + `;return {Avatar:vn,T:K7,Loader:$7,prime(j,m,b){
    Ow.set("josh",Promise.resolve(j));C5=Promise.resolve({scene:m.scene,clips:m.animations});
    // Skip unrelated bottle and cigarette fetches in the bar.
    Uw.set("beer",Promise.resolve(null));Uw.set("swani",Promise.resolve(null));
    Qw.set("bianca",Promise.resolve(b))
  }, stride:biancaStride,Strollers:X4,World:Xj,Player:uY,dt:Ae.fixedDt,move(){${walkStep}}}`);
const {Avatar,T,Loader,prime,stride,Strollers,World,Player,dt,move} = load(rapier,win,globalThis,document,win.location,storage,storage,
  async()=>({width:1,height:1,close(){}}));
const loader = new Loader();
const model = path => {
  const b=asset(path);
  return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
};
prime(...await Promise.all(['characters/josh.glb','props/anim/josh_mixamo.glb','npcs/bianca.glb'].map(model)));
const actor = new Avatar();
await actor.setCharacter('josh');
const original = actor.rigs.get('josh').actions.get('walk').getClip();
await actor.setCharacter('bianca');
const rig=actor.rigs.get('bianca'), clip=rig.actions.get('walk').getClip();
assert.notEqual(original,clip);
assert.equal(clip.duration,70/60);
assert.equal(clip.tracks.length,23);
for (const track of clip.tracks) {
  const n=track.getValueSize(), values=track.values;
  assert(rig.model.getObjectByName(track.name.split('.')[0]));
  assert.equal(track.times.length,71);
  assert(values.every(Number.isFinite));
  assert.deepEqual(values.slice(0,n),values.slice(-n));
  if(n===4) for(let j=0;j<values.length;j+=4){
    assert(Math.abs(Math.hypot(...values.subarray(j,j+4))-1)<.00005);
    if(j) assert(values.subarray(j,j+4).reduce((a,v,i)=>a+v*values[j+i-4],0)>.994);
  }
}
const scene=new T.Scene();
scene.add(actor.root);
const mesh=rig.model.getObjectByName('char1'),attr=mesh.geometry.attributes.position;
const feet=[[],[]], point=new T.Vector3();
for(let i=0;i<attr.count;++i)if(attr.getY(i)<.09)feet[attr.getX(i)>0?0:1].push(i);
assert(feet.every(indices=>indices.length>100));
const speed=stride/clip.duration;
const state={prev:{x:0,y:.9,z:0},pos:{x:0,y:.9,z:0},speed:0,state:'idle',facing:0};
function advance(name,v,dt=1/60){
  state.prev.z=state.pos.z;
  state.pos.z+=v*dt;
  state.speed=v;
  state.state=name;
  actor.update(state,1,dt);
  scene.updateMatrixWorld(true);
  assert(Number.isFinite(actor.footAge));
}
for(let i=0;i<30;i++)advance('idle',0);
const planted=[[],[]], lift=[0,0];
let edges=0, previous;
for(let k=-35;k<70;k++){
  advance('walk',speed);
  if(k<0)continue;
  assert.equal(actor.baseName,'walk');
  assert.equal(Math.abs(rig.catwalk.swing),0);
  assert(Math.abs(actor.base.timeScale-1)<1e-6);
  if(previous!==undefined && previous!==actor.footContact)edges++;
  previous=actor.footContact;
  const phase=Math.round(actor.base.time*60)%70;
  let min=Infinity;
  for(let f=0;f<2;f++){
    let low=Infinity,front=-Infinity;
    for(const i of feet[f]){
      point.fromBufferAttribute(attr,i);
      mesh.applyBoneTransform(i,point);
      point.applyMatrix4(mesh.matrixWorld);
      low=Math.min(low,point.y);
      front=Math.max(front,point.z);
    }
    const age=phase-35*f;
    if(age>=5 && age<=21)planted[f].push(front);
    lift[f]=Math.max(lift[f],low);
    min=Math.min(min,low);
  }
  assert(Math.abs(min)<.006,'ground contact '+phase+' '+min);
}
assert.equal(edges,2);
assert(lift.every(y=>y>.10 && y<.21));
for(const positions of planted){
  assert.equal(positions.length,17);
  assert(Math.max(...positions)-Math.min(...positions)<.006);
}
for(const fps of [30,60,120]){
  for (const [action,pace,target] of [['run',7,'run'],['walk',1,'walk'],['idle',0,'idle'],
      ['walk',speed/2,'walk'],['jump',0,'jump'],['walk',speed,'walk']]){
    for(let i=0;i<fps*.5;i++)advance(action,pace,1/fps);
    assert.equal(actor.baseName,target);
    if(target==='walk')assert(Math.abs(actor.base.timeScale-pace/speed)<1e-6);
  }
}
actor.drunk=true;
for(let i=0;i<40;i++)advance('walk',1);
assert.equal(actor.baseName,'drunkWalk');
actor.drunk=false;
await actor.setCharacter('josh');
for(let i=0;i<40;i++)advance('walk',1.8);
assert.equal(actor.base.getClip(),original);
assert.equal(actor.rigs.get('josh').motion.runway,false);

// The bar uses its own path controller with a second instance of the avatar.
const guests=new Strollers([],{y:0,nodes:[[0,0],[0,8]],edges:[[0,1]]},
  {models:['bianca'],walkers:1,jitter:0,seed:16502,named:true});
await guests.load();
assert.equal(guests.count,1);
const guest=guests.list[0];
guest.walk.wait=.01;
for(let i=0;i<120;i++)guests.update(1/60,true);
assert.equal(guest.avatar.baseName,'walk');
assert.equal(guest.avatar.current,'bianca');
assert.equal(guest.avatar.base.getClip().duration,clip.duration);
assert(Math.abs(guest.avatar.base.timeScale-guest.src.speed/speed)<1e-6);

// Exercise the actual character controller at full and partial stick travel.
const physics=new World();
physics.addBox(0,-.25,0,85,.25,100);
physics.step();
const player=new Player(physics);
player.teleport(0,0,10);
player.grounded=true;
physics.step();
for (const [current,drunk,sprint,stick,expected] of [
  ['bianca',false,false,1,speed],['bianca',false,false,.5,speed/2],
  ['bianca',false,true,1,7],['bianca',true,false,1,1.8],['josh',false,false,1,1.8]
]){
  const session={avatar:{current,drunk},player,cam:{yaw:0},inState:{moveY:-stick,moveX:0,sprint}};
  for(let i=0;i<Math.ceil(.8/dt);i++){move.call(session);physics.step()}
  assert(Math.abs(player.speed-expected)<.01, current+' speed '+player.speed);
}
console.log('Bianca walk, ground contact, transitions, NPC and player pace OK');

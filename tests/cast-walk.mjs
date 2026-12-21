// Exercise the real avatar and customer mixers, including differences in units,
// rest poses, shoe geometry and the shopper's basket overlay. No GPU required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {z as rapier} from '../assets/rapier-DF-pmKUu.js';
await rapier.init();
const asset = path => readFileSync(new URL('../assets/'+path, import.meta.url));
const game = asset('bermuda-game.js').toString();
const start = game.indexOf('const BermudaMotion');
const end = game.indexOf('const Vf=new URLSearchParams(location.search)');
assert(start>=0 && end>start);
const source = game.slice(start,end).replace('import{z as Yi}from"./rapier-DF-pmKUu.js";','')
  .replace(/import\("(\.\/upstairs-motion\.js[^"]*)"\)/,(_,path)=>
    'import('+JSON.stringify(new URL('../assets/'+path,import.meta.url).href)+')');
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
const load = Function('Yi','window','self','document','location','localStorage','sessionStorage','createImageBitmap',
  source + `;return {Room:X4,stageRadius:zg.stageRadius,Avatar:vn,T:K7,Loader:$7,Shopper:eH,customers:qW,paths:ys.npcs,female:pr,
    active:[...bd(),...ya.list.map(a=>a.id),...De.list.map(a=>a.id).filter(Nu),...qW.map(a=>a[0])],
    add(id,data){Qw.set(id,Promise.resolve(data))},
    prime(j,m){
      Ow.set("josh",Promise.resolve(j));C5=Promise.resolve({scene:m.scene,clips:m.animations});
      Uw.set("beer",Promise.resolve(null));Uw.set("swani",Promise.resolve(null))
    }}`);
const {Room,stageRadius,Avatar,T,Loader,Shopper,customers,paths,female,active,prime,add} =
  load(rapier,win,globalThis,document,win.location,storage,storage,async()=>({width:1,height:1,close(){}}));
const loader = new Loader();
const model = path => {
  const b=asset(path);
  return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
};
prime(...await Promise.all(['characters/josh.glb','props/anim/josh_mixamo.glb'].map(model)));
const ids=[...new Set(active.filter(female))];
assert.deepEqual(ids.slice().sort(),[
  'aisha','alina','aloisa','antja','antoinette','bianca','dancer1','dancer2','dancer4','dancer5',
  'darja','elena','fatma','keiti','lisa','margo','nia','thao','wera'
]);
const speed=1.20*60/70;
async function setup(id) {
  add(id,await model(paths[id].replace(/^assets\//,'')));
  const scene=new T.Scene();
  const customer=customers.find(a=>a[0]===id);
  if(customer){
    const shopper=new Shopper(scene,customer,0);
    await shopper.load();
    // Isolate a straight, unobstructed stretch of the aisle.
    const path=shopper.path;
    path.browse=-1;
    path.pick=false;
    let z=0;
    path.sample=(t,s)=>Object.assign(s,{x:0,z,facing:0,moving:true,state:'walk',walkSpeed:speed});
    return {
      scene, rig:shopper.view, model:shopper.view.body,
      tick(){z+=speed/60;shopper.update(1/60,NaN,NaN,[])},
      action(){return shopper.view.current},
      verify(){assert.equal(shopper.pose.basket.visible,true,id+' basket')}
    };
  }
  const actor=new Avatar();
  await actor.setCharacter('josh');
  assert(!actor.rigs.get('josh').motion.runway,'unexpected change to Josh');
  await actor.setCharacter(id);
  assert.equal(actor.current,id);
  const rig=actor.rigs.get(id);
  scene.add(actor.root);
  const state={prev:{x:0,y:.9,z:0},pos:{x:0,y:.9,z:0},facing:0,speed,state:'walk'};
  return {
    scene,rig,model:rig.model,
    tick(){state.prev.z=state.pos.z;state.pos.z+=speed/60;actor.update(state,1,1/60)},
    action(){return actor.base},
    verify(){assert.equal(actor.baseName,'walk');assert(!rig.catwalk?.swing,id+' duplicate sway')}
  };
}

// A trouser cuff may cross the centreline. Use dominant skin weights to assign
// each sole vertex to the correct boot, including across multiple primitives.
function soles(model) {
  const feet=[[],[]];
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const {position,skinWeight,skinIndex}=mesh.geometry.attributes;
    for(let i=0;i<position.count;++i){
      if(position.getY(i)>.09)continue;
      let slot=0;
      for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,slot))slot=j;
      const bone=mesh.skeleton.bones[skinIndex.getComponent(i,slot)].name;
      if(/^(Left|Right)(Toe|Foot|Leg)/.test(bone))feet[bone.startsWith('Left')?0:1].push({mesh,i,position});
    }
  });
  assert(feet.every(indices=>indices.length>80));
  return feet;
}
const range=a=>Math.max(...a)-Math.min(...a);
const mm=v=>+(v*1000).toFixed(1);
const rows=[],issues=[];
for(const id of ids){
  const {scene,rig,model,tick,action,verify}=await setup(id);
  const clip=rig.actions.get('walk').getClip();
  const feet=soles(model),point=new T.Vector3(),minY=[],lift=[0,0],planted=[[],[]];
  const check=(pass,label)=>{if(!pass)issues.push(id+' '+label)};
  check(rig.motion.runway,'motion flag');
  check(Math.abs(clip.duration-70/60)<1e-5,'duration');
  check(clip.tracks.length===23,'track count');
  for(const t of clip.tracks) {
    check(model.getObjectByName(t.name.split('.')[0]),'missing '+t.name);
    check(t.values.every(Number.isFinite),'invalid '+t.name);
    check(t.times.length===71,'sample count '+t.name);
    const n=t.getValueSize();
    check(t.values.slice(0,n).every((v,i)=>Math.abs(v-t.values[t.values.length-n+i])<1e-5),'seam '+t.name);
  }
  // Start at contact 0 so neither stance window crosses a cycle seam.
  for(let k=-70;k<70;k++){
    tick();
    if(k<0)continue;
    scene.updateMatrixWorld(true);
    const phase=Math.round(action().time*60)%70;
    let low=Infinity;
    for(let side=0;side<2;side++){
      let bottom=Infinity,front=-Infinity;
      for(const {mesh,i,position} of feet[side]){
        point.fromBufferAttribute(position,i);
        mesh.applyBoneTransform(i,point);
        point.applyMatrix4(mesh.matrixWorld);
        bottom=Math.min(bottom,point.y);
        front=Math.max(front,point.z);
      }
      const age=phase-35*side;
      if(age>=5 && age<=21)planted[side].push(front);
      lift[side]=Math.max(lift[side],bottom);
      low=Math.min(low,bottom);
    }
    minY.push(low);
  }
  const drift=planted.map(range);
  const row={id,min:mm(Math.min(...minY)),max:mm(Math.max(...minY)),liftL:mm(lift[0]),liftR:mm(lift[1]),
    driftL:mm(drift[0]),driftR:mm(drift[1]),rate:+action().timeScale.toFixed(3)};
  rows.push(row);
  check(action()===rig.actions.get('walk'),'active action');
  check(Math.abs(action().timeScale-1)<1e-5,'walking cadence');
  check(minY.every(y=>Math.abs(y)<.005),'stance height');
  check(lift.every(y=>y>.12&&y<.19),'swing clearance');
  check(planted.every(a=>a.length===17),'stance sample count');
  check(drift.every(x=>x>=0&&x<.005),'stance drift');
  if(rig.motion.runway)verify();
}
console.log('Sole contact, lift and travel while planted (mm)');
console.table(rows);
assert.deepEqual(issues,[]);

// Both raised platforms. Exercise every source frame and sample skin bounds
// after blending, not just the raw positions at the ankle joints.
const poles=[{x:2,y:.3,z:-2},{x:7,y:.3,z:-2}];
const club=new Room(poles,{y:0},{models:['dancer1','dancer2'],walkers:0});
await club.load();
const results={};
const vertex=new T.Vector3();
assert.equal(club.list.length,2);
for(const p of club.list){
  assert(p.stage,'performer missing');
  assert.equal(p.stage.queue.length,2);
  assert(p.stage.queue.every(clip=>Number.isInteger(clip.last)&&clip.last>300));
}
for(let n=0;n<1410;n++){
  club.update(1/30,true);
  club.group.updateMatrixWorld(true);
  for(const p of club.list){
    const show=p.stage, pos=p.src.pos;
    const info=results[show.name]??={lo:Infinity,hi:-Infinity,radius:0,lift:0,step:0};
    for(const bone of show.bones)assert(Math.abs(1-bone.quaternion.length())<1e-5);
    const hip=show.bones[0].getWorldPosition(new T.Vector3());
    if(p.last)info.step=Math.max(info.step,p.last.distanceTo(hip));
    p.last=hip;
    assert(Math.hypot(pos.x-hip.x,pos.z-hip.z)<.002,'interaction target');
    if(n%12!==0)continue;
    const pole=p.pole;
    let low=Infinity;
    p.avatar.model.traverse(mesh=>{
      if(!mesh.isSkinnedMesh)return;
      const attr=mesh.geometry.attributes.position;
      for(let i=0;i<attr.count;i++){
        vertex.fromBufferAttribute(attr,i);
        mesh.applyBoneTransform(i,vertex);
        vertex.applyMatrix4(mesh.matrixWorld);
        const y=vertex.y-pole.y-.005;
        low=Math.min(low,y);
        info.hi=Math.max(info.hi,y);
        info.radius=Math.max(info.radius,Math.hypot(vertex.x-pole.x,vertex.z-pole.z));
      }
    });
    info.lo=Math.min(info.lo,low);
    info.lift=Math.max(info.lift,low);
  }
}
console.table(results);
assert.deepEqual(Object.keys(results).sort(),['KickPole','KneelStand','Kneels','No-FeetSPin']);
for(const [name,r] of Object.entries(results)){
  assert(r.lo>-.007&&r.hi<2.995,name+' floor or ceiling');
  assert(r.radius<=stageRadius,name+' leaves stage');
  assert(r.step<.22,name+' discontinuity');
  if(name==='No-FeetSPin')assert(r.lift>.25);
  else assert(r.lift<.025,name+' floating');
}

// Use the room's authored pole positions with the default club roster.
// Each rig samples the same decoded clips on its own phase and heading.
const {up}=await import('./cloud-lounge.mjs');
const floorShow=new Room(up.poles,up.walk);
floorShow.cast={...floorShow.cast,walkers:0};
await floorShow.load();
assert.equal(floorShow.count,6);
for(let f=0;f<120;f++){
  floorShow.update(1/60,true);
  floorShow.group.updateMatrixWorld(true);
  for(const [i,p] of floorShow.list.entries()){
    const show=p.stage,pos=p.src.pos,pole=up.poles[i];
    assert(show,'missing captured performance '+i);
    if(i>=2){
      assert.equal(p.avatar.current,pole.model);
      assert.equal(show.queue,floorShow.list[i%2].stage.queue);
      assert.notEqual(show.bones[0],floorShow.list[i%2].stage.bones[0]);
    }
    const hip=show.bones[0].getWorldPosition(new T.Vector3());
    assert(Math.hypot(pos.x-hip.x,pos.z-hip.z)<.002,'tip target drift '+i);
    assert(Math.hypot(pos.x-pole.x,pos.z-pole.z)<stageRadius,'off stage '+i);
  }
}
assert.equal(new Set(floorShow.list.map(p=>[p.stage.name,p.stage.frame].join('/'))).size,6);
console.log('All six club stages active, per-performer phase and moving tip targets verified.');

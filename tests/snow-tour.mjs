// Exercise the six production scenes, changing venues, the hall, records,
// packet routing and resource disposal. No browser, GPU or npm packages.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function slice(begin,end){
  const i=code.indexOf(begin),j=code.indexOf(end,i);
  assert(i>0&&j>i,begin);
  return code.slice(i,j);
}
const noop=()=>{}, gradient=()=>({addColorStop:noop});
const context=new Proxy({measureText:s=>({width:s.length*48}),
  createLinearGradient:gradient,createRadialGradient:gradient},{get:(t,k)=>t[k]??noop});
const doc={createElement:()=>({getContext:()=>context}),getElementById:()=>({})};
const store=new Map();
const modules=slice('const BermudaMotion','import{z as Yi}')+slice('const qt={','const Ew=new jt;')+
  slice('const op=()=>','const S5=["idle"')+slice('function Ve(', 'function Iw(')+
  slice('const Es=Ae.fixedDt','class qH extends bl');
const {tour,spec,rules,Race,Scene,Peer,Hud,Group,send,valid,jo,ground}=Function(
  'window','document','navigator','Yi','vn','localStorage',modules+
  ';return {tour:SnowTour,spec:Pt,rules:is,Race:eh,Scene:jH,Peer:_H,Hud:YH,Group:ot,send:MH,valid:kH,jo:Jo,ground:js}')(
    {},doc,{},{},class{},{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)});
const legacy={length:spec.length,ramps:spec.ramps,rails:rules.rails};
const hud=new Hud();
let session,cleared=0,vertices=0;
const packets=[];
for(const item of tour.list){
  const track=tour.set(item.index);
  if(!session)session=new Scene();
  const old=session.scene;
  session.swapRace(item.index);
  session.restart(true);
  if(old!==session.scene)assert.equal(old.children.length,0);
  assert.equal(session.scene,session.rivalsRoot.parent);
  assert.equal(session.scene,session.world.parent);
  assert.equal(session.rider.group.parent,session.world);
  assert.equal(session.rivalsRoot.children.length,5);
  assert.equal(session.pack.length,5);
  assert.equal(spec.length,item.length);
  assert.equal(rules.gates.at(-1),spec.length);
  assert.equal(track.ramps,spec.ramps);
  assert.equal(item.drop,Math.round(item.length*spec.slope));
  const file=readFileSync(new URL('../'+item.preview,import.meta.url));
  assert.equal(file.subarray(8,12).toString(),'WEBP');
  assert(file.length>5000&&file.length<500000);
  const scene=session.scene,stage=session.sky;
  let pieces=0;
  scene.traverse(node=>{
    if(node.isInstancedMesh){
      for(const value of node.instanceMatrix.array)assert(Number.isFinite(value));
      pieces+=node.count;
    }
  });
  assert(pieces>3000&&pieces<24000,track.icon);
  assert.equal(stage.rings.length,track.rings.length);
  stage.terrain[0].geometry.addEventListener('dispose',()=>cleared++);
  stage.terrain[0].material.map.addEventListener('dispose',()=>cleared++);
  for(const mesh of stage.terrain){
    const points=mesh.geometry.attributes.position;
    for(let i=0;i<points.count;i+=137){
      const s=-points.getZ(i),x=points.getX(i)-jo(s),y=points.getY(i)+spec.slope*s;
      assert(Math.abs(y-ground(s,x))<.003,'visual vs collision shape '+[track.icon,s,x]);
    }
    vertices+=points.count;
  }
  for(const s of [0,...track.gates]){
    stage.update(session.camera,s,session.run);
    assert(stage.terrain.some(m=>m.visible));
    assert(stage.terrain.some(m=>!m.visible));
    session.run.s=s;
    assert.equal(session.run.zone,Math.min(2,track.gates.filter(g=>s>=g).length));
  }
  // Online IDs must stay distinct even on a host outside the course.
  const packet=send(session.run,[]);
  packets.push(packet);
  assert(valid(packet));
  assert.equal(packet[1],-3-item.index);
  assert(!valid(Object.assign(packet.slice(),{4:track.length+3})));
  assert(!valid(Object.assign(packet.slice(),{1:-9})));
  const peer=new Peer();
  peer.pose.samplePacket('p1',packet,1/60);
  assert.equal(peer.pose.spot,-1);assert(peer.pose.alpine);
  session.peers=[peer];
  session.guests=[{character:'josh',hide:noop}];
  const remote={id:'p1',snow:packet,foe:{wanted:'josh'}};
  const link={myId:'h',remotes:new Map([['p1',remote]])};
  session.sync(link,.05,false);
  assert.equal(session.onlineCount,1);
  remote.snow={...packet,1:-2};
  session.sync(link,.05,false);
  assert.equal(session.onlineCount,0);
  const id=item.index;
  hud.save(Object.assign(new Race(),{time:88+id,score:400+id,done:true}));
  hud.save(Object.assign(new Race(),{time:91+id,score:980+id,done:true}));
  hud.save(Object.assign(new Race(),{time:75+id,score:200+id,done:true}));
  assert.equal(hud.fastest,75+id);
  // D-pad up from a tour ready screen selects the last *hall* ramp.
  assert(session.practiceKey(item.index%2?'PadDpadUp':'KeyT'));
  assert.equal(session.run.spot,legacy.ramps.length-1);
  assert(!tour.current);
  assert(session.practiceKey('PadRight'));
  assert.equal(session.run.spot,0);
  assert(session.practiceKey('PadLeft'));
  assert.equal(session.run.spot,legacy.ramps.length-1);
  session.restart(false,1);
  assert(!tour.current);assert.equal(session.hall,session.world.parent);
  assert.equal(spec.ramps,legacy.ramps);assert.equal(rules.rails,legacy.rails);
  assert.equal(send(session.run,[])[1],1);
  assert(packets.every(valid));
  session.restart(true);
  assert.equal(session.scene,scene);assert.equal(session.world.parent,scene);
  assert.equal(session.run.rivals.length,5);assert.equal(tour.current.index,id);
  assert.equal(session.onlineCount,0);
  session.guests=[];session.peers=[];
}
assert.equal(cleared,10);
for(const row of tour.list)row.best=row.record=0;
tour.read();
for(const row of tour.list){
  assert.equal(row.best,75+row.index);
  assert.equal(row.record,980+row.index);
}
session.swapRace(-1);session.restart(true);
assert.equal(spec.length,legacy.length);
assert.equal(send(session.run,[])[1],-2);
session.leave({root:new Group(),skate:{}},new Group());
assert.equal(cleared,12);assert(!session.active);assert(!tour.current);
console.log('Tour scenes, practice, records, venue packets and disposal OK',vertices,'terrain vertices');

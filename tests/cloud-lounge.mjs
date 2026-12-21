// Test the shipped upstairs builder with its own colliders, interactions and
// Three transforms. Stub drawing only, so this also runs without a browser.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {z as rapier} from '../assets/rapier-DF-pmKUu.js';
await rapier.init();
const game=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
const start=game.indexOf('const BermudaMotion');
const end=game.indexOf('const Vf=new URLSearchParams(location.search)');
assert(start>=0&&end>start);
const source=game.slice(start,end).replace('import{z as Yi}from"./rapier-DF-pmKUu.js";','');
const gradient=()=>({addColorStop(){}});
const context=()=>new Proxy({
  createLinearGradient:gradient, createRadialGradient:gradient,
  measureText:()=>({width:50})
},{get:(target,key)=>target[key]??(()=>{})});
const element=()=>({style:{},relList:{supports:()=>true},addEventListener(){},appendChild(){},append(){},
  classList:{add(){},remove(){},toggle(){}},querySelector:element,getContext:context});
const document={createElement:element,querySelectorAll:()=>[],getElementById:element,querySelector:element,
  body:element(),addEventListener(){}};
const storage={getItem:()=>null,setItem(){}};
const win={innerWidth:1280,innerHeight:720,addEventListener(){},location:{search:'',href:'https://example.test/'}};
const load=Function('Yi','window','self','document','location','localStorage','sessionStorage','createImageBitmap',
  source+';return {make:qq,T:K7,radius:qt.radius,use:qe.useRadius,jitter:De.jitter,tipRange:De.tipRange}');
const {make,T,radius,use,jitter,tipRange}=load(rapier,win,globalThis,document,win.location,storage,storage,async()=>({width:1,height:1,close(){}}));
const mat=new T.MeshBasicMaterial({vertexColors:true});
const boxes=[],spots=[];
const up=make(new T.Vector3(),0,{x:0,z:0},1,1,(...b)=>boxes.push(b),mat,mat,spots);
assert.equal(up.poles.length,6);
assert.equal(up.seats.length,48);
assert.equal(spots.filter(s=>s.kind==='seat').length,48);

// Walk a disc the size of the real player from the lift to each seat exit.
// Ignore the floor slab, ceiling and overhead fittings.
const obstacles=boxes.filter(([,y,,,_h])=>y+_h>up.walk.y+.01&&y-_h<up.walk.y+1.8)
  .map(([x,,z,w,,d,a=0])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}));
function blocked(x,z){
  return obstacles.some(b=>{
    const dx=x-b.x,dz=z-b.z;
    const u=Math.max(0,Math.abs(b.c*dx-b.s*dz)-b.w);
    const v=Math.max(0,Math.abs(b.s*dx+b.c*dz)-b.d);
    return u*u+v*v<radius*radius;
  });
}
const step=.1, x0=-24,z0=-3,w=360,h=275;
const state=new Uint8Array(w*h);
const key=(x,z)=>Math.round((z-z0)/step)*w+Math.round((x-x0)/step);
const queue=[key(up.arrive.x,up.arrive.z)];
assert(!blocked(up.arrive.x,up.arrive.z));
state[queue[0]]=2;
for(const i of queue){
  for(const j of [i-1,i+1,i-w,i+w]){
    if(state[j]!==0)continue;
    const x=j%w,z=Math.floor(j/w);
    if(!x||!z||x>=w-1||z>=h-1||blocked(x0+x*step,z0+z*step)){state[j]=1;continue}
    state[j]=2;
    queue.push(j);
  }
}
for(const [i,{front,seat}] of up.seats.slice(0,32).entries()){
  assert(!blocked(front.x,front.z),'Blocked seat exit '+i);
  assert.equal(state[key(front.x,front.z)],2,'Unreachable seat '+i);
  assert(Math.hypot(front.x-seat.x,front.z-seat.z)<use);
}
for(const [i,j] of up.walk.edges){
  const [x,z]=up.walk.nodes[i],[x1,z1]=up.walk.nodes[j];
  const count=Math.ceil(Math.hypot(x1-x,z1-z)/step);
  for(let k=0;k<=count;k++){
    const a=x+(x1-x)*k/count,b=z+(z1-z)*k/count;
    if(b<=24)assert(!blocked(a,b),'Crowd path hits furniture '+i+'–'+j);
  }
}

// The room inherits the building transform, while dancers use world space.
const stage=new T.Group();
stage.position.set(7,0,-12);
stage.rotation.y=-1.3;
const turned=make(stage.position,stage.rotation.y,{x:1,z:0},1,1,()=>{},mat,mat,[]);
stage.add(turned.group);
for(const [i,pole] of turned.poles.slice(0,2).entries()){
  const p=turned.lounge.root.localToWorld(new T.Vector3(i?1.968:-1.968,0,0));
  assert(Math.hypot(p.x-pole.x,p.y-pole.y-.005,p.z-pole.z)<1e-6);
  assert(Math.abs(pole.clubYaw-stage.rotation.y-Math.PI)<1e-6);
}
for(const {pole,anchor} of turned.lounge.wings){
  const pos=anchor.localToWorld(new T.Vector3());
  assert(Math.hypot(pos.x-pole.x,pos.y-pole.y-.005,pos.z-pole.z)<1e-6);
  assert(Math.abs(pole.clubYaw-stage.rotation.y-anchor.rotation.y)<1e-6);
}
const {root}=up.lounge;
assert.equal(root.children.length,0);
up.lounge.setLogo(element());
up.lounge.update(0,[]);
const children=root.children.slice();
assert(root.getObjectByName('Club • Bathpad'));
assert.equal(children.filter(c=>c.isPointLight).length,2);
assert(children.filter(c=>c.isMesh).length<30);
const beams=children.filter(m=>m.userData.live&&m.renderOrder===4);
assert.equal(beams.length,4);
const opacity=beams[0].material.opacity;
const actors=up.poles.map(p=>({pole:{spin:0},avatar:{root:{visible:true}},src:{pos:p}}));
up.lounge.update(.5,actors);
assert.notEqual(beams[0].material.opacity,opacity);
assert.equal(root.children.length,children.length);
assert(children.every((c,i)=>c===root.children[i]));
assert.equal(children.filter(m=>m.userData.live&&m.renderOrder===1&&m.visible).length,2);
for(const {pole,anchor} of up.lounge.wings){
  up.lounge.update(1,actors,pole);
  assert.equal(anchor.children.filter(c=>c.isPointLight).length,1);
  assert.equal(anchor.children.filter(m=>m.userData.live&&m.renderOrder===1&&m.visible).length,1);
  assert.equal(anchor.children.filter(m=>m.userData.live&&m.renderOrder===4).length,2);
  assert(anchor.children.length<30);
}
console.log('Cloud lounge: main hall seating reachable, six stages aligned, lights and shadows active.');
export {up,spots,obstacles,blocked,radius,use,jitter,tipRange};

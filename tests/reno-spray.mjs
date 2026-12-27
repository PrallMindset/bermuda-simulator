// Run with Node >=22.15. Use the actual game's raycaster, world-space
// materials and event validator. Simulate only the DOM and image delivery.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {artworks} from '../assets/reno-art.js';

registerHooks({load(url,ctx,next){
 if(!url.endsWith('/assets/bermuda-game.js'))return next(url,ctx);
 const source=String(next(url,ctx).source);
 const start=source.indexOf('const Vf=new URLSearchParams(location.search),SX=');
 assert.ok(start>0);
 return {format:'module',shortCircuit:true,source:source.slice(0,start)+';export {K7 as T,Bravo,Tm,wu}'};
}});
const noop=()=>{},element=()=>({dataset:{},style:{},relList:{supports:()=>true},addEventListener:noop,
 append:noop,insertAdjacentHTML:noop,replaceChildren:noop,remove:noop,classList:{toggle:noop,remove:noop,add:noop},
 getContext:()=>new Proxy({measureText:()=>({width:75}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop})});
const requested=[],pending=[];
let defer=true;
class MockImage extends EventTarget{
 set src(value){
  requested.push(value);
  if(defer)pending.push(this);
  else this.dispatchEvent(new Event('load'));
 }
 async decode(){}
}
Object.assign(globalThis,{
 Image:MockImage,window:globalThis,self:globalThis,location:new URL('http://localhost/'),addEventListener:noop,
 document:{body:element(),createElement:element,createElementNS:(_,tag)=>tag==='img'?new MockImage():element(),
  getElementById:element,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[]}
});
const {T,Bravo:{Reno},Tm,wu}=await import('../assets/bermuda-game.js');
requested.length=pending.length=0; // Ignore the game's menu image requests.
const signature='FROMRENOWITHLOVE',ids=[signature,...artworks.map(a=>a.id)];
assert.equal(new Set(ids).size,ids.length);
assert.equal(new Set(artworks.map(a=>a.src)).size,artworks.length);
for(const a of artworks)assert.ok(a.src&&typeof a.id==='string'&&a.width>0&&a.height>0);

const packets=[],messages=[],root=new T.Group();
const wall=new T.Mesh(new T.PlaneGeometry(7,4),new T.MeshBasicMaterial());
wall.position.set(0,1.39,-1.7);
const g={scene:new T.Scene(),world:{group:wall},mode:'playing',inside:-1,cam:{yaw:0,pitch:.2},
 player:{pos:{x:0,y:.9,z:0},feetY:0},ride:{car:-1},inv:{selected:'spray'},
 avatar:{current:'josh',root,rigs:new Map([['rene',{grip:{},model:root}]])},
 duel:{connected:true,fighter:{},sendEvent:e=>packets.push(JSON.parse(JSON.stringify(e)))},
 ui:{toast:t=>messages.push(t)},physics:{castRay:()=>-1,castRayNormal:()=>-1}};
const tick=(frames=1)=>{while(frames--)Reno.update(g,.05,T,null,noop)};
const originalRandom=Math.random;
Reno.use(g,T);tick();
assert.ok(!g.reno);
g.avatar.current='rene';
Math.random=()=>0; // Leads with the first image, ends with the original lettering.
tick();
const s=g.reno,first=s.deck[0];
assert.equal(first.id,artworks[0].id);
assert.equal(pending.length,1);
wall.visible=false;
Reno.use(g,T);assert.equal(messages.length,1);
assert.ok(!s.pending&&!s.local&&s.deck[0]===first);
wall.visible=true;
Reno.use(g,T);Reno.use(g,T);
assert.ok(s.pending&&!s.local);
g.cam.yaw=.5;tick();g.cam.yaw=0;
assert.ok(!s.pending&&!s.local&&s.deck[0]===first);
Reno.use(g,T);
defer=false;pending.shift().dispatchEvent(new Event('load'));tick();
assert.equal(s.local.mesh.name,first.id);
assert.equal(packets.length,1);
Math.random=()=>.9999; // Deliberately put the signature first at the next shuffle.
const history=[];
for(let i=0;i<ids.length*3;i++){
 if(i===ids.length)Math.random=originalRandom;
 if(i)Reno.use(g,T);
 const job=s.local;
 assert.ok(job&&job.mesh.material.visible);
 Reno.use(g,T);tick(12);
 assert.equal(packets.length,i+1);
 assert.ok(Tm(packets[i]));
 assert.equal(packets[i].art,job.mesh.name);
 assert.notEqual(job.mesh.name,history.at(-1));
 history.push(job.mesh.name);
 assert.ok(s.cloud.visible&&job.mesh.visible&&job.mesh.scale.x>0&&job.mesh.scale.x<job.w);
 const time=job.time;
 g.mode='paused';tick(3);assert.equal(job.time,time);
 g.mode='playing';tick(24);
 assert.ok(!s.local&&!s.cloud.visible);
 assert.equal(s.paint.length,1);
 const {x,y}=job.mesh.scale;
 assert.ok(x<=2.521&&y<=1.891);
 assert.ok(Math.abs(x/y-job.art.width/job.art.height)<1e-6);
 if((i+1)%ids.length===0)assert.deepEqual(history.slice(-ids.length).sort(),[...ids].sort());
}
assert.equal(requested.length,artworks.length);
assert.equal(s.materials.size,ids.length);

// Replay all art via the real event handler, then a legacy packet with no art ID.
const peer={gotState:true,standing:true,target:g.player.pos,foe:{wanted:'rene'}};
const next=s.deck[0],legacy={...packets[0]};delete legacy.art;
for(const art of ['__proto__','https://invalid.invalid/a',null,123,{},[]]){
 const bad={...legacy,art};
 assert.ok(!Tm(bad));wu.prototype.onNetEvent.call(g,bad,peer);assert.equal(s.remote.size,0);
}
for(const msg of [...packets.slice(0,ids.length),legacy]){
 assert.ok(Tm(msg));wu.prototype.onNetEvent.call(g,msg,peer);wu.prototype.onNetEvent.call(g,msg,peer);
 assert.equal(s.remote.size,1);
 const job=s.remote.get(peer);
 assert.equal(job.mesh.name,msg.art??signature);tick(35);
 assert.equal(s.remote.size,0);assert.equal(s.paint.length,1);
 assert.equal(s.deck[0],next);
}
assert.equal(requested.length,artworks.length);

// A tall, narrow decal fits a slim wall at full height, then shrinks for a low wall.
for(const [width,height,expected] of [[.9,2,2.52],[.9,1.1,1.42],[.9,.45,undefined]]){
 wall.geometry.dispose();wall.geometry=new T.PlaneGeometry(width,height);
 const spot=Reno.findSurface(g,T,{width:380,height:1000});
 assert.equal(spot?.w,expected);
}
let disposed=0;
for(const m of s.materials.values())m.map.addEventListener('dispose',()=>disposed++);
Reno.clear(g);
assert.equal(disposed,ids.length);
assert.ok(!g.reno&&!s.root.parent);
console.log('PASS René –',ids.length,'designs per cycle, three cycles, texture reuse, loading, surface fit, co-op and disposal');

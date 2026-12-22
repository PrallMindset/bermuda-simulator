// René's can. The ink is a world-space decal, never a screen overlay.
import {drawTag} from './reno-tag.js?v=693b1c40f601';
import {poseCan} from './reno-hand.js?v=e3127c04a606';

const duration=1.65,reach=3.45,maxWidth=2.52,limit=64;
const clamp=t=>Math.max(0,Math.min(1,t));
export const icon='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
<defs><linearGradient id="tin"><stop stop-color="#635d63"/><stop offset=".32" stop-color="#fff5da"/><stop offset="1" stop-color="#817b82"/></linearGradient></defs>
<g transform="rotate(15 48 48)" stroke="#120e18" stroke-width="3.3" stroke-linejoin="round">
<rect x="41" y="5" width="14" height="13" rx="3" fill="#ff2645"/><path d="M29 27Q30 12 48 13T67 27V83Q49 93 29 83Z" fill="url(#tin)"/>
<path d="M29 26H67V79Q47 85 29 79Z" fill="#18151b"/><path d="M31 38L65 30V65L31 74Z" fill="#fff3d4" stroke="none"/>
<path d="M47 64C24 46 41 39 48 46C59 32 72 43 47 64Z" fill="#ff223d" stroke-width="2.1"/><path d="M37 29V78" stroke="#fff" opacity=".21"/>
</g></svg>`);

function canPaint(g){
 const a=g.avatar,p=g.player;
 return a.current==='rene'&&g.inv.selected==='spray'&&g.mode==='playing'&&!g.busy&&
  !a.gone&&!a.knock?.active&&!a.sitting&&!a.drinking&&!a.usingMina&&!(a.smokeLeft>0)&&
  !g.serving&&!g.cabTrip&&!g.duel.fighter.busy&&!g.duel.fighter.dead&&!g.ponyRide&&
  !g.ponyPhase&&!p.flying&&!p.skating&&!(g.cars?.driving>=0)&&g.ride.car<0;
}

// Pick only fixed scenery. Collision boxes alone can be recessed behind a
// facade, and invisible map boundaries must never hold a floating tag.
function scenery(g,T,from){
 const roots=g.inside>=0?[g.bars?.list[g.inside]?.room]:
  (g.bravoBlock?.visible&&Math.abs(from.x-1600)<120?[g.bravoBlock]:
   [g.world?.group,g.facadeModules?.group,g.foxHouse?.mesh,g.bars?.street,
    g.busStops?.group,g.walachi?.root,g.cigMachines?.group,g.atms?.group,g.barrier?.group]);
 const list=[],sphere=new T.Sphere();
 for(const root of roots){
  if(!root?.visible)continue;
  root.updateWorldMatrix(true,true);
  root.traverseVisible(o=>{
   if(!o.isMesh||o.isSkinnedMesh||o.material?.visible===false||o.material?.opacity===0)return;
   const source=o.isInstancedMesh?o:o.geometry;
   if(!source.boundingSphere)source.computeBoundingSphere();
   sphere.copy(source.boundingSphere).applyMatrix4(o.matrixWorld);
   if(sphere.radius>.25&&sphere.distanceToPoint(from)<reach+.3)list.push(o);
  });
 }
 return list;
}
function basis(T,n,yaw){
 const right=Math.abs(n.y)<.8?new T.Vector3(n.z,0,-n.x):new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 right.addScaledVector(n,-right.dot(n)).normalize();
 return {right,up:new T.Vector3().crossVectors(n,right).normalize()};
}

// Resolve instanced architecture to the particular panel struck, so the tag
// can shrink or slide away from a corner without repeating a city-wide query.
function panel(g,T,hit,dir,yaw){
 const obj=hit.object;
 let mesh=obj;
 if(hit.instanceId!==undefined){
  mesh=new T.Mesh(obj.geometry,obj.material);
  obj.getMatrixAt(hit.instanceId,mesh.matrixWorld);
  mesh.matrixWorld.premultiply(obj.matrixWorld);
 }
 const n=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(mesh.matrixWorld));
 if(n.dot(dir)>0)n.negate();
 if(n.dot(dir)>-.27)return;
 const {right,up}=basis(T,n,yaw);
 const probe=new T.Raycaster(new T.Vector3(),n.clone().negate(),0,.115);
 const support=new T.Vector3();
 function onSurface(x,y){
  probe.ray.origin.copy(hit.point).addScaledVector(right,x).addScaledVector(up,y).addScaledVector(n,.055);
  const a=probe.intersectObject(mesh,false)[0];
  if(a&&Math.abs(a.distance-.055)<.022)return true;
  // Courses of stone, tiles and bricks can be separate instances on one wall.
  const d=g.physics.castRayNormal(probe.ray.origin,probe.ray.direction,.115,support);
  return d>=.035&&support.dot(n)>.98;
 }
 const edge=hit.point.clone().addScaledVector(n,.08);
 const leftGap=g.physics.castRay(edge,right.clone().negate(),2);
 const rightGap=g.physics.castRay(edge,right,2);
 for(const w of [maxWidth,1.96,1.42,.96]){
  const h=w/3.2;
  for(const dx of [0,w*.23,-w*.23]){
   if(leftGap>=0&&w*.49-dx>leftGap||rightGap>=0&&w*.49+dx>rightGap)continue;
   if(!onSurface(dx-w*.48,0)||!onSurface(dx+w*.48,0))continue;
   if(![-.44,.44].every(y=>[-.45,0,.45].every(x=>onSurface(dx+x*w,y*h))))continue;
   return {point:hit.point.clone().addScaledVector(right,dx),n,yaw,w};
  }
 }
}
export function findSurface(g,T){
 const p=g.player,yaw=g.cam.yaw,pitch=g.cam.pitch-.20;
 const from=new T.Vector3(p.pos.x,p.feetY+1.39,p.pos.z);
 const ahead=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const dir=ahead.clone().multiplyScalar(Math.cos(pitch));dir.y=-Math.sin(pitch);
 const meshes=scenery(g,T,from);
 const ray=new T.Raycaster(from,dir,.12,reach);
 const hit=ray.intersectObjects(meshes,false).find(a=>a.face);
 if(hit){
  const found=panel(g,T,hit,dir,yaw);
  if(found)return found;
 }
 // On an open street the player paints the pavement ahead. Keep the centre
 // on this side of any wall, including narrow objects and unpaintable trim.
 const wall=g.physics.castRay(from,ahead,1.85);
 const d=Math.min(1.47,wall<0?Infinity:wall-.42,hit&&Math.abs(dir.y)<.6?hit.distance-.42:Infinity);
 if(d<.48)return;
 const above=from.clone().addScaledVector(ahead,d),down=new T.Vector3(0,-1,0);
 ray.set(above,down);ray.far=2.45;
 const ground=ray.intersectObjects(meshes,false).find(a=>a.face);
 if(ground){
  const found=panel(g,T,ground,down,yaw);
  if(found)return found;
 }
 // Some urban pavements are merged into one street layer.
 const n=new T.Vector3(),gap=g.physics.castRayNormal(above,down,2.4,n);
 if(gap>0&&n.y>.8){
  const point=above.addScaledVector(down,gap);
  if(Math.abs(point.y-p.feetY)<.38)return {point,n:n.normalize(),yaw,w:d<1?1.42:maxWidth};
 }
}

function createState(g,T){
 const c=document.createElement('canvas');c.width=1280;c.height=400;
 drawTag(c.getContext('2d'),c.width,c.height);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const material=new T.MeshBasicMaterial({map,transparent:true,alphaTest:.02,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,toneMapped:false});
 const root=new T.Group();root.name='René · FROMRENOWITHLOVE';g.scene.add(root);
 return g.reno={root,material,paint:[],local:null,remote:new Map(),equipped:false};
}
function paint(g,T,spot,inside){
 const s=g.reno??createState(g,T),{point,n,yaw,w}=spot;
 const {right,up}=basis(T,n,yaw);
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1),s.material);
 mesh.name='FROMRENOWITHLOVE';mesh.renderOrder=4;
 mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,n));
 mesh.visible=false;s.root.add(mesh);
 const job={mesh,point,n,w,inside,right,up,time:0,target:point.clone()};
 // Avoid stacking several transparent layers on exactly the same patch.
 const old=s.paint.findIndex(b=>b.time>=duration&&b.inside===inside&&b.point.distanceTo(point)<.12);
 if(old>=0||s.paint.length>=limit){
  const [b]=s.paint.splice(old<0?0:old,1);
  b.mesh.removeFromParent();b.mesh.geometry.dispose();
 }
 s.paint.push(job);
 return job;
}
function hiss(sound){
 if(!sound?.noise||!sound.ctx||!sound.burst)return;
 for(const t of [0,.072])sound.burst('bandpass',3800,3.8,.14,.002,.048,t,2200);
 for(let i=0;i<6;i++)sound.burst('highpass',4600,1.1,.076,.026,.26,.18+i*.2,2900);
}
export function use(g,T){
 if(g.reno?.local||!canPaint(g))return;
 const spot=findSurface(g,T);
 if(!spot)return g.ui.toast('Spraydose · Etwas mehr Platz für den Tag!');
 const job=paint(g,T,spot,g.inside);
 g.reno.local=job;job.facing=Math.atan2(spot.point.x-g.player.pos.x,spot.point.z-g.player.pos.z);
 g.player.facing=job.facing;
 hiss(g.sound);
 if(g.duel.connected)g.duel.sendEvent({t:'e',k:'reno',p:spot.point.toArray(),d:spot.n.toArray(),i:g.inside,w:spot.w,y:spot.yaw});
}
const triple=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
export function valid(e){
 return triple(e.p)&&triple(e.d)&&Math.abs(Math.hypot(...e.d)-1)<.01&&Number.isFinite(e.y)&&
  Number.isInteger(e.i)&&e.i>=-1&&e.i<256&&Number.isFinite(e.w)&&e.w>=.95&&e.w<=maxWidth;
}
export function receive(g,e,peer,T){
 if(!valid(e)||!peer?.gotState||!peer.standing||peer.foe.wanted!=='rene'||peer.inCar||
   g.reno?.remote.has(peer)||e.i>=0&&!g.bars?.list[e.i])return;
 const point=new T.Vector3().fromArray(e.p);
 if(point.distanceTo(peer.target)>reach+1.8)return;
 const job=paint(g,T,{point,n:new T.Vector3().fromArray(e.d).normalize(),yaw:e.y,w:e.w},e.i);
 g.reno.remote.set(peer,job);
 if(e.i===g.inside&&point.distanceTo(g.player.pos)<6)hiss(g.sound);
}
function reveal(job,f){
 const {mesh,point,n,right,w,up,target}=job;
 const uv=mesh.geometry.attributes.uv;
 uv.setX(1,f);uv.setX(3,f);uv.needsUpdate=true;
 mesh.scale.set(w*f,w/3.2,1);
 mesh.position.copy(point).addScaledVector(n,.012).addScaledVector(right,(f-1)*w*.5);
 mesh.visible=f>0;
 target.copy(mesh.position).addScaledVector(right,f*w*.5).addScaledVector(up,w*.06*Math.sin(f*13*Math.PI));
}
function mist(s,T,start,end,f){
 if(!s.cloud){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(60*3),3));
  s.cloud=new T.Points(geo,new T.PointsMaterial({color:0xe9ded2,size:.035,transparent:true,
   opacity:.33,depthWrite:false,sizeAttenuation:true}));
  s.cloud.frustumCulled=false;s.root.add(s.cloud);
 }
 const cloud=s.cloud,pos=cloud.geometry.attributes.position;
 cloud.visible=true;cloud.material.color.setHex(f>.89?0xff3554:0xd9d3ca);
 for(let i=0;i<pos.count;i++){
  const t=(i*.618+f*10)%1,r=.009+t*t*.116,angle=i*4.782+f*53;
  pos.setXYZ(i,start.x+(end.x-start.x)*t+Math.cos(angle)*r,
   start.y+(end.y-start.y)*t+Math.sin(angle)*r,start.z+(end.z-start.z)*t+Math.cos(2*angle)*r);
 }
 pos.needsUpdate=true;
}
export function clear(g){
 const s=g.reno;if(!s)return;
 poseCan(g.avatar,null,null,false);
 for(const [peer] of s.remote)poseCan(peer.foe,null,null,false);
 for(const b of s.paint)b.mesh.geometry.dispose();
 s.cloud?.geometry.dispose();s.cloud?.material.dispose();
 s.material.map.dispose();s.material.dispose();s.root.removeFromParent();g.reno=null;
}
export function update(g,dt,T,ik,arm){
 if(!g.reno&&g.inv?.selected!=='spray')return;
 const equip=canPaint(g);
 if(!g.reno&&!equip)return;
 const s=g.reno??createState(g,T);
 if(s.cloud)s.cloud.visible=false;
 if(s.inside!==g.inside){
  s.inside=g.inside;
  for(const b of s.paint)b.mesh.visible=b.inside===g.inside&&b.time>0;
 }
 const paused=g.mode==='paused';
 function advance(b,a,local){
  if(!paused)b.time=Math.min(duration,b.time+Math.min(.1,dt));
  const f=clamp((b.time-.18)/1.25);
  reveal(b,f);b.mesh.visible=b.mesh.visible&&b.inside===g.inside;
  if(local&&equip)g.player.facing=b.facing;
  if(a?.current==='rene'&&(local?equip||paused:b.inside===g.inside)){
   const nozzle=poseCan(a,T,ik,true,b.target,b.time/duration,dt,arm);
   if(nozzle&&f>0&&f<1&&local)mist(s,T,nozzle,b.target,f);
  }
  return b.time===duration;
 }
 if(s.local){
  if(advance(s.local,g.avatar,true))s.local=null;
 }else if(equip)poseCan(g.avatar,T,ik,true,null,-1,dt,arm);
 if(s.equipped&&!equip&&!paused)poseCan(g.avatar,T,ik,false,null,-1,dt,arm);
 s.equipped=equip||paused&&s.equipped;
 for(const [peer,b] of s.remote){
  if(advance(b,peer.foe,false)){
   poseCan(peer.foe,T,ik,false,null,-1,dt,arm);s.remote.delete(peer);
  }
 }
}

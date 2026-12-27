// René's can. The ink is a world-space decal, never a screen overlay.
import {drawTag} from './reno-tag.js?v=693b1c40f601';
import {poseCan} from './reno-hand.js?v=e3127c04a606';
import {artworks} from './reno-art.js?v=07b49cae8e62';

const duration=1.65,reach=3.45,maxWidth=2.52,limit=64;
const clamp=t=>Math.max(0,Math.min(1,t));
const signature={id:'FROMRENOWITHLOVE',width:1280,height:400};
const catalog=new Map([signature,...artworks].map(art=>[art.id,art]));

// Draw a full shuffled set before reusing a design. The next one is reserved
// while aiming, so an invalid shot or a remote player's event never spends it.
function nextArt(s){
 if(!s.deck.length){
  s.deck=[...catalog.values()];
  for(let i=s.deck.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [s.deck[i],s.deck[j]]=[s.deck[j],s.deck[i]];
  }
 }
 if(s.deck.length>1&&s.deck[0]===s.last){
  const j=1+Math.floor(Math.random()*(s.deck.length-1));
  [s.deck[0],s.deck[j]]=[s.deck[j],s.deck[0]];
 }
 return s.deck[0];
}

// The network's legacy width denotes the span available to the lettering.
// Fit taller pieces into the same 4:3 envelope without squeezing the art.
function dimensions(art,span){
 const scale=Math.min(span/art.width,.75*span/art.height);
 return {w:scale*art.width,h:scale*art.height};
}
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
function panel(g,T,hit,dir,yaw,art){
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
 for(const span of [maxWidth,1.96,1.42,.96]){
  const {w,h}=dimensions(art,span);
  for(const dx of [0,w*.23,-w*.23]){
   if(leftGap>=0&&w*.49-dx>leftGap||rightGap>=0&&w*.49+dx>rightGap)continue;
   if(!onSurface(dx-w*.49,0)||!onSurface(dx+w*.49,0))continue;
   if(![-.49,.49].every(y=>[-.49,0,.49].every(x=>onSurface(dx+x*w,y*h))))continue;
   return {point:hit.point.clone().addScaledVector(right,dx),n,yaw,w:span};
  }
 }
}
export function findSurface(g,T,art=signature){
 const p=g.player,yaw=g.cam.yaw,pitch=g.cam.pitch-.20;
 const from=new T.Vector3(p.pos.x,p.feetY+1.39,p.pos.z);
 const ahead=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const dir=ahead.clone().multiplyScalar(Math.cos(pitch));dir.y=-Math.sin(pitch);
 const meshes=scenery(g,T,from);
 const ray=new T.Raycaster(from,dir,.12,reach);
 const hit=ray.intersectObjects(meshes,false).find(a=>a.face);
 if(hit){
  const found=panel(g,T,hit,dir,yaw,art);
  if(found)return found;
 }
 // On an open street the player paints the pavement ahead. Keep the centre
 // on this side of any wall, including narrow objects and unpaintable trim.
 const margin=dimensions(art,maxWidth).h*.5+.03;
 const wall=g.physics.castRay(from,ahead,1.47+margin);
 const d=Math.min(1.47,wall<0?Infinity:wall-margin,hit&&Math.abs(dir.y)<.6?hit.distance-margin:Infinity);
 if(d<.48)return;
 const above=from.clone().addScaledVector(ahead,d),down=new T.Vector3(0,-1,0);
 ray.set(above,down);ray.far=2.45;
 const ground=ray.intersectObjects(meshes,false).find(a=>a.face);
 if(ground){
  const found=panel(g,T,ground,down,yaw,art);
  if(found)return found;
 }
 // Some urban pavements are merged into one street layer.
 const n=new T.Vector3(),gap=g.physics.castRayNormal(above,down,2.4,n);
 if(gap>0&&n.y>.8){
  const point=above.addScaledVector(down,gap);
  if(Math.abs(point.y-p.feetY)>=.38)return;
  const {right,up}=basis(T,n.normalize(),yaw),probe=new T.Vector3(),support=new T.Vector3();
  for(const span of [maxWidth,1.96,1.42,.96]){
   const {w,h}=dimensions(art,span);
   if(d<h*.5+.10)continue;
   if([-.49,.49].every(y=>[-.49,0,.49].every(x=>{
    probe.copy(point).addScaledVector(right,x*w).addScaledVector(up,y*h).y+=.12;
    const dist=g.physics.castRayNormal(probe,down,.2,support);
    return Math.abs(dist-.12)<.025&&support.dot(n)>.98;
   })))return {point,n,yaw,w:span};
  }
 }
}

function createState(g,T){
 const root=new T.Group();root.name='René · Graffiti';g.scene.add(root);
 return g.reno={root,materials:new Map(),deck:[],last:null,pending:null,paint:[],local:null,remote:new Map(),equipped:false};
}
function ink(s,T,art){
 if(s.materials.has(art))return s.materials.get(art);
 const material=new T.MeshBasicMaterial({transparent:true,alphaTest:.02,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,toneMapped:false});
 if(art===signature){
  const c=document.createElement('canvas');c.width=art.width;c.height=art.height;
  drawTag(c.getContext('2d'),c.width,c.height);
  material.map=new T.CanvasTexture(c);
 }else{
  material.visible=false;
  material.map=new T.TextureLoader().load(art.src,()=>{material.visible=true},undefined,()=>{
   material.userData.failed=true;
  });
 }
 material.map.colorSpace=T.SRGBColorSpace;material.map.anisotropy=4;
 s.materials.set(art,material);
 return material;
}
function paint(g,T,spot,inside,art){
 const s=g.reno??createState(g,T),{point,n,yaw}=spot;
 const {w,h}=dimensions(art,spot.w);
 const {right,up}=basis(T,n,yaw);
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1),ink(s,T,art));
 mesh.name=art.id;mesh.renderOrder=4;
 mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,n));
 mesh.visible=false;s.root.add(mesh);
 const job={mesh,point,n,w,h,art,inside,right,up,time:0,target:point.clone()};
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
 if(g.reno?.local||g.reno?.pending||!canPaint(g))return;
 const s=g.reno??createState(g,T),art=nextArt(s);
 const spot=findSurface(g,T,art);
 if(!spot)return g.ui.toast('Spraydose · Etwas mehr Platz für den Tag!');
 const material=ink(s,T,art);
 if(material.userData.failed){
  // Skip a missing file for this round. Retry it when the deck refills.
  s.materials.delete(art);material.map.dispose();material.dispose();
  s.deck.shift();
  return g.ui.toast('Spraydose · Motiv nicht verfügbar. Versuch das nächste.');
 }
 if(!material.visible){
  s.pending={material,inside:g.inside,pos:new T.Vector3().copy(g.player.pos),yaw:g.cam.yaw,pitch:g.cam.pitch,time:0};
  return;
 }
 const job=paint(g,T,spot,g.inside,art);
 s.last=s.deck.shift();
 s.local=job;job.facing=Math.atan2(spot.point.x-g.player.pos.x,spot.point.z-g.player.pos.z);
 g.player.facing=job.facing;
 hiss(g.sound);
 if(g.duel.connected)g.duel.sendEvent({t:'e',k:'reno',p:spot.point.toArray(),d:spot.n.toArray(),i:g.inside,w:spot.w,y:spot.yaw,art:art.id});
 ink(s,T,nextArt(s));
}
const triple=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
export function valid(e){
 return e?.t==='e'&&e.k==='reno'&&(e.art===undefined||catalog.has(e.art))&&
  triple(e.p)&&triple(e.d)&&Math.abs(Math.hypot(...e.d)-1)<.01&&Number.isFinite(e.y)&&
  Number.isInteger(e.i)&&e.i>=-1&&e.i<256&&Number.isFinite(e.w)&&e.w>=.95&&e.w<=maxWidth;
}
export function receive(g,e,peer,T){
 if(!valid(e)||!peer?.gotState||!peer.standing||peer.foe.wanted!=='rene'||peer.inCar||
   g.reno?.remote.has(peer)||e.i>=0&&!g.bars?.list[e.i])return;
 const point=new T.Vector3().fromArray(e.p);
 if(point.distanceTo(peer.target)>reach+1.8)return;
 const art=e.art===undefined?signature:catalog.get(e.art);
 const job=paint(g,T,{point,n:new T.Vector3().fromArray(e.d).normalize(),yaw:e.y,w:e.w},e.i,art);
 g.reno.remote.set(peer,job);
 if(e.i===g.inside&&point.distanceTo(g.player.pos)<6)hiss(g.sound);
}
function reveal(job,f){
 const {mesh,point,n,right,w,h,up,target}=job;
 const uv=mesh.geometry.attributes.uv;
 uv.setX(1,f);uv.setX(3,f);uv.needsUpdate=true;
 mesh.scale.set(w*f,h,1);
 mesh.position.copy(point).addScaledVector(n,.012).addScaledVector(right,(f-1)*w*.5);
 mesh.visible=f>0;
 target.copy(mesh.position).addScaledVector(right,f*w*.5).addScaledVector(up,h*.2*Math.sin(f*13*Math.PI));
}
function mist(s,T,start,end,f,art){
 if(!s.cloud){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(60*3),3));
  s.cloud=new T.Points(geo,new T.PointsMaterial({color:0xe9ded2,size:.035,transparent:true,
   opacity:.33,depthWrite:false,sizeAttenuation:true}));
  s.cloud.frustumCulled=false;s.root.add(s.cloud);
 }
 const cloud=s.cloud,pos=cloud.geometry.attributes.position;
 cloud.visible=true;cloud.material.color.setHex(art.color??(f>.89?0xff3554:0xd9d3ca));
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
 for(const material of s.materials.values()){material.map.dispose();material.dispose()}
 s.materials.clear();s.root.removeFromParent();g.reno=null;
}
export function update(g,dt,T,ik,arm){
 if(!g.reno&&g.inv?.selected!=='spray')return;
 const equip=canPaint(g);
 if(!g.reno&&!equip)return;
 const s=g.reno??createState(g,T);
 if(equip&&!s.equipped)ink(s,T,nextArt(s));
 // A tap immediately after equipping can beat the first download. Never
 // lock movement for a download or fire a delayed shot after moving on.
 const p=s.pending;
 if(p){
  p.time+=dt;
  if(!equip||p.inside!==g.inside||p.pos.distanceTo(g.player.pos)>.25||
     Math.abs(p.yaw-g.cam.yaw)>.14||Math.abs(p.pitch-g.cam.pitch)>.14)s.pending=null;
  else if(p.material.visible||p.material.userData.failed){s.pending=null;use(g,T)}
  else if(p.time>3){s.pending=null;g.ui.toast('Spraydose · Motiv lädt noch.')}
 }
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
   if(nozzle&&f>0&&f<1&&local)mist(s,T,nozzle,b.target,f,b.art);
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

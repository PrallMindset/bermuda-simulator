// Local solar clock, optionally fixed by ?hour= or accelerated by ?cycle=minutes.
const clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x))
const params=new URLSearchParams(location.search)
const period=Number(params.get('cycle')), manual=params.has('hour')?Number(params.get('hour')):NaN
const zone=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
let stamp=-1,start=0
function hour(g){
 const now=Date.now(),m=Math.floor(now/60000)
 if(stamp<0||(!period&&m!==stamp)){
   stamp=m
   const [h,min]=zone.format(now).split(':').map(Number)
   start=Number.isFinite(manual)?manual:h+min/60
 }
 return ((start+(period>0?g.clock/(Math.max(1,period)*60)*24:Number.isFinite(manual)?0:(now%60000)/3600000))%24+24)%24
}
export function time(g){
 const n=Math.floor(60*hour(g))
 return [Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':')
}
export const night={value:0},slots={value:null}
function rig(g,T){
 const lights=new T.Group(),posts=[]
 // Wall-mounted fittings leave the pavement and the taxi door clear.
 for(const {meta:b,outside} of g.bars?.list||[]){
  if(!b?.door||b.noDoor||!Number.isFinite(b.facing))continue
  const dx=Math.cos(b.facing),dz=Math.sin(b.facing)
  for(const s of [-1,1]){
   const x=b.door[0]+s*2.35*dx+.62*dz,z=b.door[1]-s*2.35*dz+.62*dx
   posts.push(new T.Vector3(x,(outside?.y??.15)+3.18,z))
  }
 }
 for(const [x,z] of [[7.4,-6.58],[14,-6.58],[20,-6.58],[6.58,-10],[6.58,-15],[13,6.52],[19,6.52],[25,6.52],[-5.7,-8],[-5.7,5]])posts.push(new T.Vector3(1600+x,3.28,1600+z))
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96
 const c=canvas.getContext('2d'),f=c.createRadialGradient(48,48,0,48,48,48)
 for(const [a,b] of [[0,1],[.12,.54],[.38,.16],[1,0]])f.addColorStop(a,'rgba(255,255,255,'+b+')')
 c.fillStyle=f;c.fillRect(0,0,96,96)
 const map=new T.CanvasTexture(canvas),bulb=new T.MeshBasicMaterial({color:0xffdd94})
 const globes=new T.InstancedMesh(new T.SphereGeometry(.119,10,7),bulb,posts.length)
 const caps=new T.InstancedMesh(new T.CylinderGeometry(.085,.15,.11,10),new T.MeshStandardMaterial({color:0x362a23}),posts.length)
 const matrix=new T.Matrix4()
 posts.forEach((v,i)=>{globes.setMatrixAt(i,matrix.makeTranslation(v.x,v.y,v.z));caps.setMatrixAt(i,matrix.makeTranslation(v.x,v.y+.105,v.z))})
 lights.add(globes,caps)
 const glow=new T.SpriteMaterial({map,color:0xff9440,depthWrite:false,blending:T.AdditiveBlending})
 const pool=new T.MeshBasicMaterial({map,color:0xff9f50,depthWrite:false,transparent:true,blending:T.AdditiveBlending})
 const plane=new T.PlaneGeometry(5.9,5.9)
 const positions=slots.value??=Array.from({length:4},()=>new T.Vector3(0,-100,0))
 const bulbs=positions.map((pos,i)=>{
  const halo=new T.Sprite(glow),circle=new T.Mesh(plane,pool)
  circle.rotation.x=-Math.PI/2;halo.scale.setScalar(1.7)
  const lamp=i<2?new T.PointLight(0xffad5c,0,7.8,1.8):null
  lights.add(halo,circle);if(lamp)g.scene.add(lamp)
  return {halo,circle,lamp,pos}
 })
 g.scene.add(lights)
 // Reuse the two closest lights on the wet road of the Bravoville district.
 const road=g.bravoBlock?.children.find(m=>m.isInstancedMesh&&m.material?.color?.getHex()===0x53535a)
 if(road){
  const wet={value:0}
  g.roadWet=wet
  road.material.onBeforeCompile=shader=>{
   shader.uniforms.streetWet=wet
   shader.fragmentShader='uniform float streetWet;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.24,streetWet); diffuseColor.rgb*=1.0-.4*streetWet;')
  }
  road.material.needsUpdate=true
 }
 const colors=[0xffd0a2,0xff8844,0x829dda,0x91aff1,0x76505e,0x151d42,0x435580,0xffac73,0x835581,0xffdfa9,0x6276ad,0xffbe80].map(h=>new T.Color(h))
 g.sun.light.shadow.normalBias=.032
 return {lights,posts,bulbs,glow,pool,colors,base:g.sun.offset.clone(),last:-5,lit:0}
}
export function light(g,T,room,dt){
 const r=g.schLight??=rig(g,T),{colors:c,bulbs,posts}=r,u=g.sky.uniforms
 const active=g.opts.level==='world'&&g.streetLook&&g.mode!=='title'
 const outside=active&&g.inside<0&&!room
 const phase=(hour(g)-6)*Math.PI/12,alt=Math.sin(phase)
 const dark=outside?1-smooth((alt+.24)/.42):0
 const dusk=outside?1-smooth(Math.abs(alt-.10)/.38):0
 const cloud=g.weatherFx.grey
 night.value=dark
 if(g.roadWet)g.roadWet.value=outside?g.weatherFx.rainAmt:0
 const {light:s,ambient:a,offset}=g.sun
 if(outside){
  offset.set(-Math.cos(phase)*80,26+70*Math.abs(alt),34)
  u.uZenith.value.setHex(0x407ac6).lerp(c[8],dusk*.59).lerp(c[5],dark)
  u.uHorizon.value.setHex(0xffe6c6).lerp(c[7],dusk).lerp(c[6],dark)
  u.uSunVis.value*=1-dark
  s.color.lerp(c[1],dusk*.72).lerp(c[2],dark)
  a.color.lerp(c[0],dusk*.36).lerp(c[3],dark)
  a.groundColor.lerp(c[4],dark)
  s.intensity*=1-.68*dark-.16*dusk
  a.intensity*=1-.46*dark
  g.scene.fog.color.lerp(u.uHorizon.value,1-.75*cloud*(1-dark))
  g.scene.fog.far*=1-.29*dark
 }else{
  offset.copy(r.base)
  if(g.sky.street){u.uZenith.value.setHex(0x3575bd);u.uHorizon.value.setHex(0xffe1c0)}
  if(active){a.color.lerp(c[9],.33);a.groundColor.lerp(c[11],.28)}
 }
 u.uSun.value.copy(offset).normalize()
 s.position.copy(s.target.position).add(offset)
 const strength=outside?smooth(dark+.43*dusk+.2*cloud):0
 r.lights.visible=strength>.001
 r.glow.opacity=.84*strength;r.pool.opacity=.26*strength
 if(g.clock-r.last>.25||r.last>g.clock||r.lit!==outside||r.interior!==(active&&!outside)){
  r.last=g.clock;r.lit=outside;r.interior=active&&!outside
  const eye=g.cam.camera.position
  posts.forEach(p=>p.d=p.distanceToSquared(eye))
  posts.sort((p,q)=>p.d-q.d)
  for(let i=0;i<4;i++){
   const h=bulbs[i],v=posts[i]
   h.pos.copy(v);h.halo.position.copy(v);h.circle.position.set(v.x,v.x>1500?.135:.165,v.z)
   if(h.lamp)h.lamp.position.copy(v)
  }
 }
 for(const h of bulbs)if(h.lamp){
   h.lamp.intensity=10.6*strength*(1-smooth((h.pos.distanceTo(g.cam.camera.position)-14)/14))
   if(active&&!outside&&h===bulbs[0]){
    const p=g.player.pos
    h.lamp.position.set(p.x+.65,p.y+1.55,p.z+.62)
    h.lamp.intensity=1.65+.08*Math.sin(g.clock*2.3)
    r.last=g.clock
   }
 }
}
const states=new WeakMap()
export function reset(a){
 const s=states.get(a)
 if(!s)return
 for(let i=s.used-1;i>=0;i--)s.bones[i].quaternion.copy(s.quats[i])
 s.used=0
}
export function body(a,r,src,dt){
 const greet=a.salute||0;a.salute=Math.max(0,greet-dt)
 if(!r.hips||a.gone||a.skate.on||a.cueGrip||a.oneShot||a.armed||a.down||a.prone>.01||a.hugT>0||a.throwT>=0||a.callTime>=0||a.drinkT>0||a.smokeLeft>0||a.usingMina||a.carry||r.ape){states.delete(a);return}
 let s=states.get(a)
 if(!s||s.model!==r.model){
   const bone=n=>r.model.getObjectByName(n)
   s={model:r.model,spine:bone('Spine1')||bone('Spine'),head:r.head,arms:['LeftArm','RightArm'].map(bone),speed:0,turn:0,angle:src.facing,lean:0,quats:[],bones:[],used:0}
   states.set(a,s)
 }
 function add(b,x,y=0,z=0){
  if(!b)return
  const i=s.used++;s.bones[i]=b
  if(!s.quats[i])s.quats[i]=b.quaternion.clone()
  else s.quats[i].copy(b.quaternion)
  b.rotateX(x);b.rotateY(y);b.rotateZ(z)
 }
 if(!Number.isFinite(src.facing))return
 const step=Math.min(.09,Math.max(.001,dt)),lerp=1-Math.exp(-11*step)
 const angle=src.facing-s.angle,speed=Number.isFinite(src.speed)?src.speed:0
 s.angle=src.facing
 s.turn+=(Math.tanh(Math.atan2(Math.sin(angle),Math.cos(angle))/(step*4))-s.turn)*lerp
 s.speed+=(speed-s.speed)*lerp
 s.lean+=(Math.tanh((speed-s.speed)*.72)-s.lean)*lerp
 if(a.knock?.active)return
 if(greet>0&&a.sitW===0&&a.baseName==='idle'){
  const t=1-greet,w=Math.sin(Math.PI*t)**2
  add(s.head,.14*Math.sin(2*Math.PI*t)*w,.09*w,-.05*w)
  add(s.spine,.105*w)
  return
 }
 if(a.sitW>0){
   const bend=Math.sin(Math.PI*a.sitW)
   add(s.spine,bend*(a.sitting?.25:.35))
   add(s.head,-.15*bend)
 }else if(['walk','run','idle'].includes(a.baseName)&&!a.knock?.active){
   const weight=clamp(s.speed/2)
   add(s.spine,.115*s.lean,.095*s.turn,-.12*s.turn*weight)
   add(s.head,-.072*s.lean,.16*s.turn,.06*s.turn*weight)
 }
}

// Analytic damped impact, sampled by the game's shared knockdown clock.
// Rest and recovery have zero displacement. No simulation tick dependency.
export function impact(k){
 if(k.phase!=='down'||k.rose)return 0
 const t=k.t-k.o.fall
 return Math.sin(t*23)*Math.exp(-t*9)*(k.kick?1:.72)*(1-smooth(t/k.o.down))
}

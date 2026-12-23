import * as Eject from './grande-eject.js?v=f31c55df2e84';
import * as Talk from './person-talk.js?v=b774098e2cef';
import {buildCentro,updateCentro} from './bravo-centro.js?v=61ca48434b27';
import {dressCentro} from './centro-suit.js?v=a35a60ab0351';
import * as Reno from './reno-spray.js?v=d5d783e4f14d';
import * as Cab from './cab-passenger.js?v=aed9d7612c73';
export {Eject,Talk,Reno,Cab};
// A separate street block in the same physics world. North is -Z.
const X=1600,Z=1600,pi=Math.PI;
const centroX=X+16.25,centroZ=Z+9.35;
const centroMiddle={x:centroX+14.5/2,z:centroZ+7.7/2};
const inDistrict=peer=>!peer.feet||here(peer.feet);
export const here=p=>Math.abs(p.x-X)<120&&Math.abs(p.z-Z)<120;
const stop={x:X-2,z:Z,dx:0,dz:-1,travel:28};
export function rank(p){
  // Approach on the other lane if someone is standing right on the rank.
  return Math.abs(p.x-stop.x)<1.5 ? {...stop,x:X+2}:stop;
}
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
// First masonry pier to the right of Grande's street entrance.
const atm={id:'bravo-grande-atm',name:'Bravoville · Bravo Grande',pos:[X+9.95,Z-6.89],facing:0};
export function addAtm(g,Terminals,model){
  // The pavement is created on the first taxi trip, after the city loads.
  const unit=new Terminals([atm],()=>.12,(...args)=>g.physics.addBox(...args));
  unit.setModel(model);
  g.atms.list.push(...unit.list);
  g.atms.group.add(unit.group);
}
export function atmFront(x,z){
  return z>=atm.pos[1]+.35&&Math.abs(x-atm.pos[0])<.98;
}
// The roads continue through the haze. Only their playable portions need physics.
function fields(g,T,root){
  let seed=7823;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const {sin,cos,abs,min,max}=Math;
  const edge=(x,z)=>x<0?-x:min(x,abs(z));
  const grade=-.045;
  function rise(x,z){
    const t=min(1,max(0,(max(abs(x),abs(z))-50)/64));
    const s=min(1,max(0,(edge(x,z)-8)/38));
    return grade+t*t*(3-2*t)*s*s*(3-2*s)*
      (8+4.4*sin(x*.049+z*.035)+2.6*cos(z*.083-x*.024)+1.2*sin(x*.113+z*.07));
  }
  // Seamless, mipmapped grass grain with a short streak in each blade's direction.
  const n=256,pixels=new Uint8Array(4*n*n);
  for(let i=0;i<n*n;i++){
    const v=155+rand()*99;
    pixels.set([v,v,v*.95,255],i*4);
  }
  for(let i=0;i<n*n;i+=2){
    const j=4*((i+n+(rand()>.5?0:1))%(n*n));
    pixels[j]=pixels[j+1]=pixels[j+2]=pixels[4*i];
  }
  const grass=new T.DataTexture(pixels,n,n);
  grass.wrapS=grass.wrapT=T.RepeatWrapping;
  grass.magFilter=T.LinearFilter;grass.minFilter=T.LinearMipmapLinearFilter;
  grass.generateMipmaps=true;grass.anisotropy=4;grass.needsUpdate=true;
  // Dense at the verge, broad facets in the distance; the inner 100 m stay flat.
  const coord=i=>Math.sign(i)*(2*abs(i)+2*max(0,abs(i)-26)+6*max(0,abs(i)-40));
  const land=new T.PlaneGeometry(112,112,112,112).rotateX(-Math.PI/2);
  const {position,uv}=land.attributes,colors=new Float32Array(position.count*3);
  const shade=new T.Color(),lime=new T.Color(0xafc757),green=new T.Color(0x519048);
  for(let i=0;i<position.count;i++){
    const x=coord(position.getX(i)),z=coord(Math.round(position.getZ(i)));
    const patch=.5+.24*sin(.19*x+.046*z)+.15*cos(.28*z-.083*x)+.09*sin(.32*x+.48*z);
    shade.copy(green).lerp(lime,patch).multiplyScalar(.91+.17*rand());
    shade.toArray(colors,3*i);
    position.setXYZ(i,x,rise(x,z),z);uv.setXY(i,x/9,z/9);
  }
  land.setAttribute('color',new T.BufferAttribute(colors,3));land.computeVertexNormals();
  const lawn=new T.Mesh(land,new T.MeshLambertMaterial({vertexColors:true,map:grass}));
  lawn.name='Bravoville · Wiesen';lawn.receiveShadow=true;root.add(lawn);

  const places=[],tmp=new T.Object3D();
  function add(x,y,z,w,h,d,c){
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.y=rand()*6.28;tmp.updateMatrix();
    places.push([tmp.matrix.clone(),new T.Color(c)]);
  }
  function batch(geometry,material){
    const mesh=new T.InstancedMesh(geometry,material,places.length);
    places.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
    root.add(mesh);places.length=0;
  }
  // Low tufts and scattered blooms, clear of the pavement and entrances.
  const blades=new T.BufferGeometry();
  blades.setAttribute('position',new T.Float32BufferAttribute([
    -.45,0,0, .04,0,0, -.62,.86,0, 0,0,-.18, 0,0,.26, 0,1,.05,
    .08,0,.04, .5,0,.04, .58,.75,.04
  ],3));
  blades.computeVertexNormals();
  const tuft=[0x639f3e,0x83a837,0x9dba4f,0x4e8a3d,0xc0c866];
  const flowers=[];
  for(let i=0;i<(g.mobile?460:850);i++){
    const side=i%3,x=side===0?-8-rand()*12:7.7+rand()*33;
    const z=side===0?rand()*80-40:(side===1?1:-1)*((x<33.3?19.2:8)+rand()*17);
    for(let j=0;j<5;j++){
      const u=x+rand()*3-1.5,v=z+rand()*3-1.5,h=.08+rand()*.16;
      add(u,grade,v,h,h,h,tuft[Math.floor(rand()*tuft.length)]);
      if(rand()<.045)flowers.push([u,grade+h,v,.035,.023,.035,rand()<.6?0xffdc55:0xfffaeb]);
    }
  }
  batch(blades,new T.MeshLambertMaterial({side:T.DoubleSide}));
  for(const bloom of flowers)add(...bloom);
  // Distant irregular copses, leaving broad stretches of open horizon.
  for(let i=0;i<22;i++){
    const a=6.28*(i+rand())/22,r=70+rand()*82;
    for(let j=0;j<6;j++){
      const x=cos(a)*r+rand()*19-9,z=sin(a)*r+rand()*13-6;
      if(edge(x,z)<13)continue;
      const y=rise(x,z),h=3+rand()*7,w=h*(.12+rand()*.22);
      add(x,y+.13*h,z,.024*h,.52*h,.024*h,0x55482c);
      add(x,y+.62*h,z,w,.43*h,w,rand()<.5?0x497638:0x37603b);
      add(x+.46*w,y+.49*h,z-.4*w,.77*w,.26*h,.85*w,0x648735);
    }
  }
  batch(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial());
}

// The town sign uses the original artwork on a bevelled, double-sided plate.
// UVs stop at the gold rim, so the studio background never enters the scene.
const signX=-6.55,signY=2.49,signW=6.7,signH=signW*683/1742;
function welcome(T,root){
  const mount=new T.Group();
  mount.name='Welcome to Bravoville';mount.position.set(signX,signY,0);mount.rotation.y=pi/2;
  root.add(mount);
  const a=signW/2,b=signH/2,r=.31;
  const outline=new T.Shape();
  outline.moveTo(-a+r,-b);outline.lineTo(a-r,-b);outline.absarc(a-r,-b+r,r,-pi/2,0);
  outline.lineTo(a,b-r);outline.absarc(a-r,b-r,r,0,pi/2);
  outline.lineTo(-a+r,b);outline.absarc(-a+r,b-r,r,pi/2,pi);
  outline.lineTo(-a,-b+r);outline.absarc(-a+r,-b+r,r,pi,pi*1.5);
  const body=new T.ExtrudeGeometry(outline,{depth:.086,bevelSegments:3,bevelSize:.014,bevelThickness:.014,curveSegments:6});
  const backing=new T.Mesh(body,new T.MeshStandardMaterial({color:0xb78332,metalness:.25,roughness:.36}));
  backing.position.z=-.043;backing.castShadow=true;mount.add(backing);
  const face=new T.ShapeGeometry(outline,12);
  const {uv,position}=face.attributes;
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,(17+(position.getX(i)/signW+.5)*1740)/1774,1-(51+(.5-position.getY(i)/signH)*680)/887);
  }
  const canvas=document.createElement('canvas');canvas.width=1774;canvas.height=887;
  const ctx=canvas.getContext('2d');
  // A legible face even on a slow connection during the very first journey.
  ctx.fillStyle='#edbf67';ctx.fillRect(0,0,1774,887);ctx.fillStyle='#191712';ctx.textAlign='center';
  ctx.font='italic 158px Georgia, serif';ctx.fillText('Welcome to',887,285);
  ctx.font='bold 246px Georgia, serif';ctx.fillText('BRAVOVILLE',887,572,1610);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const img=new Image();
  img.onload=()=>{ctx.drawImage(img,0,0,1774,887);map.needsUpdate=true};
  img.src=new URL('./textures/bravoville-gold.jpg',import.meta.url).href;
  const front=new T.Mesh(face,new T.MeshBasicMaterial({map,toneMapped:false}));
  front.position.z=.06;mount.add(front);
  const silver=new T.MeshStandardMaterial({color:0xe4e9ef,roughness:.28,metalness:.28});
  for(const x of [-2.2,2.2]){
    const pole=new T.Mesh(new T.CylinderGeometry(.094,.094,signY+.24,20),silver);
    pole.position.set(x,-signY/2,-.12);pole.castShadow=true;mount.add(pole);
    const foot=new T.Mesh(new T.CylinderGeometry(.16,.18,.18,16),silver);
    foot.position.set(x,.04-signY,-.12);mount.add(foot);
  }
}
function district(g,T){
  if(g.bravoBlock)return;
  const root=new T.Group(),cube=new T.BoxGeometry(),batches=new Map();
  root.name='Bravoville';root.position.set(X,0,Z);
  function box(x,y,z,w,h,d,color,solid=false){
    if(solid)g.physics.addBox(X+x,y,Z+z,w/2,h/2,d/2);
    if(!color)return;
    if(!batches.has(color))batches.set(color,[]);
    batches.get(color).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
  }
  const curb=0xb9b2a1,white=0xf5ebce,ink=0x293345,red=0x994934;
  fields(g,T,root);
  // A through road running north-south and one street heading east.
  // The distant roads are scenery. The invisible boundaries follow the paving.
  box(17,-.55,0,50,1.1,60,null,true);
  box(0,-.08,0,8,.16,520,0x53535a);
  box(132,-.08,0,256,.16,8,0x53535a);
  box(-5.1,.06,0,2.2,.12,56,curb,true);
  for(const s of [-1,1]){
    box(5.5,.06,s*16,3,.12,24,curb,true);
    box(19,.06,s*10.75,24,.12,13.5,curb,true);
    box(36,.06,s*5.5,10,.12,3,curb,true);
    box(-4.08,.115,s*14,.16,.025,28,white);
    box(4.08,.115,s*16,.16,.025,24,white);
    box(22.5,.115,s*4.08,37,.025,.16,white);
    for(let i=0;i<78;i++)box(0,.006,s*(6.5+i*3.2),.115,.012,1.35,white);
    for(let i=0;i<6;i++)box(5.5,.007,s*(.57+i*.56),2,.014,.27,white);
    box(-3.76,.006,s*65,.09,.012,130,white);
    box(3.76,.006,s*67,.09,.012,126,white);
    box(67,.006,s*3.76,126,.012,.09,white);
    // Roadside guide posts recede into the distance without cutting the horizon.
    for(let i=0;i<9;i++)for(const j of [-1,1]){
      const u=28.6+10*i;
      for(const [x,z] of [[4.56*j,u*s],...(s>0?[[u+13,4.56*j]]:[])]){
        box(x,.39,z,.14,.88,.14,white);
        box(x,.65,z,.15,.18,.15,ink);
        box(x,.67,z,.155,.07,.155,0xf6bb51);
      }
    }
    box(.4,31,s*28.5,15,68,1,null,true);
    box(7.5,31,s*23,1,68,12,null,true);
    box(19,31,s*17.65,24,68,1,null,true);
    box(31.3,31,s*12.3,1,68,10.6,null,true);
    box(36.5,31,s*7.5,10.6,68,1,null,true);
  }
  box(-6.7,31,0,1,68,58,null,true);
  box(41.5,31,0,1,68,16,null,true);
  for(let i=0;i<74;i++)box(9+i*3.2,.006,0,1.35,.012,.115,white);
  // The opposite corner is one residential building with a recessed central door.
  function house(left,w,dir,floors,plaster,shutter){
    const h=3.7+floors*3.1,mid=left+w/2;
    const front=(u,y,v,a,b,c,col)=>box(left+u,y,dir*(7-v),a,b,c,col);
    const end=(u,y,v,a,b,c,col)=>box(left-v,y,dir*(7+u),c,b,a,col);
    box(mid,h/2,dir*12,w,h,10,plaster,true);
    box(mid,h+.12,dir*12,w+.35,.24,10.38,ink);
    box(mid,h+.38,dir*12,w,.32,10,red);
    for(let i=1.5;i<w;i+=8)box(left+i,h+1,dir*14,.74,1.14,.86,0xb38972);
    for(const face of [front,end]){
      if(face===end&&left!==7)continue;
      const span=face===end?10:w;
      face(span/2,.38,.07,span,.76,.14,0xa69d8c);
      face(span/2,3.54,.12,span,.26,.26,white);
      face(span/2,h-.27,.1,span,.28,.22,white);
      const n=Math.round(span/3.3);
      for(let i=0;i<n;i++){
        const u=(i+.5)*span/n;
        for(let j=0;j<=floors;j++){
          const y=1.91+j*3.1;
          if(!j&&face===front&&i===Math.floor(n/2)){
            face(u,1.54,.09,2.24,2.92,.17,white);
            face(u,1.48,.2,1.87,2.76,.1,0x503b30);
            for(const q of [-1,1]){
              face(u+q*.45,1.96,.26,.71,1.32,.06,0x303f46);
              face(u+q*.13,1.2,.3,.04,.32,.05,0xf6cb78);
            }
            face(u,3.05,.47,2.5,.12,1.01,shutter);
            continue;
          }
          face(u,y,.06,1.58,2.14,.15,white);
          face(u,y,.15,1.32,1.9,.05,(i+2*j)%7===3?0xe7bd7d:0x415968);
          face(u,y,.195,.065,1.9,.05,white);
          face(u,y+.32,.195,1.32,.075,.05,white);
          face(u,y-1.08,.16,1.8,.12,.34,white);
          for(const q of [-1,1])face(u+q*1.04,y,.085,.45,2.02,.12,shutter);
          if(j&&face===front&&i%3===1){
            face(u,y-1.14,.48,2.74,.16,1.06,white);
            face(u,y-.22,.97,2.7,.065,.06,ink);
            for(let k=-5;k<=5;k++)face(u+k*.26,y-.65,.97,.04,.88,.04,ink);
            for(const q of [-1,1])face(u+q*1.3,y-.22,.5,.055,.065,.93,ink);
          }
        }
      }
    }
  }
  house(7,9.25,1,3,0xe5bc89,0x466358);
  house(25,6,-1,4,0xcac1ab,0x6a4843);
  for(const z of [-5,5])for(const x of (z>0?[14,26,30]:[14,23,30])){
    box(x,1.85,z,.13,3.7,.13,ink,true);
    box(x,3.87,z,.48,.5,.48,0xffdb94);
    box(x,4.2,z,.68,.16,.68,ink);
  }
  welcome(T,root);
  grande(g,T,root);
  g.centro=buildCentro(g,T,root);
  for(const [color,list] of batches){
    const mesh=new T.InstancedMesh(cube,new T.MeshStandardMaterial({color}),list.length);
    list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.receiveShadow=true;root.add(mesh);
  }
  g.scene.add(root);g.bravoBlock=root;
}
// Weather is generated around the camera, including whenever a door is open.
// Keep the full set of particles for simulation, but put the covered ones
// beyond the current draw range. The street stays wet even from indoors.
export function shelter(g){
  if(!g.bravoBlock?.visible)return;
  const fx=g.weatherFx;
  if(fx.rain.visible)outsideRoof(fx.rain.geometry,fx.rainPos,2);
  if(fx.snow.visible)outsideRoof(fx.snow.geometry,fx.snowPos,1);
}
function outsideRoof(geometry,points,vertices){
  const stride=vertices*3;
  let end=geometry.drawRange.count*3;
  for(let i=0;i<end;){
    const x=points[i]-X,z=points[i+2]-Z;
    // Allow for slanted rain (the upper end can be 27.5 cm upwind).
    const drift=vertices===2?.28:0;
    if((x>=6.96&&x<=25.04+drift&&z>=-17.04&&z<=-6.96&&points[i+1]<17.72)||
       (x>=16.21&&x<=30.79+drift&&z>=9.31&&z<=17.09&&points[i+1]<4.8)){
      end-=stride;
      for(let j=0;j<stride;j++){
        const a=points[i+j];points[i+j]=points[end+j];points[end+j]=a;
      }
    }else i+=stride;
  }
  geometry.setDrawRange(0,end/3);
}

// A knockout must preserve the return address. Use the normal revive/cleanup
// path with a local spawn, leaving new games and the menu at the Fox Bar.
export function respawn(g){
  if(!here(g.player.pos))return g.placeAtSpawn();
  const spawn=g.spawn,home=g.cabHome;
  g.spawn={x:X+5.52,y:.14,z:Z-5.3,facing:pi*.75};
  try{g.placeAtSpawn()}finally{g.spawn=spawn;g.cabHome=home}
}
export function localDrop(p){
  return [X+1,0,Z+(p.z>=Z?-12:12)];
}

export function map(g){
  const away=here(g.player.pos);
  document.body.classList.toggle('cab-away',away);
  return away;
}

export function menu(g,T,findStop){
  const bar=document.getElementById('cab-routes');bar.replaceChildren();
  const away=here(g.player.pos);
  g.destIndex=-1;
  function option(label,target){
    const button=document.createElement('button');
    button.textContent='↗ '+label;
    button.onclick=()=>{
      if(!g.taxiOpen||g.cabTrip)return;
      const end=target();
      if(!end)return g.ui.toast('Ziel gerade belegt');
      if(!away&&end===stop)g.cabHome=g.dispatch.target;
      start(g,T,end,label);
    };
    bar.append(button);
  }
  if(!away)option('Bravoville',()=>stop);
  if(away&&g.cabHome)option('Zurück zum Einstieg',()=>g.cabHome);
  option('Fox Bar',()=>findStop(g.spawn.x,g.spawn.z,(...p)=>g.taxi.clear(...p)));
  bar.setAttribute?.('title','↑ Fahrziele · ↓ Einkauf · ← → wählen · E / Y fahren');
}
export function shop(g){
  if(g.destIndex>=0){
    document.getElementById('cab-routes').children[g.destIndex]?.classList.remove('sel');
    g.destIndex=-1;
  }
}
export function key(g,k){
  if(g.cabTrip)return true;
  const up=['PadUp','PadDpadUp','ArrowUp','KeyW'].includes(k);
  if(!up&&g.destIndex<0)return false;
  const routes=document.getElementById('cab-routes').children;
  if(['PadDown','PadDpadDown','ArrowDown','KeyS'].includes(k)){
    shop(g);g.showTaxi();return true;
  }
  if(['Enter','PadY','KeyE'].includes(k)){routes[g.destIndex].onclick();return true}
  if(['Escape','PadB','KeyQ'].includes(k))return false;
  const delta=['PadRight','ArrowRight','KeyD'].includes(k)?1:['PadLeft','ArrowLeft','KeyA'].includes(k)?-1:0;
  g.destIndex=up?0:(g.destIndex+delta+routes.length)%routes.length;
  for(let i=0;i<routes.length;i++)routes[i].classList.toggle('sel',i===g.destIndex);
  document.querySelector('#taxi-items .sel')?.classList.remove('sel');
  return true;
}
function start(g,T,end,label){
  district(g,T);
  const title=document.createElement('div');title.id='cab-title';title.textContent=end===stop?'':label;
  title.style.opacity='0';document.body.append(title);
  const from=g.dispatch.target,side=end===stop?-1:1;
  const elapsed=-2.95-(end===stop?revealSeconds:0);
  g.cabTrip={time:0,T,from,end,side,title,elapsed,out:new T.Vector3(),arrived:false,
    stop:new T.Vector3(end.x,0,end.z)};
  g.cabDoor=Cab.door(T,g.taxi,side,elapsed);
  g.ui.showTaxi(null);g.taxiSpot=-1;g.input.holdA();
  if(!g.opts.test&&!g.mobile)g.lockPointer();
}
function point(out,p,lateral,y,forward){
  return out.set(p.x+p.dz*lateral+p.dx*forward,y,p.z-p.dx*lateral+p.dz*forward);
}
function arrive(g,k){
  k.arrived=true;
  const p=k.end;
  point(k.out,p,k.side*1.65,.06,-.55);
  g.player.freeFly=false;
  g.player.teleport(k.out.x,k.out.y,k.out.z);
  g.player.facing=Math.atan2(p.dx,p.dz)+k.side*pi/2;
  g.cam.yaw=g.player.facing+pi;g.cam.pitch=.18;
}
// The inbound ride has an extra establishing shot. Share the same door,
// sound and passenger clock with all other rides once the taxi brakes.
const revealSeconds=2.75;
const doorTime=k=>k.time-(k.end===stop?revealSeconds:0);
function welcomeCamera(g,k,dist,width){
  const {pos,look}=g.cam.fixed,cam=g.cam.camera;
  const pan=ease((k.time-2.57)/3.13),focus=ease((k.time-3.28)/2.42);
  const dolly=ease((k.time-1.54)/1.8);
  const halfWidth=Math.tan((cam.fov||60)*pi/360)*(cam.aspect||1);
  const distance=Math.max(3.88,signW*.60/halfWidth)+.38*dolly;
  // From the sign into a broadside view. Stay behind the B pillar so that
  // the opening door never wipes across the passenger.
  pos.set(X+signX+distance+(width-2-signX-distance)*pan,2.18+.16*dolly-.82*pan,Z-.48+.43*dolly+.98*pan);
  look.set(X+signX+(-1.45-signX)*focus,signY-.12-1.36*focus,Z+.75*focus+Math.min(dist,2)*pan*(1-focus));
}
function rideCamera(g,k,t,p,dist,depart){
  const fixed=g.cam.fixed;
  const aspect=g.cam.camera.aspect||1;
  const width=4.18+Math.max(0,1.15/aspect-1)*1.5;
  if(!k.arrived){
    // Tracking shot through the rear window, with the driver still in frame.
    const u=ease(k.time/1.55);
    point(fixed.pos,p,k.side*(1.97+.39*u),1.25+.11*u,dist+.22-.83*u);
    point(fixed.look,p,k.side*.34,1.104,dist-.57+.07*u);
  }else if(k.end===stop&&t<0){
    welcomeCamera(g,k,-dist,width);
  }else if(t<0){
    const u=ease((t+1.4)/1.4);
    point(fixed.pos,p,k.side*(2.54+(width-2.54)*u),1.27+.25*u,dist+.55-1.48*u);
    point(fixed.look,p,k.side*.55,1.09-.08*u,dist-.75);
  }else{
    const track=ease(t/1.87),wide=ease((t-1.94)/1.87);
    point(fixed.pos,p,k.side*(width-.48*track+.38*wide),1.52-.41*track+.39*wide,-.93-1.38*track+.78*wide);
    point(fixed.look,p,k.side*(.55+.81*track+.25*wide),1.01-.18*ease(t/.86)+.21*ease((t-.86)/.94),-.75-.23*track+.43*wide+.42*depart*(1-depart));
  }
}
export function tick(g,dt){
  const k=g.cabTrip;
  k.time+=dt;
  const t=k.elapsed=doorTime(k)-2.95,inbound=k.end===stop;
  if(k.time>=1.55&&!k.arrived)arrive(g,k);
  const p=k.arrived?k.end:k.from,a=Math.atan2(p.dx,p.dz);
  const braking=inbound?1.4+revealSeconds:1.4;
  const travel=inbound?25:Math.min(11,p.path?.[0]?.travel??p.travel);
  const approach=clamp(-t/braking),run=Cab.end-Cab.depart,depart=clamp((t-Cab.depart)/run);
  const dist=k.arrived?-travel*approach**2+10*depart**2:3.1*k.time*k.time;
  const speed=k.arrived?2*travel/braking*approach+20/run*depart:6.2*k.time;
  g.taxi.place(p.x+p.dx*dist,p.z+p.dz*dist,a,speed);
  rideCamera(g,k,t,p,dist,depart);
  k.title.style.opacity=String(ease((k.time-1.04)/.4)-ease((k.time-1.64)/.36));
  for(const [at,sample,gain] of [[.07,'carDoor',.52],[1.13,'land',.21],[1.58,'land',.15],[Cab.latch,'carDoor',.94]]){
    if(t>=at&&t-dt<at)g.sound.play(sample,gain);
  }
  g.cabDoor=Cab.door(k.T,g.taxi,k.side,t);
  if(t>=Cab.end)finish(g);
}
export function draw(g){
  const k=g.cabTrip,undo=[];
  try{
    Cab.pose(k.T,g.avatar,g.taxi,k.side,k.elapsed,k.stop,undo);
    g.renderer.render(g.scene,g.cam.camera);
  }finally{for(const restore of undo)restore()}
}
export function finish(g){
  const k=g.cabTrip;
  if(!k.arrived)arrive(g,k);
  k.title.remove();Cab.door(k.T,g.taxi,k.side,0,false);g.cabTrip=null;
  g.taxiOpen=false;g.taxiSpot=-1;g.dispatch.reset();g.taxi.hide();
  g.avatar.root.visible=true;g.cam.fixed=null;g.cam.snap();g.input.holdA();
  if(!g.opts.test&&!g.mobile&&!document.pointerLockElement&&g.mode==='playing')g.lockPointer();
  if(here(g.player.pos))g.ui.toast('Bravoville · Rückfahrt per Flipphone');
  else g.cabHome=null;
}

// Bravo Grande. Local origin at the outside corner, the dining room runs east.
function grande(g,T,root){
  const room=new T.Group();room.name='Bravo Grande';room.position.set(7,.12,-7);root.add(room);
  const shapes={b:new T.BoxGeometry(),c:new T.CylinderGeometry(.5,.5,1,16),s:new T.SphereGeometry(.5,12,8),r:new T.TorusGeometry(.46,.04,5,20)};
  const groups=new Map(),tmp=new T.Object3D();
  const wall=0xefe9dc,cream=0xffe6c1,walnut=0x854429,black=0x201c1a,coal=0x302a29,gold=0xd49d51,steel=0xc8c2b9,bulb=0xffdf98;
  const materials={
    matte:new T.MeshStandardMaterial({roughness:.83}),
    metal:new T.MeshStandardMaterial({metalness:.54,roughness:.23}),
    glass:new T.MeshBasicMaterial({transparent:true,opacity:.18,depthWrite:false}),
    lit:new T.MeshBasicMaterial({toneMapped:false}),
    satin:new T.MeshStandardMaterial({roughness:.33})
  };
  function piece(type,x,y,z,w,h,d,color,finish='matte',rx=0,ry=0,rz=0){
    const key=type+finish;
    if(!groups.has(key))groups.set(key,{type,finish,parts:[]});
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();
    groups.get(key).parts.push([tmp.matrix.clone(),new T.Color(color)]);
  }
  const b=(...a)=>piece('b',...a),c=(...a)=>piece('c',...a),orb=(x,y,z,d,color,finish)=>piece('s',x,y,z,d,d,d,color,finish);
  const obstacles=[];
  function solid(x,y,z,w,h,d){
    if(y-h/2<1.6&&x>0)obstacles.push([X+7+x,Z-7+z,w/2,d/2]);
    g.physics.addBox(X+7+x,.12+y,Z-7+z,w/2,h/2,d/2);
  }
  function paint(x,y,z,w,h,angle,fn,transparent=false){
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=Math.round(768*h/w);
    const ctx=canvas.getContext('2d');ctx.scale(canvas.width/768,canvas.height/512);fn(ctx);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent}));
    mesh.position.set(x,y,z);mesh.rotation.y=angle;room.add(mesh);return mesh;
  }
  function logo(ctx,glass=false){
    if(!glass){
      const gr=ctx.createLinearGradient(0,0,768,166);
      for(const [a,s] of [[0,'#9b6829'],[.3,'#f8d679'],[.56,'#bf873c'],[.85,'#f7d68f'],[1,'#ae7231']])gr.addColorStop(a,s);
      ctx.fillStyle=gr;ctx.fillRect(0,0,768,512);
    }
    ctx.fillStyle=glass?'#f8d992':'#201815';ctx.textAlign='center';
    ctx.font='bold 44px sans-serif';ctx.fillText('★  BRAVO  ★',384,177);
    ctx.font='900 126px Georgia,serif';ctx.fillText('GRANDE',384,295);
    ctx.font='italic 35px Georgia,serif';ctx.fillText('Bar  ·  Cucina',384,355);
    if(!glass)for(const x of [24,744])for(const y of [24,488]){ctx.beginPath();ctx.arc(x,y,6,0,2*pi);ctx.fill()}
  }
  // Two recessed doors and the rusticated corner pier.
  const doors=[];
  for(const side of [false,true]){
    const len=side?10:18,angle=side?-pi/2:0;
    const face=(u,y,v,w,h,d,col,finish)=>side?b(-v,y,-u,d,h,w,col,finish):b(u,y,v,w,h,d,col,finish);
    const block=(u,y,w,h)=>side?solid(.14,y,-u,.28,h,w):solid(u,y,-.14,w,h,.28);
    block(.4,2.2,.8,4.4);block((len+2.35)/2,2.2,len-2.35,4.4);
    block(1.575,3.82,1.55,1.16);
    const openings=side?[4.65]:[4.4,7.36,10.32,13.28,16.24];
    function pier(l,r){
      face((l+r)/2,2.18,-.16,r-l,4.36,.28,cream);
      for(let j=0;j<10;j++)face((l+r)/2,.22+.44*j,-.015,r-l-.012,.426,.09,wall);
      face((l+r)/2,.29,.03,r-l,.58,.12,wall);
    }
    pier(0,.8);face(1.575,3.82,-.12,1.55,1.16,.35,wall);
    let at=2.35;
    for(const u of openings){
      pier(at,u-.85);at=u+.85;
      face(u,.445,-.14,1.7,.89,.34,wall);face(u,3.81,-.14,1.7,1.18,.34,wall);
      face(u,.89,-.14,1.82,.065,.51,steel,'metal');
      for(const v of [-.815,-.27,.27,.815])face(u+v,2.06,-.16,.069,2.34,.1,wall);
      for(const y of [.94,1.73,2.53,3.2])face(u,y,-.16,1.7,.068,.11,wall);
      face(u,2.06,-.16,1.66,2.28,.018,0xa7cfe1,'glass');
      face(u+1.24,2.43,.17,.045,.045,.37,black);
      orb(side?-.34:u+1.24,2.42,side?-u-1.24:.34,.235,bulb,'lit');
    }
    pier(at,len);
    face(len/2,4.36,-.02,len+.3,.2,.44,0xd4c8b7);
    face(len/2,4.56,-.02,len+.37,.12,.52,wall);
    for(let i=0;i<4;i++)for(let u=1.5;u<len;u+=3){
      const y=6.16+i*3.13;
      face(u,y,.02,1.58,2.33,.16,wall);face(u,y,.115,1.32,2.08,.04,0x596975,'satin');
      face(u,y,.143,.073,2.1,.07,wall);face(u,y+.32,.143,1.33,.08,.07,wall);
      face(u,y-1.08,.14,1.56,.075,.22,wall);
    }
    face(.43,1.56,.058,.49,.33,.045,gold,'metal');
    paint(side?-.084:.43,1.56,side?-.43:.084,.48,.32,angle,logo);
    const pivot=new T.Group();room.add(pivot);
    pivot.position.set(side?.27:2.34,0,side?-2.34:-.27);
    const leaf=new T.Group();leaf.rotation.y=side?-pi/2:0;pivot.add(leaf);
    const sx=side?1:-1;
    function frame(u,y,w,h,mat){
      const m=new T.Mesh(shapes.b,new T.MeshStandardMaterial({color:mat}));
      m.scale.set(w,h,.072);m.position.set(sx*u,y,0);leaf.add(m);
    }
    for(const u of [.05,1.48])frame(u,1.62,.1,3.24,black);
    for(const [y,h] of [[.28,.56],[2.65,.095],[3.18,.12]])frame(.765,y,1.53,h,black);
    frame(1.385,1.05,.05,.38,gold);
    const pane=new T.Mesh(shapes.b,new T.MeshBasicMaterial({color:0x403326,transparent:true,opacity:.35,depthWrite:false}));
    pane.scale.set(1.39,2.62,.016);pane.position.set(sx*.765,1.86,0);leaf.add(pane);
    leaf.add(paint(sx*.765,1.74,.043,.78,.49,0,ctx=>logo(ctx,true),true));
    doors.push({pivot,side});
    c(side?-.49:.42,.32,side?-.42:.49,.18,.64,.18,steel,'metal');
    c(side?-.49:.42,.52,side?-.42:.49,.185,.085,.185,black);
  }
  g.grandeDoors=doors;
  b(9,10.94,-5,18,12.98,10,0xddd4c3);b(9,17.48,-5,18.5,.23,10.5,coal);
  b(9,2.2,-9.91,18,4.4,.18,cream);solid(9,2.2,-9.91,18,4.4,.18);
  b(17.91,2.2,-5,.18,4.4,10,cream);solid(17.91,2.2,-5,.18,4.4,10);
  solid(9,4.42,-5,18,.18,10);
  // Stone flags, terrace railing, bistro stools and tree by the side entrance.
  const stone=[0xa9a59d,0xbeb9ac,0xaaa79c,0x97928c,0xb2aba4];
  for(let row=0;row<30;row++)for(let col=0;col<34;col++){
    if(row>5&&col>4)continue;
    b(-2.66+col*.61+(row%2)*.22,.004,2.77-row*.49,.597,.008,.479,stone[(col*17+row*7+(row*col)%11)%5]);
  }
  for(const y of [.12,.87])b(-2.73,y,-7.55,.058,.06,5.6,wall);
  for(let i=0;i<32;i++)c(-2.73,.46,-4.75-.18*i,.028,.84,.028,wall);
  for(let i=0;i<10;i++){
    const a=pi*.05*i;
    c(-2.08-.65*Math.cos(a),.46,-4.75+.65*Math.sin(a),.03,.86,.03,wall);
    b(-2.08-.65*Math.cos(a),.87,-4.75+.65*Math.sin(a),.06,.06,.12,wall,'matte',0,a);
  }
  solid(-2.73,.48,-7.55,.08,.92,5.6);
  for(const z of [-5.28,-7.22]){
    c(-1.83,.77,z,.77,.06,.77,wall);c(-1.83,.39,z,.076,.78,.076,coal);
    for(const d of [-1,1]){
      c(-1.83,.47,z+.62*d,.36,.04,.36,0x842421);
      for(const s of [-1,1])c(-1.83+s*.13,.24,z+.62*d,.033,.46,.033,0x842421);
      piece('r',-1.83,.7,z+.8*d,.34,.47,.39,0x842421);
    }
    solid(-1.83,.41,z,.75,.84,1.64);
  }
  b(-1.85,.29,-8.99,1.12,.58,1.12,0x574436);solid(-1.85,.4,-8.99,1.12,.8,1.12);
  c(-1.85,2.06,-8.99,.18,3.8,.18,0x59402b);
  for(let i=0;i<22;i++)orb(-1.92+Math.cos(i*2.4)*1.12,3.25+i*.098,-9+Math.sin(i*2.4)*1.2,1.5,[0x395032,0x566737,0x36472a][i%3]);
  b(-.08,4.11,-.18,.14,.24,.14,0xa72721);
  // Walnut panelling, plank floor and slatted soffit.
  for(let i=0;i<51;i++)b(9,.009,-.1-i*.195,17.97,.018,.193,[0x61493c,0x645044,0x735849,0x695143][i%4]);
  for(let i=0;i<145;i++)b(i*.123+.1,4.28,-1.85,.109,.13,3.7,i%3?walnut:0x773b22);
  for(let i=0;i<147;i++)b(.08+.121*i,1.57,-9.77,.119,3.14,.074,i%4?walnut:0x6a3726);
  b(10,.41,-.36,15,.8,.14,walnut);b(10,.84,-.36,15,.06,.2,steel,'metal');
  for(let i=0;i<81;i++)b(17.76,1.48,-.41-.114*i,.07,2.96,.11,i%3?walnut:0x723824);
  for(const z of [-2.1,-5,-7.9]){
    b(17.7,1.82,z,.06,1.03,2.25,steel,'metal');
    for(const y of [1.73,1.99])orb(17.54,y,z+1.3,.22,bulb,'lit');
  }
  for(const x of [2.4,6.8,11.2,15.6]){
    b(x,1.84,-9.71,3.33,1.04,.055,steel,'metal');
    for(const y of [1.73,1.99])orb(x-1.9,y,-9.53,.24,bulb,'lit');
  }
  for(const x of [5.9,8.85,11.8,14.75]){
    for(const y of [1.92,2.16])orb(x,y,-.47,.22,bulb,'lit');
  }
  for(const x of [2.3,5.3,8.3,11.3,14.3,16.8]){
    c(x,3.71,-2.36,.02,1.12,.02,black);orb(x,3.1,-2.36,.54,bulb,'lit');
  }
  for(const x of [3.7,9.7,15.7]){
    c(x,2.18,-7,.41,4.36,.41,cream);c(x,.09,-7,.43,.18,.43,gold,'metal');solid(x,2,-7,.4,4,.4);
    b(x,3.29,-6.3,.04,.05,1.4,black);c(x,3.07,-5.62,.027,.46,.027,black);orb(x,2.81,-5.62,.42,bulb,'lit');
  }
  b(9,3.62,-7,18,.32,.5,cream);
  c(9,3.24,-8.05,.39,17.4,.39,steel,'metal',0,0,pi/2);
  for(let i=0;i<75;i++)piece('r',.5+i*.226,3.24,-8.05,.406,.406,.16,0x999591,'metal',0,pi/2);
  // Island with rounded steel ends, bottle bridge, glassware and service cabinets.
  const metal='metal';
  b(7.5,.57,-5.7,7,1.08,1.24,steel,metal);b(7.5,1.13,-5.7,7,.065,1.33,steel,metal);
  solid(7.5,.57,-5.7,8.2,1.16,1.3);
  for(const x of [4,11]){
    c(x,.58,-5.7,1.24,1.09,1.24,steel,metal);c(x,1.13,-5.7,1.33,.067,1.33,steel,metal);
  }
  for(let i=0;i<7;i++)for(const y of [.34,.85]){
    b(4.5+i,y,-5.064,.974,.486,.042,0xaba7a0,metal);
    b(4.5+i,y+.17,-5.021,.39,.036,.044,black);
  }
  c(4.99,.75,-4.99,.46,1.64,.46,steel,metal,0,0,pi/2);
  for(const x of [6.2,8.8])c(x,2.52,-5.7,.044,2.74,.044,black);
  for(const y of [1.9,2.26,2.7])b(7.5,y,-5.7,3.54,.045,.58,black);
  function wine(x,y,z){
    c(x,y+.008,z,.075,.016,.075,steel,metal);
    c(x,y+.064,z,.011,.11,.011,steel,metal);
    piece('s',x,y+.147,z,.093,.122,.093,0xebf8ff,'glass');
    piece('r',x,y+.194,z,.08,.08,.08,steel,metal,pi/2);
  }
  function bottle(x,y,z,i){
    const col=[0x302a1d,0x641d17,0x26301f,0x923128,0x42543a][i%5];
    c(x,y+.118,z,.087,.235,.087,col,'satin');orb(x,y+.23,z,.088,col,'satin');
    c(x,y+.294,z,.037,.13,.037,col,'satin');
    c(x,y+.345,z,.04,.055,.04,i%2?gold:redWine,metal);
    c(x,y+.115,z,.091,.101,.091,i%3?wall:0xe9b979);
    c(x,y+.138,z,.093,.023,.093,redWine);
  }
  const redWine=0x9d221c;
  for(let i=0;i<22;i++){
    wine(5.96+i*.146,1.93,-5.55);
    bottle(5.96+i*.146,2.29,-5.59,i);
    if(i%2)bottle(5.96+i*.146,2.73,-5.68,i+2);
    bottle(6.78+i*.116,1.17,-5.47,i+1);
  }
  c(4.25,1.32,-5.6,.47,.33,.47,steel,metal);
  for(let i=0;i<3;i++)bottle(4.14+i*.11,1.35,-5.6,i);
  c(10.47,1.45,-5.7,.24,.56,.24,0x526540,'glass');
  for(let i=0;i<14;i++){
    const a=2.4*i;
    piece('s',10.47+.16*Math.cos(a),1.85+i*.013,-5.7+.17*Math.sin(a),.16,.45,.06,0x405326,'matte',Math.cos(a),0,Math.sin(a));
    orb(10.47+.21*Math.cos(a),2.02+i*.012,-5.7+.2*Math.sin(a),.072,redWine);
  }
  function chair(x,z,tall,dir){
    const h=tall?.76:.47;
    c(x,h,z,.42,.072,.42,black,'satin');
    for(const s of [-1,1])for(const a of [-1,1])c(x+s*.15,h/2,z+a*.15,.029,h,.029,black);
    piece('r',x,.23,z,.435,.435,.435,black,'satin',pi/2);
    if(!tall){
      for(const a of [-2,-1,0,1,2])c(x+a*.085,.68,z+dir*(.21-.012*a*a),.026,.42,.026,black,'satin',0,0,-a*.085);
      b(x,.9,z+dir*.19,.47,.077,.055,black,'satin');
    }
  }
  b(6.5,1.06,-1.62,5.3,.09,.69,0xe3d5bd,'satin');solid(6.5,.55,-1.62,5.75,1.11,1.94);
  for(const x of [3.85,9.15]){
    c(x,1.06,-1.62,.69,.09,.69,0xe3d5bd,'satin');c(x,.51,-1.62,.115,1,.115,black);
  }
  for(let i=0;i<7;i++)for(const d of [-1,1])chair(4.13+i*.79,-1.62+d*.67,true,d);
  function table(x,z){
    b(x,.77,z,1.53,.056,.8,coal,'satin');c(x,.38,z,.087,.76,.087,black);b(x,.03,z,.64,.04,.52,black);
    solid(x,.42,z,1.55,.84,1.72);
    for(const d of [-1,1])for(const s of [-1,1]){
      chair(x+s*.41,z+d*.68,false,d);if(x===13.8&&z===-5.3&&s===1)continue;wine(x+s*.27,.8,z+d*.13);
      b(x+s*.53,.805,z+d*.26,.25,.012,.12,wall);
    }
    c(x,.852,z,.093,.104,.093,bulb,'lit');
  }
  for(const x of [2.28,5.3,8.3,11.3,14.3,16.55])table(x,-8.55);
  for(const x of [11.4,13.8,16.2]){table(x,-1.71);if(x>12)table(x,-5.3)}
  // Framed cocktail print, hand-drawn in the palette of the reference.
  b(.36,2.05,-6.78,.09,2.44,1.76,redWine);
  paint(.414,2.05,-6.78,1.64,2.32,pi/2,ctx=>{
    ctx.fillStyle='#271419';ctx.fillRect(0,0,768,512);
    const poly=(col,...pts)=>{ctx.fillStyle=col;ctx.beginPath();for(const [x,y] of pts)ctx.lineTo(x,y);ctx.closePath();ctx.fill()};
    const oval=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,2*pi);ctx.fill()};
    poly('#d27642',[236,0],[520,0],[675,334],[96,334]);
    poly('#932020',[142,269],[595,269],[682,512],[97,512]);
    for(const s of [-1,1]){
      const x=384+s*182;
      poly('#fbad92',[384+s*154,0],[384+s*325,51],[384+s*365,261],[384+s*55,248]);
      poly('#ffd5bd',[384+s*154,0],[384+s*235,72],[384+s*43,233]);
      oval(x+88*s,263,96,39,'#dc885b');
      oval(x,347,74,9,'#ffd9a8');ctx.fillStyle='#f8c596';ctx.fillRect(x-6,259,12,88);
      oval(x,228,124,62,'#cd3422');oval(x,212,125,32,'#ffb166');oval(x,213,117,25,'#f03716');
      oval(x-83,240,9,13,'#fff6b8');
      for(let j=0;j<13;j++)oval(384+s*j*11,48-j*j*.28,8,5,'#fff6c2');
    }
  });
  paint(7.5,3.54,-6.72,4.76,.49,0,ctx=>{
    ctx.fillStyle='#261f1b';ctx.fillRect(0,0,768,512);ctx.fillStyle='#fff0cc';ctx.font='italic 32px Georgia';
    ctx.scale(1,5);ctx.fillText('Negroni     •     Americano     •     Spritz     •     Vino',34,64);
  });
  for(const {type,finish,parts} of groups.values()){
    const mesh=new T.InstancedMesh(shapes[type],materials[finish],parts.length);
    parts.forEach(([mat,col],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,col)});
    mesh.receiveShadow=true;room.add(mesh);
  }
  // Capture the actual room once for the polished steel, wall and ceiling mirrors.
  const mirror=new T.MeshStandardMaterial({metalness:.91,roughness:.08,color:0xdfdbd4});
  const ceiling=new T.Mesh(shapes.b,mirror);ceiling.scale.set(17.92,.06,6.1);ceiling.position.set(9,4.3,-6.77);room.add(ceiling);
  const lights=[];
  for(const x of [4.6,13.2]){
    const lamp=new T.PointLight(0xffbc76,22,10,1.65);lamp.position.set(x,3.35,-4.3);room.add(lamp);lights.push(lamp);
  }
  g.grande={room,lights,mirror,metal:materials.metal,T,obstacles};
}
export function update(g,dt){
  const r=g.grande,p=g.player.pos,x=p.x-X-7,z=p.z-Z+7;
  const near=here(p);
  g.bravoBlock.visible=near;
  for(const lamp of r.lights)lamp.visible=near;
  updateCentro(g,dt);
  if(!near){g.atCountryEdge=false;return}
  const atEdge=Math.abs(p.z-Z)>26.8||p.x-X>39.8;
  if(atEdge&&!g.atCountryEdge&&!g.cabTrip)g.ui.toast('Rückfahrt nur per Taxi · Flipphone benutzen');
  if(!atEdge&&Math.abs(p.z-Z)<24&&p.x-X<37)g.atCountryEdge=false;
  else if(atEdge)g.atCountryEdge=true;
  if(!r.captured&&g.renderer.isWebGLRenderer){
    const T=r.T,target=new T.WebGLCubeRenderTarget(g.mobile?64:128);
    const eye=new T.CubeCamera(.08,36,target);eye.position.set(X+14.5,2.34,Z-11.35);
    eye.update(g.renderer,g.scene);
    for(const mat of [r.metal,r.mirror]){mat.envMap=target.texture;mat.needsUpdate=true}
    r.captured=target;
  }
  for(const {pivot,side} of g.grandeDoors){
    const dist=side?Math.hypot(x-.24,z+1.57):Math.hypot(x-1.57,z+.24);
    const eject=side&&g.grandeKick?.ready&&!g.grandeKick.centro;
    const angle=(side?1:-1)*(dist<2.1||eject?1.54:0);
    if(eject)pivot.rotation.y=angle*Eject.doorOpen(g.grandeKick.time);
    else pivot.rotation.y+=(angle-pivot.rotation.y)*(1-Math.exp(-11*dt));
  }
  arrangeNames(g);
}

// Keep the nearest name readable when several tables line up with the camera.
function arrangeNames(g){
  const p=g.grandeParty,cam=g.cam.camera;
  if(!p?.active||!cam?.isPerspectiveCamera)return;
  const inside=inGrande(g);
  const candidates=[],occupied=[];
  const pt=new g.grande.T.Vector3();
  cam.updateMatrixWorld();
  function bounds(sprite){
    sprite.getWorldPosition(pt).applyMatrix4(cam.matrixWorldInverse);
    const depth=-pt.z;
    if(depth<.4)return;
    pt.applyMatrix4(cam.projectionMatrix);
    if(Math.abs(pt.x)>1.02||Math.abs(pt.y)>1.02)return;
    return {x:pt.x,y:pt.y,w:sprite.scale.x*cam.projectionMatrix.elements[0]/(2*depth)+.009,
      h:sprite.scale.y*cam.projectionMatrix.elements[5]/(2*depth)+.012};
  }
  if(p.caption?.visible){
    const caption=bounds(p.caption);
    if(caption)occupied.push(caption);
  }
  function add(a,priority,outdoor=false){
    const tag=a?.avatar.nameTag;
    if(!tag||!a.group.visible)return;
    const wasShown=tag.userData.shown;
    tag.visible=false;tag.userData.shown=false;
    if(inside===outdoor||a.avatar.gone)return;
    const d=distance(a.src.pos,g.player.pos);
    if(d>5.6)return;
    if(!tag.userData.grande){
      tag.scale.multiplyScalar(.72);tag.userData.grande=true;
    }
    const rect=bounds(tag);
    if(rect)candidates.push({rect,tag,score:d-priority-(wasShown?.32:0)});
  }
  for(const m of p.staff)add(m.actor,5,m.actor.model==='stabo');
  for(const m of p.friends)add(m.actor,2,true);
  add(g.grandeRegular,3);
  for(const m of p.list)add(m.actor,m===p.visit?.guest?3:p.chat?.duo.includes(m)?2:0);
  candidates.sort((a,b)=>a.score-b.score);
  for(const {rect:r,tag} of candidates){
    if(occupied.length>=6)break;
    if(occupied.some(b=>Math.abs(r.x-b.x)<r.w+b.w&&Math.abs(r.y-b.y)<r.h+b.h))continue;
    occupied.push(r);tag.visible=tag.userData.shown=true;
  }
}

// A single regular at the rounded end of the bar. The opening to the aisle stays clear.
// Share a single set of animated rigs and multiplayer target IDs between
// the two venues. Switch on the street, well before reaching either doorway.
function centroSide(g){
  const {x,z}=g.player.pos;
  if(x<X+11||!here(g.player.pos))return false;
  if(z>Z+3)return true;
  if(z<Z-3)return false;
  const look=-Math.cos(g.cam.yaw);
  if(Math.abs(look)>.4)return look>0;
  return g.grandeParty?.centro??false;
}
export function marlon(g,dt,Regular,activate){
  const near=!!g.bravoBlock&&here(g.player.pos)&&g.inside<0;
  let actor=g.grandeRegular;
  if(!actor&&!near)return;
  if(!actor){
    actor=g.grandeRegular=new Regular('marlon',X+9.56,.14,Z-12.65,.78,0);
    g.bravoBlock.parent.add(actor.group);
    g.addNpcTarget({
      key:'bravo:marlon',root:actor.avatar.root,
      get here(){return actor.ready&&actor.group.visible},
      get down(){return actor.knock.active},
      feet:p=>p.set(...actor.pos),
      hit:(...args)=>actor.hit(...args)
    });
  }
  const centro=centroSide(g);
  if(!!actor.centro!==centro){
    actor.centro=centro;actor.returnPoint=null;
    const src=actor.src;
    Object.assign(src.pos,centro?centroMiddle:{x:X+9.56,z:Z-12.65});
    Object.assign(src.prev,src.pos);src.speed=0;src.facing=centro?pi:.78;
  }
  const visible=near&&g.avatar.current!=='marlon'&&
    !g.duel.shown.some(peer=>inDistrict(peer)&&peer.foe.wanted==='marlon');
  if(visible&&!actor.loading){
    activate('marlon');
    actor.load().catch(error=>console.warn('Bravo Grande: Marlon',error));
  }
  if(visible&&actor.ready&&!actor.knock.active){
    const src=actor.src,p=src.pos,q=g.player.pos;
    const talk=g.serving?.free&&g.serving.time<pourTime;
    const walk=!centro&&!talk&&(actor.returnPoint||distance(p,q)>1.55)&&g.mode==='playing';
    Object.assign(src.prev,p);
    if(talk&&!centro&&g.mode==='playing'){
      // In the Grande Marlon can step into reach. In Centro he keeps his spot.
      actor.returnPoint??={x:p.x,z:p.z};
      const d=distance(p,q);
      if(d>.99&&d<1.75){
        const step=Math.min(d-.99,Math.min(dt,.1)*.84);
        p.x+=(q.x-p.x)*step/d;p.z+=(q.z-p.z)*step/d;
      }
    }
    if(walk&&actor.returnPoint){
      const {x,z}=actor.returnPoint;
      const d=Math.hypot(x-p.x,z-p.z);
      const f=Math.min(1,Math.min(.1,dt)*.78/Math.max(.001,d));
      src.facing=Math.atan2(x-p.x,z-p.z);
      p.x+=(x-p.x)*f;p.z+=(z-p.z)*f;
      if(f===1)actor.returnPoint=null;
    }else if(walk){
      actor.phase=(actor.phase||0)+Math.min(.1,dt)*.46;
      const a=actor.phase;
      p.x=X+9.56+.26*Math.sin(a);p.z=Z-11.95-.7*Math.cos(a);
      src.facing=Math.atan2(.26*Math.cos(a),.7*Math.sin(a));
    }else if(g.mode==='playing'){
      const face=centro&&Math.hypot(p.x-q.x,p.z-q.z)>4?pi:Math.atan2(q.x-p.x,q.z-p.z);
      src.facing=turn(src.facing,face,dt*6);
    }
    src.speed=dt?Math.hypot(p.x-src.prev.x,p.z-src.prev.z)/dt:0;
    src.state=src.speed>.07?'walk':'idle';
  }
  actor.update(dt,visible&&actor.avatar.current==='marlon',0);
  if(actor.ready)dressCentro(actor.avatar,g.grande.T,centro);
}

export function inCentro(g){
  if(!g.bravoBlock||g.inside>=0||g.cabTrip)return false;
  const {x,z}=g.player.pos;
  return x>centroX+.18&&x<centroX+14.32&&z>centroZ+.16&&z<centroZ+7.53&&
    g.player.feetY>-.2&&g.player.feetY<4.46;
}
// Both walk-in venues share the same service, weather, music and controller hooks.
export function inGrande(g){
  if(!g.bravoBlock||g.inside>=0||g.cabTrip)return false;
  const p=g.player.pos;
  return inCentro(g)||p.x>X+7.28&&p.x<X+24.82&&p.z<Z-7.28&&p.z>Z-16.82&&
    g.player.feetY>-.2&&g.player.feetY<4.46;
}
export function clubMusic(g,gesture=false){
  const sound=g.sound;
  let m=g.grandeMusic;
  if(!m){
    if(!sound?.ctx||!sound.bus?.music||!g.bravoBlock||!here(g.player.pos))return;
    if(!gesture&&!inGrande(g))return;
    const audio=new Audio();
    audio.preload='auto';
    audio.loop=true;
    audio.src=new URL('./audio/bravo-grande-loop.mp3',import.meta.url).href;
    const gain=sound.ctx.createGain();
    gain.gain.value=0;
    sound.ctx.createMediaElementSource(audio).connect(gain).connect(sound.bus.music);
    m=g.grandeMusic={audio,gain,active:false,blocked:false,primed:false,seq:0};
    document.addEventListener('visibilitychange',()=>clubMusic(g));
  }
  const inside=inGrande(g)&&g.mode!=='title';
  const playing=inside&&g.mode==='playing'&&!document.hidden&&!g.snow?.active;
  if(!playing&&m.active){
    ++m.seq;m.active=false;m.blocked=false;
    m.gain.gain.value=0;m.audio.pause();
  }
  if(!inside&&m.audio.currentTime>0)m.audio.currentTime=0;
  if(playing&&!m.active&&(!m.blocked||gesture)){
    const seq=++m.seq;
    m.active=true;m.primed=true;m.blocked=false;
    m.gain.gain.value=.22;
    m.audio.play().catch(()=>{
      if(seq===m.seq){m.active=false;m.blocked=true}
    });
  }else if(!playing&&gesture&&!m.primed&&!document.hidden){
    // Unlock the same silent element during a real tap before the player walks in.
    m.primed=true;
    const seq=++m.seq;
    m.audio.play().then(()=>{
      if(seq===m.seq){m.audio.pause();m.audio.currentTime=0}
    }).catch(()=>{if(seq===m.seq)m.primed=false});
  }
}

// name, euros, alcohol units, animation seconds, vector artwork
const drinks=[
 ['Wein',8,3,3.2,'<path fill="#fffaf0" d="M22 5H42L46 24Q46 35 33 37V53L43 57H21L31 53V37Q18 35 18 24Z"/><path fill="#f3bc47" d="M19 22Q32 26 45 22Q45 35 32 35T19 22Z"/>'],
 ['Negroni',12,5,3,'<path fill="#fae8cc" d="M10 15H54L51 53H13Z"/><path fill="#cc381c" d="M12 24H52L49 48H15Z"/><path fill="#ffb28e" d="M18 29L30 25L34 37L22 41Z"/><path fill="#ff9525" d="M32 6A15 15 0 0 1 54 26Z"/><path d="M43 16L48 7M43 16L55 15"/>'],
 ['Espresso',3,0,1.8,'<ellipse cx="31" cy="49" rx="26" ry="5" fill="#e1bd80"/><circle cx="49" cy="33" r="8" fill="none"/><path fill="#fff9ee" d="M11 24H48Q48 48 30 48T11 24Z"/><ellipse cx="29.5" cy="24" rx="18.5" ry="5" fill="#68321b"/><path fill="none" d="M25 15Q19 11 26 6M34 14Q28 9 35 4"/>'],
 ['Swani',10,6,3.6,'<path fill="#fff6de" d="M9 18H52L48 55H13Z"/><path fill="#efd05c" d="M12 25H50L46 50H15Z"/><path fill="#91bd30" d="M11 16A14 14 0 0 0 36 27Z"/><path d="M33 35L52 4M39 35L57 9"/><path fill="#fff4c9" d="M21 31L31 34L28 44L18 41Z"/>'],
 ['Bier',5,3,4,'<rect x="36" y="21" width="21" height="24" rx="8" fill="none" stroke-width="5"/><path fill="#efa11c" d="M10 14H44V55H10Z"/><path fill="#fff9e6" d="M10 27Q4 20 9 13Q10 7 19 9Q26 2 34 9Q49 6 46 21H22Q21 33 16 32Z"/><path d="M22 36V49M33 27V49" stroke="#ffe592" stroke-width="4"/>'],
 ['Aperol Sour',11,4,3.55,'<path fill="#fff3dc" d="M5 16H59Q54 33 34 35V53L45 57H19L30 53V35Q10 33 5 16Z"/><path fill="#f56618" d="M8 20H56Q48 33 32 33T8 20Z"/><ellipse cx="32" cy="17" rx="26" ry="5" fill="#fff9ee"/><path d="M40 17Q44 3 55 9T51 24" fill="none" stroke="#fd8a15" stroke-width="5"/>']
];
const handover=1.5,pourTime=2.5;
function available(m){
 const a=m.actor;
 return a.ready&&a.group.visible&&a.avatar.current===a.model&&!a.avatar.gone&&!a.knock.active&&!m.gift;
}
function marlonHere(g,centro){
 const a=g.grandeRegular;
 return a?.ready&&a.group.visible&&!!a.centro===centro&&a.avatar.current==='marlon'&&
  !a.knock.active&&!a.avatar.gone&&!g.gifts?.some(k=>k.receiver===a.avatar.root);
}
// Use the same target for the conversation, touch controls and payment.
// A customer can also speak diagonally across the counter, especially in the Grande.
function contact(g){
 if(!g.bravoBlock||g.cabTrip||g.inside>=0||g.mode!=='playing'||g.busy||g.serving||g.player.skating||g.player.flying||
    Math.abs(g.player.feetY-.14)>.35||g.duel.fighter?.busy||g.duel.fighter?.dead||
    g.avatar.sitting||g.avatar.gone||g.avatar.knock?.active||g.sitAt)return;
 const {x,z}=g.player.pos,p=g.grandeParty,centro=inCentro(g),a=g.grandeRegular;
 const yaw=Number.isFinite(g.cam.yaw)?g.cam.yaw+pi:g.player.facing;
 const fx=Math.sin(yaw),fz=Math.cos(yaw);
 const aim=q=>((q.x-x)*fx+(q.z-z)*fz)/Math.max(.01,distance(q,g.player.pos));
 if(!inGrande(g)){
  const host=p?.active&&p.staff.find(m=>m.actor.model==='stabo');
  if(host&&available(host)&&distance(host.actor.src.pos,g.player.pos)<1.62&&aim(host.actor.src.pos)>.55)return host;
  return;
 }
 const gap=marlonHere(g,centro)?distance(a.src.pos,g.player.pos):Infinity;
 const free=gap<(centro?1.25:1.55)&&(gap<=.95||aim(a.src.pos)>.12);
 const aisle=centro?z-centroZ:z-floorZ;
 if(p?.active&&p.centro===centro&&(centro?aisle>=4.52&&aisle<=5.56:aisle>=-4.85&&aisle<=-3.88)){
  if(free&&aim(a.src.pos)>.84)return a;
  let best,score=Infinity;
  for(const m of p.staff){
   if(m.actor.model==='stabo')continue;
   const q=m.actor.src.pos,dx=Math.abs(x-q.x),dot=aim(q);
   const close=dx<(centro?.64:.80);
   if(!close&&(dx>1.4||dot<.92||distance(q,g.player.pos)>2.45))continue;
   const cost=dx+(1-dot)*.42;
   if(cost<score){score=cost;best=m}
  }
  if(best)return available(best)?best:undefined;
 }
 if(free)return a;
}
export function station(g){
 const who=contact(g);
 return !who?'':who===g.grandeRegular?'marlon':'bar';
}
function menuOpen(g,server){
 return !!server&&g.barTalk?.server===server&&g.barTalk.centro===inCentro(g);
}
function face(g,point){
 g.player.facing=Math.atan2(point.x-g.player.pos.x,point.z-g.player.pos.z);
}
function handsBusy(g){
 return g.drinkLock>0||g.avatar.drinkT>0||g.smokes?.smoking||g.avatar.armed;
}
export function interact(g,voices={}){
 const who=contact(g);
 if(!who)return;
 if(menuOpen(g,who))return order(g);
 if(handsBusy(g))return g.ui.toast('Mach erst die Hände frei.');
 const free=who===g.grandeRegular,centro=inCentro(g);
 const house=who.actor?.model==='stabo';
 if((free||house)&&g.alcohol.full)return g.ui.toast('Pegel voll!');
 const a=free?who:who.actor;
 face(g,a.src.pos);
 Talk.play(g,free?'Marlon':who.name,voices);
 if(house){
  // Stabo treats the player without putting down his own drink.
  const len=drinks[0][3],{x,z}=g.player.pos;
  g.barTalk=null;
  g.serving={i:0,time:0,len,server:who,centro:g.grandeParty.centro,house:true,origin:{x,z}};
  g.drinkLock=len+handover;
  g.ui.toast('Stabo · Geht aufs Haus!');
 }else if(free){
  const len=drinks[0][3];
  g.barTalk=null;
  g.serving={i:0,time:0,len,free:true,centro};
  g.drinkLock=len+pourTime;
  g.ui.toast('Marlon · Geht aufs Haus!');
 }else{
  g.barTalk={server:who,centro};
 }
 panel(g);
}
export function nextDrink(g){
 if(!menuOpen(g,contact(g)))return;
 g.selectionGrande=((g.selectionGrande||0)+1)%drinks.length;
 panel(g);
}
export function order(g,i=g.selectionGrande||0){
 const server=contact(g);
 if(!menuOpen(g,server)||handsBusy(g)||!Number.isInteger(i)||i<0||i>=drinks.length)return;
 const [name,price,units,len]=drinks[i];
 if(units&&g.alcohol.full)return g.ui.toast('Pegel voll!');
 if(!g.wallet.pay(price))return g.ui.toast('Zu wenig Geld');
 face(g,server.actor.src.pos);
 const {x,z}=g.player.pos;
 g.serving={i,time:0,len,server,centro:g.barTalk.centro,price,origin:{x,z}};
 g.barTalk=null;
 g.drinkLock=len+handover;
 g.ui.toast(server.name+' · '+name+'  −'+price+' €');
 panel(g);
}
function panel(g){
 const server=contact(g),centro=inCentro(g),open=menuOpen(g,server);
 if(!open)g.barTalk=null;
 const name=server&&server===g.grandeRegular?'Marlon':server?.name;
 const key=server?name+(open?'menu'+(g.selectionGrande||0):'talk')+(centro?'centro':''):'';
 if(g.grandeKey===key)return;
 g.grandeKey=key;
 g.grandePanel?.remove();g.grandePanel=null;
 if(!server)return;
 const box=g.grandePanel=document.createElement('div');
 box.style.cssText='position:fixed;bottom:6%;left:50%;transform:translateX(-50%);z-index:42;background:#29171aed;color:#ffe9ba;text-align:center;padding:11px 12px;border:1px solid #dcb06c;border-radius:12px;font:700 12px Arial;white-space:nowrap;box-shadow:0 6px 25px #0005';
 if(!open){
  const btn=document.createElement('button');
  btn.style.cssText='cursor:pointer;border:0;background:transparent;color:inherit;font:700 15px Arial;padding:4px 8px';
  btn.textContent='E / Y  ·  Mit '+name+' reden';
  btn.onpointerdown=e=>e.stopPropagation();
  btn.onclick=()=>{if(g.grandePanel===box&&contact(g)===server&&inCentro(g)===centro)g.use()};
  box.append(btn);
  return;
 }
 const title=(centro?'BRAVO CENTRO':'BRAVO GRANDE')+' · '+server.name;
 box.innerHTML='<div style="font: bold 16px Georgia;letter-spacing:3px;margin-bottom:8px">' +title+'</div>';
 drinks.forEach(([name,price,,,art],i)=>{
  const btn=document.createElement('button'),active=i===(g.selectionGrande||0);
  btn.style.cssText='cursor:pointer;vertical-align:middle;border:0;border-radius:6px;padding:4px 0;font:700 clamp(10px,2.4vw,14px) Arial;white-space:normal;min-height:84px;width:min(15vw,98px);background:'+(active?'#ffdf95;color:#391b18':'transparent;color:#ffeaca');
  btn.innerHTML='<svg style="display:block;margin:auto;width:min(11vw,52px)" viewBox="0 0 64 64" stroke="#301c17" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+art+'</svg>'+name+'<br>'+price+' €';
  btn.onpointerdown=e=>e.stopPropagation();
  btn.onclick=()=>{if(g.grandePanel===box&&contact(g)===server&&inCentro(g)===centro){g.selectionGrande=i;order(g,i)}};
  box.append(btn);
 });
 box.insertAdjacentHTML('beforeend','<div style="margin-top:8px">Q / X　Auswahl　　 E / Y　Bestellen</div>');
 document.body.append(box);
}

// All dimensions in metres around the centre of the grip.
function glass(T,i){
 const obj=new T.Group();
 const part=(r,b,h,y,color,opacity=1,x=0,z=0)=>{
  const mesh=new T.Mesh(new T.CylinderGeometry(r,b,h,24),new T.MeshStandardMaterial({color,roughness:.27,transparent:opacity<1,opacity,depthWrite:opacity===1}));
  obj.add(mesh);mesh.position.set(x,y,z);return mesh;
 };
 const clear=0xf5ffff;
 if(i==='stream'){part(.005,.004,1,0,0xffdd85,.9);return obj}
 if(i==='bottle'){
  const dark=0x151515;
  part(.054,.052,.21,-.055,dark);part(.019,.054,.108,.104,dark);
  part(.018,.019,.082,.199,dark);part(.021,.021,.015,.24,dark);
  part(.019,.021,.054,.20,0xfa6b09);
  for(const s of [-1,1]){
   const label=new T.Mesh(new T.SphereGeometry(1,24,12),new T.MeshBasicMaterial({color:0xff7816}));
   label.scale.set(.045,.026,.016);label.position.set(0,-.093,s*.045);obj.add(label);
   for(let j=-4;j<=4;j++)part(.002,.002,.009,-.092,0x391805,1,j*.007,s*(.062-j*j*.00031));
  }
  return obj;
 }
 if(i===5){
  part(.005,.005,.107,-.01,clear,.89);part(.045,.044,.006,-.066,clear,.87);
  part(.078,.008,.057,.068,clear,.45);
  part(.069,.008,.048,.067,0xff560f);
  part(.074,.068,.011,.094,0xfff3cf);
  const twist=new T.Mesh(new T.TorusGeometry(.026,.006,8,18,4.6),new T.MeshStandardMaterial({color:0xff8500}));
  twist.position.set(.048,.102,.008);twist.rotation.z=-1.2;obj.add(twist);
 }else if(i===0){
  part(.042,.004,.063,.032,clear,.36);part(.034,.042,.071,.099,clear,.32);
  part(.004,.004,.087,-.043,clear,.83);part(.04,.04,.005,-.087,clear,.78);
  obj.fill=part(.039,.004,.065,.033,0xffcd61,.93);
 }else{
  const h=[0,.106,.064,.125,.177][i],r=i===2?.038:.05;
  part(r,r*.87,h,0,i===2?clear:0xe9ffff,i===2?1:.3);
  part(r*.93,r*.83,h*.79,-.004,[0,0xe73209,0x55220a,0xffda49,0xe98e0e][i]);
  part(r*.88,r*.88,.007,-h/2,clear,.7);
  if(i===4)part(.048,.047,.027,.073,0xfff1cc);
  if(i===2||i===4){
   const handle=new T.Mesh(new T.TorusGeometry(h*.29,.007,8,24),new T.MeshStandardMaterial({color:clear}));
   handle.position.x=r;handle.scale.x=.64;obj.add(handle);
   if(i===2)part(.032,.032,.004,.033,0x653114);
  }else{
   for(let j=0;j<3;j++){
    const ice=new T.Mesh(new T.BoxGeometry(.032,.031,.03),new T.MeshBasicMaterial({color:clear,transparent:true,opacity:.72}));
    ice.rotation.set(.3,j,.23);ice.position.set(.026*Math.sin(j*2),h*.34,.026*Math.cos(j*2));obj.add(ice);
   }
   part(.032,.032,.009,h*.48,i===3?0x93d525:0xff8711,1,.031).rotation.x=pi/2;
   if(i===3)for(const d of [-1,1])part(.003,.003,.138,.07,clear,1,-.018,d*.009).rotation.z=.22;
  }
 }
 return obj;
}
export function restore(a){
 if(a.barBones){for(const [bone,q] of a.barBones)bone.quaternion.copy(q);a.barBones.length=0}
 if(a.barProps)for(const obj of a.barProps.values())obj.visible=false;
}
function prop(a,T,i){
 a.barProps??=new Map();
 if(!a.barProps.has(i)){
  const obj=glass(T,i);a.root.add(obj);a.barProps.set(i,obj);
 }
 const obj=a.barProps.get(i);obj.visible=true;return obj;
}
// Establish the socket in bone coordinates, then solve the arm backwards
// from the desired rim position. Keep the same contact even at full reach.
// These rigs have one rigid bone per hand. Build a reusable finger bend
// in bind space. Only the distal section wraps around the glass. The
// original geometry and other instances of this character stay untouched.
function releaseBend(rig,key){
 const old=rig[key];
 if(!old)return;
 for(const {attr,indices,rest} of old.parts){
  indices.forEach((n,j)=>attr.setXYZ(n,...rest[j]));
  attr.needsUpdate=true;
 }
 rig[key]=null;
}
function bend(rig,T,hand,grip,i,left){
 const key=left?'curlL':'curlR';
 if(rig[key]?.id===i)return;
 releaseBend(rig,key);
 grip.barCache??=new Map();
 if(grip.barCache.has(i)){
  const parts=grip.barCache.get(i);
  for(const {attr,indices,dest} of parts){
   indices.forEach((n,j)=>attr.setXYZ(n,...dest[j]));
   attr.needsUpdate=true;
  }
  rig[key]={id:i,parts};
  return;
 }
 const parts=[],scale=hand.getWorldScale(new T.Vector3()).x;
 const support=grip.bar[i],inv=hand.matrixWorld.clone().invert(),up=new T.Vector3(0,1,0).applyQuaternion(grip.q);
 const radius=i==='bottle'?.055:[.027,.051,.039,.051,.051,.026][i];
 rig.model.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  const ix=o.skeleton.bones.indexOf(hand);
  if(ix<0)return;
  const {skinIndex:S,skinWeight:W,position:P}=o.geometry.attributes;
  const indices=[],rest=[],dest=[];
  const intoBind=new T.Matrix3().setFromMatrix4(o.skeleton.boneInverses[ix].clone().multiply(o.bindMatrix).invert());
  const v=new T.Vector3(),p=new T.Vector3(),d=new T.Vector3();
  for(let n=0;n<P.count;n++){
   let weight=0;
   for(let j=0;j<4;j++)if(S.getComponent(n,j)===ix)weight+=W.getComponent(n,j);
   if(weight<.85)continue;
   p.fromBufferAttribute(P,n);
   o.applyBoneTransform(n,v.copy(p)).applyMatrix4(o.matrixWorld).applyMatrix4(inv).sub(support);
   const z=v.dot(grip.bone)*scale,x=v.dot(grip.palm)*scale;
   if(z<.001||x>0||z>.15)continue;
   const angle=Math.min(1.75,z/(radius+.017));
   const y=v.dot(up)*scale;
   let clearance=radius+.002;
   if(i===0)clearance=Math.max(clearance,.044*clamp((y+.012)/.072),.043*clamp((-y-.06)/.018));
   if(i===5)clearance=Math.max(clearance,.082*clamp((y-.02)/.075),.049*clamp((-y-.035)/.023));
   const r=Math.max(clearance,-x);
   const dx=-r*Math.cos(angle)-x,dz=r*Math.sin(angle)-z;
   d.copy(grip.palm).multiplyScalar(dx).addScaledVector(grip.bone,dz).multiplyScalar(1/(scale*weight)).applyMatrix3(intoBind);
   indices.push(n);rest.push(p.toArray());dest.push(p.add(d).toArray());
  }
  if(!indices.length)return;
  if(!o.userData.grandeSkin){
   o.geometry=o.geometry.clone();o.userData.grandeSkin=true;
  }
  const attr=o.geometry.attributes.position;
  indices.forEach((n,j)=>attr.setXYZ(n,...dest[j]));attr.needsUpdate=true;
  parts.push({attr,indices,rest,dest});
 });
 grip.barCache.set(i,parts);
 rig[key]={id:i,parts};
}
function releaseGrip(a){
 const rig=a.rigs.get(a.current);
 if(!rig)return;
 for(const left of [false,true]){
  const grip=rig[left?'curlL':'curlR'];
  if(grip&&!grip.used)releaseBend(rig,left?'curlL':'curlR');
  else if(grip)grip.used=false;
 }
}
export function arm(a,T,ik,left,target,obj,i=0,lift=0){
 const rig=a.rigs.get(a.current);
 if(!rig?.hand)return;
 if(left&&!rig.barLeft){
  const bones=[];
  rig.model.traverse(o=>{if(o.isBone)bones.push(o)});
  rig.barLeft=['LeftArm','LeftForeArm','LeftHand'].map(k=>bones.find(b=>b.name.endsWith(k)));
 }
 const chain=left?rig.barLeft:[rig.arm,rig.fore,rig.hand];
 if(!chain.every(Boolean))return;
 const hand=chain[2],grip=left?rig.leftGrip:rig.grip;
 if(!grip)return;
 a.barBones??=[];
 for(const b of chain)a.barBones.push([b,b.quaternion.clone()]);
 const side=left?1:-1;
 hand.updateWorldMatrix(true,false);
 bend(rig,T,hand,grip,i,left);
 rig[left?'curlL':'curlR'].used=true;
 const frame=obj?.quaternion.clone()||new T.Quaternion();
 // Bring the elbow out gradually. Rotate about the glass, never through it.
 const extend=ease((target.z-.46)/.12);
 const yaw=left ? -.52+.41*lift : .39+.56*lift-.64*extend;
 const pose=frame.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw));
 const basis=grip.q.clone().invert();
 const rot=pose.clone().multiply(basis);
 const offset=grip.bar[i].clone().multiplyScalar(hand.getWorldScale(new T.Vector3()).x).applyQuaternion(rot);
 const rootQ=a.root.getWorldQuaternion(new T.Quaternion());
 const wrist=a.root.localToWorld(target.clone().sub(offset));
 const pole=new T.Vector3(side*(.42+.12*lift),-1,-.22).applyQuaternion(rootQ);
 ik(...chain,wrist,pole);
 const world=hand.getWorldPosition(new T.Vector3());
 hand.quaternion.copy(hand.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(rootQ).multiply(rot));
 return a.root.worldToLocal(world).add(offset);
}

// Called once per rig from the game's palm scan. Use the actual skin
// envelope instead of a fixed wrist offset for every model.
export function sockets(vertices,center,forward,palm,thumb,scale){
 const result={};
 // Grip height and piecewise radius of the outer wall, from foot to rim.
 const shapes=[
  [.039,[[-.09,.04],[-.084,.04],[-.084,.004],[0,.004],[.064,.042],[.135,.034]]],
  [.009,[[-.054,.044],[.054,.05]]],
  [.001,[[-.033,.034],[.033,.038]]],
  [.012,[[-.063,.044],[.063,.05]]],
  [.018,[[-.089,.044],[.089,.05]]],
  [.016,[[-.07,.045],[-.062,.045],[-.062,.005],[.04,.008],[.1,.078]]],
  [-.008,[[-.16,.054],[.055,.054],[.16,.019],[.25,.021]]]
 ];
 const v=center.clone();
 for(let i=0;i<shapes.length;i++){
  const [rise,wall]=shapes[i];
  const base=center.clone().multiplyScalar(.82).addScaledVector(thumb,rise*scale);
  let edge=0,rim=0;
  for(const p of vertices){
   v.copy(p).sub(base);
   const z=v.dot(forward)/scale,x=v.dot(palm)/scale,y=v.dot(thumb)/scale;
   for(let j=1;j<wall.length;j++){
    const [lo,r0]=wall[j-1],[hi,r1]=wall[j];
    if(y<lo-.003||y>hi+(i===1?.014:.003))continue;
    const r=(hi===lo?Math.max(r0,r1):r0+(r1-r0)*clamp((y-lo+.003)/(hi-lo)))+.002;
    if(Math.abs(z)<r){
     const limit=x+Math.sqrt(r*r-z*z);
     if(y>hi+.003)rim=Math.max(rim,limit);
     else edge=Math.max(edge,limit);
    }
   }
  }
  result[i===6?'bottle':i]=base.addScaledVector(palm,(Math.max(edge,Math.min(edge+.007,rim))+(i===0?.003:.001))*scale);
 }
 return result;
}
function sip(a,T,ik,i,f,seated=false,fill=1,reach=0,meeting=null){
 const rig=a.rigs.get(a.current);if(!rig?.head)return;
 const obj=prop(a,T,i),mouth=new T.Vector3();
 const pulse=(lo,hi,ramp)=>ease((f-lo)/ramp)*ease((hi-f)/ramp);
 const up=i===5?pulse(.01,.99,.21)*(.68+.32*ease((f-.28)/.16)):pulse(i===0?.11:.015,.995,i===2?.32:.29);
 const tilt=i===5?pulse(.41,.78,.15):i===4?pulse(.26,.52,.12)+pulse(.51,.76,.12):pulse(i===0?.4:.29,.74,.15);
 const swirl=i===0||i===1?pulse(0,.31,.11):0;
 const nod=.085*up-[.18,.19,.28,.09,.24,.14][i]*tilt;
 a.barBones??=[];a.barBones.push([rig.head,rig.head.quaternion.clone()]);
 const axis=new T.Vector3(1,0,0).applyQuaternion(a.root.getWorldQuaternion(new T.Quaternion())).applyQuaternion(rig.head.parent.getWorldQuaternion(new T.Quaternion()).invert());
 rig.head.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,nod));
 a.mouth(rig,mouth);a.root.worldToLocal(mouth);
 if(a.current==='rene')mouth.copy(a.root.worldToLocal(rig.head.getWorldPosition(new T.Vector3()))).add(new T.Vector3(0,.002,.006).applyAxisAngle(new T.Vector3(1,0,0),nod));
 obj.rotation.set(-[.93,.89,1.19,.47,.97,.73][i]*tilt,0,swirl*.18*Math.sin(f*33));
 const lip=new T.Vector3(0,[.134,.053,.034,.128,.088,.1][i],-([.034,.049,.036,.047,.05,.077][i])).applyQuaternion(obj.quaternion);
 const target=new T.Vector3(-.207+swirl*.025*Math.sin(f*24),seated?1.008+(a.grandeHigh?.29:0)-a.root.position.y:1.075+swirl*.058,(seated?.371:.32)+swirl*.032*Math.cos(f*24));
 target.lerp(mouth.sub(lip),up);
 const arc=4*up*(1-up);
 target.z+=.128*arc;target.x-=.056*arc;
 target.y+=.014*Math.sin(f*12)*arc;
 if(i===5)target.z+=.2*pulse(.06,.43,.13);
 target.lerp(meeting||new T.Vector3(0,1.22,.58),reach);
 obj.position.copy(arm(a,T,ik,false,target,obj,i,up)||target);
 if(obj.fill){obj.fill.scale.y=Math.max(.001,fill*(1-.79*ease((f-.49)*3)));obj.fill.position.y=.033*obj.fill.scale.y}
 return obj;
}
function bottle(a,T,ik,t=-1,meeting=null){
 const obj=prop(a,T,'bottle'),pour=ease((t-.05)/.65)*ease((2.12-t)/.55);
 const grip=new T.Vector3(.29,1+.03*Math.sin((a.barClock||0)*4),.26).lerp(new T.Vector3(.04,1.34,.34),pour);

 obj.rotation.set(-.15*(1-pour),-.035*pour,-.15+2.06*pour);
 grip.z+=.05*Math.sin(pi*pour);
 obj.position.copy(arm(a,T,ik,true,grip,obj,'bottle',pour)||grip);
 if(t<0)return;
 const cup=sip(a,T,ik,0,0,false,ease((t-.67)/.91),ease((t-1.94)/.55),meeting);
 if(!cup)return;
 const tip=new T.Vector3(0,.248,0).applyQuaternion(obj.quaternion).add(obj.position);
 const end=cup.position.clone();end.y+=.05;
 const line=prop(a,T,'stream');
 line.scale.x=line.scale.z=ease((t-.64)/.13)*ease((1.6-t)/.11);
 line.visible=t>.64&&t<1.6;
 line.position.lerpVectors(tip,end,.5);line.scale.y=tip.distanceTo(end);
 line.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tip.sub(end).normalize());

}
// Withdraw from the stem first, then ease the elbow back into the idle clip.
function withdraw(a,T,ik,f){
 const rig=a.rigs.get(a.current);
 if(!rig?.grip)return;
 const start=rig.releaseAt;
 if(!start)return;
 const back=ease(f/.86),down=ease((f-.18)/.82);
 const target=start.clone().lerp(new T.Vector3(-.25,1.05,.14),back);
 target.x-=.055*Math.sin(Math.PI*f);
 arm(a,T,ik,false,target);
 for(const [bone,base] of a.barBones.slice(-3))bone.quaternion.slerp(base,down);
}
// Positions use the same local coordinates as the tables and chairs above.
const floorX=X+7,floorZ=Z-7;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const turn=(a,b,step)=>a+Math.max(-step,Math.min(step,Math.atan2(Math.sin(b-a),Math.cos(b-a))));
function partyLayout(){
 const seats=[];
 function table(x,z,ids){
  const group=seats.length;
  ids.forEach((id,j)=>{
   const side=j%2?1:-1,offset=j<2?.41:-.41;
   seats.push({id,group,x:x+offset,z:z+side*.68,yaw:(side<0?0:pi)+side*Math.sign(offset)*.16,seat:true});
  });
 }
 table(13.8,-5.3,['bernie','rene','josip']);
 table(5.3,-8.55,['thao','freako','timbojones']);
 table(11.3,-8.55,['beck','rodach','keiti']);
 table(16.2,-1.71,['amir','genji','tim']);
 for(const [id,x,side] of [['bianca',4.92,1],['jj',4.92,-1],['wera',5.71,1]]){
  seats.push({id,x,z:-1.62+side*.67,yaw:side>0?pi:0,group:12,seat:true,high:true});
 }
 function circle(points){
  const group=seats.length;
  const cx=points.reduce((s,p)=>s+p[1],0)/points.length,cz=points.reduce((s,p)=>s+p[2],0)/points.length;
  for(const [id,x,z] of points)seats.push({id,x,z,yaw:Math.atan2(cx-x,cz-z),group,seat:false});
 }
 circle([['alina',1.14,-5.42],['pippo',1.11,-6.52],['jona',2.24,-6.77]]);
 circle([['josh',6.16,-4.53],['thorsten',7.67,-4.54]]);
 circle([['darja',10.13,-4.56],['jimmy',11.99,-4.66],['aloisa',11.94,-3.76],['antoinette',10.58,-3.77]]);
 return seats;
}
function centroLayout(){
 const spots=[];
 function stools(xs,z,yaw){
  const group=spots.length;
  for(const x of xs)spots.push({x,z,yaw,group,seat:true,high:true});
 }
 stools([1.15,2.13,3.11],1.09,pi);stools([4.09,5.07],1.09,pi);
 stools([9.43,10.41],1.09,pi);stools([11.39,12.37,13.35],1.09,pi);
 stools([2.2,3.16,4.12],4.83,0);stools([10.9,11.86],4.83,0);
 function circle(points){
  const group=spots.length;
  const cx=points.reduce((s,p)=>s+p[0],0)/points.length,cz=points.reduce((s,p)=>s+p[1],0)/points.length;
  for(const [x,z] of points)spots.push({x,z,yaw:Math.atan2(cx-x,cz-z),group,seat:false,high:false});
 }
 circle([[1.3,2.8],[2.3,2.38],[2.5,3.45]]);
 circle([[12,3.6],[11.95,2.5]]);
 circle([[4.5,2.8],[5.4,3.24]]);
 circle([[9.1,2.66],[10.1,3.18]]);
 return spots;
}
// One shared team, just like the other Bravo regulars. Each seat plan
// specifies a staff position, then a clear guest approach on the customer side.
function newStaff(g,Regular){
 return [
  ['stabo','Stabo',[5.15,.85,5.15,1.95],[4.25,-.78,4.25,-1.89]],
  ['maxBravo','Max',[5.55,-6.74,5.46,-4.34],[6.73,6.42,6.73,4.98]],
  ['louisBravo','Louis',[11.12,-6.74,11.12,-4.48],[7.81,6.42,7.81,4.98]]
 ].map(([model,name,grande,centro])=>{
  const actor=new Regular(model,floorX+grande[0],.14,floorZ+grande[1],0,0);
  g.scene.add(actor.group);
  g.addNpcTarget({
   key:'bravo:'+model,root:actor.avatar.root,
   get here(){return actor.ready&&actor.group.visible},
   get down(){return actor.knock.active},
   feet:p=>p.set(...actor.pos),hit:(...args)=>actor.hit(...args)
  });
  return {actor,name,grande,centro};
 });
}
function setVenue(p,centro){
 if(p.centro===centro)return;
 for(const m of p.staff){
  const [x,z,cx,cz]=centro?m.centro:m.grande;
  const ox=centro?centroX:floorX,oz=centro?centroZ:floorZ;
  const src=m.actor.src;
  Object.assign(src.pos,{x:ox+x,z:oz+z});Object.assign(src.prev,src.pos);
  src.facing=centro?pi:0;
  m.aisle={x:ox+cx,z:oz+cz};
 }
 p.centro=centro;p.visit=null;p.chat=null;p.next=p.time+3;p.chatAt=p.time+1;
 if(p.caption)p.caption.visible=false;
 p.groups.clear();
 const layout=centro?centroLayout():null;
 for(const m of p.list){
  m.grande??={home:m.home,high:m.high,yaw:m.yaw,seat:m.seat,group:m.group};
  const src=m.actor.src,wasHigh=m.high;
  if(centro){
   const spot=layout[m.index]??{x:.75+(m.index-25)*.85,z:4.15,yaw:pi,high:false,group:25,seat:false};
   m.home={x:centroX+spot.x,z:centroZ+spot.z};
   m.high=spot.high;m.seat=spot.seat;m.yaw=spot.yaw;m.group=spot.group;
  }else Object.assign(m,m.grande);
  if(m.high!==wasHigh)src.pos.y+=m.high?.29:-.29;
  if(!p.groups.has(m.group))p.groups.set(m.group,[]);
  p.groups.get(m.group).push(m);
  m.peer=null;m.served=false;m.elapsed=.1;atHome(m);
 }
}
function makeParty(g,Regular,playable,customers,female){
 const ids=new Set([...playable(),...customers.filter(([id])=>female(id)).map(([id])=>id)]);
 ids.delete('marlon');ids.delete('max'); // Max is working, not in the standing group.
 const list=[],groups=new Map();
 function place(h){
  if(!ids.delete(h.id))return;
  const x=floorX+h.x,z=floorZ+h.z;
  const actor=new Regular(h.id,x,h.high?.43:.14,z,h.yaw,0);
  const index=list.length;
  const member={id:h.id,actor,home:{x,z},yaw:h.yaw,seat:!!h.seat,high:!!h.high,
   group:h.group,index,drink:index<2?1:(index*5+2)%drinks.length,
   elapsed:0,on:false,served:false};
  list.push(member);
  if(!groups.has(h.group))groups.set(h.group,[]);
  groups.get(h.group).push(member);
  g.scene.add(actor.group);
  g.addNpcTarget({
   key:'bravo:'+h.id,root:actor.avatar.root,female:female(h.id),
   get here(){return actor.ready&&actor.group.visible},
   get down(){return actor.knock.active},
   feet:p=>p.set(...actor.pos),hit:(...args)=>actor.hit(...args)
  });
 }
 for(const spot of partyLayout())place(spot);
 // Spare tables accept new characters when the selection screen grows.
 const empty=[[2.28,-8.55],[8.3,-8.55],[14.3,-8.55],[16.55,-8.55],[11.4,-1.71],[13.8,-1.71],[16.2,-5.3]];
 let n=0;
 for(const id of ids){
  const j=Math.floor(n/4),[x,z]=empty[j],d=n%2?1:-1;
  place({id,x:x+(n%4<2?.41:-.41),z:z+d*.68,yaw:d>0?pi:0,seat:true,group:30+j});n++;
 }
 const walkers=list.filter(m=>!m.seat);
 // Alternate groups along the counter instead of emptying one conversation.
 walkers.sort((a,b)=>groups.get(a.group).indexOf(a)-groups.get(b.group).indexOf(b));
 return {friends:patioGuests(g,Regular),pair:0,patioTime:0,staff:newStaff(g,Regular),list,groups,walkers,index:0,loading:0,time:0,next:3,visit:null,spoken:0,chatAt:1,served:0};
}
function loadGuest(p,m,activate){
 const a=m.actor;
 activate(a.model);if(p)p.loading++;
 a.load().then(()=>{
  // Each Regular needs Josh to retarget clips, but never changes characters afterwards.
  if(a.model!=='josh'){
   a.avatar.rigs.get('josh')?.model.removeFromParent();
   a.avatar.rigs.delete('josh');
  }
  const rig=a.avatar.rigs.get(a.model);
  if(!rig)return;
  rig.model.traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=false;
   // Body motion remains inside this expanded bind-pose volume.
   if(o.isSkinnedMesh){
    o.computeBoundingSphere();o.boundingSphere.radius*=2;
    o.frustumCulled=true;
   }
  });
  m.elbow=rig.model.getObjectByName('LeftForeArm');
  m.upper=rig.model.getObjectByName('LeftArm');
  m.spine=rig.model.getObjectByName('Spine1')||rig.model.getObjectByName('Spine');
 }).catch(err=>console.warn('Bravo Grande: '+a.model,err)).finally(()=>{if(p)p.loading--});
}

// Aisles are derived from the actual colliders, including the columns and stools.
// Only search when a guest sets out. Compress the route into clear sight lines.
function route(g,party,member,goal,host){
 const start=member.actor.src.pos;
 const people=party.list.filter(m=>m!==member&&!m.seat&&m.on).map(m=>m.home);
 if(host)people.push(host);
 if(g.grandeRegular?.group.visible)people.push(g.grandeRegular.src.pos);
 if(distance(g.player.pos,start)>.7&&distance(g.player.pos,goal)>.7)people.push(g.player.pos);
 const obstacles=(party.centro?g.centro:g.grande).obstacles;
 function clear(x,z){
  if(party.centro){
   if(x<centroX+.48||x>centroX+14.02||z<centroZ+.48||z>centroZ+7.22)return false;
  }else if(x<floorX+.62||x>floorX+17.39||z<floorZ-9.48||z>floorZ-.75)return false;
  for(const [cx,cz,w,d] of obstacles)if(Math.abs(x-cx)<w+.31&&Math.abs(z-cz)<d+.31)return false;
  for(const p of people)if((p.x-x)**2+(p.z-z)**2<.65**2)return false;
  return true;
 }
 function straight(a,b){
  const count=Math.ceil(distance(a,b)/.09);
  for(let i=1;i<=count;i++)if(!clear(a.x+(b.x-a.x)*i/count,a.z+(b.z-a.z)*i/count))return false;
  return true;
 }
 if(!clear(goal.x,goal.z))return null;
 if(straight(start,goal))return [goal];
 const queue=[{x:start.x,z:start.z,col:0,row:0}],seen=new Set([0]);
 for(let i=0;i<queue.length;i++){
  const a=queue[i];
  if(distance(a,goal)<.38&&straight(a,goal)){
   const points=[goal];
   for(let q=a;q;q=q.prev)points.push(q);
   const path=[];
   for(let k=points.length-1;k>0;){
    let j=0;
    while(j<k-1&&!straight(points[k],points[j]))j++;
    path.push({x:points[j].x,z:points[j].z});k=j;
   }
   return path;
  }
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const col=a.col+dx,row=a.row+dz,key=col+row*256;
   if(seen.has(key))continue;
   seen.add(key);
   const x=start.x+col*.2,z=start.z+row*.2;
   if(clear(x,z))queue.push({x,z,col,row,prev:a});
  }
 }
 return null;
}
function atHome(m){
 const src=m.actor.src;
 Object.assign(src.pos,m.home);Object.assign(src.prev,src.pos);
 src.facing=m.yaw;src.speed=0;src.state='idle';
}
function startVisit(g,p){
 if(!inGrande(g)||g.serving||g.mode!=='playing'||g.busy){p.next=p.time+.65;return}
 const guest=p.walkers[p.index++%p.walkers.length];
 if(!guest?.on||guest.gift||guest.actor.knock.active){p.next=p.time+.38;return}
 for(let i=0;i<p.staff.length;i++){
  const server=p.staff[(p.served+i)%p.staff.length],goal=server.aisle;
  if(server.actor.model==='stabo'||!available(server)||g.barTalk?.server===server||distance(goal,g.player.pos)<.77)continue;
  const origin=server.actor.src.pos,path=route(g,p,guest,goal,origin);
  if(!path)continue;
  p.visit={guest,server,host:server.actor.avatar,centro:p.centro,origin,path,trail:[guest.home],phase:'go',t:0,wait:0};
  guest.served=false;
  return;
 }
 p.next=p.time+1.6;
}
function goBack(g,p,v){
 // Retrace the known clear route even if another player now occupies a waypoint.
 v.phase='back';v.path=v.trail.reverse();v.t=0;
}
function stepVisit(g,p,dt){
 if(!dt)return;
 if(!p.visit&&p.time>=p.next&&p.walkers.length)startVisit(g,p);
 const v=p.visit;if(!v)return;
 const {guest:m,server,origin}=v,a=m.actor,src=a.src,pos=src.pos;
 if(!m.on){atHome(m);p.visit=null;p.next=p.time+2;return}
 if(v.phase!=='back'&&(!available(server)||a.knock.active||m.gift||!inGrande(g)||g.busy||
    g.serving?.server===server||g.barTalk?.server===server||distance(server.aisle,g.player.pos)<.62))goBack(g,p,v);
 if(a.knock.active||m.gift){src.speed=0;src.state='idle';return}
 Object.assign(src.prev,pos);
 if(v.phase==='go'||v.phase==='back'){
  const dest=v.path[0],d=distance(pos,dest);
  const yaw=Math.atan2(dest.x-pos.x,dest.z-pos.z);
  src.facing=turn(src.facing,yaw,dt*5.7);
  const speed=1.05*Math.max(0,Math.cos(yaw-src.facing))*Math.min(1,.32+distance(pos,v.path.at(-1))*2.2);
  const step=Math.min(d,speed*dt),k=step/Math.max(.0001,d);
  const next={x:pos.x+(dest.x-pos.x)*k,z:pos.z+(dest.z-pos.z)*k};
  if(distance(next,g.player.pos)<.58&&distance(next,g.player.pos)<distance(pos,g.player.pos)&&v.wait<1.6){
   src.speed=0;src.state='idle';v.wait+=dt;return;
  }
  Object.assign(pos,next);src.speed=speed;src.state=speed>.05?'walk':'idle';
  if(d>step+.001)return;
  v.path.shift();
  if(v.path.length){if(v.phase==='go')v.trail.push(dest);return}
  src.speed=0;src.state='idle';
  if(v.phase==='back'){
   p.visit=null;p.next=p.time+5+(p.served*3.71)%5;return;
  }
  v.phase='face';v.t=0;
 }
 src.facing=turn(src.facing,Math.atan2(origin.x-pos.x,origin.z-pos.z),6*dt);
 v.t+=dt;
 if(v.phase==='face'&&v.t>=.78){v.phase='pour';v.t=0}
 if(v.phase==='pour'&&v.t>=handover&&!m.served){m.served=true;m.drink=0;p.served++}
 if(v.phase==='pour'&&v.t>=5.85)goBack(g,p,v);
}
// Speakers exchange short lines in turn. Only the nearest conversation is subtitled.
// One beat per speaker. Keep the two original actors, including hit targets.
const banter=[
 ['Hebst du mir den Platz frei?', 'Für dich sogar den ganzen Abend.'],
 ['Du schaust schon wieder so.', 'Ich mag, wenn du lachst.'],
 ['Noch eine Runde Bowling?', 'Nur wenn du mich gewinnen lässt.'],
 ['Kommst du öfter hierher?', 'Seit du hier bist, ja.'],
 ['Ich hab den besten Platz hier.', 'Weil ich neben dir bin?'],
 ['Du bist heute ganz schön charmant.', 'Heute? Ich übe seit Wochen.']
];
function flirt(p,f,t){
 const i=p.flirtCount??0;
 p.flirtCount=(i+1)%banter.length;
 return {duo:i%2?[t,f]:[f,t],lines:banter[i]};
}
function crush(a,b){
 return a==='freako'&&b==='thao'||a==='thao'&&b==='freako';
}
export function foxCorner(g,f){
 const walkers=g.foxStrollers.find(d=>d.cast.models[0]==='thao');
 const nodes=walkers?.path.nodes;
 // Last point of the quiet side branch, away from the door and the stairs.
 if(!nodes?.[7]||!nodes[6]||!f.w.nodes[7])return;
 const [x,z]=nodes[7],dx=nodes[6][0]-x,dz=nodes[6][1]-z;
 const d=Math.hypot(dx,dz);if(d<.78)return;
 const scale=Math.min(1,1.08/d);
 const [lx,lz]=f.w.nodes[7],[nx,nz]=f.w.nodes[6];
 const yaw=Math.atan2(nx-lx,nz-lz);
 f.w.placeAt(7,yaw);f.syncBody();f.allowOut=false;
 // A finished greeting or recovery must not start a walk to the next bar node.
 f.w.pickTarget=function(){this.state='idle';this.t=2;this.facing=yaw};
 // A single, jitter-free spot lets the normal walker continue running its
 // knockdown, player substitution and animation code without drifting.
 walkers.path={...walkers.path,nodes:[[x+dx*scale,z+dz*scale]],edges:[]};
 walkers.cast.jitter=0;
 g.foxPair={f,walkers,yaw,face:Math.atan2(-dx,-dz),next:0};
}
export function foxFlirt(g,T,locked){
 const p=g.foxPair;if(!p)return;
 const {f,walkers}=p,w=f.w,m=walkers.list[0],now=g.clock;
 if(p.caption)p.caption.visible=false;
 if(w.state==='idle'||w.state==='drink'){w.t=Math.max(w.t,.5);w.facing=p.yaw}
 if(g.inside!==f.bar||!m){p.chat=null;return}
 const a=m.avatar;
 if(!m.knock.active&&!locked(a.root))m.src.facing=p.face;
 if(!f.present||f.outside||f.goneT>0||w.state==='down'||m.knock.active||
    !f.view.skull||!walkers.hereAt(0)||a.current!=='thao'||a.gone||
    locked(f.view.root)||locked(a.root)||g.mode!=='playing'||g.busy||
    w.state==='talk'||Talk.listening(g)||g.askReply>0||
    g.gifts?.some(k=>k.receiver===a.root||k.receiver===f.view.root)||
    Math.abs(g.player.pos.y-m.src.pos.y)>1.45||distance(g.player.pos,m.src.pos)>4.4){
   p.chat=null;return;
 }
 if(!p.chat&&now>=p.next){
   p.chat={...flirt(p,'freako','thao'),at:now};p.next=now+14;
 }
 const c=p.chat;if(!c)return;
 const t=now-c.at;
 if(t<0||t>=5.3){p.chat=null;return}
 const i=t<2.65?0:1,u=(t%2.65)/2.65,alpha=ease(8*u)*ease(7*(1-u));
 const isF=c.duo[i]==='freako',head=a.rigs.get('thao')?.head;
 if(!head)return;
 const nod=Math.sin(u*pi*2)*alpha;
 a.lvTurnBone(head,new T.Vector3(Math.cos(p.face),0,-Math.sin(p.face)),(isF?.12:.055)*nod);
 a.lvTurnBone(head,new T.Vector3(Math.sin(p.face),0,Math.cos(p.face)),.085*alpha);
 if(f.view.motion){
   f.view.motion.save(f.view.skull);
   f.view.skull.rotateX((isF?.065:.105)*nod);
 }
 bubble(g,p,T,isF?f.view.skull:head,c.lines[i],alpha);
}
export function pairHello(g,person,gap){
 if(!crush(g.avatar.current,person.id))return false;
 if(g.personReply?.key===person.key&&g.clock-g.personReply.start<gap)return true;
 const freako=person.id==='freako';
 const lines=freako?['Thao, ich hab dir den Platz freigehalten.','Noch eine Runde? Diesmal nur wir zwei.','Du bist mein Lieblingsgrund, hier zu sein.']:
   ['Na, Freako. Schon auf mich gewartet?','Du schuldest mir noch einen Tanz.','Setz dich zu mir, du Charmeur.'];
 const index=g.pairGreeting??0;
 g.pairGreeting=(index+1)%lines.length;
 g.personReply={id:person.id,key:person.key,start:g.clock,until:g.clock+2.7};
 person.guest?.talk(g.player.pos.x,g.player.pos.z,2.7);
 g.ui.toast(person.name+' · '+lines[index]);
 return true;
}

const chats=[
 ['Wer hat den Song angemacht?', 'Marlon. Schon zum dritten Mal.'],
 ['Nachher noch ins Fox?', 'Ja, ich ruf uns ein Taxi.'],
 ['Was trinkst du?', 'Heute bleib ich bei Wein.'],
 ['Kennst du den hier?', 'Warte auf den Refrain!'],
 ['Der nächste geht auf mich.', 'Dann auf Bravoville!'],
 ['Noch ein Espresso?', 'Nur wenn du auch einen nimmst.'],
 ['Heute mit der Tram zurück?', 'Die 420? Viel Glück!'],
 ['Wo wart ihr vorher?', 'Nur kurz im Russian Cousin.']
];
function speech(g,p,T,who,words,alpha){
 const root=who.actor.avatar;
 const head=root.rigs.get(root.current)?.head;
 if(head)bubble(g,p,T,head,words,alpha);
}
function bubble(g,p,T,head,words,alpha){
 let tag=p.caption;
 if(!tag){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=96;
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  tag=p.caption=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
  tag.scale.set(2.12,.265,1);tag.renderOrder=6;g.scene.add(tag);
 }
 if(words!==p.line){
  p.line=words;
  const ctx=tag.material.map.image.getContext('2d');
  ctx.clearRect(0,0,768,96);ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 40px Arial';ctx.lineJoin='round';ctx.lineWidth=10;ctx.strokeStyle='#211516';
  ctx.strokeText(words,384,48,738);ctx.fillStyle='#fff7e2';ctx.fillText(words,384,48,738);
  tag.material.map.needsUpdate=true;
 }

 head.getWorldPosition(tag.position);tag.position.y+=.72;
 tag.material.opacity=alpha;tag.visible=true;
}
function conversations(g,p,T){
 if(p.caption)p.caption.visible=false;
 let best=4.5,nearest;
 for(const [id,members] of p.groups){
  const present=members.filter(m=>m.on&&!m.gift&&!m.actor.knock.active&&m!==p.visit?.guest);
  const paired=present.length>=2&&crush(present[0].id,present[1].id);
  if(paired&&present.length>2)present.length=2;
  const duration=2.8+(id%5)*.136;
  const beat=(p.time+id*.727)/duration;
  const speaker=present[Math.floor(beat)%present.length];
  for(const m of members){
   m.speaks=present.length>1&&m===speaker;
   m.beat=beat%1;
   m.peer=present.length<2?null:m===speaker?present[(Math.floor(beat)+1)%present.length]:speaker;
   if(!m.peer||!present.includes(m))continue;
   const d=distance(m.home,g.player.pos);
   if(d<best){best=d;nearest=present}
  }
 }
 // Give the player the floor while a guest responds. Seated guests turn
 // their head and gesture without getting up or losing their place.
 const reply=Talk.listening(g);
 if(reply?.key.startsWith('bravo:')&&inGrande(g)){
  const m=p.list.find(m=>m.actor.model===reply.id);
  if(m?.on&&!m.gift&&!m.actor.knock.active&&m!==p.visit?.guest){
   m.peer={home:g.player.pos};m.speaks=true;m.beat=(g.clock-reply.start)/(reply.until-reply.start);
  }
  p.chat=null;return;
 }
 if(!inGrande(g)||g.mode!=='playing'||g.serving||station(g)||g.busy){p.chat=null;return}
 if(!p.chat&&nearest&&p.time>=p.chatAt){
  if(crush(nearest[0].id,nearest[1].id)){
   const f=nearest.find(m=>m.id==='freako'),t=nearest.find(m=>m.id==='thao');
   p.chat={at:p.time,...flirt(p,f,t)};
  }else{
  const i=p.spoken++%nearest.length;
  p.chat={at:p.time,duo:[nearest[i],nearest[(i+1)%nearest.length]],lines:chats[(p.spoken-1)%chats.length]};
  }
  p.chatAt=p.time+12;
 }
 const c=p.chat;if(!c)return;
 const t=p.time-c.at;
 if(t>5.3||c.duo.some(m=>!m.on||m.gift||m.actor.knock.active||m===p.visit?.guest||distance(m.home,g.player.pos)>5.6)){
  p.chat=null;return;
 }
 const idx=t<2.65?0:1,f=(t%2.65)/2.65;
 const speaker=c.duo[idx],listener=c.duo[1-idx];
 speaker.peer=listener;listener.peer=speaker;speaker.speaks=true;listener.speaks=false;
 speaker.beat=listener.beat=f;
 speech(g,p,T,speaker,c.lines[idx],ease(f*9)*ease((1-f)*7));
}
function gesture(m,T){
 if(!m.peer)return;
 const a=m.actor.avatar,rig=a.rigs.get(a.current);
 if(!rig?.head)return;
 const from=m.home,to=m.peer.home,angle=Math.atan2(to.x-from.x,to.z-from.z);
 const yaw=a.root.rotation.y,look=Math.max(-.57,Math.min(.57,turn(yaw,angle,1)-yaw));
 const f=m.beat,w=ease(f*4)*ease((1-f)*4),beat=Math.sin(f*pi*4+m.index)*w;
 const up=new T.Vector3(0,1,0),right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const together=crush(m.id,m.peer.id);
 if(together){
   const tilt=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
   a.lvTurnBone(rig.head,tilt,(m.speaks?.05:-.105)*w);
   if(m.spine)a.lvTurnBone(m.spine,right,.065*w);
 }
 if(m.spine)a.lvTurnBone(m.spine,up,(together?.52:.24)*look+.055*beat);
 a.lvTurnBone(rig.head,up,.72*look+.065*beat);
 a.lvTurnBone(rig.head,right,m.speaks?.065*beat:.13*ease((f-.52)*7)*ease((.96-f)*7)*Math.sin(f*22));
 if(m.speaks&&m.elbow&&m.upper){
  a.lvTurnBone(m.upper,right,-.36*w+.07*beat);
  a.lvTurnBone(m.elbow,right,-.74*w-.15*beat);
  a.lvTurnBone(m.elbow,up,-.24*w+.14*beat);
 }
}
// The Grande island is too deep for a direct hand-to-hand pass. Set down the
// selected glass, slide it along the worktop, then lift it into the receiving hand.
// All transient props belong to the existing rigs and are reused on later orders.
const glassBase=[.09,.057,.036,.066,.092,.069];
function across(ticket,a,T,ik,t,i,centro){
 const server=ticket.server,h=server.actor.avatar,src=server.actor.src.pos;
 const dir=centro?-1:1,top=(centro?1.21:1.283)+glassBase[i];
 const x=src.x-.14*dir;
 const set=new T.Vector3(x,top,src.z+dir*.46);
 // Slide towards an off-centre buyer, staying on the clear part of the top.
 const reach=centro?.44:.64,side=ticket.origin?Math.max(-reach,Math.min(reach,ticket.origin.x-src.x)):0;
 const edge=new T.Vector3(x+side,top,centro?centroZ+5.838:floorZ-5.155);
 const slide=ease((t-.73)/.50),lift=ease((t-1.19)/.31);
 if(t<handover){
  const obj=prop(h,T,i);
  obj.rotation.set(0,0,0);
  const target=h.root.worldToLocal(set.clone());
  const rise=ease(t/.48);
  target.x-=.10*(1-rise);
  target.z-=.23*(1-rise);
  target.y+=.10*Math.sin(rise*pi);
  if(t<.93){
   const push=arm(h,T,ik,false,target.clone().lerp(h.root.worldToLocal(edge.clone()),slide),obj,i,.45);
   if(push&&t<.57)set.lerp(h.root.localToWorld(push),1-ease((t-.36)/.21));
   h.rigs.get(h.current).releaseAt=target;
  }else if(t<1.38)withdraw(h,T,ik,(t-.93)/.45);
  const point=set.lerp(edge,slide);
  if(t>.94){
   const to=a.root.worldToLocal(edge.clone());
   const target=new T.Vector3(-.25,.95,.16).lerp(to,ease((t-.94)/.31));
   const hand=arm(a,T,ik,false,target,undefined,i);
   if(hand)point.lerp(a.root.localToWorld(hand),lift);
  }
  obj.position.copy(h.root.worldToLocal(point));
  if(obj.fill){obj.fill.scale.y=1;obj.fill.position.y=.033}
 }
 if(t>=handover){
  const f=clamp((t-handover)/drinks[i][3]);
  const receive=1-ease((t-handover)/.50);
  sip(a,T,ik,i,f,false,1,receive,receive?a.root.worldToLocal(edge):null);
 }
}
function serveGuest(v,T,ik){
 across(v,v.guest.actor.avatar,T,ik,v.t,0,v.centro);
}
// One group follows the active Bravo venue. Reuse the four rigs across rotations.
function patioGuests(g,Regular){
 return ['lisa','elena','nia','aisha'].map((id,index)=>{
  const actor=new Regular(id,0,.14,0,0,0);
  actor.group.visible=false;
  g.addNpcTarget({key:'bravo:'+id,root:actor.avatar.root,female:true,patio:true,
   get here(){return actor.ready&&actor.group.visible},get down(){return actor.knock.active},
   feet:p=>p.set(...actor.pos),hit:(...args)=>actor.hit(...args)});
  return {actor,id,index};
 });
}
function patio(g,p,dt,activate,T,close){
 const host=p.staff.find(m=>m.actor.model==='stabo'),center=host.actor.src.pos;
 const dir=p.centro?-1:1;
 if(!close){for(const m of p.friends)m.actor.group.visible=false;return}
 const ready=i=>p.friends.slice(i,i+2).every(m=>m.actor.ready);
 const next=2-p.pair;
 for(const m of p.friends){
  if(!m.actor.loading&&(p.patioTime>=110||m.index<2))loadGuest(null,m,activate);
 }
 if(ready(p.pair)&&available(host))p.patioTime+=dt;
 if(p.patioTime>=120-1e-8&&ready(next)){
  p.pair=next;p.patioTime=0;
 }
 for(const m of p.friends){
  const a=m.actor,src=a.src,side=m.index%2?1:-1;
  if((m.index&2)!==p.pair||!a.ready||a.avatar.current!==m.id){
   a.group.visible=false;continue;
  }
  const x=center.x+side*.97,z=center.z+dir*.42;
  const yaw=Math.atan2(center.x-x,center.z-z);
  if(!a.group.visible||m.venue!==p.centro){
   Object.assign(src.pos,{x,z});Object.assign(src.prev,src.pos);
   src.facing=yaw;m.venue=p.centro;
  }
  src.facing=turn(src.facing,yaw+.14*Math.sin(p.time*.91+m.index),dt*2);
  a.update(dt,true,0);
  if(a.avatar.nameTag)a.avatar.nameTag.visible=!inGrande(g);
  if(a.knock.active||a.avatar.gone||g.gifts?.some(k=>k.receiver===a.avatar.root))continue;
  m.home=src.pos;m.peer={id:'stabo',home:center};
  m.speaks=Math.floor(p.time/3)%3===m.index%2;m.beat=p.time/3%1;
  gesture(m,T);
 }
}
function cigarette(a,T){
 if(a.barProps.has('cigarette'))return a.barProps.get('cigarette');
 const group=new T.Group();
 function part(z,length,color){
  const mesh=new T.Mesh(new T.CylinderGeometry(.005,.005,length,10),new T.MeshBasicMaterial({color}));
  mesh.rotation.x=pi/2;mesh.position.z=z;group.add(mesh);return mesh;
 }
 part(-.022,.045,0xd78c42);part(.032,.064,0xfff8ec);
 group.ember=part(.065,.005,0xff7733);
 const shape=new T.SphereGeometry(1,7,5);
 group.puffs=Array.from({length:12},()=>{
  const puff=new T.Mesh(shape,new T.MeshBasicMaterial({color:0xe8e5de,transparent:true,depthWrite:false}));
  group.add(puff);return puff;
 });
 a.root.add(group);a.barProps.set('cigarette',group);return group;
}
// Use Stabo's articulated hands. In hand coordinates +Z points along the
// metacarpals and +Y towards the index finger, on either side.
function patioHand(a,rig,T,ik,side,wrist,forward,thumb,pole,curls){
 const V=T.Vector3,Q=T.Quaternion;
 const frame=(z,y)=>{
  z.normalize();
  const x=y.cross(z).normalize();
  return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z));
 };
 rig.patioHands??={};
 let h=rig.patioHands[side];
 if(!h){
  const bone=n=>rig.model.getObjectByName(side+n);
  const chain=['Arm','ForeArm','Hand'].map(bone),hand=chain[2];
  const fingers=['Index','Middle','Ring','Pinky','Thumb'].map(n=>[1,2,3].map(i=>bone('Hand'+n+i)));
  const at=b=>hand.worldToLocal(b.getWorldPosition(new V()));
  const basis=frame(at(fingers[1][0]),at(fingers[0][0]).sub(at(fingers[3][0]))).invert();
  h=rig.patioHands[side]={chain,hand,fingers,basis};
 }
 const root=a.root.getWorldQuaternion(new Q()),pose=frame(forward,thumb);
 const world=root.clone().multiply(pose);
 a.barBones??=[];
 for(const b of h.chain)a.barBones.push([b,b.quaternion.clone()]);
 ik(...h.chain,a.root.localToWorld(wrist),pole.applyQuaternion(root));
 h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(new Q()).invert().multiply(world).multiply(h.basis));
 const axis=new V(0,1,0).applyQuaternion(world);
 for(let i=0;i<5;i++){
  for(let j=0;j<3;j++){
   const b=h.fingers[i][j];
   if(i===4&&side==="Left"&&j===0)a.lvTurnBone(b,new V(0,0,1).applyQuaternion(world),.54);
   a.lvTurnBone(b,axis,curls[i][j]);
  }
 }
 return h;
}
// The mesh uses one texture for skin and clothes. Select the fabric in
// bind space so sleeves keep their colour even when the arms move.
export function dressStabo(avatar,centro){
 const model=avatar.model;
 if(!model||avatar.current!=='stabo')return;
 let outfit=avatar.staboOutfit;
 if(outfit?.model!==model){
  const body=model.getObjectByName('geometry_0');
  if(!body?.isSkinnedMesh)return;
  const brown=body.material,black=brown.clone();
  black.name='Stabo · Centro';
  black.onBeforeCompile=(shader,renderer)=>{
   brown.onBeforeCompile(shader,renderer);
   shader.vertexShader='varying vec3 staboBind;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n staboBind=position;');
   shader.fragmentShader='varying vec3 staboBind;\n'+shader.fragmentShader.replace(
    '#include <map_fragment>',`#include <map_fragment>
    float sideDist=abs(staboBind.x);
    float collar=1.458+0.082*smoothstep(0.055,0.12,sideDist);
    if(staboBind.y<collar && sideDist<0.695 && staboBind.y>0.09){
     float lightness=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
     float cloth=lightness/(1.0+6.0*lightness);
     diffuseColor.rgb=vec3(0.185,0.195,0.215)*cloth;
    }`);
  };
  black.customProgramCacheKey=()=>brown.customProgramCacheKey()+'-stabo-centro-1';
  outfit=avatar.staboOutfit={model,body,brown,black};
 }
 outfit.body.material=centro?outfit.black:outfit.brown;
}
function staboPose(a,T,ik,t){
 const rig=a.rigs.get('stabo');
 if(!rig?.head||!rig.hand)return;
 const phase=t%7.4,up=ease((phase-.6)/1.15)*ease((4.25-phase)/1.2);
 const v=(...p)=>new T.Vector3(...p);
 const local=b=>a.root.worldToLocal(b.getWorldPosition(v()));
 const glass=prop(a,T,1);
 const left=patioHand(a,rig,T,ik,'Left',v(.25,1.16+.013*Math.sin(t*1.6),.195),
  v(-.27,.04,1),v(0,1,0),v(.32,-1,-.55),
  [[-.43,-.69,-.38],[-.50,-.73,-.42],[-.43,-.65,-.42],[-.19,-.52,-.34],[-.54,-.30,-.24]]);
 glass.rotation.y=1.6;glass.position.copy(local(left.hand)).add(v(-.084,.002,.066));
 const cig=cigarette(a,T);cig.visible=true;
 const mouth=v();a.mouth(rig,mouth);a.root.worldToLocal(mouth);
 mouth.add(v(0,-.087,.059));
 const wrist=v(-.25,1.035+.018*Math.sin(t*1.7),.155).lerp(mouth.clone().add(v(-.121,-.113,.017)),up);
 wrist.z+=.35*up*(1-up);
 const angle=-.78+1.66*up;
 const right=patioHand(a,rig,T,ik,'Right',wrist,
  v(.12+.62*up,Math.sin(angle),Math.cos(angle)-.68*up),v(-.18,Math.cos(angle),-Math.sin(angle)),
  v(-.34,-1,-.52+.79*up),
  [[.09,.15,.13],[.12,.18,.16],[.58,.85,.46],[.72,.88,.53],[-.14,-.18,-.21]]);
 const gap=local(right.fingers[0][1]).lerp(local(right.fingers[1][1]),.5);
 cig.position.copy(gap);
 cig.rotation.set(.28,-.97+.46*up,0);
 cig.ember.material.color.setRGB(1,.06+.36*up,.015);
 const inv=cig.quaternion.clone().invert();
 cig.puffs.forEach((q,i)=>{
  const exhale=i>=6,age=exhale?(phase-3.1-(i-6)*.12)/1.65:(t*.8+i/6)%1;
  q.visible=age>=0&&age<1;if(!q.visible)return;
  const drift=.04*Math.sin(t*2+age*6);
  q.position.set(drift*age+.08*age,age*(exhale?.31:.44),age*(exhale?.54:.06));
  if(exhale)q.position.add(mouth).sub(cig.position);
  q.position.applyQuaternion(inv);
  if(!exhale)q.position.z+=.067;
  q.scale.setScalar((exhale?.032:.009)+age*(exhale?.11:.056));
  q.material.opacity=(exhale?.19:.14)*(1-age);
 });
}

function guests(g,dt,Regular,activate,T,ik,playable,customers,female){
 const near=g.bravoBlock&&here(g.player.pos)&&g.inside<0;
 const entering=g.cabTrip?.end===stop;
 let p=g.grandeParty;
 if(!near&&!entering){
  if(p?.active){
   p.active=false;p.chat=null;p.next=p.time+3;
   if(p.caption)p.caption.visible=false;
   for(const m of [...p.staff,...p.friends]){m.actor.group.visible=false;m.actor.group.removeFromParent()}
   for(const m of p.list){m.actor.group.visible=m.on=false;m.actor.group.removeFromParent();atHome(m)}
   p.visit=null;
  }
  return;
 }
 if(!p){
  p=g.grandeParty=makeParty(g,Regular,playable,customers,female);
  g.grandePair=p.list.slice(0,2).map(m=>m.actor);
 }
 if(!p.active)for(const m of [...p.staff,...p.friends,...p.list])if(!m.actor.group.parent)g.scene.add(m.actor.group);
 p.active=true;
 setVenue(p,centroSide(g));
 const playerIds=new Set([g.avatar.current,...g.duel.shown.filter(inDistrict).map(peer=>peer.foe.wanted)]);
 const close=near&&distance(g.player.pos,p.centro?centroMiddle:{x:floorX+9,z:floorZ-5})<31;
 if(close)p.time+=dt;
 for(const m of p.staff){
  const a=m.actor;
  if(!a.loading)loadGuest(null,m,activate);
  const on=close&&a.ready&&a.avatar.current===a.model;
  m.gift=on&&g.gifts?.some(k=>k.receiver===a.avatar.root);
  a.update(dt,on,0);
  if(!on)continue;
  const avatar=a.avatar;
  if(a.model==='stabo')dressStabo(avatar,p.centro);
  if(avatar.nameTag)avatar.nameTag.visible=a.model==='stabo'?!inGrande(g):inGrande(g);
  if(available(m)){
   const service=g.serving?.server===m?g.serving:null;
   const visit=p.visit?.server===m?p.visit:null;
   const customer=visit&&!service&&visit.phase!=='back'?visit.guest.actor.src.pos:g.player.pos;
   const pos=a.src.pos,angle=(customer.x-pos.x)*(p.centro?-1:1);
   const social=a.model==='stabo'&&!service&&distance(pos,customer)>1.65;
   const turnTo=social ? .54*Math.sin(p.time*1.05) : distance(pos,customer)<3.2 ? Math.max(-.55,Math.min(.55,angle*.48)) : 0;
   m.turn=(m.turn||0)+(turnTo-(m.turn||0))*(1-Math.exp(-7*dt));
   const rig=avatar.rigs.get(a.model);
   if(rig?.head){
    avatar.barBones??=[];avatar.barBones.push([rig.head,rig.head.quaternion.clone()]);
    const phase=p.time%7.4;
    const steady=a.model==='stabo' ? ease((phase-.55)/1.1)*ease((4.3-phase)/1.1) : 0;
    avatar.lvTurnBone(rig.head,new T.Vector3(0,1,0),m.turn*(1-steady));
    if(service&&service.time<.6)avatar.lvTurnBone(rig.head,new T.Vector3(1,0,0),.18*Math.sin(pi*service.time/.6));
   }
   if(a.model==='stabo')staboPose(avatar,T,ik,p.time);
  }
 }
 patio(g,p,dt,activate,T,close);
 for(const m of p.list){
  const a=m.actor,eligible=!playerIds.has(a.model);
  if(eligible&&!a.loading&&p.loading<(g.mobile?2:3))loadGuest(p,m,activate);
  m.on=eligible&&close&&a.ready&&a.avatar.current===a.model;
  m.gift=m.on&&g.gifts?.some(k=>k.receiver===a.avatar.root);
  if(!m.on)a.group.visible=false;
 }
 if(!close){
  if(p.caption)p.caption.visible=false;
  if(p.visit){atHome(p.visit.guest);p.visit=null}
  return;
 }
 stepVisit(g,p,dt);
 conversations(g,p,T);
 for(const m of p.list){
  if(!m.on)continue;
  const a=m.actor,avatar=a.avatar,src=a.src,v=p.visit?.guest===m?p.visit:null;
  m.elapsed+=dt;
  const d=distance(src.pos,g.player.pos);
  const hz=(d<4.2?24:d<9?15:10)*(g.mobile?.7:1);
  if(!v&&!m.gift&&!a.knock.active&&a.group.visible&&m.elapsed<1/hz-.001)continue;
  const elapsed=m.elapsed;m.elapsed=0;
  avatar.grandeHigh=m.high;
  avatar.sitting=m.seat&&!a.knock.active;
  if(!v){
   const peer=m.peer?.home;
   let yaw=peer&&!m.seat?Math.atan2(peer.x-m.home.x,peer.z-m.home.z):m.yaw;
   if(peer&&crush(m.id,m.peer.id))yaw=turn(m.yaw,Math.atan2(peer.x-m.home.x,peer.z-m.home.z),.66);
   src.facing=turn(src.facing,yaw,elapsed*2);
  }
  a.update(elapsed,true,0);
  if(avatar.nameTag)avatar.nameTag.visible=d<6.2&&!avatar.gone&&inGrande(g);
  if(!a.knock.active&&!avatar.gone&&!m.gift){
   if(!v)gesture(m,T);
   if(v?.phase==='pour')serveGuest(v,T,ik);
   else if(!v||v.phase==='back'&&m.served){
    const cycle=9.6+(m.index%7)*1.32;
    const t=(p.time+m.index*4.137)%cycle;
    // Let a sip finish when another guest takes a turn speaking.
    if(t<m.lastSip||m.lastSip===undefined)m.skipSip=m.speaks;
    m.lastSip=t;
    const f=!v&&!m.skipSip&&t<drinks[m.drink][3]?t/drinks[m.drink][3]:0;
    sip(avatar,T,ik,m.drink,f,m.seat);
   }
  }
  releaseGrip(avatar);
 }
}
export function carry(a,dt,T,ik){
 if(a.current==='marlon'&&!a.gone&&!a.knock?.active){a.barClock=(a.barClock||0)+dt;bottle(a,T,ik)}
}
export function service(g,dt,Regular,activate,T,ik,playable,customers,female){
 dt=g.mode==='playing'?Math.min(dt,.1):0;
 guests(g,dt,Regular,activate,T,ik,playable,customers,female);
 const a=g.avatar,m=g.grandeRegular;
 let s=g.serving;
 if(s){
  const waiting=s.server&&s.time<handover;
  const pouring=s.free&&s.time<pourTime;
  const interrupted=s.house?waiting&&(!available(s.server)||!g.grandeParty?.active||
    s.centro!==g.grandeParty.centro||inGrande(g)||distance(s.server.actor.src.pos,g.player.pos)>1.95||
    distance(s.origin,g.player.pos)>1.35):(waiting||pouring)&&(!inGrande(g)||s.centro!==inCentro(g)||
   (waiting?(!available(s.server)||distance(s.origin,g.player.pos)>1.35):
    (!marlonHere(g,s.centro)||distance(m.src.pos,g.player.pos)>(s.centro?1.42:1.75))));
  if(a.gone||a.knock?.active||interrupted||g.mode==='title'){
   if(waiting&&!s.house)g.wallet.refund(s.price);
   s=g.serving=null;g.drinkLock=0;
  }else s.time+=dt;
 }
 carry(a,dt,T,ik);
 let meet;
 if(m?.group.visible&&!m.knock.active){
  m.avatar.barClock=g.grandeParty?.time||0;
  if(s?.free&&s.time<pourTime+.6){
   // Share the handover point, then leave it fixed while the hands separate.
   if(s.time<pourTime||!s.transfer){
    s.transfer=m.avatar.root.getWorldPosition(new T.Vector3()).lerp(a.root.getWorldPosition(new T.Vector3()),.5);
    s.transfer.y+=1.36;
   }
   meet=s.transfer;
  }
  const reach=meet&&m.avatar.root.worldToLocal(meet.clone());
  bottle(m.avatar,T,ik,reach&&s.time<pourTime?s.time:-1,reach);
  if(reach){
   const rig=m.avatar.rigs.get(m.avatar.current);
   if(s.time<pourTime)rig.releaseAt=reach;
   else withdraw(m.avatar,T,ik,(s.time-pourTime)/.6);
  }
 }
 if(s){
  const f=(s.time-(s.free?pourTime:s.server?handover:0))/s.len;
  if(f>=1)g.serving=null;
  else if(s.free&&f<0){
   if(meet&&s.time>1.92){
    const reach=ease((s.time-1.92)/.58);
    arm(a,T,ik,false,new T.Vector3(-.25,.88,.12).lerp(a.root.worldToLocal(meet.clone()),reach));
   }
  }else{
   if(s.house){
    if(f>=0)sip(a,T,ik,0,f,false,1,1-ease(f*6));
   }else if(s.server)across(s,a,T,ik,s.time,s.i,s.centro);
   else sip(a,T,ik,s.i,f,false,1,s.free?1-ease(f*6):0,meet&&a.root.worldToLocal(meet.clone()));
   if(f>.4&&!s.used){
    s.used=true;const units=drinks[s.i][2];
    if(units)g.alcohol.shot(units);
    g.sound.play('gulp');
   }
  }
 }
 releaseGrip(a);
 if(m?.group.visible)releaseGrip(m.avatar);
 for(const member of g.grandeParty?.staff||[])if(member.actor.group.visible)releaseGrip(member.actor.avatar);
 panel(g);
}

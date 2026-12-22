// A separate street block in the same physics world. North is -Z.
const X=1600,Z=1600,pi=Math.PI;
export const here=p=>Math.abs(p.x-X)<120&&Math.abs(p.z-Z)<120;
const stop={x:X-2,z:Z,dx:0,dz:-1,travel:28};
export function rank(p){
  // Approach on the other lane if someone is standing right on the rank.
  return Math.abs(p.x-stop.x)<1.5 ? {...stop,x:X+2}:stop;
}
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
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
  const curb=0xb9b2a1,white=0xf5ebce,ink=0x293345,red=0x8e302a;
  box(17,-.28,0,66,.56,72,0x53535a,true);
  box(-6,.06,0,4,.12,60,curb,true);
  for(const s of [-1,1]){
    box(24,.06,s*17,40,.12,26,curb,true);
    for(let i=0;i<8;i++)box(0,.01,s*(6+i*3),.12,.02,1.3,white);
    for(let i=0;i<6;i++)box(5.5,.012,s*(.57+i*.56),2,.024,.27,white);
    box(0,8,s*26,18,16,.4,ink,true);
    for(let j=0;j<3;j++)box(0,1.1+j*.3,s*25.76,14,.12,.08,j===1?white:red);
  }
  for(let i=0;i<11;i++)box(9+i*3,.01,0,1.4,.02,.12,white);
  box(42,8,0,.4,16,14,ink,true);
  const palette=[0xe9bd88,0xb7bdac,0xe0a295,0xebd8b7];
  function house(x,z,dir,k){
    const side=dir===0,h=13+k%3*3;
    function part(u,y,v,w,b,d,c,solid){
      box(x+(side?v:u),y,z+(side?u:v*dir),side?d:w,b,side?w:d,c,solid);
    }
    part(0,h/2,-5,12,h,10,palette[k%4],true);
    part(0,h,-5,12.3,.46,10.6,ink);
    part(0,3.8,.12,12,.24,.34,white);
    part(0,1.85,.02,11.98,3.7,.1,k===0?red:ink);
    for(let u=-4.5;u<6;u+=3){
      part(u,1.52,.11,2.38,2.8,.1,0x415968);
      part(u,2.79,.18,2.4,.09,.07,0xf6cb78);
      for(let y=5.6;y<h;y+=3){
        part(u,y,.06,1.55,2,.16,white);
        part(u,y,.16,1.29,1.78,.08,(k+u+y)%4<1?0xf6cb78:0x415968);
        part(u,y,.22,.07,1.8,.05,white);
      }
    }
  }
  for(let i=0;i<3;i++){if(i>0)house(19+12*i,-7,1,i);house(13+12*i,7,-1,i+2)}
  for(let i=-2;i<=2;i++)house(-8,12*i,0,i+5);
  // Close the rear courtyards past the playable side street.
  for(const side of [-1,1])box(19,7,side*22.2,24,14,10.4,0xc0ad98,true);
  for(const z of [-5,5])for(const x of [14,23,34]){
    box(x,1.85,z,.13,3.7,.13,ink,true);
    box(x,3.87,z,.48,.5,.48,0xffdb94);
    box(x,4.2,z,.68,.16,.68,ink);
  }
  function sign(label,x,y,z,w,h,angle,background){
    const c=document.createElement('canvas');c.width=1024;c.height=160;
    const ctx=c.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,1024,160);
    ctx.strokeStyle=ctx.fillStyle='#ffefc5';ctx.lineWidth=5;ctx.strokeRect(8,8,1008,144);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 104px Georgia, serif';
    ctx.fillText(label,512,83,960);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    m.position.set(x,y,z);m.rotation.y=angle;root.add(m);
  }
  grande(g,T,root);
  sign('BRAVOVILLE',-7.72,3.1,0,7,1,pi/2,'#192d47');
  sign('BRAVOVILLE',41.72,3,0,8,1.3,-pi/2,'#192d47');
  for(const [color,list] of batches){
    const mesh=new T.InstancedMesh(cube,new T.MeshStandardMaterial({color}),list.length);
    list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.receiveShadow=true;root.add(mesh);
  }
  g.scene.add(root);g.bravoBlock=root;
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
  const title=document.createElement('div');title.id='cab-title';title.textContent=label;
  title.style.opacity='0';document.body.append(title);
  const from=g.dispatch.target,side=end===stop?-1:1;
  const hero=g.avatar.root,prefix=hero.getObjectByName('mixamorigHips')?'mixamorig':'';
  const bones=[];
  for(const [joint,amount,stride] of [['Spine',.42,0],['LeftUpLeg',-.88,.47],['RightUpLeg',-.88,-.47],['LeftLeg',1.14,.36],['RightLeg',1.14,-.36],['LeftArm',-.38,-.28],['RightArm',-.38,.28]]){
    const bone=hero.getObjectByName(prefix+joint);
    if(bone)bones.push({bone,amount,stride,q:new T.Quaternion()});
  }
  // The vehicle is a single mesh. An articulated rear panel masks the sill as the passenger turns out.
  if(!g.cabDoor){
    const hinge=g.cabDoor=new T.Group();
    function part(y,h,c){
      const m=new T.Mesh(new T.BoxGeometry(.074,h,1.08),new T.MeshStandardMaterial({color:c}));
      m.position.set(0,y,-.54);hinge.add(m);
    }
    part(.66,.68,0xefe4c4);part(1.17,.35,0x344354);part(1.37,.05,0xefe4c4);
    g.taxi.group.add(hinge);
  }
  g.cabDoor.visible=false;g.cabDoor.position.set(side*.88,0,-.02);
  g.cabTrip={time:0,from,end,side,title,bones,pos:new T.Vector3(),rot:new T.Quaternion(),out:new T.Vector3(),arrived:false};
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
  g.player.teleport(k.out.x,k.out.y,k.out.z,false);
  g.player.facing=Math.atan2(p.dx,p.dz)+k.side*pi/2;
  g.cam.yaw=g.player.facing+pi;g.cam.pitch=.18;
}
export function tick(g,dt){
  const k=g.cabTrip,t=k.time+=dt;
  if(t>=1.55&&!k.arrived)arrive(g,k);
  const p=k.arrived?k.end:k.from,a=Math.atan2(p.dx,p.dz);
  const approach=clamp((2.95-t)/1.4),depart=clamp((t-4.45)/1.25);
  const dist=k.arrived?-Math.min(11,p.path?.[0]?.travel??p.travel)*approach**2+12*depart**2:3.1*t*t;
  const speed=k.arrived?15*approach+19*depart:6.2*t;
  g.taxi.place(p.x+p.dx*dist,p.z+p.dz*dist,a,speed);
  const fixed=g.cam.fixed;
  if(!k.arrived){
    point(fixed.pos,p,0,1.32,dist-.98);point(fixed.look,p,0,1.17,dist+6);
  }else{
    point(fixed.pos,p,k.side*(p===stop?5.4:3.35),1.65,2.85+1.4*depart);
    point(fixed.look,p,k.side*(.6+depart),1,.38*dist*(1-depart)-.48);
  }
  k.title.style.opacity=String(ease((t-1.04)/.4)-ease((t-1.72)/.42));
  if(t>=2.95&&t-dt<2.95)g.sound.play('carDoor');
  if(t>=4.39&&t-dt<4.39)g.sound.play('carDoor');
  g.cabDoor.visible=t>=2.95&&t<4.4;
  g.cabDoor.rotation.y=-k.side*1.18*(ease((t-2.95)/.38)-ease((t-4.04)/.36));
  if(t>=5.7)finish(g);
}
export function draw(g){
  const k=g.cabTrip,t=k.time,hero=g.avatar.root;
  if(t<3.19)return g.renderer.render(g.scene,g.cam.camera);
  const u=ease((t-3.19)/1.09),bend=1-ease((t-3.31)/.62),step=Math.sin(2*pi*u);
  k.pos.copy(hero.position);k.rot.copy(hero.quaternion);
  hero.visible=true;
  point(hero.position,k.end,k.side*(.87+.78*u),.03-.36*bend+.05*Math.abs(step),-.68+.13*u);
  hero.rotation.set(.19*bend,g.player.facing-k.side*.64*bend,0,'YXZ');
  for(const b of k.bones){
    b.q.copy(b.bone.quaternion);b.bone.rotateX(b.amount*bend+b.stride*step);
  }
  try{g.renderer.render(g.scene,g.cam.camera)}
  finally{
    for(const b of k.bones)b.bone.quaternion.copy(b.q);
    hero.visible=false;hero.position.copy(k.pos);hero.quaternion.copy(k.rot);
  }
}
export function finish(g){
  const k=g.cabTrip;
  if(!k.arrived)arrive(g,k);
  k.title.remove();g.cabDoor.visible=false;g.cabTrip=null;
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
  const solid=(x,y,z,w,h,d)=>g.physics.addBox(X+7+x,.12+y,Z-7+z,w/2,h/2,d/2);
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
      chair(x+s*.41,z+d*.68,false,d);wine(x+s*.27,.8,z+d*.13);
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
  g.grande={room,lights,mirror,metal:materials.metal,T};
}
export function update(g,dt){
  const r=g.grande,p=g.player.pos,x=p.x-X-7,z=p.z-Z+7;
  const near=here(p);
  g.bravoBlock.visible=near;
  for(const lamp of r.lights)lamp.visible=near;
  if(!near)return;
  if(!r.captured&&g.renderer.isWebGLRenderer){
    const T=r.T,target=new T.WebGLCubeRenderTarget(g.mobile?64:128);
    const eye=new T.CubeCamera(.08,36,target);eye.position.set(X+14.5,2.34,Z-11.35);
    eye.update(g.renderer,g.scene);
    for(const mat of [r.metal,r.mirror]){mat.envMap=target.texture;mat.needsUpdate=true}
    r.captured=target;
  }
  for(const {pivot,side} of g.grandeDoors){
    const dist=side?Math.hypot(x-.24,z+1.57):Math.hypot(x-1.57,z+.24);
    const angle=(side?1:-1)*(dist<2.1?1.54:0);
    pivot.rotation.y+=(angle-pivot.rotation.y)*(1-Math.exp(-11*dt));
  }
}

// A single regular at the rounded end of the bar. The opening to the aisle stays clear.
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
  const visible=near&&g.avatar.current!=='marlon'&&
    !g.duel.shown.some(peer=>peer.foe.wanted==='marlon');
  if(visible&&!actor.loading){
    activate('marlon');
    actor.load().catch(error=>console.warn('Bravo Grande: Marlon',error));
  }
  actor.update(dt,visible&&actor.avatar.current==='marlon',0);
}

// Both original MP3 streams in order. Native looping keeps the long track
// out of the decoded sound-effect cache, especially on mobile.
export function inGrande(g){
  if(!g.bravoBlock||g.inside>=0||g.cabTrip)return false;
  const p=g.player.pos;
  return p.x>X+7.28&&p.x<X+24.82&&p.z<Z-7.28&&p.z>Z-16.82&&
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

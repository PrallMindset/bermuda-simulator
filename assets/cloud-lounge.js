// Coordinates in metres, relative to the top of the two circular decks.
// The world builder also uses this layout for seats, collision and animation.
function makeCloudLounge(T,parent,g,seats,radius) {
  const centre=[952,526], root=new T.Group();
  root.name="Bath On Clouds • Lounge";
  root.position.set(g.x(centre),.305,g.z(centre));
  root.rotation.y=Math.PI;
  parent.add(root);
  const plan=(x,z)=>[centre[0]-g.px(x),centre[1]-g.px(z)];
  const obstacle=(x,z,w,d,y)=>g.rect(plan(x,z),[1,0],w,d,0,y,"#120820",{hidden:true,collide:true});
  const stage=(plan,x,forward)=>{

    // Six overlapping chords avoid invisible square corners on the decks.
    for(const angle of Array.from({length:6},(_,i)=>i*Math.PI/6)){
      g.rect(plan(x,0),[Math.cos(angle),Math.sin(angle)],radius*1.929,radius*.522,
        0,.3,"#100918",{hidden:true,collide:true});
    }
    const pole=g.pose(plan(x,0),.3,forward,{});
    pole.clubYaw=pole.facing;
    return pole;
  };
  const poles=[-1,1].map(side=>stage(plan,side*1.968,[0,-1]));
  const booths=[];
  for(const side of [-1,1]){
    for(const offset of [2.34,4.32,7.36,9.34,11.32,13.3,15.28]){
      const x=offset*side;
      booths.push(x);
      obstacle(x,-3.49,1.93,.78,.465);
      obstacle(x,-3.75,1.93,.215,1);
      obstacle(x,-2.89,.57,.53,.87);
      // Stand beside the candle table, facing the show.
      for(const dx of [-.725,.725]){
        seats.one(plan(x+dx,-3.39),[0,-1],0,.47,[0,-1],.79,.72);
      }
    }
  }
  // Coordinates for each side stage use its pole as origin, +Z into the room.
  const wings=[
    [227,670,-1,292,'West gallery'], [1496,612,1,1431,'East gallery'],
    [708,1360,-1,782,'Casino'], [1049,1034,1,979,'Spielzimmer']
  ].map(([x,z,side,back,name],i)=>{
    const point=[x,z], anchor=new T.Group();
    anchor.name='Bath On Clouds • '+name;
    anchor.position.set(g.x(point),.305,g.z(point));
    anchor.rotation.y=side*Math.PI/2;
    parent.add(anchor);
    const at=(u,v)=>[x+g.px(side*v),z-g.px(side*u)];
    const pole=stage(at,0,[side,0]);
    pole.model=i%2?'dancer2':'dancer1';
    pole.startFrame=[396,264,805,688][i];
    poles.push(pole);
    const depth=Math.abs(g.x([back,z])-g.x(point))-.12;
    const bench=.48-depth;
    const couches=i<2?[]:[-4.72,-2.74,2.74,4.72];
    for(const u of couches){
      const solid=(v,w,d,h)=>g.rect(at(u,v),[0,1],w,d,0,h,'#200c15',{hidden:true,collide:true});
      solid(bench,1.94,.78,.465);
      solid(bench-.26,1.94,.22,1);
      solid(bench+.6,.57,.53,.87);
      for(const dx of [-.725,.725]){
        seats.one(at(u+dx,bench+.10),[side,0],0,.47,[side,0],.79,.72);
      }
    }
    return {anchor,side,x,z,depth,bench,couches,pole,name,
      local:(a,b)=>[side*(g.z(point)-g.z([a,b])),side*(g.x([a,b])-g.x(point))]};
  });
  // The upstairs art is instantiated once, when the club is first visited.
  let logo=null,render=null;
  return {root,poles,wings,
    setLogo(image){logo=image},
    update(clock,performers,observer){
      if(!render)render=buildCloudLounge(T,root,booths,poles,radius,logo,wings);
      render(clock,performers,observer);
    }
  };
}

// Bake the repeated solids and light cards into a handful of draw calls.
// Keep the four animated beams and the two contact shadows separate.
function batchLounge(T,root) {
  const buckets=new Map();
  for(const mesh of root.children.slice()){
    if(!mesh.isMesh||mesh.userData.live)continue;
    const mat=mesh.material;
    const key=[mat.map?.uuid,mat.blending,mat.transparent,mat.opacity,mat.side,mesh.renderOrder].join('/');
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(mesh);
  }
  for(const meshes of buckets.values()){
    const first=meshes[0];
    if(meshes.length<2)continue;
    const pieces=[];
    for(const m of meshes){
      m.updateMatrix();
      const geo=m.geometry.applyMatrix4(m.matrix);
      const n=geo.attributes.position.count;
      const colors=new Float32Array(3*n);
      for(let j=0;j<n;j++)m.material.color.toArray(colors,3*j);
      geo.setAttribute('color',new T.BufferAttribute(colors,3));
      pieces.push(geo);
      root.remove(m);
    }
    const material=first.material.clone();
    material.color.set(0xffffff);
    material.vertexColors=true;
    const mesh=new T.Mesh(Ve(pieces,false),material);
    mesh.name='Club • '+(first.material.map?.name||'Furniture');
    mesh.renderOrder=first.renderOrder;
    root.add(mesh);
    for(const m of meshes){m.geometry.dispose();m.material.dispose()}
  }
}

function buildCloudLounge(T,scene,booths,poles,radius,logo,wings) {
 const seed=2147;let n=seed;
 const rand=()=>((n=n*16807%2147483647)/2147483647);
 const pi=Math.PI;
 function tx(can){
   const t=new T.CanvasTexture(can);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;
 }
 function mat(c,op=1){
   return new T.MeshBasicMaterial({toneMapped:false,fog:false,...(typeof c==='string'?{color:c}:{map:c,transparent:op<1,opacity:op,depthWrite:op===1})});
 }
 function add(parent,geo,x,y,z,c,op=1){
   const m=new T.Mesh(geo,c?.isMaterial?c:mat(c,op));m.position.set(x,y,z);parent.add(m);return m
 }
 function sheet(parent,x,y,z,w,h,c,op=1){return add(parent,new T.PlaneGeometry(w,h),x,y,z,c,op)}
 function box(parent,x,y,z,w,h,d,c){return add(parent,new T.BoxGeometry(w,h,d),x,y,z,c)}
 function cylinder(parent,x,y,z,r,h,c,k=48){
   return add(parent,new T.CylinderGeometry(r,r,h,k),x,y,z,c);
 }
 function canvas(w,h,draw){
   const can=document.createElement('canvas'); const scale=w>1024?.5:1;can.width=w*scale;can.height=h*scale;
   const c=can.getContext('2d');c.scale(scale,scale);
   const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
   const gradient=(x,y,x2,y2,values)=>{
    const g=c.createLinearGradient(x,y,x2,y2);
    for(const [i,v] of values.entries())g.addColorStop(i/(values.length-1),v);
    return g;
   };
   const flare=(x,y,w,h,col,op=1)=>{
    c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha=op;
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col+'ff');g.addColorStop(.31,col+'95');g.addColorStop(1,col+'00');rect(-1,-1,2,2,g);c.restore();
   };
   const noise=gain=>{
     // Sparse textile grain, without a full-canvas readback.
     c.fillStyle='rgba(236,186,255,0.07)';
     for(let i=0;i<gain*195;i++)c.fillRect(rand()*w,rand()*h,1.4,1.2);
   };
   draw(c,rect,gradient,flare,noise);
   return tx(can)
 }
 const wall=canvas(2048,1024,(c,rect,grad,flare,noise)=>{
    rect(0,0,2048,1024,grad(0,0,0,1024,['#150c24','#28143e','#4e1943','#120a20']));
    for(let i=0;i<2048;i+=40){
      const o=rand()*6;
      rect(i,0,41,1024,grad(i,0,i+40,0,['#220b2bc6','#511c4a95','#86245793','#300c2f80','#10071fde']));
      rect(i+o,0,2,1024,'#14082265');rect(i+17+o,0,3,1024,'#fc98df12');
    }
    for(let i=0;i<7;i++){
      const x=171+i*302;
      flare(x,839,240,760,i%2?'#4772cf':'#f20d78',.32);
      flare(x,64,114,470,'#341964',.56);
    }
    rect(0,0,2048,1024,grad(0,0,0,1024,['#130a16a8','#100d1600','#46123220','#100314ef']));
    rect(0,878,2048,146,'#150c1b');
    for(let i of [25,72,1948,1995]){
      rect(i,0,16,1024,'#30132a');
      rect(i+3,0,2,1024,'#ab7975');
    }
    noise(6)
 });
 // A continuous curtain along the rear wall, with a matching return at
 // each end. The rear booths sit behind the poles and leave a clear aisle.
 const rear=-3.985;
 for(let j=0;j<6;j++){
   sheet(scene,(j-2.5)*5.666,1.345,rear,5.666,3.3,wall);
 }
 for(const side of [-1,1]){
   const panel=sheet(scene,side*16.94,1.345,-.15,7.7,3.3,wall);
   panel.rotation.y=-pi/2*side;
 }
 sheet(scene,0,2.994,6.45,33.94,20.91,'#120820').rotation.x=pi/2;
 const pink=canvas(128,128,(c,r,g,f)=>f(64,64,65,65,'#ffffff'));
 const light=(x,y,z,w,h,color,op)=>{
   const m=sheet(scene,x,y,z,w,h,pink,op);
   m.material.blending=T.AdditiveBlending;
   m.material.color.set(color);
   m.renderOrder=2;
   return m;
 };
 // Composite the existing Bathpad logotype onto the velvet. 
 const neon=canvas(1024,512,(c,r,g,f)=>{
   if(logo)c.drawImage(logo,52,60,920,392);
   else {
     c.fillStyle='#fff';c.textAlign='center';c.font='italic 64px serif';
     c.fillText('Bath On Clouds',512,166);c.font='bold 92px sans-serif';
     c.fillText('B A T H P A D',512,300);c.font='76px sans-serif';c.fillText('雲の夢',512,400);
   }
   c.globalCompositeOperation='source-in';
   r(0,0,1024,512,g(0,10,0,512,['#fffbff','#ff9be1','#ffc0ef','#fffafa']));
 });
 // Generate the halo at lower resolution, then upsample with the
 // original white lettering on top. No canvas filter support required.
 const small=canvas(128,64,(c,r)=>{
   c.drawImage(neon.image,0,0,128,64);
   c.globalCompositeOperation='source-in';r(0,0,128,64,'#ff47c5');
 });
 const sign=canvas(1024,512,(c,r)=>{
   for(const shift of [21,8]){
     c.globalAlpha=shift===21?.15:.26;
     for(let i=0;i<10;i++){
       c.drawImage(small.image,shift*Math.cos(i*.6283),shift*Math.sin(i*.6283),1024,512);
     }
   }
   c.globalAlpha=1;c.drawImage(neon.image,0,0);
 });
 light(0,1.765,rear+.08,4.8,2.75,'#ff138e',.43);
 const board=sheet(scene,0,1.765,rear+.15,2.84,1.42,sign,.999);
 board.name='Club • Bathpad';board.renderOrder=3;
 const lamp=canvas(72,72,(c,rect,grad)=>{
   rect(0,0,72,72,grad(0,0,72,0,['#a21b56','#cb3381','#ffbadb','#fff5da','#ffbfda','#f04c94','#a01e66']));
   rect(0,0,72,3,'#ffb9c9');rect(0,69,72,3,'#ffb2b6');
 });
 for(const side of [-1,1]){
   for(const offset of [1.445,2.68,4.33,5.95,7.45,9.43,11.41,13.39,15.37,16.58]){
     if(side>0&&offset>9.65&&offset<14.5)continue; // wall TV
     const x=side*offset, y=1.86, z=rear+.064;
     box(scene,x,1.35,z,.056,3.265,.088,'#88444a');
     sheet(scene,x,1.51,z+.069,.013,2.52,offset>3?'#f886c0':'#b501af');
     light(x,1.58,z+.15,.66,3.36,offset>3?'#ff138e':'#3c83fd',.23);
     box(scene,x,y,z+.09,.145,.635,.066,'#261123');
     cylinder(scene,x,y,z+.19,.067,.41,lamp,16);
     cylinder(scene,x,y-.248,z+.19,.088,.09,'#b65e62',16);
     cylinder(scene,x,y+.226,z+.19,.072,.036,'#e28d7c',16);
     light(x,y,z+.29,1.25,1.84,'#ff138e',.49);
     light(x,y,z+.30,.69,.98,'#ff835a',.21);
   }
 }
 // Copper edging, fluted upholstery, low cocktail tables and candle cups.
 const velvet=canvas(256,128,(c,r,g)=>{
   r(0,0,256,128,'#401027');
   for(let j=0;j<16;j++){
     let x=j*16;
     r(x,0,16,128,g(x,0,x+16,0,['#531131','#811a42','#8a2448','#6e1538','#491029']));
   }
   r(0,0,256,128,g(0,0,0,128,['#f8829c42','#95184b00','#22051b64']));
 });
 function couch(parent,x,z){
   const w=1.94;
   box(parent,x,.065,z,w,.196,.78,'#641938');
   box(parent,x,-.142,z,w-.08,.215,.61,'#160d18');
   box(parent,x,.124,z+.02,w+.003,.038,.759,'#9b3052');
   box(parent,x,.148,z+.02,w-.017,.03,.75,'#792142');
   box(parent,x,.355,z-.26,w,.663,.227,'#451128');
   sheet(parent,x,.355,z-.144,w-.016,.65,velvet);
   box(parent,x,.698,z-.24,w+.019,.022,.18,'#c5816f');
   cylinder(parent,x,-.28,z+.6,.165,.04,'#34172b',20);
   cylinder(parent,x,.11,z+.6,.022,.765,'#855a55',12);
   cylinder(parent,x,.519,z+.6,.344,.065,'#170e1a',32);
   cylinder(parent,x,.556,z+.6,.335,.014,'#87524f',32);
   cylinder(parent,x,.564,z+.6,.315,.008,'#452035',32);
   cylinder(parent,x,.602,z+.6,.04,.092,'#ffd3a7',12);
   const glow=sheet(parent,x,.635,z+.68,.37,.35,pink,.67);
   glow.material.color.set('#ff875a');glow.material.blending=T.AdditiveBlending;glow.renderOrder=2;
 }
 for(const x of booths)couch(scene,x,-3.49);
 // A single tiled floor follows the room outline. Position the reflections
 // under the actual lamps and stage edges so they stay fixed as the camera turns.
 const floor=canvas(2048,1024,(c,rect,grad,flare,noise)=>{
   rect(0,0,2048,1024,'#1c112a');
   for(let j=0;j<39;j++)for(let i=-1;i<34;i++){
     const x=i*64+(j%2)*32,y=j*27;
     rect(x,y,63.4,26.4,grad(0,y,0,y+26,['#281834','#221931','#170f26']));
     rect(x,y,63,1,'#441d43');
   }
   for(const x of booths){
     flare(1024+x*60,57,79,103,'#ee1a75',.27);
   }
   for(const side of [-1,1]){
     flare(1024+side*118,200,155,201,'#ff1694',.51);
     flare(1024+side*220,72,76,184,'#770dc9',.61);
     flare(1024+side*277,135,137,231,'#0e68b0',.41);
     for(const z of [360,760]){
       flare(1024+side*580,z,340,280,side>0?'#472594':'#af144f',.33);
     }
   }
   flare(1024,64,196,265,'#c42165',.21);noise(4);
 });
 sheet(scene,0,-.298,6.43,33.94,20.93,floor).rotation.x=-pi/2;
 const plate=canvas(512,512,(c,rect,grad,flare,noise)=>{
   c.scale(.5,.5);
   rect(0,0,1024,1024,'#231830');
   flare(316,201,544,579,'#9457ab',.66);flare(76,288,531,580,'#f91790',.39);
   flare(858,409,490,643,'#2c81d2',.63);flare(512,488,377,412,'#b96985',.35);
   for(const [r,w,col] of [[510,30,'#110e19'],[491,13,'#362039'],[478,3,'#ae5679'],[472,1.3,'#d39297'],[454,1.9,'#301a2c'],[68,7,'#45243e'],[58,1,'#be92a2']]){
     c.beginPath();c.arc(512,512,r,0,2*pi);c.lineWidth=w;c.strokeStyle=col;c.stroke()
   }
   for(let j=0;j<160;j++){
     let a=j*2*pi/160;
     c.beginPath();c.arc(512+492*Math.cos(a),512+492*Math.sin(a),1.75,0,2*pi);c.fillStyle='#ff8da8';c.fill()
   }
   noise(9);
 });
 const metal=canvas(256,64,(c,rect,grad)=>{
    rect(0,0,256,64,grad(0,0,256,0,['#836382','#dbacd0','#f0f2fd','#6c637f','#92558f','#75244f','#f38cbe','#e6bbd1','#bda7df','#414473','#85d1f6','#8e7d99','#dbcade','#5f3351','#872451','#836382']));
    for(const [x,w,col] of [[23,3,'#fff5fb'],[191,4,'#d6ebff'],[111,2,'#fff5f9']])rect(x,0,w,64,col)
 });
 // One continuous sleeve per deck avoids overlapping coplanar rims.
 const edge=canvas(16,256,(c,r)=>{
   const grad=c.createLinearGradient(0,0,0,256);
   for(const [t,col] of [[0,'#1d0c20'],[.045,'#743950'],[.11,'#bd7687'],
     [.139,'#321326'],[.176,'#450d26'],[.22,'#d41a7b'],[.26,'#ff61b8'],
     [.29,'#ffe5f8'],[.322,'#ff5db9'],[.366,'#e31b79'],[.42,'#752046'],
     [.49,'#29102e'],[.63,'#131020'],[.8,'#0e0a19'],[.845,'#99576a'],
     [.868,'#4c2036'],[.93,'#140c1c'],[1,'#120a1a']])grad.addColorStop(t,col);
   r(0,0,16,256,grad);
 });
 edge.anisotropy=4;
 const waves=[];
 const beam=canvas(128,256,(c,r,g)=>{
   for(let y=0;y<256;y++){
     const w=5+58*y/256;
     r(64-w,y,2*w,1,g(64-w,0,64+w,0,['#fff0','#fff6','#fffc','#fff7','#fff0']));
   }
   c.globalCompositeOperation='destination-in';
   r(0,0,128,256,g(0,0,0,256,['#ffffffd2','#ffffff6e','#ffffff29','#ffffff00']));
 });
 function deck(parent,x,phase){
   const z=0;
   const disk=add(parent,new T.CircleGeometry(radius,112),x,0,z,plate);
   disk.rotation.x=-pi*.5;
   add(parent,new T.CylinderGeometry(radius,radius,.304,112,1,true),x,-.152,z,edge);
   const halo=sheet(parent,x,-.285,z,5.01,5.01,pink,.932);halo.material.color.set('#ff138e');halo.rotation.x=-pi*.5;halo.material.blending=T.AdditiveBlending;
   cylinder(parent,x,1.5,z,.025,3.01,metal,22);
   cylinder(parent,x,2.968,z,.09,.062,metal,22);
   cylinder(parent,x,.01,z,.068,.015,metal,24);
   for(let side of [-1,1]){
     let m=x+side*.86;
     cylinder(parent,m,2.936,z-.26,.11,.14,'#110918',12);
     cylinder(parent,m,2.87,z-.26,.085,.014,side<0?'#ff8fd4':'#81ecff',12);
     const b=sheet(parent,m+side*.258,1.483,z-.308,1.71,2.91,beam,.271);
     b.material.blending=T.AdditiveBlending;b.material.side=T.DoubleSide;
     b.material.color.set(side<0?'#ff3199':'#16a6ff');
     b.renderOrder=4;
     b.rotation.z=side*.178;b.userData.live=true;waves.push({b,side,m,x:phase});
   }
 }
 for(const x of [-1.968,1.968])deck(scene,x,x);
 // Two short-range fills are confined to the performance area. Table,
 // sconce and deck lighting is baked into the surface colours above.
 const fill=new T.PointLight('#ffebf0',40,7,2);
 fill.position.set(.03,2.32,2.18);
 const rim=new T.PointLight('#c3beff',20,5.55,2);
 rim.position.set(.56,2.5,-1.58);
 scene.add(fill,rim);
 const shade=canvas(128,128,(c,r,g,f)=>f(64,64,65,65,'#000000'));
 const shadows=poles.map((pole,i)=>{
   const m=sheet(i<2?scene:wings[i-2].anchor,i<2?(i?1:-1)*1.968:0,.006,0,1.05,.63,shade,.65);
   m.rotation.x=-pi/2;
   m.userData.live=true;
   m.renderOrder=1;
   return m;
 });
 // Build each wing in its own local frame so the renderer can cull it
 // independently. The rugs, valances and sconces share the stage textures.
 const carpet=canvas(256,512,(c,r,g,f,noise)=>{
   r(0,0,256,512,g(0,0,256,0,['#180f23','#45102f','#591737','#42112e','#180f23']));
   for(let j=0;j<=8;j++){
     const y=j*64;
     c.strokeStyle='#8c365348';c.lineWidth=1;
     for(let i=0;i<5;i++){
       c.beginPath();c.moveTo(i*64,y-32);c.lineTo(i*64+32,y);
       c.lineTo(i*64,y+32);c.lineTo(i*64-32,y);c.closePath();c.stroke();
     }
     if(j%2===0)f(128,y,116,76,'#dd1c65',.21);
   }
   for(let i of [19,22,32,223,233,236])r(i,0,1.3,512,'#c67b70');
   for(let k=0;k<8;k++)for(let x of [27,228]){
     c.save();c.translate(x,k*64+32);c.rotate(pi/4);r(-2,-2,4,4,'#e79576');c.restore()
   }
   noise(9);
 });
 const danceFloor=canvas(512,512,(c,r,g,f,noise)=>{
   r(0,0,512,512,'#150c1e');
   for(let j=0;j<20;j++)for(let i=-1;i<8;i++){
     const y=j*26;
     r(i*64+(j%2)*32,y,63,25,g(0,y,0,y+25,['#301935','#25152d','#1b1229']));
   }
   f(93,309,212,224,'#9b145d',.29);f(443,124,212,232,'#3032a7',.23);noise(7)
 });
 function lettering(text){
   return canvas(1024,176,(c,r,g)=>{
     c.textAlign='center';c.textBaseline='middle';
     c.font='bold 95px sans-serif';c.lineJoin='round';
     const name=text.toUpperCase().split('').join(' ');
     for(const [w,col] of [[30,'#ff278227'],[16,'#ff318b40'],[6,'#ff4193aa']]){
       c.strokeStyle=col;c.lineWidth=w;c.strokeText(name,512,92,945);
     }
     c.fillStyle='#ffdee6';c.fillText(name,512,92,945);
     for(const y of [12,162])r(24,y,976,2,'#d58e83');
   });
 }
 // A pair of lit enamel badges marks the two destinations, with the
 // same card and billiard motifs repeated above the respective booths.
 const emblems=['spade','diamond','eight','nine'].map((motif,index)=>
   canvas(256,320,(c,r,g,f)=>{
     const hue=index<2?'#ff9b9e':'#64e5ff';
     const path=(pts,fill,stroke,w=2)=>{
       c.beginPath();c.moveTo(...pts[0]);
       for(let j=1;j<pts.length;j++)c.lineTo(...pts[j]);
       c.closePath();
       if(fill){c.fillStyle=fill;c.fill()}
       if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
     };
     const disc=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,2*pi);c.fillStyle=col;c.fill()};
     f(128,160,127,161,index<2?'#ff3051':'#2270fa',.38);
     for(const d of [0,8,12]){
       path([[128,8+d],[242-d,109],[242-d,211],[128,312-d],[14+d,211],[14+d,109]],
         d?null:g(0,0,219,314,['#200e2a','#40112a','#1a112b']),d===8?hue:'#d79777',d?2.3:4);
     }
     for(const y of [63,257]){
       path([[108,y],[128,y-9],[148,y],[128,y+9]],'#ffd4a0');
       for(const dx of [-33,33])disc(128+dx,y,2.7,hue);
     }
     if(motif==='diamond'){
       path([[128,87],[181,160],[128,233],[75,160]],'#e93365','#ffdbb6',4);
       path([[128,91],[115,158],[79,160]],'#ff8393');
       path([[128,228],[176,160],[115,158]],'#ab144d');
     }else if(motif==='spade'){
       c.beginPath();c.moveTo(128,89);
       c.bezierCurveTo(106,122,66,136,68,168);
       c.bezierCurveTo(69,199,106,210,123,181);
       c.lineTo(108,221);c.lineTo(148,221);c.lineTo(133,181);
       c.bezierCurveTo(150,210,187,199,188,168);
       c.bezierCurveTo(190,136,150,122,128,89);c.closePath();
       c.fillStyle='#ffaf97';c.fill();c.strokeStyle='#fff0c1';c.lineWidth=4;c.stroke();
     }else{
       for(const sign of [-1,1]){
         c.save();c.translate(128,160);c.rotate(sign*.64);r(-3,-93,6,186,'#fac594');r(-4,48,8,45,hue);c.restore();
       }
       disc(128,160,56,hue);disc(128,160,53,'#0c0921');
       if(motif==='nine')r(83,137,90,46,'#ffb631');
       disc(128,160,31,'#fff0ee');c.font='bold 47px sans-serif';c.textAlign='center';c.fillStyle='#1b1229';
       c.fillText(motif==='eight'?'8':'9',128,177);
       disc(109,123,5,'#fff');
     }
   }));
 const titles=[lettering('Casino'),lettering('Spielzimmer')];
 for(const [i,wing] of wings.entries()){
   const {anchor:A,side,local,depth,bench,couches}=wing;
   const hall=i<2, west=side<0;
   const title=titles[i%2];
   const floorLevel=-.297;
   function flat(x,z,w,d,y,texture,angle=0,opacity=1){
     const m=sheet(A,x,y,z,w,d,texture,opacity);
     m.rotation.order='YXZ';m.rotation.x=-pi/2;m.rotation.y=angle;
     return m;
   }
   function glow(x,y,z,w,h,color,amount,angle=0,ground=false){
     const m=ground?flat(x,z,w,h,y,pink,angle,amount):sheet(A,x,y,z,w,h,pink,amount);
     m.rotation.y=angle;m.material.color.set(color);
     m.material.blending=T.AdditiveBlending;m.renderOrder=2;
   }
   function floor(a,b,c,d,runner=false){
     const [x,z]=local((a+c)/2,(b+d)/2);
     const width=(d-b)*.048,length=(c-a)*.048;
     const across=runner&&width<length;
     const w=across?length:width,h=across?width:length;
     const nx=runner?1:Math.max(1,Math.round(w/6)),ny=Math.max(1,Math.round(h/(runner?8:6)));
     for(let u=0;u<nx;u++)for(let v=0;v<ny;v++){
       const dx=w*((u+.5)/nx-.5),dz=h*((v+.5)/ny-.5);
       flat(x+(across?dz:dx),z+(across?dx:dz),w/nx,h/ny,floorLevel+(runner?.004:0),
         runner?carpet:danceFloor,across?pi/2:0);
     }
   }
   // Panels face the occupied side of the wall. A common frame places the
   // trim, light and the reflected pool of colour in register at every turn.
   function panels(ax,az,bx,bz,nx,nz){
     const [x,z]=local((ax+bx)/2,(az+bz)/2);
     const sn=-side*nz,cs=side*nx,yaw=Math.atan2(sn,cs);
     const span=Math.hypot(ax-bx,az-bz)*.048;
     const n=Math.max(1,Math.round(span/5.15)),w=span/n;
     const X=(u,v)=>x+u*cs+v*sn,Z=(u,v)=>z-u*sn+v*cs;
     const bar=(u,v,y,w,h,d,col)=>{box(A,X(u,v),y,Z(u,v),w,h,d,col).rotation.y=yaw};
     for(let j=0;j<n;j++){
       const u=(j+.5-n/2)*w;
       sheet(A,X(u,.12),1.345,Z(u,.12),w+.002,3.3,wall).rotation.y=yaw;
     }
     bar(0,.151,-.128,span,.34,.067,'#200f21');
     bar(0,.198,.032,span,.021,.027,'#b57665');
     bar(0,.165,2.857,span,.22,.11,'#211126');
     bar(0,.232,2.756,span,.031,.019,'#f053a1');
     const lights=Math.max(1,Math.round(span/2.95));
     for(let j=0;j<lights;j++){
       const u=(j+.5-lights/2)*span/lights;
       if(Math.abs(yaw)<.001&&z<0&&Math.abs(u)<1.50)continue;
       if(hall&&cs===-1&&z>5&&Math.abs(X(u,0))<.94)continue;
       if(!hall&&nz===1&&Math.abs(Z(u,0)-(west?13.584:13.968))<2.1)continue;
       bar(u,.172,1.356,.047,2.68,.076,'#985369');
       bar(u,.217,1.35,.014,2.60,.022,'#f79dbe');
       bar(u,.226,1.71,.19,.684,.083,'#38162c');
       cylinder(A,X(u,.30),1.71,Z(u,.30),.071,.485,lamp,14);
       for(const y of [1.435,1.984])cylinder(A,X(u,.30),y,Z(u,.30),.084,.062,'#b86d67',14);
       glow(X(u,.395),1.68,Z(u,.395),1.45,2.8,'#ff168c',.52,yaw);
       glow(X(u,.385),1.68,Z(u,.385),.68,1.22,'#ff964e',.36,yaw);
       glow(X(u,.78),-.283,Z(u,.78),2.7,2.8,j%3===0?'#ab2689':'#f41375',.27,yaw,true);
     }
   }
   function plaque(u,v,y,w,h,texture,angle=0){
     glow(u,y,v,w*1.6,h*1.78,'#ff1980',.41,angle);
     const m=sheet(A,u+.025*Math.sin(angle),y,v+.025*Math.cos(angle),w,h,texture,.999);
     m.rotation.y=angle;m.renderOrder=3;
   }
   function gate(x,z){
     const [u,v]=local(x,z);
     const angle=side*pi/2;
     box(A,u,2.655,v,.19,.633,5.25,'#28102a');
     for(const dy of [2.364,2.91])box(A,u,dy,v,.224,.022,5.23,'#cf796c');
     for(const dv of [-2.49,2.49]){
       box(A,u,1.053,v+dv,.22,2.73,.135,'#462038');
       box(A,u,1.06,v+dv,.065,2.70,.172,'#f16ba8');
     }
     plaque(u+.135*side,v,2.625,2.68,.46,title,angle);
   }
   if(i===0){
     floor(83,327,597,440,true);floor(83,440,195,940,true);floor(195,594,292,746);
     panels(83,327,425,327,0,1);panels(523,327,597,327,0,1);
     panels(195,440,597,440,0,-1);panels(83,327,83,940,1,0);
     panels(195,440,195,594,-1,0);panels(195,746,195,940,-1,0);
     panels(195,594,292,594,0,1);panels(195,746,292,746,0,-1);
     panels(292,594,292,746,-1,0);gate(139,928);
   }else if(i===1){
     floor(1307,332,1638,444,true);floor(1527,444,1638,792,true);floor(1431,536,1527,688);
     panels(1307,332,1638,332,0,1);panels(1307,444,1527,444,0,-1);
     panels(1638,332,1638,792,-1,0);panels(1527,444,1527,536,1,0);panels(1527,688,1527,792,1,0);
     panels(1431,536,1527,536,0,1);panels(1431,688,1527,688,0,-1);
     panels(1431,536,1431,688,1,0);gate(1582.5,780);
   }else if(i===2){
     floor(70,940,782,1740);
     panels(195,940,782,940,0,1);panels(782,940,782,1740,-1,0);
     const [x,z]=local(425,940);
     plaque(x-side*.46,z,1.848,3.75,.65,title,-side*pi/2);
   }else{
     floor(979,792,1690,1235);
     panels(979,792,1527,792,0,1);panels(979,792,979,1235,1,0);
     const [x,z]=local(1340,792);
     plaque(x-side*.46,z,1.848,3.86,.66,title,-side*pi/2);
   }
   if(!hall){
     const positions=west?[-2.44,3.47]:[-3.57,2.50];
     positions.forEach((u,j)=>{
       const m=sheet(A,u,1.61,-depth+.09,1.17,1.46,emblems[(west?0:2)+j],.999);
       m.renderOrder=3;
       glow(u,1.62,-depth+.06,1.68,2.22,west?'#f71b4e':'#355fff',.34);
     });
   }else{
     // Seen from the opposite direction as you walk past the stage.
     const [a,b]=local(west?83:1638,wing.z);
     plaque(a,b-.37,1.65,1.10,1.375,emblems[west?0:2],pi);
   }
   const half=hall?3.5:6.35;
   for(const s of [-1,1]){
     const x=s*half;
     box(A,x,2.927,1.44,.076,.055,2*depth+2.88,'#9a455f');
     box(A,x,2.887,1.44,.025,.02,2*depth+2.88,'#ff85b8');
     glow(s*1.42,-.273,.15,3.28,3.14,s<0?'#e91686':'#046fd8',.52,0,true);
   }
   plaque(0,-depth+.34,1.88,2.92,1.46,sign);
   for(const u of couches)couch(A,u,bench);
   deck(A,0,i*3.97+1.6);
   batchLounge(T,A);
 }
 // A shared short-range light follows the closest performance area. This
 // keeps the per-pixel lighting cost constant as the wing count grows.
 const key=new T.PointLight('#ffe3f4',27,6.1,2);
 key.position.set(0,2.38,1.66);
 wings[0].anchor.add(key);
 function moveFill(view){
   if(!view)return;
   let closest=null,best=Infinity;
   for(const w of wings){
     const d=(view.x-w.pole.x)**2+(view.z-w.pole.z)**2;
     if(d<best){best=d;closest=w}
   }
   if(closest&&key.parent!==closest.anchor){
     closest.anchor.add(key);
     key.color.set(closest.side<0?'#ffe3f4':'#e0e9ff');
   }
 }

 batchLounge(T,scene);
 return (time,people,observer)=>{
   moveFill(observer);
   const beat=time*107/60;
   for(const {b,side,m,x} of waves){
     const phase=.22*Math.sin(beat*Math.PI*.25+side*.87+x*.44);
     b.rotation.z=side*.18+phase;
     b.position.x=m+1.414*Math.sin(b.rotation.z);
     b.material.opacity=.326+.115*Math.cos(beat*Math.PI*.5+side*.77);
   }
   for(let i=0;i<shadows.length;i++){
     const m=shadows[i],p=people?.[i],pole=poles[i];
     m.visible=!!(p?.pole&&p.avatar.root.visible);
     if(!m.visible)continue;
     const a=pole.clubYaw,dx=p.src.pos.x-pole.x,dz=p.src.pos.z-pole.z;
     m.position.x=(i<2?(i?1:-1)*1.968:0)+dx*Math.cos(a)-dz*Math.sin(a);
     m.position.z=dz*Math.cos(a)+dx*Math.sin(a);
     const lift=p.pole.spin>0?.4:0;
     m.scale.set(1+lift,1+lift,1);
     m.material.opacity=.69-lift;
   }
 };
}

export function improveCloudLounge(source){
  function replace(anchor,replacement){
    const i=source.indexOf(anchor);
    if(i<0||i!==source.lastIndexOf(anchor))throw Error('Club layout anchor changed: '+anchor);
    source=source.replace(anchor,()=>replacement);
  }
  const start='const L=[];for(const W of[[665,541],[1230,538]]){';
  const end='const G=new g_(4.2,1.15);';
  const a=source.indexOf(start), b=source.indexOf(end,a);
  if(a<0||b<=a||b-a>600)throw Error('Missing club platforms');
  replace(source.slice(a,b),'const lounge=makeCloudLounge(K7,k,g,y,zg.stageRadius),L=lounge.poles;');
  const signature='function qq(a,t,e,s,i,n,o,r,l){';
  replace(signature,[makeCloudLounge,batchLounge,buildCloudLounge].map(fn=>fn.toString()).join('\n')+'\n'+signature);
  replace('poles:L,walk:{nodes:nt,edges:H,y:f.y}', 'lounge,poles:L,walk:{nodes:nt,edges:H,y:f.y}');
  // Keep the original video screen live in its own bay to the side.
  replace('E(G.mesh,[937,612-p(Bn/2+.06)],1.75,[0,-1]),b([937,612-p(Bn/2+.03)]',
          'E(G.mesh,[699,612-p(.26)],1.83,[0,-1]),b([699,612-p(.22)]');
  replace('for(const W of[250,400,560])g.area', 'for(const W of[250,400])g.area');
  replace('_([620,590],[1285,590],Ul),','');
  replace('_(Dt,Zt,Ul,Qs-.25)', '_(Dt,Zt,"#894887",Qs-.12)');
  replace('this.dancers=new X4(xt.boc.up.poles,xt.boc.up.walk);',
          'this.dancers=new X4(xt.boc.up.poles,xt.boc.up.walk);xt.boc.up.lounge.setLogo(R?.image);');
  replace('this.dancers.update(t,K,i),this.bills.group.visible=K',
          'this.dancers.update(t,K,i),K&&this.boc.up.lounge.update(this.clock,this.dancers.list,this.player.pos),this.bills.group.visible=K');
  // Keep a full player radius between each seat exit and the low table.
  replace('B=R+p(.3+.6+.6+.4+(T?', 'B=R+p(.3+.6+.6+.62+(T?');
  // Route the existing crowd around both the stage and the centre sofa.
  replace('[[760,470],[1110,470]', '[[760,438],[1110,438]');
  replace('[1420,950]],H=[[0,1],[0,2],[1,2],',
          '[1420,950],[799,250],[1085,250]],H=[[0,1],[0,26],[26,2],[1,27],[27,2],');
  // Open the two long corridors into proper side bays, including the
  // floor slab and the ceiling. No raised geometry in the through lane.
  replace('[83,440,195,940,Uf]', '[83,440,195,940,Uf],[195,594,292,746,Uf]');
  replace('[1527,444,1638,792,Uf]', '[1527,444,1638,792,Uf],[1431,536,1527,688,Uf]');
  replace('w([195,440],[195,940])','w([195,440],[195,594]),w([195,594],[292,594]),w([292,594],[292,746]),w([292,746],[195,746]),w([195,746],[195,940])');
  replace('w([1527,792],[1527,444])','w([1527,792],[1527,688]),w([1527,688],[1431,688]),w([1431,688],[1431,536]),w([1431,536],[1527,536]),w([1527,536],[1527,444])');
  replace('[1050,1e3],[1420,950]', '[1150,1e3],[1420,950]');
  replace('[1230,420],[300,1100]', '[1210,388],[300,1100]');
  replace('[1085,250]],H=', '[1085,250],[680,386]],H=');
  replace('[27,2],[0,3],[3,4]', '[27,2],[0,28],[28,3],[3,4]');
  replace('[8,9],[9,10],[1,11],[11,12]', '[8,9],[11,12]');
  replace('E(di("Casino",Ol,1.2,.34),[430,950],2.6,[0,1]),E(di("Spielzimmer",Ul,1.6,.34),[1340,802],2.6,[0,1]),','');
  return source;
}

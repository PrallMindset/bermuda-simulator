// Coordinates in metres relative to the shop door. Forward is -Z.
export function createSpa(T,root,solid,media={}){
 const white=0xfffcf6,blue=0x106579,wood=0x905332,dark=0x412b27,gold=0xd19853
 const mats=new Map(),cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,14,10),low=new T.IcosahedronGeometry(.5,0)
 const mat=c=>{if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.48}));return mats.get(c)}
 const glow=color=>new T.MeshBasicMaterial({color}),lamp=glow(0xffedb2),ice=glow(0xbaffff)
 function put(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
 function group(p,x,y,z){return put(p,new T.Group(),x,y,z)}
 function mesh(p,g,c,x,y,z,w=1,h=1,d=1){let o=put(p,new T.Mesh(g,mat(c)),x,y,z);o.scale.set(w,h,d);return o}
 const box=(...a)=>mesh(a[0],cube,...a.slice(1)),ball=(...a)=>mesh(a[0],sphere,...a.slice(1))
 const B=(...a)=>box(root,...a),O=(...a)=>ball(root,...a)
 function texture(w,h,paint){let c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false})}
 function sign(p,m,x,y,z,w,h,ang=0){let a=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);a.rotation.y=ang;return a}
 const text=(s,bg='transparent',color='#086880')=>texture(768,144,(q,w,h)=>{q.fillStyle=bg;q.fillRect(0,0,w,h);q.fillStyle=color;q.textAlign='center';q.font='bold 92px Georgia, serif';q.fillText(s,w/2,104,730)})
 const logo=texture(512,220,q=>{q.fillStyle='#146490';q.textAlign='center';for(let [n,y,s] of [[37,51,'Bath On Clouds®'],[53,119,'B A T H P A D'],[47,180,'╰── 雲の夢 ──╯']]){q.font='bold '+n+'px serif';q.fillText(s,256,y)}})
 let seed=315;const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const water=new T.MeshStandardMaterial({color:0x45bcbc,roughness:.19,transparent:true,opacity:.64,depthWrite:false})
 function block(c,x,y,z,w,h,d){solid(x,y,z,w,h,d);return B(c,x,y,z,w,h,d)}
 // Shared, low-resolution tileable material maps. Generated once on entry.
 function pattern(size,draw,rx=1,ry=rx){
  const c=document.createElement('canvas');c.width=c.height=size
  const q=c.getContext('2d');draw(q,size)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(rx,ry);map.anisotropy=4;return map
 }
 let state=713
 const rand=()=>((state=state*16807%2147483647)/2147483647)
 const surface=(map,roughness,bumpScale=0)=>new T.MeshStandardMaterial({map,roughness,...(bumpScale?{bumpMap:map,bumpScale}:{})})
 const grain=pattern(512,(q,n)=>{
  q.fillStyle='#be8862';q.fillRect(0,0,n,n)
  for(let i=0;i<1900;i++){
   let x=rand()*n,y=rand()*n
   q.strokeStyle=rand()>.5?'#51250929':'#ffe6c925';q.lineWidth=.25+rand()
   q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x+65,y+Math.sin(y*.19)*4,x+160*rand(),y);q.stroke()
  }
 },4,1)
 const timber=surface(grain,.48,.12)
 const weave=pattern(128,(q,n)=>{
  q.fillStyle='#eeeae5';q.fillRect(0,0,n,n)
  for(let i=0;i<32;i++)for(let j=0;j<32;j++){
   q.fillStyle=(i+j)%2?'#ffffff':'#c3c4c0';q.fillRect(4*i,4*j,2.4,3.8)
  }
 },3,3)
 const linen=surface(weave,.92,.19)
 const stone=pattern(512,(q,n)=>{
  q.fillStyle='#e2f2ef';q.fillRect(0,0,n,n)
  for(let i=0;i<65000;i++){
   q.fillStyle=rand()<.52?'#30506314':'#ffffff65';q.fillRect(rand()*n,rand()*n,rand()*2,rand()*2)
  }
  for(let i=0;i<450;i++){
   let x=rand()*n,y=rand()*n;q.strokeStyle='#679a9b0a';q.lineWidth=rand()*4;q.beginPath();q.moveTo(x,y);q.bezierCurveTo(x+55,y-24,x+71,y+11,x+119,y-57);q.stroke()
  }
  q.strokeStyle='#a5bcbc';q.lineWidth=2;q.strokeRect(0,0,n,n)
 },9,7)
 const floorFinish=surface(stone,.255)
 const wallFinish=surface(pattern(256,(q,n)=>{
  let g=q.createLinearGradient(0,0,0,n);['#bfd8d5','#fbf7f0','#f9f2e7','#f2e8dd','#b2dad9'].forEach((v,i)=>g.addColorStop(i/4,v))
  q.fillStyle=g;q.fillRect(0,0,n,n)
  for(let i=0;i<30000;i++){q.fillStyle='#61494109';q.fillRect(rand()*n,rand()*n,1,1)}
 }),.51)
 const brass=new T.MeshStandardMaterial({color:0xc3914f,metalness:.32,roughness:.27})
 mats.set(gold,brass)
 const caustic=pattern(512,(q,n)=>{
  q.fillStyle='#000';q.fillRect(0,0,n,n)
  const data=q.getImageData(0,0,n,n),d=data.data
  for(let i=0;i<n*n;i++){
   const x=(i%n)*Math.PI*2/n,y=Math.floor(i/n)*Math.PI*2/n
   let f=Math.sin(6*x+2*Math.cos(y*3+x))+Math.cos(5*y+1.5*Math.sin(x*4+y))+Math.cos(4*x-4*y)*.68
   let v=Math.floor(160/(1+f*f*34)+60/(1+f*f*3))
   d[4*i]=v*.5;d[4*i+1]=v;d[4*i+2]=v
  }
  q.putImageData(data,0,0)
 },2,1.5)
 const shimmer=new T.MeshBasicMaterial({map:caustic,transparent:true,opacity:.46,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 sign(root,shimmer,0,4.245,-7,17.94,13.97).rotation.x=Math.PI/2
 sign(root,shimmer,-4.5,.007,-10.51,12,10.65).rotation.x=-Math.PI/2
 const tankGlow=texture(512,256,(q,w,h)=>{
  const g=q.createLinearGradient(0,0,0,h);g.addColorStop(0,'#86f9ff');g.addColorStop(.4,'#16b8c2');g.addColorStop(1,'#064857');q.fillStyle=g;q.fillRect(0,0,w,h)
  for(let i=0;i<140;i++){q.beginPath();q.arc(rand()*w,rand()*h,rand()*2,0,7);q.strokeStyle='#ffffff65';q.stroke()}
 })
 const loaded=new Set(),retry=new Map(),pots=[],rocks=[]
 function model(key){
  if(loaded.has(key)||performance.now()<(retry.get(key)||0))return
  loaded.add(key)
  Promise.resolve().then(()=>media.asset?media.asset(key):fetch(new URL('./cloud-'+key+'.glb?v=3',import.meta.url)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})).then(async buf=>{
   const bytes=new DataView(buf),len=bytes.getUint32(12,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len))),base=28+len
   const accessor=id=>{let a=meta.accessors[id],v=meta.bufferViews[a.bufferView],d={VEC2:2,VEC3:3,SCALAR:1}[a.type],ArrayType=a.componentType===5125?Uint32Array:Float32Array
    return new T.BufferAttribute(new ArrayType(buf,base+v.byteOffset+(a.byteOffset||0),a.count*d),d)}
   const g=new T.BufferGeometry(),prim=meta.meshes[0].primitives[0]
   g.setIndex(accessor(prim.indices));for(let [n,key] of [['position','POSITION'],['normal','NORMAL'],['uv','TEXCOORD_0']])g.setAttribute(n,accessor(prim.attributes[key]))
   const v=meta.bufferViews[meta.images[0].bufferView],url=URL.createObjectURL(new Blob([new Uint8Array(buf,base+v.byteOffset,v.byteLength)],{type:'image/jpeg'}))
   const map=await new T.TextureLoader().loadAsync(url).finally(()=>URL.revokeObjectURL(url))
   map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   g.center();g.computeBoundingBox();let size=g.boundingBox.getSize(new T.Vector3())

   const mat=new T.MeshStandardMaterial({map,roughness:.84,side:T.DoubleSide})
   if(key==='lounge'){
    const sofa=mesh(root,g,new T.MeshStandardMaterial({map,roughness:.92,bumpMap:weave,bumpScale:.035}),-5.38,.615,-11.27,3.96/size.x,1.23/size.y,1.69/size.z)
    sofa.name='Bath On Clouds • Meshy Lounge'
   }else if(key==='snow'){
    mat.color.setHex(0xe3c7b5)
    // Settle the heels and lower forearms along the mattress.
    const pos=g.attributes.position
    for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),z=pos.getZ(i)
     const press=pos.getY(i)-.045*ease(x,.21,.46)-.032*ease(Math.abs(z),.25,.36)
     pos.setY(i,press<-.128?-.128+.075*(press+.128):press)
    }
    g.computeVertexNormals()
    for(const [i,{body}] of animals.entries()){
     let length=1.38+.048*Math.sin(i*3.7)
     const m=mesh(body,g,mat,0,.252,0,length/size.x,.499/size.y,.774/size.z)
     m.rotation.y=-Math.PI/2;m.name='Onsen • Makake '+(i+1)
    }
   }else{
    const leaf=key==='leaf',list=leaf?pots:rocks
    const batch=new T.InstancedMesh(g,mat,list.length),temp=new T.Object3D()
    batch.name=leaf?'Strelitzien':'Basalt'
    list.forEach(([x,y,z,w,h,d,yaw],i)=>{
     temp.position.set(x,y,z);temp.scale.set(w/size.x,h/size.y,d/size.z);temp.rotation.y=yaw
     temp.updateMatrix();batch.setMatrixAt(i,temp.matrix)
     batch.setColorAt(i,new T.Color().setScalar(.77+.21*Math.sin(2.84*i)))
    })
    ;(leaf?root:garden).add(batch)
   }
  }).catch(err=>{console.warn('Bath On Clouds',key,err);loaded.delete(key);retry.set(key,performance.now()+30000)})
 }
 const porcelain=0xe6f4f3
 block(floorFinish,0,-.12,-7,18,.24,14)
 block(wallFinish,0,4.35,-7,18,.18,14)
 for(let j of [-1,1]){
  block(wallFinish,9*j,2.1,-7,.2,4.4,14)
  block(wallFinish,4.5*j,2.1,0,9,4.4,.15)
  block(wallFinish,5.25*j,2.1,-14,7.5,4.4,.2)
  B(ice,8.85*j,.14,-7,.04,.055,14)
  B(ice,8.85*j,4.12,-7,.06,.09,14)
 }
 B(0x397d89,0,1.32,-.1,2.7,2.64,.08)
 sign(root,text('Ausgang'),0,2.93,-.12,1.4,.27,Math.PI)
 const glass=new T.MeshStandardMaterial({color:0x82e0de,transparent:true,opacity:.32,roughness:.12,depthWrite:false})
 function plant(x,z,y=0){
  let h=1.88+.34*Math.sin(1.7*pots.length)
  pots.push([x,y+h/2,z,h*.65,h,h*.54,2.4*pots.length])
 }
 for(let [x,z] of [[-7.38,-1.06],[-1.95,-10],[8,-9],[8,-5.8],[7.9,-1],[2.6,-13],[-8,-9]])plant(x,z)
 for(let [x,z,r,y] of [[0,-3,1.85,3.8],[1,-4,1.52,3.57],[-.3,-7,1.45,3.85],[0,-10,1.62,3.58],[-5,-10,.92,3.22],[5,-4,1,3.18],[5,-8,1,3.18]]){
  let g=new T.TorusGeometry(r,.037,8,64);mesh(root,g,ice,x,y,z).rotation.x=1.57
  for(let a of [0,2.09,4.19])B(blue,x+r*Math.cos(a),(4.25+y)/2,z+r*Math.sin(a),.012,4.25-y,.012)
  O(glass,x,y-.25,z,.43,.43,.43)
 }
 put(root,new T.HemisphereLight(0xfff9ee,0x9ac4d6,1.65),0,4,0)
 put(root,new T.DirectionalLight(0xffe6ce,1.45),4,7,5)
 const poolLight=put(root,new T.PointLight(0x34e6ff,16,9),-5,2.7,-11.8)
 put(root,new T.PointLight(0xffbc75,18,8),.2,2.8,-14.5)
 // Product construction, local +Y runs from seat to head.
 function pad(p,x,y,z,angle=0){
  let a=group(p,x,y,z);a.rotation.x=angle
  box(a,0xdbe3e7,0,0,0,.62,1.68,.068)
  function cushion(x,y,w,h){box(a,linen,x,y,.048,w-.024,h-.024,.055);ball(a,linen,x,y,.074,w,h,.066)}
  cushion(0,.684,.50,.26);cushion(0,.212,.159,.654)
  for(let j of [-1,1]){
   for(let i=0;i<3;i++)cushion(.166*j,.43-i*.22,.16,.212)
   for(let i=0;i<4;i++)cushion(.28*j,.62-i*.413,.065,.406)
  }
  cushion(0,-.21,.50,.174);cushion(0,-.565,.5,.518)
  sign(a,logo,0,.69,.109,.34,.146)
  return a
 }
 for(let i=0;i<4;i++){
  let a=group(root,-8.68,1.62,-1.08-i*1.38);a.rotation.y=1.57
  box(a,blue,0,0,0,1.22,2.35,.2);box(a,ice,0,0,.11,1.09,2.2,.03);pad(a,0,0,.18)
 }
 block(wallFinish,-4.8,.52,-2.62,3.55,1.04,1.04)
 
 B(lamp,-4.8,.13,-2.09,3.55,.05,.025);sign(root,text('Bath On Clouds'),-4.8,.61,-2.01,2.47,.47)
 B(blue,-5.6,1.28,-2.59,.66,.42,.09);B(gold,-5.6,1.11,-2.59,.08,.19,.08)
 if(media.video)sign(root,media.video,-6.075,2,-8.09,1.24,.7,1.57)
 if(media.brand)sign(root,media.brand,-5.5,2.95,-.13,3,1.27,Math.PI)
 block(0x087d92,-5.49,2.05,-13.58,6.45,4.1,.64)
 sign(root,media.tank||tankGlow,-5.49,2.03,-13.24,6.2,3.8)
 for(let i=0;i<68;i++){let h=.45+rnd()*2.9;O(i%2?0x138765:0x45bb83,-8.45+rnd()*5.93,h/2,-13.13,.14,h,.11).rotation.z=rnd()*.35-.17}
 // Five schools, each following a continuous ellipse in the planted tank.
 const fish=[],swimmers=new T.Object3D(),finPose=new T.Object3D()
 const school=(geo,mat,n=15)=>{
  const o=new T.InstancedMesh(geo,mat,n)
  o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(o);return o
 }
 const scales=pattern(256,(q,n)=>{
  let g=q.createLinearGradient(0,0,0,n)
  g.addColorStop(0,'#84684a');g.addColorStop(.52,'#fff5ce');g.addColorStop(1,'#ffffff')
  q.fillStyle=g;q.fillRect(0,0,n,n)
  for(let i=0;i<8;i++){q.fillStyle='#62251048';q.fillRect(i*32,0,6,171)}
  for(let i=0;i<32;i++)for(let j=0;j<20;j++){q.beginPath();q.arc(8*i+4*(j%2),13*j,4,0,Math.PI);q.strokeStyle='#ffffff74';q.stroke()}
 })
 const fishBody=school(sphere,new T.MeshStandardMaterial({map:scales,roughness:.32,emissive:0x36240c}))
 const eye=school(sphere,new T.MeshBasicMaterial({color:0x101c27}),30)
 const finGeo=new T.BufferGeometry()
 finGeo.setAttribute('position',new T.Float32BufferAttribute([0,.021,0,-.11,.087,0,-.085,0,0,-.11,-.087,0,0,-.021,0],3))
 finGeo.setIndex([0,1,2,0,2,4,2,3,4]);finGeo.computeVertexNormals()
 const tails=school(finGeo,new T.MeshBasicMaterial({side:T.DoubleSide}))
 const colors=[0xff8234,0xf1fbff,0xffcb43,0x68c1ff,0xff9a5d]
 for(let i=0;i<15;i++){
  const band=i%5,j=Math.floor(i/5)
  fish.push({band,j,size:.76+rnd()*.48,speed:.28+.052*Math.sin(1.7*band),phase:band*2.35+j*2.0944})
  const tint=new T.Color(colors[band]);fishBody.setColorAt(i,tint);tails.setColorAt(i,tint)
 }
 function swim(time){
  fish.forEach((f,i)=>{
   const {band,j,size,speed,phase}=f,u=time*speed+phase+.14*Math.sin(.82*time+phase)
   const beat=Math.sin(time*(7.4+speed*8)+phase)
   const x=-5.49+(2.33+.14*j)*Math.sin(u),z=-12.762+.12*Math.cos(u)
   const y=1.02+.56*band+.152*Math.sin(2*u+.8*band)+.076*Math.sin(.7*time+phase)
   const yaw=Math.atan2(.12*Math.sin(u),2.45*Math.cos(u))
   swimmers.position.set(x,y,z);swimmers.rotation.set(0,yaw+.058*beat,.085*Math.cos(2*u+.8*band),'YXZ')
   swimmers.scale.setScalar(size);swimmers.updateMatrix()
   function part(dst,id,x,y,z,w,h,d,turn=0){
    finPose.position.set(x,y,z);finPose.scale.set(w,h,d);finPose.rotation.y=turn;finPose.updateMatrix()
    finPose.matrix.premultiply(swimmers.matrix);dst.setMatrixAt(id,finPose.matrix)
   }
   part(fishBody,i,0,0,0,.305,.133,.085)
   part(tails,i,-.135,0,0,1,1,1,beat*.68)
   for(let j=0;j<2;j++)part(eye,2*i+j,.10,.018,(j-.5)*.064,.022,.023,.013)
  })
  for(let o of [fishBody,tails,eye])o.instanceMatrix.needsUpdate=true
 }
 const air=school(sphere,new T.MeshBasicMaterial({transparent:true,opacity:.46,depthWrite:false,color:0xd9ffff}),44)
 function bubbles(t){
  for(let i=0;i<44;i++){
   let f=(t*(.105+.022*(i%4))+i*.381966)%1
   finPose.position.set([-7.8,-6.82,-4.65,-3.22][i%4]+.08*Math.sin(i+t*2)+.07*Math.cos(i),.3+3.46*f,-12.84+.04*Math.cos(i+t))
   finPose.scale.setScalar((.025+.015*Math.cos(i))*(1-f**6));finPose.updateMatrix();air.setMatrixAt(i,finPose.matrix)
  }
  air.instanceMatrix.needsUpdate=true
 }
 B(glass,-5.49,2,-12.323,6.28,4,.03)
 solid(-5.49,2,-12.8,6.45,4,.91)
 solid(-5.38,.54,-11.27,3.95,1.08,1.65)
 O(white,-5.4,.28,-9.41,1.47,.55,1.02);solid(-5.4,.3,-9.41,1.45,.6,1)
 // WC with its own side entrance
 block(wallFinish,-7.55,1.9,-8.79,2.8,3.8,.12);block(wallFinish,-7.55,1.9,-6,2.8,3.8,.12)
 block(wallFinish,-6.18,1.9,-8.15,.12,3.8,1.32);sign(root,text('WC'),-6.1,2.75,-8.15,1,.21,1.57)
 O(white,-7.59,.26,-8,.57,.53,.77);B(white,-7.59,.63,-8.48,.61,.8,.24)
 // Original secret route and lift
 block(wallFinish,3.93,2,-12.45,.16,4,3.1)
 block(wallFinish,5.15,2,-10.92,2.5,4,.17);block(wallFinish,8.25,2,-10.92,1.5,4,.17)
 solid(6.95,1,-10.92,1.13,2,.19)
 let machine=group(root,6.4,0,-10.77);box(machine,blue,.55,1,0,1.1,2,.32)
 sign(machine,text('BATHPAD','#ffffff'),.55,1.77,.17,.96,.2)
 for(let i=0;i<3;i++)for(let j=0;j<5;j++)box(machine,j%2?ice:lamp,.17+j*.18,1.51-i*.31,.18,.12,.23,.04)
 B(gold,6.94,1.3,-13.86,1.72,2.6,.1);B(dark,6.94,1.3,-13.8,.02,2.6,.01)
 sign(root,text('1. Stock'),6.94,2.81,-13.78,1.45,.28)
 for(let j of [-1,1]){
  const panel=group(root,j*8.83,0,-7)
  for(let i=0;i<80;i++)box(panel,timber,0,.51,6.8-i*.172,.085,.99,.14)
  box(panel,gold,0,1.02,0,.08,.04,13.7)
 }
 for(let x of [-7.85,-3.04]){plant(x,-11.78)}
 for(let i=0;i<41;i++){
  const x=-6.53+i*.086
  B(timber,x,.54,-2.085,.074,.83,.052)
 }
 B(white,-4.8,.60,-2.044,2.77,.57,.055)
 B(gold,-4.8,1.045,-2.62,3.55,.045,1.06)
 for(let i=0;i<25;i++){
  const x=-7.55+i*.19,h=1.3+Math.sin(i*.89)*.4
  O(i%2?0x18544e:0x206b59,x,h*.5,-12.97,.2,h,.16).rotation.z=.15*Math.cos(i)
 }
 const gate=[]
 for(let i=0;i<3;i++){
  const x=8.84,z=-2.9-i*3.23
  B(0x56b1bd,x,2.31,z,.07,2.6,2.46)
  B(ice,x-.05,2.31,z,.07,2.49,2.35)
  sign(root,text(['雲 の 夢','Bath On Clouds','B A T H P A D'][i]),8.734,2.31,z,2.22,.55,-1.57)
 }
 for(let j of [-1,1]){
  let a=group(root,j*.75,0,-13.82);gate.push(a)
  box(a,lamp,0,1.65,0,1.5,3.3,.04)
  for(let i=-3;i<=3;i++)box(a,wood,i*.25,1.65,0,.034,3.3,.105)
  for(let i=0;i<=10;i++)box(a,wood,0,i*.33,0,1.52,.04,.11)
  B(wood,1.58*j,1.69,-13.73,.19,3.38,.29)
 }
 B(dark,0,3.49,-13.84,3.6,.23,.36);B(white,0,3.92,-14,3,.74,.18)
 sign(root,text('O N S E N','#15384c','#ffefcc'),0,3.12,-13.57,3.08,.56)
 const garden=group(root,0,0,0)
 const G=(...a)=>box(garden,...a)
 G(wood,0,-.15,-20,18,.29,12);solid(0,-.15,-20,18,.29,12)
 for(let i=0;i<60;i++)G(timber,0,-.025,-14.1-i*.2,18,.045,.19)
 for(let j of [-1,1])solid(j*9,2,-20,.24,4,12)
 solid(0,2,-26,18,4,.2)
 const vista=texture(2048,768,(q,w,h)=>{
  let sky=q.createLinearGradient(0,0,0,730);['#646194','#ee8890','#ffd695','#ac778f'].forEach((v,i)=>sky.addColorStop(i/3,v));q.fillStyle=sky;q.fillRect(0,0,w,h)
  q.fillStyle='#ffedb5';q.beginPath();q.arc(714,375,65,0,7);q.fill()
  function poly(color,pts){q.fillStyle=color;q.beginPath();for(let [x,y] of pts)q.lineTo(x,y);q.closePath();q.fill()}
  poly('#706184',[[260,567],[818,343],[996,202],[1063,202],[1280,380],[1800,570]])
  poly('#ffe1ce',[[838,328],[996,202],[1063,202],[1225,339],[1092,272],[1123,309],[1054,264],[1023,295],[988,256],[930,306],[958,264]])
  for(let i=0;i<5;i++){let p=[[0,h]];for(let x=0;x<=w+6;x+=6)p.push([x,475+i*53+38*Math.sin(x*.009+i*4)+13*rnd()+15*Math.cos(x*.023)]);poly(['#997689','#845e76','#644e68','#3d4058','#292f41'][i],p.concat([[w,h]]))}
 })
 vista.transparent=false;vista.depthWrite=true
 sign(garden,vista,0,3.8,-26.4,32,12)
 for(let j of [-1,1])sign(garden,vista,9.43*j,3.8,-20,22,12,-j*1.57)
 G(0xc493a0,0,9.78,-20,20,.02,14)
 solid(-2.2,.36,-20.3,12.4,.74,7.9)
 box(garden,0x33797d,-2.2,.19,-20.3,12.55,.37,8)
 box(garden,new T.MeshBasicMaterial({color:0x5ca7a9,transparent:true,opacity:.59,depthWrite:false}),-2.2,.41,-20.3,12.6,.05,8.05)
 function rock(x,z){
  const h=.65+rnd()*.63,w=1.23+rnd()*.5
  rocks.push([x,h*.34,z,w,h,1.36+rnd()*.32,rnd()*6.28])
 }
 for(let i=0;i<=16;i++)for(let j of [-1,1])rock(-8.42+i*.77,-20.3+j*3.94+rnd()*.23)
 for(let i=1;i<11;i++)for(let j of [-1,1])rock(-2.2+j*6.28,-16.3-i*.74)
 for(let j of [-1,1])for(let i=0;i<10;i++){
  let x=j*(8.66-rnd()*.35),z=-15-i*1.15,h=2+rnd()*3
  G(dark,x,h/2,z,.17,h,.17)
  for(let k=0;k<4;k++)for(let l=0;l<2;l++)mesh(garden,new T.ConeGeometry((1.14-k*.16)*(l?.92:1),1.46,8),l?white:0x224a4c,x,h*.5+k*h*.165+l*.16,z)
 }
 for(let x of [-7.3,-3.3])for(let z of [-18.1,-22.3])G(wood,x,1.8,z,.21,3.6,.21)
 for(let i=0;i<9;i++)G(i===8?white:dark,-5.3,3.53+i*.124,-20.2,5.48-i*.46,.15,5.48-i*.46)
 for(let [x,z] of [[-2,-15.65],[2,-15.65],[4.8,-19],[4.8,-23],[-7,-23],[-3.4,-18]]){
  G(dark,x,.61,z,.12,1.22,.12);G(lamp,x,1.36,z,.35,.48,.35);G(dark,x,1.64,z,.55,.09,.55)
 }
 const animals=[]
 function macaque(x,z,angle){
  let a=group(garden,x,.424,z);a.rotation.y=angle
  let cradle=group(a,0,0,0);cradle.scale.set(1.23,1.05,1)
  pad(cradle,0,.021,0,-1.428)
  let body=group(a,0,.058,-.017)
  body.rotation.x=.145
  animals.push({a,body,phase:rnd()*6})
 }
 ;[[-6,-19.5,.19],[-4.3,-21,-.18],[-2.65,-18.48,.24],[-.56,-21.5,.25],[1.39,-18.55,-.22],[2.5,-21.6,-.38]].forEach(v=>macaque(...v))
 const steam=texture(128,128,q=>{let g=q.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#ffefe95c');g.addColorStop(1,'#ffffff00');q.fillStyle=g;q.fillRect(0,0,128,128)})
 const mist=Array.from({length:25},()=>sign(garden,steam,-8+rnd()*11.8,1,-17-rnd()*6.5,2.7,1.7))
 const shade=texture(128,128,q=>{let g=q.createRadialGradient(64,64,5,64,64,64);g.addColorStop(0,'#1b303a9c');g.addColorStop(.57,'#1849574f');g.addColorStop(1,'#18495700');q.fillStyle=g;q.fillRect(0,0,128,128)})
 function shadow(p,x,z,w,d,y=.009){sign(p,shade,x,y,z,w,d).rotation.x=-Math.PI/2}
 for(let args of [[-5,-2.62,6.6,2.4],[-5.37,-10.51,6,3.8],[-5.4,-9.41,2.7,1.8],[-5,-12.8,9,2.4],[-8,-1,1.7,1.7],[-2,-10,1.8,1.8],[8,-9,2,2],[8,-5.8,2,2],[7.9,-1,2,2]])shadow(root,...args)
 const shine=texture(1024,512,(q,w,h)=>{
  for(let i=0;i<1150;i++){let x=rnd()*w,y=rnd()*h;q.fillStyle='rgba(255,244,218,'+rnd()*.46+')';q.fillRect(x,y,1+rnd()*24,1.3)}
 })
 const wave=sign(garden,shine,-2.2,.441,-20.3,12.55,7.77);wave.rotation.x=-Math.PI/2
 for(let {a} of animals){shadow(garden,a.position.x,a.position.z,1.55,2.4,.443)}
 function bowl(a){
  const pts=[],idx=[],rows=[[.443,.92,.032],[.565,1.11,.58],[.565,1.11,.637],[.538,1.085,.66],[.499,1.028,.642],[.48,1.01,.57],[.40,.89,.12]]
  for(let [w,d,y] of rows)for(let k=0;k<64;k++){
   let f=k*Math.PI/32,curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.62)
   pts.push(w*curve(Math.cos(f)),y,d*curve(Math.sin(f)))
  }
  for(let i=0;i<384;i++){let j=i%64===63?i-63:i+1;idx.push(i,i+64,j,j,i+64,j+64)}
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals()
  mesh(a,geo,white,0,0,0)
  ball(a,water,0,.512,0,.99,.046,2.07)
  ball(a,white,0,.092,0,.84,.105,1.82)
  shadow(a,0,0,2.4,3.56)
  for(let i=0;i<30;i++)ball(a,white,(rnd()-.5)*.62,.534,.52+rnd()*.29,.064,.043,.074)
 }
 const bands=pattern(256,(q,n)=>{
  q.fillStyle='#276770';q.fillRect(0,0,n,n)
  for(let i=0;i<3400;i++){let x=rand()*n,y=rand()*n;q.strokeStyle=i%2?'#66cec934':'#0a38442b';q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x+8,y+3,x+19,y);q.stroke()}
 },4,5)
 const softRipple=new T.MeshBasicMaterial({map:caustic,transparent:true,opacity:.11,depthWrite:false,blending:T.AdditiveBlending})
 sign(garden,softRipple,-2.2,.44,-20.3,12.48,7.94).rotation.x=-Math.PI/2
 const basin=garden.children.find(v=>v.isMesh&&v.material.color?.getHex()===0x33797d)
 if(basin)basin.material=surface(bands,.23)
 const tubs=[[4.75,-3.5],[4.75,-7.74],[6.58,-21.65]]
 const ripples=[]
 for(let [x,z] of tubs){
  let a=group(z<-14?garden:root,x,0,z)
  solid(x,.31,z,1.13,.62,2.28)
  bowl(a)
  pad(a,0,.465,-.328,-.875)
  box(a,gold,.64,.41,.83,.046,.82,.046);box(a,gold,.51,.81,.83,.32,.045,.05)
  for(let i=0;i<3;i++)box(a,porcelain,1.16,.36+i*.104,.4,.51,.10,.46)
  box(a,wood,1.16,.15,.4,.54,.31,.52)
  if(z>-14){box(a,glass,0,1.17,-1.52,3.5,2.34,.075);box(a,gold,0,2.34,-1.52,3.5,.034,.09);solid(x,1.17,z-1.52,3.5,2.34,.075)}
  const ring=mesh(a,new T.TorusGeometry(.36,.009,5,40),ice,0,.538,.32);ring.rotation.x=1.57;ripples.push(ring)
 }
 // A soft envelope keeps the moving caustic field near the tank.
 const fade=pattern(128,(q,n)=>{
  let g=q.createRadialGradient(n*.5,n*.5,0,n*.5,n*.5,n*.5)
  g.addColorStop(0,'#ffffff');g.addColorStop(.59,'#858585');g.addColorStop(1,'#000000');q.fillStyle=g;q.fillRect(0,0,n,n)
 })
 shimmer.alphaMap=fade;shimmer.opacity=.27
 const moss=new T.MeshStandardMaterial({color:0x366954,roughness:.8})
 for(let i=0;i<34;i++){
  const a=i*2.39,x=-5.4+.12*Math.cos(a),z=-9.41+.12*Math.sin(a)
  O(moss,x,.67+.045*Math.cos(i),z,.125,.18,.093).rotation.z=Math.sin(a)
 }
 O(brass,-5.4,.585,-9.41,.4,.21,.38)
 for(let i=0;i<3;i++){
  B(white,-4.14,1.112+i*.07,-2.62,.47,.067,.33)
  B(gold,-4.13,1.112+i*.07,-2.454,.47,.008,.01)
 }
 for(let side of [-1,1]){
  const x=-5.4+side*2.47
  shadow(root,x,-11.78,1.7,1.71)
  B(gold,x,2.95,-11.45,.012,2.64,.012)
  O(lamp,x,1.94,-11.45,.37,.45,.37)
  O(brass,x,2.15,-11.45,.2,.08,.2)
 }
 // Individually shaded round ends for the fluted reception counter
 for(let side of [-1,1]){
  const x=-4.8+side*1.77
  for(let i=0;i<20;i++){
   let f=Math.PI*(i+.5)/20
   B(timber,x+side*.517*Math.sin(f),.54,-2.62+.517*Math.cos(f),.075,.83,.052).rotation.y=side*f
  }
  for(let [y,h,c] of [[.98,.11,white],[1.046,.044,brass],[.09,.18,white]]){
   mesh(root,new T.CylinderGeometry(.531,.531,h,36),c,x,y,-2.62)
  }
 }
 for(let i=0;i<5;i++){
  B(brass,-6.06,2.04,-8.51+.225*i,.045,2.9,.024)
 }
 sign(root,text('BATH ON CLOUDS','#103c48','#fcebd4'),-6.02,2.25,-8.13,1.12,.25,1.57)
 // Bake fixed subgroups into their zone in local coordinates for shared draws.
 for(const zone of [root,garden,...animals.map(v=>v.a)]){
  zone.updateWorldMatrix(true,true)
  const inv=zone.matrixWorld.clone().invert(),move=[]
  for(let g of zone.children){
   if(!g.isGroup||g===garden||g===machine||gate.includes(g)||fish.includes(g)||animals.some(v=>g===v.a||g===v.body))continue
   g.traverse(o=>{if(o.isMesh&&(o.geometry===cube||o.geometry===sphere||o.geometry===low)&&!o.material.transparent)move.push(o)})
  }
  for(const o of move){
   const matrix=inv.clone().multiply(o.matrixWorld)
   zone.add(o);o.matrixAutoUpdate=false;o.matrix.copy(matrix)
  }
 }
 // Instance repeated static geometry in each zone. Dynamic props stay independent.
 for(let p of [root,garden,...animals.map(v=>v.a)]){
  let batches=new Map()
  for(let o of p.children)if(o.isMesh&&!o.material.transparent&&(o.geometry===cube||o.geometry===low||o.geometry===sphere)){
   let k=o.geometry.uuid+o.material.uuid;if(!batches.has(k))batches.set(k,[]);batches.get(k).push(o)
  }
  for(let list of batches.values())if(list.length>1){
   let m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
   list.forEach((o,i)=>{if(o.matrixAutoUpdate)o.updateMatrix();m.setMatrixAt(i,o.matrix);p.remove(o)});p.add(m)
  }
 }
 let open=0
 function tick(time,dt,x,z){
  model("lounge");model("leaf");if(z<-6){model("stone");model("snow")}caustic.offset.set(.021*time,.012*time)
  const near=Math.abs(x)<2.65&&Math.abs(z+14)<3.15
  open+=((near?1:0)-open)*(1-Math.exp(-dt*5))
  gate.forEach((o,i)=>o.position.x=(i?1:-1)*(.75+open*1.56))
  garden.visible=z<-10.8||open>.005
  if(garden.visible){
   bands.offset.x=.016*time;wave.position.z=-20.3+.07*Math.sin(time*.7)
   for(let {a,body,phase} of animals){a.position.y=.424+.018*Math.sin(time*1.4+phase);a.rotation.z=.022*Math.sin(time+phase);body.scale.y=1+.026*Math.sin(time*1.85+phase)}
   mist.forEach((o,i)=>{o.position.y=.91+.28*Math.sin(i+time*.53);o.rotation.y=Math.sin(i+time*.12)*.77})
  }
  swim(time);bubbles(time)
  poolLight.intensity=16+2*Math.sin(time*1.24)
  ripples.forEach((o,i)=>o.scale.setScalar(.29+((time*.61+i*.25)%1)))
 }
 garden.visible=false
 return {tubs,machine,tick,garden,animals,fishBody,tails,air,gate}
}

const ease=(t,a,b)=>{let v=Math.min(1,Math.max(0,(t-a)/(b-a)));return v*v*(3-2*v)}
export function startBath(g,id){
 let b=g.boc;if(!b||g.tubT>0)return
 let tub=b.tub=b.baths[id]||b.baths[0],p=g.player
 b.entry={x:p.pos.x,z:p.pos.z,f:p.facing,yaw:g.cam.yaw,pitch:g.cam.pitch}
 b.foam.position.set(tub.x,0,tub.z)
 g.tubT=16;g.bocStaff?.bow('tub');g.ui.toast('Bath On Clouds · Entspannen')
}
export function stepBath(g,dt){
 const b=g.boc,p=g.player
 if(!b||!b.entry){g.tubT=0;return}
 g.tubT=Math.max(0,g.tubT-dt)
 const {out,lie}=b.tub,e=b.entry,t=Math.min(16-g.tubT,g.tubT*5/3)
 b.phase=t
 const reach=ease(16-g.tubT,0,1),move=ease(t,1.52,3.05),down=ease(t,3,4.78)
 const blend=(a,d,v)=>a+(d-a)*v
 p.teleport(blend(blend(e.x,out.x,reach),lie.x,move),out.y+.15*move,blend(blend(e.z,out.z,reach),lie.z,move),false)
 const angle=(a,d,v)=>a+Math.atan2(Math.sin(d-a),Math.cos(d-a))*v
 p.facing=angle(e.f,lie.facing,reach)
 g.cam.yaw=angle(e.yaw,lie.facing-1.03,ease(16-g.tubT,0,2.4));g.cam.pitch=blend(e.pitch,.45,ease(16-g.tubT,0,2.4))
 b.foam.visible=t>1.91
 g.avatar.sitFlat=g.avatar.sitting=down>.65
 if(!g.tubT){b.entry=null;g.finishTub()}
}
export function restoreBath(g){
 if(!g._spaBones)return
 for(let [bone,q,x] of g._spaBones){bone.quaternion.copy(q);if(x)bone.position.copy(x)}
 g._spaBones=null
}
export function poseBath(g,T){
 let b=g.boc;if(!b||g.inside!==g.bocBar)return
 const p=g.player,r=b.room,at=r.worldToLocal(new T.Vector3(p.pos.x,p.pos.y,p.pos.z))
 if(at.y>8)return
 b.spa.tick(g.clock,Math.min(.1,Math.max(0,g.clock-(b.last??g.clock))),at.x,at.z);b.last=g.clock
 if(!g.tubT||!b.entry)return
 const a=g.avatar,rig=a.rigs.get(a.current),t=b.phase||0
 if(!rig?.legs?.length||t<.05)return
 const root=a.root,save=g._spaBones=[],record=o=>save.push([o,o.quaternion.clone(),o===root?o.position.clone():null])
 record(root)
 const down=ease(t,3,4.65),lean=ease(t,3.9,5),weight=ease(t,.66,1.04)
 const {x,z}=b.tub
 const world=(dx,y,dz)=>r.localToWorld(new T.Vector3(x+dx,y,z+dz))
 const point=o=>o.getWorldPosition(new T.Vector3())
 const axis=root.getWorldQuaternion(new T.Quaternion())
 const hip=rig.legs[0][0],orig=point(hip),height=orig.y-r.position.y
 root.rotateX(-.72*lean+.18*weight*(1-down))
 const after=point(hip)
 root.position.add(orig.sub(after))
 root.position.y+=(.341-height)*down-.094*weight*(1-down)
 root.updateWorldMatrix(true,true)
 function solve(chain,target,pole,w){
  if(!chain?.[0]||!chain[1]||!chain[2]||!w)return
  let [u,v]=chain;record(u);record(v)
  const uq=u.quaternion.clone(),vq=v.quaternion.clone()
  a.armIk(rig,target,axis,chain,pole)
  u.quaternion.slerp(uq,1-w);v.quaternion.slerp(vq,1-w);u.updateWorldMatrix(true,true)
 }
 for(let chain of rig.legs){
  const side=r.worldToLocal(point(chain[0])).x>at.x?1:-1
  const phase=ease(t,side>0?1:1.88,side>0?2.16:3.05)
  const across=ease(phase,.23,.77),lift=Math.sin(phase*Math.PI)
  solve(chain,world(-1.09*(1-across)+side*.129,.115+.133*across+.762*lift,.1*lift+.77*down),[side*.12,.02,1],weight)
 }
 for(let name of ['Left','Right']){
  let chain=['Arm','ForeArm','Hand'].map(k=>rig.model.getObjectByName(name+k))
  if(!chain[0])continue
  let side=r.worldToLocal(point(chain[0])).x>at.x?1:-1
  const grip=ease(t,1.9,3.12)
  solve(chain,world(-.54+(side+1)*.54*grip,.68,.21-.35*lean),[side*.7,-.45,-1],weight*(side>0?1:grip))
 }
}

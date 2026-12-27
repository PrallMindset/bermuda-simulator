// Amon's club. Coordinates in metres, origin midway between the two nets.
// Architecture is baked into indexed batches. Only moving parts stay in the graph.
export function createHall(T,root,url,beer){
 const pi=Math.PI, tau=2*pi
 let seed=976530
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const vec=(...a)=>new T.Vector3(...a), cube=new T.BoxGeometry(), plane=new T.PlaneGeometry()
 const ball=new T.SphereGeometry(.5,16,12),small=new T.SphereGeometry(.5,10,7)
 const metal=0x46586d,dark=0x102038,gold=0xd99c46,red=0xb82521,cream=0xffecc9
 const standard=opts=>new T.MeshStandardMaterial({roughness:.48,...opts})
 const basic=opts=>new T.MeshBasicMaterial({toneMapped:false,...opts})
 const finish=standard({vertexColors:true}),lit=basic({vertexColors:true}),gloss=standard({vertexColors:true,roughness:.235,metalness:.2})
 const warm=0xffdf98,cyan=0x91f5ff
 function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
 function group(p,...a){return add(p,new T.Group(),...a)}
 const stage=group(root)
 function mesh(p,g,c,x,y,z,w=1,h=1,d=1,m=finish){
   const o=add(p,new T.Mesh(g,c.isMaterial?c:m),x,y,z)
   o.scale.set(w,h,d)
   if(!c.isMaterial)o.userData.tint=c
   return o
 }
 const box=(...a)=>mesh(stage,cube,...a),oval=(...a)=>mesh(stage,ball,...a)
 function batch(parent){
   const groups=new Map(),normal=new T.Matrix3(),v=vec(),color=new T.Color(),local=new T.Matrix4()
   parent.updateWorldMatrix(true,true)
   const inv=parent.matrixWorld.clone().invert()
   parent.traverse(o=>{
     if(!o.isMesh)return
     const m=o.material,g=o.geometry,{position,normal:n,uv,color:col}=g.attributes
     if(!groups.has(m))groups.set(m,{p:[],n:[],c:[],t:[],idx:[]})
     const b=groups.get(m),offset=b.p.length/3
     local.multiplyMatrices(inv,o.matrixWorld);normal.getNormalMatrix(local)
     color.set(o.userData.tint??0xffffff)
     for(let i=0;i<position.count;i++){
       v.fromBufferAttribute(position,i).applyMatrix4(local).toArray(b.p,b.p.length)
       v.fromBufferAttribute(n,i).applyNormalMatrix(normal).toArray(b.n,b.n.length)
       if(m.vertexColors){
         if(col)b.c.push(col.getX(i)*color.r,col.getY(i)*color.g,col.getZ(i)*color.b)
         else color.toArray(b.c,b.c.length)
       }
       if(m.map)b.t.push(uv.getX(i),uv.getY(i))
     }
     if(g.index)for(const i of g.index.array)b.idx.push(offset+i)
     else for(let i=0;i<position.count;i++)b.idx.push(offset+i)
   })
   parent.clear()
   for(const [m,b] of groups){
     const g=new T.BufferGeometry()
     for(const [key,values,stride] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.t,2]])
       if(values.length)g.setAttribute(key,new T.Float32BufferAttribute(values,stride))
     g.setIndex(b.idx)
     add(parent,new T.Mesh(g,m))
   }
 }
 function paint(w,h,draw,rx=1,ry=1){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
   draw(canvas.getContext('2d'),w,h)
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(rx,ry);tex.anisotropy=4
   return tex
 }
 function decal(map,opacity=1,additive=false){
   return basic({map,opacity,transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending})
 }
 function radial(color,alpha){
   return paint(128,128,q=>{
     const g=q.createRadialGradient(64,64,0,64,64,64)
     alpha.forEach((v,i)=>g.addColorStop(i/(alpha.length-1),color+v))
     q.fillStyle=g;q.fillRect(0,0,128,128)
   })
 }
 const shade=decal(radial('#041123',['e9','c4','7e','31','00']),.78)
 const amber=decal(radial('#ffb55e',['d5','72','23','0e','00']),.48,true)
 const blue=decal(radial('#4cdfff',['df','7d','2a','0b','00']),.64,true)
 function spot(p,m,x,y,z,w,d){
   const o=mesh(p,plane,m,x,y,z,w,d,1);o.rotation.x=-pi/2;return o
 }
 const lathe=(points,n=20)=>new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),n)
 const pipe=new T.CylinderGeometry(.5,.5,1,10)
 function bar(p,c,a,b,w,m=finish){
   const first=vec(...a),last=vec(...b),mid=first.clone().lerp(last,.5)
   const o=mesh(p,pipe,c,mid.x,mid.y,mid.z,w,first.distanceTo(last),w,m)
   o.quaternion.setFromUnitVectors(vec(0,1,0),last.sub(first).normalize());return o
 }
 // Broad low-frequency light pools, seams, scratches and colour variation on the sports deck.
 const deckMap=paint(1024,896,(q,w,h)=>{
   const g=q.createLinearGradient(0,0,0,h)
   ;['#718897','#566e87','#5c7998','#546c89','#859ca7'].forEach((v,i)=>g.addColorStop(i/4,v))
   q.fillStyle=g;q.fillRect(0,0,w,h)
   for(let x of [-3.6,3.6]){
     const cx=512+x*64,cy=448
     const halo=q.createRadialGradient(cx,cy,20,cx,cy,264)
     halo.addColorStop(0,'#abd3fd95');halo.addColorStop(.7,'#8dc6eb39');halo.addColorStop(1,'#82c4ef00')
     q.fillStyle=halo;q.fillRect(cx-280,cy-280,560,560)
   }
   for(let j=0;j<h;j+=64)for(let i=0;i<w;i+=64){
     q.fillStyle=rnd()>.5?'#adc8d40b':'#000e270a';q.fillRect(i,j,64,64)
     q.strokeStyle='#1128434d';q.lineWidth=.8;q.strokeRect(i,j,64,64)
     q.strokeStyle='#bbdffc33';q.lineWidth=.7;q.strokeRect(i+1,j+1,62,62)
   }
   for(let i=0;i<5000;i++){
     q.fillStyle=rnd()>.6?'#deedff16':'#133d6016'
     q.fillRect(rnd()*w,rnd()*h,rnd()*13,.5+rnd())
   }
   for(const s of [-1,1]){
     const x=512+512*s
     for(const z of [-3.5,3.5]){
       const y=448+z*64
       const edge=q.createLinearGradient(x,y,x-s*64,y)
       edge.addColorStop(0,'#081225ae');edge.addColorStop(1,'#08122500')
       q.fillStyle=edge;q.fillRect(x,y-118,-s*64,236)
       for(const d of [-1,1]){
         const spill=q.createRadialGradient(x,y+d*118,0,x,y+d*118,67)
         spill.addColorStop(0,'#ffb25aa1');spill.addColorStop(1,'#ffbc5d00')
         q.fillStyle=spill;q.fillRect(x,y+d*118-67,-s*67,134)
       }
     }
   }
 })
 const deck=standard({map:deckMap,roughness:.32,bumpMap:deckMap,bumpScale:.013})
 mesh(stage,plane,deck,0,0,0,16,14).rotation.x=-pi/2
 box(dark,0,-.17,0,16,.33,14)
 for(const s of [-1,1]){
   box(metal,s*8,-.08,0,.07,.155,14.05)
   box(cyan,s*8,-.03,0,.075,.026,14.08,lit)
   box(metal,0,-.08,s*7,16,.155,.07)
   box(cyan,0,-.03,s*7,16,.026,.072,lit)
   for(const d of [-1,1]){
     box(cream,3.6*s+2.28*d,.001,0,.052,.002,8.35)
     box(cream,3.6*s,.001,4.15*d,4.56,.002,.052)
   }
 }
 // Raised tables with regulation playing surfaces, anti-glare nets, post clamps and wheeled trusses.
 const meshNet=standard({map:paint(128,64,(q,w,h)=>{
   q.fillStyle='#061127aa';q.fillRect(0,0,w,h)
   for(let i=0;i<128;i+=16){
     q.fillStyle='#13233c';q.fillRect(i,0,3,h);q.fillRect(0,i,w,3)
     q.fillStyle='#c2daf0';q.fillRect(i,0,1,h);q.fillRect(0,i,w,1)
   }
 },18,3),side:T.DoubleSide,transparent:true,depthWrite:false})
 const boardMat=standard({roughness:.42,map:paint(512,512,(q,w,h)=>{
    const g=q.createRadialGradient(226,240,20,256,256,340)
    g.addColorStop(0,'#275adc');g.addColorStop(1,'#143793');q.fillStyle=g;q.fillRect(0,0,w,h)
    q.fillStyle='#ffffff';q.fillRect(0,0,w,4);q.fillRect(0,h-4,w,4);q.fillRect(0,0,7,h);q.fillRect(w-7,0,7,h)
    q.fillRect(255.5,0,1,h)
    const net=q.createLinearGradient(0,250,0,265)
    net.addColorStop(0,'#020a2200');net.addColorStop(.35,'#000927a6');net.addColorStop(1,'#020a2200')
    q.fillStyle=net;q.fillRect(0,250,w,15)
 })})
 const logo=new T.TextureLoader().load(url('amon-logo.png'));logo.colorSpace=T.SRGBColorSpace;logo.anisotropy=4
 // Reflect the two pendants, pool lights and wall sign analytically, without a second scene render.
 deck.onBeforeCompile=shader=>{
   shader.uniforms.polarLogo={value:logo}
   shader.fragmentShader='uniform sampler2D polarLogo;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     vec3 tile=vec3((vMapUv.x-.5)*16.,0.,(.5-vMapUv.y)*14.);
     vec3 bounce=inverseTransformDirection(-vViewPosition,viewMatrix);
     float frost=texture2D(map,vec2(2.7,5.1)*vMapUv).g-.17;
     bounce.y=abs(bounce.y)+.11*frost;
     bounce.x+=.04*frost;
     float shine=pow(clamp(1.-bounce.y,0.,1.),1.8);
     vec2 bulb=tile.xz+bounce.xz*(2.99/max(.01,bounce.y));
     bulb.x=abs(bulb.x)-3.60;
     float bloom=1./(1.+2.8*dot(bulb,bulb));
     totalEmissiveRadiance+=vec3(.69,.46,.22)*bloom*(.35+shine);
     vec2 wall=tile.xy+bounce.xy*((12.18+tile.z)/max(.001,-bounce.z));
     vec2 mark=(wall-vec2(0.,3.3))/5.8+.5;
     vec4 ink=texture2D(polarLogo,mark,4.2);
     float edge=max(abs(mark.x-.5),abs(mark.y-.5));
     totalEmissiveRadiance+=ink.rgb*ink.a*shine*.27*(1.-smoothstep(.48,.5,edge));
     vec2 falls=(vec2(abs(wall.x),wall.y)-vec2(9.,2.))*vec2(.34,.48);
     totalEmissiveRadiance+=vec3(.07,.34,.54)*shine/(1.+dot(falls,falls));
   `)
 }
 deck.customProgramCacheKey=()=>'polar-floor-1'
 const badge=basic({map:logo,alphaTest:.15,transparent:true,depthWrite:false})
 const rim=0x9dcee9
 for(const x of [-3.6,3.6]){
   spot(stage,shade,x,.006,0,3.28,5.23)
   spot(stage,shade,x,.007,0,2.42,4.29)
   box(0x132441,x,.713,0,1.523,.092,2.738)
   box(rim,x,.691,0,1.526,.008,2.742)
   box(0x113289,x,.747,0,1.525,.024,2.74)
   mesh(stage,plane,boardMat,x,.76,0,1.525,2.74).rotation.x=-pi/2
   mesh(stage,plane,meshNet,x,.83625,0,1.83,.1525)
   box(0xffffff,x,.9075,0,1.83,.01,.004,lit)
   for(const s of [-1,1]){
     const post=x+s*.915
     box(dark,post,.803,0,.022,.23,.026)
     box(metal,post,.915,0,.024,.009,.028,gloss)
     box(metal,x+s*.822,.708,0,.192,.023,.04)
     box(dark,x,.61,s*1.04,1.26,.056,.055)
     box(dark,x,.236,s*1.04,1.23,.035,.035)
     mesh(stage,plane,badge,x,.717,s*1.372,.068,.068).rotation.y=s<0?pi:0
     for(const d of [-1,1]){
       const xx=x+d*.589,zz=s*1.04
       box(dark,xx,.385,zz,.063,.583,.063)
       box(metal,xx,.13,zz,.07,.078,.069,gloss)
       box(0x354763,xx,.482,zz,.066,.14,.066)
       mesh(stage,pipe,dark,xx,.057,zz,.109,.047,.109).rotation.z=pi/2
       mesh(stage,pipe,rim,xx,.057,zz,.047,.05,.047).rotation.z=pi/2
       spot(stage,shade,xx,.008,zz,.4,.32)
       bar(stage,metal,[xx,.262,zz],[xx,.676,s*.415],.032)
     }
     box(dark,x+s*.589,.28,0,.035,.046,2.13)
   }
   // Enamel pendant, warm ring and capsule, ceiling flex, small engraved cap.
   mesh(stage,pipe,dark,x,4.99,0,.032,3.72,.032)
   mesh(stage,pipe,gold,x,3.43,0,.139,.21,.139,gloss)
   mesh(stage,lathe([[.65,0],[.641,.09],[.598,.168],[.512,.244],[.32,.314],[.137,.34],[.12,.369],[.03,.371]],44),red,x,2.99,0,1,1,1,gloss)
   mesh(stage,pipe,0xfff3cf,x,2.99,0,1.29,.018,1.29,lit)
   mesh(stage,new T.TorusGeometry(.648,.016,8,48),gold,x,2.99,0,1,1,1,gloss).rotation.x=pi/2
   mesh(stage,plane,amber,x,2.955,0,2.3,.59)
   mesh(stage,plane,amber,x,2.955,0,2.3,.59).rotation.y=pi
   for(const s of [-1,1])spot(stage,amber,x,.003,s*1.97,1.47,2.53)
   add(root,new T.PointLight(0xffdeab,6.2,5.8,2),x,2.86,0)
 }
 // Back wall mural, steel trusses, pools & ceiling.
 const mural=paint(1536,512,(q,w,h)=>{
   const g=q.createLinearGradient(0,0,0,h)
   ;['#0b172a','#263d5a','#122841','#395279'].forEach((v,i)=>g.addColorStop(i/3,v))
   q.fillStyle=g;q.fillRect(0,0,w,h)
   for(const i of [0,1,2]){
     q.fillStyle=['#b73426','#ffdbad','#a6231a'][i]
     const z=i*41
     q.beginPath();q.moveTo(103,434+z);q.bezierCurveTo(531,5+z,983,556+z,1445,-45+z)
     q.bezierCurveTo(1070,590+z,527,34+z,103,434+z);q.fill()
   }
 })
 box(0x0e2036,0,6.86,-1.7,28,.19,21.6)
 box(0x132841,0,3,-12.4,28,8,.35)
 mesh(stage,plane,basic({map:mural}),0,3.28,-12.2,19.5,6.5)
 mesh(stage,plane,badge,0,3.3,-12.18,5.8,5.8)
 for(let z=-11;z<=8;z+=2.25){
   box(dark,0,6.64,z,27,.32,.16)
   box(metal,0,6.47,z,27,.045,.23)
   for(const x of [-9,-6,6,9]){
     mesh(stage,pipe,dark,x,6.28,z,.22,.33,.22)
     mesh(stage,pipe,x*x>40?cyan:0xffffed,x,6.11,z,.215,.024,.215,lit)
   }
 }
 for(const s of [-1,1]){
   box(dark,13.3*s,3,-2,.2,8,23)
   box(metal,s*6,6.47,-2,.18,.22,19)
   // Brass rails and upholstered banquettes beside the deck.
   for(const z of [-3.5,3.5]){
     const x=8.54*s
     box(dark,x,-.1,z,1.1,.19,3.85)
     box(gold,x,.285,z,1,.051,3.66,gloss)
     for(let i=-6;i<=6;i++){
       const zz=z+i*.276
       box(0x941b21,x,.404,zz,1,.195,.267,gloss)
       mesh(stage,pipe,red,x-s*.477,.407,zz,.19,.272,.19,gloss).rotation.x=pi/2
       box(0xaa2126,x+s*.365,.79,zz,.242,.646,.268,gloss).rotation.z=-s*.12
       mesh(stage,pipe,red,x+s*.404,1.091,zz,.237,.272,.237,gloss).rotation.x=pi/2
     }
     for(const d of [-1,1]){
       const zz=z+1.79*d
       for(const ax of [-.39,.39])box(gold,x+ax,.137,zz,.039,.293,.059,gloss)
       box(gold,x+.41*s,.87,zz,.033,1.3,.033,gloss)
       oval(warm,x+.41*s,1.51,zz,.22,.22,.22,lit)
       mesh(stage,plane,amber,x+.41*s,1.51,zz,1.1,1.1).rotation.y=-pi*s/2
     }
     box(gold,x+.44*s,1.227,z,.042,.042,3.62,gloss)
   }
 }
 // Street-facing glass. Night lights sit behind the faint reflected room.
 box(dark,0,3.18,7.23,27,7.26,.28)
 const glazing=paint(1536,256,(q,w,h)=>{
   const g=q.createLinearGradient(0,0,0,h)
   ;['#070e1e','#22486b','#1d324c','#456987','#1d354a'].forEach((v,i)=>g.addColorStop(i/4,v))
   q.fillStyle=g;q.fillRect(0,0,w,h)
   for(let j=0;j<90;j++){
     const x=rnd()*w,y=102+rnd()*72,r=4+12*rnd()
     const glow=q.createRadialGradient(x,y,0,x,y,r)
     glow.addColorStop(0,j%4?'#ffe5acb6':'#f926246c')
     glow.addColorStop(1,'#ffb85a00')
     q.fillStyle=glow;q.fillRect(x-r,y-r,2*r,2*r)
   }
   for(let j=0;j<32;j++){
     const x=rnd()*w
     q.fillStyle='#cadbff0b';q.beginPath();q.moveTo(x,0);q.lineTo(x+17,0)
     q.lineTo(x-88,h);q.lineTo(x-105,h);q.closePath();q.fill()
   }
 })
 mesh(stage,plane,basic({map:glazing}),0,1.58,7.06,22.86,3.13).rotation.y=pi
 const reflection=new T.TextureLoader().load(url('amon-window.jpg'))
 reflection.colorSpace=T.SRGBColorSpace
 reflection.wrapS=T.MirroredRepeatWrapping
 reflection.repeat.x=-1.98;reflection.offset.x=1.49
 mesh(stage,plane,decal(reflection,.17,true),0,1.58,7.05,22.86,3.13).rotation.y=pi
 for(const y of [.14,3.2]){
   box(gold,0,y,7.01,23,.086,.085,gloss)
   box(metal,0,y+.075,7.01,23,.054,.082,gloss)
 }
 for(let i=-23;i<=23;i++){
   const x=i*.481
   oval(warm,x,3.21,6.965,.083,.083,.083,lit)
   mesh(stage,plane,amber,x,3.21,6.91,.73,.71).rotation.y=pi
 }
 for(let i=-6;i<=6;i++){
   box(metal,i*1.52,1.6,7.04,.055,3.2,.08,gloss)
   box(gold,i*1.52,1.6,6.994,.017,3.2,.012,gloss)
   box(dark,i*1.52+.76,.285,7.02,1.49,.42,.055)
   box(gold,i*1.52+.76,.525,7.018,1.49,.032,.056,gloss)
 }
 for(const s of [-1,1]){
   box(gold,s*.75,1.53,7.012,1.5,3.06,.08,gloss)
   box(0x152737,s*.75,1.54,6.964,1.36,2.92,.025)
   box(gold,s*.11,1.09,6.89,.036,.5,.036,gloss)
   mesh(stage,plane,badge,s*.75,1.62,6.938,.91,.91).rotation.y=pi
 }
 mesh(stage,plane,basic({map:paint(512,92,(q,w,h)=>{
   q.fillStyle='#103748';q.fillRect(0,0,w,h);q.fillStyle='#ffedcd';q.textAlign='center';q.font='bold 64px sans-serif';q.fillText('AUSGANG',256,68)
 })}),0,3.61,7.01,2.35,.42).rotation.y=pi
 add(root,new T.HemisphereLight(0xe4f6ff,0xacc7ff,1.63))
 add(root,new T.DirectionalLight(0xffefd7,1.56),-6,9,5)
 add(root,new T.DirectionalLight(0x66ccff,1.87),4,5,-9)
 // Smooth ice caps on eroded volcanic rock. Vertex tint shades fissures and the waterline.
 const stone=new T.TextureLoader().load(url("amon-rock.jpg"))
 stone.colorSpace=T.SRGBColorSpace;stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.anisotropy=4
 const rock=standard({map:stone,roughness:.72,bumpMap:stone,bumpScale:.091,vertexColors:true})
 function cliff(x,z,w,h,d){
   const geo=new T.IcosahedronGeometry(1,7),p=geo.attributes.position,C=[],uv=geo.attributes.uv,c=new T.Color(),light=new T.Color(0x74e7ff)
   const r=rnd()*15
   for(let i=0;i<p.count;i++){
     let u=p.getX(i),v=p.getY(i),f=p.getZ(i)
     const a=Math.sin(u*6+f*7+r)+Math.cos(v*10+u*5)+.46*Math.sin(f*22+v*18)
     const edge=n=>Math.sign(n)*Math.abs(n)**.66
     p.setXYZ(i,edge(u)*(.98+a*.051),edge(v)*.57+.432+a*.021,edge(f)*(.98+a*.045))
     c.set(v>.43+.15*Math.sin(r+f*3+u*5)?0xffffff:v>0?0xbedaff:0x82a1cf)
     c.lerp(light,Math.max(0,-v)*.86).multiplyScalar((v>.5?1.8:1.04)+.095*a).toArray(C,i*3)
     // Keep strata aligned where exposed rock meets the ice cap.
     const side=Math.abs(x)>11
     uv.setXY(i,((side?z:x)+(side?d*p.getZ(i):w*p.getX(i)))*.32+r,.22+.45*h*p.getY(i)+.08*(side?u:f))
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.computeVertexNormals()
   mesh(stage,geo,rock,x,0,z,w,h,d)
 }
 for(const s of [-1,1]){
   for(let i=0;i<8;i++)cliff(s*12.6,i*2.35-10.6,1.4+rnd(),2+rnd()*3,1.75)
   for(let i=0;i<4;i++)cliff(s*(6.1+i*2),-11.45,1.85,1.9+rnd()*2.2,1.14)
   for(let i=0;i<8;i++)cliff(s*(3.28+i*1.14),-9.17-rnd()*.44,1.12,.34+i*.093+rnd()*.37,.8+rnd()*.46)
   for(const z of [-6.4,0,6.42])cliff(s*9.85,z,1.28,1.3+rnd()*.73,1.28)
 }
 const ripple=paint(512,256,(q,w,h)=>{
   q.fillStyle='#09629c';q.fillRect(0,0,w,h)
   for(let i=0;i<3900;i++){
     const x=rnd()*w,y=rnd()*h
     q.fillStyle=['#00153483','#2ac6ff58','#01336877','#8feeff79','#9bf5fc34'][i%5]
     q.fillRect(x,y,3+rnd()*23,1+rnd()*4)
   }
 },9,11)
 const water=standard({map:ripple,roughness:.17,bumpMap:ripple,bumpScale:.061,emissive:0x02385c})
 const sea=mesh(root,new T.PlaneGeometry(27,20,96,72),water,0,-.116,-2.6)
 const tide={value:0}
 // Animated caustics on the water. Use the existing PBR shader for the lamp reflections.
 water.onBeforeCompile=shader=>{
   shader.uniforms.polarTime=tide
   shader.uniforms.polarLogo={value:logo}
   shader.vertexShader='varying vec3 polarSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n polarSurface=vec3(position.x,position.z-.116,-position.y-2.6);')
   shader.fragmentShader='uniform float polarTime; uniform sampler2D polarLogo; varying vec3 polarSurface;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',[
    '#include <emissivemap_fragment>',
    'vec2 polarUv=vMapUv * vec2(8.7, 18.);',
    'float t=polarTime;',
    'float w=sin(polarUv.x*2.7+.61*sin(polarUv.y*3.1+t*1.35)+t*.72) + cos(polarUv.y*2.41 + 1.3*sin(polarUv.x*1.77-t) - t*.66) + sin(polarUv.x*5.-polarUv.y*2.+t)*.36;',
    'float ridge=1./(1.+w*w*49.);',
    'float glint=pow(.5+.5*sin(2.3*polarUv.x+.72*polarUv.y+t*.87),9.);',
    'vec3 bounce=inverseTransformDirection(-vViewPosition,viewMatrix);',
    'bounce.y=abs(bounce.y)+.08*w;',
    'vec2 wall=polarSurface.xy+bounce.xy*((12.18+polarSurface.z)/max(.001,-bounce.z));',
    'vec2 mark=(wall+vec2(.13*w,-3.3))/5.8+.5;',
    'vec4 ink=texture2D(polarLogo,mark,2.4);',
    'float edge=max(abs(mark.x-.5),abs(mark.y-.5));',
    'totalEmissiveRadiance+=ink.rgb*ink.a*.49*(1.-smoothstep(.48,.5,edge));',
    'vec2 falls=(vec2(abs(wall.x),wall.y)-vec2(9.,2.))*vec2(.53,.69);',
    'totalEmissiveRadiance+=vec3(.11,.54,.87)/(1.+dot(falls,falls));',
    'totalEmissiveRadiance+=vec3(.11,.54,.79)*ridge*(.15+.69*glint)+vec3(1.,1.,.85)*glint*ridge*ridge*.5;'
   ].join('\n'))
 }
 water.customProgramCacheKey=()=>'polar-shelf-1'
 sea.rotation.x=-pi/2
 const spray=paint(512,512,(q,w,h)=>{
   q.fillStyle='#347fbe';q.fillRect(0,0,w,h)
   // Feather overlapping streams, wrapping them across the scrolling seam.
   for(let i=0;i<3600;i++){
     const x=rnd()*w,y=rnd()*h,width=.6+7*rnd()**3,len=6+rnd()**2*170
     for(const z of [y,y-h]){
       const fade=q.createLinearGradient(0,z,0,z+len)
       const tint=['#e2ffff','#09599d','#3bcafa','#ffffff'][i%4]
       fade.addColorStop(0,tint+'00');fade.addColorStop(.4,tint+(i%7?'66':'ee'));fade.addColorStop(1,tint+'00')
       q.fillStyle=fade;q.fillRect(x,z,width,len)
     }
   }
 },1.3,1)
 const cascade=basic({map:spray,side:T.DoubleSide})
 for(const s of [-1,1]){
   const x=s*7.7
   const sheet=new T.PlaneGeometry(2.55,3.86,64,18)
   const pos=sheet.attributes.position
   for(let j=0;j<pos.count;j++){
     const u=pos.getX(j),y=pos.getY(j),a=(y+1.93)/3.86
     const noise=.07*Math.sin(u*19)+.085*Math.cos(u*44)+rnd()*.045
     pos.setXYZ(j,u*(1+.11*(1-a)),y+.16*noise,-1.4*Math.pow(a,2.4)+noise)
   }
   sheet.computeVertexNormals()
   mesh(stage,sheet,cascade,x,1.6,-8.68)
   cliff(x,-10.93,2.15,3.61,1.07)
   for(let i=0;i<2;i++)cliff(x+(i?1.68:-1.64),-9.83,.71,2.89+.44*rnd(),.95)
   spot(stage,blue,x,-.012,-8.04,4.7,1.9)
   mesh(stage,plane,blue,x,.24,-8,3.86,1.39)
   for(let i=0;i<35;i++){
     const r=.16+rnd()*.52
     spot(stage,blue,x+rnd()*2.7-1.35,-.054+rnd()*.04,-8.72+rnd()*.84,r,r*.68)
   }
   spot(stage,blue,x,-.035,-8.21,6,3.7)
   mesh(stage,plane,blue,x,1.69,-8,4,5)
   for(let z=-6;z<7;z+=3)spot(stage,blue,s*9.51,-.034,z,2.4,4.7)
 }
 // One shared draw call for both plumes of spray.
 const drops=new T.BufferGeometry(),stream=Array.from({length:620},(_,i)=>({
   x:(i%2?7.7:-7.7)+rnd()*2.7-1.35,z:rnd()*.41-8.65,
   phase:rnd(),vx:rnd()*1.8-.9,vz:rnd()*1.65,period:.25+rnd()*.49
 }))
 const mist=new T.BufferAttribute(new Float32Array(stream.length*3),3)
 drops.setAttribute('position',mist)
 const foam=new T.Points(drops,new T.PointsMaterial({map:radial('#dcfcff',['ff','cf','65','00']),
   size:.19,opacity:.64,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 foam.frustumCulled=false;root.add(foam)
 // Anatomical penguin silhouette, swept flippers, white bib, orange ear patches and bill.
 const black=0x101a2b,ivory=0xfff6df,orange=0xff9827
 function penguin(server){
   const base=new T.Group(),body=group(base),feet=[]
   const a=(...args)=>mesh(body,ball,...args)
   const profile=lathe([[0,.067],[.119,.081],[.168,.131],[.201,.237],[.216,.36],[.21,.48],[.195,.556],[.15,.653],[.132,.726],[.13,.811],[.119,.86],[.086,.892],[.045,.909],[0,.917]],24)
   mesh(body,profile,black,0,0,0)
   a(ivory,0,.39,.084,.368,.64,.313)
   a(ivory,0,.648,.087,.237,.275,.173)
   a(black,0,.802,.044,.289,.264,.321)
   a(black,0,.145,-.169,.21,.128,.321).rotation.x=-.48
   mesh(body,new T.ConeGeometry(.054,.225,16),orange,0,.792,.253,1,1,.62).rotation.x=pi/2-.025
   a(0xe57d0c,0,.802,.235,.095,.044,.248)
   for(const s of [-1,1]){
     a(orange,s*.114,.762,.049,.043,.15,.123).rotation.x=.39
     a(0xeaa75b,s*.102,.829,.138,.045,.045,.047)
     a(0x010407,s*.104,.829,.141,.04,.04,.043)
     a(0xffffff,s*.112,.836,.159,.011,.011,.011,lit)
     const up=server&&s===1
     const wing=a(black,s*(up?.27:.235),up?.522:.423,up?.054:-.03,.095,.466,.158)
     wing.rotation.z=s*(up?-1.17:.37)
     wing.rotation.x=up?.1:.34
     const foot=group(base,.088*s,0,.043)
     feet.push(foot)
     mesh(foot,small,orange,0,.04,.036,.141,.062,.242)
     for(const toe of [-1,0,1])mesh(foot,small,orange,.047*toe,.029,.127,.056,.046,.108).rotation.y=.19*toe
     batch(foot)
   }
   if(server){
     for(const s of [-1,1])a(0xe12819,s*.049,.645,.188,.095,.084,.044,gloss).rotation.z=s*.32
     a(0xbd130c,0,.645,.207,.055,.061,.047,gloss)
   }
   batch(body)
   return {base,body,feet}
 }
 const animal=penguin(false).base
 for(const s of [-1,1])for(let i=0;i<5;i++){
   const x=s*(4.08+.625*i),z=-8.28+(i%2)*.34
   const island=.39+.115*i
   const o=add(stage,animal.clone(),x,island-.015,z)
   o.scale.setScalar(.68+rnd()*.36);o.rotation.y=-s*(.22+rnd()*1.28)
   cliff(x,z,.794,island,.646)
   spot(stage,shade,x,island+.012,z,.65,.41)
 }
 batch(stage)
 const servers=[]
 const glass=standard({color:0xc2eaff,roughness:.08,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide})
 const cup=lathe([[.004,.088],[.036,.102],[.049,.135],[.045,.19],[.04,.201],[.038,.202],[.042,.192],[.043,.148],[0,.143]],28)
 const stem=lathe([[0,0],[.043,0],[.043,.005],[.009,.013],[.004,.088],[.032,.101]],24)
 for(let i=0;i<3;i++){
   const {base,body,feet}=penguin(true)
   root.add(base)
   base.name='Pinguin '+(i+1)
   base.scale.setScalar(1.18)
   spot(base,shade,0,.01,0,.86,.75)
   const tray=group(base,.414,.632,.058)
   mesh(tray,lathe([[0,-.021],[.2,-.019],[.224,.011],[.222,.017],[.214,.017],[.197,0],[0,0]],28),0xc3ced8,0,0,0,1,1,1,gloss)
   mesh(tray,new T.TorusGeometry(.221,.005,6,32),gold,0,.012,0,1,1,1,gloss).rotation.x=pi/2
   mesh(tray,stem,0xd3f2ff,.086,0,0,1,1,1,gloss)
   mesh(tray,cup,glass,.086,0,0)
   mesh(tray,new T.TorusGeometry(.039,.0013,6,24),0xd3f2ff,.086,.202,0,1,1,1,gloss).rotation.x=pi/2
   mesh(tray,lathe([[0,0],[.03,.007],[.041,.019],[.046,.034],[.043,.067],[0,.067]]),0xfba814,.086,.101,0,1,1,1,gloss)
   mesh(tray,pipe,warm,.086,.168,0,.086,.002,.086,lit)
   for(let j=0;j<12;j++){
     const a=j*2.4
     mesh(tray,small,warm,.086+Math.cos(a)*.045,.13+j*.003,Math.sin(a)*.045,.003,.003,.003,lit)
   }
   const bottle=beer()
   if(bottle)add(tray,bottle,-.076,.002,0).scale.setScalar(1.09)
   batch(tray)
   servers.push({base,body,feet,tray,grip:tray.position.clone(),phase:[-.32,1.06,2.96][i],stride:i,motion:0})
 }
 // The static Meshy model has a level left flipper. Add relative footfall and
 // head-turn shapes once and share the vertex data between the three servers.
 function addPenguin(obj){
   if(!obj?.isObject3D)return
   const template=obj.clone(true)
   const smooth=(x,low,high)=>T.MathUtils.smoothstep(x,low,high)
   template.traverse(o=>{
     if(!o.isMesh)return
     const g=o.geometry=o.geometry.clone(),p=g.attributes.position
     const morph=Array.from({length:4},()=>new T.BufferAttribute(new Float32Array(p.count*3),3))
     for(let i=0;i<p.count;i++){
       const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
       const foot=1-smooth(y,.046,.128),head=smooth(y,.698,.803)
       const free=smooth(-x,.2,.29)*smooth(y,.21,.33)
       const side=x>0?1:-1
       morph[0].setXYZ(i,-.019*free,0,side*.078*foot+.049*free)
       morph[side>0?1:2].setXYZ(i,0,foot*(.048-.071*z),0)
       morph[3].setXYZ(i,(z*.26-.034*x)*head,0,(-x*.26-.034*z)*head)
     }
     g.morphAttributes.position=morph;g.morphTargetsRelative=true;o.updateMorphTargets()
   })
   for(const s of servers){
     s.body.clear();s.body.add(template.clone(true))
     s.grip.set(.397,.696,.148);s.tray.position.copy(s.grip)
     s.poses=[]
     s.body.traverse(o=>{if(o.isMesh)s.poses.push(o.morphTargetInfluences)})
     for(const f of s.feet)f.visible=false
   }
 }
 let elapsed=0,frame=0
 function update(dt,time){
   dt=Math.min(.09,Math.max(0,dt||0))
   elapsed+=dt
   const t=Number.isFinite(time)?time:elapsed
   tide.value=t;ripple.offset.x=.046*t;ripple.offset.y=.025*t;spray.offset.y=.89*t
   for(let i=0;i<stream.length;i++){
     const p=stream[i],age=(t+p.phase)%p.period
     mist.setXYZ(i,p.x+p.vx*age,-.095+4.905*age*(p.period-age),p.z+p.vz*age)
   }
   mist.needsUpdate=true
   if((frame++%3)===0){
     const p=sea.geometry.attributes.position
     for(let i=0;i<p.count;i++){
       const x=p.getX(i),y=p.getY(i)
       if(Math.abs(x)<7.6&&Math.abs(y+2.6)<6.65)continue
       p.setZ(i,.019*Math.sin(x*5+y*7+t*3)+.009*Math.sin(y*12-x*6+t*4))
     }
     p.needsUpdate=true
     sea.geometry.computeVertexNormals()
   }
   for(let i=0;i<servers.length;i++){
     const s=servers[i],{base,body,feet,tray}=s
     const moving=!base.userData.serving,side=i-1
     s.motion+=(+moving-s.motion)*(1-Math.exp(-11*dt))
     const speed=.7+i*.057,r=side?.82:1.04,depth=side?4.65:3.72
     const a=s.phase,dx=-Math.sin(a)*r,dz=Math.cos(a)*depth
     const dist=moving?dt*s.motion*speed:0
     s.phase+=dist/Math.hypot(dx,dz);s.stride+=dist*12.5
     base.position.set(side*6.23+Math.cos(a)*r,0,depth*Math.sin(a))
     base.rotation.y=Math.atan2(dx,dz)
     const w=Math.sin(s.stride)*s.motion,lift=.009*Math.abs(w)+.002*Math.sin(t*3+i)
     body.position.y=lift;body.rotation.z=.064*w;body.rotation.y=.061*w
     tray.position.copy(s.grip).applyQuaternion(body.quaternion).add(body.position)
     tray.rotation.y=body.rotation.y
     if(s.poses){
       const beat=Math.cos(s.stride)*s.motion
       for(const pose of s.poses){
         pose[0]=w;pose[1]=Math.max(0,beat);pose[2]=Math.max(0,-beat)
         pose[3]=Math.sin(t*1.6+i*2)*.65+Math.cos(t*2.7)*.23
       }
       continue
     }
     feet.forEach((f,j)=>{
       const v=j?1:-1
       f.position.z=.043+v*.083*w
       f.position.y=Math.max(0,Math.cos(s.stride)*v)*.06*s.motion
       f.rotation.x=-f.position.y*2
     })
   }
 }
 update(0,0)
 return {update,addPenguin,waiters:servers.map(s=>s.base)}
}

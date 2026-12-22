import {actors} from './lane-cast.js?v=f1f72b8624e5';
import {beer,crateBeer} from './boentert.js';
export {beer,crateBeer};
import {deck} from './pin-deck.mjs?v=14';
import {gloss,varnish,reflections} from './lane-finish.mjs';
// Plan axis faces the pavement. Door centre is the middle of the western shop.
export function address(house,spread){
  const {x,z,nx,nz,address,width,eaves}=house;
  const u=-width*3.5/13,[a,b]=spread(x+nz*u,z-nx*u);
  return {id:'amish-freako',layout:'freako',addr:address,name:'Amish Freako Bowling',
    door:[a+nx*.48,b+nz*.48],facing:Math.atan2(nx,nz),noDoorModel:true,mirror:false,
    size:[16,29],theme:'cafe',extra:'',width:width*6/13,eaves,
    colors:{wood:'#a86231',floor:'#daa457',accent:'#ff6024',wall:'#073529'}};
}
export function attach(T,meta,index,ground,street,rooms,addBox,spots,roomY,artURL,frontURL,hallURL,rollURL,strikeURL,lightURL,standURL,beerURL,loadActor,mobile=false){
  const green=0x06392e,orange=0xe44c19,gold=0xf6b64e,ivory=0xffedc4,black=0x151617;
  const mats=new Map(),unit=new T.BoxGeometry(),round=new T.SphereGeometry(1,16,12);
  // Per-vertex shading keeps the same material response with street or club lighting.
  for(const geo of [unit,round]){
    const tones=[],n=geo.attributes.normal;
    for(let i=0;i<n.count;i++){
      const v=.65+.26*n.getY(i)+.12*n.getZ(i)-.12*n.getX(i);
      tones.push(v,v*.98,v*.95);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  }
  function paint(color){
    if(typeof color==='object')return color;
    if(!mats.has(color))mats.set(color,new T.MeshBasicMaterial({color,vertexColors:true,toneMapped:false}));
    return mats.get(color);
  }
  function put(parent,obj,x,y,z){parent.add(obj);obj.position.set(x,y,z);return obj}
  function group(parent,x=0,y=0,z=0){return put(parent,new T.Group(),x,y,z)}
  function mesh(parent,geo,col,x,y,z,w=1,h=1,d=1){
    const obj=put(parent,new T.Mesh(geo,typeof col==="number"&&!geo.attributes.color?new T.MeshBasicMaterial({color:col,toneMapped:false}):paint(col)),x,y,z);obj.scale.set(w,h,d);return obj;
  }
  const box=(...a)=>mesh(a[0],unit,...a.slice(1)),oval=(...a)=>mesh(a[0],round,...a.slice(1));
  const front=group(street,meta.door[0],ground,meta.door[1]),room=group(rooms,meta.door[0],roomY+55,meta.door[1]);
  front.name=room.name=meta.name;front.rotation.y=room.rotation.y=meta.facing;
  const pose=(x,z,facing=0)=>{
    const p=room.localToWorld(new T.Vector3(x,0,z));return {x:p.x,y:p.y,z:p.z,facing:meta.facing+facing};
  };
  function solid(col,x,y,z,w,h,d){
    const p=pose(x,z);addBox(p.x,p.y+y,p.z,w/2,h/2,d/2,meta.facing);
    if(col!==null)return box(room,col,x,y,z,w,h,d);
  }
  // Sample the approved art directly. Perspective-correct UVs follow the
  // edges of the original painted gable, keeping the lettering intact.
  const tex=new T.TextureLoader().load(artURL);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const art=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  function panel(parent,x,y,z,w,h,left,right,top,bottom,lowerL=left,lowerR=right){
    const geo=new T.PlaneGeometry(w,h,24,24),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i);
      uv.setXY(i,((left+(lowerL-left)*v)*(1-u)+(right+(lowerR-right)*v)*u)/1536,1-(top+(bottom-top)*v)/1024);
    }
    return mesh(parent,geo,art,x,y,z);
  }
  const w=meta.width,H=meta.eaves-.12;
  function photo(url){
    const map=new T.TextureLoader().load(url);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    return new T.MeshBasicMaterial({map,toneMapped:false})
  }
  const mural=photo(frontURL);
  function slice(parent,material,x,y,z,width,height,lt,rt,lb,rb,top,bottom){
    const geo=new T.PlaneGeometry(width,height,32,32),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i),f=material===mural?v*1.155/(1+.155*v):v;
      uv.setXY(i,((lt+(lb-lt)*f)*(1-u)+(rt+(rb-rt)*f)*u)/(material===mural?1350:810),1-(top+(bottom-top)*f)/(material===mural?1088:540));
    }
    return mesh(parent,geo,material,x,y,z);
  }
  box(front,0x112f23,0,H/2,-.18,w,H,.34);
  slice(front,mural,0,(H+3.46)/2,.01,w,H-3.46,136,1148,26,1256,65,750);
  const crown=slice(front,mural,-.23*w,H+.56,.013,w*.32,1.14,264,588,264,588,2,66);
  const pos=crown.geometry.attributes.position,uv=crown.geometry.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const v=1-uv.getY(i),u=pos.getX(i)/(.32*w)+.5,t=(v*1088-2)/64;
    const l=380-45*Math.min(1,Math.sqrt(Math.max(0,t))*1.2)-15*Math.max(0,t-.65)*3,r=443+49*Math.sqrt(Math.max(0,t))+66*Math.max(0,t-.5)*2;
    const px=l+u*(r-l);pos.setX(i,((px-136)/1012-.27)*w);uv.setX(i,px/1350);
  }
  box(front,0x173426,0,1.7,.015,w,3.4,.15);
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const width=(w-2.8)/6,x=s*(1.4+(j+.5)*width);
      const left=j===1?150:49,right=j===1?292:192;
      slice(front,mural,x,1.51,.13,width-.08,2.83,left,right,left,right,817,987);
      box(front,0xc79757,x+width/2-.04,1.51,.155,.05,2.84,.06);
      box(front,0x713316,x,2.98,.2,width,.09,.16);
    }
    box(front,0x69402c,s*1.38,1.56,.19,.09,1.48,.13);
    box(front,0xffdb8b,s*1.38,1.56,.26,.055,1.38,.05);
  }
  slice(front,mural,0,1.5,.19,2.6,2.91,492,719,492,719,818,990);
  mesh(front,new T.TorusGeometry(.166,.016,8,36),gold,0,1.1,.24);
  box(front,0x633217,0,3.19,.55,w,.62,1.32);
  slice(front,mural,0,3.19,1.22,w,.64,111,1020,111,1020,749,810);
  for(let j=0;j<7;j++)oval(front,0xffefb8,(j-3)*w/7,2.88,.82,.34,.036,.25);
  for(const side of [-1,1]){
    for(const [h,y,c] of [[.62,3.19,0xa84b13],[.05,3.48,0xffc777],[.036,2.91,0xf6a039]])
      mesh(front,new T.CylinderGeometry(.66,.66,h,32),c,side*(w/2-.01),y,.55);
    for(let i=0;i<9;i++)oval(front,0xffefa2,side*(w/2+.666*Math.sin(i*.18)),3.08,.55+.666*Math.cos(i*.18),.043,.044,.043);
  }
  const pinShape=new T.LatheGeometry([[0,0],[.033,0],[.06,.094],[.061,.132],[.048,.17],[.024,.24],[.024,.27],[.035,.33],[.031,.36],[.017,.378],[0,.381]].map(v=>new T.Vector2(...v)),20);
  const pole=group(front,w*.452,3.43,.57);
  box(pole,0x563119,0,1.98,-.3,1.04,4.27,.28);
  box(pole,gold,.46,1.98,-.1,.07,4.27,.09);
  mesh(pole,pinShape,0xffdb94,0,.24,0,6.6,10,6.6);
  for(const h of [2.67,2.96])mesh(pole,new T.CylinderGeometry(.172,.172,.18,20),0xcc3511,0,h,0);
  solid(0x302720,0,-.15,-14.5,16,.3,29);
  solid(0x211810,0,4.58,-14.5,16,.18,29);
  solid(green,0,2.25,-29,16,4.5,.18);
  solid(green,0,2.25,0,16,4.5,.16);
  panel(room,0,1.43,-.1,2.6,2.84,469,545,546,649).rotation.y=Math.PI;
  const exit=document.createElement('canvas');exit.width=256;exit.height=64;
  const ec=exit.getContext('2d');ec.fillStyle='#06392e';ec.fillRect(0,0,256,64);ec.fillStyle='white';ec.font='bold 38px sans-serif';ec.textAlign='center';ec.fillText('AUSGANG',128,46);
  mesh(room,new T.PlaneGeometry(1.7,.43),new T.MeshBasicMaterial({map:new T.CanvasTexture(exit)}),0,3.2,-.11).rotation.y=Math.PI;
  const cushion=new T.BoxGeometry(1,1,1,8,8,8);
  const cp=cushion.attributes.position;
  for(let i=0;i<cp.count;i++){
    const p=new T.Vector3().fromBufferAttribute(cp,i),q=p.clone().clampScalar(-.34,.34);
    cp.setXYZ(i,...p.sub(q).normalize().multiplyScalar(.16).add(q).toArray());
  }
  cushion.computeVertexNormals();
  const velvet=new T.ShaderMaterial({vertexShader:`
    varying vec3 N,P,V;
    void main(){
      vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
      N=normalMatrix*mat3(instanceMatrix)*normal;P=position;V=-v.xyz;
      gl_Position=projectionMatrix*v;
    }`,fragmentShader:`
    varying vec3 N,P,V;
    void main(){
      vec3 n=normalize(N),e=normalize(V),r=reflect(-e,n);
      vec3 c=vec3(.41,.036,.021)*(.24+.64*max(0.,dot(n,normalize(vec3(-.25,.78,.55))))+.28*P.y);
      c+=vec3(.28,.11,.06)*pow(max(0.,dot(r,normalize(vec3(-.22,.81,.56)))),30.);
      c+=vec3(.085,.04,.02)*smoothstep(.88,.995,cos(14.*r.x))*smoothstep(.5,.91,r.y);
      c+=vec3(.12,.06,.025)*pow(1.-abs(dot(n,e)),3.);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`});
  const seats=new T.InstancedMesh(cushion,velvet,4*18*2);room.add(seats);let count=0;
  function rib(x,y,z,w,h,d){
    const m=new T.Matrix4().makeScale(w,h,d);m.setPosition(x,y,z);seats.setMatrixAt(count++,m)
  }
  const tile=document.createElement('canvas');tile.width=tile.height=mobile?512:1024;
  const tc=tile.getContext('2d');if(mobile)tc.scale(.5,.5);
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
    tc.fillStyle=(i+j)%2?'#493324':'#b3875f';tc.fillRect(i*64,j*64,64,64);
    tc.strokeStyle='#25150844';tc.strokeRect(i*64,j*64,64,64)
  }
  for(const x of [180,512,845])for(const y of [145,415,740,960]){
    const g=tc.createRadialGradient(x,y,0,x,y,145);g.addColorStop(0,'#ffecb3bb');g.addColorStop(.21,'#ffd68455');g.addColorStop(1,'#ff933300');tc.fillStyle=g;tc.fillRect(x-145,y-145,290,290)
  }
  const tiles=new T.CanvasTexture(tile);tiles.colorSpace=T.SRGBColorSpace;tiles.anisotropy=4;
  mesh(room,new T.PlaneGeometry(16,8.5),new T.MeshBasicMaterial({map:tiles}),0,.003,-4.25).rotation.x=-Math.PI/2;
  const sign=photo(lightURL);sign.alphaTest=.46;sign.color.setRGB(1.48,1.31,1.08);
  const contour=sign.clone();contour.color.setRGB(0,0,0);
  const edging=sign.clone();edging.color.setRGB(2.1,1.1,.48);
  const halo=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{logo:{value:sign.map}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform sampler2D logo;void main(){
      vec2 p=(v-.5)*1.48+.5;float a=0.;
      for(int i=0;i<16;i++){float k=float(i)+.5;vec2 q=p+.009*k*vec2(cos(2.4*k),sin(2.4*k));a+=step(max(abs(q.x-.5),abs(q.y-.5)),.5)*texture2D(logo,q,3.8).a*(1.-k/17.);}
      gl_FragColor=vec4(1.,.51,.13,min(1.,a*.158));}`});
  const plane=new T.PlaneGeometry(1,1);
  function lightbox(side,z){
    const mount=group(room,side*7.884,2.52,z);mount.rotation.y=-side*Math.PI/2;
    mesh(mount,plane,halo,0,0,.005,3.8,3.8);
    for(let i=0;i<=6;i++)mesh(mount,plane,i===6?sign:i===5?edging:contour,0,0,.024+i*.021,i===5?2.63:2.56,i===5?2.63:2.56);
  }
  const guest=group(room,-4.93,0,-5.22);guest.rotation.y=2.24;
  const cut=photo(standURL);cut.alphaTest=.48;cut.side=T.DoubleSide;
  mesh(guest,plane,cut,0,1.013,0,1.016,1.96);
  mesh(guest,new T.CylinderGeometry(.42,.46,.075,48),0x241d14,0,.04,0);
  mesh(guest,new T.CylinderGeometry(.437,.439,.015,48),gold,0,.055,0);
  solid(null,-4.93,.7,-5.22,.81,1.4,.51);
  const enamel=new T.ShaderMaterial({vertexShader:`varying vec3 N,V;void main(){vec4 v=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;V=-v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec3 N,V;void main(){vec3 n=normalize(N),r=reflect(-normalize(V),n);
    vec3 c=vec3(.97,.65,.31)*(.43+.41*n.y+.13*n.z-.1*n.x);
    c+=vec3(.82,.67,.5)*pow(max(0.,dot(r,normalize(vec3(-.2,.7,.5)))),16.);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`});
  const balls=new T.SphereGeometry(.144,44,32);
  const lacquer=['#d43a09','#066f63','#50205e','#124570','#d07910','#971033','#093a2b','#182533'].map((h,i)=>new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(h)},seed:{value:i*2.7}},
    vertexShader:`varying vec3 N,P,V;void main(){vec4 v=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;P=normal;V=-v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec3 N,P,V;uniform vec3 tint;uniform float seed;
    void main(){
      vec3 n=normalize(N),p=normalize(P),e=normalize(V),r=reflect(-e,n);
      float u=sin(p.x*7.+sin(p.y*8.+seed)+p.z*6.)+sin(p.z*8.+p.y*4.+seed);
      float mar=.5+.5*cos(u*3.1+sin(p.y*8.));
      vec3 c=tint*(.28+.62*mar)+vec3(.036,.024,.021)*pow(mar,11.);
      c*=.14+.92*max(0.,dot(n,normalize(vec3(-.25,.84,.59))));
      c+=vec3(.65,.39,.2)*pow(1.-clamp(dot(n,e),0.,1.),3.);
      c+=vec3(1.,.89,.68)*smoothstep(.962,.997,cos(14.*r.x))*smoothstep(.54,.65,r.y)*(1.-smoothstep(.8,.93,r.y));
      c+=vec3(1.,.86,.75)*pow(max(0.,dot(r,normalize(vec3(-.4,.62,.7)))),64.);
      c+=vec3(.46,.79,1.)*pow(max(0.,dot(r,normalize(vec3(.8,.3,.4)))),45.);
      c+=vec3(.26,.17,.1)*exp(-80.*abs(r.y+.32));
      float d=min(length(p-normalize(vec3(0.,-.23,1.))),length(vec3(abs(p.x),p.yz)-normalize(vec3(.19,.22,1.))));
      c+=vec3(.43,.34,.23)*exp(-200.*abs(d-.107));
      gl_FragColor=vec4(mix(vec3(.002,.001,.004),c,smoothstep(.087,.105,d)),1.);
      #include <colorspace_fragment>
    }`}));
  function surface(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshBasicMaterial({map,toneMapped:false})
  }
  const prints=[0,1].map(n=>surface(512,704,g=>{
    g.fillStyle=n?'#133e35':'#c94d28';g.fillRect(0,0,512,704);
    g.fillStyle='#ffdda5';g.beginPath();g.arc(256,308,194,0,7);g.fill();
    g.fillStyle=n?'#d75222':'#183629';
    for(let i=-1;i<=1;i++){
      g.save();g.translate(256+i*89,395+Math.abs(i)*25);g.rotate(i*.29);
      const pin=new Path2D('M-29 0 Q-51 -53 -21 -128 Q-10 -160 -22 -211 A23 26 0 1 1 22 -211 Q10 -160 21 -128 Q51 -53 29 0Z');
      g.fill(pin);g.fillStyle='#ffdda5';g.fillRect(-18,-171,36,9);g.fillRect(-18,-187,36,7);g.restore()
    }
    g.fillStyle='#291a18';g.beginPath();g.arc(243,405,82,0,7);g.fill();
    g.fillStyle='#ffdda5';for(const [x,y] of [[205,380],[231,369],[228,401]]){g.beginPath();g.arc(x,y,8,0,7);g.fill()}
    g.textAlign='center';g.font='bold 33px sans-serif';g.fillText('A M I S H   F R E A K O',256,73);
    g.font='italic bold 82px Georgia';g.fillText(n?'Spare!':'Strike!',256,597);
    g.font='bold 22px sans-serif';g.fillText('B O W L I N G    •    M Ü N C H E N',256,661)
  }))
  const walnut=surface(768,288,g=>{
    g.fillStyle='#76361d';g.fillRect(0,0,768,288);
    for(let j=0;j<290;j++){g.fillStyle=j%3?'#3e180f33':'#fcb76855';g.fillRect(0,j,768,1.2+.65*Math.sin(j*47))}
    for(const x of [128,640]){const r=g.createRadialGradient(x,144,0,x,144,171);r.addColorStop(0,'#ffb341cd');r.addColorStop(1,'#fb842400');g.fillStyle=r;g.fillRect(0,0,768,288)}
  })
  const radial=surface(128,128,g=>{const f=g.createRadialGradient(64,64,1,64,64,64);f.addColorStop(0,'white');f.addColorStop(.4,'#ffffff50');f.addColorStop(1,'#ffffff00');g.fillStyle=f;g.fillRect(0,0,128,128)})
  const shade=new T.MeshBasicMaterial({map:radial.map,color:0x0b0604,transparent:true,opacity:.88,depthWrite:false})
  const bloom=new T.SpriteMaterial({map:radial.map,color:0xff9b36,blending:T.AdditiveBlending,depthWrite:false})
  const shapes=new Map()
  function cylinder(x,y,z,r,b,h,col){
    const key=r/b
    if(!shapes.has(key))shapes.set(key,new T.CylinderGeometry(key,1,1,20))
    const part=mesh(room,shapes.get(key),paint(col),x,y,z,b,h,b)
    if(!part.geometry.attributes.color){
      const normal=part.geometry.attributes.normal,colors=[]
      for(let i=0;i<normal.count;i++){const f=.81+.18*normal.getX(i)+.12*normal.getY(i);colors.push(f,f,f)}
      part.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    }
  }
  const weave=['#ce872f','#185849'].map(color=>surface(224,224,g=>{
    g.fillStyle=color;g.fillRect(0,0,224,224)
    for(let i=0;i<224;i+=3){g.fillStyle='#fffbda12';g.fillRect(0,i,224,1);g.fillStyle='#1306061f';g.fillRect(i,0,1,224)}
    g.strokeStyle='#ffda9480';g.lineWidth=2;g.strokeRect(21,21,182,182)
    g.lineWidth=6;g.translate(112,112);g.rotate(Math.PI/4);g.strokeRect(-42,-42,84,84);g.strokeRect(-27,-27,54,54)
    const v=g.createRadialGradient(0,-29,24,0,0,139);v.addColorStop(0,'#00000000');v.addColorStop(1,'#160500af');g.fillStyle=v;g.fillRect(-180,-180,360,360)
  }))
  for(const side of [-1,1]){
    solid(0x18251a,side*8,2.25,-14.5,.2,4.5,29);
    for(const z of [-5.7,-14,-22])lightbox(side,z);
    // Opposing benches share one table. All solids stay off the central walk.
    const x=side*5.01,mid=-2.46;
    for(const dir of [-1,1]){
      const z=mid+dir*1.03;
      solid(0x371b14,x,.188,z,3.32,.376,.86);
      solid(null,x,.79,z+dir*.365,3.32,1.02,.27);
      box(room,0xae6a2d,x,.105,z,3.34,.029,.87);
      box(room,0x552416,x,.81,z+dir*.445,3.34,.95,.135);
      box(room,0xf7b65a,x,1.285,z+dir*.411,3.34,.026,.172);
      for(let i=0;i<18;i++){
        const xx=x+(i-8.5)*.184;
        rib(xx,.415,z,.189,.23,.875);rib(xx,.885,z+dir*.329,.189,.815,.29);
      }
      for(const end of [-1,1]){
        const xx=x+end*1.635;
        box(room,0x6a2f1e,xx,.355,z,.105,.68,.92);
        box(room,0xe29d4f,xx,.705,z,.12,.024,.925);
        const pillow=mesh(room,cushion,weave[end===dir?0:1],xx-end*.28,.733,z+dir*.074,.435,.411,.224);
        pillow.rotation.set(-dir*.26,dir*end*.25,end*.16)
      }
    }
    solid(0x56291b,x,.731,mid,2.64,.086,1.01);
    box(room,gold,x,.733,mid,2.66,.018,1.025);
    for(const dx of [-.88,.88]){
      solid(black,x+dx,.36,mid,.13,.72,.135);
      box(room,0xaf7030,x+dx,.043,mid,.48,.055,.52)
    }
    // Backlit walnut, brass rails and original house posters.
    for(let i=0;i<31;i++){
      const tone=[0x622b18,0x713421,0x894327,0x773621][i%4];
      box(room,tone,x+(i-15)*.15,.84,-.144,.143,1.68,.084);
      box(room,tone,side*7.84,.84,-.2-i*.15,.093,1.68,.143)
    }
    for(const y of [.13,1.64]){
      box(room,gold,x,y,-.208,4.68,.033,.066);
      box(room,gold,side*7.78,y,-2.46,.06,.033,4.68)
    }
    const wall=group(room,side*7.78,2.58,mid);wall.rotation.y=-side*Math.PI/2;
    for(const [d,idx] of [[-1,0],[1,1]]){
      const zz=d*.734;
      box(wall,0x362017,zz,0,0,1.266,1.7,.1);
      box(wall,0xe9a456,zz,0,.052,1.205,1.637,.014);
      mesh(wall,plane,prints[idx],zz,0,.07,1.14,1.565);
    }
    mesh(room,plane,walnut,x,.776,mid,2.635,1.004).rotation.x=-Math.PI/2;
    mesh(room,plane,shade,x,.020,mid,4.56,4.08).rotation.x=-Math.PI/2;
    for(const dx of [-.88,.88]){
      const px=x+dx;
      cylinder(px,.805,mid,.106,.125,.043,0xbf7829);
      cylinder(px,.956,mid,.021,.027,.29,0xd19340);
      cylinder(px,1.112,mid,.105,.205,.178,0xffbd6c);
      cylinder(px,1.028,mid,.204,.204,.019,0xffefb5);
      cylinder(px,1.21,mid,.056,.075,.025,0xd79c43);
      put(room,new T.Sprite(bloom),px,1.092,mid).scale.set(.96,.84,1)
    }
    for(const dx of [-.55,.55])for(const d of [-1,1]){
      const xx=x+dx,zz=mid+d*.305;
      cylinder(xx,.784,zz,.1,.1,.012,0xc4a279);
      cylinder(xx,.88,zz,.068,.058,.176,dx*d>0?0xbd4311:0xdd8414);
      cylinder(xx,.971,zz,.069,.069,.01,0xffce81);
      box(room,0xffebb2,xx+.01,1.005,zz,.009,.124,.009).rotation.z=.28;
      oval(room,0xff8138,xx+.057,.97,zz,.043,.041,.013)
    }
    cylinder(x,.843,mid,.181,.113,.126,0x2d5945);
    for(let j=0;j<14;j++)oval(room,j%3?0xffbe5b:0xec9935,x+Math.sin(j*2.4)*.03*Math.sqrt(j),.935-j*.002,mid+.03*Math.sqrt(j)*Math.cos(j*2.4),.049,.033,.054);
    for(const d of [-1,1]){
      const xx=x+d*1.84;
      solid(0x39211a,xx,.43,-.54,.48,.84,.48);
      box(room,gold,xx,.816,-.54,.49,.032,.49);
      for(let i=0;i<11;i++){
        const a=i*2.4,r=.18+.06*Math.sin(i),h=.44+.155*Math.cos(i*3);
        const leaf=oval(room,[0x417747,0x739449,0x275838][i%3],xx+Math.sin(a)*r,.88+h*.68,-.54+Math.cos(a)*r,.079,h,.054);
        leaf.rotation.order='YXZ';leaf.rotation.y=a;leaf.rotation.x=.24+.57*(i%4)/3
      }
    }
    for(const x of [side*2.95,side*7.15]){
      solid(0x102e25,x,.33,-7.2,.79,.66,1.04);
      mesh(room,cushion,enamel,x,.74,-7.21,.85,.32,1.06);
      mesh(room,cushion,0x15140f,x,.575,-6.685,.66,.42,.15);
      solid(0x241b16,x,.24,-6.155,.63,.48,1.05);
      box(room,0x101818,x,.495,-6.15,.72,.07,1.18);
      for(const dx of [-.336,0,.336]){
        mesh(room,new T.CylinderGeometry(.024,.024,1.21,16),0xe3cdab,x+dx,.537,-6.15).rotation.x=Math.PI/2;
      }
      for(let j=0;j<3;j++)box(room,j===1?0x67452b:0xe9d5bf,x,.5-j*.025,-5.552,.73,.02,.034);
      for(let i=0;i<6;i++){
        const orb=mesh(room,balls,lacquer[(i+(side>0?3:0))%8],x+(i%2-.5)*.331,.665,-6.48+.33*Math.floor(i/2));
        orb.rotation.set(-1.04+.26*Math.sin(i*3.7),.38*Math.cos(i),i*1.35);
      }
    }
  }
  for(const z of [-2,-6,-10,-15,-20,-25])for(const x of [-5,0,5]){
    box(room,black,x,4.23,z,.04,.5,.04);
    oval(room,black,x,3.95,z,.59,.19,.59);
    oval(room,0xffffff,x,3.87,z,.55,.15,.55);
    for(const h of [3.78,3.83])mesh(room,new T.TorusGeometry(.515,.011,5,32),0xaf8e5e,x,h,z).rotation.x=Math.PI/2;
    for(let j=0;j<8;j++)box(room,0x806344,x+.51*Math.sin(j*Math.PI/4),3.835,z+.51*Math.cos(j*Math.PI/4),.012,.154,.012);

  }
  const lamp=document.createElement('canvas');lamp.width=lamp.height=128;
  const lc=lamp.getContext('2d'),gl=lc.createRadialGradient(64,64,0,64,64,64);
  gl.addColorStop(0,'#ffb74c90');gl.addColorStop(.4,'#ff953a42');gl.addColorStop(1,'#ff922000');lc.fillStyle=gl;lc.fillRect(0,0,128,128);
  const glow=new T.SpriteMaterial({map:new T.CanvasTexture(lamp),transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  for(const z of [-2,-6,-10,-15,-20,-25])for(const x of [-5,0,5]){
    put(room,new T.Sprite(glow),x,3.72,z+.38).scale.set(2.4,1.3,1)
  }
  const root=group(room,0,.02,-8.5);
  solid(null,0,.29,-18.49,15.8,.58,19.92);
  box(room,0xbf8650,0,.006,-6.12,8.4,.012,4.76);
  box(room,black,0,.015,-8.48,12,.01,.04);
  box(root,0x0b1614,0,.42,-19.85,15.9,.86,.27);
  box(root,0x075542,0,2.56,-19.68,15.9,3.45,.2);
  box(root,0x72db88,0,1.98,-19.51,15.9,.044,.08);
  // One high resolution lanePanel panel per lane, with real raised edges.
  function lanePanel(lane){
    const c=document.createElement('canvas');c.width=mobile?384:768;c.height=mobile?672:1344;
    const g=c.getContext('2d');
    if(mobile)g.scale(.5,.5);
    function gradient(y,end,stops){
      const gr=g.createLinearGradient(0,y,0,end);
      stops.forEach(([p,color])=>gr.addColorStop(p,color));return gr
    }
    function halo(x,y,r,col){
      const h=g.createRadialGradient(x,y,0,x,y,r);h.addColorStop(0,col);h.addColorStop(1,'transparent');
      g.fillStyle=h;g.fillRect(x-r,y-r,r*2,r*2);
    }
    function poly(points,fill,edge,width=4){
      g.beginPath();for(const p of points)g.lineTo(...p);g.closePath();g.fillStyle=fill;g.fill();
      if(edge){g.lineWidth=width;g.strokeStyle=edge;g.stroke()}
    }
    const brass=gradient(220,780,[[0,'#88552b'],[.18,'#ffec97'],[.4,'#b17f3e'],[.8,'#ffdf84'],[1,'#975123']]);
    g.fillStyle=gradient(0,840,[[0,'#031913'],[.4,'#073124'],[.9,'#07603f'],[1,'#12cc83']]);g.fillRect(0,0,768,850);
    halo(384,413,340,'#0dac6877');
    if(lane%2===0)poly([[230,221],[384,279],[538,221],[384,707]],brass,'#ffdc87');
    halo(384,397,124,'#ff9437');
    const r=lane%2?70:102;
    poly(Array.from({length:8},(_,i)=>[384+Math.cos(i*Math.PI/4)*(i%2?r*.29:r),397+Math.sin(i*Math.PI/4)*(i%2?r*.29:r*1.25)]),'#ff5015','#ffd881',6);
    halo(384,396,39,'#fffbea');
    g.fillStyle='#12211b';g.fillRect(0,844,768,500);
    for(let i=0;i<768;i+=32){
      g.fillStyle=gradient(844,1344,[[0,'#ffbd50'],[.42,'#74562d'],[1,'#ce8e44']]);g.fillRect(i,844,9,500);
      g.fillStyle='#ffe2a8';g.fillRect(i,844,2,500);
    }
    g.shadowColor='#080700';g.shadowBlur=23;g.shadowOffsetY=18;
    poly([[75,914],[693,914],[384,1290]],gradient(910,1300,[[0,'#ff8b23'],[.56,'#ec4d09'],[1,'#ae2805']]),'#ffcb69',7);
    g.shadowBlur=0;g.shadowOffsetY=6;g.shadowColor='#a93a0f';
    g.font='italic 900 124px Georgia';g.textAlign='center';g.fillStyle='#fff0c1';g.fillText('0'+lane,384,1085);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=mobile?2:8;
    mesh(root,new T.PlaneGeometry(2.002,3.5),new T.MeshBasicMaterial({map:tex,toneMapped:false}),2*(lane-4),2.56,-19.44);
  }
  for(let i=1;i<=7;i++)lanePanel(i);
  for(const [y,color,h] of [[2.124,0x88ffca,.029],[2.074,0xe29236,.044],[.846,0xff963a,.035]])
    box(root,new T.MeshBasicMaterial({color,toneMapped:false}),0,y,-19.39,14,h,.08);

  for(let i=0;i<7;i++){
    const x=(i-3)*2;
    box(root,0x020606,x,.81,-19.34,2,.052,.25);
    for(const side of [-1,1]){
      box(root,0x212525,x+side*.88,.39,-19.33,.16,.82,.62);
      box(root,0xcac0a2,x+side*.88,.41,-19.01,.023,.69,.038);
      box(root,0xffebb2,x+side*.61,.67,-19.12,.074,.032,.06);
    }
  }
  const c=document.createElement('canvas');c.width=256;c.height=2048;
  const ctx=c.getContext('2d');
  for(let i=0;i<16;i++)for(let j=-1;j<10;j++){
    ctx.fillStyle=['#cf8d51','#e4ac68','#d79a5b','#ebb878','#e1a664'][(i*7+j*3+5)%5];
    ctx.fillRect(i*16,j*240+i*97%240,16,240);
  }
  ctx.fillStyle='#653a31';
  for(let i=-3;i<=3;i++){
    const x=128+i*30,y=1610+Math.abs(i)*18;
    ctx.beginPath();ctx.moveTo(x,y-14);ctx.lineTo(x-6,y+5);ctx.lineTo(x+6,y+5);ctx.fill();
  }
  for(let i=0;i<800;i++){
    ctx.fillStyle=i%3?'#5c24091a':'#ffeea825';
    ctx.fillRect((i*71.37)%256,(i*151.19)%2048,.6,80+30*Math.cos(i));
  }
  for(const y of [64,530,1055,1560,2000]){
    const light=ctx.createRadialGradient(128,y,0,128,y,180);
    light.addColorStop(0,'#fffada95');light.addColorStop(.24,'#fff2bb4d');light.addColorStop(1,'#ffeeaa00');
    ctx.fillStyle=light;ctx.fillRect(0,y-180,256,360);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const shadeDoc=document.createElement('canvas');shadeDoc.width=shadeDoc.height=64;
  const shadeCtx=shadeDoc.getContext('2d'),fade=shadeCtx.createRadialGradient(32,32,1,32,32,32);
  fade.addColorStop(0,'#100204aa');fade.addColorStop(1,'#13040b00');shadeCtx.fillStyle=fade;shadeCtx.fillRect(0,0,64,64);
  const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeDoc),transparent:true,depthWrite:false});
  const board=new T.PlaneGeometry(1.12,19.5),wood=new T.MeshBasicMaterial({map,toneMapped:false});

  const approachMap=map.clone();approachMap.wrapS=T.RepeatWrapping;approachMap.repeat.set(6,.22);approachMap.offset.y=.32;approachMap.needsUpdate=true;
  const approach=mesh(room,new T.PlaneGeometry(8.42,4.76),new T.MeshBasicMaterial({map:approachMap,toneMapped:false}),0,.013,-6.12);
  approach.rotation.x=-Math.PI/2;
  const geo=pinShape;
  const mat=gloss(T,false);

  spots.push({...pose(0,-.8),kind:'exit',bar:index,sub:0});
  const sounds={};
  let loading=false;
  function preload(ctx){
    if(!ctx||loading)return;
    loading=true;
    for(const [name,url] of Object.entries({roll:rollURL,pin:strikeURL})){
      if(url)fetch(url).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>sounds[name]=b).catch(()=>{loading=false});
    }
  }
  const lanes=[];
  for(const offset of [-6,-4,-2,0,2,4,6]){
    const rig=group(root,offset,0,0),pins=[];
    const boardMesh=mesh(rig,board,varnish(T,map),0,0,-9.75);boardMesh.rotation.x=-Math.PI/2;
    for(const side of [-1,1]){
      box(rig,0x0d131b,side*.682,-.017,-9.75,.243,.04,19.5);
      box(rig,0x26f6ad,side*.785,.014,-9.75,.024,.038,19.5);
      box(rig,0x523726,side*.896,.018,-9.75,.19,.04,19.5);
    }
    for(const side of [-1,1]){
      box(rig,0xd1d7c7,side*.588,.008,-9.75,.014,.013,19.5);
      box(rig,0x354851,side*.747,.002,-9.75,.027,.02,19.5);
      box(rig,0x0e1114,side*.909,.032,-9.75,.172,.024,19.5);
    }
    for(let row=0;row<4;row++)for(let col=0;col<=row;col++){
      const mesh=new T.Mesh(geo,mat);
      const x=(col-row/2)*.305,d=18+row*.264;
      mesh.position.set(x,0,-d);rig.add(mesh);
      pins.push({mesh,x,d,startX:x,startD:d});
    }
    if(Math.abs(offset)>2){reflections(boardMesh,pins,null);continue;}
  const sphere=new T.SphereGeometry(.108,48,32);
  const ball=new T.Mesh(sphere,gloss(T,true));
  rig.add(ball);reflections(boardMesh,pins,ball);
  const guide=new T.Group();
  const dot=new T.Mesh(new T.CircleGeometry(.048,20),new T.MeshBasicMaterial({color:0x00ffdf,toneMapped:false}));
  for(let i=1;i<=29;i++){
    const m=dot.clone();m.rotation.x=-Math.PI/2;m.position.set(0,.018,-i*.6);m.scale.y=2.7;guide.add(m);
  }
  rig.add(guide);guide.visible=false;ball.bowlingGuide=guide;
    const lane=new BowlingSession(rig,pins,ball,new T.PerspectiveCamera(54,1,.025,65),new T.Vector3());
    lane.bowler=actors(T,rig,beerURL,loadActor,cast);
    lane.shadow=mesh(rig,new T.PlaneGeometry(.4,.36),shadowMat,0,.004,-.16);lane.shadow.rotation.x=-Math.PI/2;
    lane.bodyShade=mesh(rig,new T.PlaneGeometry(1.42,1.21),shadowMat,0,.004,1);lane.bodyShade.rotation.x=-Math.PI/2;lane.bodyShade.visible=false;
    lane.preload=preload;lane.sounds=sounds;lane.number=4+offset/2;
    lanes.push(lane);
    spots.push({...pose(offset,-7.65),kind:'bowling',bar:index,sub:lane});
  }
  // Combine stationary details without merging animated joints, pins or balls.
  function batch(parent){
    for(const shape of [unit,round,...shapes.values()]){
      const list=parent.children.filter(m=>m.geometry===shape&&m.material.vertexColors);
      if(list.length<3)continue;
      const instances=new T.InstancedMesh(shape,paint(0xffffff),list.length);
      list.forEach((m,i)=>{m.updateMatrix();instances.setMatrixAt(i,m.matrix);instances.setColorAt(i,m.material.color);parent.remove(m)});
      parent.add(instances);
    }
  }
  for(const child of root.children)batch(child);

  batch(room);batch(front);
  // Each pair sits opposite one another. Only load once the room is entered.
  const places=[[-1,-1,.54,'bernie'],[1,1,-.54,'bianca'],[-1,1,.54,'keiti'],[1,-1,-.54,'genji'],[-1,-1,-.54,'amir'],[1,1,.54,'josip']].slice(0,mobile?4:6)
  const guests=places.map(([side,d,u,id],j)=>({
    id,d,j,side,elapsed:1,src:{pos:new T.Vector3(side*5.01+u,.92,-2.46+d*.985),facing:d>0?Math.PI:0,speed:0,state:'idle'}
  }))
  const hipPos=new T.Vector3(),up=new T.Vector3(0,1,0),right=new T.Vector3()
  const wrist=new T.Vector3(),elbow=new T.Vector3(),turn=new T.Quaternion()
  let busy=0
  function lounge(game,dt,Avatar,activate,ik){
    const t=game.clock
    for(const seat of guests){
      const {id,src,j,d,side}=seat
      const occupied=game.avatar.current===id||game.duel?.shown?.some(peer=>peer.foe?.wanted===id)
      if(!seat.avatar&&!seat.pending&&!occupied&&busy<(mobile?1:2)&&!(seat.retry>t)){
        busy++;seat.pending=true
        const avatar=new Avatar()
        activate(id)
        avatar.load(id,true).then(()=>{
          if(avatar.current!==id)throw Error(id)
          seat.avatar=avatar;avatar.root.visible=false;room.add(avatar.root)
          const model=avatar.rigs.get(id).model
          seat.spine=model.getObjectByName('Spine1')
          seat.arms=['Right','Left'].map(side=>['Arm','ForeArm','Hand'].map(part=>model.getObjectByName(side+part)))
        }).catch(e=>{seat.retry=game.clock+30;console.warn('Bowling',id,e)}).finally(()=>{seat.pending=false;busy--})
      }
      const a=seat.avatar
      if(!a)continue
      if(occupied||game.bowling){a.root.visible=false;continue}
      seat.elapsed+=dt
      if(a.root.visible&&seat.elapsed<1/(mobile?10:17))continue
      const delta=Math.min(.1,seat.elapsed);seat.elapsed=0
      a.root.visible=true;src.prev=src.pos;a.sitting=true
      if(!seat.ready){for(let i=0;i<8;i++)a.update(src,1,.1);seat.ready=true}
      a.update(src,1,delta)
      const r=a.rigs.get(id)
      if(a.nameTag)a.nameTag.visible=false
      if(r.hips){
        room.worldToLocal(r.hips.getWorldPosition(hipPos))
        a.root.position.y+=.605-hipPos.y
      }
      const wave=t*(1.6+j*.065)+j*2.7
      const talking=Math.sin(t*1.36+side)*d>0
      const yaw=.13*Math.sin(wave*.67)+(j>3?side*d*.53:0)
      right.set(1,0,0).applyQuaternion(room.getWorldQuaternion(turn)).multiplyScalar(-d)
      if(seat.spine)a.lvTurnBone(seat.spine,right,.065+.042*Math.sin(wave))
      a.root.getWorldQuaternion(turn)
      for(let k=0;k<2;k++){
        const chain=seat.arms[k]
        if(!chain.every(Boolean))continue
        const hand=k?1:-1
        const pulse=k===j%2?Math.max(0,d*Math.sin(t*1.36+side))*(.62+.38*Math.sin(wave*3)):0
        wrist.set(hand*(.185+.055*pulse),.79+.24*pulse-a.root.position.y,.265+.055*pulse)
        a.root.localToWorld(wrist)
        elbow.set(hand*.55,-.56,-.44).applyQuaternion(turn)
        for(const b of chain)a.lvKeep.push([b,b.quaternion.clone()])
        ik(...chain,wrist,elbow)
      }
      if(r.head){
        a.lvTurnBone(r.head,up,yaw)
        a.lvTurnBone(r.head,right,(talking?.046:.097)*Math.sin(wave*2.6))
      }
    }
  }
  return {meta,room,lanes,lounge,inside:pose(0,-2.14,Math.PI),outside:pose(0,1.3),toilets:[],board:null,bouncer:null,bartender:null,wander:null,pong:null};
}
// Display name, shirt, approach cadence, backswing, cross-step, free arm, handedness
const cast=[
 ['Freako','f8e8ce',3.2,1.42,.47,.32,1],
 ['Josh','20222a',3.55,1.86,.55,.18,1],
 ['Thorsten','f2f1e7',2.76,1.25,.31,.52,-1],
 ['Max','df4628',3.88,1.7,.69,.08,1],
 ['Beck','45556c',2.96,1.96,.28,.46,1],
 ['René','4e8767',3.48,1.23,.51,.09,-1],
 ['JJ','f78d18',3.71,1.98,.61,.37,1],
 ['Jona','658bc2',2.9,1.4,.57,.53,1],
 ['Tim','9c3842',3.37,1.69,.67,.24,-1],
 ['Jimmy','d5a840',4.26,1.08,.38,.72,1],
 ['Thao','6951a7',3.65,1.21,.52,.65,1],
 ['Amir','296880',3.11,1.77,.29,.45,-1],
 ['Josip','b52029',3.77,1.35,.46,.61,1],
 ['Timbojones','90a75c',3.92,1.91,.73,.11,-1],
 ['Rodach','654527',2.65,1.04,.23,.68,1],
 ['Antoinette','e9b398',3.25,1.62,.65,.25,1],
 ['Aloisa','ae284e',3.03,1.55,.61,.13,-1],
 ['Bernie','274037',2.79,1.69,.34,.38,1],
 ['Keiti','a980dc',3.31,1.13,.53,.52,1],
 ['Bianca','53c9c1',3.81,1.64,.77,.03,-1],
 ['Genji','4065bc',4.04,1.81,.58,.35,1],
 ['Pippo','f1bd42',3.06,1.9,.45,.42,-1],
 ['Ivan','425c86',3.22,1.46,.51,.37,-1],
 ['Alexej','6b7034',2.87,1.78,.41,.27,1]
];
const party={
 setup(){
   this.phase='setup';this.rack();this.ball.visible=false;
   this.$('header').hidden=this.$('footer').hidden=true;
   this.$('.players').hidden=true;
   const panel=this.$('.match');panel.hidden=false;
   const line=(n,label,txt)=>'<div class="option" data-line="'+n+'"><label>'+label+'</label><button data-s="-1" aria-label="Zurück">‹</button><b>'+txt+'</b><button data-s="1" aria-label="Weiter">›</button></div>';
   panel.innerHTML='<small>AMISH FREAKO BOWLING &nbsp; / &nbsp; BAHN '+this.number+'</small><h2>Lokale Partie</h2>'+line(0,'Spieler',this.count)+line(1,'Modus',this.beer?'Biermodus':'Klassisch')+
    this.picks.slice(0,this.count).map((id,i)=>line(i+2,'P'+(i+1),cast[id][0])).join('')+
    '<p>'+(this.beer?'Vor jedem Frame trinkt deine Figur Böntertbräu. Der Pegel steigt pro Runde. Warte, bis die Zielpunkte passen. Beim Werfen legst du Richtung und Kraft fest.':'10 Frames · Nach jedem Frame wechselt ihr euch am selben Gerät ab.')+'</p><div class="buttons"><button data-exit>Zurück</button><button data-start>Partie starten</button></div>';
   panel.querySelectorAll('.option').forEach((el,i)=>{
     el.classList.toggle('sel',i===this.cursor);
     el.onclick=e=>{this.cursor=i;this.select(+e.target.dataset.s||1)};
   });
   panel.querySelector('[data-start]').onclick=()=>this.reset();
   panel.querySelector('[data-exit]').onclick=()=>this.key('Escape');
 },
 select(d){
   if(this.cursor===0)this.count=1+(this.count-1+d+4)%4;
   else if(this.cursor===1)this.beer=!this.beer;
   else{
     const i=this.cursor-2,id=(this.picks[i]+cast.length+d)%cast.length,j=this.picks.indexOf(id);
     if(j>=0)this.picks[j]=this.picks[i];
     this.picks[i]=id;
   }
   this.setup();
 },
 async reset(){
   if(this.phase==='loading')return;
   this.phase='loading';const hud=this.hud;
   const panel=this.$('.match');panel.hidden=false;panel.innerHTML='<small>AMISH FREAKO BOWLING</small><h2>Spieler laden …</h2><p></p><button>Zurück</button>';
   const token=this.ticket={};
   panel.querySelector('button').onclick=()=>{this.ticket=null;this.setup()};
   try{
     await this.bowler.load(this.picks.slice(0,this.count));
     if(!this.game||this.ticket!==token||this.hud!==hud)return;
   }catch(error){
     if(!this.game||this.ticket!==token)return;
     panel.querySelector('h2').textContent='Figur nicht geladen';
     panel.querySelector('p').textContent=error.message;
     return
   }
   this.players=this.picks.slice(0,this.count).map(id=>({id,name:cast[id][0],rolls:[],frames:[]}));
   this.$('.match').hidden=true;
   this.$('header').hidden=this.$('footer').hidden=this.$('.players').hidden=false;
   this.frame=1;this.activate(0)
 },
 activate(i){
   this.active=i;
   const p=this.players[i];this.rolls=p.rolls;this.frames=p.frames;this.turn=[];
   this.level=this.beer?this.frame-1:0;this.bowler.style(p.id);this.rack();
   if(!this.beer)return this.ready();
   this.phase='drink';this.time=0;this.message='';this.bowler.rig.visible=true;this.ball.visible=false;
   this.bowler.drink(0,this.level);this.display();
 },
 scores(){
   this.$('header b').textContent=this.players[this.active].name;
   this.$('header small').textContent='BAHN '+this.number+' · '+this.frame+'/10';
   this.$('.players').innerHTML=this.players.map((p,i)=>'<span class="'+(this.active===i?'turn':'')+'">'+p.name+' <em>'+this.score(p.rolls)+'</em></span>').join('')+
    (this.beer?'<span class="beer">Pegel '+this.level+'/9 <meter value="'+this.level+'" max="9"></meter></span>':'');
 },
 podium(){
   this.phase='over';this.display();
   this.$('header').hidden=this.$('footer').hidden=this.$('.players').hidden=true;
   const el=this.$('.match'),r=this.players.map(p=>[p.name,this.score(p.rolls)]).sort((a,b)=>b[1]-a[1]);
   el.hidden=false;el.innerHTML='<small>ENDSTAND · '+(this.beer?'BIERMODUS':'KLASSISCH')+'</small><h2>'+(r[0][1]===r[1]?.[1]?'Unentschieden':r[0][0]+(r.length>1?' gewinnt!':' • '+r[0][1]))+'</h2>'+
    r.map(([name,v])=>'<p class="rank">'+(1+r.findIndex(x=>x[1]===v))+'. &nbsp;'+name+'<b>'+v+' P</b></p>').join('')+'<div class="buttons"><button data-back>Menü</button><button data-again>Revanche</button></div>';
   el.querySelector('[data-again]').onclick=()=>this.reset();
   el.querySelector('[data-back]').onclick=()=>this.setup();
 }
};

class BowlingSession{
  constructor(root,pins,ball,cam,target){
    Object.assign(this,{root,pins,ball,cam,target});this.rack();
  }
  rack(){
    for(const p of this.pins){
      p.x=p.startX;p.d=p.startD;p.mesh.visible=true;p.mesh.position.set(p.x,0,-p.d);p.mesh.rotation.set(0,0,0);p.out=p.hit=false;
    }
    if(this.bodyShade){this.bodyShade.visible=false;this.shadow.visible=true;this.shadow.position.set(0,.004,-.16)}
    this.bowler?.rig && (this.bowler.rig.visible=false);this.ball.bowlingGuide.visible=false;this.ball.position.set(0,.11,-.16);this.ball.visible=true;
  }
  start(game){
    if(game.bowling)return;
    this.preload(game.sound.ctx);this.game=game;game.bowling=this;game.input.holdA();
    if(document.pointerLockElement)document.exitPointerLock();
    this.hud=document.createElement('div');
    this.hud.className='af-game';
    this.hud.innerHTML=`<style>
    .af-game{position:fixed;inset:0;z-index:2147483640;color:#ffefcf;pointer-events:auto;font:650 clamp(12px,1.8vmin,18px) system-ui;touch-action:none;background:linear-gradient(#05080691,transparent 23%,transparent 73%,#09070599);font-variant-numeric:tabular-nums}
    .af-game *{box-sizing:border-box}
    .af-game header,.af-game footer,.af-game .af-controls{display:flex;align-items:center;justify-content:center;gap:7px}
    .af-game header{padding:max(9px,env(safe-area-inset-top)) 3vw 8px;justify-content:space-between;gap:12px}
    .af-game b{font:italic 1000 1.3em Georgia;color:#ffbb69}
    .af-game .af-row{display:flex;background:#071e19df;border-radius:8px;overflow:hidden;border:1px solid #fff3}
    .af-game .af-row span{min-width:2.6em;padding:.35em .28em;text-align:center;border-right:1px solid #fff2}
    .af-game small{display:block;color:#ffce91;font-size:.73em;letter-spacing:.08em}
    .af-game .af-row .now,.af-game .now small{color:#111d1a;background:#ffb862}
    .af-game aside{text-align:right;font-size:1.55em}
    .af-game footer{position:absolute;bottom:max(2.7vh,env(safe-area-inset-bottom));width:100%;flex-direction:column;text-align:center}
    .af-game button{font:inherit;min-height:44px;min-width:44px;border-radius:9px;color:#ffefcf;background:#0a2d24ed;border:1px solid #ffe4af55;padding:.45em .9em;cursor:pointer;margin:0}
    .af-game button:hover{border-color:white}
    .af-game button[data-k="Enter"]{background:#ffb359;color:#091c13;min-width:8em}
    .af-game header button{min-width:36px;min-height:36px;padding:0}
    .af-game strong{font:800 1.08em system-ui;text-shadow:0 2px 6px #000;background:#071811cc;padding:.38em 1em;border-radius:6px}
    .af-game strong:empty,.af-game [hidden]{display:none!important}
    .af-game .af-meter{width:min(380px,78vw);height:12px;background:linear-gradient(90deg,#d4914e,#79ddb3 72%,#ffb347 92%,#e05526);border:2px solid #241709;border-radius:8px;position:relative}
    .af-game .af-meter i{position:absolute;height:19px;width:5px;background:white;box-shadow:0 0 3px #000;top:-5px}
    @media(max-width:670px){.af-game header{flex-wrap:wrap;gap:5px}.af-game .af-row{order:4;width:100%}.af-game .af-row span{flex:1;min-width:0}.af-game aside{margin-left:auto}.af-game .af-controls{gap:4px}.af-game button{padding:.35em .55em;min-width:39px}}
    @media(max-height:460px){.af-game header{padding-top:4px}.af-game .af-row span{padding:2px 3px}.af-game button{min-height:36px}.af-game footer{gap:4px}}
    .af-game .match{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,92vw);box-sizing:border-box;max-height:96dvh;overflow:auto;touch-action:pan-y;padding:clamp(12px,3vh,28px);background:linear-gradient(145deg,#123f32fa,#091e19fc);border:1px solid #e3b46e;border-radius:20px;box-shadow:0 12px 50px #000b}
    .af-game .match small{letter-spacing:.16em;font-size:11px}
    .af-game h2{color:#ffdc9b;font:bold italic clamp(26px,4.6vh,42px) Georgia;margin:.2em 0 .45em}
    .af-game .match p{font:500 14px/1.36 system-ui;color:#f7ecd7}
    .af-game .match .rank{display:flex;justify-content:space-between;font-size:18px}
    .af-game .option{display:grid;grid-template-columns:1fr 40px 38% 40px;align-items:center;text-align:center;padding:3px 4px;border-radius:10px;border-top:1px solid #ffffff19}
    .af-game .option b{font:700 clamp(14px,2vh,18px) system-ui;color:#ffecc8}
    .af-game .option label{text-align:left;padding-left:6px}
    .af-game .option button{font:24px/1 system-ui;padding:0;min-width:36px;min-height:38px}
    .af-game .sel{background:#ffbc6021}
    .af-game .buttons,.af-game .players{display:flex;justify-content:center;gap:6px;flex-wrap:wrap}
    .af-game .buttons button:last-child{flex:1;background:#ffb459;color:#10271e}
    .af-game .players span{background:#071d19ed;color:#fff4d6;border-radius:6px;font-size:clamp(11px,1.8vmin,17px);padding:5px 8px}
    .af-game .players .turn{background:#fcaf50;color:#1b2019}
    .af-game .players .beer{color:#ffc361}
    .af-game meter{width:55px;accent-color:#ff991e}
    .af-game .players em{margin-left:4px}
    @media(max-height:500px){.af-game .match{width:94vw}.af-game .option{display:inline-grid;width:49%;grid-template-columns:1fr 36px 42% 36px}.af-game .match h2{margin:0}.af-game .match p{margin:4px}}
    .af-game{user-select:none;-webkit-user-select:none}
    .af-game .trail{position:absolute;height:5px;border-radius:4px;transform-origin:left center;background:linear-gradient(90deg,#ffba4c88,#fff7ce);pointer-events:none;box-shadow:0 0 9px #ffaa42}
    .af-game .trail:after{content:"";position:absolute;right:-6px;top:-7px;border:10px solid transparent;border-left:16px solid #fff7ce}
    .af-game .spin{display:flex;align-items:center;gap:12px;padding:2px 14px;background:#071e19ed;border-radius:8px;color:#ffdca2}
    .af-game .spin input{accent-color:#ffa644;width:min(42vw,215px);height:30px;margin:0}
    .af-game .spin output{width:3ch}
    .af-game footer{pointer-events:none}
    .af-game footer button,.af-game .spin{pointer-events:auto}
    </style><div class="trail" hidden></div><section class="match"></section>
    <header><div><b>Freako</b><small>BAHN ${this.number}</small></div><div class="af-row"></div><aside>0</aside><button data-k="Escape" aria-label="Zurück">✕</button></header><div class="players"></div>
    <footer><strong></strong><label class="spin">Spin<input aria-label="Spin" type="range" min="-5" max="5" step="1" value="0"><output>0</output></label><div class="af-meter" hidden><i></i></div><div class="af-controls">
    <button data-k="ArrowLeft" aria-label="Nach links">◀</button><button data-k="KeyZ">↶ Spin</button><button data-k="Enter">Kraft</button><button data-k="KeyX">Spin ↷</button><button data-k="ArrowRight" aria-label="Nach rechts">▶</button></div></footer>`;
    this.$=s=>this.hud.querySelector(s);
    this.hud.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.preventDefault();this.key(b.dataset.k)});
    document.body.append(this.hud);this.bindSwipe();
    this.cursor=0;this.count=1;this.beer=false;
    const main=cast.findIndex(c=>c[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')===game.avatar?.current);
    this.picks=[...new Set([Math.max(0,main),0,1,2,3])].slice(0,4);this.setup();
  }
  ready(){
    this.drift=0;this.osc=0;this.bowler.rig.visible=true;this.phase='aim';this.aim=0;this.spin=0;this.time=0;this.ball.visible=true;this.impact=false;
    this.ball.position.copy(this.bowler.update(0));this.ball.quaternion.identity();this.display();
  }
  score(rolls=this.rolls){
    let i=0,sum=0;
    for(let f=0;f<10&&i<rolls.length;f++){
      const [a,b=0,c=0]=rolls.slice(i);
      sum+=a+b+(a+b>=10?c:0);i+=a===10?1:2;
    }
    return sum;
  }
  updateGuide(){
    const p=this.swipe?.power??(this.phase==='aim'?.78:this.power);
    for(const m of this.ball.bowlingGuide.children){
      m.position.x=this.path(-m.position.z,p);
      m.visible=Math.abs(m.position.x)<.56;
    }
  }
  path(d,power=this.power){
    const t=d/18,curve=Math.max(0,(t-.42)/.58);
    return (this.aim+this.drift)*.041*t+this.spin*.084*curve*curve*(1.45-.58*power);
  }
  display(){
    this.$('header').hidden=this.phase==='drink';
    this.$('.players').hidden=this.phase==='drink';
    const aim=this.phase==='aim',power=this.phase==='power',over=this.phase==='over';
    const guide=this.ball.bowlingGuide;
    guide.visible=aim||power;
    if(guide.visible)this.updateGuide();
    const banner=this.$('strong');
    this.$('.spin').hidden=!aim;
    this.$('.spin input').value=this.spin;
    this.$('.spin output').value=(this.spin>0?'+':'')+this.spin;
    const summary=this.swipe?(this.swipe.valid?'Loslassen · '+Math.round(this.swipe.power*100)+' %':'Weiter nach oben ziehen'):'Zum Werfen nach oben wischen  ·  '+(this.aim===0?'Gerade':(this.aim>0?'▶ ':'◀ ')+Math.abs(this.aim));
    banner.textContent=aim?summary:power?'Kraft   '+Math.round(this.power*100)+' %':over?'Endstand   ·   '+this.score()+' Punkte':this.phase==='result'?this.message:'';
    if(this.phase==='drink')banner.textContent=this.players[this.active].name+' · Böntertbräu · '+this.frame+'/10';
    const win=['STRIKE!','SPARE!'].includes(this.message)&&this.phase==='result';
    banner.style.cssText=win?'background:none;transform:skew(-12deg);font:1000 12vmin Arial;color:#ffe0a6;text-shadow:3px 4px #ed541a,5px 7px #221808;-webkit-text-stroke:1px #201309':'';
    this.$('.af-controls').hidden=!(aim||power||over);
    for(const b of this.hud.querySelectorAll('.af-controls button'))b.hidden=!aim&&b.dataset.k!=='Enter';
    this.$('[data-k="Enter"]').textContent=over?'Neue Runde':power?'Werfen':'Kraft';
    this.$('.af-meter').hidden=!power;
    this.scores();this.$('aside').textContent=this.score()+' P';
    this.$('.af-row').innerHTML=Array.from({length:10},(_,i)=>'<span class="'+(i===this.frame-1?'now':'')+'"><small>'+(i+1)+'</small>'+(this.frames[i]||'·')+'</span>').join('');
  }
  bindSwipe(){
    const area=this.hud,slider=this.$('.spin input'),trail=this.$('.trail');
    slider.oninput=()=>{if(this.phase==='aim'){this.spin=+slider.value;this.display()}};
    const move=e=>{
      const s=this.swipe;if(!s||e.pointerId!==s.id||this.phase!=='aim')return;
      const dx=e.clientX-s.x,dy=s.y-e.clientY;
      s.valid=dy>=Math.min(40,area.clientHeight*.09);
      s.power=Math.max(.3,Math.min(1,dy/Math.min(300,area.clientHeight*.38)));
      this.aim=Math.round(150*Math.max(-1,Math.min(1,dx/Math.max(80,dy*.65))))/10;
      trail.style.width=Math.hypot(dx,dy)+'px';trail.style.transform='rotate('+Math.atan2(-dy,dx)+'rad)';
      this.display();
    };
    area.onpointerdown=e=>{
      if(this.phase!=='aim'||this.swipe||e.button!==0||e.target.closest('button,input,header,footer,.players'))return;
      area.setPointerCapture(e.pointerId);
      this.swipe={id:e.pointerId,x:e.clientX,y:e.clientY,old:this.aim,power:.3};
      trail.style.cssText='left:'+e.clientX+'px;top:'+e.clientY+'px;width:0';trail.hidden=false
    };
    area.onpointermove=move;
    const finish=(e,cancel)=>{
      const s=this.swipe;if(!s||e.pointerId!==s.id)return;
      if(!cancel)move(e);
      this.swipe=null;trail.hidden=true;
      if(this.phase!=='aim')return;
      if(cancel||!s.valid){this.aim=s.old;this.display();return}
      this.phase='power';this.power=s.power;this.key('Enter');
    };
    area.onpointerup=e=>finish(e,false);
    area.onpointercancel=area.onlostpointercapture=e=>finish(e,true);
  }
  key(k){
    if(this.swipe&&!["PadB","Escape","KeyQ"].includes(k))return;
    if(['PadB','Escape','KeyQ'].includes(k)){
      this.swipe=null;this.ticket=null;this.bowler.clear();const g=this.game;this.hitSound?.stop();this.rollSound?.stop();this.rollSound=null;this.sim=null;this.hud.remove();this.rack();g.bowling=null;this.game=null;g.input.holdA();
      if(g.mode==='playing'&&!g.opts.test)g.lockPointer();
      return;
    }
    if(this.phase==='loading')return;
    if(this.phase==='setup'){
      if(['Enter','Space','PadA','PadY','KeyE'].includes(k))return this.reset();
      if(['ArrowLeft','PadLeft','PadDpadLeft','KeyA'].includes(k))return this.select(-1);
      if(['ArrowRight','PadRight','PadDpadRight','KeyD'].includes(k))return this.select(1);
      const n=this.count+2;
      if(['ArrowDown','PadDown','PadDpadDown','KeyS'].includes(k))this.cursor=(this.cursor+1)%n;
      if(['ArrowUp','PadUp','PadDpadUp','KeyW'].includes(k))this.cursor=(this.cursor+n-1)%n;
      return this.setup();
    }
    if(this.phase==='aim'){
      if(['ArrowLeft','KeyA','PadLeft','PadDpadLeft'].includes(k))this.aim=Math.max(-15,this.aim-1);
      if(['ArrowRight','KeyD','PadRight','PadDpadRight'].includes(k))this.aim=Math.min(15,this.aim+1);
      if(['PadLB','KeyZ','ArrowDown'].includes(k))this.spin=Math.max(-5,this.spin-1);
      if(['PadRB','KeyX','ArrowUp'].includes(k))this.spin=Math.min(5,this.spin+1);
      this.display();
    }
    if(!['PadY','PadA','Enter','Space','KeyE'].includes(k))return;
    if(this.phase==='over')return this.reset();
    if(this.phase==='aim'){this.phase='power';this.time=0;this.power=.30;this.$(".af-meter i").style.left="30%"}
    else if(this.phase==='power'){
      this.sim=null;this.gutter=0;this.phase='approach';this.time=0;this.message='';this.distance=0;this.speed=5+6*this.power;
      this.game.sound.play('pick');this.preload(this.game.sound.ctx);
    }
    this.display();
  }
  // Share the main game's effects bus so the volume and mute controls apply.
  fx(kind,impact=0){
    const sound=this.game.sound,ctx=sound.ctx;
    if(!ctx||ctx.state!=='running')return;
    const gain=ctx.createGain(),t=ctx.currentTime;
    gain.connect(sound.bus?.sfx??ctx.destination);
    if(kind==='pin'){this.rollSound?.stop();this.rollSound=null}
    if(this.sounds[kind]){
      const src=ctx.createBufferSource();src.buffer=this.sounds[kind];src.connect(gain);
      if(kind==='roll'){
        src.playbackRate.value=.88+this.speed*.022;
        const end=t+19.2/this.speed;
        gain.gain.setValueAtTime(.94,t);gain.gain.setValueAtTime(.94,end-.18);gain.gain.linearRampToValueAtTime(0,end);
        src.start();src.stop(end);this.rollSound=src;
      }else{
        gain.gain.value=.84;src.start(0,.065);this.hitSound=src;
      }
      return;
    }
    if(kind==='roll'){
      const buf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=buf.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.72+.26*Math.cos(i/ctx.sampleRate*2*Math.PI*13));
      const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      noise.buffer=buf;noise.loop=true;noise.playbackRate.value=this.speed/9;
      filter.type='lowpass';filter.frequency.value=205;filter.Q.value=1.5;
      noise.connect(filter).connect(gain);
      gain.gain.setValueAtTime(.32,t);gain.gain.linearRampToValueAtTime(.92,t+15/this.speed);
      gain.gain.exponentialRampToValueAtTime(.001,t+18.6/this.speed);
      noise.start();noise.stop(t+19/this.speed);this.rollSound=noise;
    }else{
      gain.gain.setValueAtTime(Math.min(.13,.027*impact),t);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.22);
      for(const ratio of [1,2.38,4.14]){
        const osc=ctx.createOscillator();osc.frequency.value=ratio*(246+impact*19);
        osc.connect(gain);osc.start();osc.stop(t+.24);
      }
    }
  }
  finish(){
    let down=0;
    for(const p of this.pins)if(p.hit&&!p.out){down++;p.out=true;p.mesh.visible=false}
    const cleared=this.pins.every(p=>p.out);
    this.rolls.push(down);this.turn.push(down);
    this.message=down===10&&(this.turn.length===1||this.turn.length===2&&this.turn[0]===10||this.turn.length===3&&(this.turn[0]!==10||this.turn[1]===10))?'STRIKE!':cleared?'SPARE!':down+' Pins';
    if(this.gutter)this.message='Rinne';
    const mark=this.message==='STRIKE!'?'X':cleared?'/':down||'–';
    this.frames[this.frame-1]=(this.frames[this.frame-1]||'')+mark;
    for(const p of this.pins)if(!p.out){
      p.x=p.mesh.position.x;p.d=-p.mesh.position.z;
      p.mesh.position.y=0;p.mesh.quaternion.identity();
    }
    if(cleared)this.game.sound.play('coin');
    const tenth=this.frame===10;
    const complete=tenth?(this.turn.length===3||(this.turn.length===2&&this.turn[0]+this.turn[1]<10)):(cleared||this.turn.length===2);
    this.last=tenth&&complete;this.resetPins=complete||cleared;this.nextFrame=complete&&!tenth;
    this.bowler.rig.visible=false;this.phase='result';this.time=0;this.display();
  }
  step(dt){
    if(this.phase==='setup'||this.phase==='loading'||this.phase==='over')return;
    this.time+=dt;
    if(this.phase==='drink'){
      if(this.time>=2.52)return this.ready();
      this.bowler.drink(this.time,this.level);return
    }
    if(this.phase==='aim'){
      const axis=this.game.inState?.moveX||0;
      if(Math.abs(axis)>.16){
        this.stick=(this.stick||0)+dt*axis*15;
        if(Math.abs(this.stick)>=1){this.key(this.stick<0?'ArrowLeft':'ArrowRight');this.stick=0}
      }else this.stick=0;
    }
    if(this.level&&(this.phase==='aim'||this.phase==='power')){
      this.osc+=dt*(1.9+.3*this.level);
      this.drift=this.level*(.65*Math.sin(this.osc)+.18*Math.sin(this.osc*2));
      this.ball.position.copy(this.bowler.update(0,this.drift*.022));
      this.updateGuide();
    }
    if(this.phase==='power'){
      this.power=.3+.7*(1-Math.abs(1-(this.time*(1.25+this.level*.11))%2));
      this.updateGuide();this.$('.af-meter i').style.left=this.power*100+'%';
      this.$('strong').textContent='Kraft   '+Math.round(this.power*100)+' %';
    }else if(this.phase==='approach'){
      this.ball.position.copy(this.bowler.update(this.time,this.drift*.022));
      if(this.time>=1.34){
        this.phase='roll';this.time=0;if(!this.sounds.roll)this.game.sound.play('land');this.fx('roll');
        this.distance=Math.max(0,-this.ball.position.z);this.release=this.ball.position.y;this.startX=this.ball.position.x;
      }
    }else if(this.phase==='roll'){
      if(this.time<.48)this.bowler.update(1.34+this.time);
      if(!this.sim){
        this.distance+=dt*this.speed;
        const d=this.distance,x=this.path(d);
        if(Math.abs(x)>.56&&!this.gutter)this.gutter=Math.sign(x);
        this.ball.position.set(this.gutter?this.gutter*.676:x+this.startX*Math.max(0,1-d/3),this.gutter?.046:.109+(this.release-.109)*Math.max(0,1-this.time*10),-d);
        this.ball.rotation.x=-d/.108;this.ball.rotation.y=this.spin*d*.39;
        this.ball.visible=d<19.52;
        if(d>=17.45&&!this.gutter){
          this.sim=deck(this.pins,this.path(17.45),this.speed,(this.path(17.5)-this.path(17.4))*10);
          this.sim.ball.angularVelocity.y=this.spin*this.speed*.39;
          this.sim.ball.quaternion.copy(this.ball.quaternion);
          this.elapsed=0;this.lastSound=-1;
        }
        if(this.gutter&&d>21)this.finish();
      }else{
        const tick=dt*(this.elapsed<.43?.52:1);
        this.elapsed+=tick;this.distance=17.45+this.elapsed*this.speed;
        const impulse=this.sim.advance(tick);
        const b=this.sim.ball;
        this.ball.position.copy(b.position);this.ball.quaternion.copy(b.quaternion);
        this.ball.visible=b.position.z>-19.49&&b.position.y>-.11;
        if(impulse>1.3&&this.elapsed-this.lastSound>.055){
          if(this.lastSound<0||!this.sounds.pin)this.fx('pin',impulse);this.lastSound=this.elapsed;
        }
        if(this.elapsed>1.38){this.sim=null;this.finish()}
      }
    }else if(this.phase==='result'&&this.time>1.42){
      if(this.last||this.nextFrame){
        if(this.active+1<this.players.length)return this.activate(this.active+1);
        if(this.last)return this.podium();
        this.frame++;return this.activate(0)
      }
      if(this.resetPins)this.rack();
      this.ready();
    }
  }
  render(renderer,scene,view){
    const c=this.cam,rolling=this.phase==='roll'||this.phase==='result';
    c.aspect=view.aspect;c.fov=c.aspect<.9?68:49;c.updateProjectionMatrix();
    if(this.phase==='drink'){
      const side=cast[this.players[this.active].id][6];
      c.fov=c.aspect<.86?59:43;c.updateProjectionMatrix();
      c.position.set(side*(-1.42+this.time*.048),1.64,2.9-(c.aspect<.86?1.24:1.02));
      this.target.set(-.135*side,1.545*this.bowler.rig.scale.y,2.75);
    }else if(!rolling||this.distance<2.1){
      const t=this.phase==='approach'?this.time:rolling?1.34:0;
      const lift=Math.max(0,1-t/1.34);
      c.position.set(.56+.36*lift,1.48+1.06*lift-.48*t,7.44-2.47*t);
      this.target.set(-.1+.1*lift,1.09-.38*t-.37*lift,1.72-1.69*t-4*lift);
    }else{
      const d=Math.min(16.85,this.distance);
      const blend=Math.max(0,Math.min(1,(d-13.6)/3.2));
      const bx=this.ball.position.x;
      c.fov=(c.aspect<.86?66:51)-4*blend;c.updateProjectionMatrix();
      c.position.set((bx-(c.aspect<.86?.057:.156))*(1-blend),.233+.14*blend,.68+.48*blend-d);
      this.target.set((bx-(c.aspect<.86?.042:.13))*(1-blend),.144,-d-1.26);
    }
    if(this.level&&['aim','power'].includes(this.phase))c.position.x+=this.drift*.026;
    this.bodyShade.visible=this.bowler.rig.visible;
    this.bodyShade.position.z=.61+Math.max(0,1.34-(this.phase==='approach'?this.time:rolling?1.34:0))*1.71;
    this.shadow.visible=this.ball.visible;
    this.shadow.position.set(this.ball.position.x,.004,this.ball.position.z);
    this.root.localToWorld(c.position);this.root.localToWorld(this.target);
    c.lookAt(this.target);
    const avatar=this.game.avatar?.root;
    const visible=avatar?.visible;
    if(avatar)avatar.visible=false;
    try{renderer.render(scene,c)}finally{if(avatar)avatar.visible=visible}
  }
}


Object.assign(BowlingSession.prototype,party);

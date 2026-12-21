import {beer,crateBeer} from './boentert.js';
export {beer,crateBeer};
import {deck} from './pin-deck.mjs';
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
export function attach(T,meta,index,ground,street,rooms,addBox,spots,roomY,artURL,frontURL,hallURL,rollURL,strikeURL,lightURL,standURL,beerURL){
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
  const mural=photo(frontURL),lounge=photo(hallURL);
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
      vec3 c=vec3(.62,.061,.009)*(.24+.64*max(0.,dot(n,normalize(vec3(-.25,.78,.55))))+.28*P.y);
      c+=vec3(.93,.52,.19)*pow(max(0.,dot(r,normalize(vec3(-.22,.81,.56)))),30.);
      c+=vec3(.42,.21,.08)*smoothstep(.88,.995,cos(14.*r.x))*smoothstep(.5,.91,r.y);
      c+=vec3(.28,.11,.056)*pow(1.-abs(dot(n,e)),3.);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`});
  const seats=new T.InstancedMesh(cushion,velvet,4*18*2);room.add(seats);let count=0;
  function rib(x,y,z,w,h,d){
    const m=new T.Matrix4().makeScale(w,h,d);m.setPosition(x,y,z);seats.setMatrixAt(count++,m)
  }
  const tile=document.createElement('canvas');tile.width=tile.height=1024;
  const tc=tile.getContext('2d');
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
  for(const side of [-1,1]){
    solid(0x18251a,side*8,2.25,-14.5,.2,4.5,29);
    for(const z of [-5.7,-14,-22])lightbox(side,z);
    for(let j=0;j<2;j++){
      const x=side*5.01,z=-2.06-j*2.05;
      solid(0x341e15,x,.21,z,3.32,.42,.86);
      solid(null,x,.68,z-.37,3.32,1,.28);
      for(let i=0;i<18;i++){
        const xx=x+(i-8.5)*.184;
        rib(xx,.49,z,.189,.24,.89);rib(xx,.867,z-.35,.189,.76,.32);
      }
      solid(0xffda9b,x,.58,z+1.02,2.18,.08,.82);
      for(let i=0;i<3;i++)box(room,i===1?0x735547:0xffe6c3,x,.54-i*.018,z+1.02,2.22,.017,.86);
      for(const dx of [-.72,.72])solid(black,x+dx,.26,z+1.02,.1,.52,.1);
      mesh(room,new T.CylinderGeometry(.036,.105,.25,20),0xba864f,x,.75,z+1.02);
      mesh(room,new T.SphereGeometry(.19,24,12,0,6.284,0,1.57),0xf2bc72,x,.87,z+1.02);
      oval(room,0xffedb5,x,.864,z+1.02,.18,.027,.18);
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
  slice(root,lounge,0,2.58,-19.44,15.92,3.55,168,809,168,809,120,289);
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
  const dot=new T.Mesh(new T.CircleGeometry(.032,12),new T.MeshBasicMaterial({color:0x322247}));
  for(let i=1;i<=21;i++){
    const m=dot.clone();m.rotation.x=-Math.PI/2;m.position.set(0,.005,-i*.78);guide.add(m);
  }
  rig.add(guide);guide.visible=false;ball.bowlingGuide=guide;
    const lane=new BowlingSession(rig,pins,ball,new T.PerspectiveCamera(54,1,.025,65),new T.Vector3());
    lane.bowler=bowler(T,rig,group,box,oval,beerURL);
    lane.shadow=mesh(rig,new T.PlaneGeometry(.4,.36),shadowMat,0,.004,-.16);lane.shadow.rotation.x=-Math.PI/2;
    lane.bodyShade=mesh(rig,new T.PlaneGeometry(1.42,1.21),shadowMat,0,.004,1);lane.bodyShade.rotation.x=-Math.PI/2;lane.bodyShade.visible=false;
    lane.preload=preload;lane.sounds=sounds;lane.number=4+offset/2;
    lanes.push(lane);
    spots.push({...pose(offset,-7.65),kind:'bowling',bar:index,sub:lane});
  }
  // Combine stationary details without merging animated joints, pins or balls.
  function batch(parent){
    for(const shape of [unit,round]){
      const list=parent.children.filter(m=>m.geometry===shape&&m.material.vertexColors);
      if(list.length<3)continue;
      const instances=new T.InstancedMesh(shape,paint(0xffffff),list.length);
      list.forEach((m,i)=>{m.updateMatrix();instances.setMatrixAt(i,m.matrix);instances.setColorAt(i,m.material.color);parent.remove(m)});
      parent.add(instances);
    }
  }
  for(const child of root.children)batch(child);

  batch(room);batch(front);
  return {meta,room,lanes,inside:pose(0,-2.14,Math.PI),outside:pose(0,1.3),toilets:[],board:null,bouncer:null,bartender:null,wander:null,pong:null};
}
// Local skeleton. The sliding foot stays planted through release.
function bowler(T,root,group,box,oval,url){
  const rig=group(root),body=group(rig),dark=0x1d1b20,shirt=0xf8e8ce,skin=0xbc7751;
  rig.visible=false;
  const V=(x,y,z)=>new T.Vector3(x,y,z),up=V(0,1,0);
  function limb(color,w){
    const part=oval(rig,color,0,0,0,w,1,w);
    return (a,b)=>{
      const d=b.clone().sub(a);
      part.position.copy(a).lerp(b,.5);part.scale.y=d.length()/2+w*.57;
      part.quaternion.setFromUnitVectors(up,d.normalize());
    };
  }
  oval(body,dark,0,0,0,.226,.159,.171);
  const cut=new T.LatheGeometry([[.04,0],[.04,.205],[.08,.207],[.103,.219],[.119,.229],[.13,.218],[.149,.229],[.22,.232],[.4,.258],[.49,.266],[.54,.249],[.58,.196],[.603,.147],[.605,0]].map(v=>new T.Vector2(v[1],v[0])),32);
  const cloth=[];
  for(let i=0;i<cut.attributes.position.count;i++){
    const n=cut.attributes.normal.getX(i),h=cut.attributes.position.getY(i),v=.66+.25*n+.1*Math.sin(50*h+4*n);
    cloth.push(v,v*.986,v*.92);
  }
  cut.setAttribute('color',new T.Float32BufferAttribute(cloth,3));
  const top=new T.Mesh(cut,new T.MeshBasicMaterial({color:shirt,vertexColors:true}));top.scale.z=.72;body.add(top);
  oval(body,dark,0,.077,0,.223,.058,.157);
  oval(body,shirt,0,.596,0,.135,.062,.123);
  const head=group(body,0,.781,0);
  oval(head,skin,0,0,0,.14,.181,.144);
  oval(head,0x3c271d,0,.025,.052,.149,.148,.118);
  oval(head,0x452a17,0,-.115,-.047,.132,.087,.109);
  oval(head,dark,0,.127,0,.317,.022,.315);
  oval(head,dark,0,.197,0,.188,.139,.184);
  oval(head,0x4e3e32,0,.153,0,.189,.03,.19);
  const hat=head.children.slice(3);
  const beard=head.children[2];
  const cap=oval(head,0x972d21,0,.119,0,.158,.115,.172);
  const visor=oval(head,0x972d21,0,.094,-.14,.146,.018,.118);
  const pony=oval(head,0x512916,0,-.055,.16,.098,.208,.082);
  const bottle=beer(T,url);rig.add(bottle);bottle.visible=false;
  const sipHand=V(0,0,0);
  function drink(t,level){
    const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    const up=smooth(t/.73)*(1-smooth((t-1.77)/.72)),tip=smooth((t-.72)/.39)*(1-smooth((t-1.45)/.34));
    const sway=.009*level*Math.sin(3*t);
    const hip=V(-.245+sway,.97,2.9);
    body.position.copy(hip);body.rotation.x=.045*up;body.rotation.z=-sway;
    head.rotation.x=.15*up+.33*tip;
    const shoulder=hip.clone().add(V(0,.54,0).applyQuaternion(body.quaternion));
    const mouth=V(0,-.075,-.167).applyQuaternion(head.quaternion).add(head.position).applyQuaternion(body.quaternion).add(hip);
    const lip=V(.299,1.53,-.34).add(hip.clone().setY(0)).lerp(mouth,up);
    bottle.visible=true;
    bottle.rotation.set(.16+1.12*up+.62*tip+.045*tip*Math.sin(19*t),-.21*up,.19*up);
    bottle.scale.setScalar(1.19);
    bottle.position.copy(lip).sub(V(0,.26*1.19,0).applyQuaternion(bottle.quaternion));
    bottle.rotateY(1.02);sipHand.copy(bottle.position).add(V(.013,.18,.018).applyQuaternion(bottle.quaternion));
    limbs[0](0,0,hip,shoulder,true);limbs[1](0,0,hip,shoulder,true);
  }
  oval(head,skin,0,-.024,-.142,.028,.03,.028);
  oval(head,0x572c26,0,-.075,-.151,.034,.009,.009);
  box(head,0x231914,0,.001,-.15,.048,.009,.008);
  const limbs=[];
  for(const side of [-1,1]){
    oval(head,skin,side*.142,-.014,0,.024,.042,.022);
    oval(head,dark,side*.061,0,-.127,.05,.043,.017);
    oval(head,0x73655c,side*.061,.007,-.141,.03,.015,.004);
    box(body,dark,side*.139,.323,-.155,.044,.52,.025).rotation.z=-side*.065;
    for(let i=0;i<32;i++){
      const u=i/31,y=.052+u*.536,x=side*(.129-.22*u);
      const width=y<.12?.215:y<.24?.231:y<.5?.24+.025*(y-.24)/.26:.265-.79*(y-.5);
      const z=.72*Math.sqrt(Math.max(.001,width*width-x*x))+.01;
      box(body,dark,x,y,z,.045,.032,.019).rotation.z=side*.39;
    }
    box(body,0xe8a854,side*.102,.519,.169,.054,.03,.021).rotation.z=side*.39;
    const shoe=group(rig);
    oval(shoe,0xc5331e,0,0,-.03,.083,.073,.155);
    oval(shoe,0xebe4cc,0,-.041,-.03,.086,.034,.158);
    oval(shoe,0x282e3d,0,.002,-.033,.043,.073,.161);
    for(let i=0;i<4;i++)box(shoe,0xf5ebd6,0,.067,-.018-.016*i,.072,.005,.006);
    const thigh=limb(dark,.119),shin=limb(dark,.093),arm=limb(shirt,.097),sleeve=limb(shirt,.078),wrist=limb(skin,.062);
    const shoulderPad=oval(rig,shirt,0,0,0,.105,.113,.11),joint=oval(rig,dark,0,0,0,.105,.112,.105);
    const hand=oval(rig,skin,0,0,0,.058,.079,.065);
    limbs.push((t,u,hip,shoulder,sipping=false)=>{
      const phase=t*Math.PI*style[2]+side*Math.PI/2;
      const foot=V(side*.13,.067+.129*Math.max(0,Math.sin(phase)),hip.z-.19*Math.cos(phase));
      foot.lerp(side<0?V(-.15,.067,.21):V(-style[4],.176,1.23),u);
      if(sipping)foot.set(hip.x+side*.155,.067,hip.z+.04*side);
      shoe.position.copy(foot);shoe.rotation.x=side>0?-u*.79:0;
      const start=hip.clone().add(V(side*.107,0,0)),knee=start.clone().lerp(foot,.5);
      knee.z-=.105+.185*u;knee.x+=side*.034;
      joint.position.copy(knee);thigh(start,knee);shin(knee,foot);
      const a=shoulder.clone().add(V(side*.207,0,0));
      shoulderPad.position.copy(a);const swing=-style[3]*Math.sin(Math.PI*Math.min(1,t/1.26))+2.31*Math.max(0,Math.min(1,(t-1.26)/.46));
      const dir=side>0?V(.07,-Math.cos(swing),-Math.sin(swing)):V(-.42-u*.5,-.87+.85*u,style[5]).normalize();
      const elbow=a.clone().addScaledVector(dir,.335),end=a.clone().addScaledVector(dir,.725);
      if(sipping){
        end.copy(side>0?sipHand:hip.clone().add(V(-.305,-.09,-.08)));
        const mid=a.clone().lerp(end,.5),axis=end.clone().sub(a).normalize();
        const bendDir=V(side*.45,-1,-.28);bendDir.addScaledVector(axis,-bendDir.dot(axis)).normalize();
        elbow.copy(mid).addScaledVector(bendDir,Math.sqrt(Math.max(.001,.34*.34-a.distanceToSquared(end)*.25)));
      }
      arm(a,elbow);sleeve(elbow,elbow.clone().lerp(end,.58));wrist(elbow.clone().lerp(end,.51),end);hand.position.copy(end);
      if(side>0)return end;
    });
  }
  const clothes=[],straps=body.children.filter(m=>m.geometry?.type==='BoxGeometry');
  rig.traverse(m=>{if(m.material?.color.getHex()===shirt){m.material=m.material.clone();clothes.push(m)}});
  let style=cast[0];
  return {rig,drink,bottle,style(id){
    style=cast[id];rig.scale.x=style[6];rig.scale.y=id===9?.84:1;
    for(const m of clothes)m.material.color.setHex(parseInt(style[1],16));
    for(const m of [...hat,...straps,beard])m.visible=!id;
    cap.visible=visor.visible=[2,6,8,11,13,18,22].includes(id);
    pony.visible=[10,15,16,18,19].includes(id);
    head.children[1].scale.set(.151,.169,.145)
  },update(t,wobble=0){bottle.visible=false;
    const u=Math.max(0,Math.min(1,(t-.46)/.87)),bend=u*u*(3-2*u);
    const hip=V(-.245,.97-.398*bend,.61+Math.max(0,1.34-t)*1.71);
    hip.x+=wobble*(1-bend);body.position.copy(hip);body.rotation.z=-wobble*(1-bend);body.rotation.x=-.1-.73*bend;head.rotation.x=.59*bend;
    const shoulder=hip.clone().add(V(0,.54,0).applyQuaternion(body.quaternion));
    limbs[0](t,bend,hip,shoulder);
    const hold=limbs[1](t,bend,hip,shoulder).add(V(0,-.076,-.084));
    hold.x*=style[6];hold.y=Math.max(.109,hold.y*rig.scale.y);return hold;
  }};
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
 reset(){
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
    </style><section class="match"></section>
    <header><div><b>Freako</b><small>BAHN ${this.number}</small></div><div class="af-row"></div><aside>0</aside><button data-k="Escape" aria-label="Zurück">✕</button></header><div class="players"></div>
    <footer><strong></strong><div class="af-meter" hidden><i></i></div><div class="af-controls">
    <button data-k="ArrowLeft" aria-label="Nach links">◀</button><button data-k="KeyZ">↶ Effet</button><button data-k="Enter">Kraft</button><button data-k="KeyX">Effet ↷</button><button data-k="ArrowRight" aria-label="Nach rechts">▶</button></div></footer>`;
    this.$=s=>this.hud.querySelector(s);
    this.hud.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.preventDefault();this.key(b.dataset.k)});
    document.body.append(this.hud);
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
  path(d,power=this.power){
    const t=d/18,curve=Math.max(0,(t-.42)/.58);
    return (this.aim+this.drift)*.041*t+this.spin*.069*curve*curve*(1.28-.37*power);
  }
  display(){
    this.$('header').hidden=this.phase==='drink';
    this.$('.players').hidden=this.phase==='drink';
    const aim=this.phase==='aim',power=this.phase==='power',over=this.phase==='over';
    const guide=this.ball.bowlingGuide;
    guide.visible=aim||power;
    if(guide.visible)for(const m of guide.children)m.position.x=this.path(-m.position.z,.78);
    const banner=this.$('strong');
    const eff=this.spin===0?'gerade':(this.spin<0?'links ':'rechts ')+Math.abs(this.spin);
    const summary='Ziel '+(this.aim>0?'+':'')+this.aim+'   ·   '+eff;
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
  key(k){
    if(['PadB','Escape','KeyQ'].includes(k)){
      const g=this.game;this.hitSound?.stop();this.rollSound?.stop();this.rollSound=null;this.sim=null;this.hud.remove();this.rack();g.bowling=null;this.game=null;g.input.holdA();
      if(g.mode==='playing'&&!g.opts.test)g.lockPointer();
      return;
    }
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
    if(this.phase==='setup'||this.phase==='over')return;
    this.time+=dt;
    if(this.phase==='drink'){
      if(this.time>=2.52)return this.ready();
      this.bowler.drink(this.time,this.level);return
    }
    if(this.level&&(this.phase==='aim'||this.phase==='power')){
      this.osc+=dt*(1.9+.3*this.level);
      this.drift=this.level*(.65*Math.sin(this.osc)+.18*Math.sin(this.osc*2));
      this.ball.position.copy(this.bowler.update(0,this.drift*.022));
      for(const m of this.ball.bowlingGuide.children)m.position.x=this.path(-m.position.z,this.phase==='aim'?.78:this.power);
    }
    if(this.phase==='power'){
      this.power=.3+.7*(1-Math.abs(1-(this.time*(1.25+this.level*.11))%2));
      this.$('.af-meter i').style.left=this.power*100+'%';
      this.$('strong').textContent='Kraft   '+Math.round(this.power*100)+' %';
    }else if(this.phase==='approach'){
      this.ball.position.copy(this.bowler.update(this.time,this.drift*.022));
      if(this.time>=1.34){
        this.phase='roll';this.time=0;if(!this.sounds.roll)this.game.sound.play('land');this.fx('roll');
        this.distance=Math.max(0,-this.ball.position.z);this.release=this.ball.position.y;
      }
    }else if(this.phase==='roll'){
      if(this.time<.48)this.bowler.update(1.34+this.time);
      if(!this.sim){
        this.distance+=dt*this.speed;
        const d=this.distance,x=this.path(d);
        if(Math.abs(x)>.56&&!this.gutter)this.gutter=Math.sign(x);
        this.ball.position.set(this.gutter?this.gutter*.676:x,this.gutter?.046:.109+(this.release-.109)*Math.max(0,1-this.time*10),-d);
        this.ball.rotation.x=-d/.108;this.ball.rotation.y=this.spin*d*.39;
        this.ball.visible=d<19.52;
        if(d>=17.45&&!this.gutter){
          this.sim=deck(this.pins,this.path(17.45),this.speed,(this.path(17.5)-this.path(17.4))*10);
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
      const side=this.bowler.rig.scale.x;
      c.fov=c.aspect<.86?59:43;c.updateProjectionMatrix();
      c.position.set(side*(-1.42+this.time*.048),1.64,2.9-(c.aspect<.86?1.24:1.02));
      this.target.set(-.135*side,1.545*this.bowler.rig.scale.y,2.75);
    }else if(!rolling||this.distance<2.1){
      const t=this.phase==='approach'?this.time:rolling?1.34:0;
      c.position.set(.56,1.48-.48*t,7.44-2.47*t);
      this.target.set(-.1,1.09-.38*t,1.72-1.69*t);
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

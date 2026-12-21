// Atmosphere, course shading and scene construction. Every height query
// (including boost strips and takeoff lips) goes through the riding surface.
// Orthographically project the nearby scenery into a one-metre grid once.
// This bakes soft shadow bands into the snow without a shadow-map pass in play.
export function SnowBake(course) {
  const size=course.length+260,cells=new Uint8Array(65*size);
  const sx=[.75,.41,.69,.97,-1.15,.84][course.index],sz=.32;
  const line=new Float32Array(size);
  for(let i=0;i<size;i++)line[i]=course.center(i-48);
  function cast(s,y,x,d,w,u,v,radius,strength) {
    const t0=s+sz*y+48,t1=d+sz*v+48;
    const x0=x+sx*y,x1=w+sx*v;
    const lo=Math.max(0,Math.floor(Math.min(t0,t1)-radius)),hi=Math.min(size-1,Math.ceil(Math.max(t0,t1)+radius));
    const dx=x1-x0,dz=t1-t0,len=dx*dx+dz*dz,inv=len<1e-6?0:1/len;
    for(let i=lo;i<=hi;i++){
      const left=Math.max(-32,Math.floor(Math.min(x0,x1)-line[i]-radius));
      const right=Math.min(32,Math.ceil(Math.max(x0,x1)-line[i]+radius));
      for(let j=left;j<=right;j++){
        const a=line[i]+j-x0,b=i-t0,f=Math.max(0,Math.min(1,(a*dx+b*dz)*inv));
        const metric=(a-dx*f)**2+(b-dz*f)**2;
        const rad=radius*(1-u*f);
        if(metric<rad*rad) {
          const index=65*i+j+32;
          const weight=Math.min(1,(1-metric/(rad*rad))*3);
          cells[index]=Math.max(cells[index],strength*weight);
        }
      }
    }
  }
  return {
    cast(s,x,y,w,h,d,kind){
      if(y+h*.5<1||Math.abs(x)>115||d>60||w>52||h>135||kind===0&&w>30&&h<3)return;
      const X=course.center(s)+x;
      const base=Math.max(0,y-h*.5),high=y+h*.5;
      if(Math.abs(x+sx*high)>48&&Math.abs(x+sx*base)>48&&Math.sign(x+sx*high)===Math.sign(x+sx*base))return;
      cast(s,base,X,s,X,kind===1?.92:0,high,Math.min(17,.64+.45*Math.max(w,d)),kind===1?150:115);
    },
    span(a,x,y,b,u,v,w,h){
      if(Math.max(y,v)<1||w<.8||w>12||Math.abs(b-a)>70||Math.abs(x-u)>84)return;
      cast(a,Math.max(0,y),course.center(a)+x,b,course.center(b)+u,0,Math.max(0,v),Math.min(6,.52*Math.max(w,h)+.7),102);
    },
    cells
  };
}

export function TourLighting(h,s,x,p,k) {
  const u=Math.floor(s);
  const offset=(u+48)*65+32+x;
  const c=p.bake;
  const amount=(c[offset]*4+c[offset-65]+c[offset+65]+c[offset-1]+c[offset+1])/2040;
  if(amount>0){
    h.r*=1-amount*.78;h.g*=1-amount*.60;h.b*=1-amount*.36;
  }
  let shade=0;
  if(k===4)shade=Math.max(0,Math.min(1,(s-2588)/13,(2848-s)/13));
  if(k===5)shade=Math.max(0,Math.min(1,(s-938)/28,(1580-s)/30));
  if(shade>0){
    const l=Math.max(0,Math.cos(s*.46))**3;
    if(k===4){
      h.r*=1-shade*(.66-.37*l);
      h.g*=1-shade*(.73-.22*l);
      h.b*=1-shade*(.72-.11*l);
    }else{
      h.r*=1-shade*(.79-.09*l);
      h.g*=1-shade*(.52-.15*l);
      h.b*=1-shade*(.21-.11*l);
    }
  }
}

export function SnowPalette(index) {
  const [zenith,horizon,fog,near,far,lit,shade,snow,wall,bands,day,range]=[
    [0x050c35,0x596ebd,0x484a95,54,290,0xddebff,0xa896ec,0x99b9ea,0x6a83c0,[0x21faff,0xff585a,0xffbd3d],0,.24],
    [0x211452,0xee90fc,0x7267c9,54,250,0xffefff,0x89b4f7,0xf2eeff,0x89baf8,[0xff3497,0x10f2ff,0xffde33],0,0],
    [0x040829,0x2a7398,0x39578b,55,306,0xc0e9ff,0x637fc2,0x84a4d8,0x365782,[0x62ffbc,0xf7de32,0x52e9ff],0,.62],
    [0x573276,0xffc7cb,0xc895c3,62,325,0xffe6f4,0xa7a0fe,0xfcddeb,0x8492c6,[0xff4143,0xffca21,0x964afa],1,1.12],
    [0x4c2842,0xffc17b,0xec9859,56,285,0xffe2b2,0xc4a297,0xffe8c9,0xc5ac95,[0xff5414,0xfcac1b,0x45ffec],1,.67],
    [0x1052b1,0xc6faff,0x9fe0fa,70,310,0xfff9ef,0x94d4f4,0xf3fcff,0x5cbeee,[0x17cbe8,0xff418a,0xff7713],1,.55]
  ][index];
  return {zenith,horizon,fog,near,far,lit,shade,snow:new Nt(snow),wall:new Nt(wall),
    glow:new Nt(bands[0]),bands,day,range};
}

export function SnowHorizon(p,index) {
  const material=new Ni({side:Fi,depthWrite:false,uniforms:{
    indoor:{value:0},fogTone:{value:new Nt(p.fog)},
    highColor:{value:new Nt(p.zenith)},lowColor:{value:new Nt(p.horizon)},daylight:{value:p.day},
    aurora:{value:Number(index===2)},sunDir:{value:new S(index===3?-.34:.41,index===5?.29:.115,-1).normalize()}
  },vertexShader:`
    varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,fragmentShader:`
    varying vec3 ray;
    uniform vec3 highColor,lowColor,sunDir,fogTone;
    uniform float indoor;
    uniform float daylight,aurora;
    float hash(vec2 p){return fract(sin(dot(p,vec2(13.13,71.89)))*7238.36);}
    float noise2d(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 r=normalize(ray);
      float y=max(0.,r.y);
      vec3 sky=mix(lowColor,highColor,smoothstep(.00,.58,y));
      vec2 cloud=r.xz/(y+.07)*vec2(2.4,6.);
      float stratus=.71*noise2d(cloud)+.29*noise2d(cloud*3.1);
      sky=mix(sky,mix(lowColor,vec3(1.),.3),smoothstep(.46,.79,stratus)*(.08+.45*daylight));
      float a=length(r-sunDir);
      vec3 disc=mix(vec3(.58,.8,1.),vec3(1.,.79,.48),daylight);
      sky+=disc*(exp(-5.*a)*(.08+.4*daylight)+.88*exp(-23.*a)+1.-smoothstep(.038,.041,a));
      if(daylight<.5){
        vec2 st=r.xz/(y+.22)*82.;
        sky+=smoothstep(.996,1.,hash(floor(st)))*(.4+.4*smoothstep(.18,.42,y));
        if(aurora>.5){
          float z=r.x+.25*r.z;
          float b=y-(.23+.085*sin(6.*z)+.037*sin(15.*z));
          float veil=smoothstep(-.03,.024,b)*exp(-9.*max(0.,b));
          sky+=mix(vec3(.04,.77,.42),vec3(.39,.1,.76),smoothstep(.056,.2,b))
            *veil*(.45+.53*noise2d(vec2(z*43.,b*1.6)));
        }
      }
      gl_FragColor=vec4(mix(sky,fogTone,indoor),1.);
      #include <colorspace_fragment>
    }
  `});
  const dome=new U(new pe(640,48,20),material);
  dome.renderOrder=-10;
  return dome;
}

export function TourSnowShade(h,s,x,p,k) {
  const abs=Math.abs(x),night=k===0||k===2;
  const ripple=Math.sin(.041*s+x*.15)*.065+Math.sin(.21*s-x*.18)*.03;
  const shadow=Math.max(0,Math.sin(.112*s+x*.137+.46*Math.cos(s*.11))-.37);
  h.copy(p.snow).lerp(p.wall,Math.max(0,Math.min(1,(abs-17)/15)));
  const edge=(x>0?1:-1)*cl(s);
  h.multiplyScalar(.94+ripple-shadow*(night?.31:.24)+.07*edge);
  if(night){
    const glow=Math.max(0,Math.cos(s*.133+x*.03))**5;
    h.lerp(p.glow,.12*glow).multiplyScalar(.78+.46*glow);
  }
  if(k===1)h.lerp(p.glow,Math.max(0,Math.sin(.035*s-.17*x))*.115);
  if(abs>28)h.multiplyScalar(.77);
  if(abs===29)h.lerp(p.glow,.58);
  if(abs===26&&(s%16)<5)h.multiplyScalar(.62);
}

// Painted takeoff arrows and timing lines. Reuse the terrain's one-metre
// topology (including its choice of diagonal) to keep contact on curved snow.
export function SnowInk(scene,course,palette){
  const atlas=Ad(1024,1024,ctx=>{
    let seed=59314;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<4;i++){
      ctx.save();ctx.translate(i%2*512,(i>>1)*512);ctx.beginPath();ctx.rect(0,0,512,512);ctx.clip();
      ctx.fillStyle='#f4fbff';ctx.fillRect(0,0,512,512);
      if(i===3){
        ctx.fillStyle='#07183d';
        for(let l=0;l<2;l++)for(let m=0;m<2;m++)ctx.fillRect(256*m,l*256,256,256);
        ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256);ctx.fillRect(256,256,256,256);
      }else{
        const ink='#'+palette.bands[i].toString(16).padStart(6,'0');
        const base=['#226aac','#ad3976','#18587d','#794e92','#bd5b22','#107eaa'][course.index];
        const stripe=ctx.createLinearGradient(0,0,0,500);
        stripe.addColorStop(0,base);stripe.addColorStop(1,'#699ccd');
        ctx.fillStyle=stripe;
        for(let y=42;y<=350;y+=105){
          ctx.beginPath();ctx.moveTo(65,y+49);ctx.lineTo(256,y);ctx.lineTo(447,y+49);
          ctx.lineTo(447,y+84);ctx.lineTo(256,y+35);ctx.lineTo(65,y+84);ctx.closePath();ctx.fill();
        }
        ctx.fillStyle=base;ctx.fillRect(8,10,496,13);
        ctx.fillStyle=ink;ctx.fillRect(8,21,496,9);
        for(let x=28;x<500;x+=28)ctx.fillRect(x,33,13,3);
        for(const x of [18,461]){
          ctx.fillStyle=base;ctx.fillRect(x,34,32,461);
          ctx.fillStyle=ink;ctx.fillRect(x+(x>256?18:4),36,11,458);
          ctx.fillStyle='#f4fbff';for(let y=46;y<490;y+=34)ctx.fillRect(x,y,32,7);
        }
        // The print still shows the grooves of the grooming machine.
        for(let x=0;x<512;x+=3){
          ctx.fillStyle='rgba(29,60,106,'+(.03+random()*.08)+')';
          ctx.fillRect(x,0,1.1,512);
        }
        for(let n=0;n<3400;n++){
          ctx.fillStyle=n%2?'#ffffff51':'#19366519';
          ctx.fillRect(random()*512,random()*512,1,random()*3+1);
        }
      }
      ctx.restore();
    }
  });
  const mat=new Ct({map:atlas,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-.85,polygonOffsetUnits:-1});
  const batches=new Map();
  function patch(courseS,x,width,depth,idx) {
    const key=Math.floor(courseS/180);
    if(!batches.has(key))batches.set(key,{pos:[],uv:[],rgb:[],ix:[]});
    const {pos,uv,rgb,ix}=batches.get(key), row=width*2+1;
    const tint=new Nt();
    for(let j=0;j<=depth;j++){
      const s=courseS-depth+j;
      for(let k=-width;k<=width;k++){
        const side=x+k,h=js(s,side),n=pos.length/3,first=k===-width;
        pos.push(Jo(s)+side,h-Pt.slope*s+.009,-s);
        uv.push(((idx%2)*512+7+498*(k+width)/(2*width))/1024,1-((idx>>1)*512+7+498*(1-j/depth))/1024);
        tint.setRGB(.96,.98,1);
        if(idx!==3)tint.lerp(palette.snow,.26);
        TourLighting(tint,s,side,palette,course.index);
        rgb.push(tint.r,tint.g,tint.b);
        if(j&&!first)ix.push(n-row-1,n-row,n,n-row-1,n,n-1);
      }
    }
  }
  for(const [s,x,w,,d] of course.ramps)patch(s,x,Math.max(3,Math.floor(w*.68)),d-1,s<course.gates[0]?0:s<course.gates[1]?1:2);
  for(const gate of [6,...course.gates])for(let x=-20;x<=20;x+=4)patch(gate+1,x,2,3,3);
  const meshes=[];
  for(const [id,{pos,uv,rgb,ix}]of batches){
    const geo=new Pe;
    geo.setAttribute('position',new ee(pos,3));
    geo.setAttribute('color',new ee(rgb,3));
    geo.setAttribute('uv',new ee(uv,2));
    geo.setIndex(ix);
    const sheet=new U(geo,mat);
    meshes.push({id,sheet});scene.add(sheet);
  }
  return meshes;
}

// Wrap each crystal on a small world-space lattice around the camera. The
// rotation comes from the actual view matrix, so flakes stay in the world
// during spins, replays and grab closeups. One small transparent draw.
export function SnowGust(){
  const pos=[],uv=[],indices=[];
  let seed=381133;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<720;i++){
    const x=r()*40,y=r()*40,z=r()*40;
    for(let n=0;n<4;n++)pos.push(x,y,z);
    uv.push(-1,-1,1,-1,1,1,-1,1);
    const k=4*i;indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new Pe;
  geo.setAttribute('position',new ee(pos,3));
  geo.setAttribute('uv',new ee(uv,2));geo.setIndex(indices);
  const mat=new Ni({transparent:true,depthWrite:false,uniforms:{clock:{value:0},power:{value:0}},
    vertexShader:`
      uniform float clock,power;
      varying vec2 coord;
      varying float strength;
      void main(){
        float scale=fract(position.y*.77+position.x*.75);
        vec3 drift=vec3(sin(clock*.9+position.y)*.87+clock*.33,-clock*(.92+1.23*scale),clock*.15);
        vec3 p=mod(position+drift-cameraPosition+20.,40.)-20.;
        vec4 eye=viewMatrix*vec4(cameraPosition+p,1.);
        float d=length(p);
        eye.xy+=uv*(.014+.044*scale)*vec2(.78,1.3);
        gl_Position=projectionMatrix*eye;
        coord=uv;
        strength=power*smoothstep(1.7,5.,d)*(1.-smoothstep(12.,20.,d));
      }
    `,fragmentShader:`
      varying vec2 coord;
      varying float strength;
      void main(){
        gl_FragColor=vec4(.9,.98,1.,strength*(1.-smoothstep(.15,1.,dot(coord,coord))));
        #include <colorspace_fragment>
      }
    `});
  const flakes=new U(geo,mat);
  flakes.frustumCulled=false;
  flakes.renderOrder=3;
  return flakes;
}

export class SnowStage {
  constructor(scene,course){
    const p=course.palette=SnowPalette(course.index);
    const sky=this.dome=new ot;
    this.venue=course.index;this.rings=[];this.decals=[];
    sky.add(SnowHorizon(p,course.index));
    if(p.range){
      const haze=new Nt(p.fog);
      for(const i of [1,2]){
        const hill=Y5(i===1?476:341,i);
        hill.scale.y=p.range*(i===1?1.13:.76);
        hill.material.color.set(p.lit).lerp(new Nt(p.horizon),.48).multiplyScalar(course.index===2?.62:i===1?1.02:.78);
        const cols=hill.geometry.getAttribute('color');
        const shade=hill.material.color.clone(),sample=new Nt();
        hill.material.color.set(0xffffff);
        for(let j=0;j<cols.count;j++){
          sample.fromBufferAttribute(cols,j).multiply(shade).lerp(haze,i===1?.67:.41);
          cols.setXYZ(j,sample.r,sample.g,sample.b);
        }
        sky.add(hill);
      }
    }
    scene.add(sky);
    scene.fog=new wc(p.fog,p.near,p.far);scene.background=new Nt(p.horizon);
    const fill=new s2(p.lit,p.shade,p.day?2.16:1.75);
    scene.add(fill);
    if([2,3,5].includes(this.venue)){
      this.gust=SnowGust();
      scene.add(this.gust);
    }
    const key=new sp(p.lit,p.day?1.94:2.08);
    key.position.set(course.index===4?8:-6,10,5);scene.add(key);
    this.lights={fog:scene.fog,fill,key,ambient:fill.intensity,sun:key.intensity,
      natural:new Nt(p.fog),dark:new Nt(this.venue===5?0x327db1:0x9e5133)};
    const paint=[SnowMetro,SnowHighlands,SnowWild][course.index>>1];
    this.cull=SnowArt(scene,course,p,paint); 
    const before=scene.children.length;
    OH(scene,true);
    this.terrain=scene.children.slice(before);
    this.decals=SnowInk(scene,course,p);
    p.bake=null;
    UH(scene);
    const ring=new ea(Pt.ringRadius+.135,.14,6,36),gold=new Ct({color:0xffae14}),rim=new Ct({color:0xfffac3});
    for(const [s,x,y]of Pt.rings){
      const hoop=new U(ring,gold),inner=new U(ring,rim);
      hoop.position.copy(ar(s,x,y));
      hoop.rotation.y=-Math.atan(cl(s));
      this.rings.push({hoop,s});
      inner.scale.setScalar(.91);hoop.add(inner);scene.add(hoop);
    }
    const floor=[],indices=[],colors=[],tint=new Nt();
    for(let s=-48;s<course.length+270;s+=6){
      tint.copy(p.wall).multiplyScalar(.67);
      if(course.index===2&&s>=1500)tint.set(0x2d6793);
      if(course.index===5&&s>=1590)tint.set(0x37ced0);
      tint.multiplyScalar(.96+.036*Math.sin(s*.11));
      for(const x of [-360,-32,32,360]){
        const n=floor.length/3;
        floor.push(Jo(s)+x,-4-Pt.slope*s,-s);
        colors.push(tint.r,tint.g,tint.b);
        if(n>=4&&(x===-32||x===360))indices.push(n-5,n-4,n,n-5,n,n-1);
      }
    }
    for(const d of [-1,1]){
      const x=d*32;
      for(let s=-48;s<course.length+270;s+=3){
        const n=floor.length/3;
        for(const y of [-7,js(s,x)]) {
          floor.push(Jo(s)+x,y-Pt.slope*s,-s);
          colors.push(.058,.096,.159);
        }
        if(s>-48)indices.push(n-2,n-1,n+1,n-2,n+1,n);
      }
    }
    const base=new Pe;
    base.setAttribute('position',new ee(floor,3));
    base.setAttribute('color',new ee(colors,3));base.setIndex(indices);
    scene.add(new U(base,new Ct({side:je,vertexColors:true})));

    this.update({position:new S},0);
  }
  update(camera,s,run){
    this.dome.position.copy(camera.position);
    this.cull(s);
    // Keep an extra chunk around the chase camera and the replay path.
    for(let i=0;i<this.terrain.length;i++){
      const dz=i*100+10-s;
      this.terrain[i].visible=dz>-185&&dz<520;
    }
    for(const {s:at,hoop}of this.rings){
      const dz=at-s;
      hoop.visible=dz>-36&&dz<365;
      if(hoop.visible)hoop.scale.setScalar(run?.ring&&dz<0?1+.7*_e.smoothstep(-dz,0,9):1);
    }
    for(const {id,sheet} of this.decals){
      const dz=id*180-s;
      sheet.visible=dz>-246&&dz<365;
    }
    const k=this.venue,sky=this.dome.children[0].material.uniforms;
    const on=(a,b)=>_e.smoothstep(s,a,b);
    const cave=k===5?on(900,990)*(1-on(1470,1570)):k===4?on(2550,2620)*(1-on(2770,2830)):0;
    if(k===1)sky.indoor.value=1-on(760,960);
    if(k===4||k===5){
      const l=this.lights;
      l.key.intensity=l.sun*(1-.59*cave);
      l.fill.intensity=l.ambient*(1-.24*cave);
      l.fog.color.copy(l.natural).lerp(l.dark,cave);
      sky.fogTone.value.copy(l.fog.color);
      sky.indoor.value=cave;
      const dip=k===5?Math.max(on(875,989),on(1430,1710)):cave;
      for(let i=1;i<this.dome.children.length;i++){
        const hill=this.dome.children[i];
        hill.position.y=-166*dip;
        hill.visible=dip<.98;
      }
    }
    if(this.gust){
      const amount=k===2?.86:k===3?.24+.67*on(580,1190)*(1-on(1810,2620)):.7*(1-on(905,1000));
      const u=this.gust.material.uniforms;
      u.power.value=amount;
      u.clock.value=run?.time??s/26;
      this.gust.visible=amount>.03;
    }
  }
}

export function improveTourWorld(source,art) {
  const fail=(a)=>{throw Error('Missing tour hook '+a)};
  const edit=(a,b)=>{
    if(!source.includes(a)||source.lastIndexOf(a)!==source.indexOf(a))fail(a);
    source=source.replace(a,()=>b);
  };
  const names=[SnowBake,TourLighting,SnowPalette,SnowHorizon,TourSnowShade,SnowInk,SnowGust,SnowStage,...art];
  edit('for(let i=-40;i<Pt.length+60;i+=100)','for(let i=-40;i<Pt.length+(SnowTour.current?205:60);i+=100)');
  edit('if(r.push(h.r,h.g,h.b),f&&g>-32)', 'if(SnowTour.current&&TourLighting(h,u,g,SnowTour.current.palette,SnowTour.current.index),r.push(h.r,h.g,h.b),f&&g>-32)');
  edit('M<x-3&&(A-u-M*.55+30)%6<2', '!SnowTour.current&&M<x-3&&(A-u-M*.55+30)%6<2');
  // Ease the boom inward as it approaches the outside shoulder. At full
  // lock on a tall display the unbounded boom can cross the sidewall.
  edit('const dx = -back * Math.sin(yaw);\n  const ds = -back * Math.cos(yaw);',
    `let dx=-back*Math.sin(yaw);
  const ds=-back*Math.cos(yaw);
  if(SnowTour.current) {
    const centre=Jo(s+ds), side=x+dx-centre;
    if(Math.abs(side)>30.5)dx=centre-x+Math.sign(side)*(30.5+1.12*Math.tanh((Math.abs(side)-30.5)/1.12));
  }`);
  edit('class PH{',names.map(fn=>fn.toString()).join('\n')+'\nclass PH{');
  edit('h.setRGB(.96-A*.56,.88-A*.33,.9).multiplyScalar(y),Math.abs(g)>19&&h.multiplyScalar(.84+.08*Math.sin(g*.52+u*.4))',
    'SnowTour.current?TourSnowShade(h,u,g,SnowTour.current.palette,SnowTour.current.index):(h.setRGB(.96-A*.56,.88-A*.33,.9).multiplyScalar(y),Math.abs(g)>19&&h.multiplyScalar(.84+.08*Math.sin(g*.52+u*.4)))');
  edit('$h=a=>NH[a<600?0:a<1200?1:2]', '$h=a=>SnowTour.current?.palette?SnowTour.current.palette.bands[a<is.gates[0]?0:a<is.gates[1]?1:2]:NH[a<600?0:a<1200?1:2]');
  edit('this.sky.update(l,c),t.render(u?', 'this.sky.update(l,c,r),t.render(u?');
  edit('J5(this.scene,!0),this.sky=new PH(this.scene)','this.sky=SnowTour.current?new SnowStage(this.scene,SnowTour.current):(J5(this.scene,!0),new PH(this.scene))');
  return source;
}

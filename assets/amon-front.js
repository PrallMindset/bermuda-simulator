// Türkenstraße 68. Bays 0–5 are the bowling hall, 6 is the house door,
// 7–12 are the old espresso shop. Positions include the street widening.
export function createFront(T,scene,url){
  const yaw=Math.atan2(-.9303,-.3667),w=40.45*6/13,b=w/2;
  const front=new T.Group();
  front.name="Amon's Pinguin Table Tennis";
  front.position.set(458.46947884,.15,-283.26640035);
  front.rotation.y=yaw;
  scene.add(front);

  const material=options=>new T.MeshBasicMaterial({toneMapped:false,...options});
  const put=(geometry,mat,x=0,y=0,z=0)=>{
    const mesh=new T.Mesh(geometry,mat);
    mesh.position.set(x,y,z);
    front.add(mesh);
    return mesh;
  };
  const loader=new T.TextureLoader();
  function photo(file){
    const map=loader.load(url(file));
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return map;
  }

  // Pack the fixed architecture, window frames, brass and lamps in a
  // single vertex-shaded batch. Keep each projection on its own UVs.
  const xyz=[],rgb=[],index=[],color=new T.Color();
  function quad(a,c,d,e,tone,shade=1,fade=1){
    const i=xyz.length/3;
    xyz.push(...a,...c,...d,...e);
    index.push(i,i+1,i+2,i,i+2,i+3);
    color.setHex(tone).multiplyScalar(shade);
    for(const k of [fade,fade,1,1])rgb.push(color.r*k,color.g*k,color.b*k);
  }
  function box(x,y,z,width,height,depth,tone,shade=1){
    const l=x-width/2,r=x+width/2,u=y+height/2,d=y-height/2,
          f=z+depth/2,k=z-depth/2;
    const A=[l,d,f],B=[r,d,f],C=[r,u,f],D=[l,u,f],
          E=[l,d,k],F=[r,d,k],G=[r,u,k],H=[l,u,k];
    quad(A,B,C,D,tone,shade,.85);
    quad(E,A,D,H,tone,shade*.62);
    quad(B,F,G,C,tone,shade*.46);
    quad(D,C,G,H,tone,shade*1.14);
    quad(E,F,B,A,tone,shade*.33);
  }
  const dark=0x100f19,navy=0x0d1d35,brass=0xb37633,gold=0xffd791,
        light=0xfff3cf,red=0xc3231c,metal=0x40242a;
  box(0,8.885,.13,w,17.77,.35,navy);
  // Swept enamel stripes painted directly onto the upper section.
  let layer=.307;
  function stripe(tone,ax,ay,bx,by,bend,thick){
    let last;
    layer+=.004;
    for(let i=0;i<=36;i++){
      const t=i/36,x=ax+(bx-ax)*t,y=ay+(by-ay)*t+bend*t*(1-t)*4,
            h=thick*Math.pow(Math.sin(Math.PI*t),.78)*.5;
      const p=[x,y-h,layer],q=[x,y+h,layer];
      if(last)quad(last[0],p,q,last[1],tone,1,.74);
      last=[p,q];
    }
  }
  stripe(0x9a1f22,-b,4.14,b,16.9,1.35,2.4);
  stripe(0xfde5b4,-b,3.8,b,15.2,.9,1.5);
  stripe(0xdf3422,-b,10.15,3.6,15.6,.68,.44);
  stripe(0xfce6be,-b,11.02,-1,15.22,.65,.15);
  stripe(0xdc2921,-3,3.58,b,9.3,.8,.69);
  stripe(0xf5c383,1.5,4.3,b,8.4,.74,.18);
  for(const [y,h,c,z] of [[17.59,.18,0x263e58,.37],[17.71,.077,gold,.4],[17.78,.086,navy,.42],[3.58,.15,metal,.43]]){
    box(0,y,z,w,h,.29,c);
  }

  // Four floors of recessed sash windows flank the illuminated graphic.
  for(const s of [-1,1])for(let row=0;row<4;row++)for(let col=0;col<2;col++){
    const x=s*(6.47+col*1.91),y=5.26+row*3.526,lit=(row*5+col*3+2*s+5)%7<3;
    const stone=0xe6d6bc,shadow=0x443d37;
    box(x+.047,y-.069,.332,1.41,2.17,.024,dark);
    box(x,y,.355,1.31,2.03,.04,shadow);
    for(const a of [-1,1]){
      box(x+a*.595,y,.398,.093,2.005,.124,stone);
      box(x+a*.528,y,.393,.042,1.895,.087,0xa69783);
      box(x,y+a*.953,.414,1.31,.102,.164,stone);
      for(const j of [0,1]){
        const left=x+a*.25-.227,right=left+.454,
              lo=y+(j?.43:-.89),hi=y+(j?.89:.39);
        const tone=lit?(j?0xee9a4c:0xffdc83):(j?0x40516a:0x263d57);
        quad([left,lo,.388],[right,lo,.388],[right,hi,.388],[left,hi,.388],tone,1,lit?.35:.51);
        box(x+a*.437,y-.24,.392,.11,1.28,.006,lit?0xba6b38:0x354459);
      }
    }
    box(x,y,.411,.052,1.85,.048,stone);
    box(x,y+.413,.415,1.07,.064,.052,stone);
    box(x,y-.14,.412,1.07,.024,.044,0xb0a595);
    box(x,y-1.026,.482,1.47,.084,.331,stone);
    box(x,y-1.103,.417,1.29,.069,.175,shadow);
    box(x,y+1.031,.453,1.425,.067,.201,stone);
  }
  const logo=photo('amon-logo.png');
  function emblem(tint,y,z,size){
    return put(new T.PlaneGeometry(size,size),
      material({map:logo,color:tint,alphaTest:.47}),0,y,z);
  }
  // The continuous indoor panorama sits behind actual panes and mullions.
  // Crop vertically to preserve the table lines across the wide shop front.
  const room=photo('amon-window.jpg');
  const geo=new T.PlaneGeometry(w-.23,2.94);
  const uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++){
    uv.setY(i,(34+uv.getY(i)*315)/480);
  }
  put(geo,material({map:room,color:0xdfecff}),0,1.53,.323);
  // Pale glancing reflections at the top and the base of the panes.
  for(const [h,y,k] of [[.22,2.86,.24],[.14,.216,.12]]){
    const surf=new T.PlaneGeometry(w-.24,h);
    const colors=y>2?[1,1,1,1,1,1,0,0,0,0,0,0]:[0,0,0,0,0,0,1,1,1,1,1,1];
    surf.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    put(surf,material({color:0xb4e4ff,transparent:true,opacity:k,blending:T.AdditiveBlending,vertexColors:true,depthWrite:false}),0,y,.392);
  }
  const glass=material({color:0x78b5e5,transparent:true,opacity:.085,depthWrite:false});
  put(new T.PlaneGeometry(w-.23,2.9),glass,0,1.52,.451);
  const door=1.27;
  for(const s of [-1,1]){
    for(let col=0;col<=5;col++){
      const x=s*(door+(b-door-.085)*[0,.21,.396,.552,.802,1][col]);
      box(x,1.54,.456,.067,2.921,.134,dark);
      box(x,1.54,.528,.032,2.91,.013,brass);
      box(x-.012,1.54,.538,.006,2.9,.013,gold);
    }
    const panel=s*(door*.5-.034);
    box(s*(b-.103),1.5,.51,.197,3.04,.39,navy);
    box(s*(b-.11),1.5,.718,.11,3.04,.03,brass);
    box(s*(b-.078),1.5,.736,.017,3.03,.011,gold);
    box(s*door,1.54,.509,.204,2.98,.232,metal);
    box(s*door,1.54,.642,.147,2.98,.036,brass);
    box(s*(door-.062),1.54,.669,.017,2.98,.017,gold);
    box(s*.037,1.369,.494,.071,2.673,.129,brass);
    box(s*.014,1.37,.564,.012,2.664,.017,gold);
    box(panel,1.398,.437,1.113,2.54,.016,0x101d32,.62);
    const inner=new T.PlaneGeometry(1.043,2.37),coords=inner.attributes.uv;
    for(let j=0;j<coords.count;j++){
      coords.setXY(j,.5+(.036+.035*(s>0?coords.getX(j):1-coords.getX(j)))*s,.08+coords.getY(j)*.51);
    }
    put(inner,material({map:room,color:0x879daf}),panel,1.42,.447);
    box(panel,.141,.486,1.098,.214,.12,brass);
    box(panel,.27,.546,1.098,.016,.02,gold);
    box(panel,2.673,.497,1.103,.132,.102,brass);
    const grip=s*.174;
    for(const y of [.94,1.36])box(grip,y,.603,.042,.044,.194,brass);
    box(grip,1.15,.701,.039,.488,.047,brass);
    box(grip-.007,1.15,.728,.013,.463,.01,gold);
  }
  box(0,.044,.461,w,.105,.224,navy);
  box(0,.101,.546,w,.015,.075,gold);
  box(0,2.842,.49,2.37,.216,.13,metal);
  box(0,2.826,.582,.78,.045,.086,gold,1.6);
  box(0,.016,.605,2.817,.034,.585,0xb69168);

  // Marquee: brake-formed rounded end caps and a continuous row of
  // incandescent bulbs. Halos share a single transparent additive draw.
  const bulbs=[],bulbGeo=new T.SphereGeometry(1,8,6);
  function bulb(x,y,z,r){
    bulbs.push([x,y,z,r]);
  }
  const rad=.52,edge=b-rad,cz=.83;
  for(const [y,h,radius,c] of [[3.209,.583,rad,0x96281d],[3.115,.179,rad+.013,0xc74218],
      [3.47,.083,rad+.048,brass],[3.414,.027,rad+.046,light],[2.93,.074,rad+.037,brass],
      [2.979,.024,rad+.041,light],[3.31,.033,rad+.016,0xff842b]]){
    box(0,y,cz,2*edge,h,2*radius,c);
    for(const side of [-1,1]){
      let last;
      for(let j=0;j<=16;j++){
        const a=side*(j/16-.5)*Math.PI+side*Math.PI/2,
            x=side*edge+Math.sin(a)*radius,z=cz+Math.cos(a)*radius,
            bottom=[x,y-h*.5,z],top=[x,y+h*.5,z];
        const shade=.7+.28*Math.cos(a)+.11*Math.sin(a*6);
        if(last){
          if(side>0)quad(last[0],bottom,top,last[1],c,shade);
          else quad(bottom,last[0],last[1],top,c,shade);
          quad([side*edge,y-h*.5,cz],last[0],bottom,[side*edge,y-h*.5,cz],c,.53);
          quad([side*edge,y+h*.5,cz],top,last[1],[side*edge,y+h*.5,cz],c,.8);
        }
        last=[bottom,top];
      }
    }
  }
  for(let j=0;j<=70;j++)bulb(edge*(j/35-1),3.12,1.392,.048);
  for(const s of [-1,1])for(let j=1;j<=6;j++){
    const a=j*Math.PI/7;
    bulb(s*(edge+.559*Math.sin(a)),3.12,cz+.559*Math.cos(a),.045);
  }
  for(let j=-6;j<=6;j++){
    box(j*1.424,2.89,.919,.304,.084,.212,metal);
    box(j*1.424,2.841,.919,.227,.029,.153,light);
  }
  const architecture=new T.BufferGeometry();
  architecture.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  architecture.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  architecture.setIndex(index);
  put(architecture,material({vertexColors:true,side:T.DoubleSide}));
  const lamps=new T.InstancedMesh(bulbGeo,material({color:light}),bulbs.length);
  const m=new T.Matrix4(),p=[],v=[],tri=[];
  bulbs.forEach(([x,y,z,r],i)=>{
    lamps.setMatrixAt(i,m.makeScale(r,r,r).setPosition(x,y,z));
    const s=r*5.7;
    p.push(x-s,y-s,z+r,x+s,y-s,z+r,x+s,y+s,z+r,x-s,y+s,z+r);
    v.push(0,0,1,0,1,1,0,1);
    tri.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);
  });
  const a=new Uint8Array(64*64*4);
  for(let k=0;k<4096;k++){
    const r=Math.hypot((k%64)-31.5,(k>>6)-31.5)/32;
    a.set([255,133,51,Math.round(244*Math.max(0,1-r)**3)],k*4);
  }
  const glow=new T.DataTexture(a,64,64);
  glow.magFilter=T.LinearFilter;
  glow.needsUpdate=true;
  const halo=new T.BufferGeometry();
  halo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  halo.setAttribute('uv',new T.Float32BufferAttribute(v,2));
  halo.setIndex(tri);
  put(halo,material({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  front.add(lamps);
  emblem(0x020711,10.12,.355,11.53);
  emblem(0x9d541e,10.28,.396,11.48);
  emblem(0xffffff,10.36,.453,11.39);


  const {x,y,z}=front.localToWorld(new T.Vector3(0,0,1.3));
  return {x,y,z,yaw};
}

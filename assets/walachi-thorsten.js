// The grill has its own skeleton, shirt and hat. Player outfits, materials,
// animation data and the other Thorsten instances stay untouched.
export function createVendor(T,model,food){
  const root=new T.Group(), body=model.scene.clone(true);
  root.name='Thorsten · Walachi';
  root.add(body);
  const V=(...a)=>new T.Vector3(...a), Q=()=>new T.Quaternion();
  const bone=name=>body.getObjectByName(name);
  let skin;
  body.traverse(m=>{
    if(!m.isSkinnedMesh)return;
    const source=m.skeleton;
    m.skeleton=source.clone();
    m.skeleton.bones=source.bones.map(b=>bone(b.name));
    m.geometry=m.geometry.clone();
    m.castShadow=true;
    skin=m;
  });
  const head=bone('Head'),chest=bone('Spine'),waist=bone('Spine02');
  if(!skin||!head||!chest||!waist)throw Error('Missing vendor rig');
  root.updateMatrixWorld(true);
  const mat=(color,roughness=.86)=>new T.MeshStandardMaterial({color,roughness,metalness:roughness<.4?.52:0});
  const cotton=mat(0xfaf1df),leather=mat(0x632d1b),felt=mat(0x26402c),gold=mat(0xe4ae51,.31);
  const {geometry}=skin;
  const {position,skinWeight,skinIndex}=geometry.attributes;
  const triangles=geometry.index.array,original=[],fabric=[];
  const sleeve=new Uint8Array(position.count),v=V();
  // Tailor the original skinned torso so elbows and shoulders continue to
  // follow the mocap without floating cloth proxies.
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i);
    const {x,y,z}=v;
    const dx=Math.abs(x+.006);
    if(y>1.665&&z>.109){
      position.setXYZ(i,x,Math.max(y,1.712),.089);
    }
    let id=0;
    for(let k=1;k<4;k++)if(skinWeight.getComponent(i,k)>skinWeight.getComponent(i,id))id=k;
    const joint=skin.skeleton.bones[skinIndex.getComponent(i,id)].name;
    if(/(Hand|ForeArm|Head)/.test(joint)||y<1.002)continue;
    if(/(Left|Right)Arm/.test(joint)&&y<1.225&&dx>.187)continue;
    if(y<1.469||(y<1.53&&dx>.07))sleeve[i]=1;
  }
  for(let i=0;i<triangles.length;i+=3){
    const a=triangles[i],b=triangles[i+1],c=triangles[i+2];
    (sleeve[a]+sleeve[b]+sleeve[c]>=2?fabric:original).push(a,b,c);
  }
  geometry.clearGroups();
  geometry.setIndex(original.concat(fabric));
  geometry.addGroup(0,original.length,0);
  geometry.addGroup(original.length,fabric.length,1);
  skin.material=[skin.material,cotton];
  const add=(parent,geo,m,x=0,y=0,z=0)=>{
    const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  };
  const oval=(p,m,x,y,z,w,h,d)=>{const a=add(p,new T.SphereGeometry(1,18,10),m,x,y,z);a.scale.set(w,h,d);return a};
  const cone=(p,m,x,y,z,r,R,h)=>add(p,new T.CylinderGeometry(r,R,h,24),m,x,y,z);
  function bar(p,m,a,b,r){
    const d=b.clone().sub(a),c=a.clone().add(b).multiplyScalar(.5);
    const obj=cone(p,m,c.x,c.y,c.z,r,r,d.length());
    obj.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
    return obj;
  }
  function patch(parent,rows,material){
    const pos=[],uv=[],idx=[];
    const width=rows[0].length;
    rows.forEach((row,i)=>row.forEach((p,j)=>{
      pos.push(...p);
      uv.push(j/(width-1),1-i/(rows.length-1));
      const k=i*width+j;
      if(j&&i)idx.push(k-width-1,k-1,k,k-width-1,k,k-width);
    }));
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();
    material.side=T.DoubleSide;
    return add(parent,g,material);
  }
  // Build accessories at the character's bind coordinates and then attach
  // them to the rig. The exported bones use centimetres.
  const hat=new T.Group();
  hat.position.set(-.008,1.71,.004);
  hat.rotation.z=-.048;
  hat.rotation.x=-.093;
  oval(hat,felt,0,.002,0,.153,.017,.163);
  cone(hat,felt,0,.056,-.004,.088,.109,.114).scale.z=1.095;
  oval(hat,felt,0,.11,-.004,.089,.023,.096);
  cone(hat,leather,0,.032,-.004,.103,.108,.028).scale.z=1.10;
  cone(hat,gold,0,.022,-.004,.108,.109,.004).scale.z=1.10;
  const plume=mat(0xf6e6c6),tip=mat(0x5a402f);
  for(let i=0;i<2;i++){
    const feather=oval(hat,i?tip:plume,-.114+i*.008,.099-i*.009,.046+i*.007,.017,.078-i*.016,.007);
    feather.rotation.z=.46-i*.39;
  }
  bar(hat,plume,V(-.091,.033,.061),V(-.15,.168,.044),.0019);
  oval(hat,gold,-.09,.043,.066,.015,.015,.01);
  head.attach(hat);
  const apron=new T.Group();
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=512;
  const c=canvas.getContext('2d');
  if(c){
    const grad=c.createLinearGradient(0,0,384,100);
    ['#422317','#754132','#7d4227','#663219','#804128','#542616'].forEach((col,i)=>grad.addColorStop(i/5,col));
    c.fillStyle=grad;c.fillRect(0,0,384,512);
    c.strokeStyle='#c48d60';c.lineWidth=2;
    c.setLineDash([6,3]);c.strokeRect(10,9,364,496);c.setLineDash([]);
    c.lineCap='round';c.lineJoin='round';c.strokeStyle='#f9d485';
    for(const s of [-1,1]){
      c.save();c.translate(192,134);c.scale(s,1);
      const line=(w,...pairs)=>{c.lineWidth=w;c.beginPath();for(const [x,y] of pairs)c.lineTo(x,y);c.stroke()};
      line(6,[3,0],[22,-26],[35,-26],[62,-47],[68,-83]);
      line(5,[25,-27],[34,-48],[31,-62]);line(5,[45,-35],[50,-68]);
      line(5,[65,-52],[82,-67]);
      line(4,[8,-11],[30,-9],[45,-15]);
      c.restore();
    }
    c.fillStyle='#ffe2a5';c.textAlign='center';c.font='bold 42px Georgia, serif';c.fillText('Walachi',192,187);
    c.fillStyle='#512819';c.fillRect(66,275,252,159);c.strokeRect(66,275,252,159);
  }
  const leatherBib=leather.clone();leatherBib.color.set(0xffffff);
  leatherBib.map=new T.CanvasTexture(canvas);leatherBib.map.colorSpace=T.SRGBColorSpace;
  function bibRow(y,z,w,drop){
    return Array.from({length:15},(_,j)=>{
      const s=(j-7)/7;
      return [s*w-.006,y,z-s*s*drop];
    });
  }
  const bib=patch(apron,[
    bibRow(1.376,.116,.122,.023),bibRow(1.28,.129,.135,.029),
    bibRow(1.135,.139,.161,.048),bibRow(1.016,.158,.181,.065),
    bibRow(.82,.182,.194,.069)
  ],leatherBib);
  // The free end of the apron falls away from the hips as he leans.
  const cloth=bib.geometry.attributes.position,rest=cloth.array.slice();
  let drape=0;
  for(const s of [-1,1]){
    const strap=(x,y,z,w=.028)=>[[-.006+s*x-w*.5,y,z],[-.006+s*x+w*.5,y,z]];
    patch(apron,[strap(.096,1.353,.105),strap(.10,1.413,.083),strap(.116,1.47,.042),strap(.12,1.509,-.029),strap(.126,1.47,-.124),strap(.109,1.355,-.192)],leather);
    oval(apron,gold,-.006+s*.096,1.361,.111,.008,.008,.004);
    patch(apron,[strap(.073,1.515,-.004,.04),strap(.074,1.48,.049,.097),strap(.068,1.412,.094,.009)],cotton);
    const cuff=new T.Group();
    cuff.position.set(s>0?.227:-.234,1.22,-.056);
    cuff.rotation.z=s*.17;
    cone(cuff,cotton,0,0,0,.071,.061,.061);
    cone(cuff,cotton,0,.019,0,.075,.069,.021);
    bone((s>0?'Left':'Right')+'Arm').attach(cuff);
  }
  chest.attach(apron);
  const scale=1.9/1.8;
  body.scale.multiplyScalar(scale);
  const mixer=new T.AnimationMixer(body);
  const idle=model.animations?.find(c=>c.name==='idle');
  if(idle)mixer.clipAction(idle).setEffectiveWeight(.42).play();
  const poses=[head,chest,waist].map(b=>[b,b.quaternion.clone()]);
  const up=V(0,1,0),forward=V(0,0,1),tmp=V(),axis=V(),aim=V(),rot=Q(),inv=Q(),facing=Q();
  const rootOrientation=Q(),localMat=new T.Matrix4(),parentToWorld=Q();
  function preRotate(b,q){
    b.parent.getWorldQuaternion(parentToWorld);
    inv.copy(parentToWorld).invert().multiply(rootOrientation);
    rot.copy(inv).multiply(q).multiply(inv.invert());
    b.quaternion.premultiply(rot);
    b.updateWorldMatrix(false,false);
  }
  function point(b,output){
    return output.setFromMatrixPosition(b.matrixWorld).applyMatrix4(localMat);
  }
  function align(b,desired){
    b.getWorldQuaternion(parentToWorld);
    axis.copy(up).applyQuaternion(parentToWorld).applyQuaternion(inv.copy(rootOrientation).invert());
    preRotate(b,facing.setFromUnitVectors(axis,desired.normalize()));
  }
  const arms=['Right','Left'].map((side,i)=>{
    const upper=bone(side+'Arm'),lower=bone(side+'ForeArm'),hand=bone(side+'Hand');
    for(const b of [upper,lower,hand])poses.push([b,b.quaternion.clone()]);
    const a=lower.position.length()*.01*scale,b=hand.position.length()*.01*scale;
    const start=V(),bend=V(),wrist=V(),dir=V(),elbow=V(),target=V(),palm=V();
    // Two-link IK keeps the hands over the grill while the idle clip
    // moves the shoulders. The elbows bend down and out to the sides.
    function reach(x,y,z,tipY,tipX){
      upper.updateWorldMatrix(true,false);point(upper,start);
      target.set(x,y,z);
      dir.subVectors(target,start);
      const length=Math.min(a+b-.002,Math.max(.09,dir.length()));
      dir.normalize();
      bend.set(i?.62:-.62,-1,-.28);
      bend.addScaledVector(dir,-bend.dot(dir)).normalize();
      const f=(a*a-b*b+length*length)/(2*length);
      elbow.copy(start).addScaledVector(dir,f).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-f*f)));
      align(upper,tmp.subVectors(elbow,start));
      lower.updateWorldMatrix(false,false);
      target.copy(start).addScaledVector(dir,length);
      align(lower,tmp.subVectors(target,elbow));
      hand.updateWorldMatrix(false,false);
      align(hand,aim.set(tipX,tipY,1));
      point(hand,wrist);
      palm.copy(wrist).addScaledVector(aim,.081);
    }
    return {palm,reach};
  });
  const tongs=new T.Group(), steel=mat(0xaaa79a,.25), grip=mat(0x39211a);
  for(const s of [-1,1]){
    bar(tongs,steel,V(.01*s,.03,-.035),V(.034*s,-.138,.19),.006);
    oval(tongs,steel,.034*s,-.139,.199,.014,.014,.032);
    bar(tongs,grip,V(.01*s,.03,-.035),V(.017*s,-.021,.039),.009);
  }
  root.add(tongs);
  let elapsed=9,order,turn=0;
  const dishes=new Map();
  function serve(index){
    if(order)order.visible=false;
    if(!dishes.has(index)){
      const tray=food(index);
      root.add(tray);dishes.set(index,tray);
    }
    order=dishes.get(index);elapsed=0;
    order.visible=false;
  }
  const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
  const euler=new T.Euler();
  function update(dt,clock,lookX=0){
    elapsed+=dt;
    const take=smooth((elapsed-.12)/.68)*(1-smooth((elapsed-1.42)/.76));
    const bow=smooth(elapsed/.63)*(1-smooth((elapsed-1.47)/.84));
    const gaze=Math.max(-.55,Math.min(.55,Math.atan2(lookX,1.5)));
    turn+=(gaze-turn)*(1-Math.exp(-5*dt));
    for(const [b,q]of poses)b.quaternion.copy(q);
    mixer.update(dt);
    root.updateWorldMatrix(true,true);
    localMat.copy(root.matrixWorld).invert();
    root.getWorldQuaternion(rootOrientation);
    preRotate(waist,facing.setFromEuler(euler.set(.07+.22*bow+.013*Math.sin(clock*2.7),.12*turn,0)));
    chest.updateWorldMatrix(true,false);
    preRotate(chest,facing.setFromEuler(euler.set(.015+.08*bow,turn*.19+.16*bow,.027*Math.sin(clock*1.7))));
    head.updateWorldMatrix(true,false);
    preRotate(head,facing.setFromEuler(euler.set(.014+.083*Math.cos(clock*1.24)-.4*bow+.038*Math.sin(10*elapsed)*bow,turn*.68,.03*Math.sin(clock*1.4))));
    if(drape!==bow){
      drape=bow;
      for(let i=0;i<cloth.count;i++){
        cloth.setZ(i,rest[3*i+2]+bow*(i<15?.002:i<30?.007:i<45?.021:i<60?.065:.14));
      }
      cloth.needsUpdate=true;
    }
    const [right,left]=arms;
    const sway=Math.sin(clock*1.75);
    right.reach(-.15+.04*sway-.073*bow,1.25+.045*Math.cos(clock*3.5)+.047*bow,.34-.028*sway-.055*bow,-.31,.43);
    left.reach(.21+(.13*turn-.17)*take,1.15+.145*take+.022*Math.sin(clock*1.83),.31+.32*take,.02,-.32+.30*take);
    tongs.position.copy(right.palm);tongs.rotation.y=.35-.095*sway-.22*bow;
    if(order){
      order.visible=elapsed>.16&&elapsed<1.59;
      order.position.copy(left.palm);
      order.position.y+=.083;
      order.rotation.y=turn*.44;
      const weight=smooth((elapsed-.16)/.16)*(1-smooth((elapsed-1.43)/.16));
      order.scale.setScalar(weight);
    }
  }
  update(0,0,0);
  return {root,update,serve};
}

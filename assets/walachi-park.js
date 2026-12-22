// Courtyard axes relative to the counter. The notch clears the kiosk and roof.
const perimeter=[[-11.26,-.12],[-3.14,-.12],[-3.14,-2.16],[2.65,-2.16],[2.65,-18.7],[-11.26,-18.7]];
function fence(T,root,physics,merge){
  const blocks=[],cube=new T.BoxGeometry(),c=new T.Color(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();
  const post='#663c24',light='#c38849',iron='#382b24';
  for(let i=0;i<perimeter.length;i++){
    const [x,z]=perimeter[i],[a,b]=perimeter[(i+1)%perimeter.length];
    const length=Math.hypot(a-x,b-z),yaw=Math.atan2(z-b,a-x);
    const point=(u,y,v)=>new T.Vector3(x+u*Math.cos(yaw)+v*Math.sin(yaw),y,z-u*Math.sin(yaw)+v*Math.cos(yaw));
    const box=(u,y,v,w,h,d,color,angle=0)=>{
      const g=cube.clone();
      g.applyMatrix4(m.compose(point(u,y,v),q.setFromEuler(e.set(0,yaw,angle,'YXZ')),new T.Vector3(w,h,d)));
      const colors=new Float32Array(3*g.attributes.position.count);c.set(color);
      for(let j=0;j<colors.length;j+=3)c.toArray(colors,j);
      g.setAttribute('color',new T.BufferAttribute(colors,3));blocks.push(g);
    };
    const center=root.localToWorld(point(length/2,.67,0));
    physics.addBox(center.x,center.y,center.z,length/2+.065,.69,.095,root.rotation.y+yaw);
    const n=Math.ceil(length/2.5),w=length/n;
    for(let j=0;j<n;j++){
      const u=j*w;
      box(u,.69,0,.155,1.4,.155,post);
      box(u,.105,0,.168,.21,.168,iron);
      box(u,1.35,0,.17,.065,.17,iron);
      box(u,1.41,0,.2,.06,.2,light);
      box(u,1.45,0,.145,.035,.145,'#945732');
      for(const y of [.38,.81,1.21]){
        box(u+w/2,y,0,w,.126,.087,j%2?'#96572f':'#a96737');
        box(u+w/2,y+.065,0,w,.018,.095,light);
        box(u,y,.08,.037,.037,.018,'#c59b63',.785);
      }
      if(j%3===0)for(const dir of [-1,1])
        box(u+w/2,.79,.05*dir,Math.hypot(w-.16,.8),.085,.052,'#784124',dir*Math.atan2(.8,w-.16));
    }
  }
  const mesh=new T.Mesh(merge(blocks),new T.MeshStandardMaterial({vertexColors:true,roughness:.89}));
  mesh.name='Walachi · Weidezaun';mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  // Low clumps at the rails, scattered blades on the open pasture.
  let seed=74;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const verts=[],colors=[];
  for(let i=0;i<960;i++){
    const x=-11.08+13.55*rand(),z=-18.46+18.12*rand();
    if(x>-3.32&&z>-2.37)continue;
    const edge=x<-10.6||x>2||z<-18||z>-.84;
    const height=(.45+rand())*(edge ? .185:.074);
    for(let j=0;j<6;j++){
      const a=rand()*6.28,u=x+.14*rand(),v=z+.14*rand(),h=height*(.45+.55*rand());
      const dx=Math.cos(a),dz=Math.sin(a);
      verts.push(u-.014*dx,.038,v-.014*dz,u+.014*dx,.038,v+.014*dz,u+h*dz*.53,.04+h,v-h*dx*.53);
      c.set(j%3===0?'#99a857':'#657f38');
      colors.push(c.r*.45,c.g*.45,c.b*.45,c.r*.45,c.g*.45,c.b*.45,c.r,c.g,c.b);
    }
  }
  const grass=new T.BufferGeometry();
  grass.setAttribute('position',new T.BufferAttribute(new Float32Array(verts),3));
  grass.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),3));
  root.add(new T.Mesh(grass,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));

}

// One shared set of relative shapes for the unrigged stag. Local +X is forward.
function gait(T,g){
  const p=g.attributes.position,shapes=Array.from({length:7},()=>new T.BufferAttribute(new Float32Array(3*p.count),3));
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const leg=Math.max(0,Math.min(1,(-y-.33)/.62)),front=x>-.18,side=z>0?1:-1;
    if(leg){
      shapes[front?0:1].setXYZ(i,.177*side*leg,0,0);
      shapes[2+(front?0:2)+(side>0?0:1)].setXYZ(i,(front?1:-1)*.056*Math.sin(leg*Math.PI),.085*leg,0);
    }
    const neck=Math.max(0,Math.min(1,(y+.04)*5))*Math.max(0,Math.min(1,x*5));
    shapes[6].setXYZ(i,neck*y*.16,-neck*(x-.21)*.16,0);
  }
  g.morphTargetsRelative=true;g.morphAttributes.position=shapes;
}
export function paddock(T,root,game,merge,fetchDeer){
  fence(T,root,game.physics,merge);
  let loading,retry=0,elapsed=0,step=0;
  const herd=[];
  function load(){
    if(!loading&&elapsed>=retry)loading=fetchDeer().then(({scene})=>{
      const source=scene.getObjectByProperty('isMesh',true);
      const geometry=source.geometry.clone();gait(T,geometry);
      const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
      const ctx=canvas.getContext('2d'),shade=ctx.createRadialGradient(32,32,1,32,32,32);
      shade.addColorStop(0,'rgba(24,16,6,.47)');shade.addColorStop(1,'rgba(24,16,6,0)');
      ctx.fillStyle=shade;ctx.fillRect(0,0,64,64);
      const shadow=new T.Mesh(new T.PlaneGeometry(2.42,1.03),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}));
      shadow.rotation.x=-Math.PI/2;shadow.position.y=-.945;
      for(let i=0;i<5;i++){
        const mat=source.material.clone();mat.metalness=0;mat.roughness=.91;
        mat.color.set([0xffffff,0xdfb897,0xffead5,0xd7bba2,0xfff6ea][i]);
        const stag=new T.Mesh(geometry,mat);
        stag.name='Walachi · Rothirsch '+(i+1);stag.scale.setScalar([1.13,1,1.07,.97,1.16][i]);
        stag.add(shadow.clone());stag.castShadow=stag.receiveShadow=true;
        herd.push(stag);root.add(stag);
      }
      animate(0);
    }).catch(err=>{console.warn('Walachi · Rothirsche',err);loading=null;retry=elapsed+12});
    return loading;
  }
  // Opposite directions on two disjoint circuits, with changing pace.
  function animate(dt){
    herd.forEach((stag,i)=>{
      const near=i<2,t=elapsed*(near ? .254:-.16),angle=t+(near?i*Math.PI:(i-2)*2*Math.PI/3)+.29*Math.sin(2*t+i);
      const x=(near?-7.2:-4.3)+(near?2.54:5.22)*Math.cos(angle);
      const z=(near?-4.32:-13.12)+(near?2.53:4.03)*Math.sin(angle);
      const dx=x-stag.position.x,dz=z-stag.position.z;
      const phase=stag.userData.phase=dt?(stag.userData.phase+Math.hypot(dx,dz)*8.55/stag.scale.x):i*1.7;
      stag.position.set(x,.04+.951*stag.scale.x,z);
      stag.rotation.y=dt?Math.atan2(-dz,dx):Math.atan2((near?-2.53:4.03)*Math.cos(angle),(near?-2.54:5.22)*Math.sin(angle));
      const w=stag.morphTargetInfluences;
      for(let j=0;j<2;j++){
        const a=phase+j*1.58;
        w[j]=Math.sin(a);w[2+j*2]=Math.max(0,Math.cos(a));w[3+j*2]=Math.max(0,-Math.cos(a));
      }
      w[6]=.31+.3*Math.sin(elapsed*1.7+i)+.1*Math.sin(phase*2);
    });
  }
  return {herd,load,update(dt,d){
    if(d>66*66)return;
    elapsed+=dt;
    if(!herd.length){load();return}
    step+=dt;
    if(step>=(d<24*24?1/60:1/18)){animate(step);step=0}
  }};
}

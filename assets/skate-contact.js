// The shipped skateboard has separate static meshes for every nut, bearing
// and bolt. Bake their transforms once per GLB and keep each finish distinct.
// The rider still gets an independent transform for every moving deck.
function packSkateboard(model) {
  if(!model || model.animations?.length) return model;
  const groups=new Map();
  let valid=true;
  model.updateMatrixWorld(true);
  model.traverse(part=>{
    if(!part.isMesh)return;
    if(part.isSkinnedMesh || part.isInstancedMesh || !part.visible ||
        !part.geometry.index || Array.isArray(part.material) || part.morphTargetInfluences?.length) {
      valid=false;
      return;
    }
    let list=groups.get(part.material);
    if(!list)groups.set(part.material,list=[]);
    list.push(part);
  });
  if(!valid || !groups.size)return model;
  const root=new ot;
  for(const [material,parts] of groups){
    const geo=parts.map(part=>part.geometry.clone().applyMatrix4(part.matrixWorld));
    const joined=geo.length===1?geo[0]:Ve(geo);
    if(!joined)return model;
    const mesh=new U(joined,material);
    mesh.name=material.name;
    mesh.castShadow=true;
    root.add(mesh);
  }
  return root;
}

// Local, cosmetic contacts only. A single reusable mesh holds the ground
// shadow, both truck scuffs and short-lived rail sparks. No effect ever
// changes a collision, takes input or writes to the remote player's state.
class SkateContact {
  static grid=9;
  static marks=96;
  static sparks=28;
  point=new S();
  normal=new S();
  across=new S();
  markTime=new Float32Array(SkateContact.marks);
  dust=new Float32Array(SkateContact.sparks*8);
  wheels=[new S(),new S()];
  mark=0;
  spark=0;
  emit=0;
  sliding=false;
  rail=false;
  constructor(parent){
    const grid=SkateContact.grid;
    this.base=grid*grid;
    const quads=SkateContact.marks+SkateContact.sparks;
    const count=this.base+quads*4;
    this.pos=new ke(new Float32Array(count*3),3).setUsage(oh);
    this.col=new ke(new Float32Array(count*4),4).setUsage(oh);
    const geo=new Pe(), idx=[];
    geo.setAttribute('position',this.pos);
    geo.setAttribute('color',this.col);
    for(let i=0;i<grid-1;i++)for(let j=0;j<grid-1;j++){
      const n=i*grid+j;
      idx.push(n,n+grid,n+1,n+1,n+grid,n+grid+1);
    }
    for(let i=this.base;i<count;i+=4)idx.push(i,i+1,i+2,i+1,i+3,i+2);
    geo.setIndex(idx);
    this.mesh=new U(geo,new Ct({vertexColors:true,transparent:true,side:je,depthWrite:false,
      forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    this.mesh.frustumCulled=false;
    this.mesh.name='skate:contacts';
    parent.add(this.mesh);
  }
  clear(){
    if(!this.mesh.visible)return;
    this.mesh.visible=this.sliding=this.rail=false;
    this.markTime.fill(0);
    this.dust.fill(0);
    this.col.array.fill(0);
    this.emit=0;
  }
  // Sample the floor underneath the *displayed* board. During a flip we
  // follow the horizontal direction of travel, never the rotating graphics.
  shade(p,board){
    const sample=this.point,n=this.normal,root=board.position;
    const yaw=p.skateDir,fx=Math.sin(yaw),fz=Math.cos(yaw);
    sample.set(root.x,root.y+.48,root.z);
    const hit=p.physics.castRayNormal(sample,p.rayDown,8,n);
    if(hit<=0 || n.y<.46 || p.vert){
      for(let i=0;i<this.base;i++)this.col.setW(i,0);
      return false;
    }
    const grid=SkateContact.grid;
    const gap=Math.max(0,hit-.52);
    const y=sample.y-hit+.016;
    this.floorX=root.x;this.floorY=y;this.floorZ=root.z;
    const width=.43+Math.min(.5,gap*.16), length=.82+Math.min(.34,gap*.12);
    const strength=.53/(1+.43*gap);
    // Keep contact on concave transitions. Only the two ends of the shadow
    // require additional depth samples, and only while riding on a slope.
    let bow=0;
    if(Math.abs(n.y-1)>.006){
      const offset=length*.63;
      sample.set(root.x+fx*offset,y+.78,root.z+fz*offset);
      const front=p.physics.castRay(sample,p.rayDown,1.64);
      sample.set(root.x-fx*offset,y+.78,root.z-fz*offset);
      const back=p.physics.castRay(sample,p.rayDown,1.64);
      if(front>0&&back>0)bow=Math.max(-.14,Math.min(.14,(1.592-front-back)*1.26));
    }
    for(let z=0;z<grid;z++){
      const v=2*z/(grid-1)-1;
      for(let x=0;x<grid;x++){
        const u=2*x/(grid-1)-1;
        const id=z*grid+x, dx=u*width*fz+v*length*fx,dz=-u*width*fx+v*length*fz;
        const shade=Math.max(0,1-u*u-v*v);
        this.pos.setXYZ(id,root.x+dx,y-(n.x*dx+n.z*dz)/n.y+bow*v*v,root.z+dz);
        this.col.setXYZW(id,.009,.012,.024,strength*shade*shade);
      }
    }
    return true;
  }
  scrape(p,board,dt,shade){
    const active=shade&&p.grounded&&!p.grind.edge&&!p.vert&&p.skateSpeed>3&&p.slide;
    let showing=false;
    if(active){
      const normal=this.normal;
      const yaw=p.skateDir,c=Math.cos(yaw),s=Math.sin(yaw);
      const side=this.across.set(c,0,-s);
      side.y=-(normal.x*c-normal.z*s)/normal.y;
      side.normalize().multiplyScalar(.016);
      for(let j=0;j<2;j++){
        const last=this.wheels[j],w=this.point;
        w.set(0,.009,(j?1:-1)*$t.posture.axle).applyQuaternion(board.quaternion).add(board.position);
        const dx=w.x-this.floorX,dz=w.z-this.floorZ;
        w.y=this.floorY-(normal.x*dx+normal.z*dz)/normal.y;
        const dist=w.distanceToSquared(last);
        if(this.sliding&&dist<.0004)continue;
        if(this.sliding&&dist<1.6){
          const at=this.base+4*this.mark;
          for(let k=0;k<4;k++){
            const start=k<2?last:w,sign=k%2?1:-1;
            this.pos.setXYZ(at+k,start.x+side.x*sign,start.y+side.y*sign,start.z+side.z*sign);
            this.col.setXYZW(at+k,.025,.021,.027,.29);
          }
          this.markTime[this.mark]=1.65;
          this.mark=(this.mark+1)%SkateContact.marks;
        }
        last.copy(w);
      }
    }
    this.sliding=active;
    for(let i=0;i<this.markTime.length;i++)if(this.markTime[i]>0){
      const remain=this.markTime[i]=Math.max(0,this.markTime[i]-dt);
      const alpha=.31*Math.min(1,remain*.85);
      for(let k=0;k<4;k++)this.col.setW(this.base+i*4+k,alpha);
      showing=true;
    }
    return showing;
  }
  grind(p,board,dt){
    const active=!!p.grind.edge && p.skateSpeed>2;
    const a=this.dust,fx=Math.sin(p.skateDir),fz=Math.cos(p.skateDir);
    let showing=false;
    if(active){
      this.emit+=(this.rail?0:6)+dt*(18+2.7*Math.min(15,p.skateSpeed));
      while(this.emit>=1){
        this.emit--;
        const i=this.spark*8,w=this.point;
        this.spark=(this.spark+1)%SkateContact.sparks;
        const tangent=(Math.random()-.33)*3.2;
        const fwd=p.skateSpeed*(.04+Math.random()*.48);
        w.set(0,.018,Math.abs(p.grind.yaw)>.86?0:-$t.posture.axle).applyQuaternion(board.quaternion).add(board.position);
        a[i]=w.x;a[i+1]=w.y;a[i+2]=w.z;
        a[i+3]=fx*fwd+fz*tangent;
        a[i+4]=.64+Math.random()*1.66;
        a[i+5]=fz*fwd-fx*tangent;
        a[i+6]=a[i+7]=.09+.13*Math.random();
      }
    }
    this.rail=active;
    for(let i=0;i<a.length;i+=8){
      if(a[i+6]<=0)continue;
      showing=true;
      const step=Math.min(dt,.035);
      a[i+4]-=21*step;
      for(let j=i;j<i+3;j++)a[j]+=a[j+3]*step;
      const life=(a[i+6]=Math.max(0,a[i+6]-dt))/a[i+7];
      const at=this.base+4*SkateContact.marks+i/2;
      for(let k=0;k<4;k++){
        const scale=k<2?-.022:.004, width=(k%2?1:-1)*(k<2?.003:.012);
        this.pos.setXYZ(at+k,a[i]+a[i+3]*scale+fz*width,a[i+1]+a[i+4]*scale+width*.32,
          a[i+2]+a[i+5]*scale-fx*width);
        this.col.setXYZW(at+k,1,k<2?.18:.76,k<2?.01:.24,life*(k<2?.54:1));
      }
    }
    return showing;
  }
  update(p,board,dt){
    if(!board.visible||board.parent!==this.mesh.parent)return this.clear();
    const shade=this.shade(p,board);
    const trails=this.scrape(p,board,dt,shade);
    const sparks=this.grind(p,board,dt);
    this.mesh.visible=shade||trails||sparks;
    this.pos.needsUpdate=this.col.needsUpdate=true;
    const end=sparks?SkateContact.marks+SkateContact.sparks:trails?SkateContact.marks:0;
    this.mesh.geometry.setDrawRange(0,6*((SkateContact.grid-1)**2+end));
  }
}

export function improveSkateContact(source){
  const edits=[
    ['function Tj(a,t){',packSkateboard.toString()+'function Tj(a,t){'],
    ['this.boardModel=C,C&&this.rebuildBoards()', 'this.boardModel=packSkateboard(C),C&&this.rebuildBoards()'],
    ['frontYaw:.51,backYaw:-.08,axle:.225','frontYaw:.51,backYaw:-.08,axle:.183'],
    ['class wu{',SkateContact.toString()+'class wu{'],
    ['renderSkate(t){this.setupSkate();','renderSkate(t){this.setupSkate();if(!this.player.skating||this.mode==="title")this.skateContact?.clear();'],
    ['skateChase(this.cam,this,e,t)', 'if(r?.parent&&e.physics?.castRayNormal)(this.skateContact??=new SkateContact(r.parent)).update(e,r,t);skateChase(this.cam,this,e,t)']
  ];
  for(const [a,b] of edits){
    if(source.indexOf(a)<0||source.indexOf(a)!==source.lastIndexOf(a))throw Error('Skate contact mismatch '+a);
    source=source.replace(a,()=>b);
  }
  return source;
}

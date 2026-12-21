// Merge the original GLB by *moving part* and finish once. Its +X is the
// nose. Bake it to our +Z so each axle can steer about its own centre and
// each tyre can spin about local X. The deck, plates and kingpins stay put.
function packSkateboard(model) {
  if(!model || model.animations?.length || model.name==='skate:packed') return model;
  const root=new ot, parts=[];
  let valid=true;
  model.updateMatrixWorld(true);
  model.traverse(part=>{
    if(!part.isMesh)return;
    if(part.isSkinnedMesh || part.isInstancedMesh || !part.visible ||
        !part.geometry.index || Array.isArray(part.material) || part.morphTargetInfluences?.length) {
      valid=false;
      return;
    }
    const label=(part.name||part.parent?.name||'').replace(/[^a-z]/gi,'').toLowerCase();
    parts.push({part,label});
  });
  if(!valid || !parts.length)return model;
  const tyres=parts.filter(({label})=>/^(nose|tail)(left|right)wheel$/.test(label));
  // Unknown models retain the generic static merge and Tj normalization.
  const movable=tyres.length===4 && new Set(tyres.map(x=>x.label)).size===4;
  const buckets=new Map(), axles=[];
  const attach=(parent,name,x,y,z)=>{
    const node=new ot;
    node.name=name;
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  };
  if(movable) {
    root.name='skate:packed';
    for(const end of [1,-1]){
      const axle=attach(root,end>0?'skate:nose':'skate:tail',0,.026,end*.183);
      axles.push(axle);
      for(const side of [-1,1])attach(axle,side<0?'skate:left':'skate:right',side*.0855,0,0);
    }
    root.updateMatrixWorld(true);
  }
  for(const {part,label} of parts){
    let group=root;
    if(movable && /^(nose|tail)(left|right|truck(axle|hanger|pivotarm))/.test(label)){
      group=axles[label.startsWith('nose')?0:1];
      if(label.endsWith('wheel'))group=group.children[label.includes('left')?0:1];
    }
    let materials=buckets.get(group);
    if(!materials)buckets.set(group,materials=new Map);
    let list=materials.get(part.material);
    if(!list)materials.set(part.material,list=[]);
    list.push(part);
  }
  let sidewall;
  for(const [parent,materials] of buckets)for(const [material,list] of materials){
    const origin=new S().setFromMatrixPosition(parent.matrixWorld);
    const geo=list.map(part=>{
      const g=part.geometry.clone().applyMatrix4(part.matrixWorld);
      return movable?g.rotateY(-Math.PI/2).translate(-origin.x,-origin.y,-origin.z):g;
    });
    const joined=geo.length===1?geo[0]:Ve(geo);
    if(!joined)return model;
    let finish=material;
    if(parent.parent && parent.parent!==root && !material.map && !joined.attributes.color){
      // Two blue witness marks on each unprinted outer sidewall make
      // rotation visible at walking speed, without extra textures or meshes.
      if(!sidewall){sidewall=material.clone();sidewall.vertexColors=true;}
      finish=sidewall;
      const pos=joined.attributes.position, ink=new Float32Array(pos.count*3).fill(1);
      const side=Math.sign(parent.position.x);
      for(let j=0;j<pos.count;j++) {
        const y=pos.getY(j),z=pos.getZ(j),a=Math.atan2(z,y);
        if(side*pos.getX(j)>.014 && Math.hypot(y,z)>.012 &&
            (Math.abs(a)<.46 || Math.abs(a-.86)<.15)){
          ink[j*3]=.055;ink[j*3+1]=.19;ink[j*3+2]=.44;
        }
      }
      joined.setAttribute('color',new ke(ink,3));
    }
    const mesh=new U(joined,finish);
    mesh.name=material.name;
    mesh.castShadow=true;
    parent.add(mesh);
  }
  return root;
}

// Per-board state. Geometry and materials are shared, phases are not.
// Both the local and network paths call v5 once per displayed frame.
class SkateTrucks {
  constructor(model,temporary=false) {
    this.axles=[];
    this.radius=temporary ? .027 : .026*model.scale.x;
    this.track=temporary?$t.width*.52:.0855*model.scale.x;
    this.lever=temporary?$t.posture.axle:.183*model.scale.x;
    for(const end of [1,-1]){
      // The procedural board shown before the GLB arrives uses the same
      // running gear. Reparent just its hanger and two cylinders.
      const axle=temporary?new ot:model.getObjectByName(end>0?'skate:nose':'skate:tail');
      if(temporary){
        axle.position.set(0,this.radius,end*this.lever);
        for(const side of [-1,1]){
          const wheel=model.children.find(m=>m.position.z===axle.position.z && side*m.position.x>0);
          const pivot=new ot;
          pivot.position.set(wheel.position.x,0,0);
          wheel.position.set(0,0,0);
          pivot.add(wheel);
          axle.add(pivot);
        }
        const hanger=model.children.find(m=>m.position.z===axle.position.z);
        hanger.position.sub(axle.position);
        axle.add(hanger);
        model.add(axle);
      }
      this.axles.push({node:axle,end,bank:0,turn:0,rateL:0,rateR:0});
    }
  }
  centre(index,board,out) {
    const a=this.axles[index>>1];
    out.set(index&1?this.track:-this.track,0,0).applyQuaternion(a.node.quaternion);
    out.z+=a.end*this.lever;
    out.y+=this.radius;
    return out.applyQuaternion(board.quaternion).add(board.position);
  }
  step(pose,trick) {
    const dt=Math.max(0,Math.min(.1,pose.wheelDt||0));
    const onGround=!pose.air && !(pose.rail>.35);
    // The deck can be reversed by a shove or riding switch. The displayed
    // lean is already corrected for stance, the rolling direction is not.
    const graphic=Math.cos(trick.spin||0)<0?-1:1;
    const flip=(pose.fakie?-1:1)*graphic;
    const bank=pose.lean*$t.posture.bank*graphic;
    const tilt=((pose.truckRear||0)-(pose.truckFront||0))*.5;
    const slip=Math.min(1,Math.abs(pose.slide));
    const roll=flip*(pose.wheelSpeed||0)*(1-.92*slip)/this.radius;
    const free=Math.exp(-dt*(.31+slip*4));
    const steer=-bank*.79*(1-slip);
    const diff=Math.tan(steer)*this.track/this.lever;
    const periphery=roll/Math.cos(steer);
    // Opposite steer at nose and tail, different paths for the inside
    // and outside wheels. A raised truck in a manual coasts independently.
    for(const a of this.axles){
      const onRoad=onGround && pose.manual*a.end*flip<.16;
      const node=a.node;
      if(onRoad){
        a.bank=-bank+a.end*Math.min(.11,Math.max(-.11,tilt));
        a.turn=a.end*steer;
        a.rateL=periphery*(1+diff);
        a.rateR=periphery*(1-diff);
      }else{
        const spring=Math.exp(-dt*26);
        a.bank*=spring;
        a.turn*=spring;
        a.rateL*=free;
        a.rateR*=free;
      }
      node.rotation.set(0,a.turn,a.bank,'ZXY');
      const l=node.children[0].rotation,r=node.children[1].rotation;
      l.x=(l.x+a.rateL*dt)%(Math.PI*2);
      r.x=(r.x+a.rateR*dt)%(Math.PI*2);
    }
  }
}

// Local, cosmetic contacts only. A single reusable mesh holds the ground
// shadow, both truck scuffs and short-lived rail sparks. No effect ever
// changes a collision, takes input or writes to the remote player's state.
class SkateContact {
  static grid=9;
  static marks=176;
  static sparks=28;
  point=new S();
  normal=new S();
  across=new S();
  markTime=new Float32Array(SkateContact.marks);
  dust=new Float32Array(SkateContact.sparks*8);
  wheels=[new S(),new S(),new S(),new S()];
  mark=0;
  spark=0;
  emit=0;
  sliding=false;
  rail=false;
  constructor(parent){
    const grid=SkateContact.grid;
    this.patch=grid*grid;
    this.base=this.patch+4*25;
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
    for(let j=0;j<4;j++)for(let v=0;v<4;v++)for(let u=0;u<4;u++){
      const n=this.patch+25*j+5*v+u;
      idx.push(n,n+5,n+1,n+1,n+5,n+6);
    }
    this.shadeIndices=idx.length;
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
    // Contact darkening is local to each actual wheel. Project onto
    // the same sampled plane, without any extra collision queries.
    if(!board.trucks || !p.grounded || p.grind.edge){
      for(let j=this.patch;j<this.base;j++)this.col.setW(j,0);
      return true;
    }
    for(let j=0;j<4;j++){
      const tire=board.trucks.centre(j,board,this.point);
      const dx=tire.x-root.x,dz=tire.z-root.z;
      const plane=y-.012-(n.x*dx+n.z*dz)/n.y;
      const clearance=tire.y-plane-board.trucks.radius/n.y;
      const strength=.87*Math.min(1,Math.max(0,1-(clearance-.001)/.044));
      for(let a=0;a<5;a++)for(let b=0;b<5;b++){
        const id=this.patch+25*j+a*5+b;
        const u=(a-2)*.5,v=(b-2)*.5;
        const ox=u*.038*fz+v*.046*fx,oz=-u*.038*fx+v*.046*fz;
        const alpha=Math.max(0,1-u*u-v*v);
        this.pos.setXYZ(id,tire.x+ox,plane-(n.x*ox+n.z*oz)/n.y,tire.z+oz);
        this.col.setXYZW(id,.004,.004,.012,strength*alpha);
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
      for(let j=0;j<(board.trucks?4:2);j++){
        const last=this.wheels[j],w=this.point;
        if(board.trucks)board.trucks.centre(j,board,w);
        else w.set(0,.009,(j?1:-1)*$t.posture.axle).applyQuaternion(board.quaternion).add(board.position);
        const dx=w.x-this.floorX,dz=w.z-this.floorZ;
        w.y=this.floorY-.010-(normal.x*dx+normal.z*dz)/normal.y;
        const dist=w.distanceToSquared(last);
        if(this.sliding&&dist<.013)continue;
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
        // A shove can leave the graphic pointing backwards. Locate the
        // working axle against the direction of travel, not the artwork.
        w.set(0,0,$t.posture.axle).applyQuaternion(board.quaternion);
        const reverse=w.x*fx+w.z*fz<0?-1:1;
        const end=p.grind.axle?-p.grind.axle:(Math.abs(p.grind.yaw)>.86?0:-1);
        w.multiplyScalar(end*reverse).add(board.position);
        w.y+=end ? .018 : .059;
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
    this.mesh.geometry.setDrawRange(0,this.shadeIndices+6*end);
  }
}

export function improveSkateContact(source){
  const edits=[
    ['function Tj(a,t){',packSkateboard.toString()+';'+SkateTrucks.toString()+';function Tj(a,t){'],
    ['const l=new ot;return l.add(e),l}class Ij{',
     'const l=new ot;return l.add(e),e.name==="skate:packed"&&(l.trucks=new SkateTrucks(e)),l}class Ij{'],
    ['return t.traverse(l=>l.castShadow=!0),t}function packSkateboard',
     'return t.traverse(l=>l.castShadow=!0),t.trucks=new SkateTrucks(t,true),t}function packSkateboard'],
    ['SkateTrickMotion.place(a,t,e,s,i,n,o)}','SkateTrickMotion.place(a,t,e,s,i,n,o);a.trucks?.step(t,e)}'],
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

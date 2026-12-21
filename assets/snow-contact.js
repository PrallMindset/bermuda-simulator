// Lay a continuous groove on the actual sampled surface. Each span owns its
// two rows, so a jump, rail or restart cannot draw a shortcut across the snow.
class VH {
  static rows = 76;
  static profile = [-1.22,-1.03,-.87,-.59,.59,.87,1.03,1.22];
  pos = new ke(new Float32Array(16*3*VH.rows),3).setUsage(oh);
  tint = new ke(new Float32Array(16*4*VH.rows),4).setUsage(oh);
  next = 0;
  count = 0;
  time = -1;
  linked = false;
  last = 0;
  x = 0;
  width = .12;
  edge = 0;
  load = 0;
  constructor() {
    const geo = new Pe(), ids = [];
    geo.setAttribute('position',this.pos);
    geo.setAttribute('color',this.tint);
    for(let i=0;i<16*VH.rows;i+=16) for(let j=i;j<i+7;j++)
      ids.push(j,j+1,j+8,j+1,j+9,j+8);
    geo.setIndex(ids);
    this.mesh = new U(geo, new Ct({side:je,transparent:true,vertexColors:true,
      depthWrite:false,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    this.mesh.visible = this.mesh.frustumCulled = false;
  }
  row(at,s,x,width,edge,load) {
    const centre = Jo(s);
    for(let j=0;j<8;j++){
      const side=VH.profile[j], offset=x+width*side;
      const lifted = js(s,offset)-Pt.slope*s+.019;
      this.pos.setXYZ(at+j,centre+offset,lifted,-s);
      const pressure = .5+.5*edge*Math.sign(side);
      if (j===0||j===7) this.tint.setXYZW(at+j,1,1,1,0);
      else if(j===1||j===6) this.tint.setXYZW(at+j,1,1,1,.28+.45*pressure);
      else {
        const shade = (j===2||j===5) ? .26+.28*pressure+.15*load : .12+.17*load;
        this.tint.setXYZW(at+j,.107,.194,.36,shade);
      }
    }
  }
  draw(t, sample) {
    const s=sample.s,x=sample.x,dt=t.time-this.time;
    if (t.ready || dt<0 || dt>.32 || s<this.last-.08) {
      this.count=this.next=0;
      this.linked=this.mesh.visible=false;
    }
    this.time=t.time;
    if(t.ready || t.air || t.rail>=0 || t.done){
      this.linked=false;
      return;
    }
    const c=t.control, skid=Math.abs(t.skid), slip=Math.abs(c.slip||0);
    const edge=vr(.74*c.edge+.54*t.skid);
    const load=Math.min(1,c.pressure+skid+.6*t.settle*t.impact+t.fall);
    const width=.126+.31*skid+.19*slip+.19*Math.min(1,t.fall)+.058*load;
    const dist=Math.hypot(s-this.last,x-this.x);
    if(this.linked && dist<.26) return;
    if(this.linked && dist<3.8) {
      // Subdivide long frames rather than cutting across the inside of a bank.
      const steps=Math.ceil(dist/.52);
      for(let k=1;k<=steps;k++){
        const a=(k-1)/steps,b=k/steps;
        const at=this.next*16;
        this.row(at,_e.lerp(this.last,s,a),_e.lerp(this.x,x,a),_e.lerp(this.width,width,a),
          _e.lerp(this.edge,edge,a),_e.lerp(this.load,load,a));
        this.row(at+8,_e.lerp(this.last,s,b),_e.lerp(this.x,x,b),_e.lerp(this.width,width,b),
          _e.lerp(this.edge,edge,b),_e.lerp(this.load,load,b));
        this.next=(this.next+1)%VH.rows;
        this.count=Math.min(this.count+1,VH.rows);
      }
      this.mesh.geometry.setDrawRange(0,42*this.count);
      this.pos.needsUpdate=this.tint.needsUpdate=this.mesh.visible=true;
    }
    this.linked=true;
    this.last=s;
    this.x=x;
    this.width=width;
    this.edge=edge;
    this.load=load;
  }
}

// A single pooled particle draw per visible board, including rail contacts.
// Spawn along the travelled segment, not a dot at the end of each video frame.
class SH {
  p=new ke(new Float32Array(Rn.count*3),3).setUsage(oh);
  col=new ke(new Float32Array(Rn.count*4),4).setUsage(oh);
  radius=new ke(new Float32Array(Rn.count),1).setUsage(oh);
  velocity=new Float32Array(Rn.count*3);
  age=new Float32Array(Rn.count);
  span=new Float32Array(Rn.count);
  emit=0;
  next=0;
  seed=1337;
  last=-1;
  wasAir=false;
  x=0;
  y=0;
  z=0;
  constructor(map){
    const g=new Pe();
    g.setAttribute('position',this.p);
    g.setAttribute('color',this.col);
    g.setAttribute('flakeScale',this.radius);
    const m=new Ju({map,vertexColors:true,transparent:true,size:.24,depthWrite:false});
    m.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float flakeScale;\n'+shader.vertexShader.replace(
        'gl_PointSize = size;', 'gl_PointSize = size * flakeScale;');
    };
    this.mesh=new Zu(g,m);
    this.mesh.frustumCulled=this.mesh.visible=false;
  }
  random(){
    this.seed=Math.imul(this.seed,1664525)+1013904223>>>0;
    return this.seed/4294967296;
  }
  update(t,x,y,z,seconds){
    const gap=t.time-this.last, dt=Math.min(.09,Math.max(0,seconds));
    const reset=t.ready||gap<0||gap>.25||Math.hypot(x-this.x,y-this.y,z-this.z)>5;
    this.last=t.time;
    if(reset){
      this.span.fill(0);
      this.col.array.fill(0);
      this.emit=0;
      this.wasAir=false;
      this.x=x;this.y=y;this.z=z;
    }
    const c=t.control, metal=t.rail>=0;
    const slip=c.slip||0, skid=t.skid;
    const load=Math.min(1,c.pressure*.67+.75*Math.abs(skid)+.34*Math.abs(slip)+t.fall);
    const landing=this.wasAir&&!t.air&&!metal;
    const hit=landing?Math.min(1,t.impact):0;
    const pace=Math.min(1,Math.hypot(t.speed,t.vx)/25);
    if(!t.air&&!t.ready&&!t.done&&t.time>0&&pace>.06&&dt>0){
      const vx=cl(-z)*t.speed+t.vx, vz=-t.speed;
      const len=Math.max(1,Math.hypot(vx,vz)), fx=vx/len, fz=vz/len;
      const lean=c.edge*.8+skid+slip*.55;
      const rush=Math.min(1.38,pace*(load+.21)+hit);
      const rate=metal?215:(78+load*358)*(t.ice?.6:1);
      const burst=landing?Math.round(20+hit*63):0;
      this.emit+=dt*rate*pace+burst;
      const total=this.emit;
      for(let j=0;this.emit>=1;j++){
        this.emit--;
        const i=this.next;
        this.next=(i+1)%Rn.count;
        const trail=landing?0:j/total;
        const side=j<burst||Math.abs(lean)<.06||metal||this.random()<.08 ?
          (this.random()<.5?-1:1):-Math.sign(lean);
        const fan=metal?.09:.06+this.random()*(.09+.13*load);
        const behind=metal?.12:.29+this.random()*.42;
        const slide=side*fan-slip*behind*.74;
        const px=x+(this.x-x)*trail-behind*fx-slide*fz;
        const pz=z+(this.z-z)*trail-behind*fz+slide*fx;
        const py=y+(this.y-y)*trail+.06+behind*Pt.slope+slide*(c.bank||0)*.44;
        this.p.setXYZ(i,px,py,pz);
        const dust=!metal&&this.random()<.44;
        const split=this.random(), up=this.random();
        const forward=len*(.075+.28*this.random());
        const lateral=side*(.28+split*(metal?2.3:1.04+4.4*rush));
        this.velocity[i*3]=fx*forward-fz*lateral;
        this.velocity[i*3+1]=.54+up*(metal?2.7:1.05+3.1*rush)-Pt.slope*forward;
        this.velocity[i*3+2]=fz*forward+fx*lateral;
        this.age[i]=0;
        this.span[i]=(metal?.23:dust?.39:.49)*(.57+.6*this.random());
        this.radius.setX(i,metal?.18+this.random()*.21:dust?1+this.random()*(1+rush):.12+this.random()*.48);
        this.col.setXYZW(i,metal?1:t.turbo?.68:.96,metal?.34+.56*this.random():.98,metal?.04:1,1);
      }
    }
    this.wasAir=t.air;
    this.x=x;this.y=y;this.z=z;
    let active=false;
    for(let i=0;i<Rn.count;i++){
      if(this.age[i]>=this.span[i])continue;
      this.age[i]+=dt;
      const k=i*3, v=this.velocity;
      const fog=this.radius.array[i]>=1;
      v[k+1]-=(fog?9:15)*dt;
      for(let j=k;j<k+3;j++)this.p.array[j]+=v[j]*dt;
      if(fog)this.radius.array[i]+=dt*2.7;
      const fade=Math.max(0,1-this.age[i]/this.span[i]);
      this.col.setW(i,fade*fade*(fog?.56:1));
      active=true;
    }
    this.mesh.visible=active;
    if(active)this.col.needsUpdate=this.p.needsUpdate=this.radius.needsUpdate=true;
  }
}

export function improveSnowContact(source){
  for(const [a,b,body] of [['class VH{','class sv{',VH],['class SH{','const mn=Hs.replayFrames',SH]]){
    const start=source.indexOf(a),end=source.indexOf(b,start);
    if(start<0||start!==source.lastIndexOf(a)||end<=start||end!==source.lastIndexOf(b))
      throw Error('Snow contact version mismatch '+a);
    source=source.slice(0,start)+body.toString()+source.slice(end);
  }
  const link='this.trail.draw(e),this.powder.update(e,l,h,r,s)';
  if(!source.includes(link)||source.indexOf(link)!==source.lastIndexOf(link))
    throw Error('Snow contact sample changed');
  return source.replace(link,'this.trail.draw(e,n),this.powder.update(e,l,h,r,s)');
}

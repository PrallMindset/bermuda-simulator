// One counter per visit. Entering with a full gauge is not a drink.
export function enter(g,index){
  if(g.inside===index)return;
  g.foxVisit=g.bars?.list[index]?.meta.id==='fox'?{full:g.alcohol.full,count:0}:null;
  if(index>=0)g.foxKick=null;
}
export function tick(g,dt){
  const visit=g.foxVisit;
  if(visit && g.doorT<0){
    const full=g.alcohol.full;
    if(full&&!visit.full&&visit.count<2){
      ++visit.count;
      if(visit.count===1)g.ui.toast('Fox · Pegel 1/2 · Beim nächsten Mal fliegst du raus!');
    }
    visit.full=full;
    if(visit.count===2&&!g.foxKick&&!g.busy&&!g.avatar.gone){
      const bar=g.bars.list[g.inside];
      g.foxKick={bar,time:0,waiting:true};
      g.ui.toast('Michi · Jetzt reicht’s!');
      g.input.holdA();
    }
  }
  const k=g.foxKick;
  if(!k)return false;
  if(g.avatar.gone){g.foxKick=null;return false}
  if(k.waiting){
    if(g.drinkLock>0||g.avatar.drinking)return true;
    k.waiting=false;
    const o=k.bar.outside,s=Math.sin(o.facing),c=Math.cos(o.facing);
    g.doorArrive={...o,x:o.x+2.35*s+2.75*c,z:o.z+2.35*c-2.75*s};
    g.startDoor(-1);
    return false;
  }
  // Let the normal door swap and fade finish. Keep the actors in their
  // starting poses while the exterior fades in.
  if(g.doorT>=0)return false;
  if(g.inside>=0){g.foxKick=null;return false}
  const prev=k.time;k.time+=dt;
  if(prev<2.5&&k.time>=2.5)g.sound.play('hit');
  if(prev<3.54&&k.time>=3.54)g.sound.play('land');
  if(k.time>=7.9){
    g.foxKick=null;g.cam.snap();g.input.holdA();
    g.ui.toast('Fox · Michi und der Vize haben dich rausgeworfen!');
  }
  return true;
}
const clamp=x=>Math.max(0,Math.min(x,1));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export function draw(g,T){
  const k=g.foxKick,t=k.time,bar=k.bar,door=bar.meta.door,y=bar.outside.y,a=bar.meta.facing;
  const hero=g.avatar.root,cam=g.cam.camera,pi=Math.PI;
  const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion(),Y=V(0,1,0);
  const local=(x,h,z)=>V(x,h,z).applyAxisAngle(Y,a);
  const pos=(x,h,z)=>local(x,h,z).add(V(door[0],y,door[1]));
  const restore=[],seen=new Set(),at=n=>n.getWorldPosition(V());
  function save(node){
    if(seen.has(node))return;
    seen.add(node);
    const p=node.position.clone(),q=node.quaternion.clone(),v=node.visible;
    restore.push(()=>{node.position.copy(p);node.quaternion.copy(q);node.visible=v;node.updateMatrixWorld(true)});
  }
  function spin(node,axis,r){
    if(!node||!r)return;
    save(node);
    node.quaternion.premultiply(Q().setFromAxisAngle(axis.clone().applyQuaternion(node.parent.getWorldQuaternion(Q()).invert()),r));
  }
  // Solve the elbow from the measured upper and lower arm lengths.
  function reach(upper,lower,hand,target,pole,w){
    if(!upper||!lower||!hand||!w)return;
    const start=at(upper),middle=at(lower),end=at(hand);
    const u=start.distanceTo(middle),v=middle.distanceTo(end);
    const dir=target.clone().sub(start),d=Math.max(.01,Math.min(u+v-.001,dir.length()));
    dir.normalize();
    const along=(u*u-v*v+d*d)/(2*d);
    const elbow=pole.addScaledVector(dir,-pole.dot(dir)).normalize().multiplyScalar(Math.sqrt(Math.max(0,u*u-along*along))).addScaledVector(dir,along).add(start);
    for(const [joint,next,goal] of [[upper,lower,elbow],[lower,hand,target]]){
      save(joint);
      const inv=joint.parent.getWorldQuaternion(Q()).invert(),pivot=at(joint);
      const vec=p=>p.sub(pivot).normalize().applyQuaternion(inv);
      joint.quaternion.premultiply(Q().slerp(Q().setFromUnitVectors(vec(at(next)),vec(goal.clone())),w));
    }
  }
  const ramp=(s,e)=>ease((t-s)/(e-s));
  const walk=ramp(0,1.42),dip=ramp(1.38,2.1)-ramp(2.1,2.52),lift=ramp(2.09,2.5);
  const flight=clamp((t-2.5)/1.04),land=ramp(3.54,4.14),rise=ramp(6.28,7.44),back=ramp(7.05,7.9);
  const sway=Math.sin(4*pi*walk),bob=.038*Math.abs(sway);
  const z=.42+walk*.88;
  const hz=z+.4-.22*dip+.18*lift+1.47*flight+.2*land;
  const hx=2.35*flight+.4*land;
  const bounce=Math.sin(pi*clamp((t-3.54)/.32));
  const h=1.15+bob-.44*dip+.28*lift-1.25*flight+5.25*flight*(1-flight)+.095*bounce;
  const curl=ramp(5.83,6.42)-rise,rest=1-rise,air=Math.sin(pi*flight);
  const tilt=.12+.1*sway-.17*dip+.37*air-.12*flight+.065*bounce;
  const joints=hero.getObjectByName('mixamorigHips')?'mixamorig':'';
  const bone=name=>hero.getObjectByName(joints+name);
  save(cam);save(hero);
  try{
    // Rotate around the pelvis, not the avatar's ground pivot.
    const yaw=a+pi/2;
    hero.rotation.set(0,yaw,0,'YXZ');
    const hip=bone('Hips'),pivot=hip?at(hip).sub(at(hero)):V(0,.94,0);
    hero.rotateX(-pi/2*rest+tilt+.77*curl);
    hero.rotateY(.25*air-.1*bounce);
    const center=pos(hx,h+(pivot.y-.18)*rise+.075*curl,hz);
    hero.position.copy(center).sub(hip?at(hip).sub(at(hero)):V(0,.94,0).applyQuaternion(hero.quaternion));
    const axis=local(0,0,-1),front=local(1,0,0);
    spin(bone('Spine'),axis,.18*rest+.24*curl-.17*land);
    for(const [name,sign] of [['Left',1],['Right',-1]]){
      const kick=.21+.13*Math.sin(10*t+sign)* (1-land);
      spin(bone(name+'UpLeg'),axis,-(kick+.16*sign*air)*(1-land)-1.33*curl-.08*rest);
      spin(bone(name+'Leg'),axis,(.45+.22*sign*air)*(1-land)+.12*rest+1.02*curl);
      spin(bone(name+'Arm'),axis,-.28*(1-land)+.13*land*rest-1.7*air-.82*curl);
      spin(bone(name+'Arm'),Y,sign*(.39*rest+.85*air+.57*land*rest));
      spin(bone(name+'ForeArm'),axis,-.68*(1-land)-.04*rest);
    }
    hero.rotateY(-pi/2*rise);
    if(t>=3.54&&t<7.44){
      let floor=0;
      for(const foot of ["LeftFoot","RightFoot","LeftToeBase","RightToeBase"]){
        const b=bone(foot);if(b)floor=Math.max(floor,y+(foot.endsWith("Foot")?.093:.042)-at(b).y);
      }
      hero.position.y+=floor;
    }
    const depart=ramp(3.18,4.85);
    for(const [actor,side] of [[bar.michi,-1],[bar.viceRig,1]]){
      if(!actor)continue;
      save(actor);
      const step=.46*Math.sin(walk*4*pi)+.31*Math.sin(depart*4*pi);
      const x=side*(.54+.61*depart);
      actor.position.copy(pos(x,bob-.195*dip,z+(.55-z)*depart));
      actor.rotation.set(0,a-side*.27*(1-depart)+.18*lift*(1-depart),0,'YXZ');
      const b=n=>actor.getObjectByName(n);
      spin(b('Spine'),local(1,0,0),.32*dip+.19*(lift-ramp(2.7,3.3)));
      for(const [part,sign] of [['Left',1],['Right',-1]]){
        spin(b(part+'UpLeg'),local(1,0,0),-.63*dip+step*sign);
        spin(b(part+'Leg'),local(1,0,0),1.25*dip+Math.max(0,-step*sign)*.68);
        const point=pos(side*.54+sign*.18+.13*lift,h-.11-side*.52*tilt,hz-.09);
        if(t>2.5)point.copy(pos(side*.54+sign*.18+.15,1.32+.34*ramp(2.5,2.73),1.89));
        reach(b(part+'Arm'),b(part+'ForeArm'),b(part+'Hand'),point,local(sign*.4,-1,-.28),1-ramp(2.72,3.35));
      }
    }
    const can=bar.michiIdle?.can;
    if(can&&t<3.36){save(can);can.visible=false}
    const wide=Math.max(1,1.5/cam.aspect);
    const follow=ramp(2.18,3.52),low=ramp(3.54,4.2),pull=ramp(5.71,7.05);
    const shake=.048*Math.sin(54*t)*(1-ramp(3.54,3.85))*(t>=3.54);
    const eye=pos(hx*.6+(.55+(t<3.54?-3.05:1.55)*follow)*wide,1.25+.32*walk+1.12*air-.85*low+.97*pull+shake,hz+(2.79+.25*follow-.86*low+.63*pull)*wide);
    const normal=cam.quaternion.clone();
    cam.position.lerp(eye,1-back);
    cam.lookAt(pos(hx*.93,1.24+1.02*air-.88*low+.66*pull,hz-.22));
    cam.quaternion.slerp(normal,back);
    g.renderer.render(g.scene,cam);
  }finally{for(const undo of restore.reverse())undo()}
}

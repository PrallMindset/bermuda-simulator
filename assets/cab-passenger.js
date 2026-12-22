// One shared clock, measured from the instant the wheels stop. Both ends of
// the network use car-local metres (+Z forward), including the closing sweep.
import {setDoor} from './cab-door.js?v=fd4ae4c4828e';
export const latch=2.57, depart=2.73, end=3.84;
const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
const ramp=(t,a,b)=>smooth((t-a)/(b-a));
export function angle(t){
 if(t<=.07||t>=latch+.075)return 0;
 const open=ramp(t,.07,.63),settle=ramp(t,.63,.81);
 const pull=clamp((t-2.02)/(latch-2.02));
 // A short detent at full extension. Momentum carries the last few degrees.
 return (1.24*open-.044*settle)*(1-pull*pull*(1.9-.9*pull))
   +.018*(ramp(t,latch,latch+.028)-ramp(t,latch+.028,latch+.075));
}
export function door(T,taxi,side,t,active=true){
 return setDoor(T,taxi,side,active?angle(t):0,active);
}

const skeletons=new WeakMap();
function skeleton(T,rig){
 if(skeletons.has(rig))return skeletons.get(rig);
 const bones={},rest=[];
 rig.model.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig/,'')]=o});
 for(const track of rig.actions.get('idle')?.getClip().tracks||[]){
  const [name,channel]=track.name.split('.');
  const node=bones[name.replace(/^mixamorig/,'')];
  if(node&&channel==='quaternion')rest.push([node,new T.Quaternion().fromArray(track.values).normalize()]);
 }
 const map={bones,rest};
 skeletons.set(rig,map);
 return map;
}

// Pose the existing rig for this render only. The animation mixer, props,
// network interpolation and collision capsule keep their own transforms.
export function pose(T,avatar,taxi,side,t,stop,undo){
 const root=avatar.root,rig=avatar.rigs?.get(avatar.current);
 if(!rig||!rig.hips||avatar.gone)return;
 const data=skeleton(T,rig),b=data.bones;
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),q=()=>new T.Quaternion();
 const at=node=>node.getWorldPosition(v());
 const s=(a,z)=>ramp(t,a,z),pulse=(a,m,z)=>s(a,m)-s(m,z);
 const car=taxi.group,ori=car.quaternion;
 const anchor=t<depart?car.position:stop;
 const local=(out,y,z)=>v(side*out,y,z).applyQuaternion(ori);
 const pt=(...args)=>local(...args).add(anchor);
 const up=v(0,1,0),saved=new Map(),hidden=[];
 const pos=root.position.clone(),rot=root.quaternion.clone(),visible=root.visible;
 const keep=o=>{if(o&&!saved.has(o))saved.set(o,o.quaternion.clone())};
 undo.push(()=>{
  root.position.copy(pos);root.quaternion.copy(rot);root.visible=visible;
  for(const [bone,rotation] of saved)bone.quaternion.copy(rotation);
  for(const prop of hidden)prop.visible=true;
 });
 root.visible=true;
 for(const o of [avatar.fx,avatar.nameTag,avatar.weapon,avatar.swani,avatar.beer,avatar.phone,
    rig.bottle,rig.glass,rig.ember,rig.cig,...(avatar.barProps?.values()||[]),...(avatar.heldModels?.values()||[])]){
  if(o?.isObject3D&&o.visible){hidden.push(o);o.visible=false}
 }
 for(const [o,idle] of data.rest){keep(o);o.quaternion.copy(idle)}
 function turn(node,axis,radians){
  if(!node||!radians)return;
  keep(node);
  const a=axis.clone().applyQuaternion(node.parent.getWorldQuaternion(q()).invert());
  node.quaternion.premultiply(q().setFromAxisAngle(a,radians));
 }
 function point(node,tip,direction,weight=1){
  if(!node||!tip||weight<=0)return;
  keep(node);
  const inv=node.parent.getWorldQuaternion(q()).invert();
  const from=at(tip).sub(at(node)).normalize().applyQuaternion(inv);
  const delta=q().setFromUnitVectors(from,direction.normalize().applyQuaternion(inv));
  node.quaternion.premultiply(q().slerp(delta,weight));
 }
 function reach(a,m,c,goal,pole,weight=1){
  if(!a||!m||!c||weight<=0)return;
  const start=at(a),mid=at(m),end=at(c);
  const u=start.distanceTo(mid),w=end.distanceTo(mid);
  const dir=goal.clone().sub(start),d=Math.max(Math.abs(u-w)+.001,Math.min(dir.length(),u+w-.001));
  dir.normalize();
  const along=(u*u-w*w+d*d)/(2*d);
  const joint=pole.addScaledVector(dir,-pole.dot(dir)).normalize()
    .multiplyScalar(Math.sqrt(Math.max(0,u*u-along*along))).addScaledVector(dir,along);
  point(a,m,joint,weight);
  point(m,c,goal.sub(at(m)),weight);
 }
 root.position.set(0,0,0);root.quaternion.identity();
 if(!data.fit){
  const hip=at(rig.hips).y;
  const feet={};
  for(const name of ['Left','Right']){
   const foot=b[name+'Foot'],toe=b[name+'ToeBase'];
   if(foot)feet[name]={height:at(foot).y,toe:toe&&at(toe).sub(at(foot)).normalize()};
  }
  // Allow for the crown, hats and the sloped roof above the rear seat.
  const seat=Math.min(.655,1.322-(avatar.modelHeight()-hip));
  data.fit={hip,feet,seat};
 }
 const {hip,feet,seat}=data.fit;
 const pivot=s(.19,1.03),slide=s(.44,1.16),rise=s(1.02,1.78),stride=s(1.49,2.01);
 const duck=pulse(.12,.88,1.72),glance=pulse(-.55,.18,.72);
 const closeLook=pulse(1.54,2.18,2.92),relax=s(2.58,3.36);
 const brake=pulse(-.46,.01,.34),breath=Math.sin(3*t)*.006*(1-rise);
 const x=.415+.378*slide+.527*rise+.41*stride-.08*relax;
 const z=-.93+.062*pivot-.32*s(.99,1.95)+.638*relax;
 const y=seat+(hip+.013-seat)*rise+(.7-seat)*s(.32,1.02)*(1-rise)-.04*pulse(1.56,1.84,2.08)
    -.045*pulse(2.81,3.04,3.3)+breath;
 const yaw=side*(Math.PI/2*pivot-.06*pulse(.2,.52,.9)-1.17*closeLook);
 const lean=.072*(1-rise)+.49*duck+.115*brake+.072*closeLook;
 root.quaternion.copy(ori);root.rotateY(yaw);
 const axis=(x,y,z)=>v(x,y,z).applyQuaternion(root.quaternion);
 const R=axis(1,0,0);
 const center=pt(x,y,z);
 root.position.add(center.clone().sub(at(rig.hips)));
 turn(b.Spine02||b.Spine,R,lean);
 turn(b.Spine01,R,.24*duck);
 turn(b.Spine,up,side*(.21*glance-.16*closeLook));
 turn(b.Head,R,-.06+.21*duck+.075*brake+breath*3);
 turn(b.Head,up,side*(.2+.08*Math.sin(2*t)+.47*glance-.29*closeLook)*(1-relax));

 for(const [name,sign] of [['Left',1],['Right',-1]]){
  const outer=sign===side,which=outer?1:-1;
  const thigh=b[name+'UpLeg'],knee=b[name+'Leg'],foot=b[name+'Foot'],toe=b[name+'ToeBase'];
  const shoe=feet[name];
  if(shoe){
   // Swing each leg over the sill independently. The leading foot supports
   // the rise, the second plants behind the outer corner of the open door.
   const swing=outer?s(.32,.96):s(.72,1.4);
   const clear=outer?s(.62,1.13):s(1.06,1.58);
   const take=outer?s(1.47,1.97):s(1.84,2.17);
   const walk=outer?s(2.88,3.38):s(2.56,3.08);
   const lift=outer?pulse(1.47,1.7,1.96):pulse(1.84,2,2.17);
   const last=outer?pulse(2.88,3.14,3.38):pulse(2.56,2.83,3.08);
   const footX=.415+which*.14;
   const goal=pt(footX,shoe.height+.36,-.426)
     .lerp(pt(outer?1.175:1.425,shoe.height+.36,outer?-1.018:-.878),swing);
   goal.y+=.072*Math.sin(Math.PI*swing)-.35*clear;
   if(rig.ape)goal.y+=.08*clear;
   goal.lerp(pt(outer?1.87:1.56,shoe.height+.01,outer?-1.336:-1.035),take);
   goal.lerp(pt(1.7,shoe.height+.01,-.55-which*.145),walk);
   goal.y+=.09*lift+.085*last+(rig.ape?.08*take:0);
   const footYaw=side*(Math.PI*.5*swing-.6*closeLook);
   const pole=local(0,.12+1.25*(1-rise),1).applyAxisAngle(up,footYaw).addScaledVector(R,sign*.15);
   const weight=1-s(3.21,3.6);
   reach(thigh,knee,foot,goal,pole,weight);
   if(shoe.toe)point(foot,toe,shoe.toe.clone().applyAxisAngle(up,footYaw).applyQuaternion(ori),weight);
  }
  const arm=b[name+'Arm'],elbow=b[name+'ForeArm'],hand=b[name+'Hand'];
  const lap=center.clone().add(axis(sign*.146,.225*(1-rise),.25));
  const armDown=center.clone().add(axis(sign*.25,-.125,.09));
  const handGoal=lap.lerp(armDown,s(.68,1.52));
  const a=angle(t);
  const fingers=axis(-sign*.32,-.24,1).lerp(axis(sign*.08,-1,.16),s(.58,1.49));

  if(outer){
   const push=pulse(-.31,.12,.78);
   const pull=pt(.865+.58*Math.sin(a)-.31*Math.cos(a),.84,-.19-.58*Math.cos(a)-.31*Math.sin(a));
   handGoal.lerp(pull,Math.min(1,push*1.35));
   fingers.lerp(local(Math.cos(a),.1,Math.sin(a)),push);
   handGoal.lerp(pt(.84,.715,-1.099),pulse(.46,.93,1.56));
  }else{
   handGoal.lerp(pt(.61,.72,-.675),pulse(.31,.77,1.31));
   const shut=pulse(1.53,2.22,2.68);
   const rim=pt(.865+.86*Math.sin(a)+.03*Math.cos(a),Math.min(1.295,hip+.40),-.29-.86*Math.cos(a)+.03*Math.sin(a));
   handGoal.lerp(rim,Math.min(1,1.42*shut));
   fingers.lerp(local(-.5,.36,1),Math.min(1,1.42*shut));
  }
  reach(arm,elbow,hand,handGoal,axis(sign*.48,-1,-.58),1-s(2.45,3.35));
  // Align the palm, not the wrist, with the pull or the window frame.
  const grip=(sign===1?rig.leftGrip:rig.grip)?.bar?.[2];
  if(hand&&grip){
   keep(hand);
   const inv=hand.parent.getWorldQuaternion(q()).invert();
   const from=hand.localToWorld(grip.clone()).sub(at(hand)).normalize().applyQuaternion(inv);
   const delta=q().setFromUnitVectors(from,fingers.normalize().applyQuaternion(inv));
   hand.quaternion.premultiply(q().slerp(delta,1-s(2.45,3.2)));
  }
 }
 // Match the exact neutral animation when control returns to the player.
 const blend=s(3.29,end);
 if(blend)for(const [bone,rotation] of saved)bone.quaternion.slerp(rotation,blend);
}

// An optional state beside the six original taxi fields keeps older clients
// compatible. Encode elapsed milliseconds instead of sending bone matrices.
export function state(g){
 const k=g.cabTrip;
 return k?[k.side,Math.round(k.elapsed*1000)]:undefined;
}
export function decode(x){
 if(!Array.isArray(x)||x.length!==2||(x[0]!==1&&x[0]!==-1)||
    !Number.isInteger(x[1])||x[1]<-5800||x[1]>3900)return;
 return {side:x[0],t:x[1]/1000};
}
export function release(T,taxi){
 if(taxi?.passengerSide){
  door(T,taxi,taxi.passengerSide,0,false);
  taxi.passengerSide=0;
 }
}
export function peers(g,T,dt){
 if(!g.remoteTaxis?.size)return;
 const undo=g.cabUndo??=[];
 for(const [id,taxi] of g.remoteTaxis){
  const peer=g.duel.remotes.get(id);
  if(!peer?.loaded||!peer.visible||!peer.cab||!taxi.group.visible){
   release(T,taxi);
   continue;
  }
  const k=peer.cab,side=taxi.passengerSide=k.side;
  const t=k.t+Math.min(k.extrapolate||0,.085);
  k.extrapolate=(k.extrapolate||0)+dt;
  door(T,taxi,side,t);
  const target=peer.target;
  const stop=new T.Vector3(-side*1.65,0,.55).applyQuaternion(taxi.group.quaternion);
  stop.x+=target.x;stop.z+=target.z;
  pose(T,peer.foe,taxi,side,t,stop,undo);
 }
}
export function restore(g){
 const undo=g.cabUndo;
 if(!undo?.length)return;
 for(const fn of undo)fn();
 undo.length=0;
}

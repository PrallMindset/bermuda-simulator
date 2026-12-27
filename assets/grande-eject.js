// Bravo Grande uses real street coordinates and two walk-through entrances.
// Stage +Z points out through the west door, stage +X along the pavement.
const doorX=1607,doorZ=1591.425,floor=.136,landing=2.41,pi=Math.PI;
const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
const cue={throw:1.96,land:2.86,kick:4.4,close:7.84,end:8.45};
export const doorOpen=t=>smooth((cue.close-t)/.55);

// The two regulars keep their own rigs. Never take control of a co-op player
// or create a second copy of the character the player is using.
function cast(g){
 const list=[g.grandeRegular,...(g.grandeParty?.list.map(m=>m.actor)||[])];
 const available=id=>list.find(a=>a?.model===id&&a.group.visible&&a.ready&&a.avatar.current===id&&
  !a.knock.active&&!a.avatar.gone&&g.avatar.current!==id&&!g.gifts?.some(k=>k.receiver===a.avatar.root));
 const first=available('marlon'),second=available('rene');
 const cover=['bernie','josip','thorsten','beck','pippo','max','jona'].map(available).filter(Boolean);
 return [first||cover.shift(),second||cover.shift()].filter(Boolean);
}
function outside(g){
 const centro=g.grandeKick.centro;
 g.player.teleport(centro?1623.5:doorX-landing,.13,centro?1609.35-landing:doorZ,true);
 g.player.facing=centro?0:pi/2;g.player.state='idle';g.player.speed=0;
 g.cam.yaw=centro?pi:-pi/2;g.cam.pitch=.18;g.cam.snap();
}
export function tick(g,dt,inside){
  // René alone is exempt from all alcohol-related bar expulsions.
  if(g.avatar.current==='rene'){g.grandeKick=null;return false}
 let k=g.grandeKick;
 if(!k){
  if(!inside||!g.alcohol.full||g.busy||g.duel.fighter.busy||g.avatar.gone||
     g.duel.fighter.dead||g.avatar.knock?.active||g.ponyRide||g.ponyPhase)return false;
  k=g.grandeKick={centro:g.player.pos.z>1600,time:-.24,ready:false,wait:0,fade:0};
  g.input.holdA();
  g.ui.toast('Feierabend! Ab vor die Tür!');
 }
 if(g.mode!=='playing')return true;
 if(g.avatar.gone||g.duel.fighter.dead||g.avatar.knock?.active||g.cabTrip||(!inside&&!k.ready)){
  g.grandeKick=null;return false;
 }
 if(!k.ready){
  // A Grande order takes effect halfway through a sip. Finish the handoff first.
  if(g.serving||g.drinkLock>0||g.avatar.drinking)return true;
  if(!k.actors){
   const actors=cast(g);
   if(actors.length<2){
    if((k.wait+=dt)<3)return true;
    // Do not trap a player if both GLBs failed to load.
    outside(g);g.grandeKick=null;g.input.holdA();return true;
   }
   k.actors=actors;
  }
 }
 const prev=k.time;
 k.time+=dt;
 k.fade=1-smooth(Math.abs(k.time)/.24);
 if(!k.ready&&k.time>=0){
  outside(g);k.ready=true;
  g.sound.play('door');
 }
 for(const [at,sample,volume] of [[cue.throw,'hit',.65],[cue.land,'land',1],[cue.kick,'hit',1],[cue.close,'door',.65]]){
  if(prev<at&&k.time>=at)g.sound.play(sample,volume);
 }
 if(k.time>=cue.end){
  g.grandeKick=null;g.input.holdA();
 }
 return true;
}

// Take only the active character's idle tracks. A seated guest has bent
// legs and the bartender normally has a bottle pose layered over these.
function skeleton(avatar,T){
 const rig=avatar.rigs.get(avatar.current),bones={},idle=[];
 rig.model.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig/,'')]=o});
 for(const track of rig.actions.get('idle')?.getClip().tracks||[]){
  const [name,channel]=track.name.split('.');
  const node=bones[name.replace(/^mixamorig/,'')];
  if(node&&channel==='quaternion')idle.push([node,new T.Quaternion().fromArray(track.values).normalize()]);
 }
 return {bones,idle,rig};
}
export function draw(g,T){
 const k=g.grandeKick,t=k.time,cam=g.cam.camera;
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),q=()=>new T.Quaternion();
 const pt=(x,y,z)=>k.centro?v(1623.5-x,floor+y,1609.35-z):v(doorX-z,floor+y,doorZ+x);
 const up=v(0,1,0),at=o=>o.getWorldPosition(v());
 const ramp=(a,b)=>smooth((t-a)/(b-a)),wave=(a,b,c)=>ramp(a,b)-ramp(b,c);
 const undo=[],saved=new Set();
 function keep(o){
  if(!o||saved.has(o))return;
  saved.add(o);
  const position=o.position.clone(),rotation=o.quaternion.clone(),visible=o.visible;
  undo.push(()=>{o.position.copy(position);o.quaternion.copy(rotation);o.visible=visible});
 }
 function hide(o){if(o?.visible&&o.isObject3D){keep(o);o.visible=false}}
 function rotate(o,axis,angle){
  if(!o||Math.abs(angle)<.00001)return;
  keep(o);
  const local=axis.clone().applyQuaternion(o.parent.getWorldQuaternion(q()).invert());
  o.quaternion.premultiply(q().setFromAxisAngle(local,angle));
 }
 // Solve a two-link chain from the character's measured bone lengths. The
 // pole fixes the bend direction while hands stay on the moving upper arms.
 function reach(a,b,c,goal,pole,weight=1){
  if(!a||!b||!c||weight<=0)return;
  const start=at(a),mid=at(b),end=at(c);
  const u=start.distanceTo(mid),w=end.distanceTo(mid);
  const dir=goal.clone().sub(start),d=Math.max(Math.abs(u-w)+.001,Math.min(dir.length(),u+w-.001));
  dir.normalize();
  const along=(u*u-w*w+d*d)/(2*d);
  const elbow=pole.addScaledVector(dir,-pole.dot(dir)).normalize().multiplyScalar(Math.sqrt(Math.max(0,u*u-along*along))).addScaledVector(dir,along).add(start);
  for(const [joint,next,target] of [[a,b,elbow],[b,c,goal]]){
   keep(joint);
   const p=at(joint),inv=joint.parent.getWorldQuaternion(q()).invert();
   const unit=x=>x.sub(p).normalize().applyQuaternion(inv);
   const delta=q().setFromUnitVectors(unit(at(next)),unit(target.clone()));
   joint.quaternion.premultiply(q().slerp(delta,weight));
  }
 }
 const cast=[g.avatar,...k.actors.map(o=>o.avatar)];
 if(!k.rigs||cast.some((a,i)=>a.rigs.get(a.current)!==k.rigs[i].rig)){
  k.rigs=cast.map(a=>skeleton(a,T));
 }
 const sides=[['Left',1],['Right',-1]];
 const walk=ramp(0,1.24),dip=wave(1.13,1.61,1.96),push=ramp(1.61,1.96);
 const air=clamp((t-cue.throw)/(cue.land-cue.throw)),float=Math.sin(pi*air);
 const drop=ramp(2.86,3.39),bounce=wave(2.86,2.99,3.24);
 const hit=wave(4.4,4.52,5.21),flinch=wave(4.4,4.49,4.81);
 const stand=ramp(6.11,7.53),rest=1-stand,windup=wave(5.58,6.41,7.41);
 const back=ramp(7.46,cue.end);
 function stage(a,index,x,y,z,yaw,pitch,roll){
  const root=a.root,{bones:b,idle,rig}=k.rigs[index];
  keep(root);root.visible=true;
  hide(a.nameTag);hide(a.fx);hide(a.weapon);hide(a.swani);hide(a.beer);
  for(const obj of [rig.bottle,rig.glass,rig.cig,rig.ember,...(a.barProps?.values()||[]),...(a.heldModels?.values()||[])])hide(obj);
  const base=root.position.clone(),rot=root.quaternion.clone();
  for(const [o,idleQ] of idle){keep(o);o.quaternion.copy(idleQ)}
  root.position.copy(pt(x,0,z));root.rotation.set(0,yaw-(k.centro?pi:pi/2),0,'YXZ');
  const hip=b.Hips||rig.hips,origin=at(hip).y-floor;
  const footY={},toeDir={};
  for(const [part] of sides){
   const ankle=at(b[part+'Foot']),toe=b[part+'ToeBase'];
   footY[part]=ankle.y-floor;
   if(toe)toeDir[part]=at(toe).sub(ankle).normalize();
  }
  root.rotateX(pitch);root.rotateZ(roll);
  const center=pt(x,y(origin),z);
  root.position.add(center.clone().sub(at(hip)));
  const axis=(x,y,z)=>v(x,y,z).applyQuaternion(root.quaternion);
  const point=(x,y,z)=>axis(x,y,z).add(center);
  return {root,base,rot,b,center,axis,point,footY,toeDir};
 }
 function sole(foot,toe,to,weight=1){
  if(!toe||!to)return;
  const from=at(toe).sub(at(foot)).normalize();
  const inv=foot.parent.getWorldQuaternion(q()).invert();keep(foot);
  foot.quaternion.premultiply(q().slerp(q().setFromUnitVectors(from.applyQuaternion(inv),to.applyQuaternion(inv)),weight));
 }
 // From an unsteady half-step to a rotating throw. The pivot stays at the
 // pelvis through the ballistic arc, the shoulder bounce and the sit-up.
 function passenger(){
  const stride=Math.sin(4*pi*walk),bob=.035*Math.abs(stride);
  const x=.055*stride-.11*float+.11*flinch;
  const z=.52+.73*walk-.13*dip+.24*push+.76*air+.1*drop+.075*hit+.06*windup+.06*stand;
  const tilt=.17+.08*stride-.12*dip-.33*push-1.39*ramp(1.96,2.84);
  const height=h=>(h-.09+bob-.25*dip+.28*push)*(1-air)+.174*air+3.46*air*(1-air)+
    .078*bounce+.038*hit+.075*windup+(h-.174)*stand+
    .053*wave(2.61,2.86,3.28)+.134*wave(5.71,6.2,6.57);
  const a=stage(cast[0],0,x,height,z,-pi/2*(ramp(1.88,2.79)+ramp(6.37,7.4)),
   tilt*rest+.39*windup+.095*bounce+.11*flinch,.07*stride+.21*float-.21*hit);
  const {axis,b,point}=a,R=axis(1,0,0),F=axis(0,0,1);
  const breath=.035*drop*rest*Math.sin(5.5*t);
  rotate(b.Spine02||b.Spine,R,.08*(1-drop)+.31*hit+.66*windup+breath);
  rotate(b.Spine01,R,.17*hit+.31*windup);
  rotate(b.Head,R,.22*(1-drop)+.21*flinch+.32*windup-.08*bounce);
  const holds=[];
  for(const [side,s] of sides){
   const limb=b[side+'Arm'],elbow=b[side+'ForeArm'],hand=b[side+'Hand'];
   const thigh=b[side+'UpLeg'],knee=b[side+'Leg'],foot=b[side+'Foot'];
   const kick=.23+.14*s*stride+.37*dip;
   const curl=.27*hit+(.79+.22*s)*windup;
   rotate(thigh,R,-kick*(1-drop)-(.48+s*.28)*float-.08*rest-curl);
   rotate(thigh,F,s*(.064*rest+.13*float));
   rotate(knee,R,(.58+.21*s*stride+.42*dip)*(1-drop)+.2*float+.14*rest+1.31*curl);
   rotate(foot,R,.14*float-.12*windup);
   // Bend the knees rather than letting the shoes sink through the paving
   // during the dip. Draw the heels in under the hips before standing up.
   const plant=1-ramp(1.71,1.98)+ramp(5.93,6.38);
   if(plant){
    const goal=at(foot);
    const tuck=wave(6.08,6.76,7.53);
    goal.lerp(a.point(.17*s,0,.175+s*.10),tuck);
    goal.y=Math.max(at(foot).y,floor+a.footY[side]);
    reach(thigh,knee,foot,goal,axis(s*.15,0,1),plant);
    sole(foot,b[side+'ToeBase'],a.toeDir[side],plant);
   }
   const hold=1-ramp(1.96,2.36);
   rotate(limb,R,-.44*hold-(.76+s*.28)*float+.09*drop*rest-.79*hit);
   rotate(limb,F,s*(.93*hold+1.27*float+.49*rest*drop+.39*flinch));
   rotate(elbow,R,-.27*hold-.31*float-.09*rest-.86*hit);
   reach(limb,elbow,hand,point(s*.56,.19,.19),axis(s*.6,-1,.1),hold);
   const brace=wave(5.79,6.4,7.14);
   if(brace)reach(limb,elbow,hand,pt(x+.205,.155,z+s*.34),axis(s*.55,-1,-1),brace);
   holds.push(at(limb).lerp(at(elbow),.64));
  }
  // Release the last procedural offsets into the actual game's idle pose.
  if(back){
   a.root.position.lerp(a.base,back);a.root.quaternion.slerp(a.rot,back);
   for(const [bone] of k.rigs[0].idle)bone.quaternion.slerp(k.exitPose.get(bone),back);
  }
  return holds;
 }
 function escort(index,s,contact){
  const actor=k.actors[index-1],a=actor.avatar;
  keep(actor.group);actor.group.visible=true;
  const offset=s>0?.11:0;
  const advance=ramp(2.62+offset,3.8+offset);
  const coil=wave(3.82+offset,4.19,4.4);
  const strike=wave(4.19,4.4,4.86);
  const recover=wave(4.4,4.83,5.2);
  const turn=ramp(5.04+offset*3,5.86+offset*3);
  const retreat=ramp(5.55+offset*4,7.48+offset*4);
  const through=ramp(6.91+offset*4,8.15+offset*2);
  const drive=wave(1.63,2.13,2.68),hold=1-ramp(1.96,2.21);
  const step=Math.sin(4*pi*walk+s*.07)+Math.sin(4*pi*advance)+Math.sin(8*pi*retreat+4*pi*through);
  const x=s*(.39+.19*walk+.035*dip+.062*advance+.087*strike-.39*ramp(5.79+offset*4,6.58+offset*4));
  const z=.31+.55*walk-.09*dip+.24*push+.11*drive+.64*advance-2.85*retreat-1.42*through;
  const yaw=-s*(.22+.16*advance+(pi-.38)*turn);
  const pitch=.115+.32*dip+.30*drive+.14*advance-.37*coil+.04*strike-.25*turn;
  const body=stage(a,index,x,h=>h-.043+.029*Math.abs(step)-.177*dip-.043*drive-.045*strike-.034*coil,
   z,yaw,pitch,-s*(.11*coil+.18*strike));
  const {b,axis,point,footY}=body,R=axis(1,0,0),F=axis(0,0,1);
  rotate(b.Head,R,-.10+.35*advance-.31*turn);
  rotate(b.Head,up,-s*(.19+.23*advance)*(1-turn));
  for(const [side,d] of sides){
   const inner=d===-s;
   const thigh=b[side+'UpLeg'],knee=b[side+'Leg'],foot=b[side+'Foot'];
   const toe=b[side+'ToeBase'],swing=d*step,forward=.156*swing+.055*d;
   const footGoal=pt(x+d*.182*Math.cos(yaw)+forward*Math.sin(yaw),
    footY[side]+Math.max(0,.093*swing),z-d*.182*Math.sin(yaw)+forward*Math.cos(yaw));
   const toeAxis=body.toeDir[side];
   if(inner){
    // Load the knee, extend into the side of the grounded player and plant
    // the foot again. Both insteps make contact on the same beat.
    const charge=pt(s*.39,footY[side]+.38,1.67);
    const target=pt(s*.29,footY[side]+.125,2.18);
    footGoal.lerp(charge,coil).lerp(target,strike).lerp(pt(s*.44,footY[side]+.065,1.84),recover);
    toeAxis?.applyAxisAngle(R,.29*coil+.14*strike);
   }
   reach(thigh,knee,foot,footGoal,axis(d*.11,.05,1));
   sole(foot,toe,toeAxis);
   const arm=b[side+'Arm'],fore=b[side+'ForeArm'],hand=b[side+'Hand'];
   rotate(arm,R,.37*swing-.54*drive+(inner?.52:-.56)*strike+.23*coil);
   rotate(arm,F,d*(.15+.46*drive+(inner?.09:.47)*strike+.27*coil));
   rotate(fore,R,-.36-.34*dip-.26*drive-.61*coil-(inner?.47:.29)*strike);
   if(inner){
    const goal=contact.clone();
    goal.lerp(point(-s*.22,.43,.48),ramp(1.96,2.16));
    reach(arm,fore,hand,goal,axis(-s*.35,-1,-.28),hold);
   }
  }
  if(through>=1)actor.group.visible=false;
 }
 // Start tight at the door, follow the throw and cut down to pavement
 // height on the rebound. Blend back into the real follow camera.
 function camera(){
  keep(cam);
  const normal=cam.quaternion.clone(),base=cam.position.clone();
  const wide=Math.max(1,1.58/cam.aspect),pull=ramp(1.46,2.89),low=ramp(2.32,2.85);
  const shake=(a,length)=>t>=a?Math.sin(78*(t-a))*Math.exp(-(t-a)*length):0;
  const jolt=shake(cue.land,12)+shake(cue.kick,16);
  let eye,look;
  if(t<3.36){
   eye=pt((.44-.86*walk-1.42*pull)*wide,1.2+.22*walk+.62*float-.49*low,1.06+(1.97+.54*walk+.77*pull)*wide);
   look=pt(0,1.04-.18*dip+.34*push+.49*float-.85*low-.195*wave(1.72,2.22,2.62),.46+.48*walk+1.05*pull);
  }else{
   const sweep=ramp(3.36,5.43),up=ramp(5.43,7.48);
   eye=pt((1.12-.79*sweep-.58*up)*wide,.61+.21*sweep+.89*up+1.06*wave(3.53,4.36,5.51),2.02+(2.18+.46*sweep+.24*up)*wide);
   look=pt(.05,.81-.10*strikeFocus()+.42*up,1.95+.37*up);
  }
  function strikeFocus(){return wave(4.05,4.4,5.13)}
  eye.y+=.059*jolt;
  cam.position.copy(eye).lerp(base,back);cam.lookAt(look);
  cam.rotateZ(.035*float+.018*jolt-.017*hit);
  cam.quaternion.slerp(normal,back);
 }
 try{
  if(back)k.exitPose=new Map(k.rigs[0].idle.map(([o])=>[o,o.quaternion.clone()]));
  hide(g.grandeParty?.caption);
  const contacts=passenger();
  escort(1,-1,contacts[1]);escort(2,1,contacts[0]);
  camera();
  g.renderer.render(g.scene,cam);
 }finally{
  for(const reset of undo.reverse())reset();
  for(const a of cast)a.root.updateMatrixWorld(true);
  cam.updateMatrixWorld(true);
 }
}

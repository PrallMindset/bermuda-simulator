// Exercise the shipped skate skeleton without a GPU or a model download.
// Measure physical joint angles and gaze in both regular and fakie stances.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const game=readFileSync(new URL('../assets/bermuda-game.js', import.meta.url),'utf8');
function section(first,next){
  const i=game.indexOf(first),j=game.indexOf(next,i);
  assert(i>=0&&j>i,first);
  return game.slice(i,j);
}
const src=section('const BermudaMotion','import{z as Yi}')+section('const qt={','const Ew=new jt;')+
  section('const op=()=>','const S5=["idle"')+
  'const Xs=new S,Ts=new S,Tn=new S,$i=new S,Af=new S,p1=new S,Po=new S,Si=new S,I5=new S,Rs=new ct,ja=new ct,Ur=new ct;'+
  'const solver={'+section('swing(t,e,s){const n=Rs','applyCarry(t,e,s,i,n)')+','+
  section('armIk(t,e,s,i,n=Va.elbow){','selectClip(t,dt){')+'};'+
  'return {Pose:op,Rig:BW,Motion:BermudaMotion,Group:ot,Vector:S,Quat:ct,solver,deck:$t.deckY,lean:$t.posture.lean}';
const {Pose,Rig,Motion,Group,Vector,Quat,solver,deck,lean}=Function('window','document','navigator','Yi',src)({},{},{},{});
const solve=(goal,q,chain,pole)=>solver.armIk(null,goal,q,chain,pole);
const pos=b=>b.getWorldPosition(new Vector());
function angle([a,b,c]) {
  return pos(b).sub(pos(a)).angleTo(pos(c).sub(pos(b)))*180/Math.PI;
}
function bone(parent,name,x,y,z=0){
  const node=new Group();
  node.name=name;node.position.set(x,y,z);
  parent.add(node);
  return node;
}
function exercise(reverse,rate,height) {
  const root=new Group(),body=bone(root,'body',0,0);
  const hip=bone(body,'Hips',0,.97);
  const chest=bone(bone(bone(hip,'Spine',0,.12),'Spine01',0,.16),'Spine02',0,.16);
  const head=bone(bone(chest,'neck',0,.11),'Head',0,.13);
  body.scale.setScalar(height/1.8);
  for(const s of [-1,1]){
    const side=s>0?'Left':'Right';
    const arm=bone(chest,side+'Arm',s*.175,.04);
    bone(bone(arm,side+'ForeArm',s*.3,0),side+'Hand',s*.28,0);
    const thigh=bone(hip,side+'UpLeg',s*.095,0);
    bone(bone(thigh,side+'Leg',0,-.441,.012),side+'Foot',0,-.44,-.012);
  }
  const rig=new Rig(body),pose=Object.assign(Pose(),{on:true,fakie:reverse});
  const dt=1/rate,dir=reverse?-1:1;
  function tick(speed){
    Motion.skatePose(pose,dt,speed,false,0,0,0,{});
    root.position.set(0,deck,0);
    root.rotation.set(0,-dir*Math.PI/2,0,'YXZ');
    rig.apply(root,pose,dt,solve,true);
    root.updateMatrixWorld(true);
  }
  const gaze=()=>new Vector(0,0,1).applyQuaternion(head.getWorldQuaternion(new Quat()));
  for(let i=0;i<rate;i++)tick(0);
  const idle=pos(hip).y;
  for(let i=0;i<rate;i++)tick(11);
  const ride=pos(hip).y;
  assert(idle-ride>.04&&idle-ride<.105,'flex into cruising speed');
  assert(gaze().z>.92&&gaze().y<-.08,'look along the road');
  for(const leg of rig.bones.legs){
    assert(angle(leg)>43&&angle(leg)<82,'leave room to compress');
    assert(Math.abs(pos(leg[2]).y-rig.ankle-deck)<.003,'plant both shoes');
  }
  for(const arm of rig.bones.arms)assert(angle(arm)>22&&angle(arm)<75,'relaxed elbows');
  for(const turn of [-1,1]){
    for(let i=0;i<rate;i++){
      pose.lean=dir*turn*lean;
      tick(11);
    }
    assert(gaze().z>.84&&Math.abs(gaze().y)<.34,'keep the road in view through turns');
    assert(Math.abs(pos(head).x)<height*.27,'limit the weight shift on a full turn');
    assert(pos(chest).z>pos(hip).z,'counterbalance from the hips');
  }
  pose.lean=0;pose.crouch=1;
  for(let i=0;i<rate*.6;i++)tick(11);
  assert(ride-pos(hip).y>.185,'reserve compression for the pop');
  pose.crouch=0;pose.air=1;pose.rise=.1;pose.flip=1;pose.trick=.42;
  for(let i=0;i<rate*.32;i++)tick(11);
  assert(gaze().y<-.48&&gaze().z>.5,'check the deck during a flip');
}
for(const height of [1.6,1.8,1.9])for(const rate of [30,60,144])for(const reverse of [0,1])exercise(reverse,rate,height);
console.log('Cruising, weight shift, elbows, stance and gaze passed at three heights and rates');

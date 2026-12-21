// Run from the repository with Node 24 after building. Exercise the same
// board, pose channels and two-bone solver as a local or remote rider.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const code = readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(first,next) {
  const i=code.indexOf(first), j=code.indexOf(next,i);
  assert(i>=0 && j>i,first);
  return code.slice(i,j);
}
const src=part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+
  part('const op=()=>','const S5=["idle"')+part('const yr={','function Cj(')+
  part('const ga=op(),l6=','class wu{');
const {Pose,Rig,Motion,Group,Vector,Solver,Trick,Flip,board,deck,grips,types}=Function(
  'window','document','navigator','Yi',src+
  'const Xs=new S,Ts=new S,Tn=new S,$i=new S,Af=new S,p1=new S,Po=new S,Si=new S,I5=new S,Rs=new ct,ja=new ct,Ur=new ct;'+
  'const solver={'+part('swing(t,e,s){const n=Rs','applyCarry(t,e,s,i,n)')+','+
  part('armIk(t,e,s,i,n=Va.elbow){','selectClip(t,dt){')+'};'+
  'return {Pose:op,Rig:BW,Motion:BermudaMotion,Group:ot,Vector:S,Solver:solver,Trick:lA,Flip:SkateTrickMotion,'+
  'board:v5,deck:$t.deckY,grips:M5,types:h6}')({},{},{},{});

// Stand-in rest skeleton at three scales. It has no model or network dependency.
function setup(height,reverse) {
  const root=new Group(), skate=new Group(), pose=Object.assign(Pose(),{on:true,fakie:reverse});
  const trick=new Trick();
  function bone(parent,name,x,y,z=0) {
    const node=new Group();
    node.name=name;
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  }
  const body=bone(root,'body',0,0), hips=bone(body,'Hips',0,.97);
  body.scale.setScalar(height/1.8);
  const mid=bone(bone(hips,'Spine',0,.12),'Spine01',0,.16);
  const chest=bone(mid,'Spine02',0,.16);
  bone(bone(chest,'neck',0,.11),'Head',0,.13);
  for (const sign of [-1,1]) {
    const name=sign>0?'Left':'Right';
    const thigh=bone(hips,name+'UpLeg',sign*.095,0);
    bone(bone(thigh,name+'Leg',0,-.441,.012),name+'Foot',0,-.44,-.012);
    const arm=bone(chest,name+'Arm',sign*.175,.04);
    bone(bone(arm,name+'ForeArm',sign*.3,0),name+'Hand',sign*.28,0);
  }
  const rig=new Rig(body);
  const solve=(target,orientation,chain,pole)=>Solver.armIk(null,target,orientation,chain,pole);
  const at=node=>node.getWorldPosition(new Vector());
  function draw(dt,rider={},impact=0) {
    const yaw=rider.facing||0, z=rider.pos?.z||0;
    Motion.skatePose(pose,dt,8,false,0,impact,0,rider);
    board(skate,pose,trick,0,0,z,yaw);
    root.position.set(0,deck,z);
    root.rotation.set(0,yaw-Math.PI/2+pose.fakie*Math.PI,0,'YXZ');
    rig.apply(root,pose,dt,solve,true);
    root.updateMatrixWorld(true);
    for(const node of rig.bones.all) assert(node.matrixWorld.elements.every(Number.isFinite),node.name);
  }
  function shoe(index) { return at(rig.bones.legs[index][2]); }
  function contact() {
    for(let i=0;i<2;i++) assert(Math.abs(skate.worldToLocal(shoe(i)).y-deck-rig.ankle)<.003,'sole on grip tape');
  }
  return {draw,pose,rig,shoe,contact,at,trick,skate};
}

let plants=0,catches=0,holds=0;
for(const height of [1.6,1.8,1.9]) for(const reverse of [0,1]) {
  for(const fps of [15,30,60,90,120,144]) {
    const dt=1/fps;
    for(const cancel of [false,true]) {
      const {draw,pose,rig,shoe,contact}=setup(height,reverse);
      let plant;
      const rider={pushPlant:.27,pushRelease:.46,pushDuration:.51,
        pushStartSpeed:7,kick:0,facing:0,prev:{x:0,z:0},pos:{x:0,z:0}};
      for(let f=0;f<=fps*.8;f++) {
        const t=f*dt;
        rider.pushT=Math.max(0,cancel&&t>.201?0:rider.pushDuration-t);
        rider.pos.z=7*t;
        pose.push=Motion.pushPhase(pose,rider,1);
        draw(dt,rider);
        if(pose.planted) {
          const foot=shoe(1-reverse);
          assert(Math.abs(foot.y-rig.ankle)<.003,'shoe touches street');
          if(plant)assert(foot.distanceTo(plant)<.003,'no skid during contact');
          else plant=foot;
          plants++;
        }
      }
      assert.equal(pose.step.mix,0);
      contact();
    }
    for(let grab=1;grab<=5;grab++) {
      const {draw,pose,rig,at,skate,contact}=setup(height,reverse);
      pose.air=1;
      pose.grab=grab;
      for(let f=0;f<=fps*.53;f++) {
        pose.rise=1-2*f*dt;
        draw(dt,{airAge:f*dt,touchTime:1-f*dt});
      }
      assert.equal(pose.reach,1);
      // A reversed deck graphic does not exchange the rider's hands.
      const forward=new Vector(0,0,1).applyQuaternion(skate.quaternion);
      const target=grips[grab], side=(reverse?-1:1)*Math.sign(forward.z);
      const wrist=skate.worldToLocal(at(rig.bones.arms[target.hand][2]));
      const grip=new Vector(-target.at[1]*side,deck+.09,target.at[0]*side);
      assert(wrist.distanceTo(grip)<.003,'wrist at grab point '+grab);
      contact();
      holds++;
    }
  }
  for(const [name,type] of Object.entries(types)) {
    if(!type)continue;
    const {draw,pose,contact,trick}=setup(height,reverse);
    pose.air=1;
    pose.flip=type;
    trick.start(name,true);
    for(let i=0;i<=100;i++) {
      trick.t=i/100;
      Flip.sample(pose,trick,1);
      const age=.12+trick.t*trick.duration;
      pose.rise=1-2*age;
      draw(trick.duration/100,{airAge:age,touchTime:1-age});
      if(i>=84) contact();
    }
    catches++;
  }
}
assert(plants>0 && holds===180 && catches>=54);

// Let a 180 unwind before the stance bit flips. The rider's heading changes
// by pi here but the rendered feet, shoulders and head should stay continuous.
for(const fps of [30,60,120,144]) {
  const {draw,pose,contact,at,rig}=setup(1.8,0);
  const dt=1/fps;
  let previous,top=0,bottom=Infinity;
  for(let f=-fps;f<=fps*.3;f++) {
    const t=f*dt;
    pose.air=Number(t<0);
    pose.fakie=Number(t>=0);
    pose.rise=pose.air?-1-2*t:0;
    draw(dt,{facing:t<0?-Math.PI:0,airAge:1+t,touchTime:-t,spotTurn:Math.PI},t>=0?.74:0);
    const head=at(rig.bones.head), pelvis=at(rig.bones.hips);
    if(f===0) {
      assert(head.distanceTo(previous)<.095,'heading transition');
      top=pelvis.y;
    }
    if(t>=0)bottom=Math.min(bottom,pelvis.y);
    previous=head;
    contact();
  }
  assert(top-bottom>.17,'landing compression');
}
console.log('Skate poses passed', {plants,catches,holds});

// Exercise the published rig in Node, including interpolation between ticks.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(from,to) {
  const i=code.indexOf(from), j=code.indexOf(to,i);
  assert(i>=0 && j>i,from);
  return code.slice(i,j);
}
const src=part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+
  part('const op=()=>','const S5=["idle"')+part('function Ve(', 'function Iw(')+
  part('const Es=Ae.fixedDt','const ri=a=>document.getElementB');
const {Group,Vec,Quat,Euler,Rig,Pose,Rider,Run,setup,dt,bindings,deckY,grabs}=Function(
  'window','document','navigator','Yi','vn',src+
  ';return {Group:ot,Vec:S,Quat:ct,Euler:ki,Rig:BW,Pose:F0,Rider:Hk,Run:h2,setup:op,'+
  'dt:Ae.fixedDt,bindings:ve,deckY:$t.deckY,grabs:Q0}')({},{},{},{},class{});

// Two arm and leg chains in a neutral stance. The actual game solver
// must preserve their lengths, bindings and glove contacts under scale.
function fixture(height) {
  const root=new Group();
  function bone(parent,name,x,y,z=0) {
    const node=new Group();
    node.name=name;
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  }
  const body=bone(root,'body',0,0);
  body.scale.setScalar(height/1.8);
  const hips=bone(body,'Hips',0,.97);
  const spine=bone(hips,'Spine',0,.12), chest=bone(spine,'Spine01',0,.16);
  const upper=bone(chest,'Spine02',0,.16), neck=bone(upper,'neck',0,.11);
  bone(neck,'Head',0,.13);
  const gloves=[];
  for (const sign of [1,-1]) {
    const side=sign>0?'Left':'Right';
    const thigh=bone(hips,side+'UpLeg',sign*.095,0);
    const shin=bone(thigh,side+'Leg',0,-.441,.012);
    bone(shin,side+'Foot',0,-.44,-.012);
    const arm=bone(upper,side+'Arm',sign*.175,.04);
    const elbow=bone(arm,side+'ForeArm',sign*.3,0);
    bone(elbow,side+'Hand',sign*.28,0);
    gloves.push({
      q:new Quat().setFromAxisAngle(new Vec(0,1,0),sign*Math.PI/2),
      board:grabs.map(({edge,z})=>({offset:edge?.16:Math.abs(z),height:edge?.138:.224}))
    });
  }
  const rig=new Rig(body,...gloves);
  const display=new Pose(), state=Object.assign(setup(),{on:true,snow:display});
  return {rig,display,gloves,draw(){
    root.position.set(0,deckY,0);
    root.rotation.set(0,-Math.PI/2,0,'YXZ');
    rig.apply(root,state,dt,null,true);
    root.updateMatrixWorld(true);
    for (const node of rig.bones.all) assert(node.matrixWorld.elements.every(Number.isFinite),node.name);
  }};
}

let contacts=0,frames=0;
const point=new Vec(), position=new Vec(), rotation=new Quat();
for (const height of [1.60,1.8,1.94]) for (const reverse of [false,true]) {
  const {rig,display,draw,gloves}=fixture(height);
  const previous=new Pose(), motion=new Pose();
  const boardSpace=node=>node.getWorldPosition(position).sub(display.origin).applyQuaternion(display.base);
  for (let index=1;index<grabs.length;index++) {
    const grab=grabs[index], side=grab.hand>0?0:1, glove=gloves[side];
    const hand=rig.bones.arms[side][2], grip=glove.board[index];
    const target=new Vec(grab.edge?grab.z:grab.hand*grip.offset,grip.height-deckY,grab.edge*grip.offset);
    let held=0;
    const head=new Quat();
    for (let k=0;k<132;k++) {
      const air=k>=26&&k<106, phase=Math.min(1,Math.max(0,(k-26)/80));
      const curve=k<26?Math.sin(k/4):0;
      const run={
        time:(index*132+k)*dt, s:2,x:0,speed:25,vx:curve*10,vy:air?12-24*phase:0,
        control:{edge:curve,skid:0,tuck:.2,coil:0,press:0,pressure:Math.abs(curve)},
        switchFoot:reverse, air,airTime:air?(k-26)*dt:0,landingIn:air?(106-k)*dt:0,
        charge:k<26?k/26:0,rail:-1,crashSide:1,fall:0,spin:360*phase,flip:reverse?0:360*phase,
        grab:k>=36&&k<94?index:0,tweak:height>1.8,impact:.86,settle:k<106?0:Math.max(0,1-(k-106)/24)
      };
      previous.blend(motion,motion,1);
      motion.update(run,dt,0,1.5,0);
      if (k===25) assert(motion.load>.7);
      if (k===65) assert(motion.compact>.7);
      if (k===105) assert(motion.reach<.07 && motion.open>.8);
      for (const mix of [.5,1]) {
        display.blend(previous,motion,k?mix:1);
        draw();
        frames++;
        rig.bones.head.getWorldQuaternion(rotation);
        if (k) assert(head.angleTo(rotation)<.45,grab.name+' discontinuous head rotation');
        head.copy(rotation);
        for (const [i,chain] of rig.bones.legs.entries()) {
          point.set((i?-1:1)*bindings.stance,rig.ankle+bindings.sole,-.047);
          assert(boardSpace(chain[2]).distanceTo(point)<.001,grab.name+' binding');
        }
        if (display.reach>=.9999) {
          assert(boardSpace(hand).distanceTo(target)<.001,grab.name+' wrist');
          const palm=hand.getWorldQuaternion(rotation).multiply(glove.q).premultiply(display.base);
          point.set(0,0,1).applyQuaternion(palm);
          assert(point.y<-.96,grab.name+' glove orientation');
          contacts++;
          held++;
        }
      }
    }
    assert(held>40,grab.name+' failed to hold');
  }
}

// The first jump in a race. Measure the combined travel and deck pitch
// after releasing the tail grab, including the last turn into touchdown.
const run=Object.assign(new Run(true),{ready:false});
const rider=Object.assign(Object.create(Rider.prototype),{
  motion:new Pose(),previous:new Pose(),tilt:new Quat(),oldTilt:new Quat(),
  rotate:new Quat(),oldRotate:new Quat(),euler:new Euler(),last:-1,
  pitch:0,roll:0,heading:0,pivot:0
});
const tails=[1.60,1.8,1.94].map(h=>({...fixture(h),head:new Vec(),step:new Vec()}));
let release=0,contact=false;
for (let k=0;k<380;k++) {
  const arc=(start,length,amp)=>k>start&&k<start+length?amp*Math.sin(2*Math.PI*(k-start)/length):0;
  const x=arc(30,102,-.9)+arc(329,94,.96);
  run.step({moveX:x,moveY:k<=180?Math.sqrt(1-x*x):0,jump:k>=134&&k<168,btn:{rt:k>192&&k<275}},0,0);
  rider.step(run,dt);
  // The head should unwind smoothly after the hand leaves the tail.
  // Compare successive displacements relative to the flight path.
  if(k===274) assert(rider.motion.reach>.99,'tail not caught');
  if(k>=272 && k<=292) for(const sample of tails) {
    sample.display.blend(rider.motion,rider.motion,1);
    sample.draw();
    sample.rig.bones.head.getWorldPosition(point).applyQuaternion(rider.rotate).applyQuaternion(rider.tilt);
    position.subVectors(point,sample.head);
    if(k>=275) assert(position.distanceTo(sample.step)<.012,'tail release jerk at '+k);
    sample.head.copy(point);
    sample.step.copy(position);
  }
  point.set(0,0,1).applyQuaternion(rider.motion.deck).applyQuaternion(rider.rotate).applyQuaternion(rider.tilt);
  if (run.air && k>275 && !rider.motion.reach) {
    assert(Math.abs(Math.asin(point.y))<.55,'nose diving during rollout');
    release++;
  }
  if (release && !run.air) {
    assert(Math.abs(Math.asin(point.y))<.25,'board not level with landing');
    contact=true;
    break;
  }
}
assert(contact && release>12);
console.log('Snow poses OK',frames,'samples,',contacts,'grip contacts,',release,'frames to land');

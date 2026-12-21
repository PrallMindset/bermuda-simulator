// Test the shipped IK solver, both physical feet and nose pops in both
// stances. The little rest skeleton keeps this independent of GLB downloads.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(first,next) {
  const i=game.indexOf(first),j=game.indexOf(next,i);
  assert(i>=0 && j>i,first);
  return game.slice(i,j);
}
const src=part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+
  part('const op=()=>','const S5=["idle"')+part('const yr={','function Cj(')+
  part('const ga=op(),l6=','class wu{')+
  'const Xs=new S,Ts=new S,Tn=new S,$i=new S,Af=new S,p1=new S,Po=new S,Si=new S,I5=new S,Rs=new ct,ja=new ct,Ur=new ct;'+
  'const solver={'+part('swing(t,e,s){const n=Rs','applyCarry(t,e,s,i,n)')+','+
  part('armIk(t,e,s,i,n=Va.elbow){','selectClip(t,dt){')+'};'+
  'return {Pose:op,Rig:BW,Motion:BermudaMotion,Group:ot,Vec:S,solver,Trick:lA,Flip:SkateTrickMotion,types:h6,board:v5,deck:$t.deckY,Peer:SkatePeerMotion,pack:wW}';
const {Pose,Rig,Motion,Group,Vec,solver,Trick,Flip,types,board,deck,Peer,pack}=Function(
  'window','document','navigator','Yi',src)({},{},{},{});
const solve=(goal,q,chain,pole)=>solver.armIk(null,goal,q,chain,pole);
const pos=b=>b.getWorldPosition(new Vec());
function bone(parent,name,x,y,z=0){
  const node=new Group();
  node.name=name;node.position.set(x,y,z);
  parent.add(node);
  return node;
}
let plants=0,pops=0,catches=0;
for(const height of [1.6,1.8,1.9]) for(const fps of [30,60,144]) for(const fakie of [0,1]){
  const root=new Group(),body=bone(root,'body',0,0),hip=bone(body,'Hips',0,.97);
  body.scale.setScalar(height/1.8);
  for(const s of [-1,1]){
    const name=s>0?'Left':'Right';
    const thigh=bone(hip,name+'UpLeg',s*.095,0);
    bone(bone(thigh,name+'Leg',0,-.441,.012),name+'Foot',0,-.44,-.012);
  }
  const rig=new Rig(body),pose=Object.assign(Pose(),{on:true,fakie});
  const skate=new Group(),trick=new Trick(),dt=1/fps;
  const rider={pushPlant:.27,pushRelease:.46,pushDuration:.51,
    pushStartSpeed:7,kick:0,facing:0,prev:{x:0,z:0},pos:{x:0,z:0}};
  function tick(){
    pose.push=Motion.pushPhase(pose,rider,1);
    Motion.skatePose(pose,dt,7,false,0,0,0,rider,!!rider.charging);
    board(skate,pose,trick,0,0,rider.pos.z,0);
    root.position.set(0,deck,rider.pos.z);
    root.rotation.set(0,-Math.PI/2+fakie*Math.PI,0,'YXZ');
    rig.apply(root,pose,dt,solve,true);
    root.updateMatrixWorld(true);
  }
  const shoe=i=>pos(rig.bones.legs[i][2]);
  const along=i=>skate.worldToLocal(shoe(i)).z*(fakie?-1:1);
  const onTape=i=>assert(Math.abs(skate.worldToLocal(shoe(i)).y-deck-rig.ankle)<.003,'sole on grip tape');
  for(const foot of [1,-1,1,-1,0]){
    const kicking=foot===0?1-fakie:Number(foot===1);
    let plant;
    rider.pushFoot=foot;
    for(let i=0;i<fps*rider.pushDuration;i++){
      rider.pushT=rider.pushDuration-i*dt;
      rider.pos.z+=dt*7;
      tick();
      onTape(1-kicking);
      if(!pose.planted)continue;
      const at=shoe(kicking);
      if(foot)assert(-at.x*foot>.18,'free shoe outside its edge in road coordinates');
      assert(Math.abs(at.y-rig.ankle)<.003,'shoe touches street');
      if(plant)assert(at.distanceTo(plant)<.003,'no skid during contact');
      plant=at;
      plants++;
    }
    assert(plant);
  }
  rider.pushT=0;
  for(let i=0;i<fps*.25;i++)tick();
  onTape(0);onTape(1);
  // Keep the same foot out for a held push. Change feet after that
  // recovery has started and check the new support and plant.
  rider.repush=true;
  for(const foot of [1,1,-1,-1,1]){
    rider.pushFoot=foot;
    for(let i=0;i<fps*rider.pushDuration;i++){
      rider.pushT=rider.pushDuration-i*dt;
      rider.pos.z+=dt*7;
      tick();
      if(pose.planted){
        const leg=Number(foot===1);
        onTape(1-leg);
        assert(Math.abs(shoe(leg).y-rig.ankle)<.003,'plant after a late change');
      }
    }
    assert(pose.step.mix>.98,'keep stance during held push');
  }
  rider.repush=false;
  rider.pushT=0;
  for(let i=0;i<fps*.25;i++)tick();
  onTape(0);onTape(1);
  // Holding a load on flat ground suppresses the idle movement.
  rider.charging=true;
  for(const nose of [false,true]){
    rider.nollie=nose;
    pose.crouch=.78;
    for(let i=0;i<fps;i++)tick();
    const start=pos(hip);
    for(let i=0;i<fps;i++){
      tick();
      assert.equal(pose.idle,0);
      assert(pos(hip).distanceTo(start)<.001,'stable held crouch');
    }
  }
  rider.charging=false;
  pose.crouch=1;
  rider.nollie=true;
  tick();
  assert(along(fakie)>.30,'stamp on nose');
  assert(along(1-fakie)>-.16,'back foot ready to drag');
  assert(pos(hip).z-rider.pos.z>.06,'weight over front truck');
  pose.crouch=0;
  pose.air=1;
  for(let i=0;i<=fps*.56;i++) {
    const t=i*dt;
    Object.assign(rider,{airAge:t,touchTime:.56-t,popSpeed:6,vel:{y:6-21*t}});
    pose.rise=1-2*t/.56;
    tick();
    onTape(0);onTape(1);
    if(t>=.064&&t<=.1) {
      assert(shoe(fakie).y+.22<shoe(1-fakie).y,'rear knee rises first');
      assert(along(1-fakie)<-.28,'tail drag');
      pops++;
    }
  }
  rider.nollie=false;pose.air=0;pose.rise=0;
  tick();onTape(0);onTape(1);
  assert(!pose.nollie);
  for(const name of Peer.names.slice(1)){
    rider.nollie=true;
    pose.air=1;pose.flip=types[name];pose.rise=0;
    trick.start(name,true);
    for(let i=0;i<fps*trick.duration;i++) {
      trick.t=i*dt/trick.duration;
      Flip.sample(pose,trick,1);
      rider.airAge=.04+i*dt;
      rider.touchTime=.64-rider.airAge;
      tick();
      assert(skate.matrixWorld.elements.every(Number.isFinite));
      if(trick.t>=.84){onTape(0);onTape(1);catches++;}
    }
    trick.finish();
  }
}
const peer=new Peer(),remote={tricks:new Trick()};
for(const foot of [1,-1,4,-4,2,3,0,'1',9,undefined]){
  const pose=Object.assign(Pose(),{push:.35,rise:0,hold:foot===3});
  const repeat=Math.abs(foot)===4;
  const rider={pushFoot:repeat?foot/4:foot,nollie:foot===2,repush:repeat};
  remote.sk=pack(pose);
  remote.skm=Peer.write(pose,remote.tricks,rider);
  remote.skf=Peer.foot(pose,rider);
  assert.equal(remote.sk.length,12);
  assert.equal(remote.skm.length,8);
  assert(Peer.valid(remote.skm));
  assert.equal(remote.skf,[1,-1,4,-4,2,3].includes(foot)?foot:undefined);
  peer.sync(remote,pose,pose,1/60);
  assert.equal(peer.pushFoot,[1,-1].includes(rider.pushFoot)?rider.pushFoot:0);
  assert.equal(peer.repush,repeat);
  assert.equal(peer.nollie,foot===2);
  assert.equal(peer.charging,foot===3);
}
assert(pops>0&&catches>0&&plants>0);
console.log('Simulated foot selection, preload, nose pops, flips and optional peer metadata passed',{plants,pops,catches});

// Additional, optional wheel and suspension information is omitted on a
// level cruise. A pre-09 sender must clear the previous rider's impulses.
{
  const fresh=new Peer(), pose=Pose();
  const p={truckFront:.106,truckRear:-.07,contactLoad:.82,wheelLift:-.018,
    impact:5.82,landingYaw:-.17,manual:false,grind:{edge:{},across:1,balance:-.21}};
  pose.impactAge=.02;
  const c=Peer.contact(pose,p,0);
  assert(Peer.validContact(c));
  assert.deepEqual(c,[106,-70,-18,820,5820,-170,-210,1]);
  for(const broken of [null,[],[...c,0],c.map(()=>Infinity),[...c.slice(0,7),2],['0',...c.slice(1)]]){
    assert(!Peer.validContact(broken));
  }
  assert.equal(Peer.contact({air:1},p,0),undefined);
  assert.equal(Peer.contact({impactAge:1},{},0),undefined);
  const event={sk:pack(pose),skm:Peer.write(pose,remote.tricks,p),skc:c,tricks:remote.tricks};
  for(let i=0;i<20;i++) fresh.sync(event,pose,pose,1/60);
  assert(Math.abs(fresh.truckFront-.106)<.0001 && Math.abs(fresh.wheelLift+.018)<.0001);
  assert.equal(fresh.grind.across,1);
  assert.equal(fresh.balance,-.21);
  assert.equal(fresh.impact,5.82);
  event.skc=Peer.contact({impactAge:1},{wheelLift:-.018},0);
  assert.equal(event.skc,0);
  assert(Peer.validContact(event.skc));
  fresh.sync(event,pose,pose,1/60);
  assert(Math.abs(fresh.wheelLift+.018)<.0001);
  delete event.skc;
  for(let i=0;i<20;i++) fresh.sync(event,pose,pose,1/60);
  assert(Math.abs(fresh.truckFront)<.0001 && Math.abs(fresh.wheelLift)<.0001);
  assert(!fresh.impact && !fresh.landingYaw && !fresh.grind.across && !fresh.balance);
}

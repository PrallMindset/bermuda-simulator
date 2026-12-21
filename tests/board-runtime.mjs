// Display the real skate controller above its 60 Hz simulation rate.
// The camera and HUD do not participate in board or skeleton orientation.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {z as rapier} from '../assets/rapier-DF-pmKUu.js';
await rapier.init();
const code=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(a,b){
  const i=code.indexOf(a), j=code.indexOf(b,i);
  assert(i>=0&&j>i,a);
  return code.slice(i,j);
}
const src=part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+
  part('const op=()=>','const Or={ride:')+part('const yr={','function Cj(')+
  part('const lr=$t.grind','function gA(')+part('const Df=qt.height/2','const pY=Math.round')+
  part('const ga=op(),l6=','class wu{')+'function skateChase(){}class Session{'+
  part('renderSkate(t){','skatePushes=0;skateWasGround').replace('skateHud=new Ij','skateHud={update(){}}')+
  'skatePushes=0;skateWasGround=true;setupSkate(){}'+part('prepareRemoteSkate=(t,e)=>','updateDuel(t){')+
  '}class Item{'+part('applyWeapon(t,e){','fistAt(t,e,s,i,n){')+part('applySmoke(t,e){','smokeTip(t,e){')+'}';
const {World,Rider,Session,Item,Tricks,Group,step,op,wW,hz}=Function('window','document','navigator','Yi',
  src+';return {World:Xj,Rider:uY,Session,Item,Tricks:lA,Group:ot,step:Ae.fixedDt,op,wW,hz:Bi.sendHz}')({},{},{},rapier);

const physics=new World();
physics.addBox(0,-.25,0,85,.25,100);
physics.addBox(37,1.44,0,4,.06,2,0,Math.PI/6);
physics.step();
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const degrees=180/Math.PI;
for(const bank of [false,true])for(const fps of [60,120,144]){
  const p=new Rider(physics);
  p.skating=true;
  p.facing=bank?Math.PI/2:Math.PI;
  p.resetRide();
  p.teleport(bank?31:0,0,bank?0:30);
  p.grounded=true;
  p.skateSpeed=bank?10:8;
  physics.step();
  const board=new Group(), pose=op();
  const session=Object.assign(new Session(),{
    player:p,skateTricks:new Tricks(),mode:'playing',minimap:{},cam:{},skateBoard:board,
    avatar:{root:new Group(),skate:pose},skateLand:0,skateOllies:0,
    sound:{skid(){},play(){}},duel:{noteAction(){}}
  });
  const old=board.quaternion.clone();
  let acc=0,k=0,steps=0,maxAngle=0,oldYaw;
  for(let f=0;f<fps*2;f++){
    acc+=1/fps;
    while(acc>=step){
      session.inState={moveX:0,moveY:0,btn:{a:k<30,rb:k>=30&&k<48}};
      p.step(session.inState,0);
      session.stepSkate(step);
      physics.step();
      acc-=step;
      k++;
    }
    session.alpha=acc/step;
    session.renderSkate(1/fps);
    const yaw=p.facing+session.avatar.yawOffset;
    if(f){
      maxAngle=Math.max(maxAngle,old.angleTo(board.quaternion)*degrees);
      if(k>=38&&k<=45){
        const turn=Math.abs(wrap(yaw-oldYaw))*degrees;
        assert(turn>.05&&turn<14*60/fps,'repeated or jumped heading at '+fps+' Hz');
        steps++;
      }
    }
    old.copy(board.quaternion);
    oldYaw=yaw;
  }
  assert(p.fakie&&p.grounded&&p.landCount===1&&steps>=8);
  assert(maxAngle<17*60/fps,'deck flipped on switch landing');
}

// At switch the rider and board should finish the same turn, including
// the packet in which the forward reference changes by half a revolution.
for(const fps of [60,120]){
  const guest={foe:{skate:op()},src:{facing:0,pos:{x:1,y:2,z:0},speed:9},fx:64,car:-1};
  const session=Object.assign(new Session(),{player:{skateGrade(){return 0;}}});
  let previous=0;
  for(let f=0;f<fps;f++){
    const packet=Math.floor(f*hz/fps);
    if(f%(fps/hz)===0){
      const flip=packet>=6;
      guest.src.facing=packet*Math.PI/6-(flip?Math.PI:0);
      guest.sk=wW(Object.assign(op(),{air:+!flip,fakie:+flip}));
    }
    const facing=guest.src.facing;
    session.prepareRemoteSkate(guest,1/fps);
    const yaw=guest.src.facing+guest.foe.yawOffset+Math.PI/2;
    if(packet)assert(Math.abs(wrap(yaw-previous)-Math.PI/6*hz/fps)<1e-6);
    assert.equal(facing,guest.src.facing);
    previous=yaw;
  }
}

// A stale loadout bit from a previous frame must not take over a grab.
const avatar=Object.assign(new Item(),{
  skate:{on:true,air:1},lArmKeep:{on:false},armed:true,weaponW:1,recoil:0,
  weapon:{visible:true,getObjectByName(){return null;}},
  smokeLeft:4,vessel:'cig',drinkT:.4,dragPuff:true
});
const rig={model:{getObjectByName(){return null;}},cig:{visible:true}};
avatar.applyWeapon(rig,step);
avatar.applySmoke(rig,step);
assert(!avatar.weapon.visible&&avatar.weaponW===0&&!rig.cig.visible&&!avatar.drinkT);
avatar.skate.on=false;
avatar.applyWeapon(rig,.25);
assert(avatar.weapon.visible);
console.log('Subframe yaw, switch landings, guest interpolation and grab priority OK');

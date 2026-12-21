// Exercise tyre support on real Rapier contacts using the release code.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {z as rapier} from '../assets/rapier-DF-pmKUu.js';
await rapier.init();
const code=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(from,to) {
  const i=code.indexOf(from), j=code.indexOf(to,i);
  assert(i>=0 && j>i,from);
  return code.slice(i,j);
}
const {World,Rider,dt}=Function('window','document','navigator','Yi',
  part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+
  part('const yr={','function Cj(')+part('const lr=$t.grind','function gA(')+
  part('const Df=qt.height/2','const pY=Math.round')+
  'return {World:Xj,Rider:uY,dt:Ae.fixedDt}'
)({},{},{},rapier);

function fixture({x=0,y=0,z=-2,angle=0,speed=8,bank=0,kerb=0}={}) {
  const world=new World();
  world.addBox(0,-.25/Math.cos(bank),0,20,.25,20,0,bank);
  if(kerb) world.addBox(0,.5*kerb,5,3,.5*kerb,5);
  world.step();
  const p=new Rider(world);
  p.skating=true;
  p.facing=angle;
  p.resetRide();
  p.teleport(x,y,z);
  p.grounded=true;
  p.skateSpeed=speed;
  world.step();
  function tick() {
    p.step({sim:true,moveX:0,moveY:0,btn:{}},0);
    world.step();
    assert([p.feetY,p.skateDir,p.skateSpeed,p.grade,p.crossGrade,p.truckFront,p.truckRear,
      p.contactLoad,p.wheelLift,p.touchLift,p.touchBank,p.touchGrade,p.touchTime].every(Number.isFinite));
    assert(p.contactLoad>=0&&p.contactLoad<=1);
  }
  return {world,p,tick};
}
for(const kerb of [0,.015,.045,.10,.15]) {
  const {world,p,tick}=fixture({kerb});
  let load=0;
  for(let i=0;i<36;i++) {
    tick();
    assert(p.grounded && p.landCount===0 && !p.bonked && p.pos.z>-2);
    assert(Math.abs(p.crossGrade)<.01 && Math.abs(p.grade)<.04);
    load=Math.max(load,p.contactLoad);
  }
  assert(p.pos.z>1.5 && p.skateSpeed>6.8);
  assert(Math.abs(p.feetY+p.wheelLift-kerb)<.005);
  if(!kerb)assert(load<.01);
  if(kerb>.04)assert(load>.15 && p.skateSpeed<7.7);
  world.world.free();
}
for(const kerb of [.25,.32]) for(const ollie of [false,true]) {
  const {world,p,tick}=fixture({kerb});
  for(let i=0;i<72&&!p.bonked;i++){
    if(i===5 && ollie)p.pop(4.6);
    tick();
    if(!p.grounded)assert(!p.onWheels&&!p.wheelLift&&!p.contactLoad);
  }
  if(ollie) {
    assert(p.grounded && p.landCount===1 && p.pos.z>5 && !p.bonked);
    assert(Math.abs(p.feetY+p.wheelLift-kerb)<.005);
  } else assert(p.pos.z<-.29 && p.bonked && !p.landCount);
  world.world.free();
}
// At rest on a sideways bank the four contact patches share one plane.
// The centre of the capsule stands higher, but the tyres stay on it.
for (const bank of [-.5,-.21,.21,.5]) {
  const {world,p,tick}=fixture({bank,speed:0,y:.37*(1/Math.cos(bank)-1)});
  for(let i=0;i<8;i++)tick();
  assert(Math.abs(p.truckFront+bank)<.012 && Math.abs(p.truckRear+bank)<.012);
  assert(Math.abs(p.grade)<.01);
  assert(Math.abs(p.feetY+p.wheelLift-p.pos.x*Math.tan(bank)-.068*(1/Math.cos(bank)-1))<.007);
  p.pop(4.5);
  tick();
  assert(!p.grounded && !p.wheelLift && !p.truckFront && !p.truckRear);
  assert(p.touchLift<0 && Math.abs(p.touchBank+bank)<.01);
  for(let i=0;i<42&&!p.grounded;i++)tick();
  assert(p.grounded && !p.touchLift && !p.touchBank && Math.abs(p.crossGrade+bank)<.01);
  assert(Math.abs(p.impact-4.5*Math.cos(bank))<.3);
  p.resetRide();
  assert(!p.wheelLift && !p.truckFront && !p.truckRear && !p.contactLoad);
  world.world.free();
}
console.log('Sim: seams, kerbs, square ledges, clearance, four-wheel support and bank landings OK');

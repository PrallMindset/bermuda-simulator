// Exercise shipped motion channels at independent refresh rates. Speeds
// are in m/s, rail offsets and hip travel are measured in metres.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(first,next) {
  const i=src.indexOf(first),j=src.indexOf(next,i);
  assert(i>=0 && j>i,first);
  return src.slice(i,j);
}
const {motion,pose,lift,Vector}=Function('window','document','navigator','Yi',
  part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+
  part('const op=()=>','const S5=["idle"')+
  'return {motion:BermudaMotion,pose:op,lift:Fk,Vector:S}')({},{},{},{});

// Two naming conventions put the same physical chain in opposite orders.
const base={},mid={parent:base},top={parent:mid};
const down=[top,mid,base],up=[base,mid,top];
assert.deepEqual(motion.spineOrder(up),up);
assert.deepEqual(motion.spineOrder(down),up);
assert.equal(down[0],top,'preserve the separate snow rig');
assert.deepEqual(motion.spineOrder([]),[]);

for(const fps of [30,60,120,144]) {
  const dt=1/fps;
  function tick(p,rider,grind=false){
    motion.skatePose(p,dt,8,grind,0,0,0,rider);
    motion.skateBody(p,1,0,0,0);
    for(const v of [p.hipLift,p.drop,p.along,p.across,p.twist,p.bend,p.absorb])assert(Number.isFinite(v));
  }
  function contact(impact,landingYaw) {
    const p=pose(), rider={impact,landingYaw};
    p.air=1;
    for(let i=0;i<fps*.6;i++){
      rider.airAge=i*dt;
      rider.touchTime=.6-i*dt;
      rider.touchBank=.21;
      p.rise=1-2*i*dt/.6;
      tick(p,rider);
    }
    assert(Math.abs(p.crossSlope+.21)<.01,'board matches the cross slope on approach');
    p.air=0;p.rise=0;
    let low=0,stopped=0,delayed=0,correction=0;
    for(let i=0;i<fps;i++){
      tick(p,rider);
      low=Math.max(low,p.drop);
      stopped=Math.max(stopped,p.absorb);
      delayed=Math.max(delayed,p.absorb-p.chestLoad);
      if(Math.abs(p.correct)>Math.abs(correction))correction=p.correct;
    }
    assert(delayed>.1 && !p.absorb && !p.chestLoad && !p.correct,'legs lead torso then settle');
    return {low,stopped,correction};
  }
  const light=contact(2,-.37),hard=contact(8,.37);
  assert(hard.low>light.low+.12 && hard.stopped>light.stopped+.4);
  assert(Math.abs(light.correction+hard.correction)<.015 && hard.correction>.3);
  const a=pose(),b=pose();
  for(let i=0;i<fps;i++){
    tick(a,{wheelLift:-.018,contactLoad:.78,truckFront:.08,truckRear:-.07});
    tick(b,{});
  }
  assert(a.drop>b.drop+.07,'load on the transition');
  assert(Math.abs(lift(a)-lift(b)+.018)<1e-6,'both soles use the wheel reference');
  assert.equal(a.truckFront,.08);assert.equal(a.truckRear,-.07);
  for(const across of [0,1,-1]){
    const p=pose();p.settle=across*Math.PI/2;
    for(let i=0;i<fps*.3;i++)tick(p,{grind:{across}},true);
    assert(Math.abs(lift(p)+(across ? .081 : .041))<.001,'rail support height');
  }
}
for(const side of [1,-1]){
  const p={trick:.8,flip:1,scoop:0,catch:.9};
  const left=new Vector(),right=new Vector();
  motion.flickFeet(left,right,p,side);
  assert((side>0?right:left).y===0 && (side>0?left:right).y>0,'staggered catch');
}
console.log('Spine order, bank approach, impact response, split catch and rail height OK');

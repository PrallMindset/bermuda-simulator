// Run with Node 24, no browser or npm install required: node tests/snowboard.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// Test exactly the module that the release loads.
const code = readFileSync(new URL('../assets/bermuda-game.js', import.meta.url),'utf8');
function section(from, to) {
  const start = code.indexOf(from), end = code.indexOf(to, start);
  assert(start >= 0 && end > start, 'Bundle section changed: ' + from);
  return code.slice(start, end);
}
const physics = section('const qt={','const Ew=new jt;') +
  section('const Es=Ae.fixedDt','const Wx=["s","x"');
const {Run,Race,course,rules,pathSpeed,surface} = Function('window','document','navigator','Yi',
  physics+';return {Run:h2,Race:eh,course:Pt,rules:is,pathSpeed:snowPathSpeed,surface:js}')({}, {}, {}, {});
function tick(run, opts={}, rightX=0, rightY=0) {
  run.step({moveX:0,moveY:0,jump:false,btn:{},...opts}, rightX, rightY);
  for (const key of ['speed','s','x','h','vx','vy','landingIn','flip','spin'])
    assert(Number.isFinite(run[key]), key);
  for (const key of ['rebound','exitImpulse','queuedLip','pad','grip'])
    assert(Number.isFinite(run.control[key]) && run.control[key]>=0, key);
  for (const key of ['slip','edge','bank','skid'])
    assert(Math.abs(run.control[key])<=1,key);
  for (const axis of [run.control.yaw,run.control.pitch])
    assert(Number.isFinite(axis.velocity) && Math.abs(axis.velocity)<600);
}
// Exercise the real race countdown and launch, not just practice starts.
const opening=new Race();
for(let k=0;k<250 && opening.time<.001;k++)tick(opening,{moveY:1});
assert(opening.control.launchDrive>.95 && opening.countdown===0);
for(let k=1;k<60;k++)tick(opening,{moveY:1});
const firstSpeed=pathSpeed(opening)*3.6;
assert(firstSpeed>88 && firstSpeed<95 && opening.s>18);
for(let k=0;k<150 && !opening.air;k++)tick(opening,{moveY:1});
assert(opening.air && opening.time>2.6 && opening.time<2.9);

function coast({s=0,x=0,speed=26}={}) {
  return Object.assign(new Run(true),{ready:false,s,x,speed});
}
const turn=coast(), mirror=coast(), straight=coast(), ice=coast({s:305,x:-13}), brake=coast();
for (let k=0;k<15;k++) {
  tick(turn,{moveX:1});
  tick(mirror,{moveX:-1});
  tick(ice,{moveX:1});
  tick(straight);
  assert(Math.abs(turn.x+mirror.x)<1e-8);
}
const quarter=turn.x;
assert(quarter>3 && quarter<3.6 && ice.x+13<quarter*.5);
assert(turn.speed<straight.speed*.72 && pathSpeed(turn)<=pathSpeed(straight));
assert(Math.atan2(turn.vx,turn.speed)>.90);
const enter=pathSpeed(turn);
tick(turn,{moveX:-1});
assert(turn.control.pump>.4 && pathSpeed(turn)>enter && pathSpeed(turn)<enter+.5);
assert(turn.vx>0 && turn.vx<Math.abs(mirror.vx));
let fastest=pathSpeed(turn);
for(let k=0;k<12;k++){
  const prev=pathSpeed(turn);
  tick(turn,{moveX:-1});
  // The board changes edges before the rider's mass crosses the fall line.
  if(k===3) assert(turn.vx>0 && turn.control.edge<-.45 && turn.control.slip<-.5);
  assert(Math.abs(turn.control.turnRate)<8);
  assert(pathSpeed(turn)<prev+.5);
  fastest=Math.max(fastest,pathSpeed(turn));
}
assert(fastest>enter+1.3 && fastest<enter+1.9 && turn.control.rebound===0);
assert(turn.vx<-10);
const tapping=coast();
for(let k=0;k<60;k++) {
  tick(tapping,{moveX:k%2 ? 1 : -1});
  assert.equal(tapping.control.pump,0);
  tick(brake,{moveY:-1});
}
assert(Math.abs(pathSpeed(brake)-5)<.01 && brake.control.skid>.98);

// Feather a brake check and carve a wide line. Small inputs should not
// trigger a full stop or throw the tail out after the turn has settled.
const arc=coast(), light=coast(), medium=coast(), firm=coast();
for(let k=0;k<60;k++){
  tick(arc,{moveX:.25});
  tick(light,{moveY:-.4});
  tick(medium,{moveY:-.5});
  tick(firm,{moveY:-.65});
}
assert(arc.x>3 && arc.x<4 && arc.speed>26 && Math.abs(arc.control.slip)<.01);
assert(light.speed>18 && medium.speed>14 && medium.speed<16 && firm.speed<10);
assert(firm.speed>brake.speed && light.skid<medium.skid && medium.skid<firm.skid);
for(const side of [-1,1]){
  const bank=coast();
  for(let k=0;k<=120;k++){
    const before=bank.vx;
    tick(bank,{moveX:(k<85?1:-.62)*side});
    assert(Math.abs(bank.vx-before)<3 && Math.abs(bank.x)<28);
    if(k===84) assert(bank.control.bank*side>.4 && bank.x*side>26 && Math.abs(bank.vx)<2);
  }
  assert(bank.x*side<22 && bank.vx*side<-8);
}
const boost=coast({s:40});
let pulse=0;
for(let k=0;k<21;k++){
  const before=boost.speed;
  tick(boost,{moveY:1});
  if(boost.control.pad) pulse++;
  assert(boost.speed-before<1);
}
assert(pulse>=8 && !boost.control.pad && boost.speed>33);

// Compare a tap with a fully loaded ollie. Six fixed ticks are exactly
// the 100 ms needed to set the board back down after releasing a grab.
for(const [hold,free] of [[1,0],[24,0],[24,5],[24,6]]){
  const jump=coast();
  for(let k=0;k<hold;k++)tick(jump,{jump:true});
  tick(jump);
  assert(jump.air);
  let high=0;
  for(let k=0;k<100 && jump.air;k++) {
    tick(jump,{btn:{lb:free>0 && Math.round(60*jump.landingIn)>free}});
    high=Math.max(high,jump.h);
  }
  if(hold===1) assert(jump.airTime<.56 && high>.4 && high<.55);
  else assert(jump.airTime>1.10 && jump.airTime<1.2 && high>2.4 && high<2.7);
  assert.equal(jump.event,free===5?'hit':'land');
}

// Releasing just before 180 catches switch. Once past 180, keep going
// instead of spinning backwards. Both directions must behave the same.
for (const sign of [-1,1]) for(const duration of [24,30]){
  const spin=coast();
  for(let k=0;k<24;k++)tick(spin,{jump:true});
  tick(spin);
  assert(spin.air);
  for(let k=0;k<duration;k++)tick(spin,{},sign);
  const release=spin.spin*sign;
  assert(duration===24 ? release>155 && release<170 : release>205 && release<218);
  for(let k=0;k<75 && spin.air;k++) {
    const before=spin.spin;
    tick(spin);
    if(spin.air) assert((spin.spin-before)*sign>=0);
  }
  assert.equal(spin.switchFoot,duration===24);
  assert.equal(spin.score,duration===24 ? 180 : 360);
  assert(spin.event==='land' && spin.control.exitImpulse===0);
}
// The air controls are independent. Changing a racing line cannot start a
// trick, and cutting across the slope doesn't prevent a deliberate flip.
for (const withFlip of [false,true]) {
  const rider=coast();
  for(let k=0;k<24;k++)tick(rider,{jump:true});
  tick(rider);
  for(let k=0;k<90 && rider.air;k++) {
    tick(rider,{moveX:k<31?.82:0,moveY:.5},0,withFlip&&k<50?-1:0);
    assert.equal(rider.spin,0);
    if(!withFlip) assert.equal(rider.flip,0);
  }
  assert(rider.x>3 && rider.event==='land');
  assert.equal(rider.score,withFlip ? 450 : 0);
}
console.log('First second (km/h), first lip (s), 250ms turn (m)',
  ...[firstSpeed,opening.time,quarter].map(v=>v.toFixed(2)));
function jump(i, holdFrames, early=1) {
  const run = new Run(false,i);
  run.ready = false;
  let flight = false, min = Infinity, max = 0, target, lip, timed, angle, start, lift;
  for (let frame=0; frame<540; frame++) {
    const until = (course.ramps[i][0] - run.s) / run.speed * 60;
    tick(run,{jump:until > early && until <= early+holdFrames});
    if (run.air) {
      if (!flight) {
        target=run.touchS;
        lip=run.s;
        timed=run.popTimed;
        start=run.h;
        lift=run.vy;
        angle=Math.atan2(lift-course.slope*run.speed,run.speed)*180/Math.PI;
        assert.equal(run.control.queuedLip,0);
      }
      flight = true;
      const t=run.airTime;
      assert(Math.abs(run.h-(start+lift*t-.5*run.gravity*t*t))<1e-8);
      const speed = pathSpeed(run)*3.6;
      min = Math.min(min,speed);
      max = Math.max(max,speed);
    } else if (flight) {
      assert.equal(run.event,'land');
      assert(Math.abs(run.s-target)<.01, 'Practice marker missed landing');
      return {time:run.airTime,min,max,ring:run.ring,lip,timed,angle,run};
    }
  }
  assert.fail('Failed to land ramp '+i);
}
for (const i of course.ramps.keys()) {
  const free = jump(i,0), pop = jump(i,45), buffered = jump(i,45,6);
  assert(pop.time>free.time+.5 && pop.time<3.3 && free.time>1.45);
  assert(free.angle>10 && pop.angle>free.angle+10 && pop.angle<42);
  assert(pop.timed && buffered.timed && !free.timed);
  assert.equal(buffered.lip,pop.lip);
  assert.equal(buffered.time,pop.time);
  assert(pop.lip>=course.ramps[i][0] && pop.lip-course.ramps[i][0]<.5);
}
// Approach every race lip at maximum boost, then take both hands off.
// Check the automatic launch and a full pop with the real race terrain.
for (const [lip,x,,,length] of course.ramps) for(const pop of [false,true]) {
  const run=coast({s:lip-length-5,x,speed:course.boost});
  run.boost=100;
  for(let k=0;k<110 && !run.air;k++)
    tick(run,{moveY:1,jump:pop && lip-run.s>2,btn:{x:true}});
  assert(run.air && run.popTimed===pop);
  const rise=run.h-run.prev.h-course.slope*(run.s-run.prev.s);
  assert(rise>0,'Lip reversed direction at '+lip);
  for(let k=0;k<250 && run.air;k++) tick(run);
  assert(run.event==='land' && run.speed>30 && run.airTime>1.5 && run.airTime<3.3);
}
// Every lip supports a clean 360 and 720. Check the unwrapped angles on
// the last airborne tick, before scoring resets the pose for riding away.
for(const i of course.ramps.keys()) for(const turns of [1,2]) {
  const run=new Run(false,i);
  run.ready=false;
  const side=i%2 ? -1 : 1;
  for(let k=0;k<200 && !run.air;k++)
    tick(run,{jump:(course.ramps[i][0]-run.s)*60/run.speed>2});
  assert(run.air && run.popTimed);
  let finish=0;
  for(let k=0;k<230 && run.air;k++){
    const previous=run.spin, before=run.control.yaw.velocity;
    tick(run,{},k<(turns===1 ? 30 : 72) ? side : 0);
    if(!run.air) break;
    const velocity=run.control.yaw.velocity;
    assert((run.spin-previous)*side>=-1e-8 && Math.abs(run.spin-previous)<9);
    assert(Math.abs(velocity-before)<100);
    if(k===0) assert(velocity*side>0 && velocity*side<50);
    if(k===19) assert(velocity*side>460);
    if(velocity===0 && !finish) finish=run.airTime;
  }
  assert(run.event==='land' && run.landing==='PERFEKT');
  assert.equal(run.prev.spin,turns*360*side);
  assert(finish>(turns===1 ? 1.5 : 1.85) && run.airTime-finish>.26);
}
// A right-stick wind on the face carries into a half turn. Releasing it
// a few frames either side of takeoff must lead to the same switch stance.
for(const charge of [false,true]) for(const release of [-1,0,1,4]) {
  const run=new Run(false,0);
  run.ready=false;
  for(let k=0;k<200 && !run.air;k++) {
    const until=(course.ramps[0][0]-run.s)*60/run.speed;
    tick(run,{jump:charge && until>1},until<29 && until>1-release ? -1 : 0);
  }
  assert(run.air && run.control.yaw.velocity<-150);
  for(let k=0;k<220 && run.air;k++) tick(run,{},k<release ? -1 : 0);
  assert(run.switchFoot && run.prev.spin===-180 && run.landing==='PERFEKT');
}
const early=jump(0,45,13);
assert(!early.timed && early.lip<course.ramps[0][0]-4);
const tap=jump(0,2,6);
assert(!tap.timed && tap.lip>=course.ramps[0][0] && tap.time>1.7);
// A single down-up gesture before the lip must survive buffering and
// must not fire a flip when the right stick remains forward.
const flick=new Run(false,0);
flick.ready=false;
for(let k=0;k<200 && !flick.air;k++) {
  const until=(course.ramps[0][0]-flick.s)*60/flick.speed;
  tick(flick,{},0,until>10 ? 0 : until>5 ? 1 : -1);
}
assert(flick.air && flick.popTimed);
// The lip lies between physics frames. Finish the fraction already in
// the air. Freezing at the lip height would move the rider down the
// slope for one frame despite positive launch velocity.
const over=(flick.s-course.ramps[0][0])/flick.speed;
assert(over>0 && over<1/60);
assert(Math.abs(flick.h-course.ramps[0][3]-over*(flick.vy+.5*flick.gravity*over))<1e-8);
assert(flick.h-flick.prev.h>course.slope*(flick.s-flick.prev.s));
for(let k=0;k<24;k++) tick(flick,{},0,-1);
assert.equal(flick.flip,0);
// The same diagonal stick movement with a held grab has a smaller
// moment of inertia. It carries an extra half turn after release.
for (const grab of [false,true]) {
  const combo=new Run(false,0);
  combo.ready=false;
  for(let k=0;k<200 && !combo.air;k++)
    tick(combo,{jump:(course.ramps[0][0]-combo.s)*60/combo.speed>2});
  let peak=0;
  for(let k=0;k<360 && combo.air;k++) {
    tick(combo,{btn:{lb:grab && k>=11 && k<84}},k<60 ? 1 : 0,k<51 ? -1 : 0);
    peak=Math.max(peak,combo.control.yaw.velocity);
  }
  assert(combo.event==='land' && combo.landing==='PERFEKT');
  assert(combo.label.includes(grab ? '720° FRONTFLIP' : '540° FRONTFLIP'));
  assert(grab ? peak>course.spin*1.15 : peak<=course.spin);
}
const big = jump(17,45);
assert(Math.abs(big.time-3.08)<.1 && big.min>70 && big.max>120);
assert(big.run.s-big.lip>62 && big.run.s-big.lip<67);
// A clean landing recovers the descent over the next quarter second.
const runout=big.run, entry=runout.speed;
assert(Math.abs(entry*3.6-big.min)<1 && runout.control.exitImpulse>8);
assert(runout.vy===0 && Math.abs(pathSpeed(runout,true)*3.6-big.max)<2);
for(let k=0;k<15;k++) {
  const prev=runout.speed;
  tick(runout);
  assert(Math.abs(runout.speed-prev)<1);
}
assert(runout.speed>entry+9 && runout.control.exitImpulse===0);
const stop=jump(17,45).run;
tick(stop,{moveY:-1});
assert(stop.speed<entry && stop.control.exitImpulse===0);
// A short ollie into a steep side face used to launch and land on
// successive ticks. Its takeoff vector now follows the surface.
const traverse=Object.assign(coast({s:1518.042,x:-18.308,speed:11.1}),
  {h:surface(1518.042,-18.308),vx:8.704,charge:.101});
tick(traverse,{moveX:8.704/11.1});
assert(traverse.air && traverse.landingIn>1.6);
for(let k=0;k<150 && traverse.air;k++) tick(traverse);
assert(traverse.event==='land' && traverse.airTime>1.6);
// A rising board can still meet the side of another kicker. Waiting for
// descent before checking terrain leaves the catch cue off by seconds.
const face=Object.assign(coast({s:1521.093,x:3.564,speed:25.088}),
  {h:3.835,vx:13.214,vy:19.394,air:true});
face.predict();
assert(face.landingIn<=1/60);
tick(face);
assert(!face.air && face.event==='land');
for(const side of [-1,1]){
  const high=Object.assign(new Run(false,0),
    {s:100,x:20*side,h:12,vx:23*side,speed:19,vy:6,air:true,ready:false});
  high.predict();
  const {touchX,touchS}=high;
  for(let k=0;k<200 && high.air;k++){
    const before=high.vx;
    tick(high);
    if(high.air) assert(Math.abs(high.vx-before)<1.1 && Math.abs(high.x)<=course.half-1);
  }
  assert(high.event==='land' && high.vx*side<-5);
  assert(Math.hypot(high.x-touchX,high.s-touchS)<.01);
}
for (const [s,x] of course.rings) {
  const i = course.ramps.findIndex(([lip,lane])=>lane===x && lip<s && s-lip<30);
  assert([0,3,6,9,15].some(hold=>jump(i,hold).ring), 'Ring unreachable at '+s);
}
for (const [start,end,x] of rules.rails) {
  const run = new Run(true);
  Object.assign(run,{ready:false,s:start-15,speed:23.5,x});
  let mounted = false, speed = 0;
  for (let k=0;k<360;k++) {
    tick(run,{jump:k<20,btn:{rb:run.airTime>.05 && run.s<end-1}});
    if (run.rail>=0) {
      assert(run.speed>=speed && run.h===rules.railHeight);
      if (!mounted) assert(run.prev.air && run.prev.h>=run.h);
      speed=run.speed;
      mounted=true;
    }
    if (run.event==='land' && mounted) break;
  }
  assert(mounted && run.rail<0 && !run.air && speed>30 && run.score>0);
  // A board still tumbling across a rail must not snap to it.
  const skew=coast({x,s:start-15,speed:23.5});
  for(let k=0;k<140 && skew.event!=='hit';k++) {
    tick(skew,{jump:k<20,btn:{rb:skew.airTime>.05}},0,skew.air?-1:0);
    assert.equal(skew.rail,-1);
  }
  assert.equal(skew.event,'hit');
}
// Approach off-centre, then either ride off or hop left/right. Holding
// RB after an intentional pop must not reattach the rider in midair.
for (const side of [-1,0,1]) {
  const run=coast({s:205,x:12.8,speed:25});
  for(let k=0;k<55;k++){
    const before=run.x;
    tick(run,{btn:{rb:true}});
    assert(Math.abs(run.x-before)<.18);
  }
  assert(run.rail===0 && run.h===rules.railHeight && run.vx===0 && run.x===rules.rails[0][2]);
  tick(run,{jump:side!==0,moveX:side,btn:{rb:side!==0}});
  assert(run.air && run.rail<0);
  if(side) assert(run.vy>rules.dismount+2 && run.vx*side>7);
  else assert(run.vy===rules.dismount && !run.vx);
  for(let k=0;k<130 && run.air;k++){
    tick(run,{btn:{rb:side!==0}});
    assert(run.rail<0);
  }
  assert(run.event==='land' && run.score>0);
}
const race = new Race();
let first;
for (let i=0;i<9000 && !race.done;i++) {
  tick(race,{moveY:1});
  if (!first && race.event==='land') first = race.airTime;
}
assert(Math.abs(first-1.8)<.12 && race.done && race.splits.length===3);
assert(race.rivals.every(r=>Number.isFinite(r.s) && r.s>course.length*.7 && r.score>0));
console.log('Snowboard OK', {short:first.toFixed(2),big:big.time.toFixed(2),race:race.time.toFixed(2)});

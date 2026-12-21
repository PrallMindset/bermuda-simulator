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
const {Run,Race,course,rules,pathSpeed} = Function('window','document','navigator','Yi',
  physics+';return {Run:h2,Race:eh,course:Pt,rules:is,pathSpeed:snowPathSpeed}')({}, {}, {}, {});
function tick(run, opts={}, rightX=0, rightY=0) {
  run.step({moveX:0,moveY:0,jump:false,btn:{},...opts}, rightX, rightY);
  for (const key of ['speed','s','x','h','vx','vy','landingIn','flip','spin'])
    assert(Number.isFinite(run[key]), key);
  for (const key of ['rebound','exitImpulse','queuedLip'])
    assert(Number.isFinite(run.control[key]) && run.control[key]>=0, key);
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
const enter=pathSpeed(turn);
tick(turn,{moveX:-1});
assert(turn.control.pump>.4 && pathSpeed(turn)>enter && pathSpeed(turn)<enter+.5);
assert(turn.vx>0 && turn.vx<Math.abs(mirror.vx));
let fastest=pathSpeed(turn);
for(let k=0;k<12;k++){
  const prev=pathSpeed(turn);
  tick(turn,{moveX:-1});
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
  let flight = false, min = Infinity, max = 0, target, lip, timed;
  for (let frame=0; frame<540; frame++) {
    const until = (course.ramps[i][0] - run.s) / run.speed * 60;
    tick(run,{jump:until > early && until <= early+holdFrames});
    if (run.air) {
      if (!flight) {
        target=run.touchS;
        lip=run.s;
        timed=run.popTimed;
        assert.equal(run.control.queuedLip,0);
      }
      flight = true;
      const speed = pathSpeed(run)*3.6;
      min = Math.min(min,speed);
      max = Math.max(max,speed);
    } else if (flight) {
      assert.equal(run.event,'land');
      assert(Math.abs(run.s-target)<.01, 'Practice marker missed landing');
      return {time:run.airTime,min,max,ring:run.ring,lip,timed,run};
    }
  }
  assert.fail('Failed to land ramp '+i);
}
for (const i of course.ramps.keys()) {
  const free = jump(i,0), pop = jump(i,45), buffered = jump(i,45,6);
  assert(pop.time > free.time);
  assert(pop.timed && buffered.timed && !free.timed);
  assert.equal(buffered.lip,pop.lip);
  assert.equal(buffered.time,pop.time);
  assert(pop.lip>=course.ramps[i][0] && pop.lip-course.ramps[i][0]<.5);
}
const early=jump(0,45,13);
assert(!early.timed && early.lip<course.ramps[0][0]-4);
// A single down-up gesture before the lip must survive buffering and
// must not fire a flip when the right stick remains forward.
const flick=new Run(false,0);
flick.ready=false;
for(let k=0;k<200 && !flick.air;k++) {
  const until=(course.ramps[0][0]-flick.s)*60/flick.speed;
  tick(flick,{},0,until>10 ? 0 : until>5 ? 1 : -1);
}
assert(flick.air && flick.popTimed && flick.h===course.ramps[0][3]);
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
assert(Math.abs(big.time-4.2)<.1 && big.min>65 && big.max>110);
assert(big.run.s-big.lip>80 && big.run.s-big.lip<90);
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
const race = new Race();
let first;
for (let i=0;i<9000 && !race.done;i++) {
  tick(race,{moveY:1});
  if (!first && race.event==='land') first = race.airTime;
}
assert(Math.abs(first-2.2)<.2 && race.done && race.splits.length===3);
assert(race.rivals.every(r=>Number.isFinite(r.s) && r.s>course.length*.7 && r.score>0));
console.log('Snowboard OK', {short:first.toFixed(2),big:big.time.toFixed(2),race:race.time.toFixed(2)});

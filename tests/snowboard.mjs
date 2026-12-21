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
  for (const key of ['speed','s','x','h','vy','landingIn','flip','spin'])
    assert(Number.isFinite(run[key]), key);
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
assert(turn.control.pump>.4 && pathSpeed(turn)>enter+1);
assert(turn.vx>0 && turn.vx<Math.abs(mirror.vx));
for(let k=0;k<12;k++)tick(turn,{moveX:-1});
assert(turn.vx<-10);
const tapping=coast();
for(let k=0;k<60;k++) {
  tick(tapping,{moveX:k%2 ? 1 : -1});
  assert.equal(tapping.control.pump,0);
  tick(brake,{moveY:-1});
}
assert(Math.abs(pathSpeed(brake)-5)<.01 && brake.control.skid>.98);

// Load the tail, spin, release and catch a half turn without a crash.
const spin=coast();
for(let k=0;k<24;k++)tick(spin,{jump:true});
tick(spin);
assert(spin.air);
for(let k=0;k<30;k++)tick(spin,{},1);
assert(spin.spin>205 && spin.spin<218);
for(let k=0;k<75 && spin.air;k++)tick(spin);
assert(spin.switchFoot && spin.event==='land' && spin.score>=180);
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
function jump(i, holdFrames) {
  const run = new Run(false,i);
  run.ready = false;
  let flight = false, min = Infinity, max = 0, target;
  for (let frame=0; frame<540; frame++) {
    const until = (course.ramps[i][0] - run.s) / run.speed * 60;
    tick(run,{jump:until > 1 && until <= 1+holdFrames});
    if (run.air) {
      if (!flight) target = run.touchS;
      flight = true;
      const speed = pathSpeed(run)*3.6;
      min = Math.min(min,speed);
      max = Math.max(max,speed);
    } else if (flight) {
      assert.equal(run.event,'land');
      assert(Math.abs(run.s-target)<.01, 'Practice marker missed landing');
      return {time:run.airTime,min,max,ring:run.ring};
    }
  }
  assert.fail('Failed to land ramp '+i);
}
for (const i of course.ramps.keys()) {
  const free = jump(i,0), pop = jump(i,45);
  assert(pop.time > free.time);
}
const big = jump(17,45);
assert(Math.abs(big.time-4.2)<.1 && big.min<42 && big.max>110);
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

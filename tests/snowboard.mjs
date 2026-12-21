// Run with Node 24, no browser or npm install required: node tests/snowboard.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {improveMotion} from '../assets/motion.js';
import {improveSnow} from '../assets/snow-physics.js';
import {improveCamera} from '../assets/snow-camera.js';
import {improveTrails} from '../assets/snow-trails.js';

// Exercise the real shipping simulation and check patch compatibility on bundle updates.
const bundle = readFileSync(new URL('../assets/index-CHTsBvHK.js', import.meta.url), 'utf8');
const code = improveTrails(improveCamera(improveSnow(improveMotion(bundle))));
function section(from, to) {
  const start = code.indexOf(from), end = code.indexOf(to, start);
  assert(start >= 0 && end > start, 'Bundle section changed: ' + from);
  return code.slice(start, end);
}
const physics = section('const qt={','const Ew=new jt;') +
  section('const Es=Ae.fixedDt','const Wx=["s","x"');
const {Run,Race,course,rules,pathSpeed} = Function('window','document','navigator','Yi',
  physics+';return {Run:h2,Race:eh,course:Pt,rules:is,pathSpeed:snowPathSpeed}')({}, {}, {}, {});
function tick(run, opts={}) {
  run.step({moveX:0,moveY:0,jump:false,btn:{},...opts});
  for (const key of ['speed','s','x','h','vy','landingIn','flip','spin'])
    assert(Number.isFinite(run[key]), key);
}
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
}
const race = new Race();
let first;
for (let i=0;i<9000 && !race.done;i++) {
  tick(race,{moveY:1});
  if (!first && race.event==='land') first = race.airTime;
}
assert(Math.abs(first-2.2)<.2 && race.done && race.splits.length===3);
assert(race.rivals.every(r=>Number.isFinite(r.s) && r.s>course.length*.7));
console.log('Snowboard OK', {short:first.toFixed(2),big:big.time.toFixed(2),race:race.time.toFixed(2)});

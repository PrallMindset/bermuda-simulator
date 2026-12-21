// Run with Node 24 after scripts/build-game.mjs. Exercise the generated
// game, including the selected terrain, scoring, steering and rival AI.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const code=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function section(a,b) {
  const start=code.indexOf(a), end=code.indexOf(b,start);
  assert(start>=0 && end>start,'Missing simulation section '+a);
  return code.slice(start,end);
}
const physics=section('const qt={','const Ew=new jt;')+
  section('const Es=Ae.fixedDt','const Wx=["s","x"');
const {Run,Race,snow,rules,tour,center,tangent,ground}=Function('window','document','navigator','Yi',
  physics+';return {Run:h2,Race:eh,snow:Pt,rules:is,tour:SnowTour,center:Jo,tangent:cl,ground:js}')({},{},{},{});

function tick(run,input={},spin=0) {
  run.step({moveX:0,moveY:0,jump:false,btn:{},...input},spin,0);
  assert(Number.isFinite(run.s+run.x+run.h+run.vx+run.vy+run.landingIn+run.spin));
  assert(Math.abs(run.x)<=snow.half-1 && run.speed>0);
}
function start(s,x,speed=28) {
  return Object.assign(new Run(true),{ready:false,s,x,speed,h:ground(s,x)});
}

const sectors=[
  [840,1770,2700],[990,2040,3060],[720,1500,2220],
  [1200,2490,3600],[1110,2220,3210],[870,1650,2460]
];
const original={length:snow.length,ramps:snow.ramps,gates:rules.gates,rails:rules.rails,field:rules.field};
assert.equal(tour.list.length,sectors.length);

function geometry(course) {
  assert.deepEqual(course.gates,sectors[course.index]);
  assert.equal(snow.length,course.gates[2]);
  assert.equal(rules.gates,course.gates);
  assert.equal(rules.rails,course.rails);
  assert.equal(snow.ramps,course.ramps);
  assert.equal(snow.rings,course.rings);
  assert.equal(snow.gravity,course.gravity);
  assert.equal(center(0),0);
  let rollers=0;
  // Include scenery and camera overscan. The tangent also determines
  // sideways momentum on a diagonal takeoff.
  for(let s=-34;s<=snow.length+85;s++) {
    assert(Math.abs(tangent(s))<=.75);
    assert(Math.abs((center(s+.01)-center(s-.01))*50-tangent(s))<1e-6);
    assert(Math.abs(tangent(s)-tangent(s-1))<.018);
    for(const x of [-32,32]) assert(course.ground(s,x)>=5 && course.ground(s,x)<=10);
    for(const x of [-12,0,12]) {
      const h=course.ground(s,x);
      assert(h>=0 && Math.abs(h-course.ground(s-1,x))<.19);
      if(h>.5) rollers++;
    }
  }
  assert(rollers>50);
  for(const s of course.gates) assert.equal(ground(s,0),0);
  for(const [s,x] of course.rings) {
    assert.equal(ground(s,x),0);
    assert(course.ramps.some(([lip,lane])=>lane===x && lip<s && s-lip<=36));
  }
  for(const [s,x] of course.pads) {
    assert.equal(ground(s,x),0);
    const run=start(s-2,x);
    for(let i=0;i<10 && run.s<s;i++) tick(run,{moveY:1});
    assert.equal(run.event,'snowBoost','Pad missed on '+course.name+' at '+s);
  }
  // The bars use one fixed height above the downhill plane. A camber
  // underneath a rail would bury it or make the approach float.
  for(const [from,to,x] of course.rails) for(let s=from;s<=to;s++)
    for(const lane of [x-rules.catchDistance,x,x+rules.catchDistance])
      assert.equal(ground(s,lane),0,'Blocked rail at '+s);
  assert(course.ramps.some(([a,x])=>course.ramps.some(([b,y])=>a===b && x!==y)));
}

// Sample both triangles in cells along a diagonal approach. Coordinates
// must use the mesh chord between successive down-course rows.
function checkFaces([lip,lane,width,,length]) {
  for(const row of [lip-length+1,lip-8,lip-1]) {
    for(let x=lane-width;x<lane+width;x++) {
      const a=ground(row,x),b=ground(row,x+1),c=ground(row+1,x+1),d=ground(row+1,x);
      for(const [u,v] of [[.28,.72],[.53,.44],[.96,.29]]) {
        const offset=(1-u)*center(row)+u*center(row+1)-center(row+u);
        const actual=ground(row+u,x+v+offset);
        const expected=a*(1-Math.max(u,v))+c*Math.min(u,v)+(u>v?d*(u-v):b*(v-u));
        assert(Math.abs(actual-expected)<1e-8,'Kicker mesh mismatch at '+lip+','+lane);
      }
      // The board uses a smooth normal across the same cell boundary.
      const derivative=dx=>(ground(row,x+dx,true)-ground(row,x,true))/dx;
      assert(Math.abs(derivative(.0001)-derivative(-.0001))<.001);
    }
  }
}

// Guide the rider with normal stick input. The steer target is just the
// centre of the chosen lane. There are no position edits during the run.
function rideJump(course,i,mode) {
  const [lip,x,,,length]=course.ramps[i];
  const boosted=mode==='boost', charge=mode!=='free';
  const rider=mode==='practice' ? new Run(false,i) : start(lip-length-26,x,boosted?snow.boost:28);
  rider.ready=false;
  if(boosted) rider.boost=100;
  let flight=false, lift=0, target=false;
  for(let k=0;k<480;k++){
    const ticks=(lip-rider.s)*60/rider.speed;
    const moveX=rider.air ?
      Math.max(-1,Math.min(1,(x-rider.x-rider.vx*.5)*.46)) :
      Math.max(-.72,Math.min(.72,(x-rider.x-rider.vx*.22)/5.5));
    const jump=charge && ticks>3 && ticks<=27;
    const spin=charge && rider.air && rider.airTime<.5 ? 1 : 0;
    tick(rider,{moveX,moveY:boosted?Math.sqrt(1-moveX*moveX):0,jump,btn:{x:boosted}},spin);
    if(rider.air) {
      if(!flight) {
        flight=true;
        assert(rider.s>=lip && rider.s-lip<.75);
        assert.equal(rider.popTimed,charge);
        assert(rider.h-rider.prev.h>snow.slope*(rider.s-rider.prev.s));
        lift=rider.vy;
      }
      target ||= rider.ring;
    } else if(flight) {
      assert.equal(rider.event,'land',course.name+' at '+lip+' '+mode);
      assert(rider.airTime>1.4 && rider.airTime<3.65);
      if(charge) assert.equal(rider.prev.spin,360);
      return {time:rider.airTime,ring:target,lift};
    }
  }
  assert.fail('No landing on '+course.name+' at '+lip);
}
function allJumps(course) {
  let passed=0;
  for(const [i,[lip,x,,rise]] of course.ramps.entries()) {
    assert(Number.isInteger(lip) && ground(lip,x)===rise);
    const free=rideJump(course,i,'free'), full=rideJump(course,i,'race');
    assert(full.time-free.time>.35 && full.lift>free.lift);
    const ring=course.rings.find(([s,lane])=>lane===x && lip<s && s-lip<=36);
    if(!ring) continue;
    const training=rideJump(course,i,'practice'), boost=rideJump(course,i,'boost');
    assert(full.ring && training.ring && boost.ring,'Ring unreachable at '+ring[0]+' on '+course.name);
    passed++;
  }
  assert.equal(passed,course.rings.length);
}

function wholeRace(course) {
  const race=new Race(), relaxed=start(0,0,snow.start), tricks=start(0,0,snow.start);
  assert.equal(race.rivals.length,5);
  const rails=new Set();
  for(let k=0;k<11000;k++) {
    if(!race.done) tick(race,{moveY:1});
    // Normally the results panel takes over when the player finishes.
    // Continue the same AI inputs to check every rider crosses the line.
    else for(const bot of race.rivals) if(!bot.done)bot.drive();
    for(const bot of race.rivals) {
      assert(Number.isFinite(bot.s+bot.h+bot.x+bot.speed+bot.score));
      assert(Math.abs(bot.x)<=snow.half-1);
      if(bot.rail>=0)rails.add(bot.rail);
    }
    if(!relaxed.done)tick(relaxed);
    if(!tricks.done) {
      const grab=tricks.air && tricks.airTime>.17 && tricks.landingIn>.45;
      tick(tricks,{moveY:1,btn:{x:true,lb:grab}},tricks.air && tricks.airTime<.5 && tricks.landingIn>.6?1:0);
    }
    if(race.done && relaxed.done && tricks.done && race.rivals.every(b=>b.done)) break;
    assert(!race.fall && !relaxed.fall,'Unavoidable crash on '+course.name);
  }
  for(const run of [race,relaxed,tricks,...race.rivals]) {
    assert(run.done && run.s===course.length);
    assert(run.time>course.length/44 && run.time<course.length/18);
  }
  assert(race.splits.length===3 && race.splits[0]<race.splits[1] && race.splits[1]<race.splits[2]);
  assert.equal(race.splits[2],race.time);
  assert(race.rivals.every(bot=>bot.score>0));
  assert.equal(rails.size,course.rails.length,'Unused AI rail on '+course.name);
  assert(tricks.score>0 && tricks.time<race.time);
  assert(tricks.time<Math.min(...race.rivals.map(r=>r.time)),'Unbeatable field on '+course.name);
  console.log(course.name,course.length+' m',course.ramps.length+' jumps',course.rings.length+' rings',
    rails.size+' rails',tricks.time.toFixed(2)+' s with tricks',race.time.toFixed(2)+' s straight');
}

for(let i=0;i<sectors.length;i++){
  const course=tour.set(i);
  geometry(course);
  course.ramps.forEach(checkFaces);
  allJumps(course);
  wholeRace(course);
}

// A venue swap must not invalidate an AI input still in flight.
tour.set(0);
const leaving=new Race().rivals[3];
leaving.drive();
tour.set(2);
leaving.drive();
assert(Number.isFinite(leaving.s));

tour.set(1);
for(const side of [-1,1]) {
  const rider=start(1278,0,30);
  let pump=0,high=0;
  for(let k=0;k<180;k++) {
    tick(rider,{moveX:k<95?side:0});
    high=Math.max(high,rider.h);
    pump=Math.max(pump,rider.control.pump);
  }
  assert(high>3 && rider.x*side<16 && pump>.55,'Pipe exit did not carry');
}

tour.set(-1);
assert.equal(tour.current,null);
assert.equal(snow.length,original.length);
assert.equal(snow.ramps,original.ramps);
assert.equal(rules.gates,original.gates);
assert.equal(rules.rails,original.rails);
assert.equal(rules.field,original.field);
assert.equal(center(123),46*Math.sin(123/87)-15*Math.sin(123/42));
console.log('Tour and legacy restoration OK');

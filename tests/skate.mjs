// Run with Node 24 from the repository. Uses the same Rapier world as the game.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {z as rapier} from '../assets/rapier-DF-pmKUu.js';
await rapier.init();
// Test exactly the module that the release loads.
const code = readFileSync(new URL('../assets/bermuda-game.js', import.meta.url),'utf8');
function part(start,end) {
  const i=code.indexOf(start), j=code.indexOf(end,i);
  assert(i>=0 && j>i,start);
  return code.slice(i,j);
}
const src = part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+part('const yr={','function Cj(')
  +part('const lr=$t.grind','function gA(')+part('const Df=qt.height/2','const pY=Math.round')
  +'class Session{'+part('skateCharge=0;skateBtn={};','get skateState()')
  +part('skateReset(){this.skateCharge=', 'skateBail(){this.combo.fail()')
  +'skateBail(){this.bailed=true}}';
// Include the remote pose and the same heading and flags used in a city update.
const guest = part('const op=()=>','const Or={ride:')+part('const ga=op()', 'class wu{')
  +part('class Ij{','const Uv=.45')
  +'class Guest{'+part('prepareRemoteSkate=(t,e)=>', 'updateDuel(t){')+'}'
  +'function snapshot(s){const i={};'+part('i.facing=s.facing+(s.skating',',i.state=s.state')
  +';i.fx='+part('(this.player.skating?64|', '|(this.outfitOn?128:0)')+';return i}';
const node=()=>({style:{},appendChild(){}});
// Build the actual city park, including its world transform, trimesh and
// coping. Only the decorative sign texture needs a DOM canvas.
const park=part('function Ve(', 'function Iw(')+part('const Ge=$t.park','function lH()')
  +'function lH(){return new Ct}'+part('const k0=a=>','const k3=Rx');
const {World,Rider,Session,Tricks,Score,Balance,Manual,dt,Guest,snapshot,op,wW,Hud,dH,v1,vf,Ge}=Function('window','document','navigator','Yi',
  src+guest+park+';return {World:Xj,Rider:uY,Session,Tricks:lA,Score:_j,Balance:Sj,Manual:Ej,dt:Ae.fixedDt,Guest,snapshot,op,wW,Hud:Ij,dH,v1,vf,Ge}')(
    {},{body:node(),createElement:node},{},rapier);
const physics=new World();
physics.addBox(0,-.25,0,85,.25,100);
// One real rail and a bank at 30 degrees on separate lines.
physics.addBox(10,.46,1,.04,.04,6);
physics.addBox(37,1.44,0,4,.06,2,0,Math.PI/6);
physics.step();
function setup({x=0,z=-12,y=0,angle=0,speed=8}={}) {
  const p=new Rider(physics);
  p.skating=true; p.facing=angle; p.resetRide();
  p.teleport(x,y,z); p.grounded=true; p.skateSpeed=speed;
  const game=Object.assign(new Session(),{
    player:p,skateTricks:new Tricks(),combo:new Score(),balance:new Balance(),manualIn:new Manual(),
    skateLand:0,skateOllies:0,sound:{skid(){},play(){}},duel:{noteAction(){}}
  });
  physics.step();
  function tick(btn={},moveX=0,moveY=0) {
    game.inState={moveX,moveY,btn};
    p.step(game.inState,0);
    game.stepSkate(dt);
    physics.step();
    assert([p.feetY,p.skateDir,p.skateSpeed,p.airSpin,p.vel.y,p.touchGrade,p.touchTime,p.launchGrade].every(Number.isFinite));
    assert(!game.bailed);
  }
  return {game,p,tick};
}
function jump(hold,keys={},options={}) {
  const {game,p,tick}=setup(options);
  let peak=0, time=0,grab=0,flip=false;
  for(let k=0;k<hold+100;k++){
    const air=!p.grounded;
    tick({a:k<hold, x:air&&keys.x&&!flip,rt:air&&keys.rt,rb:air&&keys.rb&&time<.265},
      air?keys.dirX||0:0,air?keys.dirY||0:0);
    if(p.grounded && p.ollies) break;
    if(p.grounded) continue;
    time+=dt;
    peak=Math.max(peak,p.feetY-(options.y||0));
    if(game.skateGrab)grab=game.skateGrab.id;
    flip ||= game.skateTricks.busy;
  }
  assert(p.grounded && p.ollies===1 && p.landCount===1);
  assert(!game.skateGrab && !game.skateTricks.busy);
  return {time,peak,flip,grab,points:game.combo.sum,speed:p.skateSpeed,fakie:p.fakie,error:p.landingError};
}
const tap=jump(2), loaded=jump(32), kick=jump(24,{x:true}), spin=jump(32,{rb:true});
const bank=jump(30,{}, {x:31,z:0,angle:Math.PI/2,speed:10});
console.log('Air time in seconds (tap, charged, bank)', ...[tap,loaded,bank].map(r=>r.time.toFixed(2)));
assert(bank.time>1&&bank.time<1.38);
assert(tap.time<loaded.time && loaded.peak>1.5 && loaded.time>.77);
assert(kick.flip && kick.points===100);
assert(spin.fakie && spin.error<.18);
for (const [dirX,dirY,grab] of [[0,0,1],[-1,0,2],[1,0,3],[0,1,4],[0,-1,5]]) {
  const result=jump(32,{rt:true,dirX,dirY});
  assert.equal(result.grab,grab);
  assert(result.points>140);
}
for (const [angle,kind] of [[0,'50-50 Grind'],[.47,'Boardslide'],[-.48,'Boardslide']]) {
  const {game,p,tick}=setup({x:10,z:-3,angle});
  for(let i=0;i<32;i++)tick({y:true});
  assert.equal(p.grind.title,kind);
  assert(p.grind.edge && Math.abs(p.pos.x-10)<.01);
  assert(Math.abs(p.grind.yaw-(angle?Math.sign(angle)*Math.PI/2:0))<.02);
  const {facing,fx}=snapshot.call(game,p);
  const peer=Object.assign(new Guest(),{player:p});
  const remote={foe:{skate:op()},src:{facing,pos:p.pos,speed:p.speed},fx,car:-1,sk:wW(op())};
  for(let i=0;i<15;i++) peer.prepareRemoteSkate(remote,dt);
  assert(remote.foe.skate.rail>.95 && remote.sk.length===12);
  assert(Math.abs(facing-p.skateDir-p.grind.yaw)<.01);
  const hud=new Hud();
  hud.update(dt,true,kind,p.grind.balance,false,false,false,0,true);
  assert(hud.bal.style.transform.includes('rotate(90deg)'));
  hud.update(dt,true,'Manual',0,false,false,false,0,false);
  assert.equal(hud.bal.style.transform,'none');
  for(let i=0;i<11;i++)tick({a:i<8,y:true});
  assert(!p.grind.edge && !p.grounded);
  assert(game.combo.sum>100 && game.combo.entries[0].name===kind);
}
const start=setup({speed:0,z:0});
start.tick({},0,1);
assert(start.p.pos.z>.01);
for(let i=1;i<60;i++)start.tick({},0,1);
assert(start.p.skateSpeed>9.6 && start.p.skateSpeed<10.8);
for(let i=60;i<120;i++)start.tick({},0,1);
console.log('Pushes, m/s and m after 2 seconds',start.p.pushes,start.p.skateSpeed.toFixed(2),start.p.pos.z.toFixed(2));
assert(start.p.skateSpeed>12 && start.p.skateSpeed<=13.4 && start.p.pos.z>18);
for(let i=0;i<60;i++)start.tick({},0,-1);
assert(start.p.skateSpeed<.1 && start.p.braking===1);
function turn(speed) {
  const {p,tick}=setup({x:-15,z:-20,speed});
  for(let i=0;i<30;i++)tick({lt:true},1);
  const angle=-p.skateDir*180/Math.PI;
  for(let i=0;i<10;i++)tick({lt:true});
  assert(Math.abs(p.steer)<.02 && Math.abs(p.skateDir-p.facing)<.02);
  return angle;
}
const slow=turn(3), fast=turn(12);
assert(slow>85 && slow<100 && fast>55 && fast<65);
// No false wall hit on level pavement, even during a tight sustained skid.
const slide=setup({x:-12,z:-10,speed:12});
for(let i=0;i<80;i++) {
  slide.tick({y:true},1,1);
  assert(slide.p.slide && !slide.p.blocked && slide.p.speed>3);
}
assert(slide.p.skateSpeed<5);
// X can be tapped slightly before release and still trigger the kickflip.
const queued=setup({x:-8});
for(let i=0;i<25;i++)queued.tick({a:i<22,x:i===13});
assert.equal(queued.game.skateTricks.kind,'kickflip');
const line=setup({x:-10});
for(let i=0;i<32;i++)line.tick({a:i<22});
for(let i=0;i<6;i++)line.tick({},1);
assert(line.p.skateDir<-.075 && line.p.airSpin===0);
const target=line.p.skateDir;
for(let i=0;i<8;i++)line.tick({rt:true},-1);
assert(line.p.skateDir===target && line.p.airSpin===0);
// Whole circles on a clear floor used to register zero-speed frames.
for(let start=1;start<=8;start++){
  const {p,tick}=setup({x:-30,z:-30,angle:start*.514,speed:9});
  for(let k=0;k<900;k++){
    tick({},.64+.23*Math.sin(k*.037),.67);
    assert(p.speed >= .6*p.skateSpeed, 'Unexpected stop on level ground');
  }
}
// Glancing off a facade redirects the board along its tangent. The checked
// follow-up sweep for flat contacts must never advance through a wall.
physics.addBox(-35,1,1,.05,1,15);
physics.step();
const wall=setup({x:-36,z:-8,speed:9,angle:.5});
for(let i=0;i<60;i++){
  wall.tick({lt:true});
  assert(wall.p.pos.x < -35.39);
}
assert(wall.p.skateSpeed>7 && Math.abs(wall.p.skateDir)<.1);
console.log('Half-second carve at 3 and 12 m/s (deg), wall exit m/s',slow.toFixed(1),fast.toFixed(1),wall.p.skateSpeed.toFixed(2));
// Spot a held rotation before touchdown without aligning in a single frame.
for (const [hold,turns] of [[2,2],[8,2],[24,3]]) {
  const {p,tick}=setup({x:-6,z:-40});
  for(let i=0;i<100 && !p.landCount;i++) {
    const spin=p.airSpin;
    tick({a:i<hold,rb:!p.grounded});
    assert(Math.abs(p.airSpin-spin)<=13.26*dt);
  }
  assert.equal(p.landCount,1);
  assert(Math.abs(p.airSpin-Math.PI*turns)<.15 && p.cleanLanding);
}
// X and A released shortly before contact apply to the next ollie, once.
{
  const {p,tick,game}=setup({x:-7,z:-30});
  let released=false, linked=false;
  for(let i=0;i<170;i++) {
    const prepare=p.ollies===1 && p.vel.y<0 && !released;
    const release=prepare && p.touchTime<.14;
    tick({a:i<24||prepare&&!release,x:release});
    released ||= release;
    linked ||= p.ollies===2 && game.skateTricks.kind==='kickflip';
  }
  assert(linked && p.ollies===2 && p.landCount===2);
}
dH(physics,true);
physics.step();
function runBowls(charge) {
  const {p,tick,game}=setup({...vf(-7,13.5),y:Ge.floor+v1(-7,13.5),angle:Math.PI+Ge.yaw,speed:7});
  let air=0, peak=0, trick=false, grade=0, vertical=0;
  for(let k=0;k<(charge?145:190);k++) {
    const steer=charge?0:.97*Math.max(0,Math.min(1,(k-104)/12));
    tick({x:k===59,a:charge && k<59},steer,Math.sqrt(1-steer*steer));
    if (!p.grounded) {
      assert(k>50 && k<140 && p.launchGrade>.3 && p.touchTime>0);
      if (p.touchTime<.15) grade=p.touchGrade;
      vertical=-p.vel.y;
      air+=dt;
      peak=Math.max(peak,p.feetY-Ge.floor);
      trick ||= game.skateTricks.kind==='impossible';
    } else if (p.landCount && !charge) {
      // Land tangent to the opposite bank, then carve the wall. A committed
      // turn must never be treated as another automatic launch or a spin.
      assert(grade<-.4 && p.skateSpeed>10 && vertical>7 && p.impact<3.6 && p.airSpin===0);
    }
  }
  assert(trick && p.landCount===1 && p.grounded && p.ollies===Number(charge));
  return {air,peak};
}
const flow=runBowls(false), high=runBowls(true);
assert(flow.air>.55 && flow.air<.78 && flow.peak>2.05);
assert(high.air>1.1 && high.air<1.32 && high.peak>4);
console.log('Bowl transfer in seconds (rolling, charged)',flow.air.toFixed(2),high.air.toFixed(2));
// A fast oblique line over a shallow seam used to flash one airborne frame,
// triggering a spurious landing sound and interrupting the push.
{
  const {p,tick}=setup({...vf(-6.8,32.8),y:Ge.floor+v1(-6.8,32.8),
    angle:Math.PI+Ge.yaw+20*Math.PI*2/27,speed:17});
  for(let i=0;i<17;i++) tick({},0,1);
  assert(p.grounded && p.landCount===0);
}
physics.world.free();

// Run with Node 24 from the repository. Uses the same Rapier world as the game.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {z as rapier} from '../assets/rapier-DF-pmKUu.js';
import {improveMotion} from '../assets/motion.js';
import {improveSkate} from '../assets/skate-physics.js';
import {improveSkateCamera} from '../assets/skate-camera.js';
await rapier.init();
const raw = readFileSync(new URL('../assets/index-CHTsBvHK.js', import.meta.url),'utf8');
const code = improveSkateCamera(improveSkate(improveMotion(raw)));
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
const {World,Rider,Session,Tricks,Score,Balance,Manual,dt,Guest,snapshot,op,wW,Hud}=Function('window','document','navigator','Yi',
  src+guest+';return {World:Xj,Rider:uY,Session,Tricks:lA,Score:_j,Balance:Sj,Manual:Ej,dt:Ae.fixedDt,Guest,snapshot,op,wW,Hud:Ij}')(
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
    assert([p.feetY,p.skateDir,p.skateSpeed,p.airSpin,p.vel.y].every(Number.isFinite));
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
const start=setup({speed:0});
for(let i=0;i<120;i++)start.tick({},0,1);
console.log('Pushes, speed after 2 seconds',start.p.pushes,start.p.skateSpeed.toFixed(2));
assert(start.p.skateSpeed>8 && start.p.skateSpeed<11);
for(let i=0;i<120;i++)start.tick({},0,-1);
assert(start.p.skateSpeed<.1);
physics.world.free();

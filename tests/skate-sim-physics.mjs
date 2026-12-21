// Feed fixed-step skate gestures to the built game and its actual Rapier world.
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
const {World,Rider,Session,Tricks,Score,Balance,Manual,dt}=Function('window','document','navigator','Yi',
  part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+
  part('const yr={','function Cj(')+part('const lr=$t.grind','function gA(')+
  part('const Df=qt.height/2','const pY=Math.round')+
  'class Session{'+part('skateCharge=0;skateBtn={};','get skateState()')+
  part('skateReset(){this.skateCharge=', 'skateBail(){this.combo.fail()')+
  'skateBail(){this.bailed=true}}'+
  'return {World:Xj,Rider:uY,Session,Tricks:lA,Score:_j,Balance:Sj,Manual:Ej,dt:Ae.fixedDt}'
)({},{},{},rapier);
const world=new World();
world.addBox(0,-.25,0,85,.25,100);
world.addBox(10,.46,1,.04,.04,6);
world.step();
function setup(speed=7,rail=false) {
  const p=new Rider(world);
  p.skating=true;
  p.facing=0;
  p.resetRide();
  p.teleport(rail?10:0,0,-3);
  p.grounded=true;
  p.skateSpeed=speed;
  world.step();
  const game=Object.assign(new Session(),{
    player:p,skateTricks:new Tricks(),combo:new Score(),balance:new Balance(),manualIn:new Manual(),
    skateLand:0,skateOllies:0,sound:{skid(){},play(){}},duel:{noteAction(){}}
  });
  function tick(state={},frames=1) {
    for(let i=0;i<frames;i++) {
      game.inState={sim:true,moveX:0,moveY:0,btn:{},...state};
      p.step(game.inState,0);
      game.stepSkate(dt);
      world.step();
      assert(!game.bailed);
      assert([p.feetY,p.skateDir,p.skateSpeed,p.airSpin,p.vel.y,p.touchTime].every(Number.isFinite));
    }
  }
  return {game,p,tick};
}

for (const foot of [1,-1]) {
  const {p,tick}=setup(0);
  tick({moveY:1},60);
  assert.equal(p.pushes,0);
  assert.equal(p.skateSpeed,0);
  tick({pushFoot:foot});
  assert(p.pushT>0 && p.pushFoot===foot && p.skateSpeed>0);
  tick({},44);
  assert(p.pushT===0 && p.pushes===1 && p.skateSpeed>2.5);
  const speed=p.skateSpeed;
  tick({moveY:1},80);
  assert(p.pushes===1 && p.skateSpeed<speed);
  tick({pushFoot:-foot},90);
  assert(p.pushFoot===-foot && p.pushes>=4 && p.skateSpeed>9);
  tick({moveY:-1},70);
  assert.equal(p.skateSpeed,0);
  p.resetRide();
  assert.equal(p.pushFoot,0);
}
{
  const {p,tick}=setup(0);
  tick({pushFoot:1});
  tick({},11);
  tick({pushFoot:-1});
  assert.equal(p.pushFoot,1);
  tick({},26);
  assert(p.pushes===2 && p.pushFoot===-1);
  tick({},50);
  assert(p.pushes===2 && !p.pushT);
}
{
  const {game,p,tick}=setup();
  tick({nollie:true,btn:{a:true}},18);
  assert(game.skateCharge>0 && p.nollie);
  tick({},6);
  assert(p.grounded && !p.ollies && !p.nollie && !p.popV && !game.skateCharge);
  tick({moveY:1},3);
  tick({moveY:-1},3);
  tick({moveY:1},3);
  assert(!p.manual && !game.manualIn.want);
  for (const sign of [1,-1]) {
    tick({simManual:sign},22);
    assert(p.manual && game.skateManual===sign);
    tick();
    assert(!p.manual && game.combo.text.includes(sign>0?'Manual':'Nose Manual'));
  }
  tick({},20);
  assert(game.combo.total>0);
}
for (const sign of [1,-1]) {
  function balance(simPressure,moveY=0) {
    const {game,tick}=setup();
    tick({simManual:sign,simPressure,moveY},20);
    return game.balance.value;
  }
  const centre=balance(.5);
  assert((balance(.32)-centre)*sign>.2);
  assert((balance(.66)-centre)*sign<-.2);
  const {p,game,tick}=setup();
  tick({simManual:sign,simPressure:.52},300);
  assert(p.manual && game.skateManual===sign && Math.abs(game.balance.value)<.3);
  const assist=setup();
  assist.tick({simManual:sign,simPressure:.60,moveY:sign},300);
  assert(assist.p.manual && Math.abs(assist.game.balance.value)<.3);
}
{
  const {p,game,tick}=setup();
  tick({nollie:true,btn:{a:true}},25);
  const charge=game.skateCharge;
  for(let i=0;i<180;i++) {
    tick({nollie:true,btn:{a:true}});
    assert(p.crouching && p.nollie && game.skateCharge===charge && !p.pushT && p.grounded);
  }
  tick({nollie:true,simPop:true});
  tick({moveX:1},31);
  assert(!p.grounded && p.airSpin===0 && Math.abs(p.skateDir)<.2);
}
function jump(nollie,frames,dir) {
  const {game,p,tick}=setup();
  tick({nollie,btn:{a:true}},frames);
  tick({nollie,simPop:true,btn:{x:!!dir},trickDir:dir});
  let peak=0,air=0;
  for (let k=0;k<70;k++) {
    tick();
    if (p.grounded) break;
    assert.equal(p.nollie,nollie);
    peak=Math.max(peak,p.feetY);
    air+=dt;
  }
  assert(p.grounded && !p.nollie && p.ollies===1 && p.landCount===1);
  assert.equal(game.combo.text.includes('Nollie'),nollie);
  if (dir) assert(game.combo.text.includes(dir==='dl'?'360 Flip':'Kickflip'));
  return {peak,air};
}
const tap=jump(false,0), max=jump(false,30), nose=jump(true,30);
assert(tap.peak<nose.peak && nose.peak<max.peak && max.peak>1 && max.peak<1.4);
for (const nollie of [true,false]) {
  for (const dir of ['n','dl']) jump(nollie,0,dir);
}
for (const [btn,moveX,moveY,name] of [
  [{lt:true},0,0,'Melon'],[{rt:true},0,0,'Indy'],[{lt:true},1,0,'Mute'],
  [{lt:true},0,1,'Nosegrab'],[{rt:true},0,-1,'Tailgrab']
]) {
  const {game,p,tick}=setup();
  tick({simPop:true});
  tick({btn,moveX,moveY},14);
  assert.equal(game.skateGrab?.name,name);
  assert.equal(p.airSpin,0);
  tick({},22);
  assert(p.grounded && !game.skateGrab && game.combo.text.includes(name));
}
{
  const {game,tick}=setup();
  tick({simPop:true});
  tick({btn:{lt:true}},8);
  tick({btn:{lt:true,rt:true}});
  assert.equal(game.skateGrab.name,'Melon');
  tick({btn:{rt:true}});
  assert.equal(game.skateGrab.name,'Indy');
}
{
  const {p,game,tick}=setup();
  tick({simPop:true,btn:{x:true},trickDir:'n'});
  tick({btn:{lt:true}},8);
  assert(game.skateTricks.busy && !game.skateGrab);
  for(let i=0;i<50 && p.touchTime>.11;i++) tick();
  tick({simPop:true,nollie:true,btn:{x:true},trickDir:'dl'});
  assert(p.queuedPop>0 && !p.nollie);
  tick({},11);
  assert(p.ollies===2 && p.nollie && game.skateTricks.kind==='tre');
  tick({simManual:-1},32);
  assert(p.grounded && !p.nollie && game.skateManual===-1);
}
{
  const {p,game,tick}=setup(8,true);
  tick({btn:{y:true}},18);
  assert(p.grind.edge);
  tick({simPop:true,nollie:true,btn:{y:true,x:true},trickDir:'n'});
  tick({btn:{y:true}},3);
  assert(!p.grind.edge && !p.grounded && p.nollie && game.skateTricks.busy);
  tick({},39);
  assert(p.grounded && !p.nollie && game.combo.text.includes('Kickflip'));
}
for (const shoulder of ['lb','rb']) {
  const {p,tick}=setup();
  tick({simPop:true});
  tick({btn:{[shoulder]:true}},14);
  tick({},20);
  assert(p.fakie && p.landingError<.15);
}
{
  // Isolate the same quarter-pipe controller from park clutter.
  world.quarter={x:0,y:0,z:0,s:0,c:-1,yaw:0};
  const {p,game,tick}=setup(10);
  tick({btn:{a:true},nollie:true},14);
  tick({simPop:true,nollie:true,btn:{x:true},trickDir:'l'});
  for(let i=0;i<140 && !p.landCount;i++) {
    tick();
    if (!p.grounded) assert(p.nollie);
  }
  assert(p.grounded && p.vert?.phase==='down' && !p.nollie);
  assert(p.ollies===1 && game.combo.text.includes('Nollie') && game.combo.text.includes('Heelflip'));
}
console.log('Sim skate pop heights (tap, charged ollie, charged nollie)',...[tap,max,nose].map(j=>j.peak.toFixed(2)));

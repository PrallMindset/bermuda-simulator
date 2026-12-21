// Exercise the fixed-step controller and the released geometry with real Rapier.
// The same right-stick gestures as on flat ground transfer weight between trucks.
import assert from 'node:assert/strict';
import {setup} from './board-input.mjs';

function run({angle=0,z=-4,curve=false,speed=8}={}) {
  const {game,gamepad,press,physics,draw}=setup(true);
  const {World,Rider,Score,Balance,Manual,Tricks,dt}=physics;
  const world=new World();
  world.addBox(0,-.25,0,45,.25,45);
  if(curve){
    world.edges.add(0,.39,-2,0,.39,0);
    world.edges.add(0,.39,0,1.44,.65,3.8);
  } else world.addBox(0,.46,7,.04,.04,8);
  world.step();
  const p=new Rider(world);
  p.skating=true;
  p.facing=angle;
  p.resetRide();
  p.teleport(0,0,z);
  p.grounded=true;
  p.skateSpeed=speed;
  const actions=[];
  Object.assign(game,{player:p,skateTricks:new Tricks(),combo:new Score(),balance:new Balance(),manualIn:new Manual(),
    skateLand:0,skateOllies:0,sound:{skid(){},play(){}},duel:{noteAction(name){actions.push(name)}}});
  world.step();
  press(3,true);
  function step(pressure=0,count=1) {
    gamepad.axes[3]=pressure;
    for(let i=0;i<count;i++){
      draw(dt);game.input.sample(game.inState);
      p.step(game.inState,0);game.stepSkate(dt);world.step();
      assert([p.feetY,p.skateDir,p.skateSpeed,p.airSpin,p.vel.y,p.grind.yaw,p.grade].every(Number.isFinite));
    }
  }
  return {game,p,step,press,free:()=>world.world.free(),actions};
}
for(const side of [-1,1]){
  const {p,game,step,press,free}=run();
  let rise=0;
  for(let i=0;i<42;i++){
    const y=p.feetY;
    step(.5*side);
    rise=Math.max(rise,p.feetY-y);
  }
  assert(p.grind.edge && p.ollies===1 && p.skateSpeed>7 && rise<.09);
  assert.equal(p.grind.title,side>0?'5-0 Grind':'Nosegrind');
  assert.equal(p.grind.axle,side);
  assert.equal(p.manual,false);
  step(.5*side,13);
  step(0,17);
  assert.equal(p.grind.axle,0);
  assert.equal(p.grind.title,'50-50 Grind');
  step(-side*.5,19);
  assert.equal(p.grind.axle,-side);
  press(3,false);
  step(0);
  const sequence=game.combo.entries.map(e=>e.name);
  assert.deepEqual(sequence,side>0?['5-0 Grind','50-50 Grind','Nosegrind']:['Nosegrind','50-50 Grind','5-0 Grind']);
  assert(game.combo.entries.every(e=>e.points>0));
  assert(!p.grind.edge);
  free();
}
{
  const {p,game,step,press,free}=run({z:0});
  press(3,false);step(.5,11);press(3,true);
  step(.5,32);
  step(1,10);
  assert.equal(p.grind.axle,1);
  step(-1,4);
  assert(!p.grind.edge && !p.grounded);
  assert.deepEqual(game.combo.entries.map(e=>e.name),['5-0 Grind']);
  free();
}
for (const angle of [.49,-.49]){
  const {p,step,free}=run({angle,z:0});
  step(.5,24);
  assert(p.grind.edge && p.grind.title==='Boardslide' && !p.grind.axle);
  free();
}
{
  const {p,step,free}=run({z:-1.6,speed:5.2,curve:true});
  let turn=0,grade=0;
  for(let i=0;i<42;i++){
    const dir=p.skateDir,old=p.grade;
    step();
    assert(p.grind.edge);
    turn=Math.max(turn,Math.abs(p.skateDir-dir));
    grade=Math.max(grade,Math.abs(p.grade-old));
  }
  assert(p.skateDir>.35 && p.grade>.06 && turn<.11 && grade<.022);
  console.log('Rail bend, max yaw and incline step in degrees',
    ...[p.skateDir,turn,grade].map(a=>(a*180/Math.PI).toFixed(2)));
  free();
}

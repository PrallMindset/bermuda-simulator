// Feed the shipped WebAudio graph with real Rapier jumps and scripted
// contacts. Inspect gains and one-shot routing with a silent audio clock.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setup} from './board-input.mjs';
const code=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(first,next) {
  const i=code.indexOf(first),j=code.indexOf(next,i);
  assert(i>=0 && j>i,first);
  return code.slice(i,j);
}
const Engine=Function('Ds','$t','hp','Pt',
  part('class EK{','function TK(')+part('class RK{','rainGain=null;waterGain=null;waterLast=0;')+'}return RK'
)({skateRide:.8,skateLoop:6.5,wheelNoise:.073,contactGrace:.075,ambience:.01},
  {flip:{release:.09,catch:.84}},{wind:.1,rail:.12},{boost:44});
const param=()=>({
  value:0,
  setTargetAtTime(v,t,tc){assert(Number.isFinite(v+t+tc)&&tc>0);this.value=v}
});
const node=()=>({gain:param(),pan:param(),frequency:param(),Q:param(),playbackRate:param(),
  connect(v){this.dest=v;return v},start(){}});
const sfx=node(),hits=[],samples=[];
let sources=0;
const noop=()=>{};
const sound=Object.assign(new Engine(),{
  ctx:{currentTime:0,createGain:node,createBufferSource(){sources++;return node()},
    createBiquadFilter:node,createStereoPanner:node},
  master:{},noise:{},amb:node(),bus:{sfx},wheels:node(),
  buffer:async()=>({}),sample(...args){samples.push(args)},
  tone(...args){hits.push(args)},burst(...args){hits.push(args)},
  updateRain:noop,updateWater:noop,updateEngine:noop,updateDrone:noop,updateMusic:noop
});
const pose={air:false,trick:-1,planted:false};
function frame(p,playing=true,snow) {
  sound.ctx.currentTime+=1/60;
  sound.update({playing,skate:!!p,deckPose:p&&pose,deckRider:p,lt:false,snow,
    railSpeed:p?.grind.edge?p.skateSpeed:0,landCount:p?.landCount||0,
    speed:p?.skateSpeed||0,grounded:!!p?.grounded,glitch:0},1/60);
  return sound.downhill.mix;
}
function muted() {
  assert(sound.downhill.levels.every(l=>l.gain.value===0));
  assert.equal(sound.ride.g.gain.value,0);
  assert.equal(sound.wheels.gain.value,0);
}

const rider={grounded:true,skateSpeed:10,grind:{}};
frame(rider);
await Promise.resolve();
const mix=frame(rider);
assert(sound.ride.g.gain.value>0);
assert.equal(sound.ride.g.dest,sfx);
for(const l of sound.downhill.levels)assert(l.dest===sfx || l.dest.dest===sfx);
assert.equal(mix.edge+mix.base+mix.metal,0);
const level=sound.ride.g.gain.value;
const allocated=sources;
Object.assign(rider,{slip:.08,steer:.82});
frame(rider);
const turn=mix.edge;
assert(turn>0 && mix.pan>0);
Object.assign(rider,{slide:true,skidLoad:1});
frame(rider);
assert(mix.edge>turn && sound.ride.g.gain.value<level);
Object.assign(rider,{slide:false,skidLoad:0,slip:0,steer:0,contactLoad:.8});
frame(rider);
assert(mix.base>0);
rider.grounded=false;
frame(rider);muted();
rider.grounded=true;
Object.assign(rider.grind,{edge:{},across:1,axle:0,balance:.2});
for(let i=0;i<60;i++)frame(rider);
assert.equal(sound.ride.g.gain.value,0);
assert(mix.base>0 && mix.edge>0 && mix.metal===0);
assert.deepEqual(hits.map(h=>h[1]),[980,251]);
frame(rider,false);muted();
frame(rider);
assert.equal(hits.length,2,'no new contact on resume');
rider.grind.edge=null;
frame(rider);
Object.assign(rider.grind,{edge:{},across:0,axle:0});
frame(rider);
assert(mix.metal>mix.base && mix.edge===0);
assert.deepEqual(hits.slice(2).map(h=>h[1]),[3800,1350]);
rider.grind.axle=1;
frame(rider);
assert.equal(hits.length,4,'no second hit during a weight transfer');
rider.grind.edge=null;
frame(rider);
rider.grind.edge={};
for(let i=0;i<120;i++)frame(rider);
assert.deepEqual(hits.slice(4).map(h=>h[1]),[3800,1630]);
assert.equal(sources,allocated,'loop nodes are reused');
sound.setLevel('sfx',0);assert.equal(sfx.gain.value,0);
frame(null);muted();
frame(null,true,{rail:1,speed:22,vx:0});assert.equal(mix.metal,.06);
frame(null);muted();
sound.setLevel('sfx',1);assert.equal(sfx.gain.value,1);

// Use the live fixed-step controller to exercise the sample gate. The
// board first lands on the ground, then catches a rail from above.
function drop(y,rail) {
  const {game,physics}=setup(true);
  const {World,Rider,Score,Balance,Manual,Tricks,dt}=physics;
  const world=new World();
  world.addBox(0,-.25,0,20,.25,40);
  if(rail)world.addBox(0,.46,0,.04,.04,12);
  world.step();
  const p=new Rider(world);
  p.skating=true;p.resetRide();p.teleport(0,y,-5);p.grounded=false;p.skateSpeed=7;
  Object.assign(game,{player:p,sound,skateTricks:new Tricks(),combo:new Score(),
    balance:new Balance(),manualIn:new Manual(),skateLand:0,skateOllies:0,
    duel:{noteAction(){}},inState:{moveX:0,moveY:0,sim:true,btn:{y:rail}}});
  samples.length=hits.length=0;
  let frames=0;
  while((!p.grounded||frames<46)&&frames++<130) {
    p.step(game.inState,0);game.stepSkate(dt);world.step();
    pose.air=!p.grounded;
    frame(p);
  }
  assert(p.grounded && p.landCount===1);
  assert.equal(!!p.grind.edge,rail);
  world.world.free();
  if(rail){
    assert.equal(samples.length,0,'rail has no floor thud');
    assert.deepEqual(hits.map(h=>h[1]),[3800,1350]);
  }else{
    assert.equal(samples.length,1);
    assert.equal(samples[0][0],'skateLand');
    return samples[0];
  }
}
const soft=drop(.2,false);
assert.equal(hits.length,0);
const hard=drop(2,false);
assert(hard[1]>soft[1] && hard[2]<soft[2]);
assert.deepEqual(hits.map(h=>h[1]),[132]);
drop(1.7,true);
console.log('Skate foley OK: grounded roll, slip, carve, hard/soft landings, wood, metal, SFX and silence in air or on pause');

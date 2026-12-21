// Exercise the published Three.js cameras on both portrait and landscape screens.
// Run with node tests/board-camera.mjs after building the release.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {z as rapier} from '../assets/rapier-DF-pmKUu.js';
await rapier.init();
const code = readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function section(a,b) {
  const start=code.indexOf(a), end=code.indexOf(b,start);
  assert(start>=0&&end>start,a);
  return code.slice(start,end);
}
const src=section('const BermudaMotion','import{z as Yi}')+section('const qt={','const Ew=new jt;')+
  section('const Es=Ae.fixedDt','const Wx=["s","x"')+
  section('function snowChase(', 'class jH{')+section('function skateChase(', 'class nj{values=')+
  'class Session{'+section('skateCharge=0;skateBtn={};','get skateState()')+
  section('skateReset(){this.skateCharge=', 'skateBail(){this.combo.fail()')+
  'skateBail(){this.bailed=true}}';
// Use the actual park transform, collision meshes and coping. Stub the
// decorative sign material, which normally needs a DOM canvas.
const park=section('const yr={','function Cj(')+section('const lr=$t.grind','function gA(')+
  section('const Df=qt.height/2','const pY=Math.round')+section('function Ve(', 'function Iw(')+
  section('const Ge=$t.park','function lH()')+'function lH(){return new Ct}'+section('const k0=a=>','const k3=Rx');
const {Run,Camera,City,Vector,Pt,Jo,cl,js,skateChase,snowChase,World,Rider,Ge,dH,v1,vf,qt,Session,Tricks,Score,Balance,Manual}=
  Function('window','document','navigator','Yi',src+park+
    ';return {Run:h2,Camera:vi,City:ij,Vector:S,Pt,Jo,cl,js,skateChase,snowChase,World:Xj,Rider:uY,Ge,dH,v1,vf,qt,Session,Tricks:lA,Score:_j,Balance:Sj,Manual:Ej}')({},{},{},rapier);
const minmax={feet:0,head:0,step:0,eye:Infinity,off:0};
const p=new Vector();
function check(camera,x,y,z,heading,dt){
  assert(Number.isFinite(camera.fov) && camera.fov>=48 && camera.fov<=83);
  camera.updateMatrixWorld(true);
  for(const height of [0,1.96]){
    p.set(x,y+height,z).project(camera);
    minmax[height?'head':'feet']=Math.max(minmax[height?'head':'feet'],Math.abs(p.y));
    minmax.off=Math.max(minmax.off,Math.abs(p.x));
    assert(Math.abs(p.x)<1 && Math.abs(p.y)<1 && p.z>0 && p.z<1, 'Reference point outside the frame');
  }
  if(heading) minmax.step=Math.max(minmax.step,camera.quaternion.angleTo(heading)/dt);
  return camera.quaternion.clone();
}
function snow(ramp,hz,aspect){
  const run=new Run(false,ramp);
  run.ready=false;
  const camera=new Camera(63,aspect,.08,720);
  const scene={camera,follow:cl(run.s),turn:0,grid:0,kick:0,travel:0,height:0,orbit:0,safeEye:0};
  let accumulator=0,flight=false,land=0,heading;
  const dt=1/hz;
  for(let f=0;f<10*hz;f++){
    accumulator+=dt*60;
    while(accumulator>=1){
      accumulator--;
      const until=(Pt.ramps[ramp][0]-run.s)/run.speed;
      run.step({moveX:0,moveY:0,jump:until>1/60 && until<=.75,btn:{lb:run.air && run.airTime>.26 && run.landingIn>.48}});
      if(run.air)flight=true;
      else if(flight)land++;
    }
    const a=run.sample(accumulator), x=Jo(a.s)+a.x, y=a.h-Pt.slope*a.s;
    snowChase(scene,run,a,x,y,aspect,dt);
    heading=check(camera,x,y,-a.s,heading,dt);
    const eye=camera.position;
    const gap=eye.y-js(-eye.z,eye.x-Jo(-eye.z))-Pt.slope*eye.z;
    assert(gap>.15, 'Camera below the piste');
    minmax.eye=Math.min(minmax.eye,gap);
    if(land>21)return;
  }
  assert.fail('Ramp '+ramp+' did not finish');
}
function skate(hz,aspect){
  const view=new City(aspect);
  Object.assign(view,{pitch:.3,skate:1,skateK:1,skateSpeed:11,yaw:Math.PI});
  const game={clock:0,camTouched:-10,landSquash:0};
  const rider={skateDir:0,skateSpeed:11,vel:{y:0},grind:{},steer:0,grade:0,pushT:0};
  let heading,approachYaw;
  const dt=1/hz;
  for(let i=0;i<hz*3;i++){
    const t=i/hz-1,air=t>=0&&t<1;
    game.clock=t+1;
    game.skateGrab=t>.18 && t<.69;
    game.landSquash=t>1?Math.max(0,Math.sin(Math.min(Math.PI,(t-1)*11))):0;
    Object.assign(rider,{grounded:!air,crouching:t>-.43&&t<0,grade:t<0&&t>-.25?.44:t>=1&&t<1.25?-.44:0,
      launchGrade:.44,touchGrade:-.44,touchTime:air?1-t:0,fakie:t>1});
    rider.vel.y=air?10.8-21.6*t:0;
    const at=new Vector(0,air?10.8*t*(1-t):0,t*11);
    skateChase(view,game,rider,dt);
    view.update(at,null,dt);
    heading=check(view.camera,at.x,at.y,at.z,heading,dt);
    if(t>=-.46){
      approachYaw??=view.yaw;
      assert(Math.abs(view.yaw-approachYaw)<.012,'Camera changed shoulders during pop, grab or switch landing');
    }
  }
  // Manual look and the fixed camera must not fight the follow camera.
  game.camTouched=game.clock;
  const yaw=view.yaw+=.9;
  skateChase(view,game,rider,dt);
  assert.equal(view.yaw,yaw);
  // During a long airtime the manual-look timeout can expire. Do not pan
  // until back on the ground, then ease towards the new heading.
  rider.grounded=false;
  for(let i=0;i<2*hz;i++){
    game.clock+=dt;
    skateChase(view,game,rider,dt);
    assert.equal(view.yaw,yaw);
  }
  rider.grounded=true;
  skateChase(view,game,rider,dt);
  assert(Math.abs(view.yaw-yaw)<.35*dt);
  for(let i=0;i<hz;i++)skateChase(view,game,rider,dt);
  assert(Math.abs(view.yaw-approachYaw)<.015);
  view.fixed={};
  skateChase(view,game,rider,dt);
  assert.equal(view.skateShot,null);
}
for (const hz of [30,60,120]) for(const aspect of [9/19.5,16/9]){
  skate(hz,aspect);
  for(const i of Pt.ramps.keys()) snow(i,hz,aspect);
}
assert(minmax.step<2.8,'Sharp jump in the camera angle');

// Keep physics at 60 Hz while the display alternates between short and long
// frames. Check the interpolated feet rather than the next simulated pose.
function play(rates,ticks,advance,draw){
  let step=0,a=0;
  for(let f=0;step<ticks;f++){
    const dt=1/rates[f%rates.length];
    a+=dt*60;
    while(a>=1){advance(step++);a--}
    draw(a,dt);
  }
}
// Feed complete tricks into the release camera, including pop charge, catch,
// fakie toggle and landing squash. Track the optical axis, not the board.
let flatRuns=0, maxSweep=0;
function street(world,rates,aspect,kind){
  const rider=new Rider(world);
  rider.skating=true;
  rider.facing=0;
  rider.resetRide();
  rider.teleport(0,0,-80);
  rider.grounded=true;
  rider.skateSpeed=9;
  const game=Object.assign(new Session(),{
    player:rider,skateTricks:new Tricks(),combo:new Score(),balance:new Balance(),manualIn:new Manual(),
    skateLand:0,skateOllies:0,sound:{skid(){},play(){}},duel:{noteAction(){}},
    clock:0,camTouched:-10,landSquash:0
  });
  const view=new City(aspect);
  Object.assign(view,{pitch:.3,skate:1,skateK:1,skateSpeed:9,yaw:Math.PI});
  const feet=new Vector();
  let reference,frames=0,grab=false,flip=false,high=-Infinity,low=Infinity;
  world.step();
  play(rates,196,k=>{
    const air=!rider.grounded;
    game.inState={moveX:0,moveY:0,btn:{
      a:k>=65&&k<97,
      x:air&&kind==='kickflip'&&!flip,
      rt:air&&kind.includes('grab'),
      rb:air&&kind.includes('180')&&frames<16
    }};
    rider.step(game.inState,0);
    game.stepSkate(1/60);
    world.step();
    flip||=game.skateTricks.busy;
    grab||=!!game.skateGrab;
    if(!rider.grounded)frames++;
    game.landSquash=rider.landCount?Math.max(0,1-(k-97-frames)/12):0;
  },(alpha,dt)=>{
    game.clock+=dt;
    feet.copy(rider.prev).lerp(rider.pos,alpha);
    feet.y-=qt.height/2;
    view.skateSpeed=rider.skateSpeed;
    skateChase(view,game,rider,dt);
    view.update(feet,world,dt);
    if(game.clock<1)return;
    const c=view.camera;
    check(c,feet.x,feet.y,feet.z,null,dt);
    reference??={orientation:c.quaternion.clone(),dist:view.dist,lens:c.fov,x:c.position.x};
    const sweep=c.quaternion.angleTo(reference.orientation);
    maxSweep=Math.max(maxSweep,sweep);
    assert(sweep<.0005,kind+' camera turned '+sweep*180/Math.PI+' degrees');
    assert(Math.abs(c.position.x-reference.x)<.004,kind+' side drift');
    assert(Math.abs(view.dist-reference.dist)<.003,kind+' distance changed');
    assert.equal(c.fov,reference.lens,kind+' zoom');
    high=Math.max(high,c.position.y);
    low=Math.min(low,c.position.y);
  });
  assert(frames>35&&rider.landCount===1&&!game.bailed);
  assert.equal(!!rider.fakie,kind.includes('180'));
  assert.equal(!!flip,kind==='kickflip');
  assert.equal(grab,kind.includes('grab'));
  assert(high-low<1.46&&high-low>.6,'Excessive bounce or lost vertical tracking');
  flatRuns++;
}
function parkRide(world,rates,aspect,wall){
  const rider=new Rider(world);
  const start=wall?{x:-34.5,z:0}:vf(-7,13.5);
  rider.skating=true;
  rider.facing=wall?Math.PI/2:Math.PI+Ge.yaw;
  rider.resetRide();
  rider.teleport(start.x,wall?0:Ge.floor+v1(-7,13.5),start.z);
  rider.grounded=true;
  rider.skateSpeed=7;
  world.step();
  const view=new City(aspect);
  Object.assign(view,{pitch:.3,skate:1,skateK:1,yaw:rider.skateDir+Math.PI});
  const game={clock:0,camTouched:-10,landSquash:0};
  let heading,profile=false,exited=false;
  const feet=new Vector();
  play(rates,wall?90:285,()=>{
    rider.step({moveX:0,moveY:1,btn:{}},0);
    world.step();
  },(a,dt)=>{
    game.clock+=dt;
    feet.copy(rider.prev).lerp(rider.pos,a);
    feet.y-=qt.height/2;
    view.skateSpeed=rider.skateSpeed;
    skateChase(view,game,rider,dt);
    view.update(feet,world,dt);
    heading=check(view.camera,feet.x,feet.y,feet.z,heading,dt);
    assert(view.dist>2.65,'Camera pushed into the rider');
    const hit=world.castRay(view.target,view.dir,view.dist+.08);
    assert(hit<0,'Blocked view of the skater');
    const v=rider.vert;
    if(v && v.t>.48 && v.t<.65){
      profile=true;
      assert(Math.abs(Math.cos(view.yaw-Ge.yaw))<.45,'Lost the side view during the turn');
    }
    if(profile&&!v)exited=true;
  });
  if(!wall)assert(exited && Math.cos(view.yaw-rider.skateDir)<-.95,'Failed to follow the return line');
}
function slalom(rates,aspect){
  const run=new Run(true,-1);
  Object.assign(run,{ready:false,s:301,x:-14,speed:26});
  const camera=new Camera(63,aspect,.08,720);
  const scene={camera,follow:cl(run.s),turn:0,grid:0,kick:0,travel:0,height:0,orbit:0,safeEye:0};
  let heading,ice=0;
  play(rates,240,k=>{
    run.step({moveX:k%73<38?.84:-.84,moveY:Math.sqrt(1-.84**2),btn:{}});
    if(run.ice)ice++;
  },(a,dt)=>{
    const sample=run.sample(a),x=Jo(sample.s)+sample.x,y=sample.h-Pt.slope*sample.s;
    snowChase(scene,run,sample,x,y,aspect,dt);
    heading=check(camera,x,y,-sample.s,heading,dt);
    const vx=run.vx+cl(sample.s)*run.speed;
    p.set(x+.22*vx,y,-sample.s-.22*run.speed).project(camera);
    assert(Math.abs(p.x)<1,'Lost the line on leaving the ice');
  });
  assert(ice>60 && !run.ice,'Route missed the ice transition');
}
const world=new World();
world.addBox(0,-.25,0,85,.25,100);
world.addBox(-35,3,1,.05,3,50);
dH(world,true);
world.step();
for(const rates of [[30],[60],[120],[120,60,24,80,40,120]]) for(const aspect of [9/19.5,16/9]){
  for(const kind of ['ollie','kickflip','grab','180','180-grab'])street(world,rates,aspect,kind);
  slalom(rates,aspect);
  parkRide(world,rates,aspect,true);
  parkRide(world,rates,aspect,false);
}
console.log(flatRuns,'flat tricks, worst camera sweep (degrees)',maxSweep*180/Math.PI);
world.world.free();
assert(minmax.step<4.9,'Sharp turn in a wall recovery, slalom or quarterpipe');
console.log('Board cameras OK',minmax);

// Exercise the published Three.js cameras on both portrait and landscape screens.
// Run with node tests/board-camera.mjs after building the release.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code = readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function section(a,b) {
  const start=code.indexOf(a), end=code.indexOf(b,start);
  assert(start>=0&&end>start,a);
  return code.slice(start,end);
}
const src=section('const BermudaMotion','import{z as Yi}')+section('const qt={','const Ew=new jt;')+
  section('const Es=Ae.fixedDt','const Wx=["s","x"')+
  section('function snowChase(', 'class jH{')+section('function skateChase(', 'class nj{values=');
const {Run,Camera,City,Vector,Pt,Jo,cl,js,skateChase,snowChase}=Function('window','document','navigator','Yi',
  src+';return {Run:h2,Camera:vi,City:ij,Vector:S,Pt,Jo,cl,js,skateChase,snowChase}')({},{},{},{});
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
  let heading;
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
  }
  // Manual look and the fixed camera must not fight the follow camera.
  game.camTouched=game.clock;
  const yaw=view.yaw+=.9;
  skateChase(view,game,rider,dt);
  assert.equal(view.yaw,yaw);
  view.fixed={};
  skateChase(view,game,rider,dt);
  assert.equal(view.skateShot,null);
}
for (const hz of [30,60,120]) for(const aspect of [9/19.5,16/9]){
  skate(hz,aspect);
  for(const i of Pt.ramps.keys()) snow(i,hz,aspect);
}
assert(minmax.step<2.8,'Sharp jump in the camera angle');
console.log('Board cameras OK',minmax);

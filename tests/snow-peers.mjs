// Confirm that 20 Hz remote packets can drive every render step of a turn.
// Use the game's serializer and actual remote rig, without opening a socket.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const code=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(a,b){
  const i=code.indexOf(a), j=code.indexOf(b,i);
  assert(i>=0 && j>i,a);
  return code.slice(i,j);
}
const src=part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+
  part('const op=()=>','const S5=["idle"')+part('function Ve(', 'function Iw(')+
  part('const Es=Ae.fixedDt','const ri=a=>document.getElementB');
const {Run,Race,Peer,Pose,scene,send,valid,course,rate}=Function('window','document','navigator','Yi','vn',
  src+';return {Run:h2,Race:eh,Peer:_H,Pose:F0,scene:jH,send:MH,valid:kH,course:Pt,rate:Bi.sendHz}')({},{},{},{},class{});
const packet=[];
const remote=new Peer();
const session=Object.assign(Object.create(scene.prototype),{
  peers:[remote],guests:[{character:'josh'}],run:new Race(),out:[]
});
const other={snow:packet,foe:{wanted:'josh'},id:'p1'};
const duel={myId:'h',remotes:new Map([[other.id,other]])};
for (const fps of [60,120]) {
  const local=new Run(true);
  Object.assign(local,{ready:false,s:125,h:11,air:true,speed:30,time:3});
  const motion=remote.pose;
  let previous=null;
  for(let f=0;f<=fps;f++){
    if(f%(fps/rate)===0) {
      local.time=3+f/fps;
      local.airTime=f/fps;
      local.s=125+f*30/fps;
      local.spin=480*f/fps;
      local.flip=-360*f/fps;
      send(local,packet);
      assert(valid(packet));
    }
    const before=packet.slice();
    session.sync(duel,1/fps,false);
    assert.deepEqual(packet,before);
    assert.equal(session.run.peers[0],remote);
    assert.equal(remote.time,local.time);
    if(f>fps/rate){
      assert(Math.abs(motion.spin-previous-480/fps)<1e-5);
      assert(Math.abs(motion.control.pitch.velocity+360)<1e-5);
    }
    previous=motion.spin;
  }
  // With no new sample, freeze at the last known pose. Don't invent another turn.
  for(let f=0;f<fps;f++)session.sync(duel,1/fps,false);
  assert.equal(motion.spin,local.spin);
  assert.equal(motion.s,local.s);
  local.spin=720;
  local.time=5;
  send(local,packet);
  session.sync(duel,1/fps,false);
  local.air=false;
  local.spin=local.flip=local.h=0;
  local.time+=1/rate;
  send(local,packet);
  for(let f=0;f<fps/rate;f++){
    session.sync(duel,1/fps,false);
    assert(Math.abs(Math.cos(motion.spin*Math.PI/180)-1)<1e-6);
  }
  assert(!motion.air && motion.time===local.time);
}
let packets=0;
for(const i of course.ramps.keys()) {
  const run=new Run(false,i);
  run.ready=false;
  const peer=new Peer(), pose=new Pose();
  for(let k=0;k<450;k++){
    const until=(course.ramps[i][0]-run.s)/run.speed;
    run.step({moveX:0,moveY:0,jump:until>1/60&&until<.9,
      btn:{lb:run.air&&run.airTime>.4&&run.landingIn>.45}},run.air&&run.airTime<1.6?.7:0,run.air&&run.airTime<1.2?-1:0);
    if(k%3===0){send(run,packet);assert(valid(packet));packets++;}
    peer.pose.samplePacket('p1',packet,1/60);
    pose.update(peer.pose,1/60,0,Math.max(0,peer.pose.h),0);
    for(const field of Pose.channels) assert(Number.isFinite(pose[field]),field);
    if(run.event==='land'||run.event==='hit')break;
  }
}
console.log(packets,'race packets across all ramps, smooth remote turns and wraparound OK');

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Exercise the compiled controls and the real shot method, including the last round.
const src=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
const clip=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
const test=Function('S','ct','We','document',clip('const Launcher=(function launcher()', 'function Ac(a,t,e)')+
  'return {Launcher,fire:function '+clip('fireBazooka(){','rocketHits(t,e){')+'}');
export function checkLauncher(T,avatar,player,stag,doc){
  const {Launcher,fire}=test(T.Vector3,T.Quaternion,{speed:38,drop:1.5,reload:1.1,levelPitch:.25},doc);
  const camera=new T.PerspectiveCamera(60,1.6,.01,150);
  camera.position.set(0,2.1,4);camera.lookAt(0,1,-9);
  const npc={key:'ped:1',here:true,feet:p=>p.set(.5,.15,-11)};
  const peer={foe:{gone:false},feet:new T.Vector3(-1,.15,-8)};
  const deer=stag.clone();deer.position.set(1,1,-9);
  const g={avatar,player,mode:'playing',inside:-1,inState:{lt:true},reloadT:0,
    npcTargets:[npc],duel:{shown:[]},cam:{camera,yaw:0,pitch:.25,shake(){}},
    inv:{selected:'bazooka',stash:{bazooka:1},takeStash(){return this.stash.bazooka-- > 0}},
    ride:{car:-1},physics:{castRay:()=>-1},aimFrom:new T.Vector3(),aimDir:new T.Vector3(),
    sound:{play(){}},ui:{toast(){}},rockets:{fire(){}}};
  player.pos.set(0,1.05,0);player.prev.copy(player.pos);avatar.armed=true;
  for(let i=0;i<60;i++)avatar.update(player,1,1/60);
  Launcher.track(g);assert.equal(g.lockKey,npc);
  g.physics.castRay=()=>2;Launcher.track(g);assert.equal(g.lockPoint,null);
  g.physics.castRay=()=>-1;npc.here=false;g.duel.shown=[peer];
  Launcher.track(g);assert.equal(g.lockKey,peer);
  peer.foe.gone=true;
  g.walachi={root:{visible:true},park:{herd:[deer]}};
  Launcher.track(g);assert.equal(g.lockKey,deer);
  g.inState.lt=false;Launcher.track(g);assert.equal(g.lockPoint,null);
  g.inState.lt=true;g.inv.selected='kick';assert(!Launcher.held(g));g.inv.selected='bazooka';
  Launcher.track(g);avatar.update(player,1,1/60);
  assert(fire.call(g));assert.equal(g.inv.stash.bazooka,0);
  assert.equal(avatar.recoil,1);assert(!fire.call(g));
  const dt=g.lockPoint.distanceTo(g.aimFrom)/38;
  const end=g.aimFrom.clone().addScaledVector(g.aimDir,38*dt);end.y-=.75*dt*dt;
  assert(end.distanceTo(g.lockPoint)<.05);
  const rest=avatar.weapon.position.z;
  avatar.update(player,1,1/60);assert(avatar.weapon.position.z<rest-.035);
  avatar.armed=false;for(let i=0;i<45;i++)avatar.update(player,1,1/60);
  assert.equal(avatar.recoil,0);assert(!avatar.weapon.visible);
  console.log('Launcher OK: NPC, cover, peer, deer, release, last shot and recovery');
}

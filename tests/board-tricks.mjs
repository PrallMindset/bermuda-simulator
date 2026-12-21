// Exercise the generated module. No alternate animation or physics model.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(from,to) {
  const i=code.indexOf(from), j=code.indexOf(to,i);
  assert(i>=0&&j>i,from);
  return code.slice(i,j);
}
const src=part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+
  part('const op=()=>','const Or={ride:')+part('const yr={','function Cj(')+
  part('const ga=op(),l6=','class wu{')+part('function boardSoundContact(', 'class CK{')+
  'class Player{'+part('prepareRemoteSkate=(t,e)=>','updateDuel(t){')+'}';
const {op,Trick,Motion,Peer,Group,step,def,cfg,wW,Player,Contact,sound,Board,Pose}=Function(
  'window','document','navigator','Yi',src+
  ';return {op,Trick:lA,Motion:SkateTrickMotion,Peer:SkatePeerMotion,Group:ot,step:Ae.fixedDt,def:yr,cfg:$t.flip,'+
  'wW,Player,Contact:SkateContact,sound:boardSoundContact,Board:v5,Pose:BermudaMotion.skatePose}')({},{},{},{});

const angles=['wrapRad','rollRad','spinRad'];
let cases=0;
for(const kind of Peer.names.slice(1)) {
  const data=def[kind], pose=Object.assign(op(),{air:1});
  const sample=new Trick();
  sample.start(kind,true);
  const local=new Group();
  for(let i=0;i<=100;i++){
    sample.t=i/100;
    Motion.sample(pose,sample,1);
    Pose(pose,.004,9);
    Board(local,pose,sample,0,2,0,0);
    assert([pose.trickLift,pose.trickAcross,pose.trickForward,...angles.map(k=>pose[k]),
      ...local.position.toArray(),...local.quaternion.toArray()].every(Number.isFinite));
    if(i<=9||i>=79)assert(Math.hypot(pose.trickLift,pose.trickAcross,pose.trickForward)<.001,kind);
    if(i===84){
      // Catch: trucks square again and graphics correctly reversed by a shove.
      assert(Math.abs(pose.rollRad-data.roll*2*Math.PI)<1e-6);
      assert(Math.abs(pose.spinRad-data.spin*2*Math.PI)<1e-6);
      assert(Math.abs(pose.wrapRad+data.wrap*2*Math.PI)<1e-6);
    }
  }
  for(const fps of [15,24,30,60,90,120,144]) {
    const t=new Trick(), p=Object.assign(op(),{air:1,flip:1});
    t.start(kind,true);
    const out={ctx:{},master:true,noise:{},events:[],
      burst(type,hz){this.events.push(hz)},tone(){}};
    let acc=step,last=-1,frames=0;
    for(let i=0;i<fps;i++){
      acc+=1/fps;
      while(acc>=step){t.step(step);acc-=step;}
      Motion.sample(p,t,acc/step);
      if(p.trick>=0){
        assert(p.trick>last,kind+' duplicated a pose at '+fps+' fps');
        last=p.trick;
        frames++;
      }
      sound(out,{playing:true,skate:true,deckPose:p});
    }
    assert(frames>2);
    assert.equal(out.events.filter(hz=>hz===1750).length,1,kind+' flick');
    assert.equal(out.events.filter(hz=>hz===670).length,1,kind+' catch');
    cases++;
  }
}

// Join while the remote rider is already in a trick. A missing previous
// position must never poison the skeleton. Lose the action event on purpose.
for(const fps of [60,120])for(const kind of Peer.names.slice(1)){
  const session=Object.assign(new Player(),{player:{skateGrade(){return 0;}}});
  const guest={foe:{skate:op()},src:{facing:0,pos:{x:1,y:2,z:0},speed:9},fx:64,car:-1};
  const action=new Trick();
  action.start(kind,true);
  const local=Object.assign(op(),{air:1,flip:1,pitch:.93,crossSlope:.05,rise:.4});
  const pose=guest.foe.skate;
  let previous=0;
  for(let k=0;k<fps*.22;k++){
    if(k%(fps/20)===0){
      local.trick=.1+(k/fps)/def[kind].time;
      guest.sk=wW(local);
      guest.skm=Peer.write(local,action,{});
      assert.equal(guest.sk.length,12);
      assert(Peer.valid(guest.skm));
    }
    session.prepareRemoteSkate(guest,1/fps);
    assert.equal(pose.trickKind,kind);
    assert(pose.trick>previous,'remote stalled '+kind+' '+fps);
    assert(Math.abs(pose.pitch-local.pitch)<.002);
    assert([pose.rise,pose.fold,pose.extend,pose.airTime,pose.slope].every(Number.isFinite));
    previous=pose.trick;
  }
  guest.sk=wW(op());
  guest.skm=null;
  session.prepareRemoteSkate(guest,1/fps);
  assert.equal(pose.trick,-1);
  guest.fx=0;
  session.prepareRemoteSkate(guest,1/fps);
  assert(!pose.on);
}
for(const invalid of [undefined,[],[0,0,0,0,0,0,0,0],[1,400,0,0,500,440,280,NaN],[500,100,0,0,1,400,200,600]])
  assert(!Peer.valid(invalid));

// Contact effects must remain finite, bounded and disappear on dismount.
const group=new Group(),board=new Group(),contact=new Contact(group);
group.add(board);
const player={grounded:true,physics:{
  castRayNormal(from,dir,length,n){n.set(0,1,0);return .5;}
},skateDir:0,skateSpeed:10,grind:{edge:null},slide:true};
for(let i=0;i<240;i++){
  if(i===120){player.grind.edge={};player.slide=false;}
  board.position.z+=.13;
  contact.update(player,board,step);
  assert.equal(contact.mesh.visible,true);
  assert.equal(group.children.length,2);
  assert(contact.mesh.geometry.drawRange.count<=contact.mesh.geometry.index.count);
}
assert(contact.pos.array.every(Number.isFinite)&&contact.col.array.every(Number.isFinite));
contact.clear();
assert(!contact.mesh.visible&&!contact.col.array.some(Boolean));
console.log(cases,'flip/refresh combinations, catch timing, network recovery and contact pools OK');

// Exchange race packets between two independent simulations. No server
// is needed. The game loop and the network clock run at different rates.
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
const init=Function('window','document','navigator','Yi','vn',
  src+';return {Race:eh,Peer:_H,Session:jH,dt:Ae.fixedDt,send:MH,valid:kH,rate:Bi.sendHz,tour:SnowTour}');
function client(myId,id){
  const sim=init({},{},{},{},class{});
  return {
    ...sim,
    link:{myId,remotes:new Map([[id,{id,snow:null,foe:{wanted:'josh'}}]])},
    start(course){
      this.tour.set(course);
      this.session=Object.assign(Object.create(this.Session.prototype),{
        peers:[new this.Peer()],guests:[{character:'josh',hide(){}}],run:new this.Race(),out:[],guide:false
      });
      this.run=this.session.run;
    },
    pass(other){
      const packet=JSON.parse(JSON.stringify(this.send(this.run,[])));
      assert(this.valid(packet)&&other.valid(packet),JSON.stringify(packet));
      other.link.remotes.get(myId).snow=packet;
    },
    sample(){
      this.session.sync(this.link,this.dt,false);
    }
  };
}
const a=client('h','p1'), b=client('p1','h');
const every=Math.round(1/(a.dt*a.rate));
function exchange(){
  a.pass(b);b.pass(a);
}
const input={jump:false,moveX:0,moveY:0,btn:{}};
let count=0;
for(let id=0;id<6;id++){
  a.start(id);b.start((id+1)%6);
  exchange();a.sample();b.sample();
  assert.equal(a.session.onlineCount,0);
  assert.equal(b.session.onlineCount,0);
  b.start(id);
  exchange();a.sample();b.sample();
  assert.equal(a.session.onlineCount,1);
  assert.equal(b.session.onlineCount,1);
  assert.notEqual(a.run.x,b.run.x);
  const runs=[a.run,b.run],first=id%2;
  for(let step=0;step<150/a.dt;step++){
    if(step%every===0){exchange();count+=2}
    a.sample();b.sample();
    for(let i=0;i<2;i++){
      input.moveY=(i===first&&step>=20)||!runs[i].ready&&i!==first&&runs[i].time>2?1:0;
      input.moveX=Math.sin(step*a.dt*.84+i)*.15;
      if(!runs[i].done)runs[i].step(input);
      if(step>20+every)assert(!runs[i].ready);
    }
    if(runs.every(x=>x.done))break;
  }
  exchange();a.sample();b.sample();
  assert(runs.every(x=>x.done&&x.splits.length===3&&x.peers[0].done));
  assert.equal(a.run.rank+b.run.rank,3);
  assert.equal(a.run.peers[0].time,b.run.time);
  assert.equal(b.run.peers[0].time,a.run.time);
}
console.log('Two riders, six synchronized starts and finishes. Valid packets:',count);

// Test the shipped mesh packer, pose, wheel contact and per-rider animation.
// A tiny named rig reproduces the GLB axes without a network dependency.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const game=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(first,next) {
  const i=game.indexOf(first), j=game.indexOf(next,i);
  assert(i>=0 && j>i,first);
  return game.slice(i,j);
}
const src=part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+
  part('function Ve(a,t=!1){','function Iw(')+
  part('const op=()=>','const Or={ride:')+part('const yr={','class Ij{')+
  part('class SkateContact {','function createSkatePanel(')+
  'return {pack:packSkateboard,make:Tj,temp:Cj,Pose:()=>{const p=op();BermudaMotion.skatePose(p,1/60,0);return p},Trick:lA,step:v5,Contact:SkateContact,'+
  'Vector:S,Group:ot,Mesh:U,Box:Vt,Cylinder:Qt,Material:Ot,axis:$t.posture.axle,deck:$t.deckY}';
const {pack,make,temp,Pose,Trick,step,Contact,Vector,Group,Mesh,Box,Cylinder,Material,axis,deck}=
  Function('window','document','navigator','Yi',src)({},{},{},{});
const body=new Group(), steel=new Material(), rubber=new Material();
function add(name,geo,mat,x,y,z) {
  const obj=new Mesh(geo,mat);
  obj.name=name;
  obj.position.set(x,y,z);
  body.add(obj);
  return obj;
}
add('Deck',new Box(.8,.014,.21),new Material(),0,deck-.007,0);
for(const end of [-1,1]){
  const label=end<0?'Tail':'Nose';
  add(label+'_Truck_-_Hanger',new Box(.03,.02,.15),steel,axis*end,.026,0);
  add(label+'_Truck_-_Axle',new Box(.006,.006,.2),steel,axis*end,.026,0);
  for(const side of [-1,1]){
    const name=label+(side>0?'_Left':'_Right')+'_Wheel';
    add(name,new Cylinder(.026,.026,.033,24),rubber,axis*end,.026,.0855*side).rotation.x=Math.PI/2;
  }
}
const packed=pack(body), rider=make(packed,null), guest=make(packed,null);
assert.equal(pack(packed),packed);
assert(!rubber.vertexColors);
const left=board=>board.trucks.axles[0].node.children[0];
assert.notEqual(left(rider),left(guest));
assert.equal(left(rider).children[0].geometry,left(guest).children[0].geometry);
let placements=0;
for(const board of [rider,temp(null)])for(const fps of [30,60,144]){
  const pose=Object.assign(Pose(),{wheelSpeed:6.5,wheelDt:1/fps});
  const trick=new Trick();
  for(const reverse of [0,1])for(const swap of [0,1])for(const side of [-1,1]){
    pose.fakie=reverse;
    pose.lean=side*.26*(reverse?-1:1);
    trick.spin=swap*Math.PI;
    const sign=reverse===swap?1:-1;
    const [nose,tail]=board.trucks.axles;
    for(let i=0;i<fps;i++){
      step(board,pose,trick,0,0,i*6.5/fps,0);
      board.updateMatrixWorld(true);
      assert(nose.turn*tail.turn<0 && nose.turn*sign*side<0);
      assert(nose.rateL*sign>0 && nose.rateR*sign>0 && nose.rateL!==nose.rateR);
      for(let j=0;j<4;j++) {
        const a=board.trucks.axles[j>>1].node;
        const actual=a.children[j&1].getWorldPosition(new Vector());
        const shadow=board.trucks.centre(j,board,new Vector());
        assert(shadow.distanceTo(actual)<1e-6,[j,shadow.toArray(),actual.toArray(),board.trucks.radius].join(" "));
        assert(Math.abs(actual.y-board.trucks.radius)<.00025,'lift during a carve '+[j,placements,actual.y,board.trucks.radius,pose.lean,pose.crossSlope,board.position.y].join(','));
        placements++;
      }
    }
  }
  // Opposing cross-slopes deflect the trucks in different directions.
  Object.assign(pose,{lean:0,fakie:0,truckFront:.04,truckRear:-.04});
  trick.spin=0;
  step(board,pose,trick,0,0,0,0);
  const [front,back]=board.trucks.axles;
  assert(front.bank<0 && back.bank>0);
  const before=front.rateL;
  pose.air=1;
  pose.wheelSpeed=0;
  for(let i=0;i<fps/2;i++)step(board,pose,trick,0,1,0,0);
  assert(front.rateL>before*.75 && front.rateL<before && Math.abs(front.bank)<1e-5);
  pose.air=0;
  pose.manual=1;
  step(board,pose,trick,0,0,0,0);
  assert(front.rateL>0 && !back.rateL);
  pose.manual=0;
  step(board,pose,trick,0,0,0,0);
  assert(!front.rateL);
}
assert(left(guest).rotation.x===0);
// The projected wheel patches follow the raised truck in a manual.
const group=new Group(),contact=new Contact(group),normal=new Vector(0,1,0);
const p={grounded:true,physics:{castRayNormal(v,d,length,n){n.copy(normal);return v.y;}},
  skateDir:0,skateSpeed:6,grind:{edge:null},slide:false};
const pose=Object.assign(Pose(),{wheelSpeed:6,wheelDt:1/60}),trick=new Trick();
group.add(guest);
const shade=i=>contact.col.getW(contact.patch+25*i+12);
for(const manual of [0,-1,1]){
  pose.manual=manual;
  step(guest,pose,trick,0,0,0,0);
  contact.update(p,guest,pose.wheelDt);
  for(let j=0;j<4;j++)assert.equal(shade(j)>.5,manual===0||(j<2)===(manual<0));
}
p.grounded=false;
contact.update(p,guest,pose.wheelDt);
for(let j=0;j<4;j++)assert(!shade(j));
console.log('Skate trucks, roll direction, freewheel, shadows and independent rider transforms OK',placements,'wheel placements');

// Follow the real collision geometry through both corridors and rear rooms.
// Reuse the compiled building, interaction list and Rapier dimensions.
import assert from 'node:assert/strict';
import {up,spots,obstacles,blocked,radius,use,jitter,tipRange} from './cloud-lounge.mjs';

// Flood from the lift using the real player disc. Include a margin beyond
// every oriented box so a broken outside wall fails.
const step=.1;
const bounds=obstacles.map(({x,z,w,d,c,s})=>{
  const dx=Math.abs(c)*w+Math.abs(s)*d+radius;
  const dz=Math.abs(s)*w+Math.abs(c)*d+radius;
  return [x-dx,x+dx,z-dz,z+dz];
});
const x0=Math.floor(Math.min(...bounds.map(b=>b[0])))-1;
const z0=Math.floor(Math.min(...bounds.map(b=>b[2])))-1;
const col=x=>Math.round((x-x0)/step), row=z=>Math.round((z-z0)/step);
const width=col(Math.max(...bounds.map(b=>b[1]))+1);
const height=row(Math.max(...bounds.map(b=>b[3]))+1);
const key=(x,z)=>col(x)+width*row(z);
const cells=new Uint8Array(width*height);
const wall=1, reached=2;
const queue=[key(up.arrive.x,up.arrive.z)];
assert(!blocked(up.arrive.x,up.arrive.z),'Lift exit blocked');
cells[queue[0]]=reached;
for(const i of queue){
  assert(i>=width && i<cells.length-width && i%width!==0 && i%width!==width-1,'Upper floor outer wall open');
  for(const j of [i-1,i+1,i-width,i+width])if(!cells[j]){
    if(blocked(x0+j%width*step,z0+Math.floor(j/width)*step)){cells[j]=wall;continue}
    cells[j]=reached;
    queue.push(j);
  }
}
function accessible({x,z},distance){
  for(let j=row(z-distance);j<=row(z+distance);j++){
    for(let k=col(x-distance);k<=col(x+distance);k++){
      if(cells[j*width+k]===reached && (x0+k*step-x)**2+(z0+j*step-z)**2<distance**2)return true;
    }
  }
  return false;
}
assert.equal(up.poles.length,6);
assert.equal(up.seats.length,48);
assert.equal(spots.filter(s=>s.kind==='seat').length,up.seats.length);
assert.equal(spots.filter(s=>s.kind==='casino').length,6);
for(const kind of ['poker','pinball','jukebox','liftDown','office','atm','fridge','toilet','wardrobe']){
  assert(spots.some(s=>s.kind===kind),'Missing interaction '+kind);
}
for(const spot of spots)assert(accessible(spot,Math.min(step,use)),'Unreachable '+spot.kind+' '+spot.sub);
for(const point of [up.pokerSeat,...up.toilets.map(t=>t.seatFront)]){
  assert(!blocked(point.x,point.z) && accessible(point,step),'Blocked game or stall exit');
}
for(const [i,{front}] of up.seats.entries()){
  assert(!blocked(front.x,front.z) && accessible(front,step),'Blocked seat exit '+i);
}
for(const [i,p] of up.poles.entries()){
  assert(blocked(p.x,p.z),'No stage collider at pole '+i);
  assert(accessible(p,tipRange),'No audience access to pole '+i);
  // Check a loop around each solo stage, inside the tip range.
  if(i>=2)for(let degrees=0;degrees<360;degrees+=5){
    const angle=p.clubYaw+degrees*Math.PI/180;
    const target={x:p.x+Math.sin(angle)*(tipRange-.15),z:p.z+Math.cos(angle)*(tipRange-.15)};
    assert(accessible(target,.15),'Unreachable stage '+i+' at '+degrees+'°');
  }
}

// Separate each box from the full swept crowd path on at least one axis.
// NPC destinations jitter independently on X and Z.
for(const [i,j] of up.walk.edges){
  const [x,z]=up.walk.nodes[i],[x1,z1]=up.walk.nodes[j];
  for(const b of obstacles){
    const axes=[[1,0],[0,1],[b.c,-b.s],[b.s,b.c],[z1-z,x-x1]];
    const clear=axes.some(([nx,nz])=>{
      const left=nx*(x-b.x)+nz*(z-b.z),right=nx*(x1-b.x)+nz*(z1-b.z);
      const extent=Math.abs(nx*b.c-nz*b.s)*b.w+Math.abs(nx*b.s+nz*b.c)*b.d
        +(Math.abs(nx)+Math.abs(nz))*jitter+radius*Math.hypot(nx,nz);
      return Math.min(left,right)>extent||Math.max(left,right)<-extent;
    });
    assert(clear,'Crowd edge '+i+'–'+j+' clips collider at '+b.x+', '+b.z);
  }
}
const connected=new Set([0]);
for(const n of connected)for(const [i,j] of up.walk.edges){
  if(i===n)connected.add(j);
  if(j===n)connected.add(i);
}
assert.equal(connected.size,up.walk.nodes.length,'Isolated crowd route');
console.log('Cloud wings: lift access to all stages, seats and interactions. Full crowd jitter clear.');

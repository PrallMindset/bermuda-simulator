import assert from 'node:assert/strict';
import {deck} from '../assets/pin-deck.mjs';

let shots=0;
for(const speed of [6.8,9,11])for(const x of [-.32,-.08,0,.08,.32])for(const slope of [-.04,0,.04]){
  const pins=[];
  for(let i=0;i<4;i++)for(let j=0;j<=i;j++){
    const mesh={position:{copy(){}},quaternion:{copy(){}}};
    pins.push({mesh,x:.305*(j-i/2),d:18+.264*i});
  }
  const sim=deck(pins,x,speed,slope);
  const label=JSON.stringify({speed,x,slope});
  for(let frame=0;frame<66;frame++){
    sim.advance(1/120);
    const p=sim.ball.position,d=-p.z;
    if(d<=18.95)assert.ok(Math.abs(p.x-x-(d-17.45)*slope)<.18,'Side bounce '+label);
  }
  assert.ok(-sim.ball.position.z>18.95,'Stuck in rack '+label);
  assert.ok(pins.some(p=>p.hit),'No pin knocked down '+label);
  shots++;
}
console.log(shots,'bowling contact scenarios passed');

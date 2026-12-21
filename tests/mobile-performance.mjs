import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const src=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
const extract=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j)};
const make=Function('document','hu','ur','return class {'+extract('quality=2;frameSeconds','openTour(){')+extract('pixelRatio(t){const e=this.retro.pixelRatio(t);','assignZones(){')+'}');
const changes=[];
const phone=Object.assign(new (make({hidden:false},true,{maxPixelRatio:1.15}))(),{
 mode:'playing',canvas:{clientWidth:844,clientHeight:390},retro:{pixelRatio:()=>2},
 renderer:{getPixelRatio:()=>changes.at(-1)??1.15,setDrawingBufferSize:(w,h,d)=>changes.push(d)}
});
assert.equal(phone.pixelRatio(390),1.15);
for(let i=0;i<80;i++)phone.phoneFrame(1/22);
assert.deepEqual(changes,[1,.8]);
for(let i=0;i<640;i++)phone.phoneFrame(1/60);
assert.deepEqual(changes,[1,.8,1,1.15]);
phone.canvas.clientWidth=1300;
assert(phone.pixelRatio(900)**2*1300*900<=600001);
const skip=Function('return '+extract('function skipHiddenRooms(rooms)','class wu{'))();
let calls=0;
const room={visible:false,updateMatrixWorld(force){assert.equal(force,true);calls++}};
skip({children:[room]});room.updateMatrixWorld(true);assert.equal(calls,0);
room.visible=true;room.updateMatrixWorld(true);assert.equal(calls,1);
assert(src.includes('gl(id)},hu)'));
console.log('Mobile: dynamic resolution, pixel budget and room reactivation OK');

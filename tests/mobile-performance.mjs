import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const src=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
const extract=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j)};
const make=Function('document','hu','ur','return class {'+extract('quality=3;frameSeconds','openTour(){')+extract('pixelRatio(t){const e=this.retro.pixelRatio(t);','assignZones(){')+'}');
function newPhone(){
  const changes=[], draws=[];
  const phone=Object.assign(new (make({hidden:false},true,{}))(),{
    mode:'playing',canvas:{clientWidth:844,clientHeight:390},retro:{pixelRatio:()=>2},
    renderer:{getPixelRatio:()=>changes.at(-1)??.92,setDrawingBufferSize:(w,h,d)=>changes.push(d)},
    graphics:{stats:{phone:{}}},render:(dt,a)=>draws.push(dt)
  });
  return {phone,changes,draws}
}
for(const refresh of [60,120]){
  const {phone,draws}=newPhone();
  for(let i=1;i<=refresh*5;i++)phone.phoneDraw(1000*i/refresh,1/refresh,.5);
  assert(Math.abs(draws.length-150)<=1,refresh+' Hz: '+draws.length);
  assert(Math.abs(draws.reduce((a,b)=>a+b,0)-5)<.05);
  phone.setPhoneProfile('balanced');
  draws.length=0;
  for(let i=1;i<=refresh*5;i++)phone.phoneDraw(1000*i/refresh,1/refresh,.5);
  assert(Math.abs(draws.length-300)<=1);
  phone.mode='title';draws.length=0;
  for(let i=refresh*5+1;i<=refresh*10;i++)phone.phoneDraw(1000*i/refresh,1/refresh,.5);
  assert(Math.abs(draws.length-60)<=1);
}
const {phone,changes,draws}=newPhone();
assert.equal(phone.pixelRatio(390),.92);
for(let i=0;i<120;i++)phone.phoneFrame(1/16,25);
assert.equal(phone.quality,0);
assert.deepEqual(changes,[.76,.62,.50]);
for(let i=0;i<1000;i++)phone.phoneFrame(1/30,8);
assert.equal(phone.quality,3);
phone.setPhoneProfile('balanced');
for(let i=0;i<200;i++)phone.phoneFrame(1/16,25);
assert.equal(phone.phoneHz,30);
phone.setPhoneProfile('high');assert.equal(phone.pixelRatio(390),1.15);
phone.canvas.clientWidth=1300;
assert(phone.pixelRatio(900)**2*1300*900<=500001);
phone.manual=true;phone.phoneDraw(123,1/60,1);phone.phoneDraw(124,1/60,1);
assert.deepEqual(draws,[1/60,1/60]);
const skip=Function('return '+extract('function skipHiddenRooms(rooms)','\n}\n')+'}')();
let calls=0;
const room={visible:false,updateMatrixWorld(force){assert.equal(force,true);calls++}};
skip({children:[room]});room.updateMatrixWorld(true);assert.equal(calls,0);
room.visible=true;room.updateMatrixWorld(true);assert.equal(calls,1);
assert(src.includes('gl(id)},hu)'));
console.log('Mobile: independent presentation pacing, dynamic resolution, pixel budget and room reactivation OK');

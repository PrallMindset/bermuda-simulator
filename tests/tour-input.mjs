// Feed city keys, a real polling order and the virtual pad through the bundled
// controller and picker. Only stop at the point where a 3D race would load.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createSnowTour} from '../assets/snow-courses.js';
import {createSurface} from './snow-select.mjs';

const code=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(a,b){
  const i=code.indexOf(a),j=code.indexOf(b,i);
  assert(i>=0&&j>i,a);
  return code.slice(i,j);
}
const src='const '+part('As={',',Ec={')+';'+part('class xH','class vH')+
  part('function SnowSelect(','constructor(t,e){this.canvas=t')+
  part('onKey(t){if(this.tourMenu','itemCounts(){const t=this.counts;')+
  part('enterSnow(){if(!(this.snow','restartSnow(){')+
  part('use(){if(this.mode!=="playing")return;if(this.cars','if(this.player.skating)return;if(this.ponyNear')+
  '}}return {Session:wu,Input:Jl,Touch:_m,yo,makeBoardInput}';

const {doc,win,Path,Preview,computed,listeners,click}=createSurface();
const pad={axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false})),connected:true};
const target={addEventListener(){}},starts=[];
let saved='1';
const storage={getItem:()=>saved,setItem(k,v){saved=v}};
doc.addEventListener=win.addEventListener.bind(win);
doc.exitPointerLock=()=>{doc.pointerLockElement=null};
doc.body.classList={toggle(){}};
const init=Function('document','window','Path2D','Image','getComputedStyle','navigator','SnowTour','localStorage',src);
const {Session,Input,Touch,yo,makeBoardInput}=init(doc,win,Path,Preview,computed,
  {getGamepads:()=>[pad]},createSnowTour({slope:.185},{},()=>({})),storage);
const input=new Input(target);
const game=Object.assign(new Session(),{
  input,look:{},opts:{test:false},mode:'playing',atmOpen:-1,asking:-1,casinoOpen:-1,basket:[],
  ride:{car:-1},player:{},dispatch:{},skateHud:{update(){}},stopSkate(){},snowDistance(){return 1},
  overlay:{visible:false},resize(){this.resized++},resized:0,startTour(id){starts.push(id)},
  sound:{unlock(){}},radio:{prime(){}},lockPointer(){doc.pointerLockElement=target}
});
input.board=makeBoardInput(game);
input.onKey=code=>game.onKey(code);
function key(code,down){listeners.get(down?'keydown':'keyup')({code,repeat:false,preventDefault(){}})}
function tap(code){key(code,true);key(code,false)}
function tick(n=1){
  while(n-->0){
    if(game.tourMenu?.active)game.drawTour(1/60);
    else input.consumeLook(1/60,game.look);
  }
}
function press(index){pad.buttons[index].pressed=true;tick();pad.buttons[index].pressed=false;tick()}

game.lockPointer();
key('KeyW',true);tap('KeyE');tick(55);
assert(!input.locked);
assert.equal(game.tourMenu.index,1,'walking into the venue keeps the saved selection');
tap('KeyD');tick();tap('Space');tick();
assert(input.locked);
key('KeyW',false);
tap('KeyE');tap('ArrowLeft');tick();tap('Enter');tick();
tap('KeyE');tap('Escape');tick();
assert(!game.tourMenu.active);
assert.deepEqual(starts,[2,1],'quick taps must survive between frames and Escape must only cancel');

// Pad Y is processed before A and the stick in the same consumeLook call.
pad.axes[1]=-1;
pad.buttons[0].pressed=true;
press(3);tick(55);
assert.equal(game.tourMenu.index,1,'Y + A + stick cannot move or confirm the menu on entry');
pad.buttons[0].pressed=false;
pad.axes[1]=0;tick();
press(14);press(0);
assert.deepEqual(starts,[2,1,0]);
game.snow={active:true,run:{ready:true},courseId:3,replay:{active:false},practiceKey(){}};
press(4);
assert.equal(game.tourMenu.index,3,'LB reopens the current venue at the start');
press(1);
assert(!game.tourMenu.active,'B cancels without also leaving the snow scene');

game.snow=null;
game.touch=Object.assign(Object.create(Touch.prototype),{shown:false,root:{}});
game.touch.update(true);
yo.axes[1]=-1;yo.set(3,true);tick();
yo.set(3,false);tick(30);
assert(game.tourMenu.index===0&&!yo.active&&!yo.inUse());
click('Polarlicht');tick();click('Start');tick();
assert(yo.active&&!yo.inUse()&&game.resized===1,'restore the virtual pad with fresh controls');
assert.deepEqual(starts,[2,1,0,2]);
console.log('Tour integration passed · keyboard, pad, simultaneous inputs, focus and touch');

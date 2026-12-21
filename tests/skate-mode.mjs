// Exercise the compiled menu with the real input preference and touch bindings.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const html=read('index.html'), code=read('assets/bermuda-game.js');
function part(start,end) {
  const i=code.indexOf(start), j=code.indexOf(end,i);
  assert(i>=0&&j>i,start);
  return code.slice(i,j);
}
const src=part('class xH{',';class Jl{')+';'+part('function createSkatePanel(','class wu{')+
  'class wu{'+part('static PAUSE_ROWS','setRetro(t){')+
  part('pause(){this.mode','walkmanSave(t,e){')+
  part('pauseSel=0;pauseKey','setVolume(t,e){')+
  part('resume(){this.mode','get timeMs(){')+'} return {wu,createSkatePanel,makeBoardInput,yo,Touch:_m}';
class Element {
  constructor(id){this.id=id}
  attrs={}; events={}; style={}; textContent=''; offsetHeight=320;
  classList={toggle(name,val){this[name]=val},add(name){this[name]=true},remove(name){this[name]=false}};
  closest(){return {clientHeight:195}}
  setAttribute(name,val){this.attrs[name]=val}
  scrollIntoView(options){this.scroll=options.block}
  addEventListener(name,fn){this.events[name]=fn}
  click(){this.events.click?.()}
}
class Button extends Element {}
const elements={};
for (const [,tag,id,attrs] of html.matchAll(/<([a-z]+)[^>]*? id="([^"]+)"([^>]*)>/g)) {
  const node=elements[id]=tag==='button'?new Button(id):new Element(id);
  node.hidden=attrs.includes('hidden');
}
const get=id=>{assert(elements[id],id);return elements[id]};
const doc={getElementById:get,body:new Element('body')};
const prefs=new Map(),storage={getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)};
const {wu,createSkatePanel,makeBoardInput,yo,Touch}=
  Function('document','HTMLButtonElement','localStorage',src)(doc,Button,storage);
const game=Object.assign(new wu,{
  mode:'playing',minimap:{expanded:false},player:{skating:false},snow:{active:false},
  sound:{levels:{voice:.5}},ui:{show(){}},showWalkman(){},showVolumes(){},persist(){},lockPointer(){},
  input:{keys:new Set(),pad:()=>yo.active?yo:null,holdA(){this.swallowA=true}},
  setVolume(k,v){this.sound.levels[k]=v}
});
const board=game.input.board=makeBoardInput(game);
const menu=game.skatePanel=createSkatePanel(game);
const key=code=>game.pauseKey(code), frame=(dt=.016)=>menu.frame(dt);
const chip=get('skate-chip'), row=get('skate-mode'), more=get('skate-more');
function check(sim) {
  assert.equal(board.isSim(),sim);
  assert.equal(get('skate-sim').attrs['aria-pressed'],String(sim));
  assert.equal(get('skate-arc').attrs['aria-pressed'],String(!sim));
  assert.equal(get('skate-sim-guide').hidden,!sim);
  assert.equal(get('skate-arc-guide').hidden,sim);
  assert.equal(get('skate-status').textContent,sim?'Simulation':'Arcade');
}
frame(); check(true); assert(chip.hidden);
game.pause();
key('ArrowDown');
assert(row.classList.sel);
assert.equal(row.scroll,'start');
key('PadRight'); check(false);
key('ArrowRight'); check(false);
key('PadA'); check(true); assert(game.input.swallowA);
key('Enter'); check(false);
key('ArrowLeft'); check(true);
key('PadX'); assert(!get('skate-extra').hidden);
key('KeyX'); assert(get('skate-extra').hidden);
more.click(); assert.equal(more.attrs['aria-expanded'],'true');
get('skate-arc').click(); check(false); assert(get('skate-extra').hidden);
key('PadX'); assert(get('skate-extra').hidden);
key('PadUp'); key('PadUp'); key('PadUp'); key('PadUp');
assert(get('vol-row-voice').classList.sel);
key('PadRight'); assert.equal(game.sound.levels.voice,.6); check(false);
key('PadStart'); assert.equal(game.mode,'playing');
game.player.skating=true; menu.mount(); frame();
assert(!chip.hidden); assert.match(get('skate-tip').textContent,/Leertaste halten/);
frame(6); assert(get('skate-tip').hidden);
game.pause(); assert(chip.hidden);
get('skate-sim').click(); check(true); assert(row.classList.sel);
key('Escape'); frame();
assert.match(get('skate-tip').textContent,/↓ dann ↑/);
assert(doc.body.classList['skate-flick']);

// Drag the actual virtual right stick downward. The hint appears before pop.
const stick=new Element('stick');
stick.querySelector=()=>({style:{}});
stick.getBoundingClientRect=()=>({left:0,top:0,width:130,height:130});
stick.setPointerCapture=()=>{};
Touch.prototype.bindStick(stick,2);
yo.active=true;
stick.events.pointerdown({pointerId:1,clientX:65,clientY:117,preventDefault(){}});
frame(); assert.match(get('skate-live').textContent,/OLLIE/); assert(get('skate-tip').hidden);
stick.events.pointercancel({type:'pointercancel',pointerId:1});
frame(); assert.equal(get('skate-live').textContent,'');
for (const [object,key,value] of [
  [game.minimap,'expanded',true],[game.snow,'active',true],[game,'tourMenu',{active:true}],
  [game,'mode','title'],[game.player,'skating',false]
]) {
  const old=object[key]; object[key]=value; frame();
  assert(chip.hidden); assert(!doc.body.classList['skate-flick']);
  object[key]=old; frame(); assert(!chip.hidden);
}
game.pause(); get('skate-arc').click(); key('PadB'); frame();
assert(!doc.body.classList['skate-flick']); assert.equal(get('skate-live').textContent,'');
assert(!makeBoardInput(game).isSim(),'Arcade survives a reload');
assert.match(code,/this\.ui\.tick\(t\),this\.skatePanel\.frame\(t\)/);
assert.match(code,/noteAction\("skateon"\),this\.skatePanel\.mount\(\)/);
assert.equal((html.match(/<span><i class="(?:sw|se|w|e)">/g)||[]).length,8);
console.log('Skate mode OK: keyboard, pad, tap, touch stick, trick list, HUD visibility, saved preference');

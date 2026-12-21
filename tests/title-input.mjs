// Exercise the title controller against the IDs in the shipped HTML.
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),code=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(a,b){
  const i=code.indexOf(a),j=code.indexOf(b,i);
  assert(i>=0&&j>i,a+".."+b);
  return code.slice(i,j);
}
const src=part('const qt={',',ir={roll:')+';const '+part('qT={',',eI={')+';const ys={characters:qT,npcs:JT,title:tI};const Cr=x=>x;'+
 part('function nc(){','const Ow=new Map')+part('function yI(){','const Qw=new Map')+part('function bm(a)','const hI=')+
 part('function bd(){','function zb(a)')+part('function j1(a)','const Gi=')+
 part('const vt=a=>document.getElementById(a);class wY','setPrompt(t,e){')+'} class S {'+
 part('onKey(t){if(this.tourMenu','itemCounts(){const t=this.counts;')+part('cycleCharacter(t){','toTitle(){this.tourMenu')+
 '}return {Ui:wY,Session:S,bd,xo,bm}';
function node(tag='div',hidden=false){
 return {tag,hidden,children:[],dataset:{},on:{},scrollTop:0,style:{setProperty(k,v){this[k]=v}},
 classList:{toggle(k,v){this[k]=v}},setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},toggleAttribute(k,v){this[k]=v},
 appendChild(child){this.children.push(child)},click(){return this.on.click?.({})},value:'',
 addEventListener(name,fn){this.on[name]=fn},focus(){doc.activeElement=this},select(){}};
}
const ids={};for(const m of html.matchAll(/<([a-z]+)[^>]*? id="([^"]+)"([^>]*)>/g))ids[m[2]]=node(m[1],m[3].includes('hidden'));
const doc={getElementById(id){assert(id in ids,id);return ids[id]},createElement:node,querySelector(q){return q==='.char.selected'?ids.characters.children.find(c=>c.classList.selected):null},querySelectorAll(q){return ids.characters.children}};
const win={innerWidth:1920,innerHeight:1080,addEventListener(k,v){this[k]=v}};
const {Ui,Session,bd,xo,bm}=Function('document','window',src)(doc,win);
const stats={new:0,cont:0,host:0,join:0,lobby:0,chars:[]};
const ui=new Ui({onNew(){stats.new++},onContinue(){stats.cont++},onHost(){stats.host++},onJoin(){stats.join++},onLobby(){stats.lobby++},onCharacter(id){stats.chars.push(id)}});
const game=Object.assign(new Session(),{
 ui,input:{holdA(){}},opts:{test:true},mode:'title',atmOpen:-1,asking:-1,casinoOpen:-1,basket:[],
 ride:{car:-1},player:{},dispatch:{},skateHud:{update(){}},stopSkate(){},snowDistance(){return 1},
 overlay:{visible:false},avatar:{wanted:'josh'},setCharacter(t){this.avatar.wanted=t},newGame(){stats.new++},continueGame(){stats.cont++}
});
const cards=ids.characters.children.map(c=>({name:c.children.at(-1).textContent,style:c.style,src:c.children[0].src}));
assert(cards.length>1);
assert(cards.every(c=>c.src&&c.style.top));

ui.show('title');ui.selectCharacter('josh');
assert.equal(ids['title-count'].textContent,'01 / '+cards.length);
ids['char-prev'].click();assert.equal(ids['hero-name'].textContent,cards.at(-1).name);
ids['char-next'].click();assert.equal(ids['hero-name'].textContent,cards[0].name);
game.onKey('PadRight');assert.equal(ids['hero-name'].textContent,cards[1].name);
for(let f=0;f<=12;f++){
 ui.setContinue({found:Array(f).fill(1),timeMs:123000,bestMs:119000},12);
 assert.equal(ids['btn-continue'].hidden,f===0||f===12);
 assert.equal(ids['continue-progress'].textContent,(!f||f===12)?'':f+'/12 · 02:03');
}
game.onKey('PadA');assert.equal(stats.new,1);
ui.setContinue({found:[1],timeMs:123000,bestMs:119000},12);
game.onKey('PadA');assert.equal(stats.cont,1);
ids['btn-help'].click();game.onKey('PadDown');assert.equal(ids.help.scrollTop,80);
game.onKey('PadStart');assert.equal(stats.new,1);
game.onKey('Escape');assert(ids.help.hidden);
ids['btn-lobby'].click();assert(ids.title.inert);
game.onKey('PadA');assert.equal(stats.cont,1);
ids['lobby-code'].value='TEST';game.onKey('PadA');assert.equal(stats.lobby,1);
game.onKey('PadB');assert(!ids.title.inert&&!ui.codeWinOpen);
ids['btn-lobby'].click();ui.show('none');assert(!ids.title.inert&&!ui.codeWinOpen);
for(const [w,h] of [[320,568],[390,844],[1024,768],[640,360],[844,390],[1920,1080]]){
 Object.assign(win,{innerWidth:w,innerHeight:h});win.resize();assert(Number(ids['title-stage'].style['--k'])>0);
}
console.log('Title menu, progress, help and lobby inputs passed',cards.length,'characters');

import {installLauncher} from "./launcher.mjs";
import {mobilePerformance} from './mobile-performance.mjs';
import {installFox} from './fox-kick.mjs';
import {installWalachi} from './walachi.mjs';
import {improveBowling} from '../assets/bowling.js';
import {improveAtmSign} from '../assets/atm-sign.js';
import {improveCloudLounge} from '../assets/cloud-lounge.js';
import {improveUpstairs} from '../assets/upstairs.js';
import {improveBiancaWalk} from "../assets/bianca-walk.js";
import {improveBoardRuntime} from '../assets/board-runtime.js';
// Run from the repository root with Node 24. Use --check in tests.
// Compose once before publishing so the browser cannot accidentally mix
// older pose code with current physics or silently load the base game.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {improveMotion} from '../assets/motion.js';
import {improveSnowStyle} from '../assets/snow-style.js';
import {improveSnow} from '../assets/snow-physics.js';
import {improveCamera} from '../assets/snow-camera.js';
import {improveTrails} from '../assets/snow-trails.js';
import {improveSnowPeers} from '../assets/snow-peers.js';
import {improveSkate} from '../assets/skate-physics.js';
import {improveSkateCamera} from '../assets/skate-camera.js';
import {improveBoardInput} from '../assets/board-input.js';
import {improveSkateMode} from '../assets/skate-mode.js';
import {improveBoardSound} from '../assets/board-sound.js';
import {improveSkatePeers} from '../assets/skate-peers.js';
import {improveSkateTricks} from '../assets/skate-tricks.js';
import {improveSkateContact} from '../assets/skate-contact.js';
import {improveSnowContact} from '../assets/snow-contact.js';
import {improveSnowDetail} from '../assets/snow-detail.js';

import {installCourses} from '../assets/snow-courses.js';
import * as snowLayout from '../assets/snow-layout.js';
import {improveTourRuntime} from '../assets/snow-tour.js';
import {improveTourWorld} from '../assets/snow-world.js';
import {SnowArt} from '../assets/snow-art.js';
import {SnowMetro} from '../assets/snow-metro.js';
import {SnowHighlands} from '../assets/snow-highlands.js';
import {SnowWild} from '../assets/snow-wild.js';
import {SnowSelect} from '../assets/snow-select.js';

const base=[
 ['skip:["mina","kunzt66"','skip:["bartu","mina","kunzt66"'],
 ['M.push(yG(),mG())','M.push(yG(),mG(),Bartu53.address(o2.bld_658,mi))'],
 ['const d=o.layout==="mina"?JY','const d=o.layout==="bartu"?Bartu53.attach(K7,o,r,c,this.street,this.rooms,s,this.spots,qe.interiorY):o.layout==="mina"?JY']
];
// Keep the customer display to Robert's left, clear of the player's sightline.
const registerEdits = [
 ['l.box(-1.005,1.181,B,.15,.3,.146,Vs)', 'l.box(-1.005,1.121,B-.365,.15,.155,.146,Vs)'],
 ['l.box(-1.002,1.424,B,.08,.37,.584,Vs)', 'l.box(-1.002,1.286,B-.365,.08,.256,.468,Vs)'],
 ['l.box(-.955,1.424,B,.018,.293,.51,', 'l.box(-.955,1.286,B-.365,.018,.203,.416,'],
 ['l.box(-.941,1.46,B,.015,.013,.347,', 'l.box(-.941,1.312,B-.365,.015,.013,.28,']
]
// Keep the procedural can and pack so the original GLBs cannot overwrite the labels.
const minaEdits = [
  ['name:"Lost Mary"', 'name:"Vape"'],
  ['name:"TEREA · IQOS"', 'name:"iFrogs"'],
  ['name:"Jägermeister Shot"', 'name:"Hirsch Shot"'],
  ['terea:"TEREA",jaeger:"Jäger Shot"', 'terea:"iFrogs",jaeger:"Hirsch Shot"'],
  ['ze(t,"LOST MARY"', 'ze(t,"Vape"'],
  ['e("TEREA",131', 'e("iFrogs",131'],
  ['e("IQOS ILUMA",291,35),', ''],
  ['e("Jägermeister",291', 'e("Hirsch Shot",291'],
  [',jaeger:["minaJaeger",.054,.123,.032,.08]', ''],
  ["name:\"Takis Fuego\"","name:\"Fuego Sticks\""],
  ["name:\"Vogue Bleue\"","name:\"Cavar Bleue\""],
  ["name:\"Jacky Cola\"","name:\"Penner Granate\""],
  ["takis:\"Takis\",vogue:\"Vogue\"","takis:\"Fuego Sticks\",vogue:\"Cavar Bleue\""],
  ["jacky:\"Jacky Cola\"","jacky:\"Penner Granate\""],
  ["function wm(a,t){","function wm(a,t){if(minaLabel(a,t))return;"],
  ["function bk(a){","function bk(a){if(minaLabel(\"takis\",a))return;"],
  ["function mk(a,t,e){","function mk(a,t,e){if(e===\"chips\"&&[2,4].includes(t%6)&&minaLabel(\"takis\",a,100,134))return;"],
  ["\"Lays\",\"Takis\",\"Nachos\",\"Takis\"","\"Lays\",\"Fuego\",\"Nachos\",\"Fuego\""],
  ["ze(a,\"Takis\",0,-6","ze(a,\"Fuego\",0,-6"],
  ["ze(a,\"FUEGO\",0,84","ze(a,\"STICKS\",0,84"],
  ["e(\"Vogue\",344","e(\"Cavar\",344"],
  ["e(\"JACK DANIEL’S\",91","e(\"PENNER\",91"],
  ["e(\"Coca-Cola\",359","e(\"Granate\",359"],
  [",vogue:[\"minaVogue\",.064,.113,.026,.0565]",""],
  [",jacky:[\"minaJacky\",.068,.132,.068,.065]",""],
  ["o(r,l,.0131)}return r3","o(r,l,.0131);if(a===\"vogue\")o(r,l,-.0131).rotation.y=Math.PI}return r3"]
];
const full=[...minaEdits,...registerEdits,...base.slice(0,2),
 ['I={take(B){return T[B]?.visible?', 'I={cashier:MinaRobert.cashier(r,ss.register,()=>J0.loadAsync(Cr("assets/npcs/robert.glb?v=2"))),take(B){return T[B]?.visible?'],
 ['this.restoreBasket(),this.ui.toast("Mina Shop · "+ye(s)', 'this.restoreBasket(),e.cashier.paid(),this.ui.toast("Robert · "+ye(s)'],
 ['"Kasse · "+ye(w)+" bezahlen":"Kasse":y+', '"Robert · "+ye(w)+" bezahlen":"Robert · Kasse":y+'],
 ['assignZones(){for(const t of od)','assignZones(){for(const t of ["jj","jona","freako"])mo("npc",t,"bartu");for(const t of od)'],
 [base[2][0],base[2][1].replace('qe.interiorY)','qe.interiorY,gl,Xn)')],
 ['this.bars?.show(t),this.bars?.list[t]?.russian?.load()', 'this.bars?.show(t),this.bars?.list[t]?.mina?.cashier.load(),this.bars?.list[t]?.gelato?.load(),this.bars?.list[t]?.russian?.load()'],
 ['this.clock+=t,this.alpha=e,this.mobile&&this.mobileShadows(t)', 'this.clock+=t,this.alpha=e,this.bars?.list[this.inside]?.mina?.cashier.update(t,this.player.pos),this.bars?.list[this.inside]?.gelato?.update(t),this.mobile&&this.mobileShadows(t)'],
 ['else if(t.kind==="office"){const s=this.bars.list.findIndex', 'else if(t.kind==="gelato")this.bars.list[t.bar].gelato.buy(this);else if(t.kind==="office"){const s=this.bars.list.findIndex'],
 ['else if(t.kind==="office")this.ui.setPrompt', 'else if(t.kind==="gelato")this.bars.list[t.bar].gelato.prompt(this.ui,g);else if(t.kind==="office")this.ui.setPrompt'],
 ['else if((t==="KeyQ"||t==="PadX")&&this.mode==="playing"&&this.basket.length)', 'else if((t==="KeyQ"||t==="PadX")&&this.mode==="playing"&&this.spot?.kind==="gelato"&&!this.busy)this.bars.list[this.spot.bar].gelato.next();else if((t==="KeyQ"||t==="PadX")&&this.mode==="playing"&&this.basket.length)'],
 ['const l=Va,h=this.minaAction,c=h?.id', 'if(this.minaAction?.gelato)return this.minaAction.gelato(this,t);const l=Va,h=this.minaAction,c=h?.id']
];

const read = path => readFileSync(path,'utf8');
let source = read('assets/index-CHTsBvHK.js');
for(const [before, after] of full) {
  const pos=source.indexOf(before);
  if(pos<0 || pos!==source.lastIndexOf(before)) throw Error('City version mismatch: '+before);
  source=source.replace(before,()=>after);
}
for (const stage of [improveMotion,improveSnowStyle,improveSnow,improveCamera,
                     improveTrails,improveSnowPeers,improveSkate,improveSkateCamera,improveBoardInput,
                     improveSkateTricks,improveSkatePeers,improveBoardSound,improveSkateContact,improveSnowContact,improveSnowDetail,improveBoardRuntime]) {
  source=stage(source);
}
source=installCourses(source,snowLayout.SnowLayout);
if(snowLayout.improveLayoutPhysics)source=snowLayout.improveLayoutPhysics(source);
source=improveTourWorld(source,[SnowArt,SnowMetro,SnowHighlands,SnowWild]);
source=improveTourRuntime(source,SnowSelect);
source=improveSkateMode(source);
source=improveBiancaWalk(source);
source=improveUpstairs(source);
source=improveCloudLounge(source);
source=improveAtmSign(source);
source=improveBowling(source);
source=installWalachi(source);
source=installLauncher(source);
source=installFox(source);
source=mobilePerformance(source);
const foxVersion=createHash("sha256").update(read("assets/fox-kick.js")).digest("hex").slice(0,12);
const walachiVersion=createHash('sha256').update(
  ['walachi','walachi-food','walachi-sign','walachi-thorsten','walachi-meal']
    .map(name=>read('assets/'+name+'.js')).join('\n')
).digest('hex').slice(0,12);
const header = `// Generated by scripts/build-game.mjs
import * as FoxKick from "./fox-kick.js?v=${foxVersion}";
import * as Walachi from "./walachi.js?v=${walachiVersion}";
import {minaLabel} from "./mina-labels.js";
import * as MinaRobert from "./mina-robert.js?v=2";
import * as Bartu53 from "./bartu.js?eis2";
`;
const code=header+source;
const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:code,encoding:'utf8'});
if(check.status!==0) throw Error(check.stderr);
const version=createHash('sha256').update(code).digest('hex').slice(0,12);
const dest='assets/bermuda-game.js';
const entry='assets/bartu-start.js';
function update(file,value) {
  if(process.argv.includes('--check')) {
    if(read(file)!==value) throw Error('Please rebuild '+file);
  } else writeFileSync(file,value);
}
function inject(path,anchor,change) {
  const src=read(path);
  if(src.match(anchor)?.length!==1) throw Error('Missing version in '+path);
  update(path,src.replace(anchor,change));
}
update(dest,code);
inject(entry,/bermuda-game\.js\?v=[a-z0-9]+/g,'bermuda-game.js?v='+version);
inject('index.html',/bartu-start\.js\?v=[a-z0-9]+/g,'bartu-start.js?v='+version);
console.log('Bermuda',version,Buffer.byteLength(code),'bytes');

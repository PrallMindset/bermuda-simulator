// Run after scripts/build-game.mjs from the repository root with Node 24.
// Test real game controller classes against browser events and high-refresh display timing.
import fs from 'node:fs';
import assert from 'node:assert/strict';
function setup(path){
 const changed=fs.readFileSync(path,'utf8');
 const src=changed.slice(changed.indexOf('class xH{'),changed.indexOf('class vH extends h2{'));
 const callbacks={}, canvas={addEventListener(){}}, win={addEventListener(name,fn){callbacks[name]=fn}};
 const gamepad={connected:true,buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0,0,0]};
 const nav={getGamepads(){return [gamepad]}};
 const {input,yo,make}=Function('window','document','navigator','As',src+'; return {input:new Jl(document),yo,make:makeBoardInput}')(win,canvas,nav,{padDeadzone:.15,padMenuOn:.6,padMenuOff:.3,padSpeed:2,mouse:.003});
 const game={mode:'playing',input,player:{skating:true},snow:{active:false,replay:{active:false},run:{}}};
 input.board=make(game);
 const state={};
 function tick(){input.sample(state);return structuredClone(state)}
 function draw(){input.consumeLook(1/120,{})}
 function key(code,pressed){callbacks[pressed?'keydown':'keyup']({code,preventDefault(){},repeat:false})}
 function press(index,pressed){gamepad.buttons[index].pressed=pressed}
 return {game,tick,draw,yo,key,press,gamepad}
}
{
 const path='assets/bermuda-game.js';
 const {game,tick,draw,yo,key,press,gamepad}=setup(path);
 let count=0;
 for(const snow of [false,true]) {
   game.snow.active=snow; game.player.skating=!snow;
   for (const [index,code,name] of [[0,'Space','a'],[2,'KeyJ','x'],[3,'KeyK','y'],[4,'KeyU','lb'],[5,'KeyO','rb'],[6,'KeyG','lt'],[7,'KeyH','rt']]) {
     for(const kind of ['touch','keyboard','gamepad']) {
       yo.active=kind==='touch';
       const event=(v)=>kind==='touch'?yo.set(index,v):kind==='gamepad'?press(index,v):key(code,v);
       // First a short tap on a render frame with no simulation tick.
       event(true); draw(); event(false); draw();
       let a=tick(); assert.equal(a.btn[name],true,kind+' '+name);
       if(index===0) assert(a.jump);
       assert.equal(tick().btn[name],false);draw();
       // Next a sustained press and the release during ordinary frames.
       event(true);for(let n=0;n<6;n++){assert.equal(tick().btn[name],true);draw()}
       event(false);assert.equal(tick().btn[name],false,kind+' '+name+' extra input after release');draw(); count++;
     }
   }
 }
 game.snow.active=false;game.player.skating=true;
 gamepad.axes=[.13,.40,0,0];
 let p=tick();assert(Math.abs(p.moveX/p.moveY+.325)<1e-6);
 gamepad.axes=[.04,.04,0,0];assert.equal(tick().moveX,0);
 gamepad.axes=[.68,-.68,0,0];press(2,true);draw();press(2,false);gamepad.axes=[0,0,0,0];draw();p=tick();assert(p.btn.x&&p.moveY>.5&&p.moveX>.5);
 game.player.skating=false;gamepad.axes=[.13,.40,0,0];p=tick();assert.equal(p.moveX,0); assert(Math.abs(p.moveY+.25/.85)<1e-6);
 key("KeyJ",true);key("KeyJ",false);draw();game.player.skating=true;assert.equal(tick().btn.x,false);
 key("KeyJ",true);key("KeyJ",false);game.mode="paused";draw();game.mode="playing";assert.equal(tick().btn.x,false);
 console.log(path,'PASS',count,'sport/button/device input tests + edge cases');
}

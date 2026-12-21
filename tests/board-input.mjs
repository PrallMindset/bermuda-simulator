// Feed the release's real input handlers, touch bindings and fixed-step board
// controllers. Run with Node 24 after scripts/build-game.mjs.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {z as rapier} from '../assets/rapier-DF-pmKUu.js';
await rapier.init();
const code=fs.readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
function part(a,b){
  const i=code.indexOf(a), j=code.indexOf(b,i);
  assert(i>=0 && j>i,a);
  return code.slice(i,j);
}
const src=part('const BermudaMotion','import{z as Yi}')+part('const qt={','const Ew=new jt;')+
  part('const Es=Ae.fixedDt','const Wx=["s","x","h"')+part('const yr={','function Cj(')+
  part('const lr=$t.grind','function gA(')+part('const Df=qt.height/2','const pY=Math.round')+
  'class Session{'+part('skateCharge=0;skateBtn={};','get skateState()')+
  part('skateReset(){this.skateCharge=', 'skateBail(){this.combo.fail()')+
  part('onKey(t){if(this.tourMenu?.active','itemCounts(){const t=this.counts;')+
  part('advance(t){this.stepWalkman()','render(t,e){if(this.tourMenu?.active)')+
  part('fixedStep(){if(this.tourMenu?.active||this.mode!=="playing")','this.reloadT=Math.max(0,this.reloadT-Ae.fixedDt)')+'}}'+
  'class Snow{'+part('practiceKey(t){const e=this.run','restart(t=this.run.alpine')+
  part('stepPose(){const t=this.run','draw(t,e,s,i=1,n=0)')+'}';
const instantiate=Function('window','document','navigator','Yi','performance',src+
  ';return {input:new Jl(document),yo,make:makeBoardInput,Touch:_m,Run:h2,Race:eh,Snow,Session,World:Xj,Rider:uY,Tricks:lA,Score:_j,Balance:Sj,Manual:Ej,dt:Ae.fixedDt}');

export function setup(sim=false){
  let now=0;
  const callbacks={}, canvas={addEventListener(){}}, win={addEventListener(name,fn){callbacks[name]=fn}};
  const gamepad={connected:true,buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0,0,0]};
  const nav={getGamepads(){return [gamepad]}};
  const {input,yo,make,Touch,Run,Race,Snow,Session,...physics}=instantiate(win,canvas,nav,rapier,{now:()=>now});
  const game=Object.assign(new Session(),{
    mode:'playing',opts:{test:true},input,player:{skating:true,grind:{}},inState:{},snowStick:{},
    acc:0,stepWalkman(){},stepGifts(){},sound:{play(){}},
    snow:Object.assign(new Snow(),{active:false,replay:{active:false},run:new Run(),rider:{step(){}},pack:[]}),
    asking:-1,atmOpen:-1,casinoOpen:-1,basket:[],overlay:{visible:false}
  });
  input.board=make(game);
  if (sim!==null) input.board.setSim(sim);
  function tick(){input.sample(game.inState);return structuredClone(game.inState)}
  function draw(dt=1/120){now+=1000*dt;input.consumeLook(dt,{})}
  function key(code,pressed){callbacks[pressed?'keydown':'keyup']({code,preventDefault(){},repeat:false})}
  function press(index,pressed){gamepad.buttons[index].pressed=pressed}
  function snow(race=false){
    game.snow.active=true;game.player.skating=false;input.onKey=code=>game.onKey(code);
    if(race)game.snow.run=new Race();
    return Object.assign(game.snow.run,{ready:false,speed:22});
  }
  // Small DOM stand-ins supply geometry and dispatch the original pointer handlers.
  function touch(){
    yo.active=true;
    const controller=Object.create(Touch.prototype);
    function control(left,top,width){
      const events={}, classList=new Set(), knob={style:{}};
      classList.remove=classList.delete;
      const element={
        classList,querySelector:()=>knob,addEventListener:(name,fn)=>events[name]=fn,
        getBoundingClientRect:()=>({left,top,width,height:width}),
        setPointerCapture(id){this.id=id},hasPointerCapture(id){return id===this.id}
      };
      function send(type,id,x=0,y=0){
        events['pointer'+type]?.({type:'pointer'+type,pointerType:'touch',pointerId:id,preventDefault(){},
          clientX:left+width/2+x,clientY:top+width/2+y});
        if(type==='up'||type==='cancel'){
          if(element.id===id) element.id=null;
          events.lostpointercapture?.({type:'lostpointercapture',pointerId:id,preventDefault(){}});
        }
      }
      return {element,send};
    }
    const a=control(50,100,56), x=control(0,50,56), lt=control(0,0,56), rt=control(220,0,56);
    const left=control(0,250,130), right=control(170,250,130);
    a.element.parentElement={querySelector:()=>x.element};
    controller.bindButton(a.element,0);
    controller.bindButton(x.element,2);
    controller.bindButton(lt.element,6);
    controller.bindButton(rt.element,7);
    controller.bindStick(left.element,0);
    controller.bindStick(right.element,2);
    return {a:a.send,x:x.send,lt:lt.send,rt:rt.send,left:left.send,right:right.send};
  }
  return {game,tick,draw,yo,key,press,gamepad,callbacks,snow,touch,physics};
}
if(import.meta.main){
{
  const {game,tick,draw,yo,key,press,gamepad,callbacks}=setup();
  let count=0;
  for(const snow of [false,true]) {
    game.snow.active=snow; game.player.skating=!snow;
    for (const [index,code,name] of [[0,'Space','a'],[2,'KeyJ','x'],[3,'KeyK','y'],[4,'KeyU','lb'],[5,'KeyO','rb'],[6,'KeyG','lt'],[7,'KeyH','rt']]) {
      for(const kind of ['touch','keyboard','gamepad']) {
        yo.active=kind==='touch';
        const event=v=>kind==='touch'?yo.set(index,v):kind==='gamepad'?press(index,v):key(code,v);
        // First a short tap on a render frame with no simulation tick.
        event(true); draw(); event(false); draw();
        const a=tick(); assert.equal(a.btn[name],true,kind+' '+name);
        if(index===0) assert(a.jump);
        assert.equal(tick().btn[name],false);draw();
        // On a slow display the physics loop can run four ticks before the UI.
        if(kind==='touch'){
          event(true);event(false);
          assert.deepEqual(Array.from({length:4},()=>tick().btn[name]),[true,false,false,false]);draw();
        }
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
  gamepad.axes=[.68,-.68,0,0];press(2,true);draw();press(2,false);gamepad.axes=[0,0,0,0];draw();p=tick();
  assert(p.btn.x&&p.trickDir==='ur'&&p.moveX===0&&p.moveY===0);
  assert.equal(tick().trickDir,undefined);
  gamepad.axes=[-1,0,0,0];press(2,true);draw();gamepad.axes=[0,-1,0,0];p=tick();
  assert.equal(p.trickDir,'l');assert.equal(p.moveY,1);
  press(2,false);gamepad.axes=[0,0,0,0];draw();tick();
  // A consumed by a menu must not also charge an ollie on resume.
  game.input.holdA();press(0,true);draw();press(0,false);draw();assert(!tick().btn.a);
  game.input.holdA();press(0,true);draw();assert(!tick().btn.a);
  press(0,false);tick();press(0,true);assert(tick().btn.a);press(0,false);
  game.player.skating=false;gamepad.axes=[.13,.40,0,0];p=tick();assert.equal(p.moveX,0); assert(Math.abs(p.moveY+.25/.85)<1e-6);
  key("KeyJ",true);key("KeyJ",false);draw();game.player.skating=true;assert.equal(tick().btn.x,false);
  key("KeyJ",true);key("KeyJ",false);game.mode="paused";draw();game.mode="playing";assert.equal(tick().btn.x,false);
  key("KeyJ",true);callbacks.blur();assert(!tick().btn.x);
  key('KeyJ',true);key('KeyJ',false);
  game.input.override={moveX:.5,moveY:0,btn:{}};
  assert.equal(tick().moveX,.5);game.input.override=null;assert(!tick().btn.x);
  let entries=0;game.use=()=>entries++;
  game.player.grind.edge={};game.onKey('PadY');assert.equal(entries,0);
  game.player.grind.edge=null;game.onKey('PadY');assert.equal(entries,1);
  game.basket=['item'];game.onKey('PadX');
  game.spot={kind:'gelato'};game.onKey('PadX');
  console.log(count,'board/button/device combinations OK');
}
{
  const {tick,touch,game,draw}=setup();
  const {a,left,lt,x}=touch();
  // Soft centre near full forward. No effect on diagonals or on foot.
  left('down',1,2,-46.8);assert.equal(tick().moveX,0);
  left('move',1,4,-46.8);assert(tick().moveX>0);
  left('move',1,-40,-40);const p=tick();
  assert(Math.abs(p.moveX+Math.SQRT1_2)<1e-6&&Math.abs(p.moveY-Math.SQRT1_2)<1e-6);
  left('up',1);
  a('down',2);a('move',2,-25,-25);assert(tick().btn.a);
  a('cancel',2);const after=tick();assert(!after.btn.x&&!after.btn.a);
  // A move may be coalesced into pointerup on a busy display.
  a('down',2);a('up',2,-50,-50);assert(tick().btn.x);assert(!tick().btn.x);
  lt('down',3);lt('up',3);x('down',2);x('up',2);
  assert.equal(tick().trickDir,'n','a released LT must not modify X');
  draw();
  game.player.skating=false;
  a('down',2);a('move',2,-50,-50);assert(!tick().btn.x);a('up',2);
}

// One ollie, one scored flip and one landing. Release all directional and
// modifier inputs before physics consumes the button edge.
const flips=[
  ['kickflip',0,0],['heelflip',-1,0],['varialkick',1,0],['impossible',0,1],['shuvit',0,-1],
  ['hardflip',-1,1],['inward',1,1],['tre',-1,-1],['shuv360',1,-1],['varial',0,0,true]
];
for(const fps of [15,30,60,90,120,144]) for(const kind of ['touch','keyboard','gamepad'])
for(const [name,x,y,lt] of flips){
  const {game,draw,touch,physics,key,gamepad,press}=setup();
  const {World,Rider,Score,Balance,Manual,Tricks,dt}=physics;
  const world=new World();
  world.addBox(0,-.25,0,40,.25,40);world.step();
  const player=new Rider(world);
  player.skating=true;player.resetRide();player.teleport(0,0,-12);player.grounded=true;player.skateSpeed=8;
  const actions=[];
  Object.assign(game,{player,skateTricks:new Tricks(),combo:new Score(),balance:new Balance(),manualIn:new Manual(),
    skateLand:0,skateOllies:0,sound:{skid(){},play(){}},duel:{noteAction(name){actions.push(name)}}});
  game.input.onKey=code=>game.onKey(code);
  const pad=kind==='touch'?touch():null;
  const jump=value=>pad?pad.a(value?'down':'up',1):kind==='keyboard'?key('Space',value):press(0,value);
  const swipe=Math.ceil(.25*fps);
  let accumulator=0;
  for(let f=0;f<fps*1.5;f++){
    if(f===0)jump(true);
    if(f===swipe){
      if(pad){
        if(x||y)pad.left('down',2,x*47,-y*47);
        if(lt)pad.lt('down',3);
        pad.a('move',1,-50,-50);pad.a('move',1,-52,-48);pad.a('up',1,-50,-50);
        if(x||y)pad.left('up',2);
        if(lt)pad.lt('up',3);
      } else if(kind==='keyboard'){
        jump(false);
        const keys=[x&&(x<0?'KeyA':'KeyD'),y&&(y>0?'KeyW':'KeyS'),lt&&'KeyG','KeyJ'].filter(Boolean);
        for(const code of keys)key(code,true);
        for(const code of keys)key(code,false);
      } else {
        jump(false);
        gamepad.axes=[x,-y,0,0];press(6,!!lt);press(2,true);draw(0);
        gamepad.axes=[0,0,0,0];press(6,false);press(2,false);
      }
    }
    accumulator+=60/fps;
    while(accumulator>=1){
      accumulator--;
      game.input.sample(game.inState);
      player.step(game.inState,0);
      game.stepSkate(dt);
      world.step();
    }
    draw(1/fps);
  }
  assert(player.grounded&&player.ollies===1&&player.landCount===1);
  assert.deepEqual(actions.filter(x=>x!=='push'),['ollie',name],kind+' '+name+' '+fps+'Hz');
  assert(game.combo.total+game.combo.score>=100&&!game.skateGrab);
  assert(Math.abs(player.pos.x)<.01);
  world.world.free();
}

// Sample a complete flick between ticks, then drive actual snow physics.
// A loose direction or a stale gesture must not count as a jump.
for(const kind of ['touch','keyboard','gamepad']){
  const {game,snow,touch,gamepad,draw,key}=setup();
  const run=snow(), step=()=>game.fixedStep();
  const pad=kind==='touch'?touch():null;
  function flick(y){
    if (pad){pad.right('down',3,0,y*47);pad.right('up',3);}
    else if(kind==='keyboard'){
      const code=y>0?'ArrowDown':'ArrowUp';
      key(code,true);key(code,false);
    } else {
      gamepad.axes[3]=y;draw();gamepad.axes[3]=0;draw();
    }
  }
  flick(1);draw(.23);flick(-1);step();step();
  assert(!run.air);
  flick(1);flick(-1);step();step();
  assert(run.air && run.vy>0,kind+' missed flick');
  for(let k=0;k<120&&run.air;k++)step();
  assert(!run.air&&run.event==='land'&&run.flip===0&&run.spin===0);
  for(let k=0;k<6;k++){step();assert(!run.air)}
  if(pad){
    pad.right('down',3,0,47);pad.right('move',3,0,-47);pad.right('cancel',3);
    step();step();assert(!run.air);
  } else {
    gamepad.axes=[0,0,.2,-.8];game.input.rightStick(game.snowStick);
    assert(Math.abs(game.snowStick.x/game.snowStick.y+.25)<1e-6);
  }
}

// Use the shipped advance/fixedStep order, including rival updates for a race.
// Change edge, tap jump, grab and let go well before or just at touchdown.
for(const race of [false,true])for(const kind of ['touch','keyboard','gamepad'])
for(const fps of [15,30,60,90,120,144])for(const late of [false,true]){
  const {game,snow,touch,gamepad,draw,key,press}=setup();
  const run=snow(race),pad=kind==='touch'?touch():null;
  const events=[];
  let grabbed=false,released=false,minEdge=0,maxEdge=0;
  game.snow.rider.step=r=>{
    minEdge=Math.min(minEdge,r.control.edge);
    maxEdge=Math.max(maxEdge,r.control.edge);
    if(r.event)events.push(r.event);
    if(released)assert(!r.grab&&!game.inState.btn.rt);
  };
  function steer(x){
    if(pad)pad.left(x<0?'down':x?'move':'up',1,x*47,0);
    else if(kind==='keyboard'){key('KeyA',x<0);key('KeyD',x>0)}
    else gamepad.axes[0]=x;
  }
  function button(id,code,name,value){
    if(pad)pad[name](value?'down':'up',id+2);
    else if(kind==='keyboard')key(code,value);
    else press(id,value);
  }
  const jump=Math.ceil(.36*fps);
  // At 60 Hz check the exact six-tick grab release deadline.
  const releaseAt=late ? .075 : fps===60 ? .100001 : .19;
  for(let f=0;f<1.3*fps;f++){
    if(f===0)steer(-1);
    if(f===Math.ceil(.16*fps))steer(1);
    if(f===jump){
      button(0,'Space','a',true);
      if(kind!=='gamepad')button(0,'Space','a',false);
    }
    if(f===jump+1&&kind==='gamepad')button(0,'Space','a',false);
    if(run.air&&!grabbed){
      grabbed=true;
      button(7,'KeyH','rt',true);
    }
    if(run.air&&grabbed&&!released&&run.landingIn<releaseAt){
      released=true;
      button(7,'KeyH','rt',false);
      steer(0);
    }
    game.advance(1/fps);
    draw(1/fps);
  }
  const label=kind+' '+fps+'Hz '+(race?'race':'practice')+(late?' late':'');
  assert(released&&minEdge<-.5&&maxEdge>.5,label);
  assert.deepEqual(events,['jump','pick',late?'hit':'land'],label);
  assert(!run.grab&&!run.air&&!!run.fall===late,label);
  if(fps===60&&!late)assert.equal(run.release,.1,label);
}
console.log('180 skateboard flips and 72 snowboard edge, grab and landing tests OK');

}

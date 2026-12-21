// Feed actual controller samples, mouse deltas, key and touch events to
// the production input handlers, then run fixed steps in the Rapier world.
import assert from 'node:assert/strict';
import {setup} from './board-input.mjs';

{
  const store=new Map();
  globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  const {game,gamepad,tick,press}=setup(null);
  const {board}=game.input;
  assert(board.isSim());
  gamepad.axes=[0,0,.8,.9];
  function look() {
    const v={};
    game.input.consumeLook(.016,v);
    return Math.hypot(v.yaw,v.pitch);
  }
  assert.equal(look(),0);
  game.input.lookDX=5;
  assert(look()>0);
  press(0,true);
  assert.equal(tick().pushFoot,1);
  board.setSim(false);
  assert(!setup(null).game.input.board.isSim());
  assert(look()>0 && tick().jump);
  board.setSim(true);
  assert(setup(null).game.input.board.isSim());
  game.player.skating=false;
  assert(look()>0 && !tick().sim && !tick().pushFoot);
  game.player.skating=true;
  gamepad.axes[2]=0;
  assert(tick().btn.a);
  game.input.override={moveX:0,moveY:0,btn:{}};
  const replay=tick();
  assert(!replay.sim && !replay.nollie && !replay.simPop && !replay.pushFoot);
  globalThis.localStorage={getItem(){throw Error()},setItem(){throw Error()}};
  const privateMode=setup(null);
  privateMode.game.input.board.setSim(false);
  assert(!privateMode.game.input.board.isSim());
  delete globalThis.localStorage;
}
{
  const {game,tick,draw,press,gamepad,callbacks}=setup(true);
  const move=(x,y)=>{gamepad.axes=[0,0,x,y];draw(1/60);return tick()};
  press(0,true);
  assert.equal(tick().pushFoot,1);
  press(2,true);
  assert.equal(tick().pushFoot,-1);
  press(2,false);
  assert.equal(tick().pushFoot,1);
  press(0,false);
  for(const [x,y] of [[.13,.14],[.3,-.24],[-.8,0],[.9,.45],[.8,-.52],[0,.1]]){
    const s=move(x,y);
    assert(!s.btn.a&&!s.btn.x&&!s.simPop&&!s.simManual);
  }
  // Release alone, slow reversal, lost focus, pauses and a stick held at
  // the far end of a completed gesture must not issue another jump.
  for(let i=0;i<75;i++)assert(move(.01,1).btn.a);
  for(let i=0;i<15;i++)assert(!move(0,0).simPop);
  assert(!move(.06,-1).simPop);
  assert.equal(game.input.board.simHint(),'NOLLIE …');
  callbacks.blur();
  assert(!move(0,1).simPop);
  game.mode='paused';assert(!move(0,-1).sim);
  game.mode='playing';assert(!move(0,-1).simPop);
  assert(move(0,1).simPop);
  for(let i=0;i<90;i++)assert(!move(0,1).btn.a);
  assert(!move(0,-1).simPop);
  move(0,0);
  for(const sign of [-1,1]){
    for(let i=0;i<8;i++)assert(!move(.04,sign*.55).simManual);
    assert.equal(move(.03,sign*.55).simManual,sign);
    assert.equal(move(0,sign*.29).simManual,sign);
    assert.equal(move(0,0).simManual,0);
  }
}
{
  const {touch,tick,draw,game}=setup(true);
  const pad=touch();
  pad.right('down',1,0,45);
  pad.right('move',1,30,-35);
  pad.right('cancel',1);
  assert(!tick().simPop);
  pad.right('down',2,0,44);
  pad.right('up',2,-32,-34);
  assert.equal(tick().trickDir,'l');
  assert.equal(game.input.board.simHint(),'HEELFLIP');
  assert(!tick().simPop);
  draw(.75);
  assert.equal(game.input.board.simHint(),'');
  pad.a('down',3);pad.a('up',3,-50,-50);
  assert.equal(tick().pushFoot,1);
  assert.equal(tick().pushFoot,0);
  pad.x('down',4);pad.x('up',4);
  assert.equal(tick().pushFoot,-1);
}
{
  const {game,key,tick}=setup(true);
  game.input.onKey=code=>game.onKey(code);
  for(const sign of [-1,1]){
    const c=sign>0?'ArrowDown':'ArrowUp';
    key('ShiftLeft',true);key(c,true);
    for(let i=0;i<10;i++)tick();
    assert.equal(tick().simManual,sign);
    key(c,false);key('ShiftLeft',false);tick();
  }
  key('ArrowDown',true);
  key('ArrowUp',true);key('ArrowRight',true);
  assert.equal(tick().trickDir,'n');
  key('ArrowRight',false);key('ArrowUp',false);key('ArrowDown',false);
  assert(!tick().btn.a);
}

const gestures=[
  [0,1,0],[0,-1,0],
  [0,1,1,'kickflip'],[0,1,-1,'heelflip'],
  [0,-1,1,'kickflip'],[0,-1,-1,'heelflip'],
  [-1,1,0,'shuvit'],[1,1,0,'shuv360'],
  [-1,1,1,'varialkick'],[1,1,-1,'varial'],
  [-1,1,-1,'inward'],[1,1,1,'hardflip'],
  [-1,0,0,'tre'],[1,0,0,'impossible']
];
let runs=0;
for(const kind of ['pad','touch','keyboard']) for(const fps of [30,60,144])
for(const [start,pole,dir,trick] of gestures) {
  const {game,gamepad,physics,touch,key,draw}=setup(true);
  const {World,Rider,Score,Balance,Manual,Tricks,dt}=physics;
  const world=new World();
  world.addBox(0,-.25,0,40,.25,40);world.step();
  const p=new Rider(world);
  p.skating=true;p.resetRide();p.teleport(0,0,-12);p.grounded=true;p.skateSpeed=8;
  const actions=[];
  Object.assign(game,{player:p,skateTricks:new Tricks(),combo:new Score(),balance:new Balance(),manualIn:new Manual(),
    skateLand:0,skateOllies:0,sound:{skid(){},play(){}},duel:{noteAction(name){actions.push(name)}}});
  game.input.onKey=code=>game.onKey(code);
  const pad=kind==='touch'?touch():null;
  const from=[start && (start<0?'ArrowLeft':'ArrowRight'),pole && (pole>0?'ArrowDown':'ArrowUp')].filter(Boolean);
  const sx=start*(pole ? .71 : .95),sy=pole*(start ? .7 : .93);
  const to=dir?(dir>0?'ArrowRight':'ArrowLeft'):(pole>=0?'ArrowUp':'ArrowDown');
  let steps=0,pops=0;
  for(let f=0;f<fps*1.6;f++) {
    const load=f===0, flick=f===Math.round(.3*fps), end=f===Math.round(.4*fps);
    if(pad) {
      if(load)pad.right('down',1,47*sx,47*sy);
      if(flick)pad.right('move',1,dir*31,-35*(pole||1));
      if(end)pad.right('up',1,dir*31,-35*(pole||1));
    } else if(kind==='keyboard'){
      if(load)for(const k of from)key(k,true);
      if(flick){for(const k of from)key(k,false);key(to,true)}
      if(end)key(to,false);
    } else {
      if(load)gamepad.axes=[0,0,sx||.08,sy];
      if(flick)gamepad.axes=[0,0,dir*.68,-(pole||1)*.72];
      if(end)gamepad.axes=[0,0,0,0];
    }
    const view={};
    game.input.consumeLook(1/fps,view);
    assert(!view.yaw&&!view.pitch);
    steps+=60/fps;
    while(steps>=1){
      steps--;
      game.input.sample(game.inState);
      if(game.inState.simPop){
        pops++;
        assert.equal(game.inState.nollie,pole<0);
      }
      p.step(game.inState,0);game.stepSkate(dt);world.step();
      if(!p.grounded)assert.equal(p.nollie,pole<0);
    }
    draw(1/fps);
  }
  const msg=[kind,fps,start,pole,dir,trick].join(' ');
  assert.deepEqual(actions,['ollie',...(trick?[trick]:[])],msg);
  assert(pops===1&&p.grounded&&p.ollies===1&&p.landCount===1,msg);
  assert(Math.abs(p.pos.x)<.01,msg);
  world.world.free();
  runs++;
}
console.log(runs,'sim runs, camera isolation, mode changes, cancellation, half-stick and sub-frame events OK');

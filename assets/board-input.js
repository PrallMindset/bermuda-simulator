import {makeSkateFlick} from './skate-flick.js';

// Inputs may arrive before the first fixed step, or on a render frame
// without a step. Keep one press per action until a step consumes it.
function makeBoardInput(game) {
  const input=game.input;
  const buttons=['a','','x','y','lb','rb','lt','rt'];
  const keys={Space:1,KeyJ:4,KeyK:8,KeyY:8,KeyZ:8,KeyU:16,KeyO:32,KeyG:64,KeyH:128};
  const gesture=makeSkateFlick(), pref='bermuda-skate-controls-1';
  let sim=true, foot=0;
  try { sim=localStorage.getItem(pref)!=='arcade'; } catch {}
  function clearSim(state) {
    state.sim=state.nollie=state.simPop=false;
    state.simPressure=state.simManual=state.pushFoot=0;
  }
  function simActive() {
    return sim && active() && owner===game.player;
  }
  function setSim(enabled) {
    if (sim===!!enabled) return;
    sim=!!enabled;
    reset();
    if (game.player?.skating) {
      game.skateCharge=0;
      game.skateBtn={};
      game.flipBuf=null;
      game.player.queuedPop=0;
      game.player.queuedNollie=false;
      game.player.nextFoot=game.player.heldFoot=0;
      if (game.player.grounded) game.player.nollie=false;
      if (game.skateManual) game.endManual();
      game.manualIn?.reset();
    }
    try { localStorage.setItem(pref,sim?'sim':'arcade'); } catch {}
  }
  let owner=null, pending=0, last=0, flipDir;
  let pull=-Infinity, flickAt=-Infinity, flick=0;
  function reset(state) {
    if (state) clearSim(state);
    gesture.reset();
    foot=0;
    pending=last=flick=0;
    pull=flickAt=-Infinity;
  }
  function active() {
    const snow=game.snow;
    const next=game.mode!=='playing'||input.override||game.tourMenu?.active ? null :
      snow?.active ? (!snow.replay.active&&!snow.guide&&!snow.run.done ? snow.run : null) :
      game.player?.skating ? game.player : null;
    if (owner!==next) {
      owner=next;
      reset();
    }
    return !!next;
  }
  function mask(pad) {
    let bits=0;
    if (pad) for(let i=0;i<buttons.length;i++) {
      if (buttons[i]&&pad.buttons[i]?.pressed) bits|=1<<i;
    }
    return bits;
  }

  // Touch UI/menu events are consumed on render. Don't stretch their deferred
  // releases over all fixed steps of a slow frame. Physics gets the physical
  // hold plus any unconsumed short press, menus still see the original pad.
  const up={pressed:false};
  const held={axes:yo.axes,buttons:yo.buttons.slice()};
  function physicsPad(pad) {
    if (pad!==yo || !active()) return pad;
    held.axes=pad.axes;
    for(let i=0;i<buttons.length;i++)
      held.buttons[i]=pad.releaseLater[i]?up:pad.buttons[i];
    return held;
  }
  function radial(pad,x,y) {
    const r=Math.hypot(x,y), dead=(pad===yo||pad===held) ? .065 : .105;
    return r>dead ? (Math.min(1,r)-dead)/((1-dead)*r) : 0;
  }

  // On a phone the whole throw is only ~47 CSS pixels. A two-pixel error
  // when holding forward used to turn a full-speed skater by 24° in 4 s.
  // Ease out of the central channel and preserve both speed and diagonals.
  function steadyThumb(state) {
    const r=Math.hypot(state.moveX,state.moveY);
    if (r<.28 || Math.abs(state.moveX)>=.2*r) return;
    const assist=Math.min(1,(r-.28)*3);
    const t=Math.max(0,(Math.abs(state.moveX)/r-.056)/.144);
    state.moveX*=1-assist*(1-t*t*(3-2*t));
    state.moveY=Math.sign(state.moveY)*Math.sqrt(r*r-state.moveX*state.moveX);
  }

  function capture(bits,pad) {
    // Select the flip from the direction at X-down. Steering can already
    // be pointing down the next line by the time the action is consumed.
    if (sim && owner===game.player && (bits&5)) foot=bits&1 ? 1 : -1;
    if (!sim && (bits&4) && !(pending&4) && owner===game.player) {
      let x=pad?.axes[0]||0, y=-pad?.axes[1]||0;
      let gain=radial(pad,x,y);
      if (Math.hypot(x,y)<.15) {
        x=Number(input.keys.has('KeyD'))-Number(input.keys.has('KeyA'));
        y=Number(input.keys.has('KeyW'))-Number(input.keys.has('KeyS'));
        gain=1/Math.max(1,Math.hypot(x,y));
      }
      // Read the physical modifier at X-down. A quick LT release can
      // still be in the menu's deferred-release queue for this frame.
      const lt=input.keys.has('KeyG') || pad?.buttons[6]?.pressed && (pad!==yo || !yo.releaseLater[6]);
      const axis=v=>Math.abs(v*gain)<$t.thps.deadzone ? 0 : v*gain;
      flipDir=kj(axis(x),axis(y),lt);
    }
    pending|=bits;
  }

  // A down/up flick can start and finish between two physics steps. Retain
  // only completed gestures. An isolated stick tap is never a jump.
  function observe(y) {
    const run=game.snow?.run;
    if (!active() || owner!==run || input.rightOverride || run.air || run.fall ||
        run.ready || run.waitRelease || run.countdown>0 || run.rail>=0 || run.control?.blockFlick) {
      pull=-Infinity;
      flick=0;
      return;
    }
    if (y>Lt.flickPull) pull=performance.now();
    else if (y<-.51 && pull!==-Infinity) {
      const now=performance.now();
      if (now-pull<=Lt.flickWindow*1000) {
        flick=run.control?.flick>0 ? -1 : 1;
        flickAt=now;
      }
      pull=-Infinity;
    }
  }
  const board={
    physicsPad,reset,simActive,setSim,
    isSim:()=>sim,
    simHint:()=>simActive()?gesture.label():'',
    blur() {
      if (active()) {
        board.cancel(0);
        board.cancelStick();
        if (yo.active) yo.reset();
      }
      reset();
    },
    cancel(index) {
      if (!active()) return;
      pending&=~(1<<index);
      if (index!==0 || simActive()) return;
      // Losing focus while charging is not a request to jump.
      if (owner===game.player) game.skateCharge=0;
      else if (owner.control) {
        owner.charge=0;
        owner.control.load=owner.control.airPress=0;
      }
    },
    cancelStick() {
      gesture.reset();
      if (simActive()) game.skateCharge=0;
      pull=-Infinity;
      flick=0;
      if (active()&&owner===game.snow?.run&&owner.control) owner.control.flick=0;
    },
    canSwipe() {
      return !sim && active() && owner===game.player && !input.swallowA &&
        !(pending&4) && !yo.buttons[2].pressed &&
        !input.keys.has('KeyJ') && !input.keys.has('Space');
    },
    swipe() {
      if (!board.canSwipe() || !yo.buttons[0].pressed) return false;
      yo.set(0,false);
      capture(4,yo);
      return true;
    },
    key(code) {
      if (!active()) return;
      if (sim && owner===game.player && code.startsWith('Arrow') && !game.busy) {
        gesture.read(input,null,code);
        return true;
      }
      if (keys[code]) capture(keys[code],input.pad());
      if (code==='ArrowDown'||code==='ArrowUp') observe(code==='ArrowDown'?1:-1);
    },
    touch(index) {
      if (buttons[index]&&yo.active&&active()&&(index!==0||!input.swallowA)) capture(1<<index,yo);
    },
    touchStick() {
      if (yo.active && simActive()) gesture.read(input,yo);
      if (yo.active&&game.snow?.active)
        observe(yo.axes[3]*radial(yo,yo.axes[2],yo.axes[3]));
    },
    poll(pad) {
      if (!active()) return;
      // Virtual presses are delivered directly by the touch handler.
      if (sim && owner===game.player) gesture.read(input,pad);
      const bits=pad===yo ? 0 : mask(pad);
      const edges=bits&~last;
      capture(input.swallowA?edges&~1:edges,pad);
      last=bits;
      if (pad && owner===game.snow?.run) {
        const x=pad.axes[2]||0,y=pad.axes[3]||0;
        observe(y*radial(pad,x,y));
      }
    },
    right(stick,pad) {
      if (!active() || owner!==game.snow?.run || !pad) return;
      const x=pad.axes[2]||0,y=pad.axes[3]||0, gain=radial(pad,x,y);
      stick.x=x*gain;
      stick.y=y*gain;
    },
    flickY(y) {
      observe(y);
      if (!flick) return y;
      if (performance.now()-flickAt>Lt.flickWindow*1000) {
        flick=0;
        return y;
      }
      const result=flick;
      flick=flick>0 ? -1 : 0;
      return result;
    },
    sample(state,pad) {
      clearSim(state);
      state.trickDir=undefined;
      if (!active()) return;
      const current=pad===held ? 0 : mask(pad);
      if (sim && owner===game.player && (current&~last&5)) foot=(current&~last&1)?1:-1;
      last=current;
      if (pad) {
        const x=pad.axes[0]||0,y=-pad.axes[1]||0;
        const gain=radial(pad,x,y);
        if (gain && (Math.hypot(x,y)>.15 || !(state.moveX || state.moveY))) {
          state.moveX=x*gain;
          state.moveY=y*gain;
          if (pad===held) steadyThumb(state);
        }
      }
      if (!sim && owner===game.player && (pending&4)) state.trickDir=flipDir;
      for(let i=0;i<buttons.length;i++) if (pending & (1<<i)) state.btn[buttons[i]]=true;
      if (input.swallowA&&!input.keys.has('Space')) state.btn.a=false;
      if (sim && owner===game.player) {
        const {a,x}=state.btn;
        state.pushFoot=a && x ? foot||1 : a ? 1 : x ? -1 : 0;
        gesture.read(input,pad);
        gesture.apply(state);
      }
      state.jump=state.btn.a;
      pending=0;
    }
  };
  yo.board=board;
  return board;
}

// While skating the right thumb can slide from A onto X. Capture stays
// on A. Send one flip, without synthesising a menu or inventory action.
const touchControls={
  bindButton(button,index) {
    let pointer=-1, target=null, transferred=false, startX=0, startY=0;
    const press=event=>{
      event.preventDefault();
      if (pointer!==-1 && button.hasPointerCapture?.(pointer)) return;
      pointer=event.pointerId;
      _m.capture(button,pointer);
      button.classList.add('on');
      yo.set(index,true);
      navigator.vibrate?.(8);
      transferred=false;
      target=index===0 && event.pointerType==='touch' && yo.board?.canSwipe() ?
        button.parentElement.querySelector('[data-b="x"]') : null;
      startX=event.clientX;
      startY=event.clientY;
    };
    const move=event=>{
      if (!target || transferred || event.pointerId!==pointer) return;
      const {left,top,width,height}=target.getBoundingClientRect();
      const x=event.clientX, y=event.clientY;
      if (!width || Math.hypot(x-startX,y-startY)<width*.52 ||
          Math.hypot(x-left-width/2,y-top-height/2)>width*.40) return;
      if (yo.board?.swipe()) {
        transferred=true;
        button.classList.remove('on');
        target.classList.add('on');
        navigator.vibrate?.(6);
      }
    };
    const release=event=>{
      if (event.pointerId!==pointer) return;
      if (event.type==='pointerup') move(event);
      pointer=-1;
      event.preventDefault();
      button.classList.remove('on');
      if (transferred && !yo.buttons[2].pressed) target.classList.remove('on');
      if (event.type!=='pointerup') {
        yo.unseen[index]=yo.releaseLater[index]=false;
        yo.apply(index,false);
        yo.board?.cancel(index);
        if (transferred) yo.board?.cancel(2);
      } else if (!transferred) yo.set(index,false);
      target=null;
    };
    button.addEventListener('pointerdown',press);
    if (index===0) button.addEventListener('pointermove',move);
    for (const name of ['pointerup','pointercancel','lostpointercapture'])
      button.addEventListener(name,release);
  }
};

export function improveBoardInput(source) {
  const start=source.indexOf('bindButton(t,e){const s=n=>');
  const end=source.indexOf('bindStick(t,e){const s=t.querySelector',start);
  if (start<0 || end<=start || end-start>480) throw Error('Touch button version mismatch');
  const changes = [
    [source.slice(start,end),touchControls.bindButton.toString()],
    ['class Jl{constructor(t){', makeSkateFlick.toString()+';'+makeBoardInput.toString()+';class Jl{constructor(t){'],
    ['this.input.onKey=r=>this.onKey(r)', 'this.input.board=makeBoardInput(this),this.input.onKey=r=>this.onKey(r)'],
    ['e.repeat||this.onKey(e.code),this.keys.add(e.code)',
     'e.repeat||(this.board?.key(e.code)||this.onKey(e.code)),this.keys.add(e.code)'],
    ['window.addEventListener("blur",()=>this.keys.clear())',
     'window.addEventListener("blur",()=>{this.keys.clear();this.board?.blur()})'],
    ['sample(t){if(this.override){t.moveX=this.override.moveX',
     'sample(t){if(this.override){this.board?.reset(t),t.trickDir=void 0,t.moveX=this.override.moveX'],
    ['set(t,e){e?(this.apply(t,!0),this.unseen[t]=!0',
     'set(t,e){e?(this.board?.touch(t),this.apply(t,!0),this.unseen[t]=!0'],
    ['yo.axes[e+1]=d,s.style.transform=', 'yo.axes[e+1]=d,e===2&&yo.board?.touchStick(),s.style.transform='],
    ['r.pointerId===i&&(i=-1,yo.axes[e]=0',
     'r.pointerId===i&&(e===2&&(r.type==="pointerup"?n(r):yo.board?.cancelStick()),i=-1,yo.axes[e]=0'],
    ['i=r.pointerId,_m.capture(t,i),t.classList.add("on"),n(r)',
     'i!==-1&&t.hasPointerCapture?.(i)||(i=r.pointerId,_m.capture(t,i),t.classList.add("on"),n(r))'],
    ['t.addEventListener("pointercancel",o)}update(t){const e=window.innerHeight',
     't.addEventListener("pointercancel",o),t.addEventListener("lostpointercapture",o)}update(t){const e=window.innerHeight'],
    ['const l=this.pad();if(l){const f=Jl.dz(l.axes[0]??0)',
     'const l=this.board?this.board.physicsPad(this.pad()):this.pad();if(l){const f=Jl.dz(l.axes[0]??0)'],
    ['d.rt=c(7)||e.has("KeyH")}consumeLook',
     'd.rt=c(7)||e.has("KeyH"),this.board?.sample(t,l)}consumeLook'],
    ['const s=this.pad(),i=!!s?.buttons[2]?.pressed',
     'const s=this.pad();this.board?.poll(s);const i=!!s?.buttons[2]?.pressed'],
    ['s&&this.stickCam&&(e.yaw-=Jl.dz(', 's&&this.stickCam&&!this.board?.simActive()&&(e.yaw-=Jl.dz('],
    ['t.y=e?Jl.dz(e.axes[3]??0):0}realPads=', 't.y=e?Jl.dz(e.axes[3]??0):0,this.board?.right(t,e)}realPads='],
    ['m.step(this.inState,p||this.snowStick.x,b||A*.45||this.snowStick.y)',
     'm.step(this.inState,p||this.snowStick.x,this.input.board.flickY(b||A*.45||this.snowStick.y))'],
    ['const Mj={n:"kickflip"', 'const Mj={vh:"varial",n:"kickflip"'],
    ['function kj(a,t){if(Math.hypot(a,t)<$t.thps.dirMin)return"n"',
     'function kj(a,t,lt){if(Math.hypot(a,t)<$t.thps.dirMin)return lt?"vh":"n"'],
    ['this.flipBuf={dir:kj(d,f),t:s.buffer}', 'this.flipBuf={dir:o.trickDir??kj(d,f,r.lt),t:s.buffer}'],
    ['this.ui.toast("W anschieben · Leer / A Ollie',
     'this.ui.toast(yo.active?"A halten · Für Flip auf X wischen · Y Grind · RT Grab · B absteigen":"W anschieben · Leer / A Ollie'],
    // Reserve flip inputs before the nearby shop and basket hotkeys.
    ['if(this.player.skating&&(t==="PadX"||t==="PadA"||t==="KeyJ"||t==="KeyK"))return;',''],
    ['if(this.player.skating&&(t==="PadRB"||t==="PadLB"||t==="KeyT"||t==="KeyR"))return',
     'if(this.player.skating&&(t==="PadRB"||t==="PadLB"||t==="KeyT"||t==="KeyR"||t==="PadX"||t==="PadA"||t==="KeyJ"||t==="KeyK"||t==="PadY"&&(this.player.grind.edge||this.input.board?.simActive())))return'],
    // The old snow tap synthesis happened after the tick that already saw A.
    // Retain it only for scripted input, which bypasses the controller sampler.
    ['else if(t==="Space"||t==="PadA")this.snow.jumpTap=!0',
     'else if(t==="Space"||t==="PadA")this.input.override&&(this.snow.jumpTap=!0)']
  ];
  for (const [before, after] of changes) {
    const pos = source.indexOf(before);
    if (pos < 0 || pos !== source.lastIndexOf(before)) throw Error('Board input version mismatch: '+before);
    source = source.replace(before, () => after);
  }
  return source;
}

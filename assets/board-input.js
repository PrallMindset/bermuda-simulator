// The display can sample a tap between two physics steps. Retain the press
// until a simulation tick sees it, without extending the hold on the next tick.
function makeBoardInput(game) {
  const buttons = ['a', '', 'x', 'y', 'lb', 'rb', 'lt', 'rt'];
  const keys = {Space:1, KeyJ:4, KeyK:8, KeyY:8, KeyZ:8, KeyU:16, KeyO:32, KeyG:64, KeyH:128};
  let owner = null, pending = 0, last = 0, flipX = 0, flipY = 0;
  function active() {
    const snow = game.snow;
    const next = game.mode !== 'playing' || game.input.override ? null :
      snow?.active ? (!snow.replay.active && !snow.guide && !snow.run.done ? snow.run : null) :
      game.player?.skating ? game.player : null;
    if (owner !== next) {
      owner = next;
      last = pending = flipX = flipY = 0;
    }
    return !!next;
  }
  function mask(pad) {
    let bits = 0;
    if (pad) for (let i=0; i<buttons.length; i++) {
      if (buttons[i] && pad.buttons[i]?.pressed) bits |= 1 << i;
    }
    return bits;
  }
  function capture(bits, pad) {
    if ((bits & 4) && !(pending & 4)) {
      const down = game.input.keys;
      flipX = pad ? pad.axes[0] : Number(down.has('KeyD')) - Number(down.has('KeyA'));
      flipY = pad ? -pad.axes[1] : Number(down.has('KeyW')) - Number(down.has('KeyS'));
    }
    pending |= bits;
  }
  return {
    key(code) {
      if (keys[code] && active()) capture(keys[code], null);
    },
    poll(pad) {
      if (!active()) return;
      const bits = mask(pad);
      capture(bits & ~last, pad);
      last = bits;
    },
    sample(state, pad) {
      if (!active()) return;
      last = mask(pad);
      // One radial dead zone preserves diagonal steering. Keep keyboard
      // input if a resting controller has slight drift.
      if (pad) {
        const x = pad.axes[0] || 0, y = -pad.axes[1] || 0;
        const radius = Math.hypot(x, y), dead = pad === yo ? .065 : .105;
        if (radius > dead && (radius > .15 || !(state.moveX || state.moveY))) {
          const gain = (Math.min(1,radius) - dead) / ((1-dead) * radius);
          state.moveX = x * gain;
          state.moveY = y * gain;
        }
      }
      if (!pending) return;
      if (game.input.swallowA && !(game.input.keys.has('Space'))) pending &= ~1;
      if ((pending & 4) && owner === game.player && !state.btn.x &&
          !state.moveX && !state.moveY && Math.hypot(flipX,flipY) > .5) {
        state.moveX = flipX;
        state.moveY = flipY;
      }
      for (let i=0; i<buttons.length; i++) if (pending & (1 << i)) state.btn[buttons[i]] = true;
      if (pending & 1) state.jump = true;
      pending = 0;
    }
  };
}

export function improveBoardInput(source) {
  const changes = [
    ['class Jl{constructor(t){', makeBoardInput.toString()+';class Jl{constructor(t){'],
    ['this.input.onKey=r=>this.onKey(r)', 'this.input.board=makeBoardInput(this),this.input.onKey=r=>this.onKey(r)'],
    ['e.repeat||this.onKey(e.code),this.keys.add(e.code)',
     'e.repeat||(this.board?.key(e.code),this.onKey(e.code)),this.keys.add(e.code)'],
    ['d.rt=c(7)||e.has("KeyH")}consumeLook',
     'd.rt=c(7)||e.has("KeyH"),this.board?.sample(t,l)}consumeLook'],
    ['const s=this.pad(),i=!!s?.buttons[2]?.pressed',
     'const s=this.pad();this.board?.poll(s);const i=!!s?.buttons[2]?.pressed'],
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

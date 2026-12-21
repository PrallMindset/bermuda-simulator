// Follow the line on the snow, never the rider's spin or flip.
// Runs in the game module with its terrain functions and Three.js camera.
function snowChase(view, run, sample, x, y, aspect, seconds) {
  const {s, h} = sample;
  const camera = view.camera;
  const dt = Math.max(0, Math.min(.12, seconds));
  const blend = rate => 1 - Math.exp(-rate * dt);
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const ready = run.ready || run.countdown > 0;
  if (view.chase?.run !== run) {
    view.chase = {run, lastH:h, heave:0, edge:0, compress:0, pace:0, rail:0,
      arc:0, turn:Math.atan(view.follow), grab:0, size:0, side:0, boost:0,
      pitch:0, impact:0, preview:0, flank:0, lead:0, radius:0, slew:0, offset:0};
    camera.fov = ready ? 61 : 65;
  }
  const state = view.chase;
  const pace = clamp((Math.hypot(run.speed,run.vx) - 9) / 24);
  const steer = clamp(run.vx / Math.max(1, run.speed), -1.6, 1.6);
  const down = !ready && !run.air && !run.fall && run.rail<0;
  state.edge += ((down ? run.control.edge : 0) - state.edge) * blend(10);
  state.compress += ((down ? Math.max(run.control.tuck,run.charge) : 0) - state.compress) * blend(8);
  state.rail += (Number(run.rail>=0) - state.rail) * blend(6);
  state.pace += (pace - state.pace) * blend(4);
  state.boost += (Number(run.turbo) - state.boost) * blend(6);
  const ahead = 12 + .34 * run.speed;
  const line = (Jo(s + ahead) - Jo(s - 2)) / (ahead + 2);
  view.follow += (line - view.follow) * blend(8);
  view.turn += (steer - view.turn) * blend(19);
  view.grid += ((Number(ready) || 0) - view.grid) * blend(5);
  state.impact += (run.settle * run.impact - state.impact) * blend(19);
  view.kick += (state.impact - view.kick) * blend(16);

  // Start the rise on the ramp. Measure the actual pitch of the trajectory
  // in world space, including the downhill plane and the bend of the run.
  const air = run.air && !run.fall;
  const floor = js(s,sample.x);
  const clearance = air ? Math.max(0,h-floor) : 0;
  // Use two terrain samples here. During the first rendered frame of a
  // landing, the board height is still in the previous airborne step.
  const grade = down ? Math.atan((floor-js(s-1.6,sample.x-steer*1.6))/1.6) : 0;
  // A diagonal exit over a kicker's flank can drop several metres while
  // the camera is still above the ramp. Ease up before that drop arrives.
  const drop = down && floor>.1 && Math.abs(run.vx)>1
    ? clamp((floor-js(s,sample.x+.24*run.vx))/3) : 0;
  state.preview += (drop-state.preview)*blend(drop>state.preview?18:8);
  state.flank += (state.preview-state.flank)*blend(19);
  const angle = Math.atan2(run.vy - Pt.slope*run.speed,
    Math.hypot(run.speed, run.vx+cl(s)*run.speed));
  const until = air ? clamp((run.landingIn-.035)/.63) : 0;
  const open = until*until*(3-2*until);
  const high = air ? clamp((run.airTime+run.landingIn-.78)/2.5) : 0;
  const arc = air ? clamp(run.airTime/.18)*open : 0;
  const travel = (air ? (.19 + (.65+.18*high)*angle) * open
                     : clamp(.76*grade,-.34,.54)) - .125*state.preview;
  // A bounded pitch rate keeps the horizon readable when the leading
  // edge crosses a sharp lip or the contact prediction finds a bank.
  state.pitch += clamp((travel-state.pitch)*blend(12),-2.5*dt,2.6*dt);
  view.travel += (state.pitch-view.travel)*blend(19);
  view.height += (clamp(clearance/10) - view.height) * blend(5.5);
  state.arc += (arc-state.arc)*blend(9);
  state.size += (high-state.size)*blend(6);
  // Open the angle for a deliberate pop or trick. Pick a shoulder once,
  // even when the rider changes grab, reverses a spin or goes inverted.
  if (!air) state.side = 0;
  else if (!state.side && (run.grab || run.popTimed || Math.abs(run.spin)+Math.abs(run.flip)>4)) {
    state.side = run.grab===2 || (!run.grab && steer<-.15) ? -1 : 1;
  }
  state.grab += ((air && run.grab ? arc : 0) - state.grab)*blend(5);
  const orbit = state.side * (.29*state.grab+.32*state.arc) + .28*state.rail;
  state.offset += (orbit-state.offset)*blend(21);
  view.orbit += (state.offset-view.orbit)*blend(7);
  // A broad pan follows the racing line. On the first few frames of a
  // turn, aim slightly across the rider to reveal the exit before the
  // camera swings around. On ice, a sliding board needn't point downhill.
  const narrow = clamp(1.15 - aspect, 0, .75);
  const path = Math.atan(cl(s)+steer);
  const bend = Math.atan(view.follow);
  const anticipate = down ? clamp((run.control.turnRate || 0)*.077+state.edge*.06,-.34,.34) : 0;
  const aim = bend+(.64+.12*narrow)*(path-bend)+anticipate;
  const maxRate = 2.29 + .48*narrow;
  const rate = clamp((aim-state.turn)*Math.min(12,1/Math.max(.001,dt)),-maxRate,maxRate);
  state.slew += (rate-state.slew)*blend(25);
  state.turn += state.slew*dt;
  const yaw = state.turn - (.95-.44*narrow)*view.orbit;
  const boom = Math.max(3.12,4.12 + 1.28*state.pace + view.grid*Hs.gridBack
    - .92*state.arc - .73*state.grab - .38*state.compress - .27*state.rail)
    + 2.55*narrow;
  state.radius = state.radius ? state.radius+(boom-state.radius)*blend(12) : boom;
  const radius = state.radius;
  const pitch = .385 + .25*state.flank + .075*view.grid - view.travel - .062*state.compress;
  const back = radius*Math.cos(pitch);
  const dx = -back * Math.sin(yaw);
  const ds = -back * Math.cos(yaw);
  // Smooth the response to vertical motion separately from the direction
  // of travel, so a change of slope cannot jerk the rider up the screen.
  const rise = dt>0 ? (h-state.lastH)/dt : 0;
  state.lastH = h;
  state.heave += (-.16*Math.tanh(rise/8)-state.heave)*blend(11);
  const focus = y + .84 + state.heave
    - .14*view.kick - .18*state.compress - .08*Math.abs(state.edge);
  const eye = focus + radius*Math.sin(pitch) - .20*view.kick;

  // Check the whole sight line so a ramp lip or bank cannot hide the board.
  let lift = 0;
  for (let i = 1; i <= 4; i++) {
    const t = i * .25;
    const distance = s + ds * t;
    const ground = js(distance, x + dx * t - Jo(distance)) - Pt.slope * distance;
    lift = Math.max(lift, (ground + .22 - focus) / t + .42 - (eye - focus));
  }
  // When crossing a lip diagonally, the rider can clear the low corner
  // while the camera is still aimed through the high part of the jump.
  // Sweep the line of sight forward to the lip and lift before it clips.
  let future = 0;
  if ((air || down) && ds<-.5 && run.speed>.1) {
    for (const [lip,lane,width,top] of Pt.ramps) {
      if (lip<s+ds || lip>s+.24*run.speed || h>top+1.5 ||
          Math.abs(sample.x-lane)>width+Math.abs(dx)+.24*Math.abs(run.vx)) continue;
      // When carving past the side of a jump, the tail of the camera
      // sweep can still cross its steep lip after the rider has passed it.
      if (!air) {
        if (lip<s && floor<.2) {
          const time=(lip-s-ds)/run.speed;
          const side=x+time*(run.vx+cl(s)*run.speed)-back*Math.sin(yaw+state.slew*time)-Jo(lip);
          const snow=js(lip,side)-Pt.slope*lip;
          future=Math.max(future,(snow+.64+Pt.slope*time*run.speed-eye)*clamp(1.6-time*6));
        }
        continue;
      }
      const toLip=(lip-s)/run.speed;
      if (toLip>0 && h+toLip*(run.vy-.5*run.gravity*toLip)<js(lip,sample.x+run.vx*toLip)) continue;
      const start = Math.max(.18,(s-lip)/(-ds));
      for (let i=0;i<5;i++) {
        const t=start+(1-start)*i*.25;
        const ahead=lip-s-ds*t, time=ahead/run.speed;
        if (time>.24) break;
        const at = x+ahead*(cl(s)+steer)+dx*t-Jo(lip);
        const snow = js(lip,at)-Pt.slope*lip;
        const height = focus+time*(run.vy-.5*run.gravity*time)-Pt.slope*ahead;
        future=Math.max(future,((snow+.33-height)/t+.48-(eye-focus))*clamp(1.6-time*6));
      }
    }
  }
  view.safeEye = Math.max(lift,view.safeEye+Math.min(7*dt,
    (Math.min(1.75,future)-view.safeEye)*blend(future>view.safeEye?19:8)));
  camera.position.set(x + dx, eye + view.safeEye, -s - ds);
  camera.aspect = aspect;
  const fov = ready ? 61 : 57 + 14*state.pace + 2*(pace-state.pace) + 5*state.boost
    - 4.1*state.grab - 3.2*state.size*view.height - 4.3*state.arc;
  camera.fov += (fov - camera.fov) * blend(5.5);
  camera.updateProjectionMatrix();

  // Frame the rider a little higher during ascent, lower on the way down.
  // Compute the angular offset from vertical FOV so portrait keeps the same aim.
  const framing = .105 - .064*state.arc - .051*view.travel - .034*view.kick;
  const width = radius*Math.tan(camera.fov*Math.PI/360)*aspect;
  const bias = .13*state.edge+(.60+.25*narrow)*(Math.atan(cl(s)+view.turn)-state.turn);
  state.lead += (clamp(bias,-.18*width,.18*width)-state.lead)*blend(16);
  const lead = state.lead;
  camera.lookAt(x + lead * Math.cos(yaw), focus, -s + lead * Math.sin(yaw));
  camera.rotateX(Math.atan(2 * framing * Math.tan(camera.fov * Math.PI / 360)));
  camera.rotateZ(clamp(-view.turn*.03-.026*state.edge-.04*(cl(s+12)-view.follow),-.052,.052));
}

export function improveCamera(source) {
  const scene = source.indexOf('class jH{');
  const start = source.indexOf('const g=r.vx/Math.max(1,r.speed),m=Math.max(0,h.h-js(c,h.x))', scene);
  const end = source.indexOf('this.sky.update(l,c),t.render(', start);
  if (scene < 0 || start < scene || end < start || end - start > 2400 ||
      !source.slice(start, end).includes('l.updateProjectionMatrix()')) {
    throw Error('Snowboard chase camera version mismatch');
  }
  return source.slice(0, scene) + snowChase.toString() + source.slice(scene, start)
    + 'snowChase(this,r,h,d,f,t.domElement.clientWidth/Math.max(1,t.domElement.clientHeight),s);'
    + source.slice(end);
}

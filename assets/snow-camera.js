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
    view.chase = {run, smoothedHeight:h, edge:0, compress:0, pace:0, rail:0,
      arc:0, turn:Math.atan(view.follow), grab:0, size:0, side:0, boost:0};
    camera.fov = ready ? 61 : 65;
  }
  const state = view.chase;
  const pace = clamp((Math.hypot(run.speed,run.vx) - 9) / 24);
  const steer = clamp(run.vx / Math.max(1, run.speed), -1.6, 1.6);
  const down = !ready && !run.air && !run.fall && run.rail<0;
  state.edge += ((down ? run.control.edge : 0) - state.edge) * blend(6.7);
  state.compress += ((down ? Math.max(run.control.tuck,run.charge) : 0) - state.compress) * blend(8);
  state.rail += (Number(run.rail>=0) - state.rail) * blend(6);
  state.pace += (pace - state.pace) * blend(4);
  state.boost += (Number(run.turbo) - state.boost) * blend(6);
  const ahead = 12 + .34 * run.speed;
  const line = (Jo(s + ahead) - Jo(s - 2)) / (ahead + 2);
  view.follow += (line - view.follow) * blend(8);
  view.turn += (steer - view.turn) * blend(6.6);
  view.grid += ((Number(ready) || 0) - view.grid) * blend(5);
  view.kick += (run.settle * run.impact - view.kick) * blend(14);

  // Start the rise on the ramp. Measure the actual pitch of the trajectory
  // in world space, including the downhill plane and the bend of the run.
  const air = run.air && !run.fall;
  const clearance = air ? Math.max(0, h - js(s, sample.x)) : 0;
  const grade = down ? Math.atan((h-js(s-1.6,sample.x-steer*1.6))/1.6) : 0;
  const angle = Math.atan2(run.vy - Pt.slope*run.speed,
    Math.hypot(run.speed, run.vx+cl(s)*run.speed));
  const until = air ? clamp((run.landingIn-.035)/.63) : 0;
  const open = until*until*(3-2*until);
  const high = air ? clamp((run.airTime+run.landingIn-.78)/2.5) : 0;
  const arc = air ? clamp(run.airTime/.18)*open : 0;
  const travel = air ? (.19 + (.65+.18*high)*angle) * open
                     : clamp(.84*grade,-.34,.59);
  // A bounded pitch rate keeps the horizon readable when the leading
  // edge crosses a sharp lip or the contact prediction finds a bank.
  view.travel += clamp((travel - view.travel) * blend(9.5),-2.25*dt,2.4*dt);
  view.height += (clamp(clearance/10) - view.height) * blend(5.5);
  state.arc += (arc-state.arc)*blend(9);
  state.size += (high-state.size)*blend(6);
  // Pick a shoulder once, even when changing grab or going inverted.
  if (!air) state.side = 0;
  else if (run.grab && !state.side) state.side = run.grab===2 ? -1 : 1;
  state.grab += ((air && run.grab ? arc : 0) - state.grab)*blend(5);
  const orbit = state.side * (.4*state.grab+.13*state.arc) + .28*state.rail;
  view.orbit += (orbit - view.orbit) * blend(5.8);
  const aim = Math.atan(view.follow+.74*view.turn+.15*state.edge);
  state.turn += clamp((aim-state.turn)*blend(10),-2.85*dt,2.85*dt);
  const yaw = state.turn - view.orbit;
  const narrow = clamp(1.15 - aspect, 0, .75);
  const radius = 4.12 + 2.55*narrow + 1.28*state.pace + view.grid*Hs.gridBack
    - .46*state.arc - .83*state.grab - .39*state.compress - .27*state.rail;
  const pitch = .385 + .075*view.grid - view.travel - .062*state.compress;
  const back = radius*Math.cos(pitch);
  const dx = -back * Math.sin(yaw);
  const ds = -back * Math.cos(yaw);
  state.smoothedHeight += (h - state.smoothedHeight) * blend(18);
  const focus = y + .84 + clamp(state.smoothedHeight-h,-.19,.18)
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
  view.safeEye = Math.max(lift, view.safeEye * Math.exp(-8 * dt));
  camera.position.set(x + dx, eye + view.safeEye, -s - ds);
  camera.aspect = aspect;
  const fov = ready ? 61 : 57 + 14*state.pace + 2*(pace-state.pace) + 5*state.boost
    - 5.2*state.grab - 3.2*state.size*view.height;
  camera.fov += (fov - camera.fov) * blend(5.5);
  camera.updateProjectionMatrix();

  // Frame the rider a little higher during ascent, lower on the way down.
  // Compute the angular offset from vertical FOV so portrait keeps the same aim.
  const framing = .105 - .067*state.arc - .051*view.travel - .038*view.kick;
  const lead = .4 * state.edge / (1 + narrow);
  camera.lookAt(x + lead * Math.cos(yaw), focus, -s + lead * Math.sin(yaw));
  camera.rotateX(Math.atan(2 * framing * Math.tan(camera.fov * Math.PI / 360)));
  camera.rotateZ(clamp(-view.turn*.041-.041*state.edge-.04*(cl(s+12)-view.follow),-.069,.069));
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

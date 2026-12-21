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
    view.chase = {run, smoothedHeight:h, edge:0, compress:0, pace:0, rail:0};
    camera.fov = ready ? 61 : 65;
  }
  const state = view.chase;
  const pace = clamp((run.speed - 9) / 24);
  const steer = clamp(run.vx / Math.max(1, run.speed), -.76, .76);
  const down = !ready && !run.air && !run.fall && run.rail<0;
  state.edge += ((down ? run.control.edge : 0) - state.edge) * blend(6.7);
  state.compress += ((down ? Math.max(run.control.tuck,run.charge) : 0) - state.compress) * blend(8);
  state.rail += (Number(run.rail>=0) - state.rail) * blend(6);
  state.pace += (pace - state.pace) * blend(4);
  const ahead = 12 + .34 * run.speed;
  const line = (Jo(s + ahead) - Jo(s - 2)) / (ahead + 2);
  view.follow += (line - view.follow) * blend(8);
  view.turn += (steer - view.turn) * blend(5.1);
  view.grid += ((Number(ready) || 0) - view.grid) * blend(5);
  view.kick += (run.settle * run.impact - view.kick) * blend(14);

  // The uphill face tilts the lens before takeoff. Track vertical velocity
  // through the apex, then unwind the dive just before contact.
  const air = run.air && !run.fall;
  const clearance = air ? Math.max(0, h - js(s, sample.x)) : 0;
  const grade = air || run.rail >= 0 || run.fall || ready ? 0 :
    (h - js(s - 1.8, sample.x - steer * 1.8)) / 1.8;
  const travel = air ? clamp(run.vy / 19, -1, 1) * clamp(run.landingIn / .32)
                     : clamp(grade * 1.22, -.45, .68);
  view.travel += (travel - view.travel) * blend(9.2);
  view.height += (clamp(clearance / 8) - view.height) * blend(6.5);
  const orbit = air && run.grab ? (run.grab === 2 ? -.42 : .42) * view.height : .27*state.rail;
  view.orbit += (orbit - view.orbit) * blend(5.2);
  // Lead the line at a change of edges. Follow the actual trajectory in air.
  const yaw = Math.atan(view.follow + .74 * view.turn + .105 * state.edge) - view.orbit;
  const narrow = clamp(1.15 - aspect, 0, .75);
  const back = 3.6 + 2.45 * narrow + .44 * state.pace + view.grid * (Hs.gridBack+1)
    + 1.03 * view.height - .89 * Math.abs(view.orbit) - .29 * state.compress;
  const dx = -back * Math.sin(yaw);
  const ds = -back * Math.cos(yaw);
  state.smoothedHeight += (h - state.smoothedHeight) * blend(18);
  const focus = y + .86 + clamp(state.smoothedHeight - h, -.26, .26) - .13 * view.kick
    - .15*state.compress - .055*Math.abs(state.edge);
  const eye = focus + back * (.32 + .13 * view.grid - .56 * view.travel + .09 * view.height)
    - .23 * view.kick - .12 * state.compress;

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
  const fov = ready ? 61 : 57 + 15 * state.pace + 4*(pace-state.pace) + (run.turbo ? 5 : 0)
    - 8 * Math.abs(view.orbit) - 3.4 * view.height;
  camera.fov += (fov - camera.fov) * blend(5.5);
  camera.updateProjectionMatrix();

  // Frame the rider a little higher during ascent, lower on the way down.
  // Compute the angular offset from vertical FOV so portrait keeps the same aim.
  const framing = .099 - .105 * Math.max(0, view.travel)
    - .064 * Math.min(0, view.travel) - .039 * view.kick;
  const lead = .4 * state.edge / (1 + narrow);
  camera.lookAt(x + lead * Math.cos(yaw), focus, -s + lead * Math.sin(yaw));
  camera.rotateX(Math.atan(2 * framing * Math.tan(camera.fov * Math.PI / 360)));
  camera.rotateZ(clamp(-view.turn * .085 - .062 * state.edge - .044 * (cl(s + 12) - view.follow), -.095, .095));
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

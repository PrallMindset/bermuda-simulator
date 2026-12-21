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
    view.chase = {run, smoothedHeight:h};
    camera.fov = ready ? 61 : 65;
  }
  const state = view.chase;
  const pace = clamp((run.speed - 12) / 26);
  const steer = clamp(run.vx / Math.max(1, run.speed), -.76, .76);
  const ahead = 12 + .34 * run.speed;
  const line = (Jo(s + ahead) - Jo(s - 2)) / (ahead + 2);
  view.follow += (line - view.follow) * blend(8);
  view.turn += (steer - view.turn) * blend(6.6);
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
  const orbit = air && run.grab ? (run.grab === 2 ? -.27 : .27) * view.height : 0;
  view.orbit += (orbit - view.orbit) * blend(5.2);
  const yaw = Math.atan(view.follow + .61 * view.turn) - view.orbit;
  const narrow = clamp(1.15 - aspect, 0, .75);
  const back = 4.77 + 2.45 * narrow + .45 * pace + view.grid * Hs.gridBack
    + .56 * view.height - .85 * Math.abs(view.orbit);
  const dx = -back * Math.sin(yaw);
  const ds = -back * Math.cos(yaw);
  state.smoothedHeight += (h - state.smoothedHeight) * blend(18);
  const focus = y + .81 + clamp(state.smoothedHeight - h, -.28, .28) - .11 * view.kick;
  const eye = focus + back * (.40 - .62 * view.travel) - .18 * view.kick;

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
  const fov = ready ? 61 : 59 + pace * 11 + (run.turbo ? 3 : 0) - 6 * Math.abs(view.orbit);
  camera.fov += (fov - camera.fov) * blend(5.5);
  camera.updateProjectionMatrix();

  // Frame the rider a little higher during ascent, lower on the way down.
  // Compute the angular offset from vertical FOV so portrait keeps the same aim.
  const framing = .064 - .093 * Math.max(0, view.travel)
    - .058 * Math.min(0, view.travel) - .037 * view.kick;
  camera.lookAt(x, focus, -s);
  camera.rotateX(Math.atan(2 * framing * Math.tan(camera.fov * Math.PI / 360)));
  camera.rotateZ(clamp(-view.turn * .079 - .044 * (cl(s + 12) - view.follow), -.06, .06));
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

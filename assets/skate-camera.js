// Feed the city camera's existing shoulder and obstruction tests. The rider's
// travel direction is independent of board spins, grabs and a fakie stance.
function skateChase(view, game, rider, seconds) {
  if (view.fixed) {
    view.skateShot = null;
    return;
  }
  const shot = view.skateShot ??= {
    pace:0, steer:0, slope:0, flight:0, lift:0, tuck:0, impact:0, auto:1,
    slide:0, grind:0, arc:0, stride:0, lens:0,
    ramp:0, grab:0, dive:0, framing:0, bank:0, side:1,
    distance:0, speedDist:0, height:0, shoulder:0, fov:0, pitch:0, roll:0,
    follow:{time:.041, timeY:.078, maxLag:.19, maxLagY:.32, snapDist:As.follow.snapDist}
  };
  const dt = Math.min(.12, Math.max(0, seconds));
  const held = Math.max(0, Math.min(1, (game.clock - game.camTouched - .65) / .48));
  const follow = held * held * (3 - 2 * held);
  const pace = Math.min(1, Math.max(0, rider.skateSpeed / 12));
  const ground = rider.grounded;
  const rail = !!rider.grind.edge;
  // Keep the takeoff shoulder throughout a half turn. Track the board's
  // trajectory, even if a trick is released just before the landing.
  if (ground) shot.side = rider.fakie ? -1 : 1;
  const ramp = ground ? 0 : Math.min(1, Math.max(0, (rider.launchGrade || 0) * 2.2));
  const fall = !ground && rider.vel.y < 0;
  const remaining = rider.touchTime ?? 1;
  const landing = fall ? Math.min(1, Math.max(0, (.5-remaining)/.4)) : 0;
  const downhill = -Math.min(0, rider.touchGrade || 0);
  const grab = !ground && game.skateGrab && remaining > .22 ? 1 : 0;
  const steer = ground && !rail ? rider.steer * Math.min(1, pace * 3) : 0;
  const slope = ground ? Math.min(.65, Math.max(-.65, rider.grade)) : 0;
  const lift = ground ? 0 : Math.atan2(rider.vel.y, Math.max(6, rider.skateSpeed));
  const turn = 1 - Math.exp(-10 * dt);
  const flex = 1 - Math.exp(-11 * dt);
  // Stop yaw assist immediately on manual look. Fade secondary offsets so a
  // camera adjustment during an ollie can't snap the pitch back to neutral.
  shot.auto += (follow - shot.auto) * flex;
  shot.steer += (steer - shot.steer) * turn;
  shot.slope += (slope - shot.slope) * turn;
  shot.pace += (pace - shot.pace) * (1 - Math.exp(-4.2 * dt));
  shot.flight += (Number(!ground) - shot.flight) * flex;
  shot.ramp += (ramp - shot.ramp) * turn;
  shot.lift += (lift - shot.lift) * (1-Math.exp(-(ground?7.4:12)*dt));
  shot.grab += (grab - shot.grab) * (1-Math.exp(-7*dt));
  shot.dive += (landing*(.65*downhill+.17*shot.ramp) - shot.dive) * turn;
  shot.bank += (Math.abs(steer) - shot.bank) * (1-Math.exp(-6*dt));
  shot.tuck += (Number(ground && rider.crouching) - shot.tuck) * turn;
  shot.impact += (game.landSquash - shot.impact) * (1 - Math.exp(-22 * dt));
  shot.slide += ((rider.slide ? rider.slideSide : 0) - shot.slide) * turn;
  shot.grind += (Number(rail) - shot.grind) * turn;
  shot.lens += (shot.pace - shot.lens) * (1 - Math.exp(-2.6 * dt));
  const stride = ground && rider.pushT > 0 ? Math.sin(Math.PI * rider.pushT / $t.pushTime) : 0;
  shot.stride += (stride - shot.stride) * flex;
  // See the feet from behind the leading shoulder on the initial pushes.
  // Straighten down the line at speed. Look across a slide, never follow a flip.
  const oblique = shot.side * (.32 - .24 * shot.pace + .16 * shot.grind
    + .56*shot.grab + .16*shot.ramp);
  const look = oblique * (1-.68*shot.bank) - .255*shot.steer + .32*shot.slide;
  shot.arc += (look - shot.arc) * (1 - Math.exp(-8 * dt));

  // Allow the player to look around. Resume following smoothly once released.
  const heading = rider.skateDir + Math.PI + shot.arc - view.yaw;
  const angle = Math.atan2(Math.sin(heading), Math.cos(heading));
  const catchUp = 3.2 + 5.6 * Math.min(1, pace * 3.3) + (rail ? 2 : 0);
  const arc = angle * (1 - Math.exp(-catchUp * follow * dt));
  view.yaw += Math.min(4.6 * dt, Math.max(-4.6 * dt, arc));

  // Keep the wheels near the lower fifth during the run-in. Follow through
  // the top of the arc, then show the bank ahead before the trucks meet it.
  const narrow = Math.max(0, Math.min(.75, 1.13 - view.camera.aspect));
  const distance = 3.28 + .36*shot.pace + .12*shot.bank + .17*shot.dive
    + 1.18*narrow - .29*shot.flight - .34*shot.grab - .22*shot.tuck;
  // Smooth the requested length separately from fast wall avoidance.
  shot.distance = shot.distance ? shot.distance+(distance-shot.distance)*flex : distance;
  shot.height = .98 - .21*shot.tuck - .17*shot.impact - .06*shot.flight
    - .035*shot.stride + .075*shot.grind - .065*shot.bank;
  shot.shoulder = (.20 * shot.steer - .22 * shot.arc) * shot.auto;
  shot.fov = 59.5 + 8.6*shot.pace + 6*(shot.pace-shot.lens) - 3.5*shot.grab
    - 2*shot.tuck + 2.8*narrow + 1.8*shot.impact;
  const pitch = shot.auto * (.052 - .68*shot.slope - (.42+.21*shot.ramp)*shot.lift
    + .46*shot.dive - .082*shot.flight - .075*shot.tuck - .055*shot.impact);
  // The slope can change in one tick at a concrete seam. Don't transmit
  // that discontinuity to the horizon or lose sight of the landing bank.
  const delta = (pitch-shot.pitch)*(1-Math.exp(-22*dt));
  shot.pitch += Math.min(1.84*dt, Math.max(-1.84*dt,delta));
  shot.roll = (-.048 * shot.steer + .03 * shot.slide - .052*shot.ramp*shot.arc) * shot.auto;
  shot.framing = shot.auto*(.097 - .042*shot.flight - .031*shot.impact - .035*shot.lift);
}

export function improveSkateCamera(source) {
  const changes = [
    ['class ij{', skateChase.toString()+'class ij{skateShot=null;'],
    ['this.skateBoard.visible=this.avatar.root.visible&&this.mode!=="title",this.feet.x=',
     'this.skateBoard.visible=this.avatar.root.visible&&this.mode!=="title",this.feet.y=this.player.prev.y+(this.player.pos.y-this.player.prev.y)*e-qt.height/2,this.feet.x='],
    ['this.cam.skate=i?1:0,this.cam.skateSpeed=i?e.skateSpeed:0',
     'this.cam.skate=i?1:0,this.cam.skateSpeed=i?e.skateSpeed:0,i||(this.cam.skateShot=null)'],
    ['let p=e.skateDir+Math.PI-this.cam.yaw;p=Math.atan2(Math.sin(p),Math.cos(p)),this.cam.yaw+=p*BermudaMotion.damp(e.skateSpeed>1?2.45:.61,t)',
     'skateChase(this.cam,this,e,t)'],
    ['this.skateK+=(this.skate-this.skateK)*Math.min(1,s*4);const n=this.skateK,o=As.skate,',
     'const skateView=this.skate&&this.skateShot;this.skateK+=(this.skate-this.skateK)*(skateView?1-Math.exp(-5.6*s):Math.min(1,s*4));const n=this.skateK,o=skateView||As.skate,'],
    ['const p=As.follow,b=this.target','const p=skateView?skateView.follow:As.follow,b=this.target'],
    ['const f=this.pitch,u=Math.cos(f)',
     'const f=skateView?Math.max(As.minPitch,Math.min(As.maxPitch,this.pitch+n*o.pitch)):this.pitch,u=Math.cos(f)'],
    ['this.camera.lookAt(this.target),this.lag=',
     'this.camera.lookAt(this.target),skateView&&(this.camera.rotateX(Math.atan(2*n*o.framing*Math.tan(h*Math.PI/360))*Math.min(1,this.dist/g)),this.camera.rotateZ(o.roll*n)),this.lag=']
  ];
  for (const [before, after] of changes) {
    const pos = source.indexOf(before);
    if (pos < 0 || pos !== source.lastIndexOf(before)) throw Error('Skate camera version mismatch: '+before);
    source = source.replace(before, () => after);
  }
  return source;
}

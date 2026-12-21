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
    distance:0, speedDist:0, height:0, shoulder:0, fov:0, pitch:0, roll:0,
    follow:{time:.041, timeY:.078, maxLag:.19, maxLagY:.32, snapDist:As.follow.snapDist}
  };
  const dt = Math.min(.12, Math.max(0, seconds));
  const held = Math.max(0, Math.min(1, (game.clock - game.camTouched - .65) / .48));
  const follow = held * held * (3 - 2 * held);
  const pace = Math.min(1, Math.max(0, rider.skateSpeed / 12));
  const ground = rider.grounded;
  const rail = !!rider.grind.edge;
  const steer = ground && !rail ? rider.steer * Math.min(1, pace * 3) : 0;
  const slope = ground ? Math.min(.65, Math.max(-.65, rider.grade)) : 0;
  const lift = ground ? 0 : Math.min(1, Math.max(-1, rider.vel.y / 8.5));
  const turn = 1 - Math.exp(-10 * dt);
  const flex = 1 - Math.exp(-11 * dt);
  // Stop yaw assist immediately on manual look. Fade secondary offsets so a
  // camera adjustment during an ollie can't snap the pitch back to neutral.
  shot.auto += (follow - shot.auto) * flex;
  shot.steer += (steer - shot.steer) * turn;
  shot.slope += (slope - shot.slope) * turn;
  shot.pace += (pace - shot.pace) * (1 - Math.exp(-4.2 * dt));
  shot.flight += (Number(!ground) - shot.flight) * flex;
  shot.lift += (lift - shot.lift) * flex;
  shot.tuck += (Number(ground && rider.crouching) - shot.tuck) * turn;
  shot.impact += (game.landSquash - shot.impact) * (1 - Math.exp(-22 * dt));
  shot.slide += ((rider.slide ? rider.slideSide : 0) - shot.slide) * turn;
  shot.grind += (Number(rail) - shot.grind) * turn;
  shot.lens += (shot.pace - shot.lens) * (1 - Math.exp(-2.6 * dt));
  const stride = ground && rider.pushT > 0 ? Math.sin(Math.PI * rider.pushT / $t.pushTime) : 0;
  shot.stride += (stride - shot.stride) * flex;
  // See the feet from behind the leading shoulder on the initial pushes.
  // Straighten down the line at speed. Look across a slide, never follow a flip.
  const side = rider.fakie ? -1 : 1;
  const oblique = side * (.33 - .25 * shot.pace + .12 * shot.grind);
  const look = oblique * (1-.7*Math.abs(shot.steer)) - .23*shot.steer + .29*shot.slide;
  shot.arc += (look - shot.arc) * (1 - Math.exp(-6 * dt));

  // Allow the player to look around. Resume following smoothly once released.
  const heading = rider.skateDir + Math.PI + shot.arc - view.yaw;
  const angle = Math.atan2(Math.sin(heading), Math.cos(heading));
  const catchUp = 2.8 + 4.6 * Math.min(1, pace * 3.3) + (rail ? 2 : 0);
  const arc = angle * (1 - Math.exp(-catchUp * follow * dt));
  view.yaw += Math.min(4.6 * dt, Math.max(-4.6 * dt, arc));

  // Let the eye dip on takeoff and rise on descent. A little more distance
  // on narrow screens keeps an extended board in shot during sideways tricks.
  const narrow = Math.max(0, Math.min(.75, 1.13 - view.camera.aspect));
  shot.distance = 2.93 + .25 * shot.pace + .42 * shot.flight + 1.08 * narrow
    - .15 * shot.tuck + .2 * Math.abs(shot.slide);
  shot.height = 1.13 - .19 * shot.tuck - .145 * shot.impact - .089 * shot.flight
    - .041 * shot.stride + .10 * shot.grind;
  shot.shoulder = (.22 * shot.steer - .29 * shot.arc) * shot.auto;
  shot.fov = 58.5 + 12 * shot.pace + 8*(shot.pace-shot.lens) + 2 * shot.flight
    - 2.8 * shot.tuck + 2.8 * narrow;
  shot.pitch = shot.auto * (-.139 - .45 * shot.slope - .185 * shot.lift + .082 * shot.flight
    + .073 * shot.tuck - .048 * shot.impact);
  shot.roll = (-.064 * shot.steer + .028 * shot.slide) * shot.auto;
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
     'this.camera.lookAt(this.target),skateView&&this.camera.rotateZ(o.roll*n),this.lag=']
  ];
  for (const [before, after] of changes) {
    const pos = source.indexOf(before);
    if (pos < 0 || pos !== source.lastIndexOf(before)) throw Error('Skate camera version mismatch: '+before);
    source = source.replace(before, () => after);
  }
  return source;
}

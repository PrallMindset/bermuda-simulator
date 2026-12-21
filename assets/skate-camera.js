// Feed the city camera's existing shoulder and obstruction tests. The rider's
// travel direction is independent of board spins, grabs and a fakie stance.
function skateChase(view, game, rider, seconds) {
  if (view.fixed) {
    view.skateShot = null;
    return;
  }
  const shot = view.skateShot ??= {
    pace:0, steer:0, slope:0, flight:0, lift:0, tuck:0, impact:0, auto:1,
    distance:0, speedDist:0, height:0, shoulder:0, fov:0, pitch:0, roll:0,
    follow:{time:.052, timeY:.059, maxLag:.25, maxLagY:.19, snapDist:As.follow.snapDist}
  };
  const dt = Math.min(.12, Math.max(0, seconds));
  const held = Math.max(0, Math.min(1, (game.clock - game.camTouched - .55) / .42));
  const follow = held * held * (3 - 2 * held);
  const pace = Math.min(1, Math.max(0, rider.skateSpeed / 14));
  const ground = rider.grounded;
  const rail = !!rider.grind.edge;
  const steer = ground && !rail ? rider.steer * Math.min(1, pace * 3) : 0;
  const slope = ground ? Math.min(.65, Math.max(-.65, rider.grade)) : 0;
  const lift = ground ? 0 : Math.min(1, Math.max(-1, rider.vel.y / 8.5));
  const turn = 1 - Math.exp(-7 * dt);
  const flex = 1 - Math.exp(-11 * dt);
  // Stop yaw assist immediately on manual look. Fade secondary offsets so a
  // camera adjustment during an ollie can't snap the pitch back to neutral.
  shot.auto += (follow - shot.auto) * flex;
  shot.steer += (steer - shot.steer) * turn;
  shot.slope += (slope - shot.slope) * turn;
  shot.pace += (pace - shot.pace) * (1 - Math.exp(-4.2 * dt));
  shot.flight += (Number(!ground) - shot.flight) * flex;
  shot.lift += (lift - shot.lift) * flex;
  shot.tuck += (Number(ground && (rail || rider.crouching)) - shot.tuck) * turn;
  shot.impact += (game.landSquash - shot.impact) * flex;

  // Allow the player to look around. Resume following smoothly once released.
  const heading = rider.skateDir + Math.PI - .075 * shot.steer - view.yaw;
  const angle = Math.atan2(Math.sin(heading), Math.cos(heading));
  const catchUp = .72 + 4.1 * Math.min(1, pace * 3.3) + (rail ? 1.3 : 0);
  const arc = angle * (1 - Math.exp(-catchUp * follow * dt));
  view.yaw += Math.min(4.6 * dt, Math.max(-4.6 * dt, arc));

  // Let the eye dip on takeoff and rise on descent. A little more distance
  // on narrow screens keeps an extended board in shot during sideways tricks.
  const narrow = Math.max(0, Math.min(.75, 1.13 - view.camera.aspect));
  shot.distance = 3.48 + .37 * shot.pace + .19 * shot.flight + 1.13 * narrow;
  shot.height = 1.35 - .13 * shot.tuck - .10 * shot.impact - .06 * shot.flight;
  shot.shoulder = .18 * shot.steer * shot.auto;
  shot.fov = 58.5 + 6.8 * shot.pace + 1.2 * shot.flight + 2.8 * narrow;
  shot.pitch = -.082 + shot.auto * (-.36 * shot.slope - .175 * shot.lift + .047 * shot.flight);
  shot.roll = -.022 * shot.steer * shot.auto;
}

export function improveSkateCamera(source) {
  const changes = [
    ['class ij{', skateChase.toString()+'class ij{skateShot=null;'],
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

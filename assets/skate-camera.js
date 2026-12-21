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
    pipe:0, profile:0, reach:0, pan:0, tilt:0, reveal:0, avoid:0, normal:{},
    anticipate:0, obstruction:0, close:0, probe:new S(), ray:new S(),
    distance:0, speedDist:0, height:0, shoulder:0, fov:0, pitch:0, roll:0,
    follow:{time:.041, timeY:.078, maxLag:.19, maxLagY:.32, snapDist:As.follow.snapDist}
  };
  const dt = Math.min(.12, Math.max(0, seconds));
  shot.velocity = rider.vel;
  const held = Math.max(0, Math.min(1, (game.clock - game.camTouched - .65) / .48));
  const follow = held * held * (3 - 2 * held);
  const pace = Math.min(1, Math.max(0, rider.skateSpeed / 12));
  const ground = rider.grounded;
  const rail = !!rider.grind.edge;
  const vert = rider.vert;
  if (vert) shot.quarter = rider.physics.quarter;
  // Keep the takeoff shoulder throughout a half turn. Track the board's
  // trajectory, even if a trick is released just before the landing.
  if (ground) shot.side = rider.fakie ? -1 : 1;
  const ramp = ground ? 0 : Math.min(1, Math.max(0, (rider.launchGrade || 0) * 2.2));
  const fall = !ground && rider.vel.y < 0;
  const remaining = rider.touchTime ?? 1;
  const landing = fall ? Math.min(1, Math.max(0, (.5-remaining)/.4)) : 0;
  const downhill = -Math.min(0, rider.touchGrade || 0);
  const grab = !ground && game.skateGrab && remaining > .22 ? 1 : 0;
  const narrow = Math.max(0, Math.min(.75, 1.13 - view.camera.aspect));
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
  const stride = ground && rider.pushT > 0 ? Math.sin(Math.PI * rider.pushT / (rider.pushDuration || $t.pushTime)) : 0;
  shot.stride += (stride - shot.stride) * flex;
  // Open the angle as the skater loads a pop. Let the feet and board
  // separate in profile, then leave time to see the landing straight on.
  const rise = Math.min(1, Math.max(0, (slope-.15)*3.1)) * pace;
  const preview = ground ? Math.max(rise*.71,rider.crouching ? .55 : 0) :
    Math.min(1, Math.max(0, (remaining-.08)/.25));
  shot.reveal += ((vert ? 0 : preview)-shot.reveal)*(1-Math.exp(-15*dt));
  const oblique = shot.side * (.32 - .24 * shot.pace + .16 * shot.grind
    + (.52-.12*narrow)*shot.reveal + .19*shot.grab);
  const look = oblique * (1-.68*shot.bank) - .255*shot.steer + .32*shot.slide;
  shot.arc += (look - shot.arc) * (1 - Math.exp(-12 * dt));

  // Follow the coping from the open side. A conventional chase would orbit
  // through the sign as the rider turns back into the transition. Pick a
  // shoulder once so even a sideways transfer keeps a continuous horizon.
  let heading = rider.skateDir + Math.PI + shot.arc - view.yaw;
  if (vert) {
    if (!shot.profile) shot.profile = vert.x < -2 ? 1 : -1;
    heading = shot.quarter.yaw + Math.PI + shot.profile*(1.21+.34*vert.t) - view.yaw;
  } else shot.profile = 0;
  shot.pipe += (Number(!!vert)-shot.pipe)*turn;
  // When the deck is vertical, frame the torso on the park side of the
  // wheels. As it levels out, move the focus back above the board.
  shot.reach += ((vert ? Math.sin(Math.abs(vert.pitch)) : 0)-shot.reach)*(1-Math.exp(-17*dt));
  const angle = Math.atan2(Math.sin(heading), Math.cos(heading));
  const catchUp = 3.2 + 5.6 * Math.min(1, pace * 3.3) + (rail ? 2 : 0);
  const limit = vert ? 3.3 : 4.25;
  const pan = angle * (vert ? 5.8 : catchUp);
  shot.pan += (Math.max(-limit, Math.min(limit,pan))-shot.pan)*(1-Math.exp(-24*dt));
  view.yaw += shot.pan * dt * follow;

  // Keep the wheels near the lower fifth during the run-in. Follow through
  // the top of the arc, then show the bank ahead before the trucks meet it.
  const distance = 3.28 + .36*shot.pace + .12*shot.bank + .17*shot.dive
    + 1.18*narrow - .27*shot.flight - .15*shot.grab - .22*shot.tuck
    - .34*shot.reveal + shot.pipe*(.22+.35*narrow);
  // Smooth the requested length separately from fast wall avoidance.
  shot.distance = shot.distance ? shot.distance+(distance-shot.distance)*flex : distance;
  shot.height = .98 - .21*shot.tuck - .17*shot.impact - .06*shot.flight
    - .035*shot.stride + .075*shot.grind - .065*shot.bank - .49*shot.reach;
  // Centre on the rider and widen the field slightly before passing a
  // post. The outside hand needs extra room in portrait orientation.
  const close = shot.anticipate>0 ? Math.max(0,Math.min(1,3.05-shot.obstruction)) : 0;
  shot.close += (close-shot.close)*(1-Math.exp(-(close?17:8)*dt));
  shot.height += .085*shot.close;
  shot.shoulder = (.20 * shot.steer - .22 * shot.arc) * shot.auto
    * (1-shot.pipe)*(1-.55*narrow)*(1-shot.close);
  shot.fov = 59.5 + 8.6*shot.pace + 6*(shot.pace-shot.lens) - 3.5*shot.grab
    - 2*shot.tuck + 2.8*narrow + 1.8*shot.impact - 3*shot.reveal - 2.4*shot.pipe
    + (3+6*narrow)*shot.close;
  const pitch = shot.auto * (vert ? -.30+.63*vert.t :
    .052 - .55*shot.slope - (.33+.12*shot.ramp)*shot.lift
    + .28*shot.dive - .072*shot.flight - .075*shot.tuck - .055*shot.impact);
  // The slope can change in one tick at a concrete seam. Don't transmit
  // that discontinuity to the horizon or lose sight of the landing bank.
  const delta = (pitch-shot.tilt)*(1-Math.exp(-23*dt));
  shot.tilt += Math.min(1.79*dt, Math.max(-1.79*dt,delta));
  shot.pitch += (shot.tilt-shot.pitch)*(1-Math.exp(-29*dt));
  shot.roll = (-.048 * shot.steer + .03 * shot.slide - .052*shot.ramp*shot.arc) * shot.auto;
  shot.framing = shot.auto*(.097 - .042*shot.flight - .031*shot.impact - .035*shot.lift)*(1-shot.pipe);
}

// On a wall run, slide along the wall to keep the whole rider visible.
function skateBoom(view, world, distance, pitch, seconds) {
  const {target,dir,skateShot:shot} = view;
  const dt = Math.min(.12,Math.max(0,seconds));
  const hit = world.castRayNormal(target,dir,distance*1.22+.3,shot.normal);
  const n = shot.normal;
  let correction = 0;
  if (hit>=0 && !shot.anticipate && Math.abs(n.y)<.06 && pitch>-.5 && shot.auto>.15) {
    const yaw = view.yaw-Math.atan2(-n.x,-n.z);
    const angle = Math.atan2(Math.sin(yaw),Math.cos(yaw));
    const gap = -hit*dir.dot(n);
    const room = Math.max(.1,distance*Math.cos(pitch));
    const safe = Math.acos(Math.max(0,Math.min(1,(gap-.18)/(room*1.14))));
    const side = Math.abs(angle)<.2 && shot.avoid ? Math.sign(shot.avoid) : Math.sign(angle)||1;
    correction = side*Math.max(0,safe-side*angle);
  }
  // A thin post can pass through the entire view in a couple of frames.
  // During fast turns, probe a fraction of a second ahead so the camera
  // can ease in before the post reaches the centre of the frame.
  shot.anticipate=Math.max(0,shot.anticipate-dt);
  if (hit<0 && Math.abs(shot.pan)>1.65 && shot.auto>.9 && shot.pipe<.08 && Math.abs(shot.avoid)<.1) {
    const yaw = view.yaw+.11*shot.pan;
    const origin = shot.probe.copy(target).addScaledVector(shot.velocity,.11);
    shot.ray.set(Math.sin(yaw)*Math.cos(pitch),dir.y,Math.cos(yaw)*Math.cos(pitch));
    const obstacle = world.castRayNormal(origin,shot.ray,distance,n);
    if (obstacle>.48 && obstacle<distance-.28 && Math.abs(n.y)<.06 && shot.ray.dot(n)<-.52) {
      // Check the far edge. Only shorten the boom for narrow obstacles.
      const beyond=yaw+.25*Math.sign(shot.pan);
      shot.ray.set(Math.sin(beyond)*Math.cos(pitch),dir.y,Math.cos(beyond)*Math.cos(pitch));
      if (world.castRay(origin,shot.ray,distance)<0) {
        if (!shot.anticipate) shot.anticipate=.17;
        shot.obstruction=Math.max(1.76,obstacle-.29);
      }
    }
  }
  if (shot.anticipate>0) {
    // Reach clearance in 100 ms and hold it while the post passes.
    const remaining = Math.max(.001,dt,shot.anticipate-.07);
    distance=Math.min(distance,view.dist-Math.max(0,view.dist-shot.obstruction)*dt/remaining);
  }
  if (!correction && Math.abs(shot.avoid)<.001) {
    shot.avoid=0;
    const gap = shot.anticipate>0 ? .2 : .3;
    return hit<0 ? distance : Math.min(distance,Math.max(.35,hit-gap));
  }
  const delta = (correction-shot.avoid)*(1-Math.exp(-(correction?24:7)*dt));
  // Limit the combined pan when steering and collision recovery turn
  // in the same direction.
  const pan = shot.pan * shot.auto;
  const change = Math.min((4.55-pan)*dt,Math.max((-4.55-pan)*dt,delta));
  shot.avoid = view.initialized ? shot.avoid+change : correction;
  const yaw = view.yaw+shot.avoid, flat = Math.cos(pitch);
  dir.set(Math.sin(yaw)*flat,Math.sin(pitch),Math.cos(yaw)*flat);
  const limit = world.castRay(target,dir,distance+.3);
  // Around a corner, the desired ray can be clear while the camera's
  // return path is still blocked. Let the rider clear that edge first.
  if (limit>=0 && limit<view.dist-.1 && hit<0 && Math.abs(shot.avoid)<.55) {
    const clear = yaw + Math.sign(shot.avoid) * Math.min(.09,4*dt);
    dir.set(Math.sin(clear)*flat,Math.sin(pitch),Math.cos(clear)*flat);
    if (world.castRay(target,dir,distance+.3)<0) {
      shot.avoid = clear-view.yaw;
      return distance;
    }
    dir.set(Math.sin(yaw)*flat,Math.sin(pitch),Math.cos(yaw)*flat);
  }
  return limit<0 ? distance : Math.max(.35,limit-.3);
}

export function improveSkateCamera(source) {
  const changes = [
    ['class ij{', skateChase.toString()+skateBoom.toString()+'class ij{skateShot=null;'],
    ['this.skateBoard.visible=this.avatar.root.visible&&this.mode!=="title",this.feet.x=',
     'this.skateBoard.visible=this.avatar.root.visible&&this.mode!=="title",this.feet.y=this.player.prev.y+(this.player.pos.y-this.player.prev.y)*e-qt.height/2,this.feet.x='],
    ['this.cam.skate=i?1:0,this.cam.skateSpeed=i?e.skateSpeed:0',
     'this.cam.skate=i?1:0,this.cam.skateSpeed=i?e.skateSpeed:0,i||(this.cam.skateShot=null)'],
    ['let p=e.skateDir+Math.PI-this.cam.yaw;p=Math.atan2(Math.sin(p),Math.cos(p)),this.cam.yaw+=p*BermudaMotion.damp(e.skateSpeed>1?2.45:.61,t)',
     'skateChase(this.cam,this,e,t)'],
    ['this.skateK+=(this.skate-this.skateK)*Math.min(1,s*4);const n=this.skateK,o=As.skate,',
     'const skateView=this.skate&&this.skateShot;this.skateK+=(this.skate-this.skateK)*(skateView?1-Math.exp(-5.6*s):Math.min(1,s*4));const n=this.skateK,o=skateView||As.skate,'],
    ['const p=As.follow,b=this.target','const p=skateView?skateView.follow:As.follow,b=this.target'],
    ['if(!this.initialized)this.target.copy(this.look);', 'if(skateView&&o.reach>.001&&o.quarter){this.look.x+=.6*o.reach*o.quarter.s;this.look.z+=.6*o.reach*o.quarter.c}if(!this.initialized)this.target.copy(this.look);'],
    ['const f=this.pitch,u=Math.cos(f)',
     'const f=skateView?Math.max(As.minPitch,Math.min(As.maxPitch,this.pitch+n*o.pitch)):this.pitch,u=Math.cos(f)'],
    ['let m=g;if(e){const p=e.castRay(this.target,this.dir,g+.3);',
     'let m=g;if(e&&skateView)m=skateBoom(this,e,g,f,s);else if(e){const p=e.castRay(this.target,this.dir,g+.3);'],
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

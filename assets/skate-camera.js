// The chase camera follows the line on the ground, never the pose on the
// deck. Use one fixed lens and one side through the setup, pop and rollout.
// Only a reversal on a quarterpipe needs the separate side-on view.
function skateChase(view, game, rider, seconds) {
  if (view.fixed) {
    view.skateShot = null;
    return;
  }
  const shot = view.skateShot ??= {
    slope:0, auto:1, assist:1, pipe:0, profile:0, reach:0, pan:0, tilt:0,
    avoid:0, normal:{}, anticipate:0, obstruction:0, close:0,
    probe:new S(), ray:new S(), distance:0, speedDist:0, pitch:0,
    follow:{time:.041, timeY:.069, maxLag:.19, maxLagY:.25, snapDist:As.follow.snapDist}
  };
  const dt = Math.min(.12, Math.max(0, seconds));
  shot.velocity = rider.vel;
  const ground = rider.grounded, vert = rider.vert;
  const narrow = Math.max(0, Math.min(.75, 1.13-view.camera.aspect));
  const held = Math.max(0, Math.min(1, (game.clock-game.camTouched-.65)/.48));
  const follow = held*held*(3-2*held);
  // A look adjustment during a jump is the player's chosen angle. Wait for
  // touchdown before resuming auto-follow, even on a long flight.
  shot.assist = Math.min(follow, shot.assist + (ground || vert ? 2*dt : 0));
  shot.auto += (shot.assist-shot.auto)*(1-Math.exp(-11*dt));
  const turn = 1-Math.exp(-10*dt);
  const pace = Math.min(1,Math.max(0,rider.skateSpeed/12));
  const rail = !!rider.grind.edge;

  // Commit to one shoulder and keep it even if the skater lands switch.
  // Changes in speed, crouch, grab, grind and steering pressure don't
  // change this angle. Air steering can make small course corrections.
  let heading = rider.skateDir + Math.PI + .16 - view.yaw;
  if (vert) {
    shot.quarter = rider.physics.quarter;
    if (!shot.profile) shot.profile = vert.x < -2 ? 1 : -1;
    heading = shot.quarter.yaw + Math.PI + shot.profile*(1.21+.34*vert.t) - view.yaw;
  } else shot.profile = 0;
  shot.pipe += (Number(!!vert)-shot.pipe)*turn;
  shot.reach += ((vert ? Math.sin(Math.abs(vert.pitch)) : 0)-shot.reach)*(1-Math.exp(-17*dt));
  const angle = Math.atan2(Math.sin(heading),Math.cos(heading));
  const catchUp = ground ? 3.2+5.6*Math.min(1,pace*3.3)+(rail?2:0) : 2.45;
  const limit = vert ? 3.3 : 4.25;
  const pan = angle*(vert ? 5.8 : catchUp);
  shot.pan += (Math.max(-limit,Math.min(limit,pan))-shot.pan)*(1-Math.exp(-24*dt));
  if (!shot.assist) shot.pan = 0;
  view.yaw += shot.pan*dt*shot.assist;

  // Keep the horizon level. Only the terrain may ask for a pitch change,
  // and a seam between two concrete slabs should not move the horizon.
  const grade = ground ? Math.min(.65,Math.max(-.65,rider.grade)) : 0;
  const slope = Math.sign(grade)*Math.max(0,Math.abs(grade)-.055);
  shot.slope += (slope-shot.slope)*(1-Math.exp(-(ground?9:4)*dt));
  const pitch = shot.auto * (vert ? -.30+.63*vert.t : -.41*shot.slope);
  const delta = (pitch-shot.tilt)*(1-Math.exp(-19*dt));
  shot.tilt += Math.min(1.79*dt,Math.max(-1.79*dt,delta));
  shot.pitch += (shot.tilt-shot.pitch)*(1-Math.exp(-23*dt));

  // The target follows only part of the board's rise. This keeps the pop
  // legible without chasing the knees or dipping on impact.
  shot.air = !ground && !vert;
  const close = shot.anticipate>0 ? Math.max(0,Math.min(1,3.05-shot.obstruction)) : 0;
  shot.close += (close-shot.close)*(1-Math.exp(-(close?17:8)*dt));
  shot.distance = 3.21+1.24*narrow+shot.pipe*(.51+.35*narrow);
  shot.height = .98-.49*shot.reach+.085*shot.close;
  shot.shoulder = -.05*shot.auto*(1-shot.pipe)*(1-.55*narrow)*(1-shot.close);
  shot.fov = 61.5+3.1*narrow+(3+6*narrow)*shot.close;
  shot.framing = shot.auto*.068*(1-shot.pipe);
}

function skateFocus(view,shot,y,dt) {
  if (!view.initialized || shot.floorY===undefined || Math.abs(y-shot.floorY)>shot.follow.snapDist+8) {
    shot.floorY = y;
    shot.cushion = 0;
  }
  if (!shot.air) shot.floorY = y;
  const rise = Math.max(0,y-shot.floorY);
  const offset = .55*Math.tanh(rise*.86);
  const rate = offset<shot.cushion ? 21 : 12;
  shot.cushion += (offset-shot.cushion)*(1-Math.exp(-rate*dt));
  view.look.y -= shot.cushion*view.skateK;
  if (shot.reach>.001 && shot.quarter) {
    view.look.x += .6*shot.reach*shot.quarter.s;
    view.look.z += .6*shot.reach*shot.quarter.c;
  }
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
  const pan = shot.pan * shot.assist;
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
    ['class ij{', skateChase.toString()+skateFocus.toString()+skateBoom.toString()+'class ij{skateShot=null;'],
    ['this.skateBoard.visible=this.avatar.root.visible&&this.mode!=="title",this.feet.x=',
     'this.skateBoard.visible=this.avatar.root.visible&&this.mode!=="title",this.feet.y=this.player.prev.y+(this.player.pos.y-this.player.prev.y)*e-qt.height/2,this.feet.x='],
    ['this.cam.skate=i?1:0,this.cam.skateSpeed=i?e.skateSpeed:0',
     'this.cam.skate=i?1:0,this.cam.skateSpeed=i?e.skateSpeed:0,i||(this.cam.skateShot=null)'],
    ['let p=e.skateDir+Math.PI-this.cam.yaw;p=Math.atan2(Math.sin(p),Math.cos(p)),this.cam.yaw+=p*BermudaMotion.damp(e.skateSpeed>1?2.45:.61,t)',
     'skateChase(this.cam,this,e,t)'],
    ['this.skateK+=(this.skate-this.skateK)*Math.min(1,s*4);const n=this.skateK,o=As.skate,',
     'const skateView=this.skate&&this.skateShot;this.skateK+=(this.skate-this.skateK)*(skateView?1-Math.exp(-5.6*s):Math.min(1,s*4));const n=this.skateK,o=skateView||As.skate,'],
    ['const p=As.follow,b=this.target','const p=skateView?skateView.follow:As.follow,b=this.target'],
    ['if(!this.initialized)this.target.copy(this.look);', 'if(skateView)skateFocus(this,o,t.y,s);if(!this.initialized)this.target.copy(this.look);'],
    ['const f=this.pitch,u=Math.cos(f)',
     'const f=skateView?Math.max(As.minPitch,Math.min(As.maxPitch,this.pitch+n*o.pitch)):this.pitch,u=Math.cos(f)'],
    ['let m=g;if(e){const p=e.castRay(this.target,this.dir,g+.3);',
     'let m=g;if(e&&skateView)m=skateBoom(this,e,g,f,s);else if(e){const p=e.castRay(this.target,this.dir,g+.3);'],
    // The street lens would otherwise reset the projection right before
    // the board camera applies its own framing on every rendered frame.
    ['Math.abs(this.cam.camera.fov-m)>.001&&', '!this.cam.skateShot&&Math.abs(this.cam.camera.fov-m)>.001&&'],
    ['this.camera.lookAt(this.target),this.lag=',
     'this.camera.lookAt(this.target),skateView&&this.camera.rotateX(Math.atan(2*n*o.framing*Math.tan(h*Math.PI/360))*Math.min(1,this.dist/g)),this.lag=']
  ];
  for (const [before, after] of changes) {
    const pos = source.indexOf(before);
    if (pos < 0 || pos !== source.lastIndexOf(before)) throw Error('Skate camera version mismatch: '+before);
    source = source.replace(before, () => after);
  }
  return source;
}

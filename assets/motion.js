// Runtime helpers are injected into the same scope as the compiled avatar classes.
function createMotion() {
  const damp = (rate, dt) => -Math.expm1(-rate * Math.max(0, dt));
  const shortest = a => Math.atan2(Math.sin(a), Math.cos(a));

  // Preserve all contributing weights if another transition starts mid-fade.
  // Leave pool overlays and other unrelated actions under their own controller.
  function play(actor, next, previous, duration, offset, resume) {
    const mixer = next.getMixer();
    let layers = actor.motionLayers;
    if (!layers || actor.motionMixer !== mixer) {
      layers = actor.motionLayers = [];
      actor.motionMixer = mixer;
    }
    let sum = 0, target;
    for (const layer of layers) {
      layer.from = layer.action.enabled ? layer.action.getEffectiveWeight() : 0;
      sum += layer.from;
      if (layer.action === next) target = layer;
    }
    if (!target) {
      target = { action: next, from: 0 };
      layers.push(target);
    }
    // Only restart a completed action. Maintain gait phase on a quick reversal.
    const time = resume && next.isScheduled() ? next.time : offset;
    next.reset().play();
    next.time = time;
    if (!previous || sum < 1e-5) {
      for (const layer of layers) if (layer !== target) layer.action.stop();
      layers.length = 0;
      layers.push(target);
      next.setEffectiveWeight(1);
      actor.motionDuration = 0;
      return;
    }
    for (const layer of layers) {
      layer.from /= sum;
      layer.action.setEffectiveWeight(layer.from);
    }
    actor.motionTarget = target;
    actor.motionDuration = duration;
    actor.motionElapsed = 0;
  }
  function tick(actor, dt) {
    if (!actor.motionDuration) return;
    actor.motionElapsed += dt;
    const u = Math.min(1, actor.motionElapsed / actor.motionDuration);
    const mix = u * u * (3 - 2 * u);
    const layers = actor.motionLayers;
    for (let i = layers.length - 1; i >= 0; --i) {
      const layer = layers[i], active = layer === actor.motionTarget;
      if (!active && (u === 1 || layer.from * (1 - mix) < .000001)) {
        layer.action.stop();
        layers.splice(i, 1);
      } else layer.action.setEffectiveWeight(layer.from * (1 - mix) + (active ? mix : 0));
    }
    if (u === 1) actor.motionDuration = 0;
  }
  // Suppress a single missing ground contact on a curb, never delay a real jump.
  function state(actor, src, dt) {
    const state = src.state;
    if (state === 'walk' || state === 'run') {
      actor.motionGap = 0;
      if (actor.baseName === 'walk' || actor.baseName === 'run') {
        if (state !== actor.baseName) {
          actor.motionSwitch = (actor.motionSwitch || 0) + dt;
          if (actor.motionSwitch < .035) return actor.baseName;
        }
      }
      actor.motionSwitch = 0;
      return state;
    }
    actor.motionSwitch = 0;
    const moving = actor.baseName === 'walk' || actor.baseName === 'run' || actor.baseName === 'drunkWalk';
    const glitch = moving && (state === 'fall' || state === 'idle' || state === 'land');
    actor.motionGap = glitch ? (actor.motionGap || 0) + dt : 0;
    if (glitch && actor.motionGap < 0.052) return actor.baseName === 'run' ? 'run' : 'walk';
    return state;
  }
  function cadence(actor, speed, dt) {
    if (actor.motionSpeed == null) actor.motionSpeed = speed;
    actor.motionSpeed += (speed - actor.motionSpeed) * damp(32, dt);
    return actor.motionSpeed;
  }
  function heading(actor, angle, dt, snap) {
    const delta = shortest(angle - (actor.motionYaw ?? angle));
    actor.motionYaw = snap || !dt || actor.motionYaw == null ? angle :
      actor.motionYaw + delta * damp(23, dt);
    return actor.motionYaw;
  }
  function remember(w) {
    w.renderX = w.x;
    w.renderZ = w.z;
    w.renderYaw = w.facing;
  }
  function guest(view, w, y, dt, alpha) {
    if (w.renderX == null || Math.abs(w.renderX-w.x)+Math.abs(w.renderZ-w.z) > .6)
      return view.update(w, y, dt);
    const sample = w.renderSample ??= Object.create(w);
    sample.x = w.renderX + (w.x - w.renderX) * alpha;
    sample.z = w.renderZ + (w.z - w.renderZ) * alpha;
    sample.facing = w.renderYaw + shortest(w.facing - w.renderYaw) * alpha;
    view.update(sample, y, dt);
  }
  // Visual skate channels. Both the board and the two-bone solver read these
  // before drawing. The wire format and the fixed-step simulation stay intact.
  // Board angles (in the rider's frame), shift of the pelvis, bend toward
  // the grabbing hand and direction of the free arm. The toe-side grabs
  // lift the near edge, the melon raises the far one. A nose/tail grab
  // rocks the deck end to end instead. Targets stay in deck coordinates.
  const grips = [
    null,
    { pitch: .23, bank: -.57, shift: .075, bend: .63, twist: .12, arm: [ .82, .64, -.42] }, // Indy
    { pitch:-.30, bank:  .59, shift:-.084, bend:-.76, twist: .48, arm: [-.74, .80, -.29] }, // Melon
    { pitch: .33, bank: -.46, shift:-.12,  bend:-.69, twist:-.30, arm: [-.47, .92, -.48] }, // Mute
    { pitch: .82, bank: -.19, shift:-.06,  bend:-.60, twist: .10, arm: [-.96, .37, -.32] }, // Nose
    { pitch:-.84, bank:  .13, shift: .115, bend: .62, twist:-.36, arm: [ .95, .41, -.08] }  // Tail
  ];
  function skatePose(pose, dt, speed, grinding = false, balance = 0, impact = 0, brake = 0, rider) {
    const active = pose.air && !grinding;
    const airTime = pose.airTime;
    pose.airTime = active ? airTime + dt : 0;
    // At a lip, stay tangent to the takeoff before levelling the deck.
    // Spot the next bank on descent. Replicated riders only have rise
    // and ground grade, never query the collision world on a render tick.
    const time = pose.airTime;
    const left = rider?.touchTime;
    const opening = left > 0 && Number.isFinite(left) ? 1-An(.037,.232,left) : An(.47,.95,-pose.rise);
    const flight = An(0,.11,time);
    pose.extend = flight * opening;
    const launch = rider?.launchGrade ?? pose.grade;
    const landing = rider?.touchGrade ?? 0;
    const bank = active ? launch * (1-An(.035,.255,time)) + landing * pose.extend : rider?.grade ?? pose.grade;
    pose.slope += (bank-pose.slope) * damp(active ? 31 : 48,dt);
    // Project the grade onto both deck axes. At the end of a 180 the
    // opposite truck points downhill, even before the fakie flag changes.
    const yaw = (rider?.facing ?? 0) - (rider?.skateDir ?? 0) + pose.settle + pose.slide*$t.handling.slideYaw;
    pose.pitch = pose.slope * Math.cos(yaw);
    pose.crossSlope = -pose.slope * Math.sin(yaw);
    const rotation = active ? Math.min(1,Math.max(-1,(rider?.spinRate ?? 0)/8.5)) * (1-opening) : 0;
    pose.wind += (rotation-pose.wind) * damp(18,dt);
    const flip = An(.02,.23,pose.trick) * (1-An(.61,.86,pose.trick));
    const pop = An(0,.072,time) * (1-An(.078,.223,time)) * An(.03,.72,pose.rise);
    pose.pop = pop * (1-An(.075,.37,pose.trick)) * (1-.76*Math.max(0,launch));
    // The front foot drags the nose forwards as the trailing knee folds.
    // A catch briefly yields to the rising deck, then both legs extend.
    pose.snap = An(0,.076,time) * (1-An(.087,.208,time));
    pose.catch = An(.62,.85,pose.trick)*(1-An(.85,1,pose.trick));
    pose.fold = An(.072,.245,time) * (1-pose.extend);
    pose.flick = flip;
    // Ground compression is driven by the collision for the local skater.
    // Recover it from the air-to-ground transition for network avatars.
    if (!active && airTime > .1) {
      pose.hit = 0;
      pose.impactAge = 0;
    }
    pose.impactAge += dt;
    const age = pose.impactAge;
    const spring = An(0,.092,age) * (1-An(.092,.34,age));
    if (age < .15) pose.hit = Math.max(impact,pose.hit);
    pose.absorb = !active ? Math.max(impact,spring * (grinding ? .24 : Math.max(.54,pose.hit))) : 0;
    pose.rebound = !active && !grinding ? An(.145,.31,age) * (1-An(.31,.52,age)) : 0;
    const lip = An(.095,.49,pose.slope) * An(3,10,speed || 0);
    if (!active) {
      pose.load = grinding ? 0 : Math.max(.56*lip,pose.crouch-Math.max(pose.absorb,
        .52*Math.abs(pose.slide),.28*Math.abs(pose.manual)));
      pose.preload = pose.load;
    } else pose.load = (pose.preload || 0)*(1-An(0,.092,time));
    pose.rail += (Number(grinding) - pose.rail) * damp(grinding ? 24 : 15,dt);
    const weight = Math.max(-1,Math.min(1,balance)) *
      Math.max(pose.rail, Math.abs(pose.manual));
    pose.counter += (weight - pose.counter) * damp(10,dt);
    const target = active ? pose.grab : 0;
    if (!pose.gripMix) pose.gripId = target;
    const reaching = target && target === pose.gripId;
    pose.gripMix = !pose.air ? 0 : Math.max(0, Math.min(1,
      (pose.gripMix || 0) + (reaching ? dt / .155 : -dt / .115)));
    // Open the grab as the board comes down. Gameplay grab timing is unchanged.
    const hold = 1 - opening;
    pose.reach = hold * pose.gripMix ** 2 * (3 - 2 * pose.gripMix);
    const style = grips[pose.gripId];
    const side = pose.fakie ? -1 : 1;
    // Keep pushing the deck away with the opposite leg after the hand
    // makes contact. Unwind before release without pulling the wrist off.
    const tweak = side * pose.reach * (.68+.32*An(.18,.43,time)-.15*An(.03,.61,-pose.rise));
    pose.tweakPitch = style ? style.pitch * tweak : 0;
    pose.tweakRoll = style ? style.bank * tweak : 0;
    // Avoid a one-frame jump in deck height on pressing the grab button.
    const tuck = Math.max(.82*pose.fold,.84*flip,.15*pose.catch+pose.fold*.76,pose.reach);
    pose.visualTuck = active ? tuck * hold : 0;
    pose.drive = Math.min(1, Math.abs(speed || 0) / 8);
    // A turn loads the leading leg before the shoulders follow. On release
    // straighten through the turn change; the ankles follow the trucks.
    pose.brake += ((active || grinding ? 0 : Number(brake)) - pose.brake) * damp(15,dt);
    const edge = Math.max(-1,Math.min(1,pose.lean / $t.posture.lean));
    pose.edge += (edge - pose.edge) * damp(active ? 20 : 13,dt);
    pose.bankLag = (pose.bankLag || 0) + (pose.lean - (pose.bankLag || 0)) * damp(8, dt);
    const carve = Math.abs(pose.edge);
    const riding = !active && !grinding && pose.push < 0 && !pose.manual;
    pose.distance += dt * Math.min(20, Math.abs(speed || 0));
    // Push into the front truck, then let the legs take the rebound. Keep
    // a small amount of flex when rolling straight without kicking.
    const pump = .5 + .5*Math.sin(.82 * pose.distance);
    const coast = riding ? pose.drive * (.65 + .35*pump) : 0;
    pose.coast += (coast - pose.coast) * damp(riding ? 7 : 20,dt);
    pose.press = Math.min(1, carve*.88 + .53*pose.brake + .35*Math.abs(pose.slide));
  }
  function skateBody(pose, sign, push, phase, trick, scoop) {
    // All distances in metres from the deck centre. Positive along goes
    // towards the nose. Use a single pose object for every skinned model.
    const front = Math.max(0, -pose.manual), back = Math.max(0,pose.manual);
    const grab = pose.reach, slide = Math.abs(pose.slide), style = grips[pose.gripId];
    const crouch = Math.max(pose.load,pose.crouch * (1-An(0,.098,pose.airTime)));
    const fold = pose.fold * (1-grab);
    const low = Math.min(1,Math.max(crouch,pose.absorb) + .64*fold + .47*grab
      + .052*pose.extend + .11*pose.flick);
    const free = 1 - low;
    const turn = pose.edge, steer = Math.abs(turn);
    const brake = pose.brake;
    const glide = pose.coast * free;
    const load = pose.load;
    const pump = pose.press * free;
    const kick = push * Math.sin(Math.PI * phase);
    const extend = pose.extend;
    pose.drop = $t.crouchDrop * ($t.stance + (1-$t.stance)*low)
      + .12*push + .076*kick + .086*glide + .12*pump + .045*slide
      + .142*load + .151*pose.absorb - .046*pose.rebound
      + .053*pose.rail + .119*fold + .091*grab - .047*pose.snap
      + .038*pose.catch + .071*Math.abs(pose.slope)*free;
    pose.along = (-.137*back + .129*front + (.161 - .114*phase)*push
      + .064*glide + .049*steer - .14*brake - .096*slide
      - .105*load + .115*pose.absorb - .034*pose.counter
      + .042*pose.snap - .062*extend + .04*fold - .055*pose.pitch)*sign
      - .034*crouch + grab*(style?.shift ?? 0);
    pose.across = -.065 - .112*low + .097*push - .038*glide - .057*fold
      - .096*grab
      + .04*turn + .09*(pose.bankLag-pose.lean) + .065*pose.rail*pose.counter;
    pose.hipYaw = (.14 + .83*push + .105*glide + .08*trick + .095*scoop
      - .135*fold + .064*pose.rail - .145*load - .138*pose.absorb)*sign
      - .16*pose.slide - .079*turn;
    pose.hipRoll = -sign*(.035*pose.drive + .087*glide + .12*pump + .169*push
      + .225*load + .095*pose.rail + .115*fold + .21*pose.absorb
      + .086*pose.snap - .223*brake - .1*slide) + .38*pose.pitch*sign
      + .11*pose.tweakPitch*sign;
    pose.hipBend = .145*load + .087*glide + .073*pose.rail
      + .11*pose.absorb + .09*grab + .096*push + .10*pump;
    pose.sideBend = grab*(style?.bend ?? 0) - sign*(.163*pose.absorb + .13*fold - .11*pose.snap);
    pose.bend = .26 + .092*pose.drive + .53*crouch + .105*load
      + .13*glide + .27*push + .50*fold - .07*extend + .29*pose.absorb
      - .13*pose.rebound - .04*pose.rail - .17*pose.snap + .11*pose.catch
      + .61*grab - .5*back + .25*front - .22*slide + .144*pump - .14*brake;
    pose.twist = (.39 + .105*crouch + .125*glide - .2*push
      + .26*push*(.5-phase) - .36*trick + .21*pose.pop
      + .097*extend - .11*pose.rail - .176*load)*sign
      - .54*pose.slide - .19*turn - .42*pose.bankLag - .18*pose.counter
      + grab*(style?.twist ?? 0) - .47*pose.wind*(1-grab);
  }
  // The foot swings forward, plants, then trails behind and returns heel first.
  function pushFoot(foot, delta, u, phase, plant, release, side, speed) {
    const contact = Math.max(0, Math.min(1, (phase - plant) / (release - plant)));
    const trailing = contact + .055 * Math.sin(2 * Math.PI * contact) * (1 - speed);
    const follow = An(release+.04,release+.20,phase);
    const x = .22 - (.79 + .1*speed)*trailing - .165*follow;
    const lift = phase < plant ? .112 : .238 + .055*speed;
    delta.set(x * side, -$t.deckY, .243 + .028 * Math.sin(Math.PI * contact)).sub(foot);
    foot.addScaledVector(delta, u);
    foot.y += lift * Math.sin(Math.PI * u);
    foot.z += .092 * Math.sin(Math.PI * u);
  }
  // Keep the sole planted even on short-legged rigs. Limit the length of
  // the kick in the ground plane before solving the two leg bones.
  function stride(leg, target) {
    const hip = leg[0].getWorldPosition(ha);
    const knee = leg[1].getWorldPosition(d1);
    const length = hip.distanceTo(knee) + knee.distanceTo(leg[2].getWorldPosition(CW)) - .014;
    const dx = target.x-hip.x, dz = target.z-hip.z, dy = target.y-hip.y;
    const span = dx*dx + dz*dz;
    if (span + dy*dy <= length*length || span < .0001) return;
    const scale = Math.sqrt(Math.max(0, length*length - dy*dy) / span);
    target.x = hip.x + dx*scale;
    target.z = hip.z + dz*scale;
  }
  // Constant angular velocity between the flick and the catch, with a
  // short acceleration and a longer deceleration while the shoes return.
  function flipArc(t) {
    const start = .14, stop = .24, rate = 1 / (1 - .5*(start+stop));
    if (t < start) return .5 * rate * t * t / start;
    if (t > 1-stop) return 1 - .5 * rate * (1-t) ** 2 / stop;
    return rate * (t - .5*start);
  }
  function flickFeet(left, right, pose, side, flick, scoop, clearance) {
    const front = side > 0 ? left : right, back = side > 0 ? right : left;
    const phase = pose.trick, type = pose.flip;
    const roll = type === 1 || type === 4 ? 1 : type === 2 || type === 5 ? -1 : 0;
    const height = $t.flip.clearance * (type === 3 ? .71 : 1);
    // Plant the front shoe first and let the tail rise into the back foot.
    front.y += clearance * height + .085*flick;
    back.y += height * An(.012,.24,phase) * (1-An(.695,.88,phase));
    front.x += side * .087 * flick;
    front.z += roll * $t.flip.flick * flick;
    if (type >= 3) {
      back.z -= $t.flip.scoop * scoop;
      back.x -= .06 * side * scoop;
    }
    if (type === 6) {
      front.z += .26 * clearance;
      back.z -= .184 * clearance;
    }
  }
  function slideFeet(left,right,pose,side) {
    const front = side > 0 ? left : right, back = side > 0 ? right : left;
    front.x += side * (.072*pose.pop - .07*pose.load + .032*pose.fold);
    back.x -= side * (.081*pose.load + .061*pose.pop);
  }
  function skateHand(hand, pose, side, sign, airborne, push, phase, grabbing) {
    const lead = side * sign;
    const sweep = push * Math.cos(Math.PI * phase);
    const weight = Math.abs(pose.edge);
    const free = (1-pose.crouch) * (1-pose.reach);
    const rider = pose.coast * free;
    const curve = pose.press * free;
    const slide = Math.abs(pose.slide);
    // Opposite arm and pushing leg travel together. Let the trailing
    // hand swing behind the back on takeoff instead of meeting the knee.
    hand.x += sign * ((.29-.14*lead)*rider + .47*curve + .31*slide
      + (.33 - .22*lead)*pose.load + (.23-.08*lead)*pose.absorb
      + .12*push + .13*pose.snap);
    hand.y += (.17-.04*lead)*rider + (.34+.05*lead)*curve
      - .31*sign*pose.edge + .18*slide + .18*pose.brake
      + (.10-.19*lead)*pose.load + .13*pose.snap;
    hand.z += (.22*lead-.09)*rider + .24*lead*weight - .16*slide
      + .42*lead*pose.load - .26*lead*sweep;
    // A diagonal line through the shoulders counters the front knee lift.
    const wings = airborne * (1 - pose.reach) * (1-.7*pose.extend);
    hand.x += sign * ((.34-.072*lead)*wings + .735*pose.rail + .105*pose.rebound);
    hand.y += wings * (.14 - .49*lead + .46*pose.snap + .21*pose.flick)
      + pose.rail * (.665 - .085*lead) - sign * pose.counter * .46
      + .22 * pose.rebound - .195 * pose.absorb * lead - .19 * lead * sweep;
    hand.z -= .14 * wings + .21 * pose.rail + .38*lead*pose.absorb - .37*sign*pose.wind;
    const style = grips[pose.gripId];
    if (pose.reach && style && !grabbing) {
      hand.x += (style.arm[0]-hand.x)*pose.reach;
      hand.y += (style.arm[1]-hand.y)*pose.reach;
      hand.z += (style.arm[2]-hand.z)*pose.reach;
    }
  }
  // Move the pelvis within reach of the shoe and wrist contacts before IK.
  // This keeps the rear shoe planted as the nose rises, even on shorter rigs.
  // After the front foot flicks, both feet are deliberately clear of the deck.
  function fitContact(root, chain, target, amount) {
    const origin = chain[0].getWorldPosition(ha);
    const middle = chain[1].getWorldPosition(d1);
    const reach = origin.distanceTo(middle) + middle.distanceTo(chain[2].getWorldPosition(CW));
    const distance = origin.distanceTo(target);
    if (distance <= reach - .009 || distance < .001) return;
    const length = Math.min(.34, distance - reach + .009) * amount;
    root.position.addScaledVector(CW.subVectors(target, origin), length / distance);
    root.updateWorldMatrix(true,true);
  }
  function fitStance(root, bones, target, grip, pose, pushing, sign, foot) {
    if (target && bones.arms[grip.hand]) fitContact(root,bones.arms[grip.hand],target,pose.reach);
    if (pushing) stride(bones.legs[sign>0 ? 1 : 0],foot);
    else if (!pose.flick && (pose.pop || pose.reach || Math.abs(pose.slope) > .06)) {
      fitContact(root,bones.legs[0],Ro,1);
      fitContact(root,bones.legs[1],co,1);
    }
  }
  // Keep the grab target on the board through a turn, then let the arms
  // open and the legs extend before the rider has to take their weight.
  function snowStyle(pose, run, dt, height, reset) {
    const timeLeft = run.air && run.vy < 0 ?
      run.landingIn || height / Math.max(1, -run.vy) : Infinity;
    const clean = !run.fall && run.rail < 0;
    const load = clean && !run.air ?
      Math.max(run.charge, pose.compress * .75, .48 * pose.speedTuck, .62 * pose.boost) : 0;
    const opening = clean && run.air ?
      (1 - $a(timeLeft, .11, .33)) * $a(run.airTime, .09, .27) : 0;
    // Infer angular speed from replicated angles too. Remote riders do not
    // send local stick velocity, and the same pose must survive interpolation.
    const spin = run.spin ?? 0, flip = run.flip ?? 0;
    const delta = run.time - pose.angleTime;
    if (reset) pose.angleSpeed = 0;
    else if (delta > 0) pose.angleSpeed = Math.min(1,
      Math.hypot((spin-pose.lastSpin)/Pt.spin, (flip-pose.lastFlip)/Pt.flip) / delta);
    pose.lastSpin = spin;
    pose.lastFlip = flip;
    pose.angleTime = run.time;
    const compact = clean && run.air ?
      Math.max(pose.angleSpeed, run.grab ? .75 : 0) * $a(run.airTime, .055, .23) * (1-opening) : 0;
    pose.load += (load-pose.load) * (reset ? 1 : damp(run.air ? 24 : 12, dt));
    pose.compact += (compact-pose.compact) * (reset ? 1 : damp(16, dt));
    pose.open += (opening-pose.open) * (reset ? 1 : damp(run.air ? 22 : 14, dt));
    const grip = run.air && run.grab && run.grab === pose.grab && timeLeft > .26;
    pose.reach = Math.max(0, Math.min(1,
      pose.reach + (grip ? dt / ve.grabIn : -dt / ve.grabOut)));
  }
  return { skatePose, skateBody, pushFoot, stride, flipArc, flickFeet, slideFeet, skateHand, fitStance, snowStyle, play, tick, state, cadence, heading, remember, guest, damp };
}

export function improveMotion(source) {
  const changes = [
    // Skateboard — time the foot release, catch and arm recovery to the deck.
    // Keep both the deck and the boot targets tilted into the turn.
    ['t.settle,-Dk(t),"YXZ"', 't.settle,Dk(t),"YXZ"'],
    ['ml.axle*Math.abs(Math.sin(zk(a)))','ml.axle*Math.abs(Math.sin(zk(a)))+(a.air?0:.08*Math.abs(Math.sin(a.lean*ml.bank)))'],
    ['n&&(t.rotation.x+=e.lean)', 'n&&(t.rotation.x+=e.lean+.155*e.edge)'],
    ['on:!1,crouch:0,push:-1,tuck:0', 'on:!1,edge:0,coast:0,distance:0,press:0,snap:0,brake:0,gripMix:0,gripId:0,visualTuck:0,reach:0,drive:0,bankLag:0,airTime:0,pop:0,fold:0,extend:0,impactAge:1,absorb:0,rebound:0,load:0,rail:0,counter:0,slope:0,pitch:0,crossSlope:0,wind:0,tweakPitch:0,tweakRoll:0,catch:0,flick:0,hit:0,crouch:0,push:-1,tuck:0'],
    ['n.air=e.grounded?0:1,r){const b=this.alpha', 'n.air=e.grounded?0:1,BermudaMotion.skatePose(n,t,e.skateSpeed,!!e.grind.edge,e.grind.edge?e.grind.balance:this.balance.value,this.landSquash,e.braking,e),r){const b=this.alpha'],
    ['n.trick=o.busy?o.t:-1,s.yawOffset=i?', 'n.trick=o.busy?o.t:-1,BermudaMotion.skatePose(n,e,t.src.speed),s.yawOffset=i?'],
    ['a.board+a.tuck*ml.lift','a.board+(a.visualTuck??a.tuck)*ml.lift+.06*a.pop'],
    ['Dk=a=>a.lean*ml.bank*_W(a)', 'Dk=a=>a.lean*ml.bank*_W(a)+a.tweakRoll+a.crossSlope'],
    ['$t.popPitch*An(.25,.75,a.rise)*(1-An(.02,.33,a.trick))-ml.tip*Math.sin(Math.PI*Math.max(0,-a.rise))',
      'a.pitch+a.tweakPitch+1.23*$t.popPitch*a.pop-(1-a.reach)*(.095*a.fold+ml.tip*Math.sin(Math.PI*Math.max(0,-a.rise)))'],
    ['zk(a)+a.grade}function Fk', 'zk(a)+a.pitch}function Fk'],
    ['(a.grab&&a.air?ml.grab:0)', '(ml.grab+.071)*a.reach'],
    ['A=e.grab>0&&e.air>0?1:0,y=Fk(e)', 'A=e.reach,y=Fk(e)'],
    ['T=e.grab>0&&e.air>0?M5[e.grab]??M5[1]:null', 'T=A>0?M5[e.gripId]??M5[1]:null'],
    ['Ro.x+=T.front[0],Ro.y+=T.front[1],Ro.z+=T.front[2]', 'Ro.x+=A*T.front[0],Ro.y+=A*T.front[1],Ro.z+=A*T.front[2]'],
    ['co.x+=T.back[0],co.y+=T.back[1],co.z+=T.back[2]', 'co.x+=A*T.back[0],co.y+=A*T.back[1],co.z+=A*T.back[2]'],
    ['Et&&ft.copy(R).sub(ha).applyQuaternion(zh.copy(gn).invert()).applyAxisAngle(Dh,-$)', 'Et&&ft.lerp(Ro.copy(R).sub(ha).applyQuaternion(zh.copy(gn).invert()).applyAxisAngle(Dh,-$),A)'],
    ['ha.set(T.at[0],y+.04,T.at[1])', 'ha.set(T.at[0],.09,T.at[1]).applyQuaternion(mf)'],
    ['R=I?t.localToWorld(IW.copy(I)):null', 'R=I?t.localToWorld(IW.set(I.x,I.y+y,I.z)):null'],
    ['O[0]=Math.sin(P)+.38*(1-u)', 'BermudaMotion.fitStance(t,o,R,T,e,u,r,v),O[1]=.15+1.9*A+.32*e.press+.69*Math.abs(e.grade),O[0]=Math.sin(P)+.38*(1-u)'],
    ['this.returning=An(0,d,c)*(1-An(f,1,c))','this.returning=An(0,d,c)*(1-An(f+.04,1,c))'],
    ['const u=this.returning;this.air=', 'const u=this.returning;if(c>=0||!u)this.stridePhase=An(d,f,c);this.air='],
    ['Et?Math.min(1,s*20):h', 'Et?Math.max(A,BermudaMotion.damp(32,s)):h'],
    ['const V=An(d,f,c);this.kickOffset.set((.245-.77*V)*r,-.068,.21).sub(v),v.addScaledVector(this.kickOffset,u),c<d&&(v.y+=Math.sin(Math.PI*u)*.075),c>f&&(v.y+=Math.sin(Math.PI*u)*.16)', 'BermudaMotion.pushFoot(v,this.kickOffset,u,c,d,f,r,e.drive)'],
    ['const _=.085*u,T=', 'const T='],
    ['const D=Math.min(1,e.crouch+g*.6*e.tuck),B=l.crouchDrop*(l.stance+(1-l.stance)*D)+_;ha.set((-.13*m+.12*p+.085*u)*r-.034*e.crouch,-B+.5*y,-.065-.112*D+.08*u),t.position.add(ha.applyQuaternion(gn)),t.updateWorldMatrix(!0,!0);const P=(.14+.89*u+.08*x)*r;o.hips&&this.rot(o.hips,Dh,gn,P),k5.set(Math.cos(P),0,-Math.sin(P));',
      'BermudaMotion.skateBody(e,r,u,this.stridePhase,x,w);ha.set(e.along,-e.drop+.5*y,e.across),t.position.add(ha.applyQuaternion(gn)),t.updateWorldMatrix(!0,!0);const P=e.hipYaw;k5.set(Math.cos(P),0,-Math.sin(P)),o.hips&&(this.rot(o.hips,Dh,gn,P),this.rot(o.hips,TW,gn,e.hipRoll),this.rot(o.hips,k5,gn,e.hipBend));'],
    ['const L=.28+.54*e.crouch+.1*u+g*(.3*e.tuck-.08)+.3*A-.5*m+.25*p-.15*b,G=(.39+.1*e.crouch-.24*u-.21*x)*r-.35*e.slide',
      'const L=e.bend,G=e.twist'],
    ['V>0&&this.rot(et[V],Dh,gn,this.twist/(et.length-1))','this.rot(et[V],TW,gn,e.sideBend/et.length),V>0&&this.rot(et[V],Dh,gn,this.twist/(et.length-1))'],
    ['const it=1.3*r-this.twist-P,gt=-this.bend*.7+.12', 'const it=1.37*r-this.twist-P-.32*e.edge-.41*e.wind,gt=-this.bend*.78+.11-.16*e.hipBend'],
    ['.62*An(.5,.71,c)*(1-An(.73,1,c))','.91*An(f+.04,f+.18,c)*(1-An(f+.18,.985,c))'],
    ['o=i*i*(3-2*i),r=o+(e.roll?.075*Math.sin(o*Math.PI):0)','o=BermudaMotion.flipArc(i),r=o+(e.roll?.057*Math.sin(o*Math.PI):0)'],
    ['E=An(0,.22,e.trick)*(1-An(.62,.95,e.trick))','E=An(0,.19,e.trick)*(1-An(.685,.89,e.trick))'],
    ['ml.front-.037*e.crouch+.05*x','ml.front-.037*e.crouch'],
    ['Ro.applyQuaternion(mf),co.applyQuaternion(mf)', 'BermudaMotion.slideFeet(Ro,co,e,r),Ro.applyQuaternion(mf),co.applyQuaternion(mf)'],
    ['Ro.y+=y+E*l.flip.clearance+.066*x,co.y+=y+E*l.flip.clearance*(1-An(.65,.85,e.trick)),Ro.z+=M*l.flip.flick*x,k&&(co.z-=l.flip.scoop*w,co.x-=.055*w),e.flip===6&&(Ro.z+=.19*E,co.z-=.1*E)', 'Ro.y+=y,co.y+=y,e.trick>=0&&BermudaMotion.flickFeet(Ro,co,e,r,x,w,E)'],
    ['ut=V===0?M*x*.42:w*.25','ut=xt?M*x*.47:w*.29'],
    ['+.12*x),xt.z+=Bt*.31*u*r*Math.cos(Math.PI*An(d,f,c))', '+.12*x+.34*(e.lean-e.bankLag)),BermudaMotion.skateHand(xt,e,r,Bt,g,u,this.stridePhase,T?.hand===V)'],
    ['this.cam.yaw+=p*Math.min(1,t*(e.skateSpeed>1?2.4:.6))','this.cam.yaw+=p*BermudaMotion.damp(e.skateSpeed>1?2.45:.61,t)'],
    // Snowboard — curved unloading through edge changes, then pressure build-up.
    ['static channels=["reach","edge"', 'pressure=0;transfer=0;load=0;compact=0;open=0;angleTime=0;angleSpeed=0;lastSpin=0;lastFlip=0;static channels=["load","compact","open","pressure","transfer","reach","edge"'],
    ['this.trail+=(this.edge-this.trail)*g,this.look+=', 'this.trail+=(this.edge-this.trail)*g;const carving=t.air||t.fall||t.rail>=0?0:Math.min(1,t.speed/17)*(1-Math.min(1,Math.abs(this.skid)));this.pressure+=((carving*this.edge*this.edge)-this.pressure)*(o?1:BermudaMotion.damp(9,e));this.transfer+=(carving*Math.min(1,Math.abs(this.edge-this.trail)*2.8)-this.transfer)*r;this.look+='],
    ['.21+.7*t.charge+.29*Math.abs(this.edge)', '.205+.7*t.charge+.17*Math.abs(this.edge)+.195*this.pressure-.078*this.transfer'],
    ['+.08*this.railSway-Lt.pressShift', '+.08*this.railSway+this.stance*(.046*this.transfer-.052*this.pressure-.04*this.rebound)-Lt.pressShift'],
    ['+.04*p-.05*Math.abs(this.skid)', '+.04*p+.044*A*this.pressure-.05*Math.abs(this.skid)'],
    ['.27+.49*u+.17*A+.32*m+.23*this.rebound', '.25+.49*u+.17*A+.26*m+.19*this.rebound+.09*this.pressure+.16*this.load+.12*this.compact-.12*this.open'],
    ['-.08*this.look-.16*this.railSway+.22*this.press', '-.08*this.look-.16*this.railSway+.22*this.press-.09*this.transfer*this.stance+.1*this.rebound*this.stance'],
    ['+.11*this.look+.14*this.wind,Vb[1]=.12+.09*u', '+.11*this.look+.14*this.wind+.11*this.stance*(this.transfer-this.pressure)+.08*L*this.impact,Vb[1]=.12+.09*u'],
    // The leading hand comes down beside the knee in the run-in. Draw the
    // elbows in for rotation, spread for balance, then absorb on one side.
    ['.22*this.land,$=-.52', '.22*this.land+.09*this.transfer-.2*this.load-.31*this.compact+.15*this.open,$=-.52'],
    ['+.16*L*this.railSway+g*2', '+.16*L*this.railSway+g*2+.18*L*p-.12*it*this.pressure-.18*it*this.load-.14*this.compact+.48*this.open-.23*it*this.impact'],
    ['+.19*p+.18*this.rebound-.22*this.skid*it', '+.19*p+.18*this.rebound-.22*this.skid*it+.16*it*this.transfer+.19*it*this.load+.24*this.compact-.12*this.open'],
    ['this.reach||(this.grab=t.grab),t.grab&&t.grab===this.grab?this.reach=Math.min(1,this.reach+e/ve.grabIn):this.reach=Math.max(0,this.reach-e/ve.grabOut)', 'this.reach||(this.grab=t.grab),BermudaMotion.snowStyle(this,t,e,i,o)'],
    ['this.flex+.46*this.tuck+.78*this.impact', 'this.flex+.48*this.tuck+.27*this.compact-.14*this.open+.86*this.impact'],
    ['+.14*this.tuck+.16*w', '+.14*this.tuck+.065*this.compact*(1-w)+.16*w'],
    ['+.18*this.land+.48*this.guard', '+.18*this.land+.13*this.open+.48*this.guard'],

    // Start at most one new street character per frame, nearest first.
    ['this.group.visible=e;for(const l of this.list){const h=l.src;h.prev.x=', 'this.group.visible=e;let nearest=null,limit=ya.range+6;for(const l of this.list){const h=l.src;h.prev.x='],
    ['const d=e&&Math.hypot(h.pos.x-s,h.pos.z-i)<ya.range;d&&this.load(l),l.shown=', 'const distance=e?Math.hypot(h.pos.x-s,h.pos.z-i):Infinity,d=distance<ya.range;if(!l.loading&&!l.loaded&&distance<limit&&Nu(l.id)){nearest=l;limit=distance}l.shown='],
    ['l.avatar.update(h,1,o))}}}const ga=', 'l.avatar.update(h,1,o))}if(nearest)this.load(nearest)}}const ga='],
    ['this.sitW=this.carryW=this.lvSpeed=', 'this.motionYaw=this.motionSpeed=null,this.motionSwitch=this.motionGap=this.motionDuration=0,this.sitW=this.carryW=this.lvSpeed='],
    ['this.x=this.nodes[t][0],this.z=this.nodes[t][1],this.at=this.target=t', 'this.renderX=null,this.x=this.nodes[t][0],this.z=this.nodes[t][1],this.at=this.target=t'],
    ['p&&!B5(t.state)){const k=this.drinkT', 'p&&!B5(this.lastState)){const k=this.drinkT'],
    ['const f=i?this.weight:0,u=Math.sin(_b*', 'const f=this.weight,u=Math.sin(_b*'],
    ['const o=this.clipFor(t.state,t.moving);','if(!t.moving)this.motionSpeed=null;const o=this.clipFor(t.state,t.moving);'],

    ['this.oneShot&&this.oneShot!==n&&this.oneShot.fadeOut(Ec.fade),n.reset(),n.time=e,n.play(),o&&o!==n&&n.crossFadeFrom(o,Ec.fade,!1)', 'BermudaMotion.play(this,n,o,.085,e,false)'],
    ['s.reset(),s.timeScale=1,s.play(),e&&e!==s&&s.crossFadeFrom(e,Ec.fade,!1)', 'BermudaMotion.play(this,s,e,t==="jump"?.09:Ec.fade,0,t!=="jump"),s.timeScale=1'],
    ['this.oneShot||this.selectClip(t),this.applyPoolClips(f,s)', 'this.oneShot||this.selectClip(t,s),BermudaMotion.tick(this,s),this.applyPoolClips(f,s)'],
    ['selectClip(t){const e=t.state,s=Ec.jump', 'selectClip(t,dt){const e=BermudaMotion.state(this,t,dt),s=Ec.jump'],
    ['const o=km(t.speed,i==="run",n.motion.factor)', 'const o=km(BermudaMotion.cadence(this,t.speed,dt),i==="run",n.motion.factor)'],
    ['else this.base.timeScale=i==="drunkWalk"', 'else this.motionSpeed=null,this.base.timeScale=i==="drunkWalk"'],
    ['o.reset().play(),this.current&&o.crossFadeFrom(this.current,.3,!1),this.current=o),zx(this.body)', 'BermudaMotion.play(this,o,this.current,.18,0,t.moving),this.current=o),BermudaMotion.tick(this,s),zx(this.body)'],
    ['km(t.walkSpeed,!1,this.motion.factor)', 'km(BermudaMotion.cadence(this,t.walkSpeed,s),!1,this.motion.factor)'],
    ['d=t.facing+this.yawOffset;this.root.position', 'd=BermudaMotion.heading(this,t.facing,s,r>0||this.sitting||this.skate.on||this.gone||this.armed||this.cueGrip||this.oneShot)+this.yawOffset;this.root.position'],
    ['this.root.rotation.y=t.facing,this.body.position.y=i*.16','this.root.rotation.y=BermudaMotion.heading(this,t.facing,s,i>0),this.body.position.y=i*.16'],
    ['step(t,e,s,i=YW){const n=this.walkSpeed','step(t,e,s,i=YW){BermudaMotion.remember(this);const n=this.walkSpeed'],
    ['render(t){!this.active||!this.present||(this.outside?this.view.update(this.outW,this.street.paths.y,t):this.view.update(this.w,0,t))}', 'render(t,alpha=1){if(this.active&&this.present)BermudaMotion.guest(this.view,this.outside?this.outW:this.w,this.outside?this.street.paths.y:0,t,alpha)}'],
    ['K.bar===this.inside)&&K.render(t)', 'K.bar===this.inside)&&K.render(t,e)'],
    ['const o=Math.min(t,.1),r=this.clock();this.group.visible=e;', 'const o=Math.min(t,.1),r=this.motionClock=(this.motionClock??this.clock())+o;this.group.visible=e;'],
    ['Math.min(.1,(t-this.last)/1e3)', 'Math.max(0,Math.min(.1,(t-this.last)/1e3))'],
    ['e===6&&(this.acc=0)', 'e===6&&(this.acc%=Ae.fixedDt)'],
    ['this.poolW+=(o-this.poolW)*Math.min(1,e*6)', 'this.poolW+=(o-this.poolW)*BermudaMotion.damp(6.32,e)'],
    ['this.cueW+=(s-this.cueW)*Math.min(1,e*6)', 'this.cueW+=(s-this.cueW)*BermudaMotion.damp(6.32,e)'],
    ['this.weaponW+=(n-this.weaponW)*Math.min(1,e*10)', 'this.weaponW+=(n-this.weaponW)*BermudaMotion.damp(10.94,e)'],
    ['Math.min(1,s/nn.proneTime*3)', 'BermudaMotion.damp(3/nn.proneTime,s)'],
    ['this.gone?null:this.rigs.get(this.current)?.model.getObjectByName("Head")','this.gone?null:this.rigs.get(this.current)?.head'],
    ['const e=this.nameTag,s=this.rigs.get(this.current)?.model.getObjectByName("Head")','const e=this.nameTag,s=this.rigs.get(this.current)?.head']
  ];
  for (const [before, after] of changes) {
    const index = source.indexOf(before);
    if (index < 0 || source.indexOf(before, index+1) >= 0) throw new Error('Motion patch mismatch: '+before);
    source = source.replace(before, () => after);
  }
  return 'const BermudaMotion = (' + createMotion.toString() + ')();\n' + source;
}

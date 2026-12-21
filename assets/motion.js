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
  // Pelvis, chest and wrists decelerate at different times on landing.
  // Cache the normal velocity once. A held stick, rebound or second push
  // must not change the strength of the impact already in progress.
  function skateLanding(pose, rider, dt, airborne, flight, grinding, squash) {
    const touch = !airborne && flight > .075;
    if (touch) {
      const normal = rider?.impact > 0 ? rider.impact : 9.81*flight;
      const yaw = rider?.landingYaw || 0;
      pose.hit = Math.max(squash, Math.min(1, .17 + .105*normal));
      pose.hitch = Math.sin(yaw);
      pose.impactAge = 0;
    } else pose.impactAge += dt;
    const age = pose.impactAge;
    const force = (pose.hit || 0)*(grinding ? .38 : 1);
    const stop = .074 + .052*force;
    const ease = .254 + .234*force;
    const settle = 1-An(stop+.011, ease, age);
    const bend = Math.min(1,age/stop);
    const rest = !airborne && force > 0 && age < ease+.21;
    pose.absorb = rest ? force*bend*(2-bend)*settle : 0;
    pose.chestLoad = rest ? force*An(.011,stop+.041,age)*(1-An(stop+.061,ease+.052,age)) : 0;
    pose.correct = rest ? (pose.hitch || 0)*An(0,stop,age)*(1-An(stop,ease+.16,age)) : 0;
    pose.rebound = rest && !grinding ? force*An(stop+.026,ease,age)*(1-An(ease,ease+.21,age)) : 0;
    pose.pressTime = stop;
    pose.settleTime = ease;
    const load = airborne || grinding ? 0 : Math.max(0, Math.min(1, rider?.contactLoad || 0));
    const last = pose.terrainLoad || 0;
    pose.terrainLoad = last + (load-last)*damp(load>last ? 38 : 12,dt);
  }
  // Skeleton exporters disagree on which end of the chain is Spine01.
  // Apply local flex from the pelvis up, independent of bone naming.
  function spineOrder(chain) {
    const first = chain[0];
    for (let bone=first?.parent;bone;bone=bone.parent)
      if (chain.includes(bone)) return chain.slice().reverse();
    return chain;
  }
  function skatePose(pose, dt, speed, grinding = false, balance = 0, impact = 0, brake = 0, rider, charging = false) {
    const active = pose.air && !grinding;
    const vert = rider?.vert;
    const airTime = pose.airTime;
    const lag = pose.poseLag || 0;
    const elapsed = Number.isFinite(rider?.airAge) ? Math.max(0,rider.airAge-lag) : airTime+dt;
    pose.airTime = active ? elapsed : 0;
    // At a lip, stay tangent to the takeoff before levelling the deck.
    // Spot the next bank on descent. Replicated riders only have rise
    // and ground grade, never query the collision world on a render tick.
    const time = pose.airTime;
    const left = rider?.touchTime > 0 ? rider.touchTime+lag : 0;
    const opening = left > 0 && Number.isFinite(left) ? 1-An(.036,.246,left) : An(.47,.95,-pose.rise);
    const flight = An(0,.11,time);
    pose.extend = flight * opening;
    const launch = rider?.launchGrade ?? pose.grade;
    const landing = rider?.touchGrade ?? 0;
    const bank = vert?.pitch ?? (active ?
      launch * (1-An(.035,.255,time)) + landing * pose.extend : rider?.grade ?? pose.grade);
    pose.slope += (bank-pose.slope) * (vert ? 1 : damp(active ? 31 : 48,dt));
    // Project the grade onto both deck axes. At the end of a 180 the
    // opposite truck points downhill, even before the fakie flag changes.
    const yaw = (rider?.facing ?? 0) - (rider?.skateDir ?? 0) + pose.settle + pose.slide*$t.handling.slideYaw;
    const cross = active ? (rider?.touchBank || 0)*pose.extend : rider?.crossGrade || 0;
    pose.wheelSpeed = speed || 0;
    pose.wheelDt = dt;
    pose.truckFront = rider?.truckFront || 0;
    pose.truckRear = rider?.truckRear || 0;
    // The hinge line can sit below the capsule on a bank. Use this same
    // vertical reference for the root, feet, hand targets and deck.
    // A lengthwise grind rests on both hangers. As the deck pivots
    // across a bar transfer support to the lower face of the deck.
    const across = grinding ? Math.abs(Math.sin(pose.settle || rider?.grind?.yaw || 0)) : 0;
    const slide = rider?.grind?.across ? Math.max(across,pose.rail) : across;
    if (active) {
      // Continue smoothly out of a bank or rail. Bring the landing
      // wheels to the predicted contact plane as knees extend.
      pose.wheelLift = (pose.launchLift||0)*(1-An(0,.092,time))
        + (rider?.touchLift||0)*pose.extend;
    } else {
      const railLoad = 1-(1-pose.rail)*Math.exp(-dt*24);
      pose.wheelLift = grinding ? -(.041+.040*An(.145,.925,slide))*An(0,.729,railLoad)
        : rider?.wheelLift || 0;
      pose.launchLift = pose.wheelLift;
    }
    pose.pitch = pose.slope * Math.cos(yaw) - cross * Math.sin(yaw);
    pose.crossSlope = -pose.slope * Math.sin(yaw) - cross * Math.cos(yaw);
    // Keep the rider perpendicular to the deck as a transition turns
    // vertical. The feet are constrained by the board in world space.
    pose.wall = An(.20,1.10,Math.abs(pose.slope));
    pose.ramp = (.18 + .78*pose.wall)*pose.pitch;
    skateStride(pose,rider,dt,Math.abs(speed || 0),active || grinding);
    const rotation = active ? Math.min(1,Math.max(-1,(rider?.spinRate ?? 0)/8.5)) * (1-opening) : 0;
    pose.wind += (rotation-pose.wind) * damp(18,dt);
    // The stamping end leaves last. Reverse the pitch for a nose pop,
    // keeping the same positive vertical clearance at either pivot.
    pose.nollie = !grinding && rider?.nollie === true;
    // Let a cancelled nose preload unwind before changing the stance.
    pose.noseHold = pose.nollie ? 1 : active || airTime>.1 ? 0 : Math.max(0,(pose.noseHold||0)-dt/.125);
    // On a transition the wheels are already travelling up the ramp.
    const street = (1-pose.wall) * (1-An(.08,.51,Math.abs(launch)));
    const pop = An(0,.071,time) * (1-An(.091,.248,time)) * An(.03,.61,pose.rise);
    pose.pop = pop * (1-An(.115,.408,pose.trick)) * (.36+.64*street);
    const height = time*((rider?.popSpeed||0)+(rider?.vel?.y||0))*.5;
    pose.pivot = street * (1-An(.031,.153,time)) *
      Math.min(.202,Math.max(0,height-.32*Math.sin(.67*pose.pop)));
    pose.snap = An(0,.083,time) * (1-An(.104,.232,time));
    // Leg extension, the front-foot drag, and tucking the rear knee have
    // different durations. Spot the landing and unwind through the apex.
    const arc = left > 0 && Number.isFinite(left) ? time / (time+left) : .5*(1-pose.rise);
    pose.float = active ? An(.11,.52,arc)*(1-An(.52,.96,arc)) : 0;
    pose.spot = active ? An(.39,.91,arc) : 0;
    pose.fold = An(.052,.227,time) * (1-pose.extend) * (.78+.22*pose.float);
    pose.catch = An(.64,.83,pose.trick)*(1-An(.83,1,pose.trick));
    pose.flick = An(.037,.211,pose.trick)*(1-An(.54,.795,pose.trick));
    pose.scoop = pose.flip>=3 ? An(.02,.19,pose.trick)*(1-An(.36,.69,pose.trick)) : 0;
    // The shoulders counter the yaw of a shove and unwind before the
    // catch. A straight flip has much less angular momentum around Y.
    const turnSign = Math.sign(pose.spinRad || 0)*(pose.flip<3 ? .28 : 1);
    pose.recoil = turnSign * (An(.09,.29,pose.trick)-1.4*An(.29,.64,pose.trick)
      + .4*An(.66,.93,pose.trick));
    skateLanding(pose,rider,dt,active,airTime,grinding,impact);
    // Keep an anticipatory crouch independent from landing squash, which
    // the legacy render path also feeds into pose.crouch.
    const reloading = charging || pose.nollie;
    const oldSquash = !reloading && pose.impactAge<.42 ?
      Math.max(impact,pose.absorb*(1-An(.18,.42,pose.impactAge))) : 0;
    const lip = An(.095,.49,pose.slope) * An(3,10,speed || 0);
    if (!active) {
      pose.load = grinding ? 0 : Math.max(.56*lip,pose.crouch-Math.max(oldSquash,
        .52*Math.abs(pose.slide),.28*Math.abs(pose.manual)));
      pose.preload = pose.load;
    } else pose.load = (pose.preload || 0)*(1-An(0,.092,time));
    // Separate shoulder preparation and downward leg drive. The pelvis
    // leaves the loading foot before the lead knee and the arms swing.
    pose.coil = pose.load*An(.06,.68,pose.load);
    pose.driveUp = An(0,.097,time)*(1-An(.1,.262,time));
    pose.watchDeck = active ? An(.019,.189,time)*(1-pose.extend) : 0;
    pose.prepareLanding = active ? pose.extend : pose.hit ? 1-An(0,.134,pose.impactAge) : 0;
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
    // During a 180 the feet keep their own orientation on the grip tape.
    // Look over the new shoulder first, then carry the hips into fakie.
    // This also handles a late reversal on a rail or a remote snapshot.
    const reverse = active && left>0 && Math.cos(rider?.spotTurn ?? rider?.airSpin ?? 0)<0;
    const targetSide = side * (reverse ? 2*An(.039,.345,left)-1 : 1);
    pose.lookSide ??= side;
    pose.bodySide ??= side;
    pose.lookSide += (targetSide-pose.lookSide)*damp(23,dt);
    pose.bodySide += (pose.lookSide-pose.bodySide)*damp(15,dt);
    // Keep pushing the deck away with the opposite leg after the hand
    // makes contact. Unwind before release without pulling the wrist off.
    const peak = pose.float;
    const tweak = side * pose.reach * (.48+.57*peak+.082*pose.spot);
    pose.tweakPitch = style ? style.pitch * tweak : 0;
    pose.tweakRoll = style ? style.bank * side * pose.reach * (.63+.51*peak-.18*pose.spot) : 0;
    // Avoid a one-frame jump in deck height on pressing the grab button.
    const tuck = Math.max(.924*pose.fold+.079*pose.catch,.465*pose.flick) + .155*pose.snap;
    pose.visualTuck = active ? tuck + (1-tuck)*pose.reach : 0;
    pose.drive = Math.min(1, Math.abs(speed || 0) / 8);
    // A turn loads the leading leg before the shoulders follow. On release
    // straighten through the turn change; the ankles follow the trucks.
    pose.brake += ((active || grinding ? 0 : Number(brake)) - pose.brake) * damp(15,dt);
    const edge = Math.max(-1,Math.min(1,pose.lean / $t.posture.lean));
    const slip = active || grinding ? 0 : Math.max(-1,Math.min(1,(rider?.slip || 0)*3.2));
    pose.drift += (slip*side-pose.drift)*damp(20,dt);
    const turn = edge - pose.edge;
    pose.transfer += (Math.min(1,1.6*Math.abs(turn))-pose.transfer)*damp(14,dt);
    pose.lateral += ((active || grinding ? 0 : rider?.pumpLoad || 0) - pose.lateral)*damp(30,dt);
    pose.release += ((active || grinding ? 0 : rider?.pumpDrive || 0) - pose.release)*damp(27,dt);
    pose.slideYaw = pose.slide*$t.handling.slideYaw;
    pose.railYaw = pose.settle * pose.rail;
    pose.edge += turn * damp(active ? 20 : 13,dt);
    pose.tilt = .68*pose.lean + .096*pose.edge - .047*pose.drift + .066*turn
      + .105*pose.rail*pose.counter*side + .64*pose.crossSlope*pose.wall*side;
    pose.bankLag = (pose.bankLag || 0) + (pose.lean - (pose.bankLag || 0)) * damp(8, dt);
    const carve = Math.abs(pose.edge);
    const riding = !active && !grinding && pose.push < 0 && Math.abs(pose.manual)<.04;
    pose.distance += dt * Math.min(20, Math.abs(speed || 0));
    // Push into the front truck, then let the legs take the rebound. Keep
    // a small amount of flex when rolling straight without kicking.
    // A held stick is a stable crouch. Fade only the idle motion, leaving
    // the real steering, suspension and ground response active.
    pose.hold = !active && !grinding && (charging || pose.nollie);
    const brace = pose.hold ? An(.02,.51,pose.load) : 0;
    pose.brace = Math.max(brace,(pose.brace||0)-dt/.14);
    pose.idle = (1-pose.air)*(1-pose.brace);
    const pump = .5 + .5*Math.sin(.82 * pose.distance)*(1-pose.brace);
    pose.sway = Math.sin(.435*pose.distance)*(1-pose.brace);
    const coast = riding ? pose.drive * (.42 + .37*An(4,13,speed || 0) + .21*pump) : 0;
    pose.coast += (coast - pose.coast) * damp(riding ? 7 : 20,dt);
    pose.press = Math.min(1,carve*.79 + .55*pose.brake + .31*Math.abs(pose.slide));
    pose.pulse = pose.lateral - .87*pose.release;
  }
  function skateBody(pose, sign, push, trick, scoop) {
    // All distances in metres from the deck centre. Positive along goes
    // towards the nose. Use a single pose object for every skinned model.
    const front = Math.max(0, -pose.manual), back = Math.max(0,pose.manual);
    const grab = pose.reach, slide = Math.abs(pose.slide), style = grips[pose.gripId];
    const crouch = Math.max(pose.load,pose.crouch * (1-An(0,.098,pose.airTime)) *
      (pose.impactAge < .38 && !pose.air ? An(.32,.38,pose.impactAge) : 1));
    const fold = pose.fold * (1-grab);
    const low = Math.min(1,Math.max(crouch,pose.absorb) + .64*fold + .47*grab
      + .052*pose.extend + .11*pose.flick);
    const free = 1 - low;
    const turn = pose.edge, steer = Math.abs(turn);
    const brake = pose.brake;
    const glide = pose.coast * free;
    const load = pose.load;
    const pump = pose.press * free;
    const kick = push * pose.step.weight;
    const mongo = pose.step.mongo ? push : 0;
    const noseLoad = pose.noseHold*load;
    const noseSnap = pose.nollie ? pose.snap : 0;
    // Set the heel behind the centre of mass before toe-off. If a
    // charge cancels the stroke, fade the hinge with the leg blend.
    const drive = push * pose.step.hinge;
    const sweep = push * pose.step.swing;
    const pulse = pose.pulse*free;
    const carve = steer*free;
    const balance = pose.counter;
    const manual = front + back;
    const check = (1-pose.rail) * balance;
    const relief = pose.transfer*free;
    const sway = glide*pose.sway;
    const extend = pose.extend;
    // Ride high enough to keep extension in reserve for the next kick.
    // Let the pelvis travel down only as the legs accept actual load.
    pose.drop = .069 + .244*low
      + .096*push + .084*kick + .056*drive + .078*glide + .054*pump + .024*slide
      + .075*pulse + .011*sway - .032*relief + .061*pose.rail + .038*manual
      + .086*load + .165*pose.absorb - .037*pose.rebound
      + .119*fold + .091*grab - .047*pose.snap
      + .038*pose.catch + .064*Math.abs(pose.slope)*free;
    pose.drop = Math.max(.054,Math.min(.49,pose.drop));
    // The wheel contact follows a ballistic arc. Keep the pelvis on a
    // separate, much smaller arc so lifting the board during a flick
    // cannot launch the whole rider a second time.
    pose.hipLift = Fk(pose)*.5;
    if (pose.air) {
      const uncoil = An(.002,.137,pose.airTime);
      const lift = .164 + .061*pose.fold + .012*pose.catch + .037*pose.extend
        - .018*pose.snap - .011*pose.flick;
      const travel = (pose.launchDrop ?? .323)*(1-uncoil) + lift*uncoil + .025*pose.pop;
      pose.drop += (travel-pose.drop)*(1-grab);
      pose.hipLift *= grab;
    } else if (pose.impactAge<pose.settleTime && pose.rail<.04) {
      // The legs take the first shock. Push the hips through the ankles
      // before releasing the upper body, without springing up upright.
      const support = An(pose.pressTime,pose.settleTime,pose.impactAge);
      const ready = .201 + .32*pose.absorb;
      const effort = Math.min(.49,Math.max(ready,.15+.259*pose.load));
      const ride = Math.max(.108,pose.drop - .165*pose.absorb + .037*pose.rebound);
      pose.drop = effort + (ride-effort)*support;
    }
    pose.drop = Math.min(.495,pose.drop+.112*pose.terrainLoad);
    pose.hipLift += pose.wheelLift*.5;
    if (!pose.air) pose.launchDrop = pose.drop;
    pose.along = (-.177*back + .15*front + .117*push + .034*sweep - .047*drive
      + .019*glide + .013*sway + .023*carve - .11*brake - .053*slide + .061*pulse
      - .017*load + .046*pose.absorb - .068*check
      + .019*pose.snap + .027*extend + .04*fold - .046*pose.pitch*(1-pose.wall))*sign
      - .034*crouch + grab*(style?.shift ?? 0);
    pose.across = -.052 - .17*low + .064*push - .032*glide - .033*fold
      - .096*grab
      - .036*turn + .078*(pose.bankLag-pose.lean) + .073*pose.rail*balance*sign
      - .037*load - .039*pulse + .039*pose.drift;
    pose.hipYaw = (.22 + .816*push + .059*sweep + .073*glide + .08*trick + .095*scoop
      - .068*fold + .064*pose.rail - .08*load - .072*pose.absorb)*sign
      + .073*pose.recoil - .158*pose.slide - .112*turn - .103*pose.railYaw + .108*pose.drift;
    pose.hipRoll = -sign*(.005*pose.drive + .042*glide + .041*pump + .044*push + .026*kick
      + .04*pulse - .023*relief + .068*check
      + .084*load + .057*pose.rail + .066*fold + .089*pose.absorb
      + .086*pose.snap - .223*brake - .1*slide) + .18*pose.pitch*sign*(1-pose.wall)
      + .11*pose.tweakPitch*sign;
    pose.hipBend = .236*load + .073*glide + .08*pose.rail
      + .143*pose.absorb + .09*grab + .119*push + .136*drive + .055*pump + .036*pulse + .19*Math.max(0,-turn)*free;
    pose.sideBend = grab*(style?.bend ?? 0)*(.74+.24*pose.float) - sign*(.061*pose.absorb + .052*fold - .076*pose.snap
      + .104*kick + .068*pulse - .116*check) + .104*pose.rail*balance;
    pose.bend = .139 + .058*pose.drive + .44*crouch + .131*load
      + .131*glide + .252*push + .063*kick + .052*drive + .43*fold - .042*extend + .322*pose.absorb
      - .13*pose.rebound - .04*pose.rail - .17*pose.snap + .11*pose.catch
      + (.515+.108*pose.float)*grab - .36*back + .26*front - .205*slide + .124*pump - .137*brake
      + .142*pulse - .09*relief - .07*check - .107*pose.wall;
    pose.twist = (.419 + .074*crouch + .064*glide - .227*push
      - .14*sweep + .046*sway - .239*trick + .104*pose.pop
      + .097*extend - .11*pose.rail - .176*load)*sign
      - .566*pose.slide - .255*turn - .328*pose.bankLag - .21*balance
      + .277*pose.drift - .48*pose.railYaw - .247*pose.recoil
      + grab*(style?.twist ?? 0) + grab*sign*(.11-.23*pose.spot) - .47*pose.wind*(1-grab);
    const terrain = pose.terrainLoad;
    const brace = pose.chestLoad;
    const arc = pose.watchDeck * (1-grab);
    // Hinge over the deck in preparation and bring the pelvis above
    // the leading bolts during impact. Forearms counter the torso twist.
    const pressure = pose.coil;
    const ready = pose.prepareLanding * (1-grab);
    const stride = push*(.56+.44*pose.step.weight);
    // Keep the trunk above the support leg through toe-off. A held
    // stroke carries momentum while the free shoe passes the support.
    pose.hipBend += .046*glide*(1-steer) + .061*ready;
    pose.hipRoll -= sign*(.104*glide*(1-steer) + .158*stride + .075*ready);
    pose.along += sign*(.018*glide*(1-steer) - .029*stride + .038*ready);
    pose.bend += .16*stride + .11*ready;
    pose.drop = Math.min(.49,pose.drop+.017*glide*(1-steer)+.019*stride);
    pose.twist += sign*.091*stride;
    pose.along += sign*(.057*brace + .046*pose.driveUp - .024*pressure
      + .033*terrain - .042*pose.rebound - .029*arc);
    pose.across += .046*pressure + .042*arc + .083*pose.correct - .037*terrain;
    pose.hipBend += .165*pressure + .117*arc + .122*brace + .091*terrain;
    pose.hipRoll -= sign*(.169*pressure + .132*brace + .068*arc + .074*terrain)
      + .099*pose.correct;
    pose.sideBend += sign*(.084*pose.driveUp - .076*pressure - .114*brace)
      - .14*pose.correct;
    pose.hipYaw += sign*(.097*pressure + .097*arc - .104*pose.snap)
      + .153*pose.correct;
    pose.bend += .164*pressure + .183*arc + .212*brace - .091*pose.driveUp
      + .141*terrain + .099*glide;
    pose.twist += sign*(.185*pressure + .188*pose.driveUp + .161*brace
      + .064*glide - .109*arc) - .395*pose.correct;
    if (pose.step.foot) {
      // When the leading leg pushes, balance over the rear truck.
      // Square the hips to keep the knee inside the free foot's lane.
      pose.along -= sign*.224*mongo;
      pose.across += (pose.step.mongo ? -.138 : .01)*push;
      pose.hipYaw += sign*(.144*push+.168*mongo);
      pose.twist -= sign*(.112*push+.105*mongo);
      if (mongo) pose.twist += sign*.28*sweep;
    }
    if (pose.noseHold) {
      // Carry weight onto the front truck before the pop, then let
      // the rear knee rise while the shoulders return over the bolts.
      pose.along += sign*(.155*noseLoad+.061*noseSnap);
      pose.hipRoll -= sign*(.104*noseLoad-.155*noseSnap);
      pose.sideBend -= sign*(.084*noseLoad+.102*noseSnap);
      pose.twist -= sign*(.154*noseLoad+.183*pose.pop);
    }
  }
  // Pose sampling and the board use the same subframe. The physics clock
  // advances at 60 Hz even on a 144 Hz display.
  function pushPhase(pose, rider, alpha=1) {
    pose.poseLag = (1-alpha)*Ae.fixedDt;
    if (rider.pushT <= 0) return -1;
    pose.sampleX = rider.prev.x + (rider.pos.x-rider.prev.x)*alpha;
    pose.sampleZ = rider.prev.z + (rider.pos.z-rider.prev.z)*alpha;
    return Math.max(0, 1-(rider.pushT+pose.poseLag)/(rider.pushDuration || $t.pushTime));
  }
  function skateStride(pose, rider, dt, speed, active) {
    const s = pose.step ??= {phase:-1, mix:0, heel:0, swing:0, weight:0, lift:0, hinge:0};
    let phase = active ? -1 : pose.push;
    const side = pose.fakie ? -1 : 1;
    const plant = rider?.pushPlant ?? $t.push.plant, release = rider?.pushRelease ?? .64;
    const duration = rider?.pushDuration || $t.pushTime;
    const foot = rider?.pushFoot===1 || rider?.pushFoot===-1 ? rider.pushFoot : 0;
    // A very late change can arrive while a held stroke is already
    // cycling back. Complete that recovery before moving the other leg.
    const handoff = phase>=0 && foot && s.foot && foot!==s.foot &&
      s.mix>.025 && (s.phase<0 || phase<s.phase);
    if (handoff && phase<plant*.46) {
      s.delay = plant*.46;
      phase = -1;
    }
    pose.planted = phase >= plant && phase <= release;
    if (phase < 0) {
      // A brake or ollie can cut a stroke short at any point. Lift the
      // shoe over the deck edge from its last position, including heel roll.
      if (s.next && rider?.repush && !active && !handoff && s.phase > .7) {
        s.phase = 1;
        return;
      }
      if (s.phase >= 0) {
        s.blend = s.mix;
        s.high = s.lift;
        s.time = 0;
      }
      s.phase = -1;
      if (s.mix > 0) {
        s.time += dt;
        const reset = An(0,handoff ? duration*s.delay : active ? .084 : .142,s.time);
        s.mix = s.blend*(1-reset);
        s.lift = s.high*(1-reset) + s.blend*.101*Math.sin(Math.PI*reset);
      }
      return;
    }
    const startSpeed = rider?.pushStartSpeed ?? speed;
    const impulse = rider?.kick || 0;
    const window = duration * (release-plant);
    if (s.phase < 0 || phase < s.phase) {
      // The input is anatomical, independent of which truck leads.
      // Latch for the entire stroke so a queued tap cannot swap shoes.
      const changed = s.foot!==foot;
      s.start = changed ? Math.min(plant*.46,s.delay||0) : 0;
      s.delay = 0;
      s.foot = foot;
      s.mongo = s.foot*side < 0;
      s.join = changed ? 0 : s.mix;
      s.startX = s.x || 0;
      s.startY = s.y || 0;
      s.startZ = s.z || 0;
      s.startHeel = s.heel;
      s.startSwing = s.swing;
      s.startWeight = s.weight;
      s.startLift = changed ? 0 : s.lift;
      s.anchor = s.next = s.decided = false;
    }
    // The local Z axis points to the other side of the road in fakie.
    const lane = s.mongo ? -1 : 1;
    const stride = .254 + .044*An(2,9,startSpeed) - (s.mongo ? .096 : 0);
    s.phase = phase;
    s.hinge = An(plant-.083,release+.02,phase) * (1-An(release+.18,.99,phase));
    const before = Math.max(0,Math.min(1,(phase-s.start)/(plant-s.start)));
    const contact = Math.min(1,Math.max(0,(phase-plant)/(release-plant)));
    const after = Math.max(0,(phase-release)/(1-release));
    if (after > 0 && !s.decided) {
      // Same-foot repeats retain the support stance. A queued switch
      // brings the shoe back to the tape before the next stroke.
      s.next = !!rider?.repush;
      s.decided = true;
    } else if (after === 0) s.decided = false;
    else if (s.foot && !rider?.repush && after<.37) s.next=false;
    const reach = An(0,1,before);
    const travel = window * (startSpeed*contact + impulse*contact**3*(1-.5*contact));
    let x = stride - Math.min(.81,travel);
    let z = .233;
    // Use the integrated impulse up to the first visible plant frame. Pin
    // the foot to that world point during contact, even while steering.
    if (pose.planted && rider && Number.isFinite(pose.sampleX)) {
      const yaw = rider.facing + pose.settle + pose.slide*$t.handling.slideYaw;
      const sn = Math.sin(yaw), cs = Math.cos(yaw);
      if (!s.anchor) {
        s.anchorX = pose.sampleX + x*sn - side*lane*z*cs;
        s.anchorZ = pose.sampleZ + x*cs + side*lane*z*sn;
        s.anchor = true;
      }
      const dx = s.anchorX - pose.sampleX, dz = s.anchorZ - pose.sampleZ;
      s.errorX = Math.max(s.mongo ? -.68 : -.55,dx*sn+dz*cs)-x;
      s.errorZ = Math.max(.19,Math.min(.34,side*lane*(dz*sn-dx*cs)))-z;
    }
    // Let the difference between the simulated travel and the ideal
    // stroke fade out through toe-off. A direct switch skids at high FPS.
    if (s.anchor) {
      const locked = 1-An(0,.53,after);
      x += locked*s.errorX;
      z += locked*s.errorZ;
    }
    const ground = x * Math.tan(pose.pitch) - z * side * lane * Math.tan(pose.crossSlope);
    // Reach just ahead of the support foot. Both ends of the contact
    // curve have matching speed, with a higher heel on the follow-through.
    const tuck = An(.37,1,after);
    const recover = s.next ? 0 : An(.51,1,after);
    const arch = Math.sin(Math.PI*after);
    const strideSpeed = Math.min(1,(startSpeed+impulse)/11);
    const pace = (startSpeed+impulse)*duration*(1-release);
    const extension = .143*damp(pace/.143,after)*(1-An(.38,.93,after));
    const shift = (1-reach)*s.join;
    s.mix = (s.join + (1-s.join)*An(0,.84,before))*(1-recover);
    s.x = x + duration*(plant-s.start)*startSpeed*before**2*(1-before) - extension
      + (s.next ? (-.112-x)*tuck : 0);
    // The front foot has further to travel on the way back. Bring the
    // knee through while the heel is raised and still outside the deck.
    if (s.mongo && !s.next) s.x += (.195-s.x)*An(.158,.909,after);
    s.z = lane*(z + .064*Math.sin(Math.PI*before) + .061*arch);
    s.y = ground - $t.deckY + (.313+.064*strideSpeed)*An(0,.508,after) - .135*tuck;
    s.heel = (1.02+.18*strideSpeed)*An(0,.40,after)*(1-An(.43,.92,after));
    s.lift = .137*Math.sin(Math.PI*before)*(1-s.join) + s.startLift*(1-reach);
    if (shift) {
      s.x += (s.startX-x)*shift;
      s.y += (s.startY-s.y)*shift;
      s.z += (s.startZ-lane*z)*shift;
      s.heel += (s.startHeel-s.heel)*shift;
    }
    // Shoulder swing leads the foot change. The planted leg stays flexed
    // while the pushing leg straightens and the heel rises.
    s.weight = An(.04,plant+.05,phase)*(1-An(release-.095,release+.18,phase));
    s.weight += shift*(s.startWeight-s.weight);
    s.swing = (1-2*An(plant-.088,release+.045,phase))*(1-An(.70,1,phase))
      + shift*(s.startSwing-1);
  }
  function pushFoot(foot, pose, side) {
    const s = pose.step;
    if (!s.mix) return;
    foot.lerp(ha.set(s.x*side,s.y,s.z),s.mix);
    foot.y += s.lift;
  }
  // Constant angular velocity between the flick and the catch, with a
  // short acceleration and a longer deceleration while the shoes return.
  function flipArc(t) {
    const start = .14, stop = .24, rate = 1 / (1 - .5*(start+stop));
    if (t < start) return .5 * rate * t * t / start;
    if (t > 1-stop) return 1 - .5 * rate * (1-t) ** 2 / stop;
    return rate * (t - .5*start);
  }
  // Free-foot paths are in the unflipped riding frame. The shoe that
  // initiates the rotation leaves first. The other spots the grip tape
  // and catches the returning deck before the second shoe comes down.
  function flickFeet(left, right, pose, side) {
    const front = side > 0 ? left : right, back = side > 0 ? right : left;
    const t = pose.trick, type = pose.flip;
    const kick = type === 1 || type === 4 ? 1 : type === 2 || type === 5 ? -1 : 0;
    const shove = type === 3, wrap = type === 6;
    const roll = An(.051,.221,t) * (1-An(.29,.64,t));
    const scoop = pose.scoop;
    const twist = Math.sign(pose.spinRad || 1) * side;
    const lead = An(.028,.202,t) * (1-An(.63,shove ? (pose.nollie ? .82 : .795) : .84,t));
    const trail = An(.037,.215,t) * (1-An(.637,shove ? .84 : wrap ? .809 : .797,t));
    if (wrap) {
      // The rear shoe follows the inside edge. Keep its heel clear on
      // both vertical passes as the tail wraps over the top of the foot.
      const orbit = An(.144,.453,t) * (1-An(.47,.785,t));
      front.x += side*(.078*roll + .031*lead);
      front.y += .199*lead;
      front.z += .219*lead;
      back.x += side*(.114*orbit - .073*scoop);
      back.y += .184*trail - .038*orbit + .079*An(.455,.615,t)*(1-An(.645,.808,t));
      back.z += .256*An(.091,.287,t)*(1-An(.67,.791,t));
    } else {
      // During a flip pull the second shoe over the rear truck first.
      // Let the flicking foot drop onto the front bolts after the catch.
      const level = (pose.catch||0)*lead;
      front.x += side*((shove ? .023 : .144)*roll + .042*lead - .052*level);
      front.y += (shove ? .117 : .181)*lead + .034*roll + .019*level;
      front.z += kick*.187*roll - .048*twist*scoop;
      back.x -= side*(.073*scoop - .047*trail - .022*(pose.catch||0)*trail);
      back.y += (shove ? .119 : .149)*trail + .037*scoop;
      back.z += .153*twist*scoop - .045*trail;
    }
  }
  function slideFeet(left,right,pose,side) {
    const front = side > 0 ? left : right, back = side > 0 ? right : left;
    if (pose.noseHold) {
      // Set up on the nose and behind centre. The rear instep now
      // drags towards the tail, levelling the deck under the rider.
      const stamp = Math.min(1,pose.load+.97*pose.pop);
      front.x += (.318*side-front.x)*stamp*pose.noseHold;
      back.x += (-.129*side-back.x)*pose.load*pose.noseHold;
      back.x += (-.314*side-back.x)*pose.pop - side*.034*pose.fold;
      front.x -= side*.066*pose.load*(1-pose.noseHold);
      back.x -= side*.052*pose.load*(1-pose.noseHold);
      return;
    }
    front.x += side * (.103*pose.pop - .066*pose.load + .029*pose.fold);
    back.x -= side * (.052*pose.load + .031*pose.pop);
  }
  function skateKnee(pole, pose, yaw, leg, side) {
    const lead = side*leg*(pose.nollie ? -1 : 1);
    const pull = lead>0 ? pose.snap : pose.fold;
    const air = (1-pose.reach)*(.46*pose.flick+.31*pull+.31*pose.fold);
    // Knees track the turned-out front boot and the almost square rear
    // boot. Keep the rear knee tucked under the ribs through the catch.
    const tuck = Math.min(1,air+.4*pose.load+.35*pose.absorb);
    const flare = .219-.204*tuck + .048*pose.terrainLoad;
    const planted = pose.step.mix;
    const aim = (.254+.11*pose.coil-.077*pose.absorb+.145*pose.driveUp)*pose.bodySide
      + leg*flare - .074*pose.edge + .093*pose.correct;
    pole[0] = aim + (Math.sin(yaw)-aim)*planted;
    pole[1] = .15 + 1.9*pose.reach + .32*pose.press + .69*Math.abs(pose.grade) + .33*air;
  }
  // Solve the gaze in deck coordinates. Relative head angles alone would
  // carry the full chest roll into the face when the shoulders turn.
  function skateGaze(rig, pose, basis, dt) {
    const {head, neck} = rig.bones;
    if (!head?.parent || !rig.headRest) return;
    const boardCheck = Math.max(.82*pose.load,pose.fold,.92*pose.flick,.28*pose.chestLoad);
    const yaw = (1.45-.37*boardCheck)*pose.lookSide - .268*pose.edge - .36*pose.wind
      - .78*pose.railYaw - .69*pose.slideYaw + .19*pose.drift;
    const spot = .116 + .095*pose.drive + .292*pose.load + .152*pose.absorb
      + .346*pose.fold + .21*pose.flick + .112*pose.reach + .095*pose.spot;
    if (!rig.handInit || rig.focus == null) {
      rig.focus = spot;
      rig.gazeYaw = yaw;
    }
    rig.focus += (spot-rig.focus)*damp(18,dt);
    rig.gazeYaw += (yaw-rig.gazeYaw)*damp(23,dt);
    const target = rig.gaze.copy(basis)
      .multiply(gf.setFromAxisAngle(f1,-.72*pose.tilt*(1-pose.wall)))
      .multiply(gf.setFromAxisAngle(Dh,rig.gazeYaw))
      .multiply(gf.setFromAxisAngle(f1,rig.focus))
      .multiply(rig.headRest);
    const delta = target.multiply(head.getWorldQuaternion(zh).invert());
    // Bound cervical twist on a stall, split it across the neck and head.
    const limit = Math.min(1,1.56/Math.max(.001,delta.angleTo(rig.zero)));
    if (neck?.parent) {
      neck.parent.getWorldQuaternion(zh);
      neck.quaternion.premultiply(gf.identity().slerp(delta,.42*limit)
        .multiply(zh).premultiply(zh.invert()));
      neck.updateWorldMatrix(false,true);
    }
    head.parent.getWorldQuaternion(zh);
    head.quaternion.premultiply(gf.identity().slerp(delta,(neck?.parent ? .58 : 1)*limit)
      .multiply(zh).premultiply(zh.invert()));
    head.updateWorldMatrix(false,true);
  }
  function skateHand(hand, pose, side, sign, airborne, push, grabbing) {
    const lead = side * sign;
    const sweep = push * pose.step.swing * (pose.step.mongo ? -1 : 1);
    const correction = pose.counter;
    const impulse = pose.release + .62*pose.transfer;
    const handoff = pose.sway * pose.coast * (1-pose.crouch) * (1-pose.reach);
    const weight = Math.abs(pose.edge);
    const free = (1-pose.crouch) * (1-pose.reach);
    const rider = pose.coast * free;
    const curve = pose.press * free;
    const slide = Math.abs(pose.slide);
    // Opposite arm and pushing leg travel together. Let the trailing
    // hand swing behind the back on takeoff instead of meeting the knee.
    hand.x += sign * ((.181-.044*lead)*rider + .383*curve + .295*slide
      + (.33 - .22*lead)*pose.load + (.23-.08*lead)*pose.absorb
      + .084*push + .105*pose.snap + .185*impulse
      + .071*handoff - .122*correction*lead);
    hand.y += (.17-.04*lead)*rider + (.34+.05*lead)*curve
      - .46*sign*pose.edge + .16*slide + .16*pose.brake
      + .143*impulse - .104*lead*handoff - .059*pose.lateral
      + (.10-.19*lead)*pose.load + .13*pose.snap;
    hand.z += (.289*lead-.112)*rider + .251*lead*weight - .215*slide
      + .302*lead*pose.load + .681*lead*sweep + .107*lead*handoff
      + .312*sign*pose.drift - .305*lead*correction;
    // A diagonal line through the shoulders counters the front knee lift.
    const wings = airborne * (1 - pose.reach) * (1-.7*pose.extend);
    hand.x += sign * ((.34-.072*lead)*wings + .658*pose.rail + .105*pose.rebound);
    hand.y += wings * (.14 - .49*lead + .46*pose.snap + .21*pose.flick)
      + pose.rail * (.725 - .126*lead) - sign * pose.counter * .56
      + .22 * pose.rebound - .195 * pose.absorb * lead + .243 * lead * sweep + .128*lead*pose.railYaw;
    hand.z -= .14 * wings + .21 * pose.rail + .38*lead*pose.absorb - .37*sign*pose.wind;
    // Shoulders swing against the pushing leg, but the elbows stay
    // soft. Keep the relaxed arm inside its reach sphere at cruising
    // speed. An overextended target forces a perfectly rigid elbow.
    const loose = (1-pose.rail) * (1-Math.min(1,Math.abs(pose.manual)+slide))
      * (1-Math.min(1,pose.load+pose.absorb+airborne+pose.reach));
    if (loose) {
      const along = .184 + .045*lead + .151*pose.drive + .218*curve
        + .074*sign*handoff + .047*push;
      const forward = .126 + .093*lead*rider - .05*lead*curve
        + .78*lead*sweep + .091*handoff - .084*push;
      const drop = -.912 + .04*pose.drive + .14*curve
        - .238*sign*pose.edge + .246*lead*sweep + .166*push + .081*lead*handoff;
      ha.set(sign*along,drop,forward).setLength(.932-.038*curve-.053*push-.009*lead);
      hand.lerp(ha,loose);
    }
    // Throw the leading arm up with the front knee, reverse the sweep
    // through the apex and open both arms for the catch. Spins pull the
    // elbows closer to the ribs. The free arm counters a grab separately.
    if (push) {
      // The arm opposite the pushing foot reaches ahead as the free
      // shoe plants. Relax the elbow before the shoulder changes sides.
      const drive = pose.step.hinge;
      const forward = lead*sweep;
      const reach = .26+.345*Math.abs(sweep);
      const handY = -.693+.174*drive+.146*forward;
      hand.lerp(ha.set(sign*reach,handY,.046+1.02*forward),.71*push);
    }
    if (pose.coil) {
      // Both hands drop near knee height, with the rear one trailing
      // behind the hip. Elbows remain relaxed until the board snaps.
      const lift = pose.nollie ? -.4*lead : lead;
      hand.lerp(ha.set(sign*(.397-.106*lift),-.623-.115*lift,.108+.332*lift),pose.coil);
    }
    const cast = An(.018,.138,pose.airTime)*(1-pose.reach);
    if (cast) {
      const peak = pose.float, spot = pose.spot;
      const lift = pose.nollie ? -lead : lead;
      const turn = pose.wind;
      const style = pose.flip===6 ? -.26 : pose.flip===2 || pose.flip===5 ? -.12 : .12;
      const castUp = pose.driveUp;
      const span = .827 - .178*spot + .028*castUp - .226*Math.abs(turn)
        - .133*lift*peak;
      const level = -.135 + .133*peak + .07*pose.catch - .394*spot
        + lift*(.535*castUp-.29*peak+style*pose.flick) + .207*lead*spot - .271*sign*turn;
      const sweep = .053 + lift*(.285*castUp-.322*peak)+.182*lead*spot
        + .287*sign*turn - .173*lead*pose.scoop + .234*sign*pose.recoil;
      hand.lerp(ha.set(sign*span,level,sweep),cast);
    }
    if (pose.chestLoad || pose.correct) {
      const check = pose.correct;
      const low = pose.chestLoad;
      hand.lerp(ha.set(sign*(.604-.217*lead),-.472-.284*lead,.13+.448*lead),low);
      hand.x -= .213*check;
      hand.y -= sign*.532*check;
      hand.z += sign*.265*check;
    }
    // Keep a little elbow flex even when counterbalancing a pop. The
    // reaching hand is solved against the actual grip after this pass.
    if (!grabbing && hand.lengthSq() > .949) hand.setLength(.974);
    const style = grips[pose.gripId];
    if (pose.reach && style && !grabbing) {
      const span = .86+.16*pose.float-.12*pose.spot;
      hand.x += (style.arm[0]*span-hand.x)*pose.reach;
      hand.y += (style.arm[1]+.09*pose.float-.59*pose.spot-hand.y)*pose.reach;
      hand.z += (style.arm[2]+sign*(.18-.43*pose.float)+.27*pose.spot-hand.z)*pose.reach;
    }
  }
  // Match a scanned hand to the edge of the deck once when the rig is
  // loaded. Project the inside of the palm onto the grip tape and both
  // rounded tips with the fingers pointing slightly under the board.
  function measurePalm(vertices, axis, palm, centre, scale) {
    const height = Math.min(.126,Math.max(.061,.66*centre.length()/scale));
    const cross = new S().crossVectors(axis,palm);
    const unit = 1/(scale*Math.hypot(1,.34));
    let edge = 0, nose = 0, tail = 0;
    for (const point of vertices) {
      const along = point.dot(axis), normal = point.dot(palm);
      const down = (along-.34*normal)*unit;
      if (down<height-.004 || down>height+.014) continue;
      const inset = (normal+.34*along)*unit;
      const across = point.dot(cross)/scale;
      edge = Math.max(edge,.104+inset);
      nose = Math.max(nose,.294+Math.sqrt(Math.max(0,.105**2-(.02-across)**2))+inset);
      tail = Math.max(tail,.294+Math.sqrt(Math.max(0,.105**2-(.02+across)**2))+inset);
    }
    return {edge,nose,tail,height};
  }
  function gripPoint(target, grip, left, right) {
    const [x,z] = grip.at;
    const hand = (grip.hand ? right : left)?.skate;
    if (hand && hand.edge && hand.nose && hand.tail) {
      if (Math.abs(x)>.3)
        return target.set(x>0 ? hand.nose : -hand.tail,hand.height+.033,z);
      return target.set(x,hand.height+.007,Math.sign(z)*hand.edge);
    }
    return target.set(x,.09,z);
  }
  function gripHand(wrist, grip, data, weight) {
    if (!data?.skate || !wrist.parent) return;
    const [x,z] = grip.at;
    const lead = Math.abs(x)>.3 ? Math.sign(x) : 0;
    const edge = lead ? 0 : Math.sign(z);
    ha.set(-.34*lead,-1,-.34*edge).normalize();
    d1.set(-lead,.34,-edge).normalize();
    ol(data.bone,data.palm,ha,d1,gf);
    wrist.parent.getWorldQuaternion(zh).invert().multiply(_5).multiply(gf);
    wrist.quaternion.slerp(zh,weight);
    wrist.updateWorldMatrix(false,true);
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
  function fitStance(root, bones, target, grip, pose, pushing) {
    if (target && bones.arms[grip.hand]) fitContact(root,bones.arms[grip.hand],target,pose.reach);
    if (!pose.flick && (pushing || pose.pop || pose.reach || Math.abs(pose.slope) > .06 ||
        Math.abs(pose.manual)>.01 || Math.abs(pose.tilt)>.08 || pose.release > .1)) {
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
  return { spineOrder, skateGaze, skatePose, skateBody, pushFoot, pushPhase, flipArc, flickFeet, slideFeet, skateKnee, skateHand, measurePalm, gripPoint, gripHand, fitStance, snowStyle, play, tick, state, cadence, heading, remember, guest, damp };
}

export function improveMotion(source) {
  const changes = [
    // Skateboard — time the foot release, catch and arm recovery to the deck.
    // Keep both the deck and the boot targets tilted into the turn.
    ['t.settle,-Dk(t),"YXZ"', 't.settle,Dk(t),"YXZ"'],
    ['ml.axle*Math.abs(Math.sin(zk(a)))','ml.axle*Math.abs(Math.sin(zk(a)))+(a.wheelLift||0)'],
    ['h={hips:i("Hips"),spine:l,neck:', 'h={hips:i("Hips"),spine:l,skateSpine:BermudaMotion.spineOrder(l),neck:'],
    ['et=o.spine;for(let V=0;V<et.length;V++)this.rot(et[V],k5', 'et=o.skateSpine;for(let V=0;V<et.length;V++)this.rot(et[V],k5'],
    ['n&&(t.rotation.x+=e.lean)', 'n&&t.rotateZ(e.ramp*r).rotateX(e.tilt)'],
    ['const u=e.grounded?Math.max(this.skateCharge>0?', 'const u=e.grounded?Math.max(e.popV>0?n.crouch:0,this.skateCharge>0?'],
    ['n.push=e.pushT>0?1-e.pushT/$t.pushTime:-1','n.push=BermudaMotion.pushPhase(n,e,this.alpha)'],
    ['n.lean=e.grounded?n.lean+(m-n.lean)*g:0','n.lean+=((e.grounded?m:0)-n.lean)*g'],
    ['(!i||!e.grounded)&&(n.slide=0)','!i&&(n.slide=0)'],
    ['on:!1,crouch:0,push:-1,tuck:0', 'on:!1,step:null,lookSide:null,bodySide:null,launchDrop:.24,poseLag:0,sampleX:void 0,sampleZ:void 0,drift:0,transfer:0,lateral:0,release:0,edge:0,coast:0,distance:0,press:0,snap:0,brake:0,gripMix:0,gripId:0,visualTuck:0,reach:0,drive:0,bankLag:0,airTime:0,pop:0,fold:0,extend:0,impactAge:1,absorb:0,rebound:0,load:0,rail:0,counter:0,slope:0,pitch:0,crossSlope:0,wind:0,tweakPitch:0,tweakRoll:0,catch:0,flick:0,hit:0,crouch:0,push:-1,tuck:0'],
    ['n.air=e.grounded?0:1,r){const b=this.alpha', 'n.air=e.grounded?0:1,BermudaMotion.skatePose(n,t,e.skateSpeed,!!e.grind.edge,e.grind.edge?e.grind.balance:this.balance.value,this.landSquash,e.braking,e,!!this.inState?.sim&&(e.crouching||e.popV>0)),r){const b=this.alpha'],
    ['Math.sin(this.t*1.7)*.025*(1-e.air)','Math.sin(this.t*1.7)*.025*e.idle'],
    ['Math.sin(this.t*1.7+V*1.3)*.03*(1-e.air)','Math.sin(this.t*1.7+V*1.3)*.03*e.idle'],
    ['n.trick=o.busy?o.t:-1,s.yawOffset=i?', 'n.trick=o.busy?o.t:-1,BermudaMotion.skatePose(n,e,t.src.speed),s.yawOffset=i?'],
    ['a.board+a.tuck*ml.lift','a.board+(a.visualTuck??a.tuck)*ml.lift+.034*a.pop-a.pivot'],
    ['Dk=a=>a.lean*ml.bank*_W(a)', 'Dk=a=>a.lean*ml.bank*_W(a)+a.tweakRoll+a.crossSlope'],
    ['$t.popPitch*An(.25,.75,a.rise)*(1-An(.02,.33,a.trick))-ml.tip*Math.sin(Math.PI*Math.max(0,-a.rise))',
      'a.pitch+a.tweakPitch+(a.nollie?-1:1)*1.34*$t.popPitch*a.pop-(1-a.reach)*(.068*a.fold+.096*a.spot*(1-a.extend))'],
    ['zk(a)+a.grade}function Fk', 'zk(a)+a.pitch}function Fk'],
    ['(a.grab&&a.air?ml.grab:0)', '(ml.grab+.071)*a.reach'],
    ['A=e.grab>0&&e.air>0?1:0,y=Fk(e)', 'A=e.reach,y=Fk(e)'],
    ['T=e.grab>0&&e.air>0?M5[e.grab]??M5[1]:null', 'T=A>0?M5[e.gripId]??M5[1]:null'],
    ['Ro.x+=T.front[0],Ro.y+=T.front[1],Ro.z+=T.front[2]', 'Ro.x+=A*T.front[0],Ro.y+=A*T.front[1],Ro.z+=A*T.front[2]'],
    ['co.x+=T.back[0],co.y+=T.back[1],co.z+=T.back[2]', 'co.x+=A*T.back[0],co.y+=A*T.back[1],co.z+=A*T.back[2]'],
    ['Et&&ft.copy(R).sub(ha).applyQuaternion(zh.copy(gn).invert()).applyAxisAngle(Dh,-$)', 'Et&&ft.lerp(Ro.copy(R).sub(ha).applyQuaternion(zh.copy(gn).invert()).applyAxisAngle(Dh,-$),A)'],
    ['ha.set(T.at[0],y+.04,T.at[1])', 'BermudaMotion.gripPoint(ha,T,this.leftGrip,this.rightGrip).applyQuaternion(mf)'],
    ['return{center:l,q:w,bone:h,palm:x,can:E', 'return{skate:BermudaMotion.measurePalm(i,h,x,l,M),center:l,q:w,bone:h,palm:x,can:E'],
    ['_t[0].updateWorldMatrix(!1,!0)}this.handInit=!0}', '_t[0].updateWorldMatrix(!1,!0),Et&&BermudaMotion.gripHand(_t[2],T,V?this.rightGrip:this.leftGrip,A)}this.handInit=!0}'],
    ['R=I?t.localToWorld(IW.copy(I)):null', 'R=I?t.localToWorld(IW.set(I.x,I.y+y,I.z)):null'],
    ['O[0]=Math.sin(P)+.38*(1-u)', 'BermudaMotion.fitStance(t,o,R,T,e,u),BermudaMotion.skateKnee(O,e,P,1,r)'],
    ['O[0]=Math.sin(P)-.32*(1-u)','BermudaMotion.skateKnee(O,e,P,-1,r)'],
    ['returning=0;kickOffset=new S;', ''],
    ['this.handInit=!1,this.returning=0','this.handInit=!1'],
    [',c=e.push,{plant:d,release:f}=l.push;c>=0?this.returning=An(0,d,c)*(1-An(f,1,c)):this.returning*=Math.exp(-s*30),e.air&&(this.returning=0);const u=this.returning;', ';const u=e.step.mix;'],
    ['Et?Math.min(1,s*20):h', 'Et?Math.max(A,BermudaMotion.damp(32,s)):e.air?BermudaMotion.damp(22,s):h'],
    ['const v=r>0?co:Ro;', 'const v=(e.step.foot||r)>0?co:Ro;'],
    ['if(c>=0){const V=An(d,f,c);this.kickOffset.set((.245-.77*V)*r,-.068,.21).sub(v),v.addScaledVector(this.kickOffset,u),c<d&&(v.y+=Math.sin(Math.PI*u)*.075),c>f&&(v.y+=Math.sin(Math.PI*u)*.16)}else u>0&&v.addScaledVector(this.kickOffset,u);', 'BermudaMotion.pushFoot(v,e,r);'],
    ['const _=.085*u,T=', 'const T='],
    ['const D=Math.min(1,e.crouch+g*.6*e.tuck),B=l.crouchDrop*(l.stance+(1-l.stance)*D)+_;ha.set((-.13*m+.12*p+.085*u)*r-.034*e.crouch,-B+.5*y,-.065-.112*D+.08*u),t.position.add(ha.applyQuaternion(gn)),t.updateWorldMatrix(!0,!0);const P=(.14+.89*u+.08*x)*r;o.hips&&this.rot(o.hips,Dh,gn,P),k5.set(Math.cos(P),0,-Math.sin(P));',
      'BermudaMotion.skateBody(e,e.bodySide,u,x,w);ha.set(e.along,-e.drop+e.hipLift,e.across),t.position.add(ha.applyQuaternion(gn)),t.updateWorldMatrix(!0,!0);const P=e.hipYaw;k5.set(Math.cos(P),0,-Math.sin(P)),o.hips&&(this.rot(o.hips,Dh,gn,P),this.rot(o.hips,TW,gn,e.hipRoll),this.rot(o.hips,k5,gn,e.hipBend));'],
    ['const L=.28+.54*e.crouch+.1*u+g*(.3*e.tuck-.08)+.3*A-.5*m+.25*p-.15*b,G=(.39+.1*e.crouch-.24*u-.21*x)*r-.35*e.slide',
      'const L=e.bend,G=e.twist'],
    ['V>0&&this.rot(et[V],Dh,gn,this.twist/(et.length-1))','this.rot(et[V],TW,gn,e.sideBend/et.length),V>0&&this.rot(et[V],Dh,gn,this.twist/(et.length-1))'],
    ['this.ankle=Math.max(.04,Math.min(.18,V))','this.ankle=Math.max(.04,Math.min(.18,V));if(o.head){this.headRest=new ct().copy(zh).multiply(o.head.getWorldQuaternion(gf));this.gaze=new ct();this.zero=new ct()}'],
    ['const it=1.3*r-this.twist-P,gt=-this.bend*.7+.12;o.neck&&(this.rot(o.neck,Dh,gn,it*.4),this.rot(o.neck,f1,gn,gt*.4)),o.head&&(this.rot(o.head,Dh,gn,it*.6),this.rot(o.head,f1,gn,gt*.6)),',
      'BermudaMotion.skateGaze(this,e,gn,s);'],
    ['const xt=(r>0?0:1)===V,Tt=', 'const xt=(r>0?0:1)===V,stroke=((e.step.foot||r)>0?1:0)===V,Tt='],
    ['(xt?1.32:1.48)*r','(stroke?1.48:1.32)*r'],
    ['xt||c<0?0:.62*An(.5,.71,c)*(1-An(.73,1,c))','stroke?u*e.step.heel:0'],
    ['o=i*i*(3-2*i),r=o+(e.roll?.075*Math.sin(o*Math.PI):0)','o=BermudaMotion.flipArc(i),r=o+(e.roll?.057*Math.sin(o*Math.PI):0)'],
    [',k=e.flip>=3,E=An(0,.22,e.trick)*(1-An(.62,.95,e.trick))',''],
    ['ml.front-.037*e.crouch+.05*x','ml.front-.037*e.crouch'],
    ['Ro.applyQuaternion(mf),co.applyQuaternion(mf)', 'BermudaMotion.slideFeet(Ro,co,e,r),e.trick>=0&&BermudaMotion.flickFeet(Ro,co,e,e.nollie?-r:r),Ro.applyQuaternion(mf),co.applyQuaternion(mf)'],
    ['Ro.y+=y+E*l.flip.clearance+.066*x,co.y+=y+E*l.flip.clearance*(1-An(.65,.85,e.trick)),Ro.z+=M*l.flip.flick*x,k&&(co.z-=l.flip.scoop*w,co.x-=.055*w),e.flip===6&&(Ro.z+=.19*E,co.z-=.1*E)', 'Ro.y+=y,co.y+=y'],
    ['ut=V===0?M*x*.42:w*.25','ut=(e.nollie?!xt:xt)?M*x*.326:e.scoop*.234'],
    ['+.12*x),xt.z+=Bt*.31*u*r*Math.cos(Math.PI*An(d,f,c))', '+.12*x+.34*(e.lean-e.bankLag)),BermudaMotion.skateHand(xt,e,e.bodySide,Bt,g,u,T?.hand===V)'],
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

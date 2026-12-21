// The city uses a 60 Hz kinematic character controller. Keep the existing
// collision world, input mapping, combo system and network snapshot format.
function createSkateRide() {
  const gravity = 19.62;
  const clamp = (x, min=0, max=1) => Math.min(max, Math.max(min, x));
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const ease = (x, rate, dt) => x * (1 - Math.exp(-rate * dt));
  const grabs = [
    {id:1,name:'Indy',points:140,perSec:140},
    {id:2,name:'Melon',points:150,perSec:140},
    {id:3,name:'Mute',points:150,perSec:140},
    {id:4,name:'Nosegrab',points:170,perSec:150},
    {id:5,name:'Tailgrab',points:170,perSec:150}
  ];

  function grab(game, buttons, x, y, dt) {
    const rider = game.player;
    const left = !!(game.inState.sim && buttons.lt && (!buttons.rt || game.skateGrab && game.grabLeft));
    if (rider.grounded || !(buttons.rt || left) || game.skateTricks.busy || buttons.y ||
        (rider.vel.y < -2 && rider.skateFlight() < .13)) {
      if (game.skateGrab) game.endGrab();
      return;
    }
    // Hold one target until release, even if the player steers mid-grab.
    if (game.skateGrab && left!==game.grabLeft) game.endGrab();
    if (!game.skateGrab) {
      const index = y > .48 ? 3 : y < -.48 ? 4 : x > .48 ? 2 :
        left ? (x < -.48 ? 0 : 1) : (x < -.48 ? 1 : 0);
      game.skateGrab = grabs[index];
      game.grabLeft = left;
    }
    game.grabT += dt;
  }

  function manual(game, x, y, dt) {
    const p=game.player, input=game.inState, control=game.manualIn;
    if (!input.sim) return control.step(dt,x,y,p.grounded);
    // Sample the half-stick zone on contact, including the first tick of
    // a landing. Never queue a manual from a steering or braking movement.
    control.reset();
    const held=p.grounded && !p.grind.edge && !p.vert && !p.popV && !p.crouching
      ? input.simManual || 0 : 0;
    if (game.skateManual && game.skateManual!==held) {
      game.endManual();
      game.linkT=game.combo.active ? $t.thps.link : -1;
    }
    if (held && !game.skateManual) control.arm(held);
  }

  function balanceInput(game, y) {
    if (!game.inState.sim) return y;
    // Both manuals balance around half travel. A little room at centre
    // filters thumb jitter. Pushing farther loads the selected truck.
    const offset=.5-(game.inState.simPressure ?? .5);
    const pressure=game.skateManual*Math.sign(offset)*clamp((Math.abs(offset)-.025)/.15)**1.5;
    // The rider can correct small errors at the ankle. Fatigue makes a
    // long manual progressively harder, without an artificial time limit.
    const {value,vel,t}=game.balance;
    const correction=clamp(-1.06*value-.2*vel,-.72,.72)*clamp(1.25-.125*t,.38,1.25);
    // Let LS or W/S counter a developing tilt. Fade the correction near
    // centre so a held key cannot tip the rider straight over the other way.
    const lean=value+.26*vel;
    const trim=y*lean<0 ? clamp(-lean*3,-.74,.74)*Math.abs(y) : 0;
    return clamp(pressure+correction+trim,-1,1);
  }

  function charge(game, down, dt) {
    const p = game.player, input = game.inState;
    if (!p.grounded || p.grind.edge || p.vert) p.nextFoot=p.heldFoot=0;
    if (p.grounded) {
      p.lipGrace = .085;
      if (p.queuedPop > 0) {
        p.pop(p.queuedPop);
        p.nollie = p.queuedNollie;
        p.queuedNollie = false;
        p.queuedPop = 0;
        game.skateCharge = 0;
        return;
      }
    } else {
      p.lipGrace = Math.max(0, p.lipGrace-dt);
      if (p.vel.y > 0) p.lipGrace = 0;
    }
    if (input.sim) {
      // The forward flick, not passing through neutral, commits a pop.
      // Keep the current flight's stance when preloading the next one.
      const ready=p.grounded || p.lipGrace>0;
      const onWall=p.wallPop || p.vert?.exitPop || p.vert?.phase==='up' && p.vert.boost;
      if (ready && !onWall)
        p.nollie=!!(input.nollie && (down || input.simPop));
      if (down && (ready || p.vel.y < -1)) {
        game.skateCharge=Math.min($t.thps.charge,game.skateCharge+dt);
        return;
      }
      if (input.simPop) {
        const q=clamp(game.skateCharge/$t.thps.charge);
        // Less leverage from the nose. A diagonal flick still gives the
        // deck time to rotate, even if both extremes arrived in one tick.
        const height=(.49+.73*q*(2-q))*(input.nollie ? .91 : 1);
        const pop=Math.sqrt(2*gravity*Math.max(height,input.btn?.x ? .79 : 0));
        if (ready) p.popV=pop;
        else if (p.vel.y<0 && p.touchTime<.15) {
          p.queuedPop=pop;
          p.queuedNollie=!!input.nollie;
        }
      }
      game.skateCharge=0;
      return;
    }
    if (p.grounded) p.nollie=false;
    if (down && (p.grounded || p.lipGrace || p.vel.y < -1)) {
      game.skateCharge = Math.min($t.thps.charge, game.skateCharge + dt);
    } else if (!down && game.skateCharge > 0) {
      const q = clamp(game.skateCharge / $t.thps.charge);
      const height = $t.ollieMin + ($t.ollieMax - $t.ollieMin) * q * (2-q);
      const pop = Math.sqrt(2 * gravity * height);
      if (p.grounded || p.lipGrace) p.popV = pop;
      else if (p.vel.y < 0 && p.touchTime < .15) p.queuedPop = pop;
      game.skateCharge = 0;
    } else game.skateCharge = 0;
  }

  // Follow the wheel patches on the shipped 80 cm deck. The capsule above
  // the board remains the swept safety hull for walls and large obstacles.
  function clearTires(p) {
    p.truckFront=p.truckRear=p.wheelLift=p.contactLoad=p.touchLift=p.touchBank=0;
    p.onWheels=false;
  }
  function wheels(p,dt) {
    const s=Math.sin(p.skateDir), c=Math.cos(p.skateDir);
    const axle=$t.posture.axle, track=.0855;
    const origin=p.rayFrom, normal=p.touchNormal;
    const rise=.44;
    let front=0, rear=0, tiltF=0, tiltR=0, contacts=0, forward=0;
    origin.y=p.feetY+rise;
    for(let i=1;i>=-1;i-=2) {
      let height=0, tilt=0, count=0;
      for(let j=1;j>=-1;j-=2) {
        origin.x=p.pos.x+s*axle*i+c*track*j;
        origin.z=p.pos.z+c*axle*i-s*track*j;
        const gap=p.physics.castRayNormal(origin,p.rayDown,.99,normal);
        if (gap<0 || normal.y<.71) continue;
        const grade=-(normal.x*s+normal.z*c)/normal.y;
        const cross=(normal.x*c-normal.z*s)/normal.y;
        // Project each patch to the centre of its axle. A rail under
        // one wheel or the street below a kerb is not the riding plane.
        const h=rise-gap+cross*track*j;
        const level=h-grade*axle*i+qt.radius*(Math.hypot(1,grade,cross)-1);
        if(level>.089 || level<-.147)continue;
        height+=h;
        tilt+=cross;
        forward+=grade;
        count++; contacts++;
      }
      if(i>0) {front=count ? height/count : null; tiltF=count ? tilt/count : null;}
      else {rear=count ? height/count : null; tiltR=count ? tilt/count : null;}
    }
    const slope=contacts ? forward/contacts : 0;
    const paired=front!==null && rear!==null;
    // A height discontinuity with parallel face normals is a step.
    // Feed the rider a compression pulse, never a spurious launch angle.
    const delta=paired ? front-rear-2*axle*slope : 0;
    const bend=Math.abs(slope)>.01 && Math.abs(delta)<.035 ? delta/(2*axle) : 0;
    const grade=clamp(slope+.76*bend,-.8,.8);
    const angle=Math.abs(grade)<.02 ? 0 : Math.atan(grade);
    tiltF ??= tiltR ?? 0;
    tiltR ??= tiltF;
    const bank=.5*(tiltF+tiltR);
    const target=Math.atan(bank);
    const blend=p.onWheels ? 1-Math.exp(-34*dt) : 1;
    p.crossGrade+=(target-p.crossGrade)*blend;
    p.truckFront+=(Math.atan(tiltF)-p.truckFront)*blend;
    p.truckRear+=(Math.atan(tiltR)-p.truckRear)*blend;
    // The capsule centre travels above a plane along its normal. Correct
    // the visual deck height for that offset, including the 2 cm skin.
    const y=paired ? Math.abs(delta)>.035 ? Math.max(front,rear) : (front+rear)*.5 : front!==null ? front-axle*slope :
      rear!==null ? rear+axle*slope : -.02;
    const lift=clamp(y+.002+$t.deckY*(Math.hypot(1,grade,bank)-1),-.08,.05);
    p.wheelLift+= (lift-p.wheelLift)*(p.onWheels?1-Math.exp(-48*dt):1);
    const kink=p.onWheels?Math.max(0,angle-p.grade)*p.skateSpeed:0;
    const bump=Math.abs(delta)*Math.min(11,p.skateSpeed);
    p.contactLoad=Math.max(p.contactLoad*Math.exp(-dt*12),clamp(kink*.32+bump*.78));
    p.onWheels=true;
    return angle;
  }

  function sampleSlope(p, dt) {
    const angle=p.grade=wheels(p,dt);
    p.takeoffGrade+=ease(angle-p.takeoffGrade,angle>p.takeoffGrade?15:9,dt);
    if (angle>.13) {
      p.rise+=clamp(p.pos.y-p.lastY,0,p.skateSpeed*dt);
      p.rampPeak=Math.max(p.rampPeak,angle);
    } else p.rise=p.rampPeak=0;
    p.lastY=p.pos.y;
    return -gravity * .89 * (Math.abs(angle)<.035 ? 0 : Math.sin(angle));
  }

  // At speed both shoes belong on the deck. Load the legs on the way down
  // a transition and through a sustained carve. Extend once as the wheels
  // come level or the lead truck crosses through centre. Keep the energy
  // budget tied to descent and arc length, never the number of input taps.
  function pump(p, speed, x, driving, brake, dt) {
    const running=driving && speed>4 && !brake && !p.manual && !p.slide && !p.popV;
    const grade=Math.sin(p.grade), edge=Math.abs(p.steer);
    const bank=clamp(-grade*2.35);
    const turn=clamp((edge-.22)/.7);
    const loaded=running && (p.pushT<=0 || p.pushT<p.pushDuration*(1-p.pushRelease));
    const pressure=loaded ? Math.max(bank,turn-.14) : 0;
    if (!running) p.storeDrop=p.storeTurn=p.returnImpulse=0;
    if (loaded) {
      const room=clamp(($t.top-speed)/6);
      if(grade<-.105) p.storeDrop=clamp(p.storeDrop-dt*speed*grade*1.35);
      else {
        if(p.storeDrop>.24) p.returnImpulse+=p.storeDrop*1.03*room;
        p.storeDrop=0;
      }
      if(p.steer*x>.06 && turn>.15) {
        p.storeTurn+=turn*(.56+.44*turn)*speed*dt*.19;
        // A long, uninterrupted carve has time for a second compression.
        // Its extension offsets wheel scrub without taking a foot off.
        if(p.storeTurn>=1.23) {
          p.returnImpulse+=.89*room;
          p.storeTurn=0;
        }
      } else {
        if(p.storeTurn>.38) p.returnImpulse+=Math.min(1,p.storeTurn)*1.32*room;
        p.storeTurn=0;
      }
      p.returnImpulse=Math.min(1.48,p.returnImpulse);
    }
    const impulse=Math.min(dt*8.6,p.returnImpulse);
    p.returnImpulse-=impulse;
    p.pumpDrive+=ease(impulse/(dt*8.6)-p.pumpDrive,impulse?26:9,dt);
    p.pumpLoad+=ease(pressure*(1-.82*p.pumpDrive)-p.pumpLoad,17,dt);
    return impulse;
  }

  // Past the convex part of a fast transition, release the wheels along
  // the tangent. Respect a held ollie, brake, grind approach or manual.
  function crest(p, input, speed) {
    if (p.rise<.68 || p.rampPeak<.4 || p.grade>p.rampPeak-.072 ||
        speed<8.5 || Math.abs(p.steer)>.42 || p.braking || p.manual || p.crouching ||
        input.btn?.a || input.btn?.y)
      return false;
    const from = p.rayFrom, dir = p.rampDir;
    from.x=p.pos.x; from.y=p.feetY+1.25; from.z=p.pos.z;
    dir.x=Math.sin(p.skateDir); dir.z=Math.cos(p.skateDir);
    // At speed a horizontal fence probe can pass a few centimetres over
    // the coping. Keep rolling when the real line meets the quarterpipe.
    const q=p.physics.quarter;
    if(q) {
      const z=(q.x-p.pos.x)*q.s+(q.z-p.pos.z)*q.c;
      const angle=wrap(p.skateDir-q.yaw);
      if(z>-4.2 && z<0 && Math.abs(angle)<.78) {
        const x=(p.pos.x-q.x)*q.c-(p.pos.z-q.z)*q.s+z*Math.tan(angle);
        if(x>pipe.left && x<pipe.right) return false;
      }
    }
    // Let the player carve or stop when facing a fence or a solid facade.
    const range = 1.17*speed*speed*Math.sin(2*p.rampPeak)/gravity;
    return p.physics.castRay(from,dir,range+.55)<0;
  }
  // A controlled initial weight shift starts the board. The rest of the
  // stroke is delivered while the rear foot is planted.
  // Shorten the contact window as speed rises so the foot travels about
  // the same distance against the ground on every stroke.
  function push(p, v, dt, foot) {
    if (p.pushT <= 0) {
      p.pushFoot=foot;
      p.nextFoot=0;
      p.pushDuration=.59-.15*clamp(v/10);
      p.pushT=p.pushDuration;
      p.pushes++;
      const force=foot ? 3.14 : $t.pushKick+.68*clamp((v-4)/3);
      const kick=Math.min($t.max-v,force*Math.max(.19,1-(v/$t.max)**2));
      const start=kick*(foot ? .22 : .34)*clamp(1-v/3);
      v+=start;
      p.pushStartSpeed=v;
      p.kick=kick-start;
      p.pushPlant=.20+.07*clamp(v/5);
      p.pushRelease=p.pushPlant+clamp(.78/(p.pushDuration*(v+p.kick*.56)),.145,.40);
    }
    const last=p.pushT;
    p.pushT=Math.max(0,last-dt);
    function transfer(t) {
      const u=clamp((1-t/p.pushDuration-p.pushPlant)/(p.pushRelease-p.pushPlant));
      return u*u*(3-2*u);
    }
    return v+p.kick*(transfer(p.pushT)-transfer(last));
  }

  function roll(p, input, dt, wasSliding) {
    const cfg = $t.handling, x = input.moveX, y = input.moveY;
    const sim=!!input.sim, foot=sim ? input.pushFoot||0 : 0;
    const coast = !sim && !!input.btn?.lt;
    const power = input.btn?.y && !p.grind.cooldown && !p.manual && !p.crouching && !p.popV;
    const side = Math.abs(x) > (wasSliding ? .27 : .42);
    const brake = !p.crouching && !p.manual ? Math.max(clamp((-y-.28)/.65),power && y<=.3 && (!sim || side) ? 1 : 0) : 0;
    let v = p.skateSpeed;
    const forward = !coast && y>.26;
    if (power && side && v>(wasSliding ? 1.2 : cfg.skidMin)) {
      p.slide = true;
      p.skidStart = !wasSliding;
      p.slideSide = x>0 ? -1 : 1;
    }
    p.recover = Math.max(0,p.recover-dt);
    p.landingYaw += clamp(ease(-p.landingYaw,14,dt),-10*dt,10*dt);
    const gain = sampleSlope(p,dt);
    const tuck = p.crouching && (sim || forward || (!coast && v>$t.thps.autoFrom));
    const fullTurn = Math.abs(x)>.4 && v>5.5;
    const rolling = Math.abs(p.grade)>.115 || Math.abs(p.crossGrade)>.115;
    const pumpKick = pump(p,v,x,forward,brake,dt);
    if(rolling) p.pushGap=.145;
    else p.pushGap=Math.max(0,p.pushGap-dt);
    const canPush = !coast && !brake && !p.slide && !p.manual && !p.crouching && !p.popV && !p.wallPop
      && !(sim && (input.simPop || input.simManual || input.btn?.a))
      && (v<5 || Math.abs(p.grade)<.29);
    // Queue one fresh tap during a stroke or the landing compression.
    // Releasing a held button finishes the current stroke without adding one.
    if (!sim) p.pushFoot=0;
    if (!sim || !canPush || v>=12) p.nextFoot=0;
    else if (foot && foot!==p.heldFoot) p.nextFoot=foot;
    p.heldFoot=foot;
    const next=p.nextFoot || foot;
    const pushing=sim ? next : forward || (!coast && v>$t.thps.autoFrom);
    const wantsPush=pushing && !p.recover && v<(sim?12:forward?9.8:6.7) &&
      (v<5 || !fullTurn && !p.pushGap && p.pumpLoad<.2);
    p.repush=!!(p.pushT && canPush && wantsPush && next===p.pushFoot);
    if (!canPush) p.pushT=0;
    else if (p.pushT || wantsPush) v=push(p,v,dt,next);
    // Keep an easy run-out in the arcade throttle range once the initial
    // strokes are complete. Rolling off the throttle leaves a free coast.
    if (!sim && forward && canPush && !p.recover && !rolling && v>9.8 &&
        !p.pushT && p.pumpLoad<.08)
      v+=dt*clamp(($t.max-v)*3.2,0,6.6)*(fullTurn?.56:1);
    v+=pumpKick;
    if (!sim && tuck) v += clamp((1-v/($t.max+1.35))*2.25) * $t.thps.crouchAccel * dt;
    const pace = clamp(v/$t.max);
    // Holding forward through a speed check now produces a short carve drift.
    // Pull back for a full stop. Grind lock always takes priority on a rail.
    p.skidLoad+=ease(Number(p.slide)-p.skidLoad,p.slide?15:9,dt);
    const scrub=p.skidLoad*(.68+.48*pace);
    const drag=p.slide ? $t.slide*(forward?.5:1)*scrub : $t.thps.brake*brake;
    p.braking = p.slide ? (forward?.55:1) : brake;
    v -= dt*(drag + $t.roll + $t.drag*v*v*(tuck?.5:1));
    v += gain*dt;
    // Don't rotate by 180 degrees if an uphill gradient momentarily beats
    // the initial kick. The next stroke can start as soon as the foot returns.
    v = clamp(v,0,$t.top);

    // Two time scales: turn the front truck with the stick, then bring the
    // velocity onto that heading. The tail slides farther at high speed.
    const inputSteer=clamp(x/.94,-1,1);
    const target=inputSteer*(.72+.28*Math.abs(inputSteer));
    const rate = !target ? cfg.centerRate : p.steer*target<0 ? 31 : cfg.steerRate-6*pace;
    p.steer += ease(target-p.steer,rate,dt);
    const yaw = $t.turn + ($t.turnFast-$t.turn)*pace;
    const turn = p.manual ? .62 : p.slide ? cfg.skidTurn : tuck ? .89 : 1;
    const bankTurn=clamp(5.5*Math.sin(p.crossGrade)/Math.max(3,v),-.56,.56);
    if(!p.slide && v>.5) p.facing+=bankTurn*dt;
    if (v>.1 || (target && !brake)) p.facing -= p.steer*yaw*turn*dt;
    const grip=(cfg.grip+19*(1-pace))*(1-p.skidLoad)+
      (cfg.slideGrip+4*(1-pace))*p.skidLoad;
    const slip = clamp(wrap(p.facing-p.skateDir),-.52,.52);
    p.slip=slip*Math.exp(-grip*dt);
    p.skateDir=p.facing-p.slip;
    if (!p.slide) v -= v * cfg.scrub*dt*pace*p.steer**2;
    p.tweakTime = p.spinHeld = p.airTurnT = p.spinRate = 0;
    p.spotTurn = null;
    return v;
  }

  function prepareMove(p,speed,dt) {
    p.popV=0;
    p.vel.x=Math.sin(p.skateDir)*speed;
    p.vel.z=Math.cos(p.skateDir)*speed;
    // Rapier projects a horizontal wish vector onto uphill surfaces, whereas
    // snap-to-ground preserves it on descents. Target equal speed along both.
    const scale=!p.grounded?1:p.grade>0?1/Math.cos(p.grade):Math.cos(p.grade);
    p.move.x=p.vel.x*dt*scale;
    p.move.z=p.vel.z*dt*scale;
    // Continue one step of downward acceleration after a seam to reseat
    // the trucks without reporting an airborne frame and a fake landing.
    p.move.y=p.vel.y*dt-(p.seam&&p.grounded?1.5:.5)*gravity*dt*dt;
    p.vel.y-=gravity*dt;
  }
  function support(p,controller,step) {
    const contact=controller.computedGrounded();
    p.seam=p.grounded && !contact && step.y>0;
    // The controller's ground probe extends beyond the wheel plane. At
    // a lip that probe can touch the edge while the board clears it.
    if(!p.grounded && contact && step.y<=p.move.y+.00001 &&
       controller.numComputedCollisions()===0) return false;
    // On the uphill side of a gap, the bank can catch both trucks before
    // the apex. A rising capsule sliding along that bank has already landed.
    if(!p.grounded && p.vel.y>0 && step.y>p.move.y+.0005) {
      for(let i=0;i<controller.numComputedCollisions();i++) {
        const n=controller.computedCollision(i).normal1;
        if(n.y>.72 && n.x*p.vel.x+n.y*p.vel.y+n.z*p.vel.z<0) return true;
      }
    }
    return (contact || p.seam) && p.vel.y<=0;
  }

  function snapDepth(p,dt) {
    if(!p.grounded) return .008;
    if(p.grind.cooldown>0) return .03;
    // Let wheels leave a horizontal kerb or rail along its tangent. On a
    // continuous downslope allow space for the next truck contact.
    return Math.min(qt.stepHeight,.09+p.skateSpeed*dt*Math.max(0,-Math.sin(p.grade)));
  }

  // Rapier can occasionally return a zero horizontal step on perfectly flat
  // ground when the capsule is exactly at its skin offset. Retry only if all
  // reported contacts are floor, the road continues at the same height and a
  // sweep of the whole capsule clears the missing part of the movement.
  function movement(p, controller, sim) {
    const step = controller.computedMovement(), wish = p.move;
    // The walking capsule can step onto a 35 cm box. On wheels, separate
    // a low kerb from a square ledge that needs a pop or a grind. Only
    // probe when Rapier actually starts lifting us up the obstruction.
    if (p.grounded && step.y>.006 && Math.abs(p.grade)<.035) {
      const probe=p.rayFrom, dir=p.rampDir, n=p.touchNormal;
      dir.x=Math.sin(p.skateDir); dir.z=Math.cos(p.skateDir); dir.y=0;
      probe.x=p.pos.x; probe.y=p.feetY+.17; probe.z=p.pos.z;
      const hit=sim ? p.physics.castRayNormal(probe,dir,.4+Math.hypot(wish.x,wish.z),n) : -1;
      if(hit>=0 && Math.abs(n.y)<.2 && dir.x*n.x+dir.z*n.z<-.72) {
        step.x=step.y=step.z=0;
        p.contactLoad=clamp(.12*p.skateSpeed);
      } else {
        const rise=step.y-.012;
        if(rise>0) p.contactLoad=Math.max(p.contactLoad,clamp(9*rise));
      }
    }
    // A duplicated floor contact can also move the capsule up one skin
    // width and nudge it sideways. Check the intended path before removing
    // that correction. Keep real walls, banks and steps in the sweep.
    const nudge=Math.abs(p.steer)<.02 && step.y>0 && step.y<.021 && Math.abs(p.crossGrade)<.01 &&
      Math.abs(step.x*wish.z-step.z*wish.x)>.00001;
    if (!p.grounded || Math.abs(p.grade)>.035 || !nudge &&
        (Math.abs(step.y)>.01 || step.x**2+step.z**2 >= .81*(wish.x**2+wish.z**2))) return step;
    const count = controller.numComputedCollisions();
    if (!count) return step;
    for (let i=0; i<count; i++)
      if (controller.computedCollision(i).normal1.y < (nudge ? .90 : .99)) return step;
    const physics=p.physics, probe=p.rayFrom;
    probe.x=p.pos.x+wish.x; probe.y=p.feetY+.1; probe.z=p.pos.z+wish.z;
    const gap=physics.castRay(probe,p.rayDown,.15);
    if (Math.abs(gap-.12)>(nudge ? .002 : .009)) return step;
    probe.x=wish.x; probe.y=nudge ? 0 : step.y; probe.z=wish.z;
    if (physics.world.castShape(p.pos,physics.upright,probe,physics.playerCollider.shape,
        .005,1,true,undefined,undefined,physics.playerCollider,physics.ignoreBody??undefined))
      return step;
    step.x=wish.x; step.z=wish.z; step.y=probe.y;
    return step;
  }

  // On a glancing hit, point the wheels down the available path instead of
  // losing speed against the same fence or facade on every simulation step.
  function deflect(p, step, wish, actual, speed) {
    // Spend kinetic energy on abrupt climbs not already represented
    // in the continuous slope acceleration. Preserve a gentle push-off.
    if(p.grounded && p.onWheels && step.y>.018 && Math.abs(p.grade)<.035) {
      const work=2*gravity*(step.y-.018);
      speed=Math.sqrt(Math.max(speed*speed*.72,speed*speed-work));
    }
    if (wish<.003 || actual < wish*.34 || actual > wish*.995 || Math.abs(step.y)>.025 ||
        !p.grounded || speed<1) return speed;
    const contact = wrap(Math.atan2(step.x,step.z)-p.skateDir);
    if (Math.abs(contact)<.075 || Math.abs(contact)>1.24) return speed;
    const steer = contact*.76;
    p.skateDir += steer;
    p.facing += steer;
    return speed*(1-.28*Math.sin(contact)**2);
  }
  function launch(p, speed) {
    const automatic = !p.popV;
    const angle = clamp(automatic ? p.rampPeak+.014 : p.takeoffGrade-.035,0,.62);
    const up = speed*Math.sin(angle);
    p.launchGrade = angle;
    // Transfer, don't duplicate, the uphill component of the run-in.
    // An ollie adds an active pop, rolling through adds a smaller leg pump.
    p.popSpeed = p.vel.y = automatic ? up*1.035 : p.popV + Math.min(4.2,.81*up);
    p.grounded = false;
    p.crossGrade=p.slip=p.pumpDrive=p.pumpLoad=p.storeDrop=p.storeTurn=p.returnImpulse=0;
    if (!automatic) p.ollies++;
    p.rise = p.rampPeak = 0;
    p.spotTurn = null;
    p.airSpin = p.pushT = p.takeoffGrade = p.lipGrace = p.popV = 0;
    return speed*Math.cos(angle);
  }

  // Break the first prediction into short ballistic chords. In particular
  // the *first* face of a bank may intercept an ollie that would otherwise
  // land on its far side. Refit to that same plane on subsequent ticks.
  function traceArc(p,guess) {
    const {x:vx,y:vy,z:vz}=p.vel;
    const origin=p.rayFrom, dir=p.rampDir, normal=p.touchNormal;
    const duration=Math.min(1.7,guess+.47);
    dir.x=vx; dir.z=vz;
    // At 100 ms the chord misses the true arc by at most 25 mm,
    // approximately the clearance of the lower capsule.
    for(let t=0;t<duration;t+=.1) {
      origin.x=p.pos.x+t*vx;
      origin.z=p.pos.z+t*vz;
      origin.y=p.feetY+t*(vy-.5*gravity*t);
      dir.y=vy-gravity*(t+.05);
      const step=p.physics.castRayNormal(origin,dir,.1,normal);
      if(step<0 || normal.y<.65)continue;
      dir.y=0;
      return t+step;
    }
    dir.y=0;
    return guess;
  }

  // Refit once per fixed step. Camera, stance and trick input share the
  // landing time. Include the capsule skin above sloped contacts.
  function forecast(p,dt) {
    if (p.grounded) {
      p.touchTime=p.touchGrade=p.launchGrade=0;
      return;
    }
    clearTires(p);
    const vy=p.vel.y, from=p.rayFrom, normal=p.touchNormal;
    const guess=p.touchTime ? Math.max(0,p.touchTime-dt) : traceArc(p,Math.max(.02,2*vy/gravity));
    from.x=p.pos.x+p.vel.x*guess;
    const height=Math.max(1.7,guess*(vy-.5*gravity*guess)+1.2);
    from.y=p.feetY+height;
    from.z=p.pos.z+p.vel.z*guess;
    const hit=p.physics.castRayNormal(from,p.rayDown,12,normal);
    if (hit<0 || normal.y<.65) {
      p.touchTime=Math.max(.18,guess);
      p.touchGrade=0;
      return;
    }
    const delta=hit-height-.02-(qt.radius+.02)*(1/normal.y-1);
    const slope=-(normal.x*Math.sin(p.skateDir)+normal.z*Math.cos(p.skateDir))/normal.y;
    // Near contact the inclined landing plane also changes closure speed.
    const rate=p.skateSpeed*slope;
    const speed=vy-rate;
    const disc=speed*speed+2*gravity*(delta+rate*guess);
    p.touchTime=Math.max(.001,(speed+Math.sqrt(Math.max(0,disc)))/gravity);
    p.touchGrade=Math.atan(slope);
    // Let the pose solver bring the wheels to the same contact height
    // during the catch as they will have on the next grounded tick.
    p.touchLift=clamp(-.018-(qt.radius+.02-$t.deckY)*(1/normal.y-1),-.08,0);
    p.touchBank=Math.atan((normal.x*Math.cos(p.skateDir)-normal.z*Math.sin(p.skateDir))/normal.y);
  }

  function rotate(p, input, dt, vert=false) {
    const buttons = input.btn, cfg = $t.thps;
    p.steer = p.braking = 0;
    const turn = buttons?.rt || buttons?.x || input.sim && buttons?.lt ? 0 : input.moveX;
    p.airTurnT = Math.abs(turn)>.5 ? p.airTurnT+dt : 0;
    const shoulder = Number(!!buttons?.rb) - Number(!!buttons?.lb);
    // Let a short tap or light analog input correct the approach to a rail.
    // Only a committed turn builds spin. A flick or grab chooses a trick
    // without pulling the landing line sideways.
    const commit = clamp((p.airTurnT-cfg.spinDelay)/.1);
    const steer = shoulder ? 0 : turn * (1-commit) * .84 * dt;
    p.skateDir -= steer;
    p.facing -= steer;
    // In simulation the left stick only trims the line. Carrying a carve
    // through takeoff must not silently commit a shoulder rotation.
    const drive = clamp((input.sim ? 0 : turn*commit)+shoulder*cfg.spinFast,-cfg.spinFast,cfg.spinFast);
    // Build angular momentum into the tuck, then open out before touchdown.
    // Aim at a complete half-turn, provided the rider can physically reach it
    // within the time left. A released shoulder lets the arms brake earlier.
    const time=Math.max(dt,p.touchTime);
    const cap=vert?8.6:13.24, accel=vert?102:142;
    const driven=drive*$t.airSpin*(vert?.60:1);
    const changing=Math.sign(drive)!==p.spinHeld;
    if (changing) {
      p.spotTurn=null;
      p.tweakTime=0;
    }
    p.spinHeld=Math.sign(drive);
    if(p.spotTurn===null && drive*p.spinRate>=0) {
      if(drive) {
        const base=driven*(time-.5*Math.abs(driven-p.spinRate)/accel-.048);
        const travel=cap*time-.5*((cap-Math.sign(drive)*p.spinRate)**2+cap*cap)/accel;
        let target=Math.round((p.airSpin+base)/Math.PI)*Math.PI;
        if((target-p.airSpin)*Math.sign(drive)>travel+.08 && travel>0)target-=Math.sign(drive)*Math.PI;
        if(time>.14 && (target-p.airSpin)*Math.sign(drive)>.35)
          p.spotTurn=target;
        else if(time<Math.PI/cap+cap/accel && Math.abs(p.spinRate)<3) {
          // A late shoulder input can still tweak the deck a little and
          // return it below the rider. It cannot fit another full 180.
          p.spotTurn=Math.round(p.airSpin/Math.PI)*Math.PI;
          p.tweakTime=time;
        }
      } else if(Math.abs(p.airSpin)>.02 && time>.06) {
        const coast=p.spinRate*.067;
        const nearest=Math.round((p.airSpin+coast)/Math.PI)*Math.PI;
        p.spotTurn=nearest;
      }
    }
    let target=driven;
    if(p.spotTurn!==null) {
      const remaining=p.spotTurn-p.airSpin;
      if(drive && p.tweakTime) {
        const t=clamp((time-dt)/p.tweakTime);
        const tweak=Math.min(.5,p.tweakTime**2*4.8)*Math.sign(drive)*Math.sin(t*Math.PI)**2;
        target=(remaining+tweak)/dt;
      } else if(drive) {
        // Reserve a final deceleration arc; on departure add the ramp-up
        // time needed to reach cruise. Replan if the catch surface changes.
        const dir=Math.sign(remaining);
        const accelTime=clamp((Math.abs(driven)-p.spinRate*dir)/accel,0,.1);
        const brakeTime=Math.abs(driven)/accel;
        const cruise=(remaining-.5*accelTime*p.spinRate)/Math.max(dt,time-.5*(brakeTime+accelTime));
        const margin=.5*accel*dt;
        const decel=Math.sqrt(margin*margin+2*accel*Math.abs(remaining))-margin;
        target=dir*Math.min(Math.abs(cruise),decel);
      } else {
        target=remaining*1.35/clamp(time,.048,clamp(Math.abs(remaining)*.14,.155,.29));
      }
    }
    const change=accel*dt;
    p.spinRate=clamp(p.spinRate+clamp(target-p.spinRate,-change,change),-cap,cap);
    p.facing -= p.spinRate*dt;
    p.airSpin += p.spinRate*dt;
  }
  function land(p,speed,vert=false) {
    if (!vert) {
      let slope=p.grade=wheels(p,Ae.fixedDt);
      p.touchLift=p.touchBank=0;
      // Resolve the impulse at first contact, not a full tick after it.
      // Rapier reports travelled distance along the desired displacement.
      let drop=p.impact;
      const cc=p.physics.controller;
      const hit=cc.numComputedCollisions() ? cc.computedCollision(0) : null;
      if (hit && hit.normal1.y>.71) {
        // Blend the leading contact with the final wheel plane. Ignore
        // capsule side contacts on a step or on the rim of a rail.
        const n=hit.normal1;
        const first=-Math.atan((n.x*Math.sin(p.skateDir)+n.z*Math.cos(p.skateDir))/n.y);
        if(Math.abs(first-slope)<.17) slope=(first+slope)*.5;
        const travel=Math.hypot(p.move.x,p.move.y,p.move.z);
        drop-=gravity*Ae.fixedDt*(1-clamp(hit.toi/Math.max(.00001,travel)));
      }
      // Absorb the normal component, carry the tangent through a downslope.
      // Keep an arcade safety margin on a steep uphill catch.
      // A sloping bank constrains only the velocity along its normal.
      // Across the fall line let the trucks shear, avoiding a false hard
      // landing when a drop is partly carried down the side of the bowl.
      const cross=Math.tan(p.crossGrade);
      p.impact=Math.max(0,(drop+speed*Math.tan(slope))/Math.hypot(1,Math.tan(slope),cross));
      speed=clamp(speed*Math.cos(slope)-drop*Math.sin(slope),speed*.62,$t.top);
    }
    const angle = wrap(p.facing-p.skateDir);
    const reverse = Math.abs(angle)>Math.PI/2;
    if (reverse) p.fakie = !p.fakie;
    p.landingYaw = reverse ? angle - Math.sign(angle)*Math.PI : angle;
    p.landingError = Math.abs(p.landingYaw);
    const slip = Math.sin(p.landingYaw);
    const hard = clamp((p.impact-8.6)/7);
    const loss = .29*slip*slip + hard*(.04+.08*Math.abs(slip));
    p.skateSpeed = speed*(1-loss);
    p.facing = p.skateDir;
    p.lastY=p.pos.y;
    p.popSpeed = p.takeoffGrade = p.rampPeak = p.rise = 0;
    p.recover = p.impact>$t.push.minImpact ? .11+.12*hard+.08*Math.abs(slip) : 0;
    if (!vert) {p.safe.x=p.pos.x; p.safe.y=p.pos.y; p.safe.z=p.pos.z;}
  }

  // Give a straight, held grind approach enough run-up for a real pop.
  // Probe only the short path the wheels will cover on their way up.
  // Power slides alongside a rail and already airborne tricks stay free.
  function railApproach(p,input,edges) {
    if(!p.grounded || p.crouching || input.btn?.a || p.skateSpeed<4 ||
       (input.sim ? input.moveY<-.28 : p.manual || input.moveY<.3) ||
       Math.abs(input.moveX)>.34) return;
    const s=Math.sin(p.skateDir), c=Math.cos(p.skateDir);
    const probe=p.grind.probe??={};
    const look=.18*p.skateSpeed;
    if(!edges.find(probe,p.pos.x+s*look,p.feetY,p.pos.z+c*look,s,c,false))return;
    const e=probe.edge;
    const x=e.x+probe.t*e.dx-p.pos.x, z=e.z+probe.t*e.dz-p.pos.z;
    const rise=e.y+e.dy*probe.t-p.feetY;
    const start=probe.dir>0?0:e.length;
    const gap=(e.x+start*e.dx-p.pos.x)*s+(e.z+start*e.dz-p.pos.z)*c;
    if(e.length<3 || Math.abs(e.dx*s+e.dz*c)<.8 || rise<.17 ||
       Math.abs(x*c-z*s)>.32 || gap<.15*p.skateSpeed+.08) return;
    p.popV=Math.sqrt(2*gravity*(rise+.075));
  }
  function releaseRail(p,dt) {
    const rail=p.grind;
    if(!rail.yaw) return;
    if(!rail.exit) rail.from=rail.yaw;
    rail.exit=(rail.exit||0)+dt;
    const t=clamp(rail.exit/.199);
    rail.yaw=rail.from*(1-t*t*(3-2*t));
  }

  // A parallel catch can be centred over either hanger. A definite half
  // stick selects it. Ignore a flick passing through centre on a pop-out.
  function railTrim(rail,input,entering,dt) {
    const wanted=(!rail.across && input.sim && !input.btn?.a) ? Math.sign(input.simManual||0) : 0;
    if (entering) {
      rail.axle=wanted;
      rail.trimTime=0;
      rail.change=null;
    } else if (wanted===rail.axle || input.btn?.a || input.simPop) {
      rail.trimTime=0;
    } else {
      rail.trimTime+=dt;
      // The input sampler has already waited nine ticks for a half stick.
      if (rail.trimTime>=(wanted ? .03 : .115)) {
        if (rail.distance>=$t.grind.minLength) {
          rail.change={name:rail.title,points:railPoints(rail)};
        }
        rail.axle=wanted;
        rail.trimTime=rail.distance=0;
      }
    }
    rail.title=rail.across ? 'Boardslide' : rail.axle>0 ? '5-0 Grind' :
      rail.axle<0 ? 'Nosegrind' : '50-50 Grind';
  }
  function railPoints(rail) {
    return rail.distance*$t.grind.pointsPerMeter*(rail.across ? 1.25 : rail.axle ? 1.18 : 1);
  }
  // Heading is the chord between the trucks. Integrate along the actual
  // centre line, then ease onto the next tangent before reaching the seam.
  function railTangent(rail,edges,yaw,slope) {
    const e=rail.edge, dir=rail.dir, end=dir>0?e.length:0;
    const d=Math.abs(end-rail.t), radius=$t.posture.axle;
    if (d<radius && rail.aheadOf!==e) {
      const probe=rail.nextProbe??={};
      rail.aheadOf=e;
      rail.turn=rail.bend=0;
      if (edges.find(probe,e.x+end*e.dx,e.y+end*e.dy,e.z+end*e.dz,
        e.dx*dir,e.dz*dir,true)) {
        const to=probe.edge;
        rail.turn=wrap(Math.atan2(to.dx*probe.dir,to.dz*probe.dir)-yaw);
        rail.bend=Math.atan(to.dy*probe.dir)-slope;
      }
    }
    if (rail.lastEdge && rail.lastEdge!==e) {
      rail.turned=wrap(rail.path-yaw);
      rail.bent=rail.pathGrade-slope;
    }
    rail.path=yaw;
    rail.pathGrade=slope;
    rail.lastEdge=e;
    const back=.5*clamp(1-(e.length-d)/radius);
    const front=.5*clamp(1-d/radius);
    rail.angle=yaw+rail.turned*back+rail.turn*front;
    rail.grade=slope+rail.bent*back+rail.bend*front;
  }

  // Enter lengthwise for a truck grind, or turn the deck across the rail
  // for an oblique approach. Keep the velocity tangent to the actual edge.
  function grind(p, input, dt) {
    const rail=p.grind, cfg=$t.grind, edges=p.physics.edges;
    rail.cooldown=Math.max(0,rail.cooldown-dt);
    if (!input.btn?.y || p.popV>0 || p.skateSpeed<cfg.minSpeed || p.vel.y>0 || rail.cooldown) {
      if (rail.edge) rail.stop();
      return false;
    }
    const entering = !rail.edge;
    if (entering) {
      if (!edges.find(rail,p.pos.x,p.feetY,p.pos.z,
          Math.sin(p.skateDir),Math.cos(p.skateDir),false)) {
        railApproach(p,input,edges);
        return false;
      }
      const e=rail.edge;
      const drop=p.feetY-e.y-e.dy*rail.t;
      if(!p.grounded && drop>.055-p.vel.y*dt) {
        rail.edge=null;
        return false;
      }
      // Do not skip the remaining distance to a rail end. Start the
      // approach at the projection on the extended centre line.
      rail.before=Math.min(0,rail.dir*((p.pos.x-e.x)*e.dx+(p.pos.z-e.z)*e.dz-rail.t));
    }
    const slope=rail.edge.dy*rail.dir;
    const drag=entering ? 1 : rail.across ? 1.68 : rail.axle ? 1.13 : 1;
    let speed=clamp(p.skateSpeed-(cfg.friction*drag+gravity*.56*slope)*dt,0,$t.top);
    rail.before+=speed*dt;
    if (!rail.advance(edges,Math.max(0,rail.before))) { rail.stop(); return false; }
    rail.before=Math.min(0,rail.before);
    const e=rail.edge, dx=e.dx*rail.dir, dz=e.dz*rail.dir;
    const path=Math.atan2(dx,dz), pitch=Math.atan(e.dy*rail.dir);
    if (entering) {
      rail.aheadOf=rail.lastEdge=null;
      rail.turn=rail.bend=rail.turned=rail.bent=0;
    }
    railTangent(rail,edges,path,pitch);
    const yaw=rail.angle;
    const x=e.x+e.dx*rail.t+dx*rail.before, z=e.z+e.dz*rail.t+dz*rail.before;
    const y=e.y+e.dy*rail.t+Df+.025;
    let reverse=false;
    if (entering) {
      const approach=wrap(p.skateDir-yaw);
      let deck=wrap(p.facing-yaw);
      reverse = Math.abs(deck)>Math.PI/2;
      if (reverse) deck -= Math.sign(deck)*Math.PI;
      const side = Math.abs(Math.sin(deck))>.36 ? Math.sign(Math.sin(deck)) : 0;
      rail.across = side;
      rail.from = deck;
      rail.time = rail.exit = rail.distance = 0;
      rail.balance = .12*Math.sin(approach);
      rail.drift = .19*(Math.sign(approach)||1);
      rail.offsetX = p.pos.x + Math.sin(p.skateDir)*speed*dt - x;
      rail.offsetZ = p.pos.z + Math.cos(p.skateDir)*speed*dt - z;
      rail.offsetY = clamp(p.pos.y-y,-.65,.36);
      // Dissipate speed across the bar. The along-rail component carries
      // the rider forward, including momentum from a downhill transfer.
      const normal=Math.max(0,-p.vel.y*Math.cos(pitch)+speed*Math.sin(pitch));
      rail.arrival=clamp(normal/9,0,1);
      const sideways=Math.sin(approach);
      speed*=1-(input.sim ? .31 : .12)*sideways**2-.036*rail.arrival**2;
      if(!p.grounded) speed=clamp(speed-Math.sin(pitch)*normal*.46,speed*.73,$t.top);
    }
    rail.time+=dt;
    const steer = rail.time>.18 ? input.moveX : 0;
    const curve=wrap(yaw-p.skateDir);
    if (!entering) rail.drift+=clamp(curve,-.28,.28)*speed*.115;
    rail.drift += (rail.balance*(rail.axle?2.75:2.35) + steer*4.4)*dt;
    rail.drift *= Math.exp(-1.68*dt);
    rail.balance += rail.drift*dt;
    if (Math.abs(rail.balance)>1) {
      p.facing -= Math.sign(rail.balance)*.22;
      rail.stop();
      return false;
    }
    const w=1-clamp(rail.time/.125), remain=w*w*(3-2*w);
    const target=p.move;
    target.x=x+rail.offsetX*remain;
    target.y=y+rail.offsetY*Math.max(0,1-rail.time/.097)**2;
    target.z=z+rail.offsetZ*remain;
    if (!p.physics.clearForBoard(target)) {
      if(rail.offsetY<0 && p.physics.clearForBoard(p.pos)) {
        // A very late catch at the end post can only advance once the
        // trucks have cleared it. Keep the vertical arc and shorten the
        // horizontal part of the step instead of warping onto the bar.
        const moveX=target.x-p.pos.x, moveZ=target.z-p.pos.z;
        let fraction=1;
        do {
          fraction=fraction>.13?.5*fraction:0;
          target.x=p.pos.x+moveX*fraction;
          target.z=p.pos.z+moveZ*fraction;
        } while(fraction && !p.physics.clearForBoard(target));
        rail.before-=Math.max(0,(1-fraction)*(moveX*dx+moveZ*dz));
      } else {
        target.y=y;
        rail.offsetY=0;
      }
      if (!p.physics.clearForBoard(target)) {rail.stop();return false;}
    }
    if (!p.grounded) {
      p.landCount++;
      p.impact=Math.max(0,-p.vel.y*Math.cos(pitch)+speed*Math.sin(pitch));
      p.landingError=0;
    }
    clearTires(p);
    railTrim(rail,input,entering,dt);
    p.contactLoad=rail.arrival*Math.exp(-10*rail.time);
    if (reverse) p.fakie = !p.fakie;
    const u=clamp(rail.time/.165);
    rail.yaw=rail.from+(rail.across*Math.PI/2-rail.from)*u*u*(3-2*u);
    if(!rail.before) rail.distance+=speed*dt;
    p.skateSpeed=p.speed=speed;
    p.skateDir=p.facing=yaw;
    p.grade=rail.grade;
    p.launchGrade=p.touchTime=p.touchGrade=p.rampPeak=p.rise=0;
    p.lastY=target.y;
    p.crossGrade=p.slip=p.pumpDrive=p.pumpLoad=p.storeDrop=p.storeTurn=p.returnImpulse=0;
    p.pushT=p.steer=p.braking=p.landingYaw=p.spinRate=p.airTurnT=p.blocked=p.popSpeed=p.takeoffGrade=0;
    p.grounded=true; p.state='idle';
    p.vel.x=Math.sin(yaw)*speed; p.vel.z=Math.cos(yaw)*speed; p.vel.y=0;
    p.pos.x=target.x; p.pos.y=target.y; p.pos.z=target.z;
    p.physics.playerBody.setNextKinematicTranslation(p.pos);
    return true;
  }
  // A concrete quarter pipe at the dead end of the park. A single
  // profile generates the painted riding surface and the Rapier collision
  // mesh. The board follows that same arc when the bank becomes too steep
  // to climb with the ordinary upright walking capsule.
  const pipe={left:-9.2,right:5.2,start:39.6,radius:1.28,back:41.38};
  function quarter(physics,paint,box,banner) {
    const {left,right,start,radius,back}=pipe;
    const steps=24, base=Ge.deck, lip=start+radius, top=base+radius;
    const vertices=[], indices=[], colors=new Map();
    function point(x,y,z) {
      vertices.push(x,y,-z);
      return vertices.length/3-1;
    }
    function triangle(a,b,c,color) {
      const bucket=colors.get(color) || [];
      bucket.push(a,b,c);
      indices.push(a,b,c);
      colors.set(color,bucket);
    }
    function face(a,b,c,d,color) {
      triangle(a,b,c,color);
      triangle(a,c,d,color);
    }
    const l=point(left,base-.12,start), r=point(right,base-.12,start);
    const lBack=point(left,base-.12,back), rBack=point(right,base-.12,back);
    const section=(z,y)=>[point(left,y,z),point(right,y,z)];
    let prev=section(start,base);
    face(l,r,prev[1],prev[0],oH);
    face(l,lBack,rBack,r,oH);
    triangle(l,prev[0],lBack,oH);
    triangle(r,rBack,prev[1],oH);
    for(let i=1;i<=steps;i++) {
      const t=i*Math.PI/(2*steps), row=section(start+radius*Math.sin(t),top-radius*Math.cos(t));
      const paint=i===steps?Yo:i===steps-1?aH:i===steps-2?oH:i===steps-5?Qb:'#a0abab';
      face(prev[0],prev[1],row[1],row[0],paint);
      triangle(prev[0],row[0],lBack,oH);
      triangle(prev[1],rBack,row[1],oH);
      prev=row;
    }
    const end=section(back,top);
    face(prev[0],prev[1],end[1],end[0],oH);
    triangle(prev[0],end[0],lBack,oH);
    triangle(prev[1],rBack,end[1],oH);
    face(end[1],rBack,lBack,end[0],Yo);
    for(const [color,bucket] of colors) {
      const geo=new Pe;
      geo.setAttribute('position',new ee(vertices,3));
      geo.setIndex(bucket);
      geo.computeVertexNormals();
      paint(geo,color);
    }
    // A round coping, end caps and distance marks share the park draw.
    const center=(left+right)*.5;
    paint(new Qt(.044,.044,right-left+.08,10).rotateZ(Math.PI/2)
      .translate(center,top+.015,-lip),rH);
    for(let i=0;i<24;i++) {
      const color=i%4?Qb:M3;
      paint(new Vt(.11,.015,i%4?.18:.32).translate(left+.30+.60*i,top+.01,-lip-.23),color);
    }
    for(let i=0;i<vertices.length;i+=3) {
      const w=vf(vertices[i],-vertices[i+2]);
      vertices[i]=w.x;
      vertices[i+1]+=Ge.floor;
      vertices[i+2]=w.z;
    }
    physics.addTrimesh(new Float32Array(vertices),new Uint32Array(indices));
    const a=vf(left,lip), b=vf(right,lip), y=Ge.floor+top+.05;
    physics.edges.add(a.x,y,a.z,b.x,y,b.z);
    const anchor=vf(0,start);
    physics.quarter={x:anchor.x,z:anchor.z,y:Ge.floor+base,
      c:Math.cos(Ge.yaw),s:Math.sin(Ge.yaw),yaw:Math.PI+Ge.yaw};
    // The park sign spans the exit instead of sitting across the flight
    // path. Its posts have different lengths because the path slopes down.
    banner(10,5.48,41.5,8.6);
    box(10,4.27,41.5,8.74,.14,.23,Yo,true);
    for(const x of [6.2,13.8]) {
      const base=v1(x,41.5), high=4.24-base;
      box(x,base+.5*high,41.5,.15,high,.15,Yo,true);
      box(x,base+.17,41.5,.24,.34,.24,oH);
      box(x,base+.35,41.5,.24,.035,.24,aH);
    }
  }

  function enterVert(p,input,speed,dt) {
    const q=p.physics.quarter;
    if(p.wallPop) {
      p.popV=p.wallPop;
      p.wallPop=0;
    }
    if(!q||!p.grounded||p.manual||p.slide||p.braking||speed<1.6 ||
       Math.abs(p.feetY-q.y)>.66 || Math.abs(p.pos.x-q.x)>11 || Math.abs(p.pos.z-q.z)>6)
      return false;
    const x=(p.pos.x-q.x)*q.c-(p.pos.z-q.z)*q.s;
    const z=-(p.pos.x-q.x)*q.s-(p.pos.z-q.z)*q.c;
    const angle=wrap(p.skateDir-q.yaw), along=speed*Math.cos(angle);
    const side=-speed*Math.sin(angle);
    if(z>.86 || along<1.5 || Math.abs(angle)>.77 ||
       x<pipe.left+.43 || x>pipe.right-.43) return false;
    const sign=side===0?1:Math.sign(side);
    const room=sign>0 ? pipe.right-.4-x : x-pipe.left-.4;
    if(room<Math.abs(side)*.32) return false;
    if(z+along*dt<0) {
      // The final few frames of the run-in load the same pop at the lip.
      // Turning away immediately releases it as an ordinary street ollie.
      if(p.popV && along>7 && -z<along*.15) {
        p.wallPop=p.popV;
        p.popV=0;
      }
      return false;
    }
    const cross=sign*Math.min(Math.abs(side),room/1.4);
    const inDir=p.skateDir;
    const arc=Math.sign(side||1)*(Math.PI-2*Math.abs(angle));
    // A short ollie can touch the bottom third of the wall above the
    // entry. Start at its actual contact and blend out the capsule offset.
    const h=pipe.radius+q.y+.025-p.feetY;
    const a=z>0?Math.atan2(z,h):z/pipe.radius;
    const offset=z>0?pipe.radius-Math.hypot(z,h):0;
    if(Math.abs(offset)>.25)return false;
    const initial=Math.sqrt(along*along+2*gravity*pipe.radius*(1-Math.cos(Math.max(0,a))));
    clearTires(p);
    p.vert={phase:'up',x,z,t:0,pitch:0,u:along,v:cross,a,offset,
      inDir,outDir:inDir-arc,boost:0,dx:0,dz:0,initial,
      lipPitch:Math.min(1.42,Math.PI/2-Math.abs(angle)),
      rollback:initial*initial<2*gravity*pipe.radius};
    p.blocked=0;
    p.pushT=p.repush=p.pumpDrive=p.storeDrop=p.storeTurn=p.returnImpulse=0;
    p.crossGrade=p.slip=p.steer=p.seam=p.rise=p.rampPeak=p.takeoffGrade=0;
    p.tweakTime=p.spinHeld=0;
    p.spotTurn=null;
    return rideVert(p,input,dt);
  }
  function leaveVert(p) {
    const v=p.vert;
    if(!v) return;
    // On dismount or a new obstacle resume the street controller at its
    // last clear upright capsule position rather than inside the wall.
    p.pos.x+=v.dx;
    p.pos.z+=v.dz;
    p.vert=null;
    p.grounded=false;
    p.vel.y=Math.min(0,p.vel.y);
  }
  function rideVert(p,input,dt) {
    const q=p.physics.quarter, v=p.vert, radius=pipe.radius;
    const lip=Math.PI/2;
    if(v.phase==='up' && p.popV>0) v.boost=p.popV;
    if(v.phase==='down' && p.popV>0) v.exitPop=p.popV;
    p.popV=0;
    let rollTime=dt;
    if(v.phase==='air') {
      rotate(p,input,dt,true);
      v.flight+=dt;
      p.touchTime=Math.max(0,v.duration-v.flight);
      v.t=clamp(v.flight/v.duration);
      const t=clamp((v.t-.06)/.88), turn=t*t*(3-2*t);
      p.skateDir=v.inDir+turn*(v.outDir-v.inDir);
      p.facing=p.skateDir-p.airSpin;
      if(v.flight>=v.duration) {
        // The wheels reach the coping partway through this tick. Integrate
        // the unused fraction down the wall so there is no one-frame stop.
        rollTime=v.flight-v.duration;
        v.phase='down';
        v.u=-Math.max(3,p.popSpeed-.45*v.boost-.13);
        p.impact=.22*p.popSpeed;
        p.touchTime=p.vel.y=p.launchGrade=p.touchGrade=0;
        p.landCount++;
        p.grounded=true;
        land(p,Math.hypot(v.u,v.v),true);
        v.u=-Math.sqrt(Math.max(2,p.skateSpeed*p.skateSpeed-v.v*v.v));
      }
    }
    if(v.phase!=='air') {
      // Split the gravity step across the arc. On an under-speed run,
      // reverse at the actual stall point and come down riding fakie.
      const half=.5*gravity*rollTime;
      v.u-=half*Math.sin(Math.max(0,v.a));
      v.a+=v.u*rollTime/radius;
      v.u-=half*Math.sin(Math.max(0,v.a));
      if(v.phase==='up' && v.u<0) {
        v.phase='down';
        p.fakie=!p.fakie;
        v.rollback=true;
      }
      const up=v.phase==='up';
      if(v.rollback) {
        const t=v.t=clamp(.5-.5*v.u/v.initial);
        const turn=wrap(v.outDir-v.inDir-Math.PI);
        p.skateDir=p.facing=v.inDir+turn*t*t*(3-2*t)+(up?0:Math.PI);
      }
      p.pumpLoad+=ease((up?.86:.22)-p.pumpLoad,17,dt);
      p.pumpDrive+=ease((up?0:.91)-p.pumpDrive,15,dt);
      if(v.a>=lip && up && !v.rollback) {
        // Cross the last few centimetres of the arc, then spend the rest
        // of this tick in flight along the vertical tangent.
        const over=(v.a-lip)*radius;
        const atLip=Math.sqrt(v.u*v.u+2*gravity*over);
        v.flight=Math.min(dt,2*over/Math.max(.01,atLip+v.u));
        v.a=lip;
        v.phase='air';
        const side=Number(!!input.btn?.rb)-Number(!!input.btn?.lb);
        if(side && side*(v.outDir-v.inDir)>0 && Math.abs(v.outDir-v.inDir)>2.7)
          v.outDir-=side*2*Math.PI;
        p.popSpeed=clamp(atLip+.57*v.boost+.72,3.8,16);
        p.launchGrade=v.lipPitch;
        p.touchGrade=-v.lipPitch;
        v.duration=2*p.popSpeed/gravity;
        p.touchTime=v.duration-v.flight;
        v.t=v.flight/v.duration;
        p.airSpin=p.spinRate=p.airTurnT=p.pumpLoad=p.pumpDrive=p.lipGrace=0;
        p.grounded=false;
        if(v.boost) p.ollies++;
      }
      p.skateSpeed=Math.hypot(v.u,v.v);
      if(v.a<=0 && !up) {
        p.vert=null;
        p.lastY=q.y+Df+.025;
        p.pushGap=.24;
        if(v.exitPop) {
          p.queuedPop=v.exitPop;
          p.queuedNollie=p.nollie;
        }
      }
    }
    let height;
    if(v.phase==='air') {
      height=radius+v.flight*(p.popSpeed-.5*gravity*v.flight);
      v.pitch=v.lipPitch*Math.cos(v.t*Math.PI);
      v.z=radius;
      p.vel.y=p.popSpeed-gravity*v.flight;
    } else {
      v.offset*=Math.exp(-20*dt);
      height=radius-(radius-v.offset)*Math.cos(Math.max(0,v.a));
      v.z=(radius-v.offset)*Math.sin(v.a);
      v.pitch=(v.phase==='up'?1:-1)*Math.min(1.42,
        Math.asin(Math.sin(Math.max(0,v.a))*Math.sin(v.lipPitch)));
    }
    p.grade=v.pitch;
    const left=pipe.left+.37, right=pipe.right-.37;
    const limit=v.v<0?v.x-left:right-v.x;
    v.v=Math.sign(v.v)*Math.min(Math.abs(v.v),Math.max(0,limit*4));
    v.x+=v.v*dt;
    const x=q.x+v.x*q.c-v.z*q.s, z=q.z-v.x*q.s-v.z*q.c;
    const y=q.y+height+Df+.025;
    // At steep angles keep the capsule on the rider's side of the
    // concrete. The render and wire positions are the wheel contact.
    const shift=(qt.radius+.06)*Math.sin(Math.max(0,v.a));
    const target=p.move;
    target.x=x+q.s*shift; target.y=y; target.z=z+q.c*shift;
    if(!p.physics.clearForBoard(target)) {
      leaveVert(p);
      return false;
    }
    v.dx=q.s*shift; v.dz=q.c*shift;
    p.vel.x=(x-p.pos.x)/dt;
    p.vel.z=(z-p.pos.z)/dt;
    p.pos.x=x; p.pos.y=y; p.pos.z=z;
    p.speed=p.skateSpeed;
    p.state=p.grounded?'idle':p.vel.y>0?'jump':'fall';
    p.physics.playerBody.setNextKinematicTranslation(target);
    return true;
  }
  return {clearTires,quarter,pipe,enterVert,rideVert,leaveVert,gravity, charge, manual, balanceInput, grab, roll, prepareMove, movement, support, snapDepth, deflect, crest, launch, forecast, rotate, land, grind, releaseRail, railPoints};
}

export function improveSkate(source) {
  function edit(before, after) {
    const at = source.indexOf(before);
    if (at < 0 || at !== source.lastIndexOf(before)) throw Error('Skate version mismatch: '+before);
    source = source.replace(before, () => after);
  }
  function block(from, until, text, limit) {
    const i=source.indexOf(from), j=source.indexOf(until,i);
    if (i<0 || j<=i || j-i>limit) throw Error('Skate block changed: '+from);
    edit(source.slice(i,j),text);
  }
  edit('I(-2,Ge.deck+1.91,41.5,14.6)','SkateRide.quarter(a,M,k,I)');
  edit('stopSkate(){this.player.skating&&(', 'stopSkate(){this.player.skating&&(SkateRide.leaveVert(this.player),');
  edit('this.stepSkate(t,s);return', 'this.stepSkate(t,s);this.airAge=this.grounded?0:this.airAge+s;return');
  edit('this.flipBuf.t-=t','this.flipBuf.t-=e.wallPop||e.vert?.phase==="up"||e.vert?.exitPop?0:t');
  const rolling='onWheels=false;wheelLift=0;contactLoad=0;truckFront=0;truckRear=0;touchBank=0;touchLift=0;airAge=0;wallPop=0;spinHeld=0;tweakTime=0;pushFoot=0;nextFoot=0;heldFoot=0;nollie=false;queuedNollie=false;pushGap=0;pushDuration=.59;pushPlant=.27;pushRelease=.67;pushStartSpeed=0;crossGrade=0;slip=0;skidLoad=0;pumpLoad=0;pumpDrive=0;storeDrop=0;storeTurn=0;returnImpulse=0;vert=null;';
  edit('class uY{','const SkateRide=('+createSkateRide.toString()+')();class uY{'+rolling+'braking=0;takeoffGrade=0;lipGrace=0;queuedPop=0;rise=0;rampPeak=0;lastY=0;touchTime=0;touchGrade=0;launchGrade=0;spotTurn=null;seam=false;rampDir={x:0,y:0,z:0};touchNormal={x:0,y:1,z:0};');
  edit('resetRide(){this.grind.edge=null','resetRide(){this.vert=null,this.wallPop=this.tweakTime=this.spinHeld=this.airAge=this.pushGap=this.skidLoad=this.slip=this.crossGrade=this.pumpLoad=this.pumpDrive=this.storeTurn=this.storeDrop=this.returnImpulse=0,this.seam=false,this.spotTurn=null,SkateRide.clearTires(this),this.lastY=this.pos.y,this.touchTime=this.touchGrade=this.launchGrade=this.rampPeak=this.rise=this.braking=this.takeoffGrade=this.lipGrace=this.queuedPop=this.grind.yaw=this.grind.balance=0,this.grind.edge=null');
  edit('this.vert=null,this.wallPop=', 'this.vert=null,this.pushFoot=this.nextFoot=this.heldFoot=0,this.nollie=this.queuedNollie=false,this.wallPop=');
  edit('pushKick:2.8,handling:{steerRate:10,centerRate:15,scrub:.075,skidMin:2.3,skidTurn:.48',
       'pushKick:5.79,handling:{steerRate:24,centerRate:29,scrub:.095,skidMin:2.3,skidTurn:1.18');
  edit('slideGrip:3.8,grip:19},push:{plant:.29,release:.64','slideGrip:4.7,grip:18},push:{plant:.22,release:.6');
  edit('pushTime:.6,max:10,top:17','pushTime:.46,max:13.4,top:19');
  edit('charge:.65,autoFrom:1.2,crouchAccel:2.2,brake:9','charge:.36,autoFrom:1.8,crouchAccel:6.5,brake:14.5');
  edit('ollieMin:.8,ollieMax:2.1','ollieMin:.645,ollieMax:1.76');
  edit('turn:2.8,turnFast:1.5','turn:4.05,turnFast:2.28');
  edit('roll:.22,drag:.004,brake:7,slide:9','roll:.16,drag:.0027,brake:7,slide:11.8');
  edit('thps:{buffer:.15','thps:{buffer:.21');
  block('skateFlight(){this.rayFrom.x=this.pos.x','grind=new qj;',
        'skateFlight(){return this.touchTime}',420);
  block('stepGrind(t,e){const s=this.grind','stepSkate(t,e){const s=$t','',1600);
  edit('if(this.slide=this.skidStart=!1,this.stepGrind(!!t.btn?.y,e))return;',
       'if(this.slide=this.skidStart=!1,this.vert&&SkateRide.rideVert(this,t,e)||SkateRide.grind(this,t,e))return;SkateRide.releaseRail(this,e);');
  block('const l=s.handling;if(this.grounded){const g=!!t.btn?.lt', 'const c=this.physics.controller;',
    'if(this.grounded)n=SkateRide.roll(this,t,e,r);else SkateRide.rotate(this,t,e);if(SkateRide.enterVert(this,t,n,e))return;if(this.popV>0&&(this.grounded||this.lipGrace)||this.grounded&&SkateRide.crest(this,t,n))n=SkateRide.launch(this,n);SkateRide.prepareMove(this,n,e);',3400);
  edit('this.blocked=0;const g=o&&d.y>0?', 'this.blocked=0;n=SkateRide.deflect(this,d,f,u,n);const g=o&&d.y>0?');
  edit('this.grounded&&(o||(this.impact=Math.max(0,-this.vel.y)),this.vel.y=0,!o)',
       'this.grounded&&(o||(this.impact=-this.vel.y),this.vel.y=0,!o)');
  // Rapier can lift the capsule over a seam or kerb but omit its last
  // grounded flag for one tick. A positive step against a downward wish
  // is support, not a jump. Actual launches already cleared grounded.
  edit('const d=c.computedMovement();this.grounded=c.computedGrounded()&&this.vel.y<=0',
       'const d=SkateRide.movement(this,c,t.sim);this.grounded=SkateRide.support(this,c,d)');
  edit('this.vel.y>0?c.disableSnapToGround():c.enableSnapToGround(qt.stepHeight)',
       'this.vel.y>0?c.disableSnapToGround():c.enableSnapToGround(SkateRide.snapDepth(this,e))');
  block('const g=this.facing-this.skateDir,m=Math.atan2','}this.state=this.grounded?"idle":this.vel.y>0?',
        'SkateRide.land(this,n)',720);
  edit('SkateRide.land(this,n)}this.state=', 'SkateRide.land(this,n)}SkateRide.forecast(this,e);this.state=');
  block('if(e.grounded){if(u)this.skateCharge+=t;', 'if(e.crouching=e.grounded&&u,',
        'SkateRide.charge(this,u,t);',430);
  edit('h.ollie(),this.airFrom=n.entries.length,',
       'h.ollie(),this.airFrom=n.entries.length,e.nollie&&n.add(yr.nollie.name,yr.nollie.points),');
  edit('!e.grounded&&!this.skateGrab&&!h.busy&&h.start(m,!0,e.skateFlight())',
       '!e.grounded&&!this.skateGrab&&!h.busy&&e.skateFlight()>=yr[m].time*.62&&h.start(m,!0,e.skateFlight()-.035)');
  edit('this.skateGrab&&!e.grounded&&this.endGrab(),this.manualIn.step(t,d,f,e.grounded)',
       'SkateRide.grab(this,r,d,f,t),SkateRide.manual(this,d,f,t)');
  edit('this.balance.step(t,f,n.balances-1)', 'this.balance.step(t,SkateRide.balanceInput(this,f),n.balances-1)');
  edit('h.busy&&h.kind&&n.add(yr[h.kind].name,yr[h.kind].points)',
       'h.busy&&h.kind&&h.t>=$t.flip.catch&&n.add(yr[h.kind].name,yr[h.kind].points)');
  edit('const m=Math.round(Math.abs(e.airSpin)/Math.PI)*180;',
       'const m=e.landingError<.66?Math.round(Math.abs(e.airSpin)/Math.PI)*180:0;');
  edit('n.settle=e.landingYaw,this.avatar.yawOffset=i?',
       'n.settle=e.landingYaw+(e.grind.yaw||0),this.avatar.yawOffset=i?');
  // Send deck heading through the normal player heading channel. Even older
  // clients see the boardslide. The extra FX flag opens the arms on new clients.
  edit('i.facing=s.facing,i.state=s.state,i.speed=s.speed',
       'i.facing=s.facing+(s.skating?s.grind.yaw||0:0),i.state=s.state,i.speed=s.speed');
  edit('(this.player.skating?64:0)|(this.outfitOn?128:0)',
       '(this.player.skating?64|(this.player.grind.edge?32768:0):0)|(this.outfitOn?128:0)');
  edit('t.fx&32767:0,s.radio=', 't.fx&65535:0,s.radio=');
  edit('BermudaMotion.skatePose(n,e,t.src.speed),s.yawOffset=',
       'BermudaMotion.skatePose(n,e,t.src.speed,!!(t.fx&32768)),s.yawOffset=');
  edit('n.add("50-50 Grind",e.grind.distance*$t.grind.pointsPerMeter)',
       'n.add(e.grind.title||"50-50 Grind",SkateRide.railPoints(e.grind))');
  edit('if(e.grind.edge?(this.endManual(),',
       'if(e.grind.change){n.add(e.grind.change.name,e.grind.change.points);e.grind.change=null}if(e.grind.edge?(this.endManual(),');
  edit('this.skateManual*(1+this.balance.value*this.skateManual*.5)-n.manual',
       '(e.grind.edge?(e.grind.axle||0)*.91:this.skateManual*(1+this.balance.value*this.skateManual*.5))-n.manual');
  edit('e.grind.edge?"50-50 Grind":this.combo.active?',
       'e.grind.edge?e.grind.title:this.skateGrab?this.skateGrab.name:this.combo.active?');
  edit('this.skateManual!==0?this.balance.value:null,this.skateBailT>0',
       'e.grind.edge?e.grind.balance:this.skateManual!==0?this.balance.value:null,this.skateBailT>0');
  edit('this.landSquash>.15?e.cleanLanding?1:-1:0),!i)return;',
       'this.landSquash>.15?e.cleanLanding?1:-1:0,!!e.grind.edge),!i)return;');
  edit('update(t,e,s,i,n,o,r,l){if(e?l?(this.landing=', 'update(t,e,s,i,n,o,r,l,rail){if(e?l?(this.landing=');
  edit('const u=i!==null;this.bal.style.display=u?',
       'const u=i!==null;if(this.horizontal!==rail){this.horizontal=rail;const css=this.bal.style;css.transform=rail?"translate(-50%,-50%) rotate(90deg)":"none";css.left=rail?"50%":"60%";css.top=rail?"25%":"24%"}this.bal.style.display=u?');
  edit('W anschieben · Leertaste / A Ollie · J / X Flip · K / Y + Seite Slide · F / B absteigen',
       'W anschieben · Leer / A Ollie · J / X Flip · H / RT Grab · K / Y Grind · F / B absteigen');
  return source;
}

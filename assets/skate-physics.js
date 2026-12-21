// The city uses a 60 Hz kinematic character controller. Keep the existing
// collision world, input mapping, combo system and network snapshot format.
function createSkateRide() {
  const gravity = 21.6;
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
    if (rider.grounded || !buttons.rt || game.skateTricks.busy || buttons.y ||
        (rider.vel.y < -2 && rider.skateFlight() < .13)) {
      if (game.skateGrab) game.endGrab();
      return;
    }
    // Hold one target until release, even if the player steers mid-grab.
    if (!game.skateGrab) {
      const index = y > .48 ? 3 : y < -.48 ? 4 : x < -.48 ? 1 : x > .48 ? 2 : 0;
      game.skateGrab = grabs[index];
    }
    game.grabT += dt;
  }

  function charge(game, down, dt) {
    const p = game.player;
    if (p.grounded) {
      p.lipGrace = .085;
      if (p.queuedPop > 0) {
        p.pop(p.queuedPop);
        p.queuedPop = 0;
        game.skateCharge = 0;
        return;
      }
    } else {
      p.lipGrace = Math.max(0, p.lipGrace-dt);
      if (p.vel.y > 0) p.lipGrace = 0;
    }
    if (down && (p.grounded || p.lipGrace || p.vel.y < -1)) {
      game.skateCharge = Math.min($t.thps.charge, game.skateCharge + dt);
    } else if (!down && game.skateCharge > 0) {
      const q = clamp(game.skateCharge / $t.thps.charge);
      const height = $t.ollieMin + ($t.ollieMax - $t.ollieMin) * q * (2-q);
      const pop = Math.sqrt(2 * gravity * height);
      if (p.grounded || p.lipGrace) p.popV = pop;
      else if (p.vel.y < 0 && p.skateFlight() < .105) p.queuedPop = pop;
      game.skateCharge = 0;
    } else game.skateCharge = 0;
  }

  // Preserve the vertical component of the run-in when the rear truck leaves
  // a transition. Flat pavement, isolated curb edges and rails get no extra lift.
  function sampleSlope(p, dt) {
    const angle = p.grade = p.skateGrade(p.pos.x,p.feetY,p.pos.z,p.skateDir);
    p.takeoffGrade += ease(angle-p.takeoffGrade,angle>p.takeoffGrade?15:9,dt);
    const rolling = Math.abs(angle) < .035 ? 0 : Math.sin(angle);
    return -gravity * rolling * (angle > 0 ? .73 : .84);
  }
  // The foot push follows the actual animation contact window. At the start
  // of a stroke, carry a small part of the rider's weight onto the front
  // truck immediately. The remainder arrives when the back foot hits ground.
  function push(p, v, dt) {
    if (p.pushT <= 0) {
      p.pushT = $t.pushTime;
      p.pushes++;
      const kick = Math.min($t.max-v, $t.pushKick * Math.max(.19,1-(v/$t.max)**2));
      const start = kick * .21;
      p.kick = kick - start;
      v += start;
    }
    const last = p.pushT;
    p.pushT = Math.max(0,last-dt);
    return v + p.kick * (r4(p.pushT)-r4(last));
  }

  function roll(p, input, dt, wasSliding) {
    const cfg = $t.handling, x = input.moveX, y = input.moveY;
    const coast = !!input.btn?.lt;
    const power = input.btn?.y && !p.grind.cooldown && !p.manual && !p.crouching && !p.popV;
    const side = Math.abs(x) > (wasSliding ? .27 : .42);
    const brake = !p.crouching && !p.manual ? Math.max(clamp((-y-.28)/.65),power && y<=.3 ? 1 : 0) : 0;
    let v = p.skateSpeed;
    const forward = !coast && y>.26;
    if (power && side && v>(wasSliding ? 1.2 : cfg.skidMin)) {
      p.slide = true;
      p.skidStart = !wasSliding;
      p.slideSide = x>0 ? -1 : 1;
    }
    p.recover = Math.max(0,p.recover-dt);
    p.landingYaw *= Math.exp(-14*dt);
    const gain = sampleSlope(p,dt);
    const pushing = forward || (!coast && v>$t.thps.autoFrom);
    const tuck = p.crouching && pushing;
    const canPush = !coast && !brake && !p.slide && !p.manual && !p.crouching && !p.popV;
    if (!canPush) p.pushT=0;
    else if (p.pushT || (pushing && !p.recover && v < $t.max*(forward?.955:.55)))
      v = push(p,v,dt);
    if (tuck) v += clamp((1-v/($t.max+1.35))*2) * $t.thps.crouchAccel * dt;
    const pace = clamp(v/$t.max);
    // Holding forward through a speed check now produces a short carve drift.
    // Pull back for a full stop. Grind lock always takes priority on a rail.
    const drag = p.slide ? $t.slide*(forward?.49:1)*(.68+.48*pace) : $t.thps.brake*brake;
    p.braking = p.slide ? (forward?.55:1) : brake;
    v -= dt*(drag + $t.roll + $t.drag*v*v*(tuck?.5:1));
    v += gain*dt;
    // Don't rotate by 180 degrees if an uphill gradient momentarily beats
    // the initial kick. The next stroke can start as soon as the foot returns.
    v = clamp(v,0,$t.top);

    // Two time scales: turn the front truck with the stick, then bring the
    // velocity onto that heading. The tail slides farther at high speed.
    const target = clamp(x/.94,-1,1);
    const rate = !target ? cfg.centerRate : p.steer*target<0 ? 31 : cfg.steerRate-6*pace;
    p.steer += ease(target-p.steer,rate,dt);
    const yaw = $t.turn + ($t.turnFast-$t.turn)*pace;
    const turn = p.manual ? .62 : p.slide ? cfg.skidTurn : tuck ? .89 : 1;
    if (v>.1 || (target && !brake)) p.facing -= p.steer*yaw*turn*dt;
    const grip = p.slide ? cfg.slideGrip+(1-pace)*4 : cfg.grip+(1-pace)*19;
    const slip = clamp(wrap(p.facing-p.skateDir),-.52,.52);
    p.skateDir = p.facing-slip*Math.exp(-grip*dt);
    if (!p.slide) v -= v * cfg.scrub*dt*pace*p.steer**2;
    p.airTurnT = p.spinRate = 0;
    return v;
  }

  // Rapier can occasionally return a zero horizontal step on perfectly flat
  // ground when the capsule is exactly at its skin offset. Retry only if all
  // reported contacts are floor, the road continues at the same height and a
  // sweep of the whole capsule clears the missing part of the movement.
  function movement(p, controller) {
    const step = controller.computedMovement(), wish = p.move;
    if (!p.grounded || Math.abs(step.y)>.01 || Math.abs(p.grade)>.035 ||
        step.x**2+step.z**2 >= .81*(wish.x**2+wish.z**2)) return step;
    const count = controller.numComputedCollisions();
    if (!count) return step;
    for (let i=0; i<count; i++)
      if (controller.computedCollision(i).normal1.y < .99) return step;
    const physics=p.physics, probe=p.rayFrom;
    probe.x=p.pos.x+wish.x; probe.y=p.feetY+.1; probe.z=p.pos.z+wish.z;
    const gap=physics.castRay(probe,p.rayDown,.15);
    if (Math.abs(gap-.12)>.009) return step;
    probe.x=wish.x; probe.y=step.y; probe.z=wish.z;
    if (physics.world.castShape(p.pos,physics.upright,probe,physics.playerCollider.shape,
        .005,1,true,undefined,undefined,physics.playerCollider,physics.ignoreBody??undefined))
      return step;
    step.x=wish.x; step.z=wish.z;
    return step;
  }

  // On a glancing hit, point the wheels down the available path instead of
  // losing speed against the same fence or facade on every simulation step.
  function deflect(p, step, wish, actual, speed) {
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
    const angle = clamp(p.takeoffGrade-.055,0,.62);
    const up = Math.min(4.45, speed * Math.sin(angle) * .92);
    p.popSpeed = p.vel.y = p.popV + up;
    p.grounded = false;
    p.ollies++;
    p.airSpin = p.pushT = p.takeoffGrade = p.lipGrace = p.popV = 0;
    return Math.sqrt(Math.max(0,speed*speed-up*up));
  }

  function rotate(p, input, dt) {
    const buttons = input.btn, cfg = $t.thps;
    p.steer = p.braking = 0;
    const turn = buttons?.rt || buttons?.x ? 0 : input.moveX;
    p.airTurnT = Math.abs(turn)>.5 ? p.airTurnT+dt : 0;
    const shoulder = Number(!!buttons?.rb) - Number(!!buttons?.lb);
    // Let a short tap or light analog input correct the approach to a rail.
    // Only a committed turn builds spin. A flick or grab chooses a trick
    // without pulling the landing line sideways.
    const commit = clamp((p.airTurnT-cfg.spinDelay)/.1);
    const steer = shoulder ? 0 : turn * (1-commit) * .84 * dt;
    p.skateDir -= steer;
    p.facing -= steer;
    const drive = turn * commit + shoulder*cfg.spinFast;
    let rate = drive * $t.airSpin;
    // Once the stick is released, settle into the nearest rideable half-turn
    // only if the skater already has enough angular momentum to reach it.
    if (!drive && Math.abs(p.airSpin)>.02) {
      const forecast = p.airSpin + p.spinRate * .055;
      const delta = Math.round(forecast/Math.PI)*Math.PI - p.airSpin;
      if (Math.abs(delta - p.spinRate*.055)<.66) rate=clamp(delta*13,-7,7);
    }
    p.spinRate += ease(rate-p.spinRate,drive?18:26,dt);
    p.facing -= p.spinRate*dt;
    p.airSpin += p.spinRate*dt;
  }
  function land(p,speed) {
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
    p.popSpeed = p.takeoffGrade = 0;
    p.recover = p.impact>$t.push.minImpact ? .11+.12*hard+.08*Math.abs(slip) : 0;
    p.safe.x=p.pos.x; p.safe.y=p.pos.y; p.safe.z=p.pos.z;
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
    if (entering && !edges.find(rail,p.pos.x,p.feetY,p.pos.z,
        Math.sin(p.skateDir),Math.cos(p.skateDir),false)) return false;
    const slope=rail.edge.dy*rail.dir;
    let speed=clamp(p.skateSpeed-(cfg.friction+gravity*.56*slope)*dt,0,$t.top);
    if (!rail.advance(edges,speed*dt)) { rail.stop(); return false; }
    const e=rail.edge, dx=e.dx*rail.dir, dz=e.dz*rail.dir;
    const yaw=Math.atan2(dx,dz), x=e.x+e.dx*rail.t, z=e.z+e.dz*rail.t;
    const y=e.y+e.dy*rail.t+Df+.025;
    let reverse=false;
    if (entering) {
      const approach=wrap(p.skateDir-yaw);
      let deck=wrap(p.facing-yaw);
      reverse = Math.abs(deck)>Math.PI/2;
      if (reverse) deck -= Math.sign(deck)*Math.PI;
      const side = Math.abs(Math.sin(deck))>.36 ? Math.sign(Math.sin(deck)) : 0;
      rail.across = side;
      rail.title = side ? 'Boardslide' : '50-50 Grind';
      rail.yaw = deck;
      rail.time = rail.distance = 0;
      rail.balance = .12*Math.sin(approach);
      rail.drift = .19*(Math.sign(approach)||1);
      rail.offsetX = p.pos.x + p.vel.x*dt - x;
      rail.offsetZ = p.pos.z + p.vel.z*dt - z;
      rail.offsetY = clamp(p.pos.y - y,0,.36);
      speed *= 1-.08*Math.sin(approach)**2;
    }
    rail.time+=dt;
    const steer = rail.time>.18 ? input.moveX : 0;
    rail.drift += (rail.balance*2.35 + steer*4.4)*dt;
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
    target.y=y+rail.offsetY*remain;
    target.z=z+rail.offsetZ*remain;
    if (!p.physics.clearForBoard(target)) {
      target.x=x; target.y=y; target.z=z;
      if (!p.physics.clearForBoard(target)) {rail.stop();return false;}
    }
    if (!p.grounded) {
      p.landCount++; p.impact=Math.max(0,-p.vel.y); p.landingError=0;
    }
    if (reverse) p.fakie = !p.fakie;
    rail.yaw += ease(rail.across*Math.PI/2-rail.yaw,20,dt);
    rail.distance+=speed*dt;
    p.skateSpeed=p.speed=speed;
    p.skateDir=p.facing=yaw;
    p.grade=Math.atan(e.dy*rail.dir);
    p.pushT=p.steer=p.braking=p.landingYaw=p.spinRate=p.airTurnT=p.blocked=p.popSpeed=p.takeoffGrade=0;
    p.grounded=true; p.state='idle';
    p.vel.x=dx*speed; p.vel.z=dz*speed; p.vel.y=0;
    p.pos.x=target.x; p.pos.y=target.y; p.pos.z=target.z;
    p.physics.playerBody.setNextKinematicTranslation(p.pos);
    return true;
  }
  return {gravity, charge, grab, roll, movement, deflect, launch, rotate, land, grind};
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
  edit('class uY{','const SkateRide=('+createSkateRide.toString()+')();class uY{braking=0;takeoffGrade=0;lipGrace=0;queuedPop=0;');
  edit('resetRide(){this.grind.edge=null','resetRide(){this.braking=this.takeoffGrade=this.lipGrace=this.queuedPop=this.grind.yaw=this.grind.balance=0,this.grind.edge=null');
  edit('pushKick:2.8,handling:{steerRate:10,centerRate:15,scrub:.075,skidMin:2.3,skidTurn:.48',
       'pushKick:5.35,handling:{steerRate:24,centerRate:29,scrub:.095,skidMin:2.3,skidTurn:1.18');
  edit('slideGrip:3.8,grip:19},push:{plant:.29,release:.64','slideGrip:6.7,grip:22},push:{plant:.22,release:.6');
  edit('pushTime:.6,max:10,top:17','pushTime:.46,max:13.4,top:19');
  edit('charge:.65,autoFrom:1.2,crouchAccel:2.2,brake:9','charge:.36,autoFrom:1.8,crouchAccel:6.2,brake:14.5');
  edit('ollieMin:.8,ollieMax:2.1','ollieMin:.71,ollieMax:1.99');
  edit('turn:2.8,turnFast:1.5','turn:4.05,turnFast:2.28');
  edit('roll:.22,drag:.004,brake:7,slide:9','roll:.16,drag:.0027,brake:7,slide:11.8');
  edit('thps:{buffer:.15','thps:{buffer:.21');
  edit('const e=this.vel.y;return(e+Math.sqrt(e*e+2*qt.gravity*t))/qt.gravity',
       'const e=this.vel.y,g=SkateRide.gravity;return(e+Math.sqrt(e*e+2*g*t))/g');
  block('stepGrind(t,e){const s=this.grind','stepSkate(t,e){const s=$t','',1600);
  edit('if(this.slide=this.skidStart=!1,this.stepGrind(!!t.btn?.y,e))return;',
       'if(this.slide=this.skidStart=!1,SkateRide.grind(this,t,e))return;this.grind.yaw=(this.grind.yaw||0)*Math.exp(-20*e);');
  block('const l=s.handling;if(this.grounded){const g=!!t.btn?.lt', 'this.move.x=this.vel.x*e,this.move.z=this.vel.z*e,this.move.y=this.vel.y*e-.5*h*e*e',
    'if(this.grounded)n=SkateRide.roll(this,t,e,r);else SkateRide.rotate(this,t,e);if(this.popV>0&&(this.grounded||this.lipGrace))n=SkateRide.launch(this,n);this.popV=0;this.vel.x=Math.sin(this.skateDir)*n;this.vel.z=Math.cos(this.skateDir)*n;const h=SkateRide.gravity;',3200);
  edit('this.blocked=0;const g=o&&d.y>0?', 'this.blocked=0;n=SkateRide.deflect(this,d,f,u,n);const g=o&&d.y>0?');
  edit('const d=c.computedMovement();this.grounded=c.computedGrounded()&&this.vel.y<=0',
       'const d=SkateRide.movement(this,c);this.grounded=c.computedGrounded()&&this.vel.y<=0');
  edit('this.vel.y>0?c.disableSnapToGround():c.enableSnapToGround(qt.stepHeight)',
       'this.vel.y>0?c.disableSnapToGround():c.enableSnapToGround(this.grounded?qt.stepHeight:.065)');
  block('const g=this.facing-this.skateDir,m=Math.atan2','}this.state=this.grounded?"idle":this.vel.y>0?',
        'SkateRide.land(this,n)',720);
  block('if(e.grounded){if(u)this.skateCharge+=t;', 'if(e.crouching=e.grounded&&u,',
        'SkateRide.charge(this,u,t);',430);
  edit('!e.grounded&&!this.skateGrab&&!h.busy&&h.start(m,!0,e.skateFlight())',
       '!e.grounded&&!this.skateGrab&&!h.busy&&e.skateFlight()>=yr[m].time*.62&&h.start(m,!0,e.skateFlight()-.035)');
  edit('this.skateGrab&&!e.grounded&&this.endGrab(),this.manualIn.step(t,d,f,e.grounded)',
       'SkateRide.grab(this,r,d,f,t),this.manualIn.step(t,d,f,e.grounded)');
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
       'n.add(e.grind.title||"50-50 Grind",e.grind.distance*$t.grind.pointsPerMeter*(e.grind.across?1.25:1))');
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

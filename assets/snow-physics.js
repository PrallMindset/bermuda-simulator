// Fixed 60 Hz simulation. Height and vertical speed are relative to the downhill plane.
function glide(run, target, braking) {
  const c = run.control, dt = Ae.fixedDt;
  const v = Math.hypot(run.speed, run.vx);
  const departure = run.spot < 0 && run.s < 26 && !run.fall && !braking;
  c.launchDrive = departure ? vr((1.13-run.time)/.66,0,1) : 0;
  if (run.fall) return Hu(v, target, dt * Lt.slideDrag);
  // A light check bleeds speed, a full skid digs the edge into the snow.
  if (braking) return Hu(v, Pt.brake, dt * Lt.brakeDrag * (run.ice ? .42 : 1)
    * c.brake * (.74 + .36*c.brake));
  const ratio = v / target;
  const drive = run.turbo ? 23 : Pt.accel + 9.81 * Pt.slope + 15*c.launchDrive;
  const drag = run.ice ? 1.35 : 2.5;
  // Carry momentum from an exit or clean landing into the next turn.
  return v < target ? Math.min(target, v + dt * drive * (1 - .74*ratio*ratio))
                    : Math.max(target, v - dt * (drag + .46 * (v - target)));
}

// Treat the bank like a banked turn. As the face steepens, the downhill
// component of gravity unloads the uphill edge. Carry the remaining
// lateral velocity back down, with only a small pull on a low traverse.
function bankTurn(run, turn) {
  const c=run.control, side=Math.sign(run.x);
  const depth=vr((Math.abs(run.x)-Pt.bankStart)/(Pt.half-Pt.bankStart-1),0,1);
  c.bank=depth*side;
  if (!depth) return turn;
  const uphill=Math.max(0,turn*side);
  const pull=vr(depth*(1.55+depth),0,1);
  return turn*(1-pull)-side*pull*(.84+.16*uphill);
}

// Tilt first. Rotate the velocity vector only as the running edge loads.
// Let light analog corrections settle near the fall line, hold a broad
// arc on a deep edge and wash the tail out during quick changes of side.
function carve(t, input, stickX, target) {
  const c=t.control, dt=Ae.fixedDt;
  const axis=t.fall ? 0 : input.moveX;
  const requested=axis*(.5+.5*axis*axis);
  const turn=snowBank(t,requested);
  const check=t.fall ? 0 : vr((-input.moveY-.20)/.8,0,1);
  const braking=check>0;
  if (Math.abs(requested)>.08) c.lastTurn=Math.sign(requested);
  // Let a deliberate right-stick wind start on the final part of a lip
  // even when riding off without charging a jump.
  const wind=t.fall || t.rail>=0 ? 0 : Math.max(t.charge,.80*vr((.36-t.lipIn)/.2,0,1));
  c.coil+=(stickX*wind-c.coil)*dt*Lt.edgeIn;
  c.brake=Hu(c.brake,check,dt*9);
  c.tuck=Hu(c.tuck,t.fall ? 0 : Math.max(0,input.moveY),dt*6.5);
  c.skid+=(c.lastTurn*c.brake-c.skid)*(1-Math.exp(-19*dt));
  const crossed=turn*c.edge<0;
  const rate=crossed ? 22 : turn ? 20 : 13;
  c.edge+=vr((turn-c.edge)*(1-Math.exp(-rate*dt)),-.48,.48);
  c.pump=Math.max(0,c.pump-dt/.26);
  if (braking || t.ice || t.fall || t.rail>=0) c.rebound=c.exitImpulse=0;
  if (braking || t.fall || t.rail>=0) c.pad=0;
  if (t.rail>=0) {
    c.bank=c.slip=c.turnRate=c.pump=c.compression=c.pressure=c.launchDrive=0;
    return turn;
  }
  let speed=snowGlide(t,target,braking);
  const yaw=Math.atan2(t.vx,t.speed);
  const pace=vr((speed-11)/26,0,1);
  const steering=Lt.steer*(1-.18*pace-.32*c.brake-.09*c.tuck);
  const goal=(.84*c.edge+.16*turn)*steering;
  const error=goal-yaw*(1+1.12*Math.abs(c.bank));
  const bankLoad=vr(Math.abs(c.bank)*5,0,1);
  const grip=t.fall ? Lt.slideGrip : t.ice ? is.iceGrip : (turn ? 14 : 7.7)*(1-.66*bankLoad);
  const limit=7.65-2.2*pace+1.35*c.brake+1.4*vr(-turn*yaw*4,0,1);
  const rateTarget=vr(error*grip,-limit,limit);
  c.turnRate+=(rateTarget-c.turnRate)*(1-Math.exp(-36*dt));
  const steer=c.turnRate*dt;
  const heading=vr(yaw+steer,-1.16,1.16);
  const slip=vr(error*1.35+.062*c.turnRate,-1,1);
  c.slip+=(slip-c.slip)*(1-Math.exp(-18*dt));
  const load=vr(Math.abs(c.edge)*.77+Math.abs(steer)*4.2+c.brake*.46+.4*Math.abs(c.bank),0,1);
  c.pressure+=(load-c.pressure)*(1-Math.exp(-17*dt));
  // Build elastic load only on a planted edge. A release or direction
  // change can return it once. Rapid taps, sliding and ice cannot pump.
  if (braking || t.ice || t.fall || speed<12 || c.bank) c.compression=0;
  else if (crossed || Math.abs(turn)<.18) {
    if (c.compression>.39 && !c.pump) {
      c.pump=c.compression;
      c.rebound=3.45*c.pump;
    }
    c.compression=0;
  } else c.compression=Math.min(1,c.compression+dt*2.9*c.edge*c.edge);
  // Return the loaded edge over several frames as the rider changes sides.
  // On touchdown the knees compress first, then extend through the rollout.
  // Share an impulse budget if pumping an edge onto a pad at touchdown.
  const budget=dt*56-Math.max(0,speed-Math.hypot(t.speed,t.vx));
  const kick=Math.min(c.rebound,dt*22,budget);
  const exit=Math.min(c.exitImpulse,dt*52*vr((1-t.settle)*4,0,1),budget-kick);
  const pad=Math.min(c.pad,dt*32,budget-kick-exit);
  c.rebound-=kick;
  c.exitImpulse-=exit;
  c.pad-=pad;
  speed=Math.min(Pt.boost,speed+kick+exit+pad);
  if (!t.fall) {
    const cut=c.edge*c.edge;
    const loss=Lt.carveDrag*cut*(.48+cut*(.84+.7*pace))
      +Lt.turnLoss*Math.abs(c.turnRate)*.24+2.8*c.slip*c.slip+6*Math.abs(c.bank);
    speed-=Math.min(Math.max(0,speed-Pt.brake),dt*loss);
  }
  t.vx=speed*Math.sin(heading);
  t.speed=speed*Math.cos(heading);
  if (Math.abs(c.bank)>.55 && t.vx*c.bank>0) {
    t.vx=snowCorridor(t.x,t.vx);
    t.speed=Math.sqrt(Math.max(0,speed*speed-t.vx*t.vx));
  }
  return requested;
}

// Trade speed for height along the actual line, so traversing the flank
// of a kicker doesn't suddenly rotate the board downhill. A downhill
// runout gives back only part of the climb (packing and sliding losses).
function gradeSpeed(run, rise) {
  const v=Math.hypot(run.speed,run.vx);
  if (!v || !rise || Math.abs(rise)>=1) return;
  const budget=v*v-2*Lt.climbLoss*rise*(rise>0 ? 1 : .82);
  const updated=vr(Math.sqrt(Math.max(0,budget)),Math.min(v,Pt.brake),Pt.boost);
  const scale=updated/v;
  run.speed*=scale;
  run.vx*=scale;
}

// The playable corridor has no visible vertical walls. Ease lateral speed
// into the outside edge over a stopping distance, then feed the rider back
// over the bank. Use this same step in the practice marker prediction.
function corridor(x, vx) {
  const side=Math.sign(x), dt=Ae.fixedDt;
  const room=Math.max(0,Pt.half-1-Math.abs(x));
  const outward=vx*side, brake=58;
  const distance=Pt.half-1-Pt.bankStart;
  if (room>=distance && outward*outward<2*brake*(room-dt*outward)) return vx;
  const load=vr(1-room/distance,0,1);
  const inward=load*load*(3-2*load)*vr(1+outward/8,0,1);
  const limit=Math.sqrt(2*brake*room+(brake*dt)**2)-brake*dt;
  return side*Math.min(limit,outward-dt*inward*(29+.82*Math.max(0,outward)));
}

// On a steep side face the board first touches partway through a step.
// Resolve that point on the same lateral segment as the practice marker.
function surfaceX(s, from, to, limit) {
  if(js(s,from)>limit) return to;
  for(let i=0;i<6;i++) {
    const middle=(from+to)*.5;
    if(js(s,middle)>limit) to=middle;
    else from=middle;
  }
  return from;
}

// An ascending jump can still meet the side of another kicker. Run the
// terrain check in the same fixed steps as the live flight. Practice shows
// the whole line. A race needs the detailed surface only near the catch.
function predict(run) {
  const dt=Ae.fixedDt, practice=run.spot>=0;
  let s=run.s, x=run.x, vx=run.vx, carry=run.carry;
  const landing=(run.vy+Math.sqrt(run.vy**2+2*run.gravity*Math.max(0,run.h)))/run.gravity;
  run.landingIn=Math.min(Lt.airTimeMax,landing);
  const horizon=practice ? Lt.airTimeMax : Math.min(landing,2*Lt.catchAhead);
  if (!practice && run.h>snowCeiling && run.h+horizon*(run.vy-.5*run.gravity*horizon)>snowCeiling) return;
  for (let i=1;i<=Math.ceil(horizon/dt);i++) {
    const next=Math.min(Pt.length,s+run.speed*dt), t=i*dt;
    const curve=V5(s,next,run.speed,carry);
    vx=snowCorridor(x,vx+curve-carry);
    carry=curve;
    s=next;
    const before=x;
    x=vr(x+vx*dt,1-Pt.half,Pt.half-1);
    const y=run.h+t*(run.vy-.5*run.gravity*t);
    if (y<=snowCeiling && y<=js(s,x)) {
      if (practice) {
        const previous=run.h+(t-dt)*(run.vy-.5*run.gravity*(t-dt));
        if (js(s,x)>previous+dt*Lt.riseLimit)
          x=snowSurfaceX(s,before,x,previous+dt*Lt.riseLimit);
      }
      run.landingIn=practice ? t : Math.min(t,landing);
      break;
    }
  }
  if (practice) {
    run.touchX=x;
    run.touchS=s;
  }
}

// Buffer even a short tap on the last part of the transition. Preserve
// the actual charge so a tap will not gain a perfect-pop bonus.
function releaseAtLip(run, request, ramp) {
  const c=run.control;
  if (run.fall || run.rail>=0) {
    c.queuedLip=0;
    return false;
  }
  if (!c.queuedLip && request && run.lipIn<Lt.lipWindow)
    c.queuedLip=run.charge;
  if (!c.queuedLip) return request;
  run.charge=c.queuedLip;
  if (!ramp && run.lipIn>0 && run.lipIn<Lt.lipWindow) return false;
  c.queuedLip=0;
  return true;
}

// Intersect the actual path with the lip, even when crossing diagonally.
// A rider reaching the lip near the start of a tick is already climbing
// through the air for the remainder of that tick.
function lipGradient(run) {
  run.lipIn=Infinity;
  run.lipRemainder=0;
  const prev=run.prev, dt=Ae.fixedDt;
  for(const [lip,lane,width,height,length] of Pt.ramps) {
    if(prev.s>=lip) continue;
    if(run.s<lip) {
      if(lip-run.s<length && Math.abs(run.x-lane)<width)
        run.lipIn=Math.min(run.lipIn,(lip-run.s)/run.speed);
      continue;
    }
    const contact=(lip-prev.s)/(run.s-prev.s);
    const x=prev.x+(run.x-prev.x)*contact;
    if(Math.abs(x-lane)>=width) continue;
    run.lipIn=0;
    const rise=height*Qk(width-Math.abs(x-lane),width);
    if(rise<=.3) continue;
    run.h=Math.min(prev.h+contact*dt*Lt.riseLimit,js(lip,x));
    run.lipRemainder=(1-contact)*dt;
    const lateral=(js(lip,run.x)-js(lip,prev.x))/dt;
    return vr(2*rise/length+.38*lateral/Math.max(1,run.speed),.01,.68);
  }
  return 0;
}

// Velocity and height are measured relative to the downhill plane. A
// ramp redirects approach speed along its tangent, then the rider pops
// along the normal. A flat ollie has no ramp or automatic lip bonus.
function takeoff(run, slope, rise, drop, released) {
  const v=run.speed;
  run.approach=0;
  run.gravity=Pt.gravity;
  const power=Math.sqrt(run.charge);
  if (drop&&!released) {
    run.vy=0;
    return;
  }
  const pace=slope ? v : Math.hypot(v,run.vx);
  let grade=slope, incline=slope;
  if (!slope) {
    // Sample underneath the nose as well as the tail. A short ollie on
    // a fast run-up must clear the ramp on the very next physics tick.
    const look=Math.min(.09,Math.max(Ae.fixedDt,run.lipIn),1.8/Math.max(1,pace));
    const ahead=js(run.s+v*look,run.x+run.vx*look);
    const back=rise/Ae.fixedDt, front=(ahead-run.h)/look;
    // On a steep side face the board scrubs speed to climb. Only part
    // of that speed becomes lift, or a traverse can launch vertically.
    incline=vr(Math.max(back,front)/Math.max(1,pace),0,1.55);
    grade=Math.min(.74,incline);
  }
  const along=1/Math.hypot(1,grade), up=grade*along;
  const control=run.popTimed ? Lt.lipBonus : 0;
  const impulse=slope ? (.8*Pt.pop+control)*(1-.5*vr(slope-.365,0,.26)) : Pt.pop;
  const pop=Math.max(slope ? 0 : Lt.popMin,Pt.autoPop+impulse*power);
  run.vy=Math.min(Lt.popTop,pace*up+pop*along);
  if (!grade || !pace) return;
  run.approach=v;
  const travel=pace/Math.hypot(1,incline);
  const scale=Math.max(Math.min(pace,Pt.brake),travel-pop*up*.43)/pace;
  run.speed*=scale;
  if(!slope) run.vx*=scale;
  // Retain a long arc at normal speed and shorten only boosted flights
  // enough to clear the landing before entering the next transition.
  run.gravity+=4.65*vr((v-29)/10,0,1);
  if(slope) {
    const t=run.lipRemainder;
    run.s+=(run.speed-(run.s-run.prev.s)/Ae.fixedDt)*t;
    run.h+=t*(run.vy-.5*run.gravity*t);
    run.vy-=run.gravity*t;
  }
}

// Preserve the entry velocity. Finish at rest, with zero acceleration
// at both ends of a rail catch.
function settlePosition(start, velocity, delta, duration, u) {
  return start+delta*u**3*(10+u*(6*u-15))
    +velocity*duration*u*(1-u)**3*(1+3*u);
}

function settleSpeed(velocity, delta, duration, u) {
  return (1-u)**2*(delta*30*u*u/duration+velocity*(1+2*u-15*u*u));
}

function smooth(value) {
  const x=vr(value,0,1);
  return x*x*(3-2*x);
}

// Pick a landing stance once, then solve the turn in three parts. As the
// rider opens, ease to a spotting speed, carry the remaining turn and
// feather to rest. A late release can run out of time, never teleport.
function spotTurn(axis, angle, grip, time) {
  const initial=axis.velocity, velocity=Math.abs(initial);
  const spin=axis.arc===180;
  const strength=vr(velocity/axis.top,0,1);
  const carry=spin ? .61+.365*grip : .435;
  const lead=Math.min(velocity*time*.72,axis.arc*carry*strength*strength);
  const windOffLip=spin && Math.abs(axis.wind)>axis.top*.31 &&
    axis.wind*initial>0 && Math.abs(angle-axis.target)<axis.arc*.46;
  axis.wind=0;
  axis.target=windOffLip ? axis.target+Math.sign(initial)*axis.arc :
    Nh(angle+Math.sign(initial)*lead,axis.arc);
  if (Math.abs(axis.target-angle)>axis.stop*time*.87)
    axis.target=Nh(angle,axis.arc);
  axis.engaged=false;
  axis.direction=0;
  axis.startAngle=angle;
  axis.startVelocity=initial;
  axis.age=0;

  const delta=axis.target-angle, distance=Math.abs(delta);
  const forward=initial*delta>0;
  if (forward && distance>=.043*velocity && distance<.12*velocity) {
    // When already nearly square, open immediately. The mean speed over
    // this deceleration is exactly half the current angular velocity.
    axis.entry=0;
    axis.carry=initial;
    axis.duration=axis.exit=2*distance/velocity;
    return;
  }
  const recovering=!forward || distance<.043*velocity;
  const available=Math.max(0,time-Lt.catchLead);
  const pace=Math.max(axis.top*.62,velocity);
  const natural=distance*1.63/pace;
  const space=vr(distance/(axis.arc*.48),0,1);
  const float=Math.max(0,available-natural-.27)*.64*space;
  const wanted=Math.min(available,natural+float);
  const entry=axis.entry=recovering ? .16 :
    Math.min(vr(wanted*.44,.105,.32),1.25*distance/velocity);
  const exit=axis.exit=recovering ? .15 : vr(wanted*.47,.11,.44);
  const overhead=.5*(entry+exit);
  // Integrate the two smooth ramps exactly to solve for the middle speed.
  const path=delta-initial*entry*.5;
  const limit=recovering ? .61*axis.top : axis.stop;
  axis.duration=Math.max(wanted,entry+exit,overhead+Math.abs(path)/limit);
  axis.carry=path/(axis.duration-overhead);
}

function finishTurn(axis) {
  axis.age=Math.min(axis.duration,axis.age+Ae.fixedDt);
  const {age,entry,exit,carry,startVelocity,duration}=axis;
  // Integral of smoothstep. Use the same curve backwards at the end.
  if (age<entry) {
    const u=age/entry;
    axis.velocity=startVelocity+(carry-startVelocity)*snowSmooth(u);
    return axis.startAngle+age*(startVelocity+(carry-startVelocity)*u*u*(1-.5*u));
  }
  const left=duration-age;
  if (left<=exit) {
    const u=left/exit;
    axis.velocity=carry*snowSmooth(u);
    return axis.target-left*carry*u*u*(1-.5*u);
  }
  axis.velocity=carry;
  return axis.startAngle+.5*entry*startVelocity+(age-.5*entry)*carry;
}

// Wind the shoulders first. The board accelerates as the arms and knees
// draw in. Keep separate angular momentum for each axis of a corked trick.
function rotate(axis, angle, input, rate, grip, time) {
  const dt=Ae.fixedDt, before=axis.velocity;
  if (Math.abs(input)<Lt.neutral || Math.sign(input)!==axis.locked) axis.locked=0;
  const drive=axis.locked ? 0 : mH(input);
  const spin=axis.arc===180;
  if (drive) {
    if (axis.direction!==Math.sign(drive)) {
      axis.direction=Math.sign(drive);
      axis.startVelocity=before;
      axis.age=0;
      axis.duration=(spin ? .104 : .136)*(before*drive<0 ? 1.65 : 1);
    }
    axis.engaged=true;
    axis.age+=dt;
    const wind=snowSmooth(axis.age/axis.duration);
    const target=axis.startVelocity+(drive*axis.top*rate-axis.startVelocity)*wind;
    axis.velocity=Hu(before,target,axis.accel*dt*1.35);
    return angle+dt*.5*(before+axis.velocity);
  }

  if (axis.engaged) snowSpotTurn(axis,angle,grip,time);
  return axis.age<axis.duration ? snowFinishTurn(axis) : angle;
}

// Keep the left stick for line corrections all the way through a jump.
// Only right-stick gestures (also mapped to arrows) change body rotation.
function airGuide(run, input, spin, flip) {
  const c=run.control;
  if (Math.abs(flip)<Lt.neutral) c.blockFlick=false;
  const hold=run.grab ? snowSmooth((run.held-.025)/.19) : 0;
  c.grip+=(hold-c.grip)*(1-Math.exp(-22*Ae.fixedDt));
  const draw=.78+.22*snowSmooth((run.airTime-.045)/.23);
  const open=1-.28*snowSmooth((.38-run.landingIn)/.36);
  const combined=Math.hypot(mH(spin),c.blockFlick ? 0 : mH(flip));
  const phase=run.airTime/Math.max(.01,run.airTime+run.landingIn);
  const reach=1-.09*snowSmooth((phase-.56)/.3)*(1-.55*c.grip);
  const rate=draw*open*reach*(1+.2*c.grip)/Math.max(1,combined*.81);
  run.spin=snowRotate(c.yaw,run.spin,spin,rate,c.grip,run.landingIn);
  run.flip=snowRotate(c.pitch,run.flip,c.blockFlick ? 0 : -flip,rate,c.grip,run.landingIn);
  const steer=gH(input.moveX);
  // Set the edge for the first turn before the base contacts snow.
  const plant=vr(1-run.landingIn/.28,0,1);
  c.edge+=(steer*plant-c.edge)*(1-Math.exp(-17*Ae.fixedDt));
  if (!steer) return;
  const lateral=run.vx-run.carry;
  const correction=steer*lateral<0 ? 1.55 : 1;
  const room=vr((Lt.maxDrift-Math.sign(steer)*lateral)/3,0,1);
  run.vx+=Ae.fixedDt * steer * Lt.airGuide * correction * room;
}

function touchdown(run, error, perfect, rise) {
  if(run.railIntent && run.h===is.railHeight) return;
  const slip = Math.min(1, Math.abs(run.vx) / Math.max(1, run.speed));
  const offAxis = Math.max(0, (error - Lt.landingClean) / (Pt.flipGrace - Lt.landingClean));
  const loss = .13 * offAxis + slip * slip * .09 + .035 * run.impact * offAxis;
  const side=run.vx*(1-Math.min(.38,slip*.28+offAxis*.15));
  // Project velocity onto the landing slope, keeping the rest for the
  // rollout. A rising face absorbs more speed than a downhill landing.
  let exit=0;
  if (run.approach) {
    const grade=vr(Pt.slope-rise/Math.max(1,run.speed),-.55,.65);
    const fallSpeed=Math.max(0,-run.contactVy+Pt.slope*run.speed);
    const along=(run.speed+fallSpeed*grade)/(1+grade*grade);
    exit=vr(along-run.speed+.52*(run.approach-run.speed),-5,10);
    run.landedAt = run.time;
  }
  // Keep the landing's velocity vector coherent. Applying the minimum
  // speed only to the downhill component used to yank slow turns straight.
  const forward=Math.max(0,(run.speed+Math.min(0,exit))*(1-loss));
  const pace=vr(Math.hypot(side,forward),Pt.brake,Pt.boost);
  const incoming=Math.atan2(run.vx,run.speed);
  const heading=vr(Hu(incoming,Math.atan2(side,forward),.085),-1.16,1.16);
  run.speed=pace*Math.cos(heading);
  run.vx=pace*Math.sin(heading);
  run.control.exitImpulse=Math.max(0,exit)*(1-loss)+(perfect && run.approach ? 1.65 : 0);
}

function pathSpeed(run, dial=false) {
  // Let the speedometer settle with the knees as the descent is absorbed.
  // The actual vertical velocity still reaches zero on the contact tick.
  const vertical = run.air ? run.vy - Pt.slope * run.speed :
    dial && run.settle>0 ? (run.contactVy-Pt.slope*run.speed)*run.settle**2 : 0;
  return Math.hypot(run.speed, run.vx, vertical);
}

// Use a Hermite curve for entry. Keep the rider's sideways velocity at the
// catch and let it go to zero over the rail, avoiding a single-frame snap.
function grind(run,input) {
  const dt=Ae.fixedDt;
  const catching=run.rail<0;
  if (run.rail<0 && input.btn?.rb && !input.jump && !run.railRelease) {
    for(let i=0;i<is.rails.length;i++) {
      const [start,end,center]=is.rails[i];
      if (run.s<start || run.s>=end-3 || Math.abs(run.x-center)>=is.catchDistance) continue;
      if (Math.abs(run.x+.06*run.vx-center)>is.catchDistance+.18) continue;
      run.rail=i;
      run.railTime=0;
      run.railEntry=run.h;
      run.railStart=run.x;
      run.railVx=run.vx;
      run.railBlend=vr(4.85*Math.abs(center-run.x)/run.speed,is.catchTime+.03,.52);
      run.railPace=Math.hypot(run.speed,run.vx*.86);
      run.control.exitImpulse=run.control.pad=0;
      run.event='snowRail';
      break;
    }
  }
  if (run.rail<0) return false;
  const [,end,center]=is.rails[run.rail];
  if(!catching) run.railTime+=dt;
  const u=Math.min(1,run.railTime/run.railBlend);
  const delta=center-run.railStart;
  run.x=snowSettlePosition(run.railStart,run.railVx,delta,run.railBlend,u);
  run.vx=snowSettleSpeed(run.railVx,delta,run.railBlend,u);
  const lift=Math.min(1,run.railTime/is.catchTime);
  run.h=snowSettlePosition(run.railEntry,0,is.railHeight-run.railEntry,is.catchTime,lift);
  // Redirect part of the closing velocity down the rail. Never give a
  // sideways entry a larger speed boost than the same straight approach.
  const forward=Math.sqrt(Math.max(0,run.railPace**2-run.vx**2));
  run.speed=Math.max(run.speed,Math.min(Pt.boost,forward));
  run.speed+=Math.max(0,is.railSpeed-run.speed)*(1-Math.exp(-1.85*dt));
  run.railPoints=Math.round(run.railTime*185+Math.max(0,run.railTime-1.25)*210);
  if(run.s>=end || !input.btn?.rb || input.jump) {
    // A deliberate pop has more lift than simply riding off the end.
    // Aim the exit with the same stick used for the racing line.
    const exit=gH(input.moveX)*(input.jump ? .26 : .15);
    const heading=vr(Math.atan2(run.vx,run.speed)+exit,-1.16,1.16);
    const pace=Math.hypot(run.speed,run.vx);
    run.vx=pace*Math.sin(heading);
    run.speed=pace*Math.cos(heading);
    run.rail=-1;
    run.air=true;
    run.airTime=0;
    run.vy=is.dismount+(input.jump?2.1:0);
    run.charge=run.used=run.points=run.held=run.release=run.special=run.cork=0;
    run.grabPoints=run.railPoints;
    run.tweaked=run.ring=run.popTimed=false;
    run.railRelease=!!input.btn?.rb;
    run.last=run.label=run.railTime>=1.25?'LONG RAIL + BOARDSLIDE':'BOARDSLIDE';
    run.event='jump';
  }
  return true;
}

// RB doubles as a grab in the air. Let the rider open up over an incoming
// rail without releasing RB, and require a clean board alignment at contact.
function railLine(run, input) {
  const btn = input.btn;
  if (!run.alpine || !btn?.rb || btn.lb || btn.lt || btn.rt || input.jump ||
      Math.abs(run.control.pitch.velocity)>245 || Math.abs(run.control.yaw.velocity)>280 ||
      run.railRelease || run.vy >= 0 || run.prev.h < is.railHeight) return false;
  const dh = Math.max(0, run.h - is.railHeight);
  const time = 2 * dh / (Math.sqrt(run.vy ** 2 + 2 * run.gravity * dh) - run.vy);
  if (time > .24) return false;
  const s = run.s + run.speed * time, x = run.x + run.vx * time;
  for (const [start, end, center] of is.rails)
    if (s >= start && s < end - 3 && Math.abs(center - x) < is.catchDistance &&
        Math.abs(center - x - run.vx*.06) <= is.catchDistance+.18) return true;
  return false;
}

export function improveSnow(source) {
  // Flight prediction, practice marker and integration must share the same acceleration.
  const start = source.indexOf('class h2{'), end = source.indexOf('class xH{', start);
  const sim = source.slice(start,end);
  if (start < 0 || end < start || sim.split('Pt.gravity').length !== 8)
    throw Error('Snowboard trajectory version mismatch');
  source = source.slice(0,start) + sim.replaceAll('Pt.gravity','this.gravity') + source.slice(end);
  const ground=source.indexOf('ground(t,e,s,i,n){this.coil+=');
  const flick=source.indexOf('Math.abs(i)<Lt.neutral&&(this.blockFlick=!1)',ground);
  if (ground<0 || flick<=ground || flick-ground>1600) throw Error('Snowboard carve version mismatch');
  const air=source.indexOf('(Math.abs(e.moveX)<Lt.neutral||Math.sign(e.moveX)!==this.skipX)');
  const unwind=source.indexOf('this.coil*=1-Lt.edgeIn*Es',air);
  if (air<0 || unwind<=air || unwind-air>800) throw Error('Snowboard air input version mismatch');
  const axis=source.indexOf('step(t,e){(Math.abs(e)<Lt.neutral||Math.sign(e)!==this.locked)');
  const controls=source.indexOf('}class bH{',axis);
  if (axis<0 || controls<=axis || controls-axis>950) throw Error('Snowboard rotation version mismatch');
  const predictor=source.indexOf('predictSpot(){let t=this.s,e=this.x,s=this.vx,i=this.carry;');
  const endPredict=source.indexOf('railStart=0;carry=0;',predictor);
  if (predictor<0 || endPredict<=predictor || endPredict-predictor>2200)
    throw Error('Snowboard prediction version mismatch');
  const railStart=source.indexOf('grind(t){if(this.rail<0&&t.btn?.rb)');
  const railEnd=source.indexOf('tricks(t){const e=t.btn',railStart);
  if (railStart<0 || railEnd<=railStart || railEnd-railStart>1600)
    throw Error('Snowboard rail version mismatch');
  const lips=source.indexOf('let m=0;this.lipIn=1/0;for(const[b,A,y,x,w]of Pt.ramps)');
  const drop=source.indexOf('const p=!m&&g<-22*$e;',lips);
  if (lips<0 || drop<=lips || drop-lips>800) throw Error('Snowboard lip version mismatch');
  const helpers={
    snowGrade:gradeSpeed, snowCorridor:corridor, snowSurfaceX:surfaceX,
    snowPredict:predict, snowGlide:glide, snowBank:bankTurn, snowCarve:carve,
    snowLipGradient:lipGradient, snowReleaseAtLip:releaseAtLip, snowTakeoff:takeoff,
    snowAirGuide:airGuide, snowSmooth:smooth, snowSpotTurn:spotTurn,
    snowFinishTurn:finishTurn, snowRotate:rotate, snowTouchdown:touchdown,
    snowPathSpeed:pathSpeed, snowSettlePosition:settlePosition,
    snowSettleSpeed:settleSpeed, snowGrind:grind, snowRailLine:railLine
  };
  const declarations=Object.entries(helpers).map(([name,fn])=>name+'='+fn.toString()).join(',\n');
  const edits = [
    [source.slice(lips,drop),'const m=snowLipGradient(this);'],
    ['if(f>u&&this.rail<0&&js(this.s,d)<=u){let g=d,m=this.x;for(let p=0;p<6;p++){const b=(g+m)*.5;js(this.s,b)>u?m=b:g=b}this.x=g,this.vx=(g-d)/$e,f=js(this.s,g)}',
     'if(f>u&&this.rail<0){this.x=snowSurfaceX(this.s,d,this.x,u),this.vx=(this.x-d)/$e,f=js(this.s,this.x)}'],
    [source.slice(railStart,railEnd),'grind(t){return snowGrind(this,t)}'],
    ['land(t){const e=(t-js(this.s-this.speed*$e,this.x-this.vx*$e))/$e;',
     'land(t){const e=this.railIntent&&t===is.railHeight?0:(t-js(this.prev.s,this.prev.x))/$e;'],
    [source.slice(predictor,endPredict),'predict(){snowPredict(this)}'],
    ['this.vx+=g-this.carry,this.carry=g','this.vx=snowCorridor(this.x,this.vx+g-this.carry),this.carry=g'],
    ['this.vx*=-.35,this.carry=0','this.vx=0,this.carry=0'],
    ['class h2{', 'const snowCeiling=Math.max(...Pt.ramps.map(r=>r[3]))+Pt.bank*(Pt.half-Pt.bankStart)**2,'+declarations+
     ';class h2{gravity=Pt.gravity;lipRemainder=0;approach=0;contactVy=0;landedAt=-10;railEntry=0;railVx=0;railPace=0;railBlend=0;railIntent=false;'],
    [source.slice(axis,controls),'age=0;direction=0;duration=0;startAngle=0;startVelocity=0;wind=0;'],
    ['this.engaged=!1,this.target=e}', 'this.engaged=!1,this.age=this.duration=this.direction=this.wind=0,this.target=e}'],
    ['class bH{yaw=', 'class bH{grip=0;bank=0;slip=0;turnRate=0;pad=0;compression=0;pump=0;rebound=0;exitImpulse=0;queuedLip=0;launchDrive=0;yaw='],
    [source.slice(ground,flick),'ground(t,e,s,i,n,target){const r=snowCarve(t,e,s,target);'],
    ['this.speed=Hu(this.speed,l,(this.speed<l?Pt.accel:this.fall?Lt.slideDrag:r?Lt.brakeDrag:Pt.drag)*$e),h=this.control.ground(this,t,e,s,!this.waitRelease&&!this.fall&&this.rail<0)',
     'h=this.control.ground(this,t,e,s,!this.waitRelease&&!this.fall&&this.rail<0,l)'],
    ['this.airPress=this.buffered=this.load=this.flick=0','this.grip=this.turnRate=this.pad=this.slip=this.bank=this.queuedLip=this.exitImpulse=this.rebound=this.compression=this.pump=this.launchDrive=this.airPress=this.buffered=this.load=this.flick=0'],
    ['this.yaw.velocity=this.coil*Lt.windSpin','this.yaw.engaged=true,this.yaw.wind=this.yaw.velocity=this.coil*Lt.windSpin'],
    ['this.rightAir=Math.abs(this.coil)>Lt.trickGate', 'this.rightAir=Math.abs(this.coil)>Lt.trickGate||t.popTimed&&Math.abs(s)>Lt.trickGate'],
    ['this.edge*=1-Lt.edgeOut*Es,this.pressure*=1-Lt.edgeOut*Es','this.pressure*=1-Lt.edgeOut*Es'],
    ['rightAir=!1;skipX=0;skipY=0;', 'rightAir=!1;'],
    ['this.skipX=Math.abs(e.moveX)>Lt.neutral?Math.sign(e.moveX):0,this.skipY=Math.abs(e.moveY)>Lt.neutral?Math.sign(e.moveY):0,',''],
    [source.slice(air,unwind),'snowAirGuide(t,e,s,i),'],
    // Rivals choose their tricks through the same axes as the player.
    ['super.step(i)}}class eh extends h2','const spin=this.air?i.moveX:0;if(this.air)i.moveX=0;super.step(i,spin,0)}}class eh extends h2'],
    ['r=t.moveY<-.38,l=this.fall?', 'r=t.moveY<-.20,l=this.fall?'],
    ['this.speed=Math.min(Pt.boost,this.speed+is.padKick)', 'this.control.pad=is.padKick'],
    ['start:12,cruise:26,boost:39,brake:9,accel:6','start:9,cruise:27,boost:39.5,brake:5,accel:8.4'],
    ['this.cruise=t+o*1.35','this.cruise=t+2.6+o*1.35'],
    ['steer:.64,brakeDrag:24','steer:1.10,brakeDrag:34'],
    ['tuckBonus:4.5,carveDrag:2.6,climbLoss:7','tuckBonus:4.7,carveDrag:3.4,climbLoss:10.4'],
    ['g>0&&g<1&&!this.fall&&(this.speed=Math.max(Pt.brake,this.speed-g*Lt.climbLoss/this.speed))',
     '!this.fall&&!r&&snowGrade(this,g)'],
    ['const b=Math.max(0,g/$e);this.vy=vr((m||Math.min(20,b)+Pt.autoPop)+Pt.pop*Math.sqrt(this.charge),Lt.popMin,Lt.popTop),p&&!h&&(this.vy=0),', ''],
    ['this.popTimed&&(this.vy=Math.min(Lt.popTop,this.vy+Lt.lipBonus)),','snowTakeoff(this,m,g,p,h),'],
    ['lipBonus:3.6','lipBonus:2.55'],
    ['gravity:19,charge:.55,pop:7,autoPop:2,spin:335,flip:268','gravity:15.5,charge:.40,pop:6.7,autoPop:2.2,spin:490,flip:394'],
    ['airTimeMax:4,windSpin:245','airTimeMax:5.25,windSpin:365'],
    ['spinIn:2440,flipIn:1840,catchLead:.07,spinCatch:465,flipCatch:485,airGuide:6.5,maxDrift:10',
     'spinIn:3890,flipIn:2760,catchLead:.085,spinCatch:545,flipCatch:528,airGuide:10.5,maxDrift:13'],
    ['const p=!m&&g<-22*$e;', 'h=snowReleaseAtLip(this,h,m);const p=!m&&g<-22*$e;'],
    ['this.landingIn=0,this.h=t,this.vy=0','this.landingIn=0,this.h=t,this.contactVy=this.vy,this.vy=0'],
    ['i>Lt.landingGood&&(this.speed*=Lt.hardLoss)','snowTouchdown(this,i,o,e)'],
    ['this.cork=0,this.popTimed=!1,this.lipIn=1/0','this.gravity=Pt.gravity,this.approach=0,this.cork=0,this.popTimed=!1,this.lipIn=1/0'],
    ['xi("sn-speed",String(l||t.done?0:Math.round(t.speed*3.6)))',
     'xi("sn-speed",String(l||t.done?0:Math.round(snowPathSpeed(t,true)*3.6)))'],
    ['this.control.air(this,t,e,s,!this.waitRelease),this.tricks(t)',
     'this.control.air(this,t,e,s,!this.waitRelease),this.railIntent=snowRailLine(this,t),this.tricks(t)'],
    ['const e=t.btn,s=AH(e,this.railRelease)','const e=t.btn,s=this.railIntent?0:AH(e,this.railRelease)'],
    // At 60 Hz six ticks meet the 100 ms grab release deadline exactly.
    ['this.release=s?0:this.release+$e','this.release=s?0:(Math.round(this.release/$e)+1)*$e'],
    ['this.h<=f?this.land(f):this.predict()',
     'this.railIntent&&this.h<=is.railHeight&&this.alignment<=1&&(!this.used||this.release>=Pt.grabRelease)&&(!this.special||this.cork===1)?(this.land(is.railHeight),this.grind(t)):this.h<=f?this.land(f):this.predict()'],
    ['t.rail>=0?"BOARDSLIDE  "+t.railPoints','t.rail>=0?(t.railTime>=1.25?"LONG RAIL  ":"BOARDSLIDE  ")+t.railPoints']
  ];
  for (const [before, after] of edits) {
    const pos = source.indexOf(before);
    if (pos < 0 || pos !== source.lastIndexOf(before)) throw Error('Snowboard version mismatch: '+before);
    source = source.replace(before, () => after);
  }
  return source;
}

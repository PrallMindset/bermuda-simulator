// Fixed 60 Hz simulation. Height and vertical speed are relative to the downhill plane.
function glide(run, target, braking) {
  const c = run.control, dt = Ae.fixedDt;
  const v = Math.hypot(run.speed, run.vx);
  const departure = run.spot < 0 && run.s < 26 && !run.fall && !braking;
  c.launchDrive = departure ? vr((1.13-run.time)/.66,0,1) : 0;
  if (run.fall) return Hu(v, target, dt * Lt.slideDrag);
  if (braking) return Hu(v, target, dt * Lt.brakeDrag * (run.ice ? .42 : .86 + .24*c.brake));
  const ratio = v / target;
  const drive = run.turbo ? 23 : Pt.accel + 9.81 * Pt.slope + 15*c.launchDrive;
  const drag = run.ice ? 1.35 : run.alpine && Math.abs(run.x)>Pt.bankStart ? 11 : 2.5;
  // Carry momentum from an exit or clean landing into the next turn.
  return v < target ? Math.min(target, v + dt * drive * (1 - .74*ratio*ratio))
                    : Math.max(target, v - dt * (drag + .46 * (v - target)));
}

// Rotate a single velocity vector across the fall line. Downhill speed now
// trades off against lateral speed, and the edge bites before the tail follows.
function carve(t, input, stickX, target) {
  const c=t.control, dt=Ae.fixedDt;
  const turn=t.fall ? 0 : gH(input.moveX);
  const braking=!t.fall && input.moveY<-.38;
  if (Math.abs(turn)>.08) c.lastTurn=Math.sign(turn);
  c.coil+=(stickX*t.charge-c.coil)*dt*Lt.edgeIn;
  c.brake=Hu(c.brake,braking ? -input.moveY : 0,dt*9);
  c.tuck=Hu(c.tuck,t.fall ? 0 : Math.max(0,input.moveY),dt*6.5);
  c.skid+=(c.lastTurn*c.brake-c.skid)*(1-Math.exp(-19*dt));
  const crossed=turn*c.edge<0;
  const rate=crossed ? 28 : turn ? 20 : 15;
  c.edge+=(turn-c.edge)*(1-Math.exp(-rate*dt));
  c.pump=Math.max(0,c.pump-dt/.26);
  if (braking || t.ice || t.fall || t.rail>=0) c.rebound=c.exitImpulse=0;
  if (t.rail>=0) {
    c.pump=c.compression=c.pressure=c.launchDrive=0;
    return turn;
  }
  let speed=snowGlide(t,target,braking);
  const yaw=Math.atan2(t.vx,t.speed);
  const grip=t.fall ? Lt.slideGrip : t.ice ? is.iceGrip : crossed ? 16 : turn ? 13 : 10;
  const bank=Math.sign(t.x)*Math.max(0,Math.abs(t.x)-Pt.bankStart);
  const steering=Lt.steer*(1-.46*c.brake)*(1-.18*vr((speed-24)/14,0,1));
  const goal=vr((.87*c.edge+.13*turn)*steering-bank*.145,-1,1);
  const steer=vr((goal-yaw)*(1-Math.exp(-grip*dt)),-dt*7.7,dt*7.7);
  const heading=vr(yaw+steer,-1.16,1.16);
  const load=vr(Math.abs(c.edge)*.77+Math.abs(steer)*4.2+c.brake*.46,0,1);
  c.pressure+=(load-c.pressure)*(1-Math.exp(-17*dt));
  // Build elastic load only on a planted edge. A release or direction
  // change can return it once. Rapid taps, sliding and ice cannot pump.
  if (braking || t.ice || t.fall || speed<12 || bank) c.compression=0;
  else if (crossed || Math.abs(turn)<.18) {
    if (c.compression>.39 && !c.pump) {
      c.pump=c.compression;
      c.rebound=3.45*c.pump;
    }
    c.compression=0;
  } else c.compression=Math.min(1,c.compression+dt*2.9*c.edge*c.edge);
  // Return the loaded edge over several frames as the rider changes sides.
  // On touchdown the knees compress first, then extend through the rollout.
  const kick=Math.min(c.rebound,dt*22);
  const exit=Math.min(c.exitImpulse,dt*52*vr((1-t.settle)*4,0,1));
  c.rebound-=kick;
  c.exitImpulse-=exit;
  speed=Math.min(Pt.boost,speed+kick+exit);
  if (!t.fall) {
    const loss=Lt.carveDrag*c.edge*c.edge+Lt.turnLoss*Math.abs(steer)/dt*.24;
    speed-=Math.min(Math.max(0,speed-Pt.brake),dt*loss);
  }
  t.vx=speed*Math.sin(heading);
  t.speed=speed*Math.cos(heading);
  return turn;
}

// Buffer a charged release on the last few feet of the transition. A flick
// lasts one frame so store its power too. If we leave the face, pop now.
function releaseAtLip(run, request, ramp) {
  const c=run.control;
  if (run.fall || run.rail>=0) {
    c.queuedLip=0;
    return false;
  }
  if (!c.queuedLip && request && run.charge>Lt.minLipCharge && run.lipIn<Lt.lipWindow)
    c.queuedLip=run.charge;
  if (!c.queuedLip) return request;
  run.charge=c.queuedLip;
  if (!ramp && run.lipIn>0 && run.lipIn<Lt.lipWindow) return false;
  c.queuedLip=0;
  return true;
}

function takeoff(run, ramp) {
  const v = run.speed;
  run.approach = 0;
  run.gravity = Pt.gravity;
  if (!ramp && !run.popTimed) return;
  // Project along the takeoff angle. Loft costs more speed on steep lips,
  // but it must never leave the rider hanging above a high kicker.
  const height = Math.min(1, Math.max(0, run.h / 10));
  const load = Math.sqrt(run.charge) * (.72 + .28 * Number(run.popTimed));
  const lift = run.vy / Math.hypot(run.vy,v);
  const projection = lift * (.17 + load * (.12 + .06 * height));
  run.approach = v;
  run.speed = Math.max(Math.min(v, Pt.brake), v * (1 - projection));
  // On a boost pad the rider covers more ground. Tighten the arc to leave
  // snow for a clean rollout before the following ramp.
  run.gravity += (4.7+3.1*load) * vr((v-28)/11,0,1) - 1.3*height;
}

// Keep angular momentum when the stick springs back. A grab pulls the
// board in and increases rotation speed. Pick a single landing stance
// on release so the target stays stable as the rider slows.
function rotate(axis, angle, input, rate, tuck, time) {
  const dt=Ae.fixedDt;
  if (Math.abs(input)<Lt.neutral || Math.sign(input)!==axis.locked) axis.locked=0;
  const drive=axis.locked ? 0 : mH(input);
  if (drive) {
    axis.engaged=true;
    axis.velocity=Hu(axis.velocity,drive*axis.top*rate,axis.accel*dt);
    return angle+axis.velocity*dt;
  }
  if (axis.engaged) {
    axis.engaged=false;
    // At full speed follow the spin into the next half-turn. A sustained
    // grab carries it further. Keep time to stop close to the snow.
    const carry=axis.arc===180 ? .34*tuck : 0;
    const strength=vr(Math.abs(axis.velocity)/axis.top,0,1);
    const lead=Math.min(time*.64,axis.arc/axis.top*(.5+carry)*strength*strength);
    axis.target=Nh(angle+axis.velocity*lead,axis.arc);
    if (Math.abs(axis.target-angle)>axis.stop*time*.9)
      axis.target=Nh(angle,axis.arc);
  }
  const distance=axis.target-angle;
  const remaining=Math.max(dt,time-Lt.catchLead);
  const coast=Math.max(.56*axis.top,Math.abs(axis.velocity)*.969,Math.abs(distance)*1.24/remaining);
  const stop=Math.sqrt(axis.accel*Math.abs(distance));
  const goal=Math.sign(distance)*Math.min(axis.stop,coast,stop);
  axis.velocity=Hu(axis.velocity,goal,axis.accel*dt*(distance*axis.velocity<0 ? 2 : 1));
  if (Math.abs(distance)<.01 || distance*axis.velocity>0 && Math.abs(distance)<=Math.abs(axis.velocity)*dt) {
    axis.velocity=0;
    return axis.target;
  }
  return angle+axis.velocity*dt;
}

// Keep the left stick for line corrections all the way through a jump.
// Only right-stick gestures (also mapped to arrows) change body rotation.
function airGuide(run, input, spin, flip) {
  const c=run.control;
  if (Math.abs(flip)<Lt.neutral) c.blockFlick=false;
  const tuck=run.grab ? vr(run.held/.24,0,1) : 0;
  const combined=Math.hypot(mH(spin),c.blockFlick ? 0 : mH(flip));
  const rate=(1+.2*tuck)/Math.max(1,combined*.81);
  run.spin=snowRotate(c.yaw,run.spin,spin,rate,tuck,run.landingIn);
  run.flip=snowRotate(c.pitch,run.flip,c.blockFlick ? 0 : -flip,rate,tuck,run.landingIn);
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
  const slip = Math.min(1, Math.abs(run.vx) / Math.max(1, run.speed));
  const offAxis = Math.max(0, (error - Lt.landingClean) / (Pt.flipGrace - Lt.landingClean));
  const loss = .13 * offAxis + slip * slip * .09 + .035 * run.impact * offAxis;
  run.vx *= 1 - Math.min(.38, slip * .28 + offAxis * .15);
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
  run.speed=Math.max(Pt.brake,(run.speed+Math.min(0,exit))*(1-loss));
  run.control.exitImpulse=Math.max(0,exit)*(1-loss)+(perfect && run.approach ? 1.65 : 0);
}

function pathSpeed(run, dial=false) {
  // Let the speedometer settle with the knees as the descent is absorbed.
  // The actual vertical velocity still reaches zero on the contact tick.
  const vertical = run.air ? run.vy - Pt.slope * run.speed :
    dial && run.settle>0 ? (run.contactVy-Pt.slope*run.speed)*run.settle**2 : 0;
  return Math.hypot(run.speed, run.vx, vertical);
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
    if (s >= start && s < end - 3 && Math.abs(center - x) < is.catchDistance) return true;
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
  const edits = [
    ['class h2{', 'const snowGlide='+glide.toString()+',snowTakeoff='+takeoff.toString()+
     ',snowReleaseAtLip='+releaseAtLip.toString()+',snowRotate='+rotate.toString()+
     ',snowTouchdown='+touchdown.toString()+',snowPathSpeed='+pathSpeed.toString()+
     ',snowRailLine='+railLine.toString()+',snowCarve='+carve.toString()+',snowAirGuide='+airGuide.toString()+
     ';class h2{gravity=Pt.gravity;approach=0;contactVy=0;landedAt=-10;railEntry=0;railIntent=false;'],
    [source.slice(axis,controls),''],
    ['class bH{yaw=', 'class bH{compression=0;pump=0;rebound=0;exitImpulse=0;queuedLip=0;launchDrive=0;yaw='],
    [source.slice(ground,flick),'ground(t,e,s,i,n,target){const r=snowCarve(t,e,s,target);'],
    ['this.speed=Hu(this.speed,l,(this.speed<l?Pt.accel:this.fall?Lt.slideDrag:r?Lt.brakeDrag:Pt.drag)*$e),h=this.control.ground(this,t,e,s,!this.waitRelease&&!this.fall&&this.rail<0)',
     'h=this.control.ground(this,t,e,s,!this.waitRelease&&!this.fall&&this.rail<0,l)'],
    ['this.airPress=this.buffered=this.load=this.flick=0','this.queuedLip=this.exitImpulse=this.rebound=this.compression=this.pump=this.launchDrive=this.airPress=this.buffered=this.load=this.flick=0'],
    ['this.yaw.velocity=this.coil*Lt.windSpin','this.yaw.engaged=true,this.yaw.velocity=this.coil*Lt.windSpin'],
    ['this.rightAir=Math.abs(this.coil)>Lt.trickGate', 'this.rightAir=Math.abs(this.coil)>Lt.trickGate||t.popTimed&&Math.abs(s)>Lt.trickGate'],
    ['this.edge*=1-Lt.edgeOut*Es,this.pressure*=1-Lt.edgeOut*Es','this.pressure*=1-Lt.edgeOut*Es'],
    ['rightAir=!1;skipX=0;skipY=0;', 'rightAir=!1;'],
    ['this.skipX=Math.abs(e.moveX)>Lt.neutral?Math.sign(e.moveX):0,this.skipY=Math.abs(e.moveY)>Lt.neutral?Math.sign(e.moveY):0,',''],
    [source.slice(air,unwind),'snowAirGuide(t,e,s,i),'],
    // Rivals choose their tricks through the same axes as the player.
    ['super.step(i)}}class eh extends h2','const spin=this.air?i.moveX:0;if(this.air)i.moveX=0;super.step(i,spin,0)}}class eh extends h2'],
    ['start:12,cruise:26,boost:39,brake:9,accel:6','start:9,cruise:27,boost:39.5,brake:5,accel:8.4'],
    ['this.cruise=t+o*1.35','this.cruise=t+2.6+o*1.35'],
    ['steer:.64,brakeDrag:24','steer:.915,brakeDrag:34'],
    ['tuckBonus:4.5,carveDrag:2.6,climbLoss:7','tuckBonus:4.7,carveDrag:3.4,climbLoss:10.4'],
    ['g>0&&g<1&&!this.fall&&(this.speed=Math.max(Pt.brake,this.speed-g*Lt.climbLoss/this.speed))',
     'Math.abs(g)<1&&!this.fall&&!r&&(this.speed=vr(this.speed-g*Lt.climbLoss*(g>0?1:.76)/Math.max(1,this.speed),Math.min(this.speed,Pt.brake),Pt.boost))'],
    ['2*M/w*this.speed+vr(k,-14,Lt.popSlope)+Pt.autoPop',
     'this.speed*(2*M/w)/Math.hypot(1,2*M/w)+vr(k,-14,Lt.popSlope)+Pt.autoPop+Math.min(2.4,this.speed*.065)'],
    ['gravity:19,charge:.55,pop:7,autoPop:2,spin:335,flip:268','gravity:15.5,charge:.40,pop:7.8,autoPop:2.2,spin:472,flip:362'],
    ['airTimeMax:4,windSpin:245','airTimeMax:5.25,windSpin:365'],
    ['spinIn:2440,flipIn:1840,catchLead:.07,spinCatch:465,flipCatch:485,airGuide:6.5,maxDrift:10',
     'spinIn:3890,flipIn:2760,catchLead:.085,spinCatch:545,flipCatch:528,airGuide:10.5,maxDrift:13'],
    ['const p=!m&&g<-22*$e;', 'h=snowReleaseAtLip(this,h,m);const p=!m&&g<-22*$e;'],
    ['this.charge=0,this.used=this.grabPoints', 'snowTakeoff(this,m),this.charge=0,this.used=this.grabPoints'],
    ['this.landingIn=0,this.h=t,this.vy=0','this.landingIn=0,this.h=t,this.contactVy=this.vy,this.vy=0'],
    ['i>Lt.landingGood&&(this.speed*=Lt.hardLoss)','snowTouchdown(this,i,o,e)'],
    ['this.cork=0,this.popTimed=!1,this.lipIn=1/0','this.gravity=Pt.gravity,this.approach=0,this.cork=0,this.popTimed=!1,this.lipIn=1/0'],
    ['xi("sn-speed",String(l||t.done?0:Math.round(t.speed*3.6)))',
     'xi("sn-speed",String(l||t.done?0:Math.round(snowPathSpeed(t,true)*3.6)))'],
    ['this.control.air(this,t,e,s,!this.waitRelease),this.tricks(t)',
     'this.control.air(this,t,e,s,!this.waitRelease),this.railIntent=snowRailLine(this,t),this.tricks(t)'],
    ['const e=t.btn,s=AH(e,this.railRelease)','const e=t.btn,s=this.railIntent?0:AH(e,this.railRelease)'],
    ['this.h<=f?this.land(f):this.predict()',
     'this.railIntent&&this.h<=is.railHeight&&this.alignment<=1&&(!this.used||this.release>=Pt.grabRelease)&&(!this.special||this.cork===1)?(this.land(is.railHeight),this.grind(t)):this.h<=f?this.land(f):this.predict()'],
    ['this.rail=n,this.railTime=0,this.railStart=this.x','this.rail=n,this.railTime=0,this.railEntry=this.h,this.railStart=this.x'],
    ['this.h=is.railHeight*i*(2-i)','this.h=this.railEntry+(is.railHeight-this.railEntry)*i*(2-i)'],
    // Build speed along the rail. Bank the long slide bonus only on a successful landing.
    ['this.speed=Math.max(this.speed,is.railSpeed),this.railPoints=Math.round(this.railTime*185)',
     'this.speed+=Math.max(0,is.railSpeed-this.speed)*(1-Math.exp(-1.85*$e)),this.railPoints=Math.round(this.railTime*185+Math.max(0,this.railTime-1.25)*210)'],
    ['this.last=this.label="BOARDSLIDE"','this.last=this.label=this.railTime>=1.25?"LONG RAIL + BOARDSLIDE":"BOARDSLIDE"'],
    ['t.rail>=0?"BOARDSLIDE  "+t.railPoints','t.rail>=0?(t.railTime>=1.25?"LONG RAIL  ":"BOARDSLIDE  ")+t.railPoints']
  ];
  for (const [before, after] of edits) {
    const pos = source.indexOf(before);
    if (pos < 0 || pos !== source.lastIndexOf(before)) throw Error('Snowboard version mismatch: '+before);
    source = source.replace(before, () => after);
  }
  return source;
}

// Fixed 60 Hz simulation. Height and vertical speed are relative to the downhill plane.
function glide(run, target, braking) {
  const v = run.speed, dt = Ae.fixedDt;
  if (run.rail >= 0) return v;
  if (run.fall || braking)
    return Hu(v, target, dt * (v < target ? Pt.accel : run.fall ? Lt.slideDrag : Lt.brakeDrag));
  const ratio = v / target;
  const drive = (run.turbo ? 13 : Pt.accel + 9.81 * Pt.slope) * (1 - .72 * ratio * ratio);
  const drag = run.ice ? 1.4 : run.alpine && Math.abs(run.x) > Pt.bankStart ? 9 : 3.2;
  // Absorb extra speed over the run-out, retaining momentum when a boost ends.
  const settle = Math.max(0, 1 - (run.time - run.landedAt) / 1.65);
  return v < target ? Math.min(target, v + dt * drive)
                    : Math.max(target, v - dt * (drag + (.36 + .97 * settle) * (v - target)));
}

function takeoff(run, ramp) {
  const v = run.speed;
  run.approach = 0;
  run.gravity = Pt.gravity;
  if (!ramp && !run.popTimed) return;
  // Convert forward momentum to loft at the lip. A charged pop on a
  // high kicker gives more rotation time but less horizontal range.
  const height = Math.min(1, Math.max(0, run.h / 10));
  const load = Math.sqrt(run.charge) * (.72 + .28 * Number(run.popTimed));
  const lift = Math.min(1, run.vy / Math.max(1, v));
  const projection = (ramp ? .11 * lift : .05) + height * (.05 + .41 * load);
  run.approach = v;
  run.speed = Math.max(Math.min(v, Pt.brake), v * (1 - projection));
  run.gravity -= height * (1.3 + 1.15 * load);
}

function touchdown(run, error, perfect) {
  const slip = Math.min(1, Math.abs(run.vx) / Math.max(1, run.speed));
  const offAxis = Math.max(0, (error - Lt.landingClean) / (Pt.flipGrace - Lt.landingClean));
  const loss = .13 * offAxis + slip * slip * .09 + .035 * run.impact * offAxis;
  run.vx *= 1 - Math.min(.38, slip * .28 + offAxis * .15);
  // Redirect part of the descent onto the downhill line. Don't reward hopping on flat snow.
  let speed = run.speed;
  if (run.approach) {
    const downhill = Math.max(0, -run.contactVy + Pt.slope * run.speed);
    speed = Math.max(speed, Math.min(run.approach + 8.5, Math.hypot(speed, .91 * downhill)));
    run.landedAt = run.time;
  }
  run.speed = Math.min(Pt.boost, speed * (1 - loss) + (perfect ? 1.65 : 0));
}

function pathSpeed(run) {
  const vertical = run.air ? run.vy - Pt.slope * run.speed : 0;
  return Math.hypot(run.speed, run.vx, vertical);
}

// RB doubles as a grab in the air. Let the rider open up over an incoming
// rail without releasing RB, and require a clean board alignment at contact.
function railLine(run, input) {
  const btn = input.btn;
  if (!run.alpine || !btn?.rb || btn.lb || btn.lt || btn.rt || input.jump ||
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
  const edits = [
    ['class h2{', 'const snowGlide='+glide.toString()+',snowTakeoff='+takeoff.toString()+
     ',snowTouchdown='+touchdown.toString()+',snowPathSpeed='+pathSpeed.toString()+
     ',snowRailLine='+railLine.toString()+
     ';class h2{gravity=Pt.gravity;approach=0;contactVy=0;landedAt=-10;railEntry=0;railIntent=false;'],
    ['start:12,cruise:26,boost:39,brake:9,accel:6','start:11.1,cruise:23.5,boost:33.333,brake:9,accel:4.65'],
    ['this.cruise=t+o*1.35','this.cruise=t-2.5+o*1.35'],
    ['tuckBonus:4.5,carveDrag:2.6,climbLoss:7','tuckBonus:3.5,carveDrag:2.6,climbLoss:10.4'],
    ['Hu(this.speed,l,(this.speed<l?Pt.accel:this.fall?Lt.slideDrag:r?Lt.brakeDrag:Pt.drag)*$e)', 'snowGlide(this,l,r)'],
    ['r*t.speed*Lt.steer*(1-this.brake*.32)', '(r*.42+this.edge*.58)*t.speed*Lt.steer*(1-this.brake*.32)'],
    ['Math.abs(this.edge)*Lt.carveDrag+this.pressure*Lt.turnLoss',
     'this.edge**2*Lt.carveDrag*.72+this.pressure*Lt.turnLoss*Math.min(2,Math.abs(u)/75+this.brake)'],
    ['g>0&&g<1&&!this.fall&&(this.speed=Math.max(Pt.brake,this.speed-g*Lt.climbLoss/this.speed))',
     'Math.abs(g)<1&&!this.fall&&!r&&(this.speed=vr(this.speed-g*Lt.climbLoss*(g>0?1:.76)/Math.max(1,this.speed),Math.min(this.speed,Pt.brake),Pt.boost))'],
    ['2*M/w*this.speed+vr(k,-14,Lt.popSlope)+Pt.autoPop',
     'this.speed*(2*M/w)/Math.hypot(1,2*M/w)+vr(k,-14,Lt.popSlope)+Pt.autoPop+Math.min(2.4,this.speed*.065)'],
    ['gravity:19,charge:.55,pop:7,autoPop:2','gravity:15.5,charge:.55,pop:7.8,autoPop:2.2'],
    ['airTimeMax:4,windSpin','airTimeMax:5.25,windSpin'],
    ['spinIn:2440,flipIn:1840,catchLead:.07','spinIn:2140,flipIn:1650,catchLead:.084'],
    ['this.charge=0,this.used=this.grabPoints', 'snowTakeoff(this,m),this.charge=0,this.used=this.grabPoints'],
    ['this.landingIn=0,this.h=t,this.vy=0','this.landingIn=0,this.h=t,this.contactVy=this.vy,this.vy=0'],
    ['i>Lt.landingGood&&(this.speed*=Lt.hardLoss)','snowTouchdown(this,i,o)'],
    ['this.cork=0,this.popTimed=!1,this.lipIn=1/0','this.gravity=Pt.gravity,this.approach=0,this.cork=0,this.popTimed=!1,this.lipIn=1/0'],
    ['xi("sn-speed",String(l||t.done?0:Math.round(t.speed*3.6)))',
     'xi("sn-speed",String(l||t.done?0:Math.round(snowPathSpeed(t)*3.6)))'],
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

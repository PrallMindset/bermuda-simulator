// Fixed 60 Hz simulation. Height and vertical speed are relative to the downhill plane.
function glide(run, target, braking) {
  const v = run.speed, dt = Ae.fixedDt;
  if (run.fall || braking || run.rail >= 0)
    return Hu(v, target, dt * (v < target ? Pt.accel : run.fall ? Lt.slideDrag : braking ? Lt.brakeDrag : Pt.drag));
  const ratio = v / target;
  // Ease into cruising speed. Carry surplus speed out of a boost.
  const drive = (run.turbo ? 10 : Pt.accel + 9.81 * Pt.slope) * (1 - .78 * ratio * ratio);
  const drag = run.ice ? 1.4 : run.alpine && Math.abs(run.x) > Pt.bankStart ? 9 : 3.2;
  return v < target ? Math.min(target, v + dt * drive)
                    : Math.max(target, v - dt * (drag + .36 * (v - target)));
}

function touchdown(run, error, perfect) {
  const slip = Math.min(1, Math.abs(run.vx) / Math.max(1, run.speed));
  const offAxis = Math.max(0, (error - Lt.landingClean) / (Pt.flipGrace - Lt.landingClean));
  const loss = .13 * offAxis + slip * slip * .09 + .035 * run.impact * offAxis;
  run.vx *= 1 - Math.min(.38, slip * .28 + offAxis * .15);
  run.speed = Math.min(Pt.boost, run.speed * (1 - loss) + (perfect ? 1.65 : 0));
}

export function improveSnow(source) {
  const edits = [
    ['class h2{', 'const snowGlide='+glide.toString()+',snowTouchdown='+touchdown.toString()+';class h2{'],
    ['Hu(this.speed,l,(this.speed<l?Pt.accel:this.fall?Lt.slideDrag:r?Lt.brakeDrag:Pt.drag)*$e)', 'snowGlide(this,l,r)'],
    // Build lateral force as the board rolls onto the new edge.
    ['r*t.speed*Lt.steer*(1-this.brake*.32)', '(r*.42+this.edge*.58)*t.speed*Lt.steer*(1-this.brake*.32)'],
    ['Math.abs(this.edge)*Lt.carveDrag+this.pressure*Lt.turnLoss',
     'this.edge**2*Lt.carveDrag*.72+this.pressure*Lt.turnLoss*Math.min(2,Math.abs(u)/75+this.brake)'],
    ['g>0&&g<1&&!this.fall&&(this.speed=Math.max(Pt.brake,this.speed-g*Lt.climbLoss/this.speed))',
     'Math.abs(g)<1&&!this.fall&&!r&&(this.speed=vr(this.speed-g*Lt.climbLoss*(g>0?1:.76)/Math.max(1,this.speed),Math.min(this.speed,Pt.brake),Pt.boost))'],
    // Convert a bounded fraction of takeoff speed into lift, including on steep lips.
    ['2*M/w*this.speed+vr(k,-14,Lt.popSlope)+Pt.autoPop',
     'this.speed*(2*M/w)/Math.hypot(1,2*M/w)+vr(k,-14,Lt.popSlope)+Pt.autoPop+Math.min(2.4,this.speed*.065)'],
    ['gravity:19,charge:.55,pop:7,autoPop:2','gravity:18.4,charge:.55,pop:7.8,autoPop:2.2'],
    ['spinIn:2440,flipIn:1840,catchLead:.07','spinIn:2140,flipIn:1650,catchLead:.084'],
    ['i>Lt.landingGood&&(this.speed*=Lt.hardLoss)','snowTouchdown(this,i,o)'],
    // Hold the wider framing over jumps and look further down the course at speed.
    ['(Jo(c+19)-Jo(c-3))/22','(Jo(c+15+r.speed*.25)-Jo(c-3))/(18+r.speed*.25)'],
    ['r.turbo&&!r.air?Hs.boostFov:p?61:Hs.fov+Math.min(8,r.speed*.25)-Math.abs(this.orbit)*9',
     'p?61:Hs.fov+Math.min(16,r.speed*.36)+(r.turbo?2:0)-Math.abs(this.orbit)*6'],
    ['this.height*.13-Math.abs(this.orbit)*Hs.grabDolly','this.height*.28+Math.max(0,r.speed-22)*.032-Math.abs(this.orbit)*Hs.grabDolly']
  ];
  for (const [before, after] of edits) {
    const pos = source.indexOf(before);
    if (pos < 0 || pos !== source.lastIndexOf(before)) throw Error('Snowboard version mismatch: '+before);
    source = source.replace(before, () => after);
  }
  return source;
}

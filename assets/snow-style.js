// Fixed-step riding mechanics feed the same interpolated skeleton used for
// the local racer, other players and replay. All offsets are in board space.
function createSnowStance() {
  const approach = (a,b,dt,rate,reset) => reset ? b : a + (b-a) * (1-Math.exp(-dt*rate));
  // The hand on the board uses the existing measured contact. The free arm
  // sweeps in the opposite direction as the legs kick the board out. The
  // last three columns are the extra pitch, roll and yaw at full extension.
  const holds=[
    [0,0,0, 0,0,0],
    [ .64, .58, .12,  .18,-.15, .29], // Indy
    [-.82, .49, .03,  .24, .12, .23], // Melon
    [-.66, .64,-.22, -.11,-.14,-.27], // Mute
    [-.77, .24,-.43,  .27, .17,-.27], // Nose
    [ .79, .29, .34, -.33,-.14, .29], // Tail
    [ .88, .41, .32, -.28, .23,-.33], // Stalefish
    [-.58, .72, .17,  .24, .25, .48], // Method
    [ .39, .76,-.38,  .16,-.23,-.24]  // Seatbelt
  ];
  // Replicated riders only transmit angles. Use the same signed shoulder
  // lead as the local stick, holding it between successive network samples.
  function drive(p,run,reset) {
    const delta=run.time-p.angleTime;
    if (!run.air || !run.airTime || reset) p.pitchRate=p.spinRate=0;
    else if (delta>0) {
      p.spinRate=Xh(((run.spin||0)-p.lastSpin)/(Pt.spin*delta),-1,1);
      p.pitchRate=Xh(((run.flip||0)-p.lastFlip)/(Pt.flip*delta),-1,1);
    }
    return p.spinRate;
  }

  // Spot a switch landing as the last half turn winds down. Do not
  // change the leading shoulder on each half turn of a continuous spin.
  function spotStance(p,run,dt,reset) {
    if (run.air) {
      const late=run.vy<0 && run.landingIn<.42;
      const unwinding=run.vy<0 && run.landingIn<.89 && Math.abs(p.spinRate)<.49 &&
        Math.abs(run.spin-180*Math.round(run.spin/180))<64;
      if (!late && !unwinding) return;
    }
    p.stance=approach(p.stance,run.switchFoot?-1:1,dt,run.air?8:11,reset);
  }

  function step(p,run,dt,reset,ramp) {
    const input=run.control;
    const ground=!run.air && !run.fall && run.rail<0;
    const air=run.air && !run.fall;
    const extension=air ? $a(run.airTime,0,.084) : 1;
    const pace=$a(Math.hypot(run.speed,run.vx),5,24);
    const slide=Math.min(1,Math.abs(p.skid));
    const line=Math.atan2(run.vx,Math.max(1,run.speed));
    const steer=Xh((input.turnRate||0)*.20,-1,1);
    const direction=Xh(.94*input.edge+.12*line+.13*steer-.17*(input.bank||0),-1,1)*p.stance;
    // Let the nose lead the line, especially when the tail washes out on
    // ice. Replicated riders can recover slip from edge and heading.
    const drift=input.slip??Xh((input.edge*.8-line)*1.5,-1,1);
    const slip=drift*(run.ice?.53:.31)*(1-.78*slide);
    p.slip=approach(p.slip,ground?slip:0,dt,21,reset);
    p.sight=approach(p.sight,ground?.32*input.edge+.23*steer:0,dt,14,reset);
    p.bite=approach(p.bite,ground?input.pressure*pace:0,dt,13,reset);
    // Bound the ankle roll rate through a hard reversal. The hips cross
    // over the flat deck, then load the new edge before the hands follow.
    const edge=ground ? direction*(.44+.56*pace)*(1-.91*slide) : 0;
    const want=approach(p.cut,edge,dt,ground?22:23,reset);
    const limit=dt*6.65;
    p.cut=reset||!ground||!limit?want:p.cut+limit*Math.tanh((want-p.cut)/limit);
    p.inside=approach(p.inside,p.cut,dt,ground?15:21,reset);
    p.followArm=approach(p.followArm,p.inside,dt,ground?11:17,reset);
    const unload=ground ? Math.max(input.pump||0,Math.abs(p.cut-p.inside)*1.25) : 0;
    p.unload=approach(p.unload,Math.min(1,unload),dt,17,reset);
    const start=input.launchDrive||0;
    p.startDrive=approach(p.startDrive,ground?start:0,dt,19,reset);
    p.runIn=approach(p.runIn,ground?Math.max(run.charge,.76*p.compress):0,dt,8+10*extension,reset);
    p.racing=approach(p.racing,ground?Math.max(p.boost,p.speedTuck,start*.9):0,dt,15,reset);
    p.onSnow=approach(p.onSnow,Number(ground),dt,ground?14:7+12*extension,reset);
    const loading=Math.abs(p.inside), soft=1-loading;
    const work=.19+.13*pace+.41*p.racing*soft+.22*loading+.18*p.bite+
      .25*slide+.62*p.runIn+.1*p.startDrive-.36*p.unload;
    const lip=$a(ramp,.64,1);
    p.release=approach(p.release,ground?$a(ramp,.42,.95):0,dt,air?8:27,reset);
    const flex=ground ? Math.max(.16,Math.min(.96,work)-.42*lip) : run.air ? .045 : .28;
    // Damped leg extension. Keep compression velocity across the lip
    // so the knees continue to push through the first instant of flight.
    const spring=air?13+11*extension:26;
    const error=p.flex-flex, speed=p.flexSpeed+spring*error;
    const decay=Math.exp(-spring*dt);
    p.flexSpeed=reset?0:(p.flexSpeed-spring*speed*dt)*decay;
    p.flex=reset?flex:flex+(error+speed*dt)*decay;

    // Let the legs finish extending before pulling the bindings up. A
    // straight air opens at the apex. A spin keeps the knees by the chest.
    const phase=air ? run.airTime/Math.max(.01,run.airTime+(run.landingIn||0)) : 0;
    const crest=$a(phase,.17,.51)*(1-$a(phase,.51,.86));
    const turn=Math.min(1,Math.hypot(p.wind,p.flip));
    const free=air ? $a(run.airTime,.09,.32)*(1-p.open) : 0;
    const sweep=air ? $a(run.airTime,0,.157)*(1-$a(run.airTime,.157,.41))*(1-p.open) : 0;
    p.sweep=approach(p.sweep,sweep,dt,27,reset);
    p.drawIn=approach(p.drawIn,free*(.35+.65*turn+.54*crest*(1-turn)),dt,22,reset);
    p.floatOut=approach(p.floatOut,crest*free*(1-.83*turn),dt,17,reset);
    p.extend=approach(p.extend,free*$a(phase,.4,.7)*(1-.7*turn),dt,16,reset);
    p.wrap=approach(p.wrap,free*turn,dt,20,reset);
    // The leg extension following a catch is keyed to the grab, not the
    // button state. Keep the contact glued while the board changes angle.
    p.holdAge=reset||!p.reach ? 0 : p.holdAge+dt;
    const pull=$a(p.holdAge,.18,.51)*(1-.74*$a(p.holdAge,.56,1.14));
    const poke=(.83*pull+.33*crest+.24*p.tweak+.3*Math.sin(Math.PI*(run.cork||0)))*
      $a(run.landingIn||0,.25,.62);
    p.poke=approach(p.poke,air&&p.reach ? Math.min(1,poke) : 0,dt,21,reset);
    const age=1-run.settle;
    const smooth=ground&&run.settle>0 ? $a(age,.32,.72)*(1-$a(age,.72,1)) : 0;
    p.recover=smooth*(.32+.68*(run.impact||0));
  }

  // Apply pitch, edge and turn together about the rider's centre.
  function board(p,g,pitch,roll,yaw) {
    const hold=holds[p.grab], poke=p.poke*g, side=p.stance;
    const fold=p.drawIn*(1-g);
    const press=Lt.pressAngle*p.press;
    const kick=p.pop*side;
    pitch+=.05*kick+hold[3]*poke+.17*fold*p.flip+side*(.06*p.sweep-.072*p.extend)*(1-g);
    roll+=hold[4]*poke+.16*fold*p.wind+(.16*p.floatOut-.18*p.extend)*(1-g);
    yaw+=hold[5]*poke+side*((.45*p.floatOut-.19*p.extend)*(1-g)-.08*p.pop)
      +.15*fold*p.wind-p.slip-.13*p.skid;
    if (g) {
      const grab=Q0[p.grab];
      pitch+=g*(p.grab===7?.47:grab.edge<0?.075*grab.hand:-.34*grab.edge*grab.pitch);
      roll-=g*grab.roll*(grab.edge>0?.16:.26);
    }
    p.deck.setFromAxisAngle(Oh,yaw).multiply(Zf.setFromAxisAngle(M1,-pitch))
      .multiply(Zf.setFromAxisAngle(Hb,roll));
    const lift=.12*p.tuck+.16*g+.065*p.compact*(1-g)+.12*fold;
    const base=$t.deckY+Lt.pressAxis*Math.abs(Math.sin(press))+
      .16*Math.abs(Math.sin(roll))*(1-p.flight)-p.onSnow*(.017+.043*(1-Math.cos(roll)));
    p.origin.set(0,base+lift,0);
  }

  // The board follows steering with a slight delay. Resolve the slope in
  // that heading, otherwise a skid into a bank buries the nose or tail.
  function surface(rider,run,pitch,cross,line) {
    if (run.air || run.fall || run.rail>=0) return;
    const delta=rider.heading-Math.atan(line);
    const c=Math.cos(delta), s=Math.sin(delta), grade=Math.tan(pitch);
    const matched=Math.atan(grade*c-cross*s);
    const bank=-Math.atan((cross*c+grade*s)*Math.cos(matched));
    rider.pitch+=.88*Xh(matched-rider.pitch,-.08,.08);
    rider.roll+=.88*Xh(bank-rider.roll,-.08,.08);
  }

  // In flight the rider pulls the deck to the body. Estimate the centre
  // after solving the legs and translate rider and bindings as one unit.
  const center=new S, point=new S;
  function balance(p,root,rig,height) {
    const blend=$a(p.flight,.06,.94)*(1-p.fall);
    if (blend<=0) return;
    const spine=rig.spine, chest=spine[spine.length-1]||rig.hips;
    center.setFromMatrixPosition(rig.hips.matrixWorld).multiplyScalar(.52);
    center.addScaledVector(point.setFromMatrixPosition(chest.matrixWorld),.24)
      .addScaledVector(point.setFromMatrixPosition((rig.head||chest).matrixWorld),.08);
    for (const chain of rig.legs) center.addScaledVector(point.setFromMatrixPosition(chain[1].matrixWorld),.08);
    point.set(.056,.84*height+.041-.055*p.wrap,0).sub(center).multiplyScalar(blend);
    root.position.add(point);
    p.origin.add(point);
    root.updateWorldMatrix(!0,!0);
  }

  function incline(p) {
    return p.cut*(.55+.25*p.bite+.156*Math.max(0,p.inside))+
      p.stance*p.skid*(.18+.16*p.bite);
  }

  // Both the hip blend and shoulder reach use the fully caught pose.
  // Measuring reach from the moving hip makes the arm appear too short
  // on release and snaps the torso back toward the departing board.
  const hipTarget=new S;
  function gripHip(hold,tip,heel,height,poke) {
    return hipTarget.set(
      hold.shift*(tip?1.12:heel?-.38:.72+.25*poke),
      height*(tip?.55:heel?.465:.515)+.032*poke,
      tip?-.155:heel?-.194:-.177
    );
  }

  function gripAngle(shoulder,span,arm,grip) {
    // Cosine rule for the hip/shoulder/wrist triangle. As a short rider
    // releases the grab, ease through full extension instead of switching
    // between a straight arm and a bent one in a single frame.
    const gap=(arm*arm-(span-shoulder)**2)/Math.max(1e-8,2*shoulder*span);
    const slack=.5*(gap+Math.hypot(gap,.15*(1-grip)));
    return Math.acos(Xh(1-slack,-1,1));
  }

  function reach(hand,goal,shoulder,arm,grip) {
    hand.lerp(goal,grip);
    if (!grip || grip>=1 || arm<1e-6) return;
    // Keep a little bend while reaching. The elbow should not lock out
    // halfway to the board. At the catch the measured glove target wins.
    const arc=4*grip*(1-grip);
    const limit=1-.036*arc, soft=.13*arc;
    const span=hand.distanceTo(shoulder)/arm;
    const excess=span-(limit-soft);
    if (excess>0) hand.lerp(shoulder,1-(limit-soft*Math.exp(-excess/soft))/span);
  }

  // The pelvis initiates the turn. The shoulders wind against the legs
  // and the head spots the landing before the board comes back in line.
  function body(p,grip) {
    const g=p.onSnow*(1-grip)*(1-p.fall), side=p.stance;
    const lean=p.inside, cut=Math.abs(lean);
    const heel=Math.max(0,-lean), toe=Math.max(0,lean);
    const tuck=p.racing*(1-.92*cut)*(1-.58*p.runIn);
    const slide=Math.abs(p.skid), cross=p.cut-p.inside;
    const fore=side*(-.061*tuck-.06*p.runIn+.05*p.startDrive+.066*p.unload+
      .071*cut-.034*slide);
    const pulse=.012*Math.sin(5.2*p.time)+.007*Math.sin(8.7*p.time);
    p.sink=g*(-.085*tuck+.096*toe+.05*heel-.044*p.runIn+.044*p.unload+pulse*(1-.8*p.runIn));
    p.fore=g*fore;
    p.lateral=g*(.023-.154*toe+.16*heel-.025*tuck-.17*cross-.026*p.skid*side);
    p.pelvis=g*(.14*side*tuck-.07*lean+.11*p.skid+.21*p.slip+.32*p.coil);
    p.counter=g*(-.34*lean+.1*p.skid+.19*side*tuck+.18*cross+.62*p.slip+.87*p.coil);
    p.fold=g*(.29*toe-.23*heel-.07*p.runIn-.17*tuck-.13*p.impact+.045*slide);
    p.tip=g*side*(-1.01*tuck-.18*p.startDrive+.54*toe-1.28*heel-.33*p.runIn+.19*p.impact);
    p.gaze=g*(.22*heel-.12*toe+.085*p.startDrive);
    p.nod=g*side*(.29*heel+.065*cut+.08*p.startDrive);
    const air=p.flight*(1-grip), coil=p.drawIn*(1-grip);
    const turn=air*p.wind, pitch=air*p.flip;
    p.sink+=-.13*coil-.05*p.impact+.041*p.recover-.052*p.open;
    p.fore+=side*(.072*p.pop-.095*coil-.079*p.impact+.092*p.recover+.089*p.extend);
    p.lateral+=-.048*coil-.047*p.impact;
    p.pelvis+=-.21*turn-.12*p.floatOut*side+.1*side*p.extend;
    p.counter+=-.82*turn-.42*p.floatOut*side+.25*side*(p.recover-p.impact)+.31*p.extend*side;
    p.fold+=.38*coil-.12*p.pop+.15*p.impact-.13*p.recover;
    p.tip+=side*(.18*p.pop-.27*p.impact+.19*p.recover-.34*coil+.42*p.extend)-.57*pitch;
    p.gaze+=.17*p.open-.14*coil;
    p.nod+=side*(.18*p.pop-.2*p.impact)-.34*pitch;
  }

  // Remember this rig's forward axis before posing it. Keep the rider
  // looking down the line even when leaning over a loaded edge. Limit
  // correction and share it with the neck to avoid a hard head lock.
  const neutralHead=new ct, target=new ct, rotation=new ct, axis=new S, aim=new ki;
  function neutral(rig) {
    if (rig.head) neutralHead.copy(sn).invert().multiply(rig.head.getWorldQuaternion(rotation));
  }
  function spot(p,rig) {
    const grip=$a(p.reach,0,1);
    const weight=Math.max(p.onSnow,p.flight*(.41+.41*grip),p.open*.79)*(1-p.fall)*(1-p.guard);
    if (!rig.head || weight<.002) return;
    const yaw=-Math.PI*.5+1.50*p.stance-p.sight-.37*p.wind*p.flight;
    const pitch=.14+.17*p.runIn+.08*p.impact+.25*grip+.18*p.open+.21*p.flip;
    target.identity().slerp(p.deck,.43*grip)
      .multiply(rotation.setFromEuler(aim.set(pitch,yaw,.17*p.cut*p.stance,"YXZ")))
      .multiply(neutralHead).multiply(rig.head.getWorldQuaternion(rotation).invert());
    axis.set(target.x,target.y,target.z);
    const arc=2*Math.atan2(axis.length(),Math.abs(target.w));
    if (arc<.0001) return;
    // Let a rider look away during the blind part of a cork. Both paths
    // around an opposed quaternion must meet at the same head pose.
    const angle=Math.min(1.55,arc)*weight*.88*Xh(target.w*2,-1,1);
    axis.normalize().applyQuaternion(rotation.copy(sn).invert());
    if (rig.neck) Ja(rig.neck,axis,.37*angle);
    Ja(rig.head,axis,rig.neck?.63*angle:angle);
  }

  function arms(p,v,arm) {
    const line=.57*p.inside+.43*p.followArm, intensity=Math.abs(line);
    const lead=arm*p.stance, side=p.stance;
    const inside=lead*line<0;
    const carve=$a(intensity,.11,.93);
    const skid=Math.abs(p.skid);
    const tuck=p.racing*(1-.9*intensity)*(1-.58*p.runIn);
    const brake=1-skid, weight=p.onSnow*(1-p.guard)*(1-p.fall);
    const swing=.12*Math.sin(4*p.time+lead)*(.31+intensity);
    // Palms stream behind the back on fast straights and come forward on
    // toe-side transitions. Extend the outside arm to counter the hand drag.
    const x=arm*(.65+.14*skid-.44*tuck)-side*(.64*tuck+.27*p.runIn-.32*p.impact);
    const y=-.49+.08*lead-(.04+.23*lead)*tuck-.19*p.runIn+.21*skid+arm*.14*p.skid+
      lead*.3*p.unload+.31*p.impact-.17*p.rebound+swing;
    const z=.22-.24*tuck+.19*p.runIn+.17*lead*p.cut-(.21+.26*tuck)*lead-.22*p.skid;
    let dx=x,dy=y,dz=z;
    if (carve>0) {
      const a=incline(p),c=Math.cos(a),s=Math.sin(a);
      const down=inside?-.96:.20;
      const across=(inside ? .18 : -.56)*Math.sign(line);
      const k=carve*brake*(1-.38*p.runIn);
      dx+=(arm*(inside ? .22 : .8)-x)*k;
      dy+=(down*c+across*s-y)*k;
      dz+=(-down*s+across*c-z)*k;
    }
    v.x+=(dx-.18*arm*Math.abs(p.coil)-v.x)*weight+side*(.4+.22*lead)*p.release;
    v.y+=(dy+.14*arm*p.coil-v.y)*weight+.22*lead*p.release;
    v.z+=(dz-.44*arm*p.coil-v.z)*weight+.12*lead*p.release;
    const free=(1-p.guard)*(1-p.fall);
    const spin=p.wind, turn=p.drawIn, open=p.open;
    const wind=arm*spin;
    // Sweep up on the takeoff, wrap across the body for rotation, then
    // counterbalance with the trailing arm well above the downhill one.
    const high=lead*(.42*p.sweep-.30*open)+.17*p.sweep;
    const drift=p.floatOut*lead;
    const xAir=arm*(.76-.35*turn-.22*p.wrap+.13*open)+.24*spin*turn-.09*side*p.extend;
    const yAir=-.16+high+.27*wind*turn+.11*open-.53*drift-.16*lead*p.extend;
    const zAir=.12-.29*lead+.45*turn-.43*wind*turn+.31*lead*p.sweep-.14*p.extend;
    const lift=free*Math.max(p.flight,p.sweep,p.open,.31*p.release);
    const flip=$a(Math.abs(p.flip),.09,.82)*p.wrap;
    v.x+=(_e.lerp(xAir,arm*.21,flip)-v.x)*lift;
    v.y+=(_e.lerp(yAir,-.72+.1*lead*p.flip,flip)-v.y)*lift;
    v.z+=(_e.lerp(zAir,.41+.12*lead*p.flip,flip)-v.z)*lift;
    v.x+=side*(.17*p.impact-.13*p.recover);
    v.y+=lead*(-.38*p.impact+.23*p.recover)-.36*p.impact;
    v.z+=.36*p.impact-.15*p.recover;
  }

  function freeHand(p,v,g) {
    if (!g) return;
    const h=holds[p.grab], a=p.poke, side=-Q0[p.grab].hand;
    v.x+=(h[0]+side*(.21-.33*a)-v.x)*g;
    v.y+=(h[1]+.53*(a-.6)+.17*side*p.wind-v.y)*g;
    v.z+=(h[2]-.41*(1-a)+.23*side*p.flip-v.z)*g;
    // Swing around the shoulder on a quick change of grip. A straight
    // interpolation can fold the elbow back through the chest mid-spin.
    const arc=4*g*(1-g);
    v.x+=side*.42*arc;
    v.z+=.18*arc;
  }

  function clear(v,p,arm,grip,pole) {
    if (p.onSnow>.9 && !p.fall && p.flight<.04) v.y=Math.max(.13,v.y);
    // Keep the elbow behind the wrist in transition. A single fixed
    // pole can line up with a descending wrist and flip the elbow.
    const weight=p.onSnow*(1-grip)*(1-p.fall);
    const inner=$a(-arm*p.stance*p.inside,0,.62);
    pole[0]=arm*(.88-.56*weight);
    pole[1]=-.64+.67*grip+weight*(.43+.56*inner);
    pole[2]=-.69-.31*weight;
  }

  // A heel grab turns the palm almost 180 degrees. Take the natural
  // forearm twist out before slerp so the wrist cannot suddenly choose
  // the other way round. Share the twist without moving the glove.
  function wrist(hand,goal,glove,left,heel,tip,amount) {
    const forearm=hand.parent;
    const twist=(left?-1:1)*(heel?1.52:tip?.73:0);
    if (twist) {
      axis.set(0,0,1).applyQuaternion(glove.q);
      goal.multiply(rotation.setFromAxisAngle(axis,-twist));
      hand.quaternion.slerp(goal,amount).multiply(rotation.setFromAxisAngle(axis,twist*amount));
      axis.copy(hand.position).multiply(forearm.scale).normalize();
      forearm.quaternion.multiply(rotation.setFromAxisAngle(axis,twist*amount));
      hand.quaternion.premultiply(rotation.invert());
    } else hand.quaternion.slerp(goal,amount);
    forearm.updateWorldMatrix(!1,!0);
  }
  return {step,incline,board,gripHip,gripAngle,reach,body,arms,freeHand,drive,spotStance,neutral,spot,clear,balance,surface,wrist};
}

export function improveSnowStyle(source) {
  function edit(a,b) {
    const i=source.indexOf(a);
    if(i<0||source.lastIndexOf(a)!==i)throw Error('Snow stance version mismatch: '+a);
    source=source.replace(a,()=>b);
  }
  const channels=['cut','inside','followArm','unload','runIn','racing','onSnow','startDrive','slip','sight','bite',
    'drawIn','floatOut','poke','recover','sweep','extend','wrap','release'];
  edit('class F0{grab=0;', 'const SnowStance=('+createSnowStance.toString()+')();class F0{grab=0;'+
    'holdAge=0;spinRate=0;pitchRate=0;flexSpeed=0;'+channels.map(name=>name+'=0;').join(''));
  edit('static channels=["load","compact"', 'static channels=['+channels.map(x=>JSON.stringify(x)).join(',')+',"load","compact"');
  const begin=source.indexOf('const x=t.air?.035:.205+'),end=source.indexOf('const w=$a(this.reach,0,1)',begin);
  if(begin<0||end<=begin||end-begin>350)throw Error('Snow flex changed');
  edit(source.slice(begin,end),'SnowStance.step(this,t,e,o,m);');
  edit('u=t.air?Xh(h.yaw.velocity/Pt.spin,-1,1):0,g=o?', 'u=SnowStance.drive(this,t,o),g=o?');
  edit('t.air?h.pitch.velocity/Pt.flip:0','t.air?this.pitchRate:0');
  edit('(!t.air||t.vy<0&&d<.9)&&(this.stance+=((t.switchFoot?-1:1)-this.stance)*l)',
       'SnowStance.spotStance(this,t,e,o)');
  edit('grabIn:.225,grabOut:.23,catchTime:.245','grabIn:.265,grabOut:.247,catchTime:.245');
  edit('popExtension:.165,impactPeak:.29','popExtension:.199,impactPeak:.36');
  edit('-.14*this.open+.86*this.impact-.17*this.pop','-.09*this.open+.77*this.impact-.14*this.pop');
  edit('E=this.edge*ve.edgeRoll+.14*this.skid+w*','E=SnowStance.incline(this)+w*');
  const orient=source.indexOf('this.deck.setFromAxisAngle(Oh,v)'), place=source.indexOf('}place(t){t.quaternion.copy(this.deck)',orient);
  if(orient<0||place<=orient||place-orient>400)throw Error('Snow board transform changed');
  edit(source.slice(orient,place),'SnowStance.board(this,w,k,E,v)');
  edit('p=this.trail-this.edge;sn.copy(this.deck)', 'p=this.trail-this.edge;SnowStance.body(this,r);sn.copy(this.deck)');
  // Measure along the unposed leg, independent of the current board roll.
  // World Y collapses as the board goes vertical on a Method or Nose.
  edit('const b=Xh(e.hips.getWorldPosition(kf).y-$t.deckY', 'SnowStance.neutral(e);const b=Xh(e.hips.getWorldPosition(kf).distanceTo(t.getWorldPosition(Ti))');
  edit('A=this.edge*(1-this.flight),y=', 'A=(this.edge+(this.inside-this.edge)*this.onSnow)*(1-this.flight),'+
       'caught=SnowStance.gripHip(l,f,d,b,this.poke),y=');
  edit('b*(.9-.36*u)+g','b*(.9-.36*u+this.sink)+g');
  edit('b*(f?.53:.46),r)', 'caught.y,r)');
  edit('.036*Math.sin(this.time*3)*Math.abs(A),l.shift', '.036*Math.sin(this.time*3)*Math.abs(A)+this.fore,caught.x');
  edit('-.05*Math.abs(this.skid),d?-.13:-.09,r)', '-.05*Math.abs(this.skid)+this.lateral,caught.z,r)');
  edit('D=zH.set(f?f*I:l.z,R-$t.deckY,l.edge*I).applyQuaternion(sn)',
       'wrist=zH.set(f?f*I:l.z,R-$t.deckY,l.edge*I),span=r?wrist.distanceTo(caught):0,D=wrist.applyQuaternion(sn)');
  edit('it=J.length(),gt=G.angleTo(J),$=Math.acos(Xh((et*et+it*it-L*L)/(2*et*it),-1,1))',
       'gt=G.angleTo(J),$=SnowStance.gripAngle(et,span,L,r)');
  edit('+.17*this.skid;Ja(e.hips,Oh,M)', '+.17*this.skid+this.pelvis;Ja(e.hips,Oh,M)');
  edit('+.26*this.press*this.edge,E=.25', '+.26*this.press*this.edge+this.counter,E=.25');
  edit('+.28*this.fall,v=_e.lerp', '+.28*this.fall+this.fold,v=_e.lerp');
  edit('+r*l.tilt;for(let P=e.spine', '+r*l.tilt*(f?.54:.83)+this.tip;for(let P=e.spine');
  edit('+.08*L*this.impact,Vb[1]=.12+.09*u',
       '+.08*L*this.impact+.19*L*this.runIn+.13*this.cut+.17*L*Math.max(0,this.inside),Vb[1]=.12+.09*u+.14*this.racing');
  edit('this.press*.3,mt),G||Ti.lerp', 'this.press*.3,mt),SnowStance.arms(this,Ti,L),G||Ti.lerp');
  edit('G||Ti.lerp(Mf.set(L*.91,f?.23:d?.4:.51,-.31+.35*this.tweak),r)','G||SnowStance.freeHand(this,Ti,r)');
  edit('G&&Ti.lerp(D,r)', 'G&&SnowStance.reach(Ti,D,J,et,r)');
  edit('k1[0]=L*.88,k1[1]=-.64+r*.67,k1[2]=-.69','SnowStance.clear(Ti,this,L,r,k1)');
  edit('Ja(e.head,M1,-v*.48+.08+', 'Ja(e.head,M1,-v*.48+.08+this.gaze+');
  edit('Ja(e.head,Hb,-_*.46+.09*p)', 'Ja(e.head,Hb,-_*.46+.09*p-this.nod)');
  edit('+.43*this.skid-k*(1-r*.85)-M;', '+.43*this.skid-k*(1-r*.85)-M-.58*this.wind*this.flight;');
  edit('a.quaternion.slerp(X5,n),a.updateWorldMatrix(!1,!0)', 'SnowStance.wrist(a,X5,t,e,s,i,n)');
  edit('FH(O[2],K,P===0,d,f,r)}}}', 'FH(O[2],K,P===0,d,f,$a(this.reach,.25,.96))}SnowStance.balance(this,t,e,b)}}');
  edit('this.base.copy(sn).invert();for(let P=0;', 'SnowStance.spot(this,e),this.base.copy(sn).invert();for(let P=0;');
  // Pop, tip the nose into the descent, then match the slope before
  // contact. The binding solver follows this same deck in switch.
  edit('+.13*t.vy/17*f+.09*this.pop+.09*this.flip*f+w*M.pitch',
       '+this.stance*(((t.vy>0?.12:.009)*t.vy/17-.021*this.open)*f+.19*this.pop)+.09*this.flip*f+w*M.pitch');
  // Follow the takeoff with the board, then level out across the arc.
  // Track the local ground plane tightly as the bases come back to snow.
  edit('x=t.air?_e.lerp(d,y,b):d;', 'x=t.air?_e.lerp(d,_e.lerp(Math.atan(Pt.slope),y,t.vy<0?.36:.71),b):d;');
  edit('this.pitch+=(_e.clamp(x,-.66,.58)-this.pitch)*m;',
       'this.pitch+=(_e.clamp(x,-.66,.58)-this.pitch)*(m+(1-m)*(1-b)*.47);');
  edit('this.pivot=.76*A+ve.slidePivot*f,', 'SnowStance.surface(this,t,d,c,r),this.pivot=.76*A+ve.slidePivot*f,');
  // A recovering rider can slide right off a lip. Ease back into the
  // slide if the crash timer restarts while the rider is standing up.
  edit('f=_e.smoothstep(Pt.recovery-t.fall,0,ve.slideIn)*_e.smoothstep(t.fall,0,ve.standUp),u=',
       'f=Math.min(this.last<0?1:this.motion.fall+7*e,_e.smoothstep(Pt.recovery-t.fall,0,ve.slideIn)*_e.smoothstep(t.fall,0,ve.standUp)),u=');
  edit('+.15*this.flight*this.twist+(M.yaw',
       '+.37*this.flight*this.twist-.13*this.open*this.stance+(M.yaw');
  edit('+.24*this.compact-.12*this.open;if(Ti.set',
       '+.24*this.compact-.12*this.open+.26*it*this.pop;if(Ti.set');
  return source;
}

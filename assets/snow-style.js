// Fixed-step riding mechanics feed the same interpolated skeleton used for
// the local racer, other players and replay. All offsets are in board space.
function createSnowStance() {
  const approach = (a,b,dt,rate,reset) => reset ? b : a + (b-a) * (1-Math.exp(-dt*rate));
  // The hand on the board uses the existing measured contact. The free arm
  // sweeps in the opposite direction as the legs kick the board out. The
  // last three columns are the extra pitch, roll and yaw at full extension.
  const holds=[
    [0,0,0, 0,0,0],
    [ .65, .71,-.19,  .28,-.20, .36], // Indy
    [-.86, .04, .46,  .29, .21, .29], // Melon
    [-.57, .70,-.34, -.24,-.24,-.40], // Mute
    [-.93, .26,-.14,  .39, .17,-.37], // Nose
    [ .81, .02, .44, -.41,-.14, .43], // Tail
    [ .63, .49, .43, -.32, .29,-.39], // Stalefish
    [-.71, .05, .69,  .13, .33, .57], // Method
    [ .39, .79,-.41,  .35,-.32,-.37]  // Seatbelt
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

  function step(p,run,dt,reset,ramp) {
    const input=run.control;
    const ground=!run.air && !run.fall && run.rail<0;
    const air=run.air && !run.fall;
    const extension=air ? $a(run.airTime,0,.084) : 1;
    const pace=$a(Math.hypot(run.speed,run.vx),4,22);
    const slide=Math.min(1,Math.abs(p.skid));
    const direction=Xh(.79*input.edge+.52*run.vx/Math.max(1,run.speed),-1,1)*p.stance;
    // The boots tip the deck before the hips load that edge. The shoulders
    // are already pointing at the next turn while the hands trail the last one.
    const edge=ground ? direction*(.53+.47*pace)*(1-.83*slide) : 0;
    p.cut=approach(p.cut,edge,dt,ground?19:22,reset);
    p.inside=approach(p.inside,p.cut,dt,ground?11:21,reset);
    p.followArm=approach(p.followArm,p.inside,dt,ground?8:17,reset);
    const sink=ground ? Math.max(input.pump||0,Math.abs(p.inside-p.followArm)*1.6) : 0;
    p.unload=approach(p.unload,Math.min(1,sink),dt,17,reset);
    const start=input.launchDrive||0;
    p.startDrive=approach(p.startDrive,ground?start:0,dt,19,reset);
    p.runIn=approach(p.runIn,ground?Math.max(run.charge,.76*p.compress):0,dt,8+10*extension,reset);
    p.racing=approach(p.racing,ground?Math.max(p.boost,p.speedTuck,start*.9):0,dt,15,reset);
    p.onSnow=approach(p.onSnow,Number(ground),dt,ground?16:9+17*extension,reset);
    const loading=Math.abs(p.inside), soft=1-loading;
    const work=.20+.096*pace+.42*p.racing*soft+.52*loading+
      .31*slide+.61*p.runIn+.09*p.startDrive-.29*p.unload;
    const lip=$a(ramp,.84,1);
    const flex=ground ? Math.max(.16,Math.min(.96,work)-.26*lip) : run.air ? .045 : .28;
    p.flex=approach(p.flex,flex,dt,air?5+22*extension:15,reset);

    // Let the legs finish extending before pulling the bindings up. A
    // straight air opens at the apex. A spin keeps the knees by the chest.
    const phase=air ? run.airTime/Math.max(.01,run.airTime+(run.landingIn||0)) : 0;
    const crest=$a(phase,.17,.51)*(1-$a(phase,.51,.86));
    const turn=Math.min(1,Math.hypot(p.wind,p.flip));
    const free=air ? $a(run.airTime,.075,.29)*(1-p.open) : 0;
    p.drawIn=approach(p.drawIn,free*(.47+.53*turn+.21*crest*(1-turn)),dt,22,reset);
    p.floatOut=approach(p.floatOut,crest*free*(1-.83*turn),dt,17,reset);
    // The leg extension following a catch is keyed to the grab, not the
    // button state. Keep the contact glued while the board changes angle.
    p.holdAge=reset||!p.reach ? 0 : p.holdAge+dt;
    const pull=$a(p.holdAge,.145,.49)*(1-.59*$a(p.holdAge,.52,.94));
    const poke=.76*pull+.32*crest+.24*p.tweak+.3*Math.sin(Math.PI*(run.cork||0));
    p.poke=approach(p.poke,air&&p.reach ? Math.min(1,poke) : 0,dt,21,reset);
    const age=1-run.settle;
    const smooth=ground&&run.settle>0 ? $a(age,.23,.69)*(1-$a(age,.69,1)) : 0;
    p.recover=smooth*(.32+.68*(run.impact||0));
  }

  // Apply pitch, edge and turn together about the rider's centre. Estimate
  // the hip position in board space, then cancel its orbit around the boots.
  const center=new S;
  function board(p,g,pitch,roll,yaw) {
    const hold=holds[p.grab], poke=p.poke*g, side=p.stance;
    const fold=p.drawIn*(1-g);
    const press=Lt.pressAngle*p.press;
    const kick=p.pop*side;
    pitch+=.15*kick+hold[3]*poke+.21*fold*p.flip;
    roll+=hold[4]*poke+.23*fold*p.wind;
    yaw+=hold[5]*poke+side*(.35*p.floatOut*(1-g)-.15*p.pop)+.19*fold*p.wind;
    p.deck.setFromAxisAngle(Oh,yaw).multiply(Zf.setFromAxisAngle(M1,-pitch))
      .multiply(Zf.setFromAxisAngle(Hb,roll));
    const seat=Q0[p.grab], lift=.14*p.tuck+.16*g+.065*p.compact*(1-g)+.14*fold;
    const base=$t.deckY+Lt.pressAxis*Math.abs(Math.sin(press))+
      .16*Math.abs(Math.sin(roll))*(1-p.flight);
    p.origin.set(0,base+lift,0);
    const blend=Math.max(g,p.flight)*.81*(1-p.fall);
    if (blend>0) {
      center.set(.16+g*((seat.edge<0?.13:.09)-.16),
        .85-.28*fold-.34*g,seat.shift*g+.045*side*(1-g)).applyQuaternion(p.deck);
      p.origin.x+=blend*(.115-center.x);
      p.origin.z-=blend*center.z;
      p.origin.y+=blend*(.834-center.y-lift);
    }
  }

  function incline(p) {
    return p.cut*(.47+.24*Math.abs(p.inside)-.092*Math.max(0,p.inside))+.17*p.skid;
  }

  // The pelvis initiates the turn. The shoulders wind against the legs
  // and the head spots the landing before the board comes back in line.
  function body(p,grip) {
    const g=p.onSnow*(1-grip)*(1-p.fall), side=p.stance;
    const lean=p.inside, cut=Math.abs(lean);
    const heel=Math.max(0,-lean), toe=Math.max(0,lean);
    const tuck=p.racing*(1-.82*cut)*(1-.58*p.runIn);
    const fore=side*(.143*tuck-.128*p.runIn+.064*p.startDrive+.136*p.unload-.046*cut);
    const pulse=.012*Math.sin(5.2*p.time)+.007*Math.sin(8.7*p.time);
    p.sink=g*(-.102*tuck-.064*cut+.058*toe-.057*p.runIn+.077*p.unload+pulse*(1-.8*p.runIn));
    p.fore=g*fore;
    p.lateral=g*(.025+.09*toe+.184*heel-.036*tuck+.04*(p.cut-p.inside));
    p.pelvis=g*(.18*p.cut-.18*side*tuck+.13*p.skid);
    p.counter=g*(-.31*lean-.23*p.skid+.38*(p.cut-p.followArm)+.17*side*tuck);
    p.fold=g*(-.13*toe+.64*heel-.09*p.runIn+.05*tuck-.13*p.impact);
    p.tip=g*side*(-.36*tuck-.16*p.startDrive-.24*cut+.34*lean+.1*p.runIn+.19*p.impact);
    p.gaze=g*(.22*heel-.12*toe+.085*p.startDrive);
    p.nod=g*side*(.29*heel+.065*cut+.08*p.startDrive);
    const air=p.flight*(1-grip), coil=p.drawIn*(1-grip);
    const turn=air*p.wind, pitch=air*p.flip;
    p.sink+=-.095*coil-.075*p.impact+.041*p.recover;
    p.fore+=side*(.093*p.pop-.076*coil-.079*p.impact+.092*p.recover);
    p.lateral+=-.048*coil-.047*p.impact;
    p.pelvis+=-.22*turn-.12*p.floatOut*side;
    p.counter+=-.61*turn-.31*p.floatOut*side+.25*side*(p.recover-p.impact);
    p.fold+=.34*coil-.12*p.pop+.21*p.impact-.17*p.recover;
    p.tip+=side*(.28*p.pop-.27*p.impact+.19*p.recover)-.31*pitch;
    p.gaze+=.12*p.open-.09*coil;
    p.nod+=side*(.18*p.pop-.2*p.impact);
  }

  // Remember this rig's forward axis before posing it. Keep the rider
  // looking down the line even when leaning over a loaded edge. Limit
  // correction and share it with the neck to avoid a hard head lock.
  const neutralHead=new ct, target=new ct, rotation=new ct, axis=new S, aim=new ki;
  function neutral(rig) {
    if (rig.head) neutralHead.copy(sn).invert().multiply(rig.head.getWorldQuaternion(rotation));
  }
  function spot(p,rig) {
    const weight=p.onSnow*(1-p.fall)*(1-p.guard);
    if (!rig.head || weight<.002) return;
    const yaw=Math.atan2(-.45-.33*p.cut*p.stance,p.stance);
    const pitch=.14+.17*p.runIn+.08*p.impact;
    target.setFromEuler(aim.set(pitch,yaw,.17*p.cut*p.stance,"YXZ"))
      .multiply(neutralHead).multiply(rig.head.getWorldQuaternion(rotation).invert());
    axis.set(target.x,target.y,target.z);
    const arc=2*Math.atan2(axis.length(),Math.abs(target.w));
    if (arc<.0001) return;
    const angle=Math.min(1.55,arc)*weight*.88*Math.sign(target.w);
    axis.normalize().applyQuaternion(rotation.copy(sn).invert());
    if (rig.neck) Ja(rig.neck,axis,.37*angle);
    Ja(rig.head,axis,rig.neck?.63*angle:angle);
  }

  function arms(p,v,arm) {
    const line=p.followArm, intensity=Math.abs(line);
    const lead=arm*p.stance, side=p.stance;
    const inside=lead*line<0;
    const carve=$a(intensity,.11,.93);
    const skid=Math.abs(p.skid);
    const tuck=p.racing*(1-.82*intensity);
    const brake=1-skid, weight=p.onSnow*(1-p.guard)*(1-p.fall);
    const swing=.12*Math.sin(4*p.time+lead)*(.31+intensity);
    // Palms stream behind the back on fast straights and come forward on
    // toe-side transitions. Extend the outside arm to counter the hand drag.
    const x=arm*(.74+.13*skid-.22*tuck)-side*(.45*tuck+.29*p.runIn-.32*p.impact);
    const y=-.42+.23*lead-(.07+.45*lead)*tuck-.26*p.runIn+.2*skid+arm*.26*p.skid+
      lead*.44*p.unload+.31*p.impact-.17*p.rebound+swing;
    const z=.07-.15*tuck+.23*p.runIn+.22*lead*p.cut-(.26+.2*tuck)*lead-.17*p.skid;
    let dx=x,dy=y,dz=z;
    if (carve>0) {
      const a=incline(p),c=Math.cos(a),s=Math.sin(a);
      const down=inside?-.98:.17;
      const across=(inside ? .16 : -.54)*Math.sign(line);
      const k=carve*brake*(1-.38*p.runIn);
      dx+=(arm*(inside ? .24 : .86)-x)*k;
      dy+=(down*c+across*s-y)*k;
      dz+=(-down*s+across*c-z)*k;
    }
    v.x+=(dx-v.x)*weight;
    v.y+=(dy-v.y)*weight;
    v.z+=(dz-v.z)*weight;
    const free=(1-p.guard)*(1-p.fall);
    const spin=p.wind, turn=p.drawIn, open=p.open;
    const wind=arm*spin;
    // Sweep up on the takeoff, wrap across the body for rotation, then
    // counterbalance with the trailing arm well above the downhill one.
    const high=lead*(.54*p.pop-.46*open)+.45*p.pop;
    const drift=p.floatOut*arm;
    const xAir=arm*(.83-.56*turn+.17*open)+.23*spin*turn+.18*drift;
    const yAir=-.14+high+.47*wind*turn+.24*open+.32*drift-.18*p.flip;
    const zAir=.16-.33*lead+.35*turn-.76*wind*turn+.28*lead*p.pop;
    const lift=free*Math.max(p.flight,p.pop,p.open);
    v.x+=(xAir-v.x)*lift;
    v.y+=(yAir-v.y)*lift;
    v.z+=(zAir-v.z)*lift;
    v.x+=side*(.23*p.impact-.16*p.recover);
    v.y+=lead*(-.46*p.impact+.28*p.recover)-.44*p.impact;
    v.z+=.36*p.impact-.15*p.recover;
  }

  function freeHand(p,v,g) {
    if (!g) return;
    const h=holds[p.grab], a=p.poke, side=-Q0[p.grab].hand;
    v.x+=(h[0]+side*(.21-.33*a)-v.x)*g;
    v.y+=(h[1]+.53*(a-.6)+.17*side*p.wind-v.y)*g;
    v.z+=(h[2]-.41*(1-a)+.23*side*p.flip-v.z)*g;
  }

  function clear(v, p) {
    if (p.onSnow>.9 && !p.fall && p.flight<.04) v.y=Math.max(.13,v.y);
  }
  return {step,incline,board,body,arms,freeHand,drive,neutral,spot,clear};
}

export function improveSnowStyle(source) {
  function edit(a,b) {
    const i=source.indexOf(a);
    if(i<0||source.lastIndexOf(a)!==i)throw Error('Snow stance version mismatch: '+a);
    source=source.replace(a,()=>b);
  }
  const channels=['cut','inside','followArm','unload','runIn','racing','onSnow','startDrive',
    'drawIn','floatOut','poke','recover'];
  edit('class F0{grab=0;', 'const SnowStance=('+createSnowStance.toString()+')();class F0{grab=0;'+
    'holdAge=0;spinRate=0;pitchRate=0;'+channels.map(name=>name+'=0;').join(''));
  edit('static channels=["load","compact"', 'static channels=['+channels.map(x=>JSON.stringify(x)).join(',')+',"load","compact"');
  const begin=source.indexOf('const x=t.air?.035:.205+'),end=source.indexOf('const w=$a(this.reach,0,1)',begin);
  if(begin<0||end<=begin||end-begin>350)throw Error('Snow flex changed');
  edit(source.slice(begin,end),'SnowStance.step(this,t,e,o,m);');
  edit('u=t.air?Xh(h.yaw.velocity/Pt.spin,-1,1):0,g=o?', 'u=SnowStance.drive(this,t,o),g=o?');
  edit('t.air?h.pitch.velocity/Pt.flip:0','t.air?this.pitchRate:0');
  edit('grabIn:.225,grabOut:.23,catchTime:.245','grabIn:.195,grabOut:.20,catchTime:.245');
  edit('E=this.edge*ve.edgeRoll+.14*this.skid+w*','E=SnowStance.incline(this)+w*');
  const orient=source.indexOf('this.deck.setFromAxisAngle(Oh,v)'), place=source.indexOf('}place(t){t.quaternion.copy(this.deck)',orient);
  if(orient<0||place<=orient||place-orient>400)throw Error('Snow board transform changed');
  edit(source.slice(orient,place),'SnowStance.board(this,w,k,E,v)');
  edit('p=this.trail-this.edge;sn.copy(this.deck)', 'p=this.trail-this.edge;SnowStance.body(this,r);sn.copy(this.deck)');
  edit('const b=Xh(e.hips.getWorldPosition(kf).y-$t.deckY', 'SnowStance.neutral(e);const b=Xh(e.hips.getWorldPosition(kf).y-$t.deckY');
  edit('b*(.9-.36*u)+g','b*(.9-.36*u+this.sink)+g');
  edit('.036*Math.sin(this.time*3)*Math.abs(A),l.shift', '.036*Math.sin(this.time*3)*Math.abs(A)+this.fore,l.shift');
  edit('-.05*Math.abs(this.skid),d?-.13:', '-.05*Math.abs(this.skid)+this.lateral,d?-.13:');
  edit('+.17*this.skid;Ja(e.hips,Oh,M)', '+.17*this.skid+this.pelvis;Ja(e.hips,Oh,M)');
  edit('+.26*this.press*this.edge,E=.25', '+.26*this.press*this.edge+this.counter,E=.25');
  edit('+.28*this.fall,v=_e.lerp', '+.28*this.fall+this.fold,v=_e.lerp');
  edit('+r*l.tilt;for(let P=e.spine', '+r*l.tilt+this.tip;for(let P=e.spine');
  edit('+.08*L*this.impact,Vb[1]=.12+.09*u',
       '+.08*L*this.impact+.19*L*this.runIn+.13*this.cut+.17*L*Math.max(0,this.inside),Vb[1]=.12+.09*u+.14*this.racing');
  edit('this.press*.3,mt),G||Ti.lerp', 'this.press*.3,mt),SnowStance.arms(this,Ti,L),G||Ti.lerp');
  edit('G||Ti.lerp(Mf.set(L*.91,f?.23:d?.4:.51,-.31+.35*this.tweak),r)','G||SnowStance.freeHand(this,Ti,r)');
  edit('k1[0]=L*.88,k1[1]=-.64+r*.67','SnowStance.clear(Ti,this),k1[0]=L*.88,k1[1]=-.64+r*.67');
  edit('Ja(e.head,M1,-v*.48+.08+', 'Ja(e.head,M1,-v*.48+.08+this.gaze+');
  edit('Ja(e.head,Hb,-_*.46+.09*p)', 'Ja(e.head,Hb,-_*.46+.09*p-this.nod)');
  edit('this.base.copy(sn).invert();for(let P=0;', 'SnowStance.spot(this,e),this.base.copy(sn).invert();for(let P=0;');
  // Pop, tip the nose into the descent, then match the slope before
  // contact. The binding solver follows this same deck in switch.
  edit('+.13*t.vy/17*f+.09*this.pop+.09*this.flip*f+w*M.pitch',
       '+this.stance*((.18*t.vy/17-.095*this.open)*f+.21*this.pop)+.09*this.flip*f+w*M.pitch');
  edit('+.15*this.flight*this.twist+(M.yaw',
       '+.37*this.flight*this.twist-.13*this.open*this.stance+(M.yaw');
  edit('+.24*this.compact-.12*this.open;if(Ti.set',
       '+.24*this.compact-.12*this.open+.26*it*this.pop;if(Ti.set');
  return source;
}

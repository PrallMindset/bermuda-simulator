// Fixed-step riding mechanics feed the same interpolated skeleton used for
// the local racer, other players and replay. All offsets are in board space.
function createSnowStance() {
  const approach = (a,b,dt,rate,reset) => reset ? b : a + (b-a) * (1-Math.exp(-dt*rate));
  function step(p,run,dt,reset) {
    const input=run.control;
    const ground=!run.air && !run.fall && run.rail<0;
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
    p.runIn=approach(p.runIn,ground?Math.max(run.charge,.76*p.compress):0,dt,18,reset);
    p.racing=approach(p.racing,ground?Math.max(p.boost,p.speedTuck,start*.9):0,dt,15,reset);
    p.onSnow=approach(p.onSnow,Number(ground),dt,ground?16:22,reset);
    const loading=Math.abs(p.inside), soft=1-loading;
    const work=.25+.096*pace+.38*p.racing*soft+.45*loading+
      .31*slide+.54*p.runIn+.09*p.startDrive-.21*p.unload;
    const flex=ground ? Xh(work,.16,.96) : run.air ? .045 : .28;
    p.flex=approach(p.flex,flex,dt,ground?15:23,reset);
  }

  function incline(p) {
    return p.cut*(.47+.24*Math.abs(p.inside)-.092*Math.max(0,p.inside))+.17*p.skid;
  }

  // Distinct shapes for holding a line, tucking, carving, and loading the tail.
  // Leave the existing grab, landing and crash solvers in charge in the air.
  function body(p,grip) {
    const g=p.onSnow*(1-grip)*(1-p.fall), side=p.stance;
    const lean=p.inside, cut=Math.abs(lean);
    const heel=Math.max(0,-lean), toe=Math.max(0,lean);
    const tuck=p.racing*(1-.82*cut)*(1-.58*p.runIn);
    const fore=side*(.145*tuck-.095*p.runIn+.064*p.startDrive+.074*p.unload-.024*cut);
    const pulse=.012*Math.sin(5.2*p.time)+.007*Math.sin(8.7*p.time);
    p.sink=g*(-.096*tuck-.035*cut+.052*toe-.024*p.runIn+.048*p.unload+pulse*(1-.8*p.runIn));
    p.fore=g*fore;
    p.lateral=g*(.025+.09*toe+.184*heel-.036*tuck+.04*(p.cut-p.inside));
    p.pelvis=g*(.18*p.cut-.18*side*tuck+.13*p.skid);
    p.counter=g*(-.4*lean-.23*p.skid+.22*(p.cut-p.followArm)+.1*side*tuck);
    p.fold=g*(-.13*toe+.53*heel-.18*p.runIn-.065*tuck-.13*p.impact);
    p.tip=g*side*(-.36*tuck-.16*p.startDrive-.24*cut+.18*p.runIn+.19*p.impact);
    p.gaze=g*(.22*heel-.12*toe+.085*p.startDrive);
    p.nod=g*side*(.29*heel+.065*cut+.08*p.startDrive);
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
    const x=arm*(.74+.13*skid-.16*tuck)-side*(.38*tuck+.25*p.runIn-.32*p.impact);
    const y=-.42+.23*lead-(.07+.45*lead)*tuck-.26*p.runIn+.2*skid+arm*.26*p.skid+
      lead*.36*p.unload+.31*p.impact-.17*p.rebound+swing;
    const z=.07-.03*tuck+.18*p.runIn+.22*lead*p.cut-(.26+.2*tuck)*lead-.17*p.skid;
    let dx=x,dy=y,dz=z;
    if (carve>0) {
      const a=incline(p),c=Math.cos(a),s=Math.sin(a);
      const down=inside?-.98:.035;
      const across=(inside ? .21 : -.39)*Math.sign(line);
      const k=carve*brake*(1-.38*p.runIn);
      dx+=(arm*(inside ? .24 : .86)-x)*k;
      dy+=(down*c+across*s-y)*k;
      dz+=(-down*s+across*c-z)*k;
    }
    v.x+=(dx-v.x)*weight;
    v.y+=(dy-v.y)*weight;
    v.z+=(dz-v.z)*weight;
  }

  function clear(v, p) {
    if (p.onSnow>.9 && !p.fall && p.flight<.04) v.y=Math.max(.13,v.y);
  }
  return {step,incline,body,arms,clear};
}

export function improveSnowStyle(source) {
  function edit(a,b) {
    const i=source.indexOf(a);
    if(i<0||source.lastIndexOf(a)!==i)throw Error('Snow stance version mismatch: '+a);
    source=source.replace(a,()=>b);
  }
  const channels=['cut','inside','followArm','unload','runIn','racing','onSnow','startDrive'];
  edit('class F0{grab=0;', 'const SnowStance=('+createSnowStance.toString()+')();class F0{grab=0;'+
    channels.map(name=>name+'=0;').join(''));
  edit('static channels=["load","compact"', 'static channels=['+channels.map(x=>JSON.stringify(x)).join(',')+',"load","compact"');
  const begin=source.indexOf('const x=t.air?.035:.205+'),end=source.indexOf('const w=$a(this.reach,0,1)',begin);
  if(begin<0||end<=begin||end-begin>350)throw Error('Snow flex changed');
  edit(source.slice(begin,end),'SnowStance.step(this,t,e,o);');
  edit('E=this.edge*ve.edgeRoll+.14*this.skid+w*','E=SnowStance.incline(this)+w*');
  edit('p=this.trail-this.edge;sn.copy(this.deck)', 'p=this.trail-this.edge;SnowStance.body(this,r);sn.copy(this.deck)');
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
  edit('k1[0]=L*.88,k1[1]=-.64+r*.67','SnowStance.clear(Ti,this),k1[0]=L*.88,k1[1]=-.64+r*.67');
  edit('Ja(e.head,M1,-v*.48+.08+', 'Ja(e.head,M1,-v*.48+.08+this.gaze+');
  edit('Ja(e.head,Hb,-_*.46+.09*p)', 'Ja(e.head,Hb,-_*.46+.09*p-this.nod)');
  // Pop, flatten and poke the nose down into the landing. The binding
  // solver uses this same deck quaternion, including in switch stance.
  edit('+.13*t.vy/17*f+.09*this.pop+.09*this.flip*f+w*M.pitch',
       '+this.stance*(.18*t.vy/17*f+.21*this.pop-.095*this.open)+.09*this.flip*f+w*M.pitch');
  edit('+.15*this.flight*this.twist+(M.yaw',
       '+.37*this.flight*this.twist-.13*this.open*this.stance+(M.yaw');
  edit('+.24*this.compact-.12*this.open;if(Ti.set',
       '+.24*this.compact-.12*this.open+.26*it*this.pop;if(Ti.set');
  return source;
}

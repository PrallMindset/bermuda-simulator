// A flip has three motions. First the foot loads the nose or scoops the
// tail, then the deck is free, then both trucks come back under the shoes.
// Keep scoring on the fixed clock. Sample the free flight at render time.
class SkateTrickMotion {
  static arc(t,start,end) {
    return BermudaMotion.flipArc(Math.max(0,Math.min(1,(t-start)/(end-start))));
  }
  static sample(pose,trick,alpha) {
    const kind=pose.trickKind=trick.busy?trick.kind:null;
    pose.trickAcross=pose.trickLift=pose.trickForward=0;
    pose.rollRad=pose.spinRad=pose.wrapRad=0;
    if(!kind){pose.trick=-1;return;}
    const t=pose.trick=Math.max(0,trick.t-(1-alpha)*Ae.fixedDt/trick.duration);
    const def=yr[kind],tau=Math.PI*2;
    const cfg=$t.flip;
    const rise=An(.095,.315,t),fall=1-An(.51,.79,t);
    const travel=rise*fall, kick=rise*(1-An(.31,.66,t));
    const turn=SkateTrickMotion.arc(t,cfg.release,cfg.catch-.035);
    const flick=SkateTrickMotion.arc(t,cfg.release+(def.spin?.074:.036),cfg.catch-.056);
    const scoop=Math.sin(turn*Math.PI),dir=pose.fakie?-1:1;
    const nose=An(.09,.26,t)*(1-An(.26,.55,t));
    const catchPitch=An(.29,.55,t)*(1-An(.55,.79,t));
    // Angles relative to the current feet, before the graphic's half-turn
    // left by a previous shove. The board's local +Z is its nose.
    pose.spinRad=def.spin*tau*turn;
    pose.rollRad=def.roll*tau*flick;
    if(kind==='impossible'){
      // Nose up, tail scooped back toward the shoe, then drawn forwards.
      // Keep the board clear of the lead leg during both vertical passes.
      pose.wrapRad=-tau*SkateTrickMotion.arc(t,cfg.release+.019,cfg.catch-.031);
      pose.trickForward=-.075*travel;
      pose.trickAcross=.108*travel*dir;
      pose.trickLift=-.065*travel;
      pose.spinRad=.14*dir*scoop;
      pose.rollRad=-.17*dir*scoop;
    }else if(!def.spin){
      // A heelflip leaves on the opposite edge to a kickflip.
      pose.spinRad=def.roll*.084*scoop;
      pose.wrapRad=-.078*nose+.068*catchPitch;
      pose.trickForward=.061*kick+.022*travel;
      pose.trickAcross=def.roll*.042*dir*travel;
      pose.trickLift=-.038*travel;
    }else{
      // A shove starts at the back truck. A 360 carries the deck further
      // across the body. Roll comes later than yaw in a combined flip.
      const full=Math.abs(def.spin)>.75;
      const inward=kind==='hardflip'||kind==='inward';
      pose.trickAcross=Math.sign(def.spin)*(full?.096:.069)*dir*kick;
      pose.trickForward=-.039*kick+.059*catchPitch;
      pose.trickLift=-(def.roll?.054:.027)*travel;
      pose.wrapRad=-(inward?.24:.095)*nose+.078*catchPitch;
      if(!def.roll)pose.rollRad=.089*dir*Math.sin(tau*turn);
    }
  }
  static place(board,pose,trick,x,y,z,yaw) {
    board.rotation.set(-Lk(pose),yaw+pose.slide*$t.handling.slideYaw+pose.settle,Dk(pose),'YXZ');
    board.position.set(x,y+$t.deckY+Fk(pose),z);
    if(pose.trickKind){
      // Pop from the other end without changing the requested flick
      // direction or the half-turn left on the graphic by a shove.
      const end=pose.nollie ? -1 : 1;
      board.position.add(SW.set(pose.trickAcross,pose.trickLift,end*pose.trickForward).applyQuaternion(board.quaternion));
      board.rotateY(pose.spinRad);
      board.rotateX(end*pose.wrapRad);
      board.rotateZ(pose.rollRad);
      board.rotateY(trick.baseSpin);
    }else{
      board.rotateY(trick.spin);
      board.rotateX(trick.wrap);
      board.rotateZ(trick.roll);
    }
    board.position.sub(SW.set(0,$t.deckY,0).applyQuaternion(board.quaternion));
  }
}

export function improveSkateTricks(source){
  const edits=[
    ['class lA{',SkateTrickMotion.toString()+'class lA{'],
    ['n.trick=l.busy?l.t:-1,n.air=e.grounded?0:1', 'SkateTrickMotion.sample(n,l,this.alpha??1),n.air=e.grounded?0:1'],
    ['n.trick=o.busy?o.t:-1,BermudaMotion.skatePose(n,e,t.src.speed', 'SkateTrickMotion.sample(n,o,1),BermudaMotion.skatePose(n,e,t.src.speed'],
    ['a.rotation.set(-Lk(t),o+t.slide*$t.handling.slideYaw+t.settle,Dk(t),"YXZ"),a.rotateY(e.spin),a.rotateX(e.wrap),a.rotateZ(e.roll),a.position.set(s,i+$t.deckY+Fk(t),n),a.position.sub(SW.set(0,$t.deckY,0).applyQuaternion(a.quaternion))',
      'SkateTrickMotion.place(a,t,e,s,i,n,o)']
  ];
  for (const [before,after] of edits) {
    if(source.indexOf(before)<0||source.indexOf(before)!==source.lastIndexOf(before))
      throw Error('Skate trick version mismatch '+before);
    source=source.replace(before,()=>after);
  }
  return source;
}

// One transient per contact. Follow the visible stroke and flip. A rail
// replaces the floor impact and rolling loop. All sounds use the SFX bus.
function boardSoundContact(audio,state) {
  const pose=state.skate&&state.deckPose;
  const phase=pose&&pose.air?pose.trick:-1;
  const push=!!(pose?.planted&&state.grounded&&!state.railSpeed&&!state.lt);
  const rail=!!(pose&&state.grounded&&state.railSpeed);
  const previous=audio.flipPhase??-1;
  if(state.playing&&pose&&audio.ctx&&audio.master&&audio.noise) {
    if(push&&!audio.pushContact)
      audio.burst('bandpass',820,1.15,.095,.006,.097,0,350);
    if(rail&&!audio.railContact){
      const grind=state.deckRider?.grind;
      const weight=.49+.35*Math.min(1,state.railSpeed/11)+.16*Math.min(1,state.deckRider?.contactLoad||0);
      if(grind?.across) {
        // A short, damped knock from the wood between the trucks.
        audio.burst('bandpass',980,.69,.19*weight,.002,.083,0,360);
        audio.tone('triangle',251,124,.055*weight,.002,.077);
      }else{
        const ring=grind?.axle ? 1630 : 1350;
        audio.burst('highpass',3800,.84,.127*weight,.002,.095,0,1400);
        audio.tone('sine',ring,645,.035*weight,.002,.11);
      }
    }
    // Both thresholds use the visible flip, not a timer started on input.
    // In particular a queued trick or one cancelled at a rail stays silent.
    if(phase>=$t.flip.release && phase<$t.flip.catch &&
       (previous<$t.flip.release||previous>phase))
      audio.burst('bandpass',1750,.78,.087,.007,.078,0,3400);
    if(previous>0 && previous<$t.flip.catch && (phase>=$t.flip.catch||
        (phase<0&&pose.air&&previous>.62))){
      audio.burst('bandpass',670,1.1,.145,.002,.067,0,280);
      audio.tone('triangle',227,119,.032,.002,.065);
    }
  }
  audio.flipPhase=phase;
  audio.pushContact=push;
  audio.railContact=rail;
}

// The existing four-band noise generator is shared with the snow course.
// Its update first zeroes all gains, so contact loss silences every band.
// No per-frame WebAudio node creation, even for alternating left/right arcs.
function boardSurfaceMix(mix,rider,speed) {
  if(!rider?.grounded || !(speed>.025)) return;
  const rail=rider.grind;
  if(rail?.edge) {
    const pressure=1+.22*Math.min(1,Math.abs(rail.balance||0));
    const level=pressure*Math.min(1,speed*5);
    if(rail.across){
      mix.base=level*(.054+.16*speed);
      mix.edge=level*(.029+.052*speed);
      mix.frequency=750+730*speed;
    }else{
      mix.base=.074*speed;
      mix.metal=level*(.076+.175*speed)*(rail.axle ? .87 : 1);
    }
    mix.pan=.31*Math.max(-1,Math.min(1,rail.balance||0));
    return;
  }
  const slip=Math.min(1,Math.abs(rider.slip||0)*3.1);
  const skid=rider.slide ? Math.max(.46,rider.skidLoad||0) : 0;
  const steering=Math.max(-1,Math.min(1,rider.steer||0));
  const compression=Math.min(1,Math.max(0,rider.contactLoad||0));
  const drag=Math.min(1,.32*slip+.19*Math.abs(steering)+.82*skid);
  // Lateral slip rubs the wheels. A loaded wheel adds a deeper
  // rumble. A straight ride on even ground uses just the original sample.
  mix.base=speed*(.085*compression+.03*drag);
  mix.edge=speed*drag*(.084+.071*skid);
  mix.frequency=890+540*speed+1050*skid+290*slip;
  mix.pan=.36*steering;
}

export function improveBoardSound(source) {
  const changes = [
    ['class CK{',boardSoundContact.toString()+'\n'+boardSurfaceMix.toString()+'\nclass CK{'],
    ['skate:this.player.skating||this.avatar.skate.on,lt:',
      'skate:this.player.skating||this.avatar.skate.on,deckPose:this.avatar.skate,deckRider:this.player.skating?this.player:null,railSpeed:this.player.skating&&this.player.grind.edge?this.player.skateSpeed:0,lt:!this.inState.sim&&('],
    ['!!this.inState.btn?.lt,foot:this.avatar.footContact','!!this.inState.btn?.lt),foot:this.avatar.footContact'],
    ['this.updateRide(s&&t.grounded,t.speed,t.lt)',
      'boardSoundContact(this,t);this.updateRide(s&&t.grounded&&!t.railSpeed,t.deckRider?.skateSpeed??t.speed,t.lt,t.deckRider)'],
    ['updateRide(t,e,s){if(!this.ctx','updateRide(t,e,s,rider){if(!this.ctx'],
    ['const n=t?Math.min(1,e/9):0,o=this.ctx.currentTime',
      'const n=t?Math.min(1,e/14):0,o=this.ctx.currentTime'],
    ['Ds.skateRide*(.25+.75*n):0,o,t?.08:.04)',
      'Ds.skateRide*(.25+.75*n)*(rider?.slide ? .48 : rider?.manual ? .77 : 1):0,o,t?.054:.021)'],
    ['i.src.playbackRate.setTargetAtTime(.75+.5*n,o,.15)',
      'i.src.playbackRate.setTargetAtTime(.64+.82*n,o,.075)'],
    ['t.snow&&!this.downhill&&(this.downhill=new CK',
      '(t.snow||t.deckRider&&t.grounded&&t.speed>.35)&&!this.downhill&&(this.downhill=new CK'],
    ['this.downhill?.update(h?t.snow:void 0,l)',
      'this.downhill?.update(h?t.snow:void 0,l,h&&t.grounded?t.deckRider:null)'],
    ['update(t,e){const s=this.mix;s.update(t);const i=t?t.speed/Pt.boost:0;',
      'update(t,e,rider){const s=this.mix;s.update(t);const i=t?Math.min(1,Math.hypot(t.speed,t.vx)/Pt.boost):Math.min(1,(rider?.skateSpeed||0)/15);if(!t&&rider)boardSurfaceMix(s,rider,i);'],
    ['const e=Math.min(1,t.speed/Pt.boost);if(this.wind=',
      'const e=Math.min(1,Math.hypot(t.speed,t.vx)/Pt.boost);if(this.wind='],
    ['this.pan=Math.max(-.72,Math.min(.72,-t.vx/22))',
      'this.pan=Math.max(-.7,Math.min(.7,-.3*t.control.edge-t.vx/40))'],
    ['t.control.pressure+Math.abs(t.skid)*.7+Math.min(1,t.fall*4)',
      '.77*t.control.pressure+.21*Math.abs(t.control.slip||0)+Math.abs(t.skid)*.63+Math.min(1,t.fall*4)+.44*t.impact*t.settle'],
    ['this.frequency=(t.ice?3900:1050)+1350*e+s*530',
      'this.frequency=(t.ice?3900:840)+1130*e+970*s+420*(t.control.pump||0)'],
    // The fixed step sees each landing just once. A rail already plays the
    // truck or deck hit on contact. Do not layer a floor sample over that.
    ['this.sound.play("skateLand"),this.landAge=',
      '!e.grind.edge&&e.impact>.5&&this.sound.play("skateLand",Math.min(1,.14+.085*e.impact+.14*Math.abs(Math.sin(e.landingError||0)))),this.landAge='],
    ['case"skateLand":this.sample("skateLand",(.75+Math.random()*.25)*s,.9+Math.random()*.22);break;',
      'case"skateLand":this.sample("skateLand",.91*s,1.11-.2*s+Math.random()*.034);if(s>.64)this.tone("sine",132,64,.18*(s-.64),.002,.089);break;'],
    ['this.burst("bandpass",2450,1.3,.24,.018,Math.min(.62,t*.06),0,650)',
      'this.burst("bandpass",2450,1.3,.16,.012,Math.min(.14,t*.025),0,990)']
  ];
  for (const [from,to] of changes) {
    if(source.indexOf(from)<0 || source.indexOf(from)!==source.lastIndexOf(from))
      throw Error('Board sound version mismatch: '+from);
    source=source.replace(from,()=>to);
  }
  return source;
}

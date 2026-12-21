// Feed the game's existing roll samples and filtered noise from the contact
// state. A rail replaces the wheel loop, and still respects the SFX fader.
function boardSoundContact(audio,state) {
  const pose=state.playing&&state.skate&&state.deckPose;
  const phase=pose&&pose.air?pose.trick:-1;
  const push=!!(pose?.planted&&state.grounded&&!state.railSpeed&&!state.lt);
  const metal=!!(pose&&state.railSpeed);
  const previous=audio.flipPhase??-1;
  if(pose&&audio.ctx&&audio.master&&audio.noise) {
    if(push&&!audio.pushContact)
      audio.burst('bandpass',820,1.15,.095,.006,.097,0,350);
    if(metal&&!audio.railContact){
      audio.burst('highpass',3800,.84,.127,.002,.095,0,1400);
      audio.tone('sine',1350,645,.035,.002,.11);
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
  audio.railContact=metal;
}

export function improveBoardSound(source) {
  const changes = [
    ['class CK{',boardSoundContact.toString()+'class CK{'],
    ['skate:this.player.skating||this.avatar.skate.on,lt:',
      'skate:this.player.skating||this.avatar.skate.on,deckPose:this.avatar.skate,railSpeed:this.player.skating&&this.player.grind.edge?this.player.skateSpeed:0,lt:'],
    ['this.updateRide(s&&t.grounded,t.speed,t.lt)',
      'boardSoundContact(this,t);this.updateRide(s&&t.grounded&&!t.railSpeed,t.speed,t.lt)'],
    ['const n=t?Math.min(1,e/9):0,o=this.ctx.currentTime',
      'const n=t?Math.min(1,e/14):0,o=this.ctx.currentTime'],
    ['i.src.playbackRate.setTargetAtTime(.75+.5*n,o,.15)',
      'i.src.playbackRate.setTargetAtTime(.64+.82*n,o,.075)'],
    ['t.snow&&!this.downhill&&(this.downhill=new CK',
      '(t.snow||t.railSpeed)&&!this.downhill&&(this.downhill=new CK'],
    ['this.downhill?.update(h?t.snow:void 0,l)',
      'this.downhill?.update(h?t.snow:void 0,l,h?t.railSpeed:0)'],
    ['update(t,e){const s=this.mix;s.update(t);const i=t?t.speed/Pt.boost:0;',
      'update(t,e,rail=0){const s=this.mix;s.update(t);const i=t?Math.min(1,Math.hypot(t.speed,t.vx)/Pt.boost):Math.min(1,rail/15);if(rail){s.metal=.1+.19*i;s.base=.09*i;}'],
    ['const e=Math.min(1,t.speed/Pt.boost);if(this.wind=',
      'const e=Math.min(1,Math.hypot(t.speed,t.vx)/Pt.boost);if(this.wind='],
    ['this.pan=Math.max(-.72,Math.min(.72,-t.vx/22))',
      'this.pan=Math.max(-.7,Math.min(.7,-.3*t.control.edge-t.vx/40))'],
    ['t.control.pressure+Math.abs(t.skid)*.7+Math.min(1,t.fall*4)',
      '.77*t.control.pressure+.21*Math.abs(t.control.slip||0)+Math.abs(t.skid)*.63+Math.min(1,t.fall*4)+.44*t.impact*t.settle'],
    ['this.frequency=(t.ice?3900:1050)+1350*e+s*530',
      'this.frequency=(t.ice?3900:840)+1130*e+970*s+420*(t.control.pump||0)'],
    ['this.sound.play("skateLand"),this.landAge=',
      'this.sound.play("skateLand",e.grind.edge?.48:Math.min(1,.24+.075*e.impact)),this.landAge=']
  ];
  for (const [from,to] of changes) {
    if(source.indexOf(from)<0 || source.indexOf(from)!==source.lastIndexOf(from))
      throw Error('Board sound version mismatch: '+from);
    source=source.replace(from,()=>to);
  }
  return source;
}

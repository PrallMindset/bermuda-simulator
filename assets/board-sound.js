// Feed the game's existing roll samples and filtered noise from the contact
// state. A rail replaces the wheel loop, and still respects the SFX fader.
export function improveBoardSound(source) {
  const changes = [
    ['skate:this.player.skating||this.avatar.skate.on,lt:',
      'skate:this.player.skating||this.avatar.skate.on,railSpeed:this.player.skating&&this.player.grind.edge?this.player.skateSpeed:0,lt:'],
    ['this.updateRide(s&&t.grounded,t.speed,t.lt)',
      'this.updateRide(s&&t.grounded&&!t.railSpeed,t.speed,t.lt)'],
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

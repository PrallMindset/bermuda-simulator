// The race keeps reading the latest packet for ranking and timing. A separate
// visual sample advances the remote skeleton between 20 Hz network updates.
// No assumptions about the display refresh rate or changes to the protocol.
const peerType = h2 => class SnowPeerMotion extends h2 {
  from = new Float64Array(j5);
  to = new Float64Array(j5);
  id = '';
  span = 0;
  age = 0;
  style = false;
  get tweak() { return this.style; }

  samplePacket(id, packet, dt) {
    const a=this.from, b=this.to;
    const time=packet[20], gap=time-b[20];
    const reset=id!==this.id || gap<0 || gap>.2 || packet[1]!==b[1] ||
      Math.abs(packet[4]-b[4])>Bi.snapDistance || !!(packet[3]&3);
    if (reset) {
      this.id=id;
      this.alpine=packet[1]===-2;
      this.spot=this.alpine ? -1 : packet[1];
      a.set(packet);
      b.set(packet);
      this.age=this.span=0;
    } else if (gap>0) {
      // Start from the on-screen pose so jitter cannot rewind a moving
      // board. Catch up after a dropped update, but don't predict a trick.
      a.set(b);
      let i=4;
      for (const field of Wx) a[i++]=this[field];
      for (const field of Hx) a[i++]=this.control[field];
      b.set(packet);
      this.age=0;
      this.span=Math.min(2/Bi.sendHz,time-this.time);
      // The sender folds angles back to zero or switch on touchdown.
      for (const index of [10,11]) a[index]+=360*Math.round((b[index]-a[index])/360);
    }
    this.age+=Math.max(0,dt);
    const mix=this.span>0 ? Math.min(1,(this.age+1e-9)/this.span) : 1;
    const flags=mix>=1 ? b[3] : a[3];
    this.ready=!!(flags&1);
    this.done=!!(flags&2);
    this.air=!!(flags&4);
    this.boosting=!!(flags&8);
    this.style=!!(flags&16);
    let i=4;
    for (const key of Wx) {
      const discrete=key==='grab'||key==='special'||key==='rail'||key==='crashSide';
      this[key]=mix>=1 ? b[i] : discrete ? a[i] : a[i]+mix*(b[i]-a[i]);
      i++;
    }
    for (const key of Hx) {
      this.control[key]=Math.max(-1,Math.min(1,a[i]+mix*(b[i]-a[i])));
      i++;
    }
    const turn=this.air && this.age<this.span+dt && this.span>0 && (b[3]&4) ? 1/this.span : 0;
    this.control.yaw.velocity=vr((b[10]-a[10])*turn,-Pt.spin*1.5,Pt.spin*1.5);
    this.control.pitch.velocity=vr((b[11]-a[11])*turn,-Pt.flip*1.5,Pt.flip*1.5);
    // Reconstruct edge loading from existing packet fields. No extra
    // prediction of a jump, and no yaw spike after a player or run changes.
    const c=this.control,rim=SnowTour.current?.edge(this.s)??Pt.bankStart;
    c.bank=this.air||this.rail>=0?0:Math.sign(this.x)*
      vr((Math.abs(this.x)-rim)/(Pt.half-rim-1),0,1);
    const yaw=Math.atan2(this.vx,this.speed);
    const turning=!this.air&&this.rail<0&&!reset&&this.span>0&&this.age<=this.span+dt;
    const rate=turning?vr((Math.atan2(b[7],b[9])-Math.atan2(a[7],a[9]))/this.span,-8,8):0;
    const blend=reset?1:1-Math.exp(-18*Math.max(0,dt));
    c.turnRate=((c.turnRate||0)*(1-blend)+rate*blend);
    const slip=vr(1.35*(.8*c.edge-yaw)+.062*c.turnRate);
    c.slip=this.air||this.rail>=0?0:(c.slip||0)*(1-blend)+slip*blend;
  }
}

export function improveSnowPeers(source) {
  const changes=[
    ['class _H extends h2{','const SnowPeerMotion=('+peerType.toString()+')(h2);class _H extends h2{pose=new SnowPeerMotion;'],
    ['f.read(l.id,h,e),n&&(n.peers.push(f)', 'f.read(l.id,h,e),f.pose.samplePacket(l.id,h,e),n&&(n.peers.push(f)'],
    ['this.guests[T].draw(this.peers[T],r,s,1)', 'this.guests[T].draw(this.peers[T].pose,r,s,1)']
  ];
  for (const [before,after] of changes) {
    if(source.indexOf(before)<0 || source.indexOf(before)!==source.lastIndexOf(before))
      throw Error('Snowboard multiplayer version mismatch: '+before);
    source=source.replace(before,()=>after);
  }
  return source;
}

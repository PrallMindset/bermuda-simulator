// The original 12-number skate packet is unchanged. The optional skm tuple
// conveys the exact flip (several share the same foot action), duration,
// stance on the ramp and timing of a push. Keep its length for older
// peers. Optional skf carries left/right pushes (-1/+1, -4/+4 for
// repeated strokes), a nose pop (2) or a held tail preload (3).
// Arcade and idle poses do not send this field.
class SkatePeerMotion {
  static names=['','kickflip','heelflip','shuvit','tre','varial','impossible',
    'varialkick','shuv360','hardflip','inward'];
  static write(pose,trick,rider) {
    return [Math.max(0,this.names.indexOf(trick.kind)),Math.round(1000*trick.duration),
      Math.round(1000*pose.pitch),Math.round(1000*pose.crossSlope),Math.round(1000*pose.rise),
      Math.round(1000*(rider.pushDuration||$t.pushTime)),Math.round(1000*(rider.pushPlant||.24)),
      Math.round(1000*(rider.pushRelease||.61))];
  }
  static valid(m) {
    return Array.isArray(m)&&m.length===8&&m.every(Number.isInteger)&&m[0]>=0&&m[0]<this.names.length
      &&m[1]>=0&&m[1]<=950&&Math.abs(m[2])<=1800&&Math.abs(m[3])<=1800&&Math.abs(m[4])<=1000
      &&m[5]>=120&&m[5]<=1500&&m[6]>=20&&m[6]<m[7]&&m[7]<995;
  }
  static foot(pose,rider) {
    if (rider.nollie === true) return 2;
    if (pose.hold) return 3;
    if (pose.push >= 0 && (rider.pushFoot === 1 || rider.pushFoot === -1))
      return rider.pushFoot*(rider.repush ? 4 : 1);
  }
  phase=-1;
  packet=null;
  pitch=0;
  cross=0;
  rise=0;
  sync(remote,pose,packet,dt) {
    const action=remote.tricks,meta=packet&&remote.skm;
    const fresh=this.packet!==remote.sk;
    const first=!this.packet;
    this.packet=remote.sk;
    const foot=meta && remote.skf;
    this.nollie=foot===2;
    this.charging=foot===3;
    this.repush=foot===4||foot===-4;
    this.pushFoot=this.repush?foot/4:foot===1||foot===-1?foot:0;
    if(meta){
      const blend=first?1:1-Math.exp(-dt*29);
      this.pitch+=(meta[2]*.001-this.pitch)*blend;
      this.cross+=(meta[3]*.001-this.cross)*blend;
      this.rise+=(meta[4]*.001-this.rise)*blend;
      this.pushDuration=meta[5]*.001;
      this.pushPlant=meta[6]*.001;
      this.pushRelease=meta[7]*.001;
    }
    const phase=packet?packet.trick:-1;
    if(fresh && packet && phase>=0 && packet.flip && packet.air){
      const actual=meta&&SkatePeerMotion.names[meta[0]];
      const kind=actual||(action.kind&&h6[action.kind]===packet.flip?action.kind:SkatePeerMotion.names[packet.flip]);
      const duration=meta&&meta[1]?Math.max($t.flip.minimum,meta[1]*.001):yr[kind].time;
      // Recover a missed takeoff from the first mid-air packet. Correct a
      // late action message without replaying the same kick a second time.
      if(phase<this.phase-.32||kind!==this.kind||this.phase<0){
        if(!action.busy||action.kind!==kind){
          if(action.busy)action.finish();
          action.start(kind,true,duration);
        }
        action.duration=duration;
        action.t=phase;
      }else if(action.busy){
        action.t=Math.max(action.t,phase);
      }
      this.kind=kind;
      this.phase=phase;
      action.step(0);
    }else{
      action.step(dt);
      if(fresh&&packet&&phase<0){
        if(this.phase>=0&&action.busy)action.finish();
        this.phase=-1;
      }
    }
    if(!packet)return;
    if(packet.air||packet.push<0)this.stroke=-1;
    else if(first||!(this.stroke>=0)||fresh&&packet.push<this.stroke-.4)this.stroke=packet.push;
    else {
      this.stroke=Math.min(1,this.stroke+dt/(this.pushDuration||$t.pushTime));
      if(fresh)this.stroke=Math.max(packet.push,this.stroke);
    }
    pose.push=this.stroke;
    if(meta)pose.rise=this.rise;
  }
  apply(pose) {
    pose.pitch=this.pitch;
    pose.crossSlope=this.cross;
    pose.wall=An(.20,1.10,Math.abs(this.pitch));
    pose.ramp=(.18+.78*pose.wall)*this.pitch;
  }
}

export function improveSkatePeers(source){
  const edits=[
    ['class lA{',SkatePeerMotion.toString()+'class lA{'],
    ['i.skate=this.player.skating?wW(this.avatar.skate):null,e.render(',
     'i.skate=this.player.skating?wW(this.avatar.skate):null,i.skm=i.skate?SkatePeerMotion.write(this.avatar.skate,this.skateTricks,this.player):null,i.skf=i.skate?SkatePeerMotion.foot(this.avatar.skate,this.player):void 0,e.render('],
    ['e.sk=t.skate??void 0,e.snow=t.snow', 'e.sk=t.skate??void 0,e.skm=t.skate?t.skm:void 0,e.skf=t.skate?t.skf:void 0,e.snow=t.snow'],
    ['s.sk=Array.isArray(t.sk)&&t.sk.length<=16?t.sk:null,',
     's.sk=Array.isArray(t.sk)&&t.sk.length<=16?t.sk:null,s.skm=s.sk&&SkatePeerMotion.valid(t.skm)?t.skm:null,s.skf=s.skm&&Number.isInteger(t.skf)&&Math.abs(t.skf)<=4?t.skf:0,'],
    ['s.lift=s.yawOffset=0,t.tricks?.land()', 's.lift=s.yawOffset=0,t.tricks?.land(),t.skateMotion=null,t.skateY=void 0,t.pushT=0'],
    ['const o=t.tricks??=new lA;o.step(e);','const o=t.tricks??=new lA,peer=t.skateMotion??=new SkatePeerMotion;'],
    ['const u=t.skateY;t.skateY=t.src.pos.y','const u=t.skateY??t.src.pos.y;t.skateY=t.src.pos.y'],
    ['l&&(n.tuck=ga.tuck),!n.air&&o.busy', 'l&&(n.tuck=ga.tuck),peer.sync(t,n,l?ga:null,e),!n.air&&o.busy'],
    ['BermudaMotion.skatePose(n,e,t.src.speed,!!(t.fx&32768)),s.yawOffset=',
     'BermudaMotion.skatePose(n,e,t.src.speed,!!(t.fx&32768),0,0,0,l&&t.skm?peer:void 0,peer.charging),l&&t.skm&&peer.apply(n),s.yawOffset=']
  ];
  for (const [before,after] of edits) {
    if(source.indexOf(before)<0||source.indexOf(before)!==source.lastIndexOf(before))
      throw Error('Remote skateboard hook changed '+before);
    source=source.replace(before,()=>after);
  }
  return source;
}

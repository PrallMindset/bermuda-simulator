// The fixed step can change the travel direction, fakie flag and residual
// landing angle simultaneously. Interpolate the complete visible heading,
// just like the axle position, without steering the physics body.
const methods={
  rememberSkateFrame(){
    this.oldRideYaw=this.facing+this.landingYaw+(this.grind.yaw||0)+(this.fakie?Math.PI:0);
    this.oldPathYaw=this.skateDir;
    this.oldBank=this.vert?.pitch ?? this.grade;
    this.oldFakie=this.fakie;
  },

  displaySkateFrame(pose,alpha=1){
    const correction=this.landingYaw+(this.grind.yaw||0);
    const target=this.facing+correction+(this.fakie?Math.PI:0);
    const yaw=(this.oldRideYaw??target)-target;
    const lag=1-alpha;
    let path=(this.oldPathYaw??this.skateDir)-this.skateDir;
    let grade=this.oldBank??0;
    // At a stall the direction of travel reverses as velocity crosses zero.
    // Both the reference axis and the sign of the ramp tangent then flip.
    if(this.vert?.rollback && this.oldFakie!==this.fakie) {
      path+=Math.PI;
      grade=-grade;
    }
    pose.pathLag=lag*Math.atan2(Math.sin(path),Math.cos(path));
    pose.bankSample=this.vert ? this.vert.pitch+(grade-this.vert.pitch)*lag : undefined;
    return correction+lag*Math.atan2(Math.sin(yaw),Math.cos(yaw));
  },

  // Keep the event packet and direction received from the host untouched.
  // Unwrap before blending: the 180-degree switch belongs to the rider's
  // facing reference, not an extra half turn at touchdown.
  displayGuestHeading(remote,pose,dt){
    const yaw=remote.src.facing+(pose.fakie?Math.PI:0);
    if(!remote.sk||!Number.isFinite(yaw)){
      this.visibleYaw=undefined;
      return 0;
    }
    if(this.visibleYaw===undefined){
      this.visibleYaw=yaw;
      this.turnRate=0;
      this.turnLeft=0;
    }else if(this.headingPacket!==remote.sk){
      const arc=yaw-this.visibleYaw;
      this.turnRate=Bi.sendHz*Math.atan2(Math.sin(arc),Math.cos(arc));
      this.turnLeft=1/Bi.sendHz;
    }
    this.headingPacket=remote.sk;
    const step=Math.min(this.turnLeft,Math.max(0,dt));
    this.visibleYaw+=this.turnRate*step;
    this.turnLeft-=step;
    const correction=this.visibleYaw-yaw;
    return Math.atan2(Math.sin(correction),Math.cos(correction));
  }
};

export function improveBoardRuntime(source){
  const edits=[
    ['class SkatePeerMotion {','class SkatePeerMotion {'+methods.displayGuestHeading.toString()],
    ['peer.sync(t,n,l?ga:null,e),!n.air', 'peer.sync(t,n,l?ga:null,e),n.settle=peer.displayGuestHeading(t,n,e),!n.air'],
    ['s.yawOffset=i?-Math.PI/2+n.slide*', 's.yawOffset=i?-Math.PI/2+n.settle+n.slide*'],
    ['skateFlight(){return this.touchTime}',
      'skateFlight(){return this.touchTime}'+methods.rememberSkateFrame.toString()+methods.displaySkateFrame.toString()],
    ['if(this.skating){this.stepSkate(t,s);','if(this.skating){this.rememberSkateFrame();this.stepSkate(t,s);'],
    ['resetRide(){this.vert=null,','resetRide(){this.oldRideYaw=this.oldPathYaw=this.oldBank=undefined,this.vert=null,'],
    ['n.settle=e.landingYaw+(e.grind.yaw||0),this.avatar.yawOffset=i?',
     'n.settle=i?e.displaySkateFrame(n,this.alpha):0,this.avatar.yawOffset=i?'],
    ['const bank = vert?.pitch ?? (active ?', 'const bank = pose.bankSample ?? vert?.pitch ?? (active ?'],
    ['(rider?.skateDir ?? 0) + pose.settle', '(rider?.skateDir ?? 0) - (pose.pathLag || 0) + pose.settle'],
    // Rotate the graphic last around the deck normal. The grip, truck
    // positions, tilt and trick axis remain unchanged in a switch stance.
    ['board.position.sub(SW.set(0,$t.deckY,0).applyQuaternion(board.quaternion));',
     'if(pose.fakie)board.rotateY(Math.PI);board.position.sub(SW.set(0,$t.deckY,0).applyQuaternion(board.quaternion));'],
    // Neither the previous weapon pose nor a guest's stale item flag may
    // take either palm back from an active board grab.
    ['this.avatar.armed=!this.sunflowerTicks&&!h&&this.mode===','this.avatar.armed=!this.player.skating&&!this.sunflowerTicks&&!h&&this.mode==='],
    ['if(this.callTime>=0||this.cueGrip||this.drinkT>0&&this.vessel!=="cig"){',
     'if(this.skate.on&&(this.skate.air||this.skate.reach>.03||this.skate.crouch>.12)||this.callTime>=0||this.cueGrip||this.drinkT>0&&this.vessel!=="cig"){'],
    ['f.armed=!!(M&1),f.sitting=', 'f.armed=!!(M&1)&&!(M&64),f.sitting='],
    ['n=this.armed&&!i?1:0;if(this.weaponW+=', 'n=this.armed&&!this.skate.on&&!i?1:0;if(this.skate.on)this.weaponW=0;if(this.weaponW+=']
  ];
  for (const [before,after] of edits){
    if(source.indexOf(before)<0||source.indexOf(before)!==source.lastIndexOf(before))
      throw Error('Board display version mismatch '+before);
    source=source.replace(before,()=>after);
  }
  return source;
}

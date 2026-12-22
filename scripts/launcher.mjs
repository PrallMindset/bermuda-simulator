// Compiled into the game so pose, projectile and input share the same frame.
function launcher(){
  const vec=(...a)=>new S(...a),quat=()=>new ct();
  const pitch=game=>Math.max(-.5,Math.min(.6,We.levelPitch-game.cam.pitch));
  function place(avatar,weapon,shoulder){
    const kick=avatar.recoil,angle=(avatar.launchPitch||0)*(avatar.remoteShot?kick:1)+.225*kick;
    // Rotate around the shoulder rather than the centre of the model.
    const reach=weapon.userData.rear?.z<0 ? .421 : .241;
    const ape=avatar.current==="jimmy";
    const slide=reach-.087*kick-(ape ? .079 : 0);
    weapon.rotation.set(-angle,0,0);
    weapon.position.set(shoulder.x+(ape ? -.085 : .014),shoulder.y+(ape ? .13 : .029)+slide*Math.sin(angle)+.035*kick,
      shoulder.z+slide*Math.cos(angle));
  }
  // Convert each skin's bind coordinates to the measured local hand axes.
  // Cache a pose-only mesh so shared models and other items retain open hands.
  function fingers(rig,active){
    if(active&&!rig.launchHands){
      const parts=rig.launchHands=[];
      rig.model.traverse(mesh=>{
        if(!mesh.isSkinnedMesh)return;
        const open=mesh.geometry,{skinIndex,skinWeight,position}=open.attributes;
        const skeleton=mesh.skeleton;
        let closed;
        for(const sign of [1,-1]){
          const hand=sign===1?rig.hand:rig.model.getObjectByName('LeftHand');
          const shape=sign===1?rig.grip:rig.leftGrip;
          const index=skeleton.bones.indexOf(hand);
          if(!shape||index<0)continue;
          const transform=skeleton.boneInverses[index].clone().multiply(mesh.bindMatrix);
          const inverse=transform.clone().invert(),basis=shape.q.clone().invert();
          const scale=hand.getWorldScale(vec()).x,point=vec();
          for(let i=0;i<position.count;i++){
            const joint=skeleton.bones[skinIndex.getX(i)];
            if((joint!==hand&&joint?.parent!==hand)||skinWeight.getX(i)<.4)continue;
            point.fromBufferAttribute(position,i).applyMatrix4(transform).applyQuaternion(basis).multiplyScalar(scale);
            const length=point.z;
            if(length<.035||length>.275)continue;
            const weight=Math.min(1,(length-.035)/.046);
            const arc=Math.max(0,Math.min(3.55,(length-.085)/.035));
            const radius=.035-.016*Math.tanh(sign*point.x*55);
            point.x+=(sign*(.035-radius*Math.cos(arc))-point.x)*weight;
            point.y+=(.051*Math.tanh(point.y/.052)-point.y)*weight;
            point.z+=(Math.min(length,.085)+radius*Math.sin(arc)-point.z)*weight;
            point.divideScalar(scale).applyQuaternion(shape.q).applyMatrix4(inverse);
            closed??=open.clone();
            closed.attributes.position.setXYZ(i,point.x,point.y,point.z);
          }
        }
        if(closed)parts.push({mesh,closed,open});
      });
    }
    for(const p of rig.launchHands||[])p.mesh.geometry=active?p.closed:p.open;
  }
  function grip(avatar,rig,target,body,chain,pole,left){
    const hand=chain[2],shape=left?rig.leftGrip:rig.grip;
    if(!shape)return avatar.fistAt(rig,target,body,chain,pole);
    const orientation=avatar.weapon.getWorldQuaternion(quat());
    orientation.multiply(quat().setFromAxisAngle(vec(0,1,0),left?-.72:.38));
    orientation.multiply(quat().setFromAxisAngle(vec(1,0,0),-.57));
    orientation.multiply(shape.q.clone().invert());
    const offset=shape.bone.clone().multiplyScalar(.085).applyQuaternion(orientation);
    const palm=shape.palm.clone().applyQuaternion(orientation);
    const wrist=target.clone().sub(offset).addScaledVector(palm,-.035);
    avatar.armIk(rig,wrist,body,chain,pole);
    hand.quaternion.copy(chain[1].getWorldQuaternion(quat()).invert().multiply(orientation));
    hand.updateWorldMatrix(false,true);
  }
  function stallHit(g,p){
    if(g.inside>=0||!g.walachi?.root.visible)return false;
    for(const actor of [g.walachi.guest,g.walachi.seller]){
      if(!actor?.root.visible)continue;
      const at=actor.root.getWorldPosition(vec());
      if(Math.hypot(p.x-at.x,p.z-at.z)<.49&&p.y>at.y&&p.y<at.y+1.94)return true;
    }
    return false;
  }
  function held(g){
    return g.mode==='playing'&&g.inv.selected==='bazooka'&&g.inv.stash.bazooka>0&&
      !g.busy&&!g.player.skating&&!g.player.flying&&!g.avatar.gone&&!g.avatar.down&&
      !(g.cars?.driving>=0||g.ride.car>=0)&&g.inState.lt;
  }
  function select(g){
    const cam=g.cam.camera,player=g.player;
    cam.updateMatrixWorld(true);
    const p=vec(),screen=vec(),origin=vec(player.pos.x,player.feetY+1.39,player.pos.z),ray=vec();
    const list=[];
    function candidate(key){
      const dist=origin.distanceTo(p);
      if(dist<.9||dist>82)return;
      screen.copy(p).project(cam);
      if(screen.z<0||screen.z>1||Math.abs(screen.x)>.97||Math.abs(screen.y)>.96)return;
      const r=Math.hypot(screen.x*cam.aspect,screen.y);
      if(r>(key===g.lockKey?1.06:.79))return;
      list.push({key,point:p.clone(),dist,score:r+dist*.003-(key===g.lockKey ? .26 : 0)});
    }
    for(const n of g.npcTargets){
      if(!n.here||n.down)continue;
      p.copy(n.feet(p));p.y+=n.key.startsWith('cat:') ? .39 : 1.04;candidate(n);
    }
    for(const peer of g.duel.shown){
      if(peer.dead||peer.foe.gone)continue;
      p.copy(peer.feet);p.y+=1.05;candidate(peer);
    }
    if(g.inside<0&&g.walachi?.root.visible){
      for(const actor of [g.walachi.guest,g.walachi.seller]){
        if(!actor?.root.visible)continue;
        actor.root.localToWorld(p.set(0,1.53,0));candidate(actor);
      }
      for(const d of g.walachi.park.herd)if(d.visible){
        d.localToWorld(p.set(-.13,-.09,-.13));candidate(d);
      }
    }
    list.sort((a,b)=>a.score-b.score);
    for(const obj of list){
      ray.subVectors(obj.point,origin).normalize();
      const wall=g.physics.castRay(origin,ray,obj.dist);
      if(wall<0||wall>=obj.dist-.43)return obj;
    }
  }
  function track(g){
    const av=g.avatar;
    g.lockPoint=null;
    if(!av.armed||!held(g)){
      g.lockKey=null;av.launchPitch=0;return;
    }
    const target=select(g);
    g.lockKey=target?.key;
    av.launchPitch=pitch(g);
    g.player.facing=g.cam.yaw+Math.PI;
    if(!target)return;
    const p=g.lockPoint=target.point,pos=g.player.pos;
    const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz);
    g.player.facing=Math.atan2(dx,dz)+Math.asin(Math.min(.65,(av.current==="jimmy" ? .28 : .18)/d));
    const height=av.current==="jimmy"?1.2:(av.rigs.get(av.current)?.arm?.getWorldPosition(vec()).y-g.player.feetY||1.47);
    av.launchPitch=Math.atan2(p.y-g.player.feetY-height-.095,d);
  }
  function marker(g){
    if(!g.lockPoint||!held(g)){
      if(g.launchMark)g.launchMark.hidden=true;
      return;
    }
    if(!g.launchMark){
      const el=g.launchMark=document.createElement('div');
      el.setAttribute('aria-hidden','true');
      el.style.cssText='position:fixed;z-index:90;pointer-events:none;width:30px;height:30px;border:3px solid #ff513c;border-radius:50%;box-shadow:0 0 0 1px #170e0e,inset 0 0 0 1px #170e0e;transform:translate(-50%,-50%);background:radial-gradient(circle,#fff 2px,#331616 3px,transparent 4px)';
      document.body.appendChild(el);
    }
    const cam=g.cam.camera;cam.updateMatrixWorld(true);
    const p=g.lockPoint.clone().project(cam),el=g.launchMark;
    el.hidden=p.z>1||p.z<0;
    el.style.left=(50+50*p.x)+'%';el.style.top=(50-50*p.y)+'%';
  }
  function fire(g){
    const av=g.avatar,point=g.lockPoint;
    if(!point)g.player.facing=g.cam.yaw+Math.PI;
    av.root.rotation.y=g.player.facing;av.root.updateMatrixWorld(true);
    if(!av.muzzle(g.aimFrom)){
      g.aimFrom.set(g.player.pos.x,g.player.feetY+1.5,g.player.pos.z);
      g.aimFrom.x+=Math.sin(g.player.facing)*.8;
      g.aimFrom.z+=Math.cos(g.player.facing)*.8;
    }
    const dir=g.aimDir;
    if(point){
      dir.subVectors(point,g.aimFrom);
      const time=dir.length()/We.speed;
      dir.y+=.5*We.drop*time*time;
    }else{
      const a=pitch(g),yaw=g.player.facing;
      dir.set(Math.sin(yaw)*Math.cos(a),Math.sin(a),Math.cos(yaw)*Math.cos(a));
    }
    dir.normalize();
  }
  return {stallHit,fingers,place,grip,track,held,marker,fire};
}

export function installLauncher(source){
  function edit(a,b){
    if(source.split(a).length!==2)throw Error('Launcher anchor changed '+a.slice(0,65));
    source=source.replace(a,()=>b);
  }
  edit('rocketHits(t,e){if(e===0&&this.walachi?.park.hit(t))','rocketHits(t,e){if(e===0&&(this.walachi?.park.hit(t)||Launcher.stallHit(this,t)))');
  edit('function Ac(a,t,e){','const Launcher=('+launcher.toString()+')();\nfunction Ac(a,t,e){');
  edit('a.add(i,n,o,r,l,h),a}const M0','a.add(i,n,o,r,l,h),a.userData.rear=r.position.clone(),a.userData.front=l.position.clone(),a}const M0');
  edit('s.visible=this.weaponW>.5&&!this.gone;','s.visible=this.weaponW>.5&&!this.gone;Launcher.fingers(t,s.visible);');
  edit('const d=We.shoulder;s.position.set(Xs.x+d[0],Xs.y+d[1]+.03*this.recoil,Xs.z+d[2]-.12*this.recoil),s.rotation.set(-.12*this.recoil,0,0);','Launcher.place(this,s,Xs);');
  edit('this.fistAt(t,rs.copy(b).applyMatrix4(s.matrixWorld),u,[t.arm,t.fore,t.hand],Va.elbow)','Launcher.grip(this,t,rs.copy(b).applyMatrix4(s.matrixWorld),u,[t.arm,t.fore,t.hand],Va.elbow,false)');
  edit('this.fistAt(t,rs.copy(A).applyMatrix4(s.matrixWorld),u,[r,l,h],bf)','Launcher.grip(this,t,rs.copy(A).applyMatrix4(s.matrixWorld),u,[r,l,h],bf,true)');
  edit('e.foe.fireRecoil(),this.sound.play("rocket")','e.foe.remoteShot=true,e.foe.launchPitch=Math.asin(Math.max(-1,Math.min(1,s.y))),e.foe.fireRecoil(),this.sound.play("rocket")');
  edit('this.recoil-e*4','this.recoil-e*3.25');
  edit('this.armed&&!this.skate.on&&!i?1:0','(this.armed||this.recoil>0)&&!this.skate.on&&!i?1:0');
  edit('this.input.sample(this.inState);const t=this.duel.fighter','this.input.sample(this.inState);if(Launcher.held(this))this.inState.down=false;const t=this.duel.fighter');
  edit('this.avatar.update(this.player,e,t),this.outfit.update','Launcher.track(this),this.avatar.update(this.player,e,t),this.outfit.update');
  edit('this.cam.update(this.feet,this.physics,t);','this.cam.update(this.feet,this.physics,t);Launcher.marker(this);');
  const start=source.indexOf('this.reloadT=We.reload,this.player.facing='),end=source.indexOf('this.rockets.fire(this.aimFrom',start);
  if(start<0||end<start||end-start>900)throw Error('fire hook changed');
  edit(source.slice(start,end),'this.reloadT=We.reload;if(Launcher.fire(this),');
  edit('if(!this.inv.takeStash("bazooka",1))','Launcher.track(this);if(!this.inv.takeStash("bazooka",1))');
  edit('this.avatar.fireRecoil(),this.sound.play("rocket"),this.cam.shake(.08)','this.avatar.fireRecoil(),this.sound.play("rocket"),this.cam.shake(.16)');
  return source;
}

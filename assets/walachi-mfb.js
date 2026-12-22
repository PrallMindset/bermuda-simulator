// Dedicated Mixamo rig. Solve in guest space so the snack follows both hands
// even when the stand rotates or the guest leans forward.
export function createGuest(T,body,roll){
  const root=new T.Group(),bones={},v=(...a)=>new T.Vector3(...a),q=()=>new T.Quaternion();
  root.name='MFB · Walachi';root.add(body,roll);
  body.scale.multiplyScalar(1.82/.950684);
  body.traverse(o=>{
    if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;
    if(o.isMesh){
      o.castShadow=true;
      o.material=new T.MeshBasicMaterial({map:o.material.map,color:o.material.color,vertexColors:!!o.geometry.attributes.color,toneMapped:false,side:T.DoubleSide});
    }
  });
  const pos=b=>v().setFromMatrixPosition(b.matrixWorld);
  const bind={};body.updateMatrixWorld(true);
  for(const key of ["LeftHand","RightHand"])bind[key]=bones[key].getWorldQuaternion(q());
  const rest=Object.values(bones).map(b=>[b,b.quaternion.clone()]);
  function rotate(b,delta){
    const parent=b.parent.getWorldQuaternion(q());
    b.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));
    b.updateMatrixWorld(true);
  }
  const X=v(1,0,0),Y=v(0,1,0);
  const local=new T.Group();local.add(body,roll);
  function arm(sign){
    const key=sign>0?'Left':'Right',a=bones[key+'Arm'],b=bones[key+'ForeArm'],h=bones[key+'Hand'];
    const target=roll.position.clone().add(v(.134*sign,-.064,-.075));
    const u=pos(a).distanceTo(pos(b)),l=pos(b).distanceTo(pos(h)),start=pos(a);
    const dir=target.clone().sub(start),d=Math.min(dir.length(),u+l-.001);
    dir.normalize();
    const pole=v(.52*sign,-1,-.38);
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    const k=(d*d+u*u-l*l)/(2*d);
    const elbow=dir.multiplyScalar(k).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-k*k)));
    rotate(a,q().setFromUnitVectors(pos(b).sub(start).normalize(),elbow.normalize()));
    rotate(b,q().setFromUnitVectors(pos(h).sub(pos(b)).normalize(),target.sub(pos(b)).normalize()));
    const forward=v(-.29*sign,.38,1).normalize(),across=v().crossVectors(Y,forward).normalize();
    const basis=new T.Matrix4().makeBasis(forward.clone().multiplyScalar(sign),across,v().crossVectors(forward,across).multiplyScalar(sign));
    h.quaternion.copy(b.getWorldQuaternion(q()).invert().multiply(q().setFromRotationMatrix(basis))).multiply(bind[key+"Hand"]);
    h.updateMatrixWorld(true);
    for(const finger of ['Index','Middle','Ring','Pinky']){
      for(let i=1;i<=3;i++){
        const joint=bones[key+'Hand'+finger+i];
        if(joint)rotate(joint,q().setFromAxisAngle(Y,-sign*(i===1 ? .23:.49)));
      }
    }
  }
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  function update(clock){
    const cycle=clock%9.4,t=cycle<4.2?cycle:cycle-4.2;
    const lift=ease((t-.18)/.94)*(1-ease((t-1.6)/1.04));
    const chew=(1-ease((t-3.3)/.6))*ease((t-1.23)/.33);
    root.remove(local);local.updateMatrixWorld(true);
    for(const [bone,restQ] of rest)bone.quaternion.copy(restQ);
    body.position.y=.003*Math.sin(clock*2.35);body.updateMatrixWorld(true);
    rotate(bones.Spine2,q().setFromAxisAngle(X,.055*lift+.014*Math.sin(clock*2)));
    rotate(bones.Head,q().setFromAxisAngle(Y,(1-lift)*.24*Math.sin(clock*1.04)));
    rotate(bones.Head,q().setFromAxisAngle(X,.08+.19*lift+.035*Math.sin(13*clock)*chew));
    const bite=pos(bones.Head).add(v(0,.044,.154).applyAxisAngle(X,.27)).add(v(0,-.071,.077));
    roll.position.set(.028*Math.sin(clock),1.19+.016*Math.sin(clock*2),.277).lerp(bite,lift);
    roll.rotation.x=-.14+.26*lift;
    arm(1);arm(-1);root.add(local);local.matrixWorldNeedsUpdate=true;
  }
  update(0);return {root,update,roll};
}

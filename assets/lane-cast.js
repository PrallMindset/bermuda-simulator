import {beer} from './boentert.js';
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function actors(T,root,url,load,cast){
 const rig=new T.Group(),bottle=beer(T,url),cache=new Map();
 root.add(rig);rig.add(bottle);rig.visible=bottle.visible=false;
 const v=(...a)=>new T.Vector3(...a),q=()=>new T.Quaternion(),X=v(1,0,0),Z=v(0,0,1);
 let a,style,side;
 async function prepare(id){
   if(cache.has(id))return cache.get(id);
   const name=cast[id][0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
   const data=await load(name);
   if(!data?.scene)throw Error('Modell fehlt: '+name);
   const mesh=data.scene,base=new T.Group(),j={};
   mesh.traverse(o=>{
     if(o.isBone||o.name==='MouthTarget')j[o.name.replace(/^mixamorig[:_]?/,'')]=o;
     if(o.isSkinnedMesh){
       o.frustumCulled=false;
       const lit=m=>new T.MeshBasicMaterial({map:m.map,color:m.color,side:m.side,transparent:m.transparent,alphaTest:m.alphaTest,toneMapped:false});
       o.material=Array.isArray(o.material)?o.material.map(lit):lit(o.material);
     }
   });
   if(!j.Hips||!j.RightHand||!j.RightFoot)throw Error('Skelett fehlt: '+name);
   base.add(mesh);mesh.rotation.y=Math.PI;mesh.updateMatrixWorld(true);
   const bounds=new T.Box3().setFromObject(mesh),h=bounds.max.y-bounds.min.y;
   const scale=(id===9?1.56:Math.max(1.63,Math.min(1.99,h)))/h;
   mesh.scale.multiplyScalar(scale);mesh.position.y-=bounds.min.y*scale;
   base.updateMatrixWorld(true);
   const rest=Object.values(j).map(b=>[b,b.quaternion.clone()]);
   const pos=b=>v().setFromMatrixPosition(b.matrixWorld);
   const hips=pos(j.Hips),head=pos(j.Head),feet=[pos(j.LeftFoot),pos(j.RightFoot)];
   const mouth=j.MouthTarget?j.Head.worldToLocal(pos(j.MouthTarget)):j.Head.worldToLocal(head.clone().add(v(0,.044,id===9?-.207:-.125)));
   return {id,base,j,rest,hips,feet,mouth,head}
 }
 function styleFor(id){
   if(a)rig.remove(a.base);
   a=cache.get(id);rig.add(a.base);style=cast[id];side=style[6];bottle.visible=false;
 }
 // Solve inside the actor's local space, independent of the building transform.
 const pos=b=>v().setFromMatrixPosition(b.matrixWorld);
 function rotate(b,delta){
   const p=q().setFromRotationMatrix(new T.Matrix4().extractRotation(b.parent.matrixWorld));
   b.quaternion.premultiply(p.clone().invert().multiply(delta).multiply(p));b.updateMatrixWorld(true)
 }
 function align(b,child,goal){
   const start=pos(b);
   rotate(b,q().setFromUnitVectors(pos(child).sub(start).normalize(),goal.clone().sub(start).normalize()))
 }
 function reach(b,c,d,goal,pole){
   const start=pos(b),mid=pos(c),u=start.distanceTo(mid),l=mid.distanceTo(pos(d));
   const dir=goal.clone().sub(start),dist=Math.max(Math.abs(u-l)+.0001,Math.min(dir.length(),u+l-.0001));
   dir.normalize();pole.addScaledVector(dir,-pole.dot(dir)).normalize();
   const k=(dist*dist+u*u-l*l)/(2*dist);
   align(b,c,start.clone().addScaledVector(dir,k).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-k*k))));
   align(c,d,goal);return pos(d)
 }
 function pose(t,w=0,sip=false){
   const {base,j,rest,hips,feet,mouth}=a;
   const bend=sip?0:smooth((t-.43)/.9),up=sip?smooth(t/.73)*(1-smooth((t-1.77)/.72)):0;
   const tip=sip?smooth((t-.72)/.39)*(1-smooth((t-1.45)/.34)):0;
   const z=sip?2.9:.61+Math.max(0,1.34-t)*1.71;
   const hip=v(-.245*side+w*(1-bend),hips.y-.395*bend,z);
   for(const [b,r] of rest)b.quaternion.copy(r);
   base.position.copy(hip).sub(hips);
   // Compose from identity for IK. The renderer reapplies the room matrix afterwards.
   base.updateMatrix();base.matrixWorld.copy(base.matrix);base.children[0].updateMatrixWorld(true);
   rotate(j.Hips,q().setFromAxisAngle(X,-.43*bend));
   rotate(j.Spine01,q().setFromAxisAngle(X,-.55*bend+.03*up));
   rotate(j.Spine,q().setFromAxisAngle(Z,-w-.19*bend*side));
   rotate(j.Head,q().setFromAxisAngle(X,.78*bend+.14*up+.33*tip));
   bottle.visible=sip;
   let grip;
   if(sip){
     const lip=pos(j.Head).add(v(side*.31,-.23,-.33)).lerp(mouth.clone().applyMatrix4(j.Head.matrixWorld),up);
     bottle.rotation.set(.16+1.12*up+.62*tip+.035*tip*Math.sin(19*t),-.21*side*up,.19*side*up);
     bottle.scale.setScalar(1.12);bottle.position.copy(lip).sub(v(0,.26*1.12,0).applyQuaternion(bottle.quaternion));
     bottle.rotateY(side*1.02);
     grip=bottle.position.clone().add(v(0,.122,0).applyQuaternion(bottle.quaternion)).add(v(.08*side,-.053,.03));
   }
   let ball;
   for(const sign of [-1,1]){
     const key=sign===1?'Right':'Left',throwing=side===sign;
     const foot=j[key+'Foot'],ankle=feet[sign===1?1:0];
     const phase=t*Math.PI*style[2]+sign*Math.PI/2;
     const stride=sip?0:smooth(t/.15);
     const target=v(hip.x+sign*.14,ankle.y+.114*stride*Math.max(0,Math.sin(phase)),z-.18*stride*Math.cos(phase));
     target.lerp(throwing?v(-style[4]*side,ankle.y+.12,1.21):v(-.22*side,ankle.y,.19),bend);
     const rot=q().setFromRotationMatrix(new T.Matrix4().extractRotation(foot.matrixWorld));
     reach(j[key+'UpLeg'],j[key+'Leg'],foot,target,v(sign*.09,0,-1));
     const parent=q().setFromRotationMatrix(new T.Matrix4().extractRotation(foot.parent.matrixWorld));
     foot.quaternion.copy(parent.invert().multiply(rot));foot.rotateX(.43*bend+(throwing?-.62*bend:0));
     const arm=j[key+'Arm'],elbow=j[key+'ForeArm'],hand=j[key+'Hand'],start=pos(arm);
     const swing=-style[3]*Math.sin(Math.PI*Math.min(1,t/1.26))+2.31*smooth((t-1.24)/.48);
     const axis=throwing?v(.07*side,-Math.cos(swing),-Math.sin(swing)):v(sign*(.28+bend),-.87+.85*bend,style[5]*bend).normalize();
     const goal=sip&&throwing?grip:start.clone().addScaledVector(axis,.69);
     const palm=reach(arm,elbow,hand,goal,v(sign*.54,-.74,.61));
     if(throwing&&sip){
       const center=bottle.position.clone().add(v(0,.123,0).applyQuaternion(bottle.quaternion));
       const desired=center.sub(palm).normalize(),from=palm.clone().sub(pos(elbow)).normalize();
       rotate(hand,q().setFromUnitVectors(from,desired))
     }
     if(throwing)ball=palm.addScaledVector(axis,.12).add(v(-.042*side,-.02,-.059));
   }
   base.matrixWorldNeedsUpdate=true;
   ball.y=Math.max(.109,ball.y);return ball
 }
 return {rig,bottle,style:styleFor,update:pose,drink:(t,l)=>pose(t,.009*l*Math.sin(3*t),true),
   async load(ids){
     const fresh=new Map();
     for(const id of ids)fresh.set(id,await prepare(id));
     this.clear(fresh);for(const [id,value] of fresh)cache.set(id,value)
   },
   clear(keep=new Map()){
     for(const [id,value] of cache)if(!keep.has(id)){
       rig.remove(value.base);
       value.base.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.dispose();for(const m of [o.material].flat())m.dispose()}});
       cache.delete(id)
     }
   }
 }
}

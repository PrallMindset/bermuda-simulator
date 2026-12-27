// Four signature gestures with the original recordings, plus the removable head wrap.
export const directions=['up','right','down','left'];
export const duration={up:1.72,right:1.10,down:2.34,left:2.02};
const poses=new WeakMap(),wraps=new WeakMap();
let shirtPromise;
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function trigger(a,key){
 if(a?.current!=='rene'||!directions.includes(key)||a.gone||a.knock?.active)return false;
 const s=poses.get(a)||{saved:[],verts:[]};restore(a);
 s.key=key;s.t=0;s.wait=duration[key];poses.set(a,s);return true;
}
export function restore(a){
 const s=poses.get(a);if(!s)return;
 for(const [b,q] of s.saved)b.quaternion.copy(q);
 for(const [attr,id,old] of s.verts){attr.setXYZ(id,...old);attr.needsUpdate=true}
 s.saved.length=0;s.verts.length=0;
}
function fingerShape(T,rig,hand,grip,kind,left,weight,state){
 if(kind==='open'||!grip||weight<.01)return;
 const lateral=new T.Vector3().crossVectors(grip.bone,grip.palm).normalize().multiplyScalar(left?-1:1);
 const tmp=new T.Vector3(),delta=new T.Vector3();
 rig.model.traverse(o=>{
  if(!o.isSkinnedMesh)return;const ix=o.skeleton.bones.indexOf(hand);if(ix<0)return;
  // Do not alter another avatar or the source GLB.
  if(!o.userData.reneGestureSkin){o.geometry=o.geometry.clone();o.userData.reneGestureSkin=true}
  const {position:p,skinIndex:j,skinWeight:w}=o.geometry.attributes;
  const toHand=new T.Matrix4().multiplyMatrices(o.skeleton.boneInverses[ix],o.bindMatrix);
  const fromHand=new T.Matrix3().setFromMatrix4(toHand.clone().invert());
  for(let i=0;i<p.count;i++){
   let share=0;for(let k=0;k<4;k++)if(j.getComponent(i,k)===ix)share+=w.getComponent(i,k);
   if(share<.95)continue;
   tmp.fromBufferAttribute(p,i);const old=tmp.toArray();tmp.applyMatrix4(toHand);
   const length=tmp.dot(grip.bone),across=tmp.dot(lateral),edge=.116;
   if(length<edge)continue;
   // Pinky lives on the opposite edge from the thumb. Keep it extended for shaka.
   const middle=kind==='shaka'?ease((across+.025)/.023)*ease((.04-across)/.021):
    kind==='point'?ease((.016-across)/.026):kind==='ok'?ease((across-.002)/.026):0;
   const d=length-edge,angle=Math.min(3.55,d*39)*middle*weight;
   if(angle<.005)continue;
   delta.copy(grip.bone).multiplyScalar(d*(Math.sin(angle)/angle-1)).addScaledVector(grip.palm,d*(1-Math.cos(angle))/angle).applyMatrix3(fromHand);
   p.setXYZ(i,old[0]+delta.x,old[1]+delta.y,old[2]+delta.z);p.needsUpdate=true;state.verts.push([p,i,old]);
  }
 });
}
function arm(T,ik,a,rig,s,left,w,target,axis,palm,kind){
 const find=n=>rig.model.getObjectByName((left?'Left':'Right')+n);
 const chain=[find('Arm'),find('ForeArm'),find('Hand')];if(chain.some(x=>!x))return;
 const [upper,fore,hand]=chain,grip=left?rig.leftGrip:rig.grip;if(!grip)return;
 const root=a.root,side=left?1:-1;for(const b of chain)s.saved.push([b,b.quaternion.clone()]);
 const v=x=>new T.Vector3(...x);root.updateMatrixWorld(true);
 const wrist=v(target);
 const rootQ=root.getWorldQuaternion(new T.Quaternion());
 const pole=v([side*.81,-.68,-.38]).applyQuaternion(rootQ);
 ik(...chain,root.localToWorld(wrist),pole);
 const f=v(axis).normalize(),p=v(palm).addScaledVector(f,-v(palm).dot(f)).normalize();
 const srcF=grip.bone.clone().normalize(),srcP=grip.palm.clone().addScaledVector(srcF,-grip.palm.dot(srcF)).normalize();
 const frame=(f,p)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(p,f,new T.Vector3().crossVectors(p,f).normalize()));
 const desired=hand.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(rootQ).multiply(frame(f,p)).multiply(frame(srcF,srcP).invert());
 hand.quaternion.copy(desired);
 // Blend from the actual animated chain, including elbow swivel and wrist twist.
 for(let i=0;i<3;i++){
  const q=chain[i].quaternion,base=s.saved[s.saved.length-3+i][1];
  q.slerp(base,1-w);
 }
 upper.updateMatrixWorld(true);
 fingerShape(T,rig,hand,grip,kind,left,w,s);
}
export function stepPose(a,dt,T,ik,blocked=false){
 const s=poses.get(a);if(!s)return;
 if(a.current!=='rene'||a.gone||a.knock?.active||blocked){restore(a);poses.delete(a);return}
 // The voice is heard first. Blend the pose in, hold briefly and return to idle.
 s.t+=Math.max(0,dt);
 const p=s.t-s.wait;if(p<0)return;
 if(p>=1.55){restore(a);poses.delete(a);return}
 const rig=a.rigs.get('rene');if(!rig)return;
 const beat=(start,rise,release,end)=>ease((p-start)/rise)*ease((end-p)/(end-release));
 const prep=beat(0,.15,.15,.4),body=beat(.065,.4,1.08,1.55),nod=beat(.38,.17,.57,.91);
 const sweep=beat(.18,.37,.69,1.2),breath=Math.sin(6.6*p)*body;
 const up=s.key==='up',point=s.key==='down',eye=s.key==='left';
 const lean=(point?.175:eye?.086:.065)*body-.045*prep+.018*breath;
 const yaw=(point?.034:up?-.09:eye?.16:-.19)*(body-.52*prep);
 const tilt=(up?.157:eye?-.092:point?.02:.086)*body;
 function turn(name,x,y,z){
  const bone=rig.model.getObjectByName(name);if(!bone)return;
  s.saved.push([bone,bone.quaternion.clone()]);
  const basis=bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(a.root.getWorldQuaternion(new T.Quaternion()));
  const delta=new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
  bone.quaternion.premultiply(basis.clone().multiply(delta).multiply(basis.invert()));bone.updateMatrixWorld(true)
 }
 for(const [name,v] of [['Spine',.36],['Spine01',.34],['Spine02',.30]])turn(name,lean*v,yaw*v,tilt*v);
 turn('neck',-.55*lean+.062*nod,-yaw*.58,tilt*.3);
 turn('Head',-.53*lean+.058*nod-.04*prep,-yaw*.37+.024*breath,up?.109*body:-.34*tilt);
 turn('RightShoulder',0,.12*sweep,-.09*body);
 turn('LeftShoulder',0,-.11*sweep*(point||up?1:-.4),.065*body);
 const w=beat(.075,.39,1.05,1.51),w2=beat(.155,.39,1.0,1.47);
 const h=a.modelHeight?.()||1.83,at=(x,y,z)=>[x,y+h-1.83,z];
 const head=a.root.worldToLocal(rig.head.getWorldPosition(new T.Vector3()));
 const dx=head.x, dz=head.z, dy=.014*breath;
 const curl=.087*Math.sin(Math.PI*w);
 if(up){
  arm(T,ik,a,rig,s,false,w,at(dx-.265-curl,1.50+dy,.155+dz),[.9,.05+.13*sweep,.08],[0,0,-1],'shaka');
  arm(T,ik,a,rig,s,true,w2,at(dx+.265+curl,1.555+dy,.153+dz),[-.86,-.27+.1*breath,.12],[0,0,-1],'shaka');
 }else if(s.key==='right'){
  arm(T,ik,a,rig,s,false,w,at(-.285-.06*sweep-curl,1.43+.06*sweep+dy,.225+.045*nod),[.18+.16*breath,.92,.17],[0,0,-1],'open');
 }else if(point){
  const thrust=beat(.28,.2,.56,.82)+.56*beat(.76,.14,.95,1.2);
  for(const left of [false,true])arm(T,ik,a,rig,s,left,left?w2:w,at((left?1:-1)*(.205+curl),1.39+.05*thrust+dy+(left?.018:0),.37+.132*thrust),[left?-.13:.13,.13-.095*nod,1],[0,-1,0],'point');
 }else{
  arm(T,ik,a,rig,s,false,w,at(dx-.181-curl,1.608+dy+.028*sweep,.208+dz),[1,.07-.13*sweep,.01],[0,0,-1],'ok');
 }
}
export function active(a){const s=poses.get(a);return !!s&&s.t>=s.wait}
export function headWrap(a,full,T,load){
 let state=wraps.get(a);const r=a?.rigs.get('rene');
 if(state?.object)state.object.visible=!!(full&&a.current==='rene'&&state.head===r?.head);
 if(!full||a?.current!=='rene'||!r?.head||state?.head===r.head)return;
 if(!shirtPromise)shirtPromise=load().catch(()=>{shirtPromise=null;return null});
 state={head:r.head,object:null};wraps.set(a,state);
 shirtPromise.then(asset=>{
  if(wraps.get(a)!==state)return;
  if(!asset){wraps.delete(a);return}
  const o=asset.scene.clone(true);o.name='René · T-Shirt auf dem Kopf';
  r.head.add(o);o.visible=false;state.object=o;
 });
}
export function clear(a){restore(a);poses.delete(a);const s=wraps.get(a);if(s?.object)s.object.visible=false}

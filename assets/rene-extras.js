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
   const length=tmp.dot(grip.bone),across=tmp.dot(lateral),edge=.13;
   if(length<edge)continue;
   // Pinky lives on the opposite edge from the thumb. Keep it extended for shaka.
   const middle=kind==='shaka'?ease((across+.025)/.023)*ease((.04-across)/.021):
    kind==='point'?ease((.016-across)/.026):kind==='ok'?ease((across-.002)/.026):0;
   const d=length-edge,angle=Math.min(1.38,d*19)*middle*weight;
   if(angle<.005)continue;
   delta.copy(grip.bone).multiplyScalar(d*(Math.cos(angle)-1)).addScaledVector(grip.palm,-d*Math.sin(angle)).applyMatrix3(fromHand);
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
 let wrist=root.worldToLocal(hand.getWorldPosition(new T.Vector3())).lerp(v(target),w);
 const rootQ=root.getWorldQuaternion(new T.Quaternion());
 const pole=v([side,.18,-.34]).applyQuaternion(rootQ);
 ik(...chain,root.localToWorld(wrist),pole);
 const f=v(axis).normalize(),p=v(palm).addScaledVector(f,-v(palm).dot(f)).normalize();
 const srcF=grip.bone.clone().normalize(),srcP=grip.palm.clone().addScaledVector(srcF,-grip.palm.dot(srcF)).normalize();
 const frame=(f,p)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(p,f,new T.Vector3().crossVectors(p,f).normalize()));
 const desired=hand.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(rootQ).multiply(frame(f,p)).multiply(frame(srcF,srcP).invert());
 hand.quaternion.slerp(desired,w);hand.updateMatrixWorld(true);
 fingerShape(T,rig,hand,grip,kind,left,w,s);
}
export function stepPose(a,dt,T,ik,blocked=false){
 const s=poses.get(a);if(!s)return;
 if(a.current!=='rene'||a.gone||a.knock?.active||blocked){restore(a);poses.delete(a);return}
 // The voice is heard first. Blend the pose in, hold briefly and return to idle.
 s.t+=Math.max(0,dt);
 const p=s.t-s.wait;if(p<0)return;
 if(p>=1.55){restore(a);poses.delete(a);return}
 const w=ease(p/.32)*ease((1.55-p)/.36),rig=a.rigs.get('rene');if(!rig)return;
 const h=a.modelHeight?.()||1.83,at=(x,y,z)=>[x,y+h-1.83,z];
 if(s.key==='up'){
  arm(T,ik,a,rig,s,false,w,at(-.24,1.51,.19),[.85,.13,.18],[0,0,-1],'shaka');
  arm(T,ik,a,rig,s,true,w,at(.24,1.59,.18),[-.85,-.13,.18],[0,0,-1],'shaka');
 }else if(s.key==='right'){
  arm(T,ik,a,rig,s,false,w,at(-.32,1.42,.19),[.12,.93,.12],[0,0,-1],'open');
 }else if(s.key==='down'){
  arm(T,ik,a,rig,s,false,w,at(-.19,1.40,.43),[.08,.06,1],[0,-1,0],'point');
  arm(T,ik,a,rig,s,true,w,at(.19,1.40,.43),[-.08,.06,1],[0,-1,0],'point');
 }else{
  arm(T,ik,a,rig,s,false,w,at(-.20,1.67,.16),[1,.06,.02],[0,0,-1],'ok');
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

// The can uses the same measured right-palm socket, finger curl and pose
// restoration as the espresso cup. The prop stays attached to the local rig.
const cans=new WeakMap();
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));

function makeCan(a,T){
 const can=new T.Group();
 can.name='René · Spraydose';a.root.add(can);
 const label=document.createElement('canvas');label.width=768;label.height=640;
 const c=label.getContext('2d');
 c.fillStyle='#13131a';c.fillRect(0,0,768,640);
 const red='#f72b35',ivory='#fff4d6';
 c.fillStyle=red;c.fillRect(0,0,768,59);c.fillRect(0,586,768,54);
 c.fillStyle=ivory;
 for(const y of [63,80,369,573])c.fillRect(0,y,768,6);
 c.fillRect(0,390,768,165);
 for(const x of [128,384,640]){
   c.fillStyle=red;c.beginPath();c.moveTo(x,321);
   c.bezierCurveTo(x-188,171,x-49,93,x,177);
   c.bezierCurveTo(x+49,93,x+188,171,x,321);c.fill();
   c.textAlign='center';c.font='italic 1000 80px Arial,sans-serif';
   c.fillStyle='#13131a';c.fillText('RENO',x-4,478,222);
   c.fillStyle='#b9162c';c.font='bold 30px Arial,sans-serif';c.fillText('♥  400 ML  ♥',x,528);
   c.fillStyle=ivory;c.fillText('FROM RENO',x,623);
 }
 const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const metal=new T.MeshStandardMaterial({color:0xcacdd0,metalness:.57,roughness:.27});
 const lacquer=new T.MeshStandardMaterial({map,roughness:.34});
 const button=new T.MeshStandardMaterial({color:0xff1624,roughness:.34});
 const part=(rt,rb,h,y,m)=>{
  const o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,28),m);
  o.position.y=y;can.add(o);return o;
 };
 part(.0342,.0342,.186,-.04,lacquer);
 part(.0351,.0351,.005,-.133,metal);
 part(.0351,.0351,.005,.053,metal);
 part(.023,.0339,.012,.061,metal);
 part(.019,.019,.005,.069,metal);
 const cap=part(.012,.012,.015,.079,button);
 const nozzle=part(.004,.004,.004,0,new T.MeshBasicMaterial({color:0x19171c}));
 cap.add(nozzle);nozzle.rotation.x=Math.PI/2;nozzle.position.set(0,.001,.012);
 const v=()=>new T.Vector3();
 const torso=a.rigs.get('rene').model.getObjectByName('Spine01');
 return {can,cap,nozzle,torso,t:0,raise:0,aim:v(),target:v(),grip:v(),out:v(),q:new T.Quaternion(),up:v(),right:v()};
}

// target is the current stroke sample in world space. Keep the elbow below
// the hand and track across the body without rotating the wrist past the arm.
export function poseCan(a,T,ik,equipped,target,progress,dt,arm){
 let state=cans.get(a);
 if(!equipped||a.current!=='rene'||!a.rigs.get('rene')?.grip){
  if(state){state.can.visible=false;state.raise=0}
  return null;
 }
 if(!state){state=makeCan(a,T);cans.set(a,state)}
 const {can,cap,nozzle,aim,grip,out}=state;
 can.visible=true;
 const spraying=target&&progress>=0,step=clamp(dt||0,0,.1);
 state.t+=step;
 if(spraying)state.target.copy(a.root.worldToLocal(aim.copy(target)));
 if(spraying){
  // The paint is on from .18s to 1.43s in the 1.65s action.
  const f=clamp(Math.min(progress*1.65/.18,(1-progress)*1.65/.22),0,1);
  state.raise=f*f*(3-2*f);
 }else state.raise*=Math.exp(-step*20);
 const t=state.t,p=state.raise,sway=Math.sin(t*3);
 // Limit the reach before solving the two-bone chain. On nearby walls
 // pull the can back so the cap stays on the player's side.
 aim.copy(state.target).sub(grip.set(-.2,1.36,.1)).normalize();
 const z=clamp(state.target.z*.58,.27,.59);
 const x=clamp(-.2+aim.x*.45,-.58,.15);
 const h=1.36+aim.y*.43+.016*Math.sin(progress*55);
 grip.set(-.285,1.056+.014*sway,.355+.012*Math.sin(2*t));
 grip.lerp(aim.set(x,h,z),p);
 const yaw=clamp(Math.atan2(state.target.x-grip.x,Math.max(.06,state.target.z-grip.z)),-.92,.92);
 const tilt=clamp(Math.atan2(grip.y+.078-state.target.y,Math.hypot(state.target.z-grip.z,state.target.x-grip.x)),-.79,1.16);
 can.rotation.set(.34*(1-p)+tilt*p,-.26*(1-p)+yaw*p,.13*(1-p)+.035*p*Math.sin(progress*24),'YXZ');
 // Track the stroke with shoulders and eyes. The avatar's layer stack
 // restores these bones before the next animation frame.
 if(p>.001&&a.lvTurnBone){
  const rig=a.rigs.get('rene');
  const q=a.root.getWorldQuaternion(state.q);
  const up=state.up.set(0,1,0).applyQuaternion(q);
  const across=state.right.set(1,0,0).applyQuaternion(q).applyAxisAngle(up,yaw*.6*p);
  const torso=state.torso;
  if(torso){
   a.lvTurnBone(torso,up,(.13+yaw*.22)*p);
   a.lvTurnBone(torso,across,(.047+tilt*.1)*p);
  }
  if(rig.head){
   a.lvTurnBone(rig.head,up,(yaw*.48-.13)*p);
   a.lvTurnBone(rig.head,across,(.26+tilt*.61)*p);
  }
 }
 can.position.copy(arm(a,T,ik,false,grip,can,2,0)||grip);
 cap.position.y=.079-.003*p;
 return nozzle.localToWorld(out.set(0,0,.002));
}

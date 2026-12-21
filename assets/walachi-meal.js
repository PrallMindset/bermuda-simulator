import {makeWalachiFood,makeGrillMeat} from './walachi-food.js';

// Time in seconds from placing the order. The vendor releases at 1.5 s.
export const duration = 5.85;
const smooth = x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x) };
const phase = (t,a,b) => smooth((t-a)/(b-a));

export function startMeal(T,game,index) {
  const avatar=game.avatar, roll=index===1;
  const food=makeWalachiFood(T,index);
  const piece=roll ? null : makeGrillMeat(T);
  const portions=[];
  if(piece){
    // Leave the plate and garnish intact while the two grilled portions
    // are picked up in turn. Never edit the geometry shared by the stall.
    const material=piece.children[0].material;
    for(const part of food.children)if(part.material===material)part.visible=false;
    for(const sign of [-1,1]){
      const serving=piece.clone();
      serving.position.set(sign*.044,-.001,index===2 ? -.021 : 0);
      serving.rotation.y=sign<0 ? .34 : -.19;
      food.add(serving);
      portions.push(serving);
    }
  }
  const v=(...args)=>new T.Vector3(...args);
  const q=()=>new T.Quaternion();
  const body=q(), mouth=v(), palm=v(), wrist=v(), aim=q(), inverse=q();
  const rotation=new T.Euler(0,0,0,'YXZ');
  const arms=new WeakMap();
  function arm(rig,side){
    const name=side>0?'Left':'Right';
    const bones=['Arm','ForeArm','Hand'].map(part=>rig.model.getObjectByName(name+part));
    const grip=side>0?rig.leftGrip:rig.grip;
    return {bones,bind:grip?.q?.clone().invert()??q().setFromAxisAngle(v(1,0,0),Math.PI/2),
      saved:bones.map(q),elbow:[side*.55,-1,-.28]};
  }

  // Solve the wrist from the palm contact, not the wrist joint itself.
  // armIk uses the actual bone lengths of the current player's rig.
  function reach(rig,arm,target,offset,pitch,yaw,twist,weight){
    const [upper,lower,hand]=arm.bones;
    if(!upper||!lower||!hand)return;
    arm.bones.forEach((bone,i)=>{
      rig.motion.save(bone);
      arm.saved[i].copy(bone.quaternion);
    });
    aim.setFromEuler(rotation.set(pitch,yaw,twist)).premultiply(body);
    palm.set(0,0,.088*rig.motion.factor).applyQuaternion(aim);
    wrist.copy(offset).applyQuaternion(body).add(target).sub(palm);
    avatar.armIk(rig,wrist,body,arm.bones,arm.elbow);
    hand.quaternion.copy(lower.getWorldQuaternion(inverse).invert()).multiply(aim).multiply(arm.bind);
    if(weight<1)arm.bones.forEach((bone,i)=>bone.quaternion.slerp(arm.saved[i],1-weight));
    upper.updateWorldMatrix(true,true);
  }
  function display(root,prop,center,size,pitch=0){
    prop.visible=size>.005;
    if(!prop.visible)return;
    if(prop.parent!==root)root.add(prop);
    root.worldToLocal(prop.position.copy(center));
    prop.rotation.x=pitch;
    prop.scale.setScalar(size);
  }
  let heard=0;
  function pose(av,rig) {
    const t=duration-av.drinkT;
    const weight=phase(t,.61,1.39)*(1-phase(t,5.17,duration));
    if(weight<=0)return;
    if(!arms.has(rig))arms.set(rig,[arm(rig,1),arm(rig,-1)]);
    const [left,right]=arms.get(rig);
    av.root.getWorldQuaternion(body);
    av.mouth(rig,mouth);
    const world=(x,y,z)=>v(x,y,z).applyQuaternion(body).add(mouth);
    const transfer=phase(t,1.43,1.59)*(1-phase(t,5.12,5.45));
    const hold=phase(t,1.54,2.08), lower=phase(t,4.78,5.43);
    const cycle=t<3.51?0:1, u=t-cycle*1.79;
    const lift=phase(u,2.07,2.65)*(1-phase(u,2.93,3.43));
    const bite=phase(u,2.64,2.84);
    if(u>=2.69&&heard<=cycle){heard=cycle+1;game.sound.play('crunch')}
    const span=Math.min(1,rig.motion.factor);
    const z=(.377-.145*hold)*span;
    const y=-.25-.09*hold-.15*lower+.013*Math.sin(5.2*t);
    if(roll){
      const size=1-.21*(cycle+bite);
      const center=world(0,y,z).lerp(world(cycle ? .017 : -.017,-.073*size,.084*size),lift);
      center.add(v(0,0,.062*Math.sin(lift*Math.PI)).applyQuaternion(body));
      display(av.root,food,center,size*transfer,-.24*lift);
      const dx=.079*size+.015,dy=-.02*size;
      const yaw=.42+.39*lift;
      reach(rig,left,center,v(dx,dy,0),-.18-.62*lift,-yaw,-.14,weight);
      reach(rig,right,center,v(-dx,dy,0),-.18-.62*lift,yaw,.14,weight);
    }else{
      const center=world(.075*hold,y-.04*hold,z);
      display(av.root,food,center,transfer);
      reach(rig,left,center,v(.075,-.036,0),-.04,-.48,-1.25,weight);
      const take=phase(u,1.74,2.07)*(1-phase(u,3.04,3.48));
      const source=center.clone().add(portions[cycle].position.clone().applyQuaternion(body));
      const target=source.clone().lerp(world(-.007,-.009,.041),lift);
      target.add(v(-.084*Math.sin(Math.PI*lift),.025*Math.sin(Math.PI*lift),.042*Math.sin(Math.PI*lift)).applyQuaternion(body));
      portions[0].visible=t<2.07;portions[1].visible=t<3.86;
      display(av.root,piece,target,u>=2.07?1-bite:0);
      const start=center.clone().add(v(-.106,-.013,0).applyQuaternion(body));
      const hand=start.lerp(target,take);
      hand.y+=(u<2.07 ? .078 : .025)*Math.sin(take*Math.PI);
      reach(rig,right,hand,v(-.016-.017*lift,.005-.035*lift,.01*lift),-.18-.28*lift,.43+.54*lift,-.5*take,weight);
    }
  }
  avatar.drink('bite',duration);
  avatar.minaAction={id:'walachi',prop:food,bag:piece,gelato:pose};
  game.drinkLock=duration;
  game.duel.noteAction('bite');
}

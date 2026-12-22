import {World,Body,Sphere,Box,Vec3} from './freako-cannon.mjs';
// SI units, 7.1 kg ball, ten 1.53 kg pins. The solver runs only near the deck.
export function deck(pins,x,speed,slope){
  const world=new World({gravity:new Vec3(0,-9.81,0),allowSleep:true});
  world.solver.iterations=13;
  Object.assign(world.defaultContactMaterial,{friction:.115,restitution:.31,contactEquationStiffness:1e7});
  world.addBody(new Body({shape:new Box(new Vec3(.57,.1,1.9)),position:new Vec3(0,-.1,-17.5)}));
  const bodies=[];
  for(const p of pins){
    if(p.out)continue;
    const b=new Body({mass:1.53,position:new Vec3(p.x,.147,-p.d),angularDamping:.15});
    b.addShape(new Box(new Vec3(.024,.022,.024)),new Vec3(0,-.124,0));
    for(const [h,r] of [[.067,.05],[.117,.061],[.17,.049],[.224,.029],[.277,.024],[.342,.034]])
      b.addShape(new Sphere(r),new Vec3(0,h-.146,0));
    world.addBody(b);bodies.push({b,p});
  }
  const ball=new Body({linearFactor:new Vec3(1,0,1),mass:7.1,shape:new Sphere(.108),position:new Vec3(x,.109,-17.45),
    velocity:new Vec3(speed*slope,0,-speed),angularVelocity:new Vec3(-speed/.108,0,-speed*slope/.108)});
  world.addBody(ball);
  // Several contact spheres on one pin can trap a rolling ball against the
  // floor. Bound the total loss and side deflection on every solver substep.
  const forward=speed*.55;
  world.addEventListener('postStep',()=>{
    const v=ball.velocity;
    v.z=Math.min(v.z,-forward);
    const line=-v.z*slope,limit=-v.z*.105;
    v.x=Math.max(line-limit,Math.min(line+limit,v.x));
    ball.angularVelocity.x=v.z/.108;
    ball.angularVelocity.z=-v.x/.108;
  });
  let impact=0;
  world.addEventListener('beginContact',({bodyA:a,bodyB:b})=>{
    if(a.mass&&b.mass)impact=Math.max(impact,a.velocity.distanceTo(b.velocity));
  });
  const foot=new Vec3(0,-.146,0),v=new Vec3();
  return {ball,bodies,advance(dt){
    impact=0;world.step(1/240,dt,16);
    for(const {b,p} of bodies){
      b.quaternion.vmult(foot,v);b.position.vadd(v,v);
      p.mesh.position.copy(v);p.mesh.quaternion.copy(b.quaternion);
      p.mesh.visible=b.position.y>-.22&&Math.abs(v.x)<.94&&v.z>-19.55;
      p.hit=v.y<-.06||!p.mesh.visible||Math.abs(v.x)>.56||Math.abs(v.y-b.position.y)<.109;
    }
    return impact;
  }};
}

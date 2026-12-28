// Take only pairs of solid wall triangles sharing the same diagonal. Each
// triangle has a vertical edge at one end of the panel. Keeping the shorter
// eave gives an inscribed rectangle even on a sloped roof. Never use a whole
// building's bounding box as an occluder (courtyards and alleys must stay open).
export function wallPanels(T, cells) {
  const walls = []
  for (const {mesh} of cells) {
    const {position:p,aWin:wall} = mesh.geometry.attributes
    // The street loader expands whole triangles. Never infer an opaque
    // surface from an indexed vertex list or a partial draw.
    if (!wall || mesh.geometry.index || mesh.geometry.drawRange?.start ||
        mesh.geometry.drawRange?.count < p.count) continue
    const halves = new Map()
    for (let i=0; i<p.count; i+=3) {
      if (!wall.getX(i)) continue
      for (let j=0; j<3; j++) {
        const a=i+j, b=i+(j+1)%3, c=i+(j+2)%3
        const x=p.getX(a), z=p.getZ(a), u=p.getX(c), v=p.getZ(c)
        if (x!==p.getX(b) || z!==p.getZ(b) || Math.hypot(u-x,v-z)<4) continue
        const ya=p.getY(a), yb=p.getY(b), yc=p.getY(c)
        if (Math.abs(ya-yb)<4 || Math.min(ya,yb)>.4) continue
        // Both triangles must have the same winding and opposite vertical edges.
        const rising=yb>ya, bottom=Math.min(ya,yb), top=Math.max(ya,yb)
        const high=yc>bottom+3
        if (!high && yc>.4) continue
        const key=high ? [x,bottom,z,u,yc,v].join() : [u,yc,v,x,top,z].join()
        const other=halves.get(key)
        if (!other) halves.set(key,{rising,high,top,bottom})
        else if (other.rising!==rising && other.high!==high) {
          halves.delete(key)
          const lo=Math.max(bottom,other.bottom), hi=Math.min(top,other.top)
          const A=new T.Vector3(x,lo,z), B=new T.Vector3(u,lo,v)
          if (!rising) { const swap=A.clone(); A.copy(B); B.copy(swap) }
          const C=B.clone(), D=A.clone()
          C.y=D.y=hi
          const points=[A,B,C,D], center=A.clone().lerp(C,.5)
          walls.push({mesh,points,center,area:A.distanceTo(B)*(hi-lo),
            sphere:new T.Sphere(center,A.distanceTo(center)),
            // A -> D -> C is the winding of the front face.
            front:new T.Plane().setFromCoplanarPoints(A,D,C), score:0})
        }
        break
      }
    }
  }
  return walls
}

// All five inward planes must contain the *entire* target, with a bias
// towards drawing. A rejected candidate can only cost extra GPU work.
export function wallVolume(T) {
  const planes=Array.from({length:5},()=>new T.Plane())
  return {
    project(wall,eye) {
      const corners=wall.points
      for(let j=0;j<4;j++) {
        const p=planes[j].setFromCoplanarPoints(eye,corners[j],corners[(j+1)%4])
        if(p.distanceToPoint(wall.center)<0)p.negate()
      }
      planes[4].copy(wall.front).negate()
    },
    hides(c,half,r=0) {
      for(let j=0;j<5;j++){
        const p=planes[j], n=p.normal
        const margin=half ? Math.abs(n.x)*half.x+Math.abs(n.y)*half.y+Math.abs(n.z)*half.z : r
        if(!(p.distanceToPoint(c)>margin+.06))return false
      }
      return true
    }
  }
}

export function createVisibility(T,game) {
  const world=game.world, walls=wallPanels(T,world.cells)
  const frustum=new T.Frustum(), vp=new T.Matrix4(), identity=new T.Matrix4()
  const eye=new T.Vector3(), candidate=[], point=new T.Sphere()
  const volumes=Array.from({length:game.mobile?12:24},()=>wallVolume(T))
  const stats={panels:walls.length,active:0,occluded:0,offscreen:0}
  let active=false
  function begin(position) {
    stats.active=stats.occluded=stats.offscreen=0
    const camera=game.cam.camera
    eye.copy(position)
    active=world.group.visible && game.inside<0 && !world.roomGroups.size &&
      game.mode!=='title' && !game.renderer.xr.isPresenting && !game.retro?.on &&
      !game.cabTrip && !game.foxKick && !game.grandeKick &&
      camera.isPerspectiveCamera && !camera.userData.bermudaReflection
    if(!active)return
    // The source vertices are in street coordinates. If a venue has moved
    // this group, retain its original distance pass until it is back outside.
    world.group.updateWorldMatrix(true,false)
    if(!world.group.matrixWorld.equals(identity)){active=false;return}
    camera.updateWorldMatrix(true,false)
    eye.setFromMatrixPosition(camera.matrixWorld)
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(vp,camera.coordinateSystem)
    // Conservative frustum rejection still works when the street material
    // is clipped or translucent. It must not hide things behind a cut wall.
    const mat=world.material
    if(!mat.visible || !mat.depthWrite || mat.transparent || mat.alphaTest ||
       mat.wireframe || mat.side===T.BackSide || mat.clippingPlanes?.length ||
       game.renderer.clippingPlanes?.length || game.scene?.overrideMaterial ||
       !camera.layers.isEnabled(0))return
    // Include the furthest near-plane corner, even in ultra-wide landscape.
    const p=camera.projectionMatrix.elements
    const near=camera.near*Math.hypot(1,(1+Math.abs(p[8]))/p[0],(1+Math.abs(p[9]))/p[5])
    candidate.length=0
    for (const wall of walls) {
      if(!wall.mesh.visible)continue
      const d2=eye.distanceToSquared(wall.center)
      if(d2>90**2 || !frustum.intersectsSphere(wall.sphere))continue
      const facing=wall.front.distanceToPoint(eye)
      if(facing<=near+.25)continue
      wall.score=wall.area*facing/(d2*Math.sqrt(d2))
      candidate.push(wall)
    }
    candidate.sort((a,b)=>b.score-a.score)
    stats.active=Math.min(candidate.length,volumes.length)
    for(let i=0;i<stats.active;i++)volumes[i].project(candidate[i],eye)
  }
  function hiddenSphere(x,y,z,r) {
    if(!active)return false
    point.center.set(x,y,z);point.radius=r
    if(!frustum.intersectsSphere(point))return true
    for(let i=0;i<stats.active;i++)if(volumes[i].hides(point.center,null,r))return true
    return false
  }
  function visible(cell) {
    if(!active)return true
    if(!frustum.intersectsBox(cell.box)){stats.offscreen++;return false}
    for(let i=0;i<stats.active;i++)if(volumes[i].hides(cell.center,cell.half)){
      stats.occluded++
      return false
    }
    return true
  }
  return {begin,visible,hiddenSphere,stats,eye,get active(){return active}}
}

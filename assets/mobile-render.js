// Only the depth pass can use welded seams. Reuse actual skinned vertices,
// including the original weights, to keep shadows attached during motion.
// One cell is about one shadow texel at street scale. The full model remains
// in use for every colour pass, interaction, pose query and collision.
function shadowIndex(T,geometry){
  const pos=geometry.attributes.position, faces=geometry.index?.array
  if(!faces || !pos || faces.length<15000 || geometry.groups.length ||
     geometry.drawRange.start || geometry.drawRange.count<faces.length ||
     geometry.morphAttributes.position?.length)return null
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  const {min,max}=geometry.boundingBox
  const extent=Math.max(max.x-min.x,max.y-min.y,max.z-min.z)
  if(!(extent>0))return null
  const scale=43/extent, lookup=new Int32Array(44*44*44)
  const remap=new Uint32Array(pos.count)
  for(let i=0;i<pos.count;i++){
    const x=Math.floor((pos.getX(i)-min.x)*scale)
    const y=Math.floor((pos.getY(i)-min.y)*scale)
    const z=Math.floor((pos.getZ(i)-min.z)*scale)
    const key=x+44*(y+44*z)
    if(!lookup[key])lookup[key]=i+1
    remap[i]=lookup[key]-1
  }
  const compact=new faces.constructor(faces.length)
  let n=0
  for(let i=0;i<faces.length;i+=3){
    const a=remap[faces[i]],b=remap[faces[i+1]],c=remap[faces[i+2]]
    if(a===b||b===c||c===a)continue
    compact[n++]=a;compact[n++]=b;compact[n++]=c
  }
  if(!n || n>=faces.length*.75)return null
  return new T.BufferAttribute(compact.slice(0,n),1)
}

// The city submits all lights and pedestrian signals as two meshes. Retain
// those two draws, but only submit triangles in cells visible to the camera.
// The colour buffer is refreshed whenever a light changes phase.
function signalCells(T,signals,visibility,stats){
  const lamps=signals?.lenses
  const solid=signals?.group.children.find(o=>o.isMesh&&!o.isInstancedMesh)
  const source=solid?.geometry,faces=source?.index?.array
  if(!faces||!lamps?.instanceColor||source.groups.length||!visibility)return
  const cells=new Map(), p=source.attributes.position, v=new T.Vector3(), transform=new T.Matrix4()
  function bucket(x,z){
    const id=Math.floor(x/12)*8192+Math.floor(z/12)
    let cell=cells.get(id)
    if(!cell){
      cell={indices:[],lamps:[],box:new T.Box3(),visible:null}
      cells.set(id,cell)
    }
    return cell
  }
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2]
    const cell=bucket(p.getX(a),p.getZ(a))
    cell.indices.push(a,b,c)
    for(let k=i;k<i+3;k++)cell.box.expandByPoint(v.fromBufferAttribute(p,faces[k]))
  }
  if(!lamps.geometry.boundingBox)lamps.geometry.computeBoundingBox()
  const box=new T.Box3()
  for(let i=0;i<lamps.count;i++){
    lamps.getMatrixAt(i,transform)
    v.setFromMatrixPosition(transform)
    const cell=bucket(v.x,v.z)
    cell.lamps.push(i)
    cell.box.union(box.copy(lamps.geometry.boundingBox).applyMatrix4(transform))
  }
  const groups=Array.from(cells.values())
  for(const cell of groups){
    cell.sphere=cell.box.expandByScalar(.04).getBoundingSphere(new T.Sphere())
    cell.indices=new faces.constructor(cell.indices)
  }
  const geo=new T.BufferGeometry()
  geo.attributes={...source.attributes}
  geo.boundingSphere=source.boundingSphere
  const indices=new T.BufferAttribute(new faces.constructor(faces.length),1).setUsage(T.DynamicDrawUsage)
  geo.setIndex(indices)
  // Keep the original buffers for signal simulation and all secondary views.
  const matrix=lamps.instanceMatrix,color=lamps.instanceColor,total=lamps.count
  const matrices=matrix.clone().setUsage(T.DynamicDrawUsage),colors=color.clone().setUsage(T.DynamicDrawUsage)
  const originalCulling=lamps.frustumCulled,identity=new T.Matrix4()
  let version=-1,used=0,active=false
  return {
    update(){
      stats.signalTrianglesSaved=0
      if(!visibility.active || !signals.group.visible || !solid.visible || !lamps.visible ||
         solid.castShadow || lamps.castShadow || solid.geometry!==source ||
         lamps.instanceMatrix!==matrix||lamps.instanceColor!==color||lamps.count!==total)return
      signals.group.updateWorldMatrix(true,false)
      if(!signals.group.matrixWorld.equals(identity))return
      let changed=false
      for(const cell of groups){
        const {center:c,radius:r}=cell.sphere
        const seen=!visibility.hiddenSphere(c.x,c.y,c.z,r)
        if(cell.visible!==seen){cell.visible=seen;changed=true}
      }
      if(changed||version!==color.version){
        used=0
        let n=0
        for(const cell of groups)if(cell.visible){
          if(changed){indices.array.set(cell.indices,n);n+=cell.indices.length}
          for(const j of cell.lamps){
            if(changed)matrices.copyAt(used,matrix,j)
            colors.copyAt(used++,color,j)
          }
        }
        version=color.version
        if(changed){
          geo.setDrawRange(0,n)
          indices.needsUpdate=matrices.needsUpdate=true
        }
        colors.needsUpdate=true
      }
      active=true
      solid.geometry=geo
      lamps.instanceMatrix=matrices;lamps.instanceColor=colors
      lamps.count=used;lamps.frustumCulled=false
      stats.signalTrianglesSaved=(faces.length-geo.drawRange.count+
        (total-used)*lamps.geometry.index.count)/3
    },
    restore(){
      if(!active)return
      active=false
      solid.geometry=source
      lamps.instanceMatrix=matrix;lamps.instanceColor=color
      lamps.count=total;lamps.frustumCulled=originalCulling
    },
    dispose(){geo.dispose()}
  }
}

export function createMobileRender(T,g,visibility){
  const stats={signalTrianglesSaved:0,shadowTrianglesSaved:0,shadowModels:0,vehiclesHidden:0}
  if(!g.mobile)return {stats,update(){},restore(){},dispose(){}}
  const r=g.renderer, sun=g.sun?.light, shadow=sun?.shadow
  const signals=signalCells(T,g.signals,visibility,stats)
  // Mobile casts only the player and close characters. A 40 m square at
  // 512 px keeps the 60 m / 768 px texel scale without a large empty border.
  let previous
  if(shadow&&!shadow.map&&shadow.mapSize.x===768&&shadow.mapSize.y===768){
    const cam=shadow.camera
    if(cam.isOrthographicCamera&&cam.left===-30&&cam.right===30&&cam.top===30&&cam.bottom===-30){
      previous={left:cam.left,right:cam.right,top:cam.top,bottom:cam.bottom}
      Object.assign(cam,{left:-20,right:20,top:20,bottom:-20})
      shadow.mapSize.set(512,512)
      cam.updateProjectionMatrix()
    }
  }
  const indices=new WeakMap(),models=new WeakMap(),hidden=[]
  let draw,building
  function renderBuffer(camera,scene,geometry,mat,mesh,group){
    if(!mesh.isSkinnedMesh||group||!mat.isMeshDepthMaterial||camera!==shadow?.camera)
      return draw.call(this,camera,scene,geometry,mat,mesh,group)
    let compact=indices.get(geometry)
    // At most one new silhouette per frame when entering a crowded bar.
    if(compact===undefined&&!building){
      building=true
      compact=shadowIndex(T,geometry)
      indices.set(geometry,compact)
      if(compact)stats.shadowModels++
    }
    if(!compact)return draw.call(this,camera,scene,geometry,mat,mesh,group)
    const full=geometry.index
    stats.shadowTrianglesSaved+=(full.count-compact.count)/3
    try {
      geometry.index=compact
      return draw.call(this,camera,scene,geometry,mat,mesh,group)
    }finally{geometry.index=full}
  }
  // The original transit meshes have frustumCulled=false. Their geometry is
  // fixed below a moving root. Build conservative local bounds just once.
  const rootInv=new T.Matrix4(),local=new T.Matrix4(),part=new T.Box3(),sphere=new T.Sphere()
  function transit(){
    if(!visibility?.active||!g.transit?.group.visible)return
    for(const obj of g.transit.models){
      if(!obj?.visible)continue
      obj.updateWorldMatrix(true,false)
      let bounds=models.get(obj)
      if(!bounds){
        const box=new T.Box3()
        obj.updateWorldMatrix(false,true)
        rootInv.copy(obj.matrixWorld).invert()
        obj.traverse(o=>{
          if(!o.isMesh)return
          if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
          local.multiplyMatrices(rootInv,o.matrixWorld)
          box.union(part.copy(o.geometry.boundingBox).applyMatrix4(local))
        })
        bounds=box.expandByScalar(.1).getBoundingSphere(new T.Sphere())
        models.set(obj,bounds)
      }
      sphere.copy(bounds).applyMatrix4(obj.matrixWorld)
      const c=sphere.center
      if(visibility.hiddenSphere(c.x,c.y,c.z,sphere.radius)){
        hidden.push(obj)
        obj.visible=false
        stats.vehiclesHidden++
      }
    }
  }
  function update(camera){
    if(draw||camera!==g.cam?.camera||camera.userData.bermudaReflection||r.xr.isPresenting)return
    stats.shadowTrianglesSaved=stats.vehiclesHidden=0
    building=false
    draw=r.renderBufferDirect
    if(shadow&&r.shadowMap.enabled&&(shadow.autoUpdate||shadow.needsUpdate))r.renderBufferDirect=renderBuffer
    signals?.update()
    transit()
  }
  function restore(){
    if(!draw)return
    if(r.renderBufferDirect===renderBuffer)r.renderBufferDirect=draw
    draw=null
    signals?.restore()
    for(const obj of hidden)obj.visible=true
    hidden.length=0
  }
  return {stats,update,restore,dispose(){
    restore()
    signals?.dispose()
    if(previous){
      Object.assign(shadow.camera,previous)
      shadow.camera.updateProjectionMatrix()
      shadow.mapSize.set(768,768)
      shadow.map?.dispose()
      shadow.map=null
      shadow.needsUpdate=true
    }
  }}
}

// Merge the original city cells into one GPU batch. Keep full precision in
// world position and facade coordinates (also used by the rain and trim shaders).
// SNORM16 normals keep UV projection stable. Surface IDs are exact bytes.
const formats = {
  position: [Float32Array,3,1], normal: [Int16Array,3,32767],
  color: [Uint8Array,3,255], aHouse: [Float32Array,4,1],
  aWin: [Uint8Array,1,1], aGround: [Uint8Array,1,1]
}

export function packCity(T, sources) {
  const size=sources.reduce((sum,m)=>sum+m.geometry.attributes.position.count,0)
  const geometry=new T.BufferGeometry()
  let rawBytes=0, packedBytes=0
  for(const [name,[Type,n,scale]] of Object.entries(formats)){
    const data=new Type(size*n)
    let offset=0
    for(const mesh of sources){
      const src=mesh.geometry.getAttribute(name)
      const input=src.array
      rawBytes+=input.byteLength
      // Reinitializing graphics after dispose() reuses packed source views.
      // Copy their exact normalized values instead of quantizing them twice.
      if(scale===1 || (src.normalized && input instanceof Type))data.set(input,offset)
      else for(let j=0;j<input.length;j++)
        data[offset+j]=Math.round(Math.max(Type===Int16Array?-1:0,Math.min(1,input[j]))*scale)
      // Preserve the per-cell views used by the editor and old distance pass,
      // without keeping a second, uncompressed copy in JS memory.
      mesh.geometry.setAttribute(name,new T.BufferAttribute(data.subarray(offset,offset+input.length),n,scale!==1))
      offset+=input.length
    }
    packedBytes+=data.byteLength
    geometry.setAttribute(name,new T.BufferAttribute(data,n,scale!==1))
  }
  return {geometry,rawBytes,packedBytes,size}
}

// Triangles never get cut across cell boundaries. Use the actual bounds, not
// the bucket boundaries, to avoid losing long walls or large pavement faces.
function partition(T,sources,world,geo) {
  const {position:p,aWin:wall}=geo.attributes, cells=[]
  let start=0
  const pt=new T.Vector3()
  for(const mesh of sources){
    const buckets=new Map(), end=start+mesh.geometry.attributes.position.count
    for(let i=start;i<end;i+=3){
      const x=Math.floor((p.getX(i)+p.getX(i+1)+p.getX(i+2))/54)
      const z=Math.floor((p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/54)
      const id=(x*4096+z)*2+wall.getX(i)
      let cell=buckets.get(id)
      if(!cell){
        cell={box:new T.Box3(),mesh,indices:[],state:0,relief:mesh===world.relief}
        buckets.set(id,cell)
        cells.push(cell)
      }
      cell.indices.push(i,i+1,i+2)
      for(let j=0;j<3;j++)cell.box.expandByPoint(pt.fromBufferAttribute(p,i+j))
    }
    start=end
  }
  for(const c of cells){
    // Float32 projection and screen-edge rasterization may differ slightly
    // from the CPU's double-precision plane tests.
    c.box.expandByScalar(.025)
    c.center=c.box.getCenter(new T.Vector3())
    c.half=c.box.getSize(new T.Vector3()).multiplyScalar(.5)
    c.indices=new Uint32Array(c.indices)
  }
  return cells
}

export function createBatch(T,game,visibility) {
  const world=game.world, sources=world.cells.map(c=>c.mesh)
  if(world.relief)sources.push(world.relief)
  const {geometry,size,rawBytes,packedBytes}=packCity(T,sources)
  const cells=partition(T,sources,world,geometry)
  // Two independent ranges. Turning away from a building must not remove
  // its shadow. The shadow range only changes when the light volume moves.
  const index=new T.BufferAttribute(new Uint32Array(size*(game.mobile?1:2)),1)
  index.setUsage(T.DynamicDrawUsage)
  geometry.setIndex(index)
  const mesh=new T.Mesh(geometry,world.material)
  mesh.name='Prall City · streets'
  mesh.frustumCulled=false
  mesh.castShadow=!game.mobile
  mesh.receiveShadow=true
  for(const src of sources)world.group.remove(src)
  world.group.add(mesh)
  const stats={cells:cells.length,rawBytes,packedBytes,indexBytes:index.array.byteLength,
    visible:0,triangles:0,shadowTriangles:0,uploads:0}
  const sun=game.sun.light, shadow=new T.Frustum(), matrix=new T.Matrix4()
  const lightPosition=new T.Vector3(), target=new T.Vector3()
  let count=0,shadowCount=0,pending=0
  // The game can switch to a different scene before the renderer consumes
  // the ranges. Keep both dirty bits until Three confirms the GPU upload.
  index.onUpload(()=>{pending=0;index.clearUpdateRanges()})
  mesh.onBeforeShadow=()=>geometry.setDrawRange(size,shadowCount)
  mesh.onAfterShadow=mesh.onBeforeRender=()=>geometry.setDrawRange(0,count)
  function fill(flag,offset) {
    let n=0
    for(const c of cells)if(c.state&flag){
      index.array.set(c.indices,offset+n)
      n+=c.indices.length
    }
    return n
  }
  function update(position){
    const unchanged=visibility.begin(position)
    if(game.mobile && unchanged===true)return
    if(!world.group.visible)return
    const shadows=!game.mobile && mesh.castShadow && game.renderer.shadowMap.enabled && sun.castShadow && sun.visible
    if(shadows){
      const cam=sun.shadow.camera
      sun.getWorldPosition(lightPosition)
      sun.target.getWorldPosition(target)
      matrix.identity().lookAt(lightPosition,target,cam.up).setPosition(lightPosition)
      world.group.updateWorldMatrix(true,false)
      matrix.invert().multiply(world.group.matrixWorld)
      matrix.premultiply(cam.projectionMatrix)
      shadow.setFromProjectionMatrix(matrix,cam.coordinateSystem)
    }
    let changed=0,seen=0
    for(const c of cells) {
      let state=0
      if(c.mesh.visible) {
        if(visibility.visible(c)){state=1;seen++}
        if(shadows&&!c.relief&&shadow.intersectsBox(c.box))state|=2
      }
      changed|=c.state^state
      c.state=state
    }
    if(changed){
      index.clearUpdateRanges()
      if(changed&1)count=fill(1,0)
      if(changed&2)shadowCount=fill(2,size)
      pending|=changed&3
      if((pending&1)&&count)index.addUpdateRange(0,count)
      if((pending&2)&&shadowCount)index.addUpdateRange(size,shadowCount)
      geometry.setDrawRange(0,count)
      if(index.updateRanges.length){index.needsUpdate=true;stats.uploads++}
      stats.visible=seen
      stats.triangles=count/3
      stats.shadowTriangles=shadowCount/3
    }
    mesh.visible=!!(count||shadowCount)
  }
  return {update,stats,dispose(){
    mesh.removeFromParent()
    geometry.dispose()
    for(const src of sources)world.group.add(src)
  }}
}

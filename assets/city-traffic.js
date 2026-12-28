// The regular parked cars share one model. Rotate instances inside a single
// orthographic render to bake a 4 × 4 direction sheet. Alpha encodes coverage
// and paint, so the same 512 × 192 texture works for every body colour.
const grid = 4, views = grid * grid, turn = 2 * Math.PI
const width = 5.6, height = 2.1, mid = .78

function bake(T, cars, renderer, atlas) {
  const scene = new T.Scene(), camera = new T.OrthographicCamera(
    -width*2, width*2, height*2, -height*2, .1, 20)
  camera.position.z = 8
  const sun = new T.DirectionalLight(0xfff4e3, 1.65)
  sun.position.set(-4, 7, 3)
  scene.add(sun, new T.HemisphereLight(0xe8f5ff, 0x9e958a, 2.1))
  const pose = new T.Matrix4(), pitch = new T.Matrix4().makeRotationX(.04)
  for (const part of cars.parts) {
    const source = part.material
    // Treat glass as a tinted opaque surface at this screen size.
    const material = new T.MeshLambertMaterial({
      color: source.transparent ? 0x484441 : source.color,
      map: source.map, vertexColors: source.vertexColors, side: source.side,
      transparent: true, blending: T.NoBlending,
      opacity: cars.paint.includes(part) ? .55 : 1, toneMapped: false
    })
    material.forceSinglePass = true
    const model = new T.InstancedMesh(part.geometry, material, views)
    for (let i=0; i<views; i++) {
      pose.makeRotationY(-turn*i/views).premultiply(pitch)
      pose.setPosition((i%grid-1.5)*width, ((i>>2)-1.5)*height-mid, 0)
      model.setMatrixAt(i, pose)
    }
    scene.add(model)
  }
  const old = renderer.getRenderTarget(), face = renderer.getActiveCubeFace()
  const level = renderer.getActiveMipmapLevel(), clear = renderer.getClearColor(new T.Color())
  const alpha = renderer.getClearAlpha(), xr = renderer.xr.enabled
  const shadow = renderer.shadowMap, enabled = shadow.enabled
  try {
    renderer.xr.enabled = shadow.enabled = false
    renderer.setRenderTarget(atlas)
    renderer.setClearColor(0, 0)
    renderer.state.buffers.depth.setMask(true)
    if (!renderer.autoClear || !renderer.autoClearColor || !renderer.autoClearDepth) renderer.clear()
    renderer.render(scene, camera)
  } finally {
    renderer.setRenderTarget(old, face, level)
    renderer.setClearColor(clear, alpha)
    renderer.xr.enabled = xr
    shadow.enabled = enabled
    for (const part of scene.children) if (part.isInstancedMesh) {
      part.dispose()
      part.material.dispose()
    }
  }
}

export function createTraffic(T, game, visibility) {
  const {cars, renderer} = game
  const stats = {models:0, billboards:0, culled:0, views:0}
  if (!cars?.parts.length || !cars.list.length) return {stats, dispose(){}}
  const capacity = cars.list.length, far = new Uint8Array(capacity)
  const atlas = new T.WebGLRenderTarget(512, 192, {generateMipmaps:false})
  atlas.texture.name = 'Prall City parked car views'
  const geometry = new T.BufferGeometry(), indices = []
  function attribute(name, size) {
    const a = new T.BufferAttribute(new Float32Array(capacity*4*size), size)
    a.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name, a)
    return a
  }
  const pos = attribute('position',3), uv = attribute('uv',2), tint = attribute('color',3)
  for (let i=0; i<capacity*4; i+=4) indices.push(i,i+1,i+2,i,i+2,i+3)
  geometry.setIndex(indices)
  const material = new T.MeshBasicMaterial({map:atlas.texture, alphaTest:.29, vertexColors:true})
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
      'diffuseColor.rgb *= mix(vColor.rgb, vec3(1.), smoothstep(.56, .96, diffuseColor.a));')
  }
  const batch = new T.Mesh(geometry,material)
  batch.name = 'Parked cars · distant'
  batch.frustumCulled = batch.visible = batch.castShadow = false
  cars.group.add(batch)
  function rebake() {
    stats.views = 0
    try {
      bake(T, cars, renderer, atlas)
      stats.views = views
    } catch (error) {
      console.warn('Using full car meshes', error)
    }
  }
  rebake()
  renderer.domElement.addEventListener('webglcontextrestored',rebake)

  // Keep the real mesh anywhere the car can cast into the moving sun map.
  const transform = new T.Matrix4(), frustum = new T.Frustum(), bounds = new T.Sphere()
  bounds.radius = 2.85
  function select(order, limit, eye) {
    stats.models = limit
    stats.billboards = stats.culled = 0
    batch.visible = false
    if (!stats.views || !limit || !visibility.active || game.cabTrip || game.foxKick || game.grandeKick || game.inside>=0 || game.mode==='title' ||
        game.opts.level!=='world' || !cars.group.visible || game.retro.on) return limit
    const sun = game.sun.light
    const shadows = renderer.shadowMap.enabled && sun.castShadow && sun.visible
    if (shadows) {
      const cam = sun.shadow.camera
      transform.identity().lookAt(sun.position,sun.target.position,cam.up).setPosition(sun.position)
      frustum.setFromProjectionMatrix(transform.invert().premultiply(cam.projectionMatrix),cam.coordinateSystem)
    }
    const mobile = game.mobile || game.graphics?.stats.profile==='mobile'
    const threshold = mobile ? 43 : 62
    let models = 0, count = 0
    for (let j=0; j<limit; j++) {
      const id = order[j], car = cars.list[id]
      const dx = eye.x-car.x, dz = eye.z-car.z, d2 = dx*dx+dz*dz
      const cutoff = threshold-(far[id]?5:0)
      bounds.center.set(car.x,car.y+mid,car.z)
      if (car.obj || car.wreck>=0 || id===cars.driving || id===game.ride.car ||
          car.speed!==0 || game.duel.inCar(id) || d2<cutoff*cutoff ||
          (shadows && frustum.intersectsSphere(bounds))) {
        far[id] = 0
        order[models++] = id
        continue
      }
      car.slot = -1
      if (visibility?.hiddenSphere(car.x,car.y+mid,car.z,bounds.radius)) {
        stats.culled++
        continue
      }
      // A street-level silhouette is unsuitable for an overhead camera.
      const distance = Math.sqrt(d2)
      if (Math.abs(eye.y-car.y-mid)>distance*.14) {
        far[id] = 0
        order[models++] = id
        continue
      }
      far[id] = 1
      const view = Math.round((Math.atan2(dx,dz)-car.facing)*views/turn) & (views-1)
      const u = (view%grid)/grid, v = (view>>2)/grid, step = 1/grid
      const x = width*.5*dz/distance, z = -width*.5*dx/distance
      const y = car.y+mid-height*.5, i = count++*4
      pos.setXYZ(i,car.x-x,y,car.z-z)
      pos.setXYZ(i+1,car.x+x,y,car.z+z)
      pos.setXYZ(i+2,car.x+x,y+height,car.z+z)
      pos.setXYZ(i+3,car.x-x,y+height,car.z-z)
      uv.setXY(i,u,v)
      uv.setXY(i+1,u+step,v)
      uv.setXY(i+2,u+step,v+step)
      uv.setXY(i+3,u,v+step)
      for (let k=i; k<i+4; k++) tint.setXYZ(k,car.color.r,car.color.g,car.color.b)
    }
    if (count) {
      material.color.setScalar(Math.min(1, .2 + sun.intensity*.33))
      batch.visible = true
      geometry.setDrawRange(0,count*6)
      pos.needsUpdate = uv.needsUpdate = tint.needsUpdate = true
    }
    stats.billboards = count
    stats.models = models
    return models
  }
  const controller = {stats,select,dispose(){
    renderer.domElement.removeEventListener('webglcontextrestored',rebake)
    if (cars.traffic===controller) delete cars.traffic
    batch.removeFromParent()
    geometry.dispose()
    material.dispose()
    atlas.dispose()
  }}
  cars.traffic = controller
  return controller
}

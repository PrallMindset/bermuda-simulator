// The vending machine is one box, but Three submits one draw for each of
// its six faces. Group faces sharing the exact same opaque material. Keep
// UVs, winding, normals and the original face/material IDs for raycasts.
function batchFaces(geo, materials) {
  if (!geo.index || !Array.isArray(materials) || !geo.groups.length) return geo
  const batches = new Map()
  for (const group of geo.groups) {
    const mat = materials[group.materialIndex]
    if (!mat || mat.transparent) return geo
    if (!batches.has(mat)) batches.set(mat, [])
    batches.get(mat).push(group)
  }
  if (batches.size === geo.groups.length) return geo
  const result = geo.clone()
  result.clearGroups()
  let offset = 0
  for (const groups of batches.values()) {
    const first = offset
    for (const {start, count} of groups) {
      result.index.array.set(geo.index.array.subarray(start, start + count), offset)
      offset += count
    }
    result.addGroup(first, offset - first, groups[0].materialIndex)
  }
  return result
}

// Each stop frame has over 15k triangles. The stock city has a single
// bounding sphere for *all* six shelters. Compact only the static solids
// of these batches. Poster swaps, interactive objects and collision stay
// on the original scene graph. Nothing is reallocated as the player moves.
export function createStreetProps(T, g, visibility) {
  const items = [], view = new T.Frustum(), shadow = new T.Frustum()
  const matrix = new T.Matrix4(), bounds = new T.Sphere()
  const stops = g.busStops?.group, registered = new WeakSet()
  const stats = {batches:0, instances:0, submitted:0, skippedTriangles:0, mergedGroups:0}

  function register(src) {
    if (!src?.isInstancedMesh || registered.has(src) || src.instanceColor || !src.count ||
        (src.name !== 'cigMachine' && src.name !== 'stop:model') ||
        src.material?.name === 'Display' || src.material?.transparent) return
    registered.add(src)
    const geo = batchFaces(src.geometry, src.material)
    if (!geo.boundingSphere) geo.computeBoundingSphere()
    const mesh = new T.InstancedMesh(geo, src.material, src.count)
    mesh.name = 'Prall City · ' + src.name
    mesh.matrixAutoUpdate = mesh.frustumCulled = mesh.visible = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const slots = []
    for (let i=0; i<src.count; ++i) {
      const transform = new T.Matrix4()
      src.getMatrixAt(i, transform)
      slots.push({transform, sphere:geo.boundingSphere.clone().applyMatrix4(transform), draw:false})
    }
    const triangles = (geo.index?.count ?? geo.attributes.position.count)/3
    items.push({src, mesh, slots, triangles, version:src.instanceMatrix.version, active:false})
    stats.batches++
    stats.mergedGroups += src.geometry.groups.length - geo.groups.length
    stats.instances += slots.length
    src.parent.add(mesh)
  }
  // The ad loader replaces the two display panels inside childadded. Three
  // reuses its event object and nested dispatch can clear event.child. Wait
  // for the next draw to inspect the settled group and attach our batches.
  let pending = false
  const added = () => { pending = true }
  for (const group of [g.cigMachines?.group, stops]) {
    if (group) group.children.slice().forEach(register)
  }
  stops?.addEventListener('childadded', added)

  function update(camera) {
    stats.submitted = stats.skippedTriangles = 0
    if (pending) {
      stops.children.slice().forEach(register)
      pending = false
    }
    if (!items.length) return
    if (!visibility?.active) {
      camera.updateMatrixWorld()
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      view.setFromProjectionMatrix(matrix, camera.coordinateSystem)
    }
    const sun = g.sun?.light
    const shadows = g.renderer.shadowMap.enabled && sun?.visible && sun.castShadow
    if (shadows) {
      const cam = sun.shadow.camera
      matrix.identity().lookAt(sun.position, sun.target.position, cam.up).setPosition(sun.position)
      shadow.setFromProjectionMatrix(matrix.invert().premultiply(cam.projectionMatrix), cam.coordinateSystem)
    }
    for (const item of items) {
      const {src, mesh, slots} = item
      if (!src.visible || !src.parent?.visible || src.parent !== mesh.parent ||
          src.instanceMatrix.version !== item.version || src.count !== slots.length) continue
      src.updateWorldMatrix(true, false)
      let n = 0, changed = false
      for (const slot of slots) {
        bounds.copy(slot.sphere).applyMatrix4(src.matrixWorld)
        const {x,y,z} = bounds.center
        const draw = (shadows && src.castShadow && shadow.intersectsSphere(bounds)) ||
          (visibility?.active ? !visibility.hiddenSphere(x,y,z,bounds.radius) : view.intersectsSphere(bounds))
        if (draw !== slot.draw) changed = true
        slot.draw = draw
        if (draw) ++n
      }
      if (changed && n) {
        let i = 0
        for (const slot of slots) if (slot.draw) mesh.setMatrixAt(i++, slot.transform)
        mesh.instanceMatrix.needsUpdate = true
      }
      mesh.matrix.copy(src.matrix)
      mesh.matrixWorldNeedsUpdate = true
      mesh.castShadow = src.castShadow
      mesh.receiveShadow = src.receiveShadow
      mesh.layers.mask = src.layers.mask
      mesh.renderOrder = src.renderOrder
      mesh.count = n
      mesh.visible = n > 0
      src.visible = false
      item.active = true
      stats.submitted += n
      stats.skippedTriangles += (slots.length - n) * item.triangles
    }
  }
  function restore() {
    for (const item of items) if (item.active) {
      item.mesh.visible = false
      item.src.visible = true
      item.active = false
    }
  }
  return {update, restore, stats, dispose() {
    restore()
    stops?.removeEventListener('childadded', added)
    for (const {src, mesh} of items) {
      mesh.removeFromParent()
      mesh.dispose()
      if (mesh.geometry !== src.geometry) mesh.geometry.dispose()
    }
    items.length = 0
  }}
}

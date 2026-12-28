// Only pedestrians on their normal pavement walk can share pose ticks.
// Route following, ground queries, hit tests and root travel still run each
// frame. Combat, talking, nearby characters and the players never use this.
function paceWalkers(g, stats) {
  const reset = []
  for (const person of g.pedestrians?.list ?? []) {
    const actor = person.avatar, original = actor.update
    let pending = 0, last = -Infinity
    function pose(src, alpha, dt) {
      const {x,y,z} = src.pos, player = g.player.pos
      const d2 = (x-player.x)**2 + (z-player.z)**2
      const stride = d2 > 48**2 ? 1/12 : 1/20
      const walking = g.mode === 'playing' && g.inside < 0 && !g.cabTrip &&
        d2 > 22**2 && src.state === 'walk' && alpha === 1 && dt > 0 &&
        this.baseName === 'walk' && !this.knock?.active && !this.oneShot &&
        !this.gone && !this.down && !this.sitting && !this.drinkT && !this.smokeLeft
      // On a teleport or return to the street, sample the actual pose first.
      const continuous = Math.abs(g.clock-last-dt) < .002 &&
        Math.abs(x-src.prev.x)+Math.abs(z-src.prev.z) < .6
      last = g.clock
      if (!continuous) pending = 0
      if (continuous && walking && pending + dt < stride - .0001) {
        this.root.position.set(x, this.root.position.y + y-src.prev.y, z)
        pending += dt
        stats.deferredPoses++
        return
      }
      const seconds = dt + pending
      pending = 0
      return original.call(this, src, alpha, seconds)
    }
    actor.update = pose
    reset.push(() => { if (actor.update === pose) actor.update = original })
  }
  return () => { for (const restore of reset) restore() }
}

export function createMobileActors(T, g, visibility) {
  const stats = {actors:0, culled:0, inactive:0, shadowOnly:0, deferredPoses:0}
  const unpace = paceWalkers(g, stats)
  const view = new T.Frustum(), matrix = new T.Matrix4(), body = new T.Sphere()
  const skipped = [], shadows = [], cache = new WeakMap()
  let casters = false
  function idle() {}

  // Three updates invisible subtrees before testing visibility. Suppress only
  // this draw's recursive matrix walk. Explicit world position lookups still
  // work, and the next visible draw will evaluate the full current pose.
  function skip(node, hide) {
    if (node.updateMatrixWorld === idle) return
    skipped.push(node, node.updateMatrixWorld, hide)
    node.updateMatrixWorld = idle
    if (hide) node.visible = false
    else stats.inactive++
  }

  // The main and light cameras visit the same skinned meshes. Supply a
  // conservative animated bound during a shadow refresh so off-screen
  // casters remain present in the light view without posing every vertex
  // on the CPU to calculate a new sphere.
  function keepShadow(mesh) {
    if (!mesh.isMesh || !mesh.castShadow) return
    casters = true
    if (!mesh.isSkinnedMesh || mesh.frustumCulled) return
    let bounds = cache.get(mesh)
    if (!bounds) cache.set(mesh, bounds = new T.Sphere())
    mesh.updateWorldMatrix(true, false)
    if (!mesh.matrixWorld.determinant()) return
    bounds.copy(body).applyMatrix4(matrix.copy(mesh.matrixWorld).invert())
    shadows.push(mesh, mesh.boundingSphere)
    mesh.boundingSphere = bounds
    mesh.frustumCulled = true
  }

  function update(camera) {
    stats.actors = stats.culled = stats.inactive = stats.shadowOnly = 0
    if (!g.npcTargets?.length || g.mode === 'title' || g.cabTrip || g.foxKick ||
        g.grandeKick || g.retro?.on || g.renderer.xr.isPresenting) return
    camera.updateWorldMatrix(true, false)
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,
      camera.matrixWorldInverse), camera.coordinateSystem)
    const sun = g.sun.light
    const refresh = g.renderer.shadowMap.enabled && sun.visible && sun.castShadow &&
      (sun.shadow.autoUpdate || sun.shadow.needsUpdate)
    for (const target of g.npcTargets) {
      const root = target.root
      // Driver and animal models have their own pivots and extents.
      if (!root?.parent || !root.children.length || root === g.avatar.root ||
          target.key.startsWith('taxi') || target.key.startsWith('cat:')) continue
      let parent = root.parent
      while (parent && parent !== g.scene && parent.visible) parent = parent.parent
      if (!parent) continue
      if (parent !== g.scene || !root.visible) {
        skip(root, false)
        continue
      }
      // Inactive retargeting rigs can be as large as the selected character.
      for (const child of root.children)
        if (!child.visible && child.children.length) skip(child, false)
      if (target.down) continue
      stats.actors++
      const p = root.getWorldPosition(body.center)
      p.y += 1
      body.radius = 2.25
      const offscreen = !view.intersectsSphere(body)
      if (!offscreen && !(visibility?.active && visibility.hiddenSphere(p.x,p.y,p.z,body.radius))) continue
      if (refresh) {
        casters = false
        root.traverseVisible(keepShadow)
        if (casters) {
          if (offscreen) stats.shadowOnly++
          continue
        }
      }
      skip(root, true)
      stats.culled++
    }
  }

  function restore() {
    while (shadows.length) {
      const original = shadows.pop(), mesh = shadows.pop()
      mesh.frustumCulled = false
      mesh.boundingSphere = original
    }
    while (skipped.length) {
      const hidden = skipped.pop(), update = skipped.pop(), node = skipped.pop()
      node.updateMatrixWorld = update
      if (hidden) node.visible = true
    }
  }
  return {update, restore, stats, dispose() { restore(); unpace() }}
}

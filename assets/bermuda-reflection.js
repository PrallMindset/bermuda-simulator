// The onsen and all seven lanes are horizontal. Only one venue can be active.
// Share a single linear render target; use the existing surface shaders so that
// the pool remains translucent and pins still have contact shadows on the wood.
export function createReflection(T, game, profile) {
  const high = profile === 'high'
  const stats = { water: 0, lanes: 0, passes: 0, size: 0 }
  if (profile === 'mobile') return { stats, update(){}, dispose(){} }

  const mirror = new T.PerspectiveCamera()
  mirror.userData.bermudaReflection = true
  const forward = new T.Vector3(), plane = new T.Plane(), up = new T.Vector3(0, 1, 0)
  const clip = new T.Vector4(), farCorner = new T.Vector4()
  const transform = new T.Matrix4()
  const uniforms = {
    lakeProjection: { value: transform }, lakeTexture: { value: null },
    lakeTime: { value: 0 }, lakeReady: { value: 0 }
  }
  let texture, active, busy = false, rendered = false, age = Infinity
  const restore = []

  function project(camera, height) {
    mirror.position.setFromMatrixPosition(camera.matrixWorld)
    if (mirror.position.y < height + .035) return false
    mirror.position.y = 2 * height - mirror.position.y
    forward.setFromMatrixColumn(camera.matrixWorld, 2).negate().reflect(up)
    mirror.up.setFromMatrixColumn(camera.matrixWorld, 1).reflect(up)
    mirror.lookAt(forward.add(mirror.position))
    mirror.layers.mask = camera.layers.mask
    mirror.near = camera.near
    mirror.far = camera.far
    mirror.updateMatrixWorld()
    const projection = mirror.projectionMatrix.copy(camera.projectionMatrix)
    // Lengyel's oblique near plane. Keep only the half-space above the
    // reflector, even for the low tracking camera following a bowling ball.
    plane.set(up, -height - .006).applyMatrix4(mirror.matrixWorldInverse)
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    farCorner.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(camera.projectionMatrixInverse)
    const extent = clip.dot(farCorner)
    if (extent <= .0001) return false
    clip.multiplyScalar(2 / extent)
    const p = projection.elements
    p[2] = clip.x - p[3]
    p[6] = clip.y - p[7]
    p[10] = clip.z - p[11]
    p[14] = clip.w - p[15]
    mirror.projectionMatrixInverse.copy(projection).invert()
    transform.multiplyMatrices(projection, mirror.matrixWorldInverse)
    return true
  }

  function capture(renderer, scene, camera, group, surface) {
    if (busy || rendered || scene !== game.scene || !camera.isPerspectiveCamera) return
    rendered = true
    if (active === group && age < 1 / (high ? 30 : 15)) return
    const m = surface.matrixWorld.elements
    // The bath surface is the top of a shallow unit box, lanes are planes.
    const height = m[13] + (group.water ? .5 * m[5] : 0)
    uniforms.lakeReady.value = 0
    if (!project(camera, height)) return
    if (!texture) {
      const n = stats.size = high ? 512 : 256
      texture = new T.WebGLRenderTarget(n, n)
      texture.texture.name = 'Bermuda planar reflection'
      uniforms.lakeTexture.value = texture.texture
    }
    const target = renderer.getRenderTarget()
    const face = renderer.getActiveCubeFace(), level = renderer.getActiveMipmapLevel()
    const shadow = renderer.shadowMap, auto = shadow.autoUpdate, needed = shadow.needsUpdate
    const xr = renderer.xr.enabled, reset = renderer.info.autoReset
    busy = true
    try {
      for (let i = 0; i < group.surfaces.length; i++) {
        group.visible[i] = group.surfaces[i].visible
        group.surfaces[i].visible = false
      }
      renderer.xr.enabled = shadow.autoUpdate = shadow.needsUpdate = renderer.info.autoReset = false
      renderer.setRenderTarget(texture)
      renderer.state.buffers.depth.setMask(true)
      if (!renderer.autoClear) renderer.clear()
      renderer.render(scene, mirror)
      active = group
      age = 0
      stats.passes++
      uniforms.lakeReady.value = 1
    } finally {
      busy = false
      for (let i = 0; i < group.surfaces.length; i++) group.surfaces[i].visible = group.visible[i]
      shadow.autoUpdate = auto
      shadow.needsUpdate = needed
      renderer.xr.enabled = xr
      renderer.info.autoReset = reset
      renderer.setRenderTarget(target, face, level)
      if (camera.viewport) renderer.state.viewport(camera.viewport)
    }
  }

  function attach(surfaces, water) {
    const group = { surfaces, water, visible: [] }
    for (const mesh of surfaces) {
      const material = mesh.material
      const before = mesh.onBeforeRender, compile = material.onBeforeCompile
      const key = material.customProgramCacheKey, base = key.call(material)
      mesh.onBeforeRender = function(renderer, scene, camera, geometry, mat, part) {
        capture(renderer, scene, camera, group, mesh)
        before.call(this, renderer, scene, camera, geometry, mat, part)
      }
      material.customProgramCacheKey = () => base + (water ? '/onsen' : '/lanes')
      material.onBeforeCompile = function(shader, renderer) {
        compile.call(this, shader, renderer)
        shader.uniforms = { ...shader.uniforms, ...uniforms }
        shader.vertexShader = `
          uniform mat4 lakeProjection;
          varying vec4 lakeClip;
          varying vec3 lakeWorld;
        ` + shader.vertexShader.replace(/void main\s*\(\s*\)\s*\{/, `
          void main() {
            lakeWorld = (modelMatrix * vec4(position, 1.)).xyz;
            lakeClip = lakeProjection * vec4(lakeWorld, 1.);
        `)
        const hook = water ? '#include <opaque_fragment>' : '#include <colorspace_fragment>'
        const color = water ? 'outgoingLight' : 'gl_FragColor.rgb'
        shader.fragmentShader = `
          varying vec4 lakeClip;
          varying vec3 lakeWorld;
          uniform sampler2D lakeTexture;
          uniform float lakeTime, lakeReady;
        ` + shader.fragmentShader.replace(hook, `
          if (lakeReady > .5 && lakeClip.w > .001) {
            vec2 coord = .5 + .5 * lakeClip.xy / lakeClip.w;
            float grazing = 1. - abs(normalize(cameraPosition - lakeWorld).y);
            ${water ? `
              vec2 phase = lakeWorld.xz * vec2(5.1, 11.2) + vec2(.8, -1.3) * lakeTime;
              coord += vec2(.0015, .003) * sin(phase + 1.5 * cos(phase.yx));
              float strength = .22 + .54 * pow(grazing, 3.);
            ` : `
              float strength = .06 + .15 * pow(grazing, 3.);
            `}
            vec2 border = min(coord, 1. - coord);
            strength *= smoothstep(0., .028, min(border.x, border.y));
            ${color} = mix(${color}, texture2D(lakeTexture, coord).rgb, strength);
          }
          ${hook}
        `)
      }
      material.needsUpdate = true
      restore.push(() => {
        mesh.onBeforeRender = before
        material.onBeforeCompile = compile
        material.customProgramCacheKey = key
        material.needsUpdate = true
      })
    }
  }

  const pool = game.boc?.spa?.garden?.children.find(o =>
    o.geometry?.type === 'BoxGeometry' && o.material.transparent &&
    o.scale.x > 10 && o.scale.z > 6 && o.scale.y < .1)
  if (pool) {
    attach([pool], true)
    stats.water = 1
  }
  if (high) {
    const boards = []
    const alley = game.bars?.list.find(v => v.lanes?.length)
    alley?.room.traverse(o => {
      const u = o.material?.uniforms
      if (u?.wood && u.rack && u.orb) boards.push(o)
    })
    attach(boards, false)
    stats.lanes = boards.length
  }
  return {
    stats,
    update(dt) {
      rendered = false
      age += dt
      uniforms.lakeTime.value += dt
    },
    dispose() {
      for (const undo of restore) undo()
      texture?.dispose()
      uniforms.lakeTexture.value = null
    }
  }
}

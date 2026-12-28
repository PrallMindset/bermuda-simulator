// Oscillators and buffer sources are single use. Keep the gain envelopes
// and noise filters until the source actually ends, including delayed hits.
class Envelope {
  constructor(ctx, idle, filtered) {
    this.gain = ctx.createGain()
    this.filter = filtered ? ctx.createBiquadFilter() : null
    this.filter?.connect(this.gain)
    this.release = () => {
      this.source.onended = null
      this.source.disconnect()
      this.source = null
      this.gain.disconnect()
      this.gain.gain.cancelScheduledValues(0)
      this.gain.gain.value = 0
      this.filter?.frequency.cancelScheduledValues(0)
      // Limit retained nodes, not simultaneous events in a busy scene.
      if (idle.length < 16) idle.push(this)
    }
  }

  play(source, output, start, level, attack, decay, offset) {
    this.source = source
    const peak = start + attack, end = peak + decay
    const param = this.gain.gain
    param.setValueAtTime(.0001, start)
    param.exponentialRampToValueAtTime(level, peak)
    param.exponentialRampToValueAtTime(.0001, end)
    source.connect(this.filter || this.gain)
    this.gain.connect(output)
    source.onended = this.release
    if (this.filter) source.start(start, offset)
    else source.start(start)
    source.stop(end + .05)
  }
}

export class TransientSynth {
  constructor(ctx) {
    this.ctx = ctx
    this.noises = []
    this.tones = []
  }

  burst(buffer, output, type, hz, q, level, attack, decay, delay = 0, sweep = 0) {
    if (!(level > 0) || !buffer) return
    const start = this.ctx.currentTime + delay
    const slot = this.noises.pop() ?? new Envelope(this.ctx, this.noises, true)
    const filter = slot.filter
    filter.type = type
    filter.frequency.setValueAtTime(hz, start)
    if (sweep > 0) filter.frequency.exponentialRampToValueAtTime(sweep, start + attack + decay)
    filter.Q.value = q
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    // A long decay (thunder, explosions) can outlast the remaining noise
    // after a random start offset. Let the envelope define the audible tail.
    source.loop = true
    source.playbackRate.value = .8 + Math.random() * .4
    slot.play(source, output, start, level, attack, decay, Math.random() * buffer.duration * .75)
  }

  tone(output, wave, hz, endHz, level, attack, decay, delay = 0) {
    if (!(level > 0)) return
    const start = this.ctx.currentTime + delay
    const slot = this.tones.pop() ?? new Envelope(this.ctx, this.tones, false)
    const source = this.ctx.createOscillator()
    source.type = wave
    source.frequency.setValueAtTime(hz, start)
    source.frequency.exponentialRampToValueAtTime(Math.max(1, endHz), start + attack + decay)
    slot.play(source, output, start, level, attack, decay)
  }
}

// Keep the original bill trajectories, stagger and seeded random sequence.
// Idle meshes are detached so they cost no scene traversal or draw calls.
export class BillPool {
  constructor(T, config, texture) {
    this.T = T
    this.cfg = config
    this.group = new T.Group()
    this.geo = new T.PlaneGeometry(config.w, config.h)
    this.mat = new T.MeshLambertMaterial({map: texture, side: T.DoubleSide, transparent: true})
    this.seed = 4711
    this.list = []
    this.free = []
  }

  get count() { return this.list.length }
  get flying() {
    let n = 0
    for (const bill of this.list) if (bill.phase < 2) n++
    return n
  }
  restingY() { return this.list.filter(b => b.phase === 2).map(b => b.mesh.position.y) }
  rnd() { return (this.seed = this.seed * 16807 % 2147483647) / 2147483647 }

  acquire() {
    // On overflow, immediately reuse the oldest bill, still in the scene.
    if (this.list.length >= this.cfg.max) return this.list.shift()
    const T = this.T
    const bill = this.free.pop() ?? {
      mesh: new T.Mesh(this.geo, this.mat.clone()),
      from: new T.Vector3(), to: new T.Vector3(), spin: new T.Vector3()
    }
    this.group.add(bill.mesh)
    return bill
  }

  throw(from, to, floor, count, delay = 0) {
    const spread = this.cfg.spread
    for (let i = 0; i < count; ++i) {
      const b = this.acquire()
      b.mesh.visible = false
      b.mesh.position.copy(from)
      b.mesh.rotation.set(0, 0, 0)
      b.mesh.material.opacity = 1
      b.phase = 0
      b.t = -delay - i * .04
      b.from.copy(from)
      b.to.set(this.rnd()*2-1, this.rnd()*2-1, this.rnd()*2-1).multiplyScalar(spread).add(to)
      b.floor = floor
      b.dx = (this.rnd()*2-1) * .35
      b.dz = (this.rnd()*2-1) * .35
      b.ph = this.rnd() * 6.28
      b.spin.set(this.rnd()*2-1, this.rnd()*2-1, this.rnd()*2-1).multiplyScalar(this.cfg.spin)
      this.list.push(b)
    }
  }

  update(dt) {
    const cfg = this.cfg
    for (let i = this.list.length - 1; i >= 0; --i) {
      const b = this.list[i], mesh = b.mesh
      b.t += dt
      if (b.t < 0) continue
      mesh.visible = true
      if (b.phase === 0) {
        const f = Math.min(1, b.t / cfg.flyTime)
        mesh.position.lerpVectors(b.from, b.to, f)
        mesh.position.y += Math.sin(Math.PI * f) * cfg.arc * .25
        mesh.rotation.x += b.spin.x * dt * 2
        mesh.rotation.y += b.spin.y * dt * 2
        if (f >= 1) { b.phase = 1; b.t = 0 }
      } else if (b.phase === 1) {
        mesh.position.y -= cfg.sink * dt * (.7 + .3 * Math.sin(b.t * 6 + b.ph))
        mesh.position.x += (b.dx + Math.sin(b.t * 3 + b.ph) * cfg.flutter * .4) * dt
        mesh.position.z += (b.dz + Math.cos(b.t * 2.6 + b.ph) * cfg.flutter * .4) * dt
        mesh.rotation.x += b.spin.x * dt
        mesh.rotation.y += b.spin.y * dt
        mesh.rotation.z += b.spin.z * dt
        if (mesh.position.y <= b.floor + .005) {
          b.phase = 2
          b.t = 0
          mesh.position.y = b.floor + .004 + i % 7 * .0006
          mesh.rotation.set(-Math.PI / 2, 0, b.ph)
        }
      } else if (b.t > cfg.rest) {
        mesh.material.opacity = Math.max(0, 1 - (b.t - cfg.rest) / cfg.fade)
        if (!mesh.material.opacity) {
          mesh.visible = false
          this.group.remove(mesh)
          this.list.splice(i, 1)
          this.free.push(b)
        }
      }
    }
  }
}

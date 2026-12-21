// The local rider only. Two soft-edged ribbons share one indexed draw.
class BermudaSnowTrails {
  count = 0;
  clock = 0;
  mode = 0;
  run = null;
  capacity = 32;
  tips = new Float32Array(this.capacity * 6);
  times = new Float64Array(this.capacity);
  position = new ke(new Float32Array(this.capacity * 12 * 3), 3).setUsage(oh);
  color = new ke(new Float32Array(this.capacity * 12 * 4), 4).setUsage(oh);
  point = new S();
  forward = new S();
  widths = [-1, -.43, -.15, .15, .43, 1];
  alpha = [0, .27, .96, .96, .27, 0];
  constructor(world) {
    const geo = new Pe(), indices = [];
    geo.setAttribute('position', this.position);
    geo.setAttribute('color', this.color);
    for (let row = 0; row < this.capacity - 1; row++) {
      for (let side = 0; side < 2; side++) {
        for (let j = 0; j < 5; j++) {
          const i = row * 12 + side * 6 + j;
          indices.push(i, i + 1, i + 12, i + 1, i + 13, i + 12);
        }
      }
    }
    geo.setIndex(indices);
    const mat = new Ct({transparent:true, vertexColors:true, depthWrite:false,
      side:je, toneMapped:false, forceSinglePass:true});
    this.mesh = new U(geo, mat);
    this.mesh.frustumCulled = this.mesh.visible = false;
    world.add(this.mesh);
  }
  clear() {
    this.count = this.mode = 0;
    this.mesh.visible = false;
  }
  update(run, deck, camera, fraction) {
    const now = run.time - (1 - fraction) * Ae.fixedDt;
    if (run.ready || run.done || run.fall || now <= 0) return this.clear();
    const mode = run.rail >= 0 ? 3 : run.air ? 1 : run.turbo ? 2 : 0;
    if (!mode && !this.count) return;
    if (this.run !== run || now < this.clock || now - this.clock > .10 ||
        (mode && mode !== this.mode)) this.clear();
    this.run = run;
    this.clock = now;
    const tips = this.tips, times = this.times;
    const duration = this.mode === 2 ? .16 : .21;
    while (this.count && now - times[this.count - 1] > duration) this.count--;
    if (mode) {
      this.mode = mode;
      // Keep the newest point on the moving deck even above 144 Hz.
      if (this.count < 2 || now - times[1] >= 1 / 90) {
        this.count = Math.min(this.capacity, this.count + 1);
        tips.copyWithin(6, 0, (this.count - 1) * 6);
        times.copyWithin(1, 0, this.count - 1);
      }
      times[0] = now;
      deck.updateWorldMatrix(true, false);
      for (let side = 0; side < 2; side++) {
        const sign = side ? 1 : -1;
        if (mode === 2) this.point.set(.15 * sign, .073, run.switchFoot ? .66 : -.66);
        else this.point.set(0, .125, .79 * sign);
        this.point.applyMatrix4(deck.matrixWorld).toArray(tips, side * 3);
      }
    }
    if (this.count < 2) {
      this.mesh.visible = false;
      return;
    }
    this.mesh.visible = true;
    const eye = camera.position;
    const gaze = this.forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    const boost = this.mode === 2, rail = this.mode === 3;
    const width = boost ? .082 : rail ? .064 : .051;
    for (let side = 0; side < 2; side++) {
      let lastX = 0, lastY = 0, lastZ = 0;
      let endX = 0, endY = 0, endZ = 0, clipped = false;
      for (let row = 0; row < this.count; row++) {
        const offset = row * 6 + side * 3;
        const x = tips[offset], y = tips[offset + 1], z = tips[offset + 2];
        const ex = x - eye.x, ey = y - eye.y, ez = z - eye.z;
        const depth = ex * gaze.x + ey * gaze.y + ez * gaze.z;
        // Never allow an old endpoint to stretch through the near plane.
        if (depth < 1.15 && row) clipped = true;
        if (!clipped) { endX = x; endY = y; endZ = z; }
        const prev = row ? offset - 6 : offset;
        const next = row + 1 < this.count ? offset + 6 : offset;
        const dx = tips[next] - tips[prev];
        const dy = tips[next + 1] - tips[prev + 1];
        const dz = tips[next + 2] - tips[prev + 2];
        let nx = dy * ez - dz * ey, ny = dz * ex - dx * ez, nz = dx * ey - dy * ex;
        const flip = nx * lastX + ny * lastY + nz * lastZ < 0 ? -1 : 1;
        const scale = flip / Math.max(.0001, Math.sqrt(nx * nx + ny * ny + nz * nz));
        lastX = nx *= scale;
        lastY = ny *= scale;
        lastZ = nz *= scale;
        const fade = clipped ? 0 : Math.max(0, Math.min(1, (depth - 1.15) / 1.7))
          * Math.max(0, 1 - (now - times[row]) / duration);
        const size = width * Math.sqrt(fade);
        for (let j = 0; j < 6; j++) {
          const index = row * 12 + side * 6 + j;
          const w = size * this.widths[j], core = j === 2 || j === 3;
          this.position.setXYZ(index, endX + nx * w, endY + ny * w, endZ + nz * w);
          this.color.setXYZW(index, boost ? (core ? .22 : .01) : 1,
            rail ? (core ? .66 : .16) : boost ? .82 : 1,
            rail ? .025 : 1, this.alpha[j] * fade);
        }
      }
    }
    this.mesh.geometry.setDrawRange(0, (this.count - 1) * 60);
    this.position.needsUpdate = this.color.needsUpdate = true;
  }
}

export function improveTrails(source) {
  const changes = [
    ['class jH{', BermudaSnowTrails.toString() + 'class jH{lightTrails;'],
    ['this.rider.isolate(),this.sky.update(o.camera', 'this.lightTrails?.clear(),this.rider.isolate(),this.sky.update(o.camera'],
    ['this.sky.update(l,c),t.render(', '(this.lightTrails??=new BermudaSnowTrails(this.world)).update(r,this.rider.deck,l,i),this.sky.update(l,c),t.render(']
  ];
  for (const [before, after] of changes) {
    if (source.indexOf(before) < 0 || source.indexOf(before) !== source.lastIndexOf(before))
      throw Error('Snowboard trails version mismatch');
    source = source.replace(before, () => after);
  }
  return source;
}

// Runtime helpers are injected into the same scope as the compiled avatar classes.
function createMotion() {
  const damp = (rate, dt) => -Math.expm1(-rate * Math.max(0, dt));
  const shortest = a => Math.atan2(Math.sin(a), Math.cos(a));

  // Preserve all contributing weights if another transition starts mid-fade.
  // Leave pool overlays and other unrelated actions under their own controller.
  function play(actor, next, previous, duration, offset, resume) {
    const mixer = next.getMixer();
    let layers = actor.motionLayers;
    if (!layers || actor.motionMixer !== mixer) {
      layers = actor.motionLayers = [];
      actor.motionMixer = mixer;
    }
    let sum = 0, target;
    for (const layer of layers) {
      layer.from = layer.action.enabled ? layer.action.getEffectiveWeight() : 0;
      sum += layer.from;
      if (layer.action === next) target = layer;
    }
    if (!target) {
      target = { action: next, from: 0 };
      layers.push(target);
    }
    // Only restart a completed action. Maintain gait phase on a quick reversal.
    const time = resume && next.isScheduled() ? next.time : offset;
    next.reset().play();
    next.time = time;
    if (!previous || sum < 1e-5) {
      for (const layer of layers) if (layer !== target) layer.action.stop();
      layers.length = 0;
      layers.push(target);
      next.setEffectiveWeight(1);
      actor.motionDuration = 0;
      return;
    }
    for (const layer of layers) {
      layer.from /= sum;
      layer.action.setEffectiveWeight(layer.from);
    }
    actor.motionTarget = target;
    actor.motionDuration = duration;
    actor.motionElapsed = 0;
  }
  function tick(actor, dt) {
    if (!actor.motionDuration) return;
    actor.motionElapsed += dt;
    const u = Math.min(1, actor.motionElapsed / actor.motionDuration);
    const mix = u * u * (3 - 2 * u);
    const layers = actor.motionLayers;
    for (let i = layers.length - 1; i >= 0; --i) {
      const layer = layers[i], active = layer === actor.motionTarget;
      if (!active && (u === 1 || layer.from * (1 - mix) < .000001)) {
        layer.action.stop();
        layers.splice(i, 1);
      } else layer.action.setEffectiveWeight(layer.from * (1 - mix) + (active ? mix : 0));
    }
    if (u === 1) actor.motionDuration = 0;
  }
  // Suppress a single missing ground contact on a curb, never delay a real jump.
  function state(actor, src, dt) {
    const state = src.state;
    if (state === 'walk' || state === 'run') {
      actor.motionGap = 0;
      if (actor.baseName === 'walk' || actor.baseName === 'run') {
        if (state !== actor.baseName) {
          actor.motionSwitch = (actor.motionSwitch || 0) + dt;
          if (actor.motionSwitch < .035) return actor.baseName;
        }
      }
      actor.motionSwitch = 0;
      return state;
    }
    actor.motionSwitch = 0;
    const moving = actor.baseName === 'walk' || actor.baseName === 'run' || actor.baseName === 'drunkWalk';
    const glitch = moving && (state === 'fall' || state === 'idle' || state === 'land');
    actor.motionGap = glitch ? (actor.motionGap || 0) + dt : 0;
    if (glitch && actor.motionGap < 0.052) return actor.baseName === 'run' ? 'run' : 'walk';
    return state;
  }
  function cadence(actor, speed, dt) {
    if (actor.motionSpeed == null) actor.motionSpeed = speed;
    actor.motionSpeed += (speed - actor.motionSpeed) * damp(32, dt);
    return actor.motionSpeed;
  }
  function heading(actor, angle, dt, snap) {
    const delta = shortest(angle - (actor.motionYaw ?? angle));
    actor.motionYaw = snap || !dt || actor.motionYaw == null ? angle :
      actor.motionYaw + delta * damp(23, dt);
    return actor.motionYaw;
  }
  function remember(w) {
    w.renderX = w.x;
    w.renderZ = w.z;
    w.renderYaw = w.facing;
  }
  function guest(view, w, y, dt, alpha) {
    if (w.renderX == null || Math.abs(w.renderX-w.x)+Math.abs(w.renderZ-w.z) > .6)
      return view.update(w, y, dt);
    const sample = w.renderSample ??= Object.create(w);
    sample.x = w.renderX + (w.x - w.renderX) * alpha;
    sample.z = w.renderZ + (w.z - w.renderZ) * alpha;
    sample.facing = w.renderYaw + shortest(w.facing - w.renderYaw) * alpha;
    view.update(sample, y, dt);
  }
  return { play, tick, state, cadence, heading, remember, guest, damp };
}

export function improveMotion(source) {
  const changes = [
    // Start at most one new street character per frame, nearest first.
    ['this.group.visible=e;for(const l of this.list){const h=l.src;h.prev.x=', 'this.group.visible=e;let nearest=null,limit=ya.range+6;for(const l of this.list){const h=l.src;h.prev.x='],
    ['const d=e&&Math.hypot(h.pos.x-s,h.pos.z-i)<ya.range;d&&this.load(l),l.shown=', 'const distance=e?Math.hypot(h.pos.x-s,h.pos.z-i):Infinity,d=distance<ya.range;if(!l.loading&&!l.loaded&&distance<limit&&Nu(l.id)){nearest=l;limit=distance}l.shown='],
    ['l.avatar.update(h,1,o))}}}const ga=', 'l.avatar.update(h,1,o))}if(nearest)this.load(nearest)}}const ga='],
    ['this.sitW=this.carryW=this.lvSpeed=', 'this.motionYaw=this.motionSpeed=null,this.motionSwitch=this.motionGap=this.motionDuration=0,this.sitW=this.carryW=this.lvSpeed='],
    ['this.x=this.nodes[t][0],this.z=this.nodes[t][1],this.at=this.target=t', 'this.renderX=null,this.x=this.nodes[t][0],this.z=this.nodes[t][1],this.at=this.target=t'],
    ['p&&!B5(t.state)){const k=this.drinkT', 'p&&!B5(this.lastState)){const k=this.drinkT'],
    ['const f=i?this.weight:0,u=Math.sin(_b*', 'const f=this.weight,u=Math.sin(_b*'],
    ['const o=this.clipFor(t.state,t.moving);','if(!t.moving)this.motionSpeed=null;const o=this.clipFor(t.state,t.moving);'],

    ['this.oneShot&&this.oneShot!==n&&this.oneShot.fadeOut(Ec.fade),n.reset(),n.time=e,n.play(),o&&o!==n&&n.crossFadeFrom(o,Ec.fade,!1)', 'BermudaMotion.play(this,n,o,.085,e,false)'],
    ['s.reset(),s.timeScale=1,s.play(),e&&e!==s&&s.crossFadeFrom(e,Ec.fade,!1)', 'BermudaMotion.play(this,s,e,t==="jump"?.09:Ec.fade,0,t!=="jump"),s.timeScale=1'],
    ['this.oneShot||this.selectClip(t),this.applyPoolClips(f,s)', 'this.oneShot||this.selectClip(t,s),BermudaMotion.tick(this,s),this.applyPoolClips(f,s)'],
    ['selectClip(t){const e=t.state,s=Ec.jump', 'selectClip(t,dt){const e=BermudaMotion.state(this,t,dt),s=Ec.jump'],
    ['const o=km(t.speed,i==="run",n.motion.factor)', 'const o=km(BermudaMotion.cadence(this,t.speed,dt),i==="run",n.motion.factor)'],
    ['else this.base.timeScale=i==="drunkWalk"', 'else this.motionSpeed=null,this.base.timeScale=i==="drunkWalk"'],
    ['o.reset().play(),this.current&&o.crossFadeFrom(this.current,.3,!1),this.current=o),zx(this.body)', 'BermudaMotion.play(this,o,this.current,.18,0,t.moving),this.current=o),BermudaMotion.tick(this,s),zx(this.body)'],
    ['km(t.walkSpeed,!1,this.motion.factor)', 'km(BermudaMotion.cadence(this,t.walkSpeed,s),!1,this.motion.factor)'],
    ['d=t.facing+this.yawOffset;this.root.position', 'd=BermudaMotion.heading(this,t.facing,s,r>0||this.sitting||this.skate.on||this.gone||this.armed||this.cueGrip||this.oneShot)+this.yawOffset;this.root.position'],
    ['this.root.rotation.y=t.facing,this.body.position.y=i*.16','this.root.rotation.y=BermudaMotion.heading(this,t.facing,s,i>0),this.body.position.y=i*.16'],
    ['step(t,e,s,i=YW){const n=this.walkSpeed','step(t,e,s,i=YW){BermudaMotion.remember(this);const n=this.walkSpeed'],
    ['render(t){!this.active||!this.present||(this.outside?this.view.update(this.outW,this.street.paths.y,t):this.view.update(this.w,0,t))}', 'render(t,alpha=1){if(this.active&&this.present)BermudaMotion.guest(this.view,this.outside?this.outW:this.w,this.outside?this.street.paths.y:0,t,alpha)}'],
    ['K.bar===this.inside)&&K.render(t)', 'K.bar===this.inside)&&K.render(t,e)'],
    ['const o=Math.min(t,.1),r=this.clock();this.group.visible=e;', 'const o=Math.min(t,.1),r=this.motionClock=(this.motionClock??this.clock())+o;this.group.visible=e;'],
    ['Math.min(.1,(t-this.last)/1e3)', 'Math.max(0,Math.min(.1,(t-this.last)/1e3))'],
    ['e===6&&(this.acc=0)', 'e===6&&(this.acc%=Ae.fixedDt)'],
    ['this.poolW+=(o-this.poolW)*Math.min(1,e*6)', 'this.poolW+=(o-this.poolW)*BermudaMotion.damp(6.32,e)'],
    ['this.cueW+=(s-this.cueW)*Math.min(1,e*6)', 'this.cueW+=(s-this.cueW)*BermudaMotion.damp(6.32,e)'],
    ['this.weaponW+=(n-this.weaponW)*Math.min(1,e*10)', 'this.weaponW+=(n-this.weaponW)*BermudaMotion.damp(10.94,e)'],
    ['Math.min(1,s/nn.proneTime*3)', 'BermudaMotion.damp(3/nn.proneTime,s)'],
    ['this.gone?null:this.rigs.get(this.current)?.model.getObjectByName("Head")','this.gone?null:this.rigs.get(this.current)?.head'],
    ['const e=this.nameTag,s=this.rigs.get(this.current)?.model.getObjectByName("Head")','const e=this.nameTag,s=this.rigs.get(this.current)?.head']
  ];
  for (const [before, after] of changes) {
    const index = source.indexOf(before);
    if (index < 0 || source.indexOf(before, index+1) >= 0) throw new Error('Motion patch mismatch: '+before);
    source = source.replace(before, () => after);
  }
  return 'const BermudaMotion = (' + createMotion.toString() + ')();\n' + source;
}

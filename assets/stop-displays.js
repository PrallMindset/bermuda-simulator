// Display component for the existing Three.js city. The game owns the scene and transit schedule.
(() => {
  const sources = ['lighv-muenchen', 'bath-on-clouds', 'russian-cousin', 'himbeergeist', 'fox-bar'];
  const base = new URL('textures/ads-1x2/', document.currentScript.src);
  const events = globalThis.__THREE_DEVTOOLS__ ??= new EventTarget();
  events.addEventListener('observe', ({detail: scene}) => {
    if (!scene.isScene) return;
    scene.addEventListener('childadded', ({child}) => {
      if (!child.isGroup) return;
      const ads = child.children.filter(o => o.name === 'stop:ads');
      if (ads.length && child.children.some(o => o.name.startsWith('stop:') && o.isGroup)) {
        install(child, ads);
      }
    });
  });
  function install(group, ads) {
    // Suppress legacy overlay meshes even when their textures finish loading before the model.
    for (const mesh of ads) { group.remove(mesh); mesh.geometry.dispose(); }
    const model = [];
    const holders = group.children.filter(child => child.isGroup && child.name.startsWith("stop:"));
    const images = sources.map(name => {
      const img = new Image();
      img.src = new URL(name + '.webp', base).href;
      return img;
    });
    let maps;
    let mounted = false;
    function ready() {
      if (mounted) return;
      const texture = ads.find(m => m.material.map)?.material.map;
      if (!texture || !images.every(i => i.complete && i.naturalWidth)) return;
      maps = images.map(img => {
        const t = new texture.constructor(img);
        t.colorSpace = texture.colorSpace;
        t.flipY = false;
        t.needsUpdate = true;
        return t;
      });
      mounted = true;
      for (const part of model) mount(part);
    }
    function mount(part) {
      // Split the two glTF display meshes into five batches. Keep the original frame and exact UVs.
      const geo = part.geometry;
      const side = geo.attributes.position.getX(0) > 0 ? 0 : 1;
      const matrix = part.matrix.clone();
      for (let i=0; i<part.count; i++) {
        const slot = (2*i+side) % maps.length;
        const batch = batches[slot];
        matrix.copy(holders[i].matrix);
        batch.push(geo.clone().applyMatrix4(matrix));
      }
      if (model.length !== 2 || batches.reduce((n,b) => n+b.length,0) !== 2*part.count) return;
      group.remove(...model);
      batches.forEach((list,slot) => {
        const merged = new geo.constructor();
        for (const key of ['position','normal','uv']) {
          const attr = geo.getAttribute(key);
          const data = new Float32Array(attr.array.length * list.length);
          list.forEach((item,i) => data.set(item.getAttribute(key).array,i*attr.array.length));
          merged.setAttribute(key, new attr.constructor(data,attr.itemSize));
        }
        merged.setIndex(list.flatMap((item,i) => Array.from(item.index.array,k=>k+i*geo.attributes.position.count)));
        const mat = ads[0].material.clone();
        const choose = () => { mat.map = maps[(Math.floor(Date.now()/20000)+slot)%maps.length]; };
        choose();
        const screen = new ads[0].constructor(merged,mat);
        screen.name='stop:display';
        screen.onBeforeRender=choose;
        group.add(screen);
        for (const item of list) item.dispose();
      });
    }
    const batches = sources.map(()=>[]);
    group.addEventListener('childadded', ({child}) => {
      if (child.name !== 'stop:model' || child.material?.name !== 'Display') return;
      model.push(child);
      if (mounted) mount(child);
    });
    // Each legacy material gets its initial texture asynchronously. Stop polling once mounted.
    let ticks=0;
    const init=()=>{ ready(); if(!mounted && ++ticks<1800) requestAnimationFrame(init); };
    init();
  }
})();

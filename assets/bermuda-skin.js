// The character loader finishes some rigs before the world is ready. Register
// those once, then handle new NPCs on load, never by polling the scene graph.
let install;
const waiting = [];
const animals = new Set(['jimmy', 'dealerAffe', 'smirnow']);

export function registerSkinActor(root, id) {
  if (!animals.has(id)) {
    if (install) install(root);
    else waiting.push(root);
  }
  return root;
}

// Most rigs share a single atlas for clothes, hair and skin. Use bone weights
// in the rest pose so the mask stays attached through all clips and poses.
// One byte per vertex, shared by every clone and copied with bowling grips.
function maskGeometry(T, mesh) {
  const {geometry, skeleton} = mesh;
  if (geometry.attributes.bermudaSkin) return true;
  const {skinIndex: ids, skinWeight: weights, position} = geometry.attributes;
  if (!ids || !weights || !position || !skeleton) return false;
  const head = skeleton.bones.findIndex(b => b.name === 'Head');
  if (head < 0) return false;
  const region = skeleton.bones.map(b => {
    if (/^(Head|headfront|head_end)$/.test(b.name)) return 1;
    if (/^(Support_)?(Left|Right)Hand(_End)?$/.test(b.name)) return 2;
    return 0;
  });
  const bounds = geometry.boundingBox || new T.Box3().setFromBufferAttribute(position);
  const height = bounds.max.y - bounds.min.y;
  if (!(height > 0)) return false;
  const anchor = new T.Vector3().setFromMatrixPosition(skeleton.boneInverses[head].clone().invert())
    .applyMatrix4(mesh.bindMatrix.clone().invert());
  // A few older rigs store joints in centimetres while vertices are in metres.
  if (anchor.y > bounds.max.y * 50) anchor.multiplyScalar(.01);
  const data = new Uint8Array(position.count);
  const clamp = x => Math.min(1, Math.max(0, x));
  let used = false;
  for (let i = 0; i < data.length; i++) {
    let face = 0, hand = 0;
    for (let j = 0; j < 4; j++) {
      const area = region[ids.getComponent(i, j)];
      if (area === 1) face += weights.getComponent(i, j);
      if (area === 2) hand += weights.getComponent(i, j);
    }
    if (face > 0) {
      // +Y up, +Z forward. Exclude scalp, back of head and low collars.
      const y = (position.getY(i) - anchor.y) / height;
      const z = (position.getZ(i) - anchor.z) / height;
      face *= clamp((.092-y)*52) * clamp((y+.03)*50) * clamp((z+.004)*54);
    }
    data[i] = Math.round(255 * clamp((face + hand - .38) / .62));
    used ||= data[i] !== 0;
  }
  if (used) geometry.setAttribute('bermudaSkin', new T.BufferAttribute(data, 1, true));
  return used;
}

const physical = '#include <lights_physical_pars_fragment>';
const lights = '#include <lights_fragment_begin>';
const begin = '#include <begin_vertex>';
const lambert = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';

// Work in linear light using the existing albedo sample. Reject neutral whites,
// dark details, saturated colours and metal, with soft edges at atlas seams.
const selectSkin = `
  bSkinAmount = 0.0;
  if (vBSkin > 0.0) {
    vec3 c = diffuseColor.rgb;
    vec2 chroma = c.gb / max(c.rg, vec2(.001));
    vec2 gate = smoothstep(vec2(.20,.29), vec2(.31,.48), chroma)
      * (1.0 - smoothstep(vec2(.72,.86), vec2(.87,1.02), chroma));
    bSkinAmount = vBSkin * gate.x * gate.y * smoothstep(.032,.096,c.r)
      * smoothstep(-.02,.04, c.r + c.b - 2.0*c.g) * (1.0-metalnessFactor);
  }
`;

// Analytic approximation to skin diffusion. Replace only the Lambert term
// *after* shadows/attenuation. A normalized wrapped lobe redirects some
// incident energy across the terminator, with red spreading further than blue.
// The additional thin-edge transmission is reserved for desktop profiles.
function withScattering(T, mobile) {
  const source = T.ShaderChunk.lights_physical_pars_fragment;
  if (!source?.includes(lambert)) return null;
  const transmission = mobile ? '' : `
      float edge = 1.0 - saturate(dot(geometryViewDir, geometryNormal));
      float back = saturate(-dot(geometryViewDir, directLight.direction));
      response += vec3(.14,.040,.015) * edge*edge * back*back * saturate(-nl*3.0);`;
  return source.replace(lambert, `
    if (bSkinAmount > 0.0) {
      float nl = dot(geometryNormal, directLight.direction);
      float wrap = max(nl + .4, 0.0) / 1.96;
      vec3 response = vec3(.40,.20,.11) * (wrap - dotNL);
      ${transmission}
      irradiance += directLight.color * response * bSkinAmount;
    }
    ${lambert}`);
}

export function createSkin(T, game, profile) {
  const stats = {materials: 0, compiled: 0};
  const restore = new Map();
  const mobile = profile === 'mobile';
  const chunk = withScattering(T, mobile);
  function patch(mat) {
    if (!mat?.isMeshStandardMaterial || !mat.map || restore.has(mat)) return;
    const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey;
    // Capture before decorating the callback. Three's default key uses its source.
    const cacheKey = key.call(mat) + '|bermuda-skin-1-' + (mobile ? 'lite' : 'full');
    function shade(shader, renderer) {
      compile.call(this, shader, renderer);
      if (!shader.vertexShader.includes(begin) || !shader.fragmentShader.includes(physical)
          || !shader.fragmentShader.includes(lights)) return;
      shader.vertexShader = 'attribute float bermudaSkin; varying float vBSkin;\n' +
        shader.vertexShader.replace(begin, begin + '\n vBSkin = bermudaSkin;');
      shader.fragmentShader = 'varying float vBSkin; float bSkinAmount;\n' +
        shader.fragmentShader.replace(physical, chunk).replace(lights, selectSkin + lights);
      stats.compiled++;
    }
    const variant = () => cacheKey;
    restore.set(mat, () => {
      if (mat.onBeforeCompile === shade) mat.onBeforeCompile = compile;
      if (mat.customProgramCacheKey === variant) mat.customProgramCacheKey = key;
      mat.needsUpdate = true;
    });
    mat.onBeforeCompile = shade;
    mat.customProgramCacheKey = variant;
    mat.needsUpdate = true;
    stats.materials++;
  }
  function apply(root) {
    if (!chunk) return;
    root.traverse(mesh => {
      if (!mesh.isSkinnedMesh || !maskGeometry(T, mesh)) return;
      if (Array.isArray(mesh.material)) mesh.material.forEach(patch);
      else patch(mesh.material);
    });
  }
  install = apply;
  waiting.forEach(apply);
  waiting.length = 0;
  return {stats, update() {}, dispose() {
    if (install === apply) install = undefined;
    for (const reset of restore.values()) reset();
    restore.clear();
    // Geometry owns its attribute. Keep it until Three releases the GPU buffers.
  }};
}

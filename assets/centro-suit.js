// Alternate albedo for the existing Marlon rig. Its UVs follow the original
// lapels, cuffs and trouser creases, so serving and ejection use the same bones.
const outfits = new WeakMap();
let atlas, loading = false, retryAfter = 0;

function loadAtlas(T) {
  if (loading || Date.now() < retryAfter) return;
  loading = true;
  const url = new URL('./npcs/marlon-centro.jpg', import.meta.url);
  new T.TextureLoader().load(url.href, map => {
    map.flipY = false; // glTF UV origin
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    atlas = map;
    loading = false;
  }, undefined, () => {
    loading = false;
    retryAfter = Date.now() + 30000;
  });
}

// Called with the local bartender, never the player. Keep his original material
// live while loading, and re-check the venue before swapping it on a later frame.
export function dressCentro(avatar, T, active) {
  if (active && !atlas) {
    loadAtlas(T);
    return;
  }
  const model = avatar?.model;
  if (!model || avatar.current !== 'marlon') return;
  let outfit = outfits.get(model);
  if (!outfit) {
    if (!active) return;
    const body = model.getObjectByName('geometry_0');
    if (!body?.isSkinnedMesh || !body.material.map) return;
    // The GLB material may be shared with another avatar.
    const original = body.material;
    const suit = original.clone();
    suit.map = atlas;
    outfit = { body, original, suit };
    outfits.set(model, outfit);
  }
  const material = active ? outfit.suit : outfit.original;
  if (outfit.body.material !== material) outfit.body.material = material;
}

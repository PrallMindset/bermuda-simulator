// Decode once before the game caches shelf canvases, icons and prop materials.
const labels = new Map();
await Promise.all(Object.entries({
  vogue: 'cavar', jacky: 'granate', takis: 'fuego'
}).map(async ([id, file]) => {
  const image = new Image();
  image.src = new URL('./props/mina/' + file + '.webp', import.meta.url);
  try {
    await image.decode();
    labels.set(id, image);
  } catch (error) {
    console.warn('Using drawn Mina label for ' + id, error);
  }
}));

export function minaLabel(id, ctx, width = 320, height = 500) {
  const image = labels.get(id);
  if (!image) return false;
  ctx.drawImage(image, 0, 0, width, height);
  return true;
}

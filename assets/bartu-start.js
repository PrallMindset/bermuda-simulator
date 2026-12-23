// Both sports, every character and all shops ship in the same versioned module.
const load = document.getElementById('loading-text');
try {
  await import('./bermuda-game.js?v=df77310c027b');
  const badge = document.getElementById('board-build');
  if (badge) badge.hidden = false;
} catch (error) {
  console.error(error);
  if (load) {
    load.textContent = /WebGL/i.test(String(error))
      ? 'Für das Spiel muss WebGL 2 im Browser verfügbar sein.'
      : 'Das Spiel konnte nicht starten. Bitte lade die Seite neu.';
    load.style.cssText = 'max-width:min(90vw,780px);text-align:center;line-height:1.35';
  }
}

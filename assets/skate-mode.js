// One focus row for the existing pause-menu navigator. Both halves remain
// native buttons so a tap chooses a scheme directly, even on a small screen.
function createSkatePanel(game) {
  const board=game.input.board, byId=id=>document.getElementById(id);
  const row=byId('skate-mode'), sim=byId('skate-sim'), arc=byId('skate-arc');
  const more=byId('skate-more'), extra=byId('skate-extra');
  const chip=byId('skate-chip'), status=byId('skate-status');
  const live=byId('skate-live'), tip=byId('skate-tip');
  let time=0, shown=false;

  function sync() {
    const enabled=board.isSim();
    sim.setAttribute('aria-pressed',String(enabled));
    arc.setAttribute('aria-pressed',String(!enabled));
    byId('skate-sim-guide').hidden=!enabled;
    byId('skate-arc-guide').hidden=enabled;
    extra.hidden=true;
    more.setAttribute('aria-expanded','false');
    status.textContent=enabled?'Simulation':'Arcade';
    live.textContent='';
  }
  function mount() {
    const pad=!!game.input.pad();
    tip.textContent=(board.isSim()
      ? pad?'A / X anschieben · RS ↓ dann ↑ für Ollie':'Leertaste / J anschieben · ↓ dann ↑ für Ollie'
      : pad?'Stick vor · A halten und lösen für Ollie':'W anschieben · Leertaste halten und lösen für Ollie')
      +'\nTricks und Steuerung im Pausenmenü';
    time=5;
  }
  function select(enabled) {
    if (enabled===board.isSim()) return;
    board.setSim(enabled);
    sync();
    if (game.player?.skating) mount();
  }
  function focus() {
    game.pauseSel=game.constructor.PAUSE_ROWS.indexOf(row.id);
    game.markPause();
  }
  function toggleTricks() {
    if (!board.isSim()) return;
    focus();
    extra.hidden=!extra.hidden;
    more.setAttribute('aria-expanded',String(!extra.hidden));
    if (!extra.hidden) extra.scrollIntoView({block:'nearest'});
  }
  more.addEventListener('click',toggleTricks);
  sim.addEventListener('click',()=>{select(true);focus()});
  arc.addEventListener('click',()=>{select(false);focus()});
  row.addEventListener('keydown',event=>{
    // Let native Tab/Enter and Space activation run exactly once.
    if (event.code==='Enter'||event.code==='Space') event.stopPropagation();
    if (event.code.startsWith('Arrow')) event.target.blur();
  });
  sync();
  return {
    select,
    mount,
    toggleTricks,
    pause() {
      this.frame(0);
      row.classList.toggle('riding',!!game.player?.skating);
      sync();
    },
    frame(dt) {
      const active=game.mode==='playing'&&!!game.player?.skating&&
        !game.minimap.expanded&&!game.snow?.active&&!game.tourMenu?.active;
      if (shown!==active) {
        shown=active;
        chip.hidden=!active;
        document.body.classList.toggle('skate-flick',active&&board.isSim());
      }
      if (!active) return;
      const gesture=board.isSim()?board.simHint():'';
      if (gesture!==live.textContent) live.textContent=gesture;
      if (gesture) time=0;
      else if (time>0) time-=dt;
      if (tip.hidden!==(time<=0)) tip.hidden=time<=0;
    }
  };
}

export function improveSkateMode(source) {
  const edits=[
    ['class wu{',createSkatePanel.toString()+'\nclass wu{'],
    ['this.input.board=makeBoardInput(this),','this.input.board=makeBoardInput(this),this.skatePanel=createSkatePanel(this),'],
    ['static PAUSE_ROWS=["btn-resume",','static PAUSE_ROWS=["btn-resume","skate-mode",'],
    ['this.ui.show("pause"),this.pauseSel=0','this.ui.show("pause"),this.skatePanel.pause(),this.pauseSel=0'],
    ['pauseKey(t){const e=wu.PAUSE_ROWS;',
     'pauseKey(t){const e=wu.PAUSE_ROWS;if(e[this.pauseSel]==="skate-mode"&&(t==="PadX"||t==="KeyX"))return this.skatePanel.toggleTricks();'],
    ['s&&e===this.pauseSel&&s.scrollIntoView?.({block:"nearest"})',
     's&&e===this.pauseSel&&s.scrollIntoView?.({block:s.id==="skate-mode"&&s.offsetHeight>s.closest(".panel").clientHeight?"start":"nearest"})'],
    ['const s=e[this.pauseSel];if(s.startsWith("vol-row-"))',
     'const s=e[this.pauseSel];if(s==="skate-mode")this.skatePanel.select(t==="PadLeft"||t==="ArrowLeft");else if(s.startsWith("vol-row-"))'],
    ['const s=document.getElementById(e[this.pauseSel]);s instanceof HTMLButtonElement',
     'const s=document.getElementById(e[this.pauseSel]);if(s?.id==="skate-mode"){this.input.holdA();this.skatePanel.select(!this.input.board.isSim())}else s instanceof HTMLButtonElement'],
    ['this.ui.toast(yo.active?"A halten · Für Flip auf X wischen · Y Grind · RT Grab · B absteigen":"W anschieben · Leer / A Ollie · J / X Flip · H / RT Grab · K / Y Grind · F / B absteigen")',
     'this.skatePanel.mount()'],
    ['this.ui.tick(t),this.mode==="playing"','this.ui.tick(t),this.skatePanel.frame(t),this.mode==="playing"']
  ];
  for (const [before,after] of edits) {
    const at=source.indexOf(before);
    if (at<0||source.lastIndexOf(before)!==at) throw Error('Skate menu version mismatch: '+before);
    source=source.slice(0,at)+after+source.slice(at+before.length);
  }
  return source;
}

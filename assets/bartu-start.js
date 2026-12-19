// Bartu adapter for the published game. Keep relative module URLs valid inside the Blob.
const gameURL = new URL('./index-CHTsBvHK.js', import.meta.url);
const asset = path => JSON.stringify(new URL(path, gameURL).href);
const base=[
 ['skip:["mina","kunzt66"','skip:["bartu","mina","kunzt66"'],
 ['M.push(yG(),mG())','M.push(yG(),mG(),Bartu53.address(o2.bld_658,mi))'],
 ['const d=o.layout==="mina"?JY','const d=o.layout==="bartu"?Bartu53.attach(K7,o,r,c,this.street,this.rooms,s,this.spots,qe.interiorY):o.layout==="mina"?JY']
];
const full=[...base.slice(0,2),
 ['assignZones(){for(const t of od)','assignZones(){for(const t of ["jj","jona","freako"])mo("npc",t,"bartu");for(const t of od)'],
 [base[2][0],base[2][1].replace('qe.interiorY)','qe.interiorY,gl,Xn)')],
 ['this.bars?.show(t),this.bars?.list[t]?.russian?.load()', 'this.bars?.show(t),this.bars?.list[t]?.gelato?.load(),this.bars?.list[t]?.russian?.load()'],
 ['this.clock+=t,this.alpha=e,this.mobile&&this.mobileShadows(t)', 'this.clock+=t,this.alpha=e,this.bars?.list[this.inside]?.gelato?.update(t),this.mobile&&this.mobileShadows(t)'],
 ['else if(t.kind==="office"){const s=this.bars.list.findIndex', 'else if(t.kind==="gelato")this.bars.list[t.bar].gelato.buy(this);else if(t.kind==="office"){const s=this.bars.list.findIndex'],
 ['else if(t.kind==="office")this.ui.setPrompt', 'else if(t.kind==="gelato")this.bars.list[t.bar].gelato.prompt(this.ui,g);else if(t.kind==="office")this.ui.setPrompt'],
 ['else if((t==="KeyQ"||t==="PadX")&&this.mode==="playing"&&this.basket.length)', 'else if((t==="KeyQ"||t==="PadX")&&this.mode==="playing"&&this.spot?.kind==="gelato"&&!this.busy)this.bars.list[this.spot.bar].gelato.next();else if((t==="KeyQ"||t==="PadX")&&this.mode==="playing"&&this.basket.length)'],
 ['const l=Va,h=this.minaAction,c=h?.id', 'if(this.minaAction?.gelato)return this.minaAction.gelato(this,t);const l=Va,h=this.minaAction,c=h?.id']
];

async function withBartu() {
  const response = await fetch(gameURL, {mode:'same-origin'});
  if (!response.ok) throw new Error('Spiel konnte nicht geladen werden');
  let code = await response.text();
  if (code.includes('Bartu53.attach(')) return gameURL.href;
  for (const [before, after] of [...full,
    ['from"./rapier-DF-pmKUu.js";', 'from '+asset('./rapier-DF-pmKUu.js')+';'],
    ['import("./bundler-CtqsMeY6.js")','import('+asset('./bundler-CtqsMeY6.js')+')']
  ]) {
    if (code.split(before).length !== 2) throw new Error('Spielversion hat sich geändert');
    code = code.replace(before, () => after);
  }
  await import('./bartu.js?eis2');
  const header = 'import * as Bartu53 from '+asset('./bartu.js?eis2')+';\n';
  return URL.createObjectURL(new Blob([header, code],{type:'text/javascript'}));
}
async function start() {
  let entry;
  try { entry = await withBartu(); }
  catch (err) {
    console.warn('Bartu konnte nicht geladen werden. Starte Grundspiel.',err);
    entry = gameURL.href;
  }
  try { await import(entry); }
  finally { if (entry.startsWith('blob:')) URL.revokeObjectURL(entry); }
}
start();

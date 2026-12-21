// Bartu adapter for the published game. Keep relative module URLs valid inside the Blob.
const gameURL = new URL('./index-CHTsBvHK.js', import.meta.url);
const asset = path => JSON.stringify(new URL(path, gameURL).href);
const base=[
 ['skip:["mina","kunzt66"','skip:["bartu","mina","kunzt66"'],
 ['M.push(yG(),mG())','M.push(yG(),mG(),Bartu53.address(o2.bld_658,mi))'],
 ['const d=o.layout==="mina"?JY','const d=o.layout==="bartu"?Bartu53.attach(K7,o,r,c,this.street,this.rooms,s,this.spots,qe.interiorY):o.layout==="mina"?JY']
];
// Keep the customer display to Robert's left, clear of the player's sightline.
const registerEdits = [
 ['l.box(-1.005,1.181,B,.15,.3,.146,Vs)', 'l.box(-1.005,1.121,B-.365,.15,.155,.146,Vs)'],
 ['l.box(-1.002,1.424,B,.08,.37,.584,Vs)', 'l.box(-1.002,1.286,B-.365,.08,.256,.468,Vs)'],
 ['l.box(-.955,1.424,B,.018,.293,.51,', 'l.box(-.955,1.286,B-.365,.018,.203,.416,'],
 ['l.box(-.941,1.46,B,.015,.013,.347,', 'l.box(-.941,1.312,B-.365,.015,.013,.28,']
]
// Keep the procedural can and pack so the original GLBs cannot overwrite the labels.
const minaEdits = [
  ['name:"Lost Mary"', 'name:"Vape"'],
  ['name:"TEREA · IQOS"', 'name:"iFrogs"'],
  ['name:"Jägermeister Shot"', 'name:"Hirsch Shot"'],
  ['terea:"TEREA",jaeger:"Jäger Shot"', 'terea:"iFrogs",jaeger:"Hirsch Shot"'],
  ['ze(t,"LOST MARY"', 'ze(t,"Vape"'],
  ['e("TEREA",131', 'e("iFrogs",131'],
  ['e("IQOS ILUMA",291,35),', ''],
  ['e("Jägermeister",291', 'e("Hirsch Shot",291'],
  [',jaeger:["minaJaeger",.054,.123,.032,.08]', ''],
  ["name:\"Takis Fuego\"","name:\"Fuego Sticks\""],
  ["name:\"Vogue Bleue\"","name:\"Cavar Bleue\""],
  ["name:\"Jacky Cola\"","name:\"Penner Granate\""],
  ["takis:\"Takis\",vogue:\"Vogue\"","takis:\"Fuego Sticks\",vogue:\"Cavar Bleue\""],
  ["jacky:\"Jacky Cola\"","jacky:\"Penner Granate\""],
  ["function wm(a,t){","function wm(a,t){if(minaLabel(a,t))return;"],
  ["function bk(a){","function bk(a){if(minaLabel(\"takis\",a))return;"],
  ["function mk(a,t,e){","function mk(a,t,e){if(e===\"chips\"&&[2,4].includes(t%6)&&minaLabel(\"takis\",a,100,134))return;"],
  ["\"Lays\",\"Takis\",\"Nachos\",\"Takis\"","\"Lays\",\"Fuego\",\"Nachos\",\"Fuego\""],
  ["ze(a,\"Takis\",0,-6","ze(a,\"Fuego\",0,-6"],
  ["ze(a,\"FUEGO\",0,84","ze(a,\"STICKS\",0,84"],
  ["e(\"Vogue\",344","e(\"Cavar\",344"],
  ["e(\"JACK DANIEL’S\",91","e(\"PENNER\",91"],
  ["e(\"Coca-Cola\",359","e(\"Granate\",359"],
  [",vogue:[\"minaVogue\",.064,.113,.026,.0565]",""],
  [",jacky:[\"minaJacky\",.068,.132,.068,.065]",""],
  ["o(r,l,.0131)}return r3","o(r,l,.0131);if(a===\"vogue\")o(r,l,-.0131).rotation.y=Math.PI}return r3"]
];
const full=[...minaEdits,...registerEdits,...base.slice(0,2),
 ['I={take(B){return T[B]?.visible?', 'I={cashier:MinaRobert.cashier(r,ss.register,()=>J0.loadAsync(Cr("assets/npcs/robert.glb?v=2"))),take(B){return T[B]?.visible?'],
 ['this.restoreBasket(),this.ui.toast("Mina Shop · "+ye(s)', 'this.restoreBasket(),e.cashier.paid(),this.ui.toast("Robert · "+ye(s)'],
 ['"Kasse · "+ye(w)+" bezahlen":"Kasse":y+', '"Robert · "+ye(w)+" bezahlen":"Robert · Kasse":y+'],
 ['assignZones(){for(const t of od)','assignZones(){for(const t of ["jj","jona","freako"])mo("npc",t,"bartu");for(const t of od)'],
 [base[2][0],base[2][1].replace('qe.interiorY)','qe.interiorY,gl,Xn)')],
 ['this.bars?.show(t),this.bars?.list[t]?.russian?.load()', 'this.bars?.show(t),this.bars?.list[t]?.mina?.cashier.load(),this.bars?.list[t]?.gelato?.load(),this.bars?.list[t]?.russian?.load()'],
 ['this.clock+=t,this.alpha=e,this.mobile&&this.mobileShadows(t)', 'this.clock+=t,this.alpha=e,this.bars?.list[this.inside]?.mina?.cashier.update(t,this.player.pos),this.bars?.list[this.inside]?.gelato?.update(t),this.mobile&&this.mobileShadows(t)'],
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
  try {
    const {improveMotion} = await import('./motion.js?v=4');
    code = improveMotion(code);
  } catch (error) {
    console.warn('Standardanimationen aktiv', error);
  }
  try {
    const {improveSnow} = await import('./snow-physics.js?v=2');
    code = improveSnow(code);
  } catch (error) {
    console.warn('Standardphysik aktiv', error);
  }
  try {
    const {improveCamera} = await import('./snow-camera.js?v=1');
    code = improveCamera(code);
  } catch (error) {
    console.warn('Standardkamera aktiv', error);
  }
  try {
    const {improveTrails} = await import('./snow-trails.js?v=1');
    code = improveTrails(code);
  } catch (error) {
    console.warn('Lichtspuren deaktiviert', error);
  }
  try {
    const {improveSkate} = await import('./skate-physics.js?v=1');
    code = improveSkate(code);
  } catch (error) {
    console.warn('Standard-Skatephysik aktiv', error);
  }
  try {
    const {improveSkateCamera} = await import('./skate-camera.js?v=1');
    code = improveSkateCamera(code);
  } catch (error) {
    console.warn('Standard-Skatekamera aktiv', error);
  }
  await import('./bartu.js?eis2');
  const header = 'import {minaLabel} from '+asset('./mina-labels.js')+';\nimport * as MinaRobert from '+asset('./mina-robert.js?v=2')+';\nimport * as Bartu53 from '+asset('./bartu.js?eis2')+';\n';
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

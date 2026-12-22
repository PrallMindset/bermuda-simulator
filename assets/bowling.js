export function improveBowling(src){
  // Both presets use the same rig and a versioned URL for the new model.
  function edit(a,b){
    if(!src.includes(a)||src.indexOf(a)!==src.lastIndexOf(a))throw Error('Bowling anchor changed: '+a);
    src=src.replace(a,()=>b);
  }
  edit('sI={tourAir:','sI={freakoSet:"assets/audio/freako-set.mp3",tourAir:');
  edit('barSongs:{russian:','barSongs:{"amish-freako":{id:"freakoSet",volume:.26},russian:');
  edit('function Cr(a){return a===ys.characters.josh.glb?','function Cr(a){return a===ys.npcs.freako?bg+a+"?v=11bfff0c":a===ys.characters.josh.glb?');
  edit('function lI(a){return aI.has(a)?','function lI(a){return a!==ys.npcs.freako&&aI.has(a)?');
  edit('!this.tourMenu?.active&&!this.input.locked&&this.mode==="playing"', '!this.bowling&&!this.tourMenu?.active&&!this.input.locked&&this.mode==="playing"');
  edit('M.push(yG(),mG(),Bartu53.address(o2.bld_658,mi))','M.push(yG(),mG(),Bartu53.address(o2.bld_658,mi),Freako.address(o2.bld_670,mi))');
  edit('const d=o.layout==="bartu"?','const d=o.layout==="freako"?Freako.attach(K7,o,r,c,this.street,this.rooms,s,this.spots,qe.interiorY,new URL("./freako-art.png",import.meta.url).href,new URL("./freako-front.webp",import.meta.url).href,new URL("./freako-hall.webp",import.meta.url).href,new URL("./roll3.mp3",import.meta.url).href,new URL("./strike3.mp3",import.meta.url).href,new URL("./freako-light.png",import.meta.url).href,new URL("./freako-stand.png",import.meta.url).href,new URL("./boentert.webp",import.meta.url).href,async id=>{z0(id);return Fx(id)?o3(id):gl(id)},hu):o.layout==="bartu"?');
  edit('if(T<=_||(t===jo||t===Uu)&&_>v)continue;', 'if(T<=_||t===o2.bld_670&&_===0||(t===jo||t===Uu)&&_>v)continue;');
  edit('filter(C=>!ts.machine.skip.includes(C.meta.id))','filter(C=>C.meta.id!=="amish-freako"&&!ts.machine.skip.includes(C.meta.id))');
  edit('t.kind==="liftDown"?this.takeLift(!1)','t.kind==="bowling"?t.sub.start(this):t.kind==="liftDown"?this.takeLift(!1)');
  edit('t.kind==="liftDown"?this.ui.setPrompt','t.kind==="bowling"?this.ui.setPrompt(g,["Y","Bowling spielen"]):t.kind==="liftDown"?this.ui.setPrompt');
  edit('if(this.pinballOpen)return this.pinballKey(t);','if(this.bowling)return this.bowling.key(t);if(this.pinballOpen)return this.pinballKey(t);');
  edit('get busy(){return this.sunflowerTicks','get busy(){return !!this.bowling||this.sunflowerTicks');
  edit('stepBar(){const t=Ae.fixedDt;','stepBar(){const t=Ae.fixedDt;if(this.bowling){this.bowling.step(t);return true}');
  edit('this.hitFx.before(),this.pongView.visible?', 'this.hitFx.before(),this.bowling?this.bowling.render(this.renderer,this.scene,this.cam.camera):this.pongView.visible?');
  edit('function Xn(a){let t=Uw.get(a);','function Xn(a){if(a==="beer")return Promise.resolve(Freako.beer(K7,new URL("./boentert.webp",import.meta.url).href));let t=Uw.get(a);');
  edit('assets/ui/items/beer.png','assets/boentert-icon.png');
  edit('beer:{label:"Bier"','beer:{label:"Böntertbräu"');
  edit('beer:"Bier"','beer:"Böntertbräu"');
  edit('green:{tint:"#2c6541",label:"BIER"','green:{tint:"#2c6541",label:"BÖNTERTBRÄU"');
  edit('glass:r,label:i==="black"','beerStyle:i==="yellow"||i==="green",angle:o,glass:r,label:i==="black"');
  edit('const f=new ep([[0,0],[.032,.005]', 'Freako.crateBeer(K7,new URL("./boentert.webp",import.meta.url).href,e,this.bottles.filter(x=>x.beerStyle).map(x=>[t.x([x.x,0]),x.y,t.z([0,x.z]),x.size,x.angle]));this.bottles=this.bottles.filter(x=>!x.beerStyle);const f=new ep([[0,0],[.032,.005]');
  for(const a of ['Bier gekauft','Bier aus dem Kühlschrank','Bier eingesammelt','Bier ${qe.beerPrice}'])src=src.replaceAll(a,a.replace('Bier','Böntertbräu'));
  return 'import * as Freako from "./freako.js?v=af16";\n'+src;
}

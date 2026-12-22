// Patch the street hooks before shipping the generated bundle. All
// replacements must occur once, so a change in the city cannot silently
// remove the vendor or its use action.
export function installWalachi(source){
  function edit(anchor, replacement){
    if(!source.includes(anchor)||source.indexOf(anchor)!==source.lastIndexOf(anchor))
      throw Error('Walachi anchor changed: '+anchor);
    source=source.replace(anchor,()=>replacement);
  }
  const street='this.scene.add(this.atms.group);';
  edit(street,street+'this.walachi=Walachi.install(K7,this,o2.bld_676,mi,()=>o3("thorsten"),Ve,()=>J0.loadAsync(Cr("assets/walachi-hirsch.glb")),()=>J0.loadAsync(Cr("assets/walachi-red-deer.glb")),()=>J0.loadAsync(Cr("assets/npcs/mfb.glb")));');
  edit('rocketHits(t,e){const s=We.hitRadius;', 'rocketHits(t,e){if(e===0&&this.walachi?.park.hit(t))return true;const s=We.hitRadius;');
  edit('onExplosion(t,e){const s=this.cam.camera.position', 'onExplosion(t,e){if(e===0)this.walachi?.park.blast(t,We.gibRadius,$s.respawn);const s=this.cam.camera.position');
  edit('s.k==="ggib"?Number.isInteger(s.i)', 's.k==="deer"?Number.isInteger(s.i)&&s.i>=0&&s.i<5&&Fl(s.p):s.k==="ggib"?Number.isInteger(s.i)');
  edit('else if(t.k==="ggib"){const s=this.guests[t.i]', 'else if(t.k==="deer"){this.walachi?.park.transform(t.i,this.blastAt.set(...t.p),$s.respawn)}else if(t.k==="ggib"){const s=this.guests[t.i]');
  const frame='this.clock+=t,this.alpha=e,';
  edit(frame,frame+'this.walachi?.update(t),');
  const use='if(this.skateNear)return this.takeSkateboard();const t=this.spot;';
  edit(use,use+'if(this.walachi?.near())return this.walachi.buy();');
  const menu='const t=this.mode==="playing"?this.spot:null,e=this.mode==="playing"&&!t?this.atmSpot:-1,';
  edit(menu,'if(this.walachi?.near())return this.promptAtm=-2,this.walachi.prompt();'+menu);
  const rotate='else if((t==="KeyQ"||t==="PadX")&&this.mode==="playing"&&this.spot?.kind==="gelato"';
  edit(rotate,'else if((t==="KeyQ"||t==="PadX")&&this.walachi?.near())this.walachi.next();'+rotate);
  return source;
}

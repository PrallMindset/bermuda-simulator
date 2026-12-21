// Patch the street hooks before shipping the generated bundle. All
// replacements must occur once, so a change in the city cannot silently
// remove either the use action or the generic shopfront exclusion.
export function installWalachi(source){
  function edit(anchor, replacement){
    if(!source.includes(anchor)||source.indexOf(anchor)!==source.lastIndexOf(anchor))
      throw Error('Walachi anchor changed: '+anchor);
    source=source.replace(anchor,()=>replacement);
  }
  edit('(t===jo||t===Uu)&&_>v','(t===jo||t===Uu||t===o2.bld_653)&&_>v');
  const street='this.scene.add(this.atms.group);';
  edit(street,street+'this.walachi=Walachi.install(K7,this,mG(),-Sr*$f,()=>o3("thorsten"),Ve);');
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

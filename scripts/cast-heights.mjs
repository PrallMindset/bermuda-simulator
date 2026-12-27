// Both the avatar loader and NPCs read these cast records. Override only
// René's copy of the shared Fox preset, leaving the other guests alone.
export function installHeights(src){
  const rene='Yu("rene","René","Alles easy.",37,6)';
  src=src.replace('I_={...'+rene+',height:1.75}', 'I_='+rene);
  const edits=[
    ['I_='+rene, 'I_={...'+rene+',height:1.83}'],
    ['model:"marlon",name:"Marlon",height:1.85,', 'model:"marlon",name:"Marlon",height:2,']
  ];
  for(const [old,next] of edits){
    if(src.includes(next)&&!src.includes(old))continue;
    if(src.includes(next)||src.split(old).length!==2)throw Error('Cast height hook changed: '+old);
    src=src.replace(old,()=>next);
  }
  return src;
}

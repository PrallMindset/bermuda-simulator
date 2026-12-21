export function installFox(src){
 function edit(a,b){
   if(src.split(a).length!==2)throw Error('Fox hook changed: '+a);
   src=src.replace(a,()=>b);
 }
 edit('a!==ys.npcs.freako&&aI.has(a)','a!==ys.npcs.freako&&a!==ys.props.bouncer&&aI.has(a)');
 edit('o.name="Vice Bürgermeister"','i.viceRig=o,o.name="Vice Bürgermeister"');
 edit('n.position.set(i.bouncer.x','i.michi=n,n.position.set(i.bouncer.x');
 edit('this.mayors.push(new rK(n,m_(this.canModel),7+this.mayors.length*13))','this.mayors.push(i.michiIdle=new rK(n,m_(this.canModel),7+this.mayors.length*13))');
 edit('this.inside=t,this.bars?.show(t)','FoxKick.enter(this,t),this.inside=t,this.bars?.show(t)');
 edit('leaveBar(){this.doorT=-1','leaveBar(){this.foxKick=null;this.foxVisit=null;this.doorT=-1');
 edit('stepBar(){const t=Ae.fixedDt;', 'stepBar(){const t=Ae.fixedDt;if(FoxKick.tick(this,t))return true;');
 edit('get busy(){return !!this.bowling','get busy(){return !!this.foxKick||!!this.bowling');
 edit('this.hitFx.before(),this.bowling?', 'this.hitFx.before(),this.foxKick&&this.inside<0?FoxKick.draw(this,K7):this.bowling?');
 return src;
}

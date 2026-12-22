export function installBravo(src){
  function hook(before,after){
    if(src.split(before).length!==2)throw Error('Taxi hook changed: '+before);
    src=src.replace(before,()=>after);
  }
  hook('const i=sX(s.pos.x,s.pos.z,(...n)=>t.clear(...n))','const i=Bravo.here(s.pos)?Bravo.rank(s.pos):sX(s.pos.x,s.pos.z,(...n)=>t.clear(...n))');
  hook('this.taxiOpen=!0,this.taxiDoor=t','Bravo.menu(this,K7,sX),this.taxiOpen=!0,this.taxiDoor=t');
  hook('if(this.taxiOpen){t==="PadLeft"', 'if(this.taxiOpen){if(Bravo.key(this,t))return;t==="PadLeft"');
  hook('taxiPick(t){this.taxiOpen','taxiPick(t){if(this.cabTrip)return;Bravo.shop(this);this.taxiOpen');
  hook('taxiBuy(t){if(!this.taxiOpen)return;', 'taxiBuy(t){if(!this.taxiOpen||this.cabTrip)return;Bravo.shop(this);');
  hook('leaveTaxi(){if(!this.taxiOpen)return;', 'leaveTaxi(){if(!this.taxiOpen)return;if(this.cabTrip){Bravo.finish(this);return}');
  hook('stepBar(){const t=Ae.fixedDt;', 'stepBar(){const t=Ae.fixedDt;if(this.cabTrip){Bravo.tick(this,t);return true}');
  hook('this.taxi?.update(Ae.fixedDt,this.taxiOpen)','this.taxi?.update(Ae.fixedDt,this.taxiOpen&&!this.cabTrip)');
  hook('this.hitFx.before(),this.foxKick','this.hitFx.before(),this.cabTrip?Bravo.draw(this):this.foxKick');
  hook('f[3]=this.dispatch.speed,f[4]=this.taxiOpen','f[3]=this.cabTrip?this.taxi.speed:this.dispatch.speed,f[4]=this.taxiOpen&&!this.cabTrip');
  hook('this.minimap.draw(this.player.pos.x','Bravo.map(this)||this.minimap.draw(this.player.pos.x');
  hook('placeAtSpawn(){this.endGifts()', 'placeAtSpawn(){this.cabHome=null;this.endGifts()');
  hook('this.cam.update(this.feet,this.physics,t);','this.cam.update(this.feet,this.physics,t);if(this.bravoBlock){Bravo.update(this,t);Bravo.clubMusic(this)}');
  hook('this.dispatch.arriving&&(w=this.dispatch.speed*3.6','(this.dispatch.arriving||this.cabTrip)&&(w=(this.cabTrip?this.taxi.speed:this.dispatch.speed)*3.6');
  hook('{model:"pippo",name:"Pippo",height:1.82,ape:!1}', '{model:"pippo",name:"Pippo",height:1.82,ape:!1},{model:"marlon",name:"Marlon",height:1.85,ape:!1}');
  hook('pippo:"assets/npcs/pippo.glb"', 'pippo:"assets/npcs/pippo.glb",marlon:"assets/npcs/marlon.glb"');
  hook('pippo:"assets/ui/title/pippo.jpg"', 'pippo:"assets/ui/title/pippo.jpg",marlon:"assets/ui/title/marlon.jpg"');
  hook('const r=this.rodach;if(r){','Bravo.marlon(this,t,n6,z0);const r=this.rodach;if(r){');
  hook('r,()=>this.sound.unlock(),{passive:!0}', 'r,()=>{this.sound.unlock();if(this.bravoBlock)Bravo.clubMusic(this,true)},{passive:!0}');
  return src;
}

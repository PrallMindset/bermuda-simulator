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
  hook('restoreLayers(t){zx(', 'restoreLayers(t){Bravo.restore(this);zx(');
  hook('if(this.walachi?.near())return this.walachi.buy();','if(Bravo.station(this))return Bravo.order(this);if(this.walachi?.near())return this.walachi.buy();');
  hook('else if((t==="KeyQ"||t==="PadX")&&this.walachi?.near())','else if((t==="KeyQ"||t==="PadX")&&Bravo.station(this)==="bar")Bravo.nextDrink(this);else if((t==="KeyQ"||t==="PadX")&&this.walachi?.near())');
  hook('updatePrompt(){if(Number.isFinite(this.snowDistance()))','updatePrompt(){if(Bravo.station(this))return this.promptAtm=-2,this.ui.setPrompt("grande",[]);if(Number.isFinite(this.snowDistance()))');
  hook('this.avatar.update(this.player,e,t),this.outfit.update(', 'this.avatar.update(this.player,e,t),Bravo.service(this,t,n6,z0,K7,ip),this.outfit.update(');
  hook('i.foe.update(n,1,t)}}step()', 'i.foe.update(n,1,t),Bravo.carry(i.foe,t,K7,ip)}}step()');
  hook('return{skate:BermudaMotion.measurePalm(i,h,x,l,M),center:l', 'return{bar:Bravo.sockets(i,l,h,x,p,M),skate:BermudaMotion.measurePalm(i,h,x,l,M),center:l');
  hook('this.atms.setModel(A),this.scene.add(this.atms.group)', 'this.atms.setModel(A),Bravo.addAtm(this,lV,A),this.scene.add(this.atms.group)');
  hook('const r=this.list[o].front;if(Math.abs(r.y-e)>1.2)continue;', 'const r=this.list[o].front;if(Math.abs(r.y-e)>1.2||this.list[o].meta.id==="bravo-grande-atm"&&!Bravo.atmFront(t,s))continue;');
  return installGrandeGuests(src);
}

// Also upgrade an already composed Pages build without reapplying the taxi hooks.
export function installGrandeGuests(src){
  // Upgrade the previous keyboard-only greeting on prebuilt copies too.
  src=src.replace('else if(t==="KeyY"||t==="KeyZ")this.greetNearby();',
    'else if(t==="KeyY"||t==="KeyZ")Bravo.station(this)?this.use():this.greetNearby();');
  src=src.replace('if(this.greetNearby())return;if(Bravo.station(this))return Bravo.order(this);',
    'if(this.greetNearby())return;if(Bravo.station(this))return Bravo.interact(this,u6);');
  const edits=[
    ['marlon:"assets/npcs/marlon.glb"', 'marlon:"assets/npcs/marlon.glb",stabo:"assets/npcs/stabo.glb",maxBravo:"assets/npcs/max-bravo.glb",louisBravo:"assets/npcs/louis-bravo.glb"'],
    ['function xo(a){return Fx(a)?', 'function xo(a){return a==="stabo"?"Stabo":a==="maxBravo"?"Max":a==="louisBravo"?"Louis":Fx(a)?'],
    ['function zb(a){return Fx(a)?', 'function zb(a){return a==="stabo"?1.8:a==="maxBravo"?1.9:a==="louisBravo"?1.6:Fx(a)?'],
    ['this.cancelSunflower(),this.drinkLock=0,this.clearDrugEffects()', 'this.cancelSunflower(),this.serving=null,this.drinkLock=0,this.clearDrugEffects()'],
    // Lift the driver's knees and angle both shins toward the pedals so his shoes clear the floor.
    ['c(e("LeftUpLeg"),e("LeftLeg"),new S(.08,-.12,1))','c(e("LeftUpLeg"),e("LeftLeg"),new S(.08,.105,1))'],
    ['c(e("LeftLeg"),e("LeftFoot"),new S(0,-1,.3))','c(e("LeftLeg"),e("LeftFoot"),new S(0,-1,1.26))'],
    ['c(e("RightUpLeg"),e("RightLeg"),new S(-.08,-.12,1))','c(e("RightUpLeg"),e("RightLeg"),new S(-.08,.105,1))'],
    ['c(e("RightLeg"),e("RightFoot"),new S(0,-1,.3))','c(e("RightLeg"),e("RightFoot"),new S(0,-1,1.26))'],
    ['i.taxi=void 0','i.cab=Bravo.Cab.state(this),i.taxi=void 0'],
    ['e.taxi=t.present?t.taxi:void 0,','e.taxi=t.present?t.taxi:void 0,e.cab=e.taxi?t.cab:void 0,'],
    ['s.taxi=r?t.taxi:void 0,','s.taxi=r?t.taxi:void 0,s.cab=s.taxi?Bravo.Cab.decode(t.cab):null,'],
    ['if(d.taxi?.[4])f.root.visible','if(d.cab||d.taxi?.[4])f.root.visible'],
    ['e.hide(),this.scene.remove(e.group),this.idleTaxis.push(e)','Bravo.Cab.release(K7,e),e.hide(),this.scene.remove(e.group),this.idleTaxis.push(e)'],
    ['this.hitFx.before(),this.cabTrip?', 'this.hitFx.before(),Bravo.Cab.peers(this,K7,t),this.cabTrip?'],
    ['this.hitFx.after(),this.trails','Bravo.Cab.restore(this),this.hitFx.after(),this.trails'],
    ['Gs={order:["punch","kick","rose"','Gs={order:["punch","kick","spray","rose"'],
    ['names:{punch:"Punch",kick:"Kick",bazooka:', 'names:{punch:"Punch",kick:"Kick",spray:"Spraydose",bazooka:'],
    ['t.walkmanOn=this.walkmanOn,t}nextItem','t.walkmanOn=this.walkmanOn,t.spray=this.avatar.current==="rene"?1:0,t}nextItem'],
    ['return s===null?null:t==="phone"?e.arrival','return s===null?null:t==="spray"?"∞":t==="phone"?e.arrival'],
    ['function Xf(a){return a==="phone"?','function Xf(a){return a==="spray"?Bravo.Reno.icon:a==="phone"?'],
    ['if(this.tourMenu?.active)return this.tourKey(t);','if(this.tourMenu?.active)return this.tourKey(t);if(this.reno?.local&&this.mode==="playing"&&t!=="Escape"&&t!=="PadStart")return;'],
    ['t==="PadB"&&(this.spot?.kind==="counter"','t==="PadB"&&this.inv.selected!=="spray"&&(this.spot?.kind==="counter"'],
    ['nextItem(t=1){return this.mode!=="playing"','nextItem(t=1){return this.reno?.local||this.mode!=="playing"'],
    ['const t=this.inv.ensure(this.itemCounts());p2(t)?','const t=this.inv.ensure(this.itemCounts());t==="spray"?Bravo.Reno.use(this,K7):p2(t)?'],
    ['t.busy||n||this.sunflowerTicks>0||qn(this.avatar.root)','t.busy||n||this.reno?.local||this.sunflowerTicks>0||qn(this.avatar.root)'],
    ['this.vodkaBottleTicks>0&&!this.avatar.held','this.vodkaBottleTicks>0&&c!=="spray"&&!this.avatar.held'],
    ['this.updateDuel(t);for(const K of this.gifts)K.apply();','this.updateDuel(t);for(const K of this.gifts)K.apply();Bravo.Reno.update(this,t,K7,ip,Bravo.arm);'],
    ['toTitle(){this.tourMenu?.close();','toTitle(){Bravo.Reno.clear(this);this.tourMenu?.close();'],
    ['s.k==="fire"?Fl(s.p)&&Fl(s.d):','s.k==="reno"?Bravo.Reno.valid(s):s.k==="fire"?Fl(s.p)&&Fl(s.d):'],
    ['onNetEvent(t,e){if(t.k==="fire")','onNetEvent(t,e){if(t.k==="reno")return Bravo.Reno.receive(this,t,e,K7);if(t.k==="fire")'],
    ['guestNear(){let t=null,e=1/0;for(const s of this.guests){if(!this.sameSpace(s)||s.cur.state==="down"||s.gone||Math.abs(s.worldPos(this.tmpGuest).y-this.player.feetY)>f6.floorTolerance)continue;const i=s.dist(this.player.pos.x,this.player.pos.z),n=s.cfg.talkRadius;i<n&&(!this.spot||i<n*.6)&&i<e&&(t=s,e=i)}return t}',
     'guestNear(){return Bravo.Talk.near(this,Bravo.inGrande(this),Bravo.station(this),xo,De.list)}greetNearby(){const t=this.guestNear();if(!t)return false;Bravo.Talk.greet(this,t,u6,od,Ds.talkGap);return true}'],
    ['const e=b2(t.name);e&&this.sound.voice(e)}talkToBartender','Bravo.Talk.play(this,t.name,u6)}talkToBartender'],
    ['const t=this.spot;if(Bravo.station(this))return Bravo.order(this);',
     'const t=this.spot;if(this.greetNearby())return;if(Bravo.station(this))return Bravo.interact(this,u6);'],
    ['return this.enterCar(this.carSpot);const e=this.guestNear();if(e&&!this.duel.fighter.busy)return this.talkToGuest(e);if(!t&&!this.duel.fighter.busy)',
     'return this.enterCar(this.carSpot);if(!t&&!this.duel.fighter.busy)'],
    ['else if(t==="KeyE"||t==="PadY")this.use();',
     'else if(t==="KeyE"||t==="PadY")this.use();else if(t==="KeyY"||t==="KeyZ")Bravo.station(this)?this.use():this.greetNearby();'],
    ['updatePrompt(){if(Bravo.station(this))',
     'updatePrompt(){const person=this.guestNear();if(this.grandePanel)this.grandePanel.hidden=!!person;if(person)return this.promptAtm=-2,this.ui.setPrompt("person:"+person.key+person.name,["Y","Mit "+person.name+" reden"]);if(Bravo.station(this))'],
    [':0,i=this.mode==="playing"&&!this.busy?this.guestNear():null;if(i)return this.promptAtm=-2,this.ui.setPrompt(`npc${i.bar}-${i.name}`,["Y",`Mit ${i.name} reden`]);',
     ':0;/* person prompt handled above */'],
    ['this.pedestrians?.update(t,this.inside<0,this.player.pos.x,this.player.pos.z);',
     'this.pedestrians?.update(t,this.inside<0,this.player.pos.x,this.player.pos.z,Bravo.Talk.pedestrian(this));'],
    ['if(!i)return this.ui.toast("Smirnow · Hol dir etwas aus der Vitrine!");',
     'if(!i)return s.nod(),this.sound.voice("voiceSmirnow"),this.ui.toast("Smirnow · Hol dir etwas aus der Vitrine!");'],
    ['if(FoxKick.tick(this,t))return true;', 'if(Bravo.Eject.tick(this,t,Bravo.inGrande(this))||FoxKick.tick(this,t))return true;'],
    ['get busy(){return !!this.foxKick', 'get busy(){return !!this.grandeKick||!!this.foxKick'],
    ['leaveBar(){this.foxKick=null;', 'leaveBar(){this.grandeKick=null;this.foxKick=null;'],
    ['useItem(){if(this.mode!=="playing"', 'useItem(){if(this.grandeKick||this.mode!=="playing"'],
    ['if(t==="PadStart"&&this.mode==="playing"&&!this.busy)return this.pause();',
     'if(this.grandeKick&&this.mode==="playing"){if(t==="PadStart"||t==="Escape"&&!this.input.locked)this.pause();return}if(t==="PadStart"&&this.mode==="playing"&&!this.busy)return this.pause();'],
    ['this.cabTrip?Bravo.draw(this):this.foxKick', 'this.cabTrip?Bravo.draw(this):this.grandeKick?.ready?Bravo.Eject.draw(this,K7):this.foxKick'],
    ['this.ui.setFade(this.doorT<0', 'this.ui.setFade(this.grandeKick?this.grandeKick.fade:this.doorT<0'],
    ['this.weatherFx.update(this.weather.now,this.cam.camera.position,this.inside<0&&this.mode!=="title",t,A);',
     'this.weatherFx.update(this.weather.now,this.cam.camera.position,this.inside<0&&this.mode!=="title",t,A);Bravo.shelter(this);'],
    ['rain:this.weatherFx.rainLevel(this.inside<0)', 'rain:this.weatherFx.rainLevel(this.inside<0&&!Bravo.inGrande(this))'],
    ['if(l==="respawn")this.placeAtSpawn()', 'if(l==="respawn")Bravo.respawn(this)'],
    ['o=(n.length?n:i)[Math.floor(Math.random()*(n.length?n:i).length)]',
     'o=Bravo.here(s.pos)?Bravo.localDrop(s.pos):(n.length?n:i)[Math.floor(Math.random()*(n.length?n:i).length)]'],
    ['.find(m=>m.id===this.ponyRide&&m.fx&2048&&!m.dead)',
     '.find(m=>m.id===this.ponyRide&&m.fx&2048&&!m.dead&&Bravo.here(m.feet)===Bravo.here(this.player.pos))'],
    ['if(this.overlay.visible&&this.mode==="playing"){if(t==="F5")',
     'if(this.overlay.visible&&this.mode==="playing"&&!Bravo.here(this.player.pos)){if(t==="F5")'],
    ['Bravo.service(this,t,n6,z0,K7,ip)', 'Bravo.service(this,t,n6,z0,K7,ip,bd,ns.browsing.customers,pr)'],
    ['uh.find(t=>t.model===a)?.name??ya.list', 'uh.find(t=>t.model===a)?.name??ns.browsing.customers.find(t=>t[0]===a)?.[1].split(" ")[0]??ya.list'],
    ['uh.find(t=>t.model===a)?.height??ya.list', 'uh.find(t=>t.model===a)?.height??ns.browsing.customers.find(t=>t[0]===a)?.[2]??ya.list'],
    ['function fW(a){return uh.some', 'function fW(a){return pr(a)&&ns.browsing.customers.some(t=>t[0]===a)||uh.some']
  ];
  for(const [old,next] of edits){
    if(src.includes(next))continue;
    // Schwabing adds a wave to this same greeting on composed builds.
    if(next.includes('Bravo.Talk.greet')&&src.includes(next.replace('Bravo.Talk.greet','this.avatar.salute=1;Bravo.Talk.greet')))continue;
    if(next.includes('Bravo.Talk.greet')&&src.includes(next.replace('Bravo.Talk.greet','this.avatar.salute=1;Bravo.pairHello(this,t,Ds.talkGap)||Bravo.Talk.greet')))continue;
    if(src.split(old).length!==2)throw Error('Bravoville hook changed: '+old);
    src=src.replace(old,()=>next);
  }
  return src;
}

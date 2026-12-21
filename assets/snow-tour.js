// Own only the static scenery. Avatars, effects, replay rig and environment
// are retained when changing venue, including the original practice hall.
function snowSwapRace(id) {
  const race=SnowTour.set(id);
  if(id===this.courseId)return;
  const previous=this.scene, next=new bl();
  next.environment=previous.environment;
  next.environmentIntensity=previous.environmentIntensity;
  const sky=race?new SnowStage(next,race):(J5(next,true),new PH(next));
  this.courseId=id;
  this.scene=next;
  this.sky=sky;
  next.add(this.world,this.rivalsRoot);
  const old=new Set();
  previous.traverse(n=>{
    if(n.isInstancedMesh)old.add(n);
    if(n.geometry)old.add(n.geometry);
    if(n.material)for(const m of Array.isArray(n.material)?n.material:[n.material]){
      old.add(m);
      if(m.map)old.add(m.map);
    }
  });
  for(const item of old)item.dispose();
  previous.clear();
  this.lightTrails?.clear();
}

// The door keeps its original world checks. Changes within a run are allowed
// only at the start and the results screen, while simulation is stationary.
class SnowDesk {
  openTour(){
    if(this.tourMenu?.active)return;
    const menu=this.tourMenu??=SnowSelect(this.sound);
    SnowTour.read();
    let choice=this.snow?.courseId;
    if(choice==null){
      try{choice=Number(localStorage.getItem('bermuda-tour-venue'))}catch{}
    }
    this.tourPress={};
    this.input.holdA();
    this.input.board?.reset();

    this.touch?.update(false);
    // The Y edge is dispatched before stick direction in a pad poll.
    const held=this.tourDirections(),pad=this.input.pad();
    if(pad){
      const down=i=>!!pad.buttons[i]?.pressed;
      held.left||=down(14)||pad.axes[0]<=-As.padMenuOn;
      held.right||=down(15)||pad.axes[0]>=As.padMenuOn;
      held.up||=down(12)||pad.axes[1]<=-As.padMenuOn;
      held.down||=down(13)||pad.axes[1]>=As.padMenuOn;
      held.accept||=down(0)||down(9);
      held.back||=down(1);
    }
    menu.open(SnowTour.list,SnowTour.list[choice]?choice:0,held);
    if(document.pointerLockElement)document.exitPointerLock();
  }
  tourKey(code){
    // Latch taps that would otherwise be missed between two frames.
    const action={
      KeyA:'left',ArrowLeft:'left',PadLeft:'left',
      KeyD:'right',ArrowRight:'right',PadRight:'right',
      KeyS:'down',ArrowDown:'down',PadDown:'down',
      KeyW:'up',ArrowUp:'up',PadUp:'up',
      Enter:'accept',Space:'accept',PadA:'accept',PadStart:'accept',
      Escape:'back',PadB:'back',KeyQ:'back'
    }[code];
    if(action)this.tourPress[action]=true;
  }
  tourDirections(){
    const input=this.input,keys=input.keys,key=this.tourPress;
    return {
      left:key.left||keys.has('KeyA')||keys.has('ArrowLeft')||input.padDir<0,
      right:key.right||keys.has('KeyD')||keys.has('ArrowRight')||input.padDir>0,
      up:key.up||keys.has('KeyW')||keys.has('ArrowUp')||input.padV<0,
      down:key.down||keys.has('KeyS')||keys.has('ArrowDown')||input.padV>0,
      accept:key.accept||keys.has('Enter')||keys.has('Space')||input.padA||input.padStart,
      back:key.back||keys.has('Escape')||input.padB
    };
  }
  drawTour(dt){
    const input=this.input;
    input.consumeLook(dt,this.look);
    const result=this.tourMenu.tick(this.tourDirections(),dt);
    this.tourPress={};
    if(result==null)return;
    this.tourMenu.close();
    if(this.touch?.update(true))this.resize();
    this.input.board?.reset();
    this.input.holdA();
    if(result>=0){
      this.startTour(result);
      try{localStorage.setItem('bermuda-tour-venue',String(result))}catch{}
    }
    if(!this.opts.test&&!input.locked)this.lockPointer();
  }
  startTour(id){
    const choice=SnowTour.set(id);
    this.waitForWalkRelease=true;
    this.input.holdA();
    this.input.board?.reset();
    const snow=this.snow??=new jH();
    snow.swapRace(id);
    this.snowHud.fastest=choice?SnowTour.list[id].best:0;
    if(!choice)try{this.snowHud.fastest=Number(localStorage.getItem(nv))||0}catch{}
    snow.scene.environment=this.scene.environment;
    snow.scene.environmentIntensity=this.scene.environmentIntensity;
    this.duel.inSnow=true;
    if(snow.active)snow.restart(true);
    else snow.enter(this.avatar);
    this.snowHud.show(true);
  }
}

// The save caption has its own line. While a title dialog is open, a pad
// press must not also kick off a new game or change the selected rider.
function improveTitle(source) {
  const changes=[
    ['i&&(s.textContent=`Weiter · ${t.found.length}/${e} · ${j1(t.timeMs)}`)',
     'vt("continue-progress").textContent=i?t.found.length+"/"+e+" · "+j1(t.timeMs):""'],
    ['showCodeWin(t){if(vt("codewin").hidden=!t',
     'showCodeWin(t){vt("title").toggleAttribute("inert",t);if(!t&&this.titleShown)vt("btn-lobby").focus({preventScroll:true});if(vt("codewin").hidden=!t'],
    ['show(t){vt("loading").hidden=t!=="loading"',
     'show(t){if(t!=="title"){if(this.codeWinOpen)this.showCodeWin(false);vt("help").hidden=true;vt("btn-help").setAttribute("aria-expanded","false")}vt("loading").hidden=t!=="loading"'],
    ['const s=this.mode==="title"&&this.ui.titleShown;',`const s=this.mode==="title"&&this.ui.titleShown;
      if(s&&this.ui.codeWinOpen){
        if(t==="Escape"||t==="PadB")this.ui.showCodeWin(false);
        else if(t==="PadA"){
          this.input.holdA();
          (document.activeElement===vt("lobby-close")?vt("lobby-close"):vt("lobby-join")).click();
        }
        return;
      }
      if(s&&!vt("help").hidden){
        if(t==="Escape"||t==="PadB")vt("btn-help").click();
        if(t==="PadUp"||t==="ArrowUp")vt("help").scrollTop-=80;
        if(t==="PadDown"||t==="ArrowDown")vt("help").scrollTop+=80;
        return;
      }`]
  ];
  for(const [a,b] of changes){
    if(source.indexOf(a)<0||source.indexOf(a)!==source.lastIndexOf(a))throw Error('Missing title anchor '+a);
    source=source.replace(a,()=>b);
  }
  return source;
}

export function improveTourRuntime(source,menu) {
  function edit(a,b) {
    if(source.indexOf(a)<0 || source.indexOf(a)!==source.lastIndexOf(a))throw Error('Missing tour anchor '+a);
    source=source.replace(a,()=>b);
  }
  // Venue IDs -3 to -8 extend the existing packet. A host in town needs to
  // validate a longer remote race without sharing its active geometry.
  edit('a.alpine?-2:a.spot','a.alpine?SnowTour.room:a.spot');
  edit('i.alpine?-2:i.spot','i.alpine?SnowTour.room:i.spot');
  edit('a[1]>=-2&&a[1]<Pt.ramps.length','a[1]>=-2-SnowTour.list.length&&a[1]<SnowTour.practiceSpots');
  edit('a[4]<=Pt.length+1','a[4]<=(SnowTour.list[-3-a[1]]?.length??SnowTour.lengthLimit)+1');
  edit('this.alpine=packet[1]===-2','this.alpine=packet[1]<=-2');
  edit('get zone(){return Math.min(2,Math.floor(this.s/(Pt.length/3)))}','get zone(){return this.s<is.gates[0]?0:this.s<is.gates[1]?1:2}');
  edit('class jH{lightTrails;',snowSwapRace.toString()+'\nclass jH{courseId=SnowTour.current?.index??-1;swapRace=snowSwapRace;rivalsRoot=new ot;lightTrails;');
  edit('this.scene.add(this.world);for(let t=0;t<5;t++)this.pack.push(new sv(this.scene))',
    'this.scene.add(this.world,this.rivalsRoot);for(let t=0;t<5;t++)this.pack.push(new sv(this.rivalsRoot))');
  // D-pad up from a race sends us to the training hall. Tour ramps
  // outnumber the hall's ramps, so use the destination for its start index.
  edit('nearestSpot(){if(this.ready)return Pt.ramps.length-1;',
    'nearestSpot(){if(this.ready)return SnowTour.practiceSpots-1;');
  edit('restart(t=this.run.alpine,e=t?-1:this.run.spot){this.guide=',
    'restart(t=this.run.alpine,e=t?-1:this.run.spot){SnowTour.set(t?this.courseId:-1);this.onlineCount=0;for(const g of this.guests)g.hide();for(const p of this.peers){p.id="";p.pose.id=""}this.guide=');
  edit('leave(t,e){this.active=!1,this.guide=this.jumpTap=','leave(t,e){SnowTour.set(-1);this.active=!1,this.guide=this.jumpTap=');
  const controls=SnowDesk.toString();
  edit('class wu{',menu.toString()+'\nclass wu{'+controls.slice(controls.indexOf('{')+1,controls.lastIndexOf('}'))+'\n');
  edit('this.snow??=new jH,this.snow.scene.environment=this.scene.environment,this.snow.scene.environmentIntensity=this.scene.environmentIntensity,this.duel.inSnow=!0,this.snow.enter(this.avatar),this.snowHud.show(!0)','this.openTour()');
  edit('onKey(t){if(this.opts.test||(this.sound.unlock()', 'onKey(t){if(this.tourMenu?.active)return this.tourKey(t);if(this.opts.test||(this.sound.unlock()');
  edit('if(!i.active&&(t==="KeyF"||t==="PadDpadDown"))this.snow.guide=', 'if(!i.active&&(this.snow.run.ready||this.snow.run.done)){if(t==="KeyM"||t==="PadLB")return this.openTour();if(t==="KeyL"||t==="PadX")return this.startTour(-1)}if(!i.active&&(t==="KeyF"||t==="PadDpadDown"))this.snow.guide=');
  edit('fixedStep(){if(this.mode!=="playing")return;if(this.stepGifts()', 'fixedStep(){if(this.tourMenu?.active||this.mode!=="playing")return;if(this.stepGifts()');
  edit('render(t,e){for(const K of this.gifts)', 'render(t,e){if(this.tourMenu?.active)return this.drawTour(t);for(const K of this.gifts)');
  edit('!this.input.locked&&this.mode==="playing"&&!this.opts.test&&!this.pong.active','!this.tourMenu?.active&&!this.input.locked&&this.mode==="playing"&&!this.opts.test&&!this.pong.active');
  edit('toTitle(){this.cancelSunflower();','toTitle(){this.tourMenu?.close();this.cancelSunflower();');
  edit('"Snowboard · Alpenglühen"','"Snowboard · Snow Tour"');
  edit('save(t){if(!(t.spot>=0))if(t.alpine){','save(t){if(t.alpine&&SnowTour.current){this.fastest=SnowTour.finish(t.time,t.score);return}if(!(t.spot>=0))if(t.alpine){');
  edit('o?"ALPENGLÜHEN":t.spot>=0','o?(SnowTour.current?.name.toUpperCase()??"ALPENGLÜHEN"):t.spot>=0');
  edit('"6 RIDER   /   1,8 KM   /   3 SEKTOREN"','"6 RIDER   /   "+(Pt.length/1000).toLocaleString("de-DE")+" KM   /   3 SEKTOREN"');
  edit('t.done?"P / B   STADT":f?', 't.done?"M / LB   STRECKEN    •    P / B   STADT":f?');
  edit('o?"K / Y   TRAINING IN DER HALLE":"K / Y   ALPENRENNEN"','o?"K / Y   HALLE    •    M / LB   STRECKEN":"K / Y   RENNEN    •    M / LB   STRECKEN"');
  edit('t.ready?f?"F / D-Pad ↓ · Trickliste      P / B · Stadt":"T / D-Pad ↑ · Schanzenwahl      F / D-Pad ↓ · Trickliste      P / B · Stadt"', 't.ready?f?"F / D-Pad ↓ · Trickliste      P / B · Stadt":"T / D-Pad ↑ · Schanzen      F / D-Pad ↓ · Tricks      L / X · Alpenglühen      P / B · Stadt"');
  edit('"RB / O an der roten Rail halten"','"RB / O an der Rail halten"');
  // Afterlift, 144 bpm. Reuse the game's music bus and song resume position.
  // Never compete with a Walkman stream or load music for a muted listener.
  edit('sI={voiceVice1:', 'sI={tourAir:"assets/tour/afterlift.mp3",voiceVice1:');
  edit('playing:xt,speed:K.speed*.24', 'tourSong:!this.walkmanOn&&K.alpine&&!!SnowTour.current,playing:xt,speed:K.speed*.24');
  edit('const c=t.inBar&&!t.jukebox?Ds.barSongs[t.barId]:void 0;',
    'const c=t.tourSong&&this.levels.music>0?{id:"tourAir",volume:.17}:t.inBar&&!t.jukebox?Ds.barSongs[t.barId]:void 0;');
  edit('selectCharacter(t){document.querySelectorAll(".char").forEach(n=>{', 'selectCharacter(t){const cards=document.querySelectorAll(".char");cards.forEach((n,j)=>{if(n.dataset.id===t)vt("title-count").textContent=String(j+1).padStart(2,"0")+" / "+cards.length;');
  edit('show(t){ri("hud").hidden=t,ri("snow").hidden=!t,ri("btn-restart")', 'show(t){if(t){const path=ri("sn-path");for(let i=0;i<2;i++)path.style.setProperty("--split"+(i+1),100*is.gates[i]/Pt.length+"%")}ri("hud").hidden=t,ri("snow").hidden=!t,ri("btn-restart")');
  return improveTitle(source);
}

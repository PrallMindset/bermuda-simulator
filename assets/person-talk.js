// The directional voice controls keep their own bindings. Conversations use
// the same clips, plus the recordings of the four non-playable speakers.
const staffVoices={
  Michi:'voiceMayorEntry',Vizebürgermeister:['voiceVice1','voiceVice2','voiceVice3','voiceVice4'],
  Smirnow:'voiceSmirnow',Taxifahrer:'voiceTaxi'
};
const labels={
  door:'Michi','vice-door':'Vizebürgermeister',bar:'Gunman',taxi:'Taxifahrer',
  smirnow:'Smirnow',mfb:'MFB',staff:'Bath On Clouds',dealer:'Croupier'
};
const greetings=['Servus!','Na, alles gut?','Hey, wie geht’s?','Grüß dich!'];
export function play(g,name,voices){
  const set=voices[name]??staffVoices[name];
  if(!set)return false;
  const all=typeof set==='string'?[set]:Object.values(set).filter(Boolean);
  if(!all.length)return false;
  const last=g.lastReplyClip?.get(name);
  const choices=all.length>1?all.filter(key=>key!==last):all;
  const clip=choices[Math.floor(Math.random()*choices.length)];
  (g.lastReplyClip??=new Map()).set(name,clip);
  g.sound.voice(clip);
  return true;
}

function model(g,n){
  if(n.guest)return n.guest.cfg.model;
  const [kind,a,b]=n.key.split(':');
  switch(kind){
    case 'regular':return g.regular.model;
    case 'ped':return g.pedestrians.list.find(p=>p.slot===+a)?.id;
    case 'walk':return g.strollers[a].d.modelAt(+b);
    case 'dance':return g.dancers.modelAt(+a);
    case 'king':return 'lineking';
    case 'russian':return ['smirnow','alexej','ivan'][a];
    case 'shop':case 'bravo':return a;
    default:return kind;
  }
}
// These shops keep their cast in their own scene groups. Avoid traversing
// the whole room on each frame while the characters load.
const shopCast=new WeakMap();
function shopPeople(bar){
  const room=bar.room;
  let cast=shopCast.get(room);
  if(!cast||cast.size!==room.children.length){
    const names=bar.gelato?['Jeremy','Nico','Jona']:['Robert'];
    cast={size:room.children.length,people:room.children.filter(o=>names.includes(o.name))};
    shopCast.set(room,cast);
  }
  return cast.people;
}

// Use the very same selection for the Y prompt and the button press.
export function near(g,grande,station,display,dancers){
  if(station)return;
  const p=g.player;
  if(g.mode!=='playing'||g.busy||g.duel.fighter.busy||g.duel.fighter.dead||
     g.avatar.gone||g.avatar.knock?.active||g.serving||p.skating||p.flying||
     g.sitAt||g.ponyRide||g.ponyNear||g.skateNear||g.cars?.driving>=0||g.ride.car>=0)return;
  const bar=g.bars?.list?.[g.inside],spot=g.spot?.kind;
  const counter=g.walachi?.near();
  const overlap=station||counter||spot||g.atmSpot>=0||g.cigSpot>=0||g.taxiSpot>=0||g.carSpot>=0;
  const yaw=Number.isFinite(g.cam.yaw)?g.cam.yaw+Math.PI:p.facing;
  const fx=Math.sin(yaw),fz=Math.cos(yaw);
  const x=p.pos.x,y=p.feetY,z=p.pos.z;
  let best,score=Infinity;
  function consider(key,root,pos,target,id,label){
    if(!root||root===g.avatar.root||!pos)return;
    const dx=pos.x-x,dz=pos.z-z,d2=dx*dx+dz*dz;
    if(d2>(grande?2.45**2:2.05**2)||Math.abs(pos.y-y)>1.25)return;
    for(let o=root;o;o=o.parent)if(!o.visible)return;
    const d=Math.sqrt(d2),dot=d<.05?1:(dx*fx+dz*fz)/d;
    // At a door or till, looking away from a bystander restores the usual
    // action. Always let the cashiers handle an outstanding purchase.
    if(overlap&&(dot<.925||d>1.55))return;
    if(!overlap&&dot<.12&&d>.95)return;
    if(spot==='cashier'&&g.basket.length)return;
    // At the Fox choose a particular doorman only on a direct look.
    // Looking down the middle must still open the normal entrance dialogue.
    if(spot==='enter'&&(key.startsWith('door:')||key.startsWith('vice-door:'))&&dot<.965)return;
    if(spot==='counter'&&key.startsWith('bar:'))return;
    if(g.taxiSpot>=0&&key==='taxi')return;
    const weight=d*.32+(1-dot)*4;
    if(weight>=score)return;
    // Trace over tables, ending just before the person's own collider.
    if(d>.5&&g.physics.castRay({x,y:y+1.5,z},{x:dx/d,y:0,z:dz/d},d-.45)>=0)return;
    score=weight;best={key,target,id,name:label};
  }
  for(const n of g.npcTargets){
    if(!n.here||n.down||n.key.startsWith('cat:')||(n.key.startsWith('bravo:')&&!!n.patio===!!grande))continue;
    // These NPCs have their own Y interaction, including a handover.
    if(n.key==='bravo:stabo'||n.key==='bravo:marlon'||n.key==='bravo:maxBravo'||n.key==='bravo:louisBravo')continue;
    consider(n.key,n.root,n.feet(g.tmpGuest),n);
  }
  for(const peer of g.duel.shown){
    if(peer.dead||peer.inCar||peer.foe.gone||peer.knock?.active)continue;
    consider('player:'+peer.id,peer.foe.root,peer.feet,null,peer.foe.wanted||peer.foe.current);
  }
  if(g.inside<0&&g.walachi?.root.visible){
    const w=g.walachi;
    if(w.seller)consider('walachi:seller',w.seller.root,w.seller.root.getWorldPosition(g.tmpGuest),null,'thorsten');
    if(w.guest)consider('walachi:guest',w.guest.root,w.guest.root.getWorldPosition(g.tmpGuest),null,'mfb');
  }
  if(bar?.mina||bar?.gelato)for(const o of shopPeople(bar)){
    consider('shopstaff:'+o.name,o,o.getWorldPosition(g.tmpGuest),null,o.name.toLowerCase(),o.name);
  }
  if(!best)return;
  const n=best.target,id=best.id??model(g,n);
  if(!id)return;
  const name=best.name??n?.guest?.name??labels[id]??dancers.find(d=>d.id===id)?.name??display(id);
  return {key:best.key,id,name,guest:n?.guest};
}

export function greet(g,person,voices,lines,gap){
  if(person.guest)return g.talkToGuest(person.guest);
  const {key,name,id}=person,now=g.clock;
  if(g.personReply?.key===key&&now-g.personReply.start<gap)return;
  g.personReply={key,id,start:now,until:now+2.35};
  if(id==='smirnow')g.bars.list[g.inside].russian.nod();
  if(id==='robert')g.bars.list[g.inside].mina.cashier.paid();
  if(play(g,name,voices))return;
  const line=lines.find(a=>a.model===id)?.line??greetings[Math.floor(Math.random()*greetings.length)];
  g.ui.toast(name+' · '+line);
}
export function listening(g){
  const r=g.personReply;
  return r&&g.clock>=r.start&&g.clock<r.until?r:null;
}
export function pedestrian(g){
  const r=listening(g);
  return r?.key.startsWith('ped:')?r.id:'';
}

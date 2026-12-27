import {createFront} from './amon-front.js?v=fd822b7a75eb'
import {createHall} from './amon-hall.js?v=ff8c45530cee'
import {startMatch,warmContacts} from './amon-match.js?v=543e77ffd4f4'
import {join,presence,valid,receive,drop} from './amon-net.js?v=c51a505ed09f'
export {valid,receive,drop}

const url=name=>new URL('./'+name,import.meta.url).href
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const tables=[-3.6,3.6]
const pi=Math.PI

export function mount(g,T,kit){
  const door=g.amonDoor=createFront(T,g.scene,url)
  g.amonKit={T,...kit}
  g.physics.addBox(door.x-Math.sin(door.yaw)*1.05,1.6,door.z-Math.cos(door.yaw)*1.05,9.33,1.45,.23,door.yaw)
}
export function near(g){
  const d=g.amonDoor,p=g.player
  return !!d&&g.mode==='playing'&&g.inside<0&&!g.busy&&!p.skating&&!p.flying&&!g.sitAt&&
    !g.ponyRide&&!g.isPony&&!g.snow?.active&&g.ride.car<0&&(g.cars?.driving??-1)<0&&
    Math.abs(p.feetY-d.y)<1.4&&Math.hypot(p.pos.x-d.x,p.pos.z-d.z)<2.33
}
// The regular game still starts at the Fox. The shared link uses the club door.
export function arrive(g){
  const d=g.amonDoor
  if(!d||new URLSearchParams(location.search).get('club')!=='amon')return false
  const x=d.x+Math.sin(d.yaw)*.65,z=d.z+Math.cos(d.yaw)*.65
  g.player.teleport(x,g.groundAt(x,z)+.04,z,false)
  g.player.facing=d.yaw+pi;g.cam.yaw=d.yaw;g.cam.pitch=.16;g.cam.snap()
  enter(g)
  return true
}
function interior(kit,swani){
  const {T}=kit,scene=new T.Scene(),root=new T.Group(),people=new T.Group()
  scene.add(root,people)
  scene.background=new T.Color(0x0b1629)
  scene.fog=new T.Fog(0x192f4c,16,40)
  const hall=createHall(T,root,url,kit.beer)
  if(swani)hall.addSwani(swani)
  else kit.load(url('props/swani.glb')).then(m=>hall.addSwani(m.scene)).catch(e=>console.warn('Fox-Glas',e))
  kit.load(url('amon-penguin.glb')).then(m=>hall.addPenguin(m.scene)).catch(e=>console.warn('Pinguin',e))
  const c=document.createElement('canvas');c.width=c.height=64
  const q=c.getContext('2d'),r=q.createRadialGradient(32,32,1,32,32,32)
  r.addColorStop(0,'rgba(3,10,22,.58)');r.addColorStop(1,'rgba(3,10,22,0)')
  q.fillStyle=r;q.fillRect(0,0,64,64)
  const shadow=new T.Mesh(new T.PlaneGeometry(.96,.72),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}))
  shadow.rotation.x=-pi/2
  return {scene,root,people,hall,shadow,camera:new T.PerspectiveCamera(54,1,.04,65)}
}
function person(kit,x,z){
  const pos=new kit.T.Vector3(x,kit.height/2,z)
  return {pos,prev:pos.clone(),state:'idle',speed:0,facing:pi}
}
function move(src,x,z,dt){
  const {pos,prev}=src
  prev.copy(pos)
  pos.x=clamp(x,-7.65,7.65)
  pos.z=clamp(z,-6.56,6.53)
  for(const cx of tables){
    const dx=pos.x-cx,dz=pos.z
    if(Math.abs(dx)<1.05&&Math.abs(dz)<1.66){
      if(Math.abs(prev.x-cx)>=1.05)pos.x=cx+Math.sign(dx)*1.05
      else pos.z=Math.sign(dz)*1.66
    }
  }
  src.speed=Math.hypot(pos.x-prev.x,pos.z-prev.z)/Math.max(.001,dt)
  src.state=src.speed>.12?(src.speed>3.1?'run':'walk'):'idle'
  if(src.speed>.12)src.facing=Math.atan2(pos.x-prev.x,pos.z-prev.z)
}
function follow(camera,src,yaw,tilt,canvas){
  const aspect=(canvas.clientWidth||innerWidth)/Math.max(1,canvas.clientHeight||innerHeight)
  const fov=aspect<1?74:58
  if(camera.aspect!==aspect||camera.fov!==fov){
    camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix()
  }
  const {x,z}=src.pos,s=Math.sin(yaw),c=Math.cos(yaw)
  const reach=clamp((6.82-z)/Math.max(.001,c),.14,3.4)
  const shoulder=.58*clamp((reach-.7)/1.1,0,1)
  camera.position.set(x+s*reach+c*shoulder,1.65+reach*.26+tilt,z+c*reach-s*shoulder)
  camera.position.z=Math.min(6.88,camera.position.z)
  camera.lookAt(x-s*2.35+c*shoulder,1.12-tilt,z-c*2.35-s*shoulder)
  return reach>.93
}

const css=`
body.amon-inside :is(#hud,#trails,#fade,#minimap,#love,#tunnel,#dimtunnel,#speedlines,#gta){display:none!important}
body.amon-inside canvas#game{height:100%!important;touch-action:none;image-rendering:auto!important}
#icehall{position:fixed;inset:0;pointer-events:none;z-index:101;color:#fff4d5;font:700 15px/1.26 system-ui,sans-serif;user-select:none;touch-action:none}
#icehall [hidden],#icehall[hidden]{display:none!important}
#icehall button{appearance:none;pointer-events:auto;font:inherit;cursor:pointer;color:inherit;background:#0b1c34ef;border:1px solid #fff4d55c;border-radius:10px;padding:12px 17px;box-shadow:0 4px 16px #030e2450}
#icehall button:hover,#icehall button:focus-visible,#icehall button.on{background:#bd252a;color:white;border-color:#ffc866}
#icehall header{margin: max(14px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right));display:flex;align-items:center;justify-content:space-between}
#icehall header b{color:#ffd27c;font-size:17px;border-radius:9px;padding:10px 16px;background:#091831e8}
#icehall aside{position:absolute;bottom:max(28px,6%);width:100%;text-align:center;display:grid;justify-items:center;gap:7px}
#icehall aside span{font-size:13px;background:#071731dc;border-radius:8px;padding:9px 14px;max-width:84vw}
#icehall aside button{border-left:4px solid #ffbc57}
#icehall section{pointer-events:auto;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(360px,88vw);padding:20px;box-sizing:border-box;border:1px solid #f3bb6a;border-radius:16px;background:linear-gradient(145deg,#142c4cfa,#09152afa);box-shadow:0 18px 70px #0008;max-height:92%;overflow:auto}
#icehall small{display:block;color:#ffcc81;letter-spacing:.13em;text-transform:uppercase;font-size:11px}
#icehall strong{display:block;font-size:26px;margin:6px 0}
#icehall p{font-size:14px;font-weight:500;line-height:1.42;margin:6px 0 16px;color:#d9ecff}
#icehall section button{width:100%;margin-top:5px;text-align:left}
#icehall section button:last-child{background-color:transparent;text-align:center;border-color:transparent;color:#bfd0de;box-shadow:none;padding-block:9px}
#icehall section button.on:last-child{border-color:#ffca76;color:#fff}
#icehall output{position:absolute;top:14%;left:50%;transform:translateX(-50%);text-align:center;background:#05162de8;padding:11px 16px;border-radius:10px;width:max-content;max-width:80vw}
#icehall .stick{display:none;pointer-events:auto;position:absolute;left:6vw;bottom:8%;width:108px;height:108px;border-radius:50%;border:2px solid #fff9;background:#071a3850;touch-action:none}
#icehall .stick b{position:absolute;top:32px;left:32px;border-radius:50%;width:44px;height:44px;background:#fff2d6cf}
@media (pointer:coarse),(max-width:740px){
 #icehall .stick{display:block}#icehall aside{width:calc(94% - 130px);right:4%;justify-items:end}#icehall aside span{font-size:12px}
 #icehall section{padding:14px}#icehall section button{padding-block:10px}
 #icehall output{top:21%}
}
`
function controls(g){
  const ui=document.createElement('div')
  ui.id='icehall'
  ui.innerHTML='<style>'+css+'</style><header><button>‹ Zur Straße</button><b></b></header><aside><span></span><button hidden></button></aside><div class="stick"><b></b></div><section hidden></section><output hidden></output>'
  document.body.append(ui)
  const get=s=>ui.querySelector(s),stick=get('.stick'),cap=get('.stick b'),hint=get('aside span'),action=get('aside button')
  const panel=get('section'),wallet=get('header b'),toast=get('output'),back=get('header button')
  const axis={x:0,y:0}
  let drag=null,dx=0,dy=0
  const listeners=[]
  function listen(el,name,f){
    el.addEventListener(name,f)
    listeners.push(()=>el.removeEventListener(name,f))
  }
  function steer(e){
    const r=stick.getBoundingClientRect(),x=e.clientX-r.left-54,y=e.clientY-r.top-54
    const l=Math.max(32,Math.hypot(x,y))
    axis.x=x/l;axis.y=-y/l
    cap.style.transform='translate('+axis.x*32+'px,'+-axis.y*32+'px)'
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
  stick.onlostpointercapture=()=>{axis.x=axis.y=0;cap.style.transform=''}
  listen(g.canvas,'pointerdown',e=>{
    if(!panel.hidden||ui.hidden)return
    g.canvas.setPointerCapture(e.pointerId);drag=e
  })
  listen(g.canvas,'pointermove',e=>{
    if(drag?.pointerId!==e.pointerId)return
    dx+=e.clientX-drag.clientX;dy+=e.clientY-drag.clientY;drag=e
  })
  listen(g.canvas,'lostpointercapture',()=>drag=null)
  function pan(look){
    look.yaw-=dx*.006;look.pitch+=dy*.004
    dx=dy=0
  }
  return {ui,axis,pan,stick,hint,action,panel,wallet,toast,back,dispose(){for(const f of listeners)f();ui.remove()}}
}

export function enter(g){
  if(g.club)return
  const kit=g.amonKit,{T}=kit
  const {scene,root,people,hall,shadow,camera}=g.amonRoom??=interior(kit,g.avatar.swani)
  const {ui,axis,pan,stick,hint,action,panel,wallet,toast,back,dispose}=controls(g)
  const avatar=g.avatar,src=person(kit,0,4.55),others=new Map(),input=g.input
  const bodyParent=avatar.root.parent,fxParent=avatar.fx.parent
  const club=g.club={src,key,draw,leave,peer,match:null}
  const look={yaw:0,pitch:0},state={}
  let timer=0,sendIn=0,yaw=0,tilt=-.04,menu=null,focus=0,server=null,seat=null,joining=null
  let table=0,here=null,messageTime=0,closed=false
  const baseHint=window.matchMedia('(pointer:coarse)').matches?'Zum Tisch oder Pinguin laufen · Ziehen zum Drehen':'WASD laufen  ·  Ziehen zum Drehen  ·  E / Y interagieren'
  document.body.classList.add('amon-inside')
  document.activeElement?.blur?.()
  document.exitPointerLock?.()
  if(g.touch?.update(false))g.resize()
  g.radio?.stop()
  g.sound.unlock()
  warmContacts(g.sound.ctx)
  g.sound.play('door')
  input.holdA()
  people.add(avatar.root,avatar.fx,shadow)
  back.onclick=()=>cancel()
  action.onclick=()=>interact()
  const invitation=new URLSearchParams(location.search)
  clean()
  if(!g.usedAmonInvite&&invitation.get('club')==='amon'&&/^[A-Z0-9]{4,8}$/.test(invitation.get('tt')||'')){
    g.usedAmonInvite=true
    table=invitation.get('table')==='2'?1:0
    openLobby(invitation.get('tt'))
  }
  function show(msg){
    toast.textContent=msg;toast.hidden=false;messageTime=3.1
  }
  function clean(){
    if(server)server.userData.serving=false
    server=null;menu=null;focus=0;panel.hidden=true;stick.hidden=false
    action.hidden=true;hint.hidden=false;hint.textContent=baseHint
    back.textContent='‹ Zur Straße'
    input.holdA()
  }
  function select(index){
    focus=(index+menu.length)%menu.length
    menu.forEach((v,i)=>v.btn.classList.toggle('on',focus===i))
  }
  function options(title,tip,items){
    menu=[];panel.replaceChildren()
    for(const [tag,text] of [['small',"Amon’s Pinguin Table Tennis"],['strong',title],['p',tip]]){
      const el=document.createElement(tag);el.textContent=text;panel.append(el)
    }
    for(const [label,call] of [...items,['Zurück',cancel]]){
      const btn=document.createElement('button')
      btn.type='button';btn.textContent=label;btn.onclick=call
      const index=menu.length
      btn.onpointerenter=()=>{if(menu)select(index)}
      menu.push({btn,call});panel.append(btn)
    }
    axis.x=axis.y=0;stick.hidden=true;hint.hidden=action.hidden=true
    panel.hidden=false;back.textContent='‹ Zurück';select(0)
  }
  function cancel(){
    if(!menu&&!club.match&&!seat&&!joining)return leave()
    closeTable()
  }
  function closeTable(msg){
    joining=null
    seat?.dispose();seat=null
    club.match?.dispose();club.match=null
    ui.hidden=false;people.visible=true;clean()
    if(msg)show(msg)
  }
  function play(me=1,rival=null){
    clean()
    ui.hidden=true;people.visible=false
    club.match=startMatch({T,root,camera,canvas:g.canvas,table,me,rival,
      audioContext:g.sound.ctx,sfx:g.sound.bus?.sfx,exit:()=>closeTable(),
      send:msg=>seat?.send(msg)})
  }
  function share(code){
    const link=new URL(location.origin+location.pathname)
    link.searchParams.set('club','amon')
    link.searchParams.set('tt',code)
    link.searchParams.set('table',table+1)
    if(!navigator.clipboard?.writeText)return show('Lobby-Code  '+code)
    navigator.clipboard.writeText(link.href).then(()=>show('Link zu Tisch '+(table+1)+' kopiert'),()=>show('Lobby-Code  '+code))
  }
  function openLobby(code){
    const duel=g.duel
    if(code&&duel.transport&&duel.code!==code){
      show('Du bist schon in einer anderen Lobby.')
      return
    }
    if(!duel.transport&&duel.status!=='connecting'&&duel.status!=='waiting'){
      const id=code||Math.random().toString(36).slice(2,8).toUpperCase()
      g.lobbyCode(id)
    }
    joining={time:0}
    options('Tisch '+(table+1),'Verbindung zur Bermuda-Lobby wird aufgebaut …',[])
  }
  function waitForLobby(dt){
    joining.time+=dt
    const d=g.duel
    if(d.transport&&d.myId&&(d.connected||d.status==='waiting')){
      joining=null
      const code=d.sameCode||d.code
      const shareable=!d.auto&&/^[A-Z0-9]{4,8}$/.test(code)
      options('Tisch '+(table+1), (shareable?'Lobby '+code+' · ':'')+'Warte auf einen Mitspieler an diesem Tisch.',
        shareable?[['Einladungslink kopieren',()=>share(code)]]:[])
      seat=join(g,table,{ready:play,message:p=>club.match?.receive(p),end:closeTable})
    }else if(joining.time>24||(joining.time>1&&d.status==='closed')){
      closeTable('Lobby nicht erreichbar. Bitte erneut versuchen.')
    }
  }
  function buy(beer){
    const price=beer?kit.beerPrice:kit.swaniPrice
    if(!server)return
    if(beer?g.alcohol.carried>=kit.maxBeer:g.inv.swani>=kit.maxSwani)return show('Mehr kannst du nicht tragen.')
    if(!g.wallet.pay(price))return show('Du hast zu wenig Geld.')
    if(beer)g.alcohol.pickUp()
    else g.inv.addSwani()
    g.inv.selected=beer?'beer':'swani'
    g.updateHud();g.persist()
    clean()
    show((beer?'Böntertbräu':'Swani')+' gekauft · '+(beer?g.alcohol.carried:g.inv.swani)+' dabei')
  }
  function interact(){
    if(!here||menu||club.match)return
    document.activeElement?.blur?.()
    if(here.exit)return leave()
    if(here.waiter){
      server=here.waiter;server.userData.serving=true
      options('Was darf’s sein?','Im Inventar · '+g.inv.swani+' Swani und '+g.alcohol.carried+' Böntertbräu',
        [['Swani  ·  '+kit.swaniPrice+' €',()=>buy(false)],['Böntertbräu  ·  '+kit.beerPrice+' €',()=>buy(true)]])
    }else{
      table=here.table
      options('Tisch '+(table+1),'Bis 11 Punkte mit zwei Punkten Vorsprung.',
        [['Online zu zweit',()=>openLobby()],['Training gegen den Computer',()=>play()]])
    }
  }
  function key(k){
    if(closed||club.match)return
    if(['Escape','PadB','PadStart'].includes(k))return cancel()
    const confirm=['KeyE','KeyY','PadY','PadA','Enter','Space'].includes(k)
    if(menu){
      if(document.activeElement?.tagName==='BUTTON'&&['Enter','Space'].includes(k))return
      if(['ArrowUp','KeyW','PadUp','PadLeft'].includes(k))select(focus-1)
      if(['ArrowDown','KeyS','PadDown','PadRight'].includes(k))select(focus+1)
      if(confirm)menu[focus].call()
      return
    }
    if(confirm)return interact()
    if(['KeyR','KeyT','PadRB','PadLB'].includes(k)&&g.inv.swani>0&&g.alcohol.carried>0){
      g.inv.selected=g.inv.selected==='swani'?'beer':'swani'
      show(g.inv.selected==='swani'?'Swani':'Böntertbräu')
      return
    }
    if(k==='KeyF'||k==='PadX'){
      if(g.alcohol.full)return show('Pegel voll')
      if(g.inv.selected==='swani'&&g.inv.swani>0)g.drinkSwani()
      else if(g.alcohol.carried>0)g.drink()
      else if(g.inv.swani>0)g.drinkSwani()
      else show('Sprich einen Pinguin an, um etwas zu bestellen.')
    }
  }
  function prompt(){
    here=null
    const {x,z}=src.pos
    let best=1.65
    for(const [table,cx] of tables.entries()){
      const dist=Math.hypot(Math.max(0,Math.abs(x-cx)-.76),Math.max(0,Math.abs(z)-1.37))
      if(dist<best){best=dist;here={table}}
    }
    for(const waiter of hall.waiters){
      const dist=Math.hypot(x-waiter.position.x,z-waiter.position.z)
      if(dist<best){best=dist;here={waiter}}
    }
    if(z>5.6&&Math.abs(x)<1.9)here={exit:true}
    const label=here?(here.waiter?'Getränke bestellen':here.exit?'Zur Straße':'Tisch '+(here.table+1)+' · Spielen'):''
    action.hidden=!here
    if(here&&action.textContent!=='E / Y   ·   '+label)action.textContent='E / Y   ·   '+label
    const text=timer<7?baseHint:g.inv.swani||g.alcohol.carried?'F / X · Trinken':''
    hint.hidden=!!here||!text
    if(hint.textContent!==text)hint.textContent=text
  }
  function peer(id,data){
    if(closed)return
    let p=others.get(id)
    if(!data){
      if(p){people.remove(p.a.root,p.a.fx,p.shadow);others.delete(id)}
      return
    }
    if(!kit.validCharacter(data.character))return
    if(!p){
      const a=new kit.Avatar()
      p={a,src:person(kit,data.x,data.z),shadow:shadow.clone(),character:data.character}
      others.set(id,p)
      a.load(data.character,true).then(()=>{
        if(others.get(id)!==p||closed)return
        p.ready=true;people.add(a.root,a.fx,p.shadow)
      }).catch(()=>peer(id,null))
    }else if(p.ready&&p.character!==data.character){
      p.character=data.character;p.a.setCharacter(data.character)
    }
    p.data=data;p.seen=timer
  }
  function network(dt){
    if(g.duel.connected){
      const p=g.me
      p.present=false;p.character=avatar.current;p.fx=0;p.car=p.seat=-1
      p.skate=p.snow=null;p.cab=p.taxi=undefined
      g.duel.transmit(dt,p)
      if((sendIn-=dt)<=0){
        sendIn=.12
        presence(g,{x:src.pos.x,z:src.pos.z,facing:src.facing,character:p.character})
      }
    }
    for(const [id,p] of others){
      if(timer-p.seen>3||!g.duel.connected){peer(id,null);continue}
      if(!p.ready||club.match)continue
      const {x,z,facing}=p.data,v=p.src.pos,f=1-Math.exp(-14*dt)
      move(p.src,v.x+(x-v.x)*f,v.z+(z-v.z)*f,dt)
      p.src.facing=facing;p.a.update(p.src,1,dt)
      p.shadow.position.set(v.x,.009,v.z)
    }
  }
  function draw(delta){
    const dt=clamp(delta||0,0,.1)
    timer+=dt;g.drinkLock=Math.max(0,(g.drinkLock||0)-dt)
    if((messageTime-=dt)<=0)toast.hidden=true
    if(joining)waitForLobby(dt)
    seat?.update(dt)
    network(dt)
    hall.update(dt,timer)
    if(club.match)club.match.update(dt)
    if(!club.match){
      input.consumeLook(dt,look)
      if(closed)return
      if(!club.match){
        input.sample(state);pan(look)
        if(menu)state.moveX=state.moveY=0
        else{
          if(axis.x||axis.y){state.moveX=axis.x;state.moveY=axis.y}
          const keys=input.keys
          yaw+=look.yaw+((+keys.has('ArrowLeft'))-(+keys.has('ArrowRight')))*dt*2.35
          tilt=clamp(tilt+look.pitch,-.68,1.35)
        }
        const u=Math.sin(yaw),v=Math.cos(yaw),step=dt*(state.sprint?4.8:2.32),pos=src.pos
        move(src,pos.x+(v*state.moveX-u*state.moveY)*step,pos.z-(u*state.moveX+v*state.moveY)*step,dt)
        const item=g.inv.selected
        avatar.armed=false;avatar.held='';avatar.callTime=-1
        avatar.carry=item==='swani'&&g.inv.swani>0?'swani':item==='beer'&&g.alcohol.carried>0?'beer':''
        avatar.update(src,1,dt)
        shadow.position.set(pos.x,.009,pos.z)
        const visible=follow(camera,src,yaw,tilt,g.canvas)
        avatar.root.visible=shadow.visible=visible
        if(!menu)prompt()
        const amount=g.wallet.money+' €'
        if(wallet.textContent!==amount)wallet.textContent=amount
      }
    }
    // Reuse Bermuda's foot contacts, water ambience and SFX volume.
    const active=!club.match,water=active?.15+.46*clamp((-src.pos.z+4)/10,0,1):.1
    g.sound.update({playing:true,water,speed:active?src.speed:0,grounded:true,landCount:g.player.landCount,
      jumping:false,skate:false,railSpeed:0,lt:false,foot:avatar.footContact,footAge:avatar.footAge,
      onFoot:active,onPavement:false,engineLoad:0,taxiSpeed:-1,taxiDistance:Infinity,inBar:true,barId:'amon',
      jukebox:true,carKmh:-1,carBumps:g.cars?.bumps??0,trip:0,pilz:false,glitch:0,money:g.wallet.money},dt)
    g.renderer.render(scene,camera)
  }
  function leave(){
    if(closed)return
    closed=true;closeTable()
    presence(g,null)
    for(const p of others.values())people.remove(p.a.root,p.a.fx,p.shadow)
    others.clear();people.remove(shadow)
    avatar.root.visible=true;bodyParent.add(avatar.root);fxParent.add(avatar.fx)
    dispose();document.body.classList.remove('amon-inside')
    g.club=null;g.acc=0
    if(g.touch?.update(true))g.resize()
    g.input.holdA();g.cam.snap();g.sound.play('door')
    g.updateHud();g.persist()
    if(!g.opts.test)g.lockPointer()
  }
}

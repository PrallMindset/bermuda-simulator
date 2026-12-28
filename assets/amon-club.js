import {createFront} from './amon-front.js?v=fd822b7a75eb'
import {createHall} from './amon-hall.js?v=76851e2da3dc'
import {startMatch,warmContacts} from './amon-match.js?v=543e77ffd4f4'
import {join,valid,receive,drop} from './amon-net.js?v=c51a505ed09f'
export {valid,receive,drop}

const url=name=>new URL('./'+name,import.meta.url).href
const tables=[-3.6,3.6]
const title="Amon’s Pinguin Table Tennis"

// Use the same door, physics, player, HUD and multiplayer state as the other
// venues. Only the table camera needs a separate scene during a match.
export function mount(g,T,kit){
  const door=g.amonDoor=createFront(T,g.bars.street,url)
  const {x,z,yaw}=door,dx=Math.sin(yaw),dz=Math.cos(yaw)
  const ground=g.groundAt(x,z)
  g.physics.addBox(x-dx*1.05,ground+1.45,z-dz*1.05,9.33,1.45,.23,yaw)
  const bar=g.amonBar=g.bars.list.length
  const meta={id:'amon',layout:'amon',name:title,addr:'Türkenstraße 68',
    door:[x-dx*1.3,z-dz*1.3],facing:yaw,size:[16,14],noDoorModel:true}
  // Keep the courts aligned with world Z for the table camera and water
  // reflections. Use a separate floor from the neighbouring bowling lanes.
  const y=kit.interiorY+40
  const room=new T.Group()
  room.name=title
  room.position.set(x,y,z)
  room.visible=false
  g.bars.rooms.add(room)
  const inside={x,y,z:z+4.15,facing:Math.PI},outside={x,y:ground,z,facing:yaw}
  g.bars.spots.push({kind:'enter',bar,sub:0,x,y:ground,z},{kind:'exit',bar,sub:0,x,y,z:z+6.53})
  const box=(cx,cy,cz,w,h,d)=>g.physics.addBox(x+cx,y+cy,z+cz,w/2,h/2,d/2,0)
  box(0,-.17,0,16.4,.34,14.4)
  box(0,6.86,0,16.4,.2,14.4)
  for(const s of [-1,1]){
    box(8.1*s,3.4,0,.2,6.8,14.4)
    box(0,3.4,7.04*s,16.4,6.8,.2)
  }
  for(const cx of tables)box(cx,.38,0,1.525,.76,2.74)

  const courts=tables.map((cx,sub)=>({kind:'amonTable',bar,sub,x:x+cx,y,z}))
  let hall,servers,root,clock=0,shadow
  function load(){
    root=new T.Group()
    room.add(root)
    hall=createHall(T,root,url,kit.beer)
    hall.fill.position.set(-x,1-y,-z)
    if(g.avatar.swani)hall.addSwani(g.avatar.swani)
    else kit.load(url('props/swani.glb')).then(m=>hall.addSwani(m.scene)).catch(e=>console.warn('Fox-Glas',e))
    kit.load(url('amon-penguin.glb')).then(m=>hall.addPenguin(m.scene)).catch(e=>console.warn('Pinguin',e))
    servers=hall.waiters.map((waiter,sub)=>({kind:'amonWaiter',bar,sub,waiter}))
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=64
    const q=canvas.getContext('2d'),r=q.createRadialGradient(32,32,1,32,32,32)
    r.addColorStop(0,'rgba(3,10,22,.58)');r.addColorStop(1,'rgba(3,10,22,0)')
    q.fillStyle=r;q.fillRect(0,0,64,64)
    shadow=new T.Mesh(new T.PlaneGeometry(.96,.72),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}))
    shadow.rotation.x=-Math.PI/2
    room.add(shadow)
    warmContacts(g.sound.ctx)
  }
  // Prefer the normal exit spot at the double doors, then the closest
  // waiter or table edge, including the long sides of each playing surface.
  function interaction(px,py,pz){
    if(!hall||Math.abs(py-y)>1.2)return null
    let best=1.65,spot=null
    for(const table of courts){
      const dist=Math.hypot(Math.max(0,Math.abs(px-table.x)-.7625),Math.max(0,Math.abs(pz-z)-1.37))
      if(dist<best){best=dist;spot=table}
    }
    for(const server of servers){
      const p=server.waiter.position
      const dist=Math.hypot(px-x-p.x,pz-z-p.z)
      if(dist<best){best=dist;spot=server}
    }
    return spot
  }
  function animate(dt){
    clock+=dt
    hall.update(dt,clock)
  }
  function lounge(game,dt){
    if(!hall)load()
    // Weather restores these values every frame. Keep the hall's cool fill
    // and warm pendants independent of the street's sun and lightning.
    game.sun.light.intensity=0
    game.sun.ambient.intensity=0
    const p=game.avatar.root.position
    shadow.position.set(p.x-x,.009,p.z-z)
    shadow.visible=game.player.grounded&&game.avatar.root.visible&&!game.avatar.gone
    animate(dt)
    if(game.amonInvite&&game.mode==='playing'&&!game.busy){
      const {table,code}=game.amonInvite
      game.amonInvite=null
      open(courts[table],code)
    }
  }
  function open(spot,code){
    if(!hall||g.club||g.inside!==bar)return
    openPanel(g,T,kit,root,room,hall,animate,spot,code)
  }
  g.bars.list.push({meta,room,inside,outside,toilets:[],lounge,interaction,open})
}

// Direct links and table invites pass through the same transition as the
// street entrance. Wait until the fade is over before opening a lobby.
export function arrive(g){
  const params=new URLSearchParams(location.search)
  if(g.amonBar==null||params.get('club')!=='amon')return
  const {outside,inside}=g.bars.list[g.amonBar]
  g.player.teleport(outside.x,outside.y,outside.z,false)
  g.player.facing=outside.facing+Math.PI
  g.cam.yaw=outside.facing;g.cam.pitch=.16;g.cam.snap()
  const code=params.get('tt')
  if(!g.usedAmonInvite&&/^[A-Z0-9]{4,8}$/.test(code||'')){
    const table=params.get('table')==='2'?1:0
    g.usedAmonInvite=true
    g.amonInvite={code,table}
    g.doorArrive={...inside,x:inside.x+tables[table],z:outside.z+2.35}
  }
  g.startDoor(g.amonBar)
}

export function prompt(g,spot){
  const label=spot.kind==='enter'?title+' betreten':spot.kind==='exit'?'Rausgehen':
    spot.kind==='amonWaiter'?'Getränke bestellen':'Tisch '+(spot.sub+1)+' · Spielen'
  g.ui.setPrompt('amon:'+spot.kind+spot.sub,['E / Y',label])
}
export function water(g){
  const z=g.player.pos.z-g.amonDoor.z
  return .15+.46*Math.min(1,Math.max(0,(4-z)/10))
}

const css=`
body.amon-match :is(#hud,#trails,#fade,#minimap,#love,#tunnel,#dimtunnel,#speedlines,#gta){display:none!important}
body.amon-match canvas#game{height:100%!important;touch-action:none;image-rendering:auto!important}
#icehall{position:fixed;inset:0;pointer-events:none;z-index:101;color:#fff4d5;font:700 15px/1.26 system-ui,sans-serif;user-select:none;touch-action:none;background:#03132435}
#icehall[hidden]{display:none!important}
#icehall button{appearance:none;cursor:pointer;font:inherit;color:inherit;background:#0b1c34ef;border:1px solid #fff4d55c;border-radius:10px;padding:12px 17px}
#icehall button:hover,#icehall button:focus-visible,#icehall button.on{background:#bd252a;color:white;border-color:#ffc866}
#icehall section{pointer-events:auto;touch-action:pan-y;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(360px,88vw);padding:20px;box-sizing:border-box;border:1px solid #f3bb6a;border-radius:16px;background:linear-gradient(145deg,#142c4cfa,#09152afa);box-shadow:0 18px 70px #0008;max-height:92%;overflow:auto}
#icehall small{display:block;color:#ffcc81;letter-spacing:.13em;text-transform:uppercase;font-size:11px}
#icehall strong{display:block;font-size:26px;margin:6px 0}
#icehall p{font-size:14px;font-weight:500;line-height:1.42;margin:6px 0 16px;color:#d9ecff}
#icehall section button{width:100%;margin-top:5px;text-align:left}
#icehall section button:last-of-type{background-color:transparent;text-align:center;border-color:transparent;color:#bfd0de;box-shadow:none;padding-block:9px}
#icehall section button.on:last-of-type{border-color:#ffca76;color:#fff}
#icehall output{display:block;color:#ffdd9b;margin-top:8px}
#icehall output:empty{display:none}
body.touch-portrait #icehall{height:var(--game-h)}
body.touch-portrait #icehall section{padding:9px 14px;max-height:96%}
body.touch-portrait #icehall strong{font-size:18px;margin:2px 0}
body.touch-portrait #icehall p{font-size:12px;margin:2px 0}
body.touch-portrait #icehall section button{padding-block:5px;margin-top:3px}
@media (max-height:460px){#icehall section{padding:12px}#icehall section button{padding-block:8px}}
`
function openPanel(g,T,kit,root,room,hall,animate,spot,invite){
  const ui=document.createElement('div')
  ui.id='icehall'
  ui.innerHTML='<style>'+css+'</style><section role="dialog" aria-modal="true" aria-label="'+title+'"></section>'
  document.body.append(ui)
  const panel=ui.querySelector('section'),message=document.createElement('output')
  const table=spot.sub,server=spot.waiter,input=g.input,look={yaw:0,pitch:0}
  const club=g.club={key,draw,match:null,close:closeTable}
  let seat=null,joining=null,menu=[],focus=0,closed=false
  if(server)server.userData.serving=true
  document.activeElement?.blur?.()
  if(document.pointerLockElement)document.exitPointerLock()
  input.holdA()
  g.ui.setPrompt('amon-menu',[])
  g.promptAtm=-2
  function show(msg){message.textContent=msg}
  function select(index){
    focus=(index+menu.length)%menu.length
    menu.forEach((v,i)=>v.btn.classList.toggle('on',focus===i))
    menu[focus].btn.scrollIntoView?.({block:'nearest'})
  }
  function options(label,tip,items){
    menu=[];panel.replaceChildren();show('')
    for(const [tag,text] of [['small',title],['strong',label],['p',tip]]){
      const el=document.createElement(tag);el.textContent=text;panel.append(el)
    }
    for(const [text,call] of [...items,['Zurück',()=>closeTable()]]){
      const btn=document.createElement('button')
      btn.type='button';btn.textContent=text;btn.onclick=call
      const index=menu.length
      btn.onpointerenter=btn.onfocus=()=>select(index)
      menu.push({btn,call});panel.append(btn)
    }
    panel.append(message);select(0)
  }
  function closeTable(msg){
    if(closed)return
    closed=true
    if(server)server.userData.serving=false
    seat?.dispose()
    if(club.match){
      club.match.dispose()
      room.add(root)
      hall.fill.position.set(0,1,0).sub(room.position)
      document.body.classList.remove('amon-match')
      if(g.touch?.update(true))g.resize()
      g.cam.snap()
    }
    ui.remove()
    g.club=null
    g.promptAtm=-2
    input.holdA()
    if(msg)g.ui.toast(msg)
    if(!g.opts.test&&g.mode==='playing')g.lockPointer()
  }
  function play(me=1,rival=null){
    if(closed)return
    ui.hidden=true
    document.body.classList.add('amon-match')
    if(g.touch?.update(false))g.resize()
    if(!g.amonRoom){
      const scene=new T.Scene()
      scene.background=new T.Color(0x0b1629)
      scene.fog=new T.Fog(0x192f4c,16,40)
      g.amonRoom={scene,camera:new T.PerspectiveCamera(54,1,.04,65)}
    }
    const {scene,camera}=g.amonRoom
    scene.add(root)
    hall.fill.position.set(0,1,0)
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
      closeTable('Du bist schon in einer anderen Lobby.')
      return
    }
    if(!duel.transport&&duel.status!=='connecting'&&duel.status!=='waiting'){
      const id=code||Math.random().toString(36).slice(2,8).toUpperCase()
      g.lobbyCode(id)
    }
    joining={time:0}
    options('Tisch '+(table+1),'Verbindung zur Prall City-Lobby wird aufgebaut …',[])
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
    if(!server||closed)return
    if(beer?g.alcohol.carried>=kit.maxBeer:g.inv.swani>=kit.maxSwani)return show('Mehr kannst du nicht tragen.')
    if(!g.wallet.pay(price))return show('Du hast zu wenig Geld.')
    if(beer)g.alcohol.pickUp()
    else g.inv.addSwani()
    g.inv.selected=beer?'beer':'swani'
    g.updateHud();g.persist()
    closeTable((beer?'Böntertbräu':'Swani')+' gekauft · B / F zum Trinken')
  }
  function key(k){
    if(closed||club.match)return
    if(['Escape','PadB','PadStart','KeyQ'].includes(k))return closeTable()
    if(document.activeElement?.tagName==='BUTTON'&&['Enter','Space'].includes(k)){
      if(menu[focus].btn===document.activeElement)return
      document.activeElement.blur()
    }
    if(['ArrowUp','KeyW','PadUp','PadLeft'].includes(k))select(focus-1)
    if(['ArrowDown','KeyS','PadDown','PadRight'].includes(k))select(focus+1)
    if(['KeyE','KeyY','PadY','PadA','Enter','Space'].includes(k))menu[focus].call()
  }
  function draw(delta){
    const dt=Math.min(.1,Math.max(0,delta||0))
    if(joining)waitForLobby(dt)
    seat?.update(dt)
    if(closed||!club.match)return
    // Keep button edges current so holding B to leave the table cannot
    // immediately consume an item in the next frame of regular gameplay.
    input.consumeLook(dt,look)
    if(g.duel.connected){
      g.me.present=false
      g.duel.transmit(dt,g.me)
    }
    animate(dt)
    club.match.update(dt)
    if(!closed)g.renderer.render(g.amonRoom.scene,g.amonRoom.camera)
  }
  if(invite)openLobby(invite)
  else if(server){
    options('Was darf’s sein?','Im Inventar · '+g.inv.swani+' Swani und '+g.alcohol.carried+' Böntertbräu',
      [['Swani  ·  '+kit.swaniPrice+' €',()=>buy(false)],['Böntertbräu  ·  '+kit.beerPrice+' €',()=>buy(true)]])
  }else{
    options('Tisch '+(table+1),'Bis 11 Punkte mit zwei Punkten Vorsprung.',
      [['Online zu zweit',()=>openLobby()],['Training gegen den Computer',()=>play()]])
  }
}

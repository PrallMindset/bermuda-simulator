// One arbiter per Bermuda lobby. Only the host grants seats. A player can
// occupy one table; two independent matches may run in the same lobby.
const games=new WeakMap(),host='h',lease=8500,inviteLease=120000
const now=()=>performance.now()
const player=x=>x===host||typeof x==='string'&&/^g[1-9]\d{0,8}$/.test(x)
const number=x=>x===host?1:1+Number(x.slice(1))
const token=x=>Number.isSafeInteger(x)&&x>0
const bounded=(x,n)=>Number.isFinite(x)&&Math.abs(x)<=n
const frame=p=>p&&token(p.s)&&Number.isSafeInteger(p.r)&&p.r>=0&&typeof p.v==='boolean'&&
  Array.isArray(p.d)&&(p.d.length===3||p.d.length===19)&&p.d.every(v=>bounded(v,1e6))
let sequence=Math.floor(Math.random()*1e8)
const next=()=>++sequence

export function valid(s){
  if(!s||s.t!=='e'||s.k!=='amonTT')return false
  if(s.op==='here')return bounded(s.x,30)&&bounded(s.z,30)&&bounded(s.facing,1e5)&&
    typeof s.character==='string'&&/^[\w-]{1,48}$/.test(s.character)&&!(s.character in Object.prototype)
  if(s.op==='away')return true
  if(s.table!==0&&s.table!==1)return false
  if(s.op==='play')return token(s.session)&&!!frame(s.p)
  if(!token(s.req))return false
  switch(s.op){
    case 'join':case 'beat':case 'leave':case 'waiting':return true
    case 'pair':return token(s.session)&&player(s.peer)
    case 'end':return ['busy','left','timeout'].includes(s.why)
    default:return false
  }
}
function room(g){
  const wire=g.duel.transport
  let r=games.get(g)
  if(!r||r.wire!==wire){
    r={wire,tables:[[],[]],seat:null}
    games.set(g,r)
  }
  return r
}
function transmit(r,p,to){
  if(!r.wire)return
  try{r.wire.send({t:'e',k:'amonTT',...p},to)}catch{/* closed during disconnect */}
}
function tell(r,who,msg){
  if(who===host)decision(r.seat,msg)
  else transmit(r,msg,who)
}
const reason={
  busy:'An diesem Tisch läuft schon ein Spiel.',
  left:'Dein Gegenüber hat den Tisch verlassen.',
  timeout:'Die Verbindung zum Tisch wurde unterbrochen.'
}
function decision(local,msg){
  if(!local||local.done||local.problem||msg.table!==local.table||msg.req!==local.req)return
  if(msg.op==='end'){local.problem=reason[msg.why];return}
  if(msg.op==='waiting'||msg.op==='pair'){
    local.granted=true
    local.ack=now()
    if(msg.op==='pair'&&msg.peer!==local.id&&(!local.session||local.session===msg.session)){
      local.peer=msg.peer;local.session=msg.session
    }
  }
}
function release(r,table,who,why){
  const list=r.tables[table]
  if(!list.some(s=>s.id===who))return
  // Invalidate before callbacks. A cancellation never promotes a guest
  // into a different session with the same table number.
  r.tables[table]=[]
  for(const s of list)if(s.id!==who||why==='timeout')
    tell(r,s.id,{op:'end',table,req:s.req,why})
}
function expire(r){
  for(const table of [0,1]){
    // Sharing an invite can suspend the browser's animation loop. Give
    // a lone player time to come back, while keeping active games responsive.
    const cutoff=now()-(r.tables[table].length===1?inviteLease:lease)
    const stale=r.tables[table].find(s=>s.last<cutoff)
    if(stale)release(r,table,stale.id,'timeout')
  }
}
function arbitrate(r,who,{op,table,req}){
  expire(r)
  let list=r.tables[table]
  const found=list.find(s=>s.id===who&&s.req===req)
  if(op==='leave'){
    if(found)release(r,table,who,'left')
    return
  }
  if(!found){
    if(op!=='join'){tell(r,who,{op:'end',table,req,why:'timeout'});return}
    if(list.length===2&&!list.some(s=>s.id===who)){
      tell(r,who,{op:'end',table,req,why:'busy'});return
    }
    for(const i of [0,1])release(r,i,who,'left')
    list=r.tables[table]
    list.push({id:who,req,last:now()})
    if(list.length===2)list[0].session=list[1].session=next()
  }else found.last=now()
  if(list.length===1){tell(r,who,{op:'waiting',table,req});return}
  for(let i=0;i<2;i++){
    const s=list[i]
    if(!found||s.id===who)tell(r,s.id,{op:'pair',table,req:s.req,session:s.session,peer:list[1-i].id})
  }
}
function request(r,s,op){
  const msg={op,table:s.table,req:s.req}
  if(s.id===host)arbitrate(r,host,msg)
  else transmit(r,msg,host)
}
export function receive(g,s,from){
  if(!player(from)||!valid(s)||from===g.duel.myId||!g.duel.transport)return
  if(s.op==='here'||s.op==='away'){
    g.club?.peer?.(from,s.op==='away'?null:{x:s.x,z:s.z,facing:s.facing,character:s.character})
    return
  }
  const r=room(g),local=r.seat
  if(s.op==='join'||s.op==='beat'||s.op==='leave'){
    if(g.duel.myId===host)arbitrate(r,from,s)
    return
  }
  if(s.op==='play'){
    if(local?.active&&!local.problem&&s.table===local.table&&s.session===local.session&&from===local.peer){
      local.received=now();local.cb.message(s.p)
    }
    return
  }
  if(from===host)decision(local,s)
}
export function drop(g,id){
  g.club?.peer?.(id,null)
  const r=games.get(g)
  if(!r||r.wire!==g.duel.transport)return
  if(g.duel.myId===host)for(const i of [0,1])release(r,i,id,'left')
  const s=r.seat
  if(s&&(id===host||id===s.peer))s.problem=reason.left
}
export function presence(g,pose){
  if(!g.duel.transport||!player(g.duel.myId))return
  const p=pose?{op:'here',x:pose.x,z:pose.z,facing:pose.facing,character:pose.character}:{op:'away'}
  if(valid({t:'e',k:'amonTT',...p}))transmit(room(g),p)
}
export function join(g,table,callbacks){
  const r=room(g)
  r.seat?.close()
  const s=r.seat={
    id:g.duel.myId,table,cb:callbacks,req:next(),session:0,peer:null,active:false,
    done:false,problem:null,granted:false,ack:now(),received:0,beat:0,close:dispose
  }
  function dispose(){
    if(s.done)return
    s.done=true
    if(r.seat===s)r.seat=null
    if(g.duel.transport===r.wire&&player(s.id))request(r,s,'leave')
  }
  function update(dt){
    if(s.done)return
    const time=now()
    // A freshly created host can wait for challengers before any guest
    // connects; connected is false in that case, but the wire is usable.
    if(!s.id&&g.duel.myId)s.id=g.duel.myId
    if(!r.wire||g.duel.transport!==r.wire||s.id!==g.duel.myId||
       time-s.ack>(s.granted&&!s.active?inviteLease:lease)+900||(s.active&&time-s.received>lease))
      s.problem=reason.timeout
    if(s.problem){dispose();callbacks.end(s.problem);return}
    if(!player(s.id))return
    if((s.beat-=dt)<=0){
      s.beat=.7
      request(r,s,s.granted?'beat':'join')
    }
    if(!s.active&&!s.problem&&s.peer){
      s.received=time;s.active=true
      callbacks.ready(number(s.id),number(s.peer))
    }
  }
  function send(p){
    if(!s.done&&s.active&&!s.problem&&g.duel.transport===r.wire&&frame(p))
      transmit(r,{op:'play',table,session:s.session,p},s.peer)
  }
  return {update,send,dispose}
}

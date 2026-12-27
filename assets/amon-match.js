// Amon's club. Physics use metres, +Z is the first player's end.
// A single simulation owns all contacts, scores, service and match decisions.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), sgn=i=>i?-1:1,step=1/180,net=.935,top=.784
const damp=(a,b,k,dt)=>a+(b-a)*(-Math.expm1(-k*dt))
const round=x=>Math.round(x*1000)/1000
const paddle=()=>({x:0,v:0,spin:0,want:0,boost:0,hit:0})
const centre=()=>({x:0,y:1.04,z:1.45,vx:0,vy:0,vz:0,g:9.81,side:0})
function umpire(pads,solo,onSound){
 const m={phase:0,pts:[0,0],server:0,win:-1,streak:0,ball:centre(),event:0,fx:0,reason:0}
 let b=m.ball,age=0,last=0,landed=0,service=false,grace=0,react=0,botX=0
 const fx=n=>{m.event++;m.fx=n;onSound(n)}
 const rand=()=>Math.random()*2-1
 function ready(){
   m.phase=0;age=0;grace=0;m.streak=0;service=false;landed=0
   b=m.ball=centre();b.z=1.45*sgn(m.server);b.x=pads[m.server].x*.62
   for(const p of pads)p.boost=p.hit=0
 }
 function finish(who,reason){
   m.win=who;m.reason=reason;m.phase=2;age=0;grace=0
   if(++m.pts[who]>=11&&m.pts[who]-m.pts[1-who]>=2)m.phase=3
   const total=m.pts[0]+m.pts[1]
   m.server=total<20?Math.floor(total/2)%2:total%2
   fx(5)
 }
 function shot(i,serve){
   const p=pads[i],dir=-sgn(i),smash=!serve&&p.boost>0
   m.phase=1;m.streak++;age=0;grace=0
   last=i;service=serve;landed=0
   const fast=smash ? .96 : 0
   b.z=-dir*1.45
   // Pick a legal depth, then solve the flight under gravity and the
   // Magnus force. Sidespin also bites sideways on the bounce.
   const cut=clamp(p.v*.19,-1,1)
   const tilt=p.spin
   b.g=9.81+(serve ? .8:2.1)*tilt
   b.side=2.3*cut
   const speed=serve?3.7:clamp(4.05+.095*m.streak+fast+.33*tilt,3.8,5.95)
   const dist=serve ? .59:2.33+.14*tilt+.06*fast
   const flight=dist/speed
   // A neutral forehand angles outward, so two unattended players
   // cannot return the same ball along the centre line indefinitely.
   const bias=(b.x-p.x)*2.1+cut*.4+sgn(i)*.12
   const target=serve?clamp(-b.x*.30+cut*.28,-.45,.45)
     :clamp(bias-.34*b.x+(i===1&&solo?rand()*.45:0),-.67,.67)
   const tx=serve ? .62:flight
   b.vx=(target-b.x-.5*b.side*tx*tx)/tx
   b.vz=speed*dir
   b.vy=(top-b.y)/flight+.5*b.g*flight
   p.hit=.23;p.boost=0;react=.12+Math.random()*.1
   fx(smash?4:1)
 }
 function command(i){
   if(m.phase===0&&i===m.server){
     b.x=pads[i].x*.62;b.y=1.08;shot(i,true)
   }else if(m.phase===1&&i!==last)pads[i].boost=.24
 }
 function bot(dt){
   const p=pads[1]
   if(m.phase===0&&m.server===1){
     p.want=Math.sin(age*3.1)*.52;p.spin=.14
     if(age>1.17)command(1)
   }else if(m.phase===1&&last===0){
     if((react-=dt)<=0){
       react=.085
       const t=clamp((-1.45-b.z)/b.vz,0,.8)
       const miss=.109+Math.min(.145,.013*m.streak)+Math.max(0,m.pts[1]-m.pts[0])*.012
       botX=clamp(b.x+t*b.vx+.5*t*t*b.side+rand()*miss,-.96,.96)
       p.spin=rand()*.7
       if(landed&&t<.17&&Math.random()<.14)p.boost=.2
     }
     p.want=botX
   }else p.want*=Math.exp(-dt*3)
 }
 function contact(i){
   const p=pads[i],dx=b.x-p.x
   if(Math.abs(dx)>(i===1&&solo ? .157:.192)||b.y<.755||b.y>1.49)return false
   shot(i,false);return true
 }
 function tick(dt){
   age+=dt
   if(solo)bot(dt)
   for(let i=0;i<2;i++){
     const p=pads[i],limit=i===1&&solo?2.16:4.65
     const v=clamp((p.want-p.x)*29,-limit,limit)
     p.v=damp(p.v,v,42,dt);p.x+=p.v*dt;p.boost=Math.max(0,p.boost-dt)
   }
   if(m.phase===0){
     b.x=pads[m.server].x*.62;b.y=1.08+.012*Math.sin(6*age)
     return
   }
   if(m.phase>1){
     if(m.phase===2&&age>1.55)ready()
     return
   }
   if(grace){
     if(!contact(1-last)&&(grace-=dt)<=0)finish(last,1)
     return
   }
   const z=b.z
   b.x+=b.vx*dt+.5*b.side*dt*dt;b.vx+=b.side*dt
   b.y+=b.vy*dt-.5*b.g*dt*dt;b.vy-=b.g*dt;b.z+=b.vz*dt
   if(z*b.z<=0&&b.y<net){finish(1-last,2);return}
   if(b.y<top&&b.vy<0){
     if(landed){finish(last,1);return}
     if(Math.abs(b.x)>.772||Math.abs(b.z)>1.38||((b.z*sgn(last)>0)!==service)){
       finish(1-last,3);return
     }
     b.y=2*top-b.y;b.vy*=-.90;b.vz*=.968;b.vx=b.vx*.948+b.side*.047
     if(service)service=false
     else landed=1
     fx(2)
   }
   if(b.z*sgn(last)<=-1.45){
     if(!landed)finish(1-last,3)
     else if(!contact(1-last))grace=solo ? .035:.09
   }
 }
 return {m,tick,command,restart(){m.pts=[0,0];m.server=1-m.win;m.win=-1;ready()}}
}

// Ten isolated contacts share a single PCM file. Preload on hall entry so the
// first serve plays immediately. Network messages carry only the contact type.
const contactBanks=new WeakMap()
export function warmContacts(ctx){
 if(!ctx?.decodeAudioData)return
 const previous=contactBanks.get(ctx)
 if(previous&&performance.now()<previous.retryAfter)return
 const bank={buffer:null,retryAfter:Infinity}
 contactBanks.set(ctx,bank)
 ;(async()=>{
   const response=await fetch(new URL('./audio/amon-table-tennis.wav',import.meta.url))
   if(!response.ok)throw Error('Table tennis audio '+response.status)
   const buffer=await ctx.decodeAudioData(await response.arrayBuffer())
   if(buffer.duration<1.596)throw Error('Incomplete table tennis audio')
   bank.buffer=buffer
 })().catch(()=>{bank.retryAfter=performance.now()+30000})
}
function clicks(existing,sfx){
 let ctx=existing
 warmContacts(ctx)
 const last=new Map()
 function unlock(){
   try{
     if(!ctx&&window.AudioContext){ctx=new AudioContext();warmContacts(ctx)}
     if(ctx?.state==='suspended')ctx.resume().catch(()=>{})
   }catch{}
 }
 const cache=new Map()
 function play(fx){
   if(!ctx||ctx.state!=='running')return
   const bank=contactBanks.get(ctx)
   if(bank?.buffer&&[1,2,4].includes(fx)){
     // Four bat strikes, four table bounces, two smashes. Never queue
     // a late impact if the recording is still loading.
     const base=fx===4?8:fx===2?4:0,count=fx===4?2:4
     const previous=last.get(fx)
     let slot=base+Math.floor(Math.random()*(previous===undefined?count:count-1))
     if(previous!==undefined&&slot>=previous)slot++
     last.set(fx,slot)
     const src=ctx.createBufferSource(),gain=ctx.createGain()
     src.buffer=bank.buffer
     gain.gain.value=fx===4 ? .76 : fx===2 ? .32 : .49
     src.connect(gain);gain.connect(sfx||ctx.destination)
     src.start(0,slot*.16,.155)
     return
   }
   // Original point cue, also a fallback if the recording is unavailable.
   if(!cache.has(fx)){
     const secs=fx===5 ? .12:.062,n=Math.floor(ctx.sampleRate*secs)
     const buf=ctx.createBuffer(1,n,ctx.sampleRate),a=buf.getChannelData(0)
     let prev=0
     for(let i=0;i<n;i++){
       const t=i/ctx.sampleRate,f=fx===2?1280:fx===5?220:fx===4?670:820
       const noise=Math.random()*2-1
       prev=prev*.42+noise*.58
       a[i]=(.58*Math.sin(Math.PI*2*t*f)+.25*Math.sin(Math.PI*2*t*f*2.35)+prev*.62)*Math.exp(-t*(fx===5?43:104))
     }
     cache.set(fx,buf)
   }
   const src=ctx.createBufferSource(),gain=ctx.createGain()
   src.buffer=cache.get(fx);src.playbackRate.value=.965+Math.random()*.07
   gain.gain.value=fx===4 ? .36:fx===2 ? .18:.26
   src.connect(gain);gain.connect(sfx||ctx.destination);src.start()
 }
 return {unlock,play,close(){if(ctx&&ctx!==existing)ctx.close().catch(()=>{})}}
}
function objects(T,root,table){
 const g=new T.Group();g.position.x=table?3.6:-3.6;root.add(g)
 const standard=(color,r=.52)=>new T.MeshStandardMaterial({color,roughness:r,metalness:.035})
 function mesh(p,geo,mat,x=0,y=0,z=0){
   const o=new T.Mesh(geo,mat);p.add(o);o.position.set(x,y,z);return o
 }
 function bat(near){
   const a=new T.Group();g.add(a)
   const wood=standard(0xe4b978),edge=standard(0xfde5ae),grip=standard(0x102542)
   const rubber=standard(near?0xdc1328:0x148b9c,.7)
   rubber.emissive.setHex(near?0x65070e:0x035464)
   function disc(rad,w,z,mat){
     const d=mesh(a,new T.CylinderGeometry(rad,rad,w,48),mat,0,0,z)
     d.rotation.x=Math.PI/2;d.scale.z=1.08
   }
   disc(.131,.019,0,wood)
   for(const j of [-1,1]){disc(.13,.006,j*.012,edge);disc(.128,.005,j*.017,rubber)}
   const h=mesh(a,new T.CylinderGeometry(.026,.034,.176,12),wood,0,-.197)
   h.scale.z=.612
   for(const j of [-1,1]){
     mesh(a,new T.BoxGeometry(.035,.138,.006),grip,0,-.21,.017*j)
     mesh(a,new T.BoxGeometry(.007,.139,.006),edge,0,-.21,.018*j)
   }
   const ring=mesh(a,new T.TorusGeometry(.021,.0025,8,24),edge,0,-.078,near ? .020:-.020)
   ring.rotation.z=.32
   return a
 }
 const bats=[bat(true),bat(false)]
 const ball=mesh(g,new T.SphereGeometry(.034,24,16),standard(0xff9f10))
 ball.material.emissive.setHex(0xff6501);ball.material.emissiveIntensity=.85
 mesh(ball,new T.SphereGeometry(.013,10,7),new T.MeshBasicMaterial({color:0xfffbe0}),-.012,.019,.016)
 const disc=new T.CircleGeometry(1,36)
 function flat(color,opacity){
   const m=mesh(g,disc,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}))
   m.rotation.x=-Math.PI/2;return m
 }
 const shade=flat(0x061328,.54),blur=flat(0x061328,.21)
 const trail=Array.from({length:6},(_,i)=>mesh(g,ball.geometry,new T.MeshBasicMaterial({color:0xffab2a,opacity:.38-i*.058,transparent:true,depthWrite:false})))
 let since=.5
 function draw(m,pads,side,dt,b){
   const id=side,s=sgn(id)
   for(let j=0;j<2;j++){
     const i=j?1-id:id,p=pads[i],sign=sgn(i),bat=bats[j]
     p.hit=Math.max(0,p.hit-dt)
     const u=p.hit/.23,sw=Math.sin(Math.PI*u),near=clamp((b.z*sign-.48)*1.25,0,1)
     let y=1.005+near*(clamp(b.y,.89,1.42)-1.005)
     const active=m.phase===0&&i===m.server
     if(active)y=.985
     bat.position.set(active?b.x+.18*sign:p.x,y+.056*sw,sign*(1.548-.19*sw-.047*near))
     bat.rotation.set(sign*(.12+p.spin*.27-.44*sw),sign*(-p.v*.065+.25*sw),s*(j?-1:1)*(.46-.32*sw)+.26*p.x,'YXZ')
   }
   ball.position.set(b.x,b.y,b.z);ball.rotation.y=id*Math.PI
   const on=Math.abs(b.x)<.75&&Math.abs(b.z)<1.36
   for(const shadow of [shade,blur]){
     const r=(shadow===shade ? .03:.069)*(1+.4*(b.y-top))
     shadow.position.set(b.x,on ? .763:.008,b.z);shadow.scale.set(r,r,1)
   }
   since+=dt
   for(let j=trail.length-1;j>=0;j--){
     const t=trail[j]
     t.visible=m.phase===1
     if(since>.011)t.position.copy(j?trail[j-1].position:ball.position)
     t.scale.setScalar(.91-j*.11)
   }
   if(since>.011)since=0
 }
 return {g,draw,dispose(){
   root.remove(g)
   const all=new Set()
   g.traverse(o=>{if(o.isMesh){all.add(o.geometry);all.add(o.material)}})
   all.forEach(o=>o.dispose())
 }}
}
function panel(table,solo,exit){
 const hud=document.createElement('div')
 hud.id='amon-pong'
 const opponent=solo?'CPU':'Gast'
 hud.innerHTML=`<style>
 #amon-pong{position:fixed;inset:0;z-index:2000;touch-action:none;user-select:none;cursor:none;
 font:700 clamp(12px,1.8vmin,17px)/1.2 system-ui,sans-serif;color:#fff4d8;
 background:linear-gradient(180deg,#07132575,transparent 23%,transparent 77%,#020c2133)}
 #amon-pong .ap-top{position:absolute;top:max(env(safe-area-inset-top),2.3vh);width:100%;display:flex;align-items:flex-start;justify-content:center;gap:8px;pointer-events:none}
 #amon-pong .ap-scores{display:flex;align-items:stretch;border:2px solid #ffebc4;
 border-radius:10px;overflow:hidden;box-shadow:0 3px 14px #0006;background:#0a1a31f5}
 #amon-pong .ap-team{display:flex;align-items:center;gap:.65em;padding:.35em .92em;
 text-transform:uppercase;letter-spacing:.07em;color:#fff;position:relative}
 #amon-pong .ap-team:first-child{background:linear-gradient(100deg,#a7142d,#e53737)}
 #amon-pong .ap-team:last-child{background:linear-gradient(100deg,#147f95,#055974)}
 #amon-pong .ap-team:before{display:block;width:.64em;height:.64em;border-radius:100%;background:#ffce64;content:"";box-shadow:0 0 7px #ffca6eb0;opacity:0}
 #amon-pong .ap-team[data-on="1"]:before{opacity:1}
 #amon-pong .ap-team:last-child{flex-direction:row-reverse}
 #amon-pong .ap-team b{font:900 2.22em/1 'Arial Black',system-ui,sans-serif;font-variant-numeric:tabular-nums;min-width:.75em;text-align:center;letter-spacing:-.03em}
 #amon-pong .ap-info{align-self:center;text-align:center;padding:0 1.15em;font-size:.81em;line-height:1.35;letter-spacing:.055em;text-transform:uppercase}
 #amon-pong .ap-info div{color:#ffcb6b;font-size:.95em}
 #amon-pong .ap-cmd{position:absolute;bottom:max(2.6vh,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);text-align:center;max-width:96vw;
 width:max-content;display:grid;justify-items:center;gap:6px;pointer-events:none;text-shadow:0 1px 5px #000}
 #amon-pong .ap-cmd strong{font:900 italic 1.34em/1.1 'Arial Black',system-ui,sans-serif;letter-spacing:.035em;text-transform:uppercase;
 background:#081a33f5;border:1px solid #ffdf97;border-radius:8px;padding:.47em 1em;color:#ffdd93}
 #amon-pong .ap-cmd span{color:white;background:#09172add;padding:.46em .95em;border-radius:6px;font-size:.94em}
 #amon-pong .ap-cmd :empty{display:none}
 #amon-pong .ap-opts{position:absolute;top:max(env(safe-area-inset-top),2.35vh);right:max(1.6vw,env(safe-area-inset-right));display:flex;gap:6px}
 #amon-pong button{width:3.1em;height:3.1em;min-width:36px;min-height:36px;display:grid;place-items:center;
 font:700 .88em/1 system-ui,sans-serif;background:#061b32dd;color:#fff4d8;border:1px solid #fff4d899;border-radius:50%;padding:0;box-shadow:none;transform:none;cursor:pointer}
 #amon-pong button:hover{background:#a7142d}
 #amon-pong button svg{width:55%;height:55%;pointer-events:none;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
 #amon-pong button[aria-pressed=false] .ap-wave,#amon-pong button[aria-pressed=true] .ap-mute{display:none}
 @media(max-width:550px){#amon-pong .ap-team{padding:.35em .52em;gap:.38em}#amon-pong .ap-info{padding:0 .6em}
 #amon-pong .ap-opts{inset-inline:2vw;justify-content:space-between;pointer-events:none}#amon-pong button{pointer-events:auto}
 #amon-pong .ap-team b{font-size:1.75em}}
 @media(max-height:440px){#amon-pong .ap-cmd{bottom:1.6vh;font-size:10px;gap:2px}#amon-pong .ap-team b{font-size:1.7em}}
 body.touch-portrait #amon-pong.ap-small{background:linear-gradient(transparent var(--game-h),#122a47 var(--game-h),#071426)}
 .ap-small .ap-cmd{bottom:28%!important}
 </style>
 <div class="ap-top"><div class="ap-scores">
 <div class="ap-team"><span>Du</span><b>0</b></div>
 <div class="ap-info">Tisch ${table+1}<div>Bis 11</div></div>
 <div class="ap-team"><span>${opponent}</span><b>0</b></div>
 </div></div>
 <div class="ap-opts"><button aria-label="Ton" aria-pressed="true" title="Ton"><svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="ap-wave" d="M16 8q4 4 0 8m3-11q7 7 0 14"/><path class="ap-mute" d="m16 9 6 6m0-6-6 6"/></svg></button>
 <button aria-label="Tisch verlassen" title="Tisch verlassen (Esc)"><svg viewBox="0 0 24 24"><path d="M5 5l14 14m0-14L5 19"/></svg></button></div>
 <div class="ap-cmd" role="status"><strong></strong><span></span></div>`
 document.body.appendChild(hud)
 const teams=hud.querySelectorAll('.ap-team'),totals=hud.querySelectorAll('b'),info=hud.querySelector('.ap-info div')
 const label=hud.querySelector('.ap-cmd strong'),help=hud.querySelector('.ap-cmd span')
 const [sound,leave]=hud.querySelectorAll('button')
 leave.onclick=()=>exit()
 const text=(node,s)=>{if(node.textContent!==s)node.textContent=s}
 function draw(m,id,off,time,input,again){
   for(let j=0;j<2;j++){
     const i=j?1-id:id,on=i===m.server&&m.phase!==3?'1':'0'
     if(teams[j].dataset.on!==on)teams[j].dataset.on=on
     text(totals[j],String(m.pts[i]))
   }
   const verb=input==='pad'?'A':input==='key'?'Leertaste':input==='touch'?'Tippen':'Klick'
   const ctrl=input==='touch'?'Ziehen zum Lenken · Hoch oder tief für Spin':input==='pad'?'Stick lenkt und dreht · A für Tempo · B beendet':input==='key'?'A/D lenken · W/S Spin · Leertaste für Tempo':'Maus lenkt · Hoch oder tief für Spin · Klick für Tempo'
   const deuce=Math.min(...m.pts)>=10
   text(info,m.phase===1?m.streak+' ×':m.phase===3?'Ende':deuce?(m.pts[0]===m.pts[1]?'Einstand':'Vorteil'):'Bis 11')
   let a='',h=''
   if(off){a=off>3?'Verbindung unterbrochen':'Verbinde …'}
   else if(m.phase===0){
     a=m.server===id?'Aufschlag · '+verb:'Aufschlag '+opponent
     h=ctrl
   }else if(m.phase===1){
     if(time<2.1)h='Schläger vor den Ball bewegen'
   }else{
     a=m.phase===3?(m.win===id?'Gewonnen!':'Verloren'):(m.win===id?'Dein Punkt':'Punkt für '+opponent)
     h=m.phase===3?(again?'Warte auf Revanche …':verb+' für Revanche · × zum Verlassen'):['','Nicht erreicht','Netz','Aus'][m.reason]
   }
   text(label,a);text(help,h)
 }
 return {hud,sound,draw}
}

export function startMatch({T,root,camera,canvas,table,me,rival,send,exit,audioContext,sfx}){
 const solo=rival==null,host=solo||me<rival,id=host?0:1,sign=sgn(id)
 const visuals=objects(T,root,table),sound=clicks(audioContext,sfx)
 const pads=[paddle(),paddle()],mine=pads[id],sim=umpire(pads,solo,n=>{if(!muted)sound.play(n)})
 const m=sim.m,ui=panel(table,solo,quit),el=ui.hud
 const keys=new Set(),handlers=[]
 const display=centre(),world=new T.Vector3(),probe=new T.Vector3()
 let closed=false,leaving=false,muted=false,input=navigator.maxTouchPoints?'touch':'mouse'
 let seq=0,seen=-1,click=0,lastClick=0,roundId=0,vote=false,otherVote=false,got=solo
 let acc=0,sendIn=0,silence=0,event=0,rallyTime=0,span=1.2,small=false
 let prevA=true,prevB=true,axis=false
 function quit(){if(!closed&&!leaving){leaving=true;exit()}}
 function hear(target,type,fn){
   target.addEventListener(type,fn,true)
   handlers.push(()=>target.removeEventListener(type,fn,true))
 }
 function toggle(){ui.sound.blur();muted=!muted;ui.sound.setAttribute('aria-pressed',String(!muted));if(!muted)sound.unlock()}
 ui.sound.onclick=toggle
 function act(){
   if(closed||!got||silence>2)return
   if(m.phase===3){
     if(solo){sim.restart();rallyTime=0}
     else vote=true
   }else{
     click++
     if(host)sim.command(id)
   }
   sendIn=0
 }
 const validKeys=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','Escape','KeyM'])
 hear(window,'keydown',e=>{
   if(!validKeys.has(e.code))return
   if(e.target?.closest?.('#amon-pong button')&&['Space','Enter'].includes(e.code))return
   e.stopImmediatePropagation();e.preventDefault()
   if(e.repeat)return
   input='key';keys.add(e.code);sound.unlock();mine.spin=0
   if(e.code==='Escape')quit()
   if(e.code==='Space'||e.code==='Enter')act()
   if(e.code==='KeyM')toggle()
 })
 hear(window,'keyup',e=>keys.delete(e.code))
 hear(window,'blur',()=>keys.clear())
 function move(e){
   if(e.target.closest?.('button')||e.isPrimary===false)return
   const r=el.getBoundingClientRect()
   input=e.pointerType==='touch'?'touch':'mouse'
   mine.want=clamp(sign*(2*(e.clientX-r.left)/r.width-1)*span,-1.02,1.02)
   mine.spin=clamp((.59-(e.clientY-r.top)/r.height)*3.3,-1,1)
 }
 hear(el,'pointermove',move)
 hear(el,'pointerdown',e=>{
   if(e.target.closest?.('button')||e.isPrimary===false||e.button!==0)return
   e.preventDefault();e.stopPropagation()
   sound.unlock();el.setPointerCapture?.(e.pointerId)
   move(e);act()
 })
 function controls(dt){
   const down=(a,b)=>keys.has(a)||keys.has(b)
   if(input==='key'){
     mine.want=clamp(mine.want+dt*2.35*sign*(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')),-1.02,1.02)
     mine.spin=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')
   }
   const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)
   if(!pad)return
   const pressed=i=>!!pad.buttons[i]?.pressed
   const a=pressed(0),b=pressed(1),x=pad.axes[0]||0,y=pad.axes[1]||0
   if(Math.abs(x)>.15||Math.abs(y)>.15)axis=true
   if(axis||a&&!prevA||pressed(14)||pressed(15)){
     input='pad'
     if(axis)mine.want=clamp(sign*x,-1,1)
     if(pressed(14)||pressed(15))mine.want=clamp(mine.want+dt*2.35*sign*(pressed(15)-pressed(14)),-1,1)
     mine.spin=clamp(-y,-1,1)
     axis=Math.abs(x)>.15||Math.abs(y)>.15
   }
   if(a&&!prevA){sound.unlock();act()}
   if(b&&!prevB)quit()
   prevA=a;prevB=b
 }
 function sendState(){
   const p={s:++seq,r:roundId,v:vote}
   if(host){
     const b=m.ball
     p.d=[m.phase,...m.pts,m.server,m.win,m.streak,m.event,m.fx,m.reason,
       b.x,b.y,b.z,b.vx,b.vy,b.vz,pads[0].x,pads[0].spin,pads[0].hit,pads[1].hit].map(round)
   }else p.d=[round(mine.want),round(mine.spin),click]
   send(p)
 }
 function receive(p){
   if(solo||closed||!p||!Array.isArray(p.d)||p.d.length!==(host?3:19)||
      !Number.isSafeInteger(p.s)||p.s<=seen||!Number.isSafeInteger(p.r)||p.r<roundId||
      p.d.some(n=>!Number.isFinite(n)||Math.abs(n)>1e6))return
   if(host&&p.r!==roundId)return
   if(host){
     const [x,t,c]=p.d
     pads[1].want=clamp(x,-1.02,1.02);pads[1].spin=clamp(t,-1,1)
     if(c>lastClick&&Number.isInteger(c)){sim.command(1);lastClick=c}
     otherVote=p.v===true&&m.phase===3
   }else{
     const [phase,a,b,s,w,streak,n,fx,r,x,y,z,vx,vy,vz,u,t,h0,h1]=p.d
     if(![0,1,2,3].includes(phase)||![0,1].includes(s)||![-1,0,1].includes(w)||
        [x,y,z,u].some(k=>Math.abs(k)>3)||[vx,vy,vz].some(k=>Math.abs(k)>20))return
     if(p.r!==roundId){roundId=p.r;vote=false}
     if(m.phase!==phase||!got)Object.assign(display,{x,y,z})
     Object.assign(m,{phase,server:s,win:w,streak,reason:r})
     m.pts[0]=a;m.pts[1]=b;Object.assign(m.ball,{x,y,z,vx,vy,vz})
     pads[0].want=u;pads[0].spin=clamp(t,-1,1)
     pads[0].hit=clamp(h0,0,.23);pads[1].hit=clamp(h1,0,.23)
     if(n!==event&&got&&!muted&&[1,2,4,5].includes(fx))sound.play(fx)
     event=n
   }
   silence=0;got=true;seen=p.s
 }
 function view(){
   visuals.g.getWorldPosition(world)
   const aspect=(canvas.clientWidth||innerWidth)/Math.max(1,canvas.clientHeight||innerHeight)
   const fov=2*Math.atan(Math.max(.336,.563/aspect))*180/Math.PI
   if(camera.aspect!==aspect||camera.fov!==fov){
     camera.fov=fov;camera.aspect=aspect;camera.updateProjectionMatrix()
   }
   camera.position.set(world.x,world.y+2.14,world.z+sign*3.32)
   camera.lookAt(world.x,world.y+.87,world.z+sign*.54)
   camera.updateMatrixWorld()
   probe.set(world.x+sign,world.y+1.01,world.z+sign*1.50).project(camera)
   span=1/Math.max(.15,probe.x)
   const isSmall=canvas.clientHeight<innerHeight*.6
   if(isSmall!==small){small=isSmall;el.classList.toggle('ap-small',small)}
 }
 function update(dt){
   if(closed||leaving)return
   dt=clamp(dt||0,0,.1)
   sendIn-=dt;if(!solo)silence+=dt
   view();controls(dt)
   if(closed||leaving)return
   if(host){
     if(vote&&otherVote){roundId++;vote=otherVote=false;sim.restart();sendIn=0}
     if(got&&silence<1.6){
       acc+=dt
       while(acc>=step){sim.tick(step);acc-=step}
     }
     Object.assign(display,m.ball)
   }else{
     for(const p of pads){
       const x=p.x;p.x=damp(x,p.want,27,dt)
       p.v=clamp((p.x-x)/Math.max(.001,dt),-4.65,4.65)
     }
     // Project the last authoritative frame within one network interval.
     const t=m.phase===1?Math.min(.062,silence+.017):0
     for(const k of ['x','y','z']){
       const end=m.ball[k]+m.ball['v'+k]*t
       display[k]=damp(display[k],end,48,dt)
     }
     display.y=Math.max(top,display.y)
     display.z=clamp(display.z,-1.48,1.48)
   }
   if(!solo&&sendIn<=0){sendIn=Math.max(0,sendIn+1/24);sendState()}
   if(m.phase===1)rallyTime+=dt
   visuals.draw(m,pads,id,dt,display)
   ui.draw(m,id,!got?silence+.0001:silence>1.6?silence:0,rallyTime,input,vote)
 }
 function dispose(){
   if(closed)return
   closed=true
   for(const drop of handlers)drop()
   ui.sound.onclick=null
   el.remove();visuals.dispose();sound.close()
 }
 view()
 return {update,receive,dispose}
}

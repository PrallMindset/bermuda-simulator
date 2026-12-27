// Fox Underground — deterministic fixed-step match, metres and seconds.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),mix=(a,b,t)=>a+(b-a)*t
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
export const tuning={walk:2.45,run:5.35,accel:18,brake:24,turn:11,follow:8,stride:1.43,buffer:.205,stand:.76}
const moves=['','Schlag','Body Slam','Konter','Pin','Fox Driver','Seilwurf','Suplex','Clothesline','Stampfer','Aufrichten','Dropkick','Kniestoß','Powerbomb','DDT','German Suplex','Spear','Spinebuster','Chokeslam','Cutter']
// One clock, two performers. Times in seconds, paths in metres around a
// common anchor. Positive pitch folds the wrestler towards their opponent.
// Keyframes: time | carrier x, hip height, depth, pitch | partner x, height, depth, pitch.
const pairSpec={
 2:{hit:.45, land:1.18, recover:.46, endX:1.12,cost:16,damage:21,peak:.80,frames:[
 [0,0,.94,0,0, .76,.94,0,0],
 [.23,.04,.86,-.03,.22, .49,.94,.06,.12],
 [.44,.035,.615,-.105,.62, .44,.86,.112,.81],
 [.61,.02,.835,-.09,.10, .36,1.25,.16,.94],
 [.80,-.03,.96,-.06,-.20, .29,1.49,.18,.27],
 [.91,.035,.87,-.06,.08, .44,1.32,.16,-.51],
 [1.035,.12,.71,-.04,.56, .78,.94,.10,-1.16],
 [1.18,.19,.59,-.06,.98,1.12,.162,0,-1.55],
 [1.35,.12,.66,-.03,.69,1.12,.16,0,-1.55]]},
 5:{hit:.43,land:1.62,recover:.70,endX:1.12,cost:0,damage:42,peak:.99,frames:[
 [0,0,.94,0,0, .76,.94,0,0],
 [.26,.045,.85,.02,.28, .56,.9,.14,.36],
 [.48,.055,.59,.0,.62, .48,.9,.34,1.06],
 [.79,.03,.955,.04,-.13, .16,1.695,.18,1.48],
 [.99,.03,.955,.04,-.13,.14,1.69,.105,1.58],
 [1.17,.09,.96,.03,-.06,.33,1.72,.26,1.76],
 [1.33,.165,.81,-.06,.26,.56,1.51,.38,2.71],
 [1.47,.28,.64,-.09,.43,.885,1.01,.18,3.95],
 [1.62,.35,.51,-.14,.55,1.12,.19,0,4.73],
 [1.77,.33,.52,-.14,.50,1.12,.19,0,4.73],
 [2.00,.17,.57,-.09,.52,1.12,.19,0,4.73]]},
 7:{hit:.45,land:1.47,recover:.85,endX:-1.84,cost:20,damage:26,peak:.97,frames:[
 [0,0,.94,0,0,.76,.94,0,0],
 [.29,.04,.79,-.08,.31,.52,.9,.185,.88],
 [.50,.045,.62,-.12,.43,.545,.90,.17,1.33],
 [.73,.025,.864,-.10,.10,.355,1.46,.195,2.30],
 [.92,-.03,.963,-.10,-.09,.21,1.72,.19,2.99],
 [1.07,-.07,.91,-.11,-.24,.035,1.74,.18,3.21],
 [1.25,-.165,.752,-.14,-.83,-.775,1.501,.17,3.87],
 [1.36,-.23,.56,-.18,-1.28,-1.43,.93,.1,4.34],
 [1.47,-.22,.2,-.18,-1.54,-1.84,.19,0,4.73],
 [1.64,-.22,.22,-.23,-1.39,-1.84,.19,0,4.73],
 [1.89,-.15,.22,-.37,-.42,-1.84,.19,0,4.73],
 [2.09,-.02,.53,-.25,.36,-1.84,.19,0,4.73]]},
 13:{hit:.46,land:1.54,recover:.79,endX:1.17,cost:25,damage:30,peak:1.05,frames:[
 [0,0,.94,0,0,.76,.94,0,0],
 [.27,.02,.77,0,.4,.64,.86,.075,.81],
 [.51,.04,.578,0,.71,.64,.876,.07,1.47],
 [.68,.02,.77,0,.35,.537,1.322,.075,1.67],
 [.885,-.038,.92,0,-.17,.25,1.636,.03,.452],
 [1.042,-.05,.955,0,-.125,.105,1.536,.00,.135],
 [1.185,-.045,.84,0,.016,.205,1.45,0,-.12],
 [1.344,.017,.716,0,.252,.633,1.105,0,-.64],
 [1.54,.12,.18,0,.18,1.17,.156,0,-1.55],
 [1.73,.12,.21,0,-.23,1.17,.19,0,-1.55],
 [1.95,.07,.29,-.06,.24,1.17,.19,0,-1.55],
 [2.14,-.01,.60,-.04,.44,1.17,.19,0,-1.55]]},
 14:{hit:.34,land:.945,recover:.84,endX:.87,cost:15,damage:19,peak:.57,flip:true,frames:[
 [0,0,.94,0,0,.76,.94,0,0],
 [.23,.015,.94,-.07,.15,.66,.92,.08,.48],
 [.43,.04,.798,-.1,.25,.687,.898,.16,1.31],
 [.60,.025,.841,-.12,.069,.69,.925,.17,1.36],
 [.79,-.105,.632,-.16,-.61,.488,.823,.155,1.76],
 [.945,-.28,.166,-.17,-1.52,.445,.397,.168,1.939],
 [1.08,-.28,.20,-.26,-1.38,.53,.22,.26,1.54],
 [1.34,-.21,.23,-.27,-.23,.71,.22,.47,1.55],
 [1.58,-.16,.59,-.17,.48,.87,.19,.05,1.59]]},
 15:{hit:.47,land:1.31,recover:.85,endX:-1.35,cost:23,damage:28,peak:1.02,flip:true,frames:[
 [0,0,.94,0,0,.76,.94,0,0],
 [.29,.01,.765,-.18,.32,.477,.89,.12,.16],
 [.49,.05,.704,-.05,.41,.435,.857,.02,.38],
 [.65,.06,.56,0,.42,.409,.752,0,.44],
 [.88,.001,.89,-.035,-.37,.213,1.215,.01,-.21],
 [1.03,-.065,.90,-.10,-.94,-.334,1.289,.06,-.92],
 [1.17,-.16,.735,-.13,-1.64,-.887,.955,.108,-1.71],
 [1.31,-.23,.505,-.16,-2.085,-1.23,.445,.17,-2.16],
 [1.45,-.21,.43,-.23,-1.93,-1.33,.37,.15,-1.96],
 [1.62,-.16,.22,-.36,-1.33,-1.35,.19,.08,-1.55],
 [1.89,-.06,.35,-.24,.03,-1.35,.19,0,-1.55]]},
 16:{hit:.285,land:.785,recover:.72,endX:1.54,cost:17,damage:20,peak:.52,frames:[
 [0,0,.94,0,0,1.01,.94,0,0],
 [.13,-.09,.72,-.03,.63,.85,.93,.04,.05],
 [.285,.14,.53,-.09,1.12,.77,.91,.1,.25],
 [.48,.51,.69,-.10,1.35,1.083,1.06,.07,.434],
 [.608,.723,.601,-.10,1.31,1.287,.863,.03,-.263],
 [.785,.89,.346,-.168,1.351,1.54,.156,0,-1.55],
 [.92,.915,.36,-.25,1.362,1.54,.164,0,-1.55],
 [1.14,.728,.538,-.39,.76,1.54,.19,0,-1.55],
 [1.32,.42,.71,-.33,.42,1.54,.19,0,-1.55]]},
 17:{hit:.35,land:1.05,recover:.68,endX:1.26,cost:19,damage:24,peak:.73,frames:[
 [0,0,.94,0,0,.76,.94,0,0],
 [.25,.06,.71,-.08,.59,.56,.95,.07,.16],
 [.42,.13,.57,-.11,.755,.549,.793,.065,.485],
 [.66,.13,.866,-.1,.08,.538,1.37,.106,.315],
 [.775,.195,.84,-.13,.251,.657,1.342,.15,-.045],
 [.906,.317,.702,-.08,.72,.971,.976,.12,-.822],
 [1.05,.465,.516,-.09,1.29,1.26,.149,0,-1.55],
 [1.20,.435,.52,-.12,1.10,1.26,.172,0,-1.55],
 [1.42,.30,.53,-.17,.4,1.26,.19,0,-1.55]]},
 18:{hit:.42,land:1.325,recover:.52,endX:1.02,cost:22,damage:27,peak:.88,frames:[
 [0,0,.94,0,0,.76,.94,0,0],
 [.25,.07,.94,-.04,.04,.58,.94,.04,.01],
 [.49,.12,.668,-.07,.387,.58,.79,.08,-.13],
 [.78,.03,.95,-.03,-.121,.518,1.344,.02,-.15],
 [.93,.02,1.01,-.02,-.16,.49,1.4,.02,-.19],
 [1.04,.048,.908,-.01,.04,.57,1.275,.01,-.46],
 [1.18,.131,.745,-.01,.57,.824,.951,0,-1.099],
 [1.325,.211,.548,-.03,1.12,1.02,.155,0,-1.55],
 [1.46,.17,.62,-.04,.82,1.02,.19,0,-1.55]]},
 19:{hit:.365,land:1.04,recover:.84,endX:1.05,cost:17,damage:23,peak:.64,flip:true,frames:[
 [0,0,.94,0,0,.76,.94,0,0],
 [.26,.10,.86,-.25,.06,.62,.94,.05,.21],
 [.44,.16,.78,-.15,.26,.71,.95,.06,.65],
 [.655,.065,1.04,-.14,.12,.765,1.063,.115,.692],
 [.85,-.145,.74,-.13,-.71,.698,.884,.135,1.29],
 [1.04,-.37,.16,-.16,-1.56,.725,.31,.165,1.758],
 [1.19,-.36,.21,-.19,-1.48,.78,.20,.27,1.52],
 [1.44,-.30,.26,-.34,-.21,.84,.24,.47,1.54],
 [1.67,-.14,.53,-.25,.52,1.05,.19,.01,1.59]]}
}
for(const spec of Object.values(pairSpec)){
 const at=spec.land+spec.recover
 spec.frames.push([at,0,.94,0,0,spec.endX,.19,0,spec.flip&&spec!==pairSpec[15]?1.59:spec===pairSpec[5]||spec===pairSpec[7]?4.73:-1.55])
}
// Monotonic Hermite segments. Continuous velocity at passes, no overshoot
// at holds. The landing frame is an intentional abrupt change of speed.
function pairFrame(k,e){
 const s=pairSpec[k],frames=s.frames
 let j=0
 while(j<frames.length-2&&frames[j+1][0]<e)j++
 const a=frames[j],b=frames[j+1],h=b[0]-a[0],u=clamp((e-a[0])/h,0,1),v=1-u
 function slope(i,c){
  if(i===0||i===frames.length-1)return 0
  if(frames[i][0]===s.land){
   if(i!==j+1||c!==6&&c!==2)return 0
   const impact=(frames[i][c]-frames[i-1][c])/(frames[i][0]-frames[i-1][0])
   return Math.min(0,Math.max(-8.8,impact*1.12))
  }
  const p=frames[i-1],m=frames[i],q=frames[i+1],l=(m[c]-p[c])/(m[0]-p[0]),r=(q[c]-m[c])/(q[0]-m[0])
  return l*r>0?2*l*r/(r+l):0
 }
 const val=c=>a[c]+(b[c]-a[c])*u*u*(3-2*u)+h*u*v*(v*slope(j,c)-u*slope(j+1,c))
 return {ax:val(1),ay:val(2),az:val(3),ap:val(4),bx:val(5),by:val(6),bz:val(7),bp:val(8)}
}

// Fixed screen directions: neutral, right, up, down, left.
const regular=[2,6,7,14,15],strong=[13,16,18,17,19]
const signature=[
 [5,'Fox Driver'],[13,'Grande Bomb'],[15,'Schwabing Bridge'],[18,'Kellersturz'],
 [17,'Negroni Drop'],[16,'Max Impact'],[19,'Night Cutter'],[7,'Lucky Strike'],
 [14,'Backbeat'],[2,'Isar Slam'],[19,'Afterhour'],[7,'Orbit'],
 [17,'Stahlbeton'],[13,'Espresso Bomb'],[16,'Jungle Rush'],[19,'Dernier Acte'],
 [14,'Black Velvet'],[7,'Skyline'],[15,'Midnight Bridge'],[5,'Shogun Spin'],
 [18,'Türkenstraße 66'],[13,'Bass Drop'],[16,'Double J']
]
const fighter=i=>({x:i?1.52:-1.52,z:0,f:i?-1:1,life:100,power:0,rest:0,fall:0,hit:0,guard:0,walk:0,v:0,run:0,vx:0,vz:0,energy:100,phase:0,combo:0,chain:0,rope:0,spring:0,rev:0,buffer:0,queued:0,dir:0,heading:i?-1.57:1.57})
export function match(){return {p:[fighter(0),fighter(1)],t:-2.3,winner:-1,move:0,actor:0,elapsed:0,impact:0,pin:0,escape:0,notice:'',until:0,hits:0,freeze:0,reversal:0}}
const message=(m,s)=>{m.notice=s;m.until=m.t+.82}
function begin(m,i,k){m.special=false;m.actor=i;m.move=k;m.elapsed=0;m.pin=0;m.escape=0}
const throws=k=>pairSpec[k]!==undefined
const landing=k=>throws(k)?pairSpec[k].land:k===11?.375:k===12?.26:k===9?.43:k===8?.28:.23
const contact=k=>throws(k)?pairSpec[k].hit:k===11||k===12?landing(k):k===6?.45:k===10?.7:k===9?.43:k===8?.28:k===1?.23:.53
function hurt(m,a,b,damage,impact){
 b.life=Math.max(0,b.life-damage);b.power=Math.min(100,b.power+damage*.35)
 a.power=Math.min(100,a.power+damage*1.25);b.hit=.36
 m.impact=impact;m.freeze=Math.min(.067,impact*.21);m.hits++
}
export function fight(m,ins,dt=1/60){
 if(m.winner>=0)return
 m.t+=dt
 if(m.t<0)return
 const p=m.p,gap=()=>Math.hypot(p[1].x-p[0].x,p[1].z-p[0].z)
 for(let i=0;i<2;i++){
  const a=p[i],u=ins[i]
  if(!m.training&&u[2]){a.buffer=tuning.buffer;a.queued=u[2];a.dir=(u[3]&&(u[2]===2||u[2]===5)?5:0)+(Math.abs(u[0])>.42&&Math.abs(u[0])>=Math.abs(u[1])?(u[0]<0?4:1):u[1]<-.42?2:u[1]>.42?3:0)}
 }
 if(m.freeze>0){m.freeze-=dt;return}
 m.impact=Math.max(0,m.impact-dt)
 for(let i=0;i<2;i++){
  const a=p[i],b=p[1-i],u=ins[i]
  for(const key of ['rest','fall','hit','guard','run','chain','rev','buffer'])a[key]=Math.max(0,a[key]-dt)
  if(!a.buffer)a.queued=0
  if(!a.chain&&m.move!==1)a.combo=0
  if(!m.move&&!a.fall&&Math.abs(a.x-b.x)>.06)a.f=Math.sign(b.x-a.x)
  if(!a.fall&&!a.hit&&!a.rest&&a.queued===3&&(!m.move||m.actor!==i&&m.move!==4&&m.elapsed<contact(m.move))){
   a.guard=.345;a.rest=.72;a.queued=0
  }
  const free=!a.fall&&!a.hit&&!a.guard&&(!m.move||m.move===1&&m.actor!==i)
  const sprint=free&&!a.rest&&u[3]===1&&Math.hypot(u[0],u[1])>.18&&(m.training||a.energy>1)
  const speed=free?(a.rest?1:sprint?tuning.run:tuning.walk)*(.65+.35*Math.min(1,a.energy/30)):0
  a.energy=m.training?100:clamp(a.energy+dt*(a.fall?6:m.move||a.rest?0:sprint?-13:u[3]?0:14),0,100)
  let dx=u[0]*speed-a.vx,dz=u[1]*speed-a.vz
  const factor=Math.min(1,dt*(!free?55:Math.hypot(u[0],u[1])<.08?tuning.brake:tuning.accel)/Math.max(.0001,Math.hypot(dx,dz)))
  a.vx+=dx*factor;a.vz+=dz*factor
  const facing=Math.atan2(b.x-a.x,b.z-a.z)
  const target=a.run?Math.sign(a.v)*Math.PI/2:a.fall||m.move===4||throws(m.move)?a.heading:
   sprint&&Math.hypot(a.vx,a.vz)>.35?Math.atan2(a.vx,a.vz):facing
  const delta=target-a.heading
  a.heading+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*tuning.turn,dt*tuning.turn)
  a.x+=dt*(a.vx+a.v);a.z=clamp(a.z+a.vz*dt,-2.36,2.36)
  if(Math.abs(a.z)>=2.36&&a.vz*a.z>0)a.vz=0
  a.spring+=(-156*a.rope-9*a.spring)*dt;a.rope+=dt*a.spring
  if(Math.abs(a.x)>2.94){
   if(a.vx*a.x>0)a.vx=0
   if(a.run){a.spring=5;a.v=-Math.sign(a.x)*6.25;a.run=0;a.hit=.62;message(m,'REBOUND')}
   else {if(Math.abs(a.v)>1)a.spring=2;a.v*=-.23}
   a.x=clamp(a.x,-2.94,2.94)
  }
  a.v*=Math.exp(-dt*(a.run?.04:a.hit>.39?.85:a.fall?5:9))
 }
 if(!m.move||m.move===1||m.move===8){
  let d=gap()
  for(let pass=0;pass<4;pass++)if(d<.71&&!p.some(a=>a.fall)){
   let dx=p[1].x-p[0].x,dz=p[1].z-p[0].z
   let dxn=d>.001?dx/d:p[0].f,dzn=d>.001?dz/d:0
   for(let a of p){
    let delta=(a===p[1]?1:-1)*(.71-d)*.62
    let vn=a.vx*dxn+a.vz*dzn;if(vn*delta<0){a.vx-=vn*dxn;a.vz-=vn*dzn;a.walk=Math.min(a.walk,Math.hypot(a.vx,a.vz)/tuning.walk)}
    a.x=clamp(a.x+dxn*delta,-2.94,2.94);a.z=clamp(a.z+dzn*delta,-2.36,2.36)
   }
   d=gap()
  }
 }
 for(const a of p){
  const pace=Math.hypot(a.vx+(a.run?a.v:0),a.vz)
  a.walk=Math.min(1,pace/tuning.walk)*(a.fall?0:1)
  // Shorter steps at low stick pressure, longer steps when sprinting.
  const length=tuning.stride*(.38+.62*Math.min(1,pace/tuning.walk))+.69*clamp((pace-tuning.walk)/(tuning.run-tuning.walk),0,1)
  if(!a.fall)a.phase+=dt*pace*2*Math.PI/length
 }
 if(!m.move){
  const d=gap()
  if(m.training)return
  for(let j=0;j<2;j++){
   const i=(j+m.hits)%2,a=p[i],b=p[1-i]
   let k=a.queued
   if(!k||k===3||a.fall||a.hit||a.rest)continue
   a.queued=0
   if(b.fall>0){
    if(d>1.55){message(m,'NÄHER RAN');continue}
    if(k===4){
     if(Math.abs(b.x)>2.65||Math.abs(b.z)>2.16){message(m,'ROPE BREAK');a.rest=.5;continue}
     begin(m,i,4);b.fall=4;b.v=a.v=0;break
    }
    if(k===2||k===1){begin(m,i,k===2?10:9);b.fall=1.3;break}
    continue
   }
   if(k===4)continue
   if(k===5&&a.power<100){message(m,'ENERGIE FEHLT');continue}
   const rush=k===1&&Math.hypot(a.vx,a.vz)>3.1&&(a.vx*(b.x-a.x)+a.vz*(b.z-a.z))>d*2
   if(k!==1&&d>(k===2&&a.dir===6?1.78:1.13)){message(m,'ZU WEIT');a.rest=.16;continue}
   const finish=k===5
   if(finish)k=a.dir>=5?5:(signature[a.pick]||signature[0])[0]
   else if(k===2)k=a.dir>=5?strong[a.dir-5]:regular[a.dir]
   if(k===1){
    if(rush||Math.abs(b.v)>2.1)k=8
    else if(a.dir===2)k=11
    else if(a.dir===3)k=12
    else if(a.combo===2)k=8
   }
   let cost=finish?0:throws(k)?pairSpec[k].cost:k===11?18:k===12?10:k===1?5:k===8?11:16
   if(a.energy<cost){message(m,'LUFT HOLEN');a.rest=.28;continue}
   a.energy-=cost
   if(k===1){a.combo++;a.chain=1.12}else a.chain=a.combo=0
   a.f=Math.sign(b.x-a.x)||a.f;b.f=-a.f
   begin(m,i,k);m.reversal=0
   if(finish){a.power=0;m.special=a.dir>=5?2:1}
   if(throws(k)||k===6){b.v=a.v=0;b.run=0;a.vx=b.vx=a.vz=b.vz=0}
   break
  }
  return
 }
 const i=m.actor,a=p[i],b=p[1-i],k=m.move,old=m.elapsed
 // Stretch the peak of a signature only after the reversal window.
 const peak=m.special?pairSpec[k]?.peak:0
 m.elapsed+=dt*(peak?1-.42*ease(1-Math.abs(old-peak)/.145):1)
 const e=m.elapsed
 // Commit a short step towards the target. An opponent can still dodge.
 if((k===1||k===8||k===11||k===12)&&old<contact(k)){
  const d=gap(),duration=contact(k)
  const travel=t=>ease((t/duration-(k===11?.29:.09))/(k===11?.71:.91))
  const lunge=(k===8?.88:k===11?1.23:k===12?.46:.49)*(travel(e)-travel(old))
  const step=Math.min(lunge,Math.max(0,d-(k===11?1.04:k===12?.645:k===8?.74:.809)))/Math.max(.01,d)
  a.x+=step*(b.x-a.x);a.z+=step*(b.z-a.z)
 }
 if(k===11&&gap()<.985&&e<.31){
  const d=Math.max(.001,gap()),offset=(.985-d)*.27/d
  a.x=clamp(a.x+(a.x-b.x)*offset,-2.94,2.94);a.z=clamp(a.z+(a.z-b.z)*offset,-2.36,2.36)
 }
 if(k===4){
  const before=m.pin
  a.x=mix(a.x,b.x,.14);a.z=mix(a.z,b.z+.13,.14)
  m.pin=Math.min(3,Math.floor(e));b.fall=2
  if(before!==m.pin)m.impact=.12
  if(ins[1-i][2]===1){m.escape++;b.queued=0}
  if(m.escape>=Math.ceil(3+(100-b.life)*.118)){
   b.fall=.45;a.rest=.64;m.move=0;a.v=(Math.abs(b.x-a.f)>2.94?a.f:-a.f)*7;message(m,'KICK-OUT!')
  }else if(m.pin===3)m.winner=i
  return
 }
 const hit=contact(k),land=landing(k)
 if(k===10){
  b.fall=Math.max(0,.74-e)
  a.x=mix(a.x,clamp(b.x-.77*a.f,-2.94,2.94),.13);a.z=mix(a.z,b.z,.13)
  if(e>.75){m.move=0;b.hit=.44}return
 }
 if(k===9){if(old<land&&e>=land){hurt(m,a,b,7,.14);b.fall=.87;b.v=a.f*1.45}if(e>.7){m.move=0;a.rest=.25}return}
 if(throws(k)&&old<hit){
  const spec=pairSpec[k],s=pairFrame(k,e)
  const back=spec.endX<0
  const room=back?Math.abs(spec.endX)+.99:spec.endX+.96
  const low=back?-3.49+room:-2.40,high=back?2.47:3.49-room
  const t=ease(e/hit),was=ease(old/hit),alpha=Math.min(1,(t-was)/Math.max(1e-8,1-was))
  const offset=a.x*a.f
  a.x=mix(offset,clamp(offset,low,high),alpha)*a.f
  a.z=mix(a.z,clamp(a.z,-1.86,1.86),alpha)
  b.x=mix(b.x,a.x+a.f*s.bx,alpha);b.z=mix(b.z,a.z+s.bz,alpha)
 }else if(k===6&&e<hit){
  const approach=.035+.17*ease(e/.21)
  a.x=mix(a.x,clamp(a.x,-1.67,1.67),approach)
  b.x=mix(b.x,a.x+a.f*.49,approach);b.z=mix(b.z,a.z,approach)
 }
 if(e>=hit&&old<hit){
  if((k===1||k===8||k===11||k===12)&&gap()>(k===1?.99:k===11?1.24:k===12?.76:1.06)){
   // Finish the swing even when it misses, without applying damage.
   a.rest=k===11?.83:k===8?.39:.22;a.chain=0;return
  }
  if(b.guard>0){
   b.rest=b.guard=0;b.power=Math.min(100,b.power+21);b.rev=.44
   a.rest=0;a.guard=0;a.hit=0;m.impact=.12;m.hits++
   if(m.reversal<2){begin(m,1-i,2);m.reversal++;message(m,m.reversal===1?'KONTER!':'GEGENKONTER!')}
   else{a.hit=.88;a.v=-a.f*3.4;m.move=0;message(m,'BEFREIT!')}
   return
  }
  if(k===6){
   b.run=1.16;b.hit=1.25;b.v=a.f*7;b.life=Math.max(0,b.life-5);a.power=Math.min(100,a.power+15)
   a.rest=.15;m.move=0;message(m,'SEILWURF');return
  }
 }
 if(throws(k)&&e>=hit){
  const s=pairFrame(k,e)
  b.x=a.x+a.f*s.bx;b.z=a.z+s.bz;b.vx=b.vz=0
  if(e>=land)b.heading=(pairSpec[k].flip?a.f:-a.f)*Math.PI/2
 }
 if(old<land&&e>=land){
  const damage=m.special?42:throws(k)?pairSpec[k].damage:k===11?19:k===12?12:k===1?7:k===8?17:21
  hurt(m,a,b,damage,k===1?.12:m.special?.46:throws(k)?.23+damage*.004:.31)
  if(m.special)a.power=0
  if(k===1||k===8||k===11||k===12){
   let d=Math.max(.01,gap()),impulse=k===1?1.05:3.85
   b.vx=(b.x-a.x)*impulse/d;b.vz=(b.z-a.z)*impulse/d
  }
  b.v=throws(k)?0:k===11?4.6*a.f:k===12?.62*a.f:k===1?.61*a.f:k===7?-.87*a.f:k===8?3.2*a.f:.8*a.f
  if(k===12)b.hit=.59
  if(k!==1&&k!==12||b.life<=0)b.fall=2.15+(100-b.life)*.015
  a.rest=throws(k)?pairSpec[k].recover+.035:k===11?.79:k===12?.41:k===1?.215:k===7?.83:.44
  if(k!==1)message(m,(m.special===1?(signature[a.pick]||signature[0])[1]:moves[k]).toUpperCase())
 }
 if(e>land+(throws(k)?pairSpec[k].recover:k===11?.705:k===12?.37:k===1?.17:.25)){
  if(throws(k)){b.f=pairSpec[k].flip?a.f:-a.f;a.heading=a.f*Math.PI/2}
  m.move=0;m.special=false;m.reversal=0;m.pin=0
 }
}
function bot(m,ai){
 const a=m.p[1],b=m.p[0],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01
 let k=0
 if(m.t>ai.next){
  ai.next=m.t+.31+Math.random()*.32
  if(m.move===4&&m.actor===0){k=1;ai.next=m.t+.21+Math.random()*.16}
  else if(b.fall&&d<1.45)k=Math.abs(b.x)>2.65||Math.abs(b.z)>2.16?2:4
  else if(m.move&&m.actor===0&&Math.random()<.45)k=3
  else if(!m.move&&d>1.3&&d<2.17&&a.energy>30&&Math.random()<.42)return [0,-1,1]
  else if(!m.move&&d<.94&&a.energy>19&&Math.random()<.23)return [0,1,1]
  else if(d<1.11){
   if(a.power===100)k=5
   else if(a.energy>24&&Math.random()<.51){
    const x=Math.floor(Math.random()*5)
    return [x===1?1:x===4?-1:0,x===2?-1:x===3?1:0,2,Math.random()<.49?1:0]
   }else k=1
  }
 }
 return [k===2&&Math.random()<.22?Math.sign(dx):d>1.02?dx/d:0,k===2&&Math.random()<.38?-1:d>1.02?dz/d:0,k]
}
// Keep authoritative gameplay at 60 Hz. Sample a separate visual timeline at display rate.
const animated=['x','z','vx','vz','v','phase','walk','heading','rope','fall','guard','hit','rest']
function copyPose(dest,src){
 const players=dest.p
 Object.assign(dest,src);dest.p=players
 for(let i=0;i<2;i++)Object.assign(players[i],src.p[i])
}
function between(dest,prev,next,t){
 copyPose(dest,next)
 if(!prev||next.t<prev.t||next.t-prev.t>.18)return dest
 t=clamp(t,0,1)
 dest.t=mix(prev.t,next.t,t)
 if(prev.actor===next.actor&&prev.move===next.move)dest.elapsed=mix(prev.elapsed,next.elapsed,t)
 for(let i=0;i<2;i++){
  const a=prev.p[i],b=next.p[i],p=dest.p[i]
  for(const key of animated){
   if(key==='fall'&&b.fall>a.fall+.5)continue
   const d=b[key]-a[key]
   p[key]=a[key]+t*(key==='heading'?Math.atan2(Math.sin(d),Math.cos(d)):d)
  }
 }
 return dest
}
function visualTrack(){
 const prev=match(),curr=match(),out=match()
 let source,stamp=0,period=0,oldTime=-100
 const weight=[0,0]
 function capture(m,clock){
  if(source===m&&curr.t===m.t)return
  const gap=m.t-curr.t,reset=m!==source||gap<0||gap>.18
  copyPose(prev,reset?m:curr);copyPose(curr,m)
  if(reset){oldTime=clock;weight.fill(0)}
  period=reset?0:gap;source=m;stamp=clock
 }
 function sample(m,clock,alpha,guest){
  if(source!==m||m.t!==curr.t)capture(m,clock)
  const dt=clamp(clock-oldTime,0,.1);oldTime=clock
  between(out,prev,curr,guest&&period?(clock-stamp)/period:alpha)
  out.p.forEach((a,i)=>{
   const landed=throws(out.move)&&out.actor!==i&&out.elapsed>=landing(out.move)-.035
   if(landed||out.move===4&&out.actor!==i)weight[i]=1
   else weight[i]=a.fall?Math.min(1,weight[i]+dt/.265):0
   a.downMix=ease(weight[i])*ease(a.fall/tuning.stand)

  })
  return out
 }
 return {capture,sample}
}
function arena(T){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,60)
 scene.background=new T.Color(0x090c15);scene.fog=new T.Fog(0x090b18,4,19)
 const red=0xeb2541,blue=0x218bff,black=0x10131e,steel=0x404963,gold=0xffc639
 const mats=new Map(),cube=new T.BoxGeometry(),round=new T.SphereGeometry(.5,16,12),tube=new T.CylinderGeometry(.5,.5,1,14)
 function material(c){if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.56}));return mats.get(c)}
 const glow=color=>new T.MeshBasicMaterial({color})
 function add(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
 function obj(p,g,c,x,y,z,w,h,d){let o=add(p,new T.Mesh(g,material(c)),x,y,z);o.scale.set(w,h,d);return o}
 const box=(...a)=>obj(a[0],cube,...a.slice(1)),ball=(...a)=>obj(a[0],round,...a.slice(1)),cyl=(...a)=>obj(a[0],tube,...a.slice(1))
 function art(w,h,paint,lit=false){
  const c=document.createElement('canvas');c.width=w;c.height=h
  let q=c.getContext('2d');paint(q,w,h)
  let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return lit?new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}):new T.MeshStandardMaterial({map})
 }
 const logo=(q,w,h)=>{
  q.fillStyle='#141621';q.fillRect(0,0,w,h)
  q.save();q.translate(w/2,h/2);q.transform(1,0,-.17,1,0,0)
  for(let j of [-1,1]){q.fillStyle='#f6b829';q.fillRect(j<0?-w*.52:w*.315,-h*.23,w*.206,h*.46)}
  q.fillStyle='#f5f2e7';q.font='italic 1000 '+h*.62+'px sans-serif';q.textAlign='center';q.fillText('FOX',0,h*.10,w*.6)
  q.fillStyle='#ffbf2a';q.font='900 '+h*.19+'px sans-serif';q.fillText('U N D E R G R O U N D',0,h*.39,w*.72);q.restore()
 }
 const banner=art(1024,256,logo,true),ivory=glow(0xfaf8ec),warm=glow(gold)
 const mat=art(1024,1024,(q,w,h)=>{
  q.fillStyle='#a12336';q.fillRect(0,0,w,h)
  q.translate(512,512)
  for(let [r,c] of [[504,'#202334'],[488,'#f1e4bf'],[480,'#7f909f']]){
   q.beginPath();for(let i=0;i<8;i++){let f=Math.PI*(i+.5)/4;q.lineTo(Math.cos(f)*r,Math.sin(f)*r)}q.closePath();q.fillStyle=c;q.fill()
  }
  for(let i=0;i<62000;i++){q.fillStyle=i%2?'#ffffff16':'#00000012';q.fillRect(Math.random()*1024-512,Math.random()*1024-512,2,2)}
  q.globalAlpha=.46;q.scale(.49,.49);q.translate(-512,-128);logo(q,1024,256)
 })
 const floor=box(scene,black,0,-.58,0,7.44,.88,6.12)
 for(const j of [-1,1]){
  box(scene,black,0,-.08,3.045*j,7.44,.12,.038)
  box(scene,black,3.69*j,-.08,0,.06,.12,6.1)
 }
 const plane=new T.PlaneGeometry()
 const canvasMesh=new T.PlaneGeometry(7.36,6.08,46,38)
 const surface=obj(scene,canvasMesh,mat,0,-.012,0,1,1,1);surface.rotation.x=-Math.PI/2;surface.receiveShadow=true
 // Store the footprint and distance field only when a body lands.
 const deck=canvasMesh.attributes.position
 const weightMap=new Float32Array(deck.count),waveMap=new Float32Array(deck.count)
 const shock={t:-10,x:0,z:0,power:0,active:false}
 function loadCanvas(time,x,z,power){
  Object.assign(shock,{t:time,x,z,power,active:true})
  for(let i=0;i<deck.count;i++){
   const px=deck.getX(i),pz=-deck.getY(i)
   const edge=ease(Math.min(3.68-Math.abs(px),3.04-Math.abs(pz))/.42)
   const dx=px-x,dz=pz-z
   weightMap[i]=edge*Math.exp(-1.36*dx*dx-3.1*dz*dz)
   waveMap[i]=edge>.0001?Math.sqrt(dx*dx+dz*dz):100
  }
 }
 function updateCanvas(time){
  if(!shock.active)return
  const t=time-shock.t
  const live=t>=0&&t<.53
  // Local compression, small overshoot and a rapidly damped travelling wave.
  const sink=live?-.119*shock.power*Math.sin(t*35)*Math.exp(-t*14.3):0
  const crest=live?.023*shock.power*Math.exp(-t*6.6)*ease(t/.052):0
  for(let i=0;i<deck.count;i++){
   const r=waveMap[i],d=r-8.5*t
   const ripple=crest&&Math.abs(d)<.62?crest*(1-d*d/.3844)**2:0
   deck.setZ(i,sink*weightMap[i]+ripple)
  }
  deck.needsUpdate=true
  canvasMesh.computeVertexNormals()
  shock.active=live
  // Apply the visual deflection after IK. Simulation positions stay unchanged.
  if(live)for(const {root,shadow} of people){
   const dx=root.position.x-shock.x,dz=root.position.z-shock.z
   const travel=sink*Math.exp(-1.36*dx*dx-3.1*dz*dz)
   root.position.y+=travel
   shadow.position.y+=travel
   root.updateMatrixWorld(true)
  }
 }
 obj(scene,plane,banner,0,-.52,3.073,3.58,.86,1)
 box(scene,0x151928,0,-1.15,0,32,.2,25)
 box(scene,0x171421,0,2.4,-9,26,8,.35)
 obj(scene,plane,banner,0,2.25,-8.79,7,1.75,1)
 const halo=art(128,128,q=>{let g=q.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#e1efffd0');g.addColorStop(.28,'#9ccaff38');g.addColorStop(1,'#749fff00');q.fillStyle=g;q.fillRect(0,0,128,128)},true)
 halo.blending=T.AdditiveBlending
 const rope=new T.MeshStandardMaterial({color:0xc2ccd5,transparent:true,opacity:.12,depthWrite:false})
 for(let j of [-1,1]){
  for(let side of [-1,1]){
   const x=j*3.55,z=side*2.9
   cyl(scene,steel,x,.42,z,.17,2.38,.17)
   for(let y of [.48,.91,1.34]){
    box(scene,j<0?red:blue,x*.96,y,z*.95,.38,.245,.31).rotation.y=j*side*.68
    cyl(scene,black,x,y,side*2.9,.186,.085,.186)
   }
  }
  const neon=glow(j<0?red:blue)
  for(let z of [-8.7,-6.8,-4.9]){
   box(scene,steel,0,4.69,z,24,.13,.14)
   for(let x of [1.5,4.9,7.9]){
    box(scene,ivory,x*j,4.45,z,.92,.19,.2)
    obj(scene,plane,halo,x*j,4.45,z+.2,2.7,2.7,1)
   }
  }
  for(let i=0;i<7;i++)box(scene,neon,j*(4.4+i*.45),1.48,-8.68,.14,3.45,.14).rotation.z=-.42
  box(scene,neon,j*2.95,-.81,3.07,1.41,.039,.025)
  for(let k=0;k<4;k++)for(let n=0;n<11;n++){
   const x=j*(.68+n*.88),z=-4.5-k*1.03,y=-.97+k*.29
   box(scene,steel,x,y+.5,z,.71,.12,.67)
   box(scene,0x253049,x,y+.86,z-.29,.68,.67,.085)
   const shirt=[0x342535,0x1e2334,0x313d55,0x624046,0x646479,0x222019][(n*7+k*3)%6]
   ball(scene,shirt,x,y+.91,z,.62,.86,.46)
   for(let f of [-1,1]){
    let cheer=(n+k*3+j)%4===0
    ball(scene,shirt,x+f*.328,y+(cheer?1.32:1),z,.184,.52,.217).rotation.z=f*(cheer?-.49:.18)
    ball(scene,0x845447,x+f*.418,y+(cheer?1.67:.87),z+.12,.137,.41,.154).rotation.x=cheer?.24:-1.3
   }
   ball(scene,(n+k)%3?0x986857:0x684039,x,y+1.43,z,.302,.384,.31)
   ball(scene,black,x,y+1.53,z,.314,.228,.32)
  }
  for(let i=0;i<5;i++)box(scene,steel,j*5.2,-1+i*.11,1-i*.42,1.32,.19,.45)
  add(scene,new T.PointLight(j<0?0xff2856:0x257dff,72,12),j*4,2,-3.65)
 }
 add(scene,new T.HemisphereLight(0xfffaff,0x8580a5,.84))
 add(scene,new T.DirectionalLight(0xffead5,.45),3,6,4)
 add(scene,new T.PointLight(0xd0eeff,22,11),0,4,0)
 // Chairs and ring structure share static draw calls.
 let sets=new Map()
 for(let o of scene.children)if(o.isMesh&&!o.material.transparent){
  let key=o.geometry.id+'-'+o.material.id;if(!sets.has(key))sets.set(key,[]);sets.get(key).push(o)
 }
 for(let list of sets.values())if(list.length>1){
  let m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
  list.forEach((o,i)=>{o.updateMatrix();m.setMatrixAt(i,o.matrix);scene.remove(o)});scene.add(m)
 }
 const shade=art(128,128,q=>{let g=q.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#050419ce');g.addColorStop(1,'#06061700');q.fillStyle=g;q.fillRect(0,0,128,128)},true)
 function wrestler(i){
  const root=add(scene,new T.Group()),torso=add(root,new T.Group()),arms=[],legs=[]
  const shadow=obj(scene,plane,shade.clone(),0,.001,0,1.6,.96,1);shadow.rotation.x=-Math.PI/2
  const head=add(torso,new T.Group(),0,.726,.046)
  for(let j of [-1,1]){
   const arm=add(torso,new T.Group(),j*.209,.467,0),fore=add(arm,new T.Group(),0,-.32,0)
   arms.push({arm,fore})
   const leg=add(root,new T.Group(),j*.113,-.03,0),shin=add(leg,new T.Group(),0,-.444,0)
   legs.push({leg,shin})
  }
  const joints=[torso,head,...arms.flatMap(a=>[a.arm,a.fore]),...legs.flatMap(l=>[l.leg,l.shin])]
  return {root,torso,arms,legs,shadow,head,joints,last:joints.map(o=>o.quaternion.clone()),rotation:root.quaternion.clone(),offset:0}
 }
 const people=[wrestler(0),wrestler(1)]
 const spot=new T.DirectionalLight(0xffefd7,2.1)
 add(scene,spot,3,7,3)
 spot.castShadow=true;spot.shadow.mapSize.set(1024,1024)
 Object.assign(spot.shadow.camera,{left:-5,right:5,bottom:-5,top:5,near:.1,far:18})
 spot.shadow.camera.updateProjectionMatrix();spot.shadow.normalBias=.018;spot.shadow.bias=-.0003
 add(scene,new T.DirectionalLight(0xb4dcff,2.65),-2,3,-4)
 const cables=add(scene,new T.InstancedMesh(tube,material(0xabbccc),72))
 const farCables=add(scene,new T.InstancedMesh(tube,material(0xe6e5dc),36))
 const frontCables=add(scene,new T.InstancedMesh(tube,rope,36))
 farCables.frustumCulled=frontCables.frustumCulled=cables.frustumCulled=false
 const segment=new T.Object3D()
 let dirtyRopes=true
 const up=new T.Vector3(0,1,0),downAxis=new T.Vector3(0,-1,0)
 const V=(...a)=>new T.Vector3(...a)
 // A single, reusable burst of backlit sweat for strikes, chalk for mat impacts.
 const particles=new T.BufferGeometry(),dots=new Float32Array(24*3)
 const coords=new T.BufferAttribute(dots,3);particles.setAttribute('position',coords)
 const motes=add(scene,new T.Points(particles,new T.PointsMaterial({color:0xd9efff,size:.017,transparent:true,opacity:.76,depthWrite:false})))
 motes.frustumCulled=false;motes.visible=false
 const burst={time:-10,hits:0,origin:V(),sign:1,mat:false}
 const track={x:0,z:0,zoom:0,y:0,t:-20,yaw:0,look:.89,accent:0}
 function draw(m,renderer,w,h){
  const time=m.t,att=m.p[m.actor],def=m.p[1-m.actor],e=m.elapsed,k=m.move
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  const delta=clamp((time< -2.35?Math.abs(time-track.t):time-track.t),0,.067),snap=(time<track.t-.05&&time>=-2.35)||Math.abs(time-track.t)>.8
  track.t=time
  if(snap||m.hits<burst.hits)shock.t=-10
  const ropeAge=time-shock.t
  const resonating=ropeAge>=0&&ropeAge<.71
  const movingRopes=resonating||m.p.some(p=>Math.abs(p.rope)>.0005)
  if(dirtyRopes||movingRopes){
   let index=0
   const dir=V(),first=V(),end=V()
   const pulse=(side,height,front)=>{
    const separation=(front?2.9:3.45)-side*(front?shock.z:shock.x)
    const t=ropeAge-.017*Math.max(0,separation)
    return resonating&&t>0?shock.power*(.066-.008*separation)*Math.sin(t*(27+6*height))*Math.exp(-5.4*t):0
   }
   for(const side of [-1,1])for(const height of [.48,.91,1.34]){
    const recoil=pulse(side,height,false)
    for(let n=0;n<=12;n++){
     const z=(n/6-1)*2.9
     let dx=0
     for(const a of m.p)if(a.x*side>0)dx+=a.rope*Math.max(0,1-Math.abs(a.z-z)/3)*(1-(z/2.9)**4)
     end.set(side*(3.45+dx),height-(.042+recoil)*Math.sin(n*Math.PI/12)+dx*.11,z)
     if(n){
      dir.subVectors(end,first);segment.position.lerpVectors(first,end,.5)
      segment.scale.set(.041,dir.length()+.002,.041)
      segment.quaternion.setFromUnitVectors(up,dir.normalize());segment.updateMatrix()
      cables.setMatrixAt(index++,segment.matrix)
     }
     first.copy(end)
    }
   }
   for(const side of [-1,1]){
    const strands=side===1?frontCables:farCables
    index=0
    for(const height of [.48,.91,1.34]){
     const recoil=pulse(side,height,true)
     for(let n=0;n<=12;n++){
      const bow=Math.sin(n*Math.PI/12)
      end.set((n/6-1)*3.55,height-(.038+recoil)*bow,side*(2.9+recoil*.35*bow))
      if(n){
       dir.subVectors(end,first);segment.position.lerpVectors(first,end,.5)
       segment.scale.set(.048,dir.length()+.002,.048)
       segment.quaternion.setFromUnitVectors(up,dir.normalize());segment.updateMatrix()
       strands.setMatrixAt(index++,segment.matrix)
      }
      first.copy(end)
     }
    }
    strands.instanceMatrix.needsUpdate=true
   }
   cables.instanceMatrix.needsUpdate=true;dirtyRopes=movingRopes
  }
  for(let i=0;i<2;i++){
   const a=m.p[i],b=m.p[1-i],{root,torso,head,arms,legs,shadow}=people[i],mine=m.actor===i
   const walk=-Math.cos(a.phase)*a.walk,breath=Math.sin(time*3.4+i)
   const down=a.downMix??ease(a.fall/tuning.stand)
   const rising=a.fall>0&&a.fall<tuning.stand&&k!==4
   const rise=rising?1-a.fall/tuning.stand:0
   const sit=ease((rise-.04)/.41)*(1-ease((rise-.55)/.4))
   const tuck=ease((rise-.11)/.34)*(1-ease((rise-.49)/.49))
   const brace=ease((rise-.1)/.32)*(1-ease((rise-.5)/.43))
   const fallArc=!rising?Math.sin(down*Math.PI):0
   const jolt=ease((.37-a.hit)/.065)*ease(a.hit/.30)
   const block=ease((.36-a.guard)/.08)*ease(a.guard/.13)
   const attack=mine&&(k===1||k===8),point=contact(k)
   const wind=attack?ease(e/(point*.33))*(1-ease((e-point*.33)/(point*.40))):0
   const reach=attack?ease((e-point*.39)/(point*.55))*(1-ease((e-point-.016)/(k===8?.224:.161))):0
   const sideHit=k===8?-1:(a.combo%2?1:-1)
   const pinMove=k===4&&mine?ease(e/.35):0
   const arch=0,air=0,bend=0
   // Lead left. A deeper stance and counter-rotated shoulders keep the rear hand tucked.
   const recovery=rising?ease((rise-.66)/.34):1-down
   const base=recovery*(1-pinMove)
   const ready=(1-a.walk)*base
   const rhythm=Math.sin(time*4.83+i*2.7),settle=Math.cos(time*4.83+i*2.7)
   const load=ready*(.041+.01*rhythm+.058*block)
   const balance=ready*(.012*settle+.027*block)
   const boxing=attack&&k===1
   const punch=boxing?ease((e-.075)/.136)*(1-ease((e-.28)/.12)):0
   const rear=boxing&&sideHit<0
   let x=a.x,z=a.z,y=.939+.008*breath+.009*Math.abs(walk)-.19*bend-.037*wind-load,angle=-1.54*down

   const grab=mine&&(throws(k)||k===6||k===10)?ease(e/.21)*(1-ease((e-(k===6?.31:k===10?.43:landing(k)-.19))/.26)):0
   let yaw=m.t<0?a.f*.62:a.heading
   if(k===6)yaw=a.f*1.57
   if(a.run)yaw=Math.sign(a.v)*1.57
   {
    y=mix(y,.19+(people[i].model?.restLift||0),down)
    if(rising){
     y=mix(.19+(people[i].model?.restLift||0),y+.74*down,ease((rise-.385)/.615))+.045*tuck
     angle=-1.54*(1-ease((rise-.105)/.52))
    }else if(down)y+=.13*fallArc
   }
   if(k===4&&mine){y=mix(y,.445,pinMove);angle=1.47*pinMove;yaw*=1-pinMove}
   const vx=a.vx+(a.run?a.v:0),pace=Math.hypot(vx,a.vz),sprint=clamp((pace-tuning.walk)/(tuning.run-tuning.walk),0,1)
   const forward=(vx*Math.sin(yaw)+a.vz*Math.cos(yaw))/Math.max(.01,pace)
   const lateral=(vx*Math.cos(yaw)-a.vz*Math.sin(yaw))/Math.max(.01,pace)
   const flight=Math.sin(air*Math.PI)
   const flat=Math.max(down,arch,pinMove,ease(air/.23))
   const weight=1-flat
   const lean=reach*(k===8?.26:rear?.133:.092)-.054*wind
   const offset=balance+.055*reach-.034*wind-.048*jolt-.115*brace
   x+=Math.sin(yaw)*offset;z+=Math.cos(yaw)*offset
   const rig=people[i]
   // Absorb discontinuities on kick-out and transitions between chained moves.
   if(snap||!rig.prev)rig.prev=V(x,y,z)
   const prev=rig.prev
   if(air>0||snap)prev.set(x,y,z)
   else{
    const speed=Math.max(0,delta)*9
    prev.x+=clamp(x-prev.x,-speed,speed);prev.z+=clamp(z-prev.z,-speed,speed)
    prev.y+=clamp(y-prev.y,-speed,speed)
   }
   root.position.copy(prev);root.rotation.set(angle,yaw,0,'YXZ')
   rig.rotation.slerp(root.quaternion,snap||air>0?1:1-Math.exp(-delta*(rising?39:28)))
   root.quaternion.copy(rig.rotation)
   shadow.material.opacity=1;shadow.position.set(prev.x,.004,prev.z);shadow.scale.x=1.18+down;shadow.scale.y=.74+air*.2
   const coil=sideHit*((boxing?.215:.32)*wind-(k===8?.96:rear?.545:.285)*reach)
   const guardTurn=ready*(-.265+.025*rhythm+.135*block)*(1-(k===8?reach:0))
   const tired=.055*ease(1-a.energy/32)
   torso.rotation.set(weight*(.125+.2*sprint+lean+.44*bend-.39*jolt+tired+.018*breath+.69*(k===10&&mine?1-ease(e/.72):0))+.74*sit+.12*flight+.067*ready+.045*block,
     guardTurn+coil-walk*(.09+.13*sprint)*forward+.19*jolt*att.f+.21*brace,
     -.047*Math.sin(a.phase)*a.walk-.14*jolt*att.f+.29*brace-.17*fallArc)
   head.rotation.set(.035-.24*jolt-.34*bend+.22*flat-.38*sit-.16*sprint+.105*block-.09*ready,-coil*.59-guardTurn*.82,.12*jolt)

   const onBack=down*(1-sit)
   torso.rotation.x-=(.031+(rig.model?.restPitch??.09))*onBack
   head.rotation.x-=(.255+(rig.model?.restNod||0))*onBack
   arms.forEach(({arm,fore},n)=>{
    let side=n?1:-1
    arm.rotation.set(0,0,0);fore.rotation.set(0,0,0)
    const pumping=(.26+.68*sprint)*walk*side*forward
    arm.rotation.z=side*(.205+.16*block+.08*Math.abs(lateral)*a.walk+.15*jolt+.37*fallArc)
    arm.rotation.x=-.56-pumping-.53*block+.27*sprint+.035*breath+.31*jolt
    fore.rotation.x=-1.90+.56*sprint+.15*walk*side*forward-.13*block
    const guard=ready*(1-.83*jolt)
    const bringIn=guard*(1-(attack&&side===sideHit?Math.max(wind,reach):0))
    arm.rotation.x=mix(arm.rotation.x,(n?-.79:-.60)-.42*block+.053*settle,guard)
    arm.rotation.z=mix(arm.rotation.z,side*(.107+.065*block),guard)
    fore.rotation.x=mix(fore.rotation.x,(n?-2.02:-2.32)-.05*block-.047*settle,guard)
    fore.rotation.z=-side*((n?.24:.35)+.12*block)*bringIn
    if(attack){
     if(side===sideHit){
      arm.rotation.x+=(boxing?.22:.66)*wind
      arm.rotation.z+=side*wind*(k===8?.84:.19)
      const heightDiff=(people[1-i].model?.height||1.86)-(rig.model?.height||1.86)
      arm.rotation.x=mix(arm.rotation.x,(k===8?-1.94:-2.1)-clamp(.88*heightDiff,-.31,.27),reach)
      arm.rotation.z=mix(arm.rotation.z,side*(k===8?1.18:.09),reach)
      fore.rotation.x=mix(fore.rotation.x,-.14,reach)
     }else{
      arm.rotation.x+=reach*(k===8?1.23:.12)-.11*wind
      fore.rotation.x+=(k===8?.66:-.075)*reach
     }
    }
    arm.rotation.z=mix(arm.rotation.z,side*(.83-.18*n+.23*flight),flat)
    arm.rotation.x=mix(arm.rotation.x,.067-.035*n-.57*flight,flat)
    fore.rotation.x=mix(fore.rotation.x,-.183-.11*n-.54*flight,flat)
    const post=brace*(1-ease((rise-.47)/.22))
    arm.rotation.x=mix(arm.rotation.x,n?-1.39:.67-.14*post,brace)
    arm.rotation.z=mix(arm.rotation.z,side*(n?.28:.34),brace)
    fore.rotation.x=mix(fore.rotation.x,n?-.58:-.28,brace)
    arm.rotation.x=mix(arm.rotation.x,.21,pinMove);arm.rotation.z=mix(arm.rotation.z,side*.98,pinMove)
    const {leg,shin}=legs[n]
    // During support the foot travels opposite the root at constant speed.
    const phase=(a.phase/(2*Math.PI)+(n?0:.5))%1,contact=.52-.14*sprint
    const u=clamp((phase-contact)/(1-contact),0,1),swing=Math.sin(Math.PI*u)**2
    const length=tuning.stride*(.38+.62*a.walk)+.69*sprint
    const travel=length*(phase<contact?contact*.5-phase:contact*(u*u*(3-2*u)-.5)-(1-contact)*u*(1-u)*(1-2*u))*a.walk
    const width=.13-.064*sprint+.061*Math.abs(lateral)*a.walk
    const across=side*width+travel*lateral*.66
    // Subtract the pelvis shift at the ankles to keep the feet planted.
    const stagger=.219*(1-a.walk)
    const transfer=balance+reach*.055-.034*wind-.048*jolt
    let along=side*stagger+travel*forward-transfer+(n?.035:-.012)*punch,lift=(.078+.195*sprint)*swing*a.walk
    if(mine&&k===9&&n===0){lift+=.45*Math.sin(Math.PI*ease(e/.44));along=.3}
    const height=Math.max(.08,y-.061-lift-.083*walk*walk-.04*sprint-.028*reach)
    const knee=2*Math.acos(clamp(Math.hypot(height,along,across)/.94,.36,.999))
    leg.rotation.set(0,0,0,'ZXY');shin.rotation.set(0,0,0)
    leg.rotation.z=Math.atan2(across,height);leg.rotation.x=-Math.atan2(along,Math.hypot(height,across))-knee*.5;shin.rotation.x=knee
    const floorPose=Math.max(flat,brace)
    const thighAngle=-.115-.146*n-.84*flight-.47*fallArc
    leg.rotation.x=mix(leg.rotation.x,thighAngle,floorPose)
    leg.rotation.z=mix(leg.rotation.z,side*.18,floorPose)
    shin.rotation.x=mix(shin.rotation.x,.22+.31*n+1.01*flight+.42*fallArc,floorPose)
    if(rising){
     // Plant both heels as the knees draw in, keeping the lead leg staggered.
     const seated=1-ease((rise-.76)/.24)
     const draw=ease((rise-(n?.14:.04))/(n?.476:.593))
     const toe=mix(.845,n?.219:-.219+.288*brace,draw)+.115*brace
     const drop=y-.136-.09*Math.cos(angle)
     const flex=2*Math.acos(clamp(Math.hypot(drop,toe)/.865,.32,.998))
     const thigh=-Math.atan2(toe,drop)-angle-.5*flex
     leg.rotation.x=mix(leg.rotation.x,thigh,seated)
     shin.rotation.x=mix(shin.rotation.x,flex,seated)
    }
    if(pinMove){
     const straighten=Math.max(pinMove,arch)
     leg.rotation.x=mix(leg.rotation.x,pinMove?.15:-.23,straighten)
     shin.rotation.x=mix(shin.rotation.x,.22,straighten)
    }
    if(k===4&&!mine&&n===1){const pin=ease(e/.37);leg.rotation.x=mix(leg.rotation.x,-1.57,pin);shin.rotation.x=mix(shin.rotation.x,1.18,pin)}
   })
   root.userData.clench=(1-flat)*(.775-.246*a.walk+.218*reach)+.112*flat
   root.userData.support=null
   root.userData.kneel=0;root.userData.plantDrop=0
   root.userData.paired=throws(k);root.userData.gripClock=e;root.userData.grab=grab
   root.userData.ground=rising?ease((rise-.39)/.42):1-Math.max(flat,ease(air/.17))
   root.userData.strike=attack?reach:0
   root.userData.hop=weight*sprint*.038*Math.max(0,Math.cos(a.phase*2+.6))
   // Independent anticipation, explosive extension, follow-through and recovery.
   const curve=(a,b)=>ease((e-a)/(b-a)),beat=(a,b,c,d)=>curve(a,b)*(1-curve(c,d))
   const body=rig.root,sign=a.f||1
   const aim=V(Math.sin(yaw),0,Math.cos(yaw))
   const across=V(aim.z,0,-aim.x)
   function armPose(j,amount,swing,spread,fold){
    const {arm,fore}=arms[j]
    arm.rotation.x=mix(arm.rotation.x,swing,amount)
    arm.rotation.z=mix(arm.rotation.z,(j?1:-1)*spread,amount)
    fore.rotation.x=mix(fore.rotation.x,fold,amount)
   }
   function legPose(j,amount,thigh,knee,spread=.14){
    const {leg,shin}=legs[j]
    leg.rotation.x=mix(leg.rotation.x,thigh,amount);shin.rotation.x=mix(shin.rotation.x,knee,amount)
    leg.rotation.z=mix(leg.rotation.z,(j?1:-1)*spread,amount)
   }
   if(attack){
    const hook=k===8,fire=beat(point*.4,point,point+.058,hook?.527:.4)
    const follow=beat(point*.8,point+.044,point+.065,hook?.505:.397)
    const push=beat(0,point*.71,point+.016,hook?.514:.397)
    const step=hook?.038:rear?.012:-.014
    root.position.addScaledVector(aim,step*fire-(hook?.066:.018)*wind)
    torso.rotation.y+=sideHit*((hook?.33:.116)*wind-(hook?.24:rear?.175:.113)*follow)
    torso.rotation.x+=(hook?.1:.035)*fire+.09*wind
    torso.rotation.z-=sideHit*(.093*wind+.07*follow)
    head.rotation.y-=sideHit*.18*wind
    if(hook){
     legPose(0,push,-.19,.82,.21)
     legPose(1,push,-.75,.95,.17)
     armPose(0,fire,-1.7,1.14,-.27)
     armPose(1,fire,.95,.52,-.63)
    }else{
     armPose(sideHit>0?0:1,fire,-.63,.18,-2.17)
     armPose(sideHit>0?1:0,wind,rear?-.09:-.49,.22,-2.16)
    }
   }
   if(mine&&k===11){
    const squat=beat(0,.105,.115,.22),hop=curve(.108,.207),load=beat(.09,.24,.25,.37)
    const kick=beat(.225,.37,.407,.6),land=curve(.403,.674),recover=curve(.731,1.08)
    const back=beat(.14,.367,.651,.987)
    const up=curve(.64,.77)*(1-recover)
    const height=people[1-i].model?.height||1.86
    const peak=1.22+.52*(height-1.85)
    const ascent=clamp((e-.12)/.265,0,1),descent=clamp((e-.385)/.282,0,1)
    root.position.y=mix(.69,peak,1-(1-ascent)**2)-(peak-.215)*descent**2+.714*recover
    root.position.addScaledVector(aim,-.17*land*(1-recover))
    root.rotation.set(-1.51*back-.1*kick,yaw,.12*back,'YXZ')
    torso.rotation.set(.16+.48*squat+.54*load+.18*kick+.71*up,-.16*load,.09*back)
    head.rotation.x=.39*back-.25*squat
    for(let j=0;j<2;j++){
     armPose(j,squat,.78,.62,-.69)
     armPose(j,hop*(1-recover),-.81+.79*back,1.26-.6*up,-.32-.59*load)
     legPose(j,squat,-1.31,1.96,.21)
     legPose(j,load,-1.72-.17*j,1.96,.19)
     legPose(j,kick,-.29+.10*j,.14,.026)
     legPose(j,beat(.413,.57,.72,1.04),-.79-.14*j,1.14,.19)
     legPose(j,beat(.689,.874,.903,1.075),-1.53,2.1,.24)
    }
    root.userData.ground=clamp(1-hop+recover,0,1)
   }
   if(mine&&k===12){
    const pull=beat(0,.15,.25,.59),drive=beat(.095,.253,.303,.58),plant=beat(0,.126,.31,.566)
    torso.rotation.x+=.43*pull-.87*drive;torso.rotation.y+=.49*drive
    head.rotation.x+=.17*drive
    legPose(0,drive,-2.16,2.23,.04);legPose(1,plant,-.28,.44,.17)
    root.position.addScaledVector(aim,.11*drive)
    root.userData.hop+=.061*drive
   }
   if(!mine&&k===12){
    const fold=beat(.183,.309,.39,.63)
    torso.rotation.x+=1.03*fold;head.rotation.x+=.32*fold
    torso.rotation.z-=.16*fold
    legPose(0,fold,-1.04,1.57);legPose(1,fold,-.56,1.11)
    root.position.addScaledVector(aim,-.245*fold)
   }
   if(!mine&&(k===1||k===8||k===11)&&a.hit>0){
    const hard=k!==1,roll=hard?Math.sin(down*Math.PI):0
    const deflect=att.combo===1?1:-1
    torso.rotation.y+=-deflect*(hard?.55:.39)*jolt
    torso.rotation.z+=.155*jolt*deflect;head.rotation.y-=.48*jolt*deflect
    head.rotation.x-=.21*jolt
    armPose(0,jolt,hard?-1.32:-.79,hard?1.12:.45,hard?-.79:-1.41)
    armPose(1,jolt,hard?-1.78:-.57,hard?1.09:.29,hard?-.58:-1.37)
    if(hard){
     root.position.y+=roll*(k===11?.26:.17)
     legPose(0,roll,-.84,.71);legPose(1,roll,-.27,.42)
    }
   }
   if(throws(k)){
    const spec=pairSpec[k],s=pairFrame(k,e),end=spec.land,off=end+spec.recover
    const first=curve(0,.15),last=1-curve(off-.23,off)
    const dropStart=mine&&k===15?end-.119:end-.051
    const contactBlend=curve(dropStart,end+.001)*(1-curve(off-.144,off))
    const bounce=clamp((e-end)/.146,0,1)
    root.userData.plantDrop=contactBlend*(mine?.168:.147)*(1-.86*Math.sin(bounce*Math.PI))
    if(mine&&(k===16||k===17||k===5))root.userData.kneel=beat(end-.177,end+.015,end+.215,off-.132)
    const hard=first*(mine?last:1-curve(off-.235,off))
    root.userData.clench=mix(root.userData.clench,mix(.408,.063,curve(end-.19,end)),hard)
    const airborne=beat(spec.hit-.05,spec.hit+.2,end-.13,end+.19)
    const strain=beat(.04,spec.hit,spec.hit+.01,spec.peak)
    const drive=beat(spec.peak,end,end+.07,off)
    const f=att.f,dt=e-end
    const kick=beat(end-.035,end+.12,end+.13,off-.01)
    const recoil=dt>0?Math.sin(31*dt)*Math.exp(-dt*9)*last:0
    const handoff=curve(.015,spec.hit)
    // The partner slides into the initial hold only for the fraction of the
    // opening not yet covered by the footwork simulation.
    let px=mine?s.ax:mix((def.x-att.x)*f,s.bx,handoff)
    let pz=mine?s.az:mix(def.z-att.z,s.bz,handoff)
    let py=mine?s.ay:s.by+.04*Math.max(0,recoil)
    let pitch=mine?s.ap:s.bp
    const rot=mine?f:-f
    let yawOffset=0,roll=0,twist=0,ground=0
    let fold=0,bend=0,splay=.21,armSwing=-.2,flare=.55,curl=-.38
    let poseTorso=0,torque=0,neck=0
    for(const {fore} of arms)fore.rotation.z*=1-hard
    if(mine){
     // Squat with staggered planted feet. On bridges the angle belongs
     // to the pelvis, on upright shots the spine carries the forward lean.
     const drop=curve(end-.21,end),returning=curve(end+.19,off)
     let fall=0
     if(k===7||k===14||k===15||k===19)fall=beat(spec.peak-.07,spec.peak+.18,end+.19,off-.04)
     if(k===13||k===5||k===16||k===17)fall=beat(end-.25,end-.035,end+.17,off-.05)
     if(k===19)fall=Math.max(fall,beat(.4,.60,.85,1.10))
     ground=1-fall
     // Stagger the load under the opponent, extend through the hips, then
     // release the rear foot first into a fall or a turn.
     const pushOff=k===16?.264:k===19?.145:k===15?.765:k===7?1.046:k===14?.58:k===13?1.195:k===5?1.233:k===17?.756:end+.55
     const amount=beat(.045,Math.min(.243,pushOff),pushOff,pushOff+(k===19?.101:.177))*(1-curve(off-.265,off-.075))
     const advance=curve(.056,Math.min(.3,pushOff))
     if(amount>.001)root.userData.support={
      x:att.x+f*((k===18||k===2?.06:0)*advance),z:att.z-.035*advance,
      sign:f,amount,stance:.204-.054*advance,width:.234+.036*advance,
      compression:Math.max(-.022,.925-py)
     }
     const core=mix(.735,.085,fall)
     poseTorso=pitch*core;pitch-=poseTorso
     torque=(k===2?.68:k===5?-.71:k===17?.49:k===14?-.26:.13)*(strain-drive)
     neck=-poseTorso*.51+fall*.33-.12*airborne
     armSwing=-.82-.86*airborne;curl=-1.24+.84*airborne;flare=.3+.3*drive
     neck+=.20*drive-.15*strain
     if(k===15)neck+=.058*airborne-.23*beat(1.13,1.308,1.441,1.65)
     if(k===19)yawOffset=Math.PI*beat(.106,.48,1.223,off)
     if(k===14){
      const lockHead=beat(.12,.431,.601,.841)
      poseTorso+=.494*lockHead
      neck-=.23*lockHead
      torque-=.226*lockHead
      py-=.103*lockHead
     }
     if(k===5)yawOffset=.56*beat(.36,.86,.97,1.38)-.5*drive
     if(k===17)yawOffset=.38*beat(.3,.68,.71,1.1)
     if(k===16)roll=-.221*beat(.09,.31,.89,1.38)
     if(k===15){
      roll=-.114*beat(.86,1.12,1.47,1.89)
      py-=.031*beat(1.14,1.3,1.41,1.62)
     }
     for(let j=0;j<2;j++){
      const branch=j?1:-1
      const step=.18+.035*strain+.095*drive,plant=-branch*step+px*.36
      const depth=Math.max(.15,py-.085),width=.14+.075*strain
      const knee=2*Math.acos(clamp(Math.hypot(depth,plant,width)/.94,.27,.993))
      let thigh=-Math.atan2(-plant,depth)-.5*knee-pitch
      let shin=knee,spread=width+.06*strain
      if(fall){
       let tucked=beat(end+.12,end+.36,end+.48,off)
       let femur=-.29-.15*j,bent=.29+.21*j
       if(k===15){
        const dist=.44+j*.1,lift=Math.max(.08,py-.155)
        bent=2*Math.acos(clamp(Math.hypot(lift,dist)/((rig.model?.height||1.86)*.461),.22,.998))
        femur=-Math.atan2(dist,lift)-.5*bent-pitch-.093
       }
       if(k===13||k===5){
        femur=k===13?-1.58-pitch-j*.055:-1.24+j*.83
        bent=k===13?.13+.07*j:2.08
        spread=k===13?.56:.41
       }
       if(k===16||k===17){
        femur=k===16?-.115-j*.275:-.78-.24*j
        bent=k===16?.225+j*.445:1.55
        spread=.42+j*.18
       }
       if(k===19&&e<end){femur=.66*(1-drop)-.45;bent=1.03-.68*drop}
       if(k===7||k===14||k===19){
        femur-=(.33+.61*j)*airborne
        bent+=(.28+.18*j)*airborne
       }
       if(k===5||k===17){
        const kneel=beat(end-.19,end-.02,end+.11,end+.35)
        femur=mix(femur,-pitch-.16-.29*j,kneel)
        bent=mix(bent,1.838+.228*j,kneel)
       }
       const toe=mix(k===15?.47:.69,.17+.12*j,returning),heelHeight=Math.max(.065,py-.12)
       const draw=2*Math.acos(clamp(Math.hypot(heelHeight,toe)/(.45*(rig.model?.height||1.86)),.25,.995))
       femur=mix(femur,-Math.atan2(toe,heelHeight)-pitch-.5*draw-.11,tucked)
       bent=mix(bent,draw,tucked)
       thigh=mix(thigh,femur,fall);shin=mix(shin,bent,fall)
      }
      legPose(j,hard,thigh,shin,spread)
      if(k===16){
       const slide=beat(.426,.694,1.126,1.356)
       // Pull a knee forward while both hands are bearing weight. Folding
       // the shin late would force the pelvis straight up through the body.
       const kneel=curve(.866+.023*j,1.138+.036*j)
       const angle=mix(1.11-j*.26,-.144-.47*j,kneel)
       legPose(j,slide,-pitch+angle,mix(.46+.32*j,1.84+.23*j,kneel),.29+.17*j)
      }
      const release=beat(end-.06,end+.096,end+.14,end+.36)
      const reachDown=k===16||k===17||k===5
      const impactSwing=reachDown?-.45:k===13?-.89:k===5?-.48:-.06
      armPose(j,hard,mix(armSwing+.25*j*drive,impactSwing,release),flare+.19*release,mix(curl,-.22,release))
      if(k===18&&j)armPose(j,beat(.47,.80,1.081,1.476),.52,.81,-.698)
      if(k===7||k===14||k===15||k===19){
       const absorb=beat(end-.074,end+.081,end+.183,off-.052)
       armPose(j,absorb,.062-.065*j,.991-.17*j,-.23-.13*j)
      }
      if(k===13&&j===1)armPose(j,beat(end-.06,end+.089,end+.21,off-.076),-.42,.54,-.48)
     }
    }else{
     // A shared start pose, followed by move-specific tuck, rotation and release.
     const crouched=1-curve(spec.hit-.10,spec.hit+.15)
     ground=crouched
     
     const baseLean=pitch*crouched*.89
     poseTorso=baseLean+.12*airborne+.10*kick;pitch-=baseLean
     neck=-.47*baseLean+.32*kick+.18*airborne
     const trailing=beat(spec.hit-.10,spec.peak,end-.11,end+.08)
     fold=-.20-.38*trailing-.35*kick
     bend=.26+.55*trailing+.20*kick
     splay=.18+.06*trailing
     armSwing=-.22-.57*trailing-.17*kick;flare=.54+.62*trailing+.26*kick;curl=-.43-.29*trailing
     if(k===2){
      const crossBody=beat(.35,.65,.82,1.16)
      roll=-1.31*crossBody; yawOffset=.344*crossBody
      bend+=.19*trailing;fold-=.28*trailing
     }
     if(k===5){
      const shoulder=beat(.44,.77,1.04,1.48)
      yawOffset=-1.45*shoulder;twist=1.37*shoulder
      fold+=.37*shoulder; bend-=.27*shoulder
      armSwing+=.54*shoulder;flare-=.84*shoulder
     }
     if(k===7){
      const vertical=beat(.48,.91,1.07,1.38)
      fold+=.44*vertical;bend-=.6*vertical;splay-=.09*vertical
      armSwing-=.71*trailing;flare-=.68*vertical
      yawOffset=.24*trailing
     }
     if(k===13){
      const sit=beat(.49,.84,1.27,1.57)
      splay+=.85*sit;fold-=.985*sit;bend+=.45*sit
      poseTorso+=.21*sit-.24*beat(.31,.53,.74,.96);neck-=.28*sit
      armSwing-=.75*sit;flare-=.82*sit
     }
     if(k===15){
      yawOffset=-Math.PI*curve(.043,.46)
      const overhead=beat(.751,1.225,1.36,1.8)
      fold-=.54*overhead;bend+=.48*overhead;neck+=.33*overhead
      armSwing-=1.05*overhead;flare-=.37*overhead
     }
     if(k===14||k===19){
      const over=curve(end+.105,off-.153)
      twist=Math.PI*over
      const dive=curve(end-.29,end-.005)
      // Fall chest-first, then roll across one shoulder with bent knees.
      fold=mix(-s.bp-.27,.306,dive)-.565*over
      bend=.566-.306*over
      poseTorso-=.14*dive*(1-over)
      armSwing+=.26*trailing;flare-=.37*trailing
      neck-=.24*trailing
      poseTorso*=1-over
     }
     if(k===16){
      fold-=.253*trailing-.21*beat(.625,.725,.79,.875);bend+=.26*trailing
      armSwing-=.59*trailing;flare+=.13*trailing
     }
     if(k===17){
      fold-=.66*trailing;splay+=.43*trailing;bend+=.47*trailing
      armSwing-=.39*trailing;flare-=.41*trailing
     }
     if(k===18){
      fold+=.31*trailing;bend+=.25*trailing
      armSwing-=1.23*trailing;flare-=.64*trailing
      neck-=.38*trailing
     }
     for(let j=0;j<2;j++){
      const side=j?1:-1
      const frontRoll=k===14||k===19
      const liftLeg=(j?k===18?-.76:-.31:.12)*trailing
      let thigh=fold+(frontRoll?.085*j:liftLeg-(j?.15:.52)*kick)
      let knee=bend+(.35*j+.07)*trailing+.26*j
      // The plant uses the partner's own knee angle until takeoff.
      const bendKnee=2*Math.acos(clamp((py-.045)/.951,.38,.99))
      thigh=mix(thigh,-.5*bendKnee-pitch+.13*side,crouched)
      knee=mix(knee,bendKnee,crouched)
      legPose(j,hard,thigh,knee,splay)
      const spreadArms=(k===14||k===19)?0:beat(end-.132,end,end+.091,off-.035)
      const ricochet=(k===15||k===7)?.56:.16
      armPose(j,hard,mix(armSwing-.1*j,-.015-ricochet*kick,spreadArms),mix(flare+.12*j,.97+.15*j,spreadArms),mix(curl-.19*j,-.12-.13*j,spreadArms))
     }
    }
    if(!mine){
     const liftBias=clamp(((people[m.actor].model?.height||1.86)-1.86)*.66,-.153,.089)
     py+=liftBias*airborne*(k===13||k===18||k===5||k===7?1:.35)
     if(k===5){
      const pop=beat(.957,1.137,1.205,1.37)
      pz+=.074*beat(.29,.5,1.31,1.53)
      const around=beat(.52,.67,.71,.83)
      pz+=.167*around
      px+=.17*pop+.086*beat(.585,.705,.96,1.14)+.136*beat(1.13,1.21,1.28,1.36)
      py+=.089*pop+.193*beat(.51,.647,.705,.91)
     }
     if(k===13)pz+=.127*beat(.19,.35,.72,.92)
    }
    // Let the shoulders arrive just before the hips, then allow an
    // asymmetric leg kick, exhale and drape both forearms onto the canvas.
    const rollOff=curve(end+.14,off-.035)
    if(!mine&&k!==14&&k!==19){
     const reaction=beat(end-.16,end-.018,end+.087,end+.28)
     const settle=curve(end-.045,end+.235)
     const bendAway=beat(end+.025,end+.17,end+.18,off)
     neck+=.32*reaction+.16*bendAway
     poseTorso-=.033*reaction+.041*settle*(1-rollOff)
     torque+=.10*bendAway
     for(let j=0;j<2;j++){
      const drift=curve(end-.083+.034*j,end+.115+.074*j)
      armPose(j,drift,mix(-.27-.18*j,.067-.035*j,settle),.83-j*.18,-.204-.11*j)
     }
    }
    if(!mine){
     const lie=curve(end+(k===14||k===19?.39:.10),off-.03)
     const terminal=spec.frames.at(-1)[8],delta=Math.cos(terminal)
     poseTorso=mix(poseTorso,-(rig.model?.restPitch??.09)-delta,lie)
     neck=mix(neck,-(rig.model?.restNod||0),lie)
     py+=(rig.model?.restLift||0)*lie
    }
    const sign=f
    const startYaw=a.heading
    const targetYaw=rot*Math.PI/2+sign*yawOffset
    const worldYaw=startYaw+Math.atan2(Math.sin(targetYaw-startYaw),Math.cos(targetYaw-startYaw))*first
    root.position.set(att.x+sign*px,py,att.z+pz)
    root.rotation.set(pitch,worldYaw,roll*sign,'YXZ')
    if(twist)root.rotateY(twist*sign)
    rig.rotation.copy(root.quaternion);rig.prev.copy(root.position)
    torso.rotation.set(mix(torso.rotation.x,poseTorso,hard),mix(torso.rotation.y,torque*sign,hard),torso.rotation.z*(1-hard))
    head.rotation.set(mix(head.rotation.x,neck,hard),-.33*torque*sign,0)
    root.userData.hop=0;root.userData.ground=ground;root.userData.grab=1
    shadow.position.set(root.position.x,.004,root.position.z)
    shadow.scale.x=1.19+.83*Math.abs(Math.sin(pitch));shadow.scale.y=.74+.25*Math.abs(Math.sin(roll))
    shadow.material.opacity=.98-.56*clamp((py-1)/.8,0,1)
   }
  }
  people.forEach((rig,i)=>{
   const fast=rig.root.userData.strike||rig.root.userData.grab
   rig.joints.forEach((o,j)=>{
    const rate=j>=6?43:fast?63:30
    rig.last[j].slerp(o.quaternion,snap?1:1-Math.exp(-delta*rate))
    o.quaternion.copy(rig.last[j])
   })
   rig.model?.pose(rig,rig.root.userData.ground)
  })
  if(!throws(k))for(let i=0;i<2;i++){
   const actor=people[i].model
   if(actor&&m.p[i].fall>0){actor.matBrace(m.p[i].f);actor.commit()}
  }
  // Paired moves have shared world-space contact points, evaluated after grounding both rigs.
  const striker=people[m.actor].model,receiver=people[1-m.actor].model
  if(k&&striker&&receiver){
   const axis=V(def.x-att.x,0,def.z-att.z).normalize(),cross=V(axis.z,0,-axis.x)
   const range=Math.hypot(def.x-att.x,def.z-att.z)
   const arc=(a,b,c,d)=>ease((e-a)/(b-a))*(1-ease((e-c)/(d-c)))
   const hold=(model,j,goal,weight,flare=.4,high=-1)=>{
    const pole=cross.clone().multiplyScalar((j?1:-1)*flare);pole.y=high
    model.reachHand(j,goal,pole,weight)
   }
   if(k===1||k===8){
    const j=k===8?0:att.combo%2,side=j?1:-1,h=contact(k)
    const power=arc(h*.4,h*.92,h+.024,h+.147)*ease((1.29-range)/.32)
    const goal=receiver.joint(k===8?'neck':'Head')
    goal.y+=k===8?-.055:.022
    goal.addScaledVector(axis,k===8?-.118:-.202)
    goal.addScaledVector(cross,k===8?-.225:side*(.014+.15*(1-ease(e/h))))
    hold(striker,j,goal,power,k===8?-1.35:j?.37:1.04,k===8?.28:-.85)
   }
   if(throws(k)){
    const spec=pairSpec[k],end=spec.land
    const release=k===18?.175:k===15?.097:k===13?.082:k===7?.153:k===14||k===19?.088:.115
    const w=arc(.018,spec.hit*.87,end-release,end+.044)
    const take=ease((e-spec.hit*.35)/(.53*spec.hit+.11))
    const axis=V(att.f,0,0),side=V(0,0,-att.f)
    const shifted=(pt,x,y,z)=>{pt.addScaledVector(axis,x).addScaledVector(side,z);pt.y+=y;return pt}
    const nearMat=arc(end-.087,end+.065,end+.143,end+spec.recover*.674)
    const crest=arc(spec.hit,spec.peak,end-.24,end)
    for(let j=0;j<2;j++){
     const out=j?1:-1,near=j?'Right':'Left',own=j?'Left':'Right'
     // Catch the near shoulder and opposite ribs. Work in the ring frame
     // while the carried body is turning upside down or spinning.
     const start=shifted(receiver.joint(near+'Arm'),-.083,-.033,out*.022)
     let dest,grip=w,flare=.89,under=-.82
     if(k===2){
      dest=j?shifted(receiver.joint('Spine'),-.059,-.069,.055):
       shifted(receiver.joint('RightUpLeg'),-.089,-.085,-.067)
      under=-1.24
     }else if(k===5){
      dest=j?shifted(receiver.joint('Spine01'),-.074,-.105,.085):
       shifted(receiver.joint('Hips'),-.085,-.076,-.086)
      under=-1.16
     }else if(k===7){
      dest=j?shifted(receiver.joint('neck'),-.084,.051,.041):shifted(receiver.joint('Hips'),-.079,-.04,-.083)
      under=j?.03:-1.22
     }else if(k===13||k===17){
      const hip=receiver.joint(near+'UpLeg')
      const wrap=hip.clone().lerp(receiver.joint(near+'Leg'),k===13?.29:.23)
      dest=shifted(wrap,-.034,-.03,out*.044)
      under=-.88
     }else if(k===14||k===19){
      const chin=receiver.joint('Head').lerp(receiver.joint('neck'),.4)
      dest=j?shifted(receiver.joint('Spine'),-.052,.066,.059):shifted(chin,-.055,-.076,.042)
      if(k===19)dest=j?shifted(chin,.033,.015,.025):shifted(receiver.joint('neck'),.047,.096,-.019)
      under=k===14?-.26:.28;flare=1.1
     }else if(k===15){
      const waist=receiver.joint('Spine02').lerp(receiver.joint('Spine01'),.28)
      const normal=receiver.joint('Spine').sub(receiver.joint('Hips')).normalize()
      dest=shifted(waist,.119*normal.y,-.119*normal.x*att.f+(j?.022:-.016),out*.078)
      under=-1.12;flare=1.16
     }else if(k===16){
      dest=shifted(receiver.joint('Hips'),.05,-.015,out*.11)
      under=-.85
     }else if(k===18){
      dest=j?shifted(receiver.joint('Spine01'),-.14,-.045,.075):shifted(receiver.joint('neck'),-.105,-.023,-.026)
      if(j)grip*=1-ease((e-.57)/.198)
      under=-1.17;flare=.53
     }
     const pole=side.clone().multiplyScalar(out*flare);pole.y=under
     const palm=start.lerp(dest,take)
     // Roll out of the landing on a posted palm, never slide a straight arm
     // through the opponent. Keep the elbow just shy of extension.
     let post=0
     if(k===16||k===17||k===13&&j===0){
      post=nearMat*(k===17?.88:1)
      const shoulder=striker.joint(own+'Arm')
      const brace=shifted(shoulder,k===13?-.178:.08,0,out*.205)
      brace.y=.134
      palm.lerp(brace,post);grip=Math.max(grip,post);pole.y=mix(pole.y,.15,post)
     }
     striker.reachHand(j,palm,pole,grip)
    }
    for(let j=0;j<2;j++){
     const out=j?1:-1,near=j?'Right':'Left'
     let other=shifted(striker.joint(near+'Arm'),.051,-.063,out*-.025)
     let lock=arc(.069,spec.hit,spec.peak-.086,spec.peak+.106)
     if(k===18){
      other=striker.joint('RightForeArm').lerp(striker.joint('RightHand'),j?.76:.36)
      other.y+=.028;lock=arc(.1,.34,.896,1.128)
     }else if(k===15){
      other=striker.joint((j?'Left':'Right')+'ForeArm').lerp(striker.joint((j?'Left':'Right')+'Hand'),.7)
      lock=arc(.29,.49,.805,1.045)
     }else if(k===13){
      other=shifted(striker.joint(near+'Arm'),.018,.085,-out*.036)
      lock=arc(.094,.32,1.105,1.369)
     }else if(k===16||k===17){
      other=shifted(striker.joint('Spine'),-.09,.085,-out*.095)
      lock=arc(.109,spec.hit,spec.hit+.051,spec.peak+.091)
     }else if(k===7){
      if(j)other=shifted(striker.joint('neck'),-.137,.044,.036)
      lock=arc(.096,.35,j?1.108:.59,j?1.321:.824)
     }else if(k===14||k===19){
      other=shifted(striker.joint('Spine01'),.008,-.064,-out*.173)
      lock=arc(.052,.308,spec.peak-.1,spec.peak+.14)
     }
     const pole=side.clone().multiplyScalar(-out*.826);pole.y=-.67
     receiver.reachHand(j,other,pole,lock)
    }
   }
   if(k===6||k===10||k===12){
    const until=k===6?.45:k===10?.72:k===12?.49:landing(k)
    const grip=arc(.018,k===12?.14:.24,until-(k===12?.145:.16),until)
    const lift=throws(k)?ease((e-.35)/.31):0
    for(let j=0;j<2;j++){
     const side=j?1:-1
     let goal=receiver.joint(j?'Spine':'Spine01')
     if(k===12)goal=receiver.joint('neck')
     else if(k===6)goal=receiver.joint('LeftForeArm')
     else if(k===10)goal=receiver.joint(j?'RightArm':'neck')
     else if(!j)goal.lerp(receiver.joint('Hips'),lift)
     if(k!==6)goal.addScaledVector(cross,side*(k===12?.096:.127))
     goal.addScaledVector(axis,-.089)
     hold(striker,j,goal,grip,.8,-1)
     if(k!==6&&k!==10){
      const lock=striker.joint(j?'RightArm':'LeftArm')
      lock.addScaledVector(axis,.05)
      hold(receiver,j,lock,arc(.08,.255,k===12?.27:.49,k===12?.41:.75),-.76,-.8)
     }
    }
   }
   if(k===4){
    hold(striker,0,receiver.joint('LeftLeg'),ease(e/.35),-.4,.7)
    hold(striker,1,receiver.joint('LeftArm'),ease(e/.26),.8,-1)
   }
   if(throws(k)&&e>landing(k)-.30){
    striker.matBrace(att.f);receiver.matBrace(-att.f)
   }
   striker.commit();receiver.commit()
  }
  for(const rig of people)rig.model?.gripFingers(rig)
  if(snap||m.hits<burst.hits){burst.hits=m.hits;burst.time=-10}
  if(m.hits>burst.hits&&m.impact>.02){
   const landed=throws(k)&&e>=landing(k)-.075
   burst.hits=m.hits;burst.time=time;burst.sign=att.f;burst.mat=landed||k===9
   if(burst.mat){
    const center=receiver?receiver.joint('Hips').lerp(receiver.joint('Spine01'),.66):def
    burst.origin.set(center.x,.025,center.z)
    if(landed)loadCanvas(time,center.x,center.z,clamp(.65+.9*m.impact,.77,1.06))
   }
   else if(receiver)burst.origin.copy(receiver.joint(k===11||k===12?'Spine':'Head')).addScaledVector(V(att.f,0,0),-.085)
   else burst.origin.set(def.x,1.58,def.z)
  }
  const age=time-burst.time,matHit=burst.mat,recoil=age>=0?Math.exp(-age*12):0
  motes.visible=age>=0&&age<(matHit?.37:.265)
  if(motes.visible){
   const t=age,base=burst.origin
   motes.material.opacity=(matHit?.45:.84)*(1-ease(t/(matHit?.37:.265)))
   motes.material.size=matHit?.028:.014
   for(let j=0;j<24;j++){
    const angle=j*2.39996,speed=1+(j%7)*.34
    coords.setXYZ(j,base.x+(matHit?Math.cos(angle)*speed:burst.sign*(.95+speed*.48)+.58*Math.cos(angle))*t,
     base.y+Math.max(matHit?0:-1,(matHit?.51+(j%6)*.18:1.75*Math.cos(angle)+.7)*t-4.9*t*t),
     base.z+Math.sin(angle)*t*speed*(matHit?1:.4))
   }
   coords.needsUpdate=true
  }
  updateCanvas(time)
  camera.aspect=w/h;camera.fov=36;camera.updateProjectionMatrix()
  const slam=throws(k)
  const highLift=slam&&(k===5||k===7||k===13||k===15||k===18)
  const lowDrive=slam&&(k===14||k===16||k===19)
  const launch=slam?ease((e-.09)/.36):0
  const peak=slam?launch*(1-ease((e-landing(k)+.22)/.29)):0
  // Ramp, follow the fall and settle. Roll is one short pulse tied to the impulse.
  const jolt=age>=0?Math.sin(39*age)*Math.exp(-age*12.7):0
  const shake=(matHit?.057:.022)*jolt
  const dist=Math.hypot(att.x-def.x,att.z-def.z),pin=k===4||m.winner!==-1
  const focus=slam||pin||k===8||k===11||k===12
  const heightTarget=pin?.47:slam?.78+peak*(highLift?.73:lowDrive?.21:.50):k===11?1.06:def.fall?.72:.94
  const smooth=(key,x,rate=6)=>track[key]=snap?x:mix(track[key],x,1-Math.exp(-delta*rate))
  const left=slam?people[m.actor].root.position:att,right=slam?people[1-m.actor].root.position:def
  let mid=smooth('x',(left.x+right.x)/2,slam?11:tuning.follow),depth=smooth('z',(left.z+right.z)/2,tuning.follow)
  let distance=smooth('zoom',Math.max(peak*(highLift?6.62:lowDrive?4.5:5.7),(focus?3.98:4.24)+.42*dist,(dist+2.29)/(.59*camera.aspect),3.65+Math.abs(att.z-def.z),lowDrive?4.7:0),slam?9:7)
  const safe=Math.max(...[left,right].map(p=>p.z-depth+Math.max(3.92,(Math.abs(p.x-mid)+(slam?1.06:.76))/(.278*camera.aspect))))
  distance=Math.max(distance-(matHit?.13:.075)*recoil,safe)
  let angle=smooth('yaw',pin?.41:slam?(lowDrive?.18-.06*peak:.05-.255*peak)*att.f:k===11?.23*att.f:k===12?-.21*att.f:Math.sin(time*.36)*.105,5)
  let high=smooth('y',pin?3.5:slam?1.98-(lowDrive?.38:.63)*peak:k===11?1.39:1.78+dist*.22,6)
  camera.position.set(mid+distance*Math.sin(angle)+.35*burst.sign*shake,high-shake,depth+distance*Math.cos(angle))
  if(m.t< -2.35&&w>h){camera.position.set(-.48,1.43,5.25);camera.lookAt(-.88,.97,0)}else camera.lookAt(mid,smooth('look',heightTarget,11)-shake*.72,depth)
  camera.rotateZ((matHit?.014:.007)*jolt*burst.sign)
  renderer.render(scene,camera)
 }
 function dispose(){
  const all=new Set()
  scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)all.add(o.geometry);if(o.material){all.add(o.material);if(o.material.map)all.add(o.material.map)}})
  for(let a of all)a.dispose()
 }
 return {draw,dispose(){people.forEach(p=>p.model?.dispose());dispose()},replace(i,model){let p=people[i];p.model?.dispose();p.model=model;p.root.add(model.group)}}
}
const roster=Object.entries({Josh:1.9,Marlon:2,René:1.83,Thorsten:1.9,Bernie:1.84,Max:1.9,Thao:1.7,Freako:1.86,Beck:1.82,Jona:1.9,Tim:1.82,Amir:1.75,Josip:1.9,Pippo:1.82,Jimmy:1.6,Antoinette:1.75,Aloisa:1.75,Keiti:1.65,Bianca:1.65,Genji:1.78,Rodach:1.82,Timbojones:1.8,JJ:1.82}).map(([name,height])=>({name,height,id:name.toLowerCase().replace('é','e').replace(/^aloisa$/,'aloisa-shoes-fixed')}))
async function avatar(T,bytes,height,decode){
 const v=new DataView(bytes),end=20+v.getUint32(12,true),a=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,end-20)))
 const V=(...x)=>new T.Vector3(...x),Q=()=>new T.Quaternion(),group=new T.Group()
 function arr(i){
  let x=a.accessors[i],b=a.bufferViews[x.bufferView],Ctor=({5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5122:Int16Array})[x.componentType]
  let n=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16})[x.type]
  let data=new Ctor(bytes,end+8+(b.byteOffset||0)+(x.byteOffset||0),n*x.count)
  if(b.byteStride&&b.byteStride!==n*Ctor.BYTES_PER_ELEMENT){let flat=new Ctor(n*x.count),raw=new Ctor(bytes,data.byteOffset);for(let j=0;j<x.count;j++)for(let k=0;k<n;k++)flat[j*n+k]=raw[j*b.byteStride/Ctor.BYTES_PER_ELEMENT+k];data=flat}
  return new T.BufferAttribute(data,n,!!x.normalized)
 }
 let sk=a.skins[0],ib=arr(sk.inverseBindMatrices).array,lookup={},bones=[],inv=[],points=[]
 sk.joints.forEach((j,i)=>{
  let bone=new T.Bone(),name=a.nodes[j].name.replace(/^mixamorig[:_]?/,'')
  lookup[name]=i;bone.name=name
  inv[i]=new T.Matrix4().fromArray(ib,i*16)
  points[i]=V().setFromMatrixPosition(inv[i].clone().invert())
  bone.matrixAutoUpdate=false;group.add(bone);bones.push(bone)
 })
 const skeleton=new T.Skeleton(bones,inv),pivot=points[lookup.Hips]
 let min=Infinity,max=-Infinity
 for(let mesh of a.meshes)for(let p of mesh.primitives){
  let g=new T.BufferGeometry()
  for(let [semantic,key] of Object.entries({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'})){
   if(p.attributes[semantic]!=null)g.setAttribute(key,arr(p.attributes[semantic]))
  }
  if(!g.attributes.skinWeight)continue
  if(!g.attributes.uv)g.setAttribute("uv",new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
  if(p.indices!=null)g.setIndex(arr(p.indices))
  if(!g.attributes.normal)g.computeVertexNormals()
  g.computeBoundingBox();min=Math.min(min,g.boundingBox.min.y);max=Math.max(max,g.boundingBox.max.y)
  let mat=a.materials[p.material],tx=mat.pbrMetallicRoughness.baseColorTexture||a.materials[0].pbrMetallicRoughness.baseColorTexture,im=a.images[a.textures[tx.index].source],view=a.bufferViews[im.bufferView]
  let data=new Uint8Array(bytes,end+8+(view.byteOffset||0),view.byteLength)
  let img=await decode(data,im.mimeType)
  let map=new T.Texture(img);map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;map.anisotropy=4
  let material=new T.MeshStandardMaterial({map,roughness:.72,metalness:0,side:T.DoubleSide})
  let model=new T.SkinnedMesh(g,material);model.castShadow=model.receiveShadow=true;model.frustumCulled=false
  model.bind(skeleton,new T.Matrix4());model.normalizeSkinWeights();group.add(model)
 }
 let scale=height/(max-min),hip=(pivot.y-min)*scale
 // Two additional finger segments per hand. Derive their hinge axes from
 // each mesh, so an A-pose and a T-pose share the same guard and fist.
 const curls=[]
 for(const name of ['Right','Left']){
  const wrist=lookup[name+'Hand'],o=points[wrist],fore=points[lookup[name+'ForeArm']]
  const set=new Set([wrist,lookup[name+'FingersGrip'],lookup[name+'ThumbGrip'],lookup[name+'Hand_End']])
  const verts=[],ray=o.clone().sub(fore).normalize(),sample=V(),mean=V()
  let count=0
  for(const obj of group.children)if(obj.isSkinnedMesh){
   const {position,skinWeight,skinIndex}=obj.geometry.attributes
   for(let i=0;i<position.count;i++){
    if(!set.has(skinIndex.getX(i))||skinWeight.getX(i)<.52)continue
    sample.fromBufferAttribute(position,i).sub(o)
    const length=sample.length()*scale
    if(length<.032||length>.282||sample.dot(ray)<=0)continue
    if(length>height*.067){mean.add(sample);count++}
    verts.push({skinWeight,skinIndex,i,d:sample.clone()})
   }
  }
  if(!count)continue
  mean.normalize()
  let reach=0
  for(const v of verts)reach=Math.max(reach,v.d.dot(mean))
  if(reach*scale<.102)continue
  const palm=V(-mean.y,mean.x,0).multiplyScalar(name==='Right'?1:-1)
  const axis=mean.clone().cross(palm).normalize()
  // The models' palms can be rolled over 60 degrees in the bind pose.
  // Fit the lateral hinge across the distal fingers, then fold the thumb
  // separately from the other fingers towards the side of the index.
  palm.normalize()
  let yy=0,yz=0,zz=0,sy=0,sz=0,num=0
  for(const {d} of verts)if(d.dot(mean)>.74*reach){
   const y=d.dot(palm),z=d.dot(axis)
   yy+=y*y;yz+=y*z;zz+=z*z;sy+=y;sz+=z;num++
  }
  if(num>12){
   const roll=.5*Math.atan2(2*(yz-sy*sz/num),zz-yy+(sy*sy-sz*sz)/num)
   axis.multiplyScalar(Math.cos(roll)).addScaledVector(palm,Math.sin(roll)).normalize()
   palm.crossVectors(axis,mean).normalize()
  }
  const lateral=axis.clone().multiplyScalar(name==='Right'?1:-1)
  const base=mean.clone().multiplyScalar(.22).addScaledVector(lateral,.106)
  const target=mean.clone().multiplyScalar(.448).addScaledVector(palm,.22).addScaledVector(lateral,.068).sub(base)
  const tip=V()
  let total=0
  for(const v of verts){
   const x=v.d.dot(mean)/reach,z=v.d.dot(lateral)/reach
   if(x<.19||x>.78||z<.148)continue
   v.thumb=ease((z-.148)/.103)*ease((x-.19)/.17)*ease((.78-x)/.13)
   const w=v.thumb*v.thumb*z*z
   tip.addScaledVector(v.d,w);total+=w
  }
  const opposition=total>0?Q().setFromUnitVectors(tip.multiplyScalar(1/(total*reach)).sub(base).normalize(),target.normalize()):Q()
  function jointAt(n,d){
   const i=bones.length,b=new T.Bone()
   b.name=name+n;lookup[b.name]=i;bones.push(b);group.add(b)
   b.matrixAutoUpdate=false
   points.push(o.clone().addScaledVector(mean,d*reach))
   inv.push(new T.Matrix4().makeTranslation(-points[i].x,-points[i].y,-points[i].z))
   return i
  }
  const first=jointAt('Knuckles',.467),end=jointAt('Digits',.724)
  const thumb=jointAt('Opposition',.22)
  points[thumb].addScaledVector(lateral,.106*reach)
  inv[thumb].makeTranslation(-points[thumb].x,-points[thumb].y,-points[thumb].z)
  for(const {i,skinIndex,skinWeight,d,thumb:weight} of verts){
   const pos=d.dot(mean)/reach
   if(pos<.34&&!weight)continue
   const far=pos>.612,part=far?ease((pos-.612)/.23):ease((pos-.34)/.272)
   const t=weight||0
   skinIndex.setXYZW(i,far?first:wrist,far?end:first,thumb,0)
   skinWeight.setXYZW(i,(1-part)*(1-t),part*(1-t),t,0)
  }
  curls.push({name,wrist,first,end,axis,thumb,opposition,align:Q().setFromUnitVectors(mean,ray)})
 }
 if(curls.length){
  skeleton.bones=bones.slice();skeleton.boneInverses=inv.slice();skeleton.init()
  for(const obj of group.children)if(obj.isSkinnedMesh)obj.bind(skeleton,new T.Matrix4())
 }
 function gripFingers(rig){
  const close=rig.root.userData.clench||0
  for(const {name,wrist,first,end,axis,thumb,opposition,align} of curls){
   const q=Q().setFromRotationMatrix(transforms[wrist])
   if(close>.38){
    q.multiply(Q().slerp(align,ease((close-.38)/.62)))
    rotate(name+'Hand',q,name+'ForeArm')
   }
   rotate(name+'Knuckles',q.clone().multiply(Q().setFromAxisAngle(axis,1.33*close)),name+'Hand')
   rotate(name+'Digits',q.clone().multiply(Q().setFromAxisAngle(axis,2.77*close)),name+'Knuckles')
   rotate(name+'Opposition',q.clone().multiply(Q().slerp(opposition,Math.min(1,close*1.14))),name+'Hand')
   for(const i of [wrist,first,end,thumb]){
    bones[i].matrix.multiplyMatrices(transforms[i],bind[i]);bones[i].matrixWorldNeedsUpdate=true
   }
  }
  commit()
 }

 group.scale.setScalar(scale);group.position.copy(pivot).multiplyScalar(-scale)
 const transforms=bones.map(()=>new T.Matrix4()),bind=inv.map(m=>m.clone().invert()),one=V(1,1,1)
 function rotate(n,q,parent){
  let i=lookup[n];if(i===undefined)return
  let pt=points[i],next=pt.clone()
  if(parent)next.applyMatrix4(transforms[lookup[parent]])
  transforms[i].compose(next.sub(pt.clone().applyQuaternion(q)),q,one)
 }
 function align(name,end,part,parent,up=false){
  let i=lookup[name],j=lookup[end]
  const axis=points[j].clone().sub(points[i]).normalize()
  let target=part.getWorldQuaternion(Q()).premultiply(inverseRoot)
  let q=target.multiply(Q().setFromUnitVectors(axis,V(0,-1,0)))
  rotate(name,q,parent);return q
 }
 // Measure the back of this model's head and shoulders relative to the hips.
 // At rest on the mat choose a gentle spine extension that puts them down.
 let restPitch=.29,restLift=0,restNod=.22
 const headRow=[]
 for(const obj of group.children)if(obj.isSkinnedMesh){
  const {position,skinIndex}=obj.geometry.attributes
  for(let i=0;i<position.count;i++){
   const name=bones[skinIndex.array[4*i]].name
   if(!/Hips|UpLeg|Head|head|Spine|Shoulder|neck/.test(name))continue
   const dy=(position.getY(i)-pivot.y)*scale,dz=(position.getZ(i)-pivot.z)*scale
   if(dy<.28){restLift=Math.max(restLift,-.186-dz);continue}
   headRow.push([dy,dz,/Head|head/.test(name)])
  }
 }
 restLift=clamp(restLift,0,.105)
 for(const [dy,dz] of headRow)restPitch=Math.min(restPitch,(.184+restLift+dz)/dy)
 restPitch=clamp(restPitch,-.10,.22)
 const top=(points[lookup.Head].y-pivot.y)*scale
 for(const [dy,dz,head] of headRow)if(head&&dy>top+.015)restNod=Math.min(restNod,(.183+restLift+dz-dy*restPitch)/(dy-top))
 restNod=clamp(restNod,0,.18)
 headRow.length=0
 // Cache extremal skin samples in rest space once per character. This keeps
 // the soles, the bent knees and the back of the skull on the actual mat,
 // including on short or heavy models. No per-frame vertex scan.
 const surface=[]
 for(const obj of group.children)if(obj.isSkinnedMesh){
  const {position,skinIndex,skinWeight}=obj.geometry.attributes
  const bins=new Map()
  for(let n=0;n<position.count;n++){
   const j=skinIndex.array[4*n],name=bones[j].name
   if(/Thumb|Finger|Knuckles|Digits|Opposition|Hand|ForeArm|Arm|Target/.test(name))continue
   const x=position.getX(n),y=position.getY(n),z=position.getZ(n)
   const bin=j*100000+Math.round(y*scale*8)*10+Math.sign(x)
   let shell=bins.get(bin)
   if(!shell){shell={best:new Float32Array(10).fill(-Infinity),idx:new Int32Array(10).fill(-1)};bins.set(bin,shell)}
   const dirs=[x,-x,z,-z,x+z,x-z,-x+z,-x-z,y,-y]
   for(let d=0;d<10;d++)if(dirs[d]>shell.best[d]){shell.best[d]=dirs[d];shell.idx[d]=n}
  }
  const chosen=new Set()
  for(const s of bins.values())for(const n of s.idx)if(n>=0)chosen.add(n)
  surface.push({ids:Uint32Array.from(chosen),xyz:position.array,joints:skinIndex.array,weights:skinWeight.array})
 }
 function groundContact(rig,allowedDrop){
  const bone=skeleton.boneMatrices
  let low=Infinity
  for(const mesh of surface){
   const {ids,xyz,joints,weights}=mesh
   for(let q=0;q<ids.length;q++){
    const i=ids[q],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2]
    let level=0
    for(let n=4*i;n<4*i+4;n++){
     const w=weights[n]
     if(w<=0)continue
     const j=joints[n]*16
     level+=w*(x*bone[j+1]+y*bone[j+5]+z*bone[j+9]+bone[j+13])
    }
    low=Math.min(low,level)
   }
  }
  const shift=clamp(.004-low,-allowedDrop,.24)
  if(Math.abs(shift)>.0005){rig.root.position.y+=shift;rig.root.updateMatrixWorld(true)}
 }
 let inverseRoot=Q()
 function pose(rig,ground){
  const {root,torso,head,arms,legs}=rig
  root.updateMatrixWorld(true);inverseRoot.copy(root.quaternion).invert()
  const t=torso.quaternion
  bones.forEach((b,i)=>transforms[i].identity())
  // The hips, lumbar spine and ribs do not turn as a single piece.
  const lumbar=Q().slerp(t,.58),mid=Q().slerp(t,.85)
  transforms[lookup.Spine02].compose(pivot.clone().sub(pivot.clone().applyQuaternion(lumbar)),lumbar,one)
  rotate('Spine01',mid,'Spine02')
  rotate('Spine',t,'Spine01')
  for(const n of ['neck','LeftShoulder','RightShoulder'])rotate(n,t,'Spine')
  rotate('Head',t.clone().multiply(head.quaternion),'neck')
  for(let j=0;j<2;j++){
   let side=j?'Left':'Right',a=arms[j],l=legs[j]
   align(side+'Arm',side+'ForeArm',a.arm,'Spine')
   let q=align(side+'ForeArm',side+'Hand',a.fore,side+'Arm')
   rotate(side+'Hand',q,side+'ForeArm')
   align(side+'UpLeg',side+'Leg',l.leg,'Hips')
   let shin=align(side+'Leg',side+'Foot',l.shin,side+'UpLeg')
   let foot=shin.clone().slerp(Q(),ground)
   if(root.userData.kneel){
    const hinge=Q().setFromEuler(new T.Euler(.50,root.rotation.y,0,'YXZ')).premultiply(inverseRoot)
    foot.slerp(hinge,root.userData.kneel*.86)
   }
   rotate(side+'Foot',foot,side+'Leg')
  }
  for(let i=0;i<bones.length;i++){
   let n=bones[i].name
   if(/Toe|Thumb|Finger|Hand_End|headfront|head_end|Socket|Target/.test(n)){
    let id=lookup[/Toe/.test(n)?n.replace(/Toe.*/,'Foot'):/head|Mouth/.test(n)?'Head':n.startsWith('Left')?'LeftHand':'RightHand']
    if(id!==undefined)transforms[i].copy(transforms[id])
   }
   bones[i].matrix.multiplyMatrices(transforms[i],bind[i]);bones[i].matrixWorldNeedsUpdate=true
  }
  if(ground){
   let lift=Infinity
   for(let side of ['Left','Right']){
    let i=lookup[side+'Foot'],p=points[i]
    lift=Math.min(lift,(p.clone().applyMatrix4(transforms[i]).y-p.y)*scale)
   }
   group.position.y=mix(-pivot.y*scale,-min*scale-root.position.y-lift+(root.userData.hop||0),ground)
  }else group.position.y=-pivot.y*scale
  group.updateMatrixWorld(true)
  // Contact floor for both feet throughout rolls, throws and landings.
  if(ground<1){
   let low=0
   for(const side of ['Left','Right']){
    const heel=joint(side+'Foot'),toe=lookup[side+'ToeBase']!=null?joint(side+'ToeBase'):heel
    low=Math.min(low,heel.y-.058*height,toe.y-.027*height)
    if(root.userData.paired){
     const local=transforms[lookup[side+'Foot']]
     const toeTip=points[lookup[side+'Foot']].clone()
     toeTip.y-=.046*height/scale;toeTip.z+=.095*height/scale
     toeTip.applyMatrix4(local).applyMatrix4(group.matrixWorld)
     low=Math.min(low,heel.y-.069*height,toe.y-.045*height,joint(side+'Leg').y-.061*height,toeTip.y-.019*height)
    }
   }
   if(root.userData.paired)low=Math.min(low,joint('Head').y-.072*height)
   if(low<0){root.position.y-=low;root.updateMatrixWorld(true)}
  }
  if(root.userData.support)plantFeet(rig,root.userData.support)
  else skeleton.update()
  if(root.userData.paired)groundContact(rig,root.userData.plantDrop)
 }
 // Plant each sole about the supporting ankle. The two links retain the
 // lengths from this character's rest skeleton, including asymmetric rigs.
 function plantFeet(rig,plant){
  const {root}=rig,{x,z,sign,amount,stance,width,compression}=plant
  const targets=[]
  let shift=hip-.045-compression*height/1.88-joint('Hips').y
  for(const branch of [-1,1]){
   const key=branch>0?'Left':'Right'
   const A=key+'UpLeg',B=key+'Leg',C=key+'Foot'
   const a=joint(A),b=joint(B),c=joint(C)
   const l=a.distanceTo(b),r=b.distanceTo(c)
   const p=V(x+sign*branch*stance,(points[lookup[C]].y-min)*scale+.006,z-sign*branch*width)
   const span=(p.x-a.x)**2+(p.z-a.z)**2
   shift=Math.min(shift,p.y+Math.sqrt(Math.max(.04,(l+r-.008)**2-span))-a.y)
   targets.push({key,branch,A,B,C,a,b,c,l,r,p})
  }
  shift=amount*clamp(shift,-.23,.23)
  root.position.y+=shift
  root.updateMatrixWorld(true)
  for(const {key,branch,A,B,C,a,b,c,l,r,p} of targets){
   a.y+=shift;b.y+=shift;c.y+=shift
   const aim=c.clone().lerp(p,amount).sub(a)
   const dist=clamp(aim.length(),Math.abs(l-r)+.01,l+r-.002)
   const dir=aim.normalize()
   const pole=V(sign,0,-.31*sign*branch)
   pole.addScaledVector(dir,-pole.dot(dir)).normalize()
   const front=b.clone().sub(a);front.addScaledVector(dir,-dir.dot(front))
   if(front.lengthSq()>.00001)pole.lerp(front.normalize(),1-amount).normalize()
   const along=(l*l-r*r+dist*dist)/(2*dist)
   const thigh=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)))
   const calf=dir.clone().multiplyScalar(dist).sub(thigh)
   function point(name,parent,old,next){
    const q=Q().setFromRotationMatrix(transforms[lookup[name]])
    const diff=Q().setFromUnitVectors(old.applyQuaternion(inverseRoot).normalize(),next.applyQuaternion(inverseRoot).normalize())
    rotate(name,q.premultiply(diff),parent)
   }
   point(A,'Hips',b.clone().sub(a),thigh)
   point(B,A,c.sub(b),calf)
   const flat=Q().setFromAxisAngle(V(0,1,0),sign*Math.PI*.5+branch*.126).premultiply(inverseRoot)
   rotate(C,Q().setFromRotationMatrix(transforms[lookup[C]]).slerp(flat,amount),B)
   for(const name of [A,B,C,key+'ToeBase',key+'Toe_end']){
    const i=lookup[name];if(i==null)continue
    if(name.includes('Toe'))transforms[i].copy(transforms[lookup[C]])
    bones[i].matrix.multiplyMatrices(transforms[i],bind[i]);bones[i].matrixWorldNeedsUpdate=true
   }
  }
  commit()
 }
 // Resolve each grip against the skinned model's own shoulder, elbow and wrist.
 function joint(name){return points[lookup[name]].clone().applyMatrix4(transforms[lookup[name]]).applyMatrix4(group.matrixWorld)}
 const guide=[null,null]
 function reachHand(j,goal,pole,amount){
  if(amount<.001)return
  const side=j?'Left':'Right',A=side+'Arm',B=side+'ForeArm',C=side+'Hand'
  const shoulder=joint(A),elbow=joint(B),wrist=joint(C)
  const l=shoulder.distanceTo(elbow),r=elbow.distanceTo(wrist)
  const paired=group.parent?.userData.paired
  // In a clinch blend the hand target, then solve the arm once, so the arm
  // never snaps to the opposite arc at a large change of reach direction.
  const ray=(paired?wrist.clone().lerp(goal,amount):goal.clone()).sub(shoulder)
  const distance=clamp(ray.length(),Math.abs(l-r)+.012,l+r-.002)
  ray.normalize()
  const x=(l*l-r*r+distance*distance)/(2*distance)
  const perp=pole.clone().addScaledVector(ray,-ray.dot(pole))
  if(perp.lengthSq()<.0001)perp.set(0,0,1).cross(ray)
  if(paired){
   const natural=elbow.clone().sub(shoulder)
   natural.addScaledVector(ray,-natural.dot(ray)).normalize()
   perp.normalize().lerp(natural,1-amount).normalize()
   const prior=guide[j],time=group.parent.userData.gripClock
   const dt=prior?time-prior.time:1
   if(dt>=0&&dt<.12){
    // Transport the last elbow plane and cap swivel around the shoulder–
    // hand line, preserving the wrist lock even at a pole singularity.
    const ref=prior.perp.clone().applyQuaternion(Q().setFromUnitVectors(prior.ray,ray))
    const turn=Math.atan2(ray.dot(ref.clone().cross(perp)),ref.dot(perp))
    const speed=(13+14*(1-amount))*dt
    perp.copy(ref.applyAxisAngle(ray,clamp(turn,-speed,speed)))
   }
   guide[j]={time,ray,perp,prior:prior?.upper,dt,weight:amount}
   amount=1
  }
  const upper=ray.clone().multiplyScalar(x).addScaledVector(perp.normalize(),Math.sqrt(Math.max(0,l*l-x*x)))
  if(paired){
   // A grip passing almost through the shoulder can reverse the target ray.
   // Cap actual upper-arm rotation and re-aim the forearm at the same wrist.
   const g=guide[j]
   if(g.prior&&g.dt>0&&g.dt<.12){
    const limit=g.dt*(11+87*(1-ease((g.weight-.37)/.58))+30*ease((distance-.08)/.25))
    if(g.prior.dot(upper)<l*l*Math.cos(Math.min(Math.PI,limit))){
     const turn=Q().setFromUnitVectors(g.prior.clone().normalize(),upper.clone().normalize())
     upper.copy(g.prior).applyQuaternion(Q().rotateTowards(turn,limit))
    }
   }
   g.upper=upper.clone()
  }
  const lower=ray.clone().multiplyScalar(distance).sub(upper)
  function steer(name,current,desired,parent){
   const q=Q().setFromRotationMatrix(transforms[lookup[name]])
   const adj=Q().setFromUnitVectors(current.applyQuaternion(inverseRoot).normalize(),desired.applyQuaternion(inverseRoot).normalize())
   q.slerp(adj.multiply(q),amount)
   rotate(name,q,parent);return q
  }
  steer(A,elbow.clone().sub(shoulder),upper,'Spine')
  const handQ=steer(B,wrist.sub(elbow),lower,A)
  rotate(C,handQ,B)
  for(const name of [A,B,C,C+'_End',side+'FingersGrip',side+'ThumbGrip']){
   const i=lookup[name];if(i===undefined)continue
   if(name.endsWith('_End')||name.endsWith('Grip'))transforms[i].copy(transforms[lookup[C]])
   bones[i].matrix.multiplyMatrices(transforms[i],bind[i]);bones[i].matrixWorldNeedsUpdate=true
  }
 }
 function commit(){group.updateMatrixWorld(true);skeleton.update()}
 // Sample each glove once. Most of the rigs have no fingertip bone.
 const palms=['Left','Right'].map(name=>{
  const hand=name+'Hand',id=lookup[hand],origin=points[id],tip=V(),probe=V()
  const fingers=[hand,hand+'_End',name+'FingersGrip',name+'ThumbGrip',name+'Knuckles',name+'Digits',name+'Opposition'].map(n=>lookup[n]).filter(i=>i!=null)
  let far=0
  for(const obj of group.children)if(obj.isSkinnedMesh){
   const {position,skinIndex}=obj.geometry.attributes
   for(let i=0;i<position.count;i++){
    const joint=skinIndex.array[4*i]
    if(!fingers.includes(joint))continue
    probe.fromBufferAttribute(position,i).sub(origin)
    const d=probe.lengthSq()
    if(d>far&&d*scale*scale<.095){tip.copy(probe);far=d}
   }
  }
  if(!far)tip.copy(origin).sub(points[lookup[name+'ForeArm']]).setLength(.2/scale)
  return {name,fingers,tip:tip.add(origin)}
 })
 // Lift low elbows and wrists by pivoting each bone in world space. Keep
 // the arm lengths intact while a wrestler turns over on the canvas.
 function matBrace(dir){
  for(const {name,fingers,tip} of palms){
   const arm=name+'Arm',fore=name+'ForeArm',hand=name+'Hand'
   const shoulder=joint(arm),elbow=joint(fore),wrist=joint(hand),fingertip=tip.clone().applyMatrix4(transforms[lookup[hand]]).applyMatrix4(group.matrixWorld)
   if(elbow.y>.1&&wrist.y>.15&&fingertip.y>.1)continue
   const upper=elbow.sub(shoulder),lower=wrist.sub(shoulder).sub(upper)
   const palm=fingertip.sub(shoulder).sub(upper).sub(lower)
   const at=shoulder.clone()
   function pivot(bone,parent,d,floor){
    const q=Q().setFromRotationMatrix(transforms[lookup[bone]])
    if(at.y+d.y<floor){
     const length=d.length(),y=clamp(floor-at.y,-length+.0001,length-.0001)
     const raised=V(d.x,0,d.z)
     if(raised.lengthSq()<1e-10)raised.x=dir
     raised.setLength(Math.sqrt(Math.max(0,length*length-y*y)));raised.y=y
     const turn=Q().setFromUnitVectors(d.applyQuaternion(inverseRoot).normalize(),raised.clone().applyQuaternion(inverseRoot).normalize())
     q.premultiply(turn);d.copy(raised)
    }
    rotate(bone,q,parent)
    at.add(d)
   }
   pivot(arm,'Spine',upper,.088)
   pivot(fore,arm,lower,.107)
   pivot(hand,fore,palm,.09)
   for(const i of [lookup[arm],lookup[fore],...fingers]){
    if(fingers.includes(i))transforms[i].copy(transforms[lookup[hand]])
    bones[i].matrix.multiplyMatrices(transforms[i],bind[i]);bones[i].matrixWorldNeedsUpdate=true
   }
  }
 }
 return {group,pose,hip,height,gripFingers,restPitch,restLift,restNod,commit,joint,reachHand,matBrace,dispose(){group.removeFromParent();skeleton.dispose();group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map.image.close?.();o.material.map.dispose();o.material.dispose()}})}}
}

const fields=['x','z','f','life','power','rest','fall','hit','guard','walk','v','run','vx','vz','energy','phase','combo','chain','rope','spring','rev','buffer','queued','dir','heading']
function pack(m){return [m.t,m.winner,m.move,m.actor,m.elapsed,m.impact,m.pin,m.escape,m.hits,m.until,Number(m.special||0),...m.p.flatMap(p=>fields.map(k=>p[k]))].map(n=>Math.round(n*1000)/1000)}
function unpack(m,s){
 ;[m.t,m.winner,m.move,m.actor,m.elapsed,m.impact,m.pin,m.escape,m.hits,m.until,m.special]=s
 m.p.forEach((p,i)=>fields.forEach((k,j)=>p[k]=s[11+i*fields.length+j]))
}
export function valid(a){
 const s=a.s
 return Number.isInteger(a.chosen)&&roster[a.chosen]!=null&&a.k==='foxRing'&&Number.isSafeInteger(a.id)&&Number.isSafeInteger(a.toId)&&Array.isArray(s)&&s.every(v=>Number.isFinite(v)&&Math.abs(v)<1e7)&&(
 ['seek','invite','ready','quit'].includes(a.op)&&s.length===0||
 a.op==='input'&&(s.length===3||s.length===4&&[0,1].includes(s[3]))&&Math.abs(s[0])<=1&&Math.abs(s[1])<=1&&Number.isInteger(s[2])&&s[2]>=0&&s[2]<=5||
 a.op==='state'&&s.length===61&&[0,1,2].includes(s[10])&&[-1,0,1].includes(s[1])&&[0,1].includes(s[3])&&Number.isInteger(s[2])&&s[2]>=0&&s[2]<=19&&typeof a.note==='string'&&a.note.length<36)
}
// Each visitor explicitly opts in. The lower session number runs the match.
export function pairing(send,number,opponent=()=>{}){
 let chosen=0
 let id,other=0,peer='',age=0,sendIn=0,state='idle',remote=[0,0,0],outcome=''
 const emit=(op,s=[],note='')=>send({t:'e',k:'foxRing',op,id,chosen,toId:op==='seek'?0:other,s,note},peer||undefined)
 function reset(n=chosen){chosen=n;id=number?.()??Math.floor(Math.random()*2**47)+1;other=0;peer='';age=sendIn=0;state='seek';outcome='';remote=[0,0,0]}
 function stop(){if(other)emit('quit');other=0;state='idle'}
 function receive(p,who,m){
  if(state==='idle'||!valid(p)||p.id===id)return
  if(p.op==='seek'){
   if(state==='seek'&&id<p.id){peer=who;other=p.id;age=0;state='offer';emit('invite')}
   return
  }
  if(p.toId!==id)return
  if(p.op==='invite'&&state==='seek'&&id>p.id){peer=who;other=p.id;state='join';opponent(0,p.chosen);age=0;emit('ready');return}
  if(who!==peer||other!==p.id)return
  if(p.op==='quit'){state='idle';if(m.winner>=0)return;outcome='Gegner hat den Ring verlassen';return}
  if(p.op==='ready'&&state==='offer'){opponent(1,p.chosen);state='host';age=0;sendIn=0}
  if(p.op==='input'&&state==='host'){
   remote=[p.s[0],p.s[1],p.s[2]||remote[2],p.s[3]||0];age=0
  }
  if(p.op==='state'&&(state==='join'||state==='guest')){
   state='guest';age=0;unpack(m,p.s);m.notice=p.note
  }
 }
 function tick(dt,m,u){
  sendIn-=dt;age+=dt
  if(state==='idle')return
  if(state==='seek'){if(sendIn<=0){emit('seek');sendIn=.52}return}
  if((state==='offer'||state==='join')&&age>3){reset();return}
  if(age>6){state='idle';outcome='Verbindung verloren';return}
  if(state==='host'){fight(m,[u,remote],dt);remote[2]=0;if(age>.35)remote=[0,0,0]}
  if(sendIn<=0||state==='guest'&&u[2]){
   if(state==='guest')emit('input',u)
   if(state==='host')emit('state',pack(m),m.notice)
   if(state==='offer')emit('invite')
   if(state==='join')emit('ready')
   sendIn=state==='host'||state==='guest'?.05:.32
  }
 }
 return {reset,stop,tick,receive,get state(){return state},get outcome(){return outcome}}
}
let padIssue=''
function readPads(){
 try{
  padIssue=''
  if(typeof navigator.getGamepads!=='function'){padIssue='Controller-Zugriff fehlt · Link direkt in Chrome oder Edge öffnen';return []}
  return Array.from(navigator.getGamepads()).filter(p=>p&&p.connected!==false&&p.buttons?.length)
 }catch{padIssue='Controller-Zugriff gesperrt · Link direkt im Browser öffnen';return []}
}
const pressed=(p,n)=>!!p.buttons[n]?.pressed||p.buttons[n]?.value>.48
const padLabel=p=>/xbox|xinput|045e/i.test(p.id)?'Xbox':/dualshock|dualsense|054c|playstation/i.test(p.id)?'PlayStation':'Controller'
const css=`
:host{position:fixed;inset:0;display:block;z-index:2147483646;background:#090e18;color:#fff;user-select:none;touch-action:none;font-family:Arial,sans-serif;--y:#ffc541;--s:clamp(11px,1.65vmin,18px);font-size:var(--s)}
*{box-sizing:border-box}canvas{width:100%;height:100%;position:absolute;inset:0}button{font:inherit;cursor:pointer;color:inherit;background:#101726de;border:1px solid #ffffff50;font-weight:800;border-radius:.32em;padding:.8em 1em;touch-action:none}
button:active,button:hover,.selected{background:var(--y);color:#110f13}
#menu{position:absolute;inset:0;background:linear-gradient(90deg,#080b14f7 1%,#080b14bb 36%,transparent 84%);display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:4vw 6vw}
h1{font-size:clamp(33px,10vmin,106px);font-weight:1000;font-style:italic;line-height:.87;letter-spacing:-.06em;margin:.2em 0 .32em;text-transform:uppercase;text-shadow:0 .06em #050812}b{color:var(--y)}#tag{letter-spacing:.24em;font-weight:900;font-size:.95em;color:var(--y)}
#menu button{width:min(27em,82vw);margin:.21em 0;text-align:left;display:flex;justify-content:space-between;align-items:center}small{opacity:.78;font-size:.86em}#help{line-height:1.55;max-width:min(91vw,42em);margin-top:.75em;text-shadow:1px 1px 4px #000}
#hud{position:absolute;inset:0;pointer-events:none}#hud button{pointer-events:auto}
#top{position:absolute;top:max(3%,env(safe-area-inset-top));left:5%;width:90%;display:flex;align-items:center;justify-content:space-between}
.card{width:38%;background:#080b14d9;padding:.6em 1em .82em;transform:skew(-6deg);font-style:italic;font-weight:900;letter-spacing:.05em}
.card:last-child{text-align:right}.bar{height:.75em;background:#384152;margin-top:.35em}.bar div{height:100%;background:#fa3954}.card:last-child .bar div{background:#318cff;float:right}.bar:last-child{height:.35em}.card .bar:last-child div{background:var(--y)}
.card .bar:nth-child(3){height:.24em}.card .bar:nth-child(3) div{background:#a9fbe1}.card .bar:last-child div{background:var(--y)}#flash{position:absolute;width:100%;top:17%;font-size:clamp(20px,5.2vmin,60px);text-align:center;font-style:italic;font-weight:1000;color:var(--y);text-shadow:2px 3px #000}
#hud.action #flash{font-size:clamp(16px,3.3vmin,38px);letter-spacing:.045em;top:17%;text-shadow:0 2px 6px #000,0 1px 2px #000}
#hint{position:absolute;bottom:2%;text-align:center;width:100%;font-size:1.06em;font-weight:700;text-shadow:0 2px 5px #000}
#pad,#acts{position:absolute;bottom:6%;gap:.3em;display:grid;grid-template-columns:repeat(3,1fr)}
#pad{left:3%}#acts{right:3%}#pad button,#acts button{padding:.44em;background:#0a1326c9;border-radius:20%;min-width:4.15em;height:3.85em}
#pad button:active,#acts button:active{color:#111;background:var(--y)}#pad button:first-child{grid-column:2}#pad button:nth-child(2){grid-column:1}
#acts button:nth-child(4){grid-column:2}#acts button:last-child{color:var(--y)}
h1{font-size:clamp(29px,min(7.7vmin,6.6vw),93px)}#roster{display:flex;width:min(27em,82vw);gap:.6em}
#roster label{width:49%;display:flex;align-items:center;background:#101726ed;border-left:4px solid #fe344d;border-radius:.28em}
#roster label+label{border-color:#3095ff}
#roster span{width:3.7em;height:4.5em;background-size:470% auto;background-position:6.2% 2%;background-repeat:no-repeat;flex-shrink:0}
#roster select{font:800 1.1em Arial;background:#131a2b;color:white;border:0;width:100%;min-width:0;cursor:pointer}
#load{font-size:.87em;color:var(--y);margin-top:.2em}
button:disabled{opacity:.42}
@media(max-height:420px){#menu{overflow:auto;justify-content:safe center}#roster span{height:3.5em}#help{font-size:.87em}#menu h1{font-size:8vmin}}
[hidden]{display:none!important}
@media(max-height:500px){#menu{padding:1em 4vw}#menu button{padding:.56em .9em}#help{line-height:1.24}#hint{font-size:.87em}}
@media(orientation:portrait){#menu{background:#080b149e}#pad,#acts{bottom:9%}#pad button,#acts button{font-size:clamp(8px,2.38vw,13px);min-width:3.7em}#hint{padding:0 5%}#top{left:2%;width:96%}.card{width:39%}}#menu{overflow:auto;touch-action:pan-y;justify-content:safe center;padding-block:2vh}
#help{width:min(36em,85vw);font-size:.92em}
#pad{pointer-events:auto;touch-action:none;width:clamp(100px,25vmin,166px);aspect-ratio:1;display:grid;place-items:center;gap:0;grid-template-columns:1fr;border:2px solid #ffffff61;border-radius:50%;background:radial-gradient(#131721bb,#0b102393);box-shadow:inset 0 0 0 .45em #12183150;bottom:max(7%,env(safe-area-inset-bottom));left:max(4%,env(safe-area-inset-left))}
#knob{width:37%;height:37%;border-radius:50%;background:#ffcb54;box-shadow:0 2px 6px #0008;pointer-events:none}
#acts{right:max(4%,env(safe-area-inset-right));bottom:max(7%,env(safe-area-inset-bottom))}
#acts button:nth-child(4){grid-column:auto}
#acts button{border-radius:32%;min-height:42px}
.training #acts{display:block}
.training #acts button:not(:last-child),.training .bar,#reset{display:none}
.training #acts button:last-child{border-radius:50%;height:6.8em;width:6.8em;border:2px solid var(--y)}
.training #reset,.sparring #reset{display:block;position:absolute;top:11%;right:5%}
#config{position:absolute;inset:0;background:#080d19fa;overflow:auto;touch-action:pan-y;padding:3vh 6vw;color:#fafafa}
#config>*{max-width:38em;margin:.65em auto}
#config h2{font-size:2em;font-style:italic;max-width:19em;margin:.25em auto}
#config div{display:flex;gap:.45em;flex-wrap:wrap}
#config button{padding:.49em .65em;touch-action:manipulation}
#config section{display:grid;grid-template-columns:1fr 1.2fr 1.2fr;gap:.33em;align-items:center}
#config b{letter-spacing:.1em;text-transform:uppercase;font-size:.88em}
#config p{color:#c8d1e1}
@media(max-height:460px){#menu{padding:1.6vh max(4%,env(safe-area-inset-left))}#menu h1{font-size:7.6vmin;margin:.15em 0 .26em}#menu button{padding:.52em .9em}#help{margin-top:.25em}#menu #roster span{height:3.4em}#menu #choices{display:grid;grid-template-columns:1fr 1fr;gap:.35em;width:min(53vw,38em)}#menu #choices button{width:auto;display:block;margin:0}#menu #choices small{display:block;margin-top:.18em}}
@media(orientation:portrait){#acts button{font-size:11px;min-width:42px}#hint{bottom:2.5%}.training #reset{top:9%}#menu{padding-inline:7vw}#menu h1{font-size:10vmin}#menu button{min-height:44px}}
#moveBook{display:none}.sparring #moveBook{display:block;position:absolute;top:14%;left:5%;border-color:#ffc541b0;color:#ffcb54}
#hud.sparring #reset{top:14%}.sparring #moveBook:hover{color:#090e18}
#moveBook,#reset,#top button{min-height:36px}
#hud.screening>#top,#hud.screening>#pad,#hud.screening>#acts,#hud.screening>#reset,#hud.screening>#moveBook,#hud.screening>#flash,#hud.screening>#hint{display:none}
#showUI{position:absolute;inset:0;background:linear-gradient(to bottom,#0408139c,transparent 17%,transparent 73%,#02040ced)}
#showTop{position:absolute;top:max(env(safe-area-inset-top),3%);width:92%;left:4%;display:flex;justify-content:space-between}
#showUI button,#book button{min-height:38px;touch-action:manipulation;border-radius:4px;font-size:clamp(13px,1.75vmin,19px)}
#showTop button,#playAll{font-style:italic;transform:skewX(-6deg);font-weight:900;padding:.68em 1.15em}
#takeOver,#playAll{color:#080d19;background:var(--y);border-color:#ffc744}
#takeOver:hover,#playAll:hover{background:#ffde84}
#director{position:absolute;bottom:max(2.6%,env(safe-area-inset-bottom));width:min(92vw,53em);left:50%;transform:translateX(-50%);display:flex;align-items:center;flex-direction:column}
#tagline{display:flex;align-items:center;justify-content:center;gap:1em;font-weight:900;text-shadow:0 2px 6px #000}
#sequence{font-size:clamp(12px,1.7vmin,21px);font-variant-numeric:tabular-nums;color:var(--y);white-space:nowrap;letter-spacing:.08em}
#moveTitle{font-size:clamp(23px,5vmin,62px);text-transform:uppercase;letter-spacing:-.05em;line-height:1;font-weight:1000;font-style:italic;text-align:center}
#showUI kbd,#book kbd{font:bold clamp(12px,1.7vmin,20px) Arial;border:1px solid #ffffff50;background:#090e18b8;border-bottom-width:2px;white-space:nowrap;padding:.36em .55em;border-radius:4px}
#sequenceBar{display:flex;gap:4px;max-width:100%;width:min(78vw,32em)}
#sequenceBar button{background:transparent;min-width:0;min-height:22px;border:none;padding:.25em 0;flex:1}
#sequenceBar button:after{content:'';display:block;background:#ffffff69;height:4px;box-shadow:0 1px 5px #05081182}
#sequenceBar button.isOn:after,#sequenceBar button:hover:after{background:var(--y)}
#director nav{display:flex;gap:.4em;max-width:100%;pointer-events:auto}
#director nav button{padding:.32em .85em;background:#080e1dc9;line-height:1;min-width:40px}
#director nav button:hover,#director nav .isOn{color:var(--y);border-color:var(--y)}
#director #previous,#director #next{font-size:25px;padding:0 .45em}
#toggle{width:6em}
#book{position:absolute;inset:0;pointer-events:auto;display:flex;justify-content:center;align-items:safe center;background:#060a14cc;padding:3vh 4vw;overflow:auto;touch-action:pan-y}
#book section{width:min(100%,54em);padding:1.55em;background:#0b1222f7;border-top:4px solid var(--y);box-shadow:0 14px 80px #0008}
.bookHead{display:flex;justify-content:space-between;align-items:center}
#book h2{margin:0;font:italic 1000 clamp(26px,4.5vmin,48px)/1 Arial;letter-spacing:-.04em;text-transform:uppercase}
#myFinish{color:var(--y);font-size:clamp(13px,1.8vmin,20px);font-weight:bold;margin:.65em 0 1.4em}
#entries{display:grid;grid-template-columns:repeat(2,1fr);gap:.45em;margin-bottom:1.25em}
#entries button{display:flex;align-items:center;gap:.66em;padding:.87em .8em;min-width:0;text-align:left;background:#121d33}
#entries button:hover,#entries button.selected{color:white;border-color:var(--y);background:#26314a}
#entries small{font-size:.82em;color:var(--y);font-variant-numeric:tabular-nums}
#entries kbd{margin-left:auto;color:white}
#entries strong{font-style:italic;font-size:1.1em}
#playAll{width:100%}
#hud #acts{grid-template-columns:repeat(4,1fr)}
#hud #acts button:first-child{grid-column:2}
#hud #acts button:nth-last-child(2){color:var(--y)}
#hud.training #acts{display:block}
@media(min-height:580px){#showUI #sequenceBar button{min-height:34px}}
@media(max-width:640px){#entries{grid-template-columns:1fr}#director nav button{padding:.25em .6em}#tagline{gap:.65em}#book section{padding:1em}#entries button{padding:.65em}#hud #acts{grid-template-columns:repeat(3,1fr);gap:.2em}#hud #acts button:first-child{grid-column:3}#hud #acts button{min-width:40px;padding:.26em}.sparring #moveBook,#hud.sparring #reset{top:13%}#moveTitle{font-size:clamp(17px,5.4vw,27px)}#sequence{letter-spacing:0}}
@media(max-height:500px){#book section{padding:.8em}#book #entries button{padding:.32em .65em;min-height:34px}#myFinish{margin:.44em 0}#entries{margin-bottom:.55em}#showUI button{min-height:32px}#showUI #sequenceBar button{min-height:20px}#director{bottom:max(1.7%,env(safe-area-inset-bottom))}#hud.sparring #reset,#hud.sparring #moveBook{top:20%}#hud.action #flash{top:21%}}

`
export function enter(game,T,preview=false){
 if(game.ring)return
 const host=document.createElement('div')
 document.body.append(host)
 const ui=host.attachShadow({mode:'open'}),$=s=>ui.querySelector(s)
 const card='<div class="card"><span></span><div class="bar"><div></div></div><div class="bar"><div></div></div><div class="bar"><div></div></div></div>'
 ui.innerHTML='<style>'+css+'</style><canvas></canvas><div id="hud" hidden><div id="top">'+card+'<button id="leave">× Menü</button>'+card+'</div><div id="flash"></div><div id="hint"></div><button id="reset">Neu starten</button><div id="pad" aria-label="Bewegen"><div id="knob"></div></div><div id="acts"></div><button id="moveBook">Moves</button><section id="showUI" hidden> <div id="showTop"><button id="allMoves">Move-Liste</button><button id="takeOver">Selbst kämpfen</button></div> <div id="director">  <div id="tagline"><span id="sequence"></span><strong id="moveTitle"></strong><kbd id="moveKeys"></kbd></div>  <div id="sequenceBar"></div>  <nav><button id="previous" aria-label="Voriger Move">‹</button><button id="toggle">Pause</button><button id="pace" aria-label="Tempo wechseln">1×</button><button id="loop" aria-pressed="false">Wiederholen</button><button id="next" aria-label="Nächster Move">›</button></nav> </div></section><div id="book" role="dialog" aria-modal="true" aria-label="Move-Liste" hidden> <section> <div class="bookHead"><h2>Move-Liste</h2><button id="bookClose">Schließen</button></div> <p id="myFinish"></p> <div id="entries"></div> <button id="playAll">Alle 10 vorführen</button> </section></div></div><div id="menu"><div id="tag">BERMUDA SIMULATOR　 /　 FOX KELLER</div><h1>Fox<br><b>Underground</b></h1><div id="roster"></div><div id="load"></div><div id="choices"></div><div id="device" style="color:#91f5ca;margin-top:.5em;max-width:85vw"></div><div id="help"></div></div><div id="config" hidden></div>'
 const canvas=$('canvas'),context=canvas.getContext('webgl2',{antialias:true})
 const {r,view}=context?{r:new T.WebGLRenderer({canvas,context,antialias:true}),view:arena(T)}:lite(canvas)
 const online=pairing((data,to)=>game.duel.transport?.send(data,to),undefined,(side,foe)=>{let own=picks[0];if(!side)choose(1,own);choose(side,foe)})
 const keys=new Set(),actions=[0,0],axes=[[0,0],[0,0]],oldPad=new Map()
 let m=match(),mode='menu',ai={next:0},idx=0,choices=[],time=0,previous=0,bells=0,ac=null,closed=false
 const stopKeys=()=>{keys.clear();actions.fill(0);strongTap=touchRun=false;stick.fill(0);stickId=null;knob.style.transform=''}
 const picks=[0,1],pickers=[],status=$('#load'),cardsUI=$('#roster')
 let serial=[0,0],ready=[false,false],fail=[false,false]
 const url=(id,ext)=>id==='rene'&&ext==='glb'?'./assets/npcs/rene-183-meshy.glb?v=d38d611a6b00':'./assets/'+(ext==='webp'?'fox-poses':['josh','thorsten'].includes(id)?'characters':'npcs')+'/'+id+'.'+ext
 function update(){
  status.textContent=fail.some(Boolean)?'Ladefehler · Bitte neu wählen':ready.every(Boolean)?'': 'Kämpfer laden …'
  for(let [n,b] of Array.from($('#choices').children).entries())b.disabled=!ready.every(Boolean)&&n<6
 }
 async function choose(i,n){
  let attempt=++serial[i],p=roster[n]
  picks[i]=n;ready[i]=fail[i]=false;update()
  let sel=pickers[i];sel.value=n
  let img=sel.previousElementSibling
  const portrait=p.id==='rene'
  img.style.backgroundImage='url("'+(portrait?'./assets/ui/title/rene-183-meshy.jpg?v=d38d611a6b00':url(p.id,'webp'))+'")'
  img.style.backgroundSize=portrait?'cover':''
  img.style.backgroundPosition=portrait?'center top':''
  try{
   if(context){
    let res=await fetch(url(p.id,'glb'))
    if(!res.ok)throw Error(res.status)
    let obj=await avatar(T,await res.arrayBuffer(),p.height,async(data,type)=>{
     const blob=new Blob([data],{type})
     if(typeof createImageBitmap==='function')return createImageBitmap(blob)
     let t=new Image();t.src=URL.createObjectURL(blob);await t.decode();URL.revokeObjectURL(t.src);return t
    })
    if(closed||serial[i]!==attempt){obj.dispose();return}
    view.replace(i,obj)
   }else{
    let t=new Image();t.src=url(p.id,'webp');await t.decode()
    if(closed||serial[i]!==attempt)return
    await Promise.race([view.replace(i,t),new Promise(resolve=>setTimeout(resolve,3000))])
    if(closed||serial[i]!==attempt)return
   }
   ready[i]=true
  }catch(err){if(serial[i]===attempt)fail[i]=true;console.error(err)}
  update()
 }
 for(let i=0;i<2;i++){
  const label=document.createElement('label')
  label.innerHTML='<span></span><select aria-label="'+(i?'Gegner':'Dein Charakter')+'">'+roster.map((p,j)=>'<option value="'+j+'">'+p.name+'</option>').join('')+'</select>'
  cardsUI.append(label)
  const sel=label.lastElementChild;pickers.push(sel)
  sel.onchange=()=>{choose(i,+sel.value);sel.blur()}
 }
 function sound(freq=500,dur=.27,metal=true){
  try{
   ac??=new AudioContext();if(ac.state==='suspended')ac.resume()
   const now=ac.currentTime
   for(let ratio of metal?[1,1.49,2.09]:[1,.74]){
    let o=ac.createOscillator(),v=ac.createGain()
    o.type=metal?'sine':'triangle';o.frequency.value=freq*ratio
    if(!metal)o.frequency.exponentialRampToValueAtTime(38,now+dur)
    v.gain.setValueAtTime(metal?.075:.21,now);v.gain.exponentialRampToValueAtTime(.0001,now+dur)
    o.connect(v);v.connect(ac.destination);o.start();o.stop(now+dur)
   }
  }catch{}
 }
 let noise
 function airSound(freq,duration,amount,attack){
  if(!ac)return
  if(!noise){
   noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
   const d=noise.getChannelData(0)
   for(let j=0;j<d.length;j++)d[j]=Math.random()*2-1
  }
  const now=ac.currentTime,src=ac.createBufferSource(),filter=ac.createBiquadFilter(),v=ac.createGain()
  src.buffer=noise;filter.type='bandpass';filter.frequency.setValueAtTime(freq,now)
  filter.frequency.exponentialRampToValueAtTime(freq*.38,now+duration)
  v.gain.setValueAtTime(.0001,now);v.gain.linearRampToValueAtTime(amount,now+attack)
  v.gain.exponentialRampToValueAtTime(.0001,now+duration)
  src.connect(filter);filter.connect(v);v.connect(ac.destination);src.start(now,Math.random()*.4,duration)
 }
 let matBuffer,crowdBuffer
 function primeRing(){
  if(!ac||matBuffer)return
  const rate=ac.sampleRate
  matBuffer=ac.createBuffer(1,Math.ceil(rate*.61),rate)
  const d=matBuffer.getChannelData(0)
  let low=0,last=0
  for(let n=0;n<d.length;n++){
   const t=n/rate,r=Math.random()*2-1,u=Math.max(0,t-.004)
   low+=.16*(r-low)
   // Canvas slap, pitch-dropping frame resonance and a small delayed room reflection.
   const slap=(r-last)*.185*Math.exp(-t*122)+low*.63*Math.exp(-t*33)
   const body=.51*Math.sin(6.283*(53*u+1.39*(1-Math.exp(-67*u))))*Math.exp(-12.6*u)
   const frame=.16*Math.sin(6.283*137*u)*Math.exp(-18*u)+.096*Math.sin(6.283*217*u)*Math.exp(-28*u)
   const echo=n>rate*.046?d[n-Math.round(.046*rate)]*.14:0
   d[n]=.91*Math.tanh((slap+body+frame)*Math.min(t*1000,1)+echo)
   last=r
  }
  crowdBuffer=ac.createBuffer(1,Math.ceil(rate*1.6),rate)
  const v=crowdBuffer.getChannelData(0)
  low=0
  for(let n=0;n<v.length;n++){
   const t=n/rate
   low=.89*low+.11*(Math.random()*2-1)
   v[n]=low*.39*Math.min(1,t*6)*Math.exp(-t*1.89)*Math.min(1,4*(1.6-t))
  }
 }
 function ringSample(buffer,pitch,volume,delay=0){
  if(!ac||!buffer)return
  const node=ac.createBufferSource(),gain=ac.createGain()
  node.buffer=buffer;node.playbackRate.value=pitch;gain.gain.value=volume
  node.connect(gain);gain.connect(ac.destination)
  node.start(ac.currentTime+delay)
 }
 function crowd(){
  ringSample(crowdBuffer,.94+Math.random()*.12,.91,.047)
 }
 function canvasSound(k,strength){
  const pitch=k===13||k===5?.85:k===15||k===18?.91:k===14||k===19?1.12:k===16?1.06:1
  ringSample(matBuffer,pitch*(.983+.034*Math.random()),clamp(.57+strength,.73,1))
 }
 function select(n){idx=(n+choices.length)%choices.length;Array.from($('#choices').children).forEach((el,i)=>el.classList.toggle('selected',idx===i))}
 function menu(title='',result=false){
  exitShow(false);stopKeys();online.stop();m=match();mode='menu';$('#hud').hidden=true;$('#menu').hidden=false
  $('#tag').textContent=title||'BERMUDA SIMULATOR　 /　 FOX KELLER'
  $('h1').innerHTML=result?'Match<br><b>beendet</b>':'Fox<br><b>Underground</b>'
  choices=[['Einzelmatch','Gegen CPU',()=>start('cpu')],['Ringtraining','Nur Bewegung',()=>start('training')],['Versus','2 Spieler lokal',()=>start('local')],[preview?'Zweites Browserfenster':'Spieler suchen',preview?'Gleiches Gerät':'Online',()=>start('online')]]
  choices.splice(1,0,['Sparring','Moves üben',()=>start('sparring')],['Move-Show','10 Würfe ansehen',()=>{if(ready.every(Boolean)){start('sparring');showMove(0)}}])
  choices.push(['Steuerung','Belegung ändern',showSettings])
  if(!preview)choices.push(['Zurück zum Lager','Fox Bar',close])
  $('#choices').replaceChildren()
  choices.forEach(([label,info,go],i)=>{
   const el=document.createElement('button');el.innerHTML=label+'<small>'+info+'</small>';el.onclick=go;el.onpointerenter=()=>select(i);$('#choices').append(el)
  })
  select(0);update()
  help()
 }
 function start(k){
  if(!ready.every(Boolean))return
  if(k==='online'&&!game.duel.connected){menu('Erst mit einem Mitspieler verbinden');return}
  m=match();ai.next=.36;mode=k;previous=0;bells=0;stopKeys();sound(713,.41);primeRing()
  $('#menu').hidden=true;$('#hud').hidden=false
  $('#hud').classList.toggle('training',k==='training');if(k==='training')restart()
  $('#hud').classList.toggle('sparring',k==='sparring')
  if(k==='sparring')restart()
  if(k==='online')online.reset(picks[0])
 }
 function close(){
  if(closed)return
  online.stop();closed=true;window.removeEventListener('keydown',down,true);window.removeEventListener('keyup',up,true);window.removeEventListener('blur',stopKeys)
  view.dispose();r.dispose();r.forceContextLoss();host.remove();ac?.close();game.ring=null
  game.input?.holdA?.();if(!preview&&!game.opts.test&&!game.mobile&&game.mode==='playing')game.lockPointer()
 }
 const defaults=()=>({key:[['KeyA','KeyD','KeyW','KeyS','KeyJ','KeyK','KeyL','KeyI','KeyU','ShiftLeft'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Numpad1','Numpad2','Numpad3','Numpad5','Numpad4','Enter']],pad:[0,1].map(()=>[14,15,12,13,0,1,7,3,4,2])})
 let bindings=defaults(),side=0,capture=null,row=0,col=0
 const titles=['Links','Rechts','Hinten','Vorne','Schlag','Griff','Konter','Pin','Finisher','Sprint']
 const padNames=['× Kreuz','○ Kreis','□ Quadrat','△ Dreieck','L1','R1','L2','R2','Share','Options','L3','R3','↑','↓','←','→']
 const xbox=['A','B','X','Y','LB','RB','LT','RT','View','Menü','LS','RS','↑','↓','←','→']
 let activePad=null,device='',names=padNames
 const short=k=>k.replace(/^Key|^Arrow|^Numpad/g,'').replace('ShiftLeft','Shift').replace('ShiftRight','Shift R')
 const storeKey='fox.ring.controls.3'
 try{
  let b=JSON.parse(localStorage.getItem(storeKey))
  if(['key','pad'].every(k=>Array.isArray(b?.[k])&&b[k].length===2&&b[k].every(a=>a.length===10&&a.every(v=>k==='key'?typeof v==='string':Number.isInteger(v)))))bindings=b
 }catch{}
 const dash=[false,false],stick=[0,0],config=$('#config')
 let touchRun=false,strongTap=false,stickId=null
 // Rehearsal and live matches use the same simulation, rigs, sound and camera.
 const deck=[13,16,15,2,14,18,17,7,19,5]
 let show=-1,stage=0,staged=false,elapsedAfter=0,speed=1,pauseShow=false,loopMoves=false,highlight=0
 const book=$('#book'),showUI=$('#showUI'),squad=$('#hud')
 const coarse=matchMedia('(pointer:coarse)').matches
 const combo=k=>{
  const pad=device&&bindings.pad[0].map(n=>names[n]||String(n))
  const b=pad||(!coarse?bindings.key[0].map(short):['←','→','↑','↓','Schlag','Griff','Konter','Pin','Finish','Sprint'])
  const special=k===5,heavy=strong.includes(k)
  const dir=(heavy?strong:regular).indexOf(k)
  const map=[null,b[1],b[2],b[3],b[0]]
  const touch=coarse&&!pad
  if(special)return (signature[picks[0]][0]===5?'':b[9]+' + ')+b[8]
  return [(heavy&&!touch)?b[9]:null,map[dir],heavy&&touch?'Power':b[5]].filter(Boolean).join(' + ')
 }
 function caption(){
  if(show<0)return
  const k=deck[show]
  $('#moveTitle').textContent=moves[k]
  $('#sequence').textContent=String(show+1).padStart(2,'0')+' / 10'
  $('#moveKeys').textContent=combo(k)
  $('#toggle').textContent=pauseShow?'Weiter':'Pause'
  $('#pace').textContent=speed===1?'1×':'½×'
  $('#loop').classList.toggle('isOn',loopMoves)
  $('#loop').setAttribute('aria-pressed',String(loopMoves))
  Array.from($('#sequenceBar').children).forEach((el,i)=>el.classList.toggle('isOn',i===show))
 }
 function closeBook(){
  book.hidden=true;stopKeys()
 }
 function exitShow(reset=true){
  show=-1;pauseShow=staged=loopMoves=false;speed=1
  squad.classList.remove('screening');showUI.hidden=true
  closeBook()
  if(reset)restart()
 }
 function showMove(index,loop=false){
  if(mode!=='sparring')return
  closeBook();restart()
  show=(index+deck.length)%deck.length
  highlight=show
  stage=elapsedAfter=0;staged=false;pauseShow=false;loopMoves=loop
  squad.classList.add('screening');showUI.hidden=false
  const k=deck[show]
  if(k===16){m.p[0].x=-.81;m.p[1].x=.81}
  caption()
 }
 function tickShow(dt){
  if(pauseShow)return
  stage+=dt
  const k=deck[show],idle=[0,0,0,0]
  let u=idle
  if(!staged&&stage>.36){
   staged=true
   const heavy=strong.includes(k),dir=(heavy?strong:regular).indexOf(k)
   u=[dir===4?-1:dir===1?1:0,dir===2?-1:dir===3?1:0,k===5?5:2,Number(heavy||k===5)]
  }
  fight(m,[u,idle],dt)
  if(staged&&!m.move){
   elapsedAfter+=dt
   if(elapsedAfter>.62){
    if(loopMoves)showMove(show,true)
    else if(show===deck.length-1)exitShow()
    else showMove(show+1)
   }
  }
 }
 function selectMove(n){
  highlight=(n+10)%10
  Array.from($('#entries').children).forEach((el,i)=>el.classList.toggle('selected',highlight===i))
  $('#entries').children[highlight].scrollIntoView?.({block:'nearest'})
 }
 function openBook(){
  stopKeys();book.hidden=false
  $('#entries').replaceChildren()
  deck.forEach((k,i)=>{
   const el=document.createElement('button')
   el.innerHTML='<small>'+String(i+1).padStart(2,'0')+'</small><strong></strong><kbd></kbd>'
   el.querySelector('strong').textContent=moves[k]
   el.querySelector('kbd').textContent=combo(k)
   el.onclick=()=>showMove(i,true)
   $('#entries').append(el)
  })
  const sig=signature[picks[0]]
  const finishKey=device?names[bindings.pad[0][8]]:(coarse?'Finish':short(bindings.key[0][8]))
  const baseMove=sig[1]===moves[sig[0]]?'':' ('+moves[sig[0]]+')'
  $('#myFinish').textContent=roster[picks[0]].name+'   /   '+sig[1]+baseMove+'   ·   '+finishKey
  selectMove(highlight)
 }
 function showKey(code){
  const n=code.match(/^Numpad([0-9])$/)
  if(n){showMove((Number(n[1])+9)%10,true);return}
  if(!book.hidden){
   if(['Escape','KeyM','PadStart'].includes(code))closeBook()
   if(code==='ArrowUp'||code==='ArrowDown')selectMove(highlight+(code==='ArrowUp'?-2:2))
   if(code==='ArrowLeft'||code==='ArrowRight')selectMove(highlight+(code==='ArrowLeft'?-1:1))
   if(code==='Enter')showMove(highlight,true)
   if(code==='Space')showMove(0)
   return
  }
  if(code==='KeyM'){openBook();return}
  if(show<0)return
  if(code==='ArrowLeft'||code==='ArrowRight')showMove(show+(code==='ArrowLeft'?-1:1),loopMoves)
  else if(code==='Space'){pauseShow=!pauseShow;caption()}
  else if(code==='KeyR')showMove(show,loopMoves)
  else if(code==='KeyT'){speed=speed===1?.5:1;caption()}
  else if(['Escape','PadStart','Enter'].includes(code))exitShow()
 }
 $('#bookClose').onclick=closeBook
 $('#moveBook').onclick=openBook
 $('#playAll').onclick=()=>showMove(0)
 $('#takeOver').onclick=()=>exitShow()
 $('#toggle').onclick=()=>showKey('Space')
 $('#pace').onclick=()=>showKey('KeyT')
 $('#loop').onclick=()=>{loopMoves=!loopMoves;caption()}
 $('#previous').onclick=()=>showKey('ArrowLeft')
 $('#next').onclick=()=>showKey('ArrowRight')
 deck.forEach((k,i)=>{
  const segment=document.createElement('button')
  segment.setAttribute('aria-label',moves[k]);segment.title=moves[k]
  segment.onclick=()=>showMove(i,loopMoves);$('#sequenceBar').append(segment)
 })
 $('#allMoves').onclick=openBook

 function help(){
  if(device){
   $('#help').textContent='Stick / ↑ ↓ wählen · '+names[0]+' bestätigen · '+names[4]+' / '+names[5]+' Figuren wechseln · '+names[9]+' zurück'
   return
  }
  let b=bindings.key[0].map(short)
  $('#help').textContent=matchMedia('(pointer:coarse)').matches?'Links ziehen zum Laufen · Sprint rechts halten · Querformat empfohlen':[b[9]+' Sprint',b[4]+' Schlag',b[5]+' Griff',b[6]+' Konter',b[7]+' Pin',b[8]+' Finish'].join(' · ')
 }
 function settings(){
  config.replaceChildren()
  let h=document.createElement('h2');h.textContent='Steuerung';config.append(h)
  const btn=(name,fn)=>{let b=document.createElement('button');b.textContent=name;b.onclick=fn;return b}
  let nav=document.createElement('div')
  for(let i=0;i<2;i++){
   let b=btn('Spieler '+(i+1),()=>{side=i;capture=null;settings()})
   b.classList.toggle('selected',side===i);nav.append(b)
  }
  nav.append(btn('Standard',()=>{bindings=defaults();capture=null;saveKeys()}),btn('Fertig',hideSettings));config.append(nav)
  let info=document.createElement('p');info.textContent=capture?'Neue Taste drücken · Esc zum Abbrechen':'Tastenfeld wählen · Doppelte Belegungen werden getauscht';config.append(info)
  const grid=document.createElement('section')
  for(let s of ['Aktion','Tastatur','Controller']){let el=document.createElement('b');el.textContent=s;grid.append(el)}
  titles.forEach((v,n)=>{
   let label=document.createElement('span');label.textContent=v;grid.append(label)
   ;['key','pad'].forEach((type,c)=>{
    let code=bindings[type][side][n],b=btn(type==='pad'?names[code]||('Taste '+code):short(code),()=>{row=n;col=c;capture=type;settings()})
    if(row===n&&col===c){b.classList.add('selected');if(capture)b.textContent='…'}
    grid.append(b)
   })
  })
  config.append(grid)
  grid.querySelector('.selected').scrollIntoView({block:'nearest'})
 }
 function saveKeys(){
  settings();help()
  try{localStorage.setItem(storeKey,JSON.stringify(bindings))}catch{config.querySelector('p').textContent='Speichern gesperrt · Änderungen gelten bis zum Neuladen.'}
 }
 function assign(type,value){
  let map=bindings[type],old=map[side][row]
  for(let i of type==='pad'?[side]:[0,1]){
   let other=map[i].indexOf(value);if(other>=0)map[i][other]=old
  }
  map[side][row]=value;capture=null;saveKeys()
 }
 function showSettings(){stopKeys();config.hidden=false;settings()}
 function hideSettings(){capture=null;config.hidden=true;stopKeys()}
 function configKey(code){
  if(code==='Escape'){if(capture){capture=null;settings()}else hideSettings();return}
  if(capture){if(capture==='key'&&!['F1','KeyR','Tab','MetaLeft','MetaRight'].includes(code))assign('key',code);return}
  if(code==='ArrowUp')row=(row+9)%10
  if(code==='ArrowDown')row=(row+1)%10
  if(code==='ArrowLeft'||code==='ArrowRight')col=1-col
  if(code==='Tab')side=1-side
  if(code==='Enter')capture=col?'pad':'key'
  settings()
 }
 function restart(){
  m=match();m.t=1;m.training=mode==='training'
  if(mode==='sparring'){m.p[0].x=-.48;m.p[1].x=.48;m.p[0].power=100}
  stopKeys()
 }
 function key(code){
  if(!config.hidden){configKey(code);return}
  if(mode==='sparring'&&(show>=0||!book.hidden||code==='KeyM'&&!bindings.key[0].includes(code)||/^Numpad[0-9]$/.test(code)&&!bindings.key[0].includes(code))){
   showKey(code);return
  }
  if(code==='Escape'||code==='PadStart'){if(mode!=='menu')menu();else if(!preview)close();return}
  if(mode==='menu'){
   if(code==='F1')showSettings()
   if(['KeyW','ArrowUp'].includes(code))select(idx-1)
   if(['KeyS','ArrowDown'].includes(code))select(idx+1)
   if(['Enter','Space'].includes(code))choices[idx][2]()
   return
  }
  if((mode==='training'||mode==='sparring')&&code==='KeyR'){restart();return}
  bindings.key.forEach((map,i)=>{const a=map.indexOf(code)-3;if(a>0&&a<6)actions[i]=a})
 }
 const norm=code=>code.replace('Digit','Numpad')
 function down(e){if(e.composedPath()[0]?.tagName==="SELECT")return;if(e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){keys.add(norm(e.code));key(norm(e.code))}}
 function up(e){keys.delete(norm(e.code))}
 window.addEventListener('keydown',down,true);window.addEventListener('keyup',up,true);window.addEventListener('blur',stopKeys)
 $('#leave').onclick=()=>menu()
 $('#reset').onclick=restart
 const joystick=$('#pad'),knob=$('#knob')
 function drag(e){
  if(e.pointerId!==stickId)return
  let r=joystick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
  let range=r.width*.335,len=Math.max(range,Math.hypot(x,z))
  stick[0]=x/len;stick[1]=z/len
  knob.style.transform='translate('+stick[0]*range+'px,'+stick[1]*range+'px)'
 }
 joystick.onpointerdown=e=>{if(stickId!=null)return;stickId=e.pointerId;joystick.setPointerCapture(stickId);drag(e)}
 joystick.onpointermove=drag
 joystick.onpointerup=joystick.onlostpointercapture=joystick.onpointercancel=e=>{if(stickId===e.pointerId){stickId=null;stick.fill(0);knob.style.transform=''}}
 ;['Schlag','Griff','Konter','Pin','Finish','Power','Sprint'].forEach((label,i)=>{
   let el=document.createElement('button');el.textContent=label;$('#acts').append(el)
   el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);if(i===6)touchRun=true;else{strongTap=i===5;actions[0]=strongTap?2:i+1}}
   el.onlostpointercapture=el.onpointerup=el.onpointercancel=()=>{if(i===6)touchRun=false}
 })
 let doorLatch=readPads().some(p=>[0,3,9].some(n=>pressed(p,n)))
 function pads(){
  let pads=readPads()
  for(let id of oldPad.keys())if(!pads.some(p=>p.index===id))oldPad.delete(id)
  const moving=p=>Math.hypot(p.axes[0]||0,p.axes[1]||0)>.27||p.buttons.some((_,n)=>pressed(p,n))
  const active=pads.find(moving)
  if(active&&(mode==='menu'||mode==='cpu'||mode==='online'||activePad==null))activePad=active.index
  pads.sort((a,b)=>Number(b.index===activePad)-Number(a.index===activePad))
  const label=pads.length?padLabel(pads[0]):''
  if(label!==device){device=label;names=label==='PlayStation'?padNames:xbox;help();if(show>=0)caption();if(!config.hidden&&!capture)settings()}
  if(mode==='menu'){
   const el=$('#device'),p=pads[0],n=p?p.buttons.findIndex((_,i)=>pressed(p,i)):-1
   const info=p?label+' verbunden · P1'+(pads.length>1?' + P2':'')+(n>=0?' · '+(names[n]||'Taste '+n):moving(p)?' · Stick':''):padIssue||'Controller aktivieren · Fenster anklicken und A drücken'
   if(el.textContent!==info)el.textContent=info
  }
  axes[0]=[0,0];axes[1]=[0,0];dash.fill(false)
  pads.slice(0,2).forEach((p,j)=>{
   const i=j,old=oldPad.get(p.index)||[],held=n=>pressed(p,n),edge=n=>held(n)&&!old[n],map=bindings.pad[i]
   const ax=p.axes[0]||0,ay=p.axes[1]||0,d=Math.hypot(ax,ay),gain=d>.16?Math.min(1,(d-.16)/.8)/d:0
   axes[i]=[ax*gain+held(map[1])-held(map[0]),ay*gain+held(map[3])-held(map[2])]
   const up=ay<-.55&&!old.up||edge(12),down=ay>.55&&!old.down||edge(13)
   const next=p.buttons.map((_,n)=>held(n))
   next.up=ay<-.32;next.down=ay>.32;oldPad.set(p.index,next)
   if(!j&&doorLatch){doorLatch=held(0)||held(3)||held(9);return}
   if(j&&(mode==='menu'||!config.hidden))return
   if(mode==='sparring'&&(!book.hidden||show>=0)){
    if(j)return
    if(edge(9)||edge(1)){showKey('Escape');return}
    if(!book.hidden){
     if(up)showKey('ArrowUp');else if(down)showKey('ArrowDown')
     else if(edge(14))showKey('ArrowLeft');else if(edge(15))showKey('ArrowRight')
     else if(edge(0))showKey('Enter');else if(edge(2))showKey('Space')
    }else{
     if(edge(14)||edge(4))showKey('ArrowLeft');else if(edge(15)||edge(5))showKey('ArrowRight')
     else if(edge(0))showKey('Space');else if(edge(2))showKey('KeyT');else if(edge(3))showKey('KeyM')
    }
    return
   }
   dash[i]=held(map[9])
   if(!config.hidden){
    if(edge(9))hideSettings()
    else if(capture==='pad'){let v=p.buttons.findIndex((_,n)=>edge(n)&&n!==8&&n!==9);if(v>=0)assign('pad',v)}
    else if(edge(1))configKey('Escape')
    else if(!capture){
     if(up)configKey('ArrowUp');if(down)configKey('ArrowDown');if(edge(5))configKey('Tab')
     if(edge(0)){col=1;configKey('Enter')}
    }
   }else if(edge(9)&&mode!=='menu')key('PadStart')
   else if(mode==='menu'){
    if(up||down){select(idx+(up?-1:1));$("#choices").children[idx].scrollIntoView({block:"nearest"})}if(edge(0)||edge(9))choices[idx][2]()
    if(edge(4)||edge(5)){let n=edge(4)?0:1;choose(n,(picks[n]+1)%roster.length)}
   }else if((mode==='training'||mode==='sparring')&&edge(8))restart()
   else map.slice(4,9).forEach((n,k)=>{if(edge(n))actions[i]=k+1})

  })

 }
 function sample(i){
  let map=bindings.key[i],x=axes[i][0]+keys.has(map[1])-keys.has(map[0])+(i?0:stick[0]),z=axes[i][1]+keys.has(map[3])-keys.has(map[2])+(i?0:stick[1])
  const d=Math.max(1,Math.hypot(x,z)),k=actions[i],strong=!i&&strongTap
  actions[i]=0;if(!i)strongTap=false
  return [x/d,z/d,k,Number(strong||dash[i]||keys.has(map[9])||(!i&&touchRun))]
 }
 function step(dt){
  time+=dt;pads()
  if(mode==='menu'||closed||!book.hidden||pauseShow)return
  m.p[0].pick=picks[0];m.p[1].pick=picks[1]
  const u=sample(0)
  if(mode==='online'){
   online.tick(dt,m,u)
   if(online.outcome){menu(online.outcome);return}
  }else if(mode==='sparring'&&show>=0){
   tickShow(dt*speed)
  }else if(mode==='sparring'){
   fight(m,[u,[0,0,0,0]],dt)
   m.p[0].energy=100
   if(!m.move){
    m.p[0].power=100
    m.p[1].fall=Math.min(m.p[1].fall,1.37)
    if(!m.p[1].fall)m.p[1].life=100
   }
  }else fight(m,[u,mode==='cpu'?bot(m,ai):sample(1)],dt)
  visuals.capture(m,time)
  if(m.t>=0&&!bells){bells=1;sound(884,.95)}
  if((m.move===1||m.move===8||m.move===11||m.move===12)&&m.elapsed>=.08&&lastSwing<.08)airSound(980,.17,.19,.075)
  if(throws(m.move)){
   const rush=landing(m.move)-.172
   if(m.elapsed>=rush&&lastSwing<rush)airSound(685,.193,.165,.102)
  }
  lastSwing=m.move?m.elapsed:0
  if(m.impact>previous){
   const heavy=m.impact>.18
   if(throws(m.move)&&m.elapsed>=landing(m.move)-.075){
    canvasSound(m.move,m.impact)
   }else{
    sound(m.move===4?182:heavy?101:154,heavy?.29:.16,false)
    airSound(heavy?410:1850,heavy?.29:.125,heavy?.96:.63,.004)
   }
   if(heavy)crowd()
  }
  previous=m.impact
  if(m.winner>=0&&bells!==2){bells=2;sound(983,1.8)}
 }
 const visuals=visualTrack()
 const cards=ui.querySelectorAll('.card')
 let lastSwing=0,finishedAt=0,lastText='',quality=1,periodStart=0,frames=0,slow=0,quick=0
 function frameBudget(now){
  if(!periodStart||now-periodStart>1800){periodStart=now;frames=0;return}
  frames++
  if(now-periodStart<1000)return
  const fps=1000*frames/(now-periodStart)
  periodStart=now;frames=0
  slow=fps<48?slow+1:0;quick=fps>57?quick+1:0
  if(slow>=2&&quality>.7){quality=Math.max(.7,quality-.15);slow=quick=0}
  if(quick>=12&&quality<1){quality=Math.min(1,quality+.15);slow=quick=0}
 }
 function draw(alpha=1){
  if(closed)return
  const w=host.clientWidth,h=host.clientHeight
  if(w<1||h<1)return
  if(context)frameBudget(performance.now())
  const scale=quality*Math.min(1.45,devicePixelRatio,(matchMedia('(pointer:coarse)').matches?1190:1800)/Math.max(w,h))
  if(r.domElement.width!==Math.floor(w*scale)||r.domElement.height!==Math.floor(h*scale))r.setSize(w*scale,h*scale,false)
  if(mode==='menu'){m.t=-3+Math.sin(time*1.35)*.38;m.p[0].x=.02;m.p[1].x=1.45}
  const frame=mode==='menu'?m:visuals.sample(m,time+alpha/60,alpha,mode==='online'&&online.state==='guest')
  view.draw(frame,r,w,h)
  if(mode==='menu'||show>=0)return
  const me=mode==='online'&&online.state==='guest'?1:0,waiting=mode==='online'&&!['guest','host'].includes(online.state)
  cards.forEach((el,i)=>{
   let name=roster[picks[i]].name.toUpperCase()+((mode==='local'||mode==='training')?' · P'+(i+1):i===me?' · DU':mode==='cpu'?' · CPU':'')
   if(el.firstChild.textContent!==name)el.firstChild.textContent=name
   el.children[1].firstChild.style.width=m.p[i].life+'%';el.children[2].firstChild.style.width=m.p[i].energy+'%';el.children[3].firstChild.style.width=m.p[i].power+'%'
  })
  let text=waiting?'GEGNER GESUCHT …':m.winner>=0?roster[picks[m.winner]].name.toUpperCase()+' GEWINNT!':m.t<0?Math.ceil(-m.t):m.t<.51?'FIGHT!':m.move===4?'PIN   '+m.pin+' / 3':m.t>=0&&m.until>m.t?m.notice:m.move>1&&m.elapsed<.43?moves[m.move].toUpperCase():''
  if(m.t>.51&&m.winner<0&&m.move!==4&&!waiting){
   if(throws(m.move)&&m.elapsed<landing(m.move))text=m.special===1?signature[picks[m.actor]][1].toUpperCase():moves[m.move].toUpperCase()
   if(m.move===1&&m.elapsed<.38)text=m.p[m.actor].combo===2?'CROSS':'JAB'
   if((m.move===11||m.move===12)&&m.elapsed<.44)text=moves[m.move].toUpperCase()
  }
  $('#hud').classList.toggle('action',m.t>.51&&m.winner<0&&m.move!==4)
  if(text!==lastText){
   const el=$('#flash');el.textContent=lastText=text
   if(text&&m.t>=0)el.animate?.([{opacity:0,transform:'translateY(5px) scale(.93)'},{opacity:1,transform:'none'}],{duration:125,easing:'ease-out'})
  }
  let hint=mode==='training'?(matchMedia('(pointer:coarse)').matches?'Stick ziehen · Sprint halten':'Ringtraining   /   '+short(bindings.key[0][9])+' halten zum Sprinten   ·   R für Neustart'):waiting?(preview?'Öffne diese Vorschau in einem zweiten Fenster und wähle denselben Modus.':'Beide Spieler wählen im Fox-Keller „Spieler suchen“.'):m.move===4?'Schnell Schlag drücken!  '+m.escape+' / '+Math.ceil(3+(100-m.p[1-m.actor].life)*.118):m.p[1-me].fall?'Pin · Griff zum Aufrichten · Schlag zum Stampfen':m.p[me].power>=100?'FINISHER BEREIT':'Schlag · Griff · Konter · Pin · Finish'
  if(!device&&mode==='cpu'&&!m.move&&!m.p[1].fall&&m.p[0].power<100&&m.t<15){
   const run=matchMedia('(pointer:coarse)').matches?'Sprint + Schlag':short(bindings.key[0][9])+' + '+short(bindings.key[0][4])
   const board=bindings.key[0].map(short),touch=matchMedia('(pointer:coarse)').matches
   hint=m.t<6?(touch?'↑ + Schlag   Dropkick   ·   ↓ + Schlag   Kniestoß':board[2]+' + '+board[4]+'   Dropkick   ·   '+board[3]+' + '+board[4]+'   Kniestoß'):m.t<10?'Im Lauf '+run+' für eine Clothesline':(touch?'↑ + Griff':board[2]+' + '+board[5])+'   Suplex'
  }
  if(device&&!waiting&&m.move!==4){
   const b=bindings.pad[0].map(n=>names[n]||n)
   hint=device+' · P1 · '+(mode==='training'?'Stick bewegen · '+b[9]+' Sprint · '+names[8]+' Neustart':b[4]+' Schlag · '+b[5]+' Griff · '+b[6]+' Konter · '+b[7]+' Pin · '+b[8]+' Finish')
  }
  if(mode==='sparring'&&!m.move&&m.winner<0){
   const touch=!device&&matchMedia('(pointer:coarse)').matches
   const b=device?bindings.pad[0].map(n=>names[n]||n):touch?['←','→','↑','↓','Schlag','Griff','Konter','Pin','Finish']:bindings.key[0].map(short)
   const tips=[b[2]+' + '+b[4]+'  Dropkick',b[3]+' + '+b[4]+'  Kniestoß',b[2]+' + '+b[5]+'  Suplex',b[8]+'  '+signature[picks[0]][1],b[4]+' × 3  Schlagserie',b[5]+'  Body Slam']
   hint=m.p[1].fall?'Aufrichten mit '+b[5]+'   ·   Stampfer mit '+b[4]:tips[Math.floor(m.t/3)%6]+'    /    '+(touch?'Moves antippen':device?'View zum Zurücksetzen':'M für Moves   ·   R für Neustart')
  }
  if(mode!=='training'&&m.p[me].power===100&&!m.move&&!m.p[1-me].fall&&!waiting&&mode!=='sparring'){
   const button=device?names[bindings.pad[0][8]]:coarse?'Finish':short(bindings.key[0][8])
   hint=button+'   /   '+signature[picks[me]][1].toUpperCase()+' BEREIT'
  }
  if(m.move===4&&mode!=='local'){
   const button=device?names[bindings.pad[0][4]]:matchMedia('(pointer:coarse)').matches?'Schlag':short(bindings.key[0][4])
   hint=m.actor===me?'Gegner am Boden halten · Bis drei zählen':button+' schnell drücken zum Befreien · '+m.escape+' / '+Math.ceil(3+(100-m.p[me].life)*.118)
  }
  if(m.winner>=0){
   if(!finishedAt)finishedAt=time
   hint='Pin bis drei  ·  Zurück zum Menü'
   if(time-finishedAt>3.1){let winner=m.winner;finishedAt=0;menu(roster[picks[winner]].name.toUpperCase()+' GEWINNT DURCH PIN',true)}
  }else finishedAt=0
  if($('#hint').textContent!==hint)$('#hint').textContent=hint
 }
 game.ring={step,draw,close,key,receive:(p,who)=>{if(mode==='online')online.receive(p,who,m)},get state(){return m},get mode(){return mode}}
 if(document.pointerLockElement)document.exitPointerLock()
 menu()
 const playReel=preview&&location.hash==='#moves',autoSpar=playReel||preview&&location.hash==='#sparring',autoMatch=preview&&location.hash==='#match'
 Promise.all(picks.map((n,i)=>choose(i,n))).then(()=>{
  if((autoSpar||autoMatch)&&!closed&&mode==='menu'&&config.hidden&&serial.every(n=>n===1)&&ready.every(Boolean)){start(autoMatch?'cpu':'sparring');if(playReel)showMove(0)}
 })
 return game.ring
}
function lite(c){
 const g=c.getContext('2d')
 function oval(x,y,w,h,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill()}
 function line(x,y,X,Y,w,color){g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 function label(x,y,size,text,color){g.fillStyle=color;g.font='italic 900 '+size+'px Arial';g.textAlign='center';g.fillText(text,x,y)}
 let zoom=1,pan=0,lens=0,last=null;const reels=[],sprites=[],lying=[0,0];const r={domElement:c,setSize(w,h){c.width=w;c.height=h},dispose(){},forceContextLoss(){}}
 return {r,view:{replace(i,t){
   sprites[i]=t;reels[i]=null
   // Only the two active fighters need their motion atlases.
   if(typeof Image==='undefined'||!t.src||!t.src.includes('/fox-poses/'))return
   const url=t.src.replace('/fox-poses/','/fox-motion/').split('?')[0]
   const img=new Image()
   img.src=url+'?v=8'
   return Promise.all([img.decode(),fetch(url.replace(/\.webp$/,'.json?v=8')).then(r=>r.json())])
    .then(([,data])=>{if(sprites[i]===t&&data.boxes&&data.density)reels[i]={img,...data}})
    .catch(()=>{}) // A slow or offline client can still play with the base sprites.
  },dispose(){sprites.length=0;reels.length=0},draw(m){
 const w=c.width,h=c.height,s=Math.min(w/900,h/510)
 g.setTransform(1,0,0,1,0,0)
 let bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#090d1e');bg.addColorStop(.53,'#242f4a');bg.addColorStop(1,'#070814')
 g.fillStyle=bg;g.fillRect(0,0,w,h)
 const dt=last===null||Math.abs(m.t-last)>.6?1:Math.min(.075,Math.max(0,m.t-last))
 last=m.t
 const a0=m.p[0],a1=m.p[1],gap=Math.hypot(a0.x-a1.x,a0.z-a1.z)
 const k=m.move,e=m.elapsed,t=m.t,spec=pairSpec[k],actor=m.p[m.actor]
 const pose=spec?pairFrame(k,e):null,paired=!!spec||k===4||k===6||k===10
 const take=spec?ease(e/Math.max(.09,spec.hit*.48)):0
 const release=spec?ease((e-spec.land)/spec.recover):0
 const held=take*(1-release)
 const high=spec?clamp((spec.frames.reduce((y,p)=>Math.max(y,p[6]),0)-1)*1.24,0,1)*held:0
 const aim=m.t<0?1:1+.285*clamp(1-gap/5,0,1)+(k===4?.07:0)-(spec?.055+.20*high:k===11?.142:0)
 zoom=mix(zoom,aim,1-Math.exp(-dt*7))
 const mid=mix((a0.x+a1.x)/2,spec?actor.x+actor.f*(pose.ax+pose.bx)*.5:0,held)
 pan=mix(pan,t<0?0:-mid*80,1-Math.exp(-dt*8))
 lens=mix(lens,t<0?0:-(a0.z+a1.z)*14+(spec?18+29*high:k===11?17:k===4?-31:5),1-Math.exp(-dt*6.8))
 const haptic=m.impact*m.impact*23
 const age=spec?Math.max(0,e-spec.land):0
 const recoil=spec&&age>0?Math.exp(-age*9)*Math.sin(age*40):0
 const shock=spec&&e>=spec.land?1-release:0
 g.translate(w/2,h/2);g.scale(s*zoom,s*zoom);g.translate(pan+Math.sin(m.t*55)*haptic,lens+Math.cos(m.t*41)*haptic+recoil*4)
 for(let i=-1;i<=1;i+=2){
 let light=g.createRadialGradient(i*320,-142,0,i*320,-142,285)
 light.addColorStop(0,i===1?'#318cff':'#d33049');light.addColorStop(1,'#090e1800')
 g.fillStyle=light;g.fillRect(i*320-290,-430,580,580)
 for(let j=0;j<5;j++)oval(i*(220+j*32),-162,10,5,'#fff')
 }
 if(m.t< -2.35){label(0,-153,44,'FOX','#fff');label(0,-130,15,'U N D E R G R O U N D','#ffc541')}
 for(let j=0;j<3;j++)for(let i=-18;i<19;i++){
   const x=i*36+j*12,cheer=Math.max(m.impact*2,.15)
   const y=-95+j*32+4*Math.sin(m.t*3+i*8+j)-cheer*11*Math.sin(i*17+j)**2
   const color=j===2?'#0c1022':j===1?'#141935':'#1e2544'
   oval(x,y,10,13,color);oval(x,y+31,17,19,color)
   if((i*3+j)%5===0)line(x,y+26,x-17,y+8-42*cheer,6,color)
  }
 g.lineCap='round'
 for(let i of [-1,1])line(i*303,-101,i*303,-10,21,i<0?'#ab203a':'#2660c8')
 for(let j=0;j<3;j++)line(-305,-92+j*29,305,-92+j*29,3,'#dde3ff')
 g.fillStyle='#be344c';g.beginPath();g.moveTo(-310,-13);g.lineTo(310,-13);g.lineTo(433,174);g.lineTo(-433,174);g.fill()
 const fabric=g.createRadialGradient(0,51,7,0,81,352)
 fabric.addColorStop(0,'#c0cad9');fabric.addColorStop(.71,'#8e9eb9');fabric.addColorStop(1,'#69748a')
 g.fillStyle=fabric;g.beginPath();g.moveTo(-285,-1);g.lineTo(285,-1);g.lineTo(378,151);g.lineTo(-378,151);g.fill()
 g.save();g.translate(0,71);g.scale(1,.51);g.transform(1,0,-.17,1,0,0)
 label(0,14,80,'FOX','#8193ae');label(0,38,16,'U N D E R G R O U N D','#8193ae');g.restore()
 // Keep one crisp exposure per character, even during a camera pan.
 // Always show the side of the hold when players meet along the depth axis.
 const near=paired||k===1||k===8||k===11||k===12
 const spread=near?ease(e/.16)*(1-ease((e-landing(k))/(k===11?.36:.17))):0
 const order=k===5?[m.actor,1-m.actor]:k?[1-m.actor,m.actor]:m.p[0].z>m.p[1].z?[1,0]:[0,1]
 for(const i of order){
  const a=m.p[i],b=m.p[1-i],own=i===m.actor,sprite=sprites[i]
  if(!sprite)continue
  const menu=t< -2.35,wave=Math.sin(t*3.25+2.5*i),stride=Math.cos(a.phase)
  const gait=a.walk*(1-ease(a.hit/.3)),run=ease((Math.hypot(a.vx,a.vz)-tuning.walk)/(tuning.run-tuning.walk))
  const fall=a.downMix??ease(a.fall/.55),air=!own&&throws(k)?clamp((e-.48)/(landing(k)-.48),0,1):0
  const foot=62+31*a.z
  const pos=menu&&w>h?(i?279:97):a.x*(84+3*a.z)
  const facing=!k&&run>.25&&Math.abs(a.vx)>1?Math.sign(a.vx):a.f
  const reel=reels[i]
  if(!menu&&reel){
   const {img,offsets,index,boxes,density,twists}=reel
   let clip='stance',stamp=(t+i*.4)%1.3,dir=facing
   if(a.fall>0){if(!lying[i]||spec)lying[i]=spec&&spec.flip?actor.f:Math.sign(Math.sin(a.heading))||a.f;dir=lying[i]}else lying[i]=0
   const victim=!own&&index['v'+k]&&e>=index['v'+k][2]
   const active=own&&index['m'+k]
   if(victim){
    clip='v'+k;stamp=e;dir=m.p[m.actor].f
   }else if(active){
    clip=k===1&&a.combo===2?'cross':'m'+k;stamp=e;dir=actor.f
   }else if(a.fall>0||fall>.01){
    if(a.fall>0&&a.fall<tuning.stand){clip='rise';stamp=(1-a.fall/tuning.stand)*.76}
    else {clip='fall';stamp=fall}
   }else if(a.guard>0){clip='guard';stamp=.345-a.guard}
   else if(a.hit>0&&a.hit<=.36&&!a.run){clip='hurt';stamp=.36-a.hit}
   else if(a.walk>.06||a.run){
    clip=run>.32||a.run?'run':'walk';stamp=(a.phase/(Math.PI*2))%1
    if(a.vx*dir<-.08)stamp=1-stamp
   }
   const [start,count,from,to,marks]=index[clip]
   const looping=clip==='walk'||clip==='run'||clip==='stance'
   let progress=clamp((stamp-from)/(to-from),0,1)*(looping?count:count-1)
   if(marks){
    // Spend the largest share of frames on rapid changes in angular velocity.
    let j=0
    while(j<marks.length-4&&stamp>marks[j+2])j+=2
    progress=mix(marks[j+1],marks[j+3],clamp((stamp-marks[j])/(marks[j+2]-marks[j]),0,1))
   }
   const frame=start+Math.round(progress)%count
   const first=start+Math.floor(progress)%count,next=looping?start+(first-start+1)%count:Math.min(start+count-1,first+1)
   const center=n=>mix(offsets[first*2+n],offsets[next*2+n],progress%1)/1000
   const scale=84+3*(spec?mix(a.z,actor.z,take):a.z)
   const toOther=(b.x-a.x)*a.f
   const separation=!paired&&near?Math.max(0,Math.min(.83,gap)-toOther)*spread*(toOther>=0?1:0):0
   let x=pos-.5*a.f*separation*scale+dir*center(0)*scale
   let mat=foot+(near?spread*15.5*(b.z-a.z):0)
   if(spec){
    // Both exposures share a single reference origin. Preserve the actual starting distance.
    const dock=actor.x+actor.f*center(0)
    x=(own?dock:mix(a.x,dock,take))*scale
    mat=62+31*mix(a.z,actor.z,take)
   }
   // The atlas uses a 1.85 m training partner. Apply the same shoulder-height
   // compensation as the full body rig, fading it out before mat contact.
   const partnerHeight=reels[1-i]?.height||1.85
   const hang=spec&&!own?ease((e-spec.hit+.05)/.25)*(1-ease((e-spec.land+.13)/.32)):0
   const adjustment=hang*(clamp((partnerHeight-1.86)*.66,-.153,.089)+.0066)*(k===13||k===18||k===5||k===7?1:.35)
   const y=mat-(center(1)+adjustment)*scale
   const n=6*frame,pixel=scale/density
   const height=boxes[n+3]*pixel,width=boxes[n+2]*pixel
   const lifted=Math.max(0,(center(1)-1))
   oval(x,mat,Math.max(29,width*.41),7+2*fall,'rgba(12,13,35,'+Math.max(.09,.43-.24*lifted)+')')
   g.save();g.translate(x,y);g.scale(dir,1)
   if(twists){
    // Interpolate the short arc between the projected hip-to-neck axes. Keep the
    // support foot completely still on grounded poses, with one crisp exposure.
    const blend=progress%1
    const ratio=mix(twists[2*first+1],twists[2*next+1],blend)*.01
    if(ratio>0){
     const delta=(twists[2*next]-twists[2*first])*.001
     const arc=Math.atan2(Math.sin(delta),Math.cos(delta))
     g.rotate(clamp(arc,-.52,.52)*(blend-(frame===first?0:1))*ratio)
    }
   }
   g.drawImage(img,boxes[n],boxes[n+1],boxes[n+2],boxes[n+3],boxes[n+4]*pixel,boxes[n+5]*pixel,width,height)
   g.restore();continue
  }
  const kick=Math.sin(Math.PI*ease(a.hit/.36)),hop=(1-stride*stride)*gait
  let angle=.022*wave+.04*gait*stride+.114*run,reach=0
  let height=81+hop*(3+4*run),lift=0,frame=menu?0:1,walk=false
  if(gait>.09&&!menu){
   const step=(Math.floor(a.phase*2/Math.PI+.5)+1)%4
   frame=2+(a.vx*a.f<-.08?(6-step)%4:step)
   walk=true
  }
  if(a.guard||kick>.01){frame=9;walk=false;angle-=.23*kick;height-=kick*5;reach-=kick*4}
  if(own&&k){
   walk=false
   if(k===1||k===8){
    const point=landing(k),wind=ease(e/(point*.48))*(1-ease((e-point*.48)/(point*.48)))
    const hit=ease((e-point*.47)/(point*.53))*(1-ease((e-point)/(k===8?.24:.17)))
    const distance=Math.max(0,(b.x-a.x)*a.f)
    angle+=hit*(k===8?.19:.106)-wind*.076
    reach=hit*clamp(distance*84-(k===8?49:53),2,58)-wind*5
    height-=wind*5+hit*(k===8?6:1)
    frame=hit>.25?(k===8?11:6):wind>.25?9:1
   }else if(k===4){
    const roll=ease(e/.34)
    frame=7;height-=roll*44;angle=mix(angle,1.48,roll)
   }else if(k===9){
    const knee=ease(e/.26)*(1-ease((e-.29)/.14))
    frame=knee>.22?10:1;lift=knee*7
    angle+=.22*Math.sin(Math.PI*ease((e-.25)/.45))-.09*knee
   }else{
    const pull=ease(e/.28)*(1-ease((e-(k===10?.43:k===6?.19:landing(k)-.26))/.26))
    const arch=k===7?ease((e-.59)/.7)*(1-ease((e-1.42)/.51)):0
    const squat=Math.sin(Math.PI*ease(e/.63))
    frame=pull>.1?(e>.42?8:7):1;reach=pull*4
    height-=squat*9+arch*58;angle+=squat*.17-arch*1.52
   }
  }
  const prone=Math.max(fall,ease(air))
  if(prone>0||air>0){
   walk=false;frame=1
   // The centre descends with the hip, then the back rolls off the mat.
   const roll=Math.sin(Math.PI*prone)
   height=mix(height,20,prone)-roll*11
   angle=mix(angle,-Math.PI/2,prone)+(k===7?Math.PI*2*ease(air):0)
   lift=4*air*(1-air)*(k===5?141:k===7?117:97)
   if(k===5&&air>0)angle=2.9*ease(air/.42)-4.47*ease((air-.61)/.39)
  }
  let x=pos+reach*facing,y=foot-height-lift
  if(spec){
   // During startup, use the same path even before a large pose sheet finishes decoding.
   const scale=84+3*actor.z,phase=ease(e/.13)
   const dx=own?pose.ax:pose.bx,dy=own?pose.ay:pose.by
   x=mix(pos,(actor.x+actor.f*dx)*scale,phase);y=mix(foot,62+31*actor.z,phase)-dy*scale
   angle=own?pose.ap:pose.bp
   if(!own&&k===15)angle=-angle
   walk=false;frame=own?phase>.5?7:1:1
  }
  oval(x,foot,34+32*prone,9,'rgba(12,13,35,'+Math.max(.08,.43-.29*lift/141)+')')
  g.save()
  g.translate(x,y)
  g.scale(facing,1);g.rotate(angle)
  // Reuse the guard above the belt so each leg change doesn't snap the shoulders.
  const part=(n,start,end,yOffset=0)=>g.drawImage(sprite,n%4*240,Math.floor(n/4)*240+start,240,end-start,-98,(start-120)*196/240+yOffset,196,(end-start)*196/240)
  if(walk){
   part(frame,127,240)
   part(1,0,131,-1.2*hop)
  }else part(frame,0,240)
  g.restore()
 }
 // Chalk dust rolls out from the mat on a hard landing.
 if((shock>0||m.impact>.02&&(k===8||k===11))&&e>=landing(k)){
  const body=m.p[1-m.actor],age=clamp((e-landing(k))/.29,0,1)
  g.save();g.globalAlpha=Math.sin(age*Math.PI)*.43
  for(let n=0;n<21;n++){
   const side=n%2?1:-1
   const x=body.x*(84+3*body.z)+side*(9+n*2.7+age*(30+n))
   const y=62+31*body.z-5-age*(10+16*Math.sin(n*36))
   oval(x,y,3+age*7,1+age*3,'#ecf2ff')
  }
  g.restore()
 }
 for(let i of [-1,1]){
 line(i*430,168,i*430,45,24,i<0?'#bd1c39':'#1455bd')
 for(let j=0;j<3;j++)line(i*303,-92+j*29,i*430,50+j*42,4,'#e1e7fa')
 }
 for(let j=0;j<3;j++){
  const y=50+j*42
  g.strokeStyle='#ffffff63';g.lineWidth=3
  g.beginPath();g.moveTo(-426,y);g.quadraticCurveTo(0,y+6+recoil*14,426,y);g.stroke()
 }
 }}}
}

export {readPads,padLabel,pressed,padIssue}

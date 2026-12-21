// East annex, in plan coordinates. The lane runs along local -Z in metres.
function bowlingRoom(T,g,k,E,sign){
  const solid={collide:true},light={glow:true},blue='#43efff',pink='#ff3489';
  g.area(1638,380,2160,540,-.3,0,'#241831',solid);
  g.area(1638,380,2160,540,3.3,3.6,'#110e21',solid);
  for(const [a,b] of [[[1638,380],[2160,380]],[[2160,380],[2160,540]],[[2160,540],[1638,540]]])g.wall(a,b,'#170f2b');
  g.rect([1638,460],[1,0],.22,3.5,2.4,3.3,'#151326',solid);
  for(const z of [425,495])g.rect([1638,z],[1,0],.28,.07,0,2.42,blue,light);
  E(sign('BOWLING',blue,3,.54),[1634,460],2.8,[-1,0]);
  E(sign('BOWLING  →',blue,3.6,.46),[1460,336],2.44,[0,1]);
  E(sign('LOUNGE',pink,2.5,.4),[1642,460],2.8,[1,0]);
  const point=(x,d)=>[1740+g.px(d),460+g.px(x)];
  function box(x,d,w,l,y,h,col,opt={}){g.rect(point(x,d),[0,1],w,l,y,y+h,col,opt)}
  box(0,9.85,7.44,19.7,0,.09,'#17142e',solid);
  box(0,-2.16,2.2,4.32,0,.009,'#b07551');
  box(0,-.045,2.2,.09,.01,.012,pink,light);
  for(const x of [-2.7,2.7]){
    box(x,-2,.92,3.7,0,.49,'#ab245e',solid);
    box(x+Math.sign(x)*.39,-2,.17,3.7,.49,.59,'#761c52',solid);
    box(x,-2,.95,3.73,.14,.035,pink,light);
    box(x,9,.07,20,3.17,.04,blue,light);
    for(let i=0;i<8;i++)box(Math.sign(x)*3.73,1+i*2.5,.05,.09,0,3.2,i%2?pink:blue,light);
  }
  const root=new T.Group();
  root.position.set(g.x(point(0,0)),.096,g.z(point(0,0)));
  root.rotation.y=-Math.PI/2;k.add(root);
  const c=document.createElement('canvas');c.width=256;c.height=2048;
  const ctx=c.getContext('2d');
  for(let i=0;i<16;i++)for(let j=-1;j<10;j++){
    ctx.fillStyle=['#cf8d51','#e4ac68','#d79a5b','#ebb878','#e1a664'][(i*7+j*3+5)%5];
    ctx.fillRect(i*16,j*240+i*97%240,16,240);
  }
  ctx.fillStyle='#653a31';
  for(let i=-3;i<=3;i++){
    const x=128+i*30,y=1610+Math.abs(i)*18;
    ctx.beginPath();ctx.moveTo(x,y-14);ctx.lineTo(x-6,y+5);ctx.lineTo(x+6,y+5);ctx.fill();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const board=new T.PlaneGeometry(1.12,19.5),wood=new T.MeshBasicMaterial({map,toneMapped:false});
  const geo=new T.LatheGeometry([[0,0],[.033,0],[.06,.094],[.061,.132],[.048,.17],[.024,.24],[.024,.27],[.035,.33],[.031,.36],[.017,.378],[0,.381]].map(v=>new T.Vector2(...v)),20);
  const colors=[];
  for(let i=0;i<geo.attributes.position.count;i++){
    const f=.74+.25*geo.attributes.normal.getX(i);colors.push(f,f,f);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const stripe=new T.Mesh(new T.CylinderGeometry(.026,.026,.032,20),new T.MeshBasicMaterial({color:0xe52439}));
  stripe.position.y=.255;
  const pins=[];
  for(const offset of [-2,0,2]){
    const lane=new T.Mesh(board,wood);
    lane.rotation.x=-Math.PI/2;lane.position.set(offset,0,-9.75);root.add(lane);
    for(const side of [-1,1])box(offset+side*.78,9.75,.043,19.5,.1,.047,offset?pink:blue,light);
    E(sign(offset?'◆':'NICO’S BOWLING',offset?pink:blue,offset?.7:3.1,offset?.67:.46),[2156,460+g.px(offset)],1.58,[-1,0]);
    for(let row=0;row<4;row++)for(let col=0;col<=row;col++){
      const mesh=new T.Mesh(geo,mat);mesh.add(stripe.clone());
      const x=offset+(col-row/2)*.305,d=18+row*.264;
      mesh.position.set(x,0,-d);root.add(mesh);
      if(!offset)pins.push({mesh,x,d});
    }
  }
  for(const h of [.73,2.1])box(0,19.93,7.35,.04,h,.04,pink,light);
  const sphere=new T.SphereGeometry(.108,32,20),paint=[];
  for(let i=0;i<sphere.attributes.position.count;i++){
    const n=sphere.attributes.normal,f=.52+.43*n.getY(i),v=Math.sin(n.getX(i)*8+n.getZ(i)*3+Math.sin(n.getY(i)*5)*2);
    paint.push(.28*f*(1+v),.06*f,.67*f);
  }
  sphere.setAttribute("color",new T.Float32BufferAttribute(paint,3));
  const ball=new T.Mesh(sphere,mat);
  const holeGeo=new T.SphereGeometry(.014,10,8),black=new T.MeshBasicMaterial({color:0x151229});
  for(const [x,y] of [[-.024,.032],[.024,.032],[0,-.031]]){
    const hole=new T.Mesh(holeGeo,black);hole.position.set(x,y,.096);ball.add(hole);
  }
  root.add(ball);
  const guide=new T.Group();
  const dot=new T.Mesh(new T.CircleGeometry(.032,12),new T.MeshBasicMaterial({color:0x322247}));
  for(let i=1;i<=21;i++){
    const m=dot.clone();m.rotation.x=-Math.PI/2;m.position.set(0,.005,-i*.78);guide.add(m);
  }
  root.add(guide);guide.visible=false;ball.bowlingGuide=guide;
  return new BowlingSession(root,pins,ball,new T.PerspectiveCamera(54,1,.025,65),new T.Vector3());
}
class BowlingSession{
  constructor(root,pins,ball,cam,target){
    Object.assign(this,{root,pins,ball,cam,target});this.rack();
  }
  rack(){
    for(const p of this.pins){
      p.mesh.visible=true;p.mesh.position.set(p.x,0,-p.d);p.mesh.rotation.set(0,0,0);p.out=p.hit=false;
    }
    this.ball.bowlingGuide.visible=false;this.ball.position.set(0,.11,-.16);this.ball.visible=true;
  }
  start(game){
    this.game=game;game.bowling=this;game.input.holdA();
    if(document.pointerLockElement)document.exitPointerLock();
    this.hud=document.createElement('div');
    this.hud.style.cssText='position:fixed;inset:0;z-index:2147483640;color:white;pointer-events:auto;font:700 clamp(12px,2.1vmin,19px) system-ui;text-align:center;touch-action:none;background:linear-gradient(#0b0819aa,transparent 25%,transparent 73%,#080419c9)';
    this.hud.innerHTML='<div style="background:#140f28ed;padding:max(12px,env(safe-area-inset-top)) 12px 12px;color:#67f6fc"></div><section style="position:absolute;bottom:max(4vh,env(safe-area-inset-bottom));width:100%"><strong style="font-size:1.55em;text-shadow:0 2px 6px black"></strong><p style="display:flex;gap:6px;justify-content:center;margin:10px 0"><button>◀</button><button>Wurf</button><button>▶</button><button>Zurück</button></p></section>';
    this.buttons=this.hud.querySelectorAll('button');
    this.buttons.forEach((b,i)=>{
      b.style.cssText='border:0;border-radius:10px;background:'+(i===1?'#62f2fa;color:#13162a':'#241b3d;color:white')+';padding:12px clamp(8px,2vw,22px);font:inherit;min-height:44px;min-width:42px';
      b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();this.key(['ArrowLeft','Enter','ArrowRight','Escape'][i])};
    });
    document.body.append(this.hud);this.reset();
  }
  reset(){this.frame=1;this.rolls=[];this.turn=[];this.rack();this.ready()}
  ready(){
    this.phase='aim';this.aim=0;this.time=0;this.ball.visible=true;this.impact=false;
    this.ball.position.set(0,.11,-.47);this.display();
  }
  score(){
    let i=0,sum=0;
    for(let f=0;f<10&&i<this.rolls.length;f++){
      const [a,b=0,c=0]=this.rolls.slice(i);
      sum+=a+b+(a+b>=10?c:0);i+=a===10?1:2;
    }
    return sum;
  }
  display(){
    const guide=this.ball.bowlingGuide;
    guide.visible=this.phase==='aim'||this.phase==='power';
    if(guide.visible)for(const m of guide.children){
      const f=-m.position.z/18;m.position.x=this.aim*.052*f+.105*f**3;
    }
    this.hud.firstChild.textContent='NICO’S BOWLING   ·   Frame '+this.frame+'/10   ·   '+this.score()+' Punkte';
    this.hud.querySelector('strong').textContent=this.phase==='aim'?'←  Ziel  '+(this.aim>0?'+':'')+this.aim+'  →':this.phase==='power'?'Kraft   '+Math.round(this.power*100)+' %':this.phase==='over'?'Endstand  ·  '+this.score()+' Punkte':this.message||'';
    this.buttons[1].textContent=({aim:'A · Kraft',power:'A · Werfen',over:'Neue Runde'})[this.phase]||'…';
  }
  key(k){
    if(['PadB','Escape','KeyQ'].includes(k)){
      const g=this.game;this.hud.remove();this.rack();g.bowling=null;this.game=null;g.input.holdA();
      if(g.mode==='playing'&&!g.opts.test)g.lockPointer();
      return;
    }
    if(this.phase==='aim'){
      if(['ArrowLeft','KeyA','PadLeft','PadDpadLeft'].includes(k))this.aim=Math.max(-13,this.aim-1);
      if(['ArrowRight','KeyD','PadRight','PadDpadRight'].includes(k))this.aim=Math.min(13,this.aim+1);
      this.display();
    }
    if(!['PadY','PadA','Enter','Space','KeyE'].includes(k))return;
    if(this.phase==='over')return this.reset();
    if(this.phase==='aim'){this.phase='power';this.time=0;this.power=.35}
    else if(this.phase==='power'){
      this.phase='roll';this.time=0;this.message='';this.distance=.47;this.speed=5+6*this.power;
      this.game.sound.play('land');
    }
    this.display();
  }
  finish(){
    let down=0;
    for(const p of this.pins)if(p.hit&&!p.out){down++;p.out=true;p.mesh.visible=false}
    const cleared=this.pins.every(p=>p.out);
    this.rolls.push(down);this.turn.push(down);
    this.message=down===10&&(this.turn.length===1||this.turn[this.turn.length-2]===10||this.turn.length===3)?'STRIKE!':cleared?'SPARE!':down+' Pins';
    if(cleared)this.game.sound.play('coin');
    const tenth=this.frame===10;
    const complete=tenth?(this.turn.length===3||(this.turn.length===2&&this.turn[0]+this.turn[1]<10)):(cleared||this.turn.length===2);
    this.last=tenth&&complete;this.resetPins=complete||cleared;this.nextFrame=complete&&!tenth;
    this.phase='result';this.time=0;this.display();
  }
  step(dt){
    this.time+=dt;
    if(this.phase==='power'){
      this.power=.35+.65*Math.abs(Math.sin(this.time*2.3));this.display();
    }else if(this.phase==='roll'){
      this.distance+=dt*this.speed;
      const d=this.distance,x=this.aim*.052*d/18+.105*Math.min(1,d/18)**3;
      this.ball.position.set(x,Math.abs(x)>.56?.034:.109,-d);
      this.ball.rotation.x=-d/.108;this.ball.visible=d<19.52;
      if(d>17.77){
        for(const p of this.pins){
          if(p.out)continue;
          if(!p.hit){
            const direct=Math.abs(x)<=.56&&Math.hypot(x-p.x,d-p.d)<.174;
            const source=this.pins.find(q=>q.hit&&!q.out&&q.age>.025&&q.age<.052+.083*this.power&&Math.hypot(q.mesh.position.x-p.x,q.mesh.position.z+p.d)<.191);
            if(!direct&&!source)continue;
            p.hit=true;p.age=0;
            const dx=p.x-(direct?x:source.mesh.position.x);
            p.vx=Math.max(-1.85,Math.min(1.85,dx*11));p.vz=(direct?4.1:3.2)*this.power;
            if(direct&&!this.impact){this.game.sound.play('poolCue');this.impact=true}
          }
          p.age+=dt;
          const t=p.age,h=Math.min(1,t*5.2);
          p.mesh.position.set(p.x+p.vx*t,.064*h+.085*Math.sin(h*Math.PI),-p.d-p.vz*t);
          p.mesh.rotation.set(-1.57*h,0,-p.vx*h*.57);
          p.mesh.visible=p.mesh.position.z>-19.55&&Math.abs(p.mesh.position.x)<.91;
        }
      }
      if(d>19.6+this.speed*.58)this.finish();
    }else if(this.phase==='result'&&this.time>1.3){
      if(this.last){this.phase='over';this.display();return}
      if(this.nextFrame){this.frame++;this.turn=[]}
      if(this.resetPins)this.rack();
      this.ready();
    }
  }
  render(renderer,scene,view){
    const rolling=this.phase==='roll'||this.phase==='result';
    const d=rolling?Math.min(16.85,this.distance):0;
    const x=rolling?this.ball.position.x*.5:0,c=this.cam;
    c.aspect=view.aspect;c.fov=c.aspect<.9?68:48;c.updateProjectionMatrix();
    c.position.set(x,rolling?.51:.79,-d+(rolling?1.12:1.36));
    this.target.set(rolling?0:this.aim*.052,.075,-d-(rolling?1.15:2.52));
    this.root.localToWorld(c.position);this.root.localToWorld(this.target);
    c.lookAt(this.target);
    const avatar=this.game.avatar?.root;
    const visible=avatar?.visible;
    if(avatar)avatar.visible=false;
    try{renderer.render(scene,c)}finally{if(avatar)avatar.visible=visible}
  }
}

export function improveBowling(src){
  function edit(a,b){
    if(!src.includes(a)||src.indexOf(a)!==src.lastIndexOf(a))throw Error('Bowling anchor changed: '+a);
    src=src.replace(a,()=>b);
  }
  edit('!this.tourMenu?.active&&!this.input.locked&&this.mode==="playing"', '!this.bowling&&!this.tourMenu?.active&&!this.input.locked&&this.mode==="playing"');
  const fn='function qq(a,t,e,s,i,n,o,r,l){';
  edit(fn,bowlingRoom+'\n'+BowlingSession+'\n'+fn);
  edit('w([1638,332],[1638,792])','w([1638,332],[1638,425]),w([1638,495],[1638,792])');
  const end='const At=new U(Ve(u.lit,!1),o);At.receiveShadow=!0,k.add(At,new U(Ve(u.glow,!1),r)),k.position.copy(h);';
  edit(end,'const bowlingLane=bowlingRoom(K7,g,k,E,di);'+end);
  edit('at("liftDown",[1084,55+p(1)])','at("bowling",[1718,460],bowlingLane),at("liftDown",[1084,55+p(1)])');
  edit('t.kind==="liftDown"?this.takeLift(!1)','t.kind==="bowling"?t.sub.start(this):t.kind==="liftDown"?this.takeLift(!1)');
  edit('t.kind==="liftDown"?this.ui.setPrompt','t.kind==="bowling"?this.ui.setPrompt(g,["Y","Bowling spielen"]):t.kind==="liftDown"?this.ui.setPrompt');
  edit('if(this.pinballOpen)return this.pinballKey(t);','if(this.bowling)return this.bowling.key(t);if(this.pinballOpen)return this.pinballKey(t);');
  edit('get busy(){return this.sunflowerTicks','get busy(){return !!this.bowling||this.sunflowerTicks');
  edit('stepBar(){const t=Ae.fixedDt;','stepBar(){const t=Ae.fixedDt;if(this.bowling){this.bowling.step(t);return true}');
  edit('this.hitFx.before(),this.pongView.visible?', 'this.hitFx.before(),this.bowling?this.bowling.render(this.renderer,this.scene,this.cam.camera):this.pongView.visible?');
  return src;
}

import {createGuest} from './walachi-mfb.js?v=1';
import {paddock} from './walachi-park.js?v=2';
import {makeWalachiSign,lettering} from './walachi-sign.js';
import {createVendor} from './walachi-thorsten.js';
import {makeGrillMeat,makeWalachiFood} from './walachi-food.js';
import {duration,startMeal} from './walachi-meal.js';
import {crateBeer} from './boentert.js?v=2';

const dishes=[
  ['Portion',9.90],['In der Semmel',10.90],['Mit Krautsalat',12.90]
];
const euro=n=>n.toFixed(2).replace('.',',')+' €';
const depth=1.135;
const tau=Math.PI*2;
const half=Math.PI/2;

// Measure from no. 74 along the street, then back to the grass/paving seam.
export function location(building,project){
  const [a,b]=project(building.x,building.z),yaw=Math.atan2(-.929,-.37);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return {x:a+c*19.65-s*12.56,z:b-s*19.65-c*12.56,yaw};
}

export function install(T,game,building,project,fetchModel,merge,fetchStag,fetchDeer,fetchGuest){
  const {x,z,yaw}=location(building,project),s=Math.sin(yaw),c=Math.cos(yaw);
  const y=game.groundAt(x+s*.62,z+c*.62);
  const root=new T.Group();
  root.position.set(x,y,z);root.rotation.y=yaw;root.name='Walachi Hirschhoden · Hof bei Türkenstraße 74';
  game.scene.add(root);
  // One flush counter collider keeps all of the original walking lane open.
  const back=-depth-.03,front=.105;
  game.physics.addBox(x+s*(back+front)/2,y+1.35,z+c*(back+front)/2,2.685,1.35,(front-back)/2,yaw);

  const park=paddock(T,root,game,merge,fetchDeer);
  let selection=1,seller,loading,updateStall,retry=0,clock=0,wait=0;
  // The left end of the counter, outside the queue and in front of the fence.
  const seat=new T.Vector3(-2.51,0,1.04);
  const at=root.localToWorld(seat.clone());
  game.physics.addBox(at.x,y+.84,at.z,.22,.84,.21,yaw);
  let guest,guestLoad,guestRetry=0,lastPose=-1;
  function loadGuest(){
    if(!guestLoad&&clock>=guestRetry){
      guestLoad=fetchGuest().then(({scene})=>{
        guest=createGuest(T,scene,food(1));
        guest.root.position.copy(seat);guest.root.rotation.y=.63;
        root.add(guest.root);
        return guest;
      }).catch(e=>{
        console.warn('Walachi · MFB',e);guestLoad=null;guestRetry=clock+10;
      });
    }
    return guestLoad;
  }
  let stag,stagRetry=0;
  const food=i=>makeWalachiFood(T,i);
  function prepare(){
    if(!updateStall)updateStall=buildStall(T,root,merge);
    if(!stag&&clock>=stagRetry){
      stag=fetchStag().then(({scene})=>{
        scene.name='Walachi · Hirschkopf';
        scene.scale.setScalar(.94);
        scene.position.set(-2.03,2.411,.283);
        scene.rotation.y=.03;
        scene.traverse(m=>{
          if(!m.isMesh)return;
          m.castShadow=true;
          m.material.emissiveMap=m.material.map;
          m.material.emissive.setScalar(.58);
        });
        root.add(scene);
        return scene;
      }).catch(e=>{
        console.warn('Walachi · Hirschkopf',e);stag=null;stagRetry=clock+10;
      });
    }
  }
  function load(){
    prepare();
    if(!loading&&clock>=retry){
      loading=fetchModel().then(data=>{
        seller=createVendor(T,{scene:data.scene,animations:data.clips||data.animations},food);
        seller.root.position.set(-.65,.008,-.57);
        root.add(seller.root);
        return seller;
      }).catch(e=>{
        console.warn('Walachi · Thorsten',e);loading=null;retry=clock+5;
      });
    }
    return loading;
  }
  function update(dt){
    clock+=dt;wait=Math.max(0,wait-dt);
    const p=game.player.pos,dx=p.x-x,dz=p.z-z,d=dx*dx+dz*dz;
    root.visible=game.inside<0&&d<105*105;
    if(!root.visible)return;
    prepare();
    park.update(dt,d);
    if(d<58*58&&!guestLoad)loadGuest();
    if(guest){
      guest.root.visible=d<58*58;
      if(guest.root.visible&&clock-lastPose>=(d<14*14?0:d<30*30?1/24:1/10)){
        guest.update(clock);lastPose=clock;
      }
    }
    if(d<48*48&&!seller&&!loading)load();
    if(d<42*42){
      updateStall(clock,d);
      seller?.update(dt,clock,d<25?c*dx-s*dz+.65:0);
    }
  }
  function near(){
    const a=game.avatar,p=game.player;
    if(game.mode!=='playing'||game.inside>=0||game.busy||game.spot||p.flying||p.skating||
      game.sitAt||game.ride.car>=0||game.cars?.driving>=0||game.ponyRide||game.isPony||
      game.duel.fighter.busy||Math.abs(p.feetY-y)>.62||a.gone)return false;
    const dx=p.pos.x-x,dz=p.pos.z-z,f=s*dx+c*dz;
    return f>.12&&f<1.78&&Math.abs(c*dx-s*dz)<2.33;
  }
  function prompt(){
    if(wait>0)return game.ui.setPrompt('walachi-served',[]);
    const [label,price]=dishes[selection];
    game.ui.setPrompt('walachi-'+selection,['E / Y',label+' · '+euro(price),'Q / X','Wechseln']);
  }
  function next(){
    if(wait>0)return;
    selection=(selection+1)%dishes.length;
    prompt();
  }
  function buy(){
    const av=game.avatar;
    if(!near()||wait>0||game.drinkLock>0||av.drinking||av.callTime>=0||game.smokes.smoking||
        game.jointT>0||!game.player.grounded||av.sitting)return false;
    const rig=av.rigs.get(av.current);
    if(!seller||!rig?.hand||!rig.model.getObjectByName('LeftHand')){
      load();game.ui.toast('Einen Moment, bitte …');return false;
    }
    const [dish,price]=dishes[selection];
    if(!game.wallet.pay(price)){
      game.ui.toast('Zu wenig Geld · '+dish+' kostet '+euro(price));return false;
    }
    wait=duration;
    const p=game.player;
    p.facing=Math.atan2(x-.65*c-.57*s-p.pos.x,z+.65*s-.57*c-p.pos.z);
    seller.serve(selection);
    startMeal(T,game,selection);
    game.ui.toast('Thorsten · '+dish+' für '+euro(price)+' · An Guadn!');
    return true;
  }
  return {root,park,loadGuest,update,load,near,prompt,next,buy,get guest(){return guest},get seller(){return seller},get stag(){return stag}};
}

function paint(w,h,draw){
  const image=document.createElement('canvas');image.width=w;image.height=h;
  const c=image.getContext('2d');draw(c,w,h);return image;
}

function chalk(c,w,h){
  c.fillStyle='#19201f';c.fillRect(0,0,w,h);
  const ivory='#ffefcf';
  c.strokeStyle='#e3c88d';c.lineWidth=3;c.strokeRect(16,16,w-32,h-32);
  lettering(c,'Gegrillte',127,52,346,90,ivory);
  lettering(c,'Hirschhoden',48,148,504,97,ivory);
  c.beginPath();c.moveTo(46,275);c.quadraticCurveTo(224,255,552,266);c.stroke();
  c.fillStyle=ivory;
  for(const [i,[name,cost]] of dishes.entries()){
    const y=365+94*i;
    c.font='bold 46px Georgia, serif';c.textAlign='left';c.fillText(name,42,y,297);
    c.textAlign='right';c.fillText(euro(cost),554,y,183);
  }
  const line=pts=>{c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.stroke()};
  c.strokeStyle='#ffedcd';c.lineWidth=5;
  line([[43,716],[113,657],[140,664],[223,599],[294,660],[323,646],[402,714]]);
  line([[172,640],[199,635],[210,647],[227,623],[239,632],[252,625]]);
  line([[218,665],[162,711],[330,710]]);line([[103,682],[145,701]]);
  // The white stag on the chalkboard below the price list.
  c.save();c.translate(462,678);c.scale(1.02,1.02);
  c.beginPath();c.ellipse(0,0,45,17,.03,0,tau);c.fill();
  c.lineWidth=15;line([[28,2],[46,-36],[62,-32]]);
  c.lineWidth=5;
  for(const j of [-1,1]){
    line([[46,-35],[46+j*17,-51],[46+j*23,-80]]);
    line([[46+j*17,-53],[46+j*7,-66]]);
    line([[46+j*19,-63],[46+j*31,-72]]);
    for(const k of [-1,1])line([[j*27,6],[j*29+k*5,25],[j*32+k*10,53]]);
  }
  c.restore();
}

function buildStall(T,root,merge){
  let seed=4445;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const wood=paint(1024,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [i,color] of ['#996031','#c3854d','#af7041','#92552c','#b97840','#7d421d'].entries())g.addColorStop(i/5,color);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<890;i++){
      const v=rand()*h,x=rand()*1024-260,len=70+rand()*520;
      c.beginPath();c.moveTo(x,v);c.bezierCurveTo(x+len*.28,v+rand()*15-7,x+len*.62,v-rand()*12+6,x+len,v+3);
      c.lineWidth=.25+rand()*2.6;c.strokeStyle=i%4?'#46190245':'#ffe6ae54';c.stroke();
    }
    for(let i=0;i<5;i++){
      const x=rand()*w,y=rand()*h;
      for(let j=1;j<=7;j++){
        c.beginPath();c.ellipse(x,y,j*6.5,j*1.52,0,0,tau);c.strokeStyle='#4b230b85';c.stroke();
      }
    }
    c.fillStyle='#ffdd9077';c.fillRect(0,0,w,4);c.fillStyle='#351a12ac';c.fillRect(0,h-8,w,8);
  });
  const check=paint(256,256,(c,w,h)=>{
    c.fillStyle='#f8f2de';c.fillRect(0,0,w,h);
    c.fillStyle='#1666b5';c.transform(1,0,-.28,1,0,0);
    for(let y=-1;y<4;y++)for(let x=-2;x<8;x++){
      const u=x*64,v=y*128;c.beginPath();c.moveTo(u,v);c.lineTo(u+32,v+64);c.lineTo(u,v+128);c.lineTo(u-32,v+64);c.fill();
    }
    c.setTransform(1,0,0,1,0,0);
    const g=c.createLinearGradient(0,0,w,0);
    for(const [i,a] of [.14,0,.26,.04,.12].entries())g.addColorStop(i/4,'rgba(22,16,24,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const gleam=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    for(const [t,col] of [[0,'#ffffffff'],[.11,'#ffffffca'],[.41,'#ffffff46'],[1,'#ffffff00']])g.addColorStop(t,col);
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const tex=canvas=>{
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
  };
  const maps={wood:tex(wood),flags:tex(check),sign:tex(makeWalachiSign()),glow:tex(gleam),menu:tex(paint(600,770,chalk))};
  const buckets=new Map();
  const materials={
    oak:new T.MeshStandardMaterial({map:maps.wood,roughness:.89,vertexColors:true}),
    matte:new T.MeshStandardMaterial({roughness:.78,vertexColors:true}),
    metal:new T.MeshStandardMaterial({roughness:.38,metalness:.45,vertexColors:true}),
    pennant:new T.MeshBasicMaterial({map:maps.flags,side:T.DoubleSide,vertexColors:true}),
    lit:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
    shine:new T.MeshBasicMaterial({map:maps.glow,transparent:true,opacity:.72,
      depthWrite:false,vertexColors:true,toneMapped:false,blending:T.AdditiveBlending})
  };
  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,10,7),plane=new T.PlaneGeometry();
  const mx=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),k=new T.Vector3(),rot=new T.Euler(),tint=new T.Color();
  // Batch repeated slats, ironwork, flags and foliage into single draws.
  function put(g,kind,x,y,z,w,h,d,col,rz=0,rx=0,ry=0){
    const piece=g.clone();
    mx.compose(v.set(x,y,z),q.setFromEuler(rot.set(rx,ry,rz,'YXZ')),k.set(w,h,d));
    piece.applyMatrix4(mx);
    const colors=new Float32Array(piece.attributes.position.count*3);tint.set(col);
    for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i);
    piece.setAttribute('color',new T.BufferAttribute(colors,3));
    if(!buckets.has(kind))buckets.set(kind,[]);
    buckets.get(kind).push(piece);
  }
  const box=(x,y,z,w,h,d,col,kind='matte',a=0,rx=0,ry=0)=>put(cube,kind,x,y,z,w,h,d,col,a,rx,ry);
  const ball=(x,y,z,w,h,d,col,kind='matte',a=0)=>put(sphere,kind,x,y,z,w,h,d,col,a);
  const board=(x,y,z,w,h,d,col='#fff1db',angle=0)=>box(x,y,z,w,h,d,col,'oak',angle);
  const glow=(x,y,z,size,color='#ff9037')=>put(plane,'shine',x,y,z,size,size,1,color);
  const tin=new T.CylinderGeometry(1,1,1,24);
  const cylinder=(x,y,z,r,h,col,kind='metal',angle=0)=>put(tin,kind,x,y,z,r,h,r,col,angle);
  const dark='#2a1710',iron='#302528',brass='#cf9047',ebony='#492512',cream='#fff0ca';
  const picture=(name,map,x,y,z,w,h)=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,alphaTest:.32,toneMapped:false}));
    mesh.name=name;mesh.position.set(x,y,z);root.add(mesh);return mesh;
  };
  // Behind the counter.
  box(0,1.49,-1.13,5.42,3,.18,dark);
  for(let i=0;i<27;i++)board((i-13)*.198,1.4,-1.00,2.80,.194,.075,i%2?'#d3a580':'#a9866d',half);
  board(0,1.04,-.938,5.25,.148,.135,'#e1ba91');
  for(const side of [-1,1]){
    for(let j=0;j<13;j++)
      box(side*2.6,.107+j*.212,-.55,1.13,.207,.13,j%2?'#ddba8c':'#f0c39b','oak',0,0,half);
    board(side*2.542,1.402,-.041,2.8,.22,.22,'#ecc291',half);
    board(side*2.565,1.380,-.81,2.76,.18,.16,'#faca95',half);
    board(side*2.253,2.245,-.068,.92,.16,.135,'#ffdea7',side*.77);
    for(const h of [.16,.874,2.395]){
      box(side*2.54,h,-.025,.232,.082,.241,iron,'metal');
      for(const dx of [-.066,.066])ball(side*2.54+dx,h,.1,.027,.027,.018,brass,'metal');
    }
  }
  // Sawn gable with double rake boards, eaves, overlapping shake courses.
  for(let j=0;j<10;j++)board(0,2.693+j*.128,-.18,5.48-j*.54,.131,.1,j%2?'#dfb183':'#bf885a');
  const pitch=.432;
  for(const side of [-1,1]){
    box(1.445*side,3.319,-.409,3.25,.17,1.692,'#854521','oak',-side*pitch);
    for(let j=0;j<10;j++){
      const x=side*(.10+j*.307),y=4.109-Math.abs(x)*Math.tan(pitch);
      box(x,y,-.398,.39,.075,1.704,j%2?'#783a24':'#54281b','oak',-side*.34);
    }
    board(1.432*side,3.333,.447,3.32,.205,.157,'#fbc893',-side*pitch);
    board(1.432*side,3.248,.536,3.33,.047,.051,'#ffdda6',-side*pitch);
    for(let j=0;j<7;j++){
      const x=.184+j*.425;
      ball(x*side,3.857-x*.46,.544,.041,.041,.024,brass,'metal');
    }
  }
  board(0,4.047,-.37,.174,.179,1.93,'#fff0c8');
  board(0,2.631,-.017,5.57,.196,.358,'#d7ad87');
  // The sign sits under the ridge, above Thorsten's feather.
  picture('Walachi Hirschhoden',maps.sign,0,2.912,.377,3.75,1.25);
  for(const side of [-1,1])cylinder(side*1.27,3.32,.282,.015,.458,brass);
  // Hand-lettered price board and frame.
  const menuX=1.452;
  board(menuX,1.742,-.455,1.166,1.466,.095);
  picture('Tageskarte',maps.menu,menuX,1.742,-.392,1.082,1.388);
  for(const side of [-1,1]){
    board(menuX+side*.557,1.742,-.38,1.47,.05,.058,'#ffdda6',half);
    board(menuX,1.742+side*.709,-.377,1.15,.048,.065,'#ffd7a0');
    for(const j of [-1,1])ball(menuX+side*.551,1.742+j*.703,-.337,.026,.026,.015,brass);
  }

  // The same photo-labelled Böntertbräu as the handheld bottle, batched
  // across all six shelves, with a sealed crown on every bottle.
  const rows=new T.Group(),bottles=[];
  rows.name='Böntertbräu München';
  for(const [x,w] of [[-1.785,1.26],[.166,.93]]){
    const count=Math.floor(w/.165);
    for(let i=0;i<3;i++){
      const y=1.114+i*.395;
      board(x,y,-.854,w,.055,.235,'#b67c55');
      for(let j=0;j<count;j++){
        const a=x+(j-(count-1)/2)*.164;
        bottles.push([a,y+.028,-.822,1.235,(rand()-.5)*.24]);
        cylinder(a,y+.348,-.822,.019,.012,brass);
      }
    }
  }
  crateBeer(T,new URL('./boentert.webp',import.meta.url).href,rows,bottles,true);
  root.add(rows);
  // Counter front with diagonal braces and forged upholstery pins.
  box(0,.448,-.131,5.23,.9,.366,ebony);
  for(let i=0;i<26;i++){
    board((i-12.5)*.198,.455,.049,.89,.193,.038,i%2?'#d29868':'#edc290',half);
  }
  for(const side of [-1,1]){
    board(side*1.214,.47,.074,2.52,.118,.053,'#c18657',side*.29);
    for(const j of [.11,2.276])ball(j*side,j>1?.79:.16,.107,.04,.04,.024,iron,'metal');
  }
  board(0,.069,.073,5.32,.132,.066,'#8e5c41');
  board(0,.949,-.12,5.424,.093,.494,'#ffdea7');
  board(0,.885,.10,5.41,.054,.064,'#9b532c');
  for(let i=0;i<3;i++)board(0,.995,-.275+i*.16,5.4,.015,.157,i===1?'#eec8a8':'#ffedde');
  // Coal grate, metal lip, individual browned portions and steam.
  const grill=-.68;
  box(grill,1.015,-.11,1.13,.027,.421,'#1e1210','metal');
  for(let i=0;i<40;i++){
    ball(grill+rand()*1.04-.52,1.035,-.245+rand()*.25,.066,.013,.06,i%3?'#902711':'#e5631f','lit');
  }
  for(let j=0;j<39;j++)box(grill-.531+j*.028,1.052,-.11,.013,.019,.41,'#382b2a','metal');
  for(const j of [-1,1]){
    box(grill,1.037,-.11+j*.207,1.134,.072,.018,'#96897c','metal');
    box(grill+j*.557,1.037,-.11,.022,.072,.426,'#afa093','metal');
  }
  const coals=[];
  for(let row=0;row<2;row++)for(let i=0;i<6;i++){
    const food=makeGrillMeat(T);
    food.scale.setScalar(1.34);food.position.set(grill+(i-2.5)*.153+(row-.5)*.048,1.11,-.19+.159*row);
    food.rotation.y=(rand()-.5)*1.25;food.updateMatrixWorld(true);
    food.traverse(m=>{if(m.isMesh)coals.push({geo:m.geometry.clone().applyMatrix4(m.matrixWorld),mat:m.material})});
  }
  const grillMesh=new T.Mesh(merge(coals.map(e=>e.geo),false),coals[0].mat);
  grillMesh.name='Grill';root.add(grillMesh);coals.forEach(e=>e.geo.dispose());
  // Wrapped sample and a basket of bread rolls on the service ledge.
  const sample=makeWalachiFood(T,1);
  sample.position.set(.416,1.12,-.104);sample.rotation.y=-.30;sample.scale.setScalar(1.22);root.add(sample);
  for(let i=0;i<6;i++){
    cylinder(2.012,1.019+i*.019,-.132,.139+i*.011,.019,i%2?'#c08848':'#87511e','matte');
  }
  for(let i=0;i<6;i++){
    const t=i*tau/5,x=2.012+(i===5?0:Math.cos(t)*.12),z=-.132+(i===5?0:Math.sin(t)*.106),y=i===5?1.208:1.133;
    ball(x,y,z,.17,.138,.144,i%2?'#ec9e48':'#cd7225');
    for(let j=-1;j<2;j++)box(x+j*.036,y+.057,z,.008,.007,.08,cream,'matte',0,0,.37);
  }
  // White glazed Bavarian stoneware stein with a blue diamond band.
  const mug=-1.613;
  cylinder(mug,1.153,-.068,.107,.301,cream,'matte');
  cylinder(mug,1.154,-.068,.109,.195,'#ffffff','pennant');
  for(let j of [1.035,1.264,1.299])cylinder(mug,j,-.068,.114,.028,cream,'matte');
  put(new T.TorusGeometry(.079,.016,8,20),'matte',mug-.136,1.15,-.068,.9,1.25,1,cream);
  cylinder(mug,1.309,-.068,.096,.008,'#663316','matte');
  // Oak mounting plate on the left diagonal brace.
  board(-2.05,2.26,.072,.63,.174,.165,'#bd8453',half);
  put(tin,'metal',-2.05,2.14,.180,.233,.158,.268,brass,0,half);
  put(tin,'oak',-2.05,2.14,.261,.219,.075,.252,'#60371c',0,half);
  const flag=new T.PlaneGeometry(1,1,4,4);
  const position=flag.attributes.position;
  for(let i=0;i<position.count;i++){
    const v=position.getY(i)+.5;
    position.setXYZ(i,position.getX(i)*(.001+.999*v),v-1,.051*Math.sin(position.getX(i)*8+v*2));
  }
  for(const f of [-1,1]){
    const pitchLine=x=>4.02-.459*x;
    // Evergreen boughs and warm carnival bulbs.
    for(let i=0;i<49;i++){
      const r=.076+i*.057;
      ball(f*r,pitchLine(r)-.222-rand()*.057,.321+rand()*.078,.201,.102+rand()*.093,.118,
        ['#285238','#456328','#173723','#374d1c','#6a782e'][i%5],'matte',-f*(.31+rand()*.54));
    }
    for(let i=0;i<10;i++){
      const x=.168+i*.296,y=pitchLine(x)-.163;
      ball(f*x,y,.557,.064,.073,.064,'#fff3b7','lit');
      glow(f*x,y,.608,.301);
    }
    for(let i=0;i<4;i++){
      const x=1.676+i*.345;
      const length=f<0&&i<3?(i===2?.18:.26):.462;
      put(flag,'pennant',x*f,pitchLine(x)-.088,.593,.331,length,.68,'#ffffff',-.061*f,0,-.106*f);
    }
    for(let i=0;i<3;i++){
      const x=.29+i*.42;
      put(flag,'pennant',x*f,pitchLine(x)-.24,.311,.322,.337,.35,'#f2e7db',-.09*f);
    }
    // Side lamps with a glowing core and brass cage.
    const x=f*2.519;
    box(x,2.118,.114,.123,.241,.077,iron,'metal');
    cylinder(x,2.108,.239,.064,.184,'#ffe596','lit');
    for(const h of [2.002,2.215])cylinder(x,h,.239,.092,.032,brass);
    for(let i=0;i<4;i++)cylinder(x+.07*Math.cos(i*half),2.106,.239+.07*Math.sin(i*half),.006,.242,iron);
    glow(x,2.116,.319,.72);glow(x,2.126,.33,.32,'#ffe6ad');
  }
  for(const [kind,list] of buckets){
    const geometry=merge(list,false);
    const mesh=new T.Mesh(geometry,materials[kind]);
    mesh.name='Walachi · '+kind;
    mesh.receiveShadow=['matte','oak','metal'].includes(kind);
    mesh.castShadow=kind==='oak'||kind==='matte';
    root.add(mesh);list.forEach(g=>g.dispose());
  }
  const fill=new T.PointLight(0xffe6be,5.4,3.45,2);
  fill.position.set(-.348,2.303,.412);
  root.add(fill);
  const vapour=new T.Group();
  const sprite=new T.SpriteMaterial({map:maps.glow,color:0xfff3d9,transparent:true,opacity:.1,depthWrite:false});
  for(let i=0;i<12;i++){
    const fog=new T.Sprite(sprite.clone());
    fog.userData.x=grill+(rand()-.5)*.91;vapour.add(fog);
  }
  root.add(vapour);
  return (time,dist)=>{
    vapour.visible=dist<300;
    if(vapour.visible)for(const [i,p] of vapour.children.entries()){
      const f=(time*(.54+i*.023)+i*.376)%1;
      p.position.set(p.userData.x+f*.096*Math.sin(4*f+i+time),1.126+.521*f,-.13+.045*Math.cos(time+i));
      p.scale.set(.092+.122*f,.148+.32*f,1);
      p.material.opacity=.161*Math.sin(Math.PI*f);
    }
  };
}


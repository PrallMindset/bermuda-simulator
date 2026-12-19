// Bartu • Türkenstraße 53. Local +Z points toward the sidewalk, +X along the street.
const PI=Math.PI, H=PI/2, door=-1.2;
const names=['Schokolade','Stracciatella','Fior di Latte','Erdbeere','Grüner Tee','Haselnuss','Himbeere','Joghurt Kirsch','Walnuss','Pink Grapefruit','Caramel au beurre salé','Birne','Kaffee','Erdbeer Sahne','Brombeer','Zitrone','Vanille','Maracuja','Mango','New York Cheesecake','Kokos','Schwarzer Sesam','Pistazie','Schokolade'];
const hues='743b26 ebe2c4 f7edd2 e32e45 81ab23 a9572b ba1546 92283a 976739 ee5952 c98a41 d9b232 653820 e46271 492850 eacf10 ffcd46 ff971e f45812 e2bb87 98cde2 2b2431 9ca62a 583221'.split(' ').map(x=>'#'+x);
const dark='#26262b', iron='#49494b', white='#fffaf1', oak='#bf7643', silver='#ccd0cf';
function logo(c,x,y,w){
 c.save();c.translate(x,y);c.scale(w/500,w/500);c.fillStyle='#dd392e';c.font='bold 118px sans-serif';c.fillText('B',0,120);c.fillText('RTU',199,120,296);
 c.fill(new Path2D('M79 34 L107 34 L159 89 L159 54 L137 54 L137 34 L182 34 L182 132 Z'));
 c.fillStyle='#fa923e';c.beginPath();c.arc(117,22,32,0,2*PI);c.fill();c.restore();
}
function text(c,s,x,y,n,color=white,width=1000,font='bold'){
 c.fillStyle=color;c.font=font+' '+n+'px sans-serif';c.fillText(s,x,y,width);
}
function paints(T){
 const cn=document.createElement('canvas');cn.width=cn.height=2048;
 const ctx=cn.getContext('2d');let seed=17;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 // Every label and display shares one atlas. Reserve 2px for filtering at each edge.
 function tile(x,y,w,h,bg,draw){
  ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
  if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)}draw?.(ctx);ctx.restore();
  return [(x+2)/2048,1-(y+h-2)/2048,(w-4)/2048,(h-4)/2048];
 }
 const cards=names.map((s,i)=>tile(i%8*192,Math.floor(i/8)*240,192,240,'#fffefa',c=>{
  function ribbon(points,r,col=hues[i]){
   for(let j=0;j<points.length-2;j+=2){
    let [x,y,a,b]=points.slice(j,j+4),l=Math.ceil(Math.hypot(x-a,y-b)/3);
    for(let k=0;k<=l;k++){
     let u=x+(a-x)*k/l,v=y+(b-y)*k/l;
     let g=c.createRadialGradient(u-.35*r,v-.55*r,.01,u,v,r);
     g.addColorStop(0,col);g.addColorStop(.9,col);g.addColorStop(1,col);
     c.beginPath();c.arc(u,v,r,0,7);c.fillStyle=g;c.fill();
     let z=c.createRadialGradient(u-.4*r,v-.5*r,.01,u,v,r);
     z.addColorStop(0,'#ffffff90');z.addColorStop(.43,'#ffffff10');z.addColorStop(1,'#2f050540');c.fillStyle=z;c.fill()
    }
   }
  }
  const shapes=[[48,116,48,30,112,30,112,81,48,81,95,133,145,128],[54,41,98,36,131,64,126,112,77,133,47,105,78,62,133,46],[42,106,65,41,102,63,131,34,152,91,92,122,56,80],[98,138,54,93,43,59,61,40,101,58,125,34,151,53,142,88,98,138],[40,114,74,78,125,91,149,67,70,44,138,110],[54,68,67,54,80,74,58,76],[67,52,84,38,103,54,99,81,73,80,67,52],[76,68,99,36,123,76]];
  shapes.push([89,26,133,66,143,96,123,128,80,136,47,114,42,87,89,26],
   [33,111,70,69,133,49,146,69,104,121,62,123,33,111],
   [45,107,55,78,79,56,121,38,148,63,131,105,109,130,61,125,45,107,131,59],
   [53,39,92,98,133,50,146,80,112,118,63,135,42,94,105,78],
   [59,35,112,24,142,58,125,114,102,129,72,105,48,54,59,35],
   [41,122,73,71,112,59,138,26],
   [43,74,79,38,132,46,148,81,134,119,67,132,39,87,43,74]);
  const j=[0,1,2,3,4,5,6,7,14,14,5,8,10,3,6,9,13,1,12,10,9,5,11,0][i];
  if(i===9)for(let k=0;k<8;k++){let t=k*PI/4;ribbon([94,80,94+47*Math.sin(t),80+47*Math.cos(t)],8,'#ce343b')}
  if(i===16)ribbon([26,142,128,22],8,'#392820');
  if(i===11||i===15)ribbon([116,47,149,29],10,'#7b9435');
  if(j===7){ribbon(shapes[7],4,'#405331');ribbon([69,86,74,93],27);ribbon([128,98,123,109],31)}
  else ribbon(shapes[j],j===5?14:j===3?13:16);
  if(j===5||j===6){ribbon([119,52,136,62,122,75],19);ribbon([85,112,106,113,116,96],20)}
  if(i===1||i===21)for(let k=0;k<6;k++){let x=40+rand()*105,y=28+rand()*91;ribbon([x,y,x+12-rand()*24,y+18],4,'#33221b')}
  for(let k=0;k<3;k++){let x=k===0?36:139+rand()*20,y=k===0?47:22+k*50;ribbon([x,y,x+2,y+2],4+rand()*5)}
  let lines=[7,9,10,19,21].includes(i)?[s.split(' ').slice(0,[10,19].includes(i)?2:1).join(' '),s.split(' ').slice([10,19].includes(i)?2:1).join(' ')]:[s];
  lines.forEach((v,l)=>text(c,v,13,lines.length>1?174+21*l:192,19,dark,166));
  text(c,[3,4,6,9,11,14,15,17,18].includes(i)?'Sorbet / Vegan':'Milchspeiseeis',13,220,8,dark);logo(c,148,210,33);
 }));
 const tags=names.map((s,i)=>tile(1536+i%2*256,Math.floor(i/2)*60,256,60,'#2c2829',c=>{
  c.textAlign='center';text(c,s,128,31,24,white,230);text(c,'B I O   ·   B A R T U',128,51,10,'#eedecd')
 }));
 const mark=tile(0,720,640,240,'#fffdf4',c=>{logo(c,54,24,532);text(c,'B I O   E I S M A N U F A K T U R',63,215,27,'#c84b3e',512)});
 const brand=tile(640,720,512,180,null,c=>logo(c,5,21,502));
 const organic=tile(640,900,520,60,null,c=>text(c,'ORGANIC ICE CREAM',12,47,46,white,494));
 const num=tile(1160,720,128,144,'#214068',c=>{c.strokeStyle=white;c.lineWidth=3;c.strokeRect(7,7,114,130);text(c,'53',14,99,94,white,99)});
 const oaktex=tile(1288,720,760,240,'#b56337',c=>{
  let g=c.createLinearGradient(0,0,0,240);g.addColorStop(0,'#4e1f14ab');g.addColorStop(.55,'#ffb36662');g.addColorStop(1,'#55241642');c.fillStyle=g;c.fillRect(0,0,760,240);
  for(let i=0;i<1900;i++){c.fillStyle=i%2?'#ffcd8b19':'#53281015';c.fillRect(rand()*760,rand()*240,rand()*250,rand()*2)}
 });
 const menu=[['Espresso      2,00','Cappuccino   2,80'],['Heiße Schoki    3,50','Tee   ·   versch. Sorten'],['Täglich frische','Bio-Suppen     5,50'],['Affogato        4,50','Milkshake      4,50'],['Fruchtschorlen   3,50','Softdrinks     2,80'],['Frisch gepresster Saft','Orange  Karotte  Apfel']].map(([a,b],i)=>tile(i%3*512,960+Math.floor(i/3)*180,512,180,'#322e2b',c=>{
  for(let j=0;j<8000;j++){c.fillStyle='#ffffff12';c.fillRect(rand()*512,rand()*180,2,1)}
  for(const [j,l] of [a,b].entries()){c.save();c.translate(20,75+j*73);c.rotate(-.015);c.font='italic 52px cursive';c.fillStyle='#f7e6cc';c.fillText(l,0,0,470);c.restore()}
 }));
 const shade=tile(1536,960,256,256,null,c=>{let g=c.createRadialGradient(128,128,0,128,128,124);g.addColorStop(0,'#210f0e90');g.addColorStop(.58,'#29170c3c');g.addColorStop(1,'#25160e00');c.fillStyle=g;c.fillRect(0,0,256,256)});
 const glow=tile(1792,960,256,256,null,c=>{let g=c.createRadialGradient(128,128,0,128,128,124);g.addColorStop(0,'#fff8cd88');g.addColorStop(.58,'#ffde982f');g.addColorStop(1,'#ffdc8100');c.fillStyle=g;c.fillRect(0,0,256,256)});
 const tubs=hues.slice(0,8).map((col,i)=>tile(1536+i%4*128,1216+Math.floor(i/4)*176,128,176,white,c=>{
  c.fillStyle=col;c.fillRect(0,0,128,31);for(let j=0;j<7;j++){c.beginPath();c.arc(j*22,29+rand()*22,15,0,7);c.fill()}
  logo(c,26,78,76);text(c,names[i],10,132,15,dark,108)
 }));
 function city(c,mirror){
  let g=c.createLinearGradient(0,0,0,480);g.addColorStop(0,'#a4c4d2');g.addColorStop(.66,'#eee0ca');g.addColorStop(.67,'#b9b2a7');g.addColorStop(1,'#776f68');c.fillStyle=g;c.fillRect(0,0,1024,480);
  for(let i=0;i<4;i++){c.fillStyle=['#e3bea4','#ba7565','#e7cda2','#daaa84'][i];c.fillRect(i*260,0,260,307);for(let j=0;j<3;j++)for(let row=0;row<4;row++){let x=i*260+31+j*77,y=row*84-17;c.fillStyle='#f5ecd8';c.fillRect(x-4,y-4,44,68);c.fillStyle='#4b5155';c.fillRect(x,y,36,60);c.fillStyle='#ddcfb3';c.fillRect(x+16,y,3,60);c.fillRect(x,y+21,36,3)}}
  for(let k=0;k<4;k++){let x=68+272*k;c.fillStyle='#554438';c.fillRect(x-7,54,14,309);
   for(let j=0;j<650;j++){let a=rand()*6.28,r=Math.sqrt(rand())*151;c.fillStyle=['#44523b','#6c813d','#95a352','#424c33','#b8ba64'][j%5];c.beginPath();c.arc(x+Math.cos(a)*r,40+Math.sin(a)*r,rand()*20,0,7);c.fill()}
  }
  if(mirror){c.fillStyle='#18171edd';c.fillRect(0,0,1024,480);for(let i=0;i<8;i++){c.fillStyle='#ffe0a3';c.fillRect(i*144+20,66,9,4)}}
 }
 const street=tile(0,1320,1024,480,null,c=>city(c,false)), reflection=tile(1024,1568,1024,480,null,c=>city(c,true));
 const wafer=tile(0,1800,256,244,'#da913e',c=>{c.strokeStyle='#ffcb74';c.lineWidth=3;for(let i=-240;i<500;i+=25){c.beginPath();c.moveTo(i,0);c.lineTo(i+240,244);c.moveTo(i,0);c.lineTo(i-240,244);c.stroke()}});
 const vignette=tile(768,1800,256,244,null,c=>{
  let g=c.createLinearGradient(0,0,0,244);g.addColorStop(0,'#1d100edb');g.addColorStop(.26,'#2a170f60');g.addColorStop(1,'#36201500');c.fillStyle=g;c.fillRect(0,0,256,244);
 });
 const lamp=tile(256,1800,512,224,'#212026',c=>{text(c,'Bio-Eis',39,109,91,white,411,'italic');text(c,'A U S   M Ü N C H E N',48,176,36,'#f8c575',410)});
 const map=new T.CanvasTexture(cn);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return {map,cards,tags,mark,brand,organic,num,oaktex,menu,shade,glow,tubs,street,reflection,wafer,lamp,vignette}
}

// Bake directional shading and highlights into vertex colours. At most five draws per group.
function kit(T,a,group,inside=false){
 const lists=new Map, p=new T.Vector3(),n=p.clone(),rgb=new T.Color(),m=new T.Matrix4(),e=new T.Euler();
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),orb=new T.SphereGeometry(.5,12,8),cylinders=new Map;
 function put(g,x,y,z,w,h,d,col,ry=0,rx=0,uv=null,pass='solid',rz=0){
  if(!lists.has(pass))lists.set(pass,{v:[],c:[],uv:[],i:[]});
  const b=lists.get(pass),offset=b.v.length/3,att=g.attributes;
  m.makeRotationFromEuler(e.set(rx,ry,rz,'YXZ'));rgb.set(col);
  for(let i=0;i<att.position.count;i++){
   p.fromBufferAttribute(att.position,i);p.set(p.x*w,p.y*h,p.z*d).applyMatrix4(m);
   n.fromBufferAttribute(att.normal,i).applyMatrix4(m);
   let X=p.x+x,Y=p.y+y,Z=p.z+z;
   b.v.push(X,Y,Z);
   let lit=.69+.31*n.y+.15*n.z-.22*n.x;
   if(inside){
    lit*=.70+.23*Math.min(1,Math.max(0,Y))+.13*Math.cos(X*2.7+.3)**2;
    if(Y<.04)lit*=.74+.30*Math.min(1,Math.max(0,(Z+7.2)*.24))+.17*Math.cos(X*1.4+Z*.4);
   }
   if(pass==='metal'){
    let f=Math.atan2(n.z,n.x);
    lit=.48+.25*Math.sin(f*5)+.28*Math.sin(f*9)+.43*Math.max(0,Math.sin(3*f+1))**12+.4*n.y;
   }
   if(uv){b.uv.push(uv[0]+uv[2]*att.uv.getX(i),uv[1]+uv[3]*att.uv.getY(i));lit=1}
   b.c.push(rgb.r*lit,rgb.g*lit,rgb.b*lit)
  }
  for(const i of g.index.array)b.i.push(i+offset)
 }
 function box(x,y,z,w,h,d,col,ry=0,rx=0){put(cube,x,y,z,w,h,d,col,ry,rx)}
 function ball(x,y,z,w,h,d,col,ry=0,rx=0){put(orb,x,y,z,w,h,d,col,ry,rx)}
 function panel(x,y,z,w,h,uv,ry=0,rx=0,tint='#fff',pass='print'){put(plane,x,y,z,w,h,1,tint,ry,rx,uv,pass)}
 function glass(x,y,z,w,h,ry=0,rx=0){put(plane,x,y,z,w,h,1,'#b3e1ef',ry,rx,null,'glass')}
 function cyl(x,y,z,r,h,col,top=1,rx=0,met=false,ry=0){
  let key=top+'_'+met;if(!cylinders.has(key))cylinders.set(key,new T.CylinderGeometry(top,1,1,met?24:12));
  put(cylinders.get(key),x,y,z,r,h,r,col,ry,rx,null,met?'metal':'solid')
 }
 function shade(x,z,w,d,y=.009){panel(x,y,z,w,d,a.shade,0,-H,'#fff','soft')}
 function dessert(x,y,z,flavor){
  
  if(!flavor)shade(x,z,.43,.32,y+.003);
  cyl(x,y+.094,z,.099,.185,white,1.22);cyl(x,y+.182,z,.126,.012,white);
  // Arc of the takeaway cup, printed along its tapered rim.
  const g=new T.CylinderGeometry(.119,.112,.069,22,1,true,-.96,1.92);
  put(g,x,y+.107,z,1,1,1,white,0,0,a.brand,'print');
  for(let i=0;i<3;i++){
   let c=flavor||['#b5cb77','#cc8b59','#fff1d2'][i],X=x+[-.049,.032,.054][i],Y=y+[.247,.201,.234][i],Z=z+[-.012,.052,-.038][i];
   ball(X,Y,Z,.144,.123,.141,c);
   for(let j=0;j<(flavor?6:20);j++){
    let t=j*2.4,v=j/(flavor?6:20)-.35,k=Math.sqrt(1-v*v)*.064;
    ball(X+Math.cos(t)*k,Y+v*.061,Z+Math.sin(t)*k,.034,.027,.039,c,t,-.2)
   }
  }
  cyl(x+.049,y+.329,z-.038,.055,.009,'#ecad56',1,H);
  put(new T.CircleGeometry(.055,24),x+.049,y+.328,z-.032,1,1.57,1,white,0,0,a.wafer,'print');
  box(x-.075,y+.318,z-.039,.014,.134,.009,white,0,-.32)
 }
 function dome(x,y,z){
  const shape=[[.21,0],[.21,.196],[.204,.234],[.178,.269],[.14,.287],[.045,.301],[.01,.302]].map(([r,v])=>new T.Vector2(r,v));
  put(new T.LatheGeometry(shape,20),x,y,z,1,1,1,'#dbf5ff',0,0,null,'glass');
  cyl(x,y+.314,z,.018,.026,silver);ball(x,y+.343,z,.057,.052,.057,silver);
  for(let i of [-.114,.144])box(x+i,y+.135,z+Math.sqrt(.0441-i*i),.004,.126,.004,'#efeee7')
 }
 function finish(){
  for(const [key,b] of lists){
   if(b.uv.length && b.uv.length*3!==b.v.length*2)throw Error('Bartu UV '+key);const g=new T.BufferGeometry();
   for(const [k,v,size] of [['position',b.v,3],['color',b.c,3],['uv',b.uv,2]])if(v.length)g.setAttribute(k,new T.Float32BufferAttribute(v,size));
   g.setIndex(b.i);g.computeBoundingSphere();
   const trans=key==='glass'||key==='soft';
   const mat=new T.MeshBasicMaterial({map:b.uv.length?a.map:null,vertexColors:true,transparent:trans,opacity:key==='glass'?.13:1,depthWrite:!trans,side:T.DoubleSide,alphaTest:key==='print'?.45:0,toneMapped:false});
   const mesh=new T.Mesh(g,mat);mesh.name=group.name+'_'+key;group.add(mesh)
  }
 }
 function chair(x,z,t){
  const co=Math.cos(t),si=Math.sin(t);
  function bar(dx,y,dz,w,h,d,col=dark){box(x+dx*co+dz*si,y,z-dx*si+dz*co,w,h,d,col,t)}
  shade(x,z,.85,.82);
  for(let s of [-1,1]){
   bar(s*.216,.449,0,.023,.032,.448);bar(s*.216,.43,.207,.023,.86,.024);
   bar(s*.216,.23,-.192,.024,.46,.025);bar(0,.15,s*.2,.45,.022,.026)
  }
  for(let i=0;i<7;i++){bar(0,.46,.18-i*.062,.432,.018,.046,iron);bar(0,.62+i*.038,.211,.432,.024,.021,iron)}
  bar(0,.86,.21,.458,.027,.023);
 }
 function plant(x,y,z,size=1){
  cyl(x,y+.071*size,z,.065*size,.142*size,'#d7aa74',1.25);
  for(let j=0;j<8;j++){let t=j*2.4;ball(x+.056*size*Math.sin(t),y+size*(.177+j*.01),z+.056*size*Math.cos(t),size*.063,size*.062,size*.164,['#637b39','#596829','#91a64a'][j%3],t,-.7)}
 }
 function table(x,z,out=false,occupied=false){
  shade(x,z,1.3,1);cyl(x,.037,z,.27,.055,dark);cyl(x,.39,z,.044,.69,iron);
  box(x,.748,z,.74,.052,.68,out?iron:oak);
  panel(x,.776,z,.736,.678,a.oaktex,0,-H,out?'#878891':'#fff');
  if(occupied){
   for(const dx of [-.21,.21]){cyl(x+dx,.782,z,.072,.009,'#fff5cd');cyl(x+dx,.789,z,.049,.004,'#d9ac68')}
   plant(x,.777,z-.17,.62);chair(x-.79,z,-H);chair(x+.79,z,H);return
  }
  plant(x-.19,.775,z-.15,.86);shade(x-.17,z-.15,.34,.31,.781);if(out&&x<0)dessert(x-.079,.782,z+.148);
  cyl(x+.14,.786,z+.07,.096,.017,white);cyl(x+.14,.844,z+.07,.046,.098,white,1.37);
  cyl(x+.14,.894,z+.07,.054,.004,'#633323');
  chair(x-.64,z,-H);chair(x+.64,z,H);
 }
 function windowFrames(z,back=false){
  for(let x of [-5.47,-3.47,-1.99,-.41,1.58,5.47])box(x,1.67,z,.087,3.34,.138,iron);
  for(let y of [2.67,3.29])box(0,y,z,11,.092,.14,iron);
  for(let x of [-3.73,2.54])box(x,.104,z,x<0?3.47:5.86,.21,.13,iron);
  box(door,.088,z,1.52,.092,.12,iron);box(-.59,1.18,z+(back?-.13:.13),.04,.74,.059,silver);
  for(let y of [.89,1.47])box(-.59,y,z,.041,.046,.25,silver);
  for(let y of [1.32,1.89,2.46])box(3.505,y,z,3.72,.037,.028,'#dadcd7');
  for(let i=0;i<24;i++){
   let x=1.952+(i%8)*.445,y=2.2-Math.floor(i/8)*.57;
   panel(x,y,z+(back?-.022:.022),.38,.486,a.cards[i],back?PI:0,0,back?'#dcd5c9':'#fff')
  }
 }
 return {box,cyl,ball,panel,glass,shade,chair,plant,table,windowFrames,dome,dessert,finish}
}
function facade(T,a,group,solid=true,block=()=>{}){
 const {box,cyl,ball,panel,glass,shade,table,windowFrames,finish}=kit(T,a,group);
 const stucco='#f6e1bb',stone='#bcb19e',navy='#1c2951';
 box(0,3.67,.154,12.24,.748,.25,stucco);
 box(0,3.999,.214,12.26,.105,.36,stone);
 for(let x of [-5.805,5.805]){
  box(x,1.74,.163,.634,3.48,.325,stucco);box(x,.306,.193,.652,.612,.296,stone);
  for(let i=0;i<6;i++)box(x,.62+i*.46,.328,.63,.014,.006,'#b5a589')
 }
 if(solid){
  box(0,1.667,.079,11.06,3.336,.125,dark);
  panel(0,1.66,.15,11.03,3.32,a.reflection);
  for(const [x,w] of [[-4.46,1.91],[-2.73,1.39],[.57,1.87]]){
   box(x,1.042,.174,w,.086,.02,'#af8465');box(x,1.21,.17,w,.015,.013,white);
   for(let j=-2;j<3;j++){cyl(x+j*.219,1.159,.171,.057,.137,'#b5aead',1.15)}
   box(x,2.52,.18,w*.8,.02,.02,'#edc28e')
  }
 }
 windowFrames(.26);glass(0,1.67,.346,10.96,3.32);
 panel(-5.814,2.15,.342,.285,.32,a.num);
 panel(.586,2.147,.347,1.69,.178,a.organic);
 panel(-4.463,1.85,.347,1.455,.51,a.brand);
 panel(-2.744,1.193,.345,.57,.24,a.lamp);
 box(door,.028,.475,1.64,.055,.83,stone);
 for(let x of [-3.737,0,3.737]){
  box(x,3.445,.331,3.649,.153,.177,iron);
  box(x,3.23,.971,3.658,.059,1.544,navy,0,.319);
  box(x,2.916,1.695,3.658,.198,.046,navy);
  box(x,2.82,1.695,3.659,.015,.05,'#414f77');
  for(let s of [-1,1])box(x+s*1.63,3.076,.958,.041,.043,1.26,iron,0,-.104);
  for(let i=-3;i<4;i++)box(x+i*.473,3.258,.971,.009,.012,1.54,'#273660',0,.319)
 }
 box(-5.485,2.562,1.014,.156,.666,1.316,iron);
 for(let s of [-1,1])panel(-5.485+s*.08,2.562,1.014,1.22,.582,a.mark,s*H);
 for(let y of [2.39,2.73])box(-5.485,y,.326,.124,.048,.33,dark);
 panel(0,2.978,.352,10.99,.64,a.vignette,0,0,'#fff','soft');
 for(let x of [-3.848,1.371,4.282]){
  table(x,1.138,true);block(x,.429,1.138,1.78,.858,.7)
 }
 finish();
}
function interior(T,a,group,standalone=false,block=()=>{}){
 const {box,cyl,ball,panel,glass,shade,table,plant,windowFrames,dome,dessert,finish}=kit(T,a,group,true);
 function wall(x,y,z,w,h,d,col){box(x,y,z,w,h,d,col);block(x,y,z,w,h,d)}
 wall(0,-.123,-3.6,11.8,.24,7.56,'#99918a');
 wall(0,3.54,-3.6,11.8,.24,7.56,white);
 for(let side of [-1,1])wall(side*5.79,1.71,-3.6,.18,3.42,7.24,'#ede6dc');
 wall(0,1.71,-7.29,11.62,3.42,.18,'#eee8df');
 block(0,1.71,.12,11.6,3.42,.24);
 if(!standalone){panel(0,1.7,.32,13.2,3.9,a.street,PI);windowFrames(-.07,true);glass(0,1.68,-.16,11,3.32)}
 for(let j=0;j<8;j++)for(let i=0;i<12;i++){
  const t=1-j*.034+.022*Math.sin(i*37+j*485);
  box(-5.225+i*.95,-.011,-.45-j*.9,.942,.024,.892,new T.Color('#e3dcd1').multiplyScalar(t))
 }
 for(let x of [-5.62,5.62])box(x,.09,-3.6,.16,.18,7.2,iron);
 const colors=['#d04538','#e99529','#813d6b','#55769b','#834777','#cd483a'];
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)box(-3.76+3.76*i,3.396,-1.8-3.54*j,3.737,.06,3.51,colors[j*3+i]);
 for(let z of [-.21,-3.57,-6.99]){
  box(0,3.34,z,11.36,.063,.078,dark);
  for(let i=-5;i<=5;i++){
   cyl(i,3.295,z,.023,.099,iron);cyl(i,3.20,z,.058,.137,dark);
   cyl(i,3.126,z,.053,.013,'#fff3c9');panel(i,3.11,z,.34,.34,a.glow,0,H,'#fff','soft')
  }
 }
 for(let x of [-5.61,-1.88,1.88,5.61])box(x,3.341,-3.58,.075,.062,6.85,dark);
 for(let s of [-1,1]){
  for(let z of [-1.22,-3.6,-5.96])panel(5.683*s,2.41,z,2.49,3.46,a.glow,-s*H,0,'#ffe7c0','soft');
  panel(s*5.676,3.02,-3.6,7.2,.83,a.vignette,-s*H,0,'#fff','soft')
 }
 for(let z of [-2.27,-3.937])panel(5.512,2.22,z,1.94,2.63,a.glow,-H,0,'#d4ebff','soft');
 for(let i=0;i<6;i++)for(let j=0;j<4;j++)panel(5.498,2.26-j*.466,-2.08-i*.495,.57,.67,a.shade,-H,0,'#fff','soft');
 for(let x of [-4.6,-3.1,-1.6,0,1.6,3.2,4.8])panel(x,.012,-3.36,2.45,3.74,a.shade,0,-H,'#fff','soft');
 for(let x of [-4.8,-1.4,1.5,4.6])panel(x,3.362,-4.24,2.81,3.15,a.glow,0,H,'#ffb261','soft');
 // Seating along the storefront, with a second banquette beside the blackboards.
 for(let x of [-3.96,1.36,3.94]){
  box(x,.24,-.373,2.52,.48,.58,dark);box(x,.501,-.373,2.52,.055,.58,'#b6916e');
  table(x,-1.04,false,x<0);block(x,x<0?.658:.405,-.78,x<0?2.23:1.91,x<0?1.316:.81,1.56)
 }
 for(let x of [-4.788,-3.1]){
  table(x,-5.985);block(x,.4,-6.27,1.8,.8,1.68)
 }
 shade(-3.95,-6.78,5,1.1);wall(-3.95,.244,-6.884,3.45,.488,.54,dark);
 box(-3.95,.735,-7.108,3.45,.53,.098,'#49362e');
 box(-3.73,2.034,-7.113,3.88,2.545,.14,'#613a2a');
 const pattern=[[-1,0,1],[2,-1,3],[-1,4,-1],[5,-1,-1],[-1,-1,-1],[-1,-1,-1]];
 for(let j=0;j<6;j++)for(let i=0;i<3;i++){
  let idx=pattern[j][i],x=-5.008+i*1.28,y=3.079-j*.411;
  panel(x,y,-7.036,1.255,.393,idx<0?a.oaktex:a.menu[idx]);
  box(x,y-.209,-7.03,1.275,.023,.063,oak);
  if(idx<0)panel(x,y,-7.03,.96,.48,a.glow,0,0,'#ffb96a','soft')
 }
 // Mirrored prep area, espresso machine and refrigerator.
 panel(2.07,2.003,-7.068,6.94,2.576,a.reflection,0,0,'#d7c6bb');
 box(2.07,1.212,-7.04,6.94,.054,.083,'#fff3ca');
 box(2.07,.473,-6.765,6.94,.94,.738,dark);
 box(2.07,.968,-6.735,7,.068,.835,silver);
 for(let i=0;i<9;i++){
  let x=-.992+i*.76;
  box(x,.489,-6.38,.74,.829,.047,iron);box(x,.788,-6.326,.46,.046,.069,silver)
 }
 box(.11,1.303,-6.484,1.334,.592,.456,iron);box(.11,1.311,-6.224,1.126,.396,.076,dark);
 box(.11,1.564,-6.18,1.345,.142,.224,silver);
 for(let i=-1;i<2;i++){
  let x=.11+i*.369;cyl(x,1.421,-6.138,.064,.148,silver);box(x,1.397,-6.018,.048,.045,.244,dark);
  cyl(x,1.154,-6.135,.069,.096,white,1.26);ball(x,1.571,-6.06,.044,.044,.019,'#55ccff')
 }
 for(let i=0;i<8;i++)cyl(-.446+i*.159,1.687,-6.419,.066,.098,white,.78);
 for(let i=0;i<15;i++){
  let x=1.253+i*.197;cyl(x,1.185,-6.519,.063,.361,hues[i]);cyl(x,1.395,-6.519,.027,.119,silver);cyl(x,1.178,-6.519,.064,.144,white);panel(x,1.182,-6.452,.094,.084,a.tubs[i%8])
 }
 box(4.887,1.22,-6.61,1.33,2.432,.882,dark);
 box(4.887,1.276,-6.15,1.139,2.085,.06,'#47484c');
 for(let s of [-1,1])box(4.887+s*.581,1.276,-5.977,.036,2.096,.034,'#f1ffff');
 function tub(x,y,z,j,rot=0){
  cyl(x,y,z,.105,.295,white,1.06);cyl(x,y+.153,z,.116,.024,white);cyl(x,y+.133,z,.111,.008,'#ccc1bc');
  panel(x+Math.sin(rot)*.113,y,z+Math.cos(rot)*.113,.174,.26,a.tubs[j%8],rot)
 }
 for(let j=0;j<5;j++){
  box(4.887,.286+j*.407,-5.999,1.14,.033,.329,iron);
  for(let i=0;i<4;i++)tub(4.488+i*.264,.45+j*.407,-5.994,i+j*3)
 }
 glass(4.887,1.27,-5.84,1.159,2.094);panel(4.887,2.396,-6.145,.546,.152,a.brand);
 box(5.589,1.78,-3.27,.138,2.908,3.47,'#477695');
 for(let j=0;j<4;j++)for(let i=0;i<6;i++){
  let z=-2.039-.495*i,y=2.383-.466*j;box(5.398,y-.173,z,.266,.036,.201,dark);
  tub(5.389,y,z,i+2*j,-H)
 }
 // Pozzetti. Each well has a recessed lip, a polished lid and raised central knob.
 const x0=2.024,z0=-4.08;
 shade(x0,z0,7.6,2.54);wall(x0,.484,z0,5.35,.968,1.054,'#6b6460');
 box(x0,.11,z0+.52,5.33,.142,.063,'#383532');box(x0,.186,z0+.542,5.34,.014,.032,'#ffda88');
 box(x0,.99,z0,5.409,.069,1.099,'#d0b998');
 for(let i=0;i<12;i++){
  let x=-.414+i*.444;
  for(let j=0;j<2;j++){
   let z=z0+.174-j*.429;
   shade(x,z,.598,.596,1.026);cyl(x,1.032,z,.197,.025,dark);cyl(x,1.055,z,.196,.036,silver,.949,0,true);
   cyl(x,1.091,z,.181,.036,'#e1cba5',.54,0,true);cyl(x,1.11,z,.097,.012,iron);
   cyl(x,1.114,z,.085,.017,silver,.77,0,true);cyl(x,1.149,z,.032,.06,'#f1d8b7',1.64,0,true)
   let y=j?1.535:1.101,v=j?-3.735:-3.566;
   box(x,y,v,.33,.109,.019,dark,0,-.21);
   panel(x,y,v+.012,.323,.1,a.tags[i+12*j],0,-.21)
  }
 }
 glass(x0,1.236,-3.514,5.42,.423);glass(x0,1.45,-3.719,5.41,.414,0,-H);
 box(x0,1.452,-3.503,5.45,.022,.023,'#80a6a4');
 for(let x of [-.644,4.692]){box(x,1.254,-3.516,.02,.409,.022,silver);glass(x,1.25,z0,1.074,.44,H)}
 dessert(.4,1.463,-3.714);
 for(let i=0;i<5;i++){
  const x=.067+i*.986;
  panel(x,.011,-3.487,1.83,.947,a.glow,0,-H,'#ffc752','soft');
  panel(x,.775,-3.544,1.63,.65,a.glow,0,0,'#ffce98','soft')
 }
 panel(x0,.884,-3.538,5.325,.165,a.vignette,0,0,'#fff','soft');
 function cups(x,z,count){
  cyl(x,1.502+.012*count,z,.097,.103+.024*count,white,1.18);
  for(let j=0;j<count;j++)cyl(x,1.552+j*.024,z,.119,.009,'#e7d4be');
  panel(x,1.523,z+.115,.18,.072,a.brand)
 }
 cups(-.436,-3.804,15);cups(-.156,-3.811,8);cups(4.202,-3.81,10);cups(4.483,-3.8,19);
 for(let j=0;j<3;j++){
  let x=2.88+.261*j;box(x,1.487,-3.788,.254,.067,.24,silver);
  cyl(x,1.665,-3.79,.038,.314,'#cb803b',2.52);
  for(let l=0;l<=j+2;l++)cyl(x,1.82+l*.029,-3.79,.088,.028,'#df9d55',1.084)
 }
 // Pastries under glass, cash desk and orchid.
 shade(-1.692,-4.014,2.826,2.56);wall(-1.672,.508,-4.065,2.009,1.016,1.177,white);
 box(-1.672,1.009,-4.047,2.059,.082,1.226,iron);
 box(-1.679,.599,-3.459,1.71,.691,.024,'#564137');
 for(let y of [.304,.605,1.061]){
  if(y<1)box(-1.686,y,-3.388,1.705,.028,.27,silver);
  for(let i=0;i<3;i++){
   let x=-2.218+i*.527,z=y>1?-3.772:-3.377;
   cyl(x,y+.033,z,.211,.024,white);
   cyl(x,y+.097,z,.179,.124,['#874124','#e6a14c','#7c3431'][i]);cyl(x,y+.17,z,.18,.028,white);
   for(let j=0;j<7;j++)ball(x+Math.sin(j*.9)*.113,y+.202,z+Math.cos(j*.9)*.113,.05,.043,.05,i===1?'#e49524':'#bc2336');
   if(y>1){dome(x,1.107,z);shade(x,z,.62,.48,1.056)}
  }
 }
 glass(-1.675,.617,-3.251,1.727,.706);
 box(-2.362,1.112,-4.32,.37,.135,.32,dark);box(-2.362,1.306,-4.285,.384,.265,.074,dark,0,-.36);
 box(-2.362,1.309,-4.244,.34,.198,.015,'#487fc1',0,-.36);
 const fx=-1.24; cyl(fx,1.278,-4.272,.123,.45,'#dbaf7a',1.34);
 for(let j=0;j<4;j++){
  let x=fx+.09*j-.131;
  cyl(x,1.971,-4.27,.01,1.06+j*.116,'#617433');
  for(let k=0;k<6;k++){
   let t=2.4*k+j;ball(x+.09*Math.sin(t),1.547+k*.041,-4.27+.094*Math.cos(t),.13,.052,.418,'#57712a',t,-.7);
   ball(x+.042*Math.sin(t),2.032+k*.087+j*.051,-4.27+.053*Math.cos(t),.112,.088,.112,['#d94426','#fab833','#ff933d'][j%3])
  }
 }
 finish()
}
export function address(house,spread){
 const {x,z,nx,nz,address}=house;
 const at=spread(x,z), facing=Math.atan2(nx,nz);
 return {id:'bartu',layout:'bartu',name:'Bartu Eismanufaktur',addr:address,door:[at[0]+door*Math.cos(facing),at[1]-door*Math.sin(facing)],facing,noDoorModel:true,mirror:false,size:[11.4,7.2],theme:'cafe',extra:'',colors:{wall:white,floor:'#e3dcd1',wood:oak,accent:'#ef6033'}}
}
export function attach(T,meta,index,ground,street,rooms,addBox,spots,roomY,loadNPC,loadProp){
 const a=paints(T),angle=meta.facing;
 function root(target,y,name){
  const g=new T.Group();g.name=name;g.position.set(meta.door[0],y,meta.door[1]);g.rotation.y=angle;g.translateX(-door);target.add(g);g.updateMatrixWorld(true);return g
 }
 const front=root(street,ground,'Bartu_53'),room=root(rooms,roomY,'Bartu_Innen');
 const place=(g,x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(g.matrixWorld);
 const collider=g=>(x,y,z,w,h,d)=>{let p=place(g,x,y,z);addBox(p.x,p.y,p.z,w/2,h/2,d/2,angle)};
 facade(T,a,front,true,collider(front));interior(T,a,room,false,collider(room));
 const pose=(x,z,facing)=>{const p=place(room,x,0,z);return {x:p.x,y:p.y,z:p.z,facing:angle+facing}};
 spots.push({...pose(door,-.56,0),kind:'exit',bar:index,sub:0});
 spots.push({...pose(-2.31,-3.28,0),kind:'gelato',bar:index,sub:0});
 collider(room)(-2.22,.91,-5.015,.58,1.82,.48);
 const gelato=shop(T,room,a,loadNPC,loadProp);
 return {meta,room,gelato,inside:pose(door,-2.31,PI),outside:pose(door,1.2,0),toilets:[],board:null,bouncer:null,bartender:null,wander:null,pong:null}
}
export function tour(T,scene,loadNPC,loadProp){
 const a=paints(T);
 const front=new T.Group(),room=new T.Group(),city=new T.Group();
 scene.add(front,room,city);facade(T,a,front,false);interior(T,a,room,true);
 const {box,shade,panel,finish}=kit(T,a,city);
 for(let i=-16;i<=16;i++)for(let j=0;j<7;j++){
  box(i*.851+j%2*.424,-.067,.36+.72*j,.845,.133,.713,['#b6b2ab','#cac4bc','#c4bcb4','#bfbcb6'][Math.abs(13*i+j*7)%4]);
 }
 box(0,-.139,9,38,.22,8,'#766e66');
 panel(0,3.54,11,45,11,a.street,PI);
 box(0,7.56,-.52,30,7.21,1.44,'#f3d9b3');
 for(let s of [-1,1])box(s*9.96,2,-.53,7.7,4.2,1.41,'#d7b889');
 for(let i=-5;i<6;i++)for(let y of [5.67,8.65]){
  let x=2.84*i+.9;
  box(x,y,.23,1.57,2.24,.088,white);panel(x,y,.28,1.392,2.079,a.reflection);
  box(x,y,.292,.075,2.2,.051,white);box(x,y+.467,.294,1.49,.071,.047,white);
  box(x,y-1.11,.256,1.721,.1,.414,white)
 }
 box(0,4.092,.228,30,.145,.49,'#fff2d6');
 for(let i=-3;i<=3;i++)shade(i*1.76,.31,5.1,3.77,.004);
 finish()
 return shop(T,room,a,loadNPC,loadProp)
}

// These are local display names. All three performers use their original game rigs.
const cast=[
 {name:'Jeremy',model:'jj',x:-2.22,z:-5.015,yaw:.09},
 {name:'Nico',model:'freako',x:-4.75,z:-1.04,yaw:H,delay:0,period:9.5},
 {name:'Jona',model:'jona',x:-3.17,z:-1.04,yaw:-H,delay:4.7,period:10.4}
];
function nameTag(T,name){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=96;
 const c=canvas.getContext('2d');c.font='bold 54px sans-serif';c.textAlign='center';
 c.lineJoin='round';c.lineWidth=12;c.strokeStyle='#1d1720dc';c.strokeText(name,192,65);
 c.fillStyle='#b8ef96';c.fillText(name,192,65);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const label=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false}));
 label.scale.set(.98,.245,1);label.name=name+' · Name';return label
}

// Solve seated knees in model space once, retaining the rig's original ankle orientation.
// The upper-body drinking clip then runs independently of the planted feet.
function sit(T,model){
 const point=b=>b.getWorldPosition(new T.Vector3());
 function aim(b,child,v){
  const origin=point(b);
  const delta=new T.Quaternion().setFromUnitVectors(point(child).sub(origin).normalize(),v.normalize());
  const target=delta.multiply(b.getWorldQuaternion(new T.Quaternion()));
  b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(target))
 }
 for(const side of ['Left','Right']){
  const thigh=model.getObjectByName(side+'UpLeg'),shin=model.getObjectByName(side+'Leg'),foot=model.getObjectByName(side+'Foot');
  const ankle=foot.getWorldQuaternion(new T.Quaternion());
  const up=point(thigh),low=point(foot),L=point(shin).distanceTo(low);
  const height=.562,difference=height-low.y-.006;
  const forward=Math.sqrt(Math.max(0,L*L-difference*difference));
  aim(thigh,shin,new T.Vector3(side==='Left'?.032:-.032,0,.4));
  aim(shin,foot,new T.Vector3(0,-difference,forward));
  foot.quaternion.copy(foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(ankle));
  if(side==='Right')model.position.y=height-up.y
 }
}
function actor(T,room,profile,data,beer){
 const g=new T.Group(),model=data.scene,seated=profile.model!=='jj';
 g.position.set(profile.x,0,profile.z);g.rotation.y=profile.yaw;g.name=profile.name;
 model.visible=true;model.updateMatrixWorld(true);
 const clip=data.clips.find(c=>c.name.toLowerCase()===(seated?'drink':'idle'));
 const active=seated?new T.AnimationClip(clip.name,clip.duration,clip.tracks.filter(t=>!/(Hips|UpLeg|Leg|Foot|ToeBase)\./.test(t.name))):clip;
 const mixer=new T.AnimationMixer(model),action=mixer.clipAction(active);action.play();
 if(seated){
  sit(T,model);
  const socket=model.getObjectByName('BottleSocket'),bottle=beer.clone();
  const scale=1/socket.getWorldScale(new T.Vector3()).x;
  bottle.scale.multiplyScalar(scale);bottle.position.y=-.09*scale;bottle.name='Bier';
  socket.add(bottle);
 }
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});
 const label=nameTag(T,profile.name);label.position.y=seated?1.69:2.08;
 g.add(model,label);room.add(g);
 const head=model.getObjectByName('Head');
 const neck=head.quaternion.clone();
 let nod=0;
 function update(t,dt){
  if(seated){
   // Time-warp the idle portion only, keeping the hand and bottle on the captured sip arc.
   const phase=(t+profile.delay)%profile.period;
   const time=phase<4.2?phase:4.2+(phase-4.2)/(profile.period-4.2)*(active.duration-4.2);
   mixer.setTime(time);
  }else{
   head.quaternion.copy(neck);mixer.update(dt);
   if(nod>0){nod=Math.max(0,nod-dt);head.rotateX(.27*Math.sin(PI*nod/.71)**2)}
  }
 }
 update(0,0);
 return {update,nod(){nod=.71}}
}
const flavors=[[22,'#acbe6a'],[3,'#f57881'],[0,'#80432c'],[16,'#ffe49e'],[18,'#ffb036'],[20,'#fff9e7']];
const price=3;
function shop(T,room,atlas,loadNPC,loadProp){
 const people=[],cups=new Map();
 let time=0,selection=0,loaded=null,receipt=0;
 function load(){
  if(!loaded)loaded=Promise.all(cast.map(async (p,i)=>{
   const [data,beer]=await Promise.all([loadNPC(p.model),i?loadProp('beer'):null]);
   if(!data||(i&&!beer))throw Error('Modell fehlt: '+p.model);
   people[i]=actor(T,room,p,data,beer)
  })).catch(err=>console.error('Bartu',err));
  return loaded
 }
 function cup(){
  if(!cups.has(selection)){
   cups.set(selection,makeServing(T,atlas,flavors[selection][1]))
  }
  return cups.get(selection)
 }
 function flavor(){return names[flavors[selection][0]]}
 function update(dt){
  time+=dt;receipt=Math.max(0,receipt-dt);
  for(const person of people)person?.update(time,dt)
 }
 function purchase(wallet,serve,notify){
  if(receipt>0)return false;
  const item=cup();
  if(!wallet.pay(price)){notify('Zu wenig Geld · Ein Becher kostet '+price+' €');return false}
  receipt=mealDuration;people[0]?.nod();serve(item);
  notify('Jeremy · '+flavor()+' für '+price+' € – lass es dir schmecken!');
  return true
 }
 function buy(game){
  if(game.mode!=='playing'||game.busy||game.drinkLock>0||game.avatar.drinking||game.duel.fighter.busy||
     game.smokes.smoking||game.jointT>0||game.avatar.callTime>=0||!game.player.grounded||game.avatar.sitting)return;
  const rig=game.avatar.rigs.get(game.avatar.current);
  if(!rig?.hand||!rig.model.getObjectByName('LeftHand'))return game.ui.toast('Figur wird geladen');
  purchase(game.wallet,item=>{
   const av=game.avatar;
   av.drink('bite',mealDuration);
   av.minaAction={id:'bartu',prop:item.spoon,bag:item.cup,gelato:(avatar,rig)=>{
    const mouth=new T.Vector3();avatar.mouth(rig,mouth);
    item.pose(avatar.root,rig,mouth,mealDuration-avatar.drinkT,()=>game.sound.play('gulp'))
   }};
   game.drinkLock=mealDuration;game.duel.noteAction('bite')
  },message=>game.ui.toast(message))
 }
 function prompt(ui,key){
  ui.setPrompt(key+':'+selection,['Y',flavor()+' · '+price+' €','X','Sorte wechseln'])
 }
 return {load,update,buy,purchase,prompt,flavor,price,next(){selection=(selection+1)%flavors.length}}
}

// A short hold, three scoops, then lower both hands. The same pose drives the preview and the game.
export const mealDuration=6.75;
function makeServing(T,atlas,color){
 const cup=new T.Group(),spoon=new T.Group(),scoops=[];
 const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion();
 const position=o=>o.getWorldPosition(V()),rotation=o=>o.getWorldQuaternion(Q());
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 cup.name='Bartu-Becher';spoon.name='Eislöffel';
 const parts=kit(T,atlas,cup);
 parts.cyl(0,0,0,.057,.105,white,1.21);
 parts.cyl(0,.054,0,.071,.007,white);
 parts.cyl(0,.058,0,.064,.002,'#d7c8b7');
 for(const yaw of [0,PI])parts.panel(.069*Math.sin(yaw),0,.069*Math.cos(yaw),.103,.039,atlas.brand,yaw);
 parts.finish();
 const round=new T.SphereGeometry(1,18,12);
 function oval(parent,mat,x,y,z,w,h,d){
  const mesh=new T.Mesh(round,new T.MeshBasicMaterial({color:mat}));
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh
 }
 for(const [x,z] of [[-.027,.011],[.006,-.027],[.032,.012]]){
  scoops.push(oval(cup,color,x,.065,z,.036,.034,.036))
 }
 const handle=new T.Mesh(new T.CylinderGeometry(.006,.009,.184,12),new T.MeshBasicMaterial({color:'#ff8550'}));
 handle.position.y=.024;spoon.add(handle);
 oval(spoon,'#fff0cb',0,.128,0,.021,.033,.007);
 const bite=oval(spoon,color,0,.131,.009,.021,.024,.016);
 let last=-1,previous=0;
 // Set each upper and lower arm by the two segment lengths and an outward elbow pole.
 function reach(root,rig,side,prop,center,qProp,qBody,weight){
  const left=side==='Left',sign=left?1:-1;
  const [upper,lower,hand]=['Arm','ForeArm','Hand'].map(k=>rig.model.getObjectByName(side+k));
  if(!upper||!lower||!hand)return;
  const saved=[upper,lower,hand].map(b=>{rig.motion?.save(b);return b.quaternion.clone()});
  const grip=left?rig.leftGrip:rig.grip;
  const scale=hand.getWorldScale(V()).x;
  const palm=grip?.center?.clone()||V(0,.073/scale,0);
  const orient=qBody.clone().multiply(Q().setFromAxisAngle(V(0,1,0),-sign*.47));
  const qHand=grip?orient.multiply(grip.q.clone().invert()):orient.multiply(Q().setFromAxisAngle(V(1,0,0),H));
  const offset=palm.multiplyScalar(scale).applyQuaternion(qHand);
  const sideShift=V(left?.062:-.012,0,left?.018:0).applyQuaternion(qBody);
  const wrist=center.clone().add(sideShift).sub(offset);
  const A=position(upper),B=position(lower),C=position(hand),l=A.distanceTo(B),r=B.distanceTo(C);
  const dir=wrist.clone().sub(A),dist=Math.max(Math.abs(l-r)+.0001,Math.min(l+r-.0001,dir.length()));
  dir.normalize();
  const along=(l*l+dist*dist-r*r)/(2*dist);
  const bend=V(sign*.47,-1.02,-.45).applyQuaternion(qBody);
  bend.addScaledVector(dir,-bend.dot(dir)).normalize();
  const elbow=A.clone().addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,l*l-along*along)));
  function pointAt(b,child,target){
   const o=position(b);
   const delta=Q().setFromUnitVectors(position(child).sub(o).normalize(),target.clone().sub(o).normalize());
   b.quaternion.copy(rotation(b.parent).invert().multiply(delta).multiply(rotation(b)))
  }
  pointAt(upper,lower,elbow);
  pointAt(lower,hand,A.addScaledVector(dir,dist));
  hand.quaternion.copy(rotation(lower).invert().multiply(qHand));
  for(const [i,b] of [upper,lower,hand].entries())b.quaternion.slerp(saved[i],1-weight);
  upper.updateWorldMatrix(true,true);
  if(prop.parent!==hand)hand.add(prop);
  prop.scale.setScalar(1/scale);prop.visible=weight>.04;
  // Grip offsets follow each hand while the cup stays upright and the spoon rotates separately.
  prop.position.copy(offset).sub(sideShift).applyQuaternion(qHand.clone().invert()).divideScalar(scale);
  prop.quaternion.copy(qHand.clone().invert().multiply(qProp));
 }
 function pose(root,rig,mouth,t,sound){
  if(t<previous)last=-1;previous=t;
  const body=rotation(root),world=(x,y,z)=>V(x,y,z).applyQuaternion(body).add(mouth);
  const weight=smooth(t/.48)*smooth((mealDuration-t)/.52);
  const f=Math.max(0,Math.min(2.999,(t-.78)/1.77)),step=Math.floor(f),p=f-step;
  const dip=smooth((p-.025)/.172)*(1-smooth((p-.225)/.141));
  const lift=smooth((p-.285)/.286)*(1-smooth((p-.69)/.29));
  const near=world(.10,-.388+dip*.032+.012*Math.sin(3*t),.236);
  const scoop=scoops[step];
  const tip=near.clone().add(V(scoop.position.x-.012,.16-.094*dip,scoop.position.z+.01).applyQuaternion(body));
  tip.lerp(world(0,-.006,.015),lift);
  tip.add(V(-.105,.062,.105).multiplyScalar(4*lift*(1-lift)).applyQuaternion(body));
  const direction=V(.74,-.84,.12).lerp(V(.83,.45,-.91),lift).normalize().applyQuaternion(body);
  const spoonQ=Q().setFromUnitVectors(V(0,1,0).applyQuaternion(body),direction).multiply(body);
  const grip=tip.addScaledVector(direction,-.131);
  const consumed=step+(p>.232?1:0);
  scoops.forEach((s,i)=>s.visible=i>=consumed);
  bite.visible=p>.232&&p<.609;
  if(p>.609&&last<step){last=step;sound?.()}
  reach(root,rig,'Left',cup,near,body,body,weight);
  reach(root,rig,'Right',spoon,grip,spoonQ,body,weight)
 }
 return {cup,spoon,pose}
}

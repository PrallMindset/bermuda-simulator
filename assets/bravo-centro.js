// North-facing corner bar. The front door, centre of the pass and Marlon line
// up on the same axis. Local metres, measured from the front left plot corner.
const pi=Math.PI,mid=7.25,white=0xfff8e6,black=0x191819,steel=0xc6beb1,brass=0xd6ac60;
export function buildCentro(g,T,root){
  const room=new T.Group();
  room.name='Bravo Centro · Farnetani';
  room.position.set(16.25,.12,9.35);
  root.add(room);
  const x0=root.position.x+room.position.x,z0=root.position.z+room.position.z;
  let seed=3915;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const obstacles=[];
  function solid(x,z,w,d,h,y=h/2){
    if(y-h/2<1.6)obstacles.push([x0+x,z0+z,w/2,d/2]);
    g.physics.addBox(x0+x,.12+y,z0+z,w/2,h/2,d/2);
  }
  function texture(w,h,draw,u=1,v=1){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'));
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(u,v);
    return map;
  }
  // Narrow staves of bookmatched oak with long, fine variations in the grain.
  const oak=texture(256,512,a=>{
    a.fillStyle='#ca8651';a.fillRect(0,0,256,512);
    for(let i=0;i<460;i++){
      const x=260*rand()-2,y=720*rand()-210;
      a.fillStyle=pick(['#71310d1c','#6b261415','#ffd39523','#ffe6aa12']);
      a.fillRect(x,y,rand()*3+.4,55+rand()*380);
    }
    for(let i=0;i<22;i++){
      const x=256*rand(),y=512*rand();
      for(let j=0;j<5;j++){
        a.beginPath();a.moveTo(x+j*1.6,y-100);
        a.bezierCurveTo(x-3,y,x+12+j*2,y+55,x+j*1.7,y+131);
        a.lineWidth=.85;a.strokeStyle='#581e0924';a.stroke();
      }
    }
    const shade=a.createLinearGradient(0,0,0,512);
    shade.addColorStop(0,'#3b0f0055');shade.addColorStop(.12,'#ffc07522');
    shade.addColorStop(.55,'#ffd7a622');shade.addColorStop(1,'#29140d55');
    a.fillStyle=shade;a.fillRect(0,0,256,512);
    a.fillStyle='#391d1177';a.fillRect(0,0,1.3,512);
    a.fillStyle='#ffc38e77';a.fillRect(1.3,0,1.2,512);
  });
  const terrazzo=texture(512,512,a=>{
    a.fillStyle='#342c29';a.fillRect(0,0,512,512);
    for(let i=0;i<7300;i++){
      const x=rand()*512,y=rand()*512,w=.8+3.1*rand()**3;
      a.fillStyle=pick(['#5e4d44','#100f0e','#947561','#e2c5a5','#837773','#fff2dd']);
      a.beginPath();a.moveTo(x,y);a.lineTo(x+w*.6,y-w*.62);
      a.lineTo(x+w,y+w*.46);a.lineTo(x+w*.22,y+w);a.fill();
    }
    for(const n of [0,256]){
      a.fillStyle='#7d6a5e';a.fillRect(n,0,1,512);a.fillRect(0,n,512,1);
    }
  },8,4);
  const falloff=texture(128,128,a=>{
    const f=a.createRadialGradient(64,64,0,64,64,64);
    f.addColorStop(0,'#ffffffaa');f.addColorStop(.38,'#ffffff55');f.addColorStop(1,'#ffffff00');
    a.fillStyle=f;a.fillRect(0,0,128,128);
  });
  const satin=o=>new T.MeshStandardMaterial({roughness:.36,...o});
  const materials={
    base:satin({roughness:.72}),oak:satin({map:oak,roughness:.52}),
    stone:satin({map:terrazzo,roughness:.27}),silk:satin({}),
    chrome:satin({metalness:.8,roughness:.14}),mirror:satin({metalness:.93,roughness:.075}),
    globe:new T.MeshBasicMaterial({toneMapped:false}),
    pane:new T.MeshBasicMaterial({transparent:true,opacity:.115,depthWrite:false,side:T.DoubleSide}),
    pool:new T.MeshBasicMaterial({map:falloff,transparent:true,depthWrite:false,toneMapped:false})
  };
  const shapes={
    b:new T.BoxGeometry(),c:new T.CylinderGeometry(.5,.5,1,10),s:new T.SphereGeometry(.5,8,5),
    petal:new T.SphereGeometry(.5,6,4),
    ring:new T.TorusGeometry(.482,.018,4,16),plane:new T.PlaneGeometry(),
    dome:new T.SphereGeometry(.5,18,12),
    bowl:new T.LatheGeometry([[0,0],[.28,0],[.21,.075],[.13,.14],[.13,.25],
      [.31,.38],[.44,.58],[.49,.79],[.5,1],[.475,1],[.454,.78],[.37,.59],[0,.32]]
      .map(([r,y])=>new T.Vector2(r,y)),24)
  };
  // One draw for every family of fixtures, including bottles, rails and flowers.
  const batches=new Map(),tmp=new T.Object3D();
  function piece(type,x,y,z,w,h,d,color,finish='base',rx=0,ry=0,rz=0){
    const key=type+finish;
    if(!batches.has(key))batches.set(key,{type,finish,parts:[]});
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();
    batches.get(key).parts.push([tmp.matrix.clone(),new T.Color(color)]);
  }
  const b=(...a)=>piece('b',...a),c=(...a)=>piece('c',...a),s=(...a)=>piece('s',...a);
  const ring=(x,y,z,d,col=black)=>piece('ring',x,y,z,d,d,d,col,'silk',pi/2);
  const disc=(x,y,z,d,col,finish='globe')=>piece('dome',x,y,z,d,d,d,col,finish);
  const pool=(x,y,z,w,d,col,angle=-pi/2,yaw=0)=>piece('plane',x,y,z,w,d,1,col,'pool',angle,yaw);
  function print(x,y,z,w,h,map,angle=pi){
    const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
    sign.position.set(x,y,z);sign.rotation.y=angle;room.add(sign);
  }

  // Stone apron, full-height return glazing and a deep, open centre threshold.
  b(mid,.008,-1.16,14.48,.016,2.32,0xcac3b6);
  for(let i=0;i<12;i++){
    b((i+.5)*14.5/12,.017,-1.15,.011,.002,2.3,0x928977);
  }
  for(const z of [-2.31,-1.15])b(mid,.017,z,14.48,.002,.013,0x938b7c);
  b(mid,-.025,3.85,14.49,.09,7.69,0xffffff,'stone');
  b(mid,.022,.12,2.14,.015,.25,steel,'chrome');
  b(mid,4.23,3.85,14.5,.84,7.7,0xe6dfd1);
  b(mid,3.82,3.85,14.48,.05,7.68,0xffe6c6);
  solid(mid,3.85,14.5,7.7,.84,4.23);
  b(.08,1.91,3.85,.16,3.82,7.7,0xdac6a6);solid(.08,3.85,.16,7.7,3.82);
  b(mid,1.91,7.62,14.5,3.82,.16,0xdccfbf);solid(mid,7.62,14.5,.16,3.82);
  // Side canopy at +X. Front glass and the side wall meet at a mitred post.
  for(const side of [false,true]){
    const len=side?7.62:14.5;
    const bar=(x,y,z,w,h,d,col,mat,lean=0)=>side?
      b(14.5-z,y,x,d,h,w,col,mat,0,0,-lean):b(x,y,z,w,h,d,col,mat,lean);
    bar(len/2,3.83,.04,len,.125,.18,black,'silk');
    bar(len/2,3.98,.026,len,.19,.18,steel,'chrome');
    bar(len/2,4.12,.03,len,.075,.29,0xebe8df);
    bar(len/2,4.58,.08,len,.068,.25,0x676056);
    for(const [h,z] of [[4.7,.115],[5.06,.02]])bar(len/2,h,z,len,.04,.04,black);
    for(let i=0,n=Math.round(len/.17);i<=n;i++)bar(i*len/n,4.875,.07,.017,.39,.02,black,'base',-.26);
    for(const [lo,hi] of side?[[.1,7.58]]:[[.08,6.25],[8.25,14.41]]){
      const x=(lo+hi)/2,w=hi-lo;
      if(side){
        solid(14.415,x,.17,w,3.8);
        piece('plane',14.415,1.95,x,w,3.62,1,0xbdd7d4,'pane',0,pi/2);
      }else{
        solid(x,.085,w,.17,3.8);
        piece('plane',x,1.95,.085,w,3.62,1,0xc4d8d1,'pane');
      }
      bar(x,.082,.09,w,.134,.185,steel,'chrome');
      bar(x,.164,.085,w,.035,.15,black);
      for(let i=0;i<=3;i++)bar(lo+i*w/3,1.91,.083,.061,3.77,.135,black,'silk');
    }
  }
  for(const dir of [-1,1]){
    const jamb=mid+dir*1.01,post=mid+dir*1.91;
    b(jamb,1.86,.084,.085,3.7,.2,black);
    // Stacked sliding glass leaves and brushed handles flanking the entry.
    piece('plane',jamb+dir*.52,1.35,.2,.98,2.58,1,0xe4ddbb,'pane');
    b(jamb+dir*.045,1.33,.2,.032,2.62,.05,steel,'chrome');
    c(jamb+dir*.131,1.26,.012,.033,.68,.033,steel,'chrome');
    for(const y of [.96,1.56])b(jamb+dir*.131,y,.113,.025,.025,.21,steel,'chrome');
    c(post,.042,-.42,.335,.06,.335,steel,'chrome');
    c(post,.466,-.42,.042,.85,.042,steel,'chrome');
    piece('bowl',post,.816,-.42,.264,.216,.264,steel,'chrome');
    c(post,1.018,-.42,.228,.012,.228,black);
    solid(post,-.42,.24,.24,1.03);
  }
  solid(mid,.085,2,.17,1.12,3.21);
  b(mid,3.225,.083,4.22,1.21,.22,black);
  b(mid,3.225,.204,4.12,1.115,.025,0xf6d8a0,'globe');
  print(mid,3.225,-.031,4.12,1.118,texture(1280,348,a=>{
    const grad=a.createLinearGradient(0,0,1180,340);
    grad.addColorStop(0,'#dfc299');grad.addColorStop(.44,'#ffe9bd');grad.addColorStop(1,'#e1c79f');
    a.fillStyle=grad;a.fillRect(0,0,1280,348);
    a.textAlign='center';a.fillStyle='#1b1817';
    a.font='bold 59px Arial,sans-serif';a.fillText('BRAVO',640,86);
    for(const x of [502,778]){
      a.beginPath();
      for(let j=0;j<10;j++){
        const t=j*pi/5,r=j%2?10:22;
        a.lineTo(x+r*Math.sin(t),66-r*Math.cos(t));
      }
      a.fill();
    }
    a.font='bold 149px Arial,sans-serif';a.fillText('CENTRO',640,222);
    a.font='italic bold 60px Arial,sans-serif';
    for(let i=0;i<9;i++){
      const j=i-4;
      a.save();a.translate(640+31*j,301-j*j*.86);a.rotate(-j*.052);
      a.fillText('farnetani'[i],0,0);a.restore();
    }
  }));

  // Honey oak veneer, recessed chrome-framed mirrors and wall lights.
  for(let i=0;i<14;i++)b(.675+i*1.01,1.92,7.509,1.011,3.8,.07,0xfff7ea,'oak');
  for(let i=0;i<7;i++)b(.19,1.92,.68+i*1.05,.07,3.8,1.05,0xfff3e0,'oak');
  b(.235,.083,3.85,.055,.126,7.5,black);
  b(mid,.083,7.455,14.2,.126,.055,black);
  function mirror(x,z,w,side=false){
    const frame=(u,y,v,a,h,d,col,mat)=>side?b(x+v,y,z+u,d,h,a,col,mat):b(x+u,y,z-v,a,h,d,col,mat);
    frame(0,2.17,0,w,2.22,.048,steel,'chrome');
    frame(0,2.17,.029,w-.092,2.128,.021,0xd5ccba,'mirror');
    frame(0,1.06,.095,w+.07,.056,.25,black,'silk');
    for(const dir of [-1,1]){
      const u=dir*(w/2+.24);
      frame(u,2,.068,.12,.43,.09,brass,'chrome');
      for(const y of [1.874,2.129])disc(side?x+.185:x+u,y,side?z+u:z-.19,.226,0xffdf96);
      if(side)pool(x+.035,2,z+u,1.46,2,0xffc767,0,pi/2);
      else pool(x+u,2,z-.04,1.46,2,0xffc767,0,pi);
    }
  }
  mirror(.26,3.64,4.44,true);
  mirror(4.79,7.442,2.23);mirror(9.71,7.442,2.23);
  b(mid,1.23,7.43,1.692,2.36,.06,steel,'chrome');
  b(mid,1.206,7.394,1.59,2.3,.04,0x241d19);
  for(const x of [6.86,7.64]){
    b(x,2.13,7.361,.71,.198,.053,0x43332a);
    b(x,2.146,7.327,.43,.012,.012,brass,'globe');
  }
  const menu=texture(900,464,a=>{
    a.fillStyle='#241f1d';a.fillRect(0,0,900,464);
    a.strokeStyle='#edcb90';a.strokeRect(17,17,866,430);
    a.textAlign='center';a.fillStyle='#fff3cf';
    a.font='bold 42px Arial,sans-serif';a.fillText('B R A V O    C E N T R O',450,86);
    a.fillStyle='#ddbb82';a.fillRect(58,115,784,2);
    a.font='bold 28px Arial,sans-serif';a.fillStyle='#fff1d2';
    const list=['ESPRESSO','CAPPUCCINO','CORNETTO','CAFFÈ FREDDO','PANINO',
                'SPRITZ','NEGRONI','BELLINI','VINO BIANCO','PROSECCO'];
    list.forEach((v,i)=>{
      const x=i<5?58:482,y=178+(i%5)*53;
      a.textAlign='left';a.fillText(v,x,y);a.textAlign='right';
      a.fillText(['2,5','4','3','4','7','9','12','9','6','7'][i],x+352,y);
    });
  });
  b(mid,2.981,7.404,1.95,1.036,.07,black);
  print(mid,2.981,7.364,1.88,.97,menu);
  // Globe pendants run in two rows parallel to the street.
  for(const z of [1.73,4.52]){
    for(const x of [1.56,3.8,5.86,8.64,10.7,12.94]){
      const y=z<2?2.97:2.79;
      c(x,(y+3.8)/2,z,.019,3.8-y,.019,black);
      c(x,3.762,z,.132,.066,.132,black);
      disc(x,y,z,.47,0xffe6af);
      pool(x,3.789,z,2.38,2.38,0xffd69a,pi/2);
      pool(x,.023,z,1.48,2.13,0x96643e);
    }
  }
  for(const z of [.44,6.32])for(let i=0;i<9;i++){
    const x=1+i*1.56;
    c(x,3.755,z,.122,.082,.122,black);
    c(x,3.71,z,.084,.013,.084,0xffdea6,'globe');
  }
  const wines=[0x243127,0x341e19,0x304137,0x542a1b,0x1e1e1c];
  function bottle(x,y,z,h){
    const col=pick(wines),foil=pick([brass,black,0xb6442b,0xcac1ab]);
    c(x,y+.31*h,z,.248*h,.62*h,.248*h,col,'silk');
    s(x,y+.61*h,z,.245*h,.247*h,.245*h,col,'silk');
    c(x,y+.777*h,z,.088*h,.39*h,.088*h,col,'silk');
    c(x,y+.934*h,z,.102*h,.138*h,.102*h,foil,'chrome');
    c(x,y+.325*h,z,.25*h,.28*h,.25*h,pick([white,brass,0xf5ddb7,0xb56651]));
    c(x,y+.28*h,z,.253*h,.035*h,.253*h,foil);
  }
  function flute(x,y,z){
    c(x,y+.011,z,.075,.009,.075,steel,'chrome');
    c(x,y+.071,z,.008,.12,.008,steel,'chrome');
    s(x,y+.18,z,.09,.148,.09,0xd4e7e4,'pane');
    ring(x,y+.226,z,.075,white);
  }
  for(const x of [1.87,12.63]){
    b(x,.544,7.218,2.78,1.055,.5,0xfff1de,'oak');
    b(x,1.084,7.199,2.86,.066,.59,black,'silk');
    for(let i=0;i<3;i++){
      const y=1.69+i*.599;
      b(x,y,7.307,2.76,.041,.33,black,'silk');
      b(x,y-.025,7.33,2.62,.015,.05,0xffdfa1,'globe');
      for(let j=0;j<14;j++){
        const u=x-1.17+j*.18;
        if(!i&&j<9)flute(u,y+.02,7.31);
        else if(i===1&&j<5&&x>7){
          for(let k=0;k<=j%3;k++){
            c(u,y+.108+k*.153,7.322,.145,.143,.145,0xaf5428);
            c(u,y+.167+k*.153,7.322,.15,.043,.15,white);
          }
        }else bottle(u,y+.02,7.316,.337+rand()*.176+(i===2?.095:0));
      }
    }
  }

  // Bentwood stools, plated foot-rings and narrow black window ledges.
  function stool(x,z){
    const h=.76;
    pool(x,.027,z,.78,.78,0x090808);
    c(x,h,z,.424,.075,.424,black,'silk');
    c(x,h+.04,z,.373,.02,.373,0x392924,'silk');
    ring(x,.267,z,.432);ring(x,.604,z,.366);
    for(const a of [-1,1])for(const q of [-1,1]){
      c(x+a*.136,.386,z+q*.136,.031,.732,.031,black,'silk',-q*.057,0,a*.057);
      c(x+a*.066,.643,z+q*.12,.02,.205,.02,black,'silk',0,0,a*.615);
    }
  }
  for(const dir of [-1,1]){
    const x=mid+dir*4.12;
    b(x,1.096,.554,4.81,.049,.52,black,'silk');
    for(const side of [-1,1]){
      c(x+side*2.402,1.096,.554,.52,.049,.52,black,'silk');
      c(x+side*1.93,.55,.554,.075,1.061,.075,black,'silk');
      c(x+side*1.93,.046,.554,.32,.052,.32,black,'silk');
    }
    solid(x,.52,5.14,.65,1.116);
    for(let i=0;i<5;i++)stool(mid+dir*(2.18+i*.98),1.09);
    for(const dx of [-1.44,.55,1.48])flute(x+dx,1.12,.54);
  }
  for(const x of [2.2,3.16,4.12,10.9,11.86])stool(x,4.83);
  // Counter wings terminate in round caps. Leave a recessed pass so guests
  // can reach Marlon without walking through a collider.
  for(const dir of [-1,1]){
    const end=mid+dir*5.495,x=mid+dir*3.0725;
    for(let j=0;j<6;j++){
      b(mid+dir*(1.056+j*.81),.562,5.731,.811,.963,.582,0xfff6eb,'oak');
    }
    c(end,.562,5.731,.58,.963,.58,0xfff7f0,'oak');
    b(x,1.058,5.715,4.849,.064,.71,black,'silk');
    c(end,1.058,5.715,.71,.064,.71,black,'silk');
    b(x,.068,5.735,4.87,.094,.544,black);
    c(end,.068,5.731,.542,.094,.542,black);
    b(x,1.013,5.43,4.84,.022,.035,0xf4c885,'globe');
    solid(mid+dir*3.25,5.715,5.2,.71,1.09);
  }
  b(mid,.535,5.943,1.315,1.025,.249,0xfffaeb,'oak');
  b(mid,1.058,5.92,1.315,.064,.3,black,'silk');
  solid(mid,5.92,1.3,.3,1.09);

  // Lit pastry vitrine with three shelves, glazed frame and cornetti.
  b(9.42,.679,5.427,1.778,.675,.082,0x201c17);
  for(const x of [8.52,10.32]){
    b(x,.902,5.305,.026,1.101,.039,black);
    b(x,1.278,5.65,.026,.376,.663,black);
  }
  for(const y of [.42,.742,1.114,1.457]){
    b(9.42,y,5.263,1.84,.028,.249,steel,'chrome');
    b(9.42,y-.021,5.306,1.768,.015,.016,0xffe1ae,'globe');
    if(y>1.3)continue;
    for(let i=0;i<6;i++){
      const x=8.699+i*.29;
      c(x,y+.027,5.275,.263,.02,.219,white);
      const tint=y<.5?0xc48233:y<1?0xab603c:0xedac54;
      for(let k=-2;k<=2;k++)s(x+k*.043,y+.09,5.291-k*k*.022,.078,.115-.017*Math.abs(k),.164-.025*Math.abs(k),tint,'silk',0,k*.3);
    }
  }
  piece('plane',9.42,.937,5.136,1.79,1.033,1,white,'pane');
  b(9.42,1.458,5.666,1.84,.024,.863,white,'pane');
  solid(9.42,5.267,1.824,.28,1.475);
  // Espresso machine, ceramic cups, grinder and champagne cooler.
  b(5.58,1.124,5.734,1.025,.064,.46,steel,'chrome');
  b(5.58,1.349,5.829,.986,.428,.21,black,'silk');
  b(5.58,1.54,5.719,1.045,.197,.452,steel,'chrome');
  for(let i=0;i<4;i++){
    const x=5.229+.231*i;
    c(x,1.407,5.634,.09,.104,.09,black,'silk');
    b(x,1.36,5.501,.037,.036,.281,black);
    c(x,1.698,5.766,.132,.119,.132,white);
    c(x,1.758,5.766,.154,.02,.154,white);
  }
  c(4.862,1.261,5.759,.167,.346,.167,black,'silk');
  c(4.862,1.55,5.759,.206,.259,.206,0x562e20,'silk');
  c(4.862,1.674,5.759,.221,.025,.221,black);
  piece('bowl',2.674,1.094,5.73,.507,.249,.507,steel,'chrome');
  for(let i=-1;i<=1;i++)bottle(2.674+i*.12,1.236,5.732+i*.053,.404+rand()*.076);
  for(const x of [3.23,3.73,6.29,11.82,12.23])flute(x,1.094,5.59);
  for(const x of [9.18,9.52,9.86]){
    c(x,1.633,5.678,.238,.322,.238,white,'pane');
    c(x,1.795,5.678,.255,.033,.255,steel,'chrome');
    s(x,1.838,5.678,.077,.062,.077,steel,'chrome');
    for(let i=0;i<26;i++){
      const a=i*2.399;
      b(x+.073*Math.cos(a),1.519+i*.008,5.678+.073*Math.sin(a),.067,.067,.067,
        pick([0xa43526,0x969851,0xfff2d1,0xe68870]),'base',a,0,i);
    }
  }
  function flowers(x,y,z,k){
    c(x,y+k*.229,z,k*.217,k*.449,k*.217,steel,'chrome');
    for(let i=0;i<25;i++){
      const a=i*2.397,dx=Math.cos(a),dz=Math.sin(a),r=(.15+i*.009)*k;
      const h=k*(.971-i*.014+rand()*.099);
      c(x+dx*r*.48,y+(h+.35*k)*.5,z+dz*r*.48,.009*k,h-.26*k,.009*k,0x535f32,'base',dz*.55,0,-dx*.55);
      piece('petal',x+dx*r*.91,y+.535*k,z+dz*r*.91,.091*k,.295*k,.063*k,
        pick([0x4c612f,0x7d8d45,0x354b30]),'base',dz,0,-dx);
      const color=pick([0xa43146,0xce645c,0xffdfca,0xd384a3,0xc5abc8,0xffeddc]);
      for(let j=-1;j<2;j++)piece('petal',x+dx*r+j*.029*k,y+h,z+dz*r-j*.021*k,.068*k,.088*k,.07*k,color,'base',0,a,-j*.6);
    }
  }
  flowers(1.728,1.094,5.749,1.04);flowers(11.04,1.094,5.711,.78);
  flowers(.961,1.122,.527,.733);flowers(13.458,1.122,.533,.75);
  for(const {type,finish,parts} of batches.values()){
    const mesh=new T.InstancedMesh(shapes[type],materials[finish],parts.length);
    parts.forEach(([mat,col],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,col)});
    mesh.receiveShadow=true;room.add(mesh);
  }
  const lights=[3.87,10.63].map(x=>{
    const light=new T.PointLight(0xffc485,24,9.85,1.65);
    light.position.set(x,3.28,4.29);light.visible=false;room.add(light);return light;
  });
  return {room,lights,obstacles,T,x0,z0,metal:materials.chrome,mirror:materials.mirror};
}

export function updateCentro(g,dt){
  const r=g.centro;
  if(!r)return;
  const p=g.player.pos,near=Math.abs(p.x-1600)<120&&Math.abs(p.z-1600)<120;
  r.room.visible=near;
  const south=near&&p.z>1601;
  for(const lamp of r.lights)lamp.visible=south;
  // Keep the number of active point lights constant across the street.
  for(const lamp of g.grande.lights)lamp.visible=near&&!south;
  if(!south||r.captured||!g.renderer.isWebGLRenderer)return;
  const T=r.T,target=new T.WebGLCubeRenderTarget(g.mobile?64:128);
  const eye=new T.CubeCamera(.08,36,target);
  eye.position.set(r.x0+mid,2.23,r.z0+3.96);
  eye.update(g.renderer,g.scene);
  for(const mat of [r.metal,r.mirror]){mat.envMap=target.texture;mat.needsUpdate=true}
  r.captured=target;
}

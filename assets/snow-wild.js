// The sawmill descent and the run from the polar observatory to the beach.
// All distances below are in course metres. The builder batches these once.
export function SnowWild(a) {
  const {course,ground,random,beam,box,cone,rock,sign,panel}=a;
  const {center=()=>0,length,icon}=course;
  const {PI,cos,sin,abs}=Math, sides=[-1,1], TAU=2*PI;
  const range=(min,max)=>min+random()*(max-min);
  const pick=list=>list[Math.floor(random()*list.length)];
  const snow=0xfffbef, lamp=0xffe69b, ink=0x172437, chalk=0xeeffff, steel=0x374658;
  const timber=icon==='timber', orange=0xf36b21, cherry=0xd3353c, azure=0x0862bb;
  const tangent=s=>-Math.atan((center(s+4)-center(s-4))/8);

  // Rigid local frames. Account for both the bend and the vertical grade so
  // a roof, a steam engine or a wheel keeps its parts together on a switchback.
  // Local z extends toward the camera. Positive yaw faces the rider's right.
  function frame(s,x,y,angle=0,incline=0) {
    const cx=center(s)+x, c=cos(angle), t=sin(angle),rise=sin(incline),run=cos(incline);
    const point=(u,v,z)=>{
      const depth=z*run+v*rise,ds=u*t-depth*c;
      return [s+ds,cx+u*c+depth*t-center(s+ds),y+v*run-z*rise+.185*ds];
    };
    const solid=shape=>(u,v,z,w,h,d,color,yaw=0,roll=0,pitch=0,lit=false)=>
      shape(...point(u,v,z),w,h,d,color,angle+yaw,roll,pitch+incline,lit);
    const face=shape=>(u,v,z,w,h,text,fg,bg,yaw=0,roll=0)=>
      shape(...point(u,v,z),w,h,text,fg,bg,angle+yaw,roll);
    return {
      block:solid(box),facet:solid(rock),spire:solid(cone),label:face(sign),print:face(panel),
      line:(u,v,z,b,h,q,w,color,lit=false)=>beam(...point(u,v,z),...point(b,h,q),w,w,color,lit)
    };
  }
  function column(s,x,top,width,color,depth=width,bottom=-12) {
    box(s,x,(top+bottom)/2,width,top-bottom,depth,color);
  }
  function arc(f,x,y,z,r,n,w,color,lit=false) {
    for(let i=0;i<n;i++) {
      const t=TAU*i/n,b=TAU*(i+1)/n;
      f.line(x+r*cos(t),y+r*sin(t),z,x+r*cos(b),y+r*sin(b),z,w,color,lit);
    }
  }

  // Bleachers hang from tilted masts, with a different fabric canopy by the sea.
  function crowd(s,d,color) {
    const f=frame(s,d*52,12,tangent(s)-d*.48);
    const dark=timber?0x492d26:0x17296b;
    f.block(0,-11,-1,24,21,10,dark);
    f.block(0,0,4,24,1.7,1,color);
    f.print(0,-1.7,4.09,23.9,2,'checker',chalk,ink);
    f.block(0,3,-.4,23.8,6,6,ink);
    f.print(0,3.8,2.7,23.6,6.6,'crowd',chalk,dark);
    for(const j of sides) {
      f.line(j*12,-8,3,j*12,12,-3,.64,dark);
      f.line(j*12,11,-3,j*12,8,6,.22,steel);
      f.block(j*12,10,-3,.27,7,.27,steel);
      f.block(j*12+1.5,12.7,-3,3,1.7,.1,color);
    }
    f.block(0,8.4,.15,26,.55,13,color,0,0,-.08);
    for(let i=-12;i<=12;i+=4) {
      f.block(i,8.75,.15,1.6,.15,13,timber||i%8===0?snow:0xffd435,0,0,-.08);
      f.block(i,8.1,6.4,1.6,.4,.4,lamp,0,0,0,true);
    }
  }

  if(timber) {
    const bark=0x623428,heart=0xbd6b40,pine=0x144336,log=0x86432b,wood=0xffbc6d;
    const rust=0x903d2a,red=0xb3422e,coal=0x232b30,slate=0x475465,gold=0xff9f23;
    const glass=0x387079,boulder=[0x865547,0x6a4940,0x99624c,0x71463d];
    const trunks=[0x84402b,0x6c3326,0x964527,0x60322b];
    const firs=[0x1e4937,0x173b38,0x3e613e,0x30513d];

    // Deep green spires behind the broken granite. In the grove the bottom
    // of the crowns rises well above the road, exposing giant fluted trunks.
    function tree(s,x,base,h,giant=false) {
      const k=h/40, w=giant?4.7*k:1.55*k, green=pick(firs),redwood=pick(trunks);
      const root=giant?.54:.24;
      column(s,x,base+.79*h,w,redwood,w,base-10);
      if(giant) {
        const f=frame(s,x,base,tangent(s)+range(-.55,.55));
        for(let i=0;i<5;i++) {
          const t=TAU*i/5,r=.42*w,dx=cos(t),dz=sin(t);
          f.line(.94*w*dx,-1.5,.94*w*dz,r*dx,range(6,12),r*dz,w*.35,bark);
          f.line(.54*w*dx,1,.54*w*dz,.5*w*dx,h*range(.34,.61),.5*w*dz,.14*w,i%2?heart:bark);
          const height=h*(.26+.047*i);
          f.line(0,height,0,dx*k*6,height+k,dz*k*6,k*.68,log);
          f.facet(dx*k*5,height+k*1.6,dz*k*5,k*4,k*2.7,k*4,green);
        }
      }
      const tiers=giant?3:2;
      for(let j=0;j<tiers;j++) {
        const t=j/tiers,y=base+h*(root+(1-root)*t*.79),width=(giant?16:14)*k*(1-t*.58);
        const rise=h*(j===tiers-1?1-(y-base)/h:giant?.28:.47);
        cone(s,x,y+.5*rise,width,rise,width,j>0?green:pine,t*.9);
        if(j===tiers-1&&(giant||s%5<3.8))cone(s,x+.033*width,y+.69*rise,width*.65,rise*.71,width*.65,snow,t*.9,.09*cos(s));
      }
    }
    function lookout(s,d) {
      const f=frame(s,d*49,0,tangent(s)-d*.27);
      for(const j of sides)for(const z of sides) {
        f.line(j*6,-10,z*6,j*4,27,z*4,.85,bark);
        for(let i=0;i<3;i++) {
          f.line(j*5,9*i,z*5,-j*5,9*i+9,z*5,.52,heart);
          f.line(j*5,9*i,z*5,j*5,9*i+9,-z*5,.47,log);
        }
      }
      f.block(0,26,0,14,1.4,14,log);
      f.block(0,29,0,10,5.6,10,red);
      f.block(0,29.8,0,10.2,2.5,10.2,lamp,0,0,0,true);
      for(let n=-5;n<=5;n+=2.5) {
        f.block(n,29.8,0,.29,2.7,10.4,bark);
        f.block(0,29.8,n,10.4,2.7,.29,bark);
      }
      f.spire(0,34,0,19,5.6,19,coal);
      f.spire(0,34.65,0,18,5,18,snow);
      f.block(0,39.4,0,.22,9,.22,coal);
      f.block(2,42.4,0,4,2.2,.15,orange);
      f.block(0,44,0,.5,.5,.5,0xff4332,0,0,0,true);
    }
    for(const d of sides) {
      for(let s=-22;s<length+75;s+=range(18,36)) {
        const grove=s<1020, height=range(30,63);
        const x=d*range(79,110),r=range(29,55);
        rock(s,x,3,r,height,r,pick(boulder),random(),range(-.24,.24));
        rock(s,x,.31*height,r*.83,height*.41,r*.81,snow,random());
        if(s<2600||s>2890) {
          tree(s,x,.26*height,range(26,52));
          if(grove||random()<.29)tree(s+7,x-d*13,8,range(25,41));
        }
      }
      for(let s=-18;s<length+60;s+=range(11,19)) {
        if(s>1050&&s<2230&&random()<.68||s>2460&&s<2880)continue;
        tree(s,d*range(63,77),-1,range(23,47));
      }
      for(let s=5;s<1060;s+=range(18,33)) {
        if(s<82||d<0&&s>446||d>0&&s>738&&s<903)continue;
        const x=d*range(47,54);
        tree(s,x,2,range(38,57),true);
        if(random()<.7)tree(s+10,x+6*d,-1,range(18,32));
      }
      for(let s=-20;s<length+58;s+=range(16,26)) {
        if(s>1020&&s<2210||s>2520&&s<2880)continue;
        const height=range(12,21),x=d*range(46,53),width=range(10,18);
        rock(s,x,0,width,height,width,pick(boulder),random());
        if(random()<.36)rock(s,x,.37*height,width*.88,height*.31,width*.78,snow);
      }
    }
    // Marker lights pick out the outside bank on bends through the trees.
    for(const [a,d] of [[85,1],[226,-1],[363,1],[514,-1],[627,1],[917,-1],[2905,1],[3020,-1]]) {
      for(let j=0;j<3;j++) {
        const s=a+j*27;
        const f=frame(s,38*d,15,tangent(s)-d*.21);
        f.block(0,-9,0,.7,24,.8,bark);
        f.block(0,2,0,5,.43,.58,log);
        f.line(0,-.8,0,-1.91*d,2,0,.21,slate);
        f.block(-1.86*d,.6,0,1.62,2.38,1.1,coal);
        f.block(-1.86*d,.62,0,1.82,1.74,1.32,lamp,0,0,0,true);
        f.spire(-1.86*d,2.01,0,2.4,.85,1.84,red);
        f.block(0,-2.62,0,.76,1.87,.88,red);
        f.block(0,-2.63,0,.77,.45,.89,snow);
      }
    }
    lookout(177,-1);
    lookout(598,1);
    lookout(2185,-1);
    lookout(3015,1);

    // High cable logging. Pulleys and slings are part of the silhouette.
    function cable(s,load) {
      const y=38+Math.max(0,ground(s,0));
      for(const d of sides) {
        const x=d*41;
        column(s,x,y+6,1.85,bark);
        column(s,d*47,y+6,1.85,bark);
        box(s,d*44,y+4,11,1.5,2.4,gold);
        beam(s,x,13,s,d*47,y+4,.91,.91,heart);
        beam(s,d*47,13,s,x,y+4,.91,.91,heart);
        box(s,x,y+6,1,1,1,lamp,0,0,0,true);
      }
      for(const z of sides) {
        const u=s+z*.55;
        beam(u,-46,y+5,u,load,y,.28,.28,coal);
        beam(u,load,y,u,46,y+5,.28,.28,coal);
        beam(u,load,y,u,load+z*7,y-3,.23,.23,coal);
      }
      box(s,load,y,4,1.6,2,gold);
      for(let j=-1;j<2;j++) {
        const dx=.5*random();
        box(s,load+dx,y-3+j*1.16,22+dx,1.15,1.65,j===0?bark:heart);
        for(const d of sides)box(s,load+d*7,y-3+j*1.16,.5,1.22,1.74,coal);
      }
    }
    cable(119,-9);
    cable(440,17);
    cable(981,-14);

    function steam(f,x,y,z,scale,moving=false) {
      for(let i=0;i<7;i++) {
        const r=(2+.68*i)*scale;
        const drift=i*i*.26*scale,rise=i*2.4*scale;
        f.facet(x+(moving?.15:1)*drift,y+rise,z-(moving?drift:rise*.19),r*1.3,r,r,i<3?0xffead9:0xc9b0a7,i*.46);
      }
    }

    // Snowy lumber lodges, the log sorting hall and the passenger depot.
    function shed(s,d,base,color,word='',factory=false) {
      const f=frame(s,d*(factory?57:52),base,tangent(s)-d*.34);
      const w=factory?23:16,h=factory?17:11,l=factory?27:16,rise=w*.28;
      f.block(0,(h-18)/2,0,w,h+18,l,color);
      f.block(0,.35,0,w+.7,1.1,l+.6,coal);
      for(let i=0;i<5;i++)f.block(0,h+rise*(.08+i*.18),0,w*(.91-.17*i),rise*.22,l,color);
      for(const side of sides) {
        const theta=-side*.51;
        f.block(side*w*.27,h+.44*rise,0,.67*w,1.1,l+3,coal,0,theta);
        f.block(side*w*.27,h+.44*rise+.66,0,.68*w,.54,l+3.1,snow,0,theta);
        f.block(side*(w*.5-.3),h*.46,0,.91,h*1.15,l+.58,bark);
      }
      for(let i=-2;i<=2;i++) {
        const x=i*.18*w,z=i*.18*l;
        f.block(-d*w*.5,h*.62,z,.32,h*.27,l*.135,ink);
        f.block(-d*(w*.5+.2),h*.62,z,.22,h*.21,l*.102,i%3===0?glass:lamp,0,0,0,true);
        f.block(x,h*.62,l*.5,w*.14,h*.27,.42,ink);
        f.block(x,h*.62,l*.5+.29,w*.113,h*.202,.22,lamp,0,0,0,true);
        f.block(x,h*.62,l*.5+.42,.18,h*.23,.14,bark);
      }
      if(word)f.label(0,h-.2,l*.5+.48,w*.91,3.6,word,lamp,0x442724);
      if(factory) {
        // Exposed steel truss, loading shutter and pipes to the boiler yard.
        f.block(0,3.8,l*.5,10,7.4,.74,coal);
        f.print(0,3.7,l*.5+.44,8.5,6.6,'vents',slate,coal);
        f.block(0,7.7,l*.5+.86,12,.57,2.4,slate);
        f.block(0,7.46,l*.5+1.79,4,.34,.49,lamp,0,0,0,true);
        f.block(0,h+2,l*.5+.34,18,.66,.57,coal);
        for(const side of sides) {
          f.print(side*(w*.5+.1),3,0,l*.75,4,'vents',coal,slate,side*PI/2);
          f.line(side*8,h+2,l*.5+.34,0,h+rise,l*.5+.34,.66,coal);
          f.line(side*3,h+4.6,l*.5+.35,0,h+2,l*.5+.35,.52,coal);
          f.block(side*5.4,3.56,l*.5+.86,.57,7.24,.57,gold);
          f.block(side*10.4,6.6,l*.5+.35,.48,15.2,.43,coal);
        }
        for(const y of [6.2,7.2])f.block(-d*(w*.5+.27),y,0,.57,.53,l+2,heart);
        f.block(0,h+rise+1,0,w*.35,2.8,l*.91,rust);
        f.block(0,h+rise+1.4,0,w*.36,1.1,l*.94,lamp,0,0,0,true);
        f.block(0,h+rise+2.55,0,w*.42,.76,l,snow);
      } else {
        f.block(0,2.4,l*.5,4,5,.36,coal);
        f.block(0,5,l*.5+.95,6,.38,2.4,slate,0,0,.19);
        f.block(d*w*.28,h+2,-3,2,7,2,coal);
        steam(f,d*w*.28,h+6,-3,.62);
      }
    }
    crowd(36,-1,red);
    crowd(64,1,gold);
    shed(508,-1,9,red,'KUPFER');
    shed(575,-1,10,log);
    shed(757,1,8,rust);
    shed(813,1,10,bark,'WEST');
    shed(862,1,9,red);

    // The white water and high-sided flume follow the bend. The logs ride
    // in the trough, overflow foams over the carved cross-members below.
    function river(start,end,d,flume) {
      const trough=s=>12+2.1*sin(s/42)+1.4*cos(s/29);
      for(let s=start;s<end;s+=12) {
        const n=s+12,water=0x278790;
        beam(s-.3,58*d,3,n+.3,58*d,3,38,7,water);
        for(let j=0;j<3;j++) {
          const x=d*range(40,61);
          beam(s,x,6.8,s+range(3,10),x+.65,6.9,range(.12,.58),.21,j===0?snow:0x66ccbf,true);
        }
        if(!flume)continue;
        const y=trough(s),b=trough(n);
        beam(s-.12,42*d,y,n+.12,42*d,b,7,1.1,log);
        beam(s-.11,42*d,y+.62,n+.11,42*d,b+.62,6,.4,0x50c9cf);
        for(const k of sides) {
          const x=d*(42+k*3.1);
          beam(s-.12,x,y+.91,n+.12,x,b+.91,.56,1.95,bark);
          beam(s,x,y+1.93,n,x,b+1.93,.64,.26,wood);
          column(s,x,y+2,.84,heart);
          beam(s,x,y-6,n,x,b,.58,.58,log);
        }
        box(s,d*42,y-.72,9,.74,.85,bark);
        if(random()<.6) {
          beam(s-.05,d*42,y+1.18,n-1,d*42,b+1.18,1.6,1.45,log);
          rock(s,d*42,y+1.18,1.66,1.57,.58,wood);
        }
      }
    }
    river(610,1545,-1,true);
    river(1850,2104,1,true);
    river(2940,3190,-1,false);

    // The lumber works. Deep red clerestories, brass pulley wheels and
    // horizontal strips of bright metal keep the silhouette readable in fog.
    function stack(s,d,x,h) {
      const f=frame(s,d*x,0,tangent(s));
      f.block(0,.5,0,9,25,9,slate);
      f.block(0,h/2+6,0,5,h-10,5,rust);
      for(let j=14;j<h-1;j+=4)f.block(0,j,0,5.27,.46,5.27,coal);
      for(let i=0;i<2;i++)f.block(0,h-2-i*6,0,5.16,2.4,5.16,snow);
      f.block(0,h+1,0,5.6,1.1,5.6,steel);
      f.block(0,h+1.66,0,.91,.6,.91,orange,0,0,0,true);
      steam(f,0,h+2,0,1.66);
    }
    function saw(s,d) {
      const f=frame(s,d*51,21,tangent(s)-d*.33);
      for(const j of sides)f.line(0,0,-1,j*7,-31,-1,1.92,bark);
      f.facet(0,0,0,23,23,2.6,0xaab8b9);
      arc(f,0,0,.22,10.5,20,1.12,steel);
      for(let i=0;i<20;i++) {
        const a=i/20*TAU;
        f.spire(11.45*cos(a),11.45*sin(a),.25,3.8,4.2,1.6,snow,0,a-1.23);
      }
      f.facet(0,0,1.25,11,11,1.25,rust);
      f.facet(0,0,1.82,5,5,1.6,gold);
      f.label(0,-6,2.2,20,4.2,'WERK 07',lamp,coal);
    }
    function millWheel(s,d) {
      const f=frame(s,d*52,17,tangent(s)-d*.52);
      const n=16;
      for(const side of sides) {
        f.line(0,0,-1,side*7,-29,-1,1.42,bark);
        arc(f,0,0,side*2,11,n,.93,log);
        arc(f,0,0,side*2,9,n,.57,heart);
      }
      for(let i=0;i<n;i++) {
        const a=i*TAU/n;
        f.block(11.4*cos(a),11.4*sin(a),0,2.2,.65,5,wood,0,a);
        if(i%2===0)f.line(0,0,1.7,10*cos(a),10*sin(a),1.7,.85,heart);
      }
      f.block(0,0,0,3.6,3.6,7,coal);
      f.facet(0,0,3.66,3,3,1,gold);
    }
    function conveyor(s,d) {
      const end=s+80;
      for(let j=s;j<end;j+=10) {
        const h=10+(j-s)*.22;
        beam(j,d*42,h,j+10,d*42,h+2.2,7,1.7,coal);
        for(const k of sides) {
          const x=d*(42+k*3.47);
          column(j,x,h+3,.52,slate);
          beam(j,x,h+2,j+10,x,h+4.2,.51,.51,gold);
          beam(j,x,h-5,j+10,x,h+2,.67,.67,rust);
          beam(j,x,h,j+10,x,h+2.2,.73,1.2,red);
        }
        for(let i=0;i<4;i++) {
          const t=j+i*2.5,y=h+i*.55;
          box(t,d*42,y+1.8,5.9,1.62,1.86,i%2?bark:heart);
          rock(t,d*38.97,y+1.8,.34,1.7,1.85,wood);
        }
      }
    }

    // Counterbalanced gantry with a slung load above the line.
    function crane(s,d) {
      const f=frame(s,d*44,0);
      for(const j of sides) {
        f.block(j*4,17,0,1.7,52,5.4,gold);
        for(let k=0;k<6;k++)f.line(j*4,7*k,2.7,-j*4,7*k+7,2.7,.73,rust);
        f.line(0,55,0,j*(j===d?16:51),43,0,.32,coal);
      }
      f.block(0,46,0,2.8,19,3,gold);
      f.block(0,55.8,0,.68,.8,.86,cherry,0,0,0,true);
      for(let y=40;y<=43;y+=3)f.block(-18*d,y,0,72,.72,3.5,gold);
      for(let x=-54;x<18;x+=4)f.line(x*d,40,1.5,(x+4)*d,43,1.5,.58,wood);
      f.block(13*d,39,0,8,7.2,5.8,steel);
      f.block(-8*d,38,0,7,5.7,6,red);
      f.block(-8*d,38.5,0,7.2,2.5,6.2,lamp,0,0,0,true);
      for(const side of sides) {
        f.line(-38*d,41,0,(-38+side*6)*d,37.6,0,.3,coal);
        f.block((-38+side*6)*d,37,0,.65,3.7,4.1,coal);
      }
      for(let y=36;y<39;y+=1.36)f.block(-38*d,y,0,18,1.18,3.8,heart);
    }
    saw(1128,1);
    saw(2028,-1);
    shed(1170,1,7,red,'KUPFER',true);
    shed(1246,1,8,glass,'',true);
    shed(1278,-1,10,bark,'WEST',true);
    shed(1400,-1,9,red,'',true);
    shed(1526,1,8,0x296369,'WERK 07',true);
    shed(1622,-1,7,rust,'',true);
    shed(1788,-1,10,red,'KUPFER',true);
    shed(1814,1,9,slate,'',true);
    shed(1940,1,8,glass,'',true);
    shed(2142,1,7,red,'WERK 07',true);
    for(const [s,d] of [[1205,1],[1440,-1],[1580,1],[1732,-1],[1914,1],[2084,-1]]) {
      stack(s,d,59,39);
      stack(s+12,d,67,47);
      stack(s+24,d,76,37);
    }
    millWheel(1192,-1);
    millWheel(1495,-1);
    millWheel(1997,1);
    conveyor(1332,1);
    conveyor(1643,-1);
    conveyor(1832,-1);
    crane(1310,1);
    crane(1690,1);
    crane(2124,-1);
    for(const [s,d] of [[1063,1],[1590,-1],[1766,1],[2050,-1],[2164,1],[2535,-1]]) {
      const f=frame(s,46*d,9,tangent(s)-d*.2);
      f.block(0,-8,0,15,16,16,bark);
      for(let row=0;row<5;row++)for(let i=0;i<6-row;i++) {
        const u=(i-2.5+.5*row)*2.29,v=row*1.94,z=range(-.55,.55);
        f.block(u,v,z,2.12,2.08,16,pick(trunks));
        f.facet(u,v,z+8,2.29,2.18,.54,wood);
        f.facet(u,v,z+8.22,1.47,1.35,.24,heart);
      }
    }

    // Log railway. Build the locomotive, tender and carriage as individual
    // rigid frames, so the downhill train can follow the grade by car.
    function engine(f) {
      f.block(0,1.9,0,6.8,1.5,21,rust);
      f.block(0,4,.9,5.4,4.2,17,coal);
      f.block(0,5.6,.9,4.2,2.1,17,coal);
      for(let i=-3;i<9;i+=3)f.block(0,4.5,i,5.65,4.57,.28,gold);
      f.block(0,5,-6.8,7,6.3,6,red);
      f.block(0,6.2,-6.8,7.16,2.7,6.18,glass);
      for(const j of sides) {
        f.block(0,6.2,-6.8+j*2.81,7.35,3.1,.39,red);
        f.block(j*2.8,5,9.81,.68,.68,.8,lamp,0,0,0,true);
      }
      f.block(0,8.35,-6.8,8,.78,7.68,coal);
      f.block(0,8.88,-6.8,8,.32,7.68,snow);
      f.block(0,7.8,5.6,2.44,4,2.44,steel);
      f.spire(0,9.7,5.6,4.2,4,4.2,coal,0,PI);
      f.block(0,11.44,5.6,3.91,.54,3.91,gold);
      f.facet(0,4.6,9.5,5.4,5.4,1.65,steel);
      f.facet(0,4.6,10.15,3.8,3.8,1.1,coal);
      f.facet(0,6.91,9.86,1.5,1.5,1.2,lamp,0,0,0,true);
      f.block(0,.8,11,6.3,.7,3.1,red);
      for(let i=-2;i<=2;i++)f.line(i*1.5,.8,12.43,i*1.36,2.2,10.3,.49,red);
      for(const j of sides) {
        for(let i=0;i<5;i++) {
          const z=-8+i*4;
          f.facet(j*3.03,1.68,z,1.61,3.8,3.8,coal);
          f.facet(j*3.84,1.68,z,.49,2.97,2.97,red);
          f.facet(j*4,1.68,z,.52,1.19,1.19,gold);
        }
        f.line(j*4,.99,-8,j*4,1.42,8,.41,snow);
      }
      steam(f,0,11,5.6,1.18,true);
    }
    function wagon(f,cargo) {
      f.block(0,1.43,0,7,1.4,17.4,coal);
      for(const j of sides)for(const k of sides) {
        f.facet(j*2.6,1.11,k*6,1.83,2.78,2.78,coal);
        f.facet(j*3.42,1.11,k*6,.62,1.47,1.47,rust);
      }
      if(cargo) {
        for(let j=-1;j<2;j++) {
          f.block(j*1.9,3.05,0,1.8,1.8,16,heart);
          f.block(j*1.9,4.92,0,1.8,1.81,16.2,log);
        }
        for(const j of sides)f.block(0,4,j*4,.55+6,4,.75,rust);
      } else {
        f.block(0,4,0,6.89,5,17,red);
        f.block(0,4.97,0,6.93,2.1,16.89,lamp,0,0,0,true);
        for(let i=-8;i<=8;i+=2)f.block(0,4.98,i,7.1,2.3,.48,rust);
        f.block(0,6.82,0,7.65,.91,17.72,coal);
        f.block(0,7.39,0,7.6,.34,17.7,snow);
      }
    }
    function viaduct(s,y,train) {
      for(const j of sides) {
        const x=j*43;
        column(s,x,y-1,12,slate,12);
        column(s,x,y-1,8,bark,14);
        box(s,x,y-3,13,3,15,slate);
        box(s,x,y+7,3,15,9,rust);
        box(s,x,y+14,4,1.5,10,heart);
        box(s,x,y+15.2,1,.75,1,orange,0,0,0,true);
      }
      box(s,0,y-1,90,2,10,steel);
      for(const j of sides) {
        const u=s+j*4.8;
        box(u,0,y-.31,94,1.75,1.35,rust);
        box(u,0,y-1.32,94,.22,1.37,gold);
        const arch=x=>y+3+10*(x/42)**2;
        for(let x=-42;x<42;x+=7) {
          const k=x+7;
          beam(u,x,arch(x),u,k,arch(k),.89,.89,rust);
          beam(u,x,y,u,x,arch(x),.65,.65,red);
          beam(u,x,x<0?arch(x):y,u,k,x<0?y:arch(k),.58,.58,heart);
        }
        box(s+j*2.4,0,y+.34,97,.67,.59,coal);
      }
      if(train) {
        engine(frame(s,19,y+.69,PI/2));
        wagon(frame(s,-2,y+.68,PI/2),true);
        wagon(frame(s,-21,y+.68,PI/2),false);
      } else {
        for(let i=-42;i<43;i+=3)box(s,i,y+.21,1.4,.51,9,log);
      }
    }
    viaduct(2256,37,true);
    viaduct(2992,36,false);

    function railLine(start,end,d) {
      const x=d*44,top=13.4;
      for(let s=start;s<end;s+=12) {
        const n=s+12;
        beam(s-.18,x,top-1,n+.18,x,top-1,9,2,slate);
        for(let j=0;j<6;j++)box(s+2*j,x,top,9,.58,.68,log,tangent(s+2*j),0,-.17);
        for(const k of sides) {
          const rail=x+k*2.6,pier=x+k*4.39;
          beam(s,rail,top+.51,n,rail,top+.51,.45,.43,steel);
          beam(s,pier,top-.82,n,pier,top-.82,.4,1.74,red);
          column(s,pier,top,1.15,coal);
          beam(s,pier,top-10,n,pier,top-1,.69,.69,rust);
          beam(s,pier,top-1,n,pier,top-10,.71,.71,rust);
        }
      }
    }
    function bogie(s,d) {
      // Pitch each car along its own length. The wheels on the uphill
      // axle then sit on the rails as well as those on the downhill axle.
      const angle=tangent(s);
      return frame(s,44*d,14.27,angle,-Math.atan(.185*cos(angle)));
    }
    railLine(2292,2570,1);
    engine(bogie(2337,1));
    for(let i=0;i<5;i++)wagon(bogie(2358+20*i,1),i<3);
    railLine(2884,3209,-1);
    for(let i=0;i<4;i++)wagon(bogie(3106+20*i,-1),i%2===1);
    for(const [s,d] of [[2295,-1],[2370,-1],[2440,-1],[2496,-1],[2910,1],[3072,1]]) {
      shed(s,d,9,s%3?red:log,s===2370||s===3072?'DEPOT':'');
    }

    // Cut through the ridge. Braced cedar ribs cast a sequence of warm
    // silhouettes against the ore seam, with twin lines of bare work lamps.
    const start=2592,end=2844;
    for(const s of [start,end]) {
      for(let i=-3;i<=3;i++) {
        const h=range(22,39);
        rock(s,i*15,42+h*.5,33,h,31,pick(boulder),random());
        rock(s,i*15,41+h*.82,27,h*.42,26,snow,random());
      }
      for(const d of sides) {
        rock(s,d*58,14,39,73,28,slate);
        tree(s-4,d*54,12,42);
      }
    }
    // Give lateral wall launches room over the two underground kickers.
    const ribLift=t=>1.5+Math.max(0,3-.08*abs(t-2645),7-.098*abs(t-2770),4.8-.065*abs(t-2798));
    for(let s=start;s<end;s+=12) {
      const n=s+12,lift=ribLift(s);
      // Use overlapping, level lintels, with their footings cut into the rock.
      box(s+6,0,45+lift,103,13,15,coal);
      for(const d of sides) {
        beam(s-1,d*50,16,n+1,d*50,16,19,67,bark);
        rock(s,d*48,20,range(14,22),range(34,58),23,pick(boulder),range(-.15,.15),range(-.05,.05));
        for(const y of [10,23]) {
          beam(s,d*36.7,y,n,d*36.7,y,.62,.62,steel);
          beam(s,d*36.6,y+.94,n,d*36.6,y+.94,.41,.41,heart);
        }
        box(s,d*36.6,19+lift/2,3,48+lift,3,log);
        box(s,d*36.6,14,3.4,6,3.4,slate);
        box(s,d*36.6,17,3.51,.91,3.54,gold);
        beam(s,d*36.6,33+lift,s,d*25,38+lift,2.2,2.2,heart);
        beam(s,d*19,36+lift,s,d*19,34+lift,.5,.5,coal);
        box(s,d*19,34.2+lift,3.6,1.4,3.6,steel);
        box(s,d*19,33.6+lift,3.8,.55,3.8,lamp,0,0,0,true);
        box(s,d*35.7,21,2.2,2.9,2.6,coal);
        box(s-.2,d*35.67,21,1.5,1.9,3.1,0xffa239,0,0,0,true);
        if((s-start)%36===0)panel(s-2,d*37.5,13,6,2.3,'chevron',lamp,coal,-d*.28);
      }
      box(s,0,37.35+lift,77,2.6,3.2,log);
      box(s,0,38.25+lift,77,.61,3.3,heart);
      for(const j of [-19,0,19])beam(s,j,37+lift,n,j,37+ribLift(n),1.7,1.7,coal);
    }
    sign(start-1.86,0,37.2,23,4,'SCHACHT 9',lamp,coal);

    // Final station. Crossing lights and high water tanks mark the approach.
    for(const [s,d] of [[2390,-1],[2520,1],[2936,1],[3132,1]]) {
      const f=frame(s,d*54,0,tangent(s));
      for(const j of sides)for(const z of sides) {
        f.block(j*5,9,z*5,1.25,30,1.25,log);
        f.line(j*5,5,z*5,-j*5,23,z*5,.74,heart);
        f.line(j*5,5,z*5,j*5,23,-z*5,.74,heart);
      }
      f.block(0,28,0,14,11,14,heart);
      for(let i=0;i<3;i++)f.block(0,24+4*i,0,14.36,.63,14.36,coal);
      f.spire(0,36,0,21,6,21,slate);
      f.spire(0,36.7,0,20,5.5,20,snow);
      f.label(0,28,7.34,13.2,4,'KUPFER',lamp,0x442724);
    }
    for(const [s,d] of [[2326,-1],[2470,1],[2570,-1],[2884,-1],[2981,1],[3025,-1],[3150,1]]) {
      const f=frame(s,39*d,18,tangent(s)-.23*d);
      f.block(0,-10,0,.8,29,.8,coal);
      f.block(0,0,0,8,2.7,1.8,coal);
      for(const j of sides) {
        f.block(0,3.6,0,10,1.1,1,snow,0,.52*j);
        f.block(0,3.6,.52,7,.54,.35,red,0,.52*j);
        f.facet(j*2.24,0,.94,2,2,1,j===d?0xff3229:0x72232b,0,0,0,true);
      }
    }
    for(const d of sides) {
      crowd(3192,d,gold);
      crowd(3234,d,red);
      crowd(3270,d,gold);
    }

    // Only the runout beyond the stop line is closed. Put the clock tower
    // high enough to be seen through the gantry from the final kicker.
    const depot=frame(length+93,0,9);
    depot.block(0,0,0,112,25,18,red);
    for(let i=-5;i<=5;i++) {
      depot.block(i*10,3,9.3,1.3,20,1.25,bark);
      depot.block(i*10,7,9,7,6,.76,coal);
      depot.block(i*10,7,9.53,6,5,.45,lamp,0,0,0,true);
      depot.block(i*10,7,9.9,.45,6,.32,log);
      depot.block(i*10,7,9.9,7,.35,.32,log);
    }
    depot.block(0,13,0,118,2,22,bark);
    depot.block(0,14.4,0,118,.95,22,snow);
    depot.block(0,11,0,20,29,25,heart);
    depot.spire(0,31,0,37,13,37,coal);
    depot.spire(0,32.2,0,36,13,36,snow);
    depot.block(0,40,0,.68,9,.68,coal);
    depot.block(4,43,0,8,4,.28,red);
    depot.facet(0,19,12.9,12,12,1.1,lamp,0,0,0,true);
    arc(depot,0,19,13.2,5.56,16,.91,bark);
    depot.line(0,19,13.7,-2.81,21,13.7,.67,coal);
    depot.line(0,19,13.7,3.8,21,13.7,.67,coal);
    for(let i=0;i<12;i++) {
      const t=TAU*i/12;
      depot.block(4.44*cos(t),19+4.44*sin(t),13.58,1,.28,.19,bark,0,t);
    }
    depot.label(0,9,13,25,4.7,'KUPFERWALD',lamp,coal);
    depot.block(0,.4,12.66,18,11,.59,bark);
    for(let i=-1;i<=1;i++) {
      depot.block(i*5,.4,13,4.45,9,.53,coal);
      depot.block(i*5,.75,13.4,3.8,7.9,.26,glass);
      depot.block(i*5,1.3,13.65,3.91,.54,.27,heart);
    }
    depot.block(0,5.6,14.4,24,.81,4,red);
  }
  if(icon!=='island')return;

  const yellow=0xffd536,pink=0xf2306a,melon=0xff613f,aqua=0x28d9dd;
  const navy=0x143965,marine=0x145e94,foam=0xd4fffa,cobalt=0x2559b1;
  const ice=[0x88ccfa,0xafedff,0xa1dbfc,0xdafbff,0x71c8fc];
  const colors=[melon,yellow,azure,pink];
  const faceIce=[0x319bea,0x2078c1,0x58abdc,0x77d6f1];

  function balloon(s,x,y,tone,trim) {
    const f=frame(s,x,y,tangent(s));
    // Sewn gores on a stepped radial profile, with a bright equatorial
    // stripe. A solid core closes the gaps at the crown and skirt.
    const profile=[[4,1.8],[8,5],[12,7.9],[16,9.5],[20,9.75],[24,8.35],[27,5.6],[28.5,2.4]];
    f.facet(0,18,0,17.4,19,17.4,tone);
    f.facet(0,27,0,11.4,4.4,11.4,trim);
    for(let i=0;i<profile.length-1;i++) {
      const [y0,r0]=profile[i],[y1,r1]=profile[i+1],r=.5*(r0+r1);
      const pitch=Math.atan2(r1-r0,y1-y0);
      for(let j=0;j<12;j++) {
        const t=TAU*j/12;
        const color=i===3?chalk:i===0||i===6||j%3===0?trim:tone;
        f.block(r*sin(t),.5*(y0+y1),r*cos(t),.56*r+.12,Math.hypot(y1-y0,r1-r0)+.38,.67,color,t,0,pitch);
      }
    }
    f.block(0,.1,0,4.4,2.9,4.4,0xb05d32);
    f.block(0,1.5,0,4.7,.45,4.7,yellow);
    f.spire(0,3.8,0,2.1,3.8,2.2,orange,0,0,0,true);
    for(const j of sides)for(const k of sides) {
      f.line(j*2.1,1,k*2.1,j*3.48,10,k*3.48,.19,navy);
    }
  }

  // Festival flags hang from a curved line. The bright start colors recur
  // on the beach, with the snowflake replaced by a sun on the final stage.
  function bunting(s,y) {
    const f=frame(s,0,y);
    for(const d of sides) {
      column(s,d*39,y+6,.86,navy);
      box(s,d*39,y+5,1.3,1.6,1.3,pink);
    }
    const crest=x=>.003*x*x;
    for(let i=0;i<26;i++) {
      const x=-39+3*i;
      f.line(x,crest(x),0,x+3,crest(x+3),0,.14,navy);
      f.spire(x+1.5,crest(x+1.5)-1.5,0,2.94,3.6,.41,colors[i%4],0,PI);
    }
  }
  function snowflake(s,d) {
    const f=frame(s,49*d,24,tangent(s)-d*.26);
    for(const j of sides)f.line(0,0,-1,j*5,-27,-1,1.52,azure);
    f.facet(0,0,0,25,25,4,navy);
    arc(f,0,0,1.25,11.44,12,.87,aqua,true);
    for(let i=0;i<6;i++) {
      const t=TAU*i/6+PI/6,c=cos(t),b=sin(t);
      f.line(0,0,2.38,c*9,b*9,2.38,.83,chalk,true);
      for(const j of sides)f.line(c*4,b*4,2.38,c*6-j*2*b,b*6+j*2*c,2.38,.8,chalk,true);
    }
    f.label(0,-9.6,2.7,17,3.7,'NEVADA',navy,yellow);
  }

  // Faceted ice floes behind the summit arena. Narrow, leaning fins near
  // the crevasse are made of two contrasting faces under a white crust.
  function glacier(s,d,x,height,width) {
    const f=frame(s,d*x,-3,tangent(s)+range(-.17,.17));
    const tilt=range(-.24,.24),c=pick(ice),b=pick(faceIce);
    const dx=-sin(tilt),dy=cos(tilt);
    f.block(height*.45*dx,height*.45*dy,0,width,height*1.14,width*.78,b,0,tilt);
    f.block(height*.78*dx,height*.78*dy,0,width*1.018,height*.47,width*.81,c,0,tilt);
    f.block(height*dx,height*dy,0,width*1.07,1.95,width*.87,chalk,0,tilt);
    f.block(height*.49*dx,height*.49*dy,width*.42,width*.23,height*.62,.81,c,0,tilt-.04);
    f.spire(height*.78*dx+width*.21,height*.83*dy,width*.46,width*.41,height*.64,2.7,c,0,tilt+.14);
  }
  for(const d of sides) {
    for(let s=-22;s<950;s+=range(17,29)) {
      const h=range(42,95),x=d*range(85,123),w=range(36,58),yaw=range(-.45,.45);
      rock(s,x,3,w,h,w,pick(faceIce),yaw);
      rock(s,x,h*.31,w*.96,h*.49,w,pick(ice),yaw);
      rock(s,x,h*.44,w*.67,h*.31,w*.7,chalk,yaw);
    }
    for(let s=-9;s<940;s+=range(15,26)) {
      if(d<0&&s>270&&s<475)continue;
      const scale=s<195?.6:s>723?1.3:1;
      glacier(s,d,range(62,74),range(23,43)*scale,range(10,21));
    }
    const bases=d>0?[143,430]:[212,682,856];
    for(let s=5;s<948;s+=range(12,21)) {
      if(d<0&&s>275&&s<478)continue;
      const width=range(12,18),x=d*range(48,53);
      const cut=bases.some(base=>s>base-38&&s<base+11)?6:0;
      rock(s,x,2-cut,width,range(14,24),17,pick(ice),random());
      rock(s,x,9-cut,width*.83,6.4,13,chalk,random());
      if(s>670&&s<904)cone(s,x,14,13,range(27,45),12,pick(ice),random(),range(-.21,.21));
    }
    for(let i=0;i<3;i++)crowd(24+i*37,d,colors[(i+1+d)%4]);
  }
  balloon(173,-69,24,pink,yellow);
  balloon(298,76,41,yellow,azure);
  balloon(650,-73,43,azure,orange);
  snowflake(143,1);
  snowflake(856,-1);
  bunting(158,36);
  bunting(669,37);

  // The receiving station has a tilted satellite dish with an exposed feed
  // and a set of insulated modules connected to the weather dome.
  function observatory(s,d) {
    const f=frame(s,d*53,13,tangent(s)-d*.26);
    f.block(0,-10,0,26,21,24,marine);
    f.block(0,0,0,28,2,25,navy);
    f.block(0,4,0,24,8,21,yellow);
    f.block(0,4.72,0,24.3,3.61,21.32,navy);
    f.block(0,8.35,0,25,1.2,23,chalk);
    for(let k=-10;k<=10;k+=4) {
      f.block(k,4.7,0,.39,3.8,21.55,azure);
      f.block(0,4.7,k,24.48,3.8,.47,azure);
    }
    f.block(0,1.1,12.58,15.8,3.31,.76,navy);
    f.label(0,1.1,13.07,15,2.7,'POLAR 3',chalk,azure);
    f.facet(-4,10,0,16,16,16,chalk);
    f.facet(-4,10,0,16.3,2,16.3,orange);
    f.block(6.7,15,1,1.9,15,2.2,steel);
    f.spire(6.7,22,1,20,6,20,navy,0,0,-2.16);
    f.spire(6.7,22.5,1.77,20.6,5.1,20.6,chalk,0,0,-2.16);
    for(const j of sides)f.line(6.7+j*8,23,3,6.7,27,9,.27,marine);
    f.facet(6.7,27,9,2,2,2,orange);
    f.block(-10,15,-9,.38,23,.38,navy);
    f.block(-8,25,-9,4,2,.22,melon);
  }
  observatory(212,-1);
  observatory(430,1);
  observatory(682,-1);

  // Broken sea ice and a survey ship, its bow rising above the ice shelf.
  function cutter(s,d) {
    const f=frame(s,67*d,7,tangent(s)-d*.36);
    f.block(0,3,-4,19,14,49,melon);
    for(let i=0;i<6;i++) {
      const w=19-i*2.82,z=21+i*2.02;
      f.block(0,4+i*.52,z,w,15,2.55,melon);
      f.block(0,8+i*.52,z,w+.14,2.4,2.6,chalk);
      f.block(0,11+i*.52,z,w+.36,.75,2.63,navy);
    }
    f.block(0,7,-4,19.36,2.4,49,chalk);
    f.block(0,10.7,-4,20.1,1.5,49,navy);
    f.block(0,15,0,15,8,23,chalk);
    f.block(0,19,2,17,1.4,20,marine);
    f.block(0,21,3,16,3.5,15,navy);
    f.block(0,23,3,18,1,17,chalk);
    f.block(0,23.56,3,18.3,.33,17.1,orange);
    f.block(0,17,-16,9,12,6,orange);
    f.block(0,23,-16,9.1,3,6.1,navy);
    f.block(0,29,1,.6,13,.64,marine);
    f.block(0,33,1,10,.53,.43,steel);
    f.block(2,34.4,1,4,2.1,.46,pink);
    f.facet(-4,24,1,3.8,3.8,3.8,chalk);
    f.label(0,14.2,11.7,12,3.2,'FROST',navy,chalk);
    for(let i=-3;i<=3;i++) {
      f.block(i*2.47,21,10.66,.35,3.5,.51,chalk);
      f.block(0,14.5,i*3.16,15.1,2.5,1.92,marine);
      f.block(0,8.9,i*5,19.2,1.97,1.84,navy);
    }
    for(const j of sides) {
      f.line(j*9,12,13,j*9,24,17,.74,navy);
      f.line(j*9,24,17,j*7,16,20,.34,steel);
      f.facet(j*9.1,14,-3,3.6,3.5,12,yellow);
      f.line(0,35,1,j*8.6,12,-19,.23,navy);
    }
  }
  cutter(368,-1);
  for(let s=286;s<466;s+=12) {
    beam(s-.3,-62,3,s+12.3,-62,3,42,7,aqua);
    for(let i=0;i<4;i++) {
      const x=-range(42,56);
      rock(s+i*3,x,7,range(4,11),range(2,5.8),range(3,8),i%2?foam:chalk,random());
    }
  }

  // A pair of bright cable cars crosses the glacier high above the riders.
  function lift(s) {
    for(const d of sides) {
      const f=frame(s,45*d,0);
      for(const j of sides) {
        f.line(j*6,-9,0,j*2.3,49,0,1.4,steel);
        for(let i=1;i<=5;i++) {
          const x=5-.44*i;
          f.line(j*x,8*i,0,-j*(x-.44),8*i+8,0,.63,marine);
        }
      }
      f.block(0,48,0,8,2.3,23,yellow);
      for(const k of sides) {
        f.block(0,49.5,k*9,7,1.5,3.6,navy);
        f.block(0,50.4,k*9,6,.45,3.7,orange,0,0,0,true);
      }
    }
    for(const k of sides) {
      const u=s+k*9,pos=k*16;
      // Each cable lands on the end of the horizontal crossbar, even
      // when the road below has already turned sharply away from it.
      for(const d of sides)beam(u,d*45+center(s)-center(u),49.8+.185*(u-s),u,pos,44,.24,.24,navy);
      const f=frame(u,pos,37);
      f.block(0,5.2,0,.82,4,.72,steel);
      f.block(0,6.7,0,4.7,.87,1.4,navy);
      f.block(0,0,0,10,7,6,k===1?melon:yellow);
      f.block(0,.4,0,10.1,3.5,6.1,navy);
      f.block(0,3.43,0,10.6,.74,6.36,chalk);
      f.block(0,-3.41,0,8,.92,5.76,marine);
      for(let x=-4.5;x<=4.5;x+=3)f.block(x,.55,0,.33,4,6.25,chalk);
      f.print(0,-2.18,3.1,7,1.45,'chevron',chalk,azure);
    }
  }
  lift(530);
  lift(789);

  // Crystal grotto. The surface above the launch and catch zones is lifted
  // with the ramp, including a margin for the depth of the fractured slabs.
  const entrance=948,exit=1572;
  const roof=s=>{
    let h=28+1.9*(1+sin(s/28));
    for(const [lip,,,rise] of course.ramps) {
      // A diagonal takeoff can carry a rider from the outer lane into
      // the centre. Raise every rib over the first 36 m of the flight.
      const distance=Math.max(0,abs(s-lip-19)-17);
      h=Math.max(h,35+.38*rise-.265*distance);
    }
    return h;
  };
  function vault(s) {
    const h=roof(s),sealed=s<1158||s>1206;
    const depth=Math.max(0,Math.min(1,(s-1170)/86,(1470-s)/88));
    const tint=(a,b)=>{
      const channel=k=>Math.round((a>>k&255)*(1-depth)+(b>>k&255)*depth);
      return (channel(16)<<16)|(channel(8)<<8)|channel(0);
    };
    const dark=tint(0x0d3975,0x241755),mid=tint(0x135b9e,0x3c42ad);
    const side=tint(0x187bbe,0x693cbd),light=tint(0x36b6eb,0x7d86fd);
    const glow=tint(0x77fefa,0xd4a0ff);
    // Overlapping planar facets behind the hanging ice leave a short
    // opening to the sky above the fork halfway through the cave.
    if(sealed) {
      box(s,0,h+17,102,18,18,dark,0,.026*sin(s),-.18);
      for(let j=-1;j<=1;j++) {
        const x=29*j+range(-5,5);
        rock(s,x,h+14,range(31,43),range(15,21),range(24,30),j===0?dark:mid,range(-.34,.34),range(-.13,.13));
        const l=range(10,17),w=range(3,8);
        cone(s,x,h+l*.5,w,l,w,pick([side,mid,light]),random(),PI+range(-.23,.23));
      }
      const seam=t=>21*sin(t/31)+6*cos(t/9);
      if(s!==exit&&s!==1152) {
        const x=seam(s),nx=seam(s+12),y=h+4.4,ny=roof(s+12)+4.4;
        beam(s,x,y,s+12,nx,ny,2.1,1.3,side);
        beam(s,x,y-.66,s+12,nx,ny-.66,.42,.42,glow,true);
        beam(s,x,y,s-2,x-3,y+8,.72,.74,mid);
        if(s%36===0) {
          beam(s,x,y,s-6,x-10,y+1.6,.46,.43,light,true);
          beam(s-6,x-10,y+1.6,s-3,x-16,y+7,.28,.31,glow,true);
        }
      }
    }
    for(const d of sides) {
      const x=d*52,level=11+4*sin(s/26+d);
      box(s,x,17,19,64,18,dark,tangent(s));
      rock(s,d*49,15,range(16,21),range(40,61),23,pick([mid,side,mid]),random()*.29,range(-.04,.04));
      rock(s,d*50,0,24,28,21,light,range(-.2,.2));
      if(!sealed)glacier(s,d,65,58,18);
      for(let j=0;j<3;j++) {
        const l=range(14,32),u=s+range(-5,5);
        const dx=d*range(40.4,45.1),w=range(4.2,7.5);
        cone(u,dx,7+l*.5,w,l,w,pick([side,light,mid]),random(),-d*range(.03,.25));
        if(sealed) {
          const tip=h+range(1,7),r=range(9,18);
          cone(u,d*range(29,40),tip+r*.5,w,r,w,pick([mid,side,light]),random(),PI+range(-.21,.21));
        }
      }
      if(s!==exit) {
        // Splits in the ice carry the light from the central fissure.
        const end=11+4*sin((s+12)/26+d);
        beam(s,36.8*d,level,s+12,36.8*d,end,.86,.89,light);
        beam(s,36.42*d,level,s+12,36.42*d,end,.22,.21,glow,true);
        beam(s,36.8*d,level,s-2,42*d,level+3,.52,.52,side);
      }
      if((s+d*12)%36===0) {
        const f=frame(s,d*41,8,tangent(s)-d*.2);
        for(let i=-1;i<=1;i++) {
          const height=range(9,22);
          f.spire(i*2.7,.5*height,1,5.25,height,4.7,i?light:glow,0,-.17*i);
          f.spire(i*2.7,.56*height,2.6,.87,height*.8,.79,foam,0,-.17*i,0,true);
        }
      }
    }
  }
  for(let s=entrance;s<=exit;s+=12)vault(s);

  function iceMouth(s,direction) {
    for(let i=-4;i<=4;i++) {
      const h=range(28,57),x=i*13;
      rock(s,x,43+.5*h,36,h,36,pick(faceIce),random());
      rock(s,x,43+.89*h,33,h*.59,37,chalk,random());
      for(let j=0;j<3;j++) {
        const tip=roof(s)+2+range(0,8),l=range(13,25);
        cone(s-direction*12,x+j*4,tip+l/2,7,l,8,pick(ice),random(),PI+range(-.22,.22));
      }
    }
    for(const d of sides) {
      rock(s,d*64,18,44,86,40,pick(faceIce));
      for(let j=0;j<6;j++) {
        const n=s-direction*range(6,23);
        glacier(n,d,range(57,73),range(36,64),range(8,15));
      }
    }
  }
  iceMouth(entrance,1);
  iceMouth(exit,-1);

  // Beyond the cave one bank alternates between a sand bar and open surf.
  // Leave stretches of low horizon between the landmarks, so the change
  // from a confined tunnel to the open water is felt directly on exit.
  const coast=0x13babc,deepSea=0x0489b7,sand=0xffce84,ochre=0xc68a43;
  const frond=[0x12824b,0x24ad58,0x1d9553,0x45b941,0x72cc40];
  const shore=(s,d)=>s<1700||s>2310||
    (d<0?s>1850&&s<2150:s<1880||s>2090&&s<2250);
  for(const d of sides)for(let s=1585;s<length+124;s+=16) {
    const n=s+16;
    box(s,d*100,1.9,113,10,19,coast,0,0,-.183);
    for(let i=0;i<5;i++) {
      const t=range(s,n),x=d*range(53,114);
      box(t,x,7.14,range(1.7,7),.12,range(.2,.48),i%2?aqua:foam,0,0,-.183,true);
    }
    if(shore(s,d)) {
      beam(s-.3,d*55,3.8,n+.3,d*55,3.8,31,9.1,sand);
      for(let j=0;j<3;j++) {
        const x=d*range(43,54);
        rock(s+j*5,x,6.6,range(8,14),range(5,9),13,j===0?0xffe7a9:sand,random());
      }
    } else {
      beam(s-.25,d*47,3,n+.25,d*47,3,14,9,0x48dfd5);
      beam(s,d*40,7.48,n,d*40,7.43,1.4,.51,foam);
    }
  }

  // A breaking wave drawn as a rolled sheet, with a bright lip and spray.
  function surf(s,d) {
    const foamLine=[0x087cad,0x0d99bc,0x23c6c6,0x31d8cf,0x71eddf,foam,chalk];
    for(let q=0;q<7;q++) {
      const a=q*.397;
      const shape=j=>{
        const swell=1-j*j/9;
        return [s+j*8,d*(54+j+(6+2*swell)*cos(a)),6.2+11*sin(a)*swell];
      };
      for(let j=-3;j<3;j++) {
        const width=4.8-.17*j*j;
        beam(...shape(j),...shape(j+1),width,width,foamLine[q]);
      }
    }
    for(let i=0;i<15;i++) {
      const t=range(-18,18),x=d*range(44,52),r=range(1.2,4.3);
      rock(s+t,x,18-.011*t*t+range(-1.5,2.4),r*1.6,r,r*1.68,chalk,random());
      box(s+t,x,range(19,24),.4,.6,.41,foam,0,random());
    }
  }
  surf(1730,-1);
  surf(1840,-1);
  surf(1950,1);
  surf(2078,1);
  surf(2222,-1);
  surf(2293,1);

  function palm(s,d,x,height) {
    const f=frame(s,d*x,8,tangent(s)+range(-.55,.55));
    const bend=d*range(-3,4),drift=range(-3.7,3.7);
    for(let i=0;i<5;i++) {
      const t=i*.2,r=t+.2;
      f.line(bend*t*t,height*t-1.6,drift*t,
        bend*r*r,height*r-1.42,drift*r,1.94-.24*i,i%2?0xa35f37:0x834326);
    }
    for(let i=0;i<8;i++) {
      const a=TAU*i/8+range(-.08,.08),r=range(8,11.8);
      const u=cos(a),z=sin(a),h=height+range(.4,2.6);
      const peak=h+range(0,3),color=pick(frond);
      f.line(bend,height-1.6,drift,bend+u*r*.32,h,drift+z*r*.32,1.33,color);
      f.line(bend+u*r*.32,h,drift+z*r*.32,bend+u*r*.67,peak,drift+z*r*.67,2.19,color);
      f.spire(bend+u*r*.87,peak-1.8,drift+z*r*.87,2.63,7.6,3.6,color,-a,-2.17);
    }
    for(let i=-1;i<=1;i++)f.facet(bend+i*.66,height-1.6,drift+.6,1.3,1.8,1.32,i?0x733822:ochre);
  }
  for(const [s,d] of [[1618,1],[1652,-1],[1690,1],[1776,1],[1840,1],
      [1865,-1],[1948,-1],[2016,-1],[2109,1],[2138,-1],[2177,1],[2245,1],
      [2326,-1],[2346,1],[2380,-1],[2420,1],[2450,-1],[2518,1],[2524,-1]]) {
    palm(s,d,53,range(15,22));
    palm(s+11,d,62,range(19,28));
    if(s%3===0)palm(s-8,d,58,range(12,17));
  }

  // Hot pink and gold beach umbrellas sit behind racks of striped boards.
  function parasol(s,d) {
    const f=frame(s,44*d,9,tangent(s));
    f.block(0,.52,0,.49,9,.49,ochre);
    f.spire(0,5.25,0,10,3.6,10,pick(colors));
    f.spire(0,5.83,0,7.9,2.68,7.9,chalk);
    f.spire(0,6.53,0,4.9,1.75,4.9,yellow);
    for(const j of sides) {
      f.block(j*2.7,.1,0,2.3,.51,4.12,chalk);
      f.block(j*2.7,1,-2,2.3,2.91,.54,melon,0,0,-.58);
    }
  }
  for(let s=1610;s<2400;s+=26)for(const d of sides) {
    if(shore(s,d)&&abs(s-(d>0?2220:1692))>23)parasol(s,d);
  }
  function beachTower(s,d) {
    const f=frame(s,d*52,12.5,tangent(s)-d*.37);
    for(const j of sides)for(const k of sides) {
      f.block(6*j,-3,6*k,.82,14,.82,ochre);
      f.line(6*j,-6,6*k,-j*6,2,6*k,.56,ochre);
    }
    f.block(0,2,0,17,.92,16,ochre);
    f.block(0,5,0,11,6.2,11,melon);
    f.block(0,6.7,0,11.3,2.7,11.3,marine);
    f.block(0,8.35,0,16,.91,15,chalk);
    f.block(0,8.91,0,16,.32,15,aqua);
    for(let j=-5;j<=5;j+=2.5)f.block(j,6.71,0,.22,2.9,11.42,chalk);
    f.label(0,4.14,5.79,10.5,2.38,'SURF',chalk,marine);
    f.block(4,12,0,.3,7,.3,ink);
    f.block(6.6,14,0,5.2,2.7,.2,yellow);
    arc(f,-5.7,3.9,7.72,1.46,12,.57,chalk);
    for(let i=-1;i<=1;i++) {
      const x=6.9+i*2.3;
      f.facet(x,1,7.5,2.7,11,.95,[yellow,pink,aqua][i+1],0,-.18);
      f.block(x,1.34,8.07,2.27,.68,.17,chalk,0,-.18);
    }
  }
  beachTower(1612,-1);
  beachTower(1820,1);
  beachTower(1912,-1);
  beachTower(2156,1);
  beachTower(2347,-1);

  function lighthouse(s,d) {
    const f=frame(s,57*d,8,tangent(s)-d*.29);
    f.facet(0,-2,0,31,14,32,0x57737d);
    for(let i=0;i<6;i++) {
      const r=6.9-i*.61;
      for(let j=0;j<10;j++) {
        const a=TAU*j/10;
        f.block(r*sin(a),3+5*i,r*cos(a),.75*r,5.08,.67,i%2?melon:chalk,a,0,-.121);
      }
      f.block(0,3+5*i,r+.37,1.26,2.2,.46,navy,0,0,-.121);
    }
    f.block(0,31,0,12,1.43,12,navy);
    f.block(0,34,0,7,5.6,7,0xfff6a4,0,0,0,true);
    for(const j of sides)for(const k of sides)f.block(3.55*j,34,3.55*k,.36,6,.36,marine);
    f.spire(0,38,0,14,4.75,14,melon);
    f.block(0,41,0,.36,5,.36,ink);
    f.block(2,42.38,0,4,1.92,.17,pink);
    for(const j of sides) {
      f.block(0,33.2,j*5.7,12,.25,.25,navy);
      f.block(j*5.7,33.2,0,.25,.25,12,navy);
      for(let i=-5;i<=5;i+=2.5) {
        f.block(i,32,j*5.7,.16,2.5,.16,navy);
        f.block(j*5.7,32,i,.16,2.5,.16,navy);
      }
    }
  }
  lighthouse(1748,1);

  // The multicolor spinnakers are narrow slats with a gently bowed profile.
  function yacht(s,d,paint) {
    const f=frame(s,72*d,7,tangent(s)-d*.38);
    f.facet(0,.6,0,15,7,33,chalk);
    f.facet(0,1.36,0,15.2,4.8,33.4,marine);
    f.facet(0,3.1,-3,10,4,15,chalk);
    f.block(0,18,0,.56,31,.56,navy);
    f.block(0,6,0,20,.43,.84,navy);
    f.line(0,32,0,0,3.7,13,.15,navy);
    for(let i=0;i<20;i++) {
      const scale=1-i/20,y=6.9+i*1.29;
      f.block(-4.9*scale,y,-1,9.74*scale,1.38,.38,i%8<3?paint:chalk);
      f.block(6.4*scale,y,1+2.8*sin(PI*scale),12.8*scale,1.43,.57,i%7<3?yellow:paint);
    }
    f.block(2.1,33,0,4.22,1.68,.22,paint);
  }
  yacht(1796,-1,pink);
  yacht(1926,1,azure);
  yacht(2051,1,melon);
  yacht(2195,-1,azure);
  yacht(2286,-1,pink);

  // Curved kites carry a saturated patch of the festival palette over
  // the sea. Their tethers are kept on the open-water side of the bank.
  function kite(s,d,color) {
    const f=frame(s,59*d,36,tangent(s)-d*.2);
    for(let i=0;i<16;i++) {
      const t=PI*(i+.5)/16,x=13*cos(t),y=9*sin(t);
      f.block(x,y,0,2.95,1.2,6,i%4===0?chalk:color,0,t-PI/2,-.37);
      f.line(x,y-1,-3,x,y+1,3,.32,navy);
      if(i%4===1)f.line(x,y,0,d*2,-16,1,.1,marine);
    }
    f.line(d*2,-16,1,d*3,-27,4,.13,marine);
    f.facet(d*3,-26,4,10,3.8,4,yellow);
    f.facet(d*3,-24.3,4,2.5,2.5,1.6,pink);
  }
  kite(1884,1,pink);
  kite(2275,-1,orange);

  // The wheel has two rims with alternating laced spokes, an offset pair
  // of support legs and colorful hanging cars, each with a lit roof.
  function ferris(s,d) {
    const f=frame(s,d*74,36,tangent(s)-d*.38);
    const count=24,r=27;
    for(const k of sides) {
      f.line(-16,-37,6*k,0,0,4*k,2.3,marine);
      f.line(16,-37,6*k,0,0,4*k,2.3,azure);
      f.line(-12,-27,6*k,12,-27,6*k,1.9,chalk);
      arc(f,0,0,k*2,r,count,1.24,k>0?pink:marine);
      arc(f,0,0,k*2,r-2.7,count,.47,k>0?yellow:chalk);
    }
    for(let i=0;i<count;i++) {
      const t=i*TAU/count,u=(i+.5)*TAU/count;
      const x=r*cos(t),y=r*sin(t),ax=(r-2.7)*cos(u),ay=(r-2.7)*sin(u);
      f.line(0,0,0,x,y,0,i%2?.38:.66,i%2?chalk:azure);
      f.line(x,y,-2,x,y,2,.81,navy);
      f.line(x,y,2,ax,ay,2,.46,chalk);
      f.block(ax,ay,2.5,.87,.87,.81,lamp,0,t,0,true);
      if(i%2!==0)continue;
      const color=colors[i/2%4];
      for(const k of sides)f.line(x,y,k*2,x,y-3.6,k*2,.4,marine);
      f.block(x,y-4,0,5.7,2.55,4,color);
      f.block(x,y-2.4,0,5.56,1.65,3.84,navy);
      f.block(x,y-1.42,0,6.17,.77,4.52,chalk);
      f.block(x,y-4.1,2.07,2.72,.69,.19,chalk);
    }
    f.facet(0,0,0,13,13,10,pink);
    f.facet(0,0,4.66,9,9,3,yellow);
    f.block(0,-29,0,37,8,19,melon);
    f.block(0,-24.8,0,38,.78,21,chalk);
    f.print(0,-26.2,10,36,3.25,'crowd',chalk,0x17296b);
  }
  ferris(2098,-1);

  // The terraced resort is a single landmark between an open-water curve
  // and the fairground. Curved cantilever balconies look out over the bay.
  function hotel(s,d) {
    const f=frame(s,d*88,7,tangent(s)-d*.37);
    for(let i=0;i<3;i++) {
      const width=22,x=(i-1)*21,levels=i===1?10:6,z=i===1?6:0;
      f.block(x,-5,z,width,18,24,0xffcb95);
      for(let j=0;j<levels;j++) {
        const y=j*4.3;
        f.block(x,y+1.9,z,width,4.1,20,0xffcdae);
        f.block(x,y+2,z,width+.18,2.8,20.23,marine);
        for(let l=-8;l<=8;l+=4)f.block(x+l,y+2,z+10.2,.48,3.8,.47,chalk);
        f.block(x,y,z,width+1,.78,25,chalk);
        f.block(x,y+.48,z,width+1.04,.35,25.25,i===1?pink:aqua);
      }
      const top=4.3*levels;
      f.block(x,top,z,width+1,1.16,25,chalk);
      f.block(x,top+1.3,z,width+1,1.44,25,pink);
      f.block(x,top+3,z,16,3,14,0xffe7ac);
      if(i===1)f.label(x,top+3,z+12.6,22,6,'SOL',chalk,pink);
    }
  }
  hotel(1957,-1);

  // Beach sound systems. Warm spotlights, speaker stacks, outriggers,
  // and a second tier of spectators raised above the sand.
  function speaker(f,x,y,z) {
    f.block(x,y,z,8.5,18,6,navy);
    f.block(x,y,z+3.1,8,17.4,.74,ink);
    for(const k of sides) {
      f.facet(x,y+4.3*k,z+3.49,7.88,7.88,.9,steel);
      arc(f,x,y+4.3*k,z+3.9,3.28,12,.31,k===1?pink:aqua,true);
      f.facet(x,y+4.3*k,z+3.9,3.7,3.7,1.41,ink);
    }
    f.block(x,y+9.5,z,8.6,1.2,6.2,pink);
    for(let i=-1;i<=1;i++)f.block(x+2.6*i,y+9.9,z+3.15,1.69,1.69,1.41,yellow,0,0,0,true);
  }
  function stage(s,d,title) {
    const f=frame(s,59*d,10,tangent(s)-d*.29);
    f.block(0,-8,0,36,20,12,marine);
    f.block(0,7,0,29,12,8,pink);
    f.print(0,5,4.18,26,6.3,'crowd',chalk,0x17296b);
    f.label(0,10.36,4.25,22,4,title,chalk,marine);
    f.block(0,13,0,32,.8,13,yellow);
    for(const k of sides) {
      speaker(f,k*16,9,4);
      f.line(0,22,-1,k*14,13,-1,1.72,pink);
      f.line(0,21,0,k*13,13,0,.68,aqua,true);
    }
  }
  stage(1692,-1,'SURF');
  stage(2220,1,'PLAYA');
  bunting(1807,44);
  bunting(2266,42);
  balloon(1902,-95,46,orange,yellow);
  balloon(2361,76,38,yellow,pink);
  for(const d of sides) {
    for(let j=0;j<4;j++)crowd(2376+42*j,d,colors[(j+1+d)%4]);
  }

  // At the finish the sun on the stage is built of colored strips instead
  // of a billboard. Side speakers and surfboards frame the runout.
  const final=frame(length+85,0,10);
  final.block(0,-7,0,114,17,18,navy);
  final.block(0,2,0,111,3,19,aqua);
  for(const j of sides) {
    speaker(final,24*j,11,7);
    speaker(final,34*j,11,5);
    final.print(42*j,6,10,22,7,'crowd',chalk,0x17296b);
    for(let n=0;n<3;n++) {
      const x=(40+6*n)*j,angle=-j*(.15+.16*n);
      final.facet(x,12,0,8,33,3,colors[n],0,angle);
      final.block(x+6*sin(angle),6,1.58,7.4,2.1,.61,chalk,0,angle);
    }
  }
  for(let i=-9;i<=9;i++) {
    const w=3.64*Math.sqrt(99-i*i);
    final.block(0,18.3+1.82*i,1,w,1.67,4,i>4?yellow:i>0?0xffac20:i>-4?melon:pink,0,0,0,true);
  }
  for(let n=0;n<15;n++) {
    const t=(n+1)*PI/16,c=cos(t),b=sin(t);
    final.line(21*c,18+21*b,1,25*c,18+25*b,1,1.7,yellow,true);
  }
  final.label(0,11,6,42,7.6,'PLAYA NEVADA',chalk,pink);
  final.print(0,4.9,6.1,41,4.4,'checker',yellow,ink);
}

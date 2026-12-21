// Nordfjord at night and the high alpine pass at sunset. All distances in
// metres along the run. Only the two ribbons of scenery outside the banks
// are solid. Crossings are suspended high above even the launch trajectories.
export function SnowHighlands(a) {
  const {course, box, cone, rock, beam, panel, sign, random} = a;
  const {center, tangent, length} = course;
  const night = course.index === 2;
  const {cos, sin, atan, atan2, hypot, abs, PI} = Math;
  const tau = 2*PI, sides = [-1,1];
  const range = (lo,hi) => lo + (hi-lo)*random();
  const pick = list => list[Math.floor(random()*list.length)];
  const snow = 0xfffaff, frost = 0xb9d7f0, slate = 0x536179, steel = 0x93a3ba;
  const navy = 0x15233c, coal = 0x272038, garnet = 0x7d1d39;
  const ember = 0xff6327, red = 0xff1934, brass = 0xf39d37;
  const gold = 0xffbf55, cream = 0xffecad, white = 0xf8fdff;
  const teal = 0x008d9f, jade = 0x16e7ba, mint = 0x7affcc;
  const front = (s,d,yaw=.65) => -atan(tangent(s))-d*yaw;

  // Model details use a level floor and a shared origin regardless of a bend
  // or the 18.5% fall line. Local coordinates are right, up and downhill.
  function frame(s,x,y,yaw=0,k=1) {
    const ca = k*cos(yaw), sa = k*sin(yaw), cx = center(s)+x;
    function pt(i,j,l) {
      const along = i*sa+l*ca;
      return [s+along,cx+i*ca-l*sa-center(s+along),y+k*j+.185*along];
    }
    const block = (i,j,l,w,h,z,c,lit=false,roll=0,pitch=0,turn=0) =>
      box(...pt(i,j,l),k*w,k*h,k*z,c,yaw+turn,roll,pitch,lit);
    const bar = (i,j,l,u,v,t,r,c,lit=false) => beam(...pt(i,j,l),...pt(u,v,t),r*k,r*k,c,lit);
    const jewel = (i,j,l,r,c) => rock(...pt(i,j,l),k*r,k*r,k*r,c,0,0,0,true);
    const plaque = (i,j,l,w,h,text,ink,paper,turn=0) =>
      sign(...pt(i,j,l),k*w,k*h,text,ink,paper,yaw+turn);
    const print = (i,j,l,w,h,pattern,ink,paper,turn=0) =>
      panel(...pt(i,j,l),k*w,k*h,pattern,ink,paper,yaw+turn);
    return {pt, block, bar, jewel, plaque, print};
  }

  // Spaced whorls leave a thin shadow under each cap of snow. Distant
  // groves share two broader silhouettes for the same outline at speed.
  function spruce(s,d,x,h,far=false) {
    const width = h*range(.33,.51), w = d*x;
    const dark = night ? pick([0x0b2548,0x0b394a,0x174455]) : pick([0x312c4a,0x303955,0x1f384a]);
    const mist = night ? pick([0x4a78a4,0x699ec7,0x326987]) : pick([0x998eae,0xc3b5cc,0xecceda]);
    const base = far ? -5 : range(1,6);
    const yaw = range(0,tau), drift = range(-.06,.06);
    if (!far) box(s,w,base-3,.038*h,18,.038*h,0x463349);
    for(let i=0;i<(far?2:3);i++) {
      const r = width*(1-.18*i), size = h*(far?.77:.46-.018*i);
      const b = base+(far?.34:.27)*h*i;
      const angle = drift*(i+1);
      cone(s,w,b+size*.5,r,size,r,dark,yaw+.4*i,angle);
      if(!far) {
        const cover = range(.55,.95);
        cone(s,w,b+size*(1.04-.5*cover),r*cover,size*cover,r*cover,mist,yaw+.4*i+.27,angle+.07);
      }
    }
  }

  function birch(s,d,x,k) {
    const {bar,jewel} = frame(s,x*d,7,front(s,d,.53),k);
    bar(0,-17,0,.61,9,.2,.77,0x849ab9);
    bar(.61,9,.2,-.26,14.4,0,.46,frost);
    bar(-.26,14.4,0,.42,17.92,0,.24,frost);
    for(let i=0;i<5;i++) {
      const side = i%2?1:-1;
      const y = 2.4*i+2, w = (6-.6*i)*side, l = range(-2,2);
      bar(.34,y,.12,w,y+4,l,.39,frost);
      bar(w,y+4,l,w*.92,y+6.6,l+.41,.22,frost);
      bar(w*.62,y+2.55,l*.62,w*.46,y+6.5,l,.25,frost);
      bar(w*.48,y+5.88,l,w*.74,y+7.82,l,.17,frost);
      if(i%2) jewel(w*.61,y+2.32,l,.65,cream);
    }
  }

  function banner(s,d,y,color) {
    const {block,bar} = frame(s,39*d,y,front(s,d,.85));
    block(0,-(y+7)/2,0,.24,y+15,.24,steel);
    block(0,.35,0,.42,.55,.42,white,true);
    block(d*1.65,-2,0,3.35,4,.21,color,true);
    block(d*4.82,-2,.54,3.29,4,.17,color,true,0,0,-.335*d);
    block(d*1.65,-3.3,-.13,3.35,.34,.09,snow,true);
    block(d*4.82,-3.3,.42,3.29,.34,.09,snow,true,0,0,-.335*d);
    block(d*6.37,-(y+7)/2,1.08,.24,y+15,.24,steel);
    block(d*6.37,.35,1.08,.42,.55,.42,white,true);
    bar(0,-4,0,0,-8,0,.38,color,true);
  }

  function floodlight(s,d,h,small=false) {
    const {block,bar,jewel} = frame(s,41*d,h,front(s,d,.72),small?.63:1);
    const size = small ? 40 : h+8;
    for(const i of sides) {
      bar(i*1.72,-size,0,i*.7,-2,0,.52,slate);
      bar(i*.7,-3,0,i*3,-1,0,.32,steel);
      block(i*3.65,0,-.08,.24,4.92,1.3,night?teal:garnet);
    }
    for(let i=0;i<5;i++)
      bar((i%2?-1:1)*(.75+i*.17),-3.5-i*4,0,(i%2?1:-1)*(.92+i*.17),-7.5-i*4,0,.23,steel);
    block(0,0,0,7.2,5.1,1.1,navy);
    for(let i=-2;i<=2;i++) for(let j=-1;j<=1;j++)
      block(1.33*i,1.48*j,-.67,1.13,1.27,.53,j<0?0xc0faff:white,true,0,.23);
    block(0,-2.66,-.2,7.8,.34,1.36,night?mint:ember,true);
    jewel(0,3,0,.72,red);
  }

  // A timber roof with a contrasting exposed truss and a band of warm
  // square windows is visible from both the approach and the aerial camera.
  function chalet(s,d,x,y,k,house) {
    const {block,bar,jewel} = frame(s,x*d,y,front(s,d,.58),k);
    const roof = pick([0x183154,0x326079,0x802945]);
    block(0,-8,0,13,35,11,house);
    block(0,10,0,8.4,4,10.94,house);
    block(0,12.4,0,4.2,2,10.94,house);
    for(const i of sides) {
      block(i*3.87,11.31,0,10.14,1.2,13,roof,false,-.68*i);
      block(i*3.9,12.05,0,10.22,.93,13.3,snow,false,-.68*i);
      bar(0,14.4,-6.59,i*7.9,8.02,-6.59,.48,cream,true);
      for(const j of sides) {
        block(i*6.44,2,j*5.45,.52,12.3,.52,frost);
      }
      for(let j=-1;j<=1;j++) block(i*6.52,6,j*3.47,.12,2.4,1.78,gold,true);
    }
    block(0,8.29,-5.7,13.8,.44,.72,coal);
    block(0,3.66,-6.28,14,.63,2.38,roof);
    block(0,4.82,-7.39,14,.24,.22,cream,true);
    for(let i=-3;i<=3;i++) block(i*2.2,4.3,-7.41,.2,1.3,.22,roof);
    for(let i=-2;i<=2;i++) {
      block(i*2.58,6,-5.56,1.85,2.51,.21,random()<.23?night?teal:slate:gold,true);
      block(i*2.58,6,-5.74,.19,2.55,.16,house);
    }
    if(k>1.16) {
      block(0,10.67,-5.58,2,2,.22,cream,true,PI/4);
      for(const i of sides) {
        bar(i*3.1,8.52,-5.62,0,12.88,-5.62,.31,0xb16846);
        bar(i*5.79,4,-5.8,i*3.8,1.88,-5.8,.27,brass);
        block(i*3.9,1.54,-5.66,2.42,2.86,.22,gold,true);
      }
    } else jewel(0,10.67,-5.57,2.23,cream);
    block(-4.2,13.8,2,1.37,6,1.37,house);
    block(-4.2,16.7,2,1.75,.41,1.75,snow);
  }


  // A cut crystal above the start judges and the Nordic village. Draw the
  // branches with the same bars so the six arms read at a long distance.
  function snowflake(model,x,y,z,r,color) {
    for(let i=0;i<6;i++) {
      const t = i*PI/3, u = sin(t)*r, v = cos(t)*r;
      model.bar(x,y,z,x+u,y+v,z,r*.092,color,true);
      for(const d of sides)
        model.bar(x+.53*u,y+.53*v,z,x+.76*u+d*.24*v,y+.76*v-d*.24*u,z,.075*r,color,true);
    }
    model.jewel(x,y,z-.12,r*.43,white);
  }

  function jury(s,d,k) {
    const model = frame(s,55*d,8,front(s,d,.53),k);
    const {block,bar,plaque,jewel} = model;
    block(0,-5,0,9,39,9,navy);
    for(const i of sides) {
      bar(i*3,-16,0,i*12,18,0,1.63,slate);
      bar(i*3,-16,-4.71,i*11,15,-4.71,.57,jade,true);
      block(i*8,22,0,1.28,24,1.28,steel);
      block(i*8,26,-.64,.42,14,.32,jade,true);
    }
    block(0,12,0,25,1.64,13,teal);
    block(0,16.3,0,21,7.3,11,slate);
    block(0,16.6,-5.62,21,3.8,.22,gold,true);
    for(let i=-5;i<=5;i++) block(2*i,16.6,-5.86,.31,4.2,.36,navy);
    block(0,19.5,0,26,1.5,14,navy);
    block(0,20.2,0,26.35,.76,14.4,snow);
    block(0,19.33,-7.21,26.3,.46,.49,mint,true);
    plaque(0,11.67,-6.69,23,4,'NORDFJORD',mint,navy);
    block(0,30,0,12,18,1.45,navy);
    block(0,30,0,16,16,1.33,teal,false,PI/4);
    block(0,30,-.31,15.2,15.2,1.06,navy,false,PI/4);
    snowflake(model,0,30,-1.16,7.7,mint);
    jewel(0,42,0,1.35,red);
  }

  // Bents of laminated timber climb around the stands in a wave. Each
  // pavilion faces the local tangent so the gaps open towards the forest.
  function gallery(s,d,n) {
    const trim = night?mint:red;
    for(let i=0;i<n;i++) {
      const k = s+i*20, arc = sin(PI*(i+.5)/n);
      const h = 16+5*arc, w = hypot(20,20*tangent(k));
      const {block,print,bar,plaque} = frame(k,d*39,8,front(k,d,PI/2));
      block(0,-7,7,w,17,14,navy);
      block(0,.1,0,w,.37,.75,trim,true);
      for(let j=0;j<3;j++) {
        const y = 2+j*3.35;
        block(0,y-1.6,2.1+j*3.6,w,4.5,4.2,0x542a37);
        print(0,y+1.12,-.14+j*3.6,w-.3,3.15,'crowd',trim,navy);
        block(0,y-.57,-.28+j*3.6,w,.33,.41,j?gold:snow,true);
      }
      for(const v of sides) {
        const x = v*(w*.5-.55);
        bar(x,0,12,x,h-1,6,.86,0xb36a40);
        bar(x,8,9,x,h-2,-1,.54,brass);
        block(x,h,7,.66,.76,19,steel,false,0,-.17);
      }
      block(0,h,7,w-.36,.82,18.3,0x7f3347,false,0,-.17);
      block(0,h+.64,7,w-.2,.6,18.56,snow,false,0,-.17);
      block(0,h-1.47,-2.14,w+.1,.87,.34,trim,true);
      block(0,h-1.97,-1.91,w-.3,.22,.35,cream,true);
      if(i%3===1) plaque(0,h-3.68,-1.09,w*.9,3.6,night?'POLAR':'ALPIN',white,night?teal:garnet);
      else print(0,h-2.94,-1.12,w*.9,2,'checker',trim,navy);
    }
  }

  // Curving strings of festival lights at the front of the valley and
  // beside the lake. Heavy posts on the bank take the sagging cables.
  function garland(s,high,lamps) {
    const n = 24;
    for(const d of sides) {
      box(s,d*43,(high-6)/2,1.08,high+20,1.08,slate);
      beam(s,d*41,11,s,43*d,high+4,.56,.56,teal);
      box(s,43*d,high+7,1.37,.66,1.37,gold,0,0,0,true);
    }
    let prev;
    for(let i=0;i<=n;i++) {
      const u = 2*i/n-1;
      const p = [s,43*u,high-6+11*u*u];
      if(prev) beam(...prev,...p,.17,.17,navy);
      prev = p;
      if(i===n/2) {
        snowflake(frame(s,0,p[2]-2),0,0,0,4.2,lamps[0]);
      } else if(abs(u)>.1) {
        const drop = i%2?1.46:3;
        const tint = lamps[i%lamps.length];
        box(s,p[1],p[2]-.5*drop,.14,drop,.14,navy);
        box(s,p[1],p[2]-drop,1,1,.95,tint,.64,.785,0,true);
      }
    }
  }

  function slalom() {
    // Tall points on the outside of successive slalom bends alternate
    // with broad stands. Leave gaps on the inside for views into the wood.
    gallery(47,1,7);
    gallery(228,-1,5);
    gallery(363,1,5);
    gallery(594,-1,4);
    jury(149,-1,1.08);
    jury(533,1,.83);
    garland(271,53,[mint,white,gold]);
    garland(310,55,[white,jade,gold]);
    for(const d of sides) {
      for(let i=0;i<9;i++) {
        const s = 28+i*79+(i%2?6:0);
        floodlight(s,d,28+.5*(i%3)*5,i%3===2);
        banner(s+34,d,i%2?17:20,(d>0)===(i%2>0)?jade:red);
      }
      for(let i=0;i<55;i++)
        spruce(range(-22,727),d,range(74,114),range(23,47),true);
      for(let i=0;i<39;i++) {
        const s = range(14,716);
        if(d>0 ? s<176 || s>329 && s<564 : s>115 && s<341 || s>568 && s<674) continue;
        spruce(s,d,range(50,67),range(14,34));
      }
    }
  }

  // Ribbon inrun, with its own local truss and a flattened take-off. The
  // two ski hills run in opposite directions across the hillside.
  function skiJump(s,d,span,height) {
    const x = d*54, k = Math.sign(span);
    const y = t => 13+height*(1-t)**1.37 + 4.5*t**8;
    const pos = (t,i,j) => [s+t*span,x+i,y(t)+j];
    const pod = frame(s,x,y(0),front(s,d,.29));
    pod.block(0,0,0,16.9,4,14,navy);
    pod.block(0,5,0,15,7,10,0x77243c);
    pod.block(0,5,-5.22,15.2,3.8,.51,gold,true);
    pod.block(0,9,0,18,1,13,snow);
    pod.block(0,8.35,-6.5,18,.48,.36,mint,true);
    for(let i=-3;i<=3;i++) pod.block(2.42*i,5,-5.6,.38,4,.37,navy);
    pod.plaque(0,0,-7.12,15,3.65,k>0?'N 90':'K 120',navy,mint);
    for(const i of sides) {
      pod.block(i*7.55,3,2,.34,31,.34,steel);
      pod.jewel(i*7.55,18.3,2,.93,red);
    }
    const n = 16;
    for(let i=0;i<n;i++) {
      const t = i/n, next = (i+1)/n;
      const spanBar = (u,h,w,b,c,lit=false) => beam(...pos(t,u,h),...pos(next,u,h),w,b,c,lit);
      spanBar(0,-.7,10.26,1.4,snow);
      for(const side of sides) {
        const rail = side*5;
        spanBar(rail,1,.47,2,teal);
        spanBar(rail,2.1,.62,.34,mint,true);
        spanBar(rail,-4.6,.78,.85,navy);
        beam(...pos(t,rail,i%2?-4.6:-.58),...pos(next,rail,i%2?-.58:-4.6),.61,.61,steel);
        if(i%4===0) {
          const [z,w,h] = pos(t,rail,-1);
          box(z,w,(h-11)/2,1.62,h+11,1.62,slate);
          beam(z,w,h-3,z,x-rail,-5,.82,.82,teal);
          box(z,w,h-7,1.88,2,1.88,jade,0,0,0,true);
        }
      }
    }
    // A visible underside and a striped, elevated lip.
    box(...pos(1,0,-2.62),11,4.52,1,navy);
    panel(s+span+k*.56,x,y(1)-2.62,10.9,3.8,'checker',cream,red);
  }

  function clocktower(s,d) {
    const model = frame(s,d*52,11,front(s,d,.48));
    const {block,bar,jewel} = model;
    const wood = 0x952f32;
    block(0,-9,0,14,32,14,wood);
    block(0,9,0,9.3,15,9.3,0xba5c42);
    block(0,18,0,7,9,7,wood);
    for(let i=0;i<3;i++) {
      const y = [5.4,15,22][i], r = [13.5,9.2,6.65][i], h = [7,7,19][i];
      const roof = (radius,lift,c) =>
        cone(...model.pt(0,y+h/2+lift,0),radius*2,h,radius*2,c,PI/7);
      roof(r,0,navy);
      roof(r-.43,1.04,snow);
      for(const side of sides) {
        const size = [7.05,4.73,3.61][i], floor = y-(i?2.36:3.72);
        block(0,floor,side*size,size*1.71,2.73,.19,gold,true);
        block(side*size,floor,0,.19,2.73,size*1.71,gold,true);
        for(let l=-2;l<=2;l++) {
          block(size*.36*l,floor,side*(size+.1),.3,3.1,.3,wood);
          block(side*(size+.1),floor,size*.36*l,.3,3.1,.3,wood);
        }
      }
    }
    block(0,40,0,.34,12,.34,brass);
    jewel(0,46,0,1.26,gold);
    for(let j=0;j<2;j++) {
      block(0,11.68,-6.32,7.4,7.4,3.8,wood,false,PI*j/4);
      block(0,11.68,-8.33,6.28,6.28,.32,cream,true,PI*j/4);
    }
    bar(0,11.68,-8.58,.25,14.18,-8.58,.43,coal);
    bar(0,11.68,-8.58,2,10.46,-8.58,.48,coal);
    jewel(0,11.68,-8.83,.76,ember);
  }

  function winterWood() {
    const roofs = [0x993441,0x784053,0x71322c,0x315377];
    skiJump(820,1,110,36);
    skiJump(1190,-1,-104,46);
    clocktower(1316,1);
    garland(1288,51,[gold,cream,red,cream]);
    for(const [s,d,k] of [[789,-1,1.21],[883,-1,.91],[922,-1,1.42],[956,-1,1.14],
      [1032,1,.95],[1068,1,1.33],[1149,1,1.07],[1226,-1,1.15],[1268,1,1.2],
      [1359,1,1.2],[1396,1,1],[1422,-1,.91],[1466,-1,1.04]])
      chalet(s,d,53,8,k,pick(roofs));
    for(const d of sides) {
      for(let s=723;s<1500;s+=range(7,11))
        spruce(s,d,range(82,110),range(25,49),true);
      for(let s=718;s<1494;s+=range(9,17)) {
        const open = d>0 ? (s>785 && s<948 || s>1015 && s<1090 || s>1220 && s<1413)
                         : (s>855 && s<973 || s>1059 && s<1235);
        if(open) {
          spruce(s,d,range(68,79),range(17,29),true);
        } else {
          spruce(s,d,range(47,64),range(16,35));
          if(random()<.66) spruce(s+6,d,range(54,73),range(23,43));
        }
      }
      for(let s=733;s<1500;s+=range(42,72)) {
        const h = range(16,21);
        const {block,bar} = frame(s,38*d,h,front(s,d,.6));
        block(0,-15,0,.39,31,.39,0x783c39);
        bar(0,-2,0,-2.6*d,1,0,.31,0xb4703c);
        block(-1.32*d,.9,0,3.3,.32,.32,0xc9793d);
        block(-2.51*d,-.16,0,1.18,1.84,1.18,cream,true);
        block(-2.51*d,-1.13,0,1.53,.29,1.53,navy);
      }
      for(let s=746;s<1500;s+=range(32,64))
        birch(s,d,range(46,52),range(.59,1.14));
    }
  }

  // A red and chalk-white seamark above the wind-scoured outer shore.
  // Pairs of crossed squares give the octagonal tower its tapered steps.
  function beacon(s,d) {
    const {block,bar,jewel,pt} = frame(s,52*d,0,front(s,d,.53));
    const drum = (y,h,r,c) => {
      for(let j=0;j<2;j++) block(0,y,0,r,h,r,c,false,0,0,j*PI/4);
    };
    drum(.25,23,14,slate);
    drum(11.45,1,15,snow);
    for(let i=0;i<5;i++) {
      const w = 12-.97*i, y=15+i*6;
      drum(y,6.11,w,i%2?snow:red);
      block(0,y,-.5*w,1.86,3.54,.56,navy);
      block(0,y,-.5*w-.32,1.18,2.77,.2,i%2?teal:cream,true);
    }
    drum(42,1.44,12,navy);
    drum(43.2,1.19,7.36,garnet);
    block(0,46.4,0,5.63,5.2,5.63,cream,true);
    jewel(0,46.2,0,8.35,white);
    for(let i=0;i<12;i++) {
      const p=i*tau/12, q=(i+1)*tau/12;
      block(6.56*sin(p),43.58,6.56*cos(p),.32,2.16,.32,red);
      bar(6.56*sin(p),44.58,6.56*cos(p),6.56*sin(q),44.58,6.56*cos(q),.32,red,true);
      if(i%2===0) block(4.2*sin(p),46.3,4.2*cos(p),.36,5.8,.36,navy);
    }
    drum(49.31,.91,9.12,garnet);
    cone(...pt(0,52.74,0),12.5,6.56,12.5,red);
    block(0,56.2,0,.39,6.5,.39,brass);
    jewel(0,59,0,1.45,red);
  }

  // The illuminated longboat is a stage frozen into the lake. An upswept
  // sheer, overlapping shield row and dragon stem sit below the curved sail.
  function longboat(s) {
    const model = frame(s,76,0,front(s,1,1.19),1.08);
    const {block,bar,jewel} = model;
    const wood = 0x983722;
    const rim = i => 10.8+7.7*(abs(i)/7)**3;
    for(let j=-7;j<=7;j++) {
      const x = 4*j, h = rim(j), z = 5.3-3.85*(abs(j)/7)**2;
      block(x,h*.5-5,0,4.08,h+10,z*2,wood);
      block(x,h,0,4.3,.75,z*2+.72,brass);
      if(j<7) bar(x,h,-z-.31,x+4,rim(j+1),-(5.61-3.85*(abs(j+1)/7)**2),.37,gold,true);
      if(abs(j)<7) {
        const c = j%2?jade:gold;
        for(let l=0;l<2;l++) {
          const yaw = l*PI/4;
          block(x,h-1.6,-z-.22,3.35,3.35,.49,brass,false,yaw);
          block(x,h-1.6,-z-.63,2.91,2.91,.37,j%2?teal:garnet,false,yaw);
        }
        jewel(x,h-1.6,-z-.93,1.12,c);
        bar(x+.72,h+.42,-z,x+3.1,h-8.5,-z-7.5,.28,brass);
      }
    }
    for(const d of sides) {
      const points=[[24,14],[29,19],[29.5,23],[27,25.8],[29,28.6],[32.2,27.2]];
      for(let j=1;j<points.length;j++) {
        const [u,v] = points[j-1], [x,y] = points[j];
        bar(u*d,v,0,x*d,y,0,2.74,wood);
        bar(u*d,v,-1.43,x*d,y,-1.43,.34,gold,true);
      }
      jewel(30.58*d,28.39,-1.6,1.49,gold);
      bar(26*d,27,0,24.45*d,31,0,1.45,brass);
      bar(0,47,0,25.4*d,16,0,.18,cream);
      bar(18*d,40,0,17*d,11,-4,.23,brass);
    }
    block(0,31,0,.92,47,.92,wood);
    block(0,41,0,39.6,.9,.9,brass);
    for(let j=-4;j<=4;j++) {
      const z = -1.49+.08*j*j, yaw = .04*j;
      block(3.96*j,29.3,z,4.08,22.8,.51,j%2?0xebe4b8:0xe32d34,true,0,0,yaw);
      block(3.96*j,40.5,z-.34,4.12,.94,.18,garnet,false,0,0,yaw);
      block(3.96*j,18.3,z-.34,4.12,.85,.18,garnet,false,0,0,yaw);
    }
    block(0,29.3,-2,14.4,14.4,.42,navy,false,PI/4);
    snowflake(model,0,29.3,-2.36,7.65,gold);
    block(3.92,51,0,8.25,4,.34,mint,true);
    jewel(0,54.32,0,1.34,cream);
  }

  function lodge(s) {
    const model = frame(s,0,4);
    const {block,bar,plaque,print} = model;
    block(0,0,0,103,30,18,0x854633);
    block(0,17,0,46,16,21,0x813134);
    block(0,25.2,0,50,1,22.4,snow);
    block(0,24.3,0,50,1.3,22.3,navy);
    block(0,18.5,-10.7,46,6,.41,navy);
    plaque(0,18.5,-11.03,39,5.33,'NORDUFER',cream,navy);
    for(const d of sides) {
      block(37*d,6,-9.41,28,21,.93,navy);
      print(37*d,6,-10,28,20,'windows',gold,navy);
      block(37*d,16,0,30,1,20.5,snow);
      bar(0,39,-12,28*d,21,-12,.57,cream,true);
      block(14*d,30,0,35,1.8,24,garnet,false,-d*.573);
      block(14*d,31,0,35,1.33,24.5,snow,false,-d*.573);
      block(41*d,24,0,13,16,14,garnet);
      block(41*d,24,-7,11,3.1,.42,gold,true);
      cone(s,41*d,45,21,22,21,snow);
      for(let i=0;i<4;i++) block((36.35+i*3.1)*d,24,-7.24,.53,4,.54,0x71322c);
    }
    for(let i=-5;i<=5;i++) block(3.7*i,8,-10.68,2.67,9,.54,gold,true);
    block(0,27,-11.48,18,14,1.35,garnet);
    snowflake(model,0,29,-12.56,5.4,mint);
  }

  function lakeside() {
    // The lee shore follows a wide crescent. Slabs and broken ice stand
    // above the blue surface, with pools of warm light at the fishermen's huts.
    beacon(1630,-1);
    longboat(1840);
    clocktower(2071,-1);
    for(const [s,d,k] of [[1528,1,1.18],[1561,1,.96],[1602,1,1.39],[1687,-1,.88],
      [1726,-1,.93],[1922,1,1.04],[1975,-1,1.26],[2012,-1,.96],[2120,-1,1.3]])
      chalet(s,d,54,9.42,k,pick([0x993441,0x225661,0x71404e]));
    for(const d of sides) {
      for(let s=1495;s<length+53;s+=range(12,21)) {
        const bay = d<0 ? s>1554 && s<1712 || s>1945 : s>1755 && s<1905;
        const x = range(53,76);
        const h = bay?range(2,9):range(7,24);
        rock(s,d*x,-2,24,2*h,19,0x4ea0bb,range(-1,1),d*.2);
        rock(s,d*(x+1),h-4,17,7,17,0xd3faff,range(0,2),-d*.28);
        for(let j=0;j<3;j++)
          rock(s+j*2,d*range(80,134),-3.89,range(12,24),range(2,6),range(9,24),frost,range(0,3));
      }
      for(let s=1505;s<length+42;s+=range(14,32)) {
        if(d>0 ? (s>1620&&s<1980) : (s>1520&&s<1980)) continue;
        spruce(s,d,range(63,80),range(19,38));
      }
      for(let s=1507;s<length;s+=54) {
        if(d>0 && s>1788 && s<1870) continue;
        const {block,bar} = frame(s,41*d,15,front(s,d));
        block(0,-11,0,1,29,1,0x522536);
        block(0,-3.3,0,1.16,2,1.16,red);
        block(0,0,0,1.16,2,1.16,snow);
        block(0,3.6,0,1.46,2,1.46,gold,true);
        bar(-1.51,4.67,0,1.51,4.67,0,.59,navy);
      }
      gallery(2162,d,5);
      floodlight(2150,d,33);
      floodlight(2258,d,37);
    }
    garland(2043,50,[mint,white,gold]);
    garland(2102,54,[cream,mint,white]);
    lodge(length+106);
  }


  // Gipfelsturm. The near ridges alternate between the two sides. A snowy
  // shoulder below each outcrop keeps the red route markers in silhouette.
  const basalt = [0x514160,0x514860,0x745572,0x593e58,0x6a587c];
  const chalk = [0xffe6e2,0xeccde0,0xf5ebff,0xd4c9e8];
  function ridge(s,d,h,r) {
    const x = 56+r*.52+h*.083;
    const c = pick(basalt), top = pick(chalk);
    const yaw = range(-.47,.47), tilt = range(-.13,.14);
    rock(s,x*d,h*.32,r,h*1.35,r*1.21,c,yaw,tilt);
    rock(s,d*x-h*.52*tilt,h*.82,r*.87,h*.31,r,top,yaw,tilt*1.12);
    for(let i=0;i<4;i++) {
      const along = (i-1.5)*.37*r;
      const y = h*range(.34,.9), b = range(.31,.67)*r;
      const w = d*(x+range(-.17,.23)*r);
      rock(s+along,w,.27*y,b,1.58*y,.86*b,pick(basalt),yaw+.52,tilt);
      rock(s+along,w-y*.64*tilt,.9*y,.84*b,y*.34,.71*b,top,yaw+.48,.24*tilt);
    }
    // Narrow splintered faces interrupt the large facets of the ridge.
    for(let i=0;i<6;i++) {
      const z = s+r*(i-2.5)*.182, height = h*range(.34,.88);
      const lean = -d*range(.06,.27), w = d*(54+r*.1+.15*height);
      const w2 = w-.5*height*sin(lean);
      rock(z,w,.36*height,r*.34,height*1.46,r*.38,pick(basalt),yaw+.38,lean);
      cone(z,w2,.94*height,r*.34,height*.52,r*.33,top,yaw-.43,lean);
      rock(z,w-d*4,height*.32,r*.2,height*.23,r*.41,top,yaw,.24*d);
    }
    rock(s,d*(52+r*.54),0,r*.86,h*.46,r*1.3,top,yaw,d*.14);
  }

  function stationDish(s,d) {
    const host = frame(s,62*d,7,front(s,d,.66));
    const {block,bar,plaque,jewel} = host;
    block(0,-7,0,29,30,18,0x77809b);
    block(0,6,-9.2,29.3,4,.54,coal);
    for(let i=-5;i<=5;i++)
      block(i*2.52,6,-9.6,2.1,2.53,.4,i%3?cream:0x5290c9,true);
    block(0,8.2,0,31,1,20,snow);
    block(0,9,0,31,.84,20.2,red,true);
    plaque(0,10.38,-10.17,18,3.54,'ALPIN 04',white,garnet);
    block(0,14,0,12,10,10,navy);
    for(const i of sides) {
      bar(i*11,8,2,i*4,25,2,2,steel);
      bar(i*11,8,-2,i*4,25,-2,1.26,red,true);
    }
    // Parabolic ribs and concentric rails. The antenna points above the
    // racing line, with its receiver suspended out in front on three stays.
    const tip = .56, y = 31, rim = 14.8;
    const point = (r,a) => {
      const v = sin(a)*r, z = 5*(1-(r/rim)**2);
      return [cos(a)*r,y+v*cos(tip)-z*sin(tip),v*sin(tip)+z*cos(tip)];
    };
    for(let j=0;j<4;j++) block(0,y-1.7,3.41,17,17,.8,0x9b94bc,false,j*PI/8,-tip);
    for(let i=0;i<24;i++) {
      const a = i*tau/24, b = (i+1)*tau/24;
      const end = point(rim,a);
      bar(...point(0,a),...point(9,a),.45,snow);
      bar(...point(9,a),...end,.64,frost);
      bar(...end,...point(rim,b),.88,i%6<3?red:snow,true);
      bar(...point(11.8,a),...point(11.8,b),.45,steel);
      if(!(i%8)) bar(...end,0,y+7,-12,.34,coal);
    }
    bar(0,y-1.8,3,0,y+7,-12,.82,slate);
    jewel(0,y+7,-12,2.91,red);
    for(let i=0;i<5;i++) {
      block(16,12+i*4,5,.59,4,.59,i%2?white:red,true);
      block(16,14+i*4,5,4-i*.64,.22,.21,slate);
    }
    jewel(16,31,5,1.13,red);
  }

  function cabin(s,x,y,turn,main) {
    const {bar,block,jewel} = frame(s,x,y,turn);
    const paint = main ? red : 0xe8992e;
    block(0,-1.7,0,.78,3.8,.78,slate);
    block(0,-3.92,0,10.5,1.04,5.9,coal);
    block(0,-6.5,0,9.82,4.4,5.48,0x252341);
    block(0,-9,0,10.31,2,5.74,paint,true);
    block(0,-10.07,0,9.48,.61,5.19,garnet);
    for(let i=-2;i<=2;i++)
      block(i*1.88,-6.13,-2.83,1.58,2.76,.21,i%3?0x477696:0x82b9de);
    for(const d of sides) {
      block(0,-8,d*2.93,10.31,.53,.2,cream,true);
      block(d*4.77,-6,0,.52,3.42,5.75,paint,true);
      block(d*5.11,-6.13,0,.13,2.77,4.8,0x365679);
      bar(0,-1,0,d*2.65,-3.61,0,.32,slate);
      jewel(d*4.32,-8.84,-2.95,.7,gold);
    }
  }

  function cableway(s,angle,lift) {
    const {pt,block,bar,jewel} = frame(s,0,lift,angle);
    const y = u => u*u*.0032;
    for(const d of sides) {
      const x = d*84, h = y(x);
      block(x,h*.5-48,0,3.5,h+96,4,slate);
      block(x,h,0,3.7,2.2,22,navy);
      block(x,h+1.4,0,3.9,.53,22.4,snow);
      for(const i of sides) {
        bar(x,h-12,0,x,h,9.9*i,1.32,steel);
        bar(x,h-50,6*i,x,h,0,1.32,steel);
        jewel(x,h+2.5,9.7*i,.99,red);
      }
    }
    for(const i of sides) {
      const p = i*8;
      for(let j=-12;j<12;j++)
        bar(j*7,y(j*7),p,j*7+7,y(j*7+7),p,.48,coal);
      for(let j=-1;j<1;j++) {
        const u = j*71+33+i*15;
        cabin(...pt(u,y(u),p),angle,j===0);
      }
    }
  }

  function rescue(s,d) {
    const pad = frame(s,d*60,21,front(s,d,.65));
    const {block,bar,jewel,plaque} = pad;
    block(0,-1.5,0,31.5,2.9,23,slate);
    block(0,.1,0,31.8,.39,23.2,0xfbbe54);
    for(let i=0;i<2;i++) block(0,.36,0,17,.23,17,coal,false,0,0,PI*i/4);
    plaque(0,-1.75,-11.66,18.75,3.2,'ALPIN AIR',white,garnet);
    for(const i of sides) for(const j of sides) {
      block(i*10,-19,j*7,1.86,36,1.86,slate);
      bar(i*10,-3,j*7,-i*10,-36,j*7,.82,garnet);
      bar(i*10,-3,j*7,i*10,-36,-j*7,.82,garnet);
      jewel(14.86*i,.78,10.72*j,1.04,ember);
    }
    // Compact rescue helicopter: curved canopy, engine and skids. The
    // blades are parked along the diagonal, away from the access gantry.
    const yaw = front(s,d,.49);
    const body = frame(...pad.pt(1,.48,-2.1),yaw,1.25);
    for(const i of sides) {
      body.block(-1,.35,i*1.87,9,.31,.32,coal);
      body.bar(-4,.32,i*1.87,-5,.92,i*1.87,.32,coal);
      for(const j of sides) body.bar(-1+2.8*j,.35,1.87*i,-1+2.8*j,1.8,i,.36,coal);
    }
    rock(...body.pt(-1.5,4.4,0),14,8,7.8,ember,yaw,0,.08,true);
    rock(...body.pt(-4.2,5.37,0),9.2,5.98,7.4,0x153955,yaw);
    body.block(.25,7.1,0,5.45,1.41,3,slate);
    body.block(-1,4.68,-3,3.1,2.43,.71,0x173654);
    body.block(-1,4.66,-3.53,.26,2.47,.3,white,true);
    body.block(0,2.88,-2.73,6,.45,.45,white,true);
    body.bar(1,4,0,12,5.5,0,1.93,ember,true);
    body.bar(10.68,4.3,0,13.43,8.48,0,1.76,white,true);
    body.jewel(13.45,8.48,0,.87,red);
    body.block(11.75,5.4,-1.25,.36,5,.31,coal,false,.82);
    body.block(11.75,5.4,-1.25,.36,5,.31,coal,false,-.75);
    body.block(0,8.55,0,.48,2,.48,coal);
    for(let j=0;j<2;j++) body.block(0,9.49,0,19,.24,.68,coal,false,0,0,.28+PI*j/2);
    body.jewel(0,9.86,0,1.06,cream);
  }

  function summit() {
    stationDish(154,-1);
    cableway(224,-.22,57);
    cableway(964,.28,59);
    rescue(730,1);
    for(const [s,d,h,r] of [[115,1,55,59],[212,1,84,66],[346,-1,110,71],
      [406,-1,76,45],[520,1,111,76],[643,1,76,61],[718,-1,69,66],[822,-1,112,74],
      [982,1,66,54],[1148,1,92,88]])
      ridge(s,d,h,r);
    for(const d of sides) {
      for(let i=0;i<20;i++) {
        const s = 27+i*59;
        if(i%2 || d<0) banner(s,d,i%2?17.9:21,red);
        for(let l=0;l<3;l++) {
          const y = range(5,16);
          rock(s+17*l,d*range(53,61),y*.27,range(16,24),y*1.84,range(16,26),
            l===1?pick(basalt):pick(chalk),range(-.7,.7),d*.32);
        }
      }
      for(let s=331;s<1195;s+=range(22,58)) {
        if(d>0 && s>660 && s<780) continue;
        spruce(s,d,range(51,68),range(15,27));
        if(random()<.63) spruce(s+11,d,range(48,64),range(12,21));
      }
    }
  }


  // Railway structures are built in one level frame. Timber sleepers,
  // signals, vehicles and wires stay on the tracks as the race drops away.
  function railway(model,half,catenary=true) {
    const {block,bar} = model;
    block(0,-.8,0,2*half,1.6,9,slate);
    for(const i of sides) {
      block(0,0,i*4.27,2*half,.82,1.17,snow);
      block(0,.61,i*1.95,2*half,.41,.38,coal);
      block(0,.88,i*1.95,2*half,.16,.51,frost);
    }
    for(let i=-half+1;i<half;i+=2.6)
      block(i,.31,0,1.1,.38,5.94,0x513343);
    if(!catenary) return;
    for(let i=-half+6;i<half;i+=32) {
      block(i,6,3.8,.47,14,.62,coal);
      block(i,12,.87,.49,.59,7.15,slate);
      bar(i,8.16,4,i,11.86,-1,.27,slate);
    }
    block(0,11.7,0,2*half,.23,.24,coal);
  }

  function train(model,count,service=false) {
    const {block,bar,print,plaque,jewel} = model;
    const paint = service ? 0xf6a027 : 0xe82039;
    for(let i=0;i<count;i++) {
      const x = (i-(count-1)*.5)*24.1, cab = i===0;
      block(x,2,0,24.3,1.57,5.94,coal);
      block(x,5.82,0,23.5,6.53,6.78,paint,true);
      block(x,9.24,0,23.54,.59,6.84,snow);
      block(x,9.71,0,19,.49,5.65,navy);
      for(const d of sides) {
        block(x,4.27,d*3.43,23.36,.63,.15,snow,true);
        block(x,6.44,d*3.42,23.46,3.33,.12,coal);
        if(cab) {
          print(x+2.55,6.44,d*3.58,15.2,2.6,'vents',slate,navy);
          block(x-8.28,6.67,d*3.52,4.45,2.71,.21,0x6291ab);
          block(x-10.61,4.35,d*3.56,2,1.13,.22,cream,true);
        } else {
          for(let j=-3;j<=3;j++) block(x+3.09*j,6.53,3.52*d,2.6,2.55,.18,
            (j+2*i)%5?cream:0x84a4c4,true);
          block(x+9.32,5.42,d*3.64,3.31,5.3,.27,paint,true);
          block(x+9.32,6.09,d*3.83,1.64,2.23,.22,navy);
        }
        for(const j of sides) block(x+7.86*j,1.73,d*2.7,4.26,1.72,.94,navy);
      }
      if(cab) {
        block(x-11.81,6.55,0,.33,3,6.38,0x213452);
        for(const j of sides) jewel(x-12,4.29,j*2.56,1.2,cream);
        if(!service) plaque(x+2.4,6.41,-3.69,14.6,2.84,'GIPFELBAHN',white,garnet);
      }
      if(!(i%2)) for(const j of sides)
        bar(x,11.71,0,x+3.4*j,9.69,0,.25,navy);
    }
  }

  // Stone arch across the ridge. The curve is shallow in the middle to
  // leave a broad opening above the entire width of the previous jump.
  function viaduct(s) {
    const yaw = -atan(tangent(s)), model = frame(s,0,61,yaw);
    const {block,bar,jewel} = model;
    railway(model,125);
    train(model,7);
    const ochre = 0x996c69, umber = 0x654054;
    block(0,-2.62,0,250,3.48,10,umber);
    const arch = x => -6-.0076*x*x-.0000023*x**4;
    for(const d of sides) {
      block(0,-2.16,d*5.15,250,.49,.44,0xffdb9c,true);
      for(let j=-10;j<10;j++) {
        const x = 5*j, z = arch(x), w = arch(x+5);
        // Keep the keystone joints normal to the tangent of the arch.
        const tilt = atan2(w-z,5);
        const size = hypot(5,w-z);
        if(d>0) block(x+2.5,(w+z)/2,0,size+.18,3.92,9.37,j%2?ochre:0xad837d,false,tilt);
        bar(x,z-1.42,d*4.71,x+5,w-1.42,d*4.71,.64,frost);
        if(j%2===0 && abs(j)<10)
          block(x,(z-2)/2,d*3.25,2.35,-z-1,2.24,ochre);
      }
      for(const x of [51,82,113]) {
        block(d*x,-45,0,10.64,86,10.61,umber);
        block(d*x,-9,0,13,13,13,ochre);
        block(d*x,-4.76,0,14.22,2.38,13.2,frost);
        block(d*x,-20,0,11.28,1.48,11.27,ochre);
        for(const j of sides) bar(d*x,-24,0,d*x+j*13,-4,0,3.61,ochre);
        jewel(d*x,-4.6,-6.8,1.83,gold);
      }
      abutment(model,d,125,yaw);
    }
  }

  function abutment(model,d,end,yaw) {
    tunnel(...model.pt(end*d,0,0),yaw-d*PI/2);
    for(let i=0;i<3;i++) {
      const z = i*22-20, top = i===1?60:34;
      rock(...model.pt((end+32)*d,-24,z),65,top*2+96,55,basalt[2*i],yaw);
      rock(...model.pt((end+32)*d,top+16,z),57,29,53,chalk[i],yaw);
    }
  }

  function tunnel(s,x,y,yaw) {
    const {block,bar,plaque,jewel} = frame(s,x,y,yaw);
    block(0,-22,5,27,83,10,slate);
    block(0,4.5,-.3,16,11,1,0x191c30);
    for(const i of sides) {
      block(9*i,4.51,-.89,2,11,1.8,frost);
      block(12*i,9,1,2,25,5,navy);
      jewel(12*i,21.46,0,.93,red);
    }
    for(let i=0;i<12;i++) {
      const a=i*PI/12, b=(i+1)*PI/12;
      const x=9*cos(a), y=9*sin(a), u=9*cos(b), v=9*sin(b);
      bar(x,10+y,-.91,u,10+v,-.91,2.35,i%2?frost:steel);
      block(.49*(x+u),9.9+.25*(y+v),-.44,2.55,(v+y)*.5+.81,1.11,0x191c30);
    }
    block(0,20.44,1,29,1.64,10,snow);
    plaque(0,20.5,-4.17,16.3,3.4,'PASS 7',cream,navy);
  }

  function highLine() {
    // At this traverse a constant-level train line gradually emerges from
    // under the snow and enters the mountainside above the next corner.
    const yaw = -atan(.41);
    const model = frame(1667,59,25,yaw-PI/2);
    const {block,bar,pt} = model;
    railway(model,132);
    train(model,3,true);
    for(let i=-132;i<=132;i+=22) {
      block(i,-38,0,4.6,73,6.9,0x884559);
      block(i,-5,0,6.42,7,9,0xc08681);
      if(i<132) {
        bar(i,-15,0,i+11,-2.2,0,2.58,0x875566);
        bar(i+22,-15,0,i+11,-2.2,0,2.58,0x875566);
      }
    }
    block(0,-2.2,0,264,2.66,8.3,coal);
    block(0,-2.17,-4.3,264,.63,.41,red,true);
    const [s,x,y] = pt(-132,0,0);
    tunnel(s,x,y,yaw);
    ridge(s+23,1,82,65);
  }

  function passBridge(s) {
    // An open Warren truss makes the second crossing lighter than the
    // stone viaduct. Double rails and raised walkways carry the eye across.
    const yaw = -atan(tangent(s)), model = frame(s,0,48,yaw);
    const {block,bar,jewel,plaque} = model;
    railway(model,118,false);
    block(0,-1.86,0,236,1.84,10.27,0x503047);
    for(const d of sides) {
      block(0,1,d*5.8,236,1,1,garnet);
      block(0,16,d*5.8,236,1.35,1.09,garnet);
      block(0,16.88,d*5.8,236,.56,1.39,snow);
      for(let i=0;i<20;i++) {
        const x = (i-10)*11.8, z = d*5.8;
        bar(x,i%2?16:1,z,x+11.8,i%2?1:16,z,1.31,red);
        if(i%2) {
          if(d>0) block(x,16,0,1.31,1,11.5,garnet);
          block(x,8.55,z,.5,14,.47,slate);
          jewel(x,17.74,z,1.1,ember);
        }
      }
      for(const i of [55,105]) {
        block(i*d,-37,0,8.8,69,11,slate);
        block(i*d,-6,0,12,8,12,navy);
        bar(i*d,-30,0,(i-15)*d,-2,0,3.25,steel);
        bar(i*d,-30,0,(i+15)*d,-2,0,3.25,steel);
      }
      plaque(d*38,4,-6.56,26,4.82,'HOCHALPEN',white,garnet);
      abutment(model,d,118,yaw);
    }
  }

  function pass() {
    viaduct(1390);
    highLine();
    passBridge(2258);
    ridge(1526,-1,88,67);
    ridge(2113,-1,75,68);
    for(const d of sides) {
      for(let s=1219;s<2468;s+=79) {
        if(s<1570 || s>1776 || d<0) banner(s,d,17.8,red);
        for(let i=0;i<4;i++) {
          const z = s+i*18;
          if(d>0 && z>1510 && z<1840) continue;
          spruce(z,d,range(46,67),range(15,35));
          if(i%2) spruce(z+3,d,range(75,95),range(25,41),true);
        }
      }
      chalet(1930+d*44,d,59,10,1.35,d<0?0x8b3748:0x4e566e);
      chalet(2044+d*26,d,57,9,.95,0x8b523f);
    }
    for(let s=1482;s<1770;s+=14)
      spruce(s,1,range(83,116),range(28,48),true);
  }


  // Faulted gneiss. Long, dark fractures alternate with snow collected on
  // the narrow ledges. Short modules follow the two blind turns separately.
  function cliff(s,d,height) {
    const yaw = front(s,d,PI/2);
    const {block,pt} = frame(s,55*d,0,yaw);
    const fault = range(-.44,.44);
    block(0,(height-34)*.5,26,52,height+34,29,0x443650);
    for(let i=-1;i<=1;i++) {
      const along = i*13;
      const h = height*range(.8,1.26), dip = range(-.13,.13);
      const turn = range(-.17,.23), width = range(16,25);
      block(along,.34*h,8,width,h*1.41,23,pick(basalt),false,dip,0,turn);
      block(along-h*.66*sin(dip),h*1.03,8,width+.6,6,24,pick(chalk),false,dip,0,turn);
      rock(...pt(along,.34*h,2),width,h*1.16,19,pick(basalt),yaw+.27,dip);
      block(along-5,.31*h,-2,6,h*.93,8,0x47314b,false,dip-.06,0,turn);
      // Horizontal joints at unequal intervals keep the fast foreground
      // distinct from the distant peaks.
      for(let j=0;j<3;j++) {
        if(random()<.28) continue;
        const y = range(4,13)+h*(.12+.27*j)+along*fault;
        const tint = pick(chalk), w = width*range(.68,1.14);
        const angle = fault+range(-.17,.17);
        block(along,y,-3,w,4.2,12,0x48364f,false,angle,0,turn);
        if(j===0 && i!==1) {
          rock(...pt(along,y+2.11,-4),w*1.17,5.55,14.22,tint,yaw+turn,angle);
        } else {
          block(along,y+2.2,-4,w+.5,range(.9,2.52),12,tint,false,angle,0,turn);
        }
        if(random()<.76) {
          const [k,x,z] = pt(along+1,y+1,-9);
          const size = range(5,17);
          cone(k,x,z-size*.5+1,range(1.42,5),size,4,tint,yaw,dip,PI);
        }
      }
    }
    const t = height*.74;
    rock(...pt(0,t,12),42,t*.95,35,basalt[2],yaw,-.15);
    rock(...pt(0,t*1.33,12),46,t*.23,39,pick(chalk),yaw,.14);
    if(height<58) spruce(s,d,range(46,49),range(15,26));
  }

  // Icicles descend from the exposed lip and collect in a fan where the
  // stream meets the bottom of the gorge. The ledges carry the blue to ground.
  function icefall(s,d,h) {
    const yaw = front(s,d,PI/2);
    const {block,pt} = frame(s,42*d,0,yaw);
    const colors = [0x6ab7d6,0xc0eefa,0x4e8db7,0x77bad3,0xe4fdff];
    for(let i=-8;i<=8;i++) {
      const x = 2.37*i, v = h-1.6*abs(i)+range(-7,6);
      const c = pick(colors), depth = range(-1,4.2);
      block(x,v*.38,depth,3.4,v*1.25,4.3,c,false,.009*i);
      block(x,v-.92,depth,3.57,2.77,5.23,snow,false,.13);
      const l = range(9,24);
      cone(...pt(x,v-1-l*.5,depth-2.8),3.7,l,3.2,frost,yaw,range(-.16,.16),PI);
      cone(...pt(1.13*x,6,depth-1),6.2,range(28,55),6.85,pick(colors),yaw,-.037*i);
      const y = range(18,30)+x*.19;
      block(x,y,depth-1.4,4.77,range(24,38),4,pick(colors),false,.024*i);
      if(i%3===0) rock(...pt(x,y-7,-3.3),9.38,4,5.73,frost,yaw,-.37);
    }
  }

  function suspension(s) {
    const {block,bar,jewel} = frame(s,0,47,-atan(tangent(s)));
    const sag = x => .0026*x*x;
    const cable = x => 5+.0098*x*x;
    for(let i=-20;i<20;i++) {
      const x = i*3;
      block(x+1.5,sag(x+1.5),0,2.96,1.03,5.72,0x88564a,false,atan(.0052*(x+1.5)));
      for(const d of sides) {
        const z = d*2.7;
        bar(x,cable(x),z,x+3,cable(x+3),z,.46,coal);
        bar(x,sag(x)+3,z,x+3,sag(x+3)+3,z,.29,steel);
        if(i%2===0) bar(x,sag(x),z,x,cable(x),z,.27,coal);
      }
      if(i%4===0) block(x,sag(x)+1.85,-2.76,5.72,2.32,.18,red,true);
    }
    for(const d of sides) {
      block(60*d,-8,0,5.2,99,10.8,slate);
      block(d*60,42,0,7.44,2.11,14,red,true);
      jewel(60*d,43.58,0,1.73,gold);
    }
  }

  function gateway(s) {
    const yaw = -atan(tangent(s)), {pt} = frame(s,0,0,yaw);
    // Two cracks through a high natural arch. The lowest teeth are still
    // above the maximum trajectory past the uphill launch ramp.
    for(let i=-2;i<=2;i++) {
      const x = i*20.52, h = 73-3.35*abs(i);
      rock(...pt(x,h,0),58,41,57,pick(basalt),yaw,.11*i);
      rock(...pt(x,h+19,-2),46,13,51,pick(chalk),yaw,.16*i);
      for(let j=-1;j<=1;j++) {
        const u=x+j*6.92, z=range(-26,-18);
        rock(...pt(u,h+3,z),21,range(31,43),23,pick(basalt),yaw,range(-.42,.42));
        const size = range(8,15);
        cone(...pt(u,h-6-size*.5,z),3.77,size+1,3.82,frost,yaw,.11,PI);
      }
    }
  }

  function terminal(s) {
    const model = frame(s,0,13);
    const {block,bar,print,plaque,jewel} = model;
    railway(model,123,false);
    train(model,6);
    block(0,-17,0,246,31,11,slate);
    block(0,7,9,180,48,9,0x823441);
    block(0,31,9,186,3.42,19,snow);
    block(0,21,3,179,11,1.5,coal);
    for(let i=-16;i<=16;i++) block(5.34*i,21,2.31,4.26,9.81,1.27,i%3?cream:0x9dadaf,true);
    block(0,12,0,184,1.34,19,navy);
    block(0,12,-9.6,184,.62,.8,red,true);
    plaque(0,21,1.08,46,8.94,'TALSTATION',white,garnet);
    for(const d of sides) {
      bar(0,48,-1,42*d,28,-1,1.68,cream,true);
      block(d*21,38,7,47,2.74,16,garnet,false,-d*.445);
      block(d*21,40,7,47,2.35,16.5,snow,false,-d*.445);
      print(d*66,29,1,29,4.33,'checker',red,white);
      block(d*36,29,4,20,11,8,garnet);
      jewel(d*36,35,4,2.35,red);
    }
    block(0,35,5,21,17,8,0x823441);
    for(let i=0;i<2;i++) block(0,36,.5,11,11,1,cream,true,i*PI/4);
    bar(0,36,-.4,0,41,-.4,.78,coal);
    bar(0,36,-.4,-3,34,-.4,.89,coal);
    jewel(0,36,-.89,1.12,red);
  }

  function gorge() {
    // Tall walls close in, break open at the footbridge and close again
    // just before the arch. A lower last spur reveals the valley station.
    for(const d of sides) {
      for(let s=2448;s<3460;s+=32) {
        const scale = Math.min(1,(s-2377)/244,(3520-s)/190);
        const h = (95+27*sin(s*.021+1.4*d)+14*cos(s*.037))*scale;
        cliff(s,d,h);
      }
      for(let i=0;i<19;i++) {
        const s = 2462+i*56;
        if(i%2===0) banner(s,d,19,red);
        else {
          const {block,print} = frame(s,d*39,15,front(s,d,.46));
          block(0,-11,0,.62,23,.62,coal);
          block(0,0,0,8.42,6,.86,coal);
          print(0,0,-.55,7.71,4.89,'chevron',cream,red);
        }
      }
      gallery(3528,d,5);
      floodlight(3483,d,26);
      floodlight(3637,d,37);
      for(let i=0;i<12;i++)
        spruce(3502+13*i,d,range(64,109),range(26,42),true);
    }
    icefall(2774,-1,72);
    icefall(3312,-1,63);
    suspension(2860);
    gateway(3135);
    terminal(length+111);
  }

  if(night) { slalom(); winterWood(); lakeside(); }
  else { summit(); pass(); gorge(); }
}

// Two night races built in course metres. The rails and road remain the
// authoritative physics surface. Leave the entire flight envelope clear.
export function SnowMetro(a) {
  const {course, box, cone, rock, beam, sign, panel, random, ground} = a;
  const {length, center} = course;
  // s follows the course along world -Z, x is local to the centre line.
  // The slope is .185 m/m. Rigid assemblies compensate this drop to keep
  // signs, gondolas and shipping containers level in world coordinates.
  // Even the lowest cross-track feature clears the exact ramp profile.
  function clearance(s, span, low) {
    let extra=0;
    for(let i=-span;i<=span;i+=1) extra=Math.max(extra,ground(s+i,0)-.185*i);
    return low+extra;
  }
  const dome = course.index === 1;
  const pi = Math.PI, tau = pi * 2, sides = [-1, 1], {cos,sin} = Math;
  const navy = dome ? 0x221b52 : 0x0b1633, shadow = dome ? 0x503584 : 0x192a55;
  const metal = dome ? 0xb3a8df : 0x556da0, white = 0xfffbf4, snow = 0xdce9ff;
  const cyan = dome ? 0x40fcfa : 0x23edff, rose = dome ? 0xff3999 : 0xff495d;
  const ice = 0xbbfaff, gold = 0xffcb43, lemon = 0xffed85, violet = 0x9560ff;
  const pick = colors => colors[Math.floor(random()*colors.length)];
  const frac = (lo,hi) => lo + random()*(hi-lo);
  const glow = (s,x,y,w,h,d,c,yaw=0,roll=0) => box(s,x,y,w,h,d,c,yaw,roll,0,true);
  const bead = (s,x,y,r,c) => {
    if(r<=1.73)glow(s,x,y,.75*r,.75*r,.75*r,c,pi/4,pi/4);
    else rock(s,x,y,r,r,r,c,0,0,0,true);
  };
  function strip(s,t,x,y,w,h,c,lit=false) {
    // Overlap seams between curved sections. Short light dashes keep
    // their authored length so they remain distinct at racing speed.
    const lap=t-s>5 ? Math.min(.38,.063*w) : 0;
    beam(s-lap,x,y,t+lap,x,y,w,h,c,lit);
  }
  const upright = (s,x,top,w,d,c,bottom=-28) => box(s,x,(top+bottom)/2,w,top-bottom,d,c);
  // Respect the actual curve even where the tangent changes by 60 degrees.
  // Local +X on the left wall points downhill, on the right it points back.
  function mural(s,t,x,y,h,pattern,fg,bg) {
    const dir = -Math.sign(x), dx = center(t)-center(s), ds = t-s;
    const w = Math.hypot(ds,dx), yaw = Math.atan2(dir*ds,dir*dx);
    const xm = x + (center(s)+center(t))*.5-center((s+t)*.5);
    panel((s+t)*.5,xm,y,Math.hypot(w,.185*ds),h,pattern,fg,bg,yaw,Math.atan2(-.185*dir*ds,w));
  }
  // A segment of consistently spaced ribs for circular marquees and wheels.
  function arc(s,x,y,rx,ry,c,diameter,count=20,start=0,end=tau,lit=true) {
    for(let i=0;i<count;i++) {
      const t = start+(end-start)*(i/count), v = start+(end-start)*((i+1)/count);
      beam(s,x+rx*cos(t),y+ry*sin(t),s,x+rx*cos(v),y+ry*sin(v),diameter,diameter,c,lit);
    }
  }
  function flood(s,side,y,tint) {
    const x = side*39.65, yaw = -.52*side;
    upright(s,x,y,.95,.95,metal);
    beam(s,x+side*2,9,s,x,y-3,.4,.4,metal);
    box(s,x,y,9.3,5.6,1.15,navy,yaw);
    for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++) {
      const z = i*1.7*sin(yaw)-.69*cos(yaw);
      // Keep the light plate horizontal as the piste banks.
      const bx = x+1.7*i*cos(yaw)+.69*sin(yaw)+center(s)-center(s+z);
      glow(s+z,bx,y+j*1.6+.185*z,1.38,1.19,.25,j===-1?tint:white,yaw);
    }
    bead(s,x,y+3.45,1.1,rose);
  }
  function frontRow(s,side,floor,tint,n) {
    // At the barrier, paired silhouettes break the flat spectator panels.
    // They stand in a separate row holding up a team scarf.
    const x=side*37.8;
    for(let i=0;i<2;i++) {
      const t=s+1.35*i, y=floor+(i===1?.06:.12);
      const jacket=[rose,metal,gold,cyan,white][(i+n)%5];
      box(t,x,y+.51,.52,1.06,.71,jacket);
      box(t,x,y+1.19,.46,.49,.5,(i+n)%3?0xffbe94:0x9a5444);
      glow(t,x,y+1.51,.52,.21,.6,jacket);
      for(const d of sides) {
        const arm=y+1.75;
        beam(t+d*.31,x,y+.77,t+d*.49,x,arm,.23,.23,jacket);
      }
    }
    beam(s-.67,x,floor+1.87,s+2.03,x,floor+1.87,.31,.59,tint,true);
    beam(s+.01,x-side*.2,floor+1.87,s+1.38,x-side*.2,floor+1.87,.16,.17,white,true);
  }
  function stands(start,end,side,levels,offset=0) {
    const n = Math.ceil((end-start)/21), a = side<0?cyan:rose;
    for(let i=0;i<n;i++) {
      const s=start+(end-start)*(i/n), t=start+(end-start)*((i+1)/n);
      const x=side*37, light=(i+offset)%4===0 ? white : a;
      strip(s,t,side*40,-4,7,30,shadow);
      strip(s,t,x,10,2.4,2.8,navy);
      strip(s,t,side*35.8,11.1,.45,.5,light,true);
      if ((i+offset)%5===0) mural(s+.3,t-.3,side*35.8,9.8,1.7,'checker',a,navy);
      for(let j=0;j<levels;j++) {
        const d=side*(39.5+5*j), h=14.75+6.6*j;
        strip(s,t,d+side*4,h-2,5.5,10,shadow);
        mural(s-.04,t+.04,d-.05*side,h,6.1,'crowd',snow,navy);
        strip(s,t,d-.12*side,h-2.85,1.4,.69,navy);
        strip(s,t,d-.89*side,h-2.85,.18,.27,j===0?snow:light,true);
        beam(s,d,h-3,s,d,h+3.12,.54,.8,metal);
      }
      if ((i+offset)%4===1) {
        const mast=side*37.4;
        for(let l=0;l<=2;l++){
          beam(s+l*2.7,mast,13,s+6+l*2.7,mast,25,.82,.82,l===0?white:a,true);
          beam(s+6+l*2.7,mast,25,s+8+l*2.7,mast,25,.82,.82,a,true);
        }
      }
      const top=11.6+6.6*levels, back=side*(39+5*levels);
      strip(s,t,back,top-5,6,13,navy);
      strip(s,t,back,top+1.45,7,.54,light,true);
      if((i+offset)%3===1) frontRow(s+5.4,side,11.31,light,i);
      if(i%3===offset%3) {
        const mast=side*37, color=i%2 ? light : a;
        upright(s,mast,23,.34,.34,metal,9);
        beam(s,mast,20.7,s+6,mast,20.7,.35,4,color,true);
        beam(s,mast,22.4,s+6,mast,22.4,.39,.45,white,true);
        bead(s,mast,23.2,.7,gold);
      }
    }
  }
  // Lane-coloured ticker boxes. The long fins and numeric badges are pitched
  // to be readable on approach, before they pass behind the chase camera.
  function ticket(s,side,y,text,fg,bg) {
    const yaw=-side*.48, x=side*43;
    upright(s,x,y,2,2,metal);
    box(s,x,y,15,7,2.4,navy,yaw);
    const z=-1.24*cos(yaw), xx=x+1.24*sin(yaw)+center(s)-center(s+z);
    sign(s+z,xx,y+.185*z,14.4,5.8,text,fg,bg,yaw);
    glow(s,x,y+3.64,15.2,.41,2.65,fg,yaw);
  }
  // A stepped silhouette with two visible window faces. Successive roofs
  // alternate spires, lift rooms, lit parapets and aerials.
  function tower(s,side,dist,w,h,near=false) {
    const depth=frac(.76,1.14)*w, x=side*dist;
    const i=Math.floor(random()*3), color=[navy,shadow,0x243366][i];
    const lights=[ice,0xffdb9c,0x80aaff][i], neon=pick([cyan,rose,ice,gold]);
    upright(s,x,h,w,depth,color,-67);
    const rows=Math.max(1,Math.min(3,Math.round(h/32))), dy=h/rows;
    const front=s-depth/2-.06;
    for(let j=0;j<rows;j++){
      const y=dy*(j+.5)-1;
      panel(front,x+center(s)-center(front),y+.185*(front-s),w*.89,dy*.85,'windows',lights,color);
      if (near || j===rows-1) panel(s,x-side*(w*.5+.06),y,depth*.9,dy*.85,'windows',lights,color,-side*pi/2);
    }
    // Window lights are deliberately soft in the atlas. Solid sill bands
    // preserve individual floors even when the façade is viewed edge-on.
    if(near){
      const floors = Math.floor(h/(i===1?4.7:6.25));
      for(let j=1;j<floors;j++){
        const sill=1+(h-2)*j/floors;
        box(s,x,sill,w+.74,.63,depth+.78,navy);
        if(i===2 && j%3===0)glow(s,x,sill+.39,w+.55,.27,depth+.62,0x71d2e8);
      }
      if(i===0) {
        const f=front-.53;
        for(const d of sides) {
          const ax=x+(center(s)-center(f))+d*w*.35;
          box(f,ax,h*.5+.185*(f-s),.63,h,1.41,metal);
        }
      }
    }
    box(s,x,h,w+1,.95,depth+1,metal);
    box(s,x,h+.48,w+1.25,.42,depth+1.25,snow);
    box(s,x,h+2.6,.59*w,4.4,.55*depth,shadow);
    if(near || random()>.5) {
      glow(s,x,h-1,w+.4,.67,depth+.4,neon);
      if(near && random()<.58) {
        const v=front-.23;
        glow(v,x-side*(w*.47)+center(s)-center(v),h*.52+.185*(v-s),.6,.93*h,.59,neon);
      }
      const m=frac(6,23);
      box(s,x,h+4+m/2,.67,m,.66,metal);
      bead(s,x,h+4+m,1.35,rose);
    }
    if(h>66) {
      box(s,x,h+6,w*.34,5.9,depth*.34,shadow);
      glow(s,x,h+9,w*.37,.7,depth*.37,neon);
    }
  }
  function cityStadium() {
    // Open-air stands are not symmetrical. The outside tiers break away for
    // broadcast pods and glimpses of the skyline on the opposite bend.
    stands(-29,274,-1,3);
    stands(-29,184,1,2,1);
    stands(215,517,1,3,2);
    stands(296,461,-1,2,1);
    stands(484,797,-1,3);
    stands(576,795,1,2);
    for(const side of sides) {
      for(let i=0;i<8;i++) flood(32+103*i+14*side,side,32+6*cos(i*.9),i%2?cyan:ice);
      for(let k=0;k<8;k++) {
        const s=8+k*108;
        // Cantilevered awnings with a blue ice lip over the back row.
        strip(s,s+55,side*53,36,22,1.7,metal);
        strip(s,s+55,side*53,37,22,.48,snow);
        strip(s,s+55,side*42,35.65,.71,.75,side>0?rose:cyan,true);
        for(let l=0;l<=2;l++) {
          const t=s+27.5*l;
          upright(t,side*57,44,1.1,1.1,metal);
          beam(t,side*57,43.7,t,side*42,37,.3,.3,ice,true);
          beam(t,side*57,43.7,t,side*63,37,.37,.37,metal);
        }
      }
    }
    for(const [s,side] of [[190,1],[284,-1],[468,-1],[541,1],[809,-1]]) {
      const x=side*53.5, yaw=-side*.52;
      upright(s,x,34,19,17,shadow);
      for(let k=0;k<3;k++){
        box(s,x,18+k*7,24,6.8,15,navy,yaw);
        glow(s,x,19+k*7,24.3,1.2,15.3,k===1?rose:cyan,yaw);
        box(s,x,21.5+k*7,25,.75,16,snow,yaw);
      }
      upright(s,x,50,.6,.6,metal);
      for(let j=0;j<3;j++)rock(s,side*52,40+j*4,5.3,1.9,4.8,metal,0,.4*side);
      bead(s,x,50.2,1.27,rose);
      ticket(s-13,side,18,'LIVE',navy,cyan);
    }
    // The fly-cam gantries bridge the gaps between tiered sections.
    for(const [s,height] of [[137,42],[373,47],[629,42],[826,44]]) {
      const h=clearance(s,5,height);
      for(const side of sides) {
        const tint=side<0 ? cyan : rose;
        beam(s,side*43,9,s,side*38,h+18,2,2,metal);
        beam(s,side*42,12,s,side*37,h+18,.65,.65,tint,true);
        beam(s,side*38,h+17,s,side*13,h+3,.41,.41,ice,true);
        beam(s,side*38,h+17,s,side*59,h,.45,.45,metal);
        beam(s,side*38,h+15,s,side*3,h+4,.26,.26,ice,true);
        bead(s,side*38,h+18,1.6,rose);
        boardLights(s-2,side,h-.4,tint);
      }
      box(s,0,h+1.5,90,4.3,4,navy);
      glow(s,0,h-.68,89,.54,4.2,ice);
      glow(s,0,h+3.84,89,.54,4.2,cyan);
      box(s,0,h,41,9,5,shadow);
      sign(s-2.65,0,h-.49,38.8,7.86,'NEONHAFEN',white,navy);
      for(const side of sides)for(let k=0;k<3;k++) {
        const x=side*(23+4*k), y=h+.8;
        beam(s-2.15,x-1.6,y-2.5,s-2.15,x+1.6,y+2.5,.9,.9,side<0?cyan:rose,true);
      }
    }
  }
  function boardLights(s,side,h,tint) {
    box(s,side*30,h-2,13,2.8,3,shadow);
    for(let i=0;i<6;i++) glow(s-.24,side*(24.85+i*2.08),h-2.2,1.75,2.1,2.75,i%3?tint:white);
  }
  function skyline() {
    // Tall, staggered layers leave space between the islands of light.
    for(const side of sides){
      for(let s=-22+15*(side+1);s<length+75;s+=frac(29,45)) {
        const docks = s>835 && s<1710;
        if(docks && (side<0 || random()<.58)) continue;
        tower(s,side,frac(81,118)+(docks?41:0),frac(23,39),frac(43,106));
      }
      for(let s=40;s<length+75;s+=frac(33,57)) {
        const x=side*frac(132,182), w=frac(20,47), h=frac(75,148);
        upright(s,x,h,w,w*.81,shadow,-110);
        if(side<0 && s>1095 && s<1350)
          panel(s,x+.5*w+.13,26,w*.76,47,'windows',0x80aaff,0x243366,pi/2);
        upright(s,x,h+6,w*.6,w*.5,navy,h);
        glow(s,x,h-1,w+.6,1.35,w*.81+.6,pick([rose,ice,cyan]));
        for(let i=0;i<2;i++)glow(s,x,h-7-i*6,w+.3,1,w*.81+.3,i===0?metal:0x6564a7);
        if(random()<.63){
          const u=frac(9,34);upright(s,x,h+u,.6,.6,navy,h+2);
          bead(s,x,h+u,1.6,rose);
        }
      }
    }
    // The departure broadcast airship is framed between the first portals.
    airship(205,-13,54);
    airship(1580,48,57);
    airship(2460,-28,59);
  }
  function airship(s,x,y) {
    // A ribbed rigid hull. Rectangular cross sections overlap to form
    // polygonal highlights. Tail fins, twin screws and a glass gondola below.
    const rib=(dx,dy,w,h,d,c,lit=false) => box(s,x+dx,y+dy,w,h,d,c,0,0,0,lit);
    for(let i=-6;i<=6;i++){
      const n=Math.sqrt(1-(i/6.65)**2), dx=i*3.86;
      rib(dx,0,4.1,13*n,12*n,ice);
      rib(dx,.15,4,10*n,16*n,metal);
      rib(dx,0,4.16,4.75*n,16.3*n,cyan,true);
      rib(dx,0,.24,10.4*n,16.2*n,navy);
      rib(dx,0,.26,13.2*n,12.2*n,shadow);
    }
    rib(0,0,33,8,17.1,navy);
    const f=s-8.61;
    sign(f,x+center(s)-center(f),y-.185*8.61,32.2,7,'LIVE',navy,cyan);
    for(const u of sides){
      box(s,x+23,y+u*5,9,7,1.6,rose,0,.45*u);
      glow(s,x+24,y+u*6,7.8,1.1,2.1,white,0,.45*u);
      rib(22,u*1.1,9,.5,20,rose);
      bead(s,x+28,y+u*6.8,1.4,rose);
      for(const v of sides) {
        const t=s+v*5.2, dx=center(s)-center(t);
        rock(t,x+dx+u*8,y-7+.185*(t-s),5.2,2.2,2.2,shadow);
        box(t,x+dx+u*8+2.35,y-7+.185*(t-s),.3,4.7,.45,white,0,0,u*.5);
      }
    }
    rib(-1.6,-7.2,14,2.8,6,shadow);
    rib(-2,-7.35,14.4,1.2,6.1,gold,true);
    bead(s,x-25,y,.95,white);
  }
  // Container strakes are actual steel bars rather than a static pattern.
  // Leave the short, hinged face toward the rider, doors independently framed.
  function freight(s,x,y,tint,across=false) {
    const d=Math.sign(x), yaw=across?pi/2:0;
    function part(u,v,w,dx,dy,dz,c,lit=false) {
      const t=s+(across?u:-w);
      box(t,x+(across?w:u)+center(s)-center(t),y+v+.185*(t-s),dx,dy,dz,c,yaw,0,0,lit);
    }
    part(0,0,0,5.9,5.5,14.2,tint);
    for(const k of sides){
      part(0,2.77*k,0,6.18,.32,14.52,metal);
      part(k*2.82,0,7.22,.33,5.64,.26,snow);
      part(k*.66,.07,7.22,.13,4.92,.17,metal);
      part(k*.66,-.67,7.33,.75,.22,.21,navy);
    }
    part(0,0,7.18,.11,5.21,.14,navy);
    part(1.63,1.35,7.14,1.32,.56,.14,lemon,true);
    const face=across ? -1 : -d;
    for(let j=0;j<7;j++)part(2.97*face,0,j*1.98-5.98,.24,4.81,.28,shadow);
    part(3.08*face,1.24,4.5,.27,.89,3.98,white);
    part(3.12*face,1.13,3.11,.26,.95,.27,rose,true);
  }
  function crane(s,side,n) {
    const hi=clearance(s,10,52), steel=n%2?0xff612f:0xfea833;
    for(const d of sides){
      const offset=d*5;
      for(const z of [-1,1]) {
        const x=side*(56+z*11);
        beam(s+offset,x,1,s+offset,side*(55+z*4),hi+1,2.1,2.1,steel);
        beam(s+offset,x,5,s+offset,side*(55-z*4),hi-7,.87,.87,steel);
        box(s+offset,x,8,3,7,3,navy);
        for(let k=0;k<3;k++) glow(s+offset,x,9.3+k*.86,3.07,.42,3.07,gold);
      }
      const p=side*56;
      beam(s+offset,p,hi+3,s+offset,p-side*8,hi+25,1.37,1.37,steel);
      beam(s+offset,p-side*8,hi+25,s+offset,side*96,hi+4,.3,.3,ice,true);
      beam(s+offset,p-side*8,hi+25,s+offset,-side*43,hi+4,.27,.27,ice,true);
      beam(s+offset,p-side*8,hi+25,s+offset,-side*6,hi+4,.22,.22,snow,true);
      bead(s+offset,p-side*8,hi+25,1.4,rose);
      beam(s+offset,p,hi-12,s+offset,side*39,hi,1.35,1.35,steel);
      for(let j=0;j<18;j++){
        const x=side*(95-j*8);
        beam(s+offset,x,hi+(j%2?6:1),s+offset,x-8*side,hi+(j%2?1:6),.82,.82,steel);
      }
      box(s+offset,side*23,hi+6,146,.92,1.14,steel);
      box(s+offset,side*23,hi+1,146,1.8,1.22,steel);
      glow(s+offset,side*23,hi+.09,146,.33,1.4,gold);
      for(let k=0;k<12;k++)bead(s+offset,side*(91-12.5*k),hi+6.5,.74,k%3?white:rose);
    }
    // Raised counterweight, trolley and a container suspended on four stays.
    box(s,side*83,hi-2,18,8,13,shadow);
    box(s,side*43,hi-3.1,8,8,9,steel);
    glow(s,side*42.9,hi-2.8,8.35,3.4,9.29,ice);
    box(s,side*24,hi+.71,144,.89,9,shadow);
    sign(s-5.8,side*53,hi+2.35,18,6,'KAI 07',navy,gold);
    const pos=side*[-4,19,6,9][n], drop=hi-12;
    box(s,pos,hi,19,2,9,navy);
    for(const d of sides)for(const e of sides)
      beam(s+d*4,pos+e*7,hi,s+d*2,pos+e*6,drop+3,.22,.22,snow,true);
    box(s,pos,drop+3.46,15,1,6.5,steel);
    freight(s,pos,drop,n%2 ? 0x04859c : 0xe94c39,true);
  }
  function ship() {
    // The pier is recessed here to expose the ship's bow and the waterline.
    const s=1256,x=-62,y=8, hull=0x143964;
    const point=(u,k,v) => [s+u,x+k+center(s)-center(s+u),y+v+.185*u];
    const block=(u,k,v,w,h,d,c,lit=false)=>box(...point(u,k,v),w,h,d,c,0,0,0,lit);
    // A level ship lock, independent of the slope. The reflections follow
    // the water surface all the way to the quay on the opposite bank.
    block(-12,-37,-7.7,111,3,155,0x19588f);
    block(-13,-47,-3,27,11,166,navy);
    block(-13,-47,3,28,1.2,166,metal);
    block(-13,-47,3.8,28.2,.39,166,lemon,true);
    for(let i=0;i<6;i++) {
      const t=-74+i*25, h=10+i%3*3;
      block(t,-47,3+h*.5,19,h,22,shadow);
      block(t,-47,3+h,20,.8,23,snow);
      block(t,-47,1+h,19.5,1.21,22.69,i%2?gold:cyan,true);
      panel(...point(t,-37.4,2+h*.5),19,h-3,'windows',ice,navy,pi/2);
      for(let j=0;j<5;j++)block(t+3.9*j-9,15,-6.03,4+j%3,.12,.47,j%3?cyan:lemon,true);
    }
    block(2,0,1,24,16,87,hull);
    block(2,0,-3.3,24.3,3.2,88,0xcd383b);
    block(2,0,9.1,24.2,.65,87,snow);
    block(2,0,9.72,24.4,.51,87,gold,true);
    for(const d of sides){
      for(const [h,w,color] of [[-1,12,hull],[6,6,hull],[9.2,.6,ice]]) {
        beam(...point(-58,0,h),...point(-40,d*11.9,h),.83,w,color,h===9.2);
      }
      if(d<0)beam(...point(-58,0,9.1),...point(-58,0,20),.67,.67,snow);
      beam(...point(-58,0,20),...point(-36,10*d,9.1),.2,.2,ice,true);
    }
    block(-53,0,5,4,10,7,hull);
    block(-47,0,5,10,10,9,hull);
    block(-43,0,5,16,10,4,hull);
    for(let n=0;n<21;n++){
      const u=-37+3.86*n;
      block(u,12.22,5, .47,1.45,1.9, n%5 ? ice:navy,true);
      block(u,12,10.6,.19,2.3,.19,snow);
      if(n%4===0)bead(...point(u,12,11.7),.76,gold);
    }
    block(1.6,12,11.6,.21,.23,81,snow);
    block(28,0,17,18,16,22,snow);
    for(let i=0;i<3;i++){
      block(28,0,16+i*5,19+2*i,4.4,23.5,white);
      block(28,0,16+i*5,19.5+2*i,2,24,navy);
      block(28,0,17.4+i*5,20+2*i,.21,24,cyan,true);
      for(let j=-4;j<=4;j++)block(15.91,j*2.1,16+i*5,1.39,1.14,.55,j%4?ice:gold,true);
    }
    block(32,0,34,8,13,8,0xda453d);
    block(32,0,39.6,8.25,3,8.25,navy);
    for(let i=0;i<3;i++) {
      const h=39+i*5;
      block(22,0,h,11-i*3,.49,.56,snow);
      for(const side of sides)bead(...point(22,side*(11-i*3)/2,h),.73,rose);
    }
    block(22,0,39,.63,22,.58,snow);
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)
      freight(...point(-28+i*14.75,7.2,12.83+j*5.91),[0xe85430,0x166a99,0xf2a02b][(j+2*i)%3]);
  }
  function docks() {
    const paint=[0xdb5140,0xd78f32,0x008a94,0x2d5895,0xa23547];
    for(const side of sides) {
      const edge=side*36;
      for(let s=824;s<1754;s+=15){
        const water=side<0 && s>=1169 && s<1349;
        strip(s,s+15,side*45,-6,16,24,shadow);
        strip(s,s+15,edge,7,2,2,navy);
        strip(s,s+15,edge,7.97,2.1,.34,water?cyan:gold,true);
        if(water) continue;
        strip(s,s+15,side*54,4,32,5,metal);
        const anchor=s+7.5;
        box(anchor,edge,9.48,.76,3.3,.88,navy);
        glow(anchor,edge,10.97,.91,.65,.95,gold);
        if(s%30===14) {
          beam(s,edge,8.63,s+15,edge,8.63,.18,.18,snow);
          beam(s,edge,9.54,s+15,edge,9.54,.18,.18,snow);
        }
      }
      for(let s=867+7*side;s<1740;s+=16.3) {
        if(side<0 && s>1155 && s<1351)continue;
        if(side>0 && s>1126 && s<1275)continue;
        if([933,1091,1443,1675].some(t=>Math.abs(t-s)<17) || random()<.24)continue;
        const stack=Math.floor(frac(1,4.4));
        for(let j=0;j<stack;j++)freight(s,side*46,9.43+j*5.92,pick(paint));
      }
      for(let j=0;j<9;j++){
        const s=861+j*110;
        if(side<0&&s>1094&&s<1303) continue;
        const x=side*83, y=frac(20,41);
        upright(s,x,y,32,50,navy);
        box(s,x,y,33.3,1.3,51.4,metal);
        box(s,x,y+1,33,.6,51,snow);
        glow(s,x,y-1.6,32.4,1.5,50.4,j%3?gold:cyan);
        for(let k=0;k<3;k++){
          panel(s-15+k*15,x-side*16.1,12.5,12,13,'vents',metal,shadow,-side*pi/2);
          glow(s-15+k*15,x-side*16.35,18.79,.9,.42,10,ice);
        }
        if(j%2)ticket(s+6,side,19,'KAI 07',navy,gold);
      }
    }
    [933,1091,1443,1675].forEach((s,i)=>crane(s,i%2?-1:1,i));
    ship();
    for(const [s,side] of [[895,-1],[996,1],[1158,-1],[1210,1],[1325,1],[1400,-1],[1532,-1],[1601,1],[1721,-1]]) flood(s,side,25,gold);
    for(let i=0;i<4;i++) {
      const s=1150+31*i,x=55,y=32+9*sin(i);
      upright(s,x,y,18,20,metal);
      box(s,x,y,19,.78,21,snow);
      for(let j=0;j<4;j++) glow(s,x,y-1.3-5*j,18.4,.59,20.5,j===0?gold:ice);
      cone(s,x,y+3,19,6,21,shadow);
      box(s,x,y+8,.56,6,.56,snow);
      bead(s,x,y+11,1.31,rose);
      for(const side of sides)box(s+8*side,x-9,15,.64,28,.76,metal);
      sign(s,x-9.08,y-8,14,7,'07',white,shadow,-pi/2);
    }
  }
  function metro(s,tint,cars) {
    // Steel viaduct and high-tension catenary. The five cars include
    // vestibules between units, bogies and two power pickups.
    const y=clearance(s,7,38.2);
    box(s,0,y,166,2.4,8.5,shadow);
    box(s,0,y+1.5,168,1.05,9.3,metal);
    glow(s,0,y-1.23,165,.32,9,cyan);
    for(const side of sides) {
      const px=side*42;
      upright(s,px,y,5.5,7.5,shadow);
      beam(s,px,y-7,s,px+side*7,y,2,2,metal);
      glow(s-4,px,y*.51,1.46,y*.96,.56,tint);
      beam(s,px,y-6,s,px-side*6,y-1,2.3,2.3,metal);
      for(let j=0;j<4;j++)glow(s-4,px,10.5+1.17*j,4.4,.51,.73,white,0,side*.4);
      box(s-3,px,y+8,.51,13.4,.6,metal);
      box(s-3,px,y+14.2,3.8,.34,1,metal);
      bead(s-3,px,y+14.5,1.19,rose);
      box(s,side*54,y-4,17,5,11,navy);
      sign(s-5.62,side*53,y-5.09,16,4.55,'LINIE 3',navy,ice);
    }
    beam(s, -82,y+13,s,82,y+13,.24,.24,navy);
    beam(s,-82,y+13.82,s,82,y+13.82,.17,.17,ice,true);
    for(let i=0;i<cars;i++){
      const x=(i-(cars-1)/2)*20;
      box(s,x,y+7,19.65,7,6.1,snow);
      box(s,x,y+7.61,19.71,3.72,6.37,navy);
      box(s,x,y+10.77,18.9,.55,5.6,metal);
      glow(s,x,y+4.66,19.77,1.32,6.35,tint);
      glow(s,x,y+9.84,19.73,.41,6.38,tint);
      for(const d of sides){
        box(s,x+d*6,y+2.9,5.5,1.63,5.4,navy);
        box(s,x+d*5.98,y+6.84,2.74,6.7,6.48,tint);
        glow(s,x+d*5.98,y+7.56,1.81,2.67,6.55,ice);
        glow(s,x+d*8.46,y+7.56,1.99,2.7,6.45,0x7bbbea);
      }
      for(let j=-1;j<=1;j++){
        glow(s,x+j*2.88,y+7.57,2.57,2.64,6.41,lemon);
        if((i+j)%3!==0){
          box(s-3.23,x+j*2.88,y+6.9,.95,1.33,.16,shadow);
          rock(s-3.24,x+j*2.88,y+7.75,.91,1,.21,navy);
        }
      }
      if(i%3===0) {
        beam(s,x+2,y+11,s,x-1,y+12,.28,.28,navy);
        beam(s,x-1,y+12,s,x+1,y+13,.28,.28,navy);
      }
    }
    for(let k=-13;k<=13;k++){
      const x=k*6;
      box(s-4.23,x,y,1.05,2.2,.52,metal);
      glow(s-4.46,x,y-.54,2.56,.76,.35,ice);
      box(s-4.25,x+3,y+1.11,4.14,.6,.54,navy);
    }
  }
  function viaduct(start,end) {
    // A lower, road-following bridge deck. The outer suspension cables
    // mirror each other in a catenary, with individually cut vertical stays.
    for(const side of sides) {
      const x=side*39, lamp=side<0 ? rose:cyan;
      const h=t=>17+46*Math.pow(2*t-1,2);
      for(let i=0;i<24;i++){
        const s=start+i*(end-start)/24,t=start+(i+1)*(end-start)/24;
        strip(s,t,x,6.7,6,6,navy);
        strip(s,t,x,9.4,6,.68,metal);
        strip(s,t,side*36,9.16,.62,.65,lamp,true);
        beam(s,x,h(i/24),t,x,h((i+1)/24),1.2,1.2,metal);
        beam(s,x-1*side,h(i/24),t,x-1*side,h((i+1)/24),.4,.4,lamp,true);
        beam(s,x,9,s,x,h(i/24),.35,.35,snow);
        bead(s,x-.69*side,h(i/24),1.18,white);
        box(s,x,10.41,1.1,1.52,1.23,shadow);
        glow(s,x,11.27,.83,.33,.79,white);
      }
      for(const s of [start,end]){
        beam(s,x,9,s,x,65,4.2,4.2,0xc83552);
        glow(s-2.22,x,36,.81,59,.55,white);
        for(let i=0;i<4;i++) box(s,x,35+i*9,5.2,.9,5.2,0x982743);
        bead(s,x,66,2.2,rose);
      }
    }
    for(const s of [start,end]){
      const h=clearance(s,4,43);
      for(let i=0;i<12;i++)
        beam(s,i*6.5-39,h+((i%2)*7),s,(i+1)*6.5-39,h+((i+1)%2)*7,2,2,0xe6344b);
      for(const k of [0,7]) {
        box(s,0,h+k,79,1.85,3,0xe83040);
        glow(s-1.53,0,h+k,79,.49,.3,rose);
      }
    }
  }
  function broadcastTower(s,side) {
    const x=side*62;
    upright(s,x,14,30,30,shadow);
    cone(s,x,44,19,78,19,metal);
    upright(s,x,93,4.62,4.62,snow,12);
    for(let j=0;j<3;j++){
      rock(s,x,16+3*j,36-j*5,7,36-j*5,shadow);
      glow(s,x,16+3*j,27-j*4,.62,27-j*4,j===2?rose:cyan,pi/4);
    }
    for(let i=0;i<12;i++){
      const t=tau*i/12,rx=cos(t),rz=sin(t),u=s+rz*7,v=s+rz*2;
      beam(u,x+7*rx+center(s)-center(u),15+.185*(u-s),v,x+2*rx+center(s)-center(v),55+.185*(v-s),.49,.49,ice,true);
    }
    // A faceted glass observation pod with a continuous two-storey lantern.
    rock(s,x,61,34,28,34,snow);
    for(let i=0;i<24;i++) {
      const yaw=tau*i/24;
      const tile=(r,h,w,t,d,c,lit=false) => {
        const ds=-r*cos(yaw);
        box(s+ds,x+r*sin(yaw)+center(s)-center(s+ds),h+.185*ds,w,t,d,c,yaw,0,0,lit);
      };
      tile(15.7,61,4.34,6.9,1,navy);
      tile(16.34,61,3.62,5.21,.37,i%3?cyan:ice,true);
      tile(16.87,57.4,4.53,.81,2.7,white,true);
      tile(16.87,64.6,4.53,.81,2.7,rose,true);
      tile(13.9,68,3.73,1.3,2,snow);
    }
    for(let i=0;i<6;i++) {
      const w=4.3-.47*i;
      box(s,x,77+5*i,w,5.1,w,i%2?snow:0xdd3c50);
      glow(s,x,79+5*i,w+.5,.98,w+.5,i%2?white:rose);
    }
    box(s,x,110,.78,15,.78,snow);
    bead(s,x,118,2.46,rose);
  }
  function station(s,side,accent) {
    const x=side*42;
    for(let j=-1;j<=1;j++){
      const a=s+j*16,b=a+16;
      strip(a,b,x,16,10,26,shadow);
      strip(a,b,x,26.8,13.5,1.6,navy);
      strip(a,b,x,27.7,14,.34,snow);
      strip(a,b,side*35.4,25.9,.57,.97,accent,true);
      strip(a,b,side*35.4,11.7,.63,.61,white,true);
      mural(a+.21,b-.21,side*36,17.09,9.34,'crowd',snow,navy);
      upright(a,side*36,27,.91,.92,metal,4);
      glow(a-.62,side*36,21,.46,7.8,.61,ice);
      box(a,side*36,11,1.3,1.5,1.3,navy);
      if(j===0) sign(a-.87,side*39,20,7.6,6.7,'M3',white,0x173b9d);
    }
  }
  function downtown() {
    // Foreground façades face the player on the outside of each bend.
    for(const side of sides) {
      for(let s=1774+6*side;s<2734;s+=frac(24,38)) {
        if(s>2530 && s<2650 && side<0)continue;
        if(s>2110 && s<2335 && side<0)continue;
        tower(s,side,frac(57,66),frac(17,24),frac(29,91),true);
      }
      for(let s=1758;s<2760;s+=14) {
        if(s>2090&&s<2300)continue;
        const x=side*39,light=side>0?rose:cyan;
        strip(s,s+14,x,4.6,5.1,9.3,shadow);
        strip(s,s+14,x,9.12,5.4,.33,metal);
        strip(s,s+14,side*36.5,8.86,.64,.31,light,true);
        if(s%42===36) {
          upright(s,x,18,.58,.58,metal,8);
          beam(s,x,17.8,s,side*35.5,19.5,.4,.4,snow);
          glow(s,side*36.5,19.3,2.9,.49,1.8,white);
        }
      }
    }
    station(1819,1,cyan);
    station(1902,-1,rose);
    station(2049,1,rose);
    station(2328,-1,cyan);
    station(2484,1,cyan);
    metro(1864,0xff4847,5);
    metro(2024,gold,4);
    viaduct(2100,2302);
    metro(2372,0x02acbb,5);
    broadcastTower(2614,-1);
    // Across the run-out plaza, a second waterfront closes off the vista.
    for(let i=-3;i<=3;i++) {
      const t=length+116+(i%2)*12;
      tower(t,1,i*25,22,[54,45,38,64,31,43,59][i+3]);
    }
    const finish=length+85;
    box(finish,0,9,180,25,11,navy);
    glow(finish,0,21,181,.83,11.35,ice);
    glow(finish,0,2,181,.87,11.35,rose);
    sign(finish-5.8,0,9.5,43,10.7,'NEONHAFEN',white,navy);
    for(const side of sides) {
      panel(finish-5.8,side*40,9.5,25,8,'checker',side<0?cyan:rose,navy);
      panel(finish-5.8,side*72,9.5,37,8,'crowd',snow,navy);
    }
    stands(2630,2740,1,2,1);
    stands(2642,2740,-1,2,0);
    for(const side of sides) {
      flood(2651,side,25,rose);
      flood(2722,side,28,ice);
      const tint=side<0?cyan:rose;
      const x=side*41;
      upright(2737,x,48,1.1,1.1,metal);
      // A folded light ribbon like a breaking wave above the photo line.
      for(let i=0;i<14;i++){
        const t=i/14,u=(i+1)/14;
        for(let k=0;k<3;k++){
          const y=v=>47+k*3+9*sin(v*1.41*pi);
          beam(2737,x*(1-t),y(t),2737,x*(1-u),y(u),1.52,1.52,k===1?white:tint,true);
        }
      }
    }
  }
  // CHROMDOM. The glasshouse, outdoor pipe and funfair share an eight-ray
  // snow crystal and the same three-colour enamel, at very different scales.
  const pink=0xff87d3, mint=0x77ffd8, royal=0x6a2ffe, grape=0x892582;
  function crystal(s,x,y,r,tint,flat=false) {
    for(let i=0;i<8;i++){
      const n=tau*i/8, dx=cos(n), dy=sin(n), l=i%2?.62:1;
      const arm=(u,v)=>[s,x+r*(l*u*dx-v*dy),y+r*(l*u*dy+v*dx)];
      beam(...arm(0,0),...arm(1,0),.097*r,.097*r,i%2?tint:white,true);
      if(!(i%2)){
        for(const k of sides)beam(...arm(.48,0),...arm(.72,.19*k),r*.095,r*.095,tint,true);
      }
      if(!flat)bead(...arm(1,0),r*.14,i%2?white:tint);
    }
    rock(s,x,y,.53*r,.53*r,.48*r,tint,0,0,0,true);
  }
  function mascot(s,x,y,r,tint) {
    // Layered enamel face set in a halo, with two-tone reflected highlights.
    const facet=(z,w,h,c,lit=true) => {
      const t=s+z*r;
      rock(t,x+center(s)-center(t),y+.185*z*r,w*r,h*r,r*.43,c,0,0,0,lit);
    };
    facet(0,2.38,2.38,tint);facet(-.081,2.19,2.19,navy);
    facet(-.171,1.98,1.98,white);facet(-.226,1.61,1.61,tint);
    const f=s-.47*r, cx=x+center(s)-center(f),cy=y-.47*r*.185;
    for(const side of sides) {
      const u=cx+r*.28*side,v=cy+r*.14;
      glow(f,u,v,r*.14,r*.42,.63,navy);
      glow(f-.42,u-.018*r,v+.092*r,.071*r,.093*r,.38,ice);
      glow(f,cx+r*.47*side,cy-.12*r,r*.22,r*.082,r*.123,rose,0,.16*side);
    }
    arc(f,cx,cy-.128*r,.34*r,.24*r,navy,.087*r,8,pi,2*pi);
    for(let i=0;i<12;i++){
      const t=tau*(i+.5)/12;
      const edge=k=>[s,x+r*k*cos(t),y+r*k*sin(t)];
      beam(...edge(1.09),...edge(i%2?1.33:1.55),r*.12,r*.12,i%2?tint:gold,true);
    }
  }
  function domeWall(a,b,side,crowd=false) {
    const n=Math.ceil((b-a)/18), x=side*43, c=side<0?rose:cyan, light=side<0?pink:mint;
    for(let i=0;i<n;i++) {
      const s=a+(b-a)*i/n,t=a+(b-a)*(i+1)/n;
      // The glass envelope is solid to avoid cracks in uphill reverse views.
      strip(s-.6,t+.6,side*61,26,13,91,shadow);
      strip(s,t,x,4,13,18,0x7373ad);
      strip(s,t,side*36.8,9.1,2.5,5.2,snow);
      strip(s,t,side*36.1,8.48,1.8,.85,c,true);
      strip(s,t,side*36.8,11.56,2.9,.37,white,true);
      strip(s,t,side*46,29,5.5,38,crowd?shadow:0x9ea6ec);
      strip(s,t,side*43,32,8,2.71,0x7044bc);
      strip(s,t,side*42.5,30.48,9,.65,light,true);
      strip(s,t,side*45,37,7,5.5,navy);
      if(crowd) {
        if(i%3===1)frontRow(s+5,side,12.41,c,i);
        for(let l=0;l<2;l++) {
          const y=16.09+7*l;
          mural(s+.04,t-.04,side*(39.75+2*l),y,6.65,'crowd',white,grape);
          strip(s,t,side*(39.68+2*l),y-3.46,2.7,.64,snow);
        }
        mural(s+.06,t-.06,side*41,28.6,2.6,i%3?'chevron':'checker',light,navy);
      }else{
        // A ribbon of inset diamonds and luminous panels separates the
        // seated balconies, rather than wrapping one crowd texture around.
        const h=21+3.1*cos(s*.05);
        strip(s,t,side*41,20.72,2.8,17,side<0?grape:royal);
        mural(s+.45,t-.45,side*38.65,14.18,3.54,'checker',light,navy);
        beam(s,side*38.8,h,t,side*38.8,21+3.1*cos(t*.05),.86,.86,white,true);
        const u=(s+t)*.5;
        box(u,side*39,24,1.25,8.3,8.3,navy,0,0,pi/4);
        box(u,side*38,24,1,6.4,6.4,c,0,0,pi/4,true);
        box(u,side*37.4,24,1,3.15,3.15,white,0,0,pi/4,true);
      }
      if(i%2===0) {
        beam(s,side*43,9,s,side*36.66,29,2.2,2.2,metal);
        beam(s,side*41,12,s,side*35.93,29,.84,.84,c,true);
        bead(s,side*36.5,29,2.13,white);
      }
      mural(s,t,side*40.92,36,4.27,'vents',c,navy);
    }
  }
  function scoreboard(s,c,t) {
    const h=clearance(s,12,45);
    for(const side of sides) {
      const x=side*15;
      beam(s,x,h+5,s,side*22,64,.81,.81,snow);
      beam(s,x,h+5,s,side*22,64,.42,.42,white,true);
      glow(s,x,h,2.13,12.76,8.25,side<0?rose:cyan);
      panel(s-4.4,x*1.52,h-.83,12.5,7.45,'checker',c,navy);
    }
    box(s,0,h,56,10.3,6,navy);
    box(s,0,h,31,13.2,8,shadow);
    sign(s-4.21,0,h-.68,27.27,8.9,t,white,navy);
    glow(s,0,h+6.6,31.7,.78,8.58,c);
    glow(s,0,h-6.64,31.7,.83,8.58,white);
    for(let k=0;k<8;k++)glow(s-3,3.45*(k-3.5),h-6.31,1.93,1.87,3.9,k%2?gold:c);
  }
  function glasshouse() {
    // A continuous high roof above the translucent-looking facets and frames.
    const start=-32,end=985,n=36;
    for(let i=0;i<n;i++){
      const s=start+(end-start)*i/n,t=start+(end-start)*(i+1)/n;
      const accent=i%2?pink:ice;
      box((s+t)/2,0,65,194,5,39,navy);
      strip(s-.3,t+.3,0,59,133,2.45,i%2?0x45377d:0x565290);
      strip(s,t,0,57.4,15,.94,0x7d89dd);
      strip(s,t,0,56.9,1.63,.43,accent,true);
      for(const side of sides) {
        const color=side<0?rose:cyan;
        strip(s,t,side*27,54.1,28,2.04,side<0?grape:0x4969bb);
        strip(s,t,side*26,52.95,2.3,.52,i%3?color:white,true);
        strip(s,t,side*45,46.6,18,4,0x60529b);
        strip(s,t,side*39,44.38,2,.81,white,true);
        beam(s,side*54,28,s,side*30,51,2.05,2.05,metal);
        beam(s,side*30,51,s,0,56,2.05,2.05,metal);
        if(i%3!==1) {
          beam(s,side*52,29,s,side*30,50,1.02,1.02,color,true);
          beam(s,side*30,50,s,0,54,.96,.96,ice,true);
        }
        if(i%2) {
          box(s,side*39.4,36,4.6,3,6.31,shadow,-side*.51);
          for(let k=0;k<3;k++)glow(s-2,side*(38.15+k*1.36),35.2,1.19,2.21,4.35,k===1?white:color,-side*.51);
        }
      }
    }
    domeWall(-30,163,-1,true);domeWall(163,326,-1);domeWall(326,693,-1,true);
    domeWall(693,852,-1);domeWall(852,985,-1,true);
    domeWall(-30,143,1);domeWall(143,308,1,true);domeWall(308,495,1);
    domeWall(495,727,1,true);domeWall(727,985,1);
    // Enamel bubble portals: dim back frame, colour fill, white accent.
    for(const [s,tint] of [[109,rose],[204,cyan],[442,rose],[542,cyan],[795,rose],[857,cyan],[973,gold]]) {
      const y=clearance(s,4,18);
      arc(s,0,y,48,37,navy,3.35,16,0,pi,false);
      arc(s-.71,0,y-.74,47,36,tint,1.92,16,0,pi);
      arc(s-1.42,0,y-1.15,46.5,35.6,white,.76,16,0,pi);
    }
    // A double light spiral sweeps over the paired rails in the central
    // hall. Riders see the two colours trade places above the landing.
    for(const d of sides) {
      const path=t=>[397+163*t,d*26*cos(t*tau),48.45+d*4.86*sin(t*tau)];
      for(let i=0;i<28;i++){
        const a=path(i/28),b=path((i+1)/28),c=d<0?gold:cyan;
        const [s,x,y]=a,[t,u,v]=b;
        beam(...a,...b,2.1,2.1,navy);
        beam(s,x,y-.8,t,u,v-.8,1.46,1.46,c,true);
        if(i%4===0){
          beam(s,x,y,s,x,58,.51,.51,metal);
          bead(s,x,y-1.6,2.61,white);
        }
      }
      for(let i=0;i<6;i++) {
        const s=413+i*24,x=38*d;
        beam(s,x,12,s+6,x,30,1.45,1.45,navy);
        beam(s,x-.63*d,12,s+6,x-.63*d,30,1.21,1.21,d<0?gold:cyan,true);
        beam(s+3,x-.63*d,12,s+9,x-.63*d,30,.71,.71,white,true);
      }
    }
    scoreboard(155,cyan,'CHROMDOM');
    scoreboard(593,gold,'SPIN');
    scoreboard(925,rose,'CHROMDOM');
    for(const s of [269,655]){
      const y=clearance(s,7,54);
      mascot(s,0,y,10.1,s===269?gold:cyan);
      for(const side of sides) crystal(s,21.5*side,y-1,7.56,side<0?rose:cyan);
    }
  }
  function wheel(s,side,r) {
    // Coloured gondolas hang upright below the rim's evenly-spaced axles.
    const x=side*(r+43), y=r+9, n=24;
    for(const d of sides){
      beam(s,x,y,s,x+d*.64*r,2,2.52,2.52,navy);
      beam(s-.6,x,y,s-.6,x+d*.64*r,2,.56,.56,white,true);
      beam(s,x,y,s+21,x+d*.5*r,2,1.56,1.56,metal);
    }
    arc(s,x,y,r,r,navy,1.96,n,0,tau,false);
    arc(s-.72,x,y,r,r,ice,.87,n);
    arc(s,x,y,.81*r,.81*r,pink,.78,n);
    const rim=(theta,l=1)=>[s,x+l*r*cos(theta),y+l*r*sin(theta)];
    for(let i=0;i<n;i++){
      const t=tau*i/n, color=[cyan,rose,gold,royal][i%4];
      beam(s,x,y,...rim(t,.965),.46,.46,i%2?white:color,true);
      beam(...rim(t),...rim(t+tau/n,.81),.41,.41,gold,true);
      if(i%2===0) {
        const [,a,b]=rim(t);
        const u=s-2.5;
        box(u,a,b-1.6,4.87,4,4.8,shadow);
        glow(u,a,b-2.74,5.19,1.53,5.48,color);
        glow(u,a,b-.19,5.27,.68,5.28,white);
        glow(u,a,b-1.3,4.1,1.46,5.14,ice);
        cone(u,a,b+.8,6,1.67,6,color,0,0,0,true);
        beam(s,a,b,u,a,b+1.56,.42,.42,metal);
      }else bead(...rim(t),1.25,gold);
    }
    mascot(s-1.5,x,y,r*.33,gold);
  }
  function rocket(s,side,h) {
    const x=side*53, color=side>0?cyan:rose;
    upright(s,x,h,6,5.8,metal);
    box(s,x,10,13,16,11,navy);
    for(let j=0;j<7;j++){
      const top=h-4-j*5.7;
      glow(s,x,top,6.32,2.25,6.35,j%2?color:white);
      glow(s,x,top-1.84,6.41,.53,6.47,navy);
    }
    for(const side of sides){
      beam(s,x+side*2,11,s,x+side*4,h+1,.75,.75,white,true);
      box(s,x+side*6,13,3,14,6,shadow,0,side*.4);
    }
    cone(s,x,h+3.74,13.3,14,13.3,rose);
    cone(s,x,h+10.7,5.4,8.6,5.4,gold,0,0,0,true);
    bead(s,x,h+15,2.2,white);
    const ride=h*(.51+.23*random());
    box(s,x,ride-1,18,4,13,navy);
    glow(s,x,ride-2.6,18.3,.51,13.3,lemon);
    const t=s-6.91,cx=x+center(s)-center(t),cy=ride-1.28;
    for(let j=-4;j<=4;j++){
      const u=cx+1.86*j;
      const tint=[rose,white,cyan,lemon][(j+4)%4];
      glow(t,u,cy+1.07,1.53,2.57,.79,j%2?gold:rose);
      box(t-.5,u,cy+1,1.1,1.84,.77,tint);
      rock(t-.69,u,cy+2.25,1.04,1.13,1.09,0xffceb7);
      rock(t-.51,u,cy+2.53,1.29,.89,1.25,navy);
      for(const d of sides)box(t-.75,u+d*.29,cy-.46,.36,1.49,.49,navy,0,.12*d);
    }
    glow(t-1.02,cx,cy+.43,17,.24,.34,lemon);
  }
  function coaster(a,b,side,colour,loops) {
    // A continuous banked scenic rail, with two matching tubes, ties and
    // trestles. Varying the span period separates successive hills.
    const n=Math.ceil((b-a)/5.05);
    const path=(t,off)=> {
      const curve=t*tau*loops;
      const x=side*(74+22*cos(curve*.57)+off);
      const blend=Math.min(1,t*6,(1-t)*6);
      const h=7+(25+16*sin(curve)+7*sin(curve*1.7))*Math.sin(blend*pi*.5)+off*cos(1.33*curve)*.47;
      return [a+(b-a)*t,x,h];
    };
    for(let i=0;i<n;i++){
      const t=i/n,u=(i+1)/n;
      const [s,x,y]=path(t,0);
      for(const d of sides)
        beam(...path(t,2*d),...path(u,2*d),1.1,1.1,d<0?colour:white,true);
      beam(...path(t,-2.56),...path(t,2.56),.52,.52,navy);
      if(i%4===0){
        beam(s,x,y,s,x-side*4,-3,1.22,1.22,metal);
        beam(s,x,y,s,x+side*7,-4,1.24,1.24,metal);
        bead(s,x,y,1.89,ice);
      }
      if(i%33>=5 && i%33<=8) {
        const [u,a,b]=path((i+1)/n,0);
        const car=(h,w,d,c)=>beam(s,x,y+h,u,a,b+h,w,d,c,true);
        car(1.66,4.76,2.4,navy);
        car(1.69,4.93,1.38,gold);
        car(2.93,4.93,.41,rose);
      }
    }
  }
  function loop(s,side,c) {
    const x=side*73, y=34;
    for(const z of [-3,3]) {
      const t=s+z,u=x+center(s)-center(t);
      arc(t,u,y,29,25,navy,2.55,28,0,tau,false);
      arc(t-.91,u,y-.15,29,25,z>0?white:c,1.3,28);
    }
    for(let j=0;j<28;j++){
      const t=tau*j/28, a=x+29*cos(t), b=y+25*sin(t);
      box(s,a,b,1.87,.52,9.3,gold,0,t);
      if(j%4===0)bead(s-3.52,a,b,1.76,white);
    }
    for(const d of sides)beam(s,x+d*8,9,s,x+d*25,1,1.3,1.3,metal);
    crystal(s,x,y,16,lemon);
  }
  function pipePortal(s,n,lit) {
    const base=clearance(s,6,0);
    // Each arch is a hexagonal cut-out. Side uprights tilt away from the
    // player; only the tops, above the flight envelope, slope inwards.
    for(const side of sides){
      const tint=[rose,cyan,gold,violet][(n+(side>0?1:0))%4];
      const pts=[[38.55,6],[41.95,33],[26,49],[8,54],[0,54]];
      for(let i=0;i<4;i++) {
        const [u,v]=pts[i],[x,y]=pts[i+1];
        const part=(ds,dy,w,c,shine)=>beam(s+ds,u*side,v+dy+base,s+ds,x*side,y+dy+base,w,w,c,shine);
        part(0,0,3.5,navy,false);
        part(-1.26,-.97,1.82,tint,true);
        if(lit)part(-2,-1.2,.54,white,true);
        if(i>0)bead(s-2,u*side,v+base,2.14,white);
      }
      if(lit){
        beam(s,side*46,7,s,side*46,40,1.57,1.57,metal);
        beam(s,side*46,40,s,side*30,46+base,.73,.73,tint,true);
        crystal(s,side*46,40,6.6,tint,true);
      }
    }
  }
  function orbit(s) {
    const x=0,y=clearance(s,9,61);
    // A pendant planet is framed by elliptical orbit paths and a pair
    // of satellites. The far side of the rings passes behind the sphere.
    rock(s,x,y,36,36,35,0xfe3283);
    for(let k=0;k<2;k++){
      const p=t=>{
        const z=24*sin(t),a=39*cos(t),b=12*sin(t)+a*(k===0?.34:-.34);
        return [s+z,x+a+center(s)-center(s+z),y+b+.185*z];
      };
      for(let i=0;i<32;i++)beam(...p(tau*i/32),...p(tau*(i+1)/32),1.26,1.26,k?cyan:lemon,true);
      bead(...p(k?pi:.27),4.98,white);
    }
    for(const d of sides)crystal(s-2,33*d,y+1,7,white);
    mascot(s-18,x+center(s)-center(s-18),y-3.3,10.38,gold);
  }
  function pipe() {
    // Low ribbon rails deliberately open up the view over the rides below.
    for(const d of sides) {
      const x=37*d,c=d<0?rose:cyan;
      for(let i=0;i<68;i++){
        const s=986+i*15.25, t=s+15.25;
        const h=ground(s,32*d), y=ground(t,32*d);
        beam(s,x,h-5,t,x,y-5,4.72,10,0x522779);
        beam(s,x,h+.64,t,x,y+.64,4,1.79,navy);
        beam(s,x,h+1.55,t,x,y+1.55,4.36,.41,c,true);
        beam(s,x,h+2.17,t,x,y+2.17,4.33,.68,snow);
        beam(s,x,h+2.73,t,x,y+2.73,3.18,.72,shadow);
        if(i%4===0){
          mural(s,t,35*d,h+1,1.93,'checker',d<0?pink:mint,navy);
          glow(s,36.4*d,h+3.27,.79,3.72,.87,white);
          bead(s,36.4*d,h+5.25,1.45,c);
        } else {
          const a=h+4+3*sin(i*.36), b=y+4+3*sin((i+1)*.36);
          beam(s,39*d,a,t,39*d,b,.82,.82,c,true);
          beam(s,39*d,a+1.46,t,39*d,b+1.46,.68,.68,ice,true);
          beam(s,39*d,h,s,39*d,a+1.67,.61,.61,metal);
        }
      }
    }
    [1116,1150,1364,1558,1705,1754,1939,1979].forEach((v,i)=>pipePortal(v,i,i%2===0));
    orbit(1516);
    wheel(1222,-1,30);
    wheel(1850,1,34);
    loop(1338,1,cyan);
    loop(1648,-1,rose);
    coaster(985,1250,1,cyan,2.35);
    coaster(1290,1577,-1,rose,2.06);
    coaster(1400,1754,1,lemon,2.53);
    coaster(1712,2070,-1,mint,2.4);
    for(const [s,d,h] of [[1082,-1,46],[1152,1,49],[1436,-1,47],[1582,1,55],[1814,-1,48],[1976,1,51]])rocket(s,d,h);
  }
  // Light district behind the rides. Turrets and tethered lanterns read
  // as silhouettes from the pipe, then reveal detail on the outside line.
  function fairDistrict() {
    for(const side of sides) {
      for(let s=1016+12*side;s<2978;s+=frac(32,49)) {
        const x=side*frac(96,133), h=frac(17,52), w=frac(19,31);
        const base=pick([grape,shadow,navy]), tint=pick([mint,gold,rose,cyan]);
        upright(s,x,h,w,w*.8,base);
        box(s,x,h,w+1,2.44,w*.8+1,metal);
        glow(s,x,h-.79,w+1.15,.84,w*.8+1.15,lemon);
        cone(s,x,h+7,w*1.4,14,w*1.4,tint);
        bead(s,x,h+14,2.1,white);
        if(h>30) {
          const u=s-.4*w-.09;
          panel(u,x+center(s)-center(u),h/2+.185*(u-s),w*.93,h*.93,'windows',pink,navy);
          panel(s,x-.5*(w+.15)*side,h/2,.66*w,h*.93,'windows',mint,shadow,-side*pi/2);
        }
      }
      for(let i=0;i<7;i++) {
        const s=1171+243*i+34*side, x=side*frac(47,73), y=frac(46,68);
        const tint=pick([cyan,rose,gold]);
        for(let j=0;j<3;j++){
          const a=x+(j-1)*6.7,b=y+6.1*cos(j*2.7),d=j===2?white:tint;
          rock(s,a,b,8.7,11,8.7,d,0,.13*(j-1),0,true);
          rock(s-.24,a-1.52,b+1.83,1.3,1.93,8.24,white,0,-.33,0,true);
          cone(s,a,b-5.48,1.44,2.34,1.46,d);
          beam(s,a,b-5.59,s,x,14,.12,.12,navy);
        }
      }
    }
  }
  function tent(s,side,r,h,c) {
    const x=side*(r+54), count=14;
    const radial=(t,d,y) => {
      const z=sin(t)*d;
      return [s+z,x+d*cos(t)+center(s)-center(s+z),y+.185*z];
    };
    cone(s,x,h+r*.48,r*2.3,r*1.04,r*2.3,c);
    for(let i=0;i<count;i++){
      const angle=tau*i/count, dx=tau/count*.5;
      const edge=radial(angle,r,h);
      const color=i%2 ? white:c;
      beam(...radial(angle-dx,r,h-10),...radial(angle+dx,r,h-10),.63,21,color);
      beam(...edge,s,x,h+r*.95,.84,.84,white,true);
      beam(...radial(angle-dx,r*1.04,h-.19),...radial(angle+dx,r*1.04,h-.19),1.46,2.14,shadow);
      bead(...radial(angle,r*1.08,h),1.45,i%2 ? gold:ice);
    }
    upright(s,x,h+r+6,.51,.51,white,h+r-1);
    glow(s,x+3,h+r+4,6,2.95,.49,gold);
    bead(s,x,h+r+6,1.53,gold);
  }
  function carousel(s,side,big=false) {
    const r=big?18:13,x=side*(r+54),h=big?33:26;
    const c=side<0 ? pink:mint;
    const point=(t,k,y)=>{
      const u=s+sin(t)*k;
      return [u,x+k*cos(t)+center(s)-center(u),y+.185*(u-s)];
    };
    upright(s,x,h+8,5.62,5.62,navy);
    for(let k=0;k<8;k++)glow(s,x,10+k*3,6.1,1.4,6.1,k%2?white:gold,pi*k/16);
    cone(s,x,h+6,r*2.45,12,r*2.45,side<0?rose:royal);
    cone(s,x,h+12,14,9,14,lemon,0,0,0,true);
    bead(s,x,h+17,3.4,rose);
    for(let i=0;i<16;i++){
      const t=tau*i/16, dt=tau/32;
      const segment=(radius,y,w,d,color,lit=false) =>beam(...point(t-dt,radius,y),...point(t+dt,radius,y),w,d,color,lit);
      segment(r,h,2,5,navy);
      segment(r+1,h,1.41,3.36,i%2?c:white,true);
      segment(r+1,h-2.37,1.05,.86,gold,true);
      segment(r,9,5,4,shadow);
      segment(r+2.44,10.43,.58,.67,white,true);
      beam(...point(t,r,h+1.9),s,x,h+13,.87,.87,i%2?gold:white,true);
      bead(...point(t,r+2,h),1.81,i%2 ? rose:cyan);
      if(i%2!==0) continue;
      const [u,a,b]=point(t,r-1,16+1.9*cos(i*2.21)), k=(i%4 ? rose:cyan);
      beam(...point(t,r-1,10),...point(t,r-1,h-1.9),.48,.48,gold,true);
      // Lacquered carousel seahorses in three alternating heights.
      rock(u,a,b,4.71,2.2,2.29,k,t,0,0,true);
      box(u,a,b+.53,2,1.67,2.2,snow,t);
      rock(u,a+1.76,b+1.3,1.69,3.67,1.83,k,0,-.26,0,true);
      rock(u,a+2.27,b+2.76,2.33,1.51,1.61,lemon);
      cone(u,a+2.09,b+3.69,.75,1.28,.6,rose);
    }
  }
  function fairLights(s,n) {
    const c=[rose,cyan,gold,violet],base=clearance(s,4,44);
    for(const side of sides) {
      const x=side*39;
      upright(s,x,base+11,1.5,1.5,metal);
      glow(s,x,base*.57,1.53,base*.83,1.53,c[n%4]);
      bead(s,x,base+12,2.67,lemon);
      for(let j=0;j<4;j++)glow(s,x,14+j*3,1.95,1.18,1.95,white);
    }
    const p=t=>[s,t*39,base+10*t*t];
    for(let i=0;i<28;i++){
      const v=i/14-1;
      beam(...p(v),...p(v+1/14),.33,.33,navy);
      const [u,x,y]=p(v);
      box(u,x,y-.75,.31,1.62,.31,shadow);
      if(i%2===0)cone(u,x,y-2.74,2.34,3.19,2.34,c[(i+n)%4],0,0,pi,true);
      else bead(u,x,y-1.81,1.72,white);
    }
  }
  function marquee(s,side,label,c) {
    // Layering the booths lets the bulbs and letter strips read against the
    // busier silhouettes of the rides. Arrows always point in race direction.
    const x=side*51.5,yaw=-side*.44;
    upright(s,x,16,12,16,shadow);
    box(s,x,17,17,8,7,navy,yaw);
    const point=(k,h,z) => {
      const t=s+k*sin(yaw)-z*cos(yaw);
      return [t,x+k*cos(yaw)+z*sin(yaw)+center(s)-center(t),h+.185*(t-s)];
    };
    sign(...point(0,17,3.54),15,5.99,label,c,navy,yaw);
    for(const d of sides) {
      beam(...point(-8,17+d*3.6,3.65),...point(8,17+d*3.6,3.65),.74,.74,c,true);
      for(let j=-3;j<=3;j++)bead(...point(j*2.51,17+d*3.6,4.23),.78,white);
    }
    for(let i=0;i<8;i++){
      const dx=2*i-7;
      box(...point(dx,12,5.9),2.01,.92,7.55,i%2?white:c,yaw,0,-.17);
      box(...point(dx,11.28,9.43),2,1.22,.72,i%2?white:c,yaw);
    }
    for(let k=-2;k<=2;k++)bead(...point(k*2.7,9.9,8.48),1.31,gold);
    beam(...point(-8,7,7),...point(8,7,7),2.7,1.9,metal);
  }
  function pinball(s,side,tint) {
    // A row of oversized bumpers leans toward the lane. An illuminated
    // ball traces the triangular bank and disappears into the next stall.
    const x=side*54;
    upright(s,x,39,26,4,shadow);
    glow(s,x,38.69,27,.91,4.47,tint);
    for(let i=0;i<3;i++){
      const u=x+(i%2?.16:-.51)*side*10,y=14+9.1*i;
      arc(s-2.13,u,y,6,6,navy,2.4,14);
      arc(s-2.87,u,y,5.3,5.3,i%2?tint:gold,1.3,14);
      rock(s-2.98,u,y,8.9,8.9,3.73,tint);
      bead(s-4,u,y,3.9,white);
    }
    beam(s-3,side*43,15,s-3,side*62,31,.85,.85,white,true);
    bead(s-4,side*44,20,5.19,gold);
    crystal(s,x,46,8.2,tint,true);
  }
  function cup(s,side) {
    const x=side*52, y=33;
    upright(s,x,23,14,12,navy);
    box(s,x,21,17,2,14,lemon);
    box(s,x,25,5,9,5,gold);
    glow(s,x,18,14.4,2.26,12.4,rose);
    cone(s,x,y,18,15,18,0xffbc24,0,0,pi);
    glow(s,x,40.31,18,.98,15,lemon);
    for(const d of sides) {
      arc(s,x+d*8,35,5.45,6,gold,1.39,12);
      beam(s-4,x,32,s-4,x+d*6,39,.63,.63,lemon,true);
    }
    crystal(s-3,x,49,9.5,gold);
  }
  function finishDom() {
    const sideWave=j=>34+5.25*sin(j*pi/4);
    // The last ramp opens onto a floodlit awards bowl. A ridged scallop
    // canopy frames the finish line, fading into the star pavilion behind.
    for(const d of sides) {
      stands(2833,3101,d,2,Number(d>0));
      for(const s of [2851,2965,3054])flood(s-5*d,d,28,d<0?rose:cyan);
      cup(3036,d);
      for(let i=0;i<8;i++){
        const s=2836+i*33, w=sideWave(i);
        beam(s,47*d,w,s+33,47*d,sideWave(i+1),14,1.8,shadow);
        beam(s,39.58*d,w,s+33,39.58*d,sideWave(i+1),1.38,1.53,d<0?rose:cyan,true);
        beam(s,47*d,13,s,47*d,w+7,1.1,1.1,metal);
        beam(s,47*d,w+7,s,40*d,w,.43,.43,ice,true);
        if(i!==6)crystal(s,43*d,w+1,6.45,i%2?lemon:cyan,true);
      }
    }
    for(const s of [2870,2998]) {
      const y=clearance(s,7,19);
      arc(s,0,y,48,38,shadow,4.65,20,0,pi,false);
      arc(s-1.6,0,y-.96,47,37,gold,2.1,20,0,pi);
      arc(s-1.93,0,y-1.6,46,36,white,.84,20,0,pi);
      for(let i=1;i<20;i++)bead(s-3.1,47*cos(pi*i/20),y-1+37*sin(pi*i/20),1.6,i%2?rose:ice);
    }
    const t=length+96;
    box(t,0,7,148,34,11,navy);
    for(let i=-6;i<=6;i++){
      const h=32+9*cos(i*1.84), x=i*12;
      box(t,x,4,11.4,26,12,i%2?grape:royal);
      box(t,x,h*.5,12,h,10,shadow);
      cone(t,x,h+5,16,12,16,i%2?rose:cyan);
      bead(t,x,h+11,1.91,gold);
      panel(t-6.15,x,11,11.3,6.25,'crowd',white,grape);
    }
    for(let k=0;k<2;k++){
      glow(t,0,16+k*3,149,.81,12.47,k?rose:mint);
      arc(t-12-k,0,9,69-4*k,44-4*k,k?cyan:rose,2.57,24,0,pi);
    }
    mascot(t-7,0,40,17,gold);
    sign(t-11,0,16,42,11,'CHROMDOM',white,navy);
    for(const d of sides) {
      crystal(t-6,32*d,35,10.64,white);
      crystal(t-7,59*d,46,16.75,gold);
    }
  }
  function midway() {
    // Bulbs along the bank echo the rhythm of the overhead festoons.
    for(const d of sides) {
      for(let i=0;i<55;i++){
        const s=2023+i*15,t=s+15,x=d*37;
        const tint=[rose,lemon,cyan,white][i%4];
        strip(s,t,x,0,4.11,18,shadow);
        strip(s,t,x,8.64,4.63,.93,navy);
        strip(s,t,x,9.21,4.4,.69,tint,true);
        if(i%3===0) {
          mural(s,t,d*35.49,8.4,1.34,'checker',d<0?pink:mint,navy);
          upright(s,x,13,.44,.44,metal,7.42);
          glow(s,x,13,1.06,2.8,1.17,white);
          cone(s,x,14.75,2.13,1.59,2.12,tint);
        }
      }
    }
    for(const [s,d,r,h,c] of [
      [2090,1,18,21,rose],[2154,-1,13,18,cyan],[2246,1,14,20,gold],
      [2310,-1,17,24,rose],[2415,-1,13,15,mint],[2490,1,21,24,cyan],
      [2635,-1,16,18,gold],[2714,1,17,23,rose],[2818,-1,20,21,rose]
    ])tent(s,d,r,h,c);
    carousel(2171,1,true);
    carousel(2376,-1);
    carousel(2538,-1,true);
    carousel(2764,1);
    for(const [s,d,label,col] of [
      [2067,-1,'TWIST',lemon],[2212,-1,'POP',pink],[2322,1,'TWIST',lemon],
      [2446,1,'POP',pink],[2484,-1,'SPIN',cyan],[2600,1,'POP',pink],
      [2696,-1,'TWIST',lemon],[2781,-1,'SPIN',cyan]
    ])marquee(s,d,label,col);
    [2090,2260,2450,2620,2750].forEach((s,i)=>fairLights(s,i));
    pinball(2264,-1,cyan);
    pinball(2420,1,rose);
    pinball(2571,1,cyan);
    pinball(2730,-1,rose);
    wheel(2672,1,31);
    finishDom();
  }
  if(dome) {
    glasshouse(); pipe(); fairDistrict(); midway();
  }else{
    skyline();
    cityStadium(); docks(); downtown();
  }
}

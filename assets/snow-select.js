// Serialized with the game. Keep artwork, layout and interaction local to this
// factory so the picker can be opened again without leaving any global hooks.
export function SnowSelect(audio) {
  let root, canvas, sky, plate, live, ctx, buttons, images, courses, selected=-1, hover='';
  let width, height, portrait, scale, ox, oy, pixel, lens, badge, coarse, reduced;
  let previous, elapsed, since, wait, direction, sweep, accept, cancel, held, queue, dirty, repaint;
  const tau=Math.PI*2, gold='#ffeb48', white='#f6fbff', blue='#86eaff';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const pad=n=>String(n).padStart(2,'0');
  const number=n=>Math.round(n).toLocaleString('de-DE');
  function time(t) {
    if(!(t>0)) return '–:––,––';
    const ticks=Math.round(100*t);
    return Math.floor(ticks/6000)+':'+pad(Math.floor(ticks/100)%60)+','+pad(ticks%100);
  }

  // The cut corners, open counters and forward rake belong to the tour mark.
  // Vector outlines stay the same on consoles, Android and desktop browsers.
  const glyphs={
    A:'M0 12L4 0H9L13 12H9.2L8.6 10H4.4L3.8 12ZM5.2 7.3H7.8L6.5 3Z',
    B:'M0 0H9L11 2V5L9.8 6L11.2 7V10L9.2 12H0ZM3.6 2.8V4.7H7.4V2.8ZM3.6 7.3V9.2H7.6V7.3Z',
    C:'M11 0V3.2H3.7V8.8H11V12H2L0 10V2L2 0Z',
    D:'M0 0H8.9L11.6 2.7V9.3L8.9 12H0ZM3.7 3.2V8.8H7.1L7.9 8V4L7.1 3.2Z',
    E:'M0 0H10.5V3H3.7V4.6H9.5V7.3H3.7V9H10.5V12H0Z',
    F:'M0 0H10.5V3.2H3.7V5H9.4V8H3.7V12H0Z',
    G:'M11.5 0V3H3.7V9H8V7.5H5.7V4.8H11.5V10L9.5 12H2L0 10V2L2 0Z',
    H:'M0 0H3.7V4.4H7.9V0H11.6V12H7.9V7.6H3.7V12H0Z',
    I:'M0 0H3.7V12H0Z',
    K:'M0 0H3.7V4.5H5.3L8 0H12L8 5.8L12.1 12H8L5.3 7.6H3.7V12H0Z',
    L:'M0 0H3.7V8.6H10V12H0Z',
    M:'M0 0H4L7 5L10 0H14V12H10.4V5.8L7 10.8L3.6 5.8V12H0Z',
    N:'M0 0H3.8L8.3 6.4V0H11.9V12H8.1L3.6 5.6V12H0Z',
    O:'M2 0H10L12 2V10L10 12H2L0 10V2ZM3.7 3.2V8.8H8.3V3.2Z',
    P:'M0 0H9.4L11.4 2V6.8L9.4 8.8H3.7V12H0ZM3.7 3V5.8H7.7V3Z',
    R:'M0 0H9.5L11.5 2V6.4L9.7 8.2H9L12 12H7.8L5.3 8.4H3.7V12H0ZM3.7 3V5.5H7.8V3Z',
    S:'M11 0V3H3.6V4.5H9L11 6.5V10L9 12H0V9H7.4V7.4H2L0 5.4V2L2 0Z',
    T:'M0 0H11V3.3H7.4V12H3.6V3.3H0Z',
    U:'M0 0H3.7V8.8H7.9V0H11.6V10L9.6 12H2L0 10Z',
    W:'M0 0H3.6L5 7.9L7 0H10.3L12.3 7.9L13.7 0H17.3L14.4 12H10.5L8.65 5L6.8 12H2.9Z'
  };
  const advance={A:13,B:11.2,C:11,D:11.6,E:10.5,F:10.5,G:11.5,H:11.6,I:3.7,K:12.1,L:10,M:14,N:11.9,O:12,P:11.4,R:12,S:11,T:11,U:11.6,W:17.3,' ':5};
  const faces={
    frost:['#fff','#e8faff','#a3c4f6','#efffff'],
    sun:['#ffffae','#fff953','#ffb10c','#ffe65b'],
    ice:['#e4ffff','#80ffff','#1dbdf4','#85f9ff']
  };
  const path=d=>new Path2D(d);
  function paint(p,c,b,w=1) {
    if(typeof p==='string') p=path(p);
    if(c){ctx.fillStyle=c;ctx.fill(p,'evenodd')}
    if(b){ctx.strokeStyle=b;ctx.lineWidth=w;ctx.stroke(p)}
    return p;
  }
  function disk(x,y,r,c,b,w) {
    const p=new Path2D();
    p.arc(x,y,r,0,tau);
    return paint(p,c,b,w);
  }
  function shade(g,colors) {
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  const vertical=(y,h,...colors)=>shade(ctx.createLinearGradient(0,y,0,y+h),colors);
  const horizontal=(x,w,...colors)=>shade(ctx.createLinearGradient(x,0,x+w,0),colors);
  const glow=(x,y,r,...colors)=>shade(ctx.createRadialGradient(x,y,0,x,y,r),colors);
  function label(text,x,y,size,color=white,max=width,align='left',italic=false) {
    ctx.fillStyle=color;
    ctx.font=(italic?'italic ':'')+'bold '+size+'px Arial,Helvetica,sans-serif';
    ctx.textAlign=align;
    ctx.fillText(text,x,y,max);
  }
  function title(word,x,y,h,max,align='left',face='frost') {
    const chars=[...word.toUpperCase()];
    if(chars.some(c=>!advance[c])) {
      label(word,x,y+h,h*1.35,white,max,align,true);
      return;
    }
    const units=chars.reduce((sum,c)=>sum+advance[c]+1.25,1.3);
    const sx=Math.min(h/12,max/units), sy=h/12;
    const shift=align==='left'?0:align==='right'?1:.5;
    ctx.save();
    ctx.translate(x-units*sx*shift+sx*2.6,y);
    ctx.transform(sx,0,-.22*sx,sy,0,0);
    ctx.lineJoin='round';
    const ink=vertical(0,12,...faces[face]);
    for(const c of chars) {
      if(glyphs[c]) {
        const p=path(glyphs[c]);
        ctx.translate(0,.8);
        paint(p,'#203c84','#020627',1.18);
        ctx.translate(0,-.8);
        paint(p,null,'#091032',.85);
        paint(p,ink);
      }
      ctx.translate(advance[c]+1.25,0);
    }
    ctx.restore();
    return x-units*sx*shift;
  }

  // Six enamel badges, each with a separate silhouette cut into the chrome.
  const icons={
    city:'M-31 13H-27V-9L-17 -14V11H-14V-20L-9 -22L-7 -33L-5 -23L-1 -24V6L3 4V-13L14 -9V1L17 0V-17L26 -13V-3L34 -4C15 2 -4 13 -19 27L-13 17Z M-5 24Q7 11 31 4Q13 13 3 26ZM-10 -17H-6V-12H-10ZM-10 -8H-6V-3H-10Z',
    arena:'M-33 3Q-25 -14 -11 -15L-14 -10Q-24 -6 -27 4ZM-31 8Q0 21 31 8L24 21Q0 28 -24 21ZM-23 5Q-18 -6 -8 -9L-5 -6Q-12 0 -12 8ZM33 3Q25 -14 11 -15L14 -10Q24 -6 27 4ZM23 5Q18 -6 8 -9L5 -6Q12 0 12 8ZM0 -33L4.1 -24L14 -23L7 -16L9 -6L0 -11L-9 -6L-7 -16L-14 -23L-4.1 -24ZM-3 -5H3L5 9H-5Z',
    aurora:'M-34 -8Q-21 -31 -7 -12Q6 6 29 -21Q11 17 -8 -1Q-22 -15 -34 -8ZM-33 0Q-22 -10 -10 3Q7 19 34 -7Q13 27 -9 12Q-24 0 -33 0ZM-29 12Q-20 8 -7 18Q3 25 24 14Q6 32 -9 24Q-20 16 -29 12ZM9 -32L12 -24L19 -21L12 -18L9 -10L6 -18L-1 -21L6 -24Z',
    peak:'M-35 16L-19 -12L-14 -5L-2 -31L13 -3L19 -14L35 16L23 10L18 -2L15 2L22 18L6 10L2 -2L-2 2L-6 -4L-15 12ZM-20 20L-3 10L-6 19L13 21L-10 29L-8 22Z',
    timber:'M-9 -8L1 -33L13 -9L8 -10L17 4L11 2L21 18L5 14V29H-3V14L-19 18L-9 2L-15 4L-5 -10ZM-33 11L-26 -2H-30L-21 -19L-16 -9L-22 4H-18L-23 12ZM19 -10L22 -17L30 -1H26L33 11L24 9L18 -1H23Z',
    island:'M-11 13Q-4 0 -11 -10Q-15 -1 -26 1Q-25 -9 -17 -14Q-24 -13 -32 -8Q-30 -21 -16 -19Q-20 -24 -22 -28Q-11 -27 -9 -20Q-2 -30 11 -25Q2 -21 -2 -17Q10 -17 13 -7Q3 -11 -5 -11Q4 2 0 12ZM-30 14Q-17 11 -2 16Q12 21 30 8Q17 27 -4 21Q-19 16 -30 14ZM-17 22Q-7 27 10 26Q-1 32 -17 22ZM18 -7A7 7 0 1 1 18 7A7 7 0 0 1 18 -7Z'
  };
  const enamel={
    city:['#aefcff','#00bdff','#0257bc'],
    arena:['#ffafcb','#fa1874','#8f003c'],
    aurora:['#afffeb','#00ddb3','#006d74'],
    peak:['#f5cbff','#ba37fd','#53059d'],
    timber:['#ffe0a6','#ff730c','#a32f05'],
    island:['#fffda6','#ffce00','#b65e05']
  };
  function coin(c,x,y,r,chosen) {
    const colors=enamel[c.icon]||[white,c.color,'#042565'];
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(r/50,r/50);
    disk(0,4,50,'#040827c0');
    disk(0,0,50,vertical(-50,100,'#fff','#d9faff','#536695','#172351','#a9cefb'),'#0b1336',1.4);
    disk(0,0,45,vertical(-45,90,'#131d44','#939dc3','#d6eeff'),'#eaf6ff',.7);
    disk(0,0,42,glow(0,32,72,colors[0],colors[1],colors[2]),'#0d122e',2);
    disk(0,0,40,null,colors[0],1.2);
    const p=path(icons[c.icon]||icons.peak);
    ctx.translate(0,1.6);
    paint(p,colors[2],'#091339a0',2);
    ctx.translate(0,-1.6);
    paint(p,vertical(-23,52,'#fff','#eeffff','#c8d6ed','#f6ffff'));
    paint('M-37 -11C-27 -46 18 -50 34 -19Q5 -8 -37 -11Z',vertical(-38,30,'#ffffffe8','#ffffff15'));
    paint('M-31 33Q-9 51 20 40',null,'#ffffff97',1);
    if(chosen) disk(0,0,51,null,gold,2.1);
    ctx.restore();
  }
  function blink(x,y,r,a) {
    ctx.save();
    ctx.globalAlpha=a;
    ctx.translate(x,y);
    ctx.scale(r,r);
    paint('M-1 0Q0 -.05 0 -.64Q0 -.05 1 0Q0 .05 0 .64Q0 .05 -1 0','#fff');
    ctx.restore();
  }
  function flake(x,y,r,a) {
    ctx.save();
    ctx.globalAlpha=a;
    ctx.translate(x,y);
    ctx.scale(r/20,r/20);
    const p=path('M0 0V20M-4 12L0 16L4 12M-3 7L0 10L3 7');
    for(let i=0;i<6;i++) {
      paint(p,null,'#a8f6ff',1.7);
      ctx.rotate(tau/6);
    }
    ctx.restore();
  }
  function skyline() {
    const w=width,h=height,left=-ox/scale,top=-oy/scale;
    const span=w-left*2,tall=h-top*2;
    ctx.fillStyle=vertical(top,tall,'#050622','#15237c','#2459af','#112070','#060631');
    ctx.fillRect(left,top,span,tall);
    ctx.fillStyle=glow(w*.37,h*.56,w*.68,'#27ceffb8','#4879ff64','#12064a00');
    ctx.fillRect(left,top,span,tall);
    // A fractured ridgeline continues into the overscan on ultrawide screens.
    const noise=i=>.5+.5*Math.sin(i*17.77+Math.sin(i*27.1)*12.3);
    const cursor=i=>i*w/10;
    for(let i=Math.floor(left*10/w)-1;i<12-left*10/w;i++){
      const x=cursor(i),s=w/10;
      const y=h*(.12+noise(i)*.27),a=i%2?s*1.72:s*2.7;
      const p=path('M'+x+' '+y+'l'+a+' '+h*.55+'h'+(-2*a)+'Z');
      paint(p,vertical(y,h*.52,'#67c7ff70','#03075f2b','#00135622'));
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(a*.01,h*.0055);
      paint('M0 0L-100 100L-29 36L-27 30L-11 20Z','#94e8ff40');
      paint('M0 0L-9 36L-5 32L-25 79L-20 66L-51 88L-45 100H100Z','#07146973');
      paint('M0 0L26 26L21 23L35 40L23 31L14 19L16 24L7 12L4 13Z','#8cc8ff35');
      ctx.restore();
    }
    // Long cut lines on the blue, like light catching the edge of a board.
    for(let i=0;i<13;i++){
      const y=h*(.28+i*.009),bend=h*(.05+i*.02);
      const arc=new Path2D();
      arc.moveTo(left,h*.9+i*12);
      arc.bezierCurveTo(w*.31,bend,w*.62,h+y,w-left,h*.26+i*30);
      paint(arc,null,i%3?'#6694ff40':'#8deeff62',i%3?1:2.5);
    }
    for(let i=0;i<165;i++){
      const x=left+noise(i)*span,y=top+noise(i+9)*tall;
      disk(x,y,.4+noise(i-13)*1.5,'#c7ffff94');
    }
    flake(w*.074,h*.46,105,.17);
    flake(w*.954,h*.32,173,.14);
    flake(w*.65,h*.86,112,.16);
    ctx.fillStyle='#06124018';
    for(let i=top;i<h-top;i+=4)ctx.fillRect(left,i,span,1);
  }
  function masthead() {
    const w=width;
    const s=portrait?.8:1,x=portrait?30:62,y=portrait?23:27;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(s,s);
    paint('M-3 50L50 0L85 48L68 41L51 22L37 39L47 20L19 49L35 41L17 58L7 56L30 61L72 39L58 57L20 72Z',
      vertical(0,70,'#fff','#51e8ff','#6d92ff'),'#070839',3);
    paint('M-7 47L-5 39L17 36L12 42ZM2 33L5 27L28 25L22 31ZM41 64L102 34L75 58Z',gold);
    title('BERMUDA',95,9,29,233);
    title('SNOW TOUR',91,44,20,210,'left','sun');
    ctx.restore();
    const h=portrait?29:41;
    const ty=portrait?37:45;
    const slash=title('STRECKENWAHL',w-x,ty,h,portrait?395:w*.43,'right');
    ctx.save();
    ctx.translate(slash-9,ty);
    ctx.scale(h/39,h/39);
    paint('M-8 -1H2L-7 39H-17Z',gold);
    paint('M-25 -1H-15L-24 39H-34Z',blue);
    paint('M-42 -1H-32L-41 39H-51Z','#3c63cf');
    ctx.restore();
  }
  function chrome(d,base) {
    const steel=shade(ctx.createLinearGradient(0,base,width*.16,base+350),
      ['#f9ffff','#89a3d8','#fff','#23305a','#b5ddff','#36598e','#e6fbff']);
    paint(d,null,'#03062e',18);
    paint(d,null,steel,14);
    paint(d,null,'#eefaff',8);
    paint(d,null,'#223b73',5);
    paint(d,null,'#061431',3);
  }
  function rampArrow(x,y,dir,active,r) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(dir*r/40,r/40);
    disk(0,1,39,vertical(-37,75,'#879cce','#111656','#4256a1'),'#020623',4);
    disk(0,0,36,vertical(-36,72,'#425cbd','#111952','#0b1042'),'#bdedff',2.2);
    paint('M-15 -19H-1L17 0L-1 19H-15L1 0Z',active?gold:blue,'#03143a',2);
    ctx.restore();
  }
  function rail(y) {
    const w=width;
    const end=portrait?73:Math.min(205,86+w*.092);
    const spacing=(w-2*end)/(courses.length-1||1);
    const r=Math.min(portrait?47:66,spacing*.36);
    function arcY(x) {return y+(portrait?15:35)*(2*x/w-1)**2}
    const line=new Path2D();
    const left=-ox/scale-20;
    line.moveTo(left,arcY(left));
    line.quadraticCurveTo(w/2,2*y-arcY(left),w-left,arcY(w-left));
    paint(line,null,'#060b40b2',29);
    paint(line,null,vertical(y-17,47,'#18195a','#8287ce','#132172'),18);
    paint(line,null,'#0a1a64',10);
    paint(line,null,'#7cffff',2);
    if(!portrait){
      for(const d of [-1,1]) {
        const x=d<0?65:w-65, id=d<0?'prev':'next';
        rampArrow(x,arcY(x),d,hover===id,37);
        hit(id,x-49,arcY(x)-52,98,104);
      }
    }
    for(const [i,c] of courses.entries()) {
      const x=end+spacing*i;
      const up=i===selected,hot=hover===String(i);
      const cy=arcY(x);
      const radius=up?r*1.18:hot?r*1.06:r;
      if(up){
        disk(x,cy,radius*1.56,glow(x,cy,radius*1.56,'#ffa415','#ffe725a0','#fff15b00'));
        badge={x,y:cy,r:radius};
      }
      coin(c,x,cy,radius,up);
      if(!portrait){
        label(c.name,x,cy+r+43,23,'#040632',spacing-9,'center',true);
        label(c.name,x,cy+r+41,23,up||hot?gold:white,spacing-9,'center',true);
      }
      hit(String(i),x-spacing/2,cy-r*1.4,spacing,2.8*r+(portrait?0:26));
    }
  }
  function halo() {
    const {x,y,r}=badge;
    const s=reduced?0:Math.sin(elapsed*3.4);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(reduced?0:elapsed*.36);
    for(let i=0;i<3;i++) {
      const p=new Path2D();
      p.arc(0,0,r+7+s*1.4,0,1.25);
      paint(p,null,gold,2.8);
      ctx.rotate(tau/3);
    }
    ctx.restore();
    blink(x-r*.68,y-r*.72,19+3*s,.9);
  }
  function frame(top,bottom) {
    const w=width,h=bottom-top;
    let card,cut,details;
    if(portrait) {
      const t=top,b=bottom,s=t+h*.455;
      card='M98 '+t+'H696Q752 '+t+' 752 '+(t+69)+'V'+(b-74)+'Q752 '+b+' 682 '+b+
        'H100Q28 '+b+' 28 '+(b-71)+'V'+(t+75)+'Q28 '+t+' 98 '+t+'Z';
      cut='M98 '+t+'H696Q752 '+t+' 752 '+(t+69)+'V'+(s-14)+'Q470 '+(s+42)+' 28 '+s+
        'V'+(t+75)+'Q28 '+t+' 98 '+t+'Z';
      lens={x:28,y:t,w:724,h:s+13-t,p:path(cut)};
      details=[66,s+30,648,b-s-48];
      for(const d of [-1,1])hit(d<0?'prev':'next',d<0?14:w-127,t+(s-t)/2-70,113,140);
    } else {
      const l=56,r=w-56,t=top,b=bottom,m=w*.48;
      card='M'+(l+125)+' '+t+'H'+(r-175)+'Q'+r+' '+t+' '+r+' '+(t+146)+'Q'+r+' '+b+' '+(r-225)+' '+b+
        'H'+(l+207)+'Q'+l+' '+b+' '+l+' '+(b-193)+'V'+(t+102)+'Q'+l+' '+t+' '+(l+125)+' '+t+'Z';
      cut='M'+(m-20)+' '+t+'H'+(r-175)+'Q'+r+' '+t+' '+r+' '+(t+146)+'Q'+r+' '+b+' '+(r-225)+' '+b+
        'H'+(m+63)+'Q'+(m+127)+' '+(t+145)+' '+(m-20)+' '+t+'Z';
      lens={x:m-20,y:t,w:r-m+20,h,p:path(cut)};
      details=[116,t+27,m-120,h-60];
    }
    const p=path(card);
    ctx.save();ctx.translate(0,10);
    paint(p,'#03042ea8','#02042788',17);
    ctx.restore();
    chrome(p,top-5);
    paint(p,vertical(top,h,'#233c99','#101d65','#07103d','#111c59'),'#091036',3);
    ctx.save();
    ctx.clip(p);
    for(let i=0;i<34;i++){
      const stripe=new Path2D();
      stripe.moveTo(-50,top+17*i);
      stripe.quadraticCurveTo(w*.37,top+i*18-157,w*.7,top+22*i-218);
      paint(stripe,null,'#8dc6ff0b',2);
    }
    flake(portrait?w*.81:w*.39,top+h*.79,139,.066);
    ctx.fillStyle='#06124028';
    for(let i=top;i<bottom;i+=4)ctx.fillRect(0,i,w,1);
    ctx.restore();
    chrome(lens.p,top-5);
    metrics(...details);
  }
  function metrics(x,y,w,h) {
    const c=courses[selected],u=Math.min(1.34,h/325),f=Math.min(u,w/480);
    const color=c.color||blue;
    const labelSize=23*f,num=28*f;
    const upper=c.location.toLocaleUpperCase('de-DE')+'  /  '+c.type.toLocaleUpperCase('de-DE');
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle=color;
    ctx.transform(1,0,-.25,1,0,0);
    ctx.fillRect(9,0,94*f,31*f);
    ctx.restore();
    label(pad(selected+1)+' / '+pad(courses.length),x+51*f,y+23*f,21*f,'#090d38',89*f,'center',true);
    const hint={arena:'#ff99d5',peak:'#dbbeff',timber:'#ffba78'}[c.icon]||color;
    label(upper,x+116*f,y+24*f,22*f,hint,w-124*f,'left',true);
    title(c.name,x-5,y+h*.145,Math.min(w*.113,57*u),w);
    ctx.fillStyle=horizontal(x,w,'#728ff5',white,color,'#6daad000');
    ctx.fillRect(x,y+h*.383,w,2);
    blink(x+.16*w,y+h*.383,16,.9);

    const level=clamp(c.difficulty,1,5);
    const names=['Einsteiger','Leicht','Mittel','Schwer','Extrem'];
    const bar=level>4?'#ff646b':level>3?'#ffae43':level===3?gold:'#77ffc9';
    label('Schwierigkeit',x,y+h*.534,labelSize,'#b1d5ff',w*.35);
    ctx.save();
    ctx.translate(x+w*.38,y+h*.535);ctx.transform(1,0,-.24,1,0,0);
    for(let i=0;i<5;i++){
      const size=w*.055,tall=f*(14+i*3.1);
      const ink=vertical(-tall,tall,'#fff7',bar);
      ctx.fillStyle=i<level?bar:'#182867';
      ctx.fillRect(i*size,-tall,size-4,tall);
      ctx.strokeStyle=i<level?ink:'#5d76b0';
      ctx.lineWidth=1.5;
      ctx.strokeRect(i*size,-tall,size-4,tall);
    }
    ctx.restore();
    label(names[level-1],x+w-5,y+h*.534,26*f,bar,w*.30,'right',true);
    const left=x+w*.46,right=x+w;
    const split=x+w*.514;
    ctx.fillStyle=vertical(y+h*.58,h*.42,'#4e78c700','#4e78c7','#4e78c700');
    ctx.fillRect(x+w*.485,y+h*.58,2,h*.42);
    const row=(name,val,start,end,k,q=.43)=>{
      label(name,start,y+h*k,labelSize,'#b1d5ff',(end-start)*q);
      label(val,end,y+h*k,num,white,(end-start)*(.96-q),'right',true);
    };
    row('Länge',number(c.length)+' m',x,left,.735);
    row('Höhenmeter',number(c.drop)+' m',split,right,.735,.54);
    row('Bestzeit',time(c.best),x,left,.942);
    row('Highscore',c.record?number(c.record):'–––',split,right,.942,.47);
    ctx.fillStyle='#4363a6a6';
    ctx.fillRect(x,y+h*.81,w,1.3);
  }

  function preview(i,scaleIn) {
    const {x,y,w,h}=lens, img=images[i],c=courses[i];
    if(img?.complete && img.naturalWidth>0) {
      const z=Math.max(w/img.naturalWidth,h/img.naturalHeight)*scaleIn;
      const a=img.naturalWidth*z,b=img.naturalHeight*z;
      ctx.drawImage(img,x+(w-a)*.5,y+(h-b)*.5,a,b);
    } else {
      // The chooser remains usable while a preview is loading or offline.
      ctx.fillStyle=vertical(y,h,'#060934','#1d53a1',c.color);
      ctx.fillRect(x,y,w,h);
      flake(x+w*.23,y+h*.49,58,.32);
      flake(x+w*.76,y+h*.56,111,.19);
      coin(c,x+w*(portrait?.5:.55),y+h*.5,Math.min(w,h)*.34,false);
    }
  }
  function lensPicture() {
    const {x,y,w,h,p}=lens;
    const progress=reduced?1:clamp(since/.28,0,1);
    ctx.save();
    ctx.clip(p);
    const zoom=reduced?1:1+.018*(1-Math.cos(since*.65));
    if(progress<1 && previous!==selected){
      preview(previous,1.01);
      ctx.save();
      const edge=sweep>0?x:x+w;
      const cut=edge+sweep*(1-(1-progress)**2)*(w+100);
      const wipe=new Path2D();
      wipe.moveTo(edge,y);wipe.lineTo(cut,y);wipe.lineTo(cut-sweep*100,y+h);wipe.lineTo(edge,y+h);
      ctx.clip(wipe);
      preview(selected,zoom);
      paint(wipe,null,blue,5);
      ctx.restore();
    } else preview(selected,zoom);
    ctx.fillStyle=vertical(y,h,'#09184d4d','#061c5200','#071a5100','#07165052');
    ctx.fillRect(x,y,w,h);
    ctx.restore();
    paint(p,null,'#09204d',3);
    if(portrait) {
      rampArrow(72,y+h*.5,-1,hover==='prev',38);
      rampArrow(width-72,y+h*.5,1,hover==='next',38);
    }
  }
  function action(id,x,y,w,h,prompt,key,padLabel) {
    const isStart=id==='go',hot=hover===id;
    const metal=isStart
      ?vertical(0,h,hot?'#fffffd':'#fff79d','#ffdc30','#ffb914')
      :vertical(0,h,hot?'#6288f9':'#3456a3','#142b72','#111851');
    ctx.save();
    ctx.translate(x,y);
    ctx.transform(1,0,-.22,1,0,0);
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(11,3,w,h,16);
    else ctx.rect(11,3,w,h);
    ctx.shadowColor='#020627';
    ctx.shadowOffsetY=4*scale*pixel;
    ctx.fillStyle=metal;ctx.fill();
    ctx.shadowOffsetY=0;
    ctx.strokeStyle=isStart?'#fffee0':'#96bbf2';ctx.lineWidth=2.3;ctx.stroke();
    ctx.restore();
    const ink=isStart?'#11143d':white;
    const size=h*.4;
    if(!coarse) {
      const side=Math.min(75,w*.31);
      ctx.fillStyle=isStart?'#243061':'#d7efff';
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(x+16,y+h*.29,side,h*.52,6);
      else ctx.rect(x+16,y+h*.29,side,h*.52);
      ctx.fill();
      label(key,x+16+side/2,y+h*.665,h*.284,isStart?white:'#101c46',side-6,'center');
      disk(x+side+38,y+h*.55,h*.245,isStart?'#007557':'#c42e4c',white,1.4);
      label(padLabel,x+side+38,y+h*.664,h*.31,white,30,'center');
      label(prompt,x+w-15,y+h*.7,size,ink,w-side-77,'right',true);
    } else label(prompt,x+w/2+3,y+h*.7,size,ink,w-35,'center',true);
    hit(id,x-4,y-15,w+12,h+30);
  }
  function footer(top) {
    const h=height-top;
    const left=-ox/scale,right=width-left;
    const edge=path('M'+left+' '+(top+110)+'Q15 '+top+' 126 '+top+'H'+right);
    chrome(edge,top);
    ctx.fillStyle=vertical(top,h,'#223b91','#0d1859','#090b38');
    ctx.fill(new Path2D('M'+left+' '+(top+110)+'Q15 '+top+' 126 '+top+
      'H'+right+'V'+(height+oy/scale)+'H'+left+'Z'));
    const large=portrait&&height>=1260;
    const w=portrait?290:Math.min(259,width*.18);
    const btnH=portrait?(large?88:69):67;
    const btnY=portrait?height-btnH-18:top+(h-btnH)*.5;
    const go=width-w-(portrait?52:63);
    const back=portrait?51:go-w-32;
    const max=portrait?width-128:back-114;
    const words=courses[selected].description.split(' ');
    const f=portrait?(large?27:23):23;
    const center=top+(portrait?(btnY-top)/2:h/2);
    let at=0,length=Infinity;
    ctx.font='bold '+f+'px Arial,Helvetica,sans-serif';
    for(let i=1;i<words.length;i++){
      const a=words.slice(0,i).join(' '), b=words.slice(i).join(' ');
      const gap=Math.abs(ctx.measureText(a).width-ctx.measureText(b).width);
      const score=gap-(a.endsWith('.')?75:0);
      if(score<length){length=score;at=i}
    }
    const dx=portrait?81:92;
    ctx.save();
    ctx.translate(dx-45,center+3);
    paint('M0 -14H11L20 0L11 14H0L9 0ZM15 -14H26L35 0L26 14H15L24 0Z',gold);
    ctx.restore();
    label(words.slice(0,at).join(' '),dx,center-f*.15,f,white,max);
    label(words.slice(at).join(' '),dx,center+f*1.14,f,white,max);
    action('back',back,btnY,w,btnH,'Zurück','ESC','B');
    action('go',go,btnY,w,btnH,'Start','ENTER','A');
  }

  function hit(id,x,y,w,h) {
    Object.assign(buttons[id].style,{left:ox+x*scale+'px',top:oy+y*scale+'px',width:w*scale+'px',height:h*scale+'px'});
  }
  function fit() {
    const css=getComputedStyle(root);
    const safeX=Math.max(parseFloat(css.paddingLeft),parseFloat(css.paddingRight));
    const safeY=Math.max(parseFloat(css.paddingTop),parseFloat(css.paddingBottom));
    const w=Math.max(1,root.clientWidth||window.innerWidth),h=Math.max(1,root.clientHeight||window.innerHeight);
    const dx=Math.max(1,w-2*safeX),dy=Math.max(1,h-2*safeY);
    portrait=dx<dy*1.22;
    height=portrait?clamp(780*dy/dx,932,1620):890;
    width=portrait?780:clamp(height*dx/dy,1100,1640);
    scale=Math.min(dx/width,dy/height);
    ox=(w-width*scale)/2;
    oy=(h-height*scale)/2;
    pixel=Math.min(window.devicePixelRatio||1,Math.sqrt((coarse?3276800:8388608)/(w*h)));
    plate.width=canvas.width=Math.ceil(w*pixel);
    plate.height=canvas.height=Math.ceil(h*pixel);
    const ratio=Math.min(pixel,Math.sqrt(1000000/(w*h)));
    sky.width=Math.ceil(w*ratio);
    sky.height=Math.ceil(h*ratio);
    ctx=sky.getContext('2d',{alpha:false});
    stage(ratio);
    skyline();
    dirty=true;
  }
  function stage(px=pixel) {
    ctx.setTransform(scale*px,0,0,scale*px,ox*px,oy*px);
    ctx.lineJoin='round';
  }
  function draw() {
    if(dirty){
      // Cache the expensive chrome, type and badges. The game loop only
      // composites the preview, selection glint and moving snow while idle.
      ctx=plate.getContext('2d',{alpha:false});
      ctx.resetTransform();
      ctx.drawImage(sky,0,0,plate.width,plate.height);
      stage();
      masthead();
      rail(portrait?166:186);
      const top=portrait?263:339;
      const bottom=height-(portrait?(height<1260?190:222):136);
      frame(top,bottom-27);
      footer(bottom);
      dirty=false;
    }
    ctx=canvas.getContext('2d',{alpha:false});
    ctx.resetTransform();
    ctx.drawImage(plate,0,0);
    stage();
    lensPicture();
    halo();
    if(!reduced)for(let i=0;i<35;i++) {
      const t=elapsed*(17+i%8);
      const x=(width*((i*.618)%1)+Math.sin(i+t*.01)*23+t*.16)%width;
      const y=((i*.381%1)*height+t)%height;
      if(y<height*.29||x<35||x>width-35)
        disk(x,y,1+i%3,'#ddffffaa');
    }
    repaint=0;
  }
  function sound(action) {
    if(!audio?.ctx||!audio.bus?.sfx||audio.ctx.state!=='running')return;
    if(action==='go'){
      audio.tone('triangle',660,680,.08,.005,.14);
      audio.tone('sine',990,1320,.06,.003,.26,.055);
    }else if(action==='back')audio.tone('sine',490,205,.08,.005,.18);
    else audio.tone('triangle',530+selected*48,750+selected*48,.068,.003,.11);
  }
  function change(index) {
    const next=(index+courses.length)%courses.length;
    if(next===selected||queue!=null)return;
    sweep=index>selected?1:-1;
    previous=selected;
    selected=next;
    since=0;
    dirty=true;
    sound('step');
    announce();
  }
  function announce() {
    const c=courses[selected];
    live.textContent=c.name+', '+c.location+'. Schwierigkeit '+c.difficulty+' von 5. '+c.description;
    courses.forEach((v,i)=>buttons[i].setAttribute('aria-pressed',String(i===selected)));
  }
  function command(id) {
    if(queue!=null)return;
    if(id==='go'||id==='back'){
      queue=id==='go'?courses[selected].index:-1;
      sound(id);
    } else change(id==='next'?selected+1:id==='prev'?selected-1:Number(id));
  }
  function highlight(id) {
    if(hover!==id){hover=id;dirty=true}
  }
  function button(id,name) {
    const b=buttons[id]=document.createElement('button');
    b.type='button';
    b.setAttribute('aria-label',name);
    b.style.cssText='all:unset;display:block;position:absolute;cursor:pointer;touch-action:none';
    b.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(id)};
    b.onpointerleave=()=>highlight('');
    b.onfocus=()=>{if(b.matches(':focus-visible'))highlight(id)};
    b.onblur=()=>highlight('');
    b.onclick=e=>{
      if(e.detail===0||!swiped)command(id);
      root.focus({preventScroll:true});
    };
    root.appendChild(b);
  }
  let swiped=false,oldFocus;
  function mount() {
    oldFocus=document.activeElement;
    root=document.createElement('div');
    root.style.cssText='position:fixed;inset:0;z-index:500;overflow:hidden;background:#050621;touch-action:none;user-select:none;outline:none;'+
      'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    root.tabIndex=-1;
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Bermuda Snow Tour – Streckenwahl');
    canvas=document.createElement('canvas');
    plate=document.createElement('canvas');
    sky=document.createElement('canvas');
    canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    canvas.setAttribute('aria-hidden','true');
    root.appendChild(canvas);
    live=document.createElement('span');
    live.style.cssText='position:absolute;clip-path:inset(100%);width:1px;height:1px;overflow:hidden';
    live.setAttribute('aria-live','polite');
    root.appendChild(live);
    buttons={};
    courses.forEach((c,i)=>button(String(i),c.name));
    button('prev','Vorherige Strecke');
    button('next','Nächste Strecke');
    button('back','Zurück');
    button('go','Start');
    let gesture=null,lastWheel=-1;
    root.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      swiped=false;
      gesture=e;
    };
    root.onpointercancel=()=>{gesture=null};
    root.onpointerup=e=>{
      if(gesture?.pointerId!==e.pointerId)return;
      const dx=e.clientX-gesture.clientX,dy=e.clientY-gesture.clientY;
      gesture=null;
      swiped=Math.abs(dx)>Math.max(33,scale*56)&&Math.abs(dx)>1.3*Math.abs(dy);
      if(swiped)change(selected+(dx<0?1:-1));
    };
    root.onwheel=e=>{
      e.preventDefault();
      const value=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
      if(Math.abs(value)>2&&elapsed-lastWheel>.19) {
        change(selected+Math.sign(value));
        lastWheel=elapsed;
      }
    };
    root.onkeydown=e=>{
      if(e.key==='Tab') {
        const choices=Array.from(root.querySelectorAll('button'));
        const pos=choices.indexOf(document.activeElement);
        const next=e.shiftKey?Math.max(0,pos)-1:pos+1;
        choices[(next+choices.length)%choices.length].focus();
        e.preventDefault();
      } else if(e.target!==root){
        if(e.key==='Enter'||e.code==='Space')e.stopPropagation();
        else root.focus({preventScroll:true});
      }
    };
    root.oncontextmenu=e=>e.preventDefault();
    document.body.appendChild(root);
    root.focus({preventScroll:true});
    fit();
    window.addEventListener('resize',fit);
    announce();
  }
  function open(list,index=0,initial={accept:true,back:true}) {
    if(root)close();
    if(!list?.length)return;
    courses=list;
    previous=selected=Math.max(0,courses.findIndex(c=>c.index===index));
    direction=elapsed=wait=0;
    // Keep walking into the venue or holding the stick through a finish from
    // changing the saved course. Other directions remain immediately usable.
    held={...initial};
    accept=!!held.accept;
    cancel=!!held.back;
    since=1;
    hover='';
    queue=null;
    reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    coarse=window.matchMedia('(pointer: coarse)').matches;
    mount();
    images=courses.map((c,i)=>{
      if(!c.preview)return null;
      const img=new Image();
      img.decoding='async';
      img.fetchPriority=i===selected?'high':'low';
      img.onload=()=>{if(i===selected)repaint=1};
      img.src=c.preview;
      return img;
    });
    draw();
  }
  function close() {
    if(!root)return;
    window.removeEventListener('resize',fit);
    root.remove();
    // Drop the backing stores before the next level allocates its scenery.
    canvas.width=plate.width=sky.width=1;
    for(const img of images)if(img)img.onload=null;
    if(oldFocus?.isConnected)oldFocus.focus({preventScroll:true});
    selected=-1;
    courses=images=oldFocus=buttons=live=ctx=plate=sky=canvas=root=null;
  }
  function tick(input={},dt=0) {
    if(!root)return null;
    dt=clamp(dt,0,.1);
    elapsed+=dt;
    since+=dt;
    for(const axis of ['left','right','up','down'])if(!input[axis])held[axis]=false;
    const horizontal=Number(!!input.right&&!held.right)-Number(!!input.left&&!held.left);
    const dir=horizontal||Number(!!input.down&&!held.down)-Number(!!input.up&&!held.up);
    if(dir!==direction){
      if(dir)change(selected+dir);
      wait=.38;
    } else if(dir&&(wait-=dt)<=0){
      change(selected+dir);
      wait+=.165;
    }
    direction=dir;
    if(input.back&&!cancel)command('back');
    else if(input.accept&&!accept)command('go');
    cancel=!!input.back;
    accept=!!input.accept;
    const result=queue;
    queue=null;
    if(!reduced)repaint+=dt;
    if(dirty||repaint>=1/(since<.3?60:30)-1e-6)draw();
    return result;
  }
  return {open,close,tick,get active(){return !!root},get index(){return courses?.[selected]?.index??-1}};
}

// The hand-cut lettering is drawn from outlines so the painted boards and
// paper sleeves don't need a downloaded font. All coordinates use a 100-unit cap.
const type = {
 W:[114,'M0 29Q3 10 21 5L37 15Q29 19 30 30L33 66L45 80L55 67L51 31L43 22L61 5L74 17L70 26L73 65L86 79Q98 63 94 33L81 20L101 2L114 14L110 41Q107 78 79 100L59 79L39 100Q14 86 13 61L11 29Q8 23 0 29Z'],
 H:[99,'M0 28Q2 12 22 5L38 15L37 48L62 40L62 20L83 0L97 12L84 21L84 81L98 88L78 100L62 91L62 54L37 62L37 82L47 91L25 100L4 90L14 81L14 36Q16 21 0 28Z'],
 G:[85,'M77 19L65 32Q39 9 23 32L23 68L36 79L36 32L49 25L49 83L61 76L61 56L50 51L66 37L85 49L79 55L79 83L40 100Q4 94 3 55Q2 18 42 3L60 9L67 4Z'],
 a:[60,'M3 42L29 27L51 35L51 80L60 88L45 100L34 91L20 100L2 84L2 67L30 52L14 46L7 50ZM20 68L20 81L32 88L32 61Z'],
 l:[32,'M0 16L25 0L23 80L32 87L18 100L3 90L5 81L5 22Z'],
 c:[47,'M2 42L28 27L46 37L35 50L20 40L20 79L36 86L46 78L47 84L27 100L2 90Z'],
 h:[62,'M2 14L23 0L22 40L39 27L59 37L56 80L43 100L29 96L39 84L39 49L32 45L22 52L22 82L28 89L15 100L0 90L4 83L4 21Z'],
 i:[31,'M4 13L16 2L29 12L16 23ZM0 39L14 28L25 37L24 79L31 87L17 100L3 90L6 83L6 46Z'],
 r:[49,'M0 39L14 27L23 37L36 27L49 37L37 52L28 44L23 48L23 81L34 88L15 100L0 90L5 83L5 45Z'],
 s:[55,'M51 25L54 30L43 46L22 39L22 55L34 58L54 44L55 50L49 56L52 59L52 85L27 100L11 94L3 100L0 96L10 79L34 88L34 72L19 68L1 81L0 75L6 68L3 64L3 41L27 27L43 33Z'],
 o:[58,'M2 42L29 27L56 39L56 83L29 100L2 89ZM21 40L21 80L37 88L37 48Z'],
 d:[61,'M7 10L22 1L58 34L58 83L30 100L2 89L2 44L26 30L14 17ZM21 41L21 80L39 87L39 47Z'],
 e:[52,'M2 43L30 27L52 51L21 73L21 80L36 87L50 76L52 81L29 100L2 90ZM21 65L34 55L21 41Z'],
 n:[63,'M0 39L13 28L22 38L39 27L57 38L56 80L63 88L50 100L37 91L39 82L39 49L31 44L23 49L23 82L28 90L14 100L0 91L4 83L4 46Z'],
 t:[44,'M5 35L6 21L26 5L24 35L43 35L39 46L24 46L24 80L35 86L43 80L44 86L27 100L4 91L6 46L0 46L0 35Z'],
 g:[58,'M2 42L29 27L56 36L55 93Q52 118 16 117L3 107L12 97L24 109Q37 109 37 97L37 84L21 94L2 84ZM21 40L21 74L31 80L37 75L37 48Z']
};
function path(c,d){
  c.beginPath();
  const t=d.match(/[MLCQZ]|-?[0-9.]+/g);
  let i=0;
  while(i<t.length){
    const op=t[i++];
    if(op==='Z') c.closePath();
    if(op==='M') c.moveTo(+t[i++],+t[i++]);
    if(op==='L') c.lineTo(+t[i++],+t[i++]);
    if(op==='Q') c.quadraticCurveTo(+t[i++],+t[i++],+t[i++],+t[i++]);
    if(op==='C') c.bezierCurveTo(+t[i++],+t[i++],+t[i++],+t[i++],+t[i++],+t[i++]);
  }
}
export function lettering(c,text,x,y,w,h,fill='#fff0ce',arc=0){
  c.save();
  c.fillStyle=fill;
  const chars=Array.from(text);
  if(!chars.every(a=>type[a])){
    c.textAlign='center'; c.textBaseline='middle'; c.font='bold '+h+'px Georgia, serif';
    c.fillText(text,x+w/2,y+h*.54,w);
  }else{
    const width=chars.reduce((n,a)=>n+type[a][0]+2,-2), sx=w/width;
    let u=0;
    for(const a of chars){
      const [size,outline]=type[a], rel=(u+size/2)*2/width-1;
      c.save(); c.translate(x+u*sx,y+arc*rel*rel-2*arc*rel*size/width);
      c.rotate(Math.atan(4*arc*rel/w)); c.scale(sx,h/(text.includes('g')?117:100));
      path(c,outline); c.fill('evenodd'); c.restore();
      u+=size+2;
    }
  }
  c.restore();
}

export function makeWalachiSign(){
  const board=document.createElement('canvas');
  board.width=1536;board.height=512;
  const c=board.getContext('2d');
  let seed=683;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const gold='#dda965',ivory='#fff2cc';
  function grad(y,h,cols){
    const g=c.createLinearGradient(0,y,0,y+h);
    cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g;
  }
  const silhouette='M32 113Q80 114 87 70L541 50Q574 19 683 39Q766 -14 853 39Q962 19 995 50L1449 70Q1456 114 1504 113L1504 348Q1452 353 1449 390L1029 422Q897 495 768 498Q639 495 507 422L87 390Q84 353 32 348Z';
  path(c,silhouette);
  c.fillStyle=grad(10,487,['#512815','#86512b','#462413','#61331a','#341709']);c.fill();
  c.save(); c.clip();
  // Curved timber grain and small chisel scars under the raised letters.
  for(let i=0;i<1400;i++){
    const x=rand()*1760-260,y=rand()*512,w=24+rand()*346;
    c.lineWidth=.6+rand()*2.9;
    c.strokeStyle=rand()<.52?'#1f0a0352':'#ffce821c';
    c.beginPath();c.moveTo(x,y);
    c.bezierCurveTo(x+w*.4,y+rand()*20-10,x+w*.7,y-3,x+w,y+3*rand());c.stroke();
  }
  for(const y of [114,232,354]){
    c.fillStyle='#16090365'; c.fillRect(0,y,1536,2);
    c.fillStyle='#dca36e35'; c.fillRect(0,y+2,1536,2);
  }
  const shade=c.createRadialGradient(765,241,80,765,241,756);
  shade.addColorStop(0,'#1c0c041d');shade.addColorStop(.8,'#18080432');shade.addColorStop(1,'#130703ae');
  c.fillStyle=shade;c.fillRect(0,0,1536,512);c.restore();
  c.lineJoin='round';
  for(const [w,col] of [[22,'#251307'],[17,'#915328'],[10,gold],[4,'#814324']]){
    path(c,silhouette);c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  const ivoryTone=grad(35,325,[ivory,'#ffdea6','#fff6cf','#ffdfa0']);
  for(const [name,x,y,w,h,b] of [['Walachi',472,39,592,109,14],['Hirschhoden',245,164,1046,150,46]]){
    lettering(c,name,x+5,y+10,w,h,'#230b03',b);
    lettering(c,name,x+2,y+5,w,h,'#bc7a3d',b);
    lettering(c,name,x,y,w,h,ivoryTone,b);
  }
  for(const sign of [-1,1]){
    c.save(); c.translate(768,0);c.scale(sign,1);
    // Stag antlers with tapered points, echoed on either end of the shield.
    const antler='M547 314Q541 268 596 237Q571 221 571 191Q588 219 611 218Q613 191 587 164Q552 135 563 103Q569 137 607 154Q597 127 622 99Q609 135 635 176Q643 199 636 215Q666 198 649 159Q628 124 649 97Q640 134 674 161Q692 137 686 113Q716 145 685 185Q677 228 629 251Q567 274 566 310L574 325L546 333Z';
    c.save();c.translate(2,7);path(c,antler);c.fillStyle='#1f0c05';c.fill();c.restore();
    path(c,antler);c.fillStyle=ivoryTone;c.fill();
    c.save();c.translate(392,131); c.rotate(-.05); c.fillStyle=gold;
    path(c,'M-79 0L-40 -5L-9 0L-40 5Z');c.fill();c.restore();
    c.strokeStyle='#c19c49'; c.lineWidth=4;c.beginPath();c.moveTo(150,411);c.quadraticCurveTo(214,406,277,360);c.stroke();
    for(let i=0;i<6;i++){
      c.save();c.translate(156+20*i,409-i*i*1.60); c.rotate(i%2?2.16:3.60); c.scale(.80,.86);
      path(c,'M0 0Q-16 -23 -65 -9Q-53 20 0 0');
      c.fillStyle=grad(-15,30,['#dbc676','#99a047','#525c22']);c.fill();
      c.beginPath();c.moveTo(0,0);c.lineTo(-53,-6);c.strokeStyle='#596021';c.lineWidth=2.2;c.stroke();c.restore();
    }
    c.restore();
  }
  // Fire-roasted pair and grill marks.
  for(const sign of [-1,1]){
    c.save();c.translate(768+sign*74,396);c.rotate(.39*sign);
    const meat=c.createRadialGradient(-26,-23,6,-3,-5,90);
    ['#ffd198','#dd8242','#ab4619','#411405'].forEach((v,i)=>meat.addColorStop(i/3,v));
    c.beginPath();c.ellipse(0,0,85,69,0,0,Math.PI*2);c.fillStyle=meat;c.fill();c.lineWidth=7;c.strokeStyle='#2c1005';c.stroke();c.clip();
    for(let i=0;i<175;i++){
      c.fillStyle=rand()>.5?'#ffebc77e':'#5422105c';c.beginPath();c.arc(170*rand()-85,140*rand()-70,rand()*4,0,Math.PI*2);c.fill();
    }
    for(let j=-2;j<=2;j++){
      c.save();c.translate(30*j,Math.abs(j)*8);
      path(c,'M-9 -89Q-24 -28 0 13Q-11 -28 3 -89Z');c.fillStyle='#4b1907';c.fill();c.restore();
    }
    c.restore();
  }
  return board;
}

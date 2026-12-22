// FROMRENOWITHLOVE, René's handstyle in a 1280 × 400 frame.
// Consecutive pairs are corners. Bracketed points sweep the flat marker tip.
const lettering=[
 // F
 [47,158,[85,133,156,132],138,158,90,166,86,215,114,204,107,225,84,235,
  78,315,56,335,62,238,34,247,49,222,64,219,66,170,39,181],
 // R
 [118,186,[168,139,184,167],[199,192,145,229],[160,250,195,297],
  [175,300,136,253],131,293,110,307,122,204,116,212],
 [141,189,137,215,[167,191,164,181],[159,177,141,189]],
 // O
 [224,158,[260,133,252,205],[249,277,214,287],[173,300,184,219],
  [188,170,235,151],226,170,[210,184,205,224],[200,274,213,263],
  [229,254,233,218],[237,173,217,192]],
 // M
 [252,284,264,151,284,137,300,206,326,129,344,143,337,269,314,285,
  325,192,292,254,281,200,273,268],
 // R
 [342,128,[373,96,432,83,442,119],[450,150,384,203],
  [403,235,450,277],[434,275,377,230],372,279,347,303,
  359,151,350,158],
 [383,139,379,180,[408,154,416,128],[414,118,383,139]],
 // E
 [435,170,449,143,518,122,515,147,469,162,463,197,499,184,494,205,
  460,219,454,244,507,226,485,254,434,261,443,168],
 // N
 [497,262,521,124,538,108,563,192,583,85,600,108,570,261,534,174,522,249],
 // O
 [638,108,[677,84,655,178],[638,266,599,247],[573,236,591,175],
  [603,124,645,104],635,131,[617,143,609,187],[601,232,616,220],
  [632,206,636,164],[648,122,625,148]],
 // W
 [664,126,684,106,682,196,714,129,726,180,750,94,764,116,726,247,
  707,186,666,257],
 // I
 [771,139,793,118,775,233,755,241],
 // T
 [773,108,796,94,889,73,868,98,839,108,822,241,800,245,816,111,773,116],
 // H
 [869,122,892,102,882,165,916,152,924,98,950,76,924,230,901,244,
  912,175,878,187,872,225,847,240,855,192,844,196,854,173,860,171],
 // L
 [958,90,985,57,958,210,990,199,983,222,934,231],
 // O
 [1039,88,[1078,58,1056,148],[1044,219,1009,204],[983,196,998,145],
  [1011,104,1046,82],1036,108,[1024,121,1015,151],[1006,190,1023,179],
  [1037,163,1040,132],[1045,100,1027,123]],
 // V
 [1067,102,1089,74,1093,163,1142,53,1153,73,1084,212],
 // E
 [1140,121,1158,89,1214,69,1207,96,1163,112,1153,143,1193,127,1181,152,
  1145,166,1139,186,1211,157,1183,191,1114,211,1148,119],
 // Fast backslashed underline and a forked tip
 [62,351,[233,292,663,269,1053,233],1029,249,[359,300,62,351]],
 [376,345,[707,278,1082,253],1074,239,1127,258,1049,296,1064,276,[714,290,376,345]],
 // Quotation marks, left
 [78,124,[76,96,58,80],83,75,91,117],
 [103,112,112,72,131,84,113,113]
];
const heart=[
 [1168,317,[1143,270,1124,241,1151,227],[1166,218,1178,245,1179,249],
  [1201,205,1244,203,1230,239],[1221,257,1170,286,1168,317]]
];
const highlights=[
 [1147,254,[1136,232,1157,235],[1147,240,1147,254]],
 [1194,245,[1211,217,1220,229],[1215,228,1194,245]]
];
function outline(ctx,shapes){
 ctx.beginPath();
 for(const path of shapes){
  ctx.moveTo(path[0],path[1]);
  for(let i=2;i<path.length;i++){
   const p=path[i];
   if(typeof p==='number')ctx.lineTo(p,path[++i]);
   else if(p.length===4)ctx.quadraticCurveTo(...p);
   else ctx.bezierCurveTo(...p);
  }
  ctx.closePath();
 }
}
const ink='#100e14',chalk='#fff7e2',red='#f3273d';
function paint(ctx,shapes,color){
 outline(ctx,shapes);
 ctx.strokeStyle=ink;ctx.lineWidth=17;ctx.stroke();
 ctx.strokeStyle=chalk;ctx.lineWidth=12;ctx.stroke();
 ctx.fillStyle=color;ctx.fill();
}
// Seeded spray keeps specks stationary during the reveal, including on peers.
function scatter(ctx){
 let seed=34147;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const [x,y,a,b] of [[85,187,57,65],[214,154,57,36],[381,95,85,76],[690,287,199,58],
  [269,312,165,48],[925,112,120,71],[1110,102,101,74],[1164,260,75,79]]){
  ctx.beginPath();
  for(let i=0;i<105;i++){
   const u=x+(rand()+rand()-1)*a*1.35,v=y+(rand()+rand()-1)*b*1.35,r=.45+rand()**8*3.65;
   ctx.moveTo(u+r,v);ctx.arc(u,v,r,0,Math.PI*2);
  }
  ctx.globalAlpha=.72;ctx.fillStyle=x===1164?red:ink;ctx.fill();
 }
 ctx.globalAlpha=1;
}
export function drawTag(ctx,w,h,progress=1){
 ctx.clearRect(0,0,w,h);
 if(!(progress>0))return;
 ctx.save();
 ctx.scale(w/1280,h/400);
 if(progress<1){
  ctx.beginPath();ctx.rect(0,0,1280*progress,400);ctx.clip();
 }
 ctx.lineJoin='round';ctx.lineCap='round';
 scatter(ctx);
 ctx.save();
 ctx.translate(3,6);outline(ctx,lettering);ctx.strokeStyle=ink;ctx.lineWidth=18;ctx.stroke();
 ctx.restore();
 paint(ctx,lettering,ink);
 // Sags beneath the underline taper and bead as the paint dries.
 ctx.beginPath();
 for(const [x,y,len,r] of [[107,351,27,2.1],[124,347,15,1],[284,324,38,1.8],
   [447,345,16,2],[556,326,49,2.8],[567,324,20,1],[793,297,20,1.5],[934,283,38,2.5]]){
  ctx.moveTo(x-r,y);
  ctx.quadraticCurveTo(x,y+len*.48,x-r,y+len);
  ctx.bezierCurveTo(x-r*2,y+len+r*4,x+r*3,y+len+r*4,x+r,y+len);
  ctx.lineTo(x+r,y);
 }
 ctx.fillStyle=ink;ctx.fill();
 paint(ctx,heart,red);
 outline(ctx,highlights);ctx.fillStyle=chalk;ctx.fill();
 ctx.restore();
}

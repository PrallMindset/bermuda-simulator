// Tour catalogue and the active race profile. CPU, GPU and network use the
// same course indices. -1 restores the original training and time-trial layout.
export function createSnowTour(Pt,is,SnowLayout) {
  const tracks=[
    ['Neonhafen','Hafenstadt','city',2700,3,'#25e9ff','Stadtrennen','Am ersten Doppelkicker liegt der Ring links. Rechts kommst du flacher zur Rail.', ['FLUTLICHT','KAI 07','HOCHBAHN'],[840,1770,2700]],
    ['Chromdom','Messepark','arena',3060,3,'#ff53a3','Trickpark','Fahr in der Pipe die Wand hoch und löse die Kante. Nimm den Schwung zur nächsten Rail mit.', ['GLASDACH','MEGAPIPE','LICHTSPIEL'],[990,2040,3060]],
    ['Polarlicht','Nordfjord','aurora',2220,1,'#6affbb','Nachtslalom','Lenk vor dem Eis ein. Rechts am See wartet die lange Rail.', ['SLALOM','WALDLICHT','NORDUFER'],[720,1500,2220]],
    ['Gipfelsturm','Hochalpen','peak',3600,5,'#c394ff','Abfahrt','Nimm nach dem Viadukt die linke Schanze. Für den letzten Ring mittig aufladen.', ['GRAT','VIADUKT','KLAMM'],[1200,2490,3600]],
    ['Kupferwald','Westküste','timber',3210,4,'#ff9941','Waldabfahrt','Am Bahndamm kannst du links drei Rails verbinden. Rechts liegen die Sprünge.', ['RIESENHAIN','SÄGEWERK','BAHNDAMM'],[1110,2220,3210]],
    ['Eisbrand','Playa Nevada','island',2460,2,'#ffda34','Gletscher','Lenk im Eistunnel früh um. Nimm am Strand links den hohen Doppelkicker.', ['GLETSCHER','EISTUNNEL','PLAYA'],[870,1650,2460]],
  ];
  const list=tracks.map(([name,location,icon,length,difficulty,color,type,description,zones,gates],index)=>({
    index,name,location,icon,length,drop:Math.round(length*Pt.slope),difficulty,color,type,description,zones,gates,
    preview:'./assets/tour/'+icon+'.webp',best:0,record:0
  }));
  const basePt={...Pt},baseRace={...is},cache=[];
  return {list,current:null,
    get room(){return this.current?-3-this.current.index:-2},
    get lengthLimit(){return basePt.length},
    get practiceSpots(){return basePt.ramps.length},
    read(){
      for(const row of list){
        try{
          const values=JSON.parse(localStorage.getItem('bermuda-tour-1-'+row.icon));
          if(Number.isFinite(values?.time)&&values.time>0)row.best=values.time;
          if(Number.isSafeInteger(values?.score)&&values.score>0)row.record=values.score;
        }catch{}
      }
    },
    finish(time,score){
      if(!this.current)return;
      const row=list[this.current.index];
      if(!row.best||time<row.best)row.best=time;
      row.record=Math.max(row.record,score);
      try{localStorage.setItem('bermuda-tour-1-'+row.icon,JSON.stringify({time:row.best,score:row.record}))}catch{}
      return row.best;
    },
    set(index=-1){
    const meta=list[index],next=meta?(cache[index]??={...meta,...SnowLayout(index)}):null;
    Object.assign(Pt,basePt);
    Object.assign(is,baseRace);
    if(next){
      if(!next.rampAt){
        next.rampAt=[];
        for(const ramp of next.ramps)
          for(let s=ramp[0]-ramp[4];s<=ramp[0];s++)(next.rampAt[s]??=[]).push(ramp);
      }
      for(const field of ['length','ramps','rings','cruise','boost','gravity','bankStart','bank'])
        if(next[field]!=null)Pt[field]=next[field];
      for(const field of ['gates','pads','rails','ice','field'])
        if(next[field]!=null)is[field]=next[field];
      is.names=next.zones;
    }
    this.current=next;
    return next;
  }};
}

export function installCourses(code,layout) {
  const old='const $e=Ae.fixedDt,Jo=a=>46*Math.sin(a/87)-15*Math.sin(a/42),cl=a=>46/87*Math.cos(a/87)-15/42*Math.cos(a/42);';
  const base='function js(a,t){const e=Pt.bank*';
  if(!code.includes(old) || !code.includes(base))throw Error('Missing Alpine profile');
  return code.replace(old,()=>`const SnowTour=(${createSnowTour})(Pt,is,${layout});
const noSnowRamps=[],snowRampsAt=s=>SnowTour.current?(SnowTour.current.rampAt[Math.floor(s)]??noSnowRamps):Pt.ramps;
const $e=Ae.fixedDt,Jo=a=>SnowTour.current?SnowTour.current.center(a):46*Math.sin(a/87)-15*Math.sin(a/42),
cl=a=>SnowTour.current?SnowTour.current.tangent(a):46/87*Math.cos(a/87)-15/42*Math.cos(a/42);`)
    .replace('for(const[s,i,n,o,r]of Pt.ramps)if(!(a<s-r||a>s','for(const[s,i,n,o,r]of snowRampsAt(a))if(!(a<s-r||a>s')
    .replace('of Pt.ramps){if(u>A||u<A-w','of snowRampsAt(u)){if(u>A||u<A-w')
    .replace(base,'function js(a,t){const e=SnowTour.current?SnowTour.current.ground(a,t):Pt.bank*');
}

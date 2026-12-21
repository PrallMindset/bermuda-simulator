// The tour is built from standard Three primitives. Bucketed instances and
// one sign atlas per race keep the GPU work independent of course length.
export function SnowArt(scene,course,palette,decorate) {
  const shadow=SnowBake(course);
  const block=144, chunks=new Map(), slots=new Map(), tmp=new os, tint=new Nt;
  let seed=87331+course.index*129148;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const xWorld=(s,x)=>Jo(s)+x, yWorld=(s,y)=>y-Pt.slope*s;
  const bins=s=>{
    const id=Math.floor(s/block);
    if(!chunks.has(id))chunks.set(id,{from:id*block,to:(id+1)*block,solid:new Map,xyz:[],uv:[],idx:[]});
    return chunks.get(id);
  };
  const cube=new Vt, taper=new So(.5,1,7), stone=new Jm(.5);
  const shapes=[cube,taper,stone], plain=new Ee({flatShading:true}), bright=new Ct();
  const depth=new S(0,0,1),from=new S(),to=new S();
  function write(s,kind,color,lit) {
    const group=bins(s).solid,key=kind+(lit?3:0);
    if(!group.has(key))group.set(key,[]);
    const rows=group.get(key);
    tmp.updateMatrix();
    tint.set(color);
    rows.push(...tmp.matrix.elements,tint.r,tint.g,tint.b);
  }
  function shape(kind){
    return function(s,x,y,w,h,d,color,yaw=0,roll=0,pitch=0,lit=false) {
      tmp.position.set(xWorld(s,x),yWorld(s,y),-s);
      tmp.rotation.set(pitch,yaw,roll,'YXZ');
      tmp.scale.set(w,h,d);
      if(!lit)shadow.cast(s,x,y,w,h,d,kind);
      write(s,kind,color,lit);
    };
  }
  const box=shape(0),cone=shape(1),rock=shape(2);
  function beam(s,x,y,t,u,v,w,h,color,lit=false){
    from.set(xWorld(s,x),yWorld(s,y),-s);
    to.set(xWorld(t,u),yWorld(t,v),-t);
    tmp.position.lerpVectors(from,to,.5);
    tmp.scale.set(w,h,Math.max(.001,from.distanceTo(to))+.025);
    // Keep a horizontal cross section on road-aligned beams. An axis-angle
    // alignment becomes unstable when a rail is almost exactly downhill.
    tmp.quaternion.setFromUnitVectors(depth,from.sub(to).normalize());
    if(!lit)shadow.span(s,x,y,t,u,v,w,h);
    write((s+t)*.5,0,color,lit);
  }
  function panel(s,x,y,w,h,pattern,ink,paper,yaw=0,roll=0){
    const key=[pattern,ink,paper].join('|');
    if(!slots.has(key))slots.set(key,{pattern,ink,paper,id:slots.size});
    const {id}=slots.get(key);
    const bin=bins(s),start=bin.xyz.length/3,cy=Math.cos(yaw),sy=Math.sin(yaw);
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      const vx=(a-.5)*w,vy=(b-.5)*h;
      const X=vx*Math.cos(roll)-vy*Math.sin(roll),Y=vx*Math.sin(roll)+vy*Math.cos(roll);
      bin.xyz.push(xWorld(s,x)+cy*X,yWorld(s,y)+Y,-s-sy*X);
      bin.uv.push((id%4+.009+.982*a)/4,Math.floor(id/4)+.034+.932*(1-b));
    }
    bin.idx.push(start,start+1,start+2,start,start+2,start+3);
  }
  function sign(s,x,y,w,h,text,ink,paper,yaw,roll){panel(s,x,y,w,h,'txt'+text,ink,paper,yaw,roll)}
  const ground=(s,x=0)=>js(s,x);
  decorate({course,box,cone,rock,beam,sign,panel,random,ground});
  // Segmented low sidewalls preserve the complete rideable 64-metre piste.
  const charcoal=0x171933,accent=course.color, led=0xf5ffff;
  for(let k=-40;k<course.length+68;k+=8)for(const d of [-1,1]){
    const x=32.4*d, h=ground(k,32*d), z=ground(k+8,32*d);
    beam(k,x,h-.55,k+8,x,z-.55,.66,2.4,charcoal);
    beam(k,x,h+.68,k+8,x,z+.68,.68,.14,(k%32)?accent:led,true);
    if(k%32===0)box(k,x,h+1,.38,1.8,.4,accent,0,0,0,true);
  }
  for(const [a,b,x]of is.rails){
    for(let s=a;s<b;s+=2){
      const t=Math.min(b,s+2);
      beam(s,x,.6,t,x,.6,.23,.26,charcoal);
      beam(s,x,.76,t,x,.76,.22,.085,0xffcb32,true);
      if((s-a)%6===0)box(s,x,.3,.16,.68,.22,charcoal);
    }
    for(const s of [a,b])box(s,x,.32,.3,.72,.28,0xff540f);
  }
  // Arena gantries sit high and span the whole track. Posts never intrude
  // on the bank or the camera path, even on maximum lateral input.
  [15,...course.gates].forEach((s,i)=>{
    // Maximal bank approaches have greater clearance needs than the
    // straight racing line. Keep even the side braces out of the envelope.
    const overhead=[27,29,27,33,29,26][course.index];
    const y=ground(s)+(i?overhead:10.6);
    const label=i===0?course.name.toUpperCase():i===3?'ZIEL  ///  BERMUDA':'0'+(i+1)+'   '+course.zones[i];
    for(const d of [-1,1]){
      const x=d*35.1;
      box(s,x,(y-2)/2,1.85,y+11,2.7,charcoal);
      box(s+1.4,x,(y-2)/2,.83,y+10,.24,accent,0,0,0,true);
      beam(s,x,y-4,s,d*24,y,1,1,accent,true);
      panel(s-1.6,d*23,y,17,4.2,i===3?'checker':'chevron',accent,charcoal);
    }
    box(s,0,y,71.9,4.74,2.7,charcoal);
    box(s-1.44,0,y-2.27,69,.24,.18,accent,0,0,0,true);
    box(s-1.44,0,y+2.27,69,.23,.18,led,0,0,0,true);
    sign(s-1.58,0,y,30,4.28,label,led,charcoal);
  });
  palette.bake=shadow.cells;
  const rows=Math.max(1,Math.ceil(slots.size/4));
  const css=value=>typeof value==='number'?'#'+value.toString(16).padStart(6,'0'):value;
  const atlas=Ad(2048,128*rows,g=>{
    for(const {pattern,ink,paper,id} of slots.values()) {
      g.save();g.translate(id%4*512,Math.floor(id/4)*128);
      g.beginPath();g.rect(0,0,512,128);g.clip();
      g.fillStyle=css(paper);g.fillRect(0,0,512,128);g.fillStyle=css(ink);
      if(pattern.startsWith('txt')){
        const label=pattern.slice(3);
        g.font='italic 900 88px Arial, sans-serif';
        g.textAlign='center';g.textBaseline='middle';
        const scale=Math.min(2.1,460/Math.max(1,g.measureText(label).width));
        g.translate(256,69);g.scale(scale,1);
        g.fillText(label,0,0);
      }else if(pattern==='crowd'){
        const jackets=[css(ink),css(ink),'#ccff80','#1651ff','#ff353d','#e9eaff','#14959c','#7a2066'];
        for(let l=0;l<6;l++)for(let j=0;j<29;j++){
          const x=j*18+random()*5-3,y=l*20+random()*7;
          g.fillStyle=jackets[Math.floor(random()*jackets.length)];
          g.fillRect(x,y+5,12,16);
          if(random()<.5)g.fillRect(x+11,y-3,3,13);
          g.fillStyle=random()>.8?'#4b2734':'#e2af97';g.fillRect(x+3,y,6,6);
        }
      }else if(pattern==='arrows'||pattern==='chevron'){
        if(pattern==='arrows')for(let j=-1;j<6;j++){
          g.beginPath();g.moveTo(j*100,0);g.lineTo(j*100+55,0);g.lineTo(j*100+100,64);
          g.lineTo(j*100+55,128);g.lineTo(j*100,128);g.lineTo(j*100+45,64);g.fill();
        }else for(let j=0;j<4;j++){
          g.beginPath();g.moveTo(j*128,72);g.lineTo(j*128+64,10);g.lineTo(j*128+128,72);
          g.lineTo(j*128+128,116);g.lineTo(j*128+64,54);g.lineTo(j*128,116);g.fill();
        }
      }else if(pattern==='checker'){
        for(let i=0;i<16;i++)for(let j=0;j<4;j++)if((i+j)%2)g.fillRect(i*32,j*32,32,32);
      }else if(pattern==='windows'){
        for(let j=0;j<10;j++)for(let k=0;k<8;k++){
          g.globalAlpha=random()>.65?.73+.27*random():random()*.23;
          g.fillRect(64*k+10,12*j+5,46,8);
        }
      }else {
        for(let k=0;k<19;k++){g.globalAlpha=k%3?.55:1;g.fillRect(8,k*7,496,3)}
      }
      g.restore();
    }
  });
  const labels=new Ct({map:atlas,side:je});
  const groups=[];
  for(const part of chunks.values()){
    const root=new ot;
    for(const [key,data]of part.solid){
      const mesh=new Ls(shapes[key%3],key<3?plain:bright,data.length/19);
      for(let j=0,i=0;j<data.length;j+=19,i++){
        tmp.matrix.fromArray(data,j);
        mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,tint.fromArray(data,j+16));
      }
      root.add(mesh);
    }
    if(part.idx.length){
      for(let i=1;i<part.uv.length;i+=2)part.uv[i]=1-part.uv[i]/rows;
      const geo=new Pe;
      geo.setAttribute('position',new ee(part.xyz,3));geo.setAttribute('uv',new ee(part.uv,2));geo.setIndex(part.idx);
      root.add(new U(geo,labels));
    }
    root.visible=false;
    groups.push({mesh:root,min:part.from-95,max:part.to+95});
    scene.add(root);
  }
  return function cull(s){
    for(const g of groups)g.mesh.visible=s+palette.far>=g.min&&s-105<g.max;
  };
}

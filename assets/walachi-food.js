import {lettering} from './walachi-sign.js';

// Walachi's food is authored at hand scale (+Z faces the customer).
// Bake each serving once, then clone only its scene nodes on hand-off.
const kitchen = new WeakMap();
const tau = Math.PI * 2;
const {sin,cos} = Math;
function generator(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

function foodAtlas(T) {
  const rand=generator(5891);
  const surface=document.createElement('canvas');
  surface.width=512;
  surface.height=1024;
  const c=surface.getContext('2d');
  function dab(x,y,w,h,ink,angle=0) {
    c.fillStyle=ink;
    c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill();
  }
  function line(points,ink,width){
    c.strokeStyle=ink;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.stroke();
  }
  // Wrap grill marks around the skinned meat so they follow the silhouette.
  c.fillStyle='#b35a24';c.fillRect(0,0,512,256);
  for(let i=0;i<3500;i++){
    const r=rand()**3*16+1;
    dab(rand()*512,rand()*256,r,r*.61,i%2?'#37120833':'#ffb35a36',rand()*tau);
  }
  for(const x of [98,180,254,328,410]){
    const path=[];
    for(let i=0;i<=32;i++)path.push([x+sin(i*.39)*4+rand()*2.9,i*8]);
    for(const [w,ink] of [[22,'#711b0640'],[14,'#611b08a9'],[7,'#371707dc']])line(path,ink,w);
    for(let i=0;i<70;i++)dab(x+rand()*17-8,rand()*256,rand()*3,rand()*6,'#29140a80');
  }
  for(let i=0;i<1750;i++){
    const x=rand()*512,y=rand()*256,r=rand()**3*3+.4;
    dab(x,y,r,r*.8,'#2d100955');dab(x,y-r,r,.63,i%4?'#ffe0a652':'#fff2cdaa',.12);
  }
  // Flour, crumbs, and the lighter scored cuts on a baked Semmel.
  c.fillStyle='#e99a46';c.fillRect(0,256,512,256);
  for(let i=0;i<4100;i++){
    const r=rand()**4*19+1;
    dab(rand()*512,266+rand()*240,r,r*.64,i%2?'#9639132d':'#fff0c04a',rand()*tau);
  }
  for(const x of [180,330]){
    dab(x,378,22,78,'#9b4218b8',.34);
    dab(x-3,381,18,77,'#ffde94',.34);
    dab(x-8,381,10,78,'#fcedcb',.34);
  }
  for(let i=0;i<900;i++)dab(rand()*512,261+rand()*243,rand()*2.6,.89,'#ffefcc99',rand()*tau);
  // Folded parchment with inked antler mark. Back and side folds sample
  // a blank edge of the same sheet so type never appears mirrored there.
  c.fillStyle='#fff0d6';c.fillRect(0,512,512,512);
  for(let j=0;j<800;j++){
    const x=rand()*512,y=512+rand()*512;
    dab(x,y,rand()*32,rand()*3.5,'#bd6f2a0a',rand()*tau);
  }
  const ink='#471c0b';
  lettering(c,'Walachi',157,582,198,62,ink);
  lettering(c,'Hirschhoden',130,657,252,58,ink);
  c.lineCap='round';c.lineJoin='round';
  for(const side of [-1,1]){
    c.save();c.translate(256,0);c.scale(side,1);
    line([[91,752],[141,714],[151,671],[172,649],[175,615]],ink,7);
    line([[155,668],[141,641],[144,620]],ink,5);
    line([[144,702],[179,678],[186,658]],ink,5);
    line([[173,641],[187,626]],ink,4);
    line([[0,795],[45,798],[76,822]],ink,4);
    line([[54,805],[67,803]],ink,3);
    dab(21,769,21,24,ink);
    dab(21,768,18,21,'#be793d');
    dab(20,760,13,9,'#ebac69');
    for(let j=0;j<3;j++)line([[10+j*10,755],[8+j*10,764]],ink,3);
    c.restore();
  }
  c.fillStyle='#ffffff';c.fillRect(0,992,32,32);
  const t=new T.CanvasTexture(surface);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return t;
}

// Geometry pieces using one material share a single indexed buffer.
function batch(T,group,material) {
  const positions=[],colors=[],uv=[],faces=[],color=new T.Color();
  function patch(w,h,sample){
    const base=positions.length/3;
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const [x,y,z,tint,gain=1,s=16,t=1008]=sample(i/w,j/h,i,j);
      positions.push(x,y,z);
      color.set(tint).multiplyScalar(gain);
      colors.push(color.r,color.g,color.b);uv.push(s/512,1-t/1024);
      if(i&&j){
        const d=base+j*(w+1)+i,a=d-w-2;
        faces.push(a,a+1,d,a,d,d-1);
      }
    }
  }
  function finish(){
    if(!faces.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,material);m.castShadow=true;group.add(m);
  }
  return {patch,finish};
}

function prepare(T,index,map) {
  const dish=new T.Group();
  dish.name=['Walachi • Portion','Walachi • Semmel','Walachi • Krautsalat','Walachi • Grill'][index];
  const rand=generator(682+index);
  const matte=batch(T,dish,map.matte),grilled=batch(T,dish,map.glaze);
  function meat(x,y,z,rotation){
    grilled.patch(16,18,(u,v)=>{
      const a=(u-.5)*Math.PI,b=(v-.32)*tau;
      const r=1+.026*sin(31*u+sin(7*b))+.035*sin(b*5+u*5)+.013*sin(9*b-u*12);
      const dx=sin(a)*.045,dy=cos(a)*cos(b)*.037*r,dz=cos(a)*sin(b)*.04*r;
      return [x+cos(rotation)*dx+sin(rotation)*dz,y+dy,z+cos(rotation)*dz-sin(rotation)*dx,
        0xffffff,.8+.22*cos(b)*cos(a),4+u*504,4+v*243];
    });
  }
  function bun(){
    const pitch=-.72;
    function slice(crumb){
      matte.patch(24,crumb?3:14,(u,v)=>{
        const a=(u-.5)*Math.PI,b=(v-.5)*3.76;
        const r=cos(a)*(1+.018*cos(7*b+u*6)+.02*sin(28*u));
        const dy=(crumb?-.304:cos(b))*r*.048,dz=sin(b)*r*.074;
        const x=sin(a)*.107,y=.056+dy*cos(pitch)-dz*sin(pitch),z=-.024+dy*sin(pitch)+dz*cos(pitch);
        return [x,y,z,crumb?0xffdca0:0xffffff,
          crumb ? .54+.33*v+.09*rand() : .82+.16*cos(b),crumb?16:6+u*500,crumb?1008:266+v*237];
      });
    }
    slice(false);slice(true);
  }
  function base(){
    matte.patch(24,4,(u,v)=>{
      const a=u*tau,r=Math.sqrt(v);
      return [.102*r*cos(a),.017-.005*r+.002*rand(),.067*r*sin(a),0xf9d69f,.92-.26*r];
    });
  }
  function slaw(x,y,z,width,depth,count){
    const palette=[0xffe19a,0xffefbf,0xe7d59b,0xfff0cc,0xf1df89,0xe6b559,0xdd8c36];
    for(let j=0;j<count;j++){
      const t=rand()*tau,r=Math.sqrt(rand());
      const a=x+r*width*cos(t),b=y+rand()*.009+(1-r)*.012,c=z+r*depth*sin(t);
      const angle=rand()*tau,l=.014+rand()*.02,h=.002+rand()*.003;
      const tint=palette[Math.floor(rand()**1.5*palette.length)];
      matte.patch(3,1,(u,v)=>{
        const dx=(u-.5)*l,dz=(v-.5)*h+sin(u*5)*.0035;
        return [a+dx*cos(angle)+dz*sin(angle),b+.006*sin(u*6+t)+v*h*.8,c+dx*sin(angle)-dz*cos(angle),tint,.94-.15*v];
      });
    }
  }
  function parsley(x,y,z){
    for(let i=0;i<9;i++){
      const a=i*2.4,r=.021+rand()*.018,h=.016+rand()*.025;
      matte.patch(6,2,(u,v)=>{
        const w=(v-.5)*(.015+.008*cos(6*Math.PI*u))*sin(u*Math.PI);
        return [x+cos(a)*u*r-sin(a)*w,y+sin(u*2.1)*h-Math.abs(w)*.36,z+sin(a)*u*r+cos(a)*w,
          i%3===0?0x4c8426:0x79a332,.65+u*.44+.21*sin(v*Math.PI)];
      });
    }
  }
  if(index===3){
    meat(0,0,0,0);
  }else if(index===1){
    bun();base();
    meat(-.042,.045,.019,.32);meat(.042,.044,.020,-.25);
    slaw(0,.015,.049,.078,.016,104);
    for(const side of [-1,1])slaw(.087*side,.015,.012,.008,.021,25);
    parsley(0,.064,.041);
    // Flared paper pouch, side pleats and a diagonally folded lip.
    function crease(k,v){
      const w=Math.abs(k),x=k*(.109-.077*v);
      const y=.017-.112*v+.007*w+.002*sin(8*k+11*v)+.0022*k;
      const z=(.078-.046*v)*(1-.66*w**4)+.003*cos(12*k+v*4);
      return [x,y,z];
    }
    for(const face of [-1,1]){
      matte.patch(18,6,(u,v)=>{
        const k=u*2-1,[x,y,z]=crease(k,v);
        const light=.95-.07*Math.abs(k)+.05*cos(11*k+v*5);
        return [x,y,z*face,0xffffff,light,face===1?256+x*2150:26,521+v*448];
      });
      matte.patch(4,6,(u,v)=>{
        const [x,y,z]=crease(face,v),fold=sin(u*Math.PI);
        return [x+.004*face*fold,y+.003*fold,(2*u-1)*z,0xe8c59d,.88+sin(u*6)*.1];
      });
    }
    matte.patch(18,1,(u,v)=>{
      const [x,y,z]=crease(2*u-1,1);
      return [x,y,(2*v-1)*z,0xd4b487];
    });
  }else{
    // Pleated oval dishes with a printed edge.
    const salad=index===2,w=salad ? .127 : .111,d=salad ? .095 : .074;
    const rings=[[0,0],[.38,0],[.62,0],[.77,0],[.92,.018],[.95,.020],[.972,.020],[1,.021]];
    matte.patch(36,rings.length-1,(u,v,i,j)=>{
      const [r,h]=rings[j],f=(j>3&&i%2) ? .985 : 1;
      const x=cos(u*tau)*w*r*f,z=sin(u*tau)*d*r*f;
      const radius=Math.hypot(Math.abs(x)-.044,z+(salad ? .021 : 0));
      const shade=.96-.77*Math.exp(-(radius*radius)/.00115);
      return [x,h-.039,z,j===5?0xa64a26:0xffe7c7,shade];
    });
    const z=salad?-.021:0;
    meat(-.044,-.001,z,.34);meat(.044,-.001,z,-.19);
    if(salad){
      matte.patch(20,4,(u,v)=>{
        const r=Math.sqrt(v);
        return [.081*r*cos(u*tau),-.013-.025*v,.045+.027*r*sin(u*tau),0xf4cb81,.79-.29*v];
      });
      slaw(0,-.023,.045,.077,.022,122);
    }
    parsley(.006,.011,z+.018);
  }
  matte.finish();grilled.finish();
  return dish;
}

export function makeWalachiFood(T,index=1) {
  let menu=kitchen.get(T);
  if(!menu){
    const common={map:foodAtlas(T),vertexColors:true,side:T.DoubleSide};
    menu={matte:new T.MeshStandardMaterial({...common,roughness:.89}),
      glaze:new T.MeshStandardMaterial({...common,roughness:.32}),models:[]};
    kitchen.set(T,menu);
  }
  const model=menu.models[index]??=prepare(T,index,menu);
  return model.clone();
}
export function makeGrillMeat(T) {
  return makeWalachiFood(T,3);
}

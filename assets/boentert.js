// Metric bottle with photo-projected paper labels. Shared by the world and lanes.
const cache=new Map(),textures=new Map();
export function beer(T,url,shelf=false){
 const key=shelf?url+'#shelf':url;
 if(cache.has(key))return cache.get(key).clone();
 const root=new T.Group();root.name='Böntertbräu München';
 if(!textures.has(url)){
   const tex=new T.TextureLoader().load(url);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   textures.set(url,tex);
 }
 const tex=textures.get(url);
 const basic=o=>new T.MeshBasicMaterial({...o,toneMapped:false});
 const glass=new T.LatheGeometry([[0,0],[.029,0],[.034,.004],[.035,.011],[.035,.146],[.034,.155],[.032,.163],[.027,.172],[.021,.18],[.015,.198],[.012,.23],[.012,.251],[.014,.253],[.014,.259],[.009,.26],[.009,.249],[0,.248]].map(a=>new T.Vector2(...a)),shelf?16:36);
 const colors=[],v=glass.attributes.position;
 for(let i=0;i<v.count;i++){
   const h=v.getY(i),f=Math.atan2(v.getX(i),v.getZ(i)),g=Math.pow(Math.abs(Math.cos(f*3+.68)),70)*.19+Math.pow(Math.abs(Math.sin(f*2+.48)),120)*.065;
   const a=.017+.049*Math.pow(Math.sin(f),6)+.06*(h>.155)+.18*(h>.252||h<.006);
   colors.push(a+g,.42*a+.9*g,.16*a+.82*g);
 }
 glass.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 root.add(new T.Mesh(glass,basic({vertexColors:true})));
 const paper=basic({map:tex,side:T.DoubleSide});
 for(const neck of [false,true]){
   const geo=new T.PlaneGeometry(1,1,shelf?14:44,shelf?2:16),pos=geo.attributes.position,uv=geo.attributes.uv;
   for(let i=0;i<pos.count;i++){
     const a=uv.getX(i)*2-1,t=uv.getY(i),f=a*1.35;
     const r=neck?.0301-.014*t:.03538,y=neck?.168+.029*t:.022+.103*t;
     pos.setXYZ(i,Math.sin(f)*r,y,-Math.cos(f)*r);
     const k=Math.sin(f),x=neck?605-k*(277-96*t):605-k*(262+50*t);
     const py=neck?500-408*t-39*k*k:1770-803*t-85*k*k;
     uv.setXY(i,x/1126,1-py/2000);
   }
   geo.computeVertexNormals();
   const face=new T.Mesh(geo,paper);root.add(face);const other=face.clone();other.rotation.y=Math.PI;root.add(other)
 }
 cache.set(key,root);return root.clone()
}
export function crateBeer(T,url,parent,data,shelf=false){
 if(!data.length)return;
 const bottle=beer(T,url,shelf),dummy=new T.Group();
 for(const child of bottle.children){
   // A cloned half-turn can decompose into X and Z rotations. Copy the
   // entire transform so the label facing the customer stays on the front.
   child.updateMatrix();
   const inst=new T.InstancedMesh(child.geometry,child.material,data.length);
   data.forEach(([x,y,z,size,angle],i)=>{
    dummy.position.set(x,y,z);dummy.scale.setScalar(size);dummy.rotation.y=angle;dummy.updateMatrix();
    inst.setMatrixAt(i,dummy.matrix.multiply(child.matrix));
   });parent.add(inst)
 }
}

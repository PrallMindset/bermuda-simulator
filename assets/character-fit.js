// Reinforce existing animated chains after cloning. The GLB and clip targets stay intact.
const playable=new Set('josh thorsten beck max freako rene jj jona tim jimmy thao amir josip timbojones rodach antoinette aloisa bernie keiti bianca genji pippo marlon amon magda ivan alexej'.split(' '))
const meshes=new WeakMap(), finishes=new WeakMap()
function finish(m){
 if(!m?.isMeshStandardMaterial)return m
 if(finishes.has(m))return finishes.get(m)
 const f=m.clone()
 // Preserve baked maps and transparency. Avoid treating the entire outfit as metal.
 f.metalness=f.metalnessMap?Math.min(.48,m.metalness):0
 f.roughness=f.roughnessMap ? .89 : .72
 if(f.normalMap)f.normalScale.multiplyScalar(.84)
 else if(f.map&&!f.bumpMap){f.bumpMap=f.map;f.bumpScale=.00065}
 if(f.map)f.map.anisotropy=Math.max(4,f.map.anisotropy)
 f.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float edge=1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
     vec3 bounce=vec3(.23,.27,.34)*pow(edge,3.0)*(.2+.8*max(0.,normal.y));
     outgoingLight+=bounce*(outgoingLight+.022);
     #include <opaque_fragment>`)
 }
 f.customProgramCacheKey=()=>'bermuda-fabric-1'
 finishes.set(m,f);return f
}
function skin(T,src,pairs,id){
 const saved=meshes.get(src)
 if(saved)return saved
 const g=new T.BufferGeometry()
 g.index=src.index;g.groups=src.groups;g.drawRange=src.drawRange
 g.morphAttributes=src.morphAttributes;g.morphTargetsRelative=src.morphTargetsRelative
 const ids=src.attributes.skinIndex.clone(),w=src.attributes.skinWeight.clone()
 g.attributes={...src.attributes,skinIndex:ids,skinWeight:w}
 const N=w.count,faces=g.index?.array,edge=new Map(),tmp=new Int32Array(N)
 // Only blend across connected edges between successive bones on the same limb.
 for(const p of pairs)edge.set(p.a*256+p.b,p)
 for(let i=0;i<N;i++){
   let max=-1
   for(let j=0;j<4;j++)if(w.getComponent(i,j)>max){max=w.getComponent(i,j);tmp[i]=ids.getComponent(i,j)}
 }
 const border=new Int32Array(N).fill(-1)
 function link(i,j){
   const a=tmp[i],b=tmp[j]
   if(a===b||!(edge.has(a*256+b)||edge.has(b*256+a)))return
   border[i]=b;border[j]=a
 }
 for(let k=0;k<(faces?faces.length:N);k+=3){
   const a=faces?faces[k]:k,b=faces?faces[k+1]:k+1,c=faces?faces[k+2]:k+2
   link(a,b);link(b,c);link(c,a)
 }
 // René's trouser seams have separate UV vertices at the same position.
 // Give both sides the same helper weights when his knees bend.
 if(id==='rene'){
   const seams=new Map(),p=src.attributes.position
   const key=i=>p.getX(i)+','+p.getY(i)+','+p.getZ(i)
   for(let i=0;i<N;i++)if(border[i]>=0)seams.set(key(i),border[i])
   for(let i=0;i<N;i++)border[i]=seams.get(key(i))??-1
 }
 const row=[0,0,0,0],idx=[0,0,0,0]
 for(let i=0;i<N;i++){
   let first=0
   for(let j=0;j<4;j++){
     idx[j]=ids.getComponent(i,j);row[j]=w.getComponent(i,j)
     if(row[j]>row[first])first=j
   }
   let second=-1,p=null
   for(let j=0;j<4;j++){
     if(j===first||row[j]<=0)continue
     const pair=edge.get(idx[first]*256+idx[j])||edge.get(idx[j]*256+idx[first])
     if(pair&&(second<0||row[j]>row[second])){p=pair;second=j}
   }
   if(!p&&border[i]>=0&&row[first]>.995){
     second=(first+1)%4;idx[second]=border[i]
     p=edge.get(idx[first]*256+idx[second])||edge.get(idx[second]*256+idx[first])
   }
   if(!p||row[first]+row[second]<.79)continue
   let free=-1
   for(let j=0;j<4;j++)if(j!==first&&j!==second&&(free<0||row[j]<row[free]))free=j
   if(row[free]>.022)continue
   if(border[i]===idx[second]&&row[second]<.11){
     row[first]-=.11-row[second];row[second]=.11
   }
   const shift=Math.min(row[first],row[second])*p.share
   if(shift<.003)continue
   row[first]+=row[free]-shift;row[second]-=shift;row[free]=2*shift;idx[free]=p.h
   // Keep the strongest original influence first for existing grip detection.
   ids.setXYZW(i,...idx);w.setXYZW(i,...row)
 }
 meshes.set(src,g);return g
}
export function fit(T,root,id){
 if(!playable.has(id))return root
 const helpers=new Map(),parts=[]
 root.traverse(o=>{if(o.isSkinnedMesh)parts.push(o)})
 for(const o of parts){
   const s=o.skeleton,bones=s.bones.slice(),inv=s.boneInverses.slice(),pairs=[]
   for(const side of ['Left','Right'])for(const [joint,share] of [['ForeArm',.63],['Hand',.32],['Leg',.68],['Foot',.38]]){
     const b=s.bones.findIndex(x=>x.name===side+joint)
     const bone=s.bones[b],a=bone?s.bones.indexOf(bone.parent):-1
     if(a<0)continue
     let h=helpers.get(bone)
     if(!h){
       const neutral=bone.quaternion.clone()
       h=new T.Bone();h.name='Support_'+bone.name
       h.updateMatrix=function(){
         this.position.copy(bone.position);this.scale.copy(bone.scale)
         this.quaternion.copy(neutral).slerp(bone.quaternion,.5)
         this.matrix.compose(this.position,this.quaternion,this.scale);this.matrixWorldNeedsUpdate=true
       }
       bone.parent.add(h);helpers.set(bone,h)
     }
     pairs.push({a,b,h:bones.length,share});bones.push(h);inv.push(inv[b].clone())
   }
   if(!pairs.length)continue
   o.geometry=skin(T,o.geometry,pairs,id)
   o.skeleton=new T.Skeleton(bones,inv)
   o.material=Array.isArray(o.material)?o.material.map(finish):finish(o.material)
 }
 root.updateMatrixWorld(true)
 return root
}

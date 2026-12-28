// Four repeating moulding profiles in a single linear sheet. Keep a gutter at
// each boundary for filtering. The seed is local so dressing a street never
// consumes the simulation's random stream or changes the multiplayer layout.
export function trimSheet(T) {
  const width=128, band=32, data=new Uint8Array(width*band*4*4)
  let seed=9703
  const grain=()=>((seed=seed*16807%2147483647)/2147483647-.5)
  for(let strip=0;strip<4;strip++)for(let y=0;y<band;y++)for(let x=0;x<width;x++) {
    const t=Math.max(0,Math.min(1,(y-4)/23))
    const bevel=(at,spread)=>Math.max(0,1-Math.abs(t-at)/spread)
    let v
    switch(strip){
      case 0: // stone sill with recessed underside
        v=235+18*bevel(.86,.12)-39*bevel(.22,.10)-12*(1-t)
        break
      case 1: // stepped roof cornice, with mortar seams
        v=237-37*bevel(.26,.08)-30*bevel(.68,.07)+16*bevel(.78,.08)-(x%64===0?21:0)
        break
      case 2: // fluted vertical surround
        v=238-24*(bevel(.18,.09)+bevel(.82,.09))+9*bevel(.5,.2)
        break
      default: // narrow metal railing
        v=225+27*bevel(.68,.3)-20*bevel(.12,.2)
    }
    const i=((strip*band+y)*width+x)*4
    const l=Math.round(Math.min(255,v+grain()*(strip===3?4:14)))
    data[i]=data[i+1]=data[i+2]=l
    data[i+3]=255
  }
  const tex=new T.DataTexture(data,width,4*band,T.RGBAFormat)
  tex.name='Prall City · masonry and rail trims'
  tex.wrapS=T.RepeatWrapping
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

function simplify(front) {
  const a=front.matrices
  const keep=new Uint8Array(a.length/16)
  let count=0
  // Only remove thin railings and small ornamental blocks. Keep storefront
  // panels, windows, awnings, balconies and the building silhouette intact.
  for(let i=0;i<a.length;i+=16){
    const w=Math.hypot(a[i],a[i+1],a[i+2]), h=Math.hypot(a[i+4],a[i+5],a[i+6])
    if((w<.08 || h<.08 || (w<.45&&h<.9)) && a[i+13]>3.5)continue
    keep[i/16]=1
    count++
  }
  if(count===keep.length)return front
  const matrices=new Float32Array(count*16), colors=new Float32Array(count*3)
  for(let i=0,k=0;i<keep.length;i++)if(keep[i]){
    for(let j=0;j<16;j++)matrices[k*16+j]=a[i*16+j]
    for(let j=0;j<3;j++)colors[k*3+j]=front.colors[i*3+j]
    k++
  }
  return {...front,matrices,colors}
}

// The first cornice spans the façade. Measure to its nearest point so the
// details beside the player stay visible at either end of a long building.
function distanceSq(front,x,z){
  const dx=front.matrices[0], dz=front.matrices[2]
  const len2=dx*dx+dz*dz
  if(!len2)return x*x+z*z
  const u=Math.max(-.5,Math.min(.5,(dx*x+dz*z)/len2))
  return (x-u*dx)**2+(z-u*dz)**2
}

export function createTrim(T,game) {
  const details=game.world?.details, inst=details?.instances
  const stats={fronts:0,reduced:0,instances:0}
  if(!inst || !details.fronts.length)return {stats,dispose(){}}
  const mat=inst.material, oldMap=mat.map, previous=mat.onBeforeCompile
  const oldKey=mat.customProgramCacheKey, key=oldKey.call(mat)
  const map=trimSheet(T)
  mat.map=map
  mat.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer)
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      #if defined(USE_INSTANCING) && defined(USE_MAP)
        float w=length(instanceMatrix[0].xyz), h=length(instanceMatrix[1].xyz);
        float depth=length(instanceMatrix[2].xyz);
        // Unit cube UVs use the depth axis on side faces and end caps.
        if(abs(normal.x)>.5) w=depth;
        if(abs(normal.y)>.5) h=depth;
        bool tall=h>w;
        float strip=min(w,h)<.08 ? 3. : (tall ? 2. : (w>4. ? 1. : 0.));
        vec2 st=tall ? uv.yx : uv.xy;
        vMapUv=vec2(st.x*max(w,h)*.6, (strip+.14+.72*st.y)*.25);
      #endif`)
  }
  mat.customProgramCacheKey=()=>key+'-city-trims-2'
  mat.needsUpdate=true
  const full=details.fronts, compact=[], selected=full.slice()
  let previousThreshold
  stats.fronts=full.length
  const original=details.cull
  details.fronts=selected
  details.cull=function(eye) {
    if(!this.group.visible)return
    const threshold=game.mobile||game.graphics?.stats?.profile==='mobile'?16:26
    if(threshold!==previousThreshold) {
      previousThreshold=threshold
      this.lastX=Infinity
    }
    if(Math.hypot(eye.x-this.lastX,eye.z-this.lastZ)>=2) {
      stats.reduced=0
      for(let i=0;i<full.length;i++){
        const f=full[i],x=eye.x-f.x,z=eye.z-f.z
        if(x*x+z*z>f.reach*f.reach) continue
        const enter=threshold+(selected[i]===full[i]?2:-2)
        // Only allocate a second set of matrices for façades actually visited.
        selected[i]=distanceSq(f,x,z)>enter*enter ? (compact[i]??=simplify(f)) : f
        if(selected[i]!==f)stats.reduced++
      }
    }
    original.call(this,eye)
    stats.instances=inst.count
  }
  return {stats,dispose(){
    details.fronts=full
    details.cull=original
    details.lastX=Infinity
    mat.map=oldMap
    mat.onBeforeCompile=previous
    mat.customProgramCacheKey=oldKey
    mat.needsUpdate=true
    map.dispose()
  }}
}

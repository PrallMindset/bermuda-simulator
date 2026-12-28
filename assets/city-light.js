// The street batches already contain expanded world coordinates. Project
// the solid facade edges onto a height grid before any cells are merged.
function walls(world, visit) {
  for (const {mesh} of world.cells) {
    const {position:p, aWin:w, normal:n, color:c} = mesh.geometry.attributes
    if (!p || !w || !n) continue
    for (let i=0; i+2<p.count; i+=3) {
      if (w.getX(i)<.5 || Math.abs(n.getY(i))>.25) continue
      const top = Math.max(p.getY(i),p.getY(i+1),p.getY(i+2))
      if (top<2) continue
      for (let k=0; k<3; k++) {
        const a=i+k, b=i+(k+1)%3
        if (p.getY(a)>.5 || p.getY(b)>.5) continue
        const reflectance = c ? .2126*c.getX(a)+.7152*c.getY(a)+.0722*c.getZ(a) : .6
        visit(p.getX(a),p.getZ(a),p.getX(b),p.getZ(b),top,Math.min(1,reflectance))
      }
    }
  }
}

function bake(T, world, stats) {
  let x0=Infinity, z0=Infinity, x1=-Infinity, z1=-Infinity
  walls(world,(x,z,u,v)=>{
    x0=Math.min(x0,x,u); z0=Math.min(z0,z,v)
    x1=Math.max(x1,x,u); z1=Math.max(z1,z,v)
    stats.wallEdges++
  })
  if (!stats.wallEdges) return

  const size=stats.size, span=Math.max(x1-x0,z1-z0)+24, scale=size/span
  x0=(x0+x1-span)*.5; z0=(z0+z1-span)*.5
  const radius=Math.min(size/8,Math.ceil(44*scale)), pitch=size+2*radius
  const diagonal=Math.ceil(radius/Math.SQRT2)
  const height2=new Float32Array(pitch*pitch), wall=new Float32Array(pitch*pitch)
  walls(world,(x,z,u,v,top,rho)=>{
    const dx=(u-x)*scale, dz=(v-z)*scale
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))*2))
    for(let i=0;i<=steps;i++){
      const col=Math.floor((x-x0)*scale+dx*i/steps)+radius
      const row=Math.floor((z-z0)*scale+dz*i/steps)+radius
      const p=row*pitch+col
      if (top*top>height2[p]) { height2[p]=top*top; wall[p]=rho }
    }
  })

  // Integrate a cosine-weighted sky hemisphere at pavement height. Each
  // newly occluded band of the horizon also receives diffuse wall bounce,
  // weighted by that wall's linear reflectance. Empty padding keeps the
  // eight horizon walks in bounds without branches at the city perimeter.
  const pixels=new Uint8Array(size*size*2)
  const strides=[1,-1,pitch,-pitch,pitch+1,pitch-1,1-pitch,-1-pitch]
  for(let z=0,j=0;z<size;z++) for(let x=0;x<size;x++){
    const base=(z+radius)*pitch+x+radius
    let blocked=0, bounce=0
    for(let d=0;d<8;d++){
      const step=strides[d], dist2=(d<4?1:2)/(scale*scale)
      const limit=d<4?radius:diagonal // same distance along both axes and diagonals
      let horizon=0
      for(let k=1;k<=limit;k++){
        const p=base+k*step, h2=height2[p]
        if (!h2) continue
        const coverage=h2/(h2+k*k*dist2) // sin²(elevation)
        if (coverage<=horizon) continue
        bounce+=(coverage-horizon)*wall[p]
        horizon=coverage
        if (horizon>.97) break
      }
      blocked+=horizon
    }
    pixels[j++]=Math.round(255*(1-blocked/8))
    pixels[j++]=Math.round(255*bounce/8)
  }
  const map=new T.DataTexture(pixels,size,size,T.RGFormat)
  map.name='Prall City • street irradiance'
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return {map,frame:new T.Vector3(x0,z0,1/span)}
}

export function createLightBake(T,g) {
  const m=g.world?.material
  const stats={size:g.mobile?192:256,wallEdges:0,bytes:0}
  const result={stats,dispose(){}}
  if (!m?.isMeshLambertMaterial || !g.world.cells?.length) return result
  const light=bake(T,g.world,stats)
  if (!light) return result
  stats.bytes=light.map.image.data.byteLength
  const previous=m.onBeforeCompile, oldKey=m.customProgramCacheKey, key=oldKey.call(m)
  function compile(shader,renderer) {
    previous.call(this,shader,renderer)
    shader.uniforms.uCityLight={value:light.map}
    shader.uniforms.uCityFrame={value:light.frame}
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uCityLight;
        uniform vec3 uCityFrame;`)
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
        if (uStreet.x>.5 && vGround>.5 && vWNrm.y>.5) {
          vec2 lightUV=(vWPos.xz-uCityFrame.xy)*uCityFrame.z;
          // Streets can extend beyond the last building. Fade to open sky
          // at the border instead of repeating the last row of shadows.
          vec2 edge=abs(lightUV-.5);
          float border=smoothstep(.485,.5,max(edge.x,edge.y));
          vec2 baked=mix(texture2D(uCityLight,lightUV).rg,vec2(1.,0.),border);
          // Retain the live hemisphere colour, contact AO and direct sun.
          float sky=.77+.23*baked.r;
          vec3 warm=vec3(.19,.132,.075)*baked.g*(1.-.84*uNight);
          reflectedLight.indirectDiffuse*=vec3(sky)+warm;
        }`)
  }
  m.onBeforeCompile=compile
  m.customProgramCacheKey=()=>key+'|prall-city-irradiance-2'
  m.needsUpdate=true
  result.dispose=()=>{
    if(m.onBeforeCompile===compile){
      m.onBeforeCompile=previous
      m.customProgramCacheKey=oldKey
      m.needsUpdate=true
    }
    light.map.dispose()
  }
  return result
}

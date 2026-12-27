// Linear radiance, not a display-referred JPG. Capture the Munich sky into a
// half-float panorama and prefilter it for the roughness levels of PBR meshes.
// Keep the original day/night, moving cloud, star and weather uniforms live.
export function createSky(T, g, profile) {
  const {scene, sky, renderer:r} = g
  const mat = sky.mesh.material, original = mat.fragmentShader
  const interior = scene.environment, intensity = scene.environmentIntensity
  const stats = {captures:0, width:0}
  const capable = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')
  if (!capable) return {stats, update(){}, dispose(){}}
  const width = stats.width = profile === 'mobile' ? 256 : 512
  const pano = new T.WebGLRenderTarget(width,width/2,{
    type:T.HalfFloatType, depthBuffer:false, wrapS:T.RepeatWrapping
  })
  pano.texture.name = 'Schwabing · HDRI'
  pano.texture.mapping = T.EquirectangularReflectionMapping
  const pmrem = new T.PMREMGenerator(r)
  const uniforms = sky.uniforms, camera = new T.OrthographicCamera(-1,1,1,-1,0,1)
  const pass = new T.Mesh(new T.PlaneGeometry(2,2), new T.ShaderMaterial({
    uniforms, depthTest:false, depthWrite:false, toneMapped:false,
    vertexShader:`
      varying vec2 coords;
      void main(){coords=uv; gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 coords;
      uniform vec3 uSun, uZenith, uHorizon, uSunColor;
      uniform float uNight, uSunVis, uGrey, uCover;
      // Noise on a projected sky plane gives the same detail on both
      // sides of the equirectangular seam.
      float randomCell(vec2 p) {
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float field(vec2 p) {
        vec2 i=floor(p), t=fract(p); t=t*t*(3.-2.*t);
        return mix(mix(randomCell(i),randomCell(i+vec2(1,0)),t.x),
                   mix(randomCell(i+vec2(0,1)),randomCell(i+vec2(1)),t.x),t.y);
      }
      float cloud(vec2 p) {
        float a=.51, n=0.;
        for(int i=0;i<5;i++){
          n+=field(p)*a; a*=.5;
          p=mat2(1.71,1.11,-1.11,1.71)*p+5.73;
        }
        return n;
      }
      void main(){
        vec2 a=(coords-.5)*vec2(6.2831853,3.14159265);
        vec3 d=vec3(cos(a.x)*cos(a.y),sin(a.y),sin(a.x)*cos(a.y));
        float h=max(0.,d.y), sun=clamp(dot(d,uSun),0.,1.);
        vec3 light=mix(uHorizon,uZenith,pow(h,.43));
        light=mix(light,vec3(.55,.59,.65)*(1.-.91*uNight),uGrey*.93);
        vec2 plane=d.xz/(h+.09)*1.46;
        float density=cloud(plane);
        float mask=smoothstep(.70-.42*uCover,.86-.42*uCover,density)*smoothstep(.02,.23,h);
        float lit=smoothstep(-.09,.12,density-cloud(plane+uSun.xz*.19));
        vec3 cloudLight=mix(vec3(.47,.55,.69),vec3(1.13,1.08,1.01),lit);
        cloudLight*=1.-.94*uNight;
        light=mix(light,cloudLight,mask*(.81-.32*uGrey));
        // Retain values well above one for polished metal and glass.
        light+=uSunColor*uSunVis*(1.-.88*mask)*
          (.28*pow(sun,9.)+1.6*pow(sun,260.)+36.*smoothstep(.99948,.99993,sun));
        float moon=clamp(dot(d,normalize(vec3(.3,.52,-.72))),0.,1.);
        light+=vec3(.61,.74,1.)*uNight*(1.-uGrey)*(.14*pow(moon,130.)+4.*pow(moon,3000.));
        vec3 ground=mix(vec3(.14,.108,.087),vec3(.023,.026,.046),uNight);
        gl_FragColor=vec4(mix(ground,light,smoothstep(-.24,0.,d.y)),1.);
      }
    `
  }))
  pass.frustumCulled=false
  uniforms.uPanorama={value:pano.texture}
  mat.fragmentShader='uniform sampler2D uPanorama;\n'+original.replace(
    'gl_FragColor = vec4(col, 1.0);',`
      vec2 dirUV=vec2(atan(d.z,d.x)*.159154943,asin(clamp(d.y,-1.,1.))*.318309886)+.5;
      vec3 hdr=texture2D(uPanorama,dirUV).rgb;
      // Leave horizon fog, night stars and the moving solar disc continuous.
      float blend=.64*smoothstep(.01,.17,d.y)*(1.-.72*uNight)*(1.-smoothstep(.993,.9999,s));
      gl_FragColor=vec4(mix(col,min(hdr,vec3(1.45)),blend),1.);
    `)
  mat.needsUpdate=true
  let environment, age=Infinity, lastNight=-1, lastGrey=-1, lastCover=-1
  const lastSun=new T.Vector3(), lastHorizon=new T.Color()
  function refresh(){
    const saved=r.getRenderTarget()
    try {
      r.setRenderTarget(pano)
      r.render(pass,camera)
      environment=pmrem.fromEquirectangular(pano.texture,environment)
      environment.texture.name='Schwabing · filtered sky'
      age=0
      stats.captures++
      lastSun.copy(uniforms.uSun.value)
      lastHorizon.copy(uniforms.uHorizon.value)
      lastNight=uniforms.uNight.value
      lastGrey=uniforms.uGrey.value
      lastCover=uniforms.uCover.value
    } finally { r.setRenderTarget(saved) }
  }
  function invalidate(){age=Infinity;lastNight=-1}
  g.canvas.addEventListener('webglcontextrestored',invalidate)
  return {
    stats,
    update(dt, outside){
      age+=dt
      const night=uniforms.uNight.value
      const h=uniforms.uHorizon.value
      if (!environment || (outside && age>(profile==='mobile'?3:.65) && (
        Math.abs(lastNight-night)>.05 || Math.abs(lastGrey-uniforms.uGrey.value)>.09 ||
        Math.abs(lastCover-uniforms.uCover.value)>.11 || lastSun.dot(uniforms.uSun.value)<.99985 ||
        Math.max(Math.abs(h.r-lastHorizon.r),Math.abs(h.g-lastHorizon.g),Math.abs(h.b-lastHorizon.b))>.045
      ))) refresh()
      scene.environment=outside?environment.texture:interior
      scene.environmentIntensity=outside ? .45+.24*night : intensity
    },
    dispose(){
      g.canvas.removeEventListener('webglcontextrestored',invalidate)
      scene.environment=interior;scene.environmentIntensity=intensity
      mat.fragmentShader=original;delete uniforms.uPanorama;mat.needsUpdate=true
      pass.geometry.dispose();pass.material.dispose();pano.dispose();pmrem.dispose();environment?.dispose()
    }
  }
}

// A fixed pool of lit motes in world space. Keep the existing rain, snow,
// sparks, smoke and spray in their own systems.
export function createMotes(T,g,profile){
  const count=profile==='high'?192:96
  const xyz=new Float32Array(3*count)
  let seed=3819
  for(let i=0;i<xyz.length;i++)xyz[i]=(seed=seed*16807%2147483647)/2147483647
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(xyz,3))
  const uniforms={time:{value:0},gain:{value:0},scale:{value:1}}
  const mat=new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time,gain,scale;
      varying float glow;
      void main(){
        vec3 box=vec3(14.,6.,14.);
        float t=time*.43+position.y*22.;
        vec3 drift=vec3(.11*time+.27*sin(t),.27*cos(t+1.2)+.04*time,.08*time);
        vec3 delta=mod(position*box+drift-cameraPosition+box*.5,box)-box*.5;
        float dist=length(delta);
        glow=gain*(.12+.48*position.z)*smoothstep(.8,2.,dist)*(1.-smoothstep(4.,7.,dist))
             *(1.-smoothstep(2.,3.,abs(delta.y)))*(.7+.3*sin(t));
        gl_Position=projectionMatrix*viewMatrix*vec4(delta+cameraPosition,1.);
        gl_PointSize=clamp(scale*(.55+position.x)/max(.3,dist),1.,4.);
      }
    `,
    fragmentShader:`
      varying float glow;
      void main(){
        float fade=1.-smoothstep(.04,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.81,.49,fade*glow);
        #include <colorspace_fragment>
      }
    `
  })
  const dust=new T.Points(geometry,mat)
  dust.name='Schwabing · Schwebstaub'
  dust.frustumCulled=false
  dust.visible=false
  g.scene.add(dust)
  return {
    update(dt,outside){
      const weather=g.weatherFx
      dust.visible=outside && g.mode==='playing' && weather.rainAmt<.02 && weather.snowAmt<.02
      uniforms.time.value+=dt
      uniforms.gain.value=(1-weather.grey)*(.54-.26*g.sky.uniforms.uNight.value)
      uniforms.scale.value=g.canvas.height*.005
    },
    dispose(){dust.removeFromParent();geometry.dispose();mat.dispose()}
  }
}

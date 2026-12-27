// One linear scene render, one depth-aware resolve. DOM HUD and all
// existing specialised game passes stay outside this pipeline.
export function createFilm(T, game, profile) {
  const high = profile === 'high'
  const r = game.renderer, size = new T.Vector2()
  const hdr = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')
  const target = new T.WebGLRenderTarget(1,1,{
    type:hdr ? T.HalfFloatType : T.UnsignedByteType,
    colorSpace:hdr ? T.LinearSRGBColorSpace : T.SRGBColorSpace,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  target.texture.name='Bermuda · linear colour'
  const stats={frames:0, width:0, height:0, hdr, shutter:0}
  const camera = new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={
    image:{value:target.texture}, zBuffer:{value:target.depthTexture}, texel:{value:new T.Vector2()},
    viewFromClip:{value:new T.Matrix4()}, worldFromView:{value:new T.Matrix4()},
    previousClip:{value:new T.Matrix4()}, shutter:{value:0},
    lightFromWorld:{value:new T.Matrix4()}, sunDepth:{value:null},
    sunColor:{value:new T.Color()}, sunDir:{value:new T.Vector3()},
    haze:{value:0}, night:{value:0}, eye:{value:new T.Vector3()},
    lampA:{value:new T.Vector3()}, lampB:{value:new T.Vector3()}, lampGain:{value:0}
  }
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
    defines:{AO_SAMPLES:high?8:4, LIGHT_SAMPLES:high?12:6},
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      #include <packing>
      uniform sampler2D image, zBuffer, sunDepth;
      uniform vec2 texel;
      uniform mat4 viewFromClip, worldFromView, previousClip, lightFromWorld;
      uniform float shutter, haze, night, lampGain;
      uniform vec3 eye, sunColor, sunDir, lampA, lampB;
      varying vec2 coord;
      float luma(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
      vec3 viewPoint(vec2 uv, float depth){
        vec4 v=viewFromClip*vec4(vec3(uv,depth)*2.-1.,1.);
        return v.xyz/v.w;
      }
      // Screen-space contact occlusion. Reject samples across silhouettes,
      // and use metric distances so the radius stays fixed as the camera moves.
      float visibility(vec3 p,vec3 normal,float seed){
        if(p.z < -32.)return 1.;
        float radius=clamp(.19/(-p.z*viewFromClip[1][1]),texel.y*2.,.067);
        float sum=0.;
        vec2 axis=vec2(cos(seed),sin(seed));
        for(int i=0;i<AO_SAMPLES;i++){
          vec2 uv=coord+axis*vec2(texel.x/texel.y,1.)*radius*(float(i)+1.)/float(AO_SAMPLES);
          vec3 q=viewPoint(uv,texture2D(zBuffer,uv).r)-p;
          float d2=dot(q,q);
          float angle=max(0.,(dot(q,normal)-.008)*inversesqrt(d2+.00001)-.075);
          sum+=angle*(1.-smoothstep(.012,.23,d2));
          axis=mat2(-.7374,.6755,-.6755,-.7374)*axis;
        }
        return 1.-min(.36,sum*1.14/float(AO_SAMPLES))*(1.-smoothstep(17.,32.,-p.z));
      }
      // Integrate light reaching a ray segment from the directional shadow
      // map. The scene depth truncates the volume at the first opaque surface.
      vec3 shafts(vec3 ray,float distanceToEye,float jitter){
        if(haze<=.0001)return vec3(0.);
        float segment=min(26.,distanceToEye);
        vec3 a=(lightFromWorld*vec4(eye,1.)).xyz;
        vec3 delta=(lightFromWorld*vec4(ray*segment,0.)).xyz;
        float sum=0.;
        for(int i=0;i<LIGHT_SAMPLES;i++){
          vec3 p=a+delta*((float(i)+jitter)/float(LIGHT_SAMPLES));
          vec3 edge=min(p,1.-p);
          float weight=smoothstep(.0,.08,min(min(edge.x,edge.y),edge.z));
          float occluder=unpackRGBAToDepth(texture2D(sunDepth,p.xy));
          sum+=weight*step(p.z-.0005,occluder);
        }
        float phase=.17+.83*pow(clamp(dot(ray,sunDir),0.,1.),5.);
        return sunColor*(phase*haze*segment*sum/float(LIGHT_SAMPLES));
      }
      // Closed-form integral of a radial lamp volume along a **finite**
      // segment. A wall between a lamp and the camera cuts off its glow.
      float lamp(vec3 center,vec3 ray,float depth){
        vec3 v=center-eye;
        float t=dot(ray,v);
        float h=sqrt(max(0.,2.56-dot(v,v)+t*t));
        float a=clamp(t-h,0.,depth)-t,b=clamp(t+h,0.,depth)-t;
        return max(0.,(b-a)*(h*h-(a*a+a*b+b*b)/3.))*.1831;
      }
      vec3 sampleScene(vec3 p,vec3 world){
        vec3 color=texture2D(image,coord).rgb;
        if(shutter>0. && p.z> -170.){
          vec4 prev=previousClip*vec4(world,1.);
          vec2 velocity=(prev.xy/max(.001,prev.w)*.5+.5-coord)*shutter;
          float pixels=length(velocity/texel);
          // Keep the tracked player in the centre readable.
          velocity*=min(1.,9./max(pixels,.01))*smoothstep(.05,.4,length(coord-vec2(.5,.46)));
          if(pixels>1.){
            vec3 total=color; float weight=1.;
            for(int i=1;i<=4;i++){
              vec2 uv=coord+velocity*(float(i)*.25);
              float dz=abs(viewPoint(uv,texture2D(zBuffer,uv).r).z-p.z);
              float w=(1.-smoothstep(.09,.65,dz/max(.5,-p.z)))*(1.-.15*float(i));
              total+=texture2D(image,uv).rgb*w;weight+=w;
            }
            return total/weight;
          }
        }
        // Subpixel edge resolve for the single-sample depth texture.
        vec2 shift=texel*.56;
        vec3 nw=texture2D(image,coord+vec2(-shift.x,shift.y)).rgb;
        vec3 se=texture2D(image,coord+vec2(shift.x,-shift.y)).rgb;
        vec3 ne=texture2D(image,coord+shift).rgb;
        vec3 sw=texture2D(image,coord-shift).rgb;
        float e1=abs(luma(nw)-luma(se)),e2=abs(luma(ne)-luma(sw));
        float edge=smoothstep(.05,.19,max(e1,e2)/(1.+luma(color)));
        return mix(color,(nw+se+ne+sw)*.25,edge*.46);
      }
      vec3 grade(vec3 c){
        c=max(vec3(0.),c);
        float y=luma(c);
        vec3 shadows=mix(vec3(.972,.995,1.049),vec3(.965,.99,1.057),night);
        c*=mix(shadows,vec3(1.034,1.012,.979),smoothstep(.055,.71,y));
        c=mix(vec3(luma(c)),c,1.035);
        c=max(vec3(0.),(c-.18)*1.034+.18+.002);
        // Soft highlight shoulder above diffuse white.
        vec3 peak=max(c-.75,0.);
        return min(c,.75)+peak/(1.+4.*peak);
      }
      void main(){
        float z=texture2D(zBuffer,coord).r;
        vec3 p=viewPoint(coord,z);
        vec3 normal=cross(dFdx(p),dFdy(p));
        normal*=inversesqrt(max(dot(normal,normal),1.e-16));
        vec3 world=(worldFromView*vec4(p,1.)).xyz;
        float dist=length(p);
        vec3 ray=(world-eye)/max(.001,dist);
        float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec3 color=sampleScene(p,world);
        color*=visibility(p,normal,seed*6.283185);
        color+=shafts(ray,dist,seed);
        if(lampGain>.001){
          color+=vec3(.139,.061,.019)*lampGain*(lamp(lampA,ray,dist)+lamp(lampB,ray,dist));
        }
        gl_FragColor=vec4(grade(color),1.);
        #include <colorspace_fragment>
      }
    `
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled=false
  const lastPos=new T.Vector3(),lastRotation=new T.Quaternion(),lastMatrix=new T.Matrix4()
  let previousCamera=null,previousRoom,previousScene
  function render(draw,scene,cam,dt,blur,outside){
    const u=uniforms
    r.getDrawingBufferSize(size)
    if(size.x<1||size.y<1)return
    const scale=Math.min(1,Math.sqrt((high?2880000:1440000)/(size.x*size.y)))
    stats.width=Math.max(1,Math.floor(size.x*scale));stats.height=Math.max(1,Math.floor(size.y*scale))
    target.setSize(stats.width,stats.height)
    u.texel.value.set(1/stats.width,1/stats.height)
    const reset=r.info.autoReset
    try {
      r.setRenderTarget(target)
      draw(scene,cam)
      r.setRenderTarget(null)
      // Use the final view, including camera follow, banking and camera shake.
      u.eye.value.setFromMatrixPosition(cam.matrixWorld)
      u.worldFromView.value.copy(cam.matrixWorld)
      u.viewFromClip.value.copy(cam.projectionMatrixInverse)
      const valid=previousCamera===cam && scene===previousScene && previousRoom===game.inside &&
        dt>0 && dt<.085 && lastPos.distanceToSquared(u.eye.value)<4 &&
        Math.abs(lastRotation.dot(cam.quaternion))>.986
      const speed=game.snow?.active?game.snow.run.speed:
        game.cars?.driving>=0 ? game.cars.kmh/3.6 : game.player.speed
      const fast=T.MathUtils.smoothstep(speed||0,3.8,8.5)
      const enabled=valid&&blur&&game.mode==='playing'&&!game.alcohol?.level&&!game.bowling&&!game.club&&!game.cabTrip
      stats.shutter=u.shutter.value=enabled?fast*Math.min(.55,.008/dt):0
      u.previousClip.value.copy(lastMatrix)
      lastMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
      lastPos.copy(u.eye.value);lastRotation.copy(cam.quaternion)
      previousRoom=game.inside;previousScene=scene;previousCamera=cam
      const light=game.sun.light, shadow=light.shadow
      const sky=game.sky.uniforms,night=outside?sky.uNight.value:0
      u.night.value=night
      u.sunDir.value.copy(sky.uSun.value)
      u.sunColor.value.copy(light.color)
      u.lightFromWorld.value.copy(shadow.matrix)
      u.sunDepth.value=shadow.map?.texture??null
      u.haze.value=outside && u.sunDepth.value ? .0049*sky.uSunVis.value*(1-night) : 0
      const lights=game.schLight
      u.lampGain.value=outside&&lights?.lights.visible?lights.glow.opacity:0
      if(u.lampGain.value>0){
        u.lampA.value.copy(lights.bulbs[0].pos)
        u.lampB.value.copy(lights.bulbs[1].pos)
      }
      r.info.autoReset=false
      draw(quad,camera)
      stats.frames++
    } finally {
      r.info.autoReset=reset
      if(r.getRenderTarget()===target)r.setRenderTarget(null)
    }
  }
  return {render,stats,cut(){previousCamera=null},dispose(){
    target.dispose();material.dispose();quad.geometry.dispose()
  }}
}

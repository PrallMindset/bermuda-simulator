// The city is baked into Lambert vertex-colour batches with no UVs. Keep those
// batches, photo textures and the existing rain, building and night shaders.
function dataMap(T, pixels, n, format, tile) {
  const t = new T.DataTexture(pixels, n, n, format);
  if (tile) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// Periodic value noise, generated once. A single filtered sample carries
// cavity AO, roughness and the XY components of the tangent-space normal.
function grain(T, n) {
  let seed = 49013;
  const h = new Float32Array(n*n);
  for (let cells=4, amp=1; cells<=n; cells*=2, amp*=.73) {
    const grid = new Float32Array(cells*cells);
    for (let i=0; i<grid.length; i++) grid[i] = (seed=seed*16807%2147483647)/2147483647-.5;
    for (let y=0; y<n; y++) {
      const v=y*cells/n, a=Math.floor(v), b=(a+1)%cells, dv=v-a, t=dv*dv*(3-2*dv);
      for (let x=0; x<n; x++) {
        const u=x*cells/n, p=Math.floor(u), q=(p+1)%cells, du=u-p, s=du*du*(3-2*du);
        const lo=grid[a*cells+p]*(1-s)+grid[a*cells+q]*s;
        const hi=grid[b*cells+p]*(1-s)+grid[b*cells+q]*s;
        h[y*n+x]+=amp*(lo+(hi-lo)*t);
      }
    }
  }
  const bytes=new Uint8ClampedArray(4*n*n);
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const i=y*n+x, l=h[y*n+(x+n-1)%n], r=h[y*n+(x+1)%n];
    const d=h[((y+n-1)%n)*n+x], u=h[((y+1)%n)*n+x];
    const cavity=Math.max(0,(l+r+d+u)*.25-h[i]);
    bytes[i*4]   = 255-380*cavity;
    bytes[i*4+1] = 211-68*h[i]+140*cavity;
    bytes[i*4+2] = 127.5+160*(l-r);
    bytes[i*4+3] = 127.5+160*(d-u);
  }
  return dataMap(T,new Uint8Array(bytes.buffer),n,T.RGBAFormat,true);
}

// Bake a soft ground-occlusion mask from building edges in the *expanded*
// city geometry. It is independent of sun direction, frustum and screen size.
function streetAO(T, game, stats) {
  const points=game.meta?.bounds?.corners;
  if (!points?.length || !game.world?.cells) return;
  const n=1024, data=new Uint8Array(n*n).fill(255);
  const x0=Math.min(...points.map(p=>p[0]))-8, z0=Math.min(...points.map(p=>p[1]))-8;
  const extent=Math.max(...points.map(([x,z])=>Math.max(x-x0,z-z0)))+8;
  const scale=n/extent, radius=2.1*scale, steps=Math.ceil(radius);
  function edge(x,z,dx,dz) {
    const count=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz)));
    if (!count || count>n) return;
    for (let j=0; j<=count; j++) {
      const a=x+j*dx/count, b=z+j*dz/count, ax=Math.floor(a), bz=Math.floor(b);
      if (ax<steps || bz<steps || ax>=n-steps || bz>=n-steps) continue;
      for (let v=bz-steps; v<=bz+steps; v++) for (let u=ax-steps; u<=ax+steps; u++) {
        const f=1-((u+.5-a)**2+(v+.5-b)**2)/(radius*radius);
        if (f>0) data[v*n+u]=Math.min(data[v*n+u],255-120*f*f*f);
      }
    }
    stats.wallEdges++;
  }
  for (const {mesh} of game.world.cells) {
    const {position:p, aWin:w, normal:nrm}=mesh.geometry.attributes;
    if (!w || !nrm) continue;
    for (let i=0; i<p.count; i+=3) {
      if (w.getX(i)<.5 || Math.abs(nrm.getY(i))>.25) continue;
      for (let k=0; k<3; k++) {
        const a=i+k,b=i+(k+1)%3;
        if (p.getY(a)>.5 || p.getY(b)>.5) continue;
        edge((p.getX(a)-x0)*scale,(p.getZ(a)-z0)*scale,
             (p.getX(b)-p.getX(a))*scale,(p.getZ(b)-p.getZ(a))*scale);
      }
    }
  }
  if (stats.wallEdges) return {map:dataMap(T,data,n,T.RedFormat,false), frame:new T.Vector3(x0,z0,1/extent)};
}

// Use a dominant-axis projection on the merged interiors as well. Project
// before lighting so point lights and shadows respond to the same normals.
function addDetail(mat, city, detail, ao) {
  const previous=mat.onBeforeCompile, oldKey=mat.customProgramCacheKey, key=oldKey.call(mat);
  function compile(shader, renderer) {
    previous.call(this,shader,renderer);
    shader.uniforms.uSurfaceGrain={value:detail};
    if (ao) {
      shader.uniforms.uWallAO={value:ao.map};
      shader.uniforms.uWallFrame={value:ao.frame};
    }
    if (!city) shader.vertexShader=shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFinishP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinishP=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uSurfaceGrain;
        ${city?'':'varying vec3 vFinishP;'}
        ${ao?'uniform sampler2D uWallAO; uniform vec3 uWallFrame;':''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 finishP=${city?'vWPos':'vFinishP'};
        vec3 finishN=${city?'vWNrm':'inverseTransformDirection(normal,viewMatrix)'};
        bool upright=abs(finishN.y)<.65;
        vec3 finishX=upright?normalize(vec3(-finishN.z,0.,finishN.x)):vec3(1.,0.,0.);
        vec3 finishY=upright?vec3(0.,1.,0.):vec3(0.,0.,1.);
        vec2 finishUV=vec2(dot(finishP,finishX),dot(finishP,finishY));
        ${city?`float finishGround=step(.5,vGround)*step(.5,vWNrm.y);
        float finishPower=uStreet.x*max(finishGround, .26*step(.5,vWin));
        float finishWet=uStreet.y*finishGround*(vGround<1.5?1.:.42);
        finishUV*=vGround<1.5?.6:.95;`:`float finishPower=.37,finishWet=0.;
        finishUV*=.87;`}
        vec4 finishSample=texture2D(uSurfaceGrain,finishUV);
        vec2 slope=(finishSample.ba*2.-1.)*finishPower*(.56-.30*finishWet);
        normal=normalize(normal+mat3(viewMatrix)*(finishX*slope.x+finishY*slope.y));
        float finishRough=mix(finishSample.g,.22,finishWet*.87);
        float finishAO=mix(1.,finishSample.r,finishPower);
        ${ao?`float wallMask=texture2D(uWallAO,(finishP.xz-uWallFrame.xy)*uWallFrame.z).r;
        finishAO*=mix(1.,wallMask,finishGround*uStreet.x);`:''}`)
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
        reflectedLight.indirectDiffuse*=finishAO;
        // The roughness map varies both the width and strength of the
        // highlight. Modulate by lit diffuse irradiance to respect shadows.
        float sheen=(1.-finishRough)*finishPower;
        float rim=1.-saturate(dot(normal,geometryViewDir));
        reflectedLight.indirectDiffuse*=1.+sheen*.33*rim*rim;
        #if NUM_DIR_LIGHTS > 0
          vec3 halfRay=normalize(geometryViewDir+directionalLights[0].direction);
          float glint=pow(saturate(dot(normal,halfRay)),mix(110.,5.,finishRough));
          reflectedLight.directDiffuse*=1.+glint*sheen*(.46+finishWet);
        #endif`);
  }
  mat.onBeforeCompile=compile;
  mat.customProgramCacheKey=()=>key+'|bermuda-grain-'+Number(city)+'-'+Number(!!ao);
  mat.needsUpdate=true;
  return ()=>{
    if (mat.onBeforeCompile!==compile) return;
    mat.onBeforeCompile=previous;
    mat.customProgramCacheKey=oldKey;
    mat.needsUpdate=true;
  };
}

export function createSurfaces(T,game,profile) {
  const stats={batches:0,wallEdges:0,standardMaterials:0,textureSize:profile==='mobile'?64:128};
  const restore=[], detail=grain(T,stats.textureSize);
  const ao=profile!=='mobile'&&game.world?.material ? streetAO(T,game,stats) : null;
  if (game.world?.material?.isMeshLambertMaterial) {
    restore.push(addDetail(game.world.material,true,detail,ao));
    stats.batches++;
  }
  if (game.bars?.lit?.isMeshLambertMaterial) {
    restore.push(addDetail(game.bars.lit,false,detail,null));
    stats.batches++;
  }

  // Native Standard materials on the spa's stone floor and walls. Leave the
  // designer's existing bump-mapped linen, wood and all water shaders intact.
  let normal;
  for (const bar of game.bars?.list??[]) {
    if (!bar.boc) continue;
    for (const obj of bar.room.children) {
      const m=obj.material;
      if (!m?.isMeshStandardMaterial || !obj.geometry?.attributes.uv || !m.map?.isCanvasTexture ||
          m.map.wrapS!==T.RepeatWrapping || m.transparent || m.bumpMap || m.normalMap || m.roughnessMap || m.aoMap) continue;
      if (!normal) {
        const {data,width}=detail.image, pixels=new Uint8Array(data.length);
        for (let i=0;i<data.length;i+=4) {
          pixels[i]=data[i+2]; pixels[i+1]=data[i+3];
          pixels[i+2]=pixels[i+3]=255;
        }
        normal=dataMap(T,pixels,width,T.RGBAFormat,true);
        normal.repeat.set(10,8);
        // Only native map samplers use UV transforms. The packed urban
        // shader samples raw coordinates in metres.
        detail.repeat.copy(normal.repeat);
      }
      const scale=m.normalScale.clone();
      m.normalMap=normal;
      m.normalScale.set(.19,.19);
      m.roughnessMap=m.aoMap=detail;
      m.needsUpdate=true;
      stats.standardMaterials++;
      restore.push(()=>{
        m.normalMap=m.roughnessMap=m.aoMap=null;
        m.normalScale.copy(scale);
        m.needsUpdate=true;
      });
    }
  }
  return {stats,update(){},dispose(){
    for (const undo of restore) undo();
    detail.dispose();
    normal?.dispose();
    ao?.map.dispose();
  }};
}

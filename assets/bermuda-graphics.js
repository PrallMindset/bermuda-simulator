import {createMobileRender} from './mobile-render.js?v=57efa8866fbe'
import {createMobileActors} from './mobile-actors.js?v=0567c9391dcd'
import {createMobileRuntime} from './mobile-runtime.js?v=adac27a84998'
import {createStreetProps} from './city-props.js?v=4c5523140cc7'
import {createTrim} from './city-trim.js?v=ea102d54d1a7'
import {createLightBake} from './city-light.js?v=085a83d4811b'
import {createTraffic} from './city-traffic.js?v=bc80a206ad96'
import {createVisibility} from './city-visibility.js?v=3e65272bf193'
import {createBatch} from './city-batch.js?v=4a552515e339'
import {createSurfaces} from './bermuda-surfaces.js?v=67c941129336'
import {createSkin} from './bermuda-skin.js?v=5731657d0a71'
import {createReflection} from './bermuda-reflection.js?v=5e3f40354888'
import {createSky,createMotes} from './bermuda-sky.js?v=0edb03d76d0c'
import {createFilm} from './bermuda-film.js?v=9ae9c4387cf1'
export {registerSkinActor} from './bermuda-skin.js?v=5731657d0a71'

const labels={high:'Hoch',balanced:'Ausgewogen',mobile:'Sparsam'}
const qualityKey='bermuda.graphics.quality', blurKey='bermuda.graphics.motion'
function read(key){try{return localStorage.getItem(key)}catch{return null}}
function save(key,value){try{localStorage.setItem(key,value)}catch{}}

// Keep the game’s distance filter, then refine the draw ranges with the final
// camera pose. Rebuild the street view after Mina moves and clips the world.
function cityRenderer(T,g,stats) {
  const world=g.world
  if(!world?.cells?.length)return
  const visibility=createVisibility(T,g)
  const light=createLightBake(T,g)
  const batch=createBatch(T,g,visibility)
  const trim=createTrim(T,g)
  const traffic=createTraffic(T,g,visibility)
  const props=createStreetProps(T,g,visibility)
  Object.assign(stats,{visibility:visibility.stats,batch:batch.stats,traffic:traffic.stats,props:props.stats,
    trim:trim.stats,lightBake:light.stats})
  const runtime=g.mobile?createMobileRuntime(g):null
  if(runtime)stats.runtime=runtime.stats
  const original=world.cull
  world.cull=function(eye){
    original.call(this,eye)
    batch.update(eye)
  }
  return {props,visibility,dispose(){
    world.cull=original
    runtime?.dispose()
    props.dispose()
    traffic.dispose()
    trim.dispose()
    batch.dispose()
    light.dispose()
  }}
}

export function createGraphics(T,g){
  const r=g.renderer, render=r.render, draw=render.bind(r)
  const query=new URLSearchParams(location.search)
  const preferenceKey=g.mobile?'prall-city.phone.graphics.v2':qualityKey
  const requested=query.get('graphics') || read(preferenceKey)
  const device=g.mobile?'mobile':'high'
  const start=Object.hasOwn(labels,requested)?requested:device
  const motion=query.get('blur') ?? read(blurKey)
  let blur=motion!=null ? motion==='1' : !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  let profile,reflect,motes,film,outside=false,dt=0,frameID=0,lastDraw=-1
  const qualityButton=document.getElementById('btn-graphics')
  const motionButton=document.getElementById('btn-motion')
  // Device-sized material maps stay resident on a quality change. Only
  // the extra render passes and particles are activated or freed on demand.
  const surfaces=createSurfaces(T,g,device),skin=createSkin(T,g,device)
  const sky=createSky(T,g,device)
  const stats={surfaces:surfaces.stats,skin:skin.stats,sky:sky.stats}
  let report
  if(g.mobile&&query.get('perf')==='1'){
    report=document.createElement('div')
    report.id='phone-perf'
    report.style.cssText='position:fixed;z-index:25;top:3px;left:50%;transform:translateX(-50%);pointer-events:none;background:#111b;color:white;padding:3px 8px;border-radius:4px;font:12px monospace;white-space:nowrap'
    report.textContent='Messtakt …'
    document.body.append(report)
  }
  if(g.mobile){stats.phone={fps:0,target:30,scale:0};g.phoneReport=report}
  const city=cityRenderer(T,g,stats)
  const mobileActors=g.mobile&&city?createMobileActors(T,g,city.visibility):null
  const mobileRender=g.mobile&&city?createMobileRender(T,g,city.visibility):null
  if(mobileActors)stats.mobileActors=mobileActors.stats
  if(mobileRender)stats.mobileRender=mobileRender.stats
  function show(){
    const active=blur&&!!film
    if(qualityButton)qualityButton.textContent='Grafik · '+(g.mobile?{mobile:'Adaptiv',high:'Scharf',balanced:'Bis 60 FPS'}[profile]:labels[profile])
    if(motionButton){
      motionButton.textContent='Bewegungsunschärfe · '+(g.mobile?'Aus (Handy)':active?'Ein':'Aus')
      motionButton.disabled=!!g.mobile
      motionButton.setAttribute('aria-pressed',String(active))
    }
    stats.blur=active
  }
  function change(next){
    if(next===profile)return
    reflect?.dispose()
    film?.dispose()
    motes?.dispose()
    profile=stats.profile=next
    const lean=g.mobile||profile==='mobile'
    reflect=createReflection(T,g,lean?'mobile':next)
    film=lean?null:createFilm(T,g,profile)
    motes=lean?null:createMotes(T,g,profile)
    if(g.mobile)g.setPhoneProfile?.(next)
    stats.reflections=reflect.stats
    stats.film=film?.stats??null
    show()
  }
  function cycle(){
    change(profile==='high'?'balanced':profile==='balanced'?'mobile':'high')
    save(preferenceKey,profile)
  }
  function toggle(){
    if(g.mobile)return
    if(!film){
      change('balanced')
      save(preferenceKey,profile)
      blur=true
    }else blur=!blur
    save(blurKey,blur?'1':'0')
    show()
  }
  change(start)
  qualityButton?.addEventListener('click',cycle)
  motionButton?.addEventListener('click',toggle)

  // Each venue owns its perspective camera. Only intercept its final
  // on-screen draw. PMREM, mirrors, existing trip passes and UI use their
  // original renderer, avoiding feedback and any second colour conversion.
  function present(scene,cam){
    if(scene!==g.scene || cam!==g.cam?.camera ||
       cam.userData.bermudaReflection || r.xr.isPresenting) return display(scene,cam)
    if(!city?.visibility.active&&!mobileActors&&!mobileRender)return display(scene,cam)
    try {
      if(city?.visibility.active)city.props.update(cam,profile)
      mobileActors?.update(cam)
      mobileRender?.update(cam)
      return display(scene,cam)
    } finally { mobileRender?.restore();mobileActors?.restore();city?.props.restore() }
  }
  function display(scene,cam){
    if(!film || !cam?.isPerspectiveCamera || r.getRenderTarget()!==null ||
       cam.userData.bermudaReflection || r.xr.isPresenting || g.retro.on ||
       (scene!==g.scene && scene!==g.amonRoom?.scene && scene!==g.snow?.scene && scene!==g.snow?.hall))
      return draw(scene,cam)
    if(lastDraw!==frameID-1)film.cut()
    lastDraw=frameID
    return film.render(draw,scene,cam,dt,blur,outside&&scene===g.scene)
  }
  r.render=present
  return {
    stats,
    frame(seconds){
      dt=seconds
      frameID++
      outside=false
      reflect.update(dt)
    },
    world(inGrande){
      outside=g.inside<0&&!inGrande&&g.opts.level==='world'&&g.streetLook&&g.mode!=='title'
      sky.update(dt,outside)
      motes?.update(dt,outside)
    },
    dispose(){
      if(r.render===present)r.render=render
      qualityButton?.removeEventListener('click',cycle)
      motionButton?.removeEventListener('click',toggle)
      film?.dispose();motes?.dispose();reflect.dispose()
      mobileRender?.dispose();mobileActors?.dispose();city?.dispose()
      report?.remove();if(g.phoneReport===report)g.phoneReport=null;sky.dispose();surfaces.dispose();skin.dispose()
    }
  }
}

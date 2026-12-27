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

export function createGraphics(T,g){
  const r=g.renderer, render=r.render, draw=render.bind(r)
  const query=new URLSearchParams(location.search)
  const requested=query.get('graphics') || read(qualityKey)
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
  function show(){
    const active=blur&&!!film
    if(qualityButton)qualityButton.textContent='Grafik · '+labels[profile]
    if(motionButton){
      motionButton.textContent='Bewegungsunschärfe · '+(active?'Ein':'Aus')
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
    reflect=createReflection(T,g,next)
    film=profile==='mobile'?null:createFilm(T,g,profile)
    motes=profile==='mobile'?null:createMotes(T,g,profile)
    stats.reflections=reflect.stats
    stats.film=film?.stats??null
    show()
  }
  function cycle(){
    change(profile==='high'?'balanced':profile==='balanced'?'mobile':'high')
    save(qualityKey,profile)
  }
  function toggle(){
    if(!film){
      change('balanced')
      save(qualityKey,profile)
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
      sky.dispose();surfaces.dispose();skin.dispose()
    }
  }
}

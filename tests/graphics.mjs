// Run with Node >=22.15. Exercise the versioned entry point and real r170
// materials and cameras without DOM, network, GPU or the main animation loop.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const path=f=>new URL('../'+f,import.meta.url)
const read=f=>readFileSync(path(f),'utf8')
function verify(parent,child){
  const revision=createHash('sha256').update(read('assets/'+child)).digest('hex').slice(0,12)
  assert.ok(read(parent).includes(child+'?v='+revision),child)
}
verify('index.html','bartu-start.js')
verify('assets/bartu-start.js','bermuda-game.js')
verify('assets/bermuda-game.js','bermuda-graphics.js')
for(const part of ['skin','surfaces','sky','reflection','film'])verify('assets/bermuda-graphics.js','bermuda-'+part+'.js')
registerHooks({load(url,ctx,next){
  if(!url.endsWith('/assets/bermuda-game.js'))return next(url,ctx)
  const src=String(next(url,ctx).source)
  const start=src.indexOf('const Vf=new URLSearchParams(location.search),SX=')
  assert.ok(start>0)
  assert.equal(src.split('registerSkinActor(fitAvatar(').length,3)
  return {format:'module',shortCircuit:true,source:src.slice(0,start)+';export {K7 as T,lX,eW,createGraphics,wu}'}
}})
const noop=()=>{}, elements=new Map(),storage=new Map()
function element(){
  const o=new EventTarget()
  const ctx=new Proxy({measureText:()=>({width:75}),createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get:(obj,key)=>obj[key]??noop})
  return Object.assign(o,{dataset:{},style:{},relList:{supports:()=>true},setAttribute(name,val){this[name]=val},append:noop,remove:noop,insertAdjacentHTML:noop,replaceChildren:noop,classList:{toggle:noop,remove:noop,add:noop},getContext:()=>ctx})
}
const button=key=>{if(!elements.has(key))elements.set(key,element());return elements.get(key)}
Object.assign(globalThis,{
  Image:class extends EventTarget{async decode(){}},window:globalThis,self:globalThis,location:new URL('http://localhost/'),
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},addEventListener:noop,
  document:{body:element(),createElement:element,createElementNS:element,getElementById:button,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop}
})
const {T,lX,eW,createGraphics,wu}=await import('../assets/bermuda-game.js')
assert.ok(wu.PAUSE_ROWS.includes('btn-graphics')&&wu.PAUSE_ROWS.includes('btn-motion'))
const click=id=>button(id).dispatchEvent(new Event('click'))
export const programs=new Map()
for(const mobile of [false,true]){
  storage.clear()
  const sun=new eW(),sky=new lX(sun.offset),scene=new T.Scene(),canvas=element()
  const cam=new T.PerspectiveCamera(54,16/9,.05,580)
  const room=new T.Scene()
  const game={mobile,sun,sky,scene,canvas,opts:{level:'world'},inside:-1,mode:'playing',streetLook:true,
    retro:{on:false},alcohol:{level:0},amonRoom:{scene:room},weatherFx:{rainAmt:0,snowAmt:0,grey:0},player:{speed:1.8}}
  let current=null,size=[2560,1440],captures=0,sceneDraws=0,resolves=0
  game.renderer={
    compile:noop,info:{autoReset:true},xr:{enabled:true},extensions:{has:()=>true},
    getRenderTarget:()=>current,setRenderTarget:t=>current=t,
    getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,getDrawingBufferSize:s=>s.set(...size),
    render(object,camera){
      camera.updateMatrixWorld()
      if(object===scene||object===room){
        sceneDraws++
        if(current)assert.ok(current.depthTexture?.isDepthTexture)
      }else if(object.material.uniforms.zBuffer){
        assert.equal(current,null)
        assert.equal(this.info.autoReset,false)
        assert.ok(object.material.uniforms.zBuffer.value.isDepthTexture)
        resolves++
        const profile=game.graphics.stats.profile
        if(!programs.has(profile))programs.set(profile,object.material)
      }else if(object.material.uniforms.uPanorama){
        assert.ok(current);captures++
      }
    }
  }
  const renderer=game.renderer,original=renderer.render
  const fx=game.graphics=createGraphics(T,game)
  function frame(s=scene,dt=1/60){
    fx.frame(dt)
    if(s===scene)fx.world(false)
    renderer.render(s,cam)
    assert.equal(current,null)
    assert.ok(renderer.info.autoReset)
  }
  frame()
  assert.equal(fx.stats.profile,mobile?'mobile':'high')
  assert.equal(resolves,mobile?0:1)
  assert.equal(sceneDraws,1)
  assert.equal(captures,1)
  assert.equal(fx.stats.sky.width,mobile?256:512)
  if(mobile){
    assert.equal(fx.stats.film,null)
    assert.equal(button('btn-motion').disabled,true)
    for(const expected of ['high','balanced','mobile']){
      click('btn-graphics');frame()
      assert.equal(fx.stats.profile,expected)
      assert.equal(fx.stats.film,null)
    }
    click('btn-motion');frame()
    assert.equal(fx.stats.profile,'mobile')
    assert.equal(fx.stats.blur,false)
    assert.equal(resolves,0)
    fx.dispose()
    assert.equal(renderer.render,original)
    console.log('mobile',{sceneDraws,resolves,captures})
    continue
  }
  frame()
  assert.equal(fx.stats.film.shutter,0)
  game.player.speed=7
  cam.position.x+=.12
  frame()
  assert.ok(fx.stats.film.shutter>0)
  assert.ok(fx.stats.film.width*fx.stats.film.height<=2880000)
  game.alcohol.level=.25;frame();assert.equal(fx.stats.film.shutter,0)
  game.alcohol.level=0
  cam.position.z+=30;frame();assert.equal(fx.stats.film.shutter,0)
  frame(room);assert.equal(fx.stats.film.shutter,0)
  game.inside=3;frame();assert.equal(fx.stats.film.shutter,0)
  size=[713,332]
  click('btn-motion')
  frame();assert.equal(fx.stats.film.shutter,0)
  assert.equal(button('btn-motion')['aria-pressed'],'false')
  assert.equal(fx.stats.film.width,713)
  const count=resolves
  current={depthTexture:new T.DepthTexture(2,2)}
  renderer.render(scene,cam)
  assert.equal(resolves,count)
  current=null
  click('btn-graphics');frame()
  assert.equal(fx.stats.profile,'balanced')
  click('btn-graphics');frame()
  assert.equal(fx.stats.film,null)
  click('btn-motion');frame()
  assert.equal(fx.stats.profile,'balanced')
  assert.equal(fx.stats.blur,true)
  fx.dispose()
  assert.equal(renderer.render,original)
  console.log(mobile?'mobile':'desktop',{sceneDraws,resolves,captures})
}

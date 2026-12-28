// Reuse the graphics harness to exercise the exact Three build and module
// loader shipped with the game. Run with Node 24, no browser or npm needed.
import assert from 'node:assert/strict'
import {createVisibility} from '../assets/city-visibility.js'
import {createBatch} from '../assets/city-batch.js'
import {createLightBake} from '../assets/city-light.js'
import {trimSheet} from '../assets/city-trim.js'
import {BillPool} from '../assets/prall-effects.js'
await import('./graphics.mjs')
const {T}=await import('../assets/bermuda-game.js')
const vec=(...a)=>new T.Vector3(...a)
const material=new T.MeshLambertMaterial({vertexColors:true})
const group=new T.Group()
function surface(x1,x2,z) {
  const geo=new T.BufferGeometry()
  const put=(name,width,data)=>geo.setAttribute(name,new T.Float32BufferAttribute(data,width))
  put('position',3,[x1,0,z, x1,8,z, x2,8,z, x2,8,z, x2,0,z, x1,0,z])
  put('normal',3,Array(6).fill([0,0,-1]).flat())
  put('color',3,Array(6).fill([.56,.84,.9]).flat())
  put('aHouse',4,Array(24).fill(.25))
  put('aWin',1,Array(6).fill(1))
  put('aGround',1,Array(6).fill(0))
  const mesh=new T.Mesh(geo,material)
  group.add(mesh)
  return {mesh}
}
const world={group,material,cells:[surface(-5,5,0),surface(-2,2,6)],roomGroups:new Map()}
const camera=new T.PerspectiveCamera(60,16/9,.05,110)
const renderer={xr:{isPresenting:false},shadowMap:{enabled:true}}
const light=new T.DirectionalLight()
light.castShadow=true
light.position.set(1,8,-2)
camera.position.set(0,3,-10)
camera.lookAt(0,3,0)
const g={world,cam:{camera},inside:-1,renderer,sun:{light},mode:'playing',mobile:false}
const v=createVisibility(T,g)
const bake=createLightBake(T,g)
assert.equal(bake.stats.wallEdges,2)
assert.equal(bake.stats.bytes,256*256*2)
const batch=createBatch(T,g,v)
assert.equal(group.children.length,1)
batch.update(camera.position)
assert(v.stats.active>0)
assert(v.hiddenSphere(0,3,4,.5))
assert(!v.hiddenSphere(0,3,-2,.2))
assert(!v.hiddenSphere(7,3,4,.5)) // straddles the projecting edge
assert(batch.stats.packedBytes+batch.stats.indexBytes < batch.stats.rawBytes)
const m=group.children[0]
const {position,normal,color}=m.geometry.attributes
assert.equal(position.getX(0),-5)
assert.equal(normal.getZ(0),-1)
assert(Math.abs(color.getX(0)-.56)<.002)
const firstUploads=batch.stats.uploads
batch.update(camera.position)
assert.equal(batch.stats.uploads,firstUploads)
assert.equal(batch.stats.triangles,2)
const main=m.geometry.drawRange.count
m.onBeforeShadow()
assert.equal(m.geometry.drawRange.start,12)
assert(m.geometry.drawRange.count>0)
m.onAfterShadow()
assert.equal(m.geometry.drawRange.count,main)
g.inside=1
batch.update(camera.position)
assert(!v.active)
assert.equal(batch.stats.triangles,4)
g.inside=-1
world.material.clippingPlanes=[new T.Plane()]
batch.update(camera.position)
assert(!v.hiddenSphere(0,3,4,.5))
world.material.clippingPlanes=null
camera.lookAt(0,3,-30)
batch.update(camera.position)
assert.equal(batch.stats.triangles,0)
assert(batch.stats.shadowTriangles>0)
batch.dispose()
bake.dispose()
assert.equal(group.children.length,2)
const first=trimSheet(T), second=trimSheet(T)
assert.deepEqual(first.image.data,second.image.data)
first.dispose()
second.dispose()
const cfg={w:.16,h:.08,max:4,spread:.1,spin:1,flyTime:.5,arc:1,sink:1,flutter:1,rest:1,fade:.5}
const pool=new BillPool(T,cfg,null)
pool.throw(vec(0,2,0),vec(0,1,1),0,4)
const original=new Set(pool.group.children)
for(let i=0;i<600;i++)pool.update(1/60)
assert.equal(pool.count,0)
assert.equal(pool.free.length,4)
pool.throw(vec(1,1,1),vec(),0,9)
assert.equal(pool.count,4)
assert(pool.group.children.every(b=>original.has(b)&&b.material.opacity===1&&!b.visible))
console.log('City visibility, packed buffers, shadow pass, interiors, light bake, trim and bill pool passed')

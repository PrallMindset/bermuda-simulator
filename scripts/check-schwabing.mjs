import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read} from 'node:fs'
globalThis.location={search:'?hour=22&cycle=24'}
const {time,impact,body,reset}=await import('../assets/schwabing.mjs')
const hash=p=>createHash('sha256').update(read(p)).digest('hex').slice(0,12)
const js=read('assets/bermuda-game.js','utf8'),ver=hash('assets/bermuda-game.js')
assert(js.includes('schwabing.mjs?v='+hash('assets/schwabing.mjs')))
assert(read('index.html','utf8').includes('bartu-start.js?v='+ver))
assert(read('assets/bartu-start.js','utf8').includes('bermuda-game.js?v='+ver))
assert.equal(time({clock:0}),'22:00')
assert.equal(time({clock:180}),'01:00')
const hit={t:.52,phase:'down',o:{fall:.45,down:1.2}}
assert(impact(hit)>0)
assert(impact({...hit,kick:true})>impact(hit))
for(const update of [{t:.45},{phase:'up'},{rose:true},{t:1.65}])assert.equal(impact({...hit,...update}),0)
const q={x:0,clone(){return {...this}},copy(b){this.x=b.x}}
const bone={quaternion:q,rotateX(x){q.x+=x},rotateY(){},rotateZ(){}}
const model={getObjectByName(){return bone}}
const r={hips:{},model,head:bone},actor={skate:{on:false},baseName:'idle',sitW:.5}
for(let n=0;n<100;n++){
 body(actor,r,{speed:0,facing:0},.016)
 assert(q.x>0)
 reset(actor)
 assert.equal(q.x,0)
}
for(const option of [{armed:true},{callTime:1},{drinkT:1},{smokeLeft:.1},{carry:'beer'}]){
 body({...actor,...option},r,{speed:0,facing:0},.016)
 assert.equal(q.x,0)
}
console.log('OK',ver)

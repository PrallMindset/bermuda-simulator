import test from 'node:test'
import assert from 'node:assert/strict'
import { treeShake } from './tree-shake.mjs'

test('prunes unreachable cycles, preserves local dependencies and observable initializers', async () => {
  const source = `
    const dead = [1,2], value = 5, extra = {n: 2}
    function left(){ return right(dead) }
    const right = () => left()
    const seen = []
    const effect = seen.push(1), gone = 23, read = {get x(){seen.push(2)}}.x
    class Boot { static { seen.push(3) } }
    function helper(){ return value }
    function run(){ return [helper(), ...seen] }
    export { run }
  `
  const { code, removed } = treeShake(source)
  assert.deepEqual(removed, ['dead', 'extra', 'left', 'right', 'gone'])
  const mod = await import('data:text/javascript,' + encodeURIComponent(code))
  assert.deepEqual(mod.run(), [5,1,2,3])
  assert.equal(treeShake(code).code, code)
})

test('retains all imports, closures, test entry points and dynamic code loading', () => {
  const source = `import './init.js'
    const id = 'scene'
    function launch(){ return import('./debug.js').then(m => m.run(id)) }
    if (location.search) window.__game = launch`
  assert.equal(treeShake(source).code, source)
  assert.throws(() => treeShake('const x = 1; eval("x")'), /eval/)
})

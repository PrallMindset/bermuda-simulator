// Final post-pass for the already bundled ES module. From the repository root:
// node --expose-internals scripts/tree-shake.mjs --write     (Node 24)
// node --expose-internals scripts/tree-shake.mjs --check
// With acorn@8 installed locally, --expose-internals is unnecessary.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const acorn = process.execArgv.includes('--expose-internals')
  ? require('internal/deps/acorn/acorn/dist/acorn')
  : require('acorn')
const parse = src => acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' })

// Only these initializers are known to have no observable effect at creation.
// Keep property reads (getters), calls, classes, spreads, destructuring and TDZ reads.
function inert(n) {
  switch (n?.type) {
    case 'Literal':
    case 'ArrowFunctionExpression':
    case 'FunctionExpression': return true
    case 'ArrayExpression': return n.elements.every(inert)
    case 'ObjectExpression': return n.properties.every(p =>
      p.type === 'Property' && !p.computed && inert(p.value))
    case 'UnaryExpression': return ['!', '+', '-', '~', 'void'].includes(n.operator) &&
      n.argument.type === 'Literal' && typeof n.argument.value === 'number'
    default: return false
  }
}

// Include names in patterns and export lists. Counting shadowed names and
// property keys as dependencies can only retain extra declarations.
function visit(n, use) {
  if (!n?.type) return
  if (n.type === 'Identifier') return use(n.name)
  for (const child of Object.values(n)) {
    if (Array.isArray(child)) for (const item of child) visit(item, use)
    else if (child?.type) visit(child, use)
  }
}

export function treeShake(source) {
  const { body } = parse(source)
  const candidates = new Map(), pending = []
  for (const stmt of body) {
    if (stmt.type === 'FunctionDeclaration') candidates.set(stmt.id.name, stmt)
    else if (stmt.type === 'VariableDeclaration' && stmt.kind === 'const') {
      for (const d of stmt.declarations) {
        if (d.id.type === 'Identifier' && inert(d.init)) candidates.set(d.id.name, d)
        else pending.push(d)
      }
    } else pending.push(stmt) // all imports, exports and effectful statements
  }
  while (pending.length) {
    visit(pending.pop(), name => {
      if (name === 'eval') throw Error('Cannot prove reachability in the presence of eval')
      const dep = candidates.get(name)
      if (dep) {
        candidates.delete(name)
        pending.push(dep)
      }
    })
  }
  const dead = new Set(candidates.values())
  const raw = n => source.slice(n.start, n.end)
  let code = '', offset = 0
  for (const stmt of body) {
    let replacement = ';' // don't join neighboring statements after removal
    if (stmt.type === 'VariableDeclaration') {
      const kept = stmt.declarations.filter(d => !dead.has(d))
      if (kept.length === stmt.declarations.length) continue
      if (kept.length) replacement = 'const ' + kept.map(raw).join(',') + ';'
    } else if (!dead.has(stmt)) continue
    code += source.slice(offset, stmt.start) + replacement
    offset = stmt.end
  }
  code += source.slice(offset)
  if (code !== source) parse(code)
  return { code, removed: [...candidates.keys()] }
}

if (import.meta.main) {
  const [, , mode, file = 'assets/bermuda-game.js'] = process.argv
  if (!['--check', '--write'].includes(mode)) throw Error('Expected --check or --write and an optional module path')
  const input = readFileSync(file, 'utf8')
  const { code, removed } = treeShake(input)
  const saved = Buffer.byteLength(input) - Buffer.byteLength(code)
  console.log(file, removed.length, 'unused bindings,', saved, 'bytes removable', removed.join(' '))
  if (removed.length) {
    if (mode === '--write') writeFileSync(file, code)
    else process.exitCode = 1
  }
}

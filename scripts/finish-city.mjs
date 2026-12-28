// Finalize the current production bundle in place. Keep imported revisions in
// dependency order so a returning browser always gets the matching modules.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { treeShake } from './tree-shake.mjs'
const write=process.argv[2]==='--write'
if(!write && process.argv[2]!=='--check') throw Error('Expected --write or --check')
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
function finish(path,children) {
  const src=read(path)
  let code=src
  if(path==='assets/bermuda-game.js'){
    const result=treeShake(src)
    if(result.removed.length)console.log('Removed unused bindings',result.removed)
    code=result.code
  }
  for(const name of children){
    const tag=createHash('sha256').update(read('assets/'+name)).digest('hex').slice(0,12)
    const pattern=new RegExp(name.replaceAll('.','\\.')+'\\?v=[a-zA-Z0-9_-]+','g')
    if(code.match(pattern)?.length!==1)throw Error('Missing or ambiguous import of '+name+' from '+path)
    code=code.replace(pattern,name+'?v='+tag)
  }
  if(code===src)return
  if(!write)throw Error('Rebuild required for '+path)
  writeFileSync(new URL('../'+path,import.meta.url),code)
  console.log('Updated',path)
}
finish('assets/bermuda-graphics.js',[...['props','visibility','batch','light','trim','traffic'].map(k=>'city-'+k+'.js'),...['render','actors','runtime'].map(k=>'mobile-'+k+'.js')])
finish('assets/bermuda-game.js',['prall-effects.js','fox-ring.js','amon-club.js','bermuda-graphics.js'])
finish('assets/bartu-start.js',['bermuda-game.js'])
finish('index.html',['bartu-start.js'])

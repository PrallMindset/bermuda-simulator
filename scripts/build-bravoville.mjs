// Run node scripts/build-game.mjs first, then node scripts/build-bravoville.mjs.
// Use --check to verify the published Bravoville import and both cache keys.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {installBravo,installGrandeGuests} from './bravoville.mjs';
const read=p=>readFileSync(p,'utf8');
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12);
const dest='assets/bermuda-game.js',entry='assets/bartu-start.js';
const district='assets/bravoville.js';
let bravo=read(district);
for(const name of ['grande-eject','person-talk','bravo-centro','centro-suit']){
 const version=name+'.js?v='+hash(read('assets/'+name+'.js'));
 bravo=bravo.replace(new RegExp(name+'[.]js[?]v=[a-f0-9]+'),version);
 if(!bravo.includes(version))throw Error('Missing module '+name);
}
const header='import * as Bravo from "./bravoville.js?v='+hash(bravo)+'";';
const fox='fox-kick.js?v='+hash(read('assets/fox-kick.js'));
const base=read(dest).replace(/fox-kick\.js\?v=[a-f0-9]+/,fox);
if(!base.includes(fox))throw Error('Missing Fox ejection scene');
const code=base.includes('import * as Bravo from ')?installGrandeGuests(base).replace(/import \* as Bravo from "\.\/bravoville\.js\?v=[a-f0-9]+";/,header):installBravo(base).replace('import * as FoxKick',header+'\nimport * as FoxKick');
if(!code.includes(header)||!code.includes('Bravo.clubMusic(this)'))throw Error('Missing Bravoville integration');
const version=hash(code);
function cache(path,module){
 const source=read(path);
 if(!source.includes(module+'?v='))throw Error('Missing '+module);
 return source.replace(new RegExp(module+'[?]v=[a-f0-9]+'),module+'?v='+version);
}
const outputs=[[district,bravo],[dest,code],[entry,cache(entry,'bermuda-game.js')],['index.html',cache('index.html','bartu-start.js')]];
for(const [file,value] of outputs){
 if(process.argv.includes('--check')){
   if(read(file)!==value)throw Error('Rebuild '+file);
 }else writeFileSync(file,value);
}
console.log('Bravoville',version);

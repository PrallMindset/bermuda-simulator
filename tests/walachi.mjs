// Exercise the real world coordinates, both Thorsten rigs, the purchase
// action and avatar pose/cleanup without a GPU or a player's saved game.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {z as rapier} from '../assets/rapier-DF-pmKUu.js';
import * as Walachi from '../assets/walachi.js';
await rapier.init();
const asset=path=>readFileSync(new URL('../assets/'+path,import.meta.url));
const code=asset('bermuda-game.js').toString();
const src=code.slice(code.indexOf('const BermudaMotion'),code.indexOf('const Vf=new URLSearchParams(location.search)'))
  .replace('import{z as Yi}from"./rapier-DF-pmKUu.js";','')
  .replaceAll('import.meta.url',JSON.stringify(new URL('../assets/bermuda-game.js',import.meta.url).href));
const gradient=()=>({addColorStop(){}});
const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
  measureText:()=>({width:50})},{get:(t,k)=>t[k]??(()=>{})});
const element=()=>({style:{},relList:{supports:()=>true},addEventListener(){},appendChild(){},append(){},
  classList:{add(){},remove(){},toggle(){}},querySelector:element,getContext(){return ctx}});
const doc=globalThis.document={createElement:element,querySelectorAll:()=>[],getElementById:element,
  querySelector:element,body:element(),addEventListener(){}};
const storage={getItem:()=>null,setItem(){}};
const win={innerWidth:1280,innerHeight:720,addEventListener(){},location:{search:'',href:'https://example.test/'}};
const load=Function('Yi','window','self','document','location','localStorage','sessionStorage','createImageBitmap',
  'Freako','Walachi',src+`;return {T:K7,Loader:$7,decoder:jT,Gallery:mG,centre:-Sr*$f,merge:Ve,
  Game:wu,Wallet:xY,Avatar:vn,model:o3,world:$G,
  prime(j,m){Ow.set("josh",Promise.resolve(j));C5=Promise.resolve({scene:m.scene,clips:m.animations});
    Uw.set("swani",Promise.resolve(null))},
  setThorsten(data){Ow.set("thorsten",Promise.resolve(data))}}`);
const {T,Loader,decoder,Gallery,centre,merge,Game,Wallet,Avatar,model,world,prime,setThorsten}=
  load(rapier,win,globalThis,doc,win.location,storage,storage,async()=>({width:1,height:1,close(){}}),
    {beer(){return null}},Walachi);
const glb=async path=>{
  const data=asset(path);
  return new Loader().setMeshoptDecoder(decoder).parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
};
world(JSON.parse(asset('world/world.meta.json')));
const gallery=Gallery();
assert.equal(gallery.id,'kunzt66');
assert(Math.abs(centre-1.722)<.00001);
prime(...await Promise.all(['characters/josh.glb','props/anim/josh_mixamo.glb'].map(glb)));
for(const preset of ['','ps2/']){
  const avatar=new Avatar(),scene=new T.Scene(),boxes=[],sounds=[];
  const data=await glb(preset+'characters/thorsten.glb');
  setThorsten(data);
  await avatar.setCharacter('josh');
  scene.add(avatar.root);
  const player={prev:new T.Vector3(),pos:new T.Vector3(),facing:0,speed:0,state:'idle',grounded:true,feetY:.15};
  let prompt,toast;
  const game={avatar,scene,player,mode:'playing',inside:-1,physics:{addBox(...box){boxes.push(box)}},groundAt:()=>.15,
    snowDistance:()=>Infinity,drinkLock:0,ride:{car:-1},cars:{driving:-1},smokes:{},wallet:new Wallet(8),
    sound:{play(id){sounds.push(id)}},duel:{fighter:{busy:false},noteAction(x){assert.equal(x,'bite')}},
    ui:{setPrompt(key,values){prompt=values},toast(v){toast=v}}};
  const store=game.walachi=Walachi.install(T,game,gallery,centre,()=>model('thorsten'),merge);
  const {root}=store;
  assert.equal(boxes.length,1);
  assert(Math.hypot(root.position.x-414.6864,root.position.z+224.1342)<.001);
  const move=(u,v)=>{
    player.pos.copy(root.localToWorld(new T.Vector3(u,.90,v)));
    player.prev.copy(player.pos);
  };
  move(0,16.065);assert(!store.near()); // Kunzt
  move(0,-.5);assert(!store.near()); // behind counter
  move(-.65,.83);assert(store.near());
  game.cars.driving=0;assert(!store.near());game.cars.driving=-1;
  game.inside=0;store.update(1/60);assert(!store.near()&&!root.visible);game.inside=-1;
  player.skating=true;assert(!store.near());player.skating=false;
  store.update(1/60);await store.load();
  assert(store.seller&&root.visible);
  const tick=()=>{
    game.drinkLock=Math.max(0,game.drinkLock-1/60);
    store.update(1/60);avatar.update(player,1,1/60);scene.updateMatrixWorld(true);
  };
  for(let i=0;i<60;i++)tick();
  const buy=()=>Game.prototype.use.call(game);
  assert.equal(buy(),false);assert.equal(game.wallet.money,8);assert.match(toast,/Zu wenig Geld/);
  game.wallet.deposit(52);
  for(const [amount,balance] of [['10,90',49.1],['12,90',36.2],['9,90',26.3]]){
    Game.prototype.updatePrompt.call(game);
    assert.deepEqual([prompt[0],prompt[2]],['E / Y','Q / X']);assert(prompt[1].includes(amount));
    assert.equal(buy(),true);assert.equal(buy(),false);
    assert.equal(game.wallet.money,balance);
    const {prop,bag}=avatar.minaAction;
    for(let i=0;i<362;i++){
      tick();
      if(i===64)store.seller.root.traverse(m=>assert(m.matrixWorld.elements.every(Number.isFinite)));
      if(i===162)assert.equal(prop.parent,avatar.root);
    }
    assert(!avatar.minaAction&&!prop.parent&&!bag?.parent);
    assert.deepEqual(sounds.splice(0),['crunch','crunch']);
    store.next();
  }
  assert.equal(buy(),true);
  for(let i=0;i<145;i++)tick();
  const {prop}=avatar.minaAction;
  avatar.stopMina();
  assert(!prop.parent);
  console.log('Walachi OK',preset||'standard',root.position.toArray());
}

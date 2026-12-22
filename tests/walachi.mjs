import {checkLauncher} from "./launcher.mjs";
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
const doc=globalThis.document={createElement:element,createElementNS:element,querySelectorAll:()=>[],getElementById:element,
  querySelector:element,body:element(),addEventListener(){}};
const storage={getItem:()=>null,setItem(){}};
const win={innerWidth:1280,innerHeight:720,addEventListener(){},location:{search:'',href:'https://example.test/'}};
const load=Function('Yi','window','self','document','location','localStorage','sessionStorage','createImageBitmap',
  'Freako','Walachi',src+`;return {Gibs:YK,T:K7,Loader:$7,decoder:jT,building:o2.bld_676,project:mi,merge:Ve,
  Game:wu,Wallet:xY,Avatar:vn,model:o3,world:$G,
  prime(j,m){Ow.set("josh",Promise.resolve(j));C5=Promise.resolve({scene:m.scene,clips:m.animations});
    Uw.set("swani",Promise.resolve(null))},
  setThorsten(data){Ow.set("thorsten",Promise.resolve(data))}}`);
const {Gibs,T,Loader,decoder,building,project,merge,Game,Wallet,Avatar,model,world,prime,setThorsten}=
  load(rapier,win,globalThis,doc,win.location,storage,storage,async()=>({width:1,height:1,close(){}}),
    {beer(){return null}},Walachi);
const glb=async path=>{
  const data=asset(path);
  return new Loader().setMeshoptDecoder(decoder).parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
};
world(JSON.parse(asset('world/world.meta.json')));
assert.equal(building.address,'Türkenstraße 74');
assert(!src.includes('t===o2.bld_653&&_===0'));
assert(src.includes('Walachi.install(K7,this,o2.bld_676,mi,'));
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
  const store=game.walachi=Walachi.install(T,game,building,project,()=>model('thorsten'),merge,
    ()=>glb('walachi-hirsch.glb'),()=>glb('walachi-red-deer.glb'),()=>glb('npcs/mfb.glb'));
  const {root}=store;
  assert.equal(boxes.length,8);
  assert(Math.hypot(root.position.x-488.25485,root.position.z+332.212)<.001);
  assert(Math.hypot(boxes[0][0]-488.25485,boxes[0][2]+332.212)<.6);
  const move=(u,v)=>{
    player.pos.copy(root.localToWorld(new T.Vector3(u,.90,v)));
    player.prev.copy(player.pos);
  };
  player.pos.set(411.2618,1.05,-215.6422);assert(!store.near()); // former stand
  move(3.75,.65);assert(!store.near()); // house entrance
  move(0,-.5);assert(!store.near()); // behind counter
  move(-.65,.83);assert(store.near());
  game.cars.driving=0;assert(!store.near());game.cars.driving=-1;
  game.inside=0;store.update(1/60);assert(!store.near()&&!root.visible);game.inside=-1;
  player.skating=true;assert(!store.near());player.skating=false;
  store.update(1/60);await store.load();
  await store.park.load();
  const herd=store.park.herd;
  assert.equal(herd.length,5);
  const guest=await store.loadGuest();
  assert(guest.root.getObjectByName('MFB_Zopf'));
  guest.update(0);const low=guest.roll.position.y;
  guest.update(1.3);assert(guest.roll.position.y>low+.24);
  guest.update(3);assert(guest.roll.position.y<low+.04);
  assert.equal(root.getObjectsByProperty('name','MFB · Walachi').length,1);
  game.gibs=new Gibs({castRay:()=>-1});
  const impact=herd[0].getWorldPosition(new T.Vector3());
  assert(Game.prototype.rocketHits.call(game,impact,0));
  store.park.blast(impact,3.5,6);
  assert(game.gibs.count>=6&&!herd[0].visible);
  assert(!store.park.hit(impact));
  store.park.update(1,10);
  const pair=root.getObjectByName('Walachi · Riesenhirschhoden');
  assert(pair.visible&&pair.children.length===2);
  store.park.update(5.1,10);
  assert(herd.every(d=>d.visible)&&!pair.parent);
  const start=herd.map(d=>d.position.clone());
  for(let frame=0;frame<1800;frame++){
    store.park.update(1/24,10);
    for(const [i,deer] of herd.entries()){
      const {x,z}=deer.position;
      assert(x>-10.25&&x<1.65&&z>-17.7&&z<-1.12);
      assert(x<-4.14||z<-3.16);
      assert(deer.morphTargetInfluences.every(Number.isFinite));
      if(frame===72)assert(deer.position.distanceTo(start[i])>.4);
      for(let j=0;j<i;j++)assert(deer.position.distanceTo(herd[j].position)>1.95);
    }
  }
  const stag=await store.stag;
  assert(stag&&stag.parent===root);
  assert.equal(root.getObjectsByProperty('name','Walachi · Hirschkopf').length,1);
  const trophy=new T.Box3().setFromObject(stag);
  const height=trophy.max.y-trophy.min.y;
  assert(height>.82&&height<1.13);
  const shelf=root.getObjectByName('Böntertbräu München');
  assert(shelf&&shelf.children.length>=3);
  assert(shelf.children.every(m=>m.isInstancedMesh&&m.count===36));
  const labels=shelf.children.filter(m=>m.material.map);
  assert(labels.length>=2&&labels.every(m=>m.material.map===labels[0].material.map));
  // Both neck and body labels must be on the customer-facing side too.
  const matrix=new T.Matrix4(),point=new T.Vector3();
  for(let i=0;i<36;i++){
    const front=labels.filter(m=>{
      m.getMatrixAt(i,matrix);
      const pos=m.geometry.attributes.position;
      point.fromBufferAttribute(pos,Math.floor(pos.count/2));
      return point.applyMatrix4(matrix).z>matrix.elements[14]+.015;
    });
    assert.equal(front.length,2);
  }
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
  const weapon=(await glb('props/bazooka.glb')).scene;
  weapon.userData.rear=new T.Vector3(0,-.02,-.18);weapon.userData.front=new T.Vector3(0,-.02,-.01);
  avatar.setWeapon(weapon);checkLauncher(T,avatar,player,herd[0],doc);
  console.log('Walachi OK',preset||'standard',root.position.toArray());
}

import assert from 'node:assert/strict';
import * as Fox from '../assets/fox-kick.js';
import * as Bravo from '../assets/grande-eject.js';
const fixture=id=>({
  avatar:{current:id,gone:false,drinking:true},
  alcohol:{full:true}, mode:'playing', bars:{list:[{meta:{id:'fox'}}]},
  inside:0,doorT:-1,player:{pos:{z:1592}},
  duel:{fighter:{}},input:{holdA(){}},ui:{toast(){}}
});
for (const z of [1592,1609]){
 const g=fixture('rene');g.player.pos.z=z;
 assert.equal(Bravo.tick(g,1/60,true),false);
 assert.equal(g.grandeKick,null);
 g.grandeKick={ready:false};assert.equal(Bravo.tick(g,1/60,true),false);assert.equal(g.grandeKick,null);
 const other=fixture('josh');other.player.pos.z=z; assert.equal(Bravo.tick(other,1/60,true),true);assert.ok(other.grandeKick);
}
const g=fixture('rene');assert.equal(Fox.tick(g,1/60),false);assert.equal(g.foxKick,null);
g.foxKick={waiting:true};assert.equal(Fox.tick(g,1/60),false);assert.equal(g.foxKick,null);
const other=fixture('josh');assert.equal(Fox.tick(other,1/60),true);assert.ok(other.foxKick);
console.log('PASS René stays in Fox, Bravo Grande and Bravo Centro; other characters retain normal expulsion');

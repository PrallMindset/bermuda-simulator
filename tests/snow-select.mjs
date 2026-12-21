// Exercise the same self-contained picker the build injects. Only browser
// surfaces are substituted. No browser, textures or audio device required.
import assert from 'node:assert/strict';
import {SnowSelect} from '../assets/snow-select.js';
import {createSnowTour} from '../assets/snow-courses.js';

export function createSurface() {
  const listeners=new Map(),painted=[],images=[],tones=[];
  const win={
    innerWidth:1366,innerHeight:768,devicePixelRatio:1,
    matchMedia(q){return {matches:q.includes('coarse')?this.touch:this.reduced}},
    addEventListener(name,fn){assert(!listeners.has(name));listeners.set(name,fn)},
    removeEventListener(name,fn){assert.equal(listeners.get(name),fn);listeners.delete(name)}
  };
  class Path {
    arc(){} moveTo(){} lineTo(){} quadraticCurveTo(){} bezierCurveTo(){}
  }
  class Preview {
    constructor(){images.push(this)}
    load(){
      Object.assign(this,{complete:true,naturalWidth:800,naturalHeight:450});
      this.onload?.();
    }
  }
  const gradient=()=>({addColorStop(){}});
  const ctx=new Proxy({
    createLinearGradient:gradient,createRadialGradient:gradient,
    measureText:t=>({width:t.length*11}),
    fillText:t=>painted.push(t),
    drawImage:img=>painted.push(img.src||'backdrop')
  },{get:(obj,key)=>obj[key]??(()=>{})});
  let dialog;
  const element=tag=>({
    tag,style:{},children:[],
    appendChild(node){this.children.push(node)},
    remove(){dialog=null},
    setAttribute(name,val){this[name]=val},
    focus(){doc.activeElement=this},
    getContext(){return ctx}
  });
  const doc={body:{appendChild(node){dialog=node}},createElement:element};
  const computed=()=>({paddingTop:'0',paddingBottom:'0',paddingLeft:'0',paddingRight:'0'});
  const buttons=()=>dialog.children.filter(e=>e.tag==='button');
  const button=name=>buttons().find(e=>e['aria-label']===name);
  const click=name=>button(name).onclick({detail:1});
  return {win,doc,Path,Preview,computed,listeners,painted,images,tones,buttons,button,click,get dialog(){return dialog}};
}

if(import.meta.main){
  const {list}=createSnowTour({slope:.185},{},()=>({}));
  const surface=createSurface();
  const {doc,win,Path,Preview,computed,listeners,painted,images,tones,buttons,button,click}=surface;
  const factory=Function('document','window','Path2D','Image','getComputedStyle',
    'return ('+SnowSelect.toString()+')')(doc,win,Path,Preview,computed);
  const audio={ctx:{state:'running'},bus:{sfx:{}},tone(...args){tones.push(args)}};
  const menu=factory(audio),tick=(input={})=>menu.tick(input,1/60);
  assert.equal(menu.active,false);
  assert.equal(tick(),null);
  menu.open(list,0);
  assert(menu.active);
  assert.equal(tick({accept:true}),null,'opening press must not start a run');
  tick();
  assert.equal(tick({accept:true}),0,'course 0 is a valid result');
  assert.equal(tick({accept:true}),null,'only a new press can confirm');
  menu.close();
  assert.equal(menu.index,-1);
  assert.equal(tick({back:true}),null);

  menu.open(list,2,{up:true,back:true});
  for(let i=0;i<60;i++)assert.equal(tick({up:true,back:true}),null);
  assert.equal(menu.index,2,'a walking stick held at entry cannot change the remembered venue');
  tick({up:true,right:true});
  assert.equal(menu.index,3,'new directions work immediately');
  tick();
  tick({up:true});
  assert.equal(menu.index,2,'release unblocks a direction');
  menu.close();

  menu.open(list,5);
  tick({right:true});
  assert.equal(menu.index,0,'wrap to first');
  for(let i=0;i<20;i++)tick({right:true});
  assert.equal(menu.index,0,'ignore short holds');
  for(let i=0;i<4;i++)tick({right:true});
  assert.equal(menu.index,1,'held stick repeats');
  tick({left:true});
  assert.equal(menu.index,0);
  tick();
  tick({up:true});
  assert.equal(menu.index,5);
  tick({down:true});
  assert.equal(menu.index,0);
  assert.equal(tick({back:true}),-1);
  assert(tones.length>0);
  menu.close();
  assert.equal(listeners.size,0);

  win.reduced=true;
  win.touch=true;
  win.devicePixelRatio=3;
  list[3].best=119.999;
  list[3].record=100123;
  menu.open(list,3);
  assert.equal(button('Gipfelsturm')['aria-pressed'],'true');
  assert(painted.includes('2:00,00'));
  assert(painted.includes('100.123'));
  painted.length=0;
  tick();
  assert(!painted.length,'reduced motion is static');
  images.at(-3).load();
  tick();
  assert(painted.includes(list[3].preview),'late texture refresh');
  for(const [w,h] of [[320,568],[390,844],[768,1024],[844,390],[1024,768],[1600,900],[3840,2160]]){
    Object.assign(win,{innerWidth:w,innerHeight:h});
    listeners.get('resize')();
    tick();
    assert.equal(buttons().length,10);
    for(const b of buttons()){
      const [x,y,a,z]=['left','top','width','height'].map(k=>parseFloat(b.style[k]));
      assert(x>=-.1&&y>=-.1&&x+a<=w+.1&&y+z<=h+.1,'reachable '+b['aria-label']+' at '+w+'x'+h);
    }
  }
  click('Polarlicht');
  assert.equal(menu.index,2);
  click('Nächste Strecke');
  assert.equal(menu.index,3);
  click('Vorherige Strecke');
  assert.equal(menu.index,2);
  surface.dialog.onpointerdown({isPrimary:true,button:0,pointerId:3,clientX:550,clientY:100});
  surface.dialog.onpointerup({pointerId:3,clientX:180,clientY:102});
  click('Start');
  assert.equal(tick(),null,'a swipe ending on Start must not confirm');
  assert.equal(menu.index,3);
  surface.dialog.onpointerdown({isPrimary:true,button:0,pointerId:4,clientX:130,clientY:100});
  surface.dialog.onpointerup({pointerId:4,clientX:132,clientY:102});
  click('Start');
  assert.equal(tick(),3);
  menu.open(list,1);
  click('Zurück');
  assert.equal(tick(),-1);
  menu.close();
  menu.close();
  assert.equal(listeners.size,0);
  assert(images.every(i=>i.onload===null));
  assert(!surface.dialog);
  console.log('Snow Tour selection passed · 6 venues, input edges, swipe, resize, records and cleanup');
}

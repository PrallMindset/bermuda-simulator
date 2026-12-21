// Run the real mixer and song state machine with a WebAudio clock stub.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const code=readFileSync(new URL('../assets/bermuda-game.js',import.meta.url),'utf8');
const mixer=code.slice(code.indexOf('class RK{'),code.indexOf('rainGain=null;waterGain=null;waterLast=0;'));
const path=code.match(/tourAir:"([^"]+)"/)[1];
const mp3=readFileSync(new URL('../'+path,import.meta.url));
assert(mp3.length>500000&&mp3.length<1800000);
const route=Function('K','SnowTour','return '+code.match(/tourSong:([^,]+),playing:xt/)[1]);
const noop=()=>{};
const bus={gain:{setTargetAtTime:noop}},requests=[],sources=[];
const context={currentTime:0,
  createGain:()=>({gain:{setTargetAtTime:noop},connect(dest){assert.equal(dest,bus)}}),
  createBufferSource:()=>({connect(dest){return dest},start(when,offset){sources.push([this.buffer.id,offset,this.loop])},stop(){this.stopped=true}})
};
const Engine=Function('Ds','boardSoundContact','return '+mixer+'}')({barSongs:{fox:{id:'foxBar',volume:.22}}},noop);
const sound=Object.assign(new Engine(),{
  ctx:context,master:{},amb:bus,bus:{music:bus},downhill:{update:noop},updateRide:noop,
  updateRain:noop,updateWater:noop,updateEngine:noop,updateDrone:noop,updateMusic:noop,
  buffer(id){requests.push(id);return Promise.resolve({id,duration:80})}
});
const check=async (playing=true,walkmanOn=false,alpine=true,current={},bar=false)=>{
  const snow={alpine};
  const tourSong=route.call({walkmanOn},snow,{current});
  sound.update({playing,tourSong,snow:bar?null:snow,inBar:bar,barId:bar?'fox':'',glitch:0},1/60);
  await Promise.resolve();
  return sound.songId;
};
sound.setLevel('music',0);
assert.equal(await check(),null);
sound.setLevel('music',.8);
assert.equal(await check(false),null);
assert.equal(await check(true,true),null);
assert.equal(await check(true,false,false),null);
assert.equal(await check(true,false,true,null),null);
assert.equal(requests.length,0);
assert.equal(await check(),'tourAir');
assert.equal(await check(),'tourAir');
context.currentTime=12;
assert.equal(await check(true,true),null);
context.currentTime=21;
assert.equal(await check(),'tourAir');
assert.equal(await check(false),null);
assert.equal(await check(true,false,false,null,true),'foxBar');
assert.deepEqual(sources,[['tourAir',0,true],['tourAir',12,true],['foxBar',0,true]]);
console.log('Tour music routing, mute, pause, Walkman and position resume passed');

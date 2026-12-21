// Adapt only the 3D framebuffer. Input sampling, physics and DOM coordinates
// stay on the original clock and in CSS pixels.
function phoneFrame(dt){
 if(this.manual||this.mode!=="playing"||document.hidden||dt<=0){
   this.frameSeconds=this.samples=this.fastWindows=0;
   return;
 }
 this.frameSeconds+=dt;
 this.samples++;
 if(this.frameSeconds<1.2)return;
 const ms=1000*this.frameSeconds/this.samples;
 this.samples=this.frameSeconds=0;
 this.fastWindows=ms<21?this.fastWindows+1:0;
 const next=ms>36?Math.max(0,this.quality-1):this.fastWindows>=4?Math.min(2,this.quality+1):this.quality;
 if(next!==this.quality){
   this.quality=next;
   this.fastWindows=0;
   const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
   if(w&&h&&this.renderer.getPixelRatio()!==this.pixelRatio(h))
     this.renderer.setDrawingBufferSize(w,h,this.pixelRatio(h));
 }
}
// Only wrap room roots. Explicit world position lookups remain available
// off screen for navigation, guest movement and multiplayer.
function skipHiddenRooms(rooms){
 for(const room of rooms.children){
   const update=room.updateMatrixWorld;
   room.updateMatrixWorld=function(force){
     if(this.visible)update.call(this,force);
   };
 }
}
export function mobilePerformance(source){
 function patch(a,b){
   if(source.split(a).length!==2)throw Error('Mobile hook changed: '+a);
   source=source.replace(a,()=>b);
 }
 patch('class wu{',skipHiddenRooms.toString()+'\nclass wu{\nquality=2;frameSeconds=0;samples=0;fastWindows=0;\n'+phoneFrame.toString().slice(9)+'\n');
 patch('this.last=t;const s=this.snow?.active?1:this.timeScale()', 'this.last=t;if(this.mobile)this.phoneFrame(e);const s=this.snow?.active?1:this.timeScale()');
 patch('return hu?Math.min(e,ur.maxPixelRatio):e','return hu?Math.min(e,Math.max(t<300?1:0,[.8,1,ur.maxPixelRatio][this.quality]??ur.maxPixelRatio),Math.sqrt(600000/(Math.max(1,this.canvas.clientWidth||window.innerWidth)*Math.max(1,t)))):e');
 patch('canvas:t,antialias:!0,powerPreference:"high-performance"','canvas:t,antialias:!hu,powerPreference:"high-performance"');
 patch('maxPixelRatio:1.25,shadowMapSize:1024','maxPixelRatio:1.15,shadowMapSize:768');
 patch('this.mobile&&this.buildZones()', 'this.mobile&&(skipHiddenRooms(this.bars.rooms),this.buildZones())');
 patch('this.scene.traverse(o=>{const r=o;if(!r.isMesh)return;let l=r.userData.mobileShadow','this.scene.traverseVisible(o=>{const r=o;if(!r.isMesh)return;let l=r.userData.mobileShadow');
 patch('mobileShadows(t){if(this.shadowT-=t,',`mobileShadows(t){
   const shadow=this.sun.light.shadow;
   shadow.autoUpdate=false;
   this.sunTimer=(this.sunTimer||0)-t;
   if(this.sunTimer<=0||this.shadowRoom!==this.inside||!shadow.map){
     shadow.needsUpdate=true;
     this.sunTimer=1/(this.quality===0?12:20);
     if(this.shadowRoom!==this.inside)this.shadowT=0;
     this.shadowRoom=this.inside;
   }
   if(this.shadowT-=t,`);
 patch('this.minimap.draw(this.player.pos.x','(!this.mobile||this.minimap.expanded||this.mapNext==null||this.clock>=this.mapNext||this.mapNext-this.clock>.1)&&(this.mapNext=this.clock+.06,this.minimap.draw(this.player.pos.x');
 patch('this.tags,V,this.pickups,this.bars),this.updateHud()', 'this.tags,V,this.pickups,this.bars)),this.updateHud()');
 patch('this.touch?.update(this.mode==="playing"||this.mode==="paused")','this.touch?.update(!this.bowling&&(this.mode==="playing"||this.mode==="paused"))');
 patch('class _m{root;shown=!1;',`class _m{root;shown=!1;releases=[];portrait=null;
 clearTouches(){
   for(const release of this.releases)release();
   yo.reset();
   yo.board?.reset?.();
 }
 `);
 patch('t.id="touchpad",t.hidden=!0',`window.addEventListener("blur",()=>this.clearTouches());
 document.addEventListener("visibilitychange",()=>{if(document.hidden)this.clearTouches()});
 t.id="touchpad",t.hidden=!0`);
 patch("button.addEventListener('pointerdown',press);",`this.releases.push(()=>{if(pointer!==-1)release({pointerId:pointer,type:"pointercancel",preventDefault(){}})});
 button.addEventListener('pointerdown',press);`);
 patch('const l=t.getBoundingClientRect(),h=l.width*.36;', 'const l=t.getBoundingClientRect(),h=l.width*.36;if(!h)return;');
 patch('t.addEventListener("lostpointercapture",o)}update(t){const e=window.innerHeight>window.innerWidth;return document.body.classList.toggle("touch-portrait",t&&e)',`t.addEventListener("lostpointercapture",o);
 this.releases.push(()=>{if(i!==-1)o({pointerId:i,type:"pointercancel"})})
 }update(t){const e=window.innerHeight>window.innerWidth;
 if(t===this.shown&&this.portrait===e)return false;
 if(this.shown)this.clearTouches();
 this.portrait=e;
 return document.body.classList.toggle("touch-portrait",t&&e)`);
 return source;
}

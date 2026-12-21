// Two separate playlists, each cut on a common pose. Only the stage slots
// use these performances. Club visitors still have their normal walk and
// floor dance, and no separate animation download is needed on the street.
class StagePerformance {
  static async load() {
    try {
      return (await import("./upstairs-motion.js?v=11")).default;
    } catch (error) {
      console.warn('Using built-in club dance', error);
      return null;
    }
  }
  static forAvatar(avatar, tracks, heading=0, startFrame=0) {
    const pair = tracks?.[avatar.current];
    if (!pair) return null;
    const bones=Runway.names.map(name=>avatar.model.getObjectByName(name));
    if (bones.some(b=>!b)) return null;
    const show=new StagePerformance(avatar,bones,pair,heading);
    show.frame=startFrame;
    return show;
  }
  static playlists=new WeakMap();
  constructor(avatar,bones,pair,heading) {
    this.bones=bones;
    this.previous=bones.map(b=>b.quaternion.clone());
    this.heightScale=avatar.root.getWorldScale(new S()).y/bones[0].parent.getWorldScale(new S()).y;
    this.yaw=heading+(avatar.current==="dancer2"?1.18:0);
    this.cos=Math.cos(this.yaw);
    this.sin=Math.sin(this.yaw);
    this.queue=StagePerformance.playlists.get(pair)??Object.entries(pair).map(([name,samples])=>{
      const data=Runway.decode(samples);
      return {name,data,last:data.length/this.width-1};
    });
    StagePerformance.playlists.set(pair,this.queue);
  }
  width=3+4*Runway.names.length;
  slot=0;
  frame=0;
  saved=false;
  position=new S();
  next=new ct();
  get name(){return this.queue[this.slot].name}
  restore() {
    if(!this.saved) return;
    this.bones[0].position.copy(this.position);
    for(let i=0;i<this.bones.length;i++) this.bones[i].quaternion.copy(this.previous[i]);
    this.saved=false;
  }
  step(person,dt) {
    const pole=person.pole,src=person.src;
    this.frame+=dt*30;
    while(this.frame>=this.queue[this.slot].last){
      this.frame-=this.queue[this.slot].last;
      this.slot=(this.slot+1)%this.queue.length;
    }
    const {name,data}=this.queue[this.slot];
    const a=Math.floor(this.frame)*this.width,b=a+this.width;
    const frac=this.frame-Math.floor(this.frame);
    const x=(data[a]+(data[b]-data[a])*frac)/10000;
    const z=(data[a+2]+(data[b+2]-data[a+2])*frac)/10000;
    // Keep targeting and tipping at the moving performer, not at the pole.
    src.pos.x=pole.x+x*this.cos+z*this.sin;
    src.pos.z=pole.z+z*this.cos-x*this.sin;
    src.pos.y=pole.y+.005+qt.height/2;
    src.facing=this.yaw;
    src.state='idle';
    src.speed=0;
    pole.spin=name==='No-FeetSPin'&&this.frame>=61&&this.frame<=482?1:0;
  }
  apply(avatar) {
    const {data}=this.queue[this.slot];
    const a=Math.floor(this.frame)*this.width,b=a+this.width,t=this.frame-Math.floor(this.frame);
    const hip=this.bones[0];
    this.position.copy(hip.position);
    this.saved=true;
    // The borrowed idle track also keys the armature. Cancel its small
    // horizontal offset so that the pole and the contact path stay aligned.
    const armature=hip.parent;
    hip.position.set(-armature.position.x/armature.scale.x,
      (data[a+1]+(data[b+1]-data[a+1])*t)*this.heightScale/10000,
      -armature.position.z/armature.scale.z);
    // Root yaw stays fixed. The recorded turn is already in the hip and
    // shoulder tracks. Slerp preserves the grip between 30 Hz samples.
    avatar.root.rotation.y=this.yaw;
    for(let i=0,j=3;i<this.bones.length;i++,j+=4){
      const q=this.bones[i].quaternion;
      this.previous[i].copy(q);
      q.fromArray(data,a+j).normalize();
      this.next.fromArray(data,b+j).normalize();
      q.slerp(this.next,t);
    }
  }
}

export function improveUpstairs(source) {
  function replace(anchor, replacement) {
    const at=source.indexOf(anchor);
    if(at<0 || at!==source.lastIndexOf(anchor)) throw Error('Stage anchor changed: '+anchor);
    source=source.replace(anchor,()=>replacement);
  }
  replace('stageRadius:1.2,roomHeight:3.3','stageRadius:1.77,roomHeight:3.3');
  replace('const K4=new S;class X4{',StagePerformance.toString()+'\nconst K4=new S;class X4{');
  replace('let e=this.cast.models.filter(i=>Nu(i));','const program=this.poles.length?StagePerformance.load():null;let e=this.cast.models.filter(i=>Nu(i));');
  replace('const d=this.poles[i];c.pole={...d,a:this.random()', 'const d=this.poles[i];c.stage=StagePerformance.forAvatar(r,await program,d.clubYaw,d.startFrame);c.pole={...d,a:this.random()');
  replace('n.club?.restore(),n.knock.active||qn(n.avatar.root)', 'n.stage?.restore(),n.club?.restore(),n.knock.active||qn(n.avatar.root)');
  replace('stepPole(t,e){const s=t.pole,i=t.src;', 'stepPole(t,e){if(t.stage)return t.stage.step(t,e);const s=t.pole,i=t.src;');
  replace('afterPole(t,e){const s=t.pole,i=t.src.pos.y', 'afterPole(t,e){if(t.stage)return t.stage.apply(t.avatar);const s=t.pole,i=t.src.pos.y');
  // Reserve the rig that matches the recorded choreography at each new
  // pole, keeping the general walker roster and other venues unchanged.
  replace('const n=e[i%e.length],o=i<this.poles.length?', 'const role=this.poles[i]?.model,n=role&&e.includes(role)?role:e[i%e.length],o=i<this.poles.length?');
  return source;
}

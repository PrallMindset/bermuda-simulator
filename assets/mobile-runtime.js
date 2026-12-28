// Mobile-only presentation work. Never skip input, simulation ticks, collision,
// inventory changes, animation clocks or weather/lighting transitions.
export function createMobileRuntime(g) {
  const stats={idleEffects:0,mapReuses:0,weatherBytesSaved:0,hiddenPoses:0}
  const undo=[]
  function patch(target,name,wrap){
    if(typeof target?.[name]!=='function')return
    const before=target[name], own=Object.hasOwn(target,name)
    const changed=target[name]=wrap(before)
    undo.push(()=>{
      if(target[name]!==changed)return
      if(own)target[name]=before
      else delete target[name]
    })
  }
  const runtime={stats,dispose(){while(undo.length)undo.pop()()}}
  if(!g.mobile)return runtime

  // More than 600 pooled droplets, puffs, rings and rockets normally sit
  // hidden, but Object3D still composes every matrix under a hidden node.
  // Limit this to the two visual pools. A reactivated effect always receives
  // a complete world update before the renderer reads its transform.
  for(const group of [g.rockets?.group,g.gibs?.group]){
    if(!group?.isGroup || !group.updateWorldMatrix)continue
    patch(group,'updateMatrixWorld',()=>function(){
      this.updateWorldMatrix(false,false)
      this.matrixWorldNeedsUpdate=false
      const children=this.children
      let inactive=0
      for(let i=0;i<children.length;i++){
        const child=children[i]
        if(child.visible)child.updateMatrixWorld(true)
        else inactive++
      }
      stats.idleEffects+=inactive
    })
  }

  // Preserve the sip timer, skeletal mixer, ragdoll and kick sequences.
  // The bottle IK is purely visual and is solved again before the first
  // street draw. Windowed rooms (Mina) keep their normal street view.
  for(const mayor of g.bars?.mayors??[]){
    patch(mayor,'place',place=>function(blend){
      if(g.inside>=0 && !g.world?.group.visible && !g.foxKick && !g.cabTrip && !g.grandeKick){
        stats.hiddenPoses++
        return
      }
      return place.call(this,blend)
    })
  }

  // The idle pool HUD used to write the same hidden attributes before
  // the canvas layout check on every frame, even outside the building.
  let poolHidden=false
  patch(g.ui,'showPoolHud',show=>function(state){
    if(!state && poolHidden)return
    poolHidden=!state
    return show.call(this,state)
  })

  // Upload exactly the portion simulated by the weather system. If a
  // draw was skipped, the next simulation refreshes its entire live prefix.
  const pools=[g.weatherFx?.rain,g.weatherFx?.snow].filter(Boolean)
  if(pools.length)patch(g.weatherFx,'update',update=>function(now,eye,outside,dt,street){
    update.call(this,now,eye,outside,dt,street)
    for(const obj of pools){
      if(!obj.visible)continue
      const geom=obj.geometry, attr=geom.attributes.position
      const count=geom.drawRange.count*attr.itemSize
      attr.clearUpdateRanges()
      if(count>0 && count<attr.array.length){
        attr.addUpdateRange(0,count)
        stats.weatherBytesSaved+=(attr.array.length-count)*attr.array.BYTES_PER_ELEMENT
      }
    }
  })

  const map=g.minimap
  if(!map)return runtime
  let size=0,valid=false,px,pz,heading,badge,park,snow,source,iconCount
  if(globalThis.ResizeObserver && map.el){
    // Use the rendered CSS size instead of the 200px desktop placeholder
    // measured before the phone controls appear. Never blank a hidden map.
    const observer=new ResizeObserver(([entry])=>{
      const w=entry.contentRect.width
      if(w>0)size=Math.round(w*Math.min(devicePixelRatio||1,2))
    })
    observer.observe(map.el)
    undo.push(()=>observer.disconnect())
  }
  patch(map,'toggleOverview',toggle=>function(){
    const open=this.overview
    const value=toggle.call(this)
    valid=false
    // Opening the map initializes both dimensions from CSS every time.
    if(open && !this.overview && this.big)this.big.width=this.big.height=1
    return value
  })
  patch(map,'setBarIcon',set=>function(id,image){
    valid=false
    return set.call(this,id,image)
  })
  patch(map,'draw',draw=>function(x,z,yaw,tags,peers,pickups,bars){
    if(size>0 && size!==this.size){
      this.el.width=this.el.height=this.size=size
      valid=false
    }
    const quiet=!this.overview && !this.taxi && !this.storyGoal && !this.remoteTaxis.size &&
      !peers.length && !tags?.total && !pickups?.beerCount && !pickups?.lineCount
    if(quiet && valid && px===x && pz===z && heading===yaw && badge===this.skateBadge &&
       park===(this.park??this.skate) && snow===this.snow && source===this.map &&
       iconCount===this.icons.size){
      stats.mapReuses++
      return
    }
    valid=quiet
    px=x;pz=z;heading=yaw
    badge=this.skateBadge;park=this.park??this.skate;snow=this.snow
    source=this.map;iconCount=this.icons.size
    return draw.call(this,x,z,yaw,tags,peers,pickups,bars)
  })
  return runtime
}

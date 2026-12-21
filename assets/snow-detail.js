// The chase camera also draws a distant mountain panorama. Only the terrain
// under fully opaque fog needs a cheaper silhouette. Retain the high resolution
// boundary at each end of the chunk so opposite levels of detail never crack.
function snowTerrain(scene, geometry, material, rows, indices) {
  const mesh=new U(geometry,material);
  scene.add(mesh);
  const close=indices.length;
  let row=0;
  while(row<rows.length-1) {
    const next=Math.min(row+4,rows.length-1);
    const a=65*row,b=65*next;
    for(let col=0;col<64;col+=4) {
      // Preserve every vertex on a shared edge (including ramp lips).
      if(row===0){
        for(let i=0;i<4;i++)indices.push(a+col+i,a+col+i+1,b+col+4);
      }else indices.push(a+col,a+col+4,b+col+4);
      if(next===rows.length-1) {
        for(let i=0;i<4;i++)indices.push(a+col,b+col+i+1,b+col+i);
      }else indices.push(a+col,b+col+4,b+col);
    }
    row=next;
  }
  geometry.setIndex(indices);
  geometry.setDrawRange(0,close);
  geometry.computeBoundingSphere();
  const far=indices.length-close, sphere=geometry.boundingSphere, center=sphere.center;
  // Course meshes are baked directly in world coordinates. Read the actual
  // view matrix, so replay angles and portrait framing have identical detail.
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    const m=camera.matrixWorldInverse.elements;
    const depth=-(m[2]*center.x+m[6]*center.y+m[10]*center.z+m[14]);
    if(scene.fog && depth>sphere.radius+scene.fog.far+4) geometry.setDrawRange(close,far);
    else geometry.setDrawRange(0,close);
  };
}

// A padded sphere bounds the entire board, extended hands and trailing snow.
// Keep every rider's simulation and network clock ticking even when off screen.
function snowInFrame(rider,camera) {
  const m=camera.matrixWorldInverse.elements;
  const x=Jo(rider.s)+rider.x,y=rider.h-Pt.slope*rider.s+.87,z=-rider.s;
  const depth=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
  if(depth< -4) return false;
  const w=Math.abs(m[0]*x+m[4]*y+m[8]*z+m[12]);
  const h=Math.abs(m[1]*x+m[5]*y+m[9]*z+m[13]);
  const tan=Math.tan(camera.fov*Math.PI/360);
  return w<=(depth+4)*tan*camera.aspect+4 && h<=(depth+4)*tan+4;
}

export function improveSnowDetail(source){
  const chase='snowChase(this,r,h,d,f,t.domElement.clientWidth/Math.max(1,t.domElement.clientHeight),s);';
  const edits=[
    ['function OH(a,t){',snowTerrain.toString()+snowInFrame.toString()+'function OH(a,t){'],
    ['d.setIndex(l),a.add(new U(d,s))}}function UH(a){','snowTerrain(a,d,s,c,l)}}function UH(a){'],
    [chase,''],
    ['if(this.rider.draw(e,r,s,i),o.capture(r,i),', 'this.rider.draw(e,r,s,i);o.capture(r,i);'+chase+'l.updateMatrixWorld();if('],
    ['draw(t,e,s,i){const n=this.loaded&&t.s>e.s-', 'draw(t,e,s,i,camera){const n=this.loaded&&snowInFrame(t,camera)&&t.s>e.s-'],
    ['this.guests[T].draw(this.peers[T].pose,r,s,1)', 'this.guests[T].draw(this.peers[T].pose,r,s,1,l)'],
    ['this.pack[T].draw(u.rivals[T],r,s,i)','this.pack[T].draw(u.rivals[T],r,s,i,l)']
  ];
  for (const [before,after] of edits){
    if(source.indexOf(before)<0||source.indexOf(before)!==source.lastIndexOf(before))
      throw Error('Snow detail hook changed '+before);
    source=source.replace(before,()=>after);
  }
  return source;
}

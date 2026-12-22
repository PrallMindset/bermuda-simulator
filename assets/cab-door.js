// The Blender taxi is batched by material. Cut the side skin, interior and
// trim once per side, keeping the original mesh shared by other cars intact.
const rigs=new WeakMap();
const pivot=.865,front=-.19,rear=-1.263,sill=.377,arch=-.98;
const slope=.56,corner=sill+(arch-rear)/slope;

// Clip a polygon to one half-space. Keep both pieces, including interpolated
// normals, so the two sides of the shut line coincide without a mask.
function split(poly,distance,out){
  const keep=[];
  let a=poly[poly.length-1],da=distance(a);
  for(const b of poly){
    const db=distance(b);
    if((da<0)!==(db<0)){
      const t=da/(da-db),edge=a.map((v,i)=>v+(b[i]-v)*t);
      keep.push(edge);out.push(edge);
    }
    (db<0?out:keep).push(b);
    a=b;da=db;
  }
  return keep;
}
function triangles(dest,poly){
  for(let i=2;i<poly.length;i++)dest.push(poly[0],poly[i-1],poly[i]);
}
function geometry(T,verts){
  const geo=new T.BufferGeometry(),pos=[],norm=[];
  for(const v of verts){
    pos.push(v[0],v[1],v[2]);
    if(v.length===6)norm.push(v[3],v[4],v[5]);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(norm.length)geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  else geo.computeVertexNormals();
  return geo;
}
function cut(T,mesh,side,glass,trim,placeholder,geo=mesh.geometry){
  const {position:p,normal:n}=geo.attributes,idx=geo.index;
  const fixed=[],moving=[];
  const pane=glass&&!placeholder;
  const lid=[v=>.69-v[0],v=>.69+v[0],v=>v[2]+1.225,v=>.845-v[2]];
  const planes=[
    v=>side*v[0]-.69,
    v=>front-v[2],
    v=>v[2]-rear,
    v=>v[1]-sill,
    v=>v[2]-arch+slope*(v[1]-sill)
  ];
  if(trim)planes.push(v=>.945-v[1]);
  // The GLB is already in taxi space. Only the fallback's belt line has a
  // local translation. Keep vertices in source space for the geometry swap.
  const dx=mesh.position.x,dy=mesh.position.y,dz=mesh.position.z;
  const vertices=[];
  for(let i=0;i<p.count;i++)vertices.push([p.getX(i)+dx,p.getY(i)+dy,p.getZ(i)+dz,n.getX(i),n.getY(i),n.getZ(i)]);
  const at=i=>vertices[idx?idx.getX(i):i];
  for(let i=0;i<(idx?idx.count:p.count);i+=3){
    let poly=[at(i),at(i+1),at(i+2)];
    // The slanted rear glass is already a separate quad in the glass mesh.
    if(pane){
      const onSide=poly.every(v=>v[0]*side>.63&&v[2]<-.215&&v[2]>-1.315);
      triangles(onSide?moving:fixed,poly);continue;
    }
    // The primitive fallback body has a solid lid at belt height. Remove
    // the part inside the cabin so it does not bisect the seated rider.
    if(!side&&!poly.every(v=>v[1]>.925)){
      triangles(fixed,poly);continue;
    }
    for(const plane of side?planes:lid){
      const outside=[];
      poly=split(poly,plane,outside);triangles(fixed,outside);
      if(poly.length<3)break;
    }
    triangles(moving,poly);
  }
  if(!moving.length)return;
  const shell=geometry(T,fixed);
  if(dx||dy||dz)shell.translate(-dx,-dy,-dz);
  if(!side)return shell;
  return {mesh,original:geo,shell,leaf:geometry(T,moving)};
}

// Cap the skin and sill. The real leather door card, pull, handle, chrome
// and body moulding are already present in the triangles attached above.
function details(T,side,leaf,jamb,paint,rubber,placeholder){
  const profile=[[front,sill,.865],[arch,sill,.865],[rear,corner,.865],[rear,.906,.859],[front,.914,.865]];
  const skin=[],edge=[];
  for(let i=0;i<profile.length;i++){
    const [z,y,x]=profile[i],[zz,yy,xx]=profile[(i+1)%profile.length];
    const a=[side*x,y,z],b=[side*xx,yy,zz],c=[side*.76,yy,zz],d=[side*.76,y,z];
    triangles(skin,[a,b,c,d]);
    if(i!==3)triangles(edge,[d,c,b,a]);
  }
  // Inner lining step and a recessed black weather seal.
  if(placeholder)triangles(skin,profile.map(([z,y])=>[side*.76,y,z]));
  else triangles(skin,[[side*.76,.855,front],[side*.76,.883,rear],[side*.76,.906,rear],[side*.76,.914,front]]);
  function add(where,geo,mat,name){
    const m=new T.Mesh(geo,mat);m.name=name;m.castShadow=m.receiveShadow=true;where.add(m);return m;
  }
  if(placeholder){
    // Unlike the imported taxi, these basic materials are single-sided.
    for(const faces of [skin,edge])faces.push(...faces.slice().reverse());
  }
  add(leaf,geometry(T,skin),paint,'Door edge');
  add(jamb,geometry(T,edge),rubber,'Door jamb');
  const box=new T.BoxGeometry();
  function rail(where,a,b,size,mat){
    const p=new T.Vector3(a[0]*side,a[1],a[2]),q=new T.Vector3(b[0]*side,b[1],b[2]);
    const m=add(where,box,mat,'Seal');
    m.position.lerpVectors(p,q,.5);
    m.scale.set(size,size,p.distanceTo(q)+.004);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),q.sub(p).normalize());
  }
  const window=placeholder?[[.79,.9,-.215],[.79,1.392,-.215],[.79,1.392,-.91],[.79,.9,-1.29]]
    :[[.793,.929,-.222],[.667,1.378,-.245],[.649,1.376,-.961],[.787,.936,-1.305]];
  for(let i=0;i<4;i++)rail(leaf,window[i],window[(i+1)%4],.023,rubber);
  rail(jamb,[.814,.384,arch],[.814,.384,front],.022,paint);
  if(placeholder)rail(leaf,[.903,.803,-.99],[.903,.803,-.86],.026,rubber);
}
function prepare(T,taxi,side,rig){
  const hinge=new T.Group(),leaf=new T.Group(),jamb=new T.Group(),cuts=[];
  hinge.name='Rear taxi door';hinge.position.set(side*pivot,0,front);
  leaf.position.copy(hinge.position).multiplyScalar(-1);hinge.add(leaf);
  hinge.visible=jamb.visible=false;taxi.group.add(hinge,jamb);
  const placeholder=!taxi.car;
  let paint,rubber;
  function collect(mesh){
    if(!mesh.isMesh)return;
    const name=mesh.name,mat=mesh.material,glass=mat.transparent;
    const trim=name.startsWith('Dach_und_Säulen')&&(mat.name==='Fugen und Grill'||mat.name==='Chrom');
    if(placeholder){
      if(mesh===taxi.body[0])paint=mat;
      else if(mesh!==taxi.body[1]){
        if(mesh.position.y!==.74||side*mesh.position.x<=.88)return;
        rubber=mat;
      }
    }else if(name.startsWith('Karosserie')){
      if(mat.name==='Elfenbein')paint=mat;
      if(mat.name==='Fugen und Grill')rubber=mat;
      if(mat.name==='Fußraum'||mat.name==='Dunkler Stahl')return;
    }else if(name.includes('Verkleidung')){
      if(mat.name==='Himmel'||mat.name==='Fugen und Grill')return;
    }else if(!trim&&name!=='Verglasung')return;
    const part=cut(T,mesh,side,glass,trim,placeholder,mesh===rig.body?rig.cabin:mesh.geometry);
    if(!part)return;
    const moving=new T.Mesh(part.leaf,glass?rig.tint:mat);
    moving.name=glass?'Rear door glass':name;
    moving.castShadow=!glass;moving.receiveShadow=true;
    leaf.add(moving);cuts.push(part);
  }
  if(placeholder)taxi.body.forEach(collect);else taxi.car.traverse(collect);
  if(paint&&rubber)details(T,side,leaf,jamb,paint,rubber,placeholder);
  rig.sides.set(side,{hinge,jamb,cuts});
  return rig.sides.get(side);
}
function close(part){
  for(const {mesh,original} of part.cuts)mesh.geometry=original;
  part.hinge.visible=part.jamb.visible=false;part.hinge.rotation.y=0;
}
function retire(rig){
  if(rig.open)close(rig.open);
  if(rig.window){rig.window.material=rig.original;rig.tint.dispose()}
  if(rig.cabin){rig.body.geometry=rig.closed;rig.cabin.dispose()}
  const geometries=new Set();
  for(const {hinge,jamb,cuts} of rig.sides.values()){
    for(const {shell} of cuts)geometries.add(shell);
    for(const node of [hinge,jamb]){
      node.removeFromParent();
      node.traverse(m=>{if(m.isMesh)geometries.add(m.geometry)});
    }
  }
  for(const geo of geometries)geo.dispose();
}
export function setDoor(T,taxi,side,angle,active=true){
  let rig=rigs.get(taxi);
  if(!rig||rig.car!==taxi.car){
    if(rig)retire(rig);
    rig={car:taxi.car,sides:new Map()};rigs.set(taxi,rig);
    if(!taxi.car){
      rig.body=taxi.body[0];rig.closed=rig.body.geometry;
      rig.cabin=cut(T,rig.body,0,false,false,true);
    }
    // Keep the passenger readable through the tint. The shared GLB material
    // and all unoccupied taxis retain their original glazing.
    const window=taxi.car?taxi.car.getObjectByName('Verglasung'):taxi.body[1];
    if(window?.material){
      rig.window=window;rig.original=window.material;
      rig.tint=window.material.clone();rig.tint.opacity=.19;rig.tint.depthWrite=false;
    }
  }
  if(rig.window)rig.window.material=active?rig.tint:rig.original;
  const open=active&&angle>0;
  if(rig.open&&(!open||rig.side!==side)){close(rig.open);rig.open=null}
  if(!rig.open&&rig.cabin)rig.body.geometry=active?rig.cabin:rig.closed;
  const part=rig.sides.get(side)??prepare(T,taxi,side,rig);
  if(open&&!rig.open){
    for(const {mesh,shell} of part.cuts)mesh.geometry=shell;
    part.hinge.visible=part.jamb.visible=true;
    rig.open=part;rig.side=side;
  }
  part.hinge.rotation.y=open?-side*angle:0;
  return part.hinge;
}

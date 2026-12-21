// The projecting street sign has two reading directions. Draw the lettering
// in local metres so it stays sharp and does not depend on installed fonts.
function makeAtmSign(T, mount) {
  const outline = points => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const a = outline([
    [-.462,-.17],[-.355,.17],[-.251,.17],[-.144,-.17],
    [-.229,-.17],[-.248,-.103],[-.358,-.103],[-.377,-.17]
  ]);
  a.holes.push(outline([[-.34,-.037],[-.266,-.037],[-.303,.094]]));
  const t = outline([
    [-.16,.17],[.099,.17],[.099,.096],[.01,.096],
    [.01,-.17],[-.071,-.17],[-.071,.096],[-.16,.096]
  ]);
  const m = outline([
    [.128,-.17],[.128,.17],[.223,.17],[.292,-.019],[.36,.17],
    [.455,.17],[.455,-.17],[.38,-.17],[.38,.043],
    [.32,-.127],[.264,-.127],[.203,.043],[.203,-.17]
  ]);
  const face = new T.ShapeGeometry([a,t,m]);
  const letters = new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
  const casing = new T.BoxGeometry(1.05,1.05,.20);
  const normals = casing.getAttribute('normal');
  const colors = new Float32Array(normals.count*3);
  const tint = new T.Color();
  for(let i=0;i<normals.count;i++){
    const color = Math.abs(normals.getZ(i))>.5 ? 0xe31821 :
      normals.getY(i)<-.5 ? 0x780b13 : 0xaa1119;
    tint.setHex(color).toArray(colors,i*3);
  }
  casing.setAttribute('color',new T.BufferAttribute(colors,3));
  const sign = new T.Mesh(casing,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
  sign.name = 'ATM';
  sign.position.set(.82,4.04,.46);
  sign.applyMatrix4(mount);
  for (const side of [-1,1]) {
    const text = new T.Mesh(face,letters);
    text.position.z = side*.11;
    text.rotation.y = side<0 ? Math.PI : 0;
    sign.add(text);
  }
  return sign;
}

export function improveAtmSign(source) {
  function replace(before, after) {
    const index=source.indexOf(before);
    if(index<0 || index!==source.lastIndexOf(before)) throw Error('ATM anchor changed: '+before);
    source=source.replace(before,()=>after);
  }
  // The old bracket ran into the middle of the reverse face. Mount both
  // arms to the edge of the lightbox, just clear of the building corner.
  const start='i(.32,4.04,.26,.12,.19,.52,Ih),s.setPosition(.55,0,-.13),i(0,4.04,0,1.05,1.05,.2,Eb);';
  const end='n.applyMatrix4(s);const o=new Ls';
  const first=source.indexOf(start), last=source.indexOf(end,first);
  if(first<0 || last<=first || last-first>550) throw Error('Missing bank sign');
  replace(source.slice(first,last+end.length),
    'i(-.095,4.04,.16,.17,.77,.09,Ih);'+
    'for(const y of [3.77,4.31]){i(-.095,y,.33,.083,.086,.34,Ih);i(.115,y,.46,.42,.086,.08,Ih)}'+
    'const n=makeAtmSign(K7,s);const o=new Ls');
  replace('function FG(){',makeAtmSign.toString()+'\nfunction FG(){');
  // The added window glass on Barer Straße was covering the keypad. Place
  // the mesh, collision box and action spot together on the outer surface.
  replace('for(const i of t){const n=Math.sin(i.facing),o=Math.cos(i.facing),r=e(i.pos[0]+n*1,i.pos[1]+o*1),l=ks.depth/2;',
    'for(const terminal of t){const n=Math.sin(terminal.facing),o=Math.cos(terminal.facing),'+
    'i=terminal.id==="n4111277976"?{...terminal,pos:[terminal.pos[0]+n*.174,terminal.pos[1]+o*.174]}:terminal,'+
    'r=e(i.pos[0]+n,i.pos[1]+o),l=ks.depth/2;');
  // Remove floating street labels while retaining the prompts and menu.
  replace('class lV{group=new ot;list=[];labels=[];', 'class lV{group=new ot;list=[];');
  replace('const i=xc(`Geldautomat · ${e.meta.name}`,"#9be28a");i.scale.multiplyScalar(.1),i.position.set(e.front.x,e.y+ks.height+.55,e.front.z),this.group.add(s,i),this.labels.push(i)',
    'this.group.add(s)');
  replace('cull(t){for(const e of this.labels)e.visible=e.position.distanceTo(t)<40}', '');
  replace('this.atms?.cull(this.cam.camera.position),', '');
  return source;
}

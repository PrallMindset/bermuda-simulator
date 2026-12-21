const vertexShader=`
varying vec3 N,P,V;
varying vec2 st;
void main(){
  P=position;st=uv;
  vec4 v=modelViewMatrix*vec4(position,1.);
  V=-v.xyz;N=normalMatrix*normal;
  gl_Position=projectionMatrix*v;
}`;
export function gloss(T,ball){
 return new T.ShaderMaterial({vertexShader,fragmentShader:`
 varying vec3 N,P,V;
 void main(){
  vec3 n=normalize(N),e=normalize(V),r=reflect(-e,n);
  float edge=pow(1.-clamp(dot(n,e),0.,1.),3.);
  vec3 col;float cavity=0.;
  ${ball?`
  vec3 p=P/.108;
  float bore=min(min(length(p-normalize(vec3(.23,.31,.96))),length(p-normalize(vec3(-.23,.31,.96)))),length(p-normalize(vec3(0.,-.31,.96))));
  cavity=1.-smoothstep(.107,.126,bore);
  float sw=sin(10.*p.x+sin(7.*p.z+3.*p.y)*1.6+cos(p.y*6.)*2.+4.*p.y);
  col=mix(vec3(.006,.004,.022),vec3(.205,.014,.042),smoothstep(.2,1.1,sw)*.81);
  col+=vec3(.032,.014,.055)*smoothstep(.87,1.,sin(34.*p.y+8.*sw));
  col*=.5+.47*n.y;
  col+=edge*vec3(.12,.22,.33)+vec3(.046,.018,.012)*smoothstep(.28,.92,-r.y);
  col+=vec3(.11,.18,.24)*smoothstep(.93,.99,cos(18.*r.y))*smoothstep(.3,.9,abs(r.x));
  `:`
  float stripe=step(.24,P.y)*step(P.y,.29)*step(.004,abs(P.y-.265));
  col=mix(vec3(.89,.915,.97),vec3(.83,.012,.022),stripe);
  col*=.26+.54*max(0.,dot(n,normalize(vec3(-.36,.45,1.))))+.2*n.y;
  col+=edge*vec3(.14,.28,.31);
  col*=.54+.46*smoothstep(0.,.075,P.y);
  `}
  col+=vec3(.38,.57,.99)*pow(max(0.,dot(r,normalize(vec3(-.79,.33,.51)))),24.);
  col+=vec3(1.,.79,.55)*pow(max(0.,dot(r,normalize(vec3(.55,.65,.56)))),72.);
  col+=vec3(.88,.96,1.)*pow(max(0.,dot(r,normalize(vec3(-.43,.68,.59)))),105.);
  col+=vec3(.98,.83,.62)*smoothstep(.945,.99,cos(r.x*14.))*smoothstep(.92,.98,cos((r.y-.68)*22.))*step(.4,r.y)*step(.1,r.z);
  gl_FragColor=vec4(mix(col,vec3(.001,.0005,.002),cavity),1.);
  #include <colorspace_fragment>
 }`});
}
export function varnish(T,map){
 const uniforms={wood:{value:map},eye:{value:new T.Vector3()},orb:{value:new T.Vector3(0,0,-10)},rack:{value:Array.from({length:10},()=>new T.Vector3())}};
 return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:`
 varying vec3 P;
 varying vec2 st;
 uniform sampler2D wood;
 uniform vec3 eye,orb,rack[10];
 float dist2(vec2 a){return dot(a,a);}
 void main(){
   vec3 d=normalize(P-eye),r=vec3(d.xy,-d.z);
   vec3 c=texture2D(wood,st).rgb;
   c*=vec3(1.24,1.01,.63)*(.85+.15*cos(P.y*1.35));
   c+=.009*vec3(.9,.65,.4)*sin(420.*st.x+sin(st.y*74.));
   vec3 light=P+r*(3.92/max(.001,r.z));
   vec2 delta=vec2(light.x,mod(light.y+2.5,5.)-2.5);
   float glint=exp(-dist2(delta*vec2(1.4,.64)));
   c+=vec3(.72,.59,.42)*glint*(.36+.055*cos(st.x*165.));
   float rim=smoothstep(.525,.56,abs(P.x));
   c=mix(c,vec3(.91,.96,.78),rim*.86);
   float mirror=.23+.30*pow(1.-r.z,4.);
   if(r.y>.02){
     vec3 end=P+r*((9.7-P.y)/r.y);
     float tri=step(abs(end.x),(.36*end.z-.20))*step(.86,end.z)*step(end.z,1.88);
     c=mix(c,mix(vec3(.007,.16,.075),vec3(1.,.16,.007),tri),mirror*.52*smoothstep(.6,.9,end.z)*smoothstep(4.,2.,end.z));
   }
   if(P.y>4.){
     float reflected=0.,shadow=0.;
     for(int i=0;i<10;i++){
       vec3 q=rack[i];if(q.z<0.)continue;
       shadow=max(shadow,exp(-dist2((P.xy-q.xy)*vec2(13.,9.))));
       vec3 h=P+r*((q.y-P.y)/max(.001,r.y));
       float y=h.z;
       float w=.023+.04*exp(-pow(abs(y-.115)*12.,2.))+.012*exp(-pow(abs(y-.34)*30.,2.));
       float hit=(1.-smoothstep(w-.012,w+.013,abs(h.x-q.x)))*step(.0,y)*step(y,.375);
       reflected=max(reflected,hit*(1.-y*1.84));
     }
     c=mix(c,vec3(.94,.94,1.),reflected*mirror*1.42);c*=1.-shadow*.69;
   }
   vec3 toBall=orb-P;
   float t=dot(r,toBall);
   vec3 h=r*t-toBall;
   if(t>0.&&orb.z>0.)c=mix(c,vec3(.018,.006,.02),mirror*(1.-smoothstep(.08,.121,length(h))));
   c*=1.-.55*exp(-dist2(toBall.xy)*80.)*step(.0,orb.z);gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`.replace('smoothstep(4.,2.,end.z)','(1.-smoothstep(2.,4.,end.z))')});
}
export function reflections(board,pins,ball){
 const u=board.material.uniforms;
 board.onBeforeRender=(renderer,scene,cam)=>{
   cam.getWorldPosition(u.eye.value);board.worldToLocal(u.eye.value);
   if(ball&&ball.visible)u.orb.value.set(ball.position.x,-ball.position.z-9.75,ball.position.y);
   else u.orb.value.z=-1;
   pins.forEach(({mesh:m,hit},i)=>u.rack.value[i].set(m.position.x,-m.position.z-9.75,m.visible&&!hit?1:-1));
 };
}

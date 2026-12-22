import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
const read=p=>readFileSync(p,'utf8'),hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12)
const main='assets/bermuda-game.js',entry='assets/bartu-start.js',index='index.html'
const orig=read(main),tag='// Schwabing 1+5'
if(orig.startsWith(tag))throw Error('Bereits installiert. Vor Neuinstallation Basisspiel bauen.')
let src=orig
function sub(before,after){
 if(src.split(before).length!==2)throw Error('Inkompatible Spielversion: '+before)
 src=src.replace(before,()=>after)
}
sub('this.uniforms={uSun:{','this.uniforms={uNight:Schwabing.night,uSun:{')
sub('uniform float uTime, uCover, uGrey, uSunVis;', 'uniform float uTime, uCover, uGrey, uSunVis, uNight;')
sub('col = mix(col, mix(vec3(1.0), vec3(0.6, 0.63, 0.67), uGrey), c * 0.92);',`
          col = mix(col, mix(vec3(1.0), vec3(0.6, 0.63, 0.67), uGrey), c * 0.92);
          if (uNight>0.0) {
            vec2 field=d.xz/(max(d.y,0.0)+0.34)*155.0;
            float seed=hash(floor(field));
            float star=smoothstep(.988,1.,seed)*(1.-smoothstep(.028,.16,length(fract(field)-.5)));
            float moon=max(0.,dot(d,normalize(vec3(.3,.52,-.72))));
            col=mix(col,vec3(.035,.05,.11),uGrey*uNight*.94);
            col*=1.-uNight*c*.72;
            col+=uNight*(1.-uGrey)*(1.-c)*vec3(.74,.84,1.)*(star*smoothstep(.04,.33,h)+.17*pow(moon,150.)+.96*smoothstep(.99954,.99966,moon));
          }`)
sub('o.uniforms.uStreet={value:a}', 'Schwabing.slots.value??=Array.from({length:4},()=>new S(0,-100,0)),o.uniforms.uNight=Schwabing.night,o.uniforms.uLamp=Schwabing.slots,o.uniforms.uStreet={value:a}')
sub('uniform vec2 uStreet;', 'uniform vec2 uStreet; uniform float uNight; uniform vec3 uLamp[4];')
sub('vec2 offset = vWPos.xz-uContact.xy;',`
          if (wet*uNight > .001) {
            vec3 bounce=reflect(normalize(vWPos-cameraPosition),vec3(0.,1.,0.));
            float ripple=.92+.08*sin(dot(vWPos.xz,vec2(23.1,38.2)));
            for(int j=0;j<4;j++){
              vec3 delta=uLamp[j]-vWPos;
              float spec=max(dot(bounce,normalize(delta)),0.);
              diffuseColor.rgb+=vec3(2.3,1.05,.29)*wet*uNight*ripple*
                (pow(spec,56.)+pow(spec,8.)*.23)/(1.+.021*dot(delta,delta));
            }
          }
          vec2 offset = vWPos.xz-uContact.xy;`)
sub('windowColor = mix(windowColor, frame, bar * detail * 0.85);',`
            windowColor += vec3(1.6,.64,.14)*lit*uNight*(1.-shade*.66);
            windowColor = mix(windowColor, frame, bar * detail * 0.85);`)
sub('Bravo.shelter(this);','Bravo.shelter(this);Schwabing.light(this,K7,Bravo.inGrande(this),t);')
sub('updateHud(){const t=new Date,e=`${String(t.getHours()).padStart(2,"0")}:${String(t.getMinutes()).padStart(2,"0")}`;', 'updateHud(){const e=Schwabing.time(this);')
sub('t.motion.restore(),t.ape?.commit()', 'Schwabing.reset(this),t.motion.restore(),t.ape?.commit()')
sub('this.applySmoke(f,s),this.applyCarry(f,s,A,b,p)','Schwabing.body(this,f,t,s),this.applySmoke(f,s),this.applyCarry(f,s,A,b,p)')
sub('Bravo.Talk.greet(this,t,u6,od,Ds.talkGap);','this.avatar.salute=1;Bravo.Talk.greet(this,t,u6,od,Ds.talkGap);')
sub('this.sitW+(this.sitting?e:-e)/Ob.time','this.sitW+(this.sitting?e/.54:-e/.63)')
sub('w=b*(1-d)+Xp.hip*d+.25*f;', 'impact=Schwabing.impact(e),w=b*(1-d)+Xp.hip*d+.25*f+.047*impact;')
sub('y*.18*u,y*.09*m),i.rotate(i.head,(o?-.25:.26)*c-.16*m,y*.46*c,y*.14*g)', 'y*.18*u,y*.09*m+.085*impact),i.rotate(i.head,(o?-.25:.26)*c-.16*m-.17*impact,y*.46*c,y*.14*g)')
sub('P=Math.max(Xp.palm,kb.y-.42-.11*B+.22*m)', 'P=Math.max(Xp.palm,kb.y-.42-.11*B+.22*m+.07*impact)')
sub('this.root.position.y-=o*i,this.root.updateWorldMatrix','this.root.position.y-=o*i;if(!this.sitFlat){const step=.135*Math.sin(Math.PI*i);this.root.position.x+=Math.sin(this.root.rotation.y)*step;this.root.position.z+=Math.cos(this.root.rotation.y)*step}this.root.updateWorldMatrix')
sub('freako.js?v=af16','freako.js?v='+hash(read('assets/freako.js')))
sub('Bravo.shelter(this);','Bravo.shelter(this);this.bars?.list[this.inside]?.lounge?.(this,t,vn,z0,ip);')
if(src.split('scene:mh(e.scene)').length!==3)throw Error('Avatar loaders changed')
src=src.replaceAll('scene:mh(e.scene)','scene:fitAvatar(K7,mh(e.scene),a)')
sub('this.applyLively(f,t,s),h>', 'this.applyLively(f,t,s),this.current==="rene"&&f.head&&(this.neckBlend=(this.neckBlend??0)+((!this.oneShot&&!this.sitting&&["idle","walk","run"].includes(t.state)?1:0)-(this.neckBlend??0))*(1-Math.exp(-16*s)),this.lvTurnBone(f.head,_s.set(1,0,0).applyQuaternion(this.root.getWorldQuaternion(Js)),.44*this.neckBlend),this.lvTurnBone(f.head,_s.set(0,0,1).applyQuaternion(this.root.getWorldQuaternion(Js)),-.19*this.neckBlend)),h>')
sub('this.current=t,this.wanted=t;for(const[s,i]of this.rigs)','this.neckBlend=0,this.current=t,this.wanted=t;for(const[s,i]of this.rigs)')
const fit='import {fit as fitAvatar} from "./character-fit.js?v='+hash(read('assets/character-fit.js'))+'";'
const code=tag+'\n'+fit+'\nimport * as Schwabing from "./schwabing.mjs?v='+hash(read('assets/schwabing.mjs'))+'";\n'+src
const version=hash(code)
const files=[[main,code],[entry,read(entry).replace(/bermuda-game\.js\?v=\w+/,'bermuda-game.js?v='+version)],[index,read(index).replace(/bartu-start\.js\?v=\w+/,'bartu-start.js?v='+version)]]
for(const [path,data] of files){
 if(path!==main&&!data.includes(version))throw Error(path)
 if(path!==index){
 const r=spawnSync(process.execPath,['--input-type=module','--check'],{input:data,encoding:'utf8'})
 if(r.status)throw Error(r.stderr)
 }
}
for(const [p,data] of files)writeFileSync(p,data)
console.log(version)

import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {NOISE,textTex,C,img} from './core.js';
import {panels,PANEL_UV} from './panels.js';
const U=v=>({value:v}),col=c=>new THREE.Color(c);
export const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const load=n=>gltf.loadAsync(`m/${n}.glb`);
const firstMesh=g=>{let m;g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isMesh&&!m)m=o});const G=m.geometry;for(const n of['position','normal','uv']){const a=G.attributes[n];if(a&&(a.normalized||a.isInterleavedBufferAttribute)){const f=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)f[i*a.itemSize+k]=a.getComponent(i,k);G.setAttribute(n,new THREE.BufferAttribute(f,a.itemSize))}}return m};

export const KIT={ // a,b shirt, shorts, socks, number, stripe width (0 = plain)
  arg:['#f4f6f8','#7fb6e4','#111d33','#e9eef4','#0c1526',.076],
  bar:['#7a1230','#12307c','#152a6b','#16286a','#f2c230',.088],
  psg:['#101f44','#101f44','#101f44','#101f44','#f4f6fa',0],
  mia:['#f2a9c4','#f2a9c4','#f2a9c4','#f2a9c4','#15151b',0],
  sta:['#8fa0b3','#8fa0b3','#76869a','#8fa0b3','#5f6f84',0]};
let ten;const tenTex=()=>ten??=textTex((g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=`900 ${h*.92}px "Anybody"`;g.fontStretch='semi-condensed';g.textAlign='center';g.textBaseline='middle';g.save();g.translate(w/2,h*.53);const m=g.measureText('10').width;g.scale(w*.92/m,1);g.fillText('10',0,0);g.restore()},512,512);
const NB=40;
const PPM={'p-sky':[806,1509],'p-lift':[714,1513],'p-bar':[879,1514],'p-navy':[879,1514],'p-bow':[900,1514]}; // pixels per metre, and where the boots end
// his statue. cloth and skin by default; liquid gold wherever `touch` has been
export class Man{
  static async load(name,o={}){const[g,p,...T]=await Promise.all([load(name),o.touch?load(name+'.p'):null,...(o.photo||[]).map(n=>n&&img(n,o.big??''))]);const m=new Man(g,p,o);if(T.length)m.wear(o.photo[0],T,o);return m}
  constructor(g,p,o){
    const m=firstMesh(g),geo=m.geometry;geo.applyMatrix4(m.matrixWorld);
    if(geo.attributes.color){geo.setAttribute('dat',geo.attributes.color);geo.deleteAttribute('color')}
    tenTex().colorSpace=THREE.NoColorSpace;
    const k=KIT[o.kit||'arg'];
    this.br=Array.from({length:NB},()=>new THREE.Vector4(0,-9,0,0));this.age=new Float32Array(NB);this.i=0;
    this.rip=[0,1,2].map(()=>new THREE.Vector4(0,-9,0,99));
    const u=this.u={uA:U(col(k[0])),uB:U(col(k[1])),uS:U(col(k[2])),uK:U(col(k[3])),uN:U(col(k[4])),uW:U(k[5]),uA2:U(col(k[0])),uB2:U(col(k[1])),uS2:U(col(k[2])),uK2:U(col(k[3])),uN2:U(col(k[4])),uW2:U(k[5]),uKnit:U(-1),uSkin:U(col(o.skin||'#e0ab86')),uHair:U(col('#2a1b14')),uTen:U(tenTex()),uBr:U(this.br),uAge:U(this.age),uRip:U(this.rip),uFill:U(-1),uT:U(0),uStone:U(o.stone||0),uGl:U(1)};
    const mat=this.mat=new THREE.MeshStandardMaterial({roughness:.75,metalness:0,side:THREE.DoubleSide,envMapIntensity:o.env??1});
    mat.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 dat;varying vec4 vD;varying vec2 vR;varying vec3 vP;uniform vec4 uRip[3];')
        .replace('#include <begin_vertex>','vec3 transformed=position;vD=dat;vR=uv;vP=(modelMatrix*vec4(position,1.)).xyz;for(int i=0;i<3;i++){float d=distance(vP,uRip[i].xyz)-uRip[i].w;transformed+=normal*.012*exp(-d*d*260.)*smoothstep(1.9,.3,uRip[i].w);}');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
        varying vec4 vD;varying vec2 vR;varying vec3 vP;uniform vec3 uA,uB,uS,uK,uN,uA2,uB2,uS2,uK2,uN2,uSkin,uHair;uniform float uW,uW2,uKnit,uFill,uT,uStone,uGl;uniform sampler2D uTen;uniform vec4 uBr[${NB}];uniform float uAge[${NB}];uniform vec4 uRip[3];${NOISE}
        float field(vec3 p){float f=0.;float na=n2(vec2(p.x*34.,p.z*20.)),nb=n2(vec2(p.x*34.+9.,p.z*20.+4.));for(int i=0;i<${NB};i++){vec3 d=p-uBr[i].xyz;float a=uAge[i];float k=.55+.9*mix(na,nb,fract(float(i)*.37));if(d.y<0.)d.y/=1.+a*2.1*k;else d.y*=1.+a*.8;f+=uBr[i].w*exp(-dot(d,d)*(74.+a*46.));}return f;}
        vec3 shirt(vec3 a,vec3 b,float w,vec3 num,vec2 r,float z){float back=step(abs(r.x),4.);vec3 c=a;if(w>0.){float x=r.x>8.&&r.x<14.?r.x-10.:(r.x>15.?(r.x-20.)*1.4:r.x);float s=abs(fract(x/(2.*w)+.25)-.5)*2.;float e=fwidth(x)/w*1.2;c=mix(a,b,smoothstep(.5-e,.5+e,s));}
          if(back>.5){vec2 q=vec2(.5-r.x/.25*.92,(z-1.02)/.255);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)c=mix(c,num,smoothstep(.4,.6,texture2D(uTen,q).r));}
          return c;}
        float gGold;float gH;float gEdge;`)
      .replace('#include <color_fragment>',`
        float id=floor(vD.g*8.+.5);if(id==2.&&1.-vR.y>.785)discard;if(id==0.&&(1.-vR.y<.405||(1.-vR.y>.70&&1.-vR.y<1.24&&abs(vR.x)<.17)))discard;float rz=1.-vR.y;vec2 rr=vec2(vR.x,rz);float kn=0.;
        vec3 base=uSkin;float ro=.52;
        if(id==1.||id==2.||id==3.){float edge=vP.y-uKnit*2.3-(n2(vec2(vP.x*60.,uT))-.5)*.05;kn=step(edge,0.)*step(-.5,uKnit);
          base=id==1.?mix(shirt(uA,uB,uW,uN,rr,rz),shirt(uA2,uB2,uW2,uN2,rr,rz),kn):id==2.?mix(uS,uS2,kn):mix(uK,uK2,kn);ro=.86;
          float ln=exp(-edge*edge*9000.)*step(-.5,uKnit);base=mix(base,vec3(1.),ln);
          vec2 wv=vec2(rr.x,rz)*vec2(520.,520.);float fd=clamp(1.-max(fwidth(wv.x),fwidth(wv.y))*.55,0.,1.);base*=1.-fd*.22*(.5+.5*sin(wv.x*6.283)*sin(wv.y*6.283+wv.x*3.14));}
        else if(id==4.){base=mix(vec3(.93),vec3(.45,.68,.88),smoothstep(.05,.02,vP.y)*.0);base=vP.y<.018?vec3(.1,.13,.2):vec3(.90,.92,.95);ro=.38;}
        else if(id==5.){base=uHair*(.7+.9*vD.r);ro=.55;}
        base=mix(base,vec3(dot(base,vec3(.33)))*vec3(.92,1.,1.1),uStone);
        float n=fbm3(vP*8.+vec3(0,uT*.05,0));float f=field(vP);float g=f+(n-.5)*.42*smoothstep(.02,.35,f);
        float lvl=uFill*2.45-vP.y+(fbm3(vec3(vP.x*7.,vP.y*4.-uT*.8,vP.z*7.))-.5)*.32;g=max(g,step(0.,uFill)*smoothstep(-.02,.12,lvl));
        gEdge=0.;for(int i=0;i<3;i++){float d=distance(vP,uRip[i].xyz)-uRip[i].w;float q=exp(-d*d*150.)*smoothstep(2.1,.2,uRip[i].w);g=max(g,q*1.2);gEdge+=q;}
        gH=smoothstep(.22,.62,g);gGold=smoothstep(.36,.44,g)*uGl;gEdge=(smoothstep(.30,.38,g)-smoothstep(.40,.60,g))*.9+gEdge*.35;gEdge*=uGl;
        diffuseColor.rgb=mix(pow(base,vec3(1.)),vec3(1.,.70,.22),gGold);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(ro,.16+.14*n,gGold);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=gGold;')
      .replace('#include <normal_fragment_maps>',`{float hh=gH*.010+gGold*(n*.0085+.00055*sin(vP.y*34.+n*16.-uT*1.4));vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 gr=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);normal=normalize(abs(dt)*normal-gr);}`)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vec3(1.,.55,.12)*gEdge*.55;')
      .replace('#include <aomap_fragment>','float oc=vD.r;if(id==1.)oc=max(oc,mix(.97,.6,smoothstep(.13,.23,abs(vR.x))));/* the bake darkened cloth where it touched skin */float ao=mix(oc*oc,oc,.35);reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=mix(ao,mix(.55,1.,vD.r)*2.3,gGold);reflectedLight.directDiffuse*=mix(1.,ao,.35);');};
    this.mesh=new THREE.Mesh(geo,mat);this.mesh.castShadow=this.mesh.receiveShadow=true;
    this.group=new THREE.Group();this.group.add(this.mesh);this.group.rotation.y=Math.PI;
    if(p){const q=firstMesh(p);q.geometry.applyMatrix4(q.matrixWorld);this.proxy=new THREE.Mesh(q.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));this.proxy.visible=false;this.group.add(this.proxy);this.ray=new THREE.Raycaster()}
    this.last=new THREE.Vector3(0,-9,0);
  }
  // the photograph. the sculpture under it only casts the shadow and catches the pointer
  wear(name,[a,g,b],o){
    const [ppm,foot]=PPM[name],w=1024/ppm,h=1536/ppm,u=this.pu={a:U(a),g:U(g||a),b:U(b||a),hasG:U(g?1:0),gain:U(o.gain??1),tint:U(col(o.tint||'#ffffff')),lamp:U(new THREE.Vector4(0,-9,0,.5)),op:U(1),wet:U(o.wet||0),uBr:this.u.uBr,uAge:this.u.uAge,uRip:this.u.uRip,uFill:this.u.uFill,uKnit:this.u.uKnit,uT:this.u.uT};
    const q=this.photo=new THREE.Mesh(new THREE.PlaneGeometry(w,h).translate(0,h/2-(1536-foot)/ppm-.012,0),new THREE.ShaderMaterial({transparent:true,uniforms:u,
      vertexShader:`varying vec2 v,q;varying vec3 r_,c_;void main(){v=uv;q=position.xy;vec3 c=vec3(modelMatrix[3]);vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));r_=r;c_=c;gl_Position=projectionMatrix*viewMatrix*vec4(c+r*position.x+vec3(0.,position.y,0.),1.);}`,
      fragmentShader:`varying vec2 v,q;varying vec3 r_,c_;uniform sampler2D a,g,b;uniform float hasG,gain,op,uFill,uKnit,uT,wet;uniform vec3 tint;uniform vec4 lamp;uniform vec4 uBr[${NB}];uniform float uAge[${NB}];uniform vec4 uRip[3];${NOISE}
      vec2 loc(vec3 p){return vec2(dot(p-c_,r_),p.y-c_.y);}
      float field(vec2 p){float f=0.,na=n2(vec2(p.x*34.,3.)),nb=n2(vec2(p.x*34.+9.,7.));for(int i=0;i<${NB};i++){if(uBr[i].w<=0.)continue;vec2 d=p-loc(uBr[i].xyz);float a=uAge[i],k=.55+.9*mix(na,nb,fract(float(i)*.37));if(d.y<0.)d.y/=1.+a*2.1*k;else d.y*=1.+a*.8;f+=uBr[i].w*exp(-dot(d,d)*(74.+a*46.));}return f;}
      float height(vec2 p){float n=fbm(p*8.+vec2(0.,uT*.05)),f=field(p),h=f+(n-.5)*.42*smoothstep(.02,.35,f);float lvl=uFill*2.45-p.y+(fbm(vec2(p.x*7.,p.y*4.-uT*.8))-.5)*.32;return max(h,step(0.,uFill)*smoothstep(-.02,.12,lvl));}
      void main(){float al=smoothstep(.30,.96,texture2D(a,v).a)*op;if(al<.03)discard;vec3 c=texture2D(a,v).rgb;
        if(uKnit>-.5){float e=q.y-uKnit*2.3-(n2(vec2(q.x*60.,uT))-.5)*.05;vec3 B=texture2D(b,v).rgb;c=mix(c,B,step(e,0.));c=mix(c,vec3(1.),exp(-e*e*9000.));}
        float rg=0.;vec2 rd=vec2(0.);for(int i=0;i<3;i++){vec2 k=q-loc(uRip[i].xyz);float d=length(k)-uRip[i].w,w=exp(-d*d*150.)*smoothstep(2.1,.2,uRip[i].w);rg+=w;rd+=normalize(k+.0001)*w*sign(d)*.006;}
        if(hasG>.5){float h=max(height(q),rg*1.2);if(h>.05){vec2 e=vec2(.006,0.);vec2 gr=vec2(height(q+e.xy)-h,height(q+e.yx)-h)/.006;gr=clamp(gr*.0006,-.007,.007)*step(rg,.02);
          vec3 G=texture2D(g,v+gr*vec2(1.,.66)+rd).rgb;float k=smoothstep(.36,.44,h),rim=smoothstep(.28,.38,h)-smoothstep(.40,.62,h);
          float sh=dot(normalize(vec3(-gr*240.,1.)),normalize(vec3(-.45,.7,.55)));G*=.82+.5*sh;G+=vec3(1.,.62,.2)*pow(max(sh,0.),14.)*.5;c=mix(c*(1.-.45*smoothstep(.16,.36,h)),G*1.25,k)+vec3(1.,.55,.14)*rim*.55;}}
        c+=c*vec3(1.,.93,.82)*lamp.w*exp(-dot(q-loc(lamp.xyz),q-loc(lamp.xyz))*7.);
        c*=mix(.62,1.,smoothstep(-.02,.16,q.y));gl_FragColor=vec4(c*tint*gain,al);}`}));
    q.frustumCulled=false;q.renderOrder=2;this.group.add(q);
    this.skin=this.mesh.material;this.mask=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide});this.mesh.material=this.mask}
  // seen from high above, a photograph would be a line: there the sculpture takes over
  steep(k){this.mesh.material=k>0?this.skin:this.mask;this.pu.op.value=1-k;this.photo.visible=k<1}
  hit(ndc,cam){this.group.updateMatrixWorld(true);this.ray.setFromCamera(ndc,cam);this.proxy.visible=true;const h=this.ray.intersectObject(this.proxy,false)[0];this.proxy.visible=false;return h?.point}
  touch(p,s=1){if(p.distanceTo(this.last)<.028)return;const n=Math.min(6,Math.ceil(this.last.distanceTo(p)/.05));for(let k=1;k<=(this.last.y<-5||n>5?1:n);k++){const q=this.last.y<-5||n>5?p:this.last.clone().lerp(p,k/n);this.br[this.i].set(q.x,q.y,q.z,.95*s);this.age[this.i]=0;this.i=(this.i+1)%NB}this.last.copy(p)}
  ripple(p){this.ri=((this.ri||0)+1)%3;this.rip[this.ri].set(p.x,p.y,p.z,0)}
  kit(a,b){const f=(k,s)=>{const q=KIT[k];['uA','uB','uS','uK','uN'].forEach((n,i)=>this.u[n+s].value.set(q[i]));this.u['uW'+s].value=q[5]};f(a,'');f(b||a,'2')}
  tick(dt,t,cool=.3){this.u.uT.value=t;for(let i=0;i<NB;i++){if(this.br[i].w>0){this.age[i]+=dt;this.br[i].w=Math.max(0,this.br[i].w-dt*cool*(.35+this.age[i]*.35))}}for(const r of this.rip)if(r.w<3)r.w+=dt*1.45}
}

// a real trophy, cut from its photograph: it leans to the pointer and a light runs over it
export class Prize{
  static async load(n,h,o={}){return new Prize(await img(n,o.big??''),h,o)}
  constructor(t,h,o){const w=h*t.image.width/t.image.height,u=this.u={m:U(t),s:U(0),l:U(new THREE.Vector2()),gain:U(o.gain??1),t:U(0),op:U(1)};
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h,12,12).translate(0,h/2,0),new THREE.ShaderMaterial({transparent:true,uniforms:u,vertexShader:`varying vec2 v;void main(){v=uv;vec3 p=position;float x=uv.x*2.-1.;p.z+=sqrt(max(0.,1.-x*x))*${(w*.30).toFixed(4)};gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying vec2 v;uniform sampler2D m;uniform float s,gain,t,op;uniform vec2 l;void main(){vec4 c=texture2D(m,v);if(c.a<.03)discard;float y=dot(c.rgb,vec3(.3,.5,.2));float d=length((v-.5-l*.5)*vec2(.8,1.));vec3 k=c.rgb*(1.+.55*exp(-d*d*9.));float b=v.x*.8+v.y*.45-s*1.9+.3;k+=c.rgb*vec3(1.,.9,.7)*exp(-b*b*90.)*(1.2+y*3.);gl_FragColor=vec4(k*gain,c.a*op);}`}));
    this.sh=new THREE.Mesh(new THREE.PlaneGeometry(w,h).translate(0,h/2,0),new THREE.MeshBasicMaterial({map:t,alphaTest:.5,colorWrite:false,depthWrite:false,side:THREE.DoubleSide}));this.sh.castShadow=true;this.group=new THREE.Group();this.group.add(this.mesh,this.sh)}
}

let pm;const panelTex=()=>{if(pm)return pm;const m=panels();pm=new THREE.DataTexture(m.d,m.W,m.H);pm.minFilter=pm.magFilter=THREE.LinearFilter;pm.wrapS=THREE.RepeatWrapping;pm.needsUpdate=true;return pm};
// 32 stitched panels drawn from the real solid, no texture file
export function ballMat(o={}){const u={cen:U(panelTex()),pa:U(col(o.a||'#f3f5f7')),pb:U(col(o.b||C.sky)),gold:U(o.gold||0),dirt:U(o.dirt||0)};
  const m=new THREE.MeshPhysicalMaterial({roughness:.42,clearcoat:o.gold?0:.35,clearcoatRoughness:.35,envMapIntensity:o.env??1});m.userData.u=u;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=normalize(position);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vO;uniform sampler2D cen;${PANEL_UV}uniform vec3 pa,pb;uniform float gold,dirt;${NOISE}`)
    .replace('#include <color_fragment>',`vec3 o=normalize(vO);vec2 pt=textureLod(cen,puv(o),0.).rg;float seam=pt.r*.08;float pen=step(.5,pt.g);float sm=smoothstep(.0,.016,seam);float st=smoothstep(.3,.7,sin(seam*0.+dot(o,vec3(170.,190.,150.)))*.5+.5)*(1.-smoothstep(.016,.03,seam))*smoothstep(.008,.016,seam);
      vec3 pc=mix(pa,pb,pen);float gr=n3(o*90.);pc*=.94+.1*gr;pc=mix(pc,pc*vec3(.62,.5,.38),dirt*smoothstep(.35,.75,fbm3(o*3.5)));
      vec3 gc=vec3(1.,.66,.2)*mix(1.,.78,pen);diffuseColor.rgb=mix(mix(vec3(.12,.15,.2),pc,sm),gc*mix(.45,1.,sm),gold);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.42+gr*.12,mix(.16,.32,pen),gold);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gold;')
    .replace('#include <normal_fragment_maps>',`{float hh=sm*.0022+gr*.00012+st*.0006;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);normal=normalize(abs(dt)*normal-g);}`)};
  return m}
export const BR=.11;
export function ball(o={}){const m=new THREE.Mesh(new THREE.SphereGeometry(o.r||BR,o.seg||48,o.seg?o.seg/2:32),ballMat(o));m.castShadow=true;m.receiveShadow=true;return m}

// the line. a twisted cord along a curve, drawn up to `head`, pushed aside by the cursor
export class Thread{
  constructor(pts,o={}){this.o=o;this.u={head:U(o.head??1),tail:U(0),ro:U(new THREE.Vector3(0,-99,0)),rd:U(new THREE.Vector3(0,0,-1)),push:U(0),gold:U(o.gold||0),len:U(1),t:U(0),slack:U(o.slack||0),wob:U(o.wob||0)};
    const m=this.mat=new THREE.MeshStandardMaterial({roughness:.68,envMapIntensity:o.env??1,emissive:col(o.glow||'#000'),side:THREE.FrontSide});
    m.customProgramCacheKey=()=>'thread'+(o.bend||14)+'_'+(o.twist||9);
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,this.u);
      const vs=`attribute float along;varying float vA;varying float vAng;uniform vec3 ro,rd;uniform float push,t,wob,slack;`;
      const vb=`vec3 transformed=position;vA=along;vAng=uv.y;{vec3 w=(modelMatrix*vec4(position,1.)).xyz;vec3 q=w-ro;vec3 c=q-rd*dot(q,rd);float d=length(c);vec3 dir=c/max(d,.0001);float k=exp(-d*d*${(o.bend||14).toFixed(1)})*push;transformed+=(transpose(mat3(modelMatrix))*dir)*k;transformed.y+=sin(along*90.+t*2.2)*wob;}`;
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+vs).replace('#include <begin_vertex>',vb);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vA;varying float vAng;uniform float head,tail,gold,len;')
        .replace('#include <color_fragment>',`if(vA>head||vA<tail)discard;float tw=fract(vA*len*${(o.twist||9).toFixed(1)}+vAng*2.);float st=smoothstep(0.,.12,tw)*smoothstep(1.,.88,tw);float w2=step(.5,fract(vA*len*${((o.twist||9)/2).toFixed(2)}+vAng));vec3 tc=mix(vec3(.95,.97,1.),vec3(.45,.68,.88),w2);tc*=mix(.45,1.,st);diffuseColor.rgb=mix(tc,vec3(1.,.64,.17)*mix(.5,1.,st),gold);`)
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.72,.22,gold);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gold;')
        .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=diffuseColor.rgb*2.;')};
    this.mesh=new THREE.Mesh(new THREE.BufferGeometry(),m);this.mesh.castShadow=o.shadow??true;this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;this.set(pts)}
  set(pts){const o=this.o,c=this.curve=new THREE.CatmullRomCurve3(pts,o.closed||false,'centripetal');const g=new THREE.TubeGeometry(c,o.seg||420,o.r||.012,o.rad||8,false);const n=g.attributes.uv.count,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=g.attributes.uv.getX(i);g.setAttribute('along',new THREE.BufferAttribute(a,1));this.mesh.geometry.dispose();this.mesh.geometry=g;this.u.len.value=c.getLength()}
  tick(dt,t,io,amt=.16){this.u.t.value=t;if(io){this.u.ro.value.copy(io.ray.origin);this.u.rd.value.copy(io.ray.direction);this.u.push.value=THREE.MathUtils.damp(this.u.push.value,Math.min(amt,amt*(.25+io.speed*3)),6,dt)}}
}

// real blades near the camera, pushed by the wind, the cursor and whatever stands on them
export function grass(n,R,o={}){
  const g=new THREE.InstancedBufferGeometry(),h=1;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,0,.5,0,0,-.36,.5,0,.36,.5,0,0,1,0]),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0]),3));g.setIndex([0,1,2,2,1,3,2,3,4]);
  const p=new Float32Array(n*4),q=new Float32Array(n*2);for(let i=0;i<n;i++){const a=Math.random()*6.283,q_=Math.pow(Math.random(),.62),r=q_*R;p.set([Math.cos(a)*r*(o.sx||1)+(o.x||0),Math.sin(a)*r*(o.sz||1)+(o.z||0),Math.random()*6.283,(.6+Math.random()*.8)*(1-.85*q_**5)],i*4);q.set([Math.random(),Math.random()],i*2)}
  g.setAttribute('ip',new THREE.InstancedBufferAttribute(p,4));g.setAttribute('iq',new THREE.InstancedBufferAttribute(q,2));g.instanceCount=n;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(o.x||0,0,o.z||0),R*2);
  const u={t:U(0),hgt:U(o.h||.030),wid:U(o.w||.0072),mp:U(new THREE.Vector3(0,-9,0)),bp:U(new THREE.Vector3(0,-9,0)),ca:U(col(o.a||'#1f4a22')),cb:U(col(o.b||'#86b24a')),wind:U(.25),fall:U(R)};
  const m=new THREE.MeshStandardMaterial({roughness:.62,side:THREE.DoubleSide,envMapIntensity:o.env??.7});m.customProgramCacheKey=()=>'grass'+(o.line||'');
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nattribute vec4 ip;attribute vec2 iq;uniform float t,hgt,wid,wind,fall;uniform vec3 mp,bp;varying float vH;varying vec2 vQ;varying vec2 vXZ;${NOISE}`)
    .replace('#include <beginnormal_vertex>','float ca_=cos(ip.z),sa_=sin(ip.z);vec3 objectNormal=normalize(vec3(sa_*.55,1.,ca_*.55));')
    .replace('#include <begin_vertex>',`float H=hgt*ip.w;float y=position.y;vec2 root=ip.xy;vXZ=root;float gust=n2(root*1.3+t*.9);vec2 lean=vec2(sa_,ca_)*(.35+.4*iq.x)*H+vec2(gust-.4,.2)*wind*H*1.6;
      vec2 dm=root-mp.xz;float km=exp(-dot(dm,dm)*26.)*step(-1.,mp.y);lean+=normalize(dm+.0001)*km*H*1.5;vec2 db=root-bp.xz;float kb=exp(-dot(db,db)*90.)*step(-1.,bp.y);H*=1.-kb*.8;
      vec3 transformed=vec3(root.x+position.x*wid*ca_+lean.x*y*y,H*y*(1.-km*.35),root.y-position.x*wid*sa_+lean.y*y*y);vH=y;vQ=iq;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 ca,cb;varying float vH;varying vec2 vQ;varying vec2 vXZ;uniform float fall;'+NOISE).replace('#include <color_fragment>',`vec3 gc=mix(ca*.55,mix(ca,cb,vQ.x),vH*.85+.15)*1.5;float strp=smoothstep(-.02,.02,sin(vXZ.y*1.15));gc*=mix(.78,1.14,strp);${o.line||''}diffuseColor.rgb=gc;`).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};
  const M=new THREE.Mesh(g,m);M.receiveShadow=true;M.u=u;M.tick=(t,mp)=>{u.t.value=t;if(mp)u.mp.value.lerp(mp,.2)};return M}
// pitch under the blades; `line` is GLSL that may paint chalk into gc using vXZ
export function pitch(tex,o={}){tex.wrapS=tex.wrapT=THREE.RepeatWrapping;const u={f0:U(o.f0??9),f1:U(o.f1??26),tint:U(col(o.tint||'#8fb08a')),bpos:U(new THREE.Vector3(0,-9,0))};
  const m=new THREE.MeshStandardMaterial({map:tex,roughness:.9,transparent:o.fade??true,envMapIntensity:o.env??.5});m.customProgramCacheKey=()=>'pitch'+(o.line||'')+o.rep+o.fade;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vXZ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvXZ=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec2 vXZ;uniform float f0,f1;uniform vec3 tint;${NOISE}`).replace('#include <map_fragment>',`vec3 gc=texture2D(map,vXZ*${(o.rep||.55).toFixed(2)}).rgb;gc=mix(gc,texture2D(map,vXZ*${((o.rep||.55)*.23).toFixed(3)}+.37).rgb,.4);gc*=tint;float strp=smoothstep(-.02,.02,sin(vXZ.y*1.15));gc*=mix(.75,1.12,strp);${o.line||''}diffuseColor.rgb=gc;diffuseColor.a=${o.fade===false?'1.':'1.-smoothstep(f0,f1,length(vXZ))'};`)};
  const M=new THREE.Mesh(new THREE.PlaneGeometry(o.size||90,o.size||90),m);M.rotation.x=-Math.PI/2;M.receiveShadow=true;M.renderOrder=-5;return M}
export const CHALK=(sdf,w=.05)=>`{float d_=${sdf};float ch=smoothstep(${w.toFixed(3)},${(w*.72).toFixed(3)},abs(d_));ch*=smoothstep(.16,.42,n2(vXZ*85.)*.6+n2(vXZ*21.)*.5);gc=mix(gc,vec3(.86,.9,.94),ch*.92);}`;

// tousled hair for the boy's shadow
export function mop(g){let h;g.traverse(o=>{if(o.isBone&&o.name==='head')h=o});if(!h)return;const G=new THREE.IcosahedronGeometry(.108,3),p=G.attributes.position;for(let i=0;i<p.count;i++){const n=1+.16*Math.sin(p.getX(i)*61)*Math.sin(p.getY(i)*47+1)*Math.sin(p.getZ(i)*53+2);p.setXYZ(i,p.getX(i)*n*.86,p.getY(i)*n,p.getZ(i)*n)}const m=new THREE.Mesh(G,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));m.castShadow=true;m.frustumCulled=false;m.position.set(0,.115,-.022);h.add(m)}

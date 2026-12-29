import * as THREE from 'three';
export const C={white:'#F6F8FA',night:'#0B1626',sky:'#74ACDF',gold:'#F6B40E'};
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}, damp=(a,b,l,dt)=>lerp(a,b,1-Math.exp(-l*dt));
export const NOISE=`
float h11(float n){return fract(sin(n)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.;a*=.5;}return s;}
float fbm3(vec3 p){return .55*n3(p)+.3*n3(p*2.1+7.)+.15*n3(p*4.3+3.);}
`;
const FS=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const pass=(frag,u)=>new THREE.ShaderMaterial({vertexShader:FS,fragmentShader:frag,uniforms:u,depthTest:false,depthWrite:false});
const U=v=>({value:v});

export class Post{
  constructor(r,low){
    this.r=r;this.low=low;
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
    this.q=new THREE.Mesh(g);this.q.frustumCulled=false;this.s=new THREE.Scene();this.s.add(this.q);this.c=new THREE.Camera();
    const mk=()=>{const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:low?2:4});t.depthTexture=new THREE.DepthTexture(4,4);return t};
    this.A=mk();this.B=mk();this.C=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});
    this.D=[0,1,2,3,4].map(()=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}));
    this.E=[0,1,2,3].map(()=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}));
    // two scenes share the screen; the seam between them is a chalk line
    this.mix=pass(`varying vec2 v;uniform sampler2D tA,tB,dA,dB;uniform float cut,asp,time;uniform vec4 fA,fB;uniform float px;${NOISE}
      float coc(sampler2D d,vec2 u,vec4 f){float z=texture2D(d,u).x*2.-1.;float l=2.*f.x*f.y/(f.y+f.x-z*(f.y-f.x));return clamp(abs(l-f.z)/l*f.w,0.,1.);}
      void main(){float y=1.-v.y;float n=(fbm(vec2(v.x*asp*7.,3.))-.5)*.006;float e=y-cut-n;vec4 o;
      if(e<0.){vec2 u=v;u.y-=max(0.,1.-cut)*.32;o=vec4(texture2D(tA,u).rgb,coc(dA,u,fA));o.rgb*=mix(1.,.55,clamp((1.-cut)*1.1,0.,1.));}
      else{vec2 u=v;u.y+=cut*.32;o=vec4(texture2D(tB,u).rgb,coc(dB,u,fB));}
      if(cut<1.02&&cut>-.02){float w=.0032;float k=smoothstep(w,w*.35,abs(e));float g=n2(vec2(v.x*asp*900.,y*900.))*.6+fbm(vec2(v.x*asp*60.,y*90.))*.7;k*=smoothstep(.38,.62,g);o.rgb=mix(o.rgb,vec3(.93,.95,.97),k);o.a*=1.-k;}
      gl_FragColor=clamp(o,0.,60.);}`,{tA:U(),tB:U(),dA:U(),dB:U(),cut:U(2),asp:U(1),time:U(0),px:U(1),fA:U(new THREE.Vector4(.1,100,5,0)),fB:U(new THREE.Vector4(.1,100,5,0))});
    this.down=pass(`varying vec2 v;uniform sampler2D t;uniform vec2 p;void main(){vec4 s=texture2D(t,v)*4.;s+=texture2D(t,v+p*vec2(-1,-1));s+=texture2D(t,v+p*vec2(1,-1));s+=texture2D(t,v+p*vec2(-1,1));s+=texture2D(t,v+p*vec2(1,1));gl_FragColor=min(s/8.,vec4(40.));}`,{t:U(),p:U(new THREE.Vector2())});
    this.up=pass(`varying vec2 v;uniform sampler2D t,b;uniform vec2 p;void main(){vec4 s=vec4(0);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){float w=(2.-abs(float(i)))*(2.-abs(float(j)));s+=texture2D(t,v+p*vec2(i,j))*w;}gl_FragColor=mix(texture2D(b,v),s/16.,.62);}`,{t:U(),b:U(),p:U(new THREE.Vector2())});
    this.fin=pass(`varying vec2 v;uniform sampler2D t,b1,bl;uniform vec2 vel,res;uniform float time,cut,gold;
      uniform vec4 gA[4],gB[4]; // [exposure,sat,contrast,bloom] [tint,vig] [lift,grain] [chroma,fade,-,-]
      ${NOISE}
      vec3 film(vec3 x){x*=.72;vec3 a=x*(2.51*x+.03),b=x*(2.43*x+.59)+.14;return clamp(a/b,0.,1.);}
      void main(){vec2 u=v;vec2 c=v-.5;vec4 G[4];float w=step(cut,1.-v.y);for(int i=0;i<4;i++)G[i]=mix(gA[i],gB[i],w);
      vec4 s=vec4(0);for(int i=0;i<7;i++){float k=(float(i)/6.-.5);s+=texture2D(t,u+vel*k);}s/=7.;
      vec2 ca=c*dot(c,c)*G[3].x;if(G[3].x>.0001){vec3 o=texture2D(t,u).rgb;s.r=max(0.,s.r+texture2D(t,u+ca).r-o.r);s.b=max(0.,s.b+texture2D(t,u-ca).b-o.b);}// shift the blurred picture, or motion leaves a green ghost
      
      vec3 blur=texture2D(b1,u).rgb;vec3 col=mix(s.rgb,blur,smoothstep(.05,.7,s.a));
      col=mix(col,texture2D(bl,u).rgb,G[0].w);
      col*=G[0].x*G[1].rgb;float vg=1.-dot(c*vec2(1.,.9),c*vec2(1.,.9))*G[1].w;col*=clamp(vg,0.,1.);
      col=film(col);float l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,G[0].y);
      col=mix(col,vec3(l)*vec3(1.35,1.02,.45),gold*.85);
      col=pow(max(col,0.),vec3(1./2.2));col=mix(vec3(.45),col,G[0].z);col=col+G[2].rgb*(1.-col);
      float g=h21(v*res*.5+fract(time)*vec2(91.,37.))-.5;col+=g*G[2].w*(1.-l*.6);
      col*=1.-G[3].y;gl_FragColor=vec4(col,1.);}`,{t:U(),b1:U(),bl:U(),vel:U(new THREE.Vector2()),res:U(new THREE.Vector2()),time:U(0),cut:U(2),gold:U(0),gA:U([0,1,2,3].map(()=>new THREE.Vector4())),gB:U([0,1,2,3].map(()=>new THREE.Vector4()))});
  }
  size(w,h){this.w=w;this.h=h;for(const t of[this.A,this.B,this.C])t.setSize(w,h);let a=w,b=h;this.D.forEach((t,i)=>{a=Math.max(2,a>>1);b=Math.max(2,b>>1);t.setSize(a,b);if(i<4)this.E[i].setSize(a,b)});this.fin.uniforms.res.value.set(w,h);this.mix.uniforms.asp.value=w/h}
  run(m,to){this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.s,this.c)}
  static g(v,g){v[0].set(g.exp??1,g.sat??1,g.con??1.04,g.bloom??.12);v[1].set(...(g.tint??[1,1,1]),g.vig??.9);v[2].set(...(g.lift??[0,0,0]),g.grain??.05);v[3].set((g.ca??.02)*.13,g.fade??0,0,0)}
  render(a,b,cut,time,vel,gold){
    const r=this.r,M=this.mix.uniforms,F=this.fin.uniforms,H=this.h;
    const draw=(s,t,y0,y1)=>{t.scissorTest=true;t.scissor.set(0,Math.max(0,Math.floor(y0*H)),this.w,Math.ceil((y1-y0)*H)+2);r.setRenderTarget(t);r.setClearColor(s.bg??0x0B1626,1);r.clear();r.render(s.scene,s.camera)};
    const two=b&&cut<1;
    if(a&&cut>0){const k=two?(1-cut)*.32:0;draw(a,this.A,two?clamp(1-cut-k-.02):0,two?clamp(1-k+.02):1)}
    if(two){const k=cut*.32;draw(b,this.B,clamp(k-.02),clamp(1-cut+k+.02))}
    M.tA.value=this.A.texture;M.tB.value=this.B.texture;M.dA.value=this.A.depthTexture;M.dB.value=this.B.depthTexture;M.cut.value=two?cut:2;M.time.value=time;
    const f=(v,s)=>s&&v.set(s.camera.near,s.camera.far,s.focus??5,s.aperture??0);f(M.fA.value,a);f(M.fB.value,b||a);
    this.run(this.mix,this.C);let src=this.C;
    for(const t of this.D){this.down.uniforms.t.value=src.texture;this.down.uniforms.p.value.set(1/src.width,1/src.height);this.run(this.down,t);src=t}
    for(let i=3;i>=0;i--){this.up.uniforms.t.value=src.texture;this.up.uniforms.b.value=this.D[i].texture;this.up.uniforms.p.value.set(1/src.width,1/src.height);this.run(this.up,this.E[i]);src=this.E[i]}
    F.t.value=this.C.texture;F.b1.value=this.E[1].texture;F.bl.value=this.E[0].texture;F.time.value=time;F.cut.value=two?cut:2;F.gold.value=gold;F.vel.value.copy(vel);
    Post.g(F.gA.value,a.grade);Post.g(F.gB.value,(b||a).grade);
    this.run(this.fin,null);
  }
}

// studio light built from panels, so every section can have its own sky without shipping an HDR file
export function makeEnv(r,{top,mid,low,panels=[]}){
  const s=new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,24),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:U(new THREE.Color(top)),b:U(new THREE.Color(mid)),c:U(new THREE.Color(low))},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 a,b,c;void main(){float y=p.y;gl_FragColor=vec4(y>0.?mix(b,a,pow(y,.6)):mix(b,c,pow(-y,.5)),1.);}'})));
  for(const [az,el,w,h,col,i] of panels){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(i),side:THREE.DoubleSide}));const a=az*Math.PI/180,e=el*Math.PI/180;m.position.set(Math.sin(a)*Math.cos(e)*20,Math.sin(e)*20,Math.cos(a)*Math.cos(e)*20);m.lookAt(0,0,0);s.add(m)}
  const p=new THREE.PMREMGenerator(r),t=p.fromScene(s,.015,.1,100).texture;p.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});return t;
}

const TL=new THREE.TextureLoader();
// decoded off the main thread, handed to the card already unpacked
export const img=async(n,big)=>{const u=`i/${n}${big}.webp?v=2`;let t;
  try{const r=await fetch(u);if(!r.ok)throw 0;t=new THREE.Texture(await createImageBitmap(await r.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}));t.flipY=false;t.needsUpdate=true}
  catch{t=await TL.loadAsync(u)}
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};

// a photograph hung far behind the set, horizon matched to the camera height
export function backdrop(tex,{dist=60,fov=30,horizon=.56,camY=1.25,scale=1.35,gain=1,x=0}){
  const H=2*dist*Math.tan(fov*Math.PI/360)*scale,W=H*1.5;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:tex,color:new THREE.Color(gain,gain,gain),fog:false,depthWrite:false}));
  m.position.set(x,camY+H*(horizon-.5),-dist);m.renderOrder=-10;
  // wide screens see further to the sides: grow the photograph, keep its horizon where it was
  m.fit=(asp,back=10)=>{const k=Math.max(1,2*(dist+back)*Math.tan(fov*Math.PI/360)*asp*1.12/W);m.scale.setScalar(k);m.position.y=camY+H*k*(horizon-.5)};return m;
}

export function textTex(draw,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.redraw=()=>{const g=c.getContext('2d');g.clearRect(0,0,w,h);draw(g,w,h);t.needsUpdate=true};t.redraw();return t}

// drifting mist cards
export function mist(n,{w=16,h=5,z0=-12,z1=-1,y=.6,col=0x9fc3e6,op=.35,speed=.03}){
  const g=new THREE.Group();
  for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U(0),s:U(i*7.3),c:U(new THREE.Color(col)),o:U(op),m:U(new THREE.Vector2())},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform float t,s,o;uniform vec3 c;uniform vec2 m;${NOISE}void main(){vec2 p=v*vec2(3.2,1.1)+vec2(t*${speed.toFixed(3)}+s,s);float f=fbm(p+fbm(p*1.7-t*.02)*.9);f=smoothstep(.36,.85,f);float e=smoothstep(0.,.25,v.x)*smoothstep(1.,.75,v.x)*smoothstep(0.,.42,v.y)*pow(max(0.,1.-v.y),1.3)*1.7;gl_FragColor=vec4(c,f*e*o);}`}));
    m.position.set((i%2?1:-1)*i*.4,h*.5+y*.0+.02,lerp(z0,z1,n>1?i/(n-1):.5));m.renderOrder=2+i;g.add(m)}
  g.tick=t=>g.children.forEach(m=>m.material.uniforms.t.value=t);return g;
}
// small things in the air: dust, rain, breath. `mode` 0 dust, 1 rain
export function motes(n,box,{size=.02,col=0xffffff,op=.7,mode=0,fall=.05}={}){
  const g=new THREE.BufferGeometry(),p=new Float32Array(n*3),s=new Float32Array(n);
  for(let i=0;i<n;i++){p[i*3]=Math.random();p[i*3+1]=Math.random();p[i*3+2]=Math.random();s[i]=Math.random()}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('s',new THREE.BufferAttribute(s,1));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:U(0),b:U(new THREE.Vector3(...box)),z:U(size),c:U(new THREE.Color(col)),o:U(op),w:U(new THREE.Vector3()),k:U(800)},
    vertexShader:`attribute float s;uniform float t,z,k;uniform vec3 b,w;varying float a;void main(){vec3 q=position;q.y=fract(q.y-t*${fall.toFixed(3)}*(.5+s));q.x=fract(q.x+t*.006*(s-.3)+w.x*.02+sin(t*.4+s*40.)*.004);q.z=fract(q.z+w.z*.02);vec3 p=(q-.5)*b;vec4 e=modelViewMatrix*vec4(p,1.);a=(.4+.6*s)*smoothstep(0.,.12,q.y)*smoothstep(1.,.85,q.y)*smoothstep(.15,.8,-e.z);gl_PointSize=min(z*(.5+s)*k/-e.z,${mode?'90.':'26.'});gl_Position=projectionMatrix*e;}`,
    fragmentShader:mode?`varying float a;uniform vec3 c;uniform float o;void main(){vec2 p=gl_PointCoord-.5;float d=smoothstep(.035,.0,abs(p.x))*smoothstep(.5,.0,abs(p.y));gl_FragColor=vec4(c,d*a*o);}`:`varying float a;uniform vec3 c;uniform float o;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,smoothstep(.5,.05,d)*a*o);}`}));
  m.frustumCulled=false;m.tick=(t,h)=>{m.material.uniforms.t.value=t;if(h)m.material.uniforms.k.value=h};return m;
}

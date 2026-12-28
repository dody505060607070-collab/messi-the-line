import * as THREE from 'three';
import {C,clamp,lerp,ss,damp,NOISE,img,backdrop,textTex,mist,motes} from './core.js';
import {Man,Prize,Thread,ball,BR,grass,pitch,CHALK,KIT,gltf,mop} from './things.js';
import {SEASONS} from './scenes-data.js';
const v3=(x,y,z)=>new THREE.Vector3(x,y,z),U=v=>({value:v}),col=c=>new THREE.Color(c);
const TAU=Math.PI*2;
const cam=(fov,near=.1,far=200)=>new THREE.PerspectiveCamera(fov,1,near,far);
// keep the subject inside narrow screens: pull the camera back instead of cropping
const fit=(asp,want)=>asp>=want?1:want/asp;
function key(col_,i,pos,sh,box=2.4,size=2048){const l=new THREE.DirectionalLight(col_,i);l.position.set(...pos);if(sh){l.castShadow=true;l.shadow.mapSize.set(size,size);const c=l.shadow.camera;c.left=-box;c.right=box;c.top=box*1.4;c.bottom=-box;c.near=.1;c.far=40;l.shadow.bias=-.0004;l.shadow.normalBias=.012;l.shadow.radius=5}return l}
const word=(t,o={})=>textTex((g,w,h)=>{g.fillStyle=o.color||'#fff';g.font=`${o.weight||900} ${h*(o.size||.8)}px ${o.font||'"Anybody"'}`;g.fontStretch=o.stretch||'ultra-expanded';g.textAlign='center';g.textBaseline='middle';const s=typeof t==='function'?t():t;const m=g.measureText(s).width;g.save();g.translate(w/2,h*(o.y||.54));const k=Math.min(1,w*.97/m);g.scale(o.stretchTo?w*.97/m:k,o.stretchTo?1:k);g.fillText(s,0,0);g.restore()},o.w||2048,o.h||512);

/* ---------------------------------------------------------------- hero */
export function hero(X){
  const S=new THREE.Scene(),K=cam(30),o={id:'hero',scene:S,camera:K,focus:6.4,aperture:.4,grade:{exp:1.08,sat:1.0,con:1.07,bloom:.15,tint:[.99,1,1.03],lift:[.008,.014,.028],vig:1.05,ca:.05}};
  let man,th,b,gr,mi,wd,bd,dust,fill=0,idle=0,mp=v3(0,-9,0),asp=1;const tmp=v3();
  o.init=async()=>{
    const [st,gt,m]=await Promise.all([img('stadium',X.big),X.grass(),Man.load('sky',{touch:1,env:.62,photo:['p-sky','p-goldsky'],big:X.big,gain:1.0,tint:'#dfeaff'})]);man=m;S.add(m.group);o.man=man;
    S.environment=X.env('night');S.fog=new THREE.Fog('#16283d',9,46);
    bd=backdrop(st,{dist:60,fov:30,horizon:.612,camY:1.2,scale:1.5,gain:.92});S.add(bd);
    S.add(pitch(gt,{f0:7,f1:19,tint:'#93b392',line:CHALK('vXZ.y+.62-sin(vXZ.x*.18)*.12')}));
    gr=grass(X.low?14000:84000,3.6,{sz:.9,z:.6,a:'#17391f',b:'#6c9a4c',env:.55,line:CHALK('vXZ.y+.62-sin(vXZ.x*.18)*.12')});S.add(gr);
    b=ball();b.position.set(-.42,BR,.12);S.add(b);gr.u.bp.value.set(-.42,0,.12);
    S.add(key('#dbe9ff',4.4,[-4.2,6.2,-7.5],1),key('#cfe0fb',3.0,[6.5,5.6,-6.5]),key('#d5e2f2',1.55,[-2.5,3.2,7]),key('#8fb8ea',.5,[5,2,5]));
    // the name stands in the mist behind him
    wd=new THREE.Mesh(new THREE.PlaneGeometry(9.6,2.4),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{m:U(word(()=>X.t('name'))),t:U(0),g:U(0),px:U(0),f0:U(1)},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D m;uniform float t,g,px,f0;${NOISE}void main(){float a=texture2D(m,v).a;float f=fbm(v*vec2(5.,2.)+vec2(t*.05,0.));a*=smoothstep(.02,.62,v.y+(f-.5)*.9);vec3 c=mix(vec3(.80,.89,1.)*.95,vec3(1.6,.98,.25),g);gl_FragColor=vec4(c,a*.94*f0);}`}));
    wd.position.set(0,1.32,-3.6);S.add(wd);o.word=wd.material.uniforms.m.value;
    mi=mist(4,{z0:-14,z1:-2.4,y:-.35,w:22,h:3.4,op:.30});S.add(mi);
    dust=motes(X.low?120:420,[7,4,7],{size:.011,col:0xcfe4ff,op:.5,fall:.012});dust.position.y=1.6;S.add(dust);
    // the line: in from the left touchline, once round his left boot, into the ball
    const P=[[-7,.02,-.4],[-4,.016,.55],[-2.2,.016,.1],[-1.1,.016,.72],[-.2,.016,.62],[.12,.018,.16],[-.02,.03,-.16],[-.3,.05,-.2],[-.36,.075,.06],[-.18,.05,.3],[-.42,.02,.36],[-.66,.02,.2],[-.6,.03,-.02],[-.46,.05,.0]].map(a=>v3(...a));
    th=new Thread(P,{r:.0085,seg:X.low?260:620,twist:26,env:.8,bend:30});S.add(th.mesh);o.thread=th;
  };
  o.resize=a=>{asp=a;bd?.fit(a);const s=Math.min(1,a*(a<.8?.72:1.02));wd?.scale.setScalar(s*.9)};
  o.click=io=>{const h=man.hit(io.ndc,K);const q=h||v3(io.ndc.x*.8,1.2,0);man.ripple(q);X.snd.hit('gold',q.x)};
  o.update=(p,dt,t,io)=>{
    const f=fit(asp,.62),a=ss(.02,.42,p),z=ss(.46,1,p);
    const cx=lerp(lerp(.0,.34,a),-.5,z)+io.sx*.34*(1-z*.5),cy=lerp(lerp(1.18,1.92,a),.30,z)+io.sy*.12,cz=lerp(lerp(5.7*f,3.3*f,a),2.1*Math.sqrt(f),z);
    K.position.set(cx,cy,cz);K.lookAt(lerp(lerp(0,.02,a),-.4,z),lerp(lerp(1.13,1.82,a),.16,z),0);o.focus=K.position.distanceTo(tmp.set(z>.5?-.42:0,z>.5?.1:1.2,0));o.aperture=lerp(.4,1.4,Math.max(a,z));
    // touch: gold follows the pointer; with no pointer yet, a slow hand of light does it alone
    idle=io.moved<3||io.touch&&!io.down?idle+dt:0;let n=io.ndc;
    if(idle>1.6&&p<.6){n=o._n||(o._n=new THREE.Vector2());const q=v3(Math.sin(t*.83)*.26+Math.sin(t*.31)*.1,1.15+Math.sin(t*.47)*.72,.0).project(K);n.set(q.x,q.y)}
    const h=man.hit(n,K);if(h&&(io.speed>.002||idle>1.6||io.down))man.touch(h);
    X.cursor(h?1:0);
    if(io.hold>.22&&p<.9)fill=Math.min(1.12,fill+dt*.62);else fill=Math.max(-.12,fill-dt*(fill>1?.12:.34));man.u.uFill.value=fill;X.snd.amt('fill',clamp(fill));
    wd.material.uniforms.t.value=t;wd.material.uniforms.f0.value=1-a*.82;wd.material.uniforms.g.value=clamp(fill*1.4-.4);wd.position.x=-io.sx*.16;bd.position.x=-io.sx*.9;
    man.tick(dt,t,.17);mi.tick(t);dust.tick(t,X.h);io.plane(0,mp);gr.tick(t,mp);
    b.rotation.x=Math.sin(t*.4)*.05;b.rotation.y=t*.02;b.rotation.z=io.sx*.4;th.tick(dt,t,io,.05);
  };return o}

/* ------------------------------------------------------------- rosario */
export function rosario(X){
  const S=new THREE.Scene(),K=cam(40),o={id:'rosario',scene:S,camera:K,bg:0x5a4030,focus:5,aperture:.0,grade:{exp:1.06,sat:1.02,con:1.05,bloom:.15,tint:[1.05,1,.93],lift:[.03,.018,.012],vig:.8,ca:.03}};
  let kid,mx,meta,b,b2,asp=1,dust,th,kick=0,vy=0,off=v3(0,0,0),bd,floor,air=0,ph=0,slow=1,last=0;
  o.init=async()=>{
    const [t,g,m]=await Promise.all([img('rosario',X.big),gltf.loadAsync('m/kid.glb'),fetch('m/kid.json').then(r=>r.json())]);meta=m;
    bd=backdrop(t,{dist:80,fov:40,horizon:.50,camY:1.4,scale:1.2});S.add(bd);
    kid=g.scene;kid.scale.setScalar(m.scale);kid.traverse(q=>{if(q.isMesh){q.castShadow=true;q.frustumCulled=false;q.material=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false})}});
    mop(kid);mx=new THREE.AnimationMixer(kid);mx.clipAction(g.animations[0]).play();
    const G=o.g=new THREE.Group();G.add(kid);G.position.set(-.55,0,-6.5);G.rotation.y=-.25;S.add(G);
    b=ball({dirt:.9,env:.8});G.add(b);
    floor=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({color:0x1c0d07,opacity:.62}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;S.add(floor);
    const L=key('#ffb469',4.2,[-7.2,7.4,-17.5],1,4.4);L.target.position.set(.4,0,-4.2);S.add(L,L.target,key('#8fb4e0',.8,[3,5,6]));S.environment=X.env('dusk');
    dust=motes(X.low?160:620,[14,5,14],{size:.02,col:0xffc58a,op:.42,fall:.02});dust.position.set(0,2.2,-5);S.add(dust);
    th=new Thread([[-7.5,.02,-8.6],[-5.2,.02,-7.0],[-3.6,.02,-7.9],[-2.4,.02,-6.3],[-1.5,.02,-6.0],[-.6,.02,-6.6],[.6,.02,-5.8],[1.7,.02,-6.3],[2.4,.02,-5.1],[1.9,.02,-3.9],[2.4,.02,-2.6],[2.0,.02,-1.0]].map(a=>v3(...a)),{r:.011,twist:16,bend:6,env:.9});S.add(th.mesh);
  };
  o.resize=a=>{asp=a;bd?.fit(a,4)};
  o.click=()=>{vy=3.1;X.snd.hit('kick',-.4)};
  o.update=(p,dt,t,io)=>{
    const f=fit(asp,1.0);K.position.set(io.sx*.35,1.4+io.sy*.1,lerp(.3,-.5,p)*1);K.fov=lerp(40,36,p)*Math.min(1.25,f);K.updateProjectionMatrix();K.lookAt(lerp(.1,-.25,p)+(asp<.8?-1.6:0),lerp(.35,.1,p),-20);bd.position.x=-io.sx*1.2;
    slow=damp(slow,io.hold>.2?.16:1,4,dt);X.snd.amt('slow',1-slow);ph+=dt*slow;const tt=ph%meta.T;
    mx.setTime(ph%meta.loop);const g=9.81;let y=meta.ball[1]+g*meta.T/2*tt-g*tt*tt/2;
    if(vy!==0||air>0){air=Math.max(0,air+vy*dt*slow);vy-=g*dt*slow*.6;if(air<=0&&vy<0){air=0;vy=0}}
    if(tt<last)X.snd.hit('touch',-.3,.5);last=tt;
    b.position.set(meta.ball[0],y+air,meta.ball[2]);b.rotation.x-=dt*slow*3.2;
    dust.material.uniforms.w.value.x+=io.vx*.6;dust.tick(t,X.h);th.u.head.value=ss(.05,.9,p);th.tick(dt,t,io,.5);
  };return o}

/* ----------------------------------------------- the wall: he grows up */
export function wall(X){
  const S=new THREE.Scene(),K=cam(30),o={id:'wall',scene:S,camera:K,bg:0x6b5140,focus:5,aperture:0,grade:{exp:.86,sat:.78,con:1.1,bloom:.1,tint:[1.0,1,1.0],lift:[.018,.012,.012],vig:.95,ca:.03}};
  let kid,mx,meta,asp=1,L,th,mk,grow=0,chips,dust,bump=0;
  o.init=async()=>{
    const [t,g,m]=await Promise.all([img('wall',X.big),gltf.loadAsync('m/kid.glb'),fetch('m/kid.json').then(r=>r.json())]);meta=m;S.environment=X.env('dusk');
    const W=6.6,H=4.4,wl=new THREE.Mesh(new THREE.PlaneGeometry(W,H,1,1),new THREE.MeshStandardMaterial({map:t,roughness:.95,bumpMap:t,bumpScale:3.5,envMapIntensity:.55}));wl.position.y=H*.5-.36;wl.receiveShadow=true;S.add(wl);
    kid=g.scene;kid.traverse(q=>{if(q.isMesh){q.castShadow=true;q.frustumCulled=false;q.material=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false})}});
    mop(kid);mx=new THREE.AnimationMixer(kid);mx.clipAction(g.animations[0]).play();kid.rotation.y=2.5;S.add(kid);
    L=key('#ffcf9c',3.4,[-3.4,2.0,6.5],1,2.6);L.shadow.radius=3;S.add(L,L.target,key('#87aede',.5,[4,3,5]));
    // chalk marks: 1.27 m at nine, 1.32 at eleven, 1.70 now
    mk=new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{m:U(textTex((q,w,h)=>{q.strokeStyle=q.fillStyle='#fff';q.lineCap='round';const Y=y=>h-(y/2.2)*h;for(let i=0;i<=20;i++){const y=i/10,l=i%10==0?.14:i%5==0?.1:.055;q.lineWidth=i%5?4:7;q.beginPath();q.moveTo(w*.5,Y(y));q.lineTo(w*(.5+l),Y(y)+Math.sin(i*9)*2);q.stroke()}
      for(const[y,s]of[[1.27,'1.27'],[1.32,'1.32'],[1.70,'1.70']]){q.lineWidth=11;q.beginPath();q.moveTo(w*.14,Y(y)+3);q.lineTo(w*.5,Y(y));q.stroke();q.font=`800 ${s=='1.32'?52:s=='1.27'?92:118}px "Anybody"`;q.textAlign='left';if(s!='1.32')q.fillText(s,w*.14,Y(y)+(s=='1.27'?104:-26))}},1600,1600)),h:U(0)},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D m;uniform float h;${NOISE}void main(){float a=texture2D(m,v).a;float g=smoothstep(.28,.62,n2(v*420.)*.55+fbm(v*70.)*.7);a*=g*smoothstep(h+.01,h-.01,v.y);gl_FragColor=vec4(vec3(.97,.96,.92),a*.95);}`}));
    mk.position.set(.95,1.1,.012);S.add(mk);
    th=new Thread([[.95,-.4,.05],[.93,.1,.03],[.97,.5,.03],[.94,.9,.035],[.965,1.27,.03],[.95,1.5,.035],[.955,1.7,.03],[.99,1.9,.05],[.9,2.4,.08],[1.05,3.2,.1],[1.0,4.6,.1]].map(a=>v3(...a)),{r:.0085,twist:24,bend:22,seg:360});S.add(th.mesh);
    dust=motes(X.low?80:260,[5,4,4],{size:.012,col:0xffd2a0,op:.4,fall:.03});dust.position.set(0,1.6,2);S.add(dust);
  };
  o.resize=a=>{asp=a};
  o.click=()=>{bump=1;X.snd.hit('chalk',.2)};
  o.update=(p,dt,t,io)=>{
    const f=fit(asp,1.15);const g=ss(.30,.78,p)+(io.hold>.2?.0:0);grow=damp(grow,clamp(g+(io.hold>.2?.18:0)),5,dt);
    K.position.set(lerp(.15,.35,p)+io.sx*.25,lerp(1.05,1.2,p)+io.sy*.1,lerp(4.7,4.2,p)*f);K.lookAt((asp<.8?.75:.12),lerp(1.12,1.22,p),0);
    const s=lerp(meta.scale,1.006,grow);kid.scale.setScalar(s);kid.position.set(.1,0,1.05);mx.setTime(meta.T*.5+Math.sin(t*1.3)*.05);
    L.position.set(-3.0+io.sx*1.1,2.0,6.5);L.target.position.set(0,2.0+.30+io.sy*.12,0);bump=Math.max(0,bump-dt*2);
    mk.material.uniforms.h.value=ss(.02,.30,p)*.60+grow*.42;th.u.head.value=ss(.0,.3,p)*.42+grow*.58;th.tick(dt,t,io,.12);dust.tick(t,X.h);dust.material.uniforms.o.value=.4+bump;
  };return o}

/* -------------------------------------------------------------- napkin */
export function napkin(X){
  const S=new THREE.Scene(),K=new THREE.OrthographicCamera(-1,1,1,-1,.1,10),o={id:'napkin',scene:S,camera:K,bg:0x9aa0a8,focus:5,aperture:0,grade:{exp:.98,sat:.86,con:1.05,bloom:.1,tint:[.98,1,1.04],lift:[.012,.016,.022],vig:.8,ca:.02}};K.position.z=5;
  let q,asp=1,blot=0,hx=0,ink;
  // handwriting of our own, as strokes on a unit square: "14 · 12 · 2000" and a long looped yes-line
  const D={1:[[.2,.25],[.5,0],[.5,1]],4:[[.62,0],[.05,.68],[.85,.62],null,[.6,.38],[.56,1.05]],2:[[.05,.24],[.3,0],[.72,.08],[.66,.42],[.05,.98],[.85,.92]],0:[[.5,0],[.12,.25],[.1,.75],[.48,1],[.86,.72],[.82,.22],[.5,0]]};
  const lines=[];{let x=.13;const put=(d,s=.082)=>{let cur=[];for(const pt of D[d]){if(!pt){lines.push(cur);cur=[];continue}cur.push([x+pt[0]*s,.30+pt[1]*s*2.0+Math.sin(x*40)*.006])}lines.push(cur);x+=s*1.12};const dot=()=>{lines.push([[x+.006,.385],[x+.018,.387]]);x+=.036};put(1);put(4);dot();put(1);put(2);dot();put(2);put(0);put(0);put(0)}
  const sm=l=>{if(l.length<3)return l;const c=new THREE.CatmullRomCurve3(l.map(a=>v3(a[0],a[1],0)),false,'catmullrom',.5);return c.getPoints(l.length*9).map(a=>[a.x,a.y])};
  const tail=[];for(let i=0;i<=150;i++){const k=i/150;tail.push([.10+k*.80+Math.sin(k*30)*.058*(1-k*.4),.70+Math.cos(k*30)*.05*(1-k*.5)-Math.sin(k*3.1)*.03])}
  const all=[...lines.map(sm),tail];let tot=0;const len=all.map(l=>{let s=0;for(let i=1;i<l.length;i++)s+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);tot+=s+.03;return s+.03});
  let lastH=-1;const drawInk=h=>{const c=ink.image,g=c.getContext('2d'),W=c.width;g.clearRect(0,0,W,W);let left=h*tot;g.lineCap=g.lineJoin='round';o.tip=null;
    all.forEach((l,k)=>{if(left<=0)return;let s=0;for(let i=1;i<l.length&&s<left;i++){const a=l[i-1],b=l[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);s+=d;const v=d/(1/60);g.strokeStyle='rgba(22,46,150,.93)';g.lineWidth=(12.5-Math.min(4,v*4)+Math.sin(i*1.7+k)*1.1)*(k==all.length-1?1.05:1);g.beginPath();g.moveTo(a[0]*W,a[1]*W);g.lineTo(b[0]*W,b[1]*W);g.stroke();o.tip=b}left-=len[k]});ink.needsUpdate=true};
  o.init=async()=>{
    const t=await img('napkin',X.big);ink=textTex(()=>{},1400,1400);ink.colorSpace=THREE.NoColorSpace;
    // homography: photo pixel -> napkin square
    const s=[[237/1200,278/800],[783/1200,236/800],[1030/1200,620/800],[172/1200,707/800]],d=[[0,0],[1,0],[1,1],[0,1]],A=[],B=[];for(let i=0;i<4;i++){const[x,y]=s[i],[u,v]=d[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);B.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);B.push(v)}
    for(let i=0;i<8;i++){let m=i;for(let j=i+1;j<8;j++)if(Math.abs(A[j][i])>Math.abs(A[m][i]))m=j;[A[i],A[m]]=[A[m],A[i]];[B[i],B[m]]=[B[m],B[i]];for(let j=i+1;j<8;j++){const f=A[j][i]/A[i][i];for(let k=i;k<8;k++)A[j][k]-=f*A[i][k];B[j]-=f*B[i]}}
    const h=Array(8);for(let i=7;i>=0;i--){let z=B[i];for(let k=i+1;k<8;k++)z-=A[i][k]*h[k];h[i]=z/A[i][i]}
    q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthWrite:false,uniforms:{m:U(t),k:U(ink),H:U(new THREE.Matrix3().set(...h,1)),c:U(new THREE.Vector3(.5,.5,1)),a:U(1),l:U(new THREE.Vector2()),b:U(new THREE.Vector3(.5,.5,0)),t:U(0)},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 v;uniform sampler2D m,k;uniform mat3 H;uniform vec3 c,b;uniform float a,t;uniform vec2 l;${NOISE}
      void main(){vec2 p=(v-.5)*vec2(a,1.)/1.5;p.x*=1.;vec2 u=vec2(p.x,p.y*1.5)/c.z+vec2(c.x,1.-c.y);vec2 ph=vec2(u.x,1.-u.y);
      vec3 q=H*vec3(ph,1.);vec2 n=q.xy/q.z;vec3 col;float bl=smoothstep(.0,.5,abs(ph.y-.55)-.12)*.006;col=texture2D(m,u).rgb*.4+(texture2D(m,u+vec2(bl,0)).rgb+texture2D(m,u-vec2(bl,0)).rgb+texture2D(m,u+vec2(0,bl)).rgb+texture2D(m,u-vec2(0,bl)).rgb)*.15;
      float inn=step(0.,n.x)*step(n.x,1.)*step(0.,n.y)*step(n.y,1.);vec2 w=n+vec2(n2(n*180.)-.5,n2(n*180.+9.)-.5)*.0032;float i=texture2D(k,vec2(w.x,1.-w.y)).a*inn;
      float d=length((n-b.xy)*vec2(1.,1.))+(fbm(n*26.)-.5)*.05;float bt=smoothstep(b.z*.09,b.z*.09-.018,d)*step(.001,b.z)*inn;i=max(i,bt*.92);
      float lum=dot(col,vec3(.33));col=mix(col,vec3(.028,.055,.36)*(.35+lum*.9),i*(.80+.2*n2(n*300.)));
      vec2 lp=v-vec2(.5)-l*.42;float li=exp(-dot(lp*vec2(a,1.),lp*vec2(a,1.))*2.2);col*=mix(.62,1.22,li);gl_FragColor=vec4(col,1.);}`}));q.frustumCulled=false;S.add(q);
  };
  o.resize=a=>{asp=a};
  o.click=io=>{const u=q.material.uniforms;const pt=new THREE.Vector3(((io.ndc.x*.5)*asp/1.5)/u.c.value.z+u.c.value.x,1-((io.ndc.y*.5)/u.c.value.z+1-u.c.value.y),1).applyMatrix3(u.H.value);u.b.value.set(pt.x/pt.z,pt.y/pt.z,.001);blot=1;X.snd.hit('ink')};
  o.update=(p,dt,t,io)=>{const u=q.material.uniforms,h=ss(.14,.80,p);if(Math.abs(h-lastH)>.0008){if(h>lastH&&h<1&&Math.random()<.3)X.snd.hit('pen',0,.4);drawInk(h);lastH=h}
    hx=damp(hx,io.hold>.2?1:0,3,dt);const z=(lerp(asp<1.5?1.05*Math.max(1,1.5/asp*.62):asp/1.5*1.02,asp<1?1.5/asp*.98:asp/1.5*1.38,ss(0,.9,p)))*(1+hx*.7);
    const cx=lerp(.52,.49,p),cy=lerp(.52,.60,p);u.c.value.set(clamp(cx+io.sx*.02,asp/3/z,1-asp/3/z),clamp(cy-io.sy*.02,.5/z,1-.5/z),z);u.a.value=asp;u.l.value.set(io.sx,io.sy);u.t.value=t;
    if(blot){u.b.value.z=Math.min(1,u.b.value.z+dt*1.6)}};
  return o}

/* ----------------------------------------------------------- barcelona */

export function barca(X){
  const S=new THREE.Scene(),K=cam(34),o={id:'barca',scene:S,camera:K,bg:0x070d1a,focus:7,aperture:.55,grade:{exp:1.08,sat:1.12,con:1.08,bloom:.2,tint:[1,.98,1.05],lift:[.012,.006,.022],vig:1,ca:.06}};
  const GAP=3.1,L=GAP*16;let pts,mats=[],man,asp=1,th,dir=1,u,shake=0,fr=[],pull=0;
  o.init=async()=>{
    const names=['r-masia','tunnel','r-campnou','crowd','r-night'];const [mm,...T]=await Promise.all([Man.load('rest',{kit:'bar',env:.7,photo:['p-bar'],big:X.big,gain:.95,tint:'#dcdcff'}),...names.map(n=>img(n,X.big))]);man=mm;S.add(man.group);S.environment=X.env('barca');S.fog=new THREE.Fog('#070d1a',9,30);
    S.add(key('#ffd9e0',2.2,[-5,5,-4]),key('#7fa6ff',3,[6,5,-5],0),key('#c8d8ff',.7,[1,4,7]));
    // frames: [season index, z, height, photo, y]
    [[.2,-3.2,3.2,0,1.9],[2.1,-7,2.2,2,3.5],[3.7,-2.2,1.5,1,1.0],[5.6,-5.2,4.6,1,2.7],[7.4,-9,5.4,3,4.2],[8.7,-2.0,1.3,2,2.5],[10.2,-4.2,3.0,2,1.8],[12,-7.5,4.2,4,3.2],[13.6,-2.4,1.7,0,1.2],[15,-5.4,4.4,3,2.8]].forEach(([s,z,h,i,y],k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(h*1.5,h,1,1),new THREE.ShaderMaterial({transparent:true,uniforms:{m:U(T[i]),t:U(0),o:U(0),f:U(clamp((-z-2)/12)),r:U(0)},vertexShader:'varying vec2 v;uniform float t;void main(){v=uv;vec3 p=position;p.z+=sin(uv.x*3.+t)*.03;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader:`varying vec2 v;uniform sampler2D m;uniform float o,f,r;${NOISE}void main(){vec2 u=(v-.5)*.84+.5+vec2(o*.07,0.);vec3 c=texture2D(m,u).rgb;float e=min(min(v.x*1.5,(1.-v.x)*1.5),min(v.y,1.-v.y));float n=fbm(v*vec2(24.,16.))*.018;float a=smoothstep(.0,.006,e-n);float ln=smoothstep(.008,.003,abs(e-n-.004));c=mix(c,vec3(.95),ln*.8);c*=mix(1.,.45,f)*(1.-r);gl_FragColor=vec4(c,a*(1.-r));}`}));m.position.set(s*GAP,y,z);m.userData.z=z;S.add(m);fr.push(m);
        const rf=m.clone();rf.material=m.material.clone();rf.material.uniforms.m.value=T[i];rf.material.fragmentShader=rf.material.fragmentShader.replace('gl_FragColor=vec4(c,a);','gl_FragColor=vec4(c*.55,a*.30*smoothstep(.0,.9,1.-v.y));');rf.scale.y=-1;rf.position.y=-y;S.add(rf);fr.push(rf)});
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(140,40),new THREE.MeshStandardMaterial({color:0x0a1222,roughness:.32,metalness:.3,transparent:true,opacity:.80,envMapIntensity:.5}));fl.rotation.x=-Math.PI/2;fl.position.set(L/2,0,-4);S.add(fl);
    // every goal is one light. columns first, then the number they add up to
    const N=672,g=new THREE.InstancedBufferGeometry().copy(new THREE.IcosahedronGeometry(.036,X.low?1:2)),a=new Float32Array(N*3),b=new Float32Array(N*3),s=new Float32Array(N*2);let i=0;
    const cv=document.createElement('canvas');cv.width=300;cv.height=110;const q=cv.getContext('2d');q.font='900 118px "Anybody"';q.fontStretch='expanded';q.textAlign='center';q.textBaseline='middle';q.fillText('672',150,60,292);const id=q.getImageData(0,0,300,110).data,cand=[];for(let y=0;y<110;y++)for(let x=0;x<300;x++)if(id[(y*300+x)*4+3]>128)cand.push([x,y]);
    // blue-noise pick of 672 places inside the digits
    const pick=[];let rad=6.2;while(pick.length<N){const c=cand[Math.random()*cand.length|0];let ok=1;for(const z of pick)if((z[0]-c[0])**2+(z[1]-c[1])**2<rad*rad){ok=0;break}if(ok)pick.push(c);else rad*=.9992}
    pick.sort((m,n)=>m[0]-n[0]);
    SEASONS.forEach(([_,n],k)=>{for(let j=0;j<n;j++,i++){const c=j%5,r=j/5|0;a.set([k*GAP-.18+c*.09,.045+r*.088,.35+(c%2)*.02],i*3);b.set([L+GAP*.35+(pick[i][0]-150)*.0178,1.55-(pick[i][1]-55)*.0178,.2+Math.random()*.06],i*3);s.set([Math.random(),k],i*2)}});
    g.setAttribute('a',new THREE.InstancedBufferAttribute(a,3));g.setAttribute('b',new THREE.InstancedBufferAttribute(b,3));g.setAttribute('s',new THREE.InstancedBufferAttribute(s,2));g.instanceCount=N;
    u={cx:U(0),mo:U(0),t:U(0),sh:U(0),mp:U(v3(0,-9,0)),dir:U(1),hd:U(0)};
    const V=(f)=>`attribute vec3 a,b;attribute vec2 s;uniform float cx,mo,t,sh,dir,hd;uniform vec3 mp;varying float vb;varying vec3 vn;void main(){vec3 A=a,B=b;
      float k=clamp((cx-a.x+3.6)*.42-s.x*.75,0.,1.);float fall=k*k;float y=mix(7.5+s.x*4.,A.y,min(1.,fall*1.02));float bn=k>=1.?0.:0.;A.y=y;A.x+=(1.-k)*sin(s.x*40.+t)*.15;
      float m=clamp(mo*1.7-s.x*.7,0.,1.);m=m*m*(3.-2.*m);vec3 p=mix(A,B,m);p.y+=sin(m*3.1416)*(1.2+s.x*1.8);p.z+=sin(m*3.1416)*(s.x-.5)*3.;
      p.xy+=vec2(sin(t*9.+s.x*90.),cos(t*11.+s.x*70.))*sh*.12;vec2 d=p.xy-mp.xy;float e=exp(-dot(d,d)*7.);p.xy+=normalize(d+.0001)*e*.16;p.z+=e*.3;
      p.y*=${f};vb=(.55+.45*sin(t*2.+s.x*60.))*(k<1.?1.5:1.)+e*2.+hd;vn=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p+position*(1.+e*.5)*step(.01,k),1.);}`;
    const F=x=>`varying float vb;varying vec3 vn;void main(){float f=.5+.5*max(0.,normalize(vn).z);gl_FragColor=vec4(vec3(.80,.91,1.)*vb*f*${x},${x=='1.5'?'1.':'.3'});}`;
    pts=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,vertexShader:V('1.'),fragmentShader:F('1.5')}));pts.frustumCulled=false;S.add(pts);
    const rf=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,vertexShader:V('-1.'),fragmentShader:F('.5'),transparent:true,side:THREE.BackSide}));rf.frustumCulled=false;rf.renderOrder=-1;S.add(rf);
    SEASONS.forEach(([n,g_],k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.75),new THREE.MeshBasicMaterial({map:textTex((q,w,h)=>{q.fillStyle='#F6F8FA';q.textAlign='center';q.font=`800 ${h*.46}px "Anybody"`;q.fontStretch='expanded';q.fillText(g_,w/2,h*.45);q.font=`500 ${h*.2}px "Archivo"`;q.fillStyle='rgba(200,220,245,.85)';q.fillText(n,w/2,h*.76)},512,256),transparent:true,depthWrite:false,fog:false}));m.position.set(k*GAP,.045+Math.ceil(g_/5)*.088+.42,.36);S.add(m);mats.push(m)});
    th=new Thread(Array.from({length:46},(_,i)=>{const k=i/45;return v3(-6+k*(L+9),.55+Math.sin(k*23)*.42+Math.sin(k*61)*.12,-.9+Math.cos(k*31)*.5)}),{r:.016,seg:X.low?700:1500,twist:14,bend:7,env:.9,rad:6});S.add(th.mesh);
  };
  o.resize=a=>{asp=a};
  o.click=()=>{shake=1;X.snd.hit('lights')};
  o.update=(p,dt,t,io)=>{
    pull=damp(pull,io.hold>.2?1:0,3,dt);const f=fit(asp,1.35),x=lerp(-6,L+GAP*.35,ss(-.12,1.02,clamp(p/.86))),e=ss(.80,.97,p);
    K.position.set(x+io.sx*.3,lerp(1.35,1.45,e)+io.sy*.12,(lerp(6.3,7.4,e)+pull*3.2)*lerp(1,f,.75));K.lookAt(x+io.sx*.1,lerp(1.6,1.5,e)+pull*.6,0);o.focus=K.position.z-.3;
    man.group.position.set(x+lerp(2.9,4.4,e)*Math.min(1,asp/1.2)+Math.sin(t*.2)*.02,0,-1.5);man.group.rotation.y=Math.PI-.35;man.tick(dt,t);man.group.visible=asp>.8&&e<.9;
    u.cx.value=x+1.2;u.mo.value=e;u.t.value=t;u.hd.value=pull*.8;shake=Math.max(0,shake-dt*1.4);u.sh.value=shake;io.plane2(.35,u.mp.value);
    for(const m of mats)m.material.opacity=(1-ss(.0,.35,e))*ss(4.6,2.4,Math.abs(m.position.x-x));for(const m of fr){m.material.uniforms.t.value=t+m.position.x;m.material.uniforms.r.value=e*.86;m.material.uniforms.o.value=clamp((m.position.x-x)/8,-1,1)}
    th.u.head.value=clamp((x+9)/(L+9));th.tick(dt,t,io,.35)};return o}

/* ------------------------------------------------------------- dribble */
export function dribble(X){
  const S=new THREE.Scene(),K=cam(34),o={id:'dribble',scene:S,camera:K,bg:0x12301c,focus:16,aperture:0,grade:{exp:1.05,sat:.86,con:1.08,bloom:.12,tint:[1,1,1.05],lift:[.004,.012,.014],vig:1.1,ca:.02}};
  const GZ=-7.4,DEF=[[-1.5,-.2],[1.6,-1.6],[-.7,-3.1],[1.2,-4.6]];let b,men=[],me,keeper,asp=1,path=[],th,net,state='wait',vel=v3(),grab=false,tgt=v3(),T0=0,msg=0,ring,len=0,nets,slowm=1,wob=0;const st=v3(0,BR*1.75,2.7);
  o.home=()=>{b.position.copy(st);path=[st.clone().setY(.03)];len=0;state='wait';vel.set(0,0,0);th.mesh.visible=false;DEF.forEach((d,i)=>men[i].position.set(d[0],0,d[1]));o.done=false};
  o.init=async()=>{
    const [gt,m]=await Promise.all([X.grass(),Man.load('rest',{kit:'sta',env:.4,stone:.75})]);S.environment=X.env('night');
    S.add(pitch(gt,{size:44,fade:false,tint:'#a3b7a0',env:.7,line:CHALK('abs(vXZ.y+7.4)')+CHALK('max(abs(vXZ.x)-3.0,abs(vXZ.y+7.4)-1.6)')+CHALK('max(abs(vXZ.x)-6.4,abs(vXZ.y+7.4)-4.6)')+CHALK('length(vXZ-vec2(0.,-4.6))-.05')+CHALK('length(vXZ-vec2(0.,-4.6))-2.9+step(vXZ.y,-2.76)*9.')+CHALK('length(vXZ-vec2(0.,6.2))-3.4')}));
    const G=m.mesh.geometry;for(let i=0;i<5;i++){const q=new THREE.Mesh(G,m.mat);q.castShadow=true;q.position.set(...(i<4?[DEF[i][0],0,DEF[i][1]]:[0,0,GZ+.35]));S.add(q);if(i<4)men.push(q);else keeper=q}
    b=ball({env:.9});b.scale.setScalar(1.75);S.add(b);const L=key('#e8f1ff',3.3,[-7,9,-4],1,12,X.low?1024:2048);L.shadow.radius=2;S.add(L,key('#bcd4ff',1.5,[8,8,-8]),key('#bcd4ff',.8,[3,9,9]));
    // goal: posts and a net that takes the ball
    const pm=new THREE.MeshStandardMaterial({color:0xf4f7fa,roughness:.35});const bar=(x,y,z,l,ax)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,l,12),pm);if(ax)q.rotation.z=Math.PI/2;q.position.set(x,y,z);q.castShadow=true;S.add(q)};bar(-1.9,.7,GZ,1.4);bar(1.9,.7,GZ,1.4);bar(0,1.4,GZ,3.9,1);
    nets=new THREE.Mesh(new THREE.PlaneGeometry(3.8,1.9,38,19),new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,uniforms:{h:U(new THREE.Vector3(0,0,0)),t:U(0)},vertexShader:'varying vec2 v;uniform vec3 h;uniform float t;void main(){v=uv;vec3 p=position;float k=sin(uv.x*3.1416);p.z=-k*.12*0.;float d=distance(vec2(uv.x*3.8-1.9,uv.y),vec2(h.x,.35));p.z-=h.z*exp(-d*d*2.2)*.75+sin(t*18.-d*7.)*h.z*.1*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying vec2 v;void main(){vec2 g=abs(fract(v*vec2(38.,19.))-.5);float l=smoothstep(.40,.47,max(g.x,g.y));gl_FragColor=vec4(vec3(.92,.96,1.),l*.75);}'}));nets.position.set(0,.68,GZ-.72);nets.rotation.x=-.72;S.add(nets);
    th=new Thread([st,st.clone().add(v3(0,0,-.1))],{r:.03,seg:10,twist:7,rad:6,bend:2});S.add(th.mesh);
    ring=new THREE.Mesh(new THREE.RingGeometry(.36,.395,56),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}));ring.rotation.x=-Math.PI/2;S.add(ring);o.home();
  };
  o.resize=a=>{asp=a};
  o.grab=io=>{if(state==='goal'||state==='lost'){if(msg<.9)return true;o.home()}if(state==='shot')return true;io.plane(0,tgt);if(tgt.distanceTo(b.position)<(io.touch?1.5:1.1)){grab=true;state='run';if(path.length<2)T0=performance.now();return true}return false};
  o.click=io=>o.grab(io);
  o.release=()=>{if(!grab)return;grab=false;if(state!=='run')return;const near=b.position.z<-2.6;if(near||vel.length()>3.2){state='shot';const d=vel.lengthSq()>.6?vel.clone().normalize():v3(-b.position.x*.12,0,-1).normalize();const at=(GZ-b.position.z)/Math.min(-.2,d.z);const gx=clamp(b.position.x+d.x*at,-2.6,2.6);vel.set((gx-b.position.x),0,GZ-b.position.z).normalize().multiplyScalar(15);X.snd.hit('kick',b.position.x*.2)}else state='idle'};
  o.update=(p,dt,t,io)=>{
    const f=fit(asp,1.05);K.position.set(io.sx*.5,17.4*Math.pow(f,.72),7.6);K.lookAt(io.sx*.2,0,-2.35);
    slowm=damp(slowm,io.hold>.35&&!grab?.25:1,5,dt);const D=Math.min(dt,.033)*slowm;const old=b.position.clone();msg+=dt;
    if(grab){io.plane(0,tgt);const d=tgt.clone().setY(BR*1.75).sub(b.position);const s=Math.min(d.length()*9,7.4);if(d.length()>.001)vel.lerp(d.normalize().multiplyScalar(s),1-Math.exp(-14*D));}
    else if(state!=='shot')vel.multiplyScalar(Math.exp(-2.6*D));
    b.position.addScaledVector(vel,D);b.position.x=clamp(b.position.x,-6.8,6.8);b.position.z=Math.min(b.position.z,4);const mv=b.position.clone().sub(old),l=mv.length();if(l>1e-5)b.rotateOnWorldAxis(v3(mv.z,0,-mv.x).normalize(),l/BR);
    if(state!=='wait'){const q=path[path.length-1];if(b.position.distanceTo(q)>.2&&path.length<400){len+=b.position.distanceTo(q);path.push(b.position.clone().setY(.03));if(path.length>2){th.o.seg=Math.min(500,path.length*5);th.set(path);th.mesh.visible=true}if(l/D>3&&Math.random()<.22)X.snd.hit('touch',b.position.x*.15,.4)}}
    // defenders press the ball, each a little late
    men.forEach((m,i)=>{const go=state==='run'||state==='idle';const d=b.position.clone().sub(m.position).setY(0),L=d.length();const base=DEF[i];if(go&&L<2.7){const lead=b.position.clone().addScaledVector(vel,.16+.04*i);const q=lead.sub(m.position).setY(0);m.position.addScaledVector(q.normalize(),(2.1+i*.2)*D)}else m.position.lerp(v3(base[0]+Math.sin(t*.8+i*2)*.7,0,base[1]),1-Math.exp(-1.2*D));
      const a=Math.atan2(b.position.x-m.position.x,b.position.z-m.position.z);m.rotation.y+=Math.atan2(Math.sin(a-m.rotation.y),Math.cos(a-m.rotation.y))*Math.min(1,D*7);m.position.y=0;if(go&&L<.34){state='lost';grab=false;msg=0;vel.set((Math.random()-.5)*5,0,4);X.snd.hit('thud');X.say('dr_lost')}});
    if(grab&&state==='run'&&b.position.z<GZ+1.5)o.release();// close enough: the foot lets go by itself
    const kx=clamp(state==='shot'?b.position.x*.55:b.position.x*.32,-1.35,1.35);keeper.position.x=damp(keeper.position.x,kx,state==='shot'?2.6:3,D);keeper.rotation.y=0;
    if(state==='shot'&&b.position.z<GZ+.5&&Math.abs(b.position.x-keeper.position.x)<.30&&!o.saved){state='lost';msg=0;vel.set(vel.x*.3,0,6);X.snd.hit('thud');X.say('dr_save')}
    if(state==='shot'&&b.position.z<GZ-.4){if(Math.abs(b.position.x)<1.85){state='goal';msg=0;nets.material.uniforms.h.value.set(b.position.x,0,1);vel.multiplyScalar(.06);X.snd.hit('net',b.position.x*.2);X.snd.hit('roar');X.say('dr_goal',Math.max(6,Math.round(len*1.6)));X.keep(path)}else{state='lost';msg=0;X.say('dr_wide');X.snd.hit('ooh')}}
    if(state==='goal'){b.position.z=Math.max(b.position.z,GZ-.62)}if(state==='lost'&&msg>2.6)o.home();
    const nh=nets.material.uniforms.h.value;nh.z*=Math.exp(-1.8*dt);nets.material.uniforms.t.value=t;
    ring.position.set(b.position.x,.02,b.position.z);const k=(t*.8)%1;ring.scale.setScalar(state==='wait'?1+k*1.4:1);ring.material.opacity=state==='wait'?(1-k):grab?.5:0;X.cursor(io.plane(0,tgt)&&tgt.distanceTo(b.position)<1?2:0);o.busy=grab;
    th.tick(dt,t,null)};return o}

/* -------------------------------------------------------------- losses */
export function losses(X){
  const S=new THREE.Scene(),K=cam(28),o={id:'losses',scene:S,camera:K,bg:0x07090c,focus:7,aperture:.4,grade:{exp:1.55,sat:.08,con:1.12,bloom:.16,tint:[.95,1,1.05],lift:[.004,.006,.009],vig:1.35,ca:.03,grain:.085}};
  let man,rain,lamps=[],asp=1,th,th2,gr,flash=0,drop,umb=0,spl;
  o.init=async()=>{
    const [gt,m]=await Promise.all([X.grass(),Man.load('bow',{env:.35,photo:['p-bow'],big:X.big})]);man=m;man.group.rotation.y=Math.PI-.38;S.add(man.group);S.environment=X.env('loss');S.fog=new THREE.Fog('#0a0d12',6,24);
    S.add(pitch(gt,{f0:5,f1:16,tint:'#46505a',env:.8}));gr=grass(X.low?6000:26000,3.2,{a:'#1b221f',b:'#5b665f',env:.8});S.add(gr);
    [[-6.2,5.4,-9],[-2.3,6.4,-12],[2.4,6.4,-12],[6.4,5.4,-9]].forEach((q,i)=>{const g=new THREE.Group();for(let a=0;a<4;a++)for(let b=0;b<3;b++){const c=new THREE.Mesh(new THREE.CircleGeometry(.13,16),new THREE.MeshBasicMaterial({color:0xffffff,fog:false}));c.position.set((a-1.5)*.36,(b-1)*.36,0);g.add(c)}g.position.set(...q);g.lookAt(0,1,3);
      const l=new THREE.SpotLight('#dfeaf7',120,30,.62,.7,1.7);l.position.set(...q);l.target.position.set(0,.8,0);if(i==1||i==2){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0006;l.shadow.normalBias=.02}
      const cone=new THREE.Mesh(new THREE.ConeGeometry(2.6,13,32,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{o:U(1)},vertexShader:'varying vec2 v;varying vec3 n;void main(){v=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;varying vec3 n;uniform float o;void main(){float f=pow(abs(normalize(n).z),2.4);gl_FragColor=vec4(vec3(.8,.9,1.)*f*pow(max(0.,v.y),2.6)*.20*o,1.);}'}));
      cone.position.copy(l.position).lerp(v3(0,.5,0),.46);cone.quaternion.setFromUnitVectors(v3(0,1,0),l.position.clone().normalize());S.add(g,l,l.target,cone);lamps.push({g,l,cone,on:1})});
    S.add(key('#93a9c4',.28,[1,3,6]));
    rain=motes(X.low?500:1700,[9,8,9],{size:.10,col:0xc4d6ea,op:.34,mode:1,fall:1.05});rain.position.y=3.6;S.add(rain);
    // the line, broken: two ends that fell
    th=new Thread([[-5,.02,1.4],[-3.2,.02,.9],[-2,.02,1.3],[-1.3,.05,.8],[-.95,.14,.6],[-.80,.10,.5],[-.72,.03,.46]].map(a=>v3(...a)),{r:.011,twist:18,seg:220});th2=new Thread([[-.30,.03,.52],[-.2,.12,.6],[.02,.15,.72],[.3,.05,.62],[.7,.02,.9],[1.4,.02,.5],[2.6,.02,1.1],[5,.02,.8]].map(a=>v3(...a)),{r:.011,twist:18,seg:220});S.add(th.mesh,th2.mesh);
  };
  o.resize=a=>{asp=a};
  o.click=()=>{flash=1;X.snd.hit('thunder')};
  o.update=(p,dt,t,io)=>{
    const f=fit(asp,.95);const d=X.rtl?-1:1;K.position.set(d*lerp(.9,.35,p)+io.sx*.3,lerp(1.0,1.32,p)+io.sy*.1,lerp(6.4,7.8,p)*f);K.lookAt(asp>.95?d*lerp(1.45,1.35,p):0,asp>.95?1.02:.86,0);
    flash=Math.max(0,flash-dt*2.2);const still=umb=damp(umb,io.hold>.2?1:0,3,dt);
    const n=[.24,.40,.56,.72];lamps.forEach((q,i)=>{const off=p>n[i];const w=off?0:1;if(!off&&q.on<.5)q.on=1;if(off&&q.on>.9)X.snd.hit('lampoff',(i-1.5)*.5);q.on=damp(q.on,w,off?16:5,dt);const k=q.on*(off?(.6+.4*Math.sin(t*70)):1);q.l.intensity=150*k+flash*60;q.cone.material.uniforms.o.value=k;q.g.children.forEach(c=>c.material.color.setScalar(.03+k*5))});
    o.dark=ss(.74,.95,p);o.grade.exp=1.55+flash*.8+o.dark*1.9;X.snd.amt('dull',ss(.0,.25,p)*(1-ss(.985,1,p)));
    man.u.uFill.value=-1;{const on=lamps.reduce((q,l)=>q+l.on,0)/4;man.pu.gain.value=.13+on*.68+flash*.8}man.tick(dt,t);rain.material.uniforms.w.value.x+=io.vx*.8;rain.material.uniforms.o.value=.34*(1-still)+flash*.4;o._t=(o._t||0)+dt*(1-still*.985);rain.tick(o._t,X.h);gr.tick(o._t,null);th.tick(dt,t,io,.1);th2.tick(dt,t,io,.1)};return o}

/* -------------------------------------------------------------- lusail */
export function lusail(X){
  const S=new THREE.Scene(),K=cam(30,.1,400),o={id:'lusail',scene:S,camera:K,bg:0x1a0f04,focus:7,aperture:.5,grade:{exp:1.05,sat:.98,con:1.06,bloom:.22,tint:[1.02,1,.98],lift:[.018,.011,.004],vig:.95,ca:.05}};
  let man,cp,cz_,conf,u,bowl,bu,gr,asp=1,ext,lift=0,done=0,mi,th,fill=0,beams=[];const mp=v3(0,-9,0);
  o.init=async()=>{
    const [ex,gt,m]=await Promise.all([img('lusail',X.big),X.grass(),Man.load('lift',{env:.8,touch:0,photo:['p-lift','p-goldlift'],big:X.big,gain:1.05,tint:'#fff0da'})]);man=m;S.add(man.group);S.environment=X.env('gold');S.fog=new THREE.Fog('#2a1a08',22,120);
    S.add(pitch(gt,{f0:14,f1:42,size:120,tint:'#7d9a6c',env:.45,line:CHALK('length(vXZ-vec2(0.,-3.))-5.2')}));gr=grass(X.low?8000:36000,3.8,{a:'#23431f',b:'#9fb25e',env:.45});S.add(gr);
    // the bowl: tens of thousands of people reduced to the light they hold
    const N=X.low?14000:52000,P=new Float32Array(N*3),s=new Float32Array(N);for(let i=0;i<N;i++){const a=Math.random()*TAU,k=Math.random(),tier=k<.42?0:k<.72?1:2,r0=[34,46,57][tier],h0=[2,9.5,18][tier],d=Math.random();const R=r0+d*10.5,c=Math.cos(a),q=Math.sin(a);P.set([c*R*1.22,h0+d*[6.6,7.6,11][tier]+(Math.random()-.5)*.3,q*R*.92-6],i*3);s[i]=Math.random()}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('s',new THREE.BufferAttribute(s,1));bu={t:U(0),k:U(800),w:U(0),l:U(0),mx:U(0)};
    bowl=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:bu,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute float s;uniform float t,k,w,l,mx;varying vec3 c;void main(){vec3 p=position;float a=atan(p.z+6.,p.x);float wave=exp(-pow(sin((a-w)*.5),2.)*60.);p.y+=wave*1.1+sin(t*(5.+s*4.)+s*50.)*.10*(.4+l);vec4 e=modelViewMatrix*vec4(p,1.);float tw=pow(.5+.5*sin(t*(.8+s*3.)+s*200.),10.);float base=.16+.25*s;c=mix(vec3(.45,.62,.85),vec3(1.,.74,.32),step(.45,fract(s*7.)))*(base+tw*2.2+wave*1.6+l*.5);gl_PointSize=clamp((.30+tw*.22)*k/-e.z,1.,9.);gl_Position=projectionMatrix*e;}`,fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.1,d),1.);}'}));bowl.frustumCulled=false;S.add(bowl);
    for(let t=0;t<3;t++){const r=new THREE.Mesh(new THREE.TorusGeometry([44.8,56.6,68][t],.16,6,160),new THREE.MeshBasicMaterial({color:new THREE.Color(1.9,1.1,.35),fog:false}));r.rotation.x=Math.PI/2;r.scale.set(1.22,.92,1);r.position.set(0,[9,17.6,30][t],-6);S.add(r)}
    // roof lattice, woven like the line
    const rg=[];for(let i=0;i<44;i++){const a=i/44*TAU;for(const d of[-1,1]){const p=[];for(let j=0;j<=8;j++){const k=j/8,R=lerp(68,40,k),b=a+d*k*.42;p.push(v3(Math.cos(b)*R*1.22,30+Math.sin(k*1.9)*7,Math.sin(b)*R*.92-6))}for(let j=0;j<8;j++)rg.push(p[j],p[j+1])}}
    S.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rg),new THREE.LineBasicMaterial({color:new THREE.Color(1.1,.68,.24),fog:false,transparent:true,opacity:.6})));
    ext=backdrop(ex,{dist:90,fov:30,horizon:.5,camY:3,scale:1.62});ext.renderOrder=20;ext.material.transparent=true;ext.material.depthTest=false;S.add(ext);
    S.add(key('#fff0d6',4.2,[-4.5,7,-7],1),key('#ffdfae',3.2,[6,6,-6]),key('#fff3e2',1.6,[2,4,7]));
    cz_=await Prize.load('t-worldcup',.368,{big:X.big,gain:1.15});cp=cz_.group;cz_.mesh.renderOrder=1;S.add(cp);const pl=new THREE.Mesh(new THREE.CylinderGeometry(.17,.2,.78,48),new THREE.MeshStandardMaterial({color:'#0f1a2c',roughness:.25,metalness:.2}));pl.position.set(.78,.39,-.10);pl.castShadow=pl.receiveShadow=true;S.add(pl);
    // confetti: closed-form fall with drag, flutter and its own delay
    const n=X.low?900:3600,q=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(.045,.075));const A=new Float32Array(n*4),B=new Float32Array(n*4);for(let i=0;i<n;i++){A.set([(Math.random()-.5)*9,Math.random(),(Math.random()-.62)*9,Math.random()],i*4);B.set([Math.random()*TAU,2+Math.random()*7,Math.random()*TAU,Math.random()],i*4)}
    q.setAttribute('A',new THREE.InstancedBufferAttribute(A,4));q.setAttribute('B',new THREE.InstancedBufferAttribute(B,4));q.instanceCount=n;u={t:U(-1),wx:U(0),mp:U(v3(0,-9,0)),en:U(0)};
    conf=new THREE.Mesh(q,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:u,vertexShader:`attribute vec4 A,B;uniform float t,wx;uniform vec3 mp;varying vec3 c;varying float d_;mat3 rot(vec3 a,float g){float s=sin(g),c=cos(g),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y-a.z*s,o*a.z*a.x+a.y*s,o*a.x*a.y+a.z*s,o*a.y*a.y+c,o*a.y*a.z-a.x*s,o*a.z*a.x-a.y*s,o*a.y*a.z+a.x*s,o*a.z*a.z+c);}
      void main(){float dl=A.w*2.6;float T=max(0.,t-dl);float vt=1.05+B.w*.7;float H=7.5+A.y*2.;float up=5.5*(1.-exp(-T*2.2));float fall=vt*(T-(1.-exp(-T*3.))/3.);float cyc=H+3.;float y=H-7.+up-fall;float loop=floor(max(0.,-y+.01)/cyc);y=y+loop*cyc;y=max(y,.012);float g=step(.02,y);
      vec3 p=vec3(A.x+sin(T*1.7+B.x)*.35*g+wx*(.3+A.w)*g,y,A.z+cos(T*1.3+B.z)*.3*g);vec3 dm=p-mp;float k=exp(-dot(dm.xy,dm.xy)*2.6);p.xy+=normalize(dm.xy+.001)*k*.5*g;
      mat3 R=rot(normalize(vec3(sin(B.x),cos(B.z),sin(B.z+1.))),T*B.y*g+B.x);vec3 n=R*vec3(0,0,1);d_=.45+.75*abs(n.y*.6+n.z*.5);float f=fract(B.w*7.);c=f<.34?vec3(.42,.68,.92):f<.67?vec3(.95,.97,1.):vec3(1.25,.80,.22);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+R*position*step(.001,T),1.);}`,fragmentShader:'varying vec3 c;varying float d_;void main(){gl_FragColor=vec4(c*d_,1.);}'}));conf.frustumCulled=false;S.add(conf);
    mi=mist(3,{z0:-20,z1:-6,y:-.2,w:34,h:5,col:0xffcf8a,op:.22});S.add(mi);
    th=new Thread([[-6,.02,1.5],[-3,.02,.6],[-1.4,.02,1.0],[-.1,.03,.55],[.55,.04,.35],[1.02,.2,-.05],[.80,.42,-.33],[.55,.60,-.05],[.80,.79,.07]].map(a=>v3(...a)),{r:.010,twist:20,gold:1,env:1.3,bend:16});S.add(th.mesh);
  };
  o.resize=a=>{asp=a;if(ext){ext.fit(a,9);o._s=ext.scale.x}};
  o.click=io=>{bu.w.value=Math.atan2(-1,io.ndc.x*1.4);o._w=1;X.snd.hit('roar',io.ndc.x*.5)};
  o.update=(p,dt,t,io)=>{
    const f=fit(asp,.72),e=ss(.10,.27,p),out=ss(.86,1,p);ext.material.opacity=1-e;ext.visible=e<.999;ext.scale.setScalar((o._s||1)*(1+ss(0,.27,p)*2.2));
    // hold to lift. scrolling through lifts it too, so nobody is locked out
    const want=io.hold>.12&&p>.2&&p<.95?1:0;if(want)lift=Math.min(1,lift+dt*.72);else if(!done)lift=Math.max(0,lift-dt*.5);if(p>.74)lift=Math.min(1,lift+dt*.9);if(p<.16){lift=0;done=0;u.t.value=-1}
    if(lift>=1&&!done){done=1;X.snd.hit('roar');X.snd.hit('peak');u.t.value=0;X.flash()}
    X.snd.amt('lift',done?0:lift);X.hint(done||p<.27||p>.72?0:1,lift);if(done){u.t.value+=dt;fill=Math.min(1.1,fill+dt*.5)}else fill=Math.max(-.1,fill-dt);man.u.uFill.value=fill*.0+Math.min(fill,1.1)*(done?1:0)-(done?0:.2);
    const k=ss(0,1,lift);cp.position.set(lerp(.78,-.003,ss(.1,.9,k)),lerp(.785,1.742,k)+Math.sin(k*3.14)*.12,lerp(-.10,-.012,k)+Math.sin(k*3.14)*.35);cp.rotation.y=(io.sx*.5+Math.sin(t*.6)*.12)*(1-k);cp.rotation.z=Math.sin(k*3.14)*-.16;cz_.u.s.value=done?(u.t.value*.32)%1.6:(t*.16)%1.6;cz_.u.l.value.set(io.sx,io.sy);
    const c=1-k;K.position.set(lerp(.7,0,k)+io.sx*.45,lerp(1.05,1.25,k)+io.sy*.15-out*.2,lerp(lerp(6.2,6.0,e),5.1,k)*f);K.lookAt(0,lerp(1.02,1.20,k)+out*2.2,0);o.focus=K.position.z;
    bu.t.value=t;bu.k.value=X.h;bu.l.value=damp(bu.l.value,done?1:lift*.6,3,dt);o._w=Math.max(0,(o._w||0)-dt*.2);bu.w.value+=dt*1.6;if(!o._w)bu.w.value=done?bu.w.value:-9;
    u.wx.value+=io.vx*2.2;u.wx.value=damp(u.wx.value,0,.6,dt);io.plane2(0,u.mp.value);o.grade.bloom=.24+.08*k;man.tick(dt,t);mi.tick(t);io.plane(0,mp);gr.tick(t,mp);th.u.head.value=ss(.2,.45,p);th.tick(dt,t,io,.1)};return o}

/* ------------------------------------------------------ paris and miami */
export function cities(X){
  const S=new THREE.Scene(),K=cam(30),o={id:'cities',scene:S,camera:K,bg:0x7f97b5,focus:4,aperture:.12,grade:{exp:1.05,sat:1.0,con:1.03,bloom:.14,tint:[1,1,1],lift:[.01,.012,.018],vig:.7,ca:.02}};
  let man,q,rain,asp=1,knit=0,th,k1,k2,k3,k4,sw=0,fl;const envs={};
  o.init=async()=>{
    const [a,b,m]=await Promise.all([img('paris',X.big),img('miami',X.big),Man.load('rest',{kit:'psg',env:.9,photo:['p-navy',null,'p-pink'],big:X.big,gain:1})]);man=m;man.kit('psg','mia');S.add(man.group);S.environment=X.env('white');
    q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{a:U(a),b:U(b),k:U(0),s:U(1),m:U(new THREE.Vector2()),t:U(0),z:U(0)},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.999,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D a,b;uniform float k,s,t,z;uniform vec2 m;${NOISE}void main(){vec2 u=v-.5;if(s>1.5)u.y*=1.5/s;else u.x*=s/1.5;u*=.92-z*.12;vec2 w=u+m*.012;float e=v.x*.42+v.y*.0+(1.-v.y)*.30;float d=e-(k*1.10-.12)-(fbm(vec2(v.y*9.,2.))-.5)*.03;
      vec2 r=w;float dr=n2(vec2(v.x*90.,v.y*7.+t*3.));r+=vec2(0.,smoothstep(.93,1.,dr)*.02);vec3 A=texture2D(a,r+.5+vec2(0.,.0)).rgb,B=texture2D(b,w+.5).rgb*1.06;vec3 c=d>0.?A:B;float l=smoothstep(.0045,.001,abs(d))*step(.002,k)*step(k,.998);l*=smoothstep(.3,.6,n2(v*vec2(700.,500.))*.6+.35);c=mix(c,vec3(1.),l);gl_FragColor=vec4(c,1.);}`}));q.frustumCulled=false;q.renderOrder=-20;S.add(q);
    k1=key('#a9c6ea',2.6,[-4,5,-5],0);k2=key('#cfe0f4',1.1,[3,4,6],0);k3=key('#ff9d6b',0,[-5,2.6,-6],0);k4=key('#ffd0d8',0,[2,4,6],0);S.add(k1,k2,k3,k4);
    fl=new THREE.Mesh(new THREE.CircleGeometry(.9,48),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){float d=length((v-.5)*vec2(1.,1.6));gl_FragColor=vec4(0.,.01,.02,smoothstep(.46,.05,d)*.62);}'}));fl.rotation.x=-Math.PI/2;fl.position.y=.004;S.add(fl);
    rain=motes(X.low?300:900,[8,7,6],{size:.09,col:0xd6e6fa,op:.42,mode:1,fall:.95});rain.position.set(0,3,1);S.add(rain);
    th=new Thread(Array.from({length:60},(_,i)=>{const k=i/59,a=k*TAU*4.5;return v3(Math.cos(a)*(.42+.05*Math.sin(k*9)),lerp(.02,1.62,k),Math.sin(a)*(.36))}),{r:.0065,twist:30,seg:X.low?500:1100,rad:6,bend:20,env:1});S.add(th.mesh)};
  o.resize=a=>{asp=a};o.click=()=>{o._f=o._f>0?0:1;X.snd.hit('stitch')};
  o.update=(p,dt,t,io)=>{const f=fit(asp,.62);let k=ss(.30,.66,p);sw=damp(sw,o._f?1-Math.round(k)*1:Math.round(k)*0+k,o._f?3:30,dt);if(Math.abs(p-(o._p??p))>.02)o._f=0;o._p=damp(o._p??p,p,1,dt);k=o._f?sw:k;
    K.position.set(io.sx*.4,1.2+io.sy*.1,lerp(4.15,3.9,p)*f);K.lookAt(asp>1?lerp(.52,-.52,k)*Math.min(1,(asp-1)*1.2):0,1.13,0);const h=X.hold=damp(X.hold||0,io.hold>.2?1:0,4,dt);
    man.group.rotation.y=Math.PI;
    const v=q.material.uniforms;v.k.value=k;v.s.value=asp;v.m.value.set(io.sx,io.sy);v.t.value=t;v.z.value=p;{const q=k<.5?Math.max(k,h):Math.min(k,1-h);man.u.uKnit.value=q<.002?-1:q*.92}man.pu.tint.value.setRGB(lerp(.86,1.06,k),lerp(.93,1,k),lerp(1.08,.93,k));k1.intensity=2.8*(1-k);k2.intensity=1.2*(1-k)+.2;k3.intensity=5*k;k4.intensity=1.5*k;o.grade.tint=[1+.03*k,1,1.02-.05*k];
    rain.material.uniforms.o.value=.42*(1-ss(0,.7,k));rain.tick(t,X.h);man.tick(dt,t);th.u.head.value=clamp(k*1.35);th.u.tail.value=clamp(k*1.35-.35)*1.0;th.mesh.visible=k>.004&&k<.999;th.tick(dt,t,io,.1)};return o}

/* ------------------------------------------------------------- his face */
export function face(X){ // the photograph is never altered: only the light on it moves
  const S=new THREE.Scene(),K=cam(30),o={id:'face',scene:S,camera:K,bg:0x04070d,focus:5,aperture:0,grade:{exp:1.05,sat:.96,con:1.04,bloom:.06,tint:[1,1,1],lift:[.002,.004,.009],vig:.5,ca:0,grain:.03}};
  let m,u,asp=1,all=0,fl=0,th;const l=new THREE.Vector2(-.6,.3);
  o.init=async()=>{const t=await img('face',X.big);const w=t.image.width/t.image.height;u={m:U(t),l:U(l),all:U(0),fl:U(0),p:U(0),w:U(w)};
    m=new THREE.Mesh(new THREE.PlaneGeometry(2.7*w,2.7),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;uniform sampler2D m;uniform vec2 l;uniform float all,fl,p,w;void main(){vec3 c=texture2D(m,v).rgb;vec2 q=(v-.5)*vec2(w,1.)*2.;float d=length(q-l*vec2(w,1.));float k=.035+1.05*exp(-d*d*2.6)+all*.9+fl*2.2;k*=smoothstep(0.,.10,p);vec2 e=smoothstep(vec2(0.),vec2(.30,.34),v)*smoothstep(vec2(0.),vec2(.30,.05),1.-v);gl_FragColor=vec4(c*min(k,1.+fl*1.4)*e.x*e.y,1.);}`}));S.add(m);
    th=new Thread(Array.from({length:30},(_,i)=>{const k=i/29;return v3(-4+k*8,-1.02+Math.sin(k*9)*.10,.3+Math.cos(k*7)*.1)}),{r:.010,twist:22,bend:12,seg:500,env:1});S.add(th.mesh);S.environment=X.env('night')};
  o.resize=a=>{asp=a};o.click=()=>{fl=1;X.snd.hit('lights')};
  o.update=(p,dt,t,io)=>{const f=fit(asp,1.15),d=X.rtl?-1:1;K.position.set(io.sx*.10,io.sy*.05,5.2*f*lerp(1.06,.97,p));K.lookAt(0,0,0);m.position.x=asp>1.1?d*.75:0;
    fl=Math.max(0,fl-dt*1.7);all=damp(all,io.hold>.15?1:0,3,dt);const idle=io.moved<3||io.touch&&!io.down;const tx=idle?Math.sin(t*.5)*.35:clamp((io.ndc.x*2.7/2*asp*f*1.03-m.position.x)/(1.35*u.w.value),-1.3,1.3),ty=idle?.15+Math.sin(t*.37)*.25:clamp(io.ndc.y*f,-1,1);l.x=damp(l.x,tx,5,dt);l.y=damp(l.y,ty,5,dt);
    u.all.value=all;u.fl.value=fl*fl;u.p.value=clamp(p*2+.02);th.u.head.value=ss(0,.8,p);th.tick(dt,t,io,.1)};return o}

/* --------------------------------------------------------- hall of ten */
export const TEN=[2009,2010,2011,2012,2015,2019,2021,2023,'wc','ca'];
export function hall(X){
  const S=new THREE.Scene(),K=cam(30),o={id:'hall',scene:S,camera:K,bg:0x050a14,focus:9,aperture:.25,grade:{exp:1.05,sat:1.05,con:1.1,bloom:.2,tint:[1,1,1.03],lift:[.004,.007,.016],vig:1.15,ca:.04}};
  let it=[],asp=1,bd,sel=-1,pick=new THREE.Raycaster(),spot,sp,dust,th;const HP=v3();
  o.init=async()=>{
    const t=await img('hall',X.big);bd=backdrop(t,{dist:26,fov:30,horizon:.40,camY:1.6,scale:1.32,gain:.62});S.add(bd);S.environment=X.env('hall');
    const sg=new THREE.CylinderGeometry(.40,.43,.10,56),sm=new THREE.MeshStandardMaterial({color:'#223149',roughness:.55,envMapIntensity:.6});
    // the real ones, photographed: his 2012 ball, the World Cup, the Copa América
    const PZ=await Promise.all(TEN.map(y=>y==='wc'?Prize.load('t-worldcup',1.0,{big:X.big,gain:1.1}):y==='ca'?Prize.load('t-copa',1.0,{big:X.big,gain:1.15}):Prize.load(y===2012?'t-ballon12':'t-ballon',.92,{big:X.big})));
    TEN.forEach((y,i)=>{const g=new THREE.Group(),b=new THREE.Group(),z=PZ[i];b.add(z.group);
      const s=new THREE.Mesh(sg,sm);s.receiveShadow=true;s.position.y=.02;g.add(s,b);S.add(g);const hit=new THREE.Mesh(new THREE.SphereGeometry(.52,8,6),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=.42;hit.userData.i=i;g.add(hit);it.push({g,b,hit,z,v:.12,up:0,w:i*.13})});
    S.add(key('#dbe8ff',1.6,[2,7,5],1,5),key('#ffd79a',1.7,[-6,3,2]),key('#7fa8e6',1.2,[6,2,-4]));spot=new THREE.PointLight('#ffe7bd',0,5,1.6);S.add(spot);
    dust=motes(X.low?80:260,[12,7,6],{size:.014,col:0xcfe0ff,op:.35,fall:.01});dust.position.y=2;S.add(dust);
    th=new Thread(Array.from({length:26},(_,i)=>{const k=i/25;return v3(lerp(-7,7,k),.2+Math.sin(k*15)*.5,-1.3+Math.cos(k*11)*.4)}),{r:.013,twist:12,bend:4,seg:500});S.add(th.mesh)};
  o.resize=a=>{asp=a;bd?.fit(a,14);const c=a>1.1?5:a>.62?3:2,r=Math.ceil(10/c);o.rows=r;it.forEach((q,i)=>{const x=i%c,y=i/c|0,last=y===r-1&&10%c?(c-10%c)/2:0;q.g.position.set((x-(c-1)/2+last)*1.42*(X.rtl?-1:1),(r-1-y)*1.32-.25,0)});o.cy=((r-1)*1.32+.75)/2-.05;o.cz=Math.max((r*1.32+1.1)/2/Math.tan(15*Math.PI/180),(c*1.42+.5)/2/Math.tan(15*Math.PI/180)/a)*(a<.7?1.22:1)};
  const find=io=>{pick.setFromCamera(io.ndc,K);const h=pick.intersectObjects(it.map(q=>q.hit))[0];return h?h.object.userData.i:-1};
  o.click=io=>{const i=find(io);if(i>=0){it[i].v+=3.2;sel=i;X.hall(i);X.snd.hit('bell',(it[i].g.position.x)*.2,1,i)}};
  o.focusItem=i=>{sel=i;X.hall(i)};
  o.update=(p,dt,t,io)=>{K.position.set(io.sx*.5,o.cy+.35+io.sy*.25,o.cz*lerp(1.12,1,ss(0,.5,p)));K.lookAt(asp>1.1?0:0,o.cy,0);bd.position.x=-io.sx*.8;
    const h=find(io);if(h!==sel&&h>=0&&!io.touch){sel=h;X.hall(h);X.snd.hit('tick',it[h].g.position.x*.2,.5)}X.cursor(h>=0?1:0);
    it.forEach((q,i)=>{const on=i===sel;q.up=damp(q.up,on?1:0,7,dt);HP.copy(q.g.position);HP.y+=.5;HP.project(K);const lx=clamp(io.sx*1.15-HP.x,-1,1),ly=clamp(io.sy*1.15-HP.y,-1,1),grip=on&&io.hold>.1&&io.down?1.9:1;
      q.v=damp(q.v,on?.55:.10,1.6,dt);q.w+=q.v*dt;q.z.u.s.value=q.w%1.7;q.z.u.l.value.set(lx,ly);q.z.u.gain.value=lerp(.60,1.0,q.up);q.b.rotation.y=damp(q.b.rotation.y,lx*.42*grip,5,dt);q.b.rotation.x=damp(q.b.rotation.x,-ly*.16*grip,5,dt);
      q.b.position.y=.045+q.up*.10+Math.sin(t*.7+i)*.004;q.b.position.z=q.up*.25;q.b.scale.setScalar(1+q.up*.1);const s=ss(0,.35,p-.03*(i%5));q.g.scale.setScalar(Math.max(.001,s))});
    if(sel>=0){HP.copy(it[sel].g.position).add(v3(0,1.1,.9));spot.position.lerp(HP,1-Math.exp(-6*dt));spot.intensity=damp(spot.intensity,7,4,dt)}else spot.intensity=0;dust.tick(t,X.h);th.u.head.value=ss(0,.6,p);th.tick(dt,t,io,.4)};return o}

/* ------------------------------------------------------------- numbers */
export function numbers(X){
  const S=new THREE.Scene(),K=cam(30),o={id:'numbers',scene:S,camera:K,bg:0xe9eef3,focus:6,aperture:.3,grade:{exp:1.32,sat:1,con:1.02,bloom:.06,tint:[1,1,1],lift:[0,0,0],vig:.28,ca:0,grain:.035}};
  let b,asp=1,sh,th,N=[],spin=0,grow=0,jump=0,vy=0;const V=['937','672','126','47'];
  o.init=async()=>{S.environment=X.env('white');
    // white hall, giant figures, one ball rolling between them
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(200,60),new THREE.ShaderMaterial({uniforms:{},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;${NOISE}void main(){float n=fbm(p.xz*3.)*.03;float l=smoothstep(.055,.04,abs(p.z-1.0));l*=smoothstep(.2,.5,n2(p.xz*60.)*.6+n2(p.xz*14.)*.5);gl_FragColor=vec4(mix(vec3(.80,.85,.895)-n,vec3(.27,.50,.74),l*.85),1.);}`}));fl.rotation.x=-Math.PI/2;S.add(fl);
    sh=new THREE.Mesh(new THREE.PlaneGeometry(200,30),new THREE.ShadowMaterial({opacity:.30,color:0x0b1626}));sh.rotation.x=-Math.PI/2;sh.position.y=.003;sh.receiveShadow=true;S.add(sh);
    const bw=new THREE.Mesh(new THREE.PlaneGeometry(300,90),new THREE.MeshBasicMaterial({color:new THREE.Color(.80,.85,.895)}));bw.position.z=-16;S.add(bw);
    V.forEach((n,i)=>{const w=n.length>2?9.4:6.4;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,4.2),new THREE.MeshStandardMaterial({map:word(n,{w:2048,h:920,size:1.08,stretch:'expanded',stretchTo:1,color:i===3?'#F6B40E':i===2?'#74ACDF':'#0B1626',y:.56}),transparent:true,alphaTest:.4,roughness:.7,envMapIntensity:.9,side:THREE.DoubleSide}));m.castShadow=true;m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:m.material.map,alphaTest:.4});m.position.set(i*13,1.95,i%2?-1.7:-.4);S.add(m);N.push(m)});
    b=ball({r:.55,seg:72,env:1});S.add(b);const L=key('#ffffff',2.6,[-5,9,7],1,9);L.name='L';S.add(L,L.target,key('#cfe0f5',.7,[6,4,4]));o.L=L;
    th=new Thread(Array.from({length:44},(_,i)=>{const k=i/43;return v3(-9+k*60,.03+Math.max(0,Math.sin(k*28))*.0,1.0+Math.sin(k*40)*.16)}),{r:.026,seg:900,twist:6,bend:2.4});S.add(th.mesh)};
  o.resize=a=>{asp=a};o.click=()=>{if(b.position.y<.6){vy=6.4;X.snd.hit('kick')}};
  o.update=(p,dt,t,io)=>{const d=X.rtl?-1:1,x=lerp(-3.4,3*13+3.4,p),f=fit(asp,1.5);grow=damp(grow,io.hold>.2?1:0,4,dt);K.position.set(x+io.sx*.7,1.75+io.sy*.3,9.6*Math.pow(f,.8)*(1-grow*.28));K.lookAt(x+io.sx*.3,1.72,0);
    vy-=15*dt;let y=b.position.y+vy*dt;if(y<.55){y=.55;vy=vy<-2?-vy*.52:0}const bx=x-(asp>1?2.6:.9)+Math.sin(t*.5)*.1;b.rotation.z-=(bx-b.position.x)/.55;b.position.set(bx,y,1.55);b.rotation.y+=io.vx*.5;
    o.L.position.set(x-5,9,7);o.L.target.position.set(x,0,0);N.forEach((m,i)=>{m.rotation.y=clamp((m.position.x-x)/13,-1,1)*-.38;m.position.y=1.95+grow*.12*Math.sin(t*3+i)});th.tick(dt,t,io,.8);th.u.head.value=clamp((bx+9)/60)};return o}

/* ---------------------------------------------------------- last dance */
export function last(X){
  const S=new THREE.Scene(),K=cam(30),o={id:'last',scene:S,camera:K,bg:0x0a1524,focus:12,aperture:.3,grade:{exp:1.08,sat:.95,con:1.07,bloom:.18,tint:[.97,1,1.05],lift:[.008,.014,.028],vig:1.1,ca:.04}};
  let man,th,bd,gr,asp=1,mi,cf,sp=[],gold=0,R=4.6,b;
  o.init=async()=>{const [t,gt,m]=await Promise.all([img('confetti',X.big),X.grass(),Man.load('sky',{env:.6,touch:1,full:1,photo:['p-sky','p-goldsky'],big:X.big,gain:.95,tint:'#dfeaff'})]);man=m;S.add(man.group);S.environment=X.env('night');S.fog=new THREE.Fog('#16283d',14,60);
    bd=backdrop(t,{dist:70,fov:30,horizon:.487,camY:1.2,scale:2.1,gain:.8});S.add(bd);
    S.add(pitch(gt,{f0:16,f1:40,size:110,tint:'#93b392'}));gr=grass(X.low?7000:30000,4.4,{a:'#17391f',b:'#6c9a4c',env:.55});S.add(gr);
    const n=X.low?500:2200,q=new THREE.InstancedMesh(new THREE.PlaneGeometry(.05,.085),new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.7}),n),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),e=new THREE.Euler();for(let i=0;i<n;i++){const a=Math.random()*TAU,r=Math.sqrt(Math.random())*13;e.set(-Math.PI/2+(Math.random()-.5)*.9,(Math.random()-.5)*.8,Math.random()*TAU);M.compose(v3(Math.cos(a)*r,.028+Math.random()*.02,Math.sin(a)*r),Q.setFromEuler(e),v3(1,1,1));q.setMatrixAt(i,M);q.setColorAt(i,col(Math.random()<.5?'#74ACDF':'#f1f5fa'))}q.receiveShadow=true;S.add(q);
    S.add(key('#dbe9ff',4.2,[-4.2,6.2,-7.5],1,3),key('#cfe0fb',2.8,[6.5,5.6,-6.5]),key('#d5e2f2',1.5,[-2.5,3.2,7]));
    // the whole line, closing on the centre circle
    const P=[];P.push(v3(-16,.02,9),v3(-12,.02,5),v3(-8.4,.02,5.2));for(let i=0;i<=72;i++){const a=Math.PI*.78+i/72*TAU;P.push(v3(Math.cos(a)*R,.03,Math.sin(a)*R))}
    th=new Thread(P,{r:.022,seg:1100,twist:9,bend:3,env:1});S.add(th.mesh);b=ball();b.position.y=BR;S.add(b);mi=mist(3,{z0:-18,z1:-6,y:-.3,w:30,h:4,op:.28});S.add(mi)};
  o.resize=a=>{asp=a;bd?.fit(a,12)};o.click=io=>{const h=man.hit(io.ndc,K);man.ripple(h||v3(0,1.1,0));X.snd.hit('gold')};
  o.update=(p,dt,t,io)=>{const f=fit(asp,1.0),a=ss(.05,.5,p),z=ss(.55,1,p);K.position.set(io.sx*.6,lerp(lerp(1.1,2.2,a),15.5*f,z)+io.sy*.2,lerp(lerp(7.4,9.6,a)*f,5.2,z));K.lookAt(asp>1?lerp(lerp(1.6,.9,a),0,z):0,lerp(1.15,0,z),lerp(0,-.4,z));o.focus=K.position.length();
    const h=ss(.42,.96,p);th.u.head.value=lerp(.14,1.0,h);const q=th.curve.getPointAt(clamp(lerp(.14,1,h),0,1));b.position.set(q.x,BR,q.z);b.rotation.x-=dt;gold=h>.995?Math.min(1,gold+dt*.8):Math.max(0,gold-dt);th.u.gold.value=gold;if(h>.995&&!o._c){o._c=1;X.snd.hit('close')}if(h<.9)o._c=0;
    man.steep(ss(.30,.48,K.position.y/K.position.length()-.18));man.u.uFill.value=damp(man.u.uFill.value,io.hold>.2?1.1:-.15,1.4,dt);const hh=man.hit(io.ndc,K);if(hh&&io.speed>.002)man.touch(hh);man.tick(dt,t,.2);mi.tick(t);gr.tick(t,null);th.tick(dt,t,io,.4)};return o}

export const ENV={
  night:{top:'#0a1a2e',mid:'#2b4a6c',low:'#0b1712',panels:[[-150,28,7,2.2,'#e6f1ff',16],[150,28,7,2.2,'#e6f1ff',16],[180,52,9,1.5,'#cfe3ff',8],[-70,20,2,6,'#7fb0ea',4],[60,12,1.6,7,'#a9c9f0',3],[10,65,5,3,'#b7d0f0',2.2]]},
  dusk:{top:'#5f86b5',mid:'#e0a066',low:'#5b3520',panels:[[-120,12,5,5,'#ffb060',16],[60,40,6,4,'#9fc0ea',2]]},
  barca:{top:'#0a1230',mid:'#1c2a5c',low:'#0a0c18',panels:[[-130,22,5,4,'#ff6a86',7],[130,22,5,4,'#6f98ff',9],[0,60,8,2,'#dbe6ff',4],[40,5,1,6,'#ffffff',4]]},
  loss:{top:'#0c1016',mid:'#28313b',low:'#0a0c0e',panels:[[-160,35,3,1.4,'#e9f1fa',12],[160,35,3,1.4,'#e9f1fa',12]]},
  gold:{top:'#241404',mid:'#a8661c',low:'#2e2309',panels:[[-150,25,8,2,'#ffe2a6',18],[150,25,8,2,'#ffe2a6',18],[0,70,9,2,'#ffd27a',9],[70,10,1.3,8,'#fff1d2',7],[-60,8,1.3,8,'#ffc05a',7],[20,15,.7,7,'#ffffff',6]]},
  white:{top:'#dfe9f4',mid:'#b9cadb',low:'#8b97a5',panels:[[-60,45,7,4,'#ffffff',4],[90,20,3,6,'#ffffff',3],[180,20,6,3,'#ffffff',2.5]]},
  hall:{top:'#1b2c49',mid:'#6d5a44',low:'#2a2320',panels:[[20,58,10,2.4,'#fff4e0',16],[-62,14,3.2,9,'#ffd9a0',9],[70,10,2.4,9,'#b9d2ff',7],[-12,4,1.1,8,'#ffffff',8],[180,30,8,3,'#cfe0ff',4]]}};

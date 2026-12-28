// the opening shot, alone in a worker so it never stutters while the rest unpacks
let gl,cv,P,U={},tx,tc,tg,p=0,shown=-1,t0,run=1,W=2,H=2,done=0,name='Messi',ptr=[0,0],sm=[0,0],dist=0,sp=0,last=0,end=0,fontOk=0;
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const phi=(1+Math.sqrt(5))/2,ic=[];for(const a of[-1,1])for(const b of[-phi,phi])ic.push([0,a,b],[a,b,0],[b,0,a]);const nz=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],vv=ic.map(nz),cen=vv.map(v=>[...v,.9393]);for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++)if(dt(vv[i],vv[j])>.4&&dt(vv[j],vv[k])>.4&&dt(vv[i],vv[k])>.4)cen.push([...nz([0,1,2].map(q=>vv[i][q]+vv[j][q]+vv[k][q])),.9149]);
const FS=`#version 300 es
precision highp float;out vec4 o;uniform vec2 r,m;uniform float t,d,e,k;uniform sampler2D n;uniform vec4 c[32];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float F(vec2 p){return v(p)*.5+v(p*2.03+7.)*.3+v(p*4.1+3.)*.2;}
void main(){vec2 u=(gl_FragCoord.xy-.5*r)/r.y;float nar=clamp(r.y/r.x-.9,0.,1.);float R=.11;
 vec3 ro=mix(vec3(.46+m.x*.22,.40+m.y*.08,-1.05-nar*.75),vec3(.0,2.7,-3.6-nar*2.2),e);vec3 ta=mix(vec3(-.22*(1.-nar),.06,1.0),vec3(0.,.0,.55),e);
 vec3 w=normalize(ta-ro),s=normalize(cross(vec3(0,1,0),w)),q=cross(w,s);vec3 rd=normalize(u.x*s+u.y*q+1.45*w);
 vec3 L=normalize(vec3(-.55,.62,.75));vec3 fog=vec3(.030,.062,.11);vec3 sd=normalize(vec3(rd.x,max(rd.y,.0),rd.z));vec3 col=mix(fog,vec3(.010,.022,.045),clamp(sd.y*2.5,0.,1.));
 for(int i=0;i<4;i++){vec3 lp=normalize(vec3(-1.75+float(i)*1.05,.30+.05*float((i*2)%3),2.6));float g=max(dot(sd,lp),0.);col+=vec3(.75,.88,1.)*(pow(g,2600.)*3.+pow(g,220.)*.13+pow(g,18.)*.014);}vec3 sky=col;
 vec3 bc=vec3(0.,R,0.);
 if(rd.y<-.001){float z=-ro.y/rd.y;vec3 p=ro+rd*z;vec2 g=vec2(p.x,p.z+d);float px=z/r.y;
  float str=smoothstep(-.03,.03,sin(g.y*1.9));float fine=v(vec2(g.x*230.,g.y*62.))*.6+v(vec2(g.x*120.+g.y*40.,g.y*95.))*.4;fine=mix(fine,.5,smoothstep(.004,.02,px));float md=F(g*9.);
  vec3 gr=mix(vec3(.018,.055,.028),vec3(.075,.17,.062),fine*.8+md*.35)*mix(.72,1.2,str);
  float dew=step(.9965,h(floor(g*vec2(260.,190.))))*smoothstep(.012,.002,px);gr+=dew*vec3(.5,.65,.8)*.55;
  float er=smoothstep(.22,.62,fine*.62+F(g*40.)*.55);
  float ln=smoothstep(.052,.040,abs(p.x))*er;float ah=step(0.,p.z);gr=mix(gr,vec3(.86,.90,.95),ln*.93*ah);
  // behind the ball the chalk has become a thread
  float wv=.018*sin(g.y*5.)+.012*sin(g.y*11.3);float td=abs(p.x-wv*smoothstep(0.,-.5,p.z));float th=smoothstep(.0135+px,.0135-px,td)*(1.-ah);float tw=.5+.5*sin((g.y*1.+ (p.x-wv)*2.2)*210.);gr*=1.-(1.-ah)*.55*smoothstep(.035,.012,abs(p.x-wv*smoothstep(0.,-.5,p.z)-.012));gr=mix(gr,mix(vec3(.36,.62,.86),vec3(.95,.98,1.),step(.5,tw))*mix(.75,1.25,smoothstep(.0135,-.004,p.x-wv)),th);
  // the count, sprayed on the grass
  vec2 a=mix(vec2((p.x+.98-nar*.45)/(1.62-nar*.62)+.5,(p.z-.72)/.98+.5),vec2(p.x/(3.35-nar*.9)+.5,(p.z-1.05)/1.02+.5),step(.5,k));
  if(a.x>0.&&a.x<1.&&a.y>0.&&a.y<1.){float s0=texture(n,vec2(a.x,1.-a.y)).r;gr=mix(gr,vec3(.90,.94,.98),s0*er*.95);}
  // shadow of the ball
  vec3 l2=p-bc;float b2=dot(l2,L),c2=dot(l2,l2)-R*R;float sh=smoothstep(-.010,.016,c2-b2*b2);sh=b2<0.?sh:1.;float ao=1.-.75*exp(-dot(p.xz,p.xz)*70.);gr*=mix(.24,1.,sh)*ao;
  float sp=exp(-dot(p.xz*vec2(.55,.32),p.xz*vec2(.55,.32))*.9);gr*=.30+1.5*sp;col=mix(gr,sky,smoothstep(mix(1.6,4.6,e),mix(8.,17.,e),z));}
 {vec3 oc=ro-bc;float b=dot(oc,rd),q2=dot(oc,oc)-R*R,D=b*b-q2;float aa=smoothstep(0.,.0012,D);if(D>0.){float z=-b-sqrt(D);vec3 N=normalize(oc+rd*z);float an=d/R;vec3 O=vec3(N.x,cos(an)*N.y+sin(an)*N.z,-sin(an)*N.y+cos(an)*N.z);O=vec3(.8*O.x+.6*O.y,-.6*O.x+.8*O.y,O.z);
  float m1=9.,m2=9.;int id=0;for(int i=0;i<32;i++){float g=dot(O,c[i].xyz);if(g<.3)continue;float f=c[i].w/g;if(f<m1){m2=m1;m1=f;id=i;}else if(f<m2)m2=f;}float se=smoothstep(.0,.018,m2-m1);vec3 pc=(id<12?vec3(.30,.56,.80):vec3(.90,.92,.94))*(.9+.14*v(O.xy*60.+O.z*40.));pc=mix(vec3(.05,.07,.11),pc,se);
  float df=max(dot(N,L),0.),rm=pow(1.-max(dot(N,-rd),0.),3.),sk=.5+.5*N.y;vec3 hv=normalize(L-rd);vec3 bcx=pc*(df*1.5+sk*vec3(.10,.15,.22)+(1.-sk)*vec3(.03,.07,.03))+rm*vec3(.4,.6,.85)*.8+pow(max(dot(N,hv),0.),70.)*.8;col=mix(col,bcx,aa);}}
 col*=1.-dot(u,u)*.62;col=col*1.3/(1.+col*.45);col=mix(vec3(dot(col,vec3(.33))),col,1.12);col=col*col*(3.-2.*min(col,1.))*.35+col*.65;col=pow(col,vec3(1./2.2));col+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.045;o=vec4(col,1.);}`;
function paint(s){tg.fillStyle='#000';tg.fillRect(0,0,1024,512);tg.fillStyle='#fff';tg.textAlign='center';tg.textBaseline='middle';tg.font=`900 420px Anybody, "Arial Black", sans-serif`;try{tg.fontStretch='ultra-expanded'}catch{}const m=tg.measureText(s).width,k=Math.min(done?9:1.25,980/m);tg.save();tg.translate(512,280);tg.scale(k,done?1.05:1.1);tg.fillText(s,0,0);tg.restore();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tc)}
function frame(){if(!run)return;const now=performance.now(),D=Math.min(.05,(now-last)/1000);last=now;const v=done?0:1.15+p*.6;sp+=(v-sp)*(1-Math.exp(-D*(done?1.7:3)));dist+=sp*D;end+=((done?1:0)-end)*(1-Math.exp(-D*1.6));for(const i of[0,1])sm[i]+=(ptr[i]-sm[i])*(1-Math.exp(-D*4));
  const n=done&&end>.35?name:String(Math.floor(p*100));if(n!==shown){shown=n;paint(n)}
  gl.viewport(0,0,W,H);gl.uniform2f(U.r,W,H);gl.uniform2f(U.m,sm[0],sm[1]);gl.uniform1f(U.t,(now-t0)/1000);gl.uniform1f(U.d,dist);gl.uniform1f(U.e,end);gl.uniform1f(U.k,shown===name?1:0);gl.drawArrays(gl.TRIANGLES,0,3);(self.requestAnimationFrame||(f=>setTimeout(f,16)))(frame)}
export function handle(e){const d=e.data;
  if(d.canvas){cv=d.canvas;W=cv.width=d.w;H=cv.height=d.h;name=d.name;gl=cv.getContext('webgl2',{antialias:false,alpha:false});if(!gl)return;
    const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x};P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);gl.useProgram(P);
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);for(const n of['r','m','t','d','e','k','n'])U[n]=gl.getUniformLocation(P,n);gl.uniform4fv(gl.getUniformLocation(P,'c'),new Float32Array(cen.flat()));
    tc=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1024,512):Object.assign(document.createElement('canvas'),{width:1024,height:512});tg=tc.getContext('2d');tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(typeof document==='undefined'&&self.FontFace)new FontFace('Anybody',`url(${d.font})`,{weight:'100 900',stretch:'50% 150%'}).load().then(f=>{self.fonts.add(f);shown=-1}).catch(()=>{});
    t0=last=performance.now();frame();postMessage?.call&&typeof document==='undefined'&&postMessage({ready:1})}
  if('p'in d)p=d.p;if(d.done){done=1}if(d.ptr)ptr=d.ptr;if(d.size&&cv){W=cv.width=d.size[0];H=cv.height=d.size[1]}if(d.name)name=d.name;if(d.stop)run=0}
if(typeof document==='undefined')self.onmessage=handle;

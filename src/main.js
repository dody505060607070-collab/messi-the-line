import * as THREE from 'three';
import Lenis from 'lenis';
import {Post,makeEnv,clamp,lerp,ss,damp,img} from './core.js';
import * as SC from './scenes.js';
import {T,LANGS,NAMES,SAY} from './content.js';
import {Snd} from './audio.js';
import {handle} from './loader.worker.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
const store={get(k){try{return localStorage.getItem('ln_'+k)}catch{return null}},set(k,v){try{localStorage.setItem('ln_'+k,v)}catch{}}};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,coarse=matchMedia('(pointer:coarse)').matches,low=coarse||innerWidth<700||(navigator.hardwareConcurrency||8)<4;
const Q=new URLSearchParams(location.search);
let li=0; // English only. the other two languages are still in content.js
const t=(k,v={})=>{let s=(T[k]||[k,k,k])[li];for(const q in v)s=s.replace(`{${q}}`,v[q]);return s};
const X={t,low,big:low?'':(innerWidth*devicePixelRatio>2600?'-4':'-2'),h:800,snd:new Snd(),keepPaths:[]};
history.scrollRestoration='manual';

/* ---- language */
const redraw=[];
function lang(i){li=i;store.set('lang',LANGS[i]);root.lang=LANGS[i];root.dir=i===2?'rtl':'ltr';X.rtl=i===2;document.title=t('title');for(const e of $$('[data-t]'))e.innerHTML=t(e.dataset.t);for(const e of $$('[data-n]'))e.textContent=NAMES[e.dataset.n][li];for(const e of $$('[data-al]'))e.setAttribute('aria-label',t(e.dataset.al));for(const b of $$('.lang button'))b.setAttribute('aria-pressed',b.dataset.l==LANGS[i]);redraw.forEach(f=>f());next();subs();W?.postMessage({name:t('name')})}

/* ---- next match */
function next(){const e=$('#next b'),n=$('#next small');if(!e)return;const L=[['2027-01-19','River Plate – Inter Miami','n_fr'],['2027-02-19','Inter Miami – FC Cincinnati','n_mls']],d=new Date(),day=new Date(d.getFullYear(),d.getMonth(),d.getDate());const m=L.map(a=>{const[y,o,q]=a[0].split('-');return[new Date(y,o-1,q),...a.slice(1)]}).find(a=>a[0]>=day);
  if(!m){e.textContent='Inter Miami';n.textContent=t('n_last');return}const k=Math.round((m[0]-day)/864e5);e.innerHTML=`<bdi>${m[1]}</bdi>`;n.textContent=`${t(m[2])}, ${m[0].toLocaleDateString(LANGS[li]=='ar'?'ar-EG-u-nu-latn':LANGS[li],{day:'numeric',month:'long'})}, ${k?t('n_in',{n:k}):t('n_today')}`}

/* ---- loader */
let W=null;const lc=$('#lc'),dp=Math.min(devicePixelRatio,low?1.25:1.5);
{const msg={w:Math.round(innerWidth*dp*.8),h:Math.round(innerHeight*dp*.8),font:new URL('f/anybody.woff2',location.href).href,name:t('name')};
  if(lc.transferControlToOffscreen&&window.Worker&&!Q.has('nowk')){try{const w=new Worker('loader.js');const o=lc.transferControlToOffscreen();w.postMessage({...msg,canvas:o},[o]);W=w}catch(e){W=null}}
  if(!W){W={postMessage:d=>handle({data:d}),terminate(){handle({data:{stop:1}})}};document.fonts.load('900 40px Anybody').finally(()=>W.postMessage({...msg,canvas:lc}))}
  addEventListener('resize',()=>W?.postMessage({size:[Math.round(innerWidth*dp*.8),Math.round(innerHeight*dp*.8)]}));addEventListener('pointermove',e=>W?.postMessage({ptr:[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2]}))}
let prog=0,shownP=0;const step=v=>{prog=Math.max(prog,v)};
const lt=setInterval(()=>{shownP+=Math.min(.022,(prog-shownP)*.14);if(prog>=1&&shownP>.985)shownP=1;W?.postMessage({p:shownP});$('#ld').setAttribute('aria-valuenow',Math.round(shownP*100));if(shownP>=1){clearInterval(lt);W?.postMessage({done:1});setTimeout(()=>{root.classList.add('ready');$('#go').focus({preventScroll:true})},650)}},33);

/* ---- sections */
const els=$$('section[data-s]');const secs=els.map(e=>({id:e.dataset.s,el:e,pin:$('.pin',e),cues:$$('[data-in]',e).map(c=>({c,a:+c.dataset.in,b:+(c.dataset.out??9)}))}));
const layout=()=>{const vh=innerHeight;for(const s of secs){s.top=s.el.offsetTop;s.h=s.el.offsetHeight;s.run=Math.max(1,s.h-vh)}X.vh=vh};

/* ---- input */
const io={ndc:new THREE.Vector2(0,0),sx:0,sy:0,vx:0,vy:0,speed:0,down:false,hold:0,moved:0,touch:coarse,ray:new THREE.Ray(),cam:null};
const rc=new THREE.Raycaster(),pl=new THREE.Plane(),tv=new THREE.Vector3();
io.plane=(y,out)=>{pl.set(tv.set(0,1,0),-y);return io.ray.intersectPlane(pl,out)};
io.plane2=(z,out)=>{pl.set(tv.set(0,0,1),-z);return io.ray.intersectPlane(pl,out)};
let raw=[0,0],prev=[0,0],dn=null,cursor=0;X.cursor=v=>cursor=v;
const ui=e=>e.target.closest?.('a,button,input,table,#menu,footer');
addEventListener('pointermove',e=>{raw=[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2];io.moved++;io.touch=e.pointerType==='touch';const c=$('#cur');c.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;c.classList.toggle('ui',!!ui(e));if(dn&&Math.hypot(e.clientX-dn.x,e.clientY-dn.y)>14)dn.mv=1},{passive:true});
addEventListener('pointerdown',e=>{if(ui(e)||e.button)return;raw=[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2];io.touch=e.pointerType==='touch';if(io.touch){prev=[...raw];io.ndc.set(...raw)}dn={x:e.clientX,y:e.clientY,t:performance.now()};io.down=true;io.moved+=3;aim();const s=act?.sc;if(s?.grab?.(io))dn.g=1});
const up=e=>{if(!dn)return;const d=dn;dn=null;io.down=false;const s=act?.sc;if(d.g)s?.release?.();else if(e.type==='pointerup'&&performance.now()-d.t<320&&!d.mv){aim();s?.click?.(io);pts.push([sy/total,io.ndc.x,1])}io.hold=0};
addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('blur',()=>{dn=null;io.down=false;io.hold=0});
addEventListener('touchmove',e=>{if(act?.sc?.busy)e.preventDefault()},{passive:false});addEventListener('contextmenu',e=>{if(!ui(e))e.preventDefault()});
addEventListener('keydown',e=>{if(e.target.closest?.('a,button'))return;if(e.key==='Enter'&&live){aim();act?.sc?.click?.(io)}if(e.key==='Shift'){io.down=true;io.key=1}if(e.key==='Escape')menu(false);if(live&&$('#menu').hidden&&!e.ctrlKey&&!e.altKey&&!e.metaKey){const y={ArrowDown:1,ArrowUp:-1}[e.key],x={ArrowRight:1,ArrowLeft:-1}[e.key];if(y){e.preventDefault();const to=clamp((lenis?.targetScroll??scrollY)+y*innerHeight*.3,0,root.scrollHeight);lenis?lenis.scrollTo(to):scrollTo(0,to)}else if(x){e.preventDefault();const L=[...secs.map(q=>q.id),'end'],n=L.indexOf(X.cur)+x*(X.rtl?-1:1);if(L[n])go(L[n])}}secret(e.key)});addEventListener('keyup',e=>{if(e.key==='Shift'){io.down=false;io.key=0;io.hold=0}});
function aim(){if(!io.cam)return;io.ndc.set(...raw);if(act?.cut!=null&&act.off)io.ndc.y-=act.off*2;rc.setFromCamera(io.ndc,io.cam);io.ray.copy(rc.ray)}

/* ---- renderer */
let R,post,live=false,act=null,sy=0,total=1,scale=+Q.get('film')||1,skip=false,lastT=0,frames=[],vel=new THREE.Vector2(),lenis,gold=0,flash=0,off=0,fr=0;
const envs={};X.env=n=>envs[n]??=makeEnv(R,SC.ENV[n]);let gt;X.grass=()=>gt??=img('grass',low?'':'-2').then(x=>{x.wrapS=x.wrapT=THREE.RepeatWrapping;x.anisotropy=8;return x});
const cv=$('#gl');let ok=true;
try{R=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',stencil:false});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;R.autoClear=false;post=new Post(R,low)}catch(e){ok=false}
function size(){const w=innerWidth,h=innerHeight,m=low?1.5:1.5;const pr=Math.min(devicePixelRatio,m)*scale;const cap=Math.sqrt(Math.min(1,(low?1.1e6:2.4e6)/(w*h*pr*pr)));R.setPixelRatio(pr*cap);R.setSize(w,h,false);const v=R.getDrawingBufferSize(new THREE.Vector2());post.size(v.x,v.y);X.h=v.y;for(const s of secs)if(s.ok){fitCam(s.sc,w/h)}layout();total=Math.max(1,root.scrollHeight-h)}
const fitCam=(c,a)=>{if(c.camera.isPerspectiveCamera){c.camera.aspect=a;c.camera.updateProjectionMatrix()}c.resize?.(a)};
async function make(s){if(s.pr)return s.pr;const f=SC[s.id];if(!f)return;return s.pr=(async()=>{const c=f(X);try{await c.init()}catch(e){console.warn('scene',s.id,e.message);s.bad=1;return}
  fitCam(c,innerWidth/innerHeight);const dummy={...io,cam:c.camera,moved:9,speed:0,hold:0,down:false,vx:0,vy:0};const h=X.hint,sa=X.snd;X.hint=()=>{};X.snd=mute;try{c.update(.5,.016,1,dummy)}catch(e){console.warn(s.id,e)}X.hint=h;X.snd=sa;
  await R.compileAsync(c.scene,c.camera).catch(()=>{});
  // upload textures and shadow programs now, one frame each, never while the scene is on screen
  // three moments, everything visible: a scene hides things until they are due, and those must be uploaded too
  for(const p of[.02,.98,.5]){await idle();const h=X.hint,sa=X.snd,dr=X.say;X.hint=X.say=()=>{};X.snd=mute;try{c.update(p,.016,1,dummy)}catch(e){console.warn(s.id,e)}X.hint=h;X.snd=sa;X.say=dr;
    const tm=post.B,sz=tm.scissorTest;R.setRenderTarget(tm);tm.scissorTest=true;tm.scissor.set(0,0,2,2);c.scene.traverse(o=>{o._v=o.visible;o.visible=true;o._fc=o.frustumCulled;o.frustumCulled=false});R.render(c.scene,c.camera);c.scene.traverse(o=>{if('_v' in o){o.visible=o._v;o.frustumCulled=o._fc}});tm.scissorTest=sz;R.setRenderTarget(null)}
  if(c.word)redraw.push(()=>c.word.redraw?.());s.sc=c;s.ok=1;if(live)c.resize?.(innerWidth/innerHeight)})()}
const mute={hit(){},amt(){},say(){}};const idle=()=>new Promise(r=>(window.requestIdleCallback||(f=>setTimeout(f,30)))(()=>r(),{timeout:400}));

/* ---- voices, hints, messages */
let sub=null;const subs=()=>{$('#sub').innerHTML=sub?`<span>${SAY[sub][li]}</span>`:''};
const speak=id=>{if(SAY[id]&&live)X.snd.say(id,on=>{sub=on?id:null;subs()})};
X.say=(k,n)=>{const e=$('#drm');e.textContent=t(k,{n});e.classList.remove('on');void e.offsetWidth;e.classList.add('on')};
X.hint=(on,k)=>{const e=$('#hold');e.classList.toggle('on',!!on);e.style.setProperty('--k',k)};
X.hall=i=>{const k=SC.TEN[i],e=$('#tent');const key='t'+k;if(e.dataset.t!==key){e.dataset.t=key;e.innerHTML=t(key);e.classList.remove('on');void e.offsetWidth;e.classList.add('on');$$('#tenb button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))}};
X.flash=()=>{flash=1};X.keep=p=>X.keepPaths.push(p.map(v=>[v.x,v.z]));
const pts=[];// the visitor's own line

/* ---- frame */
function where(){let i=0;while(i<secs.length-1&&sy>=secs[i+1].top-.5)i++;const s=secs[i],n=secs[i+1];const y=sy-s.top;return{i,s,n,p:clamp(y/s.run),cut:n?clamp((n.top-sy)/X.vh,0,2):2}}
let kP=null;
function tick(now){requestAnimationFrame(tick);if(!live)return;
  lenis?.raf(now);
  if(skip&&(fr^=1))return;const raw_=(now-lastT)/1000;lastT=now;const dt=Math.min(.05,raw_);
  if(raw_<.5){frames.push(raw_*1000);if(frames.length>90)adapt()}
  sy=scrollY;const w=where(),v=(sy-(tick.y??sy))/X.vh;tick.y=sy;
  io.sx=damp(io.sx,calm?0:raw[0],3.2,dt);io.sy=damp(io.sy,calm?0:raw[1],3.2,dt);io.vx=raw[0]-prev[0];io.vy=raw[1]-prev[1];io.speed=damp(io.speed,Math.hypot(io.vx,io.vy),12,dt);prev=[...raw];
  if(io.down&&(io.key||!dn?.g))io.hold=(dn&&dn.mv&&!io.touch?io.hold:io.hold)+dt;if(io.down&&dn?.g)io.hold=0;
  const two=w.n&&w.cut<1,A=w.s,B=two?w.n:null,main=two&&w.cut<.5?w.n:w.s;act=main.ok?{sc:main.sc,cut:two?w.cut:null,off:two?(main===w.s?(1-w.cut)*.32:-w.cut*.32):0}:null;
  if(act){io.cam=act.sc.camera;aim()}
  const T=now/1000;for(const s of secs){const on=s===A||s===B;if(s.on!==on){s.on=on;s.el.classList.toggle('live',on)}if(!on)continue;const p=s===A?w.p:0;s.p=p;
    if(s.ok){if(s!==main){const h=io.hold,d=io.down,m=io.ndc.clone();io.hold=0;io.down=false;s.sc.update(p,dt,T,io);io.hold=h;io.down=d}else{const c=cursor;cursor=0;s.sc.update(p,dt,T,io);$('#cur').dataset.k=cursor}}
    const q=s===A?w.p:(1-w.cut)*.0-.01;for(const c of s.cues){const o=q>=c.a&&q<c.b;if(o!==c.o){c.o=o;c.c.classList.toggle('on',o)}}s.el.style.setProperty('--p',p.toFixed(4))}
  if(main.id!==X.cur&&!(X.cur==='end'&&sy>$('footer').offsetTop-X.vh*.5)){X.cur=main.id;root.dataset.sec=main.id;X.snd.scene(main.id);$$('#rail a').forEach(a=>a.classList.toggle('on',a.dataset.g===main.id));if(main.id!=='lusail')X.hint(0,0);store.set('at',main.id)}
  if(!two&&w.p>.02&&w.p<.9)speak(main.id);
  X.snd.tick(clamp(io.hold*1.4-.25));
  if(!pts.length||Math.abs(sy/total-pts[pts.length-1][0])>.0022||Math.abs(raw[0]-pts[pts.length-1][1])>.12)if(pts.length<2600)pts.push([sy/total,raw[0],0]);
  $('#rail').style.setProperty('--y',(sy/total).toFixed(4));
  gold=damp(gold,off>now?1:0,3,dt);flash=Math.max(0,flash-dt*1.4);
  const a=A.ok?A.sc:null,b=B?.ok?B.sc:null;vel.y=damp(vel.y,calm?0:clamp(v*.0043/Math.max(dt,.004),-.05,.05),14,dt);
  if(a||b){const g=(a||b).grade;const e0=g.exp;if(flash)g.exp=e0*(1+flash*1.3);post.render(a||b,a?b:null,a&&b?w.cut:2,T%100,vel,gold);g.exp=e0}
  if(sy>$('footer').offsetTop-X.vh*.5&&X.cur!=='end'&&main===secs[secs.length-1]){X.cur='end';$$('#rail a').forEach(a=>a.classList.toggle('on',a.dataset.g==='end'));X.snd.scene('end')}
  if(sy>secs[secs.length-1].top+secs[secs.length-1].h-X.vh*.6)poster();juggle(now,dt)}
function adapt(){if(Q.has('film')){frames=[];return}const s=frames.slice().sort((a,b)=>a-b),m=s[45];frames=[];perf.push(m);if(m<8.2&&!skip){skip=true;return}const tgt=skip?18.5:18;if(m>tgt+1.5&&scale>.5){scale=Math.max(.5,scale*(m>28?.76:.87));size()}else if(m<(skip?17.2:17)&&scale<1&&++adapt.k>6){adapt.k=0;scale=Math.min(1,scale*1.08);size()}}adapt.k=0;const perf=[];

/* ---- travel: the line draws a ten, the ten opens */
const ten=$('#ten');let going=false;
function go(id,first){const s=secs.find(q=>q.id===id);const y=id==='end'?$('footer').offsetTop:s.top+2;menu(false);if(going)return;going=true;if(s&&!s.ok)make(s);if(calm){scrollTo(0,y);going=false;return}ten.className.baseVal='draw';X.snd.hit('stitch');
  setTimeout(async()=>{const t0=performance.now();while(s&&!s.ok&&!s.bad&&performance.now()-t0<9000)await new Promise(r=>setTimeout(r,60));lenis?lenis.scrollTo(y,{immediate:true,force:true}):scrollTo(0,y);tick.y=y;ten.className.baseVal='open';setTimeout(()=>{ten.className.baseVal='';going=false},900)},1050)}
function menu(on){const m=$('#menu');const o=on??m.hidden;if(o===!m.hidden)return;if(o){m.hidden=false;requestAnimationFrame(()=>m.classList.add('on'));lenis?.stop();$('#menu a').focus({preventScroll:true});rope()}else{m.classList.remove('on');lenis?.start();setTimeout(()=>m.hidden=true,450);$('#mb').focus({preventScroll:true})}$('#mb').setAttribute('aria-expanded',o)}
let hov=null;function rope(){const m=$('#menu');if(m.hidden)return;const c=$('#rope'),r=m.getBoundingClientRect(),cur=$(`#menu a[data-g="${X.cur}"]`)||$('#menu a'),h=hov||cur,a=cur.getBoundingClientRect(),b=h.getBoundingClientRect(),d=X.rtl?-1:1,ax=X.rtl?a.right:a.left,bx=X.rtl?b.right:b.left;const x0=ax-26*d,y0=a.top+a.height/2,x1=bx-26*d,y1=b.top+b.height/2;c.setAttribute('viewBox',`0 0 ${r.width} ${r.height}`);const sag=Math.min(170,40+Math.abs(y1-y0)*.35);$('path',c).setAttribute('d',`M${X.rtl?r.width:0} ${y0-30}C${x0-90*d} ${y0-30} ${x0-60*d} ${y0} ${x0} ${y0}S${x0-sag*d} ${lerp(y0,y1,.5)} ${x1} ${y1}`);$('circle',c).setAttribute('cx',x1);$('circle',c).setAttribute('cy',y1);const im=$('#peek'),src=`i/${PEEK[h.dataset.g]}.webp`;if(im.getAttribute('src')!==src){im.classList.remove('on');im.onload=()=>im.classList.add('on');im.src=src}}
const PEEK={hero:'stadium',face:'face',rosario:'rosario',wall:'wall',napkin:'napkin',barca:'masia',dribble:'grass',losses:'tunnel',lusail:'lusail',cities:'miami',hall:'hall',numbers:'net',last:'confetti',end:'crowd'}
$$('#menu a,#rail a').forEach(a=>{a.addEventListener('click',e=>{e.preventDefault();go(a.dataset.g)});if(a.closest('#menu')){a.addEventListener('pointerenter',()=>{hov=a;rope();X.snd.hit('tick',0,.4)});a.addEventListener('focus',()=>{hov=a;rope()})}});
$('#mb').onclick=()=>menu();$('#mc').onclick=()=>menu(false);$$('.lang button').forEach(b=>b.onclick=()=>{lang(LANGS.indexOf(b.dataset.l));secs.forEach(s=>s.ok&&s.sc.resize?.(innerWidth/innerHeight));rope()});
const sb=$('#sb');const setS=on=>{on?X.snd.start():X.snd.stop();sb.setAttribute('aria-pressed',on);store.set('snd',on?1:0)};sb.onclick=()=>setS(sb.getAttribute('aria-pressed')!=='true');
$('#top').onclick=()=>go('hero');$$('#tenb button').forEach((b,i)=>b.onclick=()=>{secs.find(s=>s.id==='hall').sc?.focusItem(i);X.snd.hit('bell',0,1,i)});

/* ---- start */
function begin(snd,to){root.classList.add('go');live=true;layout();size();if(snd)setS(true);lenis=calm?null:new Lenis({lerp:.095,wheelMultiplier:.95,autoRaf:false});if(to&&to!=='hero')go(to);else scrollTo(0,0);lastT=performance.now();X.snd.hit('kick');setTimeout(()=>{W?.terminate?.();W=null;$('#ld').remove()},1500)}
$('#go').onclick=()=>begin(true);$('#go2').onclick=()=>begin(false);
let R1;function rest(){return R1??=all()}
async function all(){for(const s of secs)if(!s.ok){await new Promise(r=>setTimeout(r,140));await make(s)}root.dataset.all=1}
(async()=>{lang(li);if(!ok){root.classList.add('nogl','ready','go');step(1);clearInterval(lt);$('#ld').remove();return}
  step(.06);await Promise.all([document.fonts.load('900 40px Anybody'),document.fonts.load('500 20px Archivo')]).catch(()=>{});step(.2);layout();
  const sp=[.35,.6,.8];let k=0;const iv=setInterval(()=>step(Math.min(.5,prog+.012)),120);R.setSize(innerWidth,innerHeight,false);size();await make(secs[0]);clearInterval(iv);step(.55);
  // cards are busiest while scenes are being prepared, so the title waits for them, but never for more than seven seconds
  {const n=setInterval(()=>step(.55+.44*secs.filter(s=>s.ok).length/secs.length),150);await Promise.race([rest(),new Promise(r=>setTimeout(r,7000))]);clearInterval(n)}
  // two full pictures drawn behind the title, one of them a seam, so the first click costs nothing
  size();for(const[x,y]of[[secs[0],null],[secs[0],secs[1]]]){if(!x.ok||y&&!y.ok)continue;for(const q of[x,y])if(q){fitCam(q.sc,innerWidth/innerHeight);const sa=X.snd;X.snd=mute;q.sc.update(.02,.016,1,{...io,cam:q.sc.camera});X.snd=sa}post.render(x.sc,y?.sc||null,y?.5:2,1,vel,0);await idle()}step(1);
  const at=store.get('at');if(at&&at!=='hero'&&NAMES[at]&&at!=='end'){const b=$('#go3');b.hidden=false;b.onclick=()=>begin(store.get('snd')==='1',at);const f=()=>b.textContent=t('resume',{x:NAMES[at][li]});f();redraw.push(f)}
  if(Q.has('s')){shownP=.99;const g=()=>{if(!root.classList.contains('ready'))return setTimeout(g,50);begin(false,null);const s=secs.find(q=>q.id===Q.get('s'));make(s).then(()=>{lenis?.scrollTo(s.top+s.run*(+Q.get('p')||0)+(+Q.get('d')||0)*innerHeight,{immediate:true,force:true})})};g()}
  requestAnimationFrame(tick)})();
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(ok&&(innerWidth!==size.w||Math.abs(innerHeight-size.h)>120||!coarse)){size.w=innerWidth;size.h=innerHeight;size()}rope()},120)});
let ttl='';document.addEventListener('visibilitychange',()=>{if(document.hidden){ttl=document.title;document.title=t('away');X.snd.pause(1);X.was=live;live=false}else{document.title=t('title');X.snd.pause(0);if(X.was){live=true;lastT=performance.now();frames=[]}}});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload()});

/* ---- the poster made of the visitor's own scroll */
let done=0;function poster(){if(done)return;done=1;const c=$('#pc'),g=c.getContext('2d'),w=c.width,h=c.height;const gr=g.createLinearGradient(0,0,0,h);g.fillStyle='#0B1626';g.fillRect(0,0,w,h);
  g.fillStyle='rgba(116,172,223,.10)';g.textAlign='center';g.font=`900 ${h*.62}px Anybody`;g.save();g.translate(w/2,h*.70);g.scale(.78,1);g.fillText('10',0,0);g.restore();
  for(let i=0;i<9000;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.03})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}
  let P=pts.slice().sort((a,b)=>a[0]-b[0]);if(P.length<30)P=Array.from({length:60},(_,i)=>[i/59,Math.sin(i*.4)*.5,0]);const L=[];let xx=0;P.forEach((q,i)=>{xx+=(q[1]-xx)*.26;L.push([w*(.5+xx*.46),h*(.07+q[0]*.80)]);if(q[2])for(let k=1;k<=16;k++){const a=k/16*6.283;L.push([w*(.5+xx*.40)+Math.sin(a)*24,h*(.07+q[0]*.80)-24+Math.cos(a)*24])}});
  const ds=secs.find(s=>s.id==='dribble'),dy=ds?ds.top/total:.5,k=X.keepPaths.at(-1);if(k){const at=L.findIndex(p=>p[1]>h*(.07+dy*.80));if(at>0){const o=L[at];L.splice(at,0,...k.map(([x,z])=>[o[0]+(x-k[0][0])*26,o[1]+(4.2-z)*9]))}}
  const ln=(lw,st,o=0)=>{g.lineWidth=lw;g.strokeStyle=st;g.lineCap=g.lineJoin='round';g.beginPath();L.forEach((p,i)=>i?g.quadraticCurveTo(L[i-1][0]+o,L[i-1][1],(p[0]+L[i-1][0])/2+o,(p[1]+L[i-1][1])/2):g.moveTo(p[0]+o,p[1]));g.stroke()};
  ln(13,'rgba(0,0,0,.35)',5);ln(8,'#74ACDF');g.setLineDash([9,11]);ln(8,'#F6F8FA');g.setLineDash([]);
  const e=L.at(-1);g.lineWidth=8;g.strokeStyle='#F6B40E';g.beginPath();g.arc(e[0],e[1]+46,44,0,7);g.stroke();
  g.fillStyle='#F6F8FA';g.textAlign='left';g.font=`800 ${w*.052}px Anybody`;g.fillText('Messi',w*.06,h*.955);g.textAlign='right';g.font=`500 ${w*.024}px Archivo`;g.fillText(new Date().toLocaleDateString('en',{day:'numeric',month:'long',year:'numeric'}),w*.94,h*.955);g.fillStyle='rgba(246,248,250,.65)';g.font=`500 ${w*.018}px Archivo`;g.fillText('Unofficial fan tribute',w*.94,h*.973)}
$('#dl').onclick=()=>$('#pc').toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='my-line-messi.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},'image/png');

/* ---- the hidden one: press 1 then 0, or tap the ten on his back three times */
let keyb='',J=null;function secret(k){if(k&&k.length===1){keyb=(keyb+k).slice(-2);if(keyb==='10'&&live)golden()}}
let taps=[];addEventListener('pointerup',e=>{if(X.cur!=='hero'||ui(e))return;if(Math.abs(e.clientX/innerWidth-.5)<.07&&e.clientY/innerHeight>.40&&e.clientY/innerHeight<.68){taps=[...taps.filter(x=>performance.now()-x<1600),performance.now()];if(taps.length>=3){taps=[];golden()}}});
function golden(){off=performance.now()+10000;X.snd.hit('peak');X.snd.hit('roar');const c=$('#jug');c.hidden=false;c.width=innerWidth;c.height=innerHeight;J={x:innerWidth*.5,y:-60,vx:60,vy:0,n:0,r:Math.max(34,innerWidth*.03),a:0,end:off};$('#jm').textContent=t('gold');$('#jm').classList.add('on')}
addEventListener('pointerdown',e=>{if(!J)return;const d=Math.hypot(e.clientX-J.x,e.clientY-J.y);if(d<J.r*2.1){J.n++;J.vy=-innerHeight*1.05;J.vx=(J.x-e.clientX)*7;J.end=off=Math.max(off,performance.now()+4500);X.snd.hit('touch');const b=Math.max(J.n,+store.get('jug')||0);store.set('jug',b);$('#jm').textContent=t('keep',{n:J.n,b})}},true);
function juggle(now,dt){if(!J)return;const c=$('#jug'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);if(now>J.end){J=null;c.hidden=true;$('#jm').classList.remove('on');return}J.vy+=innerHeight*1.75*dt;J.x+=J.vx*dt;J.y+=J.vy*dt;J.a+=J.vx*dt*.012;if(J.x<J.r||J.x>c.width-J.r){J.vx*=-.8;J.x=clamp(J.x,J.r,c.width-J.r)}if(J.y>c.height-J.r){J.y=c.height-J.r;J.vy*=-.66;if(J.n){J.n=0}}
  g.save();g.translate(J.x,J.y);const q=g.createRadialGradient(-J.r*.35,-J.r*.45,J.r*.1,0,0,J.r);q.addColorStop(0,'#fff3c4');q.addColorStop(.35,'#F6B40E');q.addColorStop(1,'#6b4300');g.fillStyle=q;g.beginPath();g.arc(0,0,J.r,0,7);g.fill();g.clip();g.rotate(J.a);g.strokeStyle='rgba(70,40,0,.65)';g.lineWidth=J.r*.045;const pg=(x,y,s,f)=>{g.beginPath();for(let i=0;i<6;i++){const a=i/5*6.283-1.57;g[i?'lineTo':'moveTo'](x+Math.cos(a)*s,y+Math.sin(a)*s)}if(f){g.fillStyle='rgba(90,52,0,.35)';g.fill()}g.stroke()};pg(0,0,J.r*.36,1);for(let i=0;i<5;i++){const a=i/5*6.283-1.57;g.beginPath();g.moveTo(Math.cos(a)*J.r*.36,Math.sin(a)*J.r*.36);g.lineTo(Math.cos(a)*J.r*.72,Math.sin(a)*J.r*.72);g.stroke();pg(Math.cos(a)*J.r*1.0,Math.sin(a)*J.r*1.0,J.r*.3,1)}g.restore()}
console.log('%cPress 1, then 0.','font:900 22px sans-serif;color:#F6B40E');
if(Q.has('test'))window.__L={async bench(step=.55){const out={};let last=performance.now(),cur=null,on=true;const f=n=>{if(!on)return;const d=n-last;last=n;if(cur&&d>1)(out[cur]??=[]).push(d);requestAnimationFrame(f)};requestAnimationFrame(f);for(const s of secs){while(!s.ok)await new Promise(r=>setTimeout(r,100));const n=22;for(let i=0;i<=n;i++){lenis.scrollTo(s.top+(s.run+innerHeight*.6)*i/n,{immediate:true});raw=[Math.sin(i)*.4,Math.cos(i*.7)*.4];io.moved++;await new Promise(r=>setTimeout(r,110));if(i===0)cur=s.id}cur=s.id}on=false;const r={};for(const k in out){const a=out[k].sort((x,y)=>x-y);r[k]=[a.length,+(1000/(a.reduce((p,c)=>p+c,0)/a.length)).toFixed(0),+a[a.length*.99|0].toFixed(0),+a.at(-1).toFixed(0)]}return{r,scale,skip,w:innerWidth,h:innerHeight,buf:[post.w,post.h]}},secs,go,make,X,io,post:()=>post,R,perf,get scale(){return scale},get skip(){return skip},set live(v){live=v},where,golden,begin,THREE,frame(id,p,o={}){const s=secs.find(q=>q.id===id);for(const c of s.cues)c.c.classList.toggle('on',p>=c.a&&p<c.b);secs.forEach(q=>q.el.classList.toggle('live',q===s));raw=o.m||[0,0];io.sx=raw[0];io.sy=raw[1];io.cam=s.sc.camera;act={sc:s.sc};X.cur=id;root.dataset.sec=id;const n=o.n||1,d=o.dt||.033;for(let i=0;i<n;i++){this.T=(this.T||5)+d;aim();io.hold=o.hold?(io.hold||0)+d:0;io.down=!!o.hold;io.moved=9;if(o.path){raw=o.path(i/n);io.speed=.05;aim()}s.sc.update(p,d,this.T,io)}scrollTo(0,s.top+s.run*p);post.render(s.sc,null,2,this.T%100,new THREE.Vector2(),0)}};
new IntersectionObserver(([e],o)=>{if(e.isIntersecting){e.target.classList.add('in');o.disconnect()}},{threshold:.45}).observe($('.mk'));

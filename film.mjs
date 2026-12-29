// films the site: the page's clock is stepped by hand, one picture per 1/30 s
import {chromium} from 'playwright-core';import http from 'http';import fs from 'fs';import path from 'path';
const D='dist',OUT='/home/claude/messi/film/fr',FPS=30,K=+process.env.K||.8,test=process.env.TEST;
const mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{const f=path.join(D,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});r.end(e?'':b)})}).listen(0);
const ex=fs.readdirSync('/opt/pw-browsers/chromium-1243').map(x=>`/opt/pw-browsers/chromium-1243/${x}/chrome`).find(fs.existsSync);
const b=await chromium.launch({executablePath:ex,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await b.newPage({viewport:{width:1920,height:1080}});
pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));
await pg.addInitScript(()=>{const pn=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window),st=window.setTimeout.bind(window),ct=window.clearTimeout.bind(window),V=window.__V={on:0,now:0,q:[],t:new Map,id:1e7,raf,st};
 performance.now=()=>V.on?V.now:pn();window.requestAnimationFrame=f=>V.on?(V.q.push(f),1):raf(n=>V.on?V.q.push(f):f(n));
 window.setTimeout=(f,ms=0,...a)=>{if(!V.on)return st(f,ms,...a);const i=V.id++;V.t.set(i,[V.now+ms,()=>f(...a)]);return i};window.clearTimeout=i=>{V.t.delete(i);ct(i)};
 V.start=()=>{V.now=pn();V.on=1};
 V.step=ms=>{V.now+=ms;for(const[i,[at,f]]of[...V.t])if(at<=V.now){V.t.delete(i);f()}const q=V.q;V.q=[];q.forEach(f=>f(V.now));
  for(const a of document.getAnimations()){if(a._s==null){a._s=V.now-16;a.pause()}const e=a.effect.getComputedTiming().endTime,c=V.now-a._s;if(c>=e&&e!==Infinity)a.finish();else a.currentTime=c}}});
await pg.goto(`http://localhost:${srv.address().port}/?test=1&film=${K}`);const T0=Date.now();
await pg.waitForFunction(()=>document.documentElement.classList.contains('ready')&&document.documentElement.dataset.all,null,{timeout:900000});console.log('loaded',(Date.now()-T0)/1000|0);
const G=await pg.evaluate(async()=>{const L=__L,s=L.X.snd;window.EV=[];const at=()=>+((__V.now-__V.z)/1000).toFixed(3);s.hit=(n,pan=0,vol=1,note)=>{if(__V.z)EV.push(['hit',at(),n,pan,vol,note??null])};s.scene=id=>EV.push(['scene',at(),id]);s.say=()=>{};s.tick=h=>EV.push(['mix',at(),+h.toFixed(2),{...s.a}]);
 const c=document.createElement('style');c.textContent='::-webkit-scrollbar{display:none}html{scrollbar-width:none}';document.head.append(c);
 document.querySelector('#go2').click();await new Promise(r=>__V.st(r,2500));document.querySelector('#ld')?.remove();const o={vh:innerHeight,s:L.secs.map(q=>[q.id,q.top,q.run]),f:document.querySelector('footer').offsetTop,max:document.documentElement.scrollHeight-innerHeight};__V.start();__V.z=__V.now;return o});
const S=Object.fromEntries(G.s.map(([i,t,r])=>[i,[t,r]])),Y=(i,p)=>i==='end'?p:S[i][0]+S[i][1]*p;
// seconds, section, how far through it
const KF=[[0,'hero',0],[3.2,'hero',.02],[5.2,'hero',.55],[6.6,'face',.25],[9.2,'face',.62],[10.5,'rosario',.28],[12.6,'rosario',.80],[13.7,'wall',.25],[15.7,'wall',.85],[16.8,'napkin',.30],[18.9,'napkin',.90],[20,'barca',.04],[25.6,'barca',.94],[26.7,'dribble',.30],[30.6,'dribble',.33],[31.8,'losses',.14],[35.2,'losses',.85],[36.4,'lusail',.06],[37.7,'lusail',.36],[41.4,'lusail',.42],[43.4,'lusail',.92],[44.6,'cities',.12],[48,'cities',.93],[49.1,'hall',.42],[52.4,'hall',.72],[53.5,'numbers',.07],[56.6,'numbers',.86],[58.6,'last',.10],[62,'last',.97],[63.6,'end',G.f],[64.8,'end',G.f+40],[66.2,'end',G.max],[70,'end',G.max]].map(([t,i,p])=>[t,Y(i,p)]);
const mono=(P,t)=>{const n=P.length;if(t<=P[0][0])return P[0][1];if(t>=P[n-1][0])return P[n-1][1];let i=0;while(t>P[i+1][0])i++;const d=k=>(P[k+1][1]-P[k][1])/(P[k+1][0]-P[k][0]),m=k=>{if(k===0||k===n-1)return 0;const a=d(k-1),b=d(k);return a*b<=0?0:2*a*b/(a+b)};const h=P[i+1][0]-P[i][0],u=(t-P[i][0])/h,u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*P[i][1]+(u3-2*u2+u)*h*m(i)+(-2*u3+3*u2)*P[i+1][1]+(u3-u2)*h*m(i+1)};
// a run that beats the four defenders, in metres on the pitch
const GP=await pg.evaluate(()=>{const s=__L.secs.find(q=>q.id==='dribble').sc,K=s.camera,V=K.position.clone().constructor;s.update(.3,.016,1,{...__L.io,sx:0,sy:0,cam:K,hold:0,down:false});K.updateMatrixWorld();return[[0,2.7],[3.4,.5],[3.8,-3],[2.4,-5.6],[1.5,-7.4]].map(([x,z])=>{const v=new V(x,0,z).project(K);return[(v.x+1)*960,(1-v.y)*540]})});
const GOAL=[[27.15,...GP[0]],...GP.map((g,i)=>[27.45+i*.352,...g])];console.log(JSON.stringify(GOAL));
// the hand
const M=[[0,1500,860],[.6,1120,640],[1.2,930,480],[1.7,990,560],[2.2,900,700],[2.8,960,430],[3.6,1010,520],[5,1240,700],[6.6,900,420],[7.4,1230,430],[8.2,1360,560],[9.0,1250,470],[10.5,1100,640],[12.4,820,600],[14,1240,600],[15.7,1300,420],[17,800,560],[18.8,1010,620],[20,1300,520],[23,1180,470],[25.6,1320,560],...GOAL,[30.8,1130,420],[32,820,520],[35,760,560],[36.6,980,640],[37.8,960,590],[41.3,965,585],[43,1250,480],[44.8,1080,560],[48,1200,480],[49.2,700,420],[50,1285,340],[50.9,1292,352],[51.6,1190,680],[52.4,1180,690],[54,900,560],[56.6,1240,500],[60,1000,560],[62,1100,520],[64.2,560,520],[66.2,900,420],[67.4,960,520],[70,980,530]];
const pt=t=>[mono(M.map(k=>[k[0],k[1]]),t),mono(M.map(k=>[k[0],k[2]]),t)];
const A=[[2.45,'down'],[2.53,'up'],[7.9,'down'],[7.98,'up'],[27.45,'down'],[28.95,'up'],[37.85,'down'],[41.3,'up'],[50.5,'down'],[50.58,'up']];
const N=test?+test:70*FPS,from=+process.env.FROM||0;let ai=0;const t1=Date.now();
for(let f=0;f<N;f++){const t=f/FPS;const[x,y]=pt(t);await pg.mouse.move(x,y);while(ai<A.length&&A[ai][0]<=t){await pg.mouse[A[ai][1]]();ai++}
 await pg.evaluate(y=>new Promise(r=>{window.scrollTo(0,y);__V.raf(()=>{__V.step(1000/30);r()})}),mono(KF,t));
 await pg.screenshot({path:`${OUT}/${String(f).padStart(5,'0')}.jpg`,type:'jpeg',quality:93,timeout:120000,animations:'allow',caret:'initial'});if(f%60===0){console.log(f,((Date.now()-t1)/1000|0)+'s');fs.writeFileSync(OUT+'/../ev.json',JSON.stringify(await pg.evaluate(()=>EV)))}}
fs.writeFileSync(OUT+'/../ev.json',JSON.stringify(await pg.evaluate(()=>EV)));console.log('done');await b.close();srv.close();

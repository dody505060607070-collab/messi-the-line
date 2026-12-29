import {build} from 'esbuild';import fs from 'fs';import {T,NAMES,SOURCES,FACE} from './src/content.js';import {SEASONS} from './src/scenes-data.js';
// the studio's line, signed under its name; the ball in style.css rolls along the same path
const SIGN='M15 70C190 10 330 14 470 58S700 116 760 62 700-6 668 44 760 118 930 74 1240 20 1585 62';
const out='dist';fs.rmSync(out,{recursive:true,force:true});fs.cpSync('pub',out,{recursive:true});
const t=k=>`data-t="${k}">${T[k][0]}`;const c=(k,a,b,cls='',tag='p')=>`<${tag} class="c ${cls}" data-in="${a}"${b!=null?` data-out="${b}"`:''} ${t(k)}</${tag}>`;
const sec=(id,h,inner)=>`<section id="${id}" data-s="${id}" style="--h:${h}"><div class="pin">${inner}</div></section>`;
const ids=Object.keys(NAMES);
const TABLE=[['q_bar','2004–2021',778,672,35],['q_psg','2021–2023',75,32,3],['q_mia','2023–',126,107,4],['q_arg','2005–2026',208,126,5]];const sum=i=>TABLE.reduce((a,r)=>a+r[i],0);
if(sum(2)!==1187||sum(3)!==937||sum(4)!==47||SEASONS.reduce((a,s)=>a+s[1],0)!==672)throw new Error('the numbers do not add up');
const body=`
<a class="skip" href="#facts" data-t="q_1">${T.q_1[0]}</a>
<canvas id="gl" aria-hidden="true"></canvas>
<div id="ld" role="progressbar" aria-label="${T.loading[0]}" data-al="loading" aria-valuemin="0" aria-valuemax="100"><canvas id="lc"></canvas><div class="go"><button id="go" class="b1" ${t('begin')}</button><button id="go2" class="b2" ${t('begin2')}</button><button id="go3" class="b2" hidden></button></div></div>
<p id="nogl" class="nogl" ${t('nogl')}</p>
<header><a href="#hero" id="top"><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M3 26C10 26 9 9 16 9s3 17 9 17 6-6 6-10"/><circle cx="31" cy="13" r="2.6"/></svg><span data-t="name">${T.name[0]}</span></a>
<nav class="tools">
<button id="sb" aria-pressed="false" aria-label="${T.snd[0]}" data-al="snd"><svg viewBox="0 0 44 20" aria-hidden="true"><path d="M2 10H42"/><path d="M2 10C6 -2 8 22 13 10S20 0 23 10s6 9 9 0 5-5 10 0"/></svg></button>
<button id="mb" aria-expanded="false" aria-controls="menu"><span data-t="menu">${T.menu[0]}</span></button></nav></header>
<nav id="rail" aria-label="${T.menu[0]}" data-al="menu"><i></i>${ids.map(i=>`<a href="#${i}" data-g="${i}"><span data-n="${i}">${NAMES[i][0]}</span></a>`).join('')}</nav>
<div id="menu" hidden role="dialog" aria-modal="true" aria-label="${T.menu[0]}"><svg id="rope" aria-hidden="true"><path/><circle r="9"/></svg><img id="peek" alt=""><button id="mc" ${t('close')}</button><ol>${ids.map(i=>`<li><a href="#${i}" data-g="${i}" data-n="${i}">${NAMES[i][0]}</a></li>`).join('')}</ol><p ${t('keys')}</p></div>
<svg id="ten" viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path pathLength="1" d="M-6 40C10 44 18 34 31 20L36 15V46"/><path pathLength="1" d="M36 46C42 52 50 50 50 36V28C50 18 55 14 61 14S72 18 72 28v6c0 10-5 13-11 13s-11-4-11-13"/></svg>
<div id="cur" aria-hidden="true"><i></i></div><canvas id="jug" hidden aria-hidden="true"></canvas><p id="jm" role="status"></p><p id="sub" aria-live="polite"></p>
<div id="hold" aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34"/><circle cx="40" cy="40" r="34" pathLength="1"/></svg><span ${t('u_hold')}</span></div>
<main>
${sec('hero',2.9,`<h1 class="sr" data-t="title">${T.title[0]}</h1><div id="next" class="c" data-in="-.1" data-out=".16"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="M0 60V0M0 60H60M0 47A13 13 0 0 1 13 60"/><path class="flag" d="M0 0L17 6 0 13"/></svg><div><span ${t('n_next')}</span><b></b><small></small></div></div>${c('h_hint',-.1,.16,'hint')}${c('h_sky',.24,.56,'side')}${c('h_ball',.82,null,'low')}`)}
${FACE?sec('face',2.2,`${c('v_1',.10,.94,'h h-f','h2')}${c('v_2',.22,.94,'t t-f')}${c('v_3',.34,.94,'s s-f')}`):''}
${sec('rosario',2.4,`${c('r_1',.04,.94,'h h-tl','h2')}${c('r_2',.22,.94,'t t-tl')}${c('r_3',.58,.94,'s s-br')}`)}
${sec('wall',2.9,`${c('w_1',.06,.36,'t t-w')}${c('w_2',.38,.66,'t t-w')}${c('w_3',.68,.97,'t t-w')}`)}
${sec('napkin',2.7,`${c('p_1',.03,.97,'h h-n','h2')}${c('p_2',.30,.97,'t t-n')}${c('p_3',.66,.97,'s s-n')}`)}
${sec('barca',7,`${c('b_1',.0,.16,'h h-b','h2')}${c('b_2',.02,.16,'t t-b')}${c('b_m1',.065,.145,'t t-m')}${c('b_m2',.155,.23,'t t-m')}${c('b_m3',.34,.46,'t t-m')}${c('b_3',.93,null,'t t-e')}`)}
${sec('dribble',2.2,`${c('dr_1',.0,.96,'h h-d','h2')}<p id="drm" role="status"></p>`)}
${sec('losses',4,`${c('l_1',.05,.97,'h h-l','h2')}<ol class="fall">${['l_a','l_b','l_c','l_d'].map((k,i)=>`<li class="c" data-in="${[.24,.40,.56,.72][i]}" data-out=".97" ${t(k)}</li>`).join('')}</ol>${c('l_e',.82,.97,'t t-l')}`)}
${sec('lusail',3.8,`${c('u_2',.02,.20,'t t-u0')}${c('u_1',.27,.96,'h h-u','h2')}${c('u_3',.58,.96,'t t-u')}<blockquote class="c q" data-in=".74" data-out=".985"><p ${t('u_4')}</p><a href="${SOURCES.find(x=>x[0].includes('Puede'))[1]}" rel="noopener" target="_blank" ${t('u_src')}</a></blockquote>`)}
${sec('cities',3.3,`${c('c_1',.03,.38,'h h-c1','h2')}${c('c_2',.08,.38,'t t-c1')}${c('c_3',.60,.97,'h h-c2','h2')}${c('c_4',.66,.97,'t t-c2')}`)}
${sec('hall',2.6,`${c('t_1',.02,.98,'h h-t','h2')}${c('t_2',.08,.98,'s s-t')}<p id="tent" class="t" aria-live="polite"></p><div id="tenb">${['2009','2010','2011','2012','2015','2019','2021','2023','World Cup','Copa América'].map(y=>`<button aria-pressed="false" ${/^\d/.test(y)?`>${y}`:t(y==='World Cup'?'e_wc':'e_ca')}</button>`).join('')}</div>`)}
${sec('numbers',4.6,`${c('m_1',.03,.27,'t t-k')}${c('m_2',.29,.51,'t t-k')}${c('m_3',.53,.75,'t t-k')}${c('m_4',.77,.99,'t t-k')}`)}
<div id="facts"><h2 class="h" ${t('q_1')}</h2><table><thead><tr>${['q_team','q_y','q_m','q_g','q_t'].map(k=>`<th scope="col" ${t(k)}</th>`).join('')}</tr></thead><tbody>${TABLE.map(r=>`<tr><th scope="row" ${t(r[0])}</th><td><bdi>${r[1]}</bdi></td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row" ${t('q_tot')}</th><td><bdi>2004–2026</bdi></td><td>${sum(2).toLocaleString('en')}</td><td>${sum(3)}</td><td>${sum(4)}</td></tr></tfoot></table><p class="s" ${t('q_n')}</p></div>
${sec('last',4.2,`${c('z_2',.05,.32,'t t-z')}${c('z_3',.36,.60,'t t-z')}${c('z_1',.88,null,'h h-z','h2')}`)}
</main>
<footer id="end"><div class="fl"><canvas id="pc" width="1440" height="1800" role="img" aria-label="${T.f_1[0]}"></canvas><div class="ft"><h2 class="h" ${t('f_1')}</h2><p class="t" ${t('f_2')}</p><button id="dl" class="b1" ${t('f_dl')}</button><a class="b2" href="#hero" data-top ${t('f_top')}</a></div></div>
<a class="mk" href="https://abdelrahmanstudio.store/" target="_blank" rel="noopener" aria-label="Made by Abdelrahman Studio, opens abdelrahmanstudio.store"><span class="mb">Made by</span><strong><span>Abdelrahman</span> <span>Studio</span></strong><svg viewBox="0 0 1600 120" aria-hidden="true"><path pathLength="1" d="${SIGN}"/><circle r="15"/></svg><span class="mu">abdelrahmanstudio.store</span></a><p class="cr">Unofficial fan tribute. <a href="/credits">Sources and photo credits</a></p></footer>`;
const url='https://messi-the-line.vercel.app';
const html=`<!doctype html><html lang="en" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${T.title[0]}</title><meta name="description" content="${T.desc[0]}"><meta name="theme-color" content="#0B1626"><link rel="canonical" href="${url}/"><meta property="og:type" content="website"><meta property="og:url" content="${url}/"><meta property="og:title" content="${T.title[0]}"><meta property="og:description" content="${T.desc[0]}"><meta property="og:image" content="${url}/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="icon.png"><link rel="preload" href="f/anybody.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="style.css"></head><body>${body}<script type="module" src="app.js"></script></body></html>`;
fs.writeFileSync(out+'/index.html',html);
// sources and licences live on their own quiet page: the photo licences require the names
fs.writeFileSync(out+'/credits.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sources and credits | Messi, in one line</title><meta name="description" content="Unofficial fan tribute to Lionel Messi: where every number and photograph comes from."><link rel="icon" href="/icon.svg"><style>
@font-face{font-family:An;src:url(/f/anybody.woff2);font-weight:100 900;font-stretch:50% 150%}@font-face{font-family:Ar;src:url(/f/archivo.woff2);font-weight:100 900}
*{margin:0;box-sizing:border-box}body{background:#0B1626;color:#F6F8FA;font:500 1.05rem/1.55 Ar,sans-serif;padding:clamp(28px,7vw,90px) clamp(18px,6vw,100px)}a{color:#74ACDF;text-underline-offset:.2em}a:focus-visible{outline:3px solid #F6F8FA;outline-offset:3px}h1,h2{font-family:An,sans-serif;font-weight:900;font-stretch:125%;line-height:1.05}h1{font-size:clamp(2.1rem,6vw,5rem);margin:.7em 0}h2{font-size:1.5rem;margin:2.2em 0 .8em}ul{list-style:none;padding:0;display:grid;gap:.7em}li a{margin-left:.7em}p{max-width:66ch;margin-bottom:1em}
</style><a href="/">Back to the site</a><h1>Sources and credits</h1><p>${T.f_no[0]}</p><h2>Photographs and sound</h2><p>${T.f_img[0]}</p><p>${T.f_code[0]}</p><h2>Facts</h2><ul>${SOURCES.map(([n,...u])=>`<li>${n} ${u.filter(Boolean).map(x=>`<a href="${x}" rel="noopener" target="_blank">${new URL(x).hostname.replace('www.','')}</a>`).join(' ')}</li>`).join('')}</ul></html>`);fs.copyFileSync('src/style.css',out+'/style.css');
await build({entryPoints:{app:'src/main.js',loader:'src/loader.worker.js'},bundle:true,minify:true,format:'iife',target:'es2022',outdir:out,logLevel:'warning',define:{'import.meta.url':'""'}});
console.log(fs.readdirSync(out).map(f=>f+' '+(fs.statSync(out+'/'+f).size/1024|0)+'K').join(', '));

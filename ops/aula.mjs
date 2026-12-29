import {readFileSync} from 'node:fs';
import {content,renderPage} from './contenido.mjs';
import {escapeHtml as e} from './escape.mjs';

const n=i=>String(i).padStart(2,'0');

const svg={
 next:'M4 12h16m-7-7 7 7-7 7', out:'M5 19 19 5M6 5h13v13',
 down:'M12 3v18m-7-7 7 7 7-7',close:'M5 5l14 14M5 19 19 5',
 email:'M3 5h18v14H3ZM3 6l9 7 9-7',check:'M4 12l5 5L20 6',
 copy:'M9 9h11v12H9zM15 5V3H4v12h1',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 book:'M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14',
};
const icons=`<svg aria-hidden="true" class="icons">${Object.entries(svg).map(([id,path])=>`<symbol id="${id}" viewBox="0 0 24 24"><path d="${path}"/></symbol>`).join('')}<symbol id="play" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M6 3v18l15-9z"/></symbol></svg>`;
const icon=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;

export const guideSlug='guia-gratuita-de-ia';
const play=`<span class="play">${icon('play')}</span>`;
export function youtubeId(src){
  const u=new URL(src);
  const id=u.hostname==='youtu.be'?u.pathname.slice(1):['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)
    ?(u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)$/)?.[1]):'';
  if(u.protocol!=='https:'||!id||!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error('Enlace de YouTube inválido');
  return id;
}
export function showcase(films,data=content) {
 const ui=labels(data);
 const slides=films.map((film,i)=>{
   const {title,caption,youtube,video,duration,poster}=film;
   const id=youtube?youtubeId(youtube):'';
   if(!id&&(!video||!poster))throw Error('Falta el vídeo de portada');
   const pic=poster||'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';
   const source=id?'data-youtube':`data-film="${e(video)}" data-title="${e(title)}"`;
   const embed=id?`<template><iframe class="cinema" title="${e(title)} ${ui.youtube}"
     src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&amp;playsinline=1&amp;rel=0"
     allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share"
     referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></template>`:'';
   const detail=id?`<a class="youtube-link" href="${e(youtube)}" rel="noopener" target="_blank" aria-label="${ui.ver} ${e(title)} ${ui.youtube} ${ui.pestana}">${ui.verYoutube} ${icon('out')}</a>`:
     (caption?`<span>${e(caption)}</span>`:'');
   return `<figure data-slide ${i?'hidden':''}>
   <button class="cinema" type="button" ${source} aria-label="${ui.play} ${e(title)}">
   <img ${i?'loading="lazy"':'fetchpriority="high"'} src="${e(pic)}" alt="" width="1280" height="720">
   <span class="watch">${play} ${ui.verVideo}</span>${duration?`<span class="duration">${e(duration)}</span>`:''}
   </button>${embed}<figcaption><strong>${e(title)}</strong>${detail}</figcaption></figure>`;
 }).join('');
 const controls=films.length>1?`<div class="film-switch"><button aria-label="${ui.anteriorVideo}" data-shift="-1">${icon('next')}</button><span>1 / ${films.length}</span><button aria-label="${ui.siguienteVideo}" data-shift="1">${icon('next')}</button></div>`:'';
 return `<div class="showcase" aria-label="${ui.destacados}" role="region"><div aria-live="polite">${slides}</div>${controls}</div>`;
}

function labels({clase}){
 return Object.fromEntries(Object.entries(clase).filter(([,v])=>typeof v==='string').map(([key,v])=>[key,e(v)]));
}

export function aulaPage(mode='off',data=content){
 const ui=labels(data);
 const {skills,steps}=data.aula;
 const {portada,interfaz}=data.guia;
 const titles=steps.map((step,i)=>i===1?data.clase.ficha:step.title);
 const {featured,examples,higgsfield,windsor}=data.aula;
// Reuse the home navigation and footer, resolving section links from this page.
 const home=renderPage(readFileSync(new URL('../index.html',import.meta.url),'utf8'),'index.html',data);
 function homeSection(pattern){
  const html=home.match(pattern)?.[0];
  if(!html)throw Error('Missing shared section in index.html');
  return html.replace('href="#guia-gratuita-ia" class="btn guide-shortcut"', 'href="#proyecto" class="btn guide-shortcut"')
  .replace(/href="(#[^"]+)"/g,(attr,hash)=>{
    if(hash==='#down'||hash==='#proyecto')return attr;
    if(hash==='#guia-gratuita-ia')return 'href="#principal" aria-current="page"';
    return hash==='#inicio'?'href="/"':'href="/'+hash+'"';
  });
 }
 const header=homeSection(/<header class="bar">[\s\S]*?<div class="menu-shade" aria-hidden="true"><\/div>/)
  .replace('class="burger"',`class="burger" data-close-label="${e(data.home.interfaz.cerrarMenu)}"`);
 const footer=homeSection(/<footer id="pie" class="wrap">[\s\S]*?<\/footer>/);
 const provider=(href,label)=>`<a href="${e(href)}" target="_blank" rel="noopener sponsored" class="provider">${label} ${icon('out')}</a>`;
 const higgs=label=>provider(higgsfield,label);
 const image=(src,alt='',cls='')=>`<img loading="lazy" src="${e(src)}" alt="${e(alt)}" class="${cls}">`;
 const photo=(name,alt)=>`<img loading="lazy" src="/muestras/aula/${name}.webp" alt="${alt}" class="">`;
 const hero=`<section class="wrap hero">
<div><span class="kicker">${e(portada.nombre)} <i></i> ${ui.pasos}</span>
<h1>${ui.titulo}<br> ${ui.titulo2}<br> <em>${ui.destacado}</em></h1>
<p>${ui.intro} ${higgs('Higgsfield')}. ${ui.descripcion}</p>
<div class="actions"><a class="btn" href="#proyecto">${ui.empezar} ${icon('down')}</a><a class="text-btn" href="#correo">${icon('email')} ${ui.recibir}</a></div></div>
${showcase(featured,data)}</section>`;
 const routes=[
  [ui.imagenes,ui.pasosImagenes,'/muestras/aula/portales.webp',1],
  [ui.video,ui.pasosVideo,'/muestras/aula/espada.webp',4],
  [e(titles[6]),ui.paso+' 7','/muestras/aula/publicar.webp',7]
 ];
 const projects=`<section class="wrap projects" id="proyecto">
<div class="heading"><h2>${ui.proyecto}</h2><p>${ui.inicio}</p></div>
<div class="three">${routes.map(([title,tag,pic,start])=>`<a class="route" href="#paso-${start}"><img src="${pic}" alt="">
<span class="num">${tag}</span><strong>${title}</strong><span class="route-arr">${icon('out')}</span></a>`).join('')}</div>
</section>`;

// The examples teach a choice rather than depending on the current featured film.
 const gallery=items=>`<div class="sheet" data-count="${items.length}">${items.map(([pic,label,note])=>`<figure>${photo(pic,label)}<figcaption><b>${label}</b>${note?`<small>${note}</small>`:''}</figcaption></figure>`).join('')}</div>`;
 const stills=gallery([['espada',ui.protagonistas,ui.duelo],['portales',ui.habilidades,ui.portales],['salto',ui.escenario,ui.puente]]);
 const sheet=gallery([['ficha-heracles','Berserker'],['ficha-gilgamesh','Gilgamesh']]);
 const still=`<figure class="image-example">${image(steps[2].image,steps[2].alt)}<figcaption><span>Anime</span><span>${ui.foto}</span><span>${ui.cgi}</span></figcaption></figure>`;
 const story=gallery([['lanzamiento',ui.ataque,ui.disparo],['apoyo',ui.respuesta,ui.apoyo],['cruce',ui.avance,ui.cruce]]);
 const camera=gallery([['muelle',ui.general],['angulo',ui.angulo],['esquiva',ui.primer],['detalle',ui.detalle]]);
 const settings=`<div class="settings"><div><h4>${ui.ajustes}</h4>${higgs(ui.abrir)}</div><dl>
${[[ui.modelo,'Kling 4.5 Preview'],[ui.modo,'Precision'],[ui.resolucion,'480p Draft'],[ui.formato,ui.horizontal],[ui.duracion,ui.segundos],[ui.entrada,ui.texto]].map(([label,v])=>`<div><dt>${label}</dt><dd>${v}</dd></div>`).join('')}
</dl></div>`;
 const formats=gallery([['rayo-horizontal',ui.formatoVideo],['portada-ichigo',ui.formatoPortada]]);
 const visuals=[stills,sheet,still,story,camera,settings,formats];
 function promptWithLinks(text) {
   return e(text).replace(/\$([a-z0-9-]+)|\bWindsor\.ai\b/g,(label,id)=>{
     if(!id)return `<a href="${e(windsor)}" target="_blank" rel="noopener sponsored" class="provider">${label}</a>`;
     if(!skills.some(skill=>skill.id===id))throw Error('Skill desconocida '+label);
     return `<a href="#pack" class="skill-link">${label}</a>`;
   });
 }
 function optionContent(step,index,option) {
  if(index===1&&option)return '';
  if(index===2&&option)return image(step.image,step.alt,'portrait-example');
  return `<div class="visual">${visuals[index]}</div>`;
 }
 function lesson(s,i){
  const variants=[s,...(s.options||[])];
  const intro=e(s.intro).replace('Windsor.ai',()=>provider(windsor,'Windsor.ai'));
  const action=i===6?provider(windsor,ui.analizar):higgs(i<3?ui.crearImagen:ui.crearVideo);
  const options=s.options?`<div class="lesson-options" role="group" aria-label="${i===1?ui.referencias:ui.uso}">
 ${variants.map((v,j)=>`<button type="button" aria-pressed="${j===0}">${e(v.label)}</button>`).join('')}</div>`:'';
  const views=variants.map((v,j)=>`<div class="option-view" ${j?'hidden':''}>${optionContent(v,i,j)}</div>`).join('');
  const prompts=variants.map((v,j)=>`<p class="prompt-text" ${j?'hidden':''}>${promptWithLinks(v.prompt)}</p>`).join('');
  const next=i<6?`<a class="text-btn" href="#paso-${i+2}">${n(i+2)} · ${e(titles[i+1])} ${icon('next')}</a>`:`<a class="text-btn" href="#ejemplos">${ui.misVideos} ${icon('down')}</a>`;
  const result=s.excerpt?`<details class="excerpt"><summary>${ui.original}</summary><blockquote lang="en">${e(s.excerpt)}</blockquote></details>`:'';
  return `<article id="paso-${i+1}" class="lesson" tabindex="-1">
 <div class="lesson-top"><span class="kicker">${i<3?ui.imagenes:i<6?ui.video:ui.redes} · ${ui.paso} ${n(i+1)} / 07</span><a href="#correo">${icon('email')} ${ui.recibir}</a></div>
 <h3>${e(s.title)}</h3>${intro?`<p class="lead">${intro}</p>`:''}
 ${options}${views}
 <div class="exercise"><div class="prompt-heading"><h4>${ui.prompt}</h4>
 <button type="button" class="copy" aria-live="polite">${icon('copy')} <span>${ui.copiar}</span></button></div>
 ${prompts}
 <div class="lesson-actions"><a href="#pack">${ui.verPack} ${skills.length} skills ${icon('down')}</a>${action}</div></div>
 ${result}
 <div class="progress">${i?`<a href="#paso-${i}">${ui.anterior}</a>`:''}${next}</div></article>`;
 }
 const workshop=`<section class="wrap workshop" id="pasos"><aside>
<h2>${ui.metodo}</h2><nav aria-label="${ui.navegacion}">${titles.map((title,i)=>`<a href="#paso-${i+1}"><span>${n(i+1)}</span>${e(title)}</a>`).join('')}</nav>
<a class="aside-pack" href="#pack">${ui.verSkills} ${icon('down')}</a></aside>
<div class="lessons">${steps.map(lesson).join('')}</div></section>`;

 const external=(href,label)=>`<a href="${e(href)}" rel="noopener" target="_blank">${label} ${icon('out')}</a>`;
 const reelSection=`<section class="wrap examples" id="ejemplos"><div class="heading"><h2>${ui.accion}</h2>${external('https://www.instagram.com/triplexsolutio/',ui.instagram)}</div>
<div class="three">${examples.map(({title,metric,poster,video,duration,text,instagram})=>`<article>
<button class="poster" data-film="${e(video)}" data-title="${e(title)}" aria-label="${ui.ver} ${e(title)}">${image(poster)}${play}<span class="duration">${duration}</span></button>
<h3>${e(title)}</h3><strong>${e(metric)}</strong><p>${e(text)}</p>
<div>${external(instagram,ui.verInstagram)}</div></article>`).join('')}</div>
<p class="fine">${ui.fuente}</p></section>`;
 const email=`<section class="wrap mail" id="correo"><div id="guia-gratuita-ia">
<div><span class="kicker">${ui.pdf}</span><h2>${ui.correo}</h2><p>${ui.enviar}</p></div>
<form id="guia-form" method="post" action="/api/guia-gratuita-ia">
<label for="guia-correo">${e(portada.etiqueta)}</label><div class="guide-fields">
<input id="guia-correo" type="email" name="email" required maxlength="254" autocomplete="email" placeholder="${e(portada.email)}" aria-describedby="guia-info">
<button class="btn" type="submit" aria-live="polite" aria-atomic="true"><span class="guide-label">${icon('email')}<span>${e(portada.boton)}</span></span><span class="guide-detail"></span></button>
</div><div id="guia-check"></div><small id="guia-info">${e(portada.aviso)} <a href="/privacidad.html#guia">${e(data.comunes.pie.privacidad)}</a></small>
</form></div></section>`;

 const viewer=`<dialog id="player" aria-labelledby="film-name"><div class="player-top"><strong id="film-name"></strong><button class="close" aria-label="${ui.cerrarVideo}">${icon('close')}</button></div><video controls playsinline preload="none"></video></dialog>`;
 const price=data.comunes.lang==='en'?'€29.99':'29,99 €';
 const order=mode==='off'?'disabled':`data-mode="${e(mode)}" aria-haspopup="dialog"`;
 const pack=`<section id="pack" class="wrap catalog" tabindex="-1" aria-labelledby="pack-title">
<div class="pack-intro"><span class="kicker">TriplexSolutio · Creator Pack</span>
<h2 id="pack-title" aria-label="${ui.las} ${skills.length} skills ${ui.enZip}">${ui.las} ${skills.length} <button type="button" class="skill-question" aria-label="${ui.pregunta}" aria-haspopup="dialog" aria-controls="skill-help">skills<span aria-hidden="true">?</span></button> ${ui.enZip}</h2>
<p>${ui.pack}</p></div>
<div class="offer"><div class="buy-row"><button id="order" class="btn" type="button" ${order}>${ui.comprar} · ${price}</button><span>${ui.pago} · ${ui.suscripcion}</span></div>
<small id="order-info">${ui[mode]}</small></div>
<div class="includes"><span>${icon('download')} ${ui.descarga}</span><span>${icon('book')} ${ui.instalacion}</span><button type="button" aria-haspopup="dialog" aria-controls="skill-help">${icon('check')} ${ui.reutilizables}</button></div>
<div class="skill-groups">${[...new Set(skills.map(k=>k.group))].map(group=>`<section>
<h3>${e(group)}</h3>${skills.filter(k=>k.group===group).map(k=>`<article><h4>${e(k.name)}</h4><p>${e(k.detail)}</p></article>`).join('')}</section>`).join('')}</div>
<div class="pack-note"><p>${ui.nota}</p>
<a class="text-btn" href="#pasos" id="resume">${ui.volver} ${icon('next')}</a></div></section>
<aside class="pack-dock" hidden aria-label="Creator Pack">
<button id="dock-order" class="btn" type="button" aria-haspopup="dialog">${ui.comprarSkills} ${skills.length} skills</button>
<div><strong>${price}</strong><span>${ui.pago}</span><a href="#pack">${ui.detalles} ${icon('next')}</a></div>
</aside>
<dialog id="skill-help" aria-labelledby="skill-help-title" aria-describedby="skill-definition">
<button class="close" type="button" aria-label="${ui.cerrarAyuda}" autofocus>${icon('close')}</button>
<h2 id="skill-help-title">${ui.pregunta}</h2>
<p id="skill-definition">${ui.definicion} <strong>${ui.reutilizable}</strong> ${ui.archivo} <code>SKILL.md</code>. ${ui.usoSkill}</p>
<div class="exercise">
<div class="skill-sample"><strong>${ui.ejemplo}</strong><button class="copy" type="button">${icon('copy')} <span aria-live="polite">${ui.copiar}</span></button></div>
<p class="prompt-text"><strong>$anime-style</strong> ${ui.samurai}</p>
</div>
<h3>Codex</h3>
<p>${ui.descomprimir} <code>.agents/skills/</code> ${ui.sesion} <strong>$</strong> ${ui.elegir}</p>
<h3>${ui.escritorio}</h3>
<p>${ui.subir} <strong>${ui.habilidadesChat}</strong> ${ui.elige} <strong>${ui.ordenador}</strong>. ${ui.instala} <strong>@</strong> ${ui.chat}</p>
</dialog>
<dialog id="checkout" aria-labelledby="checkout-title">
<button class="close" type="button" aria-label="${e(data.comunes.etiquetas.cerrar)}">${icon('close')}</button>
<span class="kicker">Creator Pack</span><h2 id="checkout-title">${skills.length} ${ui.zip}</h2>
<p>${ui.licencia}</p>
<form id="purchase">
<label><input type="checkbox" required name="accept"><span>${ui.acepto} <a href="/aviso-legal.html#compra" target="_blank" rel="noopener">${ui.condiciones}</a> ${ui.leido} <a href="/privacidad.html#pedidos" target="_blank" rel="noopener">${ui.privacidad}</a>.</span></label>
<label><input type="checkbox" required name="immediate"><span>${ui.inmediata}</span></label>
<p id="checkout-note"></p><button class="btn" type="submit">${ui.pagar} ${price} ${ui.stripe}</button>
<small>${ui.unico}</small><p role="alert" hidden></p>
</form></dialog>
<dialog id="delivery" aria-labelledby="delivery-title"><button class="close" aria-label="${e(data.comunes.etiquetas.cerrar)}">${icon('close')}</button><span class="kicker">Creator Pack</span><h2 id="delivery-title">${ui.comprobando}</h2><p role="status">${ui.espera}</p><a class="btn" id="zip" hidden>${ui.descargar} ${icon('download')}</a><a class="guide-eml" id="receipt" hidden download>${ui.prueba}</a><button type="button" class="text-btn" hidden id="retry">${ui.reintento}</button></dialog>`;

 return `<!doctype html>
<html lang="${data.comunes.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${ui.seo}</title>
<meta name="description" content="${ui.meta}">
<meta name="referrer" content="strict-origin">
<link rel="canonical" href="https://triplexsolutio.dev/${guideSlug}">
<link rel="icon" href="/art/logo.webp"><link rel="stylesheet" href="/aula.css?v=2">
<meta name="ui-clase" content="${e(JSON.stringify({...data.clase.interfaz,copiar:data.clase.copiar,comprobando:data.clase.comprobando,espera:data.clase.espera}))}">
<meta name="ui-guia" content="${e(JSON.stringify(interfaz))}"><script defer src="guia.js?v=104"></script>
<script defer src="aula.js?v=2"></script></head><body>${icons}<a class="skip" href="#principal">${ui.saltar}</a>${header}
<main id="principal">${hero+projects+workshop+reelSection+pack+email}</main>${footer}${viewer}</body></html>`;
}

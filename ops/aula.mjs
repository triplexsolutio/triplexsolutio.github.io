import {readFileSync} from 'node:fs';
import {content,renderPage} from './contenido.mjs';
import {escapeHtml as e} from './escape.mjs';

const {skills,steps}=content.aula;
const {portada,interfaz}=content.guia;
const titles=steps.map((step,i)=>i===1?'Referencias y ficha':step.title);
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

const {featured,examples,higgsfield,windsor}=content.aula;
export const guideSlug='guia-gratuita-de-ia';
// Reuse the home navigation and footer, resolving section links from this page.
const home=renderPage(readFileSync(new URL('../index.html',import.meta.url),'utf8'),'index.html');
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
 .replace('class="burger"',`class="burger" data-close-label="${e(content.home.interfaz.cerrarMenu)}"`);
const footer=homeSection(/<footer id="pie" class="wrap">[\s\S]*?<\/footer>/);
const play=`<span class="play">${icon('play')}</span>`;
const provider=(href,label)=>`<a href="${e(href)}" target="_blank" rel="noopener sponsored" class="provider">${e(label)} ${icon('out')}</a>`;
const higgs=label=>provider(higgsfield,label);
const image=(src,alt='',cls='')=>`<img loading="lazy" src="${e(src)}" alt="${e(alt)}" class="${cls}">`;
const photo=(name,alt)=>image('/muestras/aula/'+name+'.webp',alt);
export function youtubeId(src){
  const u=new URL(src);
  const id=u.hostname==='youtu.be'?u.pathname.slice(1):['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)
    ?(u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)$/)?.[1]):'';
  if(u.protocol!=='https:'||!id||!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error('Enlace de YouTube inválido');
  return id;
}
export function showcase(films) {
 const slides=films.map((film,i)=>{
   const {title,caption,youtube,video,duration,poster}=film;
   const id=youtube?youtubeId(youtube):'';
   if(!id&&(!video||!poster))throw Error('Falta el vídeo de portada');
   const pic=poster||'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';
   const source=id?'data-youtube':`data-film="${e(video)}" data-title="${e(title)}"`;
   const embed=id?`<template><iframe class="cinema" title="${e(title)} en YouTube"
     src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&amp;playsinline=1&amp;rel=0"
     allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share"
     referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></template>`:'';
   const detail=id?`<a class="youtube-link" href="${e(youtube)}" rel="noopener" target="_blank" aria-label="Ver ${e(title)} en YouTube en otra pestaña">Ver en YouTube ${icon('out')}</a>`:
     (caption?`<span>${e(caption)}</span>`:'');
   return `<figure data-slide ${i?'hidden':''}>
   <button class="cinema" type="button" ${source} aria-label="Reproducir ${e(title)}">
   <img ${i?'loading="lazy"':'fetchpriority="high"'} src="${e(pic)}" alt="" width="1280" height="720">
   <span class="watch">${play} Ver vídeo</span>${duration?`<span class="duration">${e(duration)}</span>`:''}
   </button>${embed}<figcaption><strong>${e(title)}</strong>${detail}</figcaption></figure>`;
 }).join('');
 const controls=films.length>1?`<div class="film-switch"><button aria-label="Vídeo anterior" data-shift="-1">${icon('next')}</button><span>1 / ${films.length}</span><button aria-label="Vídeo siguiente" data-shift="1">${icon('next')}</button></div>`:'';
 return `<div class="showcase" aria-label="Vídeos destacados" role="region"><div aria-live="polite">${slides}</div>${controls}</div>`;
}
const hero=`<section class="wrap hero">
<div><span class="kicker">Guía gratuita de IA <i></i> 7 pasos</span>
<h1>Cómo creo<br> imágenes y<br> <em>vídeos con IA</em></h1>
<p>Genero todo mi contenido en ${higgs('Higgsfield')}. Te enseño cómo uso las skills del pack para crear imágenes, escribir el guion y dirigir cada plano.</p>
<div class="actions"><a class="btn" href="#proyecto">Empezar la guía ${icon('down')}</a><a class="text-btn" href="#correo">${icon('email')} Recibir el PDF</a></div></div>
${showcase(featured)}</section>`;
const routes=[
 ['Imágenes','Pasos 1 a 3','/muestras/aula/portales.webp',1],
 ['Vídeo','Pasos 4 a 6','/muestras/aula/espada.webp',4],
 [e(titles[6]),'Paso 7','/muestras/aula/publicar.webp',7]
];
const projects=`<section class="wrap projects" id="proyecto">
<div class="heading"><h2>¿Qué quieres crear?</h2><p>Elige por dónde empezar.</p></div>
<div class="three">${routes.map(([title,tag,pic,start])=>`<a class="route" href="#paso-${start}"><img src="${pic}" alt="">
<span class="num">${tag}</span><strong>${title}</strong><span class="route-arr">${icon('out')}</span></a>`).join('')}</div>
</section>`;

// The examples teach a choice rather than depending on the current featured film.
const gallery=items=>`<div class="sheet" data-count="${items.length}">${items.map(([pic,label,note])=>`<figure>${photo(pic,label)}<figcaption><b>${label}</b>${note?`<small>${note}</small>`:''}</figcaption></figure>`).join('')}</div>`;
const stills=gallery([['espada','Protagonistas','Ichigo y Saitama'],['portales','Habilidades','Los portales de Gilgamesh'],['salto','Escenario','El puente sobre el desfiladero']]);
const sheet=gallery([['ficha-heracles','Berserker'],['ficha-gilgamesh','Gilgamesh']]);
const still=`<figure class="image-example">${image(steps[2].image,steps[2].alt)}<figcaption><span>Anime</span><span>Fotorrealista</span><span>CGI 3D</span></figcaption></figure>`;
const story=gallery([['lanzamiento','Ataque','Gilgamesh dispara desde arriba.'],['apoyo','Respuesta','Berserker se apoya en una espada.'],['cruce','Avance','Una lanza le sirve de puente.']]);
const camera=gallery([['muelle','Plano general'],['angulo','Contrapicado'],['esquiva','Primer plano'],['detalle','Plano detalle']]);
const settings=`<div class="settings"><div><h4>Ajustes del vídeo</h4>${higgs('Abrir Higgsfield')}</div><dl>
${[['Modelo','Kling 4.5 Preview'],['Modo','Precision'],['Resolución','480p Draft'],['Formato','16:9 horizontal'],['Duración','32 segundos'],['Entrada','Solo texto']].map(([label,v])=>`<div><dt>${label}</dt><dd>${v}</dd></div>`).join('')}
</dl></div>`;
const formats=gallery([['rayo-horizontal','Vídeo · 16:9'],['portada-ichigo','Portada · 9:16']]);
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
 const action=i===6?provider(windsor,'Analizar en Windsor.ai'):higgs(i<3?'Crear imágenes en Higgsfield':'Crear vídeo en Higgsfield');
 const options=s.options?`<div class="lesson-options" role="group" aria-label="${i===1?'Referencias para la ficha':'Uso de la imagen'}">
 ${variants.map((v,j)=>`<button type="button" aria-pressed="${j===0}">${e(v.label)}</button>`).join('')}</div>`:'';
 const views=variants.map((v,j)=>`<div class="option-view" ${j?'hidden':''}>${optionContent(v,i,j)}</div>`).join('');
 const prompts=variants.map((v,j)=>`<p class="prompt-text" ${j?'hidden':''}>${promptWithLinks(v.prompt)}</p>`).join('');
 const next=i<6?`<a class="text-btn" href="#paso-${i+2}">${n(i+2)} · ${titles[i+1]} ${icon('next')}</a>`:`<a class="text-btn" href="#ejemplos">Ver mis vídeos ${icon('down')}</a>`;
 const result=s.excerpt?`<details class="excerpt"><summary>Prompt original de Kling · 2,5 a 5,5 s</summary><blockquote lang="en">${e(s.excerpt)}</blockquote></details>`:'';
 return `<article id="paso-${i+1}" class="lesson" tabindex="-1">
 <div class="lesson-top"><span class="kicker">${i<3?'Imágenes':i<6?'Vídeo':'Redes'} · Paso ${n(i+1)} / 07</span><a href="#correo">${icon('email')} Recibir el PDF</a></div>
 <h3>${e(s.title)}</h3>${intro?`<p class="lead">${intro}</p>`:''}
 ${options}${views}
 <div class="exercise"><div class="prompt-heading"><h4>Prompt de ejemplo</h4>
 <button type="button" class="copy" aria-live="polite">${icon('copy')} <span>Copiar</span></button></div>
 ${prompts}
 <div class="lesson-actions"><a href="#pack">Ver el pack de ${skills.length} skills ${icon('down')}</a>${action}</div></div>
 ${result}
 <div class="progress">${i?`<a href="#paso-${i}">Anterior</a>`:''}${next}</div></article>`;
}
const workshop=`<section class="wrap workshop" id="pasos"><aside>
<h2>El método</h2><nav aria-label="Pasos de la guía">${titles.map((title,i)=>`<a href="#paso-${i+1}"><span>${n(i+1)}</span>${title}</a>`).join('')}</nav>
<a class="aside-pack" href="#pack">Ver el pack de skills ${icon('down')}</a></aside>
<div class="lessons">${steps.map(lesson).join('')}</div></section>`;

const external=(href,label)=>`<a href="${e(href)}" rel="noopener" target="_blank">${label} ${icon('out')}</a>`;
const reelSection=`<section class="wrap examples" id="ejemplos"><div class="heading"><h2>Mis vídeos de acción</h2>${external('https://www.instagram.com/triplexsolutio/','Mi Instagram')}</div>
<div class="three">${examples.map(({title,metric,poster,video,duration,text,instagram})=>`<article>
<button class="poster" data-film="${e(video)}" data-title="${e(title)}" aria-label="Ver ${e(title)}">${image(poster)}${play}<span class="duration">${duration}</span></button>
<h3>${e(title)}</h3><strong>${e(metric)}</strong><p>${e(text)}</p>
<div>${external(instagram,'Ver en Instagram')}</div></article>`).join('')}</div>
<p class="fine">Visualizaciones de cada reel en Facebook e Instagram, según Meta Business Suite el 27 de diciembre de 2026.</p></section>`;
const email=`<section class="wrap mail" id="correo"><div id="guia-gratuita-ia">
<div><span class="kicker">PDF gratuito</span><h2>Recibe la guía por email</h2><p>Te mando el PDF gratuito con los siete pasos y los prompts para que puedas usarlos en tu próximo proyecto.</p></div>
<form id="guia-form" method="post" action="/api/guia-gratuita-ia">
<label for="guia-correo">${e(portada.etiqueta)}</label><div class="guide-fields">
<input id="guia-correo" type="email" name="email" required maxlength="254" autocomplete="email" placeholder="${e(portada.email)}" aria-describedby="guia-info">
<button class="btn" type="submit" aria-live="polite" aria-atomic="true"><span class="guide-label">${icon('email')}<span>${e(portada.boton)}</span></span><span class="guide-detail"></span></button>
</div><div id="guia-check"></div><small id="guia-info">${e(portada.aviso)} <a href="/privacidad.html#guia">Privacidad</a></small>
</form></div></section>`;

const viewer=`<dialog id="player" aria-labelledby="film-name"><div class="player-top"><strong id="film-name"></strong><button class="close" aria-label="Cerrar vídeo">${icon('close')}</button></div><video controls playsinline preload="none"></video></dialog>`;
const price='29,99 €';
const pack=`<section id="pack" class="wrap catalog" tabindex="-1" aria-labelledby="pack-title">
<div class="pack-intro"><span class="kicker">TriplexSolutio · Creator Pack</span>
<h2 id="pack-title" aria-label="Las ${skills.length} skills de la guía en un ZIP">Las ${skills.length} <button type="button" class="skill-question" aria-label="¿Qué es una skill?" aria-haspopup="dialog" aria-controls="skill-help">skills<span aria-hidden="true">?</span></button> de la guía en un ZIP</h2>
<p>Son los prompts que uso para crear imágenes, dirigir combates y montar vídeos. Los instalas una vez y los reutilizas en cada proyecto sin volver a escribirlos.</p></div>
<div class="offer"><div class="buy-row"><button id="order" class="btn" type="button" disabled>Comprar el pack · ${price}</button><span>Pago único · Sin suscripción</span></div>
<small id="order-info">Vista previa. Venta pendiente de activación.</small></div>
<div class="includes"><span>${icon('download')} Descarga inmediata y por email</span><span>${icon('book')} Guía de instalación en español</span><button type="button" aria-haspopup="dialog" aria-controls="skill-help">${icon('check')} Prompts reutilizables</button></div>
<div class="skill-groups">${[...new Set(skills.map(k=>k.group))].map(group=>`<section>
<h3>${e(group)}</h3>${skills.filter(k=>k.group===group).map(k=>`<article><h4>${e(k.name)}</h4><p>${e(k.detail)}</p></article>`).join('')}</section>`).join('')}</div>
<div class="pack-note"><p>Las skills están en inglés. Puedes pedirles las tareas en español. Necesitas un asistente compatible, como Codex. Los programas y los créditos de generación se pagan aparte.</p>
<a class="text-btn" href="#pasos" id="resume">Volver a la guía ${icon('next')}</a></div></section>
<aside class="pack-dock" hidden aria-label="Creator Pack">
<button id="dock-order" class="btn" type="button" aria-haspopup="dialog">Comprar las ${skills.length} skills</button>
<div><strong>${price}</strong><span>Pago único</span><a href="#pack">Ver detalles ${icon('next')}</a></div>
</aside>
<dialog id="skill-help" aria-labelledby="skill-help-title" aria-describedby="skill-definition">
<button class="close" type="button" aria-label="Cerrar explicación" autofocus>${icon('close')}</button>
<h2 id="skill-help-title">¿Qué es una skill?</h2>
<p id="skill-definition">Una skill guarda un <strong>prompt reutilizable</strong> en un archivo llamado <code>SKILL.md</code>. La instalas una vez y después solo le dices qué quieres hacer.</p>
<div class="exercise">
<div class="skill-sample"><strong>Ejemplo en Codex</strong><button class="copy" type="button">${icon('copy')} <span aria-live="polite">Copiar</span></button></div>
<p class="prompt-text"><strong>$anime-style</strong> Crea una portada vertical con un samurái bajo la lluvia.</p>
</div>
<h3>Codex</h3>
<p>Descomprime el ZIP y copia la carpeta de cada skill que quieras usar en <code>.agents/skills/</code> dentro de tu proyecto. Abre una sesión nueva y escribe <strong>$</strong> para elegirla.</p>
<h3>ChatGPT Work en escritorio</h3>
<p>Si tu cuenta permite subir skills, abre <strong>Habilidades</strong> y elige <strong>Añadir → Subir desde tu ordenador</strong>. Instala la skill que te interesa y escribe <strong>@</strong> en el chat para usarla.</p>
</dialog>
<dialog id="checkout" aria-labelledby="checkout-title">
<button class="close" type="button" aria-label="Cerrar">${icon('close')}</button>
<span class="kicker">Creator Pack</span><h2 id="checkout-title">${skills.length} skills en un ZIP</h2>
<p>Licencia individual para tus proyectos y trabajos para clientes. Recibirás el enlace por email y podrás descargar el ZIP aquí durante 72 horas.</p>
<form id="purchase">
<label><input type="checkbox" required name="accept"><span>Acepto las <a href="/aviso-legal.html#compra" target="_blank" rel="noopener">condiciones de compra</a> y he leído la <a href="/privacidad.html#pedidos" target="_blank" rel="noopener">política de privacidad</a>.</span></label>
<label><input type="checkbox" required name="immediate"><span>Quiero recibir el contenido digital de inmediato y entiendo que perderé el derecho de desistimiento cuando comience la entrega.</span></label>
<p id="checkout-note"></p><button class="btn" type="submit">Pagar ${price} con Stripe</button>
<small>Un solo pago. Sin suscripción.</small><p role="alert" hidden></p>
</form></dialog>
<dialog id="delivery" aria-labelledby="delivery-title"><button class="close" aria-label="Cerrar">${icon('close')}</button><span class="kicker">Creator Pack</span><h2 id="delivery-title">Comprobando el pago</h2><p role="status">Espera un momento mientras confirmamos tu pedido.</p><a class="btn" id="zip" hidden>Descargar ZIP ${icon('download')}</a><a class="guide-eml" id="receipt" hidden download>Descargar el correo de prueba con el ZIP</a><button type="button" class="text-btn" hidden id="retry">Volver a comprobar</button></dialog>`;


export function aulaPage(mode='off'){
 const storefront=mode==='off'?pack:pack.replace('id="order" class="btn" type="button" disabled',
   'id="order" class="btn" type="button" data-mode="'+mode+'" aria-haspopup="dialog"')
   .replace('Vista previa. Venta pendiente de activación.',mode==='local'?'Simular compra en localhost · Sin cargos ni envíos reales.':mode==='test'?'Entorno de prueba de Stripe · Sin cargos reales.':'Pago seguro con Stripe');
 return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Guía gratuita de IA para crear imágenes y vídeos | TriplexSolutio</title>
<meta name="description" content="Aprende a crear imágenes y vídeos con IA en siete pasos. Referencias, fichas, cámara, prompts y ajustes de Kling en Higgsfield.">
<meta name="referrer" content="strict-origin">
<link rel="canonical" href="https://triplexsolutio.dev/${guideSlug}">
<link rel="icon" href="/art/logo.webp"><link rel="stylesheet" href="/aula.css">
<meta name="ui-guia" content="${e(JSON.stringify(interfaz))}"><script defer src="guia.js"></script>
<script defer src="aula.js"></script></head><body>${icons}<a class="skip" href="#principal">Saltar al contenido</a>${header}
<main id="principal">${hero+projects+workshop+reelSection+storefront+email}</main>${footer}${viewer}</body></html>`;
}

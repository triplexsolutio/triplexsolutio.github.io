'use strict';
const uiHome = {
  comunes: JSON.parse(document.querySelector('meta[name="ui-comunes"]').content),
  home: JSON.parse(document.querySelector('meta[name="ui-home"]').content)
};
const one=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const menu=one('#menu'), trigger=one('.burger');
const smallScreen=matchMedia('(max-width:870px)');
function nav(open){
 if(menu.classList.contains('open')===open)return;
 menu.classList.toggle('open',open);
 trigger.setAttribute('aria-expanded',String(open));
 trigger.setAttribute('aria-label',open?uiHome.home.cerrarMenu:uiHome.home.menu);
 for(const section of all('main,footer'))section.inert=open;
}
trigger.onclick=e=>{
 nav(!menu.classList.contains('open'));
 if(!e.detail&&menu.classList.contains('open'))menu.querySelector('a').focus({preventScroll:true});
};
smallScreen.addEventListener('change',()=>nav(false));
window.addEventListener('pageshow',()=>nav(false));
document.addEventListener('click',e=>{
 if(trigger.contains(e.target)||!menu.classList.contains('open'))return;
 if(e.target.closest('.menu-shade')){
  nav(false);trigger.focus({preventScroll:true});
 }else if(e.target.closest('a'))nav(false);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('open')){nav(false);trigger.focus()}});
document.addEventListener('focusin',e=>{if(!e.target.closest('.mast'))nav(false)});
const mark=new IntersectionObserver(entries=>{
 for(const item of entries) if(item.isIntersecting){
  for(const a of menu.querySelectorAll('a')){a.removeAttribute('aria-current'); if(a.hash==='#'+item.target.id)a.setAttribute('aria-current','location')}
 }
},{rootMargin:'-18% 0px -65% 0px'});
all('.hero,main>section[id]').forEach(s=>mark.observe(s));
const videos=all('.comparison video'), play=one('.playboth');
function pause(){videos.forEach(v=>v.pause());play.querySelector('span').textContent=videos[0].currentTime?uiHome.home.continuarComparacion:uiHome.home.reproducirComparacion}
function rewind(){videos.forEach(v=>{if(v.readyState)v.currentTime=0});pause();play.querySelector('span').textContent=uiHome.home.reproducirComparacion}
play.onclick=async()=>{
 if(!videos[0].paused)return pause();
 one('.status').textContent='';
 try {
  videos[1].currentTime=videos[0].currentTime;
  await Promise.all(videos.map(v=>v.play()));
  play.querySelector('span').textContent=uiHome.home.pausarComparacion;
 } catch {pause();one('.status').textContent=uiHome.home.errorVideo}
};
videos[0].ontimeupdate=()=>{if(!videos[0].paused&&Math.abs(videos[0].currentTime-videos[1].currentTime)>.18)videos[1].currentTime=videos[0].currentTime};
videos[0].onended=rewind;
new IntersectionObserver(es=>{if(!es[0].isIntersecting)pause()}).observe(one('.comparison'));
const clips=all('.film>video');
const playerObserver=new IntersectionObserver(entries=>{
 for(const entry of entries) if(!entry.isIntersecting)entry.target.pause();
});
clips.forEach(clip=>{
 playerObserver.observe(clip);
 const start=document.createElement('button');
 start.className='startfilm';
 start.setAttribute('aria-label',uiHome.home.reproducir + " "+clip.getAttribute('aria-label'));
 start.innerHTML='<span><svg aria-hidden="true"><use href="#reproducir"/></svg></span>';
 start.querySelector('span').append(uiHome.home.reproducir);
 clip.controls=false;
 clip.after(start);
 start.onclick=async()=>{
  start.hidden=true;
  clip.controls=true;
  try{await clip.play();clip.focus({preventScroll:true})}
  catch(e){if(e.name!=='AbortError'){
   start.hidden=false;clip.controls=false;
   start.querySelector('span').textContent=uiHome.home.reintentarReproduccion;
  }}
 };
});
function stopFilms(){
 pause();
 clips.forEach(clip=>clip.pause());
}
function showFilm(key){
 stopFilms();
 all('.film').forEach(el=>el.hidden=el.id!=='film-'+key);
 all('[data-film]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.film===key));
 all('[data-synopsis]').forEach(el=>el.hidden=el.dataset.synopsis!==key);
 const lesson=key==='jardinero';
 one('#film-service').dataset.service=lesson?'4':'3';
 one('#film-service').textContent=fields.tipo.querySelector(lesson?'[value="4"]':'[value="3"]').textContent;
 one('#explicacion').hidden=!lesson;
}
all('[data-film]').forEach(el=>el.onclick=()=>{
 showFilm(el.dataset.film);
 if(matchMedia('(max-width:870px)').matches)one('#caso-video').scrollIntoView({block:'start'});
});
function showCase(key){
 stopFilms();
 all('.choose button').forEach(el=>el.setAttribute('aria-pressed',el.dataset.case===key));
 all('.case').forEach(el=>el.hidden=el.id!=='caso-'+key);
}
all('[data-case]').forEach(el=>el.onclick=()=>{
 if(el.dataset.preview)showFilm(el.dataset.preview);
 showCase(el.dataset.case);
});
const initialCase=new URLSearchParams(location.search).get('trabajo');
if(all('.choose button').some(button=>button.dataset.case===initialCase))showCase(initialCase);
const brief=one('#brief'),fields=brief.elements;
function pick(n){
 all('.indexlist button').forEach(el=>el.setAttribute('aria-pressed',el.dataset.service===n));
 all('.offer').forEach(el=>el.hidden=el.id!=='oferta-'+n);
}
all('[data-service]').forEach(el=>el.onclick=()=>{
 pick(el.dataset.service);
 if(el.tagName==='BUTTON'&&matchMedia('(max-width:870px)').matches)one('.offers').scrollIntoView({block:'nearest'});
});
all('[data-choose]').forEach(el=>el.onclick=()=>{fields.tipo.value=el.dataset.choose;one('.fallback').hidden=true});
brief.oninput=()=>{one('.fallback').hidden=true;fields.objetivo.setCustomValidity('')};
brief.onsubmit=e=>{
 e.preventDefault();
 const subject=fields.tipo.selectedOptions[0].textContent;
 if(!fields.objetivo.value.trim()){fields.objetivo.setCustomValidity(uiHome.home.objetivoVacio);fields.objetivo.reportValidity();return}
 const body=[uiHome.home.saludo,subject,fields.marca.value.trim(),fields.objetivo.value.trim()].filter(Boolean).join('\n\n');
 fields.borrador.value=body;
 one('.fallback').hidden=false;
 location.href='mailto:'+uiHome.comunes.correo+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
};

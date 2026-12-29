'use strict';
const uiHome = {
  comunes: JSON.parse(document.querySelector('meta[name="ui-comunes"]').content),
  home: JSON.parse(document.querySelector('meta[name="ui-home"]').content)
};
const one=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const menu=one('#menu'), trigger=one('.burger');
const smallScreen=matchMedia('(max-width:970px)');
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
  for(const a of menu.querySelectorAll(':scope > a')){a.removeAttribute('aria-current'); if(a.hash==='#'+item.target.id)a.setAttribute('aria-current','location')}
 }
},{rootMargin:'-18% 0px -65% 0px'});
all('.hero,main>section[id]').forEach(s=>mark.observe(s));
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
 clips.forEach(clip=>clip.pause());
}
function showFilm(key){
 stopFilms();
 all('.film').forEach(el=>el.hidden=el.id!=='film-'+key);
 all('[data-film]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.film===key));
 all('[data-synopsis]').forEach(el=>el.hidden=el.dataset.synopsis!==key);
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
// Direct links to a report must still open its tab when Redes is the default.
function showLinkedCase(){
 const target=document.getElementById(location.hash.slice(1));
 const panel=target?.closest('.case');
 if(!panel)return false;
 showCase(panel.id.slice('caso-'.length));
 if(target.closest('.film'))showFilm(target.closest('.film').id.slice('film-'.length));
 target.scrollIntoView({block:'start'});
 return true;
}
window.addEventListener('hashchange',showLinkedCase);
const initialCase=new URLSearchParams(location.search).get('trabajo');
if(!showLinkedCase()&&all('.choose button').some(button=>button.dataset.case===initialCase))showCase(initialCase);
const brief=one('#brief'),fields=brief.elements;
function pick(n){
 all('.indexlist button').forEach(el=>el.setAttribute('aria-pressed',el.dataset.service===n));
 all('.offer').forEach(el=>el.hidden=el.id!=='oferta-'+n);
}
all('[data-service]').forEach(el=>el.onclick=()=>{
 pick(el.dataset.service);
 if(el.tagName==='BUTTON'&&matchMedia('(max-width:870px)').matches)one('.offers').scrollIntoView({block:'nearest'});
});
const defaultExample=fields.objetivo.placeholder,defaultReference=fields.marca.placeholder;
function updateBrief(){
 const {example,reference}=fields.tipo.selectedOptions[0].dataset;
 fields.objetivo.placeholder=example||defaultExample;
 fields.marca.placeholder=reference||defaultReference;
 fields.objetivo.setCustomValidity('');
 one('.fallback').hidden=true;
}
all('[data-choose]').forEach(el=>el.onclick=()=>{
 fields.tipo.value=el.dataset.choose;
 updateBrief();
});
fields.tipo.addEventListener('change',updateBrief);
window.addEventListener('pageshow',updateBrief);
updateBrief();
fields.objetivo.addEventListener('invalid',()=>{
 if(!fields.objetivo.value.trim())fields.objetivo.setCustomValidity(uiHome.home.objetivoVacio);
});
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

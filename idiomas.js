'use strict';
{
  // Use real links for navigation. Carry over public view settings only,
  // never checkout IDs, form fields or download tokens.
  const link=document.querySelector('.languages a');
  function updateLanguageLink(){
    const target=new URL(link.href);
    const current=new URL(location.href);
    target.search='';
    for(const name of ['trabajo','comunidad']){
      if(current.searchParams.has(name))target.searchParams.set(name,current.searchParams.get(name));
    }
    const panel=document.querySelector('.choose [aria-pressed="true"]');
    if(panel && (panel.dataset.case!=='redes'||target.searchParams.has('trabajo'))){
      target.searchParams.set('trabajo',panel.dataset.case);
    }
    // When the reader scrolled here instead of following an anchor, keep
    // the section under the sticky header in view after switching.
    target.hash=current.hash;
    if(!current.hash && window.scrollY>0 && link.closest('#menu')){
      const readingLine=document.querySelector('.bar').getBoundingClientRect().bottom+60;
      for(const section of document.querySelectorAll('main>section[id]')){
        const box=section.getBoundingClientRect();
        if(box.top<=readingLine && box.bottom>readingLine){
          target.hash=section.querySelector('.lesson:not([hidden])')?.id||section.id;
          break;
        }
      }
    }
    link.href=target.href;
  }
  updateLanguageLink();
  window.addEventListener('hashchange',updateLanguageLink);
  window.addEventListener('pageshow',updateLanguageLink);
  link.addEventListener('click',updateLanguageLink);
}

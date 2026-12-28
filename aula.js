'use strict';
{
  const $=selector=>document.querySelector(selector);
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const navMenu=$('#menu'), trigger=$('.burger');
  const openLabel=trigger.getAttribute('aria-label');
  function setMenu(open){
    if(navMenu.classList.contains('open')===open)return;
    navMenu.classList.toggle('open',open);
    trigger.setAttribute('aria-expanded',String(open));
    trigger.setAttribute('aria-label',open?trigger.dataset.closeLabel:openLabel);
    for(const section of all('main,footer'))section.inert=open;
  }
  trigger.addEventListener('click',event=>{
    setMenu(!navMenu.classList.contains('open'));
    if(!event.detail&&navMenu.classList.contains('open'))navMenu.querySelector('a').focus({preventScroll:true});
  });
  matchMedia('(max-width:870px)').addEventListener('change',()=>setMenu(false));
  window.addEventListener('pageshow',()=>setMenu(false));
  document.addEventListener('click',event=>{
    if(trigger.contains(event.target)||!navMenu.classList.contains('open'))return;
    setMenu(false);
    if(event.target.closest('.menu-shade'))trigger.focus({preventScroll:true});
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&navMenu.classList.contains('open')){
      setMenu(false);
      trigger.focus({preventScroll:true});
    }
  });
  document.addEventListener('focusin',event=>{if(!event.target.closest('.mast'))setMenu(false)});

  const lessons=all('.lesson');
  const menu=all('.workshop nav a');
  function navigate() {
    const target=lessons.find(item=>'#'+item.id===location.hash);
    const active=target || lessons.find(item=>!item.hidden) || lessons[0];
    lessons.forEach((item,i)=>{
      item.hidden=item!==active;
      if(item===active)menu[i].setAttribute('aria-current','step');
      else menu[i].removeAttribute('aria-current');
    });
    $('#resume').href='#'+active.id;
    const link=menu[lessons.indexOf(active)];
    if(link.parentElement.scrollWidth>link.parentElement.clientWidth)link.parentElement.scrollLeft=link.offsetLeft-16;
    if(!target)return;
    target.focus({preventScroll:true});
    const area=matchMedia('(max-width: 860px)').matches?$('.workshop'):target;
    area.scrollIntoView({block:'start'});
  }
  navigate();
  window.addEventListener('hashchange',navigate);
  for(const a of all('a[href^="#"]'))a.addEventListener('click',event=>{
    if(a.hash===location.hash&&/^#paso-/.test(a.hash)){event.preventDefault();navigate()}
  });

  const slides=all('[data-slide]');
  let current=0;
  for(const button of all('[data-youtube]'))button.addEventListener('click',()=>{
    const template=button.closest('[data-slide]').querySelector('template');
    const player=template.content.querySelector('iframe').cloneNode(true);
    button.hidden=true;
    button.after(player);
    player.focus({preventScroll:true});
  });
  for(const button of all('[data-shift]'))button.addEventListener('click',()=>{
    // Removing the frame stops playback even when YouTube is cross-origin.
    const previous=slides[current];
    previous.querySelector('iframe')?.remove();
    previous.querySelector('.cinema').hidden=false;
    current=(current+Number(button.dataset.shift)+slides.length)%slides.length;
    slides.forEach((slide,index)=>slide.hidden=index!==current);
    $('.film-switch span').textContent=(current+1)+' / '+slides.length;
  });

  for(const group of all('.lesson-options')){
    const lesson=group.closest('.lesson');
    const choices=group.querySelectorAll('button');
    choices.forEach((choice,index)=>choice.addEventListener('click',()=>{
      choices.forEach(button=>button.setAttribute('aria-pressed',String(button===choice)));
      for(const field of ['.option-view','.prompt-text']){
        lesson.querySelectorAll(field).forEach((el,i)=>el.hidden=i!==index);
      }
      lesson.querySelector('.copy span').textContent='Copiar';
    }));
  }
  for(const button of all('.copy'))button.addEventListener('click',async()=>{
    const paragraph=button.closest('.exercise').querySelector('.prompt-text:not([hidden])');
    const label=button.querySelector('span');
    try {
      await navigator.clipboard.writeText(paragraph.textContent);
      label.textContent='Copiado';
    } catch {
      const range=document.createRange();
      range.selectNodeContents(paragraph);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      label.textContent='Texto seleccionado';
    }
    setTimeout(()=>{label.textContent='Copiar'},2200);
  });

  const dialog=$('#player');
  const video=dialog.querySelector('video');
  for(const button of all('[data-film]'))button.addEventListener('click',()=>{
    $('#film-name').textContent=button.dataset.title;
    video.src=button.dataset.film;
    video.setAttribute('aria-label',button.dataset.title);
    dialog.showModal();
    video.play().catch(()=>{ /* Native controls remain available. */ });
  });
  dialog.addEventListener('close',()=>{
    video.pause();
    video.removeAttribute('src');
    video.load();
  });
  for(const box of all('dialog')) {
    box.querySelector('.close').addEventListener('click',()=>box.close());
    box.addEventListener('click',event=>{
      if(event.target!==box)return;
      const r=box.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)box.close();
    });
  }
  $('#order')?.addEventListener('click',()=>$('#delivery').showModal());
}

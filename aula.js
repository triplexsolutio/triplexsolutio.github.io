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
  const skillHelp=$('#skill-help');
  for(const trigger of all('[aria-controls="skill-help"]'))trigger.addEventListener('click',()=>{
    skillHelp.showModal();
    skillHelp.scrollTop=0;
  });
  for(const box of all('dialog')) {
    box.querySelector('.close').addEventListener('click',()=>box.close());
    box.addEventListener('click',event=>{
      if(event.target!==box)return;
      const r=box.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)box.close();
    });
  }
  const dock=$('.pack-dock'), order=$('#order'), mode=order.dataset.mode;
  const checkout=$('#checkout'), form=$('#purchase'), delivery=$('#delivery');
  const signal=name=>document.dispatchEvent(new CustomEvent('creator-event',{detail:name}));
  const pack=$('#pack'), projects=$('#proyecto');
  if(!mode)$('#dock-order').textContent='Ver las '+all('.skill-groups article').length+' skills';
  function updateDock(){
    // One continuous range, independent of the controls scrolling behind the dock.
    const reading=projects.getBoundingClientRect().top<=innerHeight/2;
    const atPurchase=order.getBoundingClientRect().top<=innerHeight;
    dock.hidden=!reading||atPurchase;
  }
  let queued=false;
  function reposition(){
    if(queued)return;
    queued=true;
    requestAnimationFrame(()=>{queued=false;updateDock()});
  }
  for(const name of ['scroll','resize','pageshow','hashchange'])window.addEventListener(name,reposition,{passive:true});
  new ResizeObserver(reposition).observe($('main'));
  updateDock();
  const submit=form.querySelector('button[type="submit"]'), warning=form.querySelector('[role="alert"]');
  if(mode==='local'||mode==='test'){
    $('#checkout-note').textContent=mode==='local'?'Simulación local. No se te cobrará ni se enviarán correos.':'Estás en el entorno de pruebas de Stripe.';
    submit.textContent=mode==='local'?'Simular compra · 29,99 €':'Probar pago con Stripe';
  }
  function begin(){
    if(!mode){location.hash=pack.id;return}
    warning.hidden=true;
    checkout.showModal();
    signal('pack_open');
  }
  for(const btn of [order,$('#dock-order')])btn.addEventListener('click',begin);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;
    warning.hidden=true;
    try{
      const response=await fetch('/api/creator-pack',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({accept:form.elements.accept.checked,immediate:form.elements.immediate.checked}),
        signal:AbortSignal.timeout(20000)});
      if(!response.ok)throw Error();
      const target=new URL((await response.json()).url);
      if(mode==='local'?target.origin!==location.origin:target.origin!=='https://checkout.stripe.com')throw Error();
      signal('checkout_start');
      location.assign(target.href);
    }catch{
      submit.disabled=false;
      warning.hidden=false;
      warning.textContent='No hemos podido abrir el pago. Vuelve a intentarlo en unos instantes.';
    }
  });
  window.addEventListener('pageshow',()=>{submit.disabled=false});
  const params=new URLSearchParams(location.search);
  const session=params.get('session_id');
  const retry=$('#retry');
  function showState(title,text){
    $('#delivery-title').textContent=title;
    $('#delivery [role=status]').textContent=text;
    if(!delivery.open)delivery.showModal();
  }
  const zip=$('#zip');
  let downloadMessage;
  zip.addEventListener('click',async event=>{
    event.preventDefault();
    if(zip.hasAttribute('aria-busy'))return;
    zip.setAttribute('aria-busy','true');
    const status=$('#delivery [role=status]');
    status.textContent='Preparando el ZIP…';
    try{
      const response=await fetch(zip.href,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)});
      if(!delivery.open)return;
      if(response.status===410||response.status===403){
        zip.hidden=true;
        zip.removeAttribute('href');
        $('#receipt').hidden=true;
        showState('Descarga no disponible',response.status===410?'Este enlace ya no está disponible. Si necesitas ayuda, escríbeme con tu referencia de compra.':'No se ha podido validar el enlace. Vuelve a comprobar el pedido.');
        retry.hidden=response.status!==403;
        return;
      }
      if(!response.ok||response.headers.get('Content-Type')?.split(';')[0]!=='application/zip')throw Error();
      const file=await response.blob();
      if(!delivery.open)return;
      if(!file.size)throw Error();
      const save=document.createElement('a');
      save.href=URL.createObjectURL(file);
      save.download='TriplexSolutio-Creator-Pack.zip';
      save.click();
      setTimeout(()=>URL.revokeObjectURL(save.href),60000);
      status.textContent=downloadMessage;
    }catch{
      if(delivery.open)status.textContent='No se ha podido descargar el ZIP. Vuelve a intentarlo sin repetir el pago.';
    }finally{
      zip.removeAttribute('aria-busy');
    }
  });
  let poll;
  async function check(attempt=0){
    retry.hidden=true;
    try{
        const confirm=(mode==='test'||mode==='live')&&attempt===3;
      const res=confirm
        ?await fetch('/api/creator-pack',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({confirmSession:session}),cache:'no-store',signal:AbortSignal.timeout(35000)})
        :await fetch('/api/creator-pack?session_id='+encodeURIComponent(session),{cache:'no-store',signal:AbortSignal.timeout(9000)});
      if(!res.ok)throw Error();
      const result=await res.json();
      if(!delivery.open)return;
      if(result.status==='paid'&&result.download?.startsWith('/api/creator-pack?token=')){
        downloadMessage=mode==='local'?'Descarga el ZIP o revisa el correo de prueba. No se ha realizado ningún cargo ni envío.':mode==='test'?'Pago de prueba confirmado. Puedes comprobar el ZIP.':'Guarda tu ZIP. También recibirás el enlace por correo. Estará disponible durante 72 horas.';
        showState('Tu pack está listo',downloadMessage);
        zip.href=result.download;
        zip.hidden=false;
        if(mode==='local'&&result.mail?.startsWith('/api/creator-pack?mail=')){
          $('#receipt').href=result.mail;
          $('#receipt').hidden=false;
        }
        if(mode==='live')signal('pack_paid');
        return;
      }
      if(result.status==='refunded'||result.status==='expired'){
        showState('Descarga no disponible',result.status==='refunded'?'El pago se ha devuelto.':'El enlace ha caducado. Escríbeme con tu referencia de compra.');
        return;
      }
      if(result.status!=='pending')throw Error();
      if(attempt<7){poll=setTimeout(()=>check(attempt+1),2200);return}
      showState('Pago pendiente',mode==='live'?'Te enviaremos el enlace cuando se confirme el pago. No tienes que volver a pagar.':'Stripe aún no ha confirmado la prueba. Vuelve a comprobar el estado en unos segundos.');
    }catch{
      if(!delivery.open)return;
      showState('Falta confirmar el pago',mode==='live'?'Comprueba tu correo o vuelve a consultar el estado antes de repetir la compra.':'No se ha podido comprobar el pago de prueba. Vuelve a consultar el estado.');
    }
    retry.hidden=false;
  }
  if(mode&&(session||params.has('cancelado'))){
    history.replaceState(null,'',location.pathname+'#pack');
    if(session){
      showState('Comprobando el pago','Espera un momento mientras confirmamos tu pedido.');
      retry.addEventListener('click',()=>check());
      delivery.addEventListener('close',()=>clearTimeout(poll));
      check();
    }else{
      showState('Compra cancelada','Puedes seguir con la guía y volver al pack cuando quieras.');
      signal('checkout_cancel');
    }
  }
}

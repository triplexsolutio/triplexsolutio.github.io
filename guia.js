'use strict';
{
  const section = document.querySelector('#guia-gratuita-ia');
  const tabs = section.querySelectorAll('.guide-tabs button');
  const images = section.querySelectorAll('figure img');
  tabs.forEach((button,index) => button.addEventListener('click', () => {
    tabs.forEach((tab,i) => {
      tab.setAttribute('aria-pressed',String(i === index));
      images[i].hidden = i !== index;
    });
  }));

  const form = section.querySelector('form');
  const send = form.querySelector('button');
  const email = form.querySelector('input');
  const status = form.querySelector('[role=status]');
  const api = form.action;
  const label = send.lastChild.textContent;
  const verifying = 'Espera a que termine la verificación y pulsa «Recibir la guía».';
  let widget, token, ready;
  function message(text,error = false) {
    status.dataset.error = String(error);
    status.textContent = text;
  }
  async function prepare() {
    const result = await fetch(api,{signal:AbortSignal.timeout(8000)});
    if (!result.ok) throw Error();
    const {sitekey} = await result.json();
    if (!sitekey) throw Error();
    await new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.onload = resolve;
      script.onerror = reject;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      document.head.append(script);
    });
    widget = window.turnstile.render('#guia-check',{
      sitekey, action:'guia_ia',theme:'dark',size:'flexible',
      callback:value=>{
        token=value;
        if (status.textContent===verifying) message('');
      },
      'expired-callback':()=>{token=null},
      'error-callback':()=>{token=null;message('No se pudo completar la verificación. Recarga la página.',true)}
    });
  }
  const warmup = () => ready ??= prepare().then(()=>true).catch(()=>{ready=null;return false});
  email.addEventListener('focus',warmup);
  email.addEventListener('input',()=>message(''));
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (send.disabled) return;
    const address=email.value.trim();
    send.disabled=true;
    email.readOnly=true;
    send.lastChild.textContent=' Preparando…';
    message('');

    let tried=false;
    try {
      if (!await warmup()) throw Error();
      if (!token) {
        message(verifying);
        return;
      }
      tried=true;
      const response=await fetch(api,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:address,token}),signal:AbortSignal.timeout(26000)
      });
      if (response.status===400) return message('Revisa la dirección de correo.',true);
      if (response.status===403) return message('Vuelve a completar la verificación.',true);
      if (response.status===429) return message('Espera unos minutos antes de volver a intentarlo.',true);
      if (!response.ok) throw Error();
      const data=await response.json();
      if (data.alreadySent) {
        message('Ya te hemos enviado la guía en las últimas 24 horas. Revisa tu bandeja de entrada o la carpeta de spam.');
        return;
      }
      if (data.pending) {
        message('Ya hemos recibido tu solicitud. Revisa tu bandeja de entrada o la carpeta de spam en unos minutos.');
        return;
      }
      if (!data.accepted) throw Error();
      message('¡Listo! Revisa tu bandeja de entrada y la carpeta de spam.');
      form.reset();
    } catch {
      message('No se ha podido confirmar el envío. Inténtalo más tarde o escríbeme a triplexsolutio@gmail.com.',true);
    } finally {
      send.disabled=false;
      email.readOnly=false;
      send.lastChild.textContent=label;
      if (tried && widget!=null) {token=null;window.turnstile.reset(widget)}
    }
  });
}

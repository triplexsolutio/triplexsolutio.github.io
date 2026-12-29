'use strict';
{
  const ui = JSON.parse(document.querySelector('meta[name="ui-guia"]').content);
  const section = document.querySelector('#guia-gratuita-ia');
  const tabs = section.querySelectorAll('.guide-tabs button');
  const examples = section.querySelectorAll('#guia-ejemplo > *');
  tabs.forEach((button,index) => button.addEventListener('click', () => {
    tabs.forEach((tab,i) => {
      tab.setAttribute('aria-pressed',String(i === index));
      const example = examples[i];
      if (i !== index && example instanceof HTMLVideoElement) example.pause();
      example.hidden = i !== index;
    });
  }));

  const form = section.querySelector('form');
  const send = form.querySelector('button');
  const email = form.querySelector('input');
  const label = send.querySelector('.guide-label span');
  const icon = send.querySelector('use');
  const idleIcon = icon.getAttribute('href');
  const status = form.querySelector('#guia-estado');
  const detail = send.querySelector('.guide-detail');
  const check = form.querySelector('#guia-check');
  const idle = label?.textContent ?? '';
  const hostedSample = form.hasAttribute('data-sample');
  const sample = (hostedSample || ['localhost','127.0.0.1'].includes(location.hostname)) && form.querySelector('.guide-eml');
  const inbox = ui.bandeja;
  let ready;

  function display(state,title,help='') {
    send.dataset.state=state;
    send.toggleAttribute('data-detail',!!help);
    send.setAttribute('aria-disabled',String(state==='busy'||state==='done'));
    icon.setAttribute('href',state==='done'?'#check':idleIcon);
    if (status) {
      status.textContent=[title,help].filter(Boolean).join(' ');
      email.setAttribute('aria-invalid',String(state==='error' && !email.validity.valid));
      return;
    }
    label.textContent=title;
    detail.textContent=help;
  }

  async function prepare() {
    const result = await fetch(form.action,{signal:AbortSignal.timeout(8000)});
    if (!result.ok) throw Error();
    const {sitekey} = await result.json();
    if (!sitekey) throw Error();
    if (!window.turnstile) await new Promise((resolve,reject) => {
      const script = document.createElement('script');
      const timer=setTimeout(()=>{script.remove();reject(Error('timeout'))},12000);
      script.onload=()=>{clearTimeout(timer);resolve()};
      script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('script'))};
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      document.head.append(script);
    });
    return sitekey;
  }
  const warmup = () => ready ??= prepare().catch(()=>{ready=null;return null});

  // Each submit gets a fresh token. Clear the widget before showing the mail result.
  async function verify(sitekey) {
    let widget, timer;
    try {
      return await new Promise((resolve,reject)=>{
        const fail=()=>reject(Error('verification'));
        timer=setTimeout(fail,120000);
        widget=window.turnstile.render(check,{
          sitekey, language:document.documentElement.lang, action:'guia_ia',theme:'dark',size:'flexible',
          appearance:'interaction-only', retry:'never', 'response-field':false,
          callback:resolve,
          'before-interactive-callback':()=>{
            check.setAttribute('data-interactive','');
            display('busy',ui.verificar);
          },
          'expired-callback':fail,'timeout-callback':fail,
          'error-callback':()=>{fail();return true}
        });
      });
    } finally {
      clearTimeout(timer);
      if (widget!=null) window.turnstile.remove(widget);
      check.removeAttribute('data-interactive');
    }
  }

  if (!sample) email.addEventListener('focus',warmup);
  email.addEventListener('input',()=>{
    if (sample?.href) {
      URL.revokeObjectURL(sample.href);
      sample.removeAttribute('href');
      sample.hidden=true;
    }
    if (!email.readOnly && send.dataset.state!=='idle') display('idle',idle);
  });
  email.addEventListener('invalid',event=>{
    event.preventDefault();
    display('error',email.value?ui.correoInvalido:ui.correoVacio);
    email.focus();
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (send.getAttribute('aria-disabled')==='true') return;
    const address=email.value.trim();
    email.readOnly=true;
    display('busy',ui.preparando);
    let sending=false;
    try {
      let token;
      if (!sample) {
        const sitekey=await warmup();
        if (!sitekey) throw Error();
        token=await verify(sitekey);
        if (!token) throw Error();
      }
      sending=true;
      if (!hostedSample) display('busy',ui.enviando);
      const response=await fetch(form.action,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(hostedSample?{preview:true}:{email:address,token}),signal:AbortSignal.timeout(26000)
      });
      if (response.status===400) return display('error',ui.correoInvalido);
      if (response.status===403) return display('error',ui.verificacionPendiente,ui.reintentar);
      if (response.status===429) return display('error',ui.esperaUnosMinutos,ui.vuelveAIntentarloMas);
      if (!response.ok) throw Error();
      if (sample && response.headers.get('Content-Type')?.startsWith('message/rfc822')) {
        sample.href=URL.createObjectURL(await response.blob());
        sample.hidden=false;
        form.reset();
        return display('done',form.dataset.preview);
      }
      const data=await response.json();
      if (data.alreadySent) {
        return display('done',ui.yaEnviada,inbox+" " + ui.limite);
      }
      if (data.pending) {
        return display('done',ui.solicitudRecibida,ui.espera);
      }
      if (!data.accepted) throw Error();
      document.dispatchEvent(new CustomEvent('creator-event',{detail:'guide_requested'}));
      form.reset();
      display('done',ui.enviada,inbox);
    } catch {
      display('error',hostedSample?ui.errorMuestra:sending?ui.envioSinConfirmar:ui.errorVerificacion,ui.reintentar);
    } finally {
      email.readOnly=false;
    }
  });
}

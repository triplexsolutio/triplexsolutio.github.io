import { inject, track } from './vercel-analytics.js';

// Never report query parameters, order IDs, download URLs or form contents.
inject({beforeSend(event){
  const url=new URL(event.url,location.origin);
  return {...event,url:url.origin+url.pathname};
}});

const allowed=new Set(['guide_requested','pack_open','checkout_start','checkout_cancel','pack_paid']);
document.addEventListener('creator-event',({detail})=>{
  if(allowed.has(detail))track(detail);
});
document.addEventListener('click',event=>{
  const a=event.target.closest('a[href]');
  if(!a)return;
  if(a.hreflang)return;
  if(a.hostname==='higgsfield.ai'||a.hostname==='windsor.ai'){
    track('affiliate_click',{provider:a.hostname});
  }else if(a.origin===location.origin && ['/guia-gratuita-de-ia','/en/guia-gratuita-de-ia'].includes(a.pathname)){
    if(a.hash==='#pack')track('pack_details');
    else if(location.pathname!==a.pathname)track('guide_open');
  }
});

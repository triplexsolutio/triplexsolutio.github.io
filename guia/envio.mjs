// Shared by the Pages Function and the offline mail preview.
export const route = '/api/guia-gratuita-ia';
const guideUrl = 'https://animeveritas.com/guide-to-using-ai';
const pdfPath = '/muestras/guia-ia.pdf';
const publicPdf = 'https://triplexsolutio.pages.dev'+pdfPath;
const endpoint = 'https://api.brevo.com/v3/';
const json = (status, data={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});

function encodePdf(bytes) {
  if (bytes.length < 5 || bytes.length > 5000000 || String.fromCharCode(...bytes.slice(0,5)) !== '%PDF-') throw Error('pdf');
  if (typeof bytes.toBase64 === 'function') return bytes.toBase64();
  let binary = '';
  for (let i=0;i<bytes.length;i+=16384) binary += String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(binary);
}

function mail(email,url,content) {
  const title='Tu guía gratuita para crear con IA en 7 días';
  const hello='¡Hola! Soy Carlos, de TriplexSolutio.';
  const intro=url===publicPdf
    ? 'Te adjunto la guía en PDF para que puedas consultarla sin conexión. También puedes abrirla en tu navegador desde el enlace de este correo.'
    : 'Te adjunto la guía en PDF para que puedas consultarla sin conexión. En la versión interactiva encontrarás los ejemplos, los vídeos y los prompts que puedes copiar.';
  const action=url===publicPdf?'Abrir la guía en PDF':'Abrir la guía en AnimeVeritas';
  const first='Para empezar, abre el día 1 y elige las referencias de tu personaje.';
  const why='Recibes este mensaje porque has solicitado la guía en TriplexSolutio.';
  return {
    sender:{id:1}, to:[{email}], subject:title, tags:['ts-guia-ia'],
    attachment:[{name:'Guia-IA-TriplexSolutio.pdf',content}],
    textContent:[hello,intro,first,action+': '+url,why].join('\n\n'),
    htmlContent:`<!doctype html><html lang="es"><body style="margin:0;background:#050816;font:16px/1.6 Arial,sans-serif;color:#dbeafe">
      <div style="max-width:540px;margin:auto;padding:32px 22px">
      <strong style="color:#ffffff">Triplex<span style="color:#22d3ee">Solutio</span></strong>
      <h1 style="font-size:30px;line-height:1.15;color:white">${title}</h1>
      <p>${hello}</p><p>${intro}</p><p>${first}</p>
      <a style="display:inline-block;background:#7dd3fc;padding:13px 20px;color:#050816;border-radius:7px;text-decoration:none;font-weight:bold" href="${url}">${action}</a>
      <p style="font-size:13px;color:#b1c8e5;margin-top:30px">${why}</p>
      </div></body></html>`
  };
}

async function verify(request,env,token,transport) {
  if (typeof token!=='string' || !token || token.length>2048) return false;
  const body=new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:token});
  const result=await transport('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
    method:'POST',body,signal:AbortSignal.timeout(6000)
  });
  if (!result.ok) throw Error('verification');
  const data=await result.json();
  return data.success===true && data.action==='guia_ia' && data.hostname===new URL(request.url).hostname;
}

export async function handle({request,env}, transport=fetch) {
  const url = new URL(request.url);
  const preview = url.origin==='http://127.0.0.1:8078' && env.LOCAL_MAIL_PREVIEW===true;
  if (!preview && (!env.BREVO_API_KEY || !env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY ||
      ![guideUrl,publicPdf].includes(env.GUIDE_PUBLIC_URL) || url.protocol!=='https:')) return json(503);
  if (request.method==='GET') return json(200,{sitekey:env.TURNSTILE_SITE_KEY});
  if (request.method!=='POST') return json(405);
  const origin=request.headers.get('Origin');
  if (preview ? !['http://127.0.0.1:8077','http://localhost:8077'].includes(origin) : origin!==url.origin) return json(403);
  if (request.headers.get('content-type')?.split(';')[0]!=='application/json') return json(415);
  if (Number(request.headers.get('content-length'))>4096) return json(413);
  let input;
  try {
    const raw=await request.text();
    if (raw.length>4096) return json(413);
    input=JSON.parse(raw);
  } catch {return json(400)}
  const email=typeof input?.email==='string'?input.email.trim().toLowerCase():'';
  if (!email || email.length>254 || !/^[^\s@<>(),;:"\\]+@(?:[a-z0-9-]+\.)+[a-z]{2,63}$/i.test(email)) return json(400);
  try {
    if (!preview && !await verify(request,env,input.token,transport)) return json(403);
    const pdf=await env.ASSETS.fetch(new URL(pdfPath,url));
    if (!pdf.ok) throw Error('pdf');
    const payload=mail(email,preview?'http://127.0.0.1:3027/guide-to-using-ai':env.GUIDE_PUBLIC_URL,encodePdf(new Uint8Array(await pdf.arrayBuffer())));
    if (preview) return env.preview(payload);
    const post=(path,data)=>transport(endpoint+path,{
      method:'POST',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify(data),signal:AbortSignal.timeout(8000)
    });
    const contact=await post('contacts',{email,listIds:[10],updateEnabled:true});
    if (!contact.ok) return json(contact.status===429?429:502);
    const result=await post('smtp/email',payload);
    if (!result.ok) return json(result.status===429?429:502);
    if (!(await result.json()).messageId) return json(502);
    return json(202,{accepted:true});
  } catch {return json(502)}
}

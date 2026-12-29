// Shared by the Pages Function and the offline mail preview.
import {guideEmail} from './correo.mjs';
import {reserve} from './limite.mjs';

export const route = '/api/guia-gratuita-ia';
const pdfPath = '/muestras/guia-ia.pdf';
const publicSite = 'https://triplexsolutio.dev';
const guidePath = '/guia-gratuita-de-ia';
const guideUrl = publicSite+guidePath;
const publicPdf = publicSite+pdfPath;
const endpoint = 'https://api.brevo.com/v3/';
const json = (status, data={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const previewHost = /^triplexsolutio-[a-z0-9-]+\.vercel\.app$/;

// Only the isolated Preview with test payments and no delivery credentials
// may generate a sample. Its links always use the immutable deployment URL.
export function previewOrigin(env) {
  if (env.VERCEL_ENV!=='preview' || env.PACK_MODE!=='test' || env.BREVO_API_KEY ||
      env.TURNSTILE_SITE_KEY || env.TURNSTILE_SECRET_KEY || !previewHost.test(env.VERCEL_URL)) return null;
  return 'https://'+env.VERCEL_URL;
}

function validEmail(email) {
  if (!email || email.length>254 || /[\p{Cc}\s<>(),;:"\\]/u.test(email)) return false;
  const [local,domain,...extra]=email.split('@');
  if (!domain || extra.length || local.split('.').some(part=>!part)) return false;
  return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain);
}

function encodePdf(bytes) {
  // A partial response can still contain the PDF header.
  if (bytes.length > 5000000 || String.fromCharCode(...bytes.subarray(0,5)) !== '%PDF-' ||
      !/startxref\s+\d+\s+%%EOF\s*$/.test(String.fromCharCode(...bytes.subarray(-128)))) throw Error('pdf');
  if (typeof bytes.toBase64 === 'function') return bytes.toBase64();
  let binary = '';
  for (let i=0;i<bytes.length;i+=16384) binary += String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(binary);
}

function mail(email,content,base=publicSite) {
  return {
    sender:{id:1}, to:[{email}], tags:['ts-guia-ia'],
    attachment:[{name:'Guia-IA-TriplexSolutio.pdf',content}],
    ...guideEmail({base,pdf:base+pdfPath,online:base+guidePath})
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

export async function handle({request,env}, transport=fetch, now=Date.now) {
  const url = new URL(request.url);
  const local = !env.VERCEL_ENV && url.origin==='http://127.0.0.1:8078' && env.LOCAL_MAIL_PREVIEW===true;
  const hosted = previewOrigin(env);
  const preview = local || hosted;
  if (env.VERCEL_ENV==='preview' && !hosted) return json(503);
  if (hosted && url.origin!==hosted &&
      !(previewHost.test(env.VERCEL_BRANCH_URL) && url.origin==='https://'+env.VERCEL_BRANCH_URL)) return json(403);
  if (!preview && (!env.GUIDE_DB || !env.BREVO_API_KEY || !env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY ||
      // Older deployments used the official PDF URL. Both settings now send the interactive guide.
      ![guideUrl,publicPdf].includes(env.GUIDE_PUBLIC_URL) || url.protocol!=='https:')) return json(503);
  if (request.method==='GET') return json(200,hosted?{preview:true}:{sitekey:env.TURNSTILE_SITE_KEY});
  if (request.method!=='POST') return json(405);
  const origin=request.headers.get('Origin');
  if (local) {
    const port=env.LOCAL_PREVIEW_PORT??8077;
    if (!['http://127.0.0.1:'+port,'http://localhost:'+port,'http://127.0.0.1:8079'].includes(origin)) return json(403);
  } else if (origin!==url.origin) return json(403);
  if (request.headers.get('content-type')?.split(';')[0]!=='application/json') return json(415);
  if (Number(request.headers.get('content-length'))>4096) return json(413);
  let input;
  try {
    const raw=await request.text();
    if (raw.length>4096) return json(413);
    input=JSON.parse(raw);
  } catch {return json(400)}
  if (hosted && (input?.preview!==true || Object.keys(input).length!==1)) return json(400);
  const email=hosted?'preview@example.invalid':typeof input?.email==='string'?input.email.trim().toLowerCase():'';
  if (!validEmail(email)) return json(400);
  let reservation, release=false;
  try {
    if (!preview) {
      if (!await verify(request,env,input.token,transport)) return json(403);
      reservation=env.GUIDE_DB.reserve ? await env.GUIDE_DB.reserve(email,now) : await reserve(env.GUIDE_DB,email,now);
      if (reservation.state==='sent') return json(200,{alreadySent:true});
      if (reservation.state!=='reserved') return json(200,{pending:true});
      release=true;
    }
    const pdf=await env.ASSETS.fetch(new URL(pdfPath,url));
    if (!pdf.ok) throw Error('pdf');
    const attachment=encodePdf(new Uint8Array(await pdf.arrayBuffer()));
    if (hosted) {
      const sample=env.preview(mail(email,attachment,hosted));
      sample.headers.set('Content-Disposition','attachment; filename="Guia-IA-TriplexSolutio.eml"');
      sample.headers.set('X-Content-Type-Options','nosniff');
      return sample;
    }
    if (local) return env.preview(mail(email,attachment,origin));
    const payload=mail(email,attachment);
    const post=(path,data)=>transport(endpoint+path,{
      method:'POST',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify(data),signal:AbortSignal.timeout(8000)
    });
    const contact=await post('contacts',{email,listIds:[10],updateEnabled:true});
    if (!contact.ok) return json(contact.status===429?429:502);
    await reservation.dispatch();
    release=false;
    const result=await post('smtp/email',payload);
    if (!result.ok) {
      release=true;
      return json(result.status===429?429:502);
    }
    if (!(await result.json()).messageId) return json(502);
    await reservation.confirm();
    return json(202,{accepted:true});
  } catch {return json(502)}
  finally {
    if (release) await reservation.release().catch(()=>console.error('Guide reservation cleanup failed'));
  }
}

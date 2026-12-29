// Offline by default. --stripe-sandbox explicitly starts a separate test-only listener.
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {handle,route} from '../guia/envio.mjs';
import {guideEmail} from '../guia/correo.mjs';
import {preview} from '../guia/muestra.mjs';
import {localShop} from '../venta/local.mjs';
import {guideSlug} from './aula.mjs';
import {webPage,guideFile} from './idiomas.mjs';
import '../build.mjs';

const env = {LOCAL_MAIL_PREVIEW:true, preview,
  ASSETS:{fetch:async()=>new Response(await readFile('dist/muestras/guia-ia.pdf'))}
};
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',
  jpg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4',pdf:'application/pdf'};
const zip='outputs/privado/TriplexSolutio-Creator-Pack.zip';
const shops=new Map();
const sandbox=process.argv.includes('--stripe-sandbox');
const port=sandbox?8079:Number(process.argv.find(arg=>arg.startsWith('--port='))?.slice(7)??8077);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid preview port');
env.LOCAL_PREVIEW_PORT=port;
if(sandbox){
  const {connectSandbox}=await import('./stripe-sandbox.mjs');
  const origin='http://127.0.0.1:8079';
  shops.set(origin,await connectSandbox(origin,await readFile(zip)));
}
async function getShop(origin){
  if(!shops.has(origin))shops.set(origin,localShop({origin,zip:await readFile(zip),preview}));
  return shops.get(origin);
}
async function purchase(req,res) {
  const origin='http://'+req.headers.host;
  const shop=await getShop(origin);
  if(!['GET','POST'].includes(req.method))return res.writeHead(405).end();
  const chunks=[];
  let length=0;
  for await (const part of req) {
    length+=part.length;
    if(length>(sandbox?1048576:2048))return res.writeHead(413).end();
    chunks.push(part);
  }
  const request=new Request(origin+req.url,{method:req.method,headers:req.headers,
    ...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})});
  const result=await shop(request);
  if(result.headers.get('content-type')==='message/rfc822')
    result.headers.set('Content-Disposition','attachment; filename="Correo-Creator-Pack.eml"');
  res.writeHead(result.status,Object.fromEntries(result.headers));
  res.end(Buffer.from(await result.arrayBuffer()));
}

async function movie(req,res,path) {
  const {size}=await stat(path);
  const range=req.headers.range;
  const match=range?.match(/^bytes=(\d*)-(\d*)$/);
  const start=match?(match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))):0;
  const end=match?.[1] && match[2]?Math.min(size-1,Number(match[2])):size-1;
  if((range&&!match)||start>end) return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
  if(match)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
  res.writeHead(match?206:200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1});
  if(req.method==='HEAD')return res.end();
  await pipeline(createReadStream(path,{start,end}),res);
}

async function serve(req,res) {
  res.setHeader('Cache-Control','no-store');
  try {
    const hosts=sandbox?['127.0.0.1:8079']:['127.0.0.1:'+port,'localhost:'+port];
    if(!hosts.includes(req.headers.host))return res.writeHead(403).end();
    const {pathname}=new URL(req.url,'http://127.0.0.1');
    if(pathname===route && req.method==='POST') {
      if(req.headers.origin!=='http://'+req.headers.host)return res.writeHead(403).end();
      let body='';
      for await(const part of req) {
        body+=part;
        if(body.length>4096)return res.writeHead(413).end();
      }
      const request=new Request('http://127.0.0.1:8078'+route,{method:'POST',headers:req.headers,body});
      const result=await handle({request,env},()=>{throw Error('Offline preview')});
      res.writeHead(result.status,Object.fromEntries(result.headers));
      return res.end(Buffer.from(await result.arrayBuffer()));
    }
    if(pathname==='/api/creator-pack'||(sandbox&&pathname==='/api/stripe-webhook'))return await purchase(req,res);
    if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
    if(/^\/(guia|skills)(?:\.html|\/)?$/.test(pathname)||pathname==='/'+guideSlug+'/'){
      return res.writeHead(302,{Location:'/'+guideSlug+(pathname.startsWith('/skills')?'#pack':'')}).end();
    }
    const en=pathname==='/en'||pathname.startsWith('/en/');
    const path=en?pathname.slice(3):pathname;
    const name=path.slice(1)||'index.html';
    const page=/^[\w-]+$/.test(name)?name+'.html':name;
    if(en&&!/^[\w-]+\.html$/.test(page))return res.writeHead(404).end();
    const file=en?'en/'+page:page;
    if(!/^(?:(?:en|art|muestras(?:\/aula)?|propuestas)\/)?[\w-]+\.[\w]+$/.test(file))return res.writeHead(404).end();
    if(file==='correo-guia.html'||file==='correos.html'||file==='correo-ab.html'){
      const base='http://'+req.headers.host;
      const mail=guideEmail({base,pdf:base+'/muestras/guia-ia.pdf',online:base+'/'+guideSlug});
      res.writeHead(200,{'Content-Type':mime.html});
      return res.end(mail.htmlContent);
    }
    if(!sandbox && file==='correo-compra.html'){
      const base='http://'+req.headers.host;
      const shop=await getShop(base);
      const sample=await shop(new Request(base+'/correo-compra.html'));
      res.writeHead(sample.status,{'Content-Type':mime.html,'Referrer-Policy':'no-referrer'});
      return res.end(await sample.text());
    }
    const type=mime[file.split('.').pop()];
    if(!type)return res.writeHead(404).end();
    if(type==='video/mp4')return await movie(req,res,'dist/'+file);
    let data;
    if(page==='index.html'||page===guideFile){
      const mode=page===guideFile&&await stat(zip).catch(()=>false)?(sandbox?'test':'local'):'off';
      data=webPage(page,{lang:en?'en':'es',mode,env});
    }else data=await readFile('dist/'+file);
    res.writeHead(200,{'Content-Type':type});
    res.end(data);
  }catch{if(!res.headersSent)res.writeHead(404).end()}
}
createServer(serve).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));

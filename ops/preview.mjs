// Localhost only. No credentials, registration or outgoing email.
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {handle,route} from '../guia/envio.mjs';
import {content} from './contenido.mjs';
import {escapeHtml} from './escape.mjs';
import {guideSlug} from './aula.mjs';
import '../build.mjs';

const encode = data=>Buffer.from(data).toString('base64');
const fold = data=>data.match(/.{1,76}/g).join('\r\n');
function preview(mail) {
  const attachment=mail.attachment[0];
  const message=[
    'From: '+content.comunes.interfaz.triplexsolutio+' <'+content.comunes.interfaz.correo+'>', 'To: '+mail.to[0].email,
    'Subject: =?UTF-8?B?'+encode(mail.subject)+'?=', 'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="TS-guia"', '', '--TS-guia',
    'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: base64','',
    fold(encode(mail.htmlContent)), '--TS-guia',
    'Content-Type: '+(attachment.name.endsWith('.zip')?'application/zip':'application/pdf')+'; name="'+attachment.name+'"',
    'Content-Disposition: attachment; filename="'+attachment.name+'"',
    'Content-Transfer-Encoding: base64','',fold(attachment.content),'--TS-guia--',''
  ].join('\r\n');
  return new Response(message,{headers:{'Content-Type':'message/rfc822','Cache-Control':'no-store'}});
}

const env = {LOCAL_MAIL_PREVIEW:true, preview,
  ASSETS:{fetch:async()=>new Response(await readFile('dist/muestras/guia-ia.pdf'))}
};
const aliases=new Map([['correos.html','outputs/TriplexSolutio-correos.html'],['correo-ab.html','outputs/TriplexSolutio-correo-AB.html']]);
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',
  jpg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4',pdf:'application/pdf'};
const local=content.guia.local;
const zip='outputs/privado/TriplexSolutio-Creator-Pack.zip';
function sampleOrder(data,host) {
  return preview({
    to:[{email:'prueba@example.invalid'}],
    subject:'[Prueba local] Tu Creator Pack de TriplexSolutio',
    htmlContent:`<!doctype html><html lang="es"><body style="margin:0;background:#060a12;color:#f4f8fc;font:16px/1.6 Arial,sans-serif">
      <main style="max-width:540px;padding:36px 24px;margin:auto">
      <strong>Triplex<span style="color:#52ddf6">Solutio</span></strong>
      <h1>Tu Creator Pack</h1><p>El ZIP adjunto contiene ${content.aula.skills.length} skills y una plantilla de continuidad.</p>
      <p>Descomprime el archivo, abre <b>EMPIEZA-AQUI.md</b> para ver cómo instalarlas. Puedes empezar solo con la ficha del personaje.</p>
      <p><a style="color:#52ddf6" href="http://${host}/${guideSlug}#paso-1">Abrir la guía de siete pasos</a></p>
      <p style="color:#aab8ca;font-size:13px">Simulación local de entrega. No se ha efectuado ningún cargo ni se ha enviado este correo.</p>
      </main></body></html>`,
    attachment:[{name:'TriplexSolutio-Creator-Pack.zip',content:encode(data)}]
  });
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
    if(!['127.0.0.1:8077','localhost:8077'].includes(req.headers.host))return res.writeHead(403).end();
    const {pathname}=new URL(req.url,'http://127.0.0.1');
    if(pathname===route && req.method==='POST') {
      if(!['http://127.0.0.1:8077','http://localhost:8077'].includes(req.headers.origin))return res.writeHead(403).end();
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
    if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
    if(['/prueba/creator-pack.zip','/prueba/creator-pack.eml'].includes(pathname)) {
      if(req.headers['sec-fetch-site']!=='same-origin')return res.writeHead(403).end();
      const data=await readFile(zip);
      if(pathname.endsWith('.eml')) {
        const mail=sampleOrder(data,req.headers.host);
        res.writeHead(200,{'Content-Type':'message/rfc822','Content-Disposition':'attachment; filename="Correo-Creator-Pack.eml"'});
        return res.end(Buffer.from(await mail.arrayBuffer()));
      }
      res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="TriplexSolutio-Creator-Pack.zip"','Content-Length':data.length});
      return res.end(data);
    }
    if(/^\/(guia|skills)(?:\.html|\/)?$/.test(pathname)||pathname==='/'+guideSlug+'/'){
      return res.writeHead(302,{Location:'/'+guideSlug+(pathname.startsWith('/skills')?'#pack':'')}).end();
    }
    const file=pathname==='/'+guideSlug?guideSlug+'.html':pathname.slice(1)||'index.html';
    if(!/^(?:(?:art|muestras(?:\/aula)?|propuestas)\/)?[\w-]+\.[\w]+$/.test(file))return res.writeHead(404).end();
    const type=mime[file.split('.').pop()];
    if(!type)return res.writeHead(404).end();
    if(type==='video/mp4')return await movie(req,res,'dist/'+file);
    let data=await readFile(aliases.get(file)||'dist/'+file);
    if(file===guideSlug+'.html' && await stat(zip).catch(()=>false))data=data.toString()
      .replace('id="order" class="btn" type="button" disabled','id="order" class="btn" type="button"')
      .replace('Vista previa. Venta pendiente de activación.','Simular compra en localhost · Sin cargos ni envíos reales.')
      .replace('id="zip" download','id="zip" href="/prueba/creator-pack.zip" download')
      .replace('<!--receipt-->','<a class="guide-eml" href="/prueba/creator-pack.eml" download>Descargar el correo de prueba con el ZIP</a>');
    if(file==='index.html'||file===guideSlug+'.html')data=data.toString()
      .replace('<form id="guia-form"', '<form id="guia-form" data-preview="'+escapeHtml(local.listo)+'"')
      .replace(escapeHtml(content.guia.portada.boton),escapeHtml(local.boton))
      .replace(escapeHtml(content.guia.portada.aviso),escapeHtml(local.aviso))
      .replace('<div id="guia-check">','<a class="guide-eml" download="Guia-IA-TriplexSolutio.eml" hidden>'+escapeHtml(local.descargar)+'</a><div id="guia-check">');
    res.writeHead(200,{'Content-Type':type});
    res.end(data);
  }catch{if(!res.headersSent)res.writeHead(404).end()}
}
createServer(serve).listen(8077,'127.0.0.1',()=>console.log('http://127.0.0.1:8077/'));

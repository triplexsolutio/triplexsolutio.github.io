// Localhost only. No credentials, registration or outgoing email.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {handle,route} from '../guia/envio.mjs';
import {content} from './contenido.mjs';
import {escapeHtml} from './escape.mjs';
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
    'Content-Type: application/pdf; name="'+attachment.name+'"',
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

async function serve(req,res) {
  res.setHeader('Cache-Control','no-store');
  try {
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
    const file=pathname.slice(1)||'index.html';
    if(!/^(?:(?:art|muestras|propuestas)\/)?[\w-]+\.[\w]+$/.test(file))return res.writeHead(404).end();
    const type=mime[file.split('.').pop()];
    if(!type)return res.writeHead(404).end();
    let data=await readFile(aliases.get(file)||'dist/'+file);
    if(file==='index.html')data=data.toString()
      .replace('<form id="guia-form"', '<form id="guia-form" data-preview="'+escapeHtml(local.listo)+'"')
      .replace(escapeHtml(content.guia.portada.boton),escapeHtml(local.boton))
      .replace(escapeHtml(content.guia.portada.aviso),escapeHtml(local.aviso))
      .replace('<div id="guia-check">','<a class="guide-eml" download="Guia-IA-TriplexSolutio.eml" hidden>'+escapeHtml(local.descargar)+'</a><div id="guia-check">');
    res.writeHead(200,{'Content-Type':type});
    res.end(data);
  }catch{res.writeHead(404).end()}
}
createServer(serve).listen(8077,'127.0.0.1',()=>console.log('http://127.0.0.1:8077/'));

import datos from './datos.cjs';
import {escapeHtml} from '../ops/escape.mjs';
import {previewOrigin} from './envio.mjs';

const encode = data=>Buffer.from(data).toString('base64');
const fold = data=>data.match(/.{1,76}/g).join('\r\n');
export function preview(mail) {
  const message=[
    'From: '+datos.comunes.interfaz.triplexsolutio+' <'+datos.comunes.interfaz.correo+'>', 'To: '+mail.to[0].email,
    'Subject: =?UTF-8?B?'+encode(mail.subject)+'?=', 'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="TS-guia"', '', '--TS-guia',
    'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: base64','',
    fold(encode(mail.htmlContent)),
    ...mail.attachment.flatMap(attachment=>[
      '--TS-guia',
      'Content-Type: '+(attachment.name.endsWith('.zip')?'application/zip':'application/pdf')+'; name="'+attachment.name+'"',
      'Content-Disposition: attachment; filename="'+attachment.name+'"',
      'Content-Transfer-Encoding: base64','',fold(attachment.content)
    ]),'--TS-guia--',''
  ].join('\r\n');
  return new Response(message,{headers:{'Content-Type':'message/rfc822','Cache-Control':'no-store'}});
}

// Keep the interactive local demo. The hosted demo never asks for a real address.
export function previewForm(html,env,copy=datos.guia) {
  const hosted=previewOrigin(env);
  if (!hosted && !(env.LOCAL_MAIL_PREVIEW===true && !env.VERCEL_ENV)) return html;
  const {local,portada}=copy;
  const button=hosted?local.generar:local.boton;
  const notice=hosted?local.vista:local.aviso;
  if (hosted) {
    html=html
      .replace(/<input id="guia-correo"[^>]*>/,'<input id="guia-correo" type="text" value="'+escapeHtml(local.pdf)+'" disabled aria-describedby="guia-info">')
      .replace(/<label for="guia-correo">[^<]*<\/label>/,'<label for="guia-correo">'+escapeHtml(local.prueba)+'</label>')
      .replaceAll(escapeHtml(portada.enviarPDF),escapeHtml(button))
      .replace(/(<section class="wrap mail"[^]*?<h2>)[^<]*<\/h2><p>[^<]*<\/p>/,(_,start)=>start+escapeHtml(local.titulo)+'</h2><p>'+escapeHtml(local.muestra)+'</p>');
  }
  return html
    .replace('<form id="guia-form"', '<form id="guia-form" '+(hosted?'data-sample ':'')+'data-preview="'+escapeHtml(local.listo)+'"')
    .replace('<span>'+escapeHtml(portada.boton)+'</span>','<span>'+escapeHtml(button)+'</span>')
    .replace(escapeHtml(portada.aviso),escapeHtml(notice))
    .replace('<div id="guia-check">','<a class="guide-eml" download="Guia-IA-TriplexSolutio.eml" hidden>'+escapeHtml(local.descargar)+'</a><div id="guia-check">');
}

import datos from './datos.cjs';
import {escapeHtml as esc} from '../ops/escape.mjs';

const {marca}=datos.comunes;
const paper='#081222', canvas='#e7edf5';
export const table=(content,style='',width='100%')=>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${width}" style="border-collapse:collapse;${style}">${content}</table>`;
export const row=(body,css='',cls='')=>`<tr><td class="${cls}" style="${css}">${body}</td></tr>`;
export const block=(s,style='')=>`<p style="margin:0;${style}">${s}</p>`;
export const title=html=>`<h1 style="font:700 43px/1.065 Arial,Helvetica,sans-serif;letter-spacing:-.046em;color:#f3f8ff;margin:0">${html}</h1>`;
export const linkStyle='color:#67dffa;text-decoration:underline;text-underline-offset:3px';

export function buttons(primary,secondary) {
  const cell=([href,label],solid)=>`<td class="cta" width="${secondary?'49%':'100%'}" align="center" bgcolor="${solid?'#52dafa':'#0b182c'}" style="border:1px solid ${solid?'#52dafa':'#48647f'};border-radius:9px">
    <a target="_blank" rel="noopener" href="${esc(href)}" style="display:block;color:${solid?'#03152b':'#dcefff'};text-decoration:none;font:bold 16px/22px Arial,sans-serif;padding:14px 6px">${esc(label)}</a></td>`;
  return table('<tr>'+cell(primary,true)+(secondary?'<td class="gap" width="2%"></td>'+cell(secondary,false):'')+'</tr>','border-collapse:separate');
}

export function mailFrame({base,subject,preview,label,content}) {
  // A protected Preview origin cannot serve images to an external email client.
  const assetBase=base.endsWith('.vercel.app')?'https://triplexsolutio.dev':base;
  const header=table(`<tr>
    <td width="43" valign="middle"><a href="${esc(base)}/"><img width="35" height="35" alt="" src="${esc(assetBase)}/art/triplexsolutio.webp" style="display:block;border:0;border-radius:50%"></a></td>
    <td valign="middle" style="font:bold 17px/21px Arial,sans-serif;letter-spacing:-.8px"><a style="color:#f8fbff;text-decoration:none" href="${esc(base)}/">${esc(marca.primeraParte)}<span style="color:#22d3ee">${esc(marca.segundaParte)}</span></a></td>
    <td align="right" style="padding-left:10px;color:#97dff8;font:bold 10px/14px Arial,sans-serif;letter-spacing:1px">${esc(label)}</td></tr>`);
  const inner=row(header,'padding:21px 34px;border-top:3px solid #22d3ee;border-bottom:1px solid #243b55','pad')+content;
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><title>${esc(subject)}</title>
<style>body{margin:0;padding:0;-webkit-text-size-adjust:100%}td{font-family:Arial,Helvetica,sans-serif}a:focus-visible{outline:3px solid #fe962c}img{border:0}table{mso-table-lspace:0pt;mso-table-rspace:0pt}
@media(max-width:520px){.pad{padding-left:22px!important;padding-right:22px!important}h1{font-size:34px!important;letter-spacing:-1.4px!important}.cta,.gap{display:block!important;width:auto!important}.gap{height:9px!important}.step{width:53px!important}.hero{padding-top:24px!important;padding-bottom:20px!important}.outer{padding:0!important}}
@media(max-width:350px){.pad{padding-left:16px!important;padding-right:16px!important}h1{font-size:30px!important}}
</style></head>
<body style="margin:0;background:${canvas}"><div style="display:none;max-height:0;opacity:0;overflow:hidden;mso-hide:all">${esc(preview)}</div>
${table(row(`<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->${table(inner,'width:100%;max-width:600px;margin:0 auto;background:'+paper)}<!--[if mso]></td></tr></table><![endif]-->`,'vertical-align:top;padding:24px 0','outer'),'background:'+canvas)}
</body></html>`;
}

import datos from './datos.cjs';
import {escapeHtml as esc} from '../ops/escape.mjs';
import {block,buttons,linkStyle,mailFrame,row,table,title} from './plantilla.mjs';
const {comunes, emails, windsor,higgsfield}=datos;

// The online links are enabled only when the interactive guide is published.
export function guideEmail({ base, pdf, online }) {
  const cover=base+'/muestras/aula/choque.webp';
  const mail=emails.guia;
  const subject=mail.asunto;
  const {titulo, destacado}=mail;
  const steps=mail.ejercicios;
  const closing=[mail.descarga,mail.adjunto,mail.finalidad].join(' ');
  const brandName=comunes.interfaz.triplexsolutio;
  const heading=esc(titulo).replace(/(\S+ \S+)$/, '<span style="white-space:nowrap">$1</span>');
  const intro=esc(mail.introduccion).replace('Higgsfield',()=>`<a href="${esc(higgsfield)}" target="_blank" rel="noopener sponsored" style="${linkStyle}">Higgsfield</a>`);
  const pdfButton=[pdf,mail.abrirPdf],onlineButton=[online,mail.verOnline];
  const footer=block(esc(mail.motivo)+' <a href="'+esc(base)+'/" style="color:inherit;text-decoration:underline">'+esc(brandName)+'</a>.','font:12px/18px Arial,sans-serif;color:#a1b5d1');
  const profiles=[
    [comunes.audiencia.instagram,'https://www.instagram.com/triplexsolutio/'],
    [comunes.audiencia.tiktok,'https://www.tiktok.com/@triplexsolutio'],
    [comunes.audiencia.threads,'https://www.threads.com/@triplexsolutio'],
    [comunes.audiencia.facebook,'https://www.facebook.com/triplexsolutio']
  ];
  const link=([label,url])=>`<a href="${url}" target="_blank" rel="noopener" style="color:#67dffa;font:bold 14px/26px Arial,sans-serif;display:inline-block;text-decoration:underline;text-underline-offset:3px">${esc(label)}</a>`;
  const space='<span style="display:inline-block;width:17px">&nbsp;</span> ';
  const socials=[0,2].map(start=>'<span style="display:inline-block;white-space:nowrap">'+profiles.slice(start,start+2).map(link).join(space)+'</span>').join(space);
  const plan=steps.map(({titulo:name,descripcion:detail},i)=>`<tr>
    <td class="step" width="64" valign="top" style="padding:17px 0;border-top:1px solid #263650">
      <div style="width:41px;border-radius:10px;background:#10304a;border:1px solid #1e4965;text-align:center;padding:5px 0;color:#6ee6ff;font:bold 10px/14px Arial,sans-serif">${esc(mail.paso.toUpperCase())}<br><span style="font-size:19px;line-height:21px">${i+1}</span></div>
    </td>
    <td valign="top" style="padding:16px 0;border-top:1px solid #263650">
      ${block(esc(name),'font:bold 17px/23px Arial,sans-serif;color:#f6faff;letter-spacing:-.3px')}
      ${block(esc(detail).replace('Windsor.ai',()=>`<a href="${esc(windsor)}" target="_blank" rel="noopener sponsored" style="color:#67dffa;text-decoration:underline">Windsor.ai</a>`),'font:15px/22px Arial,sans-serif;color:#bcd1e7;margin-top:3px')}
    </td></tr>`).join('');
  const htmlContent=mailFrame({base,subject,preview:closing,label:mail.etiqueta,content:
    row(title(heading+' <span style="color:#36d9f6;white-space:nowrap">'+esc(destacado)+'</span>')+
    block(intro+' <strong style="color:#fff">'+esc(mail.descarga)+' <span style="white-space:nowrap">'+esc(mail.adjunto)+'</span></strong> '+esc(mail.finalidad),'font:16px/24px Arial,sans-serif;color:#c5d5e8;margin:14px 0 22px')+
    (online?buttons(onlineButton,pdfButton):buttons(pdfButton)),'padding:33px 34px 26px;background:#0b182c','pad hero')+
    row(`<img src="${esc(cover)}" width="600" style="display:block;width:100%;height:auto;border:0" alt="${esc(mail.imagen)}">`)+
    row(block(esc(mail.plan),'font:bold 25px/32px Arial,sans-serif;letter-spacing:-.8px;color:#ffffff;margin-bottom:15px')+
      table(plan),'padding:26px 34px 10px','pad')+
    row(block(esc(mail.redes),'font:bold 17px/24px Arial,sans-serif;color:#f6faff;margin-bottom:6px')+
        block(socials,'font:14px/28px Arial,sans-serif;color:#67dffa'),
        'padding:20px 34px 21px;border-top:1px solid #263650;background:#0b1c31','pad')+
    (online?row(buttons(onlineButton,[online+'#pack',mail.verPack]),'padding:0 34px 24px;background:#0b1c31','pad'):'')+
    row(footer,'padding:18px 34px 24px;border-top:1px solid #263650','pad')});
  const textContent=[titulo+' '+destacado,mail.introduccion+' '+closing,
    (online?mail.verOnline+' · '+online+'\n':'')+mail.abrirPdf+' · '+pdf,mail.plan,
    ...steps.map(({titulo,descripcion},i)=>mail.paso+' '+(i+1)+' · '+titulo+'\n'+descripcion+(descripcion.includes('Windsor.ai')?'\n'+windsor:'')),
    mail.redes+'\n'+profiles.map(([name,url])=>name+' · '+url).join('\n'),
    'Higgsfield · '+higgsfield,
    ...(online?[mail.verOnline+' · '+online,mail.verPack+' · '+online+'#pack']:[]),
    mail.motivo+' '+brandName+'.'].join('\n\n');
  return {subject, htmlContent, textContent};
}

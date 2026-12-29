import common from '../content/comunes.json' with {type:'json'};
import {escapeHtml as esc} from '../ops/escape.mjs';
import {block,buttons,linkStyle,mailFrame,row,table,title} from '../guia/plantilla.mjs';

const expiry=new Intl.DateTimeFormat('es-ES',{
  day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'
});

export function receipt(order,link,email,test,protectedPreview=false) {
  const base=new URL(link).origin;
  const terms=base+'/aviso-legal.html#compra';
  const support=common.interfaz.correo;
  const help='mailto:'+support+'?subject='+encodeURIComponent('Creator Pack · Pedido '+order.reference);
  const ref=order.reference.slice(0,8).toUpperCase();
  const subject=(test?'[Prueba] ':'')+'Tu Creator Pack de TriplexSolutio';
  const label=test?'PRUEBA SIN CARGO':'COMPRA CONFIRMADA';
  const intro='Gracias por tu compra. El ZIP incluye las 16 skills y la guía de instalación para Codex.';
  const validity='Caduca el '+expiry.format(order.expires)+' (Madrid).';
  const notice=protectedPreview?'El enlace de prueba requiere iniciar sesión en Vercel. También tienes el ZIP adjunto.':'';
  const step='Descomprime el ZIP y abre';
  const file='EMPIEZA-AQUI.md';
  const preview=notice||'Descarga tus 16 skills para Codex y guarda el ZIP en tu equipo.';
  const resources=`<a style="${linkStyle}" href="${esc(terms)}">Condiciones de compra</a> &nbsp;·&nbsp; <a style="${linkStyle}" href="${esc(help)}">Ayuda</a>`;
  const htmlContent=mailFrame({base,subject,preview,label,content:
    row(title('Tu Creator Pack<br><span style="color:#36d9f6">ya está listo.</span>')+
      block(esc(intro),'font:16px/24px Arial,sans-serif;color:#c5d5e8;margin:14px 0 22px')+
      buttons([link,'Descargar ZIP'])+
      block(esc(validity),'font:13px/19px Arial,sans-serif;color:#b9cde3;text-align:center;margin-top:11px')+
      (notice?block(esc(notice),'font:13px/19px Arial,sans-serif;color:#97dff8;text-align:center;margin-top:8px'):''),
      'padding:31px 34px 25px;background:#0b182c','pad hero')+
    row(block(esc(step)+' <strong style="color:#f6faff;white-space:nowrap">'+file+'</strong>.',
      'font:15px/23px Arial,sans-serif;color:#c5d5e8')+
      table(`<tr><td style="padding-top:15px;font:14px/21px Arial,sans-serif;color:#a8bed7">Pedido #${esc(ref)}</td>
        <td align="right" style="padding-top:15px;font:bold 14px/21px Arial,sans-serif;color:#f6faff">${test?'Prueba':'Pago único'} · 29,99 €</td></tr>`,
      'margin-top:19px;border-top:1px solid #263650'),
      'padding:21px 34px 19px','pad')+
    row(block(resources,'font:14px/22px Arial,sans-serif;color:#819bb5;text-align:center'),
      'padding:16px 34px;background:#0b1c31','pad')
  });
  const textContent=[test?'Prueba sin cargo.':'Compra confirmada.','Tu Creator Pack ya está listo.',intro,
    'Descargar ZIP',link,validity,notice,step+' '+file+'.',
    'Pedido #'+ref+' · '+(test?'Prueba':'Pago único')+' · 29,99 €',
    'Condiciones de compra · '+terms,'Ayuda · '+support].filter(Boolean).join('\n\n');
  return {
    sender:{id:1},to:[{email}],tags:[test?'ts-pack-prueba':'ts-pack'],
    headers:{idempotencyKey:order.reference},subject,htmlContent,textContent
  };
}

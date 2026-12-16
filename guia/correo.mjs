// The online links are enabled only when the interactive guide is published.
export function guideEmail({ base, pdf, online }) {
  const logo=base+'/art/triplexsolutio.webp';
  const styles=base+'/muestras/guia-estilos.webp';
  const subject='Tu guía gratuita para crear con IA en 7 días';
  const days=[
    ['Busca referencias','Elige imágenes del personaje desde varios ángulos.'],
    ['Crea la ficha del personaje','Compara su aspecto en anime, realismo y CGI.'],
    ['Explora distintos encuadres','Pasa de un plano general a un primer plano sin cambiar los rasgos.'],
    ['Dibuja el guion gráfico','Cuenta una historia de ocho segundos en cuatro viñetas.'],
    ['Anima cada plano','Decide qué se mueve en cada imagen y genera los clips.'],
    ['Monta el vídeo','Une los clips y adapta la escena al formato vertical de un reel.'],
    ['Publica en Instagram','Escribe los textos del carrusel y del reel y compara sus resultados.']
  ];
  const table=(content,style='',width='100%')=>`<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${width}" style="border-collapse:collapse;${style}">${content}</table>`;
  const row=(body,css='',cls='')=>`<tr><td class="${cls}" style="${css}">${body}</td></tr>`;
  const block=(s,style='')=>`<p style="margin:0;${style}">${s}</p>`;
  const title=(s,color,size)=>`<h1 style="font:700 ${size}px/1.055 Arial,Helvetica,sans-serif;letter-spacing:-.046em;color:${color};margin:0">${s}</h1>`;
  const brand=(dark,side='')=>table(`<tr>
      <td width="44" valign="middle"><a href="${base}/"><img width="35" height="35" alt="" src="${logo}" style="display:block;border:0;border-radius:50%"></a></td>
      <td valign="middle" style="font:bold 17px/21px Arial,sans-serif;letter-spacing:-.8px"><a style="color:${dark?'#f8fbff':'#0a1a31'};text-decoration:none" href="${base}/">Triplex<span style="color:${dark?'#22d3ee':'#0576ab'}">Solutio</span></a></td>
      ${side?`<td align="right" style="color:${dark?'#97dff8':'#3a6380'};font:bold 10px/14px Arial,sans-serif;letter-spacing:1px">${side}</td>`:''}</tr>`);
  const picture=(src,alt,width,round=0)=>`<img src="${src}" width="${width}" style="display:block;width:100%;height:auto;border-radius:${round}px;border:0" alt="${alt}">`;
  const buttons=(bg,fg,line,ink,radius,onlineOnly=false)=> {
    const button=(href,text,solid)=>`<td class="cta" width="${online&&!onlineOnly?'49%':'100%'}" align="center" bgcolor="${solid?bg:'transparent'}" style="background:${solid?bg:'transparent'};border:1px solid ${solid?bg:line};border-radius:${radius}px">
      <a target="_blank" rel="noopener" href="${href}" style="display:block;color:${solid?fg:ink};text-decoration:none;font:bold 15px/21px Arial,sans-serif;padding:14px 6px">${text}</a></td>`;
    if(onlineOnly)return online?table('<tr>'+button(online,'Ver la guía online',true)+'</tr>','border-collapse:separate'):'';
    return table(`<tr>${button(pdf,'Abrir la guía en PDF',true)}${online?'<td class="gap" width="2%"></td>'+button(online,'Ver la guía online',false):''}</tr>`,'border-collapse:separate');
  };
  const footer=(dark)=>block('Recibes este correo porque has solicitado la guía gratuita de IA en <a href="'+base+'/" style="color:inherit;text-decoration:underline">TriplexSolutio</a>.','font:12px/18px Arial,sans-serif;color:'+(dark?'#a1b5d1':'#59677c'));
  const wrap=(content,paper,canvas,preview)=>`<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><title>${subject}</title>
<style>body{margin:0;padding:0;-webkit-text-size-adjust:100%}td{font-family:Arial,Helvetica,sans-serif}a:focus-visible{outline:3px solid #fe962c}img{border:0}table{mso-table-lspace:0pt;mso-table-rspace:0pt}
@media(max-width:520px){.pad{padding-left:22px!important;padding-right:22px!important}h1{font-size:34px!important;letter-spacing:-1.4px!important}.cta,.gap{display:block!important;width:auto!important}.gap{height:9px!important}.day{width:53px!important}.caption{font-size:18px!important}.thumb{width:90px!important}.hero{padding-top:24px!important;padding-bottom:18px!important}}
@media(max-width:350px){.pad{padding-left:16px!important;padding-right:16px!important}h1{font-size:30px!important}}
</style></head>
<body style="margin:0;background:${canvas}"><div style="display:none;max-height:0;opacity:0;overflow:hidden;mso-hide:all">${preview}</div>
${table(row(`<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->${table(content,'width:100%;max-width:600px;margin:0 auto;background:'+paper)}<!--[if mso]></td></tr></table><![endif]-->`,'vertical-align:top'),'background:'+canvas)}
</body></html>`;
  const profiles=[
    ['Instagram','https://www.instagram.com/triplexsolutio/'],
    ['TikTok','https://www.tiktok.com/@triplexsolutio'],
    ['Threads','https://www.threads.com/@triplexsolutio'],
    ['Facebook','https://www.facebook.com/triplexsolutio'],
    ['animeveritas.com','https://animeveritas.com/']
  ];
  const link=([label,url])=>`<a href="${url}" target="_blank" rel="noopener" style="color:#67dffa;font:bold 14px/26px Arial,sans-serif;display:inline-block;text-decoration:underline;text-underline-offset:3px">${label}</a>`;
  const space='<span style="display:inline-block;width:17px">&nbsp;</span> ';
  const socials=[0,2].map(start=>'<span style="display:inline-block;white-space:nowrap">'+profiles.slice(start,start+2).map(link).join(space)+'</span>').join(space);
  const heading='Aprende a crear con IA';
  const intro='En una semana pasarás de elegir referencias a publicar tu primer reel.';
  const closing='Descarga el PDF adjunto para tener todos los ejercicios a mano.';
  const plan=days.map(([name,detail],i)=>`<tr>
    <td class="day" width="64" valign="top" style="padding:17px 0;border-top:1px solid #263650">
      <div style="width:41px;border-radius:10px;background:#10304a;border:1px solid #1e4965;text-align:center;padding:5px 0;color:#6ee6ff;font:bold 10px/14px Arial,sans-serif">DÍA<br><span style="font-size:19px;line-height:21px">${i+1}</span></div>
    </td>
    <td valign="top" style="padding:16px 0;border-top:1px solid #263650">
      ${block(name,'font:bold 17px/23px Arial,sans-serif;color:#f6faff;letter-spacing:-.3px')}
      ${block(detail,'font:15px/22px Arial,sans-serif;color:#bcd1e7;margin-top:3px')}
    </td></tr>`).join('');
  const htmlContent=wrap(
    row(brand(true,'GUÍA GRATUITA'),'padding:23px 34px;border-bottom:1px solid #243b55','pad')+
    row(title('Aprende a crear <span style="white-space:nowrap">con IA</span> <span style="color:#36d9f6;white-space:nowrap">en 7 días.</span>','#f3f8ff',43)+
    block(intro+' <strong style="color:#fff">Descarga el <span style="white-space:nowrap">PDF adjunto</span></strong> para tener todos los ejercicios a mano.','font:16px/24px Arial,sans-serif;color:#c5d5e8;margin:14px 0 22px')+
    buttons('#52dafa','#03152b','#48647f','#dcefff',9),'padding:33px 34px 26px;background:#0b182c','pad hero')+
    row(picture(styles,'Goku en tres estilos. Anime, realista y CGI.',600))+
    row(block('Tu plan de 7 días','font:bold 25px/32px Arial,sans-serif;letter-spacing:-.8px;color:#ffffff;margin-bottom:15px')+
      table(plan),'padding:26px 34px 10px','pad')+
    row(block('Sigue a TriplexSolutio','font:bold 17px/24px Arial,sans-serif;color:#f6faff;margin-bottom:6px')+
        block(socials,'font:14px/28px Arial,sans-serif;color:#67dffa')+
        block('Explora las colecciones en '+link(profiles[4])+'.','font:14px/24px Arial,sans-serif;color:#c5d5e8;margin-top:10px'),
        'padding:20px 34px 21px;border-top:1px solid #263650;background:#0b1c31','pad')+
    (online?row(buttons('#52dafa','#03152b','#48647f','#dcefff',9,true),'padding:0 34px 24px;background:#0b1c31','pad'):'')+
    row(footer(true),'padding:18px 34px 24px;border-top:1px solid #263650','pad'),
    '#081222','#e7edf5',closing);
  const textContent=[heading+' en 7 días.',intro+' '+closing,'Abrir la guía en PDF: '+pdf+(online?'\nVer la guía online: '+online:''),'Tu plan de 7 días',
    ...days.map(([name,detail],i)=>'Día '+(i+1)+' · '+name+'\n'+detail),
    'Sigue a TriplexSolutio\n'+profiles.slice(0,4).map(([name,url])=>name+' · '+url).join('\n'),
    'Explora las colecciones en https://animeveritas.com/',
    ...(online?['Ver la guía online: '+online]:[]),
    'Recibes este correo porque has solicitado la guía gratuita de IA en TriplexSolutio.'].join('\n\n');
  return {subject, htmlContent, textContent};
}

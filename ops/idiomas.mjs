import {readFileSync} from 'node:fs';
import {content,readCatalog,renderPage} from './contenido.mjs';
import {aulaPage,guideSlug} from './aula.mjs';
import {sellerLegal} from '../venta/seller.mjs';
import {previewForm} from '../guia/muestra.mjs';

export const guideFile=guideSlug+'.html';
const translations=readCatalog('../content/en/');

// Keep media, identifiers, partner links and the original Kling excerpt in one place.
function englishGuide(guide,copy){
  const steps=guide.steps.map((step,i)=>{
    const text=copy.steps[i];
    const result={...step,...text};
    if(step.options)result.options=step.options.map((option,j)=>({...option,...text.options[j]}));
    return result;
  });
  const skills=guide.skills.map(skill=>({...skill,detail:copy.skills[skill.id],group:copy.groups[skill.group]}));
  const examples=guide.examples.map(film=>({...film,...copy.examples[film.title],
    metric:film.metric.replaceAll('.',',').replace('visualizaciones','views')}));
  return {...guide,steps,skills,examples};
}
export const english={...translations,aula:englishGuide(content.aula,translations.aula)};

function legalCopy(seller,lang){
  if(lang==='es')return sellerLegal(seller);
  const {legal,privacidad,compra}=english.legales;
  return {
    ...english.legales,
    legal:{...legal,titularTriplexsolutioContacto:`Owner of TriplexSolutio · ${seller.details}. Email`},
    privacidad:{...privacidad,triplexsolutioEsResponsableDel:
      `${seller.name} is the controller of your personal data. You can find contact details in the`},
    compra:{...compra,formulario:compra.formulario.replace('To TriplexSolutio.',
      ()=>`To ${seller.name}, ${seller.address}, ${english.comunes.interfaz.correo}.`)}
  };
}

// Only format the monthly publication fields. Never rewrite a URL, a chart
// series, a CSS percentage or the original Spanish template used for the PDF.
const months='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const dates=new Map(months.flatMap((name,i)=>{
  const month=new Date(Date.UTC(2020,i,1));
  return ['short','long'].map(format=>[format==='short'?name.slice(0,3):name,
    month.toLocaleString('en-GB',{month:format,timeZone:'UTC'})]);
}));
function formatMetric(key,value){
  if(key==='series')return value;
  const number=text=>text.replaceAll('.',',');
  if(key==='referrers')return value.replace(/<b>([\d.]+)<\/b>/g,(_,n)=>'<b>'+number(n)+'</b>');
  if(key==='engagement')return value.replace(',','.').replace(' %','%');
  if(key==='avRounded')return value.replace('más de ','over ').replace(' mil',',000');
  if(key==='adRevenue')return value.replace(/\+([\d.]+),(\d+) \$/g,(_,n,cents)=>'+$'+number(n)+'.'+cents);
  if(/^[\d.]+$/.test(value))return number(value);
  return value.replace(' al ',' to ').replace(' de ',' ')
    .replace(/\b[a-z]+\b/gi,word=>dates.get(word.toLowerCase())??word);
}

const origin='https://triplexsolutio.dev';
function pagePath(file,lang){
  return (lang==='en'?'/en/':'/')+(file==='index.html'?'':file.replace(/\.html$/,''));
}
function englishLinks(html,file){
  const original=origin+pagePath(file,'es');
  const translated=origin+pagePath(file,'en');
  // Use root-relative paths so both /en and /en/ resolve the same assets.
  return html.replaceAll('"'+original+'"','"'+translated+'"')
    .replace(/\b(href|src|poster)="(?!#|https:|mailto:)([^"]+)"/g,(_,attr,url)=>{
      const path=url.replace(/^\//,'');
      const name=path.split(/[?#]/)[0];
      if(!name||name.endsWith('.html')||name===guideSlug){
        return attr+'="'+pagePath(name,'en')+path.slice(name.length)+'"';
      }
      return attr+'="/'+path+'"';
    });
}

function selector(file,lang){
  const label=lang==='en'?'Language':'Idioma';
  const options=['es','en'].map(code=>{
    const name=code==='en'?'English':'Español';
    const text=`<span aria-hidden="true">${code.toUpperCase()}</span><span class="language-name">${name}</span>`;
    return code===lang?`<span lang="${code}" aria-current="true">${text}</span>`:
      `<a lang="${code}" hreflang="${code}" href="${pagePath(file,code)}" title="${name}">${text}</a>`;
  });
  return `<div class="languages" role="group" aria-label="${label}"><span class="language-label">${label}</span><div>${options.join('')}</div></div>`;
}

export function webPage(file,{lang='es',mode='off',seller=null,env={}}={}){
  const catalog=lang==='en'?english:content;
  const data=seller?{...catalog,legales:legalCopy(seller,lang)}:catalog;
  let html=file===guideFile?aulaPage(mode,data):
    renderPage(readFileSync(new URL('../'+file,import.meta.url),'utf8'),file,data);
  if(file===guideFile||file==='index.html')html=previewForm(html,env,data.guia);
  if(lang==='en'){
    html=englishLinks(html,file)
      .replace('value="es" checked','value="es"').replace('name="sample-language" value="en"','name="sample-language" value="en" checked')
      .replace(/<!--m:(\w+)-->(.*?)<!--\/m-->/g,(_,key,value)=>formatMetric(key,value));
  }
  if(!html.includes('<!--language-->'))throw Error(file+': missing language switch');
  const links=['es','en'].map(code=>`<link rel="alternate" hreflang="${code}" href="${origin+pagePath(file,code)}">`).join('\n');
  return html.replace('<!--language-->',selector(file,lang))
    .replace('</head>',links+'\n<link rel="stylesheet" href="/idiomas.css">\n<script defer src="/idiomas.js"></script>\n</head>');
}

import {readFileSync, readdirSync} from 'node:fs';
import {escapeHtml} from './escape.mjs';

// The same Liquid expressions are resolved by GitHub Pages (see _config.yml).
// Cloudflare and the printable kit use this restricted, dependency-free renderer.
export function readCatalog(path) {
  const folder=new URL(path,import.meta.url);
  return Object.fromEntries(readdirSync(folder)
    .filter(name=>name.endsWith('.json'))
    .map(name=>[name.slice(0,-5),JSON.parse(readFileSync(new URL(name,folder),'utf8'))]));
}
export const content=readCatalog('../content/');


export function renderPage(source,file,values=content) {
  const page=source.replace(/^---\r?\nlayout: null\r?\n---\r?\n/,'');
  const template=/{{\s*site\.data\.([\w.]+)\s*\|\s*(.*?)\s*}}/g;
  if (/{[{%]/.test(page.replace(template,''))) throw Error(file+': unsupported template expression');
  return page.replace(template,(_,path,format)=>{
    let value=values;
    for (const key of path.split('.')) {
      if (!value || !Object.hasOwn(value,key)) throw Error(file+': missing content/'+path);
      value=value[key];
    }
    if (format==='jsonify | escape') return escapeHtml(JSON.stringify(value));
    if (typeof value!=='string') throw Error(file+': expected text in '+path);
    if (format==='escape') return escapeHtml(value);
    if (format==="url_encode | replace: '+', '%20'") return encodeURIComponent(value);
    if (format==="jsonify | replace: '<', '\\u003c'") return JSON.stringify(value).replaceAll('<','\\u003c');
    throw Error(file+': invalid text format '+format);
  });
}

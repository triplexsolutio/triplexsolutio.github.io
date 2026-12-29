import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('analytics sends only approved actions and strips session and download data',()=>{
  const source=readFileSync(new URL('../analytics.js',import.meta.url),'utf8').replace(/^import .*$/m,'');
  const handlers={},events=[];
  let filter;
  const location=new URL('https://triplexsolutio.dev/');
  runInNewContext(source,{URL,location,document:{addEventListener:(k,cb)=>handlers[k]=cb},
    inject:config=>{filter=config.beforeSend},track:(name,data)=>events.push([name,data?.provider])});
  const path=location.origin+'/guia-gratuita-de-ia';
  assert.equal(filter({url:path+'?session_id=private#pack'}).url,path);
  handlers['creator-event']({detail:'test@example.com'});
  handlers['creator-event']({detail:'guide_requested'});
  handlers['creator-event']({detail:'pack_paid'});
  for(const url of [path,path+'#pack','https://higgsfield.ai?fpr=ref','https://windsor.ai?fpr=ref',location.origin+'/api/creator-pack?token=private']){
    handlers.click({target:{closest:()=>new URL(url)}});
  }
  handlers.click({target:{closest:()=>Object.assign(new URL(location.origin+'/en/guia-gratuita-de-ia'),{hreflang:'en'})}});
  handlers.click({target:{closest:()=>new URL(location.origin+'/en/guia-gratuita-de-ia')}});
  assert.deepEqual(events,[['guide_requested',undefined],['pack_paid',undefined],['guide_open',undefined],
    ['pack_details',undefined],['affiliate_click','higgsfield.ai'],['affiliate_click','windsor.ai'],['guide_open',undefined]]);
});

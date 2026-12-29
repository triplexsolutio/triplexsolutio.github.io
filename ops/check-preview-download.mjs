// Read the emailed URL once from a non-echoing terminal. Do not retain it.
import {readFile} from 'node:fs/promises';
import {authorization} from './relay-preview.mjs';

async function check(origin,link) {
  if(!/^https:\/\/triplexsolutio-[a-z0-9]+-triplexsolutio-5797s-projects\.vercel\.app$/.test(origin))throw Error();
  let url=new URL(link);
  // Brevo may rewrite the button for click tracking. Follow just the first
  // redirect manually, before obtaining any Vercel credentials.
  const trackingOrigins=['https://bacjhcaf.r.af.d.sendibt2.com','https://bacjhcaf.r.bh.d.sendibt3.com'];
  if(trackingOrigins.includes(url.origin)&&!url.username&&!url.password){
    const tracker=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(12000)});
    if(![301,302,303,307,308].includes(tracker.status)||!tracker.headers.get('location'))throw Error();
    url=new URL(tracker.headers.get('location'));
    console.log('Redirect',tracker.status,url.origin===origin);
  }
  if(url.origin!==origin||url.username||url.password||url.hash||url.pathname!=='/api/creator-pack'||
     !/^\?token=[a-f0-9]{64}\.\d{13}\.[a-f0-9]{64}$/.test(url.search))throw Error();
  const key=await authorization();
  const expected=await readFile('outputs/privado/TriplexSolutio-Creator-Pack.zip');
  const response=await fetch(url,{headers:{'x-vercel-protection-bypass':key},
    redirect:'error',signal:AbortSignal.timeout(30000)});
  const bytes=Buffer.from(await response.arrayBuffer());
  const match=bytes.equals(expected);
  const zip=response.headers.get('content-type')==='application/zip';
  const privateFile=response.headers.get('cache-control')?.includes('no-store');
  const filename=response.headers.get('content-disposition')==='attachment; filename="TriplexSolutio-Creator-Pack.zip"';
  console.log('RESULT',JSON.stringify({status:response.status,bytes:bytes.length,match,zip,privateFile,filename}));
  if(!response.ok||!zip||!match||!privateFile||!filename)process.exitCode=1;
}

if(import.meta.main) {
  if(!process.stdin.isTTY)throw Error('Interactive terminal required');
  process.stdin.setRawMode(true);
  const timeout=setTimeout(()=>process.exit(2),90000);
  let link='';
  function collect(chunk) {
    link+=chunk.toString();
    if(link.length>4096||link.includes('\x03'))process.exit(2);
    if(!/[\r\n]/.test(link))return;
    process.stdin.off('data',collect);
    process.stdin.pause();
    process.stdin.setRawMode(false);
    clearTimeout(timeout);
    check(process.argv[2],link.trim()).catch(()=>{process.exitCode=1});
  }
  process.stdin.on('data',collect);
  console.log('READY');
}

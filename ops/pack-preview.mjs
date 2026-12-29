// The default is always Preview. Staging the reviewed production ZIP is a
// separate, explicit operation. Neither operation can replace an existing ZIP.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {get,put} from '@vercel/blob';
import {checkRelease,release} from './pack-release.mjs';

const production=process.argv[2]==='--stage-production';
if(process.argv.length!==(production?3:2))throw Error('Unexpected argument');
const expectedStore=production?release.store:'7GjRsKCkk1ZBXvCx';
const {PACK_ZIP_PATH:path, PACK_SHA256:expected,BLOB_READ_WRITE_TOKEN:token}=process.env;
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
if(!token?.startsWith('vercel_blob_rw_'+expectedStore+'_')||path!==release.path){
  throw Error('Wrong private TriplexSolutio store or path.');
}
if(production)checkRelease(process.env);
const zip=await readFile('outputs/privado/TriplexSolutio-Creator-Pack.zip');
if(sha256(zip)!==expected)throw Error('The local pack does not match the reviewed edition.');
const options={access:'private',token,useCache:false};
const read=()=>get(path,options);
let saved=await read();
if(!saved){
  await put(path,zip,{...options,contentType:'application/zip',addRandomSuffix:false,allowOverwrite:false});
  saved=await read();
}
if(!saved||!zip.equals(Buffer.from(await new Response(saved.stream).arrayBuffer())))
  throw Error('Failed to verify the stored ZIP. No overwrite attempted.');
const address=new URL(saved.blob.url);
if(address.protocol!=='https:' || address.hostname!==expectedStore.toLowerCase()+'.private.blob.vercel-storage.com'
   || address.pathname!=='/'+path || address.search || address.username || address.password)
  throw Error('Unexpected Blob location');
const publicRead=await fetch(address,{redirect:'manual',signal:AbortSignal.timeout(10000)});
await publicRead.body?.cancel();
if(![401,403,404].includes(publicRead.status))throw Error('Check anonymous access to Blob');
console.log(production?'Production':'Preview','· Private ZIP verified',zip.length,'bytes · anonymous',publicRead.status);

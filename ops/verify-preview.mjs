// Isolated storage integration test. Real private Preview Blob, offline Stripe and mail.
import {strict as assert} from 'node:assert';
import {get,put} from '@vercel/blob';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {testShop} from '../venta/local.mjs';
import {shop} from '../venta/pack.mjs';

const origin='http://127.0.0.1:8077';
const zip=await readFile('outputs/privado/TriplexSolutio-Creator-Pack.zip');
const {env,deps,notify,sessions,mail}=testShop(origin,zip);
let deliveries=0;
const accept=deps.transport;
deps.transport=(...args)=>{deliveries++;return accept(...args)};
const token=process.env.BLOB_READ_WRITE_TOKEN;
if(!token?.startsWith('vercel_blob_rw_7GjRsKCkk1ZBXvCx_'))throw Error('Preview store required');
assert.equal(env.PACK_SHA256,process.env.PACK_SHA256);
env.PACK_ZIP_PATH=process.env.PACK_ZIP_PATH;
env.STRIPE_PRICE_ID=process.env.STRIPE_PRICE_ID;
env.BLOB_READ_WRITE_TOKEN=token;
const prefix='qa/'+randomUUID()+'/';
deps.store={
  get:(path,opts)=>get(path===env.PACK_ZIP_PATH?path:prefix+path,opts),
  put:(path,data,opts)=>put(prefix+path,data,{...opts,ttlDays:1})
};
const endpoint=origin+'/api/creator-pack';
const api=req=>shop(req,env,deps);
const start=await api(new Request(endpoint,{method:'POST',headers:{origin,'Content-Type':'application/json'},
  body:JSON.stringify({accept:true,immediate:true})}));
assert.equal(start.status,200);
const session=sessions.values().next().value;
const cookie=start.headers.get('set-cookie').split(';')[0];
const state=async()=>await (await api(new Request(endpoint+'?session_id='+session.id,{headers:{cookie}}))).json();
assert.equal((await state()).status,'pending');
assert.equal((await notify(session)).status,200);
assert.equal((await notify(session)).status,200);
const paid=await state();
assert.equal(paid.status,'paid');
assert.equal(mail.size,1);
assert.equal(deliveries,1);
const download=()=>api(new Request(origin+paid.download));
assert.ok(zip.equals(Buffer.from(await (await download()).arrayBuffer())));
assert.equal((await notify(session.payment_intent.latest_charge,'charge.refunded')).status,200);
assert.equal((await download()).status,410);
console.log('Preview · private storage, order, duplicate delivery, ZIP and revocation verified');

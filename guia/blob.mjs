import {get, put, del} from '@vercel/blob';
import {fingerprint} from './limite.mjs';

const day = 86400000;
export async function reserveBlob(email, now, store = {get, put, del}) {
  const path = 'guide/v1/' + await fingerprint(email) + '.json';
  const attempt = crypto.randomUUID();
  const read = async () => {
    const file = await store.get(path, {access:'private', useCache:false});
    if (!file) return null;
    return {etag:file.blob.etag, ...await new Response(file.stream).json()};
  };
  const existing = await read();
  if (existing && existing.expires > now()) return {state:existing.state};
  let etag = existing?.etag;
  async function write(state, lifetime) {
    // A create must fail if the path exists. Updates must still own the previous version.
    const options = {access:'private', addRandomSuffix:false, ttlDays:2,
      ...(etag ? {allowOverwrite:true, ifMatch:etag} : {allowOverwrite:false})};
    const updated = await store.put(path, JSON.stringify({attempt,state,expires:now()+lifetime}), options);
    if (!updated.etag) throw Error('Missing delivery version');
    etag = updated.etag;
  }
  try {
    await write('preparing', 90000);
  } catch (error) {
    const current = await read();
    if (current && current.expires > now()) return {state:current.state};
    throw error;
  }
  return {
    state:'reserved',
    dispatch:()=>write('sending',day),
    confirm:()=>write('sent',day),
    release:()=>store.del(path,{ifMatch:etag})
  };
}

import {createHash} from 'node:crypto';
import {get} from '@vercel/blob';

// Identifiers of the reviewed one-time offer. No credentials or customer data.
export const release=Object.freeze({
  store:'pf8xqgiLjeEmraPA',
  path:'packs/creator-pack-1.0.zip',
  sha256:'f5c0f26e53c2adb05e4b1f6cacf51101e115fab5a0fa4e74b55bc0008a444f2b',
  price:'price_1UrmS5K0vTIj8P44CczewaUz'
});

export function checkRelease(env) {
  if(env.PACK_SITE_URL!=='https://triplexsolutio.dev' || env.PACK_SHA256!==release.sha256 ||
      env.PACK_ZIP_PATH!==release.path || env.STRIPE_PRICE_ID!==release.price ||
      !env.BLOB_READ_WRITE_TOKEN?.startsWith('vercel_blob_rw_'+release.store+'_')){
    throw Error('Review the production price, domain and private ZIP settings.');
  }
}

// Read-only build check. Keep the file in memory and out of the web bundle.
export async function verifyRelease(env,read=get) {
  checkRelease(env);
  try {
    const file=await read(release.path,{token:env.BLOB_READ_WRITE_TOKEN,access:'private',useCache:false});
    if(file && file.blob.size<=4000000){
      const digest=createHash('sha256').update(new Uint8Array(await new Response(file.stream).arrayBuffer())).digest('hex');
      if(digest===release.sha256)return;
    }
  } catch { /* Do not forward storage errors to build logs. */ }
  throw Error('Cannot verify the private Creator Pack release.');
}

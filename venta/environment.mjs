const credential=value=>typeof value==='string' && /^\S+$/.test(value);

export function previewSmtp(env) {
  return env.VERCEL_ENV==='preview' && env.PACK_MODE==='test' &&
    /^[a-zA-Z0-9._+-]+@smtp-brevo\.com$/.test(env.PACK_SMTP_USER) && credential(env.PACK_SMTP_KEY);
}

// Build and both API handlers share these checks. Errors can appear in build logs.
function requireSetting(name,valid) {
  if(!valid)throw Error('Missing or invalid checkout setting: '+name);
}

export function packEnvironment(env) {
  const {PACK_MODE:mode,VERCEL_ENV:stage}=env;
  if(!mode || mode==='off')return null;
  const local=!stage || stage==='development';
  requireSetting('PACK_MODE',mode==='live' ? stage==='production' :
    mode==='test' && (stage==='preview' || local));

  if(stage==='preview'){
    // Both the Checkout return and the email use the immutable deployment URL.
    requireSetting('VERCEL_URL',/^triplexsolutio-[a-z0-9-]+\.vercel\.app$/.test(env.VERCEL_URL));
    env={...env,PACK_SITE_URL:'https://'+env.VERCEL_URL};
  }else if(local){
    const site=URL.parse(env.PACK_SITE_URL);
    requireSetting('PACK_SITE_URL',site && site.origin===env.PACK_SITE_URL &&
      ['http:','https:'].includes(site.protocol) && ['127.0.0.1','localhost'].includes(site.hostname));
  }else{
    requireSetting('PACK_SITE_URL',env.PACK_SITE_URL==='https://triplexsolutio.dev');
  }
  requireSetting('STRIPE_SECRET_KEY',new RegExp('^[rs]k_'+mode+'_[a-zA-Z0-9_-]+$').test(env.STRIPE_SECRET_KEY));
  requireSetting('STRIPE_PRICE_ID',/^price_[A-Za-z0-9]+$/.test(env.STRIPE_PRICE_ID));
  requireSetting('STRIPE_WEBHOOK_SECRET',/^whsec_[a-zA-Z0-9_-]+$/.test(env.STRIPE_WEBHOOK_SECRET));
  requireSetting('PACK_SIGNING_SECRET',credential(env.PACK_SIGNING_SECRET) && env.PACK_SIGNING_SECRET.length>=32);
  requireSetting('PACK_SHA256',/^[a-f0-9]{64}$/.test(env.PACK_SHA256));
  requireSetting('PACK_ZIP_PATH',/^[a-zA-Z0-9_-][a-zA-Z0-9_./-]*\.zip$/.test(env.PACK_ZIP_PATH) &&
    !env.PACK_ZIP_PATH.includes('..'));
  requireSetting('BLOB_READ_WRITE_TOKEN',credential(env.BLOB_READ_WRITE_TOKEN));
  requireSetting('BREVO_API_KEY',credential(env.BREVO_API_KEY) || previewSmtp(env));
  return env;
}

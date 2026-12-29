import legal from '../content/legales.json' with {type:'json'};
import common from '../content/comunes.json' with {type:'json'};

// These fields are published to customers. Never use a Stripe login, private
// onboarding data or the test buyer as a fallback for the seller's identity.
export function sellerDetails(env) {
  if(env.PACK_MODE!=='live' || env.VERCEL_ENV!=='production')return null;
  const field=key=>{
    const value=env[key]?.trim();
    if(!value || /[\u0000-\u001f\u007f]/.test(value))throw Error('Missing or invalid seller field: '+key);
    return value;
  };
  const name=field('PACK_SELLER_NAME');
  const nif=field('PACK_SELLER_NIF');
  const address=field('PACK_SELLER_ADDRESS');
  const phone=field('PACK_SELLER_PHONE');
  const email=common.interfaz.correo;
  const registration=env.PACK_SELLER_REGISTRATION?.trim()?field('PACK_SELLER_REGISTRATION'):'';
  return {
    name,address,
    details:[name,'NIF '+nif,address,'Tel. '+phone,registration].filter(Boolean).join(' · '),
    form:legal.compra.formulario.replace('A la atención de TriplexSolutio.',
      ()=>`A la atención de ${name}, ${address}, ${email}.`)
  };
}

export function sellerLegal(seller) {
  if(!seller)return legal;
  return {
    ...legal,
    legal:{...legal.legal,titularTriplexsolutioContacto:
      `Titular de TriplexSolutio · ${seller.details}. Contacto por correo en`},
    privacidad:{...legal.privacidad,triplexsolutioEsResponsableDel:
      `${seller.name} es responsable del tratamiento de tus datos. Puedes consultar los datos de contacto en el`},
    compra:{...legal.compra,formulario:seller.form}
  };
}

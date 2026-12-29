import {previewSmtp} from './environment.mjs';
import common from '../content/comunes.json' with {type:'json'};

// This sender is isolated from live fulfillment. It has no Brevo API access.
export async function sendPreviewMail(env,mail,transportFactory) {
  const to=env.PACK_TEST_RECIPIENT;
  if(!previewSmtp(env)||!to||!/^\S+@[^\s,;<>]+$/.test(to)||/[\s,;<>]/.test(to)||
     mail.to.length!==1||mail.to[0].email!==to||mail.attachment?.length!==2||
     mail.attachment[0].name!=='TriplexSolutio-Creator-Pack.zip'||
     mail.attachment[1].name!=='Confirmacion-TriplexSolutio.pdf')throw Error('Invalid test email');
  const createTransport=transportFactory??(await import('nodemailer')).default.createTransport;
  const transport=createTransport({
    host:'smtp-relay.brevo.com',port:587,secure:false,requireTLS:true,
    auth:{user:env.PACK_SMTP_USER,pass:env.PACK_SMTP_KEY},tls:{minVersion:'TLSv1.2'},
    connectionTimeout:7000,greetingTimeout:7000,socketTimeout:13000,disableFileAccess:true,disableUrlAccess:true
  });
  const info=await transport.sendMail({
    from:{name:'TriplexSolutio',address:common.interfaz.correo},to:{address:to},
    subject:mail.subject,text:mail.textContent,html:mail.htmlContent,
    headers:{'X-Sib-Tag':'ts-pack-prueba'},messageId:'<'+mail.headers.idempotencyKey+'@triplexsolutio.dev>',
    attachments:mail.attachment.map(file=>({filename:file.name,content:Buffer.from(file.content,'base64'),
      contentType:file.name.endsWith('.zip')?'application/zip':'application/pdf'}))
  });
  if(info.accepted?.length!==1||info.accepted[0]!==to)throw Error('Test email not accepted');
}

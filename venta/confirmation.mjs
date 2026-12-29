import {PDFDocument,PageSizes,StandardFonts,rgb} from 'pdf-lib';
import common from '../content/comunes.json' with {type:'json'};
import {sellerLegal} from './seller.mjs';

const date=new Intl.DateTimeFormat('es-ES',{
  dateStyle:'long',timeStyle:'short',timeZone:'Europe/Madrid'
});
const labels={
  vendedor:'Vendedor',producto:'Contenido',precio:'Precio y pago',entrega:'Entrega',licencia:'Licencia',
  requisitos:'Requisitos',desistimiento:'Desistimiento',garantia:'Garantía',
  reclamaciones:'Reclamaciones',formulario:'Formulario'
};
const ink=rgb(.04,.10,.19), body=rgb(.12,.20,.30), blue=rgb(.01,.35,.48);
const sky=rgb(.25,.87,.98), white=rgb(1,1,1), rule=rgb(.81,.87,.91);

function wrap(text,font,size,width) {
  const lines=[];
  let line='';
  for(const word of text.split(/\s+/)){
    const next=line?line+' '+word:word;
    if(font.widthOfTextAtSize(next,size)<=width)line=next;
    else {lines.push(line);line=word}
  }
  if(line)lines.push(line);
  return lines;
}

// Keep the signed download URL and the buyer's email out of the permanent copy.
export async function confirmationPdf(order,test,seller=null) {
  if(test)seller=null;
  if(order.immediate===false || (order.terms && order.terms!=='1.0') ||
      !order.reference || !Number.isFinite(order.created) || !Number.isFinite(order.acceptedAt)){
    throw Error('Invalid confirmation data');
  }
  const doc=await PDFDocument.create();
  const page=doc.addPage(PageSizes.A4);
  const {width,height}=page.getSize();
  const regular=await doc.embedFont(StandardFonts.Helvetica);
  const bold=await doc.embedFont(StandardFonts.HelveticaBold);
  const title='Confirmación de compra';
  const brand=common.marca;
  doc.setTitle((test?'[Prueba] ':'')+title+' · '+common.interfaz.triplexsolutio);
  doc.setAuthor(common.interfaz.triplexsolutio);
  doc.setLanguage('es-ES');
  doc.setCreationDate(new Date(order.created));
  doc.setModificationDate(new Date(order.created));
  const margin=32,right=width-margin,column=margin+94;
  const draw=(text,x,top,size,font=regular,color=body)=>{
    page.drawText(text,{x,y:height-top,font,size,color});
  };
  const end=(text,top,size,font,color)=>{
    draw(text,right-font.widthOfTextAtSize(text,size),top,size,font,color);
  };
  const divider=top=>page.drawRectangle({x:margin,y:height-top,width:right-margin,height:.65,color:rule});

  page.drawRectangle({x:0,y:height-85,width,height:85,color:ink});
  draw(brand.primeraParte,margin,30,15,bold,white);
  draw(brand.segundaParte,margin+bold.widthOfTextAtSize(brand.primeraParte,15),30,15,bold,sky);
  end(test?'PRUEBA SIN CARGO':'PAGO ÚNICO',30,10,bold,sky);
  draw(title,margin,65,24,bold,white);
  end('29,99 €',65,24,bold,white);
  draw('REFERENCIA DEL PEDIDO',margin,106,9,bold,blue);
  draw(order.reference,margin,123,10.5);
  end('FECHA DEL PEDIDO · MADRID',106,9,bold,blue);
  end(date.format(order.created),123,10.5,regular,body);

  const consent='El '+date.format(order.acceptedAt)+' (Madrid) aceptaste las condiciones de compra, '+
    'solicitaste la entrega inmediata y reconociste que perderías el derecho de desistimiento al comenzar el suministro digital.';
  const notice=wrap(consent,regular,10.3,right-margin-28);
  const band=notice.length*14+18;
  page.drawRectangle({x:margin,y:height-139-band,width:right-margin,height:band,color:rgb(.92,.97,.99)});
  page.drawRectangle({x:margin,y:height-139-band,width:3,height:band,color:sky});
  notice.forEach((s,i)=>draw(s,margin+13,157+i*14,10.3));
  const {titulo,...purchase}=sellerLegal(seller).compra;
  const terms=seller?{vendedor:seller.details,...purchase}:purchase;
  draw(titulo,margin,169+band,16,bold,ink);
  let top=182+band;
  const size=seller?10:10.35,leading=seller?13:13.7;
  for(const [key,text] of Object.entries(terms)){
    const lines=wrap(text,regular,size,right-column);
    if(lines.some(line=>regular.widthOfTextAtSize(line,size)>right-column))throw Error('Review confirmation line length');
    divider(top);
    draw(labels[key],margin,top+15,10.5,bold,blue);
    lines.forEach((s,i)=>draw(s,column,top+15+i*leading,size));
    top+=lines.length*leading+(seller?8:12);
  }
  if(top>height-40)throw Error('Review confirmation page length');
  divider(height-40);
  draw('Contacto',margin,height-22,10,bold,ink);
  draw(common.interfaz.correo,margin+53,height-22,10,regular,blue);
  end('TriplexSolutio   /   1 de 1',height-22,9,regular,body);
  return Buffer.from(await doc.save());
}

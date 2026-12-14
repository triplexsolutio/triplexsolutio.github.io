const formats = [['Reels o carruseles',300,1],['Historias de 24 h',60,1],['Días en destacadas',20,3],['Días de enlace en perfil',30,0]];
const tabs = document.querySelector('.tabs');
const custom = document.querySelector('#custom');
const mail = document.querySelector('#mail');
const inputs = formats.map(([name, rate, count]) => {
  const label = document.createElement('label');
  label.textContent = name + ' · ' + rate + ' €';
  const input = document.createElement('input');
  Object.assign(input,{type:'number',min:0,step:1,value:count,required:true,inputMode:'numeric'});
  label.append(input);
  custom.append(label);
  return input;
});
function update(){
  const pack = custom.hidden;
  const counts = formats.map((row,i)=>pack ? row[2] : inputs[i].valueAsNumber);
  const sum = counts.reduce((total,n,i)=>total+n*formats[i][1],0);
  const valid = sum>0 && Number.isSafeInteger(sum) && counts.every(n=>Number.isSafeInteger(n)&&n>=0);
  const price = pack ? 336 : sum;
  document.querySelector('output').value = valid ? price+' €' : 'Revisa cantidades';
  document.querySelector('s').hidden = !pack;
  mail.hidden = !valid;
  const lines = formats.map(([name],i)=>name+' · '+counts[i]).join('\n');
  mail.href = 'mailto:triplexsolutio@gmail.com?subject=Colaboraci%C3%B3n%20en%20redes&body='+encodeURIComponent('Hola, Carlos. Me interesa esta propuesta '+(pack?'con el pack del 20 % de descuento':'a medida')+'.\n\n'+lines+'\nEstimación · '+price+' €\n\nMarca o perfil\nObjetivo\nFechas');
}
Array.from(tabs.children).forEach((tab,i)=>tab.onclick=()=>{
  custom.hidden = i===0;
  document.querySelector('#pack').hidden = i===1;
  for(const item of tabs.children) item.setAttribute('aria-pressed',String(item===tab));
  update();
});
custom.oninput=update;
update();
tabs.hidden=false;

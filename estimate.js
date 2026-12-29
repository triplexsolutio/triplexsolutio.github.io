const uiTarifas = {
  colaboraciones: JSON.parse(document.querySelector('meta[name="ui-colaboraciones"]').content),
  comunes: JSON.parse(document.querySelector('meta[name="ui-comunes"]').content)
};
const euros = n => document.documentElement.lang==='en' ? '€'+n : n+' €';
const formats = [
  [uiTarifas.colaboraciones.reelsOCarruseles, 300, 1],
  [uiTarifas.colaboraciones.historiasDe24Horas, 60, 1],
  [uiTarifas.colaboraciones.diasEnDestacadas, 20, 3],
  [uiTarifas.colaboraciones.diasDeEnlaceEn, 30, 0],
];
const tabs = document.querySelector('.tabs');
const custom = document.querySelector('#custom');
const mail = document.querySelector('#mail');
const output = document.querySelector('output');
const address = uiTarifas.comunes.correo;
const emailBase = 'mailto:' + address + '?subject=' + encodeURIComponent(uiTarifas.colaboraciones.asunto);
const inputs = formats.map(([name, rate, count], i) => {
  const item = document.createElement('div');
  item.className = 'item';
  const unit = i < 2 ? uiTarifas.colaboraciones.unidad : uiTarifas.colaboraciones.dia;
  item.innerHTML = '<label for="quantity-' + i + '"><small></small></label>' +
    '<div class="step"><button type="button">−</button>' +
    '<input type="number" min="0" step="1" inputmode="numeric" id="quantity-' + i + '" value="' + count + '" required>' +
    '<button type="button">+</button></div>';
  const input = item.querySelector('input');
  const [less, more] = item.querySelectorAll('button');
  item.querySelector('label').prepend(name);
  item.querySelector('small').textContent = euros(rate) + ' / ' + unit;
  less.setAttribute('aria-label',uiTarifas.colaboraciones.restar + " "+name);
  more.setAttribute('aria-label',uiTarifas.colaboraciones.anadir + " "+name);
  less.onclick = () => { input.stepDown(); update(); };
  more.onclick = () => { input.stepUp(); update(); };
  custom.append(item);
  return input;
});
function update() {
  const pack = custom.hidden;
  const counts = formats.map((row, i) => pack ? row[2] : inputs[i].valueAsNumber);
  const sum = counts.reduce((total, n, i) => total + n * formats[i][1], 0);
  const valid = sum > 0 && Number.isSafeInteger(sum) && counts.every(n => Number.isSafeInteger(n) && n >= 0);
  inputs.forEach(input => { input.previousElementSibling.disabled = !input.valueAsNumber || input.valueAsNumber < 0; });
  const price = pack ? Math.round(sum * .8) : sum;
  output.classList.toggle('error', !valid);
  output.value = valid ? euros(price) : sum === 0 ? uiTarifas.colaboraciones.anadeAlMenosUn : uiTarifas.colaboraciones.revisaLasCantidades;
  document.querySelector('s').hidden = !pack;
  document.querySelector('#discount').hidden = !pack;
  mail.hidden = !valid;
  if (!valid) return;
  const lines = formats.map(([name], i) => counts[i] ? name + ' · ' + counts[i] : '').filter(Boolean).join('\n');
  const choice = pack ? uiTarifas.colaboraciones.elPackDeRedes : uiTarifas.colaboraciones.unaCampanaAMedida;
  mail.href = emailBase + '&body=' + encodeURIComponent(uiTarifas.colaboraciones.holaCarlosMeInteresa + " " + choice + '.\n\n' +
    lines + "\n" + uiTarifas.colaboraciones.presupuestoEstimado + " " + euros(price) + uiTarifas.colaboraciones.marcaOPerfilObjetivo);
}
for (const [i, tab] of Array.from(tabs.children).entries()) {
  tab.onclick = () => {
    custom.hidden = i === 0;
    document.querySelector('#pack').hidden = i === 1;
    for (const other of tabs.children) other.setAttribute('aria-pressed', String(other === tab));
    update();
  };
}
custom.oninput = update;
update();
tabs.hidden = false;

const copyButton = document.querySelector('#copy');
const feedback = document.querySelector('#feedback');
let reset;
if (navigator.clipboard?.writeText) {
  copyButton.hidden = false;
  copyButton.onclick = async () => {
    try {
      await navigator.clipboard.writeText(address);
      feedback.textContent = uiTarifas.colaboraciones.copiado;
    } catch {
      feedback.textContent = uiTarifas.colaboraciones.seleccionaElCorreoPara;
    }
    clearTimeout(reset);
    reset = setTimeout(() => { feedback.textContent = ''; }, 3000);
  };
}

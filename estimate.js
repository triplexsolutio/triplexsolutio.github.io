const formats = [
  ['Reels o carruseles', 300, 1],
  ['Historias de 24 horas', 60, 1],
  ['Días en destacadas', 20, 3],
  ['Días de enlace en perfil', 30, 0],
];
const tabs = document.querySelector('.tabs');
const custom = document.querySelector('#custom');
const mail = document.querySelector('#mail');
const output = document.querySelector('output');
const address = 'triplexsolutio@gmail.com';
const emailBase = 'mailto:' + address + '?subject=' + encodeURIComponent('Colaboración en redes · TriplexSolutio');
const inputs = formats.map(([name, rate, count], i) => {
  const item = document.createElement('div');
  item.className = 'item';
  const unit = i < 2 ? 'unidad' : 'día';
  item.innerHTML = '<label for="quantity-' + i + '">' + name + '<small>' + rate + ' € / ' + unit + '</small></label>' +
    '<div class="step"><button type="button" aria-label="Restar · ' + name + '">−</button>' +
    '<input type="number" min="0" step="1" inputmode="numeric" id="quantity-' + i + '" value="' + count + '" required>' +
    '<button type="button" aria-label="Añadir · ' + name + '">+</button></div>';
  const input = item.querySelector('input');
  const [less, more] = item.querySelectorAll('button');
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
  output.value = valid ? price + ' €' : sum === 0 ? 'Añade al menos un formato' : 'Revisa las cantidades';
  document.querySelector('s').hidden = !pack;
  document.querySelector('#discount').hidden = !pack;
  mail.hidden = !valid;
  if (!valid) return;
  const lines = formats.map(([name], i) => counts[i] ? name + ' · ' + counts[i] : '').filter(Boolean).join('\n');
  const choice = pack ? 'el pack de redes sociales con un 20 % de descuento' : 'una campaña a medida en tus redes';
  mail.href = emailBase + '&body=' + encodeURIComponent('Hola, Carlos. Me interesa ' + choice + '.\n\n' +
    lines + '\nPresupuesto estimado · ' + price + ' €\n\nMarca o perfil\nObjetivo\nFechas');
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

const disclosure = document.querySelector('.breakdown');
const sources = document.querySelector('#fuentes');
sources.hidden = true;
disclosure.hidden = false;
disclosure.onclick = () => {
  sources.hidden = !sources.hidden;
  disclosure.setAttribute('aria-expanded', String(!sources.hidden));
  disclosure.firstChild.textContent = sources.hidden ? 'Detalle de Instagram ' : 'Ocultar detalle ';
};

const copyButton = document.querySelector('#copy');
const feedback = document.querySelector('#feedback');
let reset;
if (navigator.clipboard?.writeText) {
  copyButton.hidden = false;
  copyButton.onclick = async () => {
    try {
      await navigator.clipboard.writeText(address);
      feedback.textContent = 'Copiado';
    } catch {
      feedback.textContent = 'Selecciona el correo para copiarlo';
    }
    clearTimeout(reset);
    reset = setTimeout(() => { feedback.textContent = ''; }, 3000);
  };
}

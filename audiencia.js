'use strict';
{
  const ui = JSON.parse(document.querySelector('meta[name="ui-comunes"]').content);
  const disclosure = document.querySelector('.breakdown');
  const sources = document.querySelector('#fuentes');
  sources.hidden = true;
  disclosure.hidden = false;
  disclosure.onclick = () => {
    sources.hidden = !sources.hidden;
    disclosure.setAttribute('aria-expanded', String(!sources.hidden));
    disclosure.firstChild.textContent = (sources.hidden ? ui.detalleInstagram : ui.ocultarDetalle) + ' ';
  };
}

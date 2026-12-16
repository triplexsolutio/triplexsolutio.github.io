{
const disclosure = document.querySelector('.breakdown');
const sources = document.querySelector('#fuentes');
sources.hidden = true;
disclosure.hidden = false;
disclosure.onclick = () => {
  sources.hidden = !sources.hidden;
  disclosure.setAttribute('aria-expanded', String(!sources.hidden));
  disclosure.firstChild.textContent = sources.hidden ? 'Detalle de Instagram ' : 'Ocultar detalle ';
};

}

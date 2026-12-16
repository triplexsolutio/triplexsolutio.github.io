'use strict';
{
  const ui = JSON.parse(document.querySelector('meta[name="ui-comunes"]').content);
  const audience = document.querySelector('#audiencia');
  const profiles = audience.querySelector('.profiles');
  const links = [...profiles.querySelectorAll('a')];
  const options = document.querySelectorAll('[data-variant]');
  const url = new URL(location.href);

  function group(name, members) {
    const section = document.createElement('div');
    section.className = 'account-group';
    section.setAttribute('role','group');
    section.setAttribute('aria-label',name);
    section.style.setProperty('--accounts',members.length);
    const heading = document.createElement('strong');
    heading.textContent = name;
    section.append(heading,...members);
    return section;
  }

  function display(variant) {
    audience.dataset.layout = variant;
    if (variant === 'B') {
      const anime = links.filter(a => a.href.includes('animeveritas'));
      profiles.replaceChildren(group(ui.triplexsolutio,links.filter(a => !anime.includes(a))),
        group(ui.animeveritas,anime));
    } else {
      profiles.replaceChildren(...links);
    }
    options.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.variant === variant)));
    document.querySelectorAll('.contexts a').forEach(link => {
      const target = new URL(link.href);
      target.searchParams.set('comunidad',variant);
      link.href = target;
    });
  }

  const initial = url.searchParams.get('comunidad');
  display(['B','C'].includes(initial) ? initial : 'A');
  options.forEach(button => button.addEventListener('click',() => {
    display(button.dataset.variant);
    url.searchParams.set('comunidad',button.dataset.variant);
    history.replaceState(null,'',url);
  }));
}

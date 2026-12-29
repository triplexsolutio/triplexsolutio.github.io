'use strict';
{
  const ui = JSON.parse(document.querySelector('meta[name="ui-comunes"]').content);
for (const world of document.querySelectorAll('.world')) {
  const hero = world.closest('.stage');
  const lightId = hero ? 'lightHero' : 'light';
  const reach = world.querySelector('.reach');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const printing = matchMedia('print');
  const globe = world.dataset.mode === 'globo';
  const orbits = document.createElement('div');
  orbits.className = 'orbits';
  orbits.setAttribute('aria-hidden', 'true');
  const paths = globe ? [
    'M 67 330 a 363 101 0 1 0 726 0 a 363 101 0 1 0 -726 0',
    'M 53 330 a 377 92 0 1 1 754 0 a 377 92 0 1 1 -754 0'
  ] : [
    'M 112 216 C 77 63 749 300 754 446 C 761 589 136 355 112 216Z',
    'M 84 455 C 43 323 744 30 776 210 C 806 338 114 604 84 455Z'
  ];
  orbits.innerHTML = `<svg viewBox="0 0 860 660">
    <defs>
      <linearGradient id="${lightId}"><stop stop-color="#6fffdc"/><stop offset=".5" stop-color="#1b88fc"/><stop offset="1" stop-color="#8d8aff"/></linearGradient>
    </defs>
    ${paths.map((path,i) =>
    `<g transform="rotate(${globe ? (i ? -23 : 21) : 0} 430 330)">
      <path d="${path}" stroke="url(#${lightId})" opacity=".58"/>
      <path class="tail" d="${path}" pathLength="100"/>
      <path class="spark" d="${path}" pathLength="100"/>
    </g>`).join('')}
  </svg>`;
  reach.before(orbits);

  const rotateCounts = Boolean(world.closest('#caso-redes'));
  let visible = false, paused = false, scene, loading = false, hovering = false;
  let current = 0, timer, hovered, focused;
  function syncMotion() {
    const play = visible && !printing.matches && !document.hidden && !paused && !reduced.matches
      && !hovering && !focused;
    clearInterval(timer);
    if (play && rotateCounts && metrics.length) {
      timer = setInterval(() => {
        current = (current + 1) % (metrics.length + 1);
        renderCount();
      },3000);
    }
    world.classList.toggle('playing', play);
    scene?.animate(play);
    // Keep shader compilation out of the automatic preview.
    const render3d = !hero || hero.dataset.rotating === 'false';
    if (globe && play && render3d && !loading && !navigator.connection?.saveData) {
      loading = true;
      import('../art/globo.js?v=1').then(({ mount }) => {
        scene = mount(world);
        syncMotion();
      }).catch(() => { /* Keep the original WebP and SVG paths. */ });
    }
  }
  // Keep the original metric and profile links intact, including in the print layout.
  const detail = document.createElement('div');
  detail.className = 'reach detail';
  detail.setAttribute('aria-hidden','true');
  detail.innerHTML = '<span></span><strong></strong><p></p><small></small>';
  reach.after(detail);
  detail.querySelector('p').textContent=ui.seguidores;
  const profiles = [...document.querySelectorAll('.profiles a')];
  const metrics = [];
  for (const selector of ['.insta','.thread','.fb','.tiktok']) {
    const link = world.querySelector('.satellite' + selector);
    if (!link) continue;
    const profile = profiles.find(a => a.href === link.href);
    if (!profile) continue;
    const count = profile.querySelector('b').textContent;
    link.setAttribute('aria-label', link.getAttribute('aria-label') + ', ' + count + " " + ui.seguidoresMinuscula);
    const item = {link,profile};
    metrics.push(item);
    link.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') { hovered = item; renderCount(); }
    });
    link.addEventListener('pointerleave', () => { hovered = null; renderCount(); });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) { focused = item; renderCount(); syncMotion(); }
    });
    link.addEventListener('blur', () => { focused = null; renderCount(); syncMotion(); });
    link.addEventListener('keydown', e => {
      if (e.key === 'Escape') { hovered = focused = null; renderCount(); syncMotion(); }
    });
  }
  function renderCount() {
    const item = hovered || focused || metrics[current-1];
    for (const entry of metrics) entry.link.classList.toggle('current', entry === item);
    world.classList.toggle('inspecting',Boolean(item));
    if (!item) return;
    const profile = item.profile;
    detail.querySelector('span').textContent = profile.querySelector('span').firstChild.textContent;
    detail.querySelector('strong').textContent = profile.querySelector('b').textContent;
    detail.querySelector('small').textContent = profile.querySelector('small').textContent;
  }
  if (rotateCounts || hero) {
    world.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') { hovering = true; syncMotion(); }
    });
    world.addEventListener('pointerleave', () => { hovering = false; syncMotion(); });
  }
  if (hero) {
    world.addEventListener('previewmotion', event => {
      visible = event.detail;
      syncMotion();
    });
    continue;
  }

  if (rotateCounts) {
    // Prime the next figure before the portfolio opens, even while the globe is offscreen.
    document.querySelector('.globe-center')?.addEventListener('click', () => {
      current = metrics.findIndex(({link}) => link.classList.contains('insta')) + 1;
      renderCount();
      syncMotion();
    });
  }

  const pause = document.createElement('button');
  pause.className = 'motion';
  world.append(pause);
  function toggle() {
    const label = paused ? ui.reanudarAnimacion : ui.pausarAnimacion;
    pause.setAttribute('aria-label', label);
    pause.title = label;
    if (!globe) pause.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paused ? 'M7 4v16l13-8Z' : 'M8 5v14M16 5v14'}"/></svg>`;
    syncMotion();
  }
  let start;
  pause.onpointerdown = e => { start = [e.clientX,e.clientY]; };
  pause.onclick = e => {
    if (e.detail && start && Math.hypot(e.clientX-start[0], e.clientY-start[1]) > 6) return;
    paused = !paused;
    toggle();
  };
  toggle();
  printing.addEventListener('change', syncMotion);
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  const threshold = rotateCounts ? .35 : 0;
  new IntersectionObserver(([entry]) => {
    const nextVisible = entry.isIntersecting && entry.intersectionRatio >= threshold;
    if (visible && !nextVisible && rotateCounts) { current = 0; renderCount(); }
    visible = nextVisible;
    syncMotion();
  },{threshold}).observe(world);
}

if (document.querySelector('.world[data-mode="globo"]')) {
  const audience = document.querySelector('#audiencia');
  audience.classList.add('compact');
  for (const link of audience.querySelectorAll('.profiles a')) {
    const text = link.querySelector('span').firstChild;
    const network = document.createElement('span');
    network.className = 'network';
    network.textContent = text.textContent;
    text.replaceWith(network);
    link.setAttribute('aria-label', [network.textContent, link.querySelector('small').textContent,
      link.querySelector('b').textContent + " " + ui.seguidoresMinuscula].join(', '));
  }

  const metrics = audience.querySelectorAll('.highlights > div');
  let active;
  function showPeriod(item) {
    if (active) {
      active.querySelector('button').setAttribute('aria-expanded','false');
      active.querySelector('small').hidden = true;
    }
    active = item;
    if (!item) return;
    item.classList.toggle('below',item.getBoundingClientRect().top < 55);
    item.querySelector('small').hidden = false;
    item.querySelector('button').setAttribute('aria-expanded','true');
  }
  metrics.forEach((item, index) => {
    const period = item.querySelector('small');
    period.hidden = true;
    period.id = 'periodo-' + index;
    const button = document.createElement('button');
    button.className = 'period';
    button.type = 'button';
    button.setAttribute('aria-label',ui.fechaDe + " " + item.querySelector('span').textContent.toLowerCase());
    button.setAttribute('aria-expanded','false');
    button.setAttribute('aria-controls',period.id);
    button.setAttribute('aria-describedby',period.id);
    item.querySelector('span').append(button);
    item.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') showPeriod(item);
    });
    item.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse' && active === item) showPeriod();
    });
    button.onfocus = () => { if (button.matches(':focus-visible')) showPeriod(item); };
    button.onblur = () => { if (active === item) showPeriod(); };
    button.onclick = () => showPeriod(active === item ? null : item);
  });
  document.addEventListener('pointerdown', e => {
    if (active && !active.contains(e.target)) showPeriod();
  });
  document.addEventListener('keydown', e => {
    if (active && e.key === 'Escape') showPeriod();
  });
}

if (document.querySelector("#trafico")) {
  const toggle = document.querySelector('.traffic-toggle');
  const traffic = document.querySelector('#trafico');
  const values = JSON.parse(traffic.querySelector('template').content.textContent).map(pair => pair[0]);
  const peak = Math.max(...values);
  if (!toggle.disabled && values.length > 1 && peak > 0) {
    const first = toggle.closest('.data-source').querySelector('time').dateTime;
    const date = new Date(Date.parse(first) + values.indexOf(peak) * 86400000);
    const locale=document.documentElement.lang==='en'?'en-GB':'es-ES';
    const day = date.toLocaleDateString(locale,{day:'numeric', month:'short',timeZone:'UTC'});
    const count = peak.toLocaleString(locale,{useGrouping:'always'});
    const points = values.map((value,i) => [i/(values.length-1)*300,49-45*value/peak]);
    const line = 'M'+points.map(p => p.join(',')).join(' L');
    const [x,y] = points[values.indexOf(peak)];
    const preview = document.createElement('button');
    preview.className = 'trend';
    preview.setAttribute('aria-controls','trafico');
    preview.setAttribute('aria-label',ui.maximoAccesible + " "+count+" " + ui.visitantesEl + " "+day);
    preview.innerHTML = `<span><b></b></span>
      <svg viewBox="0 0 300 52" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="tint" x2="0" y2="1">
          <stop stop-color="#22d3ee" stop-opacity=".36"/><stop offset="1" stop-color="#16c9fc" stop-opacity=".01"/>
        </linearGradient></defs>
        <path d="${line} V52 H0 Z" fill="url(#tint)" stroke="none"/>
        <path d="${line}" vector-effect="non-scaling-stroke"/>
      </svg><i style="left:${x/3}%;top:${y/52*100}%"></i>`;
    preview.querySelector('span').prepend(ui.maximoDiario + " "+day);
    preview.querySelector('b').textContent=count+" " + ui.visitantes;
    preview.onclick = () => {
      toggle.focus({preventScroll:true});
      toggle.click();
    };
    traffic.before(preview);
  }
}
}

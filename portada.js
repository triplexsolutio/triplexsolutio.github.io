'use strict';
{
  const ui = JSON.parse(document.querySelector('meta[name="ui-home"]').content);
  const stage = document.querySelector('.stage');
  const controls = stage.querySelector('.stage-controls');
  const toggle = stage.querySelector('.stage-toggle');
  const bars = [...stage.querySelectorAll('.stage-bar')];
  const views = bars.map(button => document.getElementById(button.getAttribute('aria-controls')));
  const globe = stage.querySelector('.world');
  const film = stage.querySelector('video');
  const filmIndex = views.findIndex(view => view.contains(film));
  const frame = stage.querySelector('.stage-frame');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const main = stage.closest('main');
  const duration = 3000;
  let index = 0;
  let mode = reduced.matches ? 'paused' : 'auto';
  let visible = false, painted = false, pointing = false, progress;
  let wasPlaying = false;

  function sync() {
    const active = visible && !document.hidden && !main.inert && mode !== 'paused';
    const moving = active && painted && !pointing && !frame.contains(document.activeElement);
    if (progress) {
      if (!moving) progress.pause();
      else if (progress.playState !== 'running') progress.play();
    }
    globe.dispatchEvent(new CustomEvent('previewmotion',{detail:active && index === 0}));

    // Warm up the silent preview on the preceding slide.
    if (active && (index + 1) % views.length === filmIndex && mode === 'auto' && !navigator.connection?.saveData) {
      film.preload = 'metadata';
    }
    const play = active && index === filmIndex;
    if (play && !wasPlaying) {
      film.play().catch(() => { /* The poster remains a working link if autoplay is blocked. */ });
    } else if (!play && wasPlaying) {
      film.pause();
    }
    wasPlaying = play;
  }

  function show(next, nextMode) {
    progress?.cancel();
    progress = null;
    if (index !== next && index === filmIndex && film.readyState) film.currentTime = 0;
    index = next;
    mode = nextMode;
    const auto = mode === 'auto';
    views.forEach((view, i) => {
      view.inert = i !== index;
      bars[i].setAttribute('aria-pressed',String(i === index));
    });
    stage.dataset.rotating = String(auto);
    toggle.title = auto ? ui.pausarCarrusel : ui.reanudarCarrusel;
    toggle.setAttribute('aria-label',toggle.title);
    if (auto) {
      // The visible fill and the slide change share a single clock.
      progress = bars[index].querySelector('i').animate(
        [{transform:'scaleX(0)'},{transform:'scaleX(1)'}],
        {duration,fill:'forwards'}
      );
      progress.onfinish = () => show((index+1) % views.length,'auto');
    }
    sync();
  }

  bars.forEach((button, i) => {
    button.addEventListener('click',() => show(i,'fixed'));
    button.addEventListener('keydown',event => {
      const delta = {ArrowLeft:-1,ArrowRight:1}[event.key];
      if (!delta) return;
      event.preventDefault();
      const next = (i + delta + bars.length) % bars.length;
      bars[next].focus();
      show(next,'fixed');
    });
  });
  toggle.addEventListener('click',() => show(index,mode === 'auto' ? 'paused' : 'auto'));

  // Keep the link under the pointer or keyboard focus available until the visitor leaves.
  function hold(event) {
    if (event.pointerType === 'mouse' && !pointing) {
      pointing = true;
      sync();
    }
  }
  frame.addEventListener('pointerenter',hold);
  frame.addEventListener('pointermove',hold);
  frame.addEventListener('pointerleave',() => { pointing = false; sync(); });
  frame.addEventListener('focusin',sync);
  frame.addEventListener('focusout',() => queueMicrotask(sync));
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',() => { if (reduced.matches) show(index,'paused'); });
  new MutationObserver(sync).observe(main,{attributes:true,attributeFilter:['inert']});
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .25;
    sync();
  },{threshold:.25}).observe(frame);

  controls.hidden = false;
  show(index,mode);
  // Give the globe its full interval even on a cold first render.
  function start(paintTime) {
    painted = true;
    sync();
    // A busy browser can deliver the paint event several frames after it happened.
    if (progress?.playState === 'running') progress.startTime = paintTime;
  }
  if (window.PerformanceObserver?.supportedEntryTypes?.includes('paint')) {
    const firstRender = new PerformanceObserver(entries => {
      const paint = entries.getEntriesByName('first-contentful-paint')[0];
      if (!paint) return;
      firstRender.disconnect();
      start(paint.startTime);
    });
    firstRender.observe({type:'paint',buffered:true});
  } else {
    requestAnimationFrame(() => requestAnimationFrame(start));
  }
}

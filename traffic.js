{
  const locale=document.documentElement.lang==='en'?'en-GB':'es-ES';
  const perDay = JSON.parse(document.querySelector('meta[name="ui-comunes"]').content).porDia;
  const panel = document.querySelector('#trafico');
  const toggle = document.querySelector('.traffic-toggle');
  const tabs = panel.querySelectorAll('button');
  const plot = panel.querySelector('.traffic-plot');
  const slider = plot.querySelector('input');
  const dot = plot.querySelector('i');
  const tooltip = plot.querySelector('.traffic-tip');
  const [area, line] = plot.querySelectorAll('path');
  const series = JSON.parse(panel.querySelector('template').content.textContent);
  const start = Date.parse(toggle.closest('.data-source').querySelector('time').dateTime);
  const day = i => new Date(start + i*86400000)
    .toLocaleDateString(locale,{day:'numeric',month:'short',timeZone:'UTC'});
  const num = n => new Intl.NumberFormat(locale,{useGrouping:'always'}).format(n);
  let values, max;
  const x = i => i/(values.length-1);
  const y = i => 1-values[i]/max;
  function inspect(show) {
    const i = Number(slider.value);
    plot.style.setProperty('--x', x(i)*100+'%');
    plot.style.setProperty('--y', y(i)*100+'%');
    dot.hidden = tooltip.hidden = !show;
    tooltip.textContent = day(i)+' · '+num(values[i]);
    slider.setAttribute('aria-valuetext',tooltip.textContent);
  }
  function draw(tab) {
    tabs.forEach(b => b.setAttribute('aria-pressed',String(b===tab)));
    const column = tab === tabs[0] ? 0 : 1;
    values = series.map(pair => pair[column]);
    slider.max = values.length-1;
    slider.setAttribute('aria-label',tab.firstChild.textContent+' '+perDay);
    max = Math.max(1000,Math.ceil(Math.max(...values)/1000)*1000);
    const path = 'M'+values.map((_,i)=>[300*x(i),120*y(i)].join(',')).join(' L');
    line.setAttribute('d',path);
    area.setAttribute('d',path+' L300 120 H0 Z');
    plot.querySelector('.traffic-axis').innerHTML = [max,max/2,0].map(n=>'<span>'+num(n)+'</span>').join('');
    plot.querySelector('.traffic-dates').innerHTML = [0,1,2,3].map(n=>'<span>'+day(Math.round(n*slider.max/3))+'</span>').join('');
    inspect(false);
  }
  tabs.forEach(tab=>tab.onclick=()=>draw(tab));
  slider.oninput = slider.onfocus = ()=>inspect(true);
  slider.onblur = slider.onpointerleave = ()=>inspect(false);
  slider.onpointermove = slider.onpointerdown = e=>{
    const box = plot.getBoundingClientRect();
    slider.value = Math.round((e.clientX-box.left)*slider.max/box.width);
    inspect(true);
  };
  draw(tabs[0]);
  toggle.disabled = false;
  toggle.onclick = ()=>{
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded',String(!panel.hidden));
  };
}

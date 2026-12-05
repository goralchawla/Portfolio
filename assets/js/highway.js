// Project road furniture and lane paint through the same moving camera.
export function buildHighway(main, stops) {
  const view = document.createElement('div');
  view.className = 'highway-view';
  view.setAttribute('aria-hidden', 'true');
  view.innerHTML = '<div class="highway-scenery"></div><canvas></canvas><div class="highway-dash"></div>';
  main.prepend(view);
  const canvas = view.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const windowView = document.createElement('aside');
  windowView.className = 'checkpoint-window';
  windowView.setAttribute('aria-label', 'Roadside checkpoint');
  main.append(windowView);
  const gates = stops.map(({node}, index) => {
    const title = node.querySelector('h2,h3').innerText.replace(/\s+/g,' ').trim();
    // Use the chapter itself as the source so later edits appear in both layouts.
    const panel = node.cloneNode(true);
    panel.removeAttribute('id');
    panel.removeAttribute('data-approach');
    for (const element of panel.querySelectorAll('[id]')) element.id += '-window';
    if (panel.hasAttribute('aria-labelledby')) {
      panel.setAttribute('aria-labelledby', panel.getAttribute('aria-labelledby') + '-window');
    }
    panel.classList.add('window-chapter');
    panel.hidden = true;
    const number = String(index + 1).padStart(2,'0');
    windowView.append(panel);
    return { node, panel, name: number + '   /   ' + title };
  });
  document.documentElement.classList.add('has-cockpit');
  const bend = z => Math.sin(z / 1900) * .55 + Math.sin(z / 5100) * .32;
  return function paint(scroll) {
    const w = view.clientWidth, h = view.clientHeight;
    if (!w || !h) return;
    // Budget document scroll for each chapter's actual content, including after resize.
    for (const gate of gates) {
      const body = gate.panel.querySelector('.wrap');
      const overflow = Math.max(0, body.offsetTop + body.offsetHeight - gate.panel.clientHeight);
      if (gate.overflow !== overflow) {
        gate.overflow = overflow;
        gate.node.style.setProperty('--reading-distance', overflow + 'px');
      }
    }
    const stations = gates.map(gate => scroll + gate.node.getBoundingClientRect().top);
    // Spend this part of the scroll looking out of the parked vehicle.
    // Mapping both gate and driver through this function preserves their distance.
    const roadPosition = y => stations.reduce((position, stop, i) =>
      position - Math.min(h * 1.24 + gates[i].overflow, Math.max(0, y - stop + h * .4)), y);
    const distance = roadPosition(scroll);
    let yaw = 0;
    gates.forEach(({panel, overflow}, i) => {
      const phase = (scroll - stations[i]) / h;
      const enter = Math.min(1, Math.max(0, (phase + .4) / .34));
      const leave = Math.min(1, Math.max(0, (.84 + overflow / h - phase) / .35));
      const t = Math.min(enter, leave);
      const look = t * t * (3 - 2 * t);
      panel.hidden = look < .04;
      panel.toggleAttribute('data-in-view', !panel.hidden);
      panel.inert = look < .5;
      if (!panel.hidden) {
        const reading = Math.min(1, Math.max(0, (phase - .10) / (.24 + overflow / h)));
        panel.scrollTop = reading * overflow;
      }
      yaw = Math.max(yaw, look);
    });
    main.style.setProperty('--window-look', yaw.toFixed(4));
    const ratio = Math.min(devicePixelRatio || 1, 1.6);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const horizon = h * .54;
    function project(z) {
      const k = 230 / (230 + z);
      return {x: w * (.5 - yaw * .33 + (bend(distance + z) - bend(distance)) * k * .56),
        y: horizon + h * .55 * k, half: w * .84 * k, k};
    }
    function band(a, b, left, right, color) {
      ctx.fillStyle = color; ctx.beginPath();
      ctx.moveTo(a.x + left * a.half, a.y); ctx.lineTo(b.x + left * b.half, b.y);
      ctx.lineTo(b.x + right * b.half, b.y); ctx.lineTo(a.x + right * a.half, a.y);
      ctx.closePath(); ctx.fill();
    }
    const step = 66, offset = ((distance % step) + step) % step;
    for (let i = 98; i >= 0; i--) {
      const z = i * step - offset, a = project(Math.max(0,z)), b = project(z + step);
      band(a,b,-1.12,1.12,'#998972'); band(a,b,-1,1,'#414647');
      band(a,b,-.96,-.944,'#e4dfc9'); band(a,b,.944,.96,'#e4dfc9');
      const segment = Math.floor(distance / step) + i;
      if (segment % 3 === 0) band(a,b,-.011,.011,'#efc377');
      if (segment % 5 === 0) {
        for (const sign of [-1,1]) {
          const x = b.x + sign * b.half * 1.1, height = h * .11 * b.k;
          ctx.fillStyle='#333c3e'; ctx.fillRect(x,b.y-height,Math.max(1,height*.12),height);
          ctx.fillStyle='#ffcf80'; ctx.fillRect(x,b.y-height,Math.max(1,height*.12),height*.24);
        }
      }
    }
    for (let i = gates.length - 1; i >= 0; i--) {
      const gate = gates[i];
      const z = roadPosition(stations[i]) - distance + h * .20;
      if (z < -125 || z > 2600) continue;
      const p = project(z), span = p.half * 1.03, top = p.y - h * .85 * p.k;
      const beam = Math.max(1,9*p.k), board = Math.max(5,h*.10*p.k);
      ctx.fillStyle='#454e4d';
      for (const x of [p.x-span,p.x+span]) ctx.fillRect(x,top,beam,p.y-top);
      ctx.fillStyle='#a8997e'; ctx.fillRect(p.x-span,top,2*span+beam,beam);
      ctx.fillStyle='#183d36'; ctx.fillRect(p.x-span*.64,top,span*1.28,board);
      ctx.strokeStyle='#c3ccb3'; ctx.lineWidth=Math.max(.5,p.k*2);
      ctx.strokeRect(p.x-span*.64,top,span*1.28,board);
      ctx.fillStyle='#fff1c9'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.font='600 '+Math.max(3,board*.47)+'px system-ui';
      ctx.fillText(gate.name,p.x,top+board*.52,span*1.15);
    }
  };
}

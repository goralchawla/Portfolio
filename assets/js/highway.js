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
  const gates = stops.map(({node, label}, index) => {
    const title = node.querySelector('h2,h3').innerText.replace(/\s+/g,' ').trim();
    const panel = document.createElement('article');
    panel.hidden = true;
    const number = String(index + 1).padStart(2,'0');
    const marker = document.createElement('small');
    marker.textContent = 'Checkpoint ' + number;
    const heading = document.createElement('h2');
    heading.textContent = title;
    const description = node.querySelector('.about-bio, .peak-description, .contact-note').cloneNode(true);
    panel.append(marker, heading, description);
    for (const link of node.querySelectorAll('.peak-link, .contact-links a')) {
      const action = link.cloneNode(false);
      action.textContent = link.querySelector('strong')?.textContent || 'Read case study ↗';
      panel.append(action);
    }
    const skills = node.querySelector('.skills-list');
    if (skills) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = 'Field notes & skills';
      details.append(summary, node.querySelector('.about-portrait img').cloneNode(true),
        node.querySelector('.about-story > p:last-child').cloneNode(true), skills.cloneNode(true));
      panel.append(details);
    }
    windowView.append(panel);
    return { node, panel, name: number + '   /   ' + title };
  });
  document.documentElement.classList.add('has-cockpit');
  const bend = z => Math.sin(z / 1900) * .55 + Math.sin(z / 5100) * .32;
  return function paint(scroll) {
    const w = view.clientWidth, h = view.clientHeight;
    if (!w || !h) return;
    const stations = gates.map(gate => scroll + gate.node.getBoundingClientRect().top);
    // Spend this part of the scroll looking out of the parked vehicle.
    // Mapping both gate and driver through this function preserves their distance.
    const roadPosition = y => stations.reduce((position, stop) =>
      position - Math.min(h * 1.24, Math.max(0, y - stop + h * .4)), y);
    const distance = roadPosition(scroll);
    let yaw = 0;
    gates.forEach(({panel}, i) => {
      const phase = (scroll - stations[i]) / h;
      const enter = Math.min(1, Math.max(0, (phase + .4) / .34));
      const leave = Math.min(1, Math.max(0, (.84 - phase) / .35));
      const t = Math.min(enter, leave);
      const look = t * t * (3 - 2 * t);
      panel.hidden = look < .04;
      panel.inert = look < .5;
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

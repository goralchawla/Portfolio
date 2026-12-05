import { setupNameReveal } from './intro.js?v=journey';
import { setupTrailGuide } from './guide.js?v=journey';

const hero = document.querySelector('.hero');

if (hero) {
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const nameReveal = setupNameReveal(hero);
  const guide = setupTrailGuide();
  const work = document.querySelector('#work');
  const about = document.querySelector('#about');
  const contact = document.querySelector('#contact');
  const peaks = [...document.querySelectorAll('[data-peak]')];
  const summits = document.querySelector('[data-summits]');
  const nav = [...header.querySelectorAll('.site-nav a')];
  const landscapes = [about, contact];
  const main = document.querySelector('#main');
  const trail = main.querySelector('.page-trail');
  const road = trail.querySelector('#page-road-path');
  const pins = trail.querySelector('.trail-pins');
  const car = trail.querySelector('.page-trail-car');
  const stops = [...main.querySelectorAll('[data-trail-arrival]')].map(label => ({
    label,
    node: label.closest('article, section'),
    reached: label.querySelector('.trail-reached'),
  }));
  const rail = document.querySelector('.journey-rail');
  const checkpoints = [...rail.querySelectorAll('a')].map(link => ({
    link, target: document.getElementById(link.hash.slice(1)),
  }));
  const narrowTrail = matchMedia('(max-width: 43rem)');
  let trailGeometry = '';
  const emberPeak = document.querySelector('#processlens');
  const canvas = document.querySelector('[data-weather]');
  const ctx = canvas.getContext('2d');
  const preferences = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));

  const snow = Array.from({ length: 36 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    size: 0.55 + (i % 6) * 0.18,
    speed: 12 + i % 13,
    opacity: 0.16 + (i % 7) * 0.085,
  }));

  let sceneWidth = 0;
  let sceneHeight = 0;
  let frame = null;
  let visible = true;
  let pointerX = 0;
  let pointerY = 0;
  let cameraX = 0;
  let cameraY = 0;
  let scrolled = false;
  let snowClock = 0;
  let lastTick = 0;

  function drawWeather() {
    if (!ctx || !sceneWidth || !sceneHeight) return;
    ctx.clearRect(0, 0, sceneWidth, sceneHeight);

    for (const flake of snow) {
      const x = ((flake.x * sceneWidth + snowClock * flake.speed) % sceneWidth);
      const y = ((flake.y * sceneHeight + snowClock * flake.speed * 0.27) % sceneHeight);
      ctx.fillStyle = `rgba(226, 238, 248, ${flake.opacity})`;
      ctx.beginPath();
      ctx.ellipse(x, y, flake.size * 1.7, flake.size * 0.55, 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function resizeWeather() {
    if (ctx) {
      const rect = canvas.getBoundingClientRect();
      sceneWidth = rect.width;
      sceneHeight = rect.height;
      const ratio = Math.min(devicePixelRatio || 1, 1.45);
      canvas.width = Math.round(sceneWidth * ratio);
      canvas.height = Math.round(sceneHeight * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!preferences.matches) drawWeather();
    }
    schedule();
  }

  function updateSections(bounds) {
    const bar = header.offsetHeight;
    const focusLine = window.innerHeight * .44;
    header.classList.toggle('is-scrolled', bounds.bottom <= bar + 30);
    hero.classList.toggle('hero-outside', bounds.bottom <= 0);
    updateTrail(bar, bounds);

    if (!preferences.matches) {
      for (const chapter of landscapes) {
        const { top, bottom, height } = chapter.getBoundingClientRect();
        if (top >= innerHeight || bottom <= 0) continue;
        const progress = clamp((innerHeight - top) / (innerHeight + height));
        chapter.style.setProperty('--landscape-shift', `${(progress - .5) * 100}px`);
      }
    }

    const active = [work, about, contact].filter((section) => section.getBoundingClientRect().top < bar + focusLine).at(-1);
    for (const link of nav) {
      if (active && link.hash === `#${active.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }

    if (!preferences.matches) {
      updateSummitShot();
    }

    for (const peak of peaks) {
      const box = peak.getBoundingClientRect();
      if (preferences.matches || box.bottom < 0 || box.top > window.innerHeight) continue;
      const position = clamp((window.innerHeight - box.top) / (window.innerHeight + box.height));
      peak.style.setProperty('--peak-offset', `${(position - .5) * 96}px`);
      peak.style.setProperty('--peak-scale', (1.035 + .105 * position).toFixed(3));
      peak.style.setProperty('--poster-tilt', `${(position - .5) * -8}deg`);
      peak.style.setProperty('--poster-lift', `${(position - .5) * -72}px`);
      const poster = peak.querySelector('.peak-poster');
      if (!poster) continue;
      const posterTop = poster.getBoundingClientRect().top;
      const reveal = clamp((window.innerHeight * 1.04 - posterTop) / (window.innerHeight * .35));
      // At most a small cropped edge is carried into the shot, so the project artwork stays usable.
      peak.style.setProperty('--poster-clip', `${(1 - reveal) * 21}%`);
    }
  }

  function updateTrail(bar, heroBounds) {
    const pageTop = main.getBoundingClientRect().top;
    const arrivalLine = Math.min(innerHeight * .62, bar + Math.max(204, innerHeight * .36));
    const positions = stops.map(({ label }) => label.getBoundingClientRect().top - pageTop);
    const atEnd = scrollY + innerHeight >= root.scrollHeight - 12;
    const current = atEnd ? stops.length - 1 : positions.findLastIndex(y => y + pageTop <= arrivalLine);
    guide.setLocation(current < 0 ? 'top' : stops[current].node.id);
    stops.forEach(({ label, reached }, index) => {
      reached.hidden = index !== current;
      label.toggleAttribute('data-current', index === current);
    });

    const waypoints = [Math.max(0, heroBounds.height - 125), ...positions];
    const width = main.clientWidth;
    const edge = narrowTrail.matches ? 20 : Math.max(34, (width - 1240) / 2);
    const side = i => i % 2 ? edge : width - edge;
    // Cross the landscape immediately before each chapter's content starts.
    const bands = stops.map(({label, node}, i) => {
      const panel = label.closest('.about-layout, .work-header, .peak-layout, .contact-closing');
      const firstInk = panel.getBoundingClientRect().top - pageTop + parseFloat(getComputedStyle(panel).paddingTop);
      const ceiling = Math.max(waypoints[i], node.getBoundingClientRect().top - pageTop);
      const end = Math.min(positions[i] - 46, firstInk - 42);
      return {end, start: Math.max(ceiling - 22, end - Math.min(340, width * .48))};
    });
    const geometry = [width, ...waypoints, ...bands.flatMap(b => [b.start, b.end])].map(Math.round).join(',');
    if (geometry !== trailGeometry) {
      trailGeometry = geometry;
      let path = `M ${side(0)} ${waypoints[0]}`;
      for (const [i, band] of bands.entries()) {
        const x = side(i), dest = side(i + 1), dx = dest - x;
        const start = clamp(band.start, waypoints[i], waypoints[i + 1] - 4);
        const end = clamp(band.end, start + 2, waypoints[i + 1] - 1);
        // Vertical tangents ease the wagon onto and off a diagonal traverse.
        // Two radiused corners frame a long, gently sloping mountain pass.
        const depth = end - start;
        const corner = Math.min(Math.abs(dx) * .27, depth * .95);
        const direction = Math.sign(dx);
        const rise = depth * .34;
        path += ` V ${start} C ${x} ${start + rise * .62}, ${x + direction * corner * .36} ${start + rise * .8}, ${x + direction * corner} ${start + rise}`;
        path += ` L ${dest - direction * corner} ${end - rise}`;
        path += ` C ${dest - direction * corner * .36} ${end - rise * .8}, ${dest} ${end - rise * .62}, ${dest} ${end} V ${waypoints[i + 1]}`;
        road.setAttribute('d', path);
        stops[i].distance = road.getTotalLength();
        stops[i].crossStart = start;
        stops[i].crossEnd = end;
      }
      pins.replaceChildren(...positions.map((y, i) => {
        const pin = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        pin.setAttribute('cx', side(i + 1));
        pin.setAttribute('cy', y);
        pin.setAttribute('r', narrowTrail.matches ? 7 : 10);
        return pin;
      }));
    }
    [...pins.children].forEach((pin, i) => pin.toggleAttribute('data-current', i === current));
    const leg = Math.min(current + 1, stops.length - 1);
    const stop = stops[leg];
    const from = waypoints[leg], to = waypoints[leg + 1];
    const prior = leg ? stops[leg - 1].distance : 0;
    const hold = Math.min(52, (to - from) * .09);
    const fraction = clamp((arrivalLine - pageTop - from - hold) / Math.max(1, to - from - hold * 2));
    const y = from + (to - from) * fraction;
    const crossLength = stop.distance - prior - (stop.crossStart - from) - (to - stop.crossEnd);
    // Start steering before the bend fills the screen. Long traverses then
    // take enough wheel travel to read, even in a shallow chapter divider.
    const leadIn = Math.min(125, (stop.crossStart - from) * .35);
    const leadOut = Math.min(100, (to - stop.crossEnd) * .35);
    const enter = stop.crossStart - leadIn, exit = stop.crossEnd + leadOut;
    const turnDistance = prior + stop.crossStart - from;
    let distance;
    if (y < enter) {
      distance = prior + (turnDistance - prior) * (y - from) / Math.max(1, enter - from);
    } else if (y <= exit) {
      const t = (y - enter) / Math.max(1, exit - enter);
      distance = turnDistance + crossLength * t * t * (3 - 2 * t);
    } else {
      distance = stop.distance - (to - stop.crossEnd) * (to - y) / Math.max(1, to - exit);
    }
    if (atEnd || current === stops.length - 1) distance = stop.distance;
    if (preferences.matches) distance = current < 0 ? 0 : stops[current].distance;
    const point = road.getPointAtLength(distance);
    const ahead = road.getPointAtLength(Math.min(stop.distance, distance + 2));
    const behind = road.getPointAtLength(Math.max(0, distance - 2));
    const angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);
    car.style.transform = `translate(${point.x}px, ${point.y}px) translate(-50%, -50%) rotate(${angle}rad)`;
    car.toggleAttribute('data-parked', fraction === 0 || fraction === 1 || atEnd);

    const checkpointTops = checkpoints.map(({ target }) => target.getBoundingClientRect().top);
    const index = atEnd ? checkpoints.length - 1 : Math.max(0, checkpointTops.findLastIndex(top => top <= arrivalLine));
    const next = checkpointTops[index + 1];
    const legProgress = next === undefined ? 0 : clamp((arrivalLine - checkpointTops[index]) / Math.max(1, next - checkpointTops[index]));
    rail.style.setProperty('--journey-progress', `${100 * (index + legProgress) / (checkpoints.length - 1)}%`);
    checkpoints.forEach(({ link }, i) => {
      if (index === i) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    root.classList.toggle('show-journey', heroBounds.bottom <= innerHeight * .75);
    trail.hidden = false;
  }

  function updateSummitShot() {
    const timeline = summits.getBoundingClientRect();
    const viewport = window.innerHeight;
    if (timeline.bottom <= 0 || timeline.top >= viewport) return;

    if (!emberPeak) return;
    const transitionTop = emberPeak.getBoundingClientRect().top;
    const blend = clamp((viewport * .83 - transitionTop) / (viewport * .67));
    const ease = blend * blend * (3 - 2 * blend);
    const progress = clamp(-timeline.top / Math.max(1, timeline.height - viewport));
    const distance = clamp((viewport - timeline.top) / viewport);
    summits.style.setProperty('--summit-mix', ease.toFixed(3));
    summits.style.setProperty('--glacier-scale', (1.06 + .25 * progress).toFixed(3));
    summits.style.setProperty('--ember-scale', (1.25 - .16 * ease + .06 * progress).toFixed(3));
    summits.style.setProperty('--glacier-x', `${progress * -34}px`);
    summits.style.setProperty('--ember-x', `${(1 - ease) * 32}px`);
    summits.style.setProperty('--shot-y', `${(distance - .5) * -25}px`);
  }

  function step(now) {
    frame = null;
    const bounds = hero.getBoundingClientRect();
    if (scrolled) {
      updateSections(bounds);
      scrolled = false;
    }

    if (visible && !preferences.matches) {
      const exit = clamp(-bounds.top, 0, bounds.height);
      cameraX += (pointerX - cameraX) * .08;
      cameraY += (pointerY - cameraY) * .08;
      hero.style.setProperty('--camera-x', `${cameraX.toFixed(2)}px`);
      hero.style.setProperty('--camera-y', `${(cameraY + exit * .14).toFixed(2)}px`);
      hero.style.setProperty('--exit-zoom', (1 + .22 * exit / bounds.height).toFixed(3));

      if (!lastTick || now - lastTick > 31) {
        if (lastTick) snowClock += Math.min(.07, (now - lastTick) / 1000);
        drawWeather();
        lastTick = now;
      }
      schedule();
    } else {
      lastTick = 0;
    }
  }

  function schedule() {
    if (frame === null && !document.hidden) frame = requestAnimationFrame(step);
  }

  function syncPreference() {
    const reduced = preferences.matches;
    root.classList.toggle('motion-enabled', !reduced);
    root.classList.toggle('motion-running', !reduced);
    nameReveal.setEnabled(!reduced);

    if (reduced) {
      hero.removeAttribute('style');
      peaks.forEach((peak) => peak.removeAttribute('style'));
      summits.removeAttribute('style');
      if (ctx) ctx.clearRect(0, 0, sceneWidth, sceneHeight);
    }
    scrolled = true;
    schedule();
  }

  const watchHero = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    scrolled = true;
    schedule();
  });

  const arrivals = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.toggleAttribute('data-in-view', entry.isIntersecting);
      if (entry.intersectionRatio >= .17 && !preferences.matches) {
        entry.target.setAttribute('data-arrived', '');
      }
    }
  }, { threshold: [0, .17] });

  preferences.addEventListener('change', syncPreference);

  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    pointerX = (event.clientX / window.innerWidth - .5) * -31;
    pointerY = (event.clientY / window.innerHeight - .5) * -20;
  });
  hero.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; });
  document.addEventListener('visibilitychange', () => {
    schedule();
  });
  window.addEventListener('resize', () => { scrolled = true; schedule(); });
  window.addEventListener('scroll', () => { scrolled = true; schedule(); }, { passive: true });

  watchHero.observe(hero);
  peaks.forEach((peak) => arrivals.observe(peak));
  document.querySelectorAll('.editorial-heading, .about-portrait, [data-landscape]').forEach((element) => arrivals.observe(element));
  new ResizeObserver(resizeWeather).observe(hero);
  new ResizeObserver(() => { scrolled = true; schedule(); }).observe(main);
  syncPreference();

  // Re-align direct links after the summit layout initializes.
  const initialHash = location.hash;
  const initialTarget = document.getElementById(initialHash.slice(1));
  if (initialTarget) {
    requestAnimationFrame(() => {
      if (location.hash === initialHash) initialTarget.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }

  if (!preferences.matches && scrollY < 30) nameReveal.play();
}

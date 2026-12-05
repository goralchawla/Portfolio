import { setupNameReveal } from './intro.js?v=journey';
import { setupTrailGuide } from './guide.js?v=windscreen';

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
  const stops = [...main.querySelectorAll('[data-trail-arrival]')].map(label => ({
    label,
    node: label.closest('article, section'),
    reached: label.querySelector('.trail-reached'),
  }));
  const rail = document.querySelector('.journey-rail');
  const checkpoints = [...rail.querySelectorAll('a')].map(link => ({
    link, target: document.getElementById(link.hash.slice(1)),
  }));
  const drives = stops.map(({ node }) => {
    const approach = document.createElement('div');
    approach.className = 'drive-approach';
    approach.setAttribute('aria-hidden', 'true');
    approach.style.setProperty('--destination', `url("${node.dataset.approach}")`);
    approach.innerHTML = `<div class="drive-camera"><div class="drive-world"></div>
      <svg class="drive-asphalt" viewBox="0 0 1000 400" preserveAspectRatio="none">
        <path fill="#79796d" d="M488 6 Q554 16 501 37 T583 116 Q742 182 1010 400 H-100 Q86 255 345 141 T493 60 Q453 39 488 23 T488 6Z"/>
        <path fill="#384244" d="M488 6 Q550 16 498 37 T575 116 Q730 184 982 400 H-74 Q104 255 351 143 T496 60 Q456 39 490 23 T488 6Z"/>
        <path class="drive-stripe" pathLength="100" d="M488 6 Q552 16 495 37 T526 104 Q600 154 463 400" fill="none" stroke="#d3bd8f" stroke-width="3" stroke-dasharray="3 5"/>
      </svg><div class="drive-interior"></div></div>`;
    node.before(approach);
    return approach;
  });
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

    const active = [about, work, contact].filter((section) => section.getBoundingClientRect().top < bar + focusLine).at(-1);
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

    if (!preferences.matches) {
      for (const drive of drives) {
        const rect = drive.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > innerHeight) continue;
        const t = clamp(-rect.top / Math.max(1, rect.height - drive.firstElementChild.offsetHeight));
        const exit = clamp((t - .32) / .68);
        const ease = exit * exit * (3 - 2 * exit);
        drive.style.setProperty('--exit', ease);
        drive.style.setProperty('--drive', t);
      }
    }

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

import { setupNameReveal } from './intro.js?v=hero-controls';
import { setupTrailGuide } from './guide.js';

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
  const map = document.querySelector('.expedition-map');
  const route = document.querySelector('[data-map-path]');
  const routeCar = document.querySelector('[data-map-car]');
  const driveStage = document.querySelector('[data-drive-stage]');
  const drivePin = document.querySelector('[data-drive-pin]');
  const driveMeter = document.querySelector('[data-drive-meter]');
  const drivePreview = document.querySelector('[data-drive-preview]');
  const driveCaption = document.querySelector('[data-drive-caption]');
  const driveLocation = document.querySelector('[data-drive-location]');
  const briefingTitle = document.querySelector('[data-drive-title]');
  const briefingDetail = document.querySelector('[data-drive-detail]');
  const landscapes = [about, contact];
  const rail = document.querySelector('.journey-rail');
  const routeStops = [...rail.querySelectorAll('a[href^="#"]')].flatMap(link => {
    const node = document.getElementById(link.hash.slice(1));
    const title = link.dataset.stopTitle || link.textContent.trim();
    return node ? [{ node, link, title, description: link.dataset.stopDescription || '' }] : [];
  });
  const road = document.querySelector('.alpine-road');
  const vehicle = road.querySelector('[data-road-vehicle]');
  const bend = road.querySelector('#pass-bend');
  // Index the repeating bend by vertical distance, so the tyres follow its centre.
  const bendLength = bend.getTotalLength();
  const bendSamples = Array.from({ length: 451 }, (_, i) => bend.getPointAtLength(bendLength * i / 450));
  const roadCentres = Array.from({ length: 451 }, (_, y) => {
    const next = bendSamples.findIndex(point => point.y >= y);
    if (next < 1) return 30;
    const a = bendSamples[next - 1], b = bendSamples[next];
    return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y);
  });
  const wideRoad = matchMedia('(min-width: 72rem)');
  const routeSegments = Math.max(1, routeStops.length - 1);
  const emberPeak = document.querySelector('#processlens');
  const rideDuration = 11_000;
  const destinationLinks = [...map.querySelectorAll('.map-destinations a')];
  const slider = document.querySelector('[data-route-slider]');
  const ride = document.querySelector('[data-ride]');
  const rideLabel = document.querySelector('[data-ride-label]');
  const pauseButton = document.querySelector('[data-motion-switch]');
  const pauseLabel = document.querySelector('[data-motion-label]');
  const canvas = document.querySelector('[data-weather]');
  const ctx = canvas.getContext('2d');
  const preferences = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));

  const routeLength = route.getTotalLength();
  const routePoints = Array.from({ length: 121 }, (_, i) => route.getPointAtLength(i / 120 * routeLength));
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
  let paused = false;
  let visible = true;
  let driveVisible = false;
  let pointerX = 0;
  let pointerY = 0;
  let cameraX = 0;
  let cameraY = 0;
  let routeValue = 0;
  let tour = null;
  let scrolled = false;
  let snowClock = 0;
  let lastTick = 0;
  let drive = null;
  let briefingId = -1;
  let previousMeter = -1;

  function renderRoute(value) {
    routeValue = clamp(value);
    const segment = routeValue * 120;
    const index = Math.floor(segment);
    const point = routePoints[index];
    const next = routePoints[Math.min(index + 1, 120)];
    const fraction = segment - index;
    const x = point.x + (next.x - point.x) * fraction;
    const y = point.y + (next.y - point.y) * fraction;
    const ahead = routePoints[Math.min(index + 3, 120)];
    const behind = routePoints[Math.max(index - 2, 0)];
    const angle = clamp(Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180 / Math.PI, -25, 25);

    routeCar.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(1)})`);
    map.style.setProperty('--route-left', 1 - routeValue);
    const percent = Math.round(routeValue * 100);
    slider.value = percent;
    if (percent !== previousMeter) {
      driveMeter.textContent = `${percent}%`;
      previousMeter = percent;
    }
    if (drive && driveVisible) drive(routeValue, routeValue === 0 || routeValue === 1);

    const id = Math.min(routeStops.length - 1, Math.floor(routeValue * routeSegments + .001));
    if (id !== briefingId) {
      briefingId = id;
      const { node, title, description } = routeStops[id];
      for (const link of destinationLinks) {
        if (link.hash === `#${node.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
      driveLocation.textContent = title;
      briefingTitle.textContent = title;
      briefingDetail.textContent = description;
    }

    if (!paused && !preferences.matches) {
      driveStage.style.setProperty('--glacier-frame', clamp(1 - Math.abs(routeValue - .40) / .065) * .30);
      driveStage.style.setProperty('--ember-frame', clamp(1 - Math.abs(routeValue - .60) / .065) * .30);
    }
  }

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
      if (!paused && !preferences.matches) drawWeather();
    }
    scrolled = true;
    schedule();
  }

  function updateSections(bounds) {
    const bar = header.offsetHeight;
    const focusLine = window.innerHeight * .44;
    header.classList.toggle('is-scrolled', bounds.bottom <= bar + 30);
    hero.classList.toggle('hero-outside', bounds.bottom <= 0);
    root.classList.add('show-journey');

    const railLine = bar + Math.min(window.innerHeight * .26, 142);
    const positions = routeStops.map(({ node }) => node.getBoundingClientRect().top);
    const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 20;
    const currentIndex = atEnd ? positions.length - 1 : Math.max(0, positions.findLastIndex(top => top <= railLine));
    guide.setLocation(routeStops[currentIndex].node.id);
    const next = positions[currentIndex + 1];
    const segmentProgress = next === undefined ? 0 : clamp((railLine - positions[currentIndex]) / Math.max(1, next - positions[currentIndex]));
    const scrollProgress = clamp((currentIndex + segmentProgress) / routeSegments);
    rail.style.setProperty('--journey-progress', `${scrollProgress * 100}%`);
    if (wideRoad.matches && !paused && !preferences.matches) {
      const roadBounds = road.getBoundingClientRect();
      const sightline = innerHeight * (.34 + .28 * scrollProgress);
      const y = Math.round(clamp(sightline - roadBounds.top, 0, roadBounds.height - 20));
      const sample = y % 450;
      const slope = (roadCentres[(sample + 1) % 450] - roadCentres[(sample + 449) % 450]) / 2;
      vehicle.setAttribute('transform', `translate(${roadCentres[sample]} ${y}) rotate(${-Math.atan(slope) * 180 / Math.PI})`);
    }
    routeStops.forEach(({ link }, i) => {
      if (i === currentIndex) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    if (!paused && !preferences.matches) {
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

    if (!paused && !preferences.matches) {
      updateSummitShot();
    }

    for (const peak of peaks) {
      const box = peak.getBoundingClientRect();
      if (paused || preferences.matches || box.bottom < 0 || box.top > window.innerHeight) continue;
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
    const runway = map.offsetHeight - drivePin.offsetHeight;
    if (runway < 2) return scrollProgress;
    return clamp((bar - map.getBoundingClientRect().top) / runway);
  }

  function updateSummitShot() {
    if (!summits || !emberPeak) return;
    const timeline = summits.getBoundingClientRect();
    const viewport = window.innerHeight;
    if (timeline.bottom <= 0 || timeline.top >= viewport) return;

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
      const progress = updateSections(bounds);
      if (!tour && !paused && !preferences.matches) renderRoute(progress);
      scrolled = false;
    }

    if ((visible || (driveVisible && tour)) && !paused && !preferences.matches) {
      const exit = clamp(-bounds.top, 0, bounds.height);
      if (visible) {
        cameraX += (pointerX - cameraX) * .08;
        cameraY += (pointerY - cameraY) * .08;
        hero.style.setProperty('--camera-x', `${cameraX.toFixed(2)}px`);
        hero.style.setProperty('--camera-y', `${(cameraY + exit * .14).toFixed(2)}px`);
        hero.style.setProperty('--exit-zoom', (1 + .22 * exit / bounds.height).toFixed(3));
      }

      if (tour && now >= tour.start) {
        const progress = clamp((now - tour.start) / rideDuration);
        const eased = progress * progress * (3 - 2 * progress);
        renderRoute(tour.from + (1 - tour.from) * eased);
        if (progress === 1) stopTour();
      }

      if (visible && (!lastTick || now - lastTick > 31)) {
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

  function stopTour() {
    tour = null;
    rideLabel.textContent = 'Ride the route';
    ride.querySelector('[aria-hidden]').textContent = '▶';
  }

  function playRoute() {
    if (preferences.matches) {
      renderRoute(1);
      return;
    }
    if (paused) toggleMotion();
    map.scrollIntoView({ block: 'start', behavior: 'instant' });
    if (routeValue > .99) renderRoute(0);
    tour = { start: performance.now(), from: routeValue };
    rideLabel.textContent = 'Stop ride';
    ride.querySelector('[aria-hidden]').textContent = '■';
    schedule();
  }

  function syncPreference() {
    const reduced = preferences.matches;
    root.classList.toggle('motion-enabled', !reduced);
    root.classList.toggle('motion-running', !reduced && !paused);
    root.classList.toggle('motion-paused', !reduced && paused);
    if (pauseButton) pauseButton.hidden = reduced;
    nameReveal.setEnabled(!reduced && !paused);
    ride.hidden = reduced;
    driveMeter.hidden = reduced;
    if (pauseLabel) pauseLabel.textContent = paused ? 'Resume motion' : 'Pause motion';

    if (reduced) {
      stopTour();
      hero.removeAttribute('style');
      driveStage.removeAttribute('style');
      peaks.forEach((peak) => peak.removeAttribute('style'));
      summits?.removeAttribute('style');
      if (ctx) ctx.clearRect(0, 0, sceneWidth, sceneHeight);
      renderRoute(1);
    }
    scrolled = true;
    schedule();
  }

  function toggleMotion() {
    paused = !paused;
    if (paused) {
      stopTour();
    }
    syncPreference();
  }

  const watchHero = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    scrolled = true;
    schedule();
  });

  const watchDrive = new IntersectionObserver(([entry]) => {
    driveVisible = entry.isIntersecting;
    if (!driveVisible) stopTour();
    else if (drive) drive(routeValue, true);
    schedule();
  });

  const arrivals = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.toggleAttribute('data-in-view', entry.isIntersecting);
      if (entry.intersectionRatio >= .17 && !paused && !preferences.matches) {
        entry.target.setAttribute('data-arrived', '');
      }
    }
  }, { threshold: [0, .17] });

  ride.hidden = false;
  document.querySelector('[data-scrub-wrap]').hidden = false;

  ride.addEventListener('click', () => {
    if (tour) stopTour();
    else {
      renderRoute(0);
      playRoute();
    }
  });
  function seek(value) {
    stopTour();
    renderRoute(value);
    if (drive) drive(routeValue, true);
  }
  slider.addEventListener('input', () => seek(Number(slider.value) / 100));
  pauseButton?.addEventListener('click', toggleMotion);
  preferences.addEventListener('change', syncPreference);

  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    pointerX = (event.clientX / window.innerWidth - .5) * -31;
    pointerY = (event.clientY / window.innerHeight - .5) * -20;
  });
  hero.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; });
  document.addEventListener('visibilitychange', () => {
    if (tour && document.hidden) stopTour();
    schedule();
  });
  window.addEventListener('scroll', () => { scrolled = true; schedule(); }, { passive: true });
  window.addEventListener('wheel', stopTour, { passive: true });
  window.addEventListener('touchmove', stopTour, { passive: true });

  watchHero.observe(hero);
  watchDrive.observe(driveStage);
  peaks.forEach((peak) => arrivals.observe(peak));
  document.querySelectorAll('.editorial-heading, .about-portrait, [data-landscape]').forEach((element) => arrivals.observe(element));
  new ResizeObserver(resizeWeather).observe(hero);
  syncPreference();

  // The pinned drive adds height after first paint. Re-align direct section links once it is in place.
  const initialHash = location.hash;
  const initialTarget = document.getElementById(initialHash.slice(1));
  if (initialTarget) {
    requestAnimationFrame(() => {
      if (location.hash === initialHash) initialTarget.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }

  const preloadDrive = new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    const gpu = document.createElement('canvas').getContext('webgl2');
    if (!gpu) return;
    gpu.getExtension('WEBGL_lose_context')?.loseContext();
    import('./drive.js').then(({ mountDrive }) => {
      drive = mountDrive(drivePreview, seek);
      driveStage.setAttribute('data-ready', '');
      driveCaption.hidden = false;
      if (driveVisible) drive(routeValue, true);
    }).catch(() => {
      // Keep the SVG route and all controls available if WebGL initialization fails.
    });
  }, { rootMargin: '240px 0px' });
  preloadDrive.observe(driveStage);
  if (!preferences.matches && scrollY < 30) {
    renderRoute(0);
    nameReveal.play();
  }
}

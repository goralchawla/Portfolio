import { setupNameReveal } from './intro.js?v=hero-controls';
import { setupTrailGuide } from './guide.js?v=field-journal';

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
  const rail = document.querySelector('.journey-rail');
  const routeStops = [...rail.querySelectorAll('a[href^="#"]')].flatMap(link => {
    const node = document.getElementById(link.hash.slice(1));
    return node ? [{ node, link }] : [];
  });
  const panorama = document.querySelector('.pass-panorama');
  const ascent = panorama.querySelector('[data-ascent]');
  const car = panorama.querySelector('[data-ascent-car]');
  const body = car.querySelector('[data-car-body]');
  const shadow = car.querySelector('[data-car-shadow]');
  const length = ascent.getTotalLength();
  // Project the road and its landscape together, keeping the SUV at its own aspect ratio.
  const terrain = panorama.querySelector('[data-pass-terrain]');
  const riseScale = 1.32;
  const terrainHeight = terrain.height.baseVal.value * riseScale;
  terrain.setAttribute('transform', `scale(1 ${riseScale})`);
  const climbAngle = 20 * Math.PI / 180;

  // Average orientation along the road, so a tight bend changes the steering
  // gradually while the wheels stay on the original path in either direction.
  const sampleCount = Math.ceil(length * 2);
  const poses = Array.from({ length: sampleCount + 1 }, (_, i) => {
    const distance = length * i / sampleCount;
    const before = ascent.getPointAtLength(Math.max(0, distance - 2));
    const after = ascent.getPointAtLength(Math.min(length, distance + 2));
    const dx = after.x - before.x;
    const rise = Math.max(0, before.y - after.y) * riseScale;
    const slope = Math.atan2(rise, Math.abs(dx));
    // Let the nose settle into each switchback as the car turns away from the camera.
    const grade = slope / climbAngle;
    const pitch = -Math.cos(slope) * Math.sign(dx) * slope / (1 + grade ** 8) ** (1 / 8);
    const forward = dx * Math.cos(pitch) - rise * Math.sin(pitch);
    const receding = -rise * Math.cos(pitch) - dx * Math.sin(pitch);
    // Keep the heading on the uphill half-circle across both sides of a turn.
    const yaw = Math.atan2(Math.min(0, receding) / .45, -forward);
    return { pitch, yaw };
  });

  function drivePass(progress) {
    const point = ascent.getPointAtLength(length * progress);
    const roadY = point.y * riseScale;
    const center = progress * sampleCount;
    const radius = 18;
    let pitch = 0;
    let yaw = 0;
    let total = 0;
    for (let i = Math.ceil(center - radius); i <= center + radius; i++) {
      const pose = poses[clamp(i, 0, sampleCount)];
      const weight = 1 + Math.cos(Math.PI * (i - center) / radius);
      pitch += pose.pitch * weight;
      yaw += pose.yaw * weight;
      total += weight;
    }
    pitch /= total;
    yaw /= total;
    const frames = 96;
    const tile = (Math.round(yaw * frames / (2 * Math.PI)) + frames) % frames;
    body.setAttribute('viewBox', `${(tile % 12) * 144} ${Math.floor(tile / 12) * 144} 144 144`);
    shadow.setAttribute('transform', `rotate(${Math.atan2(.45 * Math.sin(yaw), -Math.cos(yaw)) * 180 / Math.PI})`);
    const depth = 1.08 - .75 * progress;
    car.setAttribute('transform', `translate(${point.x} ${roadY}) rotate(${pitch * 180 / Math.PI}) scale(${depth})`);

    const w = panorama.clientWidth, h = panorama.clientHeight;
    // Leave room for the sunset before tracking in toward the first bend.
    const zoom = w < 680 ? 1.12 + .74 * progress : 1.01 + .85 * progress;
    const scale = Math.max(w / 600, h / 337) * zoom;
    const cameraX = clamp(point.x - w / scale * (w < 680 ? .55 : .78), 0, 600 - w / scale);
    const entry = clamp(progress / .22);
    const easedEntry = entry * entry * (3 - 2 * entry);
    const framing = w < 680 ? .74 - .40 * easedEntry : .86 - .30 * easedEntry;
    const cameraY = clamp(roadY - h / scale * framing, 0, terrainHeight - h / scale);
    panorama.setAttribute('viewBox', `${cameraX} ${cameraY} ${w / scale} ${h / scale}`);
  }
  const routeSegments = Math.max(1, routeStops.length - 1);
  rail.style.setProperty('--stop-count', routeStops.length);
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
  let targetProgress = 0;
  let driveProgress;
  let lastDriveFrame;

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
    scrolled = true;
    schedule();
  }

  function updateSections(bounds) {
    const bar = header.offsetHeight;
    hero.classList.toggle('hero-outside', bounds.bottom <= 0);
    root.classList.add('show-journey');

    const railLine = bar + Math.min(window.innerHeight * .26, 142);
    // The work heading and its shortcuts introduce the first project stop.
    const positions = routeStops.map(({ node }) => {
      const start = node === peaks[0] ? work : node;
      return start.getBoundingClientRect().top;
    });
    const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 20;
    const currentIndex = atEnd ? positions.length - 1 : Math.max(0, positions.findLastIndex(top => top <= railLine));
    guide.setLocation(routeStops[currentIndex].node.id);
    const next = positions[currentIndex + 1];
    const segmentProgress = next === undefined ? 0 : clamp((railLine - positions[currentIndex]) / Math.max(1, next - positions[currentIndex]));
    const scrollProgress = clamp((currentIndex + segmentProgress) / routeSegments);
    rail.style.setProperty('--journey-progress', `${scrollProgress * 100}%`);
    targetProgress = preferences.matches ? .12 : clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight));
    routeStops.forEach(({ link }, i) => {
      if (i === currentIndex) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    if (!preferences.matches) {
      for (const chapter of landscapes) {
        const { top, bottom, height } = chapter.getBoundingClientRect();
        if (top >= innerHeight || bottom <= 0) continue;
        const progress = clamp((innerHeight - top) / (innerHeight + height));
        chapter.style.setProperty('--landscape-shift', `${(progress - .5) * 100}px`);
      }
    }

    const currentStop = routeStops[currentIndex].node;
    const active = currentStop.closest('section');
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
    const refreshDrive = scrolled;
    if (scrolled) {
      updateSections(bounds);
      scrolled = false;
    }

    if (refreshDrive || driveProgress !== targetProgress) {
      if (driveProgress === undefined || preferences.matches) {
        driveProgress = targetProgress;
      } else {
        const elapsed = lastDriveFrame === undefined ? 16 : Math.min(now - lastDriveFrame, 48);
        driveProgress += (targetProgress - driveProgress) * -Math.expm1(-elapsed / 110);
        if (Math.abs(targetProgress - driveProgress) < .00008) driveProgress = targetProgress;
      }
      drivePass(driveProgress);
      lastDriveFrame = driveProgress === targetProgress ? undefined : now;
      if (driveProgress !== targetProgress) schedule();
    }

    if (visible && !preferences.matches) {
      const exit = clamp(-bounds.top, 0, bounds.height);
      if (visible) {
        cameraX += (pointerX - cameraX) * .08;
        cameraY += (pointerY - cameraY) * .08;
        hero.style.setProperty('--camera-x', `${cameraX.toFixed(2)}px`);
        hero.style.setProperty('--camera-y', `${(cameraY + exit * .14).toFixed(2)}px`);
        hero.style.setProperty('--exit-zoom', (1 + .22 * exit / bounds.height).toFixed(3));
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

  function syncPreference() {
    const reduced = preferences.matches;
    root.classList.toggle('motion-enabled', !reduced);
    root.classList.toggle('motion-running', !reduced);
    nameReveal.setEnabled(!reduced);

    if (reduced) {
      hero.removeAttribute('style');
      peaks.forEach((peak) => peak.removeAttribute('style'));
      summits?.removeAttribute('style');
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
  window.addEventListener('scroll', () => { scrolled = true; schedule(); }, { passive: true });

  watchHero.observe(hero);
  peaks.forEach((peak) => arrivals.observe(peak));
  document.querySelectorAll('.editorial-heading, .about-portrait, [data-landscape]').forEach((element) => arrivals.observe(element));
  new ResizeObserver(resizeWeather).observe(hero);
  syncPreference();

  if (!preferences.matches && scrollY < 30) {
    nameReveal.play();
  }
}

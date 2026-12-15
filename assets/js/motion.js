import { setupNameReveal } from './intro.js?v=summit-notes';
import { setupTrailGuide } from './guide.js?v=summit-notes';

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

  const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));

  // Sample once. The car, camera and light use the same distance along the road.
  const samples = Math.ceil(length * 2);
  const points = Array.from({ length: samples + 1 }, (_, i) => {
    const point = ascent.getPointAtLength(length * i / samples);
    return { x: point.x, y: point.y * riseScale };
  });
  const headings = points.map((_, index) => {
    const a = points[Math.max(0, index - 3)];
    const b = points[Math.min(samples, index + 3)];
    const dx = b.x - a.x;
    const up = Math.max(0, a.y - b.y);
    const slope = Math.atan2(up, Math.abs(dx));
    const pitch = -Math.cos(slope) * Math.sign(dx) * slope / (1 + (slope / climbAngle) ** 8) ** (1 / 8);
    // Remove the grade before choosing which side of the vehicle faces the camera.
    const forward = dx * Math.cos(pitch) - up * Math.sin(pitch);
    const receding = -up * Math.cos(pitch) - dx * Math.sin(pitch);
    return { pitch, yaw: Math.atan2(Math.min(-1e-6, receding) / .45, -forward) };
  });

  // A short cosine window keeps the steering continuous through tight turns.
  const radius = 20;
  const poses = points.map((point, index) => {
    let pitch = 0, yaw = 0;
    for (let offset = 1 - radius; offset < radius; offset++) {
      const angle = headings[clamp(index + offset, 0, samples)];
      const weight = (1 + Math.cos(Math.PI * offset / radius)) / (2 * radius);
      pitch += angle.pitch * weight;
      yaw += angle.yaw * weight;
    }
    return { ...point, pitch, yaw, time: 0 };
  });
  // Give hairpins more scroll distance so the SUV slows into the bend.
  for (let i = 1; i <= samples; i++) {
    const a = poses[i - 1], b = poses[i];
    // Budget separately for steering and pitch. Otherwise the nose can snap
    // across the apex even when forward travel is already slow.
    const steer = 9 * (b.yaw - a.yaw);
    const tilt = 28 * (b.pitch - a.pitch);
    b.time = a.time + Math.hypot(b.x - a.x, b.y - a.y, steer, tilt);
  }
  const narrow = matchMedia('(width < 44rem)');
  const light = car.querySelector('[data-light]');
  const mix = (a, b, amount) => a + (b - a) * amount;
  const ease = value => value * value * (3 - 2 * value);
  let lastTile = -1;
  let shownPitch;
  let aligning = false;
  const maxPitchStep = 8 * Math.PI / 180;

  function drivePass(progress) {
    const time = progress * poses[samples].time;
    let start = 0, end = samples;
    while (end - start > 1) {
      const mid = (start + end) >> 1;
      if (poses[mid].time <= time) start = mid;
      else end = mid;
    }
    const a = poses[start], b = poses[end];
    const amount = (time - a.time) / (b.time - a.time);
    const x = mix(a.x, b.x, amount), y = mix(a.y, b.y, amount);
    const pitch = mix(a.pitch, b.pitch, amount), yaw = mix(a.yaw, b.yaw, amount);
    // Limit a single visible jump after a dropped frame or a fast trackpad flick.
    // Keep the wheel contact point on the road as the body settles.
    if (shownPitch === undefined || preferences.matches) shownPitch = pitch;
    shownPitch = clamp(pitch, shownPitch - maxPitchStep, shownPitch + maxPitchStep);
    aligning = shownPitch !== pitch;
    const frames = 96;
    const tile = (Math.round(yaw * frames / (2 * Math.PI)) + frames) % frames;
    if (lastTile !== tile) {
      body.setAttribute('viewBox', `${(tile % 12) * 144} ${Math.floor(tile / 12) * 144} 144 144`);
      lastTile = tile;
    }
    const heading = Math.atan2(.45 * Math.sin(yaw), -Math.cos(yaw));
    const foreshortening = Math.hypot(Math.cos(yaw), .52 * Math.sin(yaw));
    shadow.setAttribute('transform', `rotate(${heading * 180 / Math.PI}) scale(${foreshortening} 1)`);
    light.setAttribute('opacity', .35 + .65 * foreshortening);
    const depth = 1.08 - .71 * (start + amount) / samples;
    car.setAttribute('transform', `translate(${x} ${y}) rotate(${shownPitch * 180 / Math.PI}) scale(${depth})`);

    const w = panorama.clientWidth, h = panorama.clientHeight;
    if (!w || !h) return;
    const entry = ease(clamp(progress / .22));
    const finish = ease(clamp((progress - .73) / .14));
    const zoom = narrow.matches ? 1.12 + .74 * progress : 1.01 + .85 * progress;
    const scale = Math.max(w / 600, h / 337) * zoom;
    const cameraX = clamp(x - w / scale * (narrow.matches ? .55 : .78), 0, 600 - w / scale);
    // On phones keep the car between the work shortcuts and the first heading.
    const roadLine = clamp(.39 * h, 244, .44 * h) / h;
    const framing = narrow.matches
      ? mix(mix(.74, roadLine, entry), h < 640 ? .225 : .255, finish)
      : .86 - .30 * entry;
    const cameraY = clamp(y - h / scale * framing, 0, terrainHeight - h / scale);
    panorama.setAttribute('viewBox', `${cameraX} ${cameraY} ${w / scale} ${h / scale}`);
  }
  const routeSegments = Math.max(1, routeStops.length - 1);
  rail.style.setProperty('--stop-count', routeStops.length);
  const canvas = document.querySelector('[data-weather]');
  const ctx = canvas.getContext('2d');
  const preferences = matchMedia('(prefers-reduced-motion: reduce)');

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
  let snowClock = 0;
  let scrolled = true;
  let lastTick = 0;
  let targetProgress = 0;
  let driveProgress;
  let lastDriveFrame;
  let driveVelocity = 0;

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
    const progressLine = currentIndex === 0 ? 0 : bar + 16;
    const segmentProgress = next === undefined ? 0 : clamp((progressLine - positions[currentIndex]) / Math.max(1, next - positions[currentIndex]));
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

    for (const peak of peaks) {
      const box = peak.getBoundingClientRect();
      if (preferences.matches || box.bottom < 0 || box.top > window.innerHeight) continue;
      const position = clamp((window.innerHeight - box.top) / (window.innerHeight + box.height));
      peak.style.setProperty('--peak-offset', `${(position - .5) * 96}px`);
      peak.style.setProperty('--peak-scale', (1.035 + .105 * position).toFixed(3));
      peak.style.setProperty('--poster-tilt', `${(position - .5) * -8}deg`);
      peak.style.setProperty('--poster-lift', `${(position - .5) * -24}px`);
    }
  }

  function step(now) {
    frame = null;
    const refreshDrive = scrolled;
    if (scrolled) {
      updateSections(hero.getBoundingClientRect());
      scrolled = false;
    }

    if (refreshDrive || aligning || driveProgress !== targetProgress) {
      if (driveProgress === undefined || preferences.matches) {
        driveProgress = targetProgress;
        driveVelocity = 0;
      } else {
        const elapsed = lastDriveFrame === undefined ? 16 : Math.min(now - lastDriveFrame, 48);
        // Critically damped follow, using elapsed time instead of frame count.
        const delta = driveProgress - targetProgress;
        const omega = 1 / 66;
        const decay = Math.exp(-elapsed * omega);
        const velocity = driveVelocity + omega * delta;
        driveProgress = clamp(targetProgress + (delta + velocity * elapsed) * decay);
        driveVelocity = (driveVelocity - omega * velocity * elapsed) * decay;
        if (Math.abs(targetProgress - driveProgress) < .00008) {
          driveProgress = targetProgress;
          driveVelocity = 0;
        }
      }
      drivePass(driveProgress);
      lastDriveFrame = driveProgress === targetProgress ? undefined : now;
      if (aligning || driveProgress !== targetProgress) schedule();
    }

    if (visible && !preferences.matches) {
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
      landscapes.forEach(chapter => chapter.style.removeProperty('--landscape-shift'));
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

  document.addEventListener('visibilitychange', () => {
    schedule();
  });
  window.addEventListener('scroll', () => { scrolled = true; schedule(); }, { passive: true });

  watchHero.observe(hero);
  peaks.forEach((peak) => arrivals.observe(peak));
  document.querySelectorAll('.editorial-heading, .about-portrait, [data-landscape]').forEach((element) => arrivals.observe(element));
  const layoutObserver = new ResizeObserver(resizeWeather);
  layoutObserver.observe(hero);
  layoutObserver.observe(panorama);
  syncPreference();

  if (!preferences.matches && scrollY < 30) {
    nameReveal.play();
  }
}

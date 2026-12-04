const root = document.documentElement;
const header = document.querySelector('.site-header');
const hero = document.querySelector('.hero');
const corridor = document.querySelector('[data-tyre-corridor]');
const trail = document.querySelector('[data-tyre-path]');
const wheel = document.querySelector('[data-tyre]');
const motionSwitch = document.querySelector('[data-motion-switch]');
const motionLabel = document.querySelector('[data-motion-label]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const sections = [...document.querySelectorAll('main > section[id]')];
const links = [...header.querySelectorAll('.site-nav a')];

let paused = false;
let frame = null;
let journey = [];

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

function measureTrail() {
  const svg = trail.ownerSVGElement.getBoundingClientRect();
  const scaleX = svg.width / 900;
  const scaleY = svg.height / 260;
  const pathLength = trail.getTotalLength();
  const steps = 80;
  let distance = 0;

  journey = [];
  for (let i = 0; i <= steps; i += 1) {
    const point = trail.getPointAtLength(pathLength * i / steps);
    const x = point.x * scaleX;
    const y = point.y * scaleY;
    const previous = journey.at(-1);
    if (previous) distance += Math.hypot(x - previous.x, y - previous.y);
    journey.push({ x, y, distance });
  }
}

function positionWheel(progress) {
  if (!journey.length) return;
  const index = progress * (journey.length - 1);
  const from = journey[Math.floor(index)];
  const to = journey[Math.ceil(index)];
  const fraction = index % 1;
  const x = from.x + (to.x - from.x) * fraction;
  const y = from.y + (to.y - from.y) * fraction;
  const distance = from.distance + (to.distance - from.distance) * fraction;
  const angle = -distance / (Math.PI * wheel.offsetWidth) * 360;

  corridor.style.setProperty('--tyre-x', `${x}px`);
  corridor.style.setProperty('--tyre-y', `${y}px`);
  corridor.style.setProperty('--tyre-angle', `${angle}deg`);
  corridor.style.setProperty('--trail-offset', 1 - progress);
}

function update() {
  frame = null;

  const heroBounds = hero.getBoundingClientRect();
  const headerHeight = header.offsetHeight;
  header.classList.toggle('is-scrolled', heroBounds.bottom <= headerHeight * 2);
  hero.classList.toggle('hero-outside', heroBounds.bottom <= 0);

  const readingLine = headerHeight + window.innerHeight * .26;
  const current = sections.filter((section) => section.getBoundingClientRect().top <= readingLine).at(-1);
  links.forEach((link) => {
    if (current && link.hash === `#${current.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });

  if (paused || reducedMotion.matches) return;
  if (heroBounds.bottom > 0) {
    const exit = clamp(-heroBounds.top, 0, heroBounds.height);
    hero.style.setProperty('--hero-offset', `${exit * .14}px`);
    hero.style.setProperty('--air-offset', `${exit * .34}px`);
  }

  const bounds = corridor.getBoundingClientRect();
  const movement = window.innerHeight * .92 - bounds.top;
  const progress = clamp(movement / (window.innerHeight * .70 + bounds.height * .30), 0, 1);
  corridor.style.setProperty('--valley-offset', `${clamp(movement * .06 - 15, -25, 29)}px`);
  positionWheel(progress);
}

function scheduleUpdate() {
  if (frame === null) frame = requestAnimationFrame(update);
}

function syncPreference() {
  const enabled = !paused && !reducedMotion.matches;
  root.classList.toggle('motion-running', enabled);
  root.classList.toggle('motion-paused', paused && !reducedMotion.matches);
  motionSwitch.hidden = reducedMotion.matches;
  motionLabel.textContent = paused ? 'Resume motion' : 'Pause motion';

  if (reducedMotion.matches) {
    hero.removeAttribute('style');
    corridor.removeAttribute('style');
  }
  scheduleUpdate();
}

if (hero && corridor && trail && wheel && motionSwitch && motionLabel) {
  measureTrail();
  syncPreference();

  if (!reducedMotion.matches) {
    hero.classList.add('is-opening');
    window.setTimeout(() => hero.classList.remove('is-opening'), 900);
  }

  motionSwitch.addEventListener('click', () => {
    paused = !paused;
    syncPreference();
  });
  reducedMotion.addEventListener('change', syncPreference);
  new ResizeObserver(() => {
    measureTrail();
    scheduleUpdate();
  }).observe(trail.ownerSVGElement);
  window.addEventListener('scroll', scheduleUpdate, { passive: true });

  const arrivals = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      if (!paused && !reducedMotion.matches) target.setAttribute('data-arrived', '');
      arrivals.unobserve(target);
    }
  }, { threshold: .20 });
  document.querySelectorAll('[data-stop]').forEach((stop) => arrivals.observe(stop));
}

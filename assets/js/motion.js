// Scroll effects decorate content that is available in HTML from the first paint.
const hero = document.querySelector('.hero');
const route = document.querySelector('[data-route]');
const ridges = document.querySelectorAll('.ridge');
const stops = document.querySelectorAll('[data-stop]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let frame = null;

function updateMotion() {
  frame = null;

  if (reducedMotion.matches) {
    route.style.removeProperty('--route-progress');
    ridges.forEach((ridge) => ridge.style.removeProperty('--ridge-shift'));
    stops.forEach((stop) => stop.removeAttribute('data-active'));
    return;
  }

  const heroBounds = hero.getBoundingClientRect();
  const routeBounds = route.getBoundingClientRect();
  const activationLine = window.innerHeight * 0.72;
  const routeProgress = Math.min(1, Math.max(0, (activationLine - routeBounds.top) / routeBounds.height));
  const heroOffset = Math.min(48, Math.max(0, -heroBounds.top * 0.12));

  route.style.setProperty('--route-progress', routeProgress);
  ridges.forEach((ridge, index) => {
    ridge.style.setProperty('--ridge-shift', `${heroOffset / (index + 1)}px`);
  });
  stops.forEach((stop) => {
    stop.toggleAttribute('data-active', stop.getBoundingClientRect().top <= activationLine);
  });
}

function scheduleMotion() {
  if (frame === null) frame = window.requestAnimationFrame(updateMotion);
}

if (hero && route) {
  window.addEventListener('scroll', scheduleMotion, { passive: true });
  window.addEventListener('resize', scheduleMotion);
  reducedMotion.addEventListener('change', scheduleMotion);
  scheduleMotion();
}

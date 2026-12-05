const links = [...document.querySelectorAll('.trek-route a')];
const stops = links.map(link => document.getElementById(link.hash.slice(1)));
let scheduled = false;

function updateRoute() {
  scheduled = false;
  const line = window.innerHeight * .4;
  const atSummit = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const current = atSummit ? stops.length - 1 : stops.findLastIndex(stop => stop.getBoundingClientRect().top <= line);
  links.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function scheduleUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateRoute);
}
window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', scheduleUpdate);
updateRoute();

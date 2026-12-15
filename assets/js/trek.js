const links = [...document.querySelectorAll('.trek-route a')];
const stops = links.map(link => document.getElementById(link.hash.slice(1)));
const masthead = document.querySelector('.case-masthead');
const clamp = value => Math.min(1, Math.max(0, value));
let scheduled = false;

function updateRoute() {
  scheduled = false;
  const line = window.innerHeight * .4;
  const atSummit = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const positions = stops.map(stop => stop.getBoundingClientRect());
  const current = atSummit ? stops.length - 1 : positions.findLastIndex(rect => rect.top <= line);
  const trailLength = positions.at(-1).top - positions[0].top;
  const climb = atSummit ? 1 : clamp((line - positions[0].top) / Math.max(1, trailLength));
  document.body.style.setProperty('--climb', climb.toFixed(4));
  const heroProgress = clamp(-masthead.getBoundingClientRect().top / masthead.offsetHeight);
  masthead.style.setProperty('--ascent', heroProgress.toFixed(4));
  document.body.style.setProperty('--read', clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(4));
  links.forEach((link, index) => {
    const rect = positions[index];
    const fraction = atSummit ? 1 : clamp((line - rect.top) / Math.max(1, rect.height));
    link.style.setProperty('--leg', fraction.toFixed(4));
    stops[index].toggleAttribute('data-current', index === current);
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

const arrivals = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.setAttribute('data-arrived', '');
    arrivals.unobserve(entry.target);
  }
}, { threshold: .12 });
document.querySelectorAll('.trek-stage, .flow-step, .contribution-list li').forEach(item => arrivals.observe(item));

// With no script, each screenshot remains an ordinary link to its full-size image.
const preview = document.querySelector('.preview');
if (preview) {
  const frames = [...preview.querySelectorAll('[data-view]')];
  const options = preview.querySelector('.preview-options');
  const viewer = document.querySelector('.image-viewer');
  const buttons = frames.map((frame, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = frame.dataset.view;
    button.addEventListener('click', () => select(index));
    options.append(button);
    return button;
  });

  function select(index) {
    frames.forEach((frame, i) => {
      frame.hidden = index !== i;
      buttons[i].setAttribute('aria-pressed', String(i === index));
    });
  }
  select(0);
  options.hidden = buttons.length < 2;
  // The static layout stacks the images. Recalculate after the preview collapses.
  scheduleUpdate();
  new ResizeObserver(scheduleUpdate).observe(masthead);

  if (viewer?.showModal) {
    const zoom = viewer.querySelector('[data-zoom]');
    const scroll = viewer.querySelector('.viewer-scroll');
    function magnify(active) {
      zoom.setAttribute('aria-pressed', String(active));
      zoom.textContent = active ? 'Fit image' : 'Zoom in';
      scroll.classList.toggle('magnified', active);
      scroll.scrollTo(0, 0);
    }
    zoom.addEventListener('click', () => magnify(!scroll.classList.contains('magnified')));
    viewer.addEventListener('click', event => {
      if (event.target === viewer) viewer.close();
    });
    for (const frame of frames) {
      const link = frame.querySelector('a');
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        viewer.querySelector('#viewer-label').textContent = frame.dataset.view;
        scroll.replaceChildren(link.querySelector('img').cloneNode());
        viewer.showModal();
        magnify(false);
      });
    }
  }
}

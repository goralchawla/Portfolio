export function setupNameReveal(hero) {
  const title = hero.querySelector('.hero-title');
  const heading = hero.querySelector('#name');
  const car = hero.querySelector('.intro-car');
  const replay = hero.querySelector('[data-intro-replay]');
  const rows = [...heading.querySelectorAll('.name-line')];
  const name = rows.map(row => row.textContent.trim()).join(' ');
  const glyphs = [];
  let timer = null;
  let enabled = false;
  let prepared = false;

  function prepare() {
    if (prepared) return;
    prepared = true;
    heading.setAttribute('aria-label', name);

    rows.forEach((row, line) => {
      const text = row.textContent.trim();
      row.setAttribute('aria-hidden', 'true');
      row.replaceChildren(...Array.from(text, letter => {
        const glyph = document.createElement('span');
        const face = document.createElement('span');
        glyph.className = 'name-glyph';
        glyph.dataset.letter = letter;
        face.className = 'name-face';
        face.textContent = letter;
        glyph.append(face);
        glyphs.push({ glyph, line });
        return glyph;
      }));
    });
  }

  function stop() {
    window.clearTimeout(timer);
    timer = null;
    hero.classList.remove('is-opening');
  }

  function play() {
    if (!enabled) return;
    prepare();
    stop();

    const track = title.getBoundingClientRect();
    const run = Math.max(0, track.width - car.getBoundingClientRect().width);
    title.style.setProperty('--intro-run', `${run}px`);

    for (const { glyph, line } of glyphs) {
      const bounds = glyph.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (bounds.left + bounds.width / 2 - track.left) / track.width));
      glyph.style.setProperty('--glyph-delay', `${Math.round(110 + ratio * 1300 + line * 105)}ms`);
    }

    // Measuring the elements after removing the class gives replays a fresh animation timeline.
    hero.classList.add('is-opening');
    timer = window.setTimeout(stop, 2240);
  }

  function setEnabled(allowMotion) {
    enabled = allowMotion;
    if (replay) replay.hidden = !allowMotion;
    if (!allowMotion) stop();
  }

  replay?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    play();
  });
  return { play, setEnabled };
}

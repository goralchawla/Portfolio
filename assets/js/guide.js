const dispatches = {
  top: {
    place: 'Base camp',
    message: 'Start at the Field Journal, then explore the two project peaks.',
    next: ['about', 'Visit the Field Journal'],
  },
  'pseudo-connect': {
    place: 'Glacier Peak',
    message: 'At the first stop, Pseudo Connect lets students ask course questions under an alias. Ember Peak is up next.',
    next: ['processlens', 'Go to Ember Peak'],
  },
  processlens: {
    place: 'Ember Peak',
    message: 'Look for the four merged pull requests in the ProcessLens case study. They trace the workspace redesign and live data integration.',
    next: ['contact', 'Go to the overlook'],
  },
  about: {
    place: 'The ridge',
    message: 'Read about my work and the tools I use, then head to Glacier Peak for the first project.',
    next: ['pseudo-connect', 'Go to Glacier Peak'],
  },
  contact: {
    place: 'The overlook',
    message: 'You made it to the overlook. Stay in touch on LinkedIn, or see what I’m working on through GitHub and LeetCode.',
    next: ['top', 'Return to base camp'],
  },
};

export function setupTrailGuide() {
  const dialog = document.querySelector('#trail-guide');
  if (!dialog?.showModal) return { setLocation() {} };

  const locationLabel = dialog.querySelector('[data-guide-location]');
  const message = dialog.querySelector('[data-guide-message]');
  const next = dialog.querySelector('[data-guide-next]');
  const tally = dialog.querySelector('[data-guide-tally]');
  const toast = document.querySelector('[data-guide-toast]');
  const triggers = [...document.querySelectorAll('[data-guide-open]')];
  const stamps = [...dialog.querySelectorAll('[data-guide-stamp]')];
  const stampIds = stamps.map(stamp => stamp.dataset.guideStamp);
  const storageKey = 'goral-trail-passport-v1';
  const visited = new Set();
  let locationId;
  let opener;
  let toastTimer;
  let toastScrollY;
  let pendingDestination;

  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '[]');
    for (const id of stampIds) {
      if (Array.isArray(saved) && saved.includes(id)) visited.add(id);
    }
  } catch {
    // Stamps still work for this page when browser storage is unavailable.
  }

  function renderPassport() {
    for (const stamp of stamps) {
      const collected = visited.has(stamp.dataset.guideStamp);
      stamp.toggleAttribute('data-collected', collected);
      stamp.querySelector('.passport-state').textContent = collected ? 'Stamped' : 'Visit';
    }
    tally.textContent = `${visited.size} of ${stampIds.length} stamped`;
  }

  function setLocation(id) {
    if (id === locationId) {
      // Clear the arrival message once the visitor scrolls on to read the section.
      if (toast.textContent && Math.abs(window.scrollY - toastScrollY) > 48) {
        clearTimeout(toastTimer);
        toast.textContent = '';
      }
      return;
    }
    if (!Object.hasOwn(dispatches, id)) return;
    const wasOnRoute = locationId !== undefined;
    locationId = id;
    const dispatch = dispatches[id];
    if (wasOnRoute) {
      clearTimeout(toastTimer);
      toast.textContent = '';
      // Skip intermediate stops when a visitor quickly scrolls across chapters.
      toastTimer = setTimeout(() => {
        toastScrollY = window.scrollY;
        toast.textContent = `${dispatch.place} reached`;
        toastTimer = setTimeout(() => { toast.textContent = ''; }, 2600);
      }, 180);
    }
    locationLabel.textContent = dispatch.place;
    message.textContent = dispatch.message;
    next.href = `#${dispatch.next[0]}`;
    next.firstChild.textContent = `${dispatch.next[1]} `;
  }

  function awardStamp(id) {
    if (visited.has(id)) return;
    visited.add(id);
    renderPassport();
    try {
      sessionStorage.setItem(storageKey, JSON.stringify([...visited]));
    } catch {
      // Stamps continue to work without storage.
    }

  }

  triggers.forEach(trigger => {
    trigger.hidden = false;
    trigger.addEventListener('click', () => {
      opener = trigger;
      dialog.showModal();
    });
  });

  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      dialog.close();
      return;
    }

    const link = event.target.closest('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const destination = document.getElementById(link.hash.slice(1));
    if (!destination) return;
    event.preventDefault();
    pendingDestination = { destination, hash: link.hash };
    dialog.close();
  });

  dialog.addEventListener('close', () => {
    if (!pendingDestination) {
      opener?.focus({ preventScroll: true });
      return;
    }

    const { destination, hash } = pendingDestination;
    pendingDestination = undefined;
    if (location.hash !== hash) history.pushState(null, '', hash);
    destination.scrollIntoView({ block: 'start', behavior: 'instant' });
    const heading = destination.querySelector('h1, h2, h3');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    setLocation(destination.id);
  });

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .42) awardStamp(entry.target.id);
    }
  }, { threshold: .42 });

  for (const id of stampIds) observer.observe(document.getElementById(id));
  renderPassport();
  setLocation('top');
  return { setLocation };
}

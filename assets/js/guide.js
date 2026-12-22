const dispatches = {
  top: {
    place: 'Base camp',
    message: 'Start at the Field Journal, then explore three project stops along the mountain road.',
    next: ['about', 'Visit the Field Journal'],
  },
  'pseudo-connect': {
    place: 'Glacier Peak',
    message: 'Compare one Java question across the student, teacher and admin screens in Pseudo Connect.',
    next: ['processlens', 'Go to Ember Peak'],
  },
  processlens: {
    place: 'Ember Peak',
    message: 'Compare two workbooks in ProcessLens, then explore my four merged pull requests.',
    next: ['firstping', 'Continue to Pine Pass'],
  },
  firstping: {
    place: 'Pine Pass',
    message: 'FirstPing brings supported Greenhouse and Lever openings in India into one searchable feed, with tools to save and track roles.',
    next: ['contact', 'Go to the overlook'],
  },
  about: {
    place: 'The ridge',
    message: 'See the tools I use, then head to Glacier Peak for my campus Q&A project.',
    next: ['pseudo-connect', 'Go to Glacier Peak'],
  },
  contact: {
    place: 'The overlook',
    message: 'Message me on LinkedIn or visit my GitHub and LeetCode profiles.',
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
  let clearTimer;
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

  function hideArrival() {
    toast.removeAttribute('data-visible');
    clearTimer = setTimeout(() => { toast.textContent = ''; }, 210);
  }

  function queueArrival(place) {
    // Let the last stop win during a fast scroll. Small scrolls within the
    // same section should neither dismiss nor prolong the reading time.
    clearTimeout(toastTimer);
    clearTimeout(clearTimer);
    if (toast.textContent) hideArrival();
    toastTimer = setTimeout(() => {
      toast.textContent = `${place} reached`;
      toast.setAttribute('data-visible', '');
      toastTimer = setTimeout(hideArrival, 1550);
    }, 260);
  }

  function setLocation(id) {
    if (id === locationId || !Object.hasOwn(dispatches, id)) return;
    const wasOnRoute = locationId !== undefined;
    locationId = id;
    const dispatch = dispatches[id];
    if (wasOnRoute) queueArrival(dispatch.place);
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

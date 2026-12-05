const dispatches = {
  top: {
    place: 'Base camp',
    message: 'Ready to hit the road? The drive leads to two mountain stops, each with a project to explore.',
    next: ['route', 'Start the drive'],
  },
  route: {
    place: 'The climb',
    message: 'Scroll to steer through the mountain pass. Look for the blue beacon at Glacier Peak, our first project stop.',
    next: ['pseudo-connect', 'Go to Glacier Peak'],
  },
  'pseudo-connect': {
    place: 'Glacier Peak',
    message: 'At the first stop, Pseudo Connect lets students ask course questions under an alias. Ember Peak is up next.',
    next: ['processlens', 'Go to Ember Peak'],
  },
  processlens: {
    place: 'Ember Peak',
    message: 'Look for the four merged pull requests in the ProcessLens case study. They trace the workspace redesign and live data integration.',
    next: ['about', 'Meet the developer'],
  },
  about: {
    place: 'The ridge',
    message: 'This is where you can see the tools behind the journey. The overlook has links to my code and profiles.',
    next: ['contact', 'Go to the overlook'],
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
    if (id === locationId || !Object.hasOwn(dispatches, id)) return;
    locationId = id;
    const dispatch = dispatches[id];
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

    toast.textContent = visited.size === stampIds.length
      ? 'Both summit stamps collected'
      : `${dispatches[id].place} stamped`;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.textContent = ''; }, 2900);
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

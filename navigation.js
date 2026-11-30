// Native fragments: https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-margin-top
// Disclosure navigation: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation-hybrid/
(() => {
  'use strict';
  const header = document.querySelector('.site-head');
  const nav = document.getElementById('nav');
  if (!header || !nav) return;
  const root = document.documentElement;
  const toggle = header.querySelector('.nav-toggle');
  const compact = matchMedia('(max-width: 960px)');
  let frame = 0;
  let firstRender = true;
  let height = 0;
  root.classList.add('js-navigation');

  function closeMenu(returnFocus = false) {
    nav.classList.remove('is-open');
    toggle?.setAttribute('aria-expanded', 'false');
    if (returnFocus) toggle?.focus();
  }
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) closeMenu(true);
  });
  document.addEventListener('click', (event) => {
    if (!header.contains(event.target)) closeMenu();
  });
  header.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) closeMenu();
  });
  compact.addEventListener('change', () => closeMenu());

  function measureHeader() {
    const next = Math.ceil(header.getBoundingClientRect().height);
    if (next !== height) {
      height = next;
      root.style.setProperty('--header-height', `${height}px`);
    }
  }
  new ResizeObserver(measureHeader).observe(header);
  measureHeader();

  function hashTarget() {
    if (!location.hash) return null;
    try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); }
    catch (_) { return null; }
  }
  function focusTarget(target) {
    if (!target) return;
    const heading = target.matches('main') ? target : target.querySelector('h1, h2') || target;
    // Native fragment navigation owns history and scrolling. Focus follows without a second scroll.
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }
  function alignInitialHash() {
    measureHeader();
    const target = hashTarget();
    if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
    scheduleActive();
  }
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    closeMenu();
    // Do not preventDefault: the browser keeps fragment URLs, Back/Forward, and modified clicks intact.
    requestAnimationFrame(() => { focusTarget(hashTarget()); scheduleActive(); });
  });
  addEventListener('hashchange', () => { closeMenu(); focusTarget(hashTarget()); scheduleActive(); });

  function updateActive() {
    frame = 0;
    const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
    const line = height + 32;
    let current = null;
    links.forEach((link) => {
      const target = document.getElementById(link.hash.slice(1));
      if (target && target.getBoundingClientRect().top <= line) current = link;
    });
    links.forEach((link) => {
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function scheduleActive() {
    if (!frame) frame = requestAnimationFrame(updateActive);
  }
  addEventListener('scroll', scheduleActive, { passive: true });
  addEventListener('resize', scheduleActive, { passive: true });
  addEventListener('pageshow', scheduleActive);
  document.addEventListener('site:rendered', () => {
    measureHeader();
    scheduleActive();
    if (firstRender) {
      firstRender = false;
      requestAnimationFrame(alignInitialHash);
    }
  });
  if (document.fonts?.ready) document.fonts.ready.then(() => {
    measureHeader();
    // Only settle initial fragments; never move a visitor who has started navigating.
    if (!userInteracted) alignInitialHash();
  });
  let userInteracted = false;
  ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach((type) => {
    addEventListener(type, () => { userInteracted = true; }, { once: true, passive: true });
  });

  window.siteNavigation = {
    capturePosition() {
      const sections = Array.from(document.querySelectorAll('main section[id]'));
      const line = height + 20;
      const section = sections.filter((el) => el.getBoundingClientRect().top <= line).pop() || sections[0];
      if (!section) return null;
      return { id: section.id, ratio: (line - section.getBoundingClientRect().top) / section.offsetHeight };
    },
    restorePosition(position) {
      if (!position) return;
      requestAnimationFrame(() => {
        measureHeader();
        const section = document.getElementById(position.id);
        if (section) window.scrollTo({ top: scrollY + section.getBoundingClientRect().top + position.ratio * section.offsetHeight - height - 20, behavior: 'instant' });
        scheduleActive();
      });
    },
  };
  scheduleActive();
})();

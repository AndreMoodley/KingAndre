const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Hero slideshow: crossfades every few seconds, pausable, and still when reduced motion is on. */
(() => {
  const stage = document.querySelector('.stage');
  if (!stage) return;
  const slides = [...stage.querySelectorAll('.slide')];
  const dots = [...stage.querySelectorAll('.dots button')];
  const title = stage.querySelector('.stage-title');
  const pause = stage.querySelector('.pause');
  const ms = 6000;
  let i = 0, timer = null, paused = reduce;
  stage.style.setProperty('--slide-ms', ms + 'ms');

  function go(n) {
    slides[i].classList.remove('on');
    dots[i].removeAttribute('aria-current');
    i = (n + slides.length) % slides.length;
    slides[i].querySelector('img').loading = 'eager';
    slides[i].classList.add('on');
    dots[i].setAttribute('aria-current', 'true');
    title.textContent = slides[i].dataset.title;
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!paused && !document.hidden) timer = setTimeout(() => go(i + 1), ms);
  }
  function setPaused(p) {
    paused = p;
    stage.classList.toggle('paused', p);
    pause.textContent = p ? 'Play' : 'Pause';
    pause.setAttribute('aria-label', p ? 'Play slideshow' : 'Pause slideshow');
    if (!p) go(i); else clearTimeout(timer);
  }
  dots.forEach((d, n) => d.addEventListener('click', () => go(n)));
  pause.addEventListener('click', () => setPaused(!paused));
  document.addEventListener('visibilitychange', schedule);
  // Warm the next frames once the page has loaded.
  addEventListener('load', () => slides.forEach(s => (s.querySelector('img').loading = 'eager')));
  setPaused(paused);
})();

/* Sideways strip: arrow buttons, progress line and drag to scroll with a mouse. */
(() => {
  const strip = document.querySelector('.strip');
  if (!strip) return;
  const section = strip.closest('section');
  const prev = section.querySelector('.strip-nav .prev');
  const next = section.querySelector('.strip-nav .next');
  const bar = section.querySelector('.strip-progress span');
  const step = () => Math.max(strip.clientWidth * .7, 280);

  function update() {
    const max = strip.scrollWidth - strip.clientWidth;
    const p = max > 0 ? strip.scrollLeft / max : 1;
    bar.style.setProperty('--p', Math.max(strip.clientWidth / strip.scrollWidth, p).toFixed(3));
    prev.disabled = strip.scrollLeft < 4;
    next.disabled = strip.scrollLeft > max - 4;
  }
  prev.addEventListener('click', () => strip.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
  next.addEventListener('click', () => strip.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
  strip.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  addEventListener('load', update);
  update();

  let startX = 0, startLeft = 0, moved = false, down = false;
  strip.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; moved = false; startX = e.clientX; startLeft = strip.scrollLeft;
  });
  addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 6) { moved = true; strip.classList.add('dragging'); }
    if (moved) strip.scrollLeft = startLeft - dx;
  });
  addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    // Let the click that ends a drag fall on nothing, then restore links.
    setTimeout(() => strip.classList.remove('dragging'), 0);
  });
})();

/* Scroll reveal: photographs and headings rise in as they arrive. */
(() => {
  const items = [...document.querySelectorAll('.sectionhead, .gallery a, .strip a, #booking > *')];
  if (reduce || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  items.forEach(el => {
    const box = el.getBoundingClientRect();
    if (box.top < innerHeight && box.bottom > 0) return; // already on screen: leave it be
    el.classList.add('reveal');
    // Stagger neighbours in the same row a little.
    el.style.setProperty('--d', (Math.round(box.left / innerWidth * 3) * 0.08) + 's');
    io.observe(el);
  });
})();

/* Viewer: opens a photograph full screen, with arrows, keys and swipe within its own set. */
(() => {
  const dialog = document.querySelector('.viewer');
  const img = dialog.querySelector('img');
  const out = dialog.querySelector('output');
  let set = [], index = 0, label = '';

  function show(n, dir = 0) {
    index = (n + set.length) % set.length;
    const a = set[index];
    const apply = () => {
      img.src = a.href;
      img.alt = a.querySelector('img').alt;
      out.textContent = `${a.dataset.title}  ·  ${index + 1} of ${set.length}  ·  ${label}`;
      img.classList.remove('out');
    };
    if (dir && !reduce) { img.classList.add('out'); setTimeout(apply, 160); } else apply();
    // Fetch the neighbours so the next tap is instant.
    [index + 1, index - 1].forEach(k => { new Image().src = set[(k + set.length) % set.length].href; });
  }

  document.querySelectorAll('[data-group]').forEach(group => {
    const links = [...group.querySelectorAll('a[href]')];
    links.forEach((a, n) => a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      set = links; label = group.dataset.group;
      show(n);
      dialog.showModal();
    }));
  });

  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.prev').addEventListener('click', () => show(index - 1, -1));
  dialog.querySelector('.next').addEventListener('click', () => show(index + 1, 1));
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(index + 1, 1);
    if (e.key === 'ArrowLeft') show(index - 1, -1);
  });
  // Clicking the dark surround closes it.
  dialog.addEventListener('click', e => { if (e.target === dialog || e.target.tagName === 'FIGURE') dialog.close(); });

  let x0 = null, y0 = 0;
  dialog.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  dialog.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) show(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) dialog.close();
  });
})();

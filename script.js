// Theme: the site is a night poster by default; the toggle flips it to paper and remembers the choice.
// The saved choice is applied before paint by the inline script in <head>.
const root = document.documentElement;
const toggle = document.querySelector('.theme-toggle');
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = window.matchMedia('(hover: hover)').matches;

const currentTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

// The button names the theme you'd switch to, so its label is always an action.
const syncToggleLabel = () => {
  if (toggle) toggle.textContent = currentTheme() === 'dark' ? 'Light' : 'Dark';
};
if (toggle) {
  toggle.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked: choice lasts this visit */ }
    syncToggleLabel();
  });
}
syncToggleLabel();

const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Headline: split into words and letters so each letter can land on its own and hop under the mouse.
// Screen readers get the sentence from aria-label; the letters are hidden from them.
const headline = document.querySelector('.hero h1');
if (headline) {
  let i = 0;
  // Every letter gets its own colour, and sits a little off the line, like cut-out stickers.
  const inks = ['var(--orange)', '#2f6bff', '#ff5fb7', '#17b565', '#8a5cff', 'var(--fg)', '#e0a800'];
  const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const split = (node, into) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) {
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { into.append(' '); return; }
          const word = document.createElement('span');
          word.className = 'w';
          [...part].forEach((ch) => {
            const letter = document.createElement('span');
            letter.className = 'l';
            letter.textContent = ch;
            letter.style.setProperty('--i', i++);
            letter.style.setProperty('--tilt', (i % 2 ? 9 : -9) + 'deg');
            letter.style.setProperty('--lc', inks[(i * 3) % inks.length]);
            letter.style.setProperty('--dy', ((rnd(i + 50) - 0.5) * 0.11).toFixed(3) + 'em');
            letter.style.setProperty('--r', ((rnd(i + 90) - 0.5) * 10).toFixed(1) + 'deg');
            word.append(letter);
          });
          into.append(word);
        });
      } else {
        const copy = child.cloneNode(false);
        split(child, copy);
        into.append(copy);
      }
    });
  };
  const holder = document.createElement('span');
  holder.setAttribute('aria-hidden', 'true');
  split(headline, holder);
  headline.setAttribute('aria-label', headline.textContent.replace(/\s+/g, ' ').trim());
  headline.replaceChildren(holder);
  headline.classList.add('split');
}

// One scroll loop drives everything that follows the page: the back-to-top button,
// the stage lights dimming, the ticker speeding up, and the work panels stacking.
const toTop = document.querySelector('.to-top');
const lights = document.querySelector('.lights');
const follow = document.querySelector('.lights .follow');
const tickerAnim = (() => {
  const track = document.querySelector('.ticker-track');
  return track && track.getAnimations ? track.getAnimations()[0] : null;
})();
const panels = [...document.querySelectorAll('.panel')];

// A panel only sticks if the whole thing fits on screen; a taller one would hide its own bottom.
const fitPanels = () => {
  const wide = window.innerWidth >= 900 && !still;
  panels.forEach((p, n) => {
    p.style.setProperty('--n', n);
    p.classList.remove('stick');
    p.style.transform = '';
    p.style.filter = '';
    if (wide && p.offsetHeight <= window.innerHeight - 90) p.classList.add('stick');
  });
};

let lastY = window.scrollY, speed = 0, ticking = false;
const onFrame = () => {
  ticking = false;
  const y = window.scrollY, vh = window.innerHeight;
  if (toTop) toTop.classList.toggle('is-visible', y > vh * 0.8);
  if (lights) lights.style.setProperty('--lights', Math.max(0.32, 1 - y / (vh * 1.6)).toFixed(3));
  // Each stuck panel shrinks back a little as the next one slides over it.
  panels.forEach((p, n) => {
    const next = panels[n + 1];
    if (!next || !p.classList.contains('stick')) return;
    const a = p.getBoundingClientRect(), b = next.getBoundingClientRect();
    const covered = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height));
    p.style.transform = covered ? `scale(${(1 - covered * 0.05).toFixed(4)})` : '';
    p.style.filter = covered ? `brightness(${(1 - covered * 0.3).toFixed(3)})` : '';
  });
};
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  speed = y - lastY; lastY = y;
  if (tickerAnim && !still) {
    // Scroll down and the ticker runs faster; scroll up and it runs backwards. It eases back by itself.
    tickerAnim.playbackRate = Math.max(-6, Math.min(6, (speed < 0 ? -1 : 1) * (1 + Math.abs(speed) / 9)));
    clearTimeout(tickerAnim._t);
    tickerAnim._t = setTimeout(() => { tickerAnim.playbackRate = 1; }, 260);
  }
  if (!ticking) { ticking = true; requestAnimationFrame(onFrame); }
}, { passive: true });
window.addEventListener('resize', () => { fitPanels(); onFrame(); });
// Sizes settle once the wide typeface has loaded.
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fitPanels(); onFrame(); });
fitPanels();
onFrame();

// One stage light follows the pointer, a beat behind.
if (follow && canHover && !still) {
  let tx = window.innerWidth * 0.72, ty = window.innerHeight * 0.3, x = tx, y = ty, raf = 0;
  const step = () => {
    x += (tx - x) * 0.07; y += (ty - y) * 0.07;
    follow.style.setProperty('--x', x.toFixed(1) + 'px');
    follow.style.setProperty('--y', y.toFixed(1) + 'px');
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(step) : 0;
  };
  window.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
}

// The deck: each card leans toward the pointer.
if (canHover && !still) {
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 22).toFixed(2) + 'deg');
      card.style.setProperty('--rx', (((e.clientY - r.top) / r.height - 0.5) * -22).toFixed(2) + 'deg');
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--rx', '0deg');
    });
  });
}

// Things settle into place as they scroll into view: section names stretch wide, rows rise,
// the chart draws itself, the big number counts up, and the name at the bottom does the wave.
if (!still && 'IntersectionObserver' in window) {
  const countUp = (el) => {
    const end = parseInt(el.textContent, 10), t0 = performance.now();
    if (!end) return;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 1100);
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      io.unobserve(el);
      if (el.classList.contains('wordmark')) { el.classList.add('wave'); return; }
      el.classList.add('in');
      const n = el.querySelector && el.querySelector('[data-count]');
      if (n) countUp(n);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.sec-head h2, .stat, .figure, .setlist li, .outro, .entry, .piece, .about, .chapter, .contact .mail, .wordmark').forEach((el) => {
    // Anything already on screen at load stays put (except the wave, which is welcome any time).
    const onScreen = el.getBoundingClientRect().top < window.innerHeight;
    if (onScreen && !el.classList.contains('wordmark')) return;
    if (!el.classList.contains('wordmark')) el.classList.add('armed');
    io.observe(el);
  });
}

// The pill in the blue block types out a few true things, one after another.
const typer = document.querySelector('[data-typer]');
if (typer && !still) {
  const lines = typer.dataset.typer.split('|');
  let line = 0, len = lines[0].length, dir = -1;
  const tick = () => {
    const text = lines[line];
    let wait = dir < 0 ? 38 : 72;
    if (dir < 0 && len === 0) { line = (line + 1) % lines.length; dir = 1; wait = 320; }
    else if (dir > 0 && len === text.length) { dir = -1; wait = 1900; }
    else { len += dir; typer.textContent = lines[line].slice(0, len); }
    setTimeout(tick, wait);
  };
  setTimeout(tick, 2400);
}

// Strips of cards (the projects, the essays) turn slowly by themselves and faster as the page scrolls;
// cards wrap round the back. Hovering holds a strip still so a card can be read and clicked.
const spin = (strip, cards, pace) => {
  const n = cards.length, base = cards.map((_, k) => k - n / 2 + 0.5);
  let seen = false, held = false, last = 0, drift = 0, want = null;
  const turn = (t) => {
    if (!seen) return;
    const dt = Math.min(64, t - (last || t)); last = t;
    if (want !== null) {
      let need = (-base[want] - window.scrollY * pace - drift) % n;
      if (need < -n / 2) need += n; if (need >= n / 2) need -= n;
      drift += need * 0.1;
    } else if (!held) drift += dt * 0.00016;
    const off = drift + window.scrollY * pace;
    cards.forEach((card, k) => {
      let a = (base[k] + off) % n; if (a < -n / 2) a += n; if (a >= n / 2) a -= n;
      card.style.setProperty('--a', a.toFixed(3));
      card.style.zIndex = 100 - Math.round(Math.abs(a) * 4);
    });
    requestAnimationFrame(turn);
  };
  strip.addEventListener('pointerenter', () => { held = true; });
  strip.addEventListener('pointerleave', () => { held = false; });
  new IntersectionObserver((es) => {
    const now = es[0].isIntersecting;
    if (now && !seen) { seen = true; last = 0; requestAnimationFrame(turn); }
    seen = now;
  }).observe(strip);
  return (k) => { want = k; setTimeout(() => { want = null; }, 2600); };
};

const ribbon = document.querySelector('.ribbon');
if (ribbon && !still) spin(ribbon, [...ribbon.querySelectorAll('.rcard')], 0.0032);

// The projects: on a wide screen the row of cards becomes a turning roll. The pills up top bring a card to the front.
const roll = document.querySelector('.roll');
if (roll && !still && matchMedia('(min-width: 900px)').matches) {
  const own = [...roll.children];
  own.forEach((card) => {
    const copy = card.cloneNode(true);
    copy.removeAttribute('id'); copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('a').forEach((a) => { a.tabIndex = -1; });
    roll.append(copy);
  });
  roll.classList.add('spin');
  const bring = spin(roll, [...roll.children], 0.0016);
  document.querySelectorAll('.pills a[href^="#p-"]').forEach((pill) => pill.addEventListener('click', (e) => {
    const k = own.findIndex((card) => '#' + card.id === pill.getAttribute('href'));
    if (k < 0) return;
    e.preventDefault(); bring(k);
    roll.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
}

// The wall of the name bulges under the pointer: letters near it swell and push outwards, like a lens.
const wall = document.querySelector('.wall');
if (wall && !still && matchMedia('(hover: hover)').matches) {
  const rows = [...wall.querySelectorAll('p')].map((p) => {
    const text = p.textContent; p.textContent = '';
    const letters = [...text].map((ch) => { const b = document.createElement('b'); b.textContent = ch; p.append(b); return b; });
    return { p, letters, at: [] };
  });
  const measure = () => rows.forEach((r) => { r.at = r.letters.map((b) => [b.offsetLeft + b.offsetWidth / 2, b.offsetTop + b.offsetHeight / 2]); });
  measure(); addEventListener('resize', measure); document.fonts?.ready.then(measure);
  let px = 0, py = 0, over = false;
  const clear = (b) => { if (b.style.length) b.removeAttribute('style'); };
  const bulge = () => {
    if (!over) { rows.forEach((r) => r.letters.forEach(clear)); return; }
    const reach = Math.max(160, wall.clientWidth * 0.2);
    rows.forEach((r) => {
      const box = r.p.getBoundingClientRect();   // the rows slide, so read where each one is now
      r.letters.forEach((b, k) => {
        const dx = box.left + r.at[k][0] - px, dy = box.top + r.at[k][1] - py;
        if (Math.abs(dx) > reach || Math.abs(dy) > reach) return clear(b);
        const d = Math.hypot(dx, dy), f = d < reach ? Math.pow(1 - d / reach, 2) : 0;
        if (!f) return clear(b);
        b.style.setProperty('--s', (1 + f * 0.7).toFixed(3));
        b.style.setProperty('--px', (d ? dx / d * f * reach * 0.12 : 0).toFixed(1) + 'px');
        b.style.setProperty('--py', (d ? dy / d * f * reach * 0.14 : 0).toFixed(1) + 'px');
      });
    });
    requestAnimationFrame(bulge);
  };
  wall.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; if (!over) { over = true; requestAnimationFrame(bulge); } });
  wall.addEventListener('pointerleave', () => { over = false; requestAnimationFrame(bulge); });
}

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
if (headline && !still) {
  let i = 0;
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

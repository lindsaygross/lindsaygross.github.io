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
  // Once the letters have landed, a slow wave runs through them: each does the same small hop it does under the mouse.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const all = [...headline.querySelectorAll('.l')];
    all.forEach((l, k) => setTimeout(() => { l.classList.add('hop'); setTimeout(() => l.classList.remove('hop'), 420); }, 1400 + all.length * 24 + k * 90));
  }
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
// cards wrap round the back. Hovering holds a strip still, and it can be dragged or swiped sideways.
const spin = (strip, cards, pace) => {
  const n = cards.length, base = cards.map((_, k) => k - n / 2 + 0.5);
  if (still) pace = 0;
  let seen = false, held = false, last = 0, drift = 0, want = null, rest = 0;
  let down = null, moved = 0, fling = 0, seenAt = null, lastX = 0, lastT = 0;
  const b0 = base[0];
  const place = () => {
    const to = drift + window.scrollY * pace;
    seenAt = seenAt === null || still ? to : seenAt + (to - seenAt) * 0.22;   // eased, so it never jumps between frames
    const off = seenAt;
    cards.forEach((card, k) => {
      let a = (base[k] + off) % n; if (a < -n / 2) a += n; if (a >= n / 2) a -= n;
      card.style.setProperty('--a', a.toFixed(3));
      card.style.zIndex = 100 - Math.round(Math.abs(a) * 4);
    });
  };
  const turn = (t) => {
    if (!seen) return;
    const dt = Math.min(64, t - (last || t)); last = t;
    if (want !== null) {
      let need = (-base[want] - window.scrollY * pace - drift) % n;
      if (need < -n / 2) need += n; if (need >= n / 2) need -= n;
      drift += need * 0.1;
    } else if (down) { /* following the hand */ }
    else if (Math.abs(fling) > 0.0002) { drift += fling * dt; fling *= Math.pow(0.94, dt / 16.7); }   // a swipe carries on and slows down
    else if (t < rest) { const off = drift + window.scrollY * pace; drift += (Math.round(off - b0) + b0 - off) * 0.12; }   // then settles on a card
    else if (!still && !held) drift += dt * 0.00016;
    place();
    requestAnimationFrame(turn);
  };
  strip.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') held = true; });
  strip.addEventListener('pointerleave', () => { held = false; });
  strip.addEventListener('pointerdown', (e) => { down = { x: e.clientX, drift }; moved = 0; want = null; fling = 0; lastX = e.clientX; lastT = e.timeStamp; });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const step = (cards[0].offsetWidth || 200) * 0.9;
    moved = Math.abs(e.clientX - down.x);
    drift = down.drift + (e.clientX - down.x) / step;
    const gap = Math.max(1, e.timeStamp - lastT); fling = fling * 0.5 + ((e.clientX - lastX) / step / gap) * 0.5; lastX = e.clientX; lastT = e.timeStamp;
    if (!seen) place();
  });
  const lift = (e) => { if (down) { if (e.timeStamp - lastT > 90) fling = 0; fling = Math.max(-0.012, Math.min(0.012, fling)); down = null; rest = performance.now() + 4000; } };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  strip.addEventListener('click', (e) => { if (moved > 8) { e.preventDefault(); e.stopPropagation(); } }, true);
  strip.addEventListener('dragstart', (e) => e.preventDefault());
  // A sideways swipe on a trackpad, or shift plus the wheel, turns the strip. Up and down still scrolls the page.
  strip.addEventListener('wheel', (e) => {
    const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    if (Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
    e.preventDefault();
    want = null; rest = performance.now() + 4000;
    drift -= dx * (e.deltaMode ? 30 : 1) / ((cards[0].offsetWidth || 200) * 0.9);
    if (!seen) place();
  }, { passive: false });
  new IntersectionObserver((es) => {
    const now = es[0].isIntersecting;
    if (now && !seen) { seen = true; last = 0; requestAnimationFrame(turn); }
    seen = now;
  }).observe(strip);
  place();
  return (k) => { want = k; setTimeout(() => { want = null; }, 2600); };
};

const ribbon = document.querySelector('.ribbon');
if (ribbon) spin(ribbon, [...ribbon.querySelectorAll('.rcard')], 0.0032);

// The projects: a film roll. A long strip of small frames snakes towards you and curls into a roll at the far end;
// it eases along as the page scrolls and can be dragged. Pointing at a frame, or tapping it, zooms its card up beside the film; moving off the film or closing the card puts it back.
const roll = document.querySelector('.roll'), reelWrap = document.querySelector('.reel-wrap');
if (roll && reelWrap) {
  const reel = reelWrap.querySelector('.reel'), floor = reelWrap.querySelector('.reel-floor');
  const cards = [...roll.children];
  let active = 0;
  const small = matchMedia('(max-width: 599px)');   // on a phone the card sits under the film and one is always showing
  const count = document.createElement('span');
  const show = (k) => {
    active = (k + cards.length) % cards.length;
    cards.forEach((card, c) => card.classList.toggle('on', c === active));
    frames.forEach((f, c) => f.classList.toggle('on', c === active));
    if (small.matches && !autoing) drift = 5 - active - base();   // picked by hand on a phone: the film rolls to that project
    count.textContent = (active + 1) + ' / ' + cards.length;
  };
  // The project's card comes up over the film: while a frame is pointed at, or until closed once a frame is clicked.
  // It grows out of the frame it belongs to: the card's zoom starts from wherever that frame is on screen.
  const open = (k, from) => {
    const box = roll.getBoundingClientRect(), r = from ? from.getBoundingClientRect() : box;
    roll.style.setProperty('--ox', (r.left + r.width / 2 - box.left).toFixed(0) + 'px');
    roll.style.setProperty('--oy', (r.top + r.height / 2 - box.top).toFixed(0) + 'px');
    show(k); reelWrap.classList.add('peek');
  };
  const close = () => { if (small.matches) return; reelWrap.classList.remove('peek'); frames.forEach((f) => f.classList.remove('on')); };

  const N = 34, NEAR = 3.6, STRIP = 11, STEP = 82, SWAY = 150, R0 = 135, WIND = 15 / (2 * Math.PI), DROP = 300, TURN = 0.12, STAND = 0.9;
  // Only the first frames, one per card, are projects. The rest of the film is blank frames in the same colours, which is what the roll is wound from.
  const frames = Array.from({ length: N }, (_, i) => {
    const card = cards[i], f = document.createElement('div');
    f.className = card ? 'frame' : 'frame blank';
    f.style.setProperty('--c', cards[i % cards.length].style.getPropertyValue('--c'));
    if (card) {
      const no = document.createElement('span'), name = document.createElement('b');
      no.textContent = String(i + 1).padStart(2, '0'); name.textContent = card.querySelector('h3').textContent.trim();
      f.append(no, name);
      f.addEventListener('click', () => { if (moved < 8) open(i, f); });
    }
    floor.append(f);
    return f;
  });

  // Where a frame sits, u frames along from the near end. Nearest the viewer the strip tips over an edge and hangs
  // upright, so those frames face you and read straight; then it lies flat and sways; then it winds up into the roll.
  const yEnd = -(STRIP - NEAR) * STEP;
  const put = (f, u) => {
    let x, y, z = 0, rz = 0, rx = 0;
    if (u < NEAR) {
      const s = (NEAR - u) * STEP, bend = DROP * STAND, ph = Math.min(s / DROP, STAND), e = Math.max(0, s - bend);
      x = SWAY; y = DROP * Math.sin(ph) + e * Math.cos(STAND); z = -DROP * (1 - Math.cos(ph)) - e * Math.sin(STAND);
      rx = -ph; rz = TURN * ph / STAND;
    } else if (u <= STRIP) {
      const t = (u - NEAR) / (STRIP - NEAR);
      x = SWAY * Math.cos(Math.PI * t); y = -(u - NEAR) * STEP;
      rz = Math.atan2(-SWAY * Math.PI / (STRIP - NEAR) * Math.sin(Math.PI * t), STEP);
    } else {
      const s = (u - STRIP) * STEP, th = (R0 - Math.sqrt(Math.max(0, R0 * R0 - 2 * WIND * s))) / WIND, r = R0 - WIND * th;
      x = -SWAY + th * 2.2; y = yEnd - r * Math.sin(th); z = R0 - r * Math.cos(th); rx = -th;
    }
    f.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateZ(${rz.toFixed(3)}rad) rotateX(${rx.toFixed(3)}rad) translateZ(var(--lift, 0px)) scale(var(--pop, 1))`;
    f.style.opacity = Math.max(0, Math.min(1, u * 1.2, (N - 1 - u) * 0.8)).toFixed(2);
    f.classList.toggle('far', u > STRIP + 1);
  };

  // The projects always stay on the readable part of the strip. The film eases along as the section passes
  // through the window, sways a little on its own, and can be dragged, all within those limits.
  const LO = 0.2, HI = 12.8 - cards.length, RUN = 4.4;
  let seen = false, held = false, last = 0, drift = 0, shown = null, speed = 0, sway = 0, down = null, moved = 0;
  let ax = 1, ay = 0, a2 = 1, px = 0, py = 0, inside = false, armed = false, hot = null, since = 0, gest = 0, mode = '', auto = false, autoing = false, lastK = -1, wantK = -1, wantAt = 0;
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const base = () => {
    const box = reel.getBoundingClientRect();
    return 0.5 + lim((innerHeight - box.top) / (innerHeight + box.height), 0, 1) * (small.matches ? 6 : RUN);
  };
  // The film glides to where it should be rather than jumping there. What the hand adds (drift) is kept inside
  // the range the film can actually show, so it never has slack to take up before it moves again.
  const place = (snap) => {
    const b = base();
    drift = lim(drift, LO - b, HI - b);
    const to = lim(b + drift + (still ? 0 : 0.25 * Math.sin(sway)), LO, HI);
    if (snap || shown === null || still) { shown = to; speed = 0; }
    else { speed = (speed + (to - shown) * 0.12) * 0.66; shown += speed; }
    frames.forEach((f, i) => put(f, (((i + shown) % N) + N) % N));
  };
  // Size and centre the whole film inside its box, whatever the window, so the roll is never cut off.
  const fit = () => {
    let k = 1; floor.style.left = ''; floor.style.top = '';
    for (let pass = 0; pass < 4; pass++) {
      reel.style.setProperty('--k', k.toFixed(3)); place(true);
      const box = reel.getBoundingClientRect();
      let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
      frames.forEach((f) => {
        if (parseFloat(f.style.opacity || 1) < 0.35) return;
        const q = f.getBoundingClientRect();
        l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
      });
      if (r <= l || b <= t) return;
      const cs = getComputedStyle(floor);
      floor.style.left = (parseFloat(cs.left) + (box.left + box.right - l - r) / 2).toFixed(1) + 'px';
      floor.style.top = (parseFloat(cs.top) + (box.top + box.bottom - t - b) / 2).toFixed(1) + 'px';
      k = Math.max(0.3, Math.min(2.4, k * Math.min(box.width * 0.98 / (r - l), box.height * 0.97 / (b - t))));
    }
    reel.style.setProperty('--k', k.toFixed(3)); place(true);
    // Which way, and how far, the flat strip moves on screen per frame of travel: dragging follows the hand with it.
    const u = (i) => (((i + shown) % N) + N) % N;
    const mid = (u0) => frames.map((f, i) => [Math.abs(u(i) - u0), i]).sort((p, q) => p[0] - q[0])[0][1];
    const c = (i) => { const q = frames[i].getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; };
    const i1 = mid(5), i2 = mid(7), du = u(i2) - u(i1), p1 = c(i1), p2 = c(i2);
    if (du) { ax = (p2[0] - p1[0]) / du; ay = (p2[1] - p1[1]) / du; a2 = ax * ax + ay * ay || 1; }
  };
  const turn = (t) => {
    if (!seen) return;
    const dt = Math.min(64, t - (last || t)); last = t;
    if (!held && !down) sway += dt * 0.00045;
    place();
    // Which project the pointer is really on right now, checked every frame because the film moves under it.
    // It only counts once the pointer itself has moved, so scrolling the page past the film sets nothing off.
    let h = null;
    if (inside && armed && !down) {
      const el = document.elementFromPoint(px, py), f = el && el.closest ? el.closest('.frame') : null;
      if (f && !f.classList.contains('blank') && !f.classList.contains('far')) h = f;
    }
    if (h !== hot) { if (hot) hot.classList.remove('hot'); if (h) h.classList.add('hot'); hot = h; since = t; }
    if (hot && Math.abs(speed) < 0.004 && t - since > 240) {
      const k = frames.indexOf(hot);
      if (!(reelWrap.classList.contains('peek') && active === k)) open(k, hot);
      auto = false;
    }
    // Nobody pointing at the film: as the page scrolls through the section, the cards open by themselves, one
    // project after another, so someone who just scrolls down still sees them. Pointing at a frame takes over.
    // On a phone the film rolls with the page too, and the card under it steps through the projects as it goes.
    if (small.matches && !down) {
      const box = reelWrap.getBoundingClientRect();
      const k = lim(Math.floor((innerHeight * 0.45 - box.top) / (box.height - innerHeight * 0.1) * cards.length), 0, cards.length - 1);
      // Only once the scroll has rested on a project for a moment, so cards never flicker past while you scroll.
      if (k !== wantK) { wantK = k; wantAt = t; }
      if (k !== lastK && t - wantAt > 400) { lastK = k; autoing = true; show(k); autoing = false; }
    }
    if (!small.matches && !armed && !down) {
      const box = reel.getBoundingClientRect(), there = box.top < innerHeight * 0.7 && box.bottom > innerHeight * 0.45;
      if (there) {
        const k = lim(Math.floor((innerHeight * 0.7 - box.top) / (box.height + innerHeight * 0.25) * cards.length), 0, cards.length - 1);
        if (!reelWrap.classList.contains('peek') || active !== k) { open(k, frames[k]); auto = true; }
      } else if (auto) { close(); auto = false; }
    }
    requestAnimationFrame(turn);
  };
  reel.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') held = true; });
  reel.addEventListener('pointerleave', () => { held = false; inside = false; });
  reel.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; inside = true; armed = true; } });
  addEventListener('scroll', () => { armed = false; }, { passive: true });
  // One scroll gesture belongs to whatever it started on: the film, if the pointer was put on it, or the page.
  // It stays that way until the gesture ends, so the page never grabs it halfway or gets trapped. At either end
  // of the film the page takes over. A sideways swipe always moves the film.
  reel.addEventListener('wheel', (e) => {
    const now = performance.now(), side = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (now - gest > 220) mode = side || (armed && e.target.closest('.frame')) ? 'film' : 'page';
    gest = now;
    if (mode !== 'film') return;
    const b = base(), next = lim(drift + (side ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1) / 95, LO - b, HI - b);
    if (Math.abs(next - drift) < 0.002) { mode = 'page'; return; }
    e.preventDefault(); drift = next;
    if (!seen) place();
  }, { passive: false });
  reel.addEventListener('pointerdown', (e) => { down = { y: e.clientY, x: e.clientX, drift }; moved = 0; });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    moved = Math.hypot(dx, dy); if (small.matches) return;
    drift = down.drift + (dx * ax + dy * ay) / a2;   // the film stays under the hand
    if (!seen) place();
  });
  const lift = (e) => {
    if (down && small.matches) {   // on a phone a sideways swipe on the film or the card steps to the next project
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (e.type === 'pointerup' && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) { moved = 99; show(active + (dx < 0 ? 1 : -1)); }
    } else if (down && e.type === 'pointercancel') drift = down.drift;
    down = null;
  };
  roll.addEventListener('pointerdown', (e) => { if (small.matches) { down = { y: e.clientY, x: e.clientX, drift }; moved = 0; } });
  // In the film's empty corner: what to do with it, and two arrows that wind it on or back, as far as you like.
  const nav = document.createElement('div'); nav.className = 'reel-nav';
  const hint = document.createElement('p'), row = document.createElement('div');
  hint.innerHTML = '<span class="touch">Tap a project, or swipe the film</span><span class="mouse">Point at a project. Scroll or drag the film.</span>';
  row.append(count);
  nav.append(hint, row); reel.append(nav);
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  addEventListener('resize', fit);

  const shut = document.createElement('button'); shut.type = 'button'; shut.className = 'reel-x'; shut.textContent = '×';
  shut.setAttribute('aria-label', 'Close project'); shut.addEventListener('click', close);
  roll.append(shut);
  reelWrap.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  reelWrap.classList.add('live');
  fit();
  if (small.matches) { autoing = true; open(0, null); autoing = false; }
  small.addEventListener('change', () => { if (small.matches) open(active, null); else close(); fit(); });
  new IntersectionObserver((es) => {
    const now = es[0].isIntersecting;
    if (now && !seen) { seen = true; last = 0; requestAnimationFrame(turn); }
    if (!now) drift = 0;
    seen = now;
  }).observe(reel);

  document.querySelectorAll('.pills a[href^="#p-"]').forEach((pill) => pill.addEventListener('click', (e) => {
    const k = cards.findIndex((card) => '#' + card.id === pill.getAttribute('href'));
    if (k < 0) return;
    e.preventDefault(); open(k, null);
    reelWrap.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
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

// All projects list: pointing at (or tabbing to) a name swaps the large preview
{
  const wrap = document.querySelector('.pgrid-wrap');
  if (wrap) {
    const pv = document.createElement('div');
    pv.className = 'ppreview'; pv.setAttribute('aria-hidden', 'true');
    wrap.appendChild(pv);
    const items = [...wrap.querySelectorAll('.pgrid li')];
    const set = (li) => {
      items.forEach((x) => x.classList.toggle('on', x === li));
      const a = li.querySelector('.ptile'), im = a.querySelector('img');
      pv.style.setProperty('--pc', a.style.getPropertyValue('--c'));
      pv.textContent = '';
      if (im) { const n = new Image(); n.src = im.getAttribute('src'); n.alt = ''; pv.appendChild(n); }
      else pv.textContent = a.querySelector('strong').textContent;
    };
    items.forEach((li) => { li.addEventListener('pointerenter', () => set(li)); li.querySelector('a').addEventListener('focus', () => set(li)); });
    if (items.length) set(items[0]);
  }
}

const all = (q) => document.querySelectorAll(q);

/* Opening hours, Sunday first */
const hours = [[8, 18], [7, 17], [7, 17], [7, 17], [7, 17], [7, 17], [8, 18]];
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const clock = (h) => `${h % 12 || 12}:00\u00a0${h < 12 ? 'AM' : 'PM'}`;
function drawStatus() {
  const now = new Date(), d = now.getDay(), h = now.getHours(), [from, to] = hours[d];
  const open = h >= from && h < to;
  const text = open ? `Open now, until ${clock(to)}` : h < from ? `Closed, opens today at ${clock(from)}` : `Closed, opens tomorrow at ${clock(hours[(d + 1) % 7][0])}`;
  for (const el of all('[data-status]')) if (el.textContent !== text) el.textContent = text;
  document.getElementById('door').textContent = open ? 'Open' : 'Closed';
  document.querySelector('.door').classList.toggle('shut', !open);
  const body = document.getElementById('hours');
  if (body.dataset.day === String(d)) return;
  const first = !body.dataset.day;
  body.dataset.day = d;
  body.innerHTML = [1, 2, 3, 4, 5, 6, 0].map((i) => `<tr${i === d ? ' aria-current="date"' : ''}><th scope="row">${days[i]}</th><td>${clock(hours[i][0])} to ${clock(hours[i][1])}</td></tr>`).join('');
  if (!first) for (const row of body.children) row.style.visibility = 'visible';
}

/* The order buttons only show what would happen. For a real shop, make them links to wa.me with the shop's number. */
const chat = document.getElementById('chat');
for (const b of all('[data-order]')) b.addEventListener('click', () => { chat.showModal(); burst(b.getBoundingClientRect()); });

const G = window.gsap;
const moving = G && window.ScrollTrigger && !matchMedia('(prefers-reduced-motion: reduce)').matches && getComputedStyle(document.querySelector('h1')).visibility === 'hidden'; // already showing means the scripts came late
const touch = matchMedia('(pointer: coarse)').matches;

function burst({ left, top, width, height }) {
  if (!moving) return;
  const x = left + width / 2, y = top + height / 2;
  for (let i = 0; i < 16; i++) {
    const bean = document.createElement('i'), a = Math.random() * 6.28, d = 70 + Math.random() * 110;
    bean.className = 'bean';
    chat.append(bean);
    G.fromTo(bean, { x, y, autoAlpha: 1 }, { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 40, rotation: a * 90, scale: 0.6, autoAlpha: 0, duration: 0.8 + Math.random() * 0.4, ease: 'power3.out', onComplete: () => bean.remove() });
  }
}

function move() {
  G.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  // The headline comes up letter by letter. Screen readers still get it as one sentence.
  const h1 = document.querySelector('h1'), words = h1.textContent;
  h1.setAttribute('aria-label', words);
  h1.innerHTML = '<span aria-hidden="true">' + words.split(' ').map((w) => '<span class="w">' + [...w].map((c) => '<span class="c">' + c + '</span>').join('') + '</span>').join(' ') + '</span>';
  G.set(h1, { autoAlpha: 1, perspective: 700 });
  G.timeline({ defaults: { ease: 'power3.out' } })
    .fromTo('header', { yPercent: -110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.9 })
    .fromTo('.c', { yPercent: 115, rotateX: -60, autoAlpha: 0 }, { yPercent: 0, rotateX: 0, autoAlpha: 1, duration: 1, stagger: 0.03, ease: 'expo.out' }, '-=.5')
    .fromTo('.hero .in', { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.1 }, '-=.7');

  // Beans and rings drift slowly, and on a computer they also move with the scroll.
  G.from('.hero .shapes svg', { scale: 0.6, autoAlpha: 0, duration: 1.5, stagger: 0.08, ease: 'expo.out' });
  all('.shapes').forEach((box) => {
    const drift = [...box.children].map((el, i) => {
      const d = i % 2 ? -1 : 1;
      if (!touch) G.fromTo(el, { yPercent: d * 25 }, { yPercent: -d * (35 + i * 14), ease: 'none', scrollTrigger: { trigger: box, start: box.closest('.hero') ? 'top top' : 'top bottom', end: 'bottom top', scrub: 1 + i * 0.15 } });
      return G.to(el, { rotation: d * (10 + i * 5), x: d * (18 + i * 6), duration: 8 + i * 1.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    });
    ScrollTrigger.create({ trigger: box, start: 'top bottom', end: 'bottom top', onToggle: (s) => drift.forEach((t) => t.paused(!s.isActive)) });
  });
  G.to('.flame', { scaleY: 0.9, scaleX: 1.1, rotation: 4, duration: 0.7, repeat: -1, yoyo: true, ease: 'sine.inOut' });

  // Scroll: progress line, mug, and a header that leaves on the way down and returns on the way up.
  G.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: touch ? true : 0.3 } });
  let hidden = false;
  const header = (hide) => { if (hide !== hidden) { hidden = hide; G.to('header', { yPercent: hide ? -110 : 0, duration: 0.35, ease: 'power2.out', overwrite: 'auto' }); } };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => header(s.direction === 1 && s.scroll() > 240) });
  document.querySelector('header').addEventListener('focusin', () => header(false));

  // Each part arrives when it is scrolled into view.
  ScrollTrigger.batch('.rv', { start: 'top 92%', once: true, onEnter: (b) => {
    G.fromTo(b, { y: 36, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.12, ease: 'power3.out' });
    b.filter((e) => e.tagName === 'H2').forEach((e) => G.fromTo(e, { '--line': '0px' }, { '--line': '88px', duration: 0.9, delay: 0.35, ease: 'power3.out' }));
  } });
  ScrollTrigger.batch('.board li', { start: 'top 95%', once: true, onEnter: (b) => G.fromTo(b, { x: -24, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.55, stagger: 0.05, ease: 'power3.out' }) });
  ScrollTrigger.create({ trigger: '#hours', start: 'top 92%', once: true, onEnter: () => G.fromTo('#hours tr', { x: 20, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.5, stagger: 0.06, ease: 'power3.out' }) });

  // The drinks strip speeds up with the scroll.
  if (touch) document.getElementById('marquee').classList.add('touch');
  else {
    const strip = G.to('#marquee', { xPercent: -50, duration: 34, ease: 'none', repeat: -1 });
    let want = 1, now = 1;
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { want = 1 + Math.min(Math.abs(s.getVelocity()) / 300, 5); } });
    G.ticker.add(() => { want += (1 - want) * 0.04; now += (want - now) * 0.15; strip.timeScale(now); });
  }

  // The mug and its sign follow the pointer, and buttons lean towards it.
  if (matchMedia('(pointer: fine)').matches) {
    const follow = (el) => [G.quickTo(el, 'x', { duration: 0.6, ease: 'power3' }), G.quickTo(el, 'y', { duration: 0.6, ease: 'power3' })];
    const hero = document.querySelector('.hero');
    const layers = [['.mug', 18], ['.sign', 38]].map(([q, k]) => [follow(q), k]);
    hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); layers.forEach(([[x], k]) => x(((e.clientX - r.left) / r.width - 0.5) * k)); });
    hero.addEventListener('pointerleave', () => layers.forEach(([[x]]) => x(0)));
    all('.mag').forEach((b) => {
      const [x, y] = follow(b);
      b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.3); y((e.clientY - r.top - r.height / 2) * 0.3); });
      b.addEventListener('pointerleave', () => { x(0); y(0); });
    });
  }
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

new IntersectionObserver(([e]) => document.body.classList.toggle('away', !e.isIntersecting)).observe(document.querySelector('.hero'));
new IntersectionObserver(([e], io) => { if (e.isIntersecting) { e.target.classList.add('swing'); io.disconnect(); } }, { threshold: 1 }).observe(document.querySelector('.door'));

drawStatus();
document.documentElement.classList.add('moving');
if (moving) move();
else document.documentElement.classList.add('still');
setInterval(drawStatus, 60000);

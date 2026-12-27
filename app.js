const $ = (id) => document.getElementById(id);
const all = (q) => [...document.querySelectorAll(q)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const settle = 'cubic-bezier(.2,.8,.2,1)';
const money = (n) => '$' + n.toFixed(2);

// The menu lives in index.html. Prices and names are read from there.
const menu = {};
for (const li of all('[data-item]')) {
  menu[li.dataset.item] = { name: li.querySelector('strong').textContent, about: li.querySelector('span').textContent, price: +li.dataset.price };
}

/* Order */
let order = {};
let usual = null;
let shown = 0;
let ticketSeen = false;
try { usual = JSON.parse(localStorage.getItem('el-usual')); } catch {}
usual = usual && typeof usual === 'object' ? Object.fromEntries(Object.entries(usual).filter(([id, n]) => menu[id] && n > 0).map(([id, n]) => [id, Math.min(20, Math.ceil(n))])) : {};

function countTo(total) {
  const from = shown, start = performance.now();
  shown = total;
  if (still) { $('total').textContent = money(total); return; }
  const tick = (now) => {
    if (shown !== total) return;
    const t = Math.min(1, (now - start) / 400);
    $('total').textContent = money(from + (total - from) * t);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  // The count is decoration. The right total appears even if the animation never runs.
  setTimeout(() => { $('total').textContent = money(shown); }, 450);
}
function drawBar() {
  const n = Object.values(order).reduce((a, b) => a + b, 0);
  $('bar').classList.toggle('show', n > 0 && !ticketSeen);
  if (n) $('bar-t').textContent = `${n} ${n === 1 ? 'item' : 'items'}, ${money(shown)}`;
}
function draw(added) {
  const ids = Object.keys(order);
  $('lines').innerHTML = ids.map((id) => `<li data-line="${id}"><span>${menu[id].name}</span><span>${money(menu[id].price * order[id])}</span><div class="qty"><button type="button" data-less="${id}" aria-label="Remove one ${menu[id].name}">−</button><span>${order[id]}</span><button type="button" data-more="${id}" aria-label="Add one more ${menu[id].name}">+</button></div></li>`).join('');
  $('empty').hidden = ids.length > 0;
  $('place').disabled = !ids.length;
  countTo(ids.reduce((sum, id) => sum + menu[id].price * order[id], 0));
  drawBar();
  // A new line comes out like paper from a printer.
  const line = added && order[added] === 1 && $('lines').querySelector(`[data-line="${added}"]`);
  if (line && !still) line.animate([{ height: 0, paddingBlock: 0 }, { height: line.offsetHeight + 'px' }], { duration: 380, easing: settle });
}
function drawUsual() {
  const ids = Object.keys(usual);
  $('usual').hidden = !ids.length;
  $('usual').textContent = 'Add your usual: ' + ids.map((id) => menu[id].name + (usual[id] > 1 ? ` ×${usual[id]}` : '')).join(', ');
}
function toss(from) {
  if (still) return;
  const a = from.getBoundingClientRect();
  const b = ($('bar').classList.contains('show') ? $('bar-t') : $('total')).getBoundingClientRect();
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = Math.max(20, Math.min(innerHeight - 20, b.top + b.height / 2));
  const bean = document.createElement('i');
  bean.className = 'bean';
  document.body.append(bean);
  bean.animate([
    { transform: `translate(${x0}px,${y0}px)`, easing: 'cubic-bezier(.2,.6,.5,1)' },
    { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 80}px) rotate(200deg)`, easing: 'cubic-bezier(.5,0,.8,.4)' },
    { transform: `translate(${x1}px,${y1}px) rotate(380deg) scale(.5)` },
  ], { duration: 700 }).onfinish = () => bean.remove();
}
function add(id, button) {
  order[id] = (order[id] || 0) + 1;
  $('msg').textContent = '';
  draw(id);
  toss(button);
  if (button.classList.contains('add') && !button.classList.contains('done')) {
    const label = button.textContent;
    button.textContent = 'Added';
    button.classList.add('done');
    setTimeout(() => { button.textContent = label; button.classList.remove('done'); }, 1000);
  }
}
function place() {
  const minutes = document.querySelector('[name=min]:checked').value;
  usual = { ...order };
  try { localStorage.setItem('el-usual', JSON.stringify(usual)); } catch {}
  const done = () => {
    order = {};
    draw();
    drawUsual();
    $('msg').textContent = `Your sample order would be ready in ${minutes} minutes. This shop is made up, so nothing was sent.`;
  };
  if (still) return done();
  $('place').disabled = true;
  const paper = document.querySelector('.paper');
  // The ticket is torn off, then a fresh one is fed in.
  paper.animate([{ transform: 'none' }, { transform: 'translateY(10px) rotate(-1.5deg)', offset: 0.3 }, { transform: 'translateY(90px) rotate(5deg)', opacity: 0 }], { duration: 520, easing: 'ease-in' }).onfinish = () => {
    done();
    paper.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], { duration: 600, easing: settle });
  };
}

/* Quiz: the glass fills up with every answer. */
const questions = [['How do you want to feel?', ['Awake', 'Cozy', 'Spoiled']], ['Hot or cold?', ['Hot', 'Cold']], ['What kind of taste?', ['Strong', 'Sweet', 'Mild']]];
const results = [[['espresso', 'flat', 'flat'], ['cold', 'cold', 'cold']], [['chai', 'choc', 'ember'], ['matcha', 'ember', 'ember']], [['matcha', 'latte', 'chai'], ['matcha', 'latte', 'latte']]];
const colors = { espresso: '#3a1a0b', flat: '#a8683a', latte: '#c98f5c', ember: '#c4692c', cold: '#4a2412', choc: '#5b2c17', chai: '#bf8145', matcha: '#7fa650' };
let answers = [];
function drawQuiz(focus) {
  const n = answers.length;
  $('fill').style.transform = `translateY(${[330, 220, 115, 25][n]}px)`;
  if (n < 3) {
    $('fill').style.fill = '';
    $('q').innerHTML = `<p class="step">Question ${n + 1} of 3</p><h3>${questions[n][0]}</h3><div class="opts">${questions[n][1].map((o, i) => `<button type="button" data-pick="${i}">${o}</button>`).join('')}</div>`;
  } else {
    const id = results[answers[2]][answers[1]][answers[0]], drink = menu[id];
    const iced = answers[1] === 1 && id !== 'cold' ? 'Iced ' : '';
    $('fill').style.fill = colors[id];
    $('q').innerHTML = `<p class="step">We picked this for you</p><p class="drink">${iced}${drink.name}</p><p>${drink.about}</p><div class="row"><button class="btn" type="button" data-more="${id}">Add to my order, ${money(drink.price)}</button><button class="link" type="button" data-again>Start over</button></div>`;
  }
  if (focus) $('q').querySelector('button').focus({ preventScroll: true });
}

/* Opening hours, Sunday first */
const hours = [[8, 18], [7, 17], [7, 17], [7, 17], [7, 17], [7, 17], [8, 18]];
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const clock = (h) => `${h % 12 || 12}:00\u00a0${h < 12 ? 'AM' : 'PM'}`;
function drawStatus() {
  const now = new Date(), d = now.getDay(), h = now.getHours(), [from, to] = hours[d];
  const open = h >= from && h < to;
  const text = open ? `Open now, until ${clock(to)}` : h < from ? `Closed, opens today at ${clock(from)}` : `Closed, opens tomorrow at ${clock(hours[(d + 1) % 7][0])}`;
  for (const el of all('[data-status]')) if (el.textContent !== text) el.textContent = text;
  $('door').textContent = open ? 'Open' : 'Closed';
  document.querySelector('.door').classList.toggle('shut', !open);
  $('hours').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((i) => `<tr${i === d ? ' aria-current="date"' : ''}><th scope="row">${days[i]}</th><td>${clock(hours[i][0])} to ${clock(hours[i][1])}</td></tr>`).join('');
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { add: plus, more, less, pick } = b.dataset;
  if (plus) add(plus, b);
  if (more) { const inTicket = b.closest('#lines'); add(more, b); if (inTicket) $('lines').querySelector(`[data-more="${more}"]`).focus({ preventScroll: true }); }
  if (less) { if (--order[less] < 1) delete order[less]; draw(); ($('lines').querySelector(`[data-less="${less}"]`) || $('ticket').querySelector('button:not([hidden], :disabled), input')).focus({ preventScroll: true }); }
  if (pick) { answers.push(+pick); drawQuiz(true); }
  if ('again' in b.dataset) { answers = []; drawQuiz(true); }
  if (b.id === 'usual') { for (const id in usual) order[id] = (order[id] || 0) + usual[id]; $('msg').textContent = ''; draw(); toss(b); }
  if (b.id === 'place') place();
});

new IntersectionObserver(([e]) => { ticketSeen = e.isIntersecting; drawBar(); }, { threshold: 0.15 }).observe($('ticket'));
new IntersectionObserver(([e]) => document.body.classList.toggle('away', !e.isIntersecting)).observe(document.querySelector('.hero'));
new IntersectionObserver(([e], io) => { if (e.isIntersecting) { e.target.classList.add('swing'); io.disconnect(); } }, { threshold: 1 }).observe(document.querySelector('.door'));

drawUsual();
drawQuiz();
drawStatus();
setInterval(drawStatus, 60000);

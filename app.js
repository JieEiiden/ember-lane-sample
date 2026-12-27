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
  document.getElementById('hours').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((i) => `<tr${i === d ? ' aria-current="date"' : ''}><th scope="row">${days[i]}</th><td>${clock(hours[i][0])} to ${clock(hours[i][1])}</td></tr>`).join('');
}

/* The order buttons only show what would happen. For a real shop, make them links to wa.me with the shop's number. */
for (const b of all('[data-order]')) b.addEventListener('click', () => document.getElementById('chat').showModal());

new IntersectionObserver(([e]) => document.body.classList.toggle('away', !e.isIntersecting)).observe(document.querySelector('.hero'));
new IntersectionObserver(([e], io) => { if (e.isIntersecting) { e.target.classList.add('swing'); io.disconnect(); } }, { threshold: 1 }).observe(document.querySelector('.door'));

drawStatus();
setInterval(drawStatus, 60000);

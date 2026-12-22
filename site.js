// Shampooches: opening status, phone menu and the booking message.
// Minutes after midnight, 0 = Sunday. [] = closed. Keep in step with the table above and the JSON-LD.
const HOURS = { 0: [], 1: [], 2: [[540, 1020]], 3: [[540, 1020]], 4: [[540, 1020]], 5: [[540, 1020]], 6: [] };
const ZONE = 'Europe/London';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function clock(m) {
  m %= 1440;
  const h = Math.floor(m / 60), min = m % 60;
  return (h % 12 || 12) + (min ? ':' + String(min).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm');
}

function openStatus(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONE, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(date).map(x => [x.type, x.value]));
  const day = DAYS.indexOf(p.weekday), now = Number(p.hour) * 60 + Number(p.minute);
  // Saturday hours are unconfirmed, so the page never claims open or closed that day.
  if (day === 6) return { day, open: false, text: 'Text to ask about Saturdays' };
  const current = HOURS[day].find(([start, end]) => now >= start && now < end);
  if (current) return { day, open: true, text: 'Open now until ' + clock(current[1]) };
  for (let i = 0; i <= 7; i++) {
    const d = (day + i) % 7;
    const next = HOURS[d].find(([start]) => i > 0 || start > now);
    if (next) return { day, open: false, text: 'Closed now, opens ' + (i === 0 ? 'today' : i === 1 ? 'tomorrow' : FULL[d]) + ' at ' + clock(next[0]) };
  }
  return { day, open: false, text: 'Closed' };
}

function showStatus() {
  const s = openStatus(), el = document.getElementById('status');
  el.textContent = s.text;
  el.classList.toggle('open', s.open);
  document.querySelectorAll('tr[data-d]').forEach(r => r.toggleAttribute('data-today', Number(r.dataset.d) === s.day));
}
if (document.getElementById('status')) {
  showStatus();
  setInterval(showStatus, 60000);
}

const menu = document.querySelector('.menu'), nav = document.getElementById('nav');
document.documentElement.classList.add('js');
menu.hidden = false;
menu.addEventListener('click', () => {
  const open = nav.classList.toggle('show');
  menu.setAttribute('aria-expanded', open);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('show')) { nav.classList.remove('show'); menu.setAttribute('aria-expanded', false); menu.focus(); }
});

const form = document.getElementById('bookform');
function message() {
  const v = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, x.trim()]));
  const what = v.service ? 'a ' + v.service : 'a groom';
  const who = v.dog && v.breed ? v.dog + ' (' + v.breed + ')' : v.dog || (v.breed ? 'my ' + v.breed : 'my dog');
  const parts = ['Hi Michelle, I\u2019d like to book ' + what + ' for ' + who + ' please.'];
  if (v.last === 'Never') parts.push('They\u2019ve never been groomed before.');
  else if (v.last) parts.push('Last groomed: ' + v.last.toLowerCase() + '.');
  if (v.days) parts.push('Days that suit: ' + v.days + '.');
  if (v.pickup) parts.push('Could you tell me about pick up and drop off?');
  if (v.notes) parts.push(/[.!?]$/.test(v.notes) ? v.notes : v.notes + '.');
  parts.push('How much would it be, and when could you fit us in?');
  return parts.join(' ');
}
function showMessage() {
  const m = message(), q = encodeURIComponent(m);
  document.getElementById('draft').textContent = m;
  document.getElementById('sms').href = 'sms:+447826939472?body=' + q;
  document.getElementById('wa').href = 'https://wa.me/447826939472?text=' + q;
}
if (form) {
  form.addEventListener('input', showMessage);
  form.addEventListener('submit', e => { e.preventDefault(); document.getElementById('sms').click(); });
  showMessage();
}

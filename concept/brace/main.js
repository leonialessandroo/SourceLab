/* brace — interazioni del sito (concept Source Lab) */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const desktop = matchMedia('(min-width: 821px)');

/* ---------- Preparazione dei testi animati ---------- */

// il logotipo: una lettera alla volta
$$('[data-letters]').forEach(el => {
  el.innerHTML = [...el.textContent.trim()]
    .map((ch, i) => `<span class="l" aria-hidden="true" style="--i:${i}">${ch}</span>`).join('');
});

// manifesto: ogni parola in uno span, anche dentro l'enfasi
function splitWords(el) {
  [...el.childNodes].forEach(node => {
    if (node.nodeType === Node.ELEMENT_NODE) { splitWords(node); return; }
    if (node.nodeType !== Node.TEXT_NODE) return;
    const frag = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.append(part); return; }
      const w = document.createElement('span');
      w.className = 'w';
      w.textContent = part;
      frag.append(w);
    });
    node.replaceWith(frag);
  });
}
$$('[data-fill]').forEach(splitWords);

// titoli dei capitoli: emergono da una maschera
$$('.stagger h2').forEach(h => { h.innerHTML = `<span class="mask"><span>${h.innerHTML}</span></span>`; });

// righe del menu: ritardo progressivo
$$('.menu-list li').forEach((li, i) => li.style.setProperty('--i', i));

/* ---------- Intro: l'arco si disegna, poi il sipario si alza ---------- */
const intro = $('[data-intro]');
const ready = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));
let seen = false;
try { seen = sessionStorage.getItem('brace-intro') === '1'; } catch (e) {}

if (reduced || seen || location.hash) {
  intro.classList.add('is-gone');
  ready();
} else {
  try { sessionStorage.setItem('brace-intro', '1'); } catch (e) {}
  document.body.style.overflow = 'hidden';
  setTimeout(() => { intro.classList.add('is-out'); document.body.style.overflow = ''; }, 1500);
  setTimeout(() => root.classList.add('is-ready'), 1750);
  setTimeout(() => intro.classList.add('is-gone'), 2700);
}

/* ---------- Header: ombra e comparsa allo scroll ---------- */
const hdr = $('[data-hdr]');
const burger = $('[data-burger]');
const drawer = $('[data-drawer]');
let lastY = scrollY;
function onScrollHdr() {
  const y = scrollY;
  hdr.classList.toggle('is-scrolled', y > 8);
  const drawerOpen = burger.getAttribute('aria-expanded') === 'true';
  if (!drawerOpen && Math.abs(y - lastY) > 6) {
    hdr.classList.toggle('is-hidden', y > lastY && y > 500);
    lastY = y;
  }
}

/* ---------- Menu mobile ---------- */
const setDrawer = open => {
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
  drawer.hidden = !open;
  document.body.style.overflow = open ? 'hidden' : '';
  hdr.classList.toggle('is-open', open);
  if (open) hdr.classList.remove('is-hidden');
};
burger.addEventListener('click', () => setDrawer(burger.getAttribute('aria-expanded') !== 'true'));
$$('a', drawer).forEach(a => a.addEventListener('click', () => setDrawer(false)));
addEventListener('keydown', e => { if (e.key === 'Escape') setDrawer(false); });
desktop.addEventListener('change', e => e.matches && setDrawer(false));

/* ---------- Comparsa degli elementi ---------- */
const pending = new Set();
const show = el => { el.classList.add('is-in'); pending.delete(el); io.unobserve(el); imgIO.unobserve(el); };

const io = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) show(en.target); });
}, { rootMargin: '0px 0px -6% 0px' });

// le foto partono solo quando l'immagine è pronta: il sipario non si apre mai sul vuoto
const imgIO = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    const img = en.target;
    imgIO.unobserve(img);
    const loaded = img.complete && img.naturalWidth ? Promise.resolve() : (img.decode ? img.decode() : Promise.resolve());
    const limit = new Promise(r => setTimeout(r, 900));
    Promise.race([loaded.catch(() => {}), limit]).then(() => show(img));
  });
}, { rootMargin: '0px 0px 15% 0px' });

$$('.reveal, .stagger').forEach(el => { pending.add(el); io.observe(el); });
$$('.rv-img').forEach(el => { pending.add(el); imgIO.observe(el); });

// se si salta oltre una sezione, ciò che è già passato compare subito
function flushPassed() {
  pending.forEach(el => {
    if (el.getBoundingClientRect().bottom < 0) { el.classList.add('no-anim'); show(el); }
  });
}

/* ---------- Numeri che contano ---------- */
const countIO = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    countIO.unobserve(en.target);
    if (reduced) return;
    $$('[data-count]', en.target).forEach(el => {
      const to = +el.dataset.count, t0 = performance.now(), dur = 1400 + to * 5;
      const tick = now => {
        const k = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4)));
        if (k < 1) requestAnimationFrame(tick);
      };
      el.textContent = '0';
      requestAnimationFrame(tick);
    });
  });
}, { threshold: .6 });
$$('.stat').forEach(el => countIO.observe(el));

/* ---------- Sezioni fissate guidate dallo scroll ---------- */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const span = (p, a, b) => clamp((p - a) / (b - a));
const pinProgress = el => {
  const r = el.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight));
};

/* 1. La bocca del forno: il vano dell'arco cresce fino a diventare la foto */
const zoom = $('[data-pin=zoom]');
const zoomPh = $('[data-zoom-ph]');
const zoomSvg = $('[data-zoom-arco]');
const zoomPath = $('path', zoomSvg);
const archPath = (x, cy, a, yb, closed) =>
  `M${x - a} ${yb}V${cy}A${a} ${a} 0 0 1 ${x + a} ${cy}V${yb}${closed ? 'Z' : ''}`;

function updateZoom() {
  if (reduced) return;
  const r = zoom.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = pinProgress(zoom);
  const w = innerWidth, h = innerHeight;
  const a0 = Math.min(w, h) * (w < 821 ? .2 : .12);   // mezza luce iniziale del vano
  const aMax = Math.max(w, h) * .75 + 40;               // abbastanza da coprire lo schermo
  const e = ease(span(p, .05, .8));
  const a = a0 + (aMax - a0) * e;
  const cy = h * .46 - a0 * .35 * (1 - e);              // centro della volta
  const yb = cy + a * 1.45;                             // piedritti
  const s = a0 * .9 * (1 - e);                          // spessore, come nel marchio
  zoomPh.style.clipPath = `path("${archPath(w / 2, cy, a, yb, true)}")`;
  zoomPh.style.setProperty('--s', (1.25 - .25 * e).toFixed(3));
  zoomPh.style.setProperty('--shade', span(p, .55, .85).toFixed(3));
  zoomSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  zoomPath.setAttribute('d', archPath(w / 2, cy, a + s / 2, yb, false));
  zoomPath.setAttribute('stroke-width', Math.max(0, s));
  zoom.style.setProperty('--intro-y', `${yb}px`);
  zoom.style.setProperty('--intro', (1 - span(p, 0, .18)).toFixed(3));
  zoom.style.setProperty('--txt', span(p, .72, .95).toFixed(3));
}

/* 2. Il manifesto si accende parola per parola */
const fill = $('[data-pin=fill]');
const fillWords = $$('[data-fill] .w');
function updateFill() {
  if (reduced) return;
  const r = fill.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const lit = Math.round(span(pinProgress(fill), .05, .85) * fillWords.length);
  fillWords.forEach((w, i) => w.classList.toggle('on', i < lit));
}

/* 3. Una sera: la galleria scorre in orizzontale mentre si scende */
const day = $('[data-pin=day]');
const track = $('[data-day-track]');
let dayTravel = 0;
function sizeDay() {
  if (!desktop.matches || reduced) { day.style.height = ''; track.style.transform = ''; dayTravel = 0; return; }
  dayTravel = track.scrollWidth - innerWidth;
  day.style.height = `${dayTravel + innerHeight * 1.4}px`;
}
function updateDay() {
  if (!desktop.matches || reduced || !dayTravel) return;
  const r = day.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = ease(span(pinProgress(day), .08, .92));
  track.style.transform = `translate3d(${(-dayTravel * p).toFixed(1)}px,0,0)`;
  day.style.setProperty('--dp', p.toFixed(4));
}
sizeDay();
addEventListener('resize', sizeDay);
addEventListener('load', sizeDay);

function updatePins() { updateZoom(); updateFill(); updateDay(); }
updatePins();

/* ---------- Parallasse leggero sui collage ----------
   Si misura il contenitore (che non si muove), mai la foto spostata:
   così non c'è nessun ciclo di misura e le immagini non tremano. */
const floaters = $$('[data-speed]').map(el => ({ el, box: el.closest('.cluster') || el.parentElement, k: parseFloat(el.dataset.speed) }));
function parallax() {
  if (reduced || !desktop.matches) { floaters.forEach(f => (f.el.style.translate = '')); return; }
  const mid = innerHeight / 2;
  floaters.forEach(({ el, box, k }) => {
    const r = box.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const offset = Math.round((r.top + r.height / 2 - mid) * k);
    el.style.translate = `0 ${offset}px`;
  });
}

/* ---------- Il filo di brace ----------
   Una linea che passa accanto alle foto dei quattro capitoli e si disegna
   scorrendo; sulla punta resta accesa una brace. */
const anime = $('[data-anime]');
const svg = $('.filo', anime);
const path = $('[data-filo-path]', anime);
const ember = $('[data-filo-dot]', anime);
let filoLen = 0;

function offsetFrom(el, ancestor, side) {
  let sum = 0, p = el.offsetParent;
  while (p && p !== ancestor) { sum += p[`offset${side}`]; p = p.offsetParent; }
  return sum;
}

// Catmull-Rom -> Bézier, per un tratto morbido "a mano"
function smooth(p) {
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

function buildFilo() {
  const w = anime.offsetWidth, h = anime.offsetHeight;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const pts = [[w * .5, 0]];
  $$('[data-filo]', anime).forEach((img, i) => {
    const x0 = img.offsetLeft + offsetFrom(img, anime, 'Left');
    const y0 = img.offsetTop + offsetFrom(img, anime, 'Top');
    const iw = img.offsetWidth, ih = img.offsetHeight;
    const left = i % 2 === 0;
    pts.push([left ? x0 - 46 : x0 + iw + 46, y0 + ih * .18]);
    pts.push([x0 + iw * (left ? .35 : .65), y0 + ih + 54]);
  });
  pts.push([w * .5, h]);
  path.setAttribute('d', smooth(pts));
  filoLen = path.getTotalLength();
  path.style.strokeDasharray = filoLen;
  drawFilo();
}

function drawFilo() {
  if (!filoLen) return;
  if (reduced) { path.style.strokeDashoffset = 0; return; }
  const r = anime.getBoundingClientRect();
  const k = clamp((innerHeight * .85 - r.top) / r.height);
  path.style.strokeDashoffset = filoLen * (1 - k);
  const pt = path.getPointAtLength(filoLen * k);
  ember.setAttribute('cx', pt.x.toFixed(1));
  ember.setAttribute('cy', pt.y.toFixed(1));
  svg.classList.toggle('is-drawing', k > .002 && k < .998);
}

const ro = new ResizeObserver(() => { if (getComputedStyle(svg).display !== 'none') buildFilo(); });
ro.observe(anime);
addEventListener('load', buildFilo);

/* ---------- Un solo ciclo di scroll per tutto ---------- */
let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { onScrollHdr(); drawFilo(); parallax(); updatePins(); flushPassed(); ticking = false; });
}, { passive: true });
addEventListener('resize', () => { parallax(); updatePins(); });
onScrollHdr();
parallax();

/* ---------- Il fuoco è acceso? (ora italiana) ---------- */
function romeNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Rome', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date());
  const get = t => parts.find(p => p.type === t).value;
  const d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { d, min: +get('hour') * 60 + +get('minute') };
}

function updateStatus() {
  const el = $('[data-status]');
  const { d, min } = romeNow();
  const dinnerDay = d >= 2 && d <= 6;                         // martedì – sabato
  const dinner = dinnerDay && min >= 19 * 60 && min < 23 * 60 + 30;
  const lunch = d === 0 && min >= 12 * 60 + 30 && min < 15 * 60;
  const warming = dinnerDay && min >= 18 * 60 && min < 19 * 60;

  let k, t, open = false;
  if (dinner)       { open = true; k = 'Il fuoco è acceso'; t = 'la cucina fino alle 23:30'; }
  else if (lunch)   { open = true; k = 'Pranzo della domenica'; t = 'a tavola fino alle 15'; }
  else if (warming) { open = true; k = 'Si accende la legna'; t = 'apriamo alle 19'; }
  else {
    k = 'Ora riposiamo';
    if (d === 6 && min >= 23 * 60 + 30) t = 'domenica a pranzo, dalle 12:30';
    else if (d === 0 && min < 12 * 60 + 30) t = 'oggi a pranzo, dalle 12:30';
    else if (dinnerDay && min < 18 * 60) t = 'stasera il fuoco si accende alle 19';
    else t = 'martedì sera, dalle 19';
  }
  el.classList.toggle('is-open', open);
  $('.status-k', el).textContent = k;
  $('.status-t', el).textContent = t;
}
updateStatus();
setInterval(updateStatus, 60_000);

/* ---------- Prenotazione: il messaggio si compone da solo ---------- */
const msg = $('[data-msg]');
const send = $('[data-book]');
const chips = $$('.chips [role=radio]');
const setArea = btn => {
  chips.forEach(c => c.setAttribute('aria-checked', c === btn));
  msg.textContent = `Ciao brace! Vorrei prenotare — ${btn.dataset.area}.\nGiorno: \nOra: \nPersone: \nNome: `;
  send.classList.remove('is-sent');
  $('span', send).textContent = 'Invia la richiesta';
};
chips.forEach(c => c.addEventListener('click', () => setArea(c)));
setArea(chips[0]);
send.addEventListener('click', e => {
  e.preventDefault();
  send.classList.add('is-sent');
  $('span', send).textContent = 'Richiesta pronta ✓';
});

/* ---------- Anno nel footer ---------- */
$('[data-year]').textContent = new Date().getFullYear();

/* ---------- Puntatore personalizzato ---------- */
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const cur = document.createElement('div');
  cur.className = 'cur is-off';
  cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<span class="cur-ring"><span class="cur-label"></span></span><span class="cur-dot"></span>';
  document.body.append(cur);
  root.classList.add('has-cursor');

  const ring = $('.cur-ring', cur), dot = $('.cur-dot', cur), label = $('.cur-label', cur);
  const HOVER = 'a, button, [role=radio], label, summary';
  const LIGHT = '.book, .zoom-ph, .hero-ph, .cluster img, .b-arco, .pizza-fig img, .slot img, .menu-list img';
  let mx = -100, my = -100, rx = -100, ry = -100;

  addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.translate = `${mx}px ${my}px`;
    cur.classList.remove('is-off');
  }, { passive: true });

  (function follow() {
    const k = reduced ? 1 : .18;
    rx += (mx - rx) * k; ry += (my - ry) * k;
    ring.style.translate = `${rx.toFixed(1)}px ${ry.toFixed(1)}px`;
    requestAnimationFrame(follow);
  })();

  addEventListener('mouseover', e => {
    const t = e.target;
    const link = t.closest(HOVER);
    const text = link?.dataset.cursor || '';
    cur.classList.toggle('is-hover', !!link);
    cur.classList.toggle('has-label', !!text);
    if (text) label.textContent = text;
    cur.classList.toggle('is-light', !!t.closest(LIGHT));
  });
  document.addEventListener('mouseleave', () => cur.classList.add('is-off'));
  addEventListener('mousedown', () => cur.classList.add('is-down'));
  addEventListener('mouseup', () => cur.classList.remove('is-down'));
}

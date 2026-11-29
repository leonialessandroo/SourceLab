/* NORDA — interazioni del negozio (concept Source Lab) */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const img = (id, w = 800) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=72`;
const euro = n => `${n.toLocaleString('it-IT')} €`;

/* ---------- Catalogo del drop ---------- */
const PRODUCTS = [
  { id: 1, name: 'Maglia Artico', cat: 'felpe', label: 'Maglia oversize', price: 69, img: '1780566760434-5f42a317b0a9', colors: ['#f2f2f0', '#0b0b0b'], badge: 'Nuovo' },
  { id: 2, name: 'Felpa Nord', cat: 'felpe', label: 'Felpa pesante', price: 79, img: '1669266586576-639523db9306', colors: ['#0b0b0b', '#6b6b6b'], soldOut: ['XS'] },
  { id: 3, name: 'Tee Base Oversize', cat: 'tshirt', label: 'T-shirt', price: 35, img: '1780566759999-4dbaa4218959', colors: ['#f2f2f0', '#0b0b0b', '#9fb0ff'] },
  { id: 4, name: 'Tee Linea', cat: 'tshirt', label: 'T-shirt', price: 32, img: '1780566036282-e0845b9e4efe', colors: ['#0b0b0b'], badge: 'Ultimi pezzi', soldOut: ['S', 'M'] },
  { id: 5, name: 'Piumino Tundra', cat: 'giacche', label: 'Piumino corto', price: 149, was: 189, img: '1769689387681-42b8a41fa2de', colors: ['#2b2b2b', '#c8c2b5'] },
  { id: 6, name: 'Gilet Notte', cat: 'giacche', label: 'Gilet tecnico', price: 119, img: '1783545207084-11176c695627', colors: ['#0b0b0b'], badge: 'Nuovo' },
  { id: 7, name: 'Cargo Lavanda', cat: 'pantaloni', label: 'Pantalone cargo', price: 76, was: 95, img: '1789110520465-efc5ff05c95e', colors: ['#c9c2e6', '#f2f2f0'] },
  { id: 8, name: 'Cargo Gesso', cat: 'pantaloni', label: 'Pantalone cargo', price: 95, img: '1789110519605-c5ceeeab5a0f', colors: ['#f2f2f0', '#0b0b0b'] },
  { id: 9, name: 'Jogger Rosa', cat: 'pantaloni', label: 'Jogger in felpa', price: 69, img: '1789110520495-8f1b8545c0ff', colors: ['#f1c6cf', '#6b6b6b'] },
  { id: 10, name: 'Giacca Contrasto', cat: 'giacche', label: 'Giacca bicolore', price: 159, img: '1698942436085-3cf5103f3a88', colors: ['#0b0b0b', '#f2f2f0'] },
  { id: 11, name: 'Pantalone Inchiostro', cat: 'pantaloni', label: 'Pantalone ampio', price: 85, img: '1584865288642-42078afe6942', colors: ['#0b0b0b'] },
  { id: 12, name: 'Blazer Sera', cat: 'giacche', label: 'Blazer corto', price: 111, was: 139, img: '1770918655041-5de83c95ccf9', colors: ['#0b0b0b', '#2f4bff'] },
];
const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const plus = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';

const grid = $('[data-grid]');
grid.innerHTML = PRODUCTS.map((p, i) => {
  const sale = p.was ? `-${Math.round((1 - p.price / p.was) * 100)}%` : '';
  return `<article class="card rv" data-cat="${p.cat}${p.was ? ' saldi' : ''}" data-id="${p.id}" style="--d:${i % 4}">
    <div class="card-ph">
      ${sale ? `<span class="badge sale">${sale}</span>` : p.badge ? `<span class="badge">${p.badge}</span>` : ''}
      <img src="${img(p.img, 700)}" alt="${p.name}" loading="lazy">
      <img class="alt" src="${img(p.img, 900)}" alt="" loading="lazy" aria-hidden="true">
      <div class="sizes"><p>Scegli la taglia</p><div>${SIZES.map(s => `<button data-size="${s}"${p.soldOut?.includes(s) ? ' disabled' : ''}>${s}</button>`).join('')}</div></div>
      <button class="add" aria-label="Aggiungi ${p.name} al carrello">${plus}</button>
    </div>
    <div class="card-i">
      <h3>${p.name}<span class="cat">${p.label}</span></h3>
      <p class="price">${p.was ? `<s>${euro(p.was)}</s><mark>${euro(p.price)}</mark>` : euro(p.price)}</p>
    </div>
    <div class="dots">${p.colors.map(c => `<i style="--c:${c}"></i>`).join('')}</div>
  </article>`;
}).join('');

/* ---------- Testi che salgono ---------- */
$$('[data-split]').forEach(el => {
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map((w, i) => `<span class="sw"><span style="--i:${i}">${w}</span></span>`).join(' ');
});
$$('[data-words]').forEach(el => {
  el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
});

/* ---------- Ingresso ---------- */
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));

/* ---------- Barra: messaggi che ruotano e conto alla rovescia ---------- */
const msgs = $$('[data-msgs] span');
let mi = 0;
setInterval(() => {
  const cur = msgs[mi];
  cur.classList.replace('is-on', 'is-out');
  setTimeout(() => cur.classList.remove('is-out'), 700);
  mi = (mi + 1) % msgs.length;
  msgs[mi].classList.add('is-on');
}, 3200);

const countEl = $('[data-count]');
const end = (() => { const d = new Date(); d.setHours(23, 59, 59, 0); return d; })();
const pad = n => String(n).padStart(2, '0');
function tick() {
  let s = Math.max(0, Math.floor((end - Date.now()) / 1000));
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  countEl.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
}
tick();
setInterval(tick, 1000);

/* ---------- Header: trasparente sulla foto, pieno dopo ---------- */
const hdr = $('[data-hdr]');
const hero = $('.hero');
let lastY = scrollY;
function onScroll() {
  const y = scrollY;
  const past = y > hero.offsetHeight - 80;
  hdr.classList.toggle('is-solid', past || menuOpen);
  if (Math.abs(y - lastY) > 6) {
    hdr.classList.toggle('is-hidden', y > lastY && y > hero.offsetHeight && !menuOpen);
    lastY = y;
  }
  lightWords();
}

/* menu su telefono */
const burger = $('[data-burger]');
const navL = $('.nav-l');
let menuOpen = false;
burger.setAttribute('aria-expanded', 'false');
burger.addEventListener('click', () => {
  menuOpen = !menuOpen;
  burger.setAttribute('aria-expanded', menuOpen);
  navL.classList.toggle('is-open', menuOpen);
  onScroll();
});
$$('a', navL).forEach(a => a.addEventListener('click', () => { if (menuOpen) burger.click(); }));

/* ---------- Comparse ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('is-in');
  io.unobserve(e.target);
}), { rootMargin: '0px 0px -8% 0px' });
$$('.card.rv, .rv-up, .ftr-word').forEach(el => io.observe(el));
$$('.shop-h, .mani-l, .crew-h, .news').forEach(el => { el.classList.add('rv-up'); io.observe(el); });

/* manifesto: le parole si accendono mentre scorre */
const mani = $('.mani-t');
const words = $$('.w', mani);
function lightWords() {
  const r = mani.getBoundingClientRect();
  const k = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (r.height + innerHeight * .4)));
  const lit = Math.round(k * words.length);
  words.forEach((w, i) => w.classList.toggle('on', i < lit));
}

let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { onScroll(); ticking = false; });
}, { passive: true });
onScroll();

/* ---------- Filtri ---------- */
const chips = $$('[data-filter]');
const shown = $('[data-shown]');
function applyFilter(f) {
  chips.forEach(c => c.setAttribute('aria-selected', c.dataset.filter === f));
  let n = 0, d = 0;
  $$('.card', grid).forEach(card => {
    const ok = f === 'tutto' || card.dataset.cat.split(' ').includes(f);
    card.classList.toggle('is-off', !ok);
    card.classList.remove('rv');
    if (ok) {
      n++;
      card.classList.add('is-enter');
      card.style.transitionDelay = `${(d++ % 8) * 45}ms`;
      requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('is-enter')));
    }
  });
  shown.textContent = n;
}
chips.forEach(c => c.addEventListener('click', () => applyFilter(c.dataset.filter)));
$$('[data-filter-link]').forEach(a => a.addEventListener('click', () => applyFilter(a.dataset.filterLink)));

/* ---------- Aggiungi al carrello: + → taglia → carrello ---------- */
const cart = new Map();   // chiave "id-taglia" → { p, size, qty }
grid.addEventListener('click', e => {
  const card = e.target.closest('.card');
  if (!card) return;
  if (e.target.closest('.add')) {
    const open = card.classList.contains('is-picking');
    $$('.card.is-picking', grid).forEach(c => c.classList.remove('is-picking'));
    card.classList.toggle('is-picking', !open);
    return;
  }
  const sizeBtn = e.target.closest('[data-size]');
  if (sizeBtn && !sizeBtn.disabled) {
    const p = PRODUCTS.find(x => x.id === +card.dataset.id);
    const key = `${p.id}-${sizeBtn.dataset.size}`;
    const item = cart.get(key) || { p, size: sizeBtn.dataset.size, qty: 0 };
    item.qty++;
    cart.set(key, item);
    card.classList.remove('is-picking');
    renderCart();
    bumpBag();
    toast(`${p.name} · taglia ${item.size} aggiunta`);
  }
});

const bag = $('[data-open-cart]');
const bagN = $('[data-bag-n]');
function bumpBag() {
  bag.classList.remove('bump');
  void bag.offsetWidth;
  bag.classList.add('bump');
}

const list = $('[data-cart-list]');
const FREE = 80;
function renderCart() {
  const items = [...cart.entries()];
  const count = items.reduce((s, [, it]) => s + it.qty, 0);
  const total = items.reduce((s, [, it]) => s + it.qty * it.p.price, 0);
  bagN.textContent = count;
  bag.classList.toggle('has', count > 0);
  $('[data-cart-n]').textContent = `(${count})`;
  $('[data-total]').textContent = euro(total);
  const left = Math.max(0, FREE - total);
  $('[data-ship-t]').textContent = left ? `Aggiungi ${euro(left)} per la spedizione gratuita` : 'Spedizione gratuita sbloccata ✓';
  $('[data-ship-bar]').style.width = `${Math.min(100, (total / FREE) * 100)}%`;
  list.innerHTML = items.length ? items.map(([key, it]) => `
    <li class="ci">
      <img src="${img(it.p.img, 200)}" alt="">
      <div><h4>${it.p.name}</h4><p>${it.p.label} · Taglia ${it.size}</p>
        <div class="qty"><button data-q="-1" data-k="${key}" aria-label="Togli uno">−</button><span>${it.qty}</span><button data-q="1" data-k="${key}" aria-label="Aggiungi uno">+</button></div>
      </div>
      <b>${euro(it.qty * it.p.price)}</b>
    </li>`).join('') : '<li class="cart-empty">Il carrello è vuoto.</li>';
}
list.addEventListener('click', e => {
  const b = e.target.closest('[data-q]');
  if (!b) return;
  const it = cart.get(b.dataset.k);
  it.qty += +b.dataset.q;
  if (it.qty <= 0) cart.delete(b.dataset.k);
  renderCart();
});

const drawer = $('[data-cart]');
const veil = $('[data-veil]');
function setCart(open) {
  drawer.classList.toggle('is-open', open);
  drawer.setAttribute('aria-hidden', !open);
  if (open) { veil.hidden = false; requestAnimationFrame(() => veil.classList.add('is-on')); }
  else { veil.classList.remove('is-on'); setTimeout(() => { veil.hidden = true; }, 400); }
}
bag.addEventListener('click', () => setCart(true));
$('[data-close-cart]').addEventListener('click', () => setCart(false));
veil.addEventListener('click', () => setCart(false));
addEventListener('keydown', e => e.key === 'Escape' && setCart(false));
$('[data-checkout]').addEventListener('click', () => toast(cart.size ? 'Demo: qui partirebbe il pagamento' : 'Il carrello è vuoto'));

/* ---------- Avviso ---------- */
const toastEl = $('[data-toast]');
let toastT;
function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('is-on');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
}

/* ---------- Newsletter (finta) ---------- */
$('[data-news]').addEventListener('submit', e => {
  e.preventDefault();
  $('[data-news-ok]').hidden = false;
  e.target.reset();
});

$('[data-year]').textContent = new Date().getFullYear();

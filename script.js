// ✏️ Email a cui arrivano le richieste del modulo contatti
const EMAIL = "studio@sourcelab.it";

// lingua della pagina: le pagine in /en/ hanno <html lang="en">
const EN = document.documentElement.lang === "en";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = matchMedia("(hover: hover)").matches;
document.getElementById("year").textContent = new Date().getFullYear();

/* ============================================================
   UTILITÀ: divide un testo in parole (per le animazioni)
   ============================================================ */
function splitWords(el, step = 45) {
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) return frag.append(" ");
          const w = document.createElement("span");
          w.className = "w";
          const s = document.createElement("span");
          s.textContent = part;
          s.style.transitionDelay = `${i++ * step}ms`;
          w.append(s);
          frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
    });
  };
  walk(el);
}

/* ============================================================
   SCROLL FLUIDO (Lenis)
   ============================================================ */
let lenis = null;
if (window.Lenis && !reduceMotion) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1 });
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    const target = id === "#top" || id === "#" ? 0 : document.querySelector(id);
    if (target === null) return;
    e.preventDefault();
    if (menu.classList.contains("is-open")) setMenu(false); // chiude il menu prima di scorrere
    requestAnimationFrame(() => {
      if (lenis) lenis.scrollTo(target, { offset: -40, duration: 1.6 });
      else (target === 0 ? document.body : target).scrollIntoView({ behavior: "smooth" });
    });
  });
});

/* ============================================================
   CARICAMENTO INIZIALE
   1. Schermo viola: un piccolo logo a pixel cambia forma (S → L → goccia)
      mentre il nome si svela e il contatore arriva a 100
   2. Lo schermo viola si scompone in pixel che spariscono a ondate
      dal centro verso i bordi e scoprono il sito
   ============================================================ */
const heroTitle = document.getElementById("hero-title");
splitWords(heroTitle, 40);

const loader = document.getElementById("loader");
const LOADER_MS = 2000; // ✏️ durata della prima fase (ms)

const PIXEL_FRAMES = [
  // S
  ".####" + "#...." + ".###." + "....#" + "####.",
  // L
  "#...." + "#...." + "#...." + "#...." + "#####",
  // goccia
  "..#.." + ".###." + "#####" + "#####" + ".###.",
];

function finishIntro() {
  document.body.classList.remove("is-loading");
  heroTitle.classList.add("is-in");
  lenis?.start();
}

// arrivando da un'altra pagina del sito il caricamento non si ripete (c'è già il cambio a quadrati)
let fromPage = false;
try { fromPage = !!sessionStorage.getItem("sl-pt"); } catch (e) {}
if (reduceMotion || fromPage) {
  loader.remove();
  finishIntro();
} else {
  document.body.classList.add("is-loading");
  lenis?.stop();

  // logo a pixel
  const mark = document.getElementById("loader-mark");
  const cells = Array.from({ length: 25 }, () => mark.appendChild(document.createElement("i")));
  const showFrame = (pattern) => cells.forEach((c, i) => {
    c.style.transitionDelay = `${(i % 5) * 25 + Math.floor(i / 5) * 25}ms`;
    c.classList.toggle("on", pattern[i] === "#");
  });
  showFrame(cells.map(() => (Math.random() > 0.55 ? "#" : ".")).join(""));
  PIXEL_FRAMES.forEach((f, n) => setTimeout(() => showFrame(f), 450 + n * 480));

  // contatore 000 → 100
  const num = document.getElementById("loader-num");
  const t0 = performance.now();
  const counter = setInterval(() => {
    const p = Math.min(1, (performance.now() - t0) / LOADER_MS);
    num.textContent = String(Math.round((1 - Math.pow(1 - p, 2)) * 100)).padStart(3, "0");
    if (p >= 1) clearInterval(counter);
  }, 30);

  // canvas: lo schermo viola è fatto di "pixel" quadrati, come il logo.
  // All'uscita i pixel si rimpiccioliscono e ruotano, a ondate dal centro verso i bordi.
  const lc = document.getElementById("loader-canvas");
  const lctx = lc.getContext("2d");
  const PRIMARY = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();
  const ACCENT = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  let LW = 0, LH = 0, tiles = [];
  const sizeLoader = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    LW = innerWidth; LH = innerHeight;
    lc.width = LW * d; lc.height = LH * d;
    lctx.setTransform(d, 0, 0, d, 0, 0);
    const size = Math.max(LW, LH) / 16; // ✏️ dimensione dei pixel
    const cols = Math.ceil(LW / size) + 1, rows = Math.ceil(LH / size) + 1;
    const maxD = Math.hypot(cols / 2, rows / 2);
    tiles = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const d = Math.hypot(x + 0.5 - cols / 2, y + 0.5 - rows / 2) / maxD;
      tiles.push({ x: x * size, y: y * size, s: size, delay: d * 0.55 + Math.random() * 0.12 });
    }
  };
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const paint = (t) => { // t in secondi dall'inizio dell'uscita (-1 = schermo pieno)
    lctx.clearRect(0, 0, LW, LH);
    if (t < 0) { lctx.fillStyle = PRIMARY; lctx.fillRect(0, 0, LW, LH); return; }
    tiles.forEach((tl) => {
      const p = Math.min(1, Math.max(0, (t - tl.delay) / 0.55));
      if (p >= 1) return;
      const k = 1 - ease(p);
      const s = tl.s * k + 0.6; // +0.6 evita righe sottili tra i pixel
      lctx.save();
      lctx.translate(tl.x + tl.s / 2, tl.y + tl.s / 2);
      lctx.rotate(ease(p) * 0.8);
      // per un attimo, mentre spariscono, i pixel lampeggiano col colore accento
      lctx.fillStyle = p > 0.15 && p < 0.35 && tl.delay % 0.1 < 0.012 ? ACCENT : PRIMARY;
      lctx.fillRect(-s / 2, -s / 2, s, s);
      lctx.restore();
    });
  };
  sizeLoader();
  paint(-1);
  addEventListener("resize", () => { if (loader.isConnected) { sizeLoader(); paint(-1); } });

  const openHole = () => {
    loader.classList.add("is-leaving");
    const start = performance.now();
    setTimeout(finishIntro, 200);
    const frame = (now) => {
      const t = (now - start) / 1000;
      paint(t);
      if (t < 1.3) requestAnimationFrame(frame);
      else loader.remove();
    };
    requestAnimationFrame(frame);
  };
  setTimeout(openHole, LOADER_MS + 150);
  // sicurezza: se qualcosa va storto il sito si mostra comunque
  setTimeout(() => { if (loader.isConnected) { loader.remove(); finishIntro(); } }, LOADER_MS + 4000);
}

/* ============================================================
   02 LAVORI: carosello di anteprime (si trascina) + concept a schermo intero
   ============================================================ */
const cmodal = document.getElementById("cmodal");
const cTitle = document.getElementById("cmodal-title");
const slides = [...cmodal.querySelectorAll(".slide")];
const NAMES = EN
  ? ["Brace — Restaurant", "Ferri & Associati — Accountants", "NORDA — Online store"]
  : ["Brace — Ristorante", "Ferri & Associati — Commercialisti", "NORDA — Negozio online"];
let currentConcept = 0;
// i concept "dal vivo": il sito demo vero, in scala dentro il mockup
const fitLive = (scr) => {
  const f = scr.querySelector(".live");
  if (!f || !scr.clientWidth) return;
  const w = Number(f.dataset.w), k = scr.clientWidth / w;
  f.style.width = `${w}px`;
  f.style.height = `${Math.ceil(scr.clientHeight / k)}px`;
  f.style.transform = `scale(${k})`;
  if (!f.src) f.src = f.dataset.src;
};
/* Visita automatica: il prototipo scorre da solo, lentamente.
   Un clic ti dà il comando; dopo qualche secondo senza toccarlo riparte da dove sei. */
const touchUI = matchMedia("(hover: none)").matches;
const lives = [...cmodal.querySelectorAll(".live")].map((f) => {
  const scr = f.parentElement;
  const phone = scr.classList.contains("phone__screen");
  const cover = document.createElement("button");
  cover.type = "button";
  cover.className = "live-cover";
  cover.innerHTML = `<span><i class="live-dot"></i>${EN ? `${touchUI ? "Tap" : "Click"} to ${phone ? "try it" : "explore it yourself"}` : `${touchUI ? "Tocca" : "Clicca"} per ${phone ? "provarlo" : "esplorarlo tu"}`}</span>`;
  scr.append(cover);
  const L = { f, scr, y: 0, idle: 0, hold: 0, seen: false, speed: phone ? 220 : 200 };
  const wake = () => { L.idle = performance.now(); };
  cover.addEventListener("click", () => {
    scr.classList.add("is-live");
    wake();
    f.focus?.();
  });
  // ogni gesto dentro il prototipo rimanda la ripresa della visita
  f.addEventListener("load", () => {
    const w = f.contentWindow;
    ["wheel", "pointermove", "pointerdown", "touchstart", "keydown"].forEach((ev) => w.addEventListener(ev, wake, { passive: true }));
    L.y = 0;
    L.hold = performance.now() + 2800; // lascia finire l'intro del sito
  });
  return L;
});
const visIO = new IntersectionObserver((es) => es.forEach((e) => {
  const L = lives.find((l) => l.scr === e.target);
  if (L) L.seen = e.isIntersecting;
}), { root: cmodal, threshold: 0.25 });
lives.forEach((L) => visIO.observe(L.scr));
let lastT = performance.now();
(function autoplay(t) {
  const dt = Math.min(64, t - lastT) / 1000;
  lastT = t;
  if (cmodal.classList.contains("is-open") && !reduceMotion) {
    lives.forEach((L) => {
      const w = L.f.contentWindow, d = L.f.contentDocument;
      if (!L.seen || !w || !d || !d.body || !L.scr.closest(".slide.is-on")) return;
      if (L.scr.classList.contains("is-live")) {
        if (t - L.idle < 6000) return;
        L.scr.classList.remove("is-live"); // nessun gesto da un po': riparte la visita
        L.y = w.scrollY;
      }
      if (t < L.hold) return;
      const max = d.documentElement.scrollHeight - w.innerHeight;
      if (L.y >= max - 1) { // in fondo: pausa, poi si ricomincia dall'inizio
        L.y = 0;
        L.hold = t + 1800;
        w.scrollTo({ top: 0, behavior: "instant" });
        return;
      }
      L.y = Math.min(max, L.y + L.speed * dt);
      if (L.y >= max - 1) L.hold = t + 2500;
      w.scrollTo({ top: Math.round(L.y), behavior: "instant" });
    });
  }
  requestAnimationFrame(autoplay);
})(lastT);
const sizeScreens = () => cmodal.querySelectorAll(".slide.is-on .browser__screen, .slide.is-on .phone__screen")
  .forEach((s) => { s.style.setProperty("--h", `${s.clientHeight}px`); fitLive(s); });
const showConcept = (i) => {
  currentConcept = (i + slides.length) % slides.length;
  slides.forEach((s, k) => s.classList.toggle("is-on", k === currentConcept));
  cmodal.querySelectorAll(".is-live").forEach((s) => s.classList.remove("is-live"));
  cTitle.textContent = NAMES[currentConcept];
  cmodal.scrollTop = 0;
  requestAnimationFrame(sizeScreens);
};
const openConcept = (i) => {
  showConcept(i);
  cmodal.classList.add("is-open");
  cmodal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  lenis?.stop();
};
const closeConcept = () => {
  cmodal.classList.remove("is-open");
  cmodal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  lenis?.start();
};
/* Griglia dei concept: clic (o Invio) apre il caso studio.
   Col mouse, sopra la foto compare l'anteprima del sito che scorre piano:
   - brace e NORDA: il sito demo vero, caricato solo al primo passaggio
   - Ferri: la stessa pagina disegnata nel caso studio */
const csCards = [...document.querySelectorAll(".cs-card")];
csCards.forEach((card) => {
  const open = () => openConcept(Number(card.dataset.concept));
  card.addEventListener("click", open);
  card.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), open()));
});
if (canHover) csCards.forEach((card) => {
  const scr = card.querySelector(".cs-screen");
  let f = null, raf = 0, t0 = 0;
  const fit = () => {
    if (!f) return;
    const k = scr.clientWidth / 1440;
    f.style.height = `${Math.ceil(scr.clientHeight / k)}px`;
    f.style.transform = `scale(${k})`;
  };
  const build = () => {
    if (scr.firstChild) return;
    if (card.dataset.prev) {
      f = document.createElement("iframe");
      f.className = "cs-live"; f.tabIndex = -1; f.title = ""; f.setAttribute("aria-hidden", "true");
      f.src = card.dataset.prev;
      scr.append(f); fit();
    } else {
      const page = cmodal.querySelector(`.slide[data-slide="${card.dataset.concept}"] .browser__screen .page`);
      if (page) scr.append(page.cloneNode(true));
    }
    scr.style.setProperty("--h", `${scr.clientHeight}px`);
  };
  // scorrimento lento della pagina demo finché il mouse resta sulla scheda
  const roll = (now) => {
    const w = f?.contentWindow;
    if (w && w.document?.body) {
      const y = Math.max(0, (now - t0 - 350) / 1000) * 280;   // ✏️ velocità: 280px al secondo, dopo una pausa
      w.scrollTo({ top: y % Math.max(1, w.document.documentElement.scrollHeight - w.innerHeight), behavior: "instant" });
    }
    raf = requestAnimationFrame(roll);
  };
  card.addEventListener("pointerenter", () => {
    build();
    if (f && !reduceMotion) { t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(roll); }
  });
  card.addEventListener("pointerleave", () => {
    cancelAnimationFrame(raf);
    setTimeout(() => { if (!card.matches(":hover")) f?.contentWindow?.scrollTo({ top: 0, behavior: "instant" }); }, 500);
  });
  addEventListener("resize", () => { fit(); scr.style.setProperty("--h", `${scr.clientHeight}px`); });

  // la finestrella insegue il cursore: centrata sul mouse, con un ritardo morbido
  const fl = card.querySelector(".cs-fl"), media = card.querySelector(".cs-media");
  const p = { x: 0, y: 0, tx: 0, ty: 0 };
  let follow = 0;
  const place = () => fl.style.transform = `translate3d(${(p.x - fl.offsetWidth / 2).toFixed(1)}px, ${(p.y - fl.offsetHeight / 2).toFixed(1)}px, 0)`;
  const chase = () => {
    p.x += (p.tx - p.x) * 0.16; p.y += (p.ty - p.y) * 0.16;          // ✏️ 0.16 = quanto è svelta a seguire
    place();
    follow = Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.3 ? requestAnimationFrame(chase) : 0;
  };
  const aim = (e, jump) => {
    const r = media.getBoundingClientRect();
    p.tx = e.clientX - r.left; p.ty = e.clientY - r.top;
    if (jump || reduceMotion) { p.x = p.tx; p.y = p.ty; place(); return; }
    if (!follow) follow = requestAnimationFrame(chase);
  };
  // i quadratini: sette punti presi a caso sul bordo della finestrella
  const scatter = () => fl.querySelectorAll(".cs-dots i").forEach((d) => {
    const side = Math.random() < 0.5, k = Math.round(Math.random() * 6) / 6;
    d.style.left = `${(side ? k : Math.round(Math.random())) * 100}%`;
    d.style.top = `${(side ? Math.round(Math.random()) : k) * 100}%`;
  });
  media.addEventListener("pointerenter", (e) => { scatter(); aim(e, true); });
  media.addEventListener("pointermove", (e) => aim(e));
});
cmodal.querySelector(".cmodal__close").addEventListener("click", closeConcept);
cmodal.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => showConcept(currentConcept + Number(b.dataset.step))));
addEventListener("keydown", (e) => {
  if (!cmodal.classList.contains("is-open")) return;
  if (e.key === "Escape") closeConcept();
  if (e.key === "ArrowRight") showConcept(currentConcept + 1);
  if (e.key === "ArrowLeft") showConcept(currentConcept - 1);
});
addEventListener("resize", sizeScreens);

/* ============================================================
   PACCHETTI + CONTATTI: scegli un pacchetto a sinistra,
   la "richiesta" a destra si aggiorna da sola
   ============================================================ */
const goForm = document.getElementById("contact-form");
if (goForm && goForm.classList.contains("go-grid")) {
  const tPack = goForm.querySelector("[data-t-pack]");
  const tTime = goForm.querySelector("[data-t-time]");
  const tWho = goForm.querySelector("[data-t-who]");
  const weeks = [...goForm.querySelectorAll(".go-weeks i")];
  const weeksBox = goForm.querySelector(".go-weeks");
  // numero della richiesta: anno + giorno dell'anno (cambia ogni giorno)
  const now = new Date(), day = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
  goForm.querySelector("[data-t-no]").textContent = `SL—${String(now.getFullYear()).slice(2)}/${String(day).padStart(3, "0")}`;
  const sync = (animate) => {
    const opt = goForm.querySelector(".go-opt input:checked")?.closest(".go-opt");
    if (!opt) return;
    const w = Number(opt.dataset.weeks);
    const name = opt.querySelector(".go-name").textContent;
    if (animate && !reduceMotion) {
      tPack.classList.remove("is-swap"); void tPack.offsetWidth; tPack.classList.add("is-swap");
    }
    tPack.textContent = name;
    tTime.textContent = opt.dataset.time;
    // quadratini: uno per settimana; manutenzione = un quadratino che gira, "non lo so" = vuoti
    weeksBox.classList.toggle("is-loop", w === 0);
    weeks.forEach((q, i) => {
      q.classList.toggle("on", w > 0 && i < w);
      q.style.transitionDelay = `${i * 40}ms`;
    });
  };
  goForm.querySelectorAll('input[name="servizio"]').forEach((r) => r.addEventListener("change", () => sync(true)));
  goForm.querySelector('input[name="nome"]').addEventListener("input", (e) => {
    tWho.textContent = e.target.value.trim() || tWho.dataset.empty;
  });
  sync(false);
}

/* ============================================================
   REVEAL ALLO SCROLL
   ============================================================ */
// titoli delle sezioni: parole che salgono
document.querySelectorAll(".ed h2, .ed-statement").forEach((h) => {
  h.classList.remove("reveal");
  h.classList.add("split-words");
  splitWords(h, 55);
});

// nome gigante nel footer: le lettere salgono una alla volta
const footMark = document.querySelector(".ed-footer__mark");
if (footMark) footMark.innerHTML = [...footMark.textContent].map((ch, i) =>
  `<span style="transition-delay:${i * 45}ms">${ch === " " ? "&nbsp;" : ch}</span>`).join("");
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  });
}, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
document.querySelectorAll(".reveal").forEach((el, i) => {
  el.style.transitionDelay = `${(i % 3) * 90}ms`;
  io.observe(el);
});
document.querySelectorAll(".split-words, .ed-footer__mark").forEach((el) => io.observe(el));

/* ============================================================
   SCROLL: header, barra di avanzamento, parallasse hero
   ============================================================ */
const header = document.getElementById("header");
const progress = document.getElementById("progress");
const liquid = document.getElementById("liquid");
// ✏️ cambio colore: ogni sezione ha data-theme="light" o "dark";
//    quella al centro dello schermo decide il colore di tutta la pagina
const themed = [...document.querySelectorAll("[data-theme]")];
const onScroll = () => {
  const y = scrollY;
  header.classList.toggle("is-scrolled", y > 40);
  const mid = innerHeight * 0.5;
  const current = themed.find((s) => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
  if (current) document.documentElement.classList.toggle("theme-light", current.dataset.theme === "light");
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  // leggera parallasse: il logo liquido scende più lento del testo
  if (!reduceMotion && y < innerHeight * 1.2) {
    liquid.style.translate = `0 ${y * 0.35}px`;
    heroTitle.style.translate = `0 ${y * -0.12}px`;
  }
};
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);
onScroll();

/* ============================================================
   MENU
   ============================================================ */
const menu = document.getElementById("menu");
const menuBtn = document.getElementById("menu-btn");
const setMenu = (open) => {
  menu.classList.toggle("is-open", open);
  menu.setAttribute("aria-hidden", String(!open));
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.textContent = open ? (EN ? "Close" : "Chiudi") : "Menu";
  document.body.style.overflow = open ? "hidden" : "";
  open ? lenis?.stop() : lenis?.start();
};
menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));

/* ============================================================
   MODULO CONTATTI
   Per ora apre il programma di posta con la richiesta già compilata.
   Più avanti puoi collegarlo a un servizio come Formspree o Netlify Forms.
   ============================================================ */
document.getElementById("contact-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const d = new FormData(e.target);
  const subject = `${EN ? "Request" : "Richiesta"} ${d.get("servizio")} — ${d.get("nome")}`;
  const body = `${EN ? "Name" : "Nome"}: ${d.get("nome")}\nEmail: ${d.get("email")}\n${EN ? "Service" : "Servizio"}: ${d.get("servizio")}\n\n${d.get("messaggio")}`;
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  document.getElementById("form-status").textContent = EN ? "Thanks! Your email app is opening." : "Grazie! Si sta aprendo il tuo programma di posta.";
});

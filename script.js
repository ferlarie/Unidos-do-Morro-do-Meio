'use strict';

/* Sempre abrir no topo (hero) ao carregar ou recarregar */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
const toTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
toTop();
addEventListener('load', toTop);
addEventListener('pageshow', e => { if (e.persisted) toTop(); });

/* ================= CONFIGURAÇÃO (edite aqui) =================
   Imagens, notícias, jogadores e títulos agora ficam no index.html.
   Aqui ficam só os links e os dados da partida.
   Deixe "" enquanto não houver endereço oficial: nada é inventado. */
const CONFIG = {
  links: {
    instagram: 'https://www.instagram.com/SEU_PERFIL/',
    facebook: 'https://www.facebook.com/SUA_PAGINA/',
    mapa: 'https://www.google.com/maps/search/?api=1&query=Nome+do+Estadio+Joinville+SC'
  },
  match: {
    competition: 'Segundona Sicoob 2026',
    date: '2026-12-02T21:30:00-03:00', // troque pela data real do jogo
    home: 'Juventus', away: 'Unidos',
    stadium: 'Estádio Hermógenes de Brito, Iririú - Joinville - SC'
  }
};

/* ================= UTILITÁRIOS ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pad = n => String(Math.max(0, n)).padStart(2, '0');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let toastTimer;
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
function bindLink(el, url, label) {
  if (url) { el.href = url; return; }
  el.addEventListener('click', e => { e.preventDefault(); toast(`${label}: link ainda não configurado (CONFIG.links).`); });
}

/* Imagem que falhar ao carregar fica invisível, sem ícone quebrado */
function initImageFallback() {
  document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.classList.add('img-fail'); }, true);
  $$('img').forEach(img => { if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) img.classList.add('img-fail'); });
}

/* ================= PRELOADER ================= */
function initPreloader() {
  const bar = $('#preBar'), pre = $('#preloader');
  let p = 0, loaded = document.readyState === 'complete';
  addEventListener('load', () => { loaded = true; });
  const tick = setInterval(() => {
    p = Math.min(loaded ? 100 : 90, p + (loaded ? 14 : Math.random() * 8));
    bar.style.width = p + '%';
    if (p >= 100) { clearInterval(tick); setTimeout(finish, 350); }
  }, 120);
  function finish() {
    pre.classList.add('done');
    document.body.classList.remove('is-loading');
    document.body.classList.add('ready');
    setTimeout(() => pre.remove(), 800);
  }
}

/* ================= NAVBAR ================= */
function initNavbar() {
  const nav = $('#navbar'), links = $$('.nav-links a'), burger = $('#burger'), menu = $('#navLinks');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  links.map(a => $(a.getAttribute('href'))).filter(Boolean).forEach(s => spy.observe(s));
  const close = () => { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); };
  burger.addEventListener('click', () => {
    const open = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', String(open));
  });
  links.forEach(a => a.addEventListener('click', close));
}

/* ================= PARTIDA ================= */
function initMatch() {
  const m = CONFIG.match, date = new Date(m.date);
  if (isNaN(date)) return;
  const wd = date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  const dm = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  const hm = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h');
  $('#mComp').textContent = `Próxima partida · ${m.competition}`;
  $('#mWhen').textContent = `${wd} · ${dm} · ${hm}`;
$('#mVenue').textContent = [`${m.home} x ${m.away}`, m.stadium].filter(Boolean).join('\n');
  function update() {
    let d = date - Date.now();
    if (d <= 0) d = 0;
    const days = Math.floor(d / 864e5), h = Math.floor(d / 36e5) % 24, mi = Math.floor(d / 6e4) % 60, s = Math.floor(d / 1e3) % 60;
    $('#cdD').textContent = pad(days); $('#cdH').textContent = pad(h); $('#cdM').textContent = pad(mi); $('#cdS').textContent = pad(s);
    if (d === 0) clearInterval(timer);
  }
  update(); const timer = setInterval(update, 1000);

  $$('[data-link]').forEach(a => bindLink(a, CONFIG.links[a.dataset.link], a.textContent.trim()));
}

/* ================= MARQUEE ================= */
function initMarquee() {
  const track = $('#marquee'), group = $('.group', track); if (!group) return;
  const clone = group.cloneNode(true); clone.setAttribute('aria-hidden', 'true');
  track.appendChild(clone); // duas cópias idênticas: loop contínuo em -50%
}

/* ================= NOTÍCIAS / MODAL ================= */
function initNews() {
  const modal = $('#modal'), cards = $$('.hl-card');
  const open = i => {
    const c = cards[i]; if (!c) return;
    $('#mImg').src = $('img', c).src; $('#mImg').alt = $('strong', c).textContent;
    $('#mTag').textContent = c.dataset.tag; $('#mTitle').textContent = $('strong', c).textContent;
    $('#mMeta').textContent = c.dataset.date; $('#mText').textContent = $('.full', c).textContent.trim();
    modal.hidden = false; requestAnimationFrame(() => modal.classList.add('open'));
    document.body.style.overflow = 'hidden'; $('#modalX').focus();
  };
  const close = () => {
    modal.classList.remove('open'); document.body.style.overflow = '';
    setTimeout(() => { modal.hidden = true; }, 300);
  };
  $('#modalX').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });
  $$('[data-open]').forEach(b => b.addEventListener('click', () => open(+b.dataset.open)));

  const track = $('#hlTrack');
  let moved = false, down = false, sx = 0, sl = 0;
  track.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; });
  addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - sx; if (Math.abs(dx) > 5) { moved = true; track.classList.add('drag'); }
    track.scrollLeft = sl - dx;
  });
  addEventListener('pointerup', () => { if (down) { down = false; track.classList.remove('drag'); } });
  cards.forEach((c, i) => c.addEventListener('click', () => { if (moved) { moved = false; return; } open(i); }));
  const step = () => (cards[0]?.offsetWidth || 400) + 18;
  $('#hlNext').addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  $('#hlPrev').addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
}

/* ================= ELENCO ================= */
function initSquad() {
  const thumbs = $$('.thumb'), stage = $('#stage');
  let filter = 'all', list = [], idx = 0;
  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  function render() {
thumbs.forEach(t => { t.hidden = !(filter === 'all' || norm(t.dataset.pos).startsWith(norm(filter))); t.classList.remove('on'); });    list = thumbs.filter(t => !t.hidden);
    $('#pTot').textContent = pad(list.length);
    $$('#filters button').forEach(b => b.classList.toggle('on', b.dataset.f === filter));
    idx = 0; show(false);
  }
  function show(animate = true) {
    const t = list[idx];
    const apply = () => {
      if (!t) {
        $('#pName').textContent = ''; $('#pPhoto').innerHTML = ''; $('#pNick').textContent = 'Sem jogadores';
        ['#pPos', '#pNum', '#pH', '#pAge', '#pCity'].forEach(s => { $(s).textContent = ''; }); $('#pIdx').textContent = '00';
      } else {
        const d = t.dataset, big = $('img', t).cloneNode();
        big.removeAttribute('loading'); $('#pPhoto').replaceChildren(big);
        $('#pName').textContent = d.name; $('#pNick').textContent = d.name; $('#pPos').textContent = d.role || d.pos;
        $('#pNum').textContent = d.num; $('#pH').textContent = d.h; $('#pAge').textContent = d.age; $('#pCity').textContent = d.city;
        $('#pIdx').textContent = pad(idx + 1);
        thumbs.forEach(x => x.classList.toggle('on', x === t));
        const box = $('#thumbs'), r = t.getBoundingClientRect(), b = box.getBoundingClientRect();
box.scrollBy({ left: r.left - b.left - (b.width - r.width) / 2, behavior: reduced ? 'auto' : 'smooth' });
      }
      stage.classList.remove('swap');
    };
    if (!animate || reduced) return apply();
    stage.classList.add('swap'); setTimeout(apply, 260);
  }
  const go = d => { if (!list.length) return; idx = (idx + d + list.length) % list.length; show(); };
  $('#pNext').addEventListener('click', () => go(1));
  $('#pPrev').addEventListener('click', () => go(-1));
  $('#filters').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { filter = b.dataset.f; render(); } });
  thumbs.forEach(t => t.addEventListener('click', () => { idx = list.indexOf(t); show(); }));
  let tx = 0;
  stage.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
  render();
}

/* ================= TÍTULOS ================= */
function initTitles() {
  const items = $$('#trList li'), imgs = $$('#trophy img');
  const select = i => {
    items.forEach((li, k) => li.classList.toggle('on', k === i));
    imgs.forEach((im, k) => im.classList.toggle('on', k === i));
    $('#trLabel').textContent = $('strong', items[i]).textContent;
  };
  items.forEach((li, i) => {
    li.addEventListener('mouseenter', () => select(i));
    li.addEventListener('focus', () => select(i));
    li.addEventListener('click', () => select(i));
  });
  $('#trophy').addEventListener('click', () => {
    select((items.findIndex(li => li.classList.contains('on')) + 1) % items.length);
  });
  select(0);
}

/* ================= REVEAL ================= */
function initReveal() {
  $$('.matches>*:not(img),.hl-intro,.squad>*:not(img),.trophies>*,.cta>*:not(img)').forEach(el => el.classList.add('reveal'));
  if (!('IntersectionObserver' in window)) return $$('.reveal').forEach(e => e.classList.add('in'));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));
}

/* ================= INIT ================= */
function safe(fn) { try { fn(); } catch (err) { console.error(`[${fn.name}]`, err); } }
document.addEventListener('DOMContentLoaded', () => {
  [initImageFallback, initPreloader, initNavbar, initMatch, initMarquee, initNews, initSquad, initTitles, initReveal].forEach(safe);
});
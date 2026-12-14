/* ==========================================================
   Tuzla izlazi — logika stranice
   Rute (hash):  #pocetna              početna
                 #<kategorija>         lista kartica
                 #<kategorija>-<slug>  detalji (modal)
   (obični nazivi bez "/", da rute rade i kad je stranica objavljena kao artifact)
   ========================================================== */
(() => {
  'use strict';

  const CATS = window.CATEGORIES;
  const DATA = window.PLACES;
  const ORDER = ['kafici', 'restorani', 'nocni', 'dogadjaji'];

  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Ikone ----------
     Originalni set ikona je u js/icons.js (window.TZ_ICONS), 24×24, linijski crtež. */
  const ICONS = window.TZ_ICONS || {};
  const icon = (name) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  /* ---------- Pomoćne funkcije ---------- */
  const PRICE_LABELS = ['', 'Povoljno', 'Umjereno', 'Malo skuplje', 'Skuplje'];
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec'];

  const fmtRating = (v) => Number(v).toFixed(1).replace('.', ',');
  const fmtCount = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const reviewsWord = (n) => {
    const d = n % 10, h = n % 100;
    return d >= 2 && d <= 4 && (h < 12 || h > 14) ? 'recenzije' : 'recenzija';
  };
  const norm = (s) => String(s || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '');

  const starsHTML = (r) =>
    `<span class="stars" style="--pct:${((r / 5) * 100).toFixed(1)}%" role="img" aria-label="Ocjena ${fmtRating(r)} od 5">★★★★★</span>`;

  const dots = (level) => {
    const l = Math.max(1, Math.min(4, Number(level) || 1));
    return '<b>●</b>'.repeat(l) + '<i>●</i>'.repeat(4 - l);
  };

  const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const parseDate = (iso) => (iso ? new Date(iso + 'T12:00:00') : null);
  const isPast = (item) => {
    const end = parseDate(item.dateEnd || item.dateStart);
    return end ? end < startOfToday() : false;
  };

  const posStyle = (item) => (item.pos ? ` style="object-position:${esc(item.pos)}"` : '');
  const addressOf = (item) => (item.venue ? `${item.venue}, ${item.address}` : item.address);
  const mapQueryOf = (item) => item.mapQuery || `${item.name}, ${item.address}`;
  const domainOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };

  /* ---------- Kartica ---------- */
  function cardHTML(item, cat, { showCat = false } = {}) {
    const isEvent = cat === 'dogadjaji';
    const d = isEvent ? parseDate(item.dateStart) : null;
    const past = isEvent && isPast(item);
    const ongoing = isEvent && !past && d && d <= new Date();
    const r = item.rating;
    const stamp = !d ? ''
      : item.dateEstimated
        ? `<span class="date-stamp est" title="Okvirni termin"><b>${MONTHS[d.getMonth()]}</b>${d.getFullYear()}</span>`
        : `<span class="date-stamp"><b>${d.getDate()}</b>${MONTHS[d.getMonth()]}</span>`;

    return `
      <a class="card${past ? ' is-past' : ''}" href="#${cat}-${esc(item.slug)}" data-cat="${cat}">
        <div class="card-media">
          <img src="${esc(item.image.file)}" alt="${esc(item.name)}" loading="lazy" decoding="async"${posStyle(item)}>
          ${item.type ? `<span class="badge">${esc(item.type)}</span>` : ''}
          ${r ? `<span class="rating-chip">★ ${fmtRating(r.value)}</span>` : ''}
          ${stamp}
          ${past ? '<span class="past-flag">Završeno</span>' : ''}
          ${ongoing ? '<span class="past-flag live">U toku</span>' : ''}
        </div>
        <div class="card-body">
          ${showCat ? `<span class="card-cat">${esc(CATS[cat].singular)}</span>` : ''}
          <h3>${esc(item.name)}</h3>
          <p class="meta">${icon('pin')}<span>${esc(addressOf(item))}</span></p>
          <p class="meta">${icon(isEvent ? 'calendar' : 'clock')}<span>${esc(isEvent ? item.date : item.hours)}</span></p>
          <div class="card-foot">
            ${r ? `<span class="card-rating">${starsHTML(r.value)}<strong>${fmtRating(r.value)}</strong></span>` : '<span class="card-rating no-rating">Još bez ocjene</span>'}
            <span class="price" title="Cijene: ${PRICE_LABELS[item.priceLevel]}">${dots(item.priceLevel)}</span>
          </div>
        </div>
      </a>`;
  }

  /* ---------- Navigacija i pločice ---------- */
  // 3D ilustracija kategorije (generisano Codex imagegen alatom, images/ikone/).
  const art = (cat, size) =>
    `<img src="images/ikone/${cat}.png" alt="" width="${size}" height="${size}" decoding="async">`;

  function renderNav() {
    $('#nav').innerHTML = ORDER.map((c) =>
      `<a href="#${c}" data-cat="${c}" data-nav="${c}">${art(c, 26)}${esc(CATS[c].title)}</a>`).join('');

    $('#tiles').innerHTML = ORDER.map((c) => {
      const n = DATA[c].length;
      return `
        <a class="tile" href="#${c}" data-cat="${c}">
          <span class="tile-art">${art(c, 96)}</span>
          <span class="arrow">${icon('arrow')}</span>
          <div>
            <strong>${esc(CATS[c].title)}</strong><br>
            <small>${n} ${esc(c === 'dogadjaji' ? 'događaja' : 'mjesta')}</small>
          </div>
        </a>`;
    }).join('');
  }

  function setActiveNav(cat) {
    document.querySelectorAll('[data-nav]').forEach((a) => {
      const on = a.dataset.nav === cat;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ---------- Početna ---------- */
  function renderHome() {
    const events = [...DATA.dogadjaji]
      .filter((e) => !isPast(e))
      .sort((a, b) => (a.dateStart || '').localeCompare(b.dateStart || ''))
      .slice(0, 3);
    $('#home-events').hidden = events.length === 0;
    $('#home-events-grid').innerHTML = events.map((e) => cardHTML(e, 'dogadjaji')).join('');

    const top = ['kafici', 'restorani', 'nocni'].map((c) => {
      const best = [...DATA[c]].sort(byRating)[0];
      return best ? cardHTML(best, c, { showCat: true }) : '';
    });
    $('#home-top-grid').innerHTML = top.join('');
  }

  /* ---------- Kategorija ---------- */
  const SORTS = {
    rating: { label: 'Najbolje ocijenjeno', fn: (a, b) => byRating(a, b) },
    name: { label: 'Naziv (A–Ž)', fn: (a, b) => a.name.localeCompare(b.name, 'bs') },
    price: { label: 'Najpovoljnije', fn: (a, b) => a.priceLevel - b.priceLevel || byRating(a, b) },
    date: {
      label: 'Najskorije',
      fn: (a, b) => (isPast(a) - isPast(b)) || (a.dateStart || '9999').localeCompare(b.dateStart || '9999'),
    },
  };
  function byRating(a, b) {
    return (b.rating?.value || 0) - (a.rating?.value || 0) || (b.rating?.count || 0) - (a.rating?.count || 0);
  }

  const state = { cat: null, query: '', type: '', sort: 'rating' };

  function enterCategory(cat) {
    const c = CATS[cat];
    state.cat = cat;
    state.query = '';
    state.type = '';
    state.sort = cat === 'dogadjaji' ? 'date' : 'rating';

    document.body.dataset.cat = cat;
    $('#cat-icon').innerHTML = art(cat, 112);
    $('#cat-heading').textContent = c.heading;
    $('#cat-intro').textContent = c.intro;
    $('#search').value = '';

    const sortKeys = cat === 'dogadjaji' ? ['date', 'rating', 'price', 'name'] : ['rating', 'price', 'name'];
    $('#sort').innerHTML = sortKeys.map((k) => `<option value="${k}">${SORTS[k].label}</option>`).join('');
    $('#sort').value = state.sort;

    const types = [...new Set(DATA[cat].map((i) => i.type).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'bs'));
    $('#chips').innerHTML = types.length > 1
      ? [`<button type="button" class="chip" data-type="" aria-pressed="true">Sve</button>`,
        ...types.map((t) => `<button type="button" class="chip" data-type="${esc(t)}" aria-pressed="false">${esc(t)}</button>`)].join('')
      : '';

    renderGrid();
  }

  function renderGrid() {
    const q = norm(state.query.trim());
    const list = DATA[state.cat]
      .filter((i) => !state.type || i.type === state.type)
      .filter((i) => !q || norm([i.name, i.address, i.venue, i.type, i.description].join(' ')).includes(q))
      .sort(SORTS[state.sort].fn);

    $('#grid').innerHTML = list.map((i) => cardHTML(i, state.cat)).join('');
    $('#empty').hidden = list.length > 0;
    const total = DATA[state.cat].length;
    $('#result-count').textContent = list.length === total ? `Prikazano: ${total}` : `Prikazano: ${list.length} od ${total}`;
  }

  /* ---------- Detalji (modal) ---------- */
  let lastFocus = null;

  // Kad je stranica ugrađena u drugu stranicu (npr. objavljena kao artifact), Google Maps
  // iframe je blokiran, pa se umjesto ugrađene mape prikazuje kartica s dugmetom za mapu.
  const IN_FRAME = (() => { try { return window.self !== window.top; } catch { return true; } })();

  function detailHTML(item, cat) {
    const c = CATS[cat];
    const isEvent = cat === 'dogadjaji';
    const r = item.rating;
    const q = mapQueryOf(item);
    const embed = `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=16&hl=bs&output=embed`;
    const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
    const L = item.links || {};
    const links = [
      L.website && `<a class="btn ghost" href="${esc(L.website)}" target="_blank" rel="noopener">${icon('globe')} Web stranica</a>`,
      L.tickets && `<a class="btn ghost" href="${esc(L.tickets)}" target="_blank" rel="noopener">${icon('ticket')} Ulaznice</a>`,
      L.info && `<a class="btn ghost" href="${esc(L.info)}" target="_blank" rel="noopener">${icon('globe')} Više informacija</a>`,
      L.instagram && `<a class="btn ghost" href="${esc(L.instagram)}" target="_blank" rel="noopener">${icon('instagram')} Instagram</a>`,
      L.facebook && `<a class="btn ghost" href="${esc(L.facebook)}" target="_blank" rel="noopener">${icon('facebook')} Facebook</a>`,
    ].filter(Boolean);

    const ratingLine = r ? `
      <div class="rating-row">
        ${starsHTML(r.value)}
        <strong>${fmtRating(r.value)}</strong>
        <span>/ 5 · ${r.note ? esc(r.note) + ', ' : ''}${esc(r.source)}${r.count ? ` · ${fmtCount(r.count)} ${reviewsWord(r.count)}` : ''}</span>
      </div>` : '<div class="rating-row"><span>Ocjena za ovo mjesto još nije dostupna.</span></div>';

    const prices = (item.prices || []).map(([label, val]) =>
      `<li><span>${esc(label)}</span><b>${esc(val)}</b></li>`).join('');

    return `
      <div class="detail-hero">
        <img src="${esc(item.image.file)}" alt="${esc(item.name)}"${posStyle(item)}>
        <div class="detail-hero-text">
          <span class="badge">${esc(item.type || c.singular)}</span>
          <h2 id="detail-title">${esc(item.name)}</h2>
          <p>${icon('pin')} ${esc(addressOf(item))}</p>
        </div>
      </div>
      <div class="detail-body">
        <div class="detail-main">
          ${ratingLine}
          <p class="desc">${esc(item.description)}</p>

          <div class="facts">
            <div class="fact">${icon(isEvent ? 'calendar' : 'clock')}
              <div><span class="fact-label">${isEvent ? 'Datum i vrijeme' : 'Radno vrijeme'}</span>${esc(isEvent ? item.date : item.hours)}</div>
            </div>
            <div class="fact">${icon('pin')}
              <div><span class="fact-label">Adresa</span>${esc(addressOf(item))}</div>
            </div>
          </div>

          <section class="price-box" aria-labelledby="price-title">
            <div class="price-head">
              <h3 id="price-title">${icon('wallet')} Kako se kreću cijene</h3>
              <span class="price-tag"><span class="price">${dots(item.priceLevel)}</span>${PRICE_LABELS[item.priceLevel]}</span>
            </div>
            <ul class="price-list">${prices}</ul>
            <p class="fine">Cijene su okvirne (u KM) i mogu se promijeniti.</p>
          </section>
          ${item.note ? `<p class="note">${esc(item.note)}</p>` : ''}
        </div>

        <aside class="detail-side">
          <div class="map-wrap">
            ${IN_FRAME
              ? `<div class="map-static">
                   <span class="map-pin">${icon('pin')}</span>
                   <span class="map-label">${esc(item.name)}<small>${esc(addressOf(item))}</small></span>
                 </div>`
              : `<iframe title="Mapa: ${esc(item.name)}" src="${embed}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`}
          </div>
          <a class="btn primary" href="${esc(item.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`)}" target="_blank" rel="noopener">${icon('nav')} Otvori u Google Maps</a>
          <a class="btn ghost" href="${directions}" target="_blank" rel="noopener">${icon('route')} Kako doći (navigacija)</a>
          ${links.length ? `<div class="link-row">${links.join('')}</div>` : ''}
          ${item.image.source ? `<p class="credit">Fotografija: <a href="${esc(item.image.source)}" target="_blank" rel="noopener">${esc(domainOf(item.image.source))}</a></p>` : ''}
        </aside>
      </div>`;
  }

  function openDetail(cat, slug) {
    const item = DATA[cat].find((i) => i.slug === slug);
    if (!item) { goTo(cat); return; }

    const modal = $('#modal');
    const wasOpen = !modal.hidden;
    if (!wasOpen) lastFocus = document.activeElement;

    modal.dataset.cat = cat;
    $('#modal-content').innerHTML = detailHTML(item, cat);
    modal.hidden = false;
    document.body.classList.add('no-scroll');
    $('.modal-panel').scrollTop = 0;
    document.title = `${item.name} · ${CATS[cat].title} · Tuzla izlazi`;
    $('.modal-close').focus({ preventScroll: true });
  }

  function closeDetail(restoreFocus = true) {
    const modal = $('#modal');
    if (modal.hidden) return;
    modal.hidden = true;
    $('#modal-content').innerHTML = '';
    document.body.classList.remove('no-scroll');
    if (restoreFocus && lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }

  // Zatvaranje detalja zamjenjuje trenutni unos u historiji (bez gomilanja unosa).
  function goTo(hash) {
    try {
      history.replaceState(null, '', `#${hash}`);
      route();
    } catch {
      location.hash = hash;
    }
  }
  const requestClose = () => goTo(state.cat || 'pocetna');

  /* ---------- Ruter ---------- */
  function parseHash() {
    let h = location.hash.slice(1);
    try { h = decodeURIComponent(h); } catch { /* ostavi kako jeste */ }
    const i = h.indexOf('-');
    const cat = i < 0 ? h : h.slice(0, i);
    const slug = i < 0 ? null : h.slice(i + 1);
    return CATS[cat] ? { cat, slug } : { cat: null, slug: null };
  }

  let currentView = null;

  function route() {
    const { cat, slug } = parseHash();

    // Detalji otvoreni direktnim linkom ili sa početne: prikaži i listu ispod.
    if (!cat) {
      if (currentView !== 'home') {
        $('#view-home').hidden = false;
        $('#view-category').hidden = true;
        delete document.body.dataset.cat;
        state.cat = null;
        setActiveNav(null);
        window.scrollTo({ top: 0, behavior: 'instant' });
        currentView = 'home';
      }
      closeDetail();
      document.title = 'Tuzla izlazi — izlasci u Tuzli';
      return;
    }

    const fromHomeWithDetail = currentView === 'home' && slug;
    if (state.cat !== cat && !fromHomeWithDetail) {
      $('#view-home').hidden = true;
      $('#view-category').hidden = false;
      enterCategory(cat);
      setActiveNav(cat);
      window.scrollTo({ top: 0, behavior: 'instant' });
      currentView = 'category';
    }

    if (slug) {
      openDetail(cat, slug);
    } else {
      closeDetail();
      document.title = `${CATS[cat].heading} · Tuzla izlazi`;
    }
  }

  /* ---------- Događaji ---------- */
  function bindEvents() {
    window.addEventListener('hashchange', route);

    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) { e.preventDefault(); requestClose(); }
      const chip = e.target.closest('.chip');
      if (chip) {
        state.type = chip.dataset.type;
        document.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
        renderGrid();
      }
    });

    $('#search').addEventListener('input', (e) => { state.query = e.target.value; renderGrid(); });
    $('#sort').addEventListener('change', (e) => { state.sort = e.target.value; renderGrid(); });

    document.addEventListener('keydown', (e) => {
      const modal = $('#modal');
      if (modal.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); requestClose(); }
      if (e.key === 'Tab') {
        const f = [...modal.querySelectorAll('a[href], button, iframe, [tabindex]:not([tabindex="-1"])')];
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // Ako se slika ne učita, prikaži obojenu podlogu umjesto ikone pokvarene slike.
    document.addEventListener('error', (e) => {
      if (e.target.tagName === 'IMG') e.target.parentElement.classList.add('noimg');
    }, true);
  }

  /* ---------- Start ---------- */
  document.querySelectorAll('[data-icon]').forEach((el) => { el.outerHTML = icon(el.dataset.icon); });
  renderNav();
  renderHome();
  bindEvents();
  route();
})();

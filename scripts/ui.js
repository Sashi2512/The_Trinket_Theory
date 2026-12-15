/* Bottom Combo Notification Logic */
let nt = 0;
const seenC = () => {
  try { return JSON.parse(sessionStorage.getItem('stallseen') || '[]'); } catch (e) { return []; }
};

function skipNote() {
  const n = $('#note');
  clearTimeout(nt);
  n.classList.remove('show');
  n.classList.add('skip');
}

function offer(pid) {
  const sn = seenC();
  const c = S.combos.find(x => cok(x) && (x.a == pid || x.b == pid) && !cart['c' + x.id] && !sn.includes(x.id));
  if (!c) return;
  try { sessionStorage.setItem('stallseen', JSON.stringify([...sn, c.id])); } catch (e) {}
  const a = find(c.a), b = find(c.b), pr = cprice(c), sv = csum(c) - pr, n = $('#note');
  n.innerHTML = `<button class="nmain" data-copen="${c.id}">
    <span class="nth">${c.img ? imgTag(c.img, c.n) : pic(a, PAL[a.c || 0][1])}</span>
    <span class="ntx">
      <span class="nbadge">Combo Offer</span>
      <b>Go with the ${esc(c.n)}?</b>
      <small>${esc(a.n)} + ${esc(b.n)} · ${cur(pr)}${sv > 0 ? ' · save ' + cur(sv) : ''}</small>
    </span>
  </button>
  <button class="nx" data-go="skipnote" aria-label="Skip">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6"/>
    </svg>
  </button>`;
  n.className = '';
  void n.offsetWidth;
  n.classList.add('show');
  clearTimeout(nt);
  nt = setTimeout(skipNote, 9500);
}

function addCombo(id) {
  const c = cmb(id);
  if (!cok(c)) return;
  [c.a, c.b].forEach(pid => {
    const k = Object.keys(cart).find(k => k[0] !== 'c' && k.split('-')[0] == pid);
    if (k && --cart[k] < 1) delete cart[k];
  });
  const k = 'c' + id;
  cart[k] = (cart[k] || 0) + 1;
  refresh();
  bump();
}

function addCur() {
  const b = $('#addc'), cb = openCombo && cmb(openCombo);
  if (cb) {
    if (!cok(cb)) return;
    addCombo(cb.id);
    b.firstChild.textContent = 'Added ✓ ';
    const h = $('#ihn');
    if (h) h.textContent = 'This combo is in your cart.';
    setTimeout(() => { if ($('#addc')) $('#addc').firstChild.textContent = 'Add combo to cart '; }, 1000);
    return;
  }
  if (find(openId).out) return;
  addTo(openId, ci);
  b.firstChild.textContent = 'Added ✓ ';
  setTimeout(() => { if ($('#addc')) $('#addc').firstChild.textContent = 'Add to cart '; }, 1000);
}

function drawCombo() {
  const c = cmb(openCombo), a = find(c.a), b = find(c.b), s = csum(c), pr = cprice(c), sv = s - pr, ok = cok(c);
  const iart = $('#iart');
  iart.classList.toggle('has-img', !!c.img);
  iart.innerHTML = c.img
    ? imgTag(c.img, c.n)
    : `<div class="duo">${[a, b].map(p => `<div>${pic(p, PAL[p.c || 0][1])}</div>`).join('')}</div>`;
  $('#sw').style.display = 'none';
  $('#iname').textContent = c.n;
  $('#idesc').textContent = c.d || '';
  const held = [a, b].filter(p => Object.keys(cart).some(k => k[0] !== 'c' && k.split('-')[0] == p.id));
  $('#iinc').innerHTML = `<div class="inc">${[a, b].map(p => `<span><b>${esc(p.n)}</b>${cur(p.p)}</span>`).join('<i>+</i>')}</div>` +
    (sv > 0 ? `<p class="hn">Bought separately ${cur(s)}. You save ${cur(sv)}.</p>` : '') +
    (held.length ? `<p class="hn" id="ihn">${held.map(p => esc(p.n)).join(' and ')} already in your cart will be swapped into this combo.</p>` : '');
  $('#iprice').textContent = cur(pr);
  const ab = $('#addc');
  ab.disabled = !ok;
  ab.firstChild.textContent = ok ? 'Add combo to cart ' : 'Unavailable ';
}

function comboLine(k) {
  const c = cmb(k.slice(1)), a = find(c.a), b = find(c.b);
  const thumb = c.img ? imgTag(c.img, c.n) : pic(a, PAL[a.c || 0][1]);
  return `<div class="ln"><div class="th">${thumb}</div><div><b>${esc(c.n)}</b><small>${esc(a.n)} + ${esc(b.n)} · ${cur(cprice(c))}</small></div><div class="st"><button data-dec="${k}" aria-label="Remove one">−</button><span>${cart[k]}</span><button data-inc="${k}" aria-label="Add one">+</button></div></div>`;
}

const comboCards = () => S.combos.filter(cok).map((c, i) => {
  const a = find(c.a), b = find(c.b), q = cart['c' + c.id] || 0;
  const media = c.img
    ? `<div class="im">${imgTag(c.img, c.n)}</div>`
    : `<div class="im duo">${[a, b].map(p => `<div>${pic(p, PAL[p.c || 0][1])}</div>`).join('')}</div>`;
  return `<div class="card combo" style="--n:${i}" data-copen="${c.id}">${media}<div class="row"><div><b>${esc(c.n)}</b><small>${esc(a.n)} + ${esc(b.n)} · ${cur(cprice(c))}</small></div><button class="add" data-addc="${c.id}" aria-label="Add ${esc(c.n)} to cart">${PLUS}${q ? `<i>${q}</i>` : ''}</button></div></div>`;
}).join('') || '<p class="empty" style="grid-column:1/-1">No combos right now.</p>';

const ORDER = ['home', 'menu', 'item'];
let here = 'home';

function view(v) {
  const prev = here, t = ORDER.indexOf(v);
  here = v;
  ORDER.forEach((n, i) => {
    const e = $('#v-' + n);
    e.classList.toggle('on', i === t);
    e.classList.toggle('pre', i < t);
  });
  $('#cartbar').classList.toggle('show', v === 'menu');
  if (v === 'menu' && prev === 'home') menu(true);
}

function centerChip(chipsEl, chipEl) {
  if (!chipsEl || !chipEl) return;
  const chipRect = chipEl.getBoundingClientRect();
  const beltRect = chipsEl.getBoundingClientRect();
  const targetLeft = chipsEl.scrollLeft + (chipRect.left - beltRect.left) - (chipsEl.clientWidth - chipRect.width) / 2;
  const maxLeft = Math.max(0, chipsEl.scrollWidth - chipsEl.clientWidth);
  const clamped = Math.max(0, Math.min(maxLeft, targetLeft));
  chipsEl.scrollTo({ left: clamped, behavior: 'smooth' });
}

function menu(anim) {
  const chipList = ['All', ...(S.combos.some(cok) ? ['Combos'] : []), ...S.cats];
  if (!chipList.includes(cat)) cat = 'All';
  const chipsEl = $('#chips');
  const existing = [...chipsEl.querySelectorAll('.chip')].map(el => el.dataset.cat);
  if (existing.length === chipList.length && existing.every((c, idx) => c === chipList[idx])) {
    chipsEl.querySelectorAll('.chip').forEach(el => el.classList.toggle('on', el.dataset.cat === cat));
  } else {
    const prevScroll = chipsEl.scrollLeft;
    chipsEl.innerHTML = chipList.map(c => `<button class="chip${c === cat ? ' on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
    chipsEl.scrollLeft = prevScroll;
  }
  $('#grid').innerHTML = cat === 'Combos' ? comboCards() : P.filter(p => !p.hide && (cat === 'All' || p.t === cat)).map((p, i) => {
    const q = qtyOf(p.id);
    const remCnt = p.out ? remindersFor(p.id).length : 0;
    const shadeNote = hasCustomShades(p) && p.shades.length > 1 ? ` · ${p.shades.length} shades` : '';
    const statusText = p.out
      ? (remCnt ? `Out of stock · ${remCnt} reminder${remCnt > 1 ? 's' : ''}` : 'Out of stock')
      : `${cur(p.p)}${shadeNote}`;
    const actionBtn = p.out
      ? `<button class="add remind" data-remind="${p.id}" aria-label="Remind me when ${esc(p.n)} is back in stock">${BELL_SVG}${remCnt ? `<i>${remCnt}</i>` : ''}</button>`
      : `<button class="add" data-add="${p.id}" aria-label="Add ${esc(p.n)} to cart">${PLUS}${q ? `<i${p.id == popId ? ' class="pop"' : ''}>${q}</i>` : ''}</button>`;
    return `<div class="card${p.out ? ' out' : ''}" style="--n:${i}" data-open="${p.id}"><div class="im">${productThumb(p)}</div><div class="row"><div><b>${esc(p.n)}</b><small>${statusText}</small></div>${actionBtn}</div></div>`;
  }).join('') || '<p class="empty" style="grid-column:1/-1">Nothing here yet.</p>';
  $('#grid').classList.toggle('enter', !!anim);
}

function renderReminderBox(p, errMsg) {
  const box = $('#irem');
  if (!box) return;
  if (!p || !p.out) {
    box.innerHTML = '';
    return;
  }
  const list = remindersFor(p.id);
  const latest = list[list.length - 1];
  const stallNum = String(SHOP.whatsapp || '').replace(/\D/g, '');
  const savedPhone = latest ? latest.phone : '';
  box.innerHTML = `<div class="oos-box">
    <div class="oos-head">
      <strong>${esc(p.n)} is out of stock</strong>
      <span class="oos-badge">× Out</span>
    </div>
    <p class="oos-sub">Leave your phone or WhatsApp number to set a reminder when it’s restocked.</p>
    <div class="rem-form">
      <input id="rem-phone" type="tel" inputmode="numeric" placeholder="Your WhatsApp / phone number" value="${esc(savedPhone)}" aria-label="Your phone number for stock reminder">
      <button class="rem-btn" data-go="setrem">Set reminder</button>
    </div>
    ${errMsg ? `<div class="rem-status err">${esc(errMsg)}</div>` : ''}
    ${latest ? `<div class="rem-status">Reminder set for ${esc(latest.phone)} ✓ (${list.length} saved)</div>` : ''}
    ${latest && stallNum ? `<button class="wa-btn rem-wa" data-go="remwa">Send reminder on WhatsApp</button>` : ''}
    ${stallNum ? `<div class="oos-contact">Or WhatsApp us at +${esc(stallNum)}</div>` : ''}
  </div>`;
}

function drawItem() {
  if (openCombo) {
    const ishade = $('#ishade');
    if (ishade) ishade.hidden = true;
    $('#iart').classList.remove('tuck');
    renderReminderBox(null);
    return drawCombo();
  }
  $('#iinc').innerHTML = '';
  const p = find(openId);
  const shades = getProductShades(p);
  if (ci >= shades.length) ci = 0;
  const showSw = shades.length > 0;
  const hasImg = productHasImage(p, ci);

  const iart = $('#iart');
  iart.classList.toggle('has-img', hasImg);
  iart.classList.toggle('tuck', hasImg && !showSw);
  iart.innerHTML = productVariantPic(p, ci);

  $('#sw').style.display = showSw ? 'flex' : 'none';
  $('#sw').innerHTML = shades.map((sh, i) =>
    `<button class="sw${i === ci ? ' on' : ''}" data-ci="${i}" aria-label="${esc(sh.name || 'Shade ' + (i + 1))}" title="${esc(sh.name || '')}"><span style="border-color:${esc(sh.color || '#e8668a')}"></span></button>`
  ).join('');

  const ishade = $('#ishade');
  if (ishade) {
    const activeName = hasCustomShades(p) ? shadeLabelFor(p, ci) : '';
    ishade.textContent = activeName ? `Shade: ${activeName}` : '';
    ishade.hidden = !activeName;
  }

  $('#iname').textContent = p.n;
  $('#idesc').textContent = p.d;
  $('#iprice').textContent = cur(p.p);
  const ab = $('#addc');
  ab.disabled = !!p.out;
  ab.firstChild.textContent = p.out ? 'Out of stock ' : 'Add to cart ';
  renderReminderBox(p);
}

/* WhatsApp & Copy Cart Formatting */
function formatOrderText() {
  const ks = Object.keys(cart);
  if (!ks.length) return '';
  const lines = [`*New Order - ${SHOP.name}*${SHOP.badge ? ' (' + SHOP.badge + ')' : ''}`, ''];
  ks.forEach(k => {
    const q = cart[k];
    if (k[0] === 'c') {
      const c = cmb(k.slice(1));
      const a = find(c.a), b = find(c.b);
      lines.push(`• ${q}x ${c.n} (${a.n} + ${b.n}) — ${cur(q * cprice(c))}`);
    } else {
      const [id, c] = k.split('-');
      const p = find(id);
      if (!p) return;
      const lbl = shadeLabelFor(p, +(c || 0));
      const variant = lbl ? ` (${lbl})` : '';
      lines.push(`• ${q}x ${p.n}${variant} — ${cur(q * p.p)}`);
    }
  });
  lines.push('', `*Total: ${cur(total())}*`);
  return lines.join('\n');
}

function orderWhatsApp() {
  const text = formatOrderText();
  if (!text) return;
  const phone = String(SHOP.whatsapp || '').replace(/\D/g, '');
  if (!phone) {
    $('#sh-hint').textContent = 'Set a WhatsApp number in Admin settings first, or use Copy cart.';
    return;
  }
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

function copyCart() {
  const text = formatOrderText();
  if (!text) return;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    const lbl = $('#cp-txt');
    if (lbl) {
      lbl.textContent = 'Copied ✓';
      setTimeout(() => { if ($('#cp-txt')) $('#cp-txt').textContent = 'Copy cart'; }, 1600);
    }
  } catch (e) {}
  document.body.removeChild(ta);
}

function sheet() {
  const ks = Object.keys(cart);
  $('#lines').innerHTML = ks.length ? ks.map(k => {
    if (k[0] === 'c') return comboLine(k);
    const [id, c] = k.split('-'), p = find(id);
    if (!p) return '';
    const idx = +(c || 0);
    const lbl = shadeLabelFor(p, idx);
    return `<div class="ln"><div class="th">${productVariantPic(p, idx)}</div><div><b>${esc(p.n)}</b><small>${lbl ? esc(lbl) + ' · ' : ''}${cur(p.p)}</small></div><div class="st"><button data-dec="${k}" aria-label="Remove one">−</button><span>${cart[k]}</span><button data-inc="${k}" aria-label="Add one">+</button></div></div>`;
  }).join('') : '<p class="empty">Your cart is empty. Tap + on any item to add it.</p>';
  $('#stot').textContent = cur(total());
  const empty = ks.length === 0;
  $('#wa-btn').disabled = empty;
  $('#cp-btn').disabled = empty;
}

function refresh() {
  try { sessionStorage.setItem('stallcart', JSON.stringify(cart)); } catch (e) {}
  menu();
  sheet();
  $('#tot').textContent = cur(total());
  const n = count();
  document.querySelectorAll('.dcnt').forEach(b => {
    b.textContent = n;
    b.hidden = !n;
  });
}

function bump() {
  const b = $('#cartbar');
  b.classList.remove('bump');
  void b.offsetWidth;
  b.classList.add('bump');
}

function addTo(id, c) {
  const k = id + '-' + c;
  cart[k] = (cart[k] || 0) + 1;
  popId = +id;
  refresh();
  popId = 0;
  bump();
  offer(+id);
}

document.addEventListener('click', e => {
  if (e.target.closest('#shop')) return;
  const t = e.target.closest('[data-add],[data-addc],[data-copen],[data-open],[data-remind],[data-cat],[data-ci],[data-inc],[data-dec],[data-go]');
  if (!t) return;
  const d = t.dataset;
  if (d.copen) {
    skipNote();
    openCombo = +d.copen;
    drawItem();
    view('item');
    $('#v-item').scrollTop = 0;
    return;
  }
  if (d.addc) {
    addCombo(+d.addc);
    return;
  }
  if (d.add) {
    const p = find(d.add);
    if (p && !p.out) {
      const defIdx = hasCustomShades(p) ? 0 : (p.c || 0);
      addTo(d.add, defIdx);
    }
    return;
  }
  if (d.remind) {
    openCombo = null;
    openId = +d.remind;
    const p = find(openId);
    ci = hasCustomShades(p) ? 0 : (p.c || 0);
    drawItem();
    view('item');
    $('#v-item').scrollTop = 0;
    setTimeout(() => {
      const inp = $('#rem-phone');
      if (inp) inp.focus();
    }, 320);
    return;
  }
  if (d.open) {
    openCombo = null;
    openId = +d.open;
    const p = find(openId);
    ci = hasCustomShades(p) ? 0 : (p.c || 0);
    drawItem();
    view('item');
    $('#v-item').scrollTop = 0;
    return;
  }
  if (d.cat) {
    if (d.cat === cat) return;
    cat = d.cat;
    const chipsEl = $('#chips');
    chipsEl.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.cat === cat));
    centerChip(chipsEl, t);
    const g = $('#grid');
    g.classList.add('fade');
    setTimeout(() => {
      menu(true);
      g.classList.remove('fade');
    }, 200);
    return;
  }
  if (d.ci) {
    ci = +d.ci;
    drawItem();
    return;
  }
  if (d.inc) {
    cart[d.inc]++;
    refresh();
    return;
  }
  if (d.dec) {
    if (--cart[d.dec] < 1) delete cart[d.dec];
    refresh();
    return;
  }
  const g = d.go;
  if (g === 'theme') applyTheme(isDarkTheme() ? 'light' : 'dark');
  else if (g === 'setrem') {
    const p = find(openId);
    const inp = $('#rem-phone');
    const raw = inp ? inp.value.trim() : '';
    const digits = raw.replace(/\D/g, '');
    if (digits.length < 7) {
      renderReminderBox(p, 'Please enter a valid phone number (at least 7 digits).');
      return;
    }
    addLocalReminder(p, raw);
    menu();
    renderReminderBox(p);
  }
  else if (g === 'remwa') {
    const p = find(openId);
    const stallPhone = String(SHOP.whatsapp || '').replace(/\D/g, '');
    const latest = remindersFor(openId).slice(-1)[0];
    const custPhone = ($('#rem-phone') && $('#rem-phone').value.trim()) || (latest && latest.phone) || '';
    if (!stallPhone || !p) return;
    const msg = `Hi ${SHOP.name}! Please remind me on ${custPhone} when "${p.n}" is back in stock.`;
    window.open(`https://wa.me/${stallPhone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  }
  else if (g === 'whatsapp') orderWhatsApp();
  else if (g === 'copy') copyCart();
  else if (g === 'cart') { sheet(); $('#sheet').classList.add('on'); }
  else if (g === 'skipnote') skipNote();
  else if (g === 'close') $('#sheet').classList.remove('on');
  else if (g === 'clear') { Object.keys(cart).forEach(k => delete cart[k]); refresh(); }
  else if (g === 'addcur') addCur();
  else view(g);
});

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target && e.target.id === 'rem-phone') {
    e.preventDefault();
    const btn = $('#rem-phone')?.parentElement?.querySelector('[data-go="setrem"]');
    if (btn) btn.click();
  }
});

function heroInit() {
  $('#pill').textContent = SHOP.badge || '';
  $('#tag').textContent = '· ' + SHOP.tag + ' ·';
  $('#head').textContent = SHOP.headline;
  $('#shop').textContent = SHOP.name;
  const ctaBtn = $('#cta-btn');
  if (ctaBtn) ctaBtn.textContent = SHOP.cta || 'View menu';
  const menuTitle = $('#menu-title');
  if (menuTitle) {
    const words = String(SHOP.menuTitle || 'New arrivals').trim().split(/\s+/);
    menuTitle.innerHTML = words.length > 1
      ? `${esc(words[0])}<br>${esc(words.slice(1).join(' '))}`
      : esc(words[0] || '');
  }
  const shHint = $('#sh-hint');
  if (shHint && SHOP.cartHint) shHint.textContent = SHOP.cartHint;
  const h = find(SHOP.hero) || P[0];
  const hasHeroImg = !!(SHOP.heroImg || (h && productHasImage(h, 0)));
  const a1 = $('#a1');
  a1.classList.toggle('has-img', hasHeroImg);
  $('#v-home').classList.toggle('has-hero-img', hasHeroImg);
  a1.innerHTML = SHOP.heroImg
    ? imgTag(SHOP.heroImg, SHOP.name)
    : (h ? productThumb(h) : '');
  const logoEl = $('#brand-logo');
  if (logoEl) {
    logoEl.innerHTML = SHOP.logoImg
      ? imgTag(SHOP.logoImg, `${SHOP.name} logo`)
      : DEFAULT_LOGO_SVG;
  }
}

async function syncRemoteState(ignoreAdminGate) {
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (!data || !data.ok || !data.state) return;
    if (!ignoreAdminGate && $('#adm')) return;
    const remoteTs = Number(data.state._updatedAt || 0);
    const localTs = Number(S._updatedAt || 0);
    if (remoteTs >= localTs || !localTs) {
      applyStateObject(data.state);
      heroInit();
      refresh();
      if (here === 'item') drawItem();
    }
  } catch (err) {}
}

heroInit();

try {
  const c = JSON.parse(sessionStorage.getItem('stallcart') || '{}');
  for (const k in c) {
    if (k[0] === 'c') {
      if (cok(cmb(k.slice(1)))) cart[k] = c[k];
    } else {
      const p = find(k.split('-')[0]);
      if (p && !p.out && !p.hide) cart[k] = c[k];
    }
  }
} catch (e) {}
refresh();
syncRemoteState();

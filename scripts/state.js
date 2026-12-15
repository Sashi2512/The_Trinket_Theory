const stateEl = document.getElementById('state');
const BASE_STATE = stateEl ? JSON.parse(stateEl.textContent) : window.STALL_BASE_STATE;
const LOCAL_STATE_KEY = 'stallstate_v2';
const THEME_KEY = 'stalltheme_v2';
const REMINDERS_KEY = 'stallreminders_v1';

function mergeDefaults(parsed) {
  return {
    ...BASE_STATE,
    ...parsed,
    shop: { ...BASE_STATE.shop, ...(parsed.shop || {}) },
    cats: Array.isArray(parsed.cats) ? parsed.cats : [...BASE_STATE.cats],
    products: Array.isArray(parsed.products) ? parsed.products : [...BASE_STATE.products],
    combos: Array.isArray(parsed.combos) ? parsed.combos : [...(BASE_STATE.combos || [])]
  };
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_KEY);
    if (!raw) return mergeDefaults(BASE_STATE);
    const parsed = JSON.parse(raw);
    if (BASE_STATE._updatedAt && (!parsed._updatedAt || BASE_STATE._updatedAt > parsed._updatedAt)) {
      return mergeDefaults(BASE_STATE);
    }
    if (parsed && parsed.shop && Array.isArray(parsed.cats) && Array.isArray(parsed.products)) {
      return mergeDefaults(parsed);
    }
  } catch (e) {}
  return mergeDefaults(BASE_STATE);
}

const S = loadPersistedState();
const SHOP = S.shop;
if (SHOP.whatsapp === undefined) SHOP.whatsapp = '919876543210';
if (SHOP.heroImg === undefined) SHOP.heroImg = '';
if (SHOP.logoImg === undefined) SHOP.logoImg = '';
if (SHOP.cta === undefined) SHOP.cta = 'View menu';
if (SHOP.menuTitle === undefined) SHOP.menuTitle = 'New arrivals';
if (SHOP.cartHint === undefined) SHOP.cartHint = 'Send on WhatsApp, copy your order, or show this screen at the counter.';
const P = S.products;
if (!S.combos) S.combos = [];

window.imgFallback = function (img) {
  if (!img || img.dataset.fbDone) return;
  const raw = img.getAttribute('src') || '';
  if (!raw.startsWith('images/')) return;
  img.dataset.fbDone = '1';
  const parts = raw.split('?');
  img.src = '/api/img?p=' + encodeURIComponent(parts[0]) + (parts[1] ? '&' + parts[1] : '');
};

function applyStateObject(next) {
  const merged = mergeDefaults(next);
  Object.keys(SHOP).forEach(k => delete SHOP[k]);
  Object.assign(SHOP, merged.shop);
  S.cats.splice(0, S.cats.length, ...merged.cats);
  P.splice(0, P.length, ...merged.products);
  S.combos.splice(0, S.combos.length, ...merged.combos);
  if (merged._updatedAt) S._updatedAt = merged._updatedAt;
  else delete S._updatedAt;
  try { localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(S)); } catch (e) {}
}

const PAL = window.STALL_PAL || [
  ['Coral', '#e8668a'],
  ['Mint', '#7fcf95'],
  ['Sky', '#8dbfe8'],
  ['Navy', '#243b6e']
];

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const $ = s => document.querySelector(s);
const cart = {};
let cat = 'All', openId = null, ci = 0, popId = 0, openCombo = null;

/* Light / Dark Theme Toggle */
function isDarkTheme() {
  const explicit = document.documentElement.getAttribute('data-theme');
  if (explicit === 'dark') return true;
  if (explicit === 'light') return false;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyTheme(t) {
  if (t === 'dark' || t === 'light') {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  }
  const btn = $('#theme-btn');
  if (btn) {
    const dark = isDarkTheme();
    btn.innerHTML = dark ? SUN_SVG : MOON_SVG;
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.title = dark ? 'Light mode' : 'Dark mode';
  }
}

try {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === 'dark' || savedTheme === 'light') {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }
} catch (e) {}
applyTheme();

const cur = n => SHOP.cur + Number(n || 0).toLocaleString('en-IN');
const find = id => P.find(x => x.id == id);
const cmb = id => S.combos.find(x => x.id == id);
const csum = c => ((find(c.a) || {}).p || 0) + ((find(c.b) || {}).p || 0);
const cprice = c => c.p > 0 ? c.p : csum(c);
const cok = c => !!c && !c.hide && [c.a, c.b].every(i => {
  const p = find(i);
  return p && !p.hide && !p.out;
});
const prodOpts = sel => P.map(p => `<option value="${p.id}"${p.id == sel ? ' selected' : ''}>${esc(p.n)}</option>`).join('');

const hasCustomShades = p => Boolean(p && Array.isArray(p.shades) && p.shades.length > 0);

function getProductShades(p) {
  if (!p) return [];
  if (hasCustomShades(p)) return p.shades;
  if (!p.img && p.k !== 'DietCoke') {
    return PAL.map(([name, color]) => ({ name, color, img: '' }));
  }
  return [];
}

function productHasImage(p, shadeIdx) {
  if (!p) return false;
  if (hasCustomShades(p)) {
    const sh = p.shades[shadeIdx] || p.shades[0];
    return Boolean((sh && sh.img) || p.img);
  }
  return Boolean(p.img);
}

function productThumb(p) {
  if (!p) return '';
  if (p.img) return imgTag(p.img, p.n);
  if (hasCustomShades(p)) {
    const withImg = p.shades.find(s => s && s.img);
    if (withImg) return imgTag(withImg.img, p.n);
    return art(p.k || p.t, (p.shades[0] && p.shades[0].color) || PAL[0][1]);
  }
  return pic(p, PAL[p.c || 0][1]);
}

function productVariantPic(p, shadeIdx) {
  if (!p) return '';
  if (hasCustomShades(p)) {
    const sh = p.shades[shadeIdx] || p.shades[0];
    if (sh && sh.img) return imgTag(sh.img, `${p.n}${sh.name ? ' - ' + sh.name : ''}`);
    if (p.img) return imgTag(p.img, p.n);
    return art(p.k || p.t, (sh && sh.color) || PAL[0][1]);
  }
  const color = (PAL[shadeIdx || 0] && PAL[shadeIdx || 0][1]) || PAL[0][1];
  return pic(p, color);
}

function shadeLabelFor(p, shadeIdx) {
  if (!p) return '';
  if (hasCustomShades(p)) {
    const sh = p.shades[shadeIdx] || p.shades[0];
    return (sh && sh.name) ? sh.name : '';
  }
  if (p.img || p.k === 'DietCoke') return '';
  return (PAL[shadeIdx || 0] && PAL[shadeIdx || 0][0]) || '';
}

const qtyOf = id => Object.keys(cart).filter(k => k.split('-')[0] == id).reduce((s, k) => s + cart[k], 0);
const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
const unit = k => k[0] === 'c' ? cprice(cmb(k.slice(1))) : find(k.split('-')[0]).p;
const total = () => Object.keys(cart).reduce((s, k) => s + cart[k] * unit(k), 0);

function loadReminders() {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

let reminders = loadReminders();

function saveReminders(next) {
  reminders = Array.isArray(next) ? next : reminders;
  try { localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders)); } catch (e) {}
}

const remindersFor = pid => reminders.filter(r => Number(r.productId) === Number(pid));

function addLocalReminder(product, rawPhone) {
  const phone = String(rawPhone || '').replace(/[^\d+]/g, '').trim();
  if (!phone || !product) return null;
  const existing = reminders.find(r => Number(r.productId) === Number(product.id) && r.phone === phone);
  let entry = existing;
  if (existing) {
    existing.updatedAt = Date.now();
  } else {
    entry = {
      id: `${product.id}-${Date.now()}`,
      productId: Number(product.id),
      productName: product.n,
      phone,
      createdAt: Date.now()
    };
    reminders.push(entry);
  }
  saveReminders(reminders);
  try {
    fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: product.id, productName: product.n, phone })
    }).catch(() => {});
  } catch (e) {}
  return entry;
}

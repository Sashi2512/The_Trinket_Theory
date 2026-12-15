/* ---- Admin Panel (tap shop name 5 times within 3s) ---- */
const HASH = 'bd34da86dbe586ca8e9a46136ef7319c59ebeb7fb8fca5fac030c4da463aecd5';
const FALLBACK_SHAPES = ['Bowl', 'DietCoke', 'Tumblers', 'Balls', 'Clips'];

let tp = [], bad = 0, lock = 0;
let adminToken = '';
let syncMode = 'browser'; // 'local' | 'github' | 'github-unconfigured' | 'browser'
let repoInfo = { repo: 'Sashi2512/The_Trinket_Theory', branch: 'main' };
let dirHandle = null;
let autoSaveTimer = 0;
let saveQueue = Promise.resolve();

$('#shop').addEventListener('click', e => {
  e.stopPropagation();
  const n = Date.now();
  tp = tp.filter(t => n - t < 3000);
  tp.push(n);
  if (tp.length >= 5) {
    tp = [];
    gate();
  }
});

async function sha(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

async function detectSyncBackend() {
  try {
    const res = await fetch('/api/status', { cache: 'no-store' });
    if (!res.ok) return { mode: 'browser' };
    const data = await res.json();
    if (!data || !data.ok) return { mode: 'browser' };
    if (data.mode === 'local') return { mode: 'local' };
    if (data.mode === 'github') {
      repoInfo = {
        repo: data.repo || repoInfo.repo,
        branch: data.branch || repoInfo.branch
      };
      return { mode: data.configured ? 'github' : 'github-unconfigured' };
    }
  } catch (err) {}
  return { mode: 'browser' };
}

async function syncServerReminders() {
  if (syncMode !== 'local' || !adminToken) return;
  try {
    const res = await fetch('/api/reminders', {
      headers: { 'X-Admin-Auth': adminToken },
      cache: 'no-store'
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data && Array.isArray(data.reminders)) {
      const merged = [...reminders];
      data.reminders.forEach(item => {
        if (!merged.some(r => r.id === item.id || (Number(r.productId) === Number(item.productId) && r.phone === item.phone))) {
          merged.push(item);
        }
      });
      saveReminders(merged);
    }
  } catch (err) {}
}

function gate() {
  if ($('#adm')) return;
  const g = document.createElement('div');
  g.id = 'adm';
  g.className = 'adm gate';
  g.innerHTML = '<div class="box"><h3>Admin</h3><input id="pw" type="password" placeholder="Password" autocomplete="off"><p id="pm" class="hint"></p><div class="acts"><button class="clr" data-adm="close">Cancel</button><button class="keep" data-adm="unlock">Unlock</button></div></div>';
  $('#app').appendChild(g);
  $('#pw').focus();
}

async function unlock() {
  const m = $('#pm');
  if (Date.now() < lock) {
    m.textContent = 'Too many tries. Wait a little and try again.';
    return;
  }
  const candidate = await sha($('#pw').value);
  if (candidate === HASH) {
    bad = 0;
    adminToken = candidate;
    const status = await detectSyncBackend();
    syncMode = status.mode;
    if (syncMode === 'local' || syncMode === 'github') {
      await syncRemoteState(true);
    }
    await syncServerReminders();
    $('#adm').remove();
    const a = document.createElement('div');
    a.id = 'adm';
    a.className = 'adm';
    $('#app').appendChild(a);
    admR();
  } else {
    if (++bad >= 5) {
      lock = Date.now() + 30000;
      bad = 0;
    }
    m.textContent = 'Wrong password.';
  }
}

function pathFieldValue(val) {
  if (!val) return '';
  return String(val).startsWith('data:') ? '' : val;
}

function pathPlaceholder(val, fallback) {
  return String(val || '').startsWith('data:') ? 'Stored in browser only' : fallback;
}

function isCloudOrProjectLinked() {
  return syncMode === 'local' || syncMode === 'github' || !!dirHandle;
}

function defaultModeHint() {
  if (syncMode === 'github') {
    return 'Live cloud sync active — every change and uploaded PNG saves to GitHub and updates all devices.';
  }
  if (syncMode === 'local' || dirHandle) {
    return 'Project folder linked — every change and PNG saves directly inside your project files.';
  }
  if (syncMode === 'github-unconfigured') {
    return 'Add GITHUB_TOKEN in Vercel so edits & PNGs save to GitHub and show on all devices.';
  }
  return window.showDirectoryPicker
    ? 'Click "Connect project folder" above (or run "npm run local") to store PNGs & changes in project files.'
    : 'Run "npm run local" locally or deploy with GITHUB_TOKEN so edits & PNGs are visible to everyone.';
}

function setupNoticeHtml() {
  if (syncMode !== 'github-unconfigured') return '';
  return `<div class="adm-warn">
    <strong>Global sync setup needed for mobile visitors:</strong><br>
    Right now Vercel has no <code>GITHUB_TOKEN</code>, so changes only save on this device.<br>
    To make Admin changes &amp; PNGs appear for everyone: create a GitHub Personal Access Token with <code>Contents: Read &amp; Write</code> on <code>${esc(repoInfo.repo)}</code>, add it as <code>GITHUB_TOKEN</code> in Vercel &rarr; Project Settings &rarr; Environment Variables, and redeploy.
  </div>`;
}

function headerRightHtml() {
  if (syncMode === 'github') return '<span class="sync-pill ok">Live sync ✓</span>';
  if (syncMode === 'local') return '<span class="sync-pill ok">Project linked ✓</span>';
  if (dirHandle) return '<span class="sync-pill ok">Folder linked ✓</span>';
  if (syncMode === 'github-unconfigured') return '<span class="sync-pill warn">Local only</span>';
  if (typeof window.showDirectoryPicker === 'function') {
    return '<button class="clr" data-adm="connect-dir">Connect project folder</button>';
  }
  return '<span class="sync-pill">Browser mode</span>';
}

function admR() {
  const a = $('#adm');
  if (!a) return;
  const st = a.scrollTop;
  const heroFallback = find(SHOP.hero) || P[0];
  const heroPreview = SHOP.heroImg
    ? imgTag(SHOP.heroImg, 'Landing image')
    : (heroFallback ? pic(heroFallback, PAL[heroFallback.c || 0][1]) : '');
  const logoPreview = SHOP.logoImg
    ? imgTag(SHOP.logoImg, 'Brand logo')
    : DEFAULT_LOGO_SVG;

  a.innerHTML = `<div class="wrap"><div class="ah">
    <div class="ah-left">
      <button class="round" data-adm="back" aria-label="Back to menu">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 6l-6 6 6 6"></path>
        </svg>
      </button>
      <h3>Admin</h3>
    </div>
    <div class="ah-right">${headerRightHtml()}</div>
  </div>
${setupNoticeHtml()}
<p class="hint" id="am">${defaultModeHint()}</p>

<h4>Shop &amp; Texts</h4>
<label>Shop name<input data-s="name" value="${esc(SHOP.name)}"></label>
<label>WhatsApp number (with country code, e.g. 919876543210)<input data-s="whatsapp" type="tel" inputmode="numeric" placeholder="919876543210" value="${esc(SHOP.whatsapp || '')}"></label>
<label>Welcome badge (top of the first page)<input data-s="badge" value="${esc(SHOP.badge)}"></label>
<label>Welcome line<input data-s="tag" value="${esc(SHOP.tag)}"></label>
<label>Welcome headline<input data-s="headline" value="${esc(SHOP.headline)}"></label>
<label>Landing button label<input data-s="cta" value="${esc(SHOP.cta || 'View menu')}"></label>
<label>Menu page heading<input data-s="menuTitle" value="${esc(SHOP.menuTitle || 'New arrivals')}"></label>
<label>Cart checkout note<input data-s="cartHint" value="${esc(SHOP.cartHint || '')}"></label>
<label>Currency symbol<input data-s="cur" maxlength="3" value="${esc(SHOP.cur)}"></label>

<h4>Menu page logo</h4>
<div class="pr">
  <div class="pt logo-prev">${logoPreview}</div>
  <div class="pf">
    <input class="img-path" data-s="logoImg" value="${esc(pathFieldValue(SHOP.logoImg))}" placeholder="${esc(pathPlaceholder(SHOP.logoImg, 'images/brand/logo.png'))}" aria-label="Menu page logo path">
    <div class="tg">
      <label class="btn">Upload logo<input type="file" accept="image/*" data-up-kind="logo" hidden></label>
      ${SHOP.logoImg ? '<button data-adm="rmlogo">Reset to default</button>' : ''}
    </div>
  </div>
</div>

<h4>Landing page image</h4>
<div class="pr">
  <div class="pt">${heroPreview}</div>
  <div class="pf">
    <input class="img-path" data-s="heroImg" value="${esc(pathFieldValue(SHOP.heroImg))}" placeholder="${esc(pathPlaceholder(SHOP.heroImg, 'images/landing/hero.png (or leave empty for featured item)'))}" aria-label="Landing page image path">
    <div class="tg">
      <label class="btn">Upload landing image<input type="file" accept="image/*" data-up-kind="hero" hidden></label>
      ${SHOP.heroImg ? '<button data-adm="rmhero">Use featured item</button>' : ''}
    </div>
  </div>
</div>
<label>Welcome page featured item (used if no custom landing image is set)<select data-s="hero">${P.map(p => `<option value="${p.id}"${p.id == SHOP.hero ? ' selected' : ''}>${esc(p.n)}</option>`).join('')}</select></label>

<h4>Categories</h4>
<p class="hint">Create, rename or delete categories, and tick the products that belong in each.</p>
${S.cats.map((c, j) => `<div class="cat"><div class="ch"><input data-cn="${j}" value="${esc(c)}" aria-label="Category name"><button class="del" data-adm="delcat" data-j="${j}">Delete</button></div><div class="pcs">${P.map((p, i) => `<label class="pc${p.t === c ? ' on' : ''}"><input type="checkbox" data-pc="${i}" data-j="${j}"${p.t === c ? ' checked' : ''}>${esc(p.n)}</label>`).join('')}</div></div>`).join('')}
<div class="ch"><input id="newcat" placeholder="New category name"><button class="keep" data-adm="addcat">Add</button></div>

<h4>Combos</h4>
<p class="hint">A combo bundles two products under one name. When a customer adds either product, a bottom notice offers the combo.</p>
${S.combos.map((c, j) => {
    const aProd = find(c.a);
    const comboPrev = c.img
      ? imgTag(c.img, c.n)
      : (aProd ? pic(aProd, PAL[aProd.c || 0][1]) : '');
    return `<div class="pr"><div class="pt">${comboPrev}</div><div class="pf">
<div class="ch" style="margin-bottom:0"><input data-cb="n" data-j="${j}" value="${esc(c.n)}" placeholder="Combo name" aria-label="Combo name"><button class="del" data-adm="delcombo" data-j="${j}">Delete</button></div>
<div class="two2" style="margin-bottom:0"><select data-cb="a" data-j="${j}" aria-label="First product">${prodOpts(c.a)}</select><select data-cb="b" data-j="${j}" aria-label="Second product">${prodOpts(c.b)}</select></div>
<div class="two"><input data-cb="p" data-j="${j}" type="number" min="0" inputmode="decimal" value="${c.p || ''}" placeholder="Price" aria-label="Combo price"><input data-cb="d" data-j="${j}" value="${esc(c.d || '')}" placeholder="Short description" aria-label="Description"></div>
<input class="img-path" data-cb="img" data-j="${j}" value="${esc(pathFieldValue(c.img))}" placeholder="${esc(pathPlaceholder(c.img, 'Optional image path (images/combos/...)'))}" aria-label="Combo image path">
<div class="tg"><label><input type="checkbox" data-cb="hide" data-j="${j}"${c.hide ? ' checked' : ''}> Hide</label><label class="btn">Photo<input type="file" accept="image/*" data-up-kind="combo" data-j="${j}" hidden></label>${c.img ? `<button data-adm="rmcimg" data-j="${j}">Remove photo</button>` : ''}<span class="hn2">Separately: ${cur(csum(c))}</span></div>
</div></div>`;
  }).join('')}
<button class="keep add2" data-adm="newcombo">+ Add combo</button>

<h4>Products</h4>
${P.map((p, i) => {
    const remCnt = remindersFor(p.id).length;
    return `<div class="pr"><div class="pt">${p.img ? imgTag(p.img, p.n) : art(p.k || p.t, PAL[p.c || 0][1])}</div><div class="pf">
<input data-p="n" data-i="${i}" value="${esc(p.n)}" placeholder="Name">
<div class="two"><input data-p="p" data-i="${i}" type="number" min="0" inputmode="decimal" value="${p.p}" placeholder="Price"><select data-p="t" data-i="${i}"><option value=""${p.t ? '' : ' selected'}>No category</option>${S.cats.map(c => `<option${c === p.t ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
<textarea data-p="d" data-i="${i}" rows="2" placeholder="Description">${esc(p.d)}</textarea>
<div class="two2" style="margin-bottom:0">
  <select data-p="k" data-i="${i}" aria-label="Fallback icon style">${FALLBACK_SHAPES.map(k => `<option value="${k}"${(p.k || p.t) === k ? ' selected' : ''}>Icon: ${k}</option>`).join('')}</select>
  <select data-p="c" data-i="${i}" aria-label="Default color">${PAL.map((col, ci) => `<option value="${ci}"${(p.c || 0) == ci ? ' selected' : ''}>Color: ${col[0]}</option>`).join('')}</select>
</div>
<input class="img-path" data-p="img" data-i="${i}" value="${esc(pathFieldValue(p.img))}" placeholder="${esc(pathPlaceholder(p.img, 'Image path (images/products/...)'))}" aria-label="Product image path">
<div class="tg"><label><input type="checkbox" data-p="out" data-i="${i}"${p.out ? ' checked' : ''}> Out of stock</label><label><input type="checkbox" data-p="hide" data-i="${i}"${p.hide ? ' checked' : ''}> Hide</label>${remCnt ? `<span class="hn2">${remCnt} reminder${remCnt > 1 ? 's' : ''}</span>` : ''}</div>
<div class="tg"><label class="btn">Photo<input type="file" accept="image/*" data-up-kind="product" data-i="${i}" hidden></label>${p.img ? `<button data-adm="rmimg" data-i="${i}">Remove photo</button>` : ''}<button class="del" data-adm="del" data-i="${i}">Delete</button></div>
</div></div>`;
  }).join('')}
<button class="keep add2" data-adm="new">+ Add product</button>

<h4>Stock Reminders (${reminders.length})</h4>
<p class="hint">Customers who requested a reminder for out-of-stock items. Tap Remind on WhatsApp when restocked.</p>
${reminders.length ? reminders.map(r => `<div class="cat rem-card">
  <div class="rem-meta">
    <b>${esc(r.productName)}</b>
    <small>${esc(r.phone)} · ${new Date(r.createdAt || Date.now()).toLocaleDateString()}</small>
  </div>
  <div class="rem-actions">
    <button class="btn rem-wa-adm" data-adm="remwa" data-rid="${esc(r.id)}">Remind on WhatsApp</button>
    <button class="btn del" data-adm="delrem" data-rid="${esc(r.id)}">Remove</button>
  </div>
</div>`).join('') : '<p class="hint">No stock reminders yet.</p>'}
</div>`;
  a.scrollTop = st;
}

async function connectProjectFolder() {
  const m = $('#am');
  try {
    const picked = await window.showDirectoryPicker({ mode: 'readwrite' });
    await picked.getDirectoryHandle('images', { create: true });
    await picked.getDirectoryHandle('data', { create: true });
    dirHandle = picked;
    admR();
    await persistState(true);
    if ($('#am')) $('#am').textContent = 'Connected to project folder — PNGs & edits save directly into project files.';
  } catch (err) {
    if (err && err.name !== 'AbortError' && m) {
      m.textContent = 'Could not connect project folder.';
    }
  }
}

async function closeAdmin() {
  clearTimeout(autoSaveTimer);
  await persistState(true);
  const a = $('#adm');
  if (a) a.remove();
  view('menu');
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-adm]');
  if (!t) return;
  const a = t.dataset.adm, i = +t.dataset.i, j = +t.dataset.j;
  if (a === 'close') $('#adm').remove();
  else if (a === 'unlock') unlock();
  else if (a === 'back') closeAdmin();
  else if (a === 'connect-dir') connectProjectFolder();
  else if (a === 'rmlogo') {
    SHOP.logoImg = '';
    admR();
    persistState();
  } else if (a === 'rmhero') {
    SHOP.heroImg = '';
    admR();
    persistState();
  } else if (a === 'new') {
    P.push({ id: Math.max(0, ...P.map(x => x.id)) + 1, n: 'New item', t: S.cats[0] || '', k: 'Balls', p: 0, c: 0, d: '' });
    admR();
    $('#adm').scrollTop = 1e6;
    persistState();
  } else if (a === 'rmimg') {
    delete P[i].img;
    admR();
    persistState();
  } else if (a === 'rmcimg') {
    delete S.combos[j].img;
    admR();
    persistState();
  } else if (a === 'newcombo') {
    S.combos.push({ id: Math.max(0, ...S.combos.map(x => x.id)) + 1, n: 'New combo', a: P[0] && P[0].id, b: P[1] && P[1].id, p: 0, d: '' });
    admR();
    $('#adm').scrollTop = 1e6;
    persistState();
  } else if (a === 'delcombo') {
    if (t.dataset.sure) {
      S.combos.splice(j, 1);
      admR();
      persistState();
    } else {
      t.dataset.sure = 1;
      t.textContent = 'Tap again to delete';
    }
  } else if (a === 'addcat') {
    const v = $('#newcat').value.trim();
    if (v && !S.cats.includes(v)) {
      S.cats.push(v);
      admR();
      persistState();
    }
  } else if (a === 'delcat') {
    if (t.dataset.sure) {
      const c = S.cats[j];
      P.forEach(p => { if (p.t === c) p.t = ''; });
      S.cats.splice(j, 1);
      admR();
      persistState();
    } else {
      t.dataset.sure = 1;
      t.textContent = 'Tap again to delete';
    }
  } else if (a === 'del') {
    if (t.dataset.sure) {
      const pid = P[i].id;
      P.splice(i, 1);
      S.combos = S.combos.filter(c => c.a !== pid && c.b !== pid);
      admR();
      persistState();
    } else {
      t.dataset.sure = 1;
      t.textContent = 'Tap again to delete';
    }
  } else if (a === 'remwa') {
    const entry = reminders.find(r => r.id === t.dataset.rid);
    if (!entry) return;
    const digits = String(entry.phone || '').replace(/\D/g, '');
    if (!digits) return;
    const msg = `Hi! "${entry.productName}" is back in stock at ${SHOP.name}!`;
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  } else if (a === 'delrem') {
    const rid = t.dataset.rid;
    saveReminders(reminders.filter(r => r.id !== rid));
    if (syncMode === 'local' && adminToken) {
      fetch(`/api/reminders/${encodeURIComponent(rid)}`, {
        method: 'DELETE',
        headers: { 'X-Admin-Auth': adminToken }
      }).catch(() => {});
    }
    admR();
    refresh();
  }
});

document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.s) {
    if ((d.s === 'logoImg' || d.s === 'heroImg') && !t.value && String(SHOP[d.s] || '').startsWith('data:')) return;
    SHOP[d.s] = d.s === 'hero' ? +t.value : t.value;
    scheduleAutoSave();
  } else if (d.cb) {
    const c = S.combos[d.j];
    if (d.cb === 'img' && !t.value && String(c.img || '').startsWith('data:')) return;
    c[d.cb] = (d.cb === 'a' || d.cb === 'b') ? +t.value : d.cb === 'p' ? (+t.value || 0) : d.cb === 'hide' ? t.checked : t.value;
    scheduleAutoSave();
  } else if (d.p) {
    const p = P[d.i];
    if (d.p === 'img' && !t.value && String(p.img || '').startsWith('data:')) return;
    p[d.p] = (d.p === 'p' || d.p === 'c') ? (+t.value || 0) : (d.p === 'out' || d.p === 'hide') ? t.checked : t.value;
    scheduleAutoSave();
  }
});

document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.cn !== undefined) renameCat(+d.cn, t.value);
  else if (d.pc !== undefined) {
    P[+d.pc].t = t.checked ? S.cats[+d.j] : '';
    admR();
    persistState();
  } else if (d.p === 'out' || d.p === 'hide' || d.cb === 'hide') {
    admR();
    persistState();
  } else if (d.p === 't' || d.p === 'img' || d.p === 'k' || d.p === 'c' || d.cb === 'a' || d.cb === 'b' || d.cb === 'p' || d.cb === 'img' || d.s === 'hero' || d.s === 'logoImg' || d.s === 'heroImg') {
    admR();
    persistState();
  } else if (d.upKind && t.files[0]) {
    uploadImage(d.upKind, d.i !== undefined ? +d.i : +d.j, t.files[0]);
  }
});

function renameCat(j, v) {
  v = v.trim();
  const old = S.cats[j];
  if (!v || S.cats.some((c, k) => k !== j && c === v)) { admR(); return; }
  P.forEach(p => { if (p.t === old) p.t = v; });
  S.cats[j] = v;
  admR();
  persistState();
}

document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'pw') unlock();
  else if (e.target.id === 'newcat') document.querySelector('[data-adm=addcat]').click();
});

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(r.error || new Error('read_failed'));
    r.readAsDataURL(blob);
  });
}

function sanitizeSlug(name) {
  return String(name || 'image')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'image';
}

async function encodeImageFile(file, maxW, maxH, keepPng) {
  const directTypes = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
  const directLimit = syncMode === 'github'
    ? 2.8 * 1024 * 1024
    : (syncMode === 'local' || dirHandle)
      ? 5 * 1024 * 1024
      : 700 * 1024;
  if (directTypes[file.type] && file.size <= directLimit) {
    const dataUrl = await blobToDataUrl(file);
    return { blob: file, dataUrl, ext: directTypes[file.type] };
  }

  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxW / bmp.width, maxH / bmp.height);
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  if (bmp.close) bmp.close();

  const usePng = keepPng || file.type === 'image/png';
  const mime = usePng ? 'image/png' : 'image/webp';
  let blob = await new Promise(res => canvas.toBlob(res, mime, 0.9));
  if (!blob) blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
  const dataUrl = await blobToDataUrl(blob);
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpg' : 'webp';
  return { blob, dataUrl, ext };
}

async function writeBlobToDirectory(folder, baseName, ext, blob) {
  const imagesDir = await dirHandle.getDirectoryHandle('images', { create: true });
  const subDir = await imagesDir.getDirectoryHandle(folder, { create: true });
  const safeBase = sanitizeSlug(baseName);
  for (const oldExt of ['png', 'jpg', 'jpeg', 'webp']) {
    if (oldExt === ext) continue;
    try { await subDir.removeEntry(`${safeBase}.${oldExt}`); } catch (e) {}
  }
  const fileName = `${safeBase}.${ext}`;
  const fh = await subDir.getFileHandle(fileName, { create: true });
  const writable = await fh.createWritable();
  await writable.write(blob);
  await writable.close();
  return `images/${folder}/${fileName}?v=${Date.now()}`;
}

async function uploadToServer(folder, name, dataUrl) {
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Auth': adminToken
    },
    body: JSON.stringify({ folder, name, dataUrl })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.error || 'upload_failed');
  return data.path;
}

async function uploadImage(kind, idx, file) {
  const m = $('#am');
  try {
    if (m) m.textContent = syncMode === 'github' ? 'Uploading image to GitHub…' : 'Saving image…';
    let folder = 'products';
    let name = 'item';
    let maxW = 1000;
    let maxH = 1000;
    let keepPng = false;

    if (kind === 'logo') {
      folder = 'brand';
      name = 'logo';
      maxW = 400;
      maxH = 400;
      keepPng = true;
    } else if (kind === 'hero') {
      folder = 'landing';
      name = 'hero';
      maxW = 1200;
      maxH = 1200;
    } else if (kind === 'combo') {
      const c = S.combos[idx];
      folder = 'combos';
      name = `combo-${c.id}-${c.n || 'item'}`;
    } else {
      const p = P[idx];
      folder = 'products';
      name = `product-${p.id}-${p.n || 'item'}`;
    }

    const encoded = await encodeImageFile(file, maxW, maxH, keepPng);
    let storedValue = encoded.dataUrl;
    if (syncMode === 'local' || syncMode === 'github') {
      storedValue = await uploadToServer(folder, name, encoded.dataUrl);
    } else if (dirHandle) {
      storedValue = await writeBlobToDirectory(folder, name, encoded.ext, encoded.blob);
    }

    if (kind === 'logo') SHOP.logoImg = storedValue;
    else if (kind === 'hero') SHOP.heroImg = storedValue;
    else if (kind === 'combo') S.combos[idx].img = storedValue;
    else P[idx].img = storedValue;

    admR();
    await persistState(true);
    if ($('#am')) {
      $('#am').textContent = isCloudOrProjectLinked()
        ? `Uploaded ${storedValue.split('?')[0]} — visible to everyone ✓`
        : 'Saved on this browser only. Add GITHUB_TOKEN in Vercel (or run "npm run local") so everyone sees it.';
    }
  } catch (err) {
    if ($('#am')) $('#am').textContent = 'Upload failed: ' + (err && err.message ? err.message : 'try a smaller image.');
  }
}

function scheduleAutoSave() {
  clearTimeout(autoSaveTimer);
  const delay = syncMode === 'github' ? 850 : 350;
  autoSaveTimer = setTimeout(() => { persistState(); }, delay);
}

async function writeStateToDirectory() {
  const dataDir = await dirHandle.getDirectoryHandle('data', { create: true });
  const stateJsonHandle = await dataDir.getFileHandle('state.json', { create: true });
  const wJson = await stateJsonHandle.createWritable();
  await wJson.write(JSON.stringify(S, null, 2) + '\n');
  await wJson.close();

  const fh = await dataDir.getFileHandle('default-state.js', { create: true });
  const writable = await fh.createWritable();
  const content =
    'window.STALL_BASE_STATE = ' + JSON.stringify(S, null, 2) + ';\n\n' +
    'window.STALL_PAL = ' + JSON.stringify(PAL, null, 2) + ';\n';
  await writable.write(content);
  await writable.close();
}

function persistState(quiet) {
  S._updatedAt = Date.now();
  try {
    localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(S));
  } catch (err) {}

  heroInit();
  refresh();

  saveQueue = saveQueue.then(async () => {
    const m = $('#am');
    if (syncMode === 'local' || syncMode === 'github') {
      try {
        const res = await fetch('/api/state', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Auth': adminToken
          },
          body: JSON.stringify({ ...S, _pal: PAL })
        });
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          if (m) m.textContent = 'Sync failed: ' + (d.error || res.status);
          return;
        }
        if (m && !quiet) {
          m.textContent = syncMode === 'github' ? 'Synced to GitHub for everyone ✓' : 'Saved to project files ✓';
        }
      } catch (err) {
        if (m) m.textContent = 'Network error while syncing.';
      }
      return;
    }

    if (dirHandle) {
      try {
        await writeStateToDirectory();
        if (m && !quiet) m.textContent = 'Saved to project files ✓';
      } catch (err) {
        if (m) m.textContent = 'Could not write to connected folder.';
      }
      return;
    }

    if (m && !quiet) m.textContent = 'Saved on this browser only.';
  });

  return saveQueue;
}

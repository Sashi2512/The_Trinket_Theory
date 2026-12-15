const SUN_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const MOON_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const PLUS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
const BELL_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';

const DEFAULT_LOGO_SVG = `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="logo-stripes" width="24" height="200" patternUnits="userSpaceOnUse">
      <rect width="12" height="200" fill="#a7b497"/>
      <rect x="12" width="12" height="200" fill="#f6f1e6"/>
    </pattern>
    <clipPath id="logo-clip">
      <circle cx="100" cy="100" r="95"/>
    </clipPath>
  </defs>
  <g clip-path="url(#logo-clip)">
    <rect width="200" height="200" fill="url(#logo-stripes)"/>
    <path d="M100 20c14 0 22 10 35 12 16 2 28 14 26 30-2 13 8 21 8 38s-10 25-8 38c2 16-10 28-26 30-13 2-21 12-35 12s-22-10-35-12c-16-2-28-14-26-30 2-13-8-21-8-38s10-25 8-38c-2-16 10-28 26-30 13-2 21-12 35-12z" fill="#f8d0d3" stroke="#e49aa4" stroke-width="4.5"/>
    <path d="M91 49c-5-8-14-7-15 1-1 9 7 15 10 23 2 6-2 11-9 13-11 3-17 12-13 21 4 8 18 11 36 10 19-1 31-9 35-21 3-9 2-18-3-23-3 6-8 10-13 11 2-6 1-12-2-16-3 6-8 10-13 11-2-11-7-22-13-30z" fill="#fff8f6" stroke="#7d222e" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="83" cy="50" r="1.7" fill="#7d222e"/>
    <path d="M76 51l-5 2 5 2" fill="#c96f7b"/>
    <path d="M58 112c24 3 58 3 84 0M66 116c20 2 48 2 68 0" stroke="#7d222e" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M55 52l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM145 52l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#7d222e"/>
    <path d="M42 75c8 2 14 8 16 16-8-2-14-8-16-16zm116 0c-8 2-14 8-16 16 8-2 14-8 16-16zM46 135c8-2 14-8 16-16-8 2-14 8-16 16zm108 0c-8-2-14-8-16-16 8 2 14 8 16 16z" fill="#788865"/>
    <text x="100" y="136" text-anchor="middle" fill="#7d222e" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="22">Trinket</text>
    <text x="100" y="156" text-anchor="middle" fill="#7d222e" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="22">Theory</text>
    <text x="100" y="170" text-anchor="middle" fill="#7d222e" font-family="Georgia, serif" font-style="italic" font-size="10.5">by Bhumi</text>
  </g>
  <circle cx="100" cy="100" r="95" fill="none" stroke="#8b987b" stroke-width="5"/>
</svg>`;

/* Crisp Inline SVG Artwork */
function art(t, h) {
  if (t === 'Bowl') {
    return `<svg viewBox="0 0 220 180" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="110" cy="154" rx="56" ry="9" fill="#2a1418" opacity=".14"/>
      <path d="M74 140h72l-4 11c-1 3-4 5-8 5H86c-4 0-7-2-8-5z" fill="#f6c7d2" stroke="#2a1418" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M32 62h156c0 48-28 80-78 80S32 110 32 62z" fill="#fff7f8" stroke="#2a1418" stroke-width="3.8" stroke-linejoin="round"/>
      <ellipse cx="110" cy="62" rx="78" ry="16" fill="#ffd9e2" stroke="#2a1418" stroke-width="3.8"/>
      <ellipse cx="110" cy="64" rx="68" ry="11" fill="#f7b3c4" opacity=".65"/>
      <!-- Tiny pink polka dots -->
      <circle cx="62" cy="92" r="4" fill="${h}"/>
      <circle cx="88" cy="108" r="3.8" fill="${h}"/>
      <circle cx="114" cy="94" r="4.2" fill="${h}"/>
      <circle cx="138" cy="112" r="3.6" fill="${h}"/>
      <circle cx="76" cy="123" r="3.4" fill="${h}"/>
      <circle cx="116" cy="126" r="3.8" fill="${h}"/>
      <!-- Gloss highlight -->
      <path d="M48 84c4 18 14 33 28 42" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/>
      <!-- Cute bow on the side -->
      <g transform="translate(166, 84) rotate(12)">
        <path d="M0 0c-12-10-22-4-18 6 3 7 12 4 18-6z" fill="#e8668a" stroke="#2a1418" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M0 0c12-10 22-4 18 6-3 7-12 4-18-6z" fill="#e8668a" stroke="#2a1418" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M-2 2l-8 16M2 2l9 15" stroke="#e8668a" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M-2 2l-8 16M2 2l9 15" stroke="#2a1418" stroke-width="2" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="4.5" fill="#ff9bb5" stroke="#2a1418" stroke-width="2.5"/>
      </g>
    </svg>`;
  }
  if (t === 'DietCoke') {
    return `<svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="110" cy="182" rx="46" ry="8" fill="#2a1418" opacity=".15"/>
      <rect x="78" y="18" width="64" height="16" rx="7" fill="#ffffff" stroke="#2a1418" stroke-width="3.5"/>
      <path d="M68 34h84l-9 138c-1 6-6 10-12 10H89c-6 0-11-4-12-10z" fill="#faf7f5" stroke="#2a1418" stroke-width="3.8" stroke-linejoin="round"/>
      <path d="M71 64h78l-4 58H75z" fill="#d9232e"/>
      <path d="M71 64h78l-2 14H73z" fill="#2a1418" opacity=".14"/>
      <path d="M75 122h70l-2 12H77z" fill="#2a1418" opacity=".12"/>
      <text x="110" y="92" text-anchor="middle" fill="#ffffff" font-family="Inter,system-ui,sans-serif" font-size="13" font-weight="700" letter-spacing="1.5">diet</text>
      <text x="110" y="109" text-anchor="middle" fill="#ffffff" font-family="Inter,system-ui,sans-serif" font-size="15" font-weight="700" font-style="italic">Coke</text>
      <path d="M84 44h7l-6 116h-7z" fill="#ffffff" opacity=".5"/>
    </svg>`;
  }
  if (t === 'Tumblers') {
    return `<svg viewBox="0 0 100 100">
      <rect x="30" y="6" width="40" height="10" rx="5" fill="#fff" opacity=".94"/>
      <path d="M26 16h48l-6 74a6 6 0 0 1-6 5H38a6 6 0 0 1-6-5z" fill="${h}"/>
      <path d="M26 16h48l-.9 11H26.9z" fill="#000" opacity=".15"/>
      <path d="M34 33h7l-3 53h-4z" fill="#fff" opacity=".35"/>
    </svg>`;
  }
  if (t === 'Balls') {
    return `<svg viewBox="0 0 100 100">
      <ellipse cx="50" cy="93" rx="26" ry="4" fill="#000" opacity=".12"/>
      <circle cx="50" cy="52" r="37" fill="${h}"/>
      <path d="M15 44Q50 70 85 44M16 64Q50 40 84 64" stroke="#fff" stroke-width="3" fill="none" opacity=".58"/>
      <ellipse cx="36" cy="34" rx="10" ry="6" transform="rotate(-35 36 34)" fill="#fff" opacity=".42"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 100 100">
    <path d="M14 62Q50 12 86 62" stroke="${h}" stroke-width="16" stroke-linecap="round" fill="none"/>
    <path d="M22 72Q50 42 78 72" stroke="${h}" stroke-width="7" stroke-dasharray="5 5" fill="none"/>
    <circle cx="50" cy="34" r="4" fill="#fff" opacity=".65"/>
  </svg>`;
}

const imgTag = (src, alt) => `<img src="${esc(src)}" alt="${esc(alt || '')}" onerror="window.imgFallback&&window.imgFallback(this)">`;
const pic = (p, h) => p.img ? imgTag(p.img, p.n) : art(p.k || p.t, h);

// All page art is drawn with Canvas2D and used as textures. Live pages redraw each frame while visible.
export const CW = 640, CH = 853;
const FONT = '"Noto Naskh Arabic","Amiri","Scheherazade New","Segoe UI",Tahoma,sans-serif';
const nf = new Intl.NumberFormat('ar-EG');
export const ar = (n) => nf.format(n);
const mk = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return c; };
const INK = '#2a2118', GOLD = '#c99a3b', TEAL = '#0f4c5c';

// ---- paper background (cached per side) -------------------------------------
const bgCache = {};
function paperBg(side) {
  if (bgCache[side]) return bgCache[side];
  const c = mk(), x = c.getContext('2d');
  x.fillStyle = '#f3ead4'; x.fillRect(0, 0, CW, CH);
  let seed = side === 'R' ? 7 : 13; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(${90 + rnd() * 60},${70 + rnd() * 50},40,${rnd() * 0.045})`; x.fillRect(rnd() * CW, rnd() * CH, 1 + rnd() * 2, 1 + rnd() * 2); }
  const v = x.createRadialGradient(CW / 2, CH / 2, CH * 0.3, CW / 2, CH / 2, CH * 0.75); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(120,80,30,.16)');
  x.fillStyle = v; x.fillRect(0, 0, CW, CH);
  // gutter shadow on the spine edge (R page: spine on its left, L page: spine on its right)
  const g = side === 'R' ? x.createLinearGradient(0, 0, 90, 0) : x.createLinearGradient(CW, 0, CW - 90, 0);
  g.addColorStop(0, 'rgba(60,35,10,.38)'); g.addColorStop(1, 'rgba(60,35,10,0)');
  x.fillStyle = g; x.fillRect(side === 'R' ? 0 : CW - 90, 0, 90, CH);
  return (bgCache[side] = c);
}
function wrap(c, text, maxW) {
  const out = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
function rtl(c, align = 'right') { c.direction = 'rtl'; c.textAlign = align; c.textBaseline = 'alphabetic'; }
function ornament(c, y) {
  c.save(); c.strokeStyle = GOLD; c.fillStyle = GOLD; c.lineWidth = 2;
  c.beginPath(); c.moveTo(80, y); c.lineTo(CW / 2 - 18, y); c.moveTo(CW / 2 + 18, y); c.lineTo(CW - 80, y); c.stroke();
  c.beginPath(); c.moveTo(CW / 2, y - 9); c.lineTo(CW / 2 + 9, y); c.lineTo(CW / 2, y + 9); c.lineTo(CW / 2 - 9, y); c.closePath(); c.fill(); c.restore();
}
function textPage(c, side, { kicker, title, body, num }) {
  c.drawImage(paperBg(side), 0, 0);
  const m = side === 'R' ? 64 : 56, right = CW - (side === 'R' ? 56 : 64);
  rtl(c); c.fillStyle = GOLD; c.font = `700 26px ${FONT}`; c.fillText(kicker, right, 92);
  c.fillStyle = INK; c.font = `800 58px ${FONT}`; c.fillText(title, right, 168);
  ornament(c, 212);
  c.font = `500 30px ${FONT}`; c.fillStyle = '#33281c'; let y = 280;
  for (const p of body) {
    if (p.startsWith('•')) { c.fillStyle = GOLD; c.fillText('✦', right, y); c.fillStyle = '#33281c'; }
    for (const l of wrap(c, p.replace(/^•\s*/, ''), CW - m - 56 - (p.startsWith('•') ? 44 : 0))) { c.fillText(l, right - (p.startsWith('•') ? 44 : 0), y); y += 50; }
    y += 18;
  }
  c.textAlign = 'center'; c.direction = 'ltr'; c.fillStyle = '#8a6a30'; c.font = `600 26px ${FONT}`; c.fillText(ar(num), CW / 2, CH - 44);
}
// dark glowing panel used by the illustrated / interactive pages
function panel(c, side, title) {
  c.drawImage(paperBg(side), 0, 0);
  const x = 40, y = 44, w = CW - 80, h = CH - 88;
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, 26); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#0d1b2e'); g.addColorStop(1, '#050a14'); c.fillStyle = g; c.fillRect(x, y, w, h);
  c.restore();
  c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.roundRect(x, y, w, h, 26); c.stroke();
  rtl(c, 'center'); c.textAlign = 'center'; c.fillStyle = '#f0c765'; c.font = `700 30px ${FONT}`; c.fillText(title, CW / 2, y + 56);
  return { x, y, w, h };
}
function caption(c, text, y = CH - 90) {
  c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = '#c9d4e8'; c.font = `500 25px ${FONT}`;
  const lines = wrap(c, text, CW - 150); lines.forEach((l, i) => c.fillText(l, CW / 2, y - (lines.length - 1 - i) * 36));
}
function glowLine(c, x1, y1, x2, y2, color, w = 4, blur = 18) {
  c.save(); c.lineCap = 'round'; c.shadowColor = color; c.shadowBlur = blur; c.strokeStyle = color; c.lineWidth = w;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore();
}
function wl2rgb(w) {
  let r = 0, g = 0, b = 0;
  if (w < 440) { r = -(w - 440) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = -(w - 510) / 20; }
  else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = -(w - 645) / 65; } else r = 1;
  const f = w < 420 ? 0.3 + 0.7 * (w - 380) / 40 : w > 700 ? 0.3 + 0.7 * (780 - w) / 80 : 1;
  return [r, g, b].map((v) => Math.round(255 * Math.pow(Math.max(0, v * f), 0.8)));
}
const rgb = (a, al = 1) => `rgba(${a[0]},${a[1]},${a[2]},${al})`;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---- the pages ---------------------------------------------------------------
const TEXTS = [
  { kicker: 'الفصل الأول', title: 'ما هو الضوء؟', body: ['الضوء هو الطاقة اللي بتخلّينا نشوف الدنيا. بيطلع من الشمس والنجوم والنار واللمبة، وبيسافر في خط مستقيم لحد ما يخبط في حاجة.', 'جزء منه بيرجع لعنينا، وده اللي بنسميه الرؤية. في الكتاب ده هتمسك الضوء بإيدك: تطلقه، وتكسره، وتفرده ألوان.', 'اسحب الصفحة بصباعك عشان تقلب.'] },
  { kicker: 'الفصل الثاني', title: 'أسرع حاجة في الكون', body: ['سرعة الضوء حوالي ٣٠٠ ألف كيلومتر في الثانية. يعني يلف حوالي سبع مرات ونص حوالين الأرض في ثانية واحدة.', 'من القمر للأرض بياخد ثانية وتلت تقريباً. جرّب بنفسك: دوس على الصفحة اللي جنبك وأطلق فوتون.'] },
  { kicker: 'الفصل الثالث', title: 'الانعكاس', body: ['لما الضوء يخبط في مراية بيرجع بنفس الزاوية اللي جه بيها. زاوية السقوط بتساوي زاوية الانعكاس.', 'حرّك مصدر الضوء بصباعك وشوف الشعاع المنعكس بيتحرك إزاي.'] },
  { kicker: 'الفصل الرابع', title: 'الانكسار والمنشور', body: ['لما الضوء يعدّي من الهوا للإزاز أو الميه بيتحني. وكل لون بيتحني بزاوية مختلفة شوية.', 'عشان كده المنشور بيفرد الضوء الأبيض لألوانه. اسحب على الصفحة وغيّر زاوية الشعاع.'] },
  { kicker: 'الفصل الخامس', title: 'ألوان الطيف', body: ['كل لون ليه طول موجة. البنفسجي أقصر موجة (حوالي ٣٨٠ نانومتر) والأحمر أطول (حوالي ٧٥٠).', 'عينك بتشوف المدى ده بس. اسحب صباعك على الشريط واختار لونك.'] },
  { kicker: 'الفصل السادس', title: 'إزاي بنشوف؟', body: ['الضوء بيخبط في الجسم وبيرجع منه لعنينا. العدسة اللي جوه العين بتجمّع الشعاع على الشبكية في الخلف.', 'والمخ بيقلب الصورة تاني. من غير ضوء، مفيش رؤية.'] },
  { kicker: 'الفصل السابع', title: 'ضوء من الماضي', body: ['السنة الضوئية هي المسافة اللي الضوء بيقطعها في سنة، حوالي ٩٫٥ تريليون كيلومتر.', 'لما بتبص على نجم بعيد بتشوفه زي ما كان من سنين. وبعض النجوم اللي في السما ممكن تكون اختفت من زمان.'] },
  { kicker: 'الخلاصة', title: 'اللي اتعلمناه', body: ['• الضوء بيسافر ٣٠٠ ألف كم في الثانية.', '• بيرتد من المراية بنفس الزاوية.', '• بينكسر في الإزاز والميه.', '• الأبيض خليط من ألوان الطيف.', '• اللي بنشوفه من النجوم هو ماضيها.'] },
];

export function createPages() {
  const pages = Array.from({ length: 17 }, (_, i) => ({ i, canvas: mk(), live: false, demo: null, draw: null, side: i % 2 ? 'R' : 'L' }));
  pages[0].side = 'C'; pages[16].side = 'L';
  // text pages: odd indices 1,3,...,15 (right-hand pages)
  TEXTS.forEach((t, k) => { const p = pages[2 * k + 1]; p.draw = (c) => textPage(c, 'R', { ...t, num: 2 * k + 1 }); });

  // cover
  pages[0].draw = (c) => {
    const g = c.createLinearGradient(0, 0, CW, CH); g.addColorStop(0, '#12596b'); g.addColorStop(1, '#082c38'); c.fillStyle = g; c.fillRect(0, 0, CW, CH);
    let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`; c.fillRect(rnd() * CW, rnd() * CH, 1 + rnd() * 2, 1); }
    c.strokeStyle = GOLD; c.lineWidth = 5; c.strokeRect(38, 38, CW - 76, CH - 76); c.lineWidth = 2; c.strokeRect(54, 54, CW - 108, CH - 108);
    for (const [x, y] of [[54, 54], [CW - 54, 54], [54, CH - 54], [CW - 54, CH - 54]]) { c.fillStyle = GOLD; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }
    const cx = CW / 2, cy = 330; const rg = c.createRadialGradient(cx, cy, 10, cx, cy, 190); rg.addColorStop(0, 'rgba(255,225,140,.9)'); rg.addColorStop(0.35, 'rgba(240,190,70,.35)'); rg.addColorStop(1, 'rgba(240,190,70,0)');
    c.fillStyle = rg; c.fillRect(cx - 200, cy - 200, 400, 400);
    c.strokeStyle = GOLD; c.lineWidth = 3;
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, r1 = 62, r2 = i % 2 ? 120 : 160; c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke(); }
    c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(cx, cy, 48, 0, 7); c.fill();
    rtl(c, 'center'); c.textAlign = 'center'; c.fillStyle = '#f5d27a'; c.shadowColor = 'rgba(255,200,80,.8)'; c.shadowBlur = 24; c.font = `800 124px ${FONT}`; c.fillText('الضوء', cx, 600); c.shadowBlur = 0;
    c.fillStyle = '#e6dcc0'; c.font = `500 30px ${FONT}`; c.fillText('رحلة أسرع حاجة في الكون', cx, 668);
    c.fillStyle = GOLD; c.font = `600 22px ${FONT}`; c.fillText('كتاب تفاعلي ثلاثي الأبعاد', cx, 760);
  };
  // L pages (even indices 2..14) demos
  const live = (i, title, fn, extra = {}) => { const p = pages[i]; p.live = true; p.st = {}; Object.assign(p, extra); p.draw = (c, t) => { const box = panel(c, 'L', title); fn(c, t, p.st, box); }; };

  live(2, 'الشمس', (c, t, st, b) => {
    const cx = CW / 2, cy = 400;
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2 + t * 0.15, len = 150 + 60 * Math.sin(t * 2 + i); const col = i % 2 ? '#ffd36b' : '#ff9d3c'; glowLine(c, cx + Math.cos(a) * 110, cy + Math.sin(a) * 110, cx + Math.cos(a) * (110 + len), cy + Math.sin(a) * (110 + len), col, 5, 14); }
    for (let i = 0; i < 40; i++) { const a = i * 2.399, d = 130 + ((t * 70 + i * 37) % 260); c.fillStyle = `rgba(255,240,190,${1 - (d - 130) / 260})`; c.beginPath(); c.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3, 0, 7); c.fill(); }
    const g = c.createRadialGradient(cx, cy, 20, cx, cy, 120); g.addColorStop(0, '#fff7d6'); g.addColorStop(0.6, '#ffc84a'); g.addColorStop(1, '#ff8a1f'); c.fillStyle = g; c.shadowColor = '#ffb347'; c.shadowBlur = 60; c.beginPath(); c.arc(cx, cy, 108, 0, 7); c.fill(); c.shadowBlur = 0;
    caption(c, 'ضوء الشمس بياخد حوالي ٨ دقايق وكام ثانية عشان يوصلنا');
  });

  live(4, 'سباق الفوتون', (c, t, st, b) => {
    const E = [140, 230], M = [500, 640];
    const earth = c.createRadialGradient(E[0] - 14, E[1] - 14, 6, E[0], E[1], 64); earth.addColorStop(0, '#6fd0ff'); earth.addColorStop(0.6, '#1c6fb8'); earth.addColorStop(1, '#0b2d57');
    c.fillStyle = earth; c.shadowColor = '#4aa8ff'; c.shadowBlur = 30; c.beginPath(); c.arc(E[0], E[1], 60, 0, 7); c.fill(); c.shadowBlur = 0;
    c.fillStyle = '#d9d9d2'; c.beginPath(); c.arc(M[0], M[1], 34, 0, 7); c.fill(); c.fillStyle = '#b5b5ae'; for (const [dx, dy, r] of [[-9, -6, 7], [8, 9, 5], [10, -12, 4]]) { c.beginPath(); c.arc(M[0] + dx, M[1] + dy, r, 0, 7); c.fill(); }
    c.setLineDash([6, 10]); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(...E); c.lineTo(...M); c.stroke(); c.setLineDash([]);
    const el = st.start == null ? null : (t - st.start); const DUR = 3.2; // slow motion: 1.28 s becomes 3.2 s
    let prog = el == null ? 0 : clamp(el / DUR, 0, 1);
    if (el != null) { const px = E[0] + (M[0] - E[0]) * prog, py = E[1] + (M[1] - E[1]) * prog; for (let k = 8; k > 0; k--) { const q = clamp(prog - k * 0.012, 0, 1); c.fillStyle = `rgba(255,230,140,${0.5 - k * 0.055})`; c.beginPath(); c.arc(E[0] + (M[0] - E[0]) * q, E[1] + (M[1] - E[1]) * q, 14 - k, 0, 7); c.fill(); }
      c.fillStyle = '#fff6c8'; c.shadowColor = '#ffd25a'; c.shadowBlur = 30; c.beginPath(); c.arc(px, py, 12, 0, 7); c.fill(); c.shadowBlur = 0; }
    c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = '#fff'; c.font = `800 64px ${FONT}`; c.fillText(ar(+(prog * 1.28).toFixed(2)) + ' ث', CW / 2, 470);
    c.fillStyle = '#8fa4c6'; c.font = `500 24px ${FONT}`; c.fillText('(بالحركة البطيئة ×٢٫٥)', CW / 2, 508);
    if (prog >= 1) { c.fillStyle = '#7ee2a8'; c.font = `700 30px ${FONT}`; c.fillText('وصل القمر! ٣٨٤ ألف كم', CW / 2, 560); }
    c.fillStyle = prog > 0 && prog < 1 ? 'rgba(240,199,101,.35)' : '#f0c765'; c.beginPath(); c.roundRect(CW / 2 - 110, 590, 220, 62, 31); c.fill();
    c.fillStyle = '#1a1405'; c.font = `800 30px ${FONT}`; c.fillText(prog >= 1 || el == null ? 'أطلق الفوتون' : 'جاري الإطلاق…', CW / 2, 632);
    caption(c, 'الطيارة هتاخد أكتر من ١٧ يوم لنفس المسافة', CH - 90);
  }, { demo: { onDown(p, x, y, t) { if (p.st.start == null || t - p.st.start > 3.4) p.st.start = t; } } });

  live(6, 'قانون الانعكاس', (c, t, st, b) => {
    const ang = st.ang ?? 0.9; // incidence angle from the normal, radians
    const mx = CW / 2, my = 560;
    c.fillStyle = '#9fb6cf'; c.fillRect(mx - 220, my, 440, 14); const gg = c.createLinearGradient(mx - 220, my, mx + 220, my); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, 'rgba(255,255,255,.9)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gg; c.fillRect(mx - 220, my, 440, 4);
    c.setLineDash([8, 8]); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx, my - 330); c.stroke(); c.setLineDash([]);
    const L = 320, sx = mx - Math.sin(ang) * L, sy = my - Math.cos(ang) * L, rx = mx + Math.sin(ang) * L, ry = my - Math.cos(ang) * L;
    glowLine(c, sx, sy, mx, my, '#ffe08a', 6, 24); glowLine(c, mx, my, rx, ry, '#7fd4ff', 6, 24);
    c.fillStyle = '#fff3c4'; c.shadowColor = '#ffd25a'; c.shadowBlur = 30; c.beginPath(); c.arc(sx, sy, 20, 0, 7); c.fill(); c.shadowBlur = 0;
    const deg = Math.round(ang * 180 / Math.PI);
    c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.beginPath(); c.arc(mx, my, 90, -Math.PI / 2 - ang, -Math.PI / 2); c.stroke(); c.strokeStyle = '#7fd4ff'; c.beginPath(); c.arc(mx, my, 110, -Math.PI / 2, -Math.PI / 2 + ang); c.stroke();
    c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = '#ffe08a'; c.font = `700 30px ${FONT}`; c.fillText(`سقوط ${ar(deg)}°`, mx - 120, my + 70); c.fillStyle = '#7fd4ff'; c.fillText(`انعكاس ${ar(deg)}°`, mx + 120, my + 70);
    c.fillStyle = '#8fa4c6'; c.font = `500 24px ${FONT}`; c.fillText('اسحب بصباعك يمين وشمال', mx, 160 + 20);
    caption(c, 'زاوية السقوط = زاوية الانعكاس');
  }, { demo: { onMove(p, x) { p.st.ang = clamp((x - CW / 2) / 220, -1, 1) * 0 + clamp(0.15 + (x - 60) / (CW - 120) * 1.2, 0.15, 1.35); }, onDown(p, x) { this.onMove(p, x); } } });

  live(8, 'المنشور', (c, t, st, b) => {
    const inc = st.inc ?? 0.95; // incident angle at face (rad)
    const A = Math.PI / 3, n0 = 1.5, cx = 330, cy = 470, side = 250, h = side * Math.sin(A);
    const P = [[cx, cy - h * 2 / 3], [cx - side / 2, cy + h / 3], [cx + side / 2, cy + h / 3]];
    const g = c.createLinearGradient(P[1][0], P[0][1], P[2][0], P[2][1]); g.addColorStop(0, 'rgba(180,220,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,.10)');
    c.fillStyle = g; c.strokeStyle = 'rgba(210,235,255,.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(...P[0]); c.lineTo(...P[1]); c.lineTo(...P[2]); c.closePath(); c.fill(); c.stroke();
    // entry on left face (midpoint), face direction and normal
    const e = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2], x2 = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2];
    const nL = Math.atan2(-(P[1][0] - P[0][0]), P[1][1] - P[0][1]); // outward normal angle of left face (points up-left)
    const nAng = Math.atan2(-Math.cos(Math.PI / 6) * 0 - 0.5, -Math.cos(Math.PI / 6)); // normal of left face: up-left
    const inDir = nAng + Math.PI + inc * 0; // placeholder (direction computed below)
    // incoming ray comes from the left, rotated by drag around the entry point
    const srcAng = Math.PI + (inc - 0.95) * 0.9 + 0.0 + 0.0; // direction pointing to source
    const sx = e[0] + Math.cos(srcAng) * 260 - 0, sy = e[1] + Math.sin(srcAng) * 260 + 40;
    glowLine(c, sx, sy, e[0], e[1], '#ffffff', 7, 22);
    const dirIn = Math.atan2(e[1] - sy, e[0] - sx);
    const spread = [];
    for (let k = 0; k < 9; k++) { const w = 400 + k * 45, n = n0 + 0.022 * (700 - w) / 300 + 0.012; const i1 = clamp(inc, 0.2, 1.3);
      const r1 = Math.asin(Math.sin(i1) / n), r2 = A - r1, s2 = n * Math.sin(r2); const i2 = Math.asin(clamp(s2, -1, 1)); const dev = i1 + i2 - A;
      const out = dirIn + 0.0 + dev * 1.0; const L2 = 330; const col = rgb(wl2rgb(w)); spread.push([out, col]); }
    c.globalCompositeOperation = 'lighter';
    for (const [out, col] of spread) glowLine(c, x2[0], x2[1], x2[0] + Math.cos(out) * 330, x2[1] + Math.sin(out) * 330, col, 5, 10);
    glowLine(c, e[0], e[1], x2[0], x2[1], 'rgba(255,255,255,.7)', 4, 8);
    c.globalCompositeOperation = 'source-over';
    c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = '#8fa4c6'; c.font = `500 24px ${FONT}`; c.fillText('اسحب لفوق وتحت وغيّر زاوية الشعاع', CW / 2, 150);
    caption(c, 'البنفسجي بينحني أكتر، والأحمر أقل');
  }, { demo: { onMove(p, x, y) { p.st.inc = clamp(0.35 + (y - 150) / 560 * 0.95, 0.35, 1.25); }, onDown(p, x, y) { this.onMove(p, x, y); } } });

  live(10, 'الطيف المرئي', (c, t, st, b) => {
    const wlv = st.wl ?? 560, col = wl2rgb(wlv);
    const bx = 70, bw = CW - 140, by = 600;
    const g = c.createLinearGradient(bx, 0, bx + bw, 0); for (let i = 0; i <= 20; i++) g.addColorStop(i / 20, rgb(wl2rgb(380 + 370 * i / 20))); c.fillStyle = g; c.beginPath(); c.roundRect(bx, by, bw, 54, 14); c.fill();
    const kx = bx + (wlv - 380) / 370 * bw; c.fillStyle = '#fff'; c.shadowColor = rgb(col); c.shadowBlur = 24; c.beginPath(); c.roundRect(kx - 8, by - 12, 16, 78, 8); c.fill(); c.shadowBlur = 0;
    // animated wave of the chosen wavelength
    c.strokeStyle = rgb(col); c.lineWidth = 6; c.shadowColor = rgb(col); c.shadowBlur = 22; c.beginPath();
    const px = (wlv - 380) / 370 * 20 + 18; // visual period
    for (let x = 70; x <= CW - 70; x += 4) { const y = 330 + Math.sin((x / px) * 1 - t * 6) * 70; x === 70 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); c.shadowBlur = 0;
    c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = rgb(col); c.font = `800 78px ${FONT}`; c.fillText(`${ar(Math.round(wlv))} نانومتر`, CW / 2, 500);
    const f = 299792 / wlv; c.fillStyle = '#c9d4e8'; c.font = `500 26px ${FONT}`; c.fillText(`التردد حوالي ${ar(Math.round(f))} تيراهرتز`, CW / 2, 548);
    c.fillStyle = '#8fa4c6'; c.font = `500 24px ${FONT}`; c.fillText('اسحب على الشريط', CW / 2, 720);
    caption(c, 'عينك بتشوف من ٣٨٠ لـ ٧٥٠ نانومتر بس');
  }, { demo: { onMove(p, x) { p.st.wl = clamp(380 + (x - 70) / (CW - 140) * 370, 380, 750); }, onDown(p, x) { this.onMove(p, x); } } });

  live(12, 'العين', (c, t, st, b) => {
    const ex = 360, ey = 470, R = 150;
    c.fillStyle = 'rgba(255,255,255,.05)'; c.strokeStyle = '#d8e6ff'; c.lineWidth = 4; c.beginPath(); c.arc(ex, ey, R, 0, 7); c.fill(); c.stroke();
    c.fillStyle = 'rgba(120,190,255,.25)'; c.strokeStyle = '#8fd0ff'; c.lineWidth = 3; c.beginPath(); c.ellipse(ex - 70, ey, 20, 66, 0, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = '#ff9a9a'; c.lineWidth = 6; c.beginPath(); c.arc(ex, ey, R - 3, -0.7, 0.7); c.stroke();
    const oy = ey + Math.sin(t * 1.4) * 22, ox = 120; c.fillStyle = '#ffd36b'; c.beginPath(); c.moveTo(ox, oy - 70); c.lineTo(ox - 16, oy - 40); c.lineTo(ox + 16, oy - 40); c.closePath(); c.fill(); c.fillRect(ox - 5, oy - 40, 10, 80);
    const fy = ey - (oy - ey) * 0.0 - (oy - ey) * 0.55; // inverted image on the retina
    const tip = oy - 70;
    for (const [sy, col] of [[tip, '#ffe08a'], [oy - 10, '#ffffff'], [oy + 40, '#ffe08a']]) { const iy = ey - (sy - ey) * 0.5; glowLine(c, ox, sy, ex - 70, ey + (sy - ey) * 0.55, col, 3, 10); glowLine(c, ex - 70, ey + (sy - ey) * 0.55, ex + R - 8, iy, col, 3, 10); }
    c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(ex + R - 8, ey - (tip - ey) * 0.5, 9, 0, 7); c.fill();
    c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = '#8fd0ff'; c.font = `600 24px ${FONT}`; c.fillText('العدسة', ex - 70, ey - 92); c.fillStyle = '#ff9a9a'; c.fillText('الشبكية', ex + 80, ey + R + 40);
    caption(c, 'الصورة بتتكوّن مقلوبة على الشبكية، والمخ بيعدّلها');
  });

  live(14, 'المسافة بالضوء', (c, t, st, b) => {
    const items = [['القمر', 1.28, '١٫٣ ثانية'], ['الشمس', 499, '٨٫٣ دقيقة'], ['المشتري', 2580, '٤٣ دقيقة'], ['ألفا قنطورس', 1.39e8, '٤٫٤ سنة'], ['الشعرى', 2.71e8, '٨٫٦ سنة'], ['أندروميدا', 7.9e13, '٢٫٥ مليون سنة']];
    const el = st.seen == null ? (st.seen = t, 0) : t - st.seen; const maxLog = Math.log10(8e13) + 0.2;
    items.forEach((it, i) => { const y = 170 + i * 108, k = clamp((el - i * 0.25) / 1.1, 0, 1), e = 1 - Math.pow(1 - k, 3); const w = (Math.log10(it[1]) + 0.2) / maxLog * (CW - 190) * e + 4;
      c.textAlign = 'right'; c.direction = 'rtl'; c.fillStyle = '#f0c765'; c.font = `700 28px ${FONT}`; c.fillText(it[0], CW - 70, y);
      const g = c.createLinearGradient(CW - 70 - w, 0, CW - 70, 0); g.addColorStop(0, '#ffd36b'); g.addColorStop(1, '#ff8a3c'); c.fillStyle = g; c.shadowColor = '#ffb347'; c.shadowBlur = 14; c.beginPath(); c.roundRect(CW - 70 - w, y + 14, w, 22, 11); c.fill(); c.shadowBlur = 0;
      c.textAlign = 'left'; c.fillStyle = '#c9d4e8'; c.font = `500 24px ${FONT}`; c.fillText(it[2], 70, y + 4); });
    caption(c, 'المقياس لوغاريتمي، كل خطوة أبعد بكتير', CH - 80);
  }, { onShow(p) { p.st.seen = null; } });

  // end page (back cover inside)
  pages[16].live = true; pages[16].st = {}; pages[16].demo = { onDown(p, x, y, t, api) { api.goTo(0); } };
  pages[16].draw = (c, t) => { const b = panel(c, 'L', 'النهاية');
    for (let i = 0; i < 60; i++) { const a = i * 2.399, d = 60 + ((t * 40 + i * 23) % 330); c.fillStyle = `rgba(255,225,150,${0.8 - d / 420})`; c.beginPath(); c.arc(CW / 2 + Math.cos(a) * d, 400 + Math.sin(a) * d, 2.5, 0, 7); c.fill(); }
    c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = '#fff3c4'; c.shadowColor = '#ffc84a'; c.shadowBlur = 30; c.font = `800 52px ${FONT}`; c.fillText('انتهى الكتاب', CW / 2, 380); c.shadowBlur = 0;
    c.fillStyle = '#c9d4e8'; c.font = `500 28px ${FONT}`; c.fillText('بس الضوء لسه ماشي', CW / 2, 440);
    c.fillStyle = '#f0c765'; c.beginPath(); c.roundRect(CW / 2 - 130, 560, 260, 66, 33); c.fill(); c.fillStyle = '#1a1405'; c.font = `800 30px ${FONT}`; c.fillText('ابدأ من الأول', CW / 2, 604); };
  pages.forEach((p) => { p.ctx = p.canvas.getContext('2d'); p.draw(p.ctx, 0); });
  return pages;
}
export const CANVAS_SIZE = [CW, CH];

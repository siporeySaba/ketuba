// ציור הכתובה על canvas ברזולוציית הדפסה (A4, 300dpi)
import { ketubaText, hebrewDate, HEADINGS } from "./text.js";

export const W = 2480, H = 3508;
const PRINT = '"Frank Ruhl Libre", "David Libre", serif';
const TITLE = '"Bellefair", "Frank Ruhl Libre", serif';
export const HANDS = {
  gveret: { name: "גברת לוין", css: '"Gveret Levin"', scale: 1.22 },
  playpen: { name: "כתב יד עגול", css: '"Playpen Sans Hebrew"', scale: 1.0 },
};
const INK = "#16234f";

export async function loadFonts() {
  const sample = "אבגדהוזחטיכלמנסעפצקרשת";
  await Promise.all([
    `500 40px ${PRINT}`, `700 40px ${PRINT}`, `40px ${TITLE}`, `40px ${HANDS.gveret.css}`, `40px ${HANDS.playpen.css}`,
  ].map(f => document.fonts.load(f, sample).catch(() => {})));
}

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

// ---------- רקע קלף ----------
function parchment(ctx, tone) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, tone[0]); g.addColorStop(0.7, tone[1]); g.addColorStop(1, tone[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = rng(7);
  for (let i = 0; i < 26000; i++) {
    ctx.fillStyle = r() < 0.5 ? `rgba(120,80,30,${r() * 0.06})` : `rgba(255,250,235,${r() * 0.08})`;
    const s = 1 + r() * 4; ctx.fillRect(r() * W, r() * H, s, s);
  }
  for (let i = 0; i < 40; i++) { // כתמי זמן עדינים
    const x = r() * W, y = r() * H, rad = 80 + r() * 260;
    const s = ctx.createRadialGradient(x, y, 0, x, y, rad);
    s.addColorStop(0, "rgba(150,100,40,0.05)"); s.addColorStop(1, "rgba(150,100,40,0)");
    ctx.fillStyle = s; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

// ---------- עיטורים ----------
function star8(ctx, x, y, R, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI / 8) * i - Math.PI / 2, r = i % 2 ? R * 0.55 : R;
    ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
}
function rosette(ctx, x, y, R, c1, c2, n = 8) {
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI / n) * i;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.beginPath(); ctx.ellipse(0, -R * 0.55, R * 0.22, R * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? c1 : c2; ctx.fill(); ctx.restore();
  }
  ctx.beginPath(); ctx.arc(x, y, R * 0.22, 0, Math.PI * 2); ctx.fillStyle = c2; ctx.fill();
}
function leaf(ctx, x, y, len, ang, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.35, len, 0); ctx.quadraticCurveTo(len * 0.5, len * 0.35, 0, 0);
  ctx.fillStyle = color; ctx.fill(); ctx.restore();
}
// גפן לאורך קו ישר
function vine(ctx, x1, y1, x2, y2, c) {
  const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1), step = 90, amp = 16;
  ctx.save(); ctx.translate(x1, y1); ctx.rotate(ang);
  ctx.beginPath();
  for (let t = 0; t <= len; t += 6) ctx.lineTo(t, Math.sin((t / step) * Math.PI) * amp);
  ctx.strokeStyle = c.stem; ctx.lineWidth = 4; ctx.stroke();
  for (let t = step / 2, k = 0; t < len - 20; t += step, k++) {
    const s = k % 2 ? 1 : -1;
    leaf(ctx, t, s * amp, 40, s * -0.9, c.leaf);
    if (k % 3 === 1) { ctx.beginPath(); ctx.arc(t + 18, -s * 26, 9, 0, Math.PI * 2); ctx.fillStyle = c.berry; ctx.fill(); }
  }
  ctx.restore();
}
function column(ctx, x, top, bottom, w, c) {
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, c.dark); g.addColorStop(0.45, c.light); g.addColorStop(1, c.dark);
  ctx.fillStyle = g; ctx.fillRect(x - w / 2, top + 70, w, bottom - top - 140);
  ctx.strokeStyle = c.gold; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) { const fx = x - w / 2 + (w / 4) * i; ctx.beginPath(); ctx.moveTo(fx, top + 80); ctx.lineTo(fx, bottom - 80); ctx.stroke(); }
  // כותרת ובסיס
  for (const [y, dir] of [[top, 1], [bottom, -1]]) {
    ctx.fillStyle = c.gold;
    ctx.fillRect(x - w * 0.85, y + (dir > 0 ? 0 : -30), w * 1.7, 30);
    ctx.fillRect(x - w * 0.7, y + (dir > 0 ? 30 : -70), w * 1.4, 40);
    ctx.beginPath(); ctx.arc(x - w * 0.55, y + dir * 50, 16, 0, Math.PI * 2); ctx.arc(x + w * 0.55, y + dir * 50, 16, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------- מסגרת אשכנזית: עמודים, גפן ושושנות ----------
function frameAshkenazi(ctx) {
  const c = { green: "#2f5d50", gold: "#b08a3e", wine: "#7a2e3a", light: "#e9d9a6", dark: "#9c7a35" };
  const m = 110;
  ctx.strokeStyle = c.gold; ctx.lineWidth = 14; ctx.strokeRect(m, m, W - 2 * m, H - 2 * m);
  ctx.strokeStyle = c.green; ctx.lineWidth = 5; ctx.strokeRect(m + 30, m + 30, W - 2 * m - 60, H - 2 * m - 60);
  ctx.strokeRect(m + 130, m + 130, W - 2 * m - 260, H - 2 * m - 260);
  const vc = { stem: c.green, leaf: "#4f7d5c", berry: c.wine };
  const a = m + 80, b = W - m - 80, t = m + 80, bt = H - m - 80;
  vine(ctx, a + 60, t, b - 60, t, vc); vine(ctx, a + 60, bt, b - 60, bt, vc);
  vine(ctx, a, t + 60, a, bt - 60, vc); vine(ctx, b, t + 60, b, bt - 60, vc);
  for (const [x, y] of [[a, t], [b, t], [a, bt], [b, bt]]) { rosette(ctx, x, y, 70, c.wine, c.gold); }
  // עמודים בצדדים
  column(ctx, m + 260, 900, H - 560, 70, c);
  column(ctx, W - m - 260, 900, H - 560, 70, c);
  // קשת עליונה בין העמודים
  ctx.beginPath(); ctx.lineWidth = 10; ctx.strokeStyle = c.gold;
  ctx.moveTo(m + 260, 900); ctx.quadraticCurveTo(W / 2, 360, W - m - 260, 900); ctx.stroke();
  ctx.beginPath(); ctx.lineWidth = 4; ctx.strokeStyle = c.green;
  ctx.moveTo(m + 300, 900); ctx.quadraticCurveTo(W / 2, 410, W - m - 300, 900); ctx.stroke();
  rosette(ctx, W / 2, 470, 60, c.gold, c.wine, 12);
  return { color: c.green, accent: c.wine, gold: c.gold, heading: { y: 905, size: 84 }, title: { y: 650 },
    text: { x1: m + 360, x2: W - m - 360, y1: 990, y2: H - 860 }, sig: { y: H - 560 } };
}

// ---------- מסגרת ספרדית: שער קשת ופס גאומטרי ----------
function archPath(ctx, x1, x2, yTop, ySpring, yBottom) {
  const cx = (x1 + x2) / 2;
  ctx.moveTo(x1, yBottom); ctx.lineTo(x1, ySpring);
  ctx.bezierCurveTo(x1, ySpring - (ySpring - yTop) * 0.7, cx - (cx - x1) * 0.35, yTop + 40, cx, yTop);
  ctx.bezierCurveTo(cx + (x2 - cx) * 0.35, yTop + 40, x2, ySpring - (ySpring - yTop) * 0.7, x2, ySpring);
  ctx.lineTo(x2, yBottom); ctx.closePath();
}
function frameSfaradi(ctx) {
  const c = { blue: "#1f4e79", terra: "#b5532c", gold: "#c9a24a", teal: "#2c7a78", cream: "#f6ead0" };
  const m = 100;
  // פס חיצוני עם כוכבים
  ctx.fillStyle = c.blue; ctx.fillRect(m, m, W - 2 * m, H - 2 * m);
  ctx.save(); ctx.beginPath(); ctx.rect(m + 120, m + 120, W - 2 * m - 240, H - 2 * m - 240); ctx.clip();
  ctx.clearRect(0, 0, W, H); ctx.restore();
  // ציור הקלף מחדש בפנים יעשה ע"י השכבה שמתחת – לכן מציירים פס בנפרד:
  const band = (x, y, w, h) => {
    const step = 120, horiz = w > h, n = Math.floor((horiz ? w : h) / step);
    const gap = ((horiz ? w : h) - n * step) / 2;
    for (let i = 0; i < n; i++) {
      const cx = horiz ? x + gap + step * (i + 0.5) : x + w / 2, cy = horiz ? y + h / 2 : y + gap + step * (i + 0.5);
      star8(ctx, cx, cy, 44, i % 2 ? c.gold : c.terra, c.cream);
      ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fillStyle = c.cream; ctx.fill();
    }
  };
  band(m, m, W - 2 * m, 120); band(m, H - m - 120, W - 2 * m, 120);
  band(m, m + 120, 120, H - 2 * m - 240); band(W - m - 120, m + 120, 120, H - 2 * m - 240);
  ctx.strokeStyle = c.gold; ctx.lineWidth = 8;
  ctx.strokeRect(m, m, W - 2 * m, H - 2 * m); ctx.strokeRect(m + 120, m + 120, W - 2 * m - 240, H - 2 * m - 240);
  // שער הקשת
  const x1 = m + 210, x2 = W - m - 210, yTop = m + 230, ySpring = 1050, yB = H - m - 210;
  ctx.save(); ctx.beginPath(); ctx.rect(m + 120, m + 120, W - 2 * m - 240, ySpring - m - 120); ctx.clip();
  ctx.beginPath(); ctx.rect(m + 120, m + 120, W - 2 * m - 240, ySpring - m - 120); archPath(ctx, x1, x2, yTop, ySpring, yB); ctx.clip("evenodd");
  // הממלאים שמעל הקשת: רשת כוכבים
  ctx.fillStyle = c.teal; ctx.fillRect(m + 120, m + 120, W - 2 * m - 240, ySpring - m - 120);
  for (let y = m + 180; y < ySpring + 80; y += 110) for (let x = m + 180 + ((y / 110) % 2) * 55; x < W - m - 120; x += 110) star8(ctx, x, y, 30, c.gold);
  ctx.restore();
  ctx.beginPath(); archPath(ctx, x1, x2, yTop, ySpring, yB);
  ctx.strokeStyle = c.gold; ctx.lineWidth = 16; ctx.stroke();
  ctx.beginPath(); archPath(ctx, x1 + 34, x2 - 34, yTop + 34, ySpring, yB - 34);
  ctx.strokeStyle = c.terra; ctx.lineWidth = 6; ctx.stroke();
  // עמודים דקים
  for (const x of [x1 + 70, x2 - 70]) {
    ctx.fillStyle = c.blue; ctx.fillRect(x - 14, ySpring - 20, 28, yB - ySpring - 40);
    star8(ctx, x, ySpring - 30, 34, c.gold, c.cream); star8(ctx, x, yB - 60, 34, c.gold, c.cream);
  }
  star8(ctx, W / 2, yTop + 120, 52, c.terra, c.gold);
  return { color: c.blue, accent: c.terra, gold: c.gold, heading: { y: yTop + 290, size: 88 }, title: null,
    text: { x1: x1 + 150, x2: x2 - 150, y1: yTop + 400, y2: H - 860 }, sig: { y: H - 560 } };
}

// ---------- פריסת טקסט מיושר לשני הצדדים ----------
function words(segments, vals) {
  const out = [];
  for (const s of segments) {
    if (typeof s === "string") { s.split(/\s+/).filter(Boolean).forEach(t => out.push({ t, fill: false })); continue; }
    const v = String(vals[s.f] || "").trim();
    if (!v) out.push({ t: "    ", fill: true, blank: true });
    else v.split(/\s+/).forEach(t => out.push({ t, fill: true }));
  }
  return out;
}
function wrap(ctx, ws, width, size, hand) {
  const fPrint = `500 ${size}px ${PRINT}`, fHand = `${size * hand.scale}px ${hand.css}`;
  ctx.font = fPrint; const space = ctx.measureText(" ").width * 1.15;
  const lines = []; let line = [], w = 0;
  for (const wd of ws) {
    ctx.font = wd.fill ? fHand : fPrint;
    wd.w = ctx.measureText(wd.t).width; wd.font = ctx.font;
    if (line.length && w + space + wd.w > width) { lines.push(line); line = []; w = 0; }
    w += (line.length ? space : 0) + wd.w; line.push(wd);
  }
  if (line.length) lines.push(line);
  return { lines, space };
}
function drawBody(ctx, segs, vals, box, hand, color) {
  const ws = words(segs, vals), width = box.x2 - box.x1, height = box.y2 - box.y1;
  let lo = 24, hi = 90, best = null;
  for (let i = 0; i < 18; i++) { // חיפוש הגודל הגדול ביותר שנכנס
    const size = (lo + hi) / 2, r = wrap(ctx, ws, width, size, hand);
    if (r.lines.length * size * 1.72 <= height) { lo = size; best = { ...r, size }; } else hi = size;
  }
  const { lines, space, size } = best, lh = size * 1.72;
  const top = box.y1 + (height - lines.length * lh) / 2 + size;
  ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
  lines.forEach((line, li) => {
    const total = line.reduce((s, w) => s + w.w, 0);
    const last = li === lines.length - 1;
    const gap = last || line.length < 2 ? space : (width - total) / (line.length - 1);
    let x = last ? box.x2 - (width - (total + space * (line.length - 1))) / 2 : box.x2;
    const y = top + li * lh;
    line.forEach((w, wi) => {
      ctx.font = w.font; ctx.fillStyle = w.fill ? INK : "#2b2117";
      if (!w.blank) ctx.fillText(w.t, x, y);
      if (w.fill) { // קו המילוי מתחת לכתב היד
        const next = line[wi + 1], ext = next && next.fill ? gap : 0;
        ctx.strokeStyle = "rgba(60,45,25,.35)"; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(x, y + size * 0.28); ctx.lineTo(x - w.w - ext, y + size * 0.28); ctx.stroke(); ctx.setLineDash([]);
      }
      x -= w.w + gap;
    });
  });
}
function signature(ctx, x, y, name, label, hand) {
  const w = 560;
  ctx.textAlign = "center"; ctx.direction = "rtl";
  if (name) { ctx.font = `${74 * hand.scale}px ${hand.css}`; ctx.fillStyle = INK; ctx.fillText(name, x, y - 22); }
  ctx.strokeStyle = "#4a3b28"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.stroke();
  ctx.font = `500 52px ${PRINT}`; ctx.fillStyle = "#2b2117"; ctx.fillText(label, x, y + 66);
}

// ---------- ציור מלא ----------
export function render(canvas, data) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  const type = data.type === "sfaradi" ? "sfaradi" : "ashkenazi";
  const hand = HANDS[data.hand] || HANDS.gveret;
  parchment(ctx, type === "sfaradi" ? ["#f7ecd3", "#efdcb5", "#d9bd88"] : ["#f8eed6", "#f0e0bd", "#dcc395"]);
  let L;
  if (type === "sfaradi") {
    // הפס הספרדי מצויר על שכבה נפרדת כדי שהקלף יישאר בפנים
    const off = document.createElement("canvas"); off.width = W; off.height = H;
    L = frameSfaradi(off.getContext("2d")); ctx.drawImage(off, 0, 0);
  } else L = frameAshkenazi(ctx);

  ctx.direction = "rtl"; ctx.textAlign = "center";
  if (L.title) { ctx.font = `700 150px ${PRINT}`; ctx.fillStyle = L.accent; ctx.fillText("כתובה", W / 2, L.title.y + 140); }
  ctx.font = `${L.heading.size}px ${TITLE}`; ctx.fillStyle = L.color; ctx.fillText(HEADINGS[type], W / 2, L.heading.y);
  const hd = hebrewDate(data.date, data.afterSunset) || {};
  const vals = { ...data, weekday: hd.weekday, day: hd.day, month: hd.month, year: hd.year };
  drawBody(ctx, ketubaText(type, data), vals, L.text, hand, L.color);

  const sy = L.sig.y, cx = W / 2;
  signature(ctx, cx + 620, sy - 60, data.witness1, "עד", hand);
  signature(ctx, cx - 620, sy - 60, data.witness2, "עד", hand);
  signature(ctx, cx, sy + 150, data.groom && data.groomSign ? data.groom : "", "החתן", hand);
  if (data.hall || data.address) {
    ctx.font = `46px ${TITLE}`; ctx.fillStyle = L.color; ctx.textAlign = "center";
    ctx.fillText([data.hall, data.address].filter(Boolean).join(" · ") + (hd.short ? " · " + hd.short : ""), W / 2, H - 290);
  }
}

import { render, loadFonts, W, H } from "./render.js";
import { hebrewDate } from "./text.js";

const $ = id => document.getElementById(id);
const form = $("form"), cv = $("cv");
const KEY = "ketuba-current", LIST = "ketuba-saved";
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ---------- טופס <-> נתונים ----------
function getData() {
  const d = { type: document.querySelector('input[name="type"]:checked').value };
  for (const el of form.elements) if (el.name) d[el.name] = el.type === "checkbox" ? el.checked : el.value.trim();
  return d;
}
function setData(d) {
  if (d.type) document.querySelector(`input[name="type"][value="${d.type}"]`).checked = true;
  for (const el of form.elements) {
    if (!el.name || !(el.name in d)) continue;
    if (el.type === "checkbox") el.checked = !!d[el.name]; else el.value = d[el.name] ?? "";
  }
}

let timer = 0;
function update() {
  const d = getData();
  document.body.classList.toggle("is-sf", d.type === "sfaradi");
  const hd = hebrewDate(d.date, d.afterSunset);
  $("hebDate").textContent = hd ? `בכתובה ייכתב: ${hd.weekday} ${hd.day} ${hd.month} (${hd.short})` : "";
  store.set(KEY, d);
  clearTimeout(timer);
  timer = setTimeout(() => render(cv, d), 120);
}
form.addEventListener("input", update);
document.querySelectorAll('input[name="type"]').forEach(r => r.addEventListener("change", update));

// ---------- חילוץ פרטים ממלל חופשי (בלי בינה מלאכותית) ----------
const STOP = new Set(["בן", "בת", "החתן", "והחתן", "חתן", "הכלה", "והכלה", "כלה", "אולם", "באולם", "האולם", "תאריך", "בתאריך", "עיר", "בעיר", "כתובת", "בכתובת", "רחוב", "ברחוב", "עדים", "העדים", "והעדים", "החתונה", "והחתונה", "חתונה", "תהיה", "יהיה", "שם", "אבי", "ואבי", "שעה", "בשעה", "יום", "ביום", "החופה", "חופה", "והעדים:", "מקום", "במקום"]);
const MONTHS_G = { ינואר: 1, פברואר: 2, מרץ: 3, מרס: 3, אפריל: 4, מאי: 5, יוני: 6, יולי: 7, אוגוסט: 8, ספטמבר: 9, אוקטובר: 10, נובמבר: 11, דצמבר: 12 };
const CITIES = ["ירושלים", "תל אביב", "חיפה", "באר שבע", "בני ברק", "פתח תקווה", "פתח תקוה", "ראשון לציון", "אשדוד", "אשקלון", "נתניה", "חולון", "בת ים", "רמת גן", "רחובות", "הרצליה", "כפר סבא", "רעננה", "מודיעין", "בית שמש", "אלעד", "ביתר עילית", "מודיעין עילית", "צפת", "טבריה", "עפולה", "נצרת עילית", "קריית גת", "קרית גת", "קריית שמונה", "דימונה", "אופקים", "נתיבות", "שדרות", "אילת", "חדרה", "יבנה", "גבעתיים", "הוד השרון", "רמלה", "לוד", "נס ציונה", "קריית אתא", "קרית אתא", "עכו", "נהריה", "כרמיאל", "מעלה אדומים", "אריאל", "גבעת שמואל", "יקנעם", "זכרון יעקב", "קיסריה", "ראש העין", "אור יהודה", "קריית מלאכי", "באר יעקב", "גדרה"];
const clean = w => w.replace(/^[\s"'״׳(\-–:]+|[\s"'״׳)\-–:,.;!?]+$/g, "");

function extract(text) {
  const out = {};
  const t = text.replace(/\r/g, " ").replace(/[‏‎]/g, "");
  const toks = t.split(/\s+/).filter(Boolean);
  const grab = (i, max = 3, allowDigits = false) => {
    const got = [];
    for (; i < toks.length && got.length < max; i++) {
      const raw = toks[i], w = clean(raw);
      if (!w || /^[:\-–]$/.test(raw)) continue;
      if (STOP.has(w) || (!allowDigits && /\d/.test(w))) break;
      got.push(w);
      if (/[,.;!?\n]$/.test(raw)) break;
    }
    return { v: got.join(" "), i };
  };
  const findKey = (re, notAfter = /^(אבי|ואבי|אב)$/) => toks.findIndex((x, i) => re.test(clean(x)) && !notAfter.test(clean(toks[i - 1] || "")));
  const person = (keyRe, rel) => {
    const k = findKey(keyRe);
    if (k < 0) return null;
    let i = k + 1;
    while (i < toks.length && /^(שם|הוא|היא|:|-)$/.test(clean(toks[i]) || toks[i])) i++;
    const n = grab(i);
    let father = "";
    if (clean(toks[n.i] || "") === rel) father = grab(n.i + 1).v;
    return { name: n.v, father };
  };
  const g = person(/^ו?ה?חתן$/, "בן"), b = person(/^ו?ה?כלה$/, "בת");
  if (g) { out.groom = g.name; if (g.father) out.groomFather = g.father; }
  if (b) { out.bride = b.name; if (b.father) out.brideFather = b.father; }
  // "אבי החתן: X"
  toks.forEach((x, i) => {
    if (!/^ו?אבי$/.test(clean(x))) return;
    const who = clean(toks[i + 1] || ""), v = grab(i + 2).v;
    if (/חתן/.test(who) && v) out.groomFather = v;
    if (/כלה/.test(who) && v) out.brideFather = v;
  });
  // בלי מילות מפתח: "X בן Y" ראשון = חתן, "X בת Y" ראשון = כלה
  const rel = (word, keyName, keyFather) => {
    if (out[keyName]) return;
    const i = toks.findIndex(x => clean(x) === word);
    if (i < 1) return;
    const before = []; for (let j = i - 1; j >= 0 && before.length < 2; j--) { const w = clean(toks[j]); if (!w || STOP.has(w) || /\d/.test(w)) break; before.unshift(w); if (/[,.;]$/.test(toks[j - 1] || "")) break; }
    if (before.length) { out[keyName] = before.join(" "); out[keyFather] ||= grab(i + 1).v; }
  };
  rel("בן", "groom", "groomFather"); rel("בת", "bride", "brideFather");

  // תאריך
  let m;
  const year4 = y => (y < 100 ? 2000 + y : y);
  const iso = (y, mo, d) => `${year4(+y)}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  if ((m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) out.date = iso(m[1], m[2], m[3]);
  else if ((m = t.match(/(\d{1,2})[./](\d{1,2})[./](\d{2,4})/))) out.date = iso(m[3], m[2], m[1]);
  else if ((m = t.match(new RegExp(`(\\d{1,2})\\s*(?:ב|ל)?-?\\s*(${Object.keys(MONTHS_G).join("|")})(?:\\s*,?\\s*(\\d{4}))?`)))) {
    const now = new Date(), mo = MONTHS_G[m[2]];
    let y = m[3] ? +m[3] : now.getFullYear();
    if (!m[3] && new Date(y, mo - 1, +m[1]) < now) y++;
    out.date = iso(y, mo, m[1]);
  }
  if (/אחרי השקיעה|בליל |לאחר השקיעה/.test(t)) out.afterSunset = true;
  if (/גרושה/.test(t)) out.status = "מתרכתא";
  if (/אלמנה/.test(t)) out.status = "ארמלתא";

  // אולם, כתובת, עיר
  let k = findKey(/^ב?ה?אולם$/);
  if (k >= 0) out.hall = grab(k + 1, 4).v;
  k = findKey(/^(ב?כתובת|ב?רחוב|ברח'|רח')$/);
  if (k >= 0) {
    const a = [];
    for (let i = k + 1; i < toks.length && a.length < 7; i++) {
      const w = clean(toks[i]); if (!w) continue; if (STOP.has(w) && a.length) break;
      a.push(w); if (/[.;\n]$/.test(toks[i])) break;
    }
    out.address = (/רחוב|רח/.test(clean(toks[k])) ? "רחוב " : "") + a.join(" ");
  }
  k = findKey(/^(ב?עיר)$/);
  if (k >= 0) out.city = grab(k + 1, 3).v;
  if (!out.city) { const c = CITIES.find(c => t.includes(c)); if (c) out.city = c; }
  if (out.city && out.hall) out.hall = out.hall.replace(new RegExp("\\s*ו?ב?" + out.city + "$"), "");
  if (out.city && out.address) out.address = out.address.replace(new RegExp(`[,\\s]*${out.city}$`), "");
  // עדים
  k = findKey(/^ו?ה?עדים$/);
  if (k >= 0) {
    const rest = toks.slice(k + 1).join(" ").split(/[.\n;]/)[0];
    const names = rest.split(/,|\s+ו(?=[א-ת])/).map(s => clean(s.trim())).filter(Boolean);
    if (names[0]) out.witness1 = names[0];
    if (names[1]) out.witness2 = names[1];
  }
  for (const key of Object.keys(out)) if (out[key] === "") delete out[key];
  return out;
}

const LABELS = { groom: "חתן", groomFather: "אבי החתן", bride: "כלה", brideFather: "אבי הכלה", date: "תאריך", city: "עיר", hall: "אולם", address: "כתובת", witness1: "עד", witness2: "עד שני" };
$("parse").onclick = () => {
  const found = extract($("free").value);
  setData(found); update();
  const names = Object.keys(found).filter(k => LABELS[k]).map(k => LABELS[k]);
  $("parseMsg").textContent = names.length ? `מילאתי: ${names.join(", ")}. בדקו ותקנו למטה.` : "לא זיהיתי פרטים. נסו לכתוב למשל: החתן משה בן יעקב, הכלה שרה בת אברהם";
};

// ---------- הקלטה (זיהוי דיבור של הדפדפן) ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
$("mic").onclick = () => {
  if (!SR) { $("parseMsg").textContent = "הדפדפן הזה לא תומך בהקלטה. נסו בכרום, או הקלידו את הפרטים."; return; }
  if (rec) { rec.stop(); return; }
  rec = new SR(); rec.lang = "he-IL"; rec.continuous = true; rec.interimResults = false;
  const base = $("free").value;
  let said = "";
  rec.onresult = e => {
    for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) said += e.results[i][0].transcript + " ";
    $("free").value = (base ? base + "\n" : "") + said.trim();
  };
  rec.onend = () => { rec = null; $("mic").classList.remove("rec"); $("mic").textContent = "🎙️ הקלטה"; if (said) $("parse").click(); };
  rec.onerror = e => { $("parseMsg").textContent = e.error === "not-allowed" ? "צריך לאשר גישה למיקרופון" : "ההקלטה נעצרה"; };
  rec.start();
  $("mic").classList.add("rec"); $("mic").textContent = "⏹️ סיום הקלטה";
  $("parseMsg").textContent = "מדברים... למשל: החתן משה בן יעקב, הכלה שרה בת אברהם, בעשרה בדצמבר באולם הדקל";
};

// ---------- מסמך ----------
async function docxText(file) {
  if (!window.JSZip) await new Promise((ok, bad) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"; s.onload = ok; s.onerror = bad; document.head.append(s); });
  const zip = await window.JSZip.loadAsync(file);
  const xml = await zip.file("word/document.xml").async("string");
  return xml.replace(/<\/w:p>/g, "\n").replace(/<w:tab\/>/g, " ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
}
$("file").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    $("free").value = /\.docx$/i.test(f.name) ? await docxText(f) : await f.text();
    $("parse").click();
  } catch { $("parseMsg").textContent = "לא הצלחתי לקרוא את המסמך. אפשר להעתיק ממנו את הטקסט ולהדביק כאן."; }
  e.target.value = "";
};

// ---------- הורדה ושיתוף ----------
const fileName = () => { const d = getData(); return `כתובה ${[d.groom, d.bride].filter(Boolean).join(" ו")}`.trim().replace(/[\\/:*?"<>|]/g, "") + ".png"; };
const blob = () => new Promise(ok => { render(cv, getData()); cv.toBlob(ok, "image/png"); });
async function download() {
  const b = await blob(), a = document.createElement("a");
  a.href = URL.createObjectURL(b); a.download = fileName(); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
$("download").onclick = download;
$("share").onclick = async () => {
  const f = new File([await blob()], fileName(), { type: "image/png" });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: "הכתובה שלנו" }); } catch {} }
  else { download(); }
};

// ---------- כתובות שמורות ----------
function renderSaved() {
  const list = store.get(LIST, []);
  $("savedPanel").hidden = !list.length;
  $("saved").innerHTML = "";
  list.forEach((d, i) => {
    const li = document.createElement("li");
    const s = document.createElement("span"); s.textContent = `${d.groom || "?"} ו${d.bride || "?"} · ${d.type === "sfaradi" ? "ספרדית" : "אשכנזית"}`;
    const o = document.createElement("button"); o.className = "ghost"; o.textContent = "פתיחה";
    o.onclick = () => { setData(d); update(); scrollTo({ top: 0, behavior: "smooth" }); };
    const x = document.createElement("button"); x.className = "ghost"; x.textContent = "🗑"; x.setAttribute("aria-label", "מחיקה");
    x.onclick = () => { if (confirm("למחוק את הכתובה מהרשימה?")) { list.splice(i, 1); store.set(LIST, list); renderSaved(); } };
    li.append(s, o, x); $("saved").append(li);
  });
}
$("saveAs").onclick = () => {
  const d = getData(), list = store.get(LIST, []);
  const i = list.findIndex(x => x.groom === d.groom && x.bride === d.bride);
  if (i >= 0) list[i] = d; else list.unshift(d);
  store.set(LIST, list); renderSaved();
  $("saveAs").textContent = "נשמר ✓"; setTimeout(() => $("saveAs").textContent = "💾 שמירה ברשימה", 1600);
};
$("new").onclick = () => {
  if (!confirm("לנקות את הטופס ולהתחיל כתובה חדשה?")) return;
  form.reset(); $("free").value = ""; $("parseMsg").textContent = ""; update();
};

// ---------- התחלה ----------
cv.width = W; cv.height = H;
setData(store.get(KEY, {}));
renderSaved();
document.body.classList.toggle("is-sf", getData().type === "sfaradi");
loadFonts().then(update);
window.__extract = extract; // לבדיקות

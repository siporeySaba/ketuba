// שמירת כתובות. כרגע בדפדפן בלבד (localStorage).
// כשנעבור ל-Firebase מחליפים רק את שלוש הפונקציות האלה – הן כבר אסינכרוניות.
const LIST = "ketuba-saved";

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(LIST)) || [];
    // רשומות ישנות שנשמרו בלי מזהה
    return list.map(r => r.id ? r : { id: newId(), updated: Date.now(), data: r });
  } catch { return []; }
}
function write(list) { try { localStorage.setItem(LIST, JSON.stringify(list)); } catch {} }

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export async function listKetubot() {
  return read().sort((a, b) => b.updated - a.updated);
}
export async function saveKetuba(id, data) {
  const list = read(), i = list.findIndex(r => r.id === id);
  const rec = { id, updated: Date.now(), data };
  if (i >= 0) list[i] = rec; else list.push(rec);
  write(list);
}
export async function removeKetuba(id) {
  write(read().filter(r => r.id !== id));
}

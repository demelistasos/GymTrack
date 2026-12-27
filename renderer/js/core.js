'use strict';
// ENYO · Βασικά: βοηθητικά, δεδομένα, αποθήκευση, υπολογισμοί
// (Τα αρχεία φορτώνονται με τη σειρά του index.html· μοιράζονται τις ίδιες μεταβλητές.)

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const round = (n, d = 0) => { const f = 10 ** d; return Math.round(n * f) / f; };
const fmt = (n, d = 0) => n == null ? '–' : round(n, d).toLocaleString('el-GR', { maximumFractionDigits: d });
const litres = n => `${fmt(n || 0, 2)} L`;
const WATER_STEP = 0.25; // λίτρα ανά πάτημα (ένα ποτήρι)
const pad = n => String(n).padStart(2, '0');

// ---------- ημερομηνίες (πάντα τοπική ώρα, μορφή YYYY-MM-DD) ----------
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); };
const today = () => dkey();
const DAYS = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
const DAYS_SHORT = ['Κυ', 'Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σα'];
const MONTHS_GEN = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];
const MONTHS_SHORT = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαΐ', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'];
const longDate = k => { const d = parseKey(k); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`; };
const shortDate = k => { const d = parseKey(k); return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`; };
const weekStart = k => { const d = parseKey(k); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return dkey(d); }; // Δευτέρα
const mmss = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;

// ---------- δεδομένα ----------
const VERSION = 1;
function freshData() {
  return {
    version: VERSION,
    profile: { name: '', sex: 'm', age: 25, height: null, activity: 1.55, goal: 'cut', manual: null },
    program: { rest: 90 },
    workouts: [workoutFromTemplate('full', [1, 3, 5])],   // οι προπονήσεις μου (τίτλος, μέρες, ασκήσεις)
    customExercises: [],   // δικές μου ασκήσεις, εκτός από τις 100 έτοιμες
    sessions: [],          // ολοκληρωμένες προπονήσεις
    active: null,          // προπόνηση σε εξέλιξη
    food: {},              // { 'YYYY-MM-DD': [ {id,name,kcal,p,meal,qty} ] }
    water: {},             // { 'YYYY-MM-DD': λίτρα }
    myFoods: [],           // δικά μου τρόφιμα
    body: [],              // ζυγίσεις { date, weight, waist }
    shop: DEFAULT_SHOP.map(([name, cat]) => ({ id: uid(), name, cat, done: false })),
    exStep: {},           // βήμα κιλών ανά άσκηση (αν λείπει: 2,5 kg)
    exRest: {},           // ξεκούραση ανά άσκηση σε δευτερόλεπτα (αν λείπει: του προγράμματος)
    settings: { theme: 'auto', themeV: 2, waterGoal: 2, waterUnit: 'L' }
  };
}
// συμπληρώνει ό,τι λείπει (π.χ. από παλιότερη έκδοση ή χαλασμένο αρχείο)
function normalize(d) {
  const f = freshData();
  if (!d || typeof d !== 'object') return f;
  const out = { ...f, ...d };
  out.profile = { ...f.profile, ...(d.profile || {}) };
  out.program = { rest: (d.program && +d.program.rest) || 90 };
  if (!Array.isArray(out.customExercises)) out.customExercises = [];
  // Παλιά έκδοση: ένα μόνο πρόγραμμα. Γίνεται η προπόνηση «Όλο το σώμα», και ό,τι άσκηση
  // είχε προστεθεί με το χέρι μπαίνει στις «δικές μου».
  if (!Array.isArray(d.workouts)) {
    const old = d.program && Array.isArray(d.program.exercises) && d.program.exercises.length ? d.program.exercises : null;
    if (old) {
      const items = [];
      for (const e of old) {
        if (!e || !e.id) continue;
        if (!EXERCISES.some(x => x.id === e.id) && !out.customExercises.some(x => x.id === e.id))
          out.customExercises.push({ id: e.id, group: 'Άλλο', name: String(e.name || 'Άσκηση'), kind: e.kind || 'weight', sets: +e.sets || 3, reps: +e.reps || 10, tip: e.tip || '' });
        items.push({ id: e.id, sets: +e.sets || 3, reps: +e.reps || 10 });
      }
      out.workouts = [{ id: 'w' + uid(), name: 'Όλο το σώμα', days: Array.isArray(d.program.days) ? d.program.days : [1, 3, 5], items }];
    } else out.workouts = f.workouts;
  }
  out.workouts = out.workouts.filter(w => w && typeof w === 'object').map(w => ({
    id: w.id || 'w' + uid(), name: String(w.name || 'Προπόνηση'),
    days: Array.isArray(w.days) ? w.days.filter(x => x >= 0 && x <= 6) : [],
    items: Array.isArray(w.items) ? w.items.filter(i => i && i.id).map(i => ({ id: i.id, sets: Math.max(1, +i.sets || 3), reps: Math.max(1, +i.reps || 10), ...(typeof i.ss === 'string' && i.ss ? { ss: i.ss } : {}) })) : []
  }));
  out.settings = { ...f.settings, ...(d.settings || {}) };
  // 23/12: το θέμα γίνεται «Αυτόματο» (ακολουθεί το iPhone) μία φορά, μετά διαλέγεις ελεύθερα
  if (!d.settings || d.settings.themeV !== 2) { out.settings.theme = 'auto'; out.settings.themeV = 2; }
  if (!['auto', 'dark', 'light'].includes(out.settings.theme)) out.settings.theme = 'auto';
  out.exStep = {};
  if (d.exStep && typeof d.exStep === 'object') for (const [k, v] of Object.entries(d.exStep)) if ([1, 2, 2.5, 5].includes(+v)) out.exStep[k] = +v;
  out.exRest = {};
  if (d.exRest && typeof d.exRest === 'object') for (const [k, v] of Object.entries(d.exRest)) if (+v >= 15 && +v <= 600) out.exRest[k] = Math.round(+v);
  for (const k of ['sessions', 'myFoods', 'body', 'shop']) if (!Array.isArray(out[k])) out[k] = f[k];
  for (const k of ['food', 'water']) if (!out[k] || typeof out[k] !== 'object' || Array.isArray(out[k])) out[k] = {};
  // παλιά δεδομένα: το νερό ήταν σε ποτήρια → λίτρα (1 ποτήρι = 0,25 L)
  if (!(d.settings && d.settings.waterUnit === 'L')) {
    for (const k of Object.keys(out.water)) out.water[k] = round((+out.water[k] || 0) * WATER_STEP, 2);
    out.settings.waterGoal = round((+(d.settings && d.settings.waterGoal) || 8) * WATER_STEP, 2);
    out.settings.waterUnit = 'L';
  }
  out.version = VERSION;
  return out;
}

let DB = null;
const isApp = () => !!window.gymtrack;
const LS_KEY = 'gymtrack-data';
async function loadData() {
  if (isApp()) {
    const r = await window.gymtrack.load();
    if (r && r.error) toast(r.error, 'bad');
    return normalize(r && r.data);
  }
  try { return normalize(JSON.parse(localStorage.getItem(LS_KEY))); } catch { return freshData(); }
}
let saveTimer = null, saving = Promise.resolve();
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(persist, 300); }
function persist() {
  clearTimeout(saveTimer); saveTimer = null;
  const text = JSON.stringify(DB, null, 1);
  // στο κινητό η αποθήκευση γίνεται αμέσως (το iPhone μπορεί να «παγώσει» τη σελίδα μόλις φύγεις)
  if (!isApp()) {
    try { localStorage.setItem(LS_KEY, text); } catch { toast('Δεν χωράει άλλο στη μνήμη του browser. Κάνε αντίγραφο από τις Ρυθμίσεις.', 'bad'); }
    return Promise.resolve();
  }
  saving = saving.then(async () => {
    if (isApp()) { const r = await window.gymtrack.save(text); if (!r || !r.ok) toast('Δεν αποθηκεύτηκε. Δοκιμάζω ξανά…', 'bad'); }
    else { try { localStorage.setItem(LS_KEY, text); } catch { /* ο browser δεν επιτρέπει αποθήκευση */ } }
  }).catch(e => toast('Δεν αποθηκεύτηκε: ' + e.message, 'bad'));
  return saving;
}
window.addEventListener('beforeunload', () => { if (saveTimer) persist(); });
window.addEventListener('pagehide', () => { if (saveTimer) persist(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && saveTimer) persist(); });

// ---------- υπολογισμοί διατροφής ----------
function latestBody() { return [...DB.body].sort((a, b) => a.date.localeCompare(b.date)).filter(b => b.weight).pop() || null; }
function currentWeight() { const b = latestBody(); return b ? b.weight : null; }
// Mifflin–St Jeor
function bmr({ sex, weight, height, age }) {
  if (!weight || !height || !age) return null;
  return 10 * weight + 6.25 * height - 5 * age + (sex === 'f' ? -161 : 5);
}
function targets(profile = DB.profile, weight = currentWeight()) {
  const b = bmr({ ...profile, weight });
  const goal = GOALS.find(g => g.v === profile.goal) || GOALS[0];
  const auto = b ? {
    bmr: Math.round(b),
    tdee: Math.round(b * (profile.activity || 1.55)),
    kcal: Math.round((b * (profile.activity || 1.55) + goal.delta) / 10) * 10,
    p: Math.round(weight * (goal.v === 'bulk' ? 1.8 : 2.0) / 5) * 5
  } : null;
  const m = profile.manual || {};
  return {
    ready: !!auto || !!(m.kcal && m.p),
    auto,
    kcal: m.kcal || (auto && auto.kcal) || null,
    p: m.p || (auto && auto.p) || null,
    manual: !!(m.kcal || m.p)
  };
}
function dayFood(k) { return DB.food[k] || []; }
function dayTotals(k) {
  return dayFood(k).reduce((t, f) => ({ kcal: t.kcal + f.kcal * (f.qty || 1), p: t.p + f.p * (f.qty || 1) }), { kcal: 0, p: 0 });
}

// ---------- υπολογισμοί προπόνησης ----------
// ---------- ασκήσεις και προπονήσεις ----------
const allExercises = () => [...EXERCISES, ...((DB && DB.customExercises) || [])];
const exById = id => allExercises().find(e => e.id === id) || null;
// μια άσκηση μέσα σε προπόνηση: ο ορισμός της + τα σετ/επαναλήψεις αυτής της προπόνησης
function itemDef(it) {
  const e = exById(it.id) || { id: it.id, name: it.id, kind: 'weight', group: 'Άλλο' };
  return { ...e, sets: it.sets || e.sets, reps: it.reps || e.reps };
}
function workoutFromTemplate(tid, days = []) {
  const t = TEMPLATES.find(x => x.id === tid);
  return { id: 'w' + uid(), name: t ? t.name : 'Νέα προπόνηση', days, items: t ? t.items.map(id => { const e = EXERCISES.find(x => x.id === id); return { id, sets: e.sets, reps: e.reps }; }) : [] };
}
const workoutById = id => DB.workouts.find(w => w.id === id) || null;
// προπονήσεις προγραμματισμένες για μια μέρα
const workoutsFor = (k = today()) => DB.workouts.filter(w => w.days.includes(parseKey(k).getDay()));
// πόσες προπονήσεις την εβδομάδα (οι διαφορετικές μέρες του προγράμματος)
const weekGoal = () => Math.max(1, new Set(DB.workouts.flatMap(w => w.days)).size);
// έχει βάλει μέρες σε κάποια προπόνηση; (αλλιώς δεν ξέρουμε ποιες μέρες είναι προπόνηση και ποιες ξεκούραση)
const hasSchedule = () => DB.workouts.some(w => w.days && w.days.length);
const doneSets = ex => (ex.sets || []).filter(s => s.done);
function sessionVolume(s) {
  let v = 0;
  for (const ex of s.ex) if (ex.kind === 'weight') for (const st of doneSets(ex)) v += (num(st.kg) || 0) * (num(st.reps) || 0);
  return Math.round(v);
}
// η προηγούμενη φορά που έγινε η άσκηση
function lastFor(exId, beforeDate) {
  const list = DB.sessions.filter(s => !beforeDate || s.date <= beforeDate).sort((a, b) => (b.end || 0) - (a.end || 0));
  for (const s of list) { const e = s.ex.find(x => x.id === exId); if (e && doneSets(e).length) return { date: s.date, sets: doneSets(e) }; }
  return null;
}
function bestKg(exId) {
  let best = null;
  for (const s of DB.sessions) for (const e of s.ex) if (e.id === exId) for (const st of doneSets(e)) { const k = num(st.kg); if (k != null && (best == null || k > best)) best = k; }
  return best;
}
// Πρόταση βάρους: κοιτάμε την άσκηση ΣΑΝ ΣΥΝΟΛΟ.
// - Αν την προηγούμενη φορά βγήκαν ΟΛΑ τα σετ με τις επαναλήψεις του στόχου (π.χ. 3 × 8),
//   όλα τα σετ ανεβαίνουν ένα βήμα (2,5 kg, ή όσο έχεις βάλει για την άσκηση), το καθένα από τα δικά του κιλά.
// - Αν έστω κι ένα σετ δεν βγήκε (κούραση: 8, 6, 5), ΔΕΝ ανεβαίνει τίποτα: ίδια κιλά.
// - Αν 3 φορές στη σειρά με τα ίδια κιλά δεν βγήκαν όλα τα σετ, προτείνει να κατέβεις ένα βήμα,
//   για να ξαναπάρεις φόρα.
// Δείχνουμε και το σύνολο (επαναλήψεις, κιλά × επαναλήψεις) σε σχέση με την προηγούμενη φορά.
const KG_STEP = 2.5, STEPS = [1, 2, 2.5, 5], STUCK = 3;
const kgStepFor = id => (DB.exStep && DB.exStep[id]) || KG_STEP;
function lastN(exId, n) {
  const out = [];
  for (const s of [...DB.sessions].sort((a, b) => (b.end || 0) - (a.end || 0))) {
    const e = s.ex.find(x => x.id === exId);
    if (e && doneSets(e).length) { out.push({ date: s.date, sets: doneSets(e) }); if (out.length === n) break; }
  }
  return out;
}
const lastTwo = exId => lastN(exId, 2);
function exTotals(sets) {
  return { reps: sets.reduce((n, s) => n + (num(s.reps) || 0), 0), vol: sets.reduce((n, s) => n + (num(s.kg) || 0) * (num(s.reps) || 0), 0) };
}
function suggestion(ex) {
  if (ex.kind !== 'weight') return null;
  const hist = lastN(ex.id, STUCK), [last, prev] = hist;
  if (!last) return null;
  const sets = last.sets.filter(s => num(s.kg) > 0);
  if (!sets.length) return null;
  const step = kgStepFor(ex.id);
  const okAll = h => h.sets.length >= ex.sets && h.sets.every(s => (num(s.reps) || 0) >= ex.reps);
  const topKg = h => Math.max(0, ...h.sets.map(s => num(s.kg) || 0));
  const all = okAll(last);
  // πόσες φορές στη σειρά (από την πιο πρόσφατη) δεν βγήκαν όλα τα σετ, με τα ίδια κιλά
  let stuck = 0;
  for (const h of hist) { if (okAll(h) || topKg(h) !== topKg(last)) break; stuck++; }
  const down = !all && stuck >= STUCK && sets.every(s => num(s.kg) - step > 0);
  const kgs = sets.map(s => round(num(s.kg) + (all ? step : down ? -step : 0), 1));
  const list = kgs.map(k => fmt(k, 1)).join(' / ');
  const t = exTotals(last.sets), p = prev ? exTotals(prev.sets) : null;
  const dv = p ? Math.round(t.vol - p.vol) : null;
  const total = `Σύνολο την προηγούμενη: ${t.reps} επαναλήψεις, ${fmt(Math.round(t.vol))} kg${dv ? ` (${dv > 0 ? '+' : '−'}${fmt(Math.abs(dv))} kg από την πριν)` : ''}.`;
  const text = all
    ? `Έβγαλες όλα τα σετ (${ex.sets} × ${ex.reps}). +${fmt(step, 1)} kg σε όλα: ${list} kg.`
    : down ? `${STUCK} φορές στη σειρά δεν βγήκαν όλα τα σετ. Κατέβα ${fmt(step, 1)} kg για να ξαναπάρεις φόρα: ${list} kg.`
    : `Δεν βγήκαν όλα τα σετ (${last.sets.map(s => num(s.reps) || 0).join(', ')} από ${ex.reps}). Μείνε στα ίδια κιλά: ${list} kg.`;
  return { up: all, down, all, kgs, kg: kgs[0], step, text, total };
}
// ---------- ξεκούραση, ζέσταμα, 1RM ----------
const RESTS = [60, 90, 120, 180, 240];
const restFor = id => (DB.exRest && DB.exRest[id]) || (DB.program && DB.program.rest) || 90;
// ζέσταμα πριν από βαριά άσκηση: 1 σετ στο ~50% και 1 στο ~70% των κιλών του πρώτου σετ, στρογγυλεμένα στο βήμα
function warmupFor(id, kg) {
  kg = num(kg) || 0; if (kg < 20) return [];
  const step = kgStepFor(id), r = v => Math.max(step, Math.round(v / step) * step);
  const out = [{ kg: r(kg * 0.5), reps: 10 }, { kg: r(kg * 0.7), reps: 5 }];
  return out.filter((w, i) => w.kg < kg && (i === 0 || w.kg > out[0].kg));
}
// εκτίμηση μέγιστης δύναμης (1 επανάληψη), τύπος Epley: κιλά × (1 + επαναλήψεις / 30). Μόνο για 1–12 επαναλήψεις.
function e1rm(kg, reps) {
  kg = num(kg) || 0; reps = num(reps) || 0;
  if (!kg || reps < 1 || reps > 12) return 0;
  return reps === 1 ? kg : round(kg * (1 + reps / 30), 1);
}
// ---------- εξαγωγή για Excel (CSV με «;», όπως το θέλει το ελληνικό Excel) ----------
function sessionsCSV() {
  const q = v => { const t = String(v ?? ''); return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const n = v => v == null || v === '' ? '' : String(v).replace('.', ',');
  const rows = [['Ημερομηνία', 'Προπόνηση', 'Άσκηση', 'Σετ', 'Κιλά', 'Επαναλήψεις', 'Κιλά × επαναλήψεις', 'Εκτίμηση 1RM', 'Διάρκεια (λεπτά)']];
  for (const s of [...DB.sessions].sort((a, b) => a.date.localeCompare(b.date) || (a.start || 0) - (b.start || 0))) {
    const mins = Math.max(1, Math.round(((s.end || 0) - (s.start || 0)) / 60000));
    for (const e of s.ex) doneSets(e).forEach((st, i) => {
      const kg = num(st.kg), reps = num(st.reps);
      rows.push([s.date.split('-').reverse().join('/'), s.name || '', e.name || (exById(e.id) || {}).name || e.id, i + 1, n(kg), n(reps), kg && reps ? n(round(kg * reps, 1)) : '', n(e1rm(kg, reps) || ''), mins]);
    });
  }
  return rows.map(r => r.map(q).join(';')).join('\r\n');
}
// ---------- σύνοψη εβδομάδας ----------
// προπονήσεις, συνολικά κιλά (κιλά × επαναλήψεις), ασκήσεις που ανέβηκαν και ρεκόρ, σε σχέση με την προηγούμενη εβδομάδα
function weekSummary(ws) {
  const we = addDays(ws, 6), inW = s => s.date >= ws && s.date <= we;
  const vol = list => Math.round(list.reduce((n, s) => n + s.ex.reduce((m, e) => m + exTotals(doneSets(e)).vol, 0), 0));
  const cur = DB.sessions.filter(inW), prevWs = addDays(ws, -7);
  const prevList = DB.sessions.filter(s => s.date >= prevWs && s.date < ws);
  const ups = [], prs = [];
  const ids = new Set(cur.flatMap(s => s.ex.filter(e => doneSets(e).length).map(e => e.id)));
  for (const id of ids) {
    const def = exById(id); if (!def || def.kind !== 'weight') continue;
    const top = list => Math.max(0, ...list.flatMap(s => s.ex.filter(e => e.id === id).flatMap(e => doneSets(e).map(st => num(st.kg) || 0))));
    const now = top(cur), before = top(DB.sessions.filter(s => s.date < ws)), lastTime = top([...DB.sessions].filter(s => s.date < ws).sort((a, b) => b.date.localeCompare(a.date)).filter(s => s.ex.some(e => e.id === id)).slice(0, 1));
    const name = def.name.split(' (')[0];
    if (before && now > before) prs.push(`${name} ${fmt(now, 1)} kg`);
    else if (lastTime && now > lastTime) ups.push(`${name} ${fmt(now, 1)} kg`);
  }
  return { ws, we, n: cur.length, vol: vol(cur), prevN: prevList.length, prevVol: vol(prevList), ups, prs };
}
function weekSessions(k = today()) { const s = weekStart(k), e = addDays(s, 6); return DB.sessions.filter(x => x.date >= s && x.date <= e); }
function streakWeeks() {
  // συνεχόμενες εβδομάδες (μέχρι την προηγούμενη) με τουλάχιστον όσες προπονήσεις έχει το πρόγραμμα
  const goal = weekGoal();
  let n = 0, k = addDays(weekStart(today()), -7);
  while (weekSessions(k).length >= goal) { n++; k = addDays(k, -7); }
  if (weekSessions().length >= goal) n++;
  return n;
}
const isTrainingDay = (k = today()) => workoutsFor(k).length > 0;

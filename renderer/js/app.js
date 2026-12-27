'use strict';
// ENYO · Πλοήγηση, κουμπιά, εκκίνηση

const PAGES = [
  ['today', 'Σήμερα', pageToday],
  ['workout', 'Προπόνηση', pageWorkout],
  ['food', 'Διατροφή', pageFood],
  ['progress', 'Πρόοδος', pageProgress],
  ['shop', 'Λίστα', pageShop],
  ['settings', 'Ρυθμίσεις', pageSettings]
];
let route = 'today';

function go(p) { route = p; render(); const m = $('.main'); if (m) m.scrollTop = 0; }
// θέμα: «Αυτόματο» ακολουθεί τη ρύθμιση του κινητού (σκούρο/φωτεινό) και αλλάζει μόνο του
const lightMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
if (lightMQ) (lightMQ.addEventListener ? lightMQ.addEventListener('change', () => applyTheme()) : lightMQ.addListener(() => applyTheme()));
function applyTheme() {
  const t = DB.settings.theme, light = t === 'light' || (t === 'auto' && !!(lightMQ && lightMQ.matches));
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = light ? '#F3F4F0' : '#0C0E11';
  // λογότυπο: σκούρο στη σκούρα εμφάνιση, λάιμ στη φωτεινή
  const logo = light ? 'logo-light.svg' : 'logo.svg';
  const img = $('#brand-logo'), fav = $('#favicon');
  if (img) img.setAttribute('src', logo);
  if (fav) fav.setAttribute('href', logo);
}
function renderNav() {
  $('#nav').innerHTML = PAGES.map(([k, l]) => `<button class="${route === k ? 'on' : ''} ${k === 'settings' ? 'nav-settings' : ''}" data-page="${k}" data-action="go" aria-label="${l}">
    ${icon(k)}<span>${l}</span>${k === 'workout' && DB.active ? '<i class="nav-dot"></i>' : ''}</button>`).join('');
}
// Κινητό: μετράμε πού είναι το κάτω μενού, για να μπαίνουν από πάνω του το χρονόμετρο ξεκούρασης και τα μηνύματα.
function measureNav() {
  const s = $('.side'); if (!s) return;
  const mobile = innerWidth <= 640;
  const navTop = s.getBoundingClientRect().top;
  document.documentElement.style.setProperty('--nav-h', mobile ? Math.max(0, innerHeight - navTop) + 'px' : '0px');
}
window.addEventListener('resize', measureNav);
// η ίδια η σελίδα δεν κυλάει ποτέ (κυλάει μόνο το περιεχόμενο), αλλιώς στο iPhone «ανεβαίνει» το μενού
window.addEventListener('scroll', () => { if (((typeof isStandalone === 'function' && isStandalone()) || document.documentElement.classList.contains('kb-open')) && (scrollY || scrollX)) scrollTo(0, 0); }, { passive: true });
window.addEventListener('orientationchange', () => setTimeout(measureNav, 300));

// ---------- πληκτρολόγιο στο iPhone ----------
// Όταν ανοίγει το πληκτρολόγιο, η εφαρμογή μικραίνει στο κομμάτι της οθόνης που φαίνεται
// (πάνω από το πληκτρολόγιο), κρύβεται το κάτω μενού, και το πεδίο που γράφεις ανεβαίνει ώστε να φαίνεται.
const TYPING = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="date"]):not([type="file"]), textarea';
function typingEl() { const a = document.activeElement; return a && a.matches && a.matches(TYPING) ? a : null; }
function kbUpdate() {
  const vv = window.visualViewport, root = document.documentElement; if (!vv) return;
  const kb = Math.max(0, Math.round(innerHeight - vv.height));
  const open = kb > 120 && !!typingEl();
  root.style.setProperty('--vvh', Math.round(vv.height) + 'px');
  root.classList.toggle('kb-open', open);
  if (open) { if (scrollY || scrollX) scrollTo(0, 0); revealFocused(); }
}
// κυλάει μόνο όσο χρειάζεται, ώστε να φαίνεται το πεδίο και λίγο από κάτω του
function revealFocused() {
  const el = typingEl(); if (!el) return;
  const vv = window.visualViewport, box = el.closest('.sheet-body') || el.closest('.main'); if (!box) return;
  const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
  const top = Math.max(b.top, 0) + 12, bottom = Math.min(b.bottom, vv ? vv.height : innerHeight) - 24;
  // χωρίς «ομαλή» κύλιση, ώστε διαδοχικές μετρήσεις να μην πέφτουν πάνω σε μισή κίνηση
  if (r.bottom > bottom) box.scrollTo({ top: box.scrollTop + r.bottom - bottom, behavior: 'instant' });
  else if (r.top < top) box.scrollTo({ top: box.scrollTop - (top - r.top), behavior: 'instant' });
}
if (window.visualViewport) {
  visualViewport.addEventListener('resize', kbUpdate);
  visualViewport.addEventListener('scroll', () => { if (document.documentElement.classList.contains('kb-open')) kbUpdate(); });
}
document.addEventListener('focusin', () => { if (typingEl()) { setTimeout(kbUpdate, 60); setTimeout(kbUpdate, 350); } });
document.addEventListener('focusout', () => setTimeout(kbUpdate, 120));
function render() {
  if (!DB) return;
  keepAwake();
  applyTheme(); renderNav();
  const pg = PAGES.find(p => p[0] === route) || PAGES[0];
  // κρατάμε τη θέση του scroll όταν ξανασχεδιάζεται η ίδια σελίδα
  const main = $('.main'), st = main.dataset.route === route ? main.scrollTop : 0;
  $('#page').innerHTML = pg[2]();
  main.dataset.route = route; main.scrollTop = st;
  measureNav();
}

// μετά από ξανασχεδίασμα, το πεδίο αναζήτησης μένει ενεργό με τον κέρσορα στο τέλος
function keepFocus(field) { const i = $(`[data-field="${field}"]`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }

// ---------- κουμπιά ----------
const actions = {
  go: el => go(el.dataset.page),
  'modal-close': () => closeModal(),
  'confirm-ok': () => { const f = pendingConfirm; pendingConfirm = null; closeModal(); if (f) f(); },
  // σήμερα / σώμα / νερό
  'profile-setup': () => openProfile(),
  'body-add': () => openBodyForm(),
  'body-del': el => confirmBox('Διαγραφή μέτρησης', `Να σβηστεί η μέτρηση της ${esc(shortDate(el.dataset.date))};`, 'Διαγραφή', () => { DB.body = DB.body.filter(b => b.date !== el.dataset.date); save(); render(); }),
  'water-step': el => { const k = el.dataset.date || today(); DB.water[k] = Math.max(0, round((DB.water[k] || 0) + +el.dataset.n, 2)); save(); render(); },
  // προπόνηση
  'workout-tab': el => { workoutTab = el.dataset.k; render(); },
  'workout-start': el => startWorkout(el.dataset.id),
  'workout-finish': () => finishWorkout(),
  'workout-cancel': () => confirmBox('Ακύρωση προπόνησης', 'Θα χαθούν τα σετ που έγραψες σε αυτή την προπόνηση.', 'Ακύρωση προπόνησης', () => { DB.active = null; stopRest(); save(); render(); }),
  'set-done': el => setDone(+el.dataset.ei, +el.dataset.si),
  'target-edit': el => openTarget(+el.dataset.ei),
  'step-set': el => saveStep(+el.dataset.v),
  'rest-set': el => saveRest(+el.dataset.v),
  'ss-toggle': el => toggleSuperset(+el.dataset.ei),
  'prog-mode': el => { progMode = el.dataset.v; render(); },
  'csv-export': () => exportCSV(),
  'cal-prev': () => { calMonth = shiftMonth(calMonth, -1); render(); },
  'cal-next': () => { calMonth = shiftMonth(calMonth, 1); render(); },
  'target-set': el => saveTarget(el.dataset.v),
  'target-save': () => { const i = $('[data-field="target-reps"]'); saveTarget(i ? i.value : ''); },
  'set-add': el => { const e = DB.active.ex[+el.dataset.ei], l = e.sets[e.sets.length - 1]; e.sets.push({ kg: l ? l.kg : '', reps: l ? l.reps : e.target.reps, done: false }); save(); render(); },
  'set-remove': el => { const e = DB.active.ex[+el.dataset.ei]; if (e.sets.length > 1) e.sets.pop(); save(); render(); },
  'rest-skip': () => { stopRest(); tick(); },
  'rest-add': () => { if (restEnd) { restEnd += 15000; restTotal += 15; restNotify(restEnd); tick(); } },
  'tip-toggle': el => { const id = el.dataset.id; openTips.has(id) ? openTips.delete(id) : openTips.add(id); render(); },
  // φτιάξιμο / αλλαγή προπόνησης
  'workout-new': () => openWorkoutEditor(null),
  'workout-choose': () => chooseWorkout(),
  'workout-edit': el => openWorkoutEditor(el.dataset.id),
  'w-tpl': el => { const t = el.dataset.t; const base = t ? workoutFromTemplate(t) : { name: '', items: [] }; wEdit = { ...wEdit, name: base.name, items: base.items, choosing: false }; renderEditor(); const i = $('[data-field="w-name"]'); if (i && !t) i.focus(); },
  'w-day': el => { const d = +el.dataset.d; wEdit.days = wEdit.days.includes(d) ? wEdit.days.filter(x => x !== d) : [...wEdit.days, d]; renderEditor(); },
  'w-num': el => { const it = wEdit.items[+el.dataset.i], f = el.dataset.f, k = exById(it.id) || {}; const step = f === 'reps' && (k.kind === 'time') ? 5 : 1; it[f] = Math.min(f === 'sets' ? 10 : 300, Math.max(1, it[f] + step * +el.dataset.n)); renderEditor(); },
  'w-up': el => { const i = +el.dataset.i, a = wEdit.items; if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; renderEditor(); } },
  'w-remove': el => { wEdit.items.splice(+el.dataset.i, 1); renderEditor(); },
  'w-add-ex': () => { exPick = { mode: 'editor', group: '', q: '' }; renderEditor(); },
  'w-pick-done': () => { exPick = null; renderEditor(); },
  'w-save': () => saveWorkout(),
  'w-delete': () => { const w = wEdit; closeModal(); confirmBox('Διαγραφή προπόνησης', `Να σβηστεί η προπόνηση «${esc(w.name)}»; Οι προπονήσεις που έχεις ήδη κάνει μένουν στο ιστορικό.`, 'Διαγραφή', () => { DB.workouts = DB.workouts.filter(x => x.id !== w.id); save(); render(); }); },
  'ex-group': el => { exPick.group = el.dataset.g; renderPickerOnly(); },
  'pick-ex': el => pickExercise(el.dataset.id),
  'lib-group': el => { libGroup = el.dataset.g; render(); },
  'session-add-ex': () => { exPick = { mode: 'session', group: '', q: '' }; renderPickerOnly(); },
  'session-remove-ex': el => { DB.active.ex.splice(+el.dataset.ei, 1); save(); render(); },
  'ex-edit': el => editExercise(el.dataset.id),
  'ex-delete': el => { const id = el.dataset.id; closeModal(); confirmBox('Διαγραφή άσκησης', 'Η άσκηση σβήνεται και φεύγει από όποια προπόνηση την έχει. Οι προπονήσεις που έχεις ήδη κάνει μένουν στο ιστορικό.', 'Διαγραφή', () => { DB.customExercises = DB.customExercises.filter(e => e.id !== id); DB.workouts.forEach(w => { w.items = w.items.filter(i => i.id !== id); }); save(); render(); }); },
  'session-open': el => sessionDetail(el.dataset.id),
  'day-open': el => openDay(el.dataset.date),
  'days-quick': () => openDaysQuick(),
  'qd-toggle': el => toggleQuickDay(el.dataset.w, +el.dataset.d),
  'past-new': el => { closeModal(); openPastChooser(el.dataset.date); },
  'past-pick': el => newPastSession(el.dataset.id),
  'session-edit': el => { const id = el.dataset.id; closeModal(); editSession(id); },
  's-set-add': el => sEditSetAdd(+el.dataset.ei),
  's-set-remove': el => { sEdit.ex[+el.dataset.ei].sets.splice(+el.dataset.si, 1); renderSEdit(); },
  's-ex-remove': el => { sEdit.ex.splice(+el.dataset.ei, 1); renderSEdit(); },
  's-add-ex': () => { exPick = { mode: 'sedit', group: '', q: '' }; renderSEdit(); },
  's-pick-back': () => { exPick = null; renderSEdit(); },
  's-save': () => saveSessionEdit(),
  'session-delete': el => { const id = el.dataset.id; closeModal(); confirmBox('Διαγραφή προπόνησης', 'Να σβηστεί αυτή η προπόνηση από το ιστορικό;', 'Διαγραφή', () => { DB.sessions = DB.sessions.filter(s => s.id !== id); save(); render(); }); },
  // διατροφή
  'food-tab': el => { foodTab = el.dataset.k; render(); },
  'food-day': el => { const k = addDays(foodDate || today(), +el.dataset.n); foodDate = k > today() ? today() : k; render(); },
  'food-add': el => openFoodPicker(el.dataset.date, el.dataset.meal),
  'food-del': el => { const k = el.dataset.date; DB.food[k] = (DB.food[k] || []).filter(f => f.id !== el.dataset.id); if (!DB.food[k].length) delete DB.food[k]; save(); render(); },
  'pick-meal': el => { pick.meal = el.dataset.m; renderPicker(); },
  'pick-cat': el => { pick.cat = el.dataset.k; renderPicker(); },
  'pick-qty': el => { pick.qty = +el.dataset.v; renderPicker(); },
  'pick-food': el => {
    const f = (el.dataset.id && allFoods().find(x => x.id === el.dataset.id)) || recentFoods().find(x => x.name === el.dataset.name);
    if (f) { addFood(f, pick.qty); closeModal(); }
  },
  // λίστα
  'shop-toggle': el => { const i = DB.shop.find(x => x.id === el.dataset.id); if (i) i.done = !i.done; save(); render(); },
  'shop-del': el => { DB.shop = DB.shop.filter(x => x.id !== el.dataset.id); save(); render(); },
  'shop-reset': () => { DB.shop.forEach(i => { i.done = false; }); save(); render(); },
  'shop-clear': () => { DB.shop = DB.shop.filter(i => !i.done); save(); render(); },
  // ρυθμίσεις
  theme: el => { DB.settings.theme = el.dataset.v; save(); render(); },
  'data-folder': () => window.gymtrack.openFolder(),
  'data-move': async () => { const r = await window.gymtrack.chooseFolder(); if (r && r.changed) { await persist(); appInfo = null; DB = await loadData(); render(); toast(`${icon('check')} Ο φάκελος άλλαξε`); } },
  'data-export': async () => { await persist(); const r = await window.gymtrack.saveAs(JSON.stringify(DB, null, 1), `ENYO-${today()}.json`, 'json'); if (r && r.ok) toast(`${icon('check')} Αποθηκεύτηκε`); },
  'data-import': async () => {
    const r = await window.gymtrack.importFile(); if (!r) return;
    if (r.error) { toast(esc(r.error), 'bad'); return; }
    confirmBox('Άνοιγμα αρχείου', `Τα τωρινά δεδομένα θα αντικατασταθούν με αυτά του «${esc(r.name)}». Πριν, κρατιέται αντίγραφο της ημέρας.`, 'Αντικατάσταση', () => { DB = normalize(r.data); save(); render(); toast(`${icon('check')} Άνοιξε το αρχείο`); });
  },
  'backup-choose': async el => { const r = await window.gymtrack.backupChoose(el.dataset.k); backupInfo = r.status; render(); if (r.ok) toast(`${icon('check')} Το αντίγραφο έγινε`); else if (r.error) toast(esc(r.error), 'bad'); },
  'backup-now': async el => { const r = await window.gymtrack.backupNow(el.dataset.k); backupInfo = r.status; render(); toast(r.ok ? `${icon('check')} Το αντίγραφο έγινε` : esc(r.error), r.ok ? '' : 'bad'); },
  'backup-remove': async el => { backupInfo = await window.gymtrack.backupRemove(el.dataset.k); render(); },
  'screen-report': () => openScreenReport(),
  'copy-report': el => { try { navigator.clipboard.writeText(el.dataset.text).then(() => toast(`${icon('check')} Αντιγράφηκε`)); } catch { /* τίποτα */ } },
  'web-export': () => webExport(),
  'web-import': () => webImport(),
  'web-reload': () => { persist().then(() => location.reload()); },
  'open-new-home': () => { location.href = NEW_HOME; },
  'update-check': () => window.gymtrack.checkUpdates(),
  'update-log': () => window.gymtrack.openUpdateLog(),
  'update-now': () => askUpdate(),
  'update-later': () => { updLater = true; updBanner(''); },
  'reset-all': () => confirmBox('Διαγραφή όλων', 'Όλες οι προπονήσεις, τα φαγητά και οι μετρήσεις θα σβηστούν. Δεν γίνεται αναίρεση (υπάρχει μόνο το αντίγραφο της ημέρας).', 'Διαγραφή όλων', () => { const theme = DB.settings.theme; DB = freshData(); DB.settings.theme = theme; save(); go('today'); })
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) { if (e.target.id === 'modal') closeModal(); return; }
  if (el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el); }
});
document.addEventListener('submit', e => {
  const form = e.target.closest('form[data-form]'); if (!form) return;
  e.preventDefault();
  const kind = form.dataset.form;
  if (kind === 'exercise') saveExercise(form);
  else if (kind === 'body') saveBody(form);
  else if (kind === 'profile') saveProfile(form);
  else if (kind === 'custom-food') {
    const f = new FormData(form), name = String(f.get('name')).trim(), kcal = num(f.get('kcal')), p = num(f.get('p')) || 0;
    if (!name || kcal == null || kcal < 0 || kcal > 5000) { toast('Γράψε όνομα και θερμίδες.', 'bad'); return; }
    if (f.get('keep') && !DB.myFoods.some(x => x.name === name)) DB.myFoods.push({ id: 'm' + uid(), name, kcal, p, portion: '1 μερίδα' });
    addFood({ name, kcal, p, portion: '1 μερίδα' }, pick.qty); closeModal();
  } else if (kind === 'shop-add') {
    const f = new FormData(form), name = String(f.get('name')).trim(); if (!name) return;
    DB.shop.push({ id: uid(), name, cat: f.get('cat') || 'Άλλα', done: false }); save(); render();
    const i = $('form[data-form="shop-add"] input[name="name"]'); if (i) i.focus();
  }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.set && DB.active) {
    const s = DB.active.ex[+el.dataset.ei].sets[+el.dataset.si];
    s[el.dataset.set] = el.value.replace(/[^\d.,]/g, '');
    if (el.dataset.set === 'kg') s.edited = true;
    save();
  } else if (el.dataset.sset && sEdit) {
    sEdit.ex[+el.dataset.ei].sets[+el.dataset.si][el.dataset.sset] = el.value.replace(/[^\d.,]/g, '');
  } else if (el.dataset.field === 's-name' && sEdit) sEdit.name = el.value;
  else if (el.dataset.field === 's-mins' && sEdit) sEdit.mins = el.value.replace(/[^\d]/g, '');
  else if (el.dataset.field === 's-date' && sEdit) sEdit.date = el.value;
  else if (el.dataset.field === 'past-date') pastDate = el.value;
  else if (el.dataset.field === 'pick-q') { pick.q = el.value; renderPicker(); }
  else if (el.dataset.field === 'w-name' && wEdit) wEdit.name = el.value;
  else if (el.dataset.field === 'ex-q' && exPick) { exPick.q = el.value; renderPickerOnly(); keepFocus('ex-q'); }
  else if (el.dataset.field === 'lib-q') { libQ = el.value; render(); keepFocus('lib-q'); }
  else if (el.closest('form[data-form="profile"]')) previewTargets(el.closest('form'));
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.field === 'rest') { DB.program.rest = +el.value; save(); }
  else if (el.dataset.field === 's-date' && sEdit) sEdit.date = el.value;
  else if (el.dataset.field === 'past-date') pastDate = el.value;
  else if (el.dataset.field === 'prog-ex') { progEx = el.value; render(); }
  // οι επιλογές με κουκκίδα (radio) δείχνουν ποια είναι διαλεγμένη
  if (el.type === 'radio') { $$(`input[name="${el.name}"]`, el.form).forEach(r => r.closest('label').classList.toggle('on', r.checked)); if (el.form && el.form.dataset.form === 'profile') previewTargets(el.form); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  // Enter στα κιλά/επαναλήψεις: πάει στο επόμενο πεδίο
  if (e.key === 'Enter' && (e.target.dataset.set || e.target.dataset.sset)) { e.preventDefault(); const ins = $$('.num-in'); const i = ins.indexOf(e.target); if (ins[i + 1]) ins[i + 1].focus(); else e.target.blur(); }
});

// ---------- εκκίνηση ----------
(async function init() {
  DB = await loadData();
  // αν άνοιξε η εφαρμογή σε άλλη μέρα από την προπόνηση που είχε μείνει ανοιχτή, μένει ανοιχτή: ο χρήστης αποφασίζει
  render();
  setInterval(tick, 1000);
  checkJustUpdated();
  setupWeb();
})();

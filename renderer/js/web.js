'use strict';
// ENYO · Έκδοση για κινητό (web app): λειτουργία χωρίς internet, νέες εκδόσεις,
// αντίγραφο σε αρχείο, οθόνη που δεν σβήνει στην προπόνηση, ήχος στο iPhone.
// Στην εφαρμογή για υπολογιστή (Electron) τίποτα από αυτά δεν τρέχει.

const WEB_VERSION = '__VERSION__'; // το βάζει το GitHub κατά τη δημοσίευση
const isWeb = () => !isApp() && /^https?:$/.test(location.protocol);
// εφαρμογή Android/iOS (Capacitor): η ίδια σελίδα μέσα σε κανονική εφαρμογή
const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const nativePlugin = name => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[name]) || null;
const isStandalone = () => isNative() || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const webVersion = () => WEB_VERSION.startsWith('__') ? 'δοκιμαστική' : WEB_VERSION;

// ---------- χωρίς internet + νέες εκδόσεις ----------
let webUpdateReady = false;
function setupWeb() {
  if (!isWeb()) return;
  // ζητάμε από τον browser να μη σβήνει τα δεδομένα όταν γεμίσει ο χώρος
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* τίποτα */ }
  if (isNative()) { setupNative(); return; } // η εφαρμογή έχει ήδη τα αρχεία της, δεν θέλει service worker
  checkMoved();
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    // έλεγχος για νέα έκδοση όποτε ξανανοίγει η εφαρμογή
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => { /* χωρίς λειτουργία offline */ });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || webUpdateReady) return;
    webUpdateReady = true;
    updBanner(`${icon('bolt')}<span class="grow">Υπάρχει νέα έκδοση του ENYO.</span><button class="btn small primary" data-action="web-reload">Άνοιγμα νέας έκδοσης</button><button class="icon-btn sm" data-action="update-later" aria-label="Κλείσιμο">${icon('x')}</button>`);
  });
}

// ---------- νέα διεύθυνση (το GymTrack έγινε ENYO) ----------
// Στο iPhone κάθε εικονίδιο της αρχικής οθόνης έχει τα δικά του δεδομένα. Όποιος ανοίγει
// ακόμα την παλιά διεύθυνση (…/GymTrack/), βλέπει πώς περνάει τα δεδομένα του στη νέα.
const NEW_HOME = 'https://demelistasos.github.io/ENYO/';
function checkMoved() {
  if (!/^\/gymtrack\//i.test(location.pathname)) return;
  fetch('/ENYO/manifest.webmanifest', { cache: 'no-store' }).then(r => {
    if (!r.ok) return;
    updBanner(`${icon('bolt')}<span class="grow">Το GymTrack έγινε <b>ENYO</b> και άλλαξε διεύθυνση. 1) Κάνε αντίγραφο. 2) Άνοιξε στο Safari το <b>demelistasos.github.io/ENYO</b> και βάλ' το στην αρχική οθόνη. 3) Εκεί: Ρυθμίσεις → «Επαναφορά από αντίγραφο».</span><button class="btn small primary" data-action="web-export">Αντίγραφο τώρα</button><button class="btn small" data-action="open-new-home">Νέα διεύθυνση</button>`);
  }).catch(() => {});
}

// ---------- εφαρμογή Android: κουμπί «πίσω» ----------
// κλείνει πρώτα ένα ανοιχτό παράθυρο, μετά γυρίζει στο «Σήμερα», μετά βγαίνει
function setupNative() {
  const app = nativePlugin('App'); if (!app) return;
  app.addListener('backButton', () => {
    const m = $('#modal');
    if (m && m.classList.contains('open')) { closeModal(); return; }
    if (route !== 'today') { go('today'); return; }
    app.exitApp();
  });
}

// ---------- εφαρμογή Android: ειδοποίηση στο τέλος της ξεκούρασης ----------
// έρχεται και με κλειδωμένο κινητό ή με άλλη εφαρμογή ανοιχτή
const REST_ID = 1;
let restChannelReady = false, restBody = '';
async function restNotify(endMs, body) {
  if (body) restBody = body; // το «+15″» ξαναστέλνει την ίδια ειδοποίηση πιο αργά
  const ln = isNative() && nativePlugin('LocalNotifications'); if (!ln) return;
  try {
    let p = await ln.checkPermissions();
    if (p.display !== 'granted') p = await ln.requestPermissions();
    if (p.display !== 'granted') return;
    if (!restChannelReady) { await ln.createChannel({ id: 'rest', name: 'Τέλος ξεκούρασης', importance: 5, vibration: true, visibility: 1 }); restChannelReady = true; }
    await ln.cancel({ notifications: [{ id: REST_ID }] });
    await ln.schedule({ notifications: [{ id: REST_ID, channelId: 'rest', title: 'Τέλος ξεκούρασης · πάμε!', body: restBody || 'Πάμε για το επόμενο σετ!', largeBody: restBody || undefined, largeIcon: 'ic_notify_large', schedule: { at: new Date(endMs), allowWhileIdle: true } }] });
  } catch { /* χωρίς ειδοποίηση */ }
}
async function restNotifyCancel() {
  const ln = isNative() && nativePlugin('LocalNotifications'); if (!ln) return;
  try { await ln.cancel({ notifications: [{ id: REST_ID }] }); } catch { /* τίποτα */ }
}

// ---------- αντίγραφο ασφαλείας σε αρχείο ----------
// εφαρμογή Android/iOS: το αρχείο γράφεται προσωρινά και ανοίγει η «Κοινοποίηση» του κινητού
const canShareNative = () => !!(isNative() && nativePlugin('Filesystem') && nativePlugin('Share'));
async function shareNative(name, text, title) {
  const w = await nativePlugin('Filesystem').writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
  await nativePlugin('Share').share({ title, files: [w.uri] });
}
async function webExport() {
  await persist();
  const name = `ENYO-${today()}.json`;
  const text = JSON.stringify(DB, null, 1);
  const file = new File([text], name, { type: 'application/json' });
  const done = () => { DB.settings.lastBackup = today(); save(); render(); };
  // εφαρμογή Android/iOS: γράφουμε το αρχείο και ανοίγει η «Κοινοποίηση» (Drive, Αρχεία, email…)
  if (canShareNative()) {
    try { await shareNative(name, text, 'Αντίγραφο ENYO'); done(); toast(`${icon('check')} Το αντίγραφο έγινε`); }
    catch (e) { if (!/cancel/i.test(String(e && e.message))) toast('Δεν έγινε το αντίγραφο.', 'bad'); }
    return;
  }
  // στο iPhone ανοίγει το «Κοινοποίηση»: «Αποθήκευση στα Αρχεία» ή αποστολή στον εαυτό σου
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Αντίγραφο ENYO' }); done(); toast(`${icon('check')} Το αντίγραφο έγινε`); }
    catch (e) { if (e && e.name !== 'AbortError') toast('Δεν έγινε το αντίγραφο.', 'bad'); }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  done(); toast(`${icon('check')} Κατέβηκε το ${esc(name)}`);
}
function webImport() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    let data;
    try { data = JSON.parse(await f.text()); } catch { toast('Το αρχείο δεν είναι αντίγραφο του ENYO.', 'bad'); return; }
    if (!data || typeof data !== 'object' || !('profile' in data || 'sessions' in data)) { toast('Το αρχείο δεν είναι αντίγραφο του ENYO.', 'bad'); return; }
    confirmBox('Άνοιγμα αντιγράφου', `Τα τωρινά δεδομένα θα αντικατασταθούν με αυτά του «${esc(f.name)}».`, 'Αντικατάσταση', () => { DB = normalize(data); save(); render(); toast(`${icon('check')} Άνοιξε το αντίγραφο`); });
  };
  inp.click();
}
// υπενθύμιση: στο κινητό τα δεδομένα είναι μόνο εκεί
function backupDue() {
  if (!isWeb()) return false;
  const has = DB.sessions.length || Object.keys(DB.food).length || DB.body.length;
  if (!has) return false;
  const last = DB.settings.lastBackup;
  return !last || last <= addDays(today(), -7);
}

// ---------- η οθόνη να μη σβήνει όσο γίνεται προπόνηση ----------
let wakeLock = null;
async function keepAwake() {
  const want = !!(DB && DB.active) && document.visibilityState === 'visible';
  const ka = isNative() && nativePlugin('KeepAwake');
  if (ka) { try { await (want ? ka.keepAwake() : ka.allowSleep()); } catch { /* τίποτα */ } return; }
  try {
    if (want && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    else if (!want && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => keepAwake());

// ---------- έλεγχος οθόνης (για να βρίσκουμε προβλήματα σε κάθε κινητό) ----------
function screenReport() {
  const probe = css => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;' + css; document.body.appendChild(d); const h = d.getBoundingClientRect().height; d.remove(); return Math.round(h); };
  const r = sel => { const e = $(sel); if (!e) return '–'; const b = e.getBoundingClientRect(); return `${Math.round(b.top)}→${Math.round(b.bottom)}`; };
  const vv = window.visualViewport;
  const rows = [
    ['Οθόνη (screen)', `${screen.width} × ${screen.height}`],
    ['Ορατό (inner)', `${innerWidth} × ${innerHeight}`],
    ['clientHeight', document.documentElement.clientHeight],
    ['visualViewport', vv ? `${Math.round(vv.width)} × ${Math.round(vv.height)} (+${Math.round(vv.offsetTop)})` : '–'],
    ['100vh / dvh / lvh / svh', `${probe('height:100vh')} / ${probe('height:100dvh')} / ${probe('height:100lvh')} / ${probe('height:100svh')}`],
    ['Ασφαλή περιθώρια π/κ', `${probe('height:env(safe-area-inset-top)')} / ${probe('height:env(safe-area-inset-bottom)')}`],
    ['Αρχική οθόνη', `${isStandalone() ? 'ναι' : 'όχι'} (standalone ${navigator.standalone === true ? 'ναι' : 'όχι'})`],
    ['Εφαρμογή (app)', r('.app')],
    ['Μενού (side)', r('.side')],
    ['Κλάσεις', document.documentElement.className || '–'],
    ['Pixel ratio', devicePixelRatio],
    ['Browser', navigator.userAgent.replace(/^Mozilla\/5\.0 /, '')]
  ];
  return rows;
}
function openScreenReport() {
  const rows = screenReport();
  const text = rows.map(([a, b]) => `${a}: ${b}`).join('\n');
  openModal('Έλεγχος οθόνης', `<p class="muted small">Βγάλε screenshot αυτό το παράθυρο και στείλ' το, για να προσαρμοστεί η εφαρμογή στο κινητό σου.</p>
    <div class="list">${rows.map(([a, b]) => `<div class="kv"><span>${esc(a)}</span><b style="text-align:right;word-break:break-word">${esc(b)}</b></div>`).join('')}</div>
    <button class="btn ghost block" data-action="copy-report" data-text="${esc(text)}">Αντιγραφή</button>`);
}

// ---------- ήχος: το iPhone παίζει ήχο μόνο αν «ξεκλειδωθεί» με άγγιγμα ----------
let audioCtx = null;
function unlockAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch { audioCtx = null; }
}
document.addEventListener('pointerdown', unlockAudio, { passive: true });

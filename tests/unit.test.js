// Μικρές δοκιμές: ενημέρωση εφαρμογής και υπολογισμοί (θερμίδες, πρωτεΐνη, προτάσεις βάρους)
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const upd = require('../updater');

let failed = 0, passed = 0;
async function t(name, fn) {
  try { await fn(); passed++; console.log('  ✓ ' + name); } catch (e) { failed++; console.log('  ✗ ' + name + '\n    ' + (e && e.stack || e)); }
}
// φορτώνει τα αρχεία της οθόνης που δεν χρειάζονται browser
function loadCore() {
  const ctx = { console, window: {}, document: { querySelector: () => null, addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} } };
  ctx.window.addEventListener = () => {}; ctx.addEventListener = () => {};
  vm.createContext(ctx);
  const src = ['defaults.js', 'core.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'renderer', 'js', f), 'utf8').replace(/^'use strict';/, '')).join('\n');
  vm.runInContext(src + '\n;this.__x = { freshData, normalize, targets, bmr, suggestion, weekSummary, e1rm, warmupFor, restFor, sessionsCSV, hasSchedule, setDB: d => { DB = d; }, dayTotals, addDays, weekStart, streakWeeks, EXERCISES, TEMPLATES, itemDef };', ctx, { filename: 'renderer' });
  return ctx.__x;
}

(async () => {
  console.log('Μικρές δοκιμές');
  const C = loadCore();
  await t('θερμίδες και πρωτεΐνη από το προφίλ (Mifflin–St Jeor)', () => {
    const d = C.freshData(); d.profile.height = 178; d.body = [{ date: '2026-01-01', weight: 84 }]; C.setDB(d);
    assert.strictEqual(Math.round(C.bmr({ sex: 'm', weight: 84, height: 178, age: 25 })), 1833);
    const t = C.targets();
    assert.ok(t.ready); assert.strictEqual(t.auto.tdee, 2840); assert.strictEqual(t.kcal, 2440); assert.strictEqual(t.p, 170);
  });
  await t('χωρίς ύψος δεν βγαίνουν στόχοι, με δικούς του στόχους ναι', () => {
    const d = C.freshData(); C.setDB(d);
    assert.strictEqual(C.targets().ready, false);
    d.profile.manual = { kcal: 2200, p: 150 };
    assert.deepStrictEqual([C.targets().kcal, C.targets().p, C.targets().manual], [2200, 150, true]);
  });
  await t('normalize συμπληρώνει ό,τι λείπει και αντέχει χαλασμένα δεδομένα', () => {
    for (const bad of [null, 5, 'x', { food: [], sessions: 'x', program: { exercises: [] }, workouts: 'x' }]) {
      const n = C.normalize(bad);
      assert.ok(Array.isArray(n.sessions) && Array.isArray(n.workouts) && typeof n.food === 'object' && !Array.isArray(n.food));
    }
    assert.ok(C.normalize(null).workouts[0].items.length === 7, 'νέος χρήστης: έτοιμη η «Όλο το σώμα»');
  });
  await t('μεταφορά από την παλιά έκδοση (ένα πρόγραμμα) σε προπονήσεις', () => {
    const n = C.normalize({ program: { days: [2, 4], rest: 120, exercises: [{ id: 'squat', name: 'x', kind: 'weight', sets: 4, reps: 8 }, { id: 'xmine', name: 'Δική μου', kind: 'weight', sets: 3, reps: 12, tip: 't' }] } });
    assert.strictEqual(n.workouts.length, 1); assert.strictEqual(JSON.stringify(n.workouts[0].days), '[2,4]');
    assert.strictEqual(JSON.stringify(n.workouts[0].items), JSON.stringify([{ id: 'squat', sets: 4, reps: 8 }, { id: 'xmine', sets: 3, reps: 12 }]));
    assert.strictEqual(n.customExercises[0].name, 'Δική μου'); assert.strictEqual(n.program.rest, 120);
  });
  await t('100 ασκήσεις χωρίς διπλές, έτοιμες προπονήσεις με υπαρκτές ασκήσεις', () => {
    assert.strictEqual(C.EXERCISES.length, 100); assert.strictEqual(new Set(C.EXERCISES.map(e => e.id)).size, 100);
    assert.strictEqual(new Set(C.EXERCISES.map(e => e.name.toLowerCase())).size, 100);
    for (const e of C.EXERCISES) assert.ok(e.tip && e.group && ['weight', 'reps', 'time', 'cardio'].includes(e.kind) && e.sets > 0 && e.reps > 0, e.id);
    for (const t of C.TEMPLATES) for (const id of t.items) assert.ok(C.EXERCISES.some(e => e.id === id), t.id + ': ' + id);
    for (const id of ['warmup', 'squat', 'chest', 'row', 'shoulder', 'pulldown', 'plank']) assert.ok(C.EXERCISES.some(e => e.id === id), 'παλιό id ' + id);
  });
  await t('πρόταση βάρους: όλη η άσκηση μαζί, +2,5 kg μόνο αν βγήκαν όλα τα σετ', () => {
    const d = C.freshData(); C.setDB(d);
    const ex = C.itemDef({ id: 'squat', sets: 3, reps: 8 });
    let n = 0;
    const add = (kgs, reps = [8, 8, 8]) => { n++; d.sessions.push({ id: 's' + n, date: '2026-02-0' + n, start: n, end: n + 0.5, ex: [{ id: 'squat', kind: 'weight', sets: kgs.map((kg, i) => ({ kg, reps: reps[i], done: true })) }] }); };
    add([20, 22.5, 25]); assert.deepStrictEqual(C.suggestion(ex).kgs, [22.5, 25, 27.5]); assert.ok(C.suggestion(ex).up);
    add([22.5, 25, 27.5], [8, 6, 5]); assert.deepStrictEqual(C.suggestion(ex).kgs, [22.5, 25, 27.5]); assert.strictEqual(C.suggestion(ex).up, false);
    assert.ok(/8, 6, 5 από 8/.test(C.suggestion(ex).text), C.suggestion(ex).text);
    add([22.5, 25, 27.5], [9, 8, 10]); assert.deepStrictEqual(C.suggestion(ex).kgs, [25, 27.5, 30]);
    add([25, 27.5], [8, 8]); assert.strictEqual(C.suggestion(ex).up, false, 'λιγότερα σετ από τον στόχο: δεν ανεβαίνει');
    assert.ok(/Σύνολο την προηγούμενη: 16 επαναλήψεις/.test(C.suggestion(ex).total), C.suggestion(ex).total);
    assert.strictEqual(C.suggestion(C.itemDef({ id: 'squat', sets: 2, reps: 10 })).up, false, 'στόχος 10: 8 δεν φτάνει');
  });
  await t('κατέβασμα κιλών μετά από 3 φορές στη σειρά χωρίς όλα τα σετ, και βήμα ανά άσκηση', () => {
    const d = C.freshData(); C.setDB(d);
    const ex = C.itemDef({ id: 'squat', sets: 3, reps: 8 });
    let n = 0;
    const add = (kgs, reps) => { n++; d.sessions.push({ id: 's' + n, date: '2026-03-' + String(n).padStart(2, '0'), start: n, end: n + 0.5, ex: [{ id: 'squat', kind: 'weight', sets: kgs.map((kg, i) => ({ kg, reps: reps[i], done: true })) }] }); };
    add([30, 30, 30], [8, 6, 5]); add([30, 30, 30], [8, 7, 5]);
    assert.strictEqual(C.suggestion(ex).down, false, '2 φορές: ακόμα ίδια κιλά');
    add([30, 30, 30], [8, 6, 6]);
    assert.ok(C.suggestion(ex).down); assert.deepStrictEqual(C.suggestion(ex).kgs, [27.5, 27.5, 27.5]);
    add([27.5, 27.5, 27.5], [8, 8, 7]);
    assert.strictEqual(C.suggestion(ex).down, false, 'μετά το κατέβασμα μετράει από την αρχή'); assert.deepStrictEqual(C.suggestion(ex).kgs, [27.5, 27.5, 27.5]);
    add([27.5, 27.5, 27.5], [8, 8, 8]);
    assert.deepStrictEqual(C.suggestion(ex).kgs, [30, 30, 30]);
    d.exStep = { squat: 5 };
    assert.deepStrictEqual(C.suggestion(ex).kgs, [32.5, 32.5, 32.5]); assert.ok(/\+5 kg/.test(C.suggestion(ex).text));
    assert.strictEqual(JSON.stringify(C.normalize({ exStep: { squat: 5, bench: 3, row: '2' } }).exStep), JSON.stringify({ squat: 5, row: 2 }));
  });
  await t('θέμα: μία φορά γίνεται «Αυτόματο», μετά μένει ό,τι διαλέξεις', () => {
    assert.strictEqual(C.normalize({ settings: { theme: 'dark' } }).settings.theme, 'auto');
    assert.strictEqual(C.normalize({ settings: { theme: 'dark', themeV: 2 } }).settings.theme, 'dark');
    assert.strictEqual(C.freshData().settings.theme, 'auto');
  });
  await t('σύνοψη εβδομάδας: προπονήσεις, συνολικά κιλά, ανέβηκες, ρεκόρ', () => {
    const d = C.freshData(); C.setDB(d);
    const S = (id, date, exs) => d.sessions.push({ id, date, start: +date.slice(-2), end: +date.slice(-2) + 0.5, ex: exs });
    const E = (id, kg, reps = 8) => ({ id, kind: 'weight', sets: [{ kg, reps, done: true }, { kg, reps, done: true }] });
    S('a', '2026-03-02', [E('squat', 40), E('bench', 30)]);       // εβδομάδα 2–8 Μαρτίου
    S('b', '2026-03-09', [E('squat', 42.5), E('bench', 30)]);     // εβδομάδα 9–15
    S('c', '2026-03-11', [E('bench', 27.5)]);
    const w = C.weekSummary('2026-03-09');
    assert.strictEqual(w.n, 2); assert.strictEqual(w.prevN, 1);
    assert.strictEqual(w.vol, 42.5 * 16 + 30 * 16 + 27.5 * 16); assert.strictEqual(w.prevVol, 40 * 16 + 30 * 16);
    assert.strictEqual(JSON.stringify(w.prs), JSON.stringify(['Καθίσματα 42,5 kg'])); assert.strictEqual(w.ups.length, 0);
  });
  await t('1RM, ζέσταμα, ξεκούραση ανά άσκηση, superset στο πρόγραμμα', () => {
    assert.strictEqual(C.e1rm(100, 1), 100); assert.strictEqual(C.e1rm(60, 10), 80); assert.strictEqual(C.e1rm(60, 15), 0); assert.strictEqual(C.e1rm(0, 5), 0);
    const d = C.freshData(); C.setDB(d);
    assert.strictEqual(JSON.stringify(C.warmupFor('squat', 60)), JSON.stringify([{ kg: 30, reps: 10 }, { kg: 42.5, reps: 5 }]));
    assert.strictEqual(C.warmupFor('squat', 15).length, 0, 'ελαφριά άσκηση: χωρίς ζέσταμα');
    d.exStep = { squat: 5 }; assert.strictEqual(JSON.stringify(C.warmupFor('squat', 60)), JSON.stringify([{ kg: 30, reps: 10 }, { kg: 40, reps: 5 }]));
    d.program.rest = 90; assert.strictEqual(C.restFor('squat'), 90); d.exRest = { squat: 180 }; assert.strictEqual(C.restFor('squat'), 180);
    const n = C.normalize({ exRest: { squat: 180, bench: 5, row: '120' }, workouts: [{ id: 'w1', name: 'A', days: [], items: [{ id: 'bench', sets: 3, reps: 8, ss: 'g1' }, { id: 'row', sets: 3, reps: 8, ss: 'g1' }, { id: 'curl', sets: 3, reps: 10 }] }] });
    assert.strictEqual(JSON.stringify(n.exRest), JSON.stringify({ squat: 180, row: 120 }));
    assert.strictEqual(n.workouts[0].items[0].ss, 'g1'); assert.strictEqual(n.workouts[0].items[2].ss, undefined);
  });
  await t('εξαγωγή για Excel: μία γραμμή ανά σετ, ελληνικά δεκαδικά, «;»', () => {
    const d = C.freshData(); C.setDB(d);
    d.sessions.push({ id: 'x', date: '2026-12-21', name: 'Upper; A', start: 0, end: 3600000, ex: [{ id: 'bench', name: 'Πάγκος', kind: 'weight', sets: [{ kg: 42.5, reps: 8, done: true }, { kg: 45, reps: 6, done: true }, { kg: 50, reps: 1, done: false }] }] });
    const lines = C.sessionsCSV().split('\r\n');
    assert.strictEqual(lines.length, 3);
    assert.ok(lines[0].startsWith('Ημερομηνία;Προπόνηση;Άσκηση;Σετ;Κιλά;Επαναλήψεις'));
    assert.strictEqual(lines[1], '21/12/2026;"Upper; A";Πάγκος;1;42,5;8;340;53,8;60');
  });
  await t('χωρίς μέρες στις προπονήσεις δεν υπάρχει «πρόγραμμα»', () => {
    const d = C.freshData(); C.setDB(d);
    d.workouts.forEach(w => { w.days = []; }); assert.strictEqual(C.hasSchedule(), false);
    d.workouts[0].days = [1]; assert.strictEqual(C.hasSchedule(), true);
  });
  await t('νερό: τα παλιά ποτήρια γίνονται λίτρα μία φορά, τα νέα πεδία μένουν', () => {
    const n = C.normalize({ water: { '2026-12-01': 6 }, exRest: { squat: 120 }, exStep: { squat: 5 }, settings: { theme: 'dark', themeV: 2, waterGoal: 10 } });
    assert.strictEqual(n.water['2026-12-01'], 1.5); assert.strictEqual(n.settings.waterGoal, 2.5); assert.strictEqual(n.settings.waterUnit, 'L');
    assert.strictEqual(n.settings.theme, 'dark'); assert.strictEqual(n.exRest.squat, 120); assert.strictEqual(n.exStep.squat, 5);
    const again = C.normalize(JSON.parse(JSON.stringify(n)));
    assert.strictEqual(again.water['2026-12-01'], 1.5, 'δεν μετατρέπεται δεύτερη φορά'); assert.strictEqual(again.settings.waterGoal, 2.5);
    assert.strictEqual(C.freshData().settings.waterGoal, 2);
  });
  await t('σύνολα ημέρας με μερίδες', () => {
    const d = C.freshData(); C.setDB(d);
    d.food['2026-01-01'] = [{ kcal: 250, p: 46, qty: 1.5 }, { kcal: 100, p: 0 }];
    const tt = C.dayTotals('2026-01-01'); assert.strictEqual(tt.kcal, 475); assert.strictEqual(tt.p, 69);
  });
  await t('ημερομηνίες: η εβδομάδα ξεκινάει Δευτέρα, αλλαγή μήνα', () => {
    assert.strictEqual(C.weekStart('2026-11-22'), '2026-11-16'); // Κυριακή → Δευτέρα
    assert.strictEqual(C.addDays('2026-02-28', 1), '2026-03-01');
  });

  console.log('Ενημέρωση εφαρμογής');
  await t('pickAssets βρίσκει το σωστό zip και τα αποτυπώματα', () => {
    const rel = { assets: [{ name: 'GymTrack-Windows-0.1.9.zip', browser_download_url: 'w', size: 1 }, { name: 'GymTrack-Mac-0.1.9.zip', browser_download_url: 'm', size: 2 }, { name: 'SHA256SUMS.txt', browser_download_url: 's' }] };
    assert.strictEqual(upd.pickAssets(rel, 'win32', '0.1.9').zipUrl, 'w');
    assert.strictEqual(upd.pickAssets(rel, 'darwin', '0.1.9').zipUrl, 'm');
    assert.strictEqual(upd.pickAssets({ assets: rel.assets.slice(0, 2) }, 'win32', '0.1.9'), null);
  });
  await t('parseSums διαβάζει το SHA256SUMS.txt', () => {
    const h = 'a'.repeat(64);
    assert.deepStrictEqual(upd.parseSums(`${h}  GymTrack-Mac-0.1.9.zip\n${'b'.repeat(64)} *GymTrack-Windows-0.1.9.zip\r\n`), { 'GymTrack-Mac-0.1.9.zip': h, 'GymTrack-Windows-0.1.9.zip': 'b'.repeat(64) });
  });
  await t('installTarget: Program Files και Mac', () => {
    assert.strictEqual(upd.installTarget('C:\\Program Files\\GymTrack\\GymTrack.exe', 'win32').reason, 'programfiles');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-'));
    const app = path.join(dir, 'GymTrack.app', 'Contents', 'MacOS'); fs.mkdirSync(app, { recursive: true });
    const r = upd.installTarget(path.join(app, 'GymTrack'), 'darwin');
    assert.ok(r.ok); assert.strictEqual(r.appPath, path.join(dir, 'GymTrack.app'));
  });
  await t('helperScript: σωστή σύνταξη bash με ελληνικά', () => {
    const m = upd.helperScript('darwin', { pid: 42, appPath: "/Applications/Gym'Track.app", newPath: '/tmp/n/GymTrack.app', workDir: '/tmp/n', exeName: 'GymTrack', logFile: '/tmp/l' });
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ff-')), 's.sh'); fs.writeFileSync(f, m.content);
    const r = require('child_process').spawnSync('bash', ['-n', f]); assert.strictEqual(r.status, 0, 'σύνταξη bash: ' + r.stderr);
  });
  await t('finishUpdate: βάζει τη νέα έκδοση, αλλιώς μένει η παλιά', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-'));
    const app = path.join(dir, 'GymTrack πρόγραμμα'), nw = path.join(dir, 'tmp', 'x');
    fs.mkdirSync(app, { recursive: true }); fs.writeFileSync(path.join(app, 'GymTrack.exe'), 'old');
    fs.mkdirSync(nw, { recursive: true }); fs.writeFileSync(path.join(nw, 'GymTrack.exe'), 'new');
    let launched = null;
    const r = await upd.finishUpdate({ pid: 1, appPath: app, newPath: nw, exeName: 'GymTrack.exe' }, { isAlive: () => false, launch: p => { launched = p; }, wait: 2 });
    assert.ok(r.ok); assert.strictEqual(fs.readFileSync(path.join(app, 'GymTrack.exe'), 'utf8'), 'new'); assert.strictEqual(launched, path.join(app, 'GymTrack.exe'));
    const r2 = await upd.finishUpdate({ pid: 1, appPath: app, newPath: path.join(dir, 'δεν-υπάρχει'), exeName: 'GymTrack.exe' }, { isAlive: () => false, launch: () => {}, wait: 1 });
    assert.ok(!r2.ok); assert.strictEqual(fs.readFileSync(path.join(app, 'GymTrack.exe'), 'utf8'), 'new');
  });
  console.log(`\n${passed} πέρασαν, ${failed} απέτυχαν`);
  process.exit(failed ? 1 : 0);
})();

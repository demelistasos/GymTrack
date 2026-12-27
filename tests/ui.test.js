// Δοκιμή οθόνης: ανοίγει την εφαρμογή σε browser με ψεύτικα δεδομένα, περνάει από κάθε σελίδα
// και καρτέλα σε 3 μεγέθη και στις δύο εμφανίσεις, και κάνει τις βασικές ενέργειες
// (προπόνηση με σετ, φαγητό, μέτρηση, λίστα, προφίλ). Αποτυγχάνει σε οποιοδήποτε σφάλμα.
// Τοπικά: PLAYWRIGHT=<φάκελος playwright-core> CHROME=<chrome> SHOTS=1 node tests/ui.test.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const { makeFixture } = require('./fixture');

const ROOT = path.join(__dirname, '..', 'renderer');
const SHOTS = process.env.SHOTS ? path.join(__dirname, 'shots') : null;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});

let failed = 0, passed = 0;
function check(ok, name) { if (ok) passed++; else { failed++; console.log('  ✗ ' + name); } }
const wait = (page, ms = 40) => page.waitForTimeout(ms);

async function overflow(page) { return page.evaluate(() => { const m = document.querySelector('.main'); return m.scrollWidth - m.clientWidth; }); }
async function shot(page, name) { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: false }); }


// προσομοίωση πληκτρολογίου iPhone: το ορατό κομμάτι της οθόνης μικραίνει στα `vis` pixels
async function keyboardCheck(page, sel, vis, tag, what) {
  await page.evaluate(v => { window.__vv = { height: v, width: innerWidth, offsetTop: 0, addEventListener() {} }; Object.defineProperty(window, 'visualViewport', { configurable: true, get: () => window.__vv }); }, vis);
  await page.locator(sel).focus(); await page.evaluate(() => kbUpdate()); await wait(page, 120); await page.evaluate(() => kbUpdate()); await wait(page, 120);
  const r = await page.evaluate(sel => { const e = document.querySelector(sel).getBoundingClientRect(); return { top: e.top, bottom: e.bottom, open: document.documentElement.classList.contains('kb-open'), nav: getComputedStyle(document.querySelector('.side')).display }; }, sel);
  check(r.open && r.nav === 'none', `${tag}: με ανοιχτό πληκτρολόγιο κρύβεται το κάτω μενού (${what})`);
  check(r.top >= 0 && r.bottom <= vis, `${tag}: το πεδίο φαίνεται πάνω από το πληκτρολόγιο (${what}: ${Math.round(r.top)}–${Math.round(r.bottom)} / ${vis})`);
  await page.evaluate(() => { document.activeElement.blur(); window.__vv.height = innerHeight; kbUpdate(); });
  check(!(await page.evaluate(() => document.documentElement.classList.contains('kb-open'))), `${tag}: κλείνει σωστά το πληκτρολόγιο (${what})`);
}
(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const SIZES = [[1440, 900], [900, 700], [390, 844]];
  for (const [w, h] of SIZES) for (const theme of ['dark', 'light']) {
    const tag = `${w}×${h} ${theme === 'dark' ? 'σκούρα' : 'φωτεινή'}`;
    console.log('▶ ' + tag);
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const errors = [];
    page.on('pageerror', e => errors.push('σφάλμα: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push('console: ' + m.text()); });
    await page.goto(url);
    const fx = makeFixture(); fx.settings.theme = theme;
    await page.evaluate(d => { localStorage.clear(); localStorage.setItem('gymtrack-data', d); }, JSON.stringify(fx));
    await page.reload(); await wait(page, 300);
    const s = `${w}-${theme}`;
    check(await page.$eval('#page', e => e.innerText.length > 50), `${tag}: η αρχική φορτώνει`);
    check(await page.$('.setup.soft [data-action="web-export"]') !== null, `${tag}: θυμίζει αντίγραφο ασφαλείας`);
    check(await page.evaluate(() => document.documentElement.dataset.theme) === theme, `${tag}: σωστή εμφάνιση`);
    check(!(await page.$('.setup:not(.soft)')), `${tag}: με προφίλ δεν ζητάει στόχους`);
    await shot(page, `${s}-1-today`);
    const pages = await page.$$eval('#nav button', bs => bs.map(b => b.dataset.page));
    check(pages.length === 6, `${tag}: το μενού έχει 6 σελίδες`);
    for (const pg of pages) {
      await page.click(`#nav button[data-page="${pg}"]`); await wait(page);
      const tabs = await page.$$eval('.tabs .tab', ts => ts.map(t => t.dataset.k));
      for (const k of [null, ...tabs]) {
        if (k) { await page.click(`.tabs .tab[data-k="${k}"]`); await wait(page); }
        const over = await overflow(page);
        check(over <= 2, `${tag}: «${pg}${k ? ' / ' + k : ''}» χωράει στο πλάτος (ξεχειλίζει ${over}px)`);
        if (w === 1440 || w === 390) await shot(page, `${s}-p-${pg}${k ? '-' + k : ''}`);
      }
    }
    // --- προπόνηση: ξεκίνημα, κιλά, σετ, ξεκούραση, τέλος ---
    await page.click('#nav button[data-page="workout"]'); await wait(page);
    await page.click('.tabs .tab[data-k="plans"]'); await wait(page);
    check(await page.$$eval('.plan-card', e => e.length) === 1, `${tag}: υπάρχει η προπόνηση «Όλο το σώμα»`);
    // βιβλιοθήκη: 100 ασκήσεις, αναζήτηση, οδηγίες
    await page.click('.tabs .tab[data-k="library"]'); await wait(page);
    check(await page.$$eval('.lib-row', e => e.length) === 100, `${tag}: η βιβλιοθήκη έχει 100 ασκήσεις`);
    await page.fill('[data-field="lib-q"]', 'δικέφαλα'); await wait(page);
    check(await page.$$eval('.lib-row', e => e.length) === 6, `${tag}: η αναζήτηση βρίσκει τα δικέφαλα`);
    await page.click('[data-action="tip-toggle"] >> nth=0'); await wait(page);
    check(await page.$('.tip') !== null, `${tag}: δείχνει πώς γίνεται η άσκηση`);
    check(await overflow(page) <= 2, `${tag}: η βιβλιοθήκη χωράει στο πλάτος`);
    await page.fill('[data-field="lib-q"]', ''); await wait(page);
    // νέα προπόνηση από έτοιμη (Upper), με μέρες, και αλλαγές
    await page.click('.tabs .tab[data-k="plans"]'); await wait(page);
    await page.click('.page-head [data-action="workout-new"]'); await wait(page);
    await shot(page, `${s}-6-templates`);
    await page.click('[data-action="w-tpl"][data-t="upper"]'); await wait(page);
    await page.fill('[data-field="w-name"]', 'Upper A');
    await page.click('[data-action="w-day"][data-d="2"]'); await page.click('[data-action="w-day"][data-d="4"]');
    await page.click('[data-action="w-num"][data-i="1"][data-f="sets"][data-n="1"]'); await wait(page);
    await page.click('[data-action="w-remove"][data-i="7"]'); await wait(page);
    await page.click('[data-action="w-add-ex"]'); await wait(page);
    await page.fill('[data-field="ex-q"]', 'face'); await wait(page);
    await page.click('[data-action="pick-ex"][data-id="facepull"]'); await wait(page);
    check(await page.$('[data-action="pick-ex"][data-id="facepull"].chosen') !== null, `${tag}: διαλέγει άσκηση από τη λίστα`);
    await shot(page, `${s}-7-pick`);
    await page.click('[data-action="w-pick-done"]'); await wait(page);
    await shot(page, `${s}-8-editor`);
    check(await overflow(page) <= 2, `${tag}: το φτιάξιμο προπόνησης χωράει`);
    await page.click('[data-action="w-save"]'); await wait(page);
    check(await page.evaluate(() => { const w = DB.workouts.find(x => x.name === 'Upper A'); return w && w.days.join() === '2,4' && w.items.length === 8 && w.items[1].sets === 4 && w.items[7].id === 'facepull' && !w.items.some(i => i.id === 'pushdown'); }), `${tag}: αποθηκεύτηκε η προπόνηση Upper A`);
    check(await page.$$eval('.plan-card', e => e.length) === 2, `${tag}: φαίνονται δύο προπονήσεις`);
    // έναρξη της «Όλο το σώμα»
    await page.click('.plan-card >> nth=0 >> [data-action="workout-start"]'); await wait(page, 80);
    check(await page.$('#elapsed') !== null, `${tag}: ξεκίνησε η προπόνηση`);
    check(await page.$('.hint.up') !== null, `${tag}: προτείνει ανέβασμα βάρους`);
    check(await page.evaluate(() => { const e = DB.active.ex[1], l = lastFor(e.id); return e.sets.every((st, i) => st.kg === round(num(l.sets[i].kg) + 2.5, 1) && st.reps === e.target.reps); }), `${tag}: όλα τα σετ ξεκινάνε +2,5 kg, με τον στόχο επαναλήψεων`);
    await page.click('[data-action="target-edit"][data-ei="1"]'); await wait(page);
    await page.click('#modal [data-action="target-set"][data-v="8"]'); await wait(page);
    check(await page.evaluate(() => { const e = DB.active.ex[1], w = workoutById(DB.active.wid); return e.target.reps === 8 && e.sets.every(s => s.reps === 8) && w.items.find(i => i.id === e.id).reps === 8; }), `${tag}: ο στόχος γίνεται 8 στην προπόνηση και στο πρόγραμμα`);
    await page.evaluate(() => { const e = DB.active.ex[1], w = workoutById(DB.active.wid); e.target.reps = 10; e.sets.forEach(s => s.reps = 10); w.items.find(i => i.id === e.id).reps = 10; render(); });
    check(await page.$eval('.hint.up', e => e.textContent.includes('+2,5 kg')), `${tag}: η πρόταση λέει +2,5 kg`);
    const kg = page.locator('input[data-set="kg"]').first();
    await kg.fill('60,5'); await wait(page);
    await page.click('[data-action="set-done"] >> nth=1'); await wait(page, 1200);
    check(await page.$eval('#rest', e => e.classList.contains('show')), `${tag}: ξεκινάει η ξεκούραση`);
    check(await page.evaluate(() => DB.active.ex[1].sets[0].done && DB.active.ex[1].sets[0].kg === '60,5' && DB.active.ex[1].sets[1].kg === '60,5'), `${tag}: κρατάει τα κιλά και τα περνάει στο επόμενο σετ`);
    check(await overflow(page) <= 2, `${tag}: η προπόνηση χωράει στο πλάτος`);
    await shot(page, `${s}-2-session`);
    await page.click('[data-action="rest-skip"]'); await wait(page);
    if (w === 390) await keyboardCheck(page, '.set-card:last-of-type input[data-set="reps"][data-si="2"]', 470, tag, 'προπόνηση');
    await page.click('[data-action="set-add"] >> nth=1'); await wait(page);
    check(await page.evaluate(() => DB.active.ex[1].sets.length === 4), `${tag}: προσθέτει σετ`);
    await page.click('[data-action="session-add-ex"]'); await wait(page);
    await page.fill('[data-field="ex-q"]', 'γάμπες'); await wait(page);
    await page.click('[data-action="pick-ex"][data-id="calf"]'); await wait(page);
    check(await page.evaluate(() => DB.active.ex[DB.active.ex.length - 1].id === 'calf'), `${tag}: προσθέτει άσκηση μέσα στην προπόνηση`);
    await page.click('[data-action="workout-finish"]'); await wait(page, 80);
    check(await page.$eval('#modal', m => m.classList.contains('open') && /ολοκληρώθηκε/.test(m.innerText)), `${tag}: σύνοψη στο τέλος`);
    check(await page.evaluate(() => DB.active === null && DB.sessions[DB.sessions.length - 1].ex[1].sets[0].kg === 60.5 && DB.sessions[DB.sessions.length - 1].name === 'Όλο το σώμα'), `${tag}: η προπόνηση αποθηκεύτηκε`);
    check(await page.$eval('#modal', m => /ρεκόρ/i.test(m.innerText)), `${tag}: δείχνει νέο ρεκόρ`);
    await shot(page, `${s}-3-finish`);
    await page.click('#modal [data-action="modal-close"] >> nth=-1'); await wait(page);
    // --- τρόφιμα: ελεγμένα με USDA ή εκτίμηση ---
    check(await page.evaluate(() => DEFAULT_FOODS.filter(f => f.src === 'usda').length >= 15 && DEFAULT_FOODS.some(f => f.id === 'f-feta') && DEFAULT_FOODS.find(f => f.id === 'f-egg').kcal === 78), `${tag}: τρόφιμα ελεγμένα με USDA (αυγό 78 kcal, φέτα χωριστά)`);
    // --- πρόοδος: στη «Δύναμη» μόνο ασκήσεις με γράφημα ---
    await page.click('#nav button[data-page="progress"]'); await wait(page);
    const opts = await page.$$eval('select[data-field="prog-ex"] option', o => o.map(x => x.value));
    check(opts.length > 0 && await page.evaluate(ids => ids.every(id => new Set(DB.sessions.filter(s => s.ex.some(e => e.id === id && doneSets(e).some(st => num(st.kg) > 0))).map(s => s.date)).size >= 2), opts), `${tag}: η «Δύναμη» δείχνει μόνο ασκήσεις με γράφημα`);
    check(!opts.includes('bench') && !opts.includes('warmup'), `${tag}: χωρίς ασκήσεις που δεν έχεις κάνει ή χωρίς κιλά`);
    check(await page.$('.card .chart-empty') === null || await page.$$eval('.card', cs => !cs.some(c => c.textContent.includes('Δύναμη') && c.querySelector('.chart-empty'))), `${tag}: η «Δύναμη» έχει γράφημα`);
    await page.click('#nav button[data-page="workout"]'); await wait(page);
    // --- ιστορικό: άνοιγμα και αλλαγή παλιάς προπόνησης ---
    await page.click('.tabs .tab[data-k="history"]'); await wait(page);
    const n0 = await page.evaluate(() => DB.sessions.length);
    await page.click('.row-card[data-id="s3"]'); await wait(page);
    check(await page.$('#modal [data-action="session-edit"]') !== null, `${tag}: η παλιά προπόνηση έχει «Αλλαγή»`);
    await page.click('#modal [data-action="session-edit"]'); await wait(page);
    await page.locator('#modal input[data-sset="kg"]').nth(0).fill('42,5');
    await page.locator('#modal input[data-sset="reps"]').nth(3).fill('8');
    await page.fill('#modal [data-field="s-mins"]', '65');
    if (w === 390) { await page.evaluate(() => document.querySelector('#modal .sheet-body').scrollTop = 0); await keyboardCheck(page, '#modal .sedit-ex:last-child input[data-sset="reps"][data-si="0"]', 470, tag, 'αλλαγή προπόνησης'); }
    await page.fill('#modal [data-field="s-name"]', 'Πόδια');
    await page.click('#modal [data-action="s-set-add"] >> nth=1'); await wait(page);
    await page.click('#modal [data-action="s-ex-remove"] >> nth=0'); await wait(page);
    await page.click('#modal [data-action="s-add-ex"]'); await wait(page);
    await page.fill('[data-field="ex-q"]', 'γάμπες'); await wait(page);
    await page.click('[data-action="pick-ex"][data-id="calf"]'); await wait(page);
    check(await page.$('#modal [data-action="s-save"]') !== null, `${tag}: μετά την επιλογή γυρνάει στην αλλαγή`);
    check(await overflow(page) <= 2, `${tag}: η αλλαγή προπόνησης χωράει στο πλάτος`);
    await shot(page, `${s}-9-session-edit`);
    await page.click('#modal [data-action="s-save"]'); await wait(page);
    check(await page.evaluate(n => {
      const x = DB.sessions.find(s => s.id === 's3');
      return DB.sessions.length === n && x.name === 'Πόδια' && Math.round((x.end - x.start) / 60000) === 65
        && x.ex[0].id === 'squat' && x.ex[0].sets[0].kg === 42.5 && x.ex[0].sets[0].reps === 8 && x.ex[0].sets[1].kg === 24.5 && x.ex[0].sets.length === 4 && x.ex[1].sets.length === 3
        && x.ex[0].sets.every(st => st.done) && !x.ex.some(e => e.id === 'warmup') && x.ex[x.ex.length - 1].id === 'calf';
    }, n0), `${tag}: η αλλαγή στην παλιά προπόνηση αποθηκεύτηκε`);
    check(await page.evaluate(() => bestKg('squat') >= 42.5), `${tag}: τα ρεκόρ λογαριάζουν την αλλαγή`);
    // προπόνηση που ξέχασα, από το Ιστορικό
    const n1 = await page.evaluate(() => DB.sessions.length);
    const forgot = await page.evaluate(() => addDays(today(), -1));
    await page.click('.page-head [data-action="past-new"]'); await wait(page);
    check(await page.$$eval('#modal [data-action="past-pick"]', e => e.length) === 3, `${tag}: «Ξέχασα μία» δείχνει τις προπονήσεις και «Χωρίς πρόγραμμα»`);
    await page.fill('#modal [data-field="past-date"]', forgot);
    await page.click('#modal [data-action="past-pick"] >> nth=0'); await wait(page);
    check(await page.$('#modal [data-action="s-save"]') !== null && await page.$$eval('#modal .sedit-ex', e => e.length) > 3, `${tag}: η ξεχασμένη προπόνηση έρχεται γεμάτη από το πρόγραμμα`);
    await page.click('#modal [data-action="s-ex-remove"] >> nth=0'); await wait(page);
    await page.click('#modal [data-action="s-save"]'); await wait(page);
    check(await page.evaluate(([n, d]) => DB.sessions.length === n + 1 && DB.sessions.some(x => x.date === d && x.name === 'Όλο το σώμα' && x.ex.length && x.ex.every(e => e.sets.every(st => st.done))), [n1, forgot]), `${tag}: γράφτηκε η προπόνηση που ξέχασα`);
    // χωρίς πρόγραμμα: πρώτα διαλέγεις ασκήσεις
    await page.click('.page-head [data-action="past-new"]'); await wait(page);
    await page.click('#modal [data-action="past-pick"][data-id=""]'); await wait(page);
    check(await page.$('#modal [data-action="pick-ex"]') !== null, `${tag}: χωρίς πρόγραμμα ανοίγει η επιλογή ασκήσεων`);
    await page.click('#modal [data-action="modal-close"]'); await wait(page);
    // --- ημερολόγιο της αρχικής: πατάς μέρα ---
    await page.click('#nav button[data-page="today"]'); await wait(page);
    const days = await page.$$eval('button.wd', bs => bs.map(b => ({ d: b.dataset.date, t: b.classList.contains('trained') })));
    const tk = await page.evaluate(() => today());
    check(days.length >= 1 && days.every(x => x.d <= tk) && days.some(x => x.d === tk), `${tag}: οι μέρες μέχρι σήμερα πατιούνται`);
    check(await page.$$eval('.wd.future', e => e.every(x => x.tagName === 'DIV')), `${tag}: οι μέρες που δεν ήρθαν δεν πατιούνται`);
    const tr = days.find(x => x.t);
    if (tr) {
      await page.click(`button.wd[data-date="${tr.d}"]`); await wait(page);
      check(await page.$('#modal [data-action="session-edit"], #modal [data-action="session-open"]') !== null, `${tag}: πατώντας μέρα με προπόνηση τη βλέπεις`);
      await shot(page, `${s}-10-day`);
      await page.click('#modal .sheet-head [data-action="modal-close"]'); await wait(page);
    }
    const empty = days.find(x => !x.t);
    if (empty) {
      await page.click(`button.wd[data-date="${empty.d}"]`); await wait(page);
      check(await page.$eval('#modal [data-field="past-date"]', (e, d) => e.value === d, empty.d), `${tag}: μέρα χωρίς προπόνηση: προτείνει να τη γράψεις, με σωστή μέρα`);
      await page.click('#modal .sheet-head [data-action="modal-close"]'); await wait(page);
    }
    // --- διατροφή ---
    await page.click('#nav button[data-page="food"]'); await wait(page);
    await page.click('.tabs .tab[data-k="log"]'); await wait(page);
    const before = await page.evaluate(() => dayTotals(today()).kcal);
    await page.click('.page-head [data-action="food-add"]'); await wait(page);
    check(await page.$('.pick-list') !== null, `${tag}: ανοίγει η επιλογή φαγητού`);
    await shot(page, `${s}-4-picker`);
    await page.fill('[data-field="pick-q"]', 'τόνο'); await wait(page);
    check(await page.$$eval('.pick-item', e => e.length) === 1, `${tag}: η αναζήτηση βρίσκει τον τόνο`);
    await page.click('[data-action="pick-qty"][data-v="2"]'); await wait(page);
    await page.click('.pick-item'); await wait(page);
    check(await page.evaluate(b => Math.round(dayTotals(today()).kcal - b), before) === 260, `${tag}: προστέθηκε ο τόνος ×2`);
    await page.click('[data-action="food-add"][data-meal="snack"]'); await wait(page);
    await page.click('.custom summary'); await page.fill('.custom input[name="name"]', 'Κουλούρι Θεσσαλονίκης'); await page.fill('.custom input[name="kcal"]', '280'); await page.fill('.custom input[name="p"]', '8');
    await page.click('.custom button.primary'); await wait(page);
    check(await page.evaluate(() => DB.myFoods.some(f => f.name === 'Κουλούρι Θεσσαλονίκης') && dayFood(today()).some(f => f.meal === 'snack' && f.kcal === 280)), `${tag}: δικό μου φαγητό`);
    await page.click('[data-action="food-day"][data-n="-1"]'); await wait(page);
    check(/Χθες/.test(await page.$eval('.date-nav', e => e.innerText)), `${tag}: πάει στη χθεσινή μέρα`);
    check(await overflow(page) <= 2, `${tag}: η διατροφή χωράει στο πλάτος`);
    // --- μέτρηση ---
    await page.click('#nav button[data-page="progress"]'); await wait(page);
    await page.click('.page-head [data-action="body-add"]'); await wait(page);
    await page.fill('input[name="weight"]', '81,2'); await page.fill('input[name="waist"]', '90');
    await page.click('form[data-form="body"] button.primary'); await wait(page);
    check(await page.evaluate(() => currentWeight() === 81.2), `${tag}: αποθηκεύτηκε η μέτρηση`);
    // --- λίστα ---
    await page.click('#nav button[data-page="shop"]'); await wait(page);
    await page.fill('form[data-form="shop-add"] input', 'Φέτα'); await page.press('form[data-form="shop-add"] input', 'Enter'); await wait(page);
    check(await page.evaluate(() => DB.shop.some(i => i.name === 'Φέτα')), `${tag}: προστέθηκε στη λίστα`);
    await page.click('[data-action="shop-toggle"] >> nth=0'); await wait(page);
    check(await page.$('.shop-row.done') !== null, `${tag}: τσεκάρεται στη λίστα`);
    // --- προφίλ ---
    await page.click('#nav button[data-page="settings"]'); await wait(page);
    await page.click('.page [data-action="profile-setup"]'); await wait(page);
    await page.click('label.opt:has(input[value="keep"])'); await wait(page);
    check(/kcal/.test(await page.$eval('#target-preview', e => e.innerText)), `${tag}: δείχνει τους στόχους πριν την αποθήκευση`);
    await shot(page, `${s}-5-profile`);
    await page.click('form[data-form="profile"] button.primary'); await wait(page);
    check(await page.evaluate(() => DB.profile.goal === 'keep'), `${tag}: αποθηκεύτηκε το προφίλ`);
    // έκδοση για κινητό: αντίγραφο ασφαλείας και λειτουργία χωρίς internet
    check(await page.$('[data-action="web-export"]') !== null && await page.$('[data-action="web-import"]') !== null, `${tag}: κουμπιά για αντίγραφο στο κινητό`);
    check(await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !!r)), `${tag}: ενεργή η λειτουργία χωρίς internet`);
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 3000 }).catch(() => null), page.click('[data-action="web-export"]')]);
    check(dl && /ENYO-\d{4}-\d{2}-\d{2}\.json/.test(dl.suggestedFilename()), `${tag}: κατεβαίνει το αντίγραφο`);
    await wait(page);
    check(await page.evaluate(() => DB.settings.lastBackup === today()), `${tag}: θυμάται πότε έγινε το αντίγραφο`);
    // αλλαγή εμφάνισης
    await page.click(`[data-action="theme"][data-v="${theme === 'dark' ? 'light' : 'dark'}"]`); await wait(page);
    check(await page.evaluate(t => document.documentElement.dataset.theme !== t, theme), `${tag}: αλλάζει η εμφάνιση`);
    // αποθηκεύτηκαν όλα;
    await page.waitForTimeout(400); await page.reload(); await wait(page, 300);
    check(await page.evaluate(() => DB.shop.some(i => i.name === 'Φέτα') && DB.profile.goal === 'keep'), `${tag}: τα δεδομένα μένουν μετά το άνοιγμα ξανά`);
    check(!errors.length, `${tag}: χωρίς σφάλματα${errors.length ? ': ' + errors.join(' | ') : ''}`);
    await page.close();
  }
  // νέα: ρεκόρ στην προπόνηση, βήμα κιλών, μηνιαίο ημερολόγιο, σύνοψη εβδομάδας, αυτόματο θέμα
  {
    const tag = 'νέα 23/12';
    console.log('▶ ' + tag);
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    const fx = makeFixture(); fx.settings.theme = 'auto';
    await page.evaluate(d => { localStorage.clear(); localStorage.setItem('gymtrack-data', d); }, JSON.stringify(fx));
    await page.reload(); await wait(page, 300);
    check(await page.evaluate(() => document.documentElement.dataset.theme) === 'light', `${tag}: «Αυτόματο» με φωτεινό κινητό → φωτεινή`);
    const logos = () => page.evaluate(() => [document.querySelector('#brand-logo').getAttribute('src'), document.querySelector('#favicon').getAttribute('href')].join());
    check(await logos() === 'logo-light.svg,logo-light.svg', `${tag}: φωτεινό λογότυπο στη φωτεινή εμφάνιση`);
    await page.emulateMedia({ colorScheme: 'dark' }); await wait(page, 150);
    check(await page.evaluate(() => document.documentElement.dataset.theme) === 'dark', `${tag}: αλλάζει μόνο του όταν το κινητό γίνει σκούρο`);
    check(await logos() === 'logo.svg,logo.svg', `${tag}: σκούρο λογότυπο στη σκούρα εμφάνιση`);
    await page.click('#nav button[data-page="settings"]'); await wait(page);
    check(await page.$('[data-action="theme"][data-v="auto"].on') !== null, `${tag}: στις Ρυθμίσεις είναι επιλεγμένο το «Αυτόματο»`);
    // πρόοδος: σύνοψη εβδομάδας
    await page.click('#nav button[data-page="progress"]'); await wait(page);
    check(await page.$('.week-sum') !== null, `${tag}: η Πρόοδος έχει σύνοψη εβδομάδας`);
    // ιστορικό: μηνιαίο ημερολόγιο
    await page.click('#nav button[data-page="workout"]'); await wait(page);
    await page.click('.tabs .tab[data-k="history"]'); await wait(page);
    check(await page.$('.month-cal') !== null && await page.$$eval('.cal-day.trained', e => e.length) > 0, `${tag}: μηνιαίο ημερολόγιο με τις προπονήσεις`);
    check(await page.$('[data-action="cal-next"][disabled]') !== null, `${tag}: δεν πας σε μήνα που δεν ήρθε`);
    const m0 = await page.$eval('.month-cal h3', e => e.textContent);
    await page.click('[data-action="cal-prev"]'); await wait(page);
    check(await page.$eval('.month-cal h3', e => e.textContent) !== m0, `${tag}: αλλάζει μήνα`);
    await page.click('.cal-day.trained >> nth=0'); await wait(page);
    check(await page.$('#modal [data-action="session-edit"], #modal [data-action="session-open"]') !== null, `${tag}: πατώντας μέρα του μήνα βλέπεις την προπόνηση`);
    await shot(page, 'new-1-month');
    await page.click('#modal .sheet-head [data-action="modal-close"]'); await wait(page);
    await page.click('[data-action="cal-next"]'); await wait(page);
    // προπόνηση: ρεκόρ + βήμα
    await page.click('.tabs .tab[data-k="plans"]'); await wait(page);
    await page.click('.plan-card >> nth=0 >> [data-action="workout-start"]'); await wait(page);
    const best = await page.evaluate(() => bestKg(DB.active.ex[1].id));
    await page.fill('input[data-set="kg"][data-ei="1"][data-si="0"]', String(best + 5).replace('.', ','));
    await page.click('[data-action="set-done"][data-ei="1"][data-si="0"]'); await wait(page);
    check(await page.$eval('#toast, .toast', e => /Νέο ρεκόρ/.test(e.textContent)).catch(() => false), `${tag}: νέο ρεκόρ στην ώρα της προπόνησης`);
    check(await page.$('.set-card:nth-child(2) .set-row.pr') !== null, `${tag}: το σετ του ρεκόρ έχει σημάδι`);
    await shot(page, 'new-2-pr');
    await page.click('[data-action="set-done"][data-ei="1"][data-si="1"]'); await wait(page);
    check(await page.$$eval('.set-card:nth-child(2) .set-row.pr', e => e.length) === 1, `${tag}: δεύτερο σετ με τα ίδια κιλά δεν ξαναείναι ρεκόρ`);
    await page.click('[data-action="target-edit"][data-ei="1"]'); await wait(page);
    await page.click('#modal [data-action="step-set"][data-v="5"]'); await wait(page);
    check(await page.evaluate(() => DB.exStep[DB.active.ex[1].id] === 5) && await page.$('#modal [data-action="step-set"][data-v="5"].on') !== null, `${tag}: βήμα 5 kg για την άσκηση`);
    await shot(page, 'new-3-step');
    await page.click('#modal [data-action="step-set"][data-v="2.5"]'); await wait(page);
    check(await page.evaluate(() => !(DB.active.ex[1].id in DB.exStep)), `${tag}: πίσω στα 2,5 kg (η προεπιλογή)`);
    check(!errors.length, `${tag}: χωρίς σφάλματα${errors.length ? ': ' + errors.join(' | ') : ''}`);
    await page.close();
  }
  // νέα 25/12: ξεκούραση ανά άσκηση, ζέσταμα, superset, 1RM, Excel, χωρίς μέρες, τρόφιμα
  {
    const tag = 'νέα 25/12';
    console.log('▶ ' + tag);
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    await page.evaluate(d => { localStorage.clear(); localStorage.setItem('gymtrack-data', d); }, JSON.stringify(makeFixture()));
    await page.reload(); await wait(page, 300);
    // τρόφιμα
    check(await page.evaluate(() => DEFAULT_FOODS.length >= 100 && new Set(DEFAULT_FOODS.map(f => f.id)).size === DEFAULT_FOODS.length && DEFAULT_FOODS.filter(f => f.src === 'usda').length >= 50), `${tag}: πάνω από 100 τρόφιμα, χωρίς διπλά, τα μισά με USDA`);
    // προπόνηση
    await page.click('#nav button[data-page="workout"]'); await wait(page);
    await page.click('.plan-card >> nth=0 >> [data-action="workout-start"]'); await wait(page);
    check(await page.$('.set-card:nth-child(2) .hint.warmup') !== null, `${tag}: πρόταση ζεστάματος στη βαριά άσκηση`);
    await page.click('[data-action="target-edit"][data-ei="1"]'); await wait(page);
    await page.click('#modal [data-action="rest-set"][data-v="180"]'); await wait(page);
    check(await page.evaluate(() => DB.exRest[DB.active.ex[1].id] === 180), `${tag}: ξεκούραση 3′ για την άσκηση`);
    await page.click('#modal .sheet-head [data-action="modal-close"]'); await wait(page);
    await page.click('[data-action="set-done"][data-ei="1"][data-si="0"]'); await wait(page);
    check(await page.evaluate(() => restTotal === 180), `${tag}: το χρονόμετρο ξεκινάει από 3′ σε αυτή την άσκηση`);
    await page.evaluate(() => { restEnd = null; tick(); });
    // superset ασκήσεων 2 και 3
    await page.click('[data-action="ss-toggle"][data-ei="2"]'); await wait(page);
    check(await page.evaluate(() => { const a = DB.active.ex, w = workoutById(DB.active.wid); return a[2].ss && a[2].ss === a[3].ss && w.items.find(i => i.id === a[2].id).ss === a[2].ss; }), `${tag}: superset ενώνει 2 ασκήσεις και μένει στο πρόγραμμα`);
    check(await page.$$eval('.set-card.in-ss', e => e.length) === 2 && await page.$('.ss-pill') !== null, `${tag}: οι κάρτες του superset φαίνονται ενωμένες`);
    await shot(page, 'new25-1-superset');
    await page.click('[data-action="set-done"][data-ei="2"][data-si="0"]'); await wait(page);
    check(await page.evaluate(() => !restEnd), `${tag}: μετά την 1η άσκηση του superset, χωρίς ξεκούραση`);
    await page.click('[data-action="set-done"][data-ei="3"][data-si="0"]'); await wait(page);
    check(await page.evaluate(() => !!restEnd), `${tag}: μετά τη 2η άσκηση του superset, ξεκούραση`);
    await page.evaluate(() => { restEnd = null; tick(); });
    await page.click('[data-action="ss-toggle"][data-ei="2"]'); await wait(page);
    check(await page.evaluate(() => !DB.active.ex[2].ss && !DB.active.ex[3].ss), `${tag}: το superset χωρίζει`);
    // 1RM
    await page.click('#nav button[data-page="progress"]'); await wait(page);
    const maxPts = await page.evaluate(() => document.querySelectorAll('.card svg circle').length);
    await page.click('[data-action="prog-mode"][data-v="1rm"]'); await wait(page);
    check(await page.$('[data-action="prog-mode"][data-v="1rm"].on') !== null && await page.evaluate(() => /Epley/.test(document.body.textContent)), `${tag}: γράφημα εκτίμησης 1RM`);
    await shot(page, 'new25-2-1rm');
    // Excel
    check(await page.evaluate(() => sessionsCSV().split('\r\n').length > 10), `${tag}: εξαγωγή για Excel με όλα τα σετ`);
    await page.click('#nav button[data-page="settings"]'); await wait(page);
    check(await page.$('[data-action="csv-export"]') !== null, `${tag}: κουμπί «Εξαγωγή προπονήσεων» στις Ρυθμίσεις`);
    // χωρίς μέρες στις προπονήσεις
    await page.evaluate(() => { DB.active = null; DB.workouts.forEach(w => { w.days = []; }); save(); go('today'); });
    await wait(page, 200);
    check(await page.evaluate(() => /Θα γυμναστείς σήμερα/.test(document.body.textContent) && !/ξεκουράζεσαι/.test(document.body.textContent) && !/\d+\/1 προπον/.test(document.body.textContent)), `${tag}: χωρίς μέρες: όχι «ξεκουράζεσαι», όχι «2/1»`);
    await shot(page, 'new25-3-noschedule');
    await page.click('[data-action="days-quick"]'); await wait(page);
    check(await page.$$eval('#modal .qd-row', e => e.length) === await page.evaluate(() => DB.workouts.length), `${tag}: «Βάλε μέρες» ανοίγει όλες τις προπονήσεις`);
    await page.click('#modal .qd-row >> nth=0 >> [data-action="qd-toggle"][data-d="1"]'); await wait(page);
    await page.click('#modal .qd-row >> nth=0 >> [data-action="qd-toggle"][data-d="3"]'); await wait(page);
    check(await page.evaluate(() => JSON.stringify(DB.workouts[0].days) === '[1,3]' && hasSchedule()), `${tag}: οι μέρες αποθηκεύονται αμέσως (Δευτέρα, Τετάρτη)`);
    check(await page.$('#modal .qd-row >> nth=0 >> [data-d="1"].on') !== null, `${tag}: το παράθυρο μένει ανοιχτό και δείχνει τις μέρες`);
    await shot(page, 'new25-4-days');
    await page.click('#modal [data-action="modal-close"] >> nth=-1'); await wait(page);
    check(await page.evaluate(() => !/Θα γυμναστείς σήμερα/.test(document.body.textContent)), `${tag}: μετά τις μέρες, η αρχική ξέρει αν έχεις προπόνηση`);
    check(!errors.length, `${tag}: χωρίς σφάλματα${errors.length ? ': ' + errors.join(' | ') : ''}`);
    await page.close();
  }
  // πρώτη φορά, χωρίς δεδομένα
  {
    const tag = 'πρώτη φορά';
    console.log('▶ ' + tag);
    const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(page, 300);
    check(await page.$('.setup:not(.soft)') !== null, `${tag}: ζητάει τα στοιχεία για τους στόχους`);
    check(await page.$('[data-action="web-export"]') === null, `${tag}: χωρίς δεδομένα δεν ζητάει αντίγραφο`);
    await shot(page, 'first-1-today');
    for (const pg of ['workout', 'food', 'progress', 'shop', 'settings', 'today']) { await page.click(`#nav button[data-page="${pg}"]`); await wait(page); }
    await page.click('.setup [data-action="profile-setup"]'); await wait(page);
    await page.fill('input[name="height"]', '178'); await page.fill('input[name="weight"]', '84');
    await page.click('form[data-form="profile"] button.primary'); await wait(page);
    check(await page.$('.setup:not(.soft)') === null && await page.evaluate(() => targets().kcal === 2440), `${tag}: μετά το προφίλ βγαίνουν οι στόχοι`);
    await page.click('#nav button[data-page="workout"]'); await wait(page);
    await page.click('.plan-card [data-action="workout-start"]'); await wait(page);
    await page.click('[data-action="workout-finish"]'); await wait(page);
    check(await page.$eval('#modal', m => /Κανένα σετ/.test(m.innerText)), `${tag}: προειδοποιεί όταν δεν έγινε κανένα σετ`);
    await page.click('[data-action="confirm-ok"]'); await wait(page);
    check(await page.evaluate(() => DB.active === null && DB.sessions.length === 0), `${tag}: κλείνει χωρίς να αποθηκεύσει`);
    await shot(page, 'first-2-today-ready');
    check(!errors.length, `${tag}: χωρίς σφάλματα${errors.length ? ': ' + errors.join(' | ') : ''}`);
    await page.close();
  }
  await browser.close(); server.close();
  console.log(`\n${passed} πέρασαν, ${failed} απέτυχαν`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

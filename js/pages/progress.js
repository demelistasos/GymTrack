'use strict';
// GymTrack · Πρόοδος: κιλά, μέση, δύναμη ανά άσκηση, συνέπεια

let progEx = null;

let progMode = 'max';   // Δύναμη: 'max' (μέγιστα κιλά) ή '1rm' (εκτίμηση 1 επανάληψης)
function pageProgress() {
  const body = [...DB.body].sort((a, b) => a.date.localeCompare(b.date));
  const wts = body.filter(b => b.weight).map(b => ({ x: b.date, y: b.weight }));
  const waist = body.filter(b => b.waist).map(b => ({ x: b.date, y: b.waist }));
  // Δύναμη: στη λίστα μόνο ασκήσεις με κιλά που έχουν γράφημα, δηλαδή τις έχεις κάνει με κιλά
  // σε τουλάχιστον 2 διαφορετικές μέρες. Πρώτη αυτή που έκανες πιο πρόσφατα.
  const byEx = new Map();   // id → Map(ημέρα → μέγιστα κιλά)
  for (const s of DB.sessions) for (const e of s.ex) {
    const def = exById(e.id); if (!def || def.kind !== 'weight') continue;
    const mx = Math.max(0, ...doneSets(e).map(st => progMode === '1rm' ? e1rm(st.kg, st.reps) : (num(st.kg) || 0))); if (!mx) continue;
    if (!byEx.has(e.id)) byEx.set(e.id, new Map());
    const m = byEx.get(e.id); m.set(s.date, Math.max(m.get(s.date) || 0, mx));
  }
  const weighted = [...byEx].filter(([, m]) => m.size >= 2)
    .map(([id, m]) => ({ ...exById(id), n: m.size, lastDate: [...m.keys()].sort().pop() }))
    .sort((a, b) => b.lastDate.localeCompare(a.lastDate) || a.name.localeCompare(b.name, 'el'));
  if (!progEx || !weighted.find(e => e.id === progEx)) progEx = weighted[0] ? weighted[0].id : null;
  const strength = progEx ? [...byEx.get(progEx)].sort((a, b) => a[0].localeCompare(b[0])).map(([x, y]) => ({ x, y })) : [];
  const weeks = [7, 6, 5, 4, 3, 2, 1, 0].map(n => addDays(weekStart(today()), -7 * n));
  const delta = (arr, u) => arr.length >= 2 ? (() => { const d = arr[arr.length - 1].y - arr[0].y; return `<span class="delta ${d < 0 ? 'down' : d > 0 ? 'up' : ''}">${d > 0 ? '+' : ''}${fmt(d, 1)} ${u}</span>`; })() : '';
  return `<header class="page-head"><div><p class="eyebrow">Πρόοδος</p><h1>Πώς πας</h1></div>
      <button class="btn primary" data-action="body-add">${icon('plus')} Νέα μέτρηση</button></header>
    <div class="grid two-col">
      <div class="card"><div class="card-head"><h3>Κιλά</h3>${delta(wts, 'kg')}</div>${lineChart(wts, { unit: 'kg', color: 'var(--accent)' })}</div>
      <div class="card"><div class="card-head"><h3>Μέση</h3>${delta(waist, 'cm')}</div>${lineChart(waist, { unit: 'cm', color: 'var(--protein)' })}
        <p class="muted small">Η μεζούρα δείχνει την κοιλιά καλύτερα από τη ζυγαριά.</p></div>
      <div class="card"><div class="card-head"><h3>Δύναμη</h3>
        ${weighted.length ? `<select data-field="prog-ex" aria-label="Άσκηση">${weighted.map(e => `<option value="${e.id}" ${e.id === progEx ? 'selected' : ''}>${esc(e.name.split(' (')[0])} (${e.n})</option>`).join('')}</select>` : ''}</div>
        ${weighted.length ? `<div class="seg small prog-mode">${[['max', 'Μέγιστα κιλά'], ['1rm', 'Εκτίμηση 1RM']].map(([v, l]) => `<button class="${progMode === v ? 'on' : ''}" data-action="prog-mode" data-v="${v}">${l}</button>`).join('')}</div>
          ${lineChart(strength, { unit: 'kg', color: progMode === '1rm' ? 'var(--protein)' : 'var(--kcal)' })}
          <p class="muted small">${progMode === '1rm'
            ? 'Πόσα κιλά θα σήκωνες για 1 επανάληψη, με βάση κιλά και επαναλήψεις κάθε σετ (τύπος Epley, σετ έως 12 επαναλήψεις). Ανεβαίνει και όταν κάνεις περισσότερες επαναλήψεις με τα ίδια κιλά.'
            : 'Τα περισσότερα κιλά που σήκωσες σε κάθε προπόνηση.'} Στη λίστα είναι μόνο οι ασκήσεις που έχεις κάνει με κιλά τουλάχιστον 2 φορές (σε παρένθεση πόσες).</p>`
          : `<div class="chart-empty">Θα δεις γράφημα μόλις κάνεις μια άσκηση με κιλά τουλάχιστον 2 φορές.</div>`}</div>
      ${weekSummaryCard(weekStart(today()), 'Αυτή η εβδομάδα')}
      <div class="card"><div class="card-head"><h3>Συνέπεια</h3><span class="muted small">προπονήσεις / εβδομάδα</span></div>
        ${barChart(weeks.map(w => ({ v: weekSessions(w).length, label: shortDate(w), title: `Εβδομάδα από ${shortDate(w)}` })), { goal: weekGoal() })}
        <p class="muted small">${hasSchedule() ? `Στόχος: ${weekGoal()} τη βδομάδα.` : 'Βάλε μέρες στις προπονήσεις σου για να έχεις στόχο.'} Η συνέπεια μετράει περισσότερο από όλα.</p></div>
    </div>
    <div class="card"><div class="card-head"><h3>Μετρήσεις</h3></div>
      ${body.length ? `<table class="tbl"><thead><tr><th>Ημερομηνία</th><th>Κιλά</th><th>Μέση</th><th></th></tr></thead><tbody>
        ${[...body].reverse().map(b => `<tr><td>${shortDate(b.date)} ${parseKey(b.date).getFullYear()}</td><td>${b.weight ? fmt(b.weight, 1) + ' kg' : '–'}</td><td>${b.waist ? fmt(b.waist, 1) + ' cm' : '–'}</td>
          <td class="end"><button class="icon-btn sm" data-action="body-del" data-date="${b.date}" aria-label="Διαγραφή">${icon('trash')}</button></td></tr>`).join('')}
      </tbody></table>` : '<p class="muted">Ζυγίσου μία φορά την εβδομάδα, το πρωί πριν φας, και μέτρα τη μέση στο ύψος του αφαλού.</p>'}
    </div>`;
}

function openBodyForm() {
  const last = latestBody(), k = today(), ex = DB.body.find(b => b.date === k);
  openModal('Νέα μέτρηση', `<form class="form" data-form="body">
    <label>Ημερομηνία<input name="date" type="date" value="${k}" max="${k}"></label>
    <div class="two"><label>Κιλά<input name="weight" inputmode="decimal" autofocus value="${ex && ex.weight ? ex.weight : ''}" placeholder="${last ? fmt(last.weight, 1) : 'π.χ. 82,5'}"></label>
    <label>Μέση (cm)<input name="waist" inputmode="decimal" value="${ex && ex.waist ? ex.waist : ''}" placeholder="προαιρετικό"></label></div>
    <p class="muted small">Ζυγίσου το πρωί, μετά την τουαλέτα και πριν φας. Η μέση μετριέται στο ύψος του αφαλού, χωρίς να σφίγγεις.</p>
    <div class="row end gap"><button type="button" class="btn ghost" data-action="modal-close">Άκυρο</button><button class="btn primary">Αποθήκευση</button></div></form>`);
}
function saveBody(form) {
  const f = new FormData(form);
  const date = f.get('date') || today(), weight = num(f.get('weight')), waist = num(f.get('waist'));
  if (!weight && !waist) { toast('Γράψε κιλά ή μέση.', 'bad'); return; }
  if (weight && (weight < 30 || weight > 300)) { toast('Τα κιλά δεν φαίνονται σωστά.', 'bad'); return; }
  const ex = DB.body.find(b => b.date === date);
  if (ex) { if (weight) ex.weight = weight; if (waist) ex.waist = waist; } else DB.body.push({ date, weight, waist });
  save(); closeModal(); render(); toast(`${icon('check')} Η μέτρηση αποθηκεύτηκε`);
}

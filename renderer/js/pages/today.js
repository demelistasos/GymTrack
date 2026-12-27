'use strict';
// ENYO · Σελίδα «Σήμερα» (βελτιωμένο UI)

function greeting() {
  const h = new Date().getHours();
  const name = DB.profile.name ? `, ${esc(DB.profile.name)}` : '';
  return (h < 12 ? 'Καλημέρα' : h < 18 ? 'Γεια σου' : 'Καλησπέρα') + name;
}

function pageToday() {
  const k = today();
  const t = targets(), tot = dayTotals(k);
  const ws = weekSessions(k), goalW = weekGoal();
  const trainedToday = DB.sessions.some(s => s.date === k);
  const water = DB.water[k] || 0, wg = DB.settings.waterGoal || 2;
  const w = latestBody();
  const ws0 = weekStart(k);

  // ——— Κάρτα προπόνησης ———
  let workoutCard;
  if (DB.active) {
    const done = DB.active.ex.reduce((n, e) => n + doneSets(e).length, 0);
    const all  = DB.active.ex.reduce((n, e) => n + e.sets.length, 0);
    workoutCard = `
      <div class="card hero live">
        <div class="hero-top">
          <span class="pill live-pill"><i class="dot"></i> Σε εξέλιξη</span>
          <span class="muted">${done}/${all} σετ</span>
        </div>
        <h2>Συνέχισε την προπόνηση</h2>
        <p class="muted">Ξεκίνησες στις ${new Date(DB.active.start).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' })}</p>
        <button class="btn primary lg" data-action="go" data-page="workout">
          ${icon('play')} Συνέχεια
        </button>
      </div>`;
  } else if (trainedToday) {
    const s = DB.sessions.filter(x => x.date === k).pop();
    const mins = Math.round((s.end - s.start) / 60000);
    const sets = s.ex.reduce((n, e) => n + doneSets(e).length, 0);
    workoutCard = `
      <div class="card hero done">
        <div class="hero-top">
          <span class="pill ok">${icon('check')} Ολοκληρώθηκε</span>
        </div>
        <h2>Μπράβο σήμερα</h2>
        <p class="muted">${mins} λεπτά · ${sets} σετ · ${fmt(sessionVolume(s))} kg</p>
        <button class="btn ghost" data-action="session-open" data-id="${s.id}">
          Δες λεπτομέρειες
        </button>
      </div>`;
  } else if (isTrainingDay(k)) {
    const todays = workoutsFor(k), w = todays[0];
    const items = w.items.map(itemDef);
    const names = items.filter(e => e.kind !== 'cardio').map(e => esc(shortName(e.name))).join(' · ');
    workoutCard = `
      <div class="card hero">
        <div class="hero-top">
          <span class="pill accent">${icon('workout')} Μέρα προπόνησης</span>
          <span class="muted">${items.length} ασκήσεις · ~${Math.round(items.length * 7)}′</span>
        </div>
        <h2>${esc(w.name)}</h2>
        <p class="muted hero-ex">${names}</p>
        <div class="row gap wrap">
          <button class="btn primary lg" data-action="workout-start" data-id="${w.id}">
            ${icon('play')} Ξεκίνα προπόνηση
          </button>
          ${todays.length > 1 || DB.workouts.length > 1
            ? `<button class="btn ghost" data-action="workout-choose">Άλλη</button>`
            : ''}
        </div>
      </div>`;
  } else if (!hasSchedule()) {
    // δεν έχει βάλει μέρες στις προπονήσεις: δεν λέμε «ξεκουράζεσαι», σε αφήνουμε να διαλέξεις
    workoutCard = `
      <div class="card hero">
        <div class="hero-top">
          <span class="pill accent">${icon('workout')} Προπόνηση</span>
        </div>
        <h2>Θα γυμναστείς σήμερα;</h2>
        <p class="muted">Διάλεξε ποια προπόνηση θα κάνεις. Αν βάλεις μέρες στις προπονήσεις σου, θα σου λέω κάθε μέρα αν έχεις προπόνηση ή ξεκούραση.</p>
        <div class="row gap wrap">
          <button class="btn primary lg" data-action="workout-choose">${icon('play')} Διάλεξε προπόνηση</button>
          <button class="btn ghost" data-action="days-quick">${icon('edit')} Βάλε μέρες</button>
        </div>
      </div>`;
  } else {
    const next = [1,2,3,4,5,6,7].map(n => addDays(k, n)).find(isTrainingDay);
    workoutCard = `
      <div class="card hero restday">
        <div class="hero-top">
          <span class="pill">Ξεκούραση</span>
        </div>
        <h2>Σήμερα ξεκουράζεσαι</h2>
        <p class="muted">
          ${next ? `Επόμενη προπόνηση: <b>${DAYS[parseKey(next).getDay()]}</b>. ` : ''}
          Ένα περπάτημα 30′ μετράει κι αυτό.
        </p>
        <button class="btn ghost" data-action="workout-start" data-id="">
          ${icon('play')} Θέλω να γυμναστώ πάντως
        </button>
      </div>`;
  }

  // ——— Setup προφίλ ———
  const setup = !t.ready ? `
    <div class="card setup">
      <div class="setup-ic">${icon('bolt')}</div>
      <div>
        <h3>Ας ορίσουμε τους στόχους σου</h3>
        <p class="muted">Με ύψος και κιλά υπολογίζω θερμίδες και πρωτεΐνη.</p>
      </div>
      <button class="btn primary" data-action="profile-setup">Ξεκίνα</button>
    </div>` : '';

  // ——— Διατροφή ———
  const kcalLeft = t.kcal ? t.kcal - Math.round(tot.kcal) : null;
  const nutrition = `
    <div class="card nutri">
      <div class="card-head">
        <h3>Διατροφή σήμερα</h3>
        <button class="btn small ghost" data-action="go" data-page="food">Όλα ${icon('right')}</button>
      </div>
      <div class="rings">
        ${ring(tot.kcal, t.kcal, {
          color: 'var(--kcal)',
          label: fmt(tot.kcal),
          sub: t.kcal ? `από ${fmt(t.kcal)} kcal` : 'kcal'
        })}
        ${ring(tot.p, t.p, {
          color: 'var(--protein)',
          label: fmt(tot.p) + '<small>g</small>',
          sub: t.p ? `από ${fmt(t.p)} g` : 'πρωτεΐνη'
        })}
      </div>
      <p class="center muted small nutri-msg">
        ${kcalLeft == null
          ? 'Συμπλήρωσε το προφίλ για στόχους.'
          : kcalLeft >= 0
            ? `Σου μένουν <b class="txt">${fmt(kcalLeft)} kcal</b>${t.p ? ` και <b class="txt">${fmt(Math.max(0, t.p - tot.p))} g</b> πρωτεΐνη` : ''}`
            : `Πέρασες τον στόχο κατά <b class="warn-t">${fmt(-kcalLeft)} kcal</b>`}
      </p>
      <button class="btn primary block" data-action="food-add" data-date="${k}">
        ${icon('plus')} Πρόσθεσε φαγητό
      </button>
    </div>`;

  // ——— Νερό ———
  const waterCard = `
    <div class="card water">
      <div class="card-head">
        <h3>${icon('drop', 'blue')} Νερό</h3>
        <span class="muted">${litres(water)} / ${litres(wg)}</span>
      </div>
      <div class="bar"><i style="width:${Math.min(100, water / wg * 100)}%;background:var(--blue)"></i></div>
      <div class="row gap wrap water-btns">
        <button class="icon-btn" data-action="water-step" data-n="-${WATER_STEP}" data-date="${k}" aria-label="Λιγότερο νερό">${icon('minus')}</button>
        <button class="btn small ghost" data-action="water-step" data-n="0.25" data-date="${k}">+0,25 L</button>
        <button class="btn small ghost" data-action="water-step" data-n="0.5" data-date="${k}">+0,5 L</button>
        <button class="btn small ghost" data-action="water-step" data-n="1" data-date="${k}">+1 L</button>
      </div>
    </div>`;

  // ——— Εβδομάδα ———
  const week = `
    <div class="card week">
      <div class="card-head">
        <h3>Η εβδομάδα σου</h3>
        <span class="muted">${hasSchedule() ? `${ws.length}/${goalW} προπονήσεις` : `${ws.length} ${ws.length === 1 ? 'προπόνηση' : 'προπονήσεις'}`}</span>
      </div>
      <div class="weekdays">
        ${[0,1,2,3,4,5,6].map(i => {
          const d = addDays(ws0, i);
          const dd = parseKey(d).getDay();
          const trained = DB.sessions.some(s => s.date === d);
          const planned = workoutsFor(d).length > 0;
          const cls = `wd ${trained ? 'trained' : ''} ${planned ? 'planned' : ''} ${d === k ? 'now' : ''}`;
          const inner = `<span>${DAYS_SHORT[dd]}</span><i>${trained ? icon('check') : parseKey(d).getDate()}</i>`;
          // μέρες μέχρι σήμερα: πατάς και βλέπεις ή γράφεις την προπόνηση
          return d <= k
            ? `<button class="${cls}" data-action="day-open" data-date="${d}" aria-label="${esc(longDate(d))}${trained ? ', έγινε προπόνηση' : ''}">${inner}</button>`
            : `<div class="${cls} future">${inner}</div>`;
        }).join('')}
      </div>
      <div class="mini-stats">
        <div>
          <b>${streakWeeks()}</b>
          <span>εβδομάδες στη σειρά</span>
        </div>
        <div>
          <b>${DB.sessions.length}</b>
          <span>προπονήσεις συνολικά</span>
        </div>
      </div>
    </div>`;

  // ——— Σώμα ———
  const bodyCard = `
    <div class="card body">
      <div class="card-head">
        <h3>${icon('scale')} Σώμα</h3>
        <button class="btn small ghost" data-action="body-add">${icon('plus')} Μέτρηση</button>
      </div>
      ${w
        ? `<div class="big-num">${fmt(w.weight, 1)}<small> kg</small></div>
           <p class="muted small">Τελευταία: ${shortDate(w.date)}${w.waist ? ` · μέση ${fmt(w.waist, 1)} cm` : ''}</p>
           ${bodyDelta()}`
        : `<p class="muted">Ζυγίσου μία φορά την εβδομάδα, το πρωί, και μέτρα τη μέση.</p>`}
    </div>`;

  // ——— Backup υπενθύμιση ———
  const backup = backupDue() ? `
    <div class="card setup soft">
      <div class="setup-ic">${icon('folder')}</div>
      <div>
        <h3>Ώρα για αντίγραφο</h3>
        <p class="muted">Τα δεδομένα είναι μόνο σε αυτό το κινητό.</p>
      </div>
      <button class="btn primary" data-action="web-export">Αντίγραφο</button>
    </div>` : '';

  // Κυριακή: η εβδομάδα που τελειώνει. Δευτέρα: η προηγούμενη (αν είχε προπονήσεις).
  const dow = parseKey(k).getDay();
  const summary = dow === 0 ? weekSummaryCard(ws0, 'Η εβδομάδα σου σε αριθμούς')
    : dow === 1 && weekSummary(addDays(ws0, -7)).n ? weekSummaryCard(addDays(ws0, -7), 'Η προηγούμενη εβδομάδα') : '';

  return `
    <header class="page-head">
      <div>
        <p class="eyebrow">${longDate(k)}</p>
        <h1>${greeting()}</h1>
      </div>
    </header>
    ${setup}
    <div class="grid today-grid">
      <div class="col">
        ${workoutCard}
        ${summary}
        ${week}
      </div>
      <div class="col">
        ${nutrition}
        ${waterCard}
        ${bodyCard}
      </div>
    </div>
    ${backup}`;
}

function bodyDelta() {
  const list = [...DB.body].filter(b => b.weight).sort((a, b) => a.date.localeCompare(b.date));
  if (list.length < 2) return '';
  const d = list[list.length - 1].weight - list[0].weight;
  const wl = [...DB.body].filter(b => b.waist).sort((a, b) => a.date.localeCompare(b.date));
  const dw = wl.length >= 2 ? wl[wl.length - 1].waist - wl[0].waist : null;
  const chip = (v, u) =>
    `<span class="delta ${v < 0 ? 'down' : v > 0 ? 'up' : ''}">${v > 0 ? '+' : ''}${fmt(v, 1)} ${u}</span>`;
  return `<p class="small">Από την αρχή: ${chip(d, 'kg')}${dw != null ? ` · μέση ${chip(dw, 'cm')}` : ''}</p>`;
}
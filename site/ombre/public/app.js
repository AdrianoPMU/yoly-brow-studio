/*
 * Ombré promo funnel. This file is the same for every studio: what changes per studio lives in config.js
 * (and theme.css). Flow: 4 questions -> pay the deposit online (calendar, contact, Square) or a free call
 * with the setter at a real time (time windows when there are no times). Visible old pigment = call first.
 * deposit: 0 in config.js = call-only studio (no card connected): 3 questions -> call time, never a payment.
 */
(() => {
  'use strict';
  const C = window.STUDIO;
  const $ = (id) => document.getElementById(id);
  const EN = (document.documentElement.lang || '').toLowerCase().startsWith('en');
  const L = (es, en) => (EN ? en : es);
  const KEY = C.storageKey + (EN ? '_en' : '_es');
  const LEAD_KEY = C.storageKey + '_lead'; // shared by the Spanish and English pages
  const LOCALE = EN ? 'en-US' : 'es-US';
  const API = '/api';
  const { deposit: DEPOSIT, price: PRICE, service: SERVICE, address: ADDRESS, setter: SETTER, artist: ARTIST } = C;
  const BALANCE = PRICE - DEPOSIT;
  const CALL_ONLY = !(DEPOSIT > 0);
  const SELF = SETTER === ARTIST; // she makes her own calls
  const TZ_LABEL = C.tzLabel || 'ET';
  const PRICE_NAME = L(C.priceName.es, C.priceName.en);

  const Q1_ES = '¿Puedes venir en persona al estudio en ' + C.place.es + '?';
  const Q2_ES = '¿Estás embarazada o en lactancia?';

  const QS = EN ? [
    { q: 'Can you come in person to our studio in ' + C.place.en + '?', o: [{ t: 'Yes' }, { t: 'No' }] },
    { q: 'Are you currently pregnant or breastfeeding?', o: [{ t: 'No' }, { t: 'Yes' }] },
    {
      q: C.q3 ? C.q3.en : 'Have you had microblading or semi-permanent brows before?',
      o: [
        { t: 'This is my first time' },
        { t: 'Yes — years ago, barely visible now' },
        { t: 'Yes — still visible, I need a correction or touch-up' },
      ],
    },
    {
      q: 'How would you like to get started today?',
      o: [
        { t: `Book online with a $${DEPOSIT} deposit`, s: `Pick your day & time now · $${PRICE} special ($${BALANCE} due day-of)` },
        { t: `Schedule a free 15-min call with ${SETTER} (team)`, s: 'No deposit today · we answer questions & review your case' },
      ],
    },
  ] : [
    { q: Q1_ES, o: [{ t: 'Sí' }, { t: 'No' }] },
    { q: Q2_ES, o: [{ t: 'No' }, { t: 'Sí' }] },
    {
      q: C.q3 ? C.q3.es : '¿Has tenido microblading o cejas semipermanentes antes?',
      o: [
        { t: 'Es mi primera vez' },
        { t: 'Sí, hace años y ya casi no se ve' },
        { t: 'Sí, todavía se nota — quiero corrección o retoque' },
      ],
    },
    {
      q: '¿Cómo prefieres empezar hoy?',
      o: [
        { t: `Apartar mi cita en línea con depósito de $${DEPOSIT}`, s: `Eliges día y hora ahora · precio $${PRICE}, quedan $${BALANCE} el día de tu cita` },
        { t: `Agendar llamada gratis de 15 min con ${SETTER} (equipo)`, s: 'Sin depósito hoy · resolvemos dudas y revisamos tu caso' },
      ],
    },
  ];
  if (CALL_ONLY) QS.pop(); // no "deposit or call" question

  const WINDOWS = EN
    ? ['Weekday morning', 'Weekday afternoon', 'Weekend', 'Flexible']
    : ['Mañana (entre semana)', 'Tarde (entre semana)', 'Fin de semana', 'Tengo flexibilidad'];

  const BOOK_PROC = 4;
  const CONTACT_PROC = 5;
  const PAY = 6;
  const BOOK_CALL = 7;
  const CONTACT_CALL = 8;
  const TOTAL_BARS = CALL_ONLY ? 5 : 7;

  let st = {
    a: {},
    name: '',
    phone: '',
    email: '',
    sms: false, // only ever true when she ticks the box herself
    date: '',
    min: null,
    callDate: '',
    callMin: null,
    win: null,
    preferCall: false,
    depositContact: false,
    call: null, // her booked (or requested) call: no second one in this session
    alsoBook: false, // she has a call and still chose to pay the deposit
    notify: null, // pregnant / nursing: she asked to be told later
  };
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') st = { ...st, ...raw, a: raw.a || {} };
  } catch {}
  const save = () => {
    try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch {}
  };

  function notFit() {
    if (st.a[0] === 1) return 'lejos';
    if (st.a[1] === 1) return 'salud';
    return null;
  }
  const oldPigment = () => st.a[2] === 2;
  const callPath = () => CALL_ONLY || oldPigment() || st.preferCall || st.a[3] === 1;
  const hasCallSlot = () => !!st.callDate && st.callMin != null;
  const hasProcSlot = () => !!st.date && st.min != null;

  function track(name, payload, eid) {
    try {
      if (typeof window.fbq === 'function') window.fbq('track', name, { ...payload }, { eventID: eid });
    } catch {}
  }

  function eventId(kind) {
    return C.eventPrefix + kind + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  // The server keeps at most 6 answers.
  function answersPayload() {
    const out = QS.map((q, i) => {
      const pick = i === 3 && callPath() ? 1 : st.a[i];
      const opt = q.o[pick];
      return opt ? { question: q.q, answer: opt.t } : null;
    }).filter(Boolean);
    if (callPath() && !hasCallSlot() && st.win != null) {
      out.push({ question: L('Horario preferido', 'Preferred window'), answer: WINDOWS[st.win] });
    }
    if (oldPigment()) {
      const who = SELF ? ARTIST : `${SETTER}/${ARTIST}`;
      out.push({
        question: L('Nota', 'Note'),
        answer: CALL_ONLY
          ? L(`Cejas previas — revisar foto con ${who} antes de dar cita`, `Prior brows — ${who} to review photo before booking`)
          : L(`Cejas previas — revisar foto con ${who} antes de depósito`, `Prior brows — ${who} to review photo before deposit`),
      });
    }
    return out.slice(0, 6);
  }

  // Always in Spanish: the studio and the assistant read it, and it matches the Spanish question if the app adds a rule for it.
  function notReadyAnswers() {
    return [
      { question: Q1_ES, answer: 'Sí' },
      { question: Q2_ES, answer: 'Sí' },
      { question: 'Estado', answer: 'No lista todavía (embarazo o lactancia). Pidió que le avisen más adelante. No ofrecer cita por ahora.' },
    ];
  }

  function attribution() {
    const p = new URLSearchParams(location.search);
    let a = {};
    try { a = JSON.parse(sessionStorage.getItem(KEY + '_attr') || '{}') || {}; } catch { a = {}; }
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'].forEach((k) => {
      const v = p.get(k);
      if (v) a[k] = v.slice(0, 300);
    });
    try { sessionStorage.setItem(KEY + '_attr', JSON.stringify(a)); } catch {}
    return Object.keys(a).length ? a : undefined;
  }
  attribution(); // capture UTMs on first load, before the cancelado redirect is cleaned up

  function cookie(name) {
    const m = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : undefined;
  }

  async function api(path, body) {
    let r;
    try {
      r = await fetch(API + path, {
        method: body ? 'POST' : 'GET',
        headers: body ? { 'content-type': 'application/json', accept: 'application/json' } : { accept: 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store',
      });
    } catch {
      throw new Error(L('No hay conexión. Intenta de nuevo.', 'No connection. Try again.'));
    }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new Error(data.error || L('Algo falló. Intenta de nuevo.', 'Something went wrong. Try again.'));
      err.taken = !!data.taken;
      throw err;
    }
    return data;
  }

  function contactBody(overrides = {}) {
    return {
      studio: C.studio,
      funnel: C.funnel,
      name: st.name,
      phone: st.phone,
      email: st.email || undefined,
      smsConsent: st.sms === true,
      answers: answersPayload(),
      attribution: attribution(),
      fbp: cookie('_fbp'),
      fbc: cookie('_fbc'),
      url: location.href,
      lang: EN ? 'en' : 'es',
      tz: C.tz,
      ...overrides,
    };
  }

  // { phone: { eid, tracked } }. Read again each time: the other language page may have added to it.
  let leads = {};
  function readLeads() {
    try { leads = { ...leads, ...JSON.parse(sessionStorage.getItem(LEAD_KEY) || '{}') }; } catch {}
    return leads;
  }
  function saveLeads() {
    try { sessionStorage.setItem(LEAD_KEY, JSON.stringify(leads)); } catch {}
  }

  // Saves her contact. The server and the browser send Meta the same Lead event id, once per phone in either language.
  async function saveLead() {
    const phone = st.phone.replace(/\D/g, '').slice(-10);
    const lead = readLeads()[phone] || (leads[phone] = { eid: eventId('ld'), tracked: false });
    saveLeads(); // before sending, so a retry on either page reuses the id
    await api('/funnel/lead', { ...contactBody(), eventId: lead.eid });
    if (!lead.tracked) {
      track('Lead', { content_name: SERVICE }, lead.eid);
      lead.tracked = true;
      saveLeads();
    }
    save();
  }

  /* —— DOM —— */
  const modal = $('modal');
  const steps = [...document.querySelectorAll('.qstep')];
  const qbar = $('qbar');
  qbar.innerHTML = Array.from({ length: TOTAL_BARS }, () => '<span></span>').join('');
  const bars = [...qbar.querySelectorAll('span')];

  QS.forEach((q, i) => {
    document.querySelector(`.qstep[data-i="${i}"]`).innerHTML =
      '<legend class="q-label">' + q.q + '</legend><div class="choices">' +
      q.o.map((o, j) =>
        '<label class="choice"><input type="radio" name="q' + i + '" value="' + j + '"' +
        (st.a[i] === j ? ' checked' : '') + '><span>' +
        '<span class="choice-title">' + o.t + '</span>' +
        (o.s ? '<span class="choice-sub">' + o.s + '</span>' : '') +
        '</span></label>'
      ).join('') + '</div>';
  });
  function checkRadio(i, v) {
    const r = document.querySelector(`input[name="q${i}"][value="${v}"]`);
    if (r) r.checked = true;
  }

  let at = 0; // the step on screen: 0-8, 'no' or 'done'
  let depth = 0;

  function showModal() {
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function hideModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }
  function push(state) {
    depth++;
    state.d = depth;
    history.pushState(state, '');
  }

  function showPane(which) {
    $('flow-in').hidden = which !== 'in';
    $('flow-no').hidden = which !== 'no';
    $('flow-done').hidden = which !== 'done';
    modal.querySelector('.sheet').scrollTop = 0; // a new step starts at the top, where its messages are
  }

  // Where a requested step really leads, given her answers and what she already did.
  function guard(i) {
    if (i === 'no') return notFit() ? 'no' : firstOpenStep();
    if (i === 'done') return st.call ? 'done' : firstOpenStep();
    if (i >= QS.length && notFit()) return 'no';
    if (i === BOOK_CALL || i === CONTACT_CALL) {
      if (st.call) return 'done';
      if (i === CONTACT_CALL && !hasCallSlot() && st.win == null) return BOOK_CALL;
      return i;
    }
    if (i === BOOK_PROC || i === CONTACT_PROC || i === PAY) {
      if (CALL_ONLY || oldPigment()) return guard(BOOK_CALL);
      if (i !== BOOK_PROC && !hasProcSlot()) return BOOK_PROC;
      if (i === PAY && !(st.depositContact && st.name && st.phone && st.email)) return CONTACT_PROC;
    }
    return i;
  }

  function firstOpenStep() {
    if (notFit()) return 'no';
    if (st.call && !st.alsoBook) return 'done';
    for (let i = 0; i < 3; i++) if (st.a[i] == null) return i;
    if (callPath()) {
      if (st.call) return 'done';
      if (!hasCallSlot() && st.win == null) return BOOK_CALL;
      if (!st.name || !st.phone) return CONTACT_CALL;
      return BOOK_CALL;
    }
    if (st.a[3] == null) return 3;
    return guard(PAY);
  }

  function show(requested) {
    const i = guard(requested);
    at = i;
    if (i === 'no') return showNoFit();
    if (i === 'done') return showCallDone();
    showPane('in');
    steps.forEach((s) => { s.hidden = Number(s.dataset.i) !== i; });
    const first = CALL_ONLY ? QS.length : 4; // bar of the calendar step
    const barIdx = i < QS.length ? i : (i === BOOK_PROC || i === BOOK_CALL) ? first : (i === CONTACT_PROC || i === CONTACT_CALL) ? first + 1 : first + 2;
    bars.forEach((b, j) => b.classList.toggle('on', j <= barIdx));
    $('q-back').hidden = i === 0;
    $('secure').hidden = false;
    const kicker = $('q-kicker');

    if (i < QS.length) {
      const total = st.preferCall && !CALL_ONLY ? QS.length - 1 : QS.length;
      kicker.textContent = L(`Pregunta ${i + 1} de ${total}`, `Question ${i + 1} of ${total}`);
    } else if (i === BOOK_PROC) {
      kicker.textContent = L(`Cita · Opción 1 ($${DEPOSIT})`, `Appointment · Option 1 ($${DEPOSIT})`);
      return loadProcSlots();
    } else if (i === CONTACT_PROC) {
      kicker.textContent = L('Tus datos', 'Your details');
      renderMoney();
      $('g-name').value = st.name;
      $('g-phone').value = st.phone;
      $('g-email').value = st.email;
      $('g-sms').checked = st.sms === true;
      $('g-err').textContent = '';
    } else if (i === PAY) {
      kicker.textContent = L(`Depósito · $${DEPOSIT}`, `Deposit · $${DEPOSIT}`);
      $('pay-err').textContent = '';
      resetPayButton();
      renderPaySum();
    } else if (i === BOOK_CALL) {
      kicker.textContent = L(`Llamada gratis con ${SETTER}`, `Free call with ${SETTER}`) + (CALL_ONLY ? '' : L(' · Opción 2', ' · Option 2'));
      const note = $('call-review-note');
      note.hidden = !oldPigment();
      note.textContent = CALL_ONLY
        ? L(
          `Mencionaste cejas previas. En la llamada ${SETTER} revisa tu caso antes de darte cita.`,
          `You mentioned prior brows. ${SETTER} will review your case on the call before booking your visit.`,
        )
        : L(
          `Mencionaste cejas previas. ${SETTER} te llama primero para revisar tu caso antes de cobrar depósito.`,
          `You mentioned prior brows. ${SETTER} will call to review your case and photos first, so we don’t take a deposit until it’s confirmed.`,
        );
      $('switch-to-proc').hidden = CALL_ONLY || oldPigment();
      return loadCallSlots();
    } else if (i === CONTACT_CALL) {
      kicker.textContent = L(`Confirma tu llamada con ${SETTER}`, `Confirm your call with ${SETTER}`);
      const when = callWhenText(st);
      $('call-summary').hidden = !when;
      $('call-when').textContent = when;
      $('cc-name').value = st.name;
      $('cc-phone').value = st.phone;
      $('cc-email').value = st.email;
      $('cc-sms').checked = st.sms === true;
      $('cc-err').textContent = '';
      $('call-submit').textContent = hasCallSlot()
        ? L('Confirmar mi llamada gratis', 'Confirm my free call')
        : L('Pedir mi llamada gratis', 'Request my free call');
    }
    return undefined;
  }

  function go(i) {
    const loading = show(i);
    push({ sheet: at });
    return loading;
  }

  /* —— Not a fit —— */
  function showNoFit() {
    showPane('no');
    $('secure').hidden = true;
    const reason = notFit();
    $('nofit-p').textContent = reason === 'lejos'
      ? L(
        `El tratamiento es en persona en ${ADDRESS}. Si por ahora no puedes venir, preferimos decírtelo de una vez.`,
        `This treatment is in person at ${ADDRESS}. If you can’t make it here yet, we’d rather tell you upfront.`,
      )
      : L(
        'Durante embarazo o lactancia no realizamos Ombré Powder. Cuando sea seguro para ti, aquí estaremos.',
        'We don’t perform Ombré Powder during pregnancy or breastfeeding. When it’s safe for you, we’ll be here.',
      );
    $('nofit-ig').hidden = reason !== 'lejos';
    $('notify').hidden = reason !== 'salud';
    $('notify-form').hidden = !!st.notify;
    $('notify-done').hidden = !st.notify;
    if (st.notify) $('notify-done').textContent = notifyDoneText(st.notify.sms);
    else {
      $('n-name').value = st.name;
      $('n-phone').value = st.phone;
      $('n-sms').checked = st.sms === true;
      $('n-err').textContent = '';
    }
  }

  function notifyDoneText(sms) {
    return sms
      ? L('Listo, guardamos tus datos. Te avisamos más adelante, cuando sea buen momento.', 'Done, we saved your details. We’ll reach out later, when the time is right.')
      : L('Listo, guardamos tus datos. Como no marcaste los mensajes, no te vamos a escribir por texto.', 'Done, we saved your details. Since you didn’t tick the box, we won’t text you.');
  }

  $('n-send').addEventListener('click', async () => {
    const name = $('n-name').value.trim();
    const phone = $('n-phone').value.trim();
    $('n-err').textContent = '';
    if (name.length < 2 || phone.replace(/\D/g, '').length < 10) {
      $('n-err').textContent = L('Nombre y celular de 10 dígitos.', 'Name and 10-digit mobile.');
      return;
    }
    st.name = name;
    st.phone = phone;
    st.sms = $('n-sms').checked;
    save();
    const btn = $('n-send');
    btn.disabled = true;
    try {
      // Saved as not ready. No browser Lead event: she is not a qualified lead.
      await api('/funnel/lead', contactBody({ email: undefined, answers: notReadyAnswers() }));
      st.notify = { sms: st.sms };
      save();
      if (at === 'no') showNoFit();
    } catch (err) {
      $('n-err').textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  });

  /* —— Call booked —— */
  function callWhenText(c) {
    if (c.callDate && c.callMin != null) return formatSlot(c.callDate, c.callMin) + ` (${TZ_LABEL})`;
    if (c.win != null) return L('Horario preferido: ', 'Preferred window: ') + WINDOWS[c.win];
    return '';
  }

  function showCallDone() {
    showPane('done');
    $('secure').hidden = true;
    const c = st.call;
    const first = (c.name || '').split(' ')[0] || '';
    const isSlot = c.callDate && c.callMin != null;
    $('done-title').textContent = isSlot
      ? L(`¡Listo${first ? ', ' + first : ''}! Tu llamada quedó apartada`, `All set${first ? ', ' + first : ''} · call booked`)
      : L(`¡Listo${first ? ', ' + first : ''}! Recibimos tu solicitud`, `All set${first ? ', ' + first : ''} · request received`);
    $('done-when').textContent = callWhenText(c);
    const promo = C.callPromo ? L(` (promo ${C.callPromo})`, ` (${C.callPromo} special)`) : '';
    const caller = SELF ? ARTIST : L(`${SETTER}, del equipo de ${ARTIST},`, `${SETTER} from ${ARTIST}’s team`);
    $('done-desc').textContent = isSlot
      ? L(
        `${caller} te llamará a tu celular (${c.phone}) para tu consulta gratis de 15 min${promo}.`,
        `${caller} will call you at ${c.phone} for your free 15-min consultation${promo}.`,
      )
      : L(
        `${caller} se comunicará pronto al ${c.phone} para coordinar tu llamada gratis.`,
        `${caller} will reach out to ${c.phone} soon to schedule your free consultation.`,
      );
    const answer = L('Contesta aunque no conozcas el número del estudio.', 'Please answer even if you don’t recognize the studio number.');
    $('done-fine').textContent = isSlot && c.sms ? L('Te llega confirmación por SMS. ', 'Watch for a confirmation text. ') + answer : answer;
    $('done-book').hidden = CALL_ONLY || oldPigment();
  }

  function open(preferCall) {
    // A regular button after a "call me" button: ask her again how she wants to start (unless she answered that question).
    st.preferCall = preferCall;
    save();
    showModal();
    go(firstOpenStep());
  }

  function close() {
    if (depth > 0) history.go(-depth);
    else hideModal();
  }

  window.addEventListener('popstate', (e) => {
    const s = e.state;
    if (s && s.sheet != null) {
      depth = s.d || 0;
      showModal();
      show(s.sheet);
    } else {
      depth = 0;
      hideModal();
    }
  });

  document.querySelectorAll('.js-open').forEach((btn) => {
    btn.addEventListener('click', () => open(btn.dataset.preferCall === '1'));
  });
  $('close').addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) close();
  });

  // Questions. "click" (not "change") so tapping an answer she already had still moves her forward.
  steps.slice(0, QS.length).forEach((fs, i) => {
    fs.addEventListener('click', (e) => {
      const t = e.target;
      if (!t || t.name !== 'q' + i) return;
      st.a[i] = Number(t.value);
      if (i === 3) st.preferCall = false;
      save();
      setTimeout(() => {
        if (at !== i || modal.hidden) return;
        if ((i === 0 && st.a[0] === 1) || (i === 1 && st.a[1] === 1)) { go('no'); return; }
        if (i === 2 && (CALL_ONLY || oldPigment() || st.preferCall)) { go(BOOK_CALL); return; }
        if (i === 3) { go(callPath() ? BOOK_CALL : BOOK_PROC); return; }
        go(i + 1);
      }, 170);
    });
  });

  function previousStep(i) {
    if (i === BOOK_PROC) return 3;
    if (i === BOOK_CALL) return CALL_ONLY || oldPigment() || st.preferCall ? 2 : 3;
    if (i === CONTACT_CALL) return BOOK_CALL;
    return Math.max(0, i - 1);
  }
  $('q-back').addEventListener('click', () => {
    if (depth > 1) { history.back(); return; }
    // The sheet was opened straight on this step: going back in history would close it.
    show(previousStep(at));
    history.replaceState({ sheet: at, d: depth }, '');
  });
  $('nofit-back').addEventListener('click', () => {
    show(notFit() === 'salud' ? 1 : 0);
    history.replaceState({ sheet: at, d: depth }, '');
  });
  $('done-close').addEventListener('click', close);
  $('done-book').addEventListener('click', () => {
    st.alsoBook = true;
    st.preferCall = false;
    st.a[3] = 0;
    checkRadio(3, 0);
    save();
    go(BOOK_PROC);
  });

  function switchToCall() {
    st.a[3] = 1;
    st.preferCall = true;
    checkRadio(3, 1);
    save();
    go(BOOK_CALL);
  }
  $('switch-to-call').addEventListener('click', switchToCall);
  $('empty-call').addEventListener('click', switchToCall);
  $('switch-to-proc').addEventListener('click', () => {
    st.a[3] = 0;
    st.preferCall = false;
    checkRadio(3, 0);
    save();
    go(BOOK_PROC);
  });

  /* —— Formatting —— */
  function fmtMin(m) {
    const h = Math.floor(m / 60);
    const mm = m % 60;
    return (h % 12 || 12) + ':' + String(mm).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
  }
  function noon(ymd) {
    const [y, mo, d] = ymd.split('-').map(Number);
    return new Date(Date.UTC(y, mo - 1, d, 12, 0, 0));
  }
  function formatSlot(date, min) {
    if (!date || min == null) return '';
    const label = noon(date).toLocaleDateString(LOCALE, { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
    return label + ' · ' + fmtMin(min);
  }
  function dayButtons(days, on) {
    return days.map((d) => {
      const wd = noon(d.date).toLocaleDateString(LOCALE, { weekday: 'short', timeZone: 'UTC' });
      const md = noon(d.date).toLocaleDateString(LOCALE, { month: 'short', day: 'numeric', timeZone: 'UTC' });
      return '<button type="button" class="day' + (d.date === on ? ' on' : '') + '" data-date="' + d.date + '"><b>' + wd + '</b><span>' + md + '</span></button>';
    }).join('');
  }
  function slotButtons(cal) {
    const day = cal.days.find((d) => d.date === cal.date);
    if (!day) return '';
    return day.slots.map((m) =>
      '<button type="button" class="slot' + (cal.min === m ? ' on' : '') + '" data-min="' + m + '">' + fmtMin(m) + '</button>'
    ).join('');
  }
  async function fetchDays(type) {
    const q = new URLSearchParams({ studio: C.studio, funnel: C.funnel, type });
    const data = await api('/funnel/slots?' + q.toString());
    return Array.isArray(data.days) ? data.days.filter((d) => d.slots && d.slots.length) : [];
  }
  // Keeps her saved time if it is still open; returns whether it was.
  function restore(cal, date, min) {
    const saved = cal.days.find((d) => d.date === date);
    cal.date = saved ? date : cal.days[0].date;
    const still = !!saved && saved.slots.includes(min);
    cal.min = still ? min : null;
    return still;
  }

  /* —— Appointment calendar —— */
  const cal = { days: [], date: '', min: null };
  let procLoad = 0;

  function renderProc() {
    $('days').innerHTML = dayButtons(cal.days, cal.date);
    $('slots').innerHTML = slotButtons(cal);
    $('slot-next').disabled = cal.min == null;
  }

  function procEmpty(msg) {
    $('slotmsg').textContent = st.call ? msg : msg + L(` Agenda una llamada gratis con ${SETTER} y buscamos una hora.`, ` Book a free call with ${SETTER} and we’ll find a time.`);
    $('slot-next').hidden = true;
    $('empty-call').hidden = !!st.call;
    $('switch-to-call').hidden = true;
  }

  async function loadProcSlots() {
    const load = ++procLoad;
    $('slotmsg').textContent = L('Buscando horarios…', 'Looking for times…');
    $('book-err').textContent = '';
    $('days').innerHTML = '';
    $('slots').innerHTML = '';
    $('slot-next').hidden = false;
    $('slot-next').disabled = true;
    $('empty-call').hidden = true;
    $('switch-to-call').hidden = !!st.call;
    cal.days = [];
    cal.min = null;
    try {
      const days = await fetchDays('procedure');
      if (load !== procLoad) return;
      cal.days = days;
      if (!days.length) {
        procEmpty(L('Por ahora no hay horarios en línea.', 'No openings online right now.'));
        return;
      }
      $('slotmsg').textContent = '';
      if (!restore(cal, st.date, st.min)) { st.date = ''; st.min = null; save(); }
      renderProc();
    } catch {
      if (load === procLoad) procEmpty(L('No pudimos cargar los horarios.', 'We couldn’t load the times.'));
    }
  }

  $('days').addEventListener('click', (e) => {
    const b = e.target.closest('.day');
    if (!b) return;
    cal.date = b.dataset.date;
    cal.min = null;
    renderProc();
  });
  $('slots').addEventListener('click', (e) => {
    const b = e.target.closest('.slot');
    if (!b) return;
    cal.min = Number(b.dataset.min);
    $('book-err').textContent = '';
    renderProc();
  });
  $('slot-next').addEventListener('click', () => {
    if (cal.min == null) return;
    st.date = cal.date;
    st.min = cal.min;
    save();
    go(CONTACT_PROC);
  });

  /* —— Contact and deposit —— */
  function renderMoney() {
    const rows = [
      [PRICE_NAME + ' (total)', '$' + PRICE],
      [L('Depósito hoy', 'Deposit today'), '$' + DEPOSIT],
      [L('Resto en tu cita', 'Balance at your visit'), '$' + BALANCE],
      [L('Retoque (opcional, aparte)', 'Touch-up (optional, separate)'), L(C.touchUp.es, C.touchUp.en)],
    ];
    const box = $('money');
    box.textContent = '';
    rows.forEach(([label, value]) => {
      const row = document.createElement('p');
      const a = document.createElement('span');
      const b = document.createElement('b');
      a.textContent = label;
      b.textContent = value;
      row.append(a, b);
      box.append(row);
    });
    const policy = C.policy && L(C.policy.es, C.policy.en);
    if (policy) {
      const p = document.createElement('p');
      p.className = 'policy';
      p.textContent = policy;
      box.append(p);
    }
  }

  function renderPaySum() {
    const box = $('pay-sum');
    box.textContent = '';
    [SERVICE, formatSlot(st.date, st.min), ADDRESS, st.name + ' · ' + st.phone].forEach((text, i) => {
      const p = document.createElement('p');
      const el = i === 0 ? document.createElement('b') : p;
      el.textContent = text;
      if (el !== p) p.append(el);
      box.append(p);
    });
  }

  $('flow').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (at === CONTACT_CALL) { $('call-submit').click(); return; }
    if (at !== CONTACT_PROC) return;
    const name = $('g-name').value.trim();
    const phone = $('g-phone').value.trim();
    const email = $('g-email').value.trim();
    $('g-err').textContent = '';
    if (name.length < 2) { $('g-err').textContent = L('Escribe tu nombre.', 'Enter your name.'); return; }
    if (phone.replace(/\D/g, '').length < 10) { $('g-err').textContent = L('Celular de 10 dígitos.', '10-digit mobile number.'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('g-err').textContent = L('Email válido, por favor.', 'Enter a valid email.'); return; }
    st.name = name;
    st.phone = phone;
    st.email = email;
    st.sms = $('g-sms').checked;
    save();

    const btn = $('contact-next');
    btn.disabled = true;
    const prev = btn.textContent;
    btn.textContent = L('Guardando…', 'Saving…');
    try {
      await saveLead();
      st.depositContact = true;
      save();
      if (at === CONTACT_PROC && !modal.hidden) go(PAY);
    } catch (err) {
      $('g-err').textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = prev;
    }
  });

  function resetPayButton() {
    $('pay-btn').disabled = false;
    $('pay-btn').textContent = L(`Pagar depósito con Square · $${DEPOSIT}`, `Pay deposit with Square · $${DEPOSIT}`);
  }
  // Coming back from Square with the browser's back button.
  window.addEventListener('pageshow', (e) => { if (e.persisted) resetPayButton(); });

  $('pay-btn').addEventListener('click', async () => {
    $('pay-err').textContent = '';
    if (guard(PAY) !== PAY) { go(PAY); return; }
    $('pay-btn').disabled = true;
    $('pay-btn').textContent = L('Abriendo Square…', 'Opening Square…');
    try {
      const eid = eventId('ic');
      const r = await api('/funnel/book', { ...contactBody(), type: 'procedure', date: st.date, min: st.min, eventId: eid });
      if (r.checkoutUrl) {
        track('InitiateCheckout', { content_name: SERVICE, currency: 'USD', value: DEPOSIT }, eid);
        window.location.assign(r.checkoutUrl);
        return;
      }
      if (r.thanksUrl) {
        window.location.assign(r.thanksUrl);
        return;
      }
      throw new Error(L('No se pudo abrir el pago.', 'Could not open payment.'));
    } catch (err) {
      resetPayButton();
      if (!err.taken) {
        $('pay-err').textContent = err.message;
        return;
      }
      st.date = '';
      st.min = null;
      save();
      if (at !== PAY || modal.hidden) return;
      const loading = show(BOOK_PROC);
      history.replaceState({ sheet: BOOK_PROC, d: depth }, '');
      await loading;
      if (at === BOOK_PROC) $('book-err').textContent = L('Ese horario se acaba de ocupar. Elige otro.', 'That time was just taken. Pick another one.');
    }
  });

  /* —— Call calendar —— */
  const calCall = { mode: 'slots', days: [], date: '', min: null };
  let callLoad = 0;

  function renderCall() {
    $('call-days').innerHTML = dayButtons(calCall.days, calCall.date);
    $('call-slots').innerHTML = slotButtons(calCall);
    $('call-slot-next').disabled = calCall.min == null;
  }
  function renderWindows() {
    $('call-windows').innerHTML = WINDOWS.map((w, i) =>
      '<button type="button" class="slot' + (st.win === i ? ' on' : '') + '" data-win="' + i + '">' + w + '</button>'
    ).join('');
    $('call-slot-next').disabled = st.win == null;
  }
  function callFallback() {
    calCall.mode = 'fallback';
    st.callDate = '';
    st.callMin = null;
    save();
    $('call-slot-picker').hidden = true;
    $('call-fallback').hidden = false;
    renderWindows();
  }

  async function loadCallSlots() {
    const load = ++callLoad;
    calCall.mode = 'slots';
    calCall.days = [];
    calCall.min = null;
    $('call-err').textContent = '';
    $('call-slot-picker').hidden = false;
    $('call-fallback').hidden = true;
    $('call-slotmsg').textContent = L('Buscando horarios…', 'Looking for times…');
    $('call-days').innerHTML = '';
    $('call-slots').innerHTML = '';
    $('call-slot-next').disabled = true;
    try {
      const days = await fetchDays('consult_phone');
      if (load !== callLoad) return;
      if (!days.length) { callFallback(); return; }
      calCall.days = days;
      $('call-slotmsg').textContent = '';
      st.win = null;
      if (!restore(calCall, st.callDate, st.callMin)) { st.callDate = ''; st.callMin = null; }
      save();
      renderCall();
    } catch {
      if (load === callLoad) callFallback();
    }
  }

  $('call-days').addEventListener('click', (e) => {
    const b = e.target.closest('.day');
    if (!b) return;
    calCall.date = b.dataset.date;
    calCall.min = null;
    renderCall();
  });
  $('call-slots').addEventListener('click', (e) => {
    const b = e.target.closest('.slot');
    if (!b) return;
    calCall.min = Number(b.dataset.min);
    $('call-err').textContent = '';
    renderCall();
  });
  $('call-windows').addEventListener('click', (e) => {
    const b = e.target.closest('.slot');
    if (!b) return;
    st.win = Number(b.dataset.win);
    save();
    renderWindows();
  });
  $('call-slot-next').addEventListener('click', () => {
    if (calCall.mode === 'slots') {
      if (calCall.min == null) return;
      st.callDate = calCall.date;
      st.callMin = calCall.min;
      st.win = null;
    } else if (st.win == null) {
      return;
    }
    save();
    go(CONTACT_CALL);
  });

  $('call-submit').addEventListener('click', async () => {
    if (at !== CONTACT_CALL) return;
    if (st.call) { go('done'); return; }
    const name = $('cc-name').value.trim();
    const phone = $('cc-phone').value.trim();
    const email = $('cc-email').value.trim();
    $('cc-err').textContent = '';
    if (name.length < 2) { $('cc-err').textContent = L('Escribe tu nombre.', 'Enter your name.'); return; }
    if (phone.replace(/\D/g, '').length < 10) { $('cc-err').textContent = L('Celular de 10 dígitos.', '10-digit mobile number.'); return; }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('cc-err').textContent = L('Email válido o déjalo vacío.', 'Enter a valid email or leave it blank.'); return; }
    st.name = name;
    st.phone = phone;
    st.email = email;
    st.sms = $('cc-sms').checked;
    save();

    const btn = $('call-submit');
    const prev = btn.textContent;
    btn.disabled = true;
    btn.textContent = L('Confirmando…', 'Confirming…');
    const slot = hasCallSlot();
    try {
      if (slot) {
        await saveLead().catch(() => {}); // the booking below saves her too, and shows its own error
        const eid = eventId('sc');
        await api('/funnel/book', { ...contactBody(), type: 'consult_phone', date: st.callDate, min: st.callMin, eventId: eid });
        track('Schedule', { content_name: SERVICE }, eid);
      } else {
        await saveLead();
      }
      st.call = {
        name, phone, sms: st.sms,
        callDate: slot ? st.callDate : '', callMin: slot ? st.callMin : null, win: slot ? null : st.win,
      };
      save();
      if (at === CONTACT_CALL && !modal.hidden) go('done');
    } catch (err) {
      if (!err.taken) {
        $('cc-err').textContent = err.message;
        return;
      }
      st.callDate = '';
      st.callMin = null;
      save();
      if (at !== CONTACT_CALL || modal.hidden) return;
      const loading = show(BOOK_CALL);
      history.replaceState({ sheet: BOOK_CALL, d: depth }, '');
      await loading;
      if (at === BOOK_CALL) $('call-err').textContent = L('Esa hora se acaba de ocupar. Elige otra.', 'That call time was just taken. Pick another one.');
    } finally {
      btn.disabled = false;
      btn.textContent = prev;
    }
  });

  /* —— Sticky CTA —— */
  const sticky = $('sticky');
  const heroCta = document.querySelector('.hero .js-open');
  function stickyCheck() {
    if (!heroCta || !sticky) return;
    const r = heroCta.getBoundingClientRect();
    sticky.hidden = r.bottom > 0 && r.top < window.innerHeight;
  }
  window.addEventListener('scroll', stickyCheck, { passive: true });
  stickyCheck();

  // Back from a cancelled Square checkout (the Worker sends her to ?cancelado=1).
  if (/[?&]cancelado=1\b/.test(location.search)) {
    history.replaceState(null, '', location.pathname + location.hash);
    open(false);
  }
})();

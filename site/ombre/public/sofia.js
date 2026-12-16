/*
 * Sofía on the booking and payment screens: she taps a doubt, Sofía answers. No server, no AI: the answers are fixed
 * and only say what this page (FAQ, price card, deposit policy) or Yoly's assistant profile already say (Dec 16 2026).
 * Anything we have no confirmed answer for (exact street, parking, touch-up price, other refunds) goes to a text with Sofía.
 * Shows only while #s-book or #s-pay is on screen, asleep in the corner; wakes once per visit with a ding (see wake()).
 * PostHog: sofia_open {from: fab | sleeping | wake | tease}, sofia_q.
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const root = $('sofia');
  if (!root) return;
  const EN = (document.documentElement.lang || '').toLowerCase().startsWith('en');
  const L = (es, en) => (EN ? en : es);
  const C = window.STUDIO || {};
  const PRICE = Number(C.price) || 397;
  const DEP = Number(C.deposit) || 50;
  const REST = PRICE - DEP;
  const SMS = 'sms:+18312738899';
  const SMS_TXT = '(831) 273-8899';
  // Her Google Business Profile (opens the listing, whatever street it shows).
  const MAP = 'https://www.google.com/maps/place/?q=place_id:ChIJf20A59TljYARpw-SDbxV318';
  const ph = (name, props) => { try { if (window.posthog && typeof window.posthog.capture === 'function') window.posthog.capture(name, props || {}); } catch (e) {} };

  // [id, question, answer]. Answers are plain text; {map}, {sms} and {reviews} become links.
  const QA = [
    ['dolor', L('¿Duele?', 'Does it hurt?'),
      L('La mayoría lo describe como una molestia ligera. Normalmente se usa anestesia tópica y Yoly te pregunta cómo vas durante toda la cita.',
        'Most people describe it as a light discomfort. A topical numbing cream is normally used and Yoly checks in with you throughout the visit.')],
    ['natural', L('¿Se verán naturales?', 'Will they look natural?'),
      L('Es pigmento suave en capas que realza tu ceja natural: efecto de sombra suave, cejas más llenas y definidas.\n\nLos primeros días se ven más intensas y luego se suavizan mientras sanan.',
        'It’s soft, layered pigment that enhances your natural brow: a soft shaded look, fuller and more defined.\n\nThey look darker the first few days, then soften as they heal.')],
    ['forma', L('¿Y si no me gusta la forma?', 'What if I don’t like the shape?'),
      L('Primero se hace el diseño de tus cejas. Si no te encanta el diseño, no seguimos y te devolvemos el depósito.',
        'Your brow design comes first. If you don’t love the design, we stop and refund your deposit.')],
    ['dura', L('¿Cuánto duran?', 'How long do they last?'),
      L('Normalmente de 1 a 3 años, según tu tipo de piel y tus cuidados. Después de sanar, Yoly revisa el resultado y te dice si conviene un retoque (se cobra aparte).',
        'Usually 1 to 3 years, depending on your skin type and aftercare. Once it heals, Yoly reviews the result and tells you if a touch-up makes sense (billed separately).')],
    ['pago', L('¿Cuánto pago hoy?', 'How much do I pay today?'),
      L(`Para apartar tu cita, hoy solo $${DEP}. Se descuentan del total de $${PRICE}: el día de tu cita pagas $${REST} al terminar, en efectivo, Zelle o Venmo.\n\nSi prefieres la llamada gratis con Yoly, hoy no pagas nada.`,
        `To hold your appointment, just $${DEP} today. It comes off the $${PRICE} total: you pay $${REST} at the end of your visit, by cash, Zelle or Venmo.\n\nIf you’d rather have the free call with Yoly, you pay nothing today.`)],
    ['deposito', L('¿Me devuelven el depósito?', 'Is the deposit refundable?'),
      L('Tu depósito se descuenta del total. Si no te encanta el diseño, no seguimos y te devolvemos el depósito. Para cualquier otro caso, escríbeme por texto: {sms}',
        'Your deposit comes off the total. If you don’t love the design, we stop and refund it. For anything else, text me: {sms}')],
    ['cambio', L('¿Y si necesito cambiar mi cita?', 'What if I need to reschedule?'),
      L('Puedes cambiar tu fecha una vez, avisando 48 horas antes. Escríbeme por texto y lo vemos: {sms}',
        'You can move your date once with 48 hours’ notice. Text me and we’ll sort it out: {sms}')],
    ['retoque', L('¿El retoque está incluido?', 'Is the touch-up included?'),
      L(`Los $${PRICE} son tu sesión. Después de sanar, Yoly revisa el resultado y te dice si conviene un retoque, que se cobra aparte.`,
        `The $${PRICE} is your session. Once it heals, Yoly reviews the result and tells you if a touch-up makes sense; it’s billed separately.`)],
    ['donde', L('¿Dónde están? ¿Hay parqueo?', 'Where are you? Parking?'),
      L('El estudio está en Monterey, CA. {map}\n\nPara la dirección exacta y dónde estacionarte, escríbeme por texto: {sms}',
        'The studio is in Monterey, CA. {map}\n\nFor the exact address and parking, text me: {sms}')],
    ['yoly', L('¿Quién es Yoly?', 'Who is Yoly?'),
      L('Yoly está certificada en Microblading y Powder Brows, ha atendido a más de 500 clientas y tiene 5.0 estrellas en Google. {reviews}',
        'Yoly is certified in Microblading and Powder Brows, has served 500+ clients and has a 5.0 rating on Google. {reviews}')],
    ['antes', L('Ya me hice cejas antes', 'I’ve had brows done before'),
      L('Si ya te hiciste microblading o cejas y casi no se nota, puedes apartar normal y Yoly lo revisa contigo. Si todavía se nota bastante, lo mejor es una llamada gratis de 15 min con Yoly para revisar tu caso antes de pagar nada.',
        'If you had microblading or brows done and it’s barely visible, you can book as usual and Yoly checks it with you. If it’s still quite visible, a free 15-min call with Yoly to check your case is best before paying anything.')],
    ['quien', L('¿Quién no puede hacérselo?', 'Who can’t get it done?'),
      L('Depende de tu piel y tu salud. No se hace durante embarazo o lactancia; algunos medicamentos, condiciones de salud o problemas de piel en la ceja son razón para esperar. Yoly lo revisa contigo.',
        'It depends on your skin and your health. It isn’t done during pregnancy or breastfeeding; some medications, health conditions or skin issues on the brow are a reason to wait. Yoly reviews it with you.')],
    ['cuidados', L('¿Qué cuidados lleva?', 'What’s the aftercare?'),
      L('Los primeros días las cejas se ven más intensas y luego se suavizan mientras sanan. Yoly te da las instrucciones de cuidado al terminar tu cita.',
        'For the first few days the brows look darker, then soften as they heal. Yoly gives you aftercare instructions at the end of your visit.')],
  ];

  const log = $('sof-log');
  const chips = $('sof-chips');
  const panel = $('sof-panel');
  const fab = $('sof-fab');
  const tease = $('sof-tease');
  $('sof-role').textContent = L('Asistente de Yoly · te respondo al instante', 'Yoly’s assistant · instant answers');

  const used = new Set();
  let opened = false;
  let busy = false;

  function link(href, text, ext) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    if (ext) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function bubble(kind, text) {
    const p = document.createElement('p');
    p.className = 'sof-msg ' + kind;
    text.split(/(\{map\}|\{sms\}|\{reviews\})/).forEach((part) => {
      if (part === '{map}') p.appendChild(link(MAP, L('Ver en el mapa →', 'Open the map →'), true));
      else if (part === '{sms}') p.appendChild(link(SMS, SMS_TXT));
      else if (part === '{reviews}') {
        if (!onBook()) return;
        const a = link('#resenas', L('Mira lo que dicen sus clientas →', 'See what her clients say →'));
        a.addEventListener('click', (e) => { e.preventDefault(); close(); const r = $('resenas'); if (r) r.scrollIntoView({ behavior: 'smooth' }); });
        p.appendChild(a);
      } else if (part) p.appendChild(document.createTextNode(part));
    });
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
    return p;
  }

  function onBook() { const b = $('s-book'); return !!b && !b.hidden; }

  function renderChips() {
    chips.innerHTML = '';
    QA.forEach(([id, q]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = q;
      if (used.has(id)) b.className = 'used';
      b.addEventListener('click', () => ask(id));
      chips.appendChild(b);
    });
    const other = link(SMS, L('Otra pregunta: escríbeme', 'Something else? Text me'));
    other.addEventListener('click', () => ph('sofia_q', { q: 'sms' }));
    chips.appendChild(other);
    const call = $('to-call');
    if (onBook() && call && !call.hidden) {
      const c = document.createElement('button');
      c.type = 'button';
      c.textContent = L('Prefiero una llamada gratis con Yoly', 'I’d rather have a free call with Yoly');
      c.addEventListener('click', () => { ph('sofia_q', { q: 'call' }); close(); call.click(); });
      chips.appendChild(c);
    }
    if (onBook()) {
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'go';
      go.textContent = L('Listo, quiero elegir mi horario', 'Got it, let me pick a time');
      go.addEventListener('click', () => { ph('sofia_q', { q: 'book' }); close(); const c = $('cal-box'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      chips.appendChild(go);
    }
  }

  function ask(id) {
    if (busy) return;
    const item = QA.find((x) => x[0] === id);
    if (!item) return;
    busy = true;
    used.add(id);
    ph('sofia_q', { q: id });
    bubble('me', item[1]);
    const t = bubble('bot typing', '…');
    setTimeout(() => {
      t.remove();
      bubble('bot', item[2]);
      busy = false;
      renderChips();
    }, 650);
  }

  function open(from) {
    tease.hidden = true;
    panel.hidden = false;
    fab.hidden = true;
    fab.setAttribute('aria-expanded', 'true');
    root.classList.remove('asleep');
    if (!opened) {
      opened = true;
      bubble('bot', from === 'wake'
        ? L('¡Hola! Soy Sofía, la asistente de Yoly 👋 ¿Tienes alguna duda antes de apartar? Toca tu pregunta y te respondo al momento.', 'Hi! I’m Sofía, Yoly’s assistant 👋 Any questions before you book? Tap one and I’ll answer right away.')
        : L('¡Hola! Soy Sofía, la asistente de Yoly 👋 Toca tu duda y te respondo al momento.', 'Hi! I’m Sofía, Yoly’s assistant 👋 Tap your question and I’ll answer right away.'));
    }
    renderChips();
    if (from !== 'wake') { try { $('sof-x').focus(); } catch (e) {} }
    ph('sofia_open', { from });
    try { sessionStorage.setItem('yb_sofia_seen', '1'); } catch (e) {}
  }
  function close() {
    const hadFocus = panel.contains(document.activeElement);
    panel.hidden = true;
    fab.hidden = false;
    fab.setAttribute('aria-expanded', 'false');
    if (hadFocus) { try { fab.focus(); } catch (e) {} }
  }
  fab.addEventListener('click', () => open(root.classList.contains('asleep') ? 'sleeping' : 'fab'));
  tease.addEventListener('click', () => open('tease'));
  $('sof-x').addEventListener('click', close);
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  // A soft two-note "ding" made in the browser (no file). She has already tapped on this page, so browsers allow it.
  function ding() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
      [[880, 0], [1318.5, 0.13]].forEach(([f, t]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        const at = ctx.currentTime + t;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.18, at + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.6);
        o.connect(g).connect(ctx.destination);
        o.start(at);
        o.stop(at + 0.65);
      });
      setTimeout(() => { try { ctx.close(); } catch (e) {} }, 1200);
    } catch (e) {}
  }

  // Sofía sleeps in the corner. If she stays on the calendar 20 s without picking a time (or 30 s on the payment screen
  // without paying), Sofía wakes up once per visit: a ding, and the panel opens with every question.
  const WAKE_BOOK_MS = 20000;
  const WAKE_PAY_MS = 30000;
  let wakeTimer = null;
  let wakeFor = '';
  const noTimeYet = () => { const b = $('bk-next'); return !b || b.disabled || b.hidden; };
  function wake(where) {
    wakeTimer = null;
    if (opened || root.hidden) return;
    if (where === 'book' && (!onBook() || !noTimeYet())) return;
    if (where === 'pay' && (!$('s-pay') || $('s-pay').hidden)) return;
    // Never pop up over the card form while she is typing her card (Square's fields are iframes).
    if (where === 'pay' && document.activeElement && document.activeElement.tagName === 'IFRAME') return;
    ding();
    open('wake');
  }
  function sync() {
    const book = onBook();
    const pay = !!$('s-pay') && !$('s-pay').hidden;
    const on = book || pay;
    root.hidden = !on;
    document.body.classList.toggle('sof-on', on);
    const where = book ? 'book' : pay ? 'pay' : '';
    if (where !== wakeFor) { clearTimeout(wakeTimer); wakeTimer = null; wakeFor = where; }
    if (!on) { close(); tease.hidden = true; return; }
    let seen = false;
    try { seen = sessionStorage.getItem('yb_sofia_seen') === '1'; } catch (e) {}
    if (!seen && !opened && !wakeTimer) wakeTimer = setTimeout(() => wake(where), where === 'pay' ? WAKE_PAY_MS : WAKE_BOOK_MS);
  }
  root.classList.add('asleep');
  const obs = new MutationObserver(sync);
  ['s-book', 's-pay'].forEach((id) => { const el = $(id); if (el) obs.observe(el, { attributes: true, attributeFilter: ['hidden'] }); });
  sync();
})();

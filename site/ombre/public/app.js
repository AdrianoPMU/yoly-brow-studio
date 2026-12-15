/*
 * Ombré promo funnel, v8. This file is the same for every studio: what changes per studio lives in config.js
 * (and theme.css and the HTML). Flow, one question per screen:
 *   quiz (area*, had PMU before, how it looks now*, age, near?, pregnant/nursing, how serious, free aftercare kit*)
 *   -> name, phone, email, text consent box (unticked)  = POST /funnel/lead right here, so every finisher is a lead
 *   -> booking screen: price card, month calendar, slots from /funnel/slots, results, FAQ
 *   -> procedure slot: Square deposit (POST /funnel/book 'procedure') · call slot or window: POST /funnel/book 'consult_phone'
 * * = only when it applies (more than one area in config, she had PMU before, config aftercareKit: true).
 * deposit: 0 in config.js = call-only studio (no card connected): the calendar is the free call's calendar, never a payment.
 * Visible old pigment = call first. Pregnant or nursing = stop (the server also checks that exact question).
 * Split tests: exp.js sets C.exp (object, apertura_v1: arm A = call only, arm B/C = this flow);
 * C.exp = 'preguntas_v2' (string, Jami) = arm A full quiz · arm B short quiz (no age, near or seriousness question).
 * <html data-thanks="gracias/">: after a call is booked or requested she goes to that confirmation page.
 * "You're booked": after a paid deposit this page shows its own confirmation (?gracias=1&a=&p=), and after a call too when
 * there is no data-thanks page. ?oferta=<token> (win-back text or email): an extra $ off, decided by the server.
 */
(() => {
  'use strict';
  const C = window.STUDIO;
  const $ = (id) => document.getElementById(id);
  const EN = (document.documentElement.lang || '').toLowerCase().startsWith('en');
  const L = (es, en) => (EN ? en : es);
  const T = (es, en) => ({ es, en });
  const tx = (o) => (EN ? o.en : o.es);
  const THANKS = document.documentElement.dataset.thanks || '';
  const LOCALE = EN ? 'en-US' : 'es-US';
  const API = '/api';
  const { deposit: DEPOSIT, price: PRICE, service: SERVICE, address: ADDRESS, setter: SETTER, artist: ARTIST } = C;

  // —— Split tests ——
  const EXP_OBJ = C.exp && typeof C.exp === 'object' ? C.exp : null; // exp.js: apertura_v1
  const EXP_STR = C.exp === 'preguntas_v2' ? C.exp : null;
  const CALL_ONLY = !(DEPOSIT > 0) || (!!EXP_OBJ && EXP_OBJ.arm === 'A');
  function hash32(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  }
  const VID = (() => {
    const fresh = () => Array.from({ length: 20 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
    try {
      let v = localStorage.getItem(C.eventPrefix + 'vid');
      if (!v || !/^[a-z0-9-]{8,64}$/.test(v)) { v = fresh(); localStorage.setItem(C.eventPrefix + 'vid', v); }
      return v;
    } catch { return fresh(); }
  })();
  // preguntas_v2: ?v=preguntas_v2:B forces a version for QA and is never tagged on the lead.
  const FORCED = (/(?:^|,)preguntas_v2:([AB])(?:,|$)/.exec(new URLSearchParams(location.search).get('v') || '') || [])[1] || null;
  const PARM = EXP_STR && !CALL_ONLY ? FORCED || ['A', 'B'][hash32(`${VID}:${EXP_STR}`) % 2] : null;
  const SKIP = PARM === 'B' ? ['age', 'near', 'serious'] : []; // questions the short version never asks
  if (PARM) document.documentElement.dataset.arm = PARM;
  const ARM = EXP_OBJ ? EXP_OBJ.arm : PARM;
  const tagArm = (a) => (PARM && !FORCED ? { ...(a || {}), landing: `${location.pathname}?${EXP_STR}=${PARM}` } : a);

  // —— PostHog (config.js posthog: { key, host, domain }) ——
  // Pageviews, clicks, session replay and one named event per step, so a drop-off on the booking or payment screen can be seen.
  // Only on the studio's own domain (never previews or localhost). Nothing personal is sent: typed fields are masked, the
  // name · phone line on the pay and call screens is masked, and the card fields live in Square's iframe (never recorded).
  const PH = C.posthog && C.posthog.key && C.posthog.domain ? C.posthog : null;
  const PH_ON = !!PH && (location.hostname === PH.domain || location.hostname.endsWith('.' + PH.domain));
  if (PH_ON) {
    try {
      !function(t,e){var o,n,p,r;e.__SV||(window.posthog && window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}p||((p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",p.onerror=function(){p=null},(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r));var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="Zc Kc Xc Yc ih init Rh Ah Ih Eh Lh zu Ph Nh $h Uh Wh Vh Gh Qh Zh capture getExtension Fh dr Yh calculateEventProperties Kh register register_once register_for_session unregister unregister_for_session sd Th td getFeatureFlag getFeatureFlagPayload getFeatureFlagResult getAllFeatureFlags isFeatureEnabled reloadFeatureFlags updateFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSurveysLoaded onSessionId getSurveys getActiveMatchingSurveys onActiveMatchingSurveysChanged renderSurvey displaySurvey cancelPendingSurvey canRenderSurvey canRenderSurveyAsync rd identify setPersonProperties unsetPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset od shutdown setIdentity clearIdentity get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException addExceptionStep captureLog startExceptionAutocapture stopExceptionAutocapture loadToolbar get_property getSessionProperty ed Bh createPersonProfile setInternalOrTestUser nd oh sh opt_in_capturing opt_out_capturing rh has_opted_in_capturing has_opted_out_capturing get_explicit_consent_status is_capturing clear_opt_in_out_capturing qh debug Hu Os getPageViewId captureTraceFeedback captureTraceMetric wh".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
      window.posthog.init(PH.key, {
        api_host: PH.host || 'https://us.i.posthog.com',
        person_profiles: 'identified_only', // visitors stay anonymous
        capture_pageview: true,
        capture_pageleave: true,
        autocapture: true,
        enable_heatmaps: true,
        session_recording: { maskAllInputs: true, maskTextSelector: '[data-ph-mask], #pay-sum p:last-child, #cf-phone' },
        persistence: 'localStorage+cookie',
      });
      const q = new URLSearchParams(location.search);
      const props = { studio: C.studio, funnel: C.funnel, page: location.pathname, lang: EN ? 'en' : 'es', vid: VID };
      if (ARM) props.arm = ARM;
      if (EXP_STR) props.exp = EXP_STR;
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach((k) => { const v = q.get(k); if (v && !/[{}]/.test(v)) props[k] = v.slice(0, 200); });
      window.posthog.register(props);
    } catch {}
  }
  function ph(name, props) {
    if (!PH_ON || !window.posthog || typeof window.posthog.capture !== 'function') return;
    try { window.posthog.capture(name, props || {}); } catch {}
  }

  const KEY = C.storageKey + (EN ? '_en' : '_es') + (ARM ? '_' + ARM : '');
  const LEAD_KEY = C.storageKey + '_lead'; // shared by the Spanish and English pages
  const REG = Number(C.regularPrice) > PRICE ? Number(C.regularPrice) : 0; // struck-through price ("normal")
  // Headline discount, rounded DOWN (config discountLabel); falls back to the real difference rounded down to $50
  const DISC = REG ? (Number(C.discountLabel) > 0 ? Number(C.discountLabel) : Math.floor((REG - PRICE) / 50) * 50) : 0;
  const SELF = SETTER === ARTIST; // she makes her own calls
  const TZ_LABEL = C.tzLabel || 'ET';
  const PRICE_NAME = L(C.priceName.es, C.priceName.en);

  // —— Win-back link (?oferta=<token>): the server says what it is worth, the page only shows it ——
  const URL_Q = new URLSearchParams(location.search);
  const LINK = window.LINK || {}; // the link's tokens, taken out of the address by index.html
  const OFFER_KEY = C.storageKey + '_oferta';
  // Kept on this device so a reload, or the trip to Square and back, doesn't lose it.
  const OFFER_TOKEN = (() => {
    if (!(DEPOSIT > 0)) return '';
    const ok = (t) => /^[0-9a-f-]{36}\.[\w-]{32}$/i.test(t || '');
    let t = LINK.oferta || URL_Q.get('oferta');
    try {
      if (ok(t)) localStorage.setItem(OFFER_KEY, t);
      else t = localStorage.getItem(OFFER_KEY);
    } catch {}
    return ok(t) ? t : '';
  })();
  let offer = null; // { amountCents, newPriceCents, expiresAt, ... }; null = the normal price
  const priceNow = () => (offer ? offer.newPriceCents / 100 : PRICE);
  const offerOff = () => (offer ? moneyF(offer.amountCents / 100) : '');

  // —— Quiz ——
  const AREA_DEFS = {
    cejas: { es: 'Cejas', en: 'Brows', obj: T('las cejas', 'your brows'), noun: T('cejas', 'brows') },
    delineado: { es: 'Delineado', en: 'Eyeliner', obj: T('el delineado', 'your eyeliner'), noun: T('delineado', 'eyeliner') },
    labios: { es: 'Labios', en: 'Lips', obj: T('los labios', 'your lips'), noun: T('labios', 'lips') },
  };
  // Only what the studio really does (config areas). One area = no question, she is already in the right place.
  const AREAS = (Array.isArray(C.areas) && C.areas.length ? C.areas : ['cejas']).filter((k) => AREA_DEFS[k]);
  const Q_PREG_ES = '¿Estás embarazada o en lactancia?'; // exact text: the server's stop rule matches it
  const AGES = ['18-24', '25-30', '31-36', '37-42', '43-54', '55-65', '65+'];

  let st = {
    a: {}, // question id -> option index
    name: '', phone: '', email: '',
    sms: false, // only ever true when she ticks the box herself
    leadSaved: false, // her contact was sent (POST /funnel/lead) before the calendar
    leadPending: false, // that send failed softly (network, timeout, 5xx): retried once when the booking screen loads
    date: '', min: null, callDate: '', callMin: null, win: null,
    preferCall: false,
    call: null, // her booked (or requested) call: no second one in this session
    alsoBook: false, // she has a call and still chose to pay the deposit
    notify: null, // pregnant / nursing: she asked to be told later
    hold: null, // her held time while she pays: { date, min, who, at, checkoutUrl, square } (so going back and forth never books twice)
  };
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') st = { ...st, ...raw, a: raw.a || {} };
  } catch {}
  let at = ''; // 'q:<id>' | 'contact' | 'book' | 'pay' | 'confirm' | 'no' | 'done'
  let depth = 0;
  // The server frees an unpaid hold at 45 minutes and refuses to charge a minute before: a hold is reused for 42.
  const HOLD_REUSE_MS = 42 * 60 * 1000;
  // What the payment screen needs lives ALSO in localStorage for those 42 minutes: coming back from Cash App (or any app that
  // opens this page in another tab, where sessionStorage is empty) must not lose her place or her hold. Cleared once she pays.
  const HOLD_KEY = KEY + '_hold';
  const HELD_FIELDS = ['a', 'name', 'phone', 'email', 'sms', 'leadSaved', 'date', 'min', 'preferCall', 'alsoBook', 'hold', 'offerSeen'];
  const holdAlive = (h) => !!(h && typeof h.at === 'number' && Date.now() - h.at < HOLD_REUSE_MS);
  const clearKept = () => { try { localStorage.removeItem(HOLD_KEY); } catch {} };
  // Her health answer (pregnancy / breastfeeding) is never written to localStorage. Only her other answers are kept; she can only be
  // on the payment screen if that answer was the "fit" one (No), so a restored page gets that back, never the stored answer.
  const HEALTH_ANSWERS = ['preg'];
  const keptAnswers = () => { const a = { ...(st.a || {}) }; HEALTH_ANSWERS.forEach((k) => { delete a[k]; }); return a; };
  try {
    if (!st.leadSaved) { // a fresh session (another tab, or the browser came back from another app): pick up where she was
      const kept = JSON.parse(localStorage.getItem(HOLD_KEY) || 'null');
      if (kept && kept.st && kept.st.leadSaved && typeof kept.at === 'number' && Date.now() - kept.at < HOLD_REUSE_MS) st = { ...st, ...kept.st, a: { ...(kept.st.a || {}), preg: 0 }, keptAt: kept.at };
      else if (kept) clearKept();
    }
  } catch {}
  let paidDone = false; // she paid: nothing is kept any more
  const save = () => {
    try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch {}
    try {
      if (!paidDone && st.leadSaved && st.a && st.a.preg !== 1 && (at === 'pay' || holdAlive(st.hold))) {
        // The 42 minutes count from the first time it was kept (or from the hold's own start): saving again never restarts them.
        let first = Date.now();
        try { const prev = JSON.parse(localStorage.getItem(HOLD_KEY) || 'null'); if (holdAlive(prev)) first = prev.at; } catch {}
        if (holdAlive({ at: st.keptAt })) first = st.keptAt; // leaving the payment screen clears the copy, coming back must not restart the clock
        if (st.hold && typeof st.hold.at === 'number') first = st.hold.at;
        st.keptAt = first;
        try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch {}
        const kept = Object.fromEntries(HELD_FIELDS.map((k) => [k, st[k]]));
        kept.a = keptAnswers();
        localStorage.setItem(HOLD_KEY, JSON.stringify({ at: first, st: kept }));
      } else clearKept();
    } catch {}
  };

  const areaDef = () => AREA_DEFS[AREAS[st.a.area]] || AREA_DEFS[AREAS[0]] || AREA_DEFS.cejas;
  const QS = [
    {
      id: 'area', es: '¿Qué área quieres tratar?', en: 'Which area would you like treated?',
      when: () => AREAS.length > 1,
      o: () => AREAS.map((k) => ({ t: T(AREA_DEFS[k].es, AREA_DEFS[k].en) })),
    },
    {
      id: 'before', es: '¿Te has hecho maquillaje permanente antes?', en: 'Have you had permanent makeup before?',
      o: () => [{ t: T('Sí', 'Yes') }, { t: T('No', 'No') }],
    },
    {
      id: 'pigment', es: '¿Cómo se ve ahora?', en: 'How does it look now?',
      when: () => st.a.before === 0,
      o: () => [
        { t: T('Hace años y ya casi no se ve', 'Years ago, barely visible now') },
        { t: T('Todavía se nota, quiero corrección o retoque', 'Still visible, I want a correction or touch-up') },
      ],
    },
    { id: 'age', es: '¿En qué grupo de edad estás?', en: 'Which age group are you in?', o: () => AGES.map((x) => ({ t: T(x, x) })) },
    {
      id: 'near', es: `Nuestro estudio está en ${ADDRESS}. ¿Te queda cerca?`, en: `Our studio is at ${ADDRESS}. Is that close enough for you?`,
      o: () => [{ t: T('Sí', 'Yes') }, { t: T('No', 'No') }],
    },
    {
      id: 'preg', es: Q_PREG_ES, en: 'Are you currently pregnant or breastfeeding?',
      o: () => [{ t: T('No', 'No') }, { t: T('Sí', 'Yes') }],
    },
    {
      id: 'serious', es: '', en: '',
      o: () => [{ t: T('1-2', '1-2') }, { t: T('3-6', '3-6') }, { t: T('7-9', '7-9') }, { t: T('10, ¡lo quiero ya!', '10, I want it now!') }],
    },
    {
      id: 'kit', es: '¿Quieres un kit de cuidados gratis?', en: 'Would you like a free aftercare kit?',
      when: () => C.aftercareKit === true,
      o: () => [{ t: T('Sí', 'Yes') }, { t: T('No', 'No') }],
    },
  ];
  const qById = (id) => QS.find((q) => q.id === id);
  const qText = (q) => {
    if (q.id === 'serious') return L(`Del 1 al 10, ¿qué tan en serio quieres hacerte ${areaDef().obj.es}?`, `On a scale of 1 to 10, how serious are you about getting ${areaDef().obj.en} done?`);
    return tx(q);
  };
  const activeQs = () => QS.filter((q) => (!q.when || q.when()) && !SKIP.includes(q.id));
  const isActive = (id) => activeQs().some((q) => q.id === id);

  function notFit() {
    if (st.a.near === 1 && isActive('near')) return 'lejos';
    if (st.a.preg === 1) return 'salud';
    return null;
  }
  const oldPigment = () => st.a.before === 0 && st.a.pigment === 1;
  const callPath = () => CALL_ONLY || oldPigment() || st.preferCall;
  const hasCallSlot = () => !!st.callDate && st.callMin != null;
  const hasProcSlot = () => !!st.date && st.min != null;
  const allAnswered = () => activeQs().every((q) => st.a[q.id] != null);
  const firstOpenQ = () => activeQs().find((q) => st.a[q.id] == null);

  // —— Meta Pixel ——
  // A page opened from her own link (win-back ?oferta=, or back from paying) holds the first event until the server has
  // matched the link (index.html sets PIXEL_WAIT): her first ad click cookie goes back and the pixel gets her hashed details.
  let pixelQueue = window.PIXEL_WAIT ? [] : null;
  let pixelMatched = false;
  function track(name, payload, eid) {
    if (pixelQueue) { pixelQueue.push([name, payload, eid]); return; }
    try {
      if (typeof window.fbq === 'function') window.fbq('track', name, { ...payload }, { eventID: eid });
    } catch {}
    ph('meta_' + name, { event_id: eid });
  }
  function startPixel(am) {
    if (!pixelQueue) return;
    const queued = pixelQueue;
    pixelQueue = null;
    try {
      if (am) { window.fbq('init', window.PIXEL_WAIT, am); pixelMatched = true; }
      else window.fbq('init', window.PIXEL_WAIT);
      window.fbq('track', 'PageView');
    } catch {}
    queued.forEach((e) => track(...e));
  }
  // Advanced matching for the pixel that is already on the page, once: fbq takes user data on a second init of the same id.
  function matchPixel(am) {
    if (pixelMatched || pixelQueue || !C.pixelId || !am || !Object.keys(am).length) return;
    try {
      if (typeof window.fbq === 'function') { window.fbq('init', C.pixelId, am); pixelMatched = true; }
    } catch {}
  }
  // What she typed, in Meta's format (the pixel hashes it). externalId is the server's hashed lead id.
  function contactMatching(externalId) {
    const clean = (s) => (s || '').toLowerCase().normalize('NFC').replace(/[^\p{L}]/gu, '');
    const words = String(st.name || '').trim().split(/\s+/);
    const digits = String(st.phone || '').replace(/\D/g, '').slice(-10);
    const am = {};
    const em = String(st.email || '').trim().toLowerCase();
    if (em) am.em = em;
    if (digits.length === 10) am.ph = '1' + digits;
    if (clean(words[0])) am.fn = clean(words[0]);
    if (words.length > 1 && clean(words[words.length - 1])) am.ln = clean(words[words.length - 1]);
    if (externalId) am.external_id = externalId;
    return am;
  }
  function restoreFbc(fbc) {
    if (!/^fb\.\d\.\d+\.[^;,\s]+$/.test(fbc || '') || cookie('_fbc')) return;
    try { document.cookie = '_fbc=' + fbc + '; Max-Age=7776000; Path=/; SameSite=Lax; Secure'; } catch {}
  }
  async function matchFromLink() {
    if (!pixelQueue) return;
    const paid = URL_Q.get('gracias') === '1' && (LINK.p || URL_Q.get('p'));
    const timer = setTimeout(() => startPixel(), 3000); // the events never wait longer than this
    try {
      const m = await api('/meta/match', paid ? { token: paid } : { oferta: OFFER_TOKEN });
      restoreFbc(m.fbc);
      if (pixelQueue) startPixel(m.am);
      else matchPixel(m.am);
    } catch {
      startPixel();
    }
    clearTimeout(timer);
  }
  // Schedule when her time is held. Picking another time before paying is the same booking: one a day.
  function trackSchedule(appointmentId) {
    if (!appointmentId) return;
    const k = C.eventPrefix + 'held';
    try {
      if (Date.now() - Number(localStorage.getItem(k) || 0) < 864e5) return;
      localStorage.setItem(k, String(Date.now()));
    } catch {}
    track('Schedule', { content_name: SERVICE }, 'schedule-' + appointmentId);
  }
  function eventId(kind) {
    return C.eventPrefix + kind + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  // The server keeps at most 6 answers, so they go in priority order. Always Spanish: the studio and the assistant read
  // them, and the pregnancy question has to match the server's stop rule word for word. "Near" is not sent: a "No"
  // never gets here (she is stopped), so a lead always means yes.
  function answersPayload() {
    const opt = (id) => { const q = qById(id); const o = q && q.o()[st.a[id]]; return o ? o.t.es : null; };
    const out = [];
    const add = (question, answer) => { if (answer) out.push({ question, answer }); };
    if (isActive('preg')) add(Q_PREG_ES, opt('preg'));
    if (isActive('before')) {
      const b = opt('before');
      add(QS[1].es, b === 'Sí' && isActive('pigment') && opt('pigment') ? `Sí, ${opt('pigment').charAt(0).toLowerCase()}${opt('pigment').slice(1)}` : b);
    }
    if (oldPigment()) {
      const who = SELF ? ARTIST : `${SETTER}/${ARTIST}`;
      add('Nota', CALL_ONLY
        ? `Cejas previas: revisar foto con ${who} antes de dar cita`
        : `Cejas previas: revisar foto con ${who} antes de depósito`);
    }
    if (callPath() && !hasCallSlot() && st.win != null) add('Horario preferido', WINDOWS_ES[st.win]);
    if (isActive('area')) add(QS[0].es, opt('area'));
    if (isActive('kit')) add('¿Quiere un kit de cuidados gratis?', opt('kit'));
    if (isActive('serious')) add(`Del 1 al 10, ¿qué tan en serio quiere hacerse ${areaDef().obj.es}?`, opt('serious'));
    if (isActive('age')) add('Grupo de edad', opt('age'));
    return out.slice(0, 6);
  }
  const WINDOWS_ES = ['Mañana (entre semana)', 'Tarde (entre semana)', 'Fin de semana', 'Tengo flexibilidad'];
  const WINDOWS = EN ? ['Weekday morning', 'Weekday afternoon', 'Weekend', 'Flexible'] : WINDOWS_ES;

  // Pregnant or nursing, asked to be told later: saved as "not ready", never as a lead to book.
  function notReadyAnswers() {
    return [
      { question: Q_PREG_ES, answer: 'Sí' },
      { question: 'Estado', answer: 'No lista todavía (embarazo o lactancia). Pidió que le avisen más adelante. No ofrecer cita por ahora.' },
    ];
  }

  function attribution() {
    const p = new URLSearchParams(location.search);
    let a = {};
    try { a = JSON.parse(sessionStorage.getItem(KEY + '_attr') || '{}') || {}; } catch { a = {}; }
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'ad_id', 'adset_id', 'campaign_id'].forEach((k) => {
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
    const ctl = new AbortController();
    // 15 s for the lead and the slots; /funnel/book (Square checkout, calendar) gets 45 s. C.apiTimeoutMs / C.bookTimeoutMs: test overrides.
    const limit = path.startsWith('/funnel/book') || path.startsWith('/funnel/pay') ? Number(C.bookTimeoutMs) || 45000 : Number(C.apiTimeoutMs) || 15000;
    const timer = setTimeout(() => ctl.abort(), limit);
    try {
      r = await fetch(API + path, {
        signal: ctl.signal,
        method: body ? 'POST' : 'GET',
        headers: body ? { 'content-type': 'application/json', accept: 'application/json' } : { accept: 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store',
      });
    } catch {
      const err = new Error(L('No hay conexión. Intenta de nuevo.', 'No connection. Try again.'));
      err.soft = true; // network error or timeout
      throw err;
    } finally {
      clearTimeout(timer);
    }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new Error(data.error || L('Algo falló. Intenta de nuevo.', 'Something went wrong. Try again.'));
      err.taken = !!data.taken;
      err.soft = r.status >= 500; // server trouble: not her fault, let her through
      err.status = r.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  matchFromLink();

  function contactBody(overrides = {}) {
    return {
      studio: C.studio,
      funnel: C.funnel,
      name: st.name,
      phone: st.phone,
      email: st.email || undefined,
      smsConsent: st.sms === true,
      answers: answersPayload(),
      attribution: tagArm(attribution()),
      fbp: cookie('_fbp'),
      fbc: cookie('_fbc'),
      url: location.href,
      lang: EN ? 'en' : 'es',
      tz: C.tz,
      ...((EXP_OBJ && EXP_OBJ.body) || {}),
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
    // sid: the server answers with her hashed lead id and names Schedule events after the appointment.
    const res = await api('/funnel/lead', { ...contactBody(), eventId: lead.eid, sid: true });
    matchPixel(contactMatching(res && res.xid));
    if (!lead.tracked) {
      track('Lead', { content_name: SERVICE, ...(PARM && !FORCED ? { content_category: `${EXP_STR}:${PARM}` } : {}) }, lead.eid);
      lead.tracked = true;
      saveLeads();
    }
    save();
  }

  /* —— Screens —— */
  const SCREENS = ['q', 'contact', 'book', 'pay', 'confirm', 'no', 'done'];

  function firstOpen() {
    if (notFit()) return 'no';
    if (st.call && !st.alsoBook) return 'done';
    const q = firstOpenQ();
    if (q) return 'q:' + q.id;
    if (!st.leadSaved) return 'contact';
    return 'book';
  }

  // Where a requested screen really leads, given her answers and what she already did.
  function guard(s) {
    if (s === 'no') return notFit() ? 'no' : firstOpen();
    if (s === 'done') return st.call ? 'done' : firstOpen();
    if (notFit()) return 'no';
    if (s.startsWith('q:')) return isActive(s.slice(2)) ? s : firstOpen();
    const q = firstOpenQ();
    if (q) return 'q:' + q.id;
    if (s === 'contact') return s;
    if (!st.leadSaved) return 'contact';
    if (s === 'pay') {
      if (callPath()) return 'confirm';
      return hasProcSlot() ? s : 'book';
    }
    if (s === 'confirm') {
      if (st.call) return 'done';
      if (!callPath()) return 'pay';
      return hasCallSlot() || st.win != null ? s : 'book';
    }
    return s; // book
  }

  function prevScreen(s) {
    if (s.startsWith('q:')) {
      const list = activeQs();
      const i = list.findIndex((q) => q.id === s.slice(2));
      return i > 0 ? 'q:' + list[i - 1].id : null;
    }
    if (s === 'contact') { const list = activeQs(); return 'q:' + list[list.length - 1].id; }
    if (s === 'book') return 'contact';
    if (s === 'pay' || s === 'confirm') return 'book';
    if (s === 'no') return notFit() === 'salud' ? 'q:preg' : 'q:near';
    return null;
  }

  function setPane(name) {
    SCREENS.forEach((k) => { $('s-' + k).hidden = k !== name; });
    if ($('s-ty')) $('s-ty').hidden = true;
    if ($('offer-bar')) $('offer-bar').hidden = false;
    $('head').hidden = !(name === 'q' || name === 'contact');
    $('pwrap').hidden = !(name === 'q' || name === 'contact' || name === 'book' || name === 'pay' || name === 'confirm');
    $('secure').hidden = name === 'no' || name === 'done';
    window.scrollTo(0, 0);
  }

  function setProgress(pct, label, striped) {
    $('pfill').style.width = pct + '%';
    $('plabel').textContent = label;
    $('pwrap').classList.toggle('almost', !!striped);
  }

  function show(requested) {
    const s = guard(requested);
    at = s;
    ph('promo_step', s.startsWith('q:') ? { step: 'q', question: s.slice(2) } : { step: s });
    const prev = prevScreen(s);
    $('back').hidden = !prev;
    if (s === 'no') { setPane('no'); renderNoFit(); return undefined; }
    if (s === 'done') { setPane('done'); renderDone(); return undefined; }
    if (s.startsWith('q:')) { setPane('q'); renderQ(s.slice(2)); return undefined; }
    setPane(s);
    if (s === 'contact') {
      setProgress(Math.round((activeQs().length / (activeQs().length + 1)) * 100), L('Último paso', 'Last step'));
      $('c-name').value = st.name;
      $('c-phone').value = st.phone;
      $('c-email').value = st.email;
      $('c-sms').checked = st.sms === true;
      $('c-err').textContent = '';
    } else if (s === 'book') {
      setProgress(88, L('¡Ya casi terminas…', 'You’re almost done…'), true);
      retryLead();
      return loadBook();
    } else if (s === 'pay') {
      setProgress(96, L(`Depósito · $${DEPOSIT}`, `Deposit · $${DEPOSIT}`), true);
      if (EXP_OBJ) EXP_OBJ.log('deposit_open');
      $('pay-err').textContent = '';
      renderPay();
      preparePay();
    } else if (s === 'confirm') {
      setProgress(96, L(`Confirma tu llamada con ${SETTER}`, `Confirm your call with ${SETTER}`), true);
      renderConfirm();
    }
    return undefined;
  }

  function go(s) {
    const loading = show(s);
    depth++;
    history.pushState({ s: at, d: depth }, '');
    return loading;
  }

  window.addEventListener('popstate', (e) => {
    const s = e.state && e.state.s;
    depth = (e.state && e.state.d) || 0;
    show(s || firstOpen());
  });

  $('back').addEventListener('click', () => {
    if (depth > 0) { history.back(); return; }
    // Opened straight on this screen: going back in history would leave the page.
    show(prevScreen(at));
    history.replaceState({ s: at, d: depth }, '');
  });

  /* —— Quiz —— */
  function renderQ(id) {
    const q = qById(id);
    const list = activeQs();
    const i = list.findIndex((x) => x.id === id);
    setProgress(Math.round((i / (list.length + 1)) * 100) || 4, L(`Pregunta ${i + 1} de ${list.length}`, `Question ${i + 1} of ${list.length}`));
    $('q-title').textContent = qText(q);
    const opts = q.o();
    $('q-opts').className = 'opts' + (id === 'age' ? ' two' : '') + (id === 'serious' ? ' two' : '');
    $('q-opts').innerHTML = opts.map((o, j) =>
      '<button type="button" class="opt' + (st.a[id] === j ? ' on' : '') + '" data-j="' + j + '">' + tx(o.t) + '</button>'
    ).join('');
    $('q-opts').dataset.q = id;
  }

  $('q-opts').addEventListener('click', (e) => {
    const b = e.target.closest('.opt');
    if (!b) return;
    const id = $('q-opts').dataset.q;
    if (!id || !at.startsWith('q:') || at.slice(2) !== id) return;
    st.a[id] = Number(b.dataset.j);
    if (id === 'before' && st.a.before === 1) delete st.a.pigment; // no old work: no follow-up
    if (id === 'pigment') st.preferCall = false;
    save();
    [...$('q-opts').children].forEach((x) => x.classList.toggle('on', x === b));
    setTimeout(() => {
      if (at !== 'q:' + id) return;
      if (notFit()) {
        // Already saved as a lead, then changed pregnancy to Sí: tell the CRM (same "not ready" answers as the notify form)
        if (st.leadSaved && notFit() === 'salud') api('/funnel/lead', contactBody({ answers: notReadyAnswers() })).catch(() => {});
        go('no');
        return;
      }
      const list = activeQs();
      const next = list[list.findIndex((x) => x.id === id) + 1];
      go(next ? 'q:' + next.id : 'contact');
    }, 170);
  });

  /* —— Contact (before the calendar) —— */
  $('cform').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (at !== 'contact') return;
    const name = $('c-name').value.trim();
    const phone = $('c-phone').value.trim();
    const email = $('c-email').value.trim();
    $('c-err').textContent = '';
    if (name.length < 2) { $('c-err').textContent = L('Escribe tu nombre.', 'Enter your name.'); return; }
    if (phone.replace(/\D/g, '').length < 10) { $('c-err').textContent = L('Celular de 10 dígitos.', '10-digit mobile number.'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('c-err').textContent = L('Email válido, por favor.', 'Enter a valid email.'); return; }
    st.name = name;
    st.phone = phone;
    st.email = email;
    st.sms = $('c-sms').checked;
    save();
    const btn = $('c-next');
    btn.disabled = true;
    btn.classList.add('busy');
    try {
      await saveLead();
      st.leadSaved = true;
      save();
      if (at === 'contact') go('book');
    } catch (err) {
      if (err.soft) {
        // Network error, timeout or 5xx: don't lose her. She goes on to the calendar and the lead is retried once, silently,
        // when the booking screen loads (same eventId, so the CRM lead and the Meta Lead event both recover).
        st.leadSaved = true;
        st.leadPending = true;
        save();
        if (at === 'contact') go('book');
      } else {
        $('c-err').textContent = err.message; // 4xx (bad phone, etc.): she fixes it
      }
    } finally {
      btn.disabled = false;
      btn.classList.remove('busy');
    }
  });

  /* —— Not a fit —— */
  function renderNoFit() {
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
      if (at === 'no') renderNoFit();
    } catch (err) {
      $('n-err').textContent = err.message;
    } finally {
      btn.disabled = false;
    }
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
  async function fetchDays(type) {
    const q = new URLSearchParams({ studio: C.studio, funnel: C.funnel, type });
    const data = await api('/funnel/slots?' + q.toString());
    return Array.isArray(data.days) ? data.days.filter((d) => d.slots && d.slots.length) : [];
  }

  /* —— Booking screen: price card, calendar, slots —— */
  const cal = { days: [], date: '', min: null, month: '', mode: 'proc', fallback: false };
  let bookLoad = 0;
  const bookMode = () => (callPath() ? 'call' : 'proc');
  const money = (n) => '$' + n;

  function renderPriceCard() {
    $('pc-title').textContent = offer ? L(`Tienes ${offerOff()} extra de descuento`, `You have an extra ${offerOff()} off`)
      : DISC ? L(`Reserva y ahorra ${money(DISC)}`, `Book and save ${money(DISC)}`) : L('Reserva hoy', 'Book today');
    $('pc-sub').textContent = L(`Tu precio para ${areaDef().noun.es}`, `Your price for ${areaDef().noun.en}`);
    $('pc-was').textContent = offer ? money(PRICE) : REG ? money(REG) : '';
    $('pc-was').hidden = !(offer || REG);
    $('pc-now').textContent = moneyF(priceNow());
    let tag = $('pc-tag');
    if (!offer) { if (tag) tag.remove(); } else {
      if (!tag) { tag = node('em', 'offer-tag'); tag.id = 'pc-tag'; $('pc-now').parentNode.append(tag); }
      tag.textContent = `-${offerOff()} extra`;
    }
    $('pc-note').textContent = callPath()
      ? L('Hoy no pagas nada: elige tu llamada gratis.', 'You pay nothing today: pick your free call.')
      : L(`Aparta con un depósito de ${money(DEPOSIT)}. Cuenta para tu precio, quedan ${moneyF(priceNow() - DEPOSIT)} en tu cita.`, `Hold your spot with a ${money(DEPOSIT)} deposit. It counts toward your price; ${moneyF(priceNow() - DEPOSIT)} is due at your visit.`);
  }

  function renderBookHead() {
    const call = bookMode() === 'call';
    $('bk-title').textContent = call
      ? L(`Elige día y hora para tu llamada gratis con ${SETTER}`, `Pick a day and time for your free call with ${SETTER}`)
      : L('Elige día y hora de tu cita', 'Pick a day and time for your appointment');
    $('bk-sub').textContent = call
      ? L(`Llamada de 15 min con ${SETTER}${SELF ? '' : ', del equipo de ' + ARTIST} · hora (${TZ_LABEL})`, `15-min call with ${SETTER}${SELF ? '' : ' from ' + ARTIST + '’s team'} · time zone ${TZ_LABEL}`)
      : L(`${ADDRESS} · hora (${TZ_LABEL})`, `${ADDRESS} · time zone ${TZ_LABEL}`);
    const note = $('bk-review');
    note.hidden = !oldPigment();
    note.textContent = CALL_ONLY
      ? L(`Nos dijiste que ya tienes pigmento en las cejas. En la llamada ${SETTER} revisa tu caso antes de darte cita.`, `You told us you already have pigment in your brows. ${SETTER} will review your case on the call before booking your visit.`)
      : L(`Nos dijiste que ya tienes pigmento en las cejas. ${SETTER} te llama primero para revisar tu caso antes de cobrar depósito.`, `You told us you already have pigment in your brows. ${SETTER} will call to review your case and photos first, so we don’t take a deposit until it’s confirmed.`);
    // "Prefer a call?" shows on the deposit side; "ready to book?" on the call side (never when she has to talk first)
    $('to-call').hidden = call || CALL_ONLY || !!st.call;
    $('to-call').textContent = L(`¿Prefieres hablar primero con ${SETTER}? Agendar llamada gratis →`, `Prefer to talk with ${SETTER} first? Book a free call →`);
    $('to-proc').hidden = !call || CALL_ONLY || oldPigment();
    $('to-proc').textContent = L(`¿Lista para apartar con ${money(DEPOSIT)} de depósito? Ver horarios →`, `Ready to book with a ${money(DEPOSIT)} deposit? See times →`);
    $('empty-call').textContent = L(`Agendar llamada gratis con ${SETTER}`, `Book a free call with ${SETTER}`);
    $('bk-next').textContent = call ? L('Reservar mi llamada gratis', 'Book my free call') : L(`Apartar este horario · depósito ${money(DEPOSIT)}`, `Hold this time · ${money(DEPOSIT)} deposit`);
  }

  function renderBook() {
    const day = cal.days.find((d) => d.date === cal.date);
    const months = [...new Set(cal.days.map((d) => d.date.slice(0, 7)))];
    const mi = months.indexOf(cal.month);
    const [y, m] = cal.month.split('-').map(Number);
    $('cal-title').textContent = noon(cal.month + '-01').toLocaleDateString(LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^./, (c) => c.toUpperCase()).replace(/ De /, ' de ');
    $('cal-prev').disabled = mi <= 0;
    $('cal-next').disabled = mi < 0 || mi >= months.length - 1;
    $('cal-dow').innerHTML = Array.from({ length: 7 }, (_, i) =>
      '<span>' + new Date(Date.UTC(2023, 0, 1 + i, 12)).toLocaleDateString(LOCALE, { weekday: 'short', timeZone: 'UTC' }) + '</span>').join('');
    const open = new Set(cal.days.map((d) => d.date));
    const lead = new Date(Date.UTC(y, m - 1, 1, 12)).getUTCDay();
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    let cells = '<i></i>'.repeat(lead);
    for (let d = 1; d <= dim; d++) {
      const ds = cal.month + '-' + String(d).padStart(2, '0');
      cells += open.has(ds)
        ? '<button type="button" class="cd av' + (ds === cal.date ? ' on' : '') + '" data-date="' + ds + '">' + d + '</button>'
        : '<span class="cd">' + d + '</span>';
    }
    $('cal-grid').innerHTML = cells;
    $('slots').innerHTML = day ? day.slots.map((mn) =>
      '<button type="button" class="slot' + (cal.min === mn ? ' on' : '') + '" data-min="' + mn + '">' + fmtMin(mn) + '</button>').join('') : '';
    // Procedure calendar only (never the free-call calendar). N = real open times that day from the API.
    // "Almost full" only when N <= 3 AND some other returned day has more open times (so something that day is really taken);
    // otherwise a neutral, true count.
    const n = day ? day.slots.length : 0;
    const most = Math.max(0, ...cal.days.map((d) => d.slots.length));
    const sc = $('scarcity');
    sc.hidden = !(cal.mode === 'proc' && n > 0 && n <= 3);
    if (sc.hidden) sc.textContent = '';
    else if (n < most) {
      sc.textContent = n === 1
        ? L('🔥 Este día está casi lleno, queda 1 espacio', '🔥 This day is almost full, 1 opening left')
        : L(`🔥 Este día está casi lleno, quedan ${n} espacios`, `🔥 This day is almost full, ${n} openings left`);
    } else {
      sc.textContent = n === 1
        ? L('Queda 1 espacio este día', '1 opening left this day')
        : L(`Quedan ${n} espacios este día`, `${n} openings left this day`);
    }
    $('bk-next').disabled = cal.min == null;
  }

  function renderWindows() {
    $('windows').innerHTML = WINDOWS.map((w, i) =>
      '<button type="button" class="slot' + (st.win === i ? ' on' : '') + '" data-win="' + i + '">' + w + '</button>').join('');
    $('bk-next').disabled = st.win == null;
  }

  // No times: a call asks for a window instead; a deposit offers the call.
  function noTimes(call) {
    cal.days = [];
    cal.fallback = true;
    $('cal-box').hidden = true;
    $('scarcity').hidden = true;
    if (call) {
      st.callDate = '';
      st.callMin = null;
      save();
      $('fallback').hidden = false;
      $('slotmsg').textContent = L(`Por ahora no hay horarios libres en línea. Elige cuándo te queda mejor y ${SETTER} te llama para coordinar:`, `No openings online right now. Pick what suits you best and ${SETTER} will call to arrange a time:`);
      renderWindows();
    } else {
      $('slotmsg').textContent = L('Por ahora no hay horarios en línea.', 'No openings online right now.') + (st.call ? '' : L(` Agenda una llamada gratis con ${SETTER} y buscamos una hora.`, ` Book a free call with ${SETTER} and we’ll find a time.`));
      $('bk-next').hidden = true;
      $('empty-call').hidden = !!st.call;
    }
  }

  // One silent background retry of a lead that failed softly at the contact step. Never blocks or shows an error.
  let leadRetried = false;
  function retryLead() {
    if (!st.leadPending || leadRetried) return;
    leadRetried = true;
    saveLead().then(() => { st.leadPending = false; save(); }).catch(() => {});
  }

  async function loadBook() {
    const load = ++bookLoad;
    const call = bookMode() === 'call';
    cal.mode = call ? 'call' : 'proc';
    cal.fallback = false;
    cal.days = [];
    cal.min = null;
    renderPriceCard();
    renderBookHead();
    $('book-err').textContent = '';
    $('cal-box').hidden = false;
    $('fallback').hidden = true;
    $('empty-call').hidden = true;
    $('bk-next').hidden = false;
    $('bk-next').disabled = true;
    $('scarcity').hidden = true;
    $('cal-grid').innerHTML = '';
    $('slots').innerHTML = '';
    $('slotmsg').textContent = L('Buscando horarios…', 'Looking for times…');
    try {
      const days = await fetchDays(call ? 'consult_phone' : 'procedure');
      if (load !== bookLoad) return;
      if (!days.length) { noTimes(call); return; }
      cal.days = days;
      $('slotmsg').textContent = '';
      const sd = call ? st.callDate : st.date;
      const sm = call ? st.callMin : st.min;
      const saved = days.find((d) => d.date === sd);
      cal.date = saved ? sd : days[0].date;
      cal.min = saved && saved.slots.includes(sm) ? sm : null;
      if (call) st.win = null;
      if (cal.min == null) { if (call) { st.callDate = ''; st.callMin = null; } else { st.date = ''; st.min = null; } }
      save();
      cal.month = cal.date.slice(0, 7);
      renderBook();
    } catch {
      if (load === bookLoad) noTimes(call);
    }
  }

  $('cal-grid').addEventListener('click', (e) => {
    const b = e.target.closest('.cd.av');
    if (!b) return;
    cal.date = b.dataset.date;
    cal.min = null;
    renderBook();
  });
  $('slots').addEventListener('click', (e) => {
    const b = e.target.closest('.slot');
    if (!b) return;
    cal.min = Number(b.dataset.min);
    $('book-err').textContent = '';
    renderBook();
  });
  function stepMonth(dir) {
    const months = [...new Set(cal.days.map((d) => d.date.slice(0, 7)))];
    const next = months[months.indexOf(cal.month) + dir];
    if (!next) return;
    cal.month = next;
    const inMonth = cal.days.find((d) => d.date.startsWith(next));
    cal.date = inMonth.date;
    cal.min = null;
    renderBook();
  }
  $('cal-prev').addEventListener('click', () => stepMonth(-1));
  $('cal-next').addEventListener('click', () => stepMonth(1));
  $('windows').addEventListener('click', (e) => {
    const b = e.target.closest('.slot');
    if (!b) return;
    st.win = Number(b.dataset.win);
    save();
    renderWindows();
  });

  $('bk-next').addEventListener('click', () => {
    if (at !== 'book') return;
    if (cal.mode === 'call') {
      if (cal.fallback) { if (st.win == null) return; }
      else {
        if (cal.min == null) return;
        st.callDate = cal.date;
        st.callMin = cal.min;
        st.win = null;
      }
      ph('slot_chosen', { kind: 'call', window: !!cal.fallback });
      save();
      go('confirm');
    } else {
      if (cal.min == null) return;
      st.date = cal.date;
      st.min = cal.min;
      ph('slot_chosen', { kind: 'procedure', date: cal.date });
      save();
      go('pay');
    }
  });
  function switchTo(call) {
    st.preferCall = call;
    save();
    loadBook(); // same screen, other calendar
  }
  $('to-call').addEventListener('click', () => switchTo(true));
  $('empty-call').addEventListener('click', () => switchTo(true));
  $('to-proc').addEventListener('click', () => switchTo(false));

  /* —— Deposit (Square) —— */
  function renderPay() {
    const box = $('money');
    box.textContent = '';
    const dep = depositNow();
    const rows = [
      ...(offer ? [[PRICE_NAME, money(PRICE)], [L('Descuento extra', 'Extra discount'), '-' + offerOff()], [L('Tu total', 'Your total'), moneyF(priceNow())]]
        : [[PRICE_NAME + ' (total)', money(PRICE)]]),
      [L('Depósito hoy', 'Deposit today'), moneyF(dep)],
      [L('Resto en tu cita', 'Balance at your visit'), moneyF(Math.max(0, priceNow() - dep))],
      [L('Retoque (opcional, aparte)', 'Touch-up (optional, separate)'), L(C.touchUp.es, C.touchUp.en)],
    ];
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
    const sum = $('pay-sum');
    sum.textContent = '';
    [SERVICE, formatSlot(st.date, st.min) + ` (${TZ_LABEL})`, ADDRESS, st.name + ' · ' + st.phone].forEach((text, i) => {
      const p = document.createElement('p');
      if (i === 0) { const b = document.createElement('b'); b.textContent = text; p.append(b); } else p.textContent = text;
      sum.append(p);
    });
    $('pay-deposit').textContent = moneyF(dep);
    // True in both modes: the form on this page and Square's own page (the backup) charge exactly the deposit, no tax or fees on top.
    $('pay-note').textContent = L(
      `Pagas seguro con Square: exactamente ${moneyF(dep)}, sin cargos extra. Tu horario se aparta cuando tocas Pagar y queda guardado mientras terminas.`,
      `You pay securely with Square: exactly ${moneyF(dep)}, no extra charges. Your time is held when you tap Pay and stays held while you finish.`,
    );
  }
  /* —— Deposit paid inside this page (Square Web Payments SDK) ——
   * Opening this screen only MOUNTS the form (GET /funnel/payconfig: nothing is held yet): wallets on top (Apple Pay, Google Pay,
   * Afterpay, and Cash App Pay only when config.js says cashAppPay: true), then the card form, then "Pagar $X".
   * Her time is held, and InitiateCheckout fires (browser and server), on her FIRST payment tap (POST /funnel/book, as it always
   * was). The server then charges (POST /funnel/pay) exactly the deposit it holds for her, with this studio's own Square account.
   * If the SDK can't load or start, or the server asks for it, the hosted Square link is the fallback: also exactly the deposit. */
  const SQ_SCRIPT = { production: 'https://web.squarecdn.com/v1/square.js', sandbox: 'https://sandbox.web.squarecdn.com/v1/square.js' };
  const CASH_APP = C.cashAppPay === true; // OFF until tested on a real phone (config.js: cashAppPay: true)
  const EMB = { built: false, payments: null, card: null, sdk: null, building: null, cfg: null, cfgLoaded: false, shownCents: 0 };
  let payMode = 'loading'; // 'loading' | 'card' | 'fallback' | 'retry' | 'confirming'
  let payRun = 0; // the newest prepare wins
  let paying = false;
  let pending = null; // a charge whose answer was lost or unclear: the same card token is sent again, so it is never charged twice
  let holdRun = null; // the hold being made right now (two taps share it)
  let priceUp = 0; // her new total (cents) when the offer she saw isn't on the hold

  // What she is shown: the server's deposit (payconfig, then the hold's own answer), else config.js.
  const heldCents = () => (st.hold && st.hold.square && st.hold.square.amountCents > 0 ? st.hold.square.amountCents
    : EMB.shownCents > 0 ? EMB.shownCents : DEPOSIT * 100);
  const depositNow = () => heldCents() / 100;
  const moneyF = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
  const heldMoney = () => moneyF(depositNow());
  const who = () => st.phone.replace(/\D/g, '').slice(-10) + '|' + (st.email || '').toLowerCase();
  // A charge whose answer was lost or unclear (202, a timeout, a server error): kept on the hold (and so across a reload) for a few
  // minutes after the last sign of it. While it lasts the hosted checkout is never offered, whatever an error says.
  const DOUBT_MS = 4 * 60 * 1000;
  const inDoubt = () => !!(st.hold && typeof st.hold.doubt === 'number' && Date.now() - st.hold.doubt < DOUBT_MS);
  const setDoubt = (on) => { if (!st.hold) return; if (on) st.hold.doubt = Date.now(); else delete st.hold.doubt; save(); };
  const holdFresh = () => !!(st.hold && st.hold.date === st.date && st.hold.min === st.min && st.hold.who === who() && (st.hold.oferta || '') === OFFER_TOKEN && st.hold.checkoutUrl && holdAlive(st.hold));

  function mountPayShell() {
    const box = document.createElement('div');
    box.id = 'pay-embed';
    box.hidden = true;
    box.innerHTML =
      '<div class="pay-wallets" id="pay-wallets" hidden>' +
        '<div id="pay-apple" class="wallet wallet-apple" role="button" tabindex="0" aria-label="Apple Pay" hidden></div>' +
        '<div id="pay-google" class="wallet" hidden></div>' +
        '<div id="pay-cash" class="wallet" hidden></div>' +
        '<div id="pay-after" class="wallet" hidden></div>' +
        '<p class="pay-or"><span>' + L('o paga con tarjeta', 'or pay with a card') + '</span></p>' +
      '</div>' +
      '<div id="pay-card" class="pay-card"></div>';
    $('pay-err').parentNode.insertBefore(box, $('pay-err'));
  }
  mountPayShell();

  // Trust signals under the pay button (like the competitor's "Secure, encrypted checkout · Rated 5.0"). Only true claims:
  // the page is HTTPS, card data goes straight into Square's encrypted fields (we only get a token), the server checks the
  // payment with Square before confirming, and the rating line is copied from this page's own Google line when it has one.
  function mountTrust() {
    const box = document.createElement('div');
    box.className = 'pay-trust';
    const rate = document.querySelector('.v8-rate');
    const rateTxt = rate ? rate.textContent.replace(/★/g, '').trim() : '';
    const row = (icon, txt) => '<p class="trust-row"><span class="trust-ic" aria-hidden="true">' + icon + '</span><span>' + txt + '</span></p>';
    box.innerHTML =
      row('🔒', L('<b>Pago seguro y encriptado (SSL)</b>, procesado por Square', '<b>Secure, encrypted checkout (SSL)</b>, processed by Square')) +
      row('✓', L('<b>Pago verificado al instante</b>: tu cita queda confirmada', '<b>Payment verified instantly</b>: your appointment is confirmed')) +
      row('🛡️', L('Nunca vemos ni guardamos los datos de tu tarjeta', 'We never see or store your card details')) +
      (rateTxt ? row('<span class="trust-stars">★★★★★</span>', rateTxt) : '') +
      '<p class="trust-cards" aria-label="' + L('Tarjetas aceptadas', 'Cards accepted') + '"><span>VISA</span><span>Mastercard</span><span>AMEX</span><span>Discover</span></p>';
    const btn = $('pay-btn');
    btn.parentNode.insertBefore(box, btn.nextSibling);
  }
  mountTrust();

  // One place paints the button, so a token that arrives mid-charge (Cash App) or a late "ready" can never re-enable it.
  function paintBtn() {
    const btn = $('pay-btn');
    const busy = paying || payMode === 'loading' || payMode === 'confirming';
    btn.disabled = busy;
    btn.classList.toggle('busy', busy);
    btn.textContent = paying ? L('Procesando tu pago…', 'Processing your payment…')
      : payMode === 'loading' ? L('Preparando tu pago…', 'Setting up your payment…')
      : payMode === 'confirming' ? L('Confirmando tu pago…', 'Confirming your payment…')
      : payMode === 'fallback' ? L(`Pagar depósito con Square · ${heldMoney()}`, `Pay deposit with Square · ${heldMoney()}`)
      : payMode === 'retry' ? L('Intentar otra vez', 'Try again')
      : pending ? L('Revisar mi pago', 'Check my payment')
      : L(`Pagar ${heldMoney()}`, `Pay ${heldMoney()}`);
  }
  function setPayMode(mode) {
    if (mode !== payMode) ph('pay_mode', { mode });
    payMode = mode;
    paintBtn();
    $('pay-embed').hidden = mode === 'fallback' || mode === 'retry' || !EMB.built;
  }
  function payBusy(on) {
    paying = on;
    paintBtn();
  }
  function refreshAmount() {
    if (at === 'pay') renderPay();
    paintBtn();
  }

  function loadSquare(env) {
    if (window.Square) return Promise.resolve();
    if (EMB.sdk) return EMB.sdk;
    EMB.sdk = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      const timer = setTimeout(() => { EMB.sdk = null; reject(new Error('sdk timeout')); }, 12000);
      el.src = SQ_SCRIPT[env === 'sandbox' ? 'sandbox' : 'production'];
      el.async = true;
      el.onload = () => { clearTimeout(timer); window.Square ? resolve() : (EMB.sdk = null, reject(new Error('sdk missing'))); };
      el.onerror = () => { clearTimeout(timer); EMB.sdk = null; reject(new Error('sdk blocked')); };
      document.head.appendChild(el);
    });
    return EMB.sdk;
  }

  // Her details from the contact step, for the card's risk check and for Afterpay (it needs a buyer and billing details).
  // One name only: the surname stays empty (never the same word twice).
  function buyerInfo() {
    const parts = (st.name || '').trim().split(/\s+/).filter(Boolean);
    const digits = st.phone.replace(/\D/g, '').slice(-10);
    return {
      givenName: parts[0] || '', familyName: parts.slice(1).join(' '),
      email: st.email || '', phone: digits.length === 10 ? '+1' + digits : '', countryCode: 'US',
    };
  }
  function cardStyle() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n, d) => cs.getPropertyValue(n).trim() || d;
    const ink = v('--ink', '#111'), line = v('--line', '#D9D2C8'), rose = v('--rose', '#9E6356'), muted = v('--muted', '#4A4A4A');
    // Square's card iframe only takes web-safe font names (no Inter, no quoted names), or attach() throws InvalidStylesError.
    const font = 'Helvetica, Arial, sans-serif';
    return {
      '.input-container': { borderColor: line, borderRadius: '8px' },
      '.input-container.is-focus': { borderColor: rose },
      '.input-container.is-error': { borderColor: '#B42318' },
      '.message-text': { color: muted },
      '.message-icon': { color: muted },
      '.message-text.is-error': { color: '#B42318' },
      '.message-icon.is-error': { color: '#B42318' },
      input: { backgroundColor: '#FFFFFF', color: ink, fontFamily: font, fontSize: '16px' },
      'input::placeholder': { color: '#8A8580' },
      'input.is-error': { color: '#B42318' },
    };
  }

  // Builds the SDK once per page: the card (required) and each wallet that is available (optional).
  function buildEmbedded(sq) {
    if (EMB.built) return Promise.resolve();
    if (EMB.building) return EMB.building;
    EMB.building = (async () => {
      await loadSquare(sq.env);
      const payments = window.Square.payments(sq.applicationId, sq.locationId);
      EMB.payments = payments;
      $('pay-embed').hidden = false;
      EMB.card = await payments.card({ style: cardStyle() });
      await EMB.card.attach('#pay-card');
      EMB.built = true;
      const total = { amount: (sq.amountCents / 100).toFixed(2), label: L('Depósito', 'Deposit') };
      const req = (extra) => payments.paymentRequest({ countryCode: 'US', currencyCode: 'USD', total, ...(extra || {}) });
      const reveal = (id) => { $(id).hidden = false; $('pay-wallets').hidden = false; };
      await Promise.all([
        (async () => { // Apple Pay: Safari with a card in Wallet, and only on a domain registered with Square
          const ap = await payments.applePay(req());
          reveal('pay-apple');
          const go = (e) => { e.preventDefault(); walletPay(ap); };
          $('pay-apple').addEventListener('click', go);
          $('pay-apple').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(e); });
        })(),
        (async () => {
          const gp = await payments.googlePay(req());
          await gp.attach('#pay-google', { buttonColor: 'black', buttonSizeMode: 'fill', buttonType: 'pay' });
          reveal('pay-google');
          $('pay-google').addEventListener('click', () => walletPay(gp));
        })(),
        (async () => {
          if (!CASH_APP) return; // off by default: not shown, not built
          // Cash App Pay returns her to this page on a phone: the page opens straight on the payment (?pago=cashapp), her hold
          // is kept in localStorage, and the SDK finishes the payment.
          const ca = await payments.cashAppPay(req(), { redirectURL: location.origin + location.pathname + '?pago=cashapp' });
          await ca.attach('#pay-cash', { shape: 'semiround', width: 'full' });
          reveal('pay-cash');
          ca.addEventListener('ontokenization', (ev) => cashToken(ev.detail || {}));
        })(),
        (async () => { // Afterpay: needs the buyer and billing details, filled from the contact step
          const b = buyerInfo();
          const apReq = req({ requestShippingContact: true, billingContact: b, shippingContact: b });
          apReq.addEventListener('afterpay_shippingaddresschanged', () => ({
            shippingOptions: [{ id: 'sin-envio', label: L('Sin envío', 'No shipping'), amount: '0.00', total }],
          }));
          const af = await payments.afterpayClearpay(apReq);
          await af.attach('#pay-after');
          reveal('pay-after');
          $('pay-after').addEventListener('click', () => walletPay(af));
        })(),
      ].map((p) => p.catch(() => null))); // a wallet that is not available here is simply not shown
    })().finally(() => { EMB.building = null; });
    return EMB.building;
  }

  function showPayError(msg, info) {
    if (msg) ph('pay_error', { message: String(msg).slice(0, 200), info: !!info, mode: payMode });
    const el = $('pay-err');
    el.textContent = msg || '';
    el.classList.toggle('info', !!info);
  }

  // The hosted Square page: how it always worked. Used when the SDK can't start or the server asks for it.
  // It charges exactly the same deposit (no tax on top), so the page can say so in both modes.
  function useFallback(msg) {
    // A charge whose answer we never got may have gone through: the hosted link would take a second payment. Never offered then.
    if (inDoubt()) { showPayError(tx(WAIT_MSG), true); payBusy(false); setPayMode('retry'); return; }
    if (msg) showPayError(msg);
    setPayMode('fallback');
  }
  const FALLBACK_MSG = () => L(`No pudimos abrir el pago aquí. Puedes pagar los mismos ${heldMoney()}, sin cargos extra, en la página segura de Square.`, `We could not open the payment here. You can pay the same ${heldMoney()}, no extra charges, on Square’s secure page.`);

  // Her time is held (and InitiateCheckout fires, browser and server) here, on her first payment tap: never when the screen opens.
  async function holdTime() {
    const eid = eventId('ic');
    // Her earlier unpaid hold (another time, other contact details) is released by the server when this one is made.
    // ownThanks: this page shows its own confirmation, so Square's page may send her back here.
    const r = await api('/funnel/book', { ...contactBody(), type: 'procedure', date: st.date, min: st.min, eventId: eid, ownThanks: true, sid: true, ...(OFFER_TOKEN ? { oferta: OFFER_TOKEN } : {}) });
    if (!r.checkoutUrl) {
      if (r.thanksUrl) { window.location.assign(r.thanksUrl); return 'redirected'; }
      throw new Error(L('No se pudo abrir el pago.', 'Could not open payment.'));
    }
    matchPixel(contactMatching()); // a reload skips the form: still matched
    track('InitiateCheckout', { content_name: SERVICE, currency: 'USD', value: r.square && r.square.amountCents > 0 ? r.square.amountCents / 100 : DEPOSIT }, eid);
    trackSchedule(r.appointmentId);
    st.hold = { date: st.date, min: st.min, who: who(), oferta: OFFER_TOKEN, at: Date.now(), checkoutUrl: r.checkoutUrl, square: r.square || null, appointmentId: r.appointmentId || '' };
    // The server decides: a link that ran out, was used or belongs to another number books at the normal price.
    // If she was shown the offer's price, this tap must not charge: offerGone() tells her the new total first.
    const total = r.totalCents > 0 ? r.totalCents : Math.round(PRICE * 100);
    priceUp = !r.winback && st.offerSeen && total > st.offerSeen ? total : 0;
    if (priceUp) st.offerSeen = 0;
    save();
    if (offer && !r.winback) setOffer(null);
    else if (!offer && r.winback) loadOffer();
    return st.hold;
  }
  // The hold she has, or a new one. Two taps at once share one call. Returns the hold, 'redirected', or null (an error was shown).
  async function ensureHold() {
    if (holdFresh()) return st.hold;
    if (!holdRun) holdRun = holdTime().finally(() => { holdRun = null; });
    try {
      return await holdRun;
    } catch (err) {
      if (err.taken) { await backToCalendar(L('Ese horario se acaba de ocupar. Elige otro.', 'That time was just taken. Pick another one.')); return null; }
      showPayError(err.message, !!(err.data && err.data.unconfirmed));
      return null;
    }
  }
  // The server held her time but gave no payment form data (her Square isn't ready): the backup link, before any card is used.
  function noSquare(h) {
    if (h.square && h.square.paymentId) return false;
    useFallback(L(`No pudimos abrir el pago aquí. Puedes pagar los mismos ${heldMoney()}, sin cargos extra, en la página segura de Square.`, `We could not open the payment here. You can pay the same ${heldMoney()}, no extra charges, on Square’s secure page.`));
    return true;
  }
  // The offer ran out between the screen and the tap: she reads the new total and decides. true = stop, nothing is charged.
  function offerGone() {
    if (!priceUp) return false;
    const total = moneyF(priceUp / 100);
    priceUp = 0;
    showPayError(L(`Tu total es ${total}. Toca Pagar para apartar.`, `Your total is ${total}. Tap Pay to book.`), true);
    return true;
  }
  // The server's own amount for her payment can differ from what the form showed (a code, a price test): she sees it before any
  // charge. The wallets were mounted with the old total, so they are hidden for this payment: the card form shows the new amount.
  function amountChanged(h) {
    const c = h.square && h.square.amountCents;
    if (!(c > 0)) return false;
    const shown = EMB.shownCents || DEPOSIT * 100;
    if (c === shown) return false;
    EMB.shownCents = c;
    $('pay-wallets').hidden = true;
    refreshAmount();
    showPayError(L(`El depósito de tu cita es ${heldMoney()}. Revisa el monto y toca Pagar otra vez.`, `The deposit for your booking is ${heldMoney()}. Check the amount and tap Pay again.`));
    return true;
  }

  // The SDK data (public ids and the deposit) without holding anything.
  async function sdkConfig() {
    if (EMB.cfgLoaded) return EMB.cfg;
    const r = await api('/funnel/payconfig?studio=' + encodeURIComponent(C.studio) + '&funnel=' + encodeURIComponent(C.funnel));
    EMB.cfg = r && r.square && r.square.applicationId && r.square.locationId ? r.square : null;
    EMB.cfgLoaded = true;
    if (EMB.cfg && EMB.cfg.amountCents > 0) EMB.shownCents = EMB.cfg.amountCents;
    return EMB.cfg;
  }

  async function preparePay() {
    const run = ++payRun;
    showPayError('');
    if (CALL_ONLY || guard('pay') !== 'pay') return;
    save(); // she is on the payment screen: kept for the trip to another app and back
    setPayMode('loading');
    try {
      const sq = await sdkConfig();
      if (run !== payRun || at !== 'pay') return;
      if (!sq) { refreshAmount(); useFallback(); return; }
      refreshAmount();
      try { await buildEmbedded(sq); } catch { useFallback(); return; }
      if (run !== payRun || at !== 'pay') return;
      setPayMode('card');
    } catch (err) {
      if (run !== payRun) return;
      // /payconfig failed or timed out (or the form could not start): the backup link is the way, not a lone "try again".
      useFallback(FALLBACK_MSG());
    }
  }

  async function backToCalendar(msg) {
    st.date = '';
    st.min = null;
    st.hold = null;
    pending = null;
    payBusy(false);
    save();
    if (at !== 'pay') return;
    const loading = show('book');
    history.replaceState({ s: 'book', d: depth }, '');
    await loading;
    if (at === 'book') $('book-err').textContent = msg;
  }

  // Square tokenizes the card or the wallet; the server charges. The amount is never sent: the server reads it from its own payment.
  // The hold is started in the same tap (Apple Pay must tokenize inside the tap itself) and awaited once the token is there.
  async function walletPay(source) {
    if (paying || payMode !== 'card') return;
    if (pending) { resubmit(); return; }
    payBusy(true);
    showPayError('');
    const holdP = ensureHold();
    let tr;
    try { tr = await source.tokenize(); } catch { tr = { status: 'Error' }; }
    if (!tr || tr.status !== 'OK') {
      await holdP;
      payBusy(false);
      if (tr && tr.status !== 'Cancel' && tr.status !== 'Abort') showPayError(L('No se pudo completar con ese método. Prueba con tarjeta.', 'That payment method could not finish. Try a card.'));
      return;
    }
    await payWithToken(holdP, tr.token);
  }

  async function cardPay() {
    if (paying || payMode !== 'card' || !EMB.card) return;
    if (pending) { resubmit(); return; }
    payBusy(true);
    showPayError('');
    const h = await ensureHold();
    if (!h || h === 'redirected') { payBusy(false); return; }
    if (offerGone() || noSquare(h) || amountChanged(h)) { payBusy(false); return; }
    let tr;
    try {
      tr = await EMB.card.tokenize({
        amount: (heldCents() / 100).toFixed(2), currencyCode: 'USD', intent: 'CHARGE', customerInitiated: true, sellerKeyedIn: false,
        billingContact: buyerInfo(),
      });
    } catch { tr = { status: 'Error' }; }
    if (!tr || tr.status !== 'OK') {
      payBusy(false);
      showPayError(L('Revisa los datos de tu tarjeta e intenta otra vez.', 'Check your card details and try again.'));
      return;
    }
    await chargeToken(tr.token);
  }

  // A wallet token is ready: the hold (started with the tap) must be there and the amount unchanged before anything is charged.
  async function payWithToken(holdP, token) {
    const h = await holdP;
    if (!h || h === 'redirected') { payBusy(false); return; }
    if (offerGone() || noSquare(h) || amountChanged(h)) { payBusy(false); return; }
    await chargeToken(token);
  }
  // Cash App Pay (only when enabled): its token arrives on its own, after the phone round trip.
  async function cashToken(d) {
    if (d.tokenResult && d.tokenResult.status === 'OK') {
      if (!paying) payBusy(true);
      showPayError('');
      await payWithToken(ensureHold(), d.tokenResult.token);
    } else if (d.error) showPayError(L('No pudimos completar el pago con Cash App. Prueba con tarjeta.', 'We could not finish the Cash App payment. Try a card.'));
  }

  function resubmit() { if (pending) { payBusy(true); chargeToken(pending.sourceId); } }

  // Square did not give a clear answer: the money may have moved. She is told so, never "done", and the page checks the payment
  // for a while (the same check the thank-you page makes). The same card token is the only one that can be resent.
  const WAIT_MSG = T('Estamos confirmando tu pago con el banco, no pagues otra vez. Te escribimos en cuanto quede.', 'We are confirming your payment with the bank, do not pay again. We will text you as soon as it clears.');
  let confirmRun = 0;
  function waitForPayment(thanksUrl, serverMsg) {
    const run = ++confirmRun;
    showPayError(serverMsg || tx(WAIT_MSG), true);
    payBusy(false);
    let q = null;
    try { q = new URL(thanksUrl, location.href).searchParams; } catch {}
    if (!q || !q.get('a') || !q.get('p')) { setPayMode('card'); return; }
    setPayMode('confirming');
    const every = Number(C.confirmPollMs) || 5000;
    let n = 0;
    const tick = async () => {
      if (run !== confirmRun || at !== 'pay') return;
      n++;
      try {
        const r = await api('/funnel/confirm', { studio: C.studio, funnel: C.funnel, appointmentId: q.get('a'), paymentToken: q.get('p'), url: location.href, fbp: cookie('_fbp'), fbc: cookie('_fbc') });
        if (r && r.status === 'paid') { pending = null; finishPaid(thanksUrl); return; }
      } catch {}
      if (run !== confirmRun || at !== 'pay') return;
      if (n >= 24) { setPayMode('card'); return; } // two minutes: she can tap "Revisar mi pago" (the same token, never a second charge)
      setTimeout(tick, every);
    };
    setTimeout(tick, every);
  }
  function finishPaid(thanksUrl) {
    ph('pay_success', {});
    confirmRun++;
    paidDone = true;
    st.hold = null;
    save();
    clearKept();
    $('pay-btn').textContent = L('¡Listo! Confirmando tu cita…', 'Done! Confirming your booking…');
    let q = null;
    try { q = new URL(thanksUrl, location.href).searchParams; } catch {}
    const a = q && q.get('a'), p = q && q.get('p');
    // This page's own confirmation (same look, her language). Without the ids, the server's link.
    window.location.assign(a && p ? location.pathname + '?' + new URLSearchParams({ gracias: '1', a, p }) : thanksUrl);
  }

  async function chargeToken(sourceId) {
    if (!st.hold || !st.hold.square) { payBusy(false); useFallback(); return; }
    showPayError('');
    if (!paying) payBusy(true);
    pending = { sourceId };
    const b = buyerInfo();
    try {
      const r = await api('/funnel/pay', {
        studio: C.studio, funnel: C.funnel, paymentId: st.hold.square.paymentId, sourceId, lang: EN ? 'en' : 'es',
        buyer: { givenName: b.givenName, familyName: b.familyName, email: b.email },
      });
      if (r.unconfirmed || r.ok === false) { setDoubt(true); waitForPayment(r.thanksUrl, r.error); return; }
      pending = null;
      setDoubt(false);
      if (r.thanksUrl) { finishPaid(r.thanksUrl); return; }
      throw new Error(L('No pudimos confirmar tu pago.', 'We could not confirm your payment.'));
    } catch (err) {
      const d = err.data || {};
      if (d.fallback) {
        if (inDoubt()) { payBusy(false); showPayError(tx(WAIT_MSG), true); setPayMode('card'); return; } // a charge may be in flight: the token stays, no hosted link
        pending = null; payBusy(false); useFallback(FALLBACK_MSG()); return;
      }
      if (d.expired || err.status === 404) {
        await backToCalendar(L('Se acabó el tiempo para apartar ese horario. Elige tu horario otra vez y paga enseguida.', 'The time to hold that slot ran out. Pick your time again and pay right away.'));
        return;
      }
      if (err.status === 429 || d.busy) {
        // Too many tries, or a charge already open: nothing new is sent. The same token stays, so the next tap resends THIS charge.
        payBusy(false); showPayError(err.message); return;
      }
      if (err.status && err.status < 500) {
        // Declined or refused: nothing was charged. She can try another card.
        pending = null; setDoubt(false); payBusy(false); showPayError(err.message); return;
      }
      // No answer (connection, timeout, server): the charge may have gone through. The same card token is sent again on
      // the next tap and Square returns the first result, so she is never charged twice. No hosted link meanwhile (inDoubt).
      setDoubt(true);
      payBusy(false);
      showPayError(L(
        'No pudimos confirmar tu pago. Toca "Revisar mi pago": no se cobra dos veces. Si te llega un texto de confirmación, ya quedó.',
        'We could not confirm your payment. Tap "Check my payment": you are never charged twice. If you get a confirmation text, it went through.',
      ));
    }
  }

  // The backup: hold her time (the first tap) and open Square's own page for the same deposit.
  async function openHosted() {
    payBusy(true);
    const h = await ensureHold();
    if (h === 'redirected') return;
    payBusy(false);
    if (h && offerGone()) return;
    if (h && h.checkoutUrl) window.location.assign(h.checkoutUrl);
  }

  $('pay-btn').addEventListener('click', () => {
    showPayError('');
    if (guard('pay') !== 'pay') { go('pay'); return; }
    if (paying) return;
    if (payMode === 'fallback') { openHosted(); return; }
    if (payMode === 'retry') { preparePay(); return; }
    cardPay();
  });
  // Coming back with the browser's back button (from Square's page, or a restored page): nothing is mid-charge any more.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    paying = false;
    confirmRun++;
    if (at === 'pay') { if (payMode === 'fallback') paintBtn(); else preparePay(); }
  });

  /* —— Free call: confirm, done —— */
  function callWhenText(c) {
    if (c.callDate && c.callMin != null) return formatSlot(c.callDate, c.callMin) + ` (${TZ_LABEL})`;
    if (c.win != null) return L('Horario preferido: ', 'Preferred window: ') + WINDOWS[c.win];
    return '';
  }
  function renderConfirm() {
    $('cf-title').textContent = L(`¿A qué número te llama ${SETTER}?`, `What number should ${SETTER} call?`);
    $('cf-when').textContent = callWhenText(st);
    $('cf-phone').textContent = st.phone;
    $('cf-err').textContent = '';
    $('cf-submit').textContent = hasCallSlot() ? L('Confirmar mi llamada gratis', 'Confirm my free call') : L('Pedir mi llamada gratis', 'Request my free call');
  }

  $('cf-submit').addEventListener('click', async () => {
    if (at !== 'confirm') return;
    if (st.call) { go('done'); return; }
    const btn = $('cf-submit');
    const prev = btn.textContent;
    btn.disabled = true;
    btn.textContent = L('Confirmando…', 'Confirming…');
    const slot = hasCallSlot();
    let caller = '';
    let proof = {}; // what lets this page read the booked call back (the server's signed view token)
    try {
      if (slot) {
        const eid = eventId('sc');
        const r = await api('/funnel/book', { ...contactBody(), type: 'consult_phone', date: st.callDate, min: st.callMin, eventId: eid, sid: true });
        matchPixel(contactMatching());
        track('Schedule', { content_name: SERVICE }, r.appointmentId ? 'schedule-' + r.appointmentId : eid);
        if (r.viewToken && r.appointmentId) proof = { appointmentId: r.appointmentId, viewToken: r.viewToken };
        try { caller = new URL(r.thanksUrl).searchParams.get('c') || ''; } catch {}
      } else {
        await saveLead(); // again, now with her preferred window in the answers
      }
      st.call = {
        name: st.name, phone: st.phone, sms: st.sms,
        callDate: slot ? st.callDate : '', callMin: slot ? st.callMin : null, win: slot ? null : st.win, ...proof,
      };
      save();
      if (THANKS) {
        // The confirmation page: her time, calendar buttons and exactly what happens next.
        const p = new URLSearchParams({ t: slot ? 'call' : 'req', n: st.name.split(' ')[0] || '' });
        if (slot) { p.set('d', st.callDate); p.set('m', String(st.callMin)); }
        else if (st.win != null) p.set('w', String(st.win));
        if (st.sms) p.set('s', '1');
        if (caller && caller !== '-') p.set('c', caller);
        window.location.assign(THANKS + '?' + p.toString());
        return;
      }
      if (at === 'confirm') go('done');
    } catch (err) {
      if (!err.taken) {
        $('cf-err').textContent = err.message;
        return;
      }
      st.callDate = '';
      st.callMin = null;
      save();
      if (at !== 'confirm') return;
      const loading = show('book');
      history.replaceState({ s: 'book', d: depth }, '');
      await loading;
      if (at === 'book') $('book-err').textContent = L('Esa hora se acaba de ocupar. Elige otra.', 'That call time was just taken. Pick another one.');
    } finally {
      btn.disabled = false;
      btn.textContent = prev;
    }
  });

  function renderDone() {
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
      ? L(`${caller} te llamará a tu celular (${c.phone}) para tu consulta gratis de 15 min${promo}.`, `${caller} will call you at ${c.phone} for your free 15-min consultation${promo}.`)
      : L(`${caller} se comunicará pronto al ${c.phone} para coordinar tu llamada gratis.`, `${caller} will reach out to ${c.phone} soon to schedule your free consultation.`);
    const answer = L('Contesta aunque no conozcas el número del estudio.', 'Please answer even if you don’t recognize the studio number.');
    $('done-fine').textContent = isSlot && c.sms ? L('Te llega confirmación por SMS. ', 'Watch for a confirmation text. ') + answer : answer;
    $('done-book').hidden = CALL_ONLY || oldPigment();
    $('done-book').textContent = L(`¿Quieres apartar tu cita ya con ${money(DEPOSIT)}? Ver horarios →`, `Want to book your appointment now with ${money(DEPOSIT)}? See times →`);
    if (c.viewToken && c.appointmentId) showCallThanks(c);
  }
  function bookAfterCall() {
    st.alsoBook = true;
    st.preferCall = false;
    save();
    go('book');
  }
  $('done-book').addEventListener('click', bookAfterCall);

  /* —— The extra $ off from a win-back link —— */
  function paintHero() {
    const el = document.querySelector('[data-fill="hero"]');
    if (!el) return;
    el.textContent = offer
      ? L(`¡Tienes ${offerOff()} extra de descuento en cejas Ombré!`, `You have an extra ${offerOff()} off Ombré brows!`)
      : DISC
        ? L(`¡Felicidades, reclamaste ${money(DISC)} de descuento en cejas Ombré!`, `Congrats on claiming ${money(DISC)} off Ombré brows!`)
        : L('¡Felicidades, reclamaste tu precio especial en cejas Ombré!', 'Congrats on claiming your special price on Ombré brows!');
  }
  function setOffer(v) {
    offer = v;
    if (v) { st.offerSeen = v.newPriceCents; save(); } // the price she has been shown (offerGone)
    let bar = $('offer-bar');
    if (!offer) { if (bar) bar.remove(); } else {
      if (!bar) {
        bar = node('div', 'offer-bar');
        bar.id = 'offer-bar';
        const top = document.querySelector('.v8-top');
        if (top) top.after(bar); else document.body.prepend(bar);
      }
      const until = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: C.tz }).format(new Date(offer.expiresAt));
      bar.textContent = '';
      bar.append(node('b', null, `-${offerOff()} extra`), node('span', null, L(`Tu precio: ${moneyF(priceNow())} en vez de ${money(PRICE)} · hasta el ${until}`, `Your price: ${moneyF(priceNow())} instead of ${money(PRICE)} · until ${until}`)));
    }
    paintHero();
    renderPriceCard();
    if (at === 'pay') renderPay();
  }
  async function loadOffer() {
    if (!OFFER_TOKEN) return;
    try {
      const r = await api('/funnel/winback', { studio: C.studio, funnel: C.funnel, token: OFFER_TOKEN });
      if (r && r.active && r.newPriceCents > 0) setOffer(r);
      else if (r) { // over or not hers: the normal price, no message
        try { localStorage.removeItem(OFFER_KEY); } catch {}
        // She now sees the normal price. Not on the way back from Cash App: she tapped pay while seeing the offer.
        if (!/[?&]pago=cashapp\b/.test(location.search)) { st.offerSeen = 0; save(); }
      }
    } catch {}
  }

  /* —— "You're booked" ——
   * After a paid deposit (?gracias=1&a=<appointment>&p=<payment token>) and after booking a call. Everything shown about the
   * booking comes from the server (/funnel/confirm checks the token), never from the address. Only her first name. */
  function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function anchor(cls, href, text, outside) {
    const a = node('a', cls, text);
    a.href = href;
    if (outside) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const igUrl = () => `https://www.instagram.com/${C.instagram}/`;
  const phoneText = (e164) => { const d = String(e164).replace(/\D/g, '').slice(-10); return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`; };

  function tyShell() {
    let box = $('s-ty');
    if (!box) {
      box = node('div');
      box.id = 's-ty';
      $('back').before(box);
    }
    SCREENS.forEach((k) => { $('s-' + k).hidden = true; });
    ['head', 'pwrap', 'back', 'secure'].forEach((k) => { $(k).hidden = true; });
    if ($('offer-bar')) $('offer-bar').hidden = true;
    box.hidden = false;
    box.textContent = '';
    window.scrollTo(0, 0);
    return box;
  }
  function tyMessage(title, text, again) {
    const s = node('section', 'screen ty');
    s.append(node('h2', 'ty-title', title), node('p', 'ty-lead', text));
    if (again) s.append(anchor('cbtn', location.pathname, again));
    if (C.instagram) { const p = node('p', 'ty-contact'); p.append(anchor(null, igUrl(), '@' + C.instagram, true)); s.append(p); }
    tyShell().append(s);
  }

  function calendarLinks(id, b, title, details, where) {
    const start = new Date(b.startsAt);
    const end = new Date(start.getTime() + (b.minutes || 60) * 60000);
    const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const g = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(start)}/${stamp(end)}`, details, location: where, ctz: b.timezone || C.tz });
    const e = (v) => String(v).replace(/[\\,;]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//agenda-llena//promo//ES', 'BEGIN:VEVENT',
      `UID:${id}@${location.hostname}`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
      `SUMMARY:${e(title)}`, `DESCRIPTION:${e(details)}`, `LOCATION:${e(where)}`,
      'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', `DESCRIPTION:${e(title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const row = node('div', 'ty-cal');
    const file = anchor(null, 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics), L('Agregar a iPhone / Outlook', 'Add to iPhone / Outlook'));
    file.setAttribute('download', 'cita.ics');
    row.append(anchor(null, 'https://calendar.google.com/calendar/render?' + g, L('Agregar a Google Calendar', 'Add to Google Calendar'), true), file);
    return row;
  }

  // b: the server's booking. texts: she ticked the text box in this visit.
  function renderThanks(id, b, texts) {
    const call = b.kind === 'call';
    const tz = b.timezone || C.tz;
    const when = new Date(b.startsAt);
    const day = upper(new Intl.DateTimeFormat(LOCALE, { weekday: 'long', month: 'long', day: 'numeric', timeZone: tz }).format(when));
    const zone = tz === C.tz ? TZ_LABEL : (new Intl.DateTimeFormat('en-US', { timeZoneName: 'short', timeZone: tz }).formatToParts(when).find((x) => x.type === 'timeZoneName') || {}).value || '';
    const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(when) + (zone ? ` (${zone})` : '');
    const address = call ? '' : b.address || ADDRESS;
    const service = call ? L(`Llamada gratis de ${b.minutes} min`, `Free ${b.minutes}-min call`) : b.service;

    const s = node('section', 'screen ty');
    const check = node('div', 'ty-check', '✓');
    check.setAttribute('aria-hidden', 'true');
    s.append(check, node('h2', 'ty-title', call
      ? L('¡Listo, tu llamada quedó confirmada!', 'Done, your call is confirmed!')
      : L('¡Listo, tu cita quedó confirmada!', 'Done, your appointment is confirmed!')));
    if (b.firstName) {
      const hello = node('p', 'ty-lead', call ? L(`${b.firstName}, hablamos pronto.`, `${b.firstName}, talk soon.`) : L(`${b.firstName}, te esperamos.`, `${b.firstName}, see you soon.`));
      hello.setAttribute('data-ph-mask', ''); // her name stays out of the session replay
      s.append(hello);
    }

    const card = node('dl', 'ty-card');
    const row = (k, v) => { const d = node('div'); const dd = node('dd'); dd.append(v); d.append(node('dt', null, k), dd); card.append(d); };
    row(L('Servicio', 'Service'), service);
    row(L('Día', 'Day'), day);
    row(L('Hora', 'Time'), time);
    if (address) row(L('Dónde', 'Where'), anchor(null, 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address), address, true));
    s.append(card);

    if (!call && typeof b.balanceCents === 'number') {
      const box = node('div', 'money');
      const line = (k, v) => { const p = node('p'); p.append(node('span', null, k), node('b', null, v)); box.append(p); };
      const c = (x) => moneyF(x / 100);
      line(b.discountCents > 0 ? L(`Tu precio (con ${c(b.discountCents)} de descuento)`, `Your price (${c(b.discountCents)} off)`) : L('Tu precio', 'Your price'), c(b.priceCents));
      line(L('Depósito pagado', 'Deposit paid'), c(b.paidCents));
      line(L('Resto en tu cita', 'Balance at your visit'), c(b.balanceCents));
      s.append(box);
    }

    const title = `${call ? L('Llamada gratis', 'Free call') : service} · ${ARTIST}`;
    const details = [call ? L('Te llamamos a tu celular.', 'We will call your phone.') : '', b.phone ? L(`Dudas: ${phoneText(b.phone)}`, `Questions: ${phoneText(b.phone)}`) : ''].filter(Boolean).join(' ');
    s.append(calendarLinks(id, b, title, details, call ? L('Llamada a tu celular', 'Phone call') : address));

    const next = node('div', 'ty-next');
    const list = node('ul');
    const li = (text) => list.append(node('li', null, text));
    if (call) {
      const caller = SELF ? ARTIST : L(`${SETTER}, del equipo de ${ARTIST},`, `${SETTER} from ${ARTIST}’s team`);
      li(L(`${caller} te llama a tu celular a esa hora. Contesta aunque no conozcas el número.`, `${caller} will call your phone at that time. Please answer even if you don’t know the number.`));
      if (texts) li(L('Tu texto de confirmación va en camino.', 'Your confirmation text is on its way.'));
    } else {
      li(texts && b.phone ? L('Tu texto de confirmación va en camino.', 'Your confirmation text is on its way.')
        : L('Si marcaste la casilla de mensajes, te llega la confirmación por texto.', 'If you ticked the text box, your confirmation arrives by text.'));
      // General prep: each artist confirms it for her studio.
      li(L(`24 horas antes: evita el alcohol y los anticoagulantes como la aspirina. Si tomas alguno con receta médica, no lo suspendas: avísale a ${ARTIST}.`, `24 hours before: skip alcohol and blood thinners like aspirin. If one is prescribed to you, don’t stop it: tell ${ARTIST}.`));
      if (when - Date.now() >= 14 * 864e5) li(L('2 semanas antes: nada de bronceado ni bótox cerca de la zona.', '2 weeks before: no tanning or botox near the area.'));
    }
    (b.policy || []).forEach(li); // the studio's own reschedule / no-show words, when the app has them
    next.append(node('h3', null, L('Qué sigue', 'What’s next')), list);
    s.append(next);

    if (b.phone || C.instagram) {
      const p = node('p', 'ty-contact', call ? L('¿Quieres cambiar la hora? ', 'Need another time? ') : L('¿Dudas antes de tu cita? ', 'Questions before your visit? '));
      if (b.phone) p.append(anchor(null, 'sms:' + b.phone, L(`Escríbenos al ${phoneText(b.phone)}`, `Text us at ${phoneText(b.phone)}`)));
      if (b.phone && C.instagram) p.append(' · ');
      if (C.instagram) p.append(anchor(null, igUrl(), '@' + C.instagram, true));
      s.append(p);
    }
    if (call && !CALL_ONLY && !oldPigment()) {
      const btn = node('button', 'switch-link', $('done-book').textContent);
      btn.type = 'button';
      btn.addEventListener('click', bookAfterCall);
      s.append(btn);
    }

    const out = tyShell();
    out.append(s);
    // The studio's own photos and Google reviews, the same blocks as under the calendar.
    document.querySelectorAll('#s-book .results, #s-book .rv').forEach((n) => out.append(n.cloneNode(true)));
  }

  async function showCallThanks(c) {
    try {
      const r = await api('/funnel/confirm', { studio: C.studio, funnel: C.funnel, appointmentId: c.appointmentId, viewToken: c.viewToken });
      if (r && r.status === 'booked' && r.booking && at === 'done') renderThanks(c.appointmentId, r.booking, c.sms);
    } catch {} // the plain "call booked" screen stays
  }

  async function showPaidThanks(a, p) {
    at = 'ty';
    tyMessage(L('Estamos confirmando tu pago…', 'Confirming your payment…'), L('Tarda unos segundos. No cierres esta página.', 'It takes a few seconds. Don’t close this page.'));
    const every = Number(C.confirmPollMs) || 2000;
    const retry = L('Elegir mi horario otra vez', 'Pick my time again');
    for (let n = 0; n < 16; n++) {
      let r = null;
      try {
        r = await api('/funnel/confirm', { studio: C.studio, funnel: C.funnel, appointmentId: a, paymentToken: p, url: location.href, fbp: cookie('_fbp'), fbc: cookie('_fbc') });
      } catch (err) {
        if (err.status === 404 || err.status === 400) {
          tyMessage(L('No encontramos esa cita', 'We couldn’t find that booking'), L('Si ya pagaste, escríbenos y lo revisamos.', 'If you already paid, message us and we’ll check.'), retry);
          return;
        }
      }
      if (r && r.status === 'paid') { paidThanks(a, p, r); return; }
      if (r && (r.status === 'canceled' || r.status === 'failed')) {
        tyMessage(L('No se completó el pago', 'The payment didn’t go through'), L('Tu cita no quedó apartada. Puedes intentarlo otra vez.', 'Your appointment is not booked. You can try again.'), retry);
        return;
      }
      await new Promise((done) => setTimeout(done, every));
    }
    tyMessage(L('Tu pago se está procesando', 'Your payment is processing'), st.sms === true
      ? L('Square todavía no nos confirma. No pagues otra vez: si te cobraron, tu cita queda apartada y te avisamos por texto.', 'Square hasn’t confirmed yet. Don’t pay again: if you were charged, your appointment is held and we’ll text you.')
      : L('Square todavía no nos confirma. No pagues otra vez: si te cobraron, tu cita queda apartada. Si tienes dudas, escríbenos.', 'Square hasn’t confirmed yet. Don’t pay again: if you were charged, your appointment is held. Message us if you have questions.'));
  }

  function paidThanks(a, p, r) {
    paidDone = true;
    st.hold = null;
    save();
    clearKept();
    try { localStorage.removeItem(OFFER_KEY); } catch {}
    const b = r.booking;
    const paid = (typeof r.amountCents === 'number' ? r.amountCents : DEPOSIT * 100) / 100;
    // Meta, once per payment on this device (the server's Purchase uses the same id). Her Schedule went when the time was held.
    const key = C.eventPrefix + 'px_' + p;
    let first = true;
    try { if (localStorage.getItem(key)) first = false; else localStorage.setItem(key, '1'); } catch {}
    if (first) {
      const name = (b && b.funnelName) || SERVICE;
      track('Purchase', { value: paid, currency: 'USD', content_name: name, ...(r.offerArm ? { offer_arm: r.offerArm } : {}) }, `pay-${p}`);
    }
    if (b) renderThanks(a, b, st.sms === true);
    else tyMessage(L('¡Listo, tu cita quedó confirmada!', 'Done, your appointment is confirmed!'), L(`Recibimos tu depósito de ${moneyF(paid)}. Te escribimos con los detalles.`, `We got your ${moneyF(paid)} deposit. We’ll send you the details.`));
  }

  /* —— Page text from config (one source of truth) —— */
  document.querySelectorAll('[data-fill]').forEach((el) => {
    const k = el.dataset.fill;
    if (k === 'hero') {
      el.textContent = DISC
        ? L(`¡Felicidades, reclamaste ${money(DISC)} de descuento en cejas Ombré!`, `Congrats on claiming ${money(DISC)} off Ombré brows!`)
        : L('¡Felicidades, reclamaste tu precio especial en cejas Ombré!', 'Congrats on claiming your special price on Ombré brows!');
    }
  });

  // Back from a paid deposit: the confirmation, not the funnel.
  if (URL_Q.get('gracias') === '1') {
    const a = LINK.a || URL_Q.get('a'), p = LINK.p || URL_Q.get('p');
    if (a && p) { showPaidThanks(a, p); return; }
    // The clean address opened somewhere else: nothing to check here, and she must not be invited to pay twice.
    at = 'ty';
    tyMessage(L('¡Gracias!', 'Thank you!'), L('Si ya pagaste tu depósito, no pagues otra vez. Si tienes dudas, escríbenos.', 'If you already paid your deposit, don’t pay again. Message us if you have questions.'));
    return;
  }
  // Back from a cancelled Square checkout (the Worker sends her to ?cancelado=1), or a refresh: resume where she was.
  const cancelled = /[?&]cancelado=1\b/.test(location.search);
  if (cancelled) history.replaceState(null, '', location.pathname + location.hash);
  // Back from Cash App Pay on a phone (?pago=cashapp, kept in the address: the SDK reads the return from it): straight onto the payment.
  const cashReturn = /[?&]pago=cashapp\b/.test(location.search);
  const start = (cancelled || cashReturn) && st.leadSaved && hasProcSlot() && !callPath() ? 'pay' : firstOpen();
  show(start);
  history.replaceState({ s: at, d: 0 }, '');
  loadOffer();
})();

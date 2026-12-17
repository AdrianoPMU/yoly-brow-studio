// Everything in app.js that changes from one studio to another. Prices in whole dollars.
window.STUDIO = {
  studio: "yoly-brow-studio", // Agenda Llena workspace slug
  funnel: 'reserva',
  tz: "America/Los_Angeles",
  tzLabel: "PT", // shown after the call time
  storageKey: "yoly_ombre_v8",
  eventPrefix: "yb_", // Meta event ids
  // PostHog: agency project (public key), filtered by studio. Loads only on this domain. Remove to turn it off.
  posthog: { key: "phc_n6wfUGPbL7gk6LDuLU2bf7qsKUQoaE9cH3zajfJhUxic", host: "https://us.i.posthog.com", domain: "yolybrowstudio.com" },
  name: "Yoly Brow Studio",
  artist: "Yoly",
  setter: "Yoly", // who makes the call: Yoly herself
  service: "Ombré Powder Brows",
  address: "Monterey, CA",
  place: { es: "Monterey, CA", en: "Monterey, CA" }, // (kept for reference; v8 asks "is the studio close?" with the address)
  regularPrice: 550, // the struck-through "normal" price; the discount shown is regularPrice - price
  discountLabel: 150, // headline discount, rounded DOWN from regularPrice - price (the struck price and the real price stay exact)
  // TODO before deploy: confirm with Yoly she gives the free aftercare kit (set aftercareKit to false to hide the question)
  aftercareKit: true,
  areas: ['cejas'], // services the studio does: cejas, delineado, labios. One area = the question is skipped
  instagram: "yolybrowstudio", // handle, no @
  price: 397,
  deposit: 0, // call-only since 2026-12-17: she books a short call with Yoly; any deposit is taken later, for the procedure Yoly books
  priceName: { es: "Precio especial", en: "Special price" },
  touchUp: { es: "se cobra aparte", en: "billed separately" },
  callPromo: "", // price repeated on the "call booked" screen; '' = don't mention one
  policy: { es: '', en: '' }, // the deposit-back line came off with the deposit (2026-12-17)
};

// Everything in app.js that changes from one studio to another. Prices in whole dollars.
window.STUDIO = {
  studio: "yoly-brow-studio", // Agenda Llena workspace slug
  funnel: 'reserva',
  tz: "America/Los_Angeles",
  tzLabel: "PT", // shown after the call time
  storageKey: "yoly_ombre_v8",
  eventPrefix: "yb_", // Meta event ids
  pixelId: '1642823290759521', // the same Meta Pixel as index.html (advanced matching)
  // PostHog: agency project (public key), filtered by studio. Loads only on this domain. Remove to turn it off.
  posthog: { key: "phc_n6wfUGPbL7gk6LDuLU2bf7qsKUQoaE9cH3zajfJhUxic", host: "https://us.i.posthog.com", domain: "yolybrowstudio.com" },
  name: "Yoly Brow Studio",
  artist: "Yoly",
  setter: "Sol", // who makes the free call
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
  deposit: 75,
  priceName: { es: "Precio especial", en: "Special price" },
  touchUp: { es: "se cobra aparte", en: "billed separately" },
  callPromo: "", // price repeated on the "call booked" screen; '' = don't mention one
  policy: { es: "Tu depósito se descuenta del total. Puedes cambiar tu fecha una vez avisando 48 horas antes. Si no te encanta el diseño, no seguimos y te devolvemos el depósito.", en: "Your deposit comes off the total. You can move your date once with 48 hours’ notice. If you don’t love the design, we stop and refund it." },
};

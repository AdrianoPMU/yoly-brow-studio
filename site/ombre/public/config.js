// Everything in app.js that changes from one studio to another. Prices in whole dollars.
window.STUDIO = {
  studio: "yoly-brow-studio", // Agenda Llena workspace slug
  funnel: 'reserva',
  tz: "America/Los_Angeles",
  tzLabel: "PT", // shown after the call time
  storageKey: "yoly_ombre_v1",
  eventPrefix: "yb_", // Meta event ids
  name: "Yoly Brow Studio",
  artist: "Yoly",
  setter: "Sol", // who makes the free call
  service: "Ombré Powder Brows",
  address: "Monterey, CA",
  place: { es: "Monterey, CA", en: "Monterey, CA" }, // question 1
  price: 397,
  deposit: 75,
  priceName: { es: "Precio especial", en: "Special price" },
  touchUp: { es: "se cobra aparte", en: "billed separately" },
  callPromo: "", // price repeated on the "call booked" screen; '' = don't mention one
  policy: { es: "Tu depósito se descuenta del total. Puedes cambiar tu fecha una vez avisando 48 horas antes. Si no te encanta el diseño, no seguimos y te devolvemos el depósito.", en: "Your deposit comes off the total. You can move your date once with 48 hours’ notice. If you don’t love the design, we stop and refund it." },
};

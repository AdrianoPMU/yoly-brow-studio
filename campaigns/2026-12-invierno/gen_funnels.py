#!/usr/bin/env python3
"""Yoly Brow Studio · Winter 2026 ad funnels (same structure as Lizbeth's winter funnels).

Writes seed-yoly-invierno.sql next to this file. Pages:
  yolybrowstudio.com/voucher/invierno        (women, Ombré $397, 15 spots)
  yolybrowstudio.com/voucher/regalo-navidad  (men, gift certificate $397, until Dec 24)
  yolybrowstudio.com/voucher/sorteo          (giveaway, free Ombré session, $550 value)
"""
import json
import pathlib

WS = "8ec38ff6-9e02-4ebf-a2b2-96f4ca9ae0cb"
OMBRE_PROMO = "cd26d7af-6d89-46e3-a272-c7dc70d371db"  # Ombré Powder Brows (promoción) $397
CONSULT = "e8b58a2f-1982-4de7-b8e6-8d8fc487faf6"  # Consulta gratis por llamada
PIXEL = "1642823290759521"
M = "/media/yoly-brow-studio/"

DESIGN = {
    "fonts": {"display": "lora", "text": "poppins"},
    "order": ["forYou", "steps", "includes", "results", "about", "faq", "booking"],
    "colors": {"card": "#FFFDFC", "line": "#E0C7C3", "soft": "#F1DCD5", "text": "#4E3632", "muted": "#6F5754",
               "accent": "#944E46", "sectionBg": "#FFFDFC", "background": "#FBF6F3", "buttonText": "#FFFFFF"},
    "heroLayout": "media-right",
}
VCOLORS = {"hot": "#944E46", "ink": "#4E3632", "muted": "#745D58", "paper": "#FFFFFF", "ticket": "#F1DCD5"}
WORDS = {
    "es": {"consentNeeded": "Marca la casilla para que te podamos escribir por texto.",
           "voucherConsent": "Acepto recibir mensajes de texto de {studio} sobre mi cita y sus servicios, incluso automatizados. La frecuencia varía. Pueden aplicar tarifas de mensajes y datos. Responde STOP para cancelar o HELP para ayuda. No es condición de compra."},
    "en": {"consentNeeded": "Check the box so we can text you.",
           "voucherConsent": "I agree to receive text messages from {studio} about my appointment and services, including automated texts. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Not a condition of purchase."},
}
RESULTS = [
    {"video": M + "result-4.mp4", "poster": M + "result-4.jpg"},
    {"video": M + "result-3.mp4", "poster": M + "result-3.jpg"},
    {"video": M + "result-2.mp4", "poster": M + "result-2.jpg"},
    {"video": M + "result-1.mp4", "poster": M + "result-1.jpg"},
    {"video": M + "reaccion.mp4", "poster": M + "reaccion.jpg"},
    {"poster": M + "resultado-4.jpg"},
    {"poster": M + "diseno.jpg"},
]
ABOUT_ES = ("Soy Yoly, la mujer detrás de Yoly Brow Studio en Salinas. Hago cejas Ombré Powder con un acabado suave y empolvado, "
            "nunca tipo tatuaje. Antes de empezar dibujamos juntas la forma frente al espejo y no sigo hasta que te encante lo que ves. "
            "Certificada en Microblading y Powder Brows.")
ABOUT_EN = ("I'm Yoly, the woman behind Yoly Brow Studio in Salinas. I do Ombré Powder Brows with a soft, powdered finish, never a "
            "tattooed look. Before we start we draw the shape together in the mirror, and I don't go on until you love what you see. "
            "Certified in Microblading and Powder Brows.")
LOC_ES, LOC_EN = "Salinas y Monterey, CA", "Salinas & Monterey, CA"
RETOQUE = "$195"


SORTEO_WORDS = {
    "es": {"consentNeeded": WORDS["es"]["consentNeeded"],
           "voucherConsent": "Acepto recibir mensajes de texto de {studio} sobre el sorteo y sus promociones, incluso automatizados. La frecuencia varía. Pueden aplicar tarifas de mensajes y datos. Responde STOP para cancelar o HELP para ayuda. No es condición de compra."},
    "en": {"consentNeeded": WORDS["en"]["consentNeeded"],
           "voucherConsent": "I agree to receive text messages from {studio} about the giveaway and its promotions, including automated texts. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Not a condition of purchase."},
}


def base(tags, media=RESULTS):
    return {"design": DESIGN, "pixelId": PIXEL, "words": WORDS, "options": {"phone": True, "deposit": False, "inperson": False},
            "timesFirst": True, "media": {"results": media, "artistPhoto": M + "hero.jpg"}, "tags": tags}


invierno = base(["voucher", "invierno"]) | {
    "regularPriceCents": 55000,
    "es": {
        "headline": "Cejas Ombré Powder por $397 este invierno",
        "sub": "¿Cansada de dibujarte las cejas todas las mañanas? Este invierno Yoly abrió solo 15 cupos de Ombré Powder a $397 (valor $550). Despierta con tus cejas listas.",
        "priceNote": "Valor $550. Incluye tu primera sesión y el diseño a tu medida",
        "scarcity": "Solo 15 cupos a $397",
        "proof": ["Trabajo real de Yoly, sin filtros", "Acabado suave y natural", "Te atendemos en español"],
        "resultsTitle": "Así trabaja Yoly", "resultsText": "Clientas reales de Salinas, sin filtros.",
        "forYouTitle": "Es para ti si…",
        "forYou": ["Te dibujas las cejas todos los días", "Tus cejas son delgadas, disparejas o tienen huecos",
                   "Quieres un acabado suave, nada marcado", "Quieres despertar ya arreglada"],
        "steps": [{"title": "Apartas tu cupo", "text": "Dejas tu nombre y tu celular. No pagas nada hoy."},
                  {"title": "Llamada gratis de 15 min", "text": "Yoly te llama, ve tu caso y resuelve tus dudas."},
                  {"title": "Diseño frente al espejo", "text": "Yoly y tú dibujan juntas la forma de tus cejas antes de empezar."},
                  {"title": "Despiertas lista", "text": f"Cejas listas desde que te levantas. Retoque a las 6 semanas ({RETOQUE} aparte)."}],
        "aboutTitle": "Hola, soy Yoly", "aboutText": ABOUT_ES,
        "includesTitle": "Qué incluyen tus $397",
        "includes": ["Llamada gratis de 15 minutos con Yoly", "Diseño de cejas a tu medida frente al espejo",
                     "Primera sesión de Cejas Ombré Powder", "Instrucciones de cuidado por escrito"],
        "faq": [{"q": "¿Qué incluye la oferta de $397?", "a": "Tu primera sesión de Cejas Ombré Powder con el diseño a tu medida frente al espejo. Su valor normal es $550."},
                {"q": "¿El retoque está incluido?", "a": f"No. El retoque a las 6 semanas cuesta {RETOQUE} aparte. Sirve para perfeccionar color y forma cuando ya sanaste."},
                {"q": "¿Duele?", "a": "La mayoría lo describe como una molestia ligera. Yoly trabaja con calma y te pregunta cómo vas."},
                {"q": "¿Cuánto dura?", "a": "Normalmente de 1 a 3 años, según tu tipo de piel y tus cuidados."},
                {"q": "¿Tengo que pagar algo hoy?", "a": "No. Apartas tu cupo con tu nombre y tu celular, y Yoly te llama gratis 15 minutos para resolver tus dudas. Pagas el día de tu cita."},
                {"q": "¿Cualquiera se lo puede hacer?", "a": "Embarazo, lactancia, algunos medicamentos o problemas de piel pueden ser razón para esperar. Yoly lo revisa contigo en la llamada."}],
        "depositNote": "Pagas el día de tu cita", "location": LOC_ES},
    "en": {
        "headline": "Ombré Powder Brows for $397 this winter",
        "sub": "Tired of drawing on your brows every morning? This winter Yoly opened only 15 Ombré Powder spots at $397 ($550 value). Wake up with your brows done.",
        "priceNote": "$550 value. Includes your first session and a custom design",
        "scarcity": "Only 15 spots at $397",
        "proof": ["Yoly's real work, no filters", "Soft, natural finish", "Spanish and English spoken"],
        "resultsTitle": "Yoly's work", "resultsText": "Real Salinas clients, no filters.",
        "forYouTitle": "This is for you if…",
        "forYou": ["You fill in your brows every day", "Your brows are thin, uneven or have gaps",
                   "You want a soft finish, nothing harsh", "You want to wake up ready"],
        "steps": [{"title": "Save your spot", "text": "Leave your name and cell. You pay nothing today."},
                  {"title": "Free 15-min call", "text": "Yoly calls you, looks at your case and answers your questions."},
                  {"title": "Design in the mirror", "text": "You and Yoly draw your brow shape together before starting."},
                  {"title": "Wake up ready", "text": f"Brows done from the moment you wake up. 6-week touch-up ({RETOQUE} separately)."}],
        "aboutTitle": "Hi, I'm Yoly", "aboutText": ABOUT_EN,
        "includesTitle": "What your $397 includes",
        "includes": ["Free 15-minute call with Yoly", "Custom brow design in the mirror", "First Ombré Powder Brows session", "Written aftercare instructions"],
        "faq": [{"q": "What does the $397 offer include?", "a": "Your first Ombré Powder Brows session with a custom design in the mirror. Its regular value is $550."},
                {"q": "Is the touch-up included?", "a": f"No. The 6-week touch-up is {RETOQUE} separately. It perfects color and shape once you've healed."},
                {"q": "Does it hurt?", "a": "Most people describe mild discomfort. Yoly works slowly and checks in with you."},
                {"q": "How long does it last?", "a": "Usually 1 to 3 years, depending on your skin type and aftercare."},
                {"q": "Do I pay anything today?", "a": "No. You save your spot with your name and cell, and Yoly calls you for free for 15 minutes to answer your questions. You pay on the day of your appointment."},
                {"q": "Can anyone get it?", "a": "Pregnancy, breastfeeding, some medications or skin conditions can be reasons to wait. Yoly reviews this with you on the call."}],
        "depositNote": "You pay on the day of your appointment", "location": LOC_EN},
    "voucher": {"days": 7, "since": "2026-12-02", "total": 15, "ownCount": True, "colors": VCOLORS,
                "photos": [M + "resultado-4.jpg", M + "result-3.jpg"],
                "banner": {"es": "Invierno · Salinas y Monterey", "en": "Winter · Salinas & Monterey"},
                "bullets": {"es": ["Primera sesión de Cejas Ombré Powder", "Diseño a tu medida frente al espejo", "Acabado suave y natural, nunca tipo tatuaje", "Normalmente dura de 1 a 3 años", "No pagas nada hoy"],
                            "en": ["First Ombré Powder Brows session", "Custom design in the mirror", "Soft, natural finish, never a tattooed look", "Usually lasts 1 to 3 years", "You pay nothing today"]},
                "fine": {"es": f"Un cupo por persona. Incluye la primera sesión de Cejas Ombré Powder. El retoque de las 6 semanas no está incluido ({RETOQUE} aparte). No se combina con otras promociones. Se requiere cita.",
                         "en": f"One spot per person. Includes the first Ombré Powder Brows session. The 6-week touch-up is not included ({RETOQUE} separately). Can't be combined with other offers. Appointment required."}},
    "voucherWords": {
        "es": {"cta": "Quiero uno de los 15 cupos", "send": "Apartar mi cupo", "sticky": "Quiero mi cupo", "few": "Solo 15 cupos a este precio",
               "left": "Quedan {0} de {1} cupos a {2}", "title": "Cejas Ombré Powder · Invierno", "formTitle": "Aparta tu cupo",
               "formSub": "Deja tus datos y Yoly te llama gratis 15 minutos para resolver tus dudas.", "fieldsTitle": "¿A nombre de quién apartamos tu cupo?",
               "payLaterBig": "Aparta hoy, pagas el día de tu cita", "doneTitle": "¡Listo, {0}! Tu cupo está apartado",
               "doneTexted": "Sofía, la asistente de {0}, te va a escribir por texto.", "doneSaved": "Toma una captura de pantalla de esta página.",
               "validUntil": "Válido hasta el {0}. Agenda tu llamada antes para no perder tu cupo.", "soldTitle": "Ya se apartaron los 15 cupos a {0}",
               "waitText": "Únete a la lista de espera. Si alguien no usa su cupo, pasa a la siguiente persona y te avisamos por mensaje."},
        "en": {"cta": "I want one of the 15 spots", "send": "Save my spot", "sticky": "Save my spot", "few": "Only 15 spots at this price",
               "left": "{0} of {1} spots left at {2}", "title": "Ombré Powder Brows · Winter", "formTitle": "Save your spot",
               "formSub": "Leave your details and Yoly will call you for free (15 minutes) to answer your questions.", "fieldsTitle": "Whose name should we save your spot under?",
               "payLaterBig": "Save it today, pay on the day of your appointment", "doneTitle": "Done, {0}! Your spot is saved",
               "doneTexted": "Sofía, {0}'s assistant, will text you.", "doneSaved": "Take a screenshot of this page.",
               "validUntil": "Good through {0}. Book your call before then so you don't lose your spot.", "soldTitle": "All 15 spots at {0} are taken",
               "waitText": "Join the waitlist. If someone doesn't use their spot, it goes to the next person and we'll text you."}},
    "followups": [
        {"channel": "sms", "delayMinutes": 0, "body": "Hola {nombre}, soy {asistente}, la asistente de {artista}. Vi que apartaste uno de los 15 cupos de cejas Ombré de invierno. ¿Sería tu primera vez con maquillaje permanente?",
         "bodyEn": "Hi {nombre}, this is {asistente}, {artista}'s assistant. I saw you saved one of the 15 winter Ombré brow spots. Would this be your first time with permanent makeup?"},
        {"channel": "sms", "delayMinutes": 1440, "body": "Hola {nombre}, para tu llamada con {artista}, ¿qué te queda mejor, entre semana o fin de semana? Así te busco un espacio.",
         "bodyEn": "Hi {nombre}, for your call with {artista}, what works better, weekdays or weekends? I'll find you a time."},
        {"channel": "sms", "delayMinutes": 2880, "body": "{nombre}, ¿qué te gustaría más, cejas más definidas o más naturales? Así {artista} llega con ideas a tu llamada.",
         "bodyEn": "{nombre}, what would you like more, brows that are more defined or more natural? That way {artista} comes to your call with ideas."},
        {"channel": "sms", "delayMinutes": 5760, "body": "{nombre}, mucha gente me pregunta si duele o cuánto dura. ¿Hay algo que te tenga pensándolo? Pregúntame lo que sea.",
         "bodyEn": "{nombre}, a lot of people ask me if it hurts or how long it lasts. Is anything making you hesitate? Ask me anything."},
        {"channel": "sms", "delayMinutes": 7200, "body": "Hola {nombre}, para que no se te pase: tu cupo está apartado hasta el {vence}. ¿Te busco un horario para tu llamada antes de esa fecha?",
         "bodyEn": "Hi {nombre}, just so it doesn't slip by: your spot is saved through {vence}. Want me to find you a time for your call before then?"},
        {"channel": "sms", "delayMinutes": 8640, "body": "{nombre}, tu cupo se libera el {vence}. ¿Lo usamos o se lo paso a la siguiente de la lista? Cualquiera está bien, nada más avísame.",
         "bodyEn": "{nombre}, your spot opens up again on {vence}. Do you want to use it, or should I pass it to the next person on the list? Either is fine, just let me know."}],
}

regalo = base(["voucher", "regalo-navidad"]) | {
    "regularPriceCents": 55000,
    "es": {
        "headline": "El regalo de Navidad que sí va a usar todos los días",
        "sub": "Si tu esposa tarda una eternidad dibujándose las cejas antes de salir, regálale Cejas Ombré Powder con Yoly. Se levanta lista, sin maquillaje. Precio de invierno: $397 (valor $550).",
        "priceNote": "Valor $550. Certificado digital o listo para imprimir",
        "scarcity": "Solo 25 certificados, hasta el 24 de diciembre",
        "proof": ["Certificado digital o impreso", "Ella elige su forma con Yoly", "Te atendemos en español"],
        "resultsTitle": "Lo que ella va a recibir", "resultsText": "Trabajo real de Yoly, sin filtros.",
        "forYouTitle": "Es el regalo perfecto si…",
        "forYou": ["Siempre la esperas mientras se pinta las cejas", "Ya no sabes qué regalarle que no sea otro perfume",
                   "Quieres algo que use todos los días", "No quieres adivinar formas ni tonos"],
        "steps": [{"title": "Apartas el certificado", "text": "Dejas tu nombre y tu celular. No pagas nada en línea."},
                  {"title": "Te llamamos", "text": "Yoly o su asistente te llaman para confirmar el certificado y cómo prefieres pagarlo."},
                  {"title": "Se lo entregas", "text": "Certificado digital o listo para imprimir, a tiempo para Navidad."},
                  {"title": "Ella elige con Yoly", "text": "Agenda su cita y diseñan juntas la forma de sus cejas."}],
        "aboutTitle": "Hola, soy Yoly", "aboutText": ABOUT_ES,
        "includesTitle": "Qué incluye el certificado",
        "includes": ["Primera sesión de Cejas Ombré Powder", "Consulta y diseño a su medida frente al espejo", "Certificado digital o listo para imprimir"],
        "faq": [{"q": "¿Y si no sé qué forma le queda?", "a": "No tienes que adivinar nada. Ella elige su forma de ceja y su tono directamente con Yoly en su cita."},
                {"q": "¿El retoque está incluido?", "a": f"No. El retoque a las 6 semanas cuesta {RETOQUE} aparte."},
                {"q": "¿Cuánto dura?", "a": "Normalmente de 1 a 3 años, según su tipo de piel y sus cuidados."},
                {"q": "¿Cómo pago?", "a": "No pagas nada en línea. Te llamamos para apartarlo y te decimos las formas de pago."},
                {"q": "¿Hasta cuándo puedo apartarlo?", "a": "Hasta el 24 de diciembre, o antes si se terminan los certificados de invierno."}],
        "depositNote": "Sin pago en línea", "location": LOC_ES},
    "en": {
        "headline": "The Christmas gift she'll actually use every day",
        "sub": "If your wife takes forever drawing on her brows before going out, give her Ombré Powder Brows with Yoly. She wakes up ready, no makeup. Winter price: $397 ($550 value).",
        "priceNote": "$550 value. Digital or printable certificate",
        "scarcity": "Only 25 certificates, until December 24",
        "proof": ["Digital or printed certificate", "She picks her shape with Yoly", "Spanish and English spoken"],
        "resultsTitle": "What she'll get", "resultsText": "Yoly's real work, no filters.",
        "forYouTitle": "It's the perfect gift if…",
        "forYou": ["You're always waiting while she does her brows", "You're out of ideas besides another perfume",
                   "You want something she'll use every day", "You don't want to guess shapes or shades"],
        "steps": [{"title": "Save the certificate", "text": "Leave your name and cell. Nothing to pay online."},
                  {"title": "We call you", "text": "Yoly or her assistant calls to confirm the certificate and how you'd like to pay."},
                  {"title": "You give it to her", "text": "Digital or printable certificate, in time for Christmas."},
                  {"title": "She chooses with Yoly", "text": "She books her appointment and they design her brow shape together."}],
        "aboutTitle": "Hi, I'm Yoly", "aboutText": ABOUT_EN,
        "includesTitle": "What the certificate includes",
        "includes": ["First Ombré Powder Brows session", "Consultation and custom design in the mirror", "Digital or printable certificate"],
        "faq": [{"q": "What if I don't know what shape suits her?", "a": "You don't have to guess. She picks her brow shape and shade directly with Yoly at her appointment."},
                {"q": "Is the touch-up included?", "a": f"No. The 6-week touch-up is {RETOQUE} separately."},
                {"q": "How long does it last?", "a": "Usually 1 to 3 years, depending on her skin type and aftercare."},
                {"q": "How do I pay?", "a": "Nothing online. We call you to save it and go over payment options."},
                {"q": "Until when can I get it?", "a": "Until December 24, or sooner if the winter certificates run out."}],
        "depositNote": "No online payment", "location": LOC_EN},
    "voucher": {"days": 7, "since": "2026-12-02", "total": 25, "ownCount": True, "colors": VCOLORS,
                "photos": [M + "resultado-4.jpg", M + "resultado-2.jpg"],
                "banner": {"es": "Regalo de Navidad · Salinas", "en": "Christmas gift · Salinas"},
                "bullets": {"es": ["Certificado de Cejas Ombré Powder", "Se levanta lista, sin maquillaje", "Ella elige su forma con Yoly", "Normalmente dura de 1 a 3 años", "Digital o listo para imprimir"],
                            "en": ["Ombré Powder Brows certificate", "She wakes up ready, no makeup", "She picks her shape with Yoly", "Usually lasts 1 to 3 years", "Digital or ready to print"]},
                "fine": {"es": f"Certificado para la primera sesión de Cejas Ombré Powder en Yoly Brow Studio, Salinas. El retoque de las 6 semanas no está incluido ({RETOQUE} aparte). Se requiere cita. Disponible hasta el 24 de diciembre o hasta agotar certificados.",
                         "en": f"Certificate for the first Ombré Powder Brows session at Yoly Brow Studio, Salinas. The 6-week touch-up is not included ({RETOQUE} separately). Appointment required. Available until December 24 or while certificates last."},
                "opener": {"es": "es un hombre (esposo o pareja) que apartó en la página de Yoly el certificado de regalo de Navidad de Cejas Ombré Powder por $397 (valor $550) para su esposa. Escríbele a él, no a ella. Dile que su certificado quedó apartado a su nombre, que no pagó nada todavía y que Yoly o tú le llaman para confirmarlo. Pregúntale cómo se llama ella y si prefiere el certificado digital o impreso."},
                "text": {"es": "¡Hola {nombre}! Soy Sofía, la asistente de {artista}. Tu certificado de regalo de Cejas Ombré Powder ($397) quedó apartado.\n\n¿Cómo se llama ella, y lo prefieres digital o impreso?",
                         "en": "Hi {nombre}! I'm Sofía, {artista}'s assistant. Your Ombré Powder Brows gift certificate ($397) is saved.\n\nWhat's her name, and would you like it digital or printed?"}},
    "voucherWords": {
        "es": {"cta": "Apartar su certificado", "send": "Apartar el certificado", "sticky": "Apartar certificado", "few": "Solo 25 certificados a este precio",
               "left": "Quedan {0} de {1} certificados a {2}", "title": "Certificado de regalo: Cejas Ombré Powder", "formTitle": "Aparta su certificado",
               "formSub": "Deja tu nombre y tu celular y te llamamos para confirmarlo. No pagas nada en línea.", "fieldsTitle": "¿A nombre de quién apartamos el certificado?",
               "payLaterBig": "Apártalo hoy, sin pago en línea", "doneTitle": "¡Listo, {0}! Su certificado está apartado",
               "doneTexted": "Sofía, la asistente de {0}, te va a escribir por texto para confirmarlo.", "doneSaved": "Toma una captura de pantalla de esta página.",
               "validUntil": "Apartado hasta el {0}. Te llamamos antes para confirmarlo.", "nextTitle": "¿Quieres hablar con Yoly?",
               "optCall": "Agendar una llamada con {0}", "optCallText": "{0} minutos por teléfono para apartarlo y resolver tus dudas.",
               "soldTitle": "Ya se apartaron los certificados de invierno a {0}", "waitText": "Déjanos tus datos y te avisamos si se libera uno."},
        "en": {"cta": "Save her certificate", "send": "Save the certificate", "sticky": "Save certificate", "few": "Only 25 certificates at this price",
               "left": "{0} of {1} certificates left at {2}", "title": "Gift certificate: Ombré Powder Brows", "formTitle": "Save her certificate",
               "formSub": "Leave your name and cell and we'll call you to confirm it. Nothing to pay online.", "fieldsTitle": "Whose name should we save the certificate under?",
               "payLaterBig": "Save it today, no online payment", "doneTitle": "Done, {0}! Her certificate is saved",
               "doneTexted": "Sofía, {0}'s assistant, will text you to confirm it.", "doneSaved": "Take a screenshot of this page.",
               "validUntil": "Saved through {0}. We'll call you before then to confirm it.", "nextTitle": "Want to talk to Yoly?",
               "optCall": "Book a call with {0}", "optCallText": "{0} minutes on the phone to save it and answer your questions.",
               "soldTitle": "The winter certificates at {0} are gone", "waitText": "Leave your details and we'll let you know if one opens up."}},
    "followups": [
        {"channel": "sms", "delayMinutes": 0, "body": "Hola {nombre}, soy {asistente}, la asistente de {artista}. Vi que apartaste el certificado de regalo de cejas Ombré. ¿Cómo se llama ella?",
         "bodyEn": "Hi {nombre}, this is {asistente}, {artista}'s assistant. I saw you saved the Ombré brows gift certificate. What's her name?"},
        {"channel": "sms", "delayMinutes": 1440, "body": "Hola {nombre}, para tener el certificado listo a tiempo, ¿lo prefieres digital o impreso?",
         "bodyEn": "Hi {nombre}, to have the certificate ready in time, would you like it digital or printed?"},
        {"channel": "sms", "delayMinutes": 2880, "body": "{nombre}, ¿a qué hora te queda mejor una llamada rápida con {artista} para confirmarlo? Son 5 minutos.",
         "bodyEn": "{nombre}, what time works for a quick call with {artista} to confirm it? It takes 5 minutes."},
        {"channel": "sms", "delayMinutes": 5760, "body": "{nombre}, solo apartamos certificados mientras quedan de los 25 de invierno. ¿Sigues interesado en el de ella?",
         "bodyEn": "{nombre}, we only hold certificates while the 25 winter ones last. Still interested in hers?"}],
}

sorteo = base(["voucher", "sorteo-invierno"]) | {
    "words": SORTEO_WORDS,
    "es": {
        "headline": "Gana tus Cejas Ombré Powder (valor $550)",
        "sub": "¿Te imaginas despertar sin dibujarte las cejas? Para celebrar el invierno en Salinas, Yoly regala una sesión de Cejas Ombré Powder. Participar es gratis y te toma 20 segundos.",
        "priceNote": "Sin compra necesaria", "scarcity": "Cierra el 1 de enero",
        "proof": ["Trabajo real de Yoly", "Ganadora el 2 de enero", "Sin compra necesaria"],
        "resultsTitle": "Lo que te puedes ganar", "resultsText": "Trabajo real de Yoly, sin filtros.",
        "forYouTitle": "Participa si…",
        "forYou": ["Te dibujas las cejas todos los días", "Tus cejas son delgadas o disparejas", "Vives en Salinas, Monterey o cerca", "Tienes 18 años o más"],
        "steps": [{"title": "Te registras gratis", "text": "Solo tu nombre y tu celular. No tienes que comprar nada."},
                  {"title": "Te confirmamos por texto", "text": "Sofía, la asistente de Yoly, te escribe para confirmar que ya participas."},
                  {"title": "Elegimos a la ganadora", "text": "El 2 de enero, al azar. Si ganas, te avisamos por texto a este mismo número."}],
        "aboutTitle": "Hola, soy Yoly", "aboutText": ABOUT_ES,
        "includesTitle": "El premio",
        "includes": ["Primera sesión de Cejas Ombré Powder", "Diseño a tu medida frente al espejo", "Valor total: $550"],
        "faq": [{"q": "¿Tengo que comprar algo?", "a": "No. Participar es gratis."},
                {"q": "¿Cuándo eligen a la ganadora?", "a": "El sorteo cierra el 1 de enero a las 11:59 p. m. (hora del Pacífico) y elegimos a la ganadora al azar el 2 de enero."},
                {"q": "¿Cómo me entero si gané?", "a": "Te escribimos por texto a este número (o por mensaje directo si participaste en Instagram). Tienes 48 horas para responder; si no, elegimos a otra ganadora."},
                {"q": "¿El retoque está incluido?", "a": f"No. El premio es la primera sesión. El retoque a las 6 semanas cuesta {RETOQUE} aparte."},
                {"q": "¿Quién puede participar?", "a": "Mayores de 18 años que vivan en el área de Salinas y Monterey. Registrarte aquí te da 1 boleto; también puedes sumar boletos con las acciones del post fijado en Instagram @yolybrowstudio."}],
        "depositNote": "Sin compra necesaria", "location": LOC_ES},
    "en": {
        "headline": "Win Ombré Powder Brows ($550 value)",
        "sub": "Imagine waking up without drawing on your brows. To celebrate winter in Salinas, Yoly is giving away an Ombré Powder Brows session. Entering is free and takes 20 seconds.",
        "priceNote": "No purchase necessary", "scarcity": "Closes January 1",
        "proof": ["Yoly's real work", "Winner on January 2", "No purchase necessary"],
        "resultsTitle": "What you can win", "resultsText": "Yoly's real work, no filters.",
        "forYouTitle": "Enter if…",
        "forYou": ["You fill in your brows every day", "Your brows are thin or uneven", "You live in or near Salinas or Monterey", "You're 18 or older"],
        "steps": [{"title": "Enter for free", "text": "Just your name and cell. No purchase necessary."},
                  {"title": "We confirm by text", "text": "Sofía, Yoly's assistant, texts you to confirm you're entered."},
                  {"title": "We pick the winner", "text": "On January 2, at random. If you win, we text you at this number."}],
        "aboutTitle": "Hi, I'm Yoly", "aboutText": ABOUT_EN,
        "includesTitle": "The prize",
        "includes": ["First Ombré Powder Brows session", "Custom design in the mirror", "Total value: $550"],
        "faq": [{"q": "Do I have to buy anything?", "a": "No. Entering is free."},
                {"q": "When do you pick the winner?", "a": "The giveaway closes January 1 at 11:59 p.m. Pacific and we pick the winner at random on January 2."},
                {"q": "How will I know if I won?", "a": "We text you at this number (or DM you if you entered on Instagram). You have 48 hours to reply; otherwise we pick another winner."},
                {"q": "Is the touch-up included?", "a": f"No. The prize is the first session. The 6-week touch-up is {RETOQUE} separately."},
                {"q": "Who can enter?", "a": "Anyone 18 or older living in the Salinas and Monterey area. Signing up here gives you 1 entry; you can add entries with the actions on the pinned Instagram post @yolybrowstudio."}],
        "depositNote": "No purchase necessary", "location": LOC_EN},
    "voucher": {"days": 30, "since": "2026-12-02", "total": 5000, "ticket": False, "colors": VCOLORS,
                "photos": [M + "resultado-4.jpg", M + "result-3.jpg"],
                "banner": {"es": "Sorteo de invierno · Valor $550", "en": "Winter giveaway · $550 value"},
                "bullets": {"es": ["Primera sesión de Cejas Ombré Powder", "Diseño a tu medida", "Participar es gratis, sin compra", "Cierra el 1 de enero", "Ganadora al azar el 2 de enero"],
                            "en": ["First Ombré Powder Brows session", "Custom design", "Free to enter, no purchase", "Closes January 1", "Winner picked at random on January 2"]},
                "fine": {"es": f"Sin compra necesaria. Mayores de 18 años que vivan en el área de Salinas y Monterey, CA. Hay dos formas de participar en el mismo sorteo: registrarte gratis en esta página (1 boleto por persona) o con las acciones del post fijado en Instagram @yolybrowstudio (1 boleto por cada acción: seguir la página, dar like, comentar etiquetando a una amiga distinta y compartir en tu historia). Cierra el 1 de enero de 2027 a las 11:59 p. m. (hora del Pacífico). Ganadora elegida al azar el 2 de enero de 2027; le avisamos por texto o por mensaje directo de Instagram y tiene 48 horas para responder. Premio: primera sesión de Cejas Ombré Powder en Yoly Brow Studio (valor $550), sujeto a consulta previa. El retoque de las 6 semanas ({RETOQUE}) no está incluido. No es transferible ni canjeable por dinero. Esta promoción no está patrocinada, avalada ni administrada por Meta, Facebook o Instagram.",
                         "en": f"No purchase necessary. Open to people 18+ living in the Salinas and Monterey, CA area. There are two ways to enter the same giveaway: sign up free on this page (1 entry per person) or do the actions on the pinned Instagram post @yolybrowstudio (1 entry per action: follow, like, comment tagging a different friend, share to your story). Closes January 1, 2027 at 11:59 p.m. Pacific. Winner picked at random on January 2, 2027; we text or Instagram-DM the winner, who has 48 hours to reply. Prize: first Ombré Powder Brows session at Yoly Brow Studio ($550 value), subject to a consultation. The 6-week touch-up ({RETOQUE}) is not included. Not transferable or redeemable for cash. This promotion is not sponsored, endorsed or administered by Meta, Facebook or Instagram."},
                "opener": {"es": "se registró gratis en el sorteo de invierno de Yoly Brow Studio para ganar una sesión de Cejas Ombré Powder (valor $550). No pidió ningún descuento ni voucher: es un boleto del sorteo. Dale las gracias, dile que ya está participando y que elegimos a la ganadora al azar el 2 de enero y le avisamos por este mismo número. Pregúntale si alguna vez se ha hecho cejas permanentes."},
                "text": {"es": "¡Hola {nombre}! Soy Sofía, la asistente de {artista}. Ya estás participando en el sorteo de Cejas Ombré Powder (valor $550).\n\nElegimos a la ganadora el 2 de enero y te avisamos por aquí.\n\n¿Alguna vez te has hecho cejas permanentes?",
                         "en": "Hi {nombre}! I'm Sofía, {artista}'s assistant. You're entered in the Ombré Powder Brows giveaway ($550 value).\n\nWe pick the winner on January 2 and will let you know here.\n\nHave you ever had permanent brows done?"}},
    "voucherWords": {
        "es": {"cta": "Quiero participar", "send": "Participar gratis", "sticky": "Participar gratis", "few": "Sorteo abierto hasta el 1 de enero",
               "title": "Sorteo: Cejas Ombré Powder", "formTitle": "Participa gratis", "formSub": "Solo tu nombre y tu celular. No tienes que comprar nada.",
               "fieldsTitle": "¿A nombre de quién va tu boleto?", "payLaterBig": "Participa gratis, sin compra", "doneTitle": "¡Listo, {0}! Ya estás participando",
               "doneTexted": "Sofía, la asistente de {0}, te va a escribir por texto para confirmarlo.", "doneSaved": "Ya quedaste registrada.",
               "codeLabel": "Tu número de boleto", "validUntil": "Elegimos a la ganadora el 2 de enero y te avisamos por texto.", "nextTitle": "Mientras tanto",
               "optCall": "Agenda tu llamada gratis con {0}", "optCallText": "{0} minutos por teléfono para resolver tus dudas de cejas.",
               "orText": "O contéstale a Sofía por texto.", "soldTitle": "El sorteo ya cerró", "waitText": "Déjanos tus datos y te avisamos del próximo."},
        "en": {"cta": "I want to enter", "send": "Enter for free", "sticky": "Enter for free", "few": "Giveaway open until January 1",
               "title": "Giveaway: Ombré Powder Brows", "formTitle": "Enter for free", "formSub": "Just your name and cell. No purchase necessary.",
               "fieldsTitle": "Whose name is the entry under?", "payLaterBig": "Enter free, no purchase", "doneTitle": "Done, {0}! You're entered",
               "doneTexted": "Sofía, {0}'s assistant, will text you to confirm.", "doneSaved": "You're registered.",
               "codeLabel": "Your entry number", "validUntil": "We pick the winner on January 2 and will text you.", "nextTitle": "In the meantime",
               "optCall": "Book your free call with {0}", "optCallText": "{0} minutes on the phone to answer your brow questions.",
               "orText": "Or just reply to Sofía by text.", "soldTitle": "The giveaway is closed", "waitText": "Leave your details and we'll tell you about the next one."}},
    "followups": [
        {"channel": "sms", "delayMinutes": 0, "body": "Hola {nombre}, soy {asistente}, la asistente de {artista}. Ya estás participando en el sorteo de cejas Ombré. ¿Alguna vez te has hecho cejas permanentes?",
         "bodyEn": "Hi {nombre}, this is {asistente}, {artista}'s assistant. You're entered in the Ombré brows giveaway. Have you ever had permanent brows done?"},
        {"channel": "sms", "delayMinutes": 2880, "body": "Hola {nombre}, mientras llega el sorteo: este invierno {artista} tiene 15 cupos de cejas Ombré a $397 (valor $550). ¿Te cuento cómo funciona?",
         "bodyEn": "Hi {nombre}, while you wait for the giveaway: this winter {artista} has 15 Ombré brow spots at $397 ($550 value). Want me to tell you how it works?"},
        {"channel": "sms", "delayMinutes": 10080, "body": "{nombre}, ¿qué te gustaría más, cejas más definidas o más naturales? Así te cuento lo que {artista} recomienda para ti.",
         "bodyEn": "{nombre}, would you like brows that are more defined or more natural? I'll tell you what {artista} recommends for you."}],
}


def q(s):
    return "'" + s.replace("'", "''") + "'"


def row(slug, name, service, content):
    svc = q(service) if service else "null"
    return (f"insert into funnels (workspace_id, slug, name, service_id, consult_service_id, active, content)\n"
            f"values ({q(WS)}, {q(slug)}, {q(name)}, {svc}, {q(CONSULT)}, true, {q(json.dumps(content, ensure_ascii=False))}::jsonb)\n"
            f"on conflict (workspace_id, slug) do update set name = excluded.name, service_id = excluded.service_id,\n"
            f"  consult_service_id = excluded.consult_service_id, active = true, content = excluded.content, updated_at = now();\n")


sql = ["-- Yoly Brow Studio · Winter 2026 ad funnels (generated by gen_funnels.py). Safe to run twice.",
       "-- Pages: yolybrowstudio.com/voucher/invierno · /voucher/regalo-navidad · /voucher/sorteo", "begin;",
       row("invierno", "Invierno: Cejas Ombré Powder $397 (anuncio)", OMBRE_PROMO, invierno),
       row("regalo-navidad", "Regalo de Navidad: Cejas Ombré Powder $397", OMBRE_PROMO, regalo),
       row("sorteo", "Sorteo: Cejas Ombré Powder (valor $550)", None, sorteo),
       "commit;"]
out = pathlib.Path(__file__).with_name("seed-yoly-invierno.sql")
out.write_text("\n".join(sql) + "\n")
print(out, out.stat().st_size)

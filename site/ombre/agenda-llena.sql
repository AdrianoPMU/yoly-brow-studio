-- Yoly Brow Studio: the `reserva` funnel behind https://yolybrowstudio.com/promo/ (no voucher).
-- Replaces the content of her existing `reserva` row, which still carries the voucher ticket, voucher cap and shared photo.
-- Touches only this one row of `funnels`. No services, prices, leads or messages change. Safe to run twice.
begin;

insert into public.funnels (workspace_id, slug, name, service_id, consult_service_id, active, content)
select w.id, 'reserva', 'Reserva Ombré $397 (sin voucher)', s.id, c.id, true,
  $json${
  "es": {
    "faq": [
      {
        "q": "¿Cómo eligen la forma y el color?",
        "a": "Yoly trabaja contigo para crear la forma que le va a tu rostro. Antes de empezar, mide tu ceja y definen el estilo: suave y natural, o un poco más definido. El tono se elige según tu piel y tu pelo. Nada empieza hasta que estés conforme con el dibujo frente al espejo."
      },
      {
        "q": "No quiero cejas gruesas tipo bloque",
        "a": "Es el miedo más común. El efecto ombré queda suave y difuminado al inicio de la ceja y más definido hacia la cola, como maquillaje ligero. Los primeros días se ven más intensas y luego se suavizan mientras sanan."
      },
      {
        "q": "¿Duele?",
        "a": "La mayoría lo describe como una molestia ligera. Normalmente se usa anestesia tópica y Yoly te pregunta cómo vas durante toda la cita."
      },
      {
        "q": "¿Cuánto duran?",
        "a": "Normalmente de 1 a 3 años, según tu tipo de piel y tus cuidados."
      },
      {
        "q": "¿Quién no es candidata?",
        "a": "La mayoría sí puede. No se hace durante embarazo o lactancia, y algunos medicamentos o problemas activos de piel en la ceja son razón para esperar. Si ya te hiciste microblading o cejas antes, elige la llamada gratis con Sol para revisar tu caso antes de pagar depósito."
      },
      {
        "q": "¿Para qué es el depósito?",
        "a": "Los $75 apartan tu día y tu hora y se descuentan de los $397. Puedes cambiar tu fecha una vez avisando 48 horas antes. Si el día de tu cita no te encanta el diseño, no seguimos y te devolvemos el depósito. ¿Prefieres hablar antes de pagar? Agenda la llamada gratis con Sol."
      },
      {
        "q": "¿El retoque está incluido?",
        "a": "El precio especial de $397 cubre tu primera sesión completa. El retoque a las 6 semanas se cobra aparte."
      }
    ],
    "sub": "Ombré Powder Brows con Yoly en Monterey, CA: un acabado suave y empolvado, diseñado para tu rostro.",
    "proof": [
      "Certificada en Microblading y Powder Brows",
      "Te atendemos en español"
    ],
    "steps": [
      {
        "title": "Responde 4 preguntas",
        "text": "Confirmamos que puedes venir a Monterey, CA y si eres candidata."
      },
      {
        "title": "Elige cómo prefieres empezar",
        "text": "Aparta en línea con $75 o agenda una llamada gratis de 15 min con Sol."
      },
      {
        "title": "Diseño a tu medida",
        "text": "Yoly dibuja la forma contigo frente al espejo y nada empieza hasta que te encante."
      },
      {
        "title": "Retoque a las 6 semanas",
        "text": "Para perfeccionar color y forma cuando sanaste. Se cobra aparte."
      }
    ],
    "forYou": [
      "Te rellenas las cejas todos los días y ya te cansaste",
      "Tus cejas son delgadas, disparejas o tienen huecos",
      "Quieres un acabado suave y natural",
      "Quieres verte arreglada también en el gym, la playa o recién levantada"
    ],
    "headline": "¿Cansada de maquillarte las cejas todas las mañanas?",
    "includes": [
      "Diseño y mapeo a tu medida frente al espejo",
      "Tu primera sesión de Ombré Powder Brows",
      "Instrucciones de cuidado"
    ],
    "location": "Monterey, CA",
    "aboutText": "Soy Yoly, la mujer detrás de Yoly Brow Studio. Sé lo que es sentirte insegura sin maquillaje o perder tiempo cada mañana intentando que tus cejas queden iguales. Diseñamos juntas tu forma ideal y solo seguimos cuando te encante lo que ves. Certificada en Microblading y Powder Brows.",
    "priceNote": "Precio especial $397 (normal $550)",
    "aboutTitle": "Hola, soy Yoly",
    "depositNote": "Aparta tu cita en línea con $75 o agenda una llamada gratis con Sol",
    "forYouTitle": "Es para ti si…",
    "resultsText": "Clientas de Yoly, sin filtros.",
    "resultsTitle": "Resultados reales",
    "depositPolicy": [
      "Tu depósito de $75 se descuenta del precio total ($322 el día de tu cita)",
      "Puedes cambiar tu fecha una vez avisando 48 horas antes",
      "Si no te encanta el diseño, no seguimos y te devolvemos tu depósito",
      "Pago seguro con tarjeta en Square"
    ],
    "includesTitle": "Qué incluye tu precio"
  },
  "en": {
    "faq": [
      {
        "q": "How do you choose the shape and color?",
        "a": "Yoly maps your brows with you. Before starting, you measure and talk through your style: soft and natural, or a bit more defined. Pigment is matched to your skin tone and hair. Nothing starts until you’re happy with the shape at the mirror."
      },
      {
        "q": "I don’t want thick, blocky brows",
        "a": "That’s the #1 fear. Ombré shading is soft at the front of the brow and more defined toward the tail, like light makeup. Color looks deeper the first few days and softens as your skin heals."
      },
      {
        "q": "Does it hurt?",
        "a": "Most clients describe it as mild discomfort. A topical numbing cream is usually used and Yoly checks in with you throughout."
      },
      {
        "q": "How long do they last?",
        "a": "Usually 1 to 3 years, depending on your skin type and aftercare."
      },
      {
        "q": "Who isn’t a candidate?",
        "a": "Most people can. We wait during pregnancy or breastfeeding, and some medications or active skin conditions on the brow are reasons to wait. If you’ve had microblading or brow pigment before, choose the free call with Sol so your case is checked before any deposit."
      },
      {
        "q": "What is the deposit for?",
        "a": "The $75 holds your day and time and comes off the $397. You can move your date once with 48 hours’ notice. If you don’t love the design on the day, we stop and refund your deposit. Want to talk before paying? Book the free call with Sol."
      },
      {
        "q": "Is the touch-up included?",
        "a": "The $397 special price covers your full first session. The 6-week touch-up is billed separately."
      }
    ],
    "sub": "Ombré Powder Brows with Yoly in Monterey, CA: a soft, powdery finish designed for your face.",
    "proof": [
      "Certified in Microblading and Powder Brows",
      "Spanish spoken"
    ],
    "steps": [
      {
        "title": "Answer 4 questions",
        "text": "We confirm you can visit Monterey, CA and that you’re a candidate."
      },
      {
        "title": "Choose how to start",
        "text": "Book online with a $75 deposit or schedule a free 15-min call with Sol."
      },
      {
        "title": "A design made for you",
        "text": "Yoly maps your shape with you at the mirror and nothing starts until you love it."
      },
      {
        "title": "6-week touch-up",
        "text": "To perfect color and shape once healed. Billed separately."
      }
    ],
    "forYou": [
      "You fill in your brows every day and you’re tired of it",
      "Your brows are thin, uneven or have gaps",
      "You want a soft, natural finish",
      "You want to look put-together at the gym, the beach or right out of bed"
    ],
    "headline": "Tired of filling in your brows every morning?",
    "includes": [
      "Custom brow mapping and design at the mirror",
      "Your first Ombré Powder Brows session",
      "Aftercare instructions"
    ],
    "location": "Monterey, CA",
    "aboutText": "I’m Yoly, the woman behind Yoly Brow Studio. I know what it’s like to feel insecure without makeup or spend every morning trying to get your brows even. We design your shape together and only move forward when you love what you see. Certified in Microblading and Powder Brows.",
    "priceNote": "Special price $397 (regularly $550)",
    "aboutTitle": "Hi, I’m Yoly",
    "depositNote": "Book online with a $75 deposit or schedule a free call with Sol",
    "forYouTitle": "This is for you if…",
    "resultsText": "Yoly’s clients, no filters.",
    "resultsTitle": "Real results",
    "depositPolicy": [
      "Your $75 deposit comes off the total ($322 due on the day)",
      "You can move your date once with 48 hours’ notice",
      "If you don’t love the design, we stop and refund your deposit",
      "Secure card checkout with Square"
    ],
    "includesTitle": "What your price includes"
  },
  "link": {
    "questions": [
      {
        "es": {
          "q": "¿Estás embarazada o en lactancia?",
          "options": [
            "No",
            "Sí"
          ]
        },
        "stop": [
          1
        ]
      }
    ]
  },
  "media": {
    "results": [
      {
        "video": "/media/yoly-brow-studio/result-1.mp4",
        "poster": "/media/yoly-brow-studio/result-1.jpg"
      },
      {
        "video": "/media/yoly-brow-studio/result-2.mp4",
        "poster": "/media/yoly-brow-studio/result-2.jpg"
      },
      {
        "video": "/media/yoly-brow-studio/result-3.mp4",
        "poster": "/media/yoly-brow-studio/result-3.jpg"
      },
      {
        "video": "/media/yoly-brow-studio/result-4.mp4",
        "poster": "/media/yoly-brow-studio/result-4.jpg"
      }
    ],
    "artistPhoto": "/media/yoly-brow-studio/hero.jpg"
  },
  "theme": {
    "soft": "#F1DCD5",
    "accent": "#944E46"
  },
  "address": "Monterey, CA",
  "options": {
    "phone": true,
    "deposit": true,
    "inperson": false
  },
  "pixelId": "1642823290759521",
  "instagramUrl": "https://www.instagram.com/yolybrowstudio/",
  "regularPriceCents": 55000
}$json$::jsonb
  -- keep the analytics key her pages already use
  || coalesce((
    select jsonb_build_object('posthog', f.content->'posthog') from public.funnels f
    where f.workspace_id = w.id and f.slug in ('reserva', 'ombre') and f.content ? 'posthog'
    order by (f.slug = 'reserva') desc limit 1
  ), '{}'::jsonb)
from public.workspaces w
join public.services s on s.workspace_id = w.id and s.id = 'cd26d7af-6d89-46e3-a272-c7dc70d371db'
  and s.price_cents = 39700 and s.deposit_cents = 7500
join public.services c on c.workspace_id = w.id and c.id = 'e8b58a2f-1982-4de7-b8e6-8d8fc487faf6'
where w.id = '8ec38ff6-9e02-4ebf-a2b2-96f4ca9ae0cb' and w.slug = 'yoly-brow-studio'
on conflict (workspace_id, slug) do update set
  name = excluded.name,
  service_id = excluded.service_id,
  consult_service_id = excluded.consult_service_id,
  active = true,
  content = excluded.content,
  voucher_run_at = null,
  voucher_alerted_on = null;

-- Stop (and roll back) if nothing was written, e.g. her service price or deposit changed since this was written.
do $check$
begin
  if not exists (
    select 1 from public.funnels
    where workspace_id = '8ec38ff6-9e02-4ebf-a2b2-96f4ca9ae0cb' and slug = 'reserva' and updated_at = now()
  ) then
    raise exception 'reserva was not written: check the service id, price and deposit for yoly-brow-studio';
  end if;
end
$check$;

commit;

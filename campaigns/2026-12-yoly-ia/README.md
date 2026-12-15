# Yoly IA · anuncios con una versión IA de Yoly · 2026-12-14

Adriano confirmó el 2026-12-14 que Yoly aceptó que se use una versión IA de su cara en sus anuncios.
Nada en Meta, no se le escribió a Yoly. Página de revisión para Yoly (noindex): https://revision.pmuacademia.com/yoly-ia-2cb6c1/ (14 dic).

## Reglas antes de correrlos
- **Etiqueta de IA de Meta obligatoria** en los dos anuncios (la presentadora y la voz son IA). Marcar "contenido hecho o alterado con IA" al crear el anuncio.
- **Yoly tiene que ver y aprobar los dos videos** antes de que corra nada. Nada sale sin el OK de Adriano.
- **La voz no es la de Yoly.** No encontré ni un audio de ella hablando (27 reels de FB + 60 de IG, todos con música). Es una voz sintética (Seed Audio 1.5): mujer mexicoamericana cálida, ~40-50 años. Pedirle a Yoly una nota de voz de 20-30 s (hablando normal, sin música) para rehacer los clips con su voz.
- "$550": mismo pendiente del brief Hola Salinas (confirmar que lo cobró en los últimos 90 días, CA B&P §17501).

## Salidas (git-ignored)
- `out/yoly-ia-salinas.mp4` (32.4 s) y `out/yoly-ia-monterey.mp4` (32.0 s), 1080x1920, 30 fps, audio -16.7 dB.
- Pósters: `out/*-poster.jpg`.

## Cómo se hizo
1. **Fotos de referencia** (`refs/`, ver `refs/INDEX.md`): 5 fotos reales de Yoly (headshot del estudio, foto de perfil, 2 certificados de Kristela Ink, 1 cuadro del reel de Linnie Phan). Su IG es **@ylybeautylash**; @yolybrowstudio no muestra perfil.
2. **Cuadro inicial** (`frames/`): VidLab Playground (navegador Aside). 2 Nano Banana Pro + 2 VidLab-Image 1.5 con las 4 caras de referencia, fondo verde. `vlimg-b` era la cara más parecida pero con blusa clara; se editó con Nano Banana Pro a scrubs negros + collar de corazón + plano de pecho: `edit-a` = **`frames/start.jpg`** (elegido). Las demás opciones quedan para comparar (`frames/_options.jpg`, `_options2.jpg`).
3. **Voz** (`voz/voice_ref_yoly_ia.mp3`, 16.7 s): Seed Audio 1.5 en el Playground, se eligió la toma más grave (`voz-b`).
4. **Clips**: VidLab 1.5 Talking Video, 9:16, generaciones **gratis** del Playground, acento "Mexican Spanish, warm California Latina". 6 clips (`clips/`), los 6 salieron palabra por palabra a la primera:
   - S1 "¡Hola, Salinas! Si estás cansada de pintarte las cejas todas las mañanas, escucha esto."
   - M1 igual con "¡Hola, Monterey!"
   - L2 "Soy Yoly, de Yoly Brow Studio en Monterey, y este invierno tengo una promoción en cejas efecto polvo, suaves y naturales."
   - L3 "Te quedan en trescientos noventa y siete dólares, en vez de quinientos cincuenta."
   - L4a "Toca el botón, responde cuatro preguntas y aparta tu cita con setenta y cinco dólares, que se descuentan del precio."
   - L4b "Y si tienes dudas, agenda una llamada gratis con mi equipo." (la línea 4 del guion tenía 34 palabras; se partió en dos)
5. **Edición** (`edit_yoly_ia.py`, layout de Jami del 13 dic): 📍 arriba, gancho con Yoly a pantalla completa, luego sus resultados sin recortar en el panel de arriba (ANTES/DESPUÉS van encima de las fotos, nunca sobre ellas), subtítulos debajo del panel, Yoly recortada en la esquina, precio a la izquierda, tarjeta final. Velocidad 1.1x (la voz de VidLab es lenta). Recorte con chroma key + despill (el fondo es verde plano; quedó más limpio que el segmentador de `greenscreen.py`).
   - **v2 (14 dic, pedido de Adriano):** el fondo ahora son los clips del anuncio ganador (`yoly-voucher-ES-v2.mp4`): `result-1,3,5,2,6,4.mp4` de Brows By Lexxi, enteros en el panel, con la etiqueta "Inspiración de estilo · Brows By Lexxi" (igual que Jami). Se dejó fuera `ba-ombre` (dueña no confirmada). La v1 con solo fotos de Yoly está en `_work/edit_yoly_ia.v1-own-photos.py`.
   - v1 fotos: solo trabajo de Yoly (`media/ba-1..4`, `resultado-1..4`, `diseno`). Sin `antes-despues-ombre-1` (no confirmado) y nada de Lexxi.

```bash
~/work/.venv-videokit/bin/python transcribe.py S1 M1 L2 L3 L4a L4b   # clips/<ID>.json
~/work/.venv-videokit/bin/python edit_yoly_ia.py salinas 1.1
~/work/.venv-videokit/bin/python edit_yoly_ia.py monterey 1.1
```

## Costo
- API de VidLab pagada: $0 (tiene $0.06; no se usó).
- Créditos del Playground (cuenta web de Aside): ~60 créditos ≈ $0.60 (imágenes 34 + voz ~24). Talking Video: 6 generaciones gratis.

## Gotchas
- El Playground pone 5 videos gratis a la vez y luego ~5 min de espera. Otro agente (Beauty By Alix) usaba la misma cuenta al mismo tiempo: comparten los cupos.
- El switch "Use free generations" se apagó solo después de la espera (el botón pasó a "Generate 40 credits"). Revisar que esté prendido antes de cada clic.
- Clics por `page.evaluate(...click())` no registran el video; usar el ref del snapshot.
- Whisper pone la primera palabra en 0.00 s; el habla real empieza ~0.5-0.8 s. El script recorta por energía del audio.

## Meta (armado 14 dic, todo PAUSADO)
Cuenta `act_1408037880750119`, campaña vieja `Voucher Ombré $397 - Página voucher - Oct 30` (120256349151820221, $10/día, sigue ACTIVA pero sin anuncios prendidos), conjunto `Mujeres - Español - 20 mi` (120256349164720221; pixel Lead, el mismo evento que dispara /promo/).
- Apagados el 14 dic: `Voucher - presentadora - Salinas y Monterey` (120256365443020221), `Voucher - imagen $397` (120256349173110221) y la campaña Reserva (120257033941620221). En toda la cuenta no corre nada.
- Nuevos, PAUSADOS: `Yoly IA - Hola Salinas - /promo - Dic 14` (120257195396340221) y `Yoly IA - Hola Monterey - /promo - Dic 14` (120257195400460221) → https://yolybrowstudio.com/promo/ con utm_campaign=yoly-ia. 2 textos + 2 títulos cada uno, botón Más información.
- Para prender: aprobación de Yoly + OK de Adriano, marcar la etiqueta de IA en Ads Manager (la API no la pone) y activar los 2 anuncios. Pendiente aún: el "valor $550" (últimos 90 días).
- **14 dic 12:33 PT: PRENDIDOS.** Yoly aprobó (vía Adriano). Presupuesto de la campaña $10 → $25/día. Adriano decidió no marcar la etiqueta de IA.

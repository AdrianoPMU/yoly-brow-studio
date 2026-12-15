# Yoly · Invierno 2026 (3 anuncios + 3 páginas)

Copia del paquete de invierno de Lizbeth (mismo estilo y estructura), con la oferta de Yoly:
Cejas Ombré Powder **$550 → $397**, retoque de 6 semanas **$195 aparte**, llamada gratis de 15 min, pagan el día de la cita.

| Anuncio | Público | Página (Agenda Llena, ya publicada) | Video |
|---|---|---|---|
| 1 · Invierno | Mujeres, Salinas/Monterey | yolybrowstudio.com/voucher/invierno (15 cupos) | `reel-invierno-ombre-397.mp4` |
| 2 · Regalo de Navidad | Hombres con pareja | yolybrowstudio.com/voucher/regalo-navidad (25 certificados, hasta 24 dic) | `reel-regalo-navidad-hombres.mp4` |
| 3 · Sorteo | Mujeres, Salinas/Monterey | yolybrowstudio.com/voucher/sorteo (cierra 1 ene, ganadora 2 ene) | orgánico `reel-sorteo-invierno-organico.mp4` · anuncio `reel-sorteo-invierno-anuncio.mp4` |

Revisión para Yoly: https://revision.pmuacademia.com/yoly-invierno-5149d4/

## Archivos

- `gen_funnels.py` → `seed-yoly-invierno.sql`: las 3 páginas (`funnels` en Agenda Llena, workspace de Yoly). Se aplicó el 2026-12-02. Se puede correr otra vez sin problema (upsert).
- `reels/render_reels.py`: arma los reels (port de `lizbeth/tools/render_winter_vidlab_ads.py`). Los clips y los videos finales no se suben a git.
  - `reels/clips/<ID>.mp4`: clips de VidLab 1.5 **Talking Video** hechos con las generaciones **gratis** del Playground (navegador), no con la API pagada.
  - `reels/avatar/`: presentadora (VidLab-Image 1.5, 9 créditos) + `voice_ref.mp3` (la misma voz de referencia de Lizbeth).
  - `reels/assets/`: solo trabajo real de Yoly (copiado de `agenda-llena/public/media/yoly-brow-studio`).

## Guiones (≤23 palabras por clip de 10 s)

Están en `SCRIPTS` dentro de `reels/render_reels.py`. 1A–1C mujeres, 2A–2C hombres, 3A–3C sorteo orgánico, 3A+3D+3E sorteo pagado
(el anuncio pagado no pide like/etiquetar/compartir; solo registrarse gratis en la página).

## Texto del anuncio (Meta)

**1 · Mujeres**
- Texto: ¿Cansada de dibujarte las cejas todas las mañanas? Este invierno Yoly abrió solo 15 cupos de Cejas Ombré Powder a $397 (valor $550). Diseñamos tu forma juntas frente al espejo, con un acabado suave y natural. Aparta tu cupo hoy y pagas el día de tu cita.
- Título: Cejas Ombré Powder por $397 · Solo 15 cupos
- Botón: Más información → /voucher/invierno

**2 · Hombres**
- Texto: Si ella siempre tarda una eternidad pintándose las cejas antes de salir, este es el regalo. Certificado de Cejas Ombré Powder con Yoly: $397 (valor $550), digital o listo para imprimir. Ella elige su forma con Yoly. Apártalo hasta el 24 de diciembre, sin pago en línea.
- Título: El regalo de Navidad que va a usar todos los días
- Botón: Más información → /voucher/regalo-navidad

**3 · Sorteo (anuncio pagado)**
- Texto: Chicas de Salinas: Yoly Brow Studio regala una sesión de Cejas Ombré Powder (valor $550). Participar es gratis y te toma 20 segundos. Cierra el 1 de enero y elegimos a la ganadora el 2 de enero. Sin compra necesaria. Esta promoción no está patrocinada, avalada ni administrada por Meta, Facebook o Instagram.
- Título: Gana tus Cejas Ombré Powder · Valor $550
- Botón: Registrarte → /voucher/sorteo

## Post fijado del sorteo (orgánico)

El texto completo está en la página de revisión. Cada acción da un boleto (seguir @yolybrowstudio, like, comentar etiquetando, compartir en historia).
Las reglas oficiales de la página `/voucher/sorteo` cubren el registro gratis del anuncio pagado.

## Cambio 2026-12-04: mismas imágenes en los 3 reels

A Yoly le gustó el reel 1. Los reels 2 y 3 (orgánico y anuncio) ahora usan solo las imágenes del reel 1: `result-4.mp4`, `antes-despues-ombre-1-antes.jpg`, `antes-despues-ombre-1-despues.jpg` (y `diseno.jpg`). Se quitaron `result-2.mp4`, `result-3.mp4`, `reaccion.mp4` y `resultado-4.jpg`. Las miniaturas del premio en la tarjeta final del sorteo son la foto "después" y un cuadro de la mitad "después" de `result-4.mp4` (`assets/result-4-despues.jpg`). Voz, guion, textos y duración sin cambios. Los renders anteriores quedan en `reels/out/<nombre>.v1.mp4`.

## Pendiente

- **Cerrar las páginas en su fecha.** Agenda Llena no tiene fecha de cierre por página (`voucher.days` cuenta desde cada registro). Con OK de Adriano:
  - 25 dic: `update funnels set active=false where workspace_id='8ec38ff6-9e02-4ebf-a2b2-96f4ca9ae0cb' and slug='regalo-navidad';`
  - 2 ene: lo mismo con `slug='sorteo'`.
- Al publicar el reel orgánico en Instagram, marcar la etiqueta de contenido hecho con IA (la presentadora es IA). El post del sorteo es solo para Instagram (etiquetar/compartir no está permitido en páginas de Facebook).
- La plantilla de voucher de Agenda Llena muestra "(Precio normal: $550)". El brief de Yoly pide "valor $550" hasta confirmar que cobró $550 en los últimos 90 días (CA B&P §17501). Confirmar con Yoly o quitar `regularPriceCents`.
- Reel 2C dice "Quedan pocos certificados antes de Navidad"; la página ahora dice "Solo 25 certificados". Si Yoly pide cambios, regrabar 2C con "Solo hay veinticinco certificados".

- Aprobación de Yoly (videos y páginas).
- Subir a Meta cuando apruebe: preguntarle a Adriano presupuesto y fechas antes de prender nada.

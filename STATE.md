# STATE · Yoly invierno 2026 (copia del paquete de Lizbeth)

Branch: `feat/yoly-invierno-ads` · Notas: `campaigns/2026-12-invierno/README.md`

## /promo call-only (Dec 17)
- LIVE 2026-12-17: /promo/ (ES+EN) is call-only: deposit 0, short call with Yoly herself (no Sol), call+text consent box required (consentVersion 20261216call). $397 unchanged. Worker yoly-ombre version cd49cb69. main = 28d1e6b = live.
- /promo/graba/ videos (8 git-ignored mp4s in ~/Developer/yoly-brow-studio) were already missing on live before this deploy; a deploy from that checkout would restore them.
- privacy page still says the $50 deposit is processed by Square.

## /promo restore (Dec 16)
- `main` now holds everything: required text consent, $50 deposit ($347 on the day), Yoly makes the free call, 500+ / 5 stars, new before/afters. Deploy /promo ONLY from `main`, and diff live against it first.
- `feature/solid-tracking` and `feature/promo-v8` don't have these: merge `main` into them before any deploy.

## Hecho
- 3 páginas en vivo (Agenda Llena, workspace de Yoly), verificadas el 2026-12-02:
  /voucher/invierno ($397, 15 cupos) · /voucher/regalo-navidad (hasta 24 dic) · /voucher/sorteo (cierra 1 ene, ganadora 2 ene)
- Presentadora nueva (VidLab-Image 1.5, 9 créditos web) + voz de referencia de Lizbeth.
- 11 clips en VidLab 1.5 Talking Video con generaciones GRATIS del Playground (navegador, cuenta de Google gmail).
- `reels/render_reels.py` adaptado (paleta Lora/Poppins, $550→$397, retoque $195).
- Página de revisión: revision.pmuacademia.com/yoly-invierno-5149d4/

## Decisiones
- Precio de Yoly (de sus briefs de diciembre): valor $550 → $397, retoque $195. Fechas del sorteo como Lizbeth: 2 dic–1 ene, ganadora 2 ene.
- Solo trabajo real de Yoly en las tomas de prueba. Nada de fotos de Lexxi.
- El sorteo pagado solo pide registrarse; el orgánico usa follow/like/tag/share.
- Nada se prende en Meta sin presupuesto y OK de Adriano.

## Falta
- Desactivar /regalo-navidad el 25 dic y /sorteo el 2 ene (SQL en el README; pedir OK).
- Aprobación de Yoly (videos + páginas) por WhatsApp.
- Subir anuncios a Meta después de la aprobación.

## Apertura $397 (copia de Lizbeth /promo/apertura/cejas) · empezó 2026-12-09
Carpeta: `campaigns/2026-12-apertura/` (`make_hero.py`, fuentes de reels en `src/`, salidas en `out/`).
- Paso 1 (fondo): 6 opciones en `out/opciones.jpg`, esperando que Adriano elija. 1–4 son de sus reels de FB (8 dic, 24 nov, 10 nov, 23 oct); 5–6 son `media/ba-2/3` (no las vi en su página).
- Su IG no está ligado a su página de FB (1380000918520630) ni a la cuenta de anuncios `act_1408037880750119`: no hay API de IG. El riel "IG en vivo" saldría de los reels de su página de FB.
- Ella ya está en `price_v1` (/voucher, ombre). La página nueva va con su propio tráfico (campaña aparte, URL aparte, sin `priceTest`).
- Sin Zelle en `workspaces`; /promo usa Square ($75). Falta confirmar cuenta de tarjeta activa para el brazo B/C.

## "¡Hola Salinas!" refresh (copia de la estructura de Ali) · 2026-12-11
Brief: `campaigns/2026-12-hola-salinas/README.md`. El anuncio voucher bajó de 4.8% a 3.7% CTR y estuvo apagado del 1 al 10 dic (no es entrega). El de Ali: $4.37/lead con $20/día.
Videos listos: `campaigns/2026-12-hola-salinas/out/` (Salinas 36 s, Monterey 37 s). Falta: aprobación de Yoly; Adriano arma la campaña a mano.

## /promo/graba/ · Yoly se graba ella misma · 2026-12-11
En vivo: yolybrowstudio.com/promo/graba/ (noindex, sin pixel, sin links), con 3 anuncios UK de ejemplo (nunca usarlos en anuncios). Worker yoly-ombre 35b4865c (rangos 206 para iPhone + arreglo de /promo/graba sin diagonal).
Guion sin voucher: Hola Salinas → Yoly de Monterey, promoción de invierno → $397 vs $550 → 4 preguntas, $75 o llamada gratis. Drive: folders/1x1hhe0Xg5y_a8MMLvJITskn_pKzHmYzG
Falta: que suba sus videos; recortarla con greenscreen-ad sobre su trabajo.

## Yoly IA · Yoly en versión IA como presentadora · 2026-12-14
Carpeta: `campaigns/2026-12-yoly-ia/` (README). Yoly aceptó su cara en IA (Adriano, 14 dic).
Listos (locales, git-ignored): `out/yoly-ia-salinas.mp4` (32 s) y `out/yoly-ia-monterey.mp4` (32 s). 6 clips gratis del Playground, palabra por palabra.
Voz sintética: no hay ni un audio de Yoly hablando en FB/IG. Pedirle una nota de voz de 20-30 s.
v2: fondo con los clips del anuncio ganador (Lexxi, con crédito). Revisión: https://revision.pmuacademia.com/yoly-ia-2cb6c1/
Meta 14 dic: anuncios viejos y Reserva apagados; 2 anuncios IA PAUSADOS en el conjunto voucher (120256349164720221) → /promo/.
EN VIVO 14 dic: Yoly aprobó, $25/día, sin etiqueta de IA (decisión de Adriano). Siguiente: revisar CPL en 3-4 días. Su IG es @ylybeautylash.

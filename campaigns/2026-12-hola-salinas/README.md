# Yoly · "¡Hola Salinas!" (refresh modeled on Ali's winner) · 2026-12-11

## Why (Meta numbers, read 2026-12-11)

**Yoly's only live ad**, "Voucher - presentadora - Salinas y Monterey" (120256365443020221), $10/day campaign:

| Week | Spend | Leads | CPL | CTR | Reach |
|---|---|---|---|---|---|
| Nov 1–7 | $119 | 24 | $4.97 | 4.75% | 6,485 |
| Nov 8–14 | $70 | 11 | $6.36 | 4.93% | 4,171 |
| Nov 15–21 | $70 | 13 | $5.38 | 4.73% | 4,422 |
| Nov 22–28 | $70 | 10 | $6.99 | 3.59% | 4,312 |
| Nov 29–Dec 5 | $29 | 7 | $4.11 | 3.76% | 1,833 |
| Dec 6–10 | $15 | 1 | $15.31 | 3.70% | 1,299 |

CTR went from about 4.8% to 3.7%, and it has run for 6 weeks with the same face. The low spend in the last two rows is **not** a delivery problem.
The activity log shows the campaign was paused Dec 1 at 5:46 PM (together with Laminado) and turned back on Dec 10 at 5:04 AM. Each day it ran, it spent its full $10 (Dec 10: $16.99).
Dec 4–8, the Invierno, Regalo and Reserva tests ran instead and did worse: Invierno $10.21/lead, Regalo Navidad 0 leads, Reserva $48.51/lead. They were paused Dec 8 at 3:50 PM.
From Dec 2 to 3 and from Dec 8 at 3:50 PM to Dec 10, nothing ran in the account.

**Ali's ad**, "Video Avatar | $397 | Ombré" (52593948241294), $20/day: last 30 days $586, 134 leads, **$4.37/lead**, CTR 5.3%.
Weekly CPL stayed between $3.41 and $5.31 for 6 weeks. It is one ad in one ad set, going to /voucher.

What Ali does that Yoly isn't doing right now:
1. **$20/day on one ad, left on without stopping.** Yoly's winner was switched off for 9 days and its money went to new tests. It was back to $10/day on Dec 10.
2. **Same format the whole time:** small AI presenter in the corner, **real results rotating behind her**, white headline pills, karaoke captions, and she opens by greeting the city: "¡Hola Los Ángeles!"
3. **Audience:** Advantage+ Audience off. Yoly's ad set has it on (`advantage_audience: 1`).
4. **Simple voucher page:** /voucher ($6.52/lead at Yoly) beat /invierno ($10.21) and /f/reserva ($48.51).

We copy the structure only. Ali's presenter, photos, ads and audiences stay hers.

## The new campaign

- **Campaign:** `YB | Ombré $397 | Hola Salinas | Dic 2026`. Website leads (pixel Lead), **$20/day**.
- **Ad set:** women 18–65, 20 mi around 552 Abrego St Monterey, Spanish (locale 23), **Advantage+ Audience off**, Advantage+ placements.
- **2 ads, same body, different opener:** A "¡Hola Salinas!" and B "¡Hola Monterey!". Meta picks the winner.
- **Destination:** yolybrowstudio.com/voucher (the page that converts best).
- **When it's live:** pause `Voucher Ombré $397 - Oct 30` (120256349151820221, $10/day). Also pause the `Reserva` campaign (120257033941620221, $15/day), which is empty because its ads are already paused.

## Video (built 2026-12-11)

Same layout as Ali's winner and Yoly's current winner: white pills on top, Yoly's before/after videos in the upper band (ANTES strip over DESPUÉS), and the presenter cut out in the bottom-right corner. No captions, same as both winners.
The presenter is the winter presenter (`../2026-12-invierno/reels/avatar/`), who has had only about $118 of exposure. The current voucher ad's presenter has been running for 6 weeks.

- **A:** `out/yoly-hola-salinas-397.mp4` (36 s), pill "cejas efecto polvo en Salinas 👀 / 15 vouchers a $397 (valor $550)"
- **B:** `out/yoly-hola-monterey-397.mp4`, the same video with the Monterey opener and pill

Background, in this order: `result-4`, `result-2`, `diseno.jpg`, `result-3`, `result-1` (agenda-llena `public/media/yoly-brow-studio`, the same clients as ba-1..4 on her site).
**Left out on purpose:** `antes-despues-ombre-1` / `ba-ombre`. That is the same client photo as one of Ali's results, and ownership hasn't been confirmed. Her current winner opens on that photo.

Spoken lines (free VidLab 1.5 Talking Video generations in Aside, accent "Mexican Spanish, warm California Latina"). The take is sped up 1.12x:

- H1. ¡Hola Salinas! ¿Cansada de pintarte las cejas todas las mañanas? Mira cómo quedan las cejas efecto polvo de Yoly.
- H2. Hola Monterey. (same line after that.) The first take, "¡Hola Monterey!", came out as "Cansada Monterey", so we used the retake, `clips/H2b.mp4`.
- B1. Son cejas Ombré Powder, un acabado suave como maquillaje, que se ve natural y no parece tatuaje.
- B2. Yoly abrió solo quince vouchers a trescientos noventa y siete dólares. Su valor normal es quinientos cincuenta.
- B3. La consulta es gratis y diseñamos tu forma juntas frente al espejo, a tu gusto.
- B4. Toca el botón de abajo, deja tu nombre y aparta tu voucher antes de que se acaben.

Whisper writes "Yoly" in the openers as "Jolly". Give it one listen.

Rebuild:
```bash
/usr/bin/python3 make_bg.py _work 40
GS=~/Developer/business-brain/scripts/greenscreen-ad
/usr/bin/python3 $GS/stitch.py $PWD/_work/head_salinas.mp4 clips/H1.mp4 clips/B1.mp4 clips/B2.mp4 clips/B3.mp4 clips/B4.mp4
ffmpeg -i _work/head_salinas.mp4 -filter_complex "[0:v]setpts=PTS/1.12,fps=24[v];[0:a]atempo=1.12[a]" -map "[v]" -map "[a]" _work/head_salinas_fast.mp4
/usr/bin/python3 $GS/greenscreen.py _work/head_salinas_fast.mp4 _work/bg_loop.mp4 _work/cap_salinas.png ~/Developer/client-ad-studio/data/models/selfie_multiclass_256x256.tflite _work/ad_salinas_raw.mp4
```

**Ad text:** ¿Cansada de dibujarte las cejas cada mañana? Yoly abrió solo 15 vouchers de Cejas Ombré Powder a $397 (valor $550). Consulta gratis y diseñan tu forma juntas frente al espejo. 📍 Monterey
**Headline:** Cejas Ombré Powder $397 · Solo 15 vouchers
**Button:** Más información → yolybrowstudio.com/voucher

## Before going live

- [ ] Check that the /voucher page still says 15 vouchers, $397, valor $550, and how many days.
- [ ] "Valor $550": confirm Yoly charged $550 in the last 90 days (CA B&P §17501), or change it to "precio normal".
- [ ] Yoly approves the video. Adriano builds the ads by hand: suggested as new ads inside the live voucher ad set (120256349164720221), so it keeps its history.
- [ ] AI label on the ad (the presenter is AI).

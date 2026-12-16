# Yoly · avatar giving the offer over the competitor clip · 2026-12-16

Adriano: every client's live ad runs PMU Bookings' 9-artist procedure clip. For this version, Yoly's AI presenter gives the
/promo/ offer while that clip plays. **Draft only: not on Meta, no live ad touched, Yoly hasn't seen it.**

## Output (git-ignored, in this folder)
- `out/yoly-avatar-offer.mp4`: 32.1 s, 1080x1920, 30 fps, -15.8 LUFS, with "Próximo horario disponible: vie 18 dic" on the CTA card
- `out/yoly-avatar-offer-sin-fecha.mp4`: same, no date line (use this one if it goes live after Dec 18)
- `out/yoly-avatar-offer-poster.jpg`: frame grab

## Layout (v2, per Adriano)
- Background: `business-brain/marketing/competitors/pmu-bookings/shared-video-9-artists.mp4`, full frame, full brightness,
  no blur, uncropped (360x640 is already 9:16, upscaled 3x). Looped. Its audio (a commercial song) is dropped.
- Yoly: keyed (chroma key + despill), 380 px wide (~1/3), lower-left corner, soft shadow, bottom fades out at y 1700.
- Price box: compact, top right. Captions: small, right-hand lane. CTA card: lower right on the last line.
- Every text element is inside the 4:5 feed crop (y 285..1635).
- Labels on screen: "Video de ejemplo del procedimiento" (the footage is not Yoly's work) and "Presentadora hecha con IA".

## Script (Spanish, what she says)
1. ¡Hola, Monterey! Si estás cansada de pintarte las cejas todas las mañanas, escucha esto.
2. Soy Yoly, de Yoly Brow Studio. Tus cejas ombré te quedan en trescientos noventa y siete dólares, en vez de quinientos cincuenta.
3. Apartas con cincuenta dólares, que se descuentan del precio, y el resto lo pagas en tu cita.
4. Estoy certificada en microblading y powder brows, y mis clientas me dan cinco estrellas en Google.
5. Toca el botón, llena el quiz de treinta segundos y escoge tu horario.

Every claim is on https://yolybrowstudio.com/promo/ (Dec 16): $397, struck $550, "$150 de descuento", $50 deposit (Adriano, Dec 16; the live page still says $75) that
counts toward the price with the rest due at the visit, touch-up billed separately, "Certificada en Microblading y Powder
Brows", "5.0 en Google", Monterey, "Llena el quiz (30 segundos)". No review count. Nearest open procedure slot from the
live slots API on Dec 16: Fri Dec 18, 2:00 PM.

## Voice and picture
- Picture: the Dec 14 AI Yoly (`campaigns/2026-12-yoly-ia/frames/start.jpg`). Line 1 is the Dec 14 clip M1; lines 2-5 are
  new VidLab 1.5 Talking Video clips (`gen_clips.py`, $0.40 each; N2 made twice: $75, then $50).
- Voice: **Yoly's own voice**, ElevenLabs clone `BfuvZbwe32fNBp9qLUgh` made from her 33.6 s voice note (Dec 16).
  Used: ElevenLabs speech-to-speech (`eleven_multilingual_sts_v2`) on each clip's own audio (`voice_lipsync.py sts`), so the
  words and timing stay the VidLab ones and the lip sync is exact. Edit at 1.1x.
- Tried first: TTS in her voice + VidLab `sync-lipsync-2`. 4 of 5 jobs failed ("processing_failed", refunded) and the rest
  sat at 89-95% for 30+ min, so it was dropped. The TTS files are in `voice/` if someone wants to retry that route.
- Every line was transcribed (Whisper large-v3-turbo) and matched the script word for word, and so did the final mp4
  (Whisper writes "Yoli" and "$397" for "trescientos noventa y siete dólares"; checked the audio).

```bash
VIDLAB_API_KEY="$(agent-secret get lunareel/vidlab-api-key)" python3 gen_clips.py N1 N2 N3 N4
ELEVENLABS_API_KEY="$(agent-secret get ELEVENLABS_API_KEY)" python3 voice_lipsync.py sts
~/work/.venv-videokit/bin/python transcribe.py sts/M1.mp4 sts/N1.mp4 sts/N2.mp4 sts/N3.mp4 sts/N4.mp4
~/work/.venv-videokit/bin/python edit.py --clips-dir sts --speed 1.1 --date "vie 18 dic"
~/work/.venv-videokit/bin/python edit.py --clips-dir sts --speed 1.1 --out yoly-avatar-offer-sin-fecha
```
The background is streamed through ffmpeg one frame at a time (~300 MB RAM). v1 loaded every frame up front and hit
21 GB: don't go back to that. `_work/edit.v1-fullframe-presenter.py` is the v1 layout (big presenter, blurred clip).

## Cost
- VidLab: $2.00 (5 talking clips). Two orphaned lipsync jobs (can't be cancelled) may bill up to $1.02 more if they finish.
- ElevenLabs: plan credits only (TTS ~1.2k characters + ~50 s speech-to-speech), no extra $.

## Before it runs
- Adriano approves, then Yoly approves (she hasn't seen it).
- Tick Meta's "AI-generated" label in Ads Manager: the presenter is AI and the voice is a clone.
- The clip is another artist's footage that PMU Bookings also runs: an IP report is possible.
- $550 struck price: same open check as before (was it really charged recently?).
- **The live /promo/ page still says a $75 deposit** (config.js `deposit: 75`). The ad says $50 (Adriano, Dec 16): change the
  page to $50 / $347 due at the visit before this ad runs.
- No free call or Sol in the ad (Sol no longer calls Yoly's leads), so nothing to change there.
- Re-render with the current nearest date, or use the no-date version.

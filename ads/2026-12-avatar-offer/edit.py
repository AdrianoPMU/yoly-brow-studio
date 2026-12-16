"""Yoly avatar-offer ad: PMU Bookings' 9-artist procedure clip full-frame and fully visible (no blur, no dimming),
AI Yoly keyed small in the lower-left corner (~1/3 width) giving the offer. Layout v2 per Adriano, 2026-12-16.

  ~/work/.venv-videokit/bin/python transcribe.py M1 N1 N2 N3 N4     # clips/<ID>.json word timings
  ~/work/.venv-videokit/bin/python edit.py [--date "vie 18 dic"] [--out name]

1080x1920, 30 fps. Every text element sits inside the 4:5 feed crop (y 285..1635).
The background is another artist's footage: it is labeled "video de ejemplo" and nothing says it is Yoly's work.
Its audio (a commercial song) is dropped; the track is Yoly's AI voice only.
"""
import sys, json, subprocess, pathlib, unicodedata, argparse
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
CLIPS = HERE / "clips"
OLD = pathlib.Path.home() / "Developer/yoly-brow-studio/campaigns/2026-12-yoly-ia/clips"   # M1 hook (git-ignored media)
BGV = pathlib.Path.home() / "Developer/business-brain/marketing/competitors/pmu-bookings/shared-video-9-artists.mp4"
FONTS = pathlib.Path.home() / "Library/Fonts"
W, H, FPS = 1080, 1920, 30
SAFE_TOP, SAFE_BOT = 285, 1635

ap = argparse.ArgumentParser()
ap.add_argument("--date", default="", help='nearest open date for the CTA card, e.g. "vie 18 dic"; empty = no date line')
ap.add_argument("--out", default="yoly-avatar-offer")
ap.add_argument("--speed", type=float, default=1.1)
ap.add_argument("--clips-dir", default="", help="take every clip (video + its own audio) and <ID>.json from this folder, e.g. lipsync")
ap.add_argument("--audio-dir", default="", help="folder with <ID>.wav voice-converted tracks (same timing as the clips); empty = clip audio")
ap.add_argument("--still", type=float, default=None, help="write one frame at this second to out/<out>-<t>.jpg and exit")
A = ap.parse_args()
SPEED = A.speed

ORDER = ["M1", "N1", "N2", "N3", "N4"]
PRIMARY, INK, CREAM = "#944E46", "#4E3632", "#FFFDFC"

CAPS = {
    "M1": [("¡Hola, Monterey!", "hola"), ("Si estás cansada", "si"), ("de pintarte las cejas", "de"),
           ("todas las mañanas,", "todas"), ("escucha esto.", "escucha")],
    "N1": [("Soy Yoly,", "soy"), ("de Yoly Brow Studio.", "de"), ("Tus cejas ombré", "tus"),
           ("te quedan en $397", "te"), ("en vez de $550.", "vez")],
    "N2": [("Apartas con $50,", "apartas"), ("que se descuentan del precio,", "que"), ("y el resto", "y"),
           ("lo pagas en tu cita.", "lo")],
    "N3": [("Estoy certificada", "estoy"), ("en microblading y powder brows,", "en"), ("y mis clientas", "y"),
           ("me dan 5 estrellas en Google.", "me")],
    "N4": [],   # the CTA card carries the words
}


def font(w, s):
    return ImageFont.truetype(str(FONTS / f"Poppins-{w}.ttf"), s)


def lora(s, wght=700):
    f = ImageFont.truetype(str(FONTS / "Lora-VF.ttf"), s)
    try: f.set_variation_by_axes([wght])
    except Exception: pass
    return f


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if c.isalnum())


def pill(text, size, bg, fg, pad=(30, 16), emoji=False, maxw=1000, weight="Bold", radius=None):
    f = font(weight, size)
    while f.getlength(text) > maxw - 2 * pad[0]:
        size -= 2; f = font(weight, size)
    ew = 0
    if emoji:
        em = Image.new("RGBA", (200, 200)); ImageDraw.Draw(em).text((100, 100), "📍", font=ImageFont.truetype("/System/Library/Fonts/Apple Color Emoji.ttc", 160), anchor="mm", embedded_color=True)
        em = em.crop(em.getbbox()); eh = int(size * 1.05); em = em.resize((int(em.width * eh / em.height), eh), Image.LANCZOS); ew = em.width + 14
    tw = int(f.getlength(text)); w, h = tw + ew + 2 * pad[0], size + 2 * pad[1] + 8
    im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius or h // 2, fill=bg)
    if emoji: im.alpha_composite(em, (pad[0], (h - em.height) // 2))
    d.text((pad[0] + ew + tw // 2, h // 2), text, font=f, anchor="mm", fill=fg)
    return im


def shadowed(im, r=14, alpha=120):
    pad = r * 2
    out = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad))
    sh = Image.new("RGBA", out.size); sh.paste((0, 0, 0, alpha), (pad, pad + 6), im.split()[3])
    sh = sh.filter(__import__("PIL.ImageFilter", fromlist=["GaussianBlur"]).GaussianBlur(r))
    out.alpha_composite(sh); out.alpha_composite(im, (pad, pad))
    return out, pad


def paste(canvas, im, x, y):
    canvas.alpha_composite(im, (int(x), int(y)))


# —— static overlays (v2: small, off-center, inside the 4:5 crop y 285..1635) ——
TOP = pill("Monterey, CA  ·  Cejas Ombré", 32, INK + "E6", CREAM, emoji=True, pad=(24, 12))
TAG_BG = pill("Video de ejemplo del procedimiento", 22, "#000000A0", CREAM, pad=(14, 6), weight="SemiBold")
TAG_AI = pill("Presentadora hecha con IA", 22, "#000000A0", CREAM, pad=(14, 6), weight="SemiBold")
TOP_Y = SAFE_TOP + 18
TAG_Y = TOP_Y + TOP.height + 12


def price_box():
    w, h = 330, 262
    im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 26, fill=CREAM + "F2")
    chip = pill("Ahorras $150", 26, PRIMARY, CREAM, pad=(16, 6)); im.alpha_composite(chip, ((w - chip.width) // 2, 16))
    big = lora(86); was = font("SemiBold", 34)
    tw = big.getlength("$397") + 14 + was.getlength("$550"); x0 = (w - tw) / 2
    d.text((x0, 64), "$397", font=big, fill=PRIMARY)
    wx = x0 + big.getlength("$397") + 14
    d.text((wx, 104), "$550", font=was, fill=INK)
    d.line((wx - 3, 127, wx + was.getlength("$550") + 3, 127), fill=PRIMARY, width=4)
    d.text((w // 2, 168), "Aparta con $50", font=font("Bold", 30), fill=INK, anchor="ma")
    d.text((w // 2, 210), "se descuenta del precio", font=font("Regular", 19), fill=INK, anchor="ma")
    d.text((w // 2, 233), "retoque aparte", font=font("Regular", 19), fill=INK, anchor="ma")
    return shadowed(im, r=10, alpha=110)


PRICE, PRICE_PAD = price_box()
PRICE_XY = (W - 30 - (PRICE.width - 2 * PRICE_PAD) - PRICE_PAD, TOP_Y + TOP.height + 12 - PRICE_PAD)   # top-right


def cta_card():
    w = 640
    rows = [("Llena el quiz de 30 segundos", font("Bold", 36), PRIMARY, 46),
            ("y escoge tu horario.", font("Bold", 36), PRIMARY, 54)]
    h = 22 + sum(r[3] for r in rows) + 66 + (40 if A.date else 0) + 16
    im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 30, fill=CREAM + "F5")
    y = 22
    for t, f, c, g in rows:
        d.text((w // 2, y), t, font=f, fill=c, anchor="ma"); y += g
    btn = pill("Toca el botón  ·  $397, aparta con $50", 26, INK, CREAM, pad=(26, 12)); im.alpha_composite(btn, ((w - btn.width) // 2, y)); y += 66
    if A.date:
        d.text((w // 2, y + 2), f"Próximo horario disponible: {A.date}", font=font("SemiBold", 24), fill=INK, anchor="ma")
    return shadowed(im, r=10, alpha=110)


CTA, CTA_PAD = cta_card()

# —— presenter: lower-left corner, ~1/3 width ——
PW = 380; PH = round(1280 * PW / 720)            # 380 x 676
PX, PY = 8, 1700 - PH                            # bottom at y 1700, face ~ y 1180..1380 (inside the 4:5 crop)
FADE = np.clip((np.arange(PH) - (PH - 110)) / 110, 0, 1)[:, None, None]   # soft bottom edge
RX0, RX1 = PX + PW + 14, W - 24                 # right-hand lane for captions / CTA card
CAP_Y = 1548
CTA_Y = SAFE_BOT - 14 - (CTA.height - 2 * CTA_PAD)


# —— background clip: streamed through ffmpeg, never held in memory ——
class BgStream:
    def __init__(self):
        self.p = subprocess.Popen(["ffmpeg", "-v", "error", "-threads", "2", "-stream_loop", "-1", "-i", str(BGV), "-an",
                                   "-vf", f"scale={W}:{H}:flags=lanczos,fps={FPS}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                                  stdout=subprocess.PIPE, bufsize=W * H * 3)

    def next(self):
        buf = self.p.stdout.read(W * H * 3)
        return np.frombuffer(buf, np.uint8).reshape(H, W, 3).astype(np.float32)

    def close(self):
        self.p.kill()


def key(frame):
    f = frame.astype(np.float32)
    b, g, r = f[..., 0], f[..., 1], f[..., 2]
    spill = g - np.maximum(r, b)
    a = 1 - np.clip((spill - 18) / 40, 0, 1)
    a = cv2.GaussianBlur(a, (0, 0), 0.8)
    g2 = np.minimum(g, (r + b) / 2 + 4)
    return np.dstack([r, g2, b]), a   # RGB


def clip_dir(cid):
    if A.clips_dir: return HERE / A.clips_dir
    return OLD if cid == "M1" else CLIPS


def clip_path(cid):
    return clip_dir(cid) / f"{cid}.mp4"


def speech_span(cid):
    a = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(clip_path(cid)), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"]), np.float32)
    win = 320; n = len(a) // win
    db = 20 * np.log10(np.sqrt((a[:n * win].reshape(n, win) ** 2).mean(1)) + 1e-9)
    loud = db > -30
    sus = loud[:-3] & loud[1:-2] & loud[2:-1] & loud[3:]
    on = np.where(sus)[0]
    return on[0] * 0.02, (on[-1] + 4) * 0.02


def words(cid):
    p = clip_dir(cid) / f"{cid}.json"
    return json.load(open(p))


def caption_times(cid, ws):
    toks = [(norm(w["word"]), w["start"]) for w in ws]
    out, j = [], 0
    for text, first in CAPS[cid]:
        k = next((i for i in range(j, len(toks)) if toks[i][0] == norm(first) or toks[i][0].startswith(norm(first))), None)
        if k is None: raise SystemExit(f"{cid}: caption word '{first}' not found after token {j}: {[t for t, _ in toks]}")
        out.append((toks[k][1], text)); j = k + 1
    return out


def main():
    segs = []
    for cid in ORDER:
        ws = words(cid)
        on, off = speech_span(cid)
        ws[0]["start"] = max(ws[0]["start"], on)
        s, e = max(0, on - 0.1), min(10.0, ws[-1]["end"] + 0.2)   # cut on the last word: the cloned audio has breath noise after it
        segs.append((cid, s, e, ws))
    work = HERE / "_work"; work.mkdir(exist_ok=True)
    HOLD = 1.8
    parts = []
    for i, (cid, s, e, _) in enumerate(segs):
        p = work / f"seg_{i}.wav"
        asrc = pathlib.Path(A.audio_dir) / f"{cid}.wav" if A.audio_dir else clip_path(cid)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{s}", "-t", f"{e - s}", "-i", str(asrc),
                        "-af", f"atempo={SPEED},afade=t=in:d=0.02,afade=t=out:st={(e - s) / SPEED - 0.05}:d=0.05", "-ar", "48000", "-ac", "1", str(p)], check=True)
        parts.append(p)
    tail = work / "tail.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", f"{HOLD}", str(tail)], check=True)
    wav = work / "voice.wav"
    ins = sum([["-i", str(p)] for p in parts + [tail]], []); n = len(parts) + 1
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", "".join(f"[{i}:a]" for i in range(n)) + f"concat=n={n}:v=0:a=1,loudnorm=I=-15:TP=-1.5:LRA=7", "-ar", "48000", str(wav)], check=True)

    out = HERE / "out" / f"{A.out}.mp4"; out.parent.mkdir(exist_ok=True)
    enc = None
    if A.still is None:
        enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", str(wav),
                                "-threads", "4", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                                "-movflags", "+faststart", "-shortest", str(out)], stdin=subprocess.PIPE)
    clock = 0.0; nfr_total = 0; bgs = BgStream()
    for idx, (cid, s, e, ws) in enumerate(segs):
        caps = [((t - s) / SPEED, txt) for t, txt in caption_times(cid, ws)] if CAPS[cid] else []
        dur = (e - s) / SPEED; nfr = round(dur * FPS)
        last = idx == len(segs) - 1
        cap = cv2.VideoCapture(str(clip_path(cid))); vfps = cap.get(cv2.CAP_PROP_FPS)
        cap.set(cv2.CAP_PROP_POS_MSEC, s * 1000); cur_t = s; ok, raw = cap.read()
        for fi in range(nfr + (round(HOLD * FPS) if last else 0)):
            t = fi / FPS; src_t = s + min(t, dur) * SPEED
            while ok and cur_t + 1 / vfps <= src_t:
                ok2, r2 = cap.read()
                if not ok2: break
                raw = r2; cur_t += 1 / vfps
            if A.still is not None and abs(clock - A.still) > 0.5 / FPS:
                bgs.next(); clock += 1 / FPS; continue
            base = bgs.next()
            rgb, a = key(raw)
            sm = cv2.resize(rgb, (PW, PH), interpolation=cv2.INTER_AREA); asm = cv2.resize(a, (PW, PH), interpolation=cv2.INTER_AREA)[..., None] * (1 - FADE)
            reg = base[PY:PY + PH, PX:PX + PW]
            sh = cv2.GaussianBlur(asm[..., 0], (0, 0), 10)[..., None] * 0.45          # soft shadow so she separates from the busy clip
            reg = reg * (1 - sh)
            base[PY:PY + PH, PX:PX + PW] = reg * (1 - asm) + sm * asm
            canvas = Image.fromarray(base.clip(0, 255).astype(np.uint8)).convert("RGBA")
            paste(canvas, TOP, (W - TOP.width) // 2, TOP_Y)
            paste(canvas, TAG_BG, 24, TAG_Y)
            paste(canvas, TAG_AI, PX + 12, PY + 70)
            if cid in ("N1", "N2", "N3"):
                appear = caps[3][0] if cid == "N1" else 0   # price box lands when she says the price
                if cid != "N1" or t >= appear:
                    k = min(1, (t - appear) / 0.2) if cid == "N1" else 1
                    pb = PRICE if k >= 1 else Image.blend(Image.new("RGBA", PRICE.size), PRICE, k)
                    paste(canvas, pb, PRICE_XY[0], PRICE_XY[1] + int((1 - k) * 20))
            if cid == "N4":
                k = min(1, t / 0.2)
                cc = CTA if k >= 1 else Image.blend(Image.new("RGBA", CTA.size), CTA, k)
                paste(canvas, cc, RX0 + (RX1 - RX0 - (CTA.width - 2 * CTA_PAD)) // 2 - CTA_PAD, CTA_Y - CTA_PAD + int((1 - k) * 20))
            elif caps:
                txt = [c for c in caps if c[0] <= t]; txt = txt[-1][1] if txt else caps[0][1]
                cp = pill(txt, 34, INK + "E6", "white", maxw=RX1 - RX0, pad=(22, 10))
                paste(canvas, cp, RX0 + (RX1 - RX0 - cp.width) // 2, CAP_Y)
            if A.still is not None:
                p = HERE / "out" / f"{A.out}-{A.still:.1f}.jpg"; canvas.convert("RGB").save(p, quality=90); print(p); bgs.close(); return
            enc.stdin.write(np.asarray(canvas.convert("RGB")).tobytes()); nfr_total += 1; clock += 1 / FPS
    enc.stdin.close(); bgs.close(); assert enc.wait() == 0
    print(out, round(nfr_total / FPS, 2), "s")


if __name__ == "__main__":
    main()

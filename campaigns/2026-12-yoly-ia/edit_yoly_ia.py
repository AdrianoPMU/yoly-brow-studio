"""Yoly IA ad: AI Yoly (green-screen VidLab 1.5 clips) over her own results, Jami's Dec 13 layout.

  ~/work/.venv-videokit/bin/python edit_yoly_ia.py salinas|monterey [speed]

Layout (1080x1920, 30 fps):
  - top: 📍 location pill
  - hook line: Yoly full frame over a soft brand background, caption on her chest (below her face)
  - body lines: her results un-cropped in the upper panel (ANTES/DESPUÉS chips sit ABOVE the photos,
    never on them), caption under the panel, Yoly keyed into the bottom-right corner, price chips left
  - last line: CTA card, held 1.6 s after she stops talking
Clips: clips/<ID>.mp4 and their word timings clips/<ID>.json (from transcribe.py).
"""
import sys, json, subprocess, pathlib, unicodedata
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter

HERE = pathlib.Path(__file__).resolve().parent
MEDIA = HERE.parent.parent / "media"
FONTS = pathlib.Path.home() / "Library/Fonts"
W, H, FPS = 1080, 1920, 30
CITY = sys.argv[1]
SPEED = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
HOOK = {"salinas": "S1", "monterey": "M1"}[CITY]
ORDER = [HOOK, "L2", "L3", "L4a", "L4b"]

PAPER, SOFT, PRIMARY, INK, CREAM = "#FBF6F3", "#F1DCD5", "#944E46", "#4E3632", "#FFFDFC"

# caption phrases: (text on screen, first spoken word used to find its start)
CAPS = {
    "S1": [("¡Hola, Salinas!", "hola"), ("Si estás cansada", "si"), ("de pintarte las cejas", "de"),
           ("todas las mañanas,", "todas"), ("escucha esto.", "escucha")],
    "M1": [("¡Hola, Monterey!", "hola"), ("Si estás cansada", "si"), ("de pintarte las cejas", "de"),
           ("todas las mañanas,", "todas"), ("escucha esto.", "escucha")],
    "L2": [("Soy Yoly,", "soy"), ("de Yoly Brow Studio", "de"), ("en Monterey,", "en"), ("y este invierno", "y"),
           ("tengo una promoción", "tengo"), ("en cejas efecto polvo,", "en"), ("suaves y naturales.", "suaves")],
    "L3": [("Te quedan en $397", "te"), ("en vez de $550.", "vez")],
    "L4a": [("Toca el botón,", "toca"), ("responde 4 preguntas", "responde"), ("y aparta tu cita", "aparta"),
            ("con $75", "con"), ("que se descuentan", "que"), ("del precio.", "del")],
    "L4b": [("Y si tienes dudas,", "si"), ("agenda una llamada gratis", "agenda"), ("con mi equipo.", "con")],
}
# v1 slides (her own photos), kept for reference; v2 uses BG_CLIPS below
SLIDES = [("ba", 1), ("one", "resultado-1"), ("ba", 2), ("one", "resultado-4"), ("ba", 3),
          ("one", "resultado-2"), ("ba", 4), ("one", "resultado-3"), ("one", "diseno")]
SLIDE_S = 2.8


def font(w, s):
    return ImageFont.truetype(str(FONTS / f"Poppins-{w}.ttf"), s)


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if c.isalpha())


def pill(text, size, bg, fg, pad=(30, 16), radius=None, emoji=False, maxw=1000, weight="Bold"):
    f = font(weight, size)
    while f.getlength(text) > maxw - 2 * pad[0]:
        size -= 2; f = font(weight, size)
    ew = 0
    if emoji:
        em = Image.new("RGBA", (200, 200)); ImageDraw.Draw(em).text((100, 100), "📍", font=ImageFont.truetype("/System/Library/Fonts/Apple Color Emoji.ttc", 160), anchor="mm", embedded_color=True)
        em = em.crop(em.getbbox()); eh = int(size * 1.05); em = em.resize((int(em.width * eh / em.height), eh), Image.LANCZOS); ew = em.width + 16
    tw = int(f.getlength(text)); w, h = tw + ew + 2 * pad[0], size + 2 * pad[1] + 8
    im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius or h // 2, fill=bg)
    if emoji: im.alpha_composite(em, (pad[0], (h - em.height) // 2))
    d.text((pad[0] + ew + tw // 2, h // 2), text, font=f, anchor="mm", fill=fg)
    return im


def paste(canvas, im, x, y):
    canvas.alpha_composite(im, (int(x), int(y)))


def background():
    g = np.linspace(0, 1, H)[:, None, None]
    a = np.array(Image.new("RGB", (1, 1), PAPER).getpixel((0, 0)), float); b = np.array(Image.new("RGB", (1, 1), SOFT).getpixel((0, 0)), float)
    arr = (a * (1 - g) + b * g) * np.ones((H, W, 1))
    return Image.fromarray(arr.astype(np.uint8)).convert("RGBA")


BG = background()
TOP = pill("Monterey, CA  ·  Cejas Ombré Powder", 40, INK, CREAM, emoji=True)


def framed(img, box_w, box_h):
    """Whole photo, no crop, fit in box, thin cream border + soft shadow."""
    img = ImageOps.contain(img.convert("RGB"), (box_w, box_h), Image.LANCZOS)
    fr = Image.new("RGBA", (img.width + 12, img.height + 12), CREAM); fr.paste(img, (6, 6))
    return fr


def slide_image(kind, ref):
    c = Image.new("RGBA", (W, H))
    if kind == "ba":
        a = framed(Image.open(MEDIA / f"ba-{ref}-antes.jpg"), 510, 510)
        b = framed(Image.open(MEDIA / f"ba-{ref}-despues.jpg"), 510, 510)
        y = 180 + (802 - a.height) // 2 + 30
        paste(c, a, 20, y); paste(c, b, W - 20 - b.width, y)
        la = pill("ANTES", 30, CREAM, INK, pad=(22, 8)); lb = pill("DESPUÉS", 30, PRIMARY, CREAM, pad=(22, 8))
        paste(c, la, 20 + (a.width - la.width) // 2, y - la.height - 12)
        paste(c, lb, W - 20 - b.width + (b.width - lb.width) // 2, y - lb.height - 12)
        bottom = y + a.height
    else:
        p = framed(Image.open(MEDIA / f"{ref}.jpg"), 640, 790)
        y = 180; paste(c, p, (W - p.width) // 2, y); bottom = y + p.height
    return c, bottom


# v2 (Dec 14, Adriano: "take the pictures from Yoly's winning ad"): the winner's healed close-ups are
# Lexxi's result clips 1,3,5,2,6,4 (work log 2026-10-30), so they carry the same credit as Jami's ads.
# The winner's opener (ba-ombre / antes-despues-ombre-1) stays out: ownership unconfirmed (also in Ali's ad).
LEXXI = HERE.parent.parent.parent / "agenda-llena/public/media/brows-by-lexxi"
CLIPS_BG = [1, 3, 5, 2, 6, 4]
CLIP_S = 4.4
PANEL_W, PANEL_H, PANEL_Y = 484, 860, 150   # 9:16 panel, whole clip, no crop


def load_clip(i):
    cap = cv2.VideoCapture(str(LEXXI / f"result-{i}.mp4")); fps = cap.get(cv2.CAP_PROP_FPS); out = []
    while True:
        ok, f = cap.read()
        if not ok: break
        img = ImageOps.contain(Image.fromarray(cv2.cvtColor(f, cv2.COLOR_BGR2RGB)), (PANEL_W, PANEL_H), Image.LANCZOS)
        fr = Image.new("RGBA", (PANEL_W + 12, PANEL_H + 12), (0, 0, 0, 0))
        ImageDraw.Draw(fr).rounded_rectangle((0, 0, img.width + 11, img.height + 11), 18, fill=CREAM)
        m = Image.new("L", img.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, img.width - 1, img.height - 1), 14, fill=255)
        fr.paste(img, (6, 6), m)
        out.append(fr)
    return fps, out


BG_CLIPS = [load_clip(i) for i in CLIPS_BG]
CREDIT = pill("Inspiración de estilo · Brows By Lexxi", 26, INK + "CC", CREAM, pad=(20, 8), weight="SemiBold")


def panel_at(t):
    k = int(t / CLIP_S) % len(BG_CLIPS); lt = t % CLIP_S
    def frame(kk, tt):
        fps, fr = BG_CLIPS[kk]; return fr[min(int(tt * fps), len(fr) - 1)]
    im = frame(k, lt)
    if lt < 0.25 and t > 0.3:
        prev = frame((k - 1) % len(BG_CLIPS), CLIP_S + lt)
        if prev.size == im.size: im = Image.blend(prev, im, lt / 0.25)
    c = Image.new("RGBA", (W, H)); c.alpha_composite(im, ((W - im.width) // 2, PANEL_Y))
    paste(c, CREDIT, (W - CREDIT.width) // 2, PANEL_Y + im.height + 8)
    return c


CAP_Y = PANEL_Y + PANEL_H + 12 + 8 + CREDIT.height + 10

PRICE = Image.new("RGBA", (560, 150))
_d = ImageDraw.Draw(PRICE)
_d.text((0, 0), "$397", font=ImageFont.truetype(str(FONTS / "Lora-VF.ttf"), 120), fill=PRIMARY)
_x = int(ImageFont.truetype(str(FONTS / "Lora-VF.ttf"), 120).getlength("$397")) + 24
_d.text((_x, 40), "$550", font=font("SemiBold", 50), fill=INK)
_d.line((_x - 4, 72, _x + font("SemiBold", 50).getlength("$550") + 4, 72), fill=PRIMARY, width=6)
CHIP1 = pill("Cejas efecto polvo", 36, CREAM, INK)
CHIP2 = pill("Aparta con $75", 40, PRIMARY, CREAM)


def end_card():
    c = BG.copy(); d = ImageDraw.Draw(c)
    face = Image.open(MEDIA / "yoly-cara.jpg").convert("RGB").resize((230, 230), Image.LANCZOS)
    m = Image.new("L", (230, 230)); ImageDraw.Draw(m).ellipse((0, 0, 229, 229), fill=255)
    ring = Image.new("RGBA", (246, 246)); ImageDraw.Draw(ring).ellipse((0, 0, 245, 245), fill=PRIMARY)
    paste(c, ring, (W - 246) // 2, 390); c.paste(face, ((W - 230) // 2, 398), m)
    lora = lambda s: ImageFont.truetype(str(FONTS / "Lora-VF.ttf"), s)
    y = 680
    for text, f, fill, gap in [("Yoly Brow Studio", font("SemiBold", 40), PRIMARY, 70), ("Cejas Ombré Powder", lora(66), INK, 92),
                               ("$397", lora(140), PRIMARY, 150), ("en vez de $550", font("SemiBold", 44), INK, 110),
                               ("Responde 4 preguntas", font("Bold", 56), INK, 72), ("y elige cómo empezar:", font("SemiBold", 44), INK, 100),
                               ("Aparta tu cita con $75", font("Bold", 50), PRIMARY, 62), ("(se descuentan del precio)", font("SemiBold", 36), INK, 76),
                               ("o agenda una llamada gratis", font("SemiBold", 44), INK, 58), ("con mi equipo.", font("SemiBold", 44), INK, 110)]:
        d.text((W // 2, y), text, font=f, fill=fill, anchor="ma"); y += gap
    btn = pill("Toca el botón del anuncio", 46, INK, CREAM, pad=(54, 26)); paste(c, btn, (W - btn.width) // 2, y)
    paste(c, TOP, (W - TOP.width) // 2, 70)
    return c


END = end_card()


def key(frame):
    """Chroma key for the flat green backdrop + despill. Returns RGB float, alpha float."""
    f = frame.astype(np.float32)
    b, g, r = f[..., 0], f[..., 1], f[..., 2]
    spill = g - np.maximum(r, b)
    a = 1 - np.clip((spill - 18) / 40, 0, 1)
    a = cv2.GaussianBlur(a, (0, 0), 0.8)
    g2 = np.minimum(g, (r + b) / 2 + 4)
    out = np.dstack([b, g2, r])
    return out, a


def speech_span(cid):
    """First/last moment the clip's audio is above -36 dBFS (20 ms windows)."""
    a = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(HERE / "clips" / f"{cid}.mp4"), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"]), np.float32)
    win = 320; n = len(a) // win
    db = 20 * np.log10(np.sqrt((a[:n * win].reshape(n, win) ** 2).mean(1)) + 1e-9)
    loud = db > -30
    sus = loud[:-3] & loud[1:-2] & loud[2:-1] & loud[3:]   # 80 ms of speech, skips start clicks
    on = np.where(sus)[0]
    return on[0] * 0.02, (on[-1] + 4) * 0.02


def words(cid):
    return json.load(open(HERE / "clips" / f"{cid}.json"))


def caption_times(cid, ws):
    toks = [(norm(w["word"]), w["start"]) for w in ws]
    out, j = [], 0
    for text, first in CAPS[cid]:
        k = next((i for i in range(j, len(toks)) if toks[i][0] == norm(first) or toks[i][0].startswith(norm(first))), None)
        if k is None: raise SystemExit(f"{cid}: caption word '{first}' not found after token {j}: {[t for t,_ in toks]}")
        out.append((toks[k][1], text)); j = k + 1
    return out


def main():
    segs = []
    for cid in ORDER:
        ws = words(cid)
        on, off = speech_span(cid)
        ws[0]["start"] = max(ws[0]["start"], on)
        s, e = max(0, on - 0.1), min(10.0, ws[-1]["end"] + 0.2)
        segs.append((cid, s, e, ws))
    work = HERE / "_work"; work.mkdir(exist_ok=True)
    # audio: trim each clip to its speech, speed up, join, normalise
    parts = []
    for i, (cid, s, e, _) in enumerate(segs):
        p = work / f"{CITY}_{i}.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{s}", "-t", f"{e - s}", "-i", str(HERE / "clips" / f"{cid}.mp4"),
                        "-af", f"atempo={SPEED},afade=t=in:d=0.02,afade=t=out:st={(e - s) / SPEED - 0.04}:d=0.04", "-ar", "48000", "-ac", "1", str(p)], check=True)
        parts.append(p)
    tail = work / "tail.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", "1.6", str(tail)], check=True)
    wav = work / f"{CITY}.wav"
    ins = sum([["-i", str(p)] for p in parts + [tail]], [])
    n = len(parts) + 1
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", "".join(f"[{i}:a]" for i in range(n)) + f"concat=n={n}:v=0:a=1,loudnorm=I=-15:TP=-1.5:LRA=7", "-ar", "48000", str(wav)], check=True)

    out = HERE / "out" / f"yoly-ia-{CITY}.mp4"; out.parent.mkdir(exist_ok=True)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", str(wav),
                            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                            "-movflags", "+faststart", "-shortest", str(out)], stdin=subprocess.PIPE)
    PSC = 0.42; pw, ph = int(W * PSC), int(H * PSC); px, py = W - pw + 10, H - ph
    body_clock = 0.0; frames_total = 0
    for idx, (cid, s, e, ws) in enumerate(segs):
        caps = [((t - s) / SPEED, txt) for t, txt in caption_times(cid, ws)]
        dur = (e - s) / SPEED
        nfr = round(dur * FPS)
        cap = cv2.VideoCapture(str(HERE / "clips" / f"{cid}.mp4")); vfps = cap.get(cv2.CAP_PROP_FPS)
        cap.set(cv2.CAP_PROP_POS_MSEC, s * 1000); cur_t = s; ok, raw = cap.read()
        last = idx == len(segs) - 1
        for fi in range((nfr + round(1.6 * FPS)) if last else nfr):
            t = fi / FPS; src_t = s + min(t, dur) * SPEED
            while ok and cur_t + 1 / vfps <= src_t:
                ok2, r2 = cap.read()
                if not ok2: break
                raw = r2; cur_t += 1 / vfps
            text = [c for c in caps if c[0] <= t]
            text = text[-1][1] if text else caps[0][1]
            if last:
                canvas = END.copy()
            else:
                canvas = BG.copy()
                rgb, a = key(raw)
                if idx == 0:
                    big = cv2.resize(rgb, (W, H)); ab = cv2.resize(a, (W, H))[..., None]
                    base = np.asarray(canvas.convert("RGB"), np.float32)[..., ::-1]
                    comp = base * (1 - ab) + big * ab
                    canvas = Image.fromarray(comp[..., ::-1].clip(0, 255).astype(np.uint8)).convert("RGBA")
                    cp = pill(text, 54, INK + "E6", "white", maxw=980)
                    paste(canvas, cp, (W - cp.width) // 2, 1330)
                else:
                    canvas.alpha_composite(panel_at(body_clock))
                    paste(canvas, PRICE, 40, 1300)
                    paste(canvas, CHIP1, 40, 1470)
                    paste(canvas, CHIP2, 40, 1570)
                    sm = cv2.resize(rgb, (pw, ph), interpolation=cv2.INTER_AREA); asm = cv2.resize(a, (pw, ph), interpolation=cv2.INTER_AREA)[..., None]
                    base = np.asarray(canvas.convert("RGB"), np.float32)[..., ::-1]
                    vis_w = min(pw, W - px)
                    reg = base[py:py + ph, px:px + vis_w]
                    base[py:py + ph, px:px + vis_w] = reg * (1 - asm[:, :vis_w]) + sm[:, :vis_w] * asm[:, :vis_w]
                    canvas = Image.fromarray(base[..., ::-1].clip(0, 255).astype(np.uint8)).convert("RGBA")
                    cp = pill(text, 50, INK + "E6", "white", maxw=1000)
                    paste(canvas, cp, (W - cp.width) // 2, CAP_Y)
                    body_clock += 1 / FPS
                paste(canvas, TOP, (W - TOP.width) // 2, 70)
            enc.stdin.write(np.asarray(canvas.convert("RGB")).tobytes()); frames_total += 1
    enc.stdin.close(); assert enc.wait() == 0
    print(out, frames_total / FPS, "s")


if __name__ == "__main__":
    main()

"""Background reel + headline pills for Yoly's "¡Hola Salinas!" ad (Ali's layout, Yoly's own work).

  python3 -I make_bg.py OUT_DIR SECONDS

bg_loop.mp4  1080x1920, 24 fps. Upper band (y 330-1360): Yoly's before/after videos with the ANTES
             strip on top and DESPUÉS below, cropped to the brows, on a blurred copy. Then the design
             mapping photo. Loops until SECONDS.
cap_salinas.png / cap_monterey.png  white headline pills (RGBA, full frame).

Sources (agenda-llena/public/media/yoly-brow-studio, same clients as her site's ba-1..4):
result-4, result-2, diseno.jpg, result-3, result-1. The antes-despues-ombre-1 / ba-ombre photo is
left out on purpose: it is the same client as one of Ali's results, ownership unconfirmed.
"""
import subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont

OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
SECONDS = float(sys.argv[2])
MEDIA = Path.home() / 'Developer/agenda-llena/public/media/yoly-brow-studio'
W, H, FPS = 1080, 1920, 24
BOX_Y0, BOX_Y1 = 330, 1360
HALF = (BOX_Y1 - BOX_Y0 - 10) // 2          # 510 px per strip, 10 px gap
FADE = int(0.35 * FPS)

BOLD = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
TAGF = ImageFont.truetype(BOLD, 34)

# (file, seconds, crop centre as a fraction of each 640x640 half: where the brows + eyes sit)
SEQ = [('result-4.mp4', 5.0, 0.34), ('result-2.mp4', 5.0, 0.36), ('diseno.jpg', 3.2, None),
       ('result-3.mp4', 5.0, 0.36), ('result-1.mp4', 5.0, 0.40)]


def frames_of(path, n):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-vf', f'fps={FPS},scale=640:1280', '-f', 'rawvideo',
                          '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    arr = np.frombuffer(raw, np.uint8).reshape(-1, 1280, 640, 3)
    idx = np.minimum(np.arange(n), len(arr) - 1)  # hold the last frame if the clip is short
    return arr[idx]


def cover(im, w, h, top=0.5):
    s = max(w / im.width, h / im.height)
    r = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = (r.width - w) // 2; y = round((r.height - h) * top)
    return r.crop((x, y, x + w, y + h))


def tag(img, x, y, text):
    d = ImageDraw.Draw(img)
    tw = TAGF.getlength(text)
    d.rounded_rectangle((x, y, x + tw + 28, y + 50), radius=10, fill=(40, 32, 28))
    d.text((x + 14, y + 7), text, font=TAGF, fill=(255, 255, 255))


def compose_ba(frame, centre):
    im = Image.fromarray(frame)
    bg = cover(im, W, H).filter(ImageFilter.GaussianBlur(40))
    bg = ImageEnhance.Brightness(bg).enhance(0.72)
    win = round(640 * HALF / W)                       # source rows per strip
    y0 = int(np.clip(centre * 640 - win / 2, 0, 640 - win))
    for k, label in enumerate(('ANTES', 'DESPUÉS')):
        strip = im.crop((0, k * 640 + y0, 640, k * 640 + y0 + win)).resize((W, HALF), Image.LANCZOS)
        y = BOX_Y0 + k * (HALF + 10)
        bg.paste(strip, (0, y))
        tag(bg, 18, y + 16, label)
    return np.asarray(bg)


def compose_still(path, t):
    im = Image.open(path).convert('RGB')
    bg = ImageEnhance.Brightness(cover(im, W, H).filter(ImageFilter.GaussianBlur(40))).enhance(0.72)
    z = 1 + 0.06 * t
    bw, bh = W, BOX_Y1 - BOX_Y0
    fg = cover(im, round(bw * z), round(bh * z), top=0.35)
    fg = fg.crop(((fg.width - bw) // 2, (fg.height - bh) // 2, (fg.width - bw) // 2 + bw, (fg.height - bh) // 2 + bh))
    bg.paste(fg, (0, BOX_Y0))
    return np.asarray(bg)


def segment(name, secs, centre):
    n = int(secs * FPS)
    if name.endswith('.mp4'):
        return [compose_ba(f, centre) for f in frames_of(MEDIA / name, n)]
    return [compose_still(MEDIA / name, i / n) for i in range(n)]


segs = [segment(*s) for s in SEQ]
seq = []
for k, s in enumerate(segs):
    if k and FADE:
        prev = seq[-FADE:]
        del seq[-FADE:]
        for j in range(FADE):
            a = (j + 1) / (FADE + 1)
            seq.append((prev[j] * (1 - a) + s[j] * a).astype(np.uint8))
        s = s[FADE:]
    seq.extend(s)

total = int(SECONDS * FPS) + FPS
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                        '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
                        str(OUT / 'bg_loop.mp4')], stdin=subprocess.PIPE)
for i in range(total):
    enc.stdin.write(seq[i % len(seq)].tobytes())
enc.stdin.close(); enc.wait()

# Headline pills, same look as the winners (white, rounded, dark text, eyes emoji).
F = ImageFont.truetype(BOLD, 56)


def emoji_img(ch, size=60):
    ef = ImageFont.truetype('/System/Library/Fonts/Apple Color Emoji.ttc', 160)
    e = Image.new('RGBA', (220, 220), (0, 0, 0, 0))
    ImageDraw.Draw(e).text((0, 0), ch, font=ef, embedded_color=True)
    return e.crop(e.getbbox()).resize((size, size), Image.LANCZOS)


def caption(lines, path):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    y = 120; padx, pady, lh = 30, 16, 72
    for parts in lines:
        tw = sum(F.getlength(t) if k == 't' else 66 for k, t in parts)
        x = (W - tw) / 2
        d.rounded_rectangle((x - padx, y - pady + 2, x + tw + padx, y + lh + pady - 8), radius=22, fill=(255, 255, 255, 250))
        for k, t in parts:
            if k == 't':
                d.text((x, y), t, font=F, fill=(20, 20, 20)); x += F.getlength(t)
            else:
                img.alpha_composite(emoji_img(t), (int(x + 4), int(y + 4))); x += 66
        y += lh + pady * 2 - 12
    img.save(path)


caption([[('t', 'cejas efecto polvo en Salinas '), ('e', '👀')], [('t', '15 vouchers a $397 (valor $550)')]], OUT / 'cap_salinas.png')
caption([[('t', 'cejas efecto polvo en Monterey '), ('e', '👀')], [('t', '15 vouchers a $397 (valor $550)')]], OUT / 'cap_monterey.png')
print('ok', total / FPS, 's, loop', len(seq) / FPS, 's')

#!/usr/bin/env python3
"""Yoly Brow Studio · Winter 2026 · assemble 3 editorial-cutaway 9:16 Reels (+ paid giveaway cut).

Ported from lizbeth/tools/render_winter_vidlab_ads.py (same pipeline, Yoly's palette, copy and real work).

Inputs (all local, no API calls, no secrets):
  clips/<ID>.mp4    VidLab 1.5 Talking Video clips, made with the FREE Playground generations (browser)
  assets/*          Yoly's verified real work only (no AI brows/faces in the proof shots)

Pipeline:
  1. mlx_whisper (es, word timestamps) on every raw clip -> qa/transcripts/<ID>.json + qa/whisper_report.md
  2. Trim dead air (Whisper word bounds) and speed up 1.11x (setpts + atempo, lip-sync preserved)
  3. Word-anchored edit plan: presenter <-> real-work cutaways <-> HTML->PNG editorial cards
  4. Karaoke captions (cocoa pill, active word on blush) inside the IG 65% safe zone
  5. Original synthesized warm pad bed under voice, final loudnorm -14 LUFS / -1.5 dBTP
  6. 1080x1920 · 30 fps · H.264 high · AAC 48k · +faststart, poster + QA frames + safe-zone audit

Usage:
  python3 render_reels.py                 # all ads
  python3 render_reels.py --ads winter    # one ad (winter | gift | giveaway | giveaway_ad)
  python3 render_reels.py --rewhisper     # force re-transcription
"""

from __future__ import annotations

import argparse
import concurrent.futures
import difflib
import hashlib
import html
import json
import pathlib
import re
import shutil
import subprocess
import tempfile
import unicodedata

from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
CLEAN = HERE / "assets"
CLIPS = HERE / "assets"
RAW = HERE / "clips"
WORK = HERE / "_work"
OUT = HERE / "out"
QA = HERE / "qa"
TRANS = QA / "transcripts"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
WHISPER = pathlib.Path.home() / "work" / ".venv-videokit" / "bin" / "mlx_whisper"
WHISPER_MODEL = "mlx-community/whisper-large-v3-turbo"

W, H, FPS = 1080, 1920, 30
SPEED = 1.11
GAP = 0.10  # breath between clips (s)
PAD_IN, PAD_OUT = 0.06, 0.22
END_HOLD = 1.3

# IG/FB Reels 65% safe zone (1080x1920)
SAFE_TOP, SAFE_BOTTOM, SAFE_LEFT, SAFE_RIGHT = 298, 1248, 40, W - 162
BOX_L, BOX_R = 60, 918  # content column (right margin 162px for IG buttons)
CAP_TOP = 384           # caption pill top (top band, above faces/brows)
CAP_LOW_BOTTOM = 1236   # caption pill bottom when placed low

# Spoken scripts, <=23 words each (VidLab clips are 10 s). Numbers spelled out so the voice reads them right.
SCRIPTS = {
    "1A": "Chicas de Salinas, ¿cansadas de dibujarse las cejas todas las mañanas? Este invierno despierten ya listas con Yoly Brow Studio.",
    "1B": "Diseñamos juntas la forma de tus cejas Ombré frente al espejo. Acabado suave y natural, nunca tipo tatuaje.",
    "1C": "Normalmente valen quinientos cincuenta, pero este invierno quedan en trescientos noventa y siete. Solo quince cupos, apártalo abajo.",
    "2A": "Oye, si tu esposa siempre tarda una eternidad pintándose las cejas antes de salir, este es el regalo de Navidad perfecto.",
    "2B": "Con cejas Ombré ella se levanta lista, sin maquillaje, y le dura hasta tres años. Te damos el certificado listo para regalar.",
    "2C": "Este invierno bajan de quinientos cincuenta a trescientos noventa y siete. Quedan pocos certificados antes de Navidad, apártalo abajo.",
    "3A": "Chicas de Salinas, ¿se imaginan despertar sin pintarse las cejas? Estamos regalando unas cejas Ombré, valor de quinientos cincuenta.",
    "3B": "Para participar: sigue la página, dale like, comenta etiquetando a una amiga y súbelo a tu historia. Cada acción te da un boleto.",
    "3C": "Entre más acciones hagas, más oportunidades tienes de ganar. Elegimos a la ganadora el dos de enero.",
    "3D": "Para participar, solo regístrate gratis en el link de abajo. Te toma veinte segundos y no tienes que comprar nada.",
    "3E": "Cerramos el uno de enero y elegimos a la ganadora el dos de enero. ¡Mucha suerte, chicas!",
}

# Spoken-number phrases -> caption display tokens
MERGES = [
    (["quinientos", "cincuenta", "dolares"], "$550"),
    (["quinientos", "cincuenta"], "$550"),
    (["trescientos", "noventa", "y", "siete"], "$397"),
    (["quince"], "15"),
    (["dos", "de", "enero"], "2 de enero"),
    (["uno", "de", "enero"], "1 de enero"),
]
DIGITS = {"550": "quinientos cincuenta", "397": "trescientos noventa y siete", "15": "quince", "3": "tres", "20": "veinte",
          "1": "uno", "2": "dos", "153": "ciento cincuenta y tres"}
# Known benign ASR spellings (sound-identical in Latin-American Spanish)
ASR_EQUIV = {"yoli": "yoly", "jolly": "yoly", "joli": "yoly", "sombre": "ombre", "hombre": "ombre", "laik": "like", "brau": "brow"}

# ---------------------------------------------------------------- edit plans
# Every work image/clip in reels 2 and 3 comes from reel 1's set (owner, 2026-12-04: "same images in all three"):
#   result-4.mp4, diseno.jpg, antes-despues-ombre-1-antes.jpg, antes-despues-ombre-1-despues.jpg.
# Each clip: list of (anchor_word_index, visual). Visual dict keys:
#   kind: presenter | video | video_card | still | photo(full-bleed with push-in)
#   src / start / card / cap (top|low|none) / chip (small label low-left)
ADS = {
    "winter": {
        "out": "reel-invierno-ombre-397",
        "pill": "Invierno · Salinas y Monterey",
        "clips": ["1A", "1B", "1C"],
        "plan": {
            "1A": [(0, {"kind": "presenter"}),
                   (11, {"kind": "video", "src": "result-4.mp4", "start": 0.0})],
            "1B": [(0, {"kind": "still", "card": "design_mirror"}),
                   (7, {"kind": "still", "card": "ba1_before"}),
                   (11, {"kind": "still", "card": "ba1_after"}),
                   (16, {"kind": "presenter"})],
            "1C": [(0, {"kind": "presenter"}),
                   (2, {"kind": "still", "card": "offer_winter_a"}),
                   (9, {"kind": "still", "card": "offer_winter_b"})],
        },
        "poster_card": "offer_winter_b",
    },
    "gift": {
        "out": "reel-regalo-navidad-hombres",
        "pill": "Regalo de Navidad · Salinas",
        "clips": ["2A", "2B", "2C"],
        "plan": {
            "2A": [(0, {"kind": "presenter"}),
                   (8, {"kind": "video", "src": "result-4.mp4", "start": 0.0}),
                   (15, {"kind": "presenter"})],
            "2B": [(0, {"kind": "still", "card": "ba1_before"}),
                   (5, {"kind": "still", "card": "ba1_after"}),
                   (11, {"kind": "presenter"}),
                   (15, {"kind": "still", "card": "gift_certificate"})],
            "2C": [(0, {"kind": "presenter"}),
                   (4, {"kind": "still", "card": "offer_gift_a"}),
                   (7, {"kind": "still", "card": "offer_gift_b"})],
        },
        "poster_card": "offer_gift_b",
    },
    "giveaway": {
        "out": "reel-sorteo-invierno-organico",
        "pill": "Sorteo de invierno · Salinas",
        "clips": ["3A", "3B", "3C"],
        "plan": {
            "3A": [(0, {"kind": "presenter"}),
                   (3, {"kind": "video", "src": "result-4.mp4", "start": 0.0}),
                   (10, {"kind": "presenter"}),
                   (13, {"kind": "still", "card": "gv_result_a"})],
            "3B": [(0, {"kind": "presenter"})],
            "3C": [(0, {"kind": "video", "src": "result-4.mp4", "start": 0.0}),
                   (9, {"kind": "still", "card": "end_giveaway"})],
        },
        "poster_card": "end_giveaway",
        "end_hold": 3.5,
    },
    "giveaway_ad": {
        "out": "reel-sorteo-invierno-anuncio",
        "pill": "Sorteo de invierno · Salinas",
        "clips": ["3A", "3D", "3E"],
        "plan": {
            "3A": [(0, {"kind": "presenter"}),
                   (3, {"kind": "video", "src": "result-4.mp4", "start": 0.0}),
                   (10, {"kind": "presenter"}),
                   (13, {"kind": "still", "card": "gv_result_a"})],
            "3D": [(0, {"kind": "presenter"})],
            "3E": [(0, {"kind": "video", "src": "result-4.mp4", "start": 0.0}),
                   (6, {"kind": "still", "card": "end_giveaway_ad"})],
        },
        "poster_card": "end_giveaway_ad",
        "end_hold": 3.5,
    },
}

# ---------------------------------------------------------------- HTML design (Yoly: Lora + Poppins, blush/cocoa)
FONTS = "@import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,600;0,700;1,500;1,600&family=Poppins:wght@500;600;700;800&display=swap');"
BASE_CSS = FONTS + """
:root{--paper:#FBF6F3;--soft:#F1DCD5;--primary:#944E46;--ink:#4E3632;--muted:#6F5754;--line:#E0C7C3;--detail:#B98A80;--cream:#FFFDFC}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1920px;overflow:hidden;background:transparent;font-family:'Poppins',sans-serif;color:var(--ink)}
.serif{font-family:'Lora',Georgia,serif}
.pill{position:absolute;top:300px;left:60px;width:858px;display:flex;justify-content:center}
.pill span{background:rgba(251,246,243,.96);color:var(--ink);border:2px solid #E0C7C3;border-radius:999px;padding:12px 28px;
  font-size:25px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;box-shadow:0 4px 10px rgba(78,54,50,.22)}
.chip{position:absolute;left:60px;bottom:684px;max-width:858px;background:rgba(78,54,50,.86);color:var(--cream);border:1.5px solid rgba(241,220,213,.4);
  border-radius:16px;padding:12px 22px;font-size:27px;font-weight:700;letter-spacing:.03em}
.chip b{color:var(--soft)}
.paper{position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 35%,#FFFAF8 0%,var(--paper) 55%,var(--soft) 100%)}
"""


def page(body: str, css: str = "") -> str:
    probe = """<script>
addEventListener('load',()=>{document.fonts.ready.then(()=>{const o=[];document.querySelectorAll('body *').forEach(e=>{
 if(['SCRIPT','STYLE'].includes(e.tagName)||getComputedStyle(e).visibility==='hidden')return;
 if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())){const r=e.getBoundingClientRect();
 o.push([e.textContent.trim().slice(0,40),Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)])}});
 document.body.setAttribute('data-rects',JSON.stringify(o));});});</script>"""
    return f"<!doctype html><html lang='es'><head><meta charset='utf-8'><style>{BASE_CSS}{css}</style></head><body>{body}{probe}</body></html>"


def img_uri(name: str) -> str:
    return (CLEAN / name).resolve().as_uri()


PHOTO_CSS = """
.blur{position:absolute;inset:-80px;background-size:cover;background-position:center;filter:blur(46px) saturate(.8);opacity:.55}
.wash{position:absolute;inset:0;background:linear-gradient(180deg,rgba(251,246,243,.92) 0%,rgba(251,246,243,.72) 45%,rgba(241,220,213,.55) 100%)}
.frame{position:absolute;left:60px;top:604px;width:858px;height:524px;border-radius:30px;overflow:hidden;border:2px solid var(--line);
  box-shadow:0 18px 40px rgba(78,54,50,.20)}
.frame img{width:100%;height:100%;object-fit:cover}
.tag{position:absolute;left:84px;top:628px;background:rgba(251,246,243,.95);color:var(--ink);border-radius:999px;padding:9px 20px;
  font-size:24px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
.tag.after{background:var(--primary);color:var(--cream)}
.label{position:absolute;left:60px;width:858px;top:1146px;text-align:center}
.label .t{font-family:'Lora',serif;font-style:italic;font-weight:600;font-size:44px;color:var(--ink);line-height:1.1}
.label .s{margin-top:8px;font-size:24px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--primary)}
"""


def photo_card(src: str, tag: str, title: str, sub: str, pos: str = "50% 50%", after: bool = False) -> str:
    return page(
        f"""<div class="paper"></div><div class="blur" style="background-image:url('{img_uri(src)}')"></div><div class="wash"></div>
<div class="frame"><img src="{img_uri(src)}" style="object-position:{pos}"></div>
<div class="tag{' after' if after else ''}">{tag}</div>
<div class="label"><div class="t">{title}</div><div class="s">{sub}</div></div>""",
        PHOTO_CSS,
    )


OFFER_CSS = """
.card{position:absolute;left:60px;top:604px;width:858px;height:632px;background:var(--cream);border:2px solid var(--line);border-radius:36px;
  box-shadow:0 22px 50px rgba(78,54,50,.18);padding:40px 48px;text-align:center}
.eyebrow{font-size:24px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--primary)}
.title{margin-top:14px;font-family:'Lora',serif;font-weight:700;font-size:48px;line-height:1.1;white-space:nowrap}
.title em{font-style:italic;font-weight:600;color:var(--primary)}
.prices{margin-top:12px;display:flex;align-items:center;justify-content:center;gap:28px;height:160px}
.old{font-size:60px;font-weight:700;color:var(--muted);text-decoration:line-through;text-decoration-thickness:5px;text-decoration-color:var(--primary)}
.arrow{font-size:44px;color:var(--detail)}
.new{font-family:'Lora',serif;font-weight:700;font-size:150px;line-height:1;color:var(--primary)}
.hidden{visibility:hidden}
.save{display:inline-block;margin-top:6px;background:var(--soft);border-radius:999px;padding:10px 24px;font-size:26px;font-weight:800;color:var(--ink)}
.rows{margin-top:20px;display:flex;flex-direction:column;gap:8px;font-size:27px;font-weight:600;color:var(--ink)}
.rows div::before{content:'✓  ';color:var(--primary);font-weight:800}
.foot{margin-top:20px;font-size:20px;line-height:1.35;font-weight:600;color:var(--muted)}
"""


def offer_card(eyebrow: str, title: str, reveal: bool, save: str, rows: list[str], foot: str) -> str:
    rows_html = "".join(f"<div>{r}</div>" for r in rows)
    hid = "" if reveal else " hidden"
    return page(
        f"""<div class="paper"></div><div class="card">
<div class="eyebrow">{eyebrow}</div><div class="title">{title}</div>
<div class="prices"><span class="old">$550</span><span class="arrow{hid}">→</span><span class="new{hid}">$397</span></div>
<div class="save{hid}">{save}</div>
<div class="rows{hid}">{rows_html}</div>
<div class="foot">{foot}</div></div>""",
        OFFER_CSS,
    )


CERT_CSS = """
.bg{position:absolute;inset:0;background:linear-gradient(160deg,#F1DCD5 0%,#E3C3BA 60%,#D3A99F 100%)}
.cert{position:absolute;left:96px;top:650px;width:786px;height:520px;background:var(--cream);border-radius:22px;transform:rotate(-2.5deg);
  box-shadow:0 30px 60px rgba(78,54,50,.30);padding:22px}
.inner{position:absolute;inset:22px;border:3px double #C99A8F;border-radius:14px;padding:34px 40px;text-align:center}
.brand{font-size:22px;font-weight:800;letter-spacing:.3em;text-transform:uppercase;color:var(--primary)}
.ct{margin-top:14px;font-family:'Lora',serif;font-style:italic;font-weight:600;font-size:66px;line-height:1.05;color:var(--ink)}
.season{margin-top:8px;font-size:23px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--detail)}
.rule{width:120px;height:2px;background:#C99A8F;margin:20px auto}
.svc{font-family:'Lora',serif;font-weight:700;font-size:42px;color:var(--ink)}
.inc{margin-top:8px;font-size:24px;font-weight:600;color:var(--muted)}
.lines{margin-top:30px;display:flex;gap:36px;justify-content:center;font-size:22px;font-weight:700;color:var(--muted);letter-spacing:.06em}
.lines span{border-bottom:2px solid var(--line);padding:0 70px 6px 0}
.fine2{margin-top:26px;font-size:19px;font-weight:600;color:var(--detail);letter-spacing:.04em}
.bow{position:absolute;right:-8px;top:-8px;width:120px;height:120px;background:var(--primary);clip-path:polygon(0 0,100% 0,100% 100%);border-top-right-radius:22px}
"""


def certificate_card() -> str:
    return page(
        """<div class="bg"></div><div class="cert"><div class="bow"></div><div class="inner">
<div class="brand">Yoly Brow Studio</div>
<div class="ct">Certificado de Regalo</div>
<div class="season">Navidad 2026 · Salinas</div>
<div class="rule"></div>
<div class="svc">Cejas Ombré Powder</div>
<div class="inc">Incluye diseño a su medida frente al espejo</div>
<div class="lines"><span>Para:</span><span>De:</span></div>
<div class="fine2">Ella agenda su cita y elige su forma con Yoly</div>
</div></div>""",
        CERT_CSS,
    )


GV_CSS = OFFER_CSS + """
.card{padding:26px 42px;top:540px;height:700px}
.prize{margin-top:12px;display:flex;gap:14px;justify-content:center}
.prize img{width:250px;height:100px;object-fit:cover;border-radius:18px;border:2px solid var(--line)}
.cta{display:inline-block;margin-top:10px;background:var(--ink);color:var(--cream);border-radius:999px;padding:10px 26px;font-size:25px;font-weight:800}
.big{margin-top:8px;font-family:'Lora',serif;font-weight:700;font-size:52px;line-height:1.06}
.big em{font-style:italic;font-weight:600;color:var(--primary)}
.val{display:inline-block;margin-top:12px;background:var(--primary);color:var(--cream);border-radius:999px;padding:9px 24px;font-size:24px;font-weight:800;letter-spacing:.06em}
.gv-steps{margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;text-align:left;font-size:22px;font-weight:700;color:var(--ink);padding:0 12px}
.gv-steps div::before{content:'✓ ';color:var(--primary);font-weight:800}
.voucher-bar{display:inline-block;margin-top:14px;background:var(--soft);border-radius:999px;padding:8px 22px;font-size:22px;font-weight:800;color:var(--ink)}
.fine{margin-top:10px;font-size:21px;font-weight:700;color:var(--primary)}
.disc{margin-top:8px;font-size:18px;line-height:1.25;font-weight:600;color:var(--muted)}
.foot{margin-top:6px;font-size:16px;line-height:1.2;color:var(--muted)}
"""

# Both thumbnails come from reel 1's set (client liked it): ba1 "después" photo + a still of the "después" half of result-4.mp4.
PRIZE_IMGS = ("antes-despues-ombre-1-despues.jpg", "result-4-despues.jpg")


def _prize() -> str:
    a, b = (img_uri(x) for x in PRIZE_IMGS)
    return (f'<div class="prize"><img src="{a}" style="object-position:50% 45%">'
            f'<img src="{b}" style="object-position:50% 15%"></div>')


def giveaway_end_card() -> str:
    """Organic (pinned IG post) version: social entry mechanics, rules in the caption."""
    return page(
        f"""<div class="paper"></div><div class="card">
<div class="eyebrow">Sorteo de invierno · Yoly Brow Studio</div>
<div class="big">Gana tus<br><em>Cejas Ombré Powder</em></div>
<div class="val">Valor $550 · Gratis</div>
{_prize()}
<div class="gv-steps">
  <div>Sigue nuestra página</div>
  <div>Dale like a este post</div>
  <div>Comenta y etiqueta a 1 amiga</div>
  <div>Súbelo a tu historia</div>
</div>
<div class="voucher-bar">Cada acción = 1 boleto para participar</div>
<div class="cta">👇 Participa aquí en este post</div>
<div class="fine">Cierra 1 de enero · Ganadora el 2 de enero · 18+</div>
<div class="disc">Primera sesión · Retoque 6 semanas $195 aparte</div>
<div class="foot">Sorteo no patrocinado ni administrado por Instagram o Meta.</div></div>""",
        GV_CSS,
    )


def giveaway_ad_end_card() -> str:
    """Paid version: the only entry is the free sign-up link (no like/tag/share mechanics in a Meta ad)."""
    return page(
        f"""<div class="paper"></div><div class="card">
<div class="eyebrow">Sorteo de invierno · Yoly Brow Studio</div>
<div class="big">Gana tus<br><em>Cejas Ombré Powder</em></div>
<div class="val">Valor $550 · Gratis</div>
{_prize()}
<div class="gv-steps" style="grid-template-columns:1fr">
  <div>Regístrate gratis en el link</div>
  <div>Toma 20 segundos · Sin compra</div>
</div>
<div class="cta">👇 Regístrate en el link</div>
<div class="fine">Cierra 1 de enero · Ganadora el 2 de enero · 18+</div>
<div class="disc">Primera sesión · Retoque 6 semanas $195 aparte</div>
<div class="foot">Sorteo no patrocinado ni administrado por Instagram o Meta.</div></div>""",
        GV_CSS,
    )


def video_card_bg(title: str, sub: str) -> str:
    return page(
        f"""<div class="paper"></div>
<div class="frame" style="background:#4E3632"></div>
<div class="label"><div class="t">{title}</div><div class="s">{sub}</div></div>""",
        PHOTO_CSS,
    )


def build_cards() -> dict[str, str]:
    retoque = "Primera sesión · Retoque 6 semanas $195 aparte"
    real = "Trabajo real · Yoly Brow Studio"
    return {
        "vid_real": video_card_bg("Cejas Ombré Powder", "Antes y después · " + real),
        "vid_reaction": video_card_bg("Su reacción al verse", real),
        "design_mirror": photo_card("diseno.jpg", "Paso 1", "Diseño a tu medida", "Antes de empezar", "50% 30%"),
        "ba1_before": photo_card("antes-despues-ombre-1-antes.jpg", "Antes", "Cejas Ombré Powder", real, "50% 50%"),
        "ba1_after": photo_card("antes-despues-ombre-1-despues.jpg", "Después", "Cejas Ombré Powder", real, "50% 50%", True),
        "gv_result_a": photo_card("antes-despues-ombre-1-despues.jpg", "Trabajo real", "Cejas Ombré Powder", "Valor $550 · Gratis", "50% 50%", True),
        "offer_winter_a": offer_card("Invierno · Solo 15 cupos", "Cejas <em>Ombré Powder</em>", False,
                                     "Ahorras $153", ["Solo 15 cupos de invierno", "Llamada gratis de 15 min con Yoly"],
                                     "Yoly Brow Studio · Salinas · " + retoque),
        "offer_winter_b": offer_card("Invierno · Solo 15 cupos", "Cejas <em>Ombré Powder</em>", True,
                                     "Ahorras $153", ["Solo 15 cupos de invierno", "Llamada gratis de 15 min con Yoly"],
                                     "Yoly Brow Studio · Salinas · " + retoque),
        "gift_certificate": certificate_card(),
        "offer_gift_a": offer_card("Certificado de regalo · Navidad", "Cejas <em>Ombré Powder</em>", False,
                                   "Certificado digital o listo para imprimir",
                                   ["Ella elige su forma con Yoly", "Apártalo hasta el 24 de diciembre"],
                                   "Yoly Brow Studio · Salinas · " + retoque),
        "offer_gift_b": offer_card("Certificado de regalo · Navidad", "Cejas <em>Ombré Powder</em>", True,
                                   "Certificado digital o listo para imprimir",
                                   ["Ella elige su forma con Yoly", "Apártalo hasta el 24 de diciembre"],
                                   "Yoly Brow Studio · Salinas · " + retoque),
        "end_giveaway": giveaway_end_card(),
        "end_giveaway_ad": giveaway_ad_end_card(),
    }


# ---------------------------------------------------------------- utilities
def run(cmd: list[str]) -> None:
    r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if r.returncode != 0:
        raise SystemExit(f"FAILED: {' '.join(cmd[:6])}...\n{r.stderr[-1500:]}")


def chrome(html_path: pathlib.Path, png_path: pathlib.Path | None, w: int, h: int) -> dict | None:
    """Screenshot (transparent bg) or, with png_path None, dump DOM and return text rects."""
    with tempfile.TemporaryDirectory() as ud:
        base = [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                f"--user-data-dir={ud}", "--default-background-color=00000000", f"--window-size={w},{h}",
                "--virtual-time-budget=6000", "--allow-file-access-from-files"]
        if png_path is not None:
            run(base + [f"--screenshot={png_path}", html_path.resolve().as_uri()])
            return None
        r = subprocess.run(base + ["--dump-dom", html_path.resolve().as_uri()], capture_output=True, text=True)
        m = re.search(r"data-rects=\"([^\"]*)\"", r.stdout)
        return json.loads(html.unescape(m.group(1))) if m else None


def render_html(name: str, doc: str, audit: bool = True) -> tuple[pathlib.Path, list | None]:
    hp = WORK / "html" / f"{name}.html"
    pp = WORK / "png" / f"{name}.png"
    hp.parent.mkdir(parents=True, exist_ok=True)
    pp.parent.mkdir(parents=True, exist_ok=True)
    hp.write_text(doc, encoding="utf-8")
    chrome(hp, pp, W, H)
    rects = chrome(hp, None, W, H) if audit else None
    return pp, rects


def norm(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9$ ]", "", s)


def norm_tokens(text: str) -> list[str]:
    out = []
    for t in text.split():
        t = norm(t).replace("$", "")
        if not t:
            continue
        t = ASR_EQUIV.get(t, t)
        out.extend(DIGITS.get(t, t).split())
    return out


def dur(p: pathlib.Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                       capture_output=True, text=True)
    return float(r.stdout.strip())


def file_sha256(p: pathlib.Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for blk in iter(lambda: f.read(1 << 16), b""):
            h.update(blk)
    return h.hexdigest()


# ---------------------------------------------------------------- whisper + timing
def whisper(cid: str, force: bool) -> dict:
    TRANS.mkdir(parents=True, exist_ok=True)
    src = RAW / f"{cid}.mp4"
    src_hash = file_sha256(src)
    js = TRANS / f"{cid}.json"
    if not force and js.exists():
        cached = json.loads(js.read_text())
        if cached.get("_source_sha256") == src_hash:
            return cached
        # Legacy cache without hash: backfill once if file wasn't overwritten, or re-transcribe if mismatched.
        if "_source_sha256" not in cached and src.stat().st_mtime <= js.stat().st_mtime:
            cached["_source_sha256"] = src_hash
            js.write_text(json.dumps(cached, ensure_ascii=False))
            return cached
    run([str(WHISPER), str(src), "--model", WHISPER_MODEL, "--language", "es",
         "--word-timestamps", "True", "--output-format", "json", "--output-dir", str(TRANS), "--output-name", cid])
    d = json.loads(js.read_text())
    d["_source_sha256"] = src_hash
    js.write_text(json.dumps(d, ensure_ascii=False))
    return d


def asr_words(d: dict) -> list[dict]:
    """Whisper words, digits expanded to spoken tokens with split timing."""
    out = []
    for s in d["segments"]:
        for w in s["words"]:
            toks = norm_tokens(w["word"])
            if not toks:
                continue
            step = (w["end"] - w["start"]) / len(toks)
            for i, t in enumerate(toks):
                out.append({"t": t, "start": w["start"] + i * step, "end": w["start"] + (i + 1) * step})
    return out


def verify(cid: str, d: dict) -> dict:
    ref = norm_tokens(SCRIPTS[cid])
    hyp = [w["t"] for w in asr_words(d)]
    sm = difflib.SequenceMatcher(a=ref, b=hyp, autojunk=False)
    # Extra sounds after the last script word (e.g. a laugh) are cut by the trim to the last word + PAD_OUT, so they don't count.
    issues = [(op, " ".join(ref[i1:i2]), " ".join(hyp[j1:j2])) for op, i1, i2, j1, j2 in sm.get_opcodes()
              if op != "equal" and not (op == "insert" and i1 == len(ref))]
    return {"id": cid, "ratio": round(sm.ratio(), 3), "issues": issues, "asr": d["text"].strip(), "ok": not issues}


def script_timing(cid: str, d: dict) -> list[dict]:
    """Map each script word (with punctuation) to raw-clip times via alignment to Whisper."""
    words = SCRIPTS[cid].split()
    ref = [norm_tokens(w) for w in words]  # usually 1 token each
    flat, owner = [], []
    for i, toks in enumerate(ref):
        for t in toks:
            flat.append(t)
            owner.append(i)
    hyp = asr_words(d)
    times: list[list[float] | None] = [None] * len(flat)
    sm = difflib.SequenceMatcher(a=flat, b=[h["t"] for h in hyp], autojunk=False)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal" or (op == "replace" and i2 - i1 == j2 - j1):
            for k in range(i2 - i1):
                times[i1 + k] = [hyp[j1 + k]["start"], hyp[j1 + k]["end"]]
        elif op == "replace":
            a, b = hyp[j1]["start"], hyp[j2 - 1]["end"]
            n = i2 - i1
            for k in range(n):
                times[i1 + k] = [a + (b - a) * k / n, a + (b - a) * (k + 1) / n]
    # interpolate gaps
    for i in range(len(times)):
        if times[i] is None:
            prev_end = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
            nxt = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), prev_end + 0.3)
            times[i] = [prev_end, max(prev_end + 0.05, nxt)]
    res = []
    for wi, w in enumerate(words):
        idx = [k for k, o in enumerate(owner) if o == wi]
        res.append({"w": w, "start": times[idx[0]][0], "end": times[idx[-1]][1]})
    return res


# ---------------------------------------------------------------- clip processing
def process_clip(cid: str, words: list[dict]) -> dict:
    src = RAW / f"{cid}.mp4"
    a = max(0.0, words[0]["start"] - PAD_IN)
    b = min(dur(src), words[-1]["end"] + PAD_OUT)
    out_v = WORK / "proc" / f"{cid}.mp4"
    out_a = WORK / "proc" / f"{cid}.wav"
    out_v.parent.mkdir(parents=True, exist_ok=True)
    vf = (f"trim={a:.3f}:{b:.3f},setpts=(PTS-STARTPTS)/{SPEED},fps={FPS},"
          f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},unsharp=5:5:0.45,format=yuv420p")
    # Soft gate: VidLab leaves inhales/breath tails at about -35..-45 dBFS between phrases; loudnorm then makes them audible.
    # Peak detection at -24 dBFS cuts breaths ~25-30 dB; tested on all 9 clips with no word frames cut >3 dB.
    af = (f"atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,"
          "highpass=f=70,agate=detection=peak:threshold=0.06:ratio=9:range=0.03:attack=3:release=90:knee=1,"
          f"atempo={SPEED},aresample=48000")
    run(["ffmpeg", "-y", "-i", str(src), "-vf", vf, "-an", "-c:v", "libx264", "-crf", "14", "-preset", "fast", str(out_v)])
    run(["ffmpeg", "-y", "-i", str(src), "-af", af, "-ac", "1", "-c:a", "pcm_s16le", str(out_a)])
    length = (b - a) / SPEED
    tw = [{"w": w["w"], "start": (w["start"] - a) / SPEED, "end": (w["end"] - a) / SPEED} for w in words]
    return {"id": cid, "video": out_v, "audio": out_a, "len": length, "words": tw, "trim": [round(a, 3), round(b, 3)]}


# ---------------------------------------------------------------- captions
CAP_CSS = """
.slot{position:absolute;left:0;width:1080px;height:340px}
.cap{position:absolute;top:24px;left:80px;width:818px;display:flex;justify-content:center}
.cap div{max-width:818px;background:rgba(78,54,50,.90);border:1.5px solid rgba(241,220,213,.30);border-radius:30px;padding:16px 22px;
  text-align:center;font-size:52px;line-height:1.24;font-weight:800;color:#FFFDF9;box-shadow:0 6px 16px rgba(0,0,0,.22)}
.cap span{padding:0 7px;border-radius:12px}
.cap span.on{background:#F1DCD5;color:#4E3632}
"""
SLOT_H = 340
SLOT_PAD = 24


def caption_tokens(words: list[dict]) -> list[dict]:
    toks, i = [], 0
    while i < len(words):
        merged = False
        for pat, disp in MERGES:
            seq = [norm(words[i + k]["w"]).replace("$", "") if i + k < len(words) else "" for k in range(len(pat))]
            if seq == pat:
                last = words[i + len(pat) - 1]["w"]
                punct = last[-1] if last[-1] in ",.?!" else ""
                toks.append({"w": disp + punct, "start": words[i]["start"], "end": words[i + len(pat) - 1]["end"]})
                i += len(pat)
                merged = True
                break
        if not merged:
            toks.append(dict(words[i]))
            i += 1
    return toks


def chunk(tokens: list[dict]) -> list[list[dict]]:
    chunks, cur = [], []
    for t in tokens:
        cur.append(t)
        text = " ".join(x["w"] for x in cur)
        if t["w"][-1] in ",.?!" or len(cur) >= 4 or len(text) >= 22:
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)
    # avoid 1-word orphans: merge into previous chunk when short
    fixed = []
    for c in chunks:
        if fixed and len(c) == 1 and len(" ".join(x["w"] for x in fixed[-1] + c)) <= 26 and fixed[-1][-1]["w"][-1] not in ".?!":
            fixed[-1] = fixed[-1] + c
        else:
            fixed.append(c)
    return fixed


def clean(w: str) -> str:
    return html.escape(w.rstrip(",.?!"))


def render_caption_states(name: str, chunks: list[list[dict]]) -> list[Image.Image]:
    states = [(ci, wi) for ci, c in enumerate(chunks) for wi in range(len(c))]
    imgs: list[Image.Image] = []
    batch = 30
    for b0 in range(0, len(states), batch):
        part = states[b0:b0 + batch]
        slots = []
        for k, (ci, wi) in enumerate(part):
            spans = "".join(f"<span class='{'on' if j == wi else ''}'>{clean(t['w'])}</span> " for j, t in enumerate(chunks[ci]))
            slots.append(f"<div class='slot' style='top:{k * SLOT_H}px'><div class='cap'><div>{spans.strip()}</div></div></div>")
        hgt = SLOT_H * len(part)
        doc = page("".join(slots), CAP_CSS).replace("height:1920px", f"height:{hgt}px")
        hp = WORK / "html" / f"{name}_caps_{b0}.html"
        pp = WORK / "png" / f"{name}_caps_{b0}.png"
        hp.write_text(doc, encoding="utf-8")
        chrome(hp, pp, W, hgt)
        sheet = Image.open(pp).convert("RGBA")
        for k in range(len(part)):
            imgs.append(sheet.crop((0, k * SLOT_H, W, (k + 1) * SLOT_H)))
    return imgs


# ---------------------------------------------------------------- audio bed
def make_bed(seconds: float, out: pathlib.Path) -> None:
    """Original warm pad: Fmaj9 <-> Dm9 slow morph, soft tremolo, lowpass + room echo. No samples, no rights issues."""
    fa = "sin(2*PI*174.61*t)+0.8*sin(2*PI*220*t)+0.7*sin(2*PI*261.63*t)+0.5*sin(2*PI*329.63*t)+0.35*sin(2*PI*392*t)"
    dm = "sin(2*PI*146.83*t)+0.8*sin(2*PI*174.61*t)+0.7*sin(2*PI*220*t)+0.5*sin(2*PI*261.63*t)+0.35*sin(2*PI*329.63*t)"
    expr = (f"0.06*(1+0.12*sin(2*PI*0.23*t))*((0.5+0.5*cos(2*PI*t/12))*({fa})+(0.5-0.5*cos(2*PI*t/12))*({dm}))")
    run(["ffmpeg", "-y", "-f", "lavfi", "-i", f"aevalsrc='{expr}':s=48000:d={seconds:.3f}",
         "-af", f"lowpass=f=1600,aecho=0.8:0.6:90|170:0.25|0.18,afade=t=in:d=1.0,afade=t=out:st={max(0, seconds - 1.6):.3f}:d=1.6,"
                "loudnorm=I=-24:TP=-6:LRA=7",
         "-ac", "2", "-ar", "48000", str(out)])


def loudnorm_2pass(src: pathlib.Path, out: pathlib.Path, target: float = -14.0) -> dict:
    r = subprocess.run(["ffmpeg", "-i", str(src), "-af", f"loudnorm=I={target}:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    af = (f"loudnorm=I={target}:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    run(["ffmpeg", "-y", "-i", str(src), "-af", af, "-ar", "48000", "-ac", "2", str(out)])
    return m


def measure_lufs(p: pathlib.Path) -> dict:
    r = subprocess.run(["ffmpeg", "-i", str(p), "-af", "loudnorm=print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    return {"I": float(m["input_i"]), "TP": float(m["input_tp"])}


# ---------------------------------------------------------------- segments
def overlay_doc(pill: str, chip: str | None) -> str:
    chip_html = f"<div class='chip'>{html.escape(chip)}</div>" if chip else ""
    return page(f"<div class='pill'><span>{html.escape(pill)}</span></div>{chip_html}")


def render_segment(seg: dict, clips: dict, cards: dict, overlays: dict, out: pathlib.Path) -> None:
    n = seg["frames"]
    v = seg["vis"]
    ov = overlays[(seg["ad"], v.get("chip"))]
    enc = ["-frames:v", str(n), "-an", "-c:v", "libx264", "-crf", "15", "-preset", "fast", "-pix_fmt", "yuv420p", "-r", str(FPS)]
    tail = f"[b][1:v]overlay=0:0:format=auto,format=yuv420p[v]"
    if v["kind"] == "presenter":
        c = clips[seg["clip"]]
        t0 = max(0.0, seg["t0"] - seg["clip_off"])
        cmd = ["ffmpeg", "-y", "-ss", f"{t0:.3f}", "-i", str(c["video"]), "-i", str(ov),
               "-filter_complex", f"[0:v]fps={FPS},tpad=stop_mode=clone:stop_duration=3[b];{tail}"]
    elif v["kind"] == "video":
        src = CLIPS / v["src"]
        cmd = ["ffmpeg", "-y", "-stream_loop", "-1", "-ss", f"{v.get('start', 0):.3f}", "-i", str(src), "-i", str(ov),
               "-filter_complex", f"[0:v]fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},"
                                  f"unsharp=5:5:0.5[b];{tail}"]
    elif v["kind"] == "video_card":
        src = CLIPS / v["src"]
        bg = cards[v["card"]]
        # Inset real video into the exact 858x524 editorial card window (x=60, y=604) so header/captions never touch eyes/brows.
        cmd = ["ffmpeg", "-y", "-loop", "1", "-i", str(bg), "-stream_loop", "-1", "-ss", f"{v.get('start', 0):.3f}", "-i", str(src),
               "-i", str(ov),
               "-filter_complex",
               f"[0:v]fps={FPS},format=rgba[bg];"
               f"[1:v]fps={FPS},scale=858:524:force_original_aspect_ratio=increase:flags=lanczos,crop=858:524,unsharp=5:5:0.45[vid];"
               f"[bg][vid]overlay=60:604:format=auto[card];"
               f"[card][2:v]overlay=0:0:format=auto,format=yuv420p[v]"]
    elif v["kind"] == "photo":
        src = CLEAN / v["src"]
        z = f"1+0.06*on/{n}"
        cmd = ["ffmpeg", "-y", "-loop", "1", "-i", str(src), "-i", str(ov),
               "-filter_complex", f"[0:v]scale={W * 2}:{H * 2}:force_original_aspect_ratio=increase,crop={W * 2}:{H * 2},"
                                  f"zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s={W}x{H}:fps={FPS}[b];{tail}"]
    else:  # still card
        cmd = ["ffmpeg", "-y", "-loop", "1", "-i", str(cards[v["card"]]), "-i", str(ov),
               "-filter_complex", f"[0:v]fps={FPS},format=rgba[b];{tail}"]
    run(cmd + ["-map", "[v]"] + enc + [str(out)])


# ---------------------------------------------------------------- build one ad
def build_ad(key: str, clips: dict, cards: dict, overlays: dict, audit: list) -> dict:
    ad = ADS[key]
    wd = WORK / key
    wd.mkdir(parents=True, exist_ok=True)

    # timeline
    off, offsets = 0.0, {}
    for cid in ad["clips"]:
        offsets[cid] = off
        off += clips[cid]["len"] + GAP
    voice_end = off - GAP
    total = voice_end + ad.get("end_hold", END_HOLD)
    total_frames = int(round(total * FPS))

    segs = []
    for ci, cid in enumerate(ad["clips"]):
        c = clips[cid]
        plan = ad["plan"][cid]
        for k, (anchor, vis) in enumerate(plan):
            t0 = offsets[cid] + (0.0 if anchor == 0 and k == 0 else c["words"][anchor]["start"] - 0.04)
            segs.append({"ad": key, "clip": cid, "clip_off": offsets[cid], "t0": max(0.0, t0), "vis": vis})
    for i, s in enumerate(segs):
        f0 = int(round(s["t0"] * FPS))
        f1 = int(round(segs[i + 1]["t0"] * FPS)) if i + 1 < len(segs) else total_frames
        s["f0"], s["frames"] = f0, f1 - f0
        s["t1"] = f1 / FPS
    segs[0]["f0"] = 0

    # segments (parallel)
    seg_files = [wd / f"seg_{i:02d}.mp4" for i in range(len(segs))]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        list(ex.map(lambda p: render_segment(p[0], clips, cards, overlays, p[1]), zip(segs, seg_files)))
    concat = wd / "concat.txt"
    concat.write_text("\n".join(f"file '{p}'" for p in seg_files))
    base = wd / "base.mp4"
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat), "-c", "copy", str(base)])

    # captions
    tokens = []
    for cid in ad["clips"]:
        for t in caption_tokens(clips[cid]["words"]):
            tokens.append({**t, "start": t["start"] + offsets[cid], "end": t["end"] + offsets[cid], "clip": cid})
    chunks = []
    for cid in ad["clips"]:
        chunks += chunk([t for t in tokens if t["clip"] == cid])
    state_imgs = render_caption_states(key, chunks)
    flat = [(ci, wi, t) for ci, c in enumerate(chunks) for wi, t in enumerate(c)]

    def cap_mode(t: float) -> str:
        for s in segs:
            if s["t0"] - 1e-6 <= t < s["t1"]:
                return s["vis"].get("cap", "top")
        return "top"

    capdir = wd / "caps"
    if capdir.exists():
        shutil.rmtree(capdir)
    capdir.mkdir()
    blank = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    blank_p = capdir / "blank.png"
    blank.save(blank_p)
    events = []  # (frame_start, png)
    cap_boxes = []
    for k, (ci, wi, t) in enumerate(flat):
        start = t["start"]
        if k + 1 < len(flat):
            nxt = flat[k + 1][2]["start"]
            end = nxt if flat[k + 1][0] == ci else min(nxt, chunks[ci][-1]["end"] + 0.45)
        else:
            end = min(total, t["end"] + 0.6)
        if end <= start:
            continue
        sprite = state_imgs[k]
        bbox = sprite.getchannel("A").point(lambda v: 255 if v > 100 else 0).getbbox()  # pill body (shadow excluded)
        mode = cap_mode(start + 0.01)
        canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        y = CAP_TOP - SLOT_PAD if mode != "low" else CAP_LOW_BOTTOM - bbox[3]
        canvas.alpha_composite(sprite, (0, y))
        p = capdir / f"c{k:03d}.png"
        canvas.save(p)
        cap_boxes.append((bbox[0], y + bbox[1], bbox[2], y + bbox[3]))
        events.append((int(round(start * FPS)), p))
        events.append((int(round(end * FPS)), blank_p))
    events.sort(key=lambda e: e[0])
    # dedupe: keep last event for same frame, build concat list
    timeline: list[tuple[int, pathlib.Path]] = [(0, blank_p)]
    for f, p in events:
        if f == timeline[-1][0]:
            timeline[-1] = (f, p)
        elif f > timeline[-1][0]:
            timeline.append((f, p))
    lines = []
    for i, (f, p) in enumerate(timeline):
        f_next = timeline[i + 1][0] if i + 1 < len(timeline) else total_frames
        if f_next <= f:
            continue
        lines.append(f"file '{p}'\nduration {(f_next - f) / FPS:.5f}")
    lines.append(f"file '{timeline[-1][1]}'")
    cap_list = wd / "caps.txt"
    cap_list.write_text("\n".join(lines))
    for bx in cap_boxes:
        audit.append({"ad": key, "what": "caption", "box": bx, "ok": in_safe(bx)})

    # audio
    parts = []
    for cid in ad["clips"]:
        parts += ["-i", str(clips[cid]["audio"])]
    n = len(ad["clips"])
    fc = "".join(f"[{i}:a]apad=pad_dur={GAP if i < n - 1 else ad.get('end_hold', END_HOLD)}[a{i}];" for i in range(n))
    fc += "".join(f"[a{i}]" for i in range(n)) + f"concat=n={n}:v=0:a=1[v]"
    voice = wd / "voice.wav"
    run(["ffmpeg", "-y"] + parts + ["-filter_complex", fc, "-map", "[v]", "-ar", "48000", "-ac", "1", str(voice)])
    voice_n = wd / "voice_n.wav"
    loudnorm_2pass(voice, voice_n, -14.0)
    bed = wd / "bed.wav"
    make_bed(total, bed)
    bed_att = wd / "bed_att.wav"
    # Attenuate bed -15 dB relative to its -24 LUFS render -> ~-39 LUFS (~25 dB below the -14 LUFS voice).
    run(["ffmpeg", "-y", "-i", str(bed), "-af", "volume=-15dB", "-ar", "48000", "-ac", "2", str(bed_att)])
    mix = wd / "mix.wav"
    run(["ffmpeg", "-y", "-i", str(voice_n), "-i", str(bed_att), "-filter_complex",
         "[0:a][1:a]amix=inputs=2:duration=first:normalize=0[m]",
         "-map", "[m]", "-ar", "48000", str(mix)])
    mix_n = wd / "mix_n.wav"
    loudnorm_2pass(mix, mix_n, -14.0)
    voice_lufs = measure_lufs(voice_n)
    bed_lufs = measure_lufs(bed_att)
    stem_gap_lu = round(voice_lufs["I"] - bed_lufs["I"], 2)

    # final mux
    OUT.mkdir(parents=True, exist_ok=True)
    final = OUT / f"{ad['out']}.mp4"
    run(["ffmpeg", "-y", "-i", str(base), "-f", "concat", "-safe", "0", "-i", str(cap_list), "-i", str(mix_n),
         "-filter_complex", f"[1:v]fps={FPS},format=rgba[c];[0:v][c]overlay=0:0:format=auto:eof_action=pass,format=yuv420p[v]",
         "-map", "[v]", "-map", "2:a", "-c:v", "libx264", "-profile:v", "high", "-crf", "18", "-preset", "medium",
         "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{total_frames / FPS:.3f}",
         "-movflags", "+faststart", str(final)])

    # poster from caption-free end hold + QA frames
    pt = max(0.0, total - 0.35)
    run(["ffmpeg", "-y", "-ss", f"{pt:.3f}", "-i", str(final), "-frames:v", "1", "-q:v", "2", str(OUT / f"{ad['out']}-poster.jpg")])
    QA.mkdir(parents=True, exist_ok=True)
    picks = pick_qa(segs)
    qa_files = []
    for j, (t, label) in enumerate(picks):
        qp = QA / f"{key}_{j + 1}_{label}.jpg"
        run(["ffmpeg", "-y", "-ss", f"{t:.3f}", "-i", str(final), "-frames:v", "1", "-q:v", "3", str(qp)])
        qa_files.append(qp.name)
    sheet = QA / f"{key}_contact.jpg"
    run(["ffmpeg", "-y", "-i", str(final), "-vf", f"fps=1.5,scale=270:-1,tile=6x{int(total * 1.5 / 6) + 1}", "-frames:v", "1",
         "-q:v", "4", str(sheet)])

    lufs = measure_lufs(final)
    info = {"ad": key, "file": final.name, "seconds": round(total_frames / FPS, 2), "lufs": lufs,
            "voice_bed_gap_lu": stem_gap_lu, "qa": qa_files,
            "segments": [{"t0": round(s["t0"], 2), "t1": round(s["t1"], 2), "clip": s["clip"],
                          "vis": s["vis"].get("card") or s["vis"].get("src") or s["vis"]["kind"]} for s in segs]}
    print(json.dumps(info, ensure_ascii=False))
    return info


def pick_qa(segs: list[dict]) -> list[tuple[float, str]]:
    out = [(min(0.9, segs[0]["t1"] - 0.1), "hook")]
    seen = set()
    for s in segs[1:]:
        v = s["vis"]
        label = (v.get("card") or v.get("src") or v["kind"]).replace(".mp4", "").replace(".jpg", "")
        if label in seen:
            continue
        seen.add(label)
        out.append(((s["t0"] + s["t1"]) / 2, label))
    if len(out) > 6:
        out = out[:1] + out[1:-1][:: max(1, (len(out) - 2) // 4)][:4] + out[-1:]
    out[-1] = (segs[-1]["t1"] - 0.3, out[-1][1] + "_end")
    return out


def in_safe(b) -> bool:
    x0, y0, x1, y1 = b
    return x0 >= SAFE_LEFT and y0 >= SAFE_TOP and x1 <= SAFE_RIGHT and y1 <= SAFE_BOTTOM


# ---------------------------------------------------------------- main
def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ads", nargs="*", default=list(ADS))
    ap.add_argument("--rewhisper", action="store_true")
    ap.add_argument("--allow-warnings", action="store_true", help="do not fail build on Whisper diffs or safe-zone violations")
    a = ap.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)

    need = sorted({c for k in a.ads for c in ADS[k]["clips"]})
    report, clips = [], {}
    for cid in need:
        d = whisper(cid, a.rewhisper)
        report.append(verify(cid, d))
        clips[cid] = process_clip(cid, script_timing(cid, d))
    with open(QA / "whisper_report.md", "w", encoding="utf-8") as f:
        f.write("# Whisper verification · Yoly winter VidLab clips\n\nModel `whisper-large-v3-turbo` (mlx), language `es`, word timestamps.\n"
                f"Benign ASR equivalences accepted: {ASR_EQUIV}; digits expanded: {DIGITS}.\n\n")
        f.write("| Clip | Match | Trim (raw s) | Processed len (s) | ASR text | Diffs |\n|---|---|---|---|---|---|\n")
        for r in report:
            c = clips[r["id"]]
            diffs = "; ".join(f"{op}: '{x}' → '{y}'" for op, x, y in r["issues"]) or "none"
            f.write(f"| {r['id']} | {r['ratio']} | {c['trim'][0]}–{c['trim'][1]} | {c['len']:.2f} | {r['asr']} | {diffs} |\n")
    bad_whisper = [r for r in report if not r["ok"]]
    for r in report:
        print(f"whisper {r['id']}: ratio={r['ratio']} issues={r['issues']}")
    if bad_whisper and not a.allow_warnings:
        raise SystemExit(f"Whisper verification failed on {[r['id'] for r in bad_whisper]}. Fix clip or pass --allow-warnings.")

    cards, audit = {}, []
    docs = build_cards()
    overlays_needed = {(k, v.get("chip")) for k in a.ads for plan in ADS[k]["plan"].values() for _, v in plan}

    def do_card(item):
        name, doc = item
        return name, render_html(name, doc)

    def do_ov(key_chip):
        k, chip = key_chip
        name = f"ov_{k}_{re.sub(r'[^a-z0-9]+', '_', norm(chip or 'none'))}"
        return key_chip, render_html(name, overlay_doc(ADS[k]["pill"], chip))

    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        card_res = list(ex.map(do_card, docs.items()))
        ov_res = list(ex.map(do_ov, overlays_needed))
    for name, (png, rects) in card_res:
        cards[name] = png
        for r in rects or []:
            audit.append({"ad": "card", "what": f"{name}: {r[0]}", "box": r[1:], "ok": in_safe(r[1:])})
        if rects is None:
            audit.append({"ad": "card", "what": f"{name}: rect probe failed", "box": None, "ok": False})
    overlays = {}
    for kc, (png, rects) in ov_res:
        overlays[kc] = png
        for r in rects or []:
            audit.append({"ad": kc[0], "what": f"overlay: {r[0]}", "box": r[1:], "ok": in_safe(r[1:])})

    infos = [build_ad(k, clips, cards, overlays, audit) for k in a.ads]

    bad = [x for x in audit if not x["ok"]]
    with open(QA / "safe_zone_audit.json", "w", encoding="utf-8") as f:
        json.dump({"zone": {"top": SAFE_TOP, "bottom": SAFE_BOTTOM, "left": SAFE_LEFT, "right": SAFE_RIGHT},
                   "checked": len(audit), "violations": bad, "ads": infos}, f, indent=2, ensure_ascii=False)
    print(f"safe-zone audit: {len(audit)} text boxes checked, {len(bad)} violations")
    for b in bad:
        print("  VIOLATION", b)
    if bad and not a.allow_warnings:
        raise SystemExit(f"Safe-zone audit failed with {len(bad)} violation(s). Fix layout or pass --allow-warnings.")


if __name__ == "__main__":
    main()

"""New presenter lines for the avatar-offer ad, same AI Yoly as campaigns/2026-12-yoly-ia (same start frame + voice ref).

  KEY="$(agent-secret get lunareel/vidlab-api-key)" VIDLAB_API_KEY="$KEY" python3 gen_clips.py [--quote] [IDs...]

Model: VidLab 1.5 Talking Video (vidlab-video-flash), 9:16, $0.04/s. Writes clips/<ID>.mp4 (+ .job.json, resumable).
Media is git-ignored; the start frame and voice live in the main checkout's campaigns/2026-12-yoly-ia/ (also ignored).
"""
import sys, json, pathlib
sys.path.insert(0, str(pathlib.Path.home() / "Developer/lizbeth/tools"))
from vidlab_client import balance_usd, generate, upload, req  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
SRC = pathlib.Path.home() / "Developer/yoly-brow-studio/campaigns/2026-12-yoly-ia"
ACCENT = "Mexican Spanish, warm California Latina"
MODEL = "vidlab-video-flash"

LINES = {
    "N1": "Soy Yoly, de Yoly Brow Studio. Tus cejas ombré te quedan en trescientos noventa y siete dólares, en vez de quinientos cincuenta.",
    "N2": "Apartas con cincuenta dólares, que se descuentan del precio, y el resto lo pagas en tu cita.",
    "N3": "Estoy certificada en microblading y powder brows, y mis clientas me dan cinco estrellas en Google.",
    "N4": "Toca el botón, llena el quiz de treinta segundos y escoge tu horario.",
}


def refs():
    cache = HERE / "_work" / "vidlab_refs.json"
    if cache.exists():
        return json.loads(cache.read_text())
    d = {"image": upload(SRC / "frames/start.jpg"), "audio": upload(SRC / "voz/voice_ref_yoly_ia.mp3")}
    cache.write_text(json.dumps(d, indent=2))
    return d


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    ids = args or list(LINES)
    r = refs()
    print("balance", balance_usd())
    for cid in ids:
        inp = {"images": [r["image"]], "image_mode": "first_frame", "audio": r["audio"], "text": LINES[cid],
               "accent": ACCENT, "aspect_ratio": "9:16"}
        if "--quote" in sys.argv:
            print(cid, req("POST", "/v1/generations/quote", {"model": MODEL, "input": inp})["data"])
            continue
        generate(cid, MODEL, inp, HERE / "clips" / f"{cid}.mp4")
    print("balance", balance_usd())


if __name__ == "__main__":
    main()

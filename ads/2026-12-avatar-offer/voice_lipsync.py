"""Yoly's own voice (ElevenLabs clone of her voice note) on the AI presenter.

  ELEVENLABS_API_KEY=... python3 voice_lipsync.py tts [IDs]       # voice/<ID>.mp3  (eleven_multilingual_v2)
  VIDLAB_API_KEY=...     python3 voice_lipsync.py sync [IDs]      # lipsync/<ID>.mp4 (VidLab sync-lipsync-2; unreliable Dec 16, not used)
  ELEVENLABS_API_KEY=... python3 voice_lipsync.py sts [IDs]       # sts/<ID>.mp4: clip video + its audio in Yoly's cloned voice (USED)

Lines are spelled out for the TTS; captions in edit.py use digits.
Source clips: M1 from campaigns/2026-12-yoly-ia/clips (Dec 14), N1-N4 from clips/ (Dec 16). All git-ignored.
"""
import sys, os, json, math, pathlib, subprocess, urllib.request
sys.path.insert(0, str(pathlib.Path.home() / "Developer/lizbeth/tools"))

HERE = pathlib.Path(__file__).resolve().parent
OLD = pathlib.Path.home() / "Developer/yoly-brow-studio/campaigns/2026-12-yoly-ia/clips"
VOICE_ID = "BfuvZbwe32fNBp9qLUgh"   # "Yoly (Yoly Brow Studio) clon", from her own 33.6 s voice note (Dec 16)
MODEL = "eleven_multilingual_v2"
LINES = {
    "M1": "¡Hola, Monterey! Si estás cansada de pintarte las cejas todas las mañanas, escucha esto.",
    "N1": "Soy Yoly, de Yoly Brow Studio. Tus cejas ombré te quedan en trescientos noventa y siete dólares, en vez de quinientos cincuenta.",
    "N2": "Apartas con cincuenta dólares, que se descuentan del precio, y el resto lo pagas en tu cita.",
    "N3": "Estoy certificada en microblading y powder brows, y mis clientas me dan cinco estrellas en Google.",
    "N4": "Toca el botón, llena el quiz de treinta segundos y escoge tu horario.",
}


def src_clip(cid):
    return (OLD if cid == "M1" else HERE / "clips") / f"{cid}.mp4"


def dur(p):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]))


def tts(ids):
    out = HERE / "voice"; out.mkdir(exist_ok=True)
    for cid in ids:
        body = {"text": LINES[cid], "model_id": MODEL,
                "voice_settings": {"stability": 0.5, "similarity_boost": 0.85, "style": 0.15, "use_speaker_boost": True, "speed": 1.15}}
        r = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}?output_format=mp3_44100_128",
                                   data=json.dumps(body).encode(), method="POST",
                                   headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "content-type": "application/json"})
        with urllib.request.urlopen(r, timeout=120) as resp:
            (out / f"{cid}.mp3").write_bytes(resp.read())
        print(cid, round(dur(out / f"{cid}.mp3"), 2), "s", len(LINES[cid]), "chars")


def sync(ids):
    from vidlab_client import generate, upload, balance_usd
    print("balance", balance_usd())
    work = HERE / "_work"; out = HERE / "lipsync"; out.mkdir(exist_ok=True)
    for cid in ids:
        a = HERE / "voice" / f"{cid}.mp3"; ad = dur(a)
        # trim the 10 s source to the audio length (+0.4 s) so we pay only for what we use
        v = work / f"src_{cid}.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src_clip(cid)), "-t", f"{ad + 0.4:.2f}", "-an", "-c:v", "libx264",
                        "-crf", "16", "-preset", "fast", "-threads", "4", str(v)], check=True)
        d = math.ceil(max(ad, dur(v)))
        inp = {"video": upload(v), "audio": upload(a), "duration": d, "extra": {"sync_mode": "cut_off"}}
        generate(cid, "sync-lipsync-2", inp, out / f"{cid}.mp4")
    print("balance", balance_usd())



def sts(ids):
    """Used for the final: ElevenLabs speech-to-speech turns each clip's own audio into Yoly's cloned voice.
    Same words and timing, so the VidLab lip sync stays exact (sync-lipsync-2 failed 4 of 5 times on Dec 16)."""
    import uuid
    out = HERE / "sts"; out.mkdir(exist_ok=True); work = HERE / "_work"
    for cid in ids:
        src = work / f"sts_src_{cid}.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src_clip(cid)), "-vn", "-ac", "1", "-ar", "44100", str(src)], check=True)
        b = uuid.uuid4().hex
        part = lambda n, v: f'--{b}\r\nContent-Disposition: form-data; name="{n}"\r\n\r\n{v}\r\n'.encode()
        body = part("model_id", "eleven_multilingual_sts_v2") + part("voice_settings", json.dumps({"stability": 0.5, "similarity_boost": 0.9})) \
            + part("remove_background_noise", "false") \
            + f'--{b}\r\nContent-Disposition: form-data; name="audio"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode() \
            + src.read_bytes() + f"\r\n--{b}--\r\n".encode()
        r = urllib.request.Request(f"https://api.elevenlabs.io/v1/speech-to-speech/{VOICE_ID}?output_format=mp3_44100_128", data=body, method="POST",
                                   headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "content-type": f"multipart/form-data; boundary={b}"})
        mp3 = out / f"{cid}.mp3"
        with urllib.request.urlopen(r, timeout=180) as resp:
            mp3.write_bytes(resp.read())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src_clip(cid)), "-i", str(mp3), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                        "-c:a", "aac", "-b:a", "192k", str(out / f"{cid}.mp4")], check=True)
        print(cid, "video", round(dur(src_clip(cid)), 2), "voice", round(dur(mp3), 2))


if __name__ == "__main__":
    cmd, ids = sys.argv[1], sys.argv[2:] or list(LINES)
    {"tts": tts, "sync": sync, "sts": sts}[cmd](ids)

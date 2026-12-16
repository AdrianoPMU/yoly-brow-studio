"""Word timings + word-for-word check: ~/work/.venv-videokit/bin/python transcribe.py N1 N2 ... -> clips/<ID>.json, prints the text."""
import sys, json, pathlib, mlx_whisper
HERE = pathlib.Path(__file__).resolve().parent
for arg in sys.argv[1:]:
    p = (HERE / arg) if arg.endswith(".mp4") else HERE / "clips" / f"{arg}.mp4"
    r = mlx_whisper.transcribe(str(p), path_or_hf_repo="mlx-community/whisper-large-v3-turbo",
                               language="es", word_timestamps=True, initial_prompt="Yoly Brow Studio, Monterey, cejas ombré.")
    ws = [{"word": w["word"].strip(), "start": round(w["start"], 3), "end": round(w["end"], 3)} for s in r["segments"] for w in s["words"]]
    if "out/" not in str(p):   # word timings next to the clip (clips/ or lipsync/), never for a finished ad
        json.dump(ws, open(p.with_suffix(".json"), "w"), ensure_ascii=False, indent=0)
    print(p.stem, f"{ws[0]['start']:.2f}-{ws[-1]['end']:.2f}", r["text"].strip())

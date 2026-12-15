"""Word timings for each clip: ~/work/.venv-videokit/bin/python transcribe.py S1 L2 ... -> clips/<ID>.json, prints the text."""
import sys, json, pathlib, mlx_whisper
HERE = pathlib.Path(__file__).resolve().parent
for cid in sys.argv[1:]:
    r = mlx_whisper.transcribe(str(HERE / "clips" / f"{cid}.mp4"), path_or_hf_repo="mlx-community/whisper-large-v3-turbo",
                               language="es", word_timestamps=True, initial_prompt="Yoly Brow Studio, Monterey, Salinas.")
    ws = [{"word": w["word"].strip(), "start": round(w["start"], 3), "end": round(w["end"], 3)} for s in r["segments"] for w in s["words"]]
    json.dump(ws, open(HERE / "clips" / f"{cid}.json", "w"), ensure_ascii=False, indent=0)
    print(cid, f"{ws[0]['start']:.2f}-{ws[-1]['end']:.2f}", r["text"].strip())

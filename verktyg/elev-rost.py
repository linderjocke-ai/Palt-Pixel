"""Spelar in texterna i övningarna på paltpixel.se/elev med den fria svenska rösten Piper NST.

    pip install piper-tts
    python3 verktyg/elev-rost.py /sökväg/till/sv-se-nst-medium.onnx

Läser elev/ljud/texter.json (en lista med texter, exakt som de står i övningarna) och skriver
elev/ljud/<namn>.mp3 och elev/ljud/index.json (text -> fil). Bara nya texter spelas in.
Text som saknas i listan läses upp med webbläsarens egen röst i stället.
"""
import hashlib, json, os, subprocess, sys, tempfile, wave
from piper import PiperVoice, SynthesisConfig

ROT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UT = os.path.join(ROT, "elev", "ljud")

def main(modell):
    texter = json.load(open(os.path.join(UT, "texter.json"), encoding="utf-8"))
    rost = PiperVoice.load(modell, config_path=modell + ".json")
    lugn = SynthesisConfig(length_scale=1.12, noise_scale=0.6, noise_w_scale=0.7)
    index = {}
    for text in dict.fromkeys(texter):
        namn = hashlib.sha1(text.encode("utf-8")).hexdigest()[:10] + ".mp3"
        index[text] = namn
        if os.path.exists(os.path.join(UT, namn)):
            continue
        with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
            with wave.open(tmp.name, "wb") as w:
                rost.synthesize_wav(text, w, syn_config=lugn)
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-af", "adelay=100,apad=pad_dur=0.2",
                            "-ac", "1", "-b:a", "56k", os.path.join(UT, namn)], check=True)
    for f in os.listdir(UT):
        if f.endswith(".mp3") and f not in index.values():
            os.remove(os.path.join(UT, f))
    json.dump(index, open(os.path.join(UT, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(index), "texter klara")

if __name__ == "__main__":
    main(sys.argv[1])

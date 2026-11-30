"""Spelar in allt som Pixel säger i Kodstigen med den fria svenska rösten Piper NST.

Rösten är tränad av KB-labb på NST-materialet (licens CC0) och är gratis att använda.
Hämta rösten (sv-se-nst-medium) från https://github.com/rhasspy/piper/releases/tag/v0.0.2
och kör sedan:

    pip install piper-tts
    python3 verktyg/robot-rost.py /sökväg/till/sv-se-nst-medium.onnx

Skriptet läser texterna i robot/banor.js och FRAS i robot/app.js och skriver
robot/ljud/<namn>.mp3 och robot/ljud/index.json (text -> fil). Bara nya texter spelas in.
"""
import hashlib, json, os, re, subprocess, sys, tempfile, wave

from piper import PiperVoice, SynthesisConfig

ROT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "robot")
UT = os.path.join(ROT, "ljud")


def texter():
    banor = open(os.path.join(ROT, "banor.js"), encoding="utf-8").read()
    app = open(os.path.join(ROT, "app.js"), encoding="utf-8").read()
    t = re.findall(r'text:\s*"([^"]+)"', banor)
    fras = app[app.index("const FRAS = {"): app.index("};", app.index("const FRAS = {"))]
    t += re.findall(r':\s*"([^"]+)"', fras)
    return list(dict.fromkeys(t))


def main(modell):
    os.makedirs(UT, exist_ok=True)
    index_fil = os.path.join(UT, "index.json")
    index = json.load(open(index_fil, encoding="utf-8")) if os.path.exists(index_fil) else {}
    rost = PiperVoice.load(modell, config_path=modell + ".json")
    lugn = SynthesisConfig(length_scale=1.12, noise_scale=0.6, noise_w_scale=0.7)
    nytt = {}
    for text in texter():
        namn = hashlib.sha1(text.encode("utf-8")).hexdigest()[:10] + ".mp3"
        nytt[text] = namn
        if os.path.exists(os.path.join(UT, namn)):
            continue
        with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
            with wave.open(tmp.name, "wb") as w:
                rost.synthesize_wav(text, w, syn_config=lugn)
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name,
                            "-af", "adelay=150,apad=pad_dur=0.2", "-ac", "1", "-b:a", "64k",
                            os.path.join(UT, namn)], check=True)
        print("inspelad:", text)
    for namn in set(index.values()) - set(nytt.values()):
        p = os.path.join(UT, namn)
        if os.path.exists(p):
            os.remove(p)
    json.dump(nytt, open(index_fil, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(nytt), "texter klara")


if __name__ == "__main__":
    main(sys.argv[1])

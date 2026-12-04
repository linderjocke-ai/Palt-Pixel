#!/usr/bin/env python3
"""Verktyg för Planering 1B (paltpixel.se/planering).

Planeringen ligger krypterad i repot (repot är öppet). Nyckeln finns bara i
Supabase-tabellen planering (projekt palt-pixel) och sätts som miljövariabel:

    export PLANERING_NYCKEL=...   # select plan->>'nyckel' from public.planering;

Kommandon (kör från repots rot):
    python3 planering/verktyg/planering.py las bas            > /tmp/bas.json
    python3 planering/verktyg/planering.py las matematik      > /tmp/matematik.json
    python3 planering/verktyg/planering.py spara matematik /tmp/matematik.json
    python3 planering/verktyg/planering.py fil /tmp/ma-ku-kap1.pdf ma-ku-kap1
    python3 planering/verktyg/planering.py kontrollera

Se planering/README.md för formatet.
"""
import base64, json, os, re, sys
from pathlib import Path

try:
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
except ImportError:
    sys.exit("Installera först: pip install cryptography")

ROT = Path(__file__).resolve().parent.parent  # planering/
AMNEN = ["svenska", "matematik", "no", "so", "engelska", "bild", "idrott"]
AMNE_NAMN = {"svenska": "Svenska", "matematik": "Matematik", "no": "NO", "so": "SO",
             "engelska": "Engelska", "bild": "Bild", "idrott": "Idrott och hälsa"}
FALT = {"t", "b", "m", "ao", "v", "hl", "plan"}
IKONER = {"read", "readaloud", "computer", "alone", "pair", "together", "math", "swedish", "english", "create",
          "science", "social", "sport", "halfclass", "listen", "write", "cut", "paste", "done", "readbook",
          "outdoorday", "worksheet", "draw", "colour", "music"}


def nyckel() -> bytes:
    k = os.environ.get("PLANERING_NYCKEL", "").strip()
    if not k:
        sys.exit("PLANERING_NYCKEL saknas. Hämta den i Supabase: select plan->>'nyckel' from public.planering;")
    return base64.b64decode(k)


def kryptera(data: bytes) -> str:
    iv = os.urandom(12)
    return base64.b64encode(iv + AESGCM(nyckel()).encrypt(iv, data, None)).decode()


def dekryptera(text: str) -> bytes:
    raw = base64.b64decode(text.strip())
    return AESGCM(nyckel()).decrypt(raw[:12], raw[12:], None)


def sokvag(namn: str) -> Path:
    if namn == "bas":
        return ROT / "bas.enc"
    if namn not in AMNEN:
        sys.exit(f"Okänt ämne: {namn}. Välj bland: {', '.join(AMNEN)}")
    return ROT / "amnen" / f"{namn}.enc"


def las(namn: str) -> dict:
    return json.loads(dekryptera(sokvag(namn).read_text()))


def spara(namn: str, data: dict) -> None:
    p = sokvag(namn)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(kryptera(json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()))


def fel_i_amne(namn: str, data: dict, slots: dict) -> list[str]:
    fel = []
    lekt = data.get("lektioner")
    if not isinstance(lekt, dict):
        return [f"{namn}: 'lektioner' saknas"]
    for sid, L in lekt.items():
        s = slots.get(sid)
        if not s:
            fel.append(f"{namn} {sid}: inget pass i schemat med det id:t"); continue
        if s["s"] != AMNE_NAMN[namn]:
            fel.append(f"{namn} {sid}: passet är {s['s']}, inte {AMNE_NAMN[namn]}")
        okanda = set(L) - FALT
        if okanda:
            fel.append(f"{namn} {sid}: okända fält {sorted(okanda)}")
        if not str(L.get("t", "")).strip():
            fel.append(f"{namn} {sid}: rubrik (t) saknas")
        for st in L.get("ao", []) or []:
            if not st.get("label"):
                fel.append(f"{namn} {sid}: tomt steg i arbetsordningen")
            if st.get("icon") and st["icon"] not in IKONER:
                fel.append(f"{namn} {sid}: okänd ikon {st['icon']}")
        if len(L.get("ao", []) or []) > 10:
            fel.append(f"{namn} {sid}: högst 10 steg i arbetsordningen")
        for m in L.get("m", []) or []:
            if isinstance(m, dict) and m.get("fil") and not (ROT / "filer" / f"{m['fil']}.enc").exists():
                fel.append(f"{namn} {sid}: filen filer/{m['fil']}.enc finns inte")
        hl = L.get("hl")
        if isinstance(hl, dict) and hl.get("fil") and not (ROT / "filer" / f"{hl['fil']}.enc").exists():
            fel.append(f"{namn} {sid}: lärarhandledningen filer/{hl['fil']}.enc finns inte")
    return fel


def main(argv: list[str]) -> None:
    if len(argv) < 2:
        sys.exit(__doc__)
    cmd = argv[1]
    if cmd == "las" and len(argv) == 3:
        print(json.dumps(las(argv[2]), ensure_ascii=False, indent=1))
    elif cmd == "spara" and len(argv) == 4:
        data = json.loads(Path(argv[3]).read_text())
        if argv[2] != "bas":
            slots = {s["id"]: s for s in las("bas")["slots"]}
            fel = fel_i_amne(argv[2], data, slots)
            if fel:
                sys.exit("Sparades inte:\n" + "\n".join(fel[:40]))
        spara(argv[2], data)
        print(f"Sparat: {sokvag(argv[2]).relative_to(ROT.parent)}")
    elif cmd == "fil" and len(argv) == 4:
        namn = argv[3]
        if not re.fullmatch(r"[a-z0-9-]{1,60}", namn):
            sys.exit("Filnamnet får bara ha a–z, 0–9 och bindestreck.")
        if not argv[2].lower().endswith(".pdf"):
            sys.exit("Bara PDF-filer.")
        p = ROT / "filer" / f"{namn}.enc"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(kryptera(Path(argv[2]).read_bytes()))
        print(f"Sparat: {p.relative_to(ROT.parent)}  (länka med \"fil\": \"{namn}\")")
    elif cmd == "kontrollera":
        slots = {s["id"]: s for s in las("bas")["slots"]}
        alla = []
        for a in AMNEN:
            if sokvag(a).exists():
                alla += fel_i_amne(a, las(a), slots)
        print("\n".join(alla) if alla else "Allt ser bra ut.")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv)

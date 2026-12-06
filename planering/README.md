# Planering 1B – instruktion för ämneschattar

> **Ersatt 6 december 2026.** paltpixel.se/planering skickar nu vidare till appen Plan och lektion (plan.paltpixel.se, repot `plan-och-lektion`). Filerna här ligger kvar som arkiv; ämneschattarna skriver direkt i appen enligt `docs/amneschatt.md` i det repot.

`paltpixel.se/planering/` är Joakims veckoschema för klass 1B (åk 1, Stöcke skola, Umeå) läsåret 2026/27, v.49–v.23.
Sidan syns bara för Joakim när han är inloggad. Den visar varje lektion med innehåll, material att skriva ut
(med direktlänk till rätt sida i kopieringsunderlaget), lärarhandledning, arbetsordning och genomgång, och den kan skicka
veckan till skolvy.se som vyer (en skärm per lektion med arbetsordning och timer).

Varje ämne planeras i en egen chatt. Den här filen är allt en sådan chatt behöver veta.

## Var allt ligger

| Fil | Innehåll |
| --- | --- |
| `planering/bas.enc` | Veckor (lov, händelser, förberedelser) och alla pass i schemat (`slots`). **Ändras inte av ämneschattar.** |
| `planering/amnen/<ämne>.enc` | Ett ämnes lektionsinnehåll. Ämnen: `svenska`, `matematik`, `no`, `so`, `engelska`, `bild`, `idrott`. |
| `planering/filer/<namn>.enc` | Krypterade PDF:er: kopieringsunderlag och lärarhandledningar. |
| `planering/verktyg/planering.py` | Läser, sparar, krypterar och kontrollerar. |

Repot är öppet, därför är allt krypterat. Nyckeln finns i Supabase-projektet **palt-pixel** (`yxvecdddlgbrguywhqkk`):

```sql
select plan->>'nyckel' from public.planering;
```

Skriv aldrig nyckeln i en fil, en commit eller ett chattsvar.

## Arbetsgång i en ämneschatt

1. Klona `linderjocke-ai/palt-pixel`, `pip install cryptography --break-system-packages`, hämta nyckeln och sätt `export PLANERING_NYCKEL=...`.
2. Läs schemat: `python3 planering/verktyg/planering.py las bas > /tmp/bas.json` och ämnet: `... las matematik > /tmp/ma.json`.
3. Planera. Gör kopieringsunderlag och lärarhandledning som PDF (en KU per sida, går att skriva ut i A4 svartvitt).
4. Lägg in PDF:erna: `... fil /tmp/ma-kap1-ku.pdf ma-kap1-ku` (namn: a–z, 0–9, bindestreck; börja med ämnets förkortning).
5. Skriv in lektionerna i ämnets JSON och spara: `... spara matematik /tmp/ma.json` (sparar bara om allt stämmer).
6. Kör `... kontrollera`.
7. Gör en gren, committa bara `planering/amnen/<ämne>.enc` och `planering/filer/*`, öppna en pull request och be Joakim svara "slå ihop". Slå aldrig ihop utan hans ja.
8. Skicka också PDF:erna till Joakim i chatten, så att han har dem.

## Formatet

`amnen/<ämne>.enc` innehåller:

```json
{ "amne": "Matematik", "lektioner": { "<pass-id>": { ...lektion... } } }
```

Pass-id är datum och starttid enligt `bas.slots`, till exempel `2026-12-07_11.40`. Lektioner får bara läggas på pass med ämnets namn
(`slots[].s`). Ett pass utan lektion visas som "Inte planerad ännu".

En lektion:

| Fält | Krav | Exempel |
| --- | --- | --- |
| `t` | Rubrik, krävs | `"Kap 6 mål 2: Öppna utsagor, addition"` |
| `b` | Gör så här, för läraren eller en vikarie. Minut för minut när det behövs | `"Genomgång (10 min): … Sedan boken."` |
| `m` | Material att skriva ut eller ta fram. Text, eller objekt med länk till en PDF-sida | `["Burk och kulor", {"text": "KU 3 Talfamiljer", "fil": "ma-kap7-ku", "sida": 3}]` |
| `hl` | Lärarhandledning, valfri | `{"label": "Lärarhandledning kap 7", "fil": "ma-kap7-hl", "sida": 5}` |
| `ao` | Arbetsordning i Skolvy, högst 10 steg, kort elevspråk | `[{"label": "Mattekojan s. 120–123", "icon": "math"}]` |
| `v` | Det som visas stort för klassen vid genomgången (Skolvy). Tom = ingen genomgångsskärm | `"3 + __ = 7"` |
| `plan` | Länk till en extern planering, valfri | `{"label": "NO-planeringen", "url": "https://…"}` |

Ikoner i `ao`: read, readaloud, readbook, computer, alone, pair, together, halfclass, listen, write, worksheet, draw, colour, create,
cut, paste, math, swedish, english, science, social, sport, music, outdoorday, done.

Passets tid, längd (`min`, används till Skolvy-timern), grupp (`g`) och ram (`ram`) kommer från schemat och skrivs inte i lektionen.

## Klassen och skolan

- 22 elever, åk 1. Stor spridning i läs- och skrivutveckling. Inga elevnamn i något material.
- Veckoschema (samma varje vecka):
  - Mån: SV 8.30–9.40, NO 10.00–10.40, MA 11.40–12.40, SV 12.50–13.30
  - Tis: SV 8.30–9.40, SO 10.00–10.40, MA 11.50–12.50, Bild 13.00–13.30
  - Ons: Idrott 8.35–9.35, NO 10.10–10.50, SV 11.50–13.30
  - Tor: SV 8.30–9.40, SO 10.00–10.40, MA 11.40–12.40, SV 12.50–13.30
  - Fre: MA 8.30–9.20, Engelska 9.20–9.40, SV 11.40–13.10
- Morgonsamling 8.30–8.45 varje dag. Högläsning och frukt ca 9.25–9.40 (inte onsdag).
- Halvklass: tisdag 9.00–10.45 (en grupp, Rävarna och Lodjuren byter varje vecka) och torsdag 9.00–9.40 och 10.00–10.45 (en halva i taget). SO ligger alltså i halvklass.
- Resursperson onsdag efter lunch till ca 13.00, men ofta borta: planera utan.
- Umeå 2026/27: jullov 21 dec–10 jan, sportlov v.10, påsklov v.13, långfredag 26/3, Kristi himmelsfärd 6/5 och lovdag 7/5, sista skoldag ons 9 juni. Lokala studiedagar är okända.
- Chromebooks till eleverna. Skolan har Mediawebben. UR Play används.

## Läromedel och det som redan finns

- **Svenska:** Robin – hjälp en robot! (läsebok i nivåerna Blå/Grön/Röd och arbetsbok), ett kapitel i veckan som läxa till torsdag. Block 1 (v.50–51) har färdiga lektioner och PDF:er från en tidigare chatt (lärarhandledning 23 s., kopieringsunderlag 32 s.) som ännu inte är inlagda; be Joakim bifoga dem. Avstämning A i bedömningsstödet är gjord, B ligger v.17. Skrivträning varje morgon och eftermiddag v.46–v.22.
- **Matematik:** Mattekojan 1a på hösten (kap 6 start 3 dec), Mattekojan 1b på våren. Fredagar är mattefredagar utan bok. Bedömningsstödet i taluppfattning ligger v.14–15.
- **NO:** skolans NO-årshjul (fyra kryss för åk 1). Djurens år är klart. Planering: https://claude.ai/artifact/96oEmNmSaE5fCJi8bszgwG
- **SO:** Rädda Barnens Fri först, sedan 14 arbetsområden. Planering: https://claude.ai/artifact/YMR2rFQeemsxjnXxfUcEMQ
- **Engelska, bild, idrott:** enkla planeringar finns, utan kopieringsunderlag.

## Regler för materialet

- Lgr22: koppla till centralt innehåll för åk 1–3.
- Lektioner ska kunna köras av en vikarie: tydliga steg, "säg så här" där det hjälper, lite förberedelse.
- Tre nivåer där det passar (Blå, Grön, Röd i svenska). Tydliggörande pedagogik och bildstöd.
- Varje kopieringsunderlag ryms på en A4-sida och fungerar i svartvitt. Ord i nivåtexter ska stämma med det eleverna har lärt sig (antal ljud, bokstäver som är genomgångna).
- Arbetsordningen skrivs till eleverna: korta steg, det som görs först överst, "Klar? …" för extrauppgifter.

// Banor för Kodstigen – Pixels paltjakt.
// Värld 1 har inget varld-fält. Banorna i värld 2 har varld: 2.
// Tecken i kartan:  .  gräs   S  Pixel (start)   P  palten (mål)
//                   T  träd   #  sten   ~  vatten   =  bro
// riktning: vart Pixel tittar från början. 0 = upp, 1 = höger, 2 = ner, 3 = vänster
// lage: "direkt" = Pixel går direkt när man trycker på en pil
//       "program" = lägg alla kort först, tryck sedan på Kör
//       "gissa" och "laga" används i värld 3 (se där)
// kort i värld 1 (kartpilar): U = upp, D = ner, L = vänster, R = höger
//   Pixel vänder sig själv åt pilens håll och går ett steg.
// Robotpilar (kommer i värld 2): F = framåt, B = bakåt, V = sväng vänster, H = sväng höger
window.BANOR = [
  {
    namn: "Första steget",
    lage: "direkt", kort: "R", riktning: 1,
    text: "Hjälp Pixel till palten! Tryck på pilen så går Pixel ett steg.",
    karta: [
      ".T..T",
      "S...P",
      "..T..",
    ],
  },
  {
    namn: "Uppför backen",
    lage: "direkt", kort: "U", riktning: 0,
    text: "Nu ligger palten högre upp. Tryck på pilen som pekar uppåt.",
    karta: [
      "T.P..",
      "....T",
      "T....",
      "..S..",
    ],
  },
  {
    namn: "Åt andra hållet",
    lage: "direkt", kort: "LR", riktning: 1,
    text: "Palten ligger åt andra hållet. Vilken pil ska du välja?",
    karta: [
      "..T..",
      "P..S.",
      ".T..T",
    ],
  },
  {
    namn: "Första hörnet",
    lage: "direkt", kort: "ULR", riktning: 0,
    text: "Nu behövs två olika pilar. Först uppåt, sedan åt sidan.",
    karta: [
      "...P",
      ".T..",
      "S..T",
    ],
  },
  {
    namn: "Runt stenen",
    lage: "direkt", kort: "UDLR", riktning: 1,
    text: "En stor sten står i vägen. Gå runt den!",
    karta: [
      "S.#..",
      "..#.P",
      ".....",
    ],
  },
  {
    namn: "Hela vägen på en gång",
    lage: "program", kort: "UDLR", riktning: 1,
    text: "Nu lägger du alla pilar först. Tryck sedan på Kör!",
    karta: [
      "..T...",
      "S...P.",
      "T...T.",
    ],
  },
  {
    namn: "Hörnet",
    lage: "program", kort: "UDLR", riktning: 1,
    text: "Lägg pilarna i rätt ordning. Tryck sedan på Kör.",
    karta: [
      "S..T",
      "T...",
      "..P.",
    ],
  },
  {
    namn: "Ladugården",
    lage: "program", kort: "UDLR", riktning: 0,
    text: "Gå runt ladugårdens stenar till palten.",
    karta: [
      ".....",
      ".##.P",
      ".#...",
      "S#.T.",
    ],
  },
  {
    namn: "Slingan",
    lage: "program", kort: "UDLR", riktning: 0,
    text: "Palten ligger på andra sidan stenarna. Hitta en kort väg!",
    karta: [
      "T...T",
      "..S..",
      "#.#.#",
      "..P..",
    ],
  },
  {
    namn: "Bron",
    lage: "program", kort: "UDLR", riktning: 2,
    text: "Pixel kan inte simma. Gå över bron!",
    karta: [
      "S.~..",
      "..~T.",
      "..=.P",
      "T.~..",
    ],
  },
  {
    namn: "Trappan",
    lage: "program", kort: "UDLR", riktning: 1,
    text: "Gå uppför trappan, steg för steg.",
    karta: [
      "T...P",
      "...#.",
      "..#..",
      "S#..T",
    ],
  },
  {
    namn: "Kluringen",
    lage: "program", kort: "UDLR", riktning: 1,
    text: "Den sista banan på gården. Klarar du den?",
    karta: [
      "S..T..",
      "##.#.T",
      "...~P.",
      ".T.=..",
      "...#.T",
    ],
  },
  // ---------- Värld 2: Skogen (robotpilar) ----------
  // Pixel går dit Pixel tittar. Framåt, bakåt, sväng vänster och sväng höger.
  {
    varld: 2, namn: "Nya pilar",
    lage: "direkt", kort: "F", riktning: 1,
    text: "Pixel har fått nya pilar! Framåt betyder att Pixel går dit Pixel tittar.",
    karta: [
      "T.T..",
      "S...P",
      "..T.T",
    ],
  },
  {
    varld: 2, namn: "Sväng höger",
    lage: "direkt", kort: "FH", riktning: 0,
    text: "Pixel tittar uppåt. Sväng höger först, sedan framåt.",
    karta: [
      "T..T",
      "S..P",
      ".T..",
    ],
  },
  {
    varld: 2, namn: "Sväng vänster",
    lage: "direkt", kort: "FV", riktning: 1,
    text: "Nu ska Pixel svänga åt vänster. Titta noga vart Pixel tittar!",
    karta: [
      "T.P.T",
      "T....",
      "S...T",
    ],
  },
  {
    varld: 2, namn: "Stigen",
    lage: "direkt", kort: "FVH", riktning: 1,
    text: "Följ stigen genom skogen. Ibland vänster, ibland höger.",
    karta: [
      "TTT.P",
      "T...T",
      "..TTT",
      "S.T.T",
    ],
  },
  {
    varld: 2, namn: "Tänk först",
    lage: "program", kort: "FVH", riktning: 1,
    text: "Nu programmerar du igen. Lägg alla pilar först och tryck sedan på Kör.",
    karta: [
      "T..P",
      "S..T",
      ".T..",
    ],
  },
  {
    varld: 2, namn: "Granarna",
    lage: "program", kort: "FVH", riktning: 0,
    text: "Gå mellan granarna. Kom ihåg att svänga!",
    karta: [
      "..T.P",
      ".T..T",
      "...T.",
      "ST...",
    ],
  },
  {
    varld: 2, namn: "Bäcken",
    lage: "program", kort: "FVH", riktning: 1,
    text: "Pixel kan inte simma. Hitta bron över bäcken!",
    karta: [
      "S.~.T",
      "T.~..",
      "..=.P",
      ".T~..",
    ],
  },
  {
    varld: 2, namn: "Baklänges",
    lage: "program", kort: "FBVH", riktning: 0,
    text: "Ny pil! Bakåt betyder att Pixel backar utan att vända sig.",
    karta: [
      ".T..",
      ".S.T",
      "T...",
      ".P.T",
    ],
  },
  {
    varld: 2, namn: "Myren",
    lage: "program", kort: "FBVH", riktning: 2,
    text: "Myren är blöt. Hitta en torr väg runt vattnet.",
    karta: [
      "S....",
      ".~~~.",
      ".~P~.",
      ".~=~.",
      "....T",
    ],
  },
  {
    varld: 2, namn: "Skogskluringen",
    lage: "program", kort: "FBVH", riktning: 1,
    text: "Den sista banan i skogen. Klarar du den?",
    karta: [
      "S..T..",
      ".#....",
      ".T.#.P",
      "...~..",
      "T..=.T",
    ],
  },
  // ---------- Värld 3: Älven (felsökning och förutsägelse) ----------
  // lage "gissa": Pixel har ett färdigt program. Eleven trycker på rutan där Pixel hamnar.
  //               Kartan har ingen palt. Palten dyker upp där Pixel hamnar när eleven gissar rätt.
  // lage "laga":  Pixel har ett program med fel. Eleven kör det, ser felet och lagar programmet.
  {
    varld: 3, namn: "Var hamnar Pixel?",
    lage: "gissa", kort: "F", riktning: 1, program: "FFF",
    text: "Här är Pixels program. Var hamnar Pixel? Tryck på rutan!",
    karta: [
      "T.....",
      "S.....",
      "..~~.T",
    ],
  },
  {
    varld: 3, namn: "Svängen",
    lage: "gissa", kort: "FH", riktning: 1, program: "FFHFF",
    text: "Följ pilarna en i taget. Var hamnar Pixel?",
    karta: [
      "S...T",
      "T....",
      ".~...",
      "~~.T~",
    ],
  },
  {
    varld: 3, namn: "Laga roboten",
    lage: "laga", kort: "FVH", riktning: 1, program: "FFHFF",
    text: "Något är fel i Pixels program. Tryck på Kör och se vad som händer. Laga sedan programmet!",
    karta: [
      "T.P.T",
      "~...~",
      "S...~",
      "~~~~~",
    ],
  },
  {
    varld: 3, namn: "Två svängar",
    lage: "gissa", kort: "FVH", riktning: 0, program: "FFVFFHF",
    text: "Pixel tittar uppåt. Var hamnar Pixel nu?",
    karta: [
      ".....",
      ".....",
      "T.~..",
      "...S.",
    ],
  },
  {
    varld: 3, namn: "Ett steg saknas",
    lage: "laga", kort: "FVH", riktning: 1, program: "FVFF",
    text: "Pixel svänger för tidigt och hamnar i älven. Laga programmet!",
    karta: [
      "~~P~~",
      "~~=~~",
      "S....",
      "T..~.",
    ],
  },
  {
    varld: 3, namn: "Över bron",
    lage: "gissa", kort: "FVH", riktning: 2, program: "FFVFFF",
    text: "Pixel tittar neråt. Var hamnar Pixel?",
    karta: [
      "S.~..",
      "..~T.",
      "..=..",
      "T.~..",
    ],
  },
  {
    varld: 3, namn: "För långt",
    lage: "laga", kort: "FVH", riktning: 1, program: "FFFHFF",
    text: "Pixel går ett steg för långt. Hitta felet och laga det!",
    karta: [
      "S..~.",
      "T..~.",
      "..P~.",
      "T.~~.",
    ],
  },
  {
    varld: 3, namn: "Backa",
    lage: "gissa", kort: "FBV", riktning: 1, program: "FFBVF",
    text: "Kom ihåg att Pixel backar utan att vända sig. Var hamnar Pixel?",
    karta: [
      "~...~",
      ".S..T",
      "~~..~",
    ],
  },
  {
    varld: 3, namn: "Två fel",
    lage: "laga", kort: "FVH", riktning: 0, program: "FVFFF",
    text: "Nu finns det två fel i programmet. Kan du laga båda?",
    karta: [
      "~~~~~",
      "...P~",
      ".T~.~",
      "ST~..",
    ],
  },
  {
    varld: 3, namn: "Älvkluringen",
    lage: "laga", kort: "FVH", riktning: 1, program: "FFHFHFFFHF",
    text: "Den sista banan vid älven. Laga Pixels långa program!",
    karta: [
      "S..~..",
      ".T.~.T",
      "...=..",
      "T#.~.P",
    ],
  },
];

// Världarna som visas på startsidan.
window.VARLDAR = [
  { nr: 1, namn: "Gården", text: "Pixel är hungrig. Någonstans på gården ligger en palt!" },
  { nr: 2, namn: "Skogen", text: "Nu har Pixel robotpilar. Pixel går dit Pixel tittar." },
  { nr: 3, namn: "Älven", text: "Vid Piteälven går det lätt fel. Gissa var Pixel hamnar och laga trasiga program." },
];

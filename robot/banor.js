// Banor för Robotvägen, värld 1: Gården.
// Tecken i kartan:  .  gräs   S  Pixel (start)   P  palten (mål)
//                   T  träd   #  sten   ~  vatten   =  bro
// riktning: 0 = upp, 1 = höger, 2 = ner, 3 = vänster
// lage: "direkt" = Pixel går direkt när man trycker på en pil
//       "program" = lägg alla kort först, tryck sedan på Kör
// kort: F = framåt, B = bakåt, V = sväng vänster, H = sväng höger
window.BANOR = [
  {
    namn: "Första steget",
    lage: "direkt", kort: "F", riktning: 1,
    text: "Hjälp Pixel till palten! Tryck på den gröna pilen.",
    karta: [
      ".T..T",
      "S...P",
      "..T..",
    ],
  },
  {
    namn: "Uppför backen",
    lage: "direkt", kort: "F", riktning: 0,
    text: "Pixel tittar uppåt. Gå fram till palten.",
    karta: [
      "T.P..",
      "....T",
      "T....",
      "..S..",
    ],
  },
  {
    namn: "Backa!",
    lage: "direkt", kort: "FB", riktning: 1,
    text: "Palten ligger bakom Pixel. Prova den blå pilen – då backar Pixel.",
    karta: [
      "..T..",
      "P..S.",
      ".T..T",
    ],
  },
  {
    namn: "Första svängen",
    lage: "direkt", kort: "FVH", riktning: 0,
    text: "De gula pilarna vänder Pixel. Titta på ögonen – dit går Pixel.",
    karta: [
      "...P",
      ".T..",
      "S..T",
    ],
  },
  {
    namn: "Runt stenen",
    lage: "direkt", kort: "FBVH", riktning: 1,
    text: "En stor sten står i vägen. Gå runt den!",
    karta: [
      "S.#..",
      "..#.P",
      ".....",
    ],
  },
  {
    namn: "Hela vägen på en gång",
    lage: "program", kort: "F", riktning: 1,
    text: "Nu lägger du alla kort först. Tryck sedan på Kör!",
    karta: [
      "..T...",
      "S...P.",
      "T...T.",
    ],
  },
  {
    namn: "Hörnet",
    lage: "program", kort: "FVH", riktning: 1,
    text: "Lägg korten i rätt ordning. Tryck sedan på Kör.",
    karta: [
      "S..T",
      "T...",
      "..P.",
    ],
  },
  {
    namn: "Ladugården",
    lage: "program", kort: "FVH", riktning: 0,
    text: "Gå runt ladugårdens stenar till palten.",
    karta: [
      ".....",
      ".##.P",
      ".#...",
      "S#.T.",
    ],
  },
  {
    namn: "Baklänges",
    lage: "program", kort: "FBVH", riktning: 0,
    text: "Hitta en kort väg runt stenarna. Du får backa om du vill.",
    karta: [
      "T...T",
      "..S..",
      "#.#.#",
      "..P..",
    ],
  },
  {
    namn: "Bron",
    lage: "program", kort: "FVH", riktning: 2,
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
    lage: "program", kort: "FVH", riktning: 1,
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
    lage: "program", kort: "FBVH", riktning: 1,
    text: "Den sista banan på gården. Klarar du den?",
    karta: [
      "S..T..",
      "##.#.T",
      "...~P.",
      ".T.=..",
      "...#.T",
    ],
  },
];

// Banor för Kodstigen – Pixels paltjakt, värld 1: Gården.
// Tecken i kartan:  .  gräs   S  Pixel (start)   P  palten (mål)
//                   T  träd   #  sten   ~  vatten   =  bro
// riktning: vart Pixel tittar från början. 0 = upp, 1 = höger, 2 = ner, 3 = vänster
// lage: "direkt" = Pixel går direkt när man trycker på en pil
//       "program" = lägg alla kort först, tryck sedan på Kör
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
];

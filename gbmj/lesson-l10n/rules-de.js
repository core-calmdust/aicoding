/* 国標麻将のルールコースの訳（Deutsch、de）— 手で訳したもの。形は lesson-data.js の各レッスンと同じ（文の葉だけ）。lesson-data.js の l10n('de') が重ねる。
   検査：node gbmj/tools/lesson-l10n-check.js de（数字・牌・番の名前が英語とそろっているか）。番の名前はゲームの言語ごとの名前（i18n.js / i18n/de.js）。 */
(window.GBLessonL10N = window.GBLessonL10N || {})['de'] = Object.assign((window.GBLessonL10N || {})['de'] || {}, {
  "g1": {
    "title": "Was anders ist als bei Riichi",
    "point": "Fan statt Yaku, 8-Punkte-Minimum, kein Riichi, Dora oder Furiten",
    "stages": [
      {
        "steps": [
          {
            "say": "Hier ist Chunstein! Steine, Ziehen und Abwerfen, vier Sätze und ein Paar – alles wie bei Riichi. Der große Unterschied: Statt Yaku gibt es 81 „Fan“. Zähl ihre Punkte zusammen – du brauchst 8 oder mehr zum Sieg."
          },
          {
            "say": "Was brauchst du hier zum Sieg?",
            "opts": ["Mindestens ein Yaku", "Fan im Wert von 8 Punkten oder mehr", "Eine Riichi-Ansage"],
            "good": "Richtig! 8 Punkte aus Fan. Es gibt kein Riichi und kein Dora: Jeder Punkt kommt aus Fan.",
            "bad": "Nicht ganz: Du brauchst Fan im Wert von 8 Punkten oder mehr.",
            "why": { "0": "Hier gibt es keine Yaku. Du zählst stattdessen Fan zusammen und brauchst 8 oder mehr.", "2": "Hier gibt es kein Riichi. Mit 8 Punkten aus Fan kannst du gewinnen, ob mit gerufenen Sätzen oder nicht." }
          },
          {
            "say": "Furiten gibt es auch nicht: Selbst auf einen Stein, den du abgeworfen hast, darfst du beim Abwurf eines anderen gewinnen. Probieren wir’s gleich aus."
          },
          {
            "say": "Wirf aus ［3456p 6p］ eine ［6p］ ab, dann bist du bereit auf 3 und 6 Kreise. Wirf eine ［6p］ ab.",
            "good": "Jetzt wartest du auf 3 oder 6 Kreise. Bei Riichi wäre das Furiten: kein Sieg auf die 6, die du gerade geworfen hast.",
            "bad": "Wirf hier eine ［6p］ ab – wir testen, ob du auf einen geworfenen Stein gewinnen darfst."
          },
          {
            "say": "Während du wartest, noch mehr Unterschiede. Kein Dora jeglicher Art – stattdessen gibt es 8 Blumen, jede ein Bonus von 1 Punkt."
          },
          {
            "say": "All Chows und All Simples zählen auch nach einem Ruf, und Flushes behalten offen ihren Wert. Punkte sind einfach addierte Fan: kein Fu, kein Verdoppeln."
          },
          {
            "say": "Der Geber gewinnt mit einer 12-Punkte-Hand. Verglichen mit einem Nicht-Geber, der dieselbe Hand gewinnt?",
            "opts": ["Der Geber bekommt 1,5×", "Dasselbe", "Der Geber bekommt 2×"],
            "good": "Richtig! Geber oder nicht, dieselben Punkte – und der Geber bleibt nie: Er wechselt jede Hand. Eine Partie hat 16 Hände (hier auch 4 oder 8).",
            "bad": "Nicht ganz: Geber und Nicht-Geber bekommen dasselbe.",
            "why": { "0": "Bei Riichi sind es 1,5×, hier bekommen alle dasselbe.", "2": "Kein Verdoppeln: Alle bekommen dasselbe." }
          },
          {
            "say": "Der rechte Spieler wirft eine ［6p］ ab – den Stein, den du gerade geworfen hast. Kein Furiten hier, also darfst du gewinnen!",
            "good": "Sieg! Hier kannst du deine Wartestellungen frei wechseln.",
            "bad": "Gewinne hier – du darfst sogar auf einen Stein gewinnen, den du selbst abgeworfen hast."
          },
          {
            "say": "Pure Straight 16 (123-456-789 in einer Farbe), Concealed Hand 2, All Chows 2, One Voided Suit 1: 21. Eine 6 Kreise, die Riichi verbieten würde, ist hier ein guter Sieg."
          }
        ]
      }
    ]
  },
  "g2": {
    "title": "144 Steine und die Blumen",
    "point": "8 Blumen, je 1 Punkt – nicht Teil der 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Zeichen, Kreise und Bambus 1–9 plus Winde und Drachen: 136 Steine, wie bei Riichi. Dazu die 8 Blumen, und du hast 144."
          },
          {
            "say": "Die Blumen sind die vier Jahreszeiten und vier Pflanzen. Ziehst du eine, legst du sie offen neben dich und nimmst Ersatz vom hinteren Ende der Mauer. Die zwei neben deinem Namensschild gehören dir."
          },
          {
            "say": "Blumen in der Starthand werden auch beiseitegelegt und ersetzt, der Geber zuerst. Anders als in Taiwan oder Hongkong gibt es keine „Blume des eigenen Platzes“: Jede Blume zählt 1."
          },
          {
            "say": "Wie viele Punkte ist eine Blume wert?",
            "opts": ["0", "1", "2"],
            "good": "Ja, je 1 Punkt, der nach dem Sieg zu den Fan kommt.",
            "bad": "Nicht ganz – jede Blume ist 1 Punkt.",
            "why": { "0": "Nicht null: Nach dem Sieg bringt jede Blume 1.", "2": "Zu viel: Jede Blume ist nur 1 wert." }
          },
          {
            "say": "Du hast 4 Blumen, und deine Hand hat 6 Punkte aus Fan. Kannst du gewinnen?",
            "opts": ["Ja (6 + 4 = 10)", "Nein (die 8 zählen nur Fan)", "Ja, wenn nur 2 der Blumen zählen"],
            "good": "Richtig! Das 8-Punkte-Minimum zählt nur Fan. Blumen sind ein Bonus, sobald du gewinnen kannst.",
            "bad": "Das ist die Falle: Die 8 zählen nur Fan, keine Blumen. 6 reichen nicht.",
            "why": { "0": "Das ist die Falle: Die 8 zählen nur Fan, keine Blumen. 6 reichen nicht.", "2": "Eine oder zwei ist egal: Keine Blume zählt für die 8." }
          },
          {
            "say": "West und Nord stehen allein. Wirf einen ab – und achte auf den nächsten gezogenen Stein.",
            "good": "Gut – erst der einzelne Ehrenstein, deine Sätze bleiben ganz.",
            "bad": "Der gehört zu einem Satz. Nimm ［W］ oder ［N］."
          },
          {
            "say": "Du ziehst. Sieh dir den neuen Stein rechts an und wirf dann den anderen Ehrenstein ab.",
            "good": "Gut gemacht. Die Ehrensteine sind weg – nur die drei Farben bleiben.",
            "bad": "Der gehört zu einem Satz. Wirf den übrigen Ehrenstein ab."
          },
          {
            "say": "Du hattest eine Blume gezogen – und ihr Ersatz vom hinteren Ende der Mauer war wieder eine Blume! Ein weiterer Ersatz brachte eine 5 Bambus. Ersetzt wird so lange, bis keine Blume mehr kommt. Jetzt vier Blumen: 4 Punkte."
          }
        ]
      }
    ]
  },
  "g3": {
    "title": "Siegformen",
    "point": "Vier Sätze und ein Paar, dazu Seven Pairs und die Sonderhände",
    "stages": [
      {
        "steps": [
          {
            "say": "Der normale Sieg ist wie bei Riichi: vier Sätze (Chows oder Pungs) und ein Paar, 14 Steine."
          },
          {
            "say": "Die erste Sonderform ist Seven Pairs (24 Punkte). Anders als bei Riichi dürfen vier gleiche Steine als zwei Paare zählen – dann kommt auch Tile Hog (2) dazu."
          },
          {
            "say": "Thirteen Orphans: alle 13 Terminals und Ehrensteine plus einer davon doppelt, 88. Lesser Honors and Knitted Tiles: 14 lose Steine wie ［147m 25p 369s ESWNPF］, 147/258/369 auf die Farben verteilt plus Ehrensteine, 12."
          },
          {
            "say": "Knitted Straight sind die neun Steine ［147m 258p 369s］ plus ein Satz und ein Paar, 12. So etwas hat Riichi nicht – schau sie dir in der Fan-Liste an."
          },
          {
            "say": "Dürfen bei Seven Pairs vier gleiche Steine als zwei Paare zählen?",
            "opts": ["Nein, wie bei Riichi", "Ja, und Tile Hog (2) kommt dazu", "Ja, aber Seven Pairs zählt dann nicht mehr"],
            "good": "Richtig. ［1122m 3344p 5555s 77s］ ist auch Seven Pairs: Mit Tile Hog sind es 27.",
            "bad": "Nein: Hier sind vier Gleiche in Ordnung und bringen Tile Hog (2).",
            "why": { "0": "Riichi verbietet es, aber hier können vier Gleiche zwei Paare sein.", "2": "Seven Pairs behält seine 24, und Tile Hog (2) kommt obendrauf." }
          },
          {
            "say": "Diese Hand hat noch kein Paar. Wirf den Ost ab und warte auf eine 9 Bambus.",
            "good": "Jetzt wartest du nur auf die 9 Bambus.",
            "bad": "Die anderen sind schon Sätze. Wirf den Ost ab."
          },
          {
            "say": "Die 9 Bambus! Jetzt hast du ein Paar. Reichen die Fan? Drück „Selbst gezogen“.",
            "good": "Ein Sieg! Mal sehen, welche Fan er bringt.",
            "bad": "Die Form ist komplett – drück „Selbst gezogen“."
          },
          {
            "say": "Mixed Shifted Chows 6 (234, 345, 456 über die Farben), Fully Concealed Hand 4, All Chows 2, Single Wait 1: 13. Ist die Form komplett, zähl immer die Punkte."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Wenn ［1111m］ als zwei zählt, hast du sechs Paare: einen Stein vor Seven Pairs. Was wirfst du?",
            "good": "Richtig! Jetzt wartest du allein auf den anderen losen Stein. ［1111m］ zählt als zwei Paare.",
            "bad": "Ein Paar aufzulösen entfernt dich von Seven Pairs. Wirf die lose ［7s］ oder den ［E］.",
            "why": { "1m": "［1111m］ zählt hier als zwei Paare – behalte sie. Wirf einen losen Stein." }
          },
          {
            "say": "Da ist dein Stein! Gewinne mit Seven Pairs.",
            "good": "Seven Pairs!",
            "bad": "Seven Pairs zählt 24 – drück „Sieg“."
          },
          {
            "say": "Seven Pairs 24, Tile Hog 2 (vier 1 Zeichen als zwei Paare): 26 auf den Ost, 27 auf die 7 Bambus mit No Honors 1. Seven Pairs enthält Concealed Hand und Single Wait."
          }
        ]
      }
    ]
  },
  "g4": {
    "title": "Mit 8 Punkten gewinnen",
    "point": "Bei einer Wartestellung unter 8 passen",
    "stages": [
      {
        "steps": [
          {
            "say": "Deine Hand ［123m 456m 78m 234s 99p］ gewinnt auf 3, 6 oder 9 Zeichen – aber die Punkte sind ganz verschieden!"
          },
          {
            "say": "Mit der 9 machst du 123-456-789 in einer Farbe: Pure Straight, 16. Mit der 3 oder 6 keine Straße – nur Concealed Hand 2, All Chows 2 und Short Straight 1 (sechs in Folge): 5."
          },
          {
            "say": "Die Knöpfe „Sieg“ und „Selbst gezogen“ zeigen, was der Sieg wert ist. Unter 8 Punkten wird der Knopf orange und fragt nach."
          },
          {
            "say": "Der linke Spieler wirft eine 6 Zeichen ab. Sieh dir die Punkte auf dem Knopf an – unter 8 gewinnst du nicht: drück „Passen“.",
            "good": "Gut gemacht! Ein Sieg unter 8 ist ein falscher Sieg: Du zahlst jedem anderen 10 und kannst diese Hand nicht mehr gewinnen.",
            "bad": "Das wären 5 Punkte – zu wenig. Pass und warte auf die 9."
          },
          {
            "say": "Du hast einen Nord gezogen. Selbst gezogen wäre eine 3 oder 6 nur 7 (Fully Concealed Hand 4, All Chows 2, Short Straight 1). Wirf den Nord ab und warte auf die 9.",
            "good": "Jetzt warte auf die 9.",
            "bad": "Wirf den Nord ab – zerstör deine bereite Hand nicht!"
          },
          {
            "say": "Der rechte Spieler wirft die 9 Zeichen ab! Der Knopf zeigt 20. Gewinne!",
            "good": "Ein Sieg!",
            "bad": "Dieser ist 20 wert – drück „Sieg“."
          },
          {
            "say": "Pure Straight 16 + Concealed Hand 2 + All Chows 2 = 20. Dieselbe bereite Hand kann ganz verschiedene Punkte bringen – prüf immer jede Wartestellung."
          }
        ]
      }
    ]
  },
  "g5": {
    "title": "Fan zählen",
    "point": "Fan addieren, enthaltene weglassen",
    "stages": [
      {
        "steps": [
          {
            "say": "Zähl jeden passenden Fan zusammen. ［123m 123p 123s］ ist Mixed Triple Chow, 8 Punkte; mit All Chows 2 und Concealed Hand 2 sind das 8 + 2 + 2 = 12."
          },
          {
            "say": "Aber ein Fan, den ein größerer immer mit sich bringt, wird nicht nochmal gezählt. Full Flush (24) zählt zum Beispiel nie auch No Honors (1)."
          },
          {
            "say": "Weitere Fälle: Seven Pairs (24) enthält Concealed Hand und Single Wait; Three Concealed Pungs (16) enthält Two Concealed Pungs. Die Fan-Liste zeigt, was jeder Fan enthält."
          },
          {
            "say": "Du gewinnst selbst gezogen ohne Ruf. Zählst du außer Fully Concealed Hand (4) auch Concealed Hand (2) und Self-Drawn (1)?",
            "opts": ["Beide: 7", "Nur Concealed Hand: 6", "Keinen: 4"],
            "good": "Richtig. Fully Concealed Hand heißt „ohne Ruf und selbst gezogen“, also stecken beide schon drin.",
            "bad": "Nicht ganz: In Fully Concealed Hand enthaltene Fan werden nicht addiert.",
            "why": { "0": "Zu viel: Beide sind in Fully Concealed Hand enthalten, also nur 4.", "1": "Concealed Hand ist auch enthalten. Selbst gezogen tritt Fully Concealed Hand an seine Stelle." }
          },
          {
            "say": "Pungs von Weiß und Rot ergeben Two Dragon Pungs (6). Wie oft addierst du Dragon Pung (2)?",
            "opts": ["Gar nicht", "Einmal", "Zweimal"],
            "good": "Richtig! Two Dragon Pungs besteht aus zwei Dragon Pungs, also werden sie nicht addiert.",
            "bad": "Dragon Pung steckt in Two Dragon Pungs – nicht addieren.",
            "why": { "1": "Schon einmal ist zu viel: Er steckt schon in den 6.", "2": "Das wären 10 – zu viel. Nur die 6." }
          },
          {
            "say": "Wirf den Ost ab und warte auf die 3 Bambus.",
            "good": "Eine 3 Bambus macht den Triple Chow!",
            "bad": "Wirf den Ost ab – der Rest bildet den Triple Chow."
          },
          {
            "say": "Da ist die 3 Bambus! Selbst gezogen.",
            "good": "Ein Sieg! Sehen wir uns die Aufschlüsselung an.",
            "bad": "Er ist 16 wert – drück „Selbst gezogen“."
          },
          {
            "say": "Mixed Triple Chow 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1 (［123p 456p］) und Edge Wait 1 (［12s］ wartet auf die 3): 16. Concealed Hand und Self-Drawn sind enthalten, also nicht addiert."
          }
        ]
      }
    ]
  },
  "g10": {
    "title": "Kleine Fan mit 1 und 2 Punkten",
    "point": "Kleine Fan ergeben zusammen 8",
    "stages": [
      {
        "steps": [
          {
            "say": "2-Punkte-Fan: All Simples (keine Terminals oder Ehrensteine), All Chows (vier Chows, Zahlenpaar), Concealed Hand (ohne Ruf, auf Abwurf gewonnen), Dragon Pung, Tile Hog (vier Gleiche ohne Kong), Two Concealed Pungs und mehr."
          },
          {
            "say": "Anders als bei Riichi zählen All Simples und All Chows auch nach einem Ruf, und All Chows erlaubt jede Wartestellung – auch geschlossen oder einzeln. Nur ein Ehrenpaar verdirbt es."
          },
          {
            "say": "1-Punkt-Fan, zuerst die vier Chow-Muster: Pure Double Chow (derselbe Chow zweimal), Mixed Double Chow (derselbe Chow in zwei Farben), Short Straight (sechs in Folge), Two Terminal Chows (123 + 789 in einer Farbe)."
          },
          {
            "say": "［123m 123p］: derselbe Chow in zwei Farben. Welcher Fan ist das?",
            "opts": ["Pure Double Chow", "Mixed Double Chow", "Short Straight"],
            "good": "Richtig! Verschiedene Farben ergeben Mixed Double Chow (1). Mit allen drei Farben wird daraus Mixed Triple Chow (8).",
            "bad": "Nicht ganz: derselbe Chow in verschiedenen Farben ist Mixed Double Chow.",
            "why": { "0": "Pure Double Chow ist zweimal dieselbe Farbe (［123m 123m］). Verschiedene Farben ergeben Mixed Double Chow.", "2": "Short Straight sind sechs in Folge in einer Farbe (［123m 456m］). Gleiche Zahlen ergeben Mixed Double Chow." }
          },
          {
            "say": "Als Nächstes die drei Wartemuster: Edge Wait (［12s］ auf die 3), Closed Wait (［13s］ auf die 2), Single Wait (aufs Paar). Terminal-/Ehren-Pung, One Voided Suit, No Honors, Self-Drawn und Melded Kong zählen ebenfalls 1."
          },
          {
            "say": "Du gewinnst mit ［89p］ auf eine 7 Kreise. Welchen 1-Punkt-Fan bekommst du?",
            "opts": ["Closed Wait", "Single Wait", "Edge Wait"],
            "good": "Ja – 89 wartet auf 7 ist auch die Randform: Edge Wait, wie 12 auf 3.",
            "bad": "Nicht ganz: Mit den zwei Randsteinen warten ist Edge Wait.",
            "why": { "0": "Closed Wait ist die mittlere Wartestellung, wie ［79p］ auf die 8. ［89p］ auf die 7 ist die Randform: Edge Wait.", "1": "Single Wait heißt, auf einen Stein fürs Paar zu warten. ［89p］ auf die 7 ist Edge Wait." }
          },
          {
            "say": "Diese Hand steckt voller kleiner Fan. Wirf den einzelnen Nord ab und warte auf 4 oder 7 Bambus.",
            "good": "Bereit mit beidseitiger Wartestellung. 4 oder 7 Bambus bringen beide 8: Concealed Hand, All Chows, All Simples und die zwei Double Chows.",
            "bad": "Der Stein gehört zu einem Satz. Wirf den einzelnen Nord ab."
          },
          {
            "say": "Der rechte Spieler wirft eine ［7s］ ab. Der Knopf zeigt 8. Gewinne!",
            "good": "Ein Sieg!",
            "bad": "Genau 8 – drück „Sieg“."
          },
          {
            "say": "Concealed Hand 2, All Chows 2, All Simples 2, Pure Double Chow 1 (［234m 234m］) und Mixed Double Chow 1 (［234m 234p］): genau 8 nur aus kleinen Fan."
          }
        ]
      }
    ]
  },
  "g11": {
    "title": "Chicken Hand und die 1-Punkt-Falle",
    "point": "Keine Fan zählen 8; ein einzelner 1-Punkt-Fan reicht nicht",
    "stages": [
      {
        "steps": [
          {
            "say": "Eine Hand ganz ohne Fan ist Chicken Hand, 8 wert. Wie schlicht sie auch ist, null Fan heißt: Du gewinnst mit 8 – der einfachste Weg übers Minimum."
          },
          {
            "say": "Die Falle: Kommt genau ein 1-Punkt-Fan dazu, ist es keine Chicken Hand mehr – nur 1 Punkt, und du kannst nicht gewinnen."
          },
          {
            "say": "Eine offene Hand zählt nur One Voided Suit (1). Kannst du gewinnen?",
            "opts": ["Ja (Chicken Hand, 8)", "Nein (nur 1 Punkt)", "Ja, selbst gezogen"],
            "good": "Richtig. Mit irgendeinem Fan gibt es keine Chicken Hand, und 1 Punkt reicht nicht.",
            "bad": "Nicht ganz: Ein 1-Punkt-Fan hebt Chicken Hand auf.",
            "why": { "0": "Chicken Hand braucht null Fan. Mit One Voided Suit ist es nur 1.", "2": "Selbst gezogen bringt Self-Drawn 1 dazu: 2 Punkte. Immer noch weit unter 8." }
          },
          {
            "say": "Du hast ［888p］ gepungt und wartest auf 5 oder 8 Bambus. Was bringt jede der beiden?"
          },
          {
            "say": "Der linke Spieler wirft eine ［5s］ ab. Prüf die Punkte auf dem Knopf und entscheide.",
            "good": "Gute Entscheidung! Mit der 5 hast du ［567s 567s］, Pure Double Chow 1 – nur 1 Punkt, und keine Chicken Hand.",
            "bad": "Die 5 bringt nur Pure Double Chow (1). Hier passen."
          },
          {
            "say": "Die gezogene ［1p］ brauchst du nicht. Wirf sie ab und warte auf die 8 Bambus.",
            "good": "Jetzt warte auf die 8.",
            "bad": "Zerstör deine bereite Hand nicht – wirf die gezogene ［1p］ ab."
          },
          {
            "say": "Der rechte Spieler wirft eine ［8s］ ab! Mit der 8 gibt es gar keinen Fan – Chicken Hand, 8. Gewinne!",
            "good": "Ein Sieg!",
            "bad": "Der Knopf zeigt 8 – drück „Sieg“."
          },
          {
            "say": "Gar kein Fan: Chicken Hand, 8. Auf dieselbe Wartestellung konnte die 5 Bambus mit ihrem 1-Punkt-Fan nicht gewinnen. Eine typisch chinesische Wendung."
          }
        ]
      }
    ]
  },
  "g6": {
    "title": "Fan, die du oft brauchst",
    "point": "8 machen mit Half Flush, Mixed Triple Chow, All Pungs",
    "stages": [
      {
        "steps": [
          {
            "say": "Die wichtigsten Fan bis 8. 8 Punkte: Mixed Triple Chow (derselbe Chow in 3 Farben), Mixed Straight (123/456/789 über die Farben), Chicken Hand und mehr. 6 Punkte: Half Flush, All Pungs, Mixed Shifted Chows, All Types, Two Dragon Pungs, Melded Hand."
          },
          {
            "say": "Ein 6-Punkte-Fan plus ein 2er (Concealed Hand, Dragon Pung, All Simples…) ergibt 8. In diesem Kapitel gewinnst du wirklich mit Half Flush, Mixed Triple Chow und All Pungs."
          },
          {
            "say": "Welcher ist ein 6-Punkte-Fan?",
            "opts": ["Mixed Triple Chow", "Half Flush", "Full Flush"],
            "good": "Richtig! Half Flush ist 6 – noch ein 2er ergibt 8.",
            "bad": "Nicht ganz: Der 6er ist Half Flush.",
            "why": { "0": "Mixed Triple Chow ist 8 – reicht allein.", "2": "Full Flush ist 24 – nur eine Farbe, also viel größer." }
          },
          {
            "say": "Vor allem Zeichen und Ehrensteine. Für Half Flush – was fliegt zuerst?",
            "good": "Richtig! Die Kreise passen nicht in Half Flush. Der einzelne Weiße kann noch ein Dragon Pung werden.",
            "bad": "Half Flush ist Zeichen plus Ehrensteine. Wirf zuerst die Kreise.",
            "why": { "P": "［P］ ist ein Ehrenstein, passt also zum Half Flush – einer mehr ergibt Dragon Pung. Wirf einen Kreis.", "E": "［EE］ ist ein wertvolles Paar. Wirf die Kreise, die du nicht brauchst." }
          },
          {
            "say": "Ein Weißer: jetzt ［PP］! Wirf den anderen Kreis, dann wartest du auf Ost oder Weiß.",
            "good": "Bereit! So oder so sind Half Flush 6 + Concealed Hand 2 schon 8 oder mehr.",
            "bad": "Zeichen und Ehrensteine sind das Half Flush. Wirf den letzten Kreis."
          },
          {
            "say": "Der rechte Spieler wirft einen ［P］ ab! Gewinne.",
            "good": "Ein Sieg!",
            "bad": "Half Flush ergibt 8 oder mehr – drück „Sieg“."
          },
          {
            "say": "Half Flush 6, Dragon Pung 2, Concealed Hand 2, Two Terminal Chows 1 (［123m 789m］): 11. „6 + ein 2er“ – der häufigste Weg über 8."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Du hast ［567］ in Zeichen und Kreisen. Um einen 8-Punkte-Fan zu behalten, was wirfst du?",
            "good": "Richtig! Behalte ［57s］ und warte auf 6 Bambus: 567 in allen drei Farben ist Mixed Triple Chow, 8.",
            "bad": "Behalte ［57s］ für den Triple Chow. Wirf die ［8s］.",
            "why": { "5s": "Wirfst du die ［5s］, wartest du auf 6 oder 9 Bambus, 8 Steine – aber der Triple Chow ist weg: 5 Punkte, kein Sieg.", "2s": "Wirfst du die ［2s］, wartest du auch auf 6 oder 9 Bambus für nur 5–6 Punkte. 8 Punkte schlagen eine breite Wartestellung.", "7s": "Die ［7s］ abzuwerfen zerstört den Triple Chow. Wirf die ［8s］ und behalte ［57s］." }
          },
          {
            "say": "Der rechte Spieler wirft eine ［6s］ ab! Gewinne.",
            "good": "Ein Sieg!",
            "bad": "Mixed Triple Chow – drück „Sieg“."
          },
          {
            "say": "Mixed Triple Chow 8, Concealed Hand 2, All Chows 2, Short Straight 1 (［234s 567s］), Closed Wait 1: 14. Weniger Steine, aber eine Wartestellung, die 8 bringt."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Der linke Spieler wirft einen ［C］ ab. Deine Hand ist nur Pungs und Paare – was tust du?",
            "good": "Pung! All Pungs behält offen seine 6, und der Rot-Pung bringt Dragon Pung 2 – 8 in Sicht.",
            "bad": "Hier Pung: All Pungs 6 + Dragon Pung 2 ergibt auch offen 8."
          },
          {
            "say": "Nach einem Ruf wirfst du einen ab. Welcher Stein ist nutzlos?",
            "good": "Bereit auf 8 Kreise oder 9 Bambus.",
            "bad": "Pungs und Paare bauen All Pungs. Wirf den einzelnen ［N］."
          },
          {
            "say": "Der rechte Spieler wirft eine ［8p］ ab! Gewinne.",
            "good": "Ein Sieg!",
            "bad": "All Pungs – drück „Sieg“."
          },
          {
            "say": "All Pungs 6, Dragon Pung 2, Two Concealed Pungs 2 (［555m 222s］): 10. Pung-Hände behalten offen ihre Punkte, also macht Pung sie schneller."
          }
        ]
      }
    ]
  },
  "g12": {
    "title": "Rundenwind und Platzwind",
    "point": "Ein Wind-Pung zählt 2, wenn er Runden- oder Platzwind ist",
    "stages": [
      {
        "steps": [
          {
            "say": "Wind-Pungs hängen von zwei Winden ab. Der „Süd“ oben links ist der Rundenwind; der „West“ auf deinem Namensschild ist dein Platzwind."
          },
          {
            "say": "Ein Pung des Rundenwinds zählt 2, deines Platzwinds 2 – beides, wenn sie gleich sind. Jeder andere Wind-Pung zählt nur 1 (Terminal-/Ehren-Pung). Drachen-Pungs zählen immer 2."
          },
          {
            "say": "Der Rundenwind wechselt alle vier Hände Ost → Süd → West → Nord. Der Geber ist Ost, rechts von ihm Süd, gegenüber West, links Nord – und da der Geber jede Hand wechselt, wechselt auch dein Platzwind."
          },
          {
            "say": "Süd-Runde, du bist West. Was zählt ein ［SSS］-Pung?",
            "opts": ["Prevalent Wind, 2", "Seat Wind, 2", "Terminal-/Ehren-Pung, 1"],
            "good": "Richtig! Süd ist der Wind der Runde: Prevalent Wind.",
            "bad": "Nicht ganz: Süd ist der Rundenwind – Prevalent Wind, 2.",
            "why": { "1": "Dein Platzwind ist West. Süd ist der Rundenwind: Prevalent Wind.", "2": "Süd ist der Rundenwind, also Prevalent Wind (2), nicht der 1er." }
          },
          {
            "say": "Gleiche Hand: Was zählt ein ［EEE］-Pung?",
            "opts": ["Prevalent Wind, 2", "Terminal-/Ehren-Pung, 1", "Seat Wind, 2"],
            "good": "Ja. Ost ist weder Runden- noch dein Platzwind: nur 1.",
            "bad": "Nicht ganz: Hier ist Ost nur ein 1-Punkt-Pung.",
            "why": { "0": "Der Rundenwind ist Süd. In einer Ost-Runde wäre er es – jetzt nicht.", "2": "Dein Platzwind ist West. Ost ist der Platzwind des Gebers." }
          },
          {
            "say": "Du hast ［234m］ gechowt und wartest auf Ost oder West. Der linke Spieler wirft einen ［E］ ab. Prüf den Knopf und entscheide.",
            "good": "Genau. Ost ist nur ein 1-Punkt-Pung: mit Mixed Shifted Chows 6 ist ein Sieg auf Abwurf 7 (selbst gezogen brächte Self-Drawn 8).",
            "bad": "Ost ist hier keiner deiner Winde, also nur 1: 7 mit den versetzten Chows. Zu wenig."
          },
          {
            "say": "Die ［9m］ brauchst du nicht. Wirf sie ab und warte auf den West.",
            "good": "Jetzt warte auf den West.",
            "bad": "Zerstör deine bereite Hand nicht – wirf die ［9m］ ab."
          },
          {
            "say": "Der rechte Spieler wirft einen ［W］ ab! West ist dein Platzwind – der Knopf zeigt 8. Gewinne!",
            "good": "Ein Sieg!",
            "bad": "Seat Wind ergibt 8 – drück „Sieg“."
          },
          {
            "say": "Mixed Shifted Chows 6 (［234m 345p 456s］) + Seat Wind 2 = 8. Auf dieselbe Wartestellung brachte Ost 7 und West 8. Zähl Winde immer nach der aktuellen Runde und deinem Platz."
          }
        ]
      }
    ]
  },
  "g7": {
    "title": "Chow, Pung und Kong",
    "point": "Nur rufen, wenn 8 Punkte in Sicht bleiben",
    "stages": [
      {
        "steps": [
          {
            "say": "Rufen geht wie bei Riichi: Chow nur vom Spieler links von dir, Pung und Kong von jedem. Pung geht vor Chow."
          },
          {
            "say": "Vorsicht: Ein Ruf kostet Concealed Hand (2) und Fully Concealed Hand (4). Frag dich vor dem Ruf: Komme ich noch auf 8?"
          },
          {
            "say": "Der linke Spieler wirft eine ［2m］ ab. Du könntest pungen – aber hilft in einer Hand voller Bambus und grüner Drachen ein Zeichen-Pung, 8 zu erreichen?",
            "good": "Gute Entscheidung! Ein Zeichen-Pung zerstört das Half Flush, und keine 8 bleibt in Sicht. Diese ［22m］ wird noch abgeworfen.",
            "bad": "Zeichen zu pungen kostet das Half Flush – nur 1-Punkt-Fan blieben. Hier passen."
          },
          {
            "say": "Du hast eine 4 Bambus gezogen, die Bambus verbinden sich gut. Für 8 Punkte, was wirfst du?",
            "good": "Schön. Jetzt warte auf einen grünen Drachen.",
            "bad": "Bambus und Grün bauen das Half Flush. Wirf eine ［2m］ ab.",
            "why": { "F": "［FF］ wird zum Dragon Pung, wenn du pungst – behalte es. Wirf ein Zeichen.", "1s": "Bambus ist der Flush selbst. Solange ［2m］ bleibt, gibt es kein Half Flush.", "5s": "［5s］ passt auch zum Flush. Wirf das Zeichen, das du nicht brauchst." }
          },
          {
            "say": "Der linke Spieler wirft einen ［F］ ab. Punge ihn: nur Bambus und Ehrensteine ergeben Half Flush 6 + Dragon Pung 2 – 8 in Sicht. Pung!",
            "good": "Pung! Ein Pung grüner Drachen.",
            "bad": "Hier Pung – Half Flush 6 + Dragon Pung 2 ergibt 8."
          },
          {
            "say": "Nach einem Ruf wirfst du einen ab. Wirf das letzte Zeichen, und du bist bereit.",
            "good": "Bereit! Auf 2 oder 5 Bambus: Half Flush 6, Dragon Pung 2, Two Terminal Chows 1 – 9.",
            "bad": "Behalte die Bambus. Wirf die ［2m］ ab, und du bist bereit."
          },
          {
            "say": "Ein Kong sind vier Gleiche: ein offenes Kong aus einem Abwurf, ein verdecktes Kong aus deinen eigenen vier oder ein ergänztes Kong auf einem Pung. Nach einem Kong ziehst du vom hinteren Ende der Mauer und wirfst dann ab."
          },
          {
            "say": "Du hast ［555p］ gepungt, dann die vierte ［5p］ selbst gezogen und angelegt. Welches Kong ist das?",
            "opts": ["Verdecktes Kong", "Ergänztes Kong", "Offenes Kong aus einem Abwurf"],
            "good": "Richtig! An einen Pung anlegen ist ein ergänztes Kong. Es zählt wie ein offenes Kong (1), und andere dürfen es rauben – nächstes Kapitel.",
            "bad": "Nicht ganz: An einen Pung anlegen ist ein ergänztes Kong.",
            "why": { "0": "Ein verdecktes Kong sind vier selbst gezogene Steine. An einen Pung anlegen ist ein ergänztes Kong.", "2": "Ein offenes Kong nimmt einen Abwurf zu drei Steinen der Hand. Den eigenen Zug an einen Pung anlegen ist ein ergänztes Kong." }
          },
          {
            "say": "Du hast den vierten grünen Drachen gezogen! Leg ihn an deinen ［FFF］-Pung: drück „Zum Kong ergänzen“.",
            "good": "Kong! Es bringt 1 wie ein offenes Kong, und du bleibst bereit. Der Ersatz kommt von hinten.",
            "bad": "Hier zum Kong ergänzen. Grün abzuwerfen zerstört dein Dragon Pung; das Kong bringt 1 und hält dich bereit."
          },
          {
            "say": "Der Ersatz ist ein Nord. Was wirfst du, um bereit zu bleiben?",
            "good": "Richtig! Immer noch Wartestellung auf 2 oder 5 Bambus – jetzt Half Flush 6, Dragon Pung 2, Melded Kong 1, Two Terminal Chows 1: 10.",
            "bad": "Die Bambus bilden deine Wartestellung. Wirf den nutzlosen ［N］."
          }
        ]
      }
    ]
  },
  "g13": {
    "title": "Kongs und der Ersatzstein-Sieg",
    "point": "Verdecktes Kong 2; Sieg auf den Ersatzstein zählt 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Kongs zählen auch: Melded Kong 1, Concealed Kong 2. Zwei ergeben Two Melded Kongs 4 oder Two Concealed Kongs 8; drei sind 32, vier 88."
          },
          {
            "say": "Wie viel ist ein verdecktes Kong wert?",
            "opts": ["1", "2", "4"],
            "good": "Ja, 2 – mehr als ein offenes Kong, weil du es selbst gebaut hast.",
            "bad": "Nicht ganz: Ein verdecktes Kong ist 2.",
            "why": { "0": "1 ist ein offenes Kong. Ein verdecktes Kong ist 2.", "2": "4 sind zwei offene Kongs. Ein verdecktes Kong ist 2." }
          },
          {
            "say": "Gewinne selbst gezogen auf den Ersatzstein eines Kongs: Out with Replacement Tile, 8! Und auf den Stein zu gewinnen, den jemand an einen Pung anlegt, ist Robbing the Kong, 8 (nicht bei einem verdeckten Kong)."
          },
          {
            "say": "Du wartest auf ［5p］. Ein anderer Spieler legt die vierte ［5p］ an seinen ［555p］-Pung. Was passiert?",
            "opts": ["Du darfst darauf gewinnen: Robbing the Kong, 8", "Kein Sieg auf einen Kong-Stein", "Du darfst gewinnen, aber ohne Extra-Fan"],
            "good": "Richtig! Auf den angelegten Stein darfst du gewinnen: Robbing the Kong, 8 – und das Kong kommt nie zustande.",
            "bad": "Nicht ganz: Auf den angelegten Stein gewinnt man mit Robbing the Kong, 8.",
            "why": { "1": "Auf den angelegten Stein darf man gewinnen – das ist Robbing the Kong, 8.", "2": "Es gibt einen Fan: Sieg auf den angelegten Stein ist Robbing the Kong, 8." }
          },
          {
            "say": "Du hast vier 5 Bambus und wartest allein auf die 9. Drück den Knopf „Verdecktes Kong“.",
            "good": "Kong! Jetzt der Ersatz vom hinteren Ende der Mauer.",
            "bad": "Hier Kong: Ein verdecktes Kong ist 2 wert, und der Ersatzstein ist eine weitere Chance zu gewinnen."
          },
          {
            "say": "Der Ersatz ist die 9 Bambus – deine Einzel-Wartestellung! Selbst gezogen!",
            "good": "Out with Replacement Tile!",
            "bad": "Er ist 16 wert – drück „Selbst gezogen“."
          },
          {
            "say": "Out with Replacement Tile 8, Fully Concealed Hand 4, Concealed Kong 2, No Honors 1, Single Wait 1: 16. Ein Kong ist auch eine Chance, auf den Ersatz zu gewinnen."
          }
        ]
      }
    ]
  },
  "g14": {
    "title": "Das Ende der Mauer und Last Tile",
    "point": "Last Tile Draw / Claim 8, Last Tile 4",
    "stages": [
      {
        "steps": [
          {
            "say": "Der letzte Stein der Mauer hat eigene Fan: selbst gezogen – Last Tile Draw, 8; auf den letzten Abwurf – Last Tile Claim, 8. Viel mehr als Haitei bei Riichi mit 1 Han."
          },
          {
            "say": "Wer den letzten Stein gezogen hat, wirft ab, und du gewinnst darauf. Welcher Fan?",
            "opts": ["Last Tile Draw, 8", "Last Tile Claim, 8", "Last Tile, 4"],
            "good": "Richtig! Ein Sieg auf den letzten Abwurf ist Last Tile Claim.",
            "bad": "Nicht ganz: Ein Sieg auf den letzten Abwurf ist Last Tile Claim.",
            "why": { "0": "Last Tile Draw ist, wenn du ihn selbst ziehst. Auf Abwurf ist es Last Tile Claim.", "2": "Bei Last Tile geht es um das vierte Exemplar, nicht ums Ende der Mauer. Hier ist es Last Tile Claim." }
          },
          {
            "say": "Noch einer: Last Tile, 4. Er zählt, wenn die drei anderen Exemplare deines Siegsteins schon in Abwürfen oder offenen Sätzen liegen – du gewinnst auf den allerletzten."
          },
          {
            "say": "Du wartest mit ［46p］ auf 5 Kreise und gewinnst auf die letzte. Wann gilt Last Tile?",
            "opts": ["Zwei in den Abwürfen, einer in deiner Hand", "Nur einer in den Abwürfen", "Zwei in den Abwürfen, einer in jemandes Pung"],
            "good": "Richtig. Abwürfe und Pung zeigen alle drei anderen: Last Tile, 4.",
            "bad": "Nicht ganz: Alle drei anderen müssen in Abwürfen oder offenen Sätzen sichtbar sein.",
            "why": { "0": "Ein Stein in deiner eigenen Hand zählt nicht als sichtbar. Du brauchst drei in Abwürfen oder Sätzen.", "1": "Einer sichtbar reicht nicht: Alle drei anderen müssen zu sehen sein." }
          },
          {
            "say": "Die Mauer ist jetzt leer: Die ［6s］, die du gerade gezogen hast, war der letzte Stein."
          },
          {
            "say": "［6s］ vervollständigt deine Hand. Normal selbst gezogen wären es nur 7 – aber es ist der letzte Stein, also gilt Last Tile Draw. Selbst gezogen!",
            "good": "Last Tile Draw!",
            "bad": "Der Knopf zeigt 15 – drück „Selbst gezogen“."
          },
          {
            "say": "Last Tile Draw 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1: 15. Eine 7-Punkte-Hand, die sonst nicht gewinnen kann, kann es auf den letzten Stein. Behalte die Mauer im Blick."
          }
        ]
      }
    ]
  },
  "g8": {
    "title": "Zahlungen und Platzierungen",
    "point": "Basis 8 plus Fan; bei Remis wird nichts gezahlt",
    "stages": [
      {
        "steps": [
          {
            "say": "Der Gewinner bekommt von jedem der drei anderen eine Basis von 8. Dazu zahlt bei einem Sieg auf Abwurf der Abwerfer die Fan-Punkte; selbst gezogen zahlen alle drei sie (Blumen zählen zu den Fan)."
          },
          {
            "say": "Du gewinnst eine 12-Punkte-Hand auf den Abwurf des rechten Spielers. Wie viel zahlt er?",
            "opts": ["12", "20", "36"],
            "good": "Richtig! 12 + 8 = 20. Die anderen zwei zahlen je 8, du bekommst also 36 insgesamt.",
            "bad": "Nicht ganz: Der Abwerfer zahlt die Fan plus die Basis von 8.",
            "why": { "0": "Nicht nur die Fan: Plus Basis 8 – 20.", "2": "36 zahlen alle drei zusammen. Der rechte Spieler zahlt 12 + 8 = 20." }
          },
          {
            "say": "Du gewinnst selbst gezogen eine 10-Punkte-Hand. Wie viel zahlt jeder andere?",
            "opts": ["8", "10", "18"],
            "good": "Ja, alle drei zahlen 10 + 8 = 18 – 54 insgesamt!",
            "bad": "Nicht ganz: Selbst gezogen zahlen alle Fan + 8.",
            "why": { "0": "8 ist nur die Basis. Selbst gezogen kommen die 10 dazu – 18.", "1": "Die 10 allein reichen nicht: Plus Basis 8 – 18." }
          },
          {
            "say": "Der Spieler gegenüber gewinnt eine 16-Punkte-Hand auf den Abwurf des linken Spielers. Wie viel zahlst du?",
            "opts": ["0", "8", "24"],
            "good": "Richtig! Auch wer nicht abgeworfen hat, zahlt die Basis von 8.",
            "bad": "Nicht ganz: Du zahlst die Basis von 8, auch ohne abzuwerfen.",
            "why": { "0": "Anders als bei Riichi zahlen alle die Basis von 8.", "2": "Der linke Spieler, der abgeworfen hat, zahlt 16 + 8 = 24. Du zahlst nur 8." }
          },
          {
            "say": "Gewinnen mehrere auf denselben Stein, gewinnt nur der Erste in Zugfolge nach dem Abwerfer: der nächste Spieler, dann gegenüber, dann der davor."
          },
          {
            "say": "Was, wenn du einen Sieg mit weniger als 8 Punkten ansagst?",
            "opts": ["Nichts passiert", "Du zahlst jedem anderen 10", "Die Hand endet als Remis"],
            "good": "Richtig: Ein falscher Sieg kostet 30. Diese Hand kannst du nicht mehr gewinnen, aber das Spiel geht weiter.",
            "bad": "Nicht ganz: Es ist ein falscher Sieg, und du zahlst jedem anderen 10.",
            "why": { "0": "Es gibt eine Strafe: jedem anderen 10, insgesamt 30.", "2": "Die Hand geht weiter. Wer angesagt hat, zahlt jedem 10 und kann sie nur nicht mehr gewinnen." }
          },
          {
            "say": "Läuft die Mauer leer, gibt es keine Zahlungen für nicht bereite Hände: Niemandes Punkte ändern sich, und es gibt weder Zähler noch Einsätze."
          },
          {
            "say": "Die Punkte starten bei 0 und können negativ werden. Nach der letzten Hand bringen die Plätze 4, 2, 1 und 0 Tischpunkte. Turniere behandeln Gleichstände unterschiedlich; in diesem Spiel bekommen gleiche Punktzahlen dieselben Platzpunkte."
          },
          {
            "say": "Eine Hand endet als Remis, und nur du warst nicht bereit. Wie viel zahlst du?",
            "opts": ["0", "Jedem 1", "Jedem 8"],
            "good": "Genau. Bei Remis zahlt niemand.",
            "bad": "Nicht ganz: Es gibt keine Zahlung für nicht bereite Hände, also 0.",
            "why": { "1": "Riichis Zahlung für nicht bereite Hände gibt es hier nicht: 0.", "2": "8 ist die Basis für einen Sieg. Bei Remis zahlt niemand." }
          }
        ]
      }
    ]
  },
  "g9": {
    "title": "Spiel eine echte Hand",
    "point": "Plane deine 8 Punkte und gewinne",
    "stages": [
      {
        "steps": [
          {
            "say": "Zum Schluss spielst du eine ganze Hand. Der Coach oben rechts zeigt den Fan, auf den du zielst, und wie weit du noch von „Bereit“ entfernt bist."
          },
          {
            "say": "Du hast schon ［123m 456p 789s］ – 123, 456, 789 über die drei Farben: Mixed Straight, 8 Punkte! Jetzt noch ein Satz und ein Paar aus ［4p 66p］."
          },
          {
            "say": "Wirf einen der Ehrensteine ab, die du nicht brauchst, ［W N］.",
            "good": "Gut.",
            "bad": "Behalte die Straßensteine. Wirf ［W］ oder ［N］ ab."
          },
          {
            "say": "Du hast eine 3 Kreise gezogen: jetzt ［3p 4p］. Wirf den anderen Ehrenstein ab, und du bist bereit.",
            "good": "Du wartest auf 2, 4 oder 5 Kreise. Die 2 oder 5 erhält die Straße: 12. Die 4 zerstört ［456p］ – nur 3. Prüf den Knopf, bevor du gewinnst.",
            "bad": "［3p 4p］ bilden deine Wartestellung. Wirf den übrigen Ehrenstein ab."
          },
          {
            "say": "Der rechte Spieler wirft eine ［4p］ ab. Prüf den Knopf und entscheide.",
            "good": "Gute Entscheidung! Die 4 zerstört ［456p］ – nur 3 Punkte. Du hast einen falschen Sieg vermieden.",
            "bad": "Die 4 zerstört die Straße: 3 Punkte. Pass und warte auf 2 oder 5 Kreise."
          },
          {
            "say": "Eine 2 Kreise! Der Knopf zeigt 12. Gewinne!",
            "good": "Ein Sieg!",
            "bad": "Mixed Straight, 8 oder mehr – gewinne!"
          },
          {
            "say": "Mixed Straight 8, Concealed Hand 2, All Chows 2: 12. Du hast den Regelkurs geschafft! Üb in den Lektionen, gezielt auf Fan zu spielen."
          }
        ]
      }
    ]
  },
  "_cats": {
    "plan": {
      "name": "Auf Fan zielen",
      "desc": "Den 8-Punkte-Fan wählen, der zur Hand passt"
    },
    "eff": {
      "name": "Die Hand aufbauen",
      "desc": "Schneller bereit sein"
    },
    "count": {
      "name": "Punkte zählen",
      "desc": "Die Punkte eines Siegs zählen"
    },
    "wait": {
      "name": "Wartestellungen und 8 Punkte",
      "desc": "Wartestellungen behalten, die 8 bringen"
    },
    "call": {
      "name": "Wann rufen",
      "desc": "Rufen oder verdeckt bleiben"
    },
    "pay": {
      "name": "Zahlungen",
      "desc": "Wer zahlt was"
    }
  }
});

/* 国標麻将のルールコースの訳（Français、fr）— 手で訳したもの。形は lesson-data.js の各レッスンと同じ（文の葉だけ）。lesson-data.js の l10n('fr') が重ねる。
   検査：node gbmj/tools/lesson-l10n-check.js fr（数字・牌・番の名前が英語とそろっているか）。番の名前はゲームの言語ごとの名前（i18n.js / i18n/fr.js）。 */
(window.GBLessonL10N = window.GBLessonL10N || {})['fr'] = Object.assign((window.GBLessonL10N || {})['fr'] || {}, {
  "g1": {
    "title": "Ce qui change par rapport au riichi",
    "point": "Des fan au lieu des yaku, minimum de 8 points, ni riichi, ni dora, ni furiten",
    "stages": [
      {
        "steps": [
          {
            "say": "C’est Chuntuile ! Les tuiles, piocher et défausser, quatre combinaisons et une paire : tout est comme au riichi. La grande différence : au lieu des yaku, il y a 81 « fan ». Additionnez leurs points : il en faut 8 ou plus pour gagner."
          },
          {
            "say": "Que faut-il pour gagner ici ?",
            "opts": ["Au moins un yaku", "Des fan valant 8 points ou plus", "Une déclaration de riichi"],
            "good": "Exact ! 8 points de fan. Il n’y a ni riichi ni dora : chaque point vient des fan.",
            "bad": "Pas tout à fait : il faut des fan valant 8 points ou plus.",
            "why": { "0": "Il n’y a pas de yaku ici. On additionne des fan, et il en faut 8 ou plus.", "2": "Il n’y a pas de riichi ici. Avec 8 points de fan, vous pouvez gagner, que vous ayez annoncé ou non." }
          },
          {
            "say": "Pas de furiten non plus : même une tuile que vous avez défaussée peut vous faire gagner sur la défausse d’un autre. Essayons tout de suite."
          },
          {
            "say": "Défaussez un ［6p］ de ［3456p 6p］ et vous êtes prêt sur le 3 et le 6 Cercles. Défaussez un ［6p］.",
            "good": "Vous attendez maintenant le 3 ou le 6 Cercles. Au riichi, ce serait furiten : impossible de gagner sur le 6 que vous venez de jeter.",
            "bad": "Défaussez un ［6p］ ici : on vérifie si vous pouvez gagner sur une tuile que vous avez jetée."
          },
          {
            "say": "Pendant que vous attendez, d’autres différences. Aucun dora ; à la place, 8 fleurs, chacune un bonus de 1 point."
          },
          {
            "say": "All Chows et All Simples comptent même après une annonce, et les mains d’une couleur gardent leur valeur même ouvertes. Les points, ce sont juste les fan additionnés : ni fu, ni doublement."
          },
          {
            "say": "Le donneur gagne avec une main de 12 points. Par rapport à un non-donneur qui gagne avec la même main ?",
            "opts": ["Le donneur reçoit 1,5×", "La même chose", "Le donneur reçoit 2×"],
            "good": "Exact ! Donneur ou non, mêmes points, et pas de répétition : la donne tourne à chaque main. Une partie fait 16 mains (ici, 4 ou 8 aussi).",
            "bad": "Pas tout à fait : donneur et non-donneur marquent pareil.",
            "why": { "0": "Au riichi c’est 1,5×, mais ici tout le monde marque pareil.", "2": "Pas de doublement : tout le monde marque pareil." }
          },
          {
            "say": "Le joueur de droite défausse un ［6p］, la tuile que vous venez de jeter. Pas de furiten ici, vous pouvez gagner !",
            "good": "Gagné ! Ici, vous pouvez changer d’attente librement.",
            "bad": "Gagnez ici : même une tuile que vous avez défaussée peut faire gagner."
          },
          {
            "say": "Pure Straight 16 (123-456-789 d’une famille), Concealed Hand 2, All Chows 2, One Voided Suit 1 : 21. Un 6 Cercles interdit au riichi est ici une victoire parfaite."
          }
        ]
      }
    ]
  },
  "g2": {
    "title": "144 tuiles et les fleurs",
    "point": "8 fleurs, 1 point chacune, hors des 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Caractères, Cercles et Bambous de 1 à 9, plus les vents et les dragons : 136 tuiles, comme au riichi. Ajoutez les 8 fleurs et vous en avez 144."
          },
          {
            "say": "Les fleurs, ce sont les quatre saisons et quatre plantes. Si vous en piochez une, posez-la face visible à côté de vous et prenez une tuile de remplacement au fond du mur. Les deux près de votre nom sont à vous."
          },
          {
            "say": "Les fleurs de la main de départ sont aussi posées et remplacées, en commençant par le donneur. Contrairement aux règles de Taïwan ou de Hong Kong, pas de « fleur de son siège » : chaque fleur vaut 1."
          },
          {
            "say": "Combien vaut une fleur ?",
            "opts": ["0", "1", "2"],
            "good": "Oui, 1 point chacune, ajouté aux fan une fois que vous gagnez.",
            "bad": "Pas tout à fait : chaque fleur vaut 1 point.",
            "why": { "0": "Pas zéro : quand vous gagnez, chaque fleur ajoute 1.", "2": "Trop : chaque fleur ne vaut que 1." }
          },
          {
            "say": "Vous avez 4 fleurs et votre main fait 6 points de fan. Pouvez-vous gagner ?",
            "opts": ["Oui (6 + 4 = 10)", "Non (les 8 ne comptent que les fan)", "Oui, en comptant seulement 2 fleurs"],
            "good": "Exact ! Le minimum de 8 points ne compte que les fan. Les fleurs sont un bonus une fois la victoire possible.",
            "bad": "C’est le piège : les 8 ne comptent que les fan, pas les fleurs. 6 ne suffit pas.",
            "why": { "0": "C’est le piège : les 8 ne comptent que les fan, pas les fleurs. 6 ne suffit pas.", "2": "Une ou deux, peu importe : aucune fleur ne compte pour les 8." }
          },
          {
            "say": "L’Ouest et le Nord sont isolés. Défaussez-en un, et regardez bien votre prochaine pioche.",
            "good": "Bien : l’honneur isolé part d’abord, et vos combinaisons restent entières.",
            "bad": "Celle-ci fait partie d’une combinaison. Choisissez ［W］ ou ［N］."
          },
          {
            "say": "À vous de piocher. Regardez la nouvelle tuile à droite, puis défaussez l’autre honneur.",
            "good": "Bravo. Plus d’honneurs : il ne reste que les trois familles.",
            "bad": "Celle-ci fait partie d’une combinaison. Défaussez l’honneur restant."
          },
          {
            "say": "Vous aviez pioché une fleur, et son remplacement au fond du mur était encore une fleur ! Un remplacement de plus a donné un 5 Bambous. On remplace jusqu’à ce que ce ne soit plus une fleur. Quatre fleurs maintenant : 4 points."
          }
        ]
      }
    ]
  },
  "g3": {
    "title": "Les formes gagnantes",
    "point": "Quatre combinaisons et une paire, plus Seven Pairs et les mains spéciales",
    "stages": [
      {
        "steps": [
          {
            "say": "La victoire de base est la même qu’au riichi : quatre combinaisons (chows ou pungs) et une paire, 14 tuiles."
          },
          {
            "say": "La première forme spéciale est Seven Pairs (24 points). Contrairement au riichi, quatre tuiles identiques peuvent compter comme deux paires, et Tile Hog (2) s’ajoute alors aussi."
          },
          {
            "say": "Thirteen Orphans : les 13 extrémités et honneurs plus un doublon, 88. Lesser Honors and Knitted Tiles : 14 tuiles isolées comme ［147m 25p 369s ESWNPF］, 147/258/369 répartis sur les familles plus des honneurs, 12."
          },
          {
            "say": "Knitted Straight, ce sont les neuf tuiles ［147m 258p 369s］ plus une combinaison et une paire, 12. Le riichi n’a rien de tel : jetez un œil au guide des fan."
          },
          {
            "say": "Dans Seven Pairs, quatre tuiles identiques peuvent-elles compter comme deux paires ?",
            "opts": ["Non, comme au riichi", "Oui, et Tile Hog (2) s’ajoute", "Oui, mais Seven Pairs ne compte plus"],
            "good": "Exact. ［1122m 3344p 5555s 77s］ est aussi Seven Pairs : avec Tile Hog, ça fait 27.",
            "bad": "Non : ici, un carré de tuiles identiques est permis, et ajoute Tile Hog (2).",
            "why": { "0": "Le riichi l’interdit, mais ici quatre tuiles identiques peuvent faire deux paires.", "2": "Seven Pairs garde ses 24, et Tile Hog (2) s’ajoute en plus." }
          },
          {
            "say": "Cette main n’a pas encore de paire. Défaussez l’Est et attendez un 9 Bambous.",
            "good": "Vous attendez maintenant le 9 Bambous seul.",
            "bad": "Les autres forment déjà des combinaisons. Défaussez l’Est."
          },
          {
            "say": "Le 9 Bambous ! Vous avez une paire. Y a-t-il assez de fan ? Appuyez sur Pioche.",
            "good": "Gagné ! Voyons quels fan ont compté.",
            "bad": "La forme est complète : appuyez sur Pioche."
          },
          {
            "say": "Mixed Shifted Chows 6 (234, 345, 456 sur les trois familles), Fully Concealed Hand 4, All Chows 2, Single Wait 1 : 13. Une fois la forme complète, comptez toujours les points."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "En comptant ［1111m］ pour deux, vous avez six paires : à une tuile de Seven Pairs. Que jetez-vous ?",
            "good": "Exact ! Vous attendez maintenant l’autre tuile isolée. ［1111m］ compte pour deux paires.",
            "bad": "Casser une paire vous éloigne de Seven Pairs. Jetez le ［7s］ ou le ［E］ isolés.",
            "why": { "1m": "Ici ［1111m］ vaut deux paires : gardez-le. Jetez une tuile isolée." }
          },
          {
            "say": "Voilà votre tuile ! Gagnez avec Seven Pairs.",
            "good": "Seven Pairs !",
            "bad": "Seven Pairs vaut 24 : appuyez sur Gagner."
          },
          {
            "say": "Seven Pairs 24, Tile Hog 2 (les quatre 1 Caractères en deux paires) : 26 sur l’Est, 27 sur le 7 Bambous avec No Honors 1. Seven Pairs inclut Concealed Hand et Single Wait."
          }
        ]
      }
    ]
  },
  "g4": {
    "title": "Gagner avec 8 points",
    "point": "Passez sur une attente à moins de 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Votre main ［123m 456m 78m 234s 99p］ peut gagner sur le 3, le 6 ou le 9 Caractères, mais les points sont très différents !"
          },
          {
            "say": "Avec le 9, vous complétez 123-456-789 d’une famille : Pure Straight, 16. Avec le 3 ou le 6, pas de suite : juste Concealed Hand 2, All Chows 2 et Short Straight 1 (six à la suite) : 5."
          },
          {
            "say": "Les boutons Gagner et Pioche affichent la valeur de la victoire. Sous 8 points, le bouton devient orange et demande confirmation."
          },
          {
            "say": "Le joueur de gauche défausse un 6 Caractères. Regardez les points sur le bouton : sous 8, ne gagnez pas, appuyez sur Passer.",
            "good": "Bien joué ! Annoncer une victoire sous 8 est une fausse victoire : vous payez 10 à chacun des autres et ne pouvez plus gagner cette main.",
            "bad": "Ça ferait 5 points : pas assez. Passez et attendez le 9."
          },
          {
            "say": "Vous avez pioché un Nord. Même en pioche, le 3 ou le 6 ne vaut que 7 (Fully Concealed Hand 4, All Chows 2, Short Straight 1). Défaussez le Nord et attendez le 9.",
            "good": "Attendez maintenant le 9.",
            "bad": "Défaussez le Nord : ne cassez pas votre main prête !"
          },
          {
            "say": "Le joueur de droite défausse le 9 Caractères ! Le bouton affiche 20. Gagnez !",
            "good": "Gagné !",
            "bad": "Celle-ci vaut 20 : appuyez sur Gagner."
          },
          {
            "say": "Pure Straight 16 + Concealed Hand 2 + All Chows 2 = 20. Une même main prête peut valoir des points très différents : vérifiez toujours chaque attente."
          }
        ]
      }
    ]
  },
  "g5": {
    "title": "Compter les fan",
    "point": "Additionnez les fan, sans ceux déjà inclus",
    "stages": [
      {
        "steps": [
          {
            "say": "Additionnez tous les fan qui s’appliquent. ［123m 123p 123s］ est Mixed Triple Chow, 8 points ; avec All Chows 2 et Concealed Hand 2, ça fait 8 + 2 + 2 = 12."
          },
          {
            "say": "Mais un fan qu’un plus grand implique toujours ne s’ajoute pas. Full Flush (24) ne compte jamais aussi No Honors (1), par exemple."
          },
          {
            "say": "D’autres cas : Seven Pairs (24) inclut Concealed Hand et Single Wait ; Three Concealed Pungs (16) inclut Two Concealed Pungs. Le guide des fan indique ce que chaque fan inclut."
          },
          {
            "say": "Vous gagnez en pioche sans avoir annoncé. En plus de Fully Concealed Hand (4), ajoutez-vous Concealed Hand (2) et Self-Drawn (1) ?",
            "opts": ["Les deux : 7", "Seulement Concealed Hand : 6", "Aucun : 4"],
            "good": "Exact. Fully Concealed Hand veut dire « sans annonce et en pioche », donc les deux sont déjà dedans.",
            "bad": "Pas tout à fait : les fan inclus dans Fully Concealed Hand ne s’ajoutent pas.",
            "why": { "0": "Trop : les deux sont inclus dans Fully Concealed Hand, donc c’est juste 4.", "1": "Concealed Hand est aussi inclus. En pioche, Fully Concealed Hand le remplace." }
          },
          {
            "say": "Des pungs de Blanc et de Rouge font Two Dragon Pungs (6). Combien de fois ajoutez-vous Dragon Pung (2) ?",
            "opts": ["Aucune", "Une fois", "Deux fois"],
            "good": "Exact ! Two Dragon Pungs est fait de deux Dragon Pungs, donc on ne les ajoute pas.",
            "bad": "Dragon Pung est inclus dans Two Dragon Pungs : ne l’ajoutez pas.",
            "why": { "1": "Même une fois, c’est trop : il est déjà dans les 6.", "2": "Ça ferait 10 : trop. Juste les 6." }
          },
          {
            "say": "Défaussez l’Est et attendez le 3 Bambous.",
            "good": "Un 3 Bambous fait le triple chow !",
            "bad": "Défaussez l’Est : le reste forme le triple chow."
          },
          {
            "say": "Voilà le 3 Bambous ! Pioche.",
            "good": "Gagné ! Regardons le détail.",
            "bad": "Elle vaut 16 : appuyez sur Pioche."
          },
          {
            "say": "Mixed Triple Chow 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1 (［123p 456p］) et Edge Wait 1 (［12s］ qui attend le 3) : 16. Concealed Hand et Self-Drawn sont inclus, donc pas ajoutés."
          }
        ]
      }
    ]
  },
  "g10": {
    "title": "Les petits fan de 1 et 2 points",
    "point": "Les petits fan mènent aussi à 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Fan de 2 points : All Simples (ni extrémités ni honneurs), All Chows (quatre chows, paire de chiffres), Concealed Hand (sans annonce, gagné sur défausse), Dragon Pung, Tile Hog (quatre tuiles pareilles, sans kong), Two Concealed Pungs, etc."
          },
          {
            "say": "Contrairement au riichi, All Simples et All Chows comptent même après une annonce, et All Chows accepte toute attente, fermée ou simple. Seule une paire d’honneurs le gâche."
          },
          {
            "say": "Fan de 1 point, d’abord les quatre motifs de chows : Pure Double Chow (même chow deux fois), Mixed Double Chow (même chow dans deux familles), Short Straight (six à la suite), Two Terminal Chows (123 + 789 d’une famille)."
          },
          {
            "say": "［123m 123p］ : le même chow dans deux familles différentes. Quel fan est-ce ?",
            "opts": ["Pure Double Chow", "Mixed Double Chow", "Short Straight"],
            "good": "Exact ! Des familles différentes donnent Mixed Double Chow (1). Avec les trois familles, il devient Mixed Triple Chow (8).",
            "bad": "Pas tout à fait : le même chow dans des familles différentes, c’est Mixed Double Chow.",
            "why": { "0": "Pure Double Chow, c’est deux fois la même famille (［123m 123m］). Des familles différentes donnent Mixed Double Chow.", "2": "Short Straight, c’est six à la suite dans une famille (［123m 456m］). Les mêmes chiffres donnent Mixed Double Chow." }
          },
          {
            "say": "Ensuite, les trois motifs d’attente : Edge Wait (［12s］ pour le 3), Closed Wait (［13s］ pour le 2), Single Wait (sur la paire). Pung d’extrémités ou d’honneurs, One Voided Suit, No Honors, Self-Drawn et Melded Kong valent aussi 1."
          },
          {
            "say": "Vous gagnez sur un 7 Cercles avec ［89p］. Quel fan de 1 point obtenez-vous ?",
            "opts": ["Closed Wait", "Single Wait", "Edge Wait"],
            "good": "Oui : 89 qui attend le 7, c’est aussi la forme du bord : Edge Wait, comme 12 qui attend le 3.",
            "bad": "Pas tout à fait : attendre avec les deux tuiles du bord, c’est Edge Wait.",
            "why": { "0": "Closed Wait, c’est l’attente du milieu, comme ［79p］ pour le 8. ［89p］ pour le 7 est la forme du bord : Edge Wait.", "1": "Single Wait, c’est attendre une tuile pour la paire. ［89p］ pour le 7, c’est Edge Wait." }
          },
          {
            "say": "Cette main est pleine de petits fan. Défaussez le Nord isolé et attendez le 4 ou le 7 Bambous.",
            "good": "Prêt sur une attente double. Le 4 comme le 7 Bambous valent 8 : Concealed Hand, All Chows, All Simples et les deux double chows.",
            "bad": "Cette tuile fait partie d’une combinaison. Défaussez le Nord isolé."
          },
          {
            "say": "Le joueur de droite défausse un ［7s］. Le bouton affiche 8. Gagnez !",
            "good": "Gagné !",
            "bad": "Pile 8 : appuyez sur Gagner."
          },
          {
            "say": "Concealed Hand 2, All Chows 2, All Simples 2, Pure Double Chow 1 (［234m 234m］) et Mixed Double Chow 1 (［234m 234p］) : exactement 8 avec de petits fan seulement."
          }
        ]
      }
    ]
  },
  "g11": {
    "title": "Chicken Hand et le piège du 1 point",
    "point": "Sans fan, c’est 8 ; un seul fan de 1 point ne peut pas gagner",
    "stages": [
      {
        "steps": [
          {
            "say": "Une main sans aucun fan est Chicken Hand et vaut 8. Si simple soit-elle, zéro fan signifie que vous pouvez gagner avec 8 : la façon la plus facile de passer le minimum."
          },
          {
            "say": "Le piège : si exactement un fan de 1 point apparaît, ce n’est plus Chicken Hand : juste 1 point, et pas de victoire."
          },
          {
            "say": "Une main ouverte ne marque que One Voided Suit (1). Pouvez-vous gagner ?",
            "opts": ["Oui (Chicken Hand, 8)", "Non (seulement 1 point)", "Oui, en pioche"],
            "good": "Exact. Avec le moindre fan, pas de Chicken Hand, et 1 point ne gagne pas.",
            "bad": "Pas tout à fait : un fan de 1 point annule Chicken Hand.",
            "why": { "0": "Chicken Hand exige zéro fan. Avec One Voided Suit, c’est juste 1.", "2": "En pioche, Self-Drawn ajoute 1 : 2 points. Toujours très loin de 8." }
          },
          {
            "say": "Vous avez fait pung de ［888p］ et attendez le 5 ou le 8 Bambous. Que vaut chacun ?"
          },
          {
            "say": "Le joueur de gauche défausse un ［5s］. Regardez les points du bouton et décidez.",
            "good": "Bien vu ! Avec le 5, vous avez ［567s 567s］, Pure Double Chow 1 : juste 1 point, et pas de Chicken Hand.",
            "bad": "Le 5 ne donne que Pure Double Chow (1). Passez ici."
          },
          {
            "say": "Vous n’avez pas besoin du ［1p］ pioché. Défaussez-le et attendez le 8 Bambous.",
            "good": "Attendez maintenant le 8.",
            "bad": "Ne cassez pas votre main prête : défaussez le ［1p］ pioché."
          },
          {
            "say": "Le joueur de droite défausse un ［8s］ ! Avec le 8, aucun fan : Chicken Hand, 8. Gagnez !",
            "good": "Gagné !",
            "bad": "Le bouton affiche 8 : appuyez sur Gagner."
          },
          {
            "say": "Aucun fan : Chicken Hand, 8. Sur la même attente, le 5 Bambous avec son fan de 1 point ne pouvait pas gagner. Une subtilité bien chinoise."
          }
        ]
      }
    ]
  },
  "g6": {
    "title": "Les fan les plus utiles",
    "point": "Faire 8 avec Half Flush, Mixed Triple Chow, All Pungs",
    "stages": [
      {
        "steps": [
          {
            "say": "Les principaux fan qui mènent à 8. 8 points : Mixed Triple Chow (même chow dans 3 familles), Mixed Straight (123/456/789 sur les familles), Chicken Hand… 6 points : Half Flush, All Pungs, Mixed Shifted Chows, All Types, Two Dragon Pungs, Melded Hand."
          },
          {
            "say": "Un fan de 6 points plus un fan à 2 (Concealed Hand, Dragon Pung, All Simples…) fait 8. Dans ce chapitre, vous allez vraiment gagner avec Half Flush, Mixed Triple Chow et All Pungs."
          },
          {
            "say": "Lequel est un fan de 6 points ?",
            "opts": ["Mixed Triple Chow", "Half Flush", "Full Flush"],
            "good": "Exact ! Half Flush vaut 6 : un fan à 2 de plus fait 8.",
            "bad": "Pas tout à fait : celui à 6 points, c’est Half Flush.",
            "why": { "0": "Mixed Triple Chow vaut 8 : il suffit à lui seul.", "2": "Full Flush vaut 24 : une seule famille, donc bien plus grand." }
          },
          {
            "say": "Surtout des Caractères et des honneurs. Pour viser Half Flush, que jetez-vous d’abord ?",
            "good": "Exact ! Les Cercles n’entrent pas dans un Half Flush. Le Blanc isolé peut encore devenir un Dragon Pung.",
            "bad": "Half Flush, c’est Caractères plus honneurs. Jetez d’abord les Cercles.",
            "why": { "P": "［P］ est un honneur, il va dans le Half Flush : un de plus fait un Dragon Pung. Jetez un Cercle.", "E": "［EE］ est une paire précieuse. Jetez les Cercles inutiles." }
          },
          {
            "say": "Un Blanc : maintenant ［PP］ ! Jetez l’autre Cercle et vous attendez l’Est ou le Blanc.",
            "good": "Prêt ! Dans les deux cas, Half Flush 6 + Concealed Hand 2 fait déjà 8 ou plus.",
            "bad": "Caractères et honneurs forment le Half Flush. Jetez le dernier Cercle."
          },
          {
            "say": "Le joueur de droite défausse un ［P］ ! Gagnez.",
            "good": "Gagné !",
            "bad": "Half Flush fait 8 ou plus : appuyez sur Gagner."
          },
          {
            "say": "Half Flush 6, Dragon Pung 2, Concealed Hand 2, Two Terminal Chows 1 (［123m 789m］) : 11. « 6 + un fan à 2 » : le chemin le plus courant au-delà de 8."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Vous avez ［567］ en Caractères et en Cercles. Pour garder un fan de 8 points, que jetez-vous ?",
            "good": "Exact ! Gardez ［57s］ et attendez le 6 Bambous : 567 dans les trois familles, c’est Mixed Triple Chow, 8.",
            "bad": "Gardez ［57s］ pour le triple chow. Jetez le ［8s］.",
            "why": { "5s": "Si vous jetez le ［5s］, vous attendez le 6 ou le 9 Bambous (8 tuiles), mais le triple chow disparaît : 5 points, pas de victoire.", "2s": "Si vous jetez le ［2s］, vous attendez aussi le 6 ou le 9 Bambous, mais pour seulement 5–6 points. 8 points valent mieux qu’une attente large.", "7s": "Jeter le ［7s］ casse le triple chow. Jetez le ［8s］ et gardez ［57s］." }
          },
          {
            "say": "Le joueur de droite défausse un ［6s］ ! Gagnez.",
            "good": "Gagné !",
            "bad": "Mixed Triple Chow : appuyez sur Gagner."
          },
          {
            "say": "Mixed Triple Chow 8, Concealed Hand 2, All Chows 2, Short Straight 1 (［234s 567s］), Closed Wait 1 : 14. Moins de tuiles, mais une attente qui fait 8."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Le joueur de gauche défausse un ［C］. Votre main n’est que pungs et paires : que faites-vous ?",
            "good": "Pung ! All Pungs garde ses 6 même en main ouverte, et le pung de Rouge ajoute Dragon Pung 2 : 8 en vue.",
            "bad": "Pung ici : All Pungs 6 + Dragon Pung 2 fait 8 même ouvert."
          },
          {
            "say": "Après une annonce, vous défaussez une tuile. Laquelle est inutile ?",
            "good": "Prêt sur le 8 Cercles ou le 9 Bambous.",
            "bad": "Pungs et paires construisent All Pungs. Jetez le ［N］ isolé."
          },
          {
            "say": "Le joueur de droite défausse un ［8p］ ! Gagnez.",
            "good": "Gagné !",
            "bad": "All Pungs : appuyez sur Gagner."
          },
          {
            "say": "All Pungs 6, Dragon Pung 2, Two Concealed Pungs 2 (［555m 222s］) : 10. Les mains de pungs gardent leurs points même ouvertes, donc le pung les accélère."
          }
        ]
      }
    ]
  },
  "g12": {
    "title": "Vent dominant et vent de siège",
    "point": "Un pung de vent vaut 2 si c’est le vent du tour ou du siège",
    "stages": [
      {
        "steps": [
          {
            "say": "Les pungs de vent dépendent de deux vents. Le « Sud » en haut à gauche est le vent dominant ; l’« Ouest » sur votre plaque est votre vent de siège."
          },
          {
            "say": "Un pung du vent dominant vaut 2, de votre vent de siège 2, et les deux s’ils coïncident. Tout autre pung de vent ne vaut que 1 (pung d’extrémités ou d’honneurs). Les pungs de dragon valent toujours 2."
          },
          {
            "say": "Le vent dominant avance Est → Sud → Ouest → Nord toutes les quatre mains. Le donneur est Est, sa droite Sud, en face Ouest, à gauche Nord ; et comme la donne tourne à chaque main, votre vent de siège aussi."
          },
          {
            "say": "Tour du Sud, vous êtes Ouest. Que vaut un pung de ［SSS］ ?",
            "opts": ["Prevalent Wind, 2", "Seat Wind, 2", "Pung d’extrémités/honneurs, 1"],
            "good": "Exact ! Le Sud est le vent du tour : Prevalent Wind.",
            "bad": "Pas tout à fait : le Sud est le vent du tour, donc Prevalent Wind, 2.",
            "why": { "1": "Votre vent de siège est l’Ouest. Le Sud est le vent du tour : Prevalent Wind.", "2": "Le Sud est le vent du tour, donc c’est Prevalent Wind (2), pas le fan à 1." }
          },
          {
            "say": "Même main : que vaut un pung de ［EEE］ ?",
            "opts": ["Prevalent Wind, 2", "Pung d’extrémités/honneurs, 1", "Seat Wind, 2"],
            "good": "Oui. L’Est n’est ni le vent du tour ni votre vent de siège : juste 1.",
            "bad": "Pas tout à fait : ici l’Est n’est qu’un pung à 1 point.",
            "why": { "0": "Le vent du tour est le Sud. Au tour de l’Est ce le serait, pas maintenant.", "2": "Votre vent de siège est l’Ouest. L’Est est le vent de siège du donneur." }
          },
          {
            "say": "Vous avez fait chow de ［234m］ et attendez l’Est ou l’Ouest. Le joueur de gauche défausse un ［E］. Regardez le bouton et décidez.",
            "good": "Exactement. L’Est n’est qu’un pung à 1 point : avec Mixed Shifted Chows 6, gagner sur défausse fait 7 (en pioche, Self-Drawn ferait 8).",
            "bad": "Ici l’Est n’est aucun de vos vents, donc juste 1 : 7 avec les chows décalés. Pas assez."
          },
          {
            "say": "Vous n’avez pas besoin du ［9m］. Défaussez-le et attendez l’Ouest.",
            "good": "Attendez maintenant l’Ouest.",
            "bad": "Ne cassez pas votre main prête : défaussez le ［9m］."
          },
          {
            "say": "Le joueur de droite défausse un ［W］ ! L’Ouest est votre vent de siège : le bouton affiche 8. Gagnez !",
            "good": "Gagné !",
            "bad": "Seat Wind fait 8 : appuyez sur Gagner."
          },
          {
            "say": "Mixed Shifted Chows 6 (［234m 345p 456s］) + Seat Wind 2 = 8. Sur la même attente, l’Est donnait 7 et l’Ouest 8. Comptez toujours les vents selon le tour et le siège actuels."
          }
        ]
      }
    ]
  },
  "g7": {
    "title": "Chow, pung et kong",
    "point": "N’annoncez que si les 8 points restent en vue",
    "stages": [
      {
        "steps": [
          {
            "say": "Les annonces marchent comme au riichi : chow seulement sur le joueur de gauche, pung et kong sur n’importe qui. Le pung l’emporte sur le chow."
          },
          {
            "say": "Attention : annoncer fait perdre Concealed Hand (2) et Fully Concealed Hand (4). Avant d’annoncer, demandez-vous : puis-je encore faire 8 ?"
          },
          {
            "say": "Le joueur de gauche défausse un ［2m］. Vous pourriez faire pung, mais dans une main pleine de Bambous et de Dragons verts, un pung de Caractères aide-t-il à faire 8 ?",
            "good": "Bien vu ! Un pung de Caractères tue le Half Flush et ne laisse aucun 8 en vue. Ce ［22m］ va être défaussé.",
            "bad": "Faire pung de Caractères fait perdre le Half Flush : il ne resterait que des fan à 1 point. Passez ici."
          },
          {
            "say": "Vous avez pioché un 4 Bambous, et les Bambous s’enchaînent bien. Pour faire 8 points, que jetez-vous ?",
            "good": "Bien. Attendez maintenant un Dragon vert.",
            "bad": "Les Bambous et le Vert forment le Half Flush. Défaussez un ［2m］.",
            "why": { "F": "［FF］ devient un Dragon Pung si vous faites pung : gardez-le. Jetez un Caractère.", "1s": "Les Bambous sont la couleur elle-même. Tant que ［2m］ reste, pas de Half Flush.", "5s": "Le ［5s］ va aussi dans la couleur. Jetez le Caractère inutile." }
          },
          {
            "say": "Le joueur de gauche défausse un ［F］. Faites pung : avec seulement des Bambous et des honneurs, Half Flush 6 + Dragon Pung 2, 8 en vue. Pung !",
            "good": "Pung ! Un pung de Dragons verts.",
            "bad": "Pung ici : Half Flush 6 + Dragon Pung 2 fait 8."
          },
          {
            "say": "Après une annonce, vous défaussez une tuile. Jetez le dernier Caractère et vous êtes prêt.",
            "good": "Prêt ! Sur le 2 ou le 5 Bambous : Half Flush 6, Dragon Pung 2, Two Terminal Chows 1 : 9.",
            "bad": "Gardez les Bambous. Défaussez le ［2m］ et vous êtes prêt."
          },
          {
            "say": "Un kong, c’est quatre tuiles identiques : kong exposé sur une défausse, kong caché avec vos quatre, ou kong complété sur un pung. Après un kong, vous piochez au fond du mur, puis vous défaussez."
          },
          {
            "say": "Vous avez fait pung de ［555p］, puis pioché vous-même le quatrième ［5p］ et l’avez ajouté. Quel kong est-ce ?",
            "opts": ["Kong caché", "Kong complété", "Kong exposé sur une défausse"],
            "good": "Exact ! Ajouter à un pung, c’est un kong complété. Il compte comme un kong exposé (1), et les autres peuvent le voler : chapitre suivant.",
            "bad": "Pas tout à fait : ajouter à un pung, c’est un kong complété.",
            "why": { "0": "Un kong caché, ce sont quatre tuiles toutes piochées par vous. Ajouter à un pung, c’est un kong complété.", "2": "Un kong exposé ajoute une défausse à trois tuiles de votre main. Ajouter votre propre pioche à un pung, c’est un kong complété." }
          },
          {
            "say": "Vous avez pioché le quatrième Dragon vert ! Ajoutez-le à votre pung ［FFF］ : appuyez sur Compléter en kong.",
            "good": "Kong ! Il ajoute 1 comme un kong exposé, et vous restez prêt. Le remplacement vient du fond du mur.",
            "bad": "Complétez en kong ici. Jeter le Vert casse votre Dragon Pung ; le kong ajoute 1 et vous garde prêt."
          },
          {
            "say": "Le remplacement est un Nord. Que jetez-vous pour rester prêt ?",
            "good": "Exact ! Toujours en attente du 2 ou du 5 Bambous : maintenant Half Flush 6, Dragon Pung 2, Melded Kong 1, Two Terminal Chows 1 : 10.",
            "bad": "Les Bambous forment votre attente. Jetez le ［N］ inutile."
          }
        ]
      }
    ]
  },
  "g13": {
    "title": "Les kongs et la victoire sur remplacement",
    "point": "Kong caché 2 ; gagner sur le remplacement vaut 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Les kongs comptent aussi : Melded Kong 1, Concealed Kong 2. Deux font Two Melded Kongs 4 ou Two Concealed Kongs 8 ; trois valent 32, quatre 88."
          },
          {
            "say": "Combien vaut un kong caché ?",
            "opts": ["1", "2", "4"],
            "good": "Oui, 2 : plus qu’un kong exposé, puisque vous l’avez formé vous-même.",
            "bad": "Pas tout à fait : un kong caché vaut 2.",
            "why": { "0": "1, c’est un kong exposé. Un kong caché vaut 2.", "2": "4, c’est deux kongs exposés. Un kong caché vaut 2." }
          },
          {
            "say": "Gagner en pioche sur la tuile de remplacement d’un kong : Out with Replacement Tile, 8 ! Et gagner sur la tuile qu’un autre ajoute à un pung, c’est Robbing the Kong, 8 (pas sur un kong caché)."
          },
          {
            "say": "Vous attendez le ［5p］. Un autre joueur ajoute le quatrième ［5p］ à son pung ［555p］. Que se passe-t-il ?",
            "opts": ["Vous pouvez gagner dessus : Robbing the Kong, 8", "Pas de victoire sur un kong", "Vous pouvez gagner, mais sans fan en plus"],
            "good": "Exact ! Vous pouvez gagner sur la tuile ajoutée : Robbing the Kong, 8, et le kong n’a jamais lieu.",
            "bad": "Pas tout à fait : la tuile ajoutée peut être prise pour Robbing the Kong, 8.",
            "why": { "1": "On peut gagner sur la tuile ajoutée : c’est Robbing the Kong, 8.", "2": "Il y a un fan : gagner sur la tuile ajoutée, c’est Robbing the Kong, 8." }
          },
          {
            "say": "Vous avez quatre 5 Bambous, et vous attendez le 9 seul. Appuyez sur le bouton Kong caché.",
            "good": "Kong ! Maintenant, le remplacement au fond du mur.",
            "bad": "Kong ici : un kong caché vaut 2, et la tuile de remplacement est une chance de plus de gagner."
          },
          {
            "say": "Le remplacement est le 9 Bambous : votre attente simple ! Pioche !",
            "good": "Out with Replacement Tile !",
            "bad": "Elle vaut 16 : appuyez sur Pioche."
          },
          {
            "say": "Out with Replacement Tile 8, Fully Concealed Hand 4, Concealed Kong 2, No Honors 1, Single Wait 1 : 16. Un kong est aussi une chance de gagner sur le remplacement."
          }
        ]
      }
    ]
  },
  "g14": {
    "title": "La fin du mur et Last Tile",
    "point": "Last Tile Draw / Claim 8, Last Tile 4",
    "stages": [
      {
        "steps": [
          {
            "say": "La dernière tuile du mur a ses propres fan : gagner en la piochant, Last Tile Draw, 8 ; gagner sur la dernière défausse, Last Tile Claim, 8. Bien plus que le haitei à 1 han du riichi."
          },
          {
            "say": "Le joueur qui a pioché la dernière tuile défausse, et vous gagnez dessus. Quel fan ?",
            "opts": ["Last Tile Draw, 8", "Last Tile Claim, 8", "Last Tile, 4"],
            "good": "Exact ! Gagner sur la dernière défausse, c’est Last Tile Claim.",
            "bad": "Pas tout à fait : gagner sur la dernière défausse, c’est Last Tile Claim.",
            "why": { "0": "Last Tile Draw, c’est quand vous la piochez vous-même. Sur défausse, c’est Last Tile Claim.", "2": "Last Tile concerne le quatrième exemplaire, pas la fin du mur. Ici, c’est Last Tile Claim." }
          },
          {
            "say": "Encore un : Last Tile, 4. Il compte quand les trois autres exemplaires de votre tuile gagnante sont déjà visibles en défausse ou en combinaisons exposées : vous gagnez sur la toute dernière."
          },
          {
            "say": "Vous attendez le 5 Cercles avec ［46p］ et gagnez sur le dernier. Quand Last Tile s’applique-t-il ?",
            "opts": ["Deux en défausse, un dans votre main", "Un seul en défausse", "Deux en défausse, un dans le pung d’un joueur"],
            "good": "Exact. Défausses et pung montrent les trois autres : Last Tile, 4.",
            "bad": "Non : les trois autres doivent être visibles en défausse ou en combinaisons.",
            "why": { "0": "Une tuile de votre propre main ne compte pas comme visible. Il en faut trois en défausse ou en combinaisons.", "1": "Un seul visible ne suffit pas : les trois autres doivent être en vue." }
          },
          {
            "say": "Le mur est vide : le ［6s］ que vous venez de piocher était la dernière tuile."
          },
          {
            "say": "Le ［6s］ complète votre main. Une pioche normale ne vaudrait que 7, mais c’est la dernière tuile, donc Last Tile Draw s’applique. Pioche !",
            "good": "Last Tile Draw !",
            "bad": "Le bouton affiche 15 : appuyez sur Pioche."
          },
          {
            "say": "Last Tile Draw 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1 : 15. Une main à 7 points qui ne peut normalement pas gagner le peut sur la dernière tuile. Surveillez le mur."
          }
        ]
      }
    ]
  },
  "g8": {
    "title": "Paiements et classement",
    "point": "Base 8 plus les fan ; rien n’est payé en cas de main nulle",
    "stages": [
      {
        "steps": [
          {
            "say": "Le gagnant reçoit une base de 8 de chacun des trois autres. En plus, sur défausse, celui qui a défaussé paie les points de fan ; en pioche, les trois les paient (les fleurs s’ajoutent aux fan)."
          },
          {
            "say": "Vous gagnez une main de 12 points sur la défausse du joueur de droite. Combien paie-t-il ?",
            "opts": ["12", "20", "36"],
            "good": "Exact ! 12 + 8 = 20. Les deux autres paient 8 chacun, vous recevez donc 36 au total.",
            "bad": "Pas tout à fait : celui qui défausse paie les fan plus la base de 8.",
            "why": { "0": "Pas seulement les fan : ajoutez la base de 8, soit 20.", "2": "36, c’est ce que les trois paient ensemble. Le joueur de droite paie 12 + 8 = 20." }
          },
          {
            "say": "Vous gagnez en pioche une main de 10 points. Combien paie chaque autre joueur ?",
            "opts": ["8", "10", "18"],
            "good": "Oui, les trois paient 10 + 8 = 18 : 54 au total !",
            "bad": "Pas tout à fait : en pioche, tout le monde paie fan + 8.",
            "why": { "0": "8, c’est seulement la base. En pioche, ajoutez les 10 : 18.", "1": "Les 10 seuls ne suffisent pas : ajoutez la base de 8, soit 18." }
          },
          {
            "say": "Le joueur d’en face gagne une main de 16 points sur la défausse du joueur de gauche. Combien payez-vous ?",
            "opts": ["0", "8", "24"],
            "good": "Exact ! Même ceux qui n’ont pas défaussé paient la base de 8.",
            "bad": "Pas tout à fait : vous payez la base de 8 même sans avoir défaussé.",
            "why": { "0": "Contrairement au riichi, tout le monde paie la base de 8.", "2": "Le joueur de gauche, qui a défaussé, paie 16 + 8 = 24. Vous ne payez que 8." }
          },
          {
            "say": "Si plusieurs joueurs gagnent sur la même tuile, seul le premier dans l’ordre après celui qui a défaussé gagne : le joueur suivant, puis celui d’en face, puis le précédent."
          },
          {
            "say": "Et si vous annoncez une victoire à moins de 8 points ?",
            "opts": ["Il ne se passe rien", "Vous payez 10 à chacun des autres", "La main est déclarée nulle"],
            "good": "Exact : une fausse victoire coûte 30. Vous ne pouvez plus gagner cette main, mais le jeu continue.",
            "bad": "Pas tout à fait : c’est une fausse victoire, et vous payez 10 à chacun des autres.",
            "why": { "0": "Il y a une pénalité : 10 à chacun des autres, 30 en tout.", "2": "La main continue. Celui qui a annoncé paie 10 à chacun et ne peut simplement plus la gagner." }
          },
          {
            "say": "Quand le mur est épuisé, pas de paiement pour main non prête : aucun score ne bouge, et il n’y a ni compteurs ni dépôts."
          },
          {
            "say": "Les scores partent de 0 et peuvent devenir négatifs. Après la dernière main, les places rapportent 4, 2, 1 et 0 points de table. Les tournois traitent les égalités différemment ; dans ce jeu, à score égal, mêmes points de place."
          },
          {
            "say": "Une main est nulle, et vous étiez le seul à ne pas être prêt. Combien payez-vous ?",
            "opts": ["0", "1 à chacun", "8 à chacun"],
            "good": "Exact. Personne ne paie en cas de main nulle.",
            "bad": "Pas tout à fait : pas de paiement pour main non prête, donc 0.",
            "why": { "1": "Le paiement du riichi pour main non prête n’existe pas ici : 0.", "2": "8, c’est la base d’une victoire. En cas de main nulle, personne ne paie." }
          }
        ]
      }
    ]
  },
  "g9": {
    "title": "Essayez une vraie main",
    "point": "Planifiez vos 8 points et gagnez",
    "stages": [
      {
        "steps": [
          {
            "say": "Pour finir, jouez une main en entier. Le Coach en haut à droite montre le fan à viser et combien il vous manque pour être prêt."
          },
          {
            "say": "Vous avez déjà ［123m 456p 789s］ : 123, 456, 789 sur les trois familles, c’est Mixed Straight, 8 points ! Il reste à faire une combinaison et une paire avec ［4p 66p］."
          },
          {
            "say": "Défaussez un des honneurs inutiles, ［W N］.",
            "good": "Bien.",
            "bad": "Gardez les tuiles de la suite. Défaussez ［W］ ou ［N］."
          },
          {
            "say": "Vous avez pioché un 3 Cercles : maintenant ［3p 4p］. Défaussez l’autre honneur et vous êtes prêt.",
            "good": "Vous attendez le 2, le 4 ou le 5 Cercles. Le 2 ou le 5 garde la suite : 12. Le 4 casse ［456p］ : seulement 3. Regardez le bouton avant de gagner.",
            "bad": "［3p 4p］ forment votre attente. Défaussez l’honneur restant."
          },
          {
            "say": "Le joueur de droite défausse un ［4p］. Regardez le bouton et décidez.",
            "good": "Bien vu ! Le 4 casse ［456p］ : seulement 3 points. Vous avez évité une fausse victoire.",
            "bad": "Le 4 casse la suite : 3 points. Passez et attendez le 2 ou le 5 Cercles."
          },
          {
            "say": "Un 2 Cercles ! Le bouton affiche 12. Gagnez !",
            "good": "Gagné !",
            "bad": "Mixed Straight, 8 ou plus : gagnez !"
          },
          {
            "say": "Mixed Straight 8, Concealed Hand 2, All Chows 2 : 12. Vous avez terminé le cours des règles ! Entraînez-vous à viser les fan dans les leçons."
          }
        ]
      }
    ]
  },
  "_cats": {
    "plan": {
      "name": "Viser les fan",
      "desc": "Choisir le fan à 8 points qui va à votre main"
    },
    "eff": {
      "name": "Construire la main",
      "desc": "Être prêt plus vite"
    },
    "count": {
      "name": "Compter les points",
      "desc": "Compter les points d’une victoire"
    },
    "wait": {
      "name": "Attentes et 8 points",
      "desc": "Garder les attentes qui font 8"
    },
    "call": {
      "name": "Quand annoncer",
      "desc": "Annoncer ou rester caché"
    },
    "pay": {
      "name": "Paiements",
      "desc": "Qui paie quoi"
    }
  }
});

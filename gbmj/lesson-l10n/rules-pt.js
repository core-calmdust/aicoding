/* 国標麻将のルールコースの訳（Português、pt）— 手で訳したもの。形は lesson-data.js の各レッスンと同じ（文の葉だけ）。lesson-data.js の l10n('pt') が重ねる。
   検査：node gbmj/tools/lesson-l10n-check.js pt（数字・牌・番の名前が英語とそろっているか）。番の名前はゲームの言語ごとの名前（i18n.js / i18n/pt.js）。 */
(window.GBLessonL10N = window.GBLessonL10N || {})['pt'] = Object.assign((window.GBLessonL10N || {})['pt'] || {}, {
  "g1": {
    "title": "O que muda em relação ao riichi",
    "point": "Fan em vez de yaku, mínimo de 8 pontos, sem riichi, dora nem furiten",
    "stages": [
      {
        "steps": [
          {
            "say": "Aqui é a Chunpeça! As peças, comprar e descartar, quatro grupos e um par: tudo como no riichi. A grande diferença: em vez de yaku há 81 “fan”. Some os pontos deles: você precisa de 8 ou mais para vencer."
          },
          {
            "say": "Do que você precisa para vencer aqui?",
            "opts": ["Pelo menos um yaku", "Fan que somem 8 pontos ou mais", "Declarar riichi"],
            "good": "Isso! 8 pontos de fan. Não há riichi nem dora: todo ponto vem dos fan.",
            "bad": "Não exatamente: você precisa de fan que somem 8 pontos ou mais.",
            "why": { "0": "Aqui não existe yaku. Você soma fan e precisa de 8 ou mais.", "2": "Aqui não existe riichi. Com 8 pontos de fan você vence, tendo chamado grupos ou não." }
          },
          {
            "say": "Também não há furiten: até uma peça que você mesmo descartou pode dar a vitória no descarte de outro. Vamos testar agora mesmo."
          },
          {
            "say": "Descarte um ［6p］ de ［3456p 6p］ e você fica pronto esperando o 3 e o 6 de Círculos. Descarte um ［6p］.",
            "good": "Agora você espera o 3 ou o 6 de Círculos. No riichi isso seria furiten: nada de vencer com o 6 que você acabou de jogar.",
            "bad": "Descarte um ［6p］ aqui: vamos testar se dá para vencer com uma peça que você jogou."
          },
          {
            "say": "Enquanto espera, mais diferenças. Não há nenhum tipo de dora; em vez disso, há 8 flores, cada uma um bônus de 1 ponto."
          },
          {
            "say": "All Chows e All Simples valem mesmo depois de chamar, e as mãos de um naipe não perdem valor abertas. Os pontos são só os fan somados: sem fu, sem dobrar."
          },
          {
            "say": "O dealer vence com uma mão de 12 pontos. Comparado a um não dealer vencendo com a mesma mão?",
            "opts": ["O dealer ganha 1,5×", "O mesmo", "O dealer ganha 2×"],
            "good": "Isso! Dealer ou não, os mesmos pontos, e ele não repete: o dealer muda a cada mão. Uma partida tem 16 mãos (aqui também 4 ou 8).",
            "bad": "Não exatamente: dealer e não dealer marcam igual.",
            "why": { "0": "No riichi é 1,5×, mas aqui todos marcam igual.", "2": "Nada de dobrar: todos marcam igual." }
          },
          {
            "say": "O jogador da direita descarta um ［6p］, a peça que você acabou de jogar. Aqui não há furiten, então você pode vencer!",
            "good": "Vitória! Aqui você pode trocar de espera à vontade.",
            "bad": "Vença aqui: até uma peça que você mesmo descartou serve."
          },
          {
            "say": "Pure Straight 16 (123-456-789 num naipe), Concealed Hand 2, All Chows 2, One Voided Suit 1: 21. Um 6 de Círculos que o riichi proibiria aqui é uma ótima vitória."
          }
        ]
      }
    ]
  },
  "g2": {
    "title": "144 peças e as flores",
    "point": "8 flores, 1 ponto cada, fora dos 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Caracteres, Círculos e Bambus de 1 a 9, mais os ventos e os dragões: 136 peças, como no riichi. Junte as 8 flores e são 144."
          },
          {
            "say": "As flores são as quatro estações e quatro plantas. Comprou uma, coloque-a virada para cima ao seu lado e compre uma reposição do fundo da muralha. As duas ao lado do seu nome são suas."
          },
          {
            "say": "As flores da mão inicial também são separadas e repostas, começando pelo dealer. Diferente das regras de Taiwan ou Hong Kong, não há “flor do próprio assento”: toda flor vale 1."
          },
          {
            "say": "Quantos pontos vale uma flor?",
            "opts": ["0", "1", "2"],
            "good": "Isso, 1 ponto cada, somado aos fan quando você vence.",
            "bad": "Não exatamente: cada flor vale 1 ponto.",
            "why": { "0": "Não é zero: ao vencer, cada flor soma 1.", "2": "Demais: toda flor vale só 1." }
          },
          {
            "say": "Você tem 4 flores e sua mão tem 6 pontos de fan. Dá para vencer?",
            "opts": ["Sim (6 + 4 = 10)", "Não (os 8 só contam fan)", "Sim, contando só 2 das flores"],
            "good": "Isso! O mínimo de 8 pontos conta só fan. As flores são um bônus quando você já pode vencer.",
            "bad": "Essa é a armadilha: os 8 contam só fan, não flores. 6 não basta.",
            "why": { "0": "Essa é a armadilha: os 8 contam só fan, não flores. 6 não basta.", "2": "Uma ou duas, tanto faz: nenhuma flor conta para os 8." }
          },
          {
            "say": "O Oeste e o Norte estão sozinhos. Descarte um, e repare na sua próxima compra.",
            "good": "Boa: primeiro a honra solta, e seus grupos ficam inteiros.",
            "bad": "Essa faz parte de um grupo. Escolha ［W］ ou ［N］."
          },
          {
            "say": "Sua vez de comprar. Veja a peça nova à direita e depois descarte a outra honra.",
            "good": "Muito bem. Sem honras: só os três naipes.",
            "bad": "Essa faz parte de um grupo. Descarte a honra que sobrou."
          },
          {
            "say": "Você tinha comprado uma flor, e a reposição do fundo da muralha era outra flor! Mais uma reposição trouxe um 5 de Bambus. Repõe-se até não sair flor. Agora são quatro flores: 4 pontos."
          }
        ]
      }
    ]
  },
  "g3": {
    "title": "Formas de vencer",
    "point": "Quatro grupos e um par, mais Seven Pairs e as mãos especiais",
    "stages": [
      {
        "steps": [
          {
            "say": "A vitória básica é como no riichi: quatro grupos (chows ou pungs) e um par, 14 peças."
          },
          {
            "say": "A primeira forma especial é Seven Pairs (24 pontos). Diferente do riichi, quatro peças iguais podem contar como dois pares, e aí soma-se também Tile Hog (2)."
          },
          {
            "say": "Thirteen Orphans: os 13 terminais e honras mais uma repetida, 88. Lesser Honors and Knitted Tiles: 14 peças soltas como ［147m 25p 369s ESWNPF］, 147/258/369 divididos pelos naipes mais honras, 12."
          },
          {
            "say": "Knitted Straight são as nove peças ［147m 258p 369s］ mais um grupo e um par, 12. O riichi não tem nada assim: dê uma olhada no guia de fan."
          },
          {
            "say": "No Seven Pairs, quatro peças iguais podem contar como dois pares?",
            "opts": ["Não, como no riichi", "Sim, e soma-se Tile Hog (2)", "Sim, mas Seven Pairs deixa de valer"],
            "good": "Isso. ［1122m 3344p 5555s 77s］ também é Seven Pairs: com Tile Hog dá 27.",
            "bad": "Não é assim: aqui quatro iguais podem contar como dois pares, e somam Tile Hog (2).",
            "why": { "0": "O riichi proíbe, mas aqui quatro iguais podem ser dois pares.", "2": "Seven Pairs mantém seus 24, e Tile Hog (2) soma por cima." }
          },
          {
            "say": "Esta mão ainda não tem par. Descarte o Leste e espere um 9 de Bambus.",
            "good": "Agora você espera só o 9 de Bambus.",
            "bad": "As outras já formam grupos. Descarte o Leste."
          },
          {
            "say": "O 9 de Bambus! Agora você tem um par. Há fan suficientes? Toque em Compra própria.",
            "good": "Vitória! Vamos ver quais fan valeram.",
            "bad": "A forma está completa: toque em Compra própria."
          },
          {
            "say": "Mixed Shifted Chows 6 (234, 345, 456 nos três naipes), Fully Concealed Hand 4, All Chows 2, Single Wait 1: 13. Com a forma completa, conte sempre os pontos."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Contando ［1111m］ como dois, você tem seis pares: a uma peça do Seven Pairs. O que você joga?",
            "good": "Isso! Agora você espera a outra peça solta. ［1111m］ conta como dois pares.",
            "bad": "Desmanchar um par afasta você do Seven Pairs. Jogue o ［7s］ ou o ［E］ soltos.",
            "why": { "1m": "Aqui ［1111m］ vale dois pares: guarde. Jogue uma peça solta." }
          },
          {
            "say": "Aí está sua peça! Vença com Seven Pairs.",
            "good": "Seven Pairs!",
            "bad": "Seven Pairs vale 24: toque em Vencer."
          },
          {
            "say": "Seven Pairs 24, Tile Hog 2 (os quatro 1 de Caracteres como dois pares): 26 com o Leste, 27 com o 7 de Bambus somando No Honors 1. Seven Pairs inclui Concealed Hand e Single Wait."
          }
        ]
      }
    ]
  },
  "g4": {
    "title": "Vencer com 8 pontos",
    "point": "Passe numa espera que vale menos de 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Sua mão ［123m 456m 78m 234s 99p］ vence com o 3, o 6 ou o 9 de Caracteres, mas os pontos são bem diferentes!"
          },
          {
            "say": "Com o 9 você completa 123-456-789 num naipe: Pure Straight, 16. Com o 3 ou o 6 não há sequência: só Concealed Hand 2, All Chows 2 e Short Straight 1 (seis seguidas): 5."
          },
          {
            "say": "Os botões Vencer e Compra própria mostram quanto vale a vitória. Abaixo de 8 pontos o botão fica laranja e pede confirmação."
          },
          {
            "say": "O jogador da esquerda descarta um 6 de Caracteres. Veja os pontos no botão: se for menos de 8, não vença: toque em Passar.",
            "good": "Muito bem! Declarar vitória com menos de 8 é vitória falsa: você paga 10 a cada um dos outros e não pode mais vencer essa mão.",
            "bad": "Seriam 5 pontos: não basta. Passe e espere o 9."
          },
          {
            "say": "Você comprou um Norte. Mesmo por compra própria, o 3 ou o 6 vale só 7 (Fully Concealed Hand 4, All Chows 2, Short Straight 1). Descarte o Norte e espere o 9.",
            "good": "Agora espere o 9.",
            "bad": "Descarte o Norte: não desmanche sua mão pronta!"
          },
          {
            "say": "O jogador da direita descarta o 9 de Caracteres! O botão mostra 20. Vença!",
            "good": "Vitória!",
            "bad": "Esta vale 20: toque em Vencer."
          },
          {
            "say": "Pure Straight 16 + Concealed Hand 2 + All Chows 2 = 20. A mesma mão pronta pode valer pontos bem diferentes: confira sempre cada espera."
          }
        ]
      }
    ]
  },
  "g5": {
    "title": "Contar os fan",
    "point": "Some os fan; pule os que já estão incluídos",
    "stages": [
      {
        "steps": [
          {
            "say": "Some todo fan que se encaixa. ［123m 123p 123s］ é Mixed Triple Chow, 8 pontos; com All Chows 2 e Concealed Hand 2 dá 8 + 2 + 2 = 12."
          },
          {
            "say": "Mas um fan que um maior sempre implica não é somado de novo. Full Flush (24) nunca soma também No Honors (1), por exemplo."
          },
          {
            "say": "Mais casos: Seven Pairs (24) inclui Concealed Hand e Single Wait; Three Concealed Pungs (16) inclui Two Concealed Pungs. O guia de fan mostra o que cada fan inclui."
          },
          {
            "say": "Você vence por compra própria sem ter chamado. Além de Fully Concealed Hand (4), soma Concealed Hand (2) e Self-Drawn (1)?",
            "opts": ["Os dois: 7", "Só Concealed Hand: 6", "Nenhum: 4"],
            "good": "Isso. Fully Concealed Hand quer dizer “sem chamar e comprando você mesmo”, então os dois já estão dentro.",
            "bad": "Não exatamente: fan incluídos em Fully Concealed Hand não são somados.",
            "why": { "0": "Demais: os dois estão incluídos em Fully Concealed Hand, então são só 4.", "1": "Concealed Hand também está incluído. Na compra própria, Fully Concealed Hand o substitui." }
          },
          {
            "say": "Pungs de Branco e Vermelho formam Two Dragon Pungs (6). Quantas vezes você soma Dragon Pung (2)?",
            "opts": ["Nenhuma", "Uma", "Duas"],
            "good": "Isso! Two Dragon Pungs é feito de dois Dragon Pungs, então eles não são somados.",
            "bad": "Dragon Pung está incluído em Two Dragon Pungs: não some.",
            "why": { "1": "Até uma vez é demais: já está dentro dos 6.", "2": "Daria 10: demais. Só os 6." }
          },
          {
            "say": "Descarte o Leste e espere o 3 de Bambus.",
            "good": "Um 3 de Bambus faz o triple chow!",
            "bad": "Descarte o Leste: o resto forma o triple chow."
          },
          {
            "say": "Aí está o 3 de Bambus! Compra própria.",
            "good": "Vitória! Vamos ver o detalhamento.",
            "bad": "Vale 16: toque em Compra própria."
          },
          {
            "say": "Mixed Triple Chow 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1 (［123p 456p］) e Edge Wait 1 (［12s］ esperando o 3): 16. Concealed Hand e Self-Drawn estão incluídos, então não somam."
          }
        ]
      }
    ]
  },
  "g10": {
    "title": "Fan pequenos de 1 e 2 pontos",
    "point": "Fan pequenos somados chegam a 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Fan de 2 pontos: All Simples (sem terminais nem honras), All Chows (quatro chows, par de números), Concealed Hand (sem chamar, vencendo com descarte), Dragon Pung, Tile Hog (quatro iguais sem fazer kong), Two Concealed Pungs e outros."
          },
          {
            "say": "Diferente do riichi, All Simples e All Chows valem mesmo depois de chamar, e All Chows aceita qualquer espera, até fechada ou única. Só um par de honras estraga."
          },
          {
            "say": "Fan de 1 ponto, primeiro os quatro padrões de chow: Pure Double Chow (o mesmo chow duas vezes), Mixed Double Chow (o mesmo chow em dois naipes), Short Straight (seis seguidas), Two Terminal Chows (123 + 789 num naipe)."
          },
          {
            "say": "［123m 123p］: o mesmo chow em dois naipes diferentes. Qual é o fan?",
            "opts": ["Pure Double Chow", "Mixed Double Chow", "Short Straight"],
            "good": "Isso! Naipes diferentes dão Mixed Double Chow (1). Com os três naipes vira Mixed Triple Chow (8).",
            "bad": "Não exatamente: o mesmo chow em naipes diferentes é Mixed Double Chow.",
            "why": { "0": "Pure Double Chow é o mesmo naipe duas vezes (［123m 123m］). Naipes diferentes dão Mixed Double Chow.", "2": "Short Straight são seis seguidas num naipe (［123m 456m］). Os mesmos números dão Mixed Double Chow." }
          },
          {
            "say": "Agora, os três padrões de espera: Edge Wait (［12s］ para o 3), Closed Wait (［13s］ para o 2), Single Wait (no par). Pung de terminais ou honras, One Voided Suit, No Honors, Self-Drawn e Melded Kong também valem 1."
          },
          {
            "say": "Você vence com um 7 de Círculos tendo ［89p］. Que fan de 1 ponto você ganha?",
            "opts": ["Closed Wait", "Single Wait", "Edge Wait"],
            "good": "Isso: 89 esperando o 7 também é a forma da ponta: Edge Wait, como 12 esperando o 3.",
            "bad": "Não exatamente: esperar com as duas peças da ponta é Edge Wait.",
            "why": { "0": "Closed Wait é a espera do meio, como ［79p］ para o 8. ［89p］ para o 7 é a forma da ponta: Edge Wait.", "1": "Single Wait é esperar uma peça para o par. ［89p］ para o 7 é Edge Wait." }
          },
          {
            "say": "Esta mão está cheia de fan pequenos. Descarte o Norte solto e espere o 4 ou o 7 de Bambus.",
            "good": "Pronto numa espera dupla. O 4 e o 7 de Bambus valem 8: Concealed Hand, All Chows, All Simples e os dois double chows.",
            "bad": "Essa peça faz parte de um grupo. Descarte o Norte solto."
          },
          {
            "say": "O jogador da direita descarta um ［7s］. O botão mostra 8. Vença!",
            "good": "Vitória!",
            "bad": "São exatamente 8: toque em Vencer."
          },
          {
            "say": "Concealed Hand 2, All Chows 2, All Simples 2, Pure Double Chow 1 (［234m 234m］) e Mixed Double Chow 1 (［234m 234p］): exatamente 8 só com fan pequenos."
          }
        ]
      }
    ]
  },
  "g11": {
    "title": "Chicken Hand e a armadilha do 1 ponto",
    "point": "Sem fan vale 8; um único fan de 1 ponto não vence",
    "stages": [
      {
        "steps": [
          {
            "say": "Uma mão sem nenhum fan é Chicken Hand e vale 8. Por mais simples que seja, zero fan quer dizer que você vence com 8: o jeito mais fácil de passar do mínimo."
          },
          {
            "say": "A armadilha: se aparecer exatamente um fan de 1 ponto, deixa de ser Chicken Hand: só 1 ponto, e você não vence."
          },
          {
            "say": "Uma mão aberta marca só One Voided Suit (1). Dá para vencer?",
            "opts": ["Sim (Chicken Hand, 8)", "Não (só 1 ponto)", "Sim, por compra própria"],
            "good": "Isso. Com qualquer fan não há Chicken Hand, e 1 ponto não vence.",
            "bad": "Não exatamente: um fan de 1 ponto anula Chicken Hand.",
            "why": { "0": "Chicken Hand exige zero fan. Com One Voided Suit é só 1.", "2": "Por compra própria, Self-Drawn soma 1: 2 pontos. Ainda bem longe de 8." }
          },
          {
            "say": "Você fez pung de ［888p］ e espera o 5 ou o 8 de Bambus. Quanto vale cada um?"
          },
          {
            "say": "O jogador da esquerda descarta um ［5s］. Veja os pontos do botão e decida.",
            "good": "Boa decisão! Com o 5 você tem ［567s 567s］, Pure Double Chow 1: só 1 ponto, e nada de Chicken Hand.",
            "bad": "O 5 dá só Pure Double Chow (1). Passe aqui."
          },
          {
            "say": "Você não precisa do ［1p］ que comprou. Descarte e espere o 8 de Bambus.",
            "good": "Agora espere o 8.",
            "bad": "Não desmanche sua mão pronta: descarte o ［1p］ que comprou."
          },
          {
            "say": "O jogador da direita descarta um ［8s］! Com o 8 não há nenhum fan: Chicken Hand, 8. Vença!",
            "good": "Vitória!",
            "bad": "O botão mostra 8: toque em Vencer."
          },
          {
            "say": "Nenhum fan: Chicken Hand, 8. Na mesma espera, o 5 de Bambus com seu fan de 1 ponto não podia vencer. Uma reviravolta bem do mahjong chinês."
          }
        ]
      }
    ]
  },
  "g6": {
    "title": "Fan que você vai usar muito",
    "point": "Chegue a 8 com Half Flush, Mixed Triple Chow, All Pungs",
    "stages": [
      {
        "steps": [
          {
            "say": "Os principais fan que chegam a 8. 8 pontos: Mixed Triple Chow (o mesmo chow em 3 naipes), Mixed Straight (123/456/789 nos naipes), Chicken Hand e outros. 6 pontos: Half Flush, All Pungs, Mixed Shifted Chows, All Types, Two Dragon Pungs, Melded Hand."
          },
          {
            "say": "Um fan de 6 pontos mais um de 2 (Concealed Hand, Dragon Pung, All Simples…) dá 8. Neste capítulo você vai vencer de verdade com Half Flush, Mixed Triple Chow e All Pungs."
          },
          {
            "say": "Qual destes é um fan de 6 pontos?",
            "opts": ["Mixed Triple Chow", "Half Flush", "Full Flush"],
            "good": "Isso! Half Flush vale 6: mais um de 2 dá 8.",
            "bad": "Não exatamente: o de 6 pontos é Half Flush.",
            "why": { "0": "Mixed Triple Chow vale 8: basta sozinho.", "2": "Full Flush vale 24: um naipe só, bem maior." }
          },
          {
            "say": "Quase tudo Caracteres e honras. Mirando Half Flush, o que sai primeiro?",
            "good": "Isso! Os Círculos não entram num Half Flush. O Branco solto ainda pode virar Dragon Pung.",
            "bad": "Half Flush é Caracteres mais honras. Jogue primeiro os Círculos.",
            "why": { "P": "［P］ é uma honra, então cabe no Half Flush: mais um dá Dragon Pung. Jogue um Círculo.", "E": "［EE］ é um par valioso. Jogue os Círculos que não servem." }
          },
          {
            "say": "Um Branco: agora ［PP］! Jogue o outro Círculo e você espera o Leste ou o Branco.",
            "good": "Pronto! De qualquer jeito, Half Flush 6 + Concealed Hand 2 já dá 8 ou mais.",
            "bad": "Caracteres e honras são o Half Flush. Jogue o último Círculo."
          },
          {
            "say": "O jogador da direita descarta um ［P］! Vença.",
            "good": "Vitória!",
            "bad": "Half Flush dá 8 ou mais: toque em Vencer."
          },
          {
            "say": "Half Flush 6, Dragon Pung 2, Concealed Hand 2, Two Terminal Chows 1 (［123m 789m］): 11. “6 + um de 2”: o caminho mais comum para passar de 8."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Você tem ［567］ em Caracteres e em Círculos. Para manter um fan de 8 pontos, o que joga?",
            "good": "Isso! Guarde ［57s］ e espere o 6 de Bambus: 567 nos três naipes é Mixed Triple Chow, 8.",
            "bad": "Guarde ［57s］ para o triple chow. Jogue o ［8s］.",
            "why": { "5s": "Jogando o ［5s］, você espera o 6 ou o 9 de Bambus (8 peças), mas o triple chow some: 5 pontos, sem vitória.", "2s": "Jogando o ［2s］, você também espera o 6 ou o 9 de Bambus, mas por só 5–6 pontos. 8 pontos valem mais que uma espera larga.", "7s": "Jogar o ［7s］ quebra o triple chow. Jogue o ［8s］ e guarde ［57s］." }
          },
          {
            "say": "O jogador da direita descarta um ［6s］! Vença.",
            "good": "Vitória!",
            "bad": "Mixed Triple Chow: toque em Vencer."
          },
          {
            "say": "Mixed Triple Chow 8, Concealed Hand 2, All Chows 2, Short Straight 1 (［234s 567s］), Closed Wait 1: 14. Menos peças, mas uma espera que dá 8."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "O jogador da esquerda descarta um ［C］. Sua mão é só pungs e pares: o que você faz?",
            "good": "Pung! All Pungs mantém seus 6 mesmo com a mão aberta, e o pung de Vermelho soma Dragon Pung 2: 8 à vista.",
            "bad": "Aqui faça pung: All Pungs 6 + Dragon Pung 2 dá 8 mesmo aberto."
          },
          {
            "say": "Depois de chamar, você descarta uma. Qual peça é inútil?",
            "good": "Pronto no 8 de Círculos ou no 9 de Bambus.",
            "bad": "Pungs e pares formam All Pungs. Jogue o ［N］ solto."
          },
          {
            "say": "O jogador da direita descarta um ［8p］! Vença.",
            "good": "Vitória!",
            "bad": "All Pungs: toque em Vencer."
          },
          {
            "say": "All Pungs 6, Dragon Pung 2, Two Concealed Pungs 2 (［555m 222s］): 10. Mãos de pungs mantêm os pontos mesmo abertas, então o pung as acelera."
          }
        ]
      }
    ]
  },
  "g12": {
    "title": "Vento da rodada e vento do assento",
    "point": "Um pung de vento vale 2 se for o da rodada ou o do assento",
    "stages": [
      {
        "steps": [
          {
            "say": "Os pungs de vento dependem de dois ventos. O “Sul” no alto à esquerda é o vento da rodada; o “Oeste” na sua placa é o seu vento do assento."
          },
          {
            "say": "Um pung do vento da rodada vale 2, do seu vento do assento 2, e os dois se coincidirem. Qualquer outro pung de vento vale só 1 (pung de terminais ou honras). Pungs de dragão valem sempre 2."
          },
          {
            "say": "O vento da rodada avança Leste → Sul → Oeste → Norte a cada quatro mãos. O dealer é Leste, à direita dele Sul, em frente Oeste, à esquerda Norte; e como o dealer muda a cada mão, seu vento do assento também."
          },
          {
            "say": "Rodada Sul, você é Oeste. Quanto vale um pung de ［SSS］?",
            "opts": ["Prevalent Wind, 2", "Seat Wind, 2", "Pung de terminais ou honras, 1"],
            "good": "Isso! O Sul é o vento da rodada: Prevalent Wind.",
            "bad": "Não exatamente: o Sul é o vento da rodada: Prevalent Wind, 2.",
            "why": { "1": "Seu vento do assento é Oeste. O Sul é o vento da rodada: Prevalent Wind.", "2": "O Sul é o vento da rodada, então é Prevalent Wind (2), não o de 1 ponto." }
          },
          {
            "say": "Mesma mão: quanto vale um pung de ［EEE］?",
            "opts": ["Prevalent Wind, 2", "Pung de terminais ou honras, 1", "Seat Wind, 2"],
            "good": "Isso. O Leste não é nem o vento da rodada nem o seu: só 1.",
            "bad": "Não exatamente: aqui o Leste é só um pung de 1 ponto.",
            "why": { "0": "O vento da rodada é Sul. Numa rodada Leste seria, mas agora não.", "2": "Seu vento do assento é Oeste. O Leste é o do dealer." }
          },
          {
            "say": "Você fez chow de ［234m］ e espera o Leste ou o Oeste. O jogador da esquerda descarta um ［E］. Veja o botão e decida.",
            "good": "Exato. O Leste é só um pung de 1 ponto: com Mixed Shifted Chows 6, vencer com descarte dá 7 (por compra própria, Self-Drawn daria 8).",
            "bad": "Aqui o Leste não é nenhum dos seus ventos, então só 1: 7 com os chows escalonados. Não basta."
          },
          {
            "say": "Você não precisa do ［9m］. Descarte e espere o Oeste.",
            "good": "Agora espere o Oeste.",
            "bad": "Não desmanche sua mão pronta: descarte o ［9m］."
          },
          {
            "say": "O jogador da direita descarta um ［W］! O Oeste é seu vento do assento: o botão mostra 8. Vença!",
            "good": "Vitória!",
            "bad": "Seat Wind dá 8: toque em Vencer."
          },
          {
            "say": "Mixed Shifted Chows 6 (［234m 345p 456s］) + Seat Wind 2 = 8. Na mesma espera, o Leste dava 7 e o Oeste 8. Conte sempre os ventos pela rodada e pelo assento atuais."
          }
        ]
      }
    ]
  },
  "g7": {
    "title": "Chow, pung e kong",
    "point": "Chame só se os 8 pontos continuarem à vista",
    "stages": [
      {
        "steps": [
          {
            "say": "Chamar funciona como no riichi: chow só do jogador à sua esquerda, pung e kong de qualquer um. Pung tem prioridade sobre chow."
          },
          {
            "say": "Cuidado: chamar faz perder Concealed Hand (2) e Fully Concealed Hand (4). Antes de chamar, pergunte: ainda dá para fazer 8?"
          },
          {
            "say": "O jogador da esquerda descarta um ［2m］. Dá para fazer pung, mas numa mão cheia de Bambus e Dragões Verdes, um pung de Caracteres ajuda a chegar a 8?",
            "good": "Boa decisão! Um pung de Caracteres mata o Half Flush e não deixa nenhum 8 à vista. Esse ［22m］ vai ser descartado.",
            "bad": "Fazer pung de Caracteres faz perder o Half Flush: sobrariam só fan de 1 ponto. Passe aqui."
          },
          {
            "say": "Você comprou um 4 de Bambus, e os Bambus se encaixam bem. Para fazer 8 pontos, o que joga?",
            "good": "Boa. Agora espere um Dragão Verde.",
            "bad": "Bambus e o Verde formam o Half Flush. Descarte um ［2m］.",
            "why": { "F": "［FF］ vira Dragon Pung se você fizer pung: guarde. Jogue um Caractere.", "1s": "Os Bambus são o próprio naipe da mão. Enquanto o ［2m］ ficar, não há Half Flush.", "5s": "O ［5s］ também cabe no naipe. Jogue o Caractere que não serve." }
          },
          {
            "say": "O jogador da esquerda descarta um ［F］. Faça pung: só Bambus e honras dão Half Flush 6 + Dragon Pung 2, 8 à vista. Pung!",
            "good": "Pung! Um pung de Dragões Verdes.",
            "bad": "Aqui faça pung: Half Flush 6 + Dragon Pung 2 dá 8."
          },
          {
            "say": "Depois de chamar, você descarta uma. Jogue o último Caractere e você fica pronto.",
            "good": "Pronto! No 2 ou no 5 de Bambus: Half Flush 6, Dragon Pung 2, Two Terminal Chows 1: 9.",
            "bad": "Guarde os Bambus. Descarte o ［2m］ e você fica pronto."
          },
          {
            "say": "Kong são quatro iguais: kong exposto com um descarte, kong oculto com as suas quatro, ou kong completado sobre um pung. Depois de um kong você compra do fundo da muralha e então descarta."
          },
          {
            "say": "Você fez pung de ［555p］ e depois comprou o quarto ［5p］ e o juntou. Que kong é esse?",
            "opts": ["Kong oculto", "Kong completado", "Kong exposto com um descarte"],
            "good": "Isso! Juntar a um pung é kong completado. Vale como kong exposto (1), e outros podem roubá-lo: próximo capítulo.",
            "bad": "Não exatamente: juntar a um pung é kong completado.",
            "why": { "0": "Kong oculto são quatro peças todas compradas por você. Juntar a um pung é kong completado.", "2": "Kong exposto junta um descarte a três peças da mão. Juntar sua própria compra a um pung é kong completado." }
          },
          {
            "say": "Você comprou o quarto Dragão Verde! Junte ao seu pung ［FFF］: toque em Completar kong.",
            "good": "Kong! Soma 1 como um kong exposto, e você continua pronto. A reposição vem do fundo.",
            "bad": "Aqui complete o kong. Jogar o Verde quebra seu Dragon Pung; o kong soma 1 e mantém você pronto."
          },
          {
            "say": "A reposição é um Norte. O que você joga para continuar pronto?",
            "good": "Isso! Ainda esperando o 2 ou o 5 de Bambus; agora Half Flush 6, Dragon Pung 2, Melded Kong 1, Two Terminal Chows 1: 10.",
            "bad": "Os Bambus formam sua espera. Jogue o ［N］ inútil."
          }
        ]
      }
    ]
  },
  "g13": {
    "title": "Kongs e a vitória na reposição",
    "point": "Kong oculto 2; vencer na reposição vale 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Kongs também pontuam: Melded Kong 1, Concealed Kong 2. Dois dão Two Melded Kongs 4 ou Two Concealed Kongs 8; três valem 32, quatro 88."
          },
          {
            "say": "Quanto vale um kong oculto?",
            "opts": ["1", "2", "4"],
            "good": "Isso, 2: mais que um kong exposto, porque você o formou sozinho.",
            "bad": "Não exatamente: um kong oculto vale 2.",
            "why": { "0": "1 é um kong exposto. Um kong oculto vale 2.", "2": "4 são dois kongs expostos. Um kong oculto vale 2." }
          },
          {
            "say": "Vencer por compra própria com a peça de reposição de um kong é Out with Replacement Tile: 8! E vencer com a peça que outro junta a um pung é Robbing the Kong, 8 (não vale com kong oculto)."
          },
          {
            "say": "Você espera o ［5p］. Outro jogador junta o quarto ［5p］ ao pung ［555p］ dele. O que acontece?",
            "opts": ["Dá para vencer com ela: Robbing the Kong, 8", "Não dá para vencer com peça de kong", "Dá para vencer, mas sem fan extra"],
            "good": "Isso! Você pode vencer com a peça juntada: Robbing the Kong, 8, e o kong nem acontece.",
            "bad": "Não exatamente: com a peça juntada se vence por Robbing the Kong, 8.",
            "why": { "1": "Dá para vencer com a peça juntada: isso é Robbing the Kong, 8.", "2": "Há fan, sim: vencer com a peça juntada é Robbing the Kong, 8." }
          },
          {
            "say": "Você tem quatro 5 de Bambus e espera só o 9. Toque no botão Kong oculto.",
            "good": "Kong! Agora a reposição do fundo da muralha.",
            "bad": "Aqui faça kong: um kong oculto vale 2, e a peça de reposição é mais uma chance de vencer."
          },
          {
            "say": "A reposição é o 9 de Bambus: sua espera única! Compra própria!",
            "good": "Out with Replacement Tile!",
            "bad": "Vale 16: toque em Compra própria."
          },
          {
            "say": "Out with Replacement Tile 8, Fully Concealed Hand 4, Concealed Kong 2, No Honors 1, Single Wait 1: 16. Um kong também é uma chance de vencer na reposição."
          }
        ]
      }
    ]
  },
  "g14": {
    "title": "O fim da muralha e Last Tile",
    "point": "Last Tile Draw / Claim 8, Last Tile 4",
    "stages": [
      {
        "steps": [
          {
            "say": "A última peça da muralha tem seus próprios fan: vencer comprando-a, Last Tile Draw, 8; vencer com o último descarte, Last Tile Claim, 8. Muito mais que o haitei de 1 han do riichi."
          },
          {
            "say": "O jogador que comprou a última peça descarta, e você vence com ela. Qual fan?",
            "opts": ["Last Tile Draw, 8", "Last Tile Claim, 8", "Last Tile, 4"],
            "good": "Isso! Vencer com o último descarte é Last Tile Claim.",
            "bad": "Não exatamente: vencer com o último descarte é Last Tile Claim.",
            "why": { "0": "Last Tile Draw é quando você mesmo a compra. Com descarte é Last Tile Claim.", "2": "Last Tile é sobre a quarta cópia, não sobre o fim da muralha. Aqui é Last Tile Claim." }
          },
          {
            "say": "Mais um: Last Tile, 4. Vale quando as outras três cópias da sua peça da vitória já estão visíveis em descartes ou grupos abertos: você vence com a última."
          },
          {
            "say": "Você espera o 5 de Círculos com ［46p］ e vence com o último. Quando vale Last Tile?",
            "opts": ["Dois nos descartes, um na sua mão", "Só um nos descartes", "Dois nos descartes, um no pung de alguém"],
            "good": "Isso. Descartes e pung mostram as outras três: Last Tile, 4.",
            "bad": "Não exatamente: as outras três precisam estar visíveis em descartes ou grupos abertos.",
            "why": { "0": "Uma peça da sua própria mão não conta como visível. Você precisa de três em descartes ou grupos.", "1": "Uma visível não basta: as outras três precisam estar à vista." }
          },
          {
            "say": "A muralha está vazia: o ［6s］ que você acabou de comprar era a última peça."
          },
          {
            "say": "O ［6s］ completa sua mão. Uma compra própria normal daria só 7, mas é a última peça, então vale Last Tile Draw. Compra própria!",
            "good": "Last Tile Draw!",
            "bad": "O botão mostra 15: toque em Compra própria."
          },
          {
            "say": "Last Tile Draw 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1: 15. Uma mão de 7 pontos que normalmente não vence, vence na última peça. Fique de olho na muralha."
          }
        ]
      }
    ]
  },
  "g8": {
    "title": "Pagamentos e colocação",
    "point": "Base 8 mais os fan; nada é pago no empate",
    "stages": [
      {
        "steps": [
          {
            "say": "O vencedor recebe uma base de 8 de cada um dos outros três. Além disso, com descarte quem descartou paga os pontos de fan; na compra própria os três pagam (as flores somam aos fan)."
          },
          {
            "say": "Você vence uma mão de 12 pontos com o descarte do jogador da direita. Quanto ele paga?",
            "opts": ["12", "20", "36"],
            "good": "Isso! 12 + 8 = 20. Os outros dois pagam 8 cada, então você recebe 36 no total.",
            "bad": "Não exatamente: quem descarta paga os fan mais a base de 8.",
            "why": { "0": "Não só os fan: some a base de 8, dá 20.", "2": "36 é o que os três pagam juntos. O da direita paga 12 + 8 = 20." }
          },
          {
            "say": "Você vence por compra própria uma mão de 10 pontos. Quanto paga cada um dos outros?",
            "opts": ["8", "10", "18"],
            "good": "Isso, os três pagam 10 + 8 = 18: 54 no total!",
            "bad": "Não exatamente: na compra própria todos pagam fan + 8.",
            "why": { "0": "8 é só a base. Na compra própria some os 10: 18.", "1": "Só os 10 não bastam: some a base de 8, dá 18." }
          },
          {
            "say": "O jogador da frente vence uma mão de 16 pontos com o descarte do jogador da esquerda. Quanto você paga?",
            "opts": ["0", "8", "24"],
            "good": "Isso! Até quem não descartou paga a base de 8.",
            "bad": "Não exatamente: você paga a base de 8 mesmo sem ter descartado.",
            "why": { "0": "Diferente do riichi, todos pagam a base de 8.", "2": "O da esquerda, que descartou, paga 16 + 8 = 24. Você paga só 8." }
          },
          {
            "say": "Se vários jogadores vencem com a mesma peça, só vence o primeiro na ordem depois de quem descartou: o próximo jogador, depois o da frente, depois o anterior."
          },
          {
            "say": "E se você declarar vitória com menos de 8 pontos?",
            "opts": ["Nada acontece", "Você paga 10 a cada um dos outros", "A mão termina em empate"],
            "good": "Isso: vitória falsa custa 30. Você não pode mais vencer essa mão, mas o jogo continua.",
            "bad": "Não exatamente: é vitória falsa, e você paga 10 a cada um dos outros.",
            "why": { "0": "Há penalidade: 10 a cada um dos outros, 30 no total.", "2": "A mão continua. Quem declarou paga 10 a cada um e só não pode mais vencê-la." }
          },
          {
            "say": "Quando a muralha acaba, não há pagamento por não estar pronto: nenhuma pontuação muda, e não há marcadores nem depósitos."
          },
          {
            "say": "As pontuações começam em 0 e podem ficar negativas. Depois da última mão, as colocações dão 4, 2, 1 e 0 pontos de mesa. Torneios tratam empates de jeitos diferentes; neste jogo, pontuação igual leva os mesmos pontos de colocação."
          },
          {
            "say": "Uma mão termina em empate e só você não estava pronto. Quanto você paga?",
            "opts": ["0", "1 a cada um", "8 a cada um"],
            "good": "Exato. No empate ninguém paga.",
            "bad": "Não exatamente: não há pagamento por não estar pronto, então 0.",
            "why": { "1": "O pagamento do riichi por não estar pronto não existe aqui: 0.", "2": "8 é a base de uma vitória. No empate ninguém paga." }
          }
        ]
      }
    ]
  },
  "g9": {
    "title": "Encare uma mão de verdade",
    "point": "Planeje seus 8 pontos e vença",
    "stages": [
      {
        "steps": [
          {
            "say": "Para terminar, jogue uma mão inteira. O Treinador no alto à direita mostra o fan a mirar e quanto falta para ficar pronto."
          },
          {
            "say": "Você já tem ［123m 456p 789s］: 123, 456, 789 nos três naipes: Mixed Straight, 8 pontos! Agora forme mais um grupo e um par com ［4p 66p］."
          },
          {
            "say": "Descarte uma das honras de que você não precisa, ［W N］.",
            "good": "Boa.",
            "bad": "Guarde as peças da sequência. Descarte ［W］ ou ［N］."
          },
          {
            "say": "Você comprou um 3 de Círculos: agora ［3p 4p］. Descarte a outra honra e você fica pronto.",
            "good": "Você espera o 2, o 4 ou o 5 de Círculos. O 2 ou o 5 mantém a sequência: 12. O 4 quebra ［456p］: só 3. Confira o botão antes de vencer.",
            "bad": "［3p 4p］ formam sua espera. Descarte a honra que sobrou."
          },
          {
            "say": "O jogador da direita descarta um ［4p］. Veja o botão e decida.",
            "good": "Boa decisão! O 4 quebra ［456p］: só 3 pontos. Você evitou uma vitória falsa.",
            "bad": "O 4 quebra a sequência: 3 pontos. Passe e espere o 2 ou o 5 de Círculos."
          },
          {
            "say": "Um 2 de Círculos! O botão mostra 12. Vença!",
            "good": "Vitória!",
            "bad": "Mixed Straight, 8 ou mais: vença!"
          },
          {
            "say": "Mixed Straight 8, Concealed Hand 2, All Chows 2: 12. Você terminou o curso de regras! Pratique como mirar nos fan nas lições."
          }
        ]
      }
    ]
  },
  "_cats": {
    "plan": {
      "name": "Mirar nos fan",
      "desc": "Escolha o fan de 8 pontos que combina com a mão"
    },
    "eff": {
      "name": "Montar a mão",
      "desc": "Ficar pronto mais rápido"
    },
    "count": {
      "name": "Contar pontos",
      "desc": "Contar os pontos de uma vitória"
    },
    "wait": {
      "name": "Esperas e 8 pontos",
      "desc": "Manter esperas que valem 8"
    },
    "call": {
      "name": "Quando chamar",
      "desc": "Chamar ou continuar fechado"
    },
    "pay": {
      "name": "Pagamentos",
      "desc": "Quem paga o quê"
    }
  }
});

/* 国標麻将のルールコースの訳（Español、es）— 手で訳したもの。形は lesson-data.js の各レッスンと同じ（文の葉だけ）。lesson-data.js の l10n('es') が重ねる。
   検査：node gbmj/tools/lesson-l10n-check.js es（数字・牌・番の名前が英語とそろっているか）。番の名前はゲームの言語ごとの名前（i18n.js / i18n/es.js）。 */
(window.GBLessonL10N = window.GBLessonL10N || {})['es'] = Object.assign((window.GBLessonL10N || {})['es'] || {}, {
  "g1": {
    "title": "En qué se diferencia del riichi",
    "point": "Fan en lugar de yaku, mínimo de 8 puntos, sin riichi, dora ni furiten",
    "stages": [
      {
        "steps": [
          {
            "say": "¡Soy Fichachún! Las fichas, robar y descartar, y cuatro combinaciones más una pareja: todo es como en el riichi. La gran diferencia: en vez de yaku hay 81 «fan». Suma sus puntos: necesitas 8 o más para ganar."
          },
          {
            "say": "¿Qué necesitas para ganar aquí?",
            "opts": ["Al menos un yaku", "Fan que sumen 8 puntos o más", "Declarar riichi"],
            "good": "¡Exacto! 8 puntos de fan. No hay riichi ni dora: todos los puntos salen de los fan.",
            "bad": "No exactamente: necesitas fan que sumen 8 puntos o más.",
            "why": { "0": "Aquí no hay yaku. En su lugar sumas fan, y necesitas 8 o más.", "2": "Aquí no hay riichi. Con 8 puntos de fan puedes ganar, hayas reclamado o no." }
          },
          {
            "say": "Tampoco hay furiten: puedes ganar con el descarte de otro incluso con una ficha que tú mismo descartaste. Probémoslo ahora mismo."
          },
          {
            "say": "Descarta un ［6p］ de ［3456p 6p］ y tendrás la mano lista, esperando el 3 y el 6 de Círculos. Descarta un ［6p］.",
            "good": "Ahora esperas el 3 o el 6 de Círculos. En riichi esto sería furiten: no podrías ganar con el 6 que acabas de tirar.",
            "bad": "Aquí descarta un ［6p］: vamos a comprobar si puedes ganar con una ficha que tiraste."
          },
          {
            "say": "Mientras esperas, más diferencias. No hay ningún tipo de dora; en cambio hay 8 flores, cada una un bonus de 1 punto."
          },
          {
            "say": "All Chows y All Simples cuentan aunque hayas reclamado, y las manos de un solo palo no pierden valor al abrirse. Los puntos son solo fan sumados: sin fu ni dobles."
          },
          {
            "say": "El repartidor gana con una mano de 12 puntos. ¿Comparado con un no repartidor que gana con la misma mano?",
            "opts": ["El repartidor recibe 1,5×", "Lo mismo", "El repartidor recibe 2×"],
            "good": "¡Correcto! Repartidor o no, los mismos puntos, y no repite: el reparto rota cada mano. Una partida son 16 manos (aquí también 4 u 8).",
            "bad": "No exactamente: repartidor y no repartidor puntúan igual.",
            "why": { "0": "En riichi es 1,5×, pero aquí todos puntúan igual.", "2": "No se dobla: todos puntúan igual." }
          },
          {
            "say": "El jugador de la derecha descarta un ［6p］, la ficha que acabas de tirar. Aquí no hay furiten, ¡así que puedes ganar!",
            "good": "¡Ganaste! Aquí puedes cambiar de espera libremente.",
            "bad": "Aquí gana: incluso una ficha que descartaste tú puede darte la victoria."
          },
          {
            "say": "Pure Straight 16 (123-456-789 de un palo), Concealed Hand 2, All Chows 2, One Voided Suit 1: 21. Un 6 de Círculos que el riichi prohibiría aquí es una victoria perfecta."
          }
        ]
      }
    ]
  },
  "g2": {
    "title": "144 fichas y las flores",
    "point": "8 flores, 1 punto cada una, fuera del mínimo de 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Caracteres, Círculos y Bambúes del 1 al 9, más los vientos y los dragones: 136 fichas, como en el riichi. Añade las 8 flores y tienes 144."
          },
          {
            "say": "Las flores son las cuatro estaciones y cuatro plantas. Si robas una, la pones boca arriba a tu lado y robas una de reposición del final de la muralla. Las dos junto a tu nombre son tuyas."
          },
          {
            "say": "Las flores de tu mano inicial también se apartan y se reponen, empezando por el repartidor. A diferencia de las reglas de Taiwán o Hong Kong, no hay «flor del propio asiento»: todas valen 1."
          },
          {
            "say": "¿Cuántos puntos vale una flor?",
            "opts": ["0", "1", "2"],
            "good": "Sí, 1 punto cada una, que se suma a los fan cuando ganas.",
            "bad": "No exactamente: cada flor vale 1 punto.",
            "why": { "0": "No es cero: cuando ganas, cada flor suma 1.", "2": "Demasiado: cada flor vale solo 1." }
          },
          {
            "say": "Tienes 4 flores y tu mano tiene 6 puntos de fan. ¿Puedes ganar?",
            "opts": ["Sí (6 + 4 = 10)", "No (el 8 solo cuenta fan)", "Sí, contando solo 2 de las flores"],
            "good": "¡Correcto! El mínimo de 8 puntos solo cuenta fan. Las flores son un extra cuando ya puedes ganar.",
            "bad": "Esa es la trampa: el 8 solo cuenta fan, no flores. Con 6 no basta.",
            "why": { "0": "Esa es la trampa: el 8 solo cuenta fan, no flores. Con 6 no basta.", "2": "Una o dos da igual: ninguna flor cuenta para el 8." }
          },
          {
            "say": "El Oeste y el Norte están sueltos. Descarta uno, y fíjate en tu próximo robo.",
            "good": "Bien: primero el honor suelto, y tus combinaciones quedan enteras.",
            "bad": "Esa forma parte de una combinación. Elige ［W］ o ［N］."
          },
          {
            "say": "Te toca robar. Mira la ficha nueva a la derecha y luego descarta el otro honor.",
            "good": "Muy bien. Sin honores: solo quedan los tres palos.",
            "bad": "Esa forma parte de una combinación. Descarta el honor que queda."
          },
          {
            "say": "Robaste una flor, ¡y su reposición del final de la muralla fue otra flor! Una reposición más trajo un 5 de Bambúes. Se repone hasta que no salga flor. Ahora tienes cuatro flores: 4 puntos."
          }
        ]
      }
    ]
  },
  "g3": {
    "title": "Formas de ganar",
    "point": "Cuatro combinaciones y una pareja, más Seven Pairs y las manos especiales",
    "stages": [
      {
        "steps": [
          {
            "say": "La victoria básica es como en el riichi: cuatro combinaciones (chows o pungs) y una pareja, 14 fichas."
          },
          {
            "say": "La primera forma especial es Seven Pairs (24 puntos). A diferencia del riichi, cuatro fichas iguales pueden contar como dos parejas, y entonces se suma también Tile Hog (2)."
          },
          {
            "say": "Thirteen Orphans: los 13 terminales y honores más uno repetido, 88. Lesser Honors and Knitted Tiles: 14 fichas sueltas como ［147m 25p 369s ESWNPF］, 147/258/369 repartidos entre los palos más honores, 12."
          },
          {
            "say": "Knitted Straight son las nueve fichas ［147m 258p 369s］ más una combinación y una pareja, 12. El riichi no tiene nada parecido: échales un vistazo en la guía de fan."
          },
          {
            "say": "En Seven Pairs, ¿cuatro fichas iguales pueden contar como dos parejas?",
            "opts": ["No, igual que en riichi", "Sí, y se suma Tile Hog (2)", "Sí, pero Seven Pairs deja de puntuar"],
            "good": "Correcto. ［1122m 3344p 5555s 77s］ también es Seven Pairs: con Tile Hog suma 27.",
            "bad": "No es así: aquí cuatro iguales está bien, y suma Tile Hog (2).",
            "why": { "0": "El riichi lo prohíbe, pero aquí cuatro iguales pueden ser dos parejas.", "2": "Seven Pairs mantiene sus 24, y Tile Hog (2) se suma encima." }
          },
          {
            "say": "Esta mano aún no tiene pareja. Descarta el Este y espera un 9 de Bambúes.",
            "good": "Ahora esperas solo el 9 de Bambúes.",
            "bad": "Las demás ya forman combinaciones. Descarta el Este."
          },
          {
            "say": "¡El 9 de Bambúes! Ya tienes pareja. ¿Hay fan suficientes? Pulsa Autorrobo.",
            "good": "¡Victoria! Veamos qué fan ha puntuado.",
            "bad": "La forma está completa: pulsa Autorrobo."
          },
          {
            "say": "Mixed Shifted Chows 6 (234, 345, 456 en los tres palos), Fully Concealed Hand 4, All Chows 2, Single Wait 1: 13. Cuando la forma esté completa, cuenta siempre los puntos."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Contando ［1111m］ como dos, tienes seis parejas: te falta una ficha para Seven Pairs. ¿Qué tiras?",
            "good": "¡Correcto! Ahora esperas la otra ficha suelta. ［1111m］ cuenta como dos parejas.",
            "bad": "Romper una pareja te aleja de Seven Pairs. Tira el ［7s］ o el ［E］ sueltos.",
            "why": { "1m": "Aquí ［1111m］ vale dos parejas: guárdalo. Tira una ficha suelta." }
          },
          {
            "say": "¡Ahí está tu ficha! Gana con Seven Pairs.",
            "good": "¡Seven Pairs!",
            "bad": "Seven Pairs vale 24: pulsa Ganar."
          },
          {
            "say": "Seven Pairs 24, Tile Hog 2 (los cuatro 1 de Caracteres como dos parejas): 26 con el Este, 27 con el 7 de Bambúes sumando No Honors 1. Seven Pairs incluye Concealed Hand y Single Wait."
          }
        ]
      }
    ]
  },
  "g4": {
    "title": "Ganar con 8 puntos",
    "point": "Pasa de una espera que valga menos de 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Tu mano ［123m 456m 78m 234s 99p］ puede ganar con el 3, 6 o 9 de Caracteres, ¡pero los puntos son muy distintos!"
          },
          {
            "say": "Con el 9 completas 123-456-789 de un palo: Pure Straight, 16. Con el 3 o el 6 no hay escalera: solo Concealed Hand 2, All Chows 2 y Short Straight 1 (seis seguidas): 5."
          },
          {
            "say": "Los botones Ganar y Autorrobo muestran cuánto vale la victoria. Por debajo de 8 puntos el botón se vuelve naranja y te pide confirmar."
          },
          {
            "say": "El jugador de la izquierda descarta un 6 de Caracteres. Mira los puntos del botón: si es menos de 8, no ganes: pulsa Pasar.",
            "good": "¡Muy bien! Declarar una victoria con menos de 8 es una victoria falsa: pagas 10 a cada rival y ya no puedes ganar esa mano.",
            "bad": "Serían 5 puntos: no basta. Pasa y espera el 9."
          },
          {
            "say": "Robaste un Norte. Incluso con autorrobo, el 3 o el 6 solo valen 7 (Fully Concealed Hand 4, All Chows 2, Short Straight 1). Descarta el Norte y espera el 9.",
            "good": "Ahora espera el 9.",
            "bad": "Descarta el Norte: ¡no rompas tu mano lista!"
          },
          {
            "say": "¡El jugador de la derecha descarta el 9 de Caracteres! El botón marca 20. ¡Gana!",
            "good": "¡Victoria!",
            "bad": "Esta vale 20: pulsa Ganar."
          },
          {
            "say": "Pure Straight 16 + Concealed Hand 2 + All Chows 2 = 20. La misma mano lista puede valer puntos muy distintos: revisa siempre cada espera."
          }
        ]
      }
    ]
  },
  "g5": {
    "title": "Contar los fan",
    "point": "Suma los fan; omite los que ya están implícitos",
    "stages": [
      {
        "steps": [
          {
            "say": "Suma todos los fan que encajen. ［123m 123p 123s］ es Mixed Triple Chow, 8 puntos; con All Chows 2 y Concealed Hand 2 son 8 + 2 + 2 = 12."
          },
          {
            "say": "Pero un fan que otro mayor siempre implica no se vuelve a sumar. Por ejemplo, Full Flush (24) nunca suma también No Honors (1)."
          },
          {
            "say": "Más casos: Seven Pairs (24) incluye Concealed Hand y Single Wait; Three Concealed Pungs (16) incluye Two Concealed Pungs. La guía de fan indica qué incluye cada fan."
          },
          {
            "say": "Ganas por autorrobo sin haber reclamado. Además de Fully Concealed Hand (4), ¿sumas Concealed Hand (2) y Self-Drawn (1)?",
            "opts": ["Sumo ambos: 7", "Solo Concealed Hand: 6", "Ninguno: 4"],
            "good": "Correcto. Fully Concealed Hand significa «sin reclamar y robando tú», así que ambos ya están dentro.",
            "bad": "No exactamente: los fan incluidos en Fully Concealed Hand no se suman.",
            "why": { "0": "Demasiados: los dos están incluidos en Fully Concealed Hand, así que son solo 4.", "1": "Concealed Hand también está incluido. Con autorrobo, Fully Concealed Hand lo sustituye." }
          },
          {
            "say": "Pungs de Blanco y Rojo forman Two Dragon Pungs (6). ¿Cuántas veces sumas Dragon Pung (2)?",
            "opts": ["Ninguna", "Una", "Dos"],
            "good": "¡Correcto! Two Dragon Pungs está hecho de dos Dragon Pungs, así que no se suman.",
            "bad": "Dragon Pung está incluido en Two Dragon Pungs: no lo sumes.",
            "why": { "1": "Incluso una vez es demasiado: ya está dentro de los 6.", "2": "Eso daría 10: demasiado. Solo los 6." }
          },
          {
            "say": "Descarta el Este y espera el 3 de Bambúes.",
            "good": "¡Un 3 de Bambúes forma el triple chow!",
            "bad": "Descarta el Este: el resto forma el triple chow."
          },
          {
            "say": "¡Ahí está el 3 de Bambúes! Autorrobo.",
            "good": "¡Victoria! Veamos el desglose.",
            "bad": "Vale 16: pulsa Autorrobo."
          },
          {
            "say": "Mixed Triple Chow 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1 (［123p 456p］) y Edge Wait 1 (［12s］ esperando el 3): 16. Concealed Hand y Self-Drawn están incluidos, así que no se suman."
          }
        ]
      }
    ]
  },
  "g10": {
    "title": "Fan pequeños de 1 y 2 puntos",
    "point": "Los fan pequeños suman hasta 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Fan de 2 puntos: All Simples (sin terminales ni honores), All Chows (cuatro chows, pareja de números), Concealed Hand (sin reclamar, ganando con descarte), Dragon Pung, Tile Hog (cuatro iguales sin formar kong), Two Concealed Pungs y más."
          },
          {
            "say": "A diferencia del riichi, All Simples y All Chows cuentan aunque reclames, y All Chows admite cualquier espera, también cerrada o simple. Solo lo estropea una pareja de honores."
          },
          {
            "say": "Fan de 1 punto, primero los cuatro patrones de chows: Pure Double Chow (el mismo chow dos veces), Mixed Double Chow (el mismo chow en dos palos), Short Straight (seis seguidas), Two Terminal Chows (123 + 789 de un palo)."
          },
          {
            "say": "［123m 123p］: el mismo chow en dos palos distintos. ¿Qué fan es?",
            "opts": ["Pure Double Chow", "Mixed Double Chow", "Short Straight"],
            "good": "¡Correcto! Palos distintos dan Mixed Double Chow (1). Con los tres palos crece hasta Mixed Triple Chow (8).",
            "bad": "No exactamente: el mismo chow en palos distintos es Mixed Double Chow.",
            "why": { "0": "Pure Double Chow es el mismo palo dos veces (［123m 123m］). Palos distintos dan Mixed Double Chow.", "2": "Short Straight son seis seguidas de un palo (［123m 456m］). Los mismos números dan Mixed Double Chow." }
          },
          {
            "say": "Ahora, los tres patrones de espera: Edge Wait (［12s］ para el 3), Closed Wait (［13s］ para el 2), Single Wait (a la pareja). Pung de terminales u honores, One Voided Suit, No Honors, Self-Drawn y Melded Kong también valen 1."
          },
          {
            "say": "Ganas con un 7 de Círculos teniendo ［89p］. ¿Qué fan de 1 punto obtienes?",
            "opts": ["Closed Wait", "Single Wait", "Edge Wait"],
            "good": "Sí: 89 esperando el 7 también es la forma del borde: Edge Wait, como 12 esperando el 3.",
            "bad": "No exactamente: esperar con las dos fichas del borde es Edge Wait.",
            "why": { "0": "Closed Wait es la espera del medio, como ［79p］ para el 8. ［89p］ para el 7 es la forma del borde: Edge Wait.", "1": "Single Wait es esperar una ficha para la pareja. ［89p］ para el 7 es Edge Wait." }
          },
          {
            "say": "Esta mano está llena de fan pequeños. Descarta el Norte suelto y espera el 4 o el 7 de Bambúes.",
            "good": "Mano lista con espera doble. El 4 y el 7 de Bambúes valen 8: Concealed Hand, All Chows, All Simples y los dos double chows.",
            "bad": "Esa ficha forma parte de una combinación. Descarta el Norte suelto."
          },
          {
            "say": "El jugador de la derecha descarta un ［7s］. El botón marca 8. ¡Gana!",
            "good": "¡Victoria!",
            "bad": "Son justo 8: pulsa Ganar."
          },
          {
            "say": "Concealed Hand 2, All Chows 2, All Simples 2, Pure Double Chow 1 (［234m 234m］) y Mixed Double Chow 1 (［234m 234p］): justo 8 solo con fan pequeños."
          }
        ]
      }
    ]
  },
  "g11": {
    "title": "Chicken Hand y la trampa del 1 punto",
    "point": "Sin fan vale 8; un solo fan de 1 punto no puede ganar",
    "stages": [
      {
        "steps": [
          {
            "say": "Una mano sin ningún fan es Chicken Hand y vale 8. Por sencilla que sea, cero fan significa que puedes ganar con 8: la forma más fácil de superar el mínimo."
          },
          {
            "say": "La trampa: si aparece exactamente un fan de 1 punto, ya no es Chicken Hand: solo 1 punto, y no puedes ganar."
          },
          {
            "say": "Una mano abierta solo puntúa One Voided Suit (1). ¿Puedes ganar?",
            "opts": ["Sí (Chicken Hand, 8)", "No (solo 1 punto)", "Sí, por autorrobo"],
            "good": "Correcto. Con cualquier fan ya no hay Chicken Hand, y con 1 punto no se gana.",
            "bad": "No exactamente: un fan de 1 punto anula Chicken Hand.",
            "why": { "0": "Chicken Hand exige cero fan. Con One Voided Suit es solo 1.", "2": "Por autorrobo, Self-Drawn suma 1: 2 puntos. Muy lejos de 8." }
          },
          {
            "say": "Has hecho pung de ［888p］ y esperas el 5 o el 8 de Bambúes. ¿Cuánto vale cada uno?"
          },
          {
            "say": "El jugador de la izquierda descarta un ［5s］. Mira los puntos del botón y decide.",
            "good": "¡Bien visto! Con el 5 tienes ［567s 567s］, Pure Double Chow 1: solo 1 punto, y sin Chicken Hand.",
            "bad": "El 5 solo da Pure Double Chow (1). Aquí pasa."
          },
          {
            "say": "No necesitas el ［1p］ que robaste. Descártalo y espera el 8 de Bambúes.",
            "good": "Ahora espera el 8.",
            "bad": "No rompas tu mano lista: descarta el ［1p］ que robaste."
          },
          {
            "say": "¡El jugador de la derecha descarta un ［8s］! Con el 8 no hay ningún fan: Chicken Hand, 8. ¡Gana!",
            "good": "¡Victoria!",
            "bad": "El botón marca 8: pulsa Ganar."
          },
          {
            "say": "Ningún fan: Chicken Hand, 8. Con la misma espera, el 5 de Bambúes con su fan de 1 punto no podía ganar. Un giro muy del mahjong chino."
          }
        ]
      }
    ]
  },
  "g6": {
    "title": "Fan que usarás mucho",
    "point": "Llega a 8 con Half Flush, Mixed Triple Chow y All Pungs",
    "stages": [
      {
        "steps": [
          {
            "say": "Los principales fan que llegan a 8. 8 puntos: Mixed Triple Chow (el mismo chow en 3 palos), Mixed Straight (123/456/789 en palos distintos), Chicken Hand y más. 6 puntos: Half Flush, All Pungs, Mixed Shifted Chows, All Types, Two Dragon Pungs, Melded Hand."
          },
          {
            "say": "Un fan de 6 puntos más uno de 2 (Concealed Hand, Dragon Pung, All Simples…) da 8. En este capítulo ganarás de verdad con Half Flush, Mixed Triple Chow y All Pungs."
          },
          {
            "say": "¿Cuál de estos es un fan de 6 puntos?",
            "opts": ["Mixed Triple Chow", "Half Flush", "Full Flush"],
            "good": "¡Correcto! Half Flush vale 6: uno más de 2 puntos da 8.",
            "bad": "No exactamente: el de 6 puntos es Half Flush.",
            "why": { "0": "Mixed Triple Chow vale 8: basta por sí solo.", "2": "Full Flush vale 24: un solo palo, mucho más grande." }
          },
          {
            "say": "Casi todo Caracteres y honores. Buscando Half Flush, ¿qué tiras primero?",
            "good": "¡Correcto! Los Círculos no caben en un Half Flush. El Blanco suelto aún puede ser un Dragon Pung.",
            "bad": "Half Flush es Caracteres más honores. Tira primero los Círculos.",
            "why": { "P": "［P］ es un honor, así que encaja en el Half Flush: uno más da Dragon Pung. Tira un Círculo.", "E": "［EE］ es una pareja valiosa. Tira los Círculos que no te sirven." }
          },
          {
            "say": "Un Blanco: ¡ahora ［PP］! Tira el otro Círculo y esperarás el Este o el Blanco.",
            "good": "¡Mano lista! En cualquier caso, Half Flush 6 + Concealed Hand 2 ya da 8 o más.",
            "bad": "Los Caracteres y los honores son el Half Flush. Tira el último Círculo."
          },
          {
            "say": "¡El jugador de la derecha descarta un ［P］! Gana.",
            "good": "¡Victoria!",
            "bad": "Half Flush da 8 o más: pulsa Ganar."
          },
          {
            "say": "Half Flush 6, Dragon Pung 2, Concealed Hand 2, Two Terminal Chows 1 (［123m 789m］): 11. «6 + uno de 2»: el camino más común para pasar de 8."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Tienes ［567］ en Caracteres y en Círculos. Para conservar un fan de 8 puntos, ¿qué tiras?",
            "good": "¡Correcto! Guarda ［57s］ y espera el 6 de Bambúes: 567 en los tres palos es Mixed Triple Chow, 8.",
            "bad": "Guarda ［57s］ para el triple chow. Tira el ［8s］.",
            "why": { "5s": "Si tiras el ［5s］, esperas el 6 o el 9 de Bambúes (8 fichas), pero el triple chow desaparece: 5 puntos, sin victoria.", "2s": "Si tiras el ［2s］, también esperas el 6 o el 9 de Bambúes, pero por solo 5–6 puntos. 8 puntos valen más que una espera amplia.", "7s": "Tirar el ［7s］ rompe el triple chow. Tira el ［8s］ y guarda ［57s］." }
          },
          {
            "say": "¡El jugador de la derecha descarta un ［6s］! Gana.",
            "good": "¡Victoria!",
            "bad": "Mixed Triple Chow: pulsa Ganar."
          },
          {
            "say": "Mixed Triple Chow 8, Concealed Hand 2, All Chows 2, Short Straight 1 (［234s 567s］), Closed Wait 1: 14. Menos fichas, pero una espera que da 8."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "El jugador de la izquierda descarta un ［C］. Tu mano es todo pungs y parejas: ¿qué haces?",
            "good": "¡Pung! All Pungs mantiene sus 6 al abrirse, y el pung de Rojo suma Dragon Pung 2: 8 a la vista.",
            "bad": "Aquí haz pung: All Pungs 6 + Dragon Pung 2 da 8 aunque abras."
          },
          {
            "say": "Tras reclamar descartas una. ¿Qué ficha no sirve?",
            "good": "Mano lista: 8 de Círculos o 9 de Bambúes.",
            "bad": "Los pungs y las parejas forman All Pungs. Tira el ［N］ suelto."
          },
          {
            "say": "¡El jugador de la derecha descarta un ［8p］! Gana.",
            "good": "¡Victoria!",
            "bad": "All Pungs: pulsa Ganar."
          },
          {
            "say": "All Pungs 6, Dragon Pung 2, Two Concealed Pungs 2 (［555m 222s］): 10. Las manos de pungs conservan sus puntos al abrirse, así que el pung las acelera."
          }
        ]
      }
    ]
  },
  "g12": {
    "title": "Viento de ronda y de asiento",
    "point": "Un pung de viento vale 2 si es el de la ronda o el tuyo",
    "stages": [
      {
        "steps": [
          {
            "say": "Los pungs de viento dependen de dos vientos. El «Sur» arriba a la izquierda es el viento de ronda; el «Oeste» de tu placa es tu viento de asiento."
          },
          {
            "say": "Un pung del viento de ronda vale 2, del de tu asiento 2, y ambos si coinciden. Cualquier otro pung de viento vale solo 1 (pung de terminales u honores). Los pungs de dragón valen siempre 2."
          },
          {
            "say": "El viento de ronda avanza Este → Sur → Oeste → Norte cada cuatro manos. El repartidor es Este, su derecha es Sur, enfrente Oeste e izquierda Norte; y como el reparto rota cada mano, tu viento de asiento también."
          },
          {
            "say": "Ronda Sur, tú eres Oeste. ¿Qué puntúa un pung de ［SSS］?",
            "opts": ["Prevalent Wind, 2", "Seat Wind, 2", "Pung de terminales u honores, 1"],
            "good": "¡Correcto! El Sur es el viento de la ronda: Prevalent Wind.",
            "bad": "No exactamente: el Sur es el viento de ronda: Prevalent Wind, 2.",
            "why": { "1": "Tu viento de asiento es Oeste. El Sur es el de la ronda: Prevalent Wind.", "2": "El Sur es el viento de ronda, así que es Prevalent Wind (2), no el de 1 punto." }
          },
          {
            "say": "Misma mano: ¿qué puntúa un pung de ［EEE］?",
            "opts": ["Prevalent Wind, 2", "Pung de terminales u honores, 1", "Seat Wind, 2"],
            "good": "Sí. El Este no es ni el de la ronda ni el de tu asiento: solo 1.",
            "bad": "No exactamente: aquí el Este es solo un pung de 1 punto.",
            "why": { "0": "El viento de ronda es Sur. En una ronda Este lo sería, pero ahora no.", "2": "Tu viento de asiento es Oeste. El Este es el del repartidor." }
          },
          {
            "say": "Has hecho chow de ［234m］ y esperas el Este o el Oeste. El jugador de la izquierda descarta un ［E］. Mira el botón y decide.",
            "good": "Exacto. El Este es solo un pung de 1 punto: con Mixed Shifted Chows 6, ganar con descarte da 7 (con autorrobo, Self-Drawn daría 8).",
            "bad": "Aquí el Este no es ninguno de tus vientos, así que solo 1: 7 con los chows escalonados. No basta."
          },
          {
            "say": "No necesitas el ［9m］. Descártalo y espera el Oeste.",
            "good": "Ahora espera el Oeste.",
            "bad": "No rompas tu mano lista: descarta el ［9m］."
          },
          {
            "say": "¡El jugador de la derecha descarta un ［W］! El Oeste es tu viento de asiento: el botón marca 8. ¡Gana!",
            "good": "¡Victoria!",
            "bad": "Seat Wind da 8: pulsa Ganar."
          },
          {
            "say": "Mixed Shifted Chows 6 (［234m 345p 456s］) + Seat Wind 2 = 8. Con la misma espera, el Este daba 7 y el Oeste 8. Cuenta siempre los vientos según la ronda y el asiento actuales."
          }
        ]
      }
    ]
  },
  "g7": {
    "title": "Chow, pung y kong",
    "point": "Reclama solo si aún ves los 8 puntos",
    "stages": [
      {
        "steps": [
          {
            "say": "Reclamar funciona como en el riichi: chow solo del jugador de tu izquierda, pung y kong de cualquiera. El pung tiene prioridad sobre el chow."
          },
          {
            "say": "Cuidado: al reclamar pierdes Concealed Hand (2) y Fully Concealed Hand (4). Antes de reclamar, pregúntate: ¿aún puedo llegar a 8?"
          },
          {
            "say": "El jugador de la izquierda descarta un ［2m］. Podrías hacer pung, pero en una mano llena de Bambúes y Dragones Verdes, ¿un pung de Caracteres ayuda a llegar a 8?",
            "good": "¡Bien visto! Un pung de Caracteres arruina el Half Flush y no deja ningún 8 a la vista. Ese ［22m］ acabará descartado.",
            "bad": "Hacer pung de Caracteres te hace perder el Half Flush: solo quedarían fan de 1 punto. Aquí pasa."
          },
          {
            "say": "Robaste un 4 de Bambúes y los Bambúes encajan bien. Para llegar a 8 puntos, ¿qué tiras?",
            "good": "Bien. Ahora espera un Dragón Verde.",
            "bad": "Los Bambúes y el Verde forman el Half Flush. Descarta un ［2m］.",
            "why": { "F": "［FF］ se convierte en Dragon Pung si haces pung: guárdalo. Tira un Carácter.", "1s": "Los Bambúes son el propio color. Mientras quede el ［2m］, no hay Half Flush.", "5s": "El ［5s］ también encaja en el color. Tira el Carácter que no te sirve." }
          },
          {
            "say": "El jugador de la izquierda descarta un ［F］. Haz pung: solo Bambúes y honores dan Half Flush 6 + Dragon Pung 2, 8 a la vista. ¡Pung!",
            "good": "¡Pung! Un pung de Dragones Verdes.",
            "bad": "Aquí haz pung: Half Flush 6 + Dragon Pung 2 da 8."
          },
          {
            "say": "Tras reclamar descartas una. Tira el último Carácter y tendrás la mano lista.",
            "good": "¡Mano lista! Con el 2 o el 5 de Bambúes: Half Flush 6, Dragon Pung 2, Two Terminal Chows 1: 9.",
            "bad": "Guarda los Bambúes. Descarta el ［2m］ y tendrás la mano lista."
          },
          {
            "say": "Un kong son cuatro iguales: kong expuesto con un descarte, kong oculto con tus cuatro, o kong ampliado sobre un pung. Tras un kong robas del final de la muralla y luego descartas."
          },
          {
            "say": "Hiciste pung de ［555p］ y luego robaste tú el cuarto ［5p］ y lo añadiste. ¿Qué kong es?",
            "opts": ["Kong oculto", "Kong ampliado", "Kong expuesto con un descarte"],
            "good": "¡Correcto! Añadir a un pung es un kong ampliado. Puntúa como un kong expuesto (1), y otros pueden robarlo: próximo capítulo.",
            "bad": "No exactamente: añadir a un pung es un kong ampliado.",
            "why": { "0": "Un kong oculto son cuatro fichas robadas todas por ti. Añadir a un pung es un kong ampliado.", "2": "Un kong expuesto suma un descarte a tres de tu mano. Añadir tu propio robo a un pung es un kong ampliado." }
          },
          {
            "say": "¡Robaste el cuarto Dragón Verde! Añádelo a tu pung ［FFF］: pulsa Ampliar a kong.",
            "good": "¡Kong! Suma 1 como un kong expuesto y tu mano sigue lista. La reposición viene del final.",
            "bad": "Aquí amplía a kong. Tirar el Verde rompe tu Dragon Pung; el kong suma 1 y tu mano sigue lista."
          },
          {
            "say": "La reposición es un Norte. ¿Qué tiras para que tu mano siga lista?",
            "good": "¡Correcto! Sigues esperando el 2 o el 5 de Bambúes; ahora Half Flush 6, Dragon Pung 2, Melded Kong 1, Two Terminal Chows 1: 10.",
            "bad": "Los Bambúes forman tu espera. Tira el ［N］ inútil."
          }
        ]
      }
    ]
  },
  "g13": {
    "title": "Kongs y la victoria con reposición",
    "point": "Kong oculto 2; ganar con la reposición vale 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Los kongs también puntúan: Melded Kong 1, Concealed Kong 2. Dos dan Two Melded Kongs 4 o Two Concealed Kongs 8; tres valen 32 y cuatro 88."
          },
          {
            "say": "¿Cuánto vale un kong oculto?",
            "opts": ["1", "2", "4"],
            "good": "Sí, 2: más que un kong expuesto, porque lo formaste tú.",
            "bad": "No exactamente: un kong oculto vale 2.",
            "why": { "0": "1 es un kong expuesto. Un kong oculto vale 2.", "2": "4 son dos kongs expuestos. Un kong oculto vale 2." }
          },
          {
            "say": "Ganar por autorrobo con la ficha de reposición de un kong es Out with Replacement Tile: ¡8! Y ganar con la ficha que otro añade a un pung es Robbing the Kong, 8 (no se puede con un kong oculto)."
          },
          {
            "say": "Esperas el ［5p］. Otro jugador añade el cuarto ［5p］ a su pung ［555p］. ¿Qué pasa?",
            "opts": ["Puedes ganar con ella: Robbing the Kong, 8", "No se gana con ficha de kong", "Puedes ganar, pero sin fan extra"],
            "good": "¡Correcto! Puedes ganar con la ficha añadida: Robbing the Kong, 8, y el kong nunca llega a hacerse.",
            "bad": "No exactamente: con la ficha añadida se gana por Robbing the Kong, 8.",
            "why": { "1": "Con la ficha añadida se puede ganar: eso es Robbing the Kong, 8.", "2": "Sí hay fan: ganar con la ficha añadida es Robbing the Kong, 8." }
          },
          {
            "say": "Tienes cuatro 5 de Bambúes y esperas solo el 9. Pulsa el botón Kong oculto.",
            "good": "¡Kong! Ahora la reposición del final de la muralla.",
            "bad": "Aquí haz kong: un kong oculto vale 2, y la ficha de reposición es otra oportunidad de ganar."
          },
          {
            "say": "La reposición es el 9 de Bambúes: ¡tu espera simple! ¡Autorrobo!",
            "good": "¡Out with Replacement Tile!",
            "bad": "Vale 16: pulsa Autorrobo."
          },
          {
            "say": "Out with Replacement Tile 8, Fully Concealed Hand 4, Concealed Kong 2, No Honors 1, Single Wait 1: 16. Un kong también es una ocasión de ganar con la reposición."
          }
        ]
      }
    ]
  },
  "g14": {
    "title": "El final de la muralla y Last Tile",
    "point": "Last Tile Draw / Claim 8, Last Tile 4",
    "stages": [
      {
        "steps": [
          {
            "say": "La última ficha de la muralla tiene sus propios fan: ganar robándola, Last Tile Draw, 8; ganar con el último descarte, Last Tile Claim, 8. Mucho más que el haitei de 1 han del riichi."
          },
          {
            "say": "El jugador que robó la última ficha descarta y tú ganas con ella. ¿Qué fan es?",
            "opts": ["Last Tile Draw, 8", "Last Tile Claim, 8", "Last Tile, 4"],
            "good": "¡Correcto! Ganar con el último descarte es Last Tile Claim.",
            "bad": "No exactamente: ganar con el último descarte es Last Tile Claim.",
            "why": { "0": "Last Tile Draw es cuando la robas tú. Con descarte es Last Tile Claim.", "2": "Last Tile trata de la cuarta copia, no del final de la muralla. Esto es Last Tile Claim." }
          },
          {
            "say": "Uno más: Last Tile, 4. Puntúa cuando las otras tres copias de tu ficha ganadora ya están a la vista en descartes o combinaciones expuestas: ganas con la última."
          },
          {
            "say": "Esperas el 5 de Círculos con ［46p］ y ganas con el último. ¿Cuándo cuenta Last Tile?",
            "opts": ["Dos en los descartes, uno en tu mano", "Solo uno en los descartes", "Dos en los descartes, uno en el pung de alguien"],
            "good": "Correcto. Los descartes y el pung muestran las otras tres: Last Tile, 4.",
            "bad": "No exactamente: las otras tres deben verse en descartes o combinaciones expuestas.",
            "why": { "0": "Una ficha de tu propia mano no cuenta como visible. Necesitas tres en descartes o combinaciones.", "1": "Una visible no basta: las otras tres deben estar a la vista." }
          },
          {
            "say": "La muralla está vacía: el ［6s］ que acabas de robar era la última ficha."
          },
          {
            "say": "El ［6s］ completa tu mano. Un autorrobo normal daría solo 7, pero es la última ficha, así que vale Last Tile Draw. ¡Autorrobo!",
            "good": "¡Last Tile Draw!",
            "bad": "El botón marca 15: pulsa Autorrobo."
          },
          {
            "say": "Last Tile Draw 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1: 15. Una mano de 7 puntos que normalmente no puede ganar sí puede con la última ficha. No pierdas de vista la muralla."
          }
        ]
      }
    ]
  },
  "g8": {
    "title": "Pagos y clasificación",
    "point": "Base 8 más los fan; nada se paga en una mano nula",
    "stages": [
      {
        "steps": [
          {
            "say": "El ganador recibe una base de 8 de cada uno de los otros tres. Además, con descarte quien descartó paga los puntos de fan; con autorrobo los pagan los tres (las flores se suman a los fan)."
          },
          {
            "say": "Ganas una mano de 12 puntos con el descarte del jugador de la derecha. ¿Cuánto paga?",
            "opts": ["12", "20", "36"],
            "good": "¡Correcto! 12 + 8 = 20. Los otros dos pagan 8 cada uno, así que recibes 36 en total.",
            "bad": "No exactamente: quien descarta paga los fan más la base de 8.",
            "why": { "0": "No solo los fan: suma la base de 8: 20.", "2": "36 es lo que pagan los tres juntos. El de la derecha paga 12 + 8 = 20." }
          },
          {
            "say": "Ganas por autorrobo una mano de 10 puntos. ¿Cuánto paga cada rival?",
            "opts": ["8", "10", "18"],
            "good": "Sí, los tres pagan 10 + 8 = 18: ¡54 en total!",
            "bad": "No exactamente: con autorrobo todos pagan fan + 8.",
            "why": { "0": "8 es solo la base. Con autorrobo suma los 10: 18.", "1": "Los 10 solos no bastan: suma la base de 8: 18." }
          },
          {
            "say": "El jugador de enfrente gana una mano de 16 puntos con el descarte del de la izquierda. ¿Cuánto pagas tú?",
            "opts": ["0", "8", "24"],
            "good": "¡Correcto! Incluso quien no descartó paga la base de 8.",
            "bad": "No exactamente: pagas la base de 8 aunque no hayas descartado.",
            "why": { "0": "A diferencia del riichi, todos pagan la base de 8.", "2": "El de la izquierda, que descartó, paga 16 + 8 = 24. Tú pagas solo 8." }
          },
          {
            "say": "Si varios jugadores ganan con la misma ficha, solo gana el primero en el turno tras quien descartó: el siguiente jugador, luego el de enfrente, luego el anterior."
          },
          {
            "say": "¿Y si declaras una victoria con menos de 8 puntos?",
            "opts": ["No pasa nada", "Pagas 10 a cada uno de los demás", "La mano queda nula"],
            "good": "Correcto: una victoria falsa cuesta 30. Ya no puedes ganar esa mano, pero el juego sigue.",
            "bad": "No exactamente: es una victoria falsa y pagas 10 a cada uno de los demás.",
            "why": { "0": "Hay penalización: 10 a cada uno de los demás, 30 en total.", "2": "La mano sigue. Quien declaró paga 10 a cada uno y simplemente ya no puede ganarla." }
          },
          {
            "say": "Cuando se acaba la muralla, no hay pagos por no tener la mano lista: la puntuación de nadie cambia, y no hay contadores ni depósitos."
          },
          {
            "say": "Las puntuaciones empiezan en 0 y pueden ser negativas. Tras la última mano, los puestos dan 4, 2, 1 y 0 puntos de mesa. Los torneos tratan los empates de formas distintas; en este juego, a igual puntuación, los mismos puntos de puesto."
          },
          {
            "say": "Una mano queda nula y solo tú no tenías la mano lista. ¿Cuánto pagas?",
            "opts": ["0", "1 a cada uno", "8 a cada uno"],
            "good": "Exacto. En una mano nula nadie paga.",
            "bad": "No exactamente: no hay pagos por no tener la mano lista, así que 0.",
            "why": { "1": "El pago del riichi por no tener la mano lista no existe aquí: 0.", "2": "8 es la base de una victoria. En una mano nula nadie paga." }
          }
        ]
      }
    ]
  },
  "g9": {
    "title": "Prueba una mano real",
    "point": "Planea tus 8 puntos y gana",
    "stages": [
      {
        "steps": [
          {
            "say": "Para terminar, juega una mano entera. El Entrenador de arriba a la derecha muestra el fan al que apuntar y cuánto te falta para tener la mano lista."
          },
          {
            "say": "Ya tienes ［123m 456p 789s］: 123, 456, 789 en los tres palos: ¡Mixed Straight, 8 puntos! Ahora forma una combinación más y una pareja con ［4p 66p］."
          },
          {
            "say": "Descarta uno de los honores que no necesitas, ［W N］.",
            "good": "Bien.",
            "bad": "Guarda las fichas de la escalera. Descarta ［W］ o ［N］."
          },
          {
            "say": "Robaste un 3 de Círculos: ahora ［3p 4p］. Descarta el otro honor y tendrás la mano lista.",
            "good": "Esperas el 2, 4 o 5 de Círculos. El 2 o el 5 mantienen la escalera: 12. El 4 rompe ［456p］: solo 3. Mira el botón antes de ganar.",
            "bad": "［3p 4p］ forman tu espera. Descarta el honor que queda."
          },
          {
            "say": "El jugador de la derecha descarta un ［4p］. Mira el botón y decide.",
            "good": "¡Bien visto! El 4 rompe ［456p］: solo 3 puntos. Te libraste de una victoria falsa.",
            "bad": "El 4 rompe la escalera: 3 puntos. Pasa y espera el 2 o el 5 de Círculos."
          },
          {
            "say": "¡Un 2 de Círculos! El botón marca 12. ¡Gana!",
            "good": "¡Victoria!",
            "bad": "Mixed Straight, 8 o más: ¡gana!"
          },
          {
            "say": "Mixed Straight 8, Concealed Hand 2, All Chows 2: 12. ¡Has terminado el curso de reglas! Practica cómo apuntar a los fan en las lecciones."
          }
        ]
      }
    ]
  },
  "_cats": {
    "plan": {
      "name": "Apuntar a los fan",
      "desc": "Elige el fan de 8 puntos que le va a tu mano"
    },
    "eff": {
      "name": "Construir la mano",
      "desc": "Llega antes a tener la mano lista"
    },
    "count": {
      "name": "Contar puntos",
      "desc": "Cuenta los puntos de una victoria"
    },
    "wait": {
      "name": "Esperas y 8 puntos",
      "desc": "Conserva esperas que lleguen a 8"
    },
    "call": {
      "name": "Cuándo reclamar",
      "desc": "Reclamar o seguir oculta"
    },
    "pay": {
      "name": "Pagos",
      "desc": "Quién paga qué"
    }
  }
});

/* PENGUIN SLIDER — the cabinet's printed parts: the marquee, the two instruction cards beside the screen, the side art
   and the control panel overlay. Illustrated (cab/art.js), set in print fonts, in the player's language. app.js hands
   these to Cab (js/cabinet3d.js) and calls Cab.redraw() when the fonts and pictures have arrived or the language changes.
   The print set is a winter poster: a polar dusk with the aurora over the ice canyon, the avalanche pouring in behind,
   panels framed in a knitted band like Pino's scarf, and the price on a lift ticket. claude/bitbox-penguin-spec.md §8. */
(function () {
'use strict';
const A = window.PENGUIN_ART;
/* ---------------- words (14 languages; the cast's names and the controls come from the game's i18n.js) ---------------- */
const TX = {
  ja: { tag: 'うしろから雪崩！　海までいっきに滑りおりろ！', how: 'あそびかた', s1: '← → で曲がって魚をとろう。続けてとると得点が倍々、魚メーターもたまる！', s2: 'クレバスは手前で A でジャンプ。ジャンプ台なら、空中でもう一度 A で宙返り！', s3: '雪崩に追いつかれたらアウト。↑ で加速、B のダッシュで引きはなせ！', ctl: '操作', tip: 'ダッシュは魚メーターを使う。魚をとれば、またたまる！', play: '1プレイ', cast: 'コロニーのなかま', pinoT: 'コロニーいちばんの寝ぼすけ', pinoQ: 'いちばん速いおなかは、ぼくだ！', nordaT: 'コロニーの長老', nordaQ: '魚で力をつけて、クレバスは跳びこえるんだよ', kaiT: '見張り番のアホウドリ', kaiQ: '雪崩だ！　止まるな、ピーノ！', slope: 'コースにあるもの', kFish: '魚', dFish: 'メーターがたまる', kGold: '金の魚', dGold: '大きな得点', kSeal: 'アザラシ', dSeal: '高くはねる', kKick: 'ジャンプ台', dKick: '宙返りのチャンス', kCrev: 'クレバス', dCrev: 'A で跳ぶ', kRock: '岩', dRock: 'よけよう', kWal: 'セイウチ', dWal: 'よけよう', kBall: '雪玉', dBall: 'よけよう', sc: '得点', fishS: '魚（続けてとると最大×10）', goldS: '金の魚（最大×10）', sealS: 'アザラシではねる', cpS: 'チェックポイント', gapS: '雪崩とのへだたり（1mごと）', bAll: 'コースの魚を全部とった', kRiv: 'ほかのペンギン', dRiv: 'ぶつかると減速', placeS: 'レースで1位', bNo: 'ノーミス', ext: '10万点ごとにペンギンが1羽ふえる！' },
  en: { tag: 'The avalanche is right behind you! Slide all the way to the sea!', how: 'HOW TO PLAY', s1: 'Steer with ← → and grab the fish. Catch them in a row to multiply the points and fill the fish meter!', s2: 'Jump crevasses with A just before the edge. Off a ramp, press A again in the air to flip!', s3: 'If the avalanche catches you, you’re out. Hold ↑ to tuck, and dash with B to pull away!', ctl: 'CONTROLS', tip: 'A dash uses the fish meter. Grab more fish to fill it again!', play: '1 PLAY', cast: 'THE COLONY', pinoT: 'The sleepiest penguin in the colony', pinoQ: 'Fastest belly in the colony? That’s me!', nordaT: 'Elder of the colony', nordaQ: 'Fish for strength, and jump every crevasse.', kaiT: 'The albatross on lookout', kaiQ: 'AVALANCHE! Don’t stop, Pino!', slope: 'ON THE SLOPE', kFish: 'Fish', dFish: 'Fills the meter', kGold: 'Golden fish', dGold: 'Big points', kSeal: 'Seal', dSeal: 'Bounces high', kKick: 'Ramp', dKick: 'Time to flip', kCrev: 'Crevasse', dCrev: 'Jump with A', kRock: 'Rock', dRock: 'Steer clear', kWal: 'Walrus', dWal: 'Steer clear', kBall: 'Snowball', dBall: 'Steer clear', sc: 'SCORE', fishS: 'Fish (in a row, up to ×10)', goldS: 'Golden fish (up to ×10)', sealS: 'Seal bounce', cpS: 'Checkpoint', gapS: 'Lead on the avalanche (per metre)', bAll: 'Every fish on the course', kRiv: 'RIVALS', dRiv: 'bumps slow you', placeS: '1st place in the race', bNo: 'No misses', ext: 'An extra penguin every 100,000 points!' },
  zh: { tag: '雪崩就在身后！一口气滑到大海！', how: '玩法', s1: '用 ← → 转向吃鱼。连续吃到得分翻倍，鱼能量也会增加！', s2: '冰裂缝要在边缘前按 A 跳过去。在跳台上，空中再按 A 就能空翻！', s3: '被雪崩追上就出局。按住 ↑ 加速，用 B 冲刺甩开它！', ctl: '操作', tip: '冲刺会消耗鱼能量。多吃鱼就能再攒满！', play: '1局', cast: '企鹅群的伙伴', pinoT: '企鹅群里最爱睡懒觉的', pinoQ: '最快的肚皮，就是我！', nordaT: '企鹅群的长老', nordaQ: '吃鱼长力气，冰裂缝要跳过去哦', kaiT: '负责瞭望的信天翁', kaiQ: '雪崩来了！别停下，皮诺！', slope: '赛道上的东西', kFish: '鱼', dFish: '增加能量', kGold: '金鱼', dGold: '高分', kSeal: '海豹', dSeal: '弹得很高', kKick: '跳台', dKick: '空翻的机会', kCrev: '冰裂缝', dCrev: '按 A 跳', kRock: '岩石', dRock: '要避开', kWal: '海象', dWal: '要避开', kBall: '雪球', dBall: '要避开', sc: '得分', fishS: '鱼（连续最多 ×10）', goldS: '金鱼（最多 ×10）', sealS: '海豹弹跳', cpS: '检查点', gapS: '与雪崩的距离（每 1 米）', bAll: '吃到赛道上全部的鱼', kRiv: '其他企鹅', dRiv: '撞上会减速', placeS: '比赛第1名', bNo: '无失误', ext: '每 10 万分多一只企鹅！' },
  'zh-TW': { tag: '雪崩就在身後！一口氣滑到大海！', how: '玩法', s1: '用 ← → 轉向吃魚。連續吃到得分翻倍，魚能量也會增加！', s2: '冰裂縫要在邊緣前按 A 跳過去。在跳台上，空中再按 A 就能空翻！', s3: '被雪崩追上就出局。按住 ↑ 加速，用 B 衝刺甩開它！', ctl: '操作', tip: '衝刺會消耗魚能量。多吃魚就能再攢滿！', play: '1局', cast: '企鵝群的夥伴', pinoT: '企鵝群裡最愛睡懶覺的', pinoQ: '最快的肚皮，就是我！', nordaT: '企鵝群的長老', nordaQ: '吃魚長力氣，冰裂縫要跳過去喔', kaiT: '負責瞭望的信天翁', kaiQ: '雪崩來了！別停下，皮諾！', slope: '賽道上的東西', kFish: '魚', dFish: '增加能量', kGold: '金魚', dGold: '高分', kSeal: '海豹', dSeal: '彈得很高', kKick: '跳台', dKick: '空翻的機會', kCrev: '冰裂縫', dCrev: '按 A 跳', kRock: '岩石', dRock: '要避開', kWal: '海象', dWal: '要避開', kBall: '雪球', dBall: '要避開', sc: '得分', fishS: '魚（連續最多 ×10）', goldS: '金魚（最多 ×10）', sealS: '海豹彈跳', cpS: '檢查點', gapS: '與雪崩的距離（每 1 公尺）', bAll: '吃到賽道上全部的魚', kRiv: '其他企鵝', dRiv: '撞上會減速', placeS: '比賽第1名', bNo: '無失誤', ext: '每 10 萬分多一隻企鵝！' },
  ko: { tag: '바로 뒤에 눈사태! 바다까지 단숨에 미끄러져 내려가!', how: '플레이 방법', s1: '← → 로 방향을 바꿔 물고기를 먹자. 연속으로 먹으면 점수가 배로, 물고기 게이지도 찬다!', s2: '크레바스는 가장자리 앞에서 A 로 점프. 점프대에서는 공중에서 A 를 한 번 더 눌러 공중제비!', s3: '눈사태에 따라잡히면 아웃. ↑ 로 가속하고 B 대시로 따돌려라!', ctl: '조작', tip: '대시는 물고기 게이지를 쓴다. 물고기를 먹으면 다시 찬다!', play: '1플레이', cast: '펭귄 마을 친구들', pinoT: '마을 제일의 잠꾸러기', pinoQ: '제일 빠른 배는 바로 나야!', nordaT: '마을의 어른', nordaQ: '물고기로 힘을 내고, 크레바스는 뛰어넘으렴', kaiT: '망보는 앨버트로스', kaiQ: '눈사태다! 멈추지 마, 피노!', slope: '코스에 있는 것', kFish: '물고기', dFish: '게이지 충전', kGold: '황금 물고기', dGold: '큰 점수', kSeal: '물범', dSeal: '높이 튕긴다', kKick: '점프대', dKick: '공중제비 기회', kCrev: '크레바스', dCrev: 'A 로 점프', kRock: '바위', dRock: '피하자', kWal: '바다코끼리', dWal: '피하자', kBall: '눈덩이', dBall: '피하자', sc: '점수', fishS: '물고기 (연속 최대 ×10)', goldS: '황금 물고기 (최대 ×10)', sealS: '물범 점프', cpS: '체크포인트', gapS: '눈사태와의 거리 (1m마다)', bAll: '코스의 물고기 전부', kRiv: '다른 펭귄', dRiv: '부딪치면 감속', placeS: '레이스 1위', bNo: '노미스', ext: '10만 점마다 펭귄이 한 마리 늘어난다!' },
  es: { tag: '¡La avalancha te pisa los talones! ¡Deslízate hasta el mar!', how: 'CÓMO JUGAR', s1: 'Gira con ← → y atrapa los peces. ¡Seguidos multiplican los puntos y llenan el medidor de peces!', s2: 'Salta las grietas con A justo antes del borde. ¡En una rampa, pulsa A otra vez en el aire para dar una voltereta!', s3: 'Si la avalancha te alcanza, quedas fuera. ¡Mantén ↑ para acelerar y usa el turbo con B para escapar!', ctl: 'CONTROLES', tip: 'El turbo gasta el medidor de peces. ¡Atrapa más peces para llenarlo!', play: '1 PARTIDA', cast: 'LA COLONIA', pinoT: 'El pingüino más dormilón de la colonia', pinoQ: '¿La panza más rápida de la colonia? ¡Soy yo!', nordaT: 'La anciana de la colonia', nordaQ: 'Come pescado para tener fuerza y salta cada grieta.', kaiT: 'El albatros vigía', kaiQ: '¡AVALANCHA! ¡No te pares, Pino!', slope: 'EN LA PISTA', kFish: 'Pez', dFish: 'Llena el medidor', kGold: 'Pez dorado', dGold: 'Muchos puntos', kSeal: 'Foca', dSeal: 'Rebota alto', kKick: 'Rampa', dKick: 'Para voltereta', kCrev: 'Grieta', dCrev: 'Salta con A', kRock: 'Roca', dRock: 'Esquívala', kWal: 'Morsa', dWal: 'Esquívala', kBall: 'Bola de nieve', dBall: 'Esquívala', sc: 'PUNTOS', fishS: 'Pez (seguidos, hasta ×10)', goldS: 'Pez dorado (hasta ×10)', sealS: 'Rebote en foca', cpS: 'Punto de control', gapS: 'Ventaja sobre la avalancha (por metro)', bAll: 'Todos los peces de la pista', kRiv: 'RIVALES', dRiv: 'chocar frena', placeS: '1.º puesto en la carrera', bNo: 'Sin fallos', ext: '¡Un pingüino extra cada 100.000 puntos!' },
  fr: { tag: 'L’avalanche est juste derrière ! Glisse jusqu’à la mer !', how: 'COMMENT JOUER', s1: 'Tourne avec ← → et attrape les poissons. À la suite, ils multiplient les points et remplissent la jauge !', s2: 'Saute les crevasses avec A juste avant le bord. Sur un tremplin, appuie encore sur A en l’air pour un salto !', s3: 'Si l’avalanche te rattrape, c’est perdu. Maintiens ↑ pour accélérer et fonce avec B pour la semer !', ctl: 'COMMANDES', tip: 'Le sprint use la jauge de poissons. Attrape des poissons pour la remplir !', play: '1 PARTIE', cast: 'LA COLONIE', pinoT: 'Le plus gros dormeur de la colonie', pinoQ: 'Le ventre le plus rapide ? C’est moi !', nordaT: 'L’ancienne de la colonie', nordaQ: 'Du poisson pour la force, et saute chaque crevasse.', kaiT: 'L’albatros guetteur', kaiQ: 'AVALANCHE ! Ne t’arrête pas, Pino !', slope: 'SUR LA PISTE', kFish: 'Poisson', dFish: 'Remplit la jauge', kGold: 'Poisson d’or', dGold: 'Gros points', kSeal: 'Phoque', dSeal: 'Rebond haut', kKick: 'Tremplin', dKick: 'Pour un salto', kCrev: 'Crevasse', dCrev: 'Saute avec A', kRock: 'Rocher', dRock: 'À éviter', kWal: 'Morse', dWal: 'À éviter', kBall: 'Boule de neige', dBall: 'À éviter', sc: 'SCORE', fishS: 'Poisson (à la suite, jusqu’à ×10)', goldS: 'Poisson d’or (jusqu’à ×10)', sealS: 'Rebond sur phoque', cpS: 'Point de contrôle', gapS: 'Avance sur l’avalanche (par mètre)', bAll: 'Tous les poissons de la piste', kRiv: 'RIVAUX', dRiv: 'les heurter ralentit', placeS: '1re place de la course', bNo: 'Sans faute', ext: 'Un manchot de plus tous les 100 000 points !' },
  pt: { tag: 'A avalanche está logo atrás! Deslize até o mar!', how: 'COMO JOGAR', s1: 'Vire com ← → e pegue os peixes. Em sequência, multiplicam os pontos e enchem o medidor!', s2: 'Pule as fendas com A logo antes da borda. Na rampa, aperte A de novo no ar para dar um mortal!', s3: 'Se a avalanche te alcançar, acabou. Segure ↑ para acelerar e dê arrancadas com B para fugir!', ctl: 'CONTROLES', tip: 'A arrancada gasta o medidor de peixes. Pegue mais peixes para enchê-lo!', play: '1 JOGADA', cast: 'A COLÔNIA', pinoT: 'O pinguim mais dorminhoco da colônia', pinoQ: 'A barriga mais rápida da colônia? Sou eu!', nordaT: 'A anciã da colônia', nordaQ: 'Peixe para ter força, e pule cada fenda.', kaiT: 'O albatroz vigia', kaiQ: 'AVALANCHE! Não pare, Pino!', slope: 'NA PISTA', kFish: 'Peixe', dFish: 'Enche o medidor', kGold: 'Peixe dourado', dGold: 'Muitos pontos', kSeal: 'Foca', dSeal: 'Quica alto', kKick: 'Rampa', dKick: 'Hora do mortal', kCrev: 'Fenda', dCrev: 'Pule com A', kRock: 'Rocha', dRock: 'Desvie', kWal: 'Morsa', dWal: 'Desvie', kBall: 'Bola de neve', dBall: 'Desvie', sc: 'PONTOS', fishS: 'Peixe (em sequência, até ×10)', goldS: 'Peixe dourado (até ×10)', sealS: 'Quique na foca', cpS: 'Checkpoint', gapS: 'Vantagem sobre a avalanche (por metro)', bAll: 'Todos os peixes da pista', kRiv: 'RIVAIS', dRiv: 'bater freia', placeS: '1º lugar na corrida', bNo: 'Sem erros', ext: 'Um pinguim extra a cada 100.000 pontos!' },
  de: { tag: 'Die Lawine ist dir dicht auf den Fersen! Rutsch bis zum Meer!', how: 'SPIELANLEITUNG', s1: 'Lenke mit ← → und schnapp dir die Fische. Hintereinander vervielfachen sie die Punkte und füllen die Fischanzeige!', s2: 'Spring mit A kurz vor der Kante über Gletscherspalten. Auf einer Schanze drück in der Luft nochmal A für einen Salto!', s3: 'Holt dich die Lawine ein, ist es aus. Halte ↑ für Tempo und sprinte mit B davon!', ctl: 'STEUERUNG', tip: 'Der Sprint verbraucht die Fischanzeige. Mit mehr Fischen füllt sie sich wieder!', play: '1 SPIEL', cast: 'DIE KOLONIE', pinoT: 'Der größte Langschläfer der Kolonie', pinoQ: 'Der schnellste Bauch der Kolonie? Das bin ich!', nordaT: 'Die Älteste der Kolonie', nordaQ: 'Fisch gibt Kraft – und über jede Spalte wird gesprungen.', kaiT: 'Der Albatros auf Ausguck', kaiQ: 'LAWINE! Bleib nicht stehen, Pino!', slope: 'AUF DER PISTE', kFish: 'Fisch', dFish: 'Füllt die Anzeige', kGold: 'Goldfisch', dGold: 'Viele Punkte', kSeal: 'Robbe', dSeal: 'Hoher Sprung', kKick: 'Schanze', dKick: 'Zeit für Salto', kCrev: 'Spalte', dCrev: 'Mit A springen', kRock: 'Fels', dRock: 'Ausweichen', kWal: 'Walross', dWal: 'Ausweichen', kBall: 'Schneeball', dBall: 'Ausweichen', sc: 'PUNKTE', fishS: 'Fisch (hintereinander bis ×10)', goldS: 'Goldfisch (bis ×10)', sealS: 'Robbensprung', cpS: 'Checkpoint', gapS: 'Vorsprung vor der Lawine (pro Meter)', bAll: 'Alle Fische der Strecke', kRiv: 'RIVALEN', dRiv: 'Anrempeln bremst', placeS: '1. Platz im Rennen', bNo: 'Ohne Fehler', ext: 'Alle 100.000 Punkte ein Extra-Pinguin!' },
  ru: { tag: 'Лавина прямо за тобой! Скользи до самого моря!', how: 'КАК ИГРАТЬ', s1: 'Поворачивай ← → и лови рыбу. Подряд — очки умножаются, а рыбная шкала растёт!', s2: 'Трещины перепрыгивай кнопкой A у самого края. На трамплине нажми A ещё раз в воздухе — сальто!', s3: 'Догонит лавина — конец. Держи ↑ для разгона и уходи рывком на B!', ctl: 'УПРАВЛЕНИЕ', tip: 'Рывок тратит рыбную шкалу. Лови рыбу, чтобы снова её наполнить!', play: '1 ИГРА', cast: 'КОЛОНИЯ', pinoT: 'Главный соня колонии', pinoQ: 'Самое быстрое пузо в колонии? Это я!', nordaT: 'Старейшина колонии', nordaQ: 'Рыба даёт силы, а трещины надо перепрыгивать.', kaiT: 'Альбатрос-дозорный', kaiQ: 'ЛАВИНА! Не останавливайся, Пино!', slope: 'НА ТРАССЕ', kFish: 'Рыба', dFish: 'Наполняет шкалу', kGold: 'Золотая рыба', dGold: 'Много очков', kSeal: 'Тюлень', dSeal: 'Высокий прыжок', kKick: 'Трамплин', dKick: 'Время сальто', kCrev: 'Трещина', dCrev: 'Прыжок на A', kRock: 'Камень', dRock: 'Объезжай', kWal: 'Морж', dWal: 'Объезжай', kBall: 'Снежок', dBall: 'Объезжай', sc: 'ОЧКИ', fishS: 'Рыба (подряд, до ×10)', goldS: 'Золотая рыба (до ×10)', sealS: 'Прыжок с тюленя', cpS: 'Контрольная точка', gapS: 'Отрыв от лавины (за метр)', bAll: 'Вся рыба на трассе', kRiv: 'СОПЕРНИКИ', dRiv: 'толчок тормозит', placeS: '1-е место в гонке', bNo: 'Без ошибок', ext: 'Каждые 100 000 очков — ещё один пингвин!' },
  tr: { tag: 'Çığ hemen arkanda! Denize kadar kay!', how: 'NASIL OYNANIR', s1: '← → ile dön ve balıkları kap. Art arda kaparsan puanlar katlanır, balık göstergesi dolar!', s2: 'Yarıkları kenardan hemen önce A ile atla. Rampada havadayken bir daha A’ya bas: takla!', s3: 'Çığ yakalarsa biter. Hızlanmak için ↑ tut, B ile atılıp uzaklaş!', ctl: 'KONTROLLER', tip: 'Atılma balık göstergesini harcar. Balık kaparak yeniden doldur!', play: '1 OYUN', cast: 'KOLONİ', pinoT: 'Koloninin en uykucu pengueni', pinoQ: 'Koloninin en hızlı göbeği mi? Benim!', nordaT: 'Koloninin yaşlısı', nordaQ: 'Balık güç verir; her yarığın üstünden atla.', kaiT: 'Gözcü albatros', kaiQ: 'ÇIĞ! Durma, Pino!', slope: 'PİSTTE', kFish: 'Balık', dFish: 'Göstergeyi doldurur', kGold: 'Altın balık', dGold: 'Büyük puan', kSeal: 'Fok', dSeal: 'Yükseğe zıplatır', kKick: 'Rampa', dKick: 'Takla zamanı', kCrev: 'Yarık', dCrev: 'A ile atla', kRock: 'Kaya', dRock: 'Kaçın', kWal: 'Mors', dWal: 'Kaçın', kBall: 'Kartopu', dBall: 'Kaçın', sc: 'PUAN', fishS: 'Balık (art arda, ×10’a kadar)', goldS: 'Altın balık (×10’a kadar)', sealS: 'Fok zıplaması', cpS: 'Kontrol noktası', gapS: 'Çığa fark (metre başına)', bAll: 'Pistteki bütün balıklar', kRiv: 'RAKİPLER', dRiv: 'çarpınca yavaşlarsın', placeS: 'Yarışta 1.lik', bNo: 'Hatasız', ext: 'Her 100.000 puanda bir penguen daha!' },
  id: { tag: 'Longsoran salju tepat di belakangmu! Meluncur sampai ke laut!', how: 'CARA MAIN', s1: 'Belok dengan ← → dan tangkap ikannya. Berturut-turut, poin berlipat dan meteran ikan terisi!', s2: 'Lompati celah es dengan A tepat sebelum tepinya. Di landasan, tekan A lagi di udara untuk salto!', s3: 'Kalau tersusul longsoran, selesai. Tahan ↑ untuk ngebut, dan melesat dengan B untuk menjauh!', ctl: 'KONTROL', tip: 'Melesat memakai meteran ikan. Tangkap ikan lagi untuk mengisinya!', play: '1 MAIN', cast: 'KOLONI', pinoT: 'Penguin paling tukang tidur di koloni', pinoQ: 'Perut tercepat di koloni? Aku dong!', nordaT: 'Tetua koloni', nordaQ: 'Ikan bikin kuat, dan lompati setiap celah es.', kaiT: 'Albatros penjaga', kaiQ: 'LONGSOR! Jangan berhenti, Pino!', slope: 'DI LINTASAN', kFish: 'Ikan', dFish: 'Mengisi meteran', kGold: 'Ikan emas', dGold: 'Poin besar', kSeal: 'Anjing laut', dSeal: 'Memantul tinggi', kKick: 'Landasan', dKick: 'Waktunya salto', kCrev: 'Celah es', dCrev: 'Lompat dengan A', kRock: 'Batu', dRock: 'Hindari', kWal: 'Walrus', dWal: 'Hindari', kBall: 'Bola salju', dBall: 'Hindari', sc: 'POIN', fishS: 'Ikan (berturut-turut, sampai ×10)', goldS: 'Ikan emas (sampai ×10)', sealS: 'Pantulan anjing laut', cpS: 'Titik cek', gapS: 'Jarak dari longsoran (per meter)', bAll: 'Semua ikan di lintasan', kRiv: 'RIVAL', dRiv: 'tabrakan memperlambat', placeS: 'Juara 1 balapan', bNo: 'Tanpa salah', ext: 'Tambah satu penguin tiap 100.000 poin!' },
  hi: { tag: 'हिमस्खलन ठीक पीछे है! समुद्र तक फिसलते जाओ!', how: 'कैसे खेलें', s1: '← → से मुड़ो और मछलियाँ पकड़ो। लगातार पकड़ने पर अंक कई गुना और मछली मीटर भरता है!', s2: 'दरारों को किनारे से ठीक पहले A से कूदो। रैंप पर हवा में फिर A दबाओ: कलाबाज़ी!', s3: 'हिमस्खलन ने पकड़ लिया तो खेल ख़त्म। ↑ दबाए रखो और B की छलांग से आगे निकलो!', ctl: 'नियंत्रण', tip: 'छलांग मछली मीटर खर्च करती है। मछलियाँ पकड़कर फिर भरो!', play: '1 खेल', cast: 'कॉलोनी', pinoT: 'कॉलोनी का सबसे सोने वाला पेंगुइन', pinoQ: 'कॉलोनी का सबसे तेज़ पेट? मैं हूँ!', nordaT: 'कॉलोनी की बुज़ुर्ग', nordaQ: 'मछली से ताक़त लो, और हर दरार कूद जाओ।', kaiT: 'पहरेदार अल्बाट्रॉस', kaiQ: 'हिमस्खलन! रुकना मत, पीनो!', slope: 'ढलान पर', kFish: 'मछली', dFish: 'मीटर भरती है', kGold: 'सुनहरी मछली', dGold: 'बड़े अंक', kSeal: 'सील', dSeal: 'ऊँचा उछाल', kKick: 'रैंप', dKick: 'कलाबाज़ी का मौका', kCrev: 'दरार', dCrev: 'A से कूदो', kRock: 'चट्टान', dRock: 'बचो', kWal: 'वालरस', dWal: 'बचो', kBall: 'बर्फ़ का गोला', dBall: 'बचो', sc: 'अंक', fishS: 'मछली (लगातार, ×10 तक)', goldS: 'सुनहरी मछली (×10 तक)', sealS: 'सील से उछाल', cpS: 'चेकपॉइंट', gapS: 'हिमस्खलन से दूरी (हर मीटर)', bAll: 'कोर्स की सारी मछलियाँ', kRiv: 'दूसरे पेंगुइन', dRiv: 'टक्कर से धीमे', placeS: 'रेस में पहला स्थान', bNo: 'कोई गलती नहीं', ext: 'हर 1,00,000 अंक पर एक और पेंगुइन!' },
  ar: { tag: 'الانهيار الثلجي خلفك مباشرة! انزلق حتى البحر!', how: 'طريقة اللعب', s1: 'انعطف بـ ← → والتقط السمك. التقاطه متتاليًا يضاعف النقاط ويملأ عدّاد السمك!', s2: 'اقفز فوق الشقوق بـ A قبيل الحافة. على المنحدر اضغط A مجددًا في الهواء لتقوم بشقلبة!', s3: 'إن لحق بك الانهيار انتهى الأمر. اضغط ↑ للتسارع واندفع بـ B لتبتعد!', ctl: 'التحكم', tip: 'الاندفاع يستهلك عدّاد السمك. التقط مزيدًا من السمك لتملأه!', play: 'لعبة واحدة', cast: 'المستعمرة', pinoT: 'أكثر بطريق نومًا في المستعمرة', pinoQ: 'أسرع بطن في المستعمرة؟ إنه أنا!', nordaT: 'كبيرة المستعمرة', nordaQ: 'السمك يمنحك القوة، واقفز فوق كل شق.', kaiT: 'القطرس الحارس', kaiQ: 'انهيار ثلجي! لا تتوقف يا بينو!', slope: 'على المسار', kFish: 'سمكة', dFish: 'تملأ العدّاد', kGold: 'سمكة ذهبية', dGold: 'نقاط كبيرة', kSeal: 'فقمة', dSeal: 'قفزة عالية', kKick: 'منحدر قفز', dKick: 'وقت الشقلبة', kCrev: 'شق جليدي', dCrev: 'اقفز بـ A', kRock: 'صخرة', dRock: 'تجنّبها', kWal: 'فظ', dWal: 'تجنّبه', kBall: 'كرة ثلج', dBall: 'تجنّبها', sc: 'النقاط', fishS: 'سمكة (متتالية حتى ×10)', goldS: 'سمكة ذهبية (حتى ×10)', sealS: 'قفزة الفقمة', cpS: 'نقطة تفتيش', gapS: 'التقدّم على الانهيار (لكل متر)', bAll: 'كل السمك في المسار', kRiv: 'المنافسون', dRiv: 'الاصطدام يبطئك', placeS: 'المركز الأول في السباق', bNo: 'بلا أخطاء', ext: 'بطريق إضافي كل 100,000 نقطة!' },
};
// the print fonts (subsets: Japanese, Latin, Cyrillic — tools/bitbox-cabfont.py … penguin); Chinese, Korean, Hindi and
// Arabic are set in the device's own fonts so a line never mixes two typefaces
const SYS = "'Hiragino Sans', 'PingFang SC', 'Noto Sans CJK JP', 'Microsoft YaHei', 'Malgun Gothic', 'Nirmala UI', 'Segoe UI', system-ui, sans-serif";
const own = () => !['zh', 'zh-TW', 'ko', 'hi', 'ar'].includes(CAB.lang);
const FD = "'PG Dela', " + SYS, FB = "'PG Round', " + SYS;
const FDL = "'PG Dela', sans-serif";   // the logo, the item names in Latin and the numbers: always the print face
const fontFix = f => own() || f === FDL ? f : SYS;
const CAB = { lang: 'ja', onReady: null, ready: false, img: {} };
const T = k => (TX[CAB.lang] || TX.en)[k] || TX.en[k];
// the cast's names and the controls, as the game says them (i18n.js)
const N = k => { const I = window.PenguinI18n || {}; return (I[CAB.lang] && I[CAB.lang][k]) || (I.en && I.en[k]) || k; };
const CJK = () => /^(ja|zh|zh-TW)$/.test(CAB.lang);
const quote = s => (CJK() ? '「' + s + '」' : '“' + s + '”');

/* ---------------- loading: fonts + the illustrations ---------------- */
const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
(function load() {
  const jobs = [];
  if (window.FontFace && document.fonts) {
    for (const [fam, file, w] of [['PG Dela', 'cabfont-dela.woff2', '400'], ['PG Round', 'cabfont-round.woff2', '800']]) {
      const f = new FontFace(fam, `url(${base}${file}?v=2)`, { weight: w });
      document.fonts.add(f); jobs.push(f.load().catch(() => null));
    }
  }
  const pics = {
    slide: A.slide(), slideO: A.slide({ open: 1 }), slideN: A.slide({ spray: false }),
    stand: A.stand(), wave: A.stand({ wave: 1, open: 1 }), cheer: A.stand({ cheer: 1, open: 1 }),
    c1: A.stand({ scarf: '#2a6ad8', scarfS: '#1a3a8a', goggles: false }), c2: A.stand({ scarf: '#f2bd28', scarfS: '#a77a1e', goggles: false, wave: 1 }),
    c3: A.stand({ scarf: '#3ab070', scarfS: '#1d6a3a', goggles: false, cheer: 1 }), c4: A.stand({ scarf: '#c85ad8', scarfS: '#7a2a8a', goggles: false }),
    norda: A.norda(), kai: A.kai(), fish: A.fish(), gold: A.fish(1), rock: A.rock(), seal: A.seal(), walrus: A.walrus(), ball: A.snowball(),
    kick: A.kicker(), crev: A.crevasse(), ice: A.icicle(), lever: A.lever(), btnA: A.button('#ff5a6a', '#a01a2a'), btnB: A.button('#ffd23f', '#b08a10'), medal: A.medal(),
    rival: A.stand({ scarf: '#ff6aa8', scarfS: '#b0306a', goggles: false, hat: '#2a6ad8', hatS: '#1a3a8a', wave: 1 }),
  };
  for (const k in pics) jobs.push(new Promise(res => { const i = new Image(); i.onload = () => { CAB.img[k] = i; res(); }; i.onerror = () => res(); i.src = URL.createObjectURL(new Blob([pics[k]], { type: 'image/svg+xml' })); }));
  Promise.all(jobs).then(() => { CAB.ready = true; if (CAB.onReady) CAB.onReady(); });
})();

/* ---------------- drawing helpers ---------------- */
const INK = '#101a34', RED = '#d4313c', RED2 = '#981a2b', ICE = '#62b4e6', PAPER = '#f4fbff', GOLD = '#f2bd28';
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const K = () => window.BBArt || { stars() {}, glow() {}, rays() {}, vignette() {}, grain() {}, tint() {}, twinkle() {} };
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pic(g, k, cx, cy, h, o = {}) {   // draw an illustration by its height, centred at (cx, cy)
  const i = CAB.img[k]; if (!i) return 0; const w = h * i.width / i.height;
  g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = h * 0.08; g.shadowOffsetY = h * 0.03; }
  g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return w;
}
// text that fits: shrinks to max; outline (o.stroke) under the fill
function text(g, s, x, y, size, o = {}) {
  g.save(); g.direction = /[֐-ۿ]/.test(s) ? 'rtl' : 'ltr';
  let sz = size; const fam = fontFix(o.font || FB), wt = fam === SYS ? 800 : o.weight || 800;
  const set = () => { g.font = `${wt} ${sz}px ${fam}`; };
  set(); if (o.max) while (g.measureText(s).width > o.max && sz > 8) { sz -= 1; set(); }
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  if (o.ls && g.letterSpacing !== undefined) g.letterSpacing = o.ls + 'px';
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || sz * 0.22; g.strokeText(s, x, y); }
  if (o.grad) { const gr = g.createLinearGradient(0, y - sz / 2, 0, y + sz / 2); o.grad.forEach((c, i) => gr.addColorStop(i / (o.grad.length - 1), c)); g.fillStyle = gr; } else g.fillStyle = o.color || INK;
  g.fillText(s, x, y); g.restore(); return sz;
}
// wrapped paragraph: CJK breaks anywhere (not before closing marks), others at spaces. Returns the height used.
let FS = 1;   // the cards' body text scale: shrunk a step at a time until a long language fits the card
function para(g, s, x, y, w, size, o = {}) {
  size *= FS;
  g.save(); { const f = fontFix(o.font || FB); g.font = `${f === SYS ? 800 : o.weight || 800} ${size}px ${f}`; } g.direction = CAB.lang === 'ar' ? 'rtl' : 'ltr';
  const cjk = CJK() && /[　-鿿]/.test(s);
  const lines = [];
  for (const part of s.split('\n')) {
    const units = cjk ? Array.from(part) : part.split(/( +)/); let cur = '';
    for (const u of units) {
      const t = cur + u;
      if (cur && g.measureText(t.trim()).width > w && !(cjk && /^[、。！？」』）・ー：]$/.test(u))) { lines.push(cur.trim()); cur = u.trim() ? u : ''; }
      else cur = t;
    }
    if (cur.trim()) lines.push(cur.trim());
  }
  const lh = size * (o.lh || 1.3);
  if (o.measure) { g.restore(); return lines.length * lh; }
  g.fillStyle = o.color || INK; g.textAlign = o.align || 'center'; g.textBaseline = 'top';
  if (CAB.lang === 'ar' && g.textAlign === 'left') { g.textAlign = 'right'; x += w; }
  lines.forEach((l, i) => g.fillText(l, x, y + i * lh));
  g.restore(); return lines.length * lh;
}
// the polar dusk: deep navy above, teal, a pink glow on the horizon
function sky(g, x, y, w, h, stops) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  (stops || [[0, '#08122c'], [0.4, '#16365e'], [0.75, '#3a78a8'], [1, '#f2b8c6']]).forEach(([t, c]) => gr.addColorStop(t, c));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
// the aurora: curtains of light, each a wavy band of thin vertical rays fading upward
function aurora(g, x, y, w, h, seed, bands) {
  const R = rnd(seed); g.save(); g.globalCompositeOperation = 'lighter';
  for (const [c, a, k] of bands || [['80,255,170', 0.34, 1], ['90,200,255', 0.24, 0.8], ['190,110,255', 0.18, 0.6]]) {
    const ph = R() * 6, f1 = 1.5 + R() * 2, f2 = 4 + R() * 3, base = y + h * (0.35 + R() * 0.4), len = h * (0.35 + R() * 0.25) * k, st = Math.max(2, w / 260);
    for (let xx = x; xx < x + w; xx += st) {
      const u = (xx - x) / w, yb = base + Math.sin(u * f1 * 6.283 + ph) * h * 0.14 + Math.sin(u * f2 * 6.283 + ph * 2) * h * 0.04;
      const fl = 0.55 + 0.45 * Math.sin(u * 40 + ph * 3) * Math.sin(u * 17 + ph), L = len * (0.7 + 0.3 * fl);
      const gr = g.createLinearGradient(0, yb - L, 0, yb);
      gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(0.75, `rgba(${c},${a * fl})`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(xx, yb - L, st + 0.5, L);
    }
  }
  g.restore();
}
// snowy peaks: layers of jagged ridges, each peak with a lit face and a blue shade, snow down from the top
function peaks(g, x0, x1, yb, s, seed, o = {}) {
  const R = rnd(seed), layers = o.layers || [['#8aaad8', '#6a88c0', 0.7], ['#d8e8fa', '#8eaad8', 1]];
  for (const [lit, shade, k] of layers) {
    let x = x0 - s * 0.6;
    while (x < x1 + s * 0.6) {
      const w = s * (0.8 + R() * 0.9), h = s * k * (0.6 + R() * 0.7), px = x + w * (0.35 + R() * 0.3), py = yb - h;
      g.fillStyle = lit; g.beginPath(); g.moveTo(x, yb); g.lineTo(px, py); g.lineTo(px + w * 0.06, yb); g.fill();
      g.fillStyle = shade; g.beginPath(); g.moveTo(px, py); g.lineTo(x + w, yb); g.lineTo(px + w * 0.06, yb); g.fill();
      // the ridges of rock and the snow line: darker streaks down the faces
      g.strokeStyle = 'rgba(40,60,110,.25)'; g.lineWidth = Math.max(1, s * 0.012);
      for (let i = 0; i < 3; i++) { const t = 0.3 + i * 0.2; g.beginPath(); g.moveTo(px + (x + w - px) * t * 0.3, py + h * t * 0.5); g.lineTo(px + (x + w - px) * t, yb - h * 0.05); g.stroke(); }
      x += w * (0.55 + R() * 0.3);
    }
  }
}
// the ice canyon seen down the slope: two walls of blue ice converging on (vx, vy), the snow floor between, the grooves of
// the run. The floor spans x0…x1 at the bottom edge yb
function canyon(g, vx, vy, x0, x1, yb, w0, w1) {
  const L = [[w0, vy], [x0, yb]], Rr = [[w1, vy], [x1, yb]];
  // the walls
  for (const [side, xs] of [[-1, [w0, x0]], [1, [w1, x1]]]) {
    const ex = side < 0 ? Math.min(x0, 0) - 400 : Math.max(x1, g.canvas.width) + 400;
    const gr = g.createLinearGradient(0, vy - 200, 0, yb); gr.addColorStop(0, side < 0 ? '#3486c6' : '#1a5b98'); gr.addColorStop(0.6, side < 0 ? '#62b4e6' : '#3486c6'); gr.addColorStop(1, side < 0 ? '#a2dff8' : '#62b4e6');
    g.fillStyle = gr; g.beginPath(); g.moveTo(xs[0], vy); g.lineTo(xs[0] + side * (yb - vy) * 0.05, vy - (yb - vy) * 0.5); g.lineTo(ex, vy - (yb - vy) * 1.2); g.lineTo(ex, yb); g.lineTo(xs[1], yb); g.closePath(); g.fill();
    // ice facets: pale streaks running down
    g.strokeStyle = 'rgba(216,245,255,.35)'; g.lineWidth = 2;
    for (let i = 1; i < 9; i++) { const t = i / 9; const ax = xs[0] + (xs[1] - xs[0]) * t; g.beginPath(); g.moveTo(ax, vy + (yb - vy) * t); g.lineTo(ax + side * (yb - vy) * t * 0.9, vy + (yb - vy) * t - (yb - vy) * t * 1.1); g.stroke(); }
  }
  // the floor
  const gr = g.createLinearGradient(0, vy, 0, yb); gr.addColorStop(0, '#c6d9f6'); gr.addColorStop(1, '#ffffff');
  g.fillStyle = gr; g.beginPath(); g.moveTo(L[0][0], vy); g.lineTo(Rr[0][0], vy); g.lineTo(x1, yb); g.lineTo(x0, yb); g.closePath(); g.fill();
  // the edges of the floor: a blue shadow under each wall
  g.strokeStyle = 'rgba(52,134,198,.45)'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(w0, vy); g.lineTo(x0, yb); g.moveTo(w1, vy); g.lineTo(x1, yb); g.stroke();
  // the grooves of the slides before him
  g.strokeStyle = 'rgba(112,136,186,.35)'; g.lineWidth = 3;
  for (const t of [0.3, 0.38, 0.62, 0.7]) { g.beginPath(); g.moveTo(w0 + (w1 - w0) * t, vy); g.lineTo(x0 + (x1 - x0) * t, yb); g.stroke(); }
}
// the avalanche: a wall of churning powder (ink-edged puffs, a blue shade under each), from x0 to x1 with its foot at yb
function avalanche(g, x0, x1, yb, h, seed) {
  const R = rnd(seed), P = [];
  for (let i = 0; i < 46; i++) { const x = x0 + R() * (x1 - x0), r = h * (0.16 + R() * 0.22), y = yb - r * 0.6 - R() * (h - r * 1.4); P.push([x, y, r]); }
  P.sort((a, b) => a[1] - b[1]);
  g.save();
  // a haze of powder thrown up around the wall
  for (let i = 0; i < 10; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / 10; K().glow(g, x, yb - h * 0.55, h * 0.7, 'rgba(220,236,255,.35)'); }
  for (const [x, y, r] of P) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + Math.max(2, r * 0.05), 0, 7); g.fill(); }
  for (const [x, y, r] of P) {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = '#b4cdf0'; g.beginPath(); g.arc(x + r * 0.2, y + r * 0.5, r * 0.9, 0, 7); g.fill(); g.restore();
  }
  for (const [x, y, r] of P) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.3, r * 0.4, 0, 7); g.fill(); }
  // chunks of ice tumbling in it
  for (let i = 0; i < 8; i++) { const x = x0 + R() * (x1 - x0), y = yb - R() * h * 0.8, s = h * (0.04 + R() * 0.05), a = R() * 6;
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = INK; g.fillRect(-s - 2, -s * 0.7 - 2, s * 2 + 4, s * 1.4 + 4); g.fillStyle = '#a2dff8'; g.fillRect(-s, -s * 0.7, s * 2, s * 1.4); g.fillStyle = '#d8f5ff'; g.fillRect(-s, -s * 0.7, s * 2, s * 0.4); g.restore(); }
  g.restore();
}
// a snowflake: six arms with two branches each
function flake(g, cx, cy, r, col, lw) {
  g.save(); g.translate(cx, cy); g.strokeStyle = col; g.lineWidth = lw || Math.max(1.4, r * 0.14); g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.moveTo(0, -r * 0.55); g.lineTo(-r * 0.25, -r * 0.78); g.moveTo(0, -r * 0.55); g.lineTo(r * 0.25, -r * 0.78); g.stroke(); }
  g.restore();
}
function snowfall(g, x, y, w, h, n, seed, a = 0.8) {
  const R = rnd(seed);
  for (let i = 0; i < n; i++) { const sx = x + R() * w, sy = y + R() * h, r = 1 + R() * 3.4; g.fillStyle = `rgba(255,255,255,${a * (0.4 + R() * 0.6)})`; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill(); }
  for (let i = 0; i < n / 14; i++) flake(g, x + R() * w, y + R() * h, 5 + R() * 9, `rgba(255,255,255,${a * 0.7})`);
}
// a string of pennants (the colony's send-off) between (x0, y0) and (x1, y1), sagging by sag
function bunting(g, x0, y0, x1, y1, sag, n, size, seed) {
  const R = rnd(seed), P = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag], cols = [RED, '#fff', '#2a6ad8', GOLD, '#3ab070'];
  g.strokeStyle = INK; g.lineWidth = Math.max(1.5, size * 0.06); g.beginPath();
  for (let i = 0; i <= 30; i++) { const [x, y] = P(i / 30); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  const k0 = Math.floor(R() * 5);
  for (let i = 0; i < n; i++) {
    const [ax, ay] = P((i + 0.15) / n), [bx, by] = P((i + 0.85) / n), mx = (ax + bx) / 2, my = (ay + by) / 2;
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(mx + (by - ay) * 0.1, my + size); g.closePath();
    g.fillStyle = cols[(i + k0) % cols.length]; g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(1.2, size * 0.05); g.stroke();
  }
}
// the trail of a belly slide: two grooves and a spray of powder behind
function trail(g, pts, w, seed) {
  const R = rnd(seed); g.save(); g.lineCap = 'round';
  for (const [c, lw] of [['rgba(255,255,255,.55)', w], ['rgba(112,136,186,.4)', w * 0.18]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 6; k++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], t = R(), x = ax + (bx - ax) * t + (R() - 0.5) * w * 1.4, y = ay + (by - ay) * t + (R() - 0.5) * w * 1.2;
    g.fillStyle = `rgba(255,255,255,${0.5 + R() * 0.5})`; g.beginPath(); g.arc(x, y, w * (0.06 + R() * 0.16), 0, 7); g.fill();
  }
  g.restore();
}
// the knitted band of the panels: red wool with a white pattern of stitches (Pino's scarf), band b wide
function knit(g, x, y, w, h, b, r = 0) {
  g.save(); rr(g, x, y, w, h, r); g.clip();
  g.fillStyle = RED; g.fillRect(x, y, w, h);
  const c = b / 4;   // a stitch
  for (let j = 0, yy = y; yy < y + h; j++, yy += c) for (let i = 0, xx = x; xx < x + w; i++, xx += c) {
    // the position across the band, from either edge
    const d = Math.min(xx - x, yy - y, x + w - xx - c, y + h - yy - c), row = Math.floor(d / c);
    let on = false;
    if (row === 0) on = false;
    else if (row === 1 || row === 2) on = ((i + j) % 4 === 0) || (Math.abs(((i - j) % 4 + 4) % 4) === 0 && row === 2);
    if (on) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(xx + c * 0.1, yy + c * 0.15); g.lineTo(xx + c * 0.5, yy + c * 0.9); g.lineTo(xx + c * 0.9, yy + c * 0.15); g.lineTo(xx + c * 0.5, yy + c * 0.5); g.closePath(); g.fill(); }
    else { g.fillStyle = 'rgba(80,0,20,.25)'; g.beginPath(); g.moveTo(xx + c * 0.5, yy + c * 0.55); g.lineTo(xx + c * 0.5, yy + c * 0.95); g.lineWidth = 1; g.strokeStyle = 'rgba(80,0,20,.25)'; g.stroke(); }
  }
  g.restore();
}
// the panels: frosty paper framed in the knitted band, a few snowflakes printed faintly on it
function paper(g, x, y, w, h) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = PAPER; rr(g, x, y, w, h, 12); g.fill(); g.restore();
  knit(g, x, y, w, h, 14, 12);
  g.fillStyle = PAPER; rr(g, x + 12, y + 12, w - 24, h - 24, 7); g.fill();
  g.save(); rr(g, x + 12, y + 12, w - 24, h - 24, 7); g.clip();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(160,200,240,.22)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  const R = rnd(Math.round(y)); for (let i = 0; i < Math.round(h / 90); i++) flake(g, x + 20 + R() * (w - 40), y + 20 + R() * (h - 40), 10 + R() * 12, 'rgba(98,180,230,.12)', 3);
  g.restore();
}
let sheet = null;
function section(g, x, y, w, fn) {
  const W = g.canvas.width, H = g.canvas.height;
  if (!sheet || sheet.width !== W || sheet.height !== H) { sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; }
  const t = sheet.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H);
  const end = fn(t); paper(g, x, y, w, end - y); g.drawImage(sheet, 0, 0); return end;
}
// a lift ticket on its wire: a card with notched sides, a punched hole, a coloured face (fn draws inside the face)
function ticket(g, x, y, w, h, face, fn) {
  const n = h * 0.14;
  // the wire loop up to the hole
  g.strokeStyle = '#8a96b0'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 22, y + h / 2); g.bezierCurveTo(x - 30, y + h / 2 - 10, x - 20, y - 40, x + 30, y - 34); g.stroke();
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 4; g.fillStyle = '#fff'; rr(g, x, y, w, h, 10); g.fill(); g.restore();
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (const xx of [x, x + w]) { g.beginPath(); g.arc(xx, y + h / 2, n, 0, 7); g.fill(); }
  g.beginPath(); g.arc(x + 22, y + h / 2, 6, 0, 7); g.fill();
  g.restore();
  g.strokeStyle = '#c0c8d8'; g.lineWidth = 3; g.beginPath(); g.arc(x + 22, y + h / 2, 8, 0, 7); g.stroke();
  const m = 10, fx = x + 40;
  g.fillStyle = face; rr(g, fx, y + m, w - 40 - m - n, h - m * 2, 6); g.fill();
  if (fn) { g.save(); rr(g, fx, y + m, w - 40 - m - n, h - m * 2, 6); g.clip(); fn(fx, y + m, w - 40 - m - n, h - m * 2); g.restore(); }
  // the dashed tear line
  g.strokeStyle = '#c0c8d8'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(x + 34, y + 8); g.lineTo(x + 34, y + h - 8); g.stroke(); g.setLineDash([]);
}
// a heading: an ice-blue tab with the title, a snowflake either end
function heading(g, s, x, y, w, col) {
  const h = 58; g.fillStyle = INK; rr(g, x - 3, y - 3, w + 6, h + 6, 29); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; rr(g, x, y, w, h, 26); g.fill();
  g.fillStyle = 'rgba(255,255,255,.22)'; rr(g, x + 6, y + 4, w - 12, h * 0.36, 16); g.fill();
  for (const xx of [x + 28, x + w - 28]) { flake(g, xx, y + h / 2, 14, INK, 6); flake(g, xx, y + h / 2, 14, '#fff', 3); }
  text(g, s, x + w / 2, y + h / 2 + 2, 34, { font: FD, weight: 400, color: '#fff', max: w - 96, stroke: 'rgba(0,0,0,.3)', sw: 6 });
  return h;
}
function starPath(g, cx, cy, r, k = 0.45) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr0 = i % 2 ? r * k : r; const x = cx + Math.cos(a) * rr0, y = cy + Math.sin(a) * rr0; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }
// a round badge (two rings, words round the top, a snowflake in the middle), in ink of col at alpha a
function emblem(g, cx, cy, r, top, col, a = 0.8, rot = -0.2) {
  g.save(); g.translate(cx, cy); g.rotate(rot); g.globalAlpha = a; g.strokeStyle = col; g.fillStyle = col;
  g.lineWidth = r * 0.07; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = r * 0.04; g.beginPath(); g.arc(0, 0, r * 0.66, 0, 7); g.stroke();
  g.font = `400 ${r * 0.2}px ${FDL}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const ch = Array.from(top), span = Math.min(Math.PI * 1.5, ch.length * 0.2);
  ch.forEach((c, i) => { const an = -Math.PI / 2 - span / 2 + span * (i + 0.5) / ch.length; g.save(); g.rotate(an + Math.PI / 2); g.fillText(c, 0, -r * 0.83); g.restore(); });
  g.font = `400 ${r * 0.15}px ${FDL}`; g.fillText('EST. 2026', 0, r * 0.83);
  g.restore();
  g.save(); g.globalAlpha = a; flake(g, cx, cy, r * 0.46, col, r * 0.06); g.restore();
}
const num = (g, n, x, y, col) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); text(g, String(n), x, y + 1, 26, { font: FDL, weight: 400, color: '#fff' }); };

// The logo as printed: "PENGUIN" in ice (white to glacier blue, a navy rim) capped with snow and hung with icicles,
// tilted down the slope; "SLIDER" under it in Pino's scarf red with a white rim; speed lines off the left and a fish
// leaping over the end
function logo(g, cx, cy, maxW, size) {
  let sz = size;
  const meas = () => { g.font = `400 ${sz}px ${FDL}`; return g.measureText('PENGUIN').width * 1.08; };
  while (meas() > maxW * 0.9 && sz > 10) sz -= 1;
  const esz = sz * 0.74, yP = cy - sz * 0.34, yS = cy + sz * 0.5, W = meas();
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  // speed lines off the left of both words
  g.lineCap = 'round';
  for (let i = 0; i < 4; i++) { const yy = cy - sz * 0.5 + i * sz * 0.34, x1 = cx - W * 0.54 - i % 2 * sz * 0.12, len = sz * (0.6 + (i % 3) * 0.25);
    g.strokeStyle = INK; g.lineWidth = sz * 0.1; g.beginPath(); g.moveTo(x1 - len, yy); g.lineTo(x1, yy); g.stroke();
    g.strokeStyle = '#d8f5ff'; g.lineWidth = sz * 0.05; g.beginPath(); g.moveTo(x1 - len, yy); g.lineTo(x1, yy); g.stroke(); }
  const word = (s, y, fs, fill, rim, rot, o = {}) => {
    g.save(); g.translate(cx, y); g.rotate(rot); g.transform(1, 0, -0.12, 1, 0, 0);
    g.font = `400 ${fs}px ${FDL}`;
    g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = fs * 0.34; g.strokeText(s, fs * 0.05, fs * 0.09); g.fillText(s, fs * 0.05, fs * 0.09);   // the drop shadow
    g.strokeStyle = INK; g.lineWidth = fs * 0.3; g.strokeText(s, 0, 0);
    g.strokeStyle = rim; g.lineWidth = fs * 0.16; g.strokeText(s, 0, 0);
    const gr = g.createLinearGradient(0, -fs * 0.45, 0, fs * 0.45); fill.forEach((c, i) => gr.addColorStop(i / (fill.length - 1), c)); g.fillStyle = gr; g.fillText(s, 0, 0);
    if (o.snow) {   // the snow cap: the letters' tops filled white under a wavy line, a thin blue shade under it
      const tw = g.measureText(s).width;
      const cap = dy => { g.beginPath(); g.moveTo(-tw, -fs); for (let x = -tw; x <= tw; x += fs * 0.05) g.lineTo(x, -fs * 0.2 + dy + Math.sin(x / fs * 9) * fs * 0.05 + Math.sin(x / fs * 23) * fs * 0.025); g.lineTo(tw, -fs); g.closePath(); };
      g.save(); cap(fs * 0.05); g.clip(); g.fillStyle = '#9cc6ee'; g.fillText(s, 0, 0); g.restore();
      g.save(); cap(0); g.clip(); g.fillStyle = '#fff'; g.fillText(s, 0, 0); g.restore();
    } else { g.save(); g.beginPath(); g.rect(-fs * 5, -fs * 0.5, fs * 10, fs * 0.3); g.clip(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillText(s, 0, 0); g.restore(); }
    if (o.icicles) {   // icicles hanging from the bottom of some letters
      const tw = g.measureText(s).width, R = rnd(5);
      for (let i = 0; i < 9; i++) { const x = -tw / 2 + tw * (0.06 + i * 0.11) + (R() - 0.5) * fs * 0.1, l = fs * (0.12 + R() * 0.2), b = fs * 0.36;
        g.beginPath(); g.moveTo(x - fs * 0.05, b); g.lineTo(x + fs * 0.05, b); g.lineTo(x, b + l); g.closePath(); g.fillStyle = INK; g.lineWidth = fs * 0.05; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#bfeaff'; g.fill(); }
    }
    g.restore();
  };
  word('SLIDER', yS, esz, ['#ffb0a0', '#ff675a', '#d4313c', '#981a2b'], '#fff', -0.05);
  word('PENGUIN', yP, sz, ['#ffffff', '#d8f5ff', '#62b4e6', '#1a5b98'], '#2a4a9a', -0.05, { snow: 1, icicles: 1 });
  // a fish leaping over the end of SLIDER, a sparkle
  pic(g, 'fish', cx + W * 0.52, yS - esz * 0.62, esz * 0.7, { rot: -0.5 });
  g.restore();
  return sz;
}

/* ---------------- the cards (512 × 2048) ---------------- */
function cardHow(g, w, h) {
  const m = 26, iw = w - m * 2;
  sky(g, 0, 0, w, h, [[0, '#06102a'], [0.16, '#14305a'], [0.28, '#2a6a9a'], [0.34, '#14305a'], [1, '#0a1838']]);
  aurora(g, 0, 0, w, 460, 3);
  K().stars(g, 0, 0, w, 500, 70, 3, '#e8f6ff');
  logo(g, w / 2, 104, iw - 10, 84);
  text(g, 'ICE CANYON RUN', w / 2, 222, 22, { font: FDL, weight: 400, color: '#bfeaff', ls: 4, max: iw - 20 });
  // the scene: down the canyon, the avalanche pouring in at the top, Pino sliding at us, fish ahead of him
  g.save(); g.beginPath(); g.rect(14, 240, w - 28, 356); g.clip();
  peaks(g, 0, w, 360, 110, 9);
  canyon(g, w / 2, 352, 60, w - 60, 600, w * 0.42, w * 0.58);
  avalanche(g, w * 0.22, w * 0.78, 372, 110, 4);
  snowfall(g, 14, 240, w - 28, 356, 50, 6, 0.7);
  trail(g, [[w * 0.5, 380], [w * 0.46, 440], [w * 0.42, 500]], 26, 5);
  pic(g, 'gold', w * 0.78, 460, 50, { rot: -0.2 }); pic(g, 'fish', w * 0.2, 520, 46, { rot: 0.15 });
  pic(g, 'slideO', w * 0.5, 530, 140, { shadow: 'rgba(10,20,60,.45)' });
  g.restore();
  // the catch line on a knitted ribbon
  let y = 588;
  g.fillStyle = INK; g.beginPath(); g.moveTo(m - 10, y - 4); g.lineTo(w - m + 10, y - 4); g.lineTo(w - m - 6, y + 36); g.lineTo(w - m + 10, y + 76); g.lineTo(m - 10, y + 76); g.lineTo(m + 6, y + 36); g.closePath(); g.fill();
  g.save(); g.beginPath(); g.moveTo(m - 4, y); g.lineTo(w - m + 4, y); g.lineTo(w - m - 12, y + 36); g.lineTo(w - m + 4, y + 72); g.lineTo(m - 4, y + 72); g.lineTo(m + 12, y + 36); g.closePath(); g.clip();
  knit(g, m - 10, y, iw + 20, 72, 9); g.fillStyle = PAPER; g.fillRect(m - 10, y + 9, iw + 20, 54); g.restore();
  { let ts = 25 / FS, th; while ((th = para(g, T('tag'), 0, 0, iw - 70, ts, { measure: true, lh: 1.1 })) > 60 && ts > 12) ts -= 1;
    para(g, T('tag'), w / 2, y + 36 - th / 2, iw - 70, ts, { color: RED2, lh: 1.1 }); }
  // how to play: three numbered steps
  y = section(g, m, 682, iw, g => {
    y = 704; heading(g, T('how'), m + 22, y, iw - 44, ['#3a9ad8', '#1a4a9a']); y += 80;
    const step = (n, k, draw, ih) => {
      const th = para(g, T(k), m + 72, y, iw - 196, 24, { align: 'left', measure: true }), bh = Math.max(ih + 8, th + 8);
      num(g, n, m + 44, y + 20, ['#2ab8c8', RED, '#f09a1a'][n - 1]); para(g, T(k), m + 72, y, iw - 196, 24, { align: 'left' });
      draw(w - m - 62, y + bh / 2 - 2); y += bh + 14;
    };
    step(1, 's1', (cx, cy) => { pic(g, 'fish', cx - 6, cy + 14, 46, { rot: 0.1 }); pic(g, 'gold', cx + 14, cy - 22, 44, { rot: -0.2 }); }, 100);
    step(2, 's2', (cx, cy) => { pic(g, 'crev', cx, cy + 30, 40); pic(g, 'slideN', cx, cy - 12, 50, { rot: -0.25 }); }, 110);
    step(3, 's3', (cx, cy) => { g.save(); g.beginPath(); g.arc(cx, cy, 54, 0, 7); g.clip(); avalanche(g, cx - 70, cx + 70, cy + 10, 70, 8); g.restore(); pic(g, 'slideN', cx + 4, cy + 30, 40); }, 104);
    return y + 4; });
  // controls
  y += 18; const cy0 = y;
  y = section(g, m, cy0, iw, g => {
    y += 22; heading(g, T('ctl'), m + 22, y, iw - 44, ['#3a9ad8', '#1a4a9a']); y += 78;
    const lx = m + 100;
    pic(g, 'lever', lx, y + 72, 140);
    g.fillStyle = INK; for (const [dx, dy, r] of [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]) { g.save(); g.translate(lx + dx * 74, y + 62 + dy * 68); g.rotate(r * Math.PI / 2); g.beginPath(); g.moveTo(0, -13); g.lineTo(12, 7); g.lineTo(-12, 7); g.closePath(); g.fill(); g.restore(); }
    const ax = m + 268, bx = m + 388;
    pic(g, 'btnA', ax, y + 56, 62); text(g, 'A', ax, y + 50, 30, { font: FDL, weight: 400, color: '#fff' });
    pic(g, 'btnB', bx, y + 56, 62); text(g, 'B', bx, y + 50, 30, { font: FDL, weight: 400, color: INK });
    text(g, N('pgJump'), ax, y + 104, 22, { max: 118 }); text(g, N('pgDash'), bx, y + 104, 24, { max: 118 });
    y += 160;
    text(g, '← → ' + N('pgSteer'), lx, y + 4, 24, { max: 200 });
    text(g, '↑ ↓ ' + N('pgTuck'), m + 330, y + 4, 22, { max: 220 }); y += 40;
    // the dash tip: the fish meter and the fish that fill it
    { const th = para(g, T('tip'), 0, 0, iw - 196, 24, { measure: true }), nh = Math.max(116, th + 30);
      g.fillStyle = '#e6f4fc'; rr(g, m + 20, y, iw - 40, nh, 12); g.fill(); g.strokeStyle = '#9ad0ee'; g.lineWidth = 2; rr(g, m + 20, y, iw - 40, nh, 12); g.stroke();
      pic(g, 'fish', m + 86, y + nh / 2 - 12, 50);
      { const bw = 84, bx2 = m + 86 - bw / 2, by = y + nh / 2 + 24; g.fillStyle = INK; rr(g, bx2 - 3, by - 3, bw + 6, 18, 9); g.fill(); const gr = g.createLinearGradient(bx2, 0, bx2 + bw, 0); gr.addColorStop(0, '#5cb0d8'); gr.addColorStop(1, '#b4eaff'); g.fillStyle = gr; rr(g, bx2, by, bw * 0.7, 12, 6); g.fill(); }
      para(g, T('tip'), m + 154, y + nh / 2 - th / 2, iw - 196, 24, { align: 'left', color: '#1a4a7a' });
      y += nh + 18; }
    return y; });
  // footer: the price on a lift ticket; the colony seeing him off either side
  const fy = Math.max(y + 24, h - 170);
  if (fy - y > 120) {
    const top = Math.max(y + 14, fy - 230);
    g.save(); g.beginPath(); g.rect(14, top, w - 28, h - top - 14); g.clip();
    aurora(g, 0, top, w, 200, 12, [['80,255,170', 0.3, 1]]);
    peaks(g, 0, w, fy + 70, 80, 23, { layers: [['#2a4a7a', '#1a3460', 0.8], ['#3a5e94', '#244a7a', 1]] });
    g.restore();
    pic(g, 'norda', m + 66, fy + 50, 140, { shadow: 'rgba(0,0,0,.5)' });
    pic(g, 'c2', w - m - 52, fy + 60, 110, { shadow: 'rgba(0,0,0,.5)' });
  }
  y = fy;
  ticket(g, w / 2 - 128, y, 256, 104, '#1a4a9a', (x, yy, ww, hh) => {
    const gr = g.createLinearGradient(0, yy, 0, yy + hh); gr.addColorStop(0, '#3a8ad8'); gr.addColorStop(1, '#14306a'); g.fillStyle = gr; g.fillRect(x, yy, ww, hh);
    for (let i = 0; i < 5; i++) flake(g, x + 20 + i * 44, yy + hh * (0.25 + (i % 2) * 0.5), 9, 'rgba(255,255,255,.2)');
    text(g, T('play'), x + ww / 2, yy + hh * 0.3, 22, { font: FD, weight: 400, color: '#fff', max: ww - 20 });
    text(g, '¥100', x + ww / 2, yy + hh * 0.68, 34, { font: FDL, weight: 400, color: '#ffe27a', stroke: INK, sw: 6 });
  });
  emblem(g, w / 2 + 110, y + 18, 28, 'SUMMIT COLONY', '#fff', 0.5, 0.25);
  text(g, '© 2026 CALMDUST', w / 2, y + 136, 18, { font: FDL, weight: 400, color: 'rgba(220,240,255,.6)' });
  return y + 150 - h;
}
function cardCast(g, w, h) {
  const m = 26, iw = w - m * 2;
  sky(g, 0, 0, w, h, [[0, '#06102a'], [0.2, '#14305a'], [0.3, '#2a6a9a'], [0.36, '#14305a'], [1, '#0a1838']]);
  aurora(g, 0, 0, w, 520, 17);
  K().stars(g, 0, 0, w, 600, 70, 29, '#e8f6ff');
  text(g, T('cast'), w / 2, 70, 46, { font: FD, weight: 400, color: '#fff', stroke: '#1a4a9a', sw: 12, max: iw - 20 });
  // Pino: cheering in a circle of the canyon under the aurora, the colony behind him
  { const cx = w / 2, cy = 300;
    g.save(); g.beginPath(); g.arc(cx, cy - 4, 184, 0, 7); g.clip();
    sky(g, cx - 190, cy - 190, 380, 380, [[0, '#14305a'], [0.6, '#3a78a8'], [1, '#f2b8c6']]);
    aurora(g, cx - 190, cy - 190, 380, 260, 21);
    peaks(g, cx - 190, cx + 190, cy + 60, 120, 17);
    { const gr = g.createLinearGradient(0, cy + 60, 0, cy + 190); gr.addColorStop(0, '#c6d9f6'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(cx - 190, cy + 60, 380, 130); }
    bunting(g, cx - 200, cy - 60, cx + 200, cy - 80, 40, 9, 20, 3);
    pic(g, 'c1', cx - 130, cy + 96, 88); pic(g, 'c4', cx + 132, cy + 100, 84); pic(g, 'c3', cx - 70, cy + 120, 70, { alpha: 0.95 });
    snowfall(g, cx - 190, cy - 190, 380, 380, 40, 8, 0.6);
    g.restore();
    g.strokeStyle = '#bfeaff'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy - 4, 184, 0, 7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy - 4, 194, 0, 7); g.stroke();
    pic(g, 'cheer', cx + 6, cy + 30, 250, { shadow: 'rgba(0,0,0,.45)' });
    // the name: a knitted ribbon over the bottom of the circle
    const py = 470; g.fillStyle = INK; rr(g, m + 14, py, iw - 28, 74, 12); g.fill();
    g.save(); rr(g, m + 18, py + 4, iw - 36, 66, 9); g.clip(); knit(g, m + 18, py + 4, iw - 36, 66, 8); g.fillStyle = PAPER; g.fillRect(m + 26, py + 12, iw - 52, 50); g.restore();
    text(g, N('pgNPino'), w / 2, py + 30, 30, { font: FD, weight: 400, color: RED2, max: iw - 90 });
    text(g, T('pinoT'), w / 2, py + 54, 17, { color: '#5a6a8a', max: iw - 90 });
  }
  let y = 560;
  y += para(g, quote(T('pinoQ')), w / 2, y, iw - 40, 25, { color: '#d8f5ff' }) + 16;
  // Granny Norda and Kai
  y = section(g, m, y, iw, g => {
    y += 24;
    const row = (k, ih, name, title, line, col) => {
      const tw = iw - 176, th = para(g, line, 0, 0, tw, 22, { measure: true }), bh = Math.max(ih + 4, th + 62);
      pic(g, k, m + 82, y + bh / 2, ih);
      text(g, name, m + 156, y + 18, 28, { font: FD, weight: 400, color: col, align: 'left', max: tw });
      text(g, title, m + 156, y + 46, 17, { color: '#5a6a8a', align: 'left', max: tw });
      para(g, line, m + 156, y + 62, tw, 22, { align: 'left' });
      y += bh + 14;
    };
    row('norda', 120, N('pgNNorda'), T('nordaT'), quote(T('nordaQ')), '#2f5a34');
    row('kai', 120, N('pgNKai'), T('kaiT'), quote(T('kaiQ')), '#22348a');
    return y + 4; });
  // on the slope: eight across two rows
  y += 18; y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('slope'), m + 22, y, iw - 44, ['#2ab8c8', '#1a6a8a']); y += 74;
    const X4 = i => m + 18 + (iw - 36) * (i + 0.5) / 4, cw = (iw - 36) / 4 - 4;
    const row = (L) => {
      L.forEach(([k, ih, name, desc, col], i) => {
        const x = X4(i); pic(g, k, x, y + 42, ih);
        text(g, T(name), x, y + 94, 19, { color: INK, max: cw });
        text(g, T(desc), x, y + 118, 16, { color: col, max: cw });
      });
      y += 144;
    };
    row([['fish', 46, 'kFish', 'dFish', '#1a7ab0'], ['gold', 50, 'kGold', 'dGold', '#c87a10'], ['seal', 60, 'kSeal', 'dSeal', '#1a7ab0'], ['kick', 64, 'kKick', 'dKick', '#1a7ab0']]);
    row([['crev', 40, 'kCrev', 'dCrev', RED], ['rock', 60, 'kRock', 'dRock', RED], ['walrus', 62, 'kWal', 'dWal', RED], ['rival', 66, 'kRiv', 'dRiv', '#1a7ab0']]);
    return y + 6; });
  // score
  y += 18; y = section(g, m, y, iw, g => {
    y += 22; heading(g, T('sc'), m + 22, y, iw - 44, ['#f0a020', '#b0600a']); y += 72 + 22;
    const row = (k, ih, label, pts, col = RED) => {
      if (k) pic(g, k, m + 58, y, ih);
      g.font = `400 24px ${FDL}`; const pw = g.measureText(pts).width, lx = k ? m + 100 : m + 36, lw = w - m - 30 - pw - 14 - lx;
      const th = para(g, label, 0, 0, lw, 21, { measure: true, lh: 1.15 });
      para(g, label, lx, y - th / 2, lw, 21, { align: 'left', lh: 1.15 });
      text(g, pts, w - m - 30, y, 24, { font: FDL, weight: 400, align: 'right', color: col });
      y += Math.max(40, th + 10);
    };
    row('fish', 30, T('fishS'), '100');
    row('gold', 32, T('goldS'), '1000');
    // the flips: three grades
    for (const [wd, p, c] of [['FLIP!', '1000', '#2a8ad8'], ['DOUBLE FLIP!', '3000', '#c82a8a'], ['TRIPLE FLIP!', '6000', '#e8a010']]) {
      text(g, wd, m + 36, y, 23, { font: FDL, weight: 400, align: 'left', color: c, stroke: INK, sw: 5 });
      text(g, p, w - m - 30, y, 24, { font: FDL, weight: 400, align: 'right', color: RED }); y += 36;
    }
    y += 6;
    row('seal', 34, T('sealS'), '300');
    row(null, 0, T('cpS'), '1000');
    // the course's bonuses
    y += 2; g.strokeStyle = '#a8c8e6'; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(m + 30, y - 18); g.lineTo(w - m - 30, y - 18); g.stroke(); g.setLineDash([]);
    row(null, 0, T('gapS'), '100', '#1a4a9a'); row(null, 0, T('placeS'), '20000', '#1a4a9a'); row(null, 0, T('bAll'), '10000', '#1a4a9a'); row(null, 0, T('bNo'), '5000', '#1a4a9a');
    y += 4;
    g.fillStyle = '#fff0c4'; rr(g, m + 20, y - 8, iw - 40, 50, 25); g.fill();
    text(g, T('ext'), w / 2, y + 17, 21, { color: '#a85200', max: iw - 64 });
    return y + 58; });
  // a string of pennants along the bottom
  y = Math.max(y + 10, h - 70);
  bunting(g, -10, y, w + 10, y + 8, 22, 11, 30, 21);
  return y + 50 - h;
}

/* ---------------- marquee, side art, control panel ---------------- */
function marquee(g, w, h) {
  sky(g, 0, 0, w, h, [[0, '#06102a'], [0.5, '#16365e'], [0.85, '#3a78a8'], [1, '#f2b8c6']]);
  aurora(g, 0, 0, w, h * 0.9, 5);
  K().stars(g, 0, 0, w, h * 0.6, 120, 5, '#e8f6ff');
  peaks(g, 0, w, h * 0.86, h * 0.36, 2);
  { const gr = g.createLinearGradient(0, h * 0.84, 0, h); gr.addColorStop(0, '#c6d9f6'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, h * 0.84, w, h * 0.16); }
  // the avalanche pouring in from the left, Pino just ahead of it; fish and a seal on the right
  avalanche(g, -40, w * 0.16, h * 1.02, h * 0.8, 3);
  trail(g, [[w * 0.14, h * 0.9], [w * 0.2, h * 0.86], [w * 0.25, h * 0.84]], h * 0.06, 2);
  pic(g, 'slideO', w * 0.28, h * 0.7, h * 0.5, { shadow: 'rgba(10,20,60,.45)' });
  pic(g, 'gold', w * 0.75, h * 0.3, h * 0.22, { rot: -0.2 }); pic(g, 'fish', w * 0.81, h * 0.58, h * 0.18, { rot: 0.1 });
  pic(g, 'seal', w * 0.91, h * 0.8, h * 0.3); pic(g, 'kick', w * 0.71, h * 0.82, h * 0.26);
  snowfall(g, 0, 0, w, h, 60, 9, 0.7);
  logo(g, w / 2, h * 0.44, w * 0.38, h * 0.4);
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.12, 'rgba(0,0,0,0)'); v.addColorStop(0.88, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
// the side of the cabinet (the front edge on the right; the upper right is cut away for the screen): a poster — the
// aurora over the peaks, the avalanche bursting over the top of the canyon, Pino rocketing down it at us in a spray of
// powder, the title, and the colony at the bottom waving him on beside Granny Norda and Kai
function side(g, w, h, s, safe) {
  const B = K();
  sky(g, 0, 0, w, h, [[0, '#040c22'], [0.22, '#122a54'], [0.4, '#2a6a9a'], [0.46, '#8ab8e0'], [1, '#0a1838']]);
  aurora(g, 0, 0, w, h * 0.4, 31);
  B.stars(g, 0, 0, w, h * 0.3, 200, 5, '#e8f6ff');
  peaks(g, 0, w, h * 0.42, w * 0.28, 41);
  // the canyon running down at us, the avalanche at its head
  canyon(g, w * 0.5, h * 0.41, -w * 0.2, w * 1.2, h * 0.86, w * 0.4, w * 0.6);
  avalanche(g, w * 0.18, w * 0.82, h * 0.43, w * 0.3, 7);
  trail(g, [[w * 0.5, h * 0.44], [w * 0.42, h * 0.5], [w * 0.36, h * 0.55]], w * 0.06, 9);
  pic(g, 'gold', w * 0.78, h * 0.54, w * 0.12, { rot: -0.2 }); pic(g, 'fish', w * 0.18, h * 0.6, w * 0.1, { rot: 0.15 }); pic(g, 'fish', w * 0.3, h * 0.5, w * 0.07, { rot: 0.1 });
  pic(g, 'slideO', w * 0.5, h * 0.55, w * 0.32, { rot: -0.04, shadow: 'rgba(10,20,60,.5)' });
  snowfall(g, 0, 0, w, h * 0.86, 160, 11, 0.8);
  // the snowfield at the bottom with the colony
  { const gr = g.createLinearGradient(0, h * 0.84, 0, h); gr.addColorStop(0, '#dce8f8'); gr.addColorStop(1, '#8aa8d8'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, h * 0.86); g.quadraticCurveTo(w * 0.5, h * 0.82, w, h * 0.86); g.lineTo(w, h); g.lineTo(0, h); g.fill(); }
  bunting(g, -20, h * 0.8, w + 20, h * 0.82, h * 0.03, 12, w * 0.05, 12);
  // the title (kept inside what the cabinet shows of the side: BBArt.fit)
  const ly = h * 0.69, F = B.fit ? B.fit(safe, w, ly - w * 0.16, ly + w * 0.18) : { cx: w / 2, w };
  const sz = logo(g, F.cx, ly, Math.min(w * 0.86, F.w), w * 0.13);
  text(g, 'ICE CANYON RUN', F.cx, ly + sz * 1.22, w * 0.036, { font: FDL, weight: 400, color: '#e6f6ff', stroke: INK, sw: w * 0.012, ls: 5, max: F.w * 0.9 });
  pic(g, 'norda', w * 0.14, h * 0.92, w * 0.24, { shadow: 'rgba(0,0,0,.4)' });
  pic(g, 'c1', w * 0.34, h * 0.94, w * 0.15); pic(g, 'c2', w * 0.48, h * 0.95, w * 0.14); pic(g, 'c3', w * 0.62, h * 0.94, w * 0.15);
  pic(g, 'kai', w * 0.84, h * 0.91, w * 0.28, { shadow: 'rgba(0,0,0,.4)' });
  emblem(g, w * 0.86, h * 0.56, w * 0.06, 'SUMMIT COLONY', '#fff', 0.45, -0.2);
  B.vignette(g, w, h, 0.4);
  B.grain(g, w, h, 5000, 0.05, 7);
}
function panel(g, w, h, L) {
  // a deep navy panel with drifting snowflakes, a knitted band along the front edge
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#14305a'); gr.addColorStop(1, '#0a1838'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  aurora(g, 0, 0, w, h * 0.7, 2, [['80,255,170', 0.2, 1], ['90,200,255', 0.14, 0.8]]);
  snowfall(g, 0, 0, w, h - 60, 120, 13, 0.5);
  knit(g, 0, h - 46, w, 46, 16); g.fillStyle = '#bfeaff'; g.fillRect(0, h - 52, w, 6);
  const X = x => (x / (L.bw) + 0.5) * w, Y = z => (z / L.len + 0.5) * h;
  const lx = X(L.stick[0]), ly = Y(L.stick[1]);
  g.strokeStyle = 'rgba(191,234,255,.5)'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 96, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.translate(lx, ly); g.rotate(i * Math.PI / 4); g.fillStyle = i % 2 ? 'rgba(191,234,255,.35)' : 'rgba(191,234,255,.85)'; g.beginPath(); g.moveTo(0, -112); g.lineTo(10, -96); g.lineTo(-10, -96); g.fill(); g.restore(); }
  text(g, N('pgSteer') + ' ・ ' + N('pgTuck'), lx, ly + 134, 26, { color: '#e6f6ff', max: 360 });
  const lab = (xy, s, col) => { const x = X(xy[0]), y = Y(xy[1]); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 64, 0, 7); g.stroke(); text(g, s, x, y + 106, 26, { color: col, max: 240 }); };
  lab(L.a, 'A  ' + N('pgJump'), '#ff7a8a'); lab(L.b, 'B  ' + N('pgDash'), '#ffd23f');
  const sx = X(L.start[0]), sy = Y(L.start[1]); text(g, '1P START', sx, sy + 62, 24, { font: FDL, weight: 400, color: '#ffd23f' });
  logo(g, w * 0.53, h * 0.6, w * 0.24, 70);
  pic(g, 'slideN', w * 0.33, h * 0.64, 110);
}

window.PENGUIN_CAB = Object.assign(CAB, {
  T, TX,
  marquee, side,
  logo,
  card(g, w, h, s) {
    const fn = s === 'L' ? cardHow : cardCast; let over = 0;
    for (FS = 1; FS > 0.7; FS -= 0.05) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.restore(); over = fn(g, w, h); if (over <= 0) break; }
    if (over > 0) console.warn('penguin cab: card', s, 'runs over', CAB.lang, Math.round(over));
    FS = 1;
  },
  panel,
});
})();

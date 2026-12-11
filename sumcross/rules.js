/* サムクロス — the rules course: what the game is, how to put a digit, a cell read two ways, then the five techniques of the
   levels (のこり1マス・ひとつだけの組・入る数のはば・組み合わせ・もしも), each SHOWN first on the real board (a ghost fingertip taps the
   cells in the order a person would read them, the cell a step is read from glows gold), then handed over: solve it with the pad.
   Built on ひとふでライン's course view (the same dialog, steps line, paper stage). Done steps: localStorage 'aicoding-sumcross-rules'. */
(function () {
'use strict';
const A = window.SumApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: {"intro":"サムクロスとは","origin":"1950年代・アメリカ（論理パズル）","players":"1人","time":"1問 2〜15分","hist":"たて・よこの合計を手がかりに数字をうめるパズルは、1950年代にアメリカのパズル雑誌で「Cross Sums」として生まれました。1980年代に日本で広まり、2000年代には世界中の新聞に載るようになりました。答えはいつもひとつで、運ではなく推理だけで解けます。","win":"白いマスに1〜9を入れます。右上の数は右に並ぶマスの合計、左下の数は下に並ぶマスの合計。同じ列に同じ数字は入りません。全部うまったらクリア。","cult":"クロスワードの文字を数字に置きかえたようなこのパズルは、暗算と論理の両方を使う頭の体操として、世代をこえて親しまれています。","b1t":"数字を入れる","b1b":"マスを<b>タップ</b>して、下の<b>数字を押す</b>と入ります。同じ数字をもう一度押すと消えます。右上の数は、右に並ぶマスの<b>合計</b>です。","b1k":"合計が合うように数字を入れよう","b1ok":"ぴったり！","b2t":"同じ列に同じ数字は入らない","b2b":"ひとつの列（たて・よこに並ぶ白マス）では、<b>同じ数字を2回使えません</b>。左下の数は<b>下に並ぶマスの合計</b>。たてとよこの両方に合うように入れます。","b2k":"たてとよこ、両方の合計を合わせよう","b2ok":"お見事！","tk":"光ったマスから考えて、全部のマスをうめよう","ok":"解けました！","finB":"ルールはここまで。まずはステージ1から、数字を入れてみましょう。"},
  en: {"intro":"What is Sum Cross?","origin":"1950s · USA (logic puzzle)","players":"1 player","time":"2–15 min a puzzle","hist":"The puzzle of filling a grid with digits from the sums across and down was born in American puzzle magazines in the 1950s as “Cross Sums”. It caught on in Japan in the 1980s and reached newspapers all over the world in the 2000s. There is always exactly one answer, reached by reasoning alone — no luck.","win":"Put 1–9 in the white cells. A clue’s upper number is the sum of the cells to its right, its lower number the sum of the cells below. No digit twice in a run. Fill every cell to win.","cult":"Like a crossword with digits for letters, it trains mental arithmetic and logic at once, and is loved across generations.","b1t":"Putting digits","b1b":"<b>Tap</b> a cell and <b>press a number</b> below. Press the same number again to clear it. A clue’s upper number is the <b>sum</b> of the cells to its right.","b1k":"Fill in the digits so the sums are right","b1ok":"Spot on!","b2t":"No digit twice in a run","b2b":"In one run (a line of white cells across or down) <b>a digit can’t be used twice</b>. A clue’s lower number is the <b>sum of the cells below</b>. Make both the across and the down sums right.","b2k":"Make both the across and the down sums right","b2ok":"Well done!","tk":"Start from the glowing cell and fill every cell","ok":"Solved!","finB":"That’s all the rules. Start with stage 1 and put in your first digits."},
  zh: {"intro":"什么是加总十字","origin":"1950年代 · 美国（逻辑谜题）","players":"1人","time":"每题 2～15分钟","hist":"根据横竖之和来填数字的谜题，诞生于1950年代美国的谜题杂志，当时叫作“Cross Sums”。1980年代在日本流行起来，2000年代登上了世界各地的报纸。答案永远只有一个，不靠运气，只靠推理就能解开。","win":"在白格里填入1～9。提示格右上的数是右边各格之和，左下的数是下方各格之和。同一条里数字不能重复。全部填满即通关。","cult":"这个谜题就像把填字游戏的字母换成了数字，能同时锻炼心算与逻辑，深受各个年龄层的喜爱。","b1t":"填数字","b1b":"<b>点按</b>格子，再<b>按下方的数字</b>。再按一次同一个数字即可清除。右上的数是右边各格的<b>和</b>。","b1k":"填入数字，让和对上吧","b1ok":"刚刚好！","b2t":"同一条里不能有相同数字","b2b":"在一条（横向或纵向连成一线的白格）里，<b>同一个数字不能用两次</b>。左下的数是<b>下方各格之和</b>。横竖两边都要对上。","b2k":"让横竖两边的和都对上吧","b2ok":"漂亮！","tk":"从发光的格子开始想，把所有格子填满吧","ok":"解开了！","finB":"规则就这些。先从第1关开始，填入数字试试吧。"},
  'zh-TW': {"intro":"什麼是加總十字","origin":"1950年代 · 美國（邏輯謎題）","players":"1人","time":"每題 2～15分鐘","hist":"依據橫豎總和來填數字的謎題，誕生於1950年代美國的謎題雜誌，當時叫作「Cross Sums」。1980年代在日本流行起來，2000年代登上了世界各地的報紙。答案永遠只有一個，不靠運氣，只靠推理就能解開。","win":"在白格裡填入1～9。提示格右上的數是右邊各格的總和，左下的數是下方各格的總和。同一條裡數字不能重複。全部填滿即通關。","cult":"這個謎題就像把填字遊戲的字母換成了數字，能同時鍛鍊心算與邏輯，深受各個年齡層的喜愛。","b1t":"填數字","b1b":"<b>點按</b>格子，再<b>按下方的數字</b>。再按一次同一個數字即可清除。右上的數是右邊各格的<b>總和</b>。","b1k":"填入數字，讓總和對上吧","b1ok":"剛剛好！","b2t":"同一條裡不能有相同數字","b2b":"在一條（橫向或縱向連成一線的白格）裡，<b>同一個數字不能用兩次</b>。左下的數是<b>下方各格的總和</b>。橫豎兩邊都要對上。","b2k":"讓橫豎兩邊的總和都對上吧","b2ok":"漂亮！","tk":"從發光的格子開始想，把所有格子填滿吧","ok":"解開了！","finB":"規則就這些。先從第1關開始，填入數字試試吧。"},
  ko: {"intro":"합계 크로스란","origin":"1950년대 · 미국(논리 퍼즐)","players":"1명","time":"한 문제 2~15분","hist":"가로·세로의 합을 단서로 숫자를 채우는 퍼즐은 1950년대 미국 퍼즐 잡지에서 ‘Cross Sums’라는 이름으로 탄생했습니다. 1980년대에 일본에서 널리 퍼졌고, 2000년대에는 전 세계 신문에 실리게 되었습니다. 답은 언제나 하나이며, 운이 아니라 추리만으로 풀 수 있습니다.","win":"흰 칸에 1~9를 넣습니다. 힌트의 오른쪽 위 수는 오른쪽 칸들의 합, 왼쪽 아래 수는 아래 칸들의 합입니다. 같은 줄에 같은 숫자는 들어가지 않습니다. 모두 채우면 클리어.","cult":"크로스워드의 글자를 숫자로 바꾼 듯한 이 퍼즐은 암산과 논리를 함께 쓰는 두뇌 체조로 세대를 넘어 사랑받고 있습니다.","b1t":"숫자 넣기","b1b":"칸을 <b>탭</b>하고 아래 <b>숫자를 누르면</b> 들어갑니다. 같은 숫자를 다시 누르면 지워집니다. 오른쪽 위 수는 오른쪽 칸들의 <b>합</b>입니다.","b1k":"합이 맞도록 숫자를 넣어 보세요","b1ok":"딱 맞아요!","b2t":"같은 줄에 같은 숫자는 안 돼요","b2b":"한 줄(가로나 세로로 이어진 흰 칸)에서는 <b>같은 숫자를 두 번 쓸 수 없습니다</b>. 왼쪽 아래 수는 <b>아래 칸들의 합</b>입니다. 가로와 세로 모두 맞도록 넣으세요.","b2k":"가로와 세로 합을 모두 맞춰 보세요","b2ok":"훌륭해요!","tk":"빛나는 칸부터 생각해서 모든 칸을 채워 보세요","ok":"풀었어요!","finB":"규칙은 여기까지예요. 먼저 스테이지 1부터 숫자를 넣어 보세요."},
  es: {"intro":"¿Qué es Sumas cruzadas?","origin":"Década de 1950 · EE. UU. (puzle de lógica)","players":"1 jugador","time":"2–15 min por puzle","hist":"Este puzle, en el que se llena una cuadrícula con cifras a partir de las sumas horizontales y verticales, nació en revistas de pasatiempos estadounidenses en la década de 1950 con el nombre de “Cross Sums”. Se popularizó en Japón en la de 1980 y llegó a periódicos de todo el mundo en la de 2000. Siempre tiene una única solución, a la que se llega solo razonando, sin suerte.","win":"Pon cifras del 1 al 9 en las casillas blancas. El número de arriba de una pista es la suma de las casillas a su derecha; el de abajo, la de las casillas de debajo. Sin cifras repetidas en una línea. Llena todas las casillas para ganar.","cult":"Como un crucigrama con cifras en lugar de letras, entrena a la vez el cálculo mental y la lógica, y gusta a todas las edades.","b1t":"Poner cifras","b1b":"<b>Toca</b> una casilla y <b>pulsa un número</b> abajo. Pulsa el mismo número otra vez para borrarlo. El número de arriba de una pista es la <b>suma</b> de las casillas a su derecha.","b1k":"Pon las cifras para que las sumas cuadren","b1ok":"¡Exacto!","b2t":"Sin cifras repetidas en una línea","b2b":"En una línea (casillas blancas seguidas, en horizontal o en vertical) <b>no se puede usar una cifra dos veces</b>. El número de abajo de una pista es la <b>suma de las casillas de debajo</b>. Haz que cuadren las sumas en horizontal y en vertical.","b2k":"Haz que cuadren las sumas en horizontal y en vertical","b2ok":"¡Muy bien!","tk":"Empieza por la casilla que brilla y llénalas todas","ok":"¡Resuelto!","finB":"Eso es todo. Empieza por la fase 1 y pon tus primeras cifras."},
  fr: {"intro":"Qu’est-ce que Sum Cross ?","origin":"Années 1950 · États-Unis (casse-tête logique)","players":"1 joueur","time":"2–15 min par grille","hist":"L’idée de remplir une grille de chiffres à partir des sommes horizontales et verticales est née dans les magazines de jeux américains des années 1950, sous le nom de « Cross Sums ». Le jeu a pris au Japon dans les années 1980, puis a gagné les journaux du monde entier dans les années 2000. Il y a toujours une seule solution, trouvée par le seul raisonnement — sans aucune chance.","win":"Placez 1–9 dans les cases blanches. Le nombre du haut d’un indice est la somme des cases à sa droite, celui du bas la somme des cases en dessous. Jamais deux fois le même chiffre dans une ligne. Remplissez toutes les cases pour gagner.","cult":"Comme des mots croisés où les chiffres remplacent les lettres, il exerce à la fois le calcul mental et la logique, et plaît à toutes les générations.","b1t":"Placer les chiffres","b1b":"<b>Touchez</b> une case et <b>appuyez sur un chiffre</b> en dessous. Appuyez de nouveau sur le même chiffre pour l’effacer. Le nombre du haut d’un indice est la <b>somme</b> des cases à sa droite.","b1k":"Placez les chiffres pour que les sommes tombent juste","b1ok":"Pile poil !","b2t":"Pas de chiffre en double dans une ligne","b2b":"Dans une ligne (une suite de cases blanches, horizontale ou verticale), <b>un chiffre ne peut pas servir deux fois</b>. Le nombre du bas d’un indice est la <b>somme des cases en dessous</b>. Faites tomber juste les sommes horizontales et verticales.","b2k":"Faites tomber juste les sommes horizontales et verticales","b2ok":"Bravo !","tk":"Partez de la case lumineuse et remplissez toutes les cases","ok":"Résolu !","finB":"C’est tout pour les règles. Commencez par le niveau 1 et placez vos premiers chiffres."},
  pt: {"intro":"O que é Soma Cruzada?","origin":"Anos 1950 · EUA (quebra-cabeça de lógica)","players":"1 jogador","time":"2–15 min por desafio","hist":"O quebra-cabeça de preencher uma grade com dígitos a partir das somas na horizontal e na vertical nasceu nas revistas de passatempos americanas dos anos 1950, com o nome “Cross Sums”. Pegou no Japão nos anos 1980 e chegou a jornais do mundo todo nos anos 2000. Sempre há uma única resposta, alcançada só com raciocínio — sem sorte.","win":"Coloque de 1 a 9 nas casas brancas. O número de cima de uma pista é a soma das casas à direita; o de baixo, a soma das casas abaixo. Nenhum dígito se repete numa linha. Preencha todas as casas para vencer.","cult":"Como uma palavra cruzada com dígitos no lugar das letras, treina cálculo mental e lógica ao mesmo tempo e é querido por todas as gerações.","b1t":"Colocando dígitos","b1b":"<b>Toque</b> numa casa e <b>aperte um número</b> abaixo. Aperte o mesmo número de novo para apagar. O número de cima de uma pista é a <b>soma</b> das casas à direita.","b1k":"Coloque os dígitos para as somas baterem","b1ok":"Na mosca!","b2t":"Nada de dígito repetido na linha","b2b":"Numa linha (uma sequência de casas brancas na horizontal ou na vertical), <b>um dígito não pode ser usado duas vezes</b>. O número de baixo de uma pista é a <b>soma das casas abaixo</b>. Acerte as somas na horizontal e na vertical.","b2k":"Acerte as somas na horizontal e na vertical","b2ok":"Muito bem!","tk":"Comece pela casa brilhante e preencha todas as casas","ok":"Resolvido!","finB":"Essas são todas as regras. Comece pela fase 1 e coloque seus primeiros dígitos."},
  de: {"intro":"Was ist Summenkreuz?","origin":"1950er · USA (Logikrätsel)","players":"1 Spieler","time":"2–15 Min. pro Rätsel","hist":"Das Rätsel, ein Gitter anhand waagerechter und senkrechter Summen mit Ziffern zu füllen, entstand in den 1950er-Jahren in amerikanischen Rätselheften als „Cross Sums“. In den 1980ern wurde es in Japan populär, in den 2000ern erschien es in Zeitungen auf der ganzen Welt. Es gibt immer genau eine Lösung, und die findet man allein durch Nachdenken – ganz ohne Glück.","win":"Trage 1–9 in die weißen Felder ein. Die obere Zahl eines Hinweises ist die Summe der Felder rechts davon, die untere die Summe der Felder darunter. Keine Ziffer doppelt in einer Reihe. Fülle alle Felder, um zu gewinnen.","cult":"Wie ein Kreuzworträtsel mit Ziffern statt Buchstaben trainiert es Kopfrechnen und Logik zugleich und begeistert alle Generationen.","b1t":"Ziffern eintragen","b1b":"<b>Tippe</b> auf ein Feld und <b>drücke unten eine Zahl</b>. Drückst du dieselbe Zahl noch einmal, wird sie gelöscht. Die obere Zahl eines Hinweises ist die <b>Summe</b> der Felder rechts davon.","b1k":"Trage die Ziffern so ein, dass die Summen stimmen","b1ok":"Genau richtig!","b2t":"Keine Ziffer doppelt in einer Reihe","b2b":"In einer Reihe (weiße Felder waagerecht oder senkrecht hintereinander) <b>darf keine Ziffer zweimal vorkommen</b>. Die untere Zahl eines Hinweises ist die <b>Summe der Felder darunter</b>. Bring die waagerechten und die senkrechten Summen zum Stimmen.","b2k":"Bring waagerechte und senkrechte Summen zum Stimmen","b2ok":"Gut gemacht!","tk":"Fang beim leuchtenden Feld an und fülle alle Felder","ok":"Gelöst!","finB":"Das sind alle Regeln. Fang mit Stufe 1 an und trage deine ersten Ziffern ein."},
  ru: {"intro":"Что такое Sum Cross?","origin":"1950-е · США (логическая головоломка)","players":"1 игрок","time":"2–15 мин на задачу","hist":"Головоломка, где сетку заполняют цифрами по суммам по горизонтали и вертикали, появилась в 1950-х в американских журналах головоломок под названием «Cross Sums». В 1980-х она стала популярна в Японии, а в 2000-х попала в газеты по всему миру. Ответ всегда один, и найти его можно только рассуждением — без всякой удачи.","win":"Впишите цифры 1–9 в белые клетки. Верхнее число подсказки — сумма клеток справа, нижнее — сумма клеток ниже. В одном ряду цифры не повторяются. Заполните все клетки — и вы победили.","cult":"Это словно кроссворд, где вместо букв цифры: он тренирует и устный счёт, и логику, и его любят люди всех поколений.","b1t":"Вписываем цифры","b1b":"<b>Коснитесь</b> клетки и <b>нажмите цифру</b> внизу. Нажмите ту же цифру ещё раз, чтобы стереть её. Верхнее число подсказки — это <b>сумма</b> клеток справа.","b1k":"Впишите цифры так, чтобы суммы сошлись","b1ok":"В точку!","b2t":"В ряду цифры не повторяются","b2b":"В одном ряду (белые клетки подряд по горизонтали или вертикали) <b>цифру нельзя использовать дважды</b>. Нижнее число подсказки — это <b>сумма клеток ниже</b>. Добейтесь, чтобы сошлись и горизонтальные, и вертикальные суммы.","b2k":"Сведите и горизонтальные, и вертикальные суммы","b2ok":"Отлично!","tk":"Начните со светящейся клетки и заполните все клетки","ok":"Решено!","finB":"Вот и все правила. Начните с этапа 1 и впишите первые цифры."},
  tr: {"intro":"Sum Cross nedir?","origin":"1950'ler · ABD (mantık bulmacası)","players":"1 oyuncu","time":"Bulmaca başına 2–15 dk","hist":"Rakamları yatay ve dikey toplamlara göre yerleştirme bulmacası, 1950'lerde Amerikan bulmaca dergilerinde “Cross Sums” adıyla doğdu. 1980'lerde Japonya'da yayıldı, 2000'lerde dünyanın dört bir yanındaki gazetelere ulaştı. Her zaman tek bir cevabı vardır ve şansa değil, yalnızca akıl yürütmeye dayanır.","win":"Beyaz karelere 1–9 yaz. İpucunun üstteki sayısı sağındaki karelerin, alttaki sayısı aşağısındaki karelerin toplamıdır. Bir sırada aynı rakam iki kez olmaz. Tüm kareleri doldurunca kazanırsın.","cult":"Harflerin yerini rakamların aldığı bir çengel bulmaca gibidir; zihinden hesabı ve mantığı aynı anda çalıştırır ve her kuşaktan insan tarafından sevilir.","b1t":"Rakam yazmak","b1b":"Bir kareye <b>dokun</b> ve aşağıdan <b>bir rakama bas</b>. Silmek için aynı rakama yeniden bas. İpucunun üstteki sayısı, sağındaki karelerin <b>toplamıdır</b>.","b1k":"Toplamlar tutacak şekilde rakamları yaz","b1ok":"Tam isabet!","b2t":"Bir sırada aynı rakam iki kez olmaz","b2b":"Bir sırada (yatay ya da dikey dizilmiş beyaz kareler) <b>bir rakam iki kez kullanılamaz</b>. İpucunun alttaki sayısı <b>aşağısındaki karelerin toplamıdır</b>. Hem yatay hem dikey toplamları tuttur.","b2k":"Hem yatay hem dikey toplamları tuttur","b2ok":"Harika!","tk":"Parlayan kareden başla ve tüm kareleri doldur","ok":"Çözüldü!","finB":"Kurallar bu kadar. 1. bölümle başla ve ilk rakamlarını yaz."},
  id: {"intro":"Apa itu Sum Cross?","origin":"1950-an · AS (teka-teki logika)","players":"1 pemain","time":"2–15 menit per teka-teki","hist":"Teka-teki mengisi kotak dengan angka berdasarkan jumlah mendatar dan menurun lahir di majalah teka-teki Amerika pada 1950-an dengan nama “Cross Sums”. Pada 1980-an ia populer di Jepang, dan pada 2000-an hadir di koran seluruh dunia. Jawabannya selalu tepat satu, dicapai hanya dengan nalar — tanpa keberuntungan.","win":"Isi kotak putih dengan 1–9. Angka atas pada petunjuk adalah jumlah kotak di kanannya, angka bawah jumlah kotak di bawahnya. Tak ada angka ganda dalam satu deret. Isi semua kotak untuk menang.","cult":"Seperti TTS dengan angka sebagai pengganti huruf, teka-teki ini melatih berhitung di luar kepala dan logika sekaligus, dan disukai lintas generasi.","b1t":"Mengisi angka","b1b":"<b>Ketuk</b> kotak lalu <b>tekan angka</b> di bawah. Tekan angka yang sama lagi untuk menghapusnya. Angka atas pada petunjuk adalah <b>jumlah</b> kotak di kanannya.","b1k":"Isi angka agar jumlahnya pas","b1ok":"Pas sekali!","b2t":"Tak ada angka ganda dalam deret","b2b":"Dalam satu deret (barisan kotak putih mendatar atau menurun) <b>angka tak boleh dipakai dua kali</b>. Angka bawah pada petunjuk adalah <b>jumlah kotak di bawahnya</b>. Buat jumlah mendatar dan menurun sama-sama pas.","b2k":"Buat jumlah mendatar dan menurun pas","b2ok":"Hebat!","tk":"Mulai dari kotak yang bersinar dan isi semua kotak","ok":"Terpecahkan!","finB":"Itu semua aturannya. Mulai dari tahap 1 dan isi angka pertamamu."},
  hi: {"intro":"जोड़ क्रॉस क्या है?","origin":"1950 का दशक · अमेरिका (तर्क पहेली)","players":"1 खिलाड़ी","time":"प्रति पहेली 2–15 मिनट","hist":"आड़े और खड़े जोड़ों से ग्रिड में अंक भरने वाली यह पहेली 1950 के दशक में अमेरिकी पहेली पत्रिकाओं में “Cross Sums” नाम से शुरू हुई। 1980 के दशक में यह जापान में लोकप्रिय हुई और 2000 के दशक में दुनिया भर के अख़बारों में छपने लगी। इसका उत्तर हमेशा एक ही होता है, जो सिर्फ़ तर्क से मिलता है — किस्मत से नहीं।","win":"सफ़ेद खानों में 1–9 भरें। सुराग का ऊपर वाला अंक दाईं ओर के खानों का जोड़ है, नीचे वाला अंक नीचे के खानों का। एक लाइन में कोई अंक दो बार नहीं। सारे खाने भरते ही जीत।","cult":"अक्षरों की जगह अंकों वाली क्रॉसवर्ड जैसी यह पहेली मानसिक गणित और तर्क दोनों को एक साथ निखारती है, और हर पीढ़ी को पसंद है।","b1t":"अंक भरना","b1b":"खाने पर <b>टैप</b> करें और नीचे <b>अंक दबाएँ</b>। मिटाने के लिए वही अंक फिर दबाएँ। सुराग का ऊपर वाला अंक दाईं ओर के खानों का <b>जोड़</b> है।","b1k":"अंक ऐसे भरें कि जोड़ सही हों","b1ok":"बिल्कुल सही!","b2t":"एक लाइन में कोई अंक दो बार नहीं","b2b":"एक लाइन (आड़ी या खड़ी कतार के सफ़ेद खाने) में <b>कोई अंक दो बार नहीं आ सकता</b>। सुराग का नीचे वाला अंक <b>नीचे के खानों का जोड़</b> है। आड़े और खड़े, दोनों जोड़ सही करें।","b2k":"आड़े और खड़े दोनों जोड़ सही करें","b2ok":"शाबाश!","tk":"चमकते खाने से शुरू करें और सारे खाने भरें","ok":"हल हो गया!","finB":"बस इतने ही नियम हैं। चरण 1 से शुरू करें और अपने पहले अंक भरें।"},
  ar: {"intro":"عن لعبة تقاطع المجاميع","origin":"عقد 1950 · الولايات المتحدة (لغز منطقي)","players":"1 لاعب","time":"2–15 دقيقة للغز","hist":"وُلد لغز ملء الشبكة بالأرقام وفق المجاميع الأفقية والعمودية في مجلات الألغاز الأمريكية في عقد 1950 باسم «Cross Sums». انتشر في اليابان في عقد 1980، ووصل إلى صحف العالم كله في عقد 2000. وله دائمًا حل واحد فقط، يُبلغ بالاستنتاج وحده دون حظ.","win":"ضع 1–9 في الخانات البيضاء. الرقم العلوي في الدليل هو مجموع الخانات على يمينه، والسفلي مجموع الخانات تحته. لا يتكرر رقم في الخط نفسه. املأ كل الخانات لتفوز.","cult":"كأنها كلمات متقاطعة بالأرقام بدل الحروف، تدرّب الحساب الذهني والمنطق معًا، ويحبها الناس من كل الأجيال.","b1t":"إدخال الأرقام","b1b":"<b>المس</b> خانة ثم <b>اضغط رقمًا</b> بالأسفل. اضغط الرقم نفسه مرة أخرى لمسحه. الرقم العلوي في الدليل هو <b>مجموع</b> الخانات على يمينه.","b1k":"املأ الأرقام لتصح المجاميع","b1ok":"تمامًا!","b2t":"لا يتكرر رقم في الخط","b2b":"في الخط الواحد (صف من الخانات البيضاء أفقيًا أو عموديًا) <b>لا يُستخدم الرقم مرتين</b>. الرقم السفلي في الدليل هو <b>مجموع الخانات تحته</b>. اجعل المجموعين الأفقي والعمودي صحيحين.","b2k":"اجعل المجموعين الأفقي والعمودي صحيحين","b2ok":"أحسنت!","tk":"ابدأ من الخانة المضيئة واملأ كل الخانات","ok":"تم الحل!","finB":"هذه كل القواعد. ابدأ بالمرحلة 1 وضع أرقامك الأولى."},
};
const w = k => (W[A.LANG] || W.en)[k] || W.en[k];
const U = {
  ja: {"prev":"前へ","next":"次へ","close":"閉じる","again":"もう一度","demo":"お手本","turn":"あなたの番","replay":"お手本を見る","finT":"準備ができました！","play":"ステージで遊ぶ","step":"ステップ","hist":"歴史","winL":"勝ち方","cultL":"文化","originL":"発祥","playersL":"人数","timeL":"1問の目安"},
  en: {"prev":"Back","next":"Next","close":"Close","again":"Try again","demo":"Example","turn":"Your turn","replay":"Watch the example","finT":"You’re ready!","play":"Play the stages","step":"Step","hist":"History","winL":"How to win","cultL":"Culture","originL":"Origin","playersL":"Players","timeL":"Time per puzzle"},
  zh: {"prev":"上一步","next":"下一步","close":"关闭","again":"再试一次","demo":"示范","turn":"轮到你了","replay":"看示范","finT":"准备好了！","play":"去闯关","step":"步骤","hist":"历史","winL":"胜利条件","cultL":"文化","originL":"起源","playersL":"人数","timeL":"每题时长"},
  'zh-TW': {"prev":"上一步","next":"下一步","close":"關閉","again":"再試一次","demo":"示範","turn":"輪到你了","replay":"看示範","finT":"準備好了！","play":"去闖關","step":"步驟","hist":"歷史","winL":"勝利條件","cultL":"文化","originL":"起源","playersL":"人數","timeL":"每題時間"},
  ko: {"prev":"이전","next":"다음","close":"닫기","again":"다시 하기","demo":"시범","turn":"내 차례","replay":"시범 보기","finT":"준비 완료!","play":"스테이지 하러 가기","step":"단계","hist":"역사","winL":"승리 조건","cultL":"문화","originL":"기원","playersL":"인원","timeL":"한 문제 시간"},
  es: {"prev":"Atrás","next":"Siguiente","close":"Cerrar","again":"Otra vez","demo":"Ejemplo","turn":"Tu turno","replay":"Ver el ejemplo","finT":"¡Listo!","play":"Jugar las fases","step":"Paso","hist":"Historia","winL":"Cómo ganar","cultL":"Cultura","originL":"Origen","playersL":"Jugadores","timeL":"Tiempo por reto"},
  fr: {"prev":"Retour","next":"Suivant","close":"Fermer","again":"Réessayer","demo":"Exemple","turn":"À vous","replay":"Voir l’exemple","finT":"Vous êtes prêt !","play":"Jouer les niveaux","step":"Étape","hist":"Histoire","winL":"Comment gagner","cultL":"Culture","originL":"Origine","playersL":"Joueurs","timeL":"Durée par défi"},
  pt: {"prev":"Voltar","next":"Próximo","close":"Fechar","again":"De novo","demo":"Exemplo","turn":"Sua vez","replay":"Ver o exemplo","finT":"Tudo pronto!","play":"Jogar as fases","step":"Passo","hist":"História","winL":"Como vencer","cultL":"Cultura","originL":"Origem","playersL":"Jogadores","timeL":"Tempo por desafio"},
  de: {"prev":"Zurück","next":"Weiter","close":"Schließen","again":"Nochmal","demo":"Vorführung","turn":"Du bist dran","replay":"Vorführung ansehen","finT":"Bereit!","play":"Zu den Stufen","step":"Schritt","hist":"Geschichte","winL":"So gewinnt man","cultL":"Kultur","originL":"Herkunft","playersL":"Spieler","timeL":"Zeit pro Rätsel"},
  ru: {"prev":"Назад","next":"Далее","close":"Закрыть","again":"Ещё раз","demo":"Пример","turn":"Ваш ход","replay":"Смотреть пример","finT":"Всё готово!","play":"К уровням","step":"Шаг","hist":"История","winL":"Как победить","cultL":"Культура","originL":"Происхождение","playersL":"Игроки","timeL":"Время на задачу"},
  tr: {"prev":"Geri","next":"İleri","close":"Kapat","again":"Tekrar dene","demo":"Örnek","turn":"Sıra sende","replay":"Örneği izle","finT":"Hazırsın!","play":"Aşamalara git","step":"Adım","hist":"Tarih","winL":"Nasıl kazanılır","cultL":"Kültür","originL":"Köken","playersL":"Oyuncular","timeL":"Bulmaca başına süre"},
  id: {"prev":"Kembali","next":"Lanjut","close":"Tutup","again":"Coba lagi","demo":"Contoh","turn":"Giliranmu","replay":"Lihat contoh","finT":"Kamu siap!","play":"Main tahapnya","step":"Langkah","hist":"Sejarah","winL":"Cara menang","cultL":"Budaya","originL":"Asal","playersL":"Pemain","timeL":"Waktu per teka-teki"},
  hi: {"prev":"पीछे","next":"आगे","close":"बंद करें","again":"फिर से","demo":"उदाहरण","turn":"आपकी बारी","replay":"उदाहरण देखें","finT":"आप तैयार हैं!","play":"स्टेज खेलें","step":"चरण","hist":"इतिहास","winL":"जीत कैसे","cultL":"संस्कृति","originL":"उद्गम","playersL":"खिलाड़ी","timeL":"प्रति पहेली समय"},
  ar: {"prev":"السابق","next":"التالي","close":"إغلاق","again":"أعد المحاولة","demo":"مثال","turn":"دورك","replay":"شاهد المثال","finT":"أنت جاهز!","play":"العب المراحل","step":"الخطوة","hist":"التاريخ","winL":"طريقة الفوز","cultL":"الثقافة","originL":"الأصل","playersL":"اللاعبون","timeL":"وقت اللغز"},
};
const u = k => (U[A.LANG] || U.en)[k] || U.en[k];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TW = x => window.TapWord ? TapWord.fix(x, A.LANG) : x;   // スマホ＝タップ、PC＝クリック
const T = k => A.t(k);
// the boards of the pages (each checked by tools/test.js: one solution, and its page's technique needed)
const PZ = {
  build: { w: 3, h: 3, a: '####35#12' },
  double: { w: 4, h: 3, a: '#####173#241' },
  f: { w: 5, h: 5, a: '######83###972###512###31' },
  u: { w: 5, h: 5, a: '########13##129#274##89##' },
  r: { w: 5, h: 5, a: '#######379#1253#5798#318#' },
  k: { w: 6, h: 6, a: '#########421##1943#94#97#8643##521##' },
  t: { w: 6, h: 6, a: '#######58#13#97246##413##16897#89#23' },
  hero: { w: 6, h: 6, a: '#########938##9612#31#59#9812##762##' },
};
// pages: t/b/k/ok = word keys (W) or, for the techniques, the game's own words (rule.x / rule.x.l); tq = the page's technique (1–5)
const PAGES = [
  { id: 'intro' },
  { id: 'build', t: 'b1t', b: 'b1b', k: 'b1k', ok: 'b1ok' },
  { id: 'double', t: 'b2t', b: 'b2b', k: 'b2k', ok: 'b2ok' },
  { id: 'f', r: 'f', tq: 1 }, { id: 'u', r: 'u', tq: 2 }, { id: 'r', r: 'r', tq: 3 }, { id: 'k', r: 'k', tq: 4 }, { id: 't', r: 't', tq: 5 },
  { id: '_finish' },
];
const pt = P => P.r ? T('rule.' + P.r) : w(P.t), pb = P => P.r ? T('rule.' + P.r + '.l') : w(P.b), pk = P => P.r ? w('tk') : w(P.k), pok = P => P.r ? w('ok') : w(P.ok);
const STORE = 'aicoding-sumcross-rules';
const done = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
const mark = id => { const d = done(); if (d[id]) return; d[id] = 1; try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* the view (ひとふでライン's course): a paper stage with the real board on one side (on PC the left half of the dialog, on phones between
   the text and the task), the words on the other, the steps as a line of dots. Every board page first SHOWS (a ghost fingertip taps
   each cell in the order a person reads it and the digit goes in; the cell a step is read from glows gold), then hands the board over
   (「あなたの番」) with a small number pad under the task. */
let page = 0, gen = 0, live = null, built = false, dir = 1, hero = null;
const R = {};
function build() {
  const m = $('#rulesBody');
  m.innerHTML = `<div class="hfr" dir="auto">
    <div class="hfr-stage"><div class="hfr-board"></div><span class="hfr-mode"><i></i><b></b></span><button type="button" class="hfr-replay" hidden></button></div>
    <header class="hfr-top"><div class="hfr-k"><span class="hfr-sl"></span><b class="hfr-n"></b><i class="hfr-of"></i></div>
      <button type="button" class="hfr-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <nav class="hfr-prog"><i class="hfr-track"></i><i class="hfr-fill"></i>${PAGES.map((p, i) => `<button type="button" data-go="${i}"><span>${p.id === '_finish' ? '★' : i + 1}</span></button>`).join('')}</nav></header>
    <div class="hfr-copy"><div class="hfr-head"></div><div class="hfr-tk"></div></div>
    <footer class="hfr-nav"><button type="button" class="hfr-prev"></button><button type="button" class="hfr-next go"></button></footer></div>`;
  ['stage', 'board', 'mode', 'replay', 'top', 'sl', 'n', 'of', 'x', 'prog', 'fill', 'copy', 'head', 'tk', 'nav', 'prev', 'next'].forEach(k => R[k] = m.querySelector('.hfr-' + k));
  R.root = m.querySelector('.hfr');
  R.prog.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
  // a press that lands just after the page turned by itself (a solved board moves on after 2.4 s) is not taken as a second 「次へ」
  R.prev.onclick = () => { if (Date.now() - goT > 700) go(page - 1); }; R.next.onclick = () => { if (Date.now() - goT > 700) go(page + 1); }; R.x.onclick = () => close();
  R.replay.onclick = () => { const P = PAGES[page]; if (live) runDemo(P, gen); };
  let sx = null;
  R.root.addEventListener('touchstart', e => { sx = e.target.closest('.hfr-stage, button') ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  R.root.addEventListener('touchend', e => { if (!sx) return; const dx = e.changedTouches[0].clientX - sx[0], dy = e.changedTouches[0].clientY - sx[1]; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(page + ((dx < 0) !== (document.documentElement.lang === 'ar') ? 1 : -1)); }, { passive: true });
  new ResizeObserver(() => { fitText(); moreMark(); }).observe(R.root);
  [R.head, R.copy].forEach(el => el.addEventListener('scroll', moreMark, { passive: true }));
  built = true;
}
// the words that do not fit scroll; while there is more below, their lower edge fades (.more) so a reader sees the rest is there
function moreMark() { if (!R.root) return; [R.head, R.copy].forEach(el => { const cs = getComputedStyle(el), sc = cs.display !== 'contents' && /auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2; el.classList.toggle('more', sc && el.scrollTop + el.clientHeight < el.scrollHeight - 4); }); }
let fitW = 0;
function fitText() {
  if (!R.root || getComputedStyle(R.copy).display !== 'contents') { if (R.root) R.root.style.removeProperty('--txh'); fitW = 0; return; }
  const wd = R.head.clientWidth; if (!wd || wd === fitW) return; fitW = wd;
  const pr = document.createElement('div'); pr.className = 'hfr-head'; pr.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${wd}px;height:auto`;
  R.root.appendChild(pr); let mx = 0;
  PAGES.forEach((P, i) => { if (!P.t && !P.r) return; pr.innerHTML = headHtml(P, i); mx = Math.max(mx, pr.offsetHeight); });
  pr.remove(); R.root.style.setProperty('--txh', mx + 'px');
}
const two = i => String(i).padStart(2, '0');
function headHtml(P, i) { return `<div class="hfr-num" aria-hidden="true">${two(i + 1)}</div><h2>${P.r ? `<i class="hfr-ric">${ICON[P.r] || ''}</i>` : ''}${TW(pt(P))}</h2><div class="hfr-body">${TW(pb(P))}</div>`; }
const ICON = {
  f: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="5" height="8" rx="1.4"/><rect x="9.5" y="8" width="5" height="8" rx="1.4"/><rect x="16" y="8" width="5" height="8" rx="1.4" stroke-dasharray="2 1.6"/></svg>',
  u: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.5l2.4 2.4 4.8-5.4"/></svg>',
  r: '<svg viewBox="0 0 24 24"><path d="M4 17h16M7 17V8M17 17V8M4 8h6M14 8h6"/></svg>',
  k: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 4v16M4 12h16"/></svg>',
  t: '<svg viewBox="0 0 24 24"><path d="M9.3 9.2a2.8 2.8 0 1 1 3.8 2.6c-.7.3-1.1.9-1.1 1.6v.8"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/><circle cx="12" cy="12" r="9.5"/></svg>',
};
const ERASE = '<svg viewBox="0 0 24 24"><path d="M20 20H9L4.5 15.5a2 2 0 0 1 0-2.8L13.7 3.5a2 2 0 0 1 2.8 0l4 4a2 2 0 0 1 0 2.8L12 18.8"/><path d="M8 12l6 6"/></svg>';
const inkGrad = () => { const c = HB.stops(0, 0).map(v => `rgb(${v.map(x => Math.round(x)).join(',')})`); return `linear-gradient(90deg,${c.join(',')})`; };
function render() {
  const my = ++gen, P = PAGES[page], n = PAGES.length - 2, d = done();
  stopBoard();
  R.root.style.setProperty('--inkg', inkGrad());
  R.root.className = 'hfr' + (P.id === 'intro' ? ' is-intro' : P.id === '_finish' ? ' is-fin' : ' is-board');
  R.root.style.setProperty('--dx', (dir * 18) + 'px');
  R.sl.textContent = u('step'); R.n.textContent = P.id === '_finish' ? '★' : page + 1; R.of.textContent = P.id !== '_finish' ? '/ ' + (n + 1) : '';
  R.x.setAttribute('aria-label', u('close')); R.x.title = u('close');
  R.prev.textContent = u('prev'); R.prev.disabled = page === 0;
  R.next.textContent = u('next'); R.next.hidden = P.id === '_finish';
  R.prog.style.setProperty('--f', page / (PAGES.length - 1));
  R.prog.querySelectorAll('[data-go]').forEach((b, i) => { b.className = (i === page ? 'cur ' : '') + (d[PAGES[i].id] ? 'ok' : ''); b.setAttribute('aria-label', `${u('step')} ${i + 1}`); if (i === page) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  R.mode.hidden = P.id === 'intro' || P.id === '_finish'; R.replay.hidden = true; R.replay.textContent = '↺ ' + u('replay');
  R.tk.innerHTML = '';
  if (P.id === 'intro') {
    mark('intro');
    R.head.innerHTML = `<h2>${esc(w('intro'))}</h2><div class="hfr-facts"><span><small>${esc(u('originL'))}</small>${esc(w('origin'))}</span><span><small>${esc(u('playersL'))}</small>${esc(w('players'))}</span><span><small>${esc(u('timeL'))}</small>${esc(w('time'))}</span></div>` +
      [['hist', u('hist'), w('hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', u('winL'), TW(w('win')), '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 4l6 6M12 9h5M9 12v5"/>'], ['cult', u('cultL'), w('cult'), '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    heroBoard(my, false);
  } else if (P.id === '_finish') {
    mark('_finish');
    R.head.innerHTML = `<h2>${esc(u('finT'))}</h2><div class="hfr-body"><p>${esc(w('finB'))}</p></div><div class="hfr-fin"><button type="button" class="go" data-act="play">${esc(u('play'))}</button><button type="button" data-act="close">${esc(u('close'))}</button></div>`;
    R.head.querySelector('[data-act=play]').onclick = playNow; R.head.querySelector('[data-act=close]').onclick = () => close();
    heroBoard(my, true);
  } else {
    R.head.innerHTML = headHtml(P, page);
    R.tk.innerHTML = `<div class="hfr-q"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 12h6M12 9v6"/></svg><span>${TW(pk(P))}</span></div>
      <div class="hfr-pad" role="group">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button type="button" data-d="${d}">${d}</button>`).join('')}<button type="button" data-d="0" class="x" aria-label="${esc(T('g.erase'))}">${ERASE}</button></div>
      <div class="hfr-fb" aria-live="polite"><span></span><button type="button" class="hfr-again" hidden>↺ ${esc(u('again'))}</button></div>`;
    R.tk.querySelector('.hfr-again').onclick = () => { if (live) turn(P, my); };
    R.tk.querySelectorAll('.hfr-pad button').forEach(b => { b.onclick = () => { if (!live || demoOn || live.b.cleared) return; if (live.b.sel < 0) firstEmpty(); live.b.input(+b.dataset.d); }; });
    startBoard(P, my, !!d[P.id]);
  }
  [R.head, R.tk, R.board].forEach(el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); });
  fitText(); R.head.scrollTop = 0; R.copy.scrollTop = 0; moreMark(); requestAnimationFrame(moreMark);
}
let goT = 0;
function go(i) { if (i < 0 || i >= PAGES.length || i === page) return; goT = Date.now(); dir = Math.sign(i - page) * (document.documentElement.lang === 'ar' ? -1 : 1); page = i; render(); }
function say(msg, cls) { const f = R.tk.querySelector('.hfr-fb'); if (!f) return; const s = f.firstElementChild; s.className = cls || ''; s.innerHTML = msg ? TW(msg) : ''; f.classList.toggle('on', !!msg); }
function setMode(m) { R.mode.dataset.m = m; R.mode.querySelector('b').textContent = u(m); R.replay.hidden = m !== 'turn'; R.root.classList.toggle('demo', m === 'demo'); }
function firstEmpty() { if (!live) return; const st = live.b.state; let i = 0; while (i < live.P.N - 1 && st.v[i]) i++; live.b.select(i); }

// ---------------------------------------------------------- the board of a page
let demoOn = false;
const SND = new Proxy({}, { get: (_, k) => { const f = A.SND[k]; if (typeof f !== 'function') return f; return (...a) => demoOn ? undefined : f.apply(A.SND, a); } });
// the largest cell of the course's board: never less than a third of the stage (shared/pcscale.js RuleBoard), so small examples fill it
const RBC = cap => window.RuleBoard ? RuleBoard.cell(R.board, cap) : cap || 96;
function stopBoard() { demoOn = false; if (live) { live.b.destroy(); live = null; } if (hero) { hero.b.destroy(); hero = null; } }
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, get cellMax() { return RBC(innerWidth <= 760 ? 88 : 104 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, botGap: () => narrow() ? 38 : 58,
    theme: ['mint', 'mint', 'sky', 'peach', 'lilac', 'sand', 'sky', 'night'][page] || 'mint', sound: SND, haptics: () => !demoOn && A.DB.vib, tidy: () => true,
    onSelect: () => pad(), onMove: () => { if (demoOn || !live) return; say(''); pad(); },
    onDone: () => { if (demoOn || gen !== my) return; mark(P.id); say(pok(P), 'ok');
      const bt = R.prog.querySelector(`[data-go="${page}"]`); if (bt) bt.classList.add('ok'); R.tk.querySelector('.hfr-again').hidden = false;
      setTimeout(() => { if (gen === my) go(page + 1); }, 2400); } });
  live = { b, P: HE.parse(PZ[P.id]), page: P };
  R.board.querySelector('.hfr-shield').addEventListener('pointerdown', e => { e.preventDefault(); if (demoOn) { demoOn = false; turn(P, my); } });
  requestAnimationFrame(() => { if (gen !== my) return; live.b.load(live.P); if (cleared) turn(P, my); else runDemo(P, my); });
}
// the pad lights the selected cell's digit
function pad(hot) { const st = live && live.b.state, i = live ? live.b.sel : -1; R.tk.querySelectorAll('.hfr-pad button').forEach(b => { const d = +b.dataset.d; b.classList.toggle('cur', hot ? d === hot : !!(st && i >= 0 && d && st.v[i] === d)); }); }
// the cell a page's technique is read from: the first placed in a round of that technique
function techCell(Pz, tq) { const L = HE.solveLogic(Pz); const r = L.rounds.find(x => x.t === tq && x.placed.length); return r ? r.placed[0] : -1; }
function turn(P, my) {
  if (gen !== my || !live) return;
  demoOn = false; R.board.querySelector('.hfr-shield').hidden = true; finger(null);
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); setMode('turn'); say(''); R.tk.querySelector('.hfr-again').hidden = true;
  // the technique's cell glows and is chosen; elsewhere the first cell
  const k = P.tq ? techCell(live.P, P.tq) : -1;
  if (k >= 0) { live.b.select(k); live.b.hintAt(k); } else firstEmpty();
  pad();
}
/* the example: the digits in the order a person reads them (the logic solver's rounds); before the page's own technique, its cell
   glows gold; a fingertip taps the cell, then the number on the pad lights and the digit goes in */
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); finger(null);
  const b = live.b, Pz = live.P, sol = Pz.ans, L = HE.solveLogic(Pz), order = [];
  L.rounds.forEach(r => r.placed.forEach(i => { if (!order.some(o => o.i === i)) order.push({ i, t: r.t }); }));
  for (let i = 0; i < Pz.N; i++) if (!order.some(o => o.i === i)) order.push({ i, t: 0 });
  await sleep(500); if (!alive()) return;
  let shown = false;
  const fast = order.length > 14;
  for (const o of order) {
    if (P.tq && o.t === P.tq && !shown) { shown = true; b.hintAt(o.i); await sleep(1500); if (!alive()) return; b.hintAt(-1); }
    const [x, y] = b.localXY(o.i);
    finger([x, y], true); await sleep(fast ? 150 : 280); if (!alive()) return; finger([x, y], false, true); b.select(o.i);
    await sleep(fast ? 120 : 220); if (!alive()) return; pad(sol[o.i]);
    b.set(o.i, sol[o.i]); finger(null); await sleep(fast ? 160 : 300); if (!alive()) return; pad(-1);
  }
  await sleep(2100); if (!alive()) return;
  turn(P, my);
}
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the intro's and the finish's picture: a small grid whose digits fill themselves (silent), bloom and start again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero);
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'peach' : 'mint', sound: null, onDone: () => { setTimeout(() => { if (gen === my && hero) { hero.b.reset(); setTimeout(loop, 900); } }, 2200); } });
  hero = { b };
  const L = HE.solveLogic(Pz), order = []; L.rounds.forEach(r => r.placed.forEach(i => { if (!order.includes(i)) order.push(i); })); for (let i = 0; i < Pz.N; i++) if (!order.includes(i)) order.push(i);
  const loop = async () => { if (gen !== my || !hero) return; for (const i of order) { await sleep(fin ? 110 : 300); if (gen !== my || !hero) return; b.set(i, Pz.ans[i]); } };
  requestAnimationFrame(() => { if (gen !== my) return; b.load(Pz); setTimeout(loop, 500); });
}

function playNow() { close(0, () => { const G = A.G; if (!G && document.body.dataset.screen === 'home') { const b = document.getElementById('heroGo'); if (b) b.click(); } }); }

function open(p) {
  const wrap = $('#rulesWrap'); wrap.hidden = false; histOpen(); requestAnimationFrame(() => wrap.classList.add('on'));
  if (!built) build();
  dir = 1; page = Math.max(0, Math.min(PAGES.length - 1, p | 0)); render();
}
// history (2026-12-04 ユーザー「戻るボタンが効かない」): the rules course is a layer with its own history entry, like the dialogs — the
// browser's back (the iPhone's edge swipe) closes it and nothing else (before, the screen under it changed while it stayed open, or
// the page was left from home); ✕ / the backdrop / Esc take the entry off again. then: what to do once the entry is gone (a screen
// it opens is pushed on the right entry — a back still on its way would take that new entry off instead)
let rHist = false, rId = '', rSkip = 0, rThen = null;
function histOpen() {
  if (rHist) return;
  try {
    rId = 'rl' + Date.now(); const st = history.state || {}, mw = document.getElementById('mw');
    // opened from a dialog that has just closed (the result card's 「ルール」): its entry, still there, becomes the course's
    if (st.hfModal && mw && mw.hidden) { const s2 = Object.assign({}, st, { hfRules: rId, mTop: rId }); delete s2.hfModal; history.replaceState(s2, ''); }
    else history.pushState(Object.assign({}, st, { hfRules: rId, mTop: rId }), '');
    rHist = true;
  } catch (e) {}
}
function runThen() { const f = rThen; rThen = null; if (f) f(); }
function close(how, then) {
  gen++; stopBoard(); const wrap = $('#rulesWrap'); wrap.classList.remove('on'); wrap.hidden = true;
  const had = rHist; rHist = false; rThen = typeof then === 'function' ? then : null;
  if (how !== 'pop' && had && history.state && history.state.hfRules === rId) { rSkip = Date.now(); history.back(); setTimeout(runThen, 700); }
  else runThen();
}
addEventListener('popstate', e => {
  if (rSkip) { const t = rSkip; rSkip = 0; if (Date.now() - t < 1500) { e.stopImmediatePropagation(); runThen(); return; } }   // our own back (time-bounded: never left waiting)
  if (!rHist || (history.state && history.state.hfRules === rId)) return;
  if (visible()) { e.stopImmediatePropagation(); close('pop'); } else rHist = false;
}, true);
function visible() { const wr = $('#rulesWrap'); return wr && !wr.hidden; }
$('#rulesWrap').addEventListener('click', e => { if (e.target.id === 'rulesWrap') close(); });
document.addEventListener('keydown', e => {
  if (!visible() || e.altKey || e.ctrlKey || e.metaKey) return;
  const rtl = document.documentElement.lang === 'ar';
  if (e.key === 'Escape') { e.preventDefault(); close(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? -1 : 1)); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? 1 : -1)); }
}, true);
window.SumRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();

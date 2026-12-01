/* shared/chars/i18n.js — the words of the shared collection (the renewal notice, the gacha tabs, skins), 14 languages.
   SharedCharsI18n.t(key, lang, vars) */
(function () {
  'use strict';
  const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const T = {
    'mig.title': ['キャラ図鑑がリニューアル！', 'The character book is renewed!', '角色图鉴焕新啦！', '角色圖鑑煥新啦！', '캐릭터 도감이 새로워졌어요!', '¡El álbum de personajes se renueva!', 'Le carnet de personnages fait peau neuve !', 'O álbum de personagens foi renovado!', 'Das Figurenbuch ist neu!', 'Альбом персонажей обновился!', 'Karakter albümü yenilendi!', 'Buku karakter diperbarui!', 'कैरेक्टर बुक नई हो गई!', 'تجدّد ألبوم الشخصيات!'],
    'mig.lead': [
      'まいにち数独・さんすうクロス・ひとふでラインのキャラが、ひとつの図鑑になりました。これまでのキャラは引退して、持っていた分をコインでお返しします。',
      'Daily Sudoku, Math Crossword and One Stroke Line now share one character book. The old characters have retired — everything you had comes back to you as coins.',
      '每日数独、数学填字和一笔画连线的角色合成了一本图鉴。原来的角色已经退休，你拥有的部分将以金币返还。',
      '每日數獨、數學填字和一筆畫連線的角色合成了一本圖鑑。原來的角色已經退休，你擁有的部分將以金幣返還。',
      '매일 스도쿠·수학 크로스워드·한붓그리기 라인의 캐릭터가 하나의 도감이 되었어요. 지금까지의 캐릭터는 은퇴하고, 가지고 있던 만큼 코인으로 돌려드려요.',
      'Sudoku diario, Crucigrama matemático y Línea de un trazo comparten ahora un solo álbum. Los personajes antiguos se retiran y te devolvemos en monedas todo lo que tenías.',
      'Sudoku quotidien, Calculs croisés et Ligne d’un seul trait partagent désormais un seul carnet. Les anciens personnages prennent leur retraite : tout ce que tu avais te revient en pièces.',
      'Sudoku diário, Cruzadinha matemática e Linha de um traço agora têm um só álbum. Os personagens antigos se aposentaram e tudo o que você tinha volta em moedas.',
      'Tägliches Sudoku, Rechenrätsel und Linie in einem Zug teilen sich jetzt ein Figurenbuch. Die alten Figuren gehen in Rente – alles, was du hattest, bekommst du als Münzen zurück.',
      'У «Ежедневного судоку», «Математического кроссворда» и «Линии одним росчерком» теперь один общий альбом. Старые персонажи ушли на покой — всё, что у вас было, возвращаем монетами.',
      'Günlük Sudoku, İşlem Bulmacası ve Tek Çizgi artık tek bir karakter albümünü paylaşıyor. Eski karakterler emekli oldu; sahip olduğun her şey sana jeton olarak geri dönüyor.',
      'Sudoku Harian, TTS Matematika, dan Garis Satu Goresan kini berbagi satu buku karakter. Karakter lama sudah pensiun — semua yang kamu punya dikembalikan dalam bentuk koin.',
      'डेली सुडोकू, गणित क्रॉसवर्ड और एक लकीर की कैरेक्टर अब एक ही बुक में हैं। पुरानी कैरेक्टर रिटायर हो गईं — आपके पास जो था, वह सिक्कों में वापस मिलेगा।',
      'أصبحت شخصيات السودوكو اليومي والكلمات المتقاطعة الرياضية وبخطٍّ واحد في ألبوم واحد. تقاعدت الشخصيات القديمة، وسنعيد إليك كل ما كنت تملكه عملاتٍ.'],
    'mig.row': ['{r}　{n}体', '{r} × {n}', '{r} × {n}个', '{r} × {n}個', '{r} × {n}명', '{r} × {n}', '{r} × {n}', '{r} × {n}', '{r} × {n}', '{r} × {n}', '{r} × {n}', '{r} × {n}', '{r} × {n}', '{r} × {n}'],
    'mig.total': ['お返しするコイン', 'Coins returned', '返还的金币', '返還的金幣', '돌려받는 코인', 'Monedas devueltas', 'Pièces rendues', 'Moedas devolvidas', 'Zurückerstattete Münzen', 'Возвращено монет', 'İade edilen jeton', 'Koin yang dikembalikan', 'लौटाए गए सिक्के', 'العملات المُعادة'],
    'mig.gift': ['おわびに「{n}」をプレゼント。アイコンにしておきました。', 'As a thank-you, {n} joins you — already set as your icon.', '作为谢礼，送你「{n}」，已经设为头像。', '作為謝禮，送你「{n}」，已經設為頭像。', '감사의 뜻으로 「{n}」을(를) 선물해요. 아이콘으로 설정해 두었어요.', 'Como agradecimiento, te regalamos a {n}; ya es tu icono.', 'Pour te remercier, {n} te rejoint — déjà choisi comme icône.', 'Como agradecimento, {n} é seu — já está como seu ícone.', 'Als Dankeschön bekommst du {n} – schon als dein Symbol gesetzt.', 'В благодарность дарим вам «{n}» — уже стоит на аватарке.', 'Teşekkür olarak {n} artık seninle; simgen olarak ayarlandı.', 'Sebagai tanda terima kasih, {n} untukmu — sudah dipasang sebagai ikon.', 'धन्यवाद के तौर पर {n} आपका — आइकन भी बना दिया है।', 'شكرًا لك: {n} هديتك، وقد جعلناه أيقونتك.'],
    'mig.gift2': ['おわびに「{n}」をプレゼントしました。', 'As a thank-you, {n} joins your book.', '作为谢礼，送你「{n}」。', '作為謝禮，送你「{n}」。', '감사의 뜻으로 「{n}」을(를) 선물했어요.', 'Como agradecimiento, te regalamos a {n}.', 'Pour te remercier, {n} rejoint ton carnet.', 'Como agradecimento, {n} agora é seu.', 'Als Dankeschön bekommst du {n}.', 'В благодарность дарим вам «{n}».', 'Teşekkür olarak {n} artık albümünde.', 'Sebagai tanda terima kasih, {n} untukmu.', 'धन्यवाद के तौर पर {n} आपका हुआ।', 'شكرًا لك: {n} هديتك.'],
    'mig.get': ['コインを受け取る', 'Collect coins', '领取金币', '領取金幣', '코인 받기', 'Recibir monedas', 'Récupérer les pièces', 'Receber moedas', 'Münzen abholen', 'Забрать монеты', 'Jetonları al', 'Ambil koin', 'सिक्के लें', 'استلم العملات'],
    'mig.done': ['新しい図鑑を見る', 'See the new book', '看看新图鉴', '看看新圖鑑', '새 도감 보기', 'Ver el nuevo álbum', 'Voir le nouveau carnet', 'Ver o novo álbum', 'Zum neuen Buch', 'Открыть новый альбом', 'Yeni albüme bak', 'Lihat buku baru', 'नई बुक देखें', 'شاهد الألبوم الجديد'],
    'mig.sp': ['すぴーど数独の報酬', 'Speed Sudoku rewards', '速度数独奖励', '速度數獨獎勵', '스피드 스도쿠 보상', 'Premios de Sudoku veloz', 'Récompenses Sudoku éclair', 'Prêmios do Sudoku veloz', 'Speed-Sudoku-Belohnungen', 'Награды скоростного судоку', 'Hızlı Sudoku ödülleri', 'Hadiah Sudoku Kilat', 'स्पीड सुडोकू इनाम', 'مكافآت السودوكو السريع'],
    'mig.mx': ['キャラ図鑑がまいにち数独・ひとふでラインと共通になりました。まいにち数独のキャラは引退し、持っていた分はコインに換えてあります。', 'The character book is now shared with Daily Sudoku and One Stroke Line. Daily Sudoku’s old characters have retired and were turned into coins.', '角色图鉴现在与每日数独、一笔画连线共用。每日数独的旧角色已退休，并换成了金币。', '角色圖鑑現在與每日數獨、一筆畫連線共用。每日數獨的舊角色已退休，並換成了金幣。', '캐릭터 도감이 매일 스도쿠·한붓그리기 라인과 공통이 되었어요. 매일 스도쿠의 캐릭터는 은퇴하고 코인으로 바뀌었어요.', 'El álbum ahora se comparte con Sudoku diario y Línea de un trazo. Los personajes antiguos de Sudoku diario se retiraron y se convirtieron en monedas.', 'Le carnet est désormais commun avec Sudoku quotidien et Ligne d’un seul trait. Les anciens personnages du Sudoku se sont retirés et ont été changés en pièces.', 'O álbum agora é o mesmo do Sudoku diário e da Linha de um traço. Os personagens antigos do Sudoku se aposentaram e viraram moedas.', 'Das Figurenbuch teilst du jetzt mit Tägliches Sudoku und Linie in einem Zug. Die alten Sudoku-Figuren sind in Rente und wurden zu Münzen.', 'Альбом теперь общий с «Ежедневным судоку» и «Линией одним росчерком». Старые персонажи судоку ушли на покой и превратились в монеты.', 'Albüm artık Günlük Sudoku ve Tek Çizgi ile ortak. Günlük Sudoku’nun eski karakterleri emekli oldu ve jetona çevrildi.', 'Buku karakter kini sama dengan Sudoku Harian dan Garis Satu Goresan. Karakter lama Sudoku sudah pensiun dan ditukar menjadi koin.', 'कैरेक्टर बुक अब डेली सुडोकू और एक लकीर के साथ साझा है। डेली सुडोकू की पुरानी कैरेक्टर रिटायर होकर सिक्कों में बदल गईं।', 'أصبح الألبوم مشتركًا مع السودوكو اليومي وبخطٍّ واحد. تقاعدت شخصيات السودوكو القديمة وتحوّلت إلى عملات.'],
    'zk.sp': ['特別', 'Special', '特别', '特別', '특별', 'Especial', 'Spécial', 'Especial', 'Spezial', 'Особые', 'Özel', 'Spesial', 'विशेष', 'خاص'],
    'ok': ['OK', 'OK', '好', '好', '확인', 'OK', 'OK', 'OK', 'OK', 'OK', 'Tamam', 'OK', 'ठीक', 'حسنًا'],
  };
  function t(k, lang, v) {
    const row = T[k]; if (!row) return k;
    let s = row[Math.max(0, L.indexOf(lang))] || row[1] || row[0];
    for (const x in (v || {})) s = s.split('{' + x + '}').join(v[x]);
    return s;
  }
  window.SharedCharsI18n = { t, T, L };
})();

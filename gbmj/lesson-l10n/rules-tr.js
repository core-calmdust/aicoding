/* 国標麻将のルールコースの訳（Türkçe、tr）— 手で訳したもの。形は lesson-data.js の各レッスンと同じ（文の葉だけ）。lesson-data.js の l10n('tr') が重ねる。
   検査：node gbmj/tools/lesson-l10n-check.js tr（数字・牌・番の名前が英語とそろっているか）。番の名前はゲームの言語ごとの名前（i18n.js / i18n/tr.js）。 */
(window.GBLessonL10N = window.GBLessonL10N || {})['tr'] = Object.assign((window.GBLessonL10N || {})['tr'] || {}, {
  "g1": {
    "title": "Riichi'den farkları",
    "point": "Yaku yerine fan, 8 puan alt sınırı; riichi, dora ve furiten yok",
    "stages": [
      {
        "steps": [
          {
            "say": "Ben Çuntaş! Taşlar, çekip atmak, dört set ve bir çift: hepsi riichi'deki gibi. Büyük fark şu: yaku yerine 81 \"fan\" var. Puanlarını topla; kazanmak için 8 veya fazlası gerekir."
          },
          {
            "say": "Burada kazanmak için ne gerekir?",
            "opts": ["En az bir yaku", "Toplamı 8 puan veya fazla olan fan", "Riichi ilanı"],
            "good": "Doğru! 8 puanlık fan. Riichi de dora da yok: her puan fandan gelir.",
            "bad": "Tam değil: toplamı 8 puan veya fazla olan fan gerekir.",
            "why": { "0": "Burada yaku yok. Onun yerine fanları toplarsın ve 8 veya fazlası gerekir.", "2": "Burada riichi yok. 8 puanlık fanla, set çağırsan da çağırmasan da kazanabilirsin." }
          },
          {
            "say": "Furiten de yok: kendi attığın bir taşla bile, başkası atınca kazanabilirsin. Hemen deneyelim."
          },
          {
            "say": "［3456p 6p］ içinden bir ［6p］ at; 3 ve 6 Daire'de hazır olursun. Bir ［6p］ at.",
            "good": "Artık 3 veya 6 Daire bekliyorsun. Riichi'de bu furiten olurdu: az önce attığın 6 ile kazanamazdın.",
            "bad": "Burada bir ［6p］ at; attığın bir taşla kazanabilir misin, onu deniyoruz."
          },
          {
            "say": "Beklerken başka farklar. Hiçbir çeşit dora yok; onun yerine 8 çiçek var, her biri 1 puanlık bonus."
          },
          {
            "say": "All Chows ve All Simples çağırdıktan sonra da sayılır, tek renkli eller açıkken değer kaybetmez. Puanlar sadece fanların toplamıdır: fu yok, katlama yok."
          },
          {
            "say": "Dağıtıcı 12 puanlık bir elle kazanıyor. Aynı eli dağıtıcı olmayan biri kazansa?",
            "opts": ["Dağıtıcı 1,5× alır", "Aynı", "Dağıtıcı 2× alır"],
            "good": "Doğru! Dağıtıcı olsun olmasın aynı puan; dağıtıcı tekrar etmez, her elde değişir. Bir oyun 16 eldir (burada 4 veya 8 de var).",
            "bad": "Tam değil: dağıtıcı ve diğerleri aynı puanı alır.",
            "why": { "0": "Riichi'de 1,5× ama burada herkes aynı puanı alır.", "2": "Katlama yok: herkes aynı puanı alır." }
          },
          {
            "say": "Sağdaki oyuncu bir ［6p］ attı; az önce senin attığın taş. Burada furiten yok, kazanabilirsin!",
            "good": "Kazandın! Burada bekleyişini serbestçe değiştirebilirsin.",
            "bad": "Burada kazan; kendi attığın bir taş bile kazandırabilir."
          },
          {
            "say": "Pure Straight 16 (tek renkte 123-456-789), Concealed Hand 2, All Chows 2, One Voided Suit 1: 21. Riichi'nin yasakladığı bir 6 Daire burada gayet iyi bir kazanç."
          }
        ]
      }
    ]
  },
  "g2": {
    "title": "144 taş ve çiçekler",
    "point": "8 çiçek, her biri 1 puan; 8'e sayılmaz",
    "stages": [
      {
        "steps": [
          {
            "say": "1–9 Karakter, Daire ve Bambu, artı rüzgârlar ve ejderhalar: riichi'deki gibi 136 taş. 8 çiçeği ekle, 144 olur."
          },
          {
            "say": "Çiçekler dört mevsim ve dört bitkidir. Birini çekersen yanına açık koyar, duvarın arkasından yedek çekersin. İsminin yanındaki ikisi senin."
          },
          {
            "say": "Başlangıç elindeki çiçekler de dağıtıcıdan başlayarak kenara konup yenilenir. Tayvan veya Hong Kong kurallarının aksine \"kendi koltuğunun çiçeği\" yok: her çiçek 1."
          },
          {
            "say": "Bir çiçek kaç puan?",
            "opts": ["0", "1", "2"],
            "good": "Evet, her biri 1 puan; kazanınca fana eklenir.",
            "bad": "Tam değil: her çiçek 1 puan.",
            "why": { "0": "Sıfır değil: kazanınca her çiçek 1 ekler.", "2": "Çok fazla: her çiçek sadece 1." }
          },
          {
            "say": "4 çiçeğin var ve elin 6 puanlık fan. Kazanabilir misin?",
            "opts": ["Evet (6 + 4 = 10)", "Hayır (8'e yalnız fan sayılır)", "Evet, çiçeklerin sadece 2'si sayılırsa"],
            "good": "Doğru! 8 puan alt sınırı yalnızca fanı sayar. Çiçekler, kazanabildiğinde gelen bonustur.",
            "bad": "İşte tuzak: 8'e çiçek değil, yalnız fan sayılır. 6 yetmez.",
            "why": { "0": "İşte tuzak: 8'e çiçek değil, yalnız fan sayılır. 6 yetmez.", "2": "Bir ya da iki fark etmez: hiçbir çiçek 8'e sayılmaz." }
          },
          {
            "say": "Batı ve Kuzey yalnız. Birini at ve sonraki çekişine dikkat et.",
            "good": "Güzel: önce yalnız onur taşı gider, setlerin bütün kalır.",
            "bad": "O bir setin parçası. ［W］ ya da ［N］ seç."
          },
          {
            "say": "Çekiş sırası sende. Sağa gelen yeni taşa bak, sonra diğer onur taşını at.",
            "good": "Aferin. Onur taşları gitti; yalnız üç renk kaldı.",
            "bad": "O bir setin parçası. Kalan onur taşını at."
          },
          {
            "say": "Çektiğin taş bir çiçekti, duvarın arkasından gelen yedeği de yine çiçek! Bir yedek daha 5 Bambu getirdi. Çiçek olmayana dek yedek çekilir. Artık dört çiçeğin var: 4 puan."
          }
        ]
      }
    ]
  },
  "g3": {
    "title": "Kazanma şekilleri",
    "point": "Dört set ve bir çift, artı Seven Pairs ve özel eller",
    "stages": [
      {
        "steps": [
          {
            "say": "Temel kazanç riichi'deki gibi: dört set (chow veya pung) ve bir çift, 14 taş."
          },
          {
            "say": "İlk özel şekil Seven Pairs (24 puan). Riichi'nin aksine dört aynı taş iki çift sayılabilir; o zaman Tile Hog (2) da eklenir."
          },
          {
            "say": "Thirteen Orphans: 13 uç ve onur taşının hepsi artı bir tane daha, 88. Lesser Honors and Knitted Tiles: ［147m 25p 369s ESWNPF］ gibi 14 dağınık taş; 147/258/369 renklere bölünmüş artı onur taşları, 12."
          },
          {
            "say": "Knitted Straight, ［147m 258p 369s］ dokuz taşı artı bir set ve bir çifttir, 12. Riichi'de böyle şeyler yok; fan rehberinde bir göz at."
          },
          {
            "say": "Seven Pairs'te dört aynı taş iki çift sayılabilir mi?",
            "opts": ["Hayır, riichi'deki gibi", "Evet, Tile Hog (2) de eklenir", "Evet ama Seven Pairs artık sayılmaz"],
            "good": "Doğru. ［1122m 3344p 5555s 77s］ de Seven Pairs: Tile Hog ile 27 eder.",
            "bad": "Öyle değil: burada dört aynı taş olur ve Tile Hog (2) ekler.",
            "why": { "0": "Riichi yasaklar ama burada dört aynı taş iki çift olabilir.", "2": "Seven Pairs 24'ünü korur, Tile Hog (2) üstüne eklenir." }
          },
          {
            "say": "Bu elde henüz çift yok. Doğu'yu at ve bir 9 Bambu bekle.",
            "good": "Artık yalnız 9 Bambu'yu bekliyorsun.",
            "bad": "Diğerleri zaten set. Doğu'yu at."
          },
          {
            "say": "9 Bambu! Artık çiftin var. Fan yeterli mi? «Kendi çekişi» düğmesine bas.",
            "good": "Kazandın! Hangi fanlar sayıldı, bakalım.",
            "bad": "Şekil tamam: «Kendi çekişi» düğmesine bas."
          },
          {
            "say": "Mixed Shifted Chows 6 (renklere yayılmış 234, 345, 456), Fully Concealed Hand 4, All Chows 2, Single Wait 1: 13. Şekil tamamlanınca puanı mutlaka say."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "［1111m］ iki sayılırsa altı çiftin var: Seven Pairs'e bir taş kaldı. Ne atarsın?",
            "good": "Doğru! Artık diğer yalnız taşı bekliyorsun. ［1111m］ iki çift sayılır.",
            "bad": "Bir çifti bozmak seni Seven Pairs'ten uzaklaştırır. Yalnız ［7s］ ya da ［E］ at.",
            "why": { "1m": "Burada ［1111m］ iki çift değerinde; tut. Yalnız bir taş at." }
          },
          {
            "say": "İşte taşın! Seven Pairs ile kazan.",
            "good": "Seven Pairs!",
            "bad": "Seven Pairs 24 eder: «Kazan» düğmesine bas."
          },
          {
            "say": "Seven Pairs 24, Tile Hog 2 (dört 1 Karakter iki çift olarak): Doğu ile 26, 7 Bambu ile No Honors 1 de eklenip 27. Seven Pairs, Concealed Hand ve Single Wait'i içerir."
          }
        ]
      }
    ]
  },
  "g4": {
    "title": "8 puanla kazanmak",
    "point": "8'den az eden bekleyişte pas geç",
    "stages": [
      {
        "steps": [
          {
            "say": "Elin ［123m 456m 78m 234s 99p］ 3, 6 veya 9 Karakter ile kazanır; ama puanlar çok farklı!"
          },
          {
            "say": "9 ile tek renkte 123-456-789 tamamlanır: Pure Straight, 16. 3 veya 6 ile düz sıra olmaz; sadece Concealed Hand 2, All Chows 2 ve Short Straight 1 (art arda altı): 5."
          },
          {
            "say": "Kazan ve Kendi çekişi düğmeleri kazancın kaç ettiğini gösterir. 8 puanın altında düğme turuncu olur ve basınca onay ister."
          },
          {
            "say": "Soldaki oyuncu bir 6 Karakter attı. Düğmedeki puana bak; 8'in altındaysa kazanma: «Pas» düğmesine bas.",
            "good": "Aferin! 8'in altında kazanç ilan etmek sahte kazançtır: diğer her oyuncuya 10 ödersin ve o eli artık kazanamazsın.",
            "bad": "Bu 5 puan olurdu, yetmez. Pas geç ve 9'u bekle."
          },
          {
            "say": "Bir Kuzey çektin. Kendi çekişinle bile 3 veya 6 sadece 7 eder (Fully Concealed Hand 4, All Chows 2, Short Straight 1). Kuzey'i at ve 9'u bekle.",
            "good": "Şimdi 9'u bekle.",
            "bad": "Kuzey'i at; hazır elini bozma!"
          },
          {
            "say": "Sağdaki oyuncu 9 Karakter attı! Düğme 20 diyor. Kazan!",
            "good": "Kazandın!",
            "bad": "Bu 20 eder: «Kazan» düğmesine bas."
          },
          {
            "say": "Pure Straight 16 + Concealed Hand 2 + All Chows 2 = 20. Aynı hazır el çok farklı puanlar edebilir; her bekleyişi mutlaka kontrol et."
          }
        ]
      }
    ]
  },
  "g5": {
    "title": "Fan saymak",
    "point": "Fan'ları topla; zaten içerilenleri atla",
    "stages": [
      {
        "steps": [
          {
            "say": "Uyan her fanı topla. ［123m 123p 123s］ Mixed Triple Chow'dur, 8 puan; All Chows 2 ve Concealed Hand 2 ile 8 + 2 + 2 = 12."
          },
          {
            "say": "Ama büyük bir fanın her zaman içerdiği bir fan tekrar eklenmez. Örneğin Full Flush (24) asla No Honors (1) da saymaz."
          },
          {
            "say": "Başka örnekler: Seven Pairs (24), Concealed Hand ve Single Wait'i içerir; Three Concealed Pungs (16), Two Concealed Pungs'ı içerir. Fan rehberi her fanın neyi içerdiğini yazar."
          },
          {
            "say": "Çağırmadan kendi çekişinle kazandın. Fully Concealed Hand (4) dışında Concealed Hand (2) ve Self-Drawn (1) da eklenir mi?",
            "opts": ["İkisi de: 7", "Yalnız Concealed Hand: 6", "Hiçbiri: 4"],
            "good": "Doğru. Fully Concealed Hand \"çağırmadan ve kendi çekişiyle\" demek; ikisi de zaten içinde.",
            "bad": "Tam değil: Fully Concealed Hand'in içerdiği fanlar eklenmez.",
            "why": { "0": "Fazla: ikisi de Fully Concealed Hand'in içinde, yani sadece 4.", "1": "Concealed Hand de içinde. Kendi çekişinde onun yerini Fully Concealed Hand alır." }
          },
          {
            "say": "Beyaz ve Kırmızı pung'ları Two Dragon Pungs (6) yapar. Dragon Pung (2) kaç kez eklenir?",
            "opts": ["Hiç", "Bir kez", "İki kez"],
            "good": "Doğru! Two Dragon Pungs iki Dragon Pung'dan oluşur, bu yüzden onlar eklenmez.",
            "bad": "Dragon Pung, Two Dragon Pungs'ın içinde; ekleme.",
            "why": { "1": "Bir kez bile fazla: zaten 6'nın içinde.", "2": "O zaman 10 olur, fazla. Sadece 6." }
          },
          {
            "say": "Doğu'yu at ve 3 Bambu'yu bekle.",
            "good": "Bir 3 Bambu üçlü chow'u tamamlar!",
            "bad": "Doğu'yu at; geri kalanı üçlü chow'u kurar."
          },
          {
            "say": "İşte 3 Bambu! «Kendi çekişi» düğmesine bas.",
            "good": "Kazandın! Dökümüne bakalım.",
            "bad": "16 eder: «Kendi çekişi» düğmesine bas."
          },
          {
            "say": "Mixed Triple Chow 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1 (［123p 456p］) ve Edge Wait 1 (3'ü bekleyen ［12s］): 16. Concealed Hand ve Self-Drawn içerildiği için eklenmez."
          }
        ]
      }
    ]
  },
  "g10": {
    "title": "1 ve 2 puanlık küçük fanlar",
    "point": "Küçük fanlar toplanınca 8 eder",
    "stages": [
      {
        "steps": [
          {
            "say": "2 puanlık fanlar: All Simples (uç ve onur taşı yok), All Chows (dört chow, sayı çifti), Concealed Hand (çağırmadan, atılan taşla kazanç), Dragon Pung, Tile Hog (kong yapmadan dört aynı taş), Two Concealed Pungs ve dahası."
          },
          {
            "say": "Riichi'nin aksine All Simples ve All Chows çağırdıktan sonra da sayılır, All Chows her bekleyişe izin verir; ortadan ya da tekli de olur. Onu yalnızca onur taşı çifti bozar."
          },
          {
            "say": "1 puanlık fanlar, önce dört chow kalıbı: Pure Double Chow (aynı chow iki kez), Mixed Double Chow (iki renkte aynı chow), Short Straight (art arda altı), Two Terminal Chows (tek renkte 123 + 789)."
          },
          {
            "say": "［123m 123p］: iki farklı renkte aynı chow. Hangi fan?",
            "opts": ["Pure Double Chow", "Mixed Double Chow", "Short Straight"],
            "good": "Doğru! Farklı renkler Mixed Double Chow (1) verir. Üç renk olunca Mixed Triple Chow'a (8) büyür.",
            "bad": "Tam değil: farklı renklerde aynı chow Mixed Double Chow'dur.",
            "why": { "0": "Pure Double Chow aynı renkte iki kezdir (［123m 123m］). Farklı renkler Mixed Double Chow verir.", "2": "Short Straight tek renkte art arda altıdır (［123m 456m］). Aynı sayılar Mixed Double Chow verir." }
          },
          {
            "say": "Sırada üç bekleyiş kalıbı: Edge Wait (3 için ［12s］), Closed Wait (2 için ［13s］), Single Wait (çifte). Uç veya onur pung'ı, One Voided Suit, No Honors, Self-Drawn ve Melded Kong da 1'dir."
          },
          {
            "say": "［89p］ ile 7 Daire'den kazandın. Hangi 1 puanlık fanı alırsın?",
            "opts": ["Closed Wait", "Single Wait", "Edge Wait"],
            "good": "Evet; 7'yi bekleyen 89 da kenar şeklidir: Edge Wait, 3'ü bekleyen 12 gibi.",
            "bad": "Tam değil: iki kenar taşıyla beklemek Edge Wait'tir.",
            "why": { "0": "Closed Wait ortadan beklemedir, 8 için ［79p］ gibi. 7 için ［89p］ kenar şeklidir: Edge Wait.", "1": "Single Wait, çift için tek taşı beklemektir. 7 için ［89p］ Edge Wait'tir." }
          },
          {
            "say": "Bu el küçük fanlarla dolu. Yalnız Kuzey'i at ve 4 ya da 7 Bambu bekle.",
            "good": "İki taraflı bekleyişte hazır. 4 de 7 Bambu da 8 eder: Concealed Hand, All Chows, All Simples ve iki çift chow fanı.",
            "bad": "O taş bir setin parçası. Yalnız Kuzey'i at."
          },
          {
            "say": "Sağdaki oyuncu bir ［7s］ attı. Düğme 8 diyor. Kazan!",
            "good": "Kazandın!",
            "bad": "Tam 8: «Kazan» düğmesine bas."
          },
          {
            "say": "Concealed Hand 2, All Chows 2, All Simples 2, Pure Double Chow 1 (［234m 234m］) ve Mixed Double Chow 1 (［234m 234p］): sadece küçük fanlarla tam 8."
          }
        ]
      }
    ]
  },
  "g11": {
    "title": "Chicken Hand ve 1 puan tuzağı",
    "point": "Fan yoksa 8; tek bir 1 puanlık fan kazanamaz",
    "stages": [
      {
        "steps": [
          {
            "say": "Hiç fanı olmayan el Chicken Hand'dir, 8 eder. Ne kadar sade olursa olsun, sıfır fan 8 ile kazanabileceğin anlamına gelir: alt sınırı aşmanın en kolay yolu."
          },
          {
            "say": "Tuzak: tam olarak bir 1 puanlık fan çıkarsa artık Chicken Hand değildir; sadece 1 puan, kazanamazsın."
          },
          {
            "say": "Açık bir el yalnızca One Voided Suit (1) alıyor. Kazanabilir misin?",
            "opts": ["Evet (Chicken Hand, 8)", "Hayır (sadece 1 puan)", "Evet, kendi çekişiyle"],
            "good": "Doğru. Herhangi bir fan varsa Chicken Hand yok, 1 puanla da kazanılmaz.",
            "bad": "Tam değil: 1 puanlık bir fan Chicken Hand'i iptal eder.",
            "why": { "0": "Chicken Hand sıfır fan ister. One Voided Suit ile sadece 1.", "2": "Kendi çekişinde Self-Drawn 1 ekler: 2 puan. Yine de 8'den çok uzak." }
          },
          {
            "say": "［888p］ pung yaptın ve 5 ya da 8 Bambu bekliyorsun. Her biri kaç eder?"
          },
          {
            "say": "Soldaki oyuncu bir ［5s］ attı. Düğmedeki puana bak ve karar ver.",
            "good": "İyi karar! 5 ile ［567s 567s］ olur, Pure Double Chow 1: sadece 1 puan ve Chicken Hand de yok.",
            "bad": "5 yalnızca Pure Double Chow (1) verir. Burada pas."
          },
          {
            "say": "Çektiğin ［1p］ gereksiz. At ve 8 Bambu'yu bekle.",
            "good": "Şimdi 8'i bekle.",
            "bad": "Hazır elini bozma; çektiğin ［1p］'yi at."
          },
          {
            "say": "Sağdaki oyuncu bir ［8s］ attı! 8 ile hiç fan yok: Chicken Hand, 8. Kazan!",
            "good": "Kazandın!",
            "bad": "Düğme 8 diyor: «Kazan» düğmesine bas."
          },
          {
            "say": "Hiç fan yok: Chicken Hand, 8. Aynı bekleyişte, 1 puanlık fanı olan 5 Bambu kazanamıyordu. Tam bir Çin mahjongu inceliği."
          }
        ]
      }
    ]
  },
  "g6": {
    "title": "Sık kullanacağın fanlar",
    "point": "Half Flush, Mixed Triple Chow, All Pungs ile 8 yap",
    "stages": [
      {
        "steps": [
          {
            "say": "8'e ulaşan başlıca fanlar. 8 puan: Mixed Triple Chow (3 renkte aynı chow), Mixed Straight (renklere yayılmış 123/456/789), Chicken Hand ve diğerleri. 6 puan: Half Flush, All Pungs, Mixed Shifted Chows, All Types, Two Dragon Pungs, Melded Hand."
          },
          {
            "say": "6 puanlık bir fan artı bir 2'lik (Concealed Hand, Dragon Pung, All Simples…) 8 eder. Bu bölümde Half Flush, Mixed Triple Chow ve All Pungs ile gerçekten kazanacaksın."
          },
          {
            "say": "Hangisi 6 puanlık bir fan?",
            "opts": ["Mixed Triple Chow", "Half Flush", "Full Flush"],
            "good": "Doğru! Half Flush 6 eder; bir 2'lik daha 8 yapar.",
            "bad": "Tam değil: 6 puanlık olan Half Flush.",
            "why": { "0": "Mixed Triple Chow 8 eder; tek başına yeter.", "2": "Full Flush 24 eder; tek renk, çok daha büyük." }
          },
          {
            "say": "Çoğu Karakter ve onur taşı. Half Flush hedeflersen önce ne gider?",
            "good": "Doğru! Daireler Half Flush'a giremez. Yalnız Beyaz hâlâ Dragon Pung olabilir.",
            "bad": "Half Flush, Karakter artı onur taşlarıdır. Önce Daireleri at.",
            "why": { "P": "［P］ bir onur taşı, Half Flush'a uyar; bir tane daha gelirse Dragon Pung olur. Bir Daire at.", "E": "［EE］ değerli bir çift. İşe yaramayan Daireleri at." }
          },
          {
            "say": "Bir Beyaz: artık ［PP］! Diğer Daire'yi at; Doğu ya da Beyaz beklersin.",
            "good": "Hazır! Hangisiyle olursa olsun Half Flush 6 + Concealed Hand 2 zaten 8 veya fazla.",
            "bad": "Karakterler ve onur taşları Half Flush'ın kendisi. Son Daire'yi at."
          },
          {
            "say": "Sağdaki oyuncu bir ［P］ attı! Kazan.",
            "good": "Kazandın!",
            "bad": "Half Flush 8 veya fazla eder: «Kazan» düğmesine bas."
          },
          {
            "say": "Half Flush 6, Dragon Pung 2, Concealed Hand 2, Two Terminal Chows 1 (［123m 789m］): 11. \"6 + bir 2'lik\": 8'i geçmenin en yaygın yolu."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Karakter ve Daire'de ［567］ var. 8 puanlık bir fanı korumak için ne atarsın?",
            "good": "Doğru! ［57s］'yi tut ve 6 Bambu bekle: üç renkte 567, Mixed Triple Chow, 8.",
            "bad": "Üçlü chow için ［57s］'yi tut. ［8s］'yi at.",
            "why": { "5s": "［5s］ atarsan 6 ya da 9 Bambu beklersin, 8 taş; ama üçlü chow gider: 5 puan, kazanç yok.", "2s": "［2s］ atarsan da 6 ya da 9 Bambu beklersin, sadece 5–6 puana. 8 puan geniş bekleyişten iyidir.", "7s": "［7s］ atmak üçlü chow'u bozar. ［8s］'yi at, ［57s］'yi tut." }
          },
          {
            "say": "Sağdaki oyuncu bir ［6s］ attı! Kazan.",
            "good": "Kazandın!",
            "bad": "Mixed Triple Chow: «Kazan» düğmesine bas."
          },
          {
            "say": "Mixed Triple Chow 8, Concealed Hand 2, All Chows 2, Short Straight 1 (［234s 567s］), Closed Wait 1: 14. Daha az taş ama 8 eden bir bekleyiş."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Soldaki oyuncu bir ［C］ attı. Elin baştan sona pung ve çift; ne yaparsın?",
            "good": "Pung! All Pungs açıkken de 6'sını korur, Kırmızı pung'ı da Dragon Pung 2 ekler: 8 görünüyor.",
            "bad": "Burada pung: All Pungs 6 + Dragon Pung 2 açıkken de 8 eder."
          },
          {
            "say": "Çağırdıktan sonra bir taş atarsın. Hangisi gereksiz?",
            "good": "Hazır: 8 Daire ya da 9 Bambu.",
            "bad": "Pung'lar ve çiftler All Pungs'ı kurar. Yalnız ［N］'yi at."
          },
          {
            "say": "Sağdaki oyuncu bir ［8p］ attı! Kazan.",
            "good": "Kazandın!",
            "bad": "All Pungs: «Kazan» düğmesine bas."
          },
          {
            "say": "All Pungs 6, Dragon Pung 2, Two Concealed Pungs 2 (［555m 222s］): 10. Pung elleri açıkken puanını korur, bu yüzden pung onları hızlandırır."
          }
        ]
      }
    ]
  },
  "g12": {
    "title": "Tur rüzgârı ve koltuk rüzgârı",
    "point": "Rüzgâr pung'ı, tur ya da koltuk rüzgârıysa 2 eder",
    "stages": [
      {
        "steps": [
          {
            "say": "Rüzgâr pung'ları iki rüzgâra bağlıdır. Sol üstteki \"Güney\" tur rüzgârı; isim levhandaki \"Batı\" senin koltuk rüzgârın."
          },
          {
            "say": "Tur rüzgârının pung'ı 2, koltuk rüzgârının 2 eder; aynıysa ikisi de. Diğer rüzgâr pung'ları sadece 1'dir (uç veya onur pung'ı). Ejderha pung'ları her zaman 2."
          },
          {
            "say": "Tur rüzgârı her dört elde Doğu → Güney → Batı → Kuzey ilerler. Dağıtıcı Doğu, sağı Güney, karşısı Batı, solu Kuzey; dağıtıcı her elde değiştiği için koltuk rüzgârın da değişir."
          },
          {
            "say": "Güney turu, sen Batısın. ［SSS］ pung'ı ne eder?",
            "opts": ["Prevalent Wind, 2", "Seat Wind, 2", "Uç/onur pung'ı, 1"],
            "good": "Doğru! Güney turun rüzgârı: Prevalent Wind.",
            "bad": "Tam değil: Güney tur rüzgârı, yani Prevalent Wind, 2.",
            "why": { "1": "Senin koltuk rüzgârın Batı. Güney tur rüzgârı: Prevalent Wind.", "2": "Güney tur rüzgârı, yani 1'lik değil, Prevalent Wind (2)." }
          },
          {
            "say": "Aynı el: ［EEE］ pung'ı ne eder?",
            "opts": ["Prevalent Wind, 2", "Uç/onur pung'ı, 1", "Seat Wind, 2"],
            "good": "Evet. Doğu ne tur ne de senin koltuk rüzgârın: sadece 1.",
            "bad": "Tam değil: burada Doğu sadece 1 puanlık bir pung.",
            "why": { "0": "Tur rüzgârı Güney. Doğu turunda olurdu, şimdi değil.", "2": "Senin koltuk rüzgârın Batı. Doğu, dağıtıcının koltuk rüzgârı." }
          },
          {
            "say": "［234m］ chow yaptın; Doğu ya da Batı bekliyorsun. Soldaki oyuncu bir ［E］ attı. Düğmeye bak ve karar ver.",
            "good": "Aynen. Doğu sadece 1 puanlık bir pung: Mixed Shifted Chows 6 ile atılan taştan kazanç 7 eder (kendi çekişinde Self-Drawn ile 8).",
            "bad": "Burada Doğu senin rüzgârlarından değil, sadece 1: kaydırmalı chow'larla 7. Yetmez."
          },
          {
            "say": "［9m］ gereksiz. At ve Batı'yı bekle.",
            "good": "Şimdi Batı'yı bekle.",
            "bad": "Hazır elini bozma; ［9m］'yi at."
          },
          {
            "say": "Sağdaki oyuncu bir ［W］ attı! Batı senin koltuk rüzgârın; düğme 8 diyor. Kazan!",
            "good": "Kazandın!",
            "bad": "Seat Wind ile 8: «Kazan» düğmesine bas."
          },
          {
            "say": "Mixed Shifted Chows 6 (［234m 345p 456s］) + Seat Wind 2 = 8. Aynı bekleyişte Doğu 7, Batı 8 verdi. Rüzgârları hep o anki tura ve koltuğa göre say."
          }
        ]
      }
    ]
  },
  "g7": {
    "title": "Chow, pung ve kong",
    "point": "Sadece 8 puan hâlâ görünüyorsa çağır",
    "stages": [
      {
        "steps": [
          {
            "say": "Çağırmak riichi'deki gibidir: chow yalnızca solundaki oyuncudan, pung ve kong herkesten. Pung, chow'dan önce gelir."
          },
          {
            "say": "Dikkat: çağırınca Concealed Hand (2) ve Fully Concealed Hand (4) gider. Çağırmadan önce sor: hâlâ 8 yapabilir miyim?"
          },
          {
            "say": "Soldaki oyuncu bir ［2m］ attı. Pung yapabilirsin; ama Bambu ve Yeşil Ejderha dolu bir elde Karakter pung'ı 8'e ulaşmana yardım eder mi?",
            "good": "İyi karar! Karakter pung'ı Half Flush'ı öldürür ve hiç 8 görünmez. O ［22m］ zaten atılacak.",
            "bad": "Karakter pung'ı Half Flush'ı kaybettirir; sadece 1 puanlık fanlar kalır. Burada pas."
          },
          {
            "say": "Bir 4 Bambu çektin, Bambular iyi bağlandı. 8 puan için ne atarsın?",
            "good": "Güzel. Şimdi bir Yeşil Ejderha bekle.",
            "bad": "Bambu ve Yeşil Half Flush'ı kurar. Bir ［2m］ at.",
            "why": { "F": "［FF］ pung yaparsan Dragon Pung olur; tut. Bir Karakter at.", "1s": "Bambu, rengin kendisi. ［2m］ kaldıkça Half Flush yok.", "5s": "［5s］ de renge uyar. İşe yaramayan Karakteri at." }
          },
          {
            "say": "Soldaki oyuncu bir ［F］ attı. Pung yap: yalnız Bambu ve onur taşı Half Flush 6 + Dragon Pung 2 eder, 8 görünüyor. Pung!",
            "good": "Pung! Yeşil Ejderha pung'ı.",
            "bad": "Burada pung: Half Flush 6 + Dragon Pung 2, 8 eder."
          },
          {
            "say": "Çağırdıktan sonra bir taş atarsın. Son Karakteri at, hazırsın.",
            "good": "Hazır! 2 ya da 5 Bambu ile: Half Flush 6, Dragon Pung 2, Two Terminal Chows 1: 9.",
            "bad": "Bambuları tut. ［2m］'yi at, hazırsın."
          },
          {
            "say": "Kong dört aynı taştır: atılan taşla açık kong, kendi dört taşınla kapalı kong ya da bir pung'a eklenen eklemeli kong. Kong'dan sonra duvarın arkasından çeker, sonra atarsın."
          },
          {
            "say": "［555p］ pung yaptın, sonra dördüncü ［5p］'yi kendin çekip ekledin. Bu hangi kong?",
            "opts": ["Kapalı kong", "Eklemeli kong", "Atılan taşla açık kong"],
            "good": "Doğru! Bir pung'a eklemek eklemeli kongdur. Açık kong gibi sayılır (1) ve başkaları onu çalabilir: sonraki bölüm.",
            "bad": "Tam değil: bir pung'a eklemek eklemeli kongdur.",
            "why": { "0": "Kapalı kong, dördü de kendi çektiğin taşlardır. Pung'a eklemek eklemeli kongdur.", "2": "Açık kong, elindeki üç taşa atılan bir taşı katar. Kendi çektiğini pung'a eklemek eklemeli kongdur." }
          },
          {
            "say": "Dördüncü Yeşil Ejderha'yı çektin! ［FFF］ pung'ına ekle: «Kong'a tamamla» düğmesine bas.",
            "good": "Kong! Açık kong gibi 1 ekler ve hazır kalırsın. Yedek taş arkadan gelir.",
            "bad": "Burada «Kong'a tamamla» düğmesine bas. Yeşil'i atmak Dragon Pung'ı bozar; kong 1 ekler ve seni hazır tutar."
          },
          {
            "say": "Yedek taş bir Kuzey. Hazır kalmak için ne atarsın?",
            "good": "Doğru! Hâlâ 2 ya da 5 Bambu bekliyorsun; artık Half Flush 6, Dragon Pung 2, Melded Kong 1, Two Terminal Chows 1: 10.",
            "bad": "Bambular bekleyişini oluşturur. Gereksiz ［N］'yi at."
          }
        ]
      }
    ]
  },
  "g13": {
    "title": "Kong'lar ve yedek taşla kazanç",
    "point": "Kapalı kong 2; yedek taşla kazanç 8 eder",
    "stages": [
      {
        "steps": [
          {
            "say": "Kong'lar da puan getirir: Melded Kong 1, Concealed Kong 2. İkisi Two Melded Kongs 4 ya da Two Concealed Kongs 8 eder; üç tanesi 32, dört tanesi 88."
          },
          {
            "say": "Bir kapalı kong kaç eder?",
            "opts": ["1", "2", "4"],
            "good": "Evet, 2; kendin kurduğun için açık kongdan fazla.",
            "bad": "Tam değil: kapalı kong 2 eder.",
            "why": { "0": "1 açık kongdur. Kapalı kong 2 eder.", "2": "4 iki açık kongdur. Bir kapalı kong 2 eder." }
          },
          {
            "say": "Kong'un yedek taşıyla kendi çekişinle kazan: Out with Replacement Tile, 8! Birinin pung'a eklediği taşla kazanmak da Robbing the Kong, 8 (kapalı kongdan olmaz)."
          },
          {
            "say": "［5p］ bekliyorsun. Başka bir oyuncu dördüncü ［5p］'yi ［555p］ pung'ına ekliyor. Ne olur?",
            "opts": ["Onunla kazanabilirsin: Robbing the Kong, 8", "Kong taşıyla kazanılmaz", "Kazanabilirsin ama ek fan yok"],
            "good": "Doğru! Eklenen taşla kazanabilirsin: Robbing the Kong, 8; kong da hiç gerçekleşmez.",
            "bad": "Tam değil: eklenen taşla Robbing the Kong, 8 ile kazanılır.",
            "why": { "1": "Eklenen taşla kazanılabilir: bu Robbing the Kong, 8.", "2": "Fan var: eklenen taşla kazanmak Robbing the Kong, 8." }
          },
          {
            "say": "Dört 5 Bambun var ve yalnız 9'u bekliyorsun. «Kapalı kong» düğmesine bas.",
            "good": "Kong! Şimdi duvarın arkasından yedek taş.",
            "bad": "Burada kong: kapalı kong 2 eder, yedek taş da bir kazanma şansı daha."
          },
          {
            "say": "Yedek taş 9 Bambu; tekli bekleyişin! «Kendi çekişi» düğmesine bas!",
            "good": "Out with Replacement Tile!",
            "bad": "16 eder: «Kendi çekişi» düğmesine bas."
          },
          {
            "say": "Out with Replacement Tile 8, Fully Concealed Hand 4, Concealed Kong 2, No Honors 1, Single Wait 1: 16. Kong, yedek taşla kazanma şansı da demek."
          }
        ]
      }
    ]
  },
  "g14": {
    "title": "Duvarın sonu ve Last Tile",
    "point": "Last Tile Draw / Claim 8, Last Tile 4",
    "stages": [
      {
        "steps": [
          {
            "say": "Duvarın son taşının kendi fanları var: onu çekerek kazanmak Last Tile Draw, 8; son atılan taşla kazanmak Last Tile Claim, 8. Riichi'nin 1 han'lık haitei'sinden çok daha fazla."
          },
          {
            "say": "Son taşı çeken oyuncu bir taş atıyor ve sen onunla kazanıyorsun. Hangi fan?",
            "opts": ["Last Tile Draw, 8", "Last Tile Claim, 8", "Last Tile, 4"],
            "good": "Doğru! Son atılan taşla kazanmak Last Tile Claim.",
            "bad": "Tam değil: son atılan taşla kazanmak Last Tile Claim.",
            "why": { "0": "Last Tile Draw, onu kendin çektiğinde. Atılan taşla kazanç Last Tile Claim.", "2": "Last Tile dördüncü kopyayla ilgili, duvarın sonuyla değil. Bu Last Tile Claim." }
          },
          {
            "say": "Bir tane daha: Last Tile, 4. Kazandıran taşın diğer üç kopyası atılan taşlarda ya da açık setlerde zaten görünüyorsa sayılır; en son kopyayla kazanırsın."
          },
          {
            "say": "［46p］ ile 5 Daire bekliyorsun ve sonuncusuyla kazanıyorsun. Last Tile ne zaman geçerli?",
            "opts": ["İkisi atılanlarda, biri senin elinde", "Sadece biri atılanlarda", "İkisi atılanlarda, biri birinin pung'ında"],
            "good": "Doğru. Atılanlar ve pung diğer üçünü gösteriyor: Last Tile, 4.",
            "bad": "Tam değil: diğer üçü atılan taşlarda ya da açık setlerde görünmeli.",
            "why": { "0": "Kendi elindeki taş görünür sayılmaz. Atılanlarda ya da setlerde üç tane gerekir.", "1": "Bir tanesinin görünmesi yetmez: diğer üçü de görünmeli." }
          },
          {
            "say": "Duvar artık boş: az önce çektiğin ［6s］ son taştı."
          },
          {
            "say": "［6s］ elini tamamlıyor. Normal bir kendi çekişi sadece 7 ederdi; ama bu son taş, yani Last Tile Draw geçerli. «Kendi çekişi» düğmesine bas!",
            "good": "Last Tile Draw!",
            "bad": "Düğme 15 diyor: «Kendi çekişi» düğmesine bas."
          },
          {
            "say": "Last Tile Draw 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1: 15. Normalde kazanamayan 7 puanlık bir el son taşta kazanabilir. Duvara göz kulak ol."
          }
        ]
      }
    ]
  },
  "g8": {
    "title": "Ödemeler ve sıralama",
    "point": "8 puanlık taban artı fan; beraberlikte ödeme yok",
    "stages": [
      {
        "steps": [
          {
            "say": "Kazanan, diğer üç oyuncunun her birinden 8 puanlık taban alır. Üstüne, atılan taşla kazançta taşı atan fan puanını öder; kendi çekişinde üçü de öder (çiçekler fana eklenir)."
          },
          {
            "say": "Sağdaki oyuncunun attığı taşla 12 puanlık bir el kazandın. O ne öder?",
            "opts": ["12", "20", "36"],
            "good": "Doğru! 12 + 8 = 20. Diğer ikisi 8'er öder; yani toplam 36 alırsın.",
            "bad": "Tam değil: taşı atan fan artı 8 puanlık taban öder.",
            "why": { "0": "Sadece fan değil: 8 puanlık tabanı da ekle, 20.", "2": "36, üçünün birlikte ödediği. Sağdaki oyuncu 12 + 8 = 20 öder." }
          },
          {
            "say": "Kendi çekişinle 10 puanlık bir el kazandın. Diğerlerinin her biri ne öder?",
            "opts": ["8", "10", "18"],
            "good": "Evet, üçü de 10 + 8 = 18 öder: toplam 54!",
            "bad": "Tam değil: kendi çekişinde herkes fan + 8 öder.",
            "why": { "0": "8 sadece taban. Kendi çekişinde 10'u da ekle: 18.", "1": "Tek başına 10 yetmez: 8 puanlık tabanı da ekle, 18." }
          },
          {
            "say": "Karşıdaki oyuncu, soldakinin attığı taşla 16 puanlık bir el kazanıyor. Sen ne ödersin?",
            "opts": ["0", "8", "24"],
            "good": "Doğru! Taş atmayanlar da 8 puanlık taban öder.",
            "bad": "Tam değil: taş atmasan da 8 puanlık taban ödersin.",
            "why": { "0": "Riichi'nin aksine herkes 8 puanlık taban öder.", "2": "Taşı atan soldaki oyuncu 16 + 8 = 24 öder. Sen sadece 8." }
          },
          {
            "say": "Birden çok oyuncu aynı taşla kazanırsa, taşı atandan sonra sırada ilk olan kazanır: sonraki oyuncu, sonra karşıdaki, sonra öncekisi."
          },
          {
            "say": "8 puanın altında kazanç ilan edersen ne olur?",
            "opts": ["Hiçbir şey", "Diğer her oyuncuya 10 ödersin", "El berabere biter"],
            "good": "Doğru: sahte kazanç 30'a mal olur. O eli artık kazanamazsın ama oyun sürer.",
            "bad": "Tam değil: bu sahte kazançtır ve diğer her oyuncuya 10 ödersin.",
            "why": { "0": "Ceza var: diğer her oyuncuya 10, toplam 30.", "2": "El devam eder. İlan eden herkese 10 öder ve sadece o eli artık kazanamaz." }
          },
          {
            "say": "Duvar bitince hazır olmayan ele ödeme yok: kimsenin puanı değişmez, sayaç ya da depozito da yok."
          },
          {
            "say": "Puanlar 0'dan başlar ve eksiye düşebilir. Son elden sonra sıralar 4, 2, 1 ve 0 masa puanı getirir. Turnuvalar eşitliği farklı ele alır; bu oyunda eşit puan aynı sıra puanını alır."
          },
          {
            "say": "Bir el berabere bitti ve hazır olmayan tek kişi sendin. Ne ödersin?",
            "opts": ["0", "Herkese 1", "Herkese 8"],
            "good": "Aynen. Beraberlikte kimse ödemez.",
            "bad": "Tam değil: hazır olmayan ele ödeme yok, yani 0.",
            "why": { "1": "Riichi'deki hazır olmayan el ödemesi burada yok: 0.", "2": "8, kazancın tabanı. Beraberlikte kimse ödemez." }
          }
        ]
      }
    ]
  },
  "g9": {
    "title": "Gerçek bir el dene",
    "point": "8 puanını planla ve kazan",
    "stages": [
      {
        "steps": [
          {
            "say": "Son olarak bir eli baştan sona oyna. Sağ üstteki Koç hedeflenecek fanı ve hazır olmaya ne kadar kaldığını gösterir."
          },
          {
            "say": "Zaten ［123m 456p 789s］ var: üç renkte 123, 456, 789, yani Mixed Straight, 8 puan! Şimdi ［4p 66p］ ile bir set ve bir çift daha yap."
          },
          {
            "say": "İşine yaramayan onur taşlarından birini at, ［W N］.",
            "good": "Güzel.",
            "bad": "Düz sıranın taşlarını tut. ［W］ ya da ［N］ at."
          },
          {
            "say": "Bir 3 Daire çektin: artık ［3p 4p］. Diğer onur taşını at, hazırsın.",
            "good": "2, 4 ya da 5 Daire bekliyorsun. 2 ya da 5 düz sırayı korur: 12. 4, ［456p］'yi bozar: sadece 3. Kazanmadan önce düğmeye bak.",
            "bad": "［3p 4p］ bekleyişini oluşturur. Kalan onur taşını at."
          },
          {
            "say": "Sağdaki oyuncu bir ［4p］ attı. Düğmeye bak ve karar ver.",
            "good": "İyi karar! 4, ［456p］'yi bozar: sadece 3 puan. Sahte kazançtan kurtuldun.",
            "bad": "4 düz sırayı bozar: 3 puan. Pas geç ve 2 ya da 5 Daire bekle."
          },
          {
            "say": "Bir 2 Daire! Düğme 12 diyor. Kazan!",
            "good": "Kazandın!",
            "bad": "Mixed Straight, 8 veya fazla: kazan!"
          },
          {
            "say": "Mixed Straight 8, Concealed Hand 2, All Chows 2: 12. Kural kursunu bitirdin! Derslerde fan hedeflemeyi çalış."
          }
        ]
      }
    ]
  },
  "_cats": {
    "plan": {
      "name": "Fan hedeflemek",
      "desc": "Elinin uyduğu 8 puanlık fanı seç"
    },
    "eff": {
      "name": "Eli kurmak",
      "desc": "Daha hızlı hazır ol"
    },
    "count": {
      "name": "Puan saymak",
      "desc": "Bir kazancın puanını say"
    },
    "wait": {
      "name": "Bekleyişler ve 8 puan",
      "desc": "8 eden bekleyişleri tut"
    },
    "call": {
      "name": "Ne zaman çağırmalı",
      "desc": "Çağır ya da kapalı kal"
    },
    "pay": {
      "name": "Ödemeler",
      "desc": "Kim ne öder"
    }
  }
});

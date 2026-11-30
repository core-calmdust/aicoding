/* 国標麻将のルールコースの訳（Bahasa Indonesia、id）— 手で訳したもの。形は lesson-data.js の各レッスンと同じ（文の葉だけ）。lesson-data.js の l10n('id') が重ねる。
   検査：node gbmj/tools/lesson-l10n-check.js id（数字・牌・番の名前が英語とそろっているか）。番の名前はゲームの言語ごとの名前（i18n.js / i18n/id.js）。 */
(window.GBLessonL10N = window.GBLessonL10N || {})['id'] = Object.assign((window.GBLessonL10N || {})['id'] || {}, {
  "g1": {
    "title": "Bedanya dengan riichi",
    "point": "Fan sebagai ganti yaku, minimal 8 poin, tanpa riichi, dora, atau furiten",
    "stages": [
      {
        "steps": [
          {
            "say": "Halo, aku Chuntile! Ubin, ambil lalu buang, empat set dan sepasang: semuanya seperti riichi. Bedanya yang besar: sebagai ganti yaku ada 81 \"fan\". Jumlahkan poinnya, kamu butuh 8 atau lebih untuk menang."
          },
          {
            "say": "Apa yang kamu butuhkan untuk menang di sini?",
            "opts": ["Minimal satu yaku", "Fan senilai 8 poin atau lebih", "Deklarasi riichi"],
            "good": "Betul! 8 poin dari fan. Tidak ada riichi atau dora: semua poin datang dari fan.",
            "bad": "Belum tepat: kamu butuh fan senilai 8 poin atau lebih.",
            "why": { "0": "Di sini tidak ada yaku. Kamu menjumlahkan fan, dan butuh 8 atau lebih.", "2": "Di sini tidak ada riichi. Dengan 8 poin fan kamu bisa menang, mengambil buangan atau tidak." }
          },
          {
            "say": "Furiten juga tidak ada: ubin yang pernah kamu buang sendiri pun bisa kamu menangkan dari buangan orang lain. Ayo coba sekarang."
          },
          {
            "say": "Buang satu ［6p］ dari ［3456p 6p］, maka kamu siap menunggu 3 dan 6 Bulatan. Buang ［6p］.",
            "good": "Sekarang kamu menunggu 3 atau 6 Bulatan. Di riichi ini furiten: tidak boleh menang dengan 6 yang baru kamu buang.",
            "bad": "Buang ［6p］ di sini, kita uji apakah kamu bisa menang dengan ubin yang kamu buang."
          },
          {
            "say": "Sambil menunggu, perbedaan lain. Tidak ada dora apa pun; sebagai gantinya ada 8 bunga, masing-masing bonus 1 poin."
          },
          {
            "say": "All Chows dan All Simples tetap dihitung setelah mengambil buangan, dan tangan satu jenis tidak turun nilainya saat terbuka. Poin hanyalah jumlah fan: tanpa fu, tanpa lipat ganda."
          },
          {
            "say": "Bandar menang dengan tangan 12 poin. Dibanding bukan bandar yang menang dengan tangan sama?",
            "opts": ["Bandar dapat 1,5×", "Sama", "Bandar dapat 2×"],
            "good": "Betul! Bandar atau bukan, poinnya sama, dan bandar tidak mengulang: bandar berganti tiap ronde. Satu permainan 16 ronde (di sini bisa juga 4 atau 8).",
            "bad": "Belum tepat: bandar dan bukan bandar dapat poin yang sama.",
            "why": { "0": "Di riichi 1,5×, tapi di sini semua dapat poin yang sama.", "2": "Tidak ada lipat ganda: semua dapat poin yang sama." }
          },
          {
            "say": "Pemain kanan membuang ［6p］, ubin yang baru kamu buang. Di sini tidak ada furiten, jadi kamu bisa menang!",
            "good": "Menang! Di sini kamu bebas mengganti tunggu.",
            "bad": "Menang di sini: ubin yang kamu buang sendiri pun bisa jadi kemenangan."
          },
          {
            "say": "Pure Straight 16 (123-456-789 dalam satu jenis), Concealed Hand 2, All Chows 2, One Voided Suit 1: 21. 6 Bulatan yang dilarang di riichi jadi kemenangan bagus di sini."
          }
        ]
      }
    ]
  },
  "g2": {
    "title": "144 ubin dan bunga",
    "point": "8 bunga, masing-masing 1 poin, tidak dihitung untuk 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Karakter, Bulatan, dan Bambu 1–9 ditambah angin dan naga: 136 ubin, sama seperti riichi. Tambahkan 8 bunga, jadilah 144."
          },
          {
            "say": "Bunga adalah empat musim dan empat tanaman. Kalau mengambil bunga, letakkan terbuka di sampingmu lalu ambil ganti dari ujung belakang dinding. Dua di samping papan namamu adalah milikmu."
          },
          {
            "say": "Bunga di tangan awal juga disisihkan dan diganti, mulai dari bandar. Berbeda dengan aturan Taiwan atau Hong Kong, tidak ada \"bunga kursi sendiri\": setiap bunga bernilai 1."
          },
          {
            "say": "Berapa poin satu bunga?",
            "opts": ["0", "1", "2"],
            "good": "Ya, 1 poin masing-masing, ditambahkan ke fan saat kamu menang.",
            "bad": "Belum tepat: setiap bunga bernilai 1 poin.",
            "why": { "0": "Bukan nol: saat menang, setiap bunga menambah 1.", "2": "Terlalu banyak: setiap bunga hanya 1." }
          },
          {
            "say": "Kamu punya 4 bunga dan tanganmu bernilai 6 poin fan. Bisakah menang?",
            "opts": ["Bisa (6 + 4 = 10)", "Tidak (8 hanya menghitung fan)", "Bisa, dengan menghitung 2 bunga saja"],
            "good": "Betul! Minimal 8 poin hanya menghitung fan. Bunga adalah bonus setelah kamu bisa menang.",
            "bad": "Itu jebakannya: 8 hanya menghitung fan, bukan bunga. 6 tidak cukup.",
            "why": { "0": "Itu jebakannya: 8 hanya menghitung fan, bukan bunga. 6 tidak cukup.", "2": "Satu atau dua sama saja: tidak ada bunga yang dihitung untuk 8." }
          },
          {
            "say": "Barat dan Utara sendirian. Buang salah satunya, dan perhatikan ambilan berikutnya.",
            "good": "Bagus: ubin kehormatan yang sendirian dibuang dulu, set-setmu tetap utuh.",
            "bad": "Itu bagian dari set. Pilih ［W］ atau ［N］."
          },
          {
            "say": "Giliranmu mengambil. Lihat ubin baru di kanan, lalu buang kehormatan yang satunya.",
            "good": "Hebat. Kehormatan sudah habis, tinggal tiga jenis.",
            "bad": "Itu bagian dari set. Buang kehormatan yang tersisa."
          },
          {
            "say": "Ambilanmu tadi bunga, dan gantinya dari ujung belakang dinding juga bunga! Satu ganti lagi membawa 5 Bambu. Ganti terus sampai bukan bunga. Sekarang empat bunga: 4 poin."
          }
        ]
      }
    ]
  },
  "g3": {
    "title": "Bentuk menang",
    "point": "Empat set dan sepasang, ditambah Seven Pairs dan tangan khusus",
    "stages": [
      {
        "steps": [
          {
            "say": "Kemenangan dasar sama seperti riichi: empat set (chow atau pung) dan sepasang, 14 ubin."
          },
          {
            "say": "Bentuk khusus pertama adalah Seven Pairs (24 poin). Berbeda dengan riichi, empat ubin sama boleh dihitung dua pasang, dan saat itu Tile Hog (2) juga ditambahkan."
          },
          {
            "say": "Thirteen Orphans: ke-13 ubin ujung dan kehormatan ditambah satu lagi, 88. Lesser Honors and Knitted Tiles: 14 ubin lepas seperti ［147m 25p 369s ESWNPF］, 147/258/369 dibagi ke tiga jenis ditambah kehormatan, 12."
          },
          {
            "say": "Knitted Straight adalah sembilan ubin ［147m 258p 369s］ ditambah satu set dan sepasang, 12. Riichi tidak punya yang seperti ini, jadi lihat dulu di panduan fan."
          },
          {
            "say": "Dalam Seven Pairs, bolehkah empat ubin sama dihitung dua pasang?",
            "opts": ["Tidak, sama seperti riichi", "Boleh, dan Tile Hog (2) ditambahkan", "Boleh, tapi Seven Pairs tidak dihitung lagi"],
            "good": "Betul. ［1122m 3344p 5555s 77s］ juga Seven Pairs: dengan Tile Hog nilainya 27.",
            "bad": "Bukan begitu: di sini empat yang sama boleh, dan menambah Tile Hog (2).",
            "why": { "0": "Riichi melarangnya, tapi di sini empat yang sama bisa jadi dua pasang.", "2": "Seven Pairs tetap 24, dan Tile Hog (2) ditambahkan di atasnya." }
          },
          {
            "say": "Tangan ini belum punya pasangan. Buang Timur dan tunggu 9 Bambu.",
            "good": "Sekarang kamu menunggu 9 Bambu saja.",
            "bad": "Yang lain sudah jadi set. Buang Timur."
          },
          {
            "say": "9 Bambu! Sekarang ada pasangan. Cukupkah fannya? Tekan Ambil sendiri.",
            "good": "Menang! Mari lihat fan apa saja yang didapat.",
            "bad": "Bentuknya lengkap: tekan Ambil sendiri."
          },
          {
            "say": "Mixed Shifted Chows 6 (234, 345, 456 di tiga jenis), Fully Concealed Hand 4, All Chows 2, Single Wait 1: 13. Setelah bentuknya lengkap, selalu hitung poinnya."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Dengan ［1111m］ dihitung dua, kamu punya enam pasang: kurang satu ke Seven Pairs. Apa yang kamu buang?",
            "good": "Betul! Sekarang tunggu tunggal pada ubin lepas yang lain. ［1111m］ dihitung dua pasang.",
            "bad": "Memecah pasangan menjauhkanmu dari Seven Pairs. Buang ［7s］ atau ［E］ yang lepas.",
            "why": { "1m": "Di sini ［1111m］ bernilai dua pasang, simpan. Buang ubin yang lepas." }
          },
          {
            "say": "Itu ubinmu! Menang dengan Seven Pairs.",
            "good": "Seven Pairs!",
            "bad": "Seven Pairs bernilai 24: tekan Menang."
          },
          {
            "say": "Seven Pairs 24, Tile Hog 2 (empat 1 Karakter sebagai dua pasang): 26 dengan Timur, 27 dengan 7 Bambu ditambah No Honors 1. Seven Pairs sudah mencakup Concealed Hand dan Single Wait."
          }
        ]
      }
    ]
  },
  "g4": {
    "title": "Menang dengan 8 poin",
    "point": "Lewati tunggu yang kurang dari 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Tanganmu ［123m 456m 78m 234s 99p］ bisa menang dengan 3, 6, atau 9 Karakter, tapi poinnya sangat berbeda!"
          },
          {
            "say": "Dengan 9 kamu melengkapi 123-456-789 satu jenis: Pure Straight, 16. Dengan 3 atau 6 tidak ada urutan itu, hanya Concealed Hand 2, All Chows 2, dan Short Straight 1 (enam berurutan): 5."
          },
          {
            "say": "Tombol Menang dan Ambil sendiri menunjukkan nilai kemenangan. Di bawah 8 poin tombolnya jadi oranye dan meminta konfirmasi."
          },
          {
            "say": "Pemain kiri membuang 6 Karakter. Lihat poin di tombol: kalau di bawah 8, jangan menang, tekan Lewat.",
            "good": "Bagus! Menyatakan menang di bawah 8 adalah menang palsu: kamu membayar 10 kepada setiap pemain lain dan tidak bisa menang di ronde itu lagi.",
            "bad": "Itu hanya 5 poin, tidak cukup. Lewati dan tunggu 9."
          },
          {
            "say": "Kamu mengambil Utara. Bahkan dengan ambil sendiri, 3 atau 6 hanya 7 (Fully Concealed Hand 4, All Chows 2, Short Straight 1). Buang Utara dan tunggu 9.",
            "good": "Sekarang tunggu 9.",
            "bad": "Buang Utara, jangan rusak tangan siapmu!"
          },
          {
            "say": "Pemain kanan membuang 9 Karakter! Tombolnya 20. Menang!",
            "good": "Menang!",
            "bad": "Yang ini bernilai 20: tekan Menang."
          },
          {
            "say": "Pure Straight 16 + Concealed Hand 2 + All Chows 2 = 20. Tangan siap yang sama bisa bernilai sangat berbeda, selalu periksa setiap tunggu."
          }
        ]
      }
    ]
  },
  "g5": {
    "title": "Menghitung fan",
    "point": "Jumlahkan fan; lewati yang sudah tercakup",
    "stages": [
      {
        "steps": [
          {
            "say": "Jumlahkan semua fan yang cocok. ［123m 123p 123s］ adalah Mixed Triple Chow, 8 poin; dengan All Chows 2 dan Concealed Hand 2 jadi 8 + 2 + 2 = 12."
          },
          {
            "say": "Tapi fan yang selalu tercakup oleh fan yang lebih besar tidak ditambahkan lagi. Misalnya Full Flush (24) tidak pernah juga mendapat No Honors (1)."
          },
          {
            "say": "Contoh lain: Seven Pairs (24) mencakup Concealed Hand dan Single Wait; Three Concealed Pungs (16) mencakup Two Concealed Pungs. Panduan fan mencantumkan apa saja yang dicakup tiap fan."
          },
          {
            "say": "Kamu menang dengan ambil sendiri tanpa mengambil buangan. Selain Fully Concealed Hand (4), apakah Concealed Hand (2) dan Self-Drawn (1) ditambahkan?",
            "opts": ["Keduanya: 7", "Concealed Hand saja: 6", "Tidak keduanya: 4"],
            "good": "Betul. Fully Concealed Hand artinya \"tanpa mengambil buangan dan ambil sendiri\", jadi keduanya sudah di dalamnya.",
            "bad": "Belum tepat: fan yang tercakup dalam Fully Concealed Hand tidak ditambahkan.",
            "why": { "0": "Terlalu banyak: keduanya tercakup dalam Fully Concealed Hand, jadi hanya 4.", "1": "Concealed Hand juga tercakup. Saat ambil sendiri, Fully Concealed Hand menggantikannya." }
          },
          {
            "say": "Pung Putih dan Merah membentuk Two Dragon Pungs (6). Berapa kali Dragon Pung (2) ditambahkan?",
            "opts": ["Tidak sekali pun", "Sekali", "Dua kali"],
            "good": "Betul! Two Dragon Pungs terdiri dari dua Dragon Pung, jadi keduanya tidak ditambahkan.",
            "bad": "Dragon Pung tercakup dalam Two Dragon Pungs: jangan ditambahkan.",
            "why": { "1": "Sekali pun terlalu banyak: sudah ada di dalam 6 itu.", "2": "Itu jadi 10, terlalu banyak. Hanya 6." }
          },
          {
            "say": "Buang Timur dan tunggu 3 Bambu.",
            "good": "3 Bambu melengkapi triple chow!",
            "bad": "Buang Timur, sisanya membentuk triple chow."
          },
          {
            "say": "Itu 3 Bambu! Tekan Ambil sendiri.",
            "good": "Menang! Mari lihat rinciannya.",
            "bad": "Nilainya 16: tekan Ambil sendiri."
          },
          {
            "say": "Mixed Triple Chow 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1 (［123p 456p］) dan Edge Wait 1 (［12s］ menunggu 3): 16. Concealed Hand dan Self-Drawn sudah tercakup, jadi tidak ditambahkan."
          }
        ]
      }
    ]
  },
  "g10": {
    "title": "Fan kecil 1 dan 2 poin",
    "point": "Fan kecil pun bisa mencapai 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Fan 2 poin: All Simples (tanpa ujung atau kehormatan), All Chows (empat chow, pasangan angka), Concealed Hand (tanpa ambil buangan, menang dari buangan), Dragon Pung, Tile Hog (empat ubin sama tanpa kong), Two Concealed Pungs, dan lainnya."
          },
          {
            "say": "Berbeda dengan riichi, All Simples dan All Chows tetap dihitung setelah mengambil buangan, dan All Chows boleh tunggu apa saja, tengah atau tunggal juga. Hanya pasangan kehormatan yang merusaknya."
          },
          {
            "say": "Fan 1 poin, pertama empat pola chow: Pure Double Chow (chow sama dua kali), Mixed Double Chow (chow sama di dua jenis), Short Straight (enam berurutan), Two Terminal Chows (123 + 789 satu jenis)."
          },
          {
            "say": "［123m 123p］: chow yang sama di dua jenis berbeda. Fan apa ini?",
            "opts": ["Pure Double Chow", "Mixed Double Chow", "Short Straight"],
            "good": "Betul! Jenis berbeda menghasilkan Mixed Double Chow (1). Dengan ketiga jenis ia tumbuh jadi Mixed Triple Chow (8).",
            "bad": "Belum tepat: chow sama di jenis berbeda adalah Mixed Double Chow.",
            "why": { "0": "Pure Double Chow adalah jenis yang sama dua kali (［123m 123m］). Jenis berbeda menghasilkan Mixed Double Chow.", "2": "Short Straight adalah enam berurutan dalam satu jenis (［123m 456m］). Angka yang sama menghasilkan Mixed Double Chow." }
          },
          {
            "say": "Berikutnya tiga pola tunggu: Edge Wait (［12s］ untuk 3), Closed Wait (［13s］ untuk 2), Single Wait (pada pasangan). Pung ujung/kehormatan, One Voided Suit, No Honors, Self-Drawn, dan Melded Kong juga bernilai 1."
          },
          {
            "say": "Kamu menang dengan 7 Bulatan memakai ［89p］. Fan 1 poin apa yang kamu dapat?",
            "opts": ["Closed Wait", "Single Wait", "Edge Wait"],
            "good": "Ya, 89 menunggu 7 juga bentuk ujung: Edge Wait, seperti 12 menunggu 3.",
            "bad": "Belum tepat: menunggu dengan dua ubin ujung adalah Edge Wait.",
            "why": { "0": "Closed Wait adalah tunggu tengah, seperti ［79p］ untuk 8. ［89p］ untuk 7 adalah bentuk ujung: Edge Wait.", "1": "Single Wait adalah menunggu satu ubin untuk pasangan. ［89p］ untuk 7 adalah Edge Wait." }
          },
          {
            "say": "Tangan ini penuh fan kecil. Buang Utara yang sendirian dan tunggu 4 atau 7 Bambu.",
            "good": "Siap dengan tunggu dua sisi. 4 maupun 7 Bambu bernilai 8: Concealed Hand, All Chows, All Simples, dan dua fan chow ganda.",
            "bad": "Ubin itu bagian dari set. Buang Utara yang sendirian."
          },
          {
            "say": "Pemain kanan membuang ［7s］. Tombolnya 8. Menang!",
            "good": "Menang!",
            "bad": "Pas 8: tekan Menang."
          },
          {
            "say": "Concealed Hand 2, All Chows 2, All Simples 2, Pure Double Chow 1 (［234m 234m］) dan Mixed Double Chow 1 (［234m 234p］): pas 8 hanya dari fan kecil."
          }
        ]
      }
    ]
  },
  "g11": {
    "title": "Chicken Hand dan jebakan 1 poin",
    "point": "Tanpa fan bernilai 8; satu fan 1 poin saja tidak bisa menang",
    "stages": [
      {
        "steps": [
          {
            "say": "Tangan tanpa fan sama sekali adalah Chicken Hand, bernilai 8. Sesederhana apa pun, nol fan berarti kamu bisa menang dengan 8: cara termudah melewati batas minimal."
          },
          {
            "say": "Jebakannya: kalau muncul tepat satu fan 1 poin, itu bukan Chicken Hand lagi, hanya 1 poin, dan kamu tidak bisa menang."
          },
          {
            "say": "Tangan terbuka hanya mendapat One Voided Suit (1). Bisakah menang?",
            "opts": ["Bisa (Chicken Hand, 8)", "Tidak (hanya 1 poin)", "Bisa, dengan ambil sendiri"],
            "good": "Betul. Dengan fan apa pun tidak ada Chicken Hand, dan 1 poin tidak bisa menang.",
            "bad": "Belum tepat: fan 1 poin membatalkan Chicken Hand.",
            "why": { "0": "Chicken Hand butuh nol fan. Dengan One Voided Suit hanya 1.", "2": "Dengan ambil sendiri, Self-Drawn menambah 1: 2 poin. Masih jauh dari 8." }
          },
          {
            "say": "Kamu sudah pung ［888p］, dan menunggu 5 atau 8 Bambu. Berapa nilai masing-masing?"
          },
          {
            "say": "Pemain kiri membuang ［5s］. Periksa poin di tombol lalu putuskan.",
            "good": "Keputusan bagus! Dengan 5 kamu dapat ［567s 567s］, Pure Double Chow 1: hanya 1 poin, dan tidak ada Chicken Hand.",
            "bad": "5 hanya memberi Pure Double Chow (1). Lewati di sini."
          },
          {
            "say": "Kamu tidak butuh ［1p］ yang kamu ambil. Buang dan tunggu 8 Bambu.",
            "good": "Sekarang tunggu 8.",
            "bad": "Jangan rusak tangan siapmu, buang ［1p］ yang kamu ambil."
          },
          {
            "say": "Pemain kanan membuang ［8s］! Dengan 8 tidak ada fan sama sekali: Chicken Hand, 8. Menang!",
            "good": "Menang!",
            "bad": "Tombolnya 8: tekan Menang."
          },
          {
            "say": "Tanpa fan sama sekali: Chicken Hand, 8. Pada tunggu yang sama, 5 Bambu dengan fan 1 poinnya tidak bisa menang. Kejutan khas mahjong Tiongkok."
          }
        ]
      }
    ]
  },
  "g6": {
    "title": "Fan yang sering kamu pakai",
    "point": "Capai 8 dengan Half Flush, Mixed Triple Chow, All Pungs",
    "stages": [
      {
        "steps": [
          {
            "say": "Fan utama yang mencapai 8. 8 poin: Mixed Triple Chow (chow sama di 3 jenis), Mixed Straight (123/456/789 di tiga jenis), Chicken Hand, dan lainnya. 6 poin: Half Flush, All Pungs, Mixed Shifted Chows, All Types, Two Dragon Pungs, Melded Hand."
          },
          {
            "say": "Fan 6 poin ditambah satu fan 2 poin (Concealed Hand, Dragon Pung, All Simples…) jadi 8. Di bab ini kamu akan benar-benar menang dengan Half Flush, Mixed Triple Chow, dan All Pungs."
          },
          {
            "say": "Mana yang fan 6 poin?",
            "opts": ["Mixed Triple Chow", "Half Flush", "Full Flush"],
            "good": "Betul! Half Flush bernilai 6, satu fan 2 poin lagi jadi 8.",
            "bad": "Belum tepat: yang 6 poin adalah Half Flush.",
            "why": { "0": "Mixed Triple Chow bernilai 8, cukup sendiri.", "2": "Full Flush bernilai 24: hanya satu jenis, jadi jauh lebih besar." }
          },
          {
            "say": "Kebanyakan Karakter dan kehormatan. Mengincar Half Flush, apa yang dibuang dulu?",
            "good": "Betul! Bulatan tidak bisa masuk Half Flush. Putih yang sendirian masih bisa jadi Dragon Pung.",
            "bad": "Half Flush adalah Karakter ditambah kehormatan. Buang Bulatan dulu.",
            "why": { "P": "［P］ adalah kehormatan, jadi cocok untuk Half Flush; satu lagi jadi Dragon Pung. Buang Bulatan.", "E": "［EE］ pasangan berharga. Buang Bulatan yang tidak terpakai." }
          },
          {
            "say": "Putih: sekarang ［PP］! Buang Bulatan yang lain dan kamu menunggu Timur atau Putih.",
            "good": "Siap! Yang mana pun, Half Flush 6 + Concealed Hand 2 sudah 8 atau lebih.",
            "bad": "Karakter dan kehormatan adalah inti Half Flush. Buang Bulatan terakhir."
          },
          {
            "say": "Pemain kanan membuang ［P］! Menang.",
            "good": "Menang!",
            "bad": "Half Flush mencapai 8 atau lebih: tekan Menang."
          },
          {
            "say": "Half Flush 6, Dragon Pung 2, Concealed Hand 2, Two Terminal Chows 1 (［123m 789m］): 11. \"6 + fan 2 poin\": jalan paling umum melewati 8."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Kamu punya ［567］ di Karakter dan Bulatan. Untuk mempertahankan fan 8 poin, apa yang kamu buang?",
            "good": "Betul! Simpan ［57s］ dan tunggu 6 Bambu: 567 di ketiga jenis adalah Mixed Triple Chow, 8.",
            "bad": "Simpan ［57s］ untuk triple chow. Buang ［8s］.",
            "why": { "5s": "Membuang ［5s］ menunggu 6 atau 9 Bambu, 8 ubin, tapi triple chow hilang: 5 poin, tidak bisa menang.", "2s": "Membuang ［2s］ juga menunggu 6 atau 9 Bambu untuk hanya 5–6 poin. 8 poin lebih penting dari tunggu lebar.", "7s": "Membuang ［7s］ merusak triple chow. Buang ［8s］ dan simpan ［57s］." }
          },
          {
            "say": "Pemain kanan membuang ［6s］! Menang.",
            "good": "Menang!",
            "bad": "Mixed Triple Chow: tekan Menang."
          },
          {
            "say": "Mixed Triple Chow 8, Concealed Hand 2, All Chows 2, Short Straight 1 (［234s 567s］), Closed Wait 1: 14. Ubinnya lebih sedikit, tapi tunggunya bernilai 8."
          }
        ]
      },
      {
        "steps": [
          {
            "say": "Pemain kiri membuang ［C］. Tanganmu isinya pung dan pasangan, apa yang kamu lakukan?",
            "good": "Pung! All Pungs tetap 6 saat terbuka, dan pung Merah menambah Dragon Pung 2: 8 sudah terlihat.",
            "bad": "Pung di sini: All Pungs 6 + Dragon Pung 2 jadi 8 meski terbuka."
          },
          {
            "say": "Setelah mengambil buangan, kamu membuang satu. Ubin mana yang tidak berguna?",
            "good": "Siap menunggu 8 Bulatan atau 9 Bambu.",
            "bad": "Pung dan pasangan membangun All Pungs. Buang ［N］ yang sendirian."
          },
          {
            "say": "Pemain kanan membuang ［8p］! Menang.",
            "good": "Menang!",
            "bad": "All Pungs: tekan Menang."
          },
          {
            "say": "All Pungs 6, Dragon Pung 2, Two Concealed Pungs 2 (［555m 222s］): 10. Tangan pung tetap bernilai saat terbuka, jadi pung mempercepatnya."
          }
        ]
      }
    ]
  },
  "g12": {
    "title": "Angin putaran dan angin kursi",
    "point": "Pung angin bernilai 2 jika itu angin putaran atau angin kursi",
    "stages": [
      {
        "steps": [
          {
            "say": "Pung angin bergantung pada dua angin. \"Selatan\" di kiri atas adalah angin putaran; \"Barat\" di papan namamu adalah angin kursimu."
          },
          {
            "say": "Pung angin putaran bernilai 2, angin kursimu 2, dan keduanya jika sama. Pung angin lain hanya 1 (pung ujung/kehormatan). Pung naga selalu 2."
          },
          {
            "say": "Angin putaran bergerak Timur → Selatan → Barat → Utara setiap empat ronde. Bandar adalah Timur, kanannya Selatan, seberangnya Barat, kirinya Utara; karena bandar berganti tiap ronde, angin kursimu juga."
          },
          {
            "say": "Putaran Selatan, kamu Barat. Berapa nilai pung ［SSS］?",
            "opts": ["Prevalent Wind, 2", "Seat Wind, 2", "Pung ujung/kehormatan, 1"],
            "good": "Betul! Selatan adalah angin putaran ini: Prevalent Wind.",
            "bad": "Belum tepat: Selatan adalah angin putaran, jadi Prevalent Wind, 2.",
            "why": { "1": "Angin kursimu Barat. Selatan adalah angin putaran: Prevalent Wind.", "2": "Selatan adalah angin putaran, jadi Prevalent Wind (2), bukan yang 1 poin." }
          },
          {
            "say": "Ronde yang sama: berapa nilai pung ［EEE］?",
            "opts": ["Prevalent Wind, 2", "Pung ujung/kehormatan, 1", "Seat Wind, 2"],
            "good": "Ya. Timur bukan angin putaran maupun angin kursimu: hanya 1.",
            "bad": "Belum tepat: di sini Timur hanya pung 1 poin.",
            "why": { "0": "Angin putaran adalah Selatan. Di putaran Timur memang begitu, tapi tidak sekarang.", "2": "Angin kursimu Barat. Timur adalah angin kursi bandar." }
          },
          {
            "say": "Kamu sudah chow ［234m］ dan menunggu Timur atau Barat. Pemain kiri membuang ［E］. Periksa tombolnya lalu putuskan.",
            "good": "Tepat. Timur hanya pung 1 poin: dengan Mixed Shifted Chows 6, menang dari buangan jadi 7 (ambil sendiri menambah Self-Drawn jadi 8).",
            "bad": "Di sini Timur bukan anginmu, jadi hanya 1: 7 dengan chow bergeser. Tidak cukup."
          },
          {
            "say": "Kamu tidak butuh ［9m］. Buang dan tunggu Barat.",
            "good": "Sekarang tunggu Barat.",
            "bad": "Jangan rusak tangan siapmu, buang ［9m］."
          },
          {
            "say": "Pemain kanan membuang ［W］! Barat adalah angin kursimu, tombolnya 8. Menang!",
            "good": "Menang!",
            "bad": "Seat Wind membuat 8: tekan Menang."
          },
          {
            "say": "Mixed Shifted Chows 6 (［234m 345p 456s］) + Seat Wind 2 = 8. Pada tunggu yang sama, Timur memberi 7 dan Barat 8. Selalu hitung angin menurut putaran dan kursi saat ini."
          }
        ]
      }
    ]
  },
  "g7": {
    "title": "Chow, pung, dan kong",
    "point": "Ambil buangan hanya jika 8 poin masih terlihat",
    "stages": [
      {
        "steps": [
          {
            "say": "Mengambil buangan sama seperti riichi: chow hanya dari pemain di kirimu, pung dan kong dari siapa saja. Pung didahulukan dari chow."
          },
          {
            "say": "Hati-hati: mengambil buangan menghilangkan Concealed Hand (2) dan Fully Concealed Hand (4). Sebelum mengambil, tanya dulu: masih bisa capai 8?"
          },
          {
            "say": "Pemain kiri membuang ［2m］. Kamu bisa pung, tapi di tangan penuh Bambu dan Naga Hijau, apakah pung Karakter membantu mencapai 8?",
            "good": "Keputusan bagus! Pung Karakter mematikan Half Flush dan tidak menyisakan 8. ［22m］ itu nanti akan dibuang.",
            "bad": "Pung Karakter menghilangkan Half Flush, tinggal fan 1 poin. Lewati di sini."
          },
          {
            "say": "Kamu mengambil 4 Bambu, dan Bambunya tersambung bagus. Untuk mencapai 8 poin, apa yang kamu buang?",
            "good": "Bagus. Sekarang tunggu Naga Hijau.",
            "bad": "Bambu dan Hijau membangun Half Flush. Buang ［2m］.",
            "why": { "F": "［FF］ jadi Dragon Pung kalau kamu pung, simpan. Buang Karakter.", "1s": "Bambu adalah inti jenisnya. Selama ［2m］ masih ada, tidak ada Half Flush.", "5s": "［5s］ juga cocok untuk jenisnya. Buang Karakter yang tidak terpakai." }
          },
          {
            "say": "Pemain kiri membuang ［F］. Pung: hanya Bambu dan kehormatan menjadi Half Flush 6 + Dragon Pung 2, 8 sudah terlihat. Pung!",
            "good": "Pung! Pung Naga Hijau.",
            "bad": "Pung di sini: Half Flush 6 + Dragon Pung 2 jadi 8."
          },
          {
            "say": "Setelah mengambil buangan, kamu membuang satu. Buang Karakter terakhir dan kamu siap.",
            "good": "Siap! Dengan 2 atau 5 Bambu: Half Flush 6, Dragon Pung 2, Two Terminal Chows 1: 9.",
            "bad": "Simpan Bambunya. Buang ［2m］ dan kamu siap."
          },
          {
            "say": "Kong adalah empat ubin sama: kong terbuka dari buangan, kong tertutup dari empat milikmu, atau kong tambahan di atas pung. Setelah kong, ambil dari ujung belakang dinding lalu buang."
          },
          {
            "say": "Kamu sudah pung ［555p］, lalu mengambil sendiri ［5p］ keempat dan menambahkannya. Kong apa ini?",
            "opts": ["Kong tertutup", "Kong tambahan", "Kong terbuka dari buangan"],
            "good": "Betul! Menambah ke pung adalah kong tambahan. Nilainya seperti kong terbuka (1), dan pemain lain bisa merampoknya: bab berikutnya.",
            "bad": "Belum tepat: menambah ke pung adalah kong tambahan.",
            "why": { "0": "Kong tertutup adalah empat ubin yang semuanya kamu ambil sendiri. Menambah ke pung adalah kong tambahan.", "2": "Kong terbuka menambahkan buangan ke tiga ubin di tangan. Menambahkan ambilanmu ke pung adalah kong tambahan." }
          },
          {
            "say": "Kamu mengambil Naga Hijau keempat! Tambahkan ke pung ［FFF］-mu: tekan Jadikan kong.",
            "good": "Kong! Menambah 1 seperti kong terbuka, dan kamu tetap siap. Gantinya dari belakang.",
            "bad": "Jadikan kong di sini. Membuang Hijau merusak Dragon Pung; kong menambah 1 dan menjaga kamu tetap siap."
          },
          {
            "say": "Gantinya Utara. Apa yang kamu buang agar tetap siap?",
            "good": "Betul! Tetap menunggu 2 atau 5 Bambu; sekarang Half Flush 6, Dragon Pung 2, Melded Kong 1, Two Terminal Chows 1: 10.",
            "bad": "Bambu membentuk tunggumu. Buang ［N］ yang tidak berguna."
          }
        ]
      }
    ]
  },
  "g13": {
    "title": "Kong dan menang dengan ubin ganti",
    "point": "Kong tertutup 2; menang dengan ubin ganti bernilai 8",
    "stages": [
      {
        "steps": [
          {
            "say": "Kong juga bernilai: Melded Kong 1, Concealed Kong 2. Dua jadi Two Melded Kongs 4 atau Two Concealed Kongs 8; tiga 32, empat 88."
          },
          {
            "say": "Berapa nilai satu kong tertutup?",
            "opts": ["1", "2", "4"],
            "good": "Ya, 2: lebih dari kong terbuka, karena kamu membuatnya sendiri.",
            "bad": "Belum tepat: kong tertutup bernilai 2.",
            "why": { "0": "1 adalah kong terbuka. Kong tertutup bernilai 2.", "2": "4 adalah dua kong terbuka. Satu kong tertutup bernilai 2." }
          },
          {
            "say": "Menang ambil sendiri dengan ubin ganti setelah kong: Out with Replacement Tile, 8! Dan menang dengan ubin yang ditambahkan orang lain ke pung adalah Robbing the Kong, 8 (tidak bisa dari kong tertutup)."
          },
          {
            "say": "Kamu menunggu ［5p］. Pemain lain menambahkan ［5p］ keempat ke pung ［555p］ miliknya. Apa yang terjadi?",
            "opts": ["Kamu bisa menang dengannya: Robbing the Kong, 8", "Tidak bisa menang dengan ubin kong", "Bisa menang, tapi tanpa fan tambahan"],
            "good": "Betul! Kamu bisa menang dengan ubin tambahan itu: Robbing the Kong, 8, dan kongnya tidak pernah terjadi.",
            "bad": "Belum tepat: ubin tambahan bisa dimenangkan untuk Robbing the Kong, 8.",
            "why": { "1": "Ubin tambahan bisa dimenangkan: itulah Robbing the Kong, 8.", "2": "Ada fannya: menang dengan ubin tambahan adalah Robbing the Kong, 8." }
          },
          {
            "say": "Kamu punya empat 5 Bambu, dan hanya menunggu 9. Tekan tombol Kong tertutup.",
            "good": "Kong! Sekarang ubin ganti dari ujung belakang dinding.",
            "bad": "Kong di sini: kong tertutup bernilai 2, dan ubin ganti adalah satu kesempatan lagi untuk menang."
          },
          {
            "say": "Gantinya 9 Bambu, tunggu tunggalmu! Tekan Ambil sendiri!",
            "good": "Out with Replacement Tile!",
            "bad": "Nilainya 16: tekan Ambil sendiri."
          },
          {
            "say": "Out with Replacement Tile 8, Fully Concealed Hand 4, Concealed Kong 2, No Honors 1, Single Wait 1: 16. Kong juga kesempatan menang dengan ubin ganti."
          }
        ]
      }
    ]
  },
  "g14": {
    "title": "Ujung dinding dan Last Tile",
    "point": "Last Tile Draw / Claim 8, Last Tile 4",
    "stages": [
      {
        "steps": [
          {
            "say": "Ubin terakhir dinding punya fan sendiri: menang dengan mengambilnya, Last Tile Draw, 8; menang dari buangan terakhir, Last Tile Claim, 8. Jauh lebih besar dari haitei 1 han di riichi."
          },
          {
            "say": "Pemain yang mengambil ubin terakhir membuang, dan kamu menang dengannya. Fan apa?",
            "opts": ["Last Tile Draw, 8", "Last Tile Claim, 8", "Last Tile, 4"],
            "good": "Betul! Menang dari buangan terakhir adalah Last Tile Claim.",
            "bad": "Belum tepat: menang dari buangan terakhir adalah Last Tile Claim.",
            "why": { "0": "Last Tile Draw adalah saat kamu mengambilnya sendiri. Dari buangan adalah Last Tile Claim.", "2": "Last Tile soal salinan keempat, bukan ujung dinding. Ini Last Tile Claim." }
          },
          {
            "say": "Satu lagi: Last Tile, 4. Dihitung saat tiga salinan lain dari ubin kemenanganmu sudah terlihat di buangan atau set terbuka: kamu menang dengan yang paling terakhir."
          },
          {
            "say": "Kamu menunggu 5 Bulatan dengan ［46p］ dan menang dengan yang terakhir. Kapan Last Tile berlaku?",
            "opts": ["Dua di buangan, satu di tanganmu", "Hanya satu di buangan", "Dua di buangan, satu di pung seseorang"],
            "good": "Betul. Buangan dan pung menunjukkan ketiga lainnya: Last Tile, 4.",
            "bad": "Belum tepat: ketiga lainnya harus terlihat di buangan atau set terbuka.",
            "why": { "0": "Ubin di tanganmu sendiri tidak dihitung terlihat. Kamu butuh tiga di buangan atau set terbuka.", "1": "Satu terlihat tidak cukup: ketiga lainnya harus terlihat." }
          },
          {
            "say": "Dinding sekarang kosong: ［6s］ yang baru kamu ambil adalah ubin terakhir."
          },
          {
            "say": "［6s］ melengkapi tanganmu. Ambil sendiri biasa hanya 7, tapi ini ubin terakhir, jadi Last Tile Draw berlaku. Tekan Ambil sendiri!",
            "good": "Last Tile Draw!",
            "bad": "Tombolnya 15: tekan Ambil sendiri."
          },
          {
            "say": "Last Tile Draw 8, Fully Concealed Hand 4, All Chows 2, Short Straight 1: 15. Tangan 7 poin yang biasanya tidak bisa menang, bisa dengan ubin terakhir. Perhatikan dindingnya."
          }
        ]
      }
    ]
  },
  "g8": {
    "title": "Pembayaran dan peringkat",
    "point": "Dasar 8 ditambah fan; seri tidak ada pembayaran",
    "stages": [
      {
        "steps": [
          {
            "say": "Pemenang menerima dasar 8 dari masing-masing tiga pemain lain. Selain itu, saat menang dari buangan, pembuang membayar poin fan; saat ambil sendiri, ketiganya membayar (bunga ditambahkan ke fan)."
          },
          {
            "say": "Kamu menang dengan tangan 12 poin dari buangan pemain kanan. Berapa yang ia bayar?",
            "opts": ["12", "20", "36"],
            "good": "Betul! 12 + 8 = 20. Dua lainnya masing-masing membayar 8, jadi total kamu terima 36.",
            "bad": "Belum tepat: pembuang membayar fan ditambah dasar 8.",
            "why": { "0": "Bukan hanya fan: tambahkan dasar 8, jadi 20.", "2": "36 adalah jumlah yang dibayar ketiganya. Pemain kanan membayar 12 + 8 = 20." }
          },
          {
            "say": "Kamu menang ambil sendiri dengan tangan 10 poin. Berapa yang dibayar tiap pemain lain?",
            "opts": ["8", "10", "18"],
            "good": "Ya, ketiganya membayar 10 + 8 = 18, total 54!",
            "bad": "Belum tepat: saat ambil sendiri semua membayar fan + 8.",
            "why": { "0": "8 hanya dasarnya. Saat ambil sendiri tambahkan 10, jadi 18.", "1": "10 saja kurang: tambahkan dasar 8, jadi 18." }
          },
          {
            "say": "Pemain seberang menang tangan 16 poin dari buangan pemain kiri. Berapa yang kamu bayar?",
            "opts": ["0", "8", "24"],
            "good": "Betul! Yang tidak membuang pun membayar dasar 8.",
            "bad": "Belum tepat: kamu membayar dasar 8 walaupun tidak membuang.",
            "why": { "0": "Berbeda dengan riichi, semua membayar dasar 8.", "2": "Pemain kiri yang membuang membayar 16 + 8 = 24. Kamu hanya 8." }
          },
          {
            "say": "Jika beberapa pemain menang dengan ubin yang sama, hanya yang pertama setelah pembuang yang menang: pemain berikutnya, lalu seberang, lalu yang sebelumnya."
          },
          {
            "say": "Bagaimana jika kamu menyatakan menang dengan kurang dari 8 poin?",
            "opts": ["Tidak terjadi apa-apa", "Kamu membayar 10 ke tiap pemain lain", "Ronde berakhir seri"],
            "good": "Betul: menang palsu merugikan 30. Kamu tidak bisa menang di ronde itu lagi, tapi permainan berlanjut.",
            "bad": "Belum tepat: itu menang palsu, dan kamu membayar 10 ke tiap pemain lain.",
            "why": { "0": "Ada penalti: 10 ke tiap pemain lain, total 30.", "2": "Ronde berlanjut. Yang menyatakan membayar 10 ke masing-masing dan hanya tidak bisa memenangkannya lagi." }
          },
          {
            "say": "Saat dinding habis, tidak ada pembayaran untuk tangan yang belum siap: poin siapa pun tidak bergerak, dan tidak ada penghitung atau deposit."
          },
          {
            "say": "Poin mulai dari 0 dan bisa negatif. Setelah ronde terakhir, peringkat memberi 4, 2, 1, dan 0 poin meja. Turnamen menangani nilai sama dengan cara berbeda; di game ini poin sama mendapat poin peringkat yang sama."
          },
          {
            "say": "Ronde berakhir seri, dan hanya kamu yang belum siap. Berapa yang kamu bayar?",
            "opts": ["0", "1 ke masing-masing", "8 ke masing-masing"],
            "good": "Tepat. Saat seri tidak ada yang membayar.",
            "bad": "Belum tepat: tidak ada pembayaran untuk tangan yang belum siap, jadi 0.",
            "why": { "1": "Pembayaran riichi untuk tangan belum siap tidak ada di sini: 0.", "2": "8 adalah dasar untuk menang. Saat seri tidak ada yang membayar." }
          }
        ]
      }
    ]
  },
  "g9": {
    "title": "Coba ronde sungguhan",
    "point": "Rencanakan 8 poinmu dan menang",
    "stages": [
      {
        "steps": [
          {
            "say": "Terakhir, mainkan satu ronde penuh. Pelatih di kanan atas menunjukkan fan yang diincar dan seberapa jauh kamu dari siap."
          },
          {
            "say": "Kamu sudah punya ［123m 456p 789s］: 123, 456, 789 di tiga jenis, Mixed Straight, 8 poin! Sekarang buat satu set dan sepasang lagi dengan ［4p 66p］."
          },
          {
            "say": "Buang salah satu kehormatan yang tidak kamu perlukan, ［W N］.",
            "good": "Bagus.",
            "bad": "Simpan ubin urutannya. Buang ［W］ atau ［N］."
          },
          {
            "say": "Kamu mengambil 3 Bulatan: sekarang ［3p 4p］. Buang kehormatan yang lain dan kamu siap.",
            "good": "Kamu menunggu 2, 4, atau 5 Bulatan. 2 atau 5 menjaga urutannya: 12. 4 merusak ［456p］: hanya 3. Periksa tombol sebelum menang.",
            "bad": "［3p 4p］ membentuk tunggumu. Buang kehormatan yang tersisa."
          },
          {
            "say": "Pemain kanan membuang ［4p］. Periksa tombolnya lalu putuskan.",
            "good": "Keputusan bagus! 4 merusak ［456p］: hanya 3 poin. Kamu terhindar dari menang palsu.",
            "bad": "4 merusak urutannya: 3 poin. Lewati dan tunggu 2 atau 5 Bulatan."
          },
          {
            "say": "2 Bulatan! Tombolnya 12. Menang!",
            "good": "Menang!",
            "bad": "Mixed Straight, 8 atau lebih: menang!"
          },
          {
            "say": "Mixed Straight 8, Concealed Hand 2, All Chows 2: 12. Kamu sudah menamatkan kursus aturan! Latih cara mengincar fan di pelajaran."
          }
        ]
      }
    ]
  },
  "_cats": {
    "plan": {
      "name": "Mengincar fan",
      "desc": "Pilih fan 8 poin yang cocok dengan tanganmu"
    },
    "eff": {
      "name": "Membangun tangan",
      "desc": "Lebih cepat siap"
    },
    "count": {
      "name": "Menghitung poin",
      "desc": "Hitung poin sebuah kemenangan"
    },
    "wait": {
      "name": "Tunggu dan 8 poin",
      "desc": "Pertahankan tunggu yang bernilai 8"
    },
    "call": {
      "name": "Kapan mengambil buangan",
      "desc": "Ambil buangan atau tetap tertutup"
    },
    "pay": {
      "name": "Pembayaran",
      "desc": "Siapa membayar apa"
    }
  }
});

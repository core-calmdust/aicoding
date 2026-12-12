/* 世界のボドゲ大百科 — プライバシーポリシー（atlas/privacy.html、2026-12-12 制定）
   The policy's text in the portal's 14 languages; privacy.html draws it (the page language: ?lang=, else the portal's
   localStorage 'aicoding-lang', else the browser's). The Japanese text is the original: other languages say so in a note.
   When the site starts using another outside service or keeps new data, change every language here and the date (upd). */
window.ATLAS_PRIVACY = {
  ja: {
    h: 'プライバシーポリシー', site: '世界のボドゲ大百科', back: '大百科へもどる', top: 'トップへ',
    lead: 'CALMDUST（以下「運営者」）は、CALMDUST COLLECTION で公開している「世界のボドゲ大百科」や各ゲームのページ（以下「本サイト」）での利用者の情報を、次のとおり取り扱います。本サイトでは、アクセス解析や広告のためのツールは使っていません。',
    s: [
      { t: '取得する情報と保存先', d: [
        ['端末内の保存データ', 'ゲームの設定、進み具合、戦績、実績、コイン、きせかえ、プレイヤー名、言語などは、お使いのブラウザ（localStorage・IndexedDB など）に保存します。下の機能を使わない限り、これらが運営者や外部のサービスに送られることはありません。ページを速く表示するため、本サイトのファイルもブラウザに保存します（Service Worker のキャッシュ）。'],
        ['Google アカウント連携（使う場合のみ）', 'Google でログインすると、端末をまたいで記録を引き継ぐため、端末内の保存データと同じ内容を、ランダムな英数字の利用者IDにひもづけて Firebase（Google LLC）のデータベースに保存します。ログインは Google の画面で行うため、Google のパスワードを運営者が受け取ることはありません。Google アカウントの名前・メールアドレス・プロフィール画像は本サイトのデータベースには保存せず、お使いの端末の画面の表示にだけ使います（メールアドレスは一部を伏せて表示）。運営者がこれらの情報を集めたり、連絡・宣伝・分析などほかの目的に使ったりすることは一切ありません。'],
        ['オンライン対戦・ランキング（使う場合のみ）', 'オンライン対戦やレート戦を遊んだり、ランキングに記録を送ったりすると、匿名の利用者ID、プレイヤー名、レーティングと勝敗、スコアやタイム、対局の手順、チャットに書いた文を Firebase のデータベースに保存します。プレイヤー名・レーティング・ランキングの記録・チャットは、ほかのプレイヤーに表示されます。'],
        ['結果のシェア（使う場合のみ）', '「結果をシェア」の画面を開くと、共有用のリンクを作るため、結果の画像（ゲーム名・結果・プレイヤー名・アバター入り）と短い説明文を Cloudflare（Cloudflare, Inc.）のサーバーに送り、30日間保存します。リンクを知っている人は、この画像を見ることができます。'],
      ] },
      { t: '利用目的', l: ['ゲームの提供と、設定・記録の保存', '端末をまたいだ記録の引き継ぎ', 'オンライン対戦の運営と、不正・迷惑行為の防止', '不具合の調査と、サービスの改善'] },
      { t: '利用している外部サービス', p: '本サイトは次の外部サービスを使っています。これらの事業者は、通信の際に IP アドレスやブラウザの種類などを受け取り、それぞれのプライバシーポリシーに従って扱います。',
        x: ['本サイトの公開（ホスティング）', '文字（フォント）の表示', 'Google アカウント連携とオンライン対戦のログイン・データベース', 'オンライン対戦での不正な接続の防止（Firebase App Check）', '結果のシェア用の画像の保存と、自動送信の防止'],
        q: '博物館の出典や SNS など、本サイトからリンクしている外部サイトでの情報の扱いは、それぞれのサイトのポリシーに従います。' },
      { t: '第三者への提供', p: '法令に基づく場合を除き、取得した情報を本人の同意なく第三者に提供したり、販売したりすることはありません。' },
      { t: '情報の削除', l: ['端末内の保存データは、ブラウザの設定で本サイトのデータ（サイトデータ・Cookie など）を消すと削除されます。', '結果のシェア用の画像は、30日たつと自動で削除されます。', 'Google アカウント連携やオンライン対戦のデータの削除を希望するときは、下のお問い合わせ先へご連絡ください。'] },
      { t: '子どもの利用', p: '本サイトは年齢を問わず遊べます。プレイヤー名やチャットには、本名や住所など、個人を特定できる情報を書かないでください。' },
      { t: '改定', p: '本ポリシーは必要に応じて改定することがあります。改定後の内容は、本ページに掲載した時点から効力を持ちます。' },
      { t: 'お問い合わせ', p: '運営者の X（旧Twitter）アカウントまでご連絡ください。' },
    ],
    est: '制定日：2026年12月12日', svc: 'サービス', use: '使いみち', pol: 'ポリシー',
  },
  en: {
    h: 'Privacy Policy', site: 'World Board Game Atlas', back: 'Back to the Atlas', top: 'Top page',
    lead: 'CALMDUST (“we”) handles information about users of the World Board Game Atlas and the other game pages published on CALMDUST COLLECTION (the “Site”) as described below. The Site uses no analytics or advertising tools.',
    s: [
      { t: 'Information we collect and where it is stored', d: [
        ['Data saved on your device', 'Game settings, progress, records, achievements, coins, outfits, your player name, language and similar data are saved in your browser (localStorage, IndexedDB, etc.). Unless you use the features below, none of this is sent to us or to any outside service. To make pages load quickly, the Site’s files are also stored in your browser (the Service Worker cache).'],
        ['Google account link (only if you use it)', 'When you sign in with Google, the same data that is saved on your device is stored in a Firebase (Google LLC) database under a random alphanumeric user ID, so your records can carry over between devices. You sign in on Google’s own screen, so we never receive your Google password. Your Google account name, email address and profile picture are not stored in the Site’s database; they are used only for display on your own device’s screen (your email address is shown partly hidden). We never collect this information or use it for anything else, such as contacting you, advertising or analysis.'],
        ['Online play and rankings (only if you use them)', 'When you play online or rated games, or send a record to a ranking, an anonymous user ID, your player name, your rating and results, scores and times, the moves of your games and any chat messages you write are stored in a Firebase database. Your player name, rating, ranking records and chat messages are visible to other players.'],
        ['Sharing results (only if you use it)', 'When you open the “Share result” screen, the result picture (with the game name, result, player name and avatar) and a short description are sent to Cloudflare (Cloudflare, Inc.) servers and kept for 30 days to create a share link. Anyone with the link can see the picture.'],
      ] },
      { t: 'How we use information', l: ['To provide the games and save your settings and records', 'To carry your records over between devices', 'To run online play and prevent cheating and abuse', 'To investigate bugs and improve the Site'] },
      { t: 'Outside services we use', p: 'The Site uses the following outside services. These providers receive your IP address, browser type and similar details when your browser connects to them, and handle them under their own privacy policies.',
        x: ['Publishing the Site (hosting)', 'Displaying text (fonts)', 'Sign-in and database for the Google account link and online play', 'Blocking illegitimate connections in online play (Firebase App Check)', 'Storing share pictures and blocking automated sending'],
        q: 'Outside sites linked from the Site, such as the museum’s sources and social media, handle information under their own policies.' },
      { t: 'Sharing with third parties', p: 'Except where required by law, we never give or sell the information we collect to third parties without your consent.' },
      { t: 'Deleting your information', l: ['Data saved on your device is deleted when you clear the Site’s data (site data, cookies, etc.) in your browser settings.', 'Share pictures are deleted automatically after 30 days.', 'To have your Google-account-link or online-play data deleted, please contact us as shown below.'] },
      { t: 'Children', p: 'The Site can be enjoyed at any age. Please do not put information that could identify you, such as your real name or address, in your player name or chat messages.' },
      { t: 'Changes to this policy', p: 'We may update this policy when needed. The updated policy takes effect when it is posted on this page.' },
      { t: 'Contact', p: 'Please contact us through our X (formerly Twitter) account.' },
    ],
    est: 'Established: December 12, 2026', svc: 'Service', use: 'Used for', pol: 'Policy',
    note: 'This is a translation. If it differs from the Japanese original, the Japanese version prevails.', orig: 'Read the Japanese original',
  },
  zh: {
    h: '隐私政策', site: '世界桌游大全', back: '返回大全', top: '返回首页',
    lead: 'CALMDUST（以下简称“运营者”）按照以下方式处理在 CALMDUST COLLECTION 上发布的“世界桌游大全”及各游戏页面（以下简称“本网站”）的用户信息。本网站未使用任何访问统计或广告工具。',
    s: [
      { t: '收集的信息及保存位置', d: [
        ['保存在设备上的数据', '游戏设置、进度、战绩、成就、金币、装扮、玩家名称、语言等保存在你的浏览器中（localStorage、IndexedDB 等）。除非使用下列功能，这些数据不会发送给运营者或任何外部服务。为了让页面更快显示，本网站的文件也会保存在浏览器中（Service Worker 缓存）。'],
        ['Google 账号关联（仅在使用时）', '使用 Google 登录后，为了在不同设备间同步记录，与设备上相同的数据会以随机字母数字组成的用户 ID 保存到 Firebase（Google LLC）的数据库中。登录在 Google 自己的画面上进行，因此运营者不会获取你的 Google 密码。Google 账号的名称、电子邮件地址和头像不会保存到本网站的数据库，只用于在你自己设备的画面上显示（电子邮件地址部分隐藏后显示）。运营者绝不会收集这些信息，也绝不会将其用于联系、宣传、分析等其他目的。'],
        ['在线对战与排行榜（仅在使用时）', '进行在线对战或排位赛，或向排行榜提交成绩时，匿名用户 ID、玩家名称、等级分与胜负、分数与用时、对局棋谱以及你在聊天中发送的内容会保存到 Firebase 的数据库中。玩家名称、等级分、排行榜成绩和聊天内容会显示给其他玩家。'],
        ['分享结果（仅在使用时）', '打开“分享结果”画面时，为了生成分享链接，结果图片（含游戏名、结果、玩家名称和头像）及简短说明会发送到 Cloudflare（Cloudflare, Inc.）的服务器并保存 30 天。知道链接的人都可以查看该图片。'],
      ] },
      { t: '使用目的', l: ['提供游戏，并保存设置和记录', '在不同设备间同步记录', '运营在线对战，防止作弊和骚扰行为', '调查故障并改进服务'] },
      { t: '使用的外部服务', p: '本网站使用以下外部服务。这些服务商会在通信时获取 IP 地址、浏览器类型等信息，并按照各自的隐私政策处理。',
        x: ['发布本网站（托管）', '显示文字（字体）', 'Google 账号关联与在线对战的登录及数据库', '防止在线对战中的非法连接（Firebase App Check）', '保存分享用图片并防止自动提交'],
        q: '博物馆的出处、社交平台等从本网站链接的外部网站，其信息处理遵循各网站自己的政策。' },
      { t: '向第三方提供', p: '除法律规定的情况外，我们不会在未经本人同意的情况下向第三方提供或出售所获取的信息。' },
      { t: '删除信息', l: ['在浏览器设置中清除本网站的数据（网站数据、Cookie 等）后，保存在设备上的数据即被删除。', '分享用图片会在 30 天后自动删除。', '如需删除 Google 账号关联或在线对战的数据，请通过下方的联系方式与我们联系。'] },
      { t: '儿童的使用', p: '本网站不限年龄均可游玩。请不要在玩家名称或聊天中填写真实姓名、住址等可识别个人身份的信息。' },
      { t: '修订', p: '本政策可能会根据需要进行修订。修订后的内容自在本页面公布之时起生效。' },
      { t: '联系方式', p: '请通过运营者的 X（原 Twitter）账号与我们联系。' },
    ],
    est: '制定日期：2026年12月12日', svc: '服务', use: '用途', pol: '政策',
    note: '本页为译文。如与日文原文有出入，以日文版为准。', orig: '阅读日文原文',
  },
  'zh-TW': {
    h: '隱私權政策', site: '世界桌遊大百科', back: '返回大百科', top: '回到首頁',
    lead: 'CALMDUST（以下稱「營運者」）依照下列方式處理在 CALMDUST COLLECTION 上公開的「世界桌遊大百科」及各遊戲頁面（以下稱「本網站」）的使用者資訊。本網站並未使用任何流量分析或廣告工具。',
    s: [
      { t: '取得的資訊與儲存位置', d: [
        ['儲存在裝置上的資料', '遊戲設定、進度、戰績、成就、金幣、裝扮、玩家名稱、語言等會儲存在你的瀏覽器中（localStorage、IndexedDB 等）。除非使用下列功能，這些資料不會傳送給營運者或任何外部服務。為了讓頁面更快顯示，本網站的檔案也會儲存在瀏覽器中（Service Worker 快取）。'],
        ['Google 帳號連結（僅在使用時）', '使用 Google 登入後，為了在不同裝置間延續紀錄，與裝置上相同的資料會以隨機英數字組成的使用者 ID 儲存到 Firebase（Google LLC）的資料庫。登入是在 Google 自己的畫面上進行，因此營運者不會取得你的 Google 密碼。Google 帳號的名稱、電子郵件地址與大頭貼不會儲存到本網站的資料庫，只用於在你自己裝置的畫面上顯示（電子郵件地址會部分隱藏後顯示）。營運者絕不會蒐集這些資訊，也絕不會用於聯絡、宣傳、分析等其他目的。'],
        ['線上對戰與排行榜（僅在使用時）', '進行線上對戰或積分賽，或將成績送上排行榜時，匿名使用者 ID、玩家名稱、積分與勝負、分數與時間、對局棋譜，以及你在聊天中寫下的內容會儲存到 Firebase 的資料庫。玩家名稱、積分、排行榜成績與聊天內容會顯示給其他玩家。'],
        ['分享結果（僅在使用時）', '開啟「分享結果」畫面時，為了產生分享連結，結果圖片（含遊戲名稱、結果、玩家名稱與頭像）及簡短說明會傳送到 Cloudflare（Cloudflare, Inc.）的伺服器並保存 30 天。知道連結的人都能看到這張圖片。'],
      ] },
      { t: '使用目的', l: ['提供遊戲，並儲存設定與紀錄', '在不同裝置間延續紀錄', '營運線上對戰，防止作弊與騷擾行為', '調查問題並改善服務'] },
      { t: '使用的外部服務', p: '本網站使用下列外部服務。這些業者會在連線時取得 IP 位址、瀏覽器種類等資訊，並依各自的隱私權政策處理。',
        x: ['發布本網站（主機代管）', '顯示文字（字型）', 'Google 帳號連結與線上對戰的登入及資料庫', '防止線上對戰中的不當連線（Firebase App Check）', '保存分享用圖片並防止自動傳送'],
        q: '博物館的出處、社群平台等從本網站連結的外部網站，其資訊處理依各網站自己的政策。' },
      { t: '提供給第三方', p: '除法律規定的情況外，我們不會在未經本人同意下將取得的資訊提供或販售給第三方。' },
      { t: '刪除資訊', l: ['在瀏覽器設定中清除本網站的資料（網站資料、Cookie 等）後，儲存在裝置上的資料即會刪除。', '分享用圖片會在 30 天後自動刪除。', '如需刪除 Google 帳號連結或線上對戰的資料，請透過下方的聯絡方式與我們聯繫。'] },
      { t: '兒童的使用', p: '本網站不分年齡皆可遊玩。請不要在玩家名稱或聊天中寫下真實姓名、地址等可識別個人身分的資訊。' },
      { t: '修訂', p: '本政策可能視需要修訂。修訂後的內容自刊登於本頁面時起生效。' },
      { t: '聯絡方式', p: '請透過營運者的 X（舊稱 Twitter）帳號與我們聯繫。' },
    ],
    est: '制定日期：2026年12月12日', svc: '服務', use: '用途', pol: '政策',
    note: '本頁為譯文。若與日文原文有出入，以日文版為準。', orig: '閱讀日文原文',
  },
  ko: {
    h: '개인정보 처리방침', site: '세계의 보드게임 대전', back: '대전으로 돌아가기', top: '처음으로',
    lead: 'CALMDUST(이하 “운영자”)는 CALMDUST COLLECTION에서 공개하는 「세계의 보드게임 대전」과 각 게임 페이지(이하 “본 사이트”)의 이용자 정보를 다음과 같이 취급합니다. 본 사이트는 접속 분석이나 광고를 위한 도구를 사용하지 않습니다.',
    s: [
      { t: '수집하는 정보와 저장 위치', d: [
        ['기기에 저장되는 데이터', '게임 설정, 진행 상황, 전적, 업적, 코인, 꾸미기, 플레이어 이름, 언어 등은 사용 중인 브라우저(localStorage, IndexedDB 등)에 저장됩니다. 아래 기능을 사용하지 않는 한, 이 데이터가 운영자나 외부 서비스로 전송되는 일은 없습니다. 페이지를 빠르게 표시하기 위해 본 사이트의 파일도 브라우저에 저장됩니다(Service Worker 캐시).'],
        ['Google 계정 연동(사용하는 경우에만)', 'Google로 로그인하면 기기 간에 기록을 이어 가기 위해 기기에 저장된 것과 같은 데이터를 무작위 영숫자로 된 사용자 ID에 연결해 Firebase(Google LLC)의 데이터베이스에 저장합니다. 로그인은 Google 자체 화면에서 이루어지므로 운영자가 Google 비밀번호를 받는 일은 없습니다. Google 계정의 이름, 이메일 주소, 프로필 사진은 본 사이트의 데이터베이스에 저장하지 않으며, 사용 중인 기기의 화면 표시에만 사용합니다(이메일 주소는 일부를 가려서 표시). 운영자가 이 정보를 모으거나 연락·홍보·분석 등 다른 목적으로 사용하는 일은 일절 없습니다.'],
        ['온라인 대전·랭킹(사용하는 경우에만)', '온라인 대전이나 레이팅전을 하거나 랭킹에 기록을 보내면 익명의 사용자 ID, 플레이어 이름, 레이팅과 승패, 점수와 시간, 대국의 수순, 채팅에 쓴 글이 Firebase의 데이터베이스에 저장됩니다. 플레이어 이름, 레이팅, 랭킹 기록, 채팅은 다른 플레이어에게 표시됩니다.'],
        ['결과 공유(사용하는 경우에만)', '「결과 공유」 화면을 열면 공유 링크를 만들기 위해 결과 이미지(게임 이름, 결과, 플레이어 이름, 아바타 포함)와 짧은 설명이 Cloudflare(Cloudflare, Inc.)의 서버로 전송되어 30일간 보관됩니다. 링크를 아는 사람은 누구나 이 이미지를 볼 수 있습니다.'],
      ] },
      { t: '이용 목적', l: ['게임 제공과 설정·기록 저장', '기기 간 기록 이어 가기', '온라인 대전 운영과 부정행위·민폐 행위 방지', '오류 조사와 서비스 개선'] },
      { t: '이용하는 외부 서비스', p: '본 사이트는 다음 외부 서비스를 이용합니다. 이 사업자들은 통신 시 IP 주소, 브라우저 종류 등을 받으며, 각자의 개인정보 처리방침에 따라 취급합니다.',
        x: ['본 사이트 공개(호스팅)', '글자(폰트) 표시', 'Google 계정 연동과 온라인 대전의 로그인·데이터베이스', '온라인 대전의 부정한 접속 방지(Firebase App Check)', '공유용 이미지 보관과 자동 전송 방지'],
        q: '박물관의 출처나 SNS 등 본 사이트에서 링크한 외부 사이트에서의 정보 취급은 각 사이트의 방침을 따릅니다.' },
      { t: '제3자 제공', p: '법령에 따른 경우를 제외하고, 수집한 정보를 본인의 동의 없이 제3자에게 제공하거나 판매하지 않습니다.' },
      { t: '정보 삭제', l: ['기기에 저장된 데이터는 브라우저 설정에서 본 사이트의 데이터(사이트 데이터, 쿠키 등)를 지우면 삭제됩니다.', '공유용 이미지는 30일이 지나면 자동으로 삭제됩니다.', 'Google 계정 연동이나 온라인 대전 데이터의 삭제를 원하시면 아래 문의처로 연락해 주세요.'] },
      { t: '어린이의 이용', p: '본 사이트는 나이와 관계없이 즐길 수 있습니다. 플레이어 이름이나 채팅에는 실명이나 주소 등 개인을 알아볼 수 있는 정보를 쓰지 마세요.' },
      { t: '개정', p: '본 방침은 필요에 따라 개정될 수 있습니다. 개정된 내용은 이 페이지에 게시한 시점부터 효력을 가집니다.' },
      { t: '문의', p: '운영자의 X(구 Twitter) 계정으로 연락해 주세요.' },
    ],
    est: '제정일: 2026년 12월 12일', svc: '서비스', use: '용도', pol: '방침',
    note: '이 페이지는 번역본입니다. 일본어 원문과 다른 경우 일본어판이 우선합니다.', orig: '일본어 원문 보기',
  },
  es: {
    h: 'Política de privacidad', site: 'Atlas Mundial de Juegos de Mesa', back: 'Volver al Atlas', top: 'Portada',
    lead: 'CALMDUST (en adelante, «nosotros») trata la información de los usuarios del Atlas Mundial de Juegos de Mesa y de las demás páginas de juego publicadas en CALMDUST COLLECTION (en adelante, el «Sitio») como se describe a continuación. El Sitio no usa herramientas de analítica ni de publicidad.',
    s: [
      { t: 'Información que obtenemos y dónde se guarda', d: [
        ['Datos guardados en tu dispositivo', 'La configuración de los juegos, el progreso, el historial, los logros, las monedas, los atuendos, tu nombre de jugador, el idioma y datos similares se guardan en tu navegador (localStorage, IndexedDB, etc.). Salvo que uses las funciones de abajo, nada de esto se envía a nosotros ni a ningún servicio externo. Para que las páginas carguen rápido, los archivos del Sitio también se guardan en tu navegador (la caché del Service Worker).'],
        ['Vinculación con la cuenta de Google (solo si la usas)', 'Al iniciar sesión con Google, los mismos datos que hay en tu dispositivo se guardan en una base de datos de Firebase (Google LLC) con un ID de usuario alfanumérico aleatorio, para que tu historial pase de un dispositivo a otro. El inicio de sesión se hace en la propia pantalla de Google, así que nunca recibimos tu contraseña de Google. El nombre, la dirección de correo y la foto de perfil de tu cuenta de Google no se guardan en la base de datos del Sitio; solo se usan para mostrarlos en la pantalla de tu propio dispositivo (el correo aparece parcialmente oculto). Nunca recopilamos esta información ni la usamos para nada más, como contactarte, hacer publicidad o análisis.'],
        ['Juego en línea y clasificaciones (solo si los usas)', 'Al jugar partidas en línea o clasificatorias, o al enviar un récord a una clasificación, se guardan en una base de datos de Firebase un ID de usuario anónimo, tu nombre de jugador, tu puntuación y resultados, tus marcas y tiempos, las jugadas de tus partidas y los mensajes que escribas en el chat. Tu nombre de jugador, tu puntuación, tus récords y los mensajes del chat son visibles para otros jugadores.'],
        ['Compartir resultados (solo si lo usas)', 'Al abrir la pantalla «Compartir», la imagen del resultado (con el nombre del juego, el resultado, tu nombre de jugador y tu avatar) y una breve descripción se envían a los servidores de Cloudflare (Cloudflare, Inc.) y se guardan 30 días para crear un enlace para compartir. Cualquiera que tenga el enlace puede ver la imagen.'],
      ] },
      { t: 'Para qué usamos la información', l: ['Ofrecer los juegos y guardar tu configuración e historial', 'Pasar tu historial de un dispositivo a otro', 'Gestionar el juego en línea y evitar trampas y abusos', 'Investigar errores y mejorar el Sitio'] },
      { t: 'Servicios externos que usamos', p: 'El Sitio usa los siguientes servicios externos. Estos proveedores reciben tu dirección IP, el tipo de navegador y datos similares cuando tu navegador se conecta a ellos, y los tratan según sus propias políticas de privacidad.',
        x: ['Publicar el Sitio (alojamiento)', 'Mostrar el texto (fuentes)', 'Inicio de sesión y base de datos de la vinculación con Google y del juego en línea', 'Bloquear conexiones ilegítimas en el juego en línea (Firebase App Check)', 'Guardar las imágenes para compartir y bloquear envíos automáticos'],
        q: 'Los sitios externos enlazados desde el Sitio, como las fuentes del museo o las redes sociales, tratan la información según sus propias políticas.' },
      { t: 'Cesión a terceros', p: 'Salvo cuando lo exija la ley, nunca cedemos ni vendemos a terceros la información obtenida sin tu consentimiento.' },
      { t: 'Eliminar tu información', l: ['Los datos guardados en tu dispositivo se eliminan al borrar los datos del Sitio (datos de sitios, cookies, etc.) en la configuración del navegador.', 'Las imágenes para compartir se eliminan automáticamente a los 30 días.', 'Si quieres que eliminemos tus datos de la vinculación con Google o del juego en línea, contáctanos como se indica abajo.'] },
      { t: 'Menores', p: 'El Sitio se puede disfrutar a cualquier edad. No pongas en tu nombre de jugador ni en el chat información que pueda identificarte, como tu nombre real o tu dirección.' },
      { t: 'Cambios en esta política', p: 'Podemos actualizar esta política cuando sea necesario. La versión actualizada entra en vigor en cuanto se publica en esta página.' },
      { t: 'Contacto', p: 'Escríbenos a través de nuestra cuenta de X (antes Twitter).' },
    ],
    est: 'Fecha de establecimiento: 12 de diciembre de 2026', svc: 'Servicio', use: 'Uso', pol: 'Política',
    note: 'Esta página es una traducción. Si difiere del original en japonés, prevalece la versión japonesa.', orig: 'Leer el original en japonés',
  },
  fr: {
    h: 'Politique de confidentialité', site: 'Atlas mondial des jeux de société', back: 'Retour à l’Atlas', top: 'Accueil du site',
    lead: 'CALMDUST (ci-après « nous ») traite les informations des utilisateurs de l’Atlas mondial des jeux de société et des autres pages de jeu publiées sur CALMDUST COLLECTION (ci-après le « Site ») comme décrit ci-dessous. Le Site n’utilise aucun outil de mesure d’audience ni de publicité.',
    s: [
      { t: 'Informations collectées et lieu de stockage', d: [
        ['Données enregistrées sur votre appareil', 'Les réglages des jeux, la progression, l’historique, les succès, les pièces, les tenues, votre nom de joueur, la langue et autres données similaires sont enregistrés dans votre navigateur (localStorage, IndexedDB, etc.). Sauf si vous utilisez les fonctions ci-dessous, rien de tout cela ne nous est envoyé ni n’est envoyé à un service extérieur. Pour un affichage rapide, les fichiers du Site sont aussi enregistrés dans votre navigateur (cache du Service Worker).'],
        ['Liaison avec un compte Google (seulement si vous l’utilisez)', 'Lorsque vous vous connectez avec Google, les mêmes données que celles de votre appareil sont enregistrées dans une base de données Firebase (Google LLC) sous un identifiant utilisateur alphanumérique aléatoire, afin de retrouver votre progression d’un appareil à l’autre. La connexion se fait sur l’écran de Google lui-même : nous ne recevons donc jamais votre mot de passe Google. Le nom, l’adresse e-mail et la photo de profil de votre compte Google ne sont pas enregistrés dans la base de données du Site ; ils servent uniquement à l’affichage sur l’écran de votre propre appareil (l’adresse e-mail s’affiche en partie masquée). Nous ne collectons jamais ces informations et ne les utilisons jamais à d’autres fins, comme vous contacter, faire de la publicité ou des analyses.'],
        ['Jeu en ligne et classements (seulement si vous les utilisez)', 'Lorsque vous jouez en ligne ou en parties classées, ou que vous envoyez un score à un classement, un identifiant utilisateur anonyme, votre nom de joueur, votre classement et vos résultats, vos scores et temps, les coups de vos parties et les messages que vous écrivez dans le chat sont enregistrés dans une base de données Firebase. Votre nom de joueur, votre classement, vos scores et vos messages sont visibles par les autres joueurs.'],
        ['Partage des résultats (seulement si vous l’utilisez)', 'Lorsque vous ouvrez l’écran « Partager », l’image du résultat (avec le nom du jeu, le résultat, votre nom de joueur et votre avatar) et une courte description sont envoyées aux serveurs de Cloudflare (Cloudflare, Inc.) et conservées 30 jours pour créer un lien de partage. Toute personne disposant du lien peut voir l’image.'],
      ] },
      { t: 'Utilisation des informations', l: ['Fournir les jeux et enregistrer vos réglages et votre historique', 'Retrouver votre progression d’un appareil à l’autre', 'Faire fonctionner le jeu en ligne et prévenir la triche et les abus', 'Étudier les bugs et améliorer le Site'] },
      { t: 'Services extérieurs utilisés', p: 'Le Site utilise les services extérieurs suivants. Ces prestataires reçoivent votre adresse IP, le type de navigateur et des informations similaires lorsque votre navigateur s’y connecte, et les traitent selon leur propre politique de confidentialité.',
        x: ['Publication du Site (hébergement)', 'Affichage du texte (polices)', 'Connexion et base de données pour la liaison Google et le jeu en ligne', 'Blocage des connexions illégitimes au jeu en ligne (Firebase App Check)', 'Stockage des images de partage et blocage des envois automatisés'],
        q: 'Les sites extérieurs vers lesquels le Site renvoie, comme les sources du musée ou les réseaux sociaux, traitent les informations selon leur propre politique.' },
      { t: 'Communication à des tiers', p: 'Sauf obligation légale, nous ne communiquons ni ne vendons jamais les informations collectées à des tiers sans votre consentement.' },
      { t: 'Suppression de vos informations', l: ['Les données enregistrées sur votre appareil sont supprimées lorsque vous effacez les données du Site (données de site, cookies, etc.) dans les réglages de votre navigateur.', 'Les images de partage sont supprimées automatiquement au bout de 30 jours.', 'Pour faire supprimer vos données de liaison Google ou de jeu en ligne, contactez-nous comme indiqué ci-dessous.'] },
      { t: 'Enfants', p: 'Le Site se joue à tout âge. N’indiquez pas dans votre nom de joueur ou dans le chat d’informations permettant de vous identifier, comme votre vrai nom ou votre adresse.' },
      { t: 'Modifications', p: 'Nous pouvons modifier cette politique si nécessaire. La version modifiée prend effet dès sa publication sur cette page.' },
      { t: 'Contact', p: 'Contactez-nous via notre compte X (anciennement Twitter).' },
    ],
    est: 'Date d’établissement : 12 décembre 2026', svc: 'Service', use: 'Usage', pol: 'Politique',
    note: 'Cette page est une traduction. En cas de divergence avec l’original japonais, la version japonaise prévaut.', orig: 'Lire l’original japonais',
  },
  pt: {
    h: 'Política de Privacidade', site: 'Atlas Mundial de Jogos de Tabuleiro', back: 'Voltar ao Atlas', top: 'Página inicial',
    lead: 'A CALMDUST (doravante “nós”) trata as informações dos usuários do Atlas Mundial de Jogos de Tabuleiro e das demais páginas de jogo publicadas na CALMDUST COLLECTION (doravante o “Site”) conforme descrito abaixo. O Site não usa ferramentas de análise de acesso nem de publicidade.',
    s: [
      { t: 'Informações coletadas e onde são guardadas', d: [
        ['Dados salvos no seu dispositivo', 'As configurações dos jogos, o progresso, o histórico, as conquistas, as moedas, os visuais, seu nome de jogador, o idioma e dados semelhantes são salvos no seu navegador (localStorage, IndexedDB etc.). A menos que você use os recursos abaixo, nada disso é enviado a nós nem a qualquer serviço externo. Para que as páginas carreguem rápido, os arquivos do Site também são salvos no navegador (cache do Service Worker).'],
        ['Vínculo com a conta Google (só se você usar)', 'Ao entrar com o Google, os mesmos dados do seu dispositivo são guardados em um banco de dados do Firebase (Google LLC) com um ID de usuário alfanumérico aleatório, para levar seu histórico de um dispositivo a outro. O login é feito na própria tela do Google, então nunca recebemos sua senha do Google. O nome, o e-mail e a foto de perfil da sua conta Google não são guardados no banco de dados do Site; são usados apenas para exibição na tela do seu próprio dispositivo (o e-mail aparece parcialmente oculto). Nunca coletamos essas informações nem as usamos para qualquer outro fim, como contatar você, publicidade ou análise.'],
        ['Jogo online e rankings (só se você usar)', 'Ao jogar partidas online ou ranqueadas, ou enviar um recorde a um ranking, um ID de usuário anônimo, seu nome de jogador, sua pontuação e resultados, pontos e tempos, os lances das partidas e as mensagens que você escrever no chat são guardados em um banco de dados do Firebase. Seu nome de jogador, sua pontuação, seus recordes e as mensagens do chat ficam visíveis para outros jogadores.'],
        ['Compartilhar resultados (só se você usar)', 'Ao abrir a tela “Compartilhar”, a imagem do resultado (com o nome do jogo, o resultado, seu nome de jogador e seu avatar) e uma breve descrição são enviadas aos servidores da Cloudflare (Cloudflare, Inc.) e guardadas por 30 dias para criar um link de compartilhamento. Qualquer pessoa com o link pode ver a imagem.'],
      ] },
      { t: 'Para que usamos as informações', l: ['Oferecer os jogos e salvar suas configurações e histórico', 'Levar seu histórico de um dispositivo a outro', 'Operar o jogo online e evitar trapaças e abusos', 'Investigar falhas e melhorar o Site'] },
      { t: 'Serviços externos que usamos', p: 'O Site usa os seguintes serviços externos. Esses provedores recebem seu endereço IP, o tipo de navegador e dados semelhantes quando seu navegador se conecta a eles, e os tratam conforme suas próprias políticas de privacidade.',
        x: ['Publicação do Site (hospedagem)', 'Exibição do texto (fontes)', 'Login e banco de dados do vínculo com o Google e do jogo online', 'Bloqueio de conexões ilegítimas no jogo online (Firebase App Check)', 'Armazenamento das imagens compartilhadas e bloqueio de envios automáticos'],
        q: 'Sites externos com links a partir do Site, como as fontes do museu e as redes sociais, tratam as informações conforme suas próprias políticas.' },
      { t: 'Compartilhamento com terceiros', p: 'Exceto quando exigido por lei, nunca fornecemos nem vendemos as informações coletadas a terceiros sem o seu consentimento.' },
      { t: 'Exclusão das suas informações', l: ['Os dados salvos no seu dispositivo são excluídos ao apagar os dados do Site (dados de sites, cookies etc.) nas configurações do navegador.', 'As imagens compartilhadas são excluídas automaticamente após 30 dias.', 'Para excluir seus dados do vínculo com o Google ou do jogo online, entre em contato conforme indicado abaixo.'] },
      { t: 'Crianças', p: 'O Site pode ser aproveitado em qualquer idade. Não coloque no nome de jogador nem no chat informações que possam identificar você, como seu nome real ou endereço.' },
      { t: 'Alterações', p: 'Podemos atualizar esta política quando necessário. A versão atualizada passa a valer assim que for publicada nesta página.' },
      { t: 'Contato', p: 'Fale conosco pela nossa conta no X (antigo Twitter).' },
    ],
    est: 'Data de estabelecimento: 12 de dezembro de 2026', svc: 'Serviço', use: 'Uso', pol: 'Política',
    note: 'Esta página é uma tradução. Em caso de divergência com o original em japonês, prevalece a versão japonesa.', orig: 'Ler o original em japonês',
  },
  de: {
    h: 'Datenschutzerklärung', site: 'Welt-Brettspielatlas', back: 'Zurück zum Atlas', top: 'Startseite',
    lead: 'CALMDUST („wir“) behandelt Informationen über die Nutzer des Welt-Brettspielatlas und der übrigen auf CALMDUST COLLECTION veröffentlichten Spielseiten (die „Website“) wie unten beschrieben. Die Website verwendet keine Analyse- oder Werbewerkzeuge.',
    s: [
      { t: 'Welche Daten wir erhalten und wo sie gespeichert werden', d: [
        ['Auf deinem Gerät gespeicherte Daten', 'Spieleinstellungen, Fortschritt, Spielverlauf, Erfolge, Münzen, Outfits, dein Spielername, die Sprache und Ähnliches werden in deinem Browser gespeichert (localStorage, IndexedDB usw.). Solange du die unten genannten Funktionen nicht nutzt, wird nichts davon an uns oder an einen externen Dienst gesendet. Damit Seiten schnell laden, werden auch die Dateien der Website in deinem Browser gespeichert (Service-Worker-Cache).'],
        ['Verknüpfung mit einem Google-Konto (nur bei Nutzung)', 'Wenn du dich mit Google anmeldest, werden dieselben Daten wie auf deinem Gerät unter einer zufälligen alphanumerischen Nutzer-ID in einer Datenbank von Firebase (Google LLC) gespeichert, damit dein Fortschritt auf andere Geräte übertragen werden kann. Die Anmeldung erfolgt auf Googles eigenem Bildschirm, daher erhalten wir dein Google-Passwort nie. Name, E-Mail-Adresse und Profilbild deines Google-Kontos werden nicht in der Datenbank der Website gespeichert; sie dienen nur zur Anzeige auf dem Bildschirm deines eigenen Geräts (die E-Mail-Adresse nur teilweise). Wir sammeln diese Daten niemals und verwenden sie für keinen anderen Zweck, etwa um dich zu kontaktieren, für Werbung oder Analysen.'],
        ['Online-Spiel und Ranglisten (nur bei Nutzung)', 'Wenn du online oder gewertete Partien spielst oder ein Ergebnis an eine Rangliste sendest, werden eine anonyme Nutzer-ID, dein Spielername, deine Wertung und Ergebnisse, Punkte und Zeiten, die Züge deiner Partien und deine Chatnachrichten in einer Firebase-Datenbank gespeichert. Spielername, Wertung, Ranglisteneinträge und Chatnachrichten sind für andere Spieler sichtbar.'],
        ['Ergebnisse teilen (nur bei Nutzung)', 'Wenn du den Bildschirm „Teilen“ öffnest, werden das Ergebnisbild (mit Spielname, Ergebnis, Spielername und Avatar) und eine kurze Beschreibung an Server von Cloudflare (Cloudflare, Inc.) gesendet und 30 Tage lang gespeichert, um einen Link zum Teilen zu erstellen. Jeder, der den Link kennt, kann das Bild sehen.'],
      ] },
      { t: 'Wofür wir die Daten verwenden', l: ['Um die Spiele bereitzustellen und deine Einstellungen und deinen Spielverlauf zu speichern', 'Um deinen Fortschritt zwischen Geräten zu übertragen', 'Um das Online-Spiel zu betreiben und Betrug und Missbrauch zu verhindern', 'Um Fehler zu untersuchen und die Website zu verbessern'] },
      { t: 'Externe Dienste, die wir nutzen', p: 'Die Website nutzt die folgenden externen Dienste. Diese Anbieter erhalten bei der Verbindung deine IP-Adresse, den Browsertyp und ähnliche Angaben und behandeln sie nach ihren eigenen Datenschutzrichtlinien.',
        x: ['Veröffentlichung der Website (Hosting)', 'Anzeige der Schrift (Schriftarten)', 'Anmeldung und Datenbank für die Google-Verknüpfung und das Online-Spiel', 'Abwehr unzulässiger Verbindungen beim Online-Spiel (Firebase App Check)', 'Speicherung der Bilder zum Teilen und Abwehr automatisierter Übermittlungen'],
        q: 'Externe Websites, auf die die Website verlinkt, etwa die Quellen des Museums oder soziale Netzwerke, behandeln Informationen nach ihren eigenen Richtlinien.' },
      { t: 'Weitergabe an Dritte', p: 'Außer wenn es gesetzlich vorgeschrieben ist, geben wir die erhaltenen Daten niemals ohne deine Einwilligung an Dritte weiter und verkaufen sie nicht.' },
      { t: 'Löschung deiner Daten', l: ['Auf deinem Gerät gespeicherte Daten werden gelöscht, wenn du die Daten der Website (Websitedaten, Cookies usw.) in den Browsereinstellungen löschst.', 'Bilder zum Teilen werden nach 30 Tagen automatisch gelöscht.', 'Wenn du die Daten der Google-Verknüpfung oder des Online-Spiels löschen lassen möchtest, kontaktiere uns wie unten angegeben.'] },
      { t: 'Kinder', p: 'Die Website kann in jedem Alter genutzt werden. Bitte gib in deinem Spielernamen oder im Chat keine Informationen an, die dich identifizieren könnten, etwa deinen echten Namen oder deine Adresse.' },
      { t: 'Änderungen', p: 'Wir können diese Datenschutzerklärung bei Bedarf ändern. Die geänderte Fassung gilt ab ihrer Veröffentlichung auf dieser Seite.' },
      { t: 'Kontakt', p: 'Bitte kontaktiere uns über unser Konto bei X (ehemals Twitter).' },
    ],
    est: 'Erstellt am 12. Dezember 2026', svc: 'Dienst', use: 'Zweck', pol: 'Richtlinie',
    note: 'Diese Seite ist eine Übersetzung. Bei Abweichungen vom japanischen Original gilt die japanische Fassung.', orig: 'Japanisches Original lesen',
  },
  ru: {
    h: 'Политика конфиденциальности', site: 'Атлас настольных игр', back: 'Вернуться в Атлас', top: 'На главную',
    lead: 'CALMDUST (далее — «мы») обращается с информацией пользователей «Атласа настольных игр» и других страниц игр, опубликованных на CALMDUST COLLECTION (далее — «Сайт»), так, как описано ниже. Сайт не использует инструменты веб-аналитики и рекламы.',
    s: [
      { t: 'Какую информацию мы получаем и где она хранится', d: [
        ['Данные на вашем устройстве', 'Настройки игр, прогресс, история партий, достижения, монеты, наряды, имя игрока, язык и подобные данные хранятся в вашем браузере (localStorage, IndexedDB и т. п.). Пока вы не пользуетесь функциями ниже, ничего из этого не передаётся ни нам, ни внешним сервисам. Чтобы страницы открывались быстрее, файлы Сайта тоже сохраняются в браузере (кэш Service Worker).'],
        ['Привязка аккаунта Google (только если вы её используете)', 'При входе через Google те же данные, что хранятся на устройстве, сохраняются в базе данных Firebase (Google LLC) под случайным буквенно-цифровым идентификатором пользователя, чтобы переносить прогресс между устройствами. Вход выполняется на собственном экране Google, поэтому мы никогда не получаем ваш пароль от Google. Имя, адрес электронной почты и фото профиля вашего аккаунта Google не сохраняются в базе данных Сайта: они используются только для показа на экране вашего устройства (адрес почты — частично скрытым). Мы никогда не собираем эти сведения и не используем их ни для каких других целей — например, для связи с вами, рекламы или анализа.'],
        ['Игра по сети и рейтинги (только если вы ими пользуетесь)', 'Когда вы играете по сети или в рейтинговые партии либо отправляете результат в таблицу рекордов, в базе данных Firebase сохраняются анонимный идентификатор пользователя, имя игрока, рейтинг и результаты, очки и время, ходы партий и ваши сообщения в чате. Имя игрока, рейтинг, рекорды и сообщения в чате видны другим игрокам.'],
        ['Публикация результатов (только если вы её используете)', 'Когда вы открываете экран «Поделиться», картинка с результатом (с названием игры, результатом, именем игрока и аватаром) и короткое описание отправляются на серверы Cloudflare (Cloudflare, Inc.) и хранятся 30 дней, чтобы создать ссылку для публикации. Любой, у кого есть ссылка, может увидеть эту картинку.'],
      ] },
      { t: 'Для чего мы используем информацию', l: ['Чтобы предоставлять игры и сохранять ваши настройки и историю', 'Чтобы переносить прогресс между устройствами', 'Чтобы обеспечивать игру по сети и предотвращать мошенничество и злоупотребления', 'Чтобы искать ошибки и улучшать Сайт'] },
      { t: 'Внешние сервисы, которые мы используем', p: 'Сайт использует следующие внешние сервисы. При подключении вашего браузера эти поставщики получают IP-адрес, тип браузера и подобные сведения и обращаются с ними согласно собственным политикам конфиденциальности.',
        x: ['Публикация Сайта (хостинг)', 'Отображение текста (шрифты)', 'Вход и база данных для привязки Google и игры по сети', 'Защита игры по сети от недопустимых подключений (Firebase App Check)', 'Хранение картинок для публикации и защита от автоматической отправки'],
        q: 'Внешние сайты, на которые ссылается Сайт, — например, источники музея и соцсети, — обращаются с информацией согласно собственным политикам.' },
      { t: 'Передача третьим лицам', p: 'За исключением случаев, предусмотренных законом, мы никогда не передаём и не продаём полученную информацию третьим лицам без вашего согласия.' },
      { t: 'Удаление информации', l: ['Данные на устройстве удаляются, если очистить данные Сайта (данные сайтов, файлы cookie и т. п.) в настройках браузера.', 'Картинки для публикации удаляются автоматически через 30 дней.', 'Чтобы удалить данные привязки Google или игры по сети, свяжитесь с нами, как указано ниже.'] },
      { t: 'Дети', p: 'На Сайте можно играть в любом возрасте. Пожалуйста, не указывайте в имени игрока и в чате сведения, по которым вас можно узнать, например настоящее имя или адрес.' },
      { t: 'Изменения', p: 'Мы можем при необходимости изменять эту политику. Новая редакция вступает в силу с момента публикации на этой странице.' },
      { t: 'Контакты', p: 'Свяжитесь с нами через наш аккаунт в X (бывший Twitter).' },
    ],
    est: 'Дата утверждения: 12 декабря 2026 г.', svc: 'Сервис', use: 'Назначение', pol: 'Политика',
    note: 'Эта страница — перевод. При расхождениях с японским оригиналом действует японская версия.', orig: 'Читать японский оригинал',
  },
  tr: {
    h: 'Gizlilik Politikası', site: 'Dünya Masa Oyunları Atlası', back: 'Atlas’a dön', top: 'Ana sayfa',
    lead: 'CALMDUST (bundan sonra “biz”), CALMDUST COLLECTION’da yayımlanan Dünya Masa Oyunları Atlası’nın ve diğer oyun sayfalarının (bundan sonra “Site”) kullanıcılarına ait bilgileri aşağıda açıklandığı şekilde işler. Site, analiz ya da reklam araçları kullanmaz.',
    s: [
      { t: 'Topladığımız bilgiler ve saklandıkları yer', d: [
        ['Cihazınızda saklanan veriler', 'Oyun ayarları, ilerleme, maç geçmişi, başarımlar, jetonlar, kıyafetler, oyuncu adınız, dil ve benzeri veriler tarayıcınızda (localStorage, IndexedDB vb.) saklanır. Aşağıdaki özellikleri kullanmadığınız sürece bunların hiçbiri bize ya da herhangi bir dış hizmete gönderilmez. Sayfaların hızlı açılması için Site’nin dosyaları da tarayıcınızda saklanır (Service Worker önbelleği).'],
        ['Google hesabı bağlantısı (yalnızca kullanırsanız)', 'Google ile giriş yaptığınızda, kayıtlarınızın cihazlar arasında taşınabilmesi için cihazınızdakiyle aynı veriler rastgele harf ve rakamlardan oluşan bir kullanıcı kimliğiyle Firebase (Google LLC) veritabanında saklanır. Giriş Google’ın kendi ekranında yapıldığından Google şifrenizi hiçbir zaman almayız. Google hesabınızın adı, e-posta adresi ve profil resmi Site’nin veritabanında saklanmaz; yalnızca kendi cihazınızın ekranında göstermek için kullanılır (e-posta adresi kısmen gizlenerek gösterilir). Bu bilgileri hiçbir zaman toplamaz, size ulaşmak, reklam ya da analiz gibi başka hiçbir amaçla kullanmayız.'],
        ['Çevrim içi oyun ve sıralamalar (yalnızca kullanırsanız)', 'Çevrim içi ya da puanlı maç oynadığınızda veya bir sıralamaya rekor gönderdiğinizde anonim bir kullanıcı kimliği, oyuncu adınız, puanınız ve sonuçlarınız, skor ve süreleriniz, maçlarınızın hamleleri ve sohbete yazdığınız mesajlar Firebase veritabanında saklanır. Oyuncu adınız, puanınız, sıralama kayıtlarınız ve sohbet mesajlarınız diğer oyunculara görünür.'],
        ['Sonuç paylaşma (yalnızca kullanırsanız)', '“Sonucu paylaş” ekranını açtığınızda, paylaşım bağlantısı oluşturmak için sonuç resmi (oyun adı, sonuç, oyuncu adı ve avatar ile) ve kısa bir açıklama Cloudflare (Cloudflare, Inc.) sunucularına gönderilir ve 30 gün saklanır. Bağlantıya sahip herkes bu resmi görebilir.'],
      ] },
      { t: 'Bilgileri kullanma amaçlarımız', l: ['Oyunları sunmak, ayarlarınızı ve kayıtlarınızı saklamak', 'Kayıtlarınızı cihazlar arasında taşımak', 'Çevrim içi oyunu yürütmek, hile ve kötüye kullanımı önlemek', 'Hataları incelemek ve Site’yi geliştirmek'] },
      { t: 'Kullandığımız dış hizmetler', p: 'Site aşağıdaki dış hizmetleri kullanır. Bu sağlayıcılar, tarayıcınız bağlandığında IP adresinizi, tarayıcı türünüzü ve benzeri bilgileri alır ve kendi gizlilik politikalarına göre işler.',
        x: ['Site’nin yayımlanması (barındırma)', 'Yazıların gösterilmesi (yazı tipleri)', 'Google bağlantısı ve çevrim içi oyun için giriş ve veritabanı', 'Çevrim içi oyunda yetkisiz bağlantıların engellenmesi (Firebase App Check)', 'Paylaşım resimlerinin saklanması ve otomatik gönderimlerin engellenmesi'],
        q: 'Müzenin kaynakları ve sosyal medya gibi Site’den bağlantı verilen dış siteler, bilgileri kendi politikalarına göre işler.' },
      { t: 'Üçüncü taraflarla paylaşım', p: 'Yasanın gerektirdiği durumlar dışında, topladığımız bilgileri izniniz olmadan hiçbir zaman üçüncü taraflara vermez ya da satmayız.' },
      { t: 'Bilgilerinizin silinmesi', l: ['Cihazınızda saklanan veriler, tarayıcı ayarlarından Site’nin verilerini (site verileri, çerezler vb.) temizlediğinizde silinir.', 'Paylaşım resimleri 30 gün sonra otomatik olarak silinir.', 'Google bağlantısı ya da çevrim içi oyun verilerinizin silinmesini isterseniz aşağıdaki iletişim adresinden bize ulaşın.'] },
      { t: 'Çocuklar', p: 'Site her yaşta oynanabilir. Lütfen oyuncu adınıza ya da sohbete gerçek adınız veya adresiniz gibi sizi tanımlayabilecek bilgiler yazmayın.' },
      { t: 'Değişiklikler', p: 'Bu politikayı gerektiğinde güncelleyebiliriz. Güncellenen politika bu sayfada yayımlandığı andan itibaren geçerlidir.' },
      { t: 'İletişim', p: 'Lütfen X (eski adıyla Twitter) hesabımız üzerinden bize ulaşın.' },
    ],
    est: 'Yürürlük tarihi: 12 Aralık 2026', svc: 'Hizmet', use: 'Kullanım', pol: 'Politika',
    note: 'Bu sayfa bir çeviridir. Japonca asıl metinle farklılık olursa Japonca sürüm geçerlidir.', orig: 'Japonca asıl metni oku',
  },
  id: {
    h: 'Kebijakan Privasi', site: 'Atlas Permainan Papan Dunia', back: 'Kembali ke Atlas', top: 'Halaman utama',
    lead: 'CALMDUST (selanjutnya “kami”) menangani informasi pengguna Atlas Permainan Papan Dunia dan halaman-halaman game lain yang diterbitkan di CALMDUST COLLECTION (selanjutnya “Situs”) seperti dijelaskan di bawah ini. Situs tidak memakai alat analitik maupun iklan.',
    s: [
      { t: 'Informasi yang kami peroleh dan tempat penyimpanannya', d: [
        ['Data yang disimpan di perangkat Anda', 'Pengaturan game, kemajuan, riwayat permainan, pencapaian, koin, kostum, nama pemain, bahasa, dan data serupa disimpan di browser Anda (localStorage, IndexedDB, dll.). Selama Anda tidak memakai fitur-fitur di bawah, semua ini tidak dikirim kepada kami maupun ke layanan luar mana pun. Agar halaman tampil cepat, berkas-berkas Situs juga disimpan di browser Anda (cache Service Worker).'],
        ['Tautan akun Google (hanya jika dipakai)', 'Saat Anda masuk dengan Google, data yang sama dengan yang ada di perangkat Anda disimpan di basis data Firebase (Google LLC) dengan ID pengguna acak berupa huruf dan angka, agar catatan Anda bisa dibawa antarperangkat. Proses masuk dilakukan di layar Google sendiri, sehingga kami tidak pernah menerima kata sandi Google Anda. Nama, alamat email, dan foto profil akun Google Anda tidak disimpan di basis data Situs; semuanya hanya dipakai untuk tampilan di layar perangkat Anda sendiri (alamat email ditampilkan sebagian tersamar). Kami sama sekali tidak mengumpulkan informasi ini dan tidak memakainya untuk tujuan lain seperti menghubungi Anda, iklan, atau analisis.'],
        ['Main online dan peringkat (hanya jika dipakai)', 'Saat Anda bermain online atau pertandingan berperingkat, atau mengirim catatan ke papan peringkat, ID pengguna anonim, nama pemain, rating dan hasil, skor dan waktu, langkah-langkah permainan, serta pesan yang Anda tulis di obrolan disimpan di basis data Firebase. Nama pemain, rating, catatan peringkat, dan pesan obrolan dapat dilihat pemain lain.'],
        ['Membagikan hasil (hanya jika dipakai)', 'Saat Anda membuka layar “Bagikan hasil”, gambar hasil (berisi nama game, hasil, nama pemain, dan avatar) serta keterangan singkat dikirim ke server Cloudflare (Cloudflare, Inc.) dan disimpan selama 30 hari untuk membuat tautan berbagi. Siapa pun yang memiliki tautan dapat melihat gambar itu.'],
      ] },
      { t: 'Tujuan penggunaan', l: ['Menyediakan game serta menyimpan pengaturan dan catatan Anda', 'Membawa catatan Anda antarperangkat', 'Menjalankan permainan online serta mencegah kecurangan dan penyalahgunaan', 'Menyelidiki kesalahan dan meningkatkan Situs'] },
      { t: 'Layanan luar yang kami pakai', p: 'Situs memakai layanan luar berikut. Penyedia-penyedia ini menerima alamat IP, jenis browser, dan keterangan serupa saat browser Anda terhubung, lalu menanganinya sesuai kebijakan privasi masing-masing.',
        x: ['Menerbitkan Situs (hosting)', 'Menampilkan teks (font)', 'Masuk dan basis data untuk tautan Google dan permainan online', 'Mencegah koneksi tidak sah pada permainan online (Firebase App Check)', 'Menyimpan gambar berbagi dan mencegah pengiriman otomatis'],
        q: 'Situs luar yang ditautkan dari Situs, seperti sumber-sumber museum dan media sosial, menangani informasi sesuai kebijakannya masing-masing.' },
      { t: 'Pemberian kepada pihak ketiga', p: 'Kecuali diwajibkan oleh hukum, kami tidak pernah memberikan atau menjual informasi yang kami peroleh kepada pihak ketiga tanpa persetujuan Anda.' },
      { t: 'Menghapus informasi Anda', l: ['Data di perangkat Anda terhapus saat Anda menghapus data Situs (data situs, cookie, dll.) di pengaturan browser.', 'Gambar berbagi terhapus otomatis setelah 30 hari.', 'Jika ingin data tautan Google atau permainan online Anda dihapus, hubungi kami melalui kontak di bawah.'] },
      { t: 'Anak-anak', p: 'Situs dapat dinikmati segala usia. Jangan menulis informasi yang dapat mengenali diri Anda, seperti nama asli atau alamat, di nama pemain atau obrolan.' },
      { t: 'Perubahan', p: 'Kami dapat memperbarui kebijakan ini bila perlu. Kebijakan yang diperbarui berlaku sejak dimuat di halaman ini.' },
      { t: 'Kontak', p: 'Silakan hubungi kami melalui akun X (dulu Twitter) kami.' },
    ],
    est: 'Ditetapkan: 12 Desember 2026', svc: 'Layanan', use: 'Kegunaan', pol: 'Kebijakan',
    note: 'Halaman ini adalah terjemahan. Jika berbeda dari naskah asli bahasa Jepang, versi bahasa Jepang yang berlaku.', orig: 'Baca naskah asli bahasa Jepang',
  },
  hi: {
    h: 'गोपनीयता नीति', site: 'विश्व बोर्ड गेम एटलस', back: 'एटलस पर लौटें', top: 'मुख्य पेज',
    lead: 'CALMDUST (आगे “हम”) CALMDUST COLLECTION पर प्रकाशित विश्व बोर्ड गेम एटलस और अन्य गेम पेजों (आगे “साइट”) के उपयोगकर्ताओं की जानकारी को नीचे बताए अनुसार संभालता है। साइट किसी विश्लेषण (एनालिटिक्स) या विज्ञापन टूल का उपयोग नहीं करती।',
    s: [
      { t: 'हम कौन-सी जानकारी लेते हैं और वह कहाँ रखी जाती है', d: [
        ['आपके डिवाइस पर सहेजा गया डेटा', 'गेम की सेटिंग, प्रगति, रिकॉर्ड, उपलब्धियाँ, सिक्के, पोशाकें, आपका खिलाड़ी नाम, भाषा और ऐसा ही डेटा आपके ब्राउज़र (localStorage, IndexedDB आदि) में सहेजा जाता है। जब तक आप नीचे दी गई सुविधाएँ इस्तेमाल नहीं करते, इनमें से कुछ भी हमें या किसी बाहरी सेवा को नहीं भेजा जाता। पेज जल्दी खुलें, इसके लिए साइट की फ़ाइलें भी आपके ब्राउज़र में सहेजी जाती हैं (Service Worker कैश)।'],
        ['Google खाता जोड़ना (केवल इस्तेमाल करने पर)', 'Google से साइन इन करने पर, आपके रिकॉर्ड एक डिवाइस से दूसरे पर ले जाने के लिए आपके डिवाइस जैसा ही डेटा एक यादृच्छिक अक्षर-अंकों वाली यूज़र ID के साथ Firebase (Google LLC) के डेटाबेस में सहेजा जाता है। साइन इन Google की अपनी स्क्रीन पर होता है, इसलिए आपका Google पासवर्ड हमें कभी नहीं मिलता। आपके Google खाते का नाम, ईमेल पता और प्रोफ़ाइल फ़ोटो साइट के डेटाबेस में नहीं सहेजे जाते; इनका उपयोग केवल आपके अपने डिवाइस की स्क्रीन पर दिखाने के लिए होता है (ईमेल पता आंशिक रूप से छिपाकर)। हम यह जानकारी कभी इकट्ठा नहीं करते, और न ही संपर्क, विज्ञापन या विश्लेषण जैसे किसी अन्य उद्देश्य के लिए इसका उपयोग करते हैं।'],
        ['ऑनलाइन खेल और रैंकिंग (केवल इस्तेमाल करने पर)', 'ऑनलाइन या रेटेड गेम खेलने पर, या रैंकिंग में रिकॉर्ड भेजने पर, एक गुमनाम यूज़र ID, आपका खिलाड़ी नाम, रेटिंग और नतीजे, स्कोर और समय, आपकी बाज़ियों की चालें और चैट में लिखे संदेश Firebase के डेटाबेस में सहेजे जाते हैं। खिलाड़ी नाम, रेटिंग, रैंकिंग के रिकॉर्ड और चैट संदेश दूसरे खिलाड़ियों को दिखते हैं।'],
        ['नतीजे साझा करना (केवल इस्तेमाल करने पर)', '“नतीजा साझा करें” स्क्रीन खोलने पर, साझा करने का लिंक बनाने के लिए नतीजे की तस्वीर (गेम का नाम, नतीजा, खिलाड़ी नाम और अवतार सहित) और एक छोटा विवरण Cloudflare (Cloudflare, Inc.) के सर्वर पर भेजा जाता है और 30 दिन रखा जाता है। जिसके पास भी लिंक है, वह यह तस्वीर देख सकता है।'],
      ] },
      { t: 'जानकारी का उपयोग किसलिए', l: ['गेम उपलब्ध कराना और आपकी सेटिंग व रिकॉर्ड सहेजना', 'आपके रिकॉर्ड एक डिवाइस से दूसरे पर ले जाना', 'ऑनलाइन खेल चलाना और धोखाधड़ी व दुरुपयोग रोकना', 'गड़बड़ियों की जाँच करना और साइट को बेहतर बनाना'] },
      { t: 'हम कौन-सी बाहरी सेवाएँ इस्तेमाल करते हैं', p: 'साइट नीचे दी गई बाहरी सेवाओं का उपयोग करती है। आपका ब्राउज़र जुड़ने पर ये प्रदाता आपका IP पता, ब्राउज़र का प्रकार और ऐसी जानकारी पाते हैं और उसे अपनी-अपनी गोपनीयता नीति के अनुसार संभालते हैं।',
        x: ['साइट का प्रकाशन (होस्टिंग)', 'अक्षर दिखाना (फ़ॉन्ट)', 'Google खाता जोड़ने और ऑनलाइन खेल के लिए साइन-इन और डेटाबेस', 'ऑनलाइन खेल में अवैध कनेक्शन रोकना (Firebase App Check)', 'साझा करने की तस्वीरें सहेजना और स्वचालित भेजने को रोकना'],
        q: 'साइट से जुड़ी बाहरी साइटें, जैसे संग्रहालय के स्रोत और सोशल मीडिया, जानकारी को अपनी-अपनी नीति के अनुसार संभालती हैं।' },
      { t: 'तीसरे पक्ष को देना', p: 'कानून द्वारा आवश्यक होने के सिवा, हम ली गई जानकारी आपकी सहमति के बिना कभी किसी तीसरे पक्ष को न देते हैं, न बेचते हैं।' },
      { t: 'आपकी जानकारी हटाना', l: ['ब्राउज़र की सेटिंग में साइट का डेटा (साइट डेटा, कुकी आदि) मिटाने पर आपके डिवाइस का डेटा हट जाता है।', 'साझा करने की तस्वीरें 30 दिन बाद अपने-आप हट जाती हैं।', 'Google खाता जोड़ने या ऑनलाइन खेल का डेटा हटवाना हो तो नीचे दिए संपर्क पर हमसे संपर्क करें।'] },
      { t: 'बच्चे', p: 'साइट का आनंद किसी भी उम्र में लिया जा सकता है। कृपया खिलाड़ी नाम या चैट में ऐसी जानकारी न लिखें जिससे आपकी पहचान हो सके, जैसे असली नाम या पता।' },
      { t: 'बदलाव', p: 'ज़रूरत होने पर हम यह नीति बदल सकते हैं। बदली हुई नीति इस पेज पर प्रकाशित होते ही लागू होती है।' },
      { t: 'संपर्क', p: 'कृपया हमारे X (पहले Twitter) खाते के ज़रिए संपर्क करें।' },
    ],
    est: 'लागू होने की तिथि: 12 दिसंबर 2026', svc: 'सेवा', use: 'उपयोग', pol: 'नीति',
    note: 'यह पेज एक अनुवाद है। जापानी मूल पाठ से अंतर होने पर जापानी संस्करण मान्य होगा।', orig: 'जापानी मूल पाठ पढ़ें',
  },
  ar: {
    h: 'سياسة الخصوصية', site: 'أطلس ألعاب الطاولة', back: 'العودة إلى الأطلس', top: 'الصفحة الرئيسية',
    lead: 'تتعامل CALMDUST (ويُشار إليها فيما يلي بـ«نحن») مع معلومات مستخدمي «أطلس ألعاب الطاولة» وصفحات الألعاب الأخرى المنشورة على CALMDUST COLLECTION (ويُشار إليها فيما يلي بـ«الموقع») على النحو المبيّن أدناه. لا يستخدم الموقع أي أدوات لتحليل الزيارات أو للإعلانات.',
    s: [
      { t: 'المعلومات التي نحصل عليها ومكان حفظها', d: [
        ['البيانات المحفوظة على جهازك', 'تُحفظ إعدادات الألعاب والتقدّم وسجل المباريات والإنجازات والعملات والأزياء واسم اللاعب واللغة وما شابهها في متصفحك (localStorage وIndexedDB وغيرهما). ما لم تستخدم الميزات المذكورة أدناه، لا يُرسل شيء من ذلك إلينا ولا إلى أي خدمة خارجية. ولكي تُعرض الصفحات بسرعة، تُحفظ ملفات الموقع أيضًا في متصفحك (ذاكرة Service Worker المؤقتة).'],
        ['ربط حساب Google (عند استخدامه فقط)', 'عند تسجيل الدخول باستخدام Google، تُحفظ البيانات نفسها الموجودة على جهازك في قاعدة بيانات Firebase (Google LLC) تحت معرّف مستخدم عشوائي من الحروف والأرقام، لكي تنتقل سجلاتك بين الأجهزة. يتم تسجيل الدخول على شاشة Google نفسها، لذا لا نتلقّى كلمة مرور Google الخاصة بك أبدًا. لا يُحفظ اسم حسابك في Google ولا عنوان بريدك الإلكتروني ولا صورة ملفك الشخصي في قاعدة بيانات الموقع، بل تُستخدم فقط للعرض على شاشة جهازك أنت (يُعرض البريد الإلكتروني مخفيًّا جزئيًّا). لا نجمع هذه المعلومات أبدًا، ولا نستخدمها لأي غرض آخر مثل التواصل معك أو الإعلان أو التحليل.'],
        ['اللعب عبر الإنترنت والتصنيفات (عند استخدامها فقط)', 'عند اللعب عبر الإنترنت أو في المباريات المصنّفة، أو عند إرسال رقم قياسي إلى لوحة التصنيف، يُحفظ في قاعدة بيانات Firebase معرّف مستخدم مجهول، واسم اللاعب، وتصنيفك ونتائجك، ونقاطك وأوقاتك، ونقلات مبارياتك، والرسائل التي تكتبها في الدردشة. ويظهر اسم اللاعب والتصنيف والأرقام القياسية ورسائل الدردشة للاعبين الآخرين.'],
        ['مشاركة النتائج (عند استخدامها فقط)', 'عند فتح شاشة «شارك النتيجة»، تُرسل صورة النتيجة (وفيها اسم اللعبة والنتيجة واسم اللاعب والصورة الرمزية) ووصف قصير إلى خوادم Cloudflare (Cloudflare, Inc.) وتُحفظ 30 يومًا لإنشاء رابط للمشاركة. ويمكن لأي شخص لديه الرابط أن يرى الصورة.'],
      ] },
      { t: 'أغراض استخدام المعلومات', l: ['تقديم الألعاب وحفظ إعداداتك وسجلاتك', 'نقل سجلاتك بين الأجهزة', 'تشغيل اللعب عبر الإنترنت ومنع الغش والإساءة', 'التحقيق في الأعطال وتحسين الموقع'] },
      { t: 'الخدمات الخارجية التي نستخدمها', p: 'يستخدم الموقع الخدمات الخارجية التالية. يتلقّى هؤلاء المزوّدون عنوان IP ونوع المتصفح ومعلومات مشابهة عند اتصال متصفحك بهم، ويتعاملون معها وفق سياسات الخصوصية الخاصة بكلٍّ منهم.',
        x: ['نشر الموقع (الاستضافة)', 'عرض النصوص (الخطوط)', 'تسجيل الدخول وقاعدة البيانات لربط Google واللعب عبر الإنترنت', 'منع الاتصالات غير المشروعة في اللعب عبر الإنترنت (Firebase App Check)', 'حفظ صور المشاركة ومنع الإرسال الآلي'],
        q: 'تتعامل المواقع الخارجية التي يرتبط بها الموقع، مثل مصادر المتحف ووسائل التواصل الاجتماعي، مع المعلومات وفق سياساتها الخاصة.' },
      { t: 'التقديم إلى أطراف ثالثة', p: 'باستثناء ما يقتضيه القانون، لا نقدّم المعلومات التي نحصل عليها إلى أطراف ثالثة ولا نبيعها أبدًا دون موافقتك.' },
      { t: 'حذف معلوماتك', l: ['تُحذف البيانات المحفوظة على جهازك عند مسح بيانات الموقع (بيانات المواقع وملفات تعريف الارتباط وغيرها) من إعدادات المتصفح.', 'تُحذف صور المشاركة تلقائيًّا بعد 30 يومًا.', 'إذا أردت حذف بيانات ربط حساب Google أو اللعب عبر الإنترنت، فتواصل معنا عبر وسيلة الاتصال أدناه.'] },
      { t: 'الأطفال', p: 'يمكن الاستمتاع بالموقع في أي عمر. يُرجى عدم كتابة معلومات قد تكشف هويتك، مثل اسمك الحقيقي أو عنوانك، في اسم اللاعب أو في الدردشة.' },
      { t: 'التعديلات', p: 'قد نعدّل هذه السياسة عند الحاجة. ويسري المحتوى المعدّل من وقت نشره في هذه الصفحة.' },
      { t: 'التواصل', p: 'يُرجى التواصل معنا عبر حسابنا على X (تويتر سابقًا).' },
    ],
    est: 'تاريخ الإصدار: 12 ديسمبر 2026', svc: 'الخدمة', use: 'الاستخدام', pol: 'السياسة',
    note: 'هذه الصفحة ترجمة. وفي حال وجود اختلاف عن النص الياباني الأصلي، تُعتمد النسخة اليابانية.', orig: 'اقرأ النص الياباني الأصلي',
  },
};
// the outside services (§3): the same in every language — name, provider, its privacy policy
window.ATLAS_PRIVACY_SVC = [
  ['GitHub Pages', 'GitHub, Inc.', 'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement'],
  ['Google Fonts', 'Google LLC', 'https://policies.google.com/privacy'],
  ['Firebase', 'Google LLC', 'https://firebase.google.com/support/privacy'],
  ['reCAPTCHA', 'Google LLC', 'https://policies.google.com/privacy'],
  ['Cloudflare Workers · Turnstile', 'Cloudflare, Inc.', 'https://www.cloudflare.com/privacypolicy/'],
];
window.ATLAS_PRIVACY_X = { url: 'https://x.com/core_tan', handle: '@core_tan' };


// the page: PrivacyPage({ top }) — top: privacy.html at the site's root (CALMDUST COLLECTION's look and name), else the Atlas's
window.PrivacyPage = function (opt) {
  'use strict';
  var TOP = !!(opt && opt.top);
  var P = window.ATLAS_PRIVACY, SVC = window.ATLAS_PRIVACY_SVC, X = window.ATLAS_PRIVACY_X;
  var norm = function (l) { l = String(l || ''); if (/^zh-(tw|hk|mo|hant)/i.test(l)) return 'zh-TW'; if (P[l]) return l; l = l.slice(0, 2); return P[l] ? l : ''; };
  var lang = norm(new URLSearchParams(location.search).get('lang'));
  if (!lang) { try { lang = norm(localStorage.getItem('aicoding-lang')); } catch (e) {} }
  if (!lang) lang = norm(navigator.language) || 'en';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var COL = ['#ff5d5d', '#36b4ff', '#3ccf91', '#8d6bff', '#ffb21e', '#ff7fbe', '#1ea36c', '#6a7088'];
  // §1's four kinds of data: device · Google · online · share
  var IC = [
    ['#3ccf91', '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>'],
    ['#36b4ff', '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/>'],
    ['#ff5d5d', '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'],
    ['#8d6bff', '<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/>']];
  var XLOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z"/></svg>';
  function render() {
    var T = P[lang], J = P.ja, de = document.documentElement;
    de.lang = lang; de.dir = lang === 'ar' ? 'rtl' : 'ltr';
    var site = TOP ? 'CALMDUST COLLECTION' : T.site, bl = TOP ? T.top : T.back;
    document.title = T.h + ' — ' + site;
    var f = lang === 'zh' ? 'SC' : lang === 'zh-TW' ? 'TC' : lang === 'hi' ? 'Devanagari' : lang === 'ar' ? 'Arabic' : '';
    if (f && !document.getElementById('nf' + f)) { var lk = document.createElement('link'); lk.id = 'nf' + f; lk.rel = 'stylesheet'; lk.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+' + f + ':wght@500;700' + (f.length > 2 ? '' : ';900') + '&display=swap'; document.head.appendChild(lk); }
    document.getElementById('site').textContent = site;
    document.getElementById('lang').value = lang;
    var hb = document.getElementById('homeBtn'); hb.setAttribute('aria-label', bl); hb.title = bl;
    var h = '<div class="ttl"><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 4.5 5.8v5.6c0 4.6 3.1 8.5 7.5 9.8 4.4-1.3 7.5-5.2 7.5-9.8V5.8z"/><path d="M8.8 12.2l2.3 2.3 4.3-4.6"/></svg></span><h1>' + esc(T.h) + '<small>' + (lang === 'ja' ? 'Privacy Policy' : esc(site)) + '</small></h1></div>';
    if (lang !== 'ja') h += '<p class="note"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/></svg><span>' + esc(T.note) + ' <a href="?lang=ja" data-l="ja">' + esc(T.orig) + '</a></span></p>';
    h += '<p class="card lead">' + esc(T.lead) + '</p>';
    T.s.forEach(function (s, i) {
      var c = COL[i % COL.length];
      h += '<section class="card sec" style="--c:' + c + '"><h2><span class="n" aria-hidden="true">' + (i + 1) + '</span>' + esc(s.t) + '</h2>';
      if (s.d) h += '<div class="dl">' + s.d.map(function (d, k) { return '<div class="di" style="--ic:' + IC[k][0] + '"><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k][1] + '</svg></span><div><h3>' + esc(d[0]) + '</h3><p>' + esc(d[1]) + '</p></div></div>'; }).join('') + '</div>';
      if (s.p) h += '<p>' + esc(s.p) + '</p>';
      if (s.x) h += '<table class="svc"><thead><tr><th>' + esc(T.svc || J.svc) + '</th><th>' + esc(T.use || J.use) + '</th><th>' + esc(T.pol || J.pol) + '</th></tr></thead><tbody>' +
        SVC.map(function (v, k) { return '<tr><td class="nm"><b dir="ltr">' + esc(v[0]) + '</b><span dir="ltr">' + esc(v[1]) + '</span></td><td>' + esc(s.x[k]) + '</td><td class="pl"><a href="' + v[2] + '" target="_blank" rel="noopener noreferrer">' + esc(T.pol || J.pol) + ' ↗</a></td></tr>'; }).join('') + '</tbody></table>';
      if (s.q) h += '<p>' + esc(s.q) + '</p>';
      if (s.l) h += '<ul>' + s.l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      if (i === T.s.length - 1) h += '<a class="xbtn" href="' + X.url + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + XLOGO + '<span>' + esc(X.handle) + '</span></a>';
      h += '</section>';
    });
    h += '<p class="est">' + esc(T.est) + '</p>';
    h += '<a class="back" href="./"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>' + esc(bl) + '</a>';
    h += TOP ? '<p class="foot">© CALMDUST COLLECTION</p>' : '<p class="foot"><a href="../">' + esc(T.top) + '</a> · CALMDUST COLLECTION</p>';
    var m = document.getElementById('main'); m.innerHTML = h;
    var o = m.querySelector('[data-l]'); if (o) o.onclick = function (e) { e.preventDefault(); set('ja'); };
  }
  function set(l) {
    lang = l; var u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u); render(); scrollTo(0, 0);
  }
  document.getElementById('lang').onchange = function (e) { set(e.target.value); };
  render();
};

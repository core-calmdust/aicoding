/* CONVOY KING — the words around the screen (? panel, pad buttons), 14 languages. The screen itself speaks arcade English. */
(function () {
'use strict';
const K = ['howT', 'cvSteerL', 'cvSpeedL', 'cvMoveL', 'cvDriftL', 'cvCargoL', 'cvDrift', 'cvCargo'];
const W = {
  ja: ['CONVOY KING のあそびかた', 'ハンドル（切るほど荷台が大きく振れる）', 'アクセル／ブレーキ', 'ハンドル（←→）・アクセルとブレーキ（↑↓）', '押している間：急ハンドルのドリフト。荷台を大きく振って暴走族をはね飛ばす（振りすぎるとジャックナイフ）', '一番後ろの荷台の積荷を使う（水・磁石・火薬）', 'ドリフト', '積荷'],
  en: ['How to play CONVOY KING', 'Steer (the harder you turn, the wider the trailers swing)', 'Throttle / brake', 'Steer (← →), throttle and brake (↑ ↓)', 'Hold: hard-steer drift. Swing the trailers wide to smash the bikers (swing too far and you jackknife)', 'Use the cargo of the last trailer (water, magnet, dynamite)', 'Drift', 'Cargo'],
  zh: ['CONVOY KING 玩法', '转向（打得越猛，拖车甩得越大）', '油门／刹车', '转向（←→）・油门与刹车（↑↓）', '按住：急转漂移。把拖车大幅甩出撞飞飞车党（甩过头会折刀翻车）', '使用最后一节拖车的货物（水・磁铁・炸药）', '漂移', '货物'],
  'zh-TW': ['CONVOY KING 玩法', '方向盤（打得越猛，拖車甩得越大）', '油門／煞車', '方向盤（←→）・油門與煞車（↑↓）', '按住：急轉甩尾。把拖車大幅甩出撞飛飆車族（甩過頭會折刀翻車）', '使用最後一節拖車的貨物（水・磁鐵・炸藥）', '甩尾', '貨物'],
  ko: ['CONVOY KING 플레이 방법', '핸들 (세게 꺾을수록 트레일러가 크게 흔들림)', '액셀 / 브레이크', '핸들 (←→)・액셀과 브레이크 (↑↓)', '누르는 동안: 급핸들 드리프트. 트레일러를 크게 휘둘러 폭주족을 날려 버린다 (너무 휘두르면 잭나이프)', '맨 뒤 트레일러의 화물 사용 (물・자석・폭약)', '드리프트', '화물'],
  es: ['Cómo jugar a CONVOY KING', 'Volante (cuanto más giras, más se balancean los remolques)', 'Acelerar / frenar', 'Volante (← →), acelerar y frenar (↑ ↓)', 'Mantén: derrape de volantazo. Balancea los remolques para arrollar a los moteros (si te pasas, tijera)', 'Usa la carga del último remolque (agua, imán, dinamita)', 'Derrape', 'Carga'],
  fr: ['Comment jouer à CONVOY KING', 'Volant (plus tu braques, plus les remorques balancent)', 'Accélérer / freiner', 'Volant (← →), accélérer et freiner (↑ ↓)', 'Maintiens : dérapage en coup de volant. Balance les remorques pour faucher les motards (trop loin, et c’est la mise en portefeuille)', 'Utilise la cargaison de la dernière remorque (eau, aimant, dynamite)', 'Dérapage', 'Cargaison'],
  pt: ['Como jogar CONVOY KING', 'Volante (quanto mais esterça, mais os reboques balançam)', 'Acelerar / frear', 'Volante (← →), acelerar e frear (↑ ↓)', 'Segure: derrapada de volante. Balance os reboques para atropelar os motoqueiros (exagere e o caminhão engaveta)', 'Use a carga do último reboque (água, ímã, dinamite)', 'Derrapar', 'Carga'],
  de: ['So spielt man CONVOY KING', 'Lenken (je stärker du einlenkst, desto weiter schwingen die Anhänger)', 'Gas / Bremse', 'Lenken (← →), Gas und Bremse (↑ ↓)', 'Halten: Drift mit scharfem Einlenken. Schwing die Anhänger weit und fege die Rocker weg (zu weit, und der Zug knickt ein)', 'Die Ladung des letzten Anhängers benutzen (Wasser, Magnet, Dynamit)', 'Drift', 'Ladung'],
  ru: ['Как играть в CONVOY KING', 'Руль (чем круче поворот, тем шире заносит прицепы)', 'Газ / тормоз', 'Руль (← →), газ и тормоз (↑ ↓)', 'Держи: дрифт с резким поворотом. Раскачай прицепы и снеси байкеров (перестараешься — складывание)', 'Груз последнего прицепа (вода, магнит, динамит)', 'Дрифт', 'Груз'],
  tr: ['CONVOY KING nasıl oynanır', 'Direksiyon (ne kadar sert kırarsan römorklar o kadar savrulur)', 'Gaz / fren', 'Direksiyon (← →), gaz ve fren (↑ ↓)', 'Basılı tut: sert direksiyonla drift. Römorkları savurup motorcuları biç (fazla savurursan makaslarsın)', 'Son römorkun yükünü kullan (su, mıknatıs, dinamit)', 'Drift', 'Yük'],
  id: ['Cara bermain CONVOY KING', 'Setir (makin tajam belok, makin lebar trailer berayun)', 'Gas / rem', 'Setir (← →), gas dan rem (↑ ↓)', 'Tahan: drift banting setir. Ayunkan trailer lebar-lebar untuk menyapu geng motor (kebablasan, truk terlipat)', 'Pakai muatan trailer paling belakang (air, magnet, dinamit)', 'Drift', 'Muatan'],
  hi: ['CONVOY KING कैसे खेलें', 'स्टीयरिंग (जितना तेज़ मोड़ो, ट्रेलर उतना ज़्यादा झूलते हैं)', 'एक्सीलेरेटर / ब्रेक', 'स्टीयरिंग (← →), एक्सीलेरेटर और ब्रेक (↑ ↓)', 'दबाए रखें: तेज़ मोड़ वाला ड्रिफ्ट। ट्रेलर घुमाकर बाइकर गिरोह को उड़ा दो (ज़्यादा घुमाया तो जैकनाइफ़)', 'आख़िरी ट्रेलर का माल इस्तेमाल करो (पानी, चुंबक, डायनामाइट)', 'ड्रिफ्ट', 'माल'],
  ar: ['طريقة لعب CONVOY KING', 'المقود (كلما انعطفت بقوة تأرجحت المقطورات أكثر)', 'الوقود / الفرامل', 'المقود (← →)، الوقود والفرامل (↑ ↓)', 'اضغط مطوّلًا: انزلاق بانعطاف حاد. أرجح المقطورات لتطيح بعصابة الدراجات (إن بالغت انطوت الشاحنة)', 'استخدم حمولة المقطورة الأخيرة (ماء، مغناطيس، ديناميت)', 'انزلاق', 'حمولة'],
};
const out = {};
for (const l in W) { out[l] = {}; K.forEach((k, i) => { out[l][k] = W[l][i]; }); }
window.CONVOY_I18N = out;
if (window.ConvoyGame) window.ConvoyGame.i18n = out;
})();

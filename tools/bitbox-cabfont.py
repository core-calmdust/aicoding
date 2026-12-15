#!/usr/bin/env python3
"""BITBOX — the print fonts of the cabinet art (bitbox/games/<game>/cab/cabinet.js): subsets of
Dela Gothic One (logo, headings, numbers) and M PLUS Rounded 1c ExtraBold (card text), both SIL OFL 1.1.
Only the characters the cards use in ja / Latin / Cyrillic languages (zh, ko, hi, ar use the device's fonts).
Usage: python3 tools/bitbox-cabfont.py DelaGothicOne-Regular.ttf MPLUSRounded1c-ExtraBold.ttf [game]
(game: the folder under bitbox/games, default mochi; the fonts are written next to that game's cabinet.js)
(the TTFs from github.com/google/fonts: ofl/delagothicone, ofl/mplusrounded1c). Needs fonttools + brotli."""
import json, subprocess, sys, os
from fontTools import subset
ROOT = os.path.join(os.path.dirname(__file__), '..')
GAME = sys.argv[3] if len(sys.argv) > 3 else 'mochi'
SRC = os.path.join(ROOT, 'bitbox/games', GAME, 'cab/cabinet.js')
OUT = os.path.join(ROOT, 'bitbox/games', GAME, 'cab')
js = "global.window={};global.document={};" + open(SRC, encoding='utf-8').read().split('/* ---------------- loading')[0].replace("(function () {\n'use strict';", '') + "\nprocess.stdout.write(JSON.stringify(TX));"
TX = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
own = [l for l in TX if l not in ('zh', 'zh-TW', 'ko', 'hi', 'ar')]
text = ''.join(v for l in own for v in TX[l].values())
ascii_ = ''.join(chr(c) for c in range(32, 127))
# what the cards print besides TX: the logo, the subtitle, marks and numbers
EXTRA = {'mochi': 'ぺったんたん！DANGO COLLECTOR PETTANTAN!', 'ghost': 'GHOST TRAIN MIDNIGHT COASTER 1P START ©“”', 'roller': 'ROLLER BLAZE BLAZE THROUGH THE SUNSET CITY! 1P START ©“”★', 'sonar': 'DEEP SONAR ATTACK SUB PEARL DART SPOTTER DRIFT MINE HARDSUIT GLOW JELLY GULPER CARGO POD WARNING 1P START ©“”★✛', 'fizz': 'FIZZ FORCE SHAKE IT, PIP! PLONK BOING WHIRR SPOUT BULK VENDO CHILLER GRINDER 1P START ©“”', 'tatan': 'ぺったんたたん！VINE CLIMBER PETTATATAN! 1P START ©“”⇆', 'hook': 'HOOK & LADDER AERIAL RESCUE 1P START ©“”✕↑↓←→〜¥', 'rapid': 'RAPID RAFTERS JUNGLE RIVER RUN KING SNAPPER WHISKERJAW 1P START ©“”★’', 'wreck': 'DEMOLITION DROP COLLAPSE ESCAPE ACTION FLOOR ×3 CRUSH! THANKS! BIG BRUNO THE KRUSHER A+A = POUND 100×N² $ 1P START ©“”×〜', 'zeppelin': 'IRON ZEPPELIN ARMOURED AIRSHIP SHOOTER GNAT HORNET WHIRLIGIG ROCKETEER KITE MINE FLAK GUN CORVETTE CARRIER STORMCROWN HULL CREW H.M.A. ALBATROSS 1P START ©“”×+「」', 'broom': 'BROOM EXPRESS THE NIGHT POST MOONLIGHT POST LANTERN NIGHT PERFECT! GOOD! OK NOW! 1P START ©“”「」★×+ ペチカ スス ホーホー局長 飛ぶ ブースト 投げる Печка Суса Почтмейстер Ух Полёт Ускорение Бросок Peçka Postane Şefi Hu Uç Hızlan Fırlat Jefe de correos Hu Le maître de poste Hou Chefe dos correios Postmeister Kepala Pos Turbo Lanzar Volar Voler Lancer Voar Lançar Fliegen Werfen Terbang Lempar Boost Fly Throw Pechka Susu Postmaster Hoo', 'penguin': 'PENGUIN SLIDER ICE CANYON RUN SUMMIT COLONY EST. 2026 FLIP! DOUBLE FLIP! TRIPLE FLIP! 1P START ©“”「」★×←→↑↓・ ピーノ ノルダばあちゃん カイ 曲がる 加速／ブレーキ ジャンプ／宙返り ダッシュ Steer Tuck / Brake Jump / Flip Dash Pino Granny Norda Kai Girar Acelerar Frenar Saltar Voltereta Turbo Abuela Tourner Accélérer Freiner Sauter Salto Sprint Mamie Virar Frear Pular Mortal Arrancada Vovó Lenken Schneller Bremsen Springen Oma Поворот Разгон Тормоз Прыжок Сальто Рывок Пино Бабушка Норда Кай Dönüş Hızlan Fren Zıpla Takla Atılma Nine Belok Ngebut Rem Lompat Melesat Nenek', 'sky': 'SKY PINBALL ISLANDS IN THE SKY SET SAIL! TILT 1P START ©“”「」★×+¥ ルル プフ ガスト船長 左フリッパー 右フリッパー・発射 台ゆらし プランジャー Lulu Puff Captain Gusto Left flipper Right flipper / launch Nudge Plunger Flipper izquierdo Flipper derecho / lanzar Sacudir Lanzador Lulu Puff Capitán Gusto Flipper gauche Flipper droit / lancer Secouer Lanceur Lulu Puff Capitaine Gusto Flipper esquerdo Flipper direito / lançar Balançar Lançador Lulu Puff Capitão Gusto Linker Flipper Rechter Flipper / Abschuss Rütteln Abschussfeder Lulu Puff Kapitän Gusto Левый флиппер Правый флиппер / запуск Толчок Плунжер Лулу Пуф Капитан Густо Sol flipper Sağ flipper / fırlat Sarsma Fırlatıcı Lulu Puff Kaptan Gusto Flipper kiri Flipper kanan / luncurkan Guncang Pelontar Lulu Puff Kapten Gusto', 'snow': 'SNOWBALL FRONT HOLD THE FRONT AGAINST THE SNOWMAN ARMY! 1P START ©“”★◎×–', 'convoy': 'CONVOY KING ROAD WAR TRUCKER BUCK BRANNIGAN THUNDER MULE THNDR SPIKE TORCH SIDECAR HOT ROD HARPOONER BULWARK JACKAL WATER MAGNET TNT HITCH ROUTE 99 RED CANYON NEON NIGHTS RAIL RUN JACKAL’S DEN BONECRUSHER SCORPION TWIN VIPERS IRON MAMMOTH 1P START ©“”×+「」★', 'pancake': 'PANCKE TOWRSIHG!D1©“”「」¥ポムブルーノコスチ男爵メプ王すべるシロッお出しomBruncahigMplektyvóséÉbãdöПомБрунКкадгльёЕхтСипçğŞj', 'taxi': 'GHOST TAXI NIGHT OF LANTERNS GHOST CAB CO. NIGHT SHIFT OK GRANNY UME MR. BONES CHOCHIN SIR NOHEAD THE BRIDE KASA NEKOMATA SPOOKY FAST! NICE RIDE! THANKS… PERFECT STOP 1000+ ×1.0 ×0.5 ×0.15 1P START ©“”「」 '}
extra = EXTRA.get(GAME, '') + '¥〜「」○×・→←↑↓1234567890'
def cut(src, dst, chars):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.name_IDs = ['*']; o.notdef_outline = True
    f = subset.load_font(src, o); s = subset.Subsetter(o); s.populate(text=chars); s.subset(f); subset.save_font(f, dst, o)
    print(dst, os.path.getsize(dst), 'bytes', len(set(chars)), 'chars')
cut(sys.argv[1], os.path.join(OUT, 'cabfont-dela.woff2'), text + ascii_ + extra)
cut(sys.argv[2], os.path.join(OUT, 'cabfont-round.woff2'), text + ascii_ + extra)

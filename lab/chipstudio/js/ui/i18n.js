/* CHIP STUDIO — the words on the screen. ja and en for now (the tool is in development; the other 12 languages come
   with the finished version, as the site's rule for titles in development has it). */
(function () {
'use strict';
const D = {
  ja: {
    title: 'チップスタジオ', sub: 'NSF ピアノロール・シーケンサー', lab: '開発室',
    file: 'ファイル', newProj: '新規プロジェクト', open: 'プロジェクトを開く…', save: 'プロジェクトを保存', importBB: 'BITBOX の曲を読み込む…',
    exportNsf: 'NSF を書き出す', exportBB: 'BITBOX 用 music.js を書き出す', exportWav: 'WAV を書き出す（この曲）', tryBB: 'BITBOX で鳴らす',
    play: '再生', stop: '停止', fromStart: '先頭へ', follow: '追従', undo: '元に戻す', redo: 'やり直す',
    draw: 'ペン', select: '選択', snap: 'グリッド', vel: 'ベロシティ', len: '長さ', ghost: '他のチャンネルを薄く表示',
    song: '曲', songs: '曲', addSong: '曲を追加', dupSong: '曲を複製', delSong: '曲を削除', songSet: '曲の設定',
    name: '名前', t16: '16分音符のフレーム数', bar: '1小節の16分音符', length: '長さ（小節）', loop: 'ループ位置（小節）', noLoop: 'ループしない（ジングル）',
    bpm: 'BPM', frames: 'フレーム', bars: '小節',
    chips: '拡張音源', chipOff: '（オフ）', mute: 'ミュート', solo: 'ソロ',
    insts: '音色', addInst: '音色を追加', dupInst: '複製', delInst: '削除', instName: '音色名',
    layers: 'ベロシティとアーティキュレーション', layerHelp: '帯の境目をドラッグ。帯をクリックでその帯のマクロを編集。',
    addLayer: '帯を分ける', delLayer: 'この帯を消す', layerName: '帯の名前',
    m_vol: '音量', m_arp: 'アルペジオ', m_pit: 'ピッチ', m_duty: 'デューティ', m_mode: 'ノイズの種類',
    macroHelp: 'ドラッグで描く・右クリックで0。下の欄は | でループ、/ でリリース。',
    loopPt: 'ループ', relPt: 'リリース', steps: '長さ', velVol: 'ベロシティで音量を変える', curve: 'カーブ',
    defDuty: '既定のデューティ', noiseMode: '短周期ノイズ（金属音）',
    note: 'ノート', notes: 'ノート', pitch: '音程', start: '開始', dur: '長さ', inst: '音色',
    vib: 'ビブラート（深さ・速さ）', port: 'ポルタメント', dutyO: 'デューティ上書き', slur: 'スラー（前の音から続ける）', none: 'なし',
    sel0: 'ノートを選ぶと、ここで細かく編集できます。', selN: '{n} 個のノートを選択中',
    quantize: 'グリッドに合わせる', transpose: '移調', humanize: '',
    pickGame: '読み込む BITBOX の作品', loading: '読み込み中…', imported: '{g} の曲を {n} 曲読み込みました',
    warnArpX: '1フレームより速いアルペジオ（{s}）は 1フレーム1音で鳴らします。',
    saved: '保存しました', exported: '書き出しました', bbTried: 'BITBOX を新しいタブで開きます。',
    bbOnly: 'BITBOX のゲームで鳴るのは 2A03 と VRC6 だけです。', exportGame: '差し替える作品', exportAs: '書き出し先',
    nsfTitle: 'NSF のタイトル', author: '作者', copyright: '著作権表記',
    stage: '出力', st_fc: 'ファミコン', st_nes: 'NES', st_flat: 'フラット',
    help: '使い方', helpBody: '<b>ペン</b>：空いた所をクリックでノート、ドラッグで長さ。ノートをドラッグで移動、右端で長さ、右クリックで削除。<br><b>選択</b>：ドラッグで範囲選択。Shift でペンのまま範囲選択。<br><b>ベロシティ</b>：下のレーンをドラッグで描く（選択中のノートだけ変わる）。棒の色は音色の帯（アーティキュレーション）。<br><b>キー</b>：Space 再生/停止、↑↓ 半音（Shift でオクターブ）、←→ グリッド分、Delete 削除、Ctrl+C/V/X/A/Z/Y、Ctrl+ホイール 横の拡大、Alt+ホイール 縦の拡大。',
    pcOnly: 'チップスタジオはパソコンかタブレットの横画面向けです。',
    empty: '（空）', confirmDel: '削除しますか？', yes: 'はい', no: 'いいえ', close: '閉じる', ok: 'OK', cancel: 'キャンセル',
    chipName: { '2A03': '2A03（本体）', VRC6: 'VRC6', VRC7: 'VRC7', FDS: 'FDS', MMC5: 'MMC5', N163: 'N163', '5B': '5B' },
    soon: '第2版で対応', drawHint: 'ドラッグで描く',
  },
  en: {
    title: 'CHIP STUDIO', sub: 'NSF piano-roll sequencer', lab: 'Lab',
    file: 'File', newProj: 'New project', open: 'Open project…', save: 'Save project', importBB: 'Import BITBOX songs…',
    exportNsf: 'Export NSF', exportBB: 'Export music.js for BITBOX', exportWav: 'Export WAV (this song)', tryBB: 'Play in BITBOX',
    play: 'Play', stop: 'Stop', fromStart: 'To start', follow: 'Follow', undo: 'Undo', redo: 'Redo',
    draw: 'Pen', select: 'Select', snap: 'Grid', vel: 'Velocity', len: 'Length', ghost: 'Show other channels faintly',
    song: 'Song', songs: 'Songs', addSong: 'Add song', dupSong: 'Duplicate song', delSong: 'Delete song', songSet: 'Song settings',
    name: 'Name', t16: 'Frames per 16th note', bar: '16ths per bar', length: 'Length (bars)', loop: 'Loop point (bar)', noLoop: 'No loop (jingle)',
    bpm: 'BPM', frames: 'frames', bars: 'bars',
    chips: 'Expansion chips', chipOff: '(off)', mute: 'Mute', solo: 'Solo',
    insts: 'Instruments', addInst: 'Add instrument', dupInst: 'Duplicate', delInst: 'Delete', instName: 'Instrument name',
    layers: 'Velocity & articulation', layerHelp: 'Drag a border between zones. Click a zone to edit its macros.',
    addLayer: 'Split zone', delLayer: 'Remove zone', layerName: 'Zone name',
    m_vol: 'Volume', m_arp: 'Arpeggio', m_pit: 'Pitch', m_duty: 'Duty', m_mode: 'Noise mode',
    macroHelp: 'Drag to draw, right-click for 0. Below: | marks the loop, / the release.',
    loopPt: 'Loop', relPt: 'Release', steps: 'Length', velVol: 'Velocity sets the volume', curve: 'Curve',
    defDuty: 'Default duty', noiseMode: 'Short noise (metallic)',
    note: 'Note', notes: 'Notes', pitch: 'Pitch', start: 'Start', dur: 'Length', inst: 'Instrument',
    vib: 'Vibrato (depth, speed)', port: 'Portamento', dutyO: 'Duty override', slur: 'Slur (carry on from the note before)', none: 'none',
    sel0: 'Select notes to edit them here.', selN: '{n} notes selected',
    quantize: 'Snap to grid', transpose: 'Transpose', humanize: '',
    pickGame: 'BITBOX title to import', loading: 'Loading…', imported: 'Imported {n} songs from {g}',
    warnArpX: 'Arpeggios faster than a frame ({s}) play one note a frame.',
    saved: 'Saved', exported: 'Exported', bbTried: 'BITBOX opens in a new tab.',
    bbOnly: 'A BITBOX game plays 2A03 and VRC6 only.', exportGame: 'Title to replace', exportAs: 'Export as',
    nsfTitle: 'NSF title', author: 'Artist', copyright: 'Copyright',
    stage: 'Output', st_fc: 'Famicom', st_nes: 'NES', st_flat: 'Flat',
    help: 'How to use', helpBody: '<b>Pen</b>: click an empty spot for a note, drag for its length. Drag a note to move it, its right edge to resize, right-click to delete.<br><b>Select</b>: drag a box. Shift-drag selects with the pen too.<br><b>Velocity</b>: drag in the lane below (only the selection changes, if any). A bar\'s colour is the instrument zone (articulation) it plays.<br><b>Keys</b>: Space play/stop, ↑↓ semitone (Shift: octave), ←→ one grid step, Delete, Ctrl+C/V/X/A/Z/Y, Ctrl+wheel zoom in time, Alt+wheel zoom in pitch.',
    pcOnly: 'CHIP STUDIO is made for a computer or a tablet held sideways.',
    empty: '(empty)', confirmDel: 'Delete it?', yes: 'Yes', no: 'No', close: 'Close', ok: 'OK', cancel: 'Cancel',
    chipName: { '2A03': '2A03 (console)', VRC6: 'VRC6', VRC7: 'VRC7', FDS: 'FDS', MMC5: 'MMC5', N163: 'N163', '5B': '5B' },
    soon: 'coming in version 2', drawHint: 'drag to draw',
  },
};
let lang = 'ja';
try { const s = localStorage.getItem('chipstudio-lang'); if (s && D[s]) lang = s; else if (!/^ja/.test(navigator.language || '')) lang = 'en'; } catch (e) {}
const T = (k, o) => { let s = (D[lang] && D[lang][k]) != null ? D[lang][k] : D.ja[k] != null ? D.ja[k] : k; if (o && typeof s === 'string') for (const x in o) s = s.replace('{' + x + '}', o[x]); return s; };
T.lang = () => lang;
T.set = l => { if (D[l]) { lang = l; try { localStorage.setItem('chipstudio-lang', l); } catch (e) {} document.documentElement.lang = l; } };
T.langs = Object.keys(D);
window.T = T;
})();

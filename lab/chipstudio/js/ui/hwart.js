/* BIT8YTE — the hardware's pictures: a small drawing of each machine (generic shapes, no maker's design or logo) in its
   colour (currentColor), the shape of its typical wave, and the facts a card shows (channels, files it writes).
   Used by the new-project picker (app.js newDialog) and the machine badge in the header. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const S = (b, w) => `<svg viewBox="0 0 200 120" class="hwsvg" aria-hidden="true">${w || ''}<ellipse cx="100" cy="110" rx="78" ry="6" fill="#000" opacity=".4"/>${b}</svg>`;
const ART = {
  // a console with a cartridge in its top slot and a pad
  fc: S(`
    <rect x="22" y="50" width="118" height="50" rx="5" fill="#d9dce2"/>
    <rect x="22" y="78" width="118" height="22" rx="5" fill="#3a404b"/><rect x="22" y="78" width="118" height="6" fill="#3a404b"/>
    <rect x="38" y="50" width="86" height="16" rx="2" fill="#c3c8cf"/><rect x="44" y="55" width="74" height="2" fill="#a9afb8"/>
    <rect x="52" y="18" width="58" height="40" rx="3" fill="#8e95a0"/><rect x="52" y="18" width="58" height="5" rx="2" fill="#a3aab4"/>
    <rect x="58" y="26" width="46" height="24" rx="2" fill="currentColor"/>
    <rect x="62" y="31" width="38" height="3" fill="#fff" opacity=".8"/><rect x="62" y="37" width="24" height="3" fill="#fff" opacity=".55"/><rect x="62" y="43" width="30" height="3" fill="#fff" opacity=".4"/>
    <rect x="30" y="86" width="12" height="7" rx="1.5" fill="#b8bdc5"/><rect x="46" y="86" width="12" height="7" rx="1.5" fill="#b8bdc5"/>
    <circle cx="128" cy="89" r="2.6" fill="currentColor"/>
    <path d="M140 92 C150 92 150 98 156 98" stroke="#3a404b" stroke-width="2" fill="none"/>
    <rect x="150" y="84" width="40" height="22" rx="4" fill="#d9dce2"/><rect x="150" y="92" width="40" height="14" rx="4" fill="#c3c8cf"/>
    <path d="M158 92h4v-4h4v4h4v4h-4v4h-4v-4h-4z" fill="#3a404b"/>
    <circle cx="178" cy="96" r="3" fill="currentColor"/><circle cx="185" cy="93" r="3" fill="currentColor"/>`),
  // a handheld held sideways: the screen shows the wave
  gb: S(`
    <rect x="26" y="30" width="148" height="72" rx="18" fill="#d7d8d1"/>
    <rect x="26" y="84" width="148" height="18" rx="9" fill="#c4c6bd"/>
    <rect x="66" y="36" width="68" height="52" rx="5" fill="#4a505d"/>
    <rect x="73" y="42" width="54" height="38" rx="1.5" fill="#1d2a17"/>
    <rect x="73" y="42" width="54" height="38" rx="1.5" fill="currentColor" opacity=".16"/>
    <polyline points="77,74 77,68 84,68 84,62 91,62 91,56 98,56 98,50 104,50 104,56 111,56 111,62 118,62 118,68 123,68 123,74" fill="none" stroke="currentColor" stroke-width="2.2"/>
    <circle cx="70" cy="48" r="1.6" fill="currentColor"/>
    <path d="M38 60h6v-6h6v6h6v6h-6v6h-6v-6h-6z" fill="#3a404b"/>
    <circle cx="150" cy="66" r="5.5" fill="currentColor"/><circle cx="162" cy="56" r="5.5" fill="currentColor"/>
    <rect x="86" y="92" width="11" height="3.5" rx="1.7" fill="#9a9c95"/><rect x="103" y="92" width="11" height="3.5" rx="1.7" fill="#9a9c95"/>
    <g fill="#a7a9a1"><circle cx="146" cy="88" r="1.5"/><circle cx="152" cy="88" r="1.5"/><circle cx="158" cy="88" r="1.5"/><circle cx="149" cy="93" r="1.5"/><circle cx="155" cy="93" r="1.5"/></g>`),
  // a small console with a card in its front slot, and a pad
  pce: S(`
    <rect x="30" y="38" width="100" height="64" rx="5" fill="#eceef0"/>
    <rect x="30" y="38" width="100" height="22" rx="5" fill="#2f3540"/><rect x="30" y="52" width="100" height="8" fill="#2f3540"/>
    <g fill="#454c58"><rect x="40" y="44" width="80" height="2.4"/><rect x="40" y="49" width="80" height="2.4"/><rect x="40" y="54" width="80" height="2.4"/></g>
    <rect x="48" y="70" width="64" height="9" rx="1.5" fill="#2f3540"/>
    <rect x="58" y="62" width="44" height="12" rx="1.5" fill="currentColor"/><rect x="62" y="65" width="28" height="2.6" fill="#fff" opacity=".8"/>
    <rect x="30" y="86" width="100" height="5" fill="currentColor" opacity=".85"/>
    <circle cx="120" cy="96" r="2.4" fill="currentColor"/>
    <path d="M130 96 C142 96 142 100 150 100" stroke="#2f3540" stroke-width="2" fill="none"/>
    <rect x="146" y="84" width="46" height="22" rx="6" fill="#eceef0"/>
    <path d="M152 92h4v-4h4v4h4v4h-4v4h-4v-4h-4z" fill="#2f3540"/>
    <circle cx="176" cy="97" r="3.2" fill="currentColor"/><circle cx="185" cy="93" r="3.2" fill="currentColor"/>`),
  // a home computer: the keyboard in one wedge, a cartridge in the top slot (a sound cartridge beside it), a joystick
  msx: S(`
    <path d="M18 66 L30 50 H160 L172 66 V100 H18Z" fill="#2c323c"/>
    <path d="M18 66 H172 V100 H18Z" fill="#383f4a"/><rect x="18" y="94" width="154" height="6" rx="2" fill="#22272f"/>
    <rect x="98" y="52" width="58" height="8" rx="1.5" fill="#1b1f26"/>
    <rect x="104" y="22" width="44" height="34" rx="2.5" fill="currentColor"/><rect x="104" y="22" width="44" height="5" rx="2" fill="#fff" opacity=".25"/>
    <rect x="109" y="31" width="34" height="3" fill="#fff" opacity=".8"/><rect x="109" y="37" width="22" height="3" fill="#fff" opacity=".55"/>
    <g fill="#0b0f15" opacity=".35"><rect x="112" y="45" width="3" height="8"/><rect x="118" y="45" width="3" height="8"/><rect x="124" y="45" width="3" height="8"/><rect x="130" y="45" width="3" height="8"/><rect x="136" y="45" width="3" height="8"/></g>
    <rect x="36" y="40" width="50" height="20" rx="2" fill="#8e95a0"/><rect x="36" y="40" width="50" height="4" rx="2" fill="#a3aab4"/><rect x="41" y="48" width="30" height="3" fill="#fff" opacity=".55"/>
    <rect x="30" y="52" width="62" height="8" rx="1.5" fill="#1b1f26"/>
    <g fill="#d5d9df">
      <rect x="26" y="70" width="9" height="6" rx="1"/><rect x="37" y="70" width="9" height="6" rx="1"/><rect x="48" y="70" width="9" height="6" rx="1"/><rect x="59" y="70" width="9" height="6" rx="1"/><rect x="70" y="70" width="9" height="6" rx="1"/><rect x="81" y="70" width="9" height="6" rx="1"/><rect x="92" y="70" width="9" height="6" rx="1"/><rect x="103" y="70" width="9" height="6" rx="1"/><rect x="114" y="70" width="9" height="6" rx="1"/><rect x="125" y="70" width="9" height="6" rx="1"/>
      <rect x="30" y="78" width="9" height="6" rx="1"/><rect x="41" y="78" width="9" height="6" rx="1"/><rect x="52" y="78" width="9" height="6" rx="1"/><rect x="63" y="78" width="9" height="6" rx="1"/><rect x="74" y="78" width="9" height="6" rx="1"/><rect x="85" y="78" width="9" height="6" rx="1"/><rect x="96" y="78" width="9" height="6" rx="1"/><rect x="107" y="78" width="9" height="6" rx="1"/><rect x="118" y="78" width="16" height="6" rx="1"/>
      <rect x="44" y="86" width="72" height="6" rx="1"/></g>
    <g fill="currentColor"><rect x="140" y="70" width="10" height="6" rx="1"/><rect x="152" y="70" width="10" height="6" rx="1"/>
      <rect x="146" y="78" width="10" height="6" rx="1"/><rect x="140" y="86" width="10" height="6" rx="1"/><rect x="152" y="86" width="10" height="6" rx="1"/></g>
    <path d="M172 92 C180 92 178 100 184 100" stroke="#2c323c" stroke-width="2" fill="none"/>
    <rect x="176" y="98" width="18" height="8" rx="3" fill="#383f4a"/><rect x="183" y="82" width="4" height="17" rx="2" fill="#5a6270"/><circle cx="185" cy="81" r="4.5" fill="currentColor"/>`),
  // a low, wide console with a cartridge standing in its top slot, a round vent on its top, and a curved pad with three buttons
  md: S(`
    <rect x="16" y="58" width="128" height="42" rx="7" fill="#22262d"/>
    <rect x="16" y="86" width="128" height="14" rx="6" fill="#171a1f"/>
    <ellipse cx="96" cy="66" rx="40" ry="9" fill="#2d323b"/><ellipse cx="96" cy="66" rx="31" ry="6.5" fill="#1a1d23"/>
    <g stroke="#3a404b" stroke-width="1.4"><path d="M70 66h52"/><path d="M73 62.5h46"/><path d="M73 69.5h46"/></g>
    <rect x="26" y="52" width="46" height="10" rx="2" fill="#15181c"/>
    <rect x="30" y="18" width="38" height="40" rx="3" fill="#30353e"/><rect x="30" y="18" width="38" height="5" rx="2" fill="#454b56"/>
    <rect x="35" y="26" width="28" height="20" rx="1.5" fill="currentColor"/>
    <rect x="38" y="30" width="22" height="3" fill="#fff" opacity=".8"/><rect x="38" y="36" width="14" height="3" fill="#fff" opacity=".55"/>
    <rect x="24" y="90" width="22" height="3" rx="1.5" fill="currentColor" opacity=".9"/>
    <circle cx="132" cy="80" r="3" fill="currentColor"/><rect x="104" y="77" width="18" height="6" rx="3" fill="#3a404b"/>
    <path d="M144 88 C154 88 152 96 158 96" stroke="#22262d" stroke-width="2" fill="none"/>
    <path d="M150 90 Q150 82 162 82 H182 Q194 82 194 93 Q194 106 184 106 Q178 106 175 100 H167 Q164 106 158 106 Q150 106 150 96Z" fill="#2a2f37"/>
    <path d="M156 92h3.5v-3.5h3.5v3.5h3.5v3.5h-3.5v3.5h-3.5v-3.5h-3.5z" fill="#454b56"/>
    <circle cx="175" cy="95" r="2.6" fill="currentColor"/><circle cx="181" cy="92" r="2.6" fill="currentColor"/><circle cx="187" cy="89" r="2.6" fill="currentColor"/>`),
  // a slim console with a card slot and a two-button pad, a landscape handheld beside it (its stereo)
  sms: S(`
    <path d="M14 62 L24 52 H118 L128 62 V100 H14Z" fill="#26292f"/>
    <rect x="14" y="84" width="114" height="16" rx="3" fill="#1b1d22"/>
    <path d="M24 52 H118 L128 62 H14Z" fill="#30343b"/>
    <path d="M14 76 H128" stroke="currentColor" stroke-width="2.2"/>
    <rect x="38" y="57" width="52" height="4" rx="1.5" fill="#15171b"/>
    <g fill="#3a3f48"><rect x="96" y="66" width="22" height="3" rx="1.5"/><rect x="96" y="71" width="22" height="3" rx="1.5"/></g>
    <circle cx="24" cy="92" r="2.4" fill="currentColor"/><rect x="32" y="90" width="14" height="4" rx="2" fill="#3a3f48"/>
    <rect x="128" y="34" width="66" height="44" rx="12" fill="#2a2d33"/>
    <rect x="146" y="39" width="30" height="24" rx="2" fill="#11151b"/>
    <rect x="146" y="39" width="30" height="24" rx="2" fill="currentColor" opacity=".22"/>
    <path d="M149 57 Q154 44 158 51 T167 49 T173 46" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <path d="M133 53h3v-3h3v3h3v3h-3v3h-3v-3h-3z" fill="#454a54"/>
    <circle cx="183" cy="57" r="2.8" fill="currentColor"/><circle cx="189" cy="51" r="2.8" fill="currentColor"/>
    <g fill="#454a54"><circle cx="150" cy="71" r="1.2"/><circle cx="155" cy="71" r="1.2"/><circle cx="167" cy="71" r="1.2"/><circle cx="172" cy="71" r="1.2"/></g>
    <path d="M60 100 C62 106 72 104 78 104" stroke="#26292f" stroke-width="2" fill="none"/>
    <rect x="76" y="97" width="44" height="12" rx="3" fill="#2a2d33"/>
    <path d="M81 101h2.5v-2.5h2.5v2.5h2.5v2.5h-2.5v2.5h-2.5v-2.5h-2.5z" fill="#454a54"/>
    <circle cx="106" cy="103" r="2.3" fill="currentColor"/><circle cx="113" cy="103" r="2.3" fill="currentColor"/>`),
  // a desktop computer: a monitor with the wave on its screen over a low box with two floppy drives, its keyboard in front
  pc88: S(`
    <rect x="44" y="12" width="76" height="56" rx="6" fill="#d8d4c8"/><rect x="44" y="60" width="76" height="8" rx="3" fill="#c4bfb2"/>
    <rect x="51" y="18" width="62" height="40" rx="4" fill="#1d2530"/><rect x="51" y="18" width="62" height="40" rx="4" fill="currentColor" opacity=".12"/>
    <polyline points="56,46 62,46 62,32 70,32 70,46 76,46 76,32 84,32 84,46 90,46 90,32 98,32 98,46 104,46 104,32 109,32" fill="none" stroke="currentColor" stroke-width="2"/>
    <rect x="70" y="68" width="24" height="5" fill="#b3ad9f"/>
    <rect x="18" y="72" width="128" height="20" rx="3" fill="#e2ded3"/><rect x="18" y="86" width="128" height="6" rx="2" fill="#c9c4b7"/>
    <g fill="#3a3f48"><rect x="26" y="77" width="44" height="5" rx="1"/><rect x="94" y="77" width="44" height="5" rx="1"/></g>
    <rect x="44" y="79" width="8" height="1.6" fill="currentColor"/><rect x="112" y="79" width="8" height="1.6" fill="currentColor" opacity=".5"/>
    <circle cx="80" cy="80" r="2.2" fill="currentColor"/>
    <path d="M24 96 L34 92 H158 L170 96 V106 H24Z" fill="#d1ccc0"/>
    <g fill="#a49e90"><rect x="38" y="95" width="114" height="2.4" rx="1"/><rect x="36" y="99" width="118" height="2.4" rx="1"/><rect x="60" y="103" width="70" height="2" rx="1"/></g>
    <rect x="152" y="40" width="34" height="52" rx="3" fill="#d8d4c8"/><rect x="156" y="46" width="26" height="4" rx="1" fill="#3a3f48"/><rect x="156" y="54" width="26" height="4" rx="1" fill="#3a3f48"/>
    <g fill="currentColor"><circle cx="160" cy="70" r="3"/><circle cx="170" cy="70" r="3" opacity=".6"/><circle cx="180" cy="70" r="3" opacity=".35"/></g>
    <g fill="#a49e90"><rect x="158" y="80" width="22" height="2" rx="1"/><rect x="158" y="84" width="22" height="2" rx="1"/></g>`),
  // a desktop box with its sound board (an FM chip and its jacks) lifted out above it
  pc98: S(`
    <rect x="16" y="62" width="132" height="38" rx="4" fill="#dcd9d0"/><rect x="16" y="90" width="132" height="10" rx="4" fill="#c7c3b8"/>
    <g fill="#3a3f48"><rect x="82" y="68" width="56" height="6" rx="1.5"/><rect x="82" y="78" width="56" height="6" rx="1.5"/></g>
    <rect x="104" y="70" width="12" height="2" fill="currentColor"/><rect x="104" y="80" width="12" height="2" fill="currentColor" opacity=".5"/>
    <g fill="#b0ab9e"><rect x="24" y="70" width="48" height="2"/><rect x="24" y="75" width="48" height="2"/><rect x="24" y="80" width="48" height="2"/></g>
    <circle cx="28" cy="92" r="2.2" fill="currentColor"/>
    <path d="M34 54 L40 16 H150 L144 54Z" fill="#245a3e"/><path d="M40 16 H150 L149 22 H39Z" fill="#2f7350"/>
    <g fill="#c9a640"><rect x="46" y="50" width="4" height="8"/><rect x="54" y="50" width="4" height="8"/><rect x="62" y="50" width="4" height="8"/><rect x="70" y="50" width="4" height="8"/><rect x="78" y="50" width="4" height="8"/><rect x="86" y="50" width="4" height="8"/><rect x="94" y="50" width="4" height="8"/><rect x="102" y="50" width="4" height="8"/><rect x="110" y="50" width="4" height="8"/><rect x="118" y="50" width="4" height="8"/></g>
    <rect x="58" y="24" width="40" height="20" rx="2" fill="#1b1e24"/><g fill="#9aa1ab"><rect x="61" y="21" width="2" height="3"/><rect x="67" y="21" width="2" height="3"/><rect x="73" y="21" width="2" height="3"/><rect x="79" y="21" width="2" height="3"/><rect x="85" y="21" width="2" height="3"/><rect x="91" y="21" width="2" height="3"/><rect x="61" y="44" width="2" height="3"/><rect x="67" y="44" width="2" height="3"/><rect x="73" y="44" width="2" height="3"/><rect x="79" y="44" width="2" height="3"/><rect x="85" y="44" width="2" height="3"/><rect x="91" y="44" width="2" height="3"/></g>
    <path d="M62 38 Q68 26 74 34 T86 32 T94 30" fill="none" stroke="currentColor" stroke-width="2"/>
    <rect x="106" y="28" width="12" height="9" rx="1.5" fill="#1b1e24"/><rect x="124" y="28" width="14" height="14" rx="1.5" fill="#d0d4da"/>
    <rect x="144" y="18" width="8" height="38" rx="1" fill="#b8bdc5"/><circle cx="148" cy="28" r="2.4" fill="#22262d"/><circle cx="148" cy="38" r="2.4" fill="#22262d"/><circle cx="148" cy="48" r="2.4" fill="currentColor"/>
    <path d="M148 56 C160 66 172 66 180 60" stroke="currentColor" stroke-width="2.2" fill="none"/>
    <rect x="170" y="44" width="22" height="34" rx="4" fill="#2a2f37"/><circle cx="181" cy="56" r="6" fill="#1b1e24"/><circle cx="181" cy="56" r="2.4" fill="currentColor"/><circle cx="181" cy="70" r="3.4" fill="#1b1e24"/>`),
  // a large console with a tall cartridge in its top, a stick and four buttons
  aes: S(`
    <rect x="18" y="56" width="118" height="46" rx="5" fill="#1f2228"/><rect x="18" y="90" width="118" height="12" rx="5" fill="#15171c"/>
    <path d="M18 66 H136" stroke="currentColor" stroke-width="2.4"/>
    <rect x="44" y="52" width="66" height="8" rx="2" fill="#121418"/>
    <rect x="48" y="10" width="58" height="46" rx="3" fill="#2c3038"/><rect x="48" y="10" width="58" height="6" rx="2" fill="#3c414b"/>
    <rect x="54" y="20" width="46" height="28" rx="2" fill="currentColor"/>
    <path d="M58 40 L66 26 L74 40 L82 26 L90 40 L96 30" fill="none" stroke="#fff" stroke-width="2" opacity=".85"/>
    <g fill="#3a3f48"><rect x="26" y="74" width="16" height="4" rx="2"/><rect x="26" y="81" width="16" height="4" rx="2"/></g>
    <circle cx="122" cy="78" r="4" fill="currentColor"/><rect x="88" y="76" width="22" height="5" rx="2.5" fill="#3a3f48"/>
    <path d="M136 84 C146 84 146 94 152 94" stroke="#1f2228" stroke-width="2.4" fill="none"/>
    <rect x="146" y="82" width="50" height="24" rx="5" fill="#2a2e35"/><rect x="146" y="96" width="50" height="10" rx="5" fill="#1f2228"/>
    <rect x="157" y="72" width="3" height="16" rx="1.5" fill="#8e95a0"/><circle cx="158.5" cy="71" r="5" fill="#d9483b"/>
    <g><circle cx="172" cy="91" r="3" fill="#e0c24a"/><circle cx="179" cy="88" r="3" fill="#4ab0e0"/><circle cx="186" cy="88" r="3" fill="#6ad16a"/><circle cx="191" cy="92" r="3" fill="currentColor"/></g>`),
  // a desktop of two slim towers joined by a handle at the top (floppy slots, a power light), a monitor and a keyboard
  x68k: S(`
    <rect x="116" y="10" width="62" height="58" rx="5" fill="#2b2f36"/><rect x="122" y="16" width="50" height="38" rx="3" fill="#14171c"/><rect x="122" y="16" width="50" height="38" rx="3" fill="currentColor" opacity=".12"/>
    <path d="M126 38 Q131 24 136 36 T146 34 Q150 26 154 36 T166 32" fill="none" stroke="currentColor" stroke-width="2"/>
    <rect x="140" y="68" width="14" height="6" fill="#22262c"/>
    <path d="M30 14 H92" stroke="#3a3f48" stroke-width="5" stroke-linecap="round"/>
    <rect x="22" y="18" width="34" height="84" rx="4" fill="#2a2e35"/><rect x="66" y="18" width="34" height="84" rx="4" fill="#2a2e35"/>
    <rect x="22" y="18" width="34" height="5" rx="2" fill="#3a3f48"/><rect x="66" y="18" width="34" height="5" rx="2" fill="#3a3f48"/>
    <g fill="#14171c"><rect x="28" y="34" width="22" height="4" rx="1"/><rect x="28" y="44" width="22" height="4" rx="1"/><rect x="72" y="34" width="22" height="4" rx="1"/><rect x="72" y="44" width="22" height="4" rx="1"/></g>
    <rect x="36" y="35" width="6" height="1.6" fill="currentColor"/><rect x="80" y="45" width="6" height="1.6" fill="currentColor" opacity=".5"/>
    <g fill="#3a3f48"><rect x="28" y="62" width="22" height="1.6"/><rect x="28" y="66" width="22" height="1.6"/><rect x="28" y="70" width="22" height="1.6"/><rect x="72" y="62" width="22" height="1.6"/><rect x="72" y="66" width="22" height="1.6"/><rect x="72" y="70" width="22" height="1.6"/></g>
    <circle cx="39" cy="92" r="2.4" fill="currentColor"/><circle cx="83" cy="92" r="2" fill="#5a606b"/>
    <path d="M108 96 L114 88 H186 L192 96 V106 H108Z" fill="#2f333a"/>
    <g fill="#4a505b"><rect x="118" y="92" width="64" height="2.2" rx="1"/><rect x="116" y="96" width="70" height="2.2" rx="1"/><rect x="130" y="100" width="40" height="2" rx="1"/></g>`),
  // a home computer in one wedge (the keyboard is the machine), a row of function keys at the side, a stick and a cassette deck
  c64: S(`
    <path d="M16 70 L28 42 H172 L184 70 V96 Q184 102 178 102 H22 Q16 102 16 96Z" fill="#b9ad97"/>
    <path d="M16 90 H184 V96 Q184 102 178 102 H22 Q16 102 16 96Z" fill="#8f8572"/>
    <path d="M28 42 H172 L174 47 H26Z" fill="#cfc4ae"/>
    <rect x="30" y="50" width="122" height="34" rx="2" fill="#4a4237"/>
    <g fill="#6b6152"><rect x="33" y="53" width="8" height="6" rx="1"/><rect x="43" y="53" width="8" height="6" rx="1"/><rect x="53" y="53" width="8" height="6" rx="1"/><rect x="63" y="53" width="8" height="6" rx="1"/><rect x="73" y="53" width="8" height="6" rx="1"/><rect x="83" y="53" width="8" height="6" rx="1"/><rect x="93" y="53" width="8" height="6" rx="1"/><rect x="103" y="53" width="8" height="6" rx="1"/><rect x="113" y="53" width="8" height="6" rx="1"/><rect x="123" y="53" width="8" height="6" rx="1"/><rect x="133" y="53" width="8" height="6" rx="1"/><rect x="143" y="53" width="6" height="6" rx="1"/>
    <rect x="36" y="61" width="8" height="6" rx="1"/><rect x="46" y="61" width="8" height="6" rx="1"/><rect x="56" y="61" width="8" height="6" rx="1"/><rect x="66" y="61" width="8" height="6" rx="1"/><rect x="76" y="61" width="8" height="6" rx="1"/><rect x="86" y="61" width="8" height="6" rx="1"/><rect x="96" y="61" width="8" height="6" rx="1"/><rect x="106" y="61" width="8" height="6" rx="1"/><rect x="116" y="61" width="8" height="6" rx="1"/><rect x="126" y="61" width="8" height="6" rx="1"/><rect x="136" y="61" width="12" height="6" rx="1"/>
    <rect x="39" y="69" width="8" height="6" rx="1"/><rect x="49" y="69" width="8" height="6" rx="1"/><rect x="59" y="69" width="8" height="6" rx="1"/><rect x="69" y="69" width="8" height="6" rx="1"/><rect x="79" y="69" width="8" height="6" rx="1"/><rect x="89" y="69" width="8" height="6" rx="1"/><rect x="99" y="69" width="8" height="6" rx="1"/><rect x="109" y="69" width="8" height="6" rx="1"/><rect x="119" y="69" width="8" height="6" rx="1"/><rect x="129" y="69" width="19" height="6" rx="1"/>
    <rect x="56" y="77" width="64" height="5" rx="1"/></g>
    <g fill="currentColor"><rect x="158" y="52" width="10" height="6" rx="1"/><rect x="158" y="60" width="10" height="6" rx="1" opacity=".8"/><rect x="158" y="68" width="10" height="6" rx="1" opacity=".6"/><rect x="158" y="76" width="10" height="6" rx="1" opacity=".4"/></g>
    <circle cx="28" cy="80" r="2.2" fill="currentColor"/>
    <path d="M184 86 C192 86 194 76 190 70" stroke="#4a4237" stroke-width="2" fill="none"/>
    <rect x="180" y="58" width="16" height="14" rx="3" fill="#2a2620"/><rect x="186" y="40" width="4" height="20" rx="2" fill="#8e95a0"/><circle cx="188" cy="39" r="4.4" fill="#2a2620"/><circle cx="183" cy="60" r="2" fill="#d9483b"/>
    <rect x="4" y="22" width="40" height="18" rx="3" fill="#3a3f48"/><rect x="9" y="26" width="30" height="9" rx="2" fill="#14171c"/><circle cx="17" cy="30.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="31" cy="30.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.4"/>`),
  // a rounded grey console with a cartridge in its top slot and two slide switches, and a rounded pad with four buttons in a diamond
  sfc: S(`
    <path d="M18 64 Q18 54 30 54 H132 Q144 54 144 64 V94 Q144 102 134 102 H28 Q18 102 18 94Z" fill="#c9cbd0"/>
    <path d="M18 86 H144 V94 Q144 102 134 102 H28 Q18 102 18 94Z" fill="#a7aab1"/>
    <rect x="44" y="50" width="70" height="14" rx="5" fill="#b3b6bd"/><rect x="50" y="55" width="58" height="4" rx="2" fill="#7e828b"/>
    <rect x="52" y="20" width="54" height="36" rx="4" fill="#8e929b"/><rect x="52" y="20" width="54" height="5" rx="3" fill="#a5a9b1"/>
    <rect x="58" y="27" width="42" height="22" rx="2" fill="currentColor"/>
    <rect x="62" y="31" width="34" height="3" fill="#fff" opacity=".8"/><rect x="62" y="37" width="22" height="3" fill="#fff" opacity=".55"/><rect x="62" y="43" width="28" height="3" fill="#fff" opacity=".4"/>
    <rect x="26" y="70" width="16" height="6" rx="3" fill="#8e929b"/><rect x="27" y="71" width="7" height="4" rx="2" fill="#5d6169"/>
    <rect x="120" y="70" width="16" height="6" rx="3" fill="#8e929b"/><rect x="128" y="71" width="7" height="4" rx="2" fill="#5d6169"/>
    <circle cx="34" cy="92" r="2.2" fill="currentColor"/><g fill="#8e929b"><rect x="60" y="90" width="14" height="4" rx="2"/><rect x="88" y="90" width="14" height="4" rx="2"/></g>
    <path d="M144 88 C152 88 150 96 156 96" stroke="#a7aab1" stroke-width="2" fill="none"/>
    <path d="M154 88 Q154 80 164 80 H184 Q196 80 196 92 Q196 106 184 106 H166 Q154 106 154 96Z" fill="#c9cbd0"/>
    <rect x="160" y="79" width="10" height="3" rx="1.5" fill="#a7aab1"/><rect x="180" y="79" width="10" height="3" rx="1.5" fill="#a7aab1"/>
    <path d="M159 91h3.2v-3.2h3.2v3.2h3.2v3.2h-3.2v3.2h-3.2v-3.2h-3.2z" fill="#5d6169"/>
    <circle cx="186" cy="86.5" r="2.4" fill="currentColor"/><circle cx="191" cy="92" r="2.4" fill="currentColor" opacity=".85"/><circle cx="181" cy="92" r="2.4" fill="currentColor" opacity=".7"/><circle cx="186" cy="97.5" r="2.4" fill="currentColor" opacity=".55"/>`),
  // a home computer with the keyboard built in, flat and wide (a floppy slot in its right side), a monitor showing four
  // columns of notes (a pattern), and a two-button mouse
  amiga: S(`
    <rect x="56" y="6" width="88" height="56" rx="5" fill="#d8d6ce"/><rect x="63" y="12" width="74" height="42" rx="3" fill="#14171c"/>
    <rect x="63" y="12" width="74" height="42" rx="3" fill="currentColor" opacity=".12"/>
    <g fill="currentColor"><rect x="67" y="16" width="14" height="2.2"/><rect x="85" y="16" width="14" height="2.2" opacity=".6"/><rect x="103" y="16" width="14" height="2.2"/><rect x="121" y="16" width="12" height="2.2" opacity=".5"/>
    <rect x="67" y="22" width="10" height="2.2" opacity=".5"/><rect x="103" y="22" width="14" height="2.2" opacity=".7"/>
    <rect x="67" y="28" width="14" height="2.2"/><rect x="85" y="28" width="14" height="2.2"/><rect x="121" y="28" width="12" height="2.2" opacity=".8"/>
    <rect x="85" y="34" width="12" height="2.2" opacity=".5"/><rect x="103" y="34" width="14" height="2.2"/>
    <rect x="67" y="40" width="14" height="2.2" opacity=".7"/><rect x="85" y="40" width="14" height="2.2"/><rect x="121" y="40" width="12" height="2.2"/>
    <rect x="103" y="46" width="14" height="2.2" opacity=".6"/></g>
    <rect x="64" y="27.4" width="72" height="3.4" fill="#fff" opacity=".12"/>
    <rect x="88" y="62" width="24" height="6" fill="#b9b7af"/><rect x="78" y="67" width="44" height="4" rx="2" fill="#c8c6be"/>
    <path d="M14 82 L20 72 H168 L174 82 V98 Q174 104 168 104 H20 Q14 104 14 98Z" fill="#dedcd4"/>
    <path d="M14 96 H174 V98 Q174 104 168 104 H20 Q14 104 14 98Z" fill="#bdbbb3"/>
    <rect x="22" y="76" width="124" height="18" rx="1.5" fill="#bfbdb5"/>
    <g fill="#efeee8"><rect x="24" y="78" width="6" height="3.6" rx=".8"/><rect x="31.5" y="78" width="6" height="3.6" rx=".8"/><rect x="39" y="78" width="6" height="3.6" rx=".8"/><rect x="46.5" y="78" width="6" height="3.6" rx=".8"/><rect x="54" y="78" width="6" height="3.6" rx=".8"/><rect x="64" y="78" width="6" height="3.6" rx=".8"/><rect x="71.5" y="78" width="6" height="3.6" rx=".8"/><rect x="79" y="78" width="6" height="3.6" rx=".8"/><rect x="86.5" y="78" width="6" height="3.6" rx=".8"/><rect x="94" y="78" width="6" height="3.6" rx=".8"/>
    <rect x="24" y="83" width="120" height="3.6" rx=".8" opacity=".9"/><rect x="26" y="88" width="116" height="3.6" rx=".8" opacity=".8"/></g>
    <rect x="152" y="80" width="16" height="2.4" rx="1" fill="#6f6d66"/><rect x="160" y="84" width="6" height="2" rx="1" fill="currentColor"/>
    <circle cx="152" cy="92" r="1.8" fill="currentColor"/><circle cx="158" cy="92" r="1.8" fill="#8e8c85"/>
    <path d="M174 90 C184 90 184 80 186 76" stroke="#8e8c85" stroke-width="1.8" fill="none"/>
    <path d="M178 82 Q178 74 186 74 Q194 74 194 82 V92 Q194 100 186 100 Q178 100 178 92Z" fill="#dedcd4"/>
    <path d="M178 82 Q178 74 186 74 V84 H178Z" fill="#c8c6be"/><path d="M186 74 Q194 74 194 82 V84 H186Z" fill="currentColor" opacity=".85"/>`),
  // an arcade board in its frame (the sound section: two round-cornered chips and a wave chip), and on it the metal box
  // the games were loaded from: a cassette in its slot, the heater's vents, a lamp that shows it warming up
  bubble: S(`
    <rect x="14" y="70" width="172" height="32" rx="3" fill="#2f5a3c"/><rect x="14" y="96" width="172" height="6" rx="2" fill="#244a30"/>
    <g fill="#c7a64a"><rect x="20" y="98" width="3" height="4"/><rect x="26" y="98" width="3" height="4"/><rect x="32" y="98" width="3" height="4"/><rect x="38" y="98" width="3" height="4"/><rect x="44" y="98" width="3" height="4"/><rect x="50" y="98" width="3" height="4"/><rect x="56" y="98" width="3" height="4"/><rect x="62" y="98" width="3" height="4"/></g>
    <g fill="#16181c"><rect x="24" y="76" width="26" height="10" rx="1.5"/><rect x="56" y="76" width="26" height="10" rx="1.5"/><rect x="88" y="78" width="16" height="8" rx="1.5"/></g>
    <g fill="#8e95a0"><rect x="27" y="74" width="2" height="2"/><rect x="32" y="74" width="2" height="2"/><rect x="37" y="74" width="2" height="2"/><rect x="42" y="74" width="2" height="2"/><rect x="59" y="74" width="2" height="2"/><rect x="64" y="74" width="2" height="2"/><rect x="69" y="74" width="2" height="2"/><rect x="74" y="74" width="2" height="2"/></g>
    <rect x="88" y="78" width="16" height="8" rx="1.5" fill="currentColor" opacity=".35"/>
    <polyline points="112,86 116,78 120,86 124,78 128,86" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <rect x="40" y="14" width="124" height="58" rx="4" fill="#9aa0a8"/><rect x="40" y="14" width="124" height="7" rx="3" fill="#b3b9c1"/>
    <rect x="40" y="62" width="124" height="10" rx="2" fill="#80868e"/>
    <g fill="#6d737b"><rect x="50" y="28" width="40" height="2.4" rx="1"/><rect x="50" y="33" width="40" height="2.4" rx="1"/><rect x="50" y="38" width="40" height="2.4" rx="1"/><rect x="50" y="43" width="40" height="2.4" rx="1"/><rect x="50" y="48" width="40" height="2.4" rx="1"/></g>
    <rect x="100" y="26" width="56" height="30" rx="3" fill="#3a3f48"/><rect x="104" y="30" width="48" height="20" rx="2" fill="#22262c"/>
    <rect x="108" y="34" width="40" height="12" rx="1.5" fill="currentColor"/><rect x="112" y="38" width="22" height="2.4" fill="#fff" opacity=".75"/><rect x="112" y="42" width="14" height="2" fill="#fff" opacity=".5"/>
    <circle cx="56" cy="66" r="2.6" fill="currentColor"/><circle cx="64" cy="66" r="2.6" fill="#5b6068"/>`),
  // a 32-bit disc console, flat and grey: the round lid of its disc drive on top (a disc showing through), the open, power
  // and reset buttons, two controller ports in front; and a pad with its two grips
  ps1: S(`
    <path d="M18 34 Q18 26 26 26 H136 Q144 26 144 34 V84 Q144 92 136 92 H26 Q18 92 18 84Z" fill="#c9ccd2"/>
    <path d="M18 78 H144 V84 Q144 92 136 92 H26 Q18 92 18 84Z" fill="#aeb2b9"/>
    <circle cx="66" cy="54" r="23" fill="#b9bcc3"/><circle cx="66" cy="54" r="20" fill="#d6d9de"/>
    <circle cx="66" cy="54" r="15" fill="currentColor" opacity=".22"/><circle cx="66" cy="54" r="15" fill="none" stroke="#9fa3aa" stroke-width="1"/>
    <path d="M56 44 A14 14 0 0 1 76 44" stroke="#fff" stroke-width="2" fill="none" opacity=".55"/><circle cx="66" cy="54" r="4" fill="#9fa3aa"/>
    <circle cx="110" cy="42" r="5.2" fill="#a2a6ad"/><circle cx="110" cy="42" r="3.6" fill="#d6d9de"/>
    <circle cx="124" cy="62" r="4.2" fill="#a2a6ad"/><circle cx="124" cy="62" r="2.8" fill="currentColor"/>
    <circle cx="110" cy="62" r="4.2" fill="#a2a6ad"/><circle cx="110" cy="62" r="2.8" fill="#d6d9de"/>
    <rect x="34" y="82" width="22" height="6" rx="2" fill="#7f838a"/><rect x="62" y="82" width="22" height="6" rx="2" fill="#7f838a"/>
    <rect x="98" y="82" width="10" height="4" rx="1.5" fill="#8c9097"/><rect x="112" y="82" width="10" height="4" rx="1.5" fill="#8c9097"/>
    <path d="M84 88 C96 100 140 96 150 88" stroke="#8c9097" stroke-width="1.8" fill="none"/>
    <path d="M150 80 Q150 72 158 72 H180 Q188 72 188 80 L192 100 Q193 108 186 108 Q180 108 178 100 L176 94 H162 L160 100 Q158 108 152 108 Q145 108 146 100Z" fill="#c9ccd2"/>
    <path d="M158 79 h3 v-3 h3 v3 h3 v3 h-3 v3 h-3 v-3 h-3z" fill="#7f838a"/>
    <g fill="currentColor"><circle cx="181" cy="77.5" r="1.8"/><circle cx="185" cy="81.5" r="1.8" opacity=".85"/><circle cx="177" cy="81.5" r="1.8" opacity=".7"/><circle cx="181" cy="85.5" r="1.8" opacity=".55"/></g>
    <rect x="165" y="86" width="4" height="1.8" rx=".9" fill="#7f838a"/><rect x="171" y="86" width="4" height="1.8" rx=".9" fill="#7f838a"/>`),
  // a stack: three sound modules in a rack, each with its chip and its own colour, cables between them
  multi: S(`
    <rect x="36" y="16" width="128" height="88" rx="6" fill="#2a3039"/><rect x="36" y="16" width="128" height="6" rx="3" fill="#3a414c"/>
    <g fill="#8e95a0"><circle cx="44" cy="30" r="2"/><circle cx="156" cy="30" r="2"/><circle cx="44" cy="96" r="2"/><circle cx="156" cy="96" r="2"/></g>
    <rect x="50" y="26" width="100" height="22" rx="3" fill="#d9dce2"/><rect x="50" y="26" width="6" height="22" rx="2" fill="#ff7a6b"/>
    <rect x="62" y="31" width="22" height="12" rx="1.5" fill="#22272f"/><g fill="#8e95a0"><rect x="66" y="29" width="2" height="2"/><rect x="72" y="29" width="2" height="2"/><rect x="78" y="29" width="2" height="2"/><rect x="66" y="43" width="2" height="2"/><rect x="72" y="43" width="2" height="2"/><rect x="78" y="43" width="2" height="2"/></g>
    <polyline points="92,42 92,32 100,32 100,42 108,42 108,32 116,32 116,42" fill="none" stroke="#ff7a6b" stroke-width="2"/><circle cx="138" cy="37" r="5" fill="#3a404b"/><circle cx="138" cy="37" r="2" fill="#ff7a6b"/>
    <rect x="50" y="52" width="100" height="22" rx="3" fill="#cfd3d8"/><rect x="50" y="52" width="6" height="22" rx="2" fill="#9bd35a"/>
    <rect x="62" y="57" width="22" height="12" rx="1.5" fill="#22272f"/><g fill="#8e95a0"><rect x="66" y="55" width="2" height="2"/><rect x="72" y="55" width="2" height="2"/><rect x="78" y="55" width="2" height="2"/><rect x="66" y="69" width="2" height="2"/><rect x="72" y="69" width="2" height="2"/><rect x="78" y="69" width="2" height="2"/></g>
    <polyline points="92,68 96,58 100,68 104,58 108,68 112,58 116,68" fill="none" stroke="#9bd35a" stroke-width="2"/><circle cx="138" cy="63" r="5" fill="#3a404b"/><circle cx="138" cy="63" r="2" fill="#9bd35a"/>
    <rect x="50" y="78" width="100" height="20" rx="3" fill="#c3c8cf"/><rect x="50" y="78" width="6" height="20" rx="2" fill="#ff6f91"/>
    <rect x="62" y="82" width="22" height="12" rx="1.5" fill="#22272f"/>
    <path d="M92 88 Q96 80 100 88 T108 88 T116 88" fill="none" stroke="#ff6f91" stroke-width="2"/><circle cx="138" cy="88" r="5" fill="#3a404b"/><circle cx="138" cy="88" r="2" fill="currentColor"/>
    <path d="M164 37 C182 37 182 63 164 63" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M164 63 C178 63 178 88 164 88" stroke="currentColor" stroke-width="2.4" fill="none" opacity=".7"/>`),
};
// the wave each one is known for, one period over 0..1 → -1..1, and how many steps its level has (0: smooth)
const WAVE = {
  fc: { f: x => (x < 0.25 ? 1 : -1), q: 0 },
  gb: { f: x => (x < 0.5 ? 4 * x - 1 : 3 - 4 * x), q: 16 },
  pce: { f: x => Math.sin(2 * Math.PI * x), q: 32, steps: 32 },
  msx: { f: x => 0.72 * Math.sin(2 * Math.PI * x) + 0.28 * Math.sin(6 * Math.PI * x), q: 0, steps: 32 },
  md: { f: x => Math.sin(2 * Math.PI * x + 1.1 * Math.sin(2 * Math.PI * x)), q: 512, steps: 64 },
  sms: { f: x => (x < 0.5 ? 1 : -1) * (0.55 + 0.45 * Math.cos(Math.PI * x * 2) ** 2), q: 16, steps: 32 },
  // the OPN family: an FM tone with its feedback edge (PC-88), a brighter two-operator stack (PC-98), a sample's stepped burst (AES)
  pc88: { f: x => Math.sin(2 * Math.PI * x + 0.9 * Math.sin(2 * Math.PI * x + 0.6 * Math.sin(2 * Math.PI * x))), q: 0, steps: 64 },
  pc98: { f: x => Math.sin(2 * Math.PI * x + 1.6 * Math.sin(4 * Math.PI * x)) * 0.9, q: 0, steps: 64 },
  aes: { f: x => Math.exp(-2.2 * x) * Math.sin(2 * Math.PI * 3 * x) * 1.1, q: 16, steps: 48 },
  // the X68K: a bright four-operator tone (two modulators at 1 : 2)
  x68k: { f: x => Math.sin(2 * Math.PI * x + 1.2 * Math.sin(2 * Math.PI * x) + 0.5 * Math.sin(4 * Math.PI * x)) * 0.92, q: 0, steps: 64 },
  // the C64: a pulse through the resonant low pass (the ring at each edge)
  c64: { f: x => { const e = x < 0.5 ? x : x - 0.5, s = x < 0.5 ? 1 : -1; return (s * (1 - Math.exp(-e * 14)) * 0.75 + s * 0.35 * Math.exp(-e * 9) * Math.cos(2 * Math.PI * 5 * e)) * 0.95; }, q: 0, steps: 64 },
  // the PS1: a long recording at 44.1 kHz (a detuned saw ensemble, smooth), its reverb's tail behind it
  ps1: { f: x => (Math.sin(2 * Math.PI * x) * 0.55 + Math.sin(4 * Math.PI * x + 0.3) * 0.25 + Math.sin(6 * Math.PI * x + 0.9) * 0.14 + Math.sin(8 * Math.PI * x + 1.7) * 0.08 + Math.sin(2 * Math.PI * x * 1.01 + 2) * 0.12) * 0.9, q: 0, steps: 96 },
  // the SFC: a sampled tone through the chip's soft interpolation, the echo's faint copy behind it
  sfc: { f: x => (Math.sin(2 * Math.PI * x) * 0.7 + Math.sin(4 * Math.PI * x + 0.6) * 0.22 + Math.sin(6 * Math.PI * x + 1.1) * 0.08) * 0.95, q: 0, steps: 48 },
  // the Amiga: an 8-bit sample of a few dozen bytes a cycle, held step by step (no interpolation)
  amiga: { f: x => (Math.sin(2 * Math.PI * x) * 0.6 + (x < 0.5 ? 0.35 : -0.35) + Math.sin(6 * Math.PI * x) * 0.1) * 0.9, q: 24, steps: 24 },
  // the bubble-memory board: a 4-bit wave of 32 steps (the K005289) over a square
  bubble: { f: x => (Math.sin(2 * Math.PI * x) * 0.55 + (x < 0.5 ? 0.25 : -0.25) + Math.sin(4 * Math.PI * x) * 0.15) * 0.95, q: 16, steps: 32 },
  multi: { f: x => (x < 0.25 ? 0.9 : x < 0.5 ? 0.9 - 7.2 * (x - 0.25) : Math.sin(4 * Math.PI * x) * 0.55), q: 0 },
};
// a path of `per` periods over w × h (stepped where the chip's wave is)
function wavePath(hw, w, h, per) {
  const W = WAVE[hw] || WAVE.fc, n = W.steps || 64, pts = [];
  const y = v => (h / 2 - v * (h / 2 - 3)).toFixed(1);
  const lv = v => (W.q ? Math.round((v + 1) / 2 * (W.q - 1)) / (W.q - 1) * 2 - 1 : v);
  for (let p = 0; p < per; p++) for (let i = 0; i < n; i++) {
    const x0 = (p + i / n) / per * w, x1 = (p + (i + 1) / n) / per * w, v = lv(W.f((i + 0.5) / n));
    pts.push(`${x0.toFixed(1)},${y(v)}`, `${x1.toFixed(1)},${y(v)}`);
  }
  return pts.join(' ');
}
CS.hwArt = hw => ART[hw] || ART.fc;
// a strip with the wave twice its width, for a scrolling loop
CS.hwWave = (hw, w, h) => `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="hwwave" aria-hidden="true"><g class="mv"><polyline points="${wavePath(hw, w * 2, h, 6)}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></g></svg>`;
// a channel kind's little wave glyph (CSS .kg[data-k])
const GLYPH = { pulse: 'sq', vpulse: 'sq', mpulse: 'sq', ay: 'sq', tri: 'tri', noise: 'noi', saw: 'saw', fm: 'fm', fds: 'wav', n163: 'wav', gbwave: 'wav', pcewave: 'wav', sccwave: 'wav', dpcm: 'smp', opllr: 'drm', opnar: 'drm', fm4: 'fm', sn: 'sq', sid: 'saw', brr: 'smp', paula: 'smp', vag: 'smp', kwave: 'wav' };
CS.glyphOf = kind => GLYPH[kind] || 'sq';
// what a card lists: the files it writes (MIDI, WAV and video are everyone's)
CS.HW_FILES = { fc: ['NSF', 'ROM', 'BITBOX', 'FT'], gb: ['VGM'], pce: ['VGM'], msx: ['VGM'], md: ['VGM'], sms: ['VGM'], pc88: ['VGM'], pc98: ['VGM'], aes: ['VGM'], x68k: ['VGM'], c64: ['WAV'], sfc: ['WAV'], amiga: ['WAV'], bubble: ['WAV'], ps1: ['WAV'], multi: ['VGM'] };
})(typeof globalThis !== 'undefined' ? globalThis : this);

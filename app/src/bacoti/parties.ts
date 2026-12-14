// Parties SVG de Bacoti (corps, visages, bras, accessoires, styles de musique), reprises de la maquette (maquette/js/bacoti.js).
// Les couleurs et traits sont dans bacoti.css ; les parties sont assemblées par bacoti.ts.
export const PARTIES_SVG = `
  <defs>
    <path id="b-forme-corps" d="M100 36 C140 36 158 68 160 108 C162 150 140 182 100 182 C60 182 38 150 40 108 C42 68 60 36 100 36 Z"/>
    <clipPath id="b-clip-corps"><use href="#b-forme-corps"/></clipPath>

    <!-- corps + ventre (haricot : tête et corps d'un seul bloc) -->
    <g id="b-corps">
      <use href="#b-forme-corps" class="f-ombre"/>
      <g clip-path="url(#b-clip-corps)">
        <use href="#b-forme-corps" class="f-corps" transform="translate(-8 -7)"/>
        <ellipse class="f-ventre" cx="100" cy="158" rx="36" ry="24"/>
        <ellipse class="f-blanc" cx="72" cy="56" rx="9" ry="5" transform="rotate(-35 72 56)" opacity=".55"/>
      </g>
      <use href="#b-forme-corps" class="trait-corps"/>
    </g>

    <g id="b-joues">
      <ellipse class="f-joues" cx="62" cy="120" rx="9" ry="5.5"/>
      <ellipse class="f-joues" cx="138" cy="120" rx="9" ry="5.5"/>
    </g>

    <!-- yeux (centrés sur 0,0 ; posés en 80,94 et 120,94) -->
    <ellipse id="b-oeil-blanc" class="f-oeil t" rx="17" ry="20"/>
    <g id="b-pupille">
      <circle class="f-pupille" r="11"/>
      <circle class="f-blanc" cx="4" cy="-5" r="4"/>
      <circle class="f-blanc" cx="-4" cy="5" r="2"/>
    </g>
    <g id="b-pupille-petite">
      <circle class="f-pupille" r="5.5"/>
      <circle class="f-blanc" cx="2" cy="-2" r="1.8"/>
    </g>
    <g id="b-pupille-etoile">
      <circle class="f-pupille" r="12.5"/>
      <path class="f-blanc" d="M3 -12 Q4.2 -6.2 9 -5 Q4.2 -3.8 3 2 Q1.8 -3.8 -3 -5 Q1.8 -6.2 3 -12 Z"/>
      <circle class="f-blanc" cx="-5" cy="6" r="2.2"/>
    </g>
    <path id="b-oeil-heureux" class="trait-ligne" d="M-13 5 Q0 -12 13 5"/>
    <path id="b-oeil-dort" class="trait-ligne" d="M-13 -2 Q0 10 13 -2"/>

    <!-- sourcils (gauche ; le droit est le miroir) -->
    <path id="b-sourcil-determine" class="trait-ligne" d="M64 64 L94 76"/>
    <path id="b-sourcil-inquiet" class="trait-ligne" d="M66 64 L90 57"/>
    <path id="b-sourcil-leve" class="trait-ligne" d="M64 62 Q78 48 94 56"/>
    <path id="b-sourcil-motive" class="trait-ligne" d="M66 64 Q79 56 93 65"/>

    <!-- bouches (centrées sur x = 100) -->
    <path id="b-bouche-sourire" class="trait-ligne" d="M88 124 Q100 136 112 124"/>
    <path id="b-bouche-neutre" class="trait-ligne" d="M91 126 Q100 132 109 126"/>
    <g id="b-bouche-grand">
      <path class="f-bouche" d="M84 121 Q100 124 116 121 Q114 142 100 142 Q86 142 84 121 Z"/>
      <path class="f-langue" d="M91 136 Q100 129 109 136 Q106 141 100 141 Q94 141 91 136 Z"/>
      <path class="t" fill="none" d="M84 121 Q100 124 116 121 Q114 142 100 142 Q86 142 84 121 Z"/>
    </g>
    <g id="b-bouche-ouverte">
      <ellipse class="f-bouche" cx="100" cy="129" rx="8" ry="9"/>
      <ellipse class="f-langue" cx="100" cy="134" rx="5" ry="3"/>
      <ellipse class="t" fill="none" cx="100" cy="129" rx="8" ry="9"/>
    </g>
    <ellipse id="b-bouche-o" class="f-bouche t" cx="100" cy="129" rx="5" ry="5.5"/>
    <ellipse id="b-bouche-chut" class="f-bouche t" cx="95" cy="128" rx="4" ry="4.5"/>
    <path id="b-bouche-oups" class="trait-ligne" d="M86 128 q3.5 -5 7 0 t7 0 t7 0 t7 0"/>
    <path id="b-bouche-hmm" class="trait-ligne" d="M91 129 Q98 125 109 127"/>
    <g id="b-bouche-dents">
      <path class="f-blanc t" d="M86 122 H114 Q114 137 100 137 Q86 137 86 122 Z"/>
      <path class="t-fin" fill="none" d="M87 128.5 H113 M100 122 V137"/>
    </g>

    <!-- casque audio autour du cou -->
    <g id="b-casque">
      <path class="casque-arceau-t" d="M60 140 Q100 168 140 140"/>
      <path class="casque-arceau" d="M60 140 Q100 168 140 140"/>
      <rect class="f-casque t" x="50" y="129" width="16" height="24" rx="7"/>
      <rect class="f-casque t" x="134" y="129" width="16" height="24" rx="7"/>
      <rect class="f-casque-fonce" x="55" y="134" width="6" height="14" rx="3"/>
      <rect class="f-casque-fonce" x="139" y="134" width="6" height="14" rx="3"/>
    </g>

    <!-- mains (centrées sur 0,0) -->
    <circle id="b-main" class="f-corps t" r="9"/>
    <g id="b-main-ouverte">
      <circle class="f-corps t" cx="-7" cy="-8" r="4"/>
      <circle class="f-corps t" cx="0" cy="-11" r="4"/>
      <circle class="f-corps t" cx="7" cy="-8" r="4"/>
      <circle class="f-corps t" r="9.5"/>
    </g>
    <g id="b-main-pouce">
      <rect class="f-corps t" x="-4" y="-21" width="8" height="16" rx="4"/>
      <circle class="f-corps t" r="9"/>
    </g>
    <g id="b-main-index">
      <rect class="f-corps t" x="-23" y="-4" width="18" height="8" rx="4"/>
      <circle class="f-corps t" r="9"/>
    </g>

    <!-- bras gauche, une pose par groupe (épaule en 46,122) -->
    <g id="b-bras-bas"><path class="bras-t" d="M46 122 Q30 134 28 150"/><path class="bras-c" d="M46 122 Q30 134 28 150"/><use href="#b-main" x="28" y="154"/></g>
    <g id="b-bras-leve"><path class="bras-t" d="M46 122 Q26 112 24 86"/><path class="bras-c" d="M46 122 Q26 112 24 86"/><use href="#b-main-ouverte" x="24" y="80"/></g>
    <g id="b-bras-coucou"><path class="bras-t" d="M46 122 Q22 116 20 92"/><path class="bras-c" d="M46 122 Q22 116 20 92"/><use href="#b-main-ouverte" transform="translate(19 86) rotate(-18)"/></g>
    <g id="b-bras-montre"><path class="bras-t" d="M46 122 Q34 116 22 112"/><path class="bras-c" d="M46 122 Q34 116 22 112"/><use href="#b-main-index" x="18" y="111"/></g>
    <g id="b-bras-menton"><path class="bras-t" d="M46 122 Q54 154 84 146"/><path class="bras-c" d="M46 122 Q54 154 84 146"/><use href="#b-main" x="90" y="143"/></g>
    <g id="b-bras-pouce"><path class="bras-t" d="M46 122 Q26 134 28 112"/><path class="bras-c" d="M46 122 Q26 134 28 112"/><use href="#b-main-pouce" x="28" y="107"/></g>
    <g id="b-bras-poing"><path class="bras-t" d="M46 122 Q24 132 30 106"/><path class="bras-c" d="M46 122 Q24 132 30 106"/><use href="#b-main" x="31" y="101"/></g>
    <g id="b-bras-oreille"><path class="bras-t" d="M46 122 Q20 116 28 96"/><path class="bras-c" d="M46 122 Q20 116 28 96"/><use href="#b-main-ouverte" transform="translate(32 90) rotate(25)"/></g>
    <g id="b-bras-bouche"><path class="bras-t" d="M46 122 Q54 150 72 138"/><path class="bras-c" d="M46 122 Q54 150 72 138"/><use href="#b-main-ouverte" transform="translate(79 131) rotate(28)"/></g>
    <g id="b-bras-tient"><path class="bras-t" d="M46 122 Q42 152 68 156"/><path class="bras-c" d="M46 122 Q42 152 68 156"/><use href="#b-main" x="73" y="156"/></g>
    <g id="b-bras-tete"><path class="bras-t" d="M46 122 Q16 102 42 74"/><path class="bras-c" d="M46 122 Q16 102 42 74"/><use href="#b-main" x="46" y="68"/></g>
    <g id="b-bras-hanche"><path class="bras-t" d="M46 122 Q22 140 42 158"/><path class="bras-c" d="M46 122 Q22 140 42 158"/><use href="#b-main" x="46" y="160"/></g>
    <g id="b-bras-gratte"><path class="bras-t" d="M46 122 Q48 160 74 160"/><path class="bras-c" d="M46 122 Q48 160 74 160"/><use href="#b-main" x="80" y="158"/></g>

    <!-- baskets montantes (gauche, pointe vers l'extérieur ; origine = cheville) -->
    <g id="b-basket">
      <path class="f-basket t" d="M-10 -4 H10 V14 Q12 16 12 20 V22 H-22 Q-27 22 -27 17 Q-27 10 -12 9 Z"/>
      <path class="f-semelle t" d="M-28 20 H14 V25 Q14 28 11 28 H-25 Q-28 28 -28 25 Z"/>
      <rect class="f-semelle t" x="-12" y="-8" width="24" height="7" rx="3.5"/>
      <path class="lacet" d="M-6 4 H5 M-6 9.5 H3"/>
    </g>
    <!-- jambes (gauche) : un peu longues, musclées -->
    <g id="b-jambe-debout"><path class="jambe-t" d="M86 168 Q80 194 82 212"/><path class="jambe-c" d="M86 168 Q80 194 82 212"/><use href="#b-basket" transform="translate(82 212)"/></g>
    <g id="b-jambe-saut"><path class="jambe-t" d="M86 168 Q66 182 70 200"/><path class="jambe-c" d="M86 168 Q66 182 70 200"/><use href="#b-basket" transform="translate(70 200) rotate(28)"/></g>
    <!-- petites pattes du milieu (gauche) -->
    <g id="b-patte-milieu"><path class="patte-t" d="M52 160 Q42 168 38 176"/><path class="patte-c" d="M52 160 Q42 168 38 176"/><circle class="f-corps t" cx="37" cy="178" r="4.5"/></g>

    <!-- antennes (gauche ; origine = base sur la tête) -->
    <g id="b-antenne-dressee"><path class="ant-t" d="M0 0 C-2 -14 -12 -24 -20 -34"/><path class="ant-c" d="M0 0 C-2 -14 -12 -24 -20 -34"/><circle class="f-boule t" cx="-20" cy="-36" r="7"/></g>
    <g id="b-antenne-tombante"><path class="ant-t" d="M0 0 C-6 -12 -22 -16 -32 -8"/><path class="ant-c" d="M0 0 C-6 -12 -22 -16 -32 -8"/><circle class="f-boule t" cx="-34" cy="-6" r="7"/></g>
    <g id="b-antenne-tordue"><path class="ant-t" d="M0 0 L-8 -10 L1 -19 L-10 -32"/><path class="ant-c" d="M0 0 L-8 -10 L1 -19 L-10 -32"/><circle class="f-boule t" cx="-11" cy="-35" r="7"/></g>
    <g id="b-antenne-question"><path class="ant-t" d="M0 0 C0 -12 -4 -22 4 -32 C12 -42 30 -38 30 -26 C30 -16 20 -14 18 -20"/><path class="ant-c" d="M0 0 C0 -12 -4 -22 4 -32 C12 -42 30 -38 30 -26 C30 -16 20 -14 18 -20"/><circle class="f-boule t" cx="17" cy="-21" r="6"/></g>
    <g id="b-flamme">
      <path class="f-flamme t" d="M0 6 C-12 6 -15 -6 -9 -14 C-7 -9 -4 -9 -3 -11 C-5 -20 0 -27 5 -31 C4 -22 13 -18 12 -5 C11 3 6 6 0 6 Z"/>
      <path class="f-flamme-coeur" d="M0 3 C-6 3 -7 -2 -4 -7 C-3 -4 -1 -4 0 -6 C0 -12 3 -15 5 -17 C5 -11 8 -8 7 -2 C6 1 3 3 0 3 Z"/>
    </g>
    <g id="b-antenne-feu"><path class="ant-t" d="M0 0 C-2 -14 -12 -24 -20 -34"/><path class="ant-c" d="M0 0 C-2 -14 -12 -24 -20 -34"/><circle class="f-boule t" cx="-20" cy="-36" r="7"/><use href="#b-flamme" transform="translate(-20 -36) scale(1.15)"/></g>

    <!-- accessoires et effets -->
    <ellipse id="b-ombre-sol" class="f-ombre-sol" cx="100" cy="241" rx="48" ry="6"/>
    <g id="b-note"><path class="trait-ligne fin" d="M6 -1 V-24 Q15 -20 14 -9"/><ellipse class="f-note t" cx="0" cy="0" rx="7.5" ry="5.5" transform="rotate(-20)"/></g>
    <path id="b-etincelle" class="f-etincelle t-fin" d="M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10 Z"/>
    <g id="b-mouvement"><path class="trait-ligne fin" d="M-4 -9 Q-10 0 -4 9"/><path class="trait-ligne fin" d="M-13 -14 Q-22 0 -13 14"/></g>
    <path id="b-goutte" class="f-goutte t-fin" d="M0 -10 Q8 1 4.5 5.5 Q0 9 -4.5 5.5 Q-8 1 0 -10 Z"/>
    <g id="b-vapeur">
      <circle class="vapeur-t" cx="0" cy="0" r="8"/><circle class="vapeur-t" cx="10" cy="-6" r="9"/><circle class="vapeur-t" cx="20" cy="1" r="7"/>
      <circle class="vapeur-c" cx="0" cy="0" r="8"/><circle class="vapeur-c" cx="10" cy="-6" r="9"/><circle class="vapeur-c" cx="20" cy="1" r="7"/>
    </g>
    <polygon id="b-etoile5" points="0,-24 6.47,-8.9 22.83,-7.42 10.46,3.4 14.11,19.42 0,11 -14.11,19.42 -10.46,3.4 -22.83,-7.42 -6.47,-8.9"/>
    <g id="b-lunettes">
      <path class="trait-ligne" d="M93 90 Q100 85 107 90"/>
      <g transform="translate(80 94) scale(.9)"><use href="#b-etoile5" class="lunette-contour"/><use href="#b-etoile5" class="lunette-verre"/><path class="reflet" d="M-12 -4 L-4 -12"/></g>
      <g transform="translate(120 94) scale(.9)"><use href="#b-etoile5" class="lunette-contour"/><use href="#b-etoile5" class="lunette-verre"/><path class="reflet" d="M-12 -4 L-4 -12"/></g>
    </g>
    <g id="b-guitare">
      <g transform="translate(86 158) rotate(-32)">
        <rect class="f-manche t" x="18" y="-4" width="74" height="8" rx="2"/>
        <path class="f-guitare t" d="M88 -8 H104 Q109 -8 109 -3 V3 Q109 8 104 8 H88 Z"/>
        <path class="f-guitare t" d="M-26 0 C-26 -18 -10 -20 -4 -13 C2 -20 26 -20 26 -2 C26 16 4 20 -4 13 C-10 20 -26 18 -26 0 Z"/>
        <ellipse class="f-blanc" cx="3" cy="5" rx="10" ry="6"/>
        <rect class="f-trait" x="-15" y="-6" width="4" height="12" rx="1"/>
        <path class="corde" d="M-13 -2 H100 M-13 2 H100"/>
      </g>
    </g>
    <g id="b-appareil">
      <rect class="f-photo t" x="84" y="132" width="16" height="10" rx="3"/>
      <rect class="f-photo t" x="74" y="138" width="52" height="34" rx="8"/>
      <circle class="f-objectif t" cx="100" cy="155" r="12"/>
      <circle class="f-pupille" cx="100" cy="155" r="5.5"/>
      <circle class="f-blanc" cx="103" cy="152" r="2"/>
      <rect class="f-etincelle t-fin" x="111" y="142" width="9" height="5" rx="1.5"/>
    </g>
    <g id="b-coti">
      <circle class="f-coti t" cx="100" cy="154" r="25"/>
      <circle class="coti-grave" cx="100" cy="154" r="18.5"/>
      <path class="coti-grave" d="M100 144 C106 144 109 149 109 155 C109 161 105 165 100 165 C95 165 91 161 91 155 C91 149 94 144 100 144 Z M97 145 L94 139 M103 145 L106 139"/>
      <circle class="f-coti-fonce" cx="96.5" cy="152" r="2"/><circle class="f-coti-fonce" cx="103.5" cy="152" r="2"/>
      <path class="reflet" d="M83 143 Q89 134 99 133"/>
    </g>
    <g id="b-diplome">
      <rect class="f-diplome t" x="-24" y="-7" width="48" height="14" rx="7"/>
      <ellipse class="f-diplome t" cx="24" cy="0" rx="4" ry="7"/>
      <rect class="f-ruban t-fin" x="-4" y="-8" width="8" height="16" rx="1"/>
    </g>
    <g id="b-toque">
      <path class="f-toque t" d="M66 46 Q100 34 134 46 L132 62 Q100 52 68 62 Z"/>
      <path class="f-toque t" d="M100 14 L154 30 L100 46 L46 30 Z"/>
      <path class="gland" d="M100 30 Q130 31 146 37 V54"/>
      <rect class="f-gland t-fin" x="142" y="52" width="8" height="12" rx="3"/>
      <circle class="f-gland" cx="100" cy="30" r="3.5"/>
    </g>
    <g id="b-bonnet">
      <path class="f-bonnet t" d="M56 58 Q58 20 104 14 Q150 10 176 40 Q154 34 146 58 Z"/>
      <path class="f-bonnet-bord t" d="M50 70 Q100 46 150 70 L148 56 Q100 34 52 56 Z"/>
      <circle class="f-bonnet-bord t" cx="178" cy="44" r="9"/>
    </g>
    <g id="b-bandeau">
      <path class="f-bandeau t" d="M146 63 L166 55 L164 71 Z"/>
      <path class="f-bandeau t" d="M146 66 L162 80 L151 84 Z"/>
      <path class="f-bandeau t" d="M52 72 Q100 46 148 72 L146 58 Q100 34 54 58 Z"/>
      <path class="bandeau-raie" d="M53 65 Q100 40 147 65"/>
    </g>
    <g id="b-zzz">
      <text class="texte-bd" x="22" y="66" font-size="24">Z</text>
      <text class="texte-bd" x="6" y="42" font-size="18">z</text>
      <text class="texte-bd" x="-4" y="22" font-size="14">z</text>
    </g>
    <text id="b-psst" class="texte-bd" x="-6" y="104" font-size="15">psst</text>
    <!-- ===== Styles de musique (06 § Styles de musique, colonne « Bacoti ») ===== -->
    <clipPath id="b-clip-tam"><path d="M50 64 Q40 14 104 10 Q166 12 152 64 Z"/></clipPath>
    <!-- Électro : lunettes LED (le casque néon = couleurs) -->
    <g id="b-lunettes-led">
      <path class="trait-ligne fin" d="M58 90 L44 84 M142 90 L156 84"/>
      <rect class="f-visiere t" x="56" y="78" width="88" height="30" rx="14"/>
      <path class="led" d="M68 93 H132"/>
    </g>
    <!-- Rock : blouson (sur le corps, ventre visible) ; la guitare reprend b-guitare -->
    <g id="b-blouson">
      <g clip-path="url(#b-clip-corps)">
        <path class="f-blouson" d="M30 116 Q60 132 84 128 L84 200 L30 200 Z"/>
        <path class="f-blouson" d="M170 116 Q140 132 116 128 L116 200 L170 200 Z"/>
        <path class="t-fin" fill="none" d="M84 128 V200 M116 128 V200"/>
        <circle class="f-clou" cx="62" cy="152" r="3"/><circle class="f-clou" cx="138" cy="152" r="3"/>
        <circle class="f-clou" cx="58" cy="166" r="3"/><circle class="f-clou" cx="142" cy="166" r="3"/>
      </g>
      <use href="#b-forme-corps" class="trait-corps"/>
    </g>
    <!-- Metal : cheveux longs accrochés aux antennes, bracelet clouté, signe des cornes -->
    <path id="b-cheveux" class="f-cheveux t" d="M72 2 C54 4 42 22 40 46 C38 66 32 80 24 90 C44 88 54 70 56 50 C58 32 64 16 76 10 Z"/>
    <g id="b-main-cornes">
      <rect class="f-corps t" x="-11" y="-25" width="7" height="19" rx="3.5"/>
      <rect class="f-corps t" x="4" y="-25" width="7" height="19" rx="3.5"/>
      <circle class="f-corps t" r="9.5"/>
    </g>
    <g id="b-bras-cornes"><path class="bras-t" d="M46 122 Q24 132 30 106"/><path class="bras-c" d="M46 122 Q24 132 30 106"/>
      <rect class="f-bracelet t-fin" x="18" y="107" width="22" height="9" rx="3" transform="rotate(-12 29 111)"/>
      <circle class="f-clou" cx="23" cy="112" r="1.8"/><circle class="f-clou" cx="29" cy="111" r="1.8"/><circle class="f-clou" cx="35" cy="110" r="1.8"/>
      <use href="#b-main-cornes" x="31" y="99"/></g>
    <!-- Dub : bonnet, enceinte sur l'épaule -->
    <g id="b-bonnet-dub">
      <path class="f-bonnet-dub t" d="M54 62 Q54 18 100 16 Q146 18 146 62 Z"/>
      <rect class="f-bonnet-revers t" x="50" y="54" width="100" height="16" rx="8"/>
    </g>
    <g id="b-enceinte" transform="rotate(8 166 96)">
      <rect class="f-enceinte t" x="146" y="68" width="40" height="54" rx="6"/>
      <circle class="f-hp-enceinte t-fin" cx="166" cy="82" r="7"/>
      <circle class="f-hp-enceinte t-fin" cx="166" cy="105" r="12"/>
      <circle class="f-pupille" cx="166" cy="105" r="4.5"/>
    </g>
    <!-- Reggae : bonnet tricolore, dreadlocks sur les antennes -->
    <g id="b-bonnet-reggae">
      <g clip-path="url(#b-clip-tam)">
        <rect class="f-rasta-r" x="30" y="0" width="140" height="30"/>
        <rect class="f-rasta-j" x="30" y="30" width="140" height="16"/>
        <rect class="f-rasta-v" x="30" y="46" width="140" height="22"/>
      </g>
      <path class="t" fill="none" d="M50 64 Q40 14 104 10 Q166 12 152 64 Z"/>
    </g>
    <g id="b-dreads">
      <path class="dread-t" d="M70 6 C48 12 34 50 28 104"/><path class="dread-c" d="M70 6 C48 12 34 50 28 104"/>
      <path class="dread-t" d="M70 8 C52 26 42 66 40 118"/><path class="dread-c" d="M70 8 C52 26 42 66 40 118"/>
    </g>
    <!-- Classique : nœud papillon, baguette de chef d'orchestre -->
    <g id="b-noeud">
      <path class="f-noeud t" d="M100 150 L79 139 L79 161 Z"/>
      <path class="f-noeud t" d="M100 150 L121 139 L121 161 Z"/>
      <circle class="f-noeud t" cx="100" cy="150" r="5.5"/>
    </g>
    <g id="b-bras-baguette"><path class="bras-t" d="M46 122 Q24 132 30 106"/><path class="bras-c" d="M46 122 Q24 132 30 106"/>
      <path class="baguette-t" d="M31 101 L8 62"/><path class="baguette-c" d="M31 101 L8 62"/>
      <use href="#b-main" x="31" y="101"/></g>
    <!-- Hip-hop : casquette, chaîne en or avec un Coti -->
    <g id="b-casquette">
      <path class="f-casquette t" d="M132 52 Q170 44 186 58 Q162 66 136 64 Z"/>
      <path class="f-casquette t" d="M56 62 Q56 20 100 18 Q144 20 144 62 Z"/>
      <circle class="f-gland t-fin" cx="100" cy="19" r="4"/>
    </g>
    <g id="b-chaine">
      <path class="chaine-t" d="M64 134 Q100 178 136 134"/><path class="chaine-c" d="M64 134 Q100 178 136 134"/>
      <use href="#b-coti" transform="translate(100 166) scale(.5) translate(-100 -154)"/>
    </g>
    <!-- Jazz : chapeau, saxophone -->
    <g id="b-chapeau">
      <path class="f-chapeau t" d="M66 46 Q64 6 100 8 Q136 6 134 46 Z"/>
      <rect class="f-ruban-chapeau" x="67" y="33" width="66" height="10"/>
      <ellipse class="f-chapeau t" cx="100" cy="48" rx="60" ry="10"/>
    </g>
    <g id="b-saxo">
      <path class="saxo-t" d="M108 132 Q122 118 130 134 L132 166 Q132 182 117 180 Q106 178 108 164"/>
      <path class="saxo-c" d="M108 132 Q122 118 130 134 L132 166 Q132 182 117 180 Q106 178 108 164"/>
      <ellipse class="f-saxo t" cx="108" cy="160" rx="11" ry="6"/>
      <circle class="f-pupille" cx="131" cy="146" r="2.5"/><circle class="f-pupille" cx="131" cy="156" r="2.5"/>
    </g>
    <!-- Disco : afro (derrière), boule à facettes -->
    <g id="b-afro">
      <circle class="afro-t" cx="100" cy="42" r="48"/><circle class="afro-t" cx="58" cy="62" r="30"/><circle class="afro-t" cx="142" cy="62" r="30"/>
      <circle class="afro-t" cx="68" cy="22" r="26"/><circle class="afro-t" cx="132" cy="22" r="26"/><circle class="afro-t" cx="100" cy="6" r="26"/>
      <circle class="afro-c" cx="100" cy="42" r="48"/><circle class="afro-c" cx="58" cy="62" r="30"/><circle class="afro-c" cx="142" cy="62" r="30"/>
      <circle class="afro-c" cx="68" cy="22" r="26"/><circle class="afro-c" cx="132" cy="22" r="26"/><circle class="afro-c" cx="100" cy="6" r="26"/>
    </g>
    <g id="b-boule-disco">
      <path class="trait-ligne fin" d="M176 -30 V-6"/>
      <circle class="f-disco t" cx="176" cy="10" r="16"/>
      <path class="facettes" d="M161 4 H191 M160 12 H192 M162 20 H190 M168 -5 V25 M176 -6 V26 M184 -5 V25"/>
      <use href="#b-etincelle" transform="translate(154 -10) scale(.6)"/>
    </g>
  </defs>
`;

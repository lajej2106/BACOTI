// Icônes de BACOTI (reprises de maquette/js/commun.js) : un sprite SVG posé une fois dans la page, utilisé par
// `<use href="#id">`. Identifiants : i-… (interface), f-… (formes des tuiles), m-… (matières), s-… (styles de musique).
// Couleurs et traits : icones.css.
import './icones.css';

const SPRITE = `
<symbol id="i-coti" viewBox="0 0 48 48">
  <circle cx="24" cy="24" r="20" class="ic-coti" />
  <circle cx="24" cy="24" r="14.5" class="ic-coti-grave" />
  <path class="ic-coti-puce" d="M24 17 c4.5 0 7 3.6 7 8 c0 4.2 -3 7 -7 7 c-4 0 -7 -2.8 -7 -7 c0 -4.4 2.5 -8 7 -8 Z" />
  <path class="ic-coti-grave" d="M21.5 17.5 L19 12.5 M26.5 17.5 L29 12.5" />
  <path class="ic-reflet" d="M11 18 Q14 11 21 9.5" />
</symbol>
<symbol id="i-disque" viewBox="0 0 48 48">
  <circle cx="24" cy="24" r="21" class="ic-vinyle" />
  <circle cx="24" cy="24" r="16" class="ic-sillon" />
  <circle cx="24" cy="24" r="12.5" class="ic-sillon" />
  <circle cx="24" cy="24" r="8.5" class="ic-etiquette" />
  <circle cx="24" cy="24" r="2" class="ic-trou" />
  <path class="ic-reflet-disque" d="M10 16 Q14 9 22 7" />
</symbol>
<symbol id="i-flamme" viewBox="0 0 48 48">
  <path class="ic-flamme" d="M24 44 C12 44 8 33 14 24 C16 29 19 29 20 27 C18 17 24 9 30 4 C29 14 39 19 38 32 C37 40 31 44 24 44 Z" />
  <path class="ic-flamme-coeur" d="M24 40 C18 40 17 34 20 29 C21 32 23 32 24 30 C24 24 27 21 29 19 C29 25 32 28 31 34 C30 38 27 40 24 40 Z" />
</symbol>
<symbol id="i-oreille" viewBox="0 0 48 48">
  <path class="ic-trait" d="M14 20 C14 10 22 5 29 6 C37 7 41 14 39 22 C37 29 30 29 29 36 C28 42 22 44 18 41" />
  <path class="ic-trait" d="M21 21 C21 15 25 12 29 13 C33 14 34 19 32 22" />
  <circle class="ic-plein" cx="10" cy="9" r="4" />
  <path class="ic-trait fin" d="M8 5 L6 1 M12 5 L14 1" />
</symbol>
<symbol id="i-dj" viewBox="0 0 48 48">
  <circle class="ic-trait" cx="24" cy="24" r="18" />
  <path class="ic-plein" d="M24 6 A18 18 0 0 0 24 42 Z" />
  <path class="ic-trait" d="M33 15 L42 6" />
  <circle class="ic-creux" cx="24" cy="24" r="3" />
</symbol>
<symbol id="i-souffleur" viewBox="0 0 48 48">
  <path class="ic-trait" d="M8 10 H40 Q43 10 43 13 V29 Q43 32 40 32 H22 L12 41 V32 H8 Q5 32 5 29 V13 Q5 10 8 10 Z" />
  <circle class="ic-plein" cx="15" cy="21" r="3" /><circle class="ic-plein" cx="24" cy="21" r="3" /><circle class="ic-plein" cx="33" cy="21" r="3" />
</symbol>
<symbol id="i-hp" viewBox="0 0 48 48">
  <path class="ic-plein" d="M6 18 H14 L25 8 V40 L14 30 H6 Z" />
  <path class="ic-trait" d="M31 17 Q35 24 31 31 M36 12 Q43 24 36 36" />
</symbol>
<symbol id="i-cadenas" viewBox="0 0 48 48">
  <path class="ic-trait" d="M15 21 V15 Q15 6 24 6 Q33 6 33 15 V21" />
  <rect class="ic-plein" x="9" y="21" width="30" height="22" rx="4" />
  <circle class="ic-creux" cx="24" cy="31" r="3" />
</symbol>
<symbol id="i-reglages" viewBox="0 0 48 48">
  <circle class="ic-dents" cx="24" cy="24" r="15" />
  <circle class="ic-trait" cx="24" cy="24" r="9" />
</symbol>
<symbol id="i-loge" viewBox="0 0 48 48">
  <path class="ic-plein" d="M24 4 L29.5 17 L43 18 L32.5 27 L36 41 L24 33.5 L12 41 L15.5 27 L5 18 L18.5 17 Z" />
</symbol>
<symbol id="i-retour" viewBox="0 0 48 48"><path class="ic-trait" d="M28 10 L14 24 L28 38 M15 24 H40" /></symbol>
<symbol id="i-suivant" viewBox="0 0 48 48"><path class="ic-trait" d="M20 10 L34 24 L20 38 M33 24 H8" /></symbol>
<symbol id="i-jouer" viewBox="0 0 48 48"><path class="ic-plein" d="M14 7 L41 24 L14 41 Z" /></symbol>
<symbol id="i-check" viewBox="0 0 48 48"><path class="ic-trait epais" d="M9 25 L19 35 L39 13" /></symbol>
<symbol id="i-vague" viewBox="0 0 48 48"><path class="ic-trait epais" d="M6 26 Q12 16 18 26 T30 26 T42 26" /></symbol>
<symbol id="i-chrono" viewBox="0 0 48 48">
  <circle class="ic-trait" cx="24" cy="27" r="16" /><path class="ic-trait" d="M24 27 V17 M19 5 H29 M24 5 V11" />
</symbol>
<symbol id="i-cible" viewBox="0 0 48 48">
  <circle class="ic-trait" cx="24" cy="24" r="18" /><circle class="ic-trait" cx="24" cy="24" r="10" /><circle class="ic-plein" cx="24" cy="24" r="4" />
</symbol>
<symbol id="f-triangle" viewBox="0 0 48 48"><path class="ic-plein" d="M24 5 L45 42 H3 Z" /></symbol>
<symbol id="f-losange" viewBox="0 0 48 48"><path class="ic-plein" d="M24 2 L46 24 L24 46 L2 24 Z" /></symbol>
<symbol id="f-rond" viewBox="0 0 48 48"><circle class="ic-plein" cx="24" cy="24" r="20" /></symbol>
<symbol id="f-carre" viewBox="0 0 48 48"><rect class="ic-plein" x="6" y="6" width="36" height="36" rx="3" /></symbol>
<symbol id="m-francais" viewBox="0 0 48 48"><text class="ic-texte" x="24" y="34" text-anchor="middle">Aa</text></symbol>
<symbol id="m-maths" viewBox="0 0 48 48"><path class="ic-trait epais" d="M8 14 H22 M15 7 V21 M28 14 H42 M9 30 L21 42 M21 30 L9 42 M28 33 H42 M28 39 H42" /></symbol>
<symbol id="m-anglais" viewBox="0 0 48 48">
  <path class="ic-trait" d="M6 10 H42 V34 H20 L10 42 V34 H6 Z" /><text class="ic-texte petit" x="24" y="28" text-anchor="middle">EN</text>
</symbol>
<symbol id="m-lv2" viewBox="0 0 48 48">
  <path class="ic-trait" d="M4 8 H30 V24 H14 L8 30 V24 H4 Z" /><path class="ic-trait" d="M44 20 V36 H40 V42 L34 36 H18 V28" />
</symbol>
<symbol id="m-monde" viewBox="0 0 48 48">
  <circle class="ic-trait" cx="21" cy="21" r="13" /><path class="ic-trait epais" d="M31 31 L43 43" /><circle class="ic-plein" cx="17" cy="18" r="3" />
</symbol>
<symbol id="m-emc" viewBox="0 0 48 48">
  <path class="ic-plein" d="M24 42 C10 32 4 25 4 16 C4 9 9 5 15 5 C19 5 22 7 24 11 C26 7 29 5 33 5 C39 5 44 9 44 16 C44 25 38 32 24 42 Z" />
</symbol>
<symbol id="m-hg" viewBox="0 0 48 48">
  <path class="ic-trait" d="M4 10 L16 5 L32 11 L44 6 V38 L32 43 L16 37 L4 42 Z M16 5 V37 M32 11 V43" />
</symbol>
<symbol id="m-sciences" viewBox="0 0 48 48">
  <path class="ic-trait" d="M18 5 H30 M20 5 V18 L8 40 Q7 43 10 43 H38 Q41 43 40 40 L28 18 V5" /><path class="ic-plein" d="M13 32 H35 L39 41 H9 Z" />
</symbol>
<symbol id="m-svt" viewBox="0 0 48 48">
  <path class="ic-plein" d="M8 40 C6 20 20 6 42 6 C42 28 30 42 8 40 Z" /><path class="ic-creux-trait" d="M10 38 C18 28 26 20 36 13" />
</symbol>
<symbol id="m-pc" viewBox="0 0 48 48">
  <ellipse class="ic-trait" cx="24" cy="24" rx="20" ry="8" /><ellipse class="ic-trait" cx="24" cy="24" rx="20" ry="8" transform="rotate(60 24 24)" />
  <ellipse class="ic-trait" cx="24" cy="24" rx="20" ry="8" transform="rotate(-60 24 24)" /><circle class="ic-plein" cx="24" cy="24" r="4" />
</symbol>
<symbol id="m-techno" viewBox="0 0 48 48">
  <rect class="ic-trait" x="5" y="9" width="38" height="24" rx="3" /><path class="ic-trait" d="M17 41 H31 M24 33 V41" /><path class="ic-trait" d="M14 25 L19 18 L24 22 L33 14" />
</symbol>
<symbol id="i-export" viewBox="0 0 48 48"><path class="ic-trait" d="M24 30 V6 M14 15 L24 5 L34 15 M8 28 V40 H40 V28" /></symbol>
<symbol id="i-import" viewBox="0 0 48 48"><path class="ic-trait" d="M24 5 V29 M14 20 L24 30 L34 20 M8 28 V40 H40 V28" /></symbol>
<symbol id="i-note" viewBox="0 0 48 48"><path class="ic-trait" d="M18 36 V8 L38 4 V32" /><ellipse class="ic-plein" cx="13" cy="36" rx="6" ry="5" /><ellipse class="ic-plein" cx="33" cy="32" rx="6" ry="5" /></symbol>
<!-- Pictogrammes des styles de musique : l'accessoire de Bacoti (06 § Styles de musique) -->
<symbol id="s-pop" viewBox="0 0 48 48"><path class="ic-trait" d="M9 30 V24 Q9 8 24 8 Q39 8 39 24 V30" /><rect class="ic-plein" x="5" y="26" width="10" height="16" rx="4" /><rect class="ic-plein" x="33" y="26" width="10" height="16" rx="4" /></symbol>
<symbol id="s-electro" viewBox="0 0 48 48"><rect class="ic-plein" x="4" y="15" width="40" height="18" rx="9" /><path class="ic-creux-trait" d="M11 24 H37" stroke-dasharray="4 4" /></symbol>
<symbol id="s-rock" viewBox="0 0 48 48"><path class="ic-plein" d="M8 34 C4 28 8 22 14 24 C16 20 22 20 24 24 C28 28 24 34 20 36 C16 42 10 40 8 34 Z" /><path class="ic-trait" d="M20 28 L40 8" /><path class="ic-trait epais" d="M37 6 L44 13" /></symbol>
<symbol id="s-metal" viewBox="0 0 48 48"><rect class="ic-plein" x="13" y="5" width="7" height="20" rx="3.5" /><rect class="ic-plein" x="29" y="5" width="7" height="20" rx="3.5" /><rect class="ic-plein" x="11" y="20" width="27" height="20" rx="9" /><rect class="ic-creux" x="10" y="38" width="29" height="6" rx="2" /></symbol>
<symbol id="s-dub" viewBox="0 0 48 48"><rect class="ic-trait" x="10" y="4" width="28" height="40" rx="4" /><circle class="ic-plein" cx="24" cy="14" r="4" /><circle class="ic-plein" cx="24" cy="31" r="8" /></symbol>
<symbol id="s-reggae" viewBox="0 0 48 48"><path class="ic-plein" d="M5 36 Q2 8 26 6 Q46 6 43 36 Z" /><path class="ic-creux-trait" d="M6 18 H42 M5 27 H43" /></symbol>
<symbol id="s-classique" viewBox="0 0 48 48"><path class="ic-plein" d="M24 24 L4 12 V36 Z M24 24 L44 12 V36 Z" /><circle class="ic-plein" cx="24" cy="24" r="6" /></symbol>
<symbol id="s-hiphop" viewBox="0 0 48 48"><path class="ic-plein" d="M6 30 Q6 8 26 8 Q42 8 42 30 Z" /><path class="ic-plein" d="M36 26 Q44 24 46 32 L34 33 Z" /><path class="ic-trait" d="M4 31 H46" /></symbol>
<symbol id="s-jazz" viewBox="0 0 48 48"><path class="ic-plein" d="M13 30 Q12 8 24 8 Q36 8 35 30 Z" /><ellipse class="ic-plein" cx="24" cy="32" rx="21" ry="6" /><path class="ic-creux-trait" d="M14 25 H34" /></symbol>
<symbol id="s-disco" viewBox="0 0 48 48"><path class="ic-trait fin" d="M24 2 V10" /><circle class="ic-plein" cx="24" cy="27" r="17" /><path class="ic-creux-trait" d="M8 22 H40 M8 32 H40 M17 12 Q13 27 17 42 M31 12 Q35 27 31 42 M24 10 V44" /></symbol>
`;

const ID_SPRITE = 'bacoti-icones';

/** Pose le sprite dans la page (une seule fois). */
export function poserIcones(): void {
  if (document.getElementById(ID_SPRITE)) return;
  document.body.insertAdjacentHTML('afterbegin',
    `<svg id="${ID_SPRITE}" class="icones-defs" aria-hidden="true" focusable="false">${SPRITE}</svg>`);
}

/** Balise d'une icône décorative (le sens passe par le texte à côté ou par un libellé `.sr`). */
export function icone(id: string, classe = ''): string {
  return `<svg class="ic ${classe}" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
}

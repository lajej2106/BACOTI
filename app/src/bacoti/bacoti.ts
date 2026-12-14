// Composant Bacoti : dessine le SVG du personnage dans une zone (parties de parties.ts, couleurs de bacoti.css).
import './bacoti.css';
import { PARTIES_SVG } from './parties';
import { STYLES, type StyleId } from './styles';

export { STYLES, type StyleId };

export type Ambiance = 'normal' | 'bouillant' | 'feu';
export type Cadre = 'pied' | 'tete';

type Calques = [id: string, transformation?: string][];

type Expression = {
  nom: string;
  amb?: Ambiance;
  antennes?: [string, string];
  yeux: [string, string];
  regard?: [number, number];
  sourcils?: [string | null, string | null];
  bouche: string;
  bras: [string, string];
  jambes?: 'saut';
  saut?: number;
  incline?: number;
  avant?: Calques;
  dessus?: Calques;
};

const MIROIR = 'translate(200 0) scale(-1 1)';

// Expressions de la planche (X01…) : mêmes identifiants et noms que la maquette.
const EXPRESSIONS = {
  X01: { nom: 'fait coucou', yeux: ['ouvert', 'ouvert'], bouche: 'grand', bras: ['bas', 'coucou'],
    dessus: [['mouvement', 'translate(196 86) scale(-1 1)']] },
  X02: { nom: 'attentif', yeux: ['ouvert', 'ouvert'], bouche: 'neutre', bras: ['bas', 'bas'] },
  X04: { nom: 'réfléchit', antennes: ['dressee', 'question'], yeux: ['ouvert', 'ouvert'], regard: [-3, -5],
    sourcils: [null, 'leve'], bouche: 'hmm', bras: ['menton', 'bas'] },
  X05: { nom: 'content', yeux: ['heureux', 'heureux'], bouche: 'grand', bras: ['poing', 'poing'] },
  X06: { nom: 'victoire', yeux: ['heureux', 'heureux'], bouche: 'grand', bras: ['leve', 'leve'], jambes: 'saut', saut: 18,
    dessus: [['note', 'translate(2 52)'], ['note', 'translate(186 40) scale(.85)'], ['etincelle', 'translate(100 0) scale(.8)']] },
  X07: { nom: 'encourage', yeux: ['ouvert', 'heureux'], bouche: 'sourire', bras: ['bas', 'pouce'] },
  X08: { nom: 'oups', antennes: ['tordue', 'tordue'], yeux: ['surpris', 'surpris'], regard: [0, 0],
    sourcils: ['inquiet', 'inquiet'], bouche: 'oups', bras: ['tete', 'bas'], dessus: [['goutte', 'translate(154 64)']] },
  X11: { nom: 'chuchote', yeux: ['ouvert', 'ouvert'], regard: [-5, 1], bouche: 'chut', bras: ['bouche', 'bas'], dessus: [['psst']] },
  X12: { nom: 'échauffement', yeux: ['heureux', 'heureux'], bouche: 'o', bras: ['leve', 'leve'], incline: -6, dessus: [['bandeau']] },
  // Bouillant : motivé, pas en colère (décision du 2026-12-14).
  X14: { nom: 'Bouillant, motivé', amb: 'bouillant', yeux: ['ouvert', 'ouvert'], regard: [2, -3], sourcils: ['motive', 'motive'],
    bouche: 'grand', bras: ['poing', 'poing'],
    dessus: [['vapeur', 'translate(4 44)'], ['vapeur', 'translate(196 40) scale(-1 1)'], ['goutte', 'translate(156 70)'], ['goutte', 'translate(46 78) scale(.8)']] },
  // En Feu : Bacoti doré (décision du 2026-12-14), antennes enflammées, lunettes de star, guitare.
  X15: { nom: 'en Feu, doré', amb: 'feu', antennes: ['feu', 'feu'], yeux: ['ouvert', 'ouvert'], bouche: 'grand', bras: ['gratte', 'poing'],
    avant: [['guitare']], dessus: [['lunettes'], ['note', 'translate(6 60) scale(.8)'], ['etincelle', 'translate(178 96) scale(.8)'], ['etincelle', 'translate(16 150) scale(.6)']] },
  X16: { nom: 'serre un Coti', yeux: ['etoile', 'etoile'], regard: [0, 2], bouche: 'sourire', bras: ['tient', 'tient'],
    avant: [['coti', 'translate(100 154) scale(1.3) translate(-100 -154)']],
    dessus: [['etincelle', 'translate(24 64)'], ['etincelle', 'translate(176 60) scale(.8)']] },
  NORMAL: { nom: 'Normal', yeux: ['ouvert', 'ouvert'], bouche: 'sourire', bras: ['bas', 'bas'] },
  LOGE: { nom: 'dans la Loge', yeux: ['ouvert', 'ouvert'], bouche: 'grand', bras: ['bas', 'bas'] },
} satisfies Record<string, Expression>;

export type ExpressionId = keyof typeof EXPRESSIONS;

type HabillageStyle = {
  arriere?: Calques; derriere?: Calques; surCorps?: Calques; avant?: Calques; dessus?: Calques;
  sansCasque?: true; bras?: [string | null, string | null];
};

// Ce que chaque style ajoute à Bacoti (calques) et les bras qu'il remplace.
const HABILLAGES: Record<StyleId, HabillageStyle> = {
  pop: {},
  electro: { dessus: [['lunettes-led']] },
  rock: { surCorps: [['blouson']], avant: [['guitare']], bras: ['gratte', 'poing'] },
  metal: { derriere: [['cheveux'], ['cheveux', MIROIR]], bras: ['bas', 'cornes'] },
  dub: { dessus: [['bonnet-dub'], ['enceinte']], bras: [null, 'tete'] },
  reggae: { derriere: [['dreads'], ['dreads', MIROIR]], dessus: [['bonnet-reggae']] },
  classique: { sansCasque: true, avant: [['noeud']], bras: ['baguette', null] },
  hiphop: { sansCasque: true, avant: [['chaine']], dessus: [['casquette']] },
  jazz: { avant: [['saxo']], dessus: [['chapeau']], bras: ['tient', 'tient'] },
  disco: { arriere: [['afro']], dessus: [['boule-disco']] },
};

export type OptionsBacoti = {
  expression?: ExpressionId;
  /** Par défaut : celle de l'expression (X14 Bouillant, X15 Feu), sinon normal. */
  ambiance?: Ambiance;
  style?: StyleId;
  cadre?: Cadre;
  moinsAnimations?: boolean;
};

const CADRES: Record<Cadre, string> = { pied: '-10 -30 220 280', tete: '30 -6 140 146' };
const ID_DEFS = 'bacoti-defs';

const use = (id: string, t?: string) => `<use href="#b-${id}"${t ? ` transform="${t}"` : ''}/>`;
const calques = (items?: Calques) => (items ?? []).map(([id, t]) => use(id, t)).join('');

function antennes([g, d]: [string, string]): string {
  const gauche = `<g transform="translate(90 42)"><g class="antenne">${use('antenne-' + g)}</g></g>`;
  const droite = d === 'question'
    ? `<g transform="translate(110 42)"><g class="antenne">${use('antenne-question')}</g></g>`
    : `<g transform="translate(110 42) scale(-1 1)"><g class="antenne">${use('antenne-' + d)}</g></g>`;
  return gauche + droite;
}

function oeil(type: string, x: number, regard: [number, number]): string {
  const decal = `translate(${regard[0]} ${regard[1]})`;
  const dedans = {
    ouvert: use('oeil-blanc') + use('pupille', decal),
    surpris: use('oeil-blanc') + use('pupille-petite', decal),
    etoile: use('oeil-blanc') + use('pupille-etoile', decal),
  }[type] ?? use('oeil-' + type);
  return `<g transform="translate(${x} 94)"><g class="oeil">${dedans}</g></g>`;
}

function dessiner(options: OptionsBacoti): string {
  const s: Expression = EXPRESSIONS[options.expression ?? 'NORMAL'];
  const ambiance = options.ambiance ?? s.amb ?? 'normal';
  const habillage = HABILLAGES[options.style ?? 'pop'];
  const style = STYLES.find((st) => st.id === options.style);
  const bras = [0, 1].map((i) => habillage.bras?.[i] ?? s.bras[i]);
  const regard = s.regard ?? [1, 3];
  const jambe = 'jambe-' + (s.jambes ?? 'debout');
  const sourcils = s.sourcils ?? [];
  const perso = [
    calques(habillage.arriere),
    antennes(s.antennes ?? (ambiance === 'feu' ? ['feu', 'feu'] : ['dressee', 'dressee'])),
    calques(habillage.derriere),
    use(jambe), use(jambe, MIROIR),
    use('patte-milieu'), use('patte-milieu', MIROIR),
    use('corps'), calques(habillage.surCorps), use('joues'),
    oeil(s.yeux[0], 80, regard), oeil(s.yeux[1], 120, regard),
    sourcils[0] ? use('sourcil-' + sourcils[0]) : '',
    sourcils[1] ? use('sourcil-' + sourcils[1], MIROIR) : '',
    use('bouche-' + s.bouche),
    habillage.sansCasque ? '' : use('casque'),
    calques(s.avant), calques(habillage.avant),
    use('bras-' + bras[0]), use('bras-' + bras[1], MIROIR),
    calques(s.dessus), calques(habillage.dessus),
  ].join('');
  const transformation = [s.saut ? `translate(0 ${-s.saut})` : '', s.incline ? `rotate(${s.incline} 100 240)` : ''].join(' ').trim();
  const ombre = use('ombre-sol', s.saut ? 'translate(100 241) scale(.75) translate(-100 -241)' : '');
  const classes = ['bacoti', ambiance !== 'normal' ? 'amb-' + ambiance : '', options.cadre === 'tete' ? 'cadre-tete' : '',
    options.style ? 'style-' + options.style : '', options.moinsAnimations ? '' : 'anim-cligne anim-antennes']
    .filter(Boolean).join(' ');
  const titre = `Bacoti ${s.nom}${style ? `, style ${style.nom}` : ''}`;
  return `<svg viewBox="${CADRES[options.cadre ?? 'pied']}" class="${classes}" role="img" aria-label="${titre}">`
    + `<title>${titre}</title>${ombre}<g${transformation ? ` transform="${transformation}"` : ''}>${perso}</g></svg>`;
}

// Les parties sont posées une seule fois dans la page, puis réutilisées par chaque Bacoti.
function poserParties(): void {
  if (document.getElementById(ID_DEFS)) return;
  document.body.insertAdjacentHTML('afterbegin',
    `<svg id="${ID_DEFS}" class="bacoti-defs" aria-hidden="true" focusable="false">${PARTIES_SVG}</svg>`);
}

export function dessinerBacoti(zone: HTMLElement, options: OptionsBacoti = {}) {
  poserParties();
  let courantes = options;
  const afficher = () => { zone.innerHTML = dessiner(courantes); };
  afficher();
  return {
    changer(nouvelles: OptionsBacoti) {
      courantes = { ...courantes, ...nouvelles };
      afficher();
    },
    nettoyer() {
      zone.replaceChildren();
    },
  };
}

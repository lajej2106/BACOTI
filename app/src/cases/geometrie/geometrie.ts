import './geometrie.css';
import { creerValider } from '../glisser';
import { anglesDeLaFigure, distance, distancePointTrait, memeElement, pointNomme, traitsDeLaFigure } from './correction';
import type { Cercle, Coord, ElementGeo, Geometrie, OutilGeo, ReponseGeometrie, Trait } from './types';

const SVG = 'http://www.w3.org/2000/svg';
const TOUS_LES_OUTILS: OutilGeo[] = ['crayon', 'regle', 'equerre', 'parallele', 'compas'];
const NOM_OUTIL: Record<OutilGeo, string> = {
  crayon: 'Crayon', regle: 'Règle', equerre: 'Équerre', parallele: 'Parallèle', compas: 'Compas',
};
const SEUIL_GESTE = 0.3;   // carreaux : un appui qui bouge moins est un toucher
const TRAIT_MIN = 0.5;     // carreaux : un trait plus court est ignoré
const PRES_D_UN_TRAIT = 0.6;

type Trace = { trait: Trait } | { cercle: Cercle };

function creer<K extends keyof SVGElementTagNameMap>(
  nom: K, attributs: Record<string, string | number>, classe?: string,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG, nom);
  for (const [cle, valeur] of Object.entries(attributs)) element.setAttribute(cle, String(valeur));
  if (classe) element.setAttribute('class', classe);
  return element;
}

const borner = (n: number, max: number) => Math.min(max, Math.max(0, n));
const arrondi = (n: number) => Math.round(n * 1000) / 1000;
function unitaire(de: Coord, vers: Coord, longueur: number): Coord {
  const d = distance(de, vers) || 1;
  return [(vers[0] - de[0]) / d * longueur, (vers[1] - de[1]) / d * longueur];
}
const plus = (a: Coord, b: Coord): Coord => [a[0] + b[0], a[1] + b[1]];

/**
 * Case de géométrie : figure sur quadrillage en SVG, tracés au doigt (Pointer Events) ou au clavier
 * (flèches pour déplacer le curseur, Entrée pour poser un point), sélection d'éléments de la figure.
 */
export function afficher(
  zone: HTMLElement,
  exercice: Geometrie,
  options: { onReponse(reponse: ReponseGeometrie): void },
): () => void {
  const { figure, tache } = exercice;
  const { largeur, hauteur } = figure;
  const enSelection = tache.sorte === 'selectionner' || tache.sorte === 'angles-droits';
  const outils = enSelection ? [] : exercice.outils?.length ? exercice.outils : TOUS_LES_OUTILS;
  const traitsFigure = traitsDeLaFigure(figure);

  let outil: OutilGeo | undefined = outils[0];
  const traces: Trace[] = [];
  let selection: ElementGeo[] = [];
  let reference: Trait | null = null; // trait le long duquel on pose l'équerre ou la règle qui glisse
  let premier: Coord | null = null;   // premier point posé (règle, équerre, compas)
  let survol: Coord | null = null;
  let geste: { id: number; brut: Coord[] } | null = null;
  let curseur: Coord = [Math.round(largeur / 2), Math.round(hauteur / 2)];
  let fini = false;

  // ---------- Dessin SVG (y vers le haut dans l'exercice, vers le bas à l'écran) ----------
  const ecran = ([x, y]: Coord): Coord => [x, hauteur - y];
  const ligne = ([a, b]: Trait, classe: string) => {
    const [x1, y1] = ecran(a);
    const [x2, y2] = ecran(b);
    return creer('line', { x1, y1, x2, y2 }, classe);
  };
  const rond = (c: Coord, r: number, classe: string) => {
    const [cx, cy] = ecran(c);
    return creer('circle', { cx, cy, r }, classe);
  };
  const texte = (c: Coord, contenu: string, classe: string) => {
    const [x, y] = ecran(c);
    const element = creer('text', { x, y }, classe);
    element.textContent = contenu;
    return element;
  };
  const chemin = (points: Coord[], classe: string) =>
    creer('path', { d: points.map((p, i) => `${i ? 'L' : 'M'}${ecran(p).join(' ')}`).join(' ') }, classe);
  const marqueAngleDroit = (u: Coord, v: Coord, w: Coord, classe: string) => {
    const a = unitaire(v, u, 0.4);
    const b = unitaire(v, w, 0.4);
    return chemin([plus(v, a), plus(plus(v, a), b), plus(v, b)], classe);
  };
  const arc = (u: Coord, v: Coord, w: Coord, r: number, classe: string) => {
    const [x1, y1] = ecran(plus(v, unitaire(v, u, r)));
    const [x2, y2] = ecran(plus(v, unitaire(v, w, r)));
    const [xv, yv] = ecran(v);
    const sens = (x1 - xv) * (y2 - yv) - (y1 - yv) * (x2 - xv) > 0 ? 1 : 0;
    return creer('path', { d: `M${x1} ${y1} A${r} ${r} 0 0 ${sens} ${x2} ${y2}` }, classe);
  };

  function dessinerFigure(): SVGGElement {
    const g = creer('g', {}, 'geo-figure');
    if (figure.quadrillage !== false) {
      for (let x = 0; x <= largeur; x++) g.append(ligne([[x, 0], [x, hauteur]], 'geo-grille'));
      for (let y = 0; y <= hauteur; y++) g.append(ligne([[0, y], [largeur, y]], 'geo-grille'));
    }
    if (figure.axe) {
      const [a, b] = figure.axe;
      const loin = unitaire(a, b, largeur + hauteur);
      g.append(ligne([[a[0] - loin[0], a[1] - loin[1]], plus(b, loin)], 'geo-axe'));
    }
    const centre: Coord = [
      figure.points.reduce((s, p) => s + p.x, 0) / (figure.points.length || 1),
      figure.points.reduce((s, p) => s + p.y, 0) / (figure.points.length || 1),
    ];
    for (const [de, a, etiquette] of figure.segments ?? []) {
      const p = pointNomme(figure, de);
      const q = pointNomme(figure, a);
      if (!p || !q) continue;
      g.append(ligne([p, q], 'geo-segment'));
      if (etiquette) {
        const milieu: Coord = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        g.append(texte(plus(milieu, unitaire(centre, milieu, 0.5)), etiquette, 'geo-etiquette'));
      }
    }
    for (const [u, v, w] of figure.anglesDroits ?? []) {
      const [pu, pv, pw] = [pointNomme(figure, u), pointNomme(figure, v), pointNomme(figure, w)];
      if (pu && pv && pw) g.append(marqueAngleDroit(pu, pv, pw, 'geo-code'));
    }
    for (const point of figure.points) {
      const p: Coord = [point.x, point.y];
      const decalage = distance(p, centre) < 0.1 ? [0.35, 0.35] as Coord : unitaire(centre, p, 0.5);
      g.append(rond(p, 0.12, 'geo-point'), texte(plus(p, decalage), point.nom, 'geo-nom'));
    }
    return g;
  }

  // ---------- Éléments à toucher (sélection, marqueurs d'angle droit) ----------
  function candidats(): ElementGeo[] {
    if (tache.sorte === 'angles-droits') return anglesDeLaFigure(figure).map((angle) => ({ angle }));
    if (tache.sorte !== 'selectionner') return [];
    if ('point' in tache.bonne) return figure.points.map((p) => ({ point: p.nom }));
    if ('segment' in tache.bonne) return (figure.segments ?? []).map(([p, q]): ElementGeo => ({ segment: [p, q] }));
    return anglesDeLaFigure(figure).map((angle) => ({ angle }));
  }

  function creerChoix(element: ElementGeo): SVGGElement | null {
    const g = creer('g', { tabindex: 0, role: 'button', 'aria-pressed': 'false' }, 'geo-choix');
    if ('point' in element) {
      const p = pointNomme(figure, element.point);
      if (!p) return null;
      g.setAttribute('aria-label', `point ${element.point}`);
      g.append(rond(p, 0.45, 'geo-zone'), rond(p, 0.28, 'geo-choix-marque'));
    } else if ('segment' in element) {
      const [p, q] = [pointNomme(figure, element.segment[0]), pointNomme(figure, element.segment[1])];
      if (!p || !q) return null;
      g.setAttribute('aria-label', `segment [${element.segment.join('')}]`);
      g.append(ligne([p, q], 'geo-zone'), ligne([p, q], 'geo-choix-marque'));
    } else {
      const [u, v, w] = element.angle.map((nom) => pointNomme(figure, nom));
      if (!u || !v || !w) return null;
      g.setAttribute('aria-label', `angle ${element.angle.join('')}`);
      const bissectrice = plus(unitaire(v, u, 1), unitaire(v, w, 1));
      const centreZone = plus(v, unitaire([0, 0], bissectrice, 0.7));
      g.append(rond(centreZone, 0.4, 'geo-zone'), arc(u, v, w, 0.7, 'geo-choix-marque'));
      if (tache.sorte === 'angles-droits') g.append(marqueAngleDroit(u, v, w, 'geo-marqueur'));
    }
    g.addEventListener('click', () => choisir(element));
    g.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      choisir(element);
    });
    return g;
  }

  function choisir(element: ElementGeo) {
    if (fini) return;
    const deja = selection.some((s) => memeElement(s, element));
    if (tache.sorte === 'selectionner') selection = deja ? [] : [element];
    else selection = deja ? selection.filter((s) => !memeElement(s, element)) : [...selection, element];
    rendre();
  }

  // ---------- Tracés ----------
  function aimanter(p: Coord): Coord {
    const noeud: Coord = [borner(Math.round(p[0]), largeur), borner(Math.round(p[1]), hauteur)];
    const points: Coord[] = [
      noeud,
      ...figure.points.map((pt): Coord => [pt.x, pt.y]),
      ...traces.flatMap((t) => ('trait' in t ? t.trait : [t.cercle.centre])),
    ];
    return points.reduce((meilleur, c) => (distance(c, p) < distance(meilleur, p) ? c : meilleur));
  }

  function traitProche(p: Coord): Trait | null {
    const tous = [...traitsFigure, ...traces.flatMap((t) => ('trait' in t ? [t.trait] : []))];
    let meilleur: Trait | null = null;
    for (const t of tous) {
      if (distancePointTrait(p, t) <= PRES_D_UN_TRAIT
        && (!meilleur || distancePointTrait(p, t) < distancePointTrait(p, meilleur))) meilleur = t;
    }
    return meilleur;
  }

  const besoinReference = () => outil === 'equerre' || outil === 'parallele';

  /** Équerre et règle qui glisse : ramène `b` sur la droite passant par `a`, perpendiculaire ou parallèle. */
  function contraindre(a: Coord, b: Coord): Coord {
    if (!reference || !besoinReference()) return b;
    const [r0, r1] = reference;
    let d: Coord = [r1[0] - r0[0], r1[1] - r0[1]];
    if (outil === 'equerre') d = [-d[1], d[0]];
    const carre = d[0] * d[0] + d[1] * d[1];
    if (carre === 0) return b;
    const k = ((b[0] - a[0]) * d[0] + (b[1] - a[1]) * d[1]) / carre;
    return [arrondi(a[0] + k * d[0]), arrondi(a[1] + k * d[1])];
  }

  function terminer(a: Coord, b: Coord) {
    if (outil === 'compas') {
      const rayon = distance(a, b);
      if (rayon >= TRAIT_MIN) traces.push({ cercle: { centre: a, rayon: arrondi(rayon) } });
    } else {
      const fin = contraindre(a, b);
      if (distance(a, fin) >= TRAIT_MIN) traces.push({ trait: [a, fin] });
    }
    premier = null;
    reference = null;
  }

  /** Un toucher (ou Entrée au clavier) : choisit le trait de référence, puis pose les points un à un. */
  function toucher(p: Coord) {
    if (fini || !outil) return;
    if (besoinReference() && !reference) reference = traitProche(p);
    else if (premier) terminer(premier, aimanter(p));
    else premier = aimanter(p);
    rendre();
  }

  /** Un glissé : le trait va du premier au dernier point du geste, aimantés. */
  function glisser(debut: Coord, fin: Coord) {
    if (fini || !outil) return;
    if (besoinReference() && !reference) return toucher(debut);
    terminer(aimanter(debut), aimanter(fin));
    rendre();
  }

  function position(e: PointerEvent): Coord {
    const matrice = svg.getScreenCTM();
    if (!matrice) return curseur;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrice.inverse());
    return [p.x, hauteur - p.y];
  }

  // ---------- Affichage ----------
  const svg = creer('svg', { viewBox: `-0.8 -0.8 ${largeur + 1.6} ${hauteur + 1.6}` }, 'geo-svg');
  const calqueTraces = creer('g', {});
  const calqueChoix = creer('g', {});
  const calqueApercu = creer('g', {});
  const choix = candidats().flatMap((element) => {
    const g = creerChoix(element);
    return g ? [{ element, g }] : [];
  });
  calqueChoix.append(...choix.map((c) => c.g));
  svg.append(dessinerFigure(), calqueTraces, calqueChoix, calqueApercu);
  if (enSelection) {
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', 'Figure');
  } else {
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('role', 'application');
    svg.setAttribute('aria-label', 'Zone de dessin : flèches pour déplacer le curseur, Entrée pour poser un point');
  }

  const aide = document.createElement('p');
  aide.className = 'case-aide';
  aide.setAttribute('aria-live', 'polite');

  const bouton = (classe: string, libelle: string, surClic: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = classe;
    b.textContent = libelle;
    b.addEventListener('click', surClic);
    return b;
  };
  const boutonsOutils = outils.map((o) => {
    const b = bouton('geo-outil', NOM_OUTIL[o], () => {
      outil = o;
      premier = null;
      reference = null;
      rendre();
    });
    b.dataset.outil = o;
    return b;
  });
  const annuler = bouton('geo-outil', 'Annuler', () => {
    if (premier || reference) {
      premier = null;
      reference = null;
    } else if (enSelection) selection.pop();
    else traces.pop();
    rendre();
  });
  const effacer = bouton('geo-outil', 'Effacer', () => {
    traces.length = 0;
    selection = [];
    premier = null;
    reference = null;
    rendre();
  });
  const barre = document.createElement('div');
  barre.className = 'geo-outils';
  barre.setAttribute('role', 'toolbar');
  barre.setAttribute('aria-label', 'Outils');
  barre.append(...boutonsOutils, annuler, effacer);

  const valider = creerValider(() => {
    fini = true;
    premier = null;
    reference = null;
    rendre();
    options.onReponse({
      segments: traces.flatMap((t) => ('trait' in t ? [t.trait] : [])),
      cercles: traces.flatMap((t) => ('cercle' in t ? [t.cercle] : [])),
      selection: [...selection],
    });
  });
  const actions = document.createElement('div');
  actions.className = 'case-actions';
  actions.append(valider);

  function message(): string {
    if (tache.sorte === 'selectionner') return 'Touche ta réponse sur la figure.';
    if (tache.sorte === 'angles-droits') return 'Touche chaque angle droit pour poser le marqueur.';
    switch (outil) {
      case 'crayon': return premier ? 'Touche le point d’arrivée.' : 'Trace un trait avec le doigt : il devient bien droit.';
      case 'regle': return premier ? 'Touche le point d’arrivée.' : 'Touche le point de départ, ou glisse le doigt.';
      case 'compas': return premier ? 'Touche un point du cercle.' : 'Touche le centre du cercle.';
      case 'equerre':
      case 'parallele':
        if (!reference) return outil === 'equerre' ? 'Touche le trait où tu poses l’équerre.' : 'Touche le trait à suivre.';
        return premier ? 'Touche où le trait s’arrête.' : 'Touche le point par où passe le trait.';
      default: return '';
    }
  }

  function apercuDe(a: Coord, b: Coord): SVGElement {
    if (outil === 'compas') return rond(a, distance(a, b), 'geo-apercu-trait');
    return ligne([a, contraindre(a, b)], 'geo-apercu-trait');
  }

  function rendreApercu() {
    const elements: SVGElement[] = [];
    if (reference) elements.push(ligne(reference, 'geo-reference'));
    const brut = geste?.brut ?? [];
    const [debut] = brut;
    const fin = brut[brut.length - 1];
    if (debut && fin) {
      if (outil === 'crayon') {
        elements.push(creer('polyline', { points: brut.map((p) => ecran(p).join(',')).join(' ') }, 'geo-main'));
      }
      if (!besoinReference() || reference) elements.push(apercuDe(aimanter(debut), aimanter(fin)));
    } else if (premier) {
      elements.push(rond(premier, 0.15, 'geo-premier'));
      if (survol) elements.push(apercuDe(premier, aimanter(survol)));
    }
    if (!enSelection) elements.push(rond(curseur, 0.25, 'geo-curseur'));
    calqueApercu.replaceChildren(...elements);
  }

  function rendre() {
    calqueTraces.replaceChildren(...traces.map((t) => ('trait' in t
      ? ligne(t.trait, 'geo-trace')
      : rond(t.cercle.centre, t.cercle.rayon, 'geo-trace'))));
    for (const { element, g } of choix) {
      g.setAttribute('aria-pressed', String(selection.some((s) => memeElement(s, element))));
    }
    rendreApercu();
    aide.textContent = message();
    for (const b of boutonsOutils) {
      b.setAttribute('aria-pressed', String(b.dataset.outil === outil));
      b.disabled = fini;
    }
    const vide = traces.length === 0 && selection.length === 0;
    annuler.disabled = fini || (vide && !premier && !reference);
    effacer.disabled = fini || vide;
    valider.disabled = fini || (vide && tache.sorte !== 'angles-droits');
  }

  // ---------- Doigt, stylet, souris ----------
  svg.addEventListener('pointerdown', (e) => {
    if (fini || !outil || !e.isPrimary || e.button !== 0) return;
    svg.setPointerCapture(e.pointerId);
    geste = { id: e.pointerId, brut: [position(e)] };
    rendreApercu();
  });
  svg.addEventListener('pointermove', (e) => {
    if (geste && e.pointerId === geste.id) geste.brut.push(position(e));
    else if (e.pointerType === 'mouse' && premier) survol = position(e);
    else return;
    rendreApercu();
  });
  svg.addEventListener('pointerup', (e) => {
    if (!geste || e.pointerId !== geste.id) return;
    const [debut] = geste.brut;
    const fin = position(e);
    geste = null;
    if (!debut) return;
    if (distance(debut, fin) < SEUIL_GESTE) toucher(fin);
    else glisser(debut, fin);
  });
  svg.addEventListener('pointercancel', () => {
    geste = null;
    rendreApercu();
  });

  // ---------- Clavier : curseur sur les nœuds du quadrillage ----------
  const PAS: Record<string, Coord> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  svg.addEventListener('keydown', (e) => {
    if (enSelection || e.target !== svg) return;
    const pas = PAS[e.key];
    if (pas) {
      curseur = [borner(curseur[0] + pas[0], largeur), borner(curseur[1] + pas[1], hauteur)];
      survol = curseur;
      rendreApercu();
    } else if (e.key === 'Enter' || e.key === ' ') {
      toucher(curseur);
    } else if (e.key === 'Escape') {
      premier = null;
      reference = null;
      rendre();
    } else return;
    e.preventDefault();
  });

  rendre();
  zone.replaceChildren(aide, barre, svg, actions);
  return () => zone.replaceChildren();
}

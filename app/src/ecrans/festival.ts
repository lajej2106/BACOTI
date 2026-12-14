// E4 Festival : les scènes (plateaux) d'une matière pour la classe de l'enfant, chacune avec ses 3 ambiances.
// Exporte aussi ce que partagent les écrans du concert (E4 à E7) : banques, noms d'ambiance, en-tête.
import './festival.css';
import { matiere as infosMatiere, type Ecran } from '../app';
import { STYLES, type StyleId } from '../bacoti/bacoti';
import { lireBanques } from '../contenu';
import { icone } from '../icones';
import type { Banque, Intensite, Niveau } from '../jeu/banque';
import type { PartieNiveau } from '../donnees/modele';

export const INTENSITES: Intensite[] = ['normal', 'bouillant', 'feu'];
export const NOMS_INTENSITES: Record<Intensite, string> = { normal: 'Normal', bouillant: 'Bouillant', feu: 'Je suis en Feu' };

/** Banques de la matière pour la classe (les fichiers sont validés par `npm test`). */
export function banquesDe(niveau: Niveau, matiere: string): Banque[] {
  return lireBanques()
    .map((b) => b.contenu as Banque)
    .filter((b) => b.plateau.niveau === niveau && b.plateau.matiere === matiere);
}

export function trouverBanque(plateauId: string): Banque | undefined {
  return lireBanques().map((b) => b.contenu as Banque).find((b) => b.plateau.id === plateauId);
}

/** Petit constructeur d'élément ; le texte passe par `textContent` (contenu des banques jamais interprété). */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, classe = '', texte?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

export function bouton(texte: string, classe: string, action: () => void): HTMLButtonElement {
  const b = el('button', classe, texte);
  b.type = 'button';
  b.addEventListener('click', action);
  return b;
}

/** Icône décorative du sprite (`icones.ts`). */
export function ic(id: string, classe = ''): Element {
  const modele = document.createElement('template');
  modele.innerHTML = icone(id, classe);
  return modele.content.firstElementChild as Element;
}

export function pastilleCotis(cotis: number): HTMLElement {
  const p = el('span', 'pastille');
  p.append(ic('i-coti'), el('span', 'chiffre', cotis.toLocaleString('fr-FR')), el('span', 'sr', ' Cotis'));
  return p;
}

/** Bouton retour rond, titre, solde de Cotis (absent : pas de solde). */
export function enTete(titre: HTMLElement, retour: { libelle: string; action: () => void }, cotis?: number): HTMLElement {
  const tete = el('header', 'concert-tete');
  const b = bouton('', 'btn btn-sec btn-rond', retour.action);
  b.append(ic('i-retour'));
  b.setAttribute('aria-label', retour.libelle);
  tete.append(b, titre);
  if (cotis !== undefined) tete.append(pastilleCotis(cotis));
  return tete;
}

/** Style de musique porté par Bacoti ; un identifiant inconnu (donnée ancienne ou abîmée) donne le style de base. */
export function styleDe(id: string): StyleId | undefined {
  return STYLES.find((s) => s.id === id)?.id;
}

export function validee(partie: PartieNiveau, plateau: string, intensite: Intensite): boolean {
  return partie.progression[plateau]?.[intensite]?.valide ?? false;
}

export const ecran: Ecran = (zone, contexte, params) => {
  const matiere = String(params.matiere ?? '');
  const profil = contexte.stockage.lireProfil();
  if (!profil) {
    contexte.naviguer('titre');
    return () => {};
  }
  const partie = contexte.stockage.lirePartie(profil.classe);
  const nom = infosMatiere(matiere).nom;

  const section = el('section', 'ecran ecran-festival');
  const titre = el('h1', 'titre', `Festival ${nom}`);
  section.append(enTete(titre, { libelle: 'Retour à l’accueil', action: () => contexte.naviguer('accueil') }, partie.cotis));

  const banques = banquesDe(profil.classe, matiere);
  const carte = el('ol', 'scenes');
  carte.setAttribute('aria-label', 'Scènes');
  for (const [i, banque] of banques.entries()) {
    const plateau = banque.plateau;
    const scene = el('li', 'scene');
    const lien = bouton('', 'scene-noeud', () => contexte.naviguer('ambiance', { matiere, plateau: plateau.id }));
    lien.append(ic('i-disque', 'scene-disque'), el('span', 'scene-num', `Scène ${i + 1}`), el('span', 'scene-nom', plateau.titre));
    const pips = el('span', 'scene-pips');
    for (const intensite of INTENSITES) {
      const ok = validee(partie, plateau.id, intensite);
      const pip = el('span', `pip pip-${intensite}${ok ? ' pip-ok' : ''}`);
      pip.append(el('span', 'sr', `${NOMS_INTENSITES[intensite]} : ${ok ? 'validée' : 'pas encore validée'}`));
      pips.append(pip);
    }
    lien.append(pips);
    scene.append(lien);
    carte.append(scene);
  }
  if (banques.length === 0) carte.append(el('li', 'scenes-vide', 'Les scènes de ce festival arrivent bientôt.'));

  const legende = el('ul', 'scenes-legende');
  legende.setAttribute('aria-label', 'Ambiances');
  for (const intensite of INTENSITES) {
    const li = el('li');
    li.append(el('span', `pip pip-${intensite} pip-ok`), document.createTextNode(NOMS_INTENSITES[intensite]));
    legende.append(li);
  }

  const corps = el('div', 'concert-corps');
  corps.append(carte, legende);
  section.append(corps);
  zone.replaceChildren(section);
  return () => zone.replaceChildren();
};

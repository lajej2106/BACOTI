// E5 Choix de l'ambiance : Normal, Bouillant, Je suis en Feu, avec seuil, temps par question et gain.
import './ambiance.css';
import { phrases, type Ecran } from '../app';
import { dessinerBacoti, type ExpressionId } from '../bacoti/bacoti';
import type { Intensite } from '../jeu/banque';
import { GAINS_PARCOURS } from '../jeu/economie';
import { SEUILS_VALIDATION } from '../jeu/note';
import { parler } from '../voix';
import { INTENSITES, NOMS_INTENSITES, bouton, el, enTete, ic, styleDe, trouverBanque, validee } from './festival';

const BACOTI_AMBIANCE: Record<Intensite, ExpressionId> = { normal: 'NORMAL', bouillant: 'X14', feu: 'X15' };

export const ecran: Ecran = (zone, contexte, params) => {
  const matiere = String(params.matiere ?? '');
  const plateauId = String(params.plateau ?? '');
  const profil = contexte.stockage.lireProfil();
  const banque = trouverBanque(plateauId);
  if (!profil || !banque) {
    contexte.naviguer(profil ? 'festival' : 'titre', { matiere });
    return () => {};
  }
  const partie = contexte.stockage.lirePartie(profil.classe);
  const moinsAnimations = profil.reglages.moinsAnimations;
  const style = styleDe(partie.bacoti.style);

  const section = el('section', 'ecran ambiance');
  const titre = el('h1', 'titre', banque.plateau.titre);
  section.append(enTete(titre, { libelle: 'Retour au festival', action: () => contexte.naviguer('festival', { matiere }) }, partie.cotis));

  const parle = el('div', 'ambiance-parle');
  const tete = el('div', 'ambiance-tete');
  const monter = phrases(profil.classe).monter;
  parle.append(tete, el('p', 'bulle', monter));
  if (profil.classe === 'cp') void parler(monter, 'fr');

  const cartes = el('div', 'ambiance-cartes');
  const nettoyages = [dessinerBacoti(tete, { expression: 'X14', cadre: 'tete', style, moinsAnimations }).nettoyer];
  for (const intensite of INTENSITES) {
    const relus = banque.exercices.filter((ex) => ex.intensite === intensite && ex.statut === 'relu');
    const carte = bouton('', `carte-amb carte-${intensite}`, () =>
      contexte.naviguer('morceau', { matiere, plateau: plateauId, intensite }));
    carte.disabled = relus.length === 0;
    carte.append(el('span', 'titre amb-nom', NOMS_INTENSITES[intensite]));
    if (intensite === 'feu') carte.append(el('span', 'etiquette-feu', 'Notions de la classe suivante'));
    const perso = el('span', 'amb-perso');
    carte.append(perso);
    nettoyages.push(dessinerBacoti(perso, { expression: BACOTI_AMBIANCE[intensite], style, moinsAnimations }).nettoyer);

    const chronos = relus.flatMap((ex) => (ex.chronoSecondes ? [ex.chronoSecondes] : []));
    const temps = chronos.length > 0 ? `${Math.min(...chronos)} s` : 'Libre';
    const stats = el('span', 'amb-stats');
    stats.append(
      stat('i-cible', 'Note pour valider', `${SEUILS_VALIDATION[intensite]}/20`),
      stat('i-chrono', 'Temps par question', temps),
      stat('i-coti', 'Première validation', `+${GAINS_PARCOURS[intensite].premiereValidation}`),
    );
    carte.append(stats);
    if (relus.length === 0) carte.append(el('span', 'amb-etat', 'Bientôt'));
    else if (validee(partie, plateauId, intensite)) carte.append(el('span', 'amb-etat', '✓ Validée'));
    cartes.append(carte);
  }

  const corps = el('div', 'concert-corps');
  corps.append(parle, cartes);
  section.append(corps);
  zone.replaceChildren(section);
  return () => {
    nettoyages.forEach((n) => n());
    zone.replaceChildren();
  };
};

function stat(icone: string, libelle: string, valeur: string): HTMLElement {
  const s = el('span', 'stat');
  s.append(ic(icone), el('span', 'stat-lib', libelle), el('span', 'chiffre', valeur));
  return s;
}

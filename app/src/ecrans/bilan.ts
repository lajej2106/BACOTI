// E7 Bilan du concert : note sur 20, disques, Cotis gagnés ; rejouer, monter d'ambiance ou revenir au festival.
// Le résultat est déjà enregistré par le morceau (E6) : cet écran ne fait qu'afficher.
import './bilan.css';
import type { Ecran } from '../app';
import { dessinerBacoti } from '../bacoti/bacoti';
import type { Intensite } from '../jeu/banque';
import { SEUILS_VALIDATION } from '../jeu/note';
import { disques } from '../jeu/parcours';
import { parler } from '../voix';
import { INTENSITES, NOMS_INTENSITES, bouton, el, ic, styleDe } from './festival';

export const ecran: Ecran = (zone, contexte, params) => {
  const matiere = String(params.matiere ?? '');
  const plateau = String(params.plateau ?? '');
  const intensite = String(params.intensite ?? 'normal') as Intensite;
  const note = Number(params.note ?? 0);
  const gain = Number(params.gain ?? 0);
  const valide = params.valide === true;
  const profil = contexte.stockage.lireProfil();
  const suivante = INTENSITES[INTENSITES.indexOf(intensite) + 1];

  const section = el('section', 'ecran bilan');
  const perso = el('div', 'bilan-perso');
  const bacoti = dessinerBacoti(perso, {
    expression: valide ? 'X06' : 'X07', ambiance: intensite, moinsAnimations: profil?.reglages.moinsAnimations,
    style: profil ? styleDe(contexte.stockage.lirePartie(profil.classe).bacoti.style) : undefined,
  });

  const titre = valide ? `Scène validée en ${NOMS_INTENSITES[intensite]} !` : 'Concert terminé';
  const texte = el('div', 'bilan-texte');
  const valeur = el('p', 'bilan-note');
  valeur.append(el('span', 'chiffre bilan-note-val', note.toLocaleString('fr-FR')), el('span', 'bilan-note-sur', '/20'));
  const gagnes = disques(note);
  const liste = el('ul', 'bilan-disques');
  for (const disque of ['bronze', 'argent', 'or'] as const) {
    const li = el('li', `${disque}${gagnes[disque] ? ' gagne' : ''}`);
    li.append(ic('i-disque'), el('span', '', disque));
    if (!gagnes[disque]) li.append(el('span', 'sr', ' (pas encore)'));
    liste.append(li);
  }
  const cotis = el('p', 'bilan-gain');
  cotis.append(ic('i-coti'), el('span', 'chiffre', `+${gain}`), el('span', 'sr', ' Cotis gagnés'));
  texte.append(el('h1', 'titre bilan-titre', titre));
  if (!valide) texte.append(el('p', 'bilan-seuil', `Il faut ${SEUILS_VALIDATION[intensite]}/20 pour valider.`));
  texte.append(valeur, liste, cotis);

  const actions = el('div', 'bilan-actions');
  const jouer = (niveau: Intensite) => () => contexte.naviguer('morceau', { matiere, plateau, intensite: niveau });
  const rejouer = bouton('Rejouer', valide && suivante ? 'btn btn-sec' : 'btn btn-geant', jouer(intensite));
  actions.append(rejouer);
  if (suivante) {
    const nom = suivante === 'feu' ? 'Feu' : NOMS_INTENSITES[suivante];
    actions.append(bouton(`Monter en ${nom}`, `btn ${valide ? 'btn-geant' : 'btn-sec'} monter-${suivante}`, jouer(suivante)));
  }
  actions.append(bouton('Retour au festival', 'btn btn-sec', () => contexte.naviguer('festival', { matiere })));

  const corps = el('div', 'bilan-corps');
  corps.append(perso, texte, actions);
  section.append(el('div', 'bilan-rayons'), corps);
  zone.replaceChildren(section);
  if (profil?.classe === 'cp') void parler(titre, 'fr');

  return () => {
    bacoti.nettoyer();
    zone.replaceChildren();
  };
};

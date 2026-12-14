// T11 Battle : duel en famille, deux enfants sur le même appareil, calcul mental, une question chacun à son tour.
// Rien n'est enregistré : ni surnoms, ni scores, ni Cotis.
import './battle.css';
import { libelleClasse, type Ecran } from '../app';
import { dessinerBacoti } from '../bacoti/bacoti';
import { NIVEAUX } from '../donnees/modele';
import { MANCHES, chronoDuTour, ordreDesTours, reglesDesJoueurs, vainqueur, type Joueur } from '../jeu/battle';
import type { Niveau } from '../jeu/banque';
import { codesGenerateurs, genererQuestion } from '../jeu/generateurs';
import { bouton, el, ic } from './festival';
import { jouerMorceau } from './morceau';

const LONGUEUR_SURNOM = 20;
const ENCHAINER_MS = 1200;

interface Duel {
  surnoms: [string, string];
  classes: [Niveau, Niveau];
  handicap: boolean;
}

/** Code du générateur d'une question (`ECH-<niveau>-<code>-<valeurs>`) ; les codes peuvent contenir un tiret. */
function codeDe(id: string, niveau: Niveau): string | undefined {
  const fin = id.split('-').slice(2).join('-');
  return codesGenerateurs(niveau, 'normal').filter((c) => fin.startsWith(`${c}-`)).sort((a, b) => b.length - a.length)[0];
}

export const ecran: Ecran =(zone, contexte) => {
  const { stockage } = contexte;
  const profil = stockage.lireProfil();
  const duel: Duel = {
    surnoms: [profil?.prenom ?? '', ''],
    classes: [profil?.classe ?? 'cp', profil?.classe ?? 'cp'],
    handicap: false,
  };
  let nettoyer = () => {};

  const afficher = (contenu: HTMLElement, nettoyage = () => {}) => {
    nettoyer();
    nettoyer = nettoyage;
    zone.replaceChildren(contenu);
  };
  const retour = () => contexte.naviguer('accueil');
  const nom = (joueur: Joueur) => duel.surnoms[joueur].trim() || `Joueur ${joueur + 1}`;

  preparer();
  return () => {
    nettoyer();
    zone.replaceChildren();
  };

  // ---------- Préparation ----------
  function preparer() {
    const section = el('section', 'ecran battle');
    const titre = el('h1', 'titre battle-titre', 'Battle');
    const tete = el('header', 'concert-tete');
    const retourBtn = bouton('', 'btn btn-sec btn-rond', retour);
    retourBtn.append(ic('i-retour'));
    retourBtn.setAttribute('aria-label', 'Retour à l’accueil');
    tete.append(retourBtn, titre);

    const joueurs = el('div', 'battle-joueurs');
    for (const joueur of [0, 1] as const) joueurs.append(carteJoueur(joueur));

    const caseHandicap = el('input');
    caseHandicap.type = 'checkbox';
    caseHandicap.checked = duel.handicap;
    caseHandicap.addEventListener('change', () => { duel.handicap = caseHandicap.checked; });
    const handicap = el('label', 'inter battle-handicap');
    handicap.append(el('span', '', 'Handicap : chacun joue sa classe, le plus jeune a plus de temps'), caseHandicap);

    const jouer = bouton('C’est parti !', 'btn btn-geant', () => lancer());
    jouer.append(ic('i-suivant'));
    const corps = el('div', 'concert-corps battle-corps');
    corps.append(joueurs, handicap, jouer);
    section.append(tete, corps);
    afficher(section);
    titre.tabIndex = -1;
    titre.focus();
  }

  function carteJoueur(joueur: Joueur): HTMLElement {
    const carte = el('div', 'panneau battle-joueur');
    carte.setAttribute('role', 'group');
    carte.setAttribute('aria-labelledby', `battle-j${joueur}`);
    const champ = el('input', 'saisie');
    champ.id = `battle-surnom-${joueur}`;
    champ.autocomplete = 'off';
    champ.maxLength = LONGUEUR_SURNOM;
    champ.value = duel.surnoms[joueur];
    champ.placeholder = `Joueur ${joueur + 1}`;
    champ.addEventListener('input', () => { duel.surnoms[joueur] = champ.value; });
    const etiquette = el('label', 'titre', `Joueur ${joueur + 1}`);
    etiquette.id = `battle-j${joueur}`;
    etiquette.htmlFor = champ.id;

    const tuiles = el('div', 'battle-classes');
    for (const niveau of NIVEAUX) {
      const t = bouton(libelleClasse(niveau), 'tuile-classe petite', () => {
        duel.classes[joueur] = niveau;
        for (const autre of tuiles.children) autre.setAttribute('aria-pressed', String(autre === t));
      });
      t.setAttribute('aria-pressed', String(niveau === duel.classes[joueur]));
      tuiles.append(t);
    }
    carte.append(etiquette, champ, el('p', 'battle-classe-question', 'Quelle classe ?'), tuiles);
    return carte;
  }

  // ---------- Parties ----------
  function lancer() {
    const regles = reglesDesJoueurs(duel.classes, duel.handicap);
    const scores: [number, number] = [0, 0];
    const tours = ordreDesTours();
    let tour = 0;
    const posees = new Set<string>();
    let precedent: string | undefined;

    const suivant = () => {
      if (tour >= tours.length) return fin(scores);
      const joueur = tours[tour];
      passerAppareil(joueur, () => jouerTour(joueur));
    };

    const jouerTour = (joueur: Joueur) => {
      const manche = Math.floor(tour / 2) + 1;
      const { niveau, coefChrono } = regles[joueur];
      let donnee = false;
      afficher(el('div'));
      nettoyer = jouerMorceau(zone, {
        stockage, niveau, prenom: nom(joueur), unEssai: true, aides: false, enregistrer: false, enchainer: ENCHAINER_MS,
        titre: () => `Joueur ${joueur + 1} : ${nom(joueur)} · ${manche} / ${MANCHES}`,
        prochaine: () => {
          if (donnee) return null;
          donnee = true;
          const question = genererQuestion(niveau, 'normal', Math.random, undefined, { code: precedent, ids: posees });
          posees.add(question.id);
          precedent = codeDe(question.id, niveau);
          return { ...question, chronoSecondes: chronoDuTour(question.chronoSecondes, coefChrono) };
        },
        surFin: (resultat) => {
          scores[joueur] += resultat.bonnes;
          tour += 1;
          suivant();
        },
      });
    };

    suivant();
  }

  function passerAppareil(joueur: Joueur, commencer: () => void) {
    const section = el('section', 'ecran battle');
    const titre = el('h1', 'titre battle-passe', `À toi, ${nom(joueur)} !`);
    const prets = bouton('Prêt', 'btn btn-geant', commencer);
    prets.append(ic('i-suivant'));
    const corps = el('div', 'concert-corps battle-corps battle-centre');
    corps.append(titre, prets);
    section.append(corps);
    afficher(section);
    prets.focus();
  }

  // ---------- Fin ----------
  function fin(scores: [number, number]) {
    const gagnant = vainqueur(scores);
    const section = el('section', 'ecran battle');
    const perso = el('div', 'battle-perso');
    const bacoti = dessinerBacoti(perso, {
      expression: 'X06', moinsAnimations: profil?.reglages.moinsAnimations,
    });
    const titre = el('h1', 'titre battle-passe', gagnant === null ? 'Égalité !' : `${nom(gagnant)} gagne !`);
    const resultats = el('ul', 'battle-scores');
    for (const joueur of [0, 1] as const) {
      const li = el('li', gagnant === joueur ? 'gagnant' : '');
      li.append(el('span', 'battle-score-nom', nom(joueur)), el('span', 'chiffre', `${scores[joueur]} / ${MANCHES}`));
      resultats.append(li);
    }
    const actions = el('div', 'battle-actions');
    const revanche = bouton('Revanche', 'btn btn-geant', lancer);
    actions.append(revanche, bouton('Retour à l’accueil', 'btn btn-sec', retour));
    const corps = el('div', 'concert-corps battle-corps battle-centre');
    corps.append(perso, titre, resultats, actions);
    section.append(corps);
    afficher(section, bacoti.nettoyer);
    titre.tabIndex = -1;
    titre.focus();
  }
};

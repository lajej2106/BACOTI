// E2 La Balance : l'échauffement du jour. Trois temps : l'accueil (jouer ou passer contre des Cotis), 3 minutes de
// de questions (maths et autres matières) toujours en Normal, jouées par `jouerMorceau`, puis le petit bilan.
import './echauffement.css';
import { ageDe, type Age, type Ecran } from '../app';
import { dessinerBacoti } from '../bacoti/bacoti';
import { lireBanques } from '../contenu';
import type { Banque } from '../jeu/banque';
import { codeDe } from '../jeu/generateurs';
import { parmi } from '../jeu/generateurs/commun';
import { questionEchauffementMaths } from '../jeu/generateurs/echauffement';
import { finEchauffement, jourDeJeu } from '../jeu/echauffement';
import { prixPasserEchauffement } from '../jeu/economie';
import { parler } from '../voix';
import { jouerMorceau } from './morceau';
import { bouton, el, ic, styleDe } from './festival';

const DUREE_MINUTES = 3;
const DUREE_MS = DUREE_MINUTES * 60 * 1000;
const FLAMMES_MAX = 7;
const PHRASES: Record<Age, (prix: number) => string> = {
  petit: () => 'On s’échauffe !',
  moyen: () => 'La Balance, 3 minutes, et on lance le concert !',
  grand: (prix) => `Balance de 3 min. Sinon c’est ${prix} Cotis, à toi de voir.`,
};
const TITRE = '3 minutes d’échauffement et on lance le concert !';

function minutesSecondes(ms: number): string {
  const secondes = Math.ceil(Math.max(0, ms) / 1000);
  return `${Math.floor(secondes / 60)}:${String(secondes % 60).padStart(2, '0')}`;
}

export const ecran: Ecran = (zone, contexte) => {
  const { stockage } = contexte;
  const profil = stockage.lireProfil();
  if (!profil) {
    contexte.naviguer('titre');
    return () => {};
  }
  const niveau = profil.classe;
  const moinsAnimations = profil.reglages.moinsAnimations;
  const style = styleDe(stockage.lirePartie(niveau).bacoti.style);
  let nettoyerPhase = () => {};

  const phase = (jouer: () => () => void) => {
    nettoyerPhase();
    nettoyerPhase = jouer();
  };
  accueil();
  return () => nettoyerPhase();

  /** Section d'un temps de l'écran : Bacoti à gauche, le titre (et son haut-parleur) puis le contenu à droite. */
  function section(expression: 'X12' | 'X05', titre: string, lire: HTMLElement | null, ...contenu: Node[]): () => void {
    const perso = el('div', 'echauf-perso');
    const bacoti = dessinerBacoti(perso, { expression, style, moinsAnimations });
    const h1 = el('h1', 'titre echauf-titre', titre);
    h1.tabIndex = -1;
    const ligne = el('div', 'echauf-titre-ligne');
    ligne.append(h1);
    if (lire) ligne.append(lire);
    const texte = el('div', 'echauf-texte');
    texte.append(ligne, ...contenu);
    const grille = el('div', 'echauf-grille');
    grille.append(perso, texte);
    const racine = el('section', 'ecran echauf');
    racine.append(grille);
    zone.replaceChildren(racine);
    h1.focus({ preventScroll: true });
    return () => {
      bacoti.nettoyer();
      zone.replaceChildren();
    };
  }

  function serieDe(serie: number): HTMLElement {
    const flammes = el('span', 'serie-flammes');
    flammes.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < Math.min(serie, FLAMMES_MAX); i++) flammes.append(ic('i-flamme', 'serie-flamme'));
    const p = el('p', 'serie');
    p.append(flammes, 'Tournée sans pause : ', el('span', 'chiffre', String(serie)));
    return p;
  }

  function accueil() {
    const partie = stockage.lirePartie(niveau);
    const dejaFait = partie.echauffement.dernierJour === jourDeJeu(new Date());
    const prix = prixPasserEchauffement(partie.cotis);
    const bulle = el('p', 'bulle', PHRASES[ageDe(niveau)](prix));

    const actions = el('div', 'echauf-actions');
    const jouer = bouton('C’est parti', 'btn btn-geant', () => phase(seance));
    jouer.prepend(ic('i-jouer'));
    actions.append(jouer);
    // Passer n'a de sens que tant que l'échauffement du jour n'est pas fait.
    if (!dejaFait) {
      const manque = prix - partie.cotis;
      const passer = bouton(manque > 0 ? `Encore ${manque} Cotis` : `Passer (${prix} Cotis)`, 'btn btn-discret', passerLEchauffement);
      passer.disabled = manque > 0;
      if (manque > 0) passer.setAttribute('aria-label', `Passer coûte ${prix} Cotis : encore ${manque} Cotis`);
      actions.append(passer);
    }

    const lire = bouton('', 'btn btn-sec btn-rond que-petit', () => void parler(TITRE, 'fr', { obligatoire: true }));
    lire.setAttribute('aria-label', 'Écouter');
    lire.append(ic('i-hp'));
    if (dejaFait) actions.append(bouton('Retour à l’accueil', 'btn btn-discret', () => contexte.naviguer('accueil')));
    phase(() => section('X12', TITRE, lire, bulle, serieDe(partie.echauffement.serie), actions));
  }

  function passerLEchauffement() {
    const { partie } = finEchauffement(stockage.lirePartie(niveau), { maintenant: new Date(), passe: true });
    if (partie.cotis < 0) return; // le solde ne paie pas le saut
    stockage.ecrirePartie(niveau, partie);
    contexte.naviguer('accueil');
  }

  function seance(): () => void {
    let justes = 0;
    const dejaFait = stockage.lirePartie(niveau).echauffement.dernierJour === jourDeJeu(new Date());
    const dejaPosees = new Set<string>();
    let precedente: { code?: string } = {};
    let rang = 0;
    // QCM relus et de difficulté Normal des matières autres que les maths, pour la classe de l'enfant.
    const autres = lireBanques().map((b) => b.contenu as Banque)
      .filter((b) => b.plateau.niveau === niveau && b.plateau.matiere !== 'maths')
      .flatMap((b) => b.exercices)
      .filter((e) => e.type === 'qcm' && e.intensite === 'normal' && e.statut === 'relu');
    const fin = performance.now() + DUREE_MS;

    const chrono = el('p', 'echauf-chrono');
    const reste = el('span', 'chiffre');
    const resteLu = el('span', 'sr', 'Temps restant ');
    chrono.append(resteLu, reste);
    const jeu = el('div');
    zone.replaceChildren(chrono, jeu);

    const nettoyerMorceau = jouerMorceau(jeu, {
      stockage, niveau,
      aides: false,
      enregistrer: false,
      enchainer: 800,
      unEssai: true,
      // Sortir n'est permis que si l'échauffement du jour est fait : sinon ce serait un moyen de contourner « Passer ».
      quitter: dejaFait ? { libelle: 'Arrêter', action: () => contexte.naviguer('accueil') } : undefined,
      titre: () => 'La Balance',
      // Les 3 minutes écoulées, la question en cours se termine puis la séance s'arrête.
      // Une question sur deux en maths, l'autre dans une autre matière (maths seulement s'il n'y en a plus).
      prochaine: () => {
        if (performance.now() >= fin) return null;
        rang += 1;
        const restantes = autres.filter((q) => !dejaPosees.has(q.id));
        const autre = rang % 2 === 0 && restantes.length > 0 ? parmi(Math.random, restantes) : undefined;
        const question = autre ?? questionEchauffementMaths(niveau, Math.random, { code: precedente.code, ids: dejaPosees });
        dejaPosees.add(question.id);
        if (!autre) precedente = { code: codeDe(question) };
        return question;
      },
      surReponse: (juste) => {
        if (juste) justes += 1;
      },
      surFin: terminer,
    });

    const tic = () => {
      const ms = fin - performance.now();
      reste.textContent = minutesSecondes(ms);
    };
    tic();
    const minuteur = setInterval(tic, 250);
    return () => {
      clearInterval(minuteur);
      nettoyerMorceau();
      zone.replaceChildren();
    };

    function terminer() {
      const { partie, cotis } = finEchauffement(stockage.lirePartie(niveau), { maintenant: new Date(), passe: false });
      stockage.ecrirePartie(niveau, partie);
      phase(() => bilan(justes, cotis, partie.echauffement.serie));
    }
  }

  function bilan(justes: number, cotis: number, serie: number): () => void {
    const resultat = el('p', 'echauf-justes');
    resultat.append(el('span', 'chiffre', String(justes)), ` juste${justes > 1 ? 's' : ''}`);
    const gain = el('p', 'echauf-gain');
    gain.hidden = cotis <= 0;
    gain.append(ic('i-coti'), el('span', 'chiffre', `+${cotis}`), el('span', 'sr', ' Cotis'));
    const suite = bouton('Lancer le concert', 'btn btn-geant', () => contexte.naviguer('accueil'));
    suite.append(ic('i-suivant'));
    const actions = el('div', 'echauf-actions');
    actions.append(suite);
    const nettoyer = section('X05', 'La Balance est faite !', null, resultat, gain, serieDe(serie), actions);
    suite.focus();
    return nettoyer;
  }
};

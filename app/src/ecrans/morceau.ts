// E6 Morceau : joue un parcours de 10 cases (consigne lue, chrono, aides, réessai, explication pas à pas),
// enregistre le résultat puis ouvre le bilan (E7).
import './morceau.css';
import type { Ecran } from '../app';
import { STYLES, dessinerBacoti, type ExpressionId, type StyleId } from '../bacoti/bacoti';
import { afficherCase } from '../cases';
import { melanger } from '../cases/glisser';
import type { Exercice, Intensite } from '../jeu/banque';
import { corriger } from '../jeu/correction';
import { prixAide, type Aide } from '../jeu/economie';
import { apresReponse, resultatParcours, texteBonneReponse, tirerParcours } from '../jeu/parcours';
import { arreter, parler } from '../voix';
import { bouton, el, enTete, ic, phrases, trouverBanque } from './festival';

const TEMPS_BONUS_SECONDES = 15;
const FIN_EXPLICATION = 'Cette question reviendra plus tard';
const ATTENTE: Record<Intensite, ExpressionId> = { normal: 'X02', bouillant: 'X14', feu: 'X15' };
const AIDES: { aide: Aide; nom: string; icone: string }[] = [
  { aide: 'puce', nom: 'La puce à l’oreille', icone: 'i-oreille' },
  { aide: 'tri', nom: 'Le Tri du DJ', icone: 'i-dj' },
  { aide: 'temps', nom: 'Temps bonus', icone: 'i-chrono' },
  { aide: 'souffleur', nom: 'Le Souffleur', icone: 'i-souffleur' },
];

type Etat = 'attente' | 'juste' | 'explication' | 'souffle';

export const ecran: Ecran = (zone, contexte, params) => {
  const matiere = String(params.matiere ?? '');
  const plateauId = String(params.plateau ?? '');
  const intensite = String(params.intensite ?? 'normal') as Intensite;
  const profil = contexte.stockage.lireProfil();
  const banque = trouverBanque(plateauId);
  if (!profil || !banque) {
    contexte.naviguer(profil ? 'festival' : 'titre', { matiere });
    return () => {};
  }
  const niveau = profil.classe;
  const auCP = niveau === 'cp';
  const dits = phrases(niveau);
  const lirePartie = () => contexte.stockage.lirePartie(niveau);
  const ecrirePartie = (modifier: (p: ReturnType<typeof lirePartie>) => void) => {
    const partie = lirePartie();
    modifier(partie);
    contexte.stockage.ecrirePartie(niveau, partie);
    return partie;
  };
  const styleLu = lirePartie().bacoti.style;
  const style = STYLES.some((s) => s.id === styleLu) ? (styleLu as StyleId) : undefined;

  const cases = tirerParcours(banque.exercices, intensite, lirePartie().casesARevoir[plateauId] ?? []);
  const usages: Record<Aide, number> = { puce: 0, tri: 0, temps: 0, souffleur: 0 };
  const aRevoir = new Set<string>();
  const reussies = new Set<string>();
  let bonnes = 0;

  // Morceau en cours
  let index = 0;
  let etat: Etat = 'attente';
  let erreur = false;
  let aidesDeLaCase = new Set<Aide>();
  let nettoyerCase = () => {};
  let caseAffichee: Exercice | undefined; // l'exercice tel qu'affiché (choix réduits par le Tri du DJ)
  let finChrono = 0;
  let minuteur: ReturnType<typeof setInterval> | undefined;

  const section = el('section', `ecran morceau amb-${intensite}`);
  const compteur = el('span', 'chiffre');
  const titreMorceau = el('p', 'titre morceau-num');
  titreMorceau.append('Morceau ', compteur);
  const quitter = { libelle: 'Quitter le concert', action: () => contexte.naviguer('ambiance', { matiere, plateau: plateauId }) };
  let tete = enTete(titreMorceau, quitter, lirePartie().cotis);
  const temps = el('progress', 'morceau-temps');
  temps.setAttribute('aria-label', 'Temps qui reste');
  const perso = el('div', 'morceau-perso');
  const bacoti = dessinerBacoti(perso, { expression: ATTENTE[intensite], ambiance: intensite, style, moinsAnimations: profil.reglages.moinsAnimations });
  const hp = boutonHautParleur(() => consigneOrale(cases[index]));
  hp.setAttribute('aria-label', 'Écouter la consigne');
  const notion = el('p', 'morceau-notion');
  const consigne = el('p', 'morceau-consigne');
  const enonce = el('h1', 'titre morceau-enonce');
  enonce.tabIndex = -1;
  const panneau = el('div', 'panneau morceau-question');
  const textes = el('div', 'morceau-textes');
  textes.append(notion, consigne, enonce);
  panneau.append(hp, textes);
  const bulle = el('p', 'bulle morceau-bulle');
  bulle.setAttribute('aria-live', 'polite');
  const haut = el('div', 'morceau-haut');
  haut.append(perso, panneau, bulle);
  const zoneCase = el('div', 'morceau-case');
  const aides = el('div', 'morceau-aides');
  aides.setAttribute('role', 'group');
  aides.setAttribute('aria-label', 'Aides');
  const suite = el('div', 'morceau-suite');
  const corps = el('div', 'concert-corps morceau-corps');
  corps.append(haut, zoneCase, aides, suite);
  section.append(tete, temps, corps);
  zone.replaceChildren(section);

  if (cases.length === 0) {
    enonce.textContent = 'Les morceaux de cette ambiance arrivent bientôt.';
    hp.hidden = true;
    temps.hidden = true;
    suite.append(bouton('Retour', 'btn btn-geant', quitter.action));
    return nettoyer;
  }
  commencerCase();
  return nettoyer;

  function nettoyer() {
    arreterChrono();
    arreter();
    nettoyerCase();
    bacoti.nettoyer();
    zone.replaceChildren();
  }

  function dire(texte: string, expression: ExpressionId) {
    bulle.textContent = texte;
    bacoti.changer({ expression });
    if (auCP && texte) void parler(texte, 'fr');
  }

  function majCotis() {
    const nouvelle = enTete(titreMorceau, quitter, lirePartie().cotis);
    tete.replaceWith(nouvelle);
    tete = nouvelle;
  }

  function commencerCase() {
    const ex = cases[index];
    etat = 'attente';
    zoneCase.inert = false;
    erreur = false;
    aidesDeLaCase = new Set();
    compteur.textContent = `${index + 1} / ${cases.length}`;
    // Une notion d'une classe au-dessus est toujours annoncée à l'enfant.
    notion.textContent = ex.notionSuperieure ? `Notion de ${ex.notionSuperieure}` : '';
    notion.hidden = !ex.notionSuperieure;
    // Sans énoncé (texte à trous, à corriger…), la consigne devient le titre de la question.
    consigne.textContent = ex.enonce ? ex.consigne : '';
    consigne.hidden = !ex.enonce;
    enonce.textContent = ex.enonce ?? ex.consigne;
    dire('', ATTENTE[intensite]);
    suite.replaceChildren();
    monterCase(ex);
    demarrerChrono();
    majAides();
    window.scrollTo(0, 0);
    enonce.focus({ preventScroll: true }); // le lecteur d'écran annonce la nouvelle question
    if (auCP) void parler(consigneOrale(ex), 'fr');
  }

  /** Une case ne répond qu'une fois : chaque nouvel essai la réaffiche. */
  function monterCase(affiche: Exercice) {
    caseAffichee = affiche;
    nettoyerCase();
    nettoyerCase = afficherCase(zoneCase, affiche, (reponse) => {
      if (etat !== 'attente') return;
      repondre(corriger(cases[index], reponse as never));
    });
  }

  function repondre(juste: boolean) {
    const ex = cases[index];
    const suiteCase = apresReponse(lirePartie().echecs[ex.id] ?? 0, juste);
    ecrirePartie((p) => {
      if (suiteCase.echecs > 0) p.echecs[ex.id] = suiteCase.echecs;
      else delete p.echecs[ex.id];
    });
    if (juste) {
      if (!erreur) {
        bonnes += 1;
        reussies.add(ex.id);
      }
      terminerCase('juste');
      dire(dits.bravo, 'X05');
      return;
    }
    erreur = true;
    aRevoir.add(ex.id);
    if (suiteCase.montrerExplication) {
      montrerExplication(ex);
      return;
    }
    dire(dits.erreur, 'X08');
    if (caseAffichee) monterCase(caseAffichee);
    demarrerChrono(); // nouvel essai, temps complet
  }

  function terminerCase(fin: Etat) {
    etat = fin;
    zoneCase.inert = fin !== 'explication'; // la case reste visible mais ne se touche plus (l'explication, si)
    arreterChrono();
    majAides();
    const continuer = bouton('Continuer', 'btn btn-geant', caseSuivante);
    continuer.append(ic('i-suivant'));
    suite.replaceChildren(continuer);
    continuer.focus();
  }

  function montrerExplication(ex: Exercice) {
    etat = 'explication';
    arreterChrono();
    majAides();
    nettoyerCase();
    nettoyerCase = () => {};
    const etapes = Array.isArray(ex.explication) ? ex.explication : [ex.explication];
    const titre = el('p', 'titre explication-titre');
    const liste = el('ol', 'explication-etapes');
    const boite = el('div', 'panneau explication');
    boite.append(titre, liste);
    zoneCase.replaceChildren(boite);
    dire('', 'X07');

    let montrees = 0;
    const etapeSuivante = () => {
      const texte = etapes[montrees];
      montrees += 1;
      titre.textContent = `Étape ${montrees} / ${etapes.length}`;
      liste.querySelector('.nouvelle')?.classList.remove('nouvelle');
      const li = el('li', 'nouvelle');
      const lire = boutonHautParleur(() => texte);
      lire.setAttribute('aria-label', 'Écouter cette étape');
      li.append(el('span', 'explication-num chiffre', String(montrees)), el('span', 'explication-texte', texte), lire);
      liste.append(li);
      if (auCP) void parler(texte, 'fr');
      if (montrees < etapes.length) {
        const b = bouton('Étape suivante', 'btn btn-geant', etapeSuivante);
        b.append(ic('i-suivant'));
        suite.replaceChildren(b);
        b.focus();
      } else {
        terminerCase('explication');
        dire(FIN_EXPLICATION, 'X07');
      }
    };
    etapeSuivante();
  }

  function caseSuivante() {
    index += 1;
    if (index < cases.length) {
      commencerCase();
      return;
    }
    finirParcours();
  }

  function finirParcours() {
    const dejaValide = lirePartie().progression[plateauId]?.[intensite]?.valide ?? false;
    const resultat = resultatParcours({ bonnes, cases: cases.length, intensite, dejaValide });
    ecrirePartie((p) => {
      const avant = p.progression[plateauId]?.[intensite];
      p.progression[plateauId] = {
        ...p.progression[plateauId],
        [intensite]: {
          meilleureNote: Math.max(avant?.meilleureNote ?? 0, resultat.note),
          valide: (avant?.valide ?? false) || resultat.valide,
          parcours: (avant?.parcours ?? 0) + 1,
        },
      };
      p.cotis += resultat.gain;
      const liste = (p.casesARevoir[plateauId] ?? []).filter((id) => !reussies.has(id) && !aRevoir.has(id));
      p.casesARevoir[plateauId] = [...liste, ...aRevoir];
    });
    contexte.naviguer('bilan', { matiere, plateau: plateauId, intensite, ...resultat });
  }

  // ---------- Chrono ----------
  function demarrerChrono() {
    arreterChrono();
    const secondes = cases[index].chronoSecondes;
    temps.hidden = !secondes;
    if (!secondes) return;
    finChrono = performance.now() + secondes * 1000;
    temps.max = secondes * 1000;
    const tic = () => {
      const reste = finChrono - performance.now();
      temps.max = Math.max(temps.max, reste);
      temps.value = Math.max(0, reste);
      if (reste <= 0 && etat === 'attente') repondre(false); // temps écoulé = réponse fausse
    };
    tic();
    minuteur = setInterval(tic, 100);
  }

  function arreterChrono() {
    clearInterval(minuteur);
    minuteur = undefined;
  }

  // ---------- Aides ----------
  function aideDisponible(aide: Aide, ex: Exercice): boolean {
    if (aide === 'tri') return (ex.type === 'qcm' || ex.type === 'ecouter') && ex.choix.length > 2;
    if (aide === 'temps') return Boolean(ex.chronoSecondes);
    if (aide === 'souffleur') return texteBonneReponse(ex) !== '';
    return true;
  }

  function majAides() {
    const ex = cases[index];
    const solde = lirePartie().cotis;
    aides.replaceChildren();
    for (const { aide, nom, icone } of AIDES) {
      if (!aideDisponible(aide, ex)) continue;
      const prix = prixAide(aide, usages[aide]);
      const b = bouton('', 'aide', () => utiliserAide(aide));
      const cout = el('span', 'prix');
      cout.append(ic('i-coti'), el('span', 'chiffre', String(prix)));
      b.append(ic(icone, 'aide-ic'), el('span', 'aide-nom pas-petit', nom), cout);
      const unique = aide === 'puce' || aide === 'tri';
      b.disabled = etat !== 'attente' || (unique && aidesDeLaCase.has(aide)) || solde < prix;
      b.setAttribute('aria-label', solde < prix ? `${nom}, ${prix} Cotis : encore ${prix - solde} Cotis` : `${nom}, ${prix} Cotis`);
      aides.append(b);
    }
  }

  function utiliserAide(aide: Aide) {
    const ex = cases[index];
    const prix = prixAide(aide, usages[aide]);
    if (etat !== 'attente' || lirePartie().cotis < prix) return;
    ecrirePartie((p) => { p.cotis -= prix; });
    usages[aide] += 1;
    aidesDeLaCase.add(aide);
    majCotis();

    if (aide === 'puce') dire(ex.indice, 'X11');
    if (aide === 'temps') finChrono += TEMPS_BONUS_SECONDES * 1000;
    if (aide === 'tri' && (ex.type === 'qcm' || ex.type === 'ecouter')) monterCase({ ...ex, choix: trierChoix(ex.choix, ex.reponse) });
    if (aide === 'souffleur') {
      // La case compte comme réussie (aide = réussite), mais elle reviendra pour être faite seule.
      bonnes += 1;
      aRevoir.add(ex.id);
      ecrirePartie((p) => { delete p.echecs[ex.id]; });
      terminerCase('souffle');
      dire(`La réponse : ${texteBonneReponse(ex)}`, 'X11');
      return;
    }
    majAides();
  }
};

function boutonHautParleur(texte: () => string): HTMLButtonElement {
  const b = bouton('', 'btn btn-sec btn-rond', () => void parler(texte(), 'fr'));
  b.append(ic('i-hp'));
  return b;
}

function consigneOrale(ex: Exercice): string {
  return ex.consigneOrale ?? ex.consigne;
}

/** Le Tri du DJ : retire la moitié des mauvaises réponses (arrondi au-dessus), en en laissant toujours une. */
function trierChoix(choix: string[], bonne: string): string[] {
  const mauvaises = choix.filter((c) => c !== bonne);
  const aRetirer = Math.min(Math.ceil(mauvaises.length / 2), mauvaises.length - 1);
  const retirees = new Set(melanger(mauvaises).slice(0, aRetirer));
  return choix.filter((c) => !retirees.has(c));
}

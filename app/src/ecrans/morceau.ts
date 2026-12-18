// E6 Morceau. `jouerMorceau` joue une suite de cases (consigne lue, chrono, aides, réessai, explication pas à pas) :
// il sert au concert (l'écran ci-dessous, sans chrono), à l'échauffement et à la Battle (avec chrono). L'écran tire les 10 cases,
// enregistre le résultat puis ouvre le bilan (E7).
import './morceau.css';
import { phrases, type Contexte, type Ecran } from '../app';
import { dessinerBacoti, type ExpressionId } from '../bacoti/bacoti';
import { afficherCase } from '../cases';
import { melanger } from '../cases/glisser';
import type { Exercice, Intensite, Niveau } from '../jeu/banque';
import { corriger } from '../jeu/correction';
import { prixAide, type Aide } from '../jeu/economie';
import { personnaliser, remplacerPrenom } from '../jeu/personnaliser';
import { apresReponse, appliquerFinParcours, resultatParcours, texteBonneReponse, tirerParcours } from '../jeu/parcours';
import { arreter, parler } from '../voix';
import { bouton, el, enTete, ic, pastilleCotis, styleDe, trouverBanque } from './festival';

/** Temps ajouté à `enchainer` après une réponse fausse, pour lire la bonne réponse. */
const LECTURE_BONNE_REPONSE_MS = 2500;
const FIN_EXPLICATION = 'Cette question reviendra plus tard';
const ATTENTE: Record<Intensite, ExpressionId> = { normal: 'X02', bouillant: 'X14', feu: 'X15' };
const AIDES: { aide: Aide; nom: string; icone: string }[] = [
  { aide: 'puce', nom: 'La puce à l’oreille', icone: 'i-oreille' },
  { aide: 'tri', nom: 'Le Tri du DJ', icone: 'i-dj' },
  { aide: 'souffleur', nom: 'Le Souffleur', icone: 'i-souffleur' },
];

export interface OptionsMorceau {
  stockage: Contexte['stockage'];
  /** Classe jouée : voix automatique au CP, phrases de Bacoti, Cotis des aides. */
  niveau: Niveau;
  /** Case suivante ; appelée au départ puis après chaque case terminée. `null` : fin du morceau. */
  prochaine(): Exercice | null;
  /** Nombre de cases prévu, pour « Morceau 3 / 10 » (absent : « Morceau 3 »). */
  total?: number;
  /** Titre de la case n (1, 2…) ; remplace « Morceau n / total » (ex. « Joueur 2 »). */
  titre?(numero: number): string;
  /** Ambiance de Bacoti et du fond ; défaut : normal. */
  intensite?: Intensite;
  /** Aides payées en Cotis de la classe ; défaut : oui. */
  aides?: boolean;
  /** Garde le compteur d'échecs de chaque case dans la partie (au 3e, explication) ; défaut : oui. */
  enregistrer?: boolean;
  /** Temps par question en secondes, à la place du `chronoSecondes` de l'exercice. */
  chronoParQuestion?: number;
  /** Pas de chrono, quel que soit le `chronoSecondes` de l'exercice (leçon d'un plateau) ; défaut : non. */
  sansChrono?: boolean;
  /** Passe seul à la case suivante au bout de ce délai (ms) après une bonne réponse, sans « Continuer » ;
   *  avec `unEssai`, aussi après une fausse, 2,5 s plus tard pour laisser lire la bonne réponse. */
  enchainer?: number;
  /** Une seule réponse par case : pas de réessai ni d'explication ; un faux (ou temps écoulé) montre la bonne réponse, puis on passe. */
  unEssai?: boolean;
  /** Prénom mis à la place de {prenom} dans les textes ; défaut : celui du profil (Battle : surnom du joueur). */
  prenom?: string;
  /** Bouton retour de l'en-tête (absent : pas de bouton). */
  quitter?: { libelle: string; action(): void };
  /** À chaque essai : juste ou faux (temps écoulé = faux ; Souffleur = juste). */
  surReponse?(juste: boolean, exercice: Exercice): void;
  surFin(resultat: ResultatMorceau): void;
}

export interface ResultatMorceau {
  /** Cases justes au premier essai (aides et Souffleur compris s'ils viennent avant toute erreur). */
  bonnes: number;
  cases: number;
  /** Ids réussis sans erreur. */
  reussies: string[];
  /** Ids ratés au moins une fois, expliqués ou soufflés : à reproposer. */
  aRevoir: string[];
}

type Etat = 'attente' | 'juste' | 'faux' | 'explication' | 'souffle';

/** Joue des cases jusqu'à ce que `prochaine()` rende `null`, puis appelle `surFin`. Renvoie le nettoyage. */
export function jouerMorceau(zone: HTMLElement, options: OptionsMorceau): () => void {
  const { stockage, niveau } = options;
  const intensite = options.intensite ?? 'normal';
  const avecAides = options.aides ?? true;
  const enregistrer = options.enregistrer ?? true;
  const auCP = niveau === 'cp';
  const prenom = options.prenom ?? stockage.lireProfil()?.prenom ?? '';
  const dits = phrases(niveau);
  const lirePartie = () => stockage.lirePartie(niveau);
  const ecrirePartie = (modifier: (p: ReturnType<typeof lirePartie>) => void) => {
    const partie = lirePartie();
    modifier(partie);
    stockage.ecrirePartie(niveau, partie);
  };
  const style = styleDe(lirePartie().bacoti.style);
  const echecsEnMemoire = new Map<string, number>();
  const lireEchecs = (id: string) => (enregistrer ? lirePartie().echecs[id] : echecsEnMemoire.get(id)) ?? 0;
  const ecrireEchecs = (id: string, n: number) => {
    if (!enregistrer) echecsEnMemoire.set(id, n);
    else ecrirePartie((p) => {
      if (n > 0) p.echecs[id] = n;
      else delete p.echecs[id];
    });
  };

  const usages: Record<Aide, number> = { puce: 0, tri: 0, souffleur: 0 };
  const aRevoir = new Set<string>();
  const reussies = new Set<string>();
  let bonnes = 0;
  let numero = 0;
  let fini = false;

  // Case en cours
  let original: Exercice; // tel que dans la banque : sert à la correction
  let ex: Exercice; // tel que montré et lu : {prenom} remplacé
  let etat: Etat = 'attente';
  let erreur = false;
  let aidesDeLaCase = new Set<Aide>();
  let nettoyerCase = () => {};
  let caseAffichee: Exercice; // l'exercice tel qu'affiché (choix réduits par le Tri du DJ)
  let finChrono = 0;
  let minuteur: ReturnType<typeof setInterval> | undefined;
  let enchainement: ReturnType<typeof setTimeout> | undefined;

  const section = el('section', `ecran morceau amb-${intensite}`);
  const titreMorceau = el('p', 'titre morceau-num');
  let tete = creerTete();
  const temps = el('progress', 'morceau-temps');
  temps.setAttribute('aria-label', 'Temps qui reste');
  const perso = el('div', 'morceau-perso');
  const profil = stockage.lireProfil();
  const bacoti = dessinerBacoti(perso, { expression: ATTENTE[intensite], ambiance: intensite, style, moinsAnimations: profil?.reglages.moinsAnimations });
  const hp = boutonHautParleur(() => consigneOrale(ex));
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
  aides.hidden = !avecAides;
  const suite = el('div', 'morceau-suite');
  // Question et case défilent au besoin ; la barre des aides et de « Continuer » reste en bas, toujours visible.
  const corps = el('div', 'concert-corps morceau-corps');
  corps.append(haut, zoneCase);
  const defile = el('div', 'morceau-defile');
  defile.append(corps);
  const barre = el('div', 'morceau-barre');
  barre.append(aides, suite);
  section.append(tete, temps, defile, barre);
  zone.replaceChildren(section);

  // L'écran suit la partie visible (clavier de l'appareil ouvert ou non) : variables lues par morceau.css.
  const visible = window.visualViewport;
  visible?.addEventListener('resize', suivreZoneVisible);
  visible?.addEventListener('scroll', suivreZoneVisible);
  suivreZoneVisible();

  caseSuivante();
  return nettoyer;

  function suivreZoneVisible(e?: Event) {
    if (!visible || visible.scale > 1.01) return; // zoom au doigt : la page reste telle quelle
    section.style.setProperty('--hauteur-visible', `${visible.height}px`);
    section.style.setProperty('--haut-visible', `${visible.offsetTop}px`);
    if (e?.type === 'resize') garderChampVisible();
  }

  /** Le champ en cours de saisie et son bouton Valider restent dans la partie visible. */
  function garderChampVisible() {
    const actif = document.activeElement;
    if (actif instanceof HTMLInputElement && defile.contains(actif)) (actif.closest('form') ?? actif).scrollIntoView({ block: 'nearest' });
  }

  function nettoyer() {
    fini = true;
    visible?.removeEventListener('resize', suivreZoneVisible);
    visible?.removeEventListener('scroll', suivreZoneVisible);
    arreterChrono();
    clearTimeout(enchainement);
    arreter();
    nettoyerCase();
    bacoti.nettoyer();
    zone.replaceChildren();
  }

  function creerTete(): HTMLElement {
    const cotis = avecAides ? lirePartie().cotis : undefined;
    if (options.quitter) return enTete(titreMorceau, options.quitter, cotis);
    const t = el('header', 'concert-tete');
    t.append(titreMorceau);
    if (cotis !== undefined) t.append(pastilleCotis(cotis));
    return t;
  }

  function majCotis() {
    const nouvelle = creerTete();
    tete.replaceWith(nouvelle);
    tete = nouvelle;
  }

  function dire(texte: string, expression: ExpressionId) {
    bulle.textContent = texte;
    bacoti.changer({ expression });
    if (auCP && texte) void parler(texte, 'fr');
  }

  function caseSuivante() {
    if (fini) return;
    const prochaine = options.prochaine();
    if (!prochaine) {
      fini = true;
      arreterChrono();
      options.surFin({ bonnes, cases: numero, reussies: [...reussies], aRevoir: [...aRevoir] });
      return;
    }
    original = prochaine;
    ex = personnaliser(prochaine, prenom);
    numero += 1;
    commencerCase();
  }

  function commencerCase() {
    etat = 'attente';
    zoneCase.inert = false;
    erreur = false;
    aidesDeLaCase = new Set();
    titreMorceau.textContent = options.titre?.(numero) ?? `Morceau ${numero}${options.total ? ` / ${options.total}` : ''}`;
    // Une notion d'une classe au-dessus est toujours annoncée à l'enfant.
    notion.textContent = ex.notionSuperieure ? `Notion de ${ex.notionSuperieure}` : '';
    notion.hidden = !ex.notionSuperieure;
    // Sans énoncé (texte à trous, à corriger…), la consigne devient le titre de la question.
    consigne.textContent = ex.enonce ? ex.consigne : '';
    consigne.hidden = !ex.enonce;
    enonce.textContent = ex.enonce ?? ex.consigne;
    dire('', ATTENTE[intensite]);
    suite.replaceChildren();
    defile.scrollTop = 0;
    monterCase(ex);
    demarrerChrono();
    majAides();
    // Une case à champ le garde (clavier de l'appareil) ; sinon le lecteur d'écran annonce la nouvelle question.
    if (zoneCase.contains(document.activeElement)) garderChampVisible();
    else enonce.focus({ preventScroll: true });
    if (auCP) void parler(consigneOrale(ex), 'fr');
  }

  /** Une case ne répond qu'une fois : chaque nouvel essai la réaffiche. */
  function monterCase(affiche: Exercice) {
    caseAffichee = affiche;
    nettoyerCase();
    nettoyerCase = afficherCase(zoneCase, affiche, (reponse) => {
      if (etat !== 'attente') return;
      repondre(corriger(original, reponseDeLaBanque(reponse) as never));
    });
  }

  function repondre(juste: boolean) {
    const suiteCase = apresReponse(lireEchecs(ex.id), juste);
    ecrireEchecs(ex.id, suiteCase.echecs);
    options.surReponse?.(juste, ex);
    if (fini) return; // l'appelant a pu tout arrêter dans `surReponse`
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
    if (options.unEssai) {
      // Une seule réponse : la bonne s'affiche avant de passer.
      const bonne = remplacerPrenom(texteBonneReponse(original), prenom);
      dire(bonne ? `${dits.erreur} La réponse : ${bonne}` : dits.erreur, 'X08');
      terminerCase('faux');
      return;
    }
    if (suiteCase.montrerExplication) {
      montrerExplication();
      return;
    }
    dire(dits.erreur, 'X08');
    monterCase(caseAffichee);
    demarrerChrono(); // nouvel essai, temps complet
  }

  function terminerCase(fin: Etat) {
    etat = fin;
    zoneCase.inert = fin !== 'explication'; // la case reste visible mais ne se touche plus (l'explication, si)
    arreterChrono();
    majAides();
    if ((fin === 'juste' || fin === 'faux') && options.enchainer !== undefined) {
      suite.replaceChildren();
      enchainement = setTimeout(caseSuivante, options.enchainer + (fin === 'faux' ? LECTURE_BONNE_REPONSE_MS : 0));
      return;
    }
    const continuer = bouton('Continuer', 'btn btn-geant', caseSuivante);
    continuer.append(ic('i-suivant'));
    suite.replaceChildren(continuer);
    continuer.focus();
  }

  function montrerExplication() {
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
      li.scrollIntoView({ block: 'nearest' });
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

  /** Un choix affiché (prénom remplacé) redevient le choix de la banque, pour la correction. */
  function reponseDeLaBanque(reponse: unknown): unknown {
    if ((ex.type !== 'qcm' && ex.type !== 'ecouter') || (original.type !== 'qcm' && original.type !== 'ecouter')) return reponse;
    const i = ex.choix.indexOf(reponse as string);
    return i >= 0 ? original.choix[i] : reponse;
  }

  // ---------- Chrono ----------
  function demarrerChrono() {
    arreterChrono();
    const secondes = secondesDeLaCase();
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

  /** Temps de la case en secondes ; `undefined` : pas de chrono (leçon, ou case sans `chronoSecondes`). */
  function secondesDeLaCase(): number | undefined {
    return options.sansChrono ? undefined : options.chronoParQuestion ?? ex.chronoSecondes;
  }

  function arreterChrono() {
    clearInterval(minuteur);
    minuteur = undefined;
  }

  // ---------- Aides ----------
  function aideDisponible(aide: Aide): boolean {
    if (aide === 'tri') return (ex.type === 'qcm' || ex.type === 'ecouter') && ex.choix.length > 2;
    if (aide === 'souffleur') return texteBonneReponse(original) !== '';
    return true;
  }

  function majAides() {
    if (!avecAides) return;
    const solde = lirePartie().cotis;
    aides.replaceChildren();
    for (const { aide, nom, icone } of AIDES) {
      if (!aideDisponible(aide)) continue;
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
    const prix = prixAide(aide, usages[aide]);
    if (etat !== 'attente' || lirePartie().cotis < prix) return;
    ecrirePartie((p) => { p.cotis -= prix; });
    usages[aide] += 1;
    aidesDeLaCase.add(aide);
    majCotis();

    if (aide === 'puce') dire(ex.indice, 'X11');
    if (aide === 'tri' && (ex.type === 'qcm' || ex.type === 'ecouter') && (original.type === 'qcm' || original.type === 'ecouter')) {
      monterCase({ ...ex, choix: trierChoix(ex.choix, ex.choix[original.choix.indexOf(original.reponse)]) });
    }
    if (aide === 'souffleur') {
      // Avant toute erreur, la case compte comme réussie (aide = réussite) ; elle reviendra pour être faite seule.
      if (!erreur) bonnes += 1;
      aRevoir.add(ex.id);
      ecrireEchecs(ex.id, 0);
      options.surReponse?.(true, ex);
      if (fini) return;
      terminerCase('souffle');
      dire(`La réponse : ${remplacerPrenom(texteBonneReponse(original), prenom)}`, 'X11');
      return;
    }
    majAides();
  }
}

/** E6 : un concert de 10 cases tirées dans la banque du plateau, à l'intensité choisie. */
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
  const { stockage } = contexte;
  const quitter = { libelle: 'Quitter le concert', action: () => contexte.naviguer('ambiance', { matiere, plateau: plateauId }) };
  const cases = tirerParcours(banque.exercices, intensite, stockage.lirePartie(niveau).casesARevoir[plateauId] ?? []);

  if (cases.length === 0) {
    const section = el('section', 'ecran morceau');
    const corps = el('div', 'concert-corps');
    corps.append(el('h1', 'titre morceau-enonce', 'Les morceaux de cette ambiance arrivent bientôt.'),
      bouton('Retour', 'btn btn-geant', quitter.action));
    section.append(corps);
    zone.replaceChildren(section);
    return () => zone.replaceChildren();
  }

  const file = [...cases];
  return jouerMorceau(zone, {
    stockage, niveau, intensite, quitter, sansChrono: true,
    total: cases.length,
    prochaine: () => file.shift() ?? null,
    surFin: (fin) => {
      const partie = stockage.lirePartie(niveau);
      const dejaValide = partie.progression[plateauId]?.[intensite]?.valide ?? false;
      const resultat = resultatParcours({ bonnes: fin.bonnes, cases: fin.cases, intensite, dejaValide });
      stockage.ecrirePartie(niveau, appliquerFinParcours(partie, { plateauId, intensite, resultat, reussies: fin.reussies, aRevoir: fin.aRevoir }));
      contexte.naviguer('bilan', { matiere, plateau: plateauId, intensite, ...resultat });
    },
  });
};

function boutonHautParleur(texte: () => string): HTMLButtonElement {
  const b = bouton('', 'btn btn-sec btn-rond', () => void parler(texte(), 'fr', { obligatoire: true }));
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

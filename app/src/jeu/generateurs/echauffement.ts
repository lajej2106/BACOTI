// Maths de l'échauffement : QCM faciles, nombres entiers seulement (ni décimaux, ni fractions, ni problème à étapes).
import type { Banque, Exercice, Niveau, Qcm } from '../banque';
import { FAMILLE_DU_NIVEAU, genererQuestion, type Eviter } from './index';
import { choisirChoix, groupes, melanger, MOINS, parmi, type Famille, type Hasard } from './commun';

/**
 * Codes Normal retenus par fiche. Un code est exclu dès qu'une de ses formes a un décimal, une fraction ou plusieurs étapes.
 * - CP : tout le Normal (QCM déjà, entiers jusqu'à 100) ; PB1 et PBGROUPES n'ont qu'une opération.
 * - CM2 : exclus MOITIE (x,5), FRACDEC, FRACDEC-INV, FRACREL, FRACQ, PB-PART (fractions), DECENT, DECADD, MOITDEC (décimaux),
 *   COMPL et X10 et X5 (formes décimales possibles).
 * - 3e : exclus FRSIMP, FRCALC, FRNB (fractions), PUISS (10⁻ⁿ décimal), EQ (réponse « x = … »), PB-PROP (euros décimaux),
 *   PB-VIT (conversions d'unités en plusieurs étapes).
 */
export const CODES_ECHAUFFEMENT: Record<Famille, string[]> = {
  cp: ['TABLES', 'DOUBLE', 'PLUSMOINS', 'COMPL', 'AJOUTK', 'AJOUT9', 'DIZMOINS', 'SOMME', 'MOITIE', 'PB1', 'PBGROUPES'],
  cm2: ['TABLES', 'DOUBLE', 'PLUS9', 'PRODDIZ', 'DIV48', 'DISTRIB', 'PB-ACHAT', 'PB-PARTAGE', 'PB-ECART1', 'PB-FOIS'],
  '3e': ['REL', 'PRIO', 'RAC', 'VALX', 'POURC'],
};

const ESSAIS_MAX = 50;

/** Une saisie numérique devient un QCM de 4 choix (réponse ± 1, ± 2, ± 10, chiffres inversés) ; un QCM reste tel quel. */
export function enQcm(exercice: Exercice, hasard: Hasard): Qcm {
  if (exercice.type === 'qcm') return exercice;
  if (exercice.type !== 'saisie') throw new Error(`Pas de QCM possible pour ${exercice.id} (${exercice.type})`);
  const n = Number(exercice.reponse.replace(/\s/g, '').replace(MOINS, '-'));
  if (!Number.isInteger(n)) throw new Error(`Réponse non entière pour ${exercice.id} : ${exercice.reponse}`);
  const ecrire = (v: number) => {
    const chiffres = /\s/.test(exercice.reponse) ? groupes(String(Math.abs(v))) : String(Math.abs(v));
    return v < 0 ? `${MOINS}${chiffres}` : chiffres;
  };
  const signe = n < 0 ? -1 : 1;
  const [dizaine, unite] = [Math.floor(Math.abs(n) / 10), Math.abs(n) % 10];
  const inverse = Math.abs(n) >= 10 && Math.abs(n) < 100 ? [signe * (unite * 10 + dizaine)] : [];
  const candidats = melanger(hasard, [n + 1, n - 1, n + 2, n - 2, n + 10, n - 10, ...inverse]);
  // Un résultat négatif n'est proposé que si la réponse l'est (relatifs de 3e).
  const choix = choisirChoix(n, candidats, [n + 3, n - 3, n + 5, n - 5, n + 20, n - 20], String, (v) => n < 0 || v >= 0);
  const { reponsesAcceptees, clavier, ...reste } = exercice;
  return { ...reste, id: `${exercice.id}-QCM`, type: 'qcm', choix: melanger(hasard, choix).map(ecrire), reponse: ecrire(n) };
}

/** Décision du lead-tech 2026-12-15, échauffement facile : en 5e et 4e (fiche 3e), ni RAC ni POURC, notions de 3e. */
const CODES_5E_4E = ['REL', 'PRIO', 'VALX'];
const codesDe = (classe: Niveau) => (classe === '5e' || classe === '4e' ? CODES_5E_4E : CODES_ECHAUFFEMENT[FAMILLE_DU_NIVEAU[classe]]);

/** Une question de maths facile pour l'échauffement : un générateur de la liste de la classe, passé en QCM. */
export function questionEchauffementMaths(classe: Niveau, hasard: Hasard, eviter?: Eviter): Qcm {
  const codes = codesDe(classe);
  const permis = codes.filter((c) => c !== eviter?.code);
  let question!: Qcm;
  for (let essai = 0; essai < ESSAIS_MAX; essai++) {
    const code = parmi(hasard, permis.length > 0 ? permis : codes);
    question = enQcm(genererQuestion(classe, 'normal', hasard, code), hasard);
    if (!eviter?.ids?.has(question.id)) break;
  }
  return question;
}

/** QCM Normal relus des banques de la classe, hors maths : le réservoir des questions « autres matières ». */
export function qcmAutresMatieres(banques: Banque[], classe: Niveau): Qcm[] {
  return banques
    .filter((b) => b.plateau.niveau === classe && b.plateau.matiere !== 'maths')
    .flatMap((b) => b.exercices)
    .filter((e): e is Qcm => e.type === 'qcm' && e.intensite === 'normal' && e.statut === 'relu');
}

/**
 * La question de rang `rang` (0, 1, 2…) de la séance : maths aux rangs pairs, une autre matière aux rangs impairs.
 * Sans question restante dans `autres` (hors `eviter.ids`), c'est une question de maths.
 */
export function questionEchauffement(classe: Niveau, autres: Qcm[], rang: number, eviter: Eviter, hasard: Hasard): Qcm {
  const restantes = autres.filter((q) => !eviter.ids?.has(q.id));
  if (rang % 2 === 1 && restantes.length > 0) return parmi(hasard, restantes);
  return questionEchauffementMaths(classe, hasard, eviter);
}

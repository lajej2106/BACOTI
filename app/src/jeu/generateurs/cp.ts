// Générateurs d'échauffement du CP (calcul mental et petits problèmes), décrits dans 10-echauffement-cp.md.
import type { Exercice } from '../banque';
import {
  chance, choisirChoix, de, entre, maj, melanger, parmi, pluriel, qcm, repeter, saisie, tirerTel,
  type Catalogue, type Champs, type Hasard, type Origine,
} from './commun';
import { nombreEnLettres as L } from './lettres';

const PROGRAMME = 'Programme de mathématiques du cycle 2, BO n° 41 du 31/10/2024';
const PERSONNAGES = ['Bacoti', '{prenom}'];
const OBJETS = ['billes', 'perles', 'images', 'crayons', 'pommes', 'fraises', 'coquillages', 'voitures', 'livres', 'biscuits'];
const VERBES_AJOUT: Record<string, string> = {
  billes: 'gagne', images: 'gagne', coquillages: 'trouve', pommes: 'cueille', fraises: 'cueille',
  perles: 'reçoit', crayons: 'reçoit', voitures: 'reçoit', livres: 'reçoit', biscuits: 'reçoit',
};

const unites = (n: number) => n % 10;
const dizainesEntieres = (n: number) => n - (n % 10);
const dizaine = (n: number) => pluriel(n, 'dizaine');

type Rubrique = 'faits' | 'numeration' | 'procedures' | 'problemes';
const RUBRIQUES: Record<Rubrique, string> = {
  faits: 'Mémoriser des faits numériques',
  numeration: 'Utiliser ses connaissances en numération',
  procedures: 'Apprendre des procédures',
  problemes: 'La résolution de problèmes',
};

/** Attendu, source et étiquette de notion selon l'intensité (Feu : notion de CE1). */
function reperes(o: Origine, attendu: string, rubrique: Rubrique) {
  if (o.intensite === 'feu') {
    return { attendu, source: `${PROGRAMME}, CE1 — ${RUBRIQUES[rubrique]}`, notion: 'CE1' };
  }
  const bouillant = o.intensite === 'bouillant' ? ' ; niveau Bouillant : proposition du PO' : '';
  return { attendu, source: `${PROGRAMME}, CP — ${RUBRIQUES[rubrique]}${bouillant}` };
}

/** Normal : QCM de 4 choix rangés par ordre croissant ; sinon saisie au clavier de chiffres. */
function repondre(o: Origine, c: Champs, r: number, distracteurs: number[]): Exercice {
  if (o.intensite !== 'normal') return saisie(o, c, String(r), r === 1000 ? ['1000', '1 000'] : [String(r)], 'chiffres');
  const max = 100;
  const choix = choisirChoix(r, distracteurs, [r + 1, r - 1, r + 2, r - 2, r + 10, r - 10], String, (n) => n >= 0 && n <= max);
  return qcm(o, c, String(r), choix.sort((a, b) => a - b).map(String));
}

// ---------- Calcul mental ----------

function tables(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const { a, b, forme } = tirerTel(() => {
    // Bouillant : le passage de la dizaine suppose deux nombres de 2 à 9
    const a = entre(h, bouillant ? 2 : 1, bouillant ? 9 : 10);
    const b = entre(h, bouillant ? 2 : 1, bouillant ? 9 : 10);
    return bouillant && a + b < 11 ? null : { a, b, forme: entre(h, bouillant ? 2 : 1, 5) };
  });
  const c = a + b;
  const enonces = [`${a} + ${b} = ?`, `${a} + ? = ${c}`, `? + ${b} = ${c}`, `${c} = ${a} + ?`, `${c} = ? + ${b}`];
  const orales = [
    `Combien font ${L(a)} plus ${L(b)} ?`, `${maj(L(a))} plus combien font ${L(c)} ?`, `Combien plus ${L(b)} font ${L(c)} ?`,
    `${maj(L(c))}, c'est ${L(a)} plus combien ?`, `${maj(L(c))}, c'est combien plus ${L(b)} ?`,
  ];
  const connu = forme === 2 || forme === 4 ? a : b;
  const r = forme === 1 ? c : c - connu;
  const grand = Math.max(a, b);
  const passage = c > 10 && grand < 10 ? ` ${grand} + ${10 - grand} = 10, puis 10 + ${c - 10} = ${c}.` : '';
  const champs: Champs = {
    ...reperes(o, 'CP-MA-13', 'faits'),
    valeurs: [`F${forme}`, ...[[a, b], [a, 'x', c], ['x', b, c], [c, a, 'x'], [c, 'x', b]][forme - 1]],
    consigne: 'Complète.', consigneOrale: orales[forme - 1], enonce: enonces[forme - 1],
    indice: forme === 1
      ? `Pars du plus grand nombre et avance encore de ${Math.min(a, b)}.`
      : `Pars de ${connu} : combien de bonds pour arriver à ${c} ?`,
    explication: `${a} + ${b} = ${c}.${passage}`,
    verification: `${a} + ${b} = ${c}`,
  };
  const somme = forme === 1 ? [r - 1, Math.abs(a - b), r + 1] : [connu + c, r - 1, r + 1];
  return repondre(o, champs, r, somme);
}

const DOUBLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50];
const MOITIES = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 40, 60, 80, 100];

function doubles(h: Hasard, o: Origine): Exercice {
  const feu = o.intensite === 'feu';
  const forme = parmi(h, feu ? [1, 3, 5] : o.intensite === 'bouillant' ? [2, 4] : [1, 2, 3, 4]);
  const indiceDouble = 'Le double, c\'est le nombre plus lui-même.';
  const indiceMoitie = 'La moitié, c\'est partager en deux parts égales.';
  let valeur: number, enonce: string, orale: string, r: number, candidats: number[];
  let indice: string, explication: string, verification: string;
  if (forme === 1) {
    valeur = parmi(h, feu ? [25, 35, 45, 100, 150, 200, 250, 300, 500] : DOUBLES);
    r = 2 * valeur;
    enonce = `Le double de ${valeur} = ?`; orale = `Quel est le double de ${L(valeur)} ?`;
    candidats = valeur <= 10 ? [valeur + 2, r + 1, r - 1] : [r / 10, r + 10, r - 10];
    indice = indiceDouble; verification = `${valeur} + ${valeur} = ${r}`; explication = `${verification}.`;
  } else if (forme === 2) {
    r = parmi(h, DOUBLES);
    valeur = 2 * r;
    enonce = `Le double de ? = ${valeur}`; orale = `Le double de quel nombre fait ${L(valeur)} ?`;
    candidats = [2 * valeur, r + 1, r - 1];
    indice = indiceDouble; verification = `${r} + ${r} = ${valeur}`; explication = `${verification}.`;
  } else if (forme === 3) {
    valeur = parmi(h, feu ? [50, 70, 90, 200, 300, 400, 500, 600, 1000] : MOITIES);
    r = valeur / 2;
    enonce = `La moitié de ${valeur} = ?`; orale = `Quelle est la moitié de ${L(valeur)} ?`;
    candidats = valeur <= 20 ? [2 * valeur, r + 1, r - 1] : [r / 10, r + 10, r - 10];
    indice = indiceMoitie; verification = `${r} + ${r} = ${valeur}`;
    explication = `${verification}, donc la moitié de ${valeur} est ${r}.`;
  } else if (forme === 4) {
    r = parmi(h, MOITIES);
    valeur = r / 2;
    enonce = `La moitié de ? = ${valeur}`; orale = `${maj(L(valeur))} est la moitié de quel nombre ?`;
    candidats = [...(valeur % 2 === 0 ? [valeur / 2] : []), r + 2, r - 2];
    indice = indiceMoitie; verification = `${valeur} + ${valeur} = ${r}`;
    explication = `${verification}, donc la moitié de ${r} est ${valeur}.`;
  } else {
    valeur = entre(h, 2, 4);
    r = 25 * valeur;
    enonce = `${valeur} × 25 = ?`; orale = `Combien font ${L(valeur)} fois vingt-cinq ?`;
    candidats = [];
    indice = '25 + 25, c\'est 50.'; verification = `${valeur} × 25 = ${r}`; explication = `${repeter(valeur, 25)} = ${r}.`;
  }
  const champs: Champs = {
    ...reperes(o, 'CP-MA-14', 'faits'), valeurs: [`D${forme}`, valeur], consigne: 'Calcule.', consigneOrale: orale,
    enonce, indice, explication, verification,
  };
  return repondre(o, champs, r, candidats);
}

function plusMoins(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const c = (enonce: string, orale: string, valeurs: (string | number)[], indice: string, explication: string, verification: string): Champs => ({
    ...reperes(o, 'CP-MA-15', 'numeration'), valeurs, consigne: 'Calcule.', consigneOrale: orale, enonce, indice, explication, verification,
  });
  if (!bouillant) {
    const classe = entre(h, 0, 2); // petit (1 ou 2), dix, dizaines : à parts égales
    const { n, s, plus, r } = tirerTel(() => {
      const s = classe === 0 ? entre(h, 1, 2) : classe === 1 ? 10 : 10 * entre(h, 2, 9);
      const plus = chance(h);
      const n = entre(h, 3, 100);
      const r = plus ? n + s : n - s;
      return r >= 1 && r <= 100 ? { n, s, plus, r } : null;
    });
    const signe = plus ? '+' : '−';
    const pas = plus ? 1 : -1;
    let indice: string, explication: string, candidats: number[];
    if (s <= 2) {
      indice = plus ? `Pour ajouter ${s}, avance de 1${s === 2 ? ', puis encore de 1' : ''}.` : `Pour enlever ${s}, recule de 1${s === 2 ? ', puis encore de 1' : ''}.`;
      explication = `${[0, 1, 2].slice(0, s + 1).map((i) => n + pas * i).join(' → ')} : ${n} ${signe} ${s} = ${r}.`;
      candidats = [r + 1, r - 1, r + 10 <= 100 ? r + 10 : r - 10];
    } else {
      indice = s === 10 ? `${plus ? 'Ajouter' : 'Enlever'} 10, c'est ${plus ? 'ajouter' : 'enlever'} une dizaine.` : `${s}, c'est ${dizaine(s / 10)}.`;
      const dn = Math.floor(n / 10);
      const dr = Math.floor(r / 10);
      explication = `${s}, c'est ${dizaine(s / 10)}. ${dizaine(dn)} ${signe} ${dizaine(s / 10)} = ${dizaine(dr)}. ${n} ${signe} ${s} = ${r}.`;
      candidats = [plus ? n + s / 10 : n - s / 10, r + 10, r - 10];
    }
    return repondre(o, c(`${n} ${signe} ${s} = ?`, `Combien font ${L(n)} ${plus ? 'plus' : 'moins'} ${L(s)} ?`,
      [n, signe, s], indice, explication, `${n} ${signe} ${s} = ${r}`), r, candidats);
  }
  const { forme, n, s, r } = tirerTel(() => {
    const forme = entre(h, 0, 3);
    const s = 10 * entre(h, 1, 9);
    if (forme === 0) { const n = entre(h, 1, 100 - s); return n < 1 ? null : { forme, n, s, r: n + s }; }
    if (forme === 1) { const n = entre(h, s + 1, 100); return n <= s ? null : { forme, n, s, r: n - s }; }
    if (forme === 2) { const r = entre(h, 1, 100 - s); return r < 1 ? null : { forme, n: r + s, s, r }; }
    const r = entre(h, s + 1, 100);
    return r <= s ? null : { forme, n: r - s, s, r };
  });
  const enonces = [`${n} + ? = ${r}`, `${n} − ? = ${r}`, `? − ${s} = ${r}`, `? + ${s} = ${r}`];
  const orales = [`${maj(L(n))} plus combien font ${L(r)} ?`, `${maj(L(n))} moins combien font ${L(r)} ?`,
    `Quel nombre moins ${L(s)} fait ${L(r)} ?`, `Quel nombre plus ${L(s)} fait ${L(r)} ?`];
  const signe = forme === 0 || forme === 3 ? '+' : '−';
  const cache = forme <= 1 ? s : n;
  return repondre(o, c(enonces[forme], orales[forme], [`F${forme}`, n, s, r], `${s}, c'est ${dizaine(s / 10)}.`,
    `${n} ${signe} ${s} = ${r}, donc le nombre caché est ${cache}.`, `${n} ${signe} ${s} = ${r}`), cache, []);
}

function complement(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const { n, cible } = tirerTel(() => {
    const n = entre(h, 11, bouillant ? 98 : 99);
    if (unites(n) === 0) return null;
    if (!bouillant) return { n, cible: dizainesEntieres(n) + 10 };
    const k = entre(h, 2, 9);
    const m = n + k;
    return unites(n) + k >= 10 && m <= 100 && unites(m) !== 0 ? { n, cible: m } : null;
  });
  const r = cible - n;
  const d = dizainesEntieres(n) + 10;
  const champs: Champs = {
    ...reperes(o, 'CP-MA-16', 'procedures'), valeurs: [n, cible], consigne: 'Complète.',
    consigneOrale: `${maj(L(n))} plus combien font ${L(cible)} ?`, enonce: `${n} + ? = ${cible}`,
    indice: bouillant ? `Va d'abord jusqu'à ${d}.` : `Combien manque-t-il à ${unites(n)} pour faire 10 ?`,
    explication: bouillant
      ? `${n} + ${d - n} = ${d}, puis ${d} + ${cible - d} = ${cible}. ${d - n} + ${cible - d} = ${r}.`
      : `${n}, c'est ${dizaine(Math.floor(n / 10))} et ${pluriel(unites(n), 'unité')}. ${unites(n)} + ${r} = 10, donc ${n} + ${r} = ${cible}.`,
    verification: `${n} + ${r} = ${cible}`,
  };
  return repondre(o, champs, r, [unites(n), r + 1, r - 1, cible]);
}

function ajoutK(h: Hasard, o: Origine): Exercice {
  const avecPassage = chance(h);
  const { n, k } = tirerTel(() => {
    const n = entre(h, 10, 98);
    const k = entre(h, 2, 8);
    return n + k <= 100 && (unites(n) + k >= 10) === avecPassage ? { n, k } : null;
  });
  const r = n + k;
  const d = dizainesEntieres(n) + 10;
  const champs: Champs = {
    ...reperes(o, 'CP-MA-16', 'procedures'), valeurs: [n, k], consigne: 'Calcule.',
    consigneOrale: `Combien font ${L(n)} plus ${L(k)} ?`, enonce: `${n} + ${k} = ?`,
    indice: avecPassage ? `Va d'abord jusqu'à ${d}.` : `Ajoute aux unités : ${unites(n)} + ${k}.`,
    explication: avecPassage
      ? (r === d ? `${n} + ${d - n} = ${d}.` : `${n} + ${d - n} = ${d}, puis ${d} + ${r - d} = ${r}.`)
      : `${unites(n)} + ${k} = ${unites(n) + k}, donc ${n} + ${k} = ${r}.`,
    verification: `${n} + ${k} = ${r}`,
  };
  return repondre(o, champs, r, [avecPassage ? r - 10 : r + 10, r + 1, r - 1]);
}

function ajout9(h: Hasard, o: Origine): Exercice {
  const n = tirerTel(() => {
    const n = entre(h, 12, 89);
    return unites(n) >= 2 ? n : null;
  });
  const r = n + 9;
  const champs: Champs = {
    ...reperes(o, 'CP-MA-16', 'procedures'), valeurs: [n], consigne: 'Calcule.',
    consigneOrale: `Combien font ${L(n)} plus neuf ?`, enonce: `${n} + 9 = ?`,
    indice: 'Ajouter 9, c\'est ajouter 10, puis enlever 1.',
    explication: `${n} + 10 = ${n + 10}, puis ${n + 10} − 1 = ${r}.`, verification: `${n} + 9 = ${r}`,
  };
  return repondre(o, champs, r, [n + 10, n + 8, r - 10]);
}

function dizMoins(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const d = 10 * entre(h, 2, 10);
  const k = entre(h, 1, 9);
  const r = d - k;
  const forme = bouillant ? entre(h, 1, 2) : 0;
  const champs: Champs = {
    ...reperes(o, 'CP-MA-16', 'procedures'), valeurs: [`F${forme}`, d, k], consigne: 'Calcule.',
    consigneOrale: forme === 0 ? `Combien font ${L(d)} moins ${L(k)} ?`
      : forme === 1 ? `${maj(L(d))} moins combien font ${L(r)} ?` : `Quel nombre moins ${L(k)} fait ${L(r)} ?`,
    enonce: forme === 0 ? `${d} − ${k} = ?` : forme === 1 ? `${d} − ? = ${r}` : `? − ${k} = ${r}`,
    indice: `Casse une dizaine : ${d} = ${d - 10} + 10.`,
    explication: forme === 0 ? `${d} = ${d - 10} + 10. 10 − ${k} = ${10 - k}. ${d - 10} + ${10 - k} = ${r}.`
      : `${d} − ${k} = ${r}, donc le nombre caché est ${forme === 1 ? k : d}.`,
    verification: `${d} − ${k} = ${r}`,
  };
  return repondre(o, champs, forme === 0 ? r : forme === 1 ? k : d, [d + k, d - 10 + k, r + 1]);
}

function somme(h: Hasard, o: Origine): Exercice {
  const retenue = o.intensite === 'bouillant' || chance(h);
  const { a, b } = tirerTel(() => {
    const a = entre(h, 11, 89);
    const b = entre(h, 11, 89);
    return a + b <= 100 && (unites(a) + unites(b) >= 10) === retenue ? { a, b } : null;
  });
  const r = a + b;
  const champs: Champs = {
    ...reperes(o, 'CP-MA-16', 'procedures'), valeurs: [a, b], consigne: 'Calcule.',
    consigneOrale: `Combien font ${L(a)} plus ${L(b)} ?`, enonce: `${a} + ${b} = ?`,
    indice: 'Ajoute les dizaines, puis les unités.',
    explication: `${dizainesEntieres(a)} + ${dizainesEntieres(b)} = ${dizainesEntieres(a) + dizainesEntieres(b)} ; ${unites(a)} + ${unites(b)} = ${unites(a) + unites(b)} ; ${dizainesEntieres(a) + dizainesEntieres(b)} + ${unites(a) + unites(b)} = ${r}.`,
    verification: `${a} + ${b} = ${r}`,
  };
  return repondre(o, champs, r, [retenue ? r - 10 : r + 10, r + 1, r - 1]);
}

function moitie(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const m = tirerTel(() => {
    const m = entre(h, 22, 98);
    const dizaineImpaire = Math.floor(m / 10) % 2 === 1;
    return m % 2 === 0 && unites(m) !== 0 && dizaineImpaire === bouillant ? m : null;
  });
  const t = Math.floor(m / 10);
  const u = unites(m);
  const r = m / 2;
  const coupe = bouillant ? [(t - 1) * 10, 10 + u] : [t * 10, u];
  const champs: Champs = {
    ...reperes(o, 'CP-MA-16', 'procedures'), valeurs: [m], consigne: 'Calcule.',
    consigneOrale: `Quelle est la moitié de ${L(m)} ?`, enonce: `La moitié de ${m} = ?`,
    indice: `Coupe ${m} en ${coupe[0]} + ${coupe[1]}.`,
    explication: `${m} = ${coupe[0]} + ${coupe[1]}. Moitié de ${coupe[0]} = ${coupe[0] / 2}, moitié de ${coupe[1]} = ${coupe[1] / 2}. ${coupe[0] / 2} + ${coupe[1] / 2} = ${r}.`,
    verification: `${r} + ${r} = ${m}`,
  };
  return repondre(o, champs, r, [5 * t + u, 2 * m, r + 1, r - 1]);
}

function add3(h: Hasard, o: Origine): Exercice {
  const a = entre(h, 1, 9);
  const b = 10 - a;
  const c = entre(h, 2, 9);
  const [x, y, z] = melanger(h, [a, b, c]);
  const r = 10 + c;
  const champs: Champs = {
    ...reperes(o, 'CP-MA-13', 'faits'), valeurs: [x, y, z], consigne: 'Calcule.',
    consigneOrale: `Combien font ${L(x)} plus ${L(y)} plus ${L(z)} ?`, enonce: `${x} + ${y} + ${z} = ?`,
    indice: 'Cherche deux nombres qui font 10.', explication: `${a} + ${b} = 10, puis 10 + ${c} = ${r}.`,
    verification: `${x} + ${y} + ${z} = ${r}`,
  };
  return repondre(o, champs, r, []);
}

function chaine(h: Hasard, o: Origine): Exercice {
  const { n, k, m, t, plus, r } = tirerTel(() => {
    const n = entre(h, 11, 89);
    const k = entre(h, 3, 9);
    const m = n + k;
    const t = 10 * entre(h, 1, 3);
    const plus = chance(h);
    const r = plus ? m + t : m - t;
    return unites(n) + k >= 10 && m <= 100 && r >= 1 && r <= 100 ? { n, k, m, t, plus, r } : null;
  });
  const signe = plus ? '+' : '−';
  const champs: Champs = {
    ...reperes(o, 'CP-MA-15', 'procedures'), valeurs: [n, k, signe, t], consigne: 'Calcule.',
    consigneOrale: `Combien font ${L(n)} plus ${L(k)} ${plus ? 'plus' : 'moins'} ${L(t)} ?`, enonce: `${n} + ${k} ${signe} ${t} = ?`,
    indice: `Fais d'abord ${n} + ${k}.`, explication: `${n} + ${k} = ${m}, puis ${m} ${signe} ${t} = ${r}.`,
    verification: `${n} + ${k} ${signe} ${t} = ${r}`,
  };
  return repondre(o, champs, r, []);
}

// ---------- Feu : calcul mental du CE1 ----------

function mult(h: Hasard, o: Origine): Exercice {
  const a = parmi(h, [2, 3, 4, 5, 10]);
  const b = entre(h, 2, 10);
  const [f1, f2] = chance(h) ? [a, b] : [b, a];
  const p = f1 * f2;
  const forme = entre(h, 0, 2);
  const somme = f1 === 10 ? `${f2} dizaines` : repeter(f1, f2);
  const champs: Champs = {
    ...reperes(o, 'CP-MA-12', 'faits'), valeurs: [`F${forme}`, f1, f2], consigne: 'Calcule.',
    consigneOrale: forme === 0 ? `Combien font ${L(f1)} fois ${L(f2)} ?`
      : forme === 1 ? `${maj(L(f1))} fois combien font ${L(p)} ?` : `${maj(L(p))}, c'est ${L(f1)} fois combien ?`,
    enonce: forme === 0 ? `${f1} × ${f2} = ?` : forme === 1 ? `${f1} × ? = ${p}` : `${p} = ${f1} × ?`,
    indice: forme === 0
      ? (f1 <= 5 ? `${maj(L(f1))} fois ${L(f2)}, c'est ${repeter(f1, f2)}.` : f1 === 10 ? `Dix fois ${L(f2)}, c'est ${f2} dizaines.` : `${maj(L(f1))} fois ${L(f2)}, c'est ${f2} ajouté ${f1} fois.`)
      : `${f1} fois un nombre, c'est ce nombre ajouté ${f1} fois.`,
    explication: f1 === 10 ? `${somme} = ${p}.` : `${somme} = ${p}, donc ${f1} × ${f2} = ${p}.`,
    verification: `${f1} × ${f2} = ${p}`,
  };
  return repondre(o, champs, forme === 0 ? p : f2, []);
}

function plus19(h: Hasard, o: Origine): Exercice {
  const forme = entre(h, 0, 2);
  const n = tirerTel(() => {
    const n = forme === 2 ? entre(h, 12, 100) : entre(h, 12, 79);
    if (forme === 2) return unites(n) !== 0 ? n : null;
    return unites(n) >= 2 && n + (forme === 0 ? 19 : 29) <= 100 ? n : null;
  });
  const p = forme === 0 ? 19 : forme === 1 ? 29 : 9;
  const r = forme === 2 ? n - 9 : n + p;
  const pas = forme === 2 ? n - 10 : n + p + 1;
  const signe = forme === 2 ? '−' : '+';
  const champs: Champs = {
    ...reperes(o, 'CP-MA-16', 'procedures'), valeurs: [n, signe, p], consigne: 'Calcule.',
    consigneOrale: `Combien font ${L(n)} ${forme === 2 ? 'moins' : 'plus'} ${L(p)} ?`, enonce: `${n} ${signe} ${p} = ?`,
    indice: forme === 2 ? 'Enlever 9, c\'est enlever 10, puis ajouter 1.' : `Ajouter ${p}, c'est ajouter ${p + 1}, puis enlever 1.`,
    explication: forme === 2 ? `${n} − 10 = ${pas}, puis ${pas} + 1 = ${r}.` : `${n} + ${p + 1} = ${pas}, puis ${pas} − 1 = ${r}.`,
    verification: `${n} ${signe} ${p} = ${r}`,
  };
  return repondre(o, champs, r, []);
}

function moinsK(h: Hasard, o: Origine): Exercice {
  const { n, k } = tirerTel(() => {
    const n = entre(h, 21, 99);
    const k = entre(h, 2, 8);
    return unites(n) >= 1 && unites(n) < k ? { n, k } : null;
  });
  const r = n - k;
  const bas = dizainesEntieres(n);
  const champs: Champs = {
    ...reperes(o, 'CP-MA-16', 'procedures'), valeurs: [n, k], consigne: 'Calcule.',
    consigneOrale: `Combien font ${L(n)} moins ${L(k)} ?`, enonce: `${n} − ${k} = ?`,
    indice: `Descends d'abord jusqu'à ${bas}.`, explication: `${n} − ${unites(n)} = ${bas}, puis ${bas} − ${k - unites(n)} = ${r}.`,
    verification: `${n} − ${k} = ${r}`,
  };
  return repondre(o, champs, r, []);
}

function fois10(h: Hasard, o: Origine): Exercice {
  const n = entre(h, 2, 99);
  const r = n * 10;
  const champs: Champs = {
    ...reperes(o, 'CP-MA-15', 'procedures'), valeurs: [n], consigne: 'Calcule.',
    consigneOrale: `Combien font ${L(n)} fois dix ?`, enonce: `${n} × 10 = ?`,
    indice: 'Chaque chiffre prend une place de plus vers la gauche.', explication: `${n} dizaines, c'est ${r}.`,
    verification: `${n} × 10 = ${r}`,
  };
  return repondre(o, champs, r, []);
}

function centaines(h: Hasard, o: Origine): Exercice {
  const { n, d, plus, parCentaines, nouveau } = tirerTel(() => {
    const parCentaines = chance(h);
    const plus = chance(h);
    const d = entre(h, 1, 9);
    const n = entre(h, 100, 999);
    const chiffre = Math.floor(n / (parCentaines ? 100 : 10)) % 10;
    const nouveau = plus ? chiffre + d : chiffre - d;
    return nouveau >= (parCentaines ? 1 : 0) && nouveau <= 9 ? { n, d, plus, parCentaines, nouveau } : null;
  });
  const D = d * (parCentaines ? 100 : 10);
  const r = plus ? n + D : n - D;
  const chiffre = plus ? nouveau - d : nouveau + d;
  const nom = parCentaines ? 'centaine' : 'dizaine';
  const signe = plus ? '+' : '−';
  const champs: Champs = {
    ...reperes(o, 'CP-MA-15', 'numeration'), valeurs: [n, signe, D], consigne: 'Calcule.',
    consigneOrale: `Combien font ${L(n)} ${plus ? 'plus' : 'moins'} ${L(D)} ?`, enonce: `${n} ${signe} ${D} = ?`,
    indice: `Regarde seulement le chiffre des ${nom}s.`,
    explication: `${pluriel(chiffre, nom)} ${signe} ${pluriel(d, nom)} = ${pluriel(nouveau, nom)} : ${r}.`,
    verification: `${n} ${signe} ${D} = ${r}`,
  };
  return repondre(o, champs, r, []);
}

// ---------- Petits problèmes ----------

type Phrase = (nb: (n: number) => string) => string;

/** Un problème : l'énoncé écrit en chiffres, la consigne orale avec les nombres en lettres. */
function probleme(c: Omit<Champs, 'enonce' | 'consigne' | 'consigneOrale'>, phrase: Phrase): Champs {
  return { ...c, consigne: 'Écoute et réponds.', enonce: phrase(String), consigneOrale: phrase(L) };
}

function pb1(h: Hasard, o: Origine): Exercice {
  const bouillant = o.intensite === 'bouillant';
  const perso = parmi(h, PERSONNAGES);
  const objets = parmi(h, OBJETS);
  const g = entre(h, 1, 4);
  const { a, b, r } = tirerTel(() => {
    let a: number, b: number;
    if (g === 1) { a = entre(h, bouillant ? 20 : 10, bouillant ? 70 : 60); b = bouillant ? entre(h, 11, 29) : entre(h, 2, 9); }
    else if (g === 2) {
      a = entre(h, bouillant ? 20 : 10, bouillant ? 90 : 60); b = bouillant ? entre(h, 3, 19) : entre(h, 2, 9);
      if (bouillant ? unites(a) >= unites(b) : unites(a) < b && unites(a) !== 0) return null;
    } else if (g === 3) {
      a = entre(h, bouillant ? 11 : 10, bouillant ? 59 : 50); b = entre(h, bouillant ? 11 : 10, bouillant ? 59 : 40);
      if (bouillant && unites(a) + unites(b) < 10) return null;
    } else { a = entre(h, 10, bouillant ? 70 : 60); b = bouillant ? entre(h, 11, 29) : entre(h, 2, 9); }
    const r = g === 2 ? a - b : a + b;
    return r >= 1 && r <= 100 ? { a, b, r } : null;
  });
  const et = `${de(objets)}${objets}`;
  const phrases: Phrase[] = [
    (nb) => `${perso} a ${nb(a)} ${objets}. ${perso} en ${VERBES_AJOUT[objets]} ${nb(b)}. Combien ${et} a ${perso} maintenant ?`,
    (nb) => `${perso} a ${nb(a)} ${objets}. ${perso} en donne ${nb(b)}. Combien ${et} reste-t-il à ${perso} ?`,
    (nb) => `Dans une boite, il y a ${nb(a)} ${objets} rouges et ${nb(b)} ${objets} jaunes. Combien ${et} y a-t-il en tout ?`,
    // g = 4 : a est le nombre qui reste, b le nombre pris
    (nb) => `Dans une boite, il y avait des ${objets}. ${perso} en prend ${nb(b)}. Il en reste ${nb(a)}. Combien ${et} y avait-il au début ?`,
  ];
  const calculs = [`${a} + ${b} = ${r}`, `${a} − ${b} = ${r}`, `${a} + ${b} = ${r}`, `${a} + ${b} = ${r}`];
  const indices = ['Y en a-t-il plus ou moins à la fin ?', 'Y en a-t-il plus ou moins à la fin ?',
    'On met les deux groupes ensemble : y en a-t-il plus ou moins ?', 'Au début, il y en avait plus qu\'à la fin.'];
  const contraire = g === 1 ? a - b : g === 2 ? a + b : g === 3 ? Math.abs(a - b) : a - b;
  const champs = probleme({
    ...reperes(o, 'CP-MA-17', 'problemes'), valeurs: [`G${g}`, objets, a, b], indice: indices[g - 1],
    explication: g === 4 ? `Il en reste ${a} et on en a pris ${b} : ${a} + ${b} = ${r}.` : `${calculs[g - 1]}.`,
    verification: calculs[g - 1],
  }, phrases[g - 1]);
  return repondre(o, champs, r, [contraire, r + 1, r - 1]);
}

function pb2(h: Hasard, o: Origine): Exercice {
  const perso = parmi(h, PERSONNAGES);
  const objets = parmi(h, OBJETS);
  const g = entre(h, 1, 4);
  const { a, b, c, r, etape } = tirerTel(() => {
    if (g === 1) {
      const a = entre(h, 20, 60), b = entre(h, 2, 19), c = entre(h, 2, 30);
      return b < a ? { a, b, c, r: a - b + c, etape: a - b } : null;
    }
    if (g === 2) {
      const a = entre(h, 10, 50), b = entre(h, 2, 30), c = entre(h, 2, 30);
      return a + b - c >= 1 ? { a, b, c, r: a + b - c, etape: a + b } : null;
    }
    if (g === 3) {
      const t = entre(h, 15, 50), a = entre(h, 2, 15), b = entre(h, 2, 15);
      return t - a - b >= 2 ? { a: t, b: a, c: b, r: t - a - b, etape: t - a } : null;
    }
    const a = entre(h, 10, 60), b = entre(h, 2, 9), c = entre(h, 2, 20);
    return { a, b, c, r: a + b, etape: a + b };
  });
  const et = `${de(objets)}${objets}`;
  const phrases: Phrase[] = [
    (nb) => `Il y a ${nb(a)} enfants dans le bus. Au premier arrêt, ${nb(b)} enfants descendent. Au deuxième arrêt, ${nb(c)} enfants montent. Combien d'enfants y a-t-il dans le bus maintenant ?`,
    (nb) => `${perso} a ${nb(a)} ${objets}. ${perso} en reçoit ${nb(b)}, puis en donne ${nb(c)}. Combien ${et} a ${perso} maintenant ?`,
    (nb) => `Dans une boite, il y a ${nb(a)} ${objets} : ${nb(b)} rouges, ${nb(c)} jaunes, et les autres sont roses. Combien ${et} roses ?`,
    (nb) => `${perso} a ${nb(a)} billes et ${nb(c)} crayons. ${perso} gagne ${nb(b)} billes. Combien de billes a ${perso} maintenant ?`,
  ];
  const explications = [
    `${a} − ${b} = ${etape}, puis ${etape} + ${c} = ${r}.`,
    `${a} + ${b} = ${etape}, puis ${etape} − ${c} = ${r}.`,
    `${a} − ${b} = ${etape}, puis ${etape} − ${c} = ${r}.`,
    `Les crayons ne comptent pas : ${a} + ${b} = ${r}.`,
  ];
  const champs = probleme({
    ...reperes(o, 'CP-MA-18', 'problemes'), valeurs: [`G${g}`, objets, a, b, c],
    indice: g === 4 ? 'Les crayons servent-ils pour compter les billes ?' : 'Il y a deux choses à calculer. Commence par la première.',
    explication: explications[g - 1],
    verification: [`${a} − ${b} + ${c} = ${r}`, `${a} + ${b} − ${c} = ${r}`, `${a} − ${b} − ${c} = ${r}`, `${a} + ${b} = ${r}`][g - 1],
  }, phrases[g - 1]);
  return repondre(o, champs, r, []);
}

function pbGroupes(h: Hasard, o: Origine): Exercice {
  const perso = parmi(h, PERSONNAGES);
  const objets = parmi(h, OBJETS);
  const { p, q } = tirerTel(() => {
    const p = entre(h, 2, 5), q = entre(h, 2, 6);
    return o.intensite === 'normal' && p === 2 && q === 2 ? null : { p, q };
  });
  const t = p * q;
  const g = o.intensite === 'normal' ? 0 : entre(h, 1, 2);
  const et = `${de(objets)}${objets}`;
  const phrases: Phrase[] = [
    (nb) => `${perso} a ${nb(p)} boites. Dans chaque boite, il y a ${nb(q)} ${objets}. Combien ${et} y a-t-il en tout ?`,
    (nb) => `${perso} a ${nb(t)} ${objets}. ${perso} fait des paquets de ${nb(q)}. Combien de paquets ?`,
    (nb) => `${perso} partage ${nb(t)} ${objets} entre ${nb(p)} amis. Chaque ami en a autant. Combien ${et} pour chaque ami ?`,
  ];
  const somme = repeter(p, q);
  const champs = probleme({
    ...reperes(o, 'CP-MA-19', 'problemes'), valeurs: [`G${g}`, objets, p, q],
    indice: g === 0 ? 'Dessine les boites et compte.' : g === 1 ? `Fais des paquets de ${q} jusqu'à ${t}.` : `Distribue les ${objets} un à un, chacun son tour, jusqu'à ce qu'il n'en reste plus.`,
    explication: g === 0 ? `${somme} = ${t}.` : g === 1 ? `${somme} = ${t} : ${p} paquets.` : `${somme} = ${t} : chaque ami en a ${q}.`,
    verification: g === 0 ? `${p} × ${q} = ${t}` : g === 1 ? `${t} ÷ ${q} = ${p}` : `${t} ÷ ${p} = ${q}`,
  }, phrases[g]);
  return repondre(o, champs, g === 2 ? q : g === 1 ? p : t, [p + q, t + q, t - q]);
}

function pbCompare(h: Hasard, o: Origine): Exercice {
  const objets = parmi(h, OBJETS);
  const g = entre(h, 1, 3);
  const { a, e } = tirerTel(() => {
    const a = entre(h, 10, 60);
    const e = entre(h, 2, 20);
    return g === 2 && a - e < 1 ? null : { a, e };
  });
  const et = `${de(objets)}${objets}`;
  const b = a + e;
  const r = g === 2 ? a - e : g === 1 ? a + e : e;
  const phrases: Phrase[] = [
    (nb) => `{prenom} a ${nb(a)} ${objets}. Bacoti en a ${nb(e)} de plus. Combien ${et} a Bacoti ?`,
    (nb) => `{prenom} a ${nb(a)} ${objets}. Bacoti en a ${nb(e)} de moins. Combien ${et} a Bacoti ?`,
    (nb) => `{prenom} a ${nb(a)} ${objets}. Bacoti en a ${nb(b)}. Bacoti a combien ${et} de plus que {prenom} ?`,
  ];
  const calculs = [`${a} + ${e} = ${r}`, `${a} − ${e} = ${r}`, `${b} − ${a} = ${r}`];
  const explications = [`Bacoti en a autant que {prenom}, plus ${e} : ${calculs[0]}.`, `Bacoti en a autant que {prenom}, moins ${e} : ${calculs[1]}.`,
    `De ${a} à ${b}, il y a ${r} : ${calculs[2]}.`];
  const champs = probleme({
    ...reperes(o, 'CP-MA-17', 'problemes'), valeurs: [`G${g}`, objets, a, g === 3 ? b : e], indice: 'Qui en a le plus ?',
    explication: explications[g - 1], verification: calculs[g - 1],
  }, phrases[g - 1]);
  const candidats = [g === 1 ? a - e : g === 2 ? a + e : a + b, r + 1, r - 1];
  const choix = choisirChoix(r, candidats, [r + 2, r - 2, r + 10, r - 10], String, (n) => n >= 0 && n <= 1000);
  return qcm(o, champs, String(r), choix.sort((x, y) => x - y).map(String));
}

export const catalogueCP: Catalogue = {
  normal: [
    { code: 'TABLES', fabrique: tables }, { code: 'DOUBLE', fabrique: doubles }, { code: 'PLUSMOINS', fabrique: plusMoins },
    { code: 'COMPL', fabrique: complement }, { code: 'AJOUTK', fabrique: ajoutK }, { code: 'AJOUT9', fabrique: ajout9 },
    { code: 'DIZMOINS', fabrique: dizMoins }, { code: 'SOMME', fabrique: somme }, { code: 'MOITIE', fabrique: moitie },
    { code: 'PB1', probleme: true, fabrique: pb1 }, { code: 'PBGROUPES', probleme: true, fabrique: pbGroupes },
  ],
  bouillant: [
    { code: 'TABLES', fabrique: tables }, { code: 'DOUBLE', fabrique: doubles }, { code: 'PLUSMOINS', fabrique: plusMoins },
    { code: 'COMPL', fabrique: complement }, { code: 'DIZMOINS', fabrique: dizMoins }, { code: 'SOMME', fabrique: somme },
    { code: 'MOITIE', fabrique: moitie }, { code: 'ADD3', fabrique: add3 }, { code: 'CHAINE', fabrique: chaine },
    { code: 'PB1', probleme: true, fabrique: pb1 }, { code: 'PB2', probleme: true, fabrique: pb2 },
    { code: 'PBGROUPES', probleme: true, fabrique: pbGroupes },
  ],
  feu: [
    { code: 'MULT', fabrique: mult }, { code: 'DOUBLE', fabrique: doubles }, { code: 'PLUS19', fabrique: plus19 },
    { code: 'MOINSK', fabrique: moinsK }, { code: 'FOIS10', fabrique: fois10 }, { code: 'CENTAINES', fabrique: centaines },
    { code: 'PBCOMPARE', probleme: true, fabrique: pbCompare },
  ],
};

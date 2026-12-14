// Les « exemples vérifiés » des descriptions du PO, relus par le calcul indépendant des tests.
// Ils prouvent aussi que l'outil de recalcul (outils.ts) lit bien les énoncés avant de juger les générateurs.
import { describe, expect, it } from 'vitest';
import { calculerEnonce, enLettres, requ, rstr, valeurReponse } from './outils';

const exemples: [string, string, string][] = [
  // CP
  ['CP TABLES', '7 + 5 = ?', '12'], ['CP TABLES', '4 + ? = 12', '8'], ['CP TABLES', '10 = 7 + ?', '3'], ['CP TABLES', '? + 6 = 9', '3'],
  ['CP TABLES', '13 = ? + 9', '4'], ['CP TABLES', '8 + ? = 15', '7'], ['CP TABLES', '? + 6 = 11', '5'],
  ['CP DOUBLE', 'Le double de 7 = ?', '14'], ['CP DOUBLE', 'Le double de 40 = ?', '80'], ['CP DOUBLE', 'La moitié de 60 = ?', '30'],
  ['CP DOUBLE', 'Le double de ? = 12', '6'], ['CP DOUBLE', 'La moitié de ? = 8', '16'], ['CP DOUBLE', 'La moitié de ? = 40', '80'],
  ['CP DOUBLE', 'Le double de ? = 100', '50'], ['CP DOUBLE', 'Le double de 35 = ?', '70'], ['CP DOUBLE', 'La moitié de 300 = ?', '150'],
  ['CP DOUBLE', 'La moitié de 90 = ?', '45'], ['CP DOUBLE', '3 × 25 = ?', '75'],
  ['CP PLUSMOINS', '37 + 10 = ?', '47'], ['CP PLUSMOINS', '76 − 30 = ?', '46'], ['CP PLUSMOINS', '17 − 2 = ?', '15'],
  ['CP PLUSMOINS', '? − 30 = 46', '76'], ['CP PLUSMOINS', '58 + ? = 98', '40'], ['CP PLUSMOINS', '83 − ? = 23', '60'],
  ['CP COMPL', '74 + ? = 80', '6'], ['CP COMPL', '95 + ? = 100', '5'], ['CP COMPL', '47 + ? = 55', '8'], ['CP COMPL', '68 + ? = 74', '6'], ['CP COMPL', '29 + ? = 35', '6'],
  ['CP AJOUTK', '47 + 8 = ?', '55'], ['CP AJOUTK', '66 + 7 = ?', '73'], ['CP AJOUT9', '37 + 9 = ?', '46'], ['CP AJOUT9', '88 + 9 = ?', '97'],
  ['CP DIZMOINS', '50 − 6 = ?', '44'], ['CP DIZMOINS', '100 − 4 = ?', '96'], ['CP DIZMOINS', '60 − ? = 53', '7'], ['CP DIZMOINS', '? − 4 = 36', '40'], ['CP DIZMOINS', '90 − ? = 82', '8'],
  ['CP SOMME', '47 + 28 = ?', '75'], ['CP SOMME', '56 + 37 = ?', '93'], ['CP SOMME', '29 + 57 = ?', '86'], ['CP SOMME', '55 + 45 = ?', '100'],
  ['CP MOITIE', 'La moitié de 46 = ?', '23'], ['CP MOITIE', 'La moitié de 98 = ?', '49'], ['CP MOITIE', 'La moitié de 74 = ?', '37'],
  ['CP ADD3', '4 + 7 + 6 = ?', '17'], ['CP ADD3', '3 + 9 + 7 = ?', '19'],
  ['CP CHAINE', '47 + 8 − 10 = ?', '45'], ['CP CHAINE', '36 + 9 + 20 = ?', '65'], ['CP CHAINE', '58 + 6 − 30 = ?', '34'],
  ['CP MULT', '3 × 4 = ?', '12'], ['CP MULT', '4 × ? = 24', '6'], ['CP MULT', '80 = 10 × ?', '8'],
  ['CP PLUS19', '45 + 29 = ?', '74'], ['CP PLUS19', '52 − 9 = ?', '43'], ['CP MOINSK', '43 − 7 = ?', '36'], ['CP MOINSK', '71 − 5 = ?', '66'],
  ['CP FOIS10', '72 × 10 = ?', '720'], ['CP CENTAINES', '234 + 60 = ?', '294'], ['CP CENTAINES', '541 − 20 = ?', '521'], ['CP CENTAINES', '765 − 200 = ?', '565'],
  // CM2
  ['CM2 TABLES', '7 × 8 = …', '56'], ['CM2 TABLES', '6 × … = 54', '9'], ['CM2 TABLES', '60 = 4 × …', '15'],
  ['CM2 DOUBLE', 'Quel est le double de 17 ?', '34'], ['CM2 MOITIE', 'Quelle est la moitié de 9 ?', '4,5'], ['CM2 MOITIE', 'Quelle est la moitié de 1 200 ?', '600'],
  ['CM2 FRACDEC', 'Écris 3/4 sous forme décimale.', '0,75'], ['CM2 FRACDEC', 'Écris 1/100 sous forme décimale.', '0,01'], ['CM2 FRACDEC', 'Écris 5/2 sous forme décimale.', '2,5'],
  ['CM2 FRACREL', '1/4 + 1/4 = …', '1/2'], ['CM2 FRACREL', '1/2 + 1/4 = …', '3/4'], ['CM2 FRACREL', '1 − 1/4 = …', '3/4'],
  ['CM2 FRACQ', 'Combien font les 3/4 de 20 ?', '15'], ['CM2 FRACQ', 'Combien font les 7/10 de 50 ?', '35'], ['CM2 FRACQ', 'Combien font les 3/10 de 500 g ?', '150'], ['CM2 FRACQ', 'Combien font les 5/8 de 240 m ?', '150'],
  ['CM2 DECENT', '23,4 + 5 = …', '28,4'], ['CM2 DECENT', '28,7 − 3 = …', '25,7'], ['CM2 DECENT', '7,6 + 5 = …', '12,6'], ['CM2 DECENT', '45,62 + 3 = …', '48,62'],
  ['CM2 COMPL', '0,3 + … = 1', '0,7'], ['CM2 COMPL', '6,3 + … = 7', '0,7'], ['CM2 COMPL', '64 + … = 100', '36'], ['CM2 COMPL', '0,35 + … = 1', '0,65'], ['CM2 COMPL', '72,5 + … = 100', '27,5'],
  ['CM2 PLUS9', '347 + 99 = …', '446'], ['CM2 PLUS9', '523 − 98 = …', '425'], ['CM2 PLUS9', '604 − 18 = …', '586'], ['CM2 PLUS9', '6 010 − 98 = …', '5 912'], ['CM2 PLUS9', '12,5 + 99 = …', '111,5'],
  ['CM2 X10', '3,7 × 10 = …', '37'], ['CM2 X10', '72,4 × 100 = …', '7 240'], ['CM2 X10', '0,058 × 1 000 = …', '58'], ['CM2 X10', '45 ÷ 100 = …', '0,45'],
  ['CM2 X10', '4,5 × 1 000 ÷ 100 = …', '45'], ['CM2 X10', '0,36 × 100 ÷ 1 000 = …', '0,036'], ['CM2 X10', '2,07 × 1 000 ÷ 10 = …', '207'],
  ['CM2 PRODDIZ', '30 × 40 = …', '1 200'], ['CM2 PRODDIZ', '900 × 700 = …', '630 000'], ['CM2 PRODDIZ', '8 000 × 6 000 = …', '48 000 000'],
  ['CM2 DIV48', '216 ÷ 8 = …', '27'], ['CM2 DIV48', '260 ÷ 8 = …', '32,5'], ['CM2 DIV48', '350 ÷ 8 = …', '43,75'], ['CM2 DIV48', '999 ÷ 4 = …', '249,75'],
  ['CM2 X5', '5 × 4,6 = …', '23'], ['CM2 X5', '50 × 12,4 = …', '620'], ['CM2 X5', '5 × 1,46 = …', '7,3'], ['CM2 X5', '50 × 1,86 = …', '93'],
  ['CM2 DECADD', '4,5 + 1,2 = …', '5,7'], ['CM2 DECADD', '3,5 + 2,5 = …', '6'], ['CM2 DECADD', '8,6 + 7,8 = …', '16,4'], ['CM2 DECADD', '9,4 + 2,8 = …', '12,2'],
  ['CM2 DISTRIB', '11 × 34 = …', '374'], ['CM2 DISTRIB', '21 × 15 = …', '315'], ['CM2 DISTRIB', '12 × 42 = …', '504'], ['CM2 DISTRIB', '17 × 35 = …', '595'],
  ['CM2 MOITDEC', 'Quel est le double de 13,6 ?', '27,2'], ['CM2 MOITDEC', 'Quelle est la moitié de 24,6 ?', '12,3'], ['CM2 MOITDEC', 'Quelle est la moitié de 1,22 ?', '0,61'],
  ['CM2 QUART', '0,25 × 48 = …', '12'], ['CM2 QUART', '0,75 × 48 = …', '36'], ['CM2 QUART', '0,5 × 86 = …', '43'],
  ['CM2 PARENTH', '(15 − 7) × (6 + 3) = …', '72'], ['CM2 PARENTH', '37 − (3 × (14 − 6)) = …', '13'], ['CM2 PARENTH', '100 − (4 × (12 + 3)) = …', '40'],
  ['CM2 X01', '3,7 × 0,1 = …', '0,37'], ['CM2 X01', '260 × 0,1 = …', '26'], ['CM2 PRODDEC', '0,3 × 0,2 = …', '0,06'], ['CM2 PRODDEC', '1,2 × 0,3 = …', '0,36'], ['CM2 PRODDEC', '0,4 × 0,6 = …', '0,24'],
  ['CM2 POURC', 'Combien font 75 % de 120 ?', '90'], ['CM2 POURC', 'Combien font 20 % de 70 ?', '14'],
  // 3e
  ['3E REL', 'Calcule : −7 + 12', '5'], ['3E REL', 'Calcule : 8 − (−5)', '13'], ['3E REL', 'Calcule : −6 × 4', '−24'], ['3E REL', 'Calcule : −9 − 7', '−16'],
  ['3E PRIO', 'Calcule : 5 + 3 × (−4)', '−7'], ['3E PRIO', 'Calcule : (−3 + 8) × (−2)', '−10'], ['3E PRIO', 'Calcule : 4 − 2 × (−7)', '18'],
  ['3E FRCALC', 'Calcule : 3/8 + 1/8', '1/2'], ['3E FRCALC', 'Calcule : 2/9 − 7/9', '−5/9'], ['3E FRCALC', 'Calcule : 5/6 + 7/6', '2'],
  ['3E FRNB', 'Calcule les 2/3 de 45.', '30'], ['3E FRNB', 'Calcule les 3/4 de 60.', '45'], ['3E RAC', 'Combien vaut √144 ?', '12'],
  ['3E POURC', 'Combien font 25 % de 600 ?', '150'], ['3E POURC', 'Combien font 1 % de 800 ?', '8'],
  ['3E EQ', 'Résous : 3x − 7 = 11', '6'], ['3E EQ', 'Résous : −4x = 28', '−7'], ['3E EQ', 'Résous : x + 9 = 5', '−4'], ['3E EQ', 'Résous : −2x + 5 = 17', '−6'],
  ['3E VALX', 'Calcule 3x − 5 pour x = −2.', '−11'], ['3E VALX', 'Calcule −4x + 7 pour x = 3.', '−5'], ['3E VALX', 'Calcule 2x + 9 pour x = −4.', '1'],
  ['3E ENCH', 'Calcule : 7 − 3 × (2 − 6)', '19'], ['3E ENCH', 'Calcule : (−4 − 5) × (3 + (−7))', '36'], ['3E ENCH', 'Calcule : 2,5 − 1,5 × 4', '−3,5'],
  ['3E ENCH', 'Calcule : −1,5 + 2,5 × 6', '13,5'], ['3E ENCH', 'Calcule : −3² + 4', '−5'], ['3E ENCH', 'Calcule : −5² + 12', '−13'],
  ['3E FRAC2', 'Calcule (résultat irréductible) : 2/3 + 1/4', '11/12'], ['3E FRAC2', 'Calcule (résultat irréductible) : 5/6 + 1/3', '7/6'],
  ['3E FRAC2', 'Calcule (résultat irréductible) : 2/3 ÷ 4/5', '5/6'], ['3E FRAC2', 'Calcule (résultat irréductible) : 3/4 ÷ 1/2', '3/2'],
  ['3E FRPRIO', 'Calcule (résultat irréductible) : 1/3 + 2/3 × 2', '5/3'], ['3E FRPRIO', 'Calcule (résultat irréductible) : (2/5 − 1/10) × 4', '6/5'],
  ['3E FRPRIO', 'Calcule (résultat irréductible) : 1 − 2/3 × 3/4', '1/2'],
  ['3E EQ2', 'Résous : 5x − 3 = 2x + 9', '4'], ['3E EQ2', 'Résous : 7x + 2 = 3x − 10', '−3'], ['3E EQ2', 'Résous : 4x + 1 = −2x + 9', '4/3'], ['3E EQ2', 'Résous : 3x − 5 = 7x + 1', '−3/2'],
  ['3E VALX2', 'Calcule x² − 3x + 2 pour x = −2.', '12'], ['3E VALX2', 'Calcule 2x² + x − 5 pour x = −3.', '10'], ['3E VALX2', 'Calcule −x² + 4x pour x = −2.', '−12'],
  ['3E RAC2', 'Combien vaut √(9 + 16) ?', '5'], ['3E RAC2', 'Combien vaut √(64 + 225) ?', '17'],
];

describe('les exemples vérifiés du PO sont relus à l\'identique par le calcul indépendant', () => {
  it.each(exemples)('%s : %s -> %s', (_nom, enonce, reponse) => {
    const attendu = valeurReponse(reponse);
    expect(attendu, `réponse du PO illisible : ${reponse}`).not.toBeNull();
    const v = calculerEnonce(enonce);
    expect(v, `énoncé illisible : ${enonce}`).not.toBeNull();
    expect(rstr(v!)).toBe(rstr(attendu!));
    expect(requ(v!, attendu!)).toBe(true);
  });
});

describe('écritures des réponses du PO (notation scientifique, puissances)', () => {
  it.each([
    ['(6 × 10⁵) × (4 × 10⁻²)', '2,4 × 10⁴'], ['10⁵ × 10⁻³', '10²'], ['5,2 × 10⁻⁴', '0,000 52'], ['3,7 × 10⁷', '37 000 000'],
    ['10⁻³', '0,001'], ['2⁵', '32'], ['(−3)³', '−27'], ['2 × 3² × 17', '306'], ['2² × 3² × 5', '180'],
  ])('%s vaut %s', (a, b) => {
    const x = valeurReponse(a), y = valeurReponse(b);
    expect(x).not.toBeNull();
    expect(y).not.toBeNull();
    expect(requ(x!, y!)).toBe(true);
  });
});

describe('nombres en lettres (orthographe rectifiée de 1990)', () => {
  it.each([
    [0, 'zéro'], [7, 'sept'], [16, 'seize'], [17, 'dix-sept'], [21, 'vingt-et-un'], [31, 'trente-et-un'], [61, 'soixante-et-un'],
    [71, 'soixante-et-onze'], [74, 'soixante-quatorze'], [77, 'soixante-dix-sept'], [80, 'quatre-vingts'], [81, 'quatre-vingt-un'],
    [91, 'quatre-vingt-onze'], [98, 'quatre-vingt-dix-huit'], [100, 'cent'], [101, 'cent-un'], [200, 'deux-cents'],
    [234, 'deux-cent-trente-quatre'], [280, 'deux-cent-quatre-vingts'], [541, 'cinq-cent-quarante-et-un'], [1000, 'mille'],
  ])('%i s\'écrit %s', (n, mots) => {
    expect(enLettres(n)).toBe(mots);
  });
});

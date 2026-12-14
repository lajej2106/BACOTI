// Les choix de QCM donnés en exemple par le PO : quand le générateur tire exactement l'énoncé de l'exemple,
// les quatre choix doivent être ceux du PO (au CP, dans l'ordre croissant ; ailleurs, sans tenir compte de l'ordre).
// Si l'énoncé de l'exemple n'est pas tiré en 8 000 essais, le test est ignoré (et signalé comme tel).
import { describe, expect, it } from 'vitest';
import type { Intensite } from '../../src/jeu/banque';
import { graine, type NiveauGen } from './outils';
import { genererQuestion } from './tirages';

type Exemple = { niveau: NiveauGen; intensite: Intensite; code: string; enonce: string | RegExp; choix: string[] };
const cp = (code: string, enonce: string, ...choix: number[]): Exemple => ({ niveau: 'cp', intensite: 'normal', code, enonce, choix: choix.map(String) });

const EXEMPLES: Exemple[] = [
  cp('TABLES', '7 + 5 = ?', 2, 11, 12, 13), cp('TABLES', '4 + ? = 12', 7, 8, 9, 16), cp('TABLES', '10 = 7 + ?', 2, 3, 4, 17), cp('TABLES', '? + 6 = 9', 2, 3, 4, 15),
  cp('DOUBLE', 'Le double de 7 = ?', 9, 13, 14, 15), cp('DOUBLE', 'Le double de 40 = ?', 8, 70, 80, 90), cp('DOUBLE', 'La moitié de 60 = ?', 3, 20, 30, 40),
  cp('DOUBLE', 'La moitié de 14 = ?', 6, 7, 8, 28), cp('DOUBLE', 'Le double de ? = 12', 5, 6, 7, 24), cp('DOUBLE', 'La moitié de ? = 8', 4, 14, 16, 18), cp('DOUBLE', 'Le double de 1 = ?', 1, 2, 3, 4),
  cp('PLUSMOINS', '37 + 10 = ?', 37, 38, 47, 57), cp('PLUSMOINS', '76 − 30 = ?', 36, 46, 56, 73), cp('PLUSMOINS', '17 − 2 = ?', 14, 15, 16, 25),
  cp('COMPL', '74 + ? = 80', 4, 5, 6, 7), cp('COMPL', '38 + ? = 40', 1, 2, 3, 8), cp('COMPL', '95 + ? = 100', 4, 5, 6, 100),
  cp('AJOUTK', '47 + 8 = ?', 45, 54, 55, 56), cp('AJOUTK', '32 + 4 = ?', 35, 36, 37, 46), cp('AJOUTK', '66 + 7 = ?', 63, 72, 73, 74),
  cp('AJOUT9', '37 + 9 = ?', 36, 45, 46, 47), cp('AJOUT9', '54 + 9 = ?', 53, 62, 63, 64), cp('AJOUT9', '88 + 9 = ?', 87, 96, 97, 98),
  cp('DIZMOINS', '50 − 6 = ?', 44, 45, 46, 56), cp('DIZMOINS', '80 − 3 = ?', 73, 77, 78, 83), cp('DIZMOINS', '100 − 4 = ?', 94, 95, 96, 97),
  cp('SOMME', '47 + 28 = ?', 65, 74, 75, 76), cp('SOMME', '32 + 25 = ?', 56, 57, 58, 67), cp('SOMME', '56 + 37 = ?', 83, 92, 93, 94),
  cp('MOITIE', 'La moitié de 46 = ?', 23, 24, 26, 92), cp('MOITIE', 'La moitié de 84 = ?', 41, 42, 43, 44), cp('MOITIE', 'La moitié de 28 = ?', 14, 15, 18, 56),

  { niveau: 'cm2', intensite: 'bouillant', code: 'DECADD', enonce: /^8,6 \+ 7,8/, choix: ['16,4', '15,14', '15,4', '17,4'] },
  { niveau: 'cm2', intensite: 'bouillant', code: 'DECADD', enonce: /^6,7 \+ 5,9/, choix: ['12,6', '11,16', '11,6', '13,6'] },
  { niveau: 'cm2', intensite: 'bouillant', code: 'PRODDIZ', enonce: /^900 × 700/, choix: ['630000', '63000', '6300000', '6300'] },
  { niveau: 'cm2', intensite: 'bouillant', code: 'PRODDIZ', enonce: /^50 × 400/, choix: ['20000', '2000', '200000', '200'] },
  { niveau: 'cm2', intensite: 'feu', code: 'ARRONDIFRAC', enonce: /1\/3/, choix: ['0,33', '0,3', '0,13', '0,34'] },
  { niveau: 'cm2', intensite: 'feu', code: 'ARRONDIFRAC', enonce: /2\/3/, choix: ['0,67', '0,66', '0,23', '0,6'] },
  { niveau: 'cm2', intensite: 'feu', code: 'ARRONDIFRAC', enonce: /1\/6/, choix: ['0,17', '0,16', '0,61', '0,1'] },
  { niveau: 'cm2', intensite: 'feu', code: 'ARRONDIFRAC', enonce: /1\/9/, choix: ['0,11', '0,1', '0,19', '0,9'] },
  { niveau: 'cm2', intensite: 'normal', code: 'FRACDEC-INV', enonce: /0,5(?!\d)/, choix: ['1/2', '1/5', '2/5', '1/4'] },
  { niveau: 'cm2', intensite: 'normal', code: 'FRACDEC-INV', enonce: /0,75/, choix: ['3/4', '7/5', '3/5', '1/4'] },
  { niveau: 'cm2', intensite: 'normal', code: 'FRACDEC-INV', enonce: /0,001/, choix: ['1/1000', '1/100', '1/10', '1/4'] },

  { niveau: '3e', intensite: 'normal', code: 'PUISS', enonce: /10⁻³/, choix: ['0,001', '−1000', '0,0001', '−30'] },
  { niveau: '3e', intensite: 'normal', code: 'PUISS', enonce: /10⁴/, choix: ['10000', '0,0001', '1000', '40'] },
  { niveau: '3e', intensite: 'normal', code: 'PUISS', enonce: /2⁵/, choix: ['32', '10', '16', '25'] },
  { niveau: '3e', intensite: 'normal', code: 'PUISS', enonce: /\(−3\)³/, choix: ['−27', '−9', '9', '27'] },
  { niveau: '3e', intensite: 'bouillant', code: 'FRAC2', enonce: /2\/3 \+ 1\/4/, choix: ['11/12', '3/7', '1/4', '1/6'] },
  { niveau: '3e', intensite: 'bouillant', code: 'FRAC2', enonce: /1\/2 \+ 2\/5/, choix: ['9/10', '3/7', '3/10', '1/5'] },
  { niveau: '3e', intensite: 'bouillant', code: 'FRAC2', enonce: /2\/3 ÷ 4\/5/, choix: ['5/6', '8/15', '6/5', '11/6'] },
  { niveau: '3e', intensite: 'bouillant', code: 'FRAC2', enonce: /3\/4 ÷ 1\/2/, choix: ['3/2', '3/8', '2/3', '5/2'] },
  { niveau: '3e', intensite: 'bouillant', code: 'RAC2', enonce: /√\(9 \+ 16\)/, choix: ['5', '7', '25', '12,5'] },
  { niveau: '3e', intensite: 'bouillant', code: 'RAC2', enonce: /√\(64 \+ 225\)/, choix: ['17', '23', '289', '144,5'] },
  { niveau: '3e', intensite: 'bouillant', code: 'RAC2', enonce: /√50(?!\d)/, choix: ['7 et 8', '6 et 7', '8 et 9', '25 et 26'] },
  { niveau: '3e', intensite: 'bouillant', code: 'RAC2', enonce: /√130(?!\d)/, choix: ['11 et 12', '10 et 11', '12 et 13', '65 et 66'] },
  { niveau: '3e', intensite: 'feu', code: 'RACSIMP', enonce: /√20(?!\d)/, choix: ['2√5', '4√5', '5√2', '3√5'] },
  { niveau: '3e', intensite: 'feu', code: 'RACSIMP', enonce: /√75(?!\d)/, choix: ['5√3', '25√3', '3√5', '6√3'] },
  { niveau: '3e', intensite: 'feu', code: 'MILIEU', enonce: /A\(2 ; 6\).*B\(8 ; −2\)/, choix: ['(5 ; 2)', '(10 ; 4)', '(3 ; −4)', '(2 ; 5)'] },
  { niveau: '3e', intensite: 'feu', code: 'IDREM', enonce: /x² \+ 6x \+ 9(?!\d)/, choix: ['(x + 3)²', '(x − 3)²', '(x + 9)²', '(x + 3)(x − 3)'] },
  { niveau: '3e', intensite: 'feu', code: 'INEQ', enonce: /2x \+ 3 < 9/, choix: [']−∞ ; 3[', ']3 ; +∞[', ']−∞ ; 3]', ']−∞ ; 6['] },
];

const norm = (t: string) => t.replace(/\s+/g, '').replaceAll('-', '−').replace(/ | /g, '');
const CAP = 8000;

describe('choix de QCM des exemples du PO', () => {
  const dejaTires = new Map<string, { enonce: string; choix: string[] }[]>();
  function tirer(niveau: NiveauGen, intensite: Intensite, code: string) {
    const cle = `${niveau}/${intensite}/${code}`;
    if (!dejaTires.has(cle)) {
      const h = graine(`po/${cle}`);
      dejaTires.set(cle, Array.from({ length: CAP }, () => { const e = genererQuestion(niveau, intensite, h, code); return { enonce: e.enonce!, choix: (e as { choix: string[] }).choix }; }));
    }
    return dejaTires.get(cle)!;
  }

  it.for(EXEMPLES.map((x) => ({ nom: `${x.niveau} ${x.intensite} ${x.code} : ${x.enonce}`, x }))) ('$nom', ({ x }, { skip }) => {
    const trouve = tirer(x.niveau, x.intensite, x.code).find((t) => (typeof x.enonce === 'string' ? t.enonce === x.enonce : x.enonce.test(t.enonce)));
    if (!trouve) skip(`énoncé non tiré en ${CAP} essais`);
    if (x.niveau === 'cp') expect(trouve!.choix, trouve!.enonce).toEqual(x.choix);
    else expect(trouve!.choix.map(norm).sort(), trouve!.enonce).toEqual(x.choix.map(norm).sort());
  });
});

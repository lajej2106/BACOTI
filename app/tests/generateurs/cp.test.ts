// Échauffement CP : réponses recalculées de façon indépendante, plages et exclusions du PO, consigne orale en lettres.
// Source : docs/tickets/BAC-001-prd-jeu-revision/10-echauffement-cp.md
import { describe, expect, it } from 'vitest';
import type { Exercice, Intensite } from '../../src/jeu/banque';
import { calculerEnonce, enLettres, entiersDe, nombresDe, requ, rnum, valeurReponse } from './outils';
import { qcm, tirages } from './tirages';

const CALCULS: Record<Intensite, string[]> = {
  normal: ['TABLES', 'DOUBLE', 'PLUSMOINS', 'COMPL', 'AJOUTK', 'AJOUT9', 'DIZMOINS', 'SOMME', 'MOITIE'],
  bouillant: ['TABLES', 'DOUBLE', 'PLUSMOINS', 'COMPL', 'DIZMOINS', 'SOMME', 'MOITIE', 'ADD3', 'CHAINE'],
  feu: ['MULT', 'DOUBLE', 'PLUS19', 'MOINSK', 'FOIS10', 'CENTAINES'],
};
const PROBLEMES: Record<Intensite, string[]> = { normal: ['PB1', 'PBGROUPES'], bouillant: ['PB1', 'PB2', 'PBGROUPES'], feu: ['PBCOMPARE'] };
const INTENSITES: Intensite[] = ['normal', 'bouillant', 'feu'];

const unites = (n: number) => n % 10;
const dans = (x: number, min: number, max: number) => x >= min && x <= max;
const msg = (e: Exercice) => `${e.id} « ${e.enonce} »`;
const reponseNb = (e: Exercice) => rnum(valeurReponse((e as { reponse: string }).reponse)!);

/** Les entiers de l'énoncé sans la case cherchée. */
const ns = (e: Exercice) => entiersDe(e.enonce!);

describe('CP : la réponse est celle que l\'on recalcule à partir de l\'énoncé', () => {
  for (const intensite of INTENSITES) {
    for (const code of CALCULS[intensite]) {
      it(`${intensite} ${code} : réponse = calcul de l'énoncé, et consigne orale = énoncé lu en lettres`, () => {
        for (const e of tirages('cp', intensite, code)) {
          const calcule = calculerEnonce(e.enonce!);
          expect(calcule, `énoncé non lisible : ${msg(e)}`).not.toBeNull();
          const donnee = valeurReponse((e as { reponse: string }).reponse);
          expect(donnee, `réponse non lisible : ${msg(e)}`).not.toBeNull();
          expect(requ(calcule!, donnee!), `${msg(e)} : réponse ${(e as { reponse: string }).reponse}`).toBe(true);
          for (const n of ns(e)) {
            expect(e.consigneOrale!.toLowerCase(), `« ${e.consigneOrale} » devrait dire ${n} en lettres : ${enLettres(n)} (${e.id})`).toContain(enLettres(n));
          }
        }
      });
    }
  }
});

describe('CP : nombres de 0 à 100 (Feu : jusqu\'à 1 000), jamais négatifs, choix du QCM croissants', () => {
  for (const intensite of INTENSITES) {
    it(`${intensite}`, () => {
      const max = intensite === 'feu' ? 1000 : 100;
      for (const code of [...CALCULS[intensite], ...PROBLEMES[intensite]]) {
        for (const e of tirages('cp', intensite, code)) {
          for (const n of ns(e)) expect(dans(n, 0, max), `${n} hors de 0..${max} : ${msg(e)}`).toBe(true);
          expect(dans(reponseNb(e), 0, max), `réponse hors plage : ${msg(e)}`).toBe(true);
          if (e.type === 'qcm') {
            const vals = qcm(e).choix.map((c) => Number(c.replaceAll(' ', '')));
            for (const v of vals) expect(dans(v, 0, max), `choix ${v} hors plage : ${msg(e)}`).toBe(true);
            expect(vals, `choix non croissants : ${msg(e)}`).toEqual([...vals].sort((a, b) => a - b));
          }
        }
      }
    });
  }
});

describe('CP : plages et exclusions propres à chaque générateur', () => {
  it('TABLES Normal : A et B de 1 à 10, somme jusqu\'à 20, les 5 formes', () => {
    const formes = new Set<string>();
    for (const e of tirages('cp', 'normal', 'TABLES')) {
      const n = ns(e), r = reponseNb(e);
      const c = /=\s*\?$/.test(e.enonce!) ? r : Math.max(...n);
      const [a, b] = /=\s*\?$/.test(e.enonce!) ? n : [n.find((x) => x !== c) ?? c / 2, r];
      expect(dans(a, 1, 10) && dans(b, 1, 10), `A ou B hors 1..10 : ${msg(e)}`).toBe(true);
      expect(c, msg(e)).toBe(a + b);
      formes.add(e.enonce!.replace(/\d+/g, '#'));
    }
    expect(formes.size, `formes vues : ${[...formes].join(' | ')}`).toBeGreaterThanOrEqual(5);
  });

  it('TABLES Bouillant : seulement les trous, passage de 10 (C ≥ 11), A et B de 2 à 9', () => {
    for (const e of tirages('cp', 'bouillant', 'TABLES')) {
      expect(/^\d+ \+ \d+ = \?$/.test(e.enonce!), `forme A + B = ? interdite : ${msg(e)}`).toBe(false);
      const n = ns(e), r = reponseNb(e), c = Math.max(...n), visible = n.find((x) => x !== c) ?? c / 2;
      expect(c, `C doit passer 10 : ${msg(e)}`).toBeGreaterThanOrEqual(11);
      expect(dans(visible, 2, 9) && dans(r, 2, 9), `A ou B hors 2..9 : ${msg(e)}`).toBe(true);
    }
  });

  it('DOUBLE Normal : doubles de 1 à 10 et des dizaines 20 à 50, moitiés de 2 à 20 (pairs) et de 40, 60, 80, 100 ; les 4 formes', () => {
    const N1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50];
    const M = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 40, 60, 80, 100];
    const formes = new Set<string>();
    for (const e of tirages('cp', 'normal', 'DOUBLE')) {
      const [x] = ns(e), double = /double/i.test(e.enonce!), trou = !/=\s*\?$/.test(e.enonce!);
      if (double) expect(N1, msg(e)).toContain(trou ? x / 2 : x);
      else expect(M, msg(e)).toContain(trou ? 2 * x : x);
      formes.add(`${double}/${trou}`);
    }
    expect(formes.size).toBe(4);
  });

  it('DOUBLE Bouillant : seulement les formes à trou', () => {
    for (const e of tirages('cp', 'bouillant', 'DOUBLE')) expect(/de \?\s*=/.test(e.enonce!), msg(e)).toBe(true);
  });

  it('DOUBLE Feu : doubles de 25, 35, 45, 100, 150, 200, 250, 300, 500 ; moitiés de 50, 70, 90, 200…1 000 ; k × 25 avec k de 2 à 4', () => {
    const D = [25, 35, 45, 100, 150, 200, 250, 300, 500], H = [50, 70, 90, 200, 300, 400, 500, 600, 1000];
    const genres = new Set<string>();
    for (const e of tirages('cp', 'feu', 'DOUBLE')) {
      const t = e.enonce!;
      if (/double/i.test(t)) { expect(D, msg(e)).toContain(ns(e)[0]); genres.add('double'); }
      else if (/moitié/i.test(t)) { expect(H, msg(e)).toContain(ns(e)[0]); genres.add('moitie'); }
      else { expect(/^(\d) × 25 = \?$/.test(t), msg(e)).toBe(true); expect(dans(ns(e)[0], 2, 4), msg(e)).toBe(true); genres.add('fois25'); }
    }
    expect(genres.size).toBe(3);
  });

  it('PLUSMOINS Normal : s = 1 ou 2, 10, ou une dizaine de 20 à 90 (à parts égales), + et −, résultat de 1 à 100', () => {
    const classes = { petit: 0, dix: 0, dizaines: 0 }, signes = new Set<string>();
    for (const e of tirages('cp', 'normal', 'PLUSMOINS')) {
      const m = /^(\d+) ([+−]) (\d+) = \?$/.exec(e.enonce!);
      expect(m, `forme inattendue : ${msg(e)}`).not.toBeNull();
      const s = Number(m![3]);
      if (s <= 2) { expect(s).toBeGreaterThanOrEqual(1); classes.petit++; } else if (s === 10) classes.dix++; else { expect(s % 10 === 0 && dans(s, 20, 90), msg(e)).toBe(true); classes.dizaines++; }
      signes.add(m![2]);
      expect(dans(reponseNb(e), 1, 100), msg(e)).toBe(true);
    }
    expect(signes.size).toBe(2);
    for (const [k, v] of Object.entries(classes)) expect(v, `classe ${k}`).toBeGreaterThanOrEqual(40);
  });

  it('PLUSMOINS Bouillant : s est une dizaine de 10 à 90, formes à trou, nombres de 1 à 100', () => {
    for (const e of tirages('cp', 'bouillant', 'PLUSMOINS')) {
      expect(/\?/.test(e.enonce!) && !/=\s*\?$/.test(e.enonce!), `forme à trou attendue : ${msg(e)}`).toBe(true);
      for (const n of [...ns(e), reponseNb(e)]) expect(dans(n, 1, 100), msg(e)).toBe(true);
      const s = /^\?/.test(e.enonce!) ? ns(e)[0] : reponseNb(e); // s est lu dans l'énoncé quand il est visible, sinon c'est la réponse
      expect(s % 10 === 0 && dans(s, 10, 90), `s = ${s} : ${msg(e)}`).toBe(true);
    }
  });

  it('COMPL Normal : complément à la dizaine supérieure d\'un nombre de 11 à 99 qui n\'est pas une dizaine', () => {
    for (const e of tirages('cp', 'normal', 'COMPL')) {
      const [n, d] = ns(e);
      expect(dans(n, 11, 99) && n % 10 !== 0, msg(e)).toBe(true);
      expect(d, msg(e)).toBe((Math.floor(n / 10) + 1) * 10);
    }
  });

  it('COMPL Bouillant : n de 11 à 98, passage de dizaine, k de 2 à 9, m ≤ 100 et pas une dizaine', () => {
    for (const e of tirages('cp', 'bouillant', 'COMPL')) {
      const [n, m] = ns(e), k = m - n;
      expect(dans(n, 11, 98) && n % 10 !== 0, msg(e)).toBe(true);
      expect(dans(k, 2, 9), `k=${k} : ${msg(e)}`).toBe(true);
      expect(unites(n) + k, `pas de passage de dizaine : ${msg(e)}`).toBeGreaterThanOrEqual(10);
      expect(m <= 100 && m % 10 !== 0, msg(e)).toBe(true);
    }
  });

  it('AJOUTK : k de 2 à 8, n de 10 à 98, résultat ≤ 100, environ une fois sur deux avec passage de dizaine', () => {
    let avec = 0;
    const exos = tirages('cp', 'normal', 'AJOUTK');
    for (const e of exos) {
      const [n, k] = ns(e);
      expect(dans(k, 2, 8) && dans(n, 10, 98) && n + k <= 100, msg(e)).toBe(true);
      if (unites(n) + k >= 10) avec++;
    }
    expect(avec).toBeGreaterThan(60);
    expect(avec).toBeLessThan(140);
  });

  it('AJOUT9 : n de 12 à 89, chiffre des unités de 2 à 9', () => {
    for (const e of tirages('cp', 'normal', 'AJOUT9')) {
      const [n, neuf] = ns(e);
      expect(neuf).toBe(9);
      expect(dans(n, 12, 89) && dans(unites(n), 2, 9), msg(e)).toBe(true);
    }
  });

  it('DIZMOINS : dizaine entière de 20 à 100 moins un nombre de 1 à 9 (jamais 10 − k)', () => {
    for (const e of tirages('cp', 'normal', 'DIZMOINS')) {
      const [d, k] = ns(e);
      expect(d % 10 === 0 && dans(d, 20, 100) && dans(k, 1, 9), msg(e)).toBe(true);
    }
    for (const e of tirages('cp', 'bouillant', 'DIZMOINS')) {
      const n = ns(e), r = reponseNb(e), gauche = /^\? −/.test(e.enonce!);
      const d = gauche ? r : n[0], k = gauche ? n[0] : r;
      expect(d % 10 === 0 && dans(d, 20, 100) && dans(k, 1, 9), msg(e)).toBe(true);
    }
  });

  it('SOMME : a et b de 11 à 89, a + b ≤ 100 ; Bouillant : retenue obligatoire ; Normal : avec et sans retenue', () => {
    let avec = 0, sans = 0;
    for (const e of tirages('cp', 'normal', 'SOMME')) {
      const [a, b] = ns(e);
      expect(dans(a, 11, 89) && dans(b, 11, 89) && a + b <= 100, msg(e)).toBe(true);
      if (unites(a) + unites(b) >= 10) avec++; else sans++;
    }
    expect(avec).toBeGreaterThanOrEqual(40);
    expect(sans).toBeGreaterThanOrEqual(40);
    for (const e of tirages('cp', 'bouillant', 'SOMME')) {
      const [a, b] = ns(e);
      expect(dans(a, 11, 89) && dans(b, 11, 89) && a + b <= 100, msg(e)).toBe(true);
      expect(unites(a) + unites(b), `sans retenue : ${msg(e)}`).toBeGreaterThanOrEqual(10);
    }
  });

  it('MOITIE : Normal, dizaines paires (22…28, 42…88) ; Bouillant, dizaines impaires (32…38, 52…98), unités 2, 4, 6 ou 8', () => {
    for (const e of tirages('cp', 'normal', 'MOITIE')) {
      const [m] = ns(e);
      expect(m >= 22 && [2, 4, 6, 8].includes(unites(m)) && Math.floor(m / 10) % 2 === 0, msg(e)).toBe(true);
    }
    for (const e of tirages('cp', 'bouillant', 'MOITIE')) {
      const [m] = ns(e);
      expect(m >= 32 && [2, 4, 6, 8].includes(unites(m)) && Math.floor(m / 10) % 2 === 1, msg(e)).toBe(true);
    }
  });

  it('ADD3 : trois nombres de 1 à 9 dont deux font 10, le troisième de 2 à 9, la paire pas toujours côte à côte', () => {
    let cote = 0, loin = 0;
    for (const e of tirages('cp', 'bouillant', 'ADD3')) {
      const [x, y, z] = ns(e);
      expect(ns(e)).toHaveLength(3);
      expect([x, y, z].every((v) => dans(v, 1, 9)), msg(e)).toBe(true);
      const paires = [[x, y, z], [y, z, x], [x, z, y]].filter(([p, q]) => p + q === 10);
      expect(paires.length, `aucune paire à 10 : ${msg(e)}`).toBeGreaterThan(0);
      expect(dans(Math.min(...paires.map(([, , c]) => c)), 2, 9) || paires.length > 1, msg(e)).toBe(true);
      if (x + z === 10 && x + y !== 10 && y + z !== 10) loin++; else cote++;
    }
    expect(cote).toBeGreaterThan(0);
    expect(loin).toBeGreaterThan(0);
  });

  it('CHAINE : n + k (passage de dizaine) puis ± 10, 20 ou 30 ; tout reste entre 1 et 100', () => {
    const op2 = new Set<string>();
    for (const e of tirages('cp', 'bouillant', 'CHAINE')) {
      const m = /^(\d+) \+ (\d+) ([+−]) (\d+) = \?$/.exec(e.enonce!);
      expect(m, `forme inattendue : ${msg(e)}`).not.toBeNull();
      const [n, k, j] = [Number(m![1]), Number(m![2]), Number(m![4])];
      expect(dans(n, 11, 89) && dans(k, 3, 9) && [10, 20, 30].includes(j), msg(e)).toBe(true);
      expect(unites(n) + k, `op1 sans passage de dizaine : ${msg(e)}`).toBeGreaterThanOrEqual(10);
      const milieu = n + k;
      expect(dans(milieu, 1, 100) && dans(m![3] === '+' ? milieu + j : milieu - j, 1, 100), msg(e)).toBe(true);
      op2.add(`${m![3]}${j}`);
    }
    expect(op2.size, `opérations vues : ${[...op2]}`).toBe(6);
  });

  it('MULT (Feu) : facteurs de 2 à 10, tables de 2, 3, 4, 5 ou 10 seulement ; jamais × 0 ni × 1', () => {
    for (const e of tirages('cp', 'feu', 'MULT')) {
      const n = ns(e), r = reponseNb(e);
      const directe = /=\s*\?$/.test(e.enonce!);
      const [f1, f2] = directe ? n : [n.find((x) => x !== Math.max(...n)) ?? Math.max(...n) / r, r];
      expect(dans(f1, 2, 10) && dans(f2, 2, 10), msg(e)).toBe(true);
      expect([f1, f2].some((f) => [2, 3, 4, 5, 10].includes(f)), `table de 6 à 9 : ${msg(e)}`).toBe(true);
    }
  });

  it('PLUS19 (Feu) : n + 19 ou n + 29 (n de 12 à 79, unités de 2 à 9, résultat ≤ 100), n − 9 (n de 12 à 100, pas une dizaine)', () => {
    const vus = new Set<string>();
    for (const e of tirages('cp', 'feu', 'PLUS19')) {
      const m = /^(\d+) ([+−]) (\d+) = \?$/.exec(e.enonce!);
      expect(m, msg(e)).not.toBeNull();
      const [n, p] = [Number(m![1]), Number(m![3])];
      if (m![2] === '+') { expect([19, 29], msg(e)).toContain(p); expect(dans(n, 12, 79) && dans(unites(n), 2, 9) && n + p <= 100, msg(e)).toBe(true); }
      else { expect(p).toBe(9); expect(dans(n, 12, 100) && n % 10 !== 0, msg(e)).toBe(true); }
      vus.add(`${m![2]}${p}`);
    }
    expect(vus.size).toBe(3);
  });

  it('MOINSK (Feu) : n de 21 à 99 (pas une dizaine), k de 2 à 8, unités de n < k (changement de dizaine)', () => {
    for (const e of tirages('cp', 'feu', 'MOINSK')) {
      const [n, k] = ns(e);
      expect(dans(n, 21, 99) && n % 10 !== 0 && dans(k, 2, 8), msg(e)).toBe(true);
      expect(unites(n), `pas de changement de dizaine : ${msg(e)}`).toBeLessThan(k);
    }
  });

  it('FOIS10 (Feu) : n de 2 à 99 fois 10', () => {
    for (const e of tirages('cp', 'feu', 'FOIS10')) {
      const [n, dix] = ns(e);
      expect(dix === 10 && dans(n, 2, 99), msg(e)).toBe(true);
    }
  });

  it('CENTAINES (Feu) : n de 100 à 999 plus ou moins des dizaines ou des centaines, sans retenue ni emprunt, résultat de 100 à 999', () => {
    for (const e of tirages('cp', 'feu', 'CENTAINES')) {
      const m = /^(\d+) ([+−]) (\d+) = \?$/.exec(e.enonce!);
      expect(m, msg(e)).not.toBeNull();
      const [n, plus, d] = [Number(m![1]), m![2] === '+', Number(m![3])];
      expect(dans(n, 100, 999), msg(e)).toBe(true);
      const grand = d >= 100;
      expect(grand ? d % 100 === 0 && d <= 900 : d % 10 === 0 && dans(d, 10, 90), msg(e)).toBe(true);
      const chiffre = grand ? Math.floor(n / 100) : Math.floor(n / 10) % 10, delta = grand ? d / 100 : d / 10;
      if (plus) expect(chiffre + delta, `retenue : ${msg(e)}`).toBeLessThanOrEqual(9);
      else expect(chiffre - delta, `emprunt : ${msg(e)}`).toBeGreaterThanOrEqual(grand ? 1 : 0);
      expect(dans(reponseNb(e), 100, 999), msg(e)).toBe(true);
    }
  });
});

describe('CP : petits problèmes (réponse recalculée d\'après les mots de l\'énoncé)', () => {
  const sans = (e: Exercice) => e.enonce!;

  it('PB1 : ajout, retrait, parties-tout, état initial ; réponses et plages Normal / Bouillant', () => {
    for (const intensite of ['normal', 'bouillant'] as const) {
      const genres = new Set<string>();
      for (const e of tirages('cp', intensite, 'PB1')) {
        const t = sans(e), n = nombresDe(t).map(rnum), r = reponseNb(e);
        let attendu: number, genre: string;
        if (/au début|avant/i.test(t)) { genre = 'G4'; attendu = n[0] + n[1]; expect(dans(n[0], 2, 29) && dans(n[1], 10, 70), msg(e)).toBe(true); expect(intensite === 'normal' ? dans(n[0], 2, 9) : dans(n[0], 11, 29), msg(e)).toBe(true); }
        else if (/en tout/i.test(t)) { genre = 'G3'; attendu = n[0] + n[1]; if (intensite === 'normal') expect(dans(n[0], 10, 50) && dans(n[1], 10, 40), msg(e)).toBe(true); else { expect(dans(n[0], 11, 59) && dans(n[1], 11, 59), msg(e)).toBe(true); expect(unites(n[0]) + unites(n[1]), `sans retenue : ${msg(e)}`).toBeGreaterThanOrEqual(10); } }
        else if (/\b(donne|reste)/i.test(t)) {
          genre = 'G2'; attendu = n[0] - n[1];
          if (intensite === 'normal') { expect(dans(n[0], 10, 60) && dans(n[1], 2, 9), msg(e)).toBe(true); expect(unites(n[0]) >= n[1] || n[0] % 10 === 0, `changement de dizaine au Normal : ${msg(e)}`).toBe(true); }
          else { expect(dans(n[0], 20, 90) && dans(n[1], 3, 19), msg(e)).toBe(true); expect(unites(n[0]), `pas de changement de dizaine : ${msg(e)}`).toBeLessThan(unites(n[1])); }
        } else if (/\b(gagne|trouve|cueille|reçoit)\b/i.test(t)) {
          genre = 'G1'; attendu = n[0] + n[1];
          if (intensite === 'normal') expect(dans(n[0], 10, 60) && dans(n[1], 2, 9), msg(e)).toBe(true); else expect(dans(n[0], 20, 70) && dans(n[1], 11, 29), msg(e)).toBe(true);
        } else { throw new Error(`gabarit PB1 non reconnu : ${msg(e)}`); }
        expect(r, `${genre} : ${msg(e)}`).toBe(attendu);
        expect(attendu <= 100 && attendu >= 0, msg(e)).toBe(true);
        genres.add(genre);
      }
      expect(genres.size, `genres vus : ${[...genres]}`).toBe(4);
    }
  });

  it('PB2 (Bouillant) : deux étapes ou donnée inutile ; tout résultat de 1 à 100', () => {
    const genres = new Set<string>();
    for (const e of tirages('cp', 'bouillant', 'PB2')) {
      const t = sans(e), n = nombresDe(t).map(rnum), r = reponseNb(e);
      let attendu: number, genre: string;
      if (/bus/i.test(t)) { genre = 'G1'; attendu = n[0] - n[1] + n[2]; expect(dans(n[0] - n[1], 1, 100), msg(e)).toBe(true); }
      else if (/roses/i.test(t)) { genre = 'G3'; attendu = n[0] - n[1] - n[2]; expect(attendu, msg(e)).toBeGreaterThanOrEqual(2); }
      else if (/crayons/i.test(t) && /billes/i.test(t)) { genre = 'G4'; attendu = n[0] + n[2]; }
      else if (/puis/i.test(t)) { genre = 'G2'; attendu = n[0] + n[1] - n[2]; expect(dans(n[0] + n[1], 1, 100), msg(e)).toBe(true); }
      else throw new Error(`gabarit PB2 non reconnu : ${msg(e)}`);
      expect(r, `${genre} : ${msg(e)}`).toBe(attendu);
      expect(dans(attendu, 1, 100), msg(e)).toBe(true);
      genres.add(genre);
    }
    expect(genres.size).toBe(4);
  });

  it('PBGROUPES : Normal p boîtes de q objets (additions répétées, ≤ 30, pas 2 × 2) ; Bouillant nombre de paquets ou valeur d\'une part', () => {
    for (const e of tirages('cp', 'normal', 'PBGROUPES')) {
      const [p, q] = nombresDe(sans(e)).map(rnum);
      expect(dans(p, 2, 5) && dans(q, 2, 10) && p * q <= 30, msg(e)).toBe(true);
      expect(p === 2 && q === 2, `2 × 2 exclu : ${msg(e)}`).toBe(false);
      expect(reponseNb(e), msg(e)).toBe(p * q);
    }
    const genres = new Set<string>();
    for (const e of tirages('cp', 'bouillant', 'PBGROUPES')) {
      const t = sans(e), [x, y] = nombresDe(t).map(rnum), r = reponseNb(e);
      if (/partage/i.test(t)) { genres.add('part'); expect(x % y, msg(e)).toBe(0); expect(r, msg(e)).toBe(x / y); expect(dans(y, 2, 5) && dans(r, 2, 6) && x <= 30, msg(e)).toBe(true); }
      else if (/paquets? de/i.test(t)) { genres.add('paquets'); expect(x % y, msg(e)).toBe(0); expect(r, msg(e)).toBe(x / y); expect(dans(y, 2, 6) && dans(r, 2, 5) && x <= 30, msg(e)).toBe(true); }
      else throw new Error(`gabarit PBGROUPES non reconnu : ${msg(e)}`);
    }
    expect(genres.size).toBe(2);
  });

  it('PBCOMPARE (Feu) : « de plus » additionne, « de moins » soustrait, « combien de plus que » cherche l\'écart', () => {
    const genres = new Set<string>();
    for (const e of tirages('cp', 'feu', 'PBCOMPARE')) {
      const t = sans(e), [a, x] = nombresDe(t).map(rnum), r = reponseNb(e);
      if (/de plus que/i.test(t)) { genres.add('G3'); expect(r, msg(e)).toBe(x - a); expect(dans(x - a, 2, 20) && x <= 100, msg(e)).toBe(true); }
      else if (/de plus/i.test(t)) { genres.add('G1'); expect(r, msg(e)).toBe(a + x); expect(dans(a, 10, 60) && dans(x, 2, 20), msg(e)).toBe(true); }
      else if (/de moins/i.test(t)) { genres.add('G2'); expect(r, msg(e)).toBe(a - x); expect(dans(a, 10, 60) && dans(x, 2, 20) && a - x >= 1, msg(e)).toBe(true); }
      else throw new Error(`gabarit PBCOMPARE non reconnu : ${msg(e)}`);
    }
    expect(genres.size).toBe(3);
  });

  it('aucun autre prénom que Bacoti ou {prenom}', () => {
    const prenoms = /\b(Léo|Lucie|Emma|Gabriel|Jules|Léa|Hugo|Louis|Jeanne|Paul|Marie|Tom|Sarah|Chloé|Nathan|Manon|Adam|Inès|Théo|Zoé)\b/;
    for (const intensite of INTENSITES) for (const code of PROBLEMES[intensite]) {
      for (const e of tirages('cp', intensite, code)) {
        const t = `${e.enonce} ${e.consigneOrale}`;
        expect(prenoms.test(t), `prénom inattendu : ${msg(e)}`).toBe(false);
        const milieu = [...t.matchAll(/(?<=[a-zéèêàùç,] )[A-ZÉ]\p{L}*/gu)].map((m) => m[0]);
        expect(milieu.filter((m) => m !== 'Bacoti'), `nom propre inattendu : ${msg(e)}`).toEqual([]);
      }
    }
  });
});

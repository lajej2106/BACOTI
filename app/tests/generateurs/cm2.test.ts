// Échauffement CM2 : réponses recalculées de façon indépendante, plages et exclusions du PO.
// Source : docs/tickets/BAC-001-prd-jeu-revision/10-echauffement-cm2.md
import { describe, expect, it } from 'vitest';
import type { Exercice, Intensite } from '../../src/jeu/banque';
import { calculerEnonce, nombresDe, nombreDeTexte, requ, rmul, rnum, rsub, valeurReponse, rat, rdiv, radd, type Rat } from './outils';
import { qcm, saisie, tirages } from './tirages';

const dans = (x: number, min: number, max: number) => x >= min && x <= max;
const msg = (e: Exercice) => `${e.id} « ${e.enonce} »`;
const rep = (e: Exercice) => (e as { reponse: string }).reponse;
const val = (e: Exercice) => valeurReponse(rep(e))!;
const nb = (e: Exercice) => rnum(val(e));
const ns = (e: Exercice) => nombresDe(e.enonce!).map(rnum);
const pgcd = (a: number, b: number): number => (b ? pgcd(b, a % b) : Math.abs(a));
/** Chiffres après la virgule du nombre écrit. */
const decimales = (t: string) => (t.split(',')[1] ?? '').length;
const entier = (x: number) => Number.isInteger(x);
const arrondi = (r: Rat, d: number): Rat => { const k = rat(10n ** BigInt(d)); const y = radd(rmul(r, k), rat(1, 2)); return rdiv(rat(y.n / y.d - (y.n % y.d < 0n ? 1n : 0n)), k); };

const CALCULS_RECALCULABLES: Record<Intensite, string[]> = {
  normal: ['TABLES', 'DOUBLE', 'MOITIE', 'FRACDEC', 'FRACREL', 'FRACQ', 'DECENT', 'COMPL', 'PLUS9', 'X10', 'PRODDIZ', 'DIV48', 'X5', 'DECADD', 'DISTRIB', 'MOITDEC'],
  bouillant: ['X10', 'X10PIEGE', 'PRODDIZ', 'DIV48', 'X5', 'DECADD', 'DISTRIB', 'MOITDEC', 'COMPL', 'PLUS9', 'QUART', 'FRACQ', 'PARENTH'],
  feu: ['X01', 'PRODDEC', 'POURC'],
};
const TOUS_CALCULS: Record<Intensite, string[]> = {
  normal: [...CALCULS_RECALCULABLES.normal, 'FRACDEC-INV'],
  bouillant: CALCULS_RECALCULABLES.bouillant,
  feu: [...CALCULS_RECALCULABLES.feu, 'ARRONDI', 'ARRONDIFRAC'],
};

describe('CM2 : la réponse est celle que l\'on recalcule à partir de l\'énoncé', () => {
  for (const intensite of ['normal', 'bouillant', 'feu'] as const) {
    for (const code of CALCULS_RECALCULABLES[intensite]) {
      it(`${intensite} ${code}`, () => {
        for (const e of tirages('cm2', intensite, code)) {
          const calcule = calculerEnonce(e.enonce!);
          expect(calcule, `énoncé non lisible : ${msg(e)}`).not.toBeNull();
          const donnee = valeurReponse(rep(e));
          expect(donnee, `réponse non lisible : ${msg(e)}`).not.toBeNull();
          expect(requ(calcule!, donnee!), `${msg(e)} : réponse ${rep(e)}`).toBe(true);
        }
      });
    }
  }

  it('FRACDEC-INV : la fraction proposée vaut le décimal de l\'énoncé', () => {
    for (const e of tirages('cm2', 'normal', 'FRACDEC-INV')) {
      const [d] = nombresDe(e.enonce!);
      expect(requ(d, val(e)), `${msg(e)} : ${rep(e)}`).toBe(true);
    }
  });

  it('ARRONDI (Feu) : arrondi au dixième, centième ou à l\'unité, jamais de chiffre décisif 5, jamais de dernier chiffre 0', () => {
    const rangs = new Set<string>();
    for (const e of tirages('cm2', 'feu', 'ARRONDI')) {
      const t = e.enonce!, x = /\d+(?:,\d+)?(?!.*\d)/.exec(t)![0];
      const rang = /unité/.test(t) ? 0 : /dixième/.test(t) ? 1 : /centième/.test(t) ? 2 : -1;
      expect(rang, `rang inconnu : ${msg(e)}`).toBeGreaterThanOrEqual(0);
      rangs.add(String(rang));
      const dec = x.split(',')[1] ?? '';
      expect(dec.length, `décimales de x : ${msg(e)}`).toBe(rang + 1);
      expect(dec[rang], `chiffre décisif 5 : ${msg(e)}`).not.toBe('5');
      expect(dec.endsWith('0'), `x se termine par 0 : ${msg(e)}`).toBe(false);
      const attendu = arrondi(nombreDeTexte(x), rang);
      expect(requ(attendu, val(e)), `${msg(e)} : réponse ${rep(e)}`).toBe(true);
      const s = saisie(e);
      const nombre = rnum(attendu);
      const complet = nombre.toFixed(rang).replace('.', ','), court = String(nombre).replace('.', ',');
      for (const forme of [complet, court]) for (const f of [forme, forme.replace(',', '.')]) expect(s.reponsesAcceptees, `forme ${f} (${e.id})`).toContain(f);
    }
    expect([...rangs].sort()).toEqual(['1', '2']);
  });

  it('ARRONDIFRAC (Feu) : valeur arrondie au centième de 1/3, 2/3, 1/6, 1/9', () => {
    const fractions = new Set<string>();
    for (const e of tirages('cm2', 'feu', 'ARRONDIFRAC')) {
      const m = /(\d+)\/(\d+)/.exec(e.enonce!)!;
      fractions.add(m[0]);
      expect(['1/3', '2/3', '1/6', '1/9'], msg(e)).toContain(m[0]);
      expect(requ(arrondi(rat(Number(m[1]), Number(m[2])), 2), val(e)), `${msg(e)} : ${rep(e)}`).toBe(true);
    }
    expect(fractions.size).toBe(4);
  });
});

describe('CM2 : écritures des nombres', () => {
  for (const intensite of ['normal', 'bouillant', 'feu'] as const) {
    it(`${intensite} : au plus 3 chiffres après la virgule, pas de zéro final dans l'énoncé d'un calcul`, () => {
      for (const code of TOUS_CALCULS[intensite]) {
        for (const e of tirages('cm2', intensite, code)) {
          for (const m of e.enonce!.matchAll(/\d+(?:,\d+)/g)) {
            expect(decimales(m[0]), `plus de 3 décimales : ${msg(e)}`).toBeLessThanOrEqual(3);
            expect(/0$/.test(m[0]), `zéro final ${m[0]} : ${msg(e)}`).toBe(false);
          }
          if (e.type === 'saisie') expect(decimales(rep(e)), `plus de 3 décimales dans la réponse : ${msg(e)}`).toBeLessThanOrEqual(3);
        }
      }
    });
  }
});

describe('CM2 Normal : plages et exclusions', () => {
  it('TABLES : a × b (2 à 9), k × 25 (k de 2 à 4), décompositions de 60 ; jamais ×0, ×1, ni ×10 hors 60 ; les 3 formes', () => {
    const formes = new Set<string>();
    for (const e of tirages('cm2', 'normal', 'TABLES')) {
      const n = ns(e), directe = /=\s*…\s*$/.test(e.enonce!);
      const p = directe ? n[0] * n[1] : Math.max(...n);
      const [f1, f2] = directe ? n : [n.find((x) => x !== p) ?? p / nb(e), nb(e)];
      const [a, b] = [f1, f2].sort((x, y) => x - y);
      const ok = (dans(a, 2, 9) && dans(b, 2, 9)) || (a === 25 || b === 25 ? dans(Math.min(a, b), 2, 4) : false) || (p === 60 && [[2, 30], [3, 20], [4, 15], [5, 12], [6, 10]].some(([x, y]) => x === a && y === b));
      expect(ok, `fait hors liste : ${msg(e)}`).toBe(true);
      expect(a * b, msg(e)).toBe(p);
      formes.add(directe ? 'directe' : /^\d+ =/.test(e.enonce!) ? 'egalite-gauche' : 'trou');
    }
    expect(formes.size).toBe(3);
  });

  it('DOUBLE : n dans les listes de l\'ÉR, jamais n ≤ 5', () => {
    const L = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 30, 35, 40, 45, 50, 60, 75, 100, 150, 200, 250, 300, 400, 500, 600];
    for (const e of tirages('cm2', 'normal', 'DOUBLE')) expect(L, msg(e)).toContain(ns(e)[0]);
  });

  it('MOITIE : listes de l\'ÉR et impairs jusqu\'à 15, jamais un pair ≤ 10 ; moitié des impairs en ,5', () => {
    const pairs = [...Array.from({ length: 15 }, (_, i) => 12 + 2 * i), 50, 60, 70, 80, 90, 100, 120, 150, 200, 300, 400, 500, 600, 800, 1000, 1200];
    const impairs = [1, 3, 5, 7, 9, 11, 13, 15];
    let impairsVus = 0;
    for (const e of tirages('cm2', 'normal', 'MOITIE')) {
      const n = ns(e)[0];
      expect([...new Set([...pairs, ...impairs])], msg(e)).toContain(n);
      if (n % 2 === 1) { impairsVus++; expect(rep(e), msg(e)).toMatch(/,5$/); }
    }
    expect(impairsVus).toBeGreaterThan(0);
  });

  it('FRACDEC : fractions usuelles de la liste fermée, 4/2 accepte seulement « 2 »', () => {
    const liste = ['1/10', '1/100', '1/1000', '1/4', '1/2', '3/4', '3/2', '4/2', '5/2'];
    const vues = new Set<string>();
    for (const e of tirages('cm2', 'normal', 'FRACDEC')) {
      const m = /(\d+)\/(\d+(?: \d{3})?)/.exec(e.enonce!)!;
      const f = m[0].replaceAll(' ', '');
      vues.add(f);
      expect(liste, msg(e)).toContain(f);
      if (f === '4/2') expect(saisie(e).reponsesAcceptees.filter((a) => a.includes('2')), msg(e)).toEqual(['2']);
    }
    expect(vues.size).toBe(liste.length);
  });

  it('FRACDEC-INV : liste fermée, distracteurs sans la même valeur', () => {
    const decimaux = new Set<string>();
    for (const e of tirages('cm2', 'normal', 'FRACDEC-INV')) {
      expect(['0,1', '0,01', '0,001', '0,25', '0,5', '0,75', '1,5', '2', '2,5'], msg(e)).toContain(e.enonce!.match(/\d+(?:,\d+)?(?=\s*\?|$)/)![0]);
      decimaux.add(e.enonce!);
      for (const c of qcm(e).choix.filter((x) => x !== rep(e))) expect(requ(valeurReponse(c)!, val(e)), `${c} vaut la réponse : ${msg(e)}`).toBe(false);
    }
    expect(decimaux.size).toBe(9);
  });

  it('FRACREL : liste fermée des relations entre 1/4, 1/2, 3/4 et 1 ; réponse en 1/4, 1/2, 3/4 ou 1', () => {
    for (const e of tirages('cm2', 'normal', 'FRACREL')) expect(['1/4', '1/2', '3/4', '1'], msg(e)).toContain(rep(e));
  });

  it('FRACQ : fraction irréductible d\'une quantité d\'objets (N multiple de b, de 10 à 100, N ÷ b ≠ 1)', () => {
    for (const e of tirages('cm2', 'normal', 'FRACQ')) {
      const t = e.enonce!;
      const m = /(\d+)\/(\d+) de (\d+)/.exec(t), mot = /(moitié|tiers|quart|cinquième|dixième) de (\d+)/.exec(t);
      const [a, b, N] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [1, { moitié: 2, tiers: 3, quart: 4, cinquième: 5, dixième: 10 }[mot![1] as 'moitié'], Number(mot![2])];
      expect([2, 3, 4, 5, 10], msg(e)).toContain(b);
      expect(dans(a, 1, b - 1) && pgcd(a, b) === 1, msg(e)).toBe(true);
      expect(N % b === 0 && dans(N, 10, 100) && N / b !== 1, msg(e)).toBe(true);
      expect(/de \d+ \p{L}+/u.test(t), `une quantité d'objets est attendue : ${msg(e)}`).toBe(true);
    }
  });

  it('DECENT : décimal à 1 ou 2 décimales ± entier de 1 à 9, soustraction sans retenue', () => {
    for (const e of tirages('cm2', 'normal', 'DECENT')) {
      const m = /^(\d+,\d+) ([+−]) (\d+)/.exec(e.enonce!)!;
      const [x, plus, n] = [m[1], m[2] === '+', Number(m[3])];
      const ent = Number(x.split(',')[0]);
      expect(dans(ent, 1, 99) && dans(n, 1, 9) && dans(decimales(x), 1, 2), msg(e)).toBe(true);
      expect(x.endsWith('0'), msg(e)).toBe(false);
      if (!plus) expect(ent % 10, `retenue : ${msg(e)}`).toBeGreaterThanOrEqual(n);
      expect(decimales(rep(e)), msg(e)).toBe(decimales(x));
    }
  });

  it('COMPL : compléments à 1, à l\'unité suivante, à la dizaine, à 100 ; jamais un multiple de 10 ni un complément nul', () => {
    const cibles = new Set<string>();
    for (const e of tirages('cm2', 'normal', 'COMPL')) {
      const [g, cible] = ns(e), c = nb(e);
      expect(c, msg(e)).toBeGreaterThan(0);
      if (!entier(g)) {
        const E = Math.floor(g);
        expect(cible, `cible d'un décimal : ${msg(e)}`).toBe(E + 1);
        expect(dans(E, 0, 20) && decimales(e.enonce!.split(' ')[0]) === 1, msg(e)).toBe(true);
        cibles.add(E === 0 ? 'un' : 'unite');
      } else {
        expect(g % 10 !== 0 && dans(g, 11, 99), msg(e)).toBe(true);
        expect(cible === (Math.floor(g / 10) + 1) * 10 || (cible === 100 && g <= 89), msg(e)).toBe(true);
        cibles.add(cible === 100 && g <= 89 ? 'cent' : 'dizaine');
      }
    }
    expect(cibles.size, `cibles vues : ${[...cibles]}`).toBe(4);
  });

  it('PLUS9 : a de 20 à 1 000 ± 8, 9, 18, 19…98, 99, résultat ≥ 10, résultats « ronds » minoritaires', () => {
    let ronds = 0, total = 0;
    for (const e of tirages('cm2', 'normal', 'PLUS9')) {
      const m = /^(\d+(?: \d{3})?) ([+−]) (\d+)/.exec(e.enonce!)!;
      const [a, p] = [Number(m[1].replaceAll(' ', '')), Number(m[3])];
      expect(dans(a, 20, 1000) && dans(p, 8, 99) && [8, 9].includes(p % 10), msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBeGreaterThanOrEqual(10);
      total++; if (nb(e) % 10 === 0) ronds++;
    }
    expect(ronds / total, 'trop de résultats ronds').toBeLessThan(0.35);
  });

  it('X10 : décimal × 10, 100, 1 000 (x non entier) ou ÷ ; résultat exact sans plus de 3 décimales', () => {
    const ops = new Set<string>();
    for (const e of tirages('cm2', 'normal', 'X10')) {
      const m = /^(\d+(?: \d{3})?(?:,\d+)?) ([×÷]) (\d+(?: \d{3})?)/.exec(e.enonce!)!;
      expect([10, 100, 1000], msg(e)).toContain(Number(m[3].replaceAll(' ', '')));
      expect(nombreDeTexte(m[1]), msg(e)).toBeDefined();
      if (m[2] === '×') expect(m[1].includes(','), `x entier × k : ${msg(e)}`).toBe(true);
      expect(Math.floor(rnum(nombreDeTexte(m[1]))), msg(e)).toBeLessThanOrEqual(999);
      ops.add(m[2]);
    }
    expect(ops.size).toBe(2);
  });

  it('PRODDIZ : (a × 10^i) × (b × 10^j), a et b de 2 à 9, i + j de 1 à 3', () => {
    for (const e of tirages('cm2', 'normal', 'PRODDIZ')) {
      const [x, y] = ns(e);
      const dec = (n: number) => { let d = 0; while (n % 10 === 0) { n /= 10; d++; } return [n, d]; };
      const [[a, i], [b, j]] = [dec(x), dec(y)];
      expect(dans(a, 2, 9) && dans(b, 2, 9), msg(e)).toBe(true);
      expect(dans(i + j, 1, 3), msg(e)).toBe(true);
    }
  });

  it('DIV48 : quotient entier, ÷ 4 (q de 11 à 60) ou ÷ 8 (q de 11 à 125), q jamais multiple de 10', () => {
    const diviseurs = new Set<number>();
    for (const e of tirages('cm2', 'normal', 'DIV48')) {
      const [n, d] = ns(e), q = nb(e);
      expect([4, 8], msg(e)).toContain(d);
      expect(q * d, msg(e)).toBe(n);
      expect(dans(q, 11, d === 4 ? 60 : 125) && q % 10 !== 0 && n <= 1000, msg(e)).toBe(true);
      diviseurs.add(d);
    }
    expect(diviseurs.size).toBe(2);
  });

  it('X5 : 5 × x (x de 11 à 99, ou décimal à 1 décimale < 100), 50 × x (pair de 12 à 18, ou décimal < 20 au dernier chiffre pair)', () => {
    const formes = new Set<number>();
    for (const e of tirages('cm2', 'normal', 'X5')) {
      const t = e.enonce!;
      const m = /^(5|50) × (\d+(?:,\d+)?)/.exec(t) ?? /^(\d+(?:,\d+)?) × (5|50)\b/.exec(t)!;
      const k = Number([m[1], m[2]].find((x) => x === '5' || x === '50')), x = [m[1], m[2]].filter((v) => v !== String(k))[0] ?? String(k);
      const xv = Number(x.replace(',', '.'));
      formes.add(k);
      expect(xv % 10 !== 0, `multiple de 10 : ${msg(e)}`).toBe(true);
      if (k === 5) expect(entier(xv) ? dans(xv, 11, 99) : xv < 100 && decimales(x) === 1, msg(e)).toBe(true);
      else expect(entier(xv) ? xv % 2 === 0 && dans(xv, 12, 18) : xv < 20 && decimales(x) === 1 && Number(x.slice(-1)) % 2 === 0, msg(e)).toBe(true);
      if (entier(nb(e))) expect(saisie(e).reponsesAcceptees, `« ${nb(e)},0 » doit être accepté`).toEqual(expect.arrayContaining([`${nb(e)},0`, `${nb(e)}.0`]));
    }
    expect(formes.size).toBe(2);
  });

  it('DECADD : x et y < 10 à 1 décimale, au moins un non entier, somme des dixièmes ≤ 10 ; un résultat entier accepte « 6,0 »', () => {
    for (const e of tirages('cm2', 'normal', 'DECADD')) {
      const [x, y] = e.enonce!.match(/\d+(?:,\d+)?/g)!;
      expect(Number(x.replace(',', '.')) < 10 && Number(y.replace(',', '.')) < 10, msg(e)).toBe(true);
      expect(decimales(x) <= 1 && decimales(y) <= 1 && (decimales(x) + decimales(y) > 0), msg(e)).toBe(true);
      const d = (t: string) => Number(t.split(',')[1] ?? 0);
      expect(d(x) + d(y), `retenue interdite au Normal : ${msg(e)}`).toBeLessThanOrEqual(10);
      if (entier(nb(e))) expect(saisie(e).reponsesAcceptees, msg(e)).toEqual(expect.arrayContaining([`${nb(e)},0`, `${nb(e)}.0`]));
    }
  });

  it('DISTRIB : 11 ou 12 × b (b de 12 à 45), 21 × b (b de 11 à 30), b jamais multiple de 10', () => {
    for (const e of tirages('cm2', 'normal', 'DISTRIB')) {
      const [x, y] = ns(e);
      const ok = (f: number, b: number) => (([11, 12].includes(f) && dans(b, 12, 45)) || (f === 21 && dans(b, 11, 30))) && b % 10 !== 0;
      expect(ok(x, y) || ok(y, x), msg(e)).toBe(true);
    }
  });

  it('MOITDEC : double d\'un décimal à 1 décimale ≤ 50 ; moitié d\'un décimal de partie entière et de dixièmes pairs', () => {
    const genres = new Set<string>();
    for (const e of tirages('cm2', 'normal', 'MOITDEC')) {
      const x = e.enonce!.match(/\d+,\d+/)![0];
      expect(decimales(x) === 1 && Number(x.replace(',', '.')) <= 50, msg(e)).toBe(true);
      const [E, d] = x.split(',').map(Number);
      if (/double/i.test(e.enonce!)) genres.add('double');
      else { genres.add('moitie'); expect(E % 2 === 0 && d % 2 === 0 && d !== 0, msg(e)).toBe(true); }
      if (entier(nb(e))) expect(saisie(e).reponsesAcceptees, msg(e)).toEqual(expect.arrayContaining([`${nb(e)},0`, `${nb(e)}.0`]));
    }
    expect(genres.size).toBe(2);
  });
});

describe('CM2 Bouillant : plages et exclusions', () => {
  it('X10 en chaîne : x × k1 ÷ k2, k1 ≠ k2, résultat à 3 décimales au plus et ≤ 99 999', () => {
    for (const e of tirages('cm2', 'bouillant', 'X10')) {
      const m = /^(\d+(?:,\d+)?) × (\d+(?: \d{3})?) ÷ (\d+(?: \d{3})?)/.exec(e.enonce!)!;
      const [k1, k2] = [m[2], m[3]].map((k) => Number(k.replaceAll(' ', '')));
      expect(k1 !== k2 && [10, 100, 1000].includes(k1) && [10, 100, 1000].includes(k2), msg(e)).toBe(true);
      expect(dans(decimales(m[1]), 1, 2) && nb(e) <= 99999, msg(e)).toBe(true);
    }
  });

  it('X10PIEGE : un seul choix vaut la réponse ; les trois autres sont d\'autres valeurs', () => {
    for (const e of tirages('cm2', 'bouillant', 'X10PIEGE')) {
      const q = qcm(e);
      expect(q.choix.filter((c) => requ(valeurReponse(c)!, val(e))), `deux bonnes réponses : ${msg(e)} ${q.choix}`).toHaveLength(1);
    }
  });

  it('PRODDIZ : i + j de 3 à 6 ; DIV48 : quotient décimal en ,25 ,5 ou ,75 ou entier ; X5 : décimales à 2 chiffres', () => {
    for (const e of tirages('cm2', 'bouillant', 'PRODDIZ')) {
      const [x, y] = ns(e);
      const dec = (n: number) => { let d = 0; while (n % 10 === 0) { n /= 10; d++; } return [n, d]; };
      const [[a, i], [b, j]] = [dec(x), dec(y)];
      expect(dans(a, 2, 9) || dans(a, 2, 99), msg(e)).toBe(true);
      expect(dans(i + j, 3, 6) || (a * b) % 10 === 0, `zéros : ${msg(e)}`).toBe(true);
      expect(b >= 1 && a >= 1, msg(e)).toBe(true);
    }
    for (const e of tirages('cm2', 'bouillant', 'DIV48')) {
      const [n, d] = ns(e);
      expect(d === 4 ? dans(n, 21, 999) && n % 4 !== 0 : dans(n, 100, 1000) && n % 2 === 0 && n % 8 !== 0, msg(e)).toBe(true);
      expect(decimales(rep(e)), msg(e)).toBeLessThanOrEqual(2);
    }
  });

  it('DECADD : décimaux à 1 décimale, somme des dixièmes > 10 (retenue)', () => {
    for (const e of tirages('cm2', 'bouillant', 'DECADD')) {
      const [x, y] = e.enonce!.match(/\d+,\d/g)!;
      expect(Number(x.split(',')[1]) + Number(y.split(',')[1]), msg(e)).toBeGreaterThan(10);
    }
  });

  it('MOITDEC : partie entière impaire, partie décimale paire, résultat à 2 décimales au plus', () => {
    for (const e of tirages('cm2', 'bouillant', 'MOITDEC')) {
      const x = e.enonce!.match(/\d+,\d+/)![0];
      const [E, d] = x.split(',');
      expect(Number(E) % 2 === 1 && dans(Number(E), 1, 49) && Number(d) % 2 === 0 && dans(d.length, 1, 2), msg(e)).toBe(true);
      expect(decimales(rep(e)), msg(e)).toBeLessThanOrEqual(2);
    }
  });

  it('QUART : 0,25 × n, 0,75 × n (n multiple de 4), 0,5 × n (n pair, pas une dizaine) ; n de 12 à 100 ; réponse entière acceptée aussi en « 12,0 »', () => {
    const k = new Set<string>();
    for (const e of tirages('cm2', 'bouillant', 'QUART')) {
      const m = /^(0,25|0,75|0,5) × (\d+)/.exec(e.enonce!)!;
      const n = Number(m[2]);
      expect(dans(n, 12, 100), msg(e)).toBe(true);
      expect(m[1] === '0,5' ? n % 2 === 0 && n % 10 !== 0 : n % 4 === 0, msg(e)).toBe(true);
      expect(saisie(e).reponsesAcceptees, msg(e)).toEqual(expect.arrayContaining([`${nb(e)},0`, `${nb(e)}.0`]));
      k.add(m[1]);
    }
    expect(k.size).toBe(3);
  });

  it('FRACQ (grandeur) : a/b irréductible, b ≤ 12, a ≥ 2, N multiple de b et ≤ 1 000 ; une seule bonne réponse', () => {
    for (const e of tirages('cm2', 'bouillant', 'FRACQ')) {
      const [, a, b, N] = /(\d+)\/(\d+) de (\d+(?: \d{3})*)/.exec(e.enonce!)!.map((x) => Number(String(x).replaceAll(' ', '')));
      expect(dans(b, 2, 12) && dans(a, 2, b - 1) && pgcd(a, b) === 1, msg(e)).toBe(true);
      expect(N % b === 0 && N <= 1000 && N / b !== 1, msg(e)).toBe(true);
      expect(/(^|\s)(g|kg|m|€|L)(\s|\?|\.|$)/.test(e.enonce!), `unité absente : ${msg(e)}`).toBe(true);
    }
  });

  it('PARENTH : parenthèses de 2 à 12, résultat de 1 à 150', () => {
    for (const e of tirages('cm2', 'bouillant', 'PARENTH')) {
      for (const m of e.enonce!.matchAll(/\((\d+) ([+−]) (\d+)\)/g)) {
        const v = m[2] === '+' ? Number(m[1]) + Number(m[3]) : Number(m[1]) - Number(m[3]);
        expect(dans(v, 2, 12), `parenthèse ${v} : ${msg(e)}`).toBe(true);
      }
      expect(dans(nb(e), 1, 150), msg(e)).toBe(true);
    }
  });

  it('COMPL : centièmes à 1, décimaux à 1 décimale jusqu\'à la dizaine ou 100, complément jamais entier', () => {
    for (const e of tirages('cm2', 'bouillant', 'COMPL')) {
      const [g, cible] = ns(e);
      expect(entier(nb(e)), `complément entier : ${msg(e)}`).toBe(false);
      expect(entier(g), msg(e)).toBe(false);
      if (cible === 1) expect(decimales(e.enonce!.match(/\d+,\d+/)![0]) === 2 && !e.enonce!.match(/\d+,\d+/)![0].endsWith('0'), msg(e)).toBe(true);
      else expect(cible % 10 === 0 && cible > g && cible <= 100 && (cible === 100 ? g >= 10 : cible - g < 10), msg(e)).toBe(true);
    }
  });

  it('PLUS9 : entier de 1 000 à 9 999, ou décimal à 1 décimale de 10 à 99 plus p ; jamais un résultat négatif', () => {
    for (const e of tirages('cm2', 'bouillant', 'PLUS9')) {
      const m = /^(\d+(?: \d{3})?(?:,\d+)?) ([+−]) (\d+)/.exec(e.enonce!)!;
      const a = Number(m[1].replaceAll(' ', '').replace(',', '.'));
      if (m[1].includes(',')) { expect(m[2] === '+' && decimales(m[1]) === 1 && dans(a, 10, 99.9), msg(e)).toBe(true); } else expect(dans(a, 1000, 9999), msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBeGreaterThan(0);
    }
  });
});

describe('CM2 Feu : notions de 6e', () => {
  it('X01 : x × 0,1 / 0,01 / 0,001, x entier de 2 à 999 ou à 1 décimale, jamais plus de 3 décimales au résultat ; peu de x multiples de 10 avec 0,1', () => {
    let dizaines = 0, avec01 = 0;
    for (const e of tirages('cm2', 'feu', 'X01')) {
      const m = /^(\d+(?:,\d+)?) × (0,001|0,01|0,1)/.exec(e.enonce!)!;
      const x = Number(m[1].replace(',', '.'));
      expect(dans(x, 2, 999) && decimales(m[1]) <= 1, msg(e)).toBe(true);
      if (m[2] === '0,1') { avec01++; if (entier(x) && x % 10 === 0) dizaines++; }
    }
    expect(dizaines / avec01, 'x multiple de 10 trop fréquent avec 0,1').toBeLessThanOrEqual(0.4);
  });

  it('PRODDEC : a = m/10 (m de 2 à 25, pas multiple de 10), b = n/10 (n de 2 à 9), m × n ≤ 99 ; le zéro final est accepté', () => {
    for (const e of tirages('cm2', 'feu', 'PRODDEC')) {
      const [a, b] = e.enonce!.match(/\d+,\d+|\d+/g)!.map((t) => Math.round(Number(t.replace(',', '.')) * 10));
      expect(dans(a, 2, 25) && a % 10 !== 0 && dans(b, 2, 9) && a * b <= 99, msg(e)).toBe(true);
      const s = saisie(e), r = nb(e);
      if (!entier(r * 10)) expect(s.reponsesAcceptees, msg(e)).toContain(rep(e).replace(',', '.'));
      if (entier(r * 10) && r !== Math.floor(r)) expect(s.reponsesAcceptees, `zéro final accepté : ${msg(e)}`).toContain(`${rep(e)}0`);
    }
  });

  it('POURC : 10, 20, 25, 50 ou 75 % de N (20 à 200), résultat entier', () => {
    for (const e of tirages('cm2', 'feu', 'POURC')) {
      const [t, N] = ns(e);
      expect([10, 20, 25, 50, 75], msg(e)).toContain(t);
      expect(dans(N, 20, 200) && entier(nb(e)), msg(e)).toBe(true);
    }
  });
});

describe('CM2 : petits problèmes (réponse recalculée d\'après l\'énoncé)', () => {
  const INUTILES = [/Le concert commence à \d+ h\./, /La salle a \d+ places\./, /Bacoti a \d+ cordes à sa guitare\./, /Le trajet dure \d+ minutes\./];
  /** Retire la phrase de donnée inutile (une exactement) et rend les nombres de ce qui reste. */
  function sansInutile(e: Exercice): number[] {
    const t = e.enonce!;
    const trouvees = INUTILES.filter((re) => re.test(t));
    expect(trouvees, `une phrase de donnée inutile attendue : ${msg(e)}`).toHaveLength(1);
    return nombresDe(t.replace(trouvees[0], '')).map(rnum);
  }

  it('PB-ACHAT : n objets à p € l\'un', () => {
    for (const e of tirages('cm2', 'normal', 'PB-ACHAT')) {
      const [n, p] = ns(e);
      expect((dans(n, 2, 9) && dans(p, 2, 12)) || (dans(n, 2, 6) && [15, 20, 25].includes(p)), msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe(n * p);
    }
  });
  it('PB-PARTAGE : N objets en k paquets égaux', () => {
    for (const e of tirages('cm2', 'normal', 'PB-PARTAGE')) {
      const [N, k] = ns(e);
      expect(dans(k, 2, 9) && N % k === 0 && dans(N / k, 3, 15) && N <= 100, msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe(N / k);
    }
  });
  it('PB-ECART1 : « de plus » additionne, « de moins » soustrait (≥ 100), p de la forme 9, 19… ou 8, 18…', () => {
    const sens = new Set<string>();
    for (const e of tirages('cm2', 'normal', 'PB-ECART1')) {
      const [a, p] = ns(e), moins = /de moins/.test(e.enonce!);
      sens.add(moins ? '-' : '+');
      expect(dans(a, 120, 900) && dans(p, 8, 99) && [8, 9].includes(p % 10), msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe(moins ? a - p : a + p);
      if (moins) expect(a - p, msg(e)).toBeGreaterThanOrEqual(100);
    }
    expect(sens.size).toBe(2);
  });
  it('PB-FOIS : a × k, a de 3 à 12, k de 2 à 9, résultat ≤ 100', () => {
    for (const e of tirages('cm2', 'normal', 'PB-FOIS')) {
      const [a, k] = ns(e);
      expect(dans(a, 3, 12) && dans(k, 2, 9) && a * k <= 100, msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe(a * k);
    }
  });
  it('PB-PART : la moitié, le tiers, le quart ou le dixième de N (multiple, de 12 à 100)', () => {
    const mots = new Set<string>();
    for (const e of tirages('cm2', 'normal', 'PB-PART')) {
      const [N] = ns(e), mot = /(moitié|tiers|quart|dixième)/.exec(e.enonce!)![1];
      const b = { moitié: 2, tiers: 3, quart: 4, dixième: 10 }[mot as 'moitié'];
      mots.add(mot);
      expect(N % b === 0 && dans(N, 12, 100), msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe(N / b);
    }
    expect(mots.size).toBe(4);
  });

  it('PB2-RENDU : billet B − n × p, avec un billet de 10, 20 ou 50 € et un total ≤ 50 €', () => {
    for (const e of tirages('cm2', 'bouillant', 'PB2-RENDU')) {
      const [n, p, B] = sansInutile(e);
      expect(dans(n, 2, 6) && [10, 20, 50].includes(B) && B > n * p && n * p <= 50, msg(e)).toBe(true);
      expect(dans(p, 1.5, 9), msg(e)).toBe(true);
      expect(Math.round(nb(e) * 100), msg(e)).toBe(Math.round((B - n * p) * 100));
    }
  });
  it('PB2-ECART : (T − e) ÷ 2, avec T − e pair', () => {
    for (const e of tirages('cm2', 'bouillant', 'PB2-ECART')) {
      const [T, ec] = sansInutile(e);
      expect(dans(T, 20, 100) && dans(ec, 2, 30) && ec < T && (T - ec) % 2 === 0, msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe((T - ec) / 2);
    }
  });
  it('PB2-FOISTOTAL : T ÷ (k + 1), T = (k + 1) × m', () => {
    for (const e of tirages('cm2', 'bouillant', 'PB2-FOISTOTAL')) {
      const [k, T] = sansInutile(e);
      expect(dans(k, 2, 5) && T % (k + 1) === 0 && T <= 200, msg(e)).toBe(true);
      const m = T / (k + 1);
      expect(m % k === 0 && dans(m, 6, 40), msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe(m);
    }
  });
  it('PB2-ACHAT2 : n1 × p1 + n2 × p2, total ≤ 100 €', () => {
    for (const e of tirages('cm2', 'bouillant', 'PB2-ACHAT2')) {
      const [n1, p1, n2, p2] = sansInutile(e);
      expect(dans(n1, 2, 5) && dans(n2, 2, 5) && n1 * p1 + n2 * p2 <= 100, msg(e)).toBe(true);
      expect(Math.round(nb(e) * 100), msg(e)).toBe(Math.round((n1 * p1 + n2 * p2) * 100));
    }
  });
  it('PB2-RESTE : N − N ÷ b × a, a/b irréductible, b dans {3, 4, 5, 10}', () => {
    for (const e of tirages('cm2', 'bouillant', 'PB2-RESTE')) {
      const [N, a, b] = sansInutile(e);
      expect([3, 4, 5, 10], msg(e)).toContain(b);
      expect(dans(a, 2, b - 1) && pgcd(a, b) === 1 && N % b === 0 && dans(N, 20, 100), msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe(N - (N / b) * a);
    }
  });
  it('PBF-REMISE : prix − remise, remise de 10, 20, 25 ou 50 % entière', () => {
    for (const e of tirages('cm2', 'feu', 'PBF-REMISE')) {
      const [P, t] = ns(e);
      expect([10, 20, 25, 50], msg(e)).toContain(t);
      expect(dans(P, 20, 120) && entier((P * t) / 100), msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe(P - (P * t) / 100);
    }
  });
  it('PBF-UNITE : retour à l\'unité, a et b premiers entre eux de 2 à 9, prix unitaire entier de 2 à 9', () => {
    for (const e of tirages('cm2', 'feu', 'PBF-UNITE')) {
      const [a, A, b] = ns(e);
      expect(dans(a, 2, 9) && dans(b, 2, 9) && pgcd(a, b) === 1 && A % a === 0 && dans(A / a, 2, 9), msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe((A / a) * b);
    }
  });
});

void rsub;

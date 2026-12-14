// Échauffement 3e : réponses recalculées de façon indépendante, plages et exclusions du PO.
// Source : docs/tickets/BAC-001-prd-jeu-revision/10-echauffement-3e.md
import { describe, expect, it } from 'vitest';
import type { Exercice, Intensite } from '../../src/jeu/banque';
import { calculerEnonce, nombresDe, polynome, requ, rnum, rstr, valeur, valeurReponse } from './outils';
import { qcm, saisie, tirages } from './tirages';

const dans = (x: number, min: number, max: number) => x >= min && x <= max;
const msg = (e: Exercice) => `${e.id} « ${e.enonce} »`;
const rep = (e: Exercice) => (e as { reponse: string }).reponse;
const val = (e: Exercice) => valeurReponse(rep(e))!;
const nb = (e: Exercice) => rnum(val(e));
const ns = (e: Exercice) => nombresDe(e.enonce!).map(rnum);
const pgcd = (a: number, b: number): number => (b ? pgcd(b, a % b) : Math.abs(a));
/** Entiers relatifs écrits tels quels (« −3 » collé = négatif, « a − b » = binaire). */
const relatifs = (t: string) => [...t.matchAll(/−?\d+/g)].map((m) => Number(m[0].replace('−', '-')));
const apresDeuxPoints = (t: string) => (t.includes(':') ? t.slice(t.lastIndexOf(':') + 1) : t).trim();
const estPremier = (n: number) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, i) => i + 2).every((d) => n % d !== 0);
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const puissance = (s: string) => [...s].map((c) => SUP.indexOf(c)).join('');
/** Les écritures [X] d'une solution d'équation (« 6 », « x=6 », « x = 6 », « x =6 », « x= 6 », deux signes moins). */
function ecrituresX(e: string): string[] {
  const variantes = e.startsWith('−') || e.startsWith('-') ? [e.replace(/^-/, '−'), e.replace(/^−/, '-')] : [e];
  return variantes.flatMap((v) => [v, `x=${v}`, `x = ${v}`, `x =${v}`, `x= ${v}`]);
}

const RECALCULABLES: Record<Intensite, string[]> = {
  normal: ['REL', 'PRIO', 'FRCALC', 'FRNB', 'RAC', 'EQ', 'VALX'],
  bouillant: ['ENCH', 'FRAC2', 'FRPRIO', 'EQ2', 'VALX2'],
  feu: [],
};

describe('3e : la réponse est celle que l\'on recalcule à partir de l\'énoncé', () => {
  for (const intensite of ['normal', 'bouillant'] as const) {
    for (const code of RECALCULABLES[intensite]) {
      it(`${intensite} ${code}`, () => {
        for (const e of tirages('3e', intensite, code)) {
          const calcule = calculerEnonce(e.enonce!);
          expect(calcule, `énoncé non lisible : ${msg(e)}`).not.toBeNull();
          const donnee = valeurReponse(rep(e));
          expect(donnee, `réponse non lisible : ${msg(e)}`).not.toBeNull();
          expect(requ(calcule!, donnee!), `${msg(e)} : réponse ${rep(e)}`).toBe(true);
        }
      });
    }
  }

  it('POURC : x % de y, ou prix qui augmente ou baisse de t %', () => {
    for (const e of tirages('3e', 'normal', 'POURC')) {
      const t = e.enonce!;
      if (/coûte/.test(t)) {
        const [p, taux] = ns(e), baisse = /baisse/.test(t);
        expect([10, 20, 25, 50], msg(e)).toContain(taux);
        const pas = { 10: 10, 20: 10, 25: 4, 50: 2 }[taux as 10];
        expect(dans(p, 20, 200) && p % pas === 0, msg(e)).toBe(true);
        expect(nb(e), msg(e)).toBe(baisse ? p - (p * taux) / 100 : p + (p * taux) / 100);
        const s = saisie(e);
        expect(s.reponsesAcceptees, msg(e)).toEqual(expect.arrayContaining([`${nb(e)}`, `${nb(e)},00`, `${nb(e)}.00`]));
      } else {
        const [x, y] = ns(e);
        expect([100, 50, 25, 10, 1], msg(e)).toContain(x);
        expect(y % 100 === 0 && dans(y, 100, 1000), msg(e)).toBe(true);
        expect(nb(e), msg(e)).toBe((x * y) / 100);
      }
    }
  });
});

describe('3e : écriture des expressions', () => {
  it('un négatif après un signe d\'opération est entre parenthèses ; jamais « 1x », « 0x », « + −3x »', () => {
    for (const intensite of ['normal', 'bouillant', 'feu'] as const) {
      const codes = { normal: ['REL', 'PRIO', 'EQ', 'VALX', 'FRCALC'], bouillant: ['ENCH', 'EQ2', 'VALX2', 'FRPRIO'], feu: ['INEQ', 'IDREM', 'VABS', 'MILIEU'] }[intensite];
      for (const code of codes) {
        for (const e of tirages('3e', intensite, code)) {
          expect(/[+−×÷]\s*−\d/.test(e.enonce!), `négatif sans parenthèses : ${msg(e)}`).toBe(false);
          expect(/(^|[^\d,])[01]x/.test(e.enonce!), `coefficient 0 ou 1 écrit : ${msg(e)}`).toBe(false);
          expect(/\+ \(−\d|\(−?\d*x\)/.test(e.enonce!) && /x/.test(e.enonce!), `parenthèses inutiles autour d'un terme en x : ${msg(e)}`).toBe(false);
        }
      }
    }
  });
});

describe('3e Normal : plages et exclusions', () => {
  it('REL : a et b non nuls, au moins un négatif, de −20 à 20 (× : de −12 à 12, jamais ±1)', () => {
    const ops = new Set<string>();
    for (const e of tirages('3e', 'normal', 'REL')) {
      const t = apresDeuxPoints(e.enonce!);
      const m = /^(−?\d+) ([+−×]) (\(?−?\d+\)?)$/.exec(t)!;
      expect(m, `forme inattendue : ${msg(e)}`).not.toBeNull();
      const [a, b] = [Number(m[1].replace('−', '-')), Number(m[3].replace(/[()]/g, '').replace('−', '-'))];
      ops.add(m[2]);
      expect(a !== 0 && b !== 0 && (a < 0 || b < 0), msg(e)).toBe(true);
      if (m[2] === '×') expect(dans(a, -12, 12) && dans(b, -12, 12) && Math.abs(a) !== 1 && Math.abs(b) !== 1, msg(e)).toBe(true);
      else expect(dans(a, -20, 20) && dans(b, -20, 20), msg(e)).toBe(true);
    }
    expect(ops.size).toBe(3);
  });

  it('PRIO : a, b, c de −10 à 10, non nuls, b et c ≠ ±1, (a + b) ≠ 0, résultat de −200 à 200 ; les 3 formes', () => {
    const formes = new Set<string>();
    for (const e of tirages('3e', 'normal', 'PRIO')) {
      const t = apresDeuxPoints(e.enonce!), [a, b, c] = relatifs(t);
      expect([a, b, c].every((v) => dans(v, -10, 10) && v !== 0), msg(e)).toBe(true);
      expect(Math.abs(b) !== 1 && Math.abs(c) !== 1, msg(e)).toBe(true);
      expect(dans(nb(e), -200, 200), msg(e)).toBe(true);
      if (t.startsWith('(')) { expect(a + b, msg(e)).not.toBe(0); formes.add('(a+b)c'); } else formes.add(/^−?\d+ \+/.test(t) ? 'a+bc' : 'a-bc');
    }
    expect(formes.size).toBe(3);
  });

  it('FRSIMP : n/d jamais irréductible, n et d ≤ 150, résultat p/q avec q de 2 à 12 ; la simplification partielle est refusée', () => {
    for (const e of tirages('3e', 'normal', 'FRSIMP')) {
      const [n, d] = ns(e);
      expect(n <= 150 && d <= 150 && pgcd(n, d) > 1, msg(e)).toBe(true);
      const [p, q] = rep(e).split('/').map(Number);
      expect(q, `réponse non fractionnaire : ${msg(e)}`).toBeDefined();
      expect(pgcd(p, q) === 1 && dans(q, 2, 12) && p * d === q * n, msg(e)).toBe(true);
      const s = saisie(e), k = pgcd(n, d);
      if (k > 2) { const partiel = `${n / 2 === Math.floor(n / 2) && d % 2 === 0 ? n / 2 : n}/${d % 2 === 0 && n % 2 === 0 ? d / 2 : d}`; expect(s.reponsesAcceptees, `simplification partielle acceptée : ${partiel}`).not.toContain(partiel); }
    }
  });

  it('FRCALC : même dénominateur de 2 à 10, fractions irréductibles, résultat non nul et irréductible', () => {
    for (const e of tirages('3e', 'normal', 'FRCALC')) {
      const [a, b, c, b2] = ns(e);
      expect(b === b2 && dans(b, 2, 10) && dans(a, 1, 2 * b - 1) && dans(c, 1, 2 * b - 1) && pgcd(a, b) === 1 && pgcd(c, b) === 1, msg(e)).toBe(true);
      expect(nb(e), msg(e)).not.toBe(0);
    }
  });

  it('FRNB : fraction → décimal (liste fermée) ou a/b d\'un nombre (b de 2 à 4, n multiple de b de 12 à 60, a/b irréductible)', () => {
    const formes = new Set<string>();
    for (const e of tirages('3e', 'normal', 'FRNB')) {
      const t = e.enonce!;
      const [a, b] = ns(e), n = ns(e)[ns(e).length - 1];
      if (/décimale/.test(t)) { formes.add('A'); expect(['1/2', '1/4', '3/4', '3/2', '4/2', '5/2', '1/10', '100/100', '7/1'], msg(e)).toContain(`${a}/${b}`); }
      else { formes.add('B'); const [aa, bb, nn] = /(\d+)\/(\d+) de (\d+)/.test(t) ? t.match(/(\d+)\/(\d+) de (\d+)/)!.slice(1).map(Number) : [1, { moitié: 2, tiers: 3, quart: 4 }[t.match(/(moitié|tiers|quart)/)![1] as 'moitié'], n]; expect(dans(bb, 2, 4) && dans(aa, 1, bb - 1) && pgcd(aa, bb) === 1 && nn % bb === 0 && dans(nn, 12, 60), msg(e)).toBe(true); }
    }
    expect(formes.size).toBe(2);
  });

  it('PUISS : 10ⁿ avec n de −6 à 6 (≠ 0, 1) ou aⁿ ; réponse = valeur exacte', () => {
    const formes = new Set<string>();
    for (const e of tirages('3e', 'normal', 'PUISS')) {
      const m = /(\(?−?\d+\)?)([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/.exec(e.enonce!)!;
      expect(m, msg(e)).not.toBeNull();
      const exposant = Number(puissance(m[2].replace('⁻', '')) ) * (m[2].startsWith('⁻') ? -1 : 1);
      const base = Number(m[1].replace(/[()]/g, '').replace('−', '-'));
      const attendu = valeur(m[0]);
      expect(attendu, msg(e)).not.toBeNull();
      expect(requ(attendu!, val(e)), `${msg(e)} : réponse ${rep(e)}`).toBe(true);
      if (base === 10) { formes.add('A'); expect(dans(exposant, -6, 6) && ![0, 1].includes(exposant), msg(e)).toBe(true); }
      else {
        formes.add('B');
        expect([2, 3, 4, 5, -2, -3], msg(e)).toContain(base);
        expect(base === 2 ? [2, 3, 4, 5] : [2, 3], msg(e)).toContain(exposant);
        expect(base ** exposant, msg(e)).not.toBe(base * exposant);
        if (base < 0) expect(m[1].startsWith('('), `base négative sans parenthèses : ${msg(e)}`).toBe(true);
      }
    }
    expect(formes.size).toBe(2);
  });

  it('RAC : √(n²) avec n de 2 à 12', () => {
    for (const e of tirages('3e', 'normal', 'RAC')) {
      const [carre] = ns(e), n = nb(e);
      expect(dans(n, 2, 12) && n * n === carre, msg(e)).toBe(true);
    }
  });

  it('EQ : solution entière non nulle de −10 à 10, seconds membres non nuls ; accepte « 6 », « x=6 », « x = 6 »… avec les deux signes moins', () => {
    for (const e of tirages('3e', 'normal', 'EQ')) {
      const [g, d] = apresDeuxPoints(e.enonce!).split('=').map((s) => polynome(s));
      expect(d.length === 0, `second membre nul : ${msg(e)}`).toBe(false);
      const a = g[1] ? rnum(g[1]) : 0;
      expect(a === 1 || (Math.abs(a) >= 2 && Math.abs(a) <= 9), `coefficient ${a} : ${msg(e)}`).toBe(true);
      const s = nb(e);
      expect(Number.isInteger(s) && s !== 0 && dans(s, -10, 10), msg(e)).toBe(true);
      expect(saisie(e).reponsesAcceptees, msg(e)).toEqual(expect.arrayContaining(ecrituresX(String(s).replace('-', s < 0 ? '−' : '-'))));
    }
  });

  it('VALX : ax + b ou b − ax (a ≥ 2 en valeur absolue, b ≠ 0), x de −5 à 5 sauf 0 et 1', () => {
    for (const e of tirages('3e', 'normal', 'VALX')) {
      const pour = /pour x = (−?\d+)/.exec(e.enonce!)!, v = Number(pour[1].replace('−', '-'));
      expect(dans(v, -5, 5) && ![0, 1].includes(v), msg(e)).toBe(true);
      const expr = e.enonce!.slice(0, pour.index).replace(/^[^−\d(x]*/, '').trim();
      const p = polynome(expr), a = rnum(p[1]), b = rnum(p[0]);
      expect(dans(Math.abs(a), 2, 9) && b !== 0 && dans(b, -20, 20), msg(e)).toBe(true);
      if (!/^−?\d*x/.test(expr)) expect(a, `b − ax avec a négatif : ${msg(e)}`).toBeLessThan(0);
    }
  });

  it('PB-PROP : quatrième proportionnelle (prix ≤ 100 € ou farine ≤ 1 000 g) ; les écritures d\'un montant en euros', () => {
    const gabarits = new Set<string>();
    for (const e of tirages('3e', 'normal', 'PB-PROP')) {
      const [n1, x, n2] = ns(e), farine = /farine/.test(e.enonce!);
      gabarits.add(farine ? 'farine' : 'prix');
      expect(n1 !== n2 && dans(n1, 2, 8) && dans(n2, 2, 12), msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe((x / n1) * n2);
      if (farine) { expect(dans(x / n1, 50, 100) && (x / n1) % 5 === 0 && nb(e) <= 1000, msg(e)).toBe(true); }
      else {
        expect((x / n1) * 2 === Math.round((x / n1) * 2) && nb(e) <= 100, `prix unitaire hors pas de 0,5 : ${msg(e)}`).toBe(true);
        const r = nb(e), s = saisie(e);
        const formes = Number.isInteger(r) ? [`${r}`, `${r},00`, `${r}.00`] : [String(r).replace('.', ','), `${String(r).replace('.', ',')}0`, String(r), `${r}0`];
        expect(s.reponsesAcceptees, msg(e)).toEqual(expect.arrayContaining(formes));
      }
    }
    expect(gabarits.size).toBe(2);
  });

  it('PB-VIT : distance = vitesse × durée, vitesse = distance ÷ durée, durée en minutes ; réponse entière', () => {
    const heures = (t: string) => { const m = /(?:(\d+) h)?(?: ?(\d+) min)?/.exec(t.trim())!; return Number(m[1] ?? 0) + Number(m[2] ?? 0) / 60; };
    const genres = new Set<string>();
    for (const e of tirages('3e', 'normal', 'PB-VIT')) {
      const t = e.enonce!, r = nb(e);
      expect(Number.isInteger(r), `réponse non entière : ${msg(e)}`).toBe(true);
      if (/Combien de minutes/.test(t)) { const [v, d] = ns(e); genres.add('duree'); expect(r, msg(e)).toBe((d / v) * 60); expect(r, msg(e)).toBeLessThanOrEqual(180); }
      else if (/vitesse moyenne/i.test(t)) { const m = /parcourt (\d+) km en (.+?) (?:à|en) /.exec(t) ?? /parcourt (\d+) km en ([^.?]+?)[.?]/.exec(t)!; genres.add('vitesse'); const d = Number(m[1]), duree = heures(m[2].replace(/ (à|en|au|à vélo|en car|en train).*$/, '')); expect(r, msg(e)).toBeCloseTo(d / duree, 9); }
      else { const m = /à (\d+) km\/h pendant ([^.?]+?)\s*[.?]/.exec(t)!; genres.add('distance'); expect(r, msg(e)).toBeCloseTo(Number(m[1]) * heures(m[2].replace(/\s*\(.*$/, '')), 9); }
    }
    expect(genres.size).toBe(3);
  });
});

describe('3e Bouillant : plages, exclusions, distracteurs', () => {
  it('ENCH : 4 formes, résultat de −200 à 200, F4 −a² + b avec a de 2 à 9 (le carré ne porte pas sur le signe)', () => {
    const formes = new Set<string>();
    for (const e of tirages('3e', 'bouillant', 'ENCH')) {
      const t = apresDeuxPoints(e.enonce!);
      expect(dans(nb(e), -200, 200), msg(e)).toBe(true);
      if (t.includes('²')) { formes.add('F4'); const m = /^−(\d)² ([+−]) (\d+)$/.exec(t); expect(m, `forme F4 : ${msg(e)}`).not.toBeNull(); expect(dans(Number(m![1]), 2, 9) && dans(Number(m![3]), 1, 20), msg(e)).toBe(true); }
      else if (t.includes(',')) { formes.add('F3'); expect(Number.isInteger(nb(e)), `F3 doit rester décimal : ${msg(e)}`).toBe(false); }
      else formes.add(t.startsWith('(') ? 'F2' : 'F1');
    }
    expect(formes.size, `formes vues : ${[...formes]}`).toBe(4);
  });

  it('FRAC2 : somme (b ≠ d, ppcm ≤ 36) ou quotient ; fractions irréductibles ; tous les choix irréductibles', () => {
    const formes = new Set<string>();
    for (const e of tirages('3e', 'bouillant', 'FRAC2')) {
      const m = /(\d+)\/(\d+) ([+÷]) (\d+)\/(\d+)/.exec(e.enonce!)!;
      const [a, b, c, d] = [m[1], m[2], m[4], m[5]].map(Number);
      formes.add(m[3]);
      expect(pgcd(a, b) === 1 && pgcd(c, d) === 1, msg(e)).toBe(true);
      if (m[3] === '+') { const ppcm = (b * d) / pgcd(b, d); expect(b !== d && dans(b, 2, 12) && dans(d, 2, 12) && ppcm <= 36, msg(e)).toBe(true); }
      else expect(dans(b, 2, 9) && dans(d, 2, 9) && dans(a, 1, 9) && dans(c, 1, 9), msg(e)).toBe(true);
      expect(Number.isInteger(nb(e)), `résultat entier : ${msg(e)}`).toBe(false);
      for (const choix of qcm(e).choix) { const f = /^(\d+)\/(\d+)$/.exec(choix); if (f) expect(pgcd(Number(f[1]), Number(f[2])), `choix non irréductible ${choix} : ${msg(e)}`).toBe(1); }
    }
    expect(formes.size).toBe(2);
  });

  it('FRPRIO : résultat non nul', () => {
    for (const e of tirages('3e', 'bouillant', 'FRPRIO')) expect(nb(e), msg(e)).not.toBe(0);
  });

  it('POURC2 : coefficient (A), taux (B), deux évolutions successives (C)', () => {
    const formes = new Set<string>();
    const facteur = (phrase: string) => { const m = /(augmenter|baisser|augmente|baisse) de (\d+(?:,\d+)?) ?%/.exec(phrase)!; const t = Number(m[2].replace(',', '.')); return m[1].startsWith('augm') ? 1 + t / 100 : 1 - t / 100; };
    for (const e of tirages('3e', 'bouillant', 'POURC2')) {
      const t = e.enonce!;
      if (/prix final/.test(t)) {
        formes.add('C');
        const evol = [...t.matchAll(/(augmente|baisse) de (\d+) %/g)];
        expect(evol, msg(e)).toHaveLength(2);
        const [p] = ns(e), [k1, k2] = evol.map((m) => facteur(m[0]));
        expect(p % 100 === 0 && dans(p, 100, 1000), msg(e)).toBe(true);
        expect(evol.every((m) => [10, 20, 25, 50].includes(Number(m[2]))), msg(e)).toBe(true);
        const final = p * k1 * k2;
        expect(Math.abs(final - Math.round(final)) < 1e-9, `prix final non entier : ${msg(e)}`).toBe(true);
        expect(nb(e), msg(e)).toBeCloseTo(final, 6);
        expect(evol[0][1] === evol[1][1] && evol[0][2] === '50' && evol[1][2] === '50', `deux évolutions identiques de 50 % : ${msg(e)}`).toBe(false);
      } else if (/multiplier par/i.test(t) && /\?|\.\.\.|…/.test(t) && /(Augmenter|Baisser)/.test(t)) {
        formes.add('A');
        const m = /(Augmenter|Baisser) de (\d+) %/.exec(t)!, taux = Number(m[2]);
        expect(dans(taux, 1, 99), msg(e)).toBe(true);
        const k = m[1] === 'Augmenter' ? 1 + taux / 100 : 1 - taux / 100;
        expect(nb(e), msg(e)).toBeCloseTo(k, 9);
        const s = saisie(e);
        expect(s.reponsesAcceptees, msg(e)).toContain(rep(e).replace(',', '.'));
        if (taux % 10 === 0) expect(s.reponsesAcceptees, `zéro final accepté : ${msg(e)}`).toEqual(expect.arrayContaining([`${rep(e)}0`, `${rep(e)}0`.replace(',', '.')]));
      } else {
        formes.add('B');
        const k = Number(/par (\d+(?:,\d+)?)/.exec(t)![1].replace(',', '.'));
        expect(k, `baisse de 50 % exclue : ${msg(e)}`).not.toBe(0.5);
        const q = qcm(e);
        const justes = q.choix.filter((c) => Math.abs(facteur(c) - k) < 1e-9);
        expect(justes, `une seule phrase équivalente : ${q.choix} pour × ${k}`).toEqual([q.reponse]);
      }
    }
    expect(formes.size).toBe(3);
  });

  it('SCI : notation scientifique d\'un nombre (A), produit de puissances de 10 (B), produit de deux notations (C) ; une seule bonne réponse bien écrite', () => {
    const formes = new Set<string>();
    const mantisse = (c: string) => { const m = /^(\d+(?:,\d+)?) × 10/.exec(c); return m ? Number(m[1].replace(',', '.')) : null; };
    for (const e of tirages('3e', 'bouillant', 'SCI')) {
      const t = e.enonce!, q = qcm(e);
      const avant = t.includes('=') ? t.slice(0, t.indexOf('=')) : t;
      let attendu;
      if (/notation scientifique de/.test(t)) {
        formes.add('A');
        attendu = nombresDe(t.replace(/^.*notation scientifique de/, ''))[0];
        const m = mantisse(rep(e))!, exp = Number(/10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/.exec(rep(e))![1].replace('⁻', '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => String(SUP.indexOf(c))));
        expect(m >= 1 && m < 10, `mantisse ${m} : ${msg(e)}`).toBe(true);
        expect(!rep(e).split(' ')[0].endsWith('0'), `mantisse terminée par 0 : ${msg(e)}`).toBe(true);
        expect(dans(exp, -6, 9) && ![0, 1].includes(exp), msg(e)).toBe(true);
      } else if (/^\s*10/.test(t.replace(/^[^\d(]*/, ''))) {
        formes.add('B');
        attendu = valeur(avant.replace(/^[^\d(]*/, ''));
        const [a, b] = [...t.matchAll(/10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/g)].map((m) => Number(m[1].replace('⁻', '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => String(SUP.indexOf(c)))));
        expect(a !== 0 && b !== 0 && a + b !== 0 && dans(a + b, -15, 15), `exposants ${a}, ${b} : ${msg(e)}`).toBe(true);
        const valeurs = q.choix.map((c) => valeurReponse(c)).filter((v) => v !== null);
        expect(new Set(valeurs.map((v) => rstr(v!))).size, `choix de même valeur : ${q.choix} (${e.id})`).toBe(valeurs.length);
      } else {
        formes.add('C');
        attendu = valeur(avant.replace(/^[^\d(]*/, ''));
        const m = mantisse(rep(e))!;
        expect(m >= 1 && m < 10, `mantisse ${m} : ${msg(e)}`).toBe(true);
      }
      expect(attendu, `énoncé non lisible : ${msg(e)}`).toBeTruthy();
      expect(requ(attendu!, val(e)), `${msg(e)} : réponse ${rep(e)}`).toBe(true);
      if (formes.has('A') || formes.has('C')) {
        const bien = q.choix.filter((c) => { const mm = mantisse(c); const v = valeurReponse(c); return mm !== null && mm >= 1 && mm < 10 && v !== null && requ(v, attendu!); });
        if (!/^\s*10/.test(t.replace(/^[^\d(]*/, ''))) expect(bien, `une seule écriture scientifique juste : ${q.choix} (${e.id})`).toEqual([q.reponse]);
      }
    }
    expect(formes.size).toBe(3);
  });

  it('DECOMP : n de 30 à 400, facteurs premiers ≤ 17 rangés par ordre croissant, au moins un exposant ≥ 2 ; une seule décomposition juste', () => {
    for (const e of tirages('3e', 'bouillant', 'DECOMP')) {
      const [n] = ns(e), q = qcm(e);
      const termes = q.reponse.split(' × ').map((s) => /^(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]*)$/.exec(s)!);
      const bases = termes.map((m) => Number(m[1])), exps = termes.map((m) => (m[2] ? Number(puissance(m[2])) : 1));
      expect(dans(n, 30, 400) && bases.every((b) => estPremier(b) && b <= 17), msg(e)).toBe(true);
      expect([...bases].sort((a, b) => a - b), `ordre : ${q.reponse}`).toEqual(bases);
      expect(new Set(bases).size >= 2 && exps.some((x) => x >= 2), msg(e)).toBe(true);
      expect(exps.every((x) => x !== 0), `exposant 0 : ${q.reponse}`).toBe(true);
      expect(requ(valeur(q.reponse)!, nombresDe(String(n))[0]), `${q.reponse} ≠ ${n}`).toBe(true);
      const justes = q.choix.filter((c) => c.split(' × ').every((f) => estPremier(Number(/^\d+/.exec(f)![0]))) && requ(valeur(c)!, nombresDe(String(n))[0]));
      expect(justes, `une seule décomposition juste : ${q.choix}`).toEqual([q.reponse]);
    }
  });

  it('EQ2 : a ≠ c, solution jamais 0, entière ou fraction irréductible, écritures [X] de la solution', () => {
    const genres = new Set<string>();
    for (const e of tirages('3e', 'bouillant', 'EQ2')) {
      const [g, d] = apresDeuxPoints(e.enonce!).split('=').map((s) => polynome(s));
      const a = rnum(g[1]), c = rnum(d[1]);
      expect(a !== c && a !== 0 && c !== 0 && dans(a, -12, 12) && dans(c, -12, 12), msg(e)).toBe(true);
      expect(nb(e), msg(e)).not.toBe(0);
      const s = rep(e).replace(/^x\s*=\s*/, '');
      genres.add(/\//.test(s) ? 'fraction' : 'entier');
      expect(saisie(e).reponsesAcceptees, msg(e)).toEqual(expect.arrayContaining(ecrituresX(s)));
      if (/\//.test(s)) { const [p, q] = s.replace('−', '').replace('-', '').split('/').map(Number); expect(dans(q, 2, 9) && pgcd(p, q) === 1, msg(e)).toBe(true); }
    }
    expect(genres.size).toBe(2);
  });

  it('VALX2 : a de −2 à 3 (≠ 0), b et c de −9 à 9 (pas les deux nuls), x négatif de −5 à −2, résultat de −200 à 200', () => {
    for (const e of tirages('3e', 'bouillant', 'VALX2')) {
      const pour = /pour x = (−?\d+)/.exec(e.enonce!)!, v = Number(pour[1].replace('−', '-'));
      expect(dans(v, -5, -2), msg(e)).toBe(true);
      const p = polynome(e.enonce!.slice(0, pour.index).replace(/^[^−\d(x]*/, '').trim());
      const [c, b, a] = [p[0], p[1], p[2]].map((x) => (x ? rnum(x) : 0));
      expect([1, 2, 3, -1, -2], msg(e)).toContain(a);
      expect(dans(b, -9, 9) && dans(c, -9, 9) && !(b === 0 && c === 0), msg(e)).toBe(true);
      expect(dans(nb(e), -200, 200), msg(e)).toBe(true);
    }
  });

  it('RAC2 : somme de deux carrés sous la racine (triplets pythagoriciens) ou encadrement de √n (n non carré parfait)', () => {
    const triplets = [[3, 4], [6, 8], [5, 12], [9, 12], [8, 15], [12, 16]];
    const formes = new Set<string>();
    for (const e of tirages('3e', 'bouillant', 'RAC2')) {
      if (/compris entre/.test(e.enonce!)) {
        formes.add('B');
        const [n] = ns(e), [k, k1] = rep(e).split(' et ').map(Number);
        expect(dans(n, 2, 200) && Number.isInteger(Math.sqrt(n)) === false && k * k < n && n < k1 * k1 && k1 === k + 1, msg(e)).toBe(true);
      } else {
        formes.add('A');
        const [a2, b2] = ns(e);
        expect(triplets.some(([a, b]) => (a * a === a2 && b * b === b2) || (a * a === b2 && b * b === a2)), `triplet hors liste : ${msg(e)}`).toBe(true);
      }
    }
    expect(formes.size).toBe(2);
  });

  it('PB2-VIT : durées des deux étapes additionnées, une donnée inutile, étapes de 10 à 90 minutes', () => {
    for (const e of tirages('3e', 'bouillant', 'PB2-VIT')) {
      const t = e.enonce!;
      const inutile = [/Le vélo pèse \d+ kg/, /Le vélo a \d+ vitesses/, /Le vélo a coûté \d+ €/].filter((re) => re.test(t));
      expect(inutile, `une donnée inutile attendue : ${msg(e)}`).toHaveLength(1);
      const [d1, v1, d2, v2] = nombresDe(t.replace(inutile[0], '')).map(rnum);
      expect(v1 !== v2 && [10, 12, 15, 18, 20, 24, 30].includes(v1) && [10, 12, 15, 18, 20, 24, 30].includes(v2), msg(e)).toBe(true);
      const [m1, m2] = [(60 * d1) / v1, (60 * d2) / v2];
      expect(Number.isInteger(m1) && Number.isInteger(m2) && dans(m1, 10, 90) && dans(m2, 10, 90), `étapes ${m1} et ${m2} min : ${msg(e)}`).toBe(true);
      expect(nb(e), msg(e)).toBe(m1 + m2);
    }
  });

  it('PB2-PROP : 1 000 − n2 × (masse ÷ n1), le prix ne sert pas', () => {
    for (const e of tirages('3e', 'bouillant', 'PB2-PROP')) {
      const t = e.enonce!, m = /pour (\d+) personnes demande (\d+) g.*cuisine pour (\d+) personnes/.exec(t)!;
      expect(m, `gabarit non reconnu : ${msg(e)}`).not.toBeNull();
      const [n1, m1, n2] = [m[1], m[2], m[3]].map(Number), u = m1 / n1;
      expect(n1 !== n2 && dans(n1, 2, 8) && dans(n2, 2, 8) && Number.isInteger(u) && dans(u, 50, 100) && u % 5 === 0, msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe(1000 - n2 * u);
    }
  });
});

describe('3e Feu : notions de 2de', () => {
  it('RACSIMP : √n = k√m avec m sans facteur carré, k de 2 à 5 (ou √m en secours), n ≤ 200 ; une seule écriture juste', () => {
    for (const e of tirages('3e', 'feu', 'RACSIMP')) {
      const [n] = ns(e), q = qcm(e);
      const ecriture = (c: string) => { const m = /^(\d*)√(\d+)$/.exec(c)!; return [m[1] === '' ? 1 : Number(m[1]), Number(m[2])]; };
      const [k, m] = ecriture(q.reponse);
      expect(k * k * m, msg(e)).toBe(n);
      expect(dans(k, 2, 5) && [2, 3, 5, 6, 7].includes(m) && n <= 200, msg(e)).toBe(true);
      expect(q.choix.filter((c) => { const [kk, mm] = ecriture(c); return kk * kk * mm === n; }), `choix de même valeur : ${q.choix}`).toEqual([q.reponse]);
      expect(q.choix.some((c) => c.startsWith('1√')), `« 1√m » écrit : ${q.choix}`).toBe(false);
    }
  });

  it('EVOLG : taux global de deux évolutions successives, entier et non nul ; seule la bonne phrase est juste', () => {
    for (const e of tirages('3e', 'feu', 'EVOLG')) {
      const evol = [...e.enonce!.matchAll(/(augmente|baisse) de (\d+) %/g)];
      expect(evol, msg(e)).toHaveLength(2);
      const k = evol.reduce((acc, m) => acc * (m[1] === 'augmente' ? 1 + Number(m[2]) / 100 : 1 - Number(m[2]) / 100), 1);
      const g = Math.round((k - 1) * 100 * 1e6) / 1e6;
      expect(Number.isInteger(g) && g !== 0, `taux global ${g} : ${msg(e)}`).toBe(true);
      expect(evol.every((m) => [10, 20, 25, 50].includes(Number(m[2]))), msg(e)).toBe(true);
      expect(rep(e), msg(e)).toBe(`${g > 0 ? 'augmente' : 'baisse'} de ${Math.abs(g)} %`);
    }
  });

  it('INEQ : ax + b ⟨inégalité⟩ c, solution frontière entière de −9 à 9 (≠ 0), sens inversé si a < 0, crochets selon l\'inégalité', () => {
    const SIGNES = { '<': ']−∞;s[', '≤': ']−∞;s]', '>': ']s;+∞[', '≥': '[s;+∞[' } as const;
    const FLIP = { '<': '>', '≤': '≥', '>': '<', '≥': '≤' } as const;
    const vus = new Set<string>();
    const norm = (t: string) => t.replaceAll(' ', '').replaceAll('-', '−');
    for (const e of tirages('3e', 'feu', 'INEQ')) {
      const m = /(−?\d*)x ([+−]) (\d+) ([<≤>≥]) (−?\d+)/.exec(e.enonce!)!;
      expect(m, `forme inattendue : ${msg(e)}`).not.toBeNull();
      const a = Number((m[1] === '' ? '1' : m[1] === '−' ? '-1' : m[1]).replace('−', '-')), b = (m[2] === '+' ? 1 : -1) * Number(m[3]), c = Number(m[5].replace('−', '-'));
      expect(Math.abs(a) >= 2 && Math.abs(a) <= 6 && b !== 0 && dans(b, -20, 20), msg(e)).toBe(true);
      const s = (c - b) / a;
      expect(Number.isInteger(s) && s !== 0 && dans(s, -9, 9), `frontière ${s} : ${msg(e)}`).toBe(true);
      const sens = (a < 0 ? FLIP[m[4] as '<'] : m[4]) as keyof typeof SIGNES;
      expect(norm(rep(e)), msg(e)).toBe(norm(SIGNES[sens].replace('s', String(s).replace('-', '−'))));
      vus.add(`${a < 0}/${m[4]}`);
    }
    expect(vus.size, `cas vus : ${[...vus]}`).toBeGreaterThanOrEqual(6);
  });

  it('VABS : |a| avec a de −20 à −2, ou |a − b| ; une fois sur deux au moins, le contenu est négatif', () => {
    let negatifs = 0, formesB = 0;
    for (const e of tirages('3e', 'feu', 'VABS')) {
      const dedans = /\|([^|]+)\|/.exec(e.enonce!)![1];
      const v = valeur(dedans)!;
      expect(nb(e), msg(e)).toBe(Math.abs(rnum(v)));
      const [a, b] = relatifs(dedans);
      if (/ [−+] /.test(dedans.replace(/^−/, ''))) { formesB++; expect(a !== b && dans(a, -20, 20) && dans(b, -20, 20), msg(e)).toBe(true); if (rnum(v) < 0) negatifs++; }
      else expect(dans(a, -20, -2), msg(e)).toBe(true);
    }
    expect(formesB).toBeGreaterThan(0);
    expect(negatifs / formesB, 'part des |a − b| à contenu négatif').toBeGreaterThanOrEqual(0.35);
  });

  it('IDREM : factorisation (kx ± c)², k de 1 à 3, c de 1 à 9, k et c sans diviseur commun, jamais k = c = 1 ; une seule écriture factorisée juste', () => {
    for (const e of tirages('3e', 'feu', 'IDREM')) {
      const p = polynome(apresDeuxPoints(e.enonce!));
      const [c2, , k2] = [p[0], p[1], p[2]].map((x) => rnum(x));
      const [k, c] = [Math.sqrt(k2), Math.sqrt(c2)];
      expect(Number.isInteger(k) && Number.isInteger(c) && dans(k, 1, 3) && dans(c, 1, 9), msg(e)).toBe(true);
      expect(pgcd(k, c) === 1 && !(k === 1 && c === 1), `k=${k} c=${c} : ${msg(e)}`).toBe(true);
      const q = qcm(e);
      const identiques = q.choix.filter((ch) => { const pp = polynome(ch); return pp.length === p.length && pp.every((x, i) => requ(x, p[i])); });
      expect(identiques, `une seule forme factorisée juste : ${q.choix} pour ${e.enonce}`).toEqual([q.reponse]);
    }
  });

  it('MILIEU : coordonnées de −8 à 8, sommes paires, A ≠ B, milieu hors de l\'origine ; une seule réponse juste', () => {
    for (const e of tirages('3e', 'feu', 'MILIEU')) {
      const [xa, ya, xb, yb] = relatifs(e.enonce!.replace(/[AB]\(/g, '(').replace(/\)/g, ')'));
      expect([xa, ya, xb, yb].every((v) => dans(v, -8, 8)), msg(e)).toBe(true);
      expect((xa + xb) % 2 === 0 && (ya + yb) % 2 === 0 && !(xa === xb && ya === yb), msg(e)).toBe(true);
      const [mx, my] = [(xa + xb) / 2, (ya + yb) / 2];
      expect(mx === 0 && my === 0, `milieu à l'origine : ${msg(e)}`).toBe(false);
      const q = qcm(e), norm = (t: string) => t.replaceAll(' ', '').replaceAll('-', '−');
      expect(norm(q.reponse), msg(e)).toBe(norm(`(${mx};${my})`.replace(/-/g, '−')));
    }
  });

  it('PB3-RECIP : hausse ou baisse de t % et pourcentage réciproque, couples de la liste fermée', () => {
    const couples: Record<string, number> = { 'augmenter25': 20, 'augmenter100': 50, 'augmenter60': 37.5, 'augmenter150': 60, 'baisser20': 25, 'baisser50': 100, 'baisser60': 150, 'baisser75': 300 };
    const vus = new Set<string>();
    for (const e of tirages('3e', 'feu', 'PB3-RECIP')) {
      const m = /(augmenter|baisser) de (\d+) ?%/.exec(e.enonce!)!;
      expect(couples[`${m[1]}${m[2]}`], `couple hors liste : ${msg(e)}`).toBeDefined();
      expect(nb(e), msg(e)).toBe(couples[`${m[1]}${m[2]}`]);
      vus.add(`${m[1]}${m[2]}`);
    }
    expect(vus.size).toBe(8);
  });

  it('PB3-VMOY : vitesse moyenne harmonique d\'un aller-retour, couples de la liste fermée dans les deux sens, jamais la moyenne simple', () => {
    const couples = [[20, 30], [12, 24], [10, 15], [15, 30], [30, 60]];
    const vus = new Set<string>();
    for (const e of tirages('3e', 'feu', 'PB3-VMOY')) {
      const [v1, v2] = ns(e);
      expect(couples.some(([a, b]) => (a === v1 && b === v2) || (a === v2 && b === v1)), msg(e)).toBe(true);
      expect(nb(e), msg(e)).toBe((2 * v1 * v2) / (v1 + v2));
      expect(nb(e), 'moyenne simple').not.toBe((v1 + v2) / 2);
      vus.add(`${v1}-${v2}`);
    }
    expect(vus.size, `couples vus : ${[...vus]}`).toBe(10);
  });
});

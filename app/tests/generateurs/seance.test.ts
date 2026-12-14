// Déroulé adaptatif de l'échauffement : +1 après 4 justes d'affilée (sauf en Feu), −1 après 2 fausses d'affilée (sauf en Normal).
// On ne lit que l'intensité courante (etat.intensite) : les autres champs de l'état sont libres.
import { describe, expect, it } from 'vitest';
import type { Intensite } from '../../src/jeu/banque';
import { apresReponse, etatInitial } from '../../src/jeu/generateurs/seance';

/** Joue une suite de réponses (J = juste, F = fausse ou temps écoulé) et rend l'intensité à la fin. */
function jouer(depart: Intensite | undefined, suite: string): Intensite {
  let etat = etatInitial(depart);
  for (const r of suite.replaceAll(' ', '')) etat = apresReponse(etat, r === 'J');
  return etat.intensite;
}
/** Intensité après chaque réponse. */
function parcours(depart: Intensite | undefined, suite: string): Intensite[] {
  let etat = etatInitial(depart);
  return [...suite.replaceAll(' ', '')].map((r) => (etat = apresReponse(etat, r === 'J')).intensite);
}

describe('départ de séance', () => {
  it('le premier jour (aucune séance avant), on commence en Normal', () => {
    expect(etatInitial().intensite).toBe('normal');
    expect(etatInitial(undefined).intensite).toBe('normal');
  });
  it.each(['normal', 'bouillant', 'feu'] as const)('on repart de l\'intensité où la dernière séance a fini : %s', (i) => {
    expect(etatInitial(i).intensite).toBe(i);
  });
});

describe('montée : 4 justes d\'affilée', () => {
  it('Normal -> Bouillant à la 4e juste, pas avant', () => {
    expect(parcours('normal', 'JJJJ')).toEqual(['normal', 'normal', 'normal', 'bouillant']);
  });
  it('Bouillant -> Feu à la 4e juste', () => {
    expect(parcours('bouillant', 'JJJJ')).toEqual(['bouillant', 'bouillant', 'bouillant', 'feu']);
  });
  it('une fausse remet le compte des justes à zéro', () => {
    expect(jouer('normal', 'JJJ F JJJ')).toBe('normal');
    expect(jouer('normal', 'JJJ F JJJJ')).toBe('bouillant');
  });
  it('la série repart de zéro après une montée (interprétation : 8 justes de suite = deux marches, pas trois)', () => {
    expect(parcours('normal', 'JJJJ JJJ')).toEqual(['normal', 'normal', 'normal', 'bouillant', 'bouillant', 'bouillant', 'bouillant']);
    expect(jouer('normal', 'JJJJ JJJJ')).toBe('feu');
  });
  it('en Feu, on ne monte pas plus haut, même après de longues séries', () => {
    expect(jouer('feu', 'JJJJ')).toBe('feu');
    expect(jouer('feu', 'JJJJ JJJJ JJJJ J')).toBe('feu');
    expect(jouer('normal', 'J'.repeat(30))).toBe('feu');
  });
});

describe('descente : 2 fausses d\'affilée', () => {
  it('Feu -> Bouillant à la 2e fausse, pas avant', () => {
    expect(parcours('feu', 'FF')).toEqual(['feu', 'bouillant']);
  });
  it('Bouillant -> Normal à la 2e fausse', () => {
    expect(parcours('bouillant', 'FF')).toEqual(['bouillant', 'normal']);
  });
  it('une juste entre deux fausses interrompt la série', () => {
    expect(jouer('bouillant', 'F J F')).toBe('bouillant');
    expect(jouer('bouillant', 'F J F J F')).toBe('bouillant');
  });
  it('la série de fausses repart de zéro après une descente (interprétation : 4 fausses de suite = deux marches)', () => {
    expect(parcours('feu', 'FFFF')).toEqual(['feu', 'bouillant', 'bouillant', 'normal']);
  });
  it('en Normal, on ne descend pas plus bas, même après de longues séries', () => {
    expect(jouer('normal', 'FF')).toBe('normal');
    expect(jouer('normal', 'F'.repeat(20))).toBe('normal');
    expect(jouer(undefined, 'FFFFFF')).toBe('normal');
  });
});

describe('mélange de réponses', () => {
  it('descendre puis remonter demande de nouveau 4 justes', () => {
    expect(jouer('bouillant', 'FF JJJ')).toBe('normal');
    expect(jouer('bouillant', 'FF JJJJ')).toBe('bouillant');
  });
  it('monter puis descendre', () => {
    expect(jouer('normal', 'JJJJ FF')).toBe('normal');
    expect(jouer('bouillant', 'JJJJ FF')).toBe('bouillant');
  });
  it('une fausse isolée en Feu ne fait pas redescendre', () => {
    expect(jouer('feu', 'F JJ F JJJ F')).toBe('feu');
  });
  it('la montée d\'une intensité efface la série de fausses en cours', () => {
    expect(jouer('bouillant', 'F JJJJ F')).toBe('feu');
  });
});

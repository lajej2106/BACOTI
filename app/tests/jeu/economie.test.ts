import { describe, expect, it } from 'vitest';
import { gainEchauffement, gainParcours, prixAide, prixPasserEchauffement } from '../../src/jeu/economie';

describe('gains d\'un parcours', () => {
  it('première validation : 10 / 40 / 100', () => {
    const gain = (intensite: 'normal' | 'bouillant' | 'feu') =>
      gainParcours({ intensite, valide: true, premiereValidation: true, note: 14 });
    expect([gain('normal'), gain('bouillant'), gain('feu')]).toEqual([10, 40, 100]);
  });

  it('validations suivantes : 2 / 10 / 25', () => {
    const gain = (intensite: 'normal' | 'bouillant' | 'feu') =>
      gainParcours({ intensite, valide: true, premiereValidation: false, note: 19 });
    expect([gain('normal'), gain('bouillant'), gain('feu')]).toEqual([2, 10, 25]);
  });

  it('non validé : 0 / 2 / 5', () => {
    const gain = (intensite: 'normal' | 'bouillant' | 'feu') =>
      gainParcours({ intensite, valide: false, premiereValidation: false, note: 8 });
    expect([gain('normal'), gain('bouillant'), gain('feu')]).toEqual([0, 2, 5]);
  });

  it('20/20 ajoute +5 / +15 / +30 à la première validation', () => {
    const gain = (intensite: 'normal' | 'bouillant' | 'feu') =>
      gainParcours({ intensite, valide: true, premiereValidation: true, note: 20 });
    expect([gain('normal'), gain('bouillant'), gain('feu')]).toEqual([15, 55, 130]);
  });

  it('20/20 ajoute le bonus aussi aux validations suivantes', () => {
    const gain = (intensite: 'normal' | 'bouillant' | 'feu') =>
      gainParcours({ intensite, valide: true, premiereValidation: false, note: 20 });
    expect([gain('normal'), gain('bouillant'), gain('feu')]).toEqual([7, 25, 55]);
  });

  it('premiereValidation est ignoré quand le parcours n\'est pas validé', () => {
    expect(gainParcours({ intensite: 'bouillant', valide: false, premiereValidation: true, note: 10 })).toBe(2);
  });
});

describe('prix des aides (double à chaque usage dans le parcours)', () => {
  it('puce 10, tri 15, temps 10 au premier usage', () => {
    expect(prixAide('puce', 0)).toBe(10);
    expect(prixAide('tri', 0)).toBe(15);
    expect(prixAide('temps', 0)).toBe(10);
  });

  it('Souffleur : 40, 80, 160', () => {
    expect([0, 1, 2].map((n) => prixAide('souffleur', n))).toEqual([40, 80, 160]);
  });

  it('les autres aides doublent aussi', () => {
    expect(prixAide('puce', 1)).toBe(20);
    expect(prixAide('tri', 2)).toBe(60);
    expect(prixAide('temps', 3)).toBe(80);
  });
});

describe('passer l\'échauffement', () => {
  it('coûte au moins 150', () => {
    expect(prixPasserEchauffement(0)).toBe(150);
    expect(prixPasserEchauffement(1000)).toBe(150);
    expect(prixPasserEchauffement(1500)).toBe(150);
  });

  it('coûte 10 % du solde au-delà', () => {
    expect(prixPasserEchauffement(2000)).toBe(200);
    expect(prixPasserEchauffement(5000)).toBe(500);
  });
});

describe('gain de l\'échauffement', () => {
  it('fait pour la première fois du jour : 10', () => {
    expect(gainEchauffement({ dejaFaitAujourdhui: false, serie: 1 })).toBe(10);
    expect(gainEchauffement({ dejaFaitAujourdhui: false, serie: 6 })).toBe(10);
  });

  it('refait le même jour : 2', () => {
    expect(gainEchauffement({ dejaFaitAujourdhui: true, serie: 3 })).toBe(2);
  });

  it('7e jour d\'affilée : 10 + bonus 50 (serie = jours d\'affilée, aujourd\'hui compris)', () => {
    expect(gainEchauffement({ dejaFaitAujourdhui: false, serie: 7 })).toBe(60);
  });

  it('refaire le jour du 7e ne redonne pas le bonus', () => {
    expect(gainEchauffement({ dejaFaitAujourdhui: true, serie: 7 })).toBe(2);
  });
});

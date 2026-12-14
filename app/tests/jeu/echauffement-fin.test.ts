import { describe, expect, it } from 'vitest';
import { partieNeuve, type PartieNiveau } from '../../src/donnees/modele';
import { finEchauffement } from '../../src/jeu/echauffement';

const midi = (jour: number) => new Date(2027, 2, jour, 12, 0); // mars 2027, heure locale

function partie(dernierJour: string | null, serie: number, cotis = 0, dernierRefait: string | null = null): PartieNiveau {
  const p = partieNeuve();
  return { ...p, cotis, echauffement: { dernierJour, serie, dernierRefait } };
}

describe('échauffement fait (premier du jour)', () => {
  it('rapporte 10 Cotis et lance la série à 1 la toute première fois', () => {
    const { partie: apres, cotis } = finEchauffement(partieNeuve(), { maintenant: midi(10), passe: false });
    expect(cotis).toBe(10);
    expect(apres.cotis).toBe(10);
    expect(apres.echauffement.serie).toBe(1);
    expect(apres.echauffement.dernierJour).toBe('2027-03-10');
  });

  it('série +1 si fait la veille', () => {
    const { partie: apres } = finEchauffement(partie('2027-03-09', 3), { maintenant: midi(10), passe: false });
    expect(apres.echauffement.serie).toBe(4);
  });

  it('série repart à 1 après un trou', () => {
    const { partie: apres, cotis } = finEchauffement(partie('2027-03-07', 5), { maintenant: midi(10), passe: false });
    expect(apres.echauffement.serie).toBe(1);
    expect(cotis).toBe(10);
  });

  it('le jour change à 4 h : à 3 h 59 on est encore la veille, à 4 h le lendemain', () => {
    const avant = finEchauffement(partieNeuve(), { maintenant: new Date(2027, 2, 10, 3, 59), passe: false });
    expect(avant.partie.echauffement.dernierJour).toBe('2027-03-09');
    const apres = finEchauffement(partieNeuve(), { maintenant: new Date(2027, 2, 10, 4, 0), passe: false });
    expect(apres.partie.echauffement.dernierJour).toBe('2027-03-10');
  });

  it('7e jour d’affilée : 10 + 50', () => {
    const { cotis, partie: apres } = finEchauffement(partie('2027-03-09', 6, 100), { maintenant: midi(10), passe: false });
    expect(apres.echauffement.serie).toBe(7);
    expect(cotis).toBe(60);
    expect(apres.cotis).toBe(160);
  });

  it('14e jour d’affilée : 10 + 50 ; 8e : 10 seulement', () => {
    expect(finEchauffement(partie('2027-03-09', 13), { maintenant: midi(10), passe: false }).cotis).toBe(60);
    expect(finEchauffement(partie('2027-03-09', 7), { maintenant: midi(10), passe: false }).cotis).toBe(10);
  });
});

describe('échauffement refait le même jour', () => {
  it('rapporte 2 Cotis une seule fois, puis 0, sans toucher à la série', () => {
    const fait = finEchauffement(partie('2027-03-09', 3), { maintenant: midi(10), passe: false }).partie;
    const refait1 = finEchauffement(fait, { maintenant: midi(10), passe: false });
    expect(refait1.cotis).toBe(2);
    expect(refait1.partie.cotis).toBe(fait.cotis + 2);
    expect(refait1.partie.echauffement.serie).toBe(4);
    const refait2 = finEchauffement(refait1.partie, { maintenant: midi(10), passe: false });
    expect(refait2.cotis).toBe(0);
    expect(refait2.partie.cotis).toBe(refait1.partie.cotis);
    expect(refait2.partie.echauffement.serie).toBe(4);
  });

  it('au 7e jour, refaire ne redonne pas le bonus de série', () => {
    const fait = finEchauffement(partie('2027-03-09', 6), { maintenant: midi(10), passe: false }).partie;
    expect(finEchauffement(fait, { maintenant: midi(10), passe: false }).cotis).toBe(2);
  });
});

describe('échauffement passé', () => {
  it('débite 150 au minimum, série à 0, dernierJour = aujourd’hui', () => {
    const { partie: apres, cotis } = finEchauffement(partie('2027-03-09', 5, 400), { maintenant: midi(10), passe: true });
    expect(cotis).toBe(-150);
    expect(apres.cotis).toBe(250);
    expect(apres.echauffement.serie).toBe(0);
    expect(apres.echauffement.dernierJour).toBe('2027-03-10');
  });

  it('débite 10 % du solde quand il dépasse 150', () => {
    expect(finEchauffement(partie(null, 0, 2000), { maintenant: midi(10), passe: true }).cotis).toBe(-200);
  });

  it('arrondit 10 % au-dessus : 1 601 -> 161', () => {
    const { cotis, partie: apres } = finEchauffement(partie(null, 0, 1601), { maintenant: midi(10), passe: true });
    expect(cotis).toBe(-161);
    expect(apres.cotis).toBe(1440);
  });

  it('1 001 Cotis : 10 % = 101 < 150, on paie 150', () => {
    expect(finEchauffement(partie(null, 0, 1001), { maintenant: midi(10), passe: true }).cotis).toBe(-150);
  });
});

describe('immutabilité', () => {
  it('ne modifie pas la partie d’entrée', () => {
    const entree = partie('2027-03-09', 6, 100);
    const copie = structuredClone(entree);
    finEchauffement(entree, { maintenant: midi(10), passe: false });
    finEchauffement(entree, { maintenant: midi(10), passe: true });
    expect(entree).toEqual(copie);
  });
});

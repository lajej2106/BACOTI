import { describe, expect, it } from 'vitest';
import { choisirCible, vitesseDefilement } from '../../src/cases/glisser';

const rect = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });

describe('choisirCible : bac visé par la carte déposée', () => {
  const gauche = { cible: 'gauche', rect: rect(0, 0, 100, 100) };
  const droite = { cible: 'droite', rect: rect(100, 0, 200, 100) };

  it('carte entièrement dans un bac : ce bac', () => {
    expect(choisirCible(rect(10, 10, 50, 50), [gauche, droite])).toBe('gauche');
  });

  it('carte à cheval sur deux bacs : le plus couvert', () => {
    expect(choisirCible(rect(60, 10, 130, 50), [gauche, droite])).toBe('gauche');
    expect(choisirCible(rect(70, 10, 140, 50), [gauche, droite])).toBe('droite');
  });

  it('carte à moitié sur un bac, centre hors du bac : ce bac quand même', () => {
    // centre à x = 110, donc dans « droite », mais seule « gauche » est proposée
    expect(choisirCible(rect(80, 10, 140, 50), [gauche])).toBe('gauche');
  });

  it('aucune intersection : undefined', () => {
    expect(choisirCible(rect(300, 300, 340, 340), [gauche, droite])).toBeUndefined();
  });

  it('simple contact par un bord : undefined', () => {
    expect(choisirCible(rect(100, 100, 140, 140), [gauche])).toBeUndefined();
    expect(choisirCible(rect(100, 10, 140, 50), [gauche])).toBeUndefined();
  });

  describe('recouvrement minimal : 25 % de la surface de la carte', () => {
    // carte 100 x 64 (6400 px²) posée sous le haut du bac : le recouvrement vaut 100 x hauteur
    const carteSurLeBord = (recouvre: number) => rect(0, 100 - recouvre, 100, 164 - recouvre);

    it('carte qui frôle un bac (1 px de haut) : undefined', () => {
      expect(choisirCible(carteSurLeBord(1), [gauche])).toBeUndefined();
    });

    it('recouvrement juste sous 25 % : undefined', () => {
      expect(choisirCible(carteSurLeBord(15), [gauche])).toBeUndefined();
    });

    it('recouvrement de 25 % : la cible', () => {
      expect(choisirCible(carteSurLeBord(16), [gauche])).toBe('gauche');
    });

    it('recouvrement de plus de 25 % : la cible', () => {
      expect(choisirCible(carteSurLeBord(40), [gauche])).toBe('gauche');
    });
  });

  it('égalité de surface : la première cible', () => {
    expect(choisirCible(rect(50, 10, 150, 50), [gauche, droite])).toBe('gauche');
    expect(choisirCible(rect(50, 10, 150, 50), [droite, gauche])).toBe('droite');
  });

  it('liste vide : undefined', () => {
    expect(choisirCible(rect(0, 0, 10, 10), [])).toBeUndefined();
  });
});

describe('vitesseDefilement : défilement automatique près des bords', () => {
  const haut = 100;
  const bas = 700;

  it('0 au milieu de la zone', () => expect(vitesseDefilement(400, haut, bas)).toBe(0));

  it('0 juste hors de la bande, en haut comme en bas', () => {
    expect(vitesseDefilement(haut + 61, haut, bas)).toBe(0);
    expect(vitesseDefilement(bas - 61, haut, bas)).toBe(0);
  });

  it('négative dans la bande du haut, positive dans celle du bas', () => {
    expect(vitesseDefilement(haut + 30, haut, bas)).toBeLessThan(0);
    expect(vitesseDefilement(bas - 30, haut, bas)).toBeGreaterThan(0);
  });

  it('plus on s’approche du bord, plus c’est rapide', () => {
    expect(Math.abs(vitesseDefilement(haut + 10, haut, bas))).toBeGreaterThan(Math.abs(vitesseDefilement(haut + 50, haut, bas)));
    expect(vitesseDefilement(bas - 10, haut, bas)).toBeGreaterThan(vitesseDefilement(bas - 50, haut, bas));
  });

  it('12 au bord et au-delà, jamais davantage', () => {
    expect(vitesseDefilement(haut, haut, bas)).toBe(-12);
    expect(vitesseDefilement(haut - 200, haut, bas)).toBe(-12);
    expect(vitesseDefilement(bas, haut, bas)).toBe(12);
    expect(vitesseDefilement(bas + 200, haut, bas)).toBe(12);
    for (let y = haut - 50; y <= bas + 50; y += 5) expect(Math.abs(vitesseDefilement(y, haut, bas))).toBeLessThanOrEqual(12);
  });
});

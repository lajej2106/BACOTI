import { describe, expect, it } from 'vitest';
import { partieNeuve, type PartieNiveau } from '../../src/donnees/modele';
import { acheterStyle, porterStyle } from '../../src/jeu/loge';
import { STYLES } from '../../src/bacoti/styles';

const avecSolde = (cotis: number): PartieNiveau => ({ ...partieNeuve(), cotis });

describe('prix des styles', () => {
  it('Pop offert, 300 / 600 / 1 000 selon le style', () => {
    const prix = Object.fromEntries(STYLES.map((s) => [s.id, s.prix]));
    expect(prix).toEqual({
      pop: 0,
      electro: 300, rock: 300, reggae: 300,
      dub: 600, hiphop: 600, disco: 600,
      jazz: 1000, metal: 1000, classique: 1000,
    });
  });
});

describe('la Loge : achat', () => {
  it('partie neuve : Pop possédé et porté, aucun autre', () => {
    const p = partieNeuve();
    expect(p.bacoti.styles).toEqual(['pop']);
    expect(p.bacoti.style).toBe('pop');
  });

  it('solde suffisant : débit du prix exact, style possédé et porté', () => {
    const r = acheterStyle(avecSolde(500), 'rock');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.partie.cotis).toBe(200);
    expect(r.partie.bacoti.styles).toContain('rock');
    expect(r.partie.bacoti.style).toBe('rock');
  });

  it('solde égal au prix : accepté, solde 0', () => {
    const r = acheterStyle(avecSolde(1000), 'jazz');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.partie.cotis).toBe(0);
  });

  it('solde insuffisant : refus, rien ne change', () => {
    const avant = avecSolde(599);
    const copie = structuredClone(avant);
    expect(acheterStyle(avant, 'dub')).toEqual({ ok: false, raison: 'solde-insuffisant' });
    expect(avant).toEqual(copie);
  });

  it('style déjà possédé : refus, pas de second débit', () => {
    const achat = acheterStyle(avecSolde(700), 'electro');
    if (!achat.ok) throw new Error('achat attendu');
    expect(achat.partie.cotis).toBe(400);
    expect(acheterStyle(achat.partie, 'electro')).toEqual({ ok: false, raison: 'deja-possede' });
    expect(achat.partie.cotis).toBe(400);
  });

  it('Pop déjà possédé : refus deja-possede', () => {
    expect(acheterStyle(avecSolde(5000), 'pop')).toEqual({ ok: false, raison: 'deja-possede' });
  });

  it('style inconnu : refus inconnu', () => {
    expect(acheterStyle(avecSolde(5000), 'polka')).toEqual({ ok: false, raison: 'inconnu' });
  });

  it('le solde ne devient jamais négatif', () => {
    for (const s of STYLES) {
      const r = acheterStyle(avecSolde(s.prix - 1 < 0 ? 0 : s.prix - 1), s.id);
      if (r.ok) expect(r.partie.cotis).toBeGreaterThanOrEqual(0);
    }
    const r = acheterStyle(avecSolde(0), 'metal');
    expect(r.ok).toBe(false);
  });

  it('la partie d\'entrée n\'est pas modifiée par un achat réussi', () => {
    const avant = avecSolde(1000);
    const copie = structuredClone(avant);
    const r = acheterStyle(avant, 'metal');
    expect(r.ok).toBe(true);
    expect(avant).toEqual(copie);
  });

  it('deux achats successifs cumulent les styles', () => {
    const a = acheterStyle(avecSolde(900), 'reggae');
    if (!a.ok) throw new Error('achat 1');
    const b = acheterStyle(a.partie, 'rock');
    if (!b.ok) throw new Error('achat 2');
    expect(b.partie.cotis).toBe(300);
    expect([...b.partie.bacoti.styles].sort()).toEqual(['pop', 'reggae', 'rock']);
    expect(b.partie.bacoti.style).toBe('rock');
  });
});

describe('la Loge : porter un style', () => {
  it('style possédé : il est porté', () => {
    const a = acheterStyle(avecSolde(600), 'rock');
    if (!a.ok) throw new Error('achat');
    const p = porterStyle(a.partie, 'pop');
    expect(p.bacoti.style).toBe('pop');
    expect(p.bacoti.styles).toContain('rock');
    expect(p.cotis).toBe(a.partie.cotis);
  });

  it('style non possédé : partie inchangée', () => {
    const avant = avecSolde(5000);
    const copie = structuredClone(avant);
    expect(porterStyle(avant, 'jazz')).toEqual(copie);
    expect(avant).toEqual(copie);
  });

  it('la partie d\'entrée n\'est pas modifiée en portant un style', () => {
    const a = acheterStyle(avecSolde(300), 'rock');
    if (!a.ok) throw new Error('achat');
    const copie = structuredClone(a.partie);
    porterStyle(a.partie, 'pop');
    expect(a.partie).toEqual(copie);
  });
});

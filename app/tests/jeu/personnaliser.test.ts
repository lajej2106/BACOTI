import { describe, expect, it } from 'vitest';
import type { Exercice, Qcm, Saisie } from '../../src/jeu/banque';
import { personnaliser } from '../../src/jeu/personnaliser';

const commun = {
  intensite: 'normal' as const, attendu: 'x', source: 's', indice: 'Courage {prenom}, relis.',
  verification: 'v', statut: 'relu' as const,
};

const qcm: Qcm = {
  ...commun, id: 'q1', type: 'qcm',
  consigne: 'Bravo {prenom}, choisis.', consigneOrale: '{prenom}, écoute : {prenom} !', enonce: 'Combien de billes a {prenom} ?',
  explication: ['{prenom} compte', 'puis {prenom} additionne'],
  choix: ['{prenom}', '4', '5'], reponse: '{prenom}',
};

const saisie: Saisie = {
  ...commun, id: 's1', type: 'saisie', consigne: 'Écris', explication: 'Voilà pour {prenom}.',
  reponse: '{prenom}', reponsesAcceptees: ['{prenom}', 'x'], clavier: 'lettres',
};

describe('personnaliser', () => {
  it('remplace toutes les occurrences dans les textes lus par l’enfant', () => {
    const r = personnaliser(qcm, 'Zoé') as Qcm;
    expect(r.consigne).toBe('Bravo Zoé, choisis.');
    expect(r.consigneOrale).toBe('Zoé, écoute : Zoé !');
    expect(r.enonce).toBe('Combien de billes a Zoé ?');
    expect(r.indice).toBe('Courage Zoé, relis.');
    expect(r.explication).toEqual(['Zoé compte', 'puis Zoé additionne']);
    expect(r.choix).toEqual(['Zoé', '4', '5']);
  });

  it('remplace dans une explication en texte simple', () => {
    expect(personnaliser(saisie, 'Zoé').explication).toBe('Voilà pour Zoé.');
  });

  it('ne touche jamais à la réponse ni aux réponses acceptées', () => {
    expect((personnaliser(qcm, 'Zoé') as Qcm).reponse).toBe('{prenom}');
    const s = personnaliser(saisie, 'Zoé') as Saisie;
    expect(s.reponse).toBe('{prenom}');
    expect(s.reponsesAcceptees).toEqual(['{prenom}', 'x']);
  });

  it('prénom vide ou d’espaces : « toi »', () => {
    expect(personnaliser(qcm, '').consigne).toBe('Bravo toi, choisis.');
    expect(personnaliser(qcm, '   ').indice).toBe('Courage toi, relis.');
  });

  it('ne modifie pas l’exercice d’entrée', () => {
    const copie = structuredClone(qcm);
    personnaliser(qcm, 'Zoé');
    expect(qcm).toEqual(copie);
  });

  it('un exercice sans {prenom} ressort égal', () => {
    const neutre: Exercice = { ...saisie, indice: 'Relis.', explication: 'Simple.', reponse: '4', reponsesAcceptees: ['4'] };
    expect(personnaliser(neutre, 'Zoé')).toEqual(neutre);
  });
});

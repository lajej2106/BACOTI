import { describe, expect, it } from 'vitest';
import type { Lire, Oral } from '../../src/jeu/banque';
import { corriger } from '../../src/jeu/correction';

const commun = {
  id: 'TEST-1', intensite: 'normal' as const, attendu: 'test', source: 'test',
  consigne: 'c', indice: 'i', explication: 'e', verification: 'v', statut: 'relu' as const,
};
const lire = (texteALire: string, seuil?: number): Lire =>
  ({ ...commun, type: 'lire', texteALire, ...(seuil === undefined ? {} : { seuil }) });
const oral = (reponse: string, reponsesAcceptees: string[]): Oral =>
  ({ ...commun, type: 'oral', reponse, reponsesAcceptees });

describe('lire : un mot', () => {
  const mot = lire('Éléphant', 1);
  it('juste sans tenir compte de la casse, de la ponctuation ni des accents', () => {
    expect(corriger(mot, { transcription: 'elephant' })).toBe(true);
    expect(corriger(mot, { transcription: 'ÉLÉPHANT.' })).toBe(true);
  });
  it('faux si le mot est autre ou la transcription vide', () => {
    expect(corriger(mot, { transcription: 'éléphants' })).toBe(false);
    expect(corriger(mot, { transcription: 'chat' })).toBe(false);
    expect(corriger(mot, { transcription: '   ' })).toBe(false);
  });
});

describe('lire : une phrase', () => {
  const phrase = lire('Le chat dort sur le lit.', 0.8);
  it('tous les mots, avec casse et ponctuation différentes : juste', () => {
    expect(corriger(phrase, { transcription: 'Le chat dort sur le lit.' })).toBe(true);
    expect(corriger(phrase, { transcription: 'LE CHAT, DORT sur le lit' })).toBe(true);
  });
  it('5 mots sur 6 dans l\'ordre avec seuil 0,8 : juste', () => {
    expect(corriger(phrase, { transcription: 'le chat dort sur lit' })).toBe(true);
  });
  it('4 mots sur 6 : faux', () => {
    expect(corriger(phrase, { transcription: 'le chat dort lit' })).toBe(false);
  });
  it('des mots dans le désordre ne comptent pas comme dans l\'ordre', () => {
    expect(corriger(phrase, { transcription: 'lit le sur dort chat le' })).toBe(false);
    expect(corriger(phrase, { transcription: 'lit sur dort chat le' })).toBe(false);
  });
  it('seuil absent : 0,8 par défaut', () => {
    const sansSeuil = lire('Le chat dort sur le lit.');
    expect(corriger(sansSeuil, { transcription: 'le chat dort sur lit' })).toBe(true);
    expect(corriger(sansSeuil, { transcription: 'le chat dort lit' })).toBe(false);
  });
  it('transcription vide : faux', () => {
    expect(corriger(phrase, { transcription: '' })).toBe(false);
  });
});

describe('lire : alternative tactile', () => {
  it('« Je l\'ai lu » (declare) est compté juste', () => {
    expect(corriger(lire('Le chat dort sur le lit.'), { declare: true })).toBe(true);
    expect(corriger(lire('chat', 1), { declare: true })).toBe(true);
  });
});

describe('oral', () => {
  const douze = oral('12', ['12', 'douze']);
  it('une écriture acceptée présente dans la transcription : juste', () => {
    expect(corriger(douze, { transcription: 'douze' })).toBe(true);
    expect(corriger(douze, { transcription: "c'est douze" })).toBe(true);
    expect(corriger(douze, { transcription: 'Je pense que c\'est 12.' })).toBe(true);
  });
  it('mot entier seulement : 120 et douzaine ne valent pas 12 et douze', () => {
    expect(corriger(douze, { transcription: '120' })).toBe(false);
    expect(corriger(douze, { transcription: 'une douzaine' })).toBe(false);
  });
  it('mauvaise réponse ou vide : faux', () => {
    expect(corriger(douze, { transcription: 'treize' })).toBe(false);
    expect(corriger(douze, { transcription: '' })).toBe(false);
  });
  it('plusieurs nombres dits, dont la bonne réponse : faux', () => {
    expect(corriger(douze, { transcription: '10 11 12 13' })).toBe(false);
    expect(corriger(douze, { transcription: '11 ou 12' })).toBe(false);
    expect(corriger(douze, { transcription: 'douze ou treize' })).toBe(false);
  });
  it('une seule réponse dite : juste', () => {
    expect(corriger(douze, { transcription: "c'est douze" })).toBe(true);
    expect(corriger(douze, { transcription: '12' })).toBe(true);
  });
  it('nombre négatif : « moins quatre moins cinq » faux, « moins cinq » juste', () => {
    const moinsCinq = oral('−5', ['−5', '-5', 'moins cinq']);
    expect(corriger(moinsCinq, { transcription: 'moins quatre moins cinq' })).toBe(false);
    expect(corriger(moinsCinq, { transcription: 'moins cinq' })).toBe(true);
  });
  it('nombre avec espace des milliers : « 999 1000 » faux, « mille » juste', () => {
    const mille = oral('1 000', ['1 000', '1000', 'mille']);
    expect(corriger(mille, { transcription: '999 1000' })).toBe(false);
    expect(corriger(mille, { transcription: 'mille' })).toBe(true);
  });
  it('groupe de mots : « vingt et un » entier requis', () => {
    const vingtEtUn = oral('21', ['21', 'vingt et un']);
    expect(corriger(vingtEtUn, { transcription: "c'est vingt et un" })).toBe(true);
    expect(corriger(vingtEtUn, { transcription: 'vingt' })).toBe(false);
    expect(corriger(vingtEtUn, { transcription: 'un vingt et' })).toBe(false);
  });
  it('accents et casse ignorés', () => {
    const mot = oral('zéro', ['0', 'zéro']);
    expect(corriger(mot, { transcription: 'ZERO' })).toBe(true);
  });
  it('saisie tactile corrigée comme une saisie', () => {
    expect(corriger(douze, { saisie: '12' })).toBe(true);
    expect(corriger(douze, { saisie: '  12 ' })).toBe(true);
    expect(corriger(douze, { saisie: '13' })).toBe(false);
    expect(corriger(douze, { saisie: '' })).toBe(false);
  });
});

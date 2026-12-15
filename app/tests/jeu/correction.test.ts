import { describe, expect, it } from 'vitest';
import type { Corriger, Dictee, Ecouter, Paires, Placer, Qcm, Ranger, Saisie, Trier, Trous, VraiFaux } from '../../src/jeu/banque';
import { corriger } from '../../src/jeu/correction';

const commun = {
  id: 'TEST-1', intensite: 'normal' as const, attendu: 'test', source: 'test',
  consigne: 'c', indice: 'i', explication: 'e', verification: 'v', statut: 'relu' as const,
};

describe('qcm et ecouter', () => {
  const qcm: Qcm = { ...commun, type: 'qcm', enonce: 'Les 3/4 de 20 ?', choix: ['12', '15', '16'], reponse: '15' }; // 20÷4×3
  it('bon choix juste, autre choix faux', () => {
    expect(corriger(qcm, '15')).toBe(true);
    expect(corriger(qcm, '12')).toBe(false);
  });

  const ecouter: Ecouter = { ...commun, type: 'ecouter', texteOral: 'seven', langue: 'en', choix: ['6', '7', '8'], reponse: '7' };
  it('ecouter se corrige comme un qcm', () => {
    expect(corriger(ecouter, '7')).toBe(true);
    expect(corriger(ecouter, '8')).toBe(false);
  });
});

describe('vrai-faux', () => {
  const vf: VraiFaux = { ...commun, type: 'vrai-faux', enonce: '7 × 8 = 56', reponse: true };
  it('juste si même valeur, faux sinon', () => {
    expect(corriger(vf, true)).toBe(true);
    expect(corriger(vf, false)).toBe(false);
  });

  it('fonctionne aussi quand la bonne réponse est « faux »', () => {
    const faux: VraiFaux = { ...vf, enonce: '7 × 8 = 54', reponse: false };
    expect(corriger(faux, false)).toBe(true);
    expect(corriger(faux, true)).toBe(false);
  });
});

describe('trier', () => {
  const trier: Trier = {
    ...commun, type: 'trier', bacs: ['pair', 'impair'],
    cartes: [{ texte: '4', bac: 'pair' }, { texte: '7', bac: 'impair' }, { texte: '12', bac: 'pair' }],
  };
  it('juste si chaque carte est dans son bac', () => {
    expect(corriger(trier, { '4': 'pair', '7': 'impair', '12': 'pair' })).toBe(true);
  });
  it('faux si une carte est dans le mauvais bac', () => {
    expect(corriger(trier, { '4': 'pair', '7': 'pair', '12': 'pair' })).toBe(false);
  });
  it('faux si une carte n\'est pas placée', () => {
    expect(corriger(trier, { '4': 'pair', '7': 'impair' })).toBe(false);
  });
});

describe('ranger', () => {
  const ranger: Ranger = { ...commun, type: 'ranger', ordre: ['1/4', '1/2', '3/4'] };
  it('juste dans l\'ordre donné', () => {
    expect(corriger(ranger, ['1/4', '1/2', '3/4'])).toBe(true);
  });
  it('faux dans un autre ordre', () => {
    expect(corriger(ranger, ['1/2', '1/4', '3/4'])).toBe(false);
    expect(corriger(ranger, ['3/4', '1/2', '1/4'])).toBe(false);
  });
});

describe('paires', () => {
  const paires: Paires = { ...commun, type: 'paires', paires: [['2 × 3', '6'], ['4 × 5', '20'], ['7 × 8', '56']] };
  it('juste si toutes les paires sont les bonnes', () => {
    expect(corriger(paires, [['2 × 3', '6'], ['4 × 5', '20'], ['7 × 8', '56']])).toBe(true);
  });
  it('juste quelle que soit l\'ordre dans lequel l\'enfant les relie', () => {
    expect(corriger(paires, [['7 × 8', '56'], ['2 × 3', '6'], ['4 × 5', '20']])).toBe(true);
  });
  it('faux si deux droites sont échangées', () => {
    expect(corriger(paires, [['2 × 3', '20'], ['4 × 5', '6'], ['7 × 8', '56']])).toBe(false);
  });
  it('faux s\'il manque une paire', () => {
    expect(corriger(paires, [['2 × 3', '6'], ['4 × 5', '20']])).toBe(false);
  });
});

describe('saisie', () => {
  // 3x − 7 = 11 donne x = 6 (3 × 6 − 7 = 11)
  const equation: Saisie = {
    ...commun, type: 'saisie', enonce: '3x − 7 = 11', reponse: 'x = 6',
    reponsesAcceptees: ['x = 6', 'x=6', '6'], clavier: 'chiffres',
  };
  it('accepte chacune des écritures listées', () => {
    expect(corriger(equation, 'x = 6')).toBe(true);
    expect(corriger(equation, 'x=6')).toBe(true);
    expect(corriger(equation, '6')).toBe(true);
  });
  it('ignore les espaces en début et en fin', () => {
    expect(corriger(equation, '  6 ')).toBe(true);
    expect(corriger(equation, ' x=6  ')).toBe(true);
  });
  it('refuse une autre valeur, une saisie vide ou faite d\'espaces', () => {
    expect(corriger(equation, '7')).toBe(false);
    expect(corriger(equation, '')).toBe(false);
    expect(corriger(equation, '   ')).toBe(false);
  });
  it('clavier calcul : « × » et « * » tapés valent « x »', () => {
    const enCalcul: Saisie = { ...equation, clavier: 'calcul' };
    expect(corriger(enCalcul, '×=6')).toBe(true);
    expect(corriger(enCalcul, '*=6')).toBe(true);
  });
  it('clavier chiffres : « × » n\'est pas converti', () => {
    expect(corriger(equation, '×=6')).toBe(false);
  });

  // 80 × 0,85 = 68 ; 68 × 1,15 = 78,2
  const prix: Saisie = {
    ...commun, type: 'saisie', enonce: '80 € −15 % puis +15 %', reponse: '78,20',
    reponsesAcceptees: ['78,2', '78,20'], clavier: 'chiffres',
  };
  it('accepte les deux écritures décimales listées', () => {
    expect(corriger(prix, '78,2')).toBe(true);
    expect(corriger(prix, '78,20')).toBe(true);
    expect(corriger(prix, '78,3')).toBe(false);
  });

  // 0,25 × 48 = 12
  const produit: Saisie = {
    ...commun, type: 'saisie', enonce: '0,25 × 48', reponse: '12',
    reponsesAcceptees: ['12', '12,0'], clavier: 'chiffres',
  };
  it('accepte « 12,0 » quand il est listé', () => {
    expect(corriger(produit, '12,0')).toBe(true);
    expect(corriger(produit, '12')).toBe(true);
    expect(corriger(produit, '1,2')).toBe(false);
  });
});

describe('apostrophes droite et typographique équivalentes', () => {
  const typo: Saisie = {
    ...commun, type: 'saisie', enonce: 'Complète : Je pense ___ il vient', reponse: 'qu’il',
    reponsesAcceptees: ['qu’il'], clavier: 'lettres',
  };
  it('réponse acceptée avec ’, enfant tape \'', () => {
    expect(corriger(typo, 'qu\'il')).toBe(true);
    expect(corriger(typo, 'qu’il')).toBe(true);
    expect(corriger(typo, 'quil')).toBe(false);
  });
  it('réponse acceptée avec \', enfant tape ’', () => {
    const droite: Dictee = {
      ...commun, type: 'dictee', motDicte: 'aujourd\'hui', reponse: 'aujourd\'hui', reponsesAcceptees: ['aujourd\'hui'],
    };
    expect(corriger(droite, 'aujourd’hui')).toBe(true);
    expect(corriger(droite, 'aujourd\'hui')).toBe(true);
  });
});

describe('dictee', () => {
  const dictee: Dictee = {
    ...commun, type: 'dictee', motDicte: 'maison', reponse: 'maison', reponsesAcceptees: ['maison'],
  };
  it('juste pour le mot, avec espaces superflus', () => {
    expect(corriger(dictee, 'maison')).toBe(true);
    expect(corriger(dictee, ' maison ')).toBe(true);
  });
  it('faux pour une faute d\'orthographe', () => {
    expect(corriger(dictee, 'maizon')).toBe(false);
    expect(corriger(dictee, 'mayson')).toBe(false);
  });
});

describe('placer', () => {
  const droite = { min: 0, max: 10, pas: 0.5 };
  const sansTolerance: Placer = { ...commun, type: 'placer', droite, reponse: 3.5 };
  it('sans tolérance : exactement la valeur', () => {
    expect(corriger(sansTolerance, 3.5)).toBe(true);
    expect(corriger(sansTolerance, 3.6)).toBe(false);
  });

  const avecTolerance: Placer = { ...commun, type: 'placer', droite, reponse: 3.5, tolerance: 0.25 };
  it('avec tolérance : juste dans l\'écart, bornes comprises', () => {
    expect(corriger(avecTolerance, 3.7)).toBe(true);
    expect(corriger(avecTolerance, 3.25)).toBe(true);
    expect(corriger(avecTolerance, 3.75)).toBe(true);
  });
  it('avec tolérance : faux hors de l\'écart, des deux côtés', () => {
    expect(corriger(avecTolerance, 3.8)).toBe(false);
    expect(corriger(avecTolerance, 3.2)).toBe(false);
  });
});

describe('trous', () => {
  // 7 + 5 = 12 et 12 − 7 = 5
  const trous: Trous = {
    ...commun, type: 'trous', texte: '7 + ___ = 12 et 12 − ___ = 5',
    etiquettes: ['5', '7', '9'], reponses: ['5', '7'],
  };
  it('juste si chaque trou a sa réponse', () => {
    expect(corriger(trous, ['5', '7'])).toBe(true);
  });
  it('faux si les étiquettes sont échangées ou s\'il y a un intrus', () => {
    expect(corriger(trous, ['7', '5'])).toBe(false);
    expect(corriger(trous, ['5', '9'])).toBe(false);
  });
});

describe('corriger (texte à corriger)', () => {
  const exo: Corriger = {
    ...commun, type: 'corriger', texte: 'Les enfants joue dans la cour et mange des pommes.',
    fautes: [
      { faux: 'joue', correct: 'jouent', choix: ['joue', 'jouent'] },
      { faux: 'mange', correct: 'mangent', choix: ['mange', 'mangent'] },
    ],
  };
  it('juste si toutes les fautes sont touchées et bien corrigées', () => {
    expect(corriger(exo, [
      { faux: 'joue', correction: 'jouent' }, { faux: 'mange', correction: 'mangent' },
    ])).toBe(true);
  });
  it('juste quel que soit l\'ordre de correction', () => {
    expect(corriger(exo, [
      { faux: 'mange', correction: 'mangent' }, { faux: 'joue', correction: 'jouent' },
    ])).toBe(true);
  });
  it('faux si une faute est manquée', () => {
    expect(corriger(exo, [{ faux: 'joue', correction: 'jouent' }])).toBe(false);
    expect(corriger(exo, [])).toBe(false);
  });
  it('faux si une correction est mauvaise', () => {
    expect(corriger(exo, [
      { faux: 'joue', correction: 'joue' }, { faux: 'mange', correction: 'mangent' },
    ])).toBe(false);
  });
  it('toucher un mot juste ne coûte rien', () => {
    expect(corriger(exo, [
      { faux: 'joue', correction: 'jouent' }, { faux: 'mange', correction: 'mangent' },
      { faux: 'cour', correction: 'cour' },
    ])).toBe(true);
  });
});

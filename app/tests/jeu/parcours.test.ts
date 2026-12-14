import { describe, expect, it } from 'vitest';
import type { Exercice, Intensite } from '../../src/jeu/banque';
import { gainParcours } from '../../src/jeu/economie';
import { partieNeuve, type PartieNiveau } from '../../src/donnees/modele';
import { appliquerFinParcours, apresReponse, resultatParcours, tirerParcours } from '../../src/jeu/parcours';

type Type = 'qcm' | 'vrai-faux' | 'saisie';

function exercice(id: string, type: Type, intensite: Intensite = 'normal', statut: 'relu' | 'brouillon' = 'relu'): Exercice {
  const commun = {
    id, intensite, statut, attendu: 'attendu', source: 'programme', consigne: 'Consigne',
    indice: 'Indice', explication: 'Explication', verification: 'ok',
  };
  if (type === 'qcm') return { ...commun, type, choix: ['2', '4'], reponse: '4', enonce: '2 + 2' };
  if (type === 'vrai-faux') return { ...commun, type, reponse: true, enonce: '2 + 2 = 4' };
  return { ...commun, type, reponse: '4', reponsesAcceptees: ['4'], clavier: 'chiffres', enonce: '2 + 2' };
}

/** Banque de `n` exercices qui alternent les types listés. */
function banque(n: number, types: Type[], intensite: Intensite = 'normal'): Exercice[] {
  return Array.from({ length: n }, (_, i) => exercice(`${intensite}-${i}`, types[i % types.length], intensite));
}

/** Générateur pseudo-aléatoire à graine fixe (mulberry32). */
function graine(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ids = (liste: Exercice[]) => liste.map((e) => e.id);

describe('tirage du parcours', () => {
  it('tire au plus 10 cases, sans doublon', () => {
    const parcours = tirerParcours(banque(30, ['qcm', 'vrai-faux', 'saisie']), 'normal', [], graine(1));
    expect(parcours).toHaveLength(10);
    expect(new Set(ids(parcours)).size).toBe(10);
  });

  it('rend toutes les cases quand il y en a moins de 10', () => {
    const source = banque(6, ['qcm', 'vrai-faux']);
    const parcours = tirerParcours(source, 'normal', [], graine(2));
    expect(ids(parcours).sort()).toEqual(ids(source).sort());
  });

  it('ne tire que l\'intensité demandée', () => {
    const melange = [...banque(12, ['qcm', 'vrai-faux'], 'normal'), ...banque(12, ['qcm', 'vrai-faux'], 'bouillant'), ...banque(12, ['qcm', 'vrai-faux'], 'feu')];
    for (const intensite of ['normal', 'bouillant', 'feu'] as const) {
      const parcours = tirerParcours(melange, intensite, [], graine(3));
      expect(parcours).toHaveLength(10);
      expect(parcours.every((e) => e.intensite === intensite)).toBe(true);
    }
  });

  it('ne tire jamais un brouillon', () => {
    const relus = banque(5, ['qcm', 'vrai-faux']);
    const brouillons = Array.from({ length: 10 }, (_, i) => exercice(`brouillon-${i}`, 'qcm', 'normal', 'brouillon'));
    for (let s = 0; s < 20; s++) {
      const parcours = tirerParcours([...relus, ...brouillons], 'normal', [], graine(s));
      expect(parcours.every((e) => e.statut === 'relu')).toBe(true);
      expect(parcours).toHaveLength(5);
    }
  });

  it('une banque vide donne un parcours vide', () => {
    expect(tirerParcours([], 'normal', [], graine(4))).toEqual([]);
  });
});

describe('cases à revoir', () => {
  it('tire en premier les cases à revoir présentes dans la banque', () => {
    const source = banque(30, ['qcm', 'vrai-faux', 'saisie']);
    const aRevoir = ['normal-3', 'normal-17', 'normal-22'];
    for (let s = 0; s < 10; s++) {
      const parcours = tirerParcours(source, 'normal', aRevoir, graine(s));
      expect(parcours).toHaveLength(10);
      expect(aRevoir.every((id) => ids(parcours).includes(id))).toBe(true);
    }
  });

  it('ignore les ids qui ne sont plus dans la banque', () => {
    const source = banque(30, ['qcm', 'vrai-faux']);
    const parcours = tirerParcours(source, 'normal', ['disparu-1', 'normal-5', 'disparu-2'], graine(5));
    expect(parcours).toHaveLength(10);
    expect(ids(parcours)).toContain('normal-5');
    expect(ids(parcours).some((id) => id.startsWith('disparu'))).toBe(false);
    expect(new Set(ids(parcours)).size).toBe(10);
  });

  it('une case à revoir d\'une autre intensité n\'est pas tirée', () => {
    const source = [...banque(12, ['qcm', 'vrai-faux'], 'normal'), ...banque(12, ['qcm', 'vrai-faux'], 'bouillant')];
    const parcours = tirerParcours(source, 'normal', ['bouillant-0'], graine(6));
    expect(parcours.every((e) => e.intensite === 'normal')).toBe(true);
  });
});

describe('alternance des types', () => {
  it('jamais deux cases consécutives du même type avec trois types', () => {
    const source = banque(30, ['qcm', 'vrai-faux', 'saisie']);
    for (let s = 0; s < 30; s++) {
      const parcours = tirerParcours(source, 'normal', [], graine(s));
      for (let i = 1; i < parcours.length; i++) expect(parcours[i].type).not.toBe(parcours[i - 1].type);
    }
  });

  it('alterne avec deux types en quantité suffisante, cases à revoir comprises', () => {
    const source = banque(30, ['qcm', 'vrai-faux']);
    for (let s = 0; s < 30; s++) {
      const parcours = tirerParcours(source, 'normal', ['normal-0', 'normal-2', 'normal-4'], graine(s));
      for (let i = 1; i < parcours.length; i++) expect(parcours[i].type).not.toBe(parcours[i - 1].type);
    }
  });

  it('un seul type : pas d\'erreur, 10 cases quand même', () => {
    const parcours = tirerParcours(banque(15, ['qcm']), 'normal', [], graine(7));
    expect(parcours).toHaveLength(10);
    expect(parcours.every((e) => e.type === 'qcm')).toBe(true);
  });
});

describe('hasard injecté', () => {
  const source = banque(40, ['qcm', 'vrai-faux', 'saisie']);

  it('la même fonction de hasard redonne le même parcours', () => {
    expect(ids(tirerParcours(source, 'normal', [], graine(42)))).toEqual(ids(tirerParcours(source, 'normal', [], graine(42))));
  });

  it('des fonctions de hasard différentes donnent des suites différentes', () => {
    const suites = new Set(Array.from({ length: 10 }, (_, s) => ids(tirerParcours(source, 'normal', [], graine(s))).join(',')));
    expect(suites.size).toBeGreaterThan(1);
  });

  it('sans hasard fourni, le tirage fonctionne', () => {
    expect(tirerParcours(source, 'normal', [])).toHaveLength(10);
  });
});

describe('résultat du parcours', () => {
  it('7 bonnes sur 10 en Normal : note 14, validé', () => {
    const r = resultatParcours({ bonnes: 7, cases: 10, intensite: 'normal', dejaValide: false });
    expect(r.note).toBe(14);
    expect(r.valide).toBe(true);
  });

  it('5 bonnes sur 10 en Normal : note 10, non validé, gain de consolation du barème', () => {
    const r = resultatParcours({ bonnes: 5, cases: 10, intensite: 'normal', dejaValide: false });
    expect(r.note).toBe(10);
    expect(r.valide).toBe(false);
    expect(r.gain).toBe(0);
  });

  it('Bouillant : 17/20 ne valide pas, 18/20 valide', () => {
    expect(resultatParcours({ bonnes: 8, cases: 10, intensite: 'bouillant', dejaValide: false }).valide).toBe(false);
    expect(resultatParcours({ bonnes: 9, cases: 10, intensite: 'bouillant', dejaValide: false }).valide).toBe(true);
  });

  it('Bouillant non validé rapporte le gain du barème pour un parcours non validé', () => {
    const r = resultatParcours({ bonnes: 8, cases: 10, intensite: 'bouillant', dejaValide: false });
    expect(r.gain).toBe(gainParcours({ intensite: 'bouillant', valide: false, premiereValidation: false, note: r.note }));
    expect(r.gain).toBe(2);
  });

  it('première validation : drapeau levé et gain du barème', () => {
    const r = resultatParcours({ bonnes: 7, cases: 10, intensite: 'normal', dejaValide: false });
    expect(r.premiereValidation).toBe(true);
    expect(r.gain).toBe(10);
  });

  it('déjà validé : pas de première validation, gain réduit', () => {
    const r = resultatParcours({ bonnes: 7, cases: 10, intensite: 'normal', dejaValide: true });
    expect(r.valide).toBe(true);
    expect(r.premiereValidation).toBe(false);
    expect(r.gain).toBe(2);
  });

  it('déjà validé mais parcours raté : pas de première validation', () => {
    const r = resultatParcours({ bonnes: 3, cases: 10, intensite: 'normal', dejaValide: true });
    expect(r.valide).toBe(false);
    expect(r.premiereValidation).toBe(false);
  });

  it('10 sur 10 : note 20 et bonus', () => {
    const r = resultatParcours({ bonnes: 10, cases: 10, intensite: 'feu', dejaValide: false });
    expect(r.note).toBe(20);
    expect(r.gain).toBe(130);
  });

  it('le gain est toujours celui de gainParcours', () => {
    for (const intensite of ['normal', 'bouillant', 'feu'] as const) {
      for (const dejaValide of [false, true]) {
        for (let bonnes = 0; bonnes <= 10; bonnes++) {
          const r = resultatParcours({ bonnes, cases: 10, intensite, dejaValide });
          expect(r.gain).toBe(gainParcours({ intensite, valide: r.valide, premiereValidation: r.premiereValidation, note: r.note }));
        }
      }
    }
  });
});

describe('fin de parcours enregistrée dans la partie', () => {
  const resultat = (bonnes: number, intensite: Intensite = 'normal', dejaValide = false) =>
    resultatParcours({ bonnes, cases: 10, intensite, dejaValide });

  function partie(): PartieNiveau {
    const p = partieNeuve();
    p.cotis = 50;
    p.progression = {
      'maths-ce1': { normal: { meilleureNote: 16, valide: true, parcours: 3 }, bouillant: { meilleureNote: 8, valide: false, parcours: 1 } },
      'francais-ce1': { normal: { meilleureNote: 12, valide: true, parcours: 2 } },
    };
    p.casesARevoir = { 'maths-ce1': ['a', 'b', 'c'], 'francais-ce1': ['x'] };
    return p;
  }

  const fin = (p: PartieNiveau, r: ReturnType<typeof resultatParcours>, extra: { reussies?: string[]; aRevoir?: string[]; intensite?: Intensite } = {}) =>
    appliquerFinParcours(p, { plateauId: 'maths-ce1', intensite: extra.intensite ?? 'normal', resultat: r, reussies: extra.reussies ?? [], aRevoir: extra.aRevoir ?? [] });

  it('une note plus basse n\'écrase pas la meilleure note', () => {
    expect(fin(partie(), resultat(5)).progression['maths-ce1'].normal?.meilleureNote).toBe(16);
  });

  it('une note plus haute remplace la meilleure note', () => {
    expect(fin(partie(), resultat(9)).progression['maths-ce1'].normal?.meilleureNote).toBe(18);
  });

  it('validé puis parcours raté : reste validé', () => {
    expect(fin(partie(), resultat(2, 'normal', true)).progression['maths-ce1'].normal?.valide).toBe(true);
  });

  it('un parcours réussi valide une intensité pas encore validée', () => {
    const r = fin(partie(), resultat(10, 'bouillant'), { intensite: 'bouillant' });
    expect(r.progression['maths-ce1'].bouillant).toEqual({ meilleureNote: 20, valide: true, parcours: 2 });
  });

  it('première partie d\'une intensité : entrée créée avec 1 parcours', () => {
    const r = fin(partie(), resultat(4, 'feu'), { intensite: 'feu' });
    expect(r.progression['maths-ce1'].feu).toEqual({ meilleureNote: 8, valide: false, parcours: 1 });
  });

  it('compte un parcours de plus', () => {
    expect(fin(partie(), resultat(7)).progression['maths-ce1'].normal?.parcours).toBe(4);
  });

  it('ajoute le gain aux Cotis', () => {
    const r = resultat(7, 'normal', true);
    expect(fin(partie(), r).cotis).toBe(50 + r.gain);
  });

  it('cases à revoir : anciennes gardées, nouvelles ajoutées sans doublon, réussies retirées', () => {
    const r = fin(partie(), resultat(5), { aRevoir: ['d', 'a'], reussies: ['b'] });
    expect([...r.casesARevoir['maths-ce1']].sort()).toEqual(['a', 'c', 'd']);
  });

  it('les autres plateaux et intensités sont inchangés', () => {
    const avant = partie();
    const r = fin(avant, resultat(7), { aRevoir: ['d'] });
    expect(r.progression['francais-ce1']).toEqual(avant.progression['francais-ce1']);
    expect(r.progression['maths-ce1'].bouillant).toEqual(avant.progression['maths-ce1'].bouillant);
    expect(r.casesARevoir['francais-ce1']).toEqual(['x']);
    expect(r.achats).toEqual(avant.achats);
  });

  it('la partie d\'entrée n\'est pas modifiée', () => {
    const avant = partie();
    const copie = structuredClone(avant);
    fin(avant, resultat(10), { aRevoir: ['d'], reussies: ['a'] });
    expect(avant).toEqual(copie);
  });
});

describe('après une réponse', () => {
  it('1er échec : pas d\'explication, compteur à 1', () => {
    expect(apresReponse(0, false)).toEqual({ echecs: 1, montrerExplication: false });
  });

  it('2e échec : pas d\'explication, compteur à 2', () => {
    expect(apresReponse(1, false)).toEqual({ echecs: 2, montrerExplication: false });
  });

  it('3e échec : explication, compteur remis à 0', () => {
    expect(apresReponse(2, false)).toEqual({ echecs: 0, montrerExplication: true });
  });

  it('une réussite remet le compteur à 0 sans explication', () => {
    expect(apresReponse(0, true)).toEqual({ echecs: 0, montrerExplication: false });
    expect(apresReponse(2, true)).toEqual({ echecs: 0, montrerExplication: false });
  });
});

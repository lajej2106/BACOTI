// Échauffement en QCM, facile : maths à nombres entiers, mises en QCM par enQcm.
// Source : docs/archi/format-banques.md, règle « Échauffement : contenu ».
import { describe, expect, it } from 'vitest';
import type { Exercice, Niveau, Qcm, Saisie } from '../../src/jeu/banque';
import { corriger } from '../../src/jeu/correction';
import { codeDe, codesGenerateurs, type Eviter } from '../../src/jeu/generateurs';
import { CODES_ECHAUFFEMENT, enQcm, questionEchauffementMaths } from '../../src/jeu/generateurs/echauffement';
import { graine } from './outils';

const TIRAGES = 300;
type Fiche = 'cp' | 'cm2' | '3e';
const CLASSES: { classe: Niveau; fiche: Fiche }[] = [
  { classe: 'cp', fiche: 'cp' }, { classe: 'cm2', fiche: 'cm2' }, { classe: '3e', fiche: '3e' },
  { classe: 'cm1', fiche: 'cm2' }, { classe: '6e', fiche: 'cm2' },
];

const tout = (q: Qcm) => [q.enonce ?? '', q.consigne, q.reponse, ...q.choix];
const DECIMAL = /\d[.,]\d/;
const FRACTION = /\d\s*\/\s*\d|[½¼¾⅓⅔⅕⅖⅗⅘⅙⅛]/;

function tirer(classe: Niveau): Qcm[] {
  const hasard = graine(`echauffement/${classe}`);
  return Array.from({ length: TIRAGES }, () => questionEchauffementMaths(classe, hasard));
}

describe.each(CLASSES)('questionEchauffementMaths : $classe', ({ classe, fiche }) => {
  const questions = tirer(classe);

  it('rend toujours un QCM de 4 choix distincts contenant la réponse, jugée juste seule', () => {
    for (const q of questions) {
      expect(q.type).toBe('qcm');
      expect(q.choix).toHaveLength(4);
      expect(new Set(q.choix).size).toBe(4);
      expect(q.choix).toContain(q.reponse);
      expect(corriger(q, q.reponse)).toBe(true);
      for (const c of q.choix.filter((x) => x !== q.reponse)) expect(corriger(q, c)).toBe(false);
    }
  });

  it('n\'utilise que des codes de la liste de la fiche, tous en Normal', () => {
    const normaux = codesGenerateurs(classe, 'normal');
    for (const q of questions) {
      const code = codeDe(q);
      expect(code, q.id).toBeDefined();
      expect(CODES_ECHAUFFEMENT[fiche]).toContain(code);
      expect(normaux).toContain(code);
    }
  });

  it('facile : ni décimal ni fraction dans l\'énoncé, la réponse et les choix', () => {
    for (const q of questions) {
      for (const t of tout(q)) {
        expect(t, q.id).not.toMatch(DECIMAL);
        expect(t, q.id).not.toMatch(FRACTION);
      }
    }
  });

  if (classe === 'cp' || classe === 'cm2') {
    it('aucun nombre négatif dans les choix', () => {
      for (const q of questions) for (const c of q.choix) expect(c, q.id).not.toMatch(/^\s*[-−–]/);
    });
  }

  it('30 questions chaînées avec eviter : pas de répétition', () => {
    const hasard = graine(`chaine/${classe}`);
    const ids = new Set<string>();
    const enonces = new Set<string>();
    let code: string | undefined;
    for (let i = 0; i < 30; i++) {
      const eviter: Eviter = { code, ids };
      const q = questionEchauffementMaths(classe, hasard, eviter);
      expect(ids.has(q.id), q.id).toBe(false);
      const texte = `${q.enonce ?? ''}|${q.consigne}`;
      expect(enonces.has(texte), texte).toBe(false);
      if (code !== undefined) expect(codeDe(q)).not.toBe(code);
      ids.add(q.id);
      enonces.add(texte);
      code = codeDe(q);
    }
  });
});

describe('CODES_ECHAUFFEMENT', () => {
  it.each(['cp', 'cm2', '3e'] as Fiche[])('%s : liste non vide, sans doublon', (fiche) => {
    expect(CODES_ECHAUFFEMENT[fiche].length).toBeGreaterThan(0);
    expect(new Set(CODES_ECHAUFFEMENT[fiche]).size).toBe(CODES_ECHAUFFEMENT[fiche].length);
  });
});

describe('enQcm', () => {
  const produit: Saisie = {
    id: 'TEST-7x8', type: 'saisie', intensite: 'normal', attendu: 'tables', source: 'test',
    consigne: 'Calcule.', enonce: '7 × 8 = ?', indice: 'i', explication: 'e', verification: 'v', statut: 'relu',
    reponse: '56', reponsesAcceptees: ['56'], clavier: 'chiffres',
  };

  it('met une saisie numérique en QCM : 4 choix, la réponse dedans, distracteurs différents', () => {
    const q = enQcm(produit, graine('enqcm-saisie'));
    expect(q.type).toBe('qcm');
    expect(q.choix).toHaveLength(4);
    expect(new Set(q.choix).size).toBe(4);
    expect(q.choix).toContain('56');
    expect(q.reponse).toBe('56');
    expect(q.choix.filter((c) => c !== '56')).toHaveLength(3);
    expect(corriger(q, '56')).toBe(true);
    for (const c of q.choix.filter((x) => x !== '56')) expect(corriger(q, c)).toBe(false);
  });

  it('est déterministe pour une même graine', () => {
    expect(enQcm(produit, graine('x'))).toEqual(enQcm(produit, graine('x')));
  });

  it('laisse un QCM tel quel : mêmes choix, même réponse', () => {
    const origine: Exercice = {
      ...produit, id: 'TEST-QCM', type: 'qcm', choix: ['10', '12', '14', '16'], reponse: '12',
    } as unknown as Qcm;
    delete (origine as unknown as Record<string, unknown>).reponsesAcceptees;
    delete (origine as unknown as Record<string, unknown>).clavier;
    const q = enQcm(origine, graine('enqcm-qcm'));
    expect(q.choix).toEqual(['10', '12', '14', '16']);
    expect(q.reponse).toBe('12');
  });
});

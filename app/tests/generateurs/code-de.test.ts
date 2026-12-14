// codeDe retrouve le code du générateur depuis l'id, y compris pour les codes à tiret.
import { describe, expect, it } from 'vitest';
import { codeDe } from '../../src/jeu/generateurs';
import { INTENSITES, NIVEAUX, graine } from './outils';
import { codes, genererQuestion } from './tirages';

describe('codeDe', () => {
  for (const niveau of NIVEAUX) for (const intensite of INTENSITES) {
    it(`${niveau} / ${intensite} : rend le code de chaque générateur`, () => {
      const hasard = graine(`codeDe/${niveau}/${intensite}`);
      for (const code of codes(niveau, intensite)) {
        for (let i = 0; i < 20; i++) expect(codeDe(genererQuestion(niveau as never, intensite, hasard, code)), code).toBe(code);
      }
    });
  }
});

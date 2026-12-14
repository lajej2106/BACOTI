// Relecture : accord « l'un / l'une », singuliers, étiquettes de notion supérieure selon la classe de l'enfant,
// et non-répétition (code précédent, ids déjà posés).
import { describe, expect, it } from 'vitest';
import type { Exercice, Intensite, Niveau } from '../../src/jeu/banque';
import { NIVEAUX as ORDRE } from '../../src/donnees/modele';
import { codesGenerateurs, genererQuestion } from '../../src/jeu/generateurs';
import { INTENSITES, graine } from './outils';

const msg = (e: Exercice) => `${e.id} « ${e.enonce} »`;
const tirer = (niveau: string, intensite: Intensite, code: string, n = 200) => {
  const h = graine(`cf/${niveau}/${intensite}/${code}`);
  return Array.from({ length: n }, () => genererQuestion(niveau as Niveau, intensite, h, code));
};
const toutesIntensites = INTENSITES as readonly Intensite[];

describe('CM2 : « l\'un » / « l\'une » selon le genre de l\'objet, « places » seulement dans les achats', () => {
  const FEMININS = ['cordes', 'baguettes', 'cartes', 'places'];
  const MASCULINS = ['billets', 'badges', 'posters', 'autocollants', 'bonbons'];
  const AVEC_PRIX = [['normal', 'PB-ACHAT'], ['bouillant', 'PB2-RENDU'], ['bouillant', 'PB2-ACHAT2']] as const;

  for (const niveau of ['cm2', 'cm1', '6e']) {
    it(`${niveau} : accord du prix à l'unité`, () => {
      const vus = new Set<string>();
      for (const [intensite, code] of AVEC_PRIX) {
        for (const e of tirer(niveau, intensite, code)) {
          for (const m of e.enonce!.matchAll(/(\d+) (\p{L}+)(?: de \p{L}+)? à [\d,]+ € l'(une?)\b/gu)) {
            const genre = FEMININS.includes(m[2]) ? 'une' : MASCULINS.includes(m[2]) ? 'un' : null;
            expect(genre, `objet « ${m[2]} » hors liste : ${msg(e)}`).not.toBeNull();
            expect(m[3], `« ${m[2]} … l'${m[3]} » : ${msg(e)}`).toBe(genre);
            vus.add(`${m[2]}/${m[3]}`);
          }
          expect(/€ l'une?\b/.test(e.enonce!) || /€ l'un/.test(e.enonce!), `prix « l'un / l'une » absent : ${msg(e)}`).toBe(true);
        }
      }
      expect([...vus].some((v) => v.endsWith('/une')), 'aucun objet féminin tiré').toBe(true);
      expect([...vus].some((v) => v.endsWith('/un')), 'aucun objet masculin tiré').toBe(true);
    });

    it(`${niveau} : « places » n'apparaît que dans PB-ACHAT, PB2-RENDU, PB2-ACHAT2`, () => {
      const permis = ['PB-ACHAT', 'PB2-RENDU', 'PB2-ACHAT2'];
      for (const intensite of toutesIntensites) {
        for (const code of codesGenerateurs(niveau as Niveau, intensite)) {
          if (permis.includes(code)) continue;
          for (const e of tirer(niveau, intensite, code, 100)) {
            const t = e.enonce!.replace(/La salle a \d+ places\./g, '');
            expect(/\bplaces?\b/i.test(t), `« places » hors achat : ${msg(e)}`).toBe(false);
          }
        }
      }
    });
  }
});

describe('3e PB-PROP : singulier correct dans l\'indice et l\'énoncé', () => {
  for (const niveau of ['3e', '5e', '4e']) {
    it(`${niveau}`, () => {
      const SINGULIERS = ['cahier', 'stylo', 'place de cinéma', 'ticket de bus'];
      let prix = 0;
      for (const e of tirer(niveau, 'normal', 'PB-PROP')) {
        const tout = `${e.enonce} ${e.indice} ${Array.isArray(e.explication) ? e.explication.join(' ') : e.explication}`;
        expect(/\b(un|le|ce|d'un)\s+seul\b|\b(un|le|ce)\s+places?\b/i.test(tout), `singulier fautif : ${msg(e)} / ${e.indice}`).toBe(false);
        if (/farine/.test(e.enonce!)) { expect(e.indice, msg(e)).toMatch(/pour 1 personne/); continue; }
        prix++;
        const m = /pour 1 ([\p{L} é]+?)[.\s]*$/u.exec(e.indice);
        expect(m, `indice « pour 1 {objet} » attendu : ${e.indice}`).not.toBeNull();
        expect(SINGULIERS, e.indice).toContain(m![1].trim());
      }
      expect(prix).toBeGreaterThan(0);
    });
  }
});

describe('CP PBGROUPES : indice du partage, jamais « 1 bille »', () => {
  for (const niveau of ['cp', 'ce1', 'ce2']) {
    it(`${niveau}`, () => {
      let partages = 0;
      const FEM = /\b(1|un|une)\s+(bille|perle|image|pomme|fraise)s?\b/i;
      for (const intensite of ['normal', 'bouillant'] as const) {
        for (const e of tirer(niveau, intensite, 'PBGROUPES')) {
          const expl = Array.isArray(e.explication) ? e.explication.join(' ') : e.explication;
          for (const t of [e.enonce!, e.indice, expl]) expect(FEM.test(t), `article au singulier fautif « ${t} » (${e.id})`).toBe(false);
          if (/partage/i.test(e.enonce!)) {
            partages++;
            expect(e.indice, msg(e)).toMatch(/^Distribue les \p{L}+ un à un, chacun son tour, jusqu'à ce qu'il n'en reste plus\.$/u);
          }
        }
      }
      expect(partages).toBeGreaterThan(0);
    });
  }
});

describe('étiquettes « Notion de … » selon la classe de l\'enfant', () => {
  const rang = (c: string) => (c.toLowerCase() === '2de' ? 100 : ORDRE.indexOf(c.toLowerCase() as Niveau));
  const CAS: { niveau: string; fiche: string; cible: 'etiquette' | 'aucune-inferieure' }[] = [
    { niveau: 'cm1', fiche: 'cm2', cible: 'etiquette' },
    { niveau: '5e', fiche: '3e', cible: 'etiquette' },
    { niveau: '4e', fiche: '3e', cible: 'etiquette' },
    { niveau: 'ce1', fiche: 'cp', cible: 'aucune-inferieure' },
    { niveau: 'ce2', fiche: 'cp', cible: 'aucune-inferieure' },
    { niveau: '6e', fiche: 'cm2', cible: 'aucune-inferieure' },
  ];
  for (const { niveau, fiche, cible } of CAS) {
    for (const intensite of toutesIntensites) {
      it(`${niveau} / ${intensite} (fiche ${fiche})`, () => {
        const codes = codesGenerateurs(niveau as Niveau, intensite);
        expect(codes.length, 'aucun générateur').toBeGreaterThan(0);
        for (const code of codes) {
          for (const e of tirer(niveau, intensite, code, 60)) {
            const n = e.notionSuperieure ?? null;
            if (cible === 'etiquette') {
              expect(n, `étiquette absente : ${msg(e)}`).not.toBeNull();
              if (intensite === 'feu') expect(rang(n!), `${n} < ${fiche} : ${msg(e)}`).toBeGreaterThanOrEqual(rang(fiche));
              else expect(n!.toLowerCase(), msg(e)).toBe(fiche);
            } else if (n !== null) {
              expect(rang(n), `« Notion de ${n} » pour un élève de ${niveau} : ${msg(e)}`).toBeGreaterThan(rang(niveau));
            }
          }
        }
      });
    }
  }
});

describe('répétition : jamais deux fois le même générateur de suite, jamais un id déjà posé', () => {
  for (const niveau of ['cp', 'cm2', '3e']) {
    for (const intensite of toutesIntensites) {
      it(`${niveau} / ${intensite} : 200 appels chaînés`, () => {
        const codes = [...codesGenerateurs(niveau as Niveau, intensite)].sort((a, b) => b.length - a.length);
        const h = graine(`rep/${niveau}/${intensite}`);
        const ids = new Set<string>();
        let precedent: string | undefined;
        for (let i = 0; i < 200; i++) {
          const e = genererQuestion(niveau as Niveau, intensite, h, undefined, { code: precedent, ids });
          const code = codes.find((c) => e.id.startsWith(`ECH-${niveau.toUpperCase()}-${c}-`));
          expect(code, `id inconnu ${e.id}`).toBeDefined();
          expect(ids.has(e.id), `id déjà posé (appel ${i}) : ${e.id}`).toBe(false);
          if (codes.length > 1) expect(code, `même code deux fois de suite (appel ${i}) : ${e.id}`).not.toBe(precedent);
          ids.add(e.id);
          precedent = code;
        }
      });
    }
  }
});

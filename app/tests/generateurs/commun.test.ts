// Règles communes à tous les générateurs de l'échauffement (cp, cm2, 3e ; chaque intensité ; chaque code).
// Sources : docs/tickets/BAC-001-prd-jeu-revision/10-echauffement-generateurs.md et les trois fichiers par niveau.
import { describe, expect, it } from 'vitest';
import type { Exercice, Intensite } from '../../src/jeu/banque';
import { corriger } from '../../src/jeu/correction';
import { genererQuestion } from '../../src/jeu/generateurs';
import { INTENSITES, NIVEAUX, graine, requ, tapable, valeurReponse, type NiveauGen } from './outils';
import { codes, qcm, saisie, tirages } from './tirages';

/** Codes décrits par le PO, par niveau et intensité. Le jeu peut en avoir d'autres ; il ne peut pas en manquer. */
const CODES_PO: Record<NiveauGen, Record<Intensite, string[]>> = {
  cp: {
    normal: ['TABLES', 'DOUBLE', 'PLUSMOINS', 'COMPL', 'AJOUTK', 'AJOUT9', 'DIZMOINS', 'SOMME', 'MOITIE', 'PB1', 'PBGROUPES'],
    bouillant: ['TABLES', 'DOUBLE', 'PLUSMOINS', 'COMPL', 'DIZMOINS', 'SOMME', 'MOITIE', 'ADD3', 'CHAINE', 'PB1', 'PB2', 'PBGROUPES'],
    feu: ['MULT', 'DOUBLE', 'PLUS19', 'MOINSK', 'FOIS10', 'CENTAINES', 'PBCOMPARE'],
  },
  cm2: {
    normal: ['TABLES', 'DOUBLE', 'MOITIE', 'FRACDEC', 'FRACDEC-INV', 'FRACREL', 'FRACQ', 'DECENT', 'COMPL', 'PLUS9', 'X10', 'PRODDIZ', 'DIV48', 'X5', 'DECADD', 'DISTRIB', 'MOITDEC',
      'PB-ACHAT', 'PB-PARTAGE', 'PB-ECART1', 'PB-FOIS', 'PB-PART'],
    bouillant: ['X10', 'X10PIEGE', 'PRODDIZ', 'DIV48', 'X5', 'DECADD', 'DISTRIB', 'MOITDEC', 'COMPL', 'PLUS9', 'QUART', 'FRACQ', 'PARENTH',
      'PB2-RENDU', 'PB2-ECART', 'PB2-FOISTOTAL', 'PB2-ACHAT2', 'PB2-RESTE'],
    feu: ['X01', 'PRODDEC', 'POURC', 'ARRONDI', 'ARRONDIFRAC', 'PBF-REMISE', 'PBF-UNITE'],
  },
  '3e': {
    normal: ['REL', 'PRIO', 'FRSIMP', 'FRCALC', 'FRNB', 'PUISS', 'RAC', 'POURC', 'EQ', 'VALX', 'PB-PROP', 'PB-VIT'],
    bouillant: ['ENCH', 'FRAC2', 'FRPRIO', 'POURC2', 'SCI', 'DECOMP', 'EQ2', 'VALX2', 'RAC2', 'PB2-VIT', 'PB2-PROP'],
    feu: ['RACSIMP', 'EVOLG', 'INEQ', 'VABS', 'IDREM', 'MILIEU', 'PB3-RECIP', 'PB3-VMOY'],
  },
};

/** Type de case voulu par le PO (« mixte » : selon la forme tirée). */
const QCM_PO: Record<NiveauGen, Record<Intensite, { qcm: string[]; mixte: string[] }>> = {
  cp: { normal: { qcm: CODES_PO.cp.normal, mixte: [] }, bouillant: { qcm: [], mixte: [] }, feu: { qcm: ['PBCOMPARE'], mixte: [] } },
  cm2: {
    normal: { qcm: ['FRACDEC-INV', 'FRACREL'], mixte: [] },
    bouillant: { qcm: ['X10PIEGE', 'PRODDIZ', 'DECADD', 'MOITDEC', 'FRACQ', 'PB2-ECART', 'PB2-FOISTOTAL'], mixte: [] },
    feu: { qcm: ['ARRONDIFRAC'], mixte: [] },
  },
  '3e': {
    normal: { qcm: ['PUISS'], mixte: [] },
    bouillant: { qcm: ['FRAC2', 'SCI', 'DECOMP', 'RAC2'], mixte: ['POURC2'] },
    feu: { qcm: ['RACSIMP', 'EVOLG', 'INEQ', 'IDREM', 'MILIEU'], mixte: [] },
  },
};

const CHRONO: Record<NiveauGen, Record<Intensite, [number, number]>> = {
  cp: { normal: [20, 40], bouillant: [10, 20], feu: [6, 12] },
  cm2: { normal: [15, 30], bouillant: [7, 14], feu: [4, 8] },
  '3e': { normal: [15, 30], bouillant: [7, 14], feu: [4, 8] },
};
const NOTION_FEU: Record<NiveauGen, string> = { cp: 'CE1', cm2: '6e', '3e': '2de' };
const ID_NIVEAU: Record<NiveauGen, string> = { cp: 'CP', cm2: 'CM2', '3e': '3E' };
const estProbleme = (code: string) => code.startsWith('PB');

function textes(e: Exercice): string[] {
  const x = e as unknown as Record<string, unknown>;
  const liste: string[] = [];
  for (const cle of ['consigne', 'consigneOrale', 'enonce', 'indice', 'verification', 'reponse', 'attendu', 'source']) {
    if (typeof x[cle] === 'string') liste.push(x[cle] as string);
  }
  if (Array.isArray(x.explication)) liste.push(...(x.explication as string[])); else if (typeof x.explication === 'string') liste.push(x.explication);
  if (Array.isArray(x.choix)) liste.push(...(x.choix as string[]));
  return liste;
}

const pgcd = (a: number, b: number): number => (b ? pgcd(b, a % b) : Math.abs(a));

for (const niveau of NIVEAUX) {
  for (const intensite of INTENSITES) {
    describe(`${niveau} / ${intensite}`, () => {
      const liste = codes(niveau, intensite);

      it('liste tous les générateurs décrits par le PO, sans doublon', () => {
        expect(new Set(liste).size).toBe(liste.length);
        expect(liste).toEqual(expect.arrayContaining(CODES_PO[niveau][intensite]));
      });

      it('sans code imposé, tire seulement des générateurs de la liste, tous au moins une fois, environ 1 problème pour 4 calculs', () => {
        const hasard = graine(`libre/${niveau}/${intensite}`);
        const vus = new Map<string, number>();
        const N = 1500;
        for (let i = 0; i < N; i++) {
          const e = genererQuestion(niveau, intensite, hasard);
          const code = [...liste].sort((a, b) => b.length - a.length).find((c) => e.id.startsWith(`ECH-${ID_NIVEAU[niveau]}-${c}-`));
          expect(code, `id inconnu : ${e.id}`).toBeDefined();
          vus.set(code!, (vus.get(code!) ?? 0) + 1);
        }
        for (const c of liste) expect(vus.get(c) ?? 0, `${c} jamais tiré`).toBeGreaterThan(0);
        const problemes = liste.filter(estProbleme).reduce((s, c) => s + (vus.get(c) ?? 0), 0);
        expect(problemes / N, 'part des problèmes').toBeGreaterThan(0.1);
        expect(problemes / N, 'part des problèmes').toBeLessThan(0.3);
      });

      it('est déterministe : même graine, mêmes questions', () => {
        const a = graine('x'), b = graine('x');
        for (let i = 0; i < 30; i++) expect(genererQuestion(niveau, intensite, a)).toEqual(genererQuestion(niveau, intensite, b));
      });

      describe.each(liste)('%s', (code) => {
        let memo: Exercice[] | undefined;
        const lesTirages = () => (memo ??= tirages(niveau, intensite, code)); // un échec de tirage ne casse que le test qui le demande
        const probleme = estProbleme(code);
        const attenduQcm = QCM_PO[niveau][intensite].qcm.includes(code);
        const attenduMixte = QCM_PO[niveau][intensite].mixte.includes(code);

        it(`champs obligatoires, id ECH-${ID_NIVEAU[niveau]}-${code}-…, chrono, étiquette de notion supérieure`, () => {
          const [chronoCalcul, chronoProbleme] = CHRONO[niveau][intensite];
          for (const e of lesTirages()) {
            expect(e.id.startsWith(`ECH-${ID_NIVEAU[niveau]}-${code}-`), e.id).toBe(true);
            expect(e.intensite).toBe(intensite);
            expect(e.statut).toBe('relu');
            expect(['saisie', 'qcm']).toContain(e.type);
            for (const champ of ['attendu', 'source', 'consigne', 'enonce', 'indice', 'verification'] as const) {
              expect(typeof e[champ] === 'string' && (e[champ] as string).trim().length > 0, `${champ} vide (${e.id})`).toBe(true);
            }
            const expl = e.explication;
            expect(Array.isArray(expl) ? expl.length > 0 && expl.every((s) => s.trim()) : expl.trim().length > 0, `explication vide (${e.id})`).toBe(true);
            expect(e.chronoSecondes, e.id).toBe(probleme ? chronoProbleme : chronoCalcul);
            if (intensite === 'feu' && code !== 'PB3-VMOY') expect(e.notionSuperieure, e.id).toBe(NOTION_FEU[niveau]);
            else expect(e.notionSuperieure ?? null, e.id).toBeNull();
            for (const t of textes(e)) {
              expect(/undefined|NaN|\[object|null/.test(t), `texte cassé « ${t} » (${e.id})`).toBe(false);
              expect(/\{(?!prenom\})[^}]*\}/.test(t), `gabarit non rempli « ${t} » (${e.id})`).toBe(false);
              expect(/\s{2,}/.test(t.trim()), `espaces doublés « ${t} » (${e.id})`).toBe(false);
            }
          }
        });

        it('produit des questions variées (au moins 3 différentes sur 200 tirages)', () => {
          expect(new Set(lesTirages().map((e) => e.id)).size).toBeGreaterThanOrEqual(3);
        });

        if (niveau === 'cp') {
          it('au CP, consigneOrale présente, nombres en lettres (aucun chiffre)', () => {
            for (const e of lesTirages()) {
              expect(e.consigneOrale && e.consigneOrale.trim().length > 0, `consigneOrale absente (${e.id})`).toBe(true);
              expect(/\d/.test(e.consigneOrale!), `chiffre dans « ${e.consigneOrale} »`).toBe(false);
            }
          });
        }

        it(`type de case : ${attenduQcm ? 'qcm' : attenduMixte ? 'qcm ou saisie' : 'saisie'}`, () => {
          const types = new Set(lesTirages().map((e) => e.type));
          if (attenduQcm) expect([...types]).toEqual(['qcm']);
          else if (attenduMixte) expect(types.size).toBeGreaterThan(0);
          else expect([...types]).toEqual(['saisie']);
        });

        it('saisie : la réponse est listée, jugée juste, et toutes les écritures acceptées valent la même chose', () => {
          for (const e of lesTirages().filter((x) => x.type === 'saisie')) {
            const s = saisie(e);
            expect(s.reponsesAcceptees, e.id).toContain(s.reponse);
            expect(corriger(s, s.reponse), `${e.id} : ${s.reponse}`).toBe(true);
            expect(s.clavier, e.id).toBe(niveau === '3e' ? s.clavier : 'chiffres');
            expect(['chiffres', 'calcul'], e.id).toContain(s.clavier);
            const visee = valeurReponse(s.reponse);
            for (const a of s.reponsesAcceptees) {
              expect(corriger(s, a), `${e.id} : ${a}`).toBe(true);
              expect(a, 'espaces en trop').toBe(a.trim());
              const v = valeurReponse(a);
              if (visee && v) expect(requ(v, visee), `${e.id} : « ${a} » ne vaut pas « ${s.reponse} »`).toBe(true);
              const m = /^(?:x\s*=\s*)?[−-]?(\d+)\/(\d+)$/.exec(a);
              if (m) expect(pgcd(Number(m[1]), Number(m[2])), `fraction non irréductible « ${a} » (${e.id})`).toBe(1);
            }
            expect(s.reponsesAcceptees.some((a) => tapable(a, s.clavier)), `aucune écriture tapable au clavier « ${s.clavier} » : ${s.reponsesAcceptees.join(' | ')} (${e.id})`).toBe(true);
            // les variantes d'écriture promises par les règles communes
            if (s.reponse.includes(',')) expect(s.reponsesAcceptees, `point décimal (${e.id})`).toContain(s.reponse.replace(',', '.'));
            if (/^[−-]/.test(s.reponse.replace(/^x\s*=\s*/, ''))) {
              const nb = s.reponse.replace(/^x\s*=\s*/, '');
              expect(s.reponsesAcceptees, `signe moins U+2212 (${e.id})`).toContain(nb.replace(/^-/, '−'));
              expect(s.reponsesAcceptees, `signe moins ASCII (${e.id})`).toContain(nb.replace(/^−/, '-'));
            }
            const entier = /^\d+$/.test(s.reponse.replaceAll(' ', '')) ? Number(s.reponse.replaceAll(' ', '')) : null;
            if (entier !== null && entier >= (niveau === '3e' ? 10000 : 1000)) {
              const colle = String(entier), groupe = colle.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
              expect(s.reponsesAcceptees, `sans espace (${e.id})`).toContain(colle);
              expect(s.reponsesAcceptees, `avec espace (${e.id})`).toContain(groupe);
            }
          }
        });

        it('qcm : 4 choix distincts, la réponse en fait partie, elle seule est juste', () => {
          for (const e of lesTirages().filter((x) => x.type === 'qcm')) {
            const q = qcm(e);
            expect(q.choix, e.id).toHaveLength(4);
            expect(new Set(q.choix).size, `choix en double ${q.choix.join(' | ')} (${e.id})`).toBe(4);
            expect(q.choix, e.id).toContain(q.reponse);
            expect(corriger(q, q.reponse)).toBe(true);
            for (const c of q.choix.filter((x) => x !== q.reponse)) expect(corriger(q, c), `${c} accepté (${e.id})`).toBe(false);
            // aucune valeur en double : « 2/4 » ne peut pas accompagner « 1/2 » (sauf SCI et DECOMP, où l'erreur est dans la forme)
            if (!['SCI', 'DECOMP'].includes(code)) {
              const valeurs = q.choix.map((c) => valeurReponse(c)).filter((v) => v !== null);
              for (let i = 0; i < valeurs.length; i++) for (let j = i + 1; j < valeurs.length; j++) {
                expect(requ(valeurs[i]!, valeurs[j]!), `deux choix de même valeur : ${q.choix.join(' | ')} (${e.id})`).toBe(false);
              }
            }
          }
        });
      });
    });
  }
}

import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { validerBanque, validerIdsUniques } from './banques/validation';

const racine = join(import.meta.dirname, '..', '..');
const dossierBanques = join(racine, 'contenu', 'banques');
const dossierExemples = join(import.meta.dirname, 'banques', 'exemples');

function listerJson(dossier: string): string[] {
  if (!existsSync(dossier)) return [];
  return readdirSync(dossier, { recursive: true, encoding: 'utf8' })
    .map((p) => p.replaceAll('\\', '/'))
    .filter((p) => p.endsWith('.json') && !`/${p}`.includes('/_'));
}

const lire = (dossier: string, p: string): unknown => JSON.parse(readFileSync(join(dossier, p), 'utf8'));
const formater = (vs: { fichier: string; id: string; regle: string }[]) =>
  vs.map((v) => `${v.fichier} [${v.id}] : ${v.regle}`);

describe('banques réelles (contenu/banques)', () => {
  it('respectent le format et ont des id uniques', () => {
    const banques: { chemin: string; donnees: unknown }[] = [];
    const violations = [];
    for (const chemin of listerJson(dossierBanques)) {
      try {
        banques.push({ chemin, donnees: lire(dossierBanques, chemin) });
      } catch {
        violations.push({ fichier: chemin, id: '-', regle: 'JSON illisible' });
        continue;
      }
      violations.push(...validerBanque(banques.at(-1)!.donnees, chemin));
    }
    violations.push(...validerIdsUniques(banques));
    expect(formater(violations)).toEqual([]);
  });
});

describe('validateur : exemples valides, un par type', () => {
  const exemples = listerJson(dossierExemples);

  it('couvre les 14 types', () => {
    const types = exemples.map((e) => (lire(dossierExemples, e) as { exercices: { type: string }[] }).exercices[0]!.type);
    expect(types.sort()).toEqual(['corriger', 'dictee', 'ecouter', 'geometrie', 'lire', 'oral', 'paires', 'placer', 'qcm', 'ranger', 'saisie', 'trier', 'trous', 'vrai-faux']);
  });

  it.each(exemples)('%s est accepté', (fichier) => {
    const donnees = lire(dossierExemples, fichier) as { plateau: { niveau: string; matiere: string } };
    const chemin = `${donnees.plateau.niveau}/${donnees.plateau.matiere}/exemple.json`;
    expect(formater(validerBanque(donnees, chemin))).toEqual([]);
  });
});

describe('validateur : une violation refusée par règle', () => {
  type Ex = Record<string, unknown>;
  const exemple = (nom: string) => lire(dossierExemples, `${nom}.json`) as { plateau: Ex; exercices: Ex[] };
  const refus = (nom: string, modifier: (b: { plateau: Ex; exercices: Ex[] }, e: Ex) => void, regle: string, chemin?: string) => {
    const b = structuredClone(exemple(nom));
    modifier(b, b.exercices[0]!);
    const p = b.plateau as { niveau: string; matiere: string };
    const vs = validerBanque(b, chemin ?? `${p.niveau}/${p.matiere}/exemple.json`);
    expect(vs.map((v) => v.regle).join(' | ')).toContain(regle);
    expect(vs.every((v) => v.fichier !== '' && v.id !== '')).toBe(true);
  };

  it.each<[string, string, (b: { plateau: Ex; exercices: Ex[] }, e: Ex) => void, string]>([
    ['champ obligatoire manquant', 'qcm', (_b, e) => { delete e.indice; }, 'indice obligatoire'],
    ['intensité inconnue', 'qcm', (_b, e) => { e.intensite = 'tiede'; }, 'intensite inconnue'],
    ['type pas encore géré (camera)', 'qcm', (_b, e) => { e.type = 'camera'; }, 'type inconnu'],
    ['lire : texteALire vide', 'lire', (_b, e) => { e.texteALire = '  '; }, 'texteALire obligatoire'],
    ['lire : seuil à 0', 'lire', (_b, e) => { e.seuil = 0; }, 'seuil'],
    ['lire : seuil supérieur à 1', 'lire', (_b, e) => { e.seuil = 1.2; }, 'seuil'],
    ['lire : langue inconnue', 'lire', (_b, e) => { e.langue = 'de'; }, 'langue'],
    ['oral : langue inconnue', 'oral', (_b, e) => { e.langue = 'es'; }, 'langue'],
    ['oral : reponse hors reponsesAcceptees', 'oral', (_b, e) => { e.reponsesAcceptees = ['douze']; }, 'absente de reponsesAcceptees'],
    ['oral : reponsesAcceptees vide', 'oral', (_b, e) => { e.reponsesAcceptees = []; }, 'reponsesAcceptees'],
    ['oral : nombre sans écriture en chiffres', 'oral', (_b, e) => { e.reponse = 'douze'; e.reponsesAcceptees = ['douze', 'une douzaine']; }, 'chiffres'],
    ['statut inconnu', 'qcm', (_b, e) => { e.statut = 'publie'; }, 'statut'],
    ['relu avec source à confirmer', 'qcm', (_b, e) => { e.statut = 'relu'; e.source = 'à confirmer'; }, 'statut relu interdit'],
    ['niveau du plateau inconnu', 'qcm', (b) => { b.plateau.niveau = 'ce3'; }, 'plateau.niveau inconnu'],
    ['consigneOrale absente au CP', 'qcm', (b, e) => { b.plateau.niveau = 'cp'; delete e.consigneOrale; }, 'consigneOrale obligatoire au CP'],
    ['qcm : reponse hors choix', 'qcm', (_b, e) => { e.reponse = '9'; }, 'reponse absente de choix'],
    ['qcm : 5 choix', 'qcm', (_b, e) => { e.choix = ['1', '2', '3', '4', '5']; }, 'choix : 2 à 4'],
    ['vrai-faux : reponse non booléenne', 'vrai-faux', (_b, e) => { e.reponse = 'vrai'; }, 'true ou false'],
    ['trier : carte dans un bac inexistant', 'trier', (_b, e) => { (e.cartes as Ex[])[0]!.bac = 'Autre'; }, 'bac inexistant'],
    ['trier : un seul bac', 'trier', (_b, e) => { e.bacs = ['Pairs']; }, 'bacs : 2 à 4'],
    ['ranger : 2 éléments', 'ranger', (_b, e) => { e.ordre = ['1', '2']; }, 'ordre : 3 à 8'],
    ['paires : 2 paires', 'paires', (_b, e) => { e.paires = [['a', 'b'], ['c', 'd']]; }, 'paires : 3 à 6'],
    ['saisie : reponse hors reponsesAcceptees', 'saisie', (_b, e) => { e.reponsesAcceptees = ['2']; }, 'absente de reponsesAcceptees'],
    ['saisie : clavier inconnu', 'saisie', (_b, e) => { e.clavier = 'azerty'; }, 'clavier'],
    ['dictée : phrase au lieu d\'un mot', 'dictee', (_b, e) => { e.motDicte = 'le chat'; }, 'un seul mot'],
    ['écouter : langue inconnue', 'ecouter', (_b, e) => { e.langue = 'de'; }, 'langue'],
    ['écouter : reponse hors choix', 'ecouter', (_b, e) => { e.reponse = 'autre'; }, 'reponse absente de choix'],
    ['placer : reponse hors de la droite', 'placer', (_b, e) => { e.reponse = 50; }, 'hors de la droite'],
    ['placer : tolérance négative', 'placer', (_b, e) => { e.tolerance = -1; }, 'tolerance'],
    ['trous : nombre de ___ incohérent', 'trous', (_b, e) => { e.reponses = ['chat']; }, 'nombre de ___'],
    ['trous : reponse hors étiquettes', 'trous', (_b, e) => { e.reponses = ['chat', 'lune']; }, 'absente de etiquettes'],
    ['corriger : correct hors choix', 'corriger', (_b, e) => { (e.fautes as Ex[])[0]!.choix = ['joues', 'jouais']; }, 'correct absent de choix'],
    ['geometrie : noms de points en double', 'geometrie', (_b, e) => { ((e.figure as Ex).points as Ex[])[1]!.nom = 'A'; }, 'noms de points non uniques'],
    ['geometrie : droite cite un point inexistant', 'geometrie', (_b, e) => { (e.tache as Ex).droite = ['A', 'Z']; }, 'droite cite un point inexistant'],
    ['geometrie : par cite un point inexistant', 'geometrie', (_b, e) => { (e.tache as Ex).par = 'Z'; }, 'par cite un point inexistant'],
    ['geometrie : sorte inconnue', 'geometrie', (_b, e) => { (e.tache as Ex).sorte = 'rotation'; }, 'tache.sorte inconnue'],
    ['geometrie : bonne segment hors figure', 'geometrie', (_b, e) => { e.tache = { sorte: 'selectionner', bonne: { segment: ['B', 'C'] } }; }, 'segment inexistant'],
    ['geometrie : bonne point inexistant', 'geometrie', (_b, e) => { e.tache = { sorte: 'selectionner', bonne: { point: 'Z' } }; }, 'point inexistant'],
    ['geometrie : bonne angle sans deux segments', 'geometrie', (_b, e) => { e.tache = { sorte: 'selectionner', bonne: { angle: ['B', 'A', 'C'] } }; }, 'angle non formé'],
    ['geometrie : bons angle sans deux segments', 'geometrie', (_b, e) => { e.tache = { sorte: 'angles-droits', bons: [['B', 'A', 'C']] }; }, 'angle non formé'],
    ['geometrie : triangle angleDroitEn inexistant', 'geometrie', (_b, e) => { e.tache = { sorte: 'triangle-rectangle', angleDroitEn: 'Z' }; }, 'angleDroitEn'],
    ['paires : texte en double dans une colonne', 'paires', (_b, e) => { e.paires = [['a', '1'], ['b', '2'], ['a', '3']]; }, 'texte en double dans une colonne'],
    ['saisie : clavier inconnu (calcul, chiffres, lettres seulement)', 'saisie', (_b, e) => { e.clavier = 'azerty'; }, 'clavier'],
    ['saisie : aucune réponse tapable sur le clavier chiffres', 'saisie', (_b, e) => { e.reponse = 'un'; e.reponsesAcceptees = ['un', '1/2']; }, 'tapable'],
    ['saisie : 1/2 pas tapable sans clavier calcul', 'saisie', (_b, e) => { e.reponse = '1/2'; e.reponsesAcceptees = ['1/2']; }, 'tapable'],
    ['dictée : aucune réponse tapable sur lettres', 'dictee', (_b, e) => { e.reponse = 'chat2'; e.reponsesAcceptees = ['chat2']; }, 'tapable'],
    ['placer : reponse entre deux crans', 'placer', (_b, e) => { e.reponse = 5.5; e.tolerance = 0.2; }, 'cran'],
    ['corriger : faux avec apostrophe ou espace', 'corriger', (_b, e) => { const f = (e.fautes as Ex[])[0]!; f.faux = 'enfants joue'; }, 'sans apostrophe ni espace'],
    ['corriger : faux morceau de mot', 'corriger', (_b, e) => { e.texte = 'Il boit un verre.'; e.fautes = [{ faux: 'ver', correct: 'vert', choix: ['vert', 'verre'] }]; }, 'pas un mot entier'],
    ['corriger : faux présent deux fois dans le texte', 'corriger', (_b, e) => { e.texte = 'Il joue et elle joue.'; e.fautes = [{ faux: 'joue', correct: 'jouent', choix: ['jouent', 'joues'] }]; }, 'plusieurs fois'],
    ['corriger : deux fautes avec le même faux', 'corriger', (_b, e) => { const f = e.fautes as Ex[]; f.push({ ...f[0]! }); }, 'faux en double'],
    ['corriger : faux absent du texte', 'corriger', (_b, e) => { (e.fautes as Ex[])[0]!.faux = 'dort'; }, 'faux absent du texte'],
  ])('%s', (_nom, type, modifier, regle) => refus(type, modifier, regle));

  it('saisie : calcul accepte 1/2, tolérance de placer et cran valides', () => {
    const b = structuredClone(exemple('saisie'));
    Object.assign(b.exercices[0]!, { clavier: 'calcul', reponse: '1/2', reponsesAcceptees: ['1/2', '0,5'] });
    expect(validerBanque(b, 'cm2/maths/exemple.json')).toEqual([]);
    const p = structuredClone(exemple('placer'));
    Object.assign(p.exercices[0]!, { reponse: 5.2, tolerance: 0.2 });
    expect(validerBanque(p, 'cm2/maths/exemple.json')).toEqual([]);
  });

  it('chemin incohérent avec plateau.niveau / matiere / id', () => {
    refus('qcm', () => {}, 'dossier niveau', 'ce1/maths/exemple.json');
    refus('qcm', () => {}, 'dossier matière', 'cm2/francais/exemple.json');
    refus('qcm', () => {}, 'plateau.id devrait être', 'cm2/maths/autre.json');
  });

  it('id en double entre deux fichiers', () => {
    const a = exemple('qcm');
    const vs = validerIdsUniques([{ chemin: 'a.json', donnees: a }, { chemin: 'b.json', donnees: a }]);
    expect(vs).toHaveLength(1);
    expect(vs[0]).toMatchObject({ fichier: 'b.json', id: 'CM2-MA-EX-N-01' });
  });

  it('JSON de forme inattendue refusé', () => {
    expect(validerBanque([], 'cm2/maths/x.json')[0]!.regle).toContain('structure');
  });
});

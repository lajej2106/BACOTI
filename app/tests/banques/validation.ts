// Validateur des banques d'exercices (voir docs/archi/format-banques.md). Code de test, pas de production.

export interface Violation { fichier: string; id: string; regle: string }
type Obj = Record<string, unknown>;

const NIVEAUX = ['cp', 'ce1', 'ce2', 'cm1', 'cm2', '6e', '5e', '4e', '3e'];
const MATIERES = ['francais', 'maths', 'anglais', 'emc', 'sciences', 'histoire-geo', 'sciences-techno', 'svt', 'physique-chimie', 'technologie'];
const INTENSITES = ['normal', 'bouillant', 'feu'];
const TYPES = ['qcm', 'vrai-faux', 'trier', 'ranger', 'paires', 'saisie', 'dictee', 'ecouter', 'placer', 'trous', 'corriger'];

const estObjet = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const estTexte = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const estListeTextes = (v: unknown, min: number, max: number): v is string[] =>
  Array.isArray(v) && v.length >= min && v.length <= max && v.every(estTexte);
const nettoyer = (s: string) => s.trim().replace(/\s+/g, ' ');

/** Valide le contenu d'un fichier de banque. `chemin` : `<niveau>/<matiere>/<plateau>.json` (relatif à contenu/banques). */
export function validerBanque(donnees: unknown, chemin: string): Violation[] {
  const violations: Violation[] = [];
  let id = '-';
  const refuser = (regle: string) => violations.push({ fichier: chemin, id, regle });

  if (!estObjet(donnees) || !estObjet(donnees.plateau) || !Array.isArray(donnees.exercices)) {
    refuser('structure : attendu { plateau, exercices[] }');
    return violations;
  }
  const p = donnees.plateau;
  for (const champ of ['id', 'titre', 'niveau', 'matiere']) {
    if (!estTexte(p[champ])) refuser(`plateau.${champ} obligatoire`);
  }
  if (!estListeTextes(p.attendus, 1, 99)) refuser('plateau.attendus : liste non vide de textes');
  if (!NIVEAUX.includes(p.niveau as string)) refuser(`plateau.niveau inconnu : ${String(p.niveau)}`);
  if (!MATIERES.includes(p.matiere as string)) refuser(`plateau.matiere inconnue : ${String(p.matiere)}`);

  const [dossierNiveau, dossierMatiere, fichier] = chemin.split('/');
  const nom = (fichier ?? '').replace(/\.json$/, '');
  if (dossierNiveau !== p.niveau) refuser(`chemin : dossier niveau "${dossierNiveau}" différent de plateau.niveau`);
  if (dossierMatiere !== p.matiere) refuser(`chemin : dossier matière "${dossierMatiere}" différent de plateau.matiere`);
  if (p.id !== `${dossierNiveau}-${dossierMatiere}-${nom}`) refuser(`chemin : plateau.id devrait être "${dossierNiveau}-${dossierMatiere}-${nom}"`);

  for (const ex of donnees.exercices) {
    id = estObjet(ex) && estTexte(ex.id) ? ex.id : '?';
    if (!estObjet(ex)) { refuser('exercice : objet attendu'); continue; }
    validerExercice(ex, p.niveau as string, refuser);
  }
  return violations;
}

/** Identifiants en double sur l'ensemble des fichiers lus. */
export function validerIdsUniques(banques: { chemin: string; donnees: unknown }[]): Violation[] {
  const vus = new Map<string, string>();
  const violations: Violation[] = [];
  for (const { chemin, donnees } of banques) {
    const exercices = estObjet(donnees) && Array.isArray(donnees.exercices) ? donnees.exercices : [];
    for (const ex of exercices) {
      if (!estObjet(ex) || !estTexte(ex.id)) continue;
      const autre = vus.get(ex.id);
      if (autre) violations.push({ fichier: chemin, id: ex.id, regle: `id déjà utilisé dans ${autre}` });
      else vus.set(ex.id, chemin);
    }
  }
  return violations;
}

function validerExercice(ex: Obj, niveau: string, refuser: (regle: string) => void): void {
  for (const champ of ['id', 'attendu', 'source', 'consigne', 'indice', 'verification']) {
    if (!estTexte(ex[champ])) refuser(`${champ} obligatoire`);
  }
  if (niveau === 'cp' && !estTexte(ex.consigneOrale)) refuser('consigneOrale obligatoire au CP');
  if (!INTENSITES.includes(ex.intensite as string)) refuser(`intensite inconnue : ${String(ex.intensite)}`);
  const expl = ex.explication;
  if (!(estTexte(expl) || estListeTextes(expl, 1, 99))) refuser('explication : texte ou liste de textes');
  if (ex.chronoSecondes !== undefined && !(typeof ex.chronoSecondes === 'number' && ex.chronoSecondes > 0)) {
    refuser('chronoSecondes : nombre positif');
  }
  if (ex.statut !== 'brouillon' && ex.statut !== 'relu') refuser('statut : brouillon ou relu');
  if (ex.statut === 'relu' && ex.source === 'à confirmer') refuser('statut relu interdit avec source "à confirmer"');

  if (!TYPES.includes(ex.type as string)) { refuser(`type inconnu ou pas encore géré : ${String(ex.type)}`); return; }
  const t = ex.type as string;

  if (t === 'qcm' || t === 'ecouter') {
    if (!estListeTextes(ex.choix, 2, 4)) refuser('choix : 2 à 4 textes');
    else if (!ex.choix.includes(ex.reponse as string)) refuser('reponse absente de choix');
    if (t === 'ecouter') {
      if (!estTexte(ex.texteOral)) refuser('texteOral obligatoire');
      if (ex.langue !== 'fr' && ex.langue !== 'en') refuser('langue : fr ou en');
    }
  } else if (t === 'vrai-faux') {
    if (typeof ex.reponse !== 'boolean') refuser('reponse : true ou false');
  } else if (t === 'trier') {
    if (!estListeTextes(ex.bacs, 2, 4)) refuser('bacs : 2 à 4 noms');
    if (!Array.isArray(ex.cartes) || ex.cartes.length === 0) refuser('cartes : liste non vide');
    else {
      const bacs = Array.isArray(ex.bacs) ? ex.bacs : [];
      const textes = ex.cartes.map((c) => (estObjet(c) ? c.texte : undefined));
      for (const c of ex.cartes) {
        if (!estObjet(c) || !estTexte(c.texte) || !bacs.includes(c.bac)) refuser('carte dans un bac inexistant');
      }
      if (new Set(textes).size !== textes.length) refuser('textes de cartes non uniques');
    }
  } else if (t === 'ranger') {
    if (!estListeTextes(ex.ordre, 3, 8)) refuser('ordre : 3 à 8 textes');
  } else if (t === 'paires') {
    const ok = Array.isArray(ex.paires) && ex.paires.length >= 3 && ex.paires.length <= 6
      && ex.paires.every((x) => Array.isArray(x) && x.length === 2 && x.every(estTexte));
    if (!ok) refuser('paires : 3 à 6 paires [gauche, droite]');
  } else if (t === 'saisie' || t === 'dictee') {
    if (!estTexte(ex.reponse)) refuser('reponse obligatoire');
    if (!estListeTextes(ex.reponsesAcceptees, 1, 99)) refuser('reponsesAcceptees : liste non vide');
    else if (estTexte(ex.reponse) && !ex.reponsesAcceptees.map(nettoyer).includes(nettoyer(ex.reponse))) {
      refuser('reponse absente de reponsesAcceptees');
    }
    if (t === 'saisie' && ex.clavier !== 'chiffres' && ex.clavier !== 'lettres') refuser('clavier : chiffres ou lettres');
    if (t === 'dictee' && (!estTexte(ex.motDicte) || /\s/.test(ex.motDicte.trim()))) refuser('motDicte : un seul mot');
  } else if (t === 'placer') {
    const d = ex.droite;
    const min = estObjet(d) ? d.min : undefined;
    const max = estObjet(d) ? d.max : undefined;
    const pas = estObjet(d) ? d.pas : undefined;
    const droiteOk = typeof min === 'number' && typeof max === 'number' && typeof pas === 'number' && min < max && pas > 0;
    if (!droiteOk) refuser('droite : min < max et pas > 0');
    if (typeof ex.reponse !== 'number') refuser('reponse : nombre');
    else if (droiteOk && (ex.reponse < min || ex.reponse > max)) refuser('reponse hors de la droite');
    if (ex.tolerance !== undefined && !(typeof ex.tolerance === 'number' && ex.tolerance >= 0)) refuser('tolerance : nombre >= 0');
  } else if (t === 'trous') {
    if (!estTexte(ex.texte)) refuser('texte obligatoire');
    if (!estListeTextes(ex.etiquettes, 1, 99)) refuser('etiquettes : liste non vide');
    if (!estListeTextes(ex.reponses, 1, 99)) refuser('reponses : liste non vide');
    else {
      if (estTexte(ex.texte) && ex.texte.split('___').length - 1 !== ex.reponses.length) refuser('nombre de ___ différent du nombre de reponses');
      if (Array.isArray(ex.etiquettes) && ex.reponses.some((r) => !(ex.etiquettes as unknown[]).includes(r))) refuser('reponse absente de etiquettes');
    }
  } else if (t === 'corriger') {
    if (!estTexte(ex.texte)) refuser('texte obligatoire');
    if (!Array.isArray(ex.fautes) || ex.fautes.length === 0) refuser('fautes : liste non vide');
    else {
      const faux = ex.fautes.map((f) => (estObjet(f) ? f.faux : undefined)).filter(estTexte);
      if (new Set(faux).size !== faux.length) refuser('faux en double : un mot fautif ne peut apparaître deux fois');
      for (const f of ex.fautes) {
        if (!estObjet(f) || !estTexte(f.faux) || !estTexte(f.correct) || !estListeTextes(f.choix, 2, 99)) refuser('faute : faux, correct, choix obligatoires');
        else {
          if (!f.choix.includes(f.correct as string)) refuser('correct absent de choix');
          if (estTexte(ex.texte) && !ex.texte.includes(f.faux as string)) refuser('faux absent du texte');
        }
      }
    }
  }
}

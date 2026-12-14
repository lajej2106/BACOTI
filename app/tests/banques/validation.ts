// Validateur des banques d'exercices (voir docs/archi/format-banques.md). Code de test, pas de production.

export interface Violation { fichier: string; id: string; regle: string }
type Obj = Record<string, unknown>;

const NIVEAUX = ['cp', 'ce1', 'ce2', 'cm1', 'cm2', '6e', '5e', '4e', '3e'];
const MATIERES = ['francais', 'maths', 'anglais', 'emc', 'sciences', 'histoire-geo', 'sciences-techno', 'svt', 'physique-chimie', 'technologie'];
const INTENSITES = ['normal', 'bouillant', 'feu'];
const TYPES = ['qcm', 'vrai-faux', 'trier', 'ranger', 'paires', 'saisie', 'dictee', 'ecouter', 'placer', 'trous', 'corriger', 'geometrie', 'lire', 'oral'];

const estObjet = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const estTexte = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const estListeTextes = (v: unknown, min: number, max: number): v is string[] =>
  Array.isArray(v) && v.length >= min && v.length <= max && v.every(estTexte);
const MOTS = /[\p{L}\p{N}-]+/gu;
const CHIFFRES = '0-9,\\-';
const CLAVIERS: Record<string, RegExp> = {
  chiffres: new RegExp(`^[${CHIFFRES}]$`),
  calcul: new RegExp(`^[${CHIFFRES}/x=]$`),
  lettres: /^[a-zA-Zàâçéèêëîïôùûüÿœæ'’ -]$/,
};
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
    else {
      for (const col of [0, 1]) {
        const textes = (ex.paires as string[][]).map((x) => x[col]);
        if (new Set(textes).size !== textes.length) refuser('paires : texte en double dans une colonne');
      }
    }
  } else if (t === 'saisie' || t === 'dictee') {
    if (!estTexte(ex.reponse)) refuser('reponse obligatoire');
    if (!estListeTextes(ex.reponsesAcceptees, 1, 99)) refuser('reponsesAcceptees : liste non vide');
    else if (estTexte(ex.reponse) && !ex.reponsesAcceptees.map(nettoyer).includes(nettoyer(ex.reponse))) {
      refuser('reponse absente de reponsesAcceptees');
    }
    if (t === 'saisie' && !(ex.clavier as string in CLAVIERS)) refuser('clavier : chiffres, calcul ou lettres');
    const clavier = t === 'dictee' ? 'lettres' : (ex.clavier as string);
    if (clavier in CLAVIERS && estListeTextes(ex.reponsesAcceptees, 1, 99)
      && !ex.reponsesAcceptees.some((r) => [...r].every((c) => CLAVIERS[clavier]!.test(c)))) {
      refuser(`aucune reponsesAcceptees tapable sur le clavier ${clavier}`);
    }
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
    else if (droiteOk) {
      const tol = typeof ex.tolerance === 'number' ? ex.tolerance : 0;
      const cran = min + Math.round((ex.reponse - min) / pas) * pas;
      if (Math.abs(ex.reponse - cran) > tol + 1e-9) refuser('reponse à tolerance près d\'un cran min + k x pas');
    }
    if (ex.tolerance !== undefined && !(typeof ex.tolerance === 'number' && ex.tolerance >= 0)) refuser('tolerance : nombre >= 0');
  } else if (t === 'trous') {
    if (!estTexte(ex.texte)) refuser('texte obligatoire');
    if (!estListeTextes(ex.etiquettes, 1, 99)) refuser('etiquettes : liste non vide');
    if (!estListeTextes(ex.reponses, 1, 99)) refuser('reponses : liste non vide');
    else {
      if (estTexte(ex.texte) && ex.texte.split('___').length - 1 !== ex.reponses.length) refuser('nombre de ___ différent du nombre de reponses');
      if (Array.isArray(ex.etiquettes) && ex.reponses.some((r) => !(ex.etiquettes as unknown[]).includes(r))) refuser('reponse absente de etiquettes');
    }
  } else if (t === 'lire' || t === 'oral') {
    if (ex.langue !== undefined && ex.langue !== 'fr' && ex.langue !== 'en') refuser('langue : fr ou en');
  }
  if (t === 'lire') {
    if (!estTexte(ex.texteALire)) refuser('texteALire obligatoire');
    if (ex.seuil !== undefined && !(typeof ex.seuil === 'number' && ex.seuil > 0 && ex.seuil <= 1)) refuser('seuil : nombre dans ]0 ; 1]');
  } else if (t === 'oral') {
    if (!estTexte(ex.reponse)) refuser('reponse obligatoire');
    if (!estListeTextes(ex.reponsesAcceptees, 1, 99)) refuser('reponsesAcceptees : liste non vide');
    else if (estTexte(ex.reponse)) {
      const acceptees = ex.reponsesAcceptees.map(nettoyer);
      if (!acceptees.includes(nettoyer(ex.reponse))) refuser('reponse absente de reponsesAcceptees');
      else if (!acceptees.some((r) => /\d/.test(r)) && !(acceptees.length === 1 && !/\d/.test(ex.reponse))) {
        refuser('reponsesAcceptees : au moins une écriture en chiffres (ou un seul mot)');
      }
    }
  } else if (t === 'geometrie') {
    validerGeometrie(ex, refuser);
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
          const faux = f.faux as string;
          if (/[\s'’]/.test(faux)) refuser('faux : un seul mot, sans apostrophe ni espace');
          else if (estTexte(ex.texte)) {
            const occurrences = (ex.texte.match(MOTS) ?? []).filter((m) => m === faux).length;
            if (occurrences === 0) refuser('faux absent du texte : pas un mot entier');
            else if (occurrences > 1) refuser('faux apparaît plusieurs fois dans le texte');
          }
        }
      }
    }
  }
}

const SORTES = ['tracer', 'parallele', 'perpendiculaire', 'triangle-rectangle', 'selectionner', 'angles-droits'];

function validerGeometrie(ex: Obj, refuser: (regle: string) => void): void {
  const fig = ex.figure;
  const tache = ex.tache;
  if (!estObjet(fig) || !Array.isArray(fig.points)) { refuser('figure : points obligatoires'); return; }
  if (!(typeof fig.largeur === 'number' && fig.largeur > 0 && typeof fig.hauteur === 'number' && fig.hauteur > 0)) {
    refuser('figure : largeur et hauteur positives');
  }
  const noms = fig.points.map((p) => (estObjet(p) ? p.nom : undefined));
  if (!noms.every(estTexte) || fig.points.some((p) => !estObjet(p) || typeof p.x !== 'number' || typeof p.y !== 'number')) {
    refuser('points : nom, x, y obligatoires');
  }
  if (new Set(noms).size !== noms.length) refuser('noms de points non uniques');
  const existe = (n: unknown) => noms.includes(n);
  const segments = (Array.isArray(fig.segments) ? fig.segments : []) as unknown[][];
  for (const s of segments) {
    if (!existe(s[0]) || !existe(s[1])) refuser('segment cite un point inexistant');
  }
  const estSegment = (a: unknown, b: unknown) => segments.some((s) => (s[0] === a && s[1] === b) || (s[0] === b && s[1] === a));
  const angleFigure = (a: unknown) => Array.isArray(a) && a.length === 3 && estSegment(a[1], a[0]) && estSegment(a[1], a[2]);
  for (const a of Array.isArray(fig.anglesDroits) ? fig.anglesDroits : []) {
    if (!Array.isArray(a) || !a.every(existe)) refuser('anglesDroits cite un point inexistant');
  }

  if (!estObjet(tache) || !SORTES.includes(tache.sorte as string)) { refuser('tache.sorte inconnue'); return; }
  const sorte = tache.sorte;
  if (sorte === 'parallele' || sorte === 'perpendiculaire') {
    if (!Array.isArray(tache.droite) || tache.droite.length !== 2 || !tache.droite.every(existe)) refuser('droite cite un point inexistant');
    if (!existe(tache.par)) refuser('par cite un point inexistant');
  } else if (sorte === 'triangle-rectangle') {
    if (tache.angleDroitEn !== undefined && !existe(tache.angleDroitEn)) refuser('angleDroitEn cite un point inexistant');
  } else if (sorte === 'selectionner') {
    const b = tache.bonne;
    if (!estObjet(b)) refuser('bonne obligatoire');
    else if ('point' in b) { if (!existe(b.point)) refuser('bonne absente de la figure : point inexistant'); }
    else if ('segment' in b) {
      if (!Array.isArray(b.segment) || !estSegment(b.segment[0], b.segment[1])) refuser('bonne absente de la figure : segment inexistant');
    } else if ('angle' in b) { if (!angleFigure(b.angle)) refuser('angle non formé par deux segments de la figure'); }
    else refuser('bonne : point, segment ou angle');
  } else if (sorte === 'angles-droits') {
    if (!Array.isArray(tache.bons) || tache.bons.length === 0) refuser('bons : liste non vide');
    else if (!tache.bons.every(angleFigure)) refuser('angle non formé par deux segments de la figure');
  } else if (sorte === 'tracer') {
    const a = Array.isArray(tache.segments) ? tache.segments.length : 0;
    const c = Array.isArray(tache.cercles) ? tache.cercles.length : 0;
    if (a + c === 0) refuser('tracer : segments et / ou cercles attendus');
  }
}

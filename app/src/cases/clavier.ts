import './clavier.css';

export type TypeClavier = 'chiffres' | 'calcul' | 'lettres';

const CHIFFRES = [['7', '8', '9'], ['4', '5', '6'], ['1', '2', '3'], ['0', ',', '-']];
const TOUCHES: Record<TypeClavier, string[][]> = {
  chiffres: CHIFFRES,
  calcul: [['7', '8', '9', '/'], ['4', '5', '6', 'x'], ['1', '2', '3', '='], ['0', ',', '-']],
  lettres: [
    [...'azertyuiop'],
    [...'qsdfghjklm'],
    [...'wxcvbn'],
    [...'àâçéèêëîïôùûüÿœæ'],
    ["'", '-', ' '],
  ],
};

/** Vrai si une touche du clavier physique concerne la case : pas de zone inerte, pas de focus sur un contrôle étranger à la zone. */
export function toucheLibre(zone: HTMLElement, e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || zone.closest('[inert]')) return false;
  const cible = e.target instanceof Element ? e.target : null;
  return !cible || zone.contains(cible) || !cible.closest('button, a, input, select, textarea');
}

/** Caractères acceptés au clavier physique : exactement ceux de l'écran (majuscules comprises pour les lettres). */
function caracteresAcceptes(type: TypeClavier): Set<string> {
  const tous = TOUCHES[type].flat();
  if (type === 'lettres') tous.push(...tous.map((c) => c.toUpperCase()));
  return new Set(tous);
}

/**
 * Champ de réponse + clavier du jeu (pas celui du système, qui recouvrirait l'écran).
 * Le clavier physique est accepté aussi.
 */
export function monterClavier(zone: HTMLElement, type: TypeClavier, onValider: (valeur: string) => void): () => void {
  const acceptes = caracteresAcceptes(type);
  let valeur = '';
  let majuscule = false;
  let envoye = false;
  const lettres: { touche: HTMLButtonElement; c: string }[] = [];

  const champ = document.createElement('output');
  champ.className = 'champ-reponse';
  champ.setAttribute('aria-label', 'Ta réponse');

  const grille = document.createElement('div');
  grille.className = `clavier clavier-${type}`;
  grille.setAttribute('role', 'group');
  grille.setAttribute('aria-label', 'Clavier');

  const maj = () => {
    champ.textContent = valeur;
    champ.classList.toggle('vide', valeur === '');
    valider.disabled = valeur === '';
    if (type === 'lettres') {
      majTouche.setAttribute('aria-pressed', String(majuscule));
      for (const { touche: t, c } of lettres) t.textContent = majuscule ? c.toUpperCase() : c;
    }
  };
  const ajouter = (c: string) => { valeur += c; majuscule = false; maj(); };
  const effacer = () => { valeur = valeur.slice(0, -1); maj(); };
  const envoyer = () => { if (valeur === '' || envoye) return; envoye = true; onValider(valeur); };

  for (const rangee of TOUCHES[type]) {
    const ligne = document.createElement('div');
    ligne.className = 'clavier-rangee';
    for (const c of rangee) {
      const t = touche(c === ' ' ? 'espace' : c, c === ' ' ? 'touche touche-espace' : 'touche', () => ajouter(majuscule ? c.toUpperCase() : c));
      if (c !== ' ' && c !== "'" && c !== '-') lettres.push({ touche: t, c });
      ligne.append(t);
    }
    grille.append(ligne);
  }
  const majTouche = touche('Maj', 'touche touche-maj', () => { majuscule = !majuscule; maj(); }, 'Majuscule pour la lettre suivante');
  const actions = document.createElement('div');
  actions.className = 'clavier-rangee';
  const valider = touche('Valider', 'touche touche-valider', envoyer);
  if (type === 'lettres') actions.append(majTouche);
  actions.append(touche('Effacer', 'touche touche-effacer', effacer, 'Effacer la dernière lettre'), valider);
  grille.append(actions);

  zone.replaceChildren(champ, grille);
  maj();

  const surTouche = (e: KeyboardEvent) => {
    if (envoye || !toucheLibre(zone, e)) return;
    if (e.key === 'Backspace') { e.preventDefault(); effacer(); }
    else if (e.key === 'Enter') { e.preventDefault(); envoyer(); }
    else {
      const c = type !== 'lettres' && e.key === '.' ? ',' : e.key;
      if (acceptes.has(c)) { e.preventDefault(); ajouter(c); }
    }
  };
  document.addEventListener('keydown', surTouche);
  return () => {
    document.removeEventListener('keydown', surTouche);
    zone.replaceChildren();
  };
}

function touche(libelle: string, classe: string, action: () => void, nom?: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = classe;
  b.textContent = libelle;
  if (nom) b.setAttribute('aria-label', nom);
  b.addEventListener('click', action);
  return b;
}

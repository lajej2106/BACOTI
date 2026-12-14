import './clavier.css';

export type TypeClavier = 'chiffres' | 'lettres';

const TOUCHES: Record<TypeClavier, string[][]> = {
  chiffres: [['7', '8', '9'], ['4', '5', '6'], ['1', '2', '3'], ['0', ',', '-']],
  lettres: [
    [...'azertyuiop'],
    [...'qsdfghjklm'],
    [...'wxcvbn'],
    [...'éèêàâùûîïôçœ'],
    ["'", '-'],
  ],
};

const CARACTERES_PHYSIQUES: Record<TypeClavier, RegExp> = {
  chiffres: /^[0-9,-]$/,
  lettres: /^[a-zéèêëàâùûîïôçœ'-]$/,
};

/**
 * Champ de réponse + clavier du jeu (pas celui du système, qui recouvrirait l'écran).
 * Le clavier physique est accepté aussi.
 */
export function monterClavier(zone: HTMLElement, type: TypeClavier, onValider: (valeur: string) => void): () => void {
  let valeur = '';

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
  };
  const ajouter = (c: string) => { valeur += c; maj(); };
  const effacer = () => { valeur = valeur.slice(0, -1); maj(); };
  const envoyer = () => { if (valeur !== '') onValider(valeur); };

  for (const rangee of TOUCHES[type]) {
    const ligne = document.createElement('div');
    ligne.className = 'clavier-rangee';
    for (const c of rangee) ligne.append(touche(c, 'touche', () => ajouter(c)));
    grille.append(ligne);
  }
  const actions = document.createElement('div');
  actions.className = 'clavier-rangee';
  const valider = touche('Valider', 'touche touche-valider', envoyer);
  actions.append(touche('Effacer', 'touche touche-effacer', effacer, 'Effacer la dernière lettre'), valider);
  grille.append(actions);

  zone.replaceChildren(champ, grille);
  maj();

  const surTouche = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Backspace') { e.preventDefault(); effacer(); }
    else if (e.key === 'Enter') { e.preventDefault(); envoyer(); }
    else {
      const c = (type === 'chiffres' && e.key === '.' ? ',' : e.key).toLowerCase();
      if (CARACTERES_PHYSIQUES[type].test(c)) { e.preventDefault(); ajouter(c); }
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

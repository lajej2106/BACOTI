import './clavier.css';

/** Vrai si une touche du clavier physique concerne la case : pas de zone inerte, pas de focus sur un contrôle étranger à la zone. */
export function toucheLibre(zone: HTMLElement, e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || zone.closest('[inert]')) return false;
  const cible = e.target instanceof Element ? e.target : null;
  return !cible || zone.contains(cible) || !cible.closest('button, a, input, select, textarea');
}

/** Clavier que l'appareil ouvre : chiffres seuls, chiffres et virgule, ou complet (signe, fraction, lettres…). */
export type ModeSaisie = 'numeric' | 'decimal' | 'text';

/** Chiffres seuls si toutes les réponses sont des entiers sans signe, chiffres et virgule si ce sont des décimaux sans signe. */
export function modeSaisie(reponses: string[]): ModeSaisie {
  if (reponses.length === 0) return 'text';
  if (reponses.every((r) => /^\d+$/.test(r.trim()))) return 'numeric';
  if (reponses.every((r) => /^\d+(,\d+)?$/.test(r.trim()))) return 'decimal';
  return 'text';
}

export interface OptionsChamp {
  mode: ModeSaisie;
  /** Le point tapé devient une virgule (nombres : certains claviers n'ont que le point). */
  pointEnVirgule: boolean;
  /** Le champ prend le focus à l'affichage (le clavier de l'appareil s'ouvre si le navigateur le permet). */
  focus: boolean;
}

/**
 * Champ de réponse au clavier de l'appareil. Entrée (« OK », « Aller ») ou Valider envoient la réponse, une seule fois ;
 * rien ne part tant que le champ est vide. L'appareil ne corrige, ne complète ni ne met de majuscule (dictée).
 */
export function monterChamp(zone: HTMLElement, options: OptionsChamp, onValider: (valeur: string) => void): () => void {
  let envoye = false;
  const formulaire = document.createElement('form');
  formulaire.className = 'champ';

  const champ = document.createElement('input');
  champ.type = 'text';
  champ.className = 'champ-reponse';
  champ.inputMode = options.mode;
  champ.enterKeyHint = 'done';
  champ.autocomplete = 'off';
  champ.setAttribute('autocorrect', 'off'); // Safari : pas d'attribut DOM équivalent
  champ.autocapitalize = 'off';
  champ.spellcheck = false;
  champ.setAttribute('aria-label', 'Ta réponse');

  const valider = document.createElement('button');
  valider.type = 'submit';
  valider.className = 'btn champ-valider';
  valider.textContent = 'Valider';
  valider.disabled = true; // un bouton d'envoi inactif bloque aussi Entrée

  champ.addEventListener('input', () => {
    if (options.pointEnVirgule && champ.value.includes('.')) {
      const curseur = champ.selectionStart;
      champ.value = champ.value.replaceAll('.', ',');
      champ.setSelectionRange(curseur, curseur);
    }
    valider.disabled = champ.value.trim() === '';
  });
  formulaire.addEventListener('submit', (e) => {
    e.preventDefault();
    if (envoye || champ.value.trim() === '') return;
    envoye = true;
    onValider(champ.value);
  });

  formulaire.append(champ, valider);
  zone.replaceChildren(formulaire);
  if (options.focus) champ.focus({ preventScroll: true });
  return () => zone.replaceChildren();
}

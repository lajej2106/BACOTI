import './glisser.css';

/** Mélange une copie de la liste ; le résultat n'est jamais identique à la liste de départ (si c'est possible). */
export function melanger<T>(liste: readonly T[]): T[] {
  const copie = [...liste];
  for (let essai = 0; essai < 50; essai++) {
    for (let i = copie.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copie[i], copie[j]] = [copie[j] as T, copie[i] as T];
    }
    if (copie.some((element, i) => element !== liste[i])) break;
  }
  return copie;
}

/**
 * Rend un élément glissable au doigt ou à la souris (Pointer Events).
 * Au lâcher, `surDepot` reçoit la cible (selon `cibles`) qui se trouve sous le doigt. Un simple toucher
 * n'est pas un glissement : le clic de l'élément fonctionne normalement (alternative au toucher et au clavier).
 * Renvoie le nettoyage.
 */
export function rendreGlissable(
  element: HTMLElement,
  options: { cibles: string; surDepot(cible: HTMLElement): void },
): () => void {
  let depart: { x: number; y: number } | null = null;
  let deplace = false;

  const remettre = () => {
    element.classList.remove('glisse');
    element.style.removeProperty('--dx');
    element.style.removeProperty('--dy');
    depart = null;
    deplace = false;
  };

  const surAppui = (e: PointerEvent) => {
    if (e.button !== 0) return;
    depart = { x: e.clientX, y: e.clientY };
    element.setPointerCapture(e.pointerId);
  };

  const surMouvement = (e: PointerEvent) => {
    if (!depart) return;
    const dx = e.clientX - depart.x;
    const dy = e.clientY - depart.y;
    if (!deplace && Math.hypot(dx, dy) < 8) return;
    deplace = true;
    element.classList.add('glisse');
    element.style.setProperty('--dx', `${dx}px`);
    element.style.setProperty('--dy', `${dy}px`);
  };

  const surRelache = (e: PointerEvent) => {
    if (!depart) return;
    const avaitGlisse = deplace;
    remettre();
    if (!avaitGlisse) return;
    // Le clic qui suit un glissement ne doit pas compter comme un toucher.
    const ignorer = (clic: Event) => clic.stopImmediatePropagation();
    element.addEventListener('click', ignorer, { capture: true, once: true });
    setTimeout(() => element.removeEventListener('click', ignorer, true), 0);
    const cible = document
      .elementsFromPoint(e.clientX, e.clientY)
      .filter((sous) => sous !== element && !element.contains(sous))
      .map((sous) => sous.closest<HTMLElement>(options.cibles))
      .find((trouvee) => trouvee !== null);
    if (cible) options.surDepot(cible);
  };

  element.addEventListener('pointerdown', surAppui);
  element.addEventListener('pointermove', surMouvement);
  element.addEventListener('pointerup', surRelache);
  element.addEventListener('pointercancel', remettre);
  return () => {
    element.removeEventListener('pointerdown', surAppui);
    element.removeEventListener('pointermove', surMouvement);
    element.removeEventListener('pointerup', surRelache);
    element.removeEventListener('pointercancel', remettre);
  };
}

/** Refait l'affichage puis redonne le focus à l'élément (repéré par `data-cle`) qui l'avait, pour le clavier. */
export function garderFocus(zone: HTMLElement, rendre: () => void): void {
  const cle = document.activeElement instanceof HTMLElement && zone.contains(document.activeElement)
    ? document.activeElement.dataset.cle
    : undefined;
  rendre();
  if (cle !== undefined) zone.querySelector<HTMLElement>(`[data-cle="${CSS.escape(cle)}"]`)?.focus();
}

/** Le bouton « Valider » commun aux cases du groupe B. */
export function creerValider(onClick: () => void): HTMLButtonElement {
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'btn';
  bouton.textContent = 'Valider';
  bouton.addEventListener('click', onClick);
  return bouton;
}

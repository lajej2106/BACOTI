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

/** Un rectangle à l'écran (un `DOMRect` convient). */
export type Rectangle = { left: number; top: number; right: number; bottom: number };

const RECOUVREMENT_MIN = 0.25; // part de la carte qui doit être sur la cible : une carte qui frôle un bac n'y tombe pas

/**
 * La cible que la carte recouvre le plus ; `undefined` si aucune ne recouvre au moins `RECOUVREMENT_MIN`
 * de la surface de la carte ; à égalité, la première.
 */
export function choisirCible<T>(carte: Rectangle, cibles: readonly { cible: T; rect: Rectangle }[]): T | undefined {
  const minimum = RECOUVREMENT_MIN * (carte.right - carte.left) * (carte.bottom - carte.top);
  let choisie: T | undefined;
  let meilleure = 0;
  for (const { cible, rect } of cibles) {
    const largeur = Math.min(carte.right, rect.right) - Math.max(carte.left, rect.left);
    const hauteur = Math.min(carte.bottom, rect.bottom) - Math.max(carte.top, rect.top);
    const surface = largeur > 0 && hauteur > 0 ? largeur * hauteur : 0;
    if (surface >= minimum && surface > meilleure) {
      meilleure = surface;
      choisie = cible;
    }
  }
  return choisie;
}

const BANDE = 60; // px près de chaque bord où la zone défile toute seule
const VITESSE_MAX = 12; // px par image

/** Vitesse de défilement (px par image) quand le doigt est en `y` dans une zone qui va de `haut` à `bas`. */
export function vitesseDefilement(y: number, haut: number, bas: number): number {
  if (y < haut + BANDE) return -VITESSE_MAX * Math.min(1, (haut + BANDE - y) / BANDE);
  if (y > bas - BANDE) return VITESSE_MAX * Math.min(1, (y - bas + BANDE) / BANDE);
  return 0;
}

const SEUIL = 12; // px : en dessous, c'est un toucher, pas un glissement

/** L'ancêtre le plus proche qui défile verticalement, sinon le document. */
function zoneQuiDefile(depuis: HTMLElement): Element {
  for (let parent = depuis.parentElement; parent; parent = parent.parentElement) {
    if (['auto', 'scroll'].includes(getComputedStyle(parent).overflowY)) return parent;
  }
  return document.scrollingElement ?? document.documentElement;
}

/**
 * Rend un élément glissable au doigt ou à la souris (Pointer Events).
 * Au lâcher, `surDepot` reçoit la cible (selon `cibles`) que l'élément recouvre le plus, sauf si c'est celle
 * où il est déjà. Pendant le glissement, la cible visée porte la classe `visee`, et la zone qui défile
 * défile toute seule quand le doigt approche de son bord haut ou bas. Un simple toucher n'est pas un
 * glissement : le clic de l'élément fonctionne normalement (alternative au toucher et au clavier).
 * Renvoie le nettoyage.
 */
export function rendreGlissable(
  element: HTMLElement,
  options: { cibles: string; surDepot(cible: HTMLElement): void },
): () => void {
  let depart: { x: number; y: number } | null = null;
  let doigt = { x: 0, y: 0 };
  let deplace = false;
  let decalage = { dx: 0, dy: 0 };
  let defilement: { zone: Element; depart: number } | null = null;
  let image = 0; // requestAnimationFrame en cours
  let visee: HTMLElement | undefined;

  /** La cible que l'élément recouvre le plus, sauf celle qui le contient (là où il est déjà). */
  const chercherCible = (): HTMLElement | undefined => {
    const cibles = [...document.querySelectorAll<HTMLElement>(options.cibles)].map((cible) => {
      const rect = cible.getBoundingClientRect();
      // L'élément peut être lui-même une cible (ranger) : on prend sa place d'origine, pas sa place déplacée.
      if (cible !== element) return { cible, rect };
      const { dx, dy } = decalage;
      return { cible, rect: { left: rect.left - dx, top: rect.top - dy, right: rect.right - dx, bottom: rect.bottom - dy } };
    });
    const cible = choisirCible(element.getBoundingClientRect(), cibles);
    return cible && !cible.contains(element) ? cible : undefined;
  };

  const viser = (cible: HTMLElement | undefined) => {
    if (cible === visee) return;
    visee?.classList.remove('visee');
    cible?.classList.add('visee');
    visee = cible;
  };

  /** Place l'élément sous le doigt (en tenant compte du défilement) et met à jour la cible visée. */
  const suivre = () => {
    if (!depart || !defilement) return;
    decalage = {
      dx: doigt.x - depart.x,
      dy: doigt.y - depart.y + defilement.zone.scrollTop - defilement.depart,
    };
    element.style.setProperty('--dx', `${decalage.dx}px`);
    element.style.setProperty('--dy', `${decalage.dy}px`);
    viser(chercherCible());
  };

  const animer = () => {
    if (!defilement) return;
    const { zone } = defilement;
    const bords = zone === document.scrollingElement
      ? { top: 0, bottom: window.innerHeight }
      : zone.getBoundingClientRect();
    const vitesse = vitesseDefilement(doigt.y, Math.max(bords.top, 0), Math.min(bords.bottom, window.innerHeight));
    if (vitesse !== 0) {
      zone.scrollTop += vitesse;
      suivre();
    }
    image = requestAnimationFrame(animer);
  };

  const remettre = () => {
    cancelAnimationFrame(image);
    viser(undefined);
    element.classList.remove('glisse');
    element.style.removeProperty('--dx');
    element.style.removeProperty('--dy');
    depart = null;
    deplace = false;
    defilement = null;
    decalage = { dx: 0, dy: 0 };
  };

  const surAppui = (e: PointerEvent) => {
    if (e.button !== 0) return;
    depart = { x: e.clientX, y: e.clientY };
    element.setPointerCapture(e.pointerId);
  };

  const surMouvement = (e: PointerEvent) => {
    if (!depart) return;
    doigt = { x: e.clientX, y: e.clientY };
    if (!deplace) {
      if (Math.hypot(doigt.x - depart.x, doigt.y - depart.y) < SEUIL) return;
      deplace = true;
      element.classList.add('glisse');
      const zone = zoneQuiDefile(element);
      defilement = { zone, depart: zone.scrollTop };
      image = requestAnimationFrame(animer);
    }
    suivre();
  };

  const surRelache = () => {
    if (!depart) return;
    const avaitGlisse = deplace;
    const cible = avaitGlisse ? chercherCible() : undefined;
    remettre();
    if (!avaitGlisse) return;
    // Le clic qui suit un glissement ne doit pas compter comme un toucher.
    const ignorer = (clic: Event) => clic.stopImmediatePropagation();
    element.addEventListener('click', ignorer, { capture: true, once: true });
    setTimeout(() => element.removeEventListener('click', ignorer, true), 0);
    if (cible) options.surDepot(cible);
  };

  element.addEventListener('pointerdown', surAppui);
  element.addEventListener('pointermove', surMouvement);
  element.addEventListener('pointerup', surRelache);
  element.addEventListener('pointercancel', remettre);
  return () => {
    remettre();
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

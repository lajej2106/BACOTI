// Voix de l'appareil (synthèse vocale du navigateur). Rien ne sort de l'appareil.

export type Langue = 'fr' | 'en';

const LANGUE_VOIX: Record<Langue, string> = { fr: 'fr-FR', en: 'en-GB' };

let voixActive = true;

/** Réglage « voix de Bacoti » : coupe seulement les consignes lues, pas la lecture demandée par une case (`obligatoire`). */
export function activerVoix(on: boolean): void {
  voixActive = on;
}

export function arreter(): void {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function choisirVoix(langue: Langue): SpeechSynthesisVoice | undefined {
  const voix = window.speechSynthesis.getVoices();
  const exacte = LANGUE_VOIX[langue];
  return voix.find((v) => v.lang.replace('_', '-') === exacte)
    ?? voix.find((v) => v.lang.toLowerCase().startsWith(langue));
}

/** Vrai si l'appareil a une voix pour cette langue (la liste peut se remplir un peu après le démarrage). */
export function voixDisponible(langue: Langue): boolean {
  return 'speechSynthesis' in window && choisirVoix(langue) !== undefined;
}

/**
 * Lit le texte à voix haute ; se termine à la fin de la lecture (ou après un délai de garde).
 * Sans voix, sans API, ou voix coupée (hors `obligatoire`) : rend la main tout de suite.
 * La lecture démarre dans le même geste que l'appel (iPad) : aucune attente avant `speak`.
 */
export function parler(texte: string, langue: Langue, options: { obligatoire?: boolean } = {}): Promise<void> {
  if ((!voixActive && !options.obligatoire) || !('speechSynthesis' in window)) return Promise.resolve();
  const synthese = window.speechSynthesis;
  const listeVide = synthese.getVoices().length === 0;
  const voix = choisirVoix(langue);
  if (!listeVide && !voix) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const lecture = new SpeechSynthesisUtterance(texte);
    if (voix) lecture.voice = voix;
    lecture.lang = LANGUE_VOIX[langue];
    const fin = () => { clearTimeout(garde); resolve(); };
    const garde = setTimeout(fin, 3000 + texte.length * 120);
    lecture.onend = fin;
    lecture.onerror = fin;
    synthese.cancel();
    synthese.speak(lecture);
  });
}

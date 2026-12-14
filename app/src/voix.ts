// Voix de l'appareil (synthèse vocale du navigateur). Rien ne sort de l'appareil.

export type Langue = 'fr' | 'en';

const LANGUE_VOIX: Record<Langue, string> = { fr: 'fr-FR', en: 'en-GB' };
const ATTENTE_VOIX_MS = 1500;

let voixActive = true;

/** Réglage « voix coupée » : `activerVoix(false)` rend `parler` muet. */
export function activerVoix(on: boolean): void {
  voixActive = on;
  if (!on) arreter();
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

function attendreVoix(): Promise<void> {
  const synthese = window.speechSynthesis;
  if (synthese.getVoices().length > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const fin = () => {
      clearTimeout(minuteur);
      synthese.removeEventListener('voiceschanged', fin);
      resolve();
    };
    const minuteur = setTimeout(fin, ATTENTE_VOIX_MS);
    synthese.addEventListener('voiceschanged', fin);
  });
}

/** Lit le texte à voix haute ; se termine à la fin de la lecture. Sans voix ou voix coupée : rend la main tout de suite. */
export async function parler(texte: string, langue: Langue): Promise<void> {
  if (!voixActive || !('speechSynthesis' in window)) return;
  await attendreVoix();
  const voix = choisirVoix(langue);
  if (!voix) return;
  window.speechSynthesis.cancel();
  await new Promise<void>((resolve) => {
    const lecture = new SpeechSynthesisUtterance(texte);
    lecture.voice = voix;
    lecture.lang = LANGUE_VOIX[langue];
    lecture.onend = () => resolve();
    lecture.onerror = () => resolve();
    window.speechSynthesis.speak(lecture);
  });
}

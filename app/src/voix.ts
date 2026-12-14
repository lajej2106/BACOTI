// Voix de l'appareil (synthèse vocale du navigateur). Rien ne sort de l'appareil.

export type Langue = 'fr' | 'en';

const LANGUE_VOIX: Record<Langue, string> = { fr: 'fr-FR', en: 'en-GB' };

/** Voix de Bacoti choisie par l'enfant (écran « Voix de Bacoti ») : `''` = voix automatique. */
export interface ReglagesVoix {
  prereglage: string;
  voixFr: string;
  voixEn: string;
  hauteur: number;
  vitesse: number;
  volume: number;
}

export const LIMITES_VOIX = {
  hauteur: { min: 0, max: 2, pas: 0.05 },
  vitesse: { min: 0.5, max: 1.6, pas: 0.05 },
  volume: { min: 0.1, max: 1, pas: 0.05 },
};

/** Préréglages : le premier est la voix d'origine, sans retouche. */
export const PREREGLAGES: { id: string; nom: string; hauteur: number; vitesse: number; volume: number }[] = [
  { id: 'naturel', nom: 'Naturel', hauteur: 1, vitesse: 1, volume: 1 },
  { id: 'puce', nom: 'Bacoti la puce', hauteur: 1.5, vitesse: 1.1, volume: 1 },
  { id: 'calme', nom: 'Calme', hauteur: 0.8, vitesse: 0.85, volume: 0.9 },
  { id: 'robot', nom: 'Robot', hauteur: 0.3, vitesse: 0.7, volume: 1 },
  { id: 'presse', nom: 'Pressé', hauteur: 1.1, vitesse: 1.4, volume: 1 },
];

export function prereglage(id: string) {
  return PREREGLAGES.find((p) => p.id === id) ?? PREREGLAGES[0]!;
}

function dans(valeur: unknown, limites: { min: number; max: number }, defaut: number): number {
  return typeof valeur === 'number' && Number.isFinite(valeur) ? Math.min(limites.max, Math.max(limites.min, valeur)) : defaut;
}

/** Réglages complets : les champs absents ou abîmés (profil ancien ou importé) prennent la valeur du préréglage. */
export function completerReglagesVoix(partiel?: Partial<ReglagesVoix>): ReglagesVoix {
  const modele = prereglage(String(partiel?.prereglage));
  return {
    prereglage: modele.id,
    voixFr: typeof partiel?.voixFr === 'string' ? partiel.voixFr : '',
    voixEn: typeof partiel?.voixEn === 'string' ? partiel.voixEn : '',
    hauteur: dans(partiel?.hauteur, LIMITES_VOIX.hauteur, modele.hauteur),
    vitesse: dans(partiel?.vitesse, LIMITES_VOIX.vitesse, modele.vitesse),
    volume: dans(partiel?.volume, LIMITES_VOIX.volume, modele.volume),
  };
}

let reglage = completerReglagesVoix();

export function reglerVoix(partiel?: Partial<ReglagesVoix>): void {
  reglage = completerReglagesVoix(partiel);
}

/** Voix de l'appareil dans cette langue (fr-FR, fr-CA… ou en-GB, en-US…), sans doublon. */
export function voixDeLangue(langue: Langue): SpeechSynthesisVoice[] {
  if (!('speechSynthesis' in window)) return [];
  const vues = new Set<string>();
  return window.speechSynthesis.getVoices().filter((v) => {
    if (!v.lang.toLowerCase().startsWith(langue) || vues.has(v.voiceURI)) return false;
    vues.add(v.voiceURI);
    return true;
  });
}

let voixActive = true;

/** Réglage « voix de Bacoti » : coupe seulement les consignes lues, pas la lecture demandée par une case (`obligatoire`). */
export function activerVoix(on: boolean): void {
  voixActive = on;
}

export function arreter(): void {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

/** La voix choisie si elle est encore sur l'appareil, sinon la voix automatique. */
function choisirVoix(langue: Langue): SpeechSynthesisVoice | undefined {
  const voix = window.speechSynthesis.getVoices();
  const choisie = langue === 'fr' ? reglage.voixFr : reglage.voixEn;
  const trouvee = choisie ? voix.find((v) => v.voiceURI === choisie) : undefined;
  if (trouvee) return trouvee;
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
    lecture.lang = voix?.lang ?? LANGUE_VOIX[langue];
    lecture.pitch = reglage.hauteur;
    lecture.rate = reglage.vitesse;
    lecture.volume = reglage.volume;
    const fin = () => { clearTimeout(garde); resolve(); };
    const garde = setTimeout(fin, 3000 + texte.length * 120);
    lecture.onend = fin;
    lecture.onerror = fin;
    synthese.cancel();
    synthese.speak(lecture);
  });
}

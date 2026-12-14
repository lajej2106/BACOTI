// Écoute de la voix de l'enfant, deux moteurs (docs/archi/adr-001-pile.md § 4.4) :
// 1) la reconnaissance du navigateur (Android Chrome ; muette sur l'iPad d'après le diagnostic) ;
// 2) un enregistrement du micro, converti en WAV et envoyé à Google Cloud Speech-to-Text V1 avec la clé des réglages.
// Quand une clé existe, les deux tournent en même temps : si le navigateur ne rend rien, l'enregistrement
// part au service sans que l'enfant ait à recommencer. Le son ne reste qu'en mémoire, le temps de l'envoi ;
// rien d'autre que le son ne part (ni prénom, ni progression).

import { creerStockage } from '../donnees/stockage';
import { encoderWav } from './wav';

export type Langue = 'fr' | 'en';
export type Moteur = 'navigateur' | 'service';
export type RaisonIndisponible =
  | 'sans-micro'      // ni reconnaissance du navigateur, ni enregistrement possible sur cet appareil
  | 'sans-cle'        // pas de reconnaissance du navigateur et pas de clé dans les réglages
  | 'micro-refuse'    // l'enfant (ou l'appareil) a refusé le micro
  | 'hors-ligne'
  | 'service-refuse'  // clé fausse, API non activée, quota épuisé…
  | 'son-illisible'   // l'enregistrement n'a pas pu être décodé
  | 'annule';         // la case a disparu avant la fin
/** Transcription vide : l'enfant n'a rien dit (ou rien d'audible). */
export type ResultatEcoute = { transcription: string; moteur: Moteur } | { indisponible: RaisonIndisponible };

export interface OptionsEcoute {
  /** Clé Google des réglages ; absente : seulement la reconnaissance du navigateur. */
  cle?: string;
  /** Arrêt automatique (défaut 10 s ; le service n'accepte pas plus d'une minute). */
  secondesMax?: number;
  /** Vrai : écoute jusqu'au bouton ou à la durée max, même après une pause (lecture lente). */
  continu?: boolean;
  /** Déclenché quand l'enfant touche « J'ai fini ». */
  fini?: AbortSignal;
  /** Déclenché quand la case disparaît : tout s'arrête et rien n'est envoyé. */
  annule?: AbortSignal;
  /** `transcription` : l'enfant a fini, on attend le service. */
  surEtat?(etat: 'ecoute' | 'transcription'): void;
}

const LANGUES: Record<Langue, string> = { fr: 'fr-FR', en: 'en-GB' };
const ADRESSE_SERVICE = 'https://speech.googleapis.com/v1/speech:recognize';
const FREQUENCE = 16000;
/** Après « J'ai fini », temps laissé à la reconnaissance du navigateur pour rendre son texte. */
const GARDE_FIN_MS = 1500;
const SON_MINIMAL_S = 0.3;

/** Reconnaissance du navigateur restée muette alors que le service a entendu : on ne la réessaie plus (jusqu'au rechargement). */
let navigateurMuet = false;

interface Reconnaissance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type ConstructeurReconnaissance = new () => Reconnaissance;

function reconnaissanceDuNavigateur(): ConstructeurReconnaissance | undefined {
  const w = globalThis as unknown as { SpeechRecognition?: ConstructeurReconnaissance; webkitSpeechRecognition?: ConstructeurReconnaissance };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

function enregistrementPossible(): boolean {
  return typeof MediaRecorder !== 'undefined' && typeof OfflineAudioContext !== 'undefined'
    && typeof navigator.mediaDevices?.getUserMedia === 'function';
}

/** Vrai si un des deux moteurs peut servir (reconnaissance du navigateur, ou clé + enregistrement). */
export function ecoutePossible(cle?: string): boolean {
  return reconnaissanceDuNavigateur() !== undefined || (Boolean(cle) && enregistrementPossible());
}

/** Clé du service rangée dans les réglages du profil (absente : `undefined`). */
export function cleEnregistree(): string | undefined {
  return creerStockage(localStorage).lireProfil()?.reglages.cleTranscription?.trim() || undefined;
}

/** Écoute l'enfant et rend ce qu'il a dit, ou pourquoi c'est impossible. Ne rejette jamais. */
export async function ecouter(langue: Langue, options: OptionsEcoute = {}): Promise<ResultatEcoute> {
  const { cle, annule, surEtat } = options;
  const Reco = navigateurMuet && cle ? undefined : reconnaissanceDuNavigateur();
  const avecService = Boolean(cle) && enregistrementPossible();
  if (!Reco && !avecService) return { indisponible: enregistrementPossible() ? 'sans-cle' : 'sans-micro' };
  if (annule?.aborted) return { indisponible: 'annule' };

  // L'écoute s'arrête au bouton, à l'annulation, à la durée max, ou quand le navigateur a rendu un texte.
  const arret = new AbortController();
  const arreter = () => arret.abort();
  const minuterie = setTimeout(arreter, (options.secondesMax ?? 10) * 1000);
  options.fini?.addEventListener('abort', arreter);
  annule?.addEventListener('abort', arreter);
  arret.signal.addEventListener('abort', () => {
    clearTimeout(minuterie);
    options.fini?.removeEventListener('abort', arreter);
    annule?.removeEventListener('abort', arreter);
  });
  if (options.fini?.aborted) arreter();

  surEtat?.('ecoute');
  // Reconnaissance lancée en premier, dans le geste de l'enfant (Safari l'exige pour certaines API).
  const navigateur = Reco ? ecouterNavigateur(Reco, langue, options.continu ?? false, arret.signal) : Promise.resolve<FinNavigateur>({ texte: '' });
  const enregistrement = avecService ? enregistrer(arret.signal) : Promise.resolve(null);

  const reco = await navigateur;
  if (reco.texte || !avecService) {
    arreter(); // le son éventuellement enregistré est jeté sans être envoyé
    if (annule?.aborted) return { indisponible: 'annule' };
    if (!reco.texte && (reco.erreur === 'not-allowed' || reco.erreur === 'service-not-allowed')) return { indisponible: 'micro-refuse' };
    return { transcription: reco.texte, moteur: 'navigateur' };
  }

  const son = await enregistrement;
  if (annule?.aborted) return { indisponible: 'annule' };
  if (son === 'micro-refuse') return { indisponible: 'micro-refuse' };
  if (!son) return { transcription: '', moteur: 'navigateur' };
  surEtat?.('transcription');
  const resultat = await transcrire(son, langue, cle!, annule);
  if (Reco && 'transcription' in resultat && resultat.transcription) navigateurMuet = true;
  return resultat;
}

/** Ce que rend la reconnaissance du navigateur ; `erreur` : code d'erreur du navigateur (`not-allowed`, `no-speech`…). */
type FinNavigateur = { texte: string; erreur?: string };

/** Reconnaissance du navigateur ; se termine à sa fin naturelle, ou peu après l'arrêt demandé. */
function ecouterNavigateur(Reco: ConstructeurReconnaissance, langue: Langue, continu: boolean, arret: AbortSignal): Promise<FinNavigateur> {
  return new Promise((resolve) => {
    const reco = new Reco();
    reco.lang = LANGUES[langue];
    reco.continuous = continu;
    reco.interimResults = true; // un texte partiel vaut mieux que rien si la fin n'arrive pas
    let texte = '';
    let erreur: string | undefined;
    let garde: ReturnType<typeof setTimeout> | undefined;
    let fini = false;
    const conclure = () => {
      if (fini) return;
      fini = true;
      clearTimeout(garde);
      arret.removeEventListener('abort', surArret);
      resolve({ texte: texte.replace(/\s+/g, ' ').trim(), erreur });
    };
    const surArret = () => {
      try { reco.stop(); } catch { /* déjà arrêtée */ }
      garde = setTimeout(() => { reco.abort(); conclure(); }, GARDE_FIN_MS);
    };
    reco.onresult = (e) => { texte = Array.from(e.results, (r) => r[0]?.transcript ?? '').join(' '); };
    reco.onerror = (e) => { erreur = e.error; };
    reco.onend = conclure;
    arret.addEventListener('abort', surArret);
    try {
      reco.start();
    } catch {
      erreur = 'demarrage';
      conclure();
    }
  });
}

/** Enregistre le micro jusqu'à l'arrêt ; `null` si l'arrêt vient avant que le micro soit ouvert. */
async function enregistrer(arret: AbortSignal): Promise<Blob | 'micro-refuse' | null> {
  let flux: MediaStream;
  try {
    flux = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    return 'micro-refuse';
  }
  const couper = () => flux.getTracks().forEach((piste) => piste.stop());
  if (arret.aborted) {
    couper();
    return null;
  }
  try {
    // Format par défaut du navigateur (audio/mp4 sur l'iPad, webm/opus sur Chrome) : c'est celui qu'il sait décoder.
    const enregistreur = new MediaRecorder(flux);
    const morceaux: Blob[] = [];
    enregistreur.addEventListener('dataavailable', (e) => { if (e.data.size > 0) morceaux.push(e.data); });
    const termine = new Promise<void>((resolve) => enregistreur.addEventListener('stop', () => resolve()));
    const stopper = () => { if (enregistreur.state !== 'inactive') enregistreur.stop(); };
    enregistreur.start();
    if (arret.aborted) stopper();
    else arret.addEventListener('abort', stopper, { once: true });
    await termine;
    return morceaux.length > 0 ? new Blob(morceaux, { type: enregistreur.mimeType }) : null;
  } catch {
    return null;
  } finally {
    couper();
  }
}

/** Son du micro → mono 16 kHz → WAV → Google Speech-to-Text V1. */
async function transcrire(son: Blob, langue: Langue, cle: string, annule?: AbortSignal): Promise<ResultatEcoute> {
  if (!navigator.onLine) return { indisponible: 'hors-ligne' };
  let echantillons: Float32Array;
  let frequence: number;
  try {
    // Un contexte hors ligne à 16 kHz : decodeAudioData y rééchantillonne le son.
    const decode = await new OfflineAudioContext(1, 1, FREQUENCE).decodeAudioData(await son.arrayBuffer());
    echantillons = enMono(decode);
    frequence = decode.sampleRate;
  } catch {
    return { indisponible: 'son-illisible' };
  }
  if (echantillons.length < SON_MINIMAL_S * frequence) return { transcription: '', moteur: 'service' };

  try {
    const reponse = await fetch(ADRESSE_SERVICE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cle },
      body: JSON.stringify({
        config: { encoding: 'LINEAR16', sampleRateHertz: frequence, languageCode: LANGUES[langue] },
        audio: { content: enBase64(encoderWav(echantillons, frequence)) },
      }),
      signal: annule,
    });
    if (!reponse.ok) return { indisponible: 'service-refuse' };
    const json = (await reponse.json()) as { results?: { alternatives?: { transcript?: string }[] }[] };
    const texte = (json.results ?? []).map((r) => r.alternatives?.[0]?.transcript ?? '').join(' ');
    return { transcription: texte.replace(/\s+/g, ' ').trim(), moteur: 'service' };
  } catch {
    return { indisponible: annule?.aborted ? 'annule' : 'hors-ligne' };
  }
}

function enMono(son: AudioBuffer): Float32Array {
  if (son.numberOfChannels === 1) return son.getChannelData(0);
  const mono = new Float32Array(son.length);
  for (let c = 0; c < son.numberOfChannels; c++) {
    const canal = son.getChannelData(c);
    for (let i = 0; i < son.length; i++) mono[i] += canal[i] / son.numberOfChannels;
  }
  return mono;
}

function enBase64(octets: Uint8Array): string {
  let binaire = '';
  for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(binaire);
}

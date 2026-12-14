import './styles/base.css';
import './styles/diagnostic.css';
import { cleEnregistree, ecouter } from './ecoute/ecoute';

type Etat = 'ok' | 'non' | 'info';

const FORMATS_AUDIO = ['audio/mp4', 'audio/webm', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/wav'];

type Reconnaissance = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};

function element<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Élément manquant : ${id}`);
  return el as T;
}

function verdict(id: string, texte: string, etat: Etat = 'info'): void {
  const dd = element(id);
  dd.textContent = texte;
  dd.dataset.etat = etat;
}

function ligneFormat(nom: string, texte: string, etat: Etat): void {
  const dt = document.createElement('dt');
  dt.textContent = nom;
  const dd = document.createElement('dd');
  dd.textContent = texte;
  dd.dataset.etat = etat;
  element('formats').append(dt, dd);
}

function voixDe(prefixe: string): SpeechSynthesisVoice[] {
  return speechSynthesis
    .getVoices()
    .filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(prefixe));
}

function attendreVoix(): Promise<void> {
  return new Promise((resolve) => {
    if (speechSynthesis.getVoices().length > 0) return resolve();
    const fin = () => resolve();
    speechSynthesis.addEventListener('voiceschanged', fin, { once: true });
    setTimeout(fin, 3000);
  });
}

function parler(prefixe: string, langue: string, texte: string): void {
  speechSynthesis.cancel();
  const phrase = new SpeechSynthesisUtterance(texte);
  phrase.lang = langue;
  const voix = voixDe(prefixe)[0];
  if (voix) phrase.voice = voix;
  speechSynthesis.speak(phrase);
}

function diagnostiquerNavigateur(): void {
  verdict('ua', navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches;
  const ios = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  verdict(
    'ecran-accueil',
    `display-mode standalone : ${standalone ? 'oui' : 'non'} ; navigator.standalone : ${ios ? 'oui' : 'non'}`,
    standalone || ios ? 'ok' : 'non',
  );
}

async function diagnostiquerVoix(): Promise<void> {
  if (!('speechSynthesis' in window)) {
    verdict('voix-fr', 'speechSynthesis absent', 'non');
    verdict('voix-en', 'speechSynthesis absent', 'non');
    return;
  }
  await attendreVoix();
  const decrire = (voix: SpeechSynthesisVoice[], attendu: string) =>
    voix.length > 0
      ? { texte: `${voix.length} voix, par exemple ${voix[0]?.name} (${voix[0]?.lang})`, etat: 'ok' as Etat }
      : { texte: `aucune voix ${attendu}`, etat: 'non' as Etat };
  const fr = decrire(voixDe('fr'), 'fr-*');
  const en = decrire(voixDe('en-gb'), 'en-GB');
  verdict('voix-fr', fr.texte, fr.etat);
  verdict('voix-en', en.texte, en.etat);
  element('ecouter-fr').addEventListener('click', () => parler('fr', 'fr-FR', 'Bonjour, je suis Bacoti.'));
  element('ecouter-en').addEventListener('click', () => parler('en-gb', 'en-GB', 'Hello, I am Bacoti.'));
}

async function diagnostiquerStockage(): Promise<void> {
  if (!navigator.storage) {
    verdict('stockage-persist', 'navigator.storage absent', 'non');
    verdict('stockage-estimation', 'navigator.storage absent', 'non');
    return;
  }
  const accorde = await navigator.storage.persist();
  verdict('stockage-persist', accorde ? 'accordé' : 'refusé (les données peuvent être effacées)', accorde ? 'ok' : 'non');
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  const mo = (octets: number) => `${(octets / 1024 / 1024).toFixed(1)} Mo`;
  verdict('stockage-estimation', `${mo(usage)} utilisés sur ${mo(quota)}`, 'info');
}

function diagnostiquerReconnaissance(): void {
  const fenetre = window as unknown as {
    SpeechRecognition?: new () => Reconnaissance;
    webkitSpeechRecognition?: new () => Reconnaissance;
  };
  const Constructeur = fenetre.SpeechRecognition ?? fenetre.webkitSpeechRecognition;
  const bouton = element<HTMLButtonElement>('reco-bouton');
  if (!Constructeur) {
    verdict('reco-present', 'absente', 'non');
    verdict('reco-essai', 'impossible', 'non');
    bouton.disabled = true;
    return;
  }
  verdict('reco-present', fenetre.SpeechRecognition ? 'SpeechRecognition' : 'webkitSpeechRecognition', 'ok');
  verdict('reco-essai', 'pas encore essayée');
  bouton.addEventListener('click', () => {
    const reco = new Constructeur();
    reco.lang = 'fr-FR';
    reco.interimResults = false;
    let fini = false;
    const conclure = (texte: string, etat: Etat) => {
      if (fini) return;
      fini = true;
      clearTimeout(delai);
      bouton.disabled = false;
      verdict('reco-essai', texte, etat);
    };
    const delai = setTimeout(() => {
      reco.stop();
      conclure('aucun résultat après 8 s', 'non');
    }, 8000);
    reco.onresult = (e) => {
      const texte = e.results[0]?.[0]?.transcript ?? '';
      conclure(`texte reconnu : « ${texte} »`, 'ok');
    };
    reco.onerror = (e) => conclure(`erreur : ${e.error}`, 'non');
    reco.onend = () => conclure('terminé sans résultat', 'non');
    bouton.disabled = true;
    verdict('reco-essai', 'dis « bonjour »…');
    try {
      reco.start();
    } catch (erreur) {
      conclure(`erreur au démarrage : ${String(erreur)}`, 'non');
    }
  });
}

function diagnostiquerEnregistrement(): void {
  const bouton = element<HTMLButtonElement>('rec-bouton');
  if (typeof MediaRecorder === 'undefined') {
    verdict('rec-present', 'absent', 'non');
    verdict('rec-essai', 'impossible', 'non');
    bouton.disabled = true;
    return;
  }
  verdict('rec-present', 'présent', 'ok');
  for (const format of FORMATS_AUDIO) {
    const accepte = MediaRecorder.isTypeSupported(format);
    ligneFormat(format, accepte ? 'accepté' : 'refusé', accepte ? 'ok' : 'non');
  }
  verdict('rec-essai', 'pas encore essayé');
  const lecteur = element<HTMLAudioElement>('rec-lecteur');
  bouton.addEventListener('click', async () => {
    bouton.disabled = true;
    try {
      verdict('rec-essai', 'parle pendant 3 s…');
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const format = FORMATS_AUDIO.find((f) => MediaRecorder.isTypeSupported(f));
      const enregistreur = new MediaRecorder(flux, format ? { mimeType: format } : undefined);
      const morceaux: Blob[] = [];
      enregistreur.addEventListener('dataavailable', (e) => morceaux.push(e.data));
      const termine = new Promise<void>((resolve) => enregistreur.addEventListener('stop', () => resolve()));
      enregistreur.start();
      setTimeout(() => enregistreur.stop(), 3000);
      await termine;
      flux.getTracks().forEach((piste) => piste.stop());
      const son = new Blob(morceaux, { type: enregistreur.mimeType });
      if (lecteur.src) URL.revokeObjectURL(lecteur.src);
      lecteur.src = URL.createObjectURL(son);
      lecteur.hidden = false;
      verdict('rec-essai', `enregistré : ${son.size} octets, ${enregistreur.mimeType || 'format inconnu'}`, son.size > 0 ? 'ok' : 'non');
      await lecteur.play().catch(() => verdict('rec-essai', `enregistré (${son.size} octets) ; touche lecture pour réécouter`, 'ok'));
    } catch (erreur) {
      verdict('rec-essai', `erreur : ${String(erreur)}`, 'non');
    } finally {
      bouton.disabled = false;
    }
  });
}

/** Les deux moteurs du jeu, comme dans une case micro : 6 s pour dire une phrase. */
function diagnostiquerReconnaissanceComplete(): void {
  const cle = cleEnregistree();
  verdict('complet-cle', cle ? 'présente' : 'absente (seule la reconnaissance du navigateur sera essayée)', cle ? 'ok' : 'info');
  verdict('complet-essai', 'pas encore essayé');
  verdict('complet-moteur', '—');
  const bouton = element<HTMLButtonElement>('complet-bouton');
  bouton.addEventListener('click', async () => {
    bouton.disabled = true;
    verdict('complet-essai', 'dis « le chat dort sur le lit » (6 s)…');
    verdict('complet-moteur', '—');
    const resultat = await ecouter('fr', {
      cle, secondesMax: 6, continu: true,
      surEtat: (etat) => { if (etat === 'transcription') verdict('complet-essai', 'envoi au service…'); },
    });
    if ('indisponible' in resultat) {
      verdict('complet-essai', `indisponible : ${resultat.indisponible}`, 'non');
    } else {
      const texte = resultat.transcription ? `texte reconnu : « ${resultat.transcription} »` : 'rien entendu';
      verdict('complet-essai', texte, resultat.transcription ? 'ok' : 'non');
      verdict('complet-moteur', resultat.moteur === 'navigateur' ? 'reconnaissance du navigateur' : 'service Google (enregistrement)', 'info');
    }
    bouton.disabled = false;
  });
}

function rapport(): string {
  const prefixes: Record<Etat, string> = { ok: 'OK', non: 'NON', info: '--' };
  const lignes: string[] = [`Diagnostic BACOTI du ${new Date().toISOString()}`];
  document.querySelectorAll('section').forEach((section) => {
    lignes.push('', section.querySelector('h2')?.textContent ?? '');
    section.querySelectorAll('dt').forEach((dt) => {
      const dd = dt.nextElementSibling as HTMLElement | null;
      const etat = (dd?.dataset.etat as Etat | undefined) ?? 'info';
      lignes.push(`[${prefixes[etat]}] ${dt.textContent} : ${dd?.textContent ?? ''}`);
    });
  });
  return lignes.join('\n');
}

function brancherCopie(): void {
  element('copier').addEventListener('click', async () => {
    const texte = rapport();
    const zone = element<HTMLTextAreaElement>('rapport');
    try {
      await navigator.clipboard.writeText(texte);
      element('copie-etat').textContent = 'Rapport copié.';
    } catch {
      zone.value = texte;
      zone.hidden = false;
      zone.select();
      element('copie-etat').textContent = 'Copie impossible : sélectionne le texte ci-dessous et copie-le à la main.';
    }
  });
}

diagnostiquerNavigateur();
diagnostiquerReconnaissance();
diagnostiquerEnregistrement();
diagnostiquerReconnaissanceComplete();
brancherCopie();
void diagnostiquerVoix();
void diagnostiquerStockage();

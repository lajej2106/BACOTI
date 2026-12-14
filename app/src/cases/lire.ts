import './lire.css';
import { cleEnregistree, ecouter, ecoutePossible, type Langue, type RaisonIndisponible } from '../ecoute/ecoute';
import type { Lire, ReponsesParType } from '../jeu/banque';

const MESSAGES: Record<Exclude<RaisonIndisponible, 'annule'>, string> = {
  'sans-micro': 'Le micro ne marche pas sur cet appareil.',
  'sans-cle': 'Le micro ne marche pas sur cet appareil.',
  'micro-refuse': 'Le micro n’est pas autorisé.',
  'hors-ligne': 'Pas de réseau : je ne peux pas écouter.',
  'service-refuse': 'Le service d’écoute ne répond pas : demande à un adulte de regarder les réglages.',
  'son-illisible': 'Je n’ai pas réussi à écouter. Réessaie !',
};

/** Dernière phrase entendue : la case est réaffichée aussitôt après une erreur, la phrase y reste visible. */
let entendu: { id: string; texte: string; quand: number } | null = null;
const REAFFICHAGE_MS = 3000;

/**
 * Gros bouton micro + état visible + phrase entendue. Ne rend la main (`surTexte`) que si quelque chose a été entendu ;
 * `surEchec` : micro indisponible, refusé, hors ligne, service refusé, ou rien entendu (jamais après une réponse entendue).
 * Renvoie le nettoyage (coupe le micro, rien n'est envoyé).
 */
export function monterMicro(zone: HTMLElement, reglage: {
  id: string; libelle: string; langue: Langue; continu: boolean; secondesMax: number; aide: string; surTexte(texte: string): void; surEchec?(): void;
}): () => void {
  const cle = cleEnregistree();
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'btn-micro';
  const etat = document.createElement('p');
  etat.className = 'micro-etat';
  etat.setAttribute('role', 'status');
  zone.replaceChildren(bouton, etat);

  let fini: AbortController | null = null;
  const annule = new AbortController();
  const repos = (message: string) => {
    fini = null;
    bouton.disabled = false;
    bouton.classList.remove('ecoute');
    bouton.textContent = `🎤 ${reglage.libelle}`;
    etat.textContent = message;
  };

  if (!ecoutePossible(cle)) {
    bouton.hidden = true;
    etat.textContent = `${MESSAGES['sans-micro']} ${reglage.aide}`;
    reglage.surEchec?.();
    return () => zone.replaceChildren();
  }
  const deja = entendu?.id === reglage.id && Date.now() - entendu.quand < REAFFICHAGE_MS ? entendu.texte : '';
  repos(deja ? `J’ai entendu : « ${deja} »` : '');

  bouton.addEventListener('click', async () => {
    if (fini) {
      fini.abort(); // « J'ai fini »
      return;
    }
    fini = new AbortController();
    bouton.classList.add('ecoute');
    bouton.textContent = '✋ J’ai fini';
    etat.textContent = 'Je t’écoute…';
    const resultat = await ecouter(reglage.langue, {
      cle, continu: reglage.continu, secondesMax: reglage.secondesMax, fini: fini.signal, annule: annule.signal,
      surEtat: (e) => {
        if (e !== 'transcription') return;
        bouton.disabled = true;
        etat.textContent = 'J’écoute ce que tu as dit…';
      },
    });
    if (annule.signal.aborted) return;
    if ('indisponible' in resultat) {
      if (resultat.indisponible === 'annule') return;
      repos(`${MESSAGES[resultat.indisponible]} ${reglage.aide}`);
      reglage.surEchec?.();
      return;
    }
    if (!resultat.transcription) {
      repos('Je n’ai rien entendu. Réessaie !');
      reglage.surEchec?.();
      return;
    }
    entendu = { id: reglage.id, texte: resultat.transcription, quand: Date.now() };
    repos(`J’ai entendu : « ${resultat.transcription} »`);
    reglage.surTexte(resultat.transcription);
  });

  return () => {
    annule.abort();
    zone.replaceChildren();
  };
}

export function afficher(zone: HTMLElement, exercice: Lire, options: { onReponse(reponse: ReponsesParType['lire']): void }): () => void {
  const langue = exercice.langue ?? 'fr';
  const texte = document.createElement('p');
  texte.className = 'lire-texte';
  texte.lang = langue;
  texte.textContent = exercice.texteALire;
  const micro = document.createElement('div');
  micro.className = 'micro';
  const declare = document.createElement('button');
  declare.type = 'button';
  declare.className = 'btn btn-sec lire-declare';
  declare.textContent = 'Je l’ai lu';
  declare.hidden = true; // alternative montrée seulement quand le micro n'a pas pu servir
  declare.addEventListener('click', () => options.onReponse({ declare: true }));
  zone.replaceChildren(texte, micro, declare);

  const nettoyerMicro = monterMicro(micro, {
    id: exercice.id, libelle: 'Je lis', langue, continu: true, secondesMax: 20,
    aide: 'Lis à voix haute et touche « Je l’ai lu ».',
    surTexte: (transcription) => {
      declare.hidden = true; // une lecture entendue, même fausse, se réessaie au micro
      options.onReponse({ transcription });
    },
    surEchec: () => { declare.hidden = false; },
  });

  return () => {
    nettoyerMicro();
    zone.replaceChildren();
  };
}

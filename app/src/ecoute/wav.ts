// Fichier WAV PCM 16 bits mono, écrit à la main (aucune bibliothèque) : le format que le service de
// transcription accepte (LINEAR16), alors que l'iPad n'enregistre qu'en mp4.

const ENTETE = 44;

/** Échantillons entre -1 et 1 (au-delà : écrêtés) → fichier WAV complet, en-tête compris. */
export function encoderWav(echantillons: Float32Array, frequence: number): Uint8Array {
  const tailleDonnees = echantillons.length * 2;
  const octets = new Uint8Array(ENTETE + tailleDonnees);
  const vue = new DataView(octets.buffer);
  const texte = (position: number, valeur: string) => {
    for (let i = 0; i < valeur.length; i++) vue.setUint8(position + i, valeur.charCodeAt(i));
  };

  texte(0, 'RIFF');
  vue.setUint32(4, ENTETE - 8 + tailleDonnees, true);
  texte(8, 'WAVE');
  texte(12, 'fmt ');
  vue.setUint32(16, 16, true);            // taille du bloc fmt
  vue.setUint16(20, 1, true);             // PCM
  vue.setUint16(22, 1, true);             // mono
  vue.setUint32(24, frequence, true);
  vue.setUint32(28, frequence * 2, true); // octets par seconde
  vue.setUint16(32, 2, true);             // octets par échantillon
  vue.setUint16(34, 16, true);            // bits par échantillon
  texte(36, 'data');
  vue.setUint32(40, tailleDonnees, true);

  for (let i = 0; i < echantillons.length; i++) {
    const s = Math.max(-1, Math.min(1, echantillons[i] || 0)); // NaN → silence
    vue.setInt16(ENTETE + i * 2, Math.round(s * 32767), true);
  }
  return octets;
}

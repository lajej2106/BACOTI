// Voix de Bacoti : voix de l'appareil, préréglages, hauteur, vitesse, volume. Rangé dans le profil (`reglages.voixBacoti`).
import './reglages.css';
import './voix-bacoti.css';
import type { Ecran } from '../app';
import { dessinerBacoti, type ExpressionId } from '../bacoti/bacoti';
import {
  LIMITES_VOIX, PREREGLAGES, completerReglagesVoix, parler, prereglage, reglerVoix, voixDeLangue, voixDisponible,
  type Langue, type ReglagesVoix,
} from '../voix';
import { bouton, el, enTete } from './festival';

const PHRASE_ESSAI: Record<Langue, string> = { fr: 'Salut, c’est Bacoti ! On joue ?', en: 'Hello, I am Bacoti!' };
const EXPRESSION_TUILE: Record<string, ExpressionId> = { naturel: 'X02', puce: 'X01', calme: 'X05', robot: 'X04', presse: 'X06' };
const CURSEURS = [
  { cle: 'hauteur', libelle: 'Hauteur (grave, aiguë)' },
  { cle: 'vitesse', libelle: 'Vitesse (lente, rapide)' },
  { cle: 'volume', libelle: 'Volume (bas, fort)' },
] as const;
const AIDE_VOIX = 'D’autres voix se téléchargent dans Réglages de l’iPad › Accessibilité › Contenu énoncé › Voix.';

const pourcent = (valeur: number) => `${Math.round(valeur * 100)} %`;

export const ecran: Ecran = (zone, contexte) => {
  const profil = contexte.stockage.lireProfil();
  if (!profil) {
    contexte.naviguer('titre');
    return () => {};
  }
  let courant = completerReglagesVoix(profil.reglages.voixBacoti);

  const enregistrer = (modif: Partial<ReglagesVoix>) => {
    courant = completerReglagesVoix({ ...courant, ...modif });
    contexte.stockage.ecrireProfil({ ...profil, reglages: { ...profil.reglages, voixBacoti: courant } });
    reglerVoix(courant);
    afficherValeurs();
  };

  // ---------- Préréglages ----------
  const tuiles = PREREGLAGES.map((p) => {
    const tuile = bouton('', 'tuile-voix', () => enregistrer({ prereglage: p.id, hauteur: p.hauteur, vitesse: p.vitesse, volume: p.volume }));
    const perso = el('span', 'tuile-voix-bacoti');
    perso.setAttribute('aria-hidden', 'true');
    dessinerBacoti(perso, { expression: EXPRESSION_TUILE[p.id], cadre: 'tete', moinsAnimations: true });
    tuile.append(perso, el('span', 'tuile-voix-nom', p.nom));
    tuile.dataset.prereglage = p.id;
    return tuile;
  });
  const grille = el('div', 'tuiles-voix');
  grille.setAttribute('role', 'group');
  grille.setAttribute('aria-labelledby', 'lib-prereglages');
  grille.append(...tuiles);

  // ---------- Curseurs ----------
  const curseurs = CURSEURS.map(({ cle, libelle }) => {
    const ligne = el('div', 'curseur-voix');
    const etiquette = el('label', 'reglages-lib', libelle);
    etiquette.htmlFor = `v-${cle}`;
    const champ = el('input');
    champ.type = 'range';
    champ.id = `v-${cle}`;
    champ.min = String(LIMITES_VOIX[cle].min);
    champ.max = String(LIMITES_VOIX[cle].max);
    champ.step = String(LIMITES_VOIX[cle].pas);
    champ.addEventListener('input', () => enregistrer({ [cle]: Number(champ.value) }));
    const valeur = el('output', 'curseur-valeur');
    valeur.htmlFor = champ.id;
    ligne.append(etiquette, champ, valeur);
    return { cle, champ, valeur, ligne };
  });

  // ---------- Choix de la voix ----------
  const listes = (['fr', 'en'] as const).map((langue) => {
    const liste = el('select', 'saisie liste-voix');
    liste.id = `v-voix-${langue}`;
    liste.addEventListener('change', () => enregistrer(langue === 'fr' ? { voixFr: liste.value } : { voixEn: liste.value }));
    return { langue, liste };
  });

  function remplirVoix(): void {
    for (const { langue, liste } of listes) {
      liste.replaceChildren(new Option('Automatique', ''));
      for (const voix of voixDeLangue(langue)) liste.append(new Option(`${voix.name} (${voix.lang.replace('_', '-')})`, voix.voiceURI));
      const choisie = langue === 'fr' ? courant.voixFr : courant.voixEn;
      liste.value = choisie;
      if (liste.value !== choisie) liste.value = ''; // voix disparue de l'appareil : « Automatique »
    }
  }

  function afficherValeurs(): void {
    for (const t of tuiles) t.setAttribute('aria-pressed', String(t.dataset.prereglage === courant.prereglage));
    for (const { cle, champ, valeur } of curseurs) {
      champ.value = String(courant[cle]);
      valeur.textContent = pourcent(courant[cle]);
    }
  }

  // ---------- Écouter ----------
  const etat = el('p', 'reglages-message');
  etat.setAttribute('role', 'status');
  const ecouter = bouton('Écouter Bacoti', 'btn', async () => {
    etat.textContent = voixDisponible('fr') ? '' : 'Pas de voix française sur cet appareil.';
    await parler(PHRASE_ESSAI.fr, 'fr', { obligatoire: true });
    if (courant.voixEn) await parler(PHRASE_ESSAI.en, 'en', { obligatoire: true });
  });
  const remettre = bouton('Remettre le préréglage', 'btn btn-sec', () => {
    const p = prereglage(courant.prereglage);
    enregistrer({ hauteur: p.hauteur, vitesse: p.vitesse, volume: p.volume });
  });

  // ---------- Page ----------
  const titre = el('h1', 'titre', 'Voix de Bacoti');
  titre.id = 't-voix';
  const corps = el('div', 'concert-corps voix-corps');
  const panneau = el('div', 'panneau voix-panneau');
  const sousTitre = (texte: string, id: string) => Object.assign(el('p', 'reglages-lib', texte), { id });
  panneau.append(
    sousTitre('Une voix toute prête', 'lib-prereglages'), grille,
    sousTitre('Mes réglages', 'lib-ajustements'), ...curseurs.map((c) => c.ligne), remettre,
    ...listes.flatMap(({ langue, liste }) => {
      const etiquette = el('label', 'reglages-lib', langue === 'fr' ? 'Voix en français' : 'Voix en anglais');
      etiquette.htmlFor = liste.id;
      return [etiquette, liste];
    }),
    el('p', 'reglages-aide', AIDE_VOIX),
    ecouter, etat,
  );
  corps.append(panneau);
  const section = el('section', 'ecran ecran-voix');
  section.setAttribute('aria-labelledby', titre.id);
  section.append(enTete(titre, { libelle: 'Retour aux réglages', action: () => contexte.naviguer('reglages') }), corps);
  zone.replaceChildren(section);

  remplirVoix();
  afficherValeurs();
  if ('speechSynthesis' in window) window.speechSynthesis.addEventListener('voiceschanged', remplirVoix);

  return () => {
    if ('speechSynthesis' in window) window.speechSynthesis.removeEventListener('voiceschanged', remplirVoix);
  };
};

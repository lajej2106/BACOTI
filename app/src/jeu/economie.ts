import type { Intensite } from './banque';

// Prix et barèmes, réglés par Jeremy en jouant.

export const GAINS_PARCOURS: Record<Intensite, { premiereValidation: number; validationSuivante: number; nonValide: number; bonus20: number }> = {
  normal: { premiereValidation: 10, validationSuivante: 2, nonValide: 0, bonus20: 5 },
  bouillant: { premiereValidation: 40, validationSuivante: 10, nonValide: 2, bonus20: 15 },
  feu: { premiereValidation: 100, validationSuivante: 25, nonValide: 5, bonus20: 30 },
};

/** Prix au premier usage dans un parcours ; il double à chaque usage suivant du même parcours. */
export const PRIX_AIDES = {
  puce: 10,
  tri: 15,
  temps: 10,
  souffleur: 40,
};

export const ECHAUFFEMENT = {
  gain: 10,
  gainRefait: 2,
  joursPourBonusSerie: 7,
  bonusSerie: 50,
  prixPasserMinimum: 150,
  prixPasserPartDuSolde: 0.1,
};

export type Aide = keyof typeof PRIX_AIDES;

export function gainParcours(parcours: { intensite: Intensite; valide: boolean; premiereValidation: boolean; note: number }): number {
  const bareme = GAINS_PARCOURS[parcours.intensite];
  if (!parcours.valide) return bareme.nonValide;
  const gain = parcours.premiereValidation ? bareme.premiereValidation : bareme.validationSuivante;
  return parcours.note === 20 ? gain + bareme.bonus20 : gain;
}

/** `usagesDejaFaits` : nombre de fois où cette aide a déjà servi dans le parcours en cours. */
export function prixAide(aide: Aide, usagesDejaFaits: number): number {
  return PRIX_AIDES[aide] * 2 ** usagesDejaFaits;
}

/** Le plus grand de 150 ou 10 % du solde, arrondi à l'entier supérieur. */
export function prixPasserEchauffement(solde: number): number {
  return Math.max(ECHAUFFEMENT.prixPasserMinimum, Math.ceil(solde * ECHAUFFEMENT.prixPasserPartDuSolde));
}

/**
 * `serie` : jours d'affilée avec échauffement, aujourd'hui compris.
 * Le bonus tombe à chaque palier de 7 jours (7, 14, 21…), une seule fois par jour.
 * Refaire l'échauffement ne rapporte qu'une fois par jour.
 */
export function gainEchauffement(etat: { dejaFaitAujourdhui: boolean; dejaRefaitAujourdhui?: boolean; serie: number }): number {
  if (etat.dejaRefaitAujourdhui) return 0;
  if (etat.dejaFaitAujourdhui) return ECHAUFFEMENT.gainRefait;
  const palier = etat.serie > 0 && etat.serie % ECHAUFFEMENT.joursPourBonusSerie === 0;
  return palier ? ECHAUFFEMENT.gain + ECHAUFFEMENT.bonusSerie : ECHAUFFEMENT.gain;
}

import type { PartieNiveau } from '../donnees/modele';
import { gainEchauffement, prixPasserEchauffement } from './economie';

/** Heure locale à laquelle commence un nouveau jour de jeu. */
export const HEURE_CHANGEMENT_DE_JOUR = 4;

const UN_JOUR_MS = 24 * 60 * 60 * 1000;

/** Jour de jeu (« AAAA-MM-JJ », heure de l'appareil) : avant 4 h, on est encore la veille. */
export function jourDeJeu(date: Date): string {
  const veille = date.getHours() < HEURE_CHANGEMENT_DE_JOUR ? 1 : 0;
  // Calcul sur le calendrier, pas en retirant 4 h : reste juste les nuits de changement d'heure.
  const jour = new Date(date.getFullYear(), date.getMonth(), date.getDate() - veille);
  const mm = String(jour.getMonth() + 1).padStart(2, '0');
  const jj = String(jour.getDate()).padStart(2, '0');
  return `${jour.getFullYear()}-${mm}-${jj}`;
}

/**
 * Série de jours d'affilée après un échauffement fait `aujourdhui`.
 * `dernierJour` : jour de jeu du dernier échauffement fait (null si jamais) ; `serie` : la série à ce moment-là.
 * Passer l'échauffement remet la série à 0 : c'est l'appelant qui l'enregistre.
 */
export function serieApres(dernierJour: string | null, serie: number, aujourdhui: string): number {
  if (dernierJour === null) return 1;
  const ecart = joursEntre(dernierJour, aujourdhui);
  if (ecart === 0) return serie;
  if (ecart === 1) return serie + 1;
  return 1;
}

function joursEntre(debut: string, fin: string): number {
  // Une date seule « AAAA-MM-JJ » est lue en UTC : pas de décalage dû au changement d'heure.
  return Math.round((Date.parse(fin) - Date.parse(debut)) / UN_JOUR_MS);
}

/**
 * Partie après une séance d'échauffement jouée jusqu'au bout (`passe: false`) ou passée contre des Cotis.
 * `cotis` : variation du solde (gain, ou prix du saut en négatif). Le premier échauffement du jour fait avancer la série ;
 * les suivants le même jour rapportent un peu, une fois. L'appelant vérifie que le solde paie le saut.
 */
export function finEchauffement(
  partie: PartieNiveau,
  { maintenant, passe }: { maintenant: Date; passe: boolean },
): { partie: PartieNiveau; cotis: number } {
  const jour = jourDeJeu(maintenant);
  const { dernierJour, serie, dernierRefait } = partie.echauffement;
  const dejaFait = dernierJour === jour;
  let echauffement = { ...partie.echauffement };
  let cotis: number;
  if (passe) {
    cotis = -prixPasserEchauffement(partie.cotis);
    echauffement = { ...echauffement, dernierJour: jour, serie: 0 };
  } else if (dejaFait) {
    cotis = gainEchauffement({ dejaFaitAujourdhui: true, dejaRefaitAujourdhui: dernierRefait === jour, serie });
    echauffement = { ...echauffement, dernierRefait: jour };
  } else {
    const nouvelleSerie = serieApres(dernierJour, serie, jour);
    cotis = gainEchauffement({ dejaFaitAujourdhui: false, serie: nouvelleSerie });
    echauffement = { ...echauffement, dernierJour: jour, serie: nouvelleSerie };
  }
  return { partie: { ...partie, cotis: partie.cotis + cotis, echauffement }, cotis };
}

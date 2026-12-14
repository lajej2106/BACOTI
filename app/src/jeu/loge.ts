// La Loge : achat et port des styles de musique. Règles pures : la partie reçue n'est jamais modifiée.
import { STYLES } from '../bacoti/styles';
import type { PartieNiveau } from '../donnees/modele';

export type Raison = 'inconnu' | 'deja-possede' | 'solde-insuffisant';

export type ResultatAchat = { ok: true; partie: PartieNiveau } | { ok: false; raison: Raison };

/** Débite le prix, ajoute le style aux styles possédés et le porte. Jamais de solde négatif ; un style possédé ne se rachète pas. */
export function acheterStyle(partie: PartieNiveau, styleId: string): ResultatAchat {
  const style = STYLES.find((s) => s.id === styleId);
  if (!style) return { ok: false, raison: 'inconnu' };
  if (partie.bacoti.styles.includes(style.id)) return { ok: false, raison: 'deja-possede' };
  if (partie.cotis < style.prix) return { ok: false, raison: 'solde-insuffisant' };
  return {
    ok: true,
    partie: { ...partie, cotis: partie.cotis - style.prix, bacoti: { styles: [...partie.bacoti.styles, style.id], style: style.id } },
  };
}

/** Porte un style déjà possédé ; sinon la partie est rendue telle quelle. */
export function porterStyle(partie: PartieNiveau, styleId: string): PartieNiveau {
  if (!partie.bacoti.styles.includes(styleId)) return partie;
  return { ...partie, bacoti: { ...partie.bacoti, style: styleId } };
}

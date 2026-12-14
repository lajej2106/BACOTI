// Banques d'exercices écrites dans contenu/banques/ (à la racine du dépôt), embarquées dans le build.
// Les dossiers et fichiers dont le nom commence par « _ » (exemples) n'en font pas partie.

export type BanqueBrute = { chemin: string; contenu: unknown };

const fichiers = import.meta.glob<unknown>(
  ['../../contenu/banques/**/*.json', '!../../contenu/banques/**/_*', '!../../contenu/banques/**/_*/**'],
  { eager: true, import: 'default' },
);

export function lireBanques(): BanqueBrute[] {
  return Object.entries(fichiers).map(([chemin, contenu]) => ({ chemin, contenu }));
}

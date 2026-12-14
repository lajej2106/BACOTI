// Nombres en lettres pour la consigne orale du CP (orthographe rectifiée de 1990 : traits d'union partout).
const PETITS = [
  'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize',
  'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf',
];
const DIZAINES = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];

/** Écrit un entier de 0 à 1 000 en toutes lettres (« soixante-et-onze », « quatre-vingts », « deux-cent-un »). */
export function nombreEnLettres(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 1000) throw new RangeError(`Nombre hors de 0 à 1 000 : ${n}`);
  if (n < 20) return PETITS[n];
  if (n < 100) {
    const dizaine = Math.floor(n / 10);
    const unite = n % 10;
    if (dizaine <= 6) {
      if (unite === 0) return DIZAINES[dizaine];
      return unite === 1 ? `${DIZAINES[dizaine]}-et-un` : `${DIZAINES[dizaine]}-${PETITS[unite]}`;
    }
    if (dizaine === 7) return unite === 1 ? 'soixante-et-onze' : `soixante-${PETITS[10 + unite]}`;
    if (dizaine === 8) return unite === 0 ? 'quatre-vingts' : `quatre-vingt-${PETITS[unite]}`;
    return `quatre-vingt-${PETITS[10 + unite]}`;
  }
  if (n === 1000) return 'mille';
  const centaines = Math.floor(n / 100);
  const reste = n % 100;
  const cent = centaines === 1 ? 'cent' : `${PETITS[centaines]}-cent${reste === 0 ? 's' : ''}`;
  return reste === 0 ? cent : `${cent}-${nombreEnLettres(reste)}`;
}

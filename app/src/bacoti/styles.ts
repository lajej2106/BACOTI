// Les 10 styles de musique de la Loge. Prix : proposition du PO (02-jeu-et-economie.md, échelles de rêve) ;
// couleurs : trois nuances par style (06-personnage-et-univers.md, styles de musique). Pop est offert.
// picto : identifiant du pictogramme dans la bibliothèque d'icônes (« s-<id> » dans la maquette).

export const STYLES = [
  { id: 'pop', nom: 'Pop', prix: 0, picto: 's-pop', couleurs: ['#ff7a59', '#fff0d9', '#ff98b0'] },
  { id: 'electro', nom: 'Électro', prix: 300, picto: 's-electro', couleurs: ['#19f0ff', '#ff2bd6', '#06060c'] },
  { id: 'rock', nom: 'Rock', prix: 300, picto: 's-rock', couleurs: ['#ff4b3e', '#ffd60a', '#120808'] },
  { id: 'metal', nom: 'Metal', prix: 1000, picto: 's-metal', couleurs: ['#a9b4c2', '#ff7a1a', '#0c0d10'] },
  { id: 'dub', nom: 'Dub', prix: 600, picto: 's-dub', couleurs: ['#3ddc84', '#ffd23f', '#8b1e1e'] },
  { id: 'reggae', nom: 'Reggae', prix: 300, picto: 's-reggae', couleurs: ['#ffd000', '#2fd165', '#e0352b'] },
  { id: 'classique', nom: 'Classique', prix: 1000, picto: 's-classique', couleurs: ['#e8c15a', '#f4f4f4', '#0a0a0a'] },
  { id: 'hiphop', nom: 'Hip-hop', prix: 600, picto: 's-hiphop', couleurs: ['#b98aff', '#ffc83d', '#3a1a6a'] },
  { id: 'jazz', nom: 'Jazz', prix: 1000, picto: 's-jazz', couleurs: ['#e09a5c', '#f0b98a', '#0a1430'] },
  { id: 'disco', nom: 'Disco', prix: 600, picto: 's-disco', couleurs: ['#ff5fb8', '#c58bff', '#ffe3f3'] },
] as const;

export type StyleId = (typeof STYLES)[number]['id'];

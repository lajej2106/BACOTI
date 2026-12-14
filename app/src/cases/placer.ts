import './placer.css';
import type { Placer } from '../jeu/banque';
import { creerValider } from './glisser';

const MAX_REPERES = 10;

export function afficher(
  zone: HTMLElement,
  exercice: Placer,
  options: { onReponse(reponse: number): void },
): () => void {
  const { min, max, pas } = exercice.droite;
  const decimales = (String(pas).split('.')[1] ?? '').length;
  const format = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: decimales });

  const curseur = document.createElement('input');
  curseur.type = 'range';
  curseur.className = 'placer-curseur';
  curseur.min = String(min);
  curseur.max = String(max);
  curseur.step = String(pas);
  curseur.value = String(min);
  curseur.setAttribute('aria-label', 'Position sur la droite');

  const valeur = document.createElement('output');
  valeur.className = 'placer-valeur';
  valeur.htmlFor = 'placer-curseur';
  curseur.id = 'placer-curseur';
  valeur.textContent = '?';

  // Graduations : un trait par pas, un nombre tous les k traits (et au bout).
  const nombre = Math.round((max - min) / pas) + 1;
  const k = Math.ceil(nombre / MAX_REPERES);
  const graduations = document.createElement('ol');
  graduations.className = 'placer-graduations';
  for (let i = 0; i < nombre; i++) {
    const repere = document.createElement('li');
    if (i % k === 0 || i === nombre - 1) repere.textContent = format(min + i * pas);
    graduations.append(repere);
  }

  const valider = creerValider(() => {
    valider.disabled = true;
    options.onReponse(Number(Number(curseur.value).toFixed(decimales)));
  });
  valider.disabled = true;

  curseur.addEventListener('input', () => {
    valeur.textContent = format(Number(curseur.value));
    valider.disabled = false;
  });

  const aide = document.createElement('p');
  aide.className = 'case-aide';
  aide.textContent = 'Fais glisser le repère jusqu’à la bonne place (ou utilise les flèches du clavier).';
  const droite = document.createElement('div');
  droite.className = 'placer-droite';
  droite.append(curseur, graduations);
  const actions = document.createElement('div');
  actions.className = 'case-actions';
  actions.append(valider);
  zone.replaceChildren(aide, valeur, droite, actions);

  return () => zone.replaceChildren();
}

// E9 La Loge : les 10 styles de musique. Toucher un style l'essaie (Bacoti change tout de suite, sans achat) ;
// un style possédé se porte d'un toucher ; un style à acheter demande assez de Cotis. Aucun son pour l'instant.
import './loge.css';
import type { Ecran } from '../app';
import { dessinerBacoti, STYLES, type StyleId } from '../bacoti/bacoti';
import { acheterStyle, porterStyle } from '../jeu/loge';
import { bouton, el, enTete, ic } from './festival';

const nombre = (n: number) => n.toLocaleString('fr-FR');

/** Prix en Cotis : pictogramme, chiffre, et « Cotis » pour les lecteurs d'écran. */
function prixCotis(prix: number): HTMLElement {
  const p = el('span', 'style-prix');
  p.append(ic('i-coti'), el('span', 'chiffre', nombre(prix)), el('span', 'sr', ' Cotis'));
  return p;
}

export const ecran: Ecran = (zone, contexte) => {
  const { stockage } = contexte;
  const profil = stockage.lireProfil();
  if (!profil) {
    contexte.naviguer('titre');
    return () => {};
  }
  let partie = stockage.lirePartie(profil.classe);
  let essai = STYLES.find((s) => s.id === partie.bacoti.style)?.id ?? 'pop';
  const moinsAnimations = profil.reglages.moinsAnimations;

  const enregistrer = (nouvelle: typeof partie) => {
    partie = nouvelle;
    stockage.ecrirePartie(profil.classe, partie);
  };

  const toucherStyle = (id: StyleId) => {
    essai = id;
    if (partie.bacoti.styles.includes(id)) enregistrer(porterStyle(partie, id));
    afficher(`[data-style="${id}"]`);
  };

  const acheter = () => {
    const achat = acheterStyle(partie, essai);
    if (achat.ok) enregistrer(achat.partie);
    afficher(`[data-style="${essai}"]`);
  };

  function pied(style: (typeof STYLES)[number]): HTMLElement {
    const p = el('span', 'style-pied');
    if (style.id === partie.bacoti.style) {
      p.classList.add('porte');
      p.append(ic('i-check'), 'Porté');
    } else if (style.prix === 0) {
      p.append('Offert');
    } else if (partie.bacoti.styles.includes(style.id)) {
      p.append(ic('i-check'), el('span', 'sr', 'acheté'));
    } else {
      p.append(prixCotis(style.prix));
    }
    return p;
  }

  function action(style: (typeof STYLES)[number]): HTMLElement {
    const zoneAction = el('div', 'loge-action');
    zoneAction.setAttribute('aria-live', 'polite');
    if (partie.bacoti.styles.includes(style.id)) {
      const etiquette = el('p', 'etiquette-porte');
      etiquette.append(ic('i-check'), 'Porté');
      zoneAction.append(etiquette);
      return zoneAction;
    }
    const b = bouton(`Acheter (${nombre(style.prix)} Cotis)`, 'btn btn-geant', acheter);
    b.prepend(ic('i-coti'));
    zoneAction.append(b);
    const manque = style.prix - partie.cotis;
    if (manque > 0) {
      b.disabled = true;
      b.setAttribute('aria-describedby', 'loge-encore');
      const encore = el('p', 'loge-encore', `Encore ${nombre(manque)} Cotis`);
      encore.id = 'loge-encore';
      zoneAction.append(encore);
    }
    return zoneAction;
  }

  let nettoyerBacoti = () => {};

  function afficher(focus?: string): void {
    nettoyerBacoti();
    const style = STYLES.find((s) => s.id === essai)!;
    const section = el('section', 'ecran ecran-loge');
    section.setAttribute('aria-labelledby', 't-loge');
    const titre = el('h1', 'titre', 'La Loge');
    titre.id = 't-loge';
    section.append(enTete(titre, { libelle: 'Retour à l’accueil', action: () => contexte.naviguer('accueil') }, partie.cotis));

    const perso = el('div', 'loge-perso');
    const scene = el('div', `loge-scene panneau sty-${style.id}`);
    scene.append(perso, el('p', 'loge-nom titre', style.nom), action(style));

    const liste = el('ul', 'styles');
    liste.setAttribute('aria-label', 'Styles de musique');
    for (const s of STYLES) {
      const tuile = bouton('', `style-tuile sty-${s.id}`, () => toucherStyle(s.id));
      tuile.dataset.style = s.id;
      tuile.setAttribute('aria-pressed', String(s.id === essai));
      const picto = el('span', 'style-picto');
      picto.append(ic(s.picto));
      const nuances = el('span', 'style-nuances');
      nuances.setAttribute('aria-hidden', 'true');
      nuances.append(el('span'), el('span'), el('span'));
      tuile.append(picto, el('span', 'style-nom', s.nom), nuances, pied(s));
      const li = el('li');
      li.append(tuile);
      liste.append(li);
    }

    const corps = el('div', 'concert-corps loge');
    corps.append(scene, liste);
    section.append(corps);
    zone.replaceChildren(section);
    nettoyerBacoti = dessinerBacoti(perso, { expression: 'LOGE', style: style.id, moinsAnimations }).nettoyer;
    if (focus) zone.querySelector<HTMLElement>(focus)?.focus();
  }

  afficher();
  return () => {
    nettoyerBacoti();
    zone.replaceChildren();
  };
};

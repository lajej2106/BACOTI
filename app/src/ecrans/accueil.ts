// E3 : accueil. Prénom, Cotis et série de la classe, un festival par matière présente dans les banques, Loge, Battle, Réglages.
import './accueil.css';
import { dessinerBacoti, STYLES, type StyleId } from '../bacoti/bacoti';
import { ageDe, libelleClasse, type Age, type Ecran } from '../app';
import { lireBanques } from '../contenu';
import type { Banque, Niveau } from '../jeu/banque';
import { icone } from '../icones';
import { parler } from '../voix';

interface Festival { nom: string; icone: string }

const FESTIVALS: Record<string, Festival> = {
  'francais': { nom: 'Français', icone: 'm-francais' },
  'maths': { nom: 'Maths', icone: 'm-maths' },
  'anglais': { nom: 'Anglais', icone: 'm-anglais' },
  'histoire-geo': { nom: 'Histoire-géo', icone: 'm-hg' },
  'sciences': { nom: 'Sciences', icone: 'm-monde' },
  'sciences-techno': { nom: 'Sciences et technologie', icone: 'm-sciences' },
  'svt': { nom: 'SVT', icone: 'm-svt' },
  'physique-chimie': { nom: 'Physique-chimie', icone: 'm-pc' },
  'technologie': { nom: 'Technologie', icone: 'm-techno' },
  'emc': { nom: 'EMC', icone: 'm-emc' },
};

// Ordre des festivals par cycle (08-ecrans.md) ; une matière absente de la liste passe à la fin.
const ORDRE_CYCLE_2 = ['francais', 'maths', 'sciences', 'histoire-geo', 'anglais', 'emc'];
const ORDRE_CYCLE_3 = ['francais', 'maths', 'anglais', 'histoire-geo', 'sciences-techno', 'emc'];
const ORDRE_CYCLE_4 = ['francais', 'maths', 'anglais', 'histoire-geo', 'svt', 'physique-chimie', 'technologie', 'emc'];

function ordreDe(classe: Niveau): string[] {
  if (classe === 'cp' || classe === 'ce1' || classe === 'ce2') return ORDRE_CYCLE_2;
  if (classe === '5e' || classe === '4e' || classe === '3e') return ORDRE_CYCLE_4;
  return ORDRE_CYCLE_3;
}

// Phrases d'accueil de Bacoti (06-personnage-et-univers.md, « Comment Bacoti parle »), selon l'âge.
const ACCUEIL: Record<Age, string> = {
  petit: 'Coucou {prenom} ! On joue ?',
  moyen: 'Salut {prenom} ! Le festival t’attend.',
  grand: 'Salut {prenom}. La salle est chaude, on y va ?',
};

function styleDe(id: string): StyleId | undefined {
  return STYLES.find((s) => s.id === id && s.id !== 'pop')?.id;
}

export const ecran: Ecran = (zone, contexte) => {
  const { stockage } = contexte;
  const profil = stockage.lireProfil();
  if (!profil) {
    contexte.naviguer('premier-lancement');
    return () => {};
  }
  const partie = stockage.lirePartie(profil.classe);
  const moinsAnimations = profil.reglages.moinsAnimations;
  const phrase = ACCUEIL[ageDe(profil.classe)].replace('{prenom}', profil.prenom);

  // Une scène = un plateau ; elle est validée dès qu'une de ses intensités l'est.
  const parMatiere = new Map<string, { total: number; valides: number }>();
  for (const banque of lireBanques().map((b) => b.contenu as Banque)) {
    if (banque.plateau.niveau !== profil.classe) continue;
    const bilan = parMatiere.get(banque.plateau.matiere) ?? { total: 0, valides: 0 };
    bilan.total += 1;
    if (Object.values(partie.progression[banque.plateau.id] ?? {}).some((r) => r?.valide)) bilan.valides += 1;
    parMatiere.set(banque.plateau.matiere, bilan);
  }
  const ordre = ordreDe(profil.classe);
  const matieres = [...parMatiere.keys()].sort((a, b) => {
    const rang = (m: string) => (ordre.includes(m) ? ordre.indexOf(m) : ordre.length);
    return rang(a) - rang(b);
  });

  const tuile = (matiere: string, i: number) => {
    const { total, valides } = parMatiere.get(matiere)!;
    const festival = FESTIVALS[matiere] ?? { nom: matiere, icone: 'm-monde' };
    return `<li><button type="button" class="festival c${(i % 4) + 1}" data-matiere="${matiere}">
      <span class="festival-icone">${icone(festival.icone)}</span>
      <span class="festival-nom">${festival.nom}</span>
      <progress class="xp" max="${total}" value="${valides}" aria-hidden="true"></progress>
      <span class="festival-prog"><span class="chiffre">${valides} / ${total}</span> scène${total > 1 ? 's validées' : ' validée'}</span>
    </button></li>`;
  };
  const festivals = matieres.length
    ? `<ul class="festivals">${matieres.map(tuile).join('')}</ul>`
    : '<p class="panneau festivals-vide">Les festivals arrivent bientôt.</p>';

  const lien = (vers: string, icone_: string, libelle: string) =>
    `<button type="button" class="btn btn-sec" data-vers="${vers}">${icone(icone_)}<span class="pas-petit">${libelle}</span><span class="sr que-petit">${libelle}</span></button>`;

  zone.innerHTML = `<section class="ecran ecran-accueil" aria-labelledby="t-accueil">
    <header class="hud">
      <div class="hud-joueur">
        <div class="hud-avatar" data-avatar></div>
        <div><div class="hud-nom" data-prenom></div><div class="hud-classe">${libelleClasse(profil.classe)}</div></div>
      </div>
      <div class="hud-droite">
        <span class="pastille">${icone('i-coti')}<span class="chiffre">${partie.cotis.toLocaleString('fr-FR')}</span><span class="sr">Cotis</span></span>
        <span class="pastille">${icone('i-flamme')}<span class="chiffre">${partie.echauffement.serie}</span><span class="sr">jours de Tournée sans pause</span></span>
      </div>
    </header>
    <div class="corps">
      <div class="parle accueil-bacoti">
        <div class="accueil-perso" data-perso></div>
        <p class="bulle" data-phrase></p>
        <button type="button" class="btn btn-sec btn-rond que-petit" data-lire aria-label="Écouter">${icone('i-hp')}</button>
      </div>
      <h1 id="t-accueil" class="sr">Festivals</h1>
      ${festivals}
      <div class="accueil-bas">
        ${lien('loge', 'i-loge', 'La Loge')}
        ${lien('battle', 'i-cible', 'Battle')}
        ${lien('reglages', 'i-reglages', 'Réglages')}
      </div>
    </div>
  </section>`;

  zone.querySelectorAll('[data-prenom]').forEach((el) => { el.textContent = profil.prenom; });
  zone.querySelector('[data-phrase]')!.textContent = phrase;
  const style = styleDe(partie.bacoti.style);
  dessinerBacoti(zone.querySelector<HTMLElement>('[data-avatar]')!, { expression: 'X02', cadre: 'tete', style, moinsAnimations });
  dessinerBacoti(zone.querySelector<HTMLElement>('[data-perso]')!, { expression: 'X01', style, moinsAnimations });

  const surClic = (ev: MouseEvent) => {
    const cible = (ev.target as HTMLElement).closest<HTMLElement>('[data-matiere], [data-vers], [data-lire]');
    if (!cible) return;
    if (cible.dataset.matiere) contexte.naviguer('festival', { matiere: cible.dataset.matiere });
    else if (cible.dataset.vers) contexte.naviguer(cible.dataset.vers as 'loge' | 'battle' | 'reglages');
    else void parler(phrase, 'fr');
  };
  zone.addEventListener('click', surClic);
  return () => zone.removeEventListener('click', surClic);
};

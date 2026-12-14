// E8 : réglages. Prénom, classe, son, voix, moins d'animations, clé du micro, export et import de la progression.
import './reglages.css';
import { appliquerProfil, libelleClasse, type Ecran } from '../app';
import { exporter, importer, nomFichierExport } from '../donnees/stockage';
import { NIVEAUX, type Reglages } from '../donnees/modele';
import type { Niveau } from '../jeu/banque';
import { icone } from '../icones';
import { chercherMiseAJour, libelleVersion } from '../mise-a-jour';

const NOM_PARTAGE = 'Ma progression BACOTI';

function telecharger(fichier: File): void {
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(fichier);
  lien.download = fichier.name;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
}

/** Partage le fichier par la feuille de partage de l'appareil si elle sait le faire, sinon le télécharge. */
async function livrer(fichier: File): Promise<void> {
  if (navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], title: NOM_PARTAGE });
      return;
    } catch (erreur) {
      if (erreur instanceof DOMException && erreur.name === 'AbortError') return;
    }
  }
  telecharger(fichier);
}

export const ecran: Ecran = (zone, contexte, params) => {
  const { stockage } = contexte;
  let profil = stockage.lireProfil();
  if (!profil) {
    contexte.naviguer('premier-lancement');
    return () => {};
  }

  const interrupteur = (cle: keyof Reglages, libelle: string) =>
    `<label class="inter"><span>${libelle}</span><input type="checkbox" data-reglage="${cle}"${profil!.reglages[cle] ? ' checked' : ''}></label>`;
  const abimes = stockage.listerAbimes().length > 0;

  zone.innerHTML = `<section class="ecran ecran-reglages" aria-labelledby="t-reglages">
    <div class="corps reglages-corps">
      <div class="tete-ecran">
        <button type="button" class="btn btn-sec btn-rond" data-retour aria-label="Retour à l’accueil">${icone('i-retour')}</button>
        <h1 id="t-reglages" class="titre">Réglages</h1>
      </div>
      <div class="panneau reglages-panneau">
        <label class="reglages-lib" for="r-prenom">Prénom</label>
        <input id="r-prenom" class="saisie" autocomplete="off" maxlength="20">
        <p class="reglages-lib" id="lib-classe">Classe</p>
        <p class="reglages-aide" id="aide-classe">Chaque classe a sa propre partie : Cotis, achats, Bacoti.</p>
        <div class="classes-reglages" role="group" aria-labelledby="lib-classe" aria-describedby="aide-classe">
          ${NIVEAUX.map((n) => `<button type="button" class="tuile-classe petite" data-classe="${n}" aria-pressed="${n === profil!.classe}">${libelleClasse(n)}</button>`).join('')}
        </div>
        ${interrupteur('son', 'Son')}
        ${interrupteur('voix', 'Voix de Bacoti')}
        <button type="button" class="btn btn-sec reglages-voix" data-voix>Choisir la voix de Bacoti</button>
        ${interrupteur('moinsAnimations', 'Moins d’animations')}
        <div class="reglages-micro">
          <label class="reglages-lib" for="r-cle">Clé du service de reconnaissance vocale (Google)</label>
          <input id="r-cle" class="saisie" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="aide-cle">
          <p class="reglages-aide" id="aide-cle">À remplir par un adulte, pour le micro sur iPad. Elle reste sur cet appareil et ne part pas dans le fichier d’export. Seul le son de la réponse est envoyé à Google.</p>
        </div>
        <div class="reglages-progression">
          <p class="reglages-lib" id="lib-prog">Ma progression</p>
          <div class="reglages-fichiers" role="group" aria-labelledby="lib-prog">
            <button type="button" class="btn btn-sec" data-exporter>${icone('i-export')}Exporter ma progression</button>
            <label class="btn btn-sec reglages-importer">${icone('i-import')}Importer ma progression<input type="file" accept="application/json,.json" class="sr" data-importer></label>
          </div>
          <p class="reglages-message" role="status" data-message></p>
          ${abimes ? '<p class="reglages-aide">Des données abîmées ont été mises de côté sur cet appareil. Elles sont gardées dans le fichier d’export.</p>' : ''}
        </div>
        <div class="reglages-version">
          <p class="reglages-aide">${libelleVersion()}</p>
          <button type="button" class="btn btn-sec reglages-voix" data-maj>Chercher une mise à jour</button>
          <p class="reglages-message" role="status" data-message-maj></p>
        </div>
      </div>
    </div>
    <dialog class="panneau reglages-dialogue" aria-labelledby="t-confirmer">
      <h2 id="t-confirmer" class="titre">Remplacer ma progression ?</h2>
      <p>Ce fichier remplace toute la progression de cet appareil.</p>
      <div class="reglages-fichiers">
        <button type="button" class="btn" data-remplacer>Remplacer</button>
        <button type="button" class="btn btn-sec" data-annuler>Annuler</button>
      </div>
    </dialog>
  </section>`;

  const message = zone.querySelector<HTMLElement>('[data-message]')!;
  const champPrenom = zone.querySelector<HTMLInputElement>('#r-prenom')!;
  const dialogue = zone.querySelector<HTMLDialogElement>('dialog')!;
  const importation = zone.querySelector<HTMLInputElement>('[data-importer]')!;
  champPrenom.value = profil.prenom;
  if (typeof params.message === 'string') message.textContent = params.message;
  let texteAImporter = '';

  const enregistrer = (modif: { prenom?: string; classe?: Niveau; reglages?: Partial<Reglages> }) => {
    stockage.ecrireProfil({ ...profil!, ...modif, reglages: { ...profil!.reglages, ...modif.reglages } });
    profil = stockage.lireProfil();
    appliquerProfil(profil);
  };

  champPrenom.addEventListener('change', () => {
    const prenom = champPrenom.value.trim();
    if (prenom) enregistrer({ prenom });
    else champPrenom.value = profil!.prenom;
  });

  const champCle = zone.querySelector<HTMLInputElement>('#r-cle')!;
  champCle.value = profil.reglages.cleTranscription ?? '';
  champCle.addEventListener('change', () => {
    champCle.value = champCle.value.trim();
    enregistrer({ reglages: { cleTranscription: champCle.value || undefined } }); // vide : clé retirée
  });

  zone.addEventListener('click', surClic);
  function surClic(ev: MouseEvent): void {
    const cible = (ev.target as HTMLElement).closest<HTMLElement>('[data-classe], [data-exporter], [data-retour], [data-remplacer], [data-annuler], [data-voix], [data-maj]');
    if (!cible) return;
    if (cible.dataset.retour !== undefined) contexte.naviguer('accueil');
    else if (cible.dataset.voix !== undefined) contexte.naviguer('voix-bacoti');
    else if (cible.dataset.maj !== undefined) void chercher(cible as HTMLButtonElement);
    else if (cible.dataset.classe) {
      enregistrer({ classe: cible.dataset.classe as Niveau });
      zone.querySelectorAll<HTMLElement>('[data-classe]').forEach((b) => b.setAttribute('aria-pressed', String(b === cible)));
    } else if (cible.dataset.exporter !== undefined) {
      const nom = nomFichierExport(profil!.prenom, new Date());
      const fichier = new File([exporter(localStorage)], nom, { type: 'application/json' });
      void livrer(fichier).then(() => { message.textContent = `Fichier prêt : ${nom}`; });
    } else if (cible.dataset.annuler !== undefined) {
      dialogue.close();
    } else if (cible.dataset.remplacer !== undefined) {
      dialogue.close();
      const resultat = importer(localStorage, texteAImporter);
      if (resultat.ok) contexte.naviguer('reglages', { message: 'Progression importée.' });
      else message.textContent = `Import refusé : ${resultat.raison}`;
    }
  }

  const messageMaj = zone.querySelector<HTMLElement>('[data-message-maj]')!;
  const TEXTES_MAJ = {
    nouvelle: 'Nouvelle version trouvée : le jeu va se relancer.',
    'a-jour': 'Tu as la dernière version.',
    'hors-ligne': 'Pas de connexion : réessaie quand tu seras en ligne.',
  };
  async function chercher(bouton: HTMLButtonElement): Promise<void> {
    bouton.disabled = true;
    messageMaj.textContent = 'Recherche…';
    messageMaj.textContent = TEXTES_MAJ[await chercherMiseAJour()];
    bouton.disabled = false;
  }

  zone.addEventListener('change', surChangement);
  function surChangement(ev: Event): void {
    const cible = ev.target as HTMLInputElement;
    const cle = cible.dataset.reglage as keyof Reglages | undefined;
    if (cle) enregistrer({ reglages: { [cle]: cible.checked } });
  }

  importation.addEventListener('change', async () => {
    const fichier = importation.files?.[0];
    importation.value = '';
    if (!fichier) return;
    texteAImporter = await fichier.text();
    message.textContent = '';
    dialogue.showModal();
  });

  return () => {
    zone.removeEventListener('click', surClic);
    zone.removeEventListener('change', surChangement);
  };
};

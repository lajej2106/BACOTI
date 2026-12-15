# CLAUDE.md — BACOTI

**BACOTI** est une application web **locale** de révision et d'exercices pour les élèves **du CP à la 3e**
(cycles 2, 3 et 4 de l'Éducation nationale). Projet personnel de Jeremy, démarré le 2026-12-14. Langue de
travail : **français**.

BACOTI n'a **aucun lien avec ChildNeo** : seule l'organisation du travail avec Claude (profils PO / lead-tech /
dev / maquettiste, skills, garde-fous) en a été reprise. Rien d'Airbus, de GitLab, de Jira ni de CoTransfert ici.

## Contenu

| Dossier | Rôle |
|---|---|
| `app/` | Code de l'application : Vite + TypeScript, PWA servie par GitHub Pages (`docs/archi/adr-001-pile.md`) |
| `contenu/` | Banques d'exercices en JSON, écrites par le PO |
| `maquette/` | Maquette statique HTML/CSS/JS, ouvrable par double-clic. Tout écran nouveau ou modifié y passe avant le dev |
| `docs/` | Documentation en Markdown : produit, tickets, architecture. Point d'entrée **`docs/INDEX.md`** |
| `.claude/` | Profils (`agents/`), méthodes (`skills/`), garde-fous (`hooks/`, `profils/settings/`), règles de code (`rules/`, à créer avec la pile) |

Dépôt Git : `lajej2106/BACOTI` (public). `docs/` et `maquette/` restent locaux, hors git.

## Principes produit (posés au démarrage, à ajuster par Jeremy)

- **Sans serveur BACOTI** (Jeremy, 2026-12-14) : aucun serveur à déployer ni à maintenir. Le jeu s'installe sur
  l'appareil de chaque enfant (iPad, smartphone) et sa progression (prénom, classe, résultats, pièces) est stockée
  dans le navigateur de l'appareil. Il peut se connecter à des **services externes gratuits** ou à une API d'IA
  dont Jeremy a des jetons (reconnaissance vocale, aide à la compréhension) ; on ne leur envoie que ce qu'il faut
  pour la tâche (l'exercice, la phrase dite), pas le prénom ni la progression. Pas d'analytics.
- **Contenu juste** : chaque notion et chaque exercice sont rattachés à un niveau (CP… 3e), une matière et au
  programme officiel (source citée). Une réponse attendue fausse est un défaut **bloquant**.
- **Adapté à l'âge** : consignes courtes et illustrées pour les petits lecteurs, grandes cibles, encouragement plutôt
  que sanction, accessibilité (contraste, clavier, lisibilité).
- **Aucun prénom réel d'enfant** dans un fichier suivi par git (code, contenu, tests) : le jeu utilise le prénom saisi
  au premier lancement.

## Travailler : git, profils, tickets

- **Git** : Claude est **autonome** : à la fin de chaque tâche vérifiée, la session principale commite et pousse sur
  `main` sans demander (message en français, ligne `Co-Authored-By`). Les sous-agents ne font aucun git qui écrit
  (à dire dans leur consigne). Jamais de secret ni de prénom réel d'enfant dans un commit.
- **Profils** : `claude --agent <po|dev|lead-tech|maquettiste>` (ou `.\.claude\profils\lancer.ps1 <profil>`).
  Définitions dans `.claude/agents/` ; sous-agents `Explore` (Haiku, lecture seule), `relecteur` (Opus, lecture
  seule, skill `relecteur`), `dev` (Sonnet), `dev-senior` (Opus), `testeur` (Sonnet, tests en test first),
  `maquettiste` (Opus). Le `po` écrit le Markdown (exigences, contenu pédagogique, doc) et confie au `maquettiste`
  tout le HTML/CSS/JS de la maquette. Le `lead-tech` **organise sans coder** : il enquête, planifie, confie le code à
  `dev` / `dev-senior` et les tests à `testeur`, relit puis fait relire par `relecteur` ; ses `Edit`/`Write` hors de
  `docs/` sont bloqués (`.claude/profils/settings/lead-tech.json` + `.claude/hooks/garde-lead-tech.ps1`). Le `po` et
  le `maquettiste` ne peuvent pas écrire dans `app/`.
- **Méthodes** (skills, chargés à la demande) : `/ticket`, `/prd`, `/debogage`, `/livrer`, `/passation`, `relecteur`
  dans `.claude/skills/`. Modèle par défaut : Opus ; serveurs MCP sans rapport désactivés (`deniedMcpServers` de
  `.claude/settings.json` : retirer une ligne pour en réactiver un).
- **Tickets** : pas d'outil de suivi. Un ticket = un dossier `docs/tickets/BAC-xxx-<sujet>/` et une ligne dans
  `docs/tickets/INDEX.md` (colonne « État »). Numéro suivant : le plus grand existant + 1.

## Utiliser et tenir la documentation

1. Partir de **`docs/INDEX.md`**, puis de l'`INDEX.md` du dossier concerné.
2. **Le code fait foi** : vérifier dans `app/` avant d'affirmer, citer `fichier:ligne`.
3. **Une information, une source** : on complète la page existante, on renvoie depuis les autres.
4. Toute page nouvelle est **ajoutée à l'`INDEX.md` de son dossier** (et à `docs/INDEX.md` si c'est une nouvelle
   entrée), avec des mots cherchables : sinon la session suivante ne la trouvera pas.
5. **Schémas avant texte** (Mermaid : flux, états, modèle de données, parcours) ; le texte dit ce que le schéma ne
   peut pas dire.

| Dossier | Ce qui y va |
|---|---|
| `docs/produit/` | Vision, publics (élève, parent), programmes et progressions par niveau et matière, glossaire |
| `docs/tickets/BAC-xxx-<sujet>/` | Tout le travail d'un ticket : demande, exigences, plan, questions, suivi, passation, documents reçus |
| `docs/archi/` | Pile technique et décisions (ADR), modèle de données, commandes de build et de test |
| `docs/qualite/` | Dette, risques, constats de relecture qui dépassent un ticket |

Ne rien créer à la racine de `docs/` hors `INDEX.md`. Quand un ticket est livré, ce qui devient vrai pour tout le
projet est reporté dans `docs/produit/` ou `docs/archi/` ; le dossier du ticket reste l'historique.

## Style de code (préférences de Jeremy)

- **Simple** : Jeremy maintient le code seul. Le minimum de fichiers et de couches qui répond au besoin ; pas
  d'architecture lourde, pas de sécurisation ou d'option non demandée. Toujours pouvoir dire l'origine d'un ajout
  (demande, existant, initiative) ; proposer d'abord la version minimale, les options plus riches à part.
- **Code neuf aux dernières normes** de la pile choisie, **aucune API dépréciée** (vérifier dans la doc à jour ou
  les sources installées, pas de mémoire). Gabarits et styles dans des fichiers dédiés, pas de style en ligne.
- **Tests technico-fonctionnels** : courts, lisibles, déterministes ; priorité au métier (correction des réponses,
  calcul de score, progression). Pas un test par méthode.
- Aucune référence aux exigences dans le code (pas de « RG-12 »). Aucun secret ni chemin machine en dur.
- Pas de bibliothèque ajoutée sans accord de Jeremy.
- Règles propres à chaque partie du code : `.claude/rules/<partie>.md` (avec `paths:`), à écrire par le lead-tech
  une fois la pile choisie.

## Commandes

Depuis `app/` (Node 26, version dans `.node-version`, installée par fnm). Détail et pile : `docs/archi/adr-001-pile.md`.

| But | Commande |
|---|---|
| Installer | `npm ci` |
| Lancer en local | `npm run dev` |
| Tester (Vitest, valide aussi les banques) | `npm test` |
| Vérifier les types | `npm run typecheck` |
| Construire (`app/dist`) | `npm run build` |
| Déployer | `git push` sur `main` : GitHub Actions (`.github/workflows/deploiement.yml`) vérifie, teste, construit et publie sur GitHub Pages |

Dans les terminaux de Claude, `node` n'est pas dans le `PATH` :
- bash : `export PATH="/c/Users/Jeremy/AppData/Roaming/fnm/node-versions/v26.13.1/installation:$PATH"`, puis `npm …`.
- PowerShell : `fnm exec --using=26 npx.cmd <commande>` (ex. `fnm exec --using=26 npx.cmd vitest run`).

# Travailler sur Calque avec Claude Code — guide pour un nouveau développeur

Ce guide s'adresse à quelqu'un qui reçoit le projet (dossier ou fichier zip) et veut le modifier avec **son propre Claude Code**, puis lancer les tests sur son ordinateur.
Pour savoir ce que fait l'application, lire d'abord [`README.md`](README.md).

---

## 1. En bref

- Calque est une application web **sans compilation et sans dépendance** : du HTML, du CSS et des modules JavaScript natifs (`js/`). Il n'y a rien à « construire ».
- Le code est en **français** (noms de fonctions, commentaires, interface).
- Les tests utilisent `node --test`. La plupart ouvrent l'application dans **Chromium par Playwright**, qui est le seul outil à installer.
- Claude Code lit automatiquement le fichier [`CLAUDE.md`](CLAUDE.md) à la racine : il y trouve les règles du projet et l'architecture. La section 4 indique ce qu'il faut savoir sur ce fichier.

## 2. Ce qu'il faut installer

| Outil | Pourquoi | Vérifier |
|---|---|---|
| **Node.js 20 ou plus récent** (le projet est testé avec Node 22) | Lancer les tests | `node --version` |
| **Playwright + Chromium** | Tests qui ouvrent l'application dans un navigateur | voir § 5 |
| Python 3 (facultatif) | Petit serveur web pour ouvrir l'application à la main | `python3 --version` |
| Git (conseillé) | Voir et annuler les modifications faites par Claude | `git --version` |
| Claude Code | — | `claude --version` |

## 3. Ouvrir le projet

1. Décompresser le zip. S'il vient de GitHub (« Code › Download ZIP »), le dossier s'appelle `Calque-main`.
2. **Conseillé** : un zip ne contient pas l'historique Git. Pour suivre ce que Claude modifie (et pouvoir revenir en arrière), créer un dépôt local avant de commencer :
   ```sh
   cd Calque-main
   git init && git add -A && git commit -m "Calque tel que reçu"
   ```
   Si vous installez Playwright dans le dossier (§ 5), ne versionnez pas `node_modules/` : `echo node_modules/ > .gitignore`.
3. Lancer Claude Code dans ce dossier : `claude`.

## 4. Ce que Claude Code va lire, et ce qui vous concerne

Claude Code charge `CLAUDE.md` au démarrage. Ce fichier a été écrit pour les sessions du propriétaire du projet. Il contient deux sortes de consignes.

**Des règles de fond, valables pour tout le monde (à respecter) :**
- **Aucune fausse donnée** : pas de référence de fabricant ni de prix inventés. Chaque valeur porte un statut `verifiee` (avec sa source), `saisie` ou `estimee` (objet `{ v, st, src }`). Une valeur manquante est signalée, jamais remplacée en silence.
- **Réglementation** : trois statuts (conforme / non conforme / vérification nécessaire), jamais de conformité globale ; chaque règle cite sa source et son édition. Seule la NF C 15-100 est appliquée, d'après les extraits publiés par Legrand (`js/normes.js`). Toute autre norme citée doit être répertoriée dans `js/referentiels.js` (un test le vérifie).
- **Hors ligne d'abord** : aucune bibliothèque externe, aucun service en ligne, aucune étape de compilation.
- **Compatibilité des plans** : toute évolution du format ajoute une migration (voir § 6).
- **Partir de l'existant** : ne rien reconstruire, ne supprimer aucune fonction.

**Des consignes propres au propriétaire (à adapter) :**
- les noms de branches `claude/…`, « ne jamais modifier `main` » et « pousser sur la branche » : ces consignes concernent le dépôt GitHub du propriétaire. Elles ne s'appliquent pas à une copie locale tirée d'un zip ;
- la mise à jour, à chaque fin de session, de `PROJECT_STATE.md`, `PROGRESS.md`, `CHANGELOG.md` et `NEXT_SESSION.md`, et les essais sur iPad à demander : c'est le suivi du propriétaire. Vous pouvez le garder (c'est utile pour lui rendre le travail) ou demander à Claude de s'en tenir à `CHANGELOG.md` ;
- la règle 8 (« ne lancer que les tests des modules touchés ») : c'est un choix du propriétaire pour gagner du temps. Vous pouvez demander la suite complète quand vous voulez.

Pour éviter les malentendus, commencez la première session par une consigne de ce genre :

```
Je travaille sur une copie locale de Calque (reçue en zip), pas sur le dépôt GitHub du propriétaire.
Lis CLAUDE.md, README.md, GUIDE_DEVELOPPEUR.md et docs/ARCHITECTURE.md.
Respecte les règles de fond de CLAUDE.md (données, réglementation, migrations, plan d'exemple, tests),
mais ignore les consignes sur les branches GitHub et les pushs : ne fais aucun git push.
Ma demande : …
```

## 5. Lancer les tests

### Installer Playwright (une seule fois)

`package.json` ne déclare aucune dépendance. Les tests chargent `playwright` par `require('playwright')` (`tests/outils.mjs`). Installez-le dans le dossier du projet :

```sh
npm install --no-save playwright
npx playwright install chromium
```

Si Playwright est déjà installé globalement avec son Chromium, il n'y a rien à faire.

### Commandes

```sh
node --test tests/calcul.test.mjs              # un fichier
node --test tests/calcul.test.mjs tests/cablage.test.mjs
node --test tests/*.test.mjs                   # suite complète (ou : npm test)
```

- **Inutile de lancer un serveur** : chaque test démarre son propre serveur local et son navigateur Chromium sans fenêtre (`tests/outils.mjs`).
- `calcul` et `cablage` n'ont pas besoin du navigateur (moins d'une seconde). Les autres fichiers ouvrent Chromium : quelques secondes à quelques dizaines de secondes chacun.
- Suite complète : **272 tests, tous réussis, en 10 min 30 environ** (8 décembre 2026, sur une copie du projet sans historique Git, comme un zip, Node 22, Chromium par Playwright).
- Les tests ne laissent aucun fichier dans le dossier.
- Seul Chromium est testé. L'appareil principal du propriétaire est un iPad (Safari) : une fonction qui passe sous Chromium reste à essayer sur iPad.

### Quel test pour quelle modification

| Vous touchez à… | Tests à lancer |
|---|---|
| un module `js/xxx.js` | `tests/xxx.test.mjs` s'il existe (sinon chercher : `grep -l "xxx.js" tests/*.mjs`), et ceux des modules qui l'utilisent |
| le plan d'exemple `js/exemple.js` | `tests/exemple.test.mjs` |
| un fichier ajouté dans `js/` | `tests/architecture.test.mjs` (vérifie `sw.js`) |
| le format des plans, `noyau.js`, `interaction.js`, `stockage.js` | suite complète |
| les calculs | `tests/calcul.test.mjs`, `tests/calculs.test.mjs` (fiches de l'onglet Calculs) |
| l'onglet Schémas | `schemas`, `qet`, `bibelec`, `elecverif`, `referentiels` |

### Ouvrir l'application à la main

Les modules JavaScript ne se chargent pas depuis un fichier ouvert directement (`file://`). Il faut un serveur :

```sh
python3 -m http.server 8765     # puis ouvrir http://localhost:8765
```

Puis Menu › **Ouvrir le plan d'exemple** : chaque fonction de Calque y figure.
L'application installe un Service Worker (`sw.js`, « réseau d'abord »). Si une ancienne version reste affichée, rechargez la page. Sinon, dans les outils de développement : Application › Service Workers › Unregister.
Diagnostic du dessin 2D : `?debug=nocull`, `?debug=cache`, `?debug=nocache` à la fin de l'adresse.

## 6. Règles techniques à connaître avant de modifier le code

Détail complet : [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (rôle de chaque module, modèle de données du plan).

1. **Un seul plan** : l'objet JSON `P` (unités en centimètres, axe Y vers le bas), lu par la 2D, la 3D, le tableau et les exports. Il n'en existe jamais de copie.
2. **Variables partagées** : un module ne réaffecte jamais une variable importée. Il passe par `setP`, `setGEO`, `setRC` ou `setDIMHIT` (`js/noyau.js`).
3. **Moteurs sans écran** : les calculs (`calcul.js`, `regles.js`, `cablage.js`, `schema.js`, `thermique.js`…) n'accèdent jamais au DOM. Ils se testent directement avec Node.
4. **Nouveau fichier dans `js/`** : l'ajouter à la liste `CORE` de `sw.js` **et** changer le nom du cache (`CACHE`), sinon `architecture.test.mjs` échoue.
5. **Format des plans** : `PLAN_VERSION` (`js/noyau.js`, actuellement 21). Toute évolution ajoute `MIGRATIONS[n]` dans `js/stockage.js` et un test : les plans existants doivent s'ouvrir sans perte.
6. **Rendu 2D** : après une modification du plan, appeler `requestRender()` **sans argument**.
7. **Plan d'exemple** : toute nouvelle fonction est ajoutée à `js/exemple.js` et vérifiée dans `tests/exemple.test.mjs`.
8. **Onglet Calculs** : tout nouveau calcul y a sa fiche (`js/formules.js`), avec un exemple calculé par la fonction du moteur (vérifié par `tests/calculs.test.mjs`).
9. **Fichiers générés, à ne pas modifier à la main** : `js/qetindex.js` et `js/qet/*.js` (produits par `outils/qet2calque.mjs`, symboles QElectroTech sous licence CC BY 3.0). Ne jamais déplacer les bornes d'un symbole de `js/schemasymboles.js` (empreinte testée).

## 7. Rendre le travail au propriétaire

- **Sans GitHub** : renvoyer un zip du dossier (sans `node_modules/`). Si vous avez fait le `git init` du § 3, vous pouvez renvoyer plutôt un correctif : `git format-patch <premier commit>..HEAD`, que le propriétaire applique avec `git am`.
- **Avec GitHub** : le propriétaire vous ajoute comme collaborateur (dépôt › Settings › Collaborators). Vous travaillez alors sur une branche à vous et ouvrez une demande de fusion (« pull request »). **La branche `main` est la version que le propriétaire utilise tous les jours** (publiée par GitHub Pages) : c'est lui qui fusionne.
- Dans tous les cas, indiquez dans `CHANGELOG.md` ce qui a changé et quels tests ont été lancés.

## 8. Où trouver quoi

| Fichier | Contenu |
|---|---|
| [`README.md`](README.md) | Présentation de l'application |
| [`CLAUDE.md`](CLAUDE.md) | Règles du projet et architecture résumée (lu par Claude Code) |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Modules, règles de code, modèle de données |
| [`PROJECT_STATE.md`](PROJECT_STATE.md), [`ROADMAP.md`](ROADMAP.md) | État actuel, ce qui reste à faire |
| [`CHANGELOG.md`](CHANGELOG.md) | Historique détaillé |
| [`TECHNICAL_DECISIONS.md`](TECHNICAL_DECISIONS.md) | Choix techniques et leurs raisons |
| [`docs/MODULE_ELECTRIQUE.md`](docs/MODULE_ELECTRIQUE.md), [`docs/BIBLIOTHEQUE_ELECTRIQUE.md`](docs/BIBLIOTHEQUE_ELECTRIQUE.md) | Plans électriques ; schémas et bibliothèque électrique |
| `tests/outils.mjs` | Outils communs des tests (serveur, navigateur, grand plan de test) |
